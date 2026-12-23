// Os carros vistos de cima, em duas camadas: a de cima desloca um pouco e dá volume.
export const TINTAS = ['#e8402f', '#2478e6', '#ffc61a', '#2fb457', '#ff7f1f', '#8d4bea', '#ff63ab', '#1fc4d4', '#f6f1e6', '#3a3d4a'];
export const NOMES_CORES = ['Vermelho', 'Azul', 'Amarelo', 'Verde', 'Laranja', 'Roxo', 'Rosa', 'Ciano', 'Branco', 'Grafite'];
export const MODELOS = ['Fusca', 'Kombi', 'Picape', 'Esportivo'];
const T = '#17132b', V = '#22314a';
const mexer = (cor, k) => { const n = parseInt(cor.slice(1), 16), f = v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
const cx = (c, x, y, l, a, r, cor) => { c.fillStyle = cor; c.beginPath(); c.roundRect(x, y, l, a, r); c.fill(); };

// Frente para a direita, em volta de (0,0), 58 de comprimento.
function base(c, m, cor) {
  const claro = mexer(cor, .28), escuro = mexer(cor, -.28);
  const [L, A] = [[52, 27], [58, 29], [58, 29], [58, 27]][m];
  for (const x of [-L * .3, L * .28]) for (const y of [-1, 1]) cx(c, x - 6, y * (A / 2 + .5) - 3, 12, 6, 2, T);
  c.lineWidth = 2; c.strokeStyle = T;
  const corpo = r => { c.beginPath(); c.roundRect(-L / 2, -A / 2, L, A, r); c.fillStyle = cor; c.fill(); c.stroke(); };
  if (m === 0) {
    corpo([11, 14, 14, 11]);
    c.strokeStyle = escuro; c.lineWidth = 1.5; c.beginPath(); c.moveTo(13, -8); c.quadraticCurveTo(23, 0, 13, 8); c.moveTo(-23, -5); c.lineTo(-17, -5); c.moveTo(-23, 0); c.lineTo(-17, 0); c.moveTo(-23, 5); c.lineTo(-17, 5); c.stroke();
  } else if (m === 1) { corpo([5, 8, 8, 5]); cx(c, 21, -A / 2 + 2, 6, A - 4, 3, '#fff6e6'); }
  else if (m === 2) {
    corpo([3, 7, 7, 3]); cx(c, -26, -11, 26, 22, 2, escuro); cx(c, -24, -9, 22, 18, 1, mexer(cor, -.5));
    for (const [x, y, k] of [[-18, -3, '#c98b4e'], [-10, 3, '#e0a563']]) cx(c, x - 5, y - 5, 9, 9, 1, k);
  } else {
    c.beginPath(); c.moveTo(-29, -13); c.lineTo(10, -13.5); c.quadraticCurveTo(28, -11, 30, 0); c.quadraticCurveTo(28, 11, 10, 13.5); c.lineTo(-29, 13); c.closePath(); c.fillStyle = cor; c.fill(); c.stroke();
    cx(c, -29, -3.4, 57, 2.6, 0, '#fff6e6'); cx(c, -29, .8, 57, 2.6, 0, '#fff6e6'); cx(c, -33, -14, 7, 28, 2, T); cx(c, -32, -13, 4, 26, 1, escuro);
  }
  cx(c, L / 2 - 5, -A / 2 + 2.5, 4, 5, 2, '#fff7c9'); cx(c, L / 2 - 5, A / 2 - 7.5, 4, 5, 2, '#fff7c9');
  cx(c, -L / 2 + 1, -A / 2 + 2.5, 3, 5, 1, '#ff3b30'); cx(c, -L / 2 + 1, A / 2 - 7.5, 3, 5, 1, '#ff3b30');
  c.fillStyle = claro; c.globalAlpha = .7; c.fillRect(-L / 2 + 9, -A / 2 + 2, L - 20, 1.8); c.globalAlpha = 1;
}
function teto(c, m, cor) {
  const claro = mexer(cor, .22), q = [[-15, 24, 21], [-25, 45, 25], [1, 18, 24], [-15, 26, 20]][m], [x, l, a] = q;
  c.lineWidth = 1.6; c.strokeStyle = T;
  c.beginPath(); c.roundRect(x, -a / 2, l, a, m === 1 ? 5 : 7); c.fillStyle = V; c.fill(); c.stroke();
  cx(c, x + l - 5, -a / 2 + 2, 3.2, a - 4, 2, '#8fd3ea');
  const [i, f] = [[4, 7], [3, 7], [2, 7], [6, 9]][m];
  cx(c, x + i, -a / 2 + 2.4, l - i - f, a - 4.8, m === 1 ? 3 : 5, claro);
  if (m === 1) { for (const y of [-5, 0, 5]) cx(c, x + 8, y - 1, 22, 2, 1, mexer(cor, -.2)); }
  if (m === 0) cx(c, x + i + 3, -2.5, 6, 5, 1, V);
}
const feitos = new Map(), E = 3;
export function carro(m, cor) {
  const k = m * 10 + cor; let r = feitos.get(k); if (r) return r;
  r = [base, teto].map(f => { const t = document.createElement('canvas'); t.width = 72 * E; t.height = 40 * E; const c = t.getContext('2d'); c.scale(E, E); c.translate(36, 20); f(c, m, TINTAS[cor]); return t; });
  feitos.set(k, r); return r;
}
export function retrato(m, cor, escala = 2) {
  const t = document.createElement('canvas'); t.width = 72 * escala; t.height = 40 * escala; t.className = 'carro'; t.setAttribute('aria-hidden', 'true');
  const c = t.getContext('2d'); for (const i of carro(m, cor)) c.drawImage(i, 0, 0, t.width, t.height); return t;
}
