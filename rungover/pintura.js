// Desenha a corrida na tela: câmera atrás do carro, chão, carros, poderes, fumaça e escuridão.
import { LARGURA } from './pistas.js';
import { giro } from './fisica.js';
import { Chao, alto, CORES } from './cenario.js';
import { carro, TINTAS } from './carros.js';
import { imagem } from './icones.js';
import { lugarGarrafa } from './poderes.js';

const PI2 = Math.PI * 2;

export class Pintura {
  constructor(canvas) {
    Object.assign(this, { cv: canvas, c: canvas.getContext('2d', { alpha: false }), sombra: document.createElement('canvas'), cam: null, chao: null, marcas: [], po: [], tremor: 0, dpr: Math.min(2, devicePixelRatio || 1), lentos: 0 });
    this.tranquilo = matchMedia('(prefers-reduced-motion:reduce)').matches;
    this.medir(); addEventListener('resize', () => this.medir());
  }
  medir() { this.L = innerWidth; this.A = innerHeight; this.cv.width = Math.round(this.L * this.dpr); this.cv.height = Math.round(this.A * this.dpr); this.zoom = Math.max(this.A / 810, this.L / 1750); this.chao = null; }
  nova(corrida) { this.marcas = []; this.po = []; this.chao = null; this.cam = null; this.corrida = corrida; }
  poeira(x, y, cor, n, v = 60, vida = .5, r = 9) { for (let i = 0; i < n && this.po.length < 260; i++) { const a = Math.random() * PI2, q = v * (.3 + Math.random()); this.po.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, t: 0, vida: vida * (.6 + Math.random() * .8), r: r * (.6 + Math.random() * .8), cor }); } }

  // alvo: o carro que a câmera segue
  quadro(corrida, alvo, dt, efeito) {
    const agora = corrida.relogio(), { c, dpr, L, A } = this;
    // tela pesada demais para este computador: baixa a definição
    if (dt > .024 && document.visibilityState === 'visible') { if (++this.lentos > 90 && this.dpr > 1) { this.dpr = Math.max(1, this.dpr - .5); this.lentos = 0; this.medir(); } } else this.lentos = Math.max(0, this.lentos - 1);
    const vistas = new Map(corrida.carros.filter(q => q.ativo).map(q => [q, corrida.vista(q, agora)])), v = vistas.get(alvo); if (!v) return;
    const vel = Math.hypot(alvo.vx, alvo.vy), k = this.cam ||= { x: v.x, y: v.y, a: v.a, z: 1, de: alvo };
    if (k.de !== alvo) { k.de = alvo; }
    const rumo = alvo.roda > 0 || alvo.caiu > 0 ? k.a : vel > 90 ? v.a + giro(Math.atan2(alvo.vy, alvo.vx) - v.a) * .35 : v.a;
    k.a += giro(rumo - k.a) * (1 - Math.exp(-dt * 5.5)); k.z += ((1.08 - .2 * Math.min(1.35, vel / 520)) - k.z) * (1 - Math.exp(-dt * 2.2));
    const s = 1 - Math.exp(-dt * 22); if (Math.hypot(v.x - k.x, v.y - k.y) > 900) { k.x = v.x; k.y = v.y; } else { k.x += (v.x - k.x) * s; k.y += (v.y - k.y) * s; }
    this.tremor = Math.max(0, this.tremor - dt * 26);
    const z = k.z * this.zoom, gira = efeito === 'gira' ? Math.sin(agora / 900) * (this.tranquilo ? .1 : .42) : 0, tr = this.tranquilo ? 0 : this.tremor;
    const ang = -k.a - Math.PI / 2 + gira, px = L / 2 + (Math.random() - .5) * tr, py = A * .68 + (Math.random() - .5) * tr;
    const mundo = () => { c.setTransform(dpr, 0, 0, dpr, 0, 0); c.translate(px, py); c.rotate(ang); c.scale(z, z); c.translate(-k.x, -k.y); };
    // ponto do chão no meio da tela: é dele que os objetos altos se afastam
    const sobe = (py - A / 2) / z, centro = { x: k.x - Math.sin(ang) * sobe * 1, y: k.y - Math.cos(ang) * sobe };
    const raio = Math.hypot(L, A) / 2 / z, perto = (x, y, r = 80) => (x - centro.x) ** 2 + (y - centro.y) ** 2 < (raio + r) ** 2;

    mundo();
    this.chao ||= new Chao(corrida.pista, Math.min(1.5, Math.max(.8, this.zoom * dpr * 1.02)));
    this.chao.desenhar(c, centro.x, centro.y, raio);
    const cor = CORES[corrida.pista.id];

    // marcas de pneu e poças
    for (const q of vistas.keys()) if ((q.deriva || q.roda > 0) && !q.fora && !(q.caiu > 0)) {
      const p = vistas.get(q), cs = Math.cos(p.a), sn = Math.sin(p.a), pts = [-11, 11].map(l => [p.x - cs * 18 - sn * l, p.y - sn * 18 + cs * l]);
      if (q.rastro && Math.hypot(pts[0][0] - q.rastro[0][0], pts[0][1] - q.rastro[0][1]) < 60) { this.marcas.push([q.rastro, pts]); if (this.marcas.length > 900) this.marcas.splice(0, 100); if (Math.random() < .5) this.poeira(p.x - cs * 24, p.y - sn * 24, '#ffffff', 1, 30, .55, 11); }
      q.rastro = pts;
    } else q.rastro = null;
    c.strokeStyle = cor.risco; c.globalAlpha = .5; c.lineWidth = 6; c.lineCap = 'butt'; c.beginPath();
    for (const [a, b] of this.marcas) if (perto(a[0][0], a[0][1], 20)) for (const i of [0, 1]) { c.moveTo(...a[i]); c.lineTo(...b[i]); }
    c.stroke(); c.globalAlpha = 1;
    for (const q of corrida.pocas.values()) if (perto(q.x, q.y)) { const e = Math.min(1, (agora - q.em) / 200 + .2) * 88; c.drawImage(imagem('poca'), q.x - e / 2, q.y - e / 2, e, e); }

    // caixas
    corrida.pista.caixas.forEach((q, i) => {
      if (!perto(q.x, q.y)) return; const volta = (agora - corrida.caixas[i]) / 250; if (volta < 0) return;
      const e = Math.min(1, volta) * (1 + Math.sin(agora / 260 + i) * .06); c.save(); c.translate(q.x, q.y); c.fillStyle = '#0003'; c.beginPath(); c.ellipse(6, 9, 21 * e, 19 * e, 0, 0, PI2); c.fill();
      c.rotate(-ang + Math.sin(agora / 500 + i) * .16); c.scale(e, e); c.fillStyle = '#ffc61a'; c.strokeStyle = '#17132b'; c.lineWidth = 3.5; c.beginPath(); c.roundRect(-20, -20, 40, 40, 9); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.globalAlpha = .55; c.beginPath(); c.roundRect(-15, -15, 30, 8, 4); c.fill(); c.globalAlpha = 1; c.fillStyle = '#17132b'; c.font = '26px Bungee, Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, 3); c.restore();
    });

    // carros
    const fila = [...vistas].filter(([, p]) => perto(p.x, p.y)).sort((a, b) => (a[0] === alvo) - (b[0] === alvo));
    for (const [q, p] of fila) {
      const cs = Math.cos(p.a), sn = Math.sin(p.a), forte = q.queima || q.turbo > 0 || q.taxi > 0, cai = q.caiu > 0 ? Math.max(.05, q.meu || q.robo ? q.caiu / 1.1 : .5) : 1;
      if (q.fora && Math.hypot(q.vx, q.vy) > 120 && Math.random() < .5) this.poeira(p.x - cs * 24, p.y - sn * 24, cor.borda, 1, 40, .5, 9);
      if (forte) this.poeira(p.x - cs * 32, p.y - sn * 32, Math.random() < .5 ? '#ffd23f' : '#ff7f1f', 1, 50, .28, 8);
      c.save(); c.translate(p.x, p.y);
      c.save(); c.translate(5, 8); c.rotate(p.a); c.fillStyle = '#0004'; c.beginPath(); c.roundRect(-29 * cai, -15 * cai, 58 * cai, 30 * cai, 9); c.fill(); c.restore();
      c.rotate(p.a); c.scale(cai, cai);
      if (forte) { const f = 20 + Math.random() * 22; for (const y of [-8, 8]) { c.fillStyle = '#ff7f1f'; c.beginPath(); c.moveTo(-26, y - 6); c.lineTo(-28 - f, y); c.lineTo(-26, y + 6); c.fill(); c.fillStyle = '#fff3b0'; c.beginPath(); c.moveTo(-26, y - 3); c.lineTo(-28 - f * .5, y); c.lineTo(-26, y + 3); c.fill(); } }
      const [base, teto] = carro(q.carro, q.taxi > 0 ? 2 : q.cor); c.drawImage(base, -36, -20, 72, 40);
      const dx = (p.x - centro.x) * .022, dy = (p.y - centro.y) * .022; c.drawImage(teto, -36 + dx * cs + dy * sn, -20 - dx * sn + dy * cs, 72, 40);
      if (q.taxi > 0) { c.fillStyle = '#17132b'; for (let i = -3; i < 3; i++) c.fillRect(i * 8, i % 2 ? 7 : 11, 8, 4); }
      c.restore();
      if (q.escudo > 0) { c.strokeStyle = '#fff6e6'; c.globalAlpha = .55 + .3 * Math.sin(agora / 110); c.lineWidth = 5; c.beginPath(); c.arc(p.x, p.y, 42, 0, PI2); c.stroke(); c.globalAlpha = .16; c.fillStyle = '#fff6e6'; c.fill(); c.globalAlpha = 1; }
      if (q.tontura > 0) for (let i = 0; i < 3; i++) { const g = agora / 260 + i * PI2 / 3; c.fillStyle = '#ff6fb5'; c.beginPath(); c.arc(p.x + Math.cos(g) * 32, p.y + Math.sin(g) * 32, 6, 0, PI2); c.fill(); }
    }

    // garrafas
    for (const g of corrida.garrafas.values()) { const l = lugarGarrafa(g, agora, corrida.pista); if (!perto(l.x, l.y)) continue; const e = g.tipo === 'saideira' ? 78 : 56; c.fillStyle = '#0003'; c.beginPath(); c.arc(l.x + 12, l.y + 18, 13, 0, PI2); c.fill(); c.save(); c.translate(l.x, l.y); c.rotate(agora / 60); c.drawImage(imagem(g.tipo), -e / 2, -e / 2, e, e); c.restore(); if (Math.random() < .5) this.poeira(l.x, l.y, '#fff6e6', 1, 20, .3, 6); }

    for (const o of corrida.pista.objetos) if (o.solido && perto(o.x, o.y, o.r * 1.5)) { if (alto(c, o, centro) === 'carro') { c.save(); c.translate(o.x, o.y); c.rotate(Math.round(o.a / Math.PI) * Math.PI + .06 * (o.v % 3)); const [b, t] = carro(o.v % 4, o.v % 10); c.drawImage(b, -36, -20, 72, 40); c.drawImage(t, -36, -20, 72, 40); c.restore(); } }

    this.po = this.po.filter(p => (p.t += dt) < p.vida);
    for (const p of this.po) { p.x += p.vx * dt; p.y += p.vy * dt; const f = 1 - p.t / p.vida; c.globalAlpha = f * .6; c.fillStyle = p.cor; c.beginPath(); c.arc(p.x, p.y, p.r * (1.5 - f * .5), 0, PI2); c.fill(); } c.globalAlpha = 1;

    const negro = efeito === 'escuro' ? .93 : cor.noite; if (negro) this.noite(negro, vistas, alvo, mundo, z, perto);

    // nomes, sempre na horizontal
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.font = '700 14px "Barlow Semi Condensed", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    const co = Math.cos(ang), si = Math.sin(ang);
    for (const [q, p] of fila) if (q !== alvo) { const dx = (p.x - k.x) * z, dy = (p.y - k.y) * z, x = px + dx * co - dy * si, y = py + dx * si + dy * co - 42 * z; c.lineWidth = 4; c.strokeStyle = '#17132b'; c.strokeText(q.nome, x, y); c.fillStyle = '#fff6e6'; c.fillText(q.nome, x, y); }
  }

  noite(forca, vistas, alvo, mundo, z, perto) {
    const s = this.sombra, e = 4, { c, dpr } = this, w = Math.ceil(this.cv.width / e), h = Math.ceil(this.cv.height / e); if (s.width !== w || s.height !== h) { s.width = w; s.height = h; }
    const d = s.getContext('2d'); d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = 'copy'; d.fillStyle = `rgba(9,11,40,${forca})`; d.fillRect(0, 0, w, h); d.globalCompositeOperation = 'destination-out';
    mundo(); const m = c.getTransform(); d.setTransform(m.a / e, m.b / e, m.c / e, m.d / e, m.e / e, m.f / e);
    for (const [q, p] of vistas) if (perto(p.x, p.y, 500) && !(q.caiu > 0)) {
      d.save(); d.translate(p.x, p.y); d.rotate(p.a); const r = q === alvo ? 560 : 330;
      let g = d.createRadialGradient(20, 0, 10, 20, 0, r); g.addColorStop(0, '#000'); g.addColorStop(.55, '#000a'); g.addColorStop(1, '#0000'); d.fillStyle = g; d.beginPath(); d.moveTo(14, -10); d.arc(20, 0, r, -.42, .42); d.lineTo(14, 10); d.fill();
      g = d.createRadialGradient(0, 0, 10, 0, 0, 85); g.addColorStop(0, '#000c'); g.addColorStop(1, '#0000'); d.fillStyle = g; d.beginPath(); d.arc(0, 0, 85, 0, PI2); d.fill(); d.restore();
    }
    if (forca < .6) for (const o of this.corrida.pista.objetos) if (o.tipo === 'poste' && perto(o.x, o.y, 230)) { const g = d.createRadialGradient(o.x, o.y, 6, o.x, o.y, 230); g.addColorStop(0, '#000d'); g.addColorStop(1, '#0000'); d.fillStyle = g; d.beginPath(); d.arc(o.x, o.y, 230, 0, PI2); d.fill(); }
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(s, 0, 0, w * e, h * e);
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
    const q = pista.eixo[0], w = LARGURA * this.e / 2 + 4, X = q.x * this.e + this.ox, Y = q.y * this.e + this.oy; c.strokeStyle = '#ff4a2b'; c.lineWidth = 6; c.beginPath(); c.moveTo(X - q.ty * w, Y + q.tx * w); c.lineTo(X + q.ty * w, Y - q.tx * w); c.stroke();
  }
  quadro(corrida, alvo) {
    const { c, cv, e, ox, oy } = this; c.clearRect(0, 0, cv.width, cv.height); c.drawImage(this.fundo, 0, 0);
    for (const q of corrida.ordem().reverse().sort((a, b) => (a === alvo) - (b === alvo))) { c.beginPath(); c.arc(q.x * e + ox, q.y * e + oy, q === alvo ? 13 : 9, 0, PI2); c.fillStyle = TINTAS[q.cor]; c.fill(); c.lineWidth = q === alvo ? 5 : 3; c.strokeStyle = q === alvo ? '#fff6e6' : '#17132b'; c.stroke(); if (q === alvo) { c.lineWidth = 3; c.strokeStyle = '#17132b'; c.beginPath(); c.arc(q.x * e + ox, q.y * e + oy, 16, 0, PI2); c.stroke(); } }
  }
}
