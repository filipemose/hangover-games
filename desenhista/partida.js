// Junta rede e regras: mantém o estado da sala, decide quem é o anfitrião
// e transmite o desenho. Não sabe nada de tela.
import * as J from './jogo.js';
import { Acervo, ehTexto, abrirTexto } from './tinta.js';

const bytes = o => new TextEncoder().encode(JSON.stringify(o)).length;
const valido = g => g && typeof g === 'object' && Number.isFinite(g.t) && Number.isFinite(g.v) && Array.isArray(g.log) && g.cfg && g.pts && g.ok && g.lido && Array.isArray(g.e) && Array.isArray(g.par) && g.vt && J.MODOS[g.cfg.m];
// { palavra: quando apareceu }, no navegador; sem armazenamento, vale enquanto a página estiver aberta
let lembradas = {};
const memoria = v => {
  try { if (v) localStorage.setItem('rabisco.vistas', JSON.stringify(v)); else v = JSON.parse(localStorage.getItem('rabisco.vistas')); } catch {}
  lembradas = v && typeof v === 'object' ? v : lembradas; J.lembrar(lembradas);
  return lembradas;
};
memoria();
const loja = v => { try { return v ? sessionStorage.setItem('rabisco.tinta', v) : sessionStorage.getItem('rabisco.tinta'); } catch { return null; } };

export class Partida {
  // eu: { id, nome, cor } · tela: a Tela onde o desenho aparece · aoMudar: chamado a cada atualização
  constructor(rede, codigo, eu, tela, aoMudar) {
    Object.assign(this, { rede, codigo, eu, tela, aoMudar, g: null, jogadores: [], visto: new Map(), msgs: [], acervo: new Acervo(eu.id), noQuadro: {} });
  }
  async entrar() {
    this.a = await this.rede.entrar('sala-' + this.codigo);
    this.b = await this.rede.entrar('tinta-' + this.codigo);
    await new Promise(r => setTimeout(r, 2000));          // tempo de ouvir quem já está
    const outros = this.gente().filter(p => p.j.id !== this.eu.id);
    if (new Set(outros.map(p => p.j.id)).size >= J.MAX) { await this.sair(); throw new Error('cheia'); }
    this.ord = Math.max(0, ...outros.map(p => p.j.ord)) + 1;
    this.a.publicar({ j: { ...this.eu, ord: this.ord } });
    this.mudou = Date.now();
    this.t1 = setInterval(() => this.ciclo(), 200);
    this.t2 = setInterval(() => this.tinta(), 100);
    this.a.aoMudar(() => { this.ler(); this.aoMudar(); });
    this.b.aoMudar(() => this.tinta());
    this.ciclo();
  }
  async sair() { clearInterval(this.t1); clearInterval(this.t2); this.saiu = true; await Promise.all([this.a?.sair(), this.b?.sair()]); }

  gente() {
    return this.a.pessoas().map(p => ({ ...p, j: p.estado.j }))
      .filter(p => p.j && typeof p.j.id === 'string' && p.j.id.length < 12 && Number.isFinite(p.j.ord));
  }
  get anfitriao() { return !!this.g && this.g.h === this.a.eu; }
  get desenhando() {
    const g = this.g; if (!g) return false;
    if (g.f === 'desenho') return g.d === this.eu.id;
    return g.f === 'todos' || (g.f === 'passo' && this.tarefa()?.tipo === 'desenho');
  }
  pronto(id) { return this.gente().some(p => p.j.id === id && p.estado.pr === this.g.k); }
  presente(id) { return this.jogadores.some(p => p.id === id); }
  info() {
    const g = this.g, existe = (id, k) => { const b = this.acervo.ler(id, k); return !!b && (b.completo || this.presente(id)); };
    return { pronto: id => this.pronto(id), existe, autores: () => [...new Set([...this.jogadores.map(p => p.id), ...this.acervo.deles.keys()])].filter(id => existe(id, g.k)) };
  }

  // Telefone sem fio: o que esta pessoa faz agora. O último item válido da sequência
  // manda: frase pede desenho, desenho pede frase, nada pede uma frase nova.
  // null: não participa · undefined: ainda chegando
  tarefa() {
    const g = this.g, eu = g.par.indexOf(this.eu.id);
    if (g.f !== 'passo' && g.f !== 'junta' || g.cfg.m !== 'fone' || eu < 0) return null;
    if (this.tk !== g.k) { this.tk = g.k; this.tdesde = Date.now(); this.tf = undefined; }
    if (this.tf) return this.tf;
    const i = g.k - g.b, n = g.par.length, c = ((eu - i) % n + n) % n, espera = Date.now() - this.tdesde;
    for (let j = i - 1; j >= 0; j--) {
      const quem = J.autor(g, c, j), b = this.acervo.ler(quem, g.b + j);
      if (b?.completo) return this.tf = ehTexto(b.s) ? { tipo: 'desenho', texto: abrirTexto(b.s) } : { tipo: 'texto', quem, k: g.b + j };
      if (this.presente(quem) && espera < (b ? 8000 : 2500)) return undefined;
    }
    return this.tf = { tipo: 'texto' };
  }

