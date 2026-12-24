// Peças para montar modelos 3D simples: cada modelo vira uma malha só, com a cor nos vértices.
import * as T from './three.js';
import { vestir } from './materiais.js';

export const PI2 = Math.PI * 2;
export class Modelo {
  constructor() { this.p = []; this.c = []; }
  // pos e giro: onde a peça fica; esc: escala
  por(geo, cor, pos = [0, 0, 0], giro = [0, 0, 0], esc = [1, 1, 1]) {
    const g = geo.index ? geo.toNonIndexed() : geo, a = g.attributes.position, k = new T.Color(cor), v = new T.Vector3();
    const m = new T.Matrix4().compose(new T.Vector3(...pos), new T.Quaternion().setFromEuler(new T.Euler(...giro)), new T.Vector3(...esc));
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z); this.c.push(k.r, k.g, k.b); }
    return this;
  }
  tri(cor, ...pts) { const k = new T.Color(cor); for (const p of pts) { this.p.push(...p); this.c.push(k.r, k.g, k.b); } return this; }
  quad(cor, a, b, c, d) { return this.tri(cor, a, b, c, a, c, d); }
  geo() {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals(); g.computeBoundingSphere(); return g;
  }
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
