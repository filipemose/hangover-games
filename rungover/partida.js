// Junta sala, malha e corrida: quem comanda, quando larga, pontos e o campeonato.
// Quem comanda (o anfitrião) publica g; se sair, o próximo da fila continua dali.
import { entrarNaSala } from './rede.js';
import { Malha } from './malha.js';
import { Corrida } from './corrida.js';
import { MODELOS, doRobo } from './carros.js';
import { pista, sortearPista, CENARIOS } from './pistas.js';

export const MAX = 10, CORES = 10, PONTOS = [15, 12, 10, 8, 6, 5, 4, 3, 2, 1], LARGA = 6500, PLACAR = 12;
const ROBOS = ['Seu Juca', 'Dona Neide', 'Tonhão', 'Biu', 'Marreco', 'Cida', 'Jurema', 'Pardal', 'Zeca'];
const RITMO = 50, FINAL = 30000;                      // 20 pacotes por segundo; 30 s para o resto chegar

// f: sala, corre, placar ou fim · k: número da corrida, nunca se repete · ci: qual do campeonato
// l: hora da largada no relógio da sala · vagas: quem corre · res: [vaga, tempo, melhor volta, pontos]
// t/v: mandato e versão · h: quem comanda · a: relógio da sala ao publicar
const novo = h => ({ t: 1, v: 1, h, f: 'sala', cfg: { n: 4, b: 0, rs: false }, k: 0, ci: 0, pista: 0, cens: [], l: 0, vagas: [], pts: {}, res: [], s: 0 });
const maisNovo = (a, b) => !b || a.t > b.t || (a.t === b.t && (a.h === b.h ? a.v > b.v : a.h < b.h));
const valido = g => g && [g.t, g.v, g.k, g.l, g.pista].every(Number.isFinite) && g.cfg && Array.isArray(g.vagas) && Array.isArray(g.res) && g.pts && g.vagas.length <= MAX;
const embaralhar = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

export class Partida {
  // eu: { id, nome, cor, carro } · ao(tipo, dados): o que acontece na corrida · aoMudar(): a sala mudou
  constructor(codigo, eu, ao, aoMudar) {
    Object.assign(this, { codigo, eu, ao, aoMudar, g: null, jogadores: [], visto: new Map(), corrida: null, dif: 0, amostras: [], teclas: { gas: false, freio: false, vira: 0, mao: false, turbo: false, poder: false } });
  }
  async entrar() {
    this.sala = await entrarNaSala(this.codigo, this.eu.id);
    await new Promise(r => setTimeout(r, 1800));          // tempo de ouvir quem já está
    const outros = this.gente().filter(p => !p.eu);
    if (outros.length >= MAX) { await this.sala.sair(); throw new Error('cheia'); }
    this.ord = Math.max(0, ...outros.map(p => p.estado.j.ord)) + 1;
    this.sala.publicar({ j: this.jota() });
    this.malha = new Malha(this.sala, id => id === this.eu.id ? this.ord : this.visto.get(id)?.ord || 0, m => this.pacote(m));
    this.mudou = Date.now();
    this.sala.aoMudar(() => { this.ler(); this.aoMudar(); });
    this.t1 = setInterval(() => this.ciclo(), 250);
    this.t2 = setInterval(() => this.transmitir(), RITMO);
    this.ciclo();
  }
  jota() { return { nome: this.eu.nome, cor: this.eu.cor, carro: this.eu.carro, ord: this.ord }; }
  apresentar() { this.sala.publicar({ j: this.jota() }); this.ler(); this.aoMudar(); }
  async sair() { this.saiu = true; clearInterval(this.t1); clearInterval(this.t2); this.malha.fechar(); await this.sala.sair(); }

  gente() { return this.sala.pessoas().filter(p => p.estado.j && Number.isFinite(p.estado.j.ord)); }
  get mando() { return !!this.g && this.g.h === this.eu.id; }
  relogio() { return Date.now() + this.dif; }

