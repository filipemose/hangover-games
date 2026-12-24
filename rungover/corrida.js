// Uma corrida: simula o meu carro (e os robôs, se eu comando a sala), desenha o palpite de onde
// estão os outros e resolve os poderes. Quem sofre o efeito é quem decide se foi atingido.
import { lugar } from './pistas.js';
import { DT, PESO, novoCarro, andar, dirigir, giro, voltarPista } from './fisica.js';
import { PODERES, sortearPoder, DURA, POCA_MS, POCA_R, TIROS, VOO, garrafaEm, lugarGarrafa } from './poderes.js';

const B = { deriva: 1, queima: 2, turbo: 4, escudo: 8, roda: 16, caiu: 32, taxi: 64, tontura: 128, borra: 256, fora: 512, imune: 1024 };
const ALCANCE = 1000, MIRA = .32;                       // até onde e quão aberta é a mira da garrafada
const ALTO = 16;                                        // acima disso o carro passa por cima de poças e garrafas
const num = Number.isFinite;
export const RESSACA = ['molhado', 'gira', 'escuro'];

export class Corrida {
  // o: { pista, voltas, ressaca, largada, vagas: [[id, nome, cor, carro, robô?]], eu, relogio(), mando(), ao(tipo, dados) }
  constructor(o) {
    Object.assign(this, o);
    this.pocas = new Map(); this.garrafas = new Map(); this.caixas = this.pista.caixas.map(() => 0);
    this.saindo = []; this.vistos = new Map(); this.nEv = Date.now() % 1e9 * 10; this.t = this.largada - 1;
    this.carros = this.vagas.map(([id, nome, cor, carro, robo], i) => {
      const c = { id, nome, cor, carro, robo: !!robo, i, fim: 0, melhor: 0, ini: this.largada, volta: 0, poder: null, tiros: 0, outro: null, solto: true, sorteio: 0, quando: 0, meu: id === this.eu, ativo: true, ultimo: 0, ox: 0, oy: 0, oa: 0, ...novoCarro(this.pista, i) };
      const f = (i * .618) % 1; c.jeito = { lado: (f - .5) * 124, calma: .83 + .12 * ((i * .377) % 1), nervo: .98 + .22 * f };
      c.ax = c.x; c.ay = c.y; c.aa = c.a; c.ah = 0; return c;
    });
    this.dono = this.carros.find(c => c.meu) || null;
  }
  get correndo() { return this.t >= this.largada; }
  meu(c) { return c.meu || (c.robo && this.mando()); }
  pos(c) { return this.ordem().indexOf(c) + 1; }
  ordem() { return this.carros.filter(c => c.ativo).sort((a, b) => (a.fim || 1e15) - (b.fim || 1e15) || b.p - a.p || a.i - b.i); }
  efeito(c) {                                            // modo Ressaca: muda a cada volta
    if (!this.ressaca || c.fim || c.volta < 1) return '';
    return RESSACA[(this.pista.semente + c.volta) % RESSACA.length];
  }

  atualizar(teclas) {
    const agora = this.relogio();
    if (agora - this.t > 1500) this.t = agora - 1500;        // aba ficou parada
    while (this.t + DT * 1000 <= agora) {
      this.t += DT * 1000;
      for (const c of this.carros) if (c.ativo && this.meu(c)) this.passo(c, c.meu ? teclas : null);
    }
    this.sobra = (agora - this.t) / (DT * 1000);
    for (const [k, q] of this.pocas) if (this.t - q.em > POCA_MS) this.pocas.delete(k);
    for (const [k, r] of this.garrafas) {
      const alvo = this.carros[r.alvo], l = r.tipo === 'garrafada' && lugarGarrafa(r, this.t, this.pista);
      if (this.t - r.em > VOO[r.tipo].ms || (alvo && !this.meu(alvo) && garrafaEm(r, this.t) > alvo.p + 14)) this.garrafas.delete(k);
      else if (r.tipo === 'teleguiada' && this.naPoca(k, r)) continue;
      else if (l && this.pista.solidos.some(o => Math.hypot(o.x - l.x, o.y - l.y) < o.r)) { this.garrafas.delete(k); this.ao('quebrou', l); }
    }
  }

  // poça no caminho estoura a garrafa teleguiada: dá para se defender largando uma
  naPoca(k, r) {
    const l = lugarGarrafa(r, this.t, this.pista);
    for (const [j, q] of this.pocas) if (this.t > q.em && Math.hypot(q.x - l.x, q.y - l.y) < 80) { this.pocas.delete(j); this.garrafas.delete(k); this.ao('quebrou', l); return true; }
    return false;
  }

