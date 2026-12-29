// Junta sala, regras e robôs. Quem comanda (o anfitrião) embaralha, confere as jogadas e publica g.
// As cartas de cada um vão cifradas para ele: os outros navegadores recebem, mas não conseguem ler.
// Se quem comanda sair, o próximo da fila assume e a mão em andamento é dada de novo.
import { entrarNaSala } from './rede.js';
import { novoJogo, darCartas, agir, continuar, vencedor, dupla, parceiro, vale, VERSOES } from './regras.js';
import { decidir, chance, melhorManilha } from './robos.js';
import { LISTA, NOMES, GESTOS } from './bichos.js';

export const SINAIS = { zap: 3, copas: 2, espadilha: 1, picafumo: 0 };
const ROBOS = ['Seu Juca', 'Dona Neide', 'Tonhão', 'Biu'], ORDEM = [0, 2, 1, 3], ESPERA = { vaza: 1900, fim: 4200 };
// f: sala, jogo ou fim · lug: quem está em cada lugar · t/v: mandato e versão · h: quem comanda · a: relógio de quem comanda
const novo = h => ({ t: 1, v: 1, h, a: 0, f: 'sala', cfg: { versao: 'paulista', tempo: 30 }, lug: [null, null, null, null], k: 0, pontos: [0, 0], m: null, vale: 1, c: null, pk: null, prazo: 0 });
const maisNovo = (a, b) => !b || a.t > b.t || (a.t === b.t && (a.h === b.h ? a.v > b.v : a.h < b.h));
const valido = g => g && [g.t, g.v, g.k].every(Number.isFinite) && VERSOES[g.cfg?.versao] && Array.isArray(g.lug) && g.lug.length === 4 && ['sala', 'jogo', 'fim'].includes(g.f) && (g.f === 'sala' || g.m);
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))), de64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), EC = { name: 'ECDH', namedCurve: 'P-256' };
const nomeCurto = s => String(s || 'Alguém').slice(0, 16);

export class Partida {
  // eu: { id, nome, bicho } · ao(tipo, dados): sinal, olhar, opinião · aoMudar(): o estado mudou
  constructor(codigo, eu, ao, aoMudar) { Object.assign(this, { codigo, eu, ao, aoMudar, g: null, jogadores: [], visto: new Map(), J: null, dif: 0, feitos: new Map(), cartas: null, sinais: [], chaves: new Map(), ultimoSinal: new Map() }); }
  async entrar(guardada) {
    this.par = await crypto.subtle.generateKey(EC, false, ['deriveKey']); this.pk = b64(await crypto.subtle.exportKey('raw', this.par.publicKey));
    this.sala = await entrarNaSala('' + this.codigo, this.eu.id);
    if (guardada?.g?.h === this.eu.id) { this.g = guardada.g; this.J = guardada.J; this.g.v += 5; this.cifradas = null; } else await new Promise(r => setTimeout(r, 1700));
    const outros = this.gente().filter(p => !p.eu); this.lerG();
    if (outros.length > 3 && !this.g?.lug.some(l => l?.id === this.eu.id) && !this.g?.lug.some(l => this.vago(l))) { await this.sala.sair(); throw new Error('cheia'); }
    this.ord = Math.max(0, ...outros.map(p => p.estado.j.ord)) + 1; this.apresentar(); this.mudou = Date.now();
    this.sala.aoMudar(() => { this.ler(); this.aoMudar(); }); this.sala.aoRecado(m => this.recado(m)); this.t1 = setInterval(() => this.ciclo(), 200); this.ciclo();
  }
  apresentar() { this.sala.publicar({ j: { nome: this.eu.nome, bicho: this.eu.bicho, ord: this.ord, pk: this.pk } }); }
  async sair() { this.saiu = true; clearInterval(this.t1); await this.sala.sair(); }
  gente() { return this.sala.pessoas().filter(p => p.estado.j && Number.isFinite(p.estado.j.ord)); }
  get mando() { return !!this.g && this.g.h === this.eu.id; }
  get lugar() { return this.g ? this.g.lug.findIndex(l => l?.id === this.eu.id) : -1; }
  relogio() { return Date.now() + this.dif; }
  aqui(id) { const p = this.visto.get(id); return !!p && Date.now() - p.em < 8000; }
  vago(l) { return !l || l.robo || !this.aqui(l.id); }

