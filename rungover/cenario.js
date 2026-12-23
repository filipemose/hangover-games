// O chão em azulejos já pintados e os objetos altos, que ganham volume pela perspectiva.
import { MUNDO, LARGURA, sorteador } from './pistas.js';

const PI2 = Math.PI * 2;
export const CORES = {
  cidade: { fora: '#0c1230', chao: '#343b70', mancha: '#3d4582', borda: '#4a53a0', pista: '#4a4d66', faixa: '#ffd23f', zebra: ['#ff4a6e', '#f4f1ff'], risco: '#15162a', noite: .34 },
  praia: { fora: '#17a2b8', chao: '#f6d9a2', mancha: '#eecb8b', borda: '#fff3d4', pista: '#636a7e', faixa: '#fff6e6', zebra: ['#ff5a4a', '#fffaf0'], risco: '#33374a', noite: 0 },
  neve: { fora: '#4f97c2', chao: '#eaf3fa', mancha: '#d9e7f3', borda: '#ffffff', pista: '#74839d', faixa: '#ffffff', zebra: ['#e8402f', '#ffffff'], risco: '#4a566e', noite: 0 },
  deserto: { fora: '#7e3424', chao: '#e59d5c', mancha: '#d98b4a', borda: '#f3b878', pista: '#6c4c4c', faixa: '#ffe2a8', zebra: ['#2b1d24', '#ffc61a'], risco: '#3b2527', noite: 0 },
};
const PAREDES = ['#5d4b9c', '#39539e', '#7b3f7d', '#2f6a86', '#8a4a55'];

const disco = (c, x, y, r, cor) => { c.fillStyle = cor; c.beginPath(); c.arc(x, y, r, 0, PI2); c.fill(); };
const poli = (c, n, f) => { c.beginPath(); for (let i = 0; i < n; i++) c.lineTo(...f(i)); c.closePath(); };
const mancha = (c, r, v, n = 9, tremor = .28) => { const s = sorteador(v + 1), l = Array.from({ length: n }, () => 1 - s() * tremor); poli(c, n, i => [Math.cos(i / n * PI2) * r * l[i], Math.sin(i / n * PI2) * r * l[i]]); };

// ---- figuras prontas, guardadas em pequenos quadros
const quadros = new Map(), E = 1.5;
function figura(k, r, f) {
  let t = quadros.get(k); if (t) return t;
  t = document.createElement('canvas'); t.width = t.height = Math.ceil(r * 2 * E); t.r = r;
  const c = t.getContext('2d'); c.scale(E, E); c.translate(r, r); f(c); quadros.set(k, t); return t;
}
const por = (c, t, x, y, a = 0, e = 1) => { c.save(); c.translate(x, y); if (a) c.rotate(a); const r = t.r * e; c.drawImage(t, -r, -r, r * 2, r * 2); c.restore(); };

// ---- chão
function caminho(pista) { const p = new Path2D(); pista.eixo.forEach((q, i) => i ? p.lineTo(q.x, q.y) : p.moveTo(q.x, q.y)); p.closePath(); return p; }

