// Os bichos: carrega as malhas e dá vida a elas. Há dois tipos: os esculpidos em partes (fonte/esculpir.py)
// e os de pele inteira, feitos no Tripo e preparados por fonte/vestir.py (na ficha, têm `pele`).
// Cada um tem a origem no chão, sob a cadeira, e olha para +z. A esquerda dele é +x.
import * as T from './three.js';

export const LISTA = ['caramelo', 'capivara', 'tucano', 'jacare', 'onca', 'boto'];
export const NOMES = { caramelo: 'Caramelo', capivara: 'Capivara', tucano: 'Tucano', jacare: 'Jacaré', onca: 'Onça', boto: 'Boto' };
const V = (x, y, z) => new T.Vector3(x, y, z), mist = (a, b, t) => a + (b - a) * t;
const base = new URL('./bichos/', import.meta.url);
let meta; const prontos = new Map();

// ---- material: cor e sombra de contato vêm nos vértices; a borda recebe um pouco da luz do fundo
// rolo: { mapa, y0, y1, u0, v0, uw, vh }: estampa enrolada em volta do eixo y (roupa e braços)
export function pelo(extra = {}, rolo) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .78, envMapIntensity: .55, ...extra });
  if (rolo) m.customProgramCacheKey = () => 'rolo';
  m.onBeforeCompile = s => {
    if (rolo) {
      s.uniforms.rolo = { value: rolo.mapa }; s.uniforms.faixa = { value: new T.Vector2(rolo.y0, rolo.y1) }; s.uniforms.lugar = { value: rolo.uv };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc; uniform sampler2D rolo; uniform vec2 faixa; uniform vec4 lugar;').replace('#include <color_fragment>', `
        vec2 rv = vec2(atan(vLoc.x, vLoc.z) / 6.2831853 + .5, (vLoc.y - faixa.x) / (faixa.y - faixa.x)); vec3 est = textureLod(rolo, lugar.xy + clamp(rv, .004, .996) * lugar.zw, 0.).rgb; diffuseColor.rgb = est;`);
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
    if (m.pele) return { m, pele: pele(m, b, im), geos: Array(6).fill(VAZIA), rolos: [] };
    const rolos = [null, null, [-.07, .56, 0, 0, .8, 1], [-.31, .08, .8, .6, .2, .4], [-.28, .07, .8, .2, .2, .4]].map(r => r && pelo({ roughness: .85 }, { mapa: tx, y0: r[0], y1: r[1], uv: new T.Vector4(...r.slice(2)) }));
    const geos = m.partes.map(([ini, nv, ni, x, y, z, esc]) => {
      const q = new Uint16Array(b, ini, nv * 3), p = new Float32Array(nv * 3); for (let i = 0; i < nv; i++) { p[i * 3] = q[i * 3] / 65535 * esc + x; p[i * 3 + 1] = q[i * 3 + 1] / 65535 * esc + y; p[i * 3 + 2] = q[i * 3 + 2] / 65535 * esc + z; }
      let o = ini + nv * 6; o += -o & 3; const n4 = new Int8Array(b, o, nv * 4), n = new Int8Array(nv * 3); for (let i = 0; i < nv; i++) n.set(n4.subarray(i * 4, i * 4 + 3), i * 3); o += nv * 4;
      const cor8 = new Uint8Array(b, o, nv * 4), cor = new Float32Array(nv * 4), c = new T.Color(); for (let i = 0; i < nv; i++) { c.setRGB(cor8[i * 4] / 255, cor8[i * 4 + 1] / 255, cor8[i * 4 + 2] / 255, T.SRGBColorSpace); cor.set([c.r, c.g, c.b, cor8[i * 4 + 3] / 255], i * 4); } o += nv * 4;
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(n, 3, true)); g.setAttribute('color', new T.BufferAttribute(cor, 4)); g.setIndex(new T.BufferAttribute(new Uint16Array(b, o, ni), 1)); g.computeBoundingSphere(); return g;
    });
    return { m, geos, rolos };
  })().catch(e => { prontos.delete(nome); throw e; }));
  return prontos.get(nome);
}
// ---- pele inteira: uma malha só, que segue os mesmos grupos do corpo, da cabeça e dos braços
const VAZIA = new T.BufferGeometry(); for (const [n, k] of [['position', 3], ['normal', 3], ['color', 4]]) VAZIA.setAttribute(n, new T.BufferAttribute(new Float32Array(k * 3), k));
function pele(m, b, im) {
  const [nv, ni, np, x, y, z, esc] = m.pele; let o = 0; const ler = (A, n) => { const a = new A(b, o, n); o += a.byteLength; o += -o & 3; return a; }, at = (a, n, norma) => new T.BufferAttribute(a, n, norma);
  const pos = q => { const p = new Float32Array(q.length), c = [x, y, z]; for (let i = 0; i < p.length; i++) p[i] = q[i] / 65535 * esc + c[i % 3]; return at(p, 3); };
  const g = new T.BufferGeometry(), l = new T.BufferGeometry(); g.setAttribute('position', pos(ler(Uint16Array, nv * 3))); g.setAttribute('uv', at(ler(Uint16Array, nv * 2), 2, true)); g.setAttribute('normal', at(ler(Int8Array, nv * 4), 4, true)); const J = ler(Uint8Array, nv * 4); g.setAttribute('skinIndex', at(J, 4)); g.setAttribute('skinWeight', at(ler(Uint8Array, nv * 4), 4, true)); const I = ler(Uint16Array, ni); g.setIndex(at(I, 1));
  l.setAttribute('position', pos(ler(Uint16Array, np * 3))); const e = ler(Int16Array, np * 2); l.setAttribute('olho', at(Float32Array.from(e, v => v / 16000), 2)); l.setAttribute('normal', at(ler(Int8Array, np * 4), 4, true));
  const so = [], bracinho = i => J[i * 4] > 2 && J[i * 4] < 9; for (let i = 0; i < ni; i += 3) if (bracinho(I[i]) && bracinho(I[i + 1]) && bracinho(I[i + 2])) so.push(I[i], I[i + 1], I[i + 2]);
  const bracos = new T.BufferGeometry(); for (const n in g.attributes) bracos.setAttribute(n, g.attributes[n]); bracos.setIndex(so);
  const t = new T.CanvasTexture(im); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; const mat = new T.MeshStandardMaterial({ map: t, roughness: .82, envMapIntensity: .55 });
  mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', 'float borda = pow(1. - saturate(dot(normalize(vViewPosition), normal)), 3.); reflectedLight.indirectDiffuse += diffuseColor.rgb * borda * vec3(.3, .22, .45);'); };
  return { g, l, bracos, mat };
}
// Prende a pele aos braços e, se houver, ao resto do corpo: [corpo, cabeça, queixo, testa esquerda, testa direita].
function vestir(d, be, bd, pai, resto) {
  const o = new T.Object3D(), inv = [], osso = (de, ate, f, l, k) => { const p = d.m.juntas[de], a = V(p[0] * l, p[1], p[2]), q = d.m.juntas[ate], b = V(q[0] * l, q[1], q[2]).sub(a); apontar(o, b, f); o.position.copy(a); o.updateMatrix(); inv.push(new T.Matrix4().makeScale(1, k ? k / b.length() : 1, 1).multiply(o.matrix.clone().invert())); }, ponto = (y, z) => new T.Matrix4().makeTranslation(0, -y, -z);
  const ossos = [be.sup, be.inf, be.mao, bd.sup, bd.inf, bd.mao]; for (const l of [1, -1]) { const palma = V(-.7 * l, -.7, 0); osso(0, 1, V(0, 0, 1), l, BR); osso(1, 2, palma, l, AB); osso(2, 3, palma, l); }
  const [e, t] = d.m.eixo, m = new T.SkinnedMesh(resto ? d.pele.g : d.pele.bracos, d.pele.mat); m.frustumCulled = false; m.castShadow = m.receiveShadow = !!resto; pai.add(m);
  if (resto) { ossos.unshift(...resto.slice(0, 3)); inv.unshift(ponto(QUADRIL, 0), ponto(PESCOCO, 0), ponto(PESCOCO + e, t)); ossos.push(resto[3], resto[4]); inv.push(ponto(PESCOCO, 0), ponto(PESCOCO, 0)); }
  else { ossos.unshift(be.sup, be.sup, be.sup); inv.unshift(inv[0], inv[0], inv[0]); ossos.push(be.sup, be.sup); inv.push(inv[0], inv[0]); }
  m.bind(new T.Skeleton(ossos, inv), new T.Matrix4());
  for (const b of [be, bd]) { const por = b.por.bind(b), om = V(d.m.ombro[0] * b.lado, d.m.ombro[1], d.m.ombro[2]); b.por = (a, p, polo, dedos, palma) => { por(a.clone().add(om), p, polo, dedos, palma); apontar(b.inf, b.mao.position.clone().sub(b.cot), palma); }; }
}
// Só os braços, para quem olha pelos olhos do bicho: [esquerdo, direito].
export function bracos(d, pai) { const r = [new Braco(d, 1, pai), new Braco(d, -1, pai)]; if (d.pele) vestir(d, ...r, pai); return r; }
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
// Gestos que cada um pode fazer na mesa, com a duração em segundos. Nenhum tem significado: quem joga é que combina.
export const GESTOS = { piscar: 2, beijo: 2.1, copo: 2.9, amendoim: 2.9, cocar: 2.3, lingua: 2, sobrancelha: 2, bater: 1.1, ombros: 2, rir: 2.2 };
// Reações que o próprio jogo faz.
const REACOES = { ruim: 1.8, grito: 1.5, sim: 1.1, nao: 1.2 };
// Onde ficam o copo e o amendoim de cada um, no espaço do corpo.
export const COPO = [-.29, .5], PRATINHO = [.0, .45];
export function amendoim() { const g = new T.Group(), m = tinta('#d99a4e', .7); for (const y of [-.008, .009]) { const o = new T.Mesh(ESFERA, m); o.scale.set(.0115, .013, .0115); o.position.y = y; g.add(o); } return g; }
const coracao = (() => { let mt; return () => { if (!mt) { const e = document.createElement('canvas'); e.width = e.height = 128; const c = e.getContext('2d'); c.fillStyle = '#ff3d6e'; c.strokeStyle = '#fff'; c.lineWidth = 7; c.beginPath(); c.moveTo(64, 112); c.bezierCurveTo(-28, 54, 24, -8, 64, 34); c.bezierCurveTo(104, -8, 156, 54, 64, 112); c.stroke(); c.fill(); const t = new T.CanvasTexture(e); t.colorSpace = T.SRGBColorSpace; mt = t; } const s = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: mt, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false })); s.visible = false; return s; }; })();

export class Bicho {
  constructor(d, nome) {
    this.nome = nome; this.d = d; const m = d.m; this.raiz = new T.Group(); this.corpo = new T.Group(); this.corpo.position.y = QUADRIL; this.raiz.add(this.corpo);
    this.corpo.add(malha(d.geos[2], d.rolos[2])); this.cab = new T.Group(); this.cab.position.y = .5; this.cab.scale.setScalar(m.esc || 1); this.corpo.add(this.cab); this.cab.add(malha(d.geos[0]));
    this.q = new T.Group(); this.q.position.set(0, m.eixo[0], m.eixo[1]); const j = malha(d.geos[1]); j.position.copy(this.q.position).negate(); this.q.add(j); this.cab.add(this.q);
    this.olhos = [1, -1].map(l => {                                              // l 1: olho esquerdo dele
      const [x, y, z, r, iris, palp] = m.olho, g = new T.Group(); g.position.set(x * l, y, z); const bola = malha(ESFERA, new T.MeshStandardMaterial({ map: globo(iris), roughness: .12, envMapIntensity: .7 }), false); bola.scale.setScalar(r);
      const pal = tinta(palp, .8, { side: T.DoubleSide }), cima = new T.Mesh(PALPEBRA, pal), baixo = new T.Mesh(PALPEBRA, pal); cima.scale.setScalar(r * 1.09); baixo.scale.setScalar(r * 1.075); cima.castShadow = false; const cil = new T.Mesh(CILIO, tinta('#1a0f0a', .8)); cil.rotation.x = Math.PI / 2; cima.add(cil); g.add(bola, cima, baixo); this.cab.add(g); return { g, bola, cima, baixo, l };
    });
    this.sobs = [1, -1].map(l => { const [x, y, z, w, c, giro] = m.sob, o = new T.Mesh(SOB, tinta(c, .9)); o.scale.set(w * .27, w * .62, w * .3); o.position.set(x * l, y, z); o.rotation.set(-.2, l * .3, Math.PI / 2); this.cab.add(o); return { o, l, y, giro: giro * Math.PI / 180 }; });
    this.ling = new T.Mesh(ESFERA, LINGUA); this.ling.position.set(...m.ling); this.cab.add(this.ling);
    this.graos = amendoim(); this.graos.visible = false; this.cor = coracao(); this.corpo.add(this.graos, this.cor); this.bocaEm = V(0, .5 + m.ling[1] * (m.esc || 1), m.ling[2] * (m.esc || 1));
    this.be = new Braco(d, 1, this.corpo); this.bd = new Braco(d, -1, this.corpo);
    this.t = Math.random() * 20; this.yaw = this.pit = 0; this.alvo = [0, 0]; this.gesto = null; this.vis = 1; this.boca = 0; this.pisca = 2; this.humor = 0; this.fala = 0; this.pensa = false; this.joga = null; this.maoD = V(-.2, .3, .3);
    this.fan = new T.Group(); this.be.mao.add(this.fan);                         // as cartas ficam na mão esquerda
    this.raiz.traverse(o => { o.frustumCulled = false; });
  }
  fazer(g) { this.gesto = { g, t: 0, d: GESTOS[g] || REACOES[g] || 1 }; }
  olhar(yaw, pit) { this.alvo = [Math.max(-1.25, Math.min(1.25, yaw)), Math.max(-.5, Math.min(.6, pit))]; }
  // leva a mão direita até p (no espaço do corpo) e avisa no ponto em que solta a carta
  jogar(p, forte, solta) { this.joga = { p, forte, solta, t: 0 }; }
  quadro(dt) {
    const t = this.t += dt, g = this.gesto, x = g ? (g.t += dt) : 0, k = n => g?.g === n; if (g && x > g.d) this.gesto = null; const kk = 1 - Math.exp(-dt * 7);
    this.yaw += (this.alvo[0] - this.yaw) * kk; this.pit += (this.alvo[1] - this.pit) * kk;
    const resp = Math.sin(t * 1.7), grito = k('grito') ? pulso(x, .12, .8, .4) : 0, riso = k('rir') ? pulso(x, .15, 1.6, .4) : 0, bate = k('bater') ? pulso(x, .16, .05, .12) + pulso(x - .42, .12, .05, .2) : 0, bebe = k('copo') ? pulso(x - .42, .42, 1.1, .45) : 0;
    const pega = k('copo') ? pulso(x, .3, 2.15, .4) : 0, cata = k('amendoim') ? pulso(x, .3, .2, .3) : 0, lanca = k('amendoim') ? pulso(x - .5, .3, .25, .5) : 0, pesca = k('amendoim') ? pulso(x - .8, .25, .55, .25) : 0, mastiga = k('amendoim') && x > 1.62 ? pulso(x - 1.62, .05, .9, .25) : 0;
    const manda = k('beijo') ? pulso(x, .28, 1.3, .4) : 0, solta = k('beijo') ? pulso(x - .75, .25, .6, .4) : 0, coca = k('cocar') ? pulso(x, .3, 1.5, .4) : 0;
    const exibe0 = k('piscar') || k('sobrancelha') || k('lingua') || k('beijo') ? pulso(x, .2, 1.3, .35) : 0;
    this.corpo.rotation.set(.07 + exibe0 * .07 + resp * .008 + grito * .12 - riso * .1 + (this.joga ? pulso(this.joga.t, .25, .1, .4) * .13 : 0) - bebe * .1 + (pega + cata) * .06 - pesca * .06, this.yaw * .16, Math.sin(t * .6) * .012); this.corpo.position.y = QUADRIL + resp * .0025 + riso * Math.abs(Math.sin(x * 15)) * .012;
    this.corpo.scale.set(1, 1 + resp * .004, 1 + resp * .008);
    const sim = k('sim') ? Math.sin(x * 13) * .16 * pulso(x, .1, .7, .3) : 0, nao = k('nao') || k('ruim') ? Math.sin(x * 12) * .22 * pulso(x, .1, .8, .4) : 0;
    this.cab.position.z = exibe0 * .018; this.cab.rotation.set(this.pit - .05 - (k('sobrancelha') ? pulso(x, .1, 1.5, .2) * .1 : 0) + sim - grito * .28 - riso * .3 + Math.sin(t * .9) * .012 - bebe * .35 - pesca * .3 + coca * .1, this.yaw * .8 + nao + exibe0 * (this.vira || 0), (this.pensa ? Math.sin(t * 1.1) * .07 : 0) + Math.sin(t * .43) * .02 + (k('piscar') ? pulso(x, .15, 1.2, .3) * .26 : 0) + manda * .12 + coca * .2 - (k('ombros') ? pulso(x, .15, 1.3, .3) * .2 : 0));
    // olhos e pálpebras
    if ((this.pisca -= dt) < -.16) this.pisca = 1.6 + Math.random() * 3.6;
    const pis = this.pisca < 0 ? 1 : 0, sono = { capivara: .3, caramelo: -.2 }[this.nome] ?? .1, zap = k('piscar') ? pulso(x, .12, .5, .12) + pulso(x - .95, .12, .5, .15) : 0;
    for (const o of this.olhos) {
      o.g.rotation.set(0, o.l * this.d.m.abre, 0); o.bola.rotation.set(Math.sin(t * .7) * .03 + this.pit * .15, -o.l * this.d.m.abre * .75 + this.yaw * .22 + Math.sin(t * .37 + 2) * .06, 0);
      const f = Math.max(pis, sono + grito * -.1 + riso * .5 + (k('beijo') ? pulso(x - .1, .15, .5, .2) : 0) + (this.humor < 0 ? .2 : 0), o.l === this.vis ? zap : -.1), a = k('sobrancelha') ? Math.max(0, f - .5 * pulso(x, .1, 1.5, .2)) : f;
      o.cima.rotation.x = mist(-.75, .98, a); o.baixo.rotation.x = Math.PI + mist(.7, -.55, Math.max(0, a - .25) / .75 + riso * .2);
    }
    const lev = k('sobrancelha') ? pulso(x, .1, .2, .12) + pulso(x - .55, .1, .2, .12) + pulso(x - 1.1, .1, .3, .2) : 0;
    for (const s of this.sobs) { s.o.position.y = s.y + lev * .034 + (s.l !== this.vis ? zap * .022 : 0) + grito * -.004 + riso * .008 + (this.pensa && s.l > 0 ? .008 : 0) - (s.l === this.vis ? zap * .012 : 0); s.o.rotation.z = Math.PI / 2 + s.l * (s.giro * .7 + grito * .4 + (this.humor < 0 ? .25 : 0) - lev * .7 - (k('ruim') ? .7 : 0)); }
    // boca, língua e bochecha
    if (this.fala > 0) this.fala -= dt; const fala = this.fala > 0 ? .25 + .25 * Math.sin(t * 21) * Math.sin(t * 13) : 0, fumo = k('lingua') ? pulso(x, .15, 1.4, .25) : 0;
    this.boca += (Math.max(grito * (.85 + .15 * Math.sin(t * 40)), riso * (.5 + .3 * Math.sin(x * 15)), fala, fumo * .42, pesca * .75, bebe * .18, mastiga * (.16 + .16 * Math.sin(t * 19)), k('ruim') ? .1 : 0) - this.boca) * (1 - Math.exp(-dt * 22)); this.q.rotation.x = this.boca * .52;
    const L = this.d.m.ling; this.ling.position.set(L[0], L[1] - .003 - this.boca * .016, L[2] - .035 + fumo * .085); this.ling.scale.set(.019 + fumo * .009, .0065 + fumo * .003, .042 + fumo * .02); this.ling.rotation.x = fumo * (.38 + .12 * Math.sin(t * 11)); this.ling.visible = this.boca > .05 || fumo > 0;
    // braços: esquerda segura as cartas, direita descansa na mesa ou joga
    const omb = k('ombros') ? (pulso(x, .15, .3, .2) + pulso(x - .8, .15, .5, .3)) * .045 : k('ruim') ? pulso(x, .2, 1, .4) * .05 : 0, desce = this.fan.visible ? 0 : .13;
    this.be.por(V(.205, .435 + omb * .7, -.01), V(.13 + resp * .002, .335 - desce, .31 + desce * .3), V(.8, -1, -.35), this.fan.visible ? V(-.62, .72, .12) : V(-.5, -.12, 1), this.fan.visible ? V(0, .32, -1) : V(0, -1, -.1));
    const m = V(-.2, .213, .36); let dedos = V(.35, -.12, 1), palma = V(0, -1, -.12);
    if (bate) m.y += bate * .16; if (k('ruim')) { m.y += omb * 3; palma = V(0, .2, -1).lerp(palma, 1 - omb * 20); }
    if (grito) { m.lerp(V(-.17, .42, .42), grito); dedos.lerp(V(.1, .25, 1), grito); }
    const j = this.joga;
    if (j) {
      j.t += dt; const sobe = pulso(j.t, .2, 0, .3), vai = pulso(j.t - .16, .24, .1, .42); if (j.t < .3) m.lerp(V(.0, .36, .3), pulso(j.t, .18, .1, .2)); m.lerp(j.p, vai); m.y += (j.forte ? .16 : .06) * sobe * (1 - vai * .5) + .035; dedos.lerp(V(.1, -.25, 1), vai);
      if (!j.foi && j.t > .4) { j.foi = true; j.solta?.(); } if (j.t > 1) this.joga = null;
    }
    const polo = V(-.8, -1, -.35), B = this.bocaEm, lx = Math.sin(this.cab.rotation.y), lz = Math.cos(this.cab.rotation.y);
    if (pega) { m.lerp(V(COPO[0] - .062, .255, COPO[1] - .055), pega); dedos.lerp(V(.35, -.02, 1), pega); palma.lerp(V(1, 0, -.35), pega); }
    if (bebe) { m.lerp(V(-.085, B.y - .055, B.z + .02), bebe); dedos.lerp(V(.35, .2, 1), bebe); palma.lerp(V(1, 0, -.3), bebe); }
    if (cata) { m.lerp(V(PRATINHO[0] - .055, .305, PRATINHO[1] - .06), cata); dedos.lerp(V(.45, -.8, .45), cata); palma.lerp(V(0, -.4, -.9), cata); }
    if (lanca) { m.lerp(V(-.17, .42 + .1 * pulso(x - .82, .12, .1, .3), .36), lanca); dedos.lerp(V(.35, .35, 1), lanca); palma.lerp(V(.1, 1, -.3), lanca); }
    if (manda) { m.lerp(V(-.1 + lx * B.z, B.y - .13, lz * (B.z + .1)), manda * (1 - solta)); dedos.lerp(V(.45, 1, -.05), manda * (1 - solta)); palma.lerp(V(.1, .1, -1), manda * (1 - solta)); }
    if (solta) { m.lerp(V(-.17, B.y - .1, .44), solta); dedos.lerp(V(-.1, .55, 1), solta); palma.lerp(V(.1, 1, -.4), solta); }
    const deu = k('ombros') ? pulso(x, .25, 1.2, .4) : 0; if (deu) { m.lerp(V(-.4, .4 + omb * .8, .2), deu); dedos.lerp(V(-.75, .15, .7), deu); palma.lerp(V(-.1, 1, .15), deu); }
    if (coca) { m.lerp(V(-.25 + Math.sin(x * 24) * .012, .83, .07), coca); dedos.lerp(V(.95, .05 + Math.sin(x * 24) * .16, -.05), coca); palma.lerp(V(.1, -1, -.1), coca); polo.lerp(V(-1, -.25, .25), coca); }
    this.maoD.lerp(m, 1 - Math.exp(-dt * (j ? 30 : 14))); this.bd.por(V(-.205, .435 + omb, -.01), this.maoD, polo, dedos, palma); this.entorna = bebe; this.bebe = k('copo') && x > .34 && x < 2.45 ? 1 : 0;
    // o amendoim sai do pratinho na mão, sobe e cai na boca; o coração sai da boca e vai para a mesa
    const a = this.graos; a.visible = k('amendoim') && x > .4 && x < 1.58; if (a.visible) { this.bd.mao.updateMatrix(); const p = V(0, -.085, .034).applyMatrix4(this.bd.mao.matrix), u = (x - .92) / .66; if (u < 0) a.position.copy(p); else { a.de ||= p; a.position.lerpVectors(a.de, V(0, B.y + .02, B.z + .01), u); a.position.y += Math.sin(u * Math.PI) * .3; } a.rotation.set(x * 9, 0, x * 7); } else a.de = null;
    const h = this.cor, u = k('beijo') ? (x - .72) / 1.3 : -1; h.visible = u > 0 && u < 1; if (h.visible) { const d = B.z + .08 + u * .32; h.position.set(lx * d + Math.sin(u * 9) * .03, B.y + .02 + u * .16, lz * d); h.rotation.set(0, (this.vira || 0) + this.yaw * .5, Math.sin(u * 9) * .2); h.scale.setScalar(.06 + .11 * suav(Math.min(1, u * 2))); h.material.opacity = Math.min(1, (1 - u) * 4); }
  }
}
export async function criar(nome) { const d = await carregar(nome); d.m.abre ??= { capivara: .75, tucano: .85, boto: .8, jacare: .35 }[nome] ?? .2; return d.pele ? new BichoPele(d, nome) : new Bicho(d, nome); }

// Os olhos, as pálpebras e as sobrancelhas do Bicho ficam escondidos e só marcam o ritmo; aqui eles viram pele que se mexe.
class BichoPele extends Bicho {
  constructor(d, nome) {
    d.m.olho ??= [.08, .2, .1, .001, '#000000', '#000000']; d.m.sob ??= [.08, .28, .1, .001, '#000000', 0]; super(d, nome); this.testa = [1, -1].map(() => { const b = new T.Group(); this.cab.add(b); return b; });
    vestir(d, this.be, this.bd, this.raiz, [this.corpo, this.cab, this.q, ...this.testa]);
    this.pal = { value: new T.Vector4() }; const pm = new T.MeshStandardMaterial({ color: d.m.palp, roughness: .85, envMapIntensity: .55, side: T.DoubleSide }); pm.onBeforeCompile = s => {
      s.uniforms.pal = this.pal; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 olho; varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = vec3(olho, position.x);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; uniform vec4 pal;').replace('#include <color_fragment>', `vec2 q = vO.z > 0. ? pal.xy : pal.zw; if (length(vO.xy) > 1.) discard; float c = sqrt(max(0., 1. - vO.x * vO.x)), alto = c * (1. - 1.74 * q.x), baixo = c * (-1. + q.y * .3);
        bool cima = q.x > .02 && vO.y > alto, embaixo = q.y > .02 && vO.y < baixo; if (!cima && !embaixo) discard; float fio = abs(vO.y - alto); diffuseColor.rgb = mix(vec3(.02, .01, .008), diffuseColor.rgb * (1. - .12 * smoothstep(.0, .5, fio)), smoothstep(.07, .13, cima ? fio : 1.));`); };
    const p = new T.Mesh(d.pele.l, pm); p.position.y = -PESCOCO; p.frustumCulled = false; this.cab.add(p); for (const o of this.olhos) o.g.visible = false; for (const s of this.sobs) s.o.visible = false;
  }
  quadro(dt) {
    super.quadro(dt); const L = x => Math.max(0, Math.min(1, x)), u = this.olhos.map(o => [L((o.cima.rotation.x + .75) / 1.73), L((Math.PI + .7 - o.baixo.rotation.x) / 1.25)]); this.pal.value.set(...u[0], ...u[1]); this.sobs.forEach((s, i) => { this.testa[i].position.y = (s.o.position.y - s.y) * this.d.m.sobe; });
  }
}
