// Monta o cenário em 3D a partir da pista: chão, asfalto, objetos e horizonte. x e y da pista viram x e z; a altura é y.
import * as T from './three.js';
import { ceu, CHAO } from './materiais.js';
import { MUNDO, LARGURA, RAMPA, BOOST, sorteador } from './pistas.js';
import { Modelo, PI2, caixa, tubo, cone, bola, perfil, fosco, aceso } from './formas.js';

// beira: faixas ao lado da pista, da mais larga à mais estreita · longe: as duas cores do horizonte · flocos: [cor, queda, tamanho]
export const CORES = {
  cidade: { fora: '#14207c', raso: '#3a49c4', chao: '#4b4f96', mancha: '#565ba8', borda: '#8f9bff', lado: '#2a2f74', pista: '#4c5078', trilho: '#555a86', faixa: '#ffd23f', zebra: ['#ff3f6c', '#ffffff'], beira: ['#3a3f86', '#6d74c8', '#8088dc'], risco: '#1c1e3c', ceu: ['#0b1048', '#c65aa8'], meio: '#4a35a0', sol: ['#b9c0ff', 1.9], brilhoSol: '#e6e0ff', ar: ['#c9ccff', '#8a5fc0', 2.4], longe: ['#2d2f86', '#40389a'], nuvem: '#6a56b8', noite: true, capim: ['#2f8f7c', '#3aa58a', '#7fe0b8'], mato: .75 },
  praia: { fora: '#0a9fd0', raso: '#4fe0dc', chao: '#ffe3ae', mancha: '#ffd592', borda: '#fff4d0', lado: '#d9a45c', pista: '#596286', trilho: '#636d92', faixa: '#fff6e6', zebra: ['#ff3f35', '#ffffff'], beira: ['#e9c377', '#58bf4e', '#74d85a'], risco: '#2c3150', ceu: ['#0f74ea', '#bdf0ff'], meio: '#5cc0ff', sol: ['#ffe6ae', 3.5], brilhoSol: '#fff0c4', ar: ['#c4e4ff', '#ffc48a', 1.85], longe: ['#2fae5e', '#58c46a'], nuvem: '#ffffff', capim: ['#37a045', '#4fc255', '#b6ee6a'], mato: .95 },
  neve: { fora: '#2f8fd0', raso: '#8fdcf6', chao: '#eef6ff', mancha: '#d6e8fb', borda: '#ffffff', lado: '#8fb8dc', pista: '#66779c', trilho: '#7183a9', faixa: '#ffffff', zebra: ['#ff3b3b', '#ffffff'], beira: ['#c2dcf6', '#ffffff', '#e3f1ff'], risco: '#3a4666', ceu: ['#2b78e0', '#ffe3d0'], meio: '#8cc8ff', sol: ['#ffe2bd', 2.7], brilhoSol: '#fff0d8', ar: ['#d2e6ff', '#9db4e0', 1.75], longe: ['#6f97cc', '#8db4e2'], nuvem: '#ffffff', flocos: ['#ffffff', 1, 9] },
  deserto: { fora: '#a8402a', chao: '#f5a35a', mancha: '#ec9148', borda: '#ffc987', lado: '#b0522c', pista: '#74506a', trilho: '#7f5a75', faixa: '#ffe2a8', zebra: ['#2b1d34', '#ffc61a'], beira: ['#e08440', '#d9b04a', '#c8a23c'], risco: '#3b2535', ceu: ['#1f86e0', '#ffcf8f'], meio: '#7fc8f0', sol: ['#ffe0a8', 3.3], brilhoSol: '#ffe6b0', ar: ['#ffe2cc', '#d0704a', 1.75], longe: ['#d0603c', '#b04a34'], nuvem: '#fff2de', flocos: ['#ffd9a0', .06, 4], capim: ['#a8842e', '#c29c3a', '#f2d873'], mato: .5 },
};
const ANUNCIOS = [['HANGOVER', 'GAMES', '#5b2bb0', '#c3e339'], ['CERVEJA', 'GELADA', '#ffc61a', '#17132b'], ['ÁGUA?', 'NUNCA VI', '#1fa8ff', '#ffffff'], ['SEGURA A', 'SAIDEIRA', '#ff3f35', '#fff6e6']];
let placas = null;
// os quatro anúncios dividem uma textura só
export function anuncios() {
  if (placas) return placas; const cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = 512; cv.height = 1024;
  const pinta = () => ANUNCIOS.forEach(([a, b, f, t], i) => { c.fillStyle = f; c.fillRect(0, i * 256, 512, 256); c.strokeStyle = t; c.lineWidth = 10; c.strokeRect(14, i * 256 + 14, 484, 228); c.fillStyle = t; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '72px Bungee, Impact, sans-serif'; c.fillText(a, 256, i * 256 + 88, 440); c.fillText(b, 256, i * 256 + 176, 440); }); pinta();
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; document.fonts?.load('72px Bungee').then(() => { pinta(); t.needsUpdate = true; }).catch(() => {});
  const geos = ANUNCIOS.map((_, i) => { const g = new T.PlaneGeometry(116, 58), u = g.attributes.uv; for (let j = 0; j < u.count; j++) u.setY(j, 1 - (i + 1 - u.getY(j)) / 4); return g.rotateY(Math.PI / 2); });
  return placas = { geos, mat: new T.MeshBasicMaterial({ map: t }) };
}
const PAREDES = ['#6d5ab0', '#4763b8', '#8f4a92', '#3a7f9e', '#a35a66'];
const plano = (x, z, y = 0) => [x, y, z];

