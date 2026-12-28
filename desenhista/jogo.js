// Regras do jogo, sem tela e sem rede. Só o anfitrião roda isto; os outros
// recebem o estado pronto. Se o anfitrião sair, outra pessoa continua do último estado.
import { PALAVRAS, FAIXAS } from './palavras.js';

export const ESCOLHA = 20, REVELA = 7, MAX = 10;
// Modos: o anfitrião escolhe na sala de espera.
//   adivinha: um desenha, os outros chutam · voto: todos desenham a mesma palavra e votam
//   fone: telefone sem fio, frase vira desenho que vira frase
export const MODOS = {
  adivinha: { min: 2, r: 2, s: 80, rodadas: [1, 2, 3, 5], segundos: [60, 80, 100, 120] },
  voto: { min: 3, r: 3, s: 80, rodadas: [1, 3, 5, 8], segundos: [60, 80, 100, 120] },
  fone: { min: 3, r: 1, s: 80, rodadas: null, segundos: [60, 80, 100, 120] },
};
export const ETAPAS = 7, ESCREVE = 45;
export const normal = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');

export function distancia(a, b) {
  let l = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const n = [i];
    for (let j = 1; j <= b.length; j++) n[j] = Math.min(l[j] + 1, n[j - 1] + 1, l[j - 1] + (a[i - 1] !== b[j - 1]));
    l = n;
  }
  return l[b.length];
}

// f: fase · s: segundos restantes · k: número da etapa, nunca se repete · b: primeira etapa que ainda importa
//   adivinha: escolha, desenho, revela · voto: aviso, todos, votar, votos · fone: passo, mostra · sala e fim em todos
// d: quem desenha · o: opções · w: palavra · dica: letras abertas · pts: placar · ok: pontos da vez · um: quem acertou primeiro
// e: desenhos em votação (autores) · vt: votos {quem: posição em e} · par: ordem do telefone · c/p: sequência e passo à mostra
// id: identifica a sala · t/v: mandato e versão · h: aba do anfitrião · lido: última mensagem processada de cada um
export const BONUS = 25; // para o primeiro a acertar
export const novo = h => ({ id: Math.random().toString(36).slice(2, 8), t: 1, v: 1, h, f: 'sala', cfg: { m: 'adivinha', r: 2, s: 80 }, s: 0, k: 0, b: 0, rd: 0, d: null, o: [], w: -1, dica: [], feitos: [], pts: {}, ok: {}, e: [], vt: {}, par: [], c: 0, p: 0, usadas: [], log: [], n: 0, lido: {} });
export const maisNovo = (a, b) => !b || a.t > b.t || (a.t === b.t && (a.h === b.h ? a.v > b.v : a.h < b.h));

export function avisar(g, tipo, quem, texto = '') {
  g.log.push([++g.n, tipo, quem, texto]);
  while (g.log.length > 12) g.log.shift();
}

export function comecar(g) {
  if (vivos.length < MODOS[g.cfg.m].min) return;
  Object.assign(g, { rd: 1, feitos: [], pts: {}, ok: {}, d: null, e: [], vt: {}, par: [], w: -1 });
  avisar(g, 'inicio', '');
  if (g.cfg.m === 'voto') novaPalavra(g);
  else if (g.cfg.m === 'fone') { g.par = embaralhar(vivos); g.k++; g.b = g.k; g.f = 'passo'; g.s = ESCREVE; }
  else proximaVez(g);
}
const embaralhar = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

let vivos = [];                       // ids presentes, na ordem de chegada
export const presentes = ids => { vivos = ids; };

