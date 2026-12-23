// Os carros em 3D, com a frente para +x, e os retratos usados nos painéis.
import * as T from './three.js';
import { Modelo, caixa, tubo, bola, perfil, fosco } from './formas.js';
import { SUPER, supercarro } from './supercarros.js';

export const TINTAS = ['#e8402f', '#2478e6', '#ffc61a', '#2fb457', '#ff7f1f', '#8d4bea', '#ff63ab', '#1fc4d4', '#f6f1e6', '#4a4e60'];
export const NOMES_CORES = ['Vermelho', 'Azul', 'Amarelo', 'Verde', 'Laranja', 'Roxo', 'Rosa', 'Ciano', 'Branco', 'Grafite'];
export const MODELOS = ['Fusca', 'Kombi', 'Picape', 'Esportivo', 'Berlineta', 'Navalha', 'Bólido', 'Relâmpago'];
const ESCURO = '#17132b', VIDRO = '#27405c', CREME = '#fff6e6';

const feitos = new Map();
export function carro(m, cor) {
  const k = m * 10 + cor; if (feitos.has(k)) return feitos.get(k);
  const o = new Modelo(), t = TINTAS[cor], roda = (x, z, r = 6.5) => o.por(tubo(r, r, 6, 12), ESCURO, [x, r, z], [Math.PI / 2, 0, 0]).por(tubo(r * .5, r * .5, 6.6, 8), '#cfd3e6', [x, r, z], [Math.PI / 2, 0, 0]);
  const luzes = (x, y, z, tras) => { for (const s of [-1, 1]) o.por(caixa(3, 4, 5), '#fff3b0', [x, y, z * s]).por(caixa(3, 4, 5), '#ff3b30', [tras, y + 1, z * s]); };
  if (m > 3) supercarro(o, SUPER[m - 4], t);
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
    o.por(perfil([[-29, 7], [28, 7], [30, 12], [27, 19], [-29, 19]], 28, 2.5), t).por(perfil([[-3, 17], [19, 17], [12, 30], [-2, 30]], 25, 2), VIDRO).por(perfil([[-4, 28.5], [13, 28.5], [10, 33], [-3, 33]], 25, 2), t);
    o.por(caixa(23, 1, 21), ESCURO, [-16.5, 19.2, 0]); o.por(caixa(9, 8, 9), '#c98b4e', [-21, 23, -5]).por(caixa(10, 10, 10), '#e0a563', [-11, 24, 4]);
    for (const x of [-17, 18]) for (const z of [-13, 13]) roda(x, z, 7.5); luzes(28.5, 15, 10, -29);
  } else {
    o.por(perfil([[-29, 4], [30, 4], [31, 8], [12, 14], [-28, 16]], 28, 2.5), t).por(perfil([[-16, 13], [13, 12], [2, 21], [-10, 21]], 21, 2), VIDRO).por(perfil([[-13, 19], [3, 19], [0, 23], [-9, 23]], 20, 1.5), t);
    for (const z of [-3.4, 3.4]) o.por(caixa(20, 1, 3.4), CREME, [19, 12.6, z], [0, 0, -.3]);
    for (const z of [-9, 9]) o.por(caixa(3, 7, 2), ESCURO, [-26, 18, z]); o.por(caixa(9, 2, 31), t, [-27, 22, 0], [0, 0, .12]);
    for (const x of [-18, 18]) for (const z of [-13.5, 13.5]) roda(x, z); luzes(27, 9.5, 9, -29);
  }
  const g = o.geo(); feitos.set(k, g); return g;
}

// modelo de cada robô: os superesportivos primeiro
export const doRobo = i => (i + 4) % MODELOS.length;

// Um desenho por carro, feito uma vez e reaproveitado nos painéis.
let estudio = null; const fotos = new Map();
export function retrato(m, cor, escala = 2) {
  const k = m * 10 + cor; let foto = fotos.get(k);
  if (!foto) {
    if (!estudio) {
      const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(432, 240, false);
      const s = new T.Scene(), sol = new T.DirectionalLight('#ffffff', 2.6), c = new T.PerspectiveCamera(17.5, 1.8, 10, 600); sol.position.set(60, 120, 90); s.add(sol, new T.HemisphereLight('#ffffff', '#8d85b3', 2));
      c.position.set(105, 72, 118); c.lookAt(0, 15, 0); const malha = new T.Mesh(carro(m, cor), fosco()); s.add(malha); estudio = { r, s, c, malha };
    }
    estudio.malha.geometry = carro(m, cor); estudio.r.render(estudio.s, estudio.c);
    foto = document.createElement('canvas'); foto.width = 432; foto.height = 240; foto.getContext('2d').drawImage(estudio.r.domElement, 0, 0); fotos.set(k, foto);
  }
  const t = document.createElement('canvas'); t.width = 72 * escala; t.height = 40 * escala; t.className = 'carro'; t.setAttribute('aria-hidden', 'true');
  const c = t.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(foto, 0, 0, t.width, t.height); return t;
}