// copa fofa: tufos de folha em volta de cada miolo [x, y, z, raio], escuros embaixo e claros em cima
function copa(o, miolos, [baixo, alto], v) {
  const y0 = Math.min(...miolos.map(m => m[1] - m[3])), y1 = Math.max(...miolos.map(m => m[1] + m[3])), a = new T.Color(baixo), b = new T.Color(alto);
  const tufo = (r, d, x, y, z) => { const de = o.c.length; o.por(bola(r, d), '#fff', [x, y, z], [v, y, 0]); for (let i = de; i < o.c.length; i += 3) { const f = Math.max(0, Math.min(1, (o.p[i + 1] - y0) / (y1 - y0))) ** 1.25; o.c[i] = a.r + (b.r - a.r) * f; o.c[i + 1] = a.g + (b.g - a.g) * f; o.c[i + 2] = a.b + (b.b - a.b) * f; } };
  for (const [x, y, z, r] of miolos) { tufo(r * .86, 1, x, y, z); const n = Math.round(4 + r * .24); for (let i = 0; i < n; i++) { const h = 1 - (i + .5) / n * 1.7, g = i * 2.4 + v, q = Math.sqrt(Math.max(0, 1 - h * h)); tufo(r * (.36 + (i * 7 + v) % 5 * .035), 1, x + Math.cos(g) * q * r * .78, y + h * r * .78, z + Math.sin(g) * q * r * .78); } }
}
// um andar de pinheiro: saia de pontas, mais clara na beirada
function saia(o, R, h, y, giro, cor, ponta, funda = .8) {
  const n = 18, q = i => { const a = i / n * PI2 + giro * .5, e = i % 2 ? funda : 1; return [Math.cos(a) * R * e, y - (i % 2 ? 0 : h * .1), Math.sin(a) * R * e]; }, topo = [0, y + h, 0], a = new T.Color(cor), b = new T.Color(ponta);
  for (let i = 0; i < n; i++) { o.p.push(...topo, ...q(i + 1), ...q(i), 0, y + h * .25, 0, ...q(i), ...q(i + 1)); for (const c of [a, b, b, a, a, a]) o.c.push(c.r, c.g, c.b); }
}