// Sorteia uma palavra de cada nível pedido (0 fácil, 1 médio, 2 difícil, 3 engraçada). A que apareceu,
// mesmo sem ser escolhida, descansa 12 horas; se faltar palavra, volta a que apareceu há mais tempo.
const OPCOES = [1, 2, 2, 3, 3], LEMBRA = 100, DESCANSO = 12 * 3600e3;
let vistas = {};                      // { palavra: quando apareceu }, a memória deste navegador
export const lembrar = v => { vistas = v; };
export const aparecendo = g => (g.cfg.m === 'adivinha' ? g.o : g.cfg.m === 'voto' ? [g.w] : []).map(i => PALAVRAS[i]).filter(Boolean);
function sortear(g, niveis) {
  return niveis.map(v => {
    // g.usadas cobre quem assumiu a sala sem ter visto o começo
    const agora = Date.now(), quando = i => Math.max(vistas[PALAVRAS[i]] || 0, g.usadas.includes(i) ? agora - LEMBRA + g.usadas.lastIndexOf(i) : 0);
    const faixa = embaralhar(Array.from({ length: FAIXAS[v][1] - FAIXAS[v][0] }, (_, n) => FAIXAS[v][0] + n));
    const i = faixa.find(i => quando(i) <= agora - DESCANSO) ?? faixa.reduce((x, y) => quando(y) < quando(x) ? y : x);
    g.usadas.push(i); if (g.usadas.length > LEMBRA) g.usadas.shift();
    return i;
  });
}

function proximaVez(g) {
  let q = vivos.find(p => !g.feitos.includes(p));
  if (!q) {
    if (g.rd >= g.cfg.r) { g.f = 'fim'; g.d = null; g.s = 0; return; }
    g.rd++; g.feitos = []; q = vivos[0];
  }
  g.feitos.push(q);
  Object.assign(g, { f: 'escolha', s: ESCOLHA, k: g.k + 1, b: g.k + 1, d: q, o: sortear(g, OPCOES), w: -1, dica: [], ok: {}, um: null });
}

export function escolher(g, i) {
  if (g.f !== 'escolha' || !(i in g.o)) return;
  g.w = g.o[i];
  g.f = 'desenho'; g.s = g.cfg.s;
}

function encerrarVez(g) {
  const chutadores = vivos.filter(p => p !== g.d);
  const total = Object.values(g.ok).reduce((a, b) => a + b, 0);
  const ganho = Math.round(total / Math.max(1, chutadores.length, Object.keys(g.ok).length));
  if (ganho) { g.ok[g.d] = ganho; g.pts[g.d] = (g.pts[g.d] || 0) + ganho; }
  avisar(g, 'era', '', PALAVRAS[g.w]);
  g.f = 'revela'; g.s = REVELA;
}

export function mensagem(g, quem, texto) {
  texto = String(texto).replace(/\s+/g, ' ').trim().slice(0, 60);
  if (!texto) return;
  if (g.f !== 'desenho') return avisar(g, 'fala', quem, texto);
  const alvo = normal(PALAVRAS[g.w]), dito = normal(texto);
  const sabe = quem === g.d || quem in g.ok;
  if (sabe) return avisar(g, dito.includes(alvo) ? 'psiu' : 'dentro', quem, dito.includes(alvo) ? '' : texto);
  if (dito === alvo) {
    const primeiro = !Object.keys(g.ok).length;
    if (primeiro) g.um = quem;
    const p = Math.round(50 + 150 * Math.max(0, g.s) / g.cfg.s) + (primeiro ? BONUS : 0);
    g.ok[quem] = p; g.pts[quem] = (g.pts[quem] || 0) + p;
    avisar(g, 'acertou', quem, String(p));
  } else if (alvo.length > 3 && distancia(dito, alvo) === 1) avisar(g, 'quase', quem, texto);
  else avisar(g, 'fala', quem, texto);
}

