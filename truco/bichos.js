// Os bichos: carrega as malhas esculpidas (fonte/esculpir.py) e dá vida a elas.
// Cada um tem a origem no chão, sob a cadeira, e olha para +z. A esquerda dele é +x.
import * as T from './three.js';

export const LISTA = ['caramelo', 'capivara', 'tucano', 'jacare', 'onca', 'boto'];
export const NOMES = { caramelo: 'Caramelo', capivara: 'Capivara', tucano: 'Tucano', jacare: 'Jacaré', onca: 'Onça', boto: 'Boto' };
const V = (x, y, z) => new T.Vector3(x, y, z), mist = (a, b, t) => a + (b - a) * t;
const base = new URL('./bichos/', import.meta.url);
let meta; const prontos = new Map();

// ---- material: cor e sombra de contato vêm nos vértices; a borda recebe um pouco da luz do fundo
// rolo: { mapa, y0, y1, u0, v0, uw, vh }: estampa enrolada em volta do eixo y (roupa e braços)
// frente: { mapa, x, y, w, h }: o rosto de uma imagem, projetado de frente na cabeça
export function pelo(extra = {}, rolo, frente) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .78, envMapIntensity: .55, ...extra });
  if (rolo || frente) m.customProgramCacheKey = () => rolo ? 'rolo' : 'frente';
  m.onBeforeCompile = s => {
    if (rolo) {
      s.uniforms.rolo = { value: rolo.mapa }; s.uniforms.faixa = { value: new T.Vector2(rolo.y0, rolo.y1) }; s.uniforms.lugar = { value: rolo.uv };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc; uniform sampler2D rolo; uniform vec2 faixa; uniform vec4 lugar;').replace('#include <color_fragment>', `
        vec2 rv = vec2(atan(vLoc.x, vLoc.z) / 6.2831853 + .5, (vLoc.y - faixa.x) / (faixa.y - faixa.x)); vec3 est = textureLod(rolo, lugar.xy + clamp(rv, .004, .996) * lugar.zw, 0.).rgb; diffuseColor.rgb = est;`);
    }
    if (frente) {
      s.uniforms.rosto = { value: frente.mapa }; s.uniforms.lugar = { value: frente.uv };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc; varying vec3 vNor;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc = position; vNor = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc; varying vec3 vNor; uniform sampler2D rosto; uniform vec4 lugar;').replace('#include <color_fragment>', `#include <color_fragment>
        vec3 deFrente = texture2D(rosto, (vLoc.xy - lugar.xy) / lugar.zw).rgb; float dentro = smoothstep(.16, .22, vColor.g / max(vColor.r, .001));
        diffuseColor.rgb = mix(diffuseColor.rgb, deFrente, smoothstep(.1, .45, normalize(vNor).z) * dentro * smoothstep(-.06, .0, vLoc.z) * smoothstep(.03, .06, vLoc.y) * smoothstep(.8, .55, vNor.y * step(vLoc.y, .13)));`);
    }
    s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', `
      float ao = vColor.a; reflectedLight.indirectDiffuse *= ao; reflectedLight.directDiffuse *= mix(.5, 1., ao); reflectedLight.indirectSpecular *= ao; reflectedLight.directSpecular *= ao;
      float borda = pow(1. - saturate(dot(normalize(vViewPosition), normal)), 3.); reflectedLight.indirectDiffuse += diffuseColor.rgb * borda * ao * vec3(.3, .22, .45);`);
  };
  return m;
}
const PELO = pelo(), tinta = (cor, rough = .6, extra = {}) => new T.MeshStandardMaterial({ color: cor, roughness: rough, envMapIntensity: .6, ...extra });
const ESFERA = new T.SphereGeometry(1, 24, 18), PALPEBRA = new T.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), CILIO = new T.TorusGeometry(1, .045, 8, 40), SOB = new T.CapsuleGeometry(1, 2, 4, 10), LINGUA = tinta('#e0586c', .35);

// O globo do olho: íris, pupila e brilho pintados numa imagem, com a frente em +z.
function globo(iris) {
  const e = document.createElement('canvas'); e.width = 1024; e.height = 512; const c = e.getContext('2d'), k = 512 / 180, X = 256, Y = 256, disco = (r, cor, x = X, y = Y) => { c.fillStyle = cor; c.beginPath(); c.arc(x, y, r * k, 0, 7); c.fill(); }; c.fillStyle = '#fbf8f0'; c.fillRect(0, 0, 1024, 512);
  const g = c.createRadialGradient(X, Y, 14 * k, X, Y, 37 * k), cor = new T.Color(iris); g.addColorStop(0, '#' + cor.clone().multiplyScalar(1.7).getHexString()); g.addColorStop(.8, iris); g.addColorStop(1, '#' + cor.clone().multiplyScalar(.3).getHexString()); disco(37, g);
  c.globalAlpha = .25; c.lineWidth = 2; for (let i = 0; i < 60; i++) { const a = i * 2.399, s = Math.sin(i * 7) * 5; c.strokeStyle = i % 2 ? '#ffffff' : '#000000'; c.beginPath(); c.moveTo(X + Math.cos(a) * 20 * k, Y + Math.sin(a) * 20 * k); c.lineTo(X + Math.cos(a) * (30 + s) * k, Y + Math.sin(a) * (30 + s) * k); c.stroke(); } c.globalAlpha = 1;
  disco(20, '#0b0807'); disco(6.5, '#ffffff', X + 11 * k, Y - 13 * k); c.globalAlpha = .5; disco(3, '#ffffff', X - 10 * k, Y + 12 * k); const t = new T.CanvasTexture(e); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
export async function carregar(nome) {
  if (!prontos.has(nome)) prontos.set(nome, (async () => {
    meta ||= fetch(new URL('bichos.json', base)).then(r => r.json());
    const img = u => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = new URL(u, base).href; });
    const [m, b, im] = await Promise.all([meta.then(x => x[nome]), fetch(new URL(nome + '.bin', base)).then(r => { if (!r.ok) throw new Error('bicho ' + nome); return r.arrayBuffer(); }), img(nome + '.webp')]);
    const tx = new T.CanvasTexture(im); tx.colorSpace = T.SRGBColorSpace; tx.minFilter = T.LinearFilter; tx.generateMipmaps = false;
    const rolos = [null, null, [-.07, .56, 0, 0, .8, 1], [-.31, .08, .8, .6, .2, .4], [-.28, .07, .8, .2, .2, .4]].map(r => r && pelo({ roughness: .85 }, { mapa: tx, y0: r[0], y1: r[1], uv: new T.Vector4(...r.slice(2)) }));
    const geos = m.partes.map(([ini, nv, ni, x, y, z, esc]) => {
      const q = new Uint16Array(b, ini, nv * 3), p = new Float32Array(nv * 3); for (let i = 0; i < nv; i++) { p[i * 3] = q[i * 3] / 65535 * esc + x; p[i * 3 + 1] = q[i * 3 + 1] / 65535 * esc + y; p[i * 3 + 2] = q[i * 3 + 2] / 65535 * esc + z; }
      let o = ini + nv * 6; o += -o & 3; const n4 = new Int8Array(b, o, nv * 4), n = new Int8Array(nv * 3); for (let i = 0; i < nv; i++) n.set(n4.subarray(i * 4, i * 4 + 3), i * 3); o += nv * 4;
      const cor8 = new Uint8Array(b, o, nv * 4), cor = new Float32Array(nv * 4), c = new T.Color(); for (let i = 0; i < nv; i++) { c.setRGB(cor8[i * 4] / 255, cor8[i * 4 + 1] / 255, cor8[i * 4 + 2] / 255, T.SRGBColorSpace); cor.set([c.r, c.g, c.b, cor8[i * 4 + 3] / 255], i * 4); } o += nv * 4;
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(n, 3, true)); g.setAttribute('color', new T.BufferAttribute(cor, 4)); g.setIndex(new T.BufferAttribute(new Uint16Array(b, o, ni), 1)); g.computeBoundingSphere(); return g;
    });
    let rosto = PELO; if (m.frente) { const f = new T.CanvasTexture(await img(nome + '-rosto.webp')); f.colorSpace = T.SRGBColorSpace; f.anisotropy = 8; rosto = pelo({ roughness: .8 }, null, { mapa: f, uv: new T.Vector4(...m.frente) }); }
    return { m, geos, rolos, rosto };
  })().catch(e => { prontos.delete(nome); throw e; }));
  return prontos.get(nome);
}
const malha = (g, m = PELO, sombra = true) => { const x = new T.Mesh(g, m); x.castShadow = x.receiveShadow = sombra; return x; };

// Gira o objeto para que -y dele aponte para d e +z fique o mais perto possível de f.
const mx = new T.Matrix4(), ex = V(), ey = V(), ez = V();
export function apontar(o, d, f) { ey.copy(d).normalize().negate(); ez.copy(f).addScaledVector(ey, -f.dot(ey)).normalize(); ex.crossVectors(ey, ez); mx.makeBasis(ex, ey, ez); o.quaternion.setFromRotationMatrix(mx); }

const BR = .25, AB = .235;
export class Braco {                                                             // lado: 1 esquerdo, -1 direito
  constructor(d, lado, pai) {
    this.lado = lado; this.sup = malha(d.geos[3], d.rolos[3]); this.inf = malha(d.geos[4], d.rolos[4]); this.mao = new T.Group(); const m = malha(d.geos[5]); if (lado < 0) m.scale.x = -1; this.mao.add(m); pai.add(this.sup, this.inf, this.mao);
    this.cot = V(); this.d = V(); this.e = V();
  }
  // ombro, pulso, para onde o cotovelo cai, direção dos dedos, para onde olha a palma
  por(ombro, pulso, polo, dedos, palma) {
    const d = this.d.copy(pulso).sub(ombro); let L = d.length(); const M = BR + AB - .004; if (L > M) { d.multiplyScalar(M / L); L = M; } d.normalize();
    const a = Math.acos(Math.max(-1, Math.min(1, (BR * BR + L * L - AB * AB) / (2 * BR * L)))), e = this.e.copy(polo).addScaledVector(d, -polo.dot(d)).normalize();
    this.cot.copy(ombro).addScaledVector(d, Math.cos(a) * BR).addScaledVector(e, Math.sin(a) * BR); const fim = ez.clone().copy(ombro).addScaledVector(d, L);
    this.sup.position.copy(ombro); const f1 = V(0, 0, 1); apontar(this.sup, this.cot.clone().sub(ombro), f1); this.inf.position.copy(this.cot); apontar(this.inf, fim.clone().sub(this.cot), f1);
    this.mao.position.copy(fim); apontar(this.mao, dedos, palma);
  }
}

const suav = t => t * t * (3 - 2 * t), pulso = (t, sobe, fica, desce) => t < 0 ? 0 : t < sobe ? suav(t / sobe) : t < sobe + fica ? 1 : t < sobe + fica + desce ? 1 - suav((t - sobe - fica) / desce) : 0;
export const QUADRIL = .6, PESCOCO = QUADRIL + .5;
// Sinais do truco e outros gestos: duração de cada um em segundos.
export const GESTOS = { zap: 2, copas: 2, espadilha: 2.2, picafumo: 2, tres: 2, ruim: 1.8, rir: 2.2, bater: 1.1, brinde: 2.6, grito: 1.5, sim: 1.1, nao: 1.2 };

export class Bicho {
  constructor(d, nome) {
    this.nome = nome; this.d = d; const m = d.m; this.raiz = new T.Group(); this.corpo = new T.Group(); this.corpo.position.y = QUADRIL; this.raiz.add(this.corpo);
    this.corpo.add(malha(d.geos[2], d.rolos[2])); this.cab = new T.Group(); this.cab.position.y = .5; this.cab.scale.setScalar(m.esc || 1); this.corpo.add(this.cab); this.cab.add(malha(d.geos[0], d.rosto));
    this.q = new T.Group(); this.q.position.set(0, m.eixo[0], m.eixo[1]); const j = malha(d.geos[1], d.rosto); j.position.copy(this.q.position).negate(); this.q.add(j); this.cab.add(this.q);
    this.olhos = [1, -1].map(l => {                                              // l 1: olho esquerdo dele
      const [x, y, z, r, iris, palp] = m.olho, g = new T.Group(); g.position.set(x * l, y, z); const bola = malha(ESFERA, new T.MeshStandardMaterial({ map: globo(iris), roughness: .12, envMapIntensity: .7 }), false); bola.scale.setScalar(r);
      const pal = tinta(palp, .8, { side: T.DoubleSide }), cima = new T.Mesh(PALPEBRA, pal), baixo = new T.Mesh(PALPEBRA, pal); cima.scale.setScalar(r * 1.09); baixo.scale.setScalar(r * 1.075); cima.castShadow = false; const cil = new T.Mesh(CILIO, tinta('#1a0f0a', .8)); cil.rotation.x = Math.PI / 2; cima.add(cil); g.add(bola, cima, baixo); this.cab.add(g); return { g, bola, cima, baixo, l };
    });
    this.sobs = [1, -1].map(l => { const [x, y, z, w, c, giro] = m.sob, o = new T.Mesh(SOB, tinta(c, .9)); o.scale.set(w * .27, w * .62, w * .3); o.position.set(x * l, y, z); o.rotation.set(-.2, l * .3, Math.PI / 2); this.cab.add(o); return { o, l, y, giro: giro * Math.PI / 180 }; });
    this.ling = new T.Mesh(ESFERA, LINGUA); this.ling.position.set(...m.ling); this.cab.add(this.ling);
    this.boch = new T.Mesh(ESFERA, tinta(m.boch[4], .8)); this.boch.position.set(m.boch[0], m.boch[1], m.boch[2]); this.cab.add(this.boch);
    this.be = new Braco(d, 1, this.corpo); this.bd = new Braco(d, -1, this.corpo);
    this.t = Math.random() * 20; this.yaw = this.pit = 0; this.alvo = [0, 0]; this.gesto = null; this.vis = 1; this.boca = 0; this.pisca = 2; this.humor = 0; this.fala = 0; this.pensa = false; this.joga = null; this.maoD = V(-.2, .3, .3);
    this.fan = new T.Group(); this.be.mao.add(this.fan);                         // as cartas ficam na mão esquerda
    this.raiz.traverse(o => { o.frustumCulled = false; });
  }
  fazer(g) { this.gesto = { g, t: 0, d: GESTOS[g] || 1 }; }
  olhar(yaw, pit) { this.alvo = [Math.max(-1.25, Math.min(1.25, yaw)), Math.max(-.5, Math.min(.6, pit))]; }
  // leva a mão direita até p (no espaço do corpo) e avisa no ponto em que solta a carta
  jogar(p, forte, solta) { this.joga = { p, forte, solta, t: 0 }; }
  quadro(dt) {
    const t = this.t += dt, g = this.gesto, x = g ? (g.t += dt) : 0, k = n => g?.g === n; if (g && x > g.d) this.gesto = null; const kk = 1 - Math.exp(-dt * 7);
    this.yaw += (this.alvo[0] - this.yaw) * kk; this.pit += (this.alvo[1] - this.pit) * kk;
    const resp = Math.sin(t * 1.7), grito = k('grito') ? pulso(x, .12, .8, .4) : 0, riso = k('rir') ? pulso(x, .15, 1.6, .4) : 0, bate = k('bater') ? pulso(x, .16, .05, .12) + pulso(x - .42, .12, .05, .2) : 0, brinde = k('brinde') ? pulso(x, .5, 1.2, .6) : 0;
    const exibe0 = k('zap') || k('copas') || k('espadilha') || k('picafumo') ? pulso(x, .2, 1.3, .35) : 0;
    this.corpo.rotation.set(.07 + exibe0 * .07 + resp * .008 + grito * .12 - riso * .1 + (this.joga ? pulso(this.joga.t, .25, .1, .4) * .13 : 0) - brinde * .1, this.yaw * .16, Math.sin(t * .6) * .012); this.corpo.position.y = QUADRIL + resp * .0025 + riso * Math.abs(Math.sin(x * 15)) * .012;
    this.corpo.scale.set(1, 1 + resp * .004, 1 + resp * .008);
    const sim = k('sim') ? Math.sin(x * 13) * .16 * pulso(x, .1, .7, .3) : 0, nao = k('nao') || k('ruim') ? Math.sin(x * 12) * .22 * pulso(x, .1, .8, .4) : 0;
    this.cab.position.z = exibe0 * .018; this.cab.rotation.set(this.pit - .05 - (k('copas') ? pulso(x, .1, 1.5, .2) * .1 : 0) + sim - grito * .28 - riso * .3 + Math.sin(t * .9) * .012 - brinde * .35, this.yaw * .8 + nao + exibe0 * (this.vira || 0), (this.pensa ? Math.sin(t * 1.1) * .07 : 0) + Math.sin(t * .43) * .02 + (k('zap') ? pulso(x, .15, 1.2, .3) * .26 : 0) - (k('tres') ? pulso(x, .15, 1.3, .3) * .2 : 0) + (k('espadilha') ? pulso(x, .2, 1.4, .3) * -.16 : 0));
    // olhos e pálpebras
    if ((this.pisca -= dt) < -.16) this.pisca = 1.6 + Math.random() * 3.6;
    const pis = this.pisca < 0 ? 1 : 0, sono = { capivara: .3, caramelo: -.2 }[this.nome] ?? .1, zap = k('zap') ? pulso(x, .12, .5, .12) + pulso(x - .95, .12, .5, .15) : 0;
    for (const o of this.olhos) {
      o.g.rotation.set(0, o.l * this.d.m.abre, 0); o.bola.rotation.set(Math.sin(t * .7) * .03 + this.pit * .15, -o.l * this.d.m.abre * .75 + this.yaw * .22 + Math.sin(t * .37 + 2) * .06, 0);
      const f = Math.max(pis, sono + grito * -.1 + riso * .5 + (this.humor < 0 ? .2 : 0), o.l === this.vis ? zap : -.1), a = k('copas') ? Math.max(0, f - .5 * pulso(x, .1, 1.5, .2)) : f;
      o.cima.rotation.x = mist(-.75, .98, a); o.baixo.rotation.x = Math.PI + mist(.7, -.55, Math.max(0, a - .25) / .75 + riso * .2);
    }
    const lev = k('copas') ? pulso(x, .1, .2, .12) + pulso(x - .55, .1, .2, .12) + pulso(x - 1.1, .1, .3, .2) : 0;
    for (const s of this.sobs) { s.o.position.y = s.y + lev * .034 + (s.l !== this.vis ? zap * .022 : 0) + grito * -.004 + riso * .008 + (this.pensa && s.l > 0 ? .008 : 0) - (s.l === this.vis ? zap * .012 : 0); s.o.rotation.z = Math.PI / 2 + s.l * (s.giro * .7 + grito * .4 + (this.humor < 0 ? .25 : 0) - lev * .7 - (k('ruim') ? .7 : 0)); }
    // boca, língua e bochecha
    if (this.fala > 0) this.fala -= dt; const fala = this.fala > 0 ? .25 + .25 * Math.sin(t * 21) * Math.sin(t * 13) : 0, fumo = k('picafumo') ? pulso(x, .15, 1.4, .25) : 0;
    this.boca += (Math.max(grito * (.85 + .15 * Math.sin(t * 40)), riso * (.5 + .3 * Math.sin(x * 15)), fala, fumo * .42, k('ruim') ? .1 : 0) - this.boca) * (1 - Math.exp(-dt * 22)); this.q.rotation.x = this.boca * .52;
    const L = this.d.m.ling; this.ling.position.set(L[0], L[1] - .003 - this.boca * .016, L[2] - .035 + fumo * .085); this.ling.scale.set(.019 + fumo * .009, .0065 + fumo * .003, .042 + fumo * .02); this.ling.rotation.x = fumo * (.38 + .12 * Math.sin(t * 11)); this.ling.visible = this.boca > .05 || fumo > 0;
    const bo = k('espadilha') ? pulso(x, .2, 1.4, .3) : 0, rb = this.d.m.boch[3]; this.boch.visible = bo > .01; this.boch.scale.setScalar(rb * (.6 + .72 * bo + .1 * Math.sin(t * 7) * bo)); this.boch.position.x = this.vis * (this.d.m.boch[0] + bo * .004);
    // braços: esquerda segura as cartas, direita descansa na mesa ou joga
    const omb = k('tres') ? (pulso(x, .15, .3, .2) + pulso(x - .8, .15, .5, .3)) * .085 : k('ruim') ? pulso(x, .2, 1, .4) * .05 : 0, desce = this.fan.visible ? 0 : .13;
    this.be.por(V(.205, .435 + (k('ruim') ? omb : 0), -.01), V(.13 + resp * .002, .335 - desce, .31 + desce * .3), V(.8, -1, -.35), this.fan.visible ? V(-.62, .72, .12) : V(-.5, -.12, 1), this.fan.visible ? V(0, .32, -1) : V(0, -1, -.1));
    const m = V(-.2, .213, .36); let dedos = V(.35, -.12, 1), palma = V(0, -1, -.12);
    if (bate) m.y += bate * .16; if (k('ruim')) { m.y += omb * 3; palma = V(0, .2, -1).lerp(palma, 1 - omb * 20); }
    if (grito) { m.lerp(V(-.17, .42, .42), grito); dedos.lerp(V(.1, .25, 1), grito); }
    const j = this.joga;
    if (j) {
      j.t += dt; const sobe = pulso(j.t, .2, 0, .3), vai = pulso(j.t - .16, .24, .1, .42); if (j.t < .3) m.lerp(V(.0, .36, .3), pulso(j.t, .18, .1, .2)); m.lerp(j.p, vai); m.y += (j.forte ? .16 : .06) * sobe * (1 - vai * .5) + .035; dedos.lerp(V(.1, -.25, 1), vai);
      if (!j.foi && j.t > .4) { j.foi = true; j.solta?.(); } if (j.t > 1) this.joga = null;
    }
    if (brinde) { m.lerp(V(-.12, .56, .27), brinde); dedos.lerp(V(1, .1, .25), brinde); palma.lerp(V(.2, 0, -1), brinde); }
    this.maoD.lerp(m, 1 - Math.exp(-dt * (j ? 30 : 14))); this.bd.por(V(-.205, .435 + omb, -.01), this.maoD, V(-.8, -1, -.35), dedos, palma); this.brinde = brinde;
  }
}
export async function criar(nome) { const d = await carregar(nome); d.m.abre ??= { capivara: .75, tucano: .85, boto: .8, jacare: .35 }[nome] ?? .2; return new Bicho(d, nome); }
