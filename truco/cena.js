// A mesa vista da minha cadeira: câmera, os três de frente, minhas mãos e as cartas.
// Lugares aqui são relativos: 0 sou eu, 1 à minha direita, 2 meu parceiro, 3 à esquerda.
import * as T from './three.js';
import { montar, reflexos, copo, pratinho, MESA } from './boteco.js';
import { criar, carregar, amendoim, Braco, COPO, PRATINHO } from './bichos.js';
import { prepararCartas, carta, virarEm, LARG, ALT } from './cartas.js';

const V = (x, y, z) => new T.Vector3(x, y, z), Q = (x, y, z, o = 'YXZ') => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, o));
const PE = [-.36, 0, .16];
const suav = t => t * t * (3 - 2 * t), limita = (x, a, b) => Math.max(a, Math.min(b, x)), CHAO = -Math.PI / 2, R = 1.03;
const lado = i => i * Math.PI / 2, ponto = (i, d, x = 0) => { const a = lado(i); return V(Math.sin(a) * d + Math.cos(a) * x, 0, Math.cos(a) * d - Math.sin(a) * x); };

export class Cena {
  constructor(tela) {
    const r = this.r = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' });
    r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
    this.cena = new T.Scene(); this.cena.background = new T.Color('#120b14'); this.cena.fog = new T.Fog('#2a1830', 3.6, 9); this.cena.environment = reflexos(r); this.cam = new T.PerspectiveCamera(60, 1, .03, 14); this.cam.rotation.order = 'YXZ'; this.cena.add(this.cam);
    prepararCartas(Math.min(8, r.capabilities.getMaxAnisotropy())); this.bar = montar(this.cena);
    this.bichos = [null, null, null, null]; this.vezes = [0, 0, 0, 0]; this.t = 0; this.mira = [0, 0]; this.giro = [0, 0]; this.vista = 0; this.treme = 0; this.nivel = Math.min(devicePixelRatio || 1, 2); this.lentos = 0;
    this.copos = [0, 1, 2, 3].map(i => { const c = copo(); this.cena.add(c); c.casa = ponto(i, i ? R - COPO[1] : .5, i ? -COPO[0] : .36).setY(MESA); c.position.copy(c.casa); return c; });
    this.pratos = [0, 1, 2, 3].map(i => { const p = pratinho(); p.position.copy(ponto(i, i ? R - PRATINHO[1] : .36, i ? -PRATINHO[0] : .42)).setY(MESA); this.cena.add(p); return p; }); this.grao = amendoim(); this.grao.visible = false; this.cena.add(this.grao);
    this.mesa = new Map(); this.minhas = []; this.voando = []; this.monte = this.fazerMonte(); this.mao = new T.Group(); this.cam.add(this.mao); this.braco = null; this.raio = new T.Raycaster(); this.sobre = -1; this.medir();
  }
  medir() {
    const w = innerWidth, h = innerHeight; this.r.setPixelRatio(this.nivel); this.r.setSize(w, h, false); const a = this.cam.aspect = w / h;
    this.emPe = a < 1; this.cam.fov = a < 1 ? 72 : a < 1.5 ? 64 : 58; this.cam.updateProjectionMatrix();
    // as minhas cartas cabem na largura e ficam acima dos botões
    const alt = Math.tan(this.cam.fov * Math.PI / 360) * .5; this.meiaL = alt * a; this.meiaA = alt;
  }
  fazerMonte() {
    const g = new T.Group(); for (let i = 0; i < 9; i++) { const c = carta(null); c.rotation.x = CHAO; c.position.y = i * .0022; c.rotation.z = Math.sin(i * 7) * .03; g.add(c); } g.visible = false; this.cena.add(g); this.vira = null; return g;
  }
  // ---- quem está na mesa
  async sentar(i, nome) {
    const v = ++this.vezes[i];
    if (i === 0) {
      if (this.meuBicho === nome) return; const d = nome && await carregar(nome); if (v !== this.vezes[i]) return; this.meuBicho = nome;
      if (this.braco) { this.mao.remove(this.gb); } if (!d) { this.braco = null; return; }
      const g = this.gb = new T.Group(); g.rotation.y = Math.PI; this.mao.add(g); this.braco = [new Braco(d, 1, g), new Braco(d, -1, g)]; g.traverse(o => { o.frustumCulled = false; o.castShadow = false; }); this.puxa = 0; return;
    }
    const ja = this.bichos[i]; if ((ja?.nome || null) === (nome || null)) return;
    const b = nome ? await criar(nome) : null; if (v !== this.vezes[i]) return;
    if (ja) this.cena.remove(ja.raiz); this.bichos[i] = b; if (!b) return;
    b.raiz.position.copy(ponto(i, R)); b.raiz.rotation.y = lado(i) + Math.PI; b.vis = i === 3 ? -1 : 1; b.vira = [0, .55, 0, -.55][i]; b.leque = [-1, 0, 1].map(k => { const c = carta(null); c.scale.setScalar(.92); c.position.set(k * .034 + .012, -.115 + Math.abs(k) * -.004, .048 - k * .003); c.rotation.set(Math.PI + .1, 0, 0); const g = new T.Group(); g.position.set(0, 0, 0); c.rotation.z = Math.PI * 0 + k * .2; b.fan.add(c); return c; }); b.fan.rotation.z = .62; b.fan.visible = false; this.cena.add(b.raiz);
  }
  cartasDe(i, n) { const b = this.bichos[i]; if (!b) return; b.fan.visible = n > 0; b.leque.forEach((c, k) => { c.visible = k < n; }); }