  ler() {
    const agora = Date.now();
    for (const p of this.gente()) { const j = p.estado.j; this.visto.set(p.id, { id: p.id, eu: p.eu, nome: String(j.nome || 'Alguém').slice(0, 16), cor: Math.abs(j.cor | 0) % CORES, carro: Math.abs(j.carro | 0) % MODELOS.length, ord: j.ord, r: p.estado.r, em: agora }); }
    // quem some por poucos segundos (recarregou, trocou de rede) continua no jogo
    this.jogadores = [...this.visto.values()].filter(p => agora - p.em < 5000).sort((a, b) => a.ord - b.ord || (a.id < b.id ? -1 : 1));
    let melhor = this.g;
    for (const p of this.sala.pessoas()) if (!p.eu && valido(p.estado.g) && p.estado.g.h === p.id && maisNovo(p.estado.g, melhor)) melhor = p.estado.g;
    if (melhor !== this.g) {
      const era = this.mando; this.g = structuredClone(melhor); this.mudou = agora;
      if (!this.amostras.length) this.dif = this.g.a - agora;
      if (era) this.sala.publicar({ g: null });
    }
    this.preparar();
  }

  // ---- relógio: pergunta a hora a quem comanda e fica com a resposta mais rápida
  pacote(m) {
    if (m.q) return this.malha.enviar({ para: m.d, r: m.q, h: this.relogio() });
    if (m.r) {
      const ida = Date.now() - m.r; if (m.d !== this.g?.h || !(ida >= 0 && ida < 3000) || !Number.isFinite(m.h)) return;
      this.amostras = [...this.amostras, { ida, dif: m.h + ida / 2 - Date.now(), de: m.d }].slice(-12);
      const b = this.amostras.reduce((a, x) => x.ida < a.ida ? x : a);
      this.dif += Math.abs(b.dif - this.dif) > 80 ? b.dif - this.dif : (b.dif - this.dif) * .3; this.ida = b.ida; return;
    }
    this.corrida?.receber(m, m.d === this.g?.h);
  }

  suceder() {
    if (this.mando) return;
    if (!this.sala.conectado()) { this.mudou = Date.now(); return; }
    const aqui = this.gente(), dono = this.g && aqui.some(p => p.id === this.g.h);
    this.semDono = this.g && !dono ? this.semDono || Date.now() : 0;
    const fila = aqui.filter(p => p.id !== this.g?.h).sort((a, b) => a.estado.j.ord - b.estado.j.ord || (a.id < b.id ? -1 : 1)), vez = fila.findIndex(p => p.eu);
    const parado = Date.now() - (this.semDono || this.mudou);
    if (vez < 0 || parado < (!this.g ? 300 : this.semDono ? 2500 : 9000) + vez * 2500) return;
    if (this.g) { this.g.h = this.eu.id; this.g.t++; } else { this.g = novo(this.eu.id); this.dif = 0; }
    this.amostras = []; this.publicar();
  }

  ciclo() {
    if (this.saiu) return;
    this.ler(); this.suceder();
    const g = this.g; if (!g) return;
    if (this.mando) this.comandar();
    else if ((this.nq = (this.nq || 0) + 1) % (this.amostras.length < 6 ? 1 : 16) === 0) this.malha.enviar({ para: g.h, q: Date.now() });
    this.aoMudar();
  }
  publicar() { const g = this.g; g.v++; g.a = Math.round(this.relogio()); this.mudou = Date.now(); this.sala.publicar({ g: structuredClone(g) }); this.preparar(); this.aoMudar(); }