  lerG() {
    let melhor = this.g; for (const p of this.sala.pessoas()) if (!p.eu && valido(p.estado.g) && p.estado.g.h === p.id && maisNovo(p.estado.g, melhor)) melhor = p.estado.g;
    if (melhor === this.g) return; const era = this.mando; this.g = structuredClone(melhor); this.mudou = Date.now(); this.dif = this.g.a - Date.now(); this.J = null; if (era) this.sala.publicar({ g: null }); this.decifrar();
  }
  ler() {
    const agora = Date.now(); for (const p of this.gente()) { const j = p.estado.j; this.visto.set(p.id, { id: p.id, eu: p.eu, nome: nomeCurto(j.nome), bicho: LISTA.includes(j.bicho) ? j.bicho : LISTA[0], ord: j.ord, pk: String(j.pk || ''), a: p.estado.a, em: agora }); }
    this.jogadores = [...this.visto.values()].filter(p => agora - p.em < 8000).sort((a, b) => a.ord - b.ord || (a.id < b.id ? -1 : 1)); this.lerG();
    if (this.mando) for (const p of this.jogadores) if (p.a && p.a.id !== this.feitos.get(p.id)) { this.feitos.set(p.id, p.a.id); this.aplicar(p.id, p.a); }
  }
  suceder() {
    if (this.mando) return; if (!this.sala.conectado()) { this.mudou = Date.now(); return; }
    const aqui = this.gente(), dono = this.g && aqui.some(p => p.id === this.g.h); this.semDono = this.g && !dono ? this.semDono || Date.now() : 0;
    const fila = aqui.filter(p => p.id !== this.g?.h).sort((a, b) => a.estado.j.ord - b.estado.j.ord || (a.id < b.id ? -1 : 1)), vez = fila.findIndex(p => p.eu), parado = Date.now() - (this.semDono || this.mudou);
    if (vez < 0 || parado < (!this.g ? 200 : this.semDono ? 4500 : 9000) + vez * 2500) return;
    if (!this.g) this.g = novo(this.eu.id); else { this.g.h = this.eu.id; this.g.t++; } this.dif = 0;
    const g = this.g; if (g.f === 'jogo') { const J = this.J = novoJogo(g.cfg.versao); Object.assign(J, { pontos: [...g.pontos], n: g.m.n, pe: g.m.pe, m: g.m, ev: g.m.ev.at(-1)?.[0] || 0 }); if (g.m.fase !== 'fim') { J.pe = (J.pe + 3) % 4; this.dar(); } }
    this.passoVisto = -1; this.publicar();
  }
  ciclo() { if (this.saiu) return; this.ler(); this.suceder(); if (this.mando) this.comandar(); else if (this.pendente && this.pendente.p === this.g?.m?.passo && Date.now() - this.pendente.em > 1500) this.enviar(this.pendente.a); this.aoMudar(); }
  publicar() { const g = this.g; if (this.J) Object.assign(g, { m: this.J.m, pontos: this.J.pontos, vale: vale(this.J) }); g.v++; g.a = Date.now(); this.mudou = Date.now(); this.sala.publicar({ g: structuredClone(g) }); this.guardar?.({ g, J: this.J }); this.cifrar(); this.aoMudar(); }

