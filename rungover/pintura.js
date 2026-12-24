// Mostra a corrida em 3D: câmera atrás do carro, carros, poderes, fumaça e escuridão. E o mapinha.
import * as T from './three.js';
import { LARGURA, MUNDO } from './pistas.js';
import { giro } from './fisica.js';
import { montarCenario, anuncios } from './cenario.js';
import { U, CHAO, vestir, ceu, flocos, Rastro, Redoma, Espelho, Acabamento } from './materiais.js';
import { carro, TINTAS, TETO } from './carros.js';
import { imagem } from './icones.js';
import { lugarGarrafa } from './poderes.js';
import { Modelo, PI2, caixa, bola, cone, fosco, aceso } from './formas.js';

// distância atrás do carro, altura e quanto olha para a frente
export const CAMERAS = [{ d: 285, a: 205, l: 170 }, { d: 250, a: 400, l: 110 }];
const SOMBRA = [1, 1, 1, 0, 0], PONTOS_TELA = [3.8e6, 2.1e6, 1.4e6, 9e5, 5.5e5];   // níveis de qualidade, do melhor ao mais leve
const FUMACA = 260, MARCAS = 700, BRANCO = new T.Color('#fff');
const lataDeCor = c => new T.Color(c);

function garrafa(vidro, rotulo) {
  const v = [[0, 0], [8, 0], [8.5, 2], [8.5, 22], [7, 27], [3.4, 32], [3.2, 40], [0, 40]].map(p => new T.Vector2(...p)), m = new Modelo();
  return m.por(new T.LatheGeometry(v, 10), vidro, [0, -20, 0]).por(new T.CylinderGeometry(8.9, 8.9, 11, 10, 1, true), rotulo, [0, -7, 0]).por(new T.CylinderGeometry(4, 4, 4, 8), '#ffd23f', [0, 21, 0]).geo();
}
const texto = (nome, cor) => {
  const cv = document.createElement('canvas'), c = cv.getContext('2d'), f = '700 44px "Barlow Semi Condensed", Arial, sans-serif'; c.font = f; const l = Math.ceil(c.measureText(nome).width) + 28; cv.width = l; cv.height = 64;
  c.font = f; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 12; c.strokeStyle = '#17132b'; c.strokeText(nome, l / 2, 34); c.fillStyle = cor; c.fillText(nome, l / 2, 34);
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, fog: false })); s.scale.set(l / 64 * 17, 17, 1); s.renderOrder = 50; return s;
};
// luz no chão que some para as pontas
function facho(alcance, abre, cor, forca) { const m = new Modelo(), c = new T.Color(cor).multiplyScalar(forca), n = 10; for (let i = 0; i < n; i++) { const a = (i / n - .5) * abre, b = ((i + 1) / n - .5) * abre, f = 1 - Math.abs((i + .5) / n * 2 - 1) ** 1.5; m.p.push(20, .5, 0, 20 + Math.cos(b) * alcance, .5, Math.sin(b) * alcance, 20 + Math.cos(a) * alcance, .5, Math.sin(a) * alcance); m.c.push(c.r * f, c.g * f, c.b * f, 0, 0, 0, 0, 0, 0); } return m.geo(); }

// fogo do escapamento: três cones, um dentro do outro, que apagam para trás
function chama() {
  const m = new Modelo(); for (const z of [-7, 7]) for (const [r, l, cor] of [[7, 52, '#ff4a10'], [4.6, 38, '#ffb020'], [2.6, 24, '#fff6d0']]) {
    const de = m.c.length, q = new T.Color(cor); m.por(cone(r, l, 10), '#fff', [-30 - l / 2, 9, z], [0, 0, Math.PI / 2]);
    for (let i = de; i < m.c.length; i += 3) { const f = Math.max(0, 1 + (m.p[i] + 30) / l); m.c[i] = q.r * f; m.c[i + 1] = q.g * f; m.c[i + 2] = q.b * f; }
  } return m.geo();
}

