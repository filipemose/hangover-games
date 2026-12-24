// Os carros em 3D, com a frente para +x, e os retratos usados nos painéis.
import * as T from './three.js';
import { Modelo, caixa, tubo, bola, perfil, fosco } from './formas.js';
import { SUPER, supercarro } from './supercarros.js';
import { Redoma, ceu } from './materiais.js';

export const TINTAS = ['#e8402f', '#2478e6', '#ffc61a', '#2fb457', '#ff7f1f', '#8d4bea', '#ff63ab', '#1fc4d4', '#f6f1e6', '#4a4e60'];
export const NOMES_CORES = ['Vermelho', 'Azul', 'Amarelo', 'Verde', 'Laranja', 'Roxo', 'Rosa', 'Ciano', 'Branco', 'Grafite'];
export const MODELOS = ['Fusca', 'Kombi', 'Picape', 'Caminhonete', 'Berlineta', 'Navalha', 'Bólido', 'Relâmpago', 'Imperador', 'SUV'];
// ordem na garagem, e altura do teto de cada um
export const GARAGEM = [4, 5, 6, 7, 8, 0, 1, 2, 3, 9], TETO = [30, 34, 29, 38, 23, 22, 25, 23, 24, 39];
const ESCURO = '#17132b', VIDRO = '#27405c', CREME = '#fff6e6', PRATA = '#cfd3e6', FAROL = '#fff7d6', LANTERNA = '#ff3b30', PRETO = '#262338', BORRACHA = '#14121f';

