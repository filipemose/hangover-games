// Monta o cenário em 3D a partir da pista: chão, asfalto, objetos e horizonte. x e y da pista viram x e z; a altura é y.
import * as T from './three.js';
import { MUNDO, LARGURA, sorteador } from './pistas.js';
import { Modelo, PI2, caixa, tubo, cone, bola, perfil, fosco, aceso } from './formas.js';

export const CORES = {
  cidade: { fora: '#141b4a', chao: '#4a4f80', mancha: '#545a90', borda: '#6a74c4', lado: '#262c5c', pista: '#4a4d66', trilho: '#51546e', faixa: '#ffd23f', zebra: ['#ff4a6e', '#f4f1ff'], risco: '#22243a', ceu: ['#0a0e30', '#5b418f'], sol: ['#aab4ff', 1.5], ar: ['#c3c6f2', '#5a5590', 2.3], noite: true },
  praia: { fora: '#1fb0c4', chao: '#f6d9a2', mancha: '#eecb8b', borda: '#fff3d4', lado: '#d9b478', pista: '#636a7e', trilho: '#6a7185', faixa: '#fff6e6', zebra: ['#ff5a4a', '#fffaf0'], risco: '#3b4054', ceu: ['#2f9fe6', '#c8f1f6'], sol: ['#fff4dc', 2.5], ar: ['#dff4ff', '#d8b98a', 1.9] },
  neve: { fora: '#5aa3cd', chao: '#eaf3fa', mancha: '#dbe8f3', borda: '#ffffff', lado: '#a9c6dc', pista: '#74839d', trilho: '#7c8ba5', faixa: '#ffffff', zebra: ['#e8402f', '#ffffff'], risco: '#4a566e', ceu: ['#6fb0e0', '#e6f3fb'], sol: ['#fff6ea', 2.2], ar: ['#e6f2ff', '#a9bdd4', 1.7] },
  deserto: { fora: '#8a3a28', chao: '#e59d5c', mancha: '#d98b4a', borda: '#f3b878', lado: '#a8502f', pista: '#6c4c4c', trilho: '#745353', faixa: '#ffe2a8', zebra: ['#2b1d24', '#ffc61a'], risco: '#3b2527', ceu: ['#3fa3d6', '#ffdca6'], sol: ['#fff0d0', 2.6], ar: ['#ffe9cc', '#b5693f', 1.7] },
};
const PAREDES = ['#6d5ab0', '#4763b8', '#8f4a92', '#3a7f9e', '#a35a66'];
const plano = (x, z, y = 0) => [x, y, z];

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
  arvore(o, r, v) { o.por(tubo(5, 8, 34, 6), '#6b4a45', [0, 17, 0]); for (const [x, y, z, e] of [[0, 52, 0, 1], [r * .3, 72, 6, .7], [-r * .3, 66, -8, .65]]) o.por(bola(r * .8 * e, 1), ['#2f8f6b', '#38966f', '#2a7a63'][v % 3], [x, y, z]); },
  poste(o) { const b = new Modelo(); o.por(tubo(2.5, 4, 100, 6), '#20244a', [0, 50, 0]).por(caixa(26, 4, 5), '#20244a', [10, 100, 0]); return b.por(caixa(16, 4, 8), '#fff0c0', [18, 97, 0]); },
  barraca(o, r) { const l = r * .72; for (const x of [-1, 1]) for (const z of [-1, 1]) o.por(tubo(2.5, 2.5, 52, 5), '#8a5a3a', [x * l * .9, 26, z * l * .9]); o.por(caixa(l * 1.6, 24, l * 1.3), '#c98b4e', [0, 12, 0]).por(caixa(l * 1.7, 4, l * 1.4), '#fff6e6', [0, 26, 0]); for (let i = 0; i < 8; i++) { const w = l * 2 / 8; o.por(perfil([[-l, 0], [l, 0], [0, 40]], w, .2), i % 2 ? '#fffaf0' : '#ff5a4a', [-l + w * (i + .5), 50, 0], [0, Math.PI / 2, 0]); } },
  palmeira(o, r, v) { let x = 0; for (let i = 0; i < 6; i++) { o.por(tubo(5.5 - i * .3, 6.6 - i * .3, 20, 6), i % 2 ? '#9a6a44' : '#875a3a', [x, 9 + i * 18, 0], [0, 0, -.05 * i]); x += i * 1.2; } for (let i = 0; i < 8; i++) { const a = i * PI2 / 8 + v, c = Math.cos(a), s = Math.sin(a), k = i % 2 ? '#2f9e58' : '#279050'; let p = [x, 112, 0]; const w = 13; for (const [d, y, e] of [[r * .42, 122, 1], [r * .85, 108, .8], [r * 1.12, 82, 0]]) { const q = [x + c * d, y, s * d], q1 = [q[0] - s * w * e, q[1] - 6, q[2] + c * w * e], q2 = [q[0] + s * w * e, q[1] - 6, q[2] - c * w * e], pa = p.l || p, pb = p.r || p, m = p.m || p; o.quad(k, m, q, q1, pa).quad(k, m, pb, q2, q); o.quad(k, q1, q, m, pa).quad(k, q2, pb, m, q); p = { m: q, l: q1, r: q2 }; } } for (const [a, b] of [[6, 4], [-5, 6], [0, -7]]) o.por(bola(6), '#6b3f25', [x + a, 106, b]); },
  guardasol(o, r, v) { const k = ['#ff5a4a', '#2478e6', '#ff9d1f', '#1fb49a'][v % 4]; o.por(tubo(2, 2, 62, 5), '#fff6e6', [0, 31, 0]); for (let i = 0; i < 8; i++) { const a = i * PI2 / 8, b = (i + 1) * PI2 / 8, p = [Math.cos(a) * r, 48, Math.sin(a) * r], q = [Math.cos(b) * r, 48, Math.sin(b) * r], c = i % 2 ? '#fffaf0' : k; o.tri(c, [0, 68, 0], q, p).tri(c, [0, 66, 0], p, q); } o.por(caixa(40, 5, 18), '#fff6e6', [10, 9, 14]); },
  castelo(o, r) { o.por(caixa(r, 20, r), '#e8b872', [0, 10, 0]).por(caixa(r * .5, 22, r * .5), '#e0ac62', [0, 26, 0]); for (const x of [-1, 1]) for (const z of [-1, 1]) o.por(tubo(8, 10, 32, 8), '#efc47e', [x * r * .55, 16, z * r * .55]).por(cone(11, 14, 8), '#d99c50', [x * r * .55, 39, z * r * .55]); o.por(tubo(1, 1, 20, 4), '#8a5a3a', [0, 46, 0]).por(caixa(14, 8, 1), '#ff5a4a', [7, 52, 0]); },
  cabana(o, r, v) { const l = r * 1.2, f = r, a = 46, b = new Modelo(); for (let i = 0; i < 4; i++) o.por(caixa(l, 10.5, f), i % 2 ? '#8a5638' : '#9c6544', [0, 6 + i * 11.4, 0]); o.por(perfil([[-f / 2 - 12, 0], [f / 2 + 12, 0], [0, 52]], l + 18, 1), '#8a4a3a', [0, a - 3, 0], [0, Math.PI / 2, 0]).por(perfil([[-f / 2 - 10, 0], [f / 2 + 10, 0], [0, 52]], l + 14, 2), '#f7fbff', [0, a + 5, 0], [0, Math.PI / 2, 0]).por(caixa(14, 44, 14), '#7d8ca3', [l * .28, a + 34, f * .22]); for (const s of [-1, 1]) for (const x of [-l * .27, l * .27]) b.por(caixa(18, 16, 1), '#ffd98a', [x, 26, s * (f / 2 + .8)]); return b; },
  pinheiro(o, r) { o.por(tubo(6, 8, 20, 6), '#7a5638', [0, 10, 0]); for (let i = 0; i < 3; i++) { const R = r * (.95 - i * .24), y = 20 + r * (.42 + i * .56); o.por(cone(R, r * .95, 8), ['#2c6e63', '#33796c', '#3b8576'][i], [0, y, 0], [0, i * .4, 0]).por(cone(R * .66, r * .62, 8), '#f7fbff', [0, y + r * .17, 0], [0, i * .4, 0]); } },
  boneco(o, r) { o.por(bola(r * .72), '#f3f8fc', [0, r * .55, 0]).por(bola(r * .52), '#ffffff', [0, r * 1.45, 0]).por(bola(r * .37), '#ffffff', [0, r * 2.15, 0]).por(cone(3.5, 16, 5), '#ff7f1f', [r * .5, r * 2.12, 0], [0, 0, -Math.PI / 2]).por(tubo(9, 9, 15, 10), '#17132b', [0, r * 2.6, 0]).por(tubo(15, 15, 3, 10), '#17132b', [0, r * 2.42, 0]).por(tubo(14, 14, 6, 10), '#e8402f', [0, r * 1.85, 0]); for (const z of [-5, 5]) o.por(bola(2.2), '#17132b', [r * .32, r * 2.26, z]); },
  rocha(o, r, v) { const s = sorteador(v), k = ['#c4623a', '#b8552f', '#d06e42']; let y = 0, R = r * .92; for (let i = 0; i < 4 && R > 10; i++) { const h = r * (.42 + s() * .3), g = tubo(R * .86, R, h, 8); o.por(g, k[(i + v) % 3], [(s() - .5) * r * .1, y + h / 2, (s() - .5) * r * .1], [0, s() * 3, 0]); y += h; R *= .8; if (r < 100 && i > 1) break; } },
  pedra(o, r, v) { const neve = r === 44; o.por(bola(r * .85), neve ? '#8595ad' : '#b8552f', [0, r * .3, 0], [v, v, 0], [1, .8, .9]); if (neve) o.por(bola(r * .62), '#ffffff', [0, r * .68, 0], [v, 0, 0], [1, .55, .95]); },
  tenda(o, r) { const l = r * .85; for (let i = 0; i < 6; i++) { const a = i * PI2 / 6, b = (i + 1) * PI2 / 6; o.tri(i % 2 ? '#e8b04a' : '#c4452e', [0, 96, 0], [Math.cos(b) * l, 0, Math.sin(b) * l], [Math.cos(a) * l, 0, Math.sin(a) * l]); } o.por(tubo(2, 2, 26, 5), '#6b3a2a', [0, 104, 0]).por(caixa(18, 10, 1), '#fff6e6', [9, 111, 0]); },
  cacto(o, r, v) { const a = 74 + v % 30, k = '#3a915c'; o.por(tubo(r * .3, r * .34, a, 8), k, [0, a / 2, 0]).por(bola(r * .3), k, [0, a, 0]).por(bola(4), '#ff6fb5', [0, a + r * .3, 0]); for (const s of [-1, 1]) { const y = a * (s > 0 ? .45 : .6); o.por(tubo(r * .18, r * .18, r * .75, 6), '#358653', [s * r * .4, y, 0], [0, 0, Math.PI / 2]).por(tubo(r * .18, r * .18, 26, 6), '#358653', [s * r * .75, y + 11, 0]).por(bola(r * .18), '#358653', [s * r * .75, y + 24, 0]).por(bola(r * .18), '#358653', [s * r * .75, y - 1, 0]); } },
};

