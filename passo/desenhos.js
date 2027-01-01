/* Desenhos originais, todos em código. Área de 400 x 300. V.v diz o visual: infantil ou adulto. */
const V = { v: 'infantil' };
const R = (x, y, w, h, f, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
const C = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const P = (d, f) => `<path d="${d}" fill="${f}"/>`;
const L = (d, s, w = 4) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const G = (x, tr = '', cl = '') => `<g${tr ? ` transform="${tr}"` : ''}>${cl ? `<g class="${cl}">${x}</g>` : x}</g>`;
/* banheiro */
const azulejo = () => R(0, 0, 400, 300, 'var(--wall)') + L('M0 50H400M0 100H400M0 150H400M0 200H400M50 0V300M100 0V300M150 0V300M200 0V300M250 0V300M300 0V300M350 0V300', 'var(--tile)', 3);
const espelho = R(96, 14, 208, 206, '#fff', 34) + R(106, 24, 188, 186, 'var(--mir)', 26) + `<g opacity=".6">${L('M122 92L176 34M124 122L206 34', '#fff', 8)}</g>`;
const balcao = R(0, 246, 400, 54, 'var(--bal)') + `<rect y="246" width="400" height="9" fill="#fff" opacity=".35"/>` + R(0, 284, 400, 16, 'var(--bal2)');
const pia = P('M118 244H282Q276 290 200 290T118 244Z', '#fff') + '<ellipse cx="200" cy="246" rx="84" ry="10" fill="#dcebec"/><ellipse cx="200" cy="247" rx="66" ry="6" fill="#b9d3d6"/>';
const escova = (tr = '') => G(P('M4-1V-14H32V-1Z', '#fff') + L('M11-13V-2M18-13V-2M25-13V-2', '#bcd3e6', 2) + R(0, -3, 124, 11, 'var(--esc)', 5.5) + `<rect x="62" y="-1" width="52" height="3" rx="1.5" fill="#fff" opacity=".45"/>`, tr);
const copo = (x) => P(`M${x - 25} 196H${x + 25}L${x + 20} 262H${x - 20}Z`, '#fff') + P(`M${x + 8} 196H${x + 25}L${x + 20} 262H${x + 6}Z`, '#d5e4e6') + L(`M${x - 22} 214H${x + 22}`, 'var(--ace)', 7);
const mao = (x, y, r = 17) => C(x, y, r, 'var(--pele)') + L(`M${x - 13} ${y - 6}h17M${x - 14} ${y + 2}h17M${x - 12} ${y + 10}h15`, 'var(--pele2)', 3);
const palma = (x, y) => C(x, y, 17, 'var(--pele)') + L(`M${x - 10} ${y - 8}l-7-18M${x - 2} ${y - 12}l-2-21M${x + 7} ${y - 11}l4-19M${x + 13} ${y - 3}l11-12`, 'var(--pele)', 9);
const braco = (x, y, x2, y2) => L(`M${x2} ${y2}L${x} ${y}`, 'var(--pele)', 25) + L(`M${x2} ${y2}L${(x + x2) / 2} ${(y + y2) / 2}`, 'var(--cam)', 36);
const BOCA = { riso: L('M180 166Q200 186 220 166', '#6b2d22', 5), aberta: R(176, 156, 48, 27, '#7a2f2a', 13) + R(180, 158, 40, 9, '#fff', 3) + R(183, 173, 34, 7, '#fff', 3), o: '<ellipse cx="200" cy="172" rx="10" ry="9" fill="#7a2f2a"/>', calma: L('M186 170Q200 177 214 170', '#6b2d22', 5), fala: '<ellipse cx="200" cy="171" rx="16" ry="11" fill="#7a2f2a"/><rect x="188" y="161" width="24" height="6" rx="3" fill="#fff"/>' };
const gente = (b = 'riso', tr = '', fecha = 0) => { const a = V.v === 'adulto';
  const olho = fecha ? L(a ? 'M172 137Q179 142 186 137M214 137Q221 142 228 137' : 'M166 135Q176 143 186 135M214 135Q224 143 234 135', '#24170f', 4) : a ? C(179, 136, 5, '#24170f') + C(221, 136, 5, '#24170f') : C(176, 134, 8.5, '#24170f') + C(224, 134, 8.5, '#24170f') + C(179, 131, 3, '#fff') + C(227, 131, 3, '#fff');
  return G(P(a ? 'M88 300Q92 232 168 222H232Q308 232 312 300Z' : 'M112 300Q114 234 176 226H224Q286 234 288 300Z', 'var(--cam)') + P('M180 184H220V226Q200 244 180 226Z', 'var(--pele2)') +
  (a ? P('M144 130Q136 58 200 56T256 130Z', 'var(--cab)') + C(147, 140, 9, 'var(--pele2)') + C(253, 140, 9, 'var(--pele2)') + P('M149 116Q150 74 200 74T251 116V150Q246 206 200 208T149 150Z', 'var(--pele)') + P('M146 122Q148 66 204 66T254 122Q240 92 214 90Q176 94 160 92Q150 104 146 122Z', 'var(--cab)') + L('M168 122h20M212 122h20', 'var(--cab)', 5)
    : C(136, 142, 12, 'var(--pele2)') + C(264, 142, 12, 'var(--pele2)') + '<ellipse cx="200" cy="138" rx="64" ry="66" fill="var(--pele)"/>' + `<g fill="var(--cab)"><circle cx="146" cy="100" r="21"/><circle cx="166" cy="78" r="24"/><circle cx="200" cy="68" r="27"/><circle cx="234" cy="78" r="24"/><circle cx="254" cy="100" r="21"/><path d="M146 104Q200 76 254 104L240 74H160Z"/></g><ellipse cx="156" cy="156" rx="10" ry="7" fill="#e58468" opacity=".55"/><ellipse cx="244" cy="156" rx="10" ry="7" fill="#e58468" opacity=".55"/>`) + olho + L('M196 148Q200 153 205 148', 'var(--pele2)', 4) + BOCA[b], tr); };
/* corpo inteiro: pés em (0,0), altura 190. o: cam, calca, cab, pele, costas, boca, eu, b1/b2 = mãos */
const corpo = (x, y, s, o = {}) => { const pl = o.eu ? 'var(--pele)' : o.pele || '#e2b48f', cm = o.eu ? 'var(--cam)' : o.cam || '#5b7db8', cb = o.eu ? 'var(--cab)' : o.cab || '#5a3b27', esc = s * (o.eu && V.v !== 'adulto' ? .82 : 1), m1 = o.b1 || [-31, -74], m2 = o.b2 || [31, -74], cr = o.eu && V.v !== 'adulto';
  const br = (m, l) => L(`M${l * 22} -122L${m[0]} ${m[1]}`, pl, 12) + L(`M${l * 22} -122L${(m[0] + l * 22) / 2} ${(m[1] - 122) / 2}`, cm, 17) + C(m[0], m[1], 8, pl);
  const cab = cr ? [[-17, -176, 11], [-9, -187, 12], [5, -190, 12], [17, -180, 12], [0, -182, 14]].map(([a, b, r]) => C(a, b, r, cb)).join('') : P('M-25 -160Q-26 -190 0 -190T25 -160Q18 -176 4 -176T-25 -160Z', cb);
  return `<g transform="translate(${x} ${y}) scale(${esc})"><ellipse cx="0" cy="0" rx="34" ry="6" fill="#000" opacity=".14"/>` + R(-20, -76, 17, 70, o.calca || '#39495e', 7) + R(3, -76, 17, 70, o.calca || '#39495e', 7) + R(-23, -11, 21, 11, '#26303b', 5) + R(2, -11, 21, 11, '#26303b', 5) + (o.costas ? '' : br(m1, -1)) + R(-7, -146, 14, 18, pl) + R(-27, -134, 54, 68, cm, 15) + (o.cracha ? R(6, -116, 13, 16, '#fff', 2) + L('M9 -108h7', '#667', 2) : '') + br(m2, 1) + (o.costas ? br(m1, -1) : '') +
  (o.longo ? (o.costas ? R(-25, -176, 50, 48, cb, 20) : R(-28, -176, 15, 54, cb, 7) + R(13, -176, 15, 54, cb, 7)) : '') + C(0, -162, 24, pl) + (o.costas ? C(0, -165, 24.5, cb) : cab + C(-9, -160, 3, '#24170f') + C(9, -160, 3, '#24170f') + (o.boca === 'fala' ? '<ellipse cx="0" cy="-149" rx="5" ry="4" fill="#7a2f2a"/>' : L('M-7 -151Q0 -145 7 -151', '#6b2d22', 2.5))) + '</g>'; };
const balao = (x, y, w, h, dentro, bico = 'e') => `<g class="pulsa">${R(x, y, w, h, '#fff', 18)}${bico === 'e' ? P(`M${x + 22} ${y + h - 4}l-8 24 30-22Z`, '#fff') : P(`M${x + w - 22} ${y + h - 4}l8 24-30-22Z`, '#fff')}${dentro}</g>`;
const txt = (x, y, t, s = 20, f = '#12343a') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${s}" font-weight="700" fill="${f}">${t}</text>`;
/* lugares */
const quarto = (jan = 1) => R(0, 0, 400, 300, 'var(--q1)') + R(0, 236, 400, 64, 'var(--q2)') + R(0, 230, 400, 9, '#fff') + (jan ? R(278, 26, 96, 104, '#fff', 8) + R(286, 34, 80, 88, '#a8d8ee', 4) + C(344, 58, 13, '#ffe08a') + P('M286 122V104Q306 86 326 102T366 96V122Z', '#8cc59a') + L('M326 34V122M286 78H366', '#fff', 5) : '');
const mesa = R(0, 222, 400, 16, 'var(--bal)') + R(0, 238, 400, 62, 'var(--bal2)');
const prod = ['#e8705a', '#4f8fd0', '#f0b94a', '#63ab7c', '#9a78c2', '#e890a8'];
const loja = (buraco) => { let s = R(0, 0, 400, 300, 'var(--l1)') + R(0, 240, 400, 60, 'var(--l2)'); [44, 112, 180].forEach((y, l) => { for (let i = 0; i < 9; i++) { const x = 14 + i * 43; if (buraco && l === 1 && i > 2 && i < 7) continue; const h = [44, 36, 48][(i + l) % 3], c = prod[(i * 2 + l) % 6]; s += (i + l) % 2 ? R(x, y + 18 - h + 30, 28, h, c, 5) + R(x + 4, y + 30 - h + 30, 20, 11, '#fff', 2) : P(`M${x + 9} ${y + 48 - h}h10v8q8 4 8 12v${h - 20}h-26v-${h - 20}q0-8 8-12Z`, c) + R(x + 3, y + 30, 22, 9, '#fff', 2); } s += R(0, y + 48, 400, 9, 'var(--bal2)') + R(0, y + 46, 400, 5, 'var(--bal)'); }); return s; };
const caixaLoja = R(0, 0, 400, 300, 'var(--l1)') + R(24, 24, 352, 46, 'var(--pri2)', 10) + txt(200, 56, 'CAIXA', 26, '#fff');
const maq = (x, y) => R(x, y, 74, 46, '#3a4a55', 7) + R(x + 9, y + 8, 56, 20, '#bfe8d8', 3) + R(x + 26, y + 44, 20, 12, '#2b3841');
const bancada = R(0, 214, 400, 15, 'var(--bal)') + R(0, 229, 400, 71, 'var(--bal2)');
const suco = (x, y, s = 1) => G(P('M-15-60h30v60h-30Z', '#f09a3e') + P('M-15-60l8-13h23l-1 13Z', '#f7c27c') + C(0, -28, 11, '#fff') + C(0, -28, 7, '#f6b04f') + L('M6 -72V-88l9-5', '#e8705a', 4), `translate(${x} ${y}) scale(${s})`);
const gota = (x, y) => P(`M${x} ${y - 9}Q${x + 8} ${y + 3} ${x} ${y + 6}T${x} ${y - 9}Z`, '#6cc0e8');
const ducha = R(188, 0, 24, 30, '#8fa6ad') + P('M140 52Q144 28 200 28T260 52Z', '#a9bcc2') + R(134, 50, 132, 11, '#8fa6ad', 5);
const agua = (n = 6, h = 250) => `<g>${Array.from({ length: n }, (_, i) => `<path class="agua" d="M${150 + i * 100 / (n - 1)} 68V${h}" stroke="#7cc8ec" stroke-width="5" stroke-linecap="round" stroke-dasharray="18 22" stroke-dashoffset="${i * 13}"/>`).join('')}</g>`;
const em = (x, y, r) => C(x, y, r, '#fff');
const camiseta = (x, y, s, f) => G(P('M-34-40L-14-50Q0-38 14-50L34-40L46-14L30-6L26-14V44H-26V-14L-30-6L-46-14Z', f) + L('M-14 -50Q0 -36 14 -50', '#fff', 4), `translate(${x} ${y}) scale(${s})`);
const toalhaD = (x, y) => R(x, y, 112, 26, '#f6c453', 9) + R(x, y + 22, 112, 26, '#f0b63a', 9) + L(`M${x + 14} ${y + 12}h84`, '#fff', 4);
const mochila = (ab) => L('M168 104Q166 62 200 62T232 104', '#33506e', 11) + R(122, 92, 156, 168, '#3f74b5', 40) + (ab ? P('M130 118Q200 84 270 118Q262 146 200 146T130 118Z', '#22425f') : L('M136 126Q200 92 264 126', '#22425f', 6)) + R(144, 176, 112, 70, '#5b8fd0', 18) + L('M156 192H244', '#22425f', 5) + R(106, 150, 20, 82, '#33639c', 9) + R(274, 150, 20, 82, '#33639c', 9);
const filaG = (xs, ol = {}) => xs.map((x, i) => corpo(x, 268, 1, { costas: 1, cam: ['#5b7db8', '#7a9a5d', '#a06aa3', '#c08a3e'][i % 4], cab: ['#5a3b27', '#2a2220', '#a8763e', '#6e6e72'][i % 4], longo: i % 2, pele: ['#e2b48f', '#8a5a3c', '#f0c9a8', '#b9835a'][i % 4], ...ol })).join('');
const rua = R(0, 0, 400, 300, 'var(--l1)') + R(0, 226, 400, 74, 'var(--l2)') + R(300, 50, 100, 176, 'var(--bal)') + P('M290 50H400V84H290Z', '#e8705a') + [0, 1, 2, 3, 4].map((i) => P(`M${290 + i * 24} 50h12v34h-12Z`, '#fff')).join('') + R(312, 104, 88, 60, '#fff', 6) + R(300, 172, 100, 12, 'var(--bal2)');
const seta = (d) => `<g class="pulsa">${L(d, '#12343a', 15)}${L(d, '#ffd166', 9)}</g>`;
const func = (x, o = {}) => corpo(x, 268, 1, { cam: '#2f8f7a', cracha: 1, longo: 1, cab: '#3a241c', pele: '#b9835a', ...o });
const torneira = L('M268 250V58Q268 26 226 26T186 62V74', '#8fa6ad', 24) + L('M262 244V60Q262 32 226 32T180 62V72', '#d4e2e5', 6) + R(244, 232, 48, 16, '#8fa6ad', 6);
const CENAS = {
  escova: () => azulejo() + espelho + gente('riso', 'translate(-36 0)') + balcao + `<g class="sobe">${escova('translate(318 130) rotate(90)') + braco(322, 180, 404, 262) + mao(318, 176)}</g>` + copo(318),
  pasta: () => azulejo() + G(escova() + `<path class="cre" d="M7-14Q5-23 13-22Q16-29 21-22Q31-23 29-14Z" fill="#7fd6cf"/>`, 'translate(46 226) scale(2.35)') + G(R(-9, -11, 24, 22, '#fff', 4) + P('M15-20L34-34H170L182-40V40L170 34H34L15 20Z', 'var(--cam)') + `<path d="M34 12H172V34H34Z" opacity=".13"/><rect x="58" y="-16" width="82" height="20" rx="10" fill="#fff" opacity=".9"/>`, 'translate(96 168) rotate(-52)'),
  escovar: () => azulejo() + espelho + gente('aberta') + balcao + `<g class="vai">${escova('translate(180 172)') + braco(290, 182, 372, 300) + mao(284, 176)}</g>` + em(174, 184, 8) + em(188, 190, 9) + em(206, 188, 7) + em(222, 184, 8),
  cuspir: () => azulejo() + espelho + gente('o', 'translate(0 20)') + `<g class="cai">${em(200, 206, 8) + em(190, 218, 5) + em(208, 222, 6)}</g>` + balcao + pia + em(184, 246, 7) + em(200, 249, 8) + em(214, 246, 6),
  lavar: () => azulejo() + torneira + L('M186 86V262', '#8fd0ec', 24) + `<path class="agua" d="M181 88V262M191 96V262" stroke="#fff" stroke-width="4" stroke-dasharray="18 22" opacity=".85"/>` + balcao + pia + escova('translate(140 196) scale(1.75)') + braco(352, 212, 420, 286) + mao(338, 202) + em(160, 214, 6) + em(214, 216, 7) + em(176, 222, 5),
  guardar: () => azulejo() + espelho + gente('riso', 'translate(-36 0)') + balcao + `<g class="desce">${escova('translate(318 130) rotate(90)')}</g>` + copo(318) + P('M282 108l5 12 12 5-12 5-5 12-5-12-12-5 12-5zM356 84l4 9 9 4-9 4-4 9-4-9-9-4 9-4z', '#fff'),
  separar: () => quarto() + R(40, 196, 320, 18, 'var(--bal)', 5) + R(56, 214, 288, 86, 'var(--bal2)') + toalhaD(62, 148) + `<g class="pulsa">${camiseta(264, 142, 1.05, 'var(--cam)')}</g>`,
  cesto: () => azulejo() + `<g class="cai2">${camiseta(206, 92, 1, '#7c93a8')}</g>` + P('M126 168H286L270 292H142Z', '#e0b982') + L('M134 196H278M138 222H274M142 248H270M166 172L174 288M206 172V288M246 172L238 288', '#bd9055', 5) + R(116, 156, 180, 20, '#cf9f62', 10),
  chuveiro: () => azulejo() + ducha + agua(6, 196) + L('M420 262L258 214', 'var(--pele)', 32) + G(palma(0, 0), 'translate(232 206) rotate(-78) scale(1.5)') + gota(170, 240) + gota(206, 258) + gota(244, 250),
  sabonete: () => azulejo() + L('M-10 246L230 168', 'var(--pele)', 50) + mao(244, 162, 27) + `<g class="vai">${R(104, 148, 84, 42, '#f2a7b5', 18) + R(118, 156, 52, 12, '#ffd5dd', 6)}</g>` + [[74, 196, 13], [96, 178, 10], [56, 214, 9], [196, 160, 12], [210, 146, 8], [150, 206, 11], [124, 210, 8], [290, 90, 10], [322, 60, 14], [268, 56, 7]].map(([a, b, r]) => em(a, b, r)).join(''),
  enxaguar: () => azulejo() + ducha + L('M-10 250L236 190', 'var(--pele)', 50) + mao(250, 186, 27) + agua(7, 250) + `<g class="cai">${em(160, 226, 9) + em(190, 218, 7) + em(222, 222, 8)}</g>` + P('M90 300Q110 276 200 276T320 300Z', '#9bd3ec'),
  toalha: () => azulejo() + R(40, 34, 320, 12, '#8fa6ad', 6) + C(40, 40, 11, '#6f878f') + C(360, 40, 11, '#6f878f') + `<g class="balanca">${P('M110 40H290V236Q270 246 250 236T210 236T170 236T130 236L110 240Z', '#f6c453') + R(110, 190, 180, 13, '#fff') + R(110, 210, 180, 6, '#fff') + P('M260 40H290V236Q276 244 260 240Z', '#eab03a')}</g>`,
  vestido: () => quarto() + gente('riso') + P('M62 60l6 15 15 6-15 6-6 15-6-15-15-6 15-6z', '#fff'),
  escuro: () => azulejo() + ducha + `<rect width="400" height="300" fill="#0d1c33" opacity=".72"/>` + C(168, 156, 9, '#fff') + C(222, 156, 9, '#fff') + C(170, 156, 4, '#111') + C(224, 156, 4, '#111'),
  agenda: () => quarto(0) + R(96, 42, 208, 190, '#fff', 14) + P('M96 56Q96 42 110 42H290Q304 42 304 56V86H96Z', 'var(--cam)') + txt(200, 74, 'AMANHÃ', 22, '#fff') + L('M140 32V54M260 32V54', '#33506e', 9) + [['#4f8fd0', 112], ['#63ab7c', 148], ['#f0b94a', 184]].map(([c, y]) => C(128, y, 11, c) + L(`M152 ${y}H272`, '#c3d2d6', 9)).join('') + `<g class="pulsa">${L('M121 112l6 7 11-14', '#fff', 4)}</g>`,
  cadernos: () => quarto(0) + mochila(1) + `<g class="cai2">${R(158, 20, 62, 82, '#e8705a', 6) + R(170, 34, 38, 16, '#fff', 3) + L('M164 24V98', '#b54c39', 4)}</g>` + `<g class="cai2 at">${R(200, 30, 52, 74, '#63ab7c', 6) + R(210, 44, 32, 14, '#fff', 3)}</g>` + P('M122 132Q160 148 200 146T278 132V200H122Z', '#3f74b5'),
  estojo: () => quarto(0) + mochila(1) + `<g class="cai2">${R(144, 54, 112, 42, '#9a78c2', 18) + L('M160 66H240', '#fff', 4) + R(236, 62, 9, 13, '#ffd166', 3)}</g>` + P('M122 132Q160 148 200 146T278 132V200H122Z', '#3f74b5'),
  garrafa: () => quarto(0) + mochila(0) + `<g class="cai2">${R(270, 102, 30, 78, '#7cc8ec', 9) + R(276, 88, 18, 16, '#e8705a', 4) + R(276, 124, 7, 42, '#fff', 3)}</g>` + R(264, 168, 42, 70, '#33639c', 10),
  ziper: () => quarto(0) + mochila(0) + `<g class="corre">${mao(146, 118) + R(138, 128, 12, 22, '#ffd166', 4)}</g>`,
  porta: () => quarto(0) + R(212, 30, 128, 208, '#fff', 6) + R(222, 40, 108, 198, '#b9794e', 4) + R(236, 56, 80, 66, '#a56940', 4) + R(236, 138, 80, 82, '#a56940', 4) + C(316, 146, 7, '#ffd166') + G(mochila(0), 'translate(-4 118) scale(.58)') ,
  fimfila: () => rua + filaG([276, 222, 168]) + corpo(44, 284, 1, { eu: 1 }) + seta('M78 176Q104 148 128 168M128 168l-4-18M128 168l-19 2'),
  atras: () => rua + filaG([282, 226, 170]) + `<g class="anda">${corpo(98, 276, 1, { eu: 1, costas: 1 })}</g>`,
  espaco: () => rua + filaG([290, 236]) + corpo(104, 276, 1, { eu: 1 }) + seta('M138 250H200M138 250l12-10M138 250l12 10M200 250l-12-10M200 250l-12 10'),
  andar: () => rua + `<g class="anda">${filaG([282, 222]) + corpo(142, 276, 1, { eu: 1, costas: 1 })}</g>` + seta('M50 120H118M118 120l-15-13M118 120l-15 13'),
  suavez: () => caixaLoja + func(276, { b1: [-40, -84] }) + bancada + corpo(112, 292, 1, { eu: 1, boca: 'fala', b2: [44, -104] }) + balao(134, 76, 92, 56, suco(180, 126, .55)),
  pegar: () => loja(0) + corpo(128, 288, 1, { eu: 1, b2: [66, -128] }) + `<g class="pulsa">${suco(192, 176, .8)}</g>`,
  preco: () => loja(0) + `<rect width="400" height="300" fill="#fff" opacity=".45"/>` + suco(136, 232, 2) + `<g class="pulsa">${P('M206 118H342Q354 118 354 130V186Q354 198 342 198H206L180 158Z', '#ffd166') + C(206, 158, 8, '#fff') + txt(276, 171, 'R$ 5,00', 31)}</g>`,
  caixa: () => caixaLoja + func(302) + R(214, 214, 186, 15, 'var(--bal)') + R(214, 229, 186, 71, 'var(--bal2)') + maq(226, 168) + `<g class="anda">${corpo(96, 288, 1, { eu: 1, b2: [38, -96] }) + suco(132, 226, .6)}</g>`,
  entregar: () => caixaLoja + func(286, { b1: [-46, -92] }) + bancada + maq(318, 168) + corpo(88, 292, 1, { eu: 1, b2: [60, -112] }) + `<g class="vai">${suco(180, 214, .85)}</g>`,
  pagar: () => caixaLoja + func(300, { b1: [-44, -96] }) + bancada + suco(360, 214, .7) + corpo(78, 292, 1, { eu: 1, b2: [60, -112] }) + `<g class="corre2">${R(146, 172, 78, 42, '#7fbf8e', 5) + R(152, 178, 66, 30, '#a9dbb4', 3) + txt(185, 200, '10', 20, '#2c6b40')}</g>`,
  troco: () => caixaLoja + bancada + R(60, 138, 96, 90, '#e8eef0', 4) + txt(108, 164, 'NOTA', 17) + L('M74 180H142M74 194H142M74 208H120', '#9fb2b8', 5) + `<g class="pulsa">${C(214, 196, 20, '#f0b94a') + C(214, 196, 13, '#f7d27e') + C(250, 204, 15, '#c9d3d6') + C(250, 204, 9, '#e3eaec')}</g>` + suco(330, 214, 1.15) + R(178, 222, 110, 5, '#000', 2).replace('/>', ' opacity=".1"/>'),
  vazia: () => loja(1) + corpo(120, 290, 1, { eu: 1, b2: [60, -120] }) + balao(214, 96, 52, 56, txt(240, 136, '?', 36), 'e'),
  respirar: () => quarto() + `<g class="ar2">${C(200, 150, 128, 'var(--mir)')}</g>` + gente('calma', '', 1),
  procurar: () => loja(0) + func(296) + corpo(100, 290, 1, { eu: 1, b2: [30, -92] }) + seta('M150 120Q196 88 244 112M244 112l-17-9M244 112l-10 15'),
  licenca: () => loja(0) + func(286) + corpo(140, 290, 1, { eu: 1, boca: 'fala' }) + balao(18, 34, 176, 54, txt(106, 68, 'Com licença'), 'd'),
  preciso: () => loja(0) + func(290) + corpo(126, 290, 1, { eu: 1, boca: 'fala', b2: [38, -112] }) + balao(12, 30, 218, 58, txt(121, 66, 'Preciso de ajuda'), 'd'),
  contar: () => loja(0) + func(296) + corpo(112, 290, 1, { eu: 1, boca: 'fala', b2: [42, -106], b1: [-42, -106] }) + balao(30, 24, 170, 70, C(76, 59, 9, 'var(--cam)') + C(115, 59, 9, '#4f8fd0') + C(154, 59, 9, '#f0b94a'), 'd'),
  obrigado: () => loja(0) + func(286, { b1: [-46, -128] }) + corpo(128, 290, 1, { eu: 1, b2: [46, -150] }) + balao(26, 30, 150, 54, txt(101, 64, 'Obrigado'), 'd'),
  foto: () => quarto() + R(118, 104, 164, 112, '#33506e', 18) + R(168, 86, 64, 26, '#33506e', 8) + C(200, 160, 40, '#fff') + C(200, 160, 30, '#7cc8ec') + C(189, 149, 9, '#fff') + C(258, 126, 7, '#ffd166'),
};
const svg = (c, t, n) => `<svg viewBox="0 0 400 300" ${t ? `role="img" aria-label="${t}"` : 'aria-hidden="true"'}>${n ? azulejo().replace('--wall', '--q1').replace(/--tile/g, '--q1') + R(0, 246, 400, 54, 'var(--q2)') + C(200, 140, 84, '#fff') + txt(200, 172, n, 92) : (CENAS[c] || CENAS.foto)()}</svg>`;
/* figuras da rotina, 64 x 64 */
const FIG = {
  sol: C(32, 32, 14, '#f6b73c') + L('M32 6v6M32 52v6M6 32h6M52 32h6M14 14l4 4M46 46l4 4M50 14l-4 4M18 46l-4 4', '#f6b73c', 5),
  cafe: P('M12 24H46V40Q46 54 29 54T12 40Z', '#e8705a') + L('M46 29q11 0 11 8t-12 8', '#e8705a', 5) + L('M22 16q-4-5 0-9M35 16q-4-5 0-9', '#9fb2b8', 4),
  escola: R(8, 28, 48, 28, '#f0b94a', 3) + P('M4 30L32 10L60 30Z', '#e8705a') + R(26, 40, 12, 16, '#7a4a2c', 2) + R(13, 36, 8, 8, '#fff', 1) + R(43, 36, 8, 8, '#fff', 1),
  prato: C(32, 33, 19, '#fff') + `<circle cx="32" cy="33" r="19" fill="none" stroke="#9fb2b8" stroke-width="3"/>` + C(27, 32, 7, '#63ab7c') + C(38, 35, 7, '#e8705a') + L('M6 14V52M58 14V52', '#7d949b', 5),
  sofa: R(10, 18, 44, 24, '#7a9ed0', 9) + R(4, 30, 13, 22, '#5b7db8', 6) + R(47, 30, 13, 22, '#5b7db8', 6) + R(12, 38, 40, 14, '#8fb0de', 4),
  livro: P('M32 16Q20 8 6 12V50Q20 46 32 54Z', '#4f8fd0') + P('M32 16Q44 8 58 12V50Q44 46 32 54Z', '#7cb0e4') + L('M13 22q7-1 12 2M13 32q7-1 12 2M39 24q6-3 12-2M39 34q6-3 12-2', '#fff', 3),
  bola: C(32, 32, 24, '#e8705a') + L('M32 8Q16 32 32 56M32 8Q48 32 32 56M8 32H56', '#fff', 4),
  lua: P('M42 8A25 25 0 1 0 56 42A21 21 0 0 1 42 8Z', '#8d83d0') + C(51, 15, 3, '#f6b73c') + C(56, 27, 2, '#f6b73c'),
  casa: P('M6 32L32 8L58 32Z', '#e8705a') + R(14, 30, 36, 26, '#f7dba7') + R(27, 38, 11, 18, '#7a4a2c', 2),
  musica: L('M22 46V14L50 8V40', '#9a78c2', 5) + C(16, 47, 8, '#9a78c2') + C(44, 41, 8, '#9a78c2'),
  onibus: R(6, 12, 52, 36, '#f0b94a', 7) + R(12, 19, 11, 12, '#fff', 2) + R(27, 19, 11, 12, '#fff', 2) + R(42, 19, 11, 12, '#fff', 2) + C(18, 50, 6, '#33424b') + C(46, 50, 6, '#33424b'),
  coracao: P('M32 54Q6 36 8 21Q12 8 24 11Q30 13 32 19Q34 13 40 11Q52 8 56 21Q58 36 32 54Z', '#e0627a'),
};
const fig = (f) => `<svg viewBox="0 0 64 64" aria-hidden="true">${FIG[f] || FIG.coracao}</svg>`;
