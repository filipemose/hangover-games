// Junta rede e regras: mantém o estado da sala e decide quem é o anfitrião.
// Não sabe nada de tela.
import * as J from './jogo.js';

const guardar = v => { try { sessionStorage.setItem('geogover.jogo', JSON.stringify(v)); } catch {} };
const guardado = () => { try { return JSON.parse(sessionStorage.getItem('geogover.jogo')); } catch { return null; } };

export class Partida {
  // eu: { id, nome, cor } · mundo: { fotos, km } · aoMudar: chamado a cada atualização
  constructor(rede, codigo, eu, mundo, aoMudar) {
    Object.assign(this, { rede, codigo, eu, mundo, aoMudar, g: null, jogadores: [], visto: new Map() });
  }

  // criar: abre a sala. Sem isso, a sala precisa ter alguém, ou ser a que esta aba acabou de recarregar.
  async entrar(criar) {
    this.a = await this.rede.entrar('geogover-' + this.codigo);
    if (this.rede.tipo !== 'solo') await new Promise(r => setTimeout(r, criar ? 300 : 2500));
    const outros = this.gente().filter(p => p.j.id !== this.eu.id), velho = guardado();
    const meu = !criar && velho?.codigo === this.codigo && J.valido(velho.g) ? velho.g : null;
    const erro = !criar && !outros.length && !meu ? 'vazia' : new Set(outros.map(p => p.j.id)).size >= J.MAX ? 'cheia' : null;
    if (erro) { await this.sair(); throw new Error(erro); }
    this.ord = Math.max(0, ...outros.map(p => p.j.ord)) + 1;
    this.a.publicar({ j: { ...this.eu, cor: (this.ord - 1) % 10, ord: this.ord } });
    this.mudou = Date.now();
    this.ler();
    if (!this.g && !outros.length) {
      this.g = meu ? { ...meu, t: meu.t + 1, h: this.a.eu } : { ...J.novo(this.a.eu), usadas: this.mundo.vistas() };
      this.fim = Date.now() + this.g.s * 1000;
    }
    this.relogio = setInterval(() => this.ciclo(), 200);
    this.a.aoMudar(() => { if (!this.saiu) { this.ler(); this.aoMudar(); } });
    this.ciclo();
  }
  async sair() { clearInterval(this.relogio); this.saiu = true; await this.a?.sair(); }

  gente() {
    return this.a.pessoas().map(p => ({ ...p, j: p.estado?.j }))
      .filter(p => p.j && typeof p.j.id === 'string' && /^[a-z0-9]{4,12}$/.test(p.j.id) && Number.isFinite(p.j.ord));
  }
  get anfitriao() { return !!this.g && this.g.h === this.a.eu; }
  get vivos() { return this.jogadores.map(p => p.id); }
  get jogo() { return J.jogando(this.g, this.vivos).includes(this.eu.id); }
  nome(id) { return this.visto.get(id)?.nome || 'Alguém'; }
  cor(id) { return this.visto.get(id)?.cor || 0; }
  restante() { return this.g && this.g.f !== 'sala' && this.g.f !== 'fim' ? Math.max(0, this.fim - Date.now()) / 1000 : 0; }

  ler() {
    const agora = Date.now();
    for (const p of this.gente()) this.visto.set(p.j.id, { id: p.j.id, nome: String(p.j.nome || 'Alguém').slice(0, 16), cor: p.j.cor | 0, ord: p.j.ord, em: agora });
    // quem some por poucos segundos (recarregou, trocou de rede) continua no jogo
    this.jogadores = [...this.visto.values()].filter(p => agora - p.em < 6000).sort((x, y) => x.ord - y.ord || (x.id < y.id ? -1 : 1));
    let melhor = this.g;
    for (const p of this.a.pessoas()) { const g = p.estado?.g; if (!p.eu && J.valido(g) && g.h === p.id && J.maisNovo(g, melhor)) melhor = g; }
    if (melhor === this.g) return;
    const era = this.anfitriao, antes = this.g;
    this.g = structuredClone(melhor); this.mudou = agora;
    const fim = agora + this.g.s * 1000;
    if (!antes || antes.k !== this.g.k || Math.abs(fim - this.fim) > 700) this.fim = fim;
    if (era && !this.anfitriao) this.a.publicar({ g: null });
  }

  // Sem notícia do anfitrião por alguns segundos, o próximo da fila assume.
  suceder() {
    if (!this.a.conectado()) { this.mudou = Date.now(); return; }
    if (this.anfitriao) return;
    const vez = Math.max(0, this.vivos.indexOf(this.eu.id));
    if (Date.now() - this.mudou < (this.rede.lento ? 7000 : 5000) + vez * 1500) return;
    this.g = this.g ? { ...this.g, t: this.g.t + 1, h: this.a.eu, s: this.restante() } : J.novo(this.a.eu);
    this.fim = Date.now() + this.g.s * 1000; this.publicado = null; this.mudou = Date.now();
  }

  ciclo() {
    if (this.saiu) return;
    this.ler(); this.suceder();
    if (this.anfitriao) this.comandar(g => J.passo(g, { vivos: this.vivos, mundo: this.mundo, pronto: id => this.gente().some(p => p.j.id === id && p.estado.pr === g.k), falhou: id => this.gente().some(p => p.j.id === id && p.estado.fa === g.k) }));
    if (this.g) guardar({ codigo: this.codigo, g: { ...this.g, s: this.restante() } });
    this.aoMudar();
  }

  comandar(acao) {
    if (!this.anfitriao) return;
    const g = this.g, agora = Date.now(), k = g.k;
    g.s = g.f === 'sala' || g.f === 'fim' ? 0 : Math.max(0, (this.fim - agora) / 1000);
    for (const p of this.gente()) { const c = p.estado.c; if (Array.isArray(c) && c[0] === g.k) J.chutar(g, p.j.id, String(c[1]), this.vivos); }
    acao(g);
    if (g.k !== k) this.fim = agora + g.s * 1000;
    g.s = Math.round(g.s * 10) / 10;
    const { s, v, ...resto } = g, marca = JSON.stringify(resto);
    if (marca !== this.publicado || agora - this.mudou > (this.rede.lento ? 2000 : 900)) {
      this.publicado = marca; this.mudou = agora; g.v++;
      this.a.publicar({ g: structuredClone(g) });
    }
  }

  // ---- o que a pessoa faz
  configurar(c) { this.comandar(g => { if (g.f === 'sala') Object.assign(g.cfg, c); }); this.aoMudar(); }
  comecar() { this.comandar(g => { if (g.f === 'sala' || g.f === 'fim') J.comecar(g, this.vivos, this.mundo); }); this.aoMudar(); }
  voltar() { this.comandar(g => { g.f = 'sala'; g.k++; }); this.aoMudar(); }
  avancar() { this.comandar(g => J.avancar(g, this.vivos, this.mundo)); this.aoMudar(); }
  encerrar() { this.comandar(g => J.encerrar(g, this.vivos, this.mundo)); this.aoMudar(); }
  carregada(k) { this.a.publicar({ pr: k }); }
  falhou(k) { this.a.publicar({ fa: k }); }
  retomar() { this.comandar(g => J.retomar(g, this.mundo)); this.aoMudar(); }
  chutar(pais) { this.meu = [this.g.k, pais]; this.a.publicar({ c: this.meu }); this.aoMudar(); }
  get chute() { return this.meu?.[0] === this.g?.k ? this.meu[1] : null; }
  jaChutou(id) { return !!this.g.ch[id] || this.gente().some(p => p.j.id === id && p.estado.c?.[0] === this.g.k); }
}