export class Pintura {
  constructor(canvas, nivel = 0, aoNivel = () => {}) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
    this.cena = new T.Scene(); this.camera = new T.PerspectiveCamera(58, 1, 14, 22000); this.camera.layers.enable(CHAO);
    this.ar = new T.HemisphereLight('#fff', '#888', 1.8); this.sol = new T.DirectionalLight('#fff', 2.4); this.sol.castShadow = true;
    Object.assign(this.sol.shadow.camera, { left: -900, right: 900, top: 900, bottom: -900, near: 100, far: 2600 }); this.sol.shadow.bias = -.0006; this.sol.shadow.normalBias = 1.2;
    this.farol = new T.SpotLight('#fff1c4', 0, 2600, .5, .55, 0); this.cena.add(this.ar, this.sol, this.sol.target, this.farol, this.farol.target);
    this.mundo = new T.Group(); this.cena.add(this.mundo);
    Object.assign(this, { cam: null, tremor: 0, nivel: Math.max(0, Math.min(SOMBRA.length - 1, nivel | 0)), aoNivel, tempos: [], po: [], modo: 0, corrida: null });
    this.tranquilo = matchMedia('(prefers-reduced-motion:reduce)').matches;
    this.pecas(); this.acabamento = new Acabamento(r); this.acabamento.nivel(this.nivel); this.espelho = new Espelho(r); this.redoma = new Redoma(r); this.flocos = flocos(); this.flocos.visible = false; this.flocos.layers.set(CHAO); this.cena.add(this.flocos);
    this.sol.castShadow = !!SOMBRA[this.nivel]; this.tamanhoSombra(); this.preparar();
    this.medir(); addEventListener('resize', () => this.medir());
  }
  // A placa de vídeo só monta cada tipo de material na primeira vez que ele aparece, e isso trava o jogo.
  // Aqui todos são montados de uma vez, antes de mostrar qualquer coisa, e ficam guardados.
  preparar() {
    const { g } = this, chao = { depthTest: false, depthWrite: false }, luz = { blending: T.AdditiveBlending, ...chao }, moldes = this.moldes = new T.Group(), geo = new Modelo().por(caixa(1, 1, 1), '#fff').geo(); moldes.visible = false;
    const vidro = { transparent: true, opacity: .5, depthWrite: false }, tipos = ['coisa', 'planta', 'pano', 'grama'];
    for (const m of [...tipos.map(t => fosco({}, t)), ...tipos.map(t => fosco(vidro, t)), fosco({}, 'lata'), fosco(vidro, 'lata'), ...['liso', 'chao', 'pista', 'mar'].map(t => fosco(chao, t)), fosco({ side: T.DoubleSide, ...chao }, 'liso'), fosco({ fog: false }, 'liso'), ceu({ meio: '#fff' }), anuncios().mat, g.mChama, aceso(), aceso({ fog: false }), aceso({ fog: false, side: T.BackSide, ...chao }), aceso(luz), g.mFacho, g.mGarrafa]) moldes.add(new T.Mesh(geo, m));
    moldes.add(new T.Mesh(g.caixa, g.mCaixa), new T.Mesh(g.poca, g.mPoca), new T.Mesh(g.escudo, g.mEscudo), new T.Mesh(g.estrela, g.mEstrela), texto('.', '#fff'), new Rastro('#fff', 1, 1).m);
    this.cena.add(moldes); this.cena.fog = new T.Fog('#fff', 1500, 7600); this.pronto = false;
    this.montar().then(() => { this.pronto = true; this.tempos = []; });
  }
  montar() {
    // a cena é desenhada numa imagem intermediária, e o programa muda com o destino
    this.acabamento.montar(); this.r.setRenderTarget(this.acabamento.imagem); const p = this.r.compileAsync(this.cena, this.camera).catch(() => {}); this.r.setRenderTarget(null);
    return Promise.race([p, new Promise(r => setTimeout(r, 12000))]);
  }
  // manda para a placa tudo da pista nova, até o que está fora da tela, em vez de aos poucos durante a corrida
  aquecer() {
    this.cercar(); const antes = []; this.cena.traverse(m => { antes.push([m, m.visible, m.frustumCulled]); m.visible = true; m.frustumCulled = false; }); const n = this.fumo.count; this.fumo.count = 1; this.fumo.setMatrixAt(0, new T.Matrix4());
    this.refletir(); this.acabamento.pintar(this.cena, this.camera, 0); for (const [m, v, f] of antes) { m.visible = v; m.frustumCulled = f; } this.fumo.count = n; this.frio = false; this.tempos = [];
  }
  // Mede quadros de verdade e, se estiver pesado, baixa a qualidade logo. Se baixar tudo não ajudar, volta ao que era.
  regular(dt) {
    if (this.travado || document.visibilityState !== 'visible') { this.tempos = []; return; }
    this.tempos.push(dt); if (this.tempos.length < 24) return;
    const meio = this.tempos.sort((a, b) => a - b)[12]; this.tempos = []; if (meio < .023) { this.inicio = null; return; }
    this.inicio ||= { nivel: this.nivel, meio };
    if (this.nivel >= SOMBRA.length - 1) { this.travado = true; if (meio > this.inicio.meio * .92 && this.inicio.nivel < this.nivel) this.mudarNivel(this.inicio.nivel); return; }
    const era = this.densidade(); let n = this.nivel + (meio > .045 ? 2 : 1); while (n < SOMBRA.length - 1 && this.densidade(n) >= era && SOMBRA[n] === SOMBRA[this.nivel]) n++;
    this.mudarNivel(Math.min(n, SOMBRA.length - 1));
  }
  mudarNivel(n) {
    this.nivel = n; this.aoNivel(n); this.acabamento.nivel(n); this.tamanhoSombra(); this.medir(); const s = !!SOMBRA[n]; if (s === this.sol.castShadow) return;
    // tirar as sombras muda todos os materiais: monta os novos antes de trocar
    const era = this.sol.castShadow; this.sol.castShadow = s; const p = this.montar(); this.sol.castShadow = era; p.then(() => { this.sol.castShadow = !!SOMBRA[this.nivel]; this.tempos = []; });
  }
  tamanhoSombra() { const l = this.nivel ? 2048 : 4096, s = this.sol.shadow; if (s.mapSize.x === l) return; s.mapSize.set(l, l); s.map?.dispose(); s.map = null; }
  // a paisagem que a lataria reflete, sem os carros nem os objetos da beira da pista
  cercar() {
    const some = [...this.cen.altos.map(o => o.m), ...[...this.carros.values()].map(o => o.g), ...this.caixas], era = some.map(m => m.visible); some.forEach(m => { m.visible = false; }); const f = this.flocos.visible; this.flocos.visible = false;
    const { ar, sol } = this, claro = U.claro.value, luz = [ar.intensity, sol.intensity]; U.claro.value = 1; ar.intensity = this.cen.cor.ar[2]; sol.intensity = this.cen.cor.sol[1]; U.reflexo.value = null; const espelhado = U.espelhado.value; U.espelhado.value = 0;
    U.reflexo.value = this.redoma.pintar(this.cena, MUNDO.L / 2, 70, MUNDO.A / 2); U.espelhado.value = espelhado; U.claro.value = claro; [ar.intensity, sol.intensity] = luz; some.forEach((m, i) => { m.visible = era[i]; }); this.flocos.visible = f;
  }
  // água e asfalto molhado: desenha a cena espelhada, só onde há o que refletir
  refletir() { const a = this.cen.agua, sim = a !== undefined && this.nivel < 2; U.espelhado.value = +sim; if (sim) this.espelho.pintar(this.cena, this.camera, a); }
  densidade(n = this.nivel) { return Math.min(2, devicePixelRatio || 1, Math.sqrt(PONTOS_TELA[n] / (innerWidth * innerHeight))); }
  medir() { this.r.setPixelRatio(this.densidade()); this.r.setSize(innerWidth, innerHeight, false); this.camera.aspect = innerWidth / innerHeight; this.camera.updateProjectionMatrix(); }

  // modelos que servem para qualquer pista
  pecas() {
    const chao = { depthTest: false, depthWrite: false, fog: false }, soma = { blending: T.AdditiveBlending, ...chao };
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); c.fillStyle = '#ffc61a'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#17132b'; c.lineWidth = 10; c.strokeRect(5, 5, 118, 118); const escrever = () => { c.fillStyle = '#ffc61a'; c.fillRect(18, 18, 92, 92); c.fillStyle = '#17132b'; c.font = '78px Bungee, Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 64, 70); }; escrever();
    const tc = new T.CanvasTexture(cv); tc.colorSpace = T.SRGBColorSpace; document.fonts?.load('78px Bungee').then(() => { escrever(); tc.needsUpdate = true; }).catch(() => {});
    this.g = {
      caixa: caixa(38, 38, 38), mCaixa: vestir(new T.MeshLambertMaterial({ map: tc, emissive: '#ffffff', emissiveMap: tc, emissiveIntensity: .5 })),
      garrafada: garrafa('#2f9e52', '#fff6e6'), teleguiada: garrafa('#e0452c', '#fff6e6'), saideira: garrafa('#3d6cf0', '#ffd23f'), mGarrafa: fosco({ emissive: '#222222' }),
      poca: new T.PlaneGeometry(128, 128).rotateX(-Math.PI / 2), escudo: new T.SphereGeometry(42, 20, 14), mEscudo: new T.MeshBasicMaterial({ color: '#fff6e6', transparent: true, opacity: .3, depthWrite: false }),
      chama: chama(), mChama: aceso({ blending: T.AdditiveBlending, depthWrite: false, fog: false }), mFogo: aceso(),
      estrela: bola(5, 0), mEstrela: new T.MeshBasicMaterial({ color: '#ff6fb5' }), placa: new Modelo().por(caixa(9, 7, 19), '#fff6e6').por(caixa(9.6, 2, 19.6), '#17132b', [0, -3, 0]).geo(),
      facho: facho(330, .8, '#ffe2a8', .07), fachoMeu: facho(560, .8, '#ffe2a8', .2), mFacho: aceso(soma),
    };
    this.g.mChama.color.setScalar(3.2);
    // a poça usa o mesmo desenho do painel
    const pc = document.createElement('canvas'); pc.width = pc.height = 256; const tp = new T.CanvasTexture(pc); tp.colorSpace = T.SRGBColorSpace; const im = imagem('poca'), pinta = () => { pc.getContext('2d').drawImage(im, 0, 0, 256, 256); tp.needsUpdate = true; }; im.complete && im.naturalWidth ? pinta() : im.addEventListener('load', pinta);
    this.g.mPoca = new T.MeshLambertMaterial({ map: tp, transparent: true, depthTest: false, depthWrite: false });
    this.fumo = new T.InstancedMesh(bola(1, 2), vestir(new T.MeshLambertMaterial({ emissive: '#555555' }), 'liso'), FUMACA); this.fumo.frustumCulled = false; this.fumo.setColorAt(0, BRANCO); this.fumo.count = 0; this.cena.add(this.fumo);
    const gm = new T.BufferGeometry(); gm.setAttribute('position', new T.BufferAttribute(new Float32Array(MARCAS * 18), 3)); this.marcas = new T.Mesh(gm, new T.MeshBasicMaterial({ transparent: true, opacity: .45, side: T.DoubleSide, ...chao, fog: true })); this.marcas.renderOrder = -50; this.marcas.layers.set(CHAO); this.marcas.frustumCulled = false; this.nMarca = 0; this.cena.add(this.marcas);
  }

  nova(corrida) {
    this.corrida = corrida; this.cam = null; this.frio = true; corrida.carros.forEach(q => carro(q.carro, 2)); this.po = []; this.nMarca = 0; this.marcas.geometry.attributes.position.array.fill(0); this.marcas.geometry.attributes.position.needsUpdate = true;
    // solta da placa de vídeo o que era só da pista anterior; os modelos de carro ficam guardados
    this.mundo.traverse(m => { if (m.userData.fica) return; if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } if (m.isSprite) { m.material.map.dispose(); m.material.dispose(); } }); this.mundo.clear();
    const p = corrida.pista, c = this.cen = montarCenario(p), k = c.cor; this.mundo.add(c.grupo);
    this.cena.fog = new T.Fog(k.ceu[1], 1500, 7600); this.r.setClearColor(k.ceu[1]); this.marcas.material.color.set(k.risco);
    U.ceuAlto.value.set(k.ceu[0]); U.ceuBaixo.value.set(k.ceu[1]); U.corSol.value.set(k.brilhoSol).multiplyScalar(k.noite ? .55 : 1); U.noite.value = +!!k.noite; U.molhado.value = +!!k.noite; if (k.raso) U.raso.value.set(k.raso); this.flocos.visible = !!k.flocos; if (k.flocos) { const u = this.flocos.material.uniforms; u.cor.value.set(k.flocos[0]); u.cai.value = k.flocos[1]; u.tam.value = k.flocos[2]; }
    this.ar.color.set(k.ar[0]); this.ar.groundColor.set(k.ar[1]); this.sol.color.set(k.sol[0]);
    for (const a of c.altos) if (a.parado) { const m = a.m = new T.Mesh(carro(a.t.v % 10, a.t.v % 10).clone(), fosco({}, 'lata')); m.position.set(a.t.x, 0, a.t.y); m.rotation.y = -Math.round(a.t.a / Math.PI) * Math.PI + .06 * (a.t.v % 3); m.castShadow = true; this.mundo.add(m); }
    const de = (geo, mat, onde, fica = true) => { const m = new T.Mesh(geo, mat); m.userData.fica = fica; onde.add(m); return m; }, { g } = this;
    this.caixas = p.caixas.map((q, i) => { const m = de(g.caixa, g.mCaixa, this.mundo); m.position.set(q.x, 34, q.y); m.castShadow = true; m.userData.i = i; return m; });
    this.carros = new Map(corrida.carros.map(q => {
      const o = { g: new T.Group(), a: q.a, inclina: 0 }; o.corpo = new T.Group(); o.g.add(o.corpo); this.mundo.add(o.g); o.mat = fosco({}, 'lata');
      o.lata = new T.Mesh(carro(q.carro, q.cor), o.mat); o.lata.userData.fica = true; o.lata.castShadow = true; o.lata.receiveShadow = true; o.corpo.add(o.lata);
      o.chama = de(g.chama, g.mChama, o.corpo); o.placa = de(g.placa, g.mFogo, o.corpo); o.placa.position.set(2, TETO[q.carro] + 4, 0); o.escudo = de(g.escudo, g.mEscudo, o.g); o.escudo.position.y = 16;
      o.tonto = new T.Group(); o.g.add(o.tonto); for (let i = 0; i < 4; i++) de(g.estrela, g.mEstrela, o.tonto).position.set(Math.cos(i * PI2 / 4) * 26, 48, Math.sin(i * PI2 / 4) * 26);
      o.facho = de(g.facho, g.mFacho, o.g); o.facho.renderOrder = -40; o.facho.layers.set(CHAO);
      o.fitas = [-10, 10].map(() => { const f = new Rastro('#ffb040', 9, 3.5); this.mundo.add(f.m); return f; });
      if (q.nome) { o.nome = texto(q.nome, '#fff6e6'); o.nome.position.y = 62; o.nome.layers.set(CHAO); o.g.add(o.nome); } return [q, o];
    }));
    this.moveis = new Map();
  }
  poeira(x, y, cor, n, v = 60, vida = .5, r = 9, alt = 8) { for (let i = 0; i < n && this.po.length < FUMACA; i++) { const a = Math.random() * PI2, q = v * (.3 + Math.random()); this.po.push({ x, y, h: alt, vx: Math.cos(a) * q, vy: Math.sin(a) * q, vh: 20 + Math.random() * v * .7, t: 0, vida: vida * (.6 + Math.random() * .8), r: r * (.6 + Math.random() * .8), cor: lataDeCor(cor) }); } }
  // pancada: cacos para todo lado, espuma e um anel no chão
  pancada(x, y, cor) { this.poeira(x, y, cor, 16, 330, .55, 6, 26); this.poeira(x, y, '#fff6e6', 14, 170, .6, 13, 14); for (let i = 0; i < 16; i++) { const a = i / 16 * PI2; this.poeira(x + Math.cos(a) * 40, y + Math.sin(a) * 40, '#ffd23f', 1, 60, .35, 7, 4); } }
  riscar(a, b) { const v = this.marcas.geometry.attributes.position, n = this.nMarca++ % MARCAS, l = 3.2, dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, X = -dy / d * l, Y = dx / d * l; v.array.set([a[0] + X, 0, a[1] + Y, b[0] + X, 0, b[1] + Y, b[0] - X, 0, b[1] - Y, a[0] + X, 0, a[1] + Y, b[0] - X, 0, b[1] - Y, a[0] - X, 0, a[1] - Y], n * 18); v.needsUpdate = true; }

  // alvo: o carro que a câmera segue
  quadro(corrida, alvo, dt, efeito) {
    const agora = corrida.relogio();
    const v = corrida.vista(alvo, agora), vel = Math.hypot(alvo.vx, alvo.vy), k = this.cam ||= { x: v.x, y: v.y, a: v.a, r: 0, f: 58, m: { ...CAMERAS[this.modo] } }, { camera } = this;
    const suave = t => 1 - Math.exp(-dt * t), forte = alvo.queima || alvo.turbo > 0 || alvo.taxi > 0;
    const rumo = alvo.roda > 0 || alvo.caiu > 0 ? k.a : vel > 90 ? v.a + giro(Math.atan2(alvo.vy, alvo.vx) - v.a) * .35 : v.a;
    k.a += giro(rumo - k.a) * suave(5.5); const s = suave(24); if (Math.hypot(v.x - k.x, v.y - k.y) > 900) { k.x = v.x; k.y = v.y; k.a = v.a; } else { k.x += (v.x - k.x) * s; k.y += (v.y - k.y) * s; }
    for (const p of ['d', 'a', 'l']) k.m[p] += (CAMERAS[this.modo][p] - k.m[p]) * suave(5);
    k.f += ((alvo.turbo > 0 || alvo.taxi > 0 ? 70 : forte ? 64 : 56 + Math.min(1, vel / 480) * 5) - k.f) * suave(4); this.tremor = Math.max(0, this.tremor - dt * 26);
    const cs = Math.cos(k.a), sn = Math.sin(k.a), tr = this.tranquilo ? 0 : this.tremor * .6, bal = () => (Math.random() - .5) * tr;
    k.h = (k.h || 0) + (v.h * .55 - (k.h || 0)) * suave(7);
    camera.position.set(k.x - cs * k.m.d + bal(), k.m.a + k.h + bal(), k.y - sn * k.m.d + bal()); camera.up.set(0, 1, 0); camera.lookAt(k.x + cs * k.m.l, k.h, k.y + sn * k.m.l);
    k.r += ((efeito === 'gira' || alvo.tontura > 0 ? Math.sin(agora / (efeito === 'gira' ? 900 : 420)) * (this.tranquilo ? .06 : efeito === 'gira' ? .34 : .16) : 0) - k.r) * suave(5); camera.rotateZ(k.r);
    if (Math.abs(camera.fov - k.f) > .05) { camera.fov = k.f; camera.updateProjectionMatrix(); }

    // luz: o sol acompanha o carro; no escuro sobra só o farol
    const c = this.cen, breu = efeito === 'escuro' ? 1 : 0; k.breu = (k.breu || 0) + (breu - (k.breu || 0)) * suave(3); const claro = 1 - k.breu * .97;
    this.ar.intensity = c.cor.ar[2] * claro; this.sol.intensity = c.cor.sol[1] * claro; this.farol.intensity = k.breu * 5; const ce = '#' + new T.Color(c.cor.ceu[1]).multiplyScalar(claro).getHexString(); this.cena.fog.color.set(ce); U.claro.value = claro; anuncios().mat.color.setScalar(claro); c.nuvens.material.emissiveIntensity = (c.cor.noite ? .1 : .4) * claro;
    c.boosts.forEach((m, i) => m.material.color.setScalar(.5 + 2.2 * Math.max(0, Math.sin(agora / 110 - i * 1.3)) ** 2));
    c.baloes.forEach((m, i) => { m.position.y += Math.sin(agora / 2600 + i * 2) * dt * 14; });
    const passo = 1800 / 2048 * 8, fx = Math.round((k.x + cs * 380) / passo) * passo, fz = Math.round((k.y + sn * 380) / passo) * passo; this.sol.target.position.set(fx, 0, fz); this.sol.position.set(fx - 520, 1150, fz - 380);
    const va = v.a, cv = Math.cos(va), sv = Math.sin(va); this.farol.position.set(v.x - cv * 40, 70, v.y - sv * 40); this.farol.target.position.set(v.x + cv * 330, 0, v.y + sv * 330);
    c.ceu.position.set(camera.position.x, 0, camera.position.z);

    // o que ficaria entre a câmera e o carro fica transparente
    for (const o of c.altos) {
      const t = o.t, px = camera.position.x, py = camera.position.z, dx = v.x - px, dy = v.y - py, u = Math.max(0, Math.min(1, ((t.x - px) * dx + (t.y - py) * dy) / (dx * dx + dy * dy))), perto = !o.portico && Math.hypot(px + dx * u - t.x, py + dy * u - t.y) < t.r + 34 && u < .97, m = o.m.material, alvoOp = perto ? .16 : 1;
      if (m.opacity !== alvoOp) { m.opacity += (alvoOp - m.opacity) * suave(12); if (Math.abs(m.opacity - alvoOp) < .02) m.opacity = alvoOp; const tr = m.opacity < 1; if (m.transparent !== tr) { m.transparent = tr; m.depthWrite = !tr; m.needsUpdate = true; } if (o.m.children[0]) o.m.children[0].visible = !tr; }
    }

    for (const [q, o] of this.carros) this.umCarro(corrida, q, o, alvo, agora, dt, k);
    this.caixas.forEach((m, i) => { const t = (agora - corrida.caixas[i]) / 250; m.visible = t > 0; m.scale.setScalar(Math.min(1, Math.max(.01, t))); m.rotation.set(.18, agora / 700 + i, .18); m.position.y = 33 + Math.sin(agora / 300 + i) * 4; });
    this.soltos(corrida, agora);

    this.po = this.po.filter(p => (p.t += dt) < p.vida); const mt = new T.Matrix4();
    this.po.forEach((p, i) => { p.x += p.vx * dt; p.y += p.vy * dt; p.h = Math.max(2, p.h + p.vh * dt); const f = 1 - p.t / p.vida, r = p.r * Math.min(1, f * 1.8) * (1.35 - f * .5); mt.makeScale(r, r, r).setPosition(p.x, p.h, p.y); this.fumo.setMatrixAt(i, mt); this.fumo.setColorAt(i, p.cor); });
    this.fumo.count = this.po.length; this.fumo.instanceMatrix.needsUpdate = true; this.fumo.instanceColor.needsUpdate = true;
    if (!this.pronto) return; if (this.frio) this.aquecer(); else this.regular(dt);
    this.pintar(alvo, dt);
  }

  pintar(alvo, dt) {
    const f = this.tranquilo ? 0 : alvo.turbo > 0 || alvo.taxi > 0 ? 1 : alvo.queima ? .75 : 0; this.forca = (this.forca || 0) + (f - (this.forca || 0)) * (1 - Math.exp(-dt * 12));
    U.tempo.value = performance.now() / 1000 % 3600; this.flocos.material.uniforms.escala.value = this.r.domElement.height * .9;
    this.refletir(); this.acabamento.pintar(this.cena, this.camera, this.forca, (this.cen.cor.noite ? .1 : .22) * U.claro.value);
  }

  umCarro(corrida, q, o, alvo, agora, dt, k) {
    o.g.visible = q.ativo; if (!q.ativo) { o.fitas.forEach(f => f.por(dt)); return; }
    const p = corrida.vista(q, agora), cs = Math.cos(p.a), sn = Math.sin(p.a), vel = Math.hypot(q.vx, q.vy), forte = q.queima || q.turbo > 0 || q.taxi > 0, cor = this.cen.cor, perto = Math.hypot(p.x - k.x, p.y - k.y) < 1300;
    o.cai = q.caiu > 0 ? (o.cai || 0) + dt : 0; o.voo = (o.voo || 0) + ((q.taxi > 0 ? 20 + Math.sin(agora / 120) * 4 : 0) - (o.voo || 0)) * Math.min(1, dt * 8);
    o.pulo = q.roda > 0 ? (o.pulo || 0) + dt : 0; const salto = Math.sin(Math.min(1, o.pulo / .55) * Math.PI) * 38; o.lata.visible = !(q.imune > 0 && !(q.roda > 0)) || agora % 200 < 130;
    o.g.position.set(p.x, o.voo + salto + p.h - o.cai * o.cai * 260, p.y); o.g.rotation.y = -p.a; o.corpo.rotation.x = 0;
    const gira = q.roda > 0 ? 0 : giro(p.a - o.a) / Math.max(dt, .001); o.a = p.a; o.inclina += (Math.max(-1, Math.min(1, gira * vel / 1300)) * .16 - o.inclina) * Math.min(1, dt * 9);
    // na rampa e no ar, o bico acompanha a subida e a descida
    o.bico = (o.bico || 0) + ((p.h > 0 ? Math.max(-.2, Math.min(.42, (p.h - (o.h0 || 0)) / Math.max(dt, .001) / 560)) : 0) - (o.bico || 0)) * Math.min(1, dt * 9); o.h0 = p.h;
    o.corpo.rotation.set(-o.inclina, 0, o.bico + (forte ? .07 : 0) + (q.caiu > 0 ? -o.cai * 1.4 : 0)); o.corpo.position.y = q.fora && vel > 100 ? Math.abs(Math.sin(agora / 45 + q.i)) * 3 : 0;
    const taxi = q.taxi > 0, lata = carro(q.carro, taxi ? 2 : q.cor); if (o.lata.geometry !== lata) o.lata.geometry = lata; o.placa.visible = taxi;
    // rodas: giram com a velocidade e viram na curva; a luz de freio acende quando o carro perde velocidade
    const frente = q.vx * cs + q.vy * sn, u = o.mat.userData, cai = (o.vel || 0) - vel; o.vel = vel; u.rolo.value.x = (u.rolo.value.x + frente / 7 * dt) % PI2; u.rolo.value.y += (Math.max(-.5, Math.min(.5, gira * .28 * (q.deriva ? -1 : 1))) - u.rolo.value.y) * Math.min(1, dt * 10);
    const freia = !(q.h > 0) && vel > 25 && cai > 260 * dt || q.deriva; u.freio.value += ((freia ? 1 : 0) - u.freio.value) * Math.min(1, dt * (freia ? 24 : 7));
    o.chama.visible = forte; if (forte) o.chama.scale.set(.75 + Math.random() * .55, 1, 1);
    o.escudo.visible = q.escudo > 0; o.tonto.visible = q.tontura > 0; o.tonto.rotation.y = agora / 220;
    o.facho.visible = !(q.caiu > 0) && (this.cen.cor.noite || k.breu > .3); o.facho.geometry = q === alvo ? this.g.fachoMeu : this.g.facho; if (q === alvo && k.breu > .3) o.facho.visible = false;
    if (o.nome) { o.nome.visible = q !== alvo && perto; const d = Math.hypot(this.camera.position.x - p.x, this.camera.position.z - p.y), e = Math.max(.9, Math.min(2.1, d / 420)); if (!o.larg) o.larg = o.nome.scale.x; o.nome.scale.set(o.larg * e, 17 * e, 1); o.nome.position.y = 50 + 12 * e; }
    o.fitas.forEach((f, i) => { const l = i ? 10 : -10; if (forte && perto && vel > 60) f.por(dt, p.x - cs * 30 - sn * l, p.y - sn * 30 + cs * l, p.h); else f.por(dt); });
    if (!perto) { q.rastro = null; return; }
    if ((q.deriva || q.roda > 0) && !q.fora && !(q.caiu > 0)) {
      const pts = [-11, 11].map(l => [p.x - cs * 18 - sn * l, p.y - sn * 18 + cs * l]), d = q.rastro ? Math.hypot(pts[0][0] - q.rastro[0][0], pts[0][1] - q.rastro[0][1]) : 99;
      if (!q.rastro || d > 5) { if (d < 60) for (const i of [0, 1]) this.riscar(q.rastro[i], pts[i]); q.rastro = pts; }
      if (Math.random() < .5) this.poeira(p.x - cs * 24, p.y - sn * 24, '#ffffff', 1, 30, .5, 10, 6);
    } else q.rastro = null;
    if (q.fora && vel > 120 && !(q.caiu > 0) && Math.random() < .5) this.poeira(p.x - cs * 24, p.y - sn * 24, cor.borda, 1, 40, .5, 9, 5);
    if (forte && !(p.h > 9) && Math.random() < .6) this.poeira(p.x - cs * 46, p.y - sn * 46, Math.random() < .5 ? '#ffd23f' : '#ff7f1f', 1, 40, .28, 2.6, 9);
  }

  // poças e garrafas: aparecem e somem durante a corrida
  soltos(corrida, agora) {
    const vivos = new Set(), pega = (k, faz) => { vivos.add(k); let m = this.moveis.get(k); if (!m) { m = faz(); m.userData.fica = true; this.mundo.add(m); this.moveis.set(k, m); } return m; };
    for (const [k, q] of corrida.pocas) { const m = pega('p' + k, () => { const m = new T.Mesh(this.g.poca, this.g.mPoca); m.renderOrder = -45; m.layers.set(CHAO); m.position.set(q.x, 0, q.y); m.rotation.y = q.em % 7; return m; }); m.scale.setScalar(Math.min(1, (agora - q.em) / 200 + .2)); }
    for (const [k, q] of corrida.garrafas) { const m = pega('g' + k, () => { const m = new T.Mesh(this.g[q.tipo], this.g.mGarrafa); m.castShadow = true; m.scale.setScalar(q.tipo === 'saideira' ? 2.1 : 1.6); return m; }), l = lugarGarrafa(q, agora, corrida.pista); m.position.set(l.x, q.tipo === 'saideira' ? 60 : 26, l.y); m.rotation.set(0, -l.a, -agora / 70); if (Math.random() < .5) this.poeira(l.x, l.y, '#fff6e6', 1, 20, .3, 5, 24); }
    for (const [k, m] of this.moveis) if (!vivos.has(k)) { this.mundo.remove(m); this.moveis.delete(k); }
  }
}
// Mapinha: o traçado é desenhado uma vez; os carros, a cada quadro.
export class Mapinha {
  constructor(canvas) { this.cv = canvas; this.c = canvas.getContext('2d'); }
  nova(pista) {
    const { cv } = this, x = pista.eixo.map(q => q.x), y = pista.eixo.map(q => q.y), x0 = Math.min(...x), y0 = Math.min(...y), l = Math.max(...x) - x0, a = Math.max(...y) - y0;
    const L = 220, A = 160; cv.width = L * 2; cv.height = A * 2; this.e = Math.min((L - 24) / l, (A - 24) / a) * 2; this.ox = cv.width / 2 - (x0 + l / 2) * this.e; this.oy = cv.height / 2 - (y0 + a / 2) * this.e;
    const f = this.fundo = document.createElement('canvas'); f.width = cv.width; f.height = cv.height; const c = f.getContext('2d'); c.lineJoin = 'round';
    c.beginPath(); pista.eixo.forEach(q => c.lineTo(q.x * this.e + this.ox, q.y * this.e + this.oy)); c.closePath(); c.strokeStyle = '#17132b'; c.lineWidth = 19; c.stroke(); c.strokeStyle = '#fff6e6'; c.lineWidth = 11; c.stroke();
    c.strokeStyle = '#19b4ff'; c.lineWidth = 9; for (const b of pista.boosts) { c.beginPath(); c.moveTo((b.x - b.tx * 60) * this.e + this.ox, (b.y - b.ty * 60) * this.e + this.oy); c.lineTo((b.x + b.tx * 150) * this.e + this.ox, (b.y + b.ty * 150) * this.e + this.oy); c.stroke(); }
    c.strokeStyle = '#ff9d1f'; c.lineWidth = 9; for (const r of pista.rampas) { c.beginPath(); c.moveTo((r.x - r.tx * 60) * this.e + this.ox, (r.y - r.ty * 60) * this.e + this.oy); c.lineTo((r.x + r.tx * 150) * this.e + this.ox, (r.y + r.ty * 150) * this.e + this.oy); c.stroke(); }
    const q = pista.eixo[0], w = LARGURA * this.e / 2 + 4, X = q.x * this.e + this.ox, Y = q.y * this.e + this.oy; c.strokeStyle = '#ff4a2b'; c.lineWidth = 6; c.beginPath(); c.moveTo(X - q.ty * w, Y + q.tx * w); c.lineTo(X + q.ty * w, Y - q.tx * w); c.stroke();
  }
  quadro(corrida, alvo) {
    const { c, cv, e, ox, oy } = this; c.clearRect(0, 0, cv.width, cv.height); c.drawImage(this.fundo, 0, 0);
    for (const q of corrida.ordem().reverse().sort((a, b) => (a === alvo) - (b === alvo))) { c.beginPath(); c.arc(q.x * e + ox, q.y * e + oy, q === alvo ? 13 : 9, 0, PI2); c.fillStyle = TINTAS[q.cor]; c.fill(); c.lineWidth = q === alvo ? 5 : 3; c.strokeStyle = q === alvo ? '#fff6e6' : '#17132b'; c.stroke(); if (q === alvo) { c.lineWidth = 3; c.strokeStyle = '#17132b'; c.beginPath(); c.arc(q.x * e + ox, q.y * e + oy, 16, 0, PI2); c.stroke(); } }
  }
}