  comandar() {
    const g = this.g, agora = this.relogio();
    if (g.f === 'corre' && this.corrida) {
      const c = this.corrida, aqui = new Set(this.jogadores.map(p => p.id));
      for (const p of this.jogadores) { const x = c.carros.find(x => x.id === p.id); if (x && !x.fim && p.r?.[0] === g.k && p.r[1] > 0) { x.fim = p.r[1]; x.melhor = p.r[2]; } }
      const gente = c.carros.filter(x => !x.robo && aqui.has(x.id)), feitos = c.carros.filter(x => x.fim);
      const primeiro = feitos.length ? Math.min(...feitos.map(x => x.fim)) + g.l : Infinity;
      if (feitos.length && !g.fecha) { g.fecha = Math.round(primeiro + FINAL); this.publicar(); }
      const ultimo = Math.max(0, ...gente.map(x => x.fim)) + g.l;
      // sem ninguém de verdade na pista não há por que esperar
      if ((gente.length && gente.every(x => x.fim) && agora > ultimo + 3000) || agora > (g.fecha || g.l + 420000) || !gente.length) this.encerrar();
    } else if (g.f === 'placar') {
      if (agora > g.s) this.seguir();
    }
    if (Date.now() - this.mudou > 2500) this.publicar();
  }
  encerrar() {
    const g = this.g, aqui = new Set(this.jogadores.map(p => p.id));
    const o = this.corrida.ordem().filter(x => x.robo || x.fim || aqui.has(x.id));
    g.res = o.map((x, i) => { const p = x.fim ? PONTOS[i] : Math.min(1, PONTOS[i]); g.pts[x.id] = (g.pts[x.id] || 0) + p; return [x.i, x.fim, x.melhor, p]; });
    g.f = 'placar'; g.s = Math.round(this.relogio() + PLACAR * 1000); this.publicar();
  }
  seguir() { const g = this.g; if (g.ci + 1 >= g.cfg.n) { g.f = 'fim'; this.publicar(); } else { g.ci++; this.largar(); } }

  // ---- botões de quem comanda
  configurar(x) { if (this.mando && this.g.f === 'sala') { Object.assign(this.g.cfg, x); this.publicar(); } }
  comecar() { if (!this.mando) return; Object.assign(this.g, { ci: 0, pts: {}, cens: embaralhar(CENARIOS.map((_, i) => i)) }); this.largar(); }
  voltar() { if (this.mando) { this.g.f = 'sala'; this.publicar(); } }
  largar() {
    const g = this.g, livres = new Set(Array.from({ length: CORES }, (_, i) => i)), gente = this.jogadores.slice(0, MAX);
    const cor = q => { const c = livres.has(q) ? q : [...livres][0]; livres.delete(c); return c; };
    const vagas = gente.map(p => [p.id, p.nome, cor(p.cor), p.carro, 0]);
    for (let i = 0; i < Math.min(g.cfg.b, MAX - gente.length); i++) vagas.push(['robo' + i, ROBOS[i], cor(-1), doRobo(i), 1]);
    // na primeira a vaga é no sorteio; depois, quem está na frente larga atrás
    g.vagas = embaralhar(vagas).sort((a, b) => (g.pts[a[0]] || 0) - (g.pts[b[0]] || 0));
    Object.assign(g, { f: 'corre', k: g.k + 1, pista: sortearPista(g.cens[g.ci % g.cens.length]), res: [], fecha: 0, l: Math.round(this.relogio() + LARGA) });
    this.publicar();
  }

  // ---- a corrida em si
  preparar() {
    const g = this.g; if (!g) return;
    if (g.f === 'sala') { this.corrida = null; return; }
    if (this.corrida?.k === g.k) {
      const aqui = new Set(this.jogadores.map(p => p.id));
      for (const c of this.corrida.carros) if (!c.robo && !c.fim) c.ativo = aqui.has(c.id);
      return;
    }
    if (g.f !== 'corre') { if (!this.corrida) this.corrida = null; return; }
    const c = this.corrida = new Corrida({
      pista: pista(g.pista), k: g.k, voltas: 3, ressaca: g.cfg.rs, largada: g.l, vagas: g.vagas, eu: this.eu.id,
      relogio: () => this.relogio(), mando: () => this.mando,
      ao: (tipo, d) => { if (tipo === 'chegou' && d.meu) this.sala.publicar({ r: [g.k, d.fim, d.melhor] }); this.ao(tipo, d); },
    });
    c.retomar(this.guardado?.(undefined));
    this.ao('nova', c);
  }
  transmitir() {
    const c = this.corrida; if (!c || this.saiu || this.g.f === 'sala') return;
    c.atualizar(this.teclas);                          // continua valendo com a aba escondida
    const p = this.sala.pessoas().length > 1 && c.pacote(); if (p) this.malha.enviar(p);
    if (c.correndo && Date.now() - (this.tg || 0) > 1000) { this.tg = Date.now(); this.guardado?.(c.salvar() || null); }
  }
}