  passo(c, teclas) {
    c.ax = c.x; c.ay = c.y; c.aa = c.a; c.ah = c.h; c.ox = c.oy = c.oa = c.oh = 0;
    if (!this.correndo) return;
    const auto = !teclas || c.fim, ent = auto ? dirigir(c, this.pista, c.jeito) : teclas;
    // robô que já corre daquele lado da pista vai buscar a faixa de boost
    if (auto && !c.fim) { const n = this.pista.N, b = this.pista.boosts.find(b => { const d = (b.i - c.p % n + n) % n; return d > 0 && d < 22 && b.lado * c.jeito.lado > 1200; }); if (b) Object.assign(ent, dirigir(c, this.pista, { ...c.jeito, lado: b.lado })); }
    if (c.fim) { ent.turbo = false; ent.gas = ent.gas && Math.hypot(c.vx, c.vy) < 300; }
    // robô encostado num objeto não sabe dar ré: depois de um tempo, volta para a pista
    if (auto && !c.fim) { c.preso = Math.hypot(c.vx, c.vy) < 45 && !(c.roda > 0) && !(c.caiu > 0) ? (c.preso || 0) + DT : 0; if (c.preso > 1.5) { voltarPista(c, this.pista); c.preso = 0; } }
    const houve = andar(c, ent, this.pista, this.efeito(c) === 'molhado');
    if (houve) this.ao(houve, c);
    if (c.fim) return;

    const v = Math.max(0, Math.floor(c.p / this.pista.N));
    if (v > c.volta) {
      const t = this.t - c.ini; if (!c.melhor || t < c.melhor) c.melhor = Math.round(t);
      c.ini = this.t; c.volta = v;
      if (v >= this.voltas) { c.fim = Math.round(this.t - this.largada); this.ao('chegou', c); return; }
      this.ao('volta', c);
    }
    if (c.caiu > 0) return;
    // caixas
    if (!c.poder || !c.outro) for (let k = 0; k < this.caixas.length; k++) {
      const q = this.pista.caixas[k];
      if (q.i === c.fila && this.t < c.filaAte) continue;   // uma só por fileira: a outra fica para quem vem atrás
      if (this.t >= this.caixas[k] && Math.abs(q.x - c.x) < 42 && Math.abs(q.y - c.y) < 42 && c.h < 60) {
        const o = this.ordem(); this.evento('caixa', k, this.t);
        const poder = sortearPoder(o.length > 1 ? o.indexOf(c) / (o.length - 1) : 0, o.length < 2, [c.poder, c.outro?.poder], c.saiu), novo = { poder, tiros: poder === 'garrafada' ? TIROS : 1, sorteio: this.t + 700 };
        c.saiu = poder; c.fila = q.i; c.filaAte = this.t + 6000; if (c.poder) c.outro = novo; else { Object.assign(c, novo); c.quando = this.t + 1500 + Math.random() * 3500; }
        this.ao('caixa', c); break;
      }
    }
    if (c.poder && this.t > c.sorteio && (auto ? this.t > c.quando : teclas.poder && c.solto)) { this.usar(c, auto ? this.ordem()[0] === c : ent.freio); c.solto = false; }
    if (!auto && !teclas.poder) c.solto = true;
    // o que pode me atingir
    for (const [k, q] of this.pocas) if (c.h < ALTO && (q.dono !== c.i || this.t - q.em > 1200) && Math.hypot(q.x - c.x, q.y - c.y) < POCA_R) { this.evento('secou', k); this.atingir(c, 'roda', 'poca', q.dono); }
    for (const [k, r] of this.garrafas) {
      const l = r.tipo === 'garrafada' && c.h < ALTO * 2 && (r.dono !== c.i || this.t - r.em > 400) && lugarGarrafa(r, this.t, this.pista);
      if (l ? Math.hypot(l.x - c.x, l.y - c.y) < 42 : r.alvo === c.i && garrafaEm(r, this.t) >= c.p) { this.evento('estourou', k); this.atingir(c, 'roda', r.tipo, r.dono); }
    }
  }