// ---- votação
function novaPalavra(g) {
  [g.w] = sortear(g, [OPCOES[Math.floor(Math.random() * OPCOES.length)]]);
  Object.assign(g, { f: 'aviso', s: 4, k: g.k + 1, b: g.k + 1, e: [], vt: {}, ok: {} });
}
export function votar(g, quem, i) {
  if (g.f === 'votar' && i in g.e && g.e[i] !== quem) g.vt[quem] = i;
}
function passoVoto(g, info) {
  if (g.f === 'aviso') { if (g.s <= 0) { g.f = 'todos'; g.s = g.cfg.s; } }
  else if (g.f === 'todos') {
    // os 2 segundos depois de travar servem para o fim dos desenhos chegar a todos
    if (g.s <= 0 || vivos.every(p => info.pronto(p))) { g.f = 'junta'; g.s = 2; }
  } else if (g.f === 'junta') {
    if (g.s > 0) return;
    g.e = embaralhar(info.autores());
    if (g.e.length < 2) { avisar(g, 'poucos', ''); return seguirVoto(g); }
    g.f = 'votar'; g.s = 30 + 6 * g.e.length;
  } else if (g.f === 'votar') {
    if (g.s > 0 && !vivos.every(p => p in g.vt)) return;
    for (const i of Object.values(g.vt)) { const a = g.e[i]; g.ok[a] = (g.ok[a] || 0) + 100; }
    for (const a in g.ok) g.pts[a] = (g.pts[a] || 0) + g.ok[a];
    g.f = 'votos'; g.s = 10;
  } else if (g.s <= 0) seguirVoto(g);
}
function seguirVoto(g) {
  if (g.rd >= g.cfg.r) { g.f = 'fim'; g.s = 0; } else { g.rd++; novaPalavra(g); }
}

// ---- telefone sem fio: na etapa i, a sequência c está com par[(c + i) % n]
// Sempre em número ímpar, para acabar em palpite e não em desenho. Com 4 ou 6 pessoas, a sequência passa
// por todos e volta a quem escreveu a primeira frase, que dá o último palpite sem saber que ela é sua.
export const etapas = g => { const n = Math.min(g.par.length, ETAPAS); return n + (n + 1) % 2; };
export const autor = (g, c, i) => g.par[(c + i) % g.par.length];
function passoFone(g, info) {
  if (g.f === 'passo') {
    if (g.s > 0 && !g.par.every(p => !vivos.includes(p) || info.pronto(p))) return;
    g.f = 'junta'; g.s = 2;
  } else if (g.f === 'junta' && g.s <= 0) {
    if (g.k - g.b + 1 >= etapas(g)) { Object.assign(g, { f: 'mostra', s: 0, c: 0, p: 0 }); return avancar(g, info); }
    g.k++; g.f = 'passo'; g.s = (g.k - g.b) % 2 ? g.cfg.s : ESCREVE;
  }
}
export function avancar(g, info) {
  if (g.f !== 'mostra') return;
  do {
    if (++g.p > etapas(g)) { g.p = 1; if (++g.c >= g.par.length) { g.c = g.par.length - 1; g.f = 'fim'; return; } }
  } while (!info.existe(autor(g, g.c, g.p - 1), g.b + g.p - 1));
}

// Chamado várias vezes por segundo pelo anfitrião. g.s já vem atualizado.
// info: { pronto(id), autores(), existe(id, etapa) }
export function passo(g, info) {
  if (g.f === 'sala' || g.f === 'fim') return;
  if (vivos.length < 2) { avisar(g, 'faltou', ''); g.f = 'sala'; g.d = null; g.s = 0; return; }
  if (g.cfg.m === 'voto') return passoVoto(g, info);
  if (g.cfg.m === 'fone') return passoFone(g, info);
  const saiu = !vivos.includes(g.d);
  if (g.f === 'escolha') {
    if (saiu) proximaVez(g); else if (g.s <= 0) escolher(g, 0);
  } else if (g.f === 'desenho') {
    const letras = [...PALAVRAS[g.w]].map((c, i) => /[\p{L}\d]/u.test(c) ? i : -1).filter(i => i >= 0);
    const devidas = Math.min(Math.floor(letras.length / 3), (g.s < g.cfg.s * .5) + (g.s < g.cfg.s * .25));
    if (g.dica.length < devidas) { const r = letras.filter(i => !g.dica.includes(i)); g.dica.push(r[Math.floor(Math.random() * r.length)]); }
    if (saiu || g.s <= 0 || vivos.every(p => p === g.d || p in g.ok)) encerrarVez(g);
  } else if (g.s <= 0) proximaVez(g);
}