  // ---- cartas
  limpar() { for (const c of this.mesa.values()) this.cena.remove(c); this.mesa.clear(); for (const c of this.minhas) this.mao.remove(c); this.minhas = []; this.voando = []; if (this.vira) this.cena.remove(this.vira); this.vira = null; this.monte.visible = false; }
  voar(o, pos, q, esc, dur, arco = .12, fim, atraso = 0) { this.voando = this.voando.filter(v => v.o !== o); this.voando.push({ o, p0: o.position.clone(), q0: o.quaternion.clone(), s0: o.scale.x, pos, q, esc, dur, arco, fim, t: -atraso }); }
  dar(pe, vira, minhas) {                                                         // minhas: 3 cartas, null se cega
    this.limpar(); const p = ponto(pe, .4, -.2); if (pe === 0) p.set(...PE); this.monte.position.copy(p).setY(MESA + .003); this.monte.visible = true; const de = this.monte.position.clone().setY(MESA + .03);
    this.minhas = minhas.map((c, i) => { const o = carta(c); o.i = i; this.cena.add(o); o.position.copy(de); o.quaternion.copy(Q(CHAO, 0, 0)); this.mao.attach(o); o.chega = 0; o.atraso = .15 + i * .16; return o; });
    for (let i = 1; i < 4; i++) { this.cartasDe(i, 0); for (let k = 0; k < 3; k++) { const o = carta(null), alvo = ponto(i, .55, .1).setY(MESA + .12); this.cena.add(o); o.position.copy(de); o.quaternion.copy(Q(CHAO, 0, 0)); this.voar(o, alvo, Q(-.6, lado(i), 0), .9, .32, .1, () => { this.cena.remove(o); this.cartasDe(i, k + 1); }, .1 + k * .16 + i * .05); } }
    if (vira != null) { const o = this.vira = carta(vira), a = this.monte.position.clone().add(V(pe === 0 || pe === 3 ? .15 : -.15, .004, pe === 1 ? .06 : 0)); this.cena.add(o); o.position.copy(de); o.quaternion.copy(Q(Math.PI / 2, 0, 0)); this.voar(o, a, Q(CHAO, 0, -.06), 1.3, .5, .14, null, .8); }
  }
  // Põe tudo no lugar sem animação: para quem entra no meio da mão.
  arrumar(minhas, quantas, mesa, vira, pe) {
    this.limpar(); const p = pe === 0 ? V(...PE) : ponto(pe, .4, -.2); this.monte.position.copy(p).setY(MESA + .003); this.monte.visible = true;
    if (vira != null) { const o = this.vira = carta(vira); o.scale.setScalar(1.3); o.position.copy(this.monte.position).add(V(pe === 0 || pe === 3 ? .15 : -.15, .004, pe === 1 ? .06 : 0)); o.quaternion.copy(Q(CHAO, 0, -.06)); this.cena.add(o); }
    this.minhas = minhas.map(([c, i]) => { const o = carta(c); o.i = i; this.mao.add(o); o.position.set(0, -.4, -.5); o.chega = 1; o.atraso = 0; return o; }); for (let i = 1; i < 4; i++) this.cartasDe(i, quantas[i]);
    for (const [i, c] of mesa) { const o = carta(c); o.scale.setScalar(1.55); o.position.copy(this.lugarNaMesa(i)); o.quaternion.copy(this.jeito(i, c == null)); this.cena.add(o); this.mesa.set(i, o); }
  }
  lugarNaMesa(i) { const p = ponto(i, i & 1 ? .2 : .13); p.z -= .1; p.y = MESA + .004 + i * .0016; return p; }
  jeito(i, coberta) { const g = [.05, -.16, -.04, .14][i]; return coberta ? Q(Math.PI / 2, 0, g) : Q(CHAO, 0, g); }
  jogar(i, c, posicao, forte, ao) {
    const chegou = o => { this.poeira = 1; if (forte) { this.treme = 1; } ao?.(); };
    if (i === 0) {
      let o = this.minhas.find(x => x.i === posicao); this.minhas = this.minhas.filter(x => x !== o); if (!o) { o = carta(c); this.mao.add(o); o.position.set(0, -.15, -.45); } virarEm(o, c); this.puxa = 1;
      this.cena.attach(o); this.mesa.set(0, o); this.voar(o, this.lugarNaMesa(0), this.jeito(0, c == null), 1.55, forte ? .3 : .36, forte ? .2 : .1, () => chegou(o)); return;
    }
    const b = this.bichos[i], sai = () => {
      const o = carta(c); if (b) { b.bd.mao.getWorldPosition(o.position); this.cartasDe(i, b.leque.filter(x => x.visible).length - 1); } else o.position.copy(ponto(i, .5).setY(MESA + .1));
      o.quaternion.copy(Q(-.9, lado(i), 0)); this.cena.add(o); this.mesa.set(i, o); this.voar(o, this.lugarNaMesa(i), this.jeito(i, c == null), 1.55, forte ? .16 : .22, .03, () => chegou(o));
    };
    if (b) b.jogar(V(-.03, .24, forte ? .52 : .5), forte, sai); else sai();
  }
  // Recolhe a vaza: as quatro cartas vão viradas para perto de quem levou.
  recolher(quem) { let k = 0; const p = quem < 0 ? null : ponto(quem, .5, .16).setY(MESA + .006); for (const o of this.mesa.values()) this.voar(o, p ? p.clone().add(V(0, k * .001, 0)) : o.position.clone().add(V(0, .02, 0)), Q(Math.PI / 2, quem < 0 ? 0 : lado(quem), 0), p ? .8 : 0.01, .34, .05, () => this.cena.remove(o), k++ * .03); this.mesa.clear(); }
  destacar(i) { for (const [k, o] of this.mesa) o.brilho = k === i; }