// ---- objetos. Cada um devolve { luz: modelo, brilho: modelo que não depende da luz }
const OBJETOS = {
  predio(o, r, v) {
    const l = r * 1.5, f = r * (1.15 + (v % 4) * .11), a = 130 + (v % 6) * 26, k = PAREDES[v % 5], b = new Modelo();
    o.por(caixa(l, a, f), k, [0, a / 2, 0]).por(caixa(l + 6, 7, f + 6), '#8b93d6', [0, a, 0]).por(caixa(l * .3, 20, f * .3), '#5a63ad', [l * .15, a + 10, 0]);
    for (let y = 26; y < a - 14; y += 26) { for (let x = -l / 2 + 15; x < l / 2 - 10; x += 26) if ((x * 7 + y * 3 + v) % 5 > 1) for (const s of [-1, 1]) b.por(caixa(12, 14, 1), '#ffd98a', [x, y, s * (f / 2 + .6)]); for (let z = -f / 2 + 15; z < f / 2 - 10; z += 26) if ((z * 5 + y + v) % 4 > 1) for (const s of [-1, 1]) b.por(caixa(1, 14, 12), '#ffd98a', [s * (l / 2 + .6), y, z]); }
    if (v % 3 === 0) b.por(caixa(l * .7, 16, 3), ['#ff6fb5', '#35c2d6', '#ffc61a'][v % 9 / 3 | 0], [0, a + 14, f / 2]);
    return b;
  },
  casa(o, r, v) {
    const l = r * 1.35, f = r * 1.15, a = 44, b = new Modelo(); o.por(caixa(l, a, f), ['#d8c6ef', '#c2cdf5', '#efc6d4'][v % 3], [0, a / 2, 0]).por(perfil([[-f / 2 - 7, 0], [f / 2 + 7, 0], [0, 32]], l + 12, .5), ['#c4554d', '#a34a6a', '#c9803f'][v % 3], [0, a, 0], [0, Math.PI / 2, 0]).por(caixa(10, 26, 10), '#7a3a3a', [l * .25, a + 22, f * .2]);
    for (const s of [-1, 1]) for (const x of [-l * .26, l * .26]) b.por(caixa(16, 16, 1), '#ffd98a', [x, 24, s * (f / 2 + .6)]); return b;
  },
  arvore(o, r, v) {
    o.por(tubo(4.5, 8.5, 40, 9), '#6b4a45', [0, 18, 0]); for (const g of [.6, 2.7, 4.8]) o.por(tubo(2, 3.4, 26, 6), '#6b4a45', [Math.cos(g) * 9, 38, Math.sin(g) * 9], [Math.sin(g) * .7, 0, -Math.cos(g) * .7]);
    copa(o, [[0, 58, 0, r * .74], [r * .34, 74, 6, r * .52], [-r * .34, 70, -8, r * .5], [2, 90, -4, r * .42]], [['#1f7a5e', '#43b183'], ['#2a8a5a', '#6cc47a'], ['#1c6e60', '#38a58c']][v % 3], v);
  },
  poste(o) { const b = new Modelo(); o.por(tubo(2.5, 4, 100, 6), '#20244a', [0, 50, 0]).por(caixa(26, 4, 5), '#20244a', [10, 100, 0]); return b.por(caixa(16, 4, 8), '#fff0c0', [18, 97, 0]); },
  barraca(o, r) { const l = r * .72; for (const x of [-1, 1]) for (const z of [-1, 1]) o.por(tubo(2.5, 2.5, 52, 5), '#8a5a3a', [x * l * .9, 26, z * l * .9]); o.por(caixa(l * 1.6, 24, l * 1.3), '#c98b4e', [0, 12, 0]).por(caixa(l * 1.7, 4, l * 1.4), '#fff6e6', [0, 26, 0]); for (let i = 0; i < 8; i++) { const w = l * 2 / 8; o.por(perfil([[-l, 0], [l, 0], [0, 40]], w, .2), i % 2 ? '#fffaf0' : '#ff5a4a', [-l + w * (i + .5), 50, 0], [0, Math.PI / 2, 0]); } },
  palmeira(o, r, v) {
    let x = 0; for (let i = 0; i < 12; i++) { o.por(tubo(4.6 - i * .16, 6.4 - i * .2, 10.6, 9), i % 2 ? '#a87850' : '#8a5e3e', [x, 5 + i * 9.2, 0], [0, 0, -.026 * i]); x += i * .3; }
    for (let i = 0; i < 3; i++) o.por(bola(5, 1), '#7a4a2e', [x + Math.cos(i * 2.1) * 6, 106, Math.sin(i * 2.1) * 6]);
    // cada folha é uma nervura em arco com franjas dos dois lados
    for (let i = 0; i < 11; i++) {
      const a = i * PI2 / 11 + v, c = Math.cos(a), z = Math.sin(a), alto = i % 2 ? 26 : 15, L = r * (i % 2 ? 1.05 : 1.2), n = 9, em = u => [x + c * L * u, 111 + alto * Math.sin(u * 2.1) - 46 * u * u, z * L * u], C = [new T.Color(i % 2 ? '#1f8a4a' : '#279a50'), new T.Color('#86d64e')];
      for (let j = 0; j < n; j++) { const p = em(j / n), q = em((j + 1) / n), l = 17 * Math.sin((j + 1.4) / (n + 1.6) * Math.PI) + 3, k = '#' + C[0].clone().lerp(C[1], j / n).getHexString(); for (const s of [-1, 1]) { const f = [(p[0] + q[0]) / 2 + c * 9 - z * s * l, (p[1] + q[1]) / 2 - l * .42, (p[2] + q[2]) / 2 + z * 9 + c * s * l]; o.tri(k, ...(s > 0 ? [p, f, q] : [p, q, f])).tri(k, ...(s > 0 ? [p, q, f] : [p, f, q])); } }
    }
  },
  guardasol(o, r, v) { const k = ['#ff5a4a', '#2478e6', '#ff9d1f', '#1fb49a'][v % 4]; o.por(tubo(2, 2, 62, 5), '#fff6e6', [0, 31, 0]); for (let i = 0; i < 8; i++) { const a = i * PI2 / 8, b = (i + 1) * PI2 / 8, p = [Math.cos(a) * r, 48, Math.sin(a) * r], q = [Math.cos(b) * r, 48, Math.sin(b) * r], c = i % 2 ? '#fffaf0' : k; o.tri(c, [0, 68, 0], q, p).tri(c, [0, 66, 0], p, q); } o.por(caixa(40, 5, 18), '#fff6e6', [10, 9, 14]); },
  // de frente para a pista: +x
  arquibancada(o, r) {
    const l = r * 1.9, s = sorteador(7), K = ['#ff4a4a', '#ffd23f', '#2f8fff', '#35c46a', '#ff7fc0', '#ffffff'], P = ['#f0b98a', '#8a5a3a', '#ffd9b0'];
    for (let i = 0; i < 5; i++) { const a = 12 + i * 13, x = 28 - i * 16; o.por(caixa(16, a, l), i % 2 ? '#dfe6f5' : '#f5f8ff', [x, a / 2, 0]); for (let z = -l / 2 + 8; z < l / 2 - 4; z += 12) if (s() > .16) o.por(caixa(7, 11, 8), K[Math.floor(s() * 6)], [x, a + 5, z]).por(bola(4, 0), P[Math.floor(s() * 3)], [x, a + 14, z]); }
    for (const z of [-1, 1]) o.por(tubo(3, 3, 126, 6), '#fff6e6', [-46, 63, z * l * .48]).por(tubo(3, 3, 130, 6), '#fff6e6', [38, 65, z * l * .48]);
    for (let i = 0; i < 9; i++) o.por(caixa(104, 5, (l + 14) / 9), i % 2 ? '#fff6e6' : '#ff3f35', [-8, 128, (i - 4) * (l + 14) / 9], [0, 0, .12]);
  },
  bandeira(o, r, v) { const k = ['#ff3f35', '#ffc61a', '#1fa8ff', '#35c46a'][v % 4], l = 6; o.por(tubo(2, 2.6, 96, 6), '#fff6e6', [0, 48, 0]).por(bola(4, 1), '#ffd23f', [0, 98, 0]); for (let i = 0; i < 6; i++) { const a = [i * l + 2, 94 - i, 0], b = [i * l + 2 + l, 93 - i, 0], c = [i * l + 2 + l, 48 + i * 2, 0], d = [i * l + 2, 46 + i * 2, 0], q = i % 2 ? '#fff6e6' : k; o.quad(q, a, d, c, b).quad(q, a, b, c, d); } },
  outdoor(o) { for (const z of [-40, 40]) o.por(caixa(6, 60, 6), '#5a5f86', [-4, 30, z]); o.por(caixa(6, 66, 124), '#fff6e6', [-4, 88, 0]); },
  // seta de curva: aponta para o lado em que a pista vira
  seta(o, r, v) { const d = v % 2 ? 1 : -1; for (const z of [-14, 14]) o.por(tubo(1.6, 1.6, 26, 5), '#5a5f86', [-2, 13, z]); o.por(caixa(3, 30, 44), '#ff3f35', [-2, 36, 0]); for (const u of [-9, 9]) for (const s of [-1, 1]) o.por(caixa(1.4, 15, 6), '#ffffff', [.3, 36 + s * 5, u], [s * d * .75, 0, 0]); },
  castelo(o, r) { o.por(caixa(r, 20, r), '#e8b872', [0, 10, 0]).por(caixa(r * .5, 22, r * .5), '#e0ac62', [0, 26, 0]); for (const x of [-1, 1]) for (const z of [-1, 1]) o.por(tubo(8, 10, 32, 8), '#efc47e', [x * r * .55, 16, z * r * .55]).por(cone(11, 14, 8), '#d99c50', [x * r * .55, 39, z * r * .55]); o.por(tubo(1, 1, 20, 4), '#8a5a3a', [0, 46, 0]).por(caixa(14, 8, 1), '#ff5a4a', [7, 52, 0]); },
  cabana(o, r, v) { const l = r * 1.2, f = r, a = 46, b = new Modelo(); for (let i = 0; i < 4; i++) o.por(caixa(l, 10.5, f), i % 2 ? '#8a5638' : '#9c6544', [0, 6 + i * 11.4, 0]); o.por(perfil([[-f / 2 - 12, 0], [f / 2 + 12, 0], [0, 52]], l + 18, 1), '#8a4a3a', [0, a - 3, 0], [0, Math.PI / 2, 0]).por(perfil([[-f / 2 - 10, 0], [f / 2 + 10, 0], [0, 52]], l + 14, 2), '#f7fbff', [0, a + 5, 0], [0, Math.PI / 2, 0]).por(caixa(14, 44, 14), '#7d8ca3', [l * .28, a + 34, f * .22]); for (const s of [-1, 1]) for (const x of [-l * .27, l * .27]) b.por(caixa(18, 16, 1), '#ffd98a', [x, 26, s * (f / 2 + .8)]); return b; },
  pinheiro(o, r) {
    o.por(tubo(5, 8, 24, 9), '#7a5638', [0, 12, 0]); const n = 6;
    for (let i = 0; i < n; i++) { const R = r * (.98 - i * .145), y = 16 + r * i * .34, h = r * .62; saia(o, R, h, y, i, ['#1f5f55', '#2a7364', '#358573'][i % 3], '#4aa088'); saia(o, R * .93, h * .84, y + h * .13, i, '#ffffff', '#e9f3ff', .62); }
  },
  boneco(o, r) { o.por(bola(r * .72), '#f3f8fc', [0, r * .55, 0]).por(bola(r * .52), '#ffffff', [0, r * 1.45, 0]).por(bola(r * .37), '#ffffff', [0, r * 2.15, 0]).por(cone(3.5, 16, 5), '#ff7f1f', [r * .5, r * 2.12, 0], [0, 0, -Math.PI / 2]).por(tubo(9, 9, 15, 10), '#17132b', [0, r * 2.6, 0]).por(tubo(15, 15, 3, 10), '#17132b', [0, r * 2.42, 0]).por(tubo(14, 14, 6, 10), '#e8402f', [0, r * 1.85, 0]); for (const z of [-5, 5]) o.por(bola(2.2), '#17132b', [r * .32, r * 2.26, z]); },
  rocha(o, r, v) { const s = sorteador(v), k = ['#c4623a', '#b8552f', '#d06e42']; let y = 0, R = r * .92; for (let i = 0; i < 4 && R > 10; i++) { const h = r * (.42 + s() * .3), g = tubo(R * .86, R, h, 8); o.por(g, k[(i + v) % 3], [(s() - .5) * r * .1, y + h / 2, (s() - .5) * r * .1], [0, s() * 3, 0]); y += h; R *= .8; if (r < 100 && i > 1) break; } },
  pedra(o, r, v) { const neve = r === 44; o.por(bola(r * .85), neve ? '#8595ad' : '#b8552f', [0, r * .3, 0], [v, v, 0], [1, .8, .9]); if (neve) o.por(bola(r * .62), '#ffffff', [0, r * .68, 0], [v, 0, 0], [1, .55, .95]); },
  tenda(o, r) { const l = r * .85; for (let i = 0; i < 6; i++) { const a = i * PI2 / 6, b = (i + 1) * PI2 / 6; o.tri(i % 2 ? '#e8b04a' : '#c4452e', [0, 96, 0], [Math.cos(b) * l, 0, Math.sin(b) * l], [Math.cos(a) * l, 0, Math.sin(a) * l]); } o.por(tubo(2, 2, 26, 5), '#6b3a2a', [0, 104, 0]).por(caixa(18, 10, 1), '#fff6e6', [9, 111, 0]); },
  cacto(o, r, v) {
    const a = 74 + v % 30, k = ['#3f9a62', '#2c7d4c'], gomo = (R, h, y, x = 0) => { const n = 20, q = (i, y, e) => { const g = i / n * PI2, d = R * (i % 2 ? .82 : 1.06) * e; return [x + Math.cos(g) * d, y, Math.sin(g) * d]; }; for (let i = 0; i < n; i++) { let ant = null; for (const [f, e] of [[0, 1], [1, 1], [1 + R * .5 / h, .84], [1 + R * .85 / h, .45], [1 + R * .95 / h, .02]]) { const s = [q(i, y + h * f, e), q(i + 1, y + h * f, e)]; if (ant) o.tri(k[i % 2], ant[0], s[0], s[1]).tri(k[i % 2], ant[0], s[1], ant[1]); ant = s; } } };
    gomo(r * .32, a, 0); for (const [i, c] of ['#ff6fb5', '#ffd23f', '#ff6fb5'].entries()) o.por(bola(3.4, 1), c, [Math.cos(i * 2.1) * 4, a + r * .27, Math.sin(i * 2.1) * 4]);
    for (const s of [-1, 1]) { const y = a * (s > 0 ? .42 : .58); o.por(tubo(r * .17, r * .17, r * .5, 10), k[0], [s * r * .5, y, 0], [0, 0, Math.PI / 2]).por(bola(r * .17, 2), k[0], [s * r * .75, y, 0]); gomo(r * .18, 26, y, s * r * .75); o.por(bola(2.8, 1), '#ff6fb5', [s * r * .75, y + 26 + r * .17, 0]); }
  },
};

