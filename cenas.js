// Motor das cenas animadas. Palco lógico de 400 x 240, visto de cima (ou da visão do motorista, no mapa "frente").
// Uma cena: {m: mapa, o: opções do mapa, a: atores, P: placas, L: letreiros, fx: clima, T: [instante da decisão, fim]}
// Ator: [tipo, opções, [t, x, y, giro], ...]  giro em graus: 0 = direita, 90 = baixo, -90 = cima.
const W = 400, H = 240;
let g;
const ret = (x, y, w, h, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const bola = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const linha = (pts, c, w = 2, dash = [], off = 0) => {
  g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash); g.lineDashOffset = off; g.lineCap = 'butt'; g.lineJoin = 'round';
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.setLineDash([]);
};
const poli = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); };
const texto = (s, x, y, c = '#fff', tam = 13, al = 'center') => {
  g.font = `800 ${tam}px Overpass, Arial, sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y + 1);
};
const etiqueta = (s, x, y, f = '#17181a', c = '#fff') => {
  g.font = '800 12.5px Overpass, Arial, sans-serif';
  const w = g.measureText(s).width + 12;
  x = Math.max(w / 2 + 3, Math.min(W - w / 2 - 3, x)); y = Math.max(11, Math.min(H - 11, y));
  ret(x - w / 2, y - 9, w, 18, f, 5); texto(s, x, y, c, 12.5);
};
let REL = 0; // relógio que nunca para (setas, luzes e fumaça seguem vivas enquanto a cena espera)
const pisca = () => REL % .7 < .4;
const COR = { asf: '#50545b', guia: '#e4dfd2', calc: '#cdc6b6', grama: '#86a867', br: '#f7f7f2', am: '#ffcb05' };
const VOCE = '#1768c4';

// ---------- valores no tempo ----------
function valor(K, t, j = 1) {
  const n = K.length; if (t <= K[0][0] || n < 2) return K[0][j]; if (t >= K[n - 1][0]) return K[n - 1][j];
  let i = 0; while (t > K[i + 1][0]) i++;
  const inc = k => (K[k + 1][j] - K[k][j]) / (K[k + 1][0] - K[k][0]);
  const tan = k => { if (k === 0) return inc(0); if (k === n - 1) return inc(n - 2); const a = inc(k - 1), b = inc(k); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  const h = K[i + 1][0] - K[i][0], s = (t - K[i][0]) / h, s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * K[i][j] + (s3 - 2 * s2 + s) * h * tan(i) + (3 * s2 - 2 * s3) * K[i + 1][j] + (s3 - s2) * h * tan(i + 1);
}
const soma = (K, t) => { let s = 0; for (let u = 0; u < t; u += .04) s += valor(K, u) * Math.min(.04, t - u); return s; };
const ligado = (v, t) => Array.isArray(v) ? t >= v[1] && t <= (v[2] ?? 99) && v[0] : v;

// ---------- veículos e pessoas (desenhados olhando para a direita) ----------
function luzes(o, t, L, A) {
  const s = ligado(o.seta, t), f = o.freando || ligado(o.freio, t);
  ret(-L - .5, -A + 1.5, 3, 5, f ? '#ff2414' : '#96180f', 1); ret(-L - .5, A - 6.5, 3, 5, f ? '#ff2414' : '#96180f', 1);
  if (f) { g.globalAlpha = .35; bola(-L - 2, -A + 4, 6, '#ff2414'); bola(-L - 2, A - 4, 6, '#ff2414'); g.globalAlpha = 1; }
  ret(L - 3, -A + 1.5, 3, 5, '#fff3b8', 1); ret(L - 3, A - 6.5, 3, 5, '#fff3b8', 1);
  if (s && pisca(t)) for (const lado of s === 'p' ? [-1, 1] : [s === 'e' ? -1 : 1]) for (const x of [-L + 3, L - 3]) {
    g.globalAlpha = .4; bola(x, lado * A, 7, '#ff9d00'); g.globalAlpha = 1; bola(x, lado * A, 3.2, '#ff9d00');
  }
}
function facho(L, A, alto) {
  const c = g.createLinearGradient(L, 0, L + (alto ? 130 : 75), 0); c.addColorStop(0, alto ? 'rgba(255,250,210,.75)' : 'rgba(255,245,190,.5)'); c.addColorStop(1, 'rgba(255,245,190,0)');
  const k = alto ? 130 : 75; poli([[L, -A + 2], [L + k, -A - k * .28], [L + k, A + k * .28], [L, A - 2]], c);
}
const corpo = (L, A, c, r = 6) => { ret(-L + 2, -A + 3, 2 * L, 2 * A, 'rgba(0,0,0,.28)', r); ret(-L, -A, 2 * L, 2 * A, c, r); };
const ATOR = {
  carro(o, t) {
    if (o.farol) facho(21, 10, o.farol === 'alto');
    corpo(21, 10.5, o.c || '#c8322b', 6);
    ret(-15, -8.5, 28, 17, 'rgba(12,18,26,.82)', 5); ret(-10, -8, 16, 16, o.c || '#c8322b', 3);
    ret(-9, -7, 14, 5, 'rgba(255,255,255,.22)', 2); luzes(o, t, 21, 10.5);
    if (o.porta) { const p = valor(o.porta, t); g.save(); g.translate(5, -10.5); g.rotate(p); ret(-13, -1.5, 13, 3, o.c || '#c8322b', 1); g.restore(); }
    if (o.pol) { ret(-5, -7, 5, 6, pisca(t) ? '#e01b1b' : '#5b0d0d', 1); ret(-5, 1, 5, 6, pisca(t) ? '#15307a' : '#3b7bff', 1); }
  },
  ambul(o, t) {
    corpo(26, 11.5, '#fff', 4); ret(10, -9, 8, 18, 'rgba(12,18,26,.82)', 3); ret(-26, -2, 32, 4, '#c8102e');
    ret(-13, -6, 4, 12, '#c8102e'); ret(-17, -2, 12, 4, '#c8102e'); luzes(o, t, 26, 11.5);
    const a = pisca(t); g.globalAlpha = .35; bola(5, a ? -7 : 7, 12, a ? '#ff1f1f' : '#2f6bff'); g.globalAlpha = 1; ret(3, -10, 4, 9, a ? '#ff1f1f' : '#6d1111', 1); ret(3, 1, 4, 9, a ? '#14307a' : '#3f7bff', 1);
  },
  onibus(o, t) {
    corpo(39, 13, o.c || '#e07b1a', 4); ret(30, -11, 6, 22, 'rgba(12,18,26,.82)', 2);
    ret(-26, -8, 14, 16, 'rgba(255,255,255,.35)', 2); ret(2, -8, 14, 16, 'rgba(255,255,255,.35)', 2); luzes(o, t, 39, 13);
    if (o.txt) texto(o.txt, -5, 0, '#17181a', 10);
  },
  caminhao(o, t) {
    corpo(38, 13, o.c || '#8d9299', 3); ret(17, -12, 21, 24, o.cab || '#b3271e', 4); ret(28, -10, 6, 20, 'rgba(12,18,26,.82)', 2);
    linha([[-24, -12], [-24, 12]], 'rgba(0,0,0,.18)', 1); linha([[-10, -12], [-10, 12]], 'rgba(0,0,0,.18)', 1); linha([[4, -12], [4, 12]], 'rgba(0,0,0,.18)', 1);
    if (o.perigo) { ret(-39, -9, 5, 18, '#ff7a00'); ret(-16, -8, 22, 16, '#ff7a00', 2); ret(-13, -5, 16, 10, '#17181a', 1); ret(-12, -4, 14, 8, '#ff7a00', 1); }
    luzes(o, t, 38, 13);
  },
  moto(o, t) {
    if (o.farol) facho(13, 4);
    ret(-13, -1, 28, 5, 'rgba(0,0,0,.25)', 3); ret(-14, -2, 8, 4, '#17181a', 2); ret(7, -2, 8, 4, '#17181a', 2); ret(-8, -3, 16, 6, o.c || '#c8322b', 3);
    linha([[6, -7], [4, 0], [6, 7]], '#17181a', 2); g.fillStyle = o.cs || '#33383f'; g.beginPath(); g.ellipse(-2, 0, 4.5, 7.5, 0, 0, 7); g.fill();
    if (o.garupa) { bola(-8, 0, 4, '#f0a43a'); } bola(0, 0, 4.6, o.cap || '#f2f2f2'); ret(1.5, -3, 3, 6, '#17181a', 1);
    if (o.freando) { g.globalAlpha = .5; bola(-15, 0, 5, '#ff2414'); g.globalAlpha = 1; }
    const s = ligado(o.seta, t); if (s && pisca(t)) { const l = s === 'e' ? -1 : 1; bola(8, 5 * l, 2.6, '#ff9d00'); bola(-12, 4 * l, 2.6, '#ff9d00'); }
  },
  bike(o) {
    linha([[-14, 0], [14, 0]], '#17181a', 2.6); linha([[8, -6], [8, 6]], '#17181a', 2);
    g.fillStyle = o.c || '#d81f6a'; g.beginPath(); g.ellipse(-1, 0, 4.5, 7.5, 0, 0, 7); g.fill(); bola(2, 0, 4, '#ffd23f');
  },
  trem() { ret(-88, -15, 180, 34, 'rgba(0,0,0,.3)', 5); ret(-90, -17, 180, 34, '#8b1f1a', 6); ret(74, -13, 9, 26, '#17181a', 3); for (const x of [-78, -40, -2, 36]) ret(x, -11, 28, 22, '#b8443d', 3); bola(88, -9, 3, '#fff3b8'); bola(88, 9, 3, '#fff3b8'); },
  gente(o, t) {
    const k = o.k || 1, p = o.anda ? Math.sin(t * (o.lento ? 5 : 10)) * 5 : 0; g.scale(k * 1.15, k * 1.15);
    if (o.cadeira) { ret(-7, -9, 13, 3, '#17181a', 1.5); ret(-7, 6, 13, 3, '#17181a', 1.5); ret(-6, -6, 10, 12, '#6d747d', 2); }
    else { ret(p - 3, -5, 7, 4, '#2b3038', 2); ret(-p - 3, 1, 7, 4, '#2b3038', 2); }
    g.fillStyle = o.c || '#e8590c'; g.beginPath(); g.ellipse(0, 0, 4.5, 8, 0, 0, 7); g.fill();
    if (o.mochila) ret(-7, -4, 5, 8, '#1768c4', 2);
    bola(0, 0, 4.4, o.cb || '#4a2f1d'); ret(1.2, -2.2, 3, 4.4, '#d9a77c', 2);
    if (o.bengala) { linha([[3, 7], [15, 9 + p * .6]], '#fff', 2); }
    if (o.cel) { linha([[2, 6], [8, 3]], o.c || '#e8590c', 3); ret(6, 0, 5, 4, '#8fe3ff', 1); }
  },
  agente(o) {
    ret(-3, -5, 7, 4, '#2b3038', 2); ret(-3, 1, 7, 4, '#2b3038', 2);
    linha([[0, -8], [17, -9]], '#e6f01e', 5); bola(19, -9, 4, '#fff'); linha([[0, 8], [3, 14]], '#e6f01e', 5); bola(4, 16, 3, '#fff');
    g.fillStyle = '#e6f01e'; g.beginPath(); g.ellipse(0, 0, 5.5, 10, 0, 0, 7); g.fill(); bola(0, 0, 5.2, '#17355e'); ret(3, -4, 4, 8, '#0c1d36', 2);
  },
  vitima(o) {
    ret(-22, -4.5, 20, 4, '#2f4a6b', 2); ret(-22, 1, 20, 4, '#2f4a6b', 2); ret(-4, -6, 19, 12, o.c || '#8c9099', 4); linha([[8, -6], [2, -14]], o.c || '#8c9099', 4); linha([[8, 6], [14, 14]], o.c || '#8c9099', 4);
    bola(20, 0, 6, o.capacete ? '#c8322b' : '#4a2f1d'); if (o.capacete) ret(21, -4, 4, 8, '#17181a', 1);
  },
  triangulo() { poli([[0, -11], [11, 8], [-11, 8]], '#e01b1b'); poli([[0, -4], [5, 5], [-5, 5]], COR.asf); },
  bolinha(o, t) { bola(1, 2, 6, 'rgba(0,0,0,.3)'); bola(0, 0, 6, '#fff'); g.save(); g.rotate(t * 6); ret(-6, -1.5, 12, 3, '#e01b1b'); g.restore(); },
  cone() { bola(0, 0, 6, '#ff7a00'); bola(0, 0, 3.4, '#fff'); bola(0, 0, 1.8, '#ff7a00'); },
  lata() { ret(-4, -2.5, 8, 5, '#d81f2a', 1.5); ret(-1, -2.5, 2, 5, '#fff'); },
  oleo() { g.fillStyle = 'rgba(15,16,20,.8)'; g.beginPath(); g.ellipse(0, 0, 20, 9, 0, 0, 7); g.fill(); },
  fumaca(o, t) { for (let i = 0; i < 6; i++) { const u = (REL * .9 + i / 6) % 1; g.globalAlpha = (1 - u) * (o.f || .6); bola(-u * 46, Math.sin(i * 2 + t * 2) * 6 * u, 5 + u * 12, o.c || '#1c1d20'); } g.globalAlpha = 1; },
  spray(o, t) { for (let i = 0; i < 10; i++) { const u = (t * 2 + i / 10) % 1; g.globalAlpha = (1 - u) * .8; bola(-6 - u * 26, (i % 2 ? 1 : -1) * (9 + u * 12), 2.4, '#dff1ff'); } g.globalAlpha = 1; },
  // vistos dentro do carro (mapa cabine)
  adulto(o) { g.fillStyle = o.c || '#33658a'; g.beginPath(); g.ellipse(-2, 0, 13, 20, 0, 0, 7); g.fill(); linha([[-2, -18], [14, -10]], o.c || '#33658a', 7); linha([[-2, 18], [14, 10]], o.c || '#33658a', 7); bola(0, 0, 10, '#4a2f1d'); ret(4, -5, 6, 10, '#d9a77c', 3); if (o.cinto) linha([[-10, -14], [8, 13]], '#17181a', 4); if (o.cel) ret(16, -6, 8, 12, '#8fe3ff', 2); },
  crianca(o) { if (o.assento) { ret(-15, -16, 30, 32, '#7b2d8b', 7); ret(-9, -11, 22, 22, '#b06cc0', 5); } g.fillStyle = o.c || '#ffb000'; g.beginPath(); g.ellipse(-1, 0, 8, 12, 0, 0, 7); g.fill(); bola(1, 0, 7.5, '#2b1a10'); ret(4, -4, 5, 8, '#c98f63', 3); if (o.cinto) linha([[-6, -10], [7, 9]], '#17181a', 3); }
};

// ---------- mapas ----------
const faixaP = (x, y, w, h, vert) => { for (let i = 2; i + 5 <= (vert ? h : w); i += 10) vert ? ret(x, y + i, w, 5.5, COR.br) : ret(x + i, y, 5.5, h, COR.br); };
const arvore = (x, y, r = 11) => { bola(x + 2, y + 3, r, 'rgba(0,0,0,.18)'); bola(x, y, r, '#4f8247'); bola(x - 3, y - 3, r * .55, '#6da35c'); };
const casa = (x, y, w, h, c) => { ret(x + 3, y + 4, w, h, 'rgba(0,0,0,.2)', 2); ret(x, y, w, h, c, 2); g.globalAlpha = .16; ret(x, y + h / 2, w, h / 2, '#000', 2); g.globalAlpha = 1; linha([[x, y + h / 2], [x + w, y + h / 2]], 'rgba(255,255,255,.35)', 1.5); };
const MAPA = {
  cruz(o) {
    ret(0, 0, W, H, COR.calc);
    for (const [x, y, w, h, c] of [[8, 8, 62, 46, '#c96f4a'], [80, 10, 48, 40, '#8f9aa5'], [274, 8, 50, 44, '#d9a441'], [334, 10, 56, 42, '#c96f4a'], [6, 190, 56, 42, '#8f9aa5'], [72, 188, 54, 44, '#d9a441'], [276, 190, 60, 42, '#c96f4a']]) casa(x, y, w, h, c);
    arvore(364, 208, 13); arvore(140, 42, 7); arvore(262, 200, 7);
    ret(150, 0, 100, H, COR.guia); ret(0, 70, W, 100, COR.guia); ret(158, 0, 84, H, COR.asf); ret(0, 78, W, 84, COR.asf);
    const b = o.fx || '';
    if (o.rod) { linha([[0, 82], [W, 82]], COR.br, 2); linha([[0, 158], [W, 158]], COR.br, 2); linha([[0, 120], [W, 120]], COR.am, 2.5, [14, 10]); }
    else { linha([[0, 120], [b.includes('w') ? 130 : 152, 120]], COR.am, 2.5, [12, 8]); linha([[W, 120], [b.includes('e') ? 270 : 248, 120]], COR.am, 2.5, [12, 8]); }
    linha([[200, 0], [200, b.includes('n') ? 50 : 72]], COR.am, 2.5, [12, 8]); linha([[200, H], [200, b.includes('s') ? 190 : 168]], COR.am, 2.5, [12, 8]);
    if (b.includes('w')) faixaP(136, 78, 15, 84, 1); if (b.includes('e')) faixaP(249, 78, 15, 84, 1); if (b.includes('n')) faixaP(158, 56, 84, 15); if (b.includes('s')) faixaP(158, 169, 84, 15);
    const r = o.ret || ''; if (r.includes('w')) ret(b.includes('w') ? 128 : 148, 121, 4, 40, COR.br); if (r.includes('e')) ret(b.includes('e') ? 268 : 248, 79, 4, 40, COR.br); if (r.includes('n')) ret(159, b.includes('n') ? 48 : 70, 40, 4, COR.br); if (r.includes('s')) ret(201, b.includes('s') ? 188 : 166, 40, 4, COR.br);
  },
  reta(o, t) {
    const cam = o.cam ? soma(o.cam, t) : 0, X = x => x - cam;
    ret(0, 0, W, H, o.rod ? COR.grama : COR.calc);
    if (o.rod) { for (let i = 0; i < 9; i++) { const x = ((i * 90 - cam * 1) % 810 + 810) % 810 - 60; arvore(x, i % 2 ? 24 : 38, 9 + i % 3 * 2); arvore(x + 40, 222 - i % 3 * 4, 8 + i % 2 * 3); } }
    else { for (let i = 0; i < 7; i++) { const x = ((i * 78 - cam) % 546 + 546) % 546 - 72; casa(x, 3, 60, 36, ['#c96f4a', '#8f9aa5', '#d9a441'][i % 3]); if (!o.garagem) casa(x + 14, 206, 56, 32, ['#d9a441', '#c96f4a', '#8f9aa5'][i % 3]); } ret(0, 48, W, 30, COR.guia); ret(0, 172, W, 28, COR.guia); }
    if (o.rod) ret(0, 58, W, 134, '#696d73');
    ret(0, 78, W, 94, COR.asf);
    if (o.zebra) for (const m of [1, -1]) { const y = v => 125 + m * (v - 125); poli([[110, y(192)], [150, y(192)], [400, y(262)], [400, y(168)], [110, y(125)]], '#696d73'); poli([[110, y(172)], [150, y(172)], [400, y(244)], [400, y(160)], [110, y(125)]], COR.asf); linha([[110, y(171)], [150, y(171)], [400, y(243)]], COR.br, 2.5); }
    if (o.rampa) { poli([[0, 172], [0, 214], [250, 214], [350, 172]], COR.asf); linha([[0, 212], [250, 212], [350, 172]], COR.br, 2); linha([[90, 172], [350, 172]], COR.br, 3, [9, 7]); linha([[0, 172], [90, 172]], COR.br, 3); }
    if (o.rod) { linha([[0, 79], [o.zebra ? 112 : W, 79]], COR.br, 2.5); if (!o.rampa) linha([[0, 171], [o.zebra ? 112 : W, 171]], COR.br, 2.5); }
    const d = [16, 12], tp = o.linha || 'trac', off = cam;
    if (o.mao1) linha([[0, 125], [o.zebra ? 146 : W, 125]], COR.br, 2.5, d, off);
    else if (tp === 'dupla') { linha([[0, 122.5], [W, 122.5]], COR.am, 2.5); linha([[0, 127.5], [W, 127.5]], COR.am, 2.5); }
    else if (tp === 'sua') { linha([[0, 122.5], [W, 122.5]], COR.am, 2.5, d, off); linha([[0, 127.5], [W, 127.5]], COR.am, 2.5); }
    else if (tp === 'dele') { linha([[0, 122.5], [W, 122.5]], COR.am, 2.5); linha([[0, 127.5], [W, 127.5]], COR.am, 2.5, d, off); }
    else linha([[0, 125], [W, 125]], COR.am, 2.5, d, off);
    if (o.bus) { ret(0, 126, W, 46, '#5c4a4a'); linha([[0, 126], [W, 126]], COR.br, 4); texto('Ô N I B U S', 90, 149, 'rgba(255,255,255,.85)', 17); texto('Ô N I B U S', 310, 149, 'rgba(255,255,255,.85)', 17); }
    if (o.zebra) { poli([[150, 125], [400, 78], [400, 172]], '#50545b'); g.save(); g.beginPath(); g.moveTo(150, 125); g.lineTo(400, 78); g.lineTo(400, 172); g.closePath(); g.clip(); for (let x = 130; x < 460; x += 20) linha([[x, 178], [x + 40, 72]], COR.br, 6); g.restore(); linha([[400, 78], [150, 125], [400, 172]], COR.br, 3); }
    if (o.faixa) { faixaP(X(o.faixa) - 10, 78, 20, 94, 1); ret(X(o.faixa) - 24, 126, 4, 45, COR.br); if (!o.mao1) ret(X(o.faixa) + 20, 79, 4, 45, COR.br); }
    if (o.lomba) { for (let i = 0; i < 9; i++) poli([[X(o.lomba) - 8, 80 + i * 10.3], [X(o.lomba) + 8, 86 + i * 10.3], [X(o.lomba) + 8, 91 + i * 10.3], [X(o.lomba) - 8, 85 + i * 10.3]], COR.am); }
    if (o.agua) { g.fillStyle = 'rgba(150,205,240,.75)'; g.beginPath(); g.ellipse(X(o.agua), 146, 60, 19, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(X(o.agua) - 14, 139, 22, 4, 0, 0, 7); g.fill(); }
    if (o.trilho) { const x = X(o.trilho); ret(x - 25, 0, 50, H, '#8a7d6c'); ret(x - 25, 78, 50, 94, '#5e5a55'); for (let y = 4; y < H; y += 14) ret(x - 20, y, 40, 5, '#5a3d28'); ret(x - 13, 0, 3, H, '#c9ced4'); ret(x + 10, 0, 3, H, '#c9ced4'); ret(x - 40, 126, 4, 45, COR.br); }
    if (o.garagem) { const x = o.garagem; ret(x - 26, 172, 52, 30, '#b9b4a8'); ret(x - 40, 200, 80, 40, '#8f9aa5', 2); ret(x - 24, 200, 48, 40, '#3b4047', 2); if (x > 150) casa(20, 206, 90, 32, '#c96f4a'); casa(300, 206, 80, 32, '#d9a441'); }
    if (o.vagas) for (const [x, w, tp2] of o.vagas) { ret(x, 151, w, 21, tp2 === 'pcd' ? '#1f6fc2' : '#5d6168'); linha([[x, 172], [x, 151], [x + w, 151], [x + w, 172]], COR.br, 2); if (tp2 === 'pcd') { bola(x + w / 2 + 2, 163, 5, '#fff'); bola(x + w / 2 + 2, 163, 3, '#1f6fc2'); linha([[x + w / 2 - 2, 154], [x + w / 2 - 2, 161], [x + w / 2 + 4, 161]], '#fff', 2.4); } }
    if (o.lateral) { const x = o.lateral; ret(x - 34, 172, 68, 70, COR.asf); poli([[x - 44, 172], [x - 34, 172], [x - 34, 184]], COR.asf); poli([[x + 44, 172], [x + 34, 172], [x + 34, 184]], COR.asf); linha([[x, 186], [x, H]], COR.am, 2.5, [10, 7]); }
  },
  rotatoria() {
    ret(0, 0, W, H, COR.calc); casa(10, 8, 80, 46, '#c96f4a'); casa(312, 10, 76, 44, '#8f9aa5'); casa(12, 188, 76, 44, '#d9a441'); casa(312, 188, 72, 44, '#c96f4a');
    bola(200, 120, 90, COR.guia); ret(0, 80, W, 80, COR.guia); ret(160, 0, 80, H, COR.guia); ret(0, 87, W, 66, COR.asf); ret(167, 0, 66, H, COR.asf); bola(200, 120, 83, COR.asf);
    linha([[0, 120], [112, 120]], COR.am, 2.5, [12, 8]); linha([[W, 120], [288, 120]], COR.am, 2.5, [12, 8]); linha([[200, 0], [200, 32]], COR.am, 2.5, [12, 8]); linha([[200, H], [200, 208]], COR.am, 2.5, [12, 8]);
    bola(200, 120, 31, COR.guia); bola(200, 120, 27, COR.grama); arvore(200, 118, 13);
  },
  curva() {
    ret(0, 0, W, H, COR.grama); for (const [x, y] of [[40, 40], [90, 70], [140, 30], [190, 60], [60, 110], [380, 200], [372, 60], [350, 226]]) arvore(x, y, 12);
    const c = (cor, w, d = [], dx = 0) => { g.strokeStyle = cor; g.lineWidth = w; g.setLineDash(d); g.beginPath(); g.moveTo(-10, 180 + dx); g.lineTo(170, 180 + dx); g.arc(170, 60 + dx * 0, 120 + dx, Math.PI / 2, 0, true); g.lineTo(290 + dx, -10); g.stroke(); g.setLineDash([]); };
    c('#696d73', 112); c(COR.asf, 92); c(COR.br, 2.5, [], 45); c(COR.br, 2.5, [], -45); c(COR.am, 2.5, [], 2.5); c(COR.am, 2.5, [], -2.5);
  },
  frente(o, t, cena) {
    const noite = o.noite, s = soma(o.vel || [[0, 60]], t) * .055, vp = [185, 92], PX = (l, z) => vp[0] + l / z, PY = z => vp[1] + 148 / z;
    const ceu = g.createLinearGradient(0, 0, 0, 95); ceu.addColorStop(0, noite ? '#0a1024' : o.nublado ? '#8795a3' : '#5aa9e0'); ceu.addColorStop(1, noite ? '#27304d' : o.nublado ? '#c0c9d0' : '#d5ecf7'); ret(0, 0, W, 96, ceu);
    const mata = noite ? '#101a1c' : '#5f8a56';
    if (o.cidade) for (let i = 0; i < 12; i++) ret(i * 36 - 8, 92 - [30, 44, 24, 52, 36, 20, 26, 40, 56, 34, 46, 28][i], 32, 60, noite ? ['#1c2440', '#232c4c'][i % 2] : ['#c98d6a', '#a7b0b8', '#dcb775'][i % 3]);
    else { g.fillStyle = mata; g.beginPath(); g.moveTo(0, 96); g.lineTo(0, 76); g.quadraticCurveTo(60, 52, 130, 82); g.quadraticCurveTo(210, 62, 280, 80); g.quadraticCurveTo(340, 56, 400, 74); g.lineTo(400, 96); g.fill(); }
    ret(0, 91, W, 150, noite ? '#121a18' : o.cidade ? '#c3bba9' : o.terra ? '#9db073' : '#86a867');
    const zF = 26, q = (l, r, z1, z2, c) => poli([[PX(l, z1), PY(z1)], [PX(r, z1), PY(z1)], [PX(r, z2), PY(z2)], [PX(l, z2), PY(z2)]], c);
    const asf = o.terra ? '#b07f52' : noite ? '#2b2e35' : COR.asf;
    if (!o.cidade && !o.terra) q(-560, 300, .9, zF, noite ? '#363a42' : '#696d73'); q(o.mao1 ? -400 : -480, 215, .9, zF, asf);
    if (!o.terra) { q(203, 211, .9, zF, COR.br); q(o.mao1 ? -396 : -476, o.mao1 ? -388 : -468, .9, zF, COR.br); }
    if (o.terra) for (const l of [-10, 90]) q(l, l + 34, .9, zF, '#a07148');
    for (let i = 0; i < 14; i++) {
      const d = i * 4 - s % 4, z1 = 1 + d * .5, z2 = z1 + .9; if (z2 < .9) continue; const a = Math.max(.9, z1);
      if (o.terra) { q(-120 + (i * 53) % 260, -96 + (i * 53) % 260, a, a + .16, 'rgba(90,60,30,.5)'); continue; }
      const c = o.mao1 ? COR.br : COR.am; if (o.dupla) { q(-136, -128, .9, zF, COR.am); q(-122, -114, .9, zF, COR.am); break; } q(-129, -121, a, z2, c);
    }
    const objs = (o.obj || []).map(k => ({ ...k, dd: valor(k.d, t) })); const sT = soma(o.vel || [[0, 60]], cena.T[0]) * .055;
    for (const p of cena.P || []) objs.push({ k: 'placa', cod: p[0], l: p[1] ?? 232, tam: p[2] || 150, dd: sT + (p[3] ?? 1.15) - s });
    for (const x of objs.sort((a, b) => b.dd - a.dd)) {
      const z = 1 + x.dd * .5; if (z < .55 || z > 30) continue; const e = 1 / z, bx = PX(x.l, z), by = PY(z);
      if (x.k === 'placa') { const im = placa(x.cod), h = x.tam * e, w = h * (im.width / im.height || 1), cy = by - 188 * e; ret(bx - 3 * e, cy, 6 * e, by - cy, '#8d9299'); if (im.complete) g.drawImage(im, bx - w / 2, cy - h / 2, w, h); }
      else if (x.k === 'carro' || x.k === 'caminhao') {
        const w = (x.k === 'carro' ? 118 : 150) * e, h = (x.k === 'carro' ? 88 : 178) * e; ret(bx - w / 2, by - 4 * e, w, 8 * e, 'rgba(0,0,0,.35)', 4 * e);
        ret(bx - w * .42, by - 22 * e, w * .18, 22 * e, '#17181a', 2); ret(bx + w * .24, by - 22 * e, w * .18, 22 * e, '#17181a', 2);
        if (x.k === 'carro') { ret(bx - w * .39, by - h, w * .78, h * .6, x.c || '#c8322b', 9 * e); ret(bx - w * .32, by - h * .92, w * .64, h * .38, '#1a222c', 6 * e); ret(bx - w / 2, by - h * .58, w, h * .45, x.c || '#c8322b', 8 * e); } else { ret(bx - w / 2, by - h, w, h * .88, x.c || '#dfe3e6', 3); linha([[bx, by - h * .95], [bx, by - h * .18]], '#9aa1a8', 1); }
        if (x.farol) { const k = x.farol === 'alto' && !(x.ate && t > x.ate) ? 1 : .4; for (const m of [-.36, .36]) { g.globalAlpha = .35 * k; bola(bx + w * m, by - h * .4, 46 * e * (k + .4), '#fff8d0'); g.globalAlpha = 1; bola(bx + w * m, by - h * .4, 9 * e, '#fffbe0'); } if (k === 1) { const br = g.createRadialGradient(bx, by - h * .4, 4, bx, by - h * .4, 150); br.addColorStop(0, `rgba(255,250,215,${Math.min(.95, 1.8 * e)})`); br.addColorStop(1, 'rgba(255,250,215,0)'); ret(0, 0, W, H, br); } }
        else { const f = ligado(x.freio, t); for (const m of [-.4, .4]) { ret(bx + w * m - 7 * e, by - h * .46, 14 * e, 12 * e, f ? '#ff2414' : '#96180f', 2); if (f) { g.globalAlpha = .35; bola(bx + w * m, by - h * .4, 22 * e, '#ff2414'); g.globalAlpha = 1; } } }
      } else if (x.k === 'gente') { const h = (x.crianca ? 78 : 112) * e, px = bx + valor(x.lx || [[0, 0]], t) * e, p = Math.sin(t * 9) * 9 * e; linha([[px, by - h * .45], [px + p, by]], '#2b3038', 9 * e); linha([[px, by - h * .45], [px - p, by]], '#2b3038', 9 * e); ret(px - 12 * e, by - h * .84, 24 * e, h * .45, x.c || '#e8590c', 7 * e); bola(px, by - h * .92, 11 * e, '#5b3a24'); }
      else if (x.k === 'curva') { /* reservado */ }
    }
    if (t > cena.T[0] + .25) for (const p of cena.P || []) { const im = placa(p[0]), h = 92, w = h * (im.width / im.height || 1); if (im.complete) g.drawImage(im, 386 - w, 12, w, h); }
    if (noite && !o.semfarol) { const f = g.createRadialGradient(200, 235, 10, 200, 190, 170); f.addColorStop(0, 'rgba(255,244,200,.38)'); f.addColorStop(1, 'rgba(255,244,200,0)'); ret(0, 92, W, 150, f); }
  },
  cabine(o) {
    ret(0, 0, W, H, '#b9bec4'); ret(28, 22, 344, 196, '#8f969e', 46); ret(36, 28, 328, 184, VOCE, 42); ret(64, 42, 236, 156, '#e9e4da', 22); poli([[300, 52], [334, 66], [334, 174], [300, 188]], '#1a222c'); poli([[64, 56], [48, 68], [48, 172], [64, 184]], '#1a222c');
    for (const y of [82, 158]) { ret(206, y - 29, 52, 58, '#5d656e', 10); ret(202, y - 27, 13, 54, '#464d55', 6); }
    ret(84, 50, 54, 140, '#5d656e', 10); ret(80, 52, 13, 136, '#464d55', 6); linha([[90, 97], [138, 97]], '#464d55', 2); linha([[90, 143], [138, 143]], '#464d55', 2);
    ret(284, 60, 16, 120, '#30363d', 6); g.strokeStyle = '#17181a'; g.lineWidth = 5; g.beginPath(); g.ellipse(272, 82, 6, 19, 0, 0, 7); g.stroke();
    texto('frente', 350, 120, '#fff', 12);
  },
  pontos(o, t) {
    ret(0, 0, W, H, '#dfe8e2'); ret(28, 22, 344, 196, 'rgba(0,0,0,.15)', 14); ret(24, 18, 344, 196, '#f4faf5', 14); ret(24, 18, 344, 34, '#00713d', 14); ret(24, 38, 344, 14, '#00713d'); texto(o.titulo || 'Pontos em 12 meses', 40, 36, '#fff', 16, 'left');
    const p = Math.round(valor(o.p, t)), lim = o.lim, mx = 45, x = v => 44 + v / mx * 304;
    ret(44, 118, 304, 26, '#d5ddd7', 6); ret(44, 118, Math.max(6, p / mx * 304), 26, t > o.quando ? '#c8102e' : '#ffb400', 6);
    for (const v of [20, 30, 40]) { linha([[x(v), 110], [x(v), 152]], '#17181a', 2); texto(v, x(v), 162, '#17181a', 14); }
    texto(p + (p === 1 ? ' ponto' : ' pontos'), 44, 90, '#17181a', 30, 'left'); if (o.sub && t > o.quando) texto(o.sub, 44, 190, '#3c4340', 14, 'left');
    if (t > o.quando && o.selo) { g.save(); g.translate(290, 90); g.rotate(-.12); g.strokeStyle = '#c8102e'; g.lineWidth = 3; g.font = '800 17px Overpass, Arial, sans-serif'; const w = g.measureText(o.selo).width; g.strokeRect(-w / 2 - 9, -15, w + 18, 30); texto(o.selo, 0, 0, '#c8102e', 17); g.restore(); }
  },
  papel(o, t) {
    ret(0, 0, W, H, '#c9b79c'); g.save(); g.translate(200, 122); g.rotate(-.02); ret(-137, -107, 280, 222, 'rgba(0,0,0,.2)', 4); ret(-140, -111, 280, 222, '#fff', 4); ret(-140, -111, 280, 30, '#33475b', 4); texto(o.titulo, 0, -96, '#fff', 15);
    o.itens.forEach((s, i) => { const y = -58 + i * 34, on = t > (o.t0 ?? 99) + i * .7; g.strokeStyle = '#33475b'; g.lineWidth = 2; g.strokeRect(-122, y - 9, 18, 18); if (on) linha([[-119, y], [-114, y + 6], [-102, y - 9]], '#00713d', 4); if (on || i < (o.vis || 0)) texto(s, -94, y, '#17181a', 14, 'left'); else ret(-94, y - 5, 90 + i * 37 % 80, 10, '#e1e4e8', 4); }); g.restore();
  },
  painel(o, t) {
    ret(0, 0, W, H, '#1b1e23'); ret(14, 12, 372, 216, '#262a31', 26);
    const rel = (x, r, max, v, u) => { bola(x, 122, r, '#101317'); for (let i = 0; i <= 8; i++) { const a = Math.PI * (.8 + i / 8 * 1.4); linha([[x + Math.cos(a) * r * .84, 122 + Math.sin(a) * r * .84], [x + Math.cos(a) * r * .95, 122 + Math.sin(a) * r * .95]], '#dfe3e6', 2); } const a = Math.PI * (.8 + v / max * 1.4); linha([[x, 122], [x + Math.cos(a) * r * .78, 122 + Math.sin(a) * r * .78]], '#ff3b2f', 4); bola(x, 122, 7, '#dfe3e6'); texto(Math.round(v), x, 122 + r * .5, '#fff', 20); texto(u, x, 122 + r * .72, '#aab2ba', 11); };
    rel(100, 74, 180, valor(o.v, t), 'km/h'); rel(300, 74, 8, valor(o.v, t) / 22 + (valor(o.v, t) > 2 ? .8 : 0), 'x1000 rpm');
    const on = pisca(); ret(172, 66, 56, 56, '#101317', 10);
    if (o.luz === 'temp') { const c = on ? '#ff2414' : '#4c1512'; ret(196, 76, 7, 24, c, 3); bola(199.5, 103, 7, c); for (const y of [80, 87, 94]) ret(203, y, 7, 3, c); linha([[180, 113], [190, 110], [200, 114], [210, 110], [220, 113]], c, 3); }
    if (o.luz === 'oleo') { const c = on ? '#ff2414' : '#4c1512'; poli([[182, 92], [204, 92], [218, 84], [221, 88], [208, 104], [184, 104]], c); ret(188, 84, 12, 4, c); bola(222, 98, 3, c); }
    if (o.fumo) { g.globalAlpha = .5; for (let i = 0; i < 6; i++) { const u = (REL * .4 + i / 6) % 1; g.globalAlpha = .35 * (1 - u); bola(60 + i * 56, 24 - u * 20, 16 + u * 12, '#fff'); } g.globalAlpha = 1; }
  },
  pneu(o, t) {
    ret(0, 0, W, H, '#cfd4d9'); ret(0, 196, W, 44, COR.asf);
    for (const [x, d, s] of [[110, 26, 'Novo'], [290, 5, 'O seu']]) { ret(x - 58, 24, 116, 174, '#24272c', 18); for (const k of [-34, -11, 12]) ret(x + k, 24, 11, 174, '#0b0c0e'); for (let y = 34; y < 190; y += 18) { linha([[x - 56, y], [x - 36, y + 9]], '#0b0c0e', d / 6); linha([[x + 56, y], [x + 26, y + 9]], '#0b0c0e', d / 6); } etiqueta(s, x, 14); }
    for (const y of [70, 130]) for (const k of [-34, -11, 12]) ret(290 + k, y, 11, 7, pisca(t) ? '#ffcb05' : '#8a6d00'); linha([[352, 73], [330, 73]], '#c8102e', 3); etiqueta('TWI', 368, 73, '#c8102e');
  }
};
const imgs = {};
function placa(cod) { if (!imgs[cod]) { const i = imgs[cod] = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(PLACA_SVG[cod] || PLACA_SVG['R-19']); } return imgs[cod]; }

// ---------- desenha um quadro ----------
function quadro(ctx, c, t, decidindo, relogio) {
  g = ctx; REL = relogio; const o = c.o || {}; MAPA[c.m](o, t, c);
  const el = c.m === 'cabine' ? .75 : 1, atores = (c.a || []).map(([tipo, op, ...K]) => {
    let r = 0; K = K.map(k => { r = k[3] ?? r; return [k[0], k[1], k[2], r]; });
    const p = u => [1, 2, 3].map(j => valor(K, u, j)), a = p(t), b = p(Math.max(0, t - .12)), v = p(Math.max(0, t - .24)), d1 = Math.hypot(a[0] - b[0], a[1] - b[1]), d0 = Math.hypot(b[0] - v[0], b[1] - v[1]);
    const veic = 'carro ambul onibus caminhao moto'.includes(tipo);
    return { tipo, op: { ...op, freando: veic && !op.parado && t > .3 && (d1 < d0 - .25 || (d1 < .05 && !op.solto)) , anda: d1 > .15 }, a };
  });
  if (o.trilho || c.m !== 'frente') for (const [cod, x, y, tam = 30] of (c.m === 'frente' ? [] : c.P || [])) { const im = placa(cod), h = tam, w = h * (im.width / im.height || 1); ret(x - 1.5, y, 3, h * .85, '#6d747d'); if (im.complete) g.drawImage(im, x - w / 2, y - h / 2, w, h); }
  if (c.fx === 'noite') { ret(0, 0, W, H, 'rgba(8,14,34,.55)'); }
  for (const { tipo, op, a } of atores) { if (op.de > t || op.ate < t) continue; g.save(); g.translate(a[0], a[1]); g.rotate(a[2] * Math.PI / 180); ATOR[tipo](op, t); g.restore(); }
  for (const [x, y, K] of c.S || []) { let v = K[0][1]; for (const k of K) if (t >= k[0]) v = k[1]; ret(x - 9, y - 23, 18, 46, '#17181a', 6); [['r', '#ff2a1c', '#4a1310'], ['y', '#ffc400', '#4a3b06'], ['g', '#1ddb5f', '#0d3d1f']].forEach(([k, on, off], i) => { const lit = v === k || (v === 'i' && k === 'y' && pisca(t)); if (lit) { g.globalAlpha = .35; bola(x, y - 14 + i * 14, 11, on); g.globalAlpha = 1; } bola(x, y - 14 + i * 14, 5.4, lit ? on : off); }); }
  if (c.fx === 'chuva') { ret(0, 0, W, H, 'rgba(50,70,95,.28)'); for (let i = 0; i < 70; i++) { const x = (i * 97 + relogio * 60) % 430, y = (i * 53 + relogio * 460) % 260 - 10; linha([[x, y], [x - 4, y + 13]], 'rgba(225,240,255,.6)', 1.3); } }
  if (c.fx === 'neblina') { const n = g.createLinearGradient(0, 40, 0, 240); n.addColorStop(0, 'rgba(232,236,239,.97)'); n.addColorStop(.35, 'rgba(232,236,239,.86)'); n.addColorStop(1, 'rgba(232,236,239,.12)'); ret(0, 0, W, H, n); }
  if (c.m === 'frente') {
    if (o.capo !== 0) { g.fillStyle = '#17181a'; g.beginPath(); g.moveTo(0, 240); g.lineTo(0, 226); g.quadraticCurveTo(200, 206, 400, 226); g.lineTo(400, 240); g.fill(); }
    const v = Math.round(valor(o.vel || [[0, 60]], t)); ret(10, 192, 74, 40, '#17181a', 9); texto(v, 47, 206, '#ffcb05', 21); texto('km/h', 47, 223, '#fff', 11);
  }
  if (decidindo) for (const { op, a } of atores) if (op.n === 'você') { const u = relogio * .8 % 1; g.globalAlpha = 1 - u; g.strokeStyle = '#ffcb05'; g.lineWidth = 3; g.beginPath(); g.arc(a[0], a[1], 24 + u * 16, 0, 7); g.stroke(); g.globalAlpha = 1; }
  for (const { op, a } of atores) if (op.n && !(op.de > t || op.ate < t)) etiqueta(op.n, a[0] + (op.nx || 0), a[1] + (op.ny ?? -23), op.n === 'você' ? VOCE : '#17181a');
  for (const [s, x, y, de = 0, ate = 99, f] of c.L || []) if (t >= de && t <= ate) etiqueta(s, x, y, f);
}

// ---------- palco: toca até a decisão, espera a resposta, toca o desfecho ----------
class Palco {
  constructor(cv) { this.cv = cv; this.ctx = cv.getContext('2d'); this.fase = 'fim'; this.t = 0; this.rel = 0; this.lento = matchMedia('(prefers-reduced-motion:reduce)').matches; const ro = new ResizeObserver(() => { this.medir(); this.pintar(); }); ro.observe(cv); this.laco = this.laco.bind(this); requestAnimationFrame(this.laco); }
  medir() { const w = this.cv.clientWidth, d = Math.min(3, devicePixelRatio || 1); this.cv.width = Math.round(w * d); this.cv.height = Math.round(w * d * H / W); this.k = this.cv.width / W; }
  pintar() { if (!this.c || !this.k) return; this.ctx.setTransform(this.k, 0, 0, this.k, 0, 0); this.ctx.save(); this.ctx.beginPath(); this.ctx.rect(0, 0, W, H); this.ctx.clip(); quadro(this.ctx, this.c, this.t, this.fase === 'decide', this.rel); this.ctx.restore(); }
  abrir(c, direto) { this.c = c; this.direto = direto; this.t = this.lento ? c.T[0] : 0; this.fase = this.lento ? 'decide' : 'antes'; this.aviso?.(this.fase); this.pintar(); }
  resolver() { if (!this.c) return; this.t = this.lento ? this.c.T[1] : this.c.T[0]; this.fase = this.lento ? 'fim' : 'depois'; this.aviso?.(this.fase); this.pintar(); }
  repetir(tudo) { this.direto = tudo; this.t = 0; this.fase = 'antes'; this.aviso?.(this.fase); }
  laco(ag) {
    const dt = Math.min(.05, (ag - (this.ult || ag)) / 1000); this.ult = ag; requestAnimationFrame(this.laco);
    if (!this.c || !this.cv.isConnected || !this.cv.clientWidth) return; if (!this.lento) this.rel += dt;
    if (this.fase === 'antes' && (this.t += dt) >= this.c.T[0]) { this.t = this.c.T[0]; this.fase = this.direto ? 'depois' : 'decide'; this.aviso?.(this.fase); }
    else if (this.fase === 'depois' && (this.t += dt) >= this.c.T[1]) { this.t = this.c.T[1]; if (this.volta) { this.t = 0; this.fase = 'antes'; } else { this.fase = 'fim'; this.aviso?.(this.fase); } }
    if (this.fase !== 'fim' || ag - (this.pf || 0) > 120) { this.pf = ag; this.pintar(); }
  }
}