  // ---- cartas em segredo
  async chaveCom(pk) { if (!this.chaves.has(pk)) this.chaves.set(pk, crypto.subtle.importKey('raw', de64(pk), EC, false, []).then(p => crypto.subtle.deriveKey({ name: 'ECDH', public: p }, this.par.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']))); return this.chaves.get(pk); }
  maoDe(s) { const J = this.J, m = J.m; return { n: m.n, k: this.g.k, minhas: m.cega ? [null, null, null] : J.maos[s], par: m.esp === dupla(s) ? J.maos[parceiro(s)] : null }; }
  async cifrar() {
    const g = this.g, J = this.J; if (!J || g.f !== 'jogo') return; const s0 = this.lugar; if (s0 >= 0) { const c = this.maoDe(s0); if (this.cartas?.n !== c.n || this.cartas?.k !== c.k) this.cartas = c; }
    const pks = g.lug.map(l => l && !l.robo && l.id !== this.eu.id ? this.visto.get(l.id)?.pk || '' : ''), marca = [g.k, J.n, ...pks].join('|'); if (marca === this.cifradas) return; this.cifradas = marca;
    try { const c = await Promise.all(pks.map(async (pk, s) => { if (!pk) return null; const iv = crypto.getRandomValues(new Uint8Array(12)); return b64(iv) + '.' + b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await this.chaveCom(pk), new TextEncoder().encode(JSON.stringify(this.maoDe(s))))); })); if (marca !== this.cifradas || !this.mando) return; g.c = c; g.pk = this.pk; this.publicar(); } catch (e) { console.warn('truco: cifra', e); this.cifradas = null; }
  }
  async decifrar() {
    const g = this.g, x = g.c?.[this.lugar]; if (!x || x === this.lida || !g.pk) return; this.lida = x;
    try { const [iv, d] = x.split('.').map(de64), c = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await this.chaveCom(g.pk), d))); this.cartas = c; this.aoMudar(); } catch { /* cifrada para a chave de antes de eu recarregar; quem comanda já manda outra */ }
  }

  // ---- o que eu faço
  fazer(a) { const m = this.g?.m; if (!m) return; if (this.mando) return void this.aplicar(this.eu.id, { ...a, p: m.passo }); this.pendente = { a, p: m.passo }; this.enviar(a); }
  enviar(a) { if (this.pendente) this.pendente.em = Date.now(); this.sala.publicar({ a: { ...a, id: Date.now() + Math.random(), p: a.t === 'senta' ? -1 : this.g.m.passo } }); }
  sentar(s) { const a = { t: 'senta', s, p: -1 }; if (this.mando) this.aplicar(this.eu.id, a); else this.sala.publicar({ a: { ...a, id: Date.now() + Math.random() } }); }
  sinalizar(g) { const agora = Date.now(); if (!GESTOS[g] || agora - (this.meuSinal || 0) < 1500) return false; this.meuSinal = agora; const m = { s: this.eu.id, g }; this.sala.recado(m); this.recado(m); return true; }
  olhar(y, p) { this.sala.recado({ o: this.eu.id, y: Math.round(y * 50) / 50, p: Math.round(p * 50) / 50 }); }
  recado(m) {
    if (!m || !this.g) return;
    if (m.o) { const s = this.g.lug.findIndex(l => l?.id === m.o); if (s >= 0 && Number.isFinite(m.y) && Number.isFinite(m.p)) this.ao('olhar', { s, y: m.y, p: m.p }); return; }
    const s = this.g.lug.findIndex(l => l?.id === m.s); if (s < 0) return;
    if (typeof m.op === 'boolean') return this.ao('opiniao', { s, sim: m.op });
    if (!Object.hasOwn(GESTOS, m.g) || Date.now() - (this.ultimoSinal.get(m.s) || 0) < 900) return; this.ultimoSinal.set(m.s, Date.now());
    if (m.g in SINAIS && this.mando) this.sinais = [...this.sinais.filter(x => x.s !== s), { s, x: SINAIS[m.g] }]; this.ao('sinal', { s, g: m.g });
  }

  // ---- só quem comanda
  aplicar(id, a) {
    const g = this.g, s = g.lug.findIndex(l => l?.id === id);
    if (a.t === 'senta') { const d = a.s; if (![0, 1, 2, 3].includes(d) || s < 0 || g.f !== 'sala' || s === d) return; [g.lug[s], g.lug[d]] = [g.lug[d], g.lug[s]]; return this.publicar(); }
    if (g.f !== 'jogo' || !this.J || s < 0 || a.p !== this.J.m.passo) return; if (agir(this.J, s, a)) this.publicar();
  }
  configurar(x) { if (this.mando && this.g.f === 'sala') { Object.assign(this.g.cfg, x); this.publicar(); } }
  acomodar() {
    const g = this.g; let m = false; const livreB = (q, fora) => { const u = g.lug.filter((l, i) => l && i !== fora).map(l => l.bicho); return u.includes(q) ? LISTA.find(b => !u.includes(b)) : q; };
    if (g.f === 'sala') g.lug.forEach((l, i) => { if (l && (l.robo || !this.aqui(l.id))) { g.lug[i] = null; m = true; } });
    for (const p of this.jogadores) {
      let i = g.lug.findIndex(l => l?.id === p.id); if (i < 0) { i = ORDEM.find(k => this.vago(g.lug[k])) ?? -1; if (i < 0) continue; g.lug[i] = { id: p.id, nome: p.nome, bicho: livreB(p.bicho, i) }; m = true; }
      const l = g.lug[i], b = g.f === 'sala' ? livreB(p.bicho, i) : l.bicho; if (l.nome !== p.nome || l.bicho !== b) { l.nome = p.nome; l.bicho = b; m = true; }
    }
    return m;
  }
  comecar() {
    if (!this.mando) return; const g = this.g; this.acomodar(); g.lug.forEach((l, i) => { if (!l) g.lug[i] = { id: 'robo' + i, robo: 1, nome: ROBOS[i], bicho: LISTA.filter(b => !g.lug.some(x => x?.bicho === b))[Math.floor(Math.random() * 2)] }; });
    g.f = 'jogo'; g.k++; const passo = this.J?.m?.passo || g.m?.passo || 0, ev = this.J?.ev || g.m?.ev?.at(-1)?.[0] || 0; this.J = novoJogo(g.cfg.versao, Math.floor(Math.random() * 4)); this.J.ev = ev; this.dar(); this.J.m.passo = passo + 1; this.publicar();
  }
  voltar() { if (!this.mando) return; const g = this.g; g.f = 'sala'; g.m = null; g.c = null; this.J = null; g.pontos = [0, 0]; g.lug = g.lug.map(l => l?.robo ? null : l); this.publicar(); }
  dar() { darCartas(this.J); this.sinais = []; this.vaiSinal = [0, 1, 2, 3].map(() => Math.random()); }
  auto(s) { const l = this.g.lug[s]; return !l || l.robo || !this.aqui(l.id); }
  robo(s) { return !!this.g.lug[s]?.robo; }
  comandar() {
    const g = this.g, agora = Date.now(); if (this.acomodar()) this.publicar(); if (agora - this.mudou > 2500) this.publicar();
    if (g.f !== 'jogo') return; const J = this.J, m = J.m;
    if (this.passoVisto !== m.passo) { this.passoVisto = m.passo; this.desde = agora; this.calma = 1000 + Math.random() * 1500 + (!m.mesa.length && !m.vazas.length && m.nv < 1 ? 1500 : 0) + (m.fase === 'resposta' ? 900 : 0); this.opinou = false; const p = g.cfg.tempo ? agora + g.cfg.tempo * 1000 + (m.vazas.length + m.mesa.length ? 0 : 1500) : 0; if (g.prazo !== p) { g.prazo = p; this.publicar(); } }
    const foi = agora - this.desde;
    if (m.fase === 'vaza') { if (foi > ESPERA.vaza) { continuar(J); this.publicar(); } return; }
    if (m.fase === 'fim') { if (foi > ESPERA.fim) { if (vencedor(J) >= 0) g.f = 'fim'; else this.dar(); this.publicar(); } return; }
    if (m.fase === 'jogar') this.sinalDeRobo(foi);
    const quem = m.fase === 'jogar' ? [m.vez] : [0, 1, 2, 3].filter(s => m.fase === 'especial' ? dupla(s) === m.esp : dupla(s) !== dupla(m.pedido.s)), gente = quem.filter(s => !this.auto(s));
    if (!gente.length) { if (foi > this.calma) { const s = quem.find(s => this.robo(s)) ?? quem[0]; if (agir(J, s, decidir(J, s, this.sinais))) this.publicar(); } return; }
    // robô não decide pelo parceiro de carne e osso: só dá palpite
    const r = quem.find(s => this.robo(s)); if (r != null && !this.opinou && foi > this.calma) { this.opinou = true; const x = { s: g.lug[r].id, op: decidir(J, r, this.sinais).t !== 'corre' }; this.sala.recado(x); this.recado(x); }
    if (g.prazo && agora > g.prazo + 800) { const s = gente[0], livre = [0, 1, 2].filter(i => !m.us[s].includes(i)); if (agir(J, s, m.fase === 'jogar' ? { t: 'carta', i: livre.sort((a, b) => J.maos[s][a] - J.maos[s][b])[0] } : { t: 'corre' })) this.publicar(); }
  }
  sinalDeRobo(foi) {
    if (foi < 500 || this.J.m.cega) return; for (let s = 0; s < 4; s++) { if (!this.robo(s) || this.vaiSinal[s] === null || foi < 600 + this.vaiSinal[s] * 900) continue; const v = this.vaiSinal[s]; this.vaiSinal[s] = null; const x = melhorManilha(this.J, s), g = Object.keys(SINAIS).find(k => SINAIS[k] === (Math.random() < .08 ? Math.floor(Math.random() * 4) : x)); if (!g || v > .6) continue; const r = { s: this.g.lug[s].id, g }; this.sala.recado(r); this.recado(r); return; }
  }
}
export { NOMES };