const VENTO = { palmeira: 'planta', arvore: 'planta', pinheiro: 'planta', bandeira: 'pano' };

// ---- o que fica rente ao chão
function rasteiro(o, t) {
  const { r, v } = t;
  if (t.tipo === 'toalha') { const k = [['#ff5a4a', '#fff6e6'], ['#2478e6', '#ffd23f'], ['#1fc4a4', '#fff6e6']][v % 3]; for (let i = 0; i < 7; i++) o.por(caixa(r * 2 / 7, 1.5, r * 1.1), k[i % 2], [-r + r * 2 / 7 * (i + .5), 1, 0]); }
  else if (t.tipo === 'prancha') o.por(tubo(r, r, 3, 14), ['#fff6e6', '#ff7f1f', '#1fc4d4'][v % 3], [0, 3, 0], [0, 0, 0], [1, 1, .27]).por(caixa(r * 1.7, 1, 3), '#17132b', [0, 5, 0]);
  else if (t.tipo === 'bola') { for (let i = 0; i < 6; i++) o.por(new T.SphereGeometry(r * .8, 2, 6, i * PI2 / 6, PI2 / 6), ['#ff5a4a', '#fffaf0', '#2478e6', '#fffaf0', '#ffc61a', '#fffaf0'][i], [0, r * .8, 0], [.5, 0, .3]); }
  else if (t.tipo === 'concha') o.por(cone(r * .7, 7, 7), v % 2 ? '#ff9d8a' : '#fffaf0', [0, 3, 0]);
  else if (t.tipo === 'toco') o.por(tubo(r * .8, r * .9, 20, 9), '#7a5638', [0, 10, 0]).por(tubo(r * .7, r * .7, 2, 9), '#e0b07c', [0, 20, 0]);
  else if (t.tipo === 'moita') for (let i = 0; i < 9; i++) o.por(cone(4, r * 1.1, 4), i % 2 ? '#a89743' : '#8f8038', [Math.cos(i * .7) * r * .35, r * .4, Math.sin(i * .7) * r * .35], [Math.sin(i * .7) * .7, 0, -Math.cos(i * .7) * .7]);
  else if (t.tipo === 'canteiro') {                       // o que nasce na beira da pista, conforme o cenário
    const k = t.k;
    if (k === 'neve') for (let i = 0; i < 3; i++) o.por(bola(r * (.95 - i * .2), 1), i ? '#e3f0fd' : '#ffffff', [Math.cos(i * 2 + v) * r * .8, r * .12, Math.sin(i * 2 + v) * r * .8], [0, v, 0], [1, .7, 1]);
    else if (k === 'deserto' && v % 2) for (let i = 0; i < 3; i++) o.por(bola(r * (.75 - i * .18), 0), ['#c4623a', '#b8552f', '#d06e42'][(i + v) % 3], [Math.cos(i * 2 + v) * r * .8, r * .25, Math.sin(i * 2 + v) * r * .8], [v, i, 0]);
    else if (k === 'deserto') for (let i = 0; i < 9; i++) o.por(cone(3, r * (1.1 + i % 3 * .3), 4), i % 2 ? '#a9a03a' : '#8d9a3c', [Math.cos(i * .7) * r * .4, r * .5, Math.sin(i * .7) * r * .4], [Math.sin(i * .7) * .6, 0, -Math.cos(i * .7) * .6]);
    else {
      const K = k === 'cidade' ? ['#2f9a78', '#3aae86', '#278468'] : ['#3fae48', '#4fc255', '#37a045'], f = ['#ff5a8a', '#ffd23f', '#ffffff'][v % 3];
      copa(o, [[0, r * .4, 0, r * .72], [Math.cos(v) * r * .7, r * .3, Math.sin(v) * r * .7, r * .52]], [K[2], k === 'cidade' ? '#5fd0a0' : '#8be05a'], v); for (let i = 0; i < 6; i++) o.por(bola(2.6, 1), f, [Math.cos(i + v) * r * .7, r * .95, Math.sin(i + v) * r * .7]);
    }
  } else if (t.tipo === 'caveira') { o.por(bola(11), '#fff1d8', [0, 9, 0], [0, 0, 0], [1.2, .8, .9]).por(caixa(16, 7, 9), '#fff1d8', [14, 5, 0]); for (const s of [-1, 1]) o.por(cone(3.5, 24, 5), '#fff1d8', [-3, 14, s * 17], [s * 1.2, 0, 0]).por(bola(3), '#6b3a2a', [8, 11, s * 6]); }
}

