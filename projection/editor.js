/* RMD Projection Studio 3 — editor */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const RMD = window.RMD;
  const gl = $('gl'), over = $('over'), octx = over.getContext('2d');
  let rend;
  try { rend = new RMD.Renderizador(gl, { muda: true, fundo: [0.02, 0.03, 0.05, 1], preservar: true }); }
  catch (e) { document.body.innerHTML = '<p style="padding:30px;font:16px system-ui;color:#fecdd3">Não foi possível iniciar o editor: ' + e.message + '</p>'; return; }

  /* ------------------------------------------------------------ estado */
  let proj = null, selId = null, ferr = 'mover', grade = true;
  let historia = [], futuro = [], rascunho = [], arrasto = null, alcaPonto = null;
  let biblioteca = [], thumbs = new Map();
  let canal = new BroadcastChannel(RMD.CANAL), saidasAbertas = new Map(), janelas = new Map();
  let tSalvar = 0, sujo = false, tEnviar = 0;
  const sup = () => proj?.superficies.find(s => s.id === selId) || null;
  const idxSup = () => proj ? proj.superficies.findIndex(s => s.id === selId) : -1;

  /* ------------------------------------------------------------ mensagens */
  function status(t, tipo) { $('status').textContent = t; $('dot').className = 'dot' + (tipo ? ' ' + tipo : ''); }
  function toast(t, tipo, ms) {
    const el = $('toast'); el.textContent = t; el.className = 'toast ' + (tipo || ''); el.style.display = 'block';
    clearTimeout(toast.t); toast.t = setTimeout(() => el.style.display = 'none', ms || (tipo === 'erro' ? 8000 : 4000));
    status(t, tipo === 'erro' ? 'erro' : tipo === 'aviso' ? 'aviso' : '');
  }
  rend.avisos = m => toast(m, 'erro');
  // Qualquer falha inesperada aparece na tela (no celular não há console).
  window.addEventListener('error', e => toast('Erro: ' + (e.message || e.error), 'erro', 15000));
  window.addEventListener('unhandledrejection', e => toast('Erro: ' + ((e.reason && e.reason.message) || e.reason), 'erro', 15000));
  rend.aoCarregar = () => { botoesVideo(); if (proj) rend.aplicarTransporte(proj, null); };
  window.addEventListener('error', e => toast('Erro inesperado: ' + e.message + ' (avise o suporte RMD)', 'erro'));
  window.addEventListener('unhandledrejection', e => toast('Erro: ' + (e.reason?.message || e.reason), 'erro'));

  /* ------------------------------------------------------------ histórico */
  function marcar() { historia.push(JSON.stringify(proj)); if (historia.length > 80) historia.shift(); futuro = []; botoesHist(); }
  function botoesHist() { $('bDesfazer').disabled = !historia.length; $('bRefazer').disabled = !futuro.length; }
  function desfazer() { if (!historia.length) return; futuro.push(JSON.stringify(proj)); proj = JSON.parse(historia.pop()); if (!sup()) selId = proj.superficies[0]?.id || null; mudou(true); botoesHist(); status('Desfeito'); }
  function refazer() { if (!futuro.length) return; historia.push(JSON.stringify(proj)); proj = JSON.parse(futuro.pop()); if (!sup()) selId = proj.superficies[0]?.id || null; mudou(true); botoesHist(); status('Refeito'); }

  /* ------------------------------------------------------------ salvar / enviar */
  function mudou(tudo) {
    sujo = true; $('estadoSalvo').textContent = '● Salvando…';
    clearTimeout(tSalvar); tSalvar = setTimeout(salvar, 500);
    enviar();
    if (tudo) painel(); else atualizarLeves();
  }
  async function salvar() {
    if (!proj) return;
    proj.atualizado = Date.now();
    try {
      await RMD.db.salvarProjeto({ id: proj.id, nome: proj.nome, atualizado: proj.atualizado, dados: proj });
      await RMD.db.guardar('ultimoProjeto', proj.id);
      sujo = false; $('estadoSalvo').textContent = '✓ Salvo neste aparelho';
    } catch (e) { $('estadoSalvo').textContent = '⚠ Não salvou'; toast('Não foi possível salvar: ' + e.message, 'erro'); }
  }
  function transporte() {
    const t = {};
    proj?.superficies.forEach(s => { const v = s.midiaId && rend.video(s.midiaId); if (v) t[s.id] = { tempo: v.currentTime }; });
    return t;
  }
  function enviar() {
    if (tEnviar) return;
    tEnviar = requestAnimationFrame(() => { tEnviar = 0; try { canal.postMessage({ tipo: 'projeto', projeto: proj, transporte: transporte() }); } catch (e) { status('Falha ao enviar para o projetor: ' + e.message, 'erro'); } remotoEnviar(); });
  }
  setInterval(() => { if (proj && proj.superficies.some(s => s.midiaId && rend.video(s.midiaId))) canal.postMessage({ tipo: 'transporte', transporte: transporte() }); }, 1000);

  canal.onmessage = e => {
    const d = e.data || {};
    if (d.tipo === 'saida-ola') { saidasAbertas.set(d.saida, Date.now()); enviar(); conexoes(); }
    else if (d.tipo === 'saida-status') { saidasAbertas.set(d.saida, Date.now()); conexoes(); }
    else if (d.tipo === 'saida-fechou') { saidasAbertas.delete(d.saida); conexoes(); }
    else if (d.tipo === 'ambiente-ola') enviar();
  };
  setInterval(() => { const agora = Date.now(); saidasAbertas.forEach((t, k) => { if (agora - t > 5000) saidasAbertas.delete(k); }); conexoes(); }, 2500);
  function conexoes() {
    const n = saidasAbertas.size, p = $('pSaida');
    p.textContent = n ? 'Projetor: conectado' + (n > 1 ? ' (' + n + ')' : '') : 'Projetor: fechado'; p.classList.toggle('on', !!n);
  }

  /* ------------------------------------------------------------ palco (tamanho e coordenadas) */
  function ajustarPalco() {
    if (!proj) return;
    const wrap = $('palco'), pad = 24, aw = Math.max(200, wrap.clientWidth - pad), ah = Math.max(150, wrap.clientHeight - pad);
    const ra = proj.largura / proj.altura; let w = aw, h = aw / ra; if (h > ah) { h = ah; w = ah * ra; }
    const dpr = Math.min(devicePixelRatio || 1, 2), esc = Math.min(1, 2048 / Math.max(w * dpr, h * dpr));
    [gl, over].forEach(c => { c.style.width = w + 'px'; c.style.height = h + 'px'; c.width = Math.round(w * dpr * esc); c.height = Math.round(h * dpr * esc); });
    $('stage').style.width = w + 'px'; $('stage').style.height = h + 'px';
  }
  new ResizeObserver(ajustarPalco).observe($('palco'));
  const avisoGire = () => $('gire').classList.toggle('hidden', !(toqueTela && innerWidth < 600 && innerHeight > innerWidth));
  addEventListener('resize', avisoGire);
  const kx = () => over.width / proj.largura, ky = () => over.height / proj.altura;
  function ptr(e) { const r = over.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * proj.largura, y: (e.clientY - r.top) / r.height * proj.altura }; }
  const toque = matchMedia('(pointer: coarse)').matches, toqueTela = toque;
  const raio = () => (toque ? 22 : 14) * proj.largura / over.getBoundingClientRect().width; // raio de toque em coordenadas do projeto

  /* ------------------------------------------------------------ desenho */
  function laco() {
    if (proj && pj.ativo) { pjDesenhar(); requestAnimationFrame(laco); return; }
    if (proj) {
      const tela = Object.assign({}, proj, { saida: Object.assign({}, proj.saida, { preta: false }) });
      rend.desenhar(tela, { ignorarPreta: true, ignorarPadrao: true });
      desenharOver();
    }
    requestAnimationFrame(laco);
  }
  function caminho(s, H) {
    const pts = []; const N = 12;
    for (let i = 0; i <= N; i++) pts.push(RMD.pontoSuperficie(s, i / N, 0, H));
    for (let i = 0; i <= N; i++) pts.push(RMD.pontoSuperficie(s, 1, i / N, H));
    for (let i = N; i >= 0; i--) pts.push(RMD.pontoSuperficie(s, i / N, 1, H));
    for (let i = N; i >= 0; i--) pts.push(RMD.pontoSuperficie(s, 0, i / N, H));
    return pts;
  }
  function desenharOver() {
    const c = octx, sx = kx(), sy = ky(), W = over.width, Hh = over.height;
    c.clearRect(0, 0, W, Hh);
    c.save(); c.scale(sx, sy);
    const lw = 1 / sx, R = raio();
    if (grade) { c.strokeStyle = '#ffffff14'; c.lineWidth = lw; const p = Math.max(40, Math.round(proj.largura / 32)); for (let x = 0; x <= proj.largura; x += p) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, proj.altura); c.stroke(); } for (let y = 0; y <= proj.altura; y += p) { c.beginPath(); c.moveTo(0, y); c.lineTo(proj.largura, y); c.stroke(); } }
    if (proj.saidas.length > 1) proj.saidas.forEach(g => { c.setLineDash([12 * lw, 8 * lw]); c.strokeStyle = '#fbbf24aa'; c.lineWidth = 2 * lw; c.strokeRect(g.x, g.y, g.w, g.h); c.setLineDash([]); c.fillStyle = '#fbbf24'; c.font = `bold ${14 * lw}px system-ui`; c.fillText(g.nome, g.x + 8 * lw, g.y + 18 * lw); });
    proj.superficies.forEach((s, i) => {
      const H = RMD.homografia(s.cantos), ativo = s.id === selId, pts = caminho(s, H);
      c.beginPath(); pts.forEach((p, k) => k ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath();
      c.strokeStyle = ativo ? '#38d8ee' : (s.visivel ? '#8fa1bb88' : '#fb718588'); c.lineWidth = (ativo ? 2.5 : 1.5) * lw; c.setLineDash(s.visivel ? [] : [6 * lw, 6 * lw]); c.stroke(); c.setLineDash([]);
      if (!s.midiaId && !s.padrao) { c.fillStyle = '#38d8ee10'; c.fill(); }
      const cen = RMD.pontoSuperficie(s, 0.06, 0.06, H); // nome perto do canto 1 (não cobre o centro)
      c.font = `bold ${12 * lw}px system-ui`; const rot = String(i + 1).padStart(2, '0') + ' ' + s.nome, tw = c.measureText(rot).width;
      c.fillStyle = ativo ? '#0e2a3cdd' : '#0b1220bb'; c.fillRect(cen.x - 4 * lw, cen.y - 11 * lw, tw + 12 * lw, 18 * lw);
      c.fillStyle = ativo ? '#a5f3fc' : '#c9d6e8'; c.fillText(rot, cen.x + 2 * lw, cen.y + 3 * lw);
      if (!ativo) return;
      // recorte (máscara)
      const m = s.mascara;
      if (m.pontos.length) {
        c.beginPath(); m.pontos.forEach((q, k) => { const p = RMD.pontoSuperficie(s, q.u, q.v, H); k ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); }); c.closePath();
        c.strokeStyle = m.invertida ? '#fb7185' : '#a78bfa'; c.lineWidth = 2 * lw; c.setLineDash([8 * lw, 5 * lw]); c.stroke(); c.setLineDash([]);
        if (ferr === 'retangulo' || ferr === 'poligono') m.pontos.forEach((q, k) => alca(c, RMD.pontoSuperficie(s, q.u, q.v, H), R * 0.55, '#a78bfa', String(k + 1), lw, alcaPonto?.tipo === 'masc' && alcaPonto.i === k));
      }
      if (ferr === 'malha') {
        const mm = s.malha, L = mm.colunas + 1;
        c.strokeStyle = '#fbbf2499'; c.lineWidth = lw;
        for (let j = 0; j <= mm.linhas; j++) { c.beginPath(); for (let i2 = 0; i2 <= mm.colunas; i2++) { const p = RMD.pontoControleMalha(s, i2, j, H); i2 ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); } c.stroke(); }
        for (let i2 = 0; i2 <= mm.colunas; i2++) { c.beginPath(); for (let j = 0; j <= mm.linhas; j++) { const p = RMD.pontoControleMalha(s, i2, j, H); j ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); } c.stroke(); }
        for (let j = 0; j <= mm.linhas; j++) for (let i2 = 0; i2 <= mm.colunas; i2++) alca(c, RMD.pontoControleMalha(s, i2, j, H), R * 0.5, '#fbbf24', '', lw, alcaPonto?.tipo === 'malha' && alcaPonto.i === j * L + i2);
      }
      if (ferr === 'cantos' || ferr === 'mover') s.cantos.forEach((p, k) => alca(c, p, ferr === 'cantos' ? R * 0.75 : R * 0.45, '#38d8ee', ferr === 'cantos' ? String(k + 1) : '', lw, alcaPonto?.tipo === 'canto' && alcaPonto.i === k));
    });
    // rascunho do polígono
    const s = sup();
    if (s && rascunho.length) {
      const H = RMD.homografia(s.cantos);
      c.beginPath(); rascunho.forEach((q, k) => { const p = RMD.pontoSuperficie(s, q.u, q.v, H); k ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); });
      c.strokeStyle = '#fbbf24'; c.lineWidth = 2 * lw; c.setLineDash([6 * lw, 5 * lw]); c.stroke(); c.setLineDash([]);
      rascunho.forEach(q => { const p = RMD.pontoSuperficie(s, q.u, q.v, H); c.beginPath(); c.arc(p.x, p.y, 5 * lw, 0, 7); c.fillStyle = '#fbbf24'; c.fill(); });
    }
    c.restore();
  }
  function alca(c, p, r, cor, txt, lw, ativa) {
    c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.fillStyle = ativa ? cor : '#08111ee6'; c.fill(); c.lineWidth = 2.5 * lw; c.strokeStyle = cor; c.stroke();
    if (txt) { c.fillStyle = ativa ? '#04121c' : '#fff'; c.font = `bold ${Math.max(9, r * 0.9)}px system-ui`; c.textAlign = 'center'; c.fillText(txt, p.x, p.y + r * 0.33); c.textAlign = 'left'; }
  }

  /* ------------------------------------------------------------ ferramentas */
  const AJUDAS = {
    mover: 'Toque numa superfície para selecionar e arraste para mover.',
    cantos: 'Arraste os cantos 1-4 até encaixar na superfície real (corrige a perspectiva).',
    malha: 'Arraste os pontos amarelos para deformar a imagem (objetos curvos). Ajuste colunas/linhas no painel.',
    retangulo: 'Arraste dentro da superfície para recortar um retângulo. Arraste os pontos roxos para ajustar.',
    poligono: 'Toque para colocar os pontos do recorte e depois toque em “Concluir forma”.',
  };
  const NOMES = { mover: 'MOVER', cantos: 'CANTOS / PERSPECTIVA', malha: 'MALHA DE DEFORMAÇÃO', retangulo: 'RECORTE RETANGULAR', poligono: 'RECORTE POLIGONAL' };
  function setFerr(f) {
    ferr = f; rascunho = []; alcaPonto = null;
    document.querySelectorAll('[data-ferr]').forEach(b => b.classList.toggle('active', b.dataset.ferr === f));
    $('ajuda').textContent = AJUDAS[f]; $('hudModo').textContent = NOMES[f]; atualizarLeves();
  }
  document.querySelectorAll('[data-ferr]').forEach(b => b.onclick = () => setFerr(b.dataset.ferr));

  function maisPerto(lista, p, lim) { let n = -1, d = lim; lista.forEach((q, i) => { const z = Math.hypot(q.x - p.x, q.y - p.y); if (z < d) { d = z; n = i; } }); return n; }
  over.addEventListener('pointerdown', e => {
    if (!proj) return; const p = ptr(e), R = raio() * 1.4; let s = sup();
    over.setPointerCapture(e.pointerId);
    if (s) {
      const H = RMD.homografia(s.cantos);
      if (ferr === 'cantos' || ferr === 'mover') { const k = maisPerto(s.cantos, p, ferr === 'cantos' ? R : R * 0.8); if (k >= 0) { marcar(); arrasto = { tipo: 'canto', i: k }; alcaPonto = { tipo: 'canto', i: k }; return; } }
      if (ferr === 'malha') {
        const mm = s.malha, L = mm.colunas + 1, lst = []; for (let j = 0; j <= mm.linhas; j++) for (let i = 0; i <= mm.colunas; i++) lst.push(RMD.pontoControleMalha(s, i, j, H));
        const k = maisPerto(lst, p, R); if (k >= 0) { marcar(); if (!mm.d) mm.d = lst.map(() => ({ x: 0, y: 0 })); arrasto = { tipo: 'malha', i: k, base: RMD.aplicarH(H, (k % L) / mm.colunas, Math.floor(k / L) / mm.linhas) }; alcaPonto = { tipo: 'malha', i: k }; return; }
      }
      if ((ferr === 'retangulo' || ferr === 'poligono') && s.mascara.pontos.length && !rascunho.length) {
        const k = maisPerto(s.mascara.pontos.map(q => RMD.pontoSuperficie(s, q.u, q.v, H)), p, R); if (k >= 0) { marcar(); arrasto = { tipo: 'masc', i: k }; alcaPonto = { tipo: 'masc', i: k }; return; }
      }
      if (ferr === 'poligono') { const uv = RMD.uvDoPonto(s, p.x, p.y); if (uv) { rascunho.push({ u: RMD.clamp(uv.u, -0.5, 1.5), v: RMD.clamp(uv.v, -0.5, 1.5) }); atualizarLeves(); } return; }
      if (ferr === 'retangulo') { const uv = RMD.uvDoPonto(s, p.x, p.y); if (uv) { marcar(); arrasto = { tipo: 'retangulo', ini: uv }; } return; }
    }
    // selecionar / mover superfície
    for (let i = proj.superficies.length - 1; i >= 0; i--) {
      const q = proj.superficies[i];
      if (RMD.dentro(q, p.x, p.y)) { if (q.id !== selId) { selId = q.id; painel(); } if (ferr === 'mover' || ferr === 'cantos') { marcar(); arrasto = { tipo: 'mover', ultimo: p }; } return; }
    }
  });
  over.addEventListener('pointermove', e => {
    if (!arrasto || !proj) return; const s = sup(); if (!s) return; const p = ptr(e);
    if (arrasto.tipo === 'canto') s.cantos[arrasto.i] = { x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 };
    else if (arrasto.tipo === 'malha') s.malha.d[arrasto.i] = { x: p.x - arrasto.base.x, y: p.y - arrasto.base.y };
    else if (arrasto.tipo === 'masc') { const uv = RMD.uvDoPonto(s, p.x, p.y); if (uv) s.mascara.pontos[arrasto.i] = { u: uv.u, v: uv.v }; }
    else if (arrasto.tipo === 'retangulo') { const uv = RMD.uvDoPonto(s, p.x, p.y); if (uv) { const a = arrasto.ini; s.mascara.pontos = [{ u: a.u, v: a.v }, { u: uv.u, v: a.v }, { u: uv.u, v: uv.v }, { u: a.u, v: uv.v }]; } }
    else if (arrasto.tipo === 'mover') { const dx = p.x - arrasto.ultimo.x, dy = p.y - arrasto.ultimo.y; arrasto.ultimo = p; s.cantos = s.cantos.map(q => ({ x: q.x + dx, y: q.y + dy })); }
    mudou(false);
  });
  const fim = () => { if (arrasto?.tipo === 'retangulo') { const s = sup(); if (s && s.mascara.pontos.length === 4) { const a = s.mascara.pontos[0], b = s.mascara.pontos[2]; if (Math.abs(a.u - b.u) < 0.01 || Math.abs(a.v - b.v) < 0.01) { s.mascara.pontos = []; historia.pop(); } else status('Recorte aplicado'); } } arrasto = null; painel(); };
  over.addEventListener('pointerup', fim); over.addEventListener('pointercancel', fim);
  over.addEventListener('dblclick', () => { if (ferr === 'poligono' && rascunho.length >= 3) concluirForma(); });
  function concluirForma() { const s = sup(); if (!s || rascunho.length < 3) return; marcar(); s.mascara.pontos = rascunho.slice(); rascunho = []; mudou(true); status('Recorte aplicado à superfície'); }
  function limparMascara() { const s = sup(); if (!s) return; marcar(); s.mascara.pontos = []; rascunho = []; mudou(true); status('Recorte removido'); }

  /* ------------------------------------------------------------ mídia */
  $('bAddMidia').onclick = $('bEscolher').onclick = $('bAddMidia2').onclick = () => { $('arqMidia').value = ''; $('arqMidia').click(); };
  $('arqMidia').onchange = e => { const l = Array.from(e.target.files || []); e.target.value = ''; importarArquivos(l, true); };
  const palco = $('palco');
  palco.addEventListener('dragover', e => { e.preventDefault(); palco.classList.add('solta'); });
  palco.addEventListener('dragleave', () => palco.classList.remove('solta'));
  palco.addEventListener('drop', e => { e.preventDefault(); palco.classList.remove('solta'); importarArquivos(Array.from(e.dataTransfer?.files || []), true); });
  async function importarArquivos(arqs, usar) {
    if (!arqs.length) return;
    let primeiro = null, ok = 0;
    for (const a of arqs) {
      const tipo = RMD.formatoAceito(a);
      if (!tipo) { toast('“' + a.name + '” não é imagem nem vídeo. Use JPG, PNG, WEBP, SVG, MP4 ou WebM.', 'erro'); continue; }
      toast('Abrindo ' + (a.name || 'arquivo') + '…', 'aviso', 20000);
      try {
        let info, mime, copia;
        const pronta = tipo === 'imagem' ? await RMD.prepararImagem(a) : null;
        if (pronta) { info = { w: pronta.w, h: pronta.h }; mime = pronta.mime; copia = pronta.blob; }
        else {
          info = await RMD.testarArquivo(a, tipo);
          mime = a.type || (tipo === 'video' ? 'video/mp4' : 'image/jpeg');
          // No Android, guardar o arquivo da galeria direto no banco pode falhar: guarda uma cópia dos bytes.
          copia = new Blob([await a.arrayBuffer()], { type: mime });
        }
        const m = { id: RMD.novoId('mid'), nome: a.name || ('midia-' + Date.now()), tipo, mime, tamanho: a.size, largura: info.w, altura: info.h, criado: Date.now(), blob: copia };
        await RMD.db.salvarMidia(m);
        if (!primeiro) primeiro = m; ok++;
      } catch (err) { toast('“' + (a.name || 'arquivo') + '”: ' + (err && err.name === 'QuotaExceededError' ? 'sem espaço no aparelho para guardar.' : (err && err.message) || err), 'erro', 15000); }
    }
    await carregarBiblioteca();
    if (!ok && arqs.length) return;
    if (primeiro && usar) {
      marcar();
      let s = sup();
      if (!s) { s = RMD.novaSuperficie(proj); proj.superficies.push(s); selId = s.id; }
      s.midiaId = primeiro.id; s.padrao = null;
      if (proj.superficies.length === 1 && primeiro.largura && !s.cantosEditados) ajustarCantosAMidia(s, primeiro);
      mudou(true);
      if (document.body.classList.contains('celular')) fecharFolha();
      toast(ok > 1 ? ok + ' arquivos adicionados. “' + primeiro.nome + '” foi para a superfície selecionada.' : '“' + primeiro.nome + '” carregado na ' + s.nome + '.', 'ok');
    }
  }
  function ajustarCantosAMidia(s, m) { /* na primeira mídia, a superfície ocupa o projetor inteiro */ const W = proj.largura, H = proj.altura; s.cantos = [{ x: 0, y: 0 }, { x: W, y: 0 }, { x: W, y: H }, { x: 0, y: H }]; }
  async function carregarBiblioteca() {
    try { biblioteca = await RMD.db.midias(); } catch (e) { biblioteca = []; toast('Banco local indisponível: ' + e.message, 'erro'); }
    for (const m of biblioteca) if (!thumbs.has(m.id)) thumbs.set(m.id, null);
    painel();
  }
  async function thumbDe(m, img) {
    if (thumbs.get(m.id)) { img.src = thumbs.get(m.id); return; }
    if (m.tipo !== 'imagem') return;
    const d = await RMD.db.midia(m.id); if (!d) return; const u = URL.createObjectURL(d.blob); thumbs.set(m.id, u); img.src = u;
  }
  async function apagarMidia(id) {
    const usos = proj.superficies.filter(s => s.midiaId === id).length;
    if (!confirm('Remover este arquivo do aparelho?' + (usos ? ' Ele está em ' + usos + ' superfície(s) deste projeto.' : ''))) return;
    marcar(); proj.superficies.forEach(s => { if (s.midiaId === id) s.midiaId = null; });
    await RMD.db.apagarMidia(id); rend.esquecer(id); canal.postMessage({ tipo: 'midia-apagada', id });
    const u = thumbs.get(id); if (u) URL.revokeObjectURL(u); thumbs.delete(id);
    await carregarBiblioteca(); mudou(true); status('Arquivo removido');
  }

  /* ------------------------------------------------------------ vídeo */
  function videoSel() { const s = sup(); return s && s.midiaId ? rend.video(s.midiaId) : null; }
  function tocarPausar() {
    const s = sup(); if (!s) return; const v = videoSel(); if (!v) return toast('A superfície selecionada não tem vídeo.', 'aviso');
    marcar(); s.video.tocando = !(s.video.tocando !== false && !v.paused);
    rend.aplicarTransporte(proj, null); mudou(false); botoesVideo();
  }
  function reiniciar() { const s = sup(); const v = videoSel(); if (!v) return; v.currentTime = 0; s.video.tocando = true; rend.aplicarTransporte(proj, null); canal.postMessage({ tipo: 'transporte', transporte: { [s.id]: { tempo: 0 } } }); mudou(false); botoesVideo(); }
  function botoesVideo() {
    const s = sup(), e = s && s.midiaId && rend.midias.get(s.midiaId), ehVideo = !!(e && e.tipo === 'video');
    const tocando = ehVideo && s.video.tocando !== false;
    ['bTocar', 'bTocar2'].forEach(id => { $(id).disabled = !ehVideo; $(id).textContent = tocando ? 'Ⅱ Pausar' : '▶ Reproduzir'; });
    $('bReiniciar').disabled = !ehVideo; $('grpVideo').classList.toggle('hidden', !ehVideo);
  }
  $('bTocar').onclick = $('bTocar2').onclick = tocarPausar; $('bReiniciar').onclick = reiniciar;

  /* ------------------------------------------------------------ painel lateral */
  document.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => abrirAba(b.dataset.aba));
  function abrirAba(a) { document.querySelectorAll('[data-aba]').forEach(x => x.classList.toggle('active', x.dataset.aba === a)); ['sup', 'midia', 'proj'].forEach(t => $('aba-' + t).classList.toggle('hidden', t !== a)); if (a === 'proj') listarProjetos(); }
  function el(tag, attrs, ...filhos) { const e = document.createElement(tag); Object.entries(attrs || {}).forEach(([k, v]) => { if (k === 'class') e.className = v; else if (k.startsWith('on')) e[k] = v; else e.setAttribute(k, v); }); filhos.flat().forEach(f => e.append(f)); return e; }
  const PADROES = { grade: 'Grade de calibração', barras: 'Barras de cores', branca: 'Tela branca', preta: 'Preta (apagada)' };
  function descricao(s) { if (s.padrao) return PADROES[s.padrao]; const m = biblioteca.find(x => x.id === s.midiaId); return m ? m.nome : 'Sem conteúdo'; }
  function painel() {
    if (!proj) return;
    // lista de superfícies
    const ls = $('listaSup'); ls.innerHTML = '';
    proj.superficies.forEach((s, i) => {
      const olho = el('button', { title: s.visivel ? 'Ocultar' : 'Mostrar', onclick: ev => { ev.stopPropagation(); marcar(); s.visivel = !s.visivel; mudou(true); } }, s.visivel ? '👁' : '🚫');
      ls.append(el('div', { class: 'item' + (s.id === selId ? ' sel' : ''), onclick: () => { selId = s.id; rascunho = []; painel(); } },
        el('div', { class: 'n' }, String(i + 1).padStart(2, '0')), el('div', { class: 't' }, el('strong', {}, s.nome), el('span', {}, descricao(s) + (proj.saidas.length > 1 ? ' · Projetor ' + (s.saida || 1) : ''))), olho));
    });
    if (!proj.superficies.length) ls.append(el('div', { class: 'vazio' }, 'Nenhuma superfície. Toque em “＋ Superfície”.'));
    const s = sup();
    $('propsSup').classList.toggle('hidden', !s);
    ['bDupSup', 'bSobeSup', 'bDesceSup', 'bApagaSup'].forEach(id => $(id).disabled = !s);
    if (s) {
      if (document.activeElement !== $('supNome')) $('supNome').value = s.nome;
      const sc = $('supConteudo'); sc.innerHTML = '';
      sc.append(el('option', { value: '' }, '— Sem conteúdo —'));
      const gm = el('optgroup', { label: 'Mídias' }); biblioteca.forEach(m => gm.append(el('option', { value: 'm:' + m.id }, (m.tipo === 'video' ? '▶ ' : '▧ ') + m.nome))); sc.append(gm);
      const gp = el('optgroup', { label: 'Padrões de teste' }); Object.entries(PADROES).forEach(([k, v]) => gp.append(el('option', { value: 'p:' + k }, v))); sc.append(gp);
      sc.value = s.padrao ? 'p:' + s.padrao : s.midiaId ? 'm:' + s.midiaId : '';
      const ss = $('supSaida'); ss.innerHTML = ''; proj.saidas.forEach(g => ss.append(el('option', { value: g.id }, g.nome))); ss.value = s.saida || 1; $('campoSaida').classList.toggle('hidden', proj.saidas.length < 2);
      rng('supOpac', 'oOpac', Math.round(s.opacidade * 100), '%'); rng('supBrilho', 'oBrilho', Math.round((s.brilho ?? 1) * 100), '%');
      $('malhaCol').value = s.malha.colunas; $('malhaLin').value = s.malha.linhas;
      rng('mascSuave', 'oSuave', s.mascara.suave || 0, '');
      const b = s.bordas; rng('borE', 'oBe', Math.round(b.e * 100), '%'); rng('borD', 'oBd', Math.round(b.d * 100), '%'); rng('borC', 'oBc', Math.round(b.c * 100), '%'); rng('borB', 'oBb', Math.round(b.b * 100), '%');
      $('borGama').value = Math.round((b.gama || 1.8) * 10); $('oGama').textContent = (b.gama || 1.8).toFixed(1);
      $('midAjuste').value = s.ajuste; rng('midEscala', 'oEscala', Math.round(s.escala * 100), '%'); rng('midDesX', 'oDesX', Math.round(s.desX * 100), ''); rng('midDesY', 'oDesY', Math.round(s.desY * 100), '');
      rng('vidVol', 'oVol', s.video.volume || 0, '%'); $('vidLaco').checked = s.video.laco !== false;
    }
    $('grpAjusteMidia').classList.toggle('hidden', !(s && s.midiaId));
    // biblioteca
    const lm = $('listaMidia'); lm.innerHTML = '';
    if (!biblioteca.length) lm.append(el('div', { class: 'vazio' }, 'Nenhum arquivo ainda. Toque em “＋ Adicionar”.'));
    biblioteca.forEach(m => {
      const img = el('img', { class: 'thumb', alt: '' }); if (m.tipo === 'imagem') thumbDe(m, img);
      const th = m.tipo === 'video' ? el('div', { class: 'thumb' }, '▶') : img;
      const usando = s && s.midiaId === m.id;
      lm.append(el('div', { class: 'item' + (usando ? ' sel' : '') }, th, el('div', { class: 't' }, el('strong', {}, m.nome), el('span', {}, (m.tipo === 'video' ? 'Vídeo' : 'Imagem') + ' · ' + tamanho(m.tamanho))),
        el('button', { title: 'Usar na superfície selecionada', onclick: () => usarMidia(m.id) }, usando ? '✓' : 'Usar'), el('button', { class: 'danger', title: 'Remover', onclick: () => apagarMidia(m.id) }, '🗑')));
    });
    // projeto
    if (document.activeElement !== $('projNome')) $('projNome').value = proj.nome;
    if (document.activeElement !== $('projL')) $('projL').value = proj.largura;
    if (document.activeElement !== $('projA')) $('projA').value = proj.altura;
    const lsd = $('listaSaidas'); lsd.innerHTML = '';
    proj.saidas.forEach(g => {
      const aberta = saidasAbertas.has(g.id);
      const item = el('div', { class: 'item' }, el('div', { class: 'n' }, String(g.id)), el('div', { class: 't' }, el('strong', {}, g.nome), el('span', {}, `${Math.round(g.w)}×${Math.round(g.h)} a partir de (${Math.round(g.x)}, ${Math.round(g.y)})` + (aberta ? ' · aberta' : ''))),
        el('button', { onclick: () => abrirSaida(g.id) }, 'Abrir'), el('button', { onclick: () => editarSaida(g) }, '✎'));
      if (proj.saidas.length > 1) item.append(el('button', { class: 'danger', onclick: () => apagarSaida(g.id) }, '🗑'));
      lsd.append(item);
    });
    $('nomeProjetoTopo').textContent = proj.nome.toUpperCase();
    atualizarLeves(); botoesVideo();
  }
  function rng(id, out, v, suf) { if (document.activeElement !== $(id)) $(id).value = v; $(out).textContent = v + suf; }
  function tamanho(b) { return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
  function atualizarLeves() {
    if (!proj) return;
    const s = sup();
    $('vazio').classList.toggle('hidden', proj.superficies.some(x => x.midiaId || x.padrao) || !!proj.saida.padrao);
    $('hudRes').textContent = proj.largura + ' × ' + proj.altura;
    $('hudPreta').classList.toggle('hidden', !proj.saida.preta);
    $('hudPadrao').classList.toggle('hidden', !proj.saida.padrao); $('hudPadrao').textContent = proj.saida.padrao ? 'PROJETOR: ' + (PADROES[proj.saida.padrao] || proj.saida.padrao).toUpperCase() : '';
    $('bPretaTopo').classList.toggle('alerta', !!proj.saida.preta); $('bPretaTopo').textContent = proj.saida.preta ? '■ Tela preta (ligada)' : '■ Tela preta';
    $('bTeste').classList.toggle('active', proj.saida.padrao === 'grade');
    $('bConcluir').disabled = rascunho.length < 3;
    $('mChipNome').textContent = NOMES[ferr] + (s ? ' · ' + s.nome : '');
    $('mChipOk').classList.toggle('hidden', rascunho.length < 3); $('mChipCancela').classList.toggle('hidden', !rascunho.length);
    $('bLimparMasc').disabled = !(s && s.mascara.pontos.length) && !rascunho.length;
    $('infoSup').textContent = s ? s.nome + ' · ' + descricao(s) : 'Nenhuma superfície selecionada';
    $('infoPontos').textContent = s ? (s.mascara.pontos.length ? s.mascara.pontos.length + ' pontos de recorte' : 'sem recorte') + ' · malha ' + s.malha.colunas + '×' + s.malha.linhas : '';
  }
  function usarMidia(id) { const s = sup(); if (!s) return toast('Selecione ou crie uma superfície primeiro.', 'aviso'); marcar(); s.midiaId = id; s.padrao = null; mudou(true); status('Mídia aplicada na ' + s.nome); }

  // campos da superfície
  const comSup = fn => e => { const s = sup(); if (!s) return; fn(s, e); };
  $('supNome').onchange = comSup((s, e) => { marcar(); s.nome = e.target.value.trim() || s.nome; mudou(true); });
  $('supConteudo').onchange = comSup((s, e) => { marcar(); const v = e.target.value; s.midiaId = v.startsWith('m:') ? v.slice(2) : null; s.padrao = v.startsWith('p:') ? v.slice(2) : null; mudou(true); });
  $('supSaida').onchange = comSup((s, e) => { marcar(); s.saida = +e.target.value; mudou(true); });
  const deslizante = (id, aplica) => { const x = $(id); x.addEventListener('pointerdown', () => marcar()); x.addEventListener('keydown', () => marcar()); x.oninput = comSup((s, e) => { aplica(s, +e.target.value); mudou(false); painelValores(); }); };
  deslizante('supOpac', (s, v) => s.opacidade = v / 100); deslizante('supBrilho', (s, v) => s.brilho = v / 100);
  deslizante('mascSuave', (s, v) => s.mascara.suave = v);
  deslizante('borE', (s, v) => s.bordas.e = v / 100); deslizante('borD', (s, v) => s.bordas.d = v / 100); deslizante('borC', (s, v) => s.bordas.c = v / 100); deslizante('borB', (s, v) => s.bordas.b = v / 100);
  deslizante('borGama', (s, v) => s.bordas.gama = v / 10);
  deslizante('midEscala', (s, v) => s.escala = v / 100); deslizante('midDesX', (s, v) => s.desX = v / 100); deslizante('midDesY', (s, v) => s.desY = v / 100);
  deslizante('vidVol', (s, v) => s.video.volume = v);
  function painelValores() { const s = sup(); if (!s) return; $('oOpac').textContent = Math.round(s.opacidade * 100) + '%'; $('oBrilho').textContent = Math.round(s.brilho * 100) + '%'; $('oSuave').textContent = s.mascara.suave; $('oBe').textContent = Math.round(s.bordas.e * 100) + '%'; $('oBd').textContent = Math.round(s.bordas.d * 100) + '%'; $('oBc').textContent = Math.round(s.bordas.c * 100) + '%'; $('oBb').textContent = Math.round(s.bordas.b * 100) + '%'; $('oGama').textContent = s.bordas.gama.toFixed(1); $('oEscala').textContent = Math.round(s.escala * 100) + '%'; $('oDesX').textContent = Math.round(s.desX * 100); $('oDesY').textContent = Math.round(s.desY * 100); $('oVol').textContent = s.video.volume + '%'; }
  $('vidLaco').onchange = comSup((s, e) => { marcar(); s.video.laco = e.target.checked; rend.aplicarTransporte(proj, null); mudou(false); });
  $('midAjuste').onchange = comSup((s, e) => { marcar(); s.ajuste = e.target.value; mudou(false); });
  $('bZerarAjuste').onclick = comSup(s => { marcar(); s.escala = 1; s.desX = 0; s.desY = 0; s.ajuste = 'contain'; mudou(true); });
  $('bInverter').onclick = comSup(s => { marcar(); s.mascara.invertida = !s.mascara.invertida; mudou(true); status(s.mascara.invertida ? 'Recorte invertido: some o que está dentro' : 'Recorte normal'); });
  $('bLimparMasc').onclick = $('bLimparMasc2').onclick = () => { if (rascunho.length) { rascunho = []; atualizarLeves(); } else limparMascara(); };
  $('bConcluir').onclick = concluirForma;
  const regiaoDe = s => proj.saidas.find(g => g.id === (s.saida || 1)) || { x: 0, y: 0, w: proj.largura, h: proj.altura };
  $('bPreencher').onclick = comSup(s => { marcar(); const g = regiaoDe(s); s.cantos = [{ x: g.x, y: g.y }, { x: g.x + g.w, y: g.y }, { x: g.x + g.w, y: g.y + g.h }, { x: g.x, y: g.y + g.h }]; mudou(true); status('Superfície ocupa o projetor inteiro'); });
  $('bCentralizar').onclick = comSup(s => { marcar(); const g = regiaoDe(s), cx = s.cantos.reduce((a, p) => a + p.x, 0) / 4, cy = s.cantos.reduce((a, p) => a + p.y, 0) / 4, dx = g.x + g.w / 2 - cx, dy = g.y + g.h / 2 - cy; s.cantos = s.cantos.map(p => ({ x: p.x + dx, y: p.y + dy })); mudou(true); });
  $('bRetoCantos').onclick = comSup(s => { marcar(); const xs = s.cantos.map(p => p.x), ys = s.cantos.map(p => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); s.cantos = [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }]; mudou(true); status('Perspectiva desfeita (retângulo)'); });
  function malhaNova(s, col, lin) { s.malha = { colunas: RMD.clamp(col | 0 || 3, 1, 12), linhas: RMD.clamp(lin | 0 || 3, 1, 12), d: null }; }
  $('malhaCol').onchange = $('malhaLin').onchange = comSup(s => { marcar(); const tinha = !!s.malha.d; malhaNova(s, +$('malhaCol').value, +$('malhaLin').value); mudou(true); if (tinha) toast('A malha mudou de tamanho e voltou ao formato original.', 'aviso'); });
  $('bZerarMalha').onclick = comSup(s => { marcar(); s.malha.d = null; mudou(true); status('Malha restaurada'); });

  // superfícies
  $('bNovaSup').onclick = () => { marcar(); const s = RMD.novaSuperficie(proj); proj.superficies.push(s); selId = s.id; setFerr('cantos'); mudou(true); abrirAba('sup'); status(s.nome + ' criada. Arraste os cantos até o objeto real.'); };
  $('bDupSup').onclick = comSup(s => { marcar(); const c = JSON.parse(JSON.stringify(s)); c.id = RMD.novoId('sup'); c.nome = s.nome + ' (cópia)'; c.cantos = c.cantos.map(p => ({ x: p.x + 40, y: p.y + 40 })); proj.superficies.splice(idxSup() + 1, 0, c); selId = c.id; mudou(true); });
  $('bApagaSup').onclick = comSup(s => { if (!confirm('Excluir “' + s.nome + '”?')) return; marcar(); const i = idxSup(); proj.superficies.splice(i, 1); selId = proj.superficies[Math.min(i, proj.superficies.length - 1)]?.id || null; mudou(true); status('Superfície excluída (Ctrl+Z desfaz)'); });
  $('bSobeSup').onclick = () => mover(1); $('bDesceSup').onclick = () => mover(-1);
  function mover(d) { const i = idxSup(), j = i + d; if (i < 0 || j < 0 || j >= proj.superficies.length) return; marcar(); const l = proj.superficies; [l[i], l[j]] = [l[j], l[i]]; mudou(true); }

  // projeto
  $('projNome').onchange = e => { marcar(); proj.nome = e.target.value.trim() || 'Projeto sem nome'; mudou(true); };
  function mudarResolucao(w, h) {
    w = RMD.clamp(Math.round(w) || 1920, 320, 7680); h = RMD.clamp(Math.round(h) || 1080, 180, 4320);
    if (w === proj.largura && h === proj.altura) return;
    marcar(); const fx = w / proj.largura, fy = h / proj.altura;
    proj.superficies.forEach(s => { s.cantos = s.cantos.map(p => ({ x: p.x * fx, y: p.y * fy })); if (s.malha.d) s.malha.d = s.malha.d.map(p => ({ x: p.x * fx, y: p.y * fy })); });
    proj.saidas.forEach(g => { g.x *= fx; g.w *= fx; g.y *= fy; g.h *= fy; });
    proj.largura = w; proj.altura = h; ajustarPalco(); mudou(true); status('Resolução: ' + w + ' × ' + h);
  }
  $('projL').onchange = $('projA').onchange = () => mudarResolucao(+$('projL').value, +$('projA').value);
  $('projPreset').onchange = e => { const [w, h] = e.target.value.split('x').map(Number); if (w) mudarResolucao(w * (proj.saidas.length > 1 ? proj.largura / proj.saidas[0].w : 1), h); e.target.value = ''; };
  $('bAddSaida').onclick = () => {
    marcar(); const ult = proj.saidas[proj.saidas.length - 1], id = Math.max(...proj.saidas.map(g => g.id)) + 1;
    // novo projetor ao lado direito, com 15% de sobreposição para a mistura de bordas
    const larg = ult.w, sobre = Math.round(larg * 0.15), x = ult.x + larg - sobre;
    if (x + larg > proj.largura) proj.largura = Math.round(x + larg);
    proj.saidas.push({ id, nome: 'Projetor ' + id, x, y: ult.y, w: larg, h: ult.h });
    ajustarPalco(); mudou(true); toast('Projetor ' + id + ' criado à direita, com 15% de área em comum. Abra a saída dele e arraste para o segundo projetor.', 'ok', 7000);
  };
  function editarSaida(g) {
    const r = prompt('Parte da área de trabalho para “' + g.nome + '” (x, y, largura, altura):', [g.x, g.y, g.w, g.h].map(Math.round).join(', '));
    if (!r) return; const v = r.split(/[ ,;x]+/).map(Number);
    if (v.length !== 4 || v.some(n => !Number.isFinite(n)) || v[2] < 100 || v[3] < 100) return toast('Use 4 números: x, y, largura, altura.', 'erro');
    marcar(); Object.assign(g, { x: v[0], y: v[1], w: v[2], h: v[3] }); mudou(true);
  }
  function apagarSaida(id) { if (!confirm('Remover o Projetor ' + id + '?')) return; marcar(); proj.saidas = proj.saidas.filter(g => g.id !== id); proj.superficies.forEach(s => { if ((s.saida || 1) === id) s.saida = proj.saidas[0].id; }); mudou(true); }
  function abrirSaida(n) {
    n = n || 1;
    const w = window.open('./output.html?saida=' + n, 'RMDProjetor' + n, 'popup,width=1280,height=720');
    if (!w) { toast('O navegador bloqueou a janela do projetor. Toque no ícone de pop-up bloqueado na barra de endereço e permita para este site.', 'erro', 10000); return; }
    janelas.set(n, w); setTimeout(enviar, 300); setTimeout(enviar, 1200);
    status('Janela do projetor aberta: arraste para a tela do projetor e toque em Tela cheia (ou duplo clique).');
  }
  $('bSaida').onclick = () => abrirSaida(1);
  function setPreta(v) { marcar(); proj.saida.preta = v ?? !proj.saida.preta; mudou(false); atualizarLeves(); status(proj.saida.preta ? 'Projetor em tela preta' : 'Projetor mostrando o conteúdo'); }
  $('bPretaTopo').onclick = () => setPreta(); $('pPreta').onclick = () => setPreta(true);
  function setPadrao(p) { marcar(); proj.saida.padrao = p; if (p) proj.saida.preta = false; mudou(false); atualizarLeves(); status(p ? 'Projetor mostrando: ' + PADROES[p] : 'Projetor mostrando o conteúdo'); if (p && !saidasAbertas.size) toast('Abra a saída (▣ Abrir saída) para ver o padrão no projetor.', 'aviso'); }
  $('pGrade').onclick = () => setPadrao('grade'); $('pBarras').onclick = () => setPadrao('barras'); $('pBranca').onclick = () => setPadrao('branca');
  $('pDesliga').onclick = () => { marcar(); proj.saida.padrao = null; proj.saida.preta = false; proj.saida.ids = false; mudou(false); atualizarLeves(); status('Projetor mostrando o conteúdo'); };
  $('pIds').onclick = () => { marcar(); proj.saida.ids = !proj.saida.ids; mudou(false); status(proj.saida.ids ? 'Números das superfícies aparecendo no projetor' : 'Números ocultos'); };
  $('bTeste').onclick = () => setPadrao(proj.saida.padrao === 'grade' ? null : 'grade');
  $('bGrade').onclick = () => { grade = !grade; $('bGrade').classList.toggle('active', grade); };
  $('bAjustarVista').onclick = () => { ajustarPalco(); status('Visualização ajustada'); };
  $('bTelaCheia').onclick = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => toast('Tela cheia não permitida aqui.', 'aviso')); else document.exitFullscreen?.(); };
  document.addEventListener('fullscreenchange', () => setTimeout(ajustarPalco, 100));
  $('bDesfazer').onclick = desfazer; $('bRefazer').onclick = refazer;
  $('bAmbiente').onclick = () => { const w = window.open('./environment.html', 'RMDAmbiente'); if (!w) return toast('O navegador bloqueou a nova aba. Permita pop-ups para este site.', 'erro'); setTimeout(enviar, 400); setTimeout(enviar, 1500); status('Prévia no ambiente aberta em outra aba.'); };
  $('bProjetos').onclick = () => abrirAba('proj');

  /* ------------------------------------------------------------ projetos */
  async function listarProjetos() {
    const l = $('listaProj'); let lista = [];
    try { lista = await RMD.db.projetos(); } catch (e) { l.textContent = 'Banco local indisponível: ' + e.message; return; }
    l.innerHTML = '';
    lista.forEach(p => {
      const atual = p.id === proj.id, data = new Date(p.atualizado || Date.now()).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
      l.append(el('div', { class: 'item' + (atual ? ' sel' : '') }, el('div', { class: 't' }, el('strong', {}, p.nome || 'Sem nome'), el('span', {}, (atual ? 'aberto · ' : '') + data + ' · ' + (p.dados?.superficies?.length || 0) + ' superfície(s)')),
        atual ? '' : el('button', { onclick: () => abrirProjeto(p.id) }, 'Abrir'),
        el('button', { title: 'Duplicar', onclick: () => duplicarProjeto(p) }, '⧉'),
        el('button', { title: 'Renomear', onclick: () => renomearProjeto(p) }, '✎'),
        atual ? '' : el('button', { class: 'danger', title: 'Excluir', onclick: () => excluirProjeto(p) }, '🗑')));
    });
  }
  async function abrirProjeto(id) {
    await salvar();
    const p = await RMD.db.projeto(id); if (!p) return toast('Projeto não encontrado', 'erro');
    carregar(p.dados); listarProjetos(); toast('Projeto “' + proj.nome + '” aberto.', 'ok');
  }
  async function duplicarProjeto(p) { const c = JSON.parse(JSON.stringify(p.dados)); c.id = RMD.novoId('proj'); c.nome = (p.nome || 'Projeto') + ' (cópia)'; c.atualizado = Date.now(); await RMD.db.salvarProjeto({ id: c.id, nome: c.nome, atualizado: c.atualizado, dados: c }); listarProjetos(); status('Projeto duplicado'); }
  async function renomearProjeto(p) { const n = prompt('Novo nome do projeto:', p.nome); if (!n || !n.trim()) return; if (p.id === proj.id) { marcar(); proj.nome = n.trim(); mudou(true); await salvar(); } else { p.nome = n.trim(); p.dados.nome = p.nome; await RMD.db.salvarProjeto(p); } listarProjetos(); }
  async function excluirProjeto(p) { if (!confirm('Excluir o projeto “' + p.nome + '”? As mídias continuam na biblioteca.')) return; await RMD.db.apagarProjeto(p.id); listarProjetos(); status('Projeto excluído'); }
  $('bNovoProj').onclick = async () => { const n = prompt('Nome do novo projeto:', 'Novo projeto'); if (n === null) return; await salvar(); carregar(RMD.novoProjeto(n.trim() || 'Novo projeto')); await salvar(); listarProjetos(); toast('Projeto novo criado.', 'ok'); };

  // exportar / importar
  function baixar(blob, nome) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  const nomeArq = () => (proj.nome || 'projeto').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w-]+/g, '-').replace(/^-|-$/g, '') || 'projeto';
  $('bExportar').onclick = () => { baixar(new Blob([JSON.stringify(proj, null, 1)], { type: 'application/json' }), nomeArq() + '.rmdproj.json'); status('Configuração exportada'); };
  $('bExportarTudo').onclick = async () => {
    status('Montando o pacote com as mídias…', 'aviso');
    try {
      const ids = [...new Set(proj.superficies.map(s => s.midiaId).filter(Boolean))], midias = [];
      for (const id of ids) { const m = await RMD.db.midia(id); if (m) midias.push({ id: m.id, nome: m.nome, tipo: m.tipo, mime: m.mime, tamanho: m.tamanho, largura: m.largura, altura: m.altura, b64: await RMD.blobParaBase64(m.blob) }); }
      baixar(new Blob([JSON.stringify({ app: 'RMD Projection Studio', pacote: 1, projeto: proj, midias })], { type: 'application/json' }), nomeArq() + '.rmdpack.json');
      status('Pacote exportado com ' + midias.length + ' mídia(s)');
    } catch (e) { toast('Não foi possível montar o pacote: ' + e.message, 'erro'); }
  };
  $('bImportar').onclick = () => { $('arqProjeto').value = ''; $('arqProjeto').click(); };
  $('arqProjeto').onchange = async e => {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      let p;
      if (d && d.pacote && d.projeto) {
        for (const m of d.midias || []) await RMD.db.salvarMidia({ id: m.id, nome: m.nome, tipo: m.tipo, mime: m.mime, tamanho: m.tamanho, largura: m.largura, altura: m.altura, criado: Date.now(), blob: RMD.base64ParaBlob(m.b64, m.mime) });
        p = RMD.normalizar(d.projeto);
      } else p = RMD.normalizar(d);
      const existe = await RMD.db.projeto(p.id); if (existe) { p.id = RMD.novoId('proj'); p.nome += ' (importado)'; }
      await salvar(); await carregarBiblioteca(); carregar(p); await salvar(); listarProjetos();
      const faltam = p.superficies.filter(s => s.midiaId && !biblioteca.some(m => m.id === s.midiaId)).length;
      toast('Projeto “' + p.nome + '” importado.' + (faltam ? ' ' + faltam + ' superfície(s) precisam da mídia: escolha de novo na aba Mídia.' : ''), faltam ? 'aviso' : 'ok', 8000);
    } catch (err) { toast('Não foi possível abrir o projeto: ' + err.message, 'erro'); }
  };

  /* ------------------------------------------------------------ teclado */
  document.addEventListener('keydown', e => {
    if (e.target.matches('input,select,textarea')) return;
    const k = e.key.toLowerCase(), ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && k === 'z') { e.preventDefault(); return desfazer(); }
    if (ctrl && (k === 'y' || (e.shiftKey && k === 'z'))) { e.preventDefault(); return refazer(); }
    if (ctrl && k === 's') { e.preventDefault(); salvar(); return toast('Projeto salvo neste aparelho.', 'ok'); }
    if (ctrl) return;
    if (k === 'v') setFerr('mover'); else if (k === 'c') setFerr('cantos'); else if (k === 'm') setFerr('malha'); else if (k === 'r') setFerr('retangulo'); else if (k === 'p') setFerr('poligono');
    else if (k === 'b') setPreta(); else if (k === 'f') abrirSaida(1);
    else if (k === 'enter' && rascunho.length >= 3) concluirForma();
    else if (k === 'escape' && pj.ativo) { sairProjecao(); }
    else if (k === 'escape') { rascunho = []; alcaPonto = null; atualizarLeves(); }
    else if (k === ' ') { e.preventDefault(); tocarPausar(); }
    else if (k.startsWith('arrow') && alcaPonto && sup()) {
      e.preventDefault(); const s = sup(), d = e.shiftKey ? 10 : 1, dx = k === 'arrowleft' ? -d : k === 'arrowright' ? d : 0, dy = k === 'arrowup' ? -d : k === 'arrowdown' ? d : 0;
      marcar();
      if (alcaPonto.tipo === 'canto') { const p = s.cantos[alcaPonto.i]; s.cantos[alcaPonto.i] = { x: p.x + dx, y: p.y + dy }; }
      else if (alcaPonto.tipo === 'malha' && s.malha.d) { const p = s.malha.d[alcaPonto.i]; s.malha.d[alcaPonto.i] = { x: p.x + dx, y: p.y + dy }; }
      mudou(false);
    } else if ((k === 'delete' || k === 'backspace') && ferr === 'poligono' && rascunho.length) { rascunho.pop(); atualizarLeves(); }
  });

  /* ------------------------------------------------------------ instalar (PWA) */
  let pedidoInstalar = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedidoInstalar = e; $('instInfo').textContent = 'Pronto para instalar neste aparelho.'; });
  addEventListener('appinstalled', () => { $('instInfo').textContent = 'Instalado. Procure o ícone “RMD Projection Studio”.'; });
  $('bInstalar').onclick = async () => {
    if (matchMedia('(display-mode: standalone)').matches) return toast('O aplicativo já está aberto como aplicativo instalado.', 'ok');
    if (pedidoInstalar) { pedidoInstalar.prompt(); const r = await pedidoInstalar.userChoice; pedidoInstalar = null; if (r.outcome === 'accepted') toast('Instalando…', 'ok'); }
    else toast('No Chrome/Edge: menu ⋮ › “Instalar aplicativo” (ou “Adicionar à tela inicial” no Android).', 'aviso', 8000);
  };
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('./sw.js?v=3.2.2', { updateViaCache: 'none' }).then(r => r.update()).catch(() => { }));

  /* ------------------------------------------------------------ controle pelo celular (servidor local) */
  let remoto = { ativo: false, tEnv: 0, celulares: 0 };
  async function iniciarRemoto() {
    let info = null;
    try { const r = await fetch('./api/info', { cache: 'no-store' }); if (r.ok) info = await r.json(); } catch (_) { }
    if (!info || !info.rmd) {
      $('celInfo').innerHTML = 'Para controlar pelo celular, abra o Projection Studio pelo ícone <b>RMD Projection Studio</b> do computador (servidor local). O celular precisa estar no mesmo Wi-Fi. Pela internet (site) o controle remoto não funciona.';
      return;
    }
    remoto.ativo = true; $('pCelular').classList.remove('hidden');
    const urls = (info.enderecos || []).map(ip => `http://${ip}:${info.porta}/remoto.html`);
    $('celInfo').innerHTML = urls.length ? 'No celular (mesmo Wi-Fi), leia o código ou abra:<br><b style="color:#a5f3fc;word-break:break-all">' + urls[0] + '</b>' + (urls.length > 1 ? '<br><small>Outros endereços: ' + urls.slice(1).join(' · ') + '</small>' : '') : 'O computador não está em nenhuma rede Wi-Fi/cabo.';
    if (urls.length && window.qrcode) { try { const q = qrcode(0, 'M'); q.addData(urls[0]); q.make(); const n = q.getModuleCount(), cv = $('qr'), esc = Math.floor(300 / (n + 8)); cv.width = cv.height = esc * (n + 8); const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#000'; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) c.fillRect((k + 4) * esc, (r + 4) * esc, esc, esc); cv.classList.remove('hidden'); } catch (_) { } }
    const conectar = () => {
      const es = new EventSource('./api/eventos?papel=editor');
      es.onmessage = ev => { let d; try { d = JSON.parse(ev.data); } catch (_) { return; } if (d.tipo === 'cmd') comando(d); else if (d.tipo === 'celulares') { remoto.celulares = d.n; $('pCelular').textContent = 'Celular: ' + (d.n ? d.n + ' conectado' + (d.n > 1 ? 's' : '') : 'nenhum'); $('pCelular').classList.toggle('on', d.n > 0); if (d.n) remotoEnviar(true); } };
      es.onerror = () => { $('pCelular').textContent = 'Celular: reconectando…'; $('pCelular').classList.remove('on'); };
      es.onopen = () => remotoEnviar(true);
    };
    conectar();
  }
  function resumo() {
    return {
      nome: proj.nome, largura: proj.largura, altura: proj.altura, selecionada: selId, saida: proj.saida, saidas: proj.saidas.map(g => ({ id: g.id, nome: g.nome })), saidasAbertas: [...saidasAbertas.keys()],
      superficies: proj.superficies.map((s, i) => { const v = s.midiaId && rend.video(s.midiaId); return { id: s.id, n: i + 1, nome: s.nome, visivel: s.visivel, opacidade: s.opacidade, conteudo: descricao(s), video: !!v, tocando: s.video.tocando !== false, cantos: s.cantos }; }),
      midias: biblioteca.map(m => ({ id: m.id, nome: m.nome, tipo: m.tipo })),
    };
  }
  function remotoEnviar(agora) {
    if (!remoto.ativo || !proj) return;
    if (!agora && remoto.tEnv) return;
    const vai = () => { remoto.tEnv = 0; listaProjResumo().then(projs => fetch('./api/estado', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign(resumo(), { projetos: projs })) }).catch(() => { })); };
    if (agora) vai(); else remoto.tEnv = setTimeout(vai, 250);
  }
  async function listaProjResumo() { try { return (await RMD.db.projetos()).map(p => ({ id: p.id, nome: p.nome })); } catch (_) { return []; } }
  function comando(d) {
    const s = d.sup ? proj.superficies.find(x => x.id === d.sup) : sup();
    switch (d.cmd) {
      case 'selecionar': if (s) { selId = s.id; painel(); } break;
      case 'visivel': if (s) { marcar(); s.visivel = !!d.valor; mudou(true); } break;
      case 'opacidade': if (s) { marcar(); s.opacidade = RMD.clamp(+d.valor, 0, 1); mudou(true); } break;
      case 'tocar': if (s) { marcar(); s.video.tocando = !!d.valor; rend.aplicarTransporte(proj, null); mudou(true); } break;
      case 'reiniciar': if (s) { selId = s.id; reiniciar(); } break;
      case 'preta': setPreta(!!d.valor); break;
      case 'padrao': setPadrao(d.valor || null); break;
      case 'ids': marcar(); proj.saida.ids = !!d.valor; mudou(false); break;
      case 'restaurar': marcar(); proj.saida.preta = false; proj.saida.padrao = null; proj.saida.ids = false; mudou(true); break;
      case 'canto': if (s && d.i >= 0 && d.i < 4) { marcar(); const p = s.cantos[d.i]; s.cantos[d.i] = { x: p.x + (+d.dx || 0), y: p.y + (+d.dy || 0) }; selId = s.id; alcaPonto = { tipo: 'canto', i: d.i }; mudou(true); } break;
      case 'moverSup': if (s) { marcar(); s.cantos = s.cantos.map(p => ({ x: p.x + (+d.dx || 0), y: p.y + (+d.dy || 0) })); mudou(true); } break;
      case 'midia': if (s) { marcar(); s.midiaId = d.valor || null; s.padrao = null; mudou(true); } break;
      case 'abrirProjeto': if (d.valor) abrirProjeto(d.valor); break;
      case 'abrirSaida': abrirSaida(+d.valor || 1); break;
      case 'desfazer': desfazer(); break;
    }
    status('Comando do celular: ' + d.cmd);
    remotoEnviar(true);
  }

  /* ------------------------------------------------------------ celular: menu embaixo com pastas */
  const ehCelular = () => matchMedia('(max-width: 900px), (max-height: 520px)').matches && (toque || innerWidth < 700);
  const TITULOS = { midia: 'Mídia', ferr: 'Ferramentas', sup: 'Superfícies', projetor: 'Projetor', proj: 'Projeto' };
  let catAberta = null;
  function modoCelular() {
    const c = ehCelular(); document.body.classList.toggle('celular', c);
    if (!c) { $('folha').classList.remove('aberto'); ['ferr', 'projetor'].forEach(t => $('aba-' + t).classList.add('hidden')); if (!['sup', 'midia', 'proj'].some(t => !$('aba-' + t).classList.contains('hidden'))) abrirAba('sup'); }
    setTimeout(ajustarPalco, 60);
  }
  function abrirCategoria(cat) {
    if (catAberta === cat && $('folha').classList.contains('aberto')) return fecharFolha();
    catAberta = cat;
    ['sup', 'midia', 'proj', 'ferr', 'projetor'].forEach(t => $('aba-' + t).classList.toggle('hidden', t !== cat));
    if (cat === 'proj') listarProjetos();
    $('mTitulo').textContent = TITULOS[cat]; $('folha').classList.add('aberto');
    document.querySelectorAll('[data-mcat]').forEach(b => b.classList.toggle('on', b.dataset.mcat === cat));
  }
  function fecharFolha() { $('folha').classList.remove('aberto'); catAberta = null; document.querySelectorAll('[data-mcat]').forEach(b => b.classList.remove('on')); }
  document.querySelectorAll('[data-mcat]').forEach(b => b.onclick = () => abrirCategoria(b.dataset.mcat));
  $('mFechar').onclick = fecharFolha;
  document.querySelectorAll('[data-proxy]').forEach(b => b.addEventListener('click', () => { const alvo = $(b.dataset.proxy); if (alvo && !alvo.disabled) { alvo.click(); if (document.body.classList.contains('celular') && b.closest('#folha') && !/^p[A-Z]/.test(b.dataset.proxy)) fecharFolha(); } else if (alvo?.disabled) toast('Ainda não dá: ' + (alvo.title || alvo.textContent.trim()), 'aviso'); }));
  document.querySelectorAll('[data-mferr]').forEach(b => b.onclick = () => { setFerr(b.dataset.mferr); fecharFolha(); });
  over.addEventListener('pointerdown', () => { if (document.body.classList.contains('celular') && $('folha').classList.contains('aberto')) fecharFolha(); }, true);
  $('mChipOk').onclick = () => concluirForma();
  $('mChipCancela').onclick = () => { rascunho = []; atualizarLeves(); };
  matchMedia('(max-width: 900px), (max-height: 520px)').addEventListener('change', modoCelular);
  addEventListener('orientationchange', () => setTimeout(modoCelular, 300));

  /* ------------------------------------------------------------ projetar deste aparelho (celular/tablet no projetor) */
  const pj = { ativo: false, r: null, ajustando: false, malha: false, arr: null, menuT: 0, lp: 0, inicio: null, trava: null };
  const pcv = $('pcv'), pov = $('pover'), pctx = pov.getContext('2d');
  function pjRegiao() { return proj.saidas[0] || { x: 0, y: 0, w: proj.largura, h: proj.altura }; }
  function pjTamanho() {
    const g = pjRegiao(), aw = innerWidth, ah = innerHeight, ra = g.w / g.h; let w = aw, h = aw / ra; if (h > ah) { h = ah; w = ah * ra; }
    const dpr = Math.min(devicePixelRatio || 1, 2);
    [pcv, pov].forEach(c => { c.style.width = w + 'px'; c.style.height = h + 'px'; c.style.left = (aw - w) / 2 + 'px'; c.style.top = (ah - h) / 2 + 'px'; c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); });
  }
  async function entrarProjecao() {
    if (!pj.r) { try { pj.r = new RMD.Renderizador(pcv, { muda: false, preservar: true }); pj.r.avisos = m => toast(m, 'erro'); } catch (e) { return toast('Não foi possível projetar: ' + e.message, 'erro'); } }
    pj.ativo = true; $('projetar').classList.add('on'); pjTamanho();
    try { await $('projetar').requestFullscreen?.({ navigationUI: 'hide' }); } catch (_) { }
    try { await screen.orientation?.lock?.('landscape'); } catch (_) { }
    try { pj.trava = await navigator.wakeLock?.request('screen'); } catch (_) { }
    pj.r.aplicarTransporte(proj, transporte());
    $('pDica').style.opacity = 1; setTimeout(() => $('pDica').style.opacity = 0, 5000);
    setTimeout(pjTamanho, 400);
  }
  function sairProjecao() {
    pj.ativo = false; pj.ajustando = false; pj.malha = false; $('projetar').classList.remove('on'); $('pMenu').classList.remove('on');
    pj.r?.midias.forEach(e => { if (e.el && e.el.pause) e.el.pause(); });
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => { });
    try { screen.orientation?.unlock?.(); } catch (_) { }
    try { pj.trava?.release(); } catch (_) { } pj.trava = null;
    ajustarPalco(); painel();
  }
  addEventListener('resize', () => { if (pj.ativo) pjTamanho(); });
  document.addEventListener('visibilitychange', async () => { if (pj.ativo && document.visibilityState === 'visible' && !pj.trava) { try { pj.trava = await navigator.wakeLock?.request('screen'); } catch (_) { } } });
  function pjDesenhar() {
    const g = pjRegiao();
    pj.r.desenhar(proj, { regiao: g, saida: 1 });
    pctx.clearRect(0, 0, pov.width, pov.height);
    if (!pj.ajustando && !pj.malha) return;
    const s = sup(); if (!s) return;
    const sx = pov.width / g.w, sy = pov.height / g.h, P = p => ({ x: (p.x - g.x) * sx, y: (p.y - g.y) * sy }), r = 26 * Math.min(devicePixelRatio || 1, 2);
    const H = RMD.homografia(s.cantos);
    pctx.lineWidth = 3; pctx.strokeStyle = '#38d8ee'; pctx.beginPath(); caminho(s, H).forEach((p, k) => { const q = P(p); k ? pctx.lineTo(q.x, q.y) : pctx.moveTo(q.x, q.y); }); pctx.closePath(); pctx.stroke();
    if (pj.malha) { const m = s.malha; for (let j = 0; j <= m.linhas; j++) for (let i = 0; i <= m.colunas; i++) { const q = P(RMD.pontoControleMalha(s, i, j, H)); pctx.beginPath(); pctx.arc(q.x, q.y, r * 0.6, 0, 7); pctx.fillStyle = '#000a'; pctx.fill(); pctx.strokeStyle = '#fbbf24'; pctx.stroke(); } }
    else s.cantos.forEach((p, k) => { const q = P(p); pctx.beginPath(); pctx.arc(q.x, q.y, r, 0, 7); pctx.fillStyle = pj.arr?.i === k ? '#38d8ee' : '#000b'; pctx.fill(); pctx.strokeStyle = '#38d8ee'; pctx.stroke(); pctx.fillStyle = pj.arr?.i === k ? '#000' : '#fff'; pctx.font = `bold ${r * 0.9}px system-ui`; pctx.textAlign = 'center'; pctx.fillText(String(k + 1), q.x, q.y + r * 0.32); pctx.textAlign = 'left'; });
    const n = idxSup() + 1; pctx.font = `bold ${r * 0.75}px system-ui`; pctx.fillStyle = '#000c'; const txt = (pj.malha ? 'Malha · ' : 'Cantos · ') + String(n).padStart(2, '0') + ' ' + s.nome; pctx.fillRect(10, 10, pctx.measureText(txt).width + 24, r * 1.3); pctx.fillStyle = '#a5f3fc'; pctx.fillText(txt, 22, 10 + r * 0.92);
  }
  function pjPonto(e) { const g = pjRegiao(), b = pov.getBoundingClientRect(); return { x: g.x + (e.clientX - b.left) / b.width * g.w, y: g.y + (e.clientY - b.top) / b.height * g.h }; }
  function pjMenu(abrir) { $('pMenu').classList.toggle('on', abrir); clearTimeout(pj.menuT); if (abrir) pj.menuT = setTimeout(() => $('pMenu').classList.remove('on'), 8000); pjBotoes(); }
  function pjBotoes() { $('pmAjustar').textContent = pj.ajustando ? '✓ Concluir ajuste dos cantos' : '⌗ Ajustar cantos na parede'; $('pmMalha').textContent = pj.malha ? '✓ Concluir ajuste da malha' : '▦ Ajustar malha'; $('pmPreta').textContent = proj.saida.preta ? '▶ Mostrar imagem' : '■ Tela preta'; $('pmGrade').textContent = proj.saida.padrao === 'grade' ? 'Esconder grade' : 'Grade de calibração'; }
  const area = $('projetar'); let dedos = new Map();
  area.addEventListener('pointerdown', e => {
    if (e.target.closest('#pMenu')) return;
    dedos.set(e.pointerId, e);
    if (dedos.size >= 2) { clearTimeout(pj.lp); pj.arr = null; return pjMenu(true); }
    area.setPointerCapture(e.pointerId);
    const p = pjPonto(e), s = sup(), g = pjRegiao(), lim = 34 * g.w / pov.getBoundingClientRect().width;
    pj.inicio = { x: e.clientX, y: e.clientY };
    if (s && pj.ajustando) { const k = maisPerto(s.cantos, p, lim * 1.4); if (k >= 0) { marcar(); pj.arr = { tipo: 'canto', i: k }; return; } }
    if (s && pj.malha) { const H = RMD.homografia(s.cantos), mm = s.malha, L = mm.colunas + 1, lst = []; for (let j = 0; j <= mm.linhas; j++) for (let i = 0; i <= mm.colunas; i++) lst.push(RMD.pontoControleMalha(s, i, j, H)); const k = maisPerto(lst, p, lim * 1.2); if (k >= 0) { marcar(); if (!mm.d) mm.d = lst.map(() => ({ x: 0, y: 0 })); pj.arr = { tipo: 'malha', i: k, base: RMD.aplicarH(H, (k % L) / mm.colunas, Math.floor(k / L) / mm.linhas) }; return; } }
    if ((pj.ajustando || pj.malha)) { for (let i = proj.superficies.length - 1; i >= 0; i--) { const q = proj.superficies[i]; if (RMD.dentro(q, p.x, p.y)) { if (q.id !== selId) { selId = q.id; break; } marcar(); pj.arr = { tipo: 'mover', ultimo: p }; break; } } }
    pj.lp = setTimeout(() => { if (pj.arr?.tipo === 'mover') { pj.arr = null; historia.pop(); botoesHist(); } pjMenu(true); }, 650); // tocar e segurar (sem arrastar) abre o menu
  });
  area.addEventListener('pointermove', e => {
    if (pj.inicio && Math.hypot(e.clientX - pj.inicio.x, e.clientY - pj.inicio.y) > 12) clearTimeout(pj.lp);
    if (!pj.arr) return; const s = sup(); if (!s) return; const p = pjPonto(e);
    if (pj.arr.tipo === 'canto') s.cantos[pj.arr.i] = { x: p.x, y: p.y };
    else if (pj.arr.tipo === 'malha') s.malha.d[pj.arr.i] = { x: p.x - pj.arr.base.x, y: p.y - pj.arr.base.y };
    else if (pj.arr.tipo === 'mover') { const dx = p.x - pj.arr.ultimo.x, dy = p.y - pj.arr.ultimo.y; pj.arr.ultimo = p; s.cantos = s.cantos.map(q => ({ x: q.x + dx, y: q.y + dy })); }
    mudou(false);
  });
  const pjFim = e => { dedos.delete(e.pointerId); clearTimeout(pj.lp); if (pj.arr) { pj.arr = null; salvar(); } pj.inicio = null; };
  area.addEventListener('pointerup', pjFim); area.addEventListener('pointercancel', pjFim);
  area.addEventListener('contextmenu', e => e.preventDefault());
  $('pmAjustar').onclick = () => { pj.ajustando = !pj.ajustando; pj.malha = false; if (pj.ajustando && !sup()) selId = proj.superficies[0]?.id; pjMenu(false); if (pj.ajustando) toast('Arraste os cantos numerados até a superfície real. Toque numa superfície para escolher outra. Toque e segure para concluir.', 'ok', 6000); };
  $('pmMalha').onclick = () => { pj.malha = !pj.malha; pj.ajustando = false; pjMenu(false); };
  $('pmProx').onclick = () => { const l = proj.superficies; if (!l.length) return; selId = l[(idxSup() + 1) % l.length].id; pj.ajustando = true; pjMenu(false); };
  $('pmTocar').onclick = () => { const s = proj.superficies.find(q => q.midiaId && rend.video(q.midiaId)); if (!s) return toast('Nenhum vídeo no projeto.', 'aviso'); marcar(); const novo = !(s.video.tocando !== false); proj.superficies.forEach(q => { if (q.midiaId && rend.video(q.midiaId)) q.video.tocando = novo; }); rend.aplicarTransporte(proj, null); pj.r.aplicarTransporte(proj, transporte()); mudou(false); pjMenu(false); };
  $('pmGrade').onclick = () => { setPadrao(proj.saida.padrao === 'grade' ? null : 'grade'); pjBotoes(); };
  $('pmPreta').onclick = () => { setPreta(); pjBotoes(); };
  $('pmFechar').onclick = () => pjMenu(false);
  $('pmSair').onclick = sairProjecao;
  document.addEventListener('fullscreenchange', () => { if (pj.ativo && !document.fullscreenElement) { /* saiu da tela cheia pelo botão voltar do aparelho */ pjMenu(true); } });
  $('bProjetar').onclick = () => { if (!proj.superficies.some(s => s.visivel && (s.midiaId || s.padrao))) toast('Coloque uma imagem ou vídeo antes de projetar.', 'aviso'); entrarProjecao(); };
  setInterval(() => { if (pj.ativo && pj.r) pj.r.aplicarTransporte(proj, transporte()); }, 1000);

  /* ------------------------------------------------------------ início */
  function carregar(p) {
    proj = RMD.normalizar(p); selId = proj.superficies[0]?.id || null; historia = []; futuro = []; rascunho = []; alcaPonto = null;
    botoesHist(); ajustarPalco(); painel(); enviar();
    $('estadoSalvo').textContent = '✓ Projeto aberto';
  }
  (async () => {
    let p = null;
    try { const id = await RMD.db.ler('ultimoProjeto'); const r = id && await RMD.db.projeto(id); if (r) p = r.dados; } catch (e) { toast('Banco local indisponível (modo anônimo?): o trabalho não será guardado. ' + e.message, 'erro', 10000); }
    carregar(p || RMD.novoProjeto('Meu primeiro projeto'));
    await carregarBiblioteca();
    modoCelular(); setFerr('mover'); laco(); iniciarRemoto(); avisoGire();
    status(p ? 'Projeto “' + proj.nome + '” aberto' : 'Pronto. Adicione uma imagem ou vídeo.');
    window.__studio = { get proj() { return proj; }, get sel() { return selId; }, comando, rend, salvar, pj }; // usado pelos testes automáticos
  })();
})();