function rasteiro(c, o, id) {
  c.save(); c.translate(o.x, o.y); c.rotate(o.a); const { r, v } = o;
  if (o.tipo === 'bueiro') { disco(c, 0, 0, r, '#1b1f40'); c.strokeStyle = '#3d447c'; c.lineWidth = 3; for (let y = -9; y < 12; y += 6) { c.beginPath(); c.moveTo(-10, y); c.lineTo(10, y); c.stroke(); } }
  else if (o.tipo === 'toalha') { const k = [['#ff5a4a', '#fff6e6'], ['#2478e6', '#ffd23f'], ['#1fc4a4', '#fff6e6']][v % 3]; c.fillStyle = k[0]; c.fillRect(-r, -r * .55, r * 2, r * 1.1); c.fillStyle = k[1]; for (let i = -2; i < 3; i++) c.fillRect(i * r * .4 - 4, -r * .55, 8, r * 1.1); }
  else if (o.tipo === 'prancha') { c.fillStyle = ['#fff6e6', '#ff7f1f', '#1fc4d4'][v % 3]; c.beginPath(); c.ellipse(0, 0, r, r * .27, 0, 0, PI2); c.fill(); c.fillStyle = '#17132b'; c.fillRect(-r * .9, -1.5, r * 1.8, 3); c.fillStyle = '#ff5a4a'; c.fillRect(r * .25, -r * .24, 9, r * .48); }
  else if (o.tipo === 'bola') { disco(c, 4, 5, r, '#0002'); for (let i = 0; i < 6; i++) { c.fillStyle = ['#ff5a4a', '#fffaf0', '#2478e6', '#fffaf0', '#ffc61a', '#fffaf0'][i]; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, i * PI2 / 6, (i + 1) * PI2 / 6); c.fill(); } }
  else if (o.tipo === 'concha') { c.fillStyle = v % 2 ? '#ff9d8a' : '#fffaf0'; c.beginPath(); c.arc(0, 0, r, -.6, 3.7); c.fill(); }
  else if (o.tipo === 'lago') { mancha(c, r + 9, v, 14, .2); c.fillStyle = '#fff'; c.fill(); mancha(c, r, v, 14, .2); c.fillStyle = '#a9dbf0'; c.fill(); c.strokeStyle = '#d8f1fb'; c.lineWidth = 5; c.lineCap = 'round'; for (const [x, y, l] of [[-60, -30, 70], [-20, 10, 90], [-70, 45, 50]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y - l * .3); c.stroke(); } }
  else if (o.tipo === 'toco') { disco(c, 0, 0, r, '#7a5638'); disco(c, 0, 0, r * .75, '#c99763'); disco(c, 0, 0, r * .35, '#a8784a'); }
  else if (o.tipo === 'moita') { c.strokeStyle = '#8a7a35'; c.lineWidth = 5; c.lineCap = 'round'; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(i * .7) * r, Math.sin(i * .7) * r); c.stroke(); } disco(c, 0, 0, r * .4, '#a89743'); }
  else if (o.tipo === 'caveira') { c.fillStyle = '#fff1d8'; c.beginPath(); c.moveTo(-r * .4, -r * .4); c.quadraticCurveTo(-r, -r * .5, -r * 1.1, -r); c.quadraticCurveTo(-r * .4, -r * .9, 0, -r * .55); c.quadraticCurveTo(r * .4, -r * .9, r * 1.1, -r); c.quadraticCurveTo(r, -r * .5, r * .4, -r * .4); c.lineTo(r * .22, r * .8); c.lineTo(-r * .22, r * .8); c.fill(); disco(c, -6, -5, 4, '#6b3a2a'); disco(c, 6, -5, 4, '#6b3a2a'); }
  c.restore();
}