// pneu, aro com cinco raios e disco de freio; s: o lado do carro (1 ou -1). z: onde o pneu começa, do lado de dentro
export function pneu(o, x, r, z, s, larg = 6) {
  const deita = [Math.PI / 2, 0, 0], fora = z + s * larg, meio = z + s * larg / 2;
  return o.roda(x, r, meio, () => {
    o.por(tubo(r * .93, r * .93, larg, 26), BORRACHA, [x, r, meio], deita).por(tubo(r, r, larg * .72, 26), BORRACHA, [x, r, meio], deita).por(tubo(r * .74, r * .74, .4, 26), '#8f93ab', [x, r, fora], deita).por(tubo(r * .66, r * .66, .5, 22), '#3b3a52', [x, r, fora + s * .05], deita);
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5 + .3; for (const v of [-.17, .17]) o.por(caixa(r * .62, r * .1, .6), PRATA, [x + Math.cos(a + v) * r * .38, r + Math.sin(a + v) * r * .38, fora + s * .25], [0, 0, a + v * .4]); }
    o.por(tubo(r * .15, r * .15, .9, 10), PRATA, [x, r, fora + s * .3], deita);
  });
}
const feitos = new Map();
export function carro(m, cor) {
  const k = m * 10 + cor; if (feitos.has(k)) return feitos.get(k);
  const o = new Modelo(), t = TINTAS[cor], roda = (x, z, r = 6.5) => pneu(o, x, r, z - Math.sign(z) * 3, Math.sign(z), 6);
  const luzes = (x, y, z, tras) => { for (const s of [-1, 1]) o.por(bola(2.9, 2), FAROL, [x, y, z * s], [0, 0, 0], [.7, 1, 1]).por(caixa(3, 4, 5), LANTERNA, [tras, y + 1, z * s]); };
  if (m > 3 && m < 9) supercarro(o, SUPER[m - 4], t);
  else if (m === 0) {
    o.por(perfil([[-26, 5], [26, 5], [27, 10], [22, 15], [8, 17], [-17, 17], [-25, 13]], 25, 3), t).por(perfil([[-18, 15], [13, 15], [6, 26], [-8, 27], [-15, 23]], 21, 2), VIDRO).por(perfil([[-15, 23], [-9, 26], [6, 25.5], [3, 29.5], [-8, 30]], 21, 2), t);
    for (const x of [-16, 17]) for (const z of [-11, 11]) o.por(bola(9), t, [x, 9.5, z], [0, 0, 0], [1.05, .8, .6]);
    for (const x of [-16, 17]) for (const z of [-13, 13]) roda(x, z);
    o.por(caixa(3, 3, 24), '#cfd3e6', [28, 7, 0]).por(caixa(3, 3, 24), '#cfd3e6', [-27, 7, 0]); luzes(24, 13, 9, -25);
  } else if (m === 1) {
    o.por(perfil([[-28, 5], [28, 5], [30, 10], [29, 18], [-28, 18]], 28, 3), t).por(perfil([[-28, 15], [29, 15], [25, 30], [-27, 30]], 26, 2), VIDRO).por(perfil([[-28, 28], [26, 28], [23, 34], [-26, 34]], 27, 3), CREME);
    for (const x of [-12, 4]) o.por(caixa(3, 14, 26.6), CREME, [x, 23, 0]);
    o.por(caixa(1.5, 5, 20), CREME, [29.6, 9, 0]); for (const x of [-17, 18]) for (const z of [-13, 13]) roda(x, z); luzes(29.5, 14, 10, -28.5);
  } else if (m === 2) {
    o.por(perfil([[-27, 5], [26, 5], [28, 9], [25, 14.5], [10, 16.5], [-27, 16]], 26, 2.5), t).por(perfil([[-4, 14.5], [17, 14.5], [8, 25.5], [-3, 25.5]], 23, 2), VIDRO).por(perfil([[-5, 24], [9, 24], [6, 28.5], [-4, 28.5]], 23, 2), t);
    o.por(caixa(20, 1, 20), ESCURO, [-16, 16.4, 0]).por(caixa(8, 7, 8), '#c98b4e', [-20, 20, -5]).por(caixa(9, 9, 9), '#e0a563', [-11, 21, 4]).por(caixa(1.4, 3.4, 13), ESCURO, [27.4, 8, 0]);
    for (const x of [-16, 16]) for (const z of [-12, 12]) roda(x, z); luzes(26.4, 12, 9.4, -27);
  } else if (m === 3) {                                  // caminhonete: alta, cabine dupla e grade grande
    o.por(perfil([[-34, 10], [33, 10], [35, 14], [34, 22], [14, 24.5], [-34, 23.5]], 31, 2), t).por(perfil([[-9, 22], [19, 22], [11, 35], [-7, 35]], 28, 2), VIDRO).por(perfil([[-10, 33.5], [12, 33.5], [9, 38], [-8, 38]], 28, 2), t);
    for (const s of [-1, 1]) { o.por(caixa(2.4, 12, 1), t, [2, 28.5, s * 14]).por(caixa(30, 1.6, 4), PRATA, [0, 8.4, s * 15.4]).por(caixa(3, 5, 6), t, [16, 25.4, s * 17]).por(caixa(4, 6, 5), FAROL, [33.4, 19, s * 11.6]).por(caixa(1.6, 9, 5.6), ESCURO, [-34, 18.6, s * 13]).por(caixa(2.4, 7, 3.8), LANTERNA, [-34, 18.6, s * 13]); for (const x of [-22, 22]) o.por(tubo(10.4, 10.4, 1.4, 14), ESCURO, [x, 10.4, s * 15], [Math.PI / 2, 0, 0]); }
    for (const y of [15.4, 18.2, 21]) o.por(caixa(2, 1.4, 17), PRATA, [34.8, y, 0]); o.por(caixa(1.4, 9.6, 18), ESCURO, [34.4, 18, 0]).por(caixa(4, 4, 31), PRATA, [34.4, 11, 0]).por(caixa(4, 3.6, 31), PRATA, [-34.6, 11, 0]);
    o.por(caixa(21, 1, 24), ESCURO, [-22, 24.2, 0]); for (const s of [-1, 1]) o.por(tubo(1.3, 1.3, 13, 6), PRETO, [-12, 30, s * 12], [0, 0, -.25]); o.por(caixa(2.6, 2.6, 25), PRETO, [-10.4, 36, 0]);
    for (const x of [-22, 22]) for (const z of [-14, 14]) roda(x, z, 8.8);
  } else {                                               // SUV: comprido, quadrado e cheio de cromado
    o.por(perfil([[-33, 8], [31, 8], [33.5, 12], [32.5, 22], [16, 24], [-33, 24]], 31, 2), t).por(perfil([[-32, 22], [20, 22], [12, 35], [-30, 35]], 28.6, 2), VIDRO).por(perfil([[-32, 33.5], [13, 33.5], [10, 38], [-30, 38]], 29, 2), t);
    for (const s of [-1, 1]) {
      for (const [x, l] of [[-30, 5], [-14, 2.4], [2, 2.4]]) o.por(caixa(l, 13, 1), t, [x, 28.6, s * 14.2]); o.por(caixa(34, 1.3, 1.6), PRATA, [-10, 39, s * 11]).por(caixa(30, 1.6, 4), PRATA, [0, 6.8, s * 15.2]).por(caixa(48, .9, .8), PRATA, [-6, 23.4, s * 15.6]);
      o.por(caixa(3, 4.4, 5.4), t, [17, 25.4, s * 17]).por(caixa(3, 9, 3), FAROL, [32.6, 17, s * 13]).por(caixa(2, 20, 2.4), LANTERNA, [-33, 24, s * 13.6]); for (const x of [-20, 20]) o.por(tubo(9.8, 9.8, 1.4, 14), ESCURO, [x, 9.6, s * 15], [Math.PI / 2, 0, 0]);
    }
    o.por(caixa(1.6, 11, 19), PRATA, [33, 17, 0]).por(caixa(2, 9.4, 17.4), ESCURO, [33.2, 17, 0]); for (const y of [14, 16, 18, 20]) o.por(caixa(2.2, .8, 17.4), PRATA, [33.4, y, 0]); o.por(caixa(3, 3, 29), PRETO, [32.6, 9, 0]).por(caixa(3, 3.4, 30), PRETO, [-33, 9.4, 0]).por(caixa(1.4, 4, 9), CREME, [-33.4, 16, 0]).por(caixa(4, 1, 25), t, [-32.6, 37.6, 0]);
    for (const x of [-20, 20]) for (const z of [-14, 14]) roda(x, z, 8.4);
  }
  const g = o.geo(); feitos.set(k, g); return g;
}