  atingir(c, efeito, poder, de) {
    if (c.taxi > 0 || c.caiu > 0 || (efeito === 'roda' && c.imune > 0)) return;
    if (c.escudo > 0) { c.escudo = 0; this.ao('defendeu', { c, poder }); this.evento('pegou', c.i, poder, de, 1); return; }
    c[efeito] = DURA[efeito]; if (efeito === 'roda') { c.turbo = 0; c.imune = DURA.imune; }
    this.ao('atingido', { c, poder, de }); this.evento('pegou', c.i, poder, de, 0);
  }
  // poder, tiros e sorteio são do poder escolhido; o guardado fica em outro
  trocar(c) {
    if (!c?.outro) return; const { poder, tiros, sorteio } = c;
    Object.assign(c, c.outro); c.outro = poder ? { poder, tiros, sorteio } : null;
  }
  usar(c, tras) {
    const o = this.ordem().filter(x => !x.fim), eu = o.indexOf(c), k = c.poder; if (--c.tiros > 0) c.quando = this.t + 450 + Math.random() * 900; else { c.poder = null; this.trocar(c); c.quando = this.t + 1500 + Math.random() * 3500; }
    if (k === 'energetico') c.turbo = DURA.turbo;
    else if (k === 'cafe') { c.escudo = DURA.escudo; c.tontura = c.borra = c.roda = 0; }
    else if (k === 'taxi') { c.taxi = DURA.taxi; c.tontura = c.borra = c.roda = 0; }
    else if (k === 'poca') this.evento('poca', `${c.i}.${this.nEv}`, { x: Math.round(c.x - Math.cos(c.a) * 66), y: Math.round(c.y - Math.sin(c.a) * 66), dono: c.i, em: Math.round(this.t) });
    else if (k === 'garrafada') {
      const a = this.mirar(c, c.a + (tras ? Math.PI : 0));
      this.evento('garrafa', `${c.i}.${this.nEv}`, { tipo: k, x: Math.round(c.x + Math.cos(a) * 50), y: Math.round(c.y + Math.sin(a) * 50), a: Math.round(a * 1000) / 1000, dono: c.i, alvo: -1, em: Math.round(this.t) });
    } else if (k === 'teleguiada' || k === 'saideira') {
      const l = lugar(this.pista, c.p), lado = Math.round(-(c.x - l.x) * Math.sin(l.a) + (c.y - l.y) * Math.cos(l.a));
      this.evento('garrafa', `${c.i}.${this.nEv}`, { tipo: k, p: Math.round(c.p * 10) / 10 + 1.5, lado, dono: c.i, alvo: eu > 0 ? o[k === 'saideira' ? 0 : eu - 1].i : -1, em: Math.round(this.t) });
    } else if (k === 'tontura') { if (eu > 0) this.evento('tontura', o[eu - 1].i, c.i); }
    else if (k === 'borra') this.evento('borra', o.slice(0, Math.max(0, eu)).map(x => x.i), c.i);
    this.ao('usou', { c, poder: k });
  }

  // puxa a garrafada para o carro mais alinhado, já contando para onde ele vai
  mirar(c, a) {
    let melhor = MIRA, certo = a; const agora = this.relogio();
    for (const q of this.carros) {
      if (q === c || !q.ativo || q.fim || q.caiu > 0) continue;
      const v = this.vista(q, agora), d = Math.hypot(v.x - c.x, v.y - c.y); if (d > ALCANCE) continue;
      const t = d / VOO.garrafada.v, r = Math.atan2(v.y + q.vy * t - c.y, v.x + q.vx * t - c.x), erro = Math.abs(giro(r - a));
      if (erro < melhor) { melhor = erro; certo = r; }
    }
    return certo;
  }

  // ---- eventos: vão repetidos em vários pacotes, porque um pacote pode se perder
  evento(...e) { const x = [++this.nEv, ...e]; this.saindo.push([Date.now(), x]); this.aplicar(x); }
  aplicar([, tipo, a, b, de, salvo]) {
    if (tipo === 'caixa' && a in this.caixas) this.caixas[a] = Math.min(+b || 0, this.relogio()) + 4000;
    else if (tipo === 'poca' && b && num(b.x) && num(b.y) && num(b.em)) this.pocas.set(a, b);
    else if (tipo === 'secou') this.pocas.delete(a);
    else if (tipo === 'garrafa' && VOO[b?.tipo] && num(b.em) && (b.tipo === 'garrafada' ? num(b.x) && num(b.y) && num(b.a) : num(b.p) && num(b.lado))) { this.garrafas.set(a, b); this.ao('garrafa', b); }
    else if (tipo === 'estourou') { const r = this.garrafas.get(a); this.garrafas.delete(a); if (r) this.ao('estouro', r); }
    else if (tipo === 'pegou') { if (this.carros[a] && PODERES[b]) this.ao('pegou', { c: this.carros[a], poder: b, de: this.carros[de], salvo: !!salvo }); }
    else if (tipo === 'tontura' || tipo === 'borra') for (const i of [a].flat()) { const c = this.carros[i]; if (c?.ativo && this.meu(c) && !c.fim) this.atingir(c, tipo, tipo, b); }
  }