  gesto(i, g) { if (i) this.bichos[i]?.fazer(g); else this.meuGesto = { g, t: 0 }; if (g === 'bater') setTimeout(() => { this.treme = 1; }, 170); }
  // Onde fica a cabeça do lugar i na tela, em pixels; null se está fora de vista.
  naTela(i, y = 1.5) { const p = ponto(i, R).setY(y).project(this.cam); return p.z > 1 ? null : [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; }
  cartaEm(x, y) { this.raio.setFromCamera(new T.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), this.cam); const h = this.raio.intersectObjects(this.minhas, true)[0]; return h ? this.minhas.find(o => o === h.object.parent).i : -1; }

  quadro(dt) {
    const t = this.t += dt, k = 1 - Math.exp(-dt * 6);
    this.giro[0] += (this.mira[0] + this.vista - this.giro[0]) * k; this.giro[1] += (this.mira[1] - this.giro[1]) * k; this.treme = Math.max(0, this.treme - dt * 3.2); const s = this.treme ** 2;
    if (this.casa) { const e = this.emPe; this.cam.position.set(e ? 0 : .12, 1.45, e ? .75 : .32); this.cam.rotation.set((e ? -.42 : -.13) + this.giro[1] * .3, (e ? 0 : .34) + this.giro[0] * .25, 0); } else this.cam.position.set(Math.sin(t * .5) * .004 - this.giro[0] * .06, 1.43 + Math.sin(t * 1.5) * .003 + Math.sin(t * 60) * s * .007, 1.22); if (!this.casa) this.cam.rotation.set(-.27 + this.giro[1] + Math.sin(t * 47) * s * .008, this.giro[0], 0);
    for (let i = 1; i < 4; i++) { const b = this.bichos[i]; if (!b) continue; b.quadro(dt); const c = this.copos[i]; c.vai = limita((c.vai || 0) + (b.bebe ? dt : -dt) * 6, 0, 1); c.position.copy(c.casa); if (c.vai) { const p = V(0, -.07, .045); b.bd.mao.localToWorld(p); p.y -= .045; c.position.lerp(p, suav(c.vai)); } c.scale.setScalar(1 + .5 * suav(c.vai)); c.rotation.set(-.75 * b.entorna * c.vai, lado(i) + Math.PI, 0, 'YXZ'); if (s > .02) c.position.y += Math.abs(Math.sin(t * 40 + i)) * s * .012; }
    [...this.bar.itens.children, ...this.pratos].forEach((o, i) => { o.position.y = MESA + Math.abs(Math.sin(t * 38 + i * 2)) * s * .01; });
    // minhas cartas: leque preso à câmera; a apontada sobe
    const n = this.minhas.length, passo = Math.min(.088, this.meiaL * 1.5 / 3), esc = Math.min(1.12, this.meiaL * 5.4), base = -this.meiaA + .034 * esc + (this.folgaV = (this.folgaV || 0) + ((this.emPe ? Math.max(.085, .055 + (this.folga || 0) / innerHeight * 2 * this.meiaA) : 0) - (this.folgaV || 0)) * k);
    this.minhas.forEach((o, j) => {
      if (o.atraso > 0) { o.atraso -= dt; return; } o.chega = Math.min(1, o.chega + dt * 2.6); const u = j - (n - 1) / 2, alto = o.i === this.sobre ? 1 : 0, alvo = V(u * passo, base - Math.abs(u) * .008 + alto * .026 + Math.sin(t * 1.5 + j) * .0008, -.5 + alto * .02 + j * .0012), q = Q(-.12, 0, -u * .085, 'XYZ'), kk = 1 - Math.exp(-dt * (o.chega < 1 ? 9 : 16));
      o.position.lerp(alvo, kk); o.quaternion.slerp(q, kk); o.scale.setScalar(o.scale.x + (esc - o.scale.x) * kk);
    });
    if (this.braco) {                                                            // minhas mãos: a esquerda segura o leque, a direita acompanha a jogada
      this.puxa = Math.max(0, this.puxa - dt * 1.9); const p = this.puxa, vai = p > 0 ? Math.sin(Math.min(1, (1 - p) * 1.25) * Math.PI) : 0, y = base - (this.emPe ? .17 : .1) * esc, some = n ? 0 : .16, [E, D] = this.braco, xe = Math.max(.05, passo * .62);
      this.fimMao = (this.fimMao ?? .2) + (some - (this.fimMao ?? .2)) * k; const f = this.fimMao;
      E.por(V(.24, y - .2 - f, .16), V(xe + .035, y - .012 - f, .435), V(1, -.6, 0), V(-.62, .75, .18), V(.05, .22, -1));
      const des = V(-.25, y - .06, .4), alvo = V(-.02, y + .16, .72); des.lerp(alvo, vai); const g = this.meuGesto; if (g) { g.t += dt; if (g.g === 'bater') des.y += Math.abs(Math.sin(g.t * 9)) * .1 * (g.t < .7); const u = g.t, ida = u < .4 ? suav(u / .4) : u < .7 ? 1 : 0, volta = u < .7 ? 0 : Math.sin(Math.min(1, (u - .7) / 1.7) * Math.PI);
        if (g.g === 'copo' || g.g === 'amendoim') { des.lerp(V(-.3, y + .1, .66), u < .7 ? ida : Math.max(0, 1 - (u - .7) * 3)); des.lerp(V(-.1, y + (g.g === 'copo' ? .17 : .12), .36), volta); }
        if (g.g === 'beijo') des.lerp(V(-.13, y + .15, u < .6 ? .3 : .62), Math.sin(Math.min(1, u / 2) * Math.PI)); if (g.g === 'cocar') des.lerp(V(-.27, y + .3 + Math.sin(u * 24) * .012, .3), Math.sin(Math.min(1, u / 2.2) * Math.PI)); if (u > 2.4) this.meuGesto = null; }
      D.por(V(-.26, y - .2, .14), des, V(-1, -.6, 0), V(.12, .35, 1), V(.2, -1, .2)); const c = this.copos[0]; c.vai = limita((c.vai || 0) + (g?.g === 'copo' && g.t > .3 && g.t < 2.05 ? dt : -dt) * 4, 0, 1); c.position.copy(c.casa); if (c.vai) { const p = V(0, -.07, .045); D.mao.localToWorld(p); p.y -= .015; c.position.lerp(p, suav(c.vai)); } c.scale.setScalar(1 + .25 * c.vai);
      const a = this.grao; a.visible = g?.g === 'amendoim' && g.t > .4 && g.t < 1.7; if (a.visible) a.position.copy(D.mao.localToWorld(V(0, -.085, .034)));
    }
    for (const v of [...this.voando]) { v.t += dt; if (v.t < 0) continue; const u = Math.min(1, v.t / v.dur), e = suav(u); v.o.position.lerpVectors(v.p0, v.pos, e); v.o.position.y += Math.sin(u * Math.PI) * v.arco; v.o.quaternion.slerpQuaternions(v.q0, v.q, e); v.o.scale.setScalar(v.s0 + (v.esc - v.s0) * e); if (u >= 1) { this.voando = this.voando.filter(x => x !== v); v.fim?.(); } }
    for (const o of this.mesa.values()) if (!this.voando.some(v => v.o === o)) { const e = 1.55 + (o.brilho ? .12 + Math.sin(t * 6) * .03 : 0); o.scale.setScalar(o.scale.x + (e - o.scale.x) * k); }
    this.mao.visible = !this.casa; this.bar.quadro(t, this.cam); this.r.render(this.cena, this.cam);
    // se o computador não dá conta, baixa a resolução aos poucos
    this.lentos = dt > .03 ? this.lentos + 1 : Math.max(0, this.lentos - .5); if (this.lentos > 50 && this.nivel > .7 && !this.fixo) { this.nivel = Math.max(.7, this.nivel * .8); this.lentos = 0; this.medir(); }
  }
}
export { limita };
