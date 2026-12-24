// Peças para montar modelos 3D simples: cada modelo vira uma malha só, com a cor nos vértices.
import * as T from './three.js';
import { vestir } from './materiais.js';

export const PI2 = Math.PI * 2;
export class Modelo {
  constructor() { this.p = []; this.c = []; this.rodas = []; }
  // pos e giro: onde a peça fica; esc: escala
  por(geo, cor, pos = [0, 0, 0], giro = [0, 0, 0], esc = [1, 1, 1]) {
    const g = geo.index ? geo.toNonIndexed() : geo, a = g.attributes.position, k = new T.Color(cor), v = new T.Vector3();
    const m = new T.Matrix4().compose(new T.Vector3(...pos), new T.Quaternion().setFromEuler(new T.Euler(...giro)), new T.Vector3(...esc));
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z); this.c.push(k.r, k.g, k.b); }
    return this;
  }
  tri(cor, ...pts) { const k = new T.Color(cor); for (const p of pts) { this.p.push(...p); this.c.push(k.r, k.g, k.b); } return this; }
  quad(cor, a, b, c, d) { return this.tri(cor, a, b, c, a, c, d); }
  // o que faz() montar gira em volta deste centro, como uma roda; quem gira é a placa de vídeo, em materiais.js
  roda(x, y, z, faz) { const de = this.p.length / 3; faz(); this.rodas.push([de, this.p.length / 3, x, y, z]); return this; }
  // jeito: 'liso' arredonda as curvas e mantém as quinas; 'reto' deixa as faces à mostra; 'cima' ilumina tudo como o chão
  geo(jeito = 'liso') {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    if (jeito === 'reto') g.computeVertexNormals(); else g.setAttribute('normal', new T.BufferAttribute(jeito === 'cima' ? new Float32Array(this.p.length).map((_, i) => +(i % 3 === 1)) : normais(this.p), 3));
    if (this.rodas.length) { const r = new Float32Array(this.p.length); for (const [de, ate, ...c] of this.rodas) for (let i = de; i < ate; i++) r.set(c, i * 3); g.setAttribute('roda', new T.BufferAttribute(r, 3)); }
    g.computeBoundingSphere(); return g;
  }
}
// normais suaves: em cada ponto, a média das faces vizinhas que não formam quina com a face dona dele
const QUINA = Math.cos(40 / 180 * Math.PI);
function normais(p) {
  const n = p.length / 9, area = new Float32Array(n * 3), uni = new Float32Array(n * 3), saida = new Float32Array(p.length), cantos = new Map(), prox = new Int32Array(n * 3);
  let lado = 1; for (const v of p) if (Math.abs(v) > lado) lado = Math.abs(v); const e = 60000 / lado;
  for (let f = 0; f < n; f++) {
    const i = f * 9, ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, d = Math.hypot(x, y, z) || 1;
    area.set([x, y, z], f * 3); uni.set([x / d, y / d, z / d], f * 3);
    for (let j = 0; j < 3; j++) { const q = i + j * 3, k = (Math.round(p[q] * e) + 65536) * 17179869184 + (Math.round(p[q + 1] * e) + 65536) * 131072 + Math.round(p[q + 2] * e) + 65536; prox[f * 3 + j] = cantos.get(k) ?? -1; cantos.set(k, f * 3 + j); }
  }
  for (const primeiro of cantos.values()) for (let a = primeiro; a >= 0; a = prox[a]) {
    const f = Math.floor(a / 3) * 3, ux = uni[f], uy = uni[f + 1], uz = uni[f + 2]; let x = 0, y = 0, z = 0;
    for (let b = primeiro; b >= 0; b = prox[b]) { const g = Math.floor(b / 3) * 3; if (ux * uni[g] + uy * uni[g + 1] + uz * uni[g + 2] > QUINA) { x += area[g]; y += area[g + 1]; z += area[g + 2]; } }
    const d = Math.hypot(x, y, z) || 1; saida[a * 3] = x / d; saida[a * 3 + 1] = y / d; saida[a * 3 + 2] = z / d;
  }
  return saida;
}
export const caixa = (l, a, f) => new T.BoxGeometry(l, a, f);
export const tubo = (rc, rb, a, n = 8) => new T.CylinderGeometry(rc, rb, a, n);
export const cone = (r, a, n = 8) => new T.ConeGeometry(r, a, n);
export const bola = (r, d = 1) => new T.IcosahedronGeometry(r, d);
// recorte visto de lado (x, altura), com largura e cantos arredondados
export function perfil(pts, largura, canto = 2) {
  const s = new T.Shape(pts.map(p => new T.Vector2(...p)));
  const g = new T.ExtrudeGeometry(s, { depth: largura - canto * 2, bevelEnabled: true, bevelSize: canto, bevelThickness: canto, bevelOffset: -canto, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, -(largura - canto * 2) / 2); return g;
}
// tipo: o acabamento, em materiais.js
export const fosco = (o = {}, tipo = 'coisa') => vestir(new T.MeshLambertMaterial({ vertexColors: true, ...o }), tipo);
export const aceso = (o = {}) => new T.MeshBasicMaterial({ vertexColors: true, ...o });