// ---- o que fica rente ao chão
function rasteiro(o, t) {
  const { r, v } = t;
  if (t.tipo === 'toalha') { const k = [['#ff5a4a', '#fff6e6'], ['#2478e6', '#ffd23f'], ['#1fc4a4', '#fff6e6']][v % 3]; for (let i = 0; i < 7; i++) o.por(caixa(r * 2 / 7, 1.5, r * 1.1), k[i % 2], [-r + r * 2 / 7 * (i + .5), 1, 0]); }
  else if (t.tipo === 'prancha') o.por(tubo(r, r, 3, 14), ['#fff6e6', '#ff7f1f', '#1fc4d4'][v % 3], [0, 3, 0], [0, 0, 0], [1, 1, .27]).por(caixa(r * 1.7, 1, 3), '#17132b', [0, 5, 0]);
  else if (t.tipo === 'bola') { for (let i = 0; i < 6; i++) o.por(new T.SphereGeometry(r * .8, 2, 6, i * PI2 / 6, PI2 / 6), ['#ff5a4a', '#fffaf0', '#2478e6', '#fffaf0', '#ffc61a', '#fffaf0'][i], [0, r * .8, 0], [.5, 0, .3]); }
  else if (t.tipo === 'concha') o.por(cone(r * .7, 7, 7), v % 2 ? '#ff9d8a' : '#fffaf0', [0, 3, 0]);
  else if (t.tipo === 'toco') o.por(tubo(r * .8, r * .9, 20, 9), '#7a5638', [0, 10, 0]).por(tubo(r * .7, r * .7, 2, 9), '#e0b07c', [0, 20, 0]);
  else if (t.tipo === 'moita') for (let i = 0; i < 9; i++) o.por(cone(4, r * 1.1, 4), i % 2 ? '#a89743' : '#8f8038', [Math.cos(i * .7) * r * .35, r * .4, Math.sin(i * .7) * r * .35], [Math.sin(i * .7) * .7, 0, -Math.cos(i * .7) * .7]);
  else if (t.tipo === 'caveira') { o.por(bola(11), '#fff1d8', [0, 9, 0], [0, 0, 0], [1.2, .8, .9]).por(caixa(16, 7, 9), '#fff1d8', [14, 5, 0]); for (const s of [-1, 1]) o.por(cone(3.5, 24, 5), '#fff1d8', [-3, 14, s * 17], [s * 1.2, 0, 0]).por(bola(3), '#6b3a2a', [8, 11, s * 6]); }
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
  const camada = (o, mat) => { if (!o.p.length) return; const m = new T.Mesh(o.geo(), mat || fosco({ depthTest: false, depthWrite: false })); m.renderOrder = -100 + ordem++; m.receiveShadow = true; m.frustumCulled = false; grupo.add(m); return m; };
  const cheio = (o, cor, p, y = 0) => { const c = [L / 2, y, A / 2]; p.forEach((q, i) => { const n = p[(i + 1) % p.length]; o.tri(cor, c, plano(n[0], n[1], y), plano(q[0], q[1], y)); }); };

  let o = new Modelo(); o.quad(k.fora, [-20000, -60, 20000], [20000, -60, 20000], [20000, -60, -20000], [-20000, -60, -20000]); camada(o);
  o = new Modelo(); const fora = molde(-60, -60, L + 120, A + 120, 170), beira = molde(0, 0, L, A, 130), dentro = molde(34, 34, L - 68, A - 68, 110);
  if (pista.id === 'praia' || pista.id === 'neve') cheio(o, pista.id === 'praia' ? '#7fdce2' : '#a6d6ee', molde(-150, -150, L + 300, A + 300, 260), -60);
  fora.forEach((q, i) => { const n = fora[(i + 1) % fora.length], a = beira[i], b = beira[(i + 1) % beira.length]; o.quad(k.lado, plano(q[0], q[1], -60), plano(a[0], a[1]), plano(b[0], b[1]), plano(n[0], n[1], -60)); }); camada(o, fosco({ depthTest: false, depthWrite: false, side: T.DoubleSide }));
  o = new Modelo(); cheio(o, k.borda, beira); camada(o); o = new Modelo(); cheio(o, k.chao, dentro);
  for (let i = 0; i < 110; i++) { const r = 50 + s() * 150, x = 220 + s() * (L - 440), z = 220 + s() * (A - 440), f = Array.from({ length: 11 }, () => 1 - s() * .4); disco(o, k.mancha, x, z, r, 11, j => f[j]); }
  if (pista.id === 'cidade') { for (let x = 176; x < L - 60; x += 176) o.quad('#40456f', plano(x, 40), plano(x, A - 40), plano(x + 6, A - 40), plano(x + 6, 40)); for (let z = 176; z < A - 60; z += 176) o.quad('#40456f', plano(40, z + 6), plano(L - 40, z + 6), plano(L - 40, z), plano(40, z)); }
  for (const t of pista.objetos) if (t.tipo === 'lago') { const f = Array.from({ length: 14 }, (_, j) => 1 - ((t.v * (j + 3)) % 17) / 90); disco(o, '#ffffff', t.x, t.y, t.r + 9, 14, j => f[j]); disco(o, '#a9dbf0', t.x, t.y, t.r, 14, j => f[j]); disco(o, '#bfe6f5', t.x - 20, t.y - 20, t.r * .6, 14, j => f[j]); } else if (t.tipo === 'bueiro') { disco(o, '#22274f', t.x, t.y, t.r, 12); disco(o, '#40456f', t.x, t.y, t.r * .7, 12); }
  camada(o);
  // asfalto: borda, zebra nas curvas, pista, faixa, setas e largada
  const E = pista.eixo, N = pista.N, W = LARGURA / 2, curva = i => { let v = 0; for (let j = -3; j < 5; j++) v = Math.max(v, Math.abs(E[(i + j + 2 * N) % N].k)); return v >= .0026; };
  o = new Modelo(); fita(o, pista, W + 9, -W - 9, k.borda); for (const l of [1, -1]) fita(o, pista, l > 0 ? W + 14 : -W + 1, l > 0 ? W - 1 : -W - 14, i => curva(i) && k.zebra[i % 2]);
  fita(o, pista, W, -W, k.pista); fita(o, pista, W * .55, -W * .55, k.trilho); fita(o, pista, 2.5, -2.5, i => i % 4 < 2 && k.faixa);
  const seta = '#' + new T.Color(k.pista).lerp(new T.Color(k.faixa), .35).getHexString();
  for (let i = 40; i < N; i += 58) { const q = E[i], p = (u, d) => plano(q.x + q.tx * u - q.ty * d, q.y + q.ty * u + q.tx * d); for (const y of [-44, 44]) o.tri(seta, p(26, y), p(0, y), p(-12, y + 20)).tri(seta, p(26, y), p(-12, y - 20), p(0, y)); }
  { const q = E[0], z = LARGURA / 8, p = (u, d) => plano(q.x + q.tx * u - q.ty * d, q.y + q.ty * u + q.tx * d); for (let i = 0; i < 3; i++) for (let j = 0; j < 8; j++) { const u = (i - 1.5) * z, d = j * z - W; o.quad((i + j) % 2 ? '#ffffff' : '#17132b', p(u, d + z), p(u + z, d + z), p(u + z, d), p(u, d)); } }
  camada(o);

  // objetos
  const baixos = new Modelo(), postes = new Modelo();
  for (const t of pista.objetos) {
    const luz = new Modelo(), giro = t.tipo === 'predio' || t.tipo === 'casa' ? Math.round(t.a / (Math.PI / 2)) * Math.PI / 2 : -t.a;
    if (!t.solido) { rasteiro(luz, t); if (luz.p.length) baixos.por(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(luz.p, 3)), '#fff', [t.x, 0, t.y], [0, giro, 0]) && baixos.c.splice(-luz.c.length, luz.c.length, ...luz.c); continue; }
    if (t.tipo === 'parado') { t.malha = true; altos.push({ t, parado: true }); continue; }
    const brilho = OBJETOS[t.tipo](luz, t.r, t.v), m = new T.Mesh(luz.geo(), fosco()); m.position.set(t.x, 0, t.y); m.rotation.y = giro; m.castShadow = m.receiveShadow = true;
    if (brilho?.p.length) m.add(new T.Mesh(brilho.geo(), aceso()));
    if (t.tipo === 'poste') { const g = postes, n = 18, c = new T.Color('#ffcf7a'); for (let i = 0; i < n; i++) { const a = i / n * PI2, b = (i + 1) / n * PI2; g.p.push(t.x, 0, t.y, t.x + Math.cos(b) * 210, 0, t.y + Math.sin(b) * 210, t.x + Math.cos(a) * 210, 0, t.y + Math.sin(a) * 210); g.c.push(c.r * .3, c.g * .3, c.b * .3, 0, 0, 0, 0, 0, 0); } }
    grupo.add(m); altos.push({ t, m });
  }
  if (baixos.p.length) { const m = new T.Mesh(baixos.geo(), fosco()); m.castShadow = m.receiveShadow = true; grupo.add(m); }
  if (postes.p.length) camada(postes, aceso({ blending: T.AdditiveBlending, depthTest: false, depthWrite: false, transparent: false }));
  // pórtico da largada
  { const q = E[0], m = new Modelo(), z = 14, n = (LARGURA + 60) / z; for (const d of [-1, 1]) m.por(tubo(6, 8, 150, 8), '#fff6e6', [0, 75, d * (W + 30)]); for (let i = 0; i < Math.floor(n); i++) for (let j = 0; j < 2; j++) m.por(caixa(5, z, z), (i + j) % 2 ? '#ffffff' : '#17132b', [0, 128 + j * z, (i + .5) * z - (LARGURA + 60) / 2]); const g = new T.Mesh(m.geo(), fosco()); g.position.set(q.x, 0, q.y); g.rotation.y = -Math.atan2(q.ty, q.tx); g.castShadow = true; grupo.add(g); altos.push({ t: { x: q.x, y: q.y, r: 40 }, m: g, portico: true }); }

  // horizonte e céu
  const longe = new Modelo(), nevoa = new T.Color(k.ceu[1]), cor = (c, f) => '#' + new T.Color(c).lerp(nevoa, f).getHexString();
  for (let i = 0; i < 54; i++) {
    const a = i / 54 * PI2 + s() * .08, R = 7200 + s() * 1800, x = L / 2 + Math.cos(a) * R, z = A / 2 + Math.sin(a) * R, h = 500 + s() * 900, l = 500 + s() * 500;
    if (pista.id === 'cidade') { longe.por(caixa(l * .6, h * 1.5, l * .6), cor('#2b3170', .25 + s() * .2), [x, h * .6, z], [0, s() * 3, 0]); }
    else if (pista.id === 'neve') longe.por(cone(l * 1.6, h * 1.7, 5), cor('#7d9cc0', .35 + s() * .2), [x, h * .7, z], [0, s() * 3, 0]).por(cone(l * .7, h * .75, 5), '#ffffff', [x, h * 1.2, z], [0, s() * 3, 0]);
    else if (pista.id === 'deserto') longe.por(tubo(l * .7, l * 1.1, h * 1.1, 7), cor(i % 2 ? '#c4623a' : '#a84e30', .3 + s() * .2), [x, h * .4, z], [0, s() * 3, 0]);
    else if (i % 3 === 0) longe.por(bola(l, 1), cor('#3f9f6e', .35), [x, -60, z], [0, 0, 0], [1.9, .42, 1.3]);
  }
  const lm = new T.Mesh(longe.geo(), aceso({ fog: false })); lm.frustumCulled = false; grupo.add(lm);
  const ceu = new T.SphereGeometry(15000, 24, 16), ca = [], topo = new T.Color(k.ceu[0]), c = new T.Color(); for (let i = 0; i < ceu.attributes.position.count; i++) { const y = ceu.attributes.position.getY(i) / 15000; c.copy(nevoa).lerp(topo, Math.max(0, Math.min(1, y * 2.6))); ca.push(c.r, c.g, c.b); }
  ceu.setAttribute('color', new T.Float32BufferAttribute(ca, 3)); const cm = new T.Mesh(ceu, aceso({ side: T.BackSide, fog: false, depthTest: false, depthWrite: false })); cm.renderOrder = -200; cm.frustumCulled = false; grupo.add(cm);
  const nuvens = new Modelo(); for (let i = 0; i < 16; i++) { const a = s() * PI2, x = Math.cos(a) * 9000, z = Math.sin(a) * 9000, y = 1900 + s() * 1800; if (k.noite) nuvens.por(bola(24 + s() * 22, 0), '#fff6e6', [x, y + s() * 1500, z]); else for (let j = 0; j < 4; j++) nuvens.por(bola(330 - j * 40, 1), '#ffffff', [x - Math.sin(a) * (j - 1.5) * 330, y + (j % 2) * 90, z + Math.cos(a) * (j - 1.5) * 330], [0, 0, 0], [1, .5, 1]); }
  if (k.noite) nuvens.por(bola(520, 2), '#fff3cf', [6200, 4000, -7000]); const nm = new T.Mesh(nuvens.geo(), aceso({ fog: false })); nm.frustumCulled = false; grupo.add(nm);
  return { grupo, altos, ceu: cm, nuvens: nm, cor: k };
}