  ler() {
    const agora = Date.now(), gente = this.gente();
    for (const p of gente) this.visto.set(p.j.id, { ...p.j, nome: String(p.j.nome || 'Alguém').slice(0, 16), cor: p.j.cor | 0, em: agora, h: p.id });
    // quem some por poucos segundos (recarregou, trocou de rede) continua no jogo
    this.jogadores = [...this.visto.values()].filter(p => agora - p.em < 5000).sort((x, y) => x.ord - y.ord || (x.id < y.id ? -1 : 1));
    let melhor = this.g;
    for (const p of this.a.pessoas()) if (!p.eu && valido(p.estado.g) && p.estado.g.h === p.id && J.maisNovo(p.estado.g, melhor)) melhor = p.estado.g;
    if (melhor !== this.g) {
      const era = this.anfitriao;
      this.g = structuredClone(melhor); this.mudou = agora; this.fim = agora + this.g.s * 1000;
      if (era && !this.anfitriao) this.a.publicar({ g: null });
    }
  }

  // Sem notícia do anfitrião por alguns segundos, o próximo da fila assume.
  suceder() {
    if (this.anfitriao || !this.a.conectado()) { if (!this.a.conectado()) this.mudou = Date.now(); return; }
    const parado = Date.now() - this.mudou;
    const fila = this.gente().filter(p => p.id !== this.g?.h).sort((x, y) => x.j.ord - y.j.ord || (x.id < y.id ? -1 : 1));
    const vez = fila.findIndex(p => p.eu);
    if (vez < 0 || parado < (this.g ? 4500 : 300) + vez * 2500) return;
    if (this.g) { this.g.h = this.a.eu; this.g.t++; this.g.v++; this.fim = Date.now() + this.g.s * 1000; }
    else this.g = J.novo(this.a.eu);
    this.mudou = Date.now();
    this.publicado = '';
    this.antes = new Set(this.jogadores.map(p => p.id));
  }

  ciclo() {
    if (this.saiu) return;
    this.ler(); this.suceder();
    this.anotar();
    if (this.anfitriao) { this.comandar(g => J.passo(g, this.info())); this.anotar(); }
    this.aoMudar();
  }

  // Todos anotam as palavras que aparecem, para elas descansarem também em outra sala e com outro anfitrião.
  anotar() {
    const g = this.g, vez = g && `${g.id}.${g.k}.${g.cfg.m}`;
    if (!g || g.f === 'sala' || vez === this.anotada) return;
    this.anotada = vez;
    const v = memoria(), agora = Date.now();
    for (const p of J.aparecendo(g)) v[p] = agora;
    memoria(v);
  }

  comandar(acao) {
    if (!this.anfitriao) return;
    const g = this.g, agora = Date.now(), fase = g.f + g.k;
    g.s = Math.max(0, (this.fim - agora) / 1000) || 0;
    J.presentes(this.jogadores.map(p => p.id));
    const ids = new Set(this.jogadores.map(p => p.id));
    for (const p of this.jogadores) if (!this.antes?.has(p.id) && p.id !== this.eu.id) J.avisar(g, 'entrou', p.id, p.nome);
    for (const id of this.antes || []) if (!ids.has(id)) J.avisar(g, 'saiu', id, this.visto.get(id)?.nome || 'Alguém');
    this.antes = ids;
    for (const p of this.gente()) {
      const { m, e, vt } = p.estado, id = p.j.id;
      if (Array.isArray(m)) for (const [n, texto] of m) if (n > (g.lido[id] || 0)) { g.lido[id] = n; J.mensagem(g, id, texto); }
      if (Array.isArray(e) && id === g.d && e[0] === g.k) J.escolher(g, e[1]);
      if (Array.isArray(vt) && vt[0] === g.k) J.votar(g, id, vt[1]);
    }
    acao(g);
    if (g.f + g.k !== fase) this.fim = agora + g.s * 1000;
    if (Object.keys(g.lido).length > 24) for (const id in g.lido) if (!ids.has(id)) delete g.lido[id];
    g.s = Math.round(g.s * 10) / 10;
    const { s, v, ...resto } = g, marca = JSON.stringify(resto);
    if (marca !== this.publicado || agora - this.mudou > 900) {
      while (bytes(g) > 2900 && g.log.length > 1) g.log.shift();
      this.publicado = marca; this.mudou = agora; g.v++;
      this.a.publicar({ g: structuredClone(g) });
    }
  }