// ---- chão em camadas: desenhadas em ordem, sem disputar altura entre si
const disco = (o, cor, x, z, r, n = 20, f = null) => { const q = i => { const a = i / n * PI2, e = f ? f(i % n) : 1; return plano(x + Math.cos(a) * r * e, z + Math.sin(a) * r * e); }; for (let i = 0; i < n; i++) o.tri(cor, plano(x, z), q(i + 1), q(i)); };
function fita(o, pista, d0, d1, cor, de = 0, ate = pista.N) {
  const E = pista.eixo, N = pista.N, q = (i, d) => { const p = E[((i % N) + N) % N]; return plano(p.x - p.ty * d, p.y + p.tx * d); };
  for (let i = de; i < ate; i++) { const k = typeof cor === 'function' ? cor(i) : cor; if (k) o.quad(k, q(i, d0), q(i + 1, d0), q(i + 1, d1), q(i, d1)); }
}
export function molde(x0, z0, l, a, r, n = 8) { const p = []; for (const [cx, cz, i] of [[x0 + l - r, z0 + a - r, 0], [x0 + r, z0 + a - r, 1], [x0 + r, z0 + r, 2], [x0 + l - r, z0 + r, 3]]) for (let j = 0; j <= n; j++) { const g = (i + j / n) * Math.PI / 2; p.push([cx + Math.cos(g) * r, cz + Math.sin(g) * r]); } return p; }