// modelo de cada robô, misturando supercarros e os outros
export const doRobo = i => [4, 0, 5, 9, 6, 1, 7, 3, 8, 2][i % 10];

// Um desenho por carro, feito uma vez e reaproveitado nos painéis.
let estudio = null; const fotos = new Map();
export function retrato(m, cor, escala = 2) {
  const k = m * 10 + cor; let foto = fotos.get(k);
  if (!foto) {
    if (!estudio) {
      const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(432, 240, false);
      const s = new T.Scene(), sol = new T.DirectionalLight('#ffffff', 2.6), c = new T.PerspectiveCamera(17.5, 1.8, 10, 600); sol.position.set(60, 120, 90); s.add(sol, new T.HemisphereLight('#ffffff', '#8d85b3', 2));
      c.position.set(105, 72, 118); c.lookAt(0, 15, 0); 
      // o que a lataria reflete na foto: um estúdio com teto de luz
      const v = value => ({ value }), sala = new T.Scene(), abobada = new T.Mesh(new T.SphereGeometry(900, 24, 16), ceu({ meio: '#7f8fd8' }, { ceuAlto: v(new T.Color('#3b4a9a')), ceuBaixo: v(new T.Color('#8f88b8')), corSol: v(new T.Color('#fff0c4')), claro: v(1) })), chapa = (x, y, z, l, a) => { const q = new T.Mesh(new T.PlaneGeometry(l, a), new T.MeshBasicMaterial({ color: '#ffffff', side: T.DoubleSide })); q.material.color.setScalar(1.1); q.position.set(x, y, z); q.lookAt(0, 0, 0); sala.add(q); }; sala.add(abobada); chapa(0, 300, 60, 420, 120); chapa(260, 130, 200, 90, 200);
      const mat = fosco({}, 'lata'); Object.assign(mat.userData, { reflexo: v(new Redoma(r, 128).pintar(sala, 0, 0, 0)), claro: v(1), noite: v(0), corSol: v(new T.Color('#8a8068')) }); const malha = new T.Mesh(carro(m, cor), mat); s.add(malha); estudio = { r, s, c, malha };
    }
    estudio.malha.geometry = carro(m, cor); estudio.c.fov = TETO[m] > 35 ? 20.5 : 17.5; estudio.c.lookAt(0, TETO[m] / 2 + 1, 0); estudio.c.updateProjectionMatrix(); estudio.r.render(estudio.s, estudio.c);
    foto = document.createElement('canvas'); foto.width = 432; foto.height = 240; foto.getContext('2d').drawImage(estudio.r.domElement, 0, 0); fotos.set(k, foto);
  }
  const t = document.createElement('canvas'); t.width = 72 * escala; t.height = 40 * escala; t.className = 'carro'; t.setAttribute('aria-hidden', 'true');
  const c = t.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(foto, 0, 0, t.width, t.height); return t;
}
