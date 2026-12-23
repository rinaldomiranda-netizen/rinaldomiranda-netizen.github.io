/* RMD Projection Studio 3 — motor compartilhado (editor, saída do projetor e prévia no ambiente).
   - Banco local (IndexedDB): projetos e arquivos de mídia ficam no próprio aparelho.
   - Geometria: corner pin com homografia real + malha de deformação + máscara poligonal.
   - Renderização em WebGL (funciona em Chrome/Edge no Windows e Android). */
(function () {
  'use strict';
  const RMD = (window.RMD = window.RMD || {});
  RMD.VERSION = '3.2.2';
  RMD.CANAL = 'rmd-projection-studio-3';

  /* ------------------------------------------------------------------ banco local */
  const DB_NOME = 'rmd-projection-studio', DB_VER = 1;
  let dbPromise = null;
  function abrirDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((ok, erro) => {
      const r = indexedDB.open(DB_NOME, DB_VER);
      r.onupgradeneeded = () => {
        const db = r.result;
        if (!db.objectStoreNames.contains('midias')) db.createObjectStore('midias', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('projetos')) db.createObjectStore('projetos', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('config')) db.createObjectStore('config', { keyPath: 'chave' });
      };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => erro(r.error || new Error('Banco local indisponível'));
    });
    return dbPromise;
  }
  function tx(loja, modo, fn) {
    return abrirDB().then(db => new Promise((ok, erro) => {
      const t = db.transaction(loja, modo), s = t.objectStore(loja);
      let res; const req = fn(s);
      if (req) req.onsuccess = () => { res = req.result; };
      t.oncomplete = () => ok(res);
      t.onerror = () => erro(t.error || new Error('Falha no banco local'));
      t.onabort = () => erro(t.error || new Error('Operação cancelada (talvez falte espaço no aparelho)'));
    }));
  }
  RMD.db = {
    salvarMidia: m => tx('midias', 'readwrite', s => s.put(m)),
    midia: id => tx('midias', 'readonly', s => s.get(id)),
    midias: () => tx('midias', 'readonly', s => s.getAll()).then(l => (l || []).map(m => ({ id: m.id, nome: m.nome, tipo: m.tipo, mime: m.mime, tamanho: m.tamanho, criado: m.criado }))),
    apagarMidia: id => tx('midias', 'readwrite', s => s.delete(id)),
    salvarProjeto: p => tx('projetos', 'readwrite', s => s.put(p)),
    projeto: id => tx('projetos', 'readonly', s => s.get(id)),
    projetos: () => tx('projetos', 'readonly', s => s.getAll()).then(l => (l || []).sort((a, b) => (b.atualizado || 0) - (a.atualizado || 0))),
    apagarProjeto: id => tx('projetos', 'readwrite', s => s.delete(id)),
    guardar: (chave, valor) => tx('config', 'readwrite', s => s.put({ chave, valor })),
    ler: chave => tx('config', 'readonly', s => s.get(chave)).then(r => (r ? r.valor : undefined)),
  };
  RMD.novoId = p => (p || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);

  /* ------------------------------------------------------------------ modelo do projeto */
  RMD.novaSuperficie = function (proj, indice) {
    const W = proj.largura, H = proj.altura, n = indice ?? proj.superficies.length;
    const m = Math.min(W, H) * 0.12 + n * 30;
    return {
      id: RMD.novoId('sup'), saida: 1, nome: 'Superfície ' + String(n + 1).padStart(2, '0'), visivel: true,
      midiaId: null, padrao: null, opacidade: 1, brilho: 1, ajuste: 'contain', escala: 1, desX: 0, desY: 0,
      cantos: [{ x: m, y: m }, { x: W - m, y: m }, { x: W - m, y: H - m }, { x: m, y: H - m }],
      malha: { colunas: 3, linhas: 3, d: null },
      mascara: { pontos: [], invertida: false, suave: 0 },
      bordas: { e: 0, d: 0, c: 0, b: 0, gama: 1.8 },
      video: { tocando: true, volume: 0, laco: true },
    };
  };
  RMD.novoProjeto = function (nome) {
    const p = { id: RMD.novoId('proj'), app: 'RMD Projection Studio', versao: 3, nome: nome || 'Novo projeto', largura: 1920, altura: 1080, superficies: [], saida: { preta: false, padrao: null, ids: false }, saidas: [{ id: 1, nome: 'Projetor 1', x: 0, y: 0, w: 1920, h: 1080 }], criado: Date.now(), atualizado: Date.now() };
    const s = RMD.novaSuperficie(p, 0);
    s.cantos = [{ x: 0, y: 0 }, { x: p.largura, y: 0 }, { x: p.largura, y: p.altura }, { x: 0, y: p.altura }];
    s.nome = 'Superfície principal';
    p.superficies.push(s);
    return p;
  };
  /** Converte projetos da versão 2 (máscara única) e corrige campos faltando. */
  RMD.normalizar = function (d) {
    if (!d || typeof d !== 'object') throw new Error('Arquivo de projeto inválido');
    if (d.versao === 3 && Array.isArray(d.superficies)) {
      const p = JSON.parse(JSON.stringify(d));
      p.largura = clamp(+p.largura || 1920, 320, 7680); p.altura = clamp(+p.altura || 1080, 180, 4320);
      p.saida = Object.assign({ preta: false, padrao: null, ids: false }, p.saida || {});
      if (!Array.isArray(p.saidas) || !p.saidas.length) p.saidas = [{ id: 1, nome: 'Projetor 1', x: 0, y: 0, w: p.largura, h: p.altura }];
      p.superficies = p.superficies.map((s, i) => {
        const base = RMD.novaSuperficie(p, i);
        const r = Object.assign(base, s);
        r.malha = Object.assign(base.malha, s.malha || {}); r.mascara = Object.assign({ pontos: [], invertida: false, suave: 0 }, s.mascara || {});
        r.bordas = Object.assign({ e: 0, d: 0, c: 0, b: 0, gama: 1.8 }, s.bordas || {}); r.video = Object.assign({ tocando: true, volume: 0, laco: true }, s.video || {});
        if (!Array.isArray(r.cantos) || r.cantos.length !== 4) r.cantos = base.cantos;
        validarMalha(r);
        return r;
      });
      if (!p.id) p.id = RMD.novoId('proj');
      return p;
    }
    if (Array.isArray(d.points)) { // versão 2
      const W = d.canvas?.width || 1280, H = d.canvas?.height || 720;
      const p = RMD.novoProjeto(d.mediaName ? d.mediaName.replace(/\.[^.]+$/, '') : 'Projeto importado');
      p.largura = W; p.altura = H; p.saidas[0].w = W; p.saidas[0].h = H;
      const s = p.superficies[0];
      s.cantos = [{ x: 0, y: 0 }, { x: W, y: 0 }, { x: W, y: H }, { x: 0, y: H }];
      s.opacidade = d.opacity ?? 1; s.escala = d.scale ?? 1; s.ajuste = d.fitMode || 'contain';
      s.mascara = { pontos: d.points.map(q => ({ u: q.x / W, v: q.y / H })), invertida: !!d.inverted, suave: d.feather || 0 };
      s.video.volume = d.volume || 0; s.nomeMidiaOriginal = d.mediaName || '';
      return p;
    }
    throw new Error('Este arquivo não é um projeto do RMD Projection Studio');
  };
  function validarMalha(s) {
    const n = (s.malha.colunas + 1) * (s.malha.linhas + 1);
    if (!Array.isArray(s.malha.d) || s.malha.d.length !== n) s.malha.d = null;
  }
  RMD.validarMalha = validarMalha;
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  RMD.clamp = clamp;

  /* ------------------------------------------------------------------ geometria */
  /** Homografia do quadrado unitário (0,0)(1,0)(1,1)(0,1) para o quadrilátero q (corner pin real). */
  RMD.homografia = function (q) {
    const [p0, p1, p2, p3] = q;
    const dx1 = p1.x - p2.x, dx2 = p3.x - p2.x, dx3 = p0.x - p1.x + p2.x - p3.x;
    const dy1 = p1.y - p2.y, dy2 = p3.y - p2.y, dy3 = p0.y - p1.y + p2.y - p3.y;
    let g = 0, h = 0;
    const den = dx1 * dy2 - dx2 * dy1;
    if (Math.abs(dx3) > 1e-9 || Math.abs(dy3) > 1e-9) {
      if (Math.abs(den) < 1e-12) { g = 0; h = 0; } else { g = (dx3 * dy2 - dx2 * dy3) / den; h = (dx1 * dy3 - dx3 * dy1) / den; }
    }
    return [p1.x - p0.x + g * p1.x, p3.x - p0.x + h * p3.x, p0.x, p1.y - p0.y + g * p1.y, p3.y - p0.y + h * p3.y, p0.y, g, h, 1];
  };
  RMD.aplicarH = function (H, u, v) {
    const w = H[6] * u + H[7] * v + H[8];
    return { x: (H[0] * u + H[1] * v + H[2]) / w, y: (H[3] * u + H[4] * v + H[5]) / w };
  };
  /** Inversa de matriz 3x3 (para converter um clique na tela em coordenada da superfície). */
  RMD.inversa = function (m) {
    const [a, b, c, d, e, f, g, h, i] = m;
    const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
    const det = a * A + b * B + c * C;
    if (Math.abs(det) < 1e-12) return null;
    return [A / det, -(b * i - c * h) / det, (b * f - c * e) / det, B / det, (a * i - c * g) / det, -(a * f - c * d) / det, C / det, -(a * h - b * g) / det, (a * e - b * d) / det];
  };
  /** Deslocamento da malha (bilinear entre os pontos de controle). */
  function deslocMalha(s, u, v) {
    const m = s.malha; if (!m.d) return { x: 0, y: 0 };
    const cx = u * m.colunas, cy = v * m.linhas;
    const i = Math.min(m.colunas - 1, Math.max(0, Math.floor(cx))), j = Math.min(m.linhas - 1, Math.max(0, Math.floor(cy)));
    const fx = cx - i, fy = cy - j, L = m.colunas + 1;
    const a = m.d[j * L + i], b = m.d[j * L + i + 1], c = m.d[(j + 1) * L + i], d = m.d[(j + 1) * L + i + 1];
    return { x: (a.x * (1 - fx) + b.x * fx) * (1 - fy) + (c.x * (1 - fx) + d.x * fx) * fy, y: (a.y * (1 - fx) + b.y * fx) * (1 - fy) + (c.y * (1 - fx) + d.y * fx) * fy };
  }
  /** Ponto final na saída (corner pin + malha) para a coordenada (u,v) da superfície. */
  RMD.pontoSuperficie = function (s, u, v, H) {
    const p = RMD.aplicarH(H || RMD.homografia(s.cantos), u, v), d = deslocMalha(s, u, v);
    return { x: p.x + d.x, y: p.y + d.y };
  };
  RMD.pontoControleMalha = function (s, i, j, H) {
    const m = s.malha, L = m.colunas + 1, p = RMD.aplicarH(H || RMD.homografia(s.cantos), i / m.colunas, j / m.linhas);
    const d = m.d ? m.d[j * L + i] : { x: 0, y: 0 };
    return { x: p.x + d.x, y: p.y + d.y };
  };
  /** Converte um ponto da saída em (u,v) da superfície (ignora a malha; serve para máscara e seleção). */
  RMD.uvDoPonto = function (s, x, y) {
    const inv = RMD.inversa(RMD.homografia(s.cantos)); if (!inv) return null;
    const p = RMD.aplicarH(inv, x, y);
    return { u: p.x, v: p.y };
  };
  RMD.dentro = function (s, x, y) { const r = RMD.uvDoPonto(s, x, y); return !!r && r.u >= 0 && r.u <= 1 && r.v >= 0 && r.v <= 1; };
  /** Tamanho aproximado da superfície (para respeitar a proporção da mídia). */
  RMD.tamanhoSuperficie = function (s) {
    const c = s.cantos, d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    return { w: Math.max(1, (d(c[0], c[1]) + d(c[3], c[2])) / 2), h: Math.max(1, (d(c[0], c[3]) + d(c[1], c[2])) / 2) };
  };
  /** Retângulo da mídia dentro da superfície, em coordenadas (u,v): x, y, largura, altura. */
  RMD.retanguloMidia = function (s, mw, mh) {
    const t = RMD.tamanhoSuperficie(s), sa = t.w / t.h, ma = (mw || 16) / (mh || 9);
    let w = 1, h = 1;
    if (s.ajuste === 'contain') { if (ma >= sa) h = sa / ma; else w = ma / sa; }
    else if (s.ajuste === 'cover') { if (ma >= sa) w = ma / sa; else h = sa / ma; }
    w *= s.escala || 1; h *= s.escala || 1;
    return [(1 - w) / 2 + (s.desX || 0), (1 - h) / 2 + (s.desY || 0), w, h];
  };

  /* ------------------------------------------------------------------ padrões de calibração */
  RMD.desenharPadrao = function (ctx, w, h, tipo, rotulo) {
    ctx.save();
    if (tipo === 'branca') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); }
    else if (tipo === 'preta') { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); }
    else if (tipo === 'barras') {
      ['#fff', '#ff0', '#0ff', '#0f0', '#f0f', '#f00', '#00f', '#111'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(Math.floor(i * w / 8), 0, Math.ceil(w / 8) + 1, h * 0.72); });
      for (let i = 0; i < 16; i++) { const g = Math.round(i * 255 / 15); ctx.fillStyle = `rgb(${g},${g},${g})`; ctx.fillRect(Math.floor(i * w / 16), h * 0.72, Math.ceil(w / 16) + 1, h * 0.28); }
      faixa(ctx, w, h, rotulo || 'RMD • BARRAS DE CORES');
    } else { // grade / linhas / cantos
      ctx.fillStyle = '#05070c'; ctx.fillRect(0, 0, w, h);
      const passo = Math.max(16, Math.round(Math.min(w, h) / 12));
      ctx.lineWidth = Math.max(1, w / 900); ctx.strokeStyle = '#ffffff66';
      for (let x = 0; x <= w; x += passo) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y <= h; y += passo) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = Math.max(2, w / 300);
      ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, w - ctx.lineWidth, h - ctx.lineWidth);
      ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.strokeStyle = '#fbbf24'; ctx.stroke();
      ctx.beginPath(); ctx.arc(w / 2, h / 2, Math.min(w, h) * 0.3, 0, Math.PI * 2); ctx.stroke(); // círculo: mostra se a proporção está certa
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, h); ctx.moveTo(w, 0); ctx.lineTo(0, h); ctx.strokeStyle = '#f472b655'; ctx.stroke();
      const f = Math.max(14, Math.round(Math.min(w, h) / 16));
      ctx.font = `bold ${f}px system-ui,sans-serif`; ctx.fillStyle = '#fff';
      [['1', f * 0.6, f * 1.3], ['2', w - f * 1.3, f * 1.3], ['3', w - f * 1.3, h - f * 0.6], ['4', f * 0.6, h - f * 0.6]].forEach(([t, x, y]) => ctx.fillText(t, x, y));
      faixa(ctx, w, h, rotulo || `${w} × ${h}`);
    }
    ctx.restore();
  };
  function faixa(ctx, w, h, texto) {
    const f = Math.max(14, Math.round(Math.min(w, h) / 18));
    ctx.font = `bold ${f}px system-ui,sans-serif`; const tw = ctx.measureText(texto).width;
    ctx.fillStyle = '#000000aa'; ctx.fillRect(w / 2 - tw / 2 - f * 0.6, h / 2 - f * 1.1, tw + f * 1.2, f * 1.6);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(texto, w / 2, h / 2 + f * 0.15); ctx.textAlign = 'left';
  }

  /* ------------------------------------------------------------------ renderização WebGL */
  const VS = 'attribute vec2 aPos;attribute vec2 aUv;varying vec2 vUv;void main(){vUv=aUv;gl_Position=vec4(aPos,0.,1.);}';
  const FS = `precision mediump float;varying vec2 vUv;uniform sampler2D uTex;uniform sampler2D uMask;uniform vec4 uRect;uniform float uOp;uniform float uBri;uniform float uInv;uniform vec4 uEdge;uniform float uGamma;
  float rampa(float x,float w){return w<=0.0?1.0:pow(clamp(x/w,0.0,1.0),uGamma);}
  void main(){vec2 t=(vUv-uRect.xy)/uRect.zw;if(t.x<0.0||t.y<0.0||t.x>1.0||t.y>1.0)discard;vec4 c=texture2D(uTex,t);float m=texture2D(uMask,vUv).a;if(uInv>0.5)m=1.0-m;
  float e=rampa(vUv.x,uEdge.x)*rampa(1.0-vUv.x,uEdge.y)*rampa(vUv.y,uEdge.z)*rampa(1.0-vUv.y,uEdge.w);float a=c.a*uOp*m*e;gl_FragColor=vec4(clamp(c.rgb*uBri,0.0,1.0)*a,a);}`;
  const GRADE = 24;

  RMD.Renderizador = class {
    constructor(canvas, opcoes) {
      this.canvas = canvas; this.op = Object.assign({ fundo: [0, 0, 0, 1], muda: true }, opcoes || {});
      const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, preserveDrawingBuffer: !!this.op.preservar, antialias: true });
      if (!gl) throw new Error('Este aparelho não tem WebGL. Atualize o navegador ou ative a aceleração de hardware.');
      this.gl = gl;
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      this.pr = pr; gl.useProgram(pr);
      this.loc = {}; ['uTex', 'uMask', 'uRect', 'uOp', 'uBri', 'uInv', 'uEdge', 'uGamma'].forEach(n => this.loc[n] = gl.getUniformLocation(pr, n));
      this.aPos = gl.getAttribLocation(pr, 'aPos'); this.aUv = gl.getAttribLocation(pr, 'aUv');
      this.bPos = gl.createBuffer(); this.bUv = gl.createBuffer(); this.bIdx = gl.createBuffer();
      // índices da grade (fixos)
      const idx = []; const L = GRADE + 1;
      for (let j = 0; j < GRADE; j++) for (let i = 0; i < GRADE; i++) { const a = j * L + i; idx.push(a, a + 1, a + L, a + 1, a + L + 1, a + L); }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bIdx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW); this.nIdx = idx.length;
      const uv = new Float32Array(L * L * 2); let k = 0;
      for (let j = 0; j <= GRADE; j++) for (let i = 0; i <= GRADE; i++) { uv[k++] = i / GRADE; uv[k++] = j / GRADE; }
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bUv); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
      this.pos = new Float32Array(L * L * 2);
      this.midias = new Map();   // id -> {el, tipo, tex, pronto, url}
      this.padroes = new Map();  // chave -> {tex, w, h}
      this.mascaras = new Map(); // supId -> {chave, tex}
      this.branco = this._texSolida([255, 255, 255, 255]);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      this.avisos = s => { }; this.aoCarregar = e => { };
    }
    _texSolida(rgba) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(rgba)); this._param(); return t; }
    _param() { const gl = this.gl; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
    _subir(tex, fonte) {
      const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, tex);
      // Celulares têm limite de tamanho de textura: imagem maior que o limite ficaria preta. Reduz antes.
      const max = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096, 4096);
      const w = fonte.naturalWidth || fonte.width || 0, h = fonte.naturalHeight || fonte.height || 0;
      if (!(fonte instanceof HTMLVideoElement) && (w > max || h > max)) {
        const k = max / Math.max(w, h), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
        c.getContext('2d').drawImage(fonte, 0, 0, c.width, c.height); fonte = c;
      }
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fonte); } catch (e) { this.avisos('Falha ao preparar a mídia: ' + e.message); }
      const erro = gl.getError(); if (erro) this.avisos('O aparelho não conseguiu mostrar esta mídia (erro gráfico ' + erro + ').');
      this._param();
    }
    /** Garante que a mídia está carregada (do banco local). Devolve a entrada ou null. */
    midia(id) {
      if (!id) return null;
      let e = this.midias.get(id);
      if (e) return e;
      e = { id, el: null, tipo: '', tex: this.gl.createTexture(), pronto: false, url: '', erro: '' };
      this.midias.set(id, e);
      RMD.db.midia(id).then(m => {
        if (!m) { e.erro = 'Arquivo não encontrado neste aparelho'; this.avisos(e.erro); return; }
        e.tipo = m.tipo; e.nome = m.nome; e.url = URL.createObjectURL(m.blob);
        if (m.tipo === 'video') {
          const v = document.createElement('video'); v.muted = this.op.muda; v.loop = true; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous';
          v.onloadeddata = () => { e.pronto = true; if (e.querTocar !== false) v.play().catch(() => { }); this.aoCarregar(e); };
          v.onerror = () => { e.erro = 'Não foi possível abrir o vídeo ' + m.nome + '. Use MP4 (H.264) ou WebM.'; this.avisos(e.erro); };
          v.src = e.url; e.el = v;
        } else {
          const im = new Image();
          im.onload = () => { e.pronto = true; this._subir(e.tex, im); this.aoCarregar(e); };
          im.onerror = () => { e.erro = 'Não foi possível abrir a imagem ' + m.nome; this.avisos(e.erro); };
          im.src = e.url; e.el = im;
        }
      }).catch(err => { e.erro = err.message; this.avisos(err.message); });
      return e;
    }
    esquecer(id) { const e = this.midias.get(id); if (!e) return; if (e.el && e.el.pause) { e.el.pause(); e.el.removeAttribute('src'); e.el.load?.(); } if (e.url) URL.revokeObjectURL(e.url); this.gl.deleteTexture(e.tex); this.midias.delete(id); }
    _padrao(tipo, s, idx) {
      const chave = tipo + '|' + (s ? s.nome + idx : '');
      let p = this.padroes.get(chave); if (p) return p;
      const t = s ? RMD.tamanhoSuperficie(s) : { w: 1280, h: 720 }, esc = Math.min(1, 1024 / Math.max(t.w, t.h));
      const cv = document.createElement('canvas'); cv.width = Math.max(64, Math.round(t.w * esc)); cv.height = Math.max(64, Math.round(t.h * esc));
      RMD.desenharPadrao(cv.getContext('2d'), cv.width, cv.height, tipo, s ? s.nome : '');
      p = { tex: this.gl.createTexture(), w: cv.width, h: cv.height }; this._subir(p.tex, cv); this.padroes.set(chave, p);
      if (this.padroes.size > 40) { const k = this.padroes.keys().next().value; this.gl.deleteTexture(this.padroes.get(k).tex); this.padroes.delete(k); }
      return p;
    }
    _mascara(s) {
      const m = s.mascara || {}, pts = m.pontos || [];
      if (pts.length < 3 && !m.suave) return this.branco;
      const chave = JSON.stringify(pts) + '|' + (m.suave || 0);
      let e = this.mascaras.get(s.id);
      if (e && e.chave === chave) return e.tex;
      if (!e) { e = { tex: this.gl.createTexture() }; this.mascaras.set(s.id, e); }
      const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d');
      const suave = Math.max(0, m.suave || 0) * N / 1000;
      if (suave > 0) c.filter = `blur(${suave}px)`;
      c.fillStyle = '#fff'; c.beginPath();
      if (pts.length >= 3) { pts.forEach((p, i) => i ? c.lineTo(p.u * N, p.v * N) : c.moveTo(p.u * N, p.v * N)); c.closePath(); }
      else { const r = suave * 1.5; c.rect(r, r, N - 2 * r, N - 2 * r); }
      c.fill();
      e.chave = chave; this._subir(e.tex, cv); return e.tex;
    }
    /** Desenha o projeto inteiro. W×H do projeto é mapeado no canvas inteiro. */
    desenhar(proj, opcoes) {
      const gl = this.gl, cv = this.canvas, o = opcoes || {};
      gl.viewport(0, 0, cv.width, cv.height);
      const f = this.op.fundo; gl.clearColor(f[0], f[1], f[2], f[3]); gl.clear(gl.COLOR_BUFFER_BIT);
      if (!proj) return;
      const saida = proj.saida || {};
      this.regiao = o.regiao || { x: 0, y: 0, w: proj.largura, h: proj.altura };
      if (saida.preta && !o.ignorarPreta) return;
      gl.useProgram(this.pr);
      if (saida.padrao && !o.ignorarPadrao) {
        const pad = this._padraoTela(saida.padrao, proj);
        const r = this.regiao;
        this._quad([{ x: r.x, y: r.y }, { x: r.x + r.w, y: r.y }, { x: r.x + r.w, y: r.y + r.h }, { x: r.x, y: r.y + r.h }], null, proj, pad.tex, [0, 0, 1, 1], 1, 1, this.branco, 0, [0, 0, 0, 0], 1);
        return;
      }
      proj.superficies.forEach((s, idx) => {
        if (!s.visivel) return;
        if (o.saida && (s.saida || 1) !== o.saida) return;
        let tex = null, rect = [0, 0, 1, 1];
        if (s.padrao) { const p = this._padrao(s.padrao, s, idx); tex = p.tex; }
        else if (s.midiaId) {
          const e = this.midia(s.midiaId);
          if (!e || !e.pronto) return;
          if (e.tipo === 'video') {
            const v = e.el; if (v.readyState < 2) return;
            this._subir(e.tex, v);
            rect = RMD.retanguloMidia(s, v.videoWidth, v.videoHeight);
          } else rect = RMD.retanguloMidia(s, e.el.naturalWidth, e.el.naturalHeight);
          tex = e.tex;
        } else return;
        const b = s.bordas || {};
        this._quad(s.cantos, s, proj, tex, rect, s.opacidade ?? 1, s.brilho ?? 1, this._mascara(s), s.mascara?.invertida ? 1 : 0, [b.e || 0, b.d || 0, b.c || 0, b.b || 0], b.gama || 1.8);
      });
    }
    _padraoTela(tipo, proj) {
      const r = this.regiao, chave = 'tela|' + tipo + '|' + Math.round(r.w) + 'x' + Math.round(r.h);
      let p = this.padroes.get(chave); if (p) return p;
      const esc = Math.min(1, 2048 / Math.max(r.w, r.h)), cv = document.createElement('canvas');
      cv.width = Math.round(r.w * esc); cv.height = Math.round(r.h * esc);
      RMD.desenharPadrao(cv.getContext('2d'), cv.width, cv.height, tipo, tipo === 'grade' ? `${Math.round(r.w)} × ${Math.round(r.h)}` : '');
      p = { tex: this.gl.createTexture() }; this._subir(p.tex, cv); this.padroes.set(chave, p); return p;
    }
    _quad(cantos, s, proj, tex, rect, op, bri, mask, inv, edge, gama) {
      const gl = this.gl, L = GRADE + 1, H = RMD.homografia(cantos), pos = this.pos; let k = 0;
      for (let j = 0; j <= GRADE; j++) for (let i = 0; i <= GRADE; i++) {
        const p = s ? RMD.pontoSuperficie(s, i / GRADE, j / GRADE, H) : RMD.aplicarH(H, i / GRADE, j / GRADE);
        const r = this.regiao;
        pos[k++] = (p.x - r.x) / r.w * 2 - 1; pos[k++] = 1 - (p.y - r.y) / r.h * 2;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bPos); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(this.aPos); gl.vertexAttribPointer(this.aPos, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bUv); gl.enableVertexAttribArray(this.aUv); gl.vertexAttribPointer(this.aUv, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(this.loc.uTex, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, mask); gl.uniform1i(this.loc.uMask, 1);
      gl.uniform4fv(this.loc.uRect, rect); gl.uniform1f(this.loc.uOp, op); gl.uniform1f(this.loc.uBri, bri); gl.uniform1f(this.loc.uInv, inv);
      gl.uniform4fv(this.loc.uEdge, edge); gl.uniform1f(this.loc.uGamma, gama);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bIdx); gl.drawElements(gl.TRIANGLES, this.nIdx, gl.UNSIGNED_SHORT, 0);
    }
    /** Controle dos vídeos (tocar/pausar/ir para um tempo/volume) — usado pelo editor, pela saída e pelo celular. */
    video(id) { const e = this.midias.get(id); return e && e.tipo === 'video' ? e.el : null; }
    aplicarTransporte(proj, t) {
      (proj?.superficies || []).forEach(s => {
        const e = s.midiaId && this.midia(s.midiaId); if (!e || e.tipo !== 'video' || !e.el) return;
        const v = e.el, info = (t && t[s.id]) || null;
        e.querTocar = s.video?.tocando !== false;
        v.loop = s.video?.laco !== false;
        if (!this.op.muda) { v.muted = !(s.video?.volume > 0); v.volume = RMD.clamp((s.video?.volume || 0) / 100, 0, 1); }
        if (info && typeof info.tempo === 'number' && v.readyState >= 1 && Math.abs(v.currentTime - info.tempo) > 0.4) { try { v.currentTime = info.tempo; } catch (_) { } }
        if (e.querTocar && v.paused && v.readyState >= 2) v.play().catch(() => { });
        if (!e.querTocar && !v.paused) v.pause();
      });
    }
  };

  /* ------------------------------------------------------------------ util */
  RMD.formatoAceito = function (arq) {
    const t = (arq.type || '').toLowerCase(), n = (arq.name || '').toLowerCase();
    if (t.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp|svg|avif)$/.test(n)) return 'imagem';
    if (t.startsWith('video/') || /\.(mp4|webm|m4v|mov|ogv|mkv)$/.test(n)) return 'video';
    return null;
  };
  /** Confere se o navegador consegue de fato abrir o arquivo (evita travar com formato quebrado). */
  RMD.testarArquivo = function (arq, tipo) {
    return new Promise((ok, erro) => {
      const url = URL.createObjectURL(arq), fim = (f, v) => { URL.revokeObjectURL(url); f(v); };
      const t = setTimeout(() => fim(erro, new Error('O arquivo demorou demais para abrir')), 15000);
      if (tipo === 'video') {
        const v = document.createElement('video'); v.muted = true; v.preload = 'metadata';
        v.onloadedmetadata = () => { clearTimeout(t); if (!v.videoWidth) fim(erro, new Error('Este vídeo não tem imagem que o navegador consiga mostrar. Use MP4 (H.264) ou WebM.')); else fim(ok, { w: v.videoWidth, h: v.videoHeight, duracao: v.duration }); };
        v.onerror = () => { clearTimeout(t); fim(erro, new Error('O navegador não consegue tocar este vídeo. Use MP4 (H.264) ou WebM.')); };
        v.src = url;
      } else {
        const im = new Image();
        im.onload = () => { clearTimeout(t); if (!im.naturalWidth) fim(erro, new Error('Imagem vazia ou inválida')); else fim(ok, { w: im.naturalWidth, h: im.naturalHeight }); };
        im.onerror = () => { clearTimeout(t); fim(erro, new Error('Não foi possível abrir esta imagem. Use JPG, PNG ou WEBP.')); };
        im.src = url;
      }
    });
  };
  /** Prepara uma foto para guardar: aplica a rotação da câmera e reduz fotos enormes (até 4096 px).
   *  Usa createImageBitmap quando o <img> não abre (alguns Androids). */
  RMD.prepararImagem = async function (arq) {
    const n = (arq.name || '').toLowerCase(), t = (arq.type || '').toLowerCase();
    if (/heic|heif/.test(t) || /\.(heic|heif)$/.test(n)) throw new Error('Foto no formato HEIC (alta eficiência) não abre no navegador. Na câmera, mude para JPG, ou compartilhe/salve a foto como JPG.');
    if (t.includes('svg') || n.endsWith('.svg') || t === 'image/gif') return null; // guarda como está
    let fonte = null, w = 0, h = 0;
    try { fonte = await createImageBitmap(arq, { imageOrientation: 'from-image' }); w = fonte.width; h = fonte.height; }
    catch (_) {
      fonte = await new Promise((ok, erro) => { const u = URL.createObjectURL(arq), im = new Image(); im.onload = () => ok(im); im.onerror = () => erro(new Error('Não foi possível abrir esta imagem. Use JPG, PNG ou WEBP.')); im.src = u; });
      w = fonte.naturalWidth; h = fonte.naturalHeight;
    }
    if (!w || !h) throw new Error('Imagem vazia ou inválida');
    const MAX = 4096, k = Math.min(1, MAX / Math.max(w, h));
    const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
    c.getContext('2d').drawImage(fonte, 0, 0, c.width, c.height);
    if (fonte.close) fonte.close();
    const transparente = /png|webp/.test(t) || /\.(png|webp)$/.test(n);
    const mime = transparente ? 'image/png' : 'image/jpeg';
    const blob = await new Promise((ok, erro) => c.toBlob(b => b ? ok(b) : erro(new Error('Pouca memória para preparar a imagem')), mime, 0.92));
    return { blob, mime, w: c.width, h: c.height };
  };
  RMD.blobParaBase64 = b => new Promise((ok, erro) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = () => erro(r.error); r.readAsDataURL(b); });
  RMD.base64ParaBlob = (b64, mime) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: mime || 'application/octet-stream' }); };
})();