export function montarCenario(pista) {
  const k = CORES[pista.id], { L, A } = MUNDO, s = sorteador(pista.semente + 5), grupo = new T.Group(), altos = []; let ordem = 0;
  const camada = (o, mat, tipo = 'liso') => { if (!o.p.length) return; const m = new T.Mesh(o.geo(), mat || fosco({ depthTest: false, depthWrite: false }, tipo)); m.renderOrder = -100 + ordem++; m.layers.set(CHAO); m.receiveShadow = true; m.frustumCulled = false; grupo.add(m); return m; };
  const cheio = (o, cor, p, y = 0) => { const c = [L / 2, y, A / 2]; p.forEach((q, i) => { const n = p[(i + 1) % p.length]; o.tri(cor, c, plano(n[0], n[1], y), plano(q[0], q[1], y)); }); };

  let o = new Modelo(); o.quad(k.fora, [-20000, -60, 20000], [20000, -60, 20000], [20000, -60, -20000], [-20000, -60, -20000]); camada(o, null, k.raso ? 'mar' : 'chao');
  o = new Modelo(); const fora = molde(-60, -60, L + 120, A + 120, 170), beira = molde(0, 0, L, A, 130), dentro = molde(34, 34, L - 68, A - 68, 110);
  fora.forEach((q, i) => { const n = fora[(i + 1) % fora.length], a = beira[i], b = beira[(i + 1) % beira.length]; o.quad(k.lado, plano(q[0], q[1], -60), plano(a[0], a[1]), plano(b[0], b[1]), plano(n[0], n[1], -60)); }); camada(o, fosco({ depthTest: false, depthWrite: false, side: T.DoubleSide }, 'liso'));
  o = new Modelo(); cheio(o, k.borda, beira); camada(o); o = new Modelo(); cheio(o, k.chao, dentro);
  for (let i = 0; i < 110; i++) { const r = 50 + s() * 150, x = 220 + s() * (L - 440), z = 220 + s() * (A - 440), f = Array.from({ length: 11 }, () => 1 - s() * .4); disco(o, k.mancha, x, z, r, 11, j => f[j]); }
  if (pista.id === 'cidade') { for (let x = 176; x < L - 60; x += 176) o.quad('#5f64b4', plano(x, 40), plano(x, A - 40), plano(x + 6, A - 40), plano(x + 6, 40)); for (let z = 176; z < A - 60; z += 176) o.quad('#5f64b4', plano(40, z + 6), plano(L - 40, z + 6), plano(L - 40, z), plano(40, z)); }
  for (const t of pista.objetos) if (t.tipo === 'lago') { const f = Array.from({ length: 14 }, (_, j) => 1 - ((t.v * (j + 3)) % 17) / 90); disco(o, '#ffffff', t.x, t.y, t.r + 9, 14, j => f[j]); disco(o, '#a9dbf0', t.x, t.y, t.r, 14, j => f[j]); disco(o, '#bfe6f5', t.x - 20, t.y - 20, t.r * .6, 14, j => f[j]); } else if (t.tipo === 'bueiro') { disco(o, '#22274f', t.x, t.y, t.r, 12); disco(o, '#40456f', t.x, t.y, t.r * .7, 12); }
  camada(o, null, 'chao');
  // beira: três faixas com contorno ondulado
  { const n = pista.N, larga = i => 46 + 11 * Math.sin(i * PI2 * 9 / n) + 7 * Math.sin(i * PI2 * 31 / n), em = (i, d) => { const p = pista.eixo[i % n]; return plano(p.x - p.ty * d, p.y + p.tx * d); }; o = new Modelo();
    k.beira.forEach((cor, j) => { for (const l of [1, -1]) for (let i = 0; i < n; i++) { const f = [1.18, 1, .7][j], a = em(i, l * 60), b = em(i + 1, l * 60), c = em(i + 1, l * (LARGURA / 2 + larga(i + 1) * f)), d = em(i, l * (LARGURA / 2 + larga(i) * f)); o.quad(cor, ...(l > 0 ? [d, c, b, a] : [a, b, c, d])); } }); camada(o, null, 'chao'); }
  // asfalto: borda, zebra nas curvas, pista, faixa, setas e largada
  const E = pista.eixo, N = pista.N, W = LARGURA / 2;
  o = new Modelo(); fita(o, pista, W + 9, -W - 9, k.borda); for (const l of [1, -1]) fita(o, pista, l > 0 ? W + 14 : -W + 1, l > 0 ? W - 1 : -W - 14, i => k.zebra[i % 2]);
  fita(o, pista, W, -W, k.pista); fita(o, pista, W * .55, -W * .55, k.trilho); fita(o, pista, 2.5, -2.5, i => i % 4 < 2 && k.faixa);
  const seta = '#' + new T.Color(k.pista).lerp(new T.Color(k.faixa), .35).getHexString();
  for (let i = 40; i < N; i += 58) { const q = E[i], p = (u, d) => plano(q.x + q.tx * u - q.ty * d, q.y + q.ty * u + q.tx * d); for (const y of [-44, 44]) o.tri(seta, p(26, y), p(0, y), p(-12, y + 20)).tri(seta, p(26, y), p(-12, y - 20), p(0, y)); }
  { const q = E[0], z = LARGURA / 8, p = (u, d) => plano(q.x + q.tx * u - q.ty * d, q.y + q.ty * u + q.tx * d); for (let i = 0; i < 3; i++) for (let j = 0; j < 8; j++) { const u = (i - 1.5) * z, d = j * z - W; o.quad((i + j) % 2 ? '#ffffff' : '#17132b', p(u, d + z), p(u + z, d + z), p(u + z, d), p(u, d)); } }
  // faixa de boost: base azul no asfalto e quatro setas acesas, que piscam em sequência
  const setas = [0, 1, 2, 3].map(() => new Modelo());
  for (const b of pista.boosts) {
    const w = BOOST.larg / 2, l = BOOST.L, p = (u, d) => plano(b.x + b.tx * u - b.ty * d, b.y + b.ty * u + b.tx * d); o.quad('#ffffff', p(-4, w + 4), p(l + 4, w + 4), p(l + 4, -w - 4), p(-4, -w - 4)).quad('#1f2fae', p(0, w), p(l, w), p(l, -w), p(0, -w));
    setas.forEach((s, j) => { const u = 10 + j * 31; s.quad('#19c8ff', p(u + 26, 0), p(u + 12, 0), p(u - 4, w - 5), p(u + 10, w - 5)).quad('#19c8ff', p(u + 12, 0), p(u + 26, 0), p(u + 10, 5 - w), p(u - 4, 5 - w)); });
  }
  camada(o, null, 'pista');
  const boosts = setas.map(s => camada(s, aceso({ blending: T.AdditiveBlending, depthTest: false, depthWrite: false, transparent: false }))).filter(Boolean);

  // objetos
  // plantas iguais dividem o mesmo modelo: poucas variações de cada, viradas para lados diferentes
  const feitos = new Map(), umaVez = (k, faz) => { if (!feitos.has(k)) feitos.set(k, faz()); return feitos.get(k); };
  const baixos = new Map(), postes = new Modelo();
  for (const t of pista.objetos) {
    const luz = new Modelo(), giro = t.tipo === 'predio' || t.tipo === 'casa' ? Math.round(t.a / (Math.PI / 2)) * Math.PI / 2 : -t.a;
    if (!t.solido) { const v = t.tipo === 'canteiro' ? t.v % 6 : t.v, luz = umaVez([t.tipo, t.k, t.r, v].join(), () => { const o = new Modelo(); rasteiro(o, { ...t, v }); return o; }); if (!luz.p.length) continue; const onde = Math.floor(t.x / 900) * 100 + Math.floor(t.y / 900); if (!baixos.has(onde)) baixos.set(onde, new Modelo()); const b = baixos.get(onde); b.por(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(luz.p, 3)), '#fff', [t.x, 0, t.y], [0, giro, 0]); b.c.splice(-luz.c.length, luz.c.length, ...luz.c); continue; }
    if (t.tipo === 'parado') { t.malha = true; altos.push({ t, parado: true }); continue; }
    const planta = VENTO[t.tipo] === 'planta' || t.tipo === 'cacto', v = planta ? t.v % 6 : t.v, { geo, brilho } = umaVez(planta || t.tipo === 'arquibancada' ? [t.tipo, t.r, planta && v].join() : t, () => { const brilho = OBJETOS[t.tipo](luz, t.r, v); return { geo: luz.geo(), brilho }; }), m = new T.Mesh(geo, fosco({}, VENTO[t.tipo])); m.position.set(t.x, 0, t.y); m.rotation.y = giro; m.castShadow = m.receiveShadow = true;
    if (brilho?.p.length) { const b = new T.Mesh(brilho.geo(), aceso()); b.material.color.setScalar(k.noite ? 1.9 : 1); m.add(b); }
    if (t.tipo === 'outdoor') { const a = anuncios(), b = new T.Mesh(a.geos[t.v % 4], a.mat); b.position.set(-.6, 88, 0); b.userData.fica = true; m.add(b); }
    if (t.tipo === 'poste') { const g = postes, n = 18, c = new T.Color('#ffcf7a'); for (let i = 0; i < n; i++) { const a = i / n * PI2, b = (i + 1) / n * PI2; g.p.push(t.x, 0, t.y, t.x + Math.cos(b) * 210, 0, t.y + Math.sin(b) * 210, t.x + Math.cos(a) * 210, 0, t.y + Math.sin(a) * 210); g.c.push(c.r * .3, c.g * .3, c.b * .3, 0, 0, 0, 0, 0, 0); } }
    grupo.add(m); altos.push({ t, m });
  }
  for (const b of baixos.values()) { const m = new T.Mesh(b.geo(), fosco({}, 'planta')); m.castShadow = m.receiveShadow = true; grupo.add(m); }
  if (postes.p.length) camada(postes, aceso({ blending: T.AdditiveBlending, depthTest: false, depthWrite: false, transparent: false }));
  // capim na beira da pista, em trechos, para desenhar só os que aparecem
  if (k.capim) {
    const C = k.capim.map(c => new T.Color(c)), T0 = 24, longe = (x, z, i) => E.every((p, j) => { const d = Math.abs(j - i); return Math.min(d, N - d) < 7 || (p.x - x) ** 2 + (p.y - z) ** 2 > (W + 24) ** 2; });
    for (let t = 0; t < N; t += T0) {
      const o = new Modelo();
      for (let i = t; i < Math.min(N, t + T0); i++) for (const l of [1, -1]) for (let j = 0; j < 9; j++) {
        const q = E[i], d = l * (W + 21 + s() * s() * 44), u = s() * 24, x = q.x + q.tx * u - q.ty * d, z = q.y + q.ty * u + q.tx * d; if (s() > k.mato || !longe(x, z, i)) continue;
        for (let f = 0; f < 5; f++) { const g = s() * PI2, h = 8 + s() * 10, b = 1.5, X = x + Math.cos(g) * 3.4, Z = z + Math.sin(g) * 3.4, cx = -Math.sin(g * 3) * b, cz = Math.cos(g * 3) * b, px = X + Math.cos(g) * h * .42, pz = Z + Math.sin(g) * h * .42, c = C[f % 2], m = C[2]; o.p.push(X - cx, 0, Z - cz, X + cx, 0, Z + cz, px, h, pz, X + cx, 0, Z + cz, X - cx, 0, Z - cz, px, h, pz); for (const e of [c, c, m, c, c, m]) o.c.push(e.r, e.g, e.b); }
      }
      if (o.p.length) { const m = new T.Mesh(o.geo('cima'), fosco({}, 'grama')); m.receiveShadow = true; grupo.add(m); }
    }
  }
  // rampas: subida amarela com setas e beirada listrada
  for (const r of pista.rampas) {
    const m = new Modelo(), w = r.larg / 2, l = RAMPA.L, h = x => x / l * RAMPA.H, p = (x, z, y = 0) => [x, h(x) + y, z], n = 6;
    for (let i = 0; i < n; i++) { const a = i / n * l, b = (i + 1) / n * l; m.quad('#ffc61a', p(a, w), p(b, w), p(b, -w), p(a, -w)); for (const [u, v] of [[w, w - 9], [9 - w, -w]]) m.quad(i % 2 ? '#fff6e6' : '#ff3f35', p(a, u, .7), p(b, u, .7), p(b, v, .7), p(a, v, .7)); }
    for (let z = r.larg > 100 ? -41 : 0; z <= 41; z += 82) for (const x of [16, 42, 68]) for (const d of [1, -1]) { const q = [p(x + 14, z, .9), p(x + 4, z, .9), p(x - 6, z + d * 22, .9), p(x + 4, z + d * 22, .9)]; m.quad('#17132b', ...(d < 0 ? q.reverse() : q)); }
    m.tri('#e0452c', [0, 0, w], [l, 0, w], p(l, w)).tri('#e0452c', [l, 0, -w], [0, 0, -w], p(l, -w)).quad('#b8321f', [l, 0, w], [l, 0, -w], p(l, -w), p(l, w));
    const g = new T.Mesh(m.geo(), fosco()); g.position.set(r.x, 0, r.y); g.rotation.y = -Math.atan2(r.ty, r.tx); g.castShadow = g.receiveShadow = true; grupo.add(g);
  }
  // pórtico da largada
  { const q = E[0], m = new Modelo(), z = 14, n = (LARGURA + 60) / z; for (const d of [-1, 1]) m.por(tubo(6, 8, 150, 8), '#fff6e6', [0, 75, d * (W + 30)]); for (let i = 0; i < Math.floor(n); i++) for (let j = 0; j < 2; j++) m.por(caixa(5, z, z), (i + j) % 2 ? '#ffffff' : '#17132b', [0, 128 + j * z, (i + .5) * z - (LARGURA + 60) / 2]); const g = new T.Mesh(m.geo(), fosco()); g.position.set(q.x, 0, q.y); g.rotation.y = -Math.atan2(q.ty, q.tx); g.castShadow = true; grupo.add(g); altos.push({ t: { x: q.x, y: q.y, r: 40 }, m: g, portico: true }); }

  // balões
  const K = [['#ff4a4a', '#fff6e6'], ['#ffc61a', '#ff7f1f'], ['#1fa8ff', '#fff6e6'], ['#ff63ab', '#ffd23f'], ['#35c46a', '#fff6e6'], ['#8d4bea', '#ffd23f']], baloes = K.map((c, i) => {
    const b = new Modelo(), R = 120; for (let j = 0; j < 12; j++) b.por(new T.SphereGeometry(R, 2, 12, j * PI2 / 12, PI2 / 12), c[j % 2], [0, 0, 0], [0, 0, 0], [1, 1.12, 1]);
    b.por(cone(R * .62, R * .8, 12), c[0], [0, -R, 0], [Math.PI, 0, 0]).por(caixa(34, 26, 34), '#a86a3a', [0, -R * 1.62, 0]); for (const x of [-15, 15]) for (const y of [-15, 15]) b.por(caixa(2, 40, 2), '#6b4a45', [x, -R * 1.4, y]);
    const m = new T.Mesh(b.geo(), fosco({ fog: false }, 'liso')), a = .3 + i * 1.05 + s() * .5; m.position.set(L / 2 + Math.cos(a) * (2700 + s() * 900), 560 + s() * 420, A / 2 + Math.sin(a) * (2300 + s() * 700)); grupo.add(m); return m;
  });

  // horizonte e céu
  const longe = new Modelo(), nevoa = new T.Color(k.ceu[1]), cor = (c, f) => '#' + new T.Color(c).lerp(nevoa, f).getHexString(), acesos = new Modelo();
  for (let i = 0; i < 72; i++) {
    const a = i / 72 * PI2 + s() * .06, perto = i % 2, R = perto ? 7000 + s() * 600 : 8600 + s() * 1200, x = L / 2 + Math.cos(a) * R, z = A / 2 + Math.sin(a) * R, h = 500 + s() * 900, l = 500 + s() * 500, c = k.longe[perto], f = perto ? .1 : .38;
    if (pista.id === 'cidade') { const b = l * .5, w = 640, t = h * (perto ? 1 : 1.7); if (perto) for (const u of [-1, 1]) { const e = 170 + s() * 170; longe.por(caixa(300, e, w * .62), cor(k.longe[0], u > 0 ? .02 : .08), [x - Math.sin(a) * u * w / 2, e / 2 - 60, z + Math.cos(a) * u * w / 2], [0, -a, 0]); } longe.por(caixa(b, t, b), cor(c, f), [x, t / 2 - 60, z], [0, -a, 0]); for (let y = 90; y < t - 120; y += 95) for (let u = -b / 2 + 40; u < b / 2 - 20; u += 80) if (s() > .45) { const d = R - b / 2 - 4; acesos.por(caixa(3, 42, 34), s() > .3 ? '#ffd98a' : '#8fe6ff', [L / 2 + Math.cos(a) * d - Math.sin(a) * u, y - 60, A / 2 + Math.sin(a) * d + Math.cos(a) * u], [0, -a, 0]); } }
    else if (pista.id === 'neve') longe.por(cone(l * 1.6, h * 1.7, 6), cor(c, f), [x, h * .7, z], [0, s() * 3, 0]).por(cone(l * .72, h * .77, 6), cor('#ffffff', f * .5), [x, h * 1.17, z], [0, s() * 3, 0]);
    else if (pista.id === 'deserto') { const g = s() * 3; for (let j = 0; j < 3; j++) longe.por(tubo(l * (.72 - j * .06), l * (.86 - j * .06), h * .36, 8), cor(j % 2 ? k.longe[0] : c, f), [x, h * (.1 + j * .36), z], [0, g, 0]); }
    else if (i % 6 < 3) for (let j = 0; j < 4; j++) { if (!j) longe.por(tubo(l * 1.5, l * 1.7, 50, 18), '#ffe9b8', [x, -50, z]); const q = l * (1 - j * .17), u = (j % 2 ? 1 : -1) * j * l * .5; longe.por(new T.SphereGeometry(q, 20, 8, 0, PI2, 0, PI2 / 4), cor(k.longe[j % 2], f + .06), [x - Math.sin(a) * u, -30, z + Math.cos(a) * u], [0, j, 0], [1.15, .42 + j * .12, 1.05]); }
  }
  const solto = (o, mat) => { const m = new T.Mesh(o.geo(), mat); m.frustumCulled = false; grupo.add(m); return m; };
  solto(longe, fosco({ fog: false }, 'liso')); if (acesos.p.length) solto(acesos, aceso({ fog: false })).material.color.setScalar(1.3);
  const cm = new T.Mesh(new T.SphereGeometry(15000, 32, 20), ceu(k)); cm.renderOrder = -200; cm.frustumCulled = false; grupo.add(cm);
  const nuvens = new Modelo(); for (let i = 0; i < 22; i++) { const a = i / 22 * PI2 + s() * .2, x = Math.cos(a) * 9600, z = Math.sin(a) * 9600, y = 1150 + s() * 1500, e = .6 + s() * .6; for (let j = 0; j < 6; j++) nuvens.por(bola((300 - Math.abs(j - 2.5) * 62) * e, 2), k.nuvem, [x - Math.sin(a) * (j - 2.5) * 250 * e, y + (j % 2) * 80 * e, z + Math.cos(a) * (j - 2.5) * 250 * e], [0, 0, 0], [1, .62, 1]); }
  const nm = solto(nuvens, fosco({ fog: false, emissive: k.nuvem, emissiveIntensity: k.noite ? .1 : .4 }, 'liso'));
  return { grupo, altos, ceu: cm, nuvens: nm, baloes, boosts, cor: k, agua: k.noite ? 0 : k.raso ? -60 : undefined };
}
