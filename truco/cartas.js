// O baralho: desenha as 40 cartas e o verso numa imagem só, com índice grande para ler de longe na mesa.
import * as T from './three.js';
import { VALORES } from './regras.js';
export const LARG = .092, ALT = .132;
const W = 200, H = 286, COL = 9, LIN = 5, VERM = '#d2202f', PRETO = '#1b1820';
const naipes = [                                                                 // ouros, espadas, copas, paus; em quadrado de -1 a 1
  c => { c.moveTo(0, -1); c.quadraticCurveTo(.3, -.4, .74, 0); c.quadraticCurveTo(.3, .4, 0, 1); c.quadraticCurveTo(-.3, .4, -.74, 0); c.quadraticCurveTo(-.3, -.4, 0, -1); },
  c => { c.moveTo(0, -1); c.bezierCurveTo(.25, -.55, .92, -.25, .88, .25); c.bezierCurveTo(.85, .72, .28, .72, .1, .36); c.quadraticCurveTo(.12, .8, .36, .98); c.lineTo(-.36, .98); c.quadraticCurveTo(-.12, .8, -.1, .36); c.bezierCurveTo(-.28, .72, -.85, .72, -.88, .25); c.bezierCurveTo(-.92, -.25, -.25, -.55, 0, -1); },
  c => { c.moveTo(0, .95); c.bezierCurveTo(-.3, .5, -.95, .15, -.92, -.38); c.bezierCurveTo(-.88, -.98, -.2, -1.02, 0, -.45); c.bezierCurveTo(.2, -1.02, .88, -.98, .92, -.38); c.bezierCurveTo(.95, .15, .3, .5, 0, .95); },
  c => { for (const [x, y] of [[0, -.5], [-.48, .16], [.48, .16]]) { c.moveTo(x + .43, y); c.arc(x, y, .43, 0, 7); } c.moveTo(.12, 0); c.quadraticCurveTo(.12, .75, .36, .98); c.lineTo(-.36, .98); c.quadraticCurveTo(-.12, .75, -.12, 0); c.closePath(); },
];
export function naipe(c, n, x, y, r) { c.save(); c.translate(x, y); c.scale(r, r); c.beginPath(); naipes[n](c); c.restore(); c.fillStyle = n & 1 ? PRETO : VERM; c.fill(); }
const RED = 20;
function papel(c, cor = '#fffaf0') { c.fillStyle = cor; c.beginPath(); c.roundRect(0, 0, W, H, RED); c.fill(); }
function figura(c, v, n) {                                                       // J, Q e K: um busto simples, espelhado
  const cor = n & 1 ? '#27406f' : '#c42a35', ouro = '#e9b23c';
  c.save(); c.beginPath(); c.roundRect(54, 40, W - 74, H - 80, 8); c.fillStyle = '#fdeecb'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = cor; c.stroke(); c.clip();
  for (let k = 0; k < 2; k++) {
    c.save(); c.translate(117, H / 2); if (k) c.rotate(Math.PI);
    c.fillStyle = cor; c.beginPath(); c.moveTo(-70, 4); c.lineTo(-58, -34); c.quadraticCurveTo(0, -52, 58, -34); c.lineTo(70, 4); c.fill(); c.fillStyle = ouro; for (let i = -3; i < 4; i++) { c.beginPath(); c.arc(i * 17, -9, 5, 0, 7); c.fill(); } c.beginPath(); c.moveTo(-15, -42); c.lineTo(0, -16); c.lineTo(15, -42); c.fill();
    c.fillStyle = v === 'Q' ? '#7c3b1c' : '#3a2418'; c.beginPath(); c.ellipse(0, -68, v === 'Q' ? 29 : 23, v === 'Q' ? 31 : 24, 0, 0, 7); c.fill(); c.fillStyle = '#f0c39a'; c.beginPath(); c.ellipse(0, -65, 16, 20, 0, 0, 7); c.fill();
    c.fillStyle = PRETO; for (const x of [-6, 6]) { c.beginPath(); c.arc(x, -68, 2.3, 0, 7); c.fill(); } if (v === 'K') { c.fillStyle = '#3a2418'; c.beginPath(); c.ellipse(0, -51, 14, 10, 0, 0, Math.PI); c.fill(); } c.strokeStyle = '#a63a35'; c.lineWidth = 2.4; c.beginPath(); c.arc(0, -60, 5, .3, 2.8); c.stroke();
    c.fillStyle = v === 'J' ? cor : ouro; c.beginPath(); if (v === 'J') { c.moveTo(-25, -78); c.quadraticCurveTo(0, -104, 27, -80); c.lineTo(22, -74); c.lineTo(-22, -74); } else { c.moveTo(-22, -78); c.lineTo(-25, -98); c.lineTo(-11, -88); c.lineTo(0, -102); c.lineTo(11, -88); c.lineTo(25, -98); c.lineTo(22, -78); } c.fill(); c.restore();
  }
  c.restore();
}
export function desenhar(c, carta) {
  const v = VALORES[carta >> 2], n = carta & 3; papel(c); c.strokeStyle = '#00000022'; c.lineWidth = 2; c.beginPath(); c.roundRect(1, 1, W - 2, H - 2, RED - 1); c.stroke();
  if ('JQK'.includes(v)) figura(c, v, n);
  else if (v === 'A') naipe(c, n, 114, H / 2 + 4, 62);
  else { const l = { 2: [[0, -1], [0, 1]], 3: [[0, -1], [0, 0], [0, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]], 7: [[-1, -1], [1, -1], [-1, 0], [1, 0], [0, -.5], [-1, 1], [1, 1]] }[v]; for (const [x, y] of l) naipe(c, n, 120 + x * 38, H / 2 + y * 84, l.length < 4 ? 30 : 22); }
  for (const k of [0, 1]) { c.save(); if (k) { c.translate(W, H); c.rotate(Math.PI); } c.fillStyle = n & 1 ? PRETO : VERM; c.font = '700 66px "Barlow Semi Condensed", Arial, sans-serif'; c.textAlign = 'center'; c.fillText(v, 31, 62); naipe(c, n, 31, 90, 18); c.restore(); }
}
function verso(c) {
  papel(c, '#fff6e2'); c.save(); c.beginPath(); c.roundRect(12, 12, W - 24, H - 24, 12); c.fillStyle = '#b3202c'; c.fill(); c.clip(); c.strokeStyle = '#f0b63a'; c.lineWidth = 2.5; for (let i = -H; i < W + H; i += 24) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + H, H); c.moveTo(i, 0); c.lineTo(i - H, H); c.stroke(); } c.restore();
  c.fillStyle = '#b3202c'; c.strokeStyle = '#fff6e2'; c.lineWidth = 6; c.beginPath(); c.ellipse(W / 2, H / 2, 46, 46, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#f0b63a'; c.font = '44px Shrikhand, Georgia, serif'; c.textAlign = 'center'; c.fillText('T', W / 2, H / 2 + 16);
}
let mapa, frente, tras; const geos = new Map();
// Um quadradinho da imagem por carta; a de número 40 é o verso.
function geo(i) {
  if (geos.has(i)) return geos.get(i);
  const s = new T.Shape(), w = LARG / 2, h = ALT / 2, r = .0088; s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.absarc(w - r, -h + r, r, -Math.PI / 2, 0); s.lineTo(w, h - r); s.absarc(w - r, h - r, r, 0, Math.PI / 2); s.lineTo(-w + r, h); s.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI); s.lineTo(-w, -h + r); s.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5);
  const g = new T.ShapeGeometry(s, 5), p = g.attributes.position, uv = g.attributes.uv, x0 = i % COL, y0 = Math.floor(i / COL);
  for (let k = 0; k < p.count; k++) uv.setXY(k, (x0 + p.getX(k) / LARG + .5) / COL, 1 - (y0 + .5 - p.getY(k) / ALT) / LIN); geos.set(i, g); return g;
}
export function prepararCartas(aniso = 8) {
  const e = document.createElement('canvas'); e.width = W * COL; e.height = H * LIN; const c = e.getContext('2d');
  for (let i = 0; i <= 40; i++) { c.save(); c.translate(i % COL * W, Math.floor(i / COL) * H); i < 40 ? desenhar(c, i) : verso(c); c.restore(); }
  mapa = new T.CanvasTexture(e); mapa.colorSpace = T.SRGBColorSpace; mapa.anisotropy = aniso;
  frente = new T.MeshStandardMaterial({ map: mapa, roughness: .5, envMapIntensity: .3, emissive: '#ffffff', emissiveMap: mapa, emissiveIntensity: .1 }); tras = frente;
}
// Carta com frente para +z e verso para -z. c null: só o verso, dos dois lados.
export function carta(c) {
  const g = new T.Group(), f = new T.Mesh(geo(c ?? 40), frente), v = new T.Mesh(geo(40), tras); v.rotation.y = Math.PI; f.position.z = .0006; v.position.z = -.0006; for (const m of [f, v]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; } g.add(f, v); g.frente = f; g.c = c ?? null; return g;
}
export const virarEm = (g, c) => { g.c = c; g.frente.geometry = geo(c ?? 40); };
export function miniatura(c, larg = 54) { const e = document.createElement('canvas'); e.width = W; e.height = H; e.style.width = larg + 'px'; desenhar(e.getContext('2d'), c); return e; }