  // ---- o que a pessoa faz
  configurar(c) { this.comandar(g => { if (g.f === 'sala') Object.assign(g.cfg, c); }); this.aoMudar(); }
  comecar() { this.comandar(g => J.comecar(g)); this.aoMudar(); }
  voltar() { this.comandar(g => { g.f = 'sala'; }); this.aoMudar(); }
  avancar() { this.comandar(g => J.avancar(g, this.info())); this.aoMudar(); }
  marcarPronto(sim) { this.a.publicar({ pr: sim ? this.g.k : null }); this.aoMudar(); }
  votar(i) { this.a.publicar({ vt: [this.g.k, i] }); this.aoMudar(); }
  escrever(texto) { if (this.g.f === 'passo') { this.acervo.escrever(this.g.k, texto); this.tinta(); } }
  escolher(i) { this.a.publicar({ e: [this.g.k, i] }); }
  dizer(texto) {
    this.ultima = Math.max(Date.now(), (this.ultima || 0) + 1);
    this.msgs = [...this.msgs, [this.ultima, texto.slice(0, 60)]].slice(-4);
    this.a.publicar({ m: this.msgs });
  }
  restante() { return this.g?.s && this.g.f !== 'sala' ? Math.max(0, this.fim - Date.now()) / 1000 : 0; }

  // ---- desenho
  riscar(t) { if (this.desenhando) { this.acervo.acrescentar(this.g.k, t); this.mostrar(); } }
  // Mantém a folha igual ao que deve aparecer nela: a de quem desenha, ou a minha.
  mostrar() {
    const g = this.g, quem = g.cfg.m === 'adivinha' ? g.d : this.eu.id, b = this.acervo.ler(quem, g.k), q = this.noQuadro;
    const chave = g.id + '.' + g.k + '.' + quem + '.' + (b?.sid || '');
    if (q.chave !== chave) { q.chave = chave; q.n = 0; this.tela.zerar(); }
    if (b && !ehTexto(b.s) && b.s.length > q.n) { this.tela.receber(b.s.slice(q.n)); q.n = b.s.length; }
  }
  tinta() {
    const g = this.g, ac = this.acervo; if (!g || this.saiu) return;
    if (this.gid !== g.id) {
      this.gid = g.id; ac.meus.clear(); ac.deles.clear();
      try { const v = JSON.parse(loja()); if (v?.id === g.id) ac.meus = new Map(v.meus); } catch {}
    }
    ac.esquecer(g.b);
    const pedidos = [];
    for (const p of this.b.pessoas()) if (!p.eu && typeof p.estado.p === 'string') {
      ac.receber(p.estado.p, p.estado.t);
      const q = p.estado.q?.[this.eu.id]; if (Array.isArray(q)) pedidos.push(q);
    }
    this.mostrar();
    const { lento, vagas } = this.rede, junta = g.f === 'junta';
    // Na rede com cota, desenho que ninguém está vendo só é enviado quando fica pronto.
    const calado = lento && g.cfg.m !== 'adivinha' && this.desenhando && !this.pronto(this.eu.id);
    if (!calado || !this.t) this.t = ac.pacote(g.b, this.desenhando || junta ? g.k : -1, pedidos, vagas, lento && g.cfg.m !== 'adivinha');
    let q = ac.pedidos(g.b);
    if (lento && g.f === 'desenho') {
      // ao vivo sempre falta o último pedacinho; só pede o que continua faltando
      const agora = Date.now(), m = JSON.stringify(q);
      if (m !== this.qm) { this.qm = m; this.qem = agora; }
      if (agora - this.qem < 1500) q = this.qant || {};
    }
    this.qant = q;
    const x = { t: this.t, q }, m = JSON.stringify(x);
    // quem não tem nada a mostrar nem a pedir fica calado
    const vazio = !this.enviado && !x.t.a.length && !Object.keys(q).length;
    if (m !== this.enviado && !vazio) { this.enviado = m; this.b.publicar({ p: this.eu.id, ...x }); }
    const total = [...ac.meus.values()].reduce((n, b) => n + b.s.length, 0) + g.k;
    if (total !== this.salvo && Date.now() - (this.salvoEm || 0) > 800) { this.salvo = total; this.salvoEm = Date.now(); loja(JSON.stringify({ id: g.id, meus: [...ac.meus] })); }
  }
}