function pintar(c, pista, via, x0, y0, x1, y1) {
  const k = CORES[pista.id], { L, A } = MUNDO, s = sorteador(pista.semente + 5);
  c.fillStyle = k.fora; c.fillRect(x0 - 5, y0 - 5, x1 - x0 + 10, y1 - y0 + 10);
  c.save(); c.beginPath(); c.roundRect(0, 0, L, A, 130); c.fillStyle = k.chao; c.fill(); c.clip();
  const perto = (x, y, r) => x + r > x0 && x - r < x1 && y + r > y0 && y - r < y1;
  for (let i = 0; i < 90; i++) { const x = s() * L, y = s() * A, r = 60 + s() * 150, v = Math.floor(s() * 999); if (!perto(x, y, r)) continue; c.save(); c.translate(x, y); mancha(c, r, v, 11, .4); c.fillStyle = k.mancha; c.fill(); c.restore(); }
  if (pista.id === 'cidade') { c.strokeStyle = '#2b3160'; c.lineWidth = 3; c.beginPath(); for (let x = 0; x < L; x += 88) { c.moveTo(x, 0); c.lineTo(x, A); } for (let y = 0; y < A; y += 88) { c.moveTo(0, y); c.lineTo(L, y); } c.stroke(); }
  else if (pista.id === 'praia' || pista.id === 'deserto') { c.strokeStyle = k.borda; c.globalAlpha = .55; c.lineWidth = 5; c.lineCap = 'round'; for (let i = 0; i < 130; i++) { const x = s() * L, y = s() * A, l = 24 + s() * 40; if (perto(x, y, 90)) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 15, x + l, y); c.quadraticCurveTo(x + l * 1.5, y + 15, x + l * 2, y); c.stroke(); } } c.globalAlpha = 1; }
  c.strokeStyle = k.borda; c.lineWidth = 34; c.beginPath(); c.roundRect(0, 0, L, A, 130); c.stroke();
  // pista: sombra, zebra nas curvas, asfalto, bordas e faixa
  c.lineJoin = c.lineCap = 'round';
  c.save(); c.translate(6, 9); c.strokeStyle = '#0002'; c.lineWidth = LARGURA + 24; c.stroke(via); c.restore();
  c.strokeStyle = k.borda; c.lineWidth = LARGURA + 16; c.stroke(via);
  const E2 = pista.eixo, N = pista.N; c.lineCap = 'butt'; c.lineWidth = 15;
  for (let i = 0; i < N; i++) {
    let v = 0; for (let j = -3; j < 5; j++) v = Math.max(v, Math.abs(E2[(i + j + N) % N].k)); if (v < .0026) continue;
    const a = E2[i], b = E2[(i + 1) % N], m = E2[(i + 2) % N]; if (!perto(a.x, a.y, 160)) continue;
    for (const l of [-1, 1]) { const w = l * (LARGURA / 2 + 5); c.strokeStyle = k.zebra[i % 2]; c.beginPath(); c.moveTo(a.x - a.ty * w, a.y + a.tx * w); c.lineTo((b.x - b.ty * w), (b.y + b.tx * w)); c.lineTo(b.x - b.ty * w + (m.x - b.x) * .06, b.y + b.tx * w + (m.y - b.y) * .06); c.stroke(); }
  }
  c.lineCap = 'round'; c.strokeStyle = k.pista; c.lineWidth = LARGURA; c.stroke(via);
  c.strokeStyle = '#ffffff0b'; c.lineWidth = LARGURA * .55; c.stroke(via);
  c.lineCap = 'butt'; c.setLineDash([34, 44]); c.strokeStyle = k.faixa; c.globalAlpha = .55; c.lineWidth = 5; c.stroke(via); c.setLineDash([]); c.globalAlpha = 1;
  // largada
  { const q = E2[0]; c.save(); c.translate(q.x, q.y); c.rotate(Math.atan2(q.ty, q.tx)); const z = LARGURA / 8; for (let i = 0; i < 3; i++) for (let j = 0; j < 8; j++) { c.fillStyle = (i + j) % 2 ? '#fff' : '#17132b'; c.fillRect(i * z - z * 1.5, j * z - LARGURA / 2, z + .5, z + .5); } c.restore(); }
  // setas nas retas
  c.fillStyle = k.faixa; c.globalAlpha = .3; for (let i = 40; i < N; i += 58) { const q = E2[i]; if (!perto(q.x, q.y, 60)) continue; c.save(); c.translate(q.x, q.y); c.rotate(Math.atan2(q.ty, q.tx)); for (const y of [-44, 44]) { c.beginPath(); c.moveTo(22, y); c.lineTo(-8, y - 17); c.lineTo(0, y); c.lineTo(-8, y + 17); c.fill(); } c.restore(); } c.globalAlpha = 1;
  // sombras e o que é rente ao chão
  for (const o of pista.objetos) if (perto(o.x, o.y, o.r * 2)) {
    if (!o.solido) rasteiro(c, o, pista.id);
    else { c.fillStyle = pista.id === 'cidade' ? '#0a0d2466' : pista.id === 'neve' ? '#33527a2e' : '#5a2f1a30'; c.beginPath(); c.ellipse(o.x + o.r * .28, o.y + o.r * .34, o.r * 1.02, o.r * .95, 0, 0, PI2); c.fill(); }
  }
  for (const o of pista.objetos) if (o.tipo === 'poste' && perto(o.x, o.y, 230)) { const g = c.createRadialGradient(o.x, o.y, 6, o.x, o.y, 220); g.addColorStop(0, '#ffcf7a70'); g.addColorStop(1, '#ffcf7a00'); c.fillStyle = g; c.beginPath(); c.arc(o.x, o.y, 220, 0, PI2); c.fill(); }
  c.restore();
}