  pacote() {
    const agora = Date.now(); this.saindo = this.saindo.filter(e => agora - e[0] < 1500);
    const r = Math.round, c = this.carros.filter(c => c.ativo && this.meu(c)).map(c => {
      let f = 0; for (const k in B) if (c[k] > 0 || c[k] === true) f |= B[k];
      return [c.i, r(c.x), r(c.y), r(c.a * 100) / 100, r(c.vx), r(c.vy), r(c.p * 10) / 10, f, c.fim, c.melhor, r(c.h), c.noAr > 0 ? r(c.vh) : 0];
    });
    return c.length || this.saindo.length ? { k: this.k, t: r(this.t), c, e: this.saindo.map(e => e[1]) } : null;
  }
  receber(m, deQuemManda) {
    if (m.k !== this.k || !Array.isArray(m.c)) return;
    const agora = this.relogio();
    for (const l of m.c) {
      const c = this.carros[l?.[0]];
      if (!c || !l.every(num) || this.meu(c) || (c.robo ? !deQuemManda : c.id !== m.d) || m.t <= c.ultimo) continue;
      const [vx0, vy0, va] = [c.vx, c.vy, this.vista(c, agora)], antes = c.ultimo;
      const [, x, y, a, vx, vy, p, f, fim, melhor, h = 0, vh = 0] = l;
      const dt = Math.max(.03, (m.t - antes) / 1000); c.w = antes && dt < .5 && !(f & (B.roda | B.caiu)) ? Math.max(-4, Math.min(4, giro(a - c.a) / dt)) : 0;
      c.ultimo = m.t; Object.assign(c, { x, y, a, vx, vy, p, fim, melhor, h, vh, volta: Math.max(0, Math.floor(p / this.pista.N)) });
      for (const k in B) c[k] = k === 'deriva' || k === 'queima' || k === 'fora' ? !!(f & B[k]) : f & B[k] ? 1 : 0;
      // o erro entre o palpite e o novo dado some aos poucos, em vez de dar um pulo
      const n = this.palpite(c, agora), dx = va.x - n.x, dy = va.y - n.y;
      if (antes && dx * dx + dy * dy < 250 ** 2) { c.ox = dx; c.oy = dy; c.oa = giro(va.a - n.a); c.oh = va.h - n.h; } else c.ox = c.oy = c.oa = c.oh = 0;
      c.tErro = agora;
    }
    let v = this.vistos.get(m.d); if (!v) this.vistos.set(m.d, v = new Set());
    if (Array.isArray(m.e)) for (const e of m.e) if (Array.isArray(e) && !v.has(e[0])) { v.add(e[0]); this.aplicar(e); }
  }
  // onde o carro dos outros deve estar agora, seguindo a curva que vinha fazendo
  palpite(c, agora) {
    const t = Math.max(0, Math.min(.45, (agora - c.ultimo) / 1000)); if (!c.ultimo) return { x: c.x, y: c.y, a: c.a, h: 0 };
    const w = c.w || 0, m = w * t / 2, cs = Math.cos(m), sn = Math.sin(m);
    return { x: c.x + (c.vx * cs - c.vy * sn) * t, y: c.y + (c.vx * sn + c.vy * cs) * t, a: c.roda ? agora / 77 : c.a + w * t, h: Math.max(0, c.h + (c.vh ? c.vh * t - PESO * t * t / 2 : 0)) };
  }
  vista(c, agora) {
    if (this.meu(c)) { const s = Math.min(1, this.sobra || 0); return { x: c.ax + (c.x - c.ax) * s, y: c.ay + (c.y - c.ay) * s, a: c.aa + giro(c.a - c.aa) * s, h: c.ah + (c.h - c.ah) * s }; }
    const n = this.palpite(c, agora), k = Math.exp(-(agora - (c.tErro || 0)) / 110);
    return { x: n.x + c.ox * k, y: n.y + c.oy * k, a: n.a + c.oa * k, h: Math.max(0, n.h + (c.oh || 0) * k) };
  }

  // quem recarrega a página no meio volta para onde estava
  salvar() { const c = this.dono; return c && !c.fim && { k: this.k, p: c.p, volta: c.volta, ini: c.ini, melhor: c.melhor, nitro: c.nitro, poder: c.poder, tiros: c.tiros, sorteio: c.sorteio, outro: c.outro }; }
  retomar(s) { const c = this.dono; if (c && s?.k === this.k && num(s.p)) { Object.assign(c, s); voltarPista(c, this.pista); this.t = Math.max(this.t, this.relogio()); } }
}