export class Chao {
  constructor(pista, escala) {
    Object.assign(this, { pista, e: escala, via: caminho(pista), T: 512, lajes: new Map() });
    this.m = 480; this.nx = Math.ceil((MUNDO.L + 2 * this.m) / this.T); this.ny = Math.ceil((MUNDO.A + 2 * this.m) / this.T);
  }
  laje(i, j) {
    const k = i + j * 100; let t = this.lajes.get(k); if (t) return t;
    const { T, e, m } = this, x = i * T - m, y = j * T - m;
    t = document.createElement('canvas'); t.width = t.height = Math.ceil((T + 4) * e);
    const c = t.getContext('2d', { alpha: false }); c.setTransform(e, 0, 0, e, (2 - x) * e, (2 - y) * e);
    pintar(c, this.pista, this.via, x - 2, y - 2, x + T + 2, y + T + 2);
    this.lajes.set(k, t); if (this.lajes.size > 60) this.lajes.delete(this.lajes.keys().next().value); return t;
  }
  desenhar(c, x, y, raio) {
    const { T, m, nx, ny } = this, w = (T + 4), g = v => Math.floor((v + m) / T);
    let novas = 0;
    for (let j = Math.max(0, g(y - raio)); j <= Math.min(ny - 1, g(y + raio)); j++) for (let i = Math.max(0, g(x - raio)); i <= Math.min(nx - 1, g(x + raio)); i++) c.drawImage(this.laje(i, j), i * T - m - 2, j * T - m - 2, w, w);
    // adianta uma laje da vizinhança por quadro, para não engasgar durante a corrida
    for (let j = Math.max(0, g(y - raio - T)); j <= Math.min(ny - 1, g(y + raio + T)) && !novas; j++) for (let i = Math.max(0, g(x - raio - T)); i <= Math.min(nx - 1, g(x + raio + T)); i++) if (!this.lajes.has(i + j * 100)) { this.laje(i, j); novas = 1; break; }
  }
}

// ---- objetos altos: cada camada se afasta do centro da tela conforme a altura
const FOLHAS = ['#2e8b57', '#3aa566', '#46b872'], PINHO = ['#2c6e63', '#37867a', '#43998c'];
export function alto(c, o, cam) {
  const { x, y, r, a, v, tipo } = o, dx = x - cam.x, dy = y - cam.y, em = h => [x + dx * h, y + dy * h];
  if (tipo === 'predio' || tipo === 'casa') {
    const casa = tipo === 'casa', h = casa ? .1 : .16 + (v % 7) * .028, l = r * .8, q = Math.round(a / (Math.PI / 2)) * Math.PI / 2, cs = Math.cos(q), sn = Math.sin(q), k = PAREDES[v % PAREDES.length], w = l * (.75 + (v % 4) * .083);
    const pe = [[-l, -w], [l, -w], [l, w], [-l, w]].map(([u, t]) => [x + u * cs - t * sn, y + u * sn + t * cs]), topo = pe.map(([u, t]) => [u + (u - cam.x) * h, t + (t - cam.y) * h]);
    for (let i = 0; i < 4; i++) {
      const p = pe[i], n = pe[(i + 1) % 4], P = topo[i], M = topo[(i + 1) % 4];
      if ((n[1] - p[1]) * (cam.x - p[0]) - (n[0] - p[0]) * (cam.y - p[1]) <= 0) continue;    // só as faces viradas para a câmera
      c.fillStyle = k; c.beginPath(); c.moveTo(...p); c.lineTo(...n); c.lineTo(...M); c.lineTo(...P); c.fill();
      c.fillStyle = i % 2 ? '#0003' : '#0000001a'; c.fill();
      if (!casa) { c.strokeStyle = '#ffd98a'; c.lineWidth = 5; c.setLineDash([9, 13]); for (const f of [.3, .55, .8]) { const m1 = (u, t, z) => u + (t - u) * z; c.beginPath(); c.moveTo(m1(p[0], P[0], f), m1(p[1], P[1], f)); c.lineTo(m1(n[0], M[0], f), m1(n[1], M[1], f)); c.stroke(); } c.setLineDash([]); }
    }
    const [tx, ty] = em(h), t = figura(`${tipo}${v % 20}.${r}`, l * 1.05, g => {
      g.fillStyle = casa ? ['#c4554d', '#b8684a', '#a34a6a', '#c9803f'][v % 4] : ['#474f8f', '#3f4a86', '#544a8c', '#3d5a88'][v % 4]; g.fillRect(-l, -w, l * 2, w * 2);
      if (casa) { g.fillStyle = '#0003'; g.fillRect(-l, 0, l * 2, w); g.strokeStyle = '#ffffff40'; g.lineWidth = 4; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke(); g.fillStyle = '#7a3a3a'; g.fillRect(l * .4, -w * .6, 14, 14); return; }
      g.strokeStyle = '#6f78c4'; g.lineWidth = 7; g.strokeRect(-l + 4, -w + 4, l * 2 - 8, w * 2 - 8);
      if (v % 5 === 0 && r > 130) { disco(g, 0, 0, w * .6, '#5a63ad'); g.strokeStyle = '#ffd23f'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, w * .5, 0, PI2); g.stroke(); g.fillStyle = '#ffd23f'; g.font = `700 ${w * .7}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', 0, 4); }
      else { for (let i = 0; i < 3; i++) { g.fillStyle = '#0003'; g.fillRect(-l * .6 + i * l * .45 + 4, -w * .5 + 5, 24, 24); g.fillStyle = '#8b93d6'; g.fillRect(-l * .6 + i * l * .45, -w * .5, 24, 24); disco(g, -l * .6 + i * l * .45 + 12, -w * .5 + 12, 8, '#474f8f'); } if (v % 2) { g.fillStyle = '#35c2d6'; g.fillRect(-l * .55, w * .15, l * 1.1, w * .45); g.fillStyle = '#7fe3ef'; g.fillRect(-l * .5, w * .2, l * .5, 6); } }
    });
    return por(c, t, tx, ty, q);
  }
  if (tipo === 'arvore') for (let i = 0; i < 3; i++) por(c, figura('arv' + i + v % 3, r, g => { mancha(g, r * (1 - i * .24), v % 3 * 9 + i, 11, .2); g.fillStyle = ['#1f5f55', '#2a7a63', '#38966f'][i]; g.fill(); }), ...em(.03 + i * .035), a);
  else if (tipo === 'pinheiro') for (let i = 0; i < 4; i++) por(c, figura('pin' + i + '.' + r, r, g => {
    const R = r * (1 - i * .22), e = (k, cor) => { poli(g, 18, j => { const q = j / 18 * PI2, z = j % 2 ? R * .72 * k : R * k; return [Math.cos(q) * z, Math.sin(q) * z]; }); g.fillStyle = cor; g.fill(); };
    e(1, PINHO[Math.min(i, 2)]); e(.72, '#f7fbff'); if (i < 3) e(.52, PINHO[Math.min(i, 2)]);
  }), ...em(.02 + i * .05), a + i * .3);
  else if (tipo === 'palmeira') {
    const [tx, ty] = em(.17); c.strokeStyle = '#8a5a3a'; c.lineCap = 'round'; c.lineWidth = 13; c.beginPath(); c.moveTo(x, y); c.lineTo(tx, ty); c.stroke();
    por(c, figura('pal', r, g => { for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * PI2 / 8); g.fillStyle = i % 2 ? '#2f9e58' : '#23854a'; g.beginPath(); g.moveTo(0, -4); g.quadraticCurveTo(r * .5, -r * .3, r * .98, r * .06); g.quadraticCurveTo(r * .5, r * .12, 0, 7); g.fill(); g.strokeStyle = '#7ad08a'; g.lineWidth = 2; g.beginPath(); g.moveTo(4, 0); g.quadraticCurveTo(r * .5, -r * .1, r * .85, r * .04); g.stroke(); g.restore(); } disco(g, 5, 5, 7, '#7a4a2a'); disco(g, -6, 2, 7, '#8a5a3a'); }), tx, ty, a);
  } else if (tipo === 'guardasol') por(c, figura('gs' + v % 4, r, g => { const k = ['#ff5a4a', '#2478e6', '#ff9d1f', '#1fb49a'][v % 4]; for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fffaf0' : k; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(i * PI2 / 8) * r, Math.sin(i * PI2 / 8) * r); g.lineTo(Math.cos((i + 1) * PI2 / 8) * r, Math.sin((i + 1) * PI2 / 8) * r); g.fill(); g.fillStyle = '#0000000d'; if (i > 1 && i < 5) g.fill(); } disco(g, 0, 0, 5, '#17132b'); }), ...em(.09), a);
  else if (tipo === 'barraca' || tipo === 'tenda' || tipo === 'cabana') {
    const l = r * .78, h = tipo === 'cabana' ? .12 : .14, cs = Math.cos(a), sn = Math.sin(a), pe = [[-l, -l], [l, -l], [l, l], [-l, l]].map(([u, t]) => [x + u * cs - t * sn, y + u * sn + t * cs]), z = tipo === 'tenda' ? 0 : .55;
    const cum = [[-z, 0], [z, 0]].map(([u]) => { const X = x + u * l * cs, Y = y + u * l * sn; return [X + (X - cam.x) * h, Y + (Y - cam.y) * h]; });
    const k = tipo === 'barraca' ? ['#ff5a4a', '#fffaf0', '#ff5a4a', '#fffaf0'] : tipo === 'tenda' ? ['#c4452e', '#e8b04a', '#a83a2a', '#d99a35'] : ['#ffffff', '#d3e2ef', '#e6f0f8', '#c6d8e8'];
    [[0, 1, cum[1], cum[0]], [1, 2, cum[1]], [2, 3, cum[0], cum[1]], [3, 0, cum[0]]].forEach(([i, j, ...t], n) => { c.fillStyle = k[n]; c.beginPath(); c.moveTo(...pe[i]); c.lineTo(...pe[j]); t.forEach(p => c.lineTo(...p)); c.fill(); });
    if (tipo === 'cabana') { const X = x + l * .4 * cs - l * .4 * -sn, Y = y + l * .4 * sn + l * .4 * -cs, p = [X + (X - cam.x) * .14, Y + (Y - cam.y) * .14]; c.save(); c.translate(...p); c.rotate(a); c.fillStyle = '#8a4a3a'; c.fillRect(-10, -10, 20, 20); c.fillStyle = '#2b1d24'; c.fillRect(-5, -5, 10, 10); c.restore(); }
  } else if (tipo === 'rocha' || tipo === 'pedra') { const neve = r === 44; for (let i = 0; i < 3; i++) por(c, figura(`roc${i}.${r}.${v % 5}`, r, g => { mancha(g, r * (1 - i * .27), v % 5 * 7 + i * (r > 60 ? 0 : 3), 8, .3); g.fillStyle = (neve ? ['#7d8ca3', '#9aa9bf', '#ffffff'] : ['#a34a2c', '#c4623a', '#dd8450'])[i]; g.fill(); }), ...em(.015 + i * (r > 60 ? .055 : .03)), a); }
  else if (tipo === 'cacto') {
    const ax = Math.cos(a) * r * .72, ay = Math.sin(a) * r * .72; c.lineCap = 'round';
    for (const [w, k, d] of [[1, '#23573a', 0], [.72, '#3f9562', -2]]) {
      c.strokeStyle = k; c.lineWidth = 13 * w; for (const l of [-1, 1]) { const X = x + ax * l, Y = y + ay * l, h = l > 0 ? .1 : .075; c.beginPath(); c.moveTo(x + dx * .035, y + dy * .035); c.lineTo(X + (X - cam.x) * .035, Y + (Y - cam.y) * .035); c.lineTo(X + (X - cam.x) * h, Y + (Y - cam.y) * h); c.stroke(); }
      c.lineWidth = r * .8 * w; c.beginPath(); c.moveTo(x, y); c.lineTo(...em(.14)); c.stroke();
    }
    const [X, Y] = em(.14); disco(c, X, Y, r * .3, '#58b57c'); disco(c, X + 4, Y - 3, 5, '#ff6fb5');
  }
  else if (tipo === 'poste') { const [X, Y] = em(.16); c.strokeStyle = '#171a35'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); disco(c, X, Y, 12, '#171a35'); disco(c, X, Y, 8, '#ffe6a8'); }
  else if (tipo === 'boneco') for (const [i, R, k] of [[0, 1, '#d6e4f0'], [1, .72, '#eef5fb'], [2, .48, '#ffffff'], [3, .4, '#17132b'], [4, .26, '#e8402f']]) { const [X, Y] = em(.01 + i * .032); disco(c, X, Y, r * R, k); }
  else if (tipo === 'castelo') por(c, figura('cas', r, g => { g.fillStyle = '#d9a45c'; g.fillRect(-r * .7, -r * .7, r * 1.4, r * 1.4); g.fillStyle = '#e8b872'; g.fillRect(-r * .45, -r * .45, r * .9, r * .9); for (const X of [-1, 1]) for (const Y of [-1, 1]) { disco(g, X * r * .64, Y * r * .64, r * .3, '#f3c986'); disco(g, X * r * .64, Y * r * .64, r * .16, '#d9a45c'); } g.fillStyle = '#ff5a4a'; g.beginPath(); g.moveTo(0, -r * .3); g.lineTo(r * .42, -r * .12); g.lineTo(0, r * .06); g.fill(); }), ...em(.03), a);
  else if (tipo === 'parado') return 'carro';
}
