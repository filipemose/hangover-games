// Regras do jogo, sem tela e sem rede. Só o anfitrião roda isto; os outros recebem
// o estado pronto. Se o anfitrião sair, outra pessoa continua do último estado.
export const MAX = 10, CARREGA = 45, TROCAS = 4, RESULTADO = 14, TETO = 30;
export const MODOS = {
  pontos: { min: 1, rodadas: [5, 10, 15] },
  elimina: { min: 2, rodadas: null },
};
// 0 é sem limite: por baixo há um teto de 10 minutos, para ninguém ausente travar a sala.
export const SEGUNDOS = [15, 30, 60, 90, 0], SEM_LIMITE = 600;
export const duracao = g => g.cfg.s || SEM_LIMITE;

// f: fase (sala, carrega, foto, resultado, fim) · s: segundos restantes · k: número da etapa, nunca se repete
// rd: rodada · foto: posição na lista de fotos · usadas: fotos já vistas · jog: quem joga (eliminatório)
// prox: a foto seguinte
// ch: chutes da rodada {quem: [país, segundos que restavam, pontos]} · pts: placar · fora: {quem: rodada em que saiu}
// trocas: fotos trocadas nesta rodada por não carregarem · travou: nenhuma carrega para ninguém, o jogo espera
// sem: quem começou a rodada sem a foto
// t/v: mandato e versão · h: aba do anfitrião
export const novo = h => ({ id: Math.random().toString(36).slice(2, 8), t: 1, v: 1, h, f: 'sala', cfg: { m: 'pontos', r: 5, s: 60 }, s: 0, k: 0, rd: 0, foto: -1, prox: -1, usadas: [], jog: [], ch: {}, pts: {}, fora: {}, trocas: 0, travou: false, sem: [] });
export const maisNovo = (a, b) => !b || a.t > b.t || (a.t === b.t && (a.h === b.h ? a.v > b.v : a.h < b.h));
export const valido = g => !!g && typeof g === 'object' && Number.isFinite(g.t) && Number.isFinite(g.v) && Number.isFinite(g.s) && Number.isFinite(g.foto)
  && ['sala', 'carrega', 'foto', 'resultado', 'fim'].includes(g.f) && Array.isArray(g.usadas) && Array.isArray(g.jog)
  && [g.ch, g.pts, g.fora, g.cfg].every(o => o && typeof o === 'object') && !!MODOS[g.cfg.m];

// Acertar vale de 700 a 1000, conforme a rapidez. Errar perto vale até 400 (vizinho) e cai com a distância.
export function pontuar(certo, km, resta, total) {
  if (certo) return 700 + Math.round(300 * Math.max(0, Math.min(1, resta / total)));
  const p = Math.round(400 * Math.exp(-km / 1500));
  return p < 20 ? 0 : p;
}

// mundo: { fotos: [{ p: país }], km(a, b) }
export function comecar(g, vivos, mundo) {
  if (vivos.length < MODOS[g.cfg.m].min) return;
  Object.assign(g, { rd: 0, pts: {}, fora: {}, ch: {}, jog: [...vivos] });
  for (const id of vivos) g.pts[id] = 0;
  proxima(g, mundo);
}

function sortear(g, fotos) {
  // Sem repetir foto; e, enquanto der, sem repetir os países das últimas 25 rodadas.
  if (g.usadas.length > fotos.length - 20) g.usadas = g.usadas.slice(-25);
  const vistas = new Set(g.usadas), paises = new Set(g.usadas.slice(-25).map(i => fotos[i]?.p));
  const livres = fotos.map((_, i) => i).filter(i => !vistas.has(i));
  const novos = livres.filter(i => !paises.has(fotos[i].p));
  // Sorteia o país antes da foto, para país com muitas fotos não aparecer mais. País com só uma ou duas
  // fotos sai menos (peso 1 ou 2, contra 3 dos outros), para ninguém decorar a foto dele.
  const quantas = {}; for (const f of fotos) quantas[f.p] = (quantas[f.p] || 0) + 1;
  const lista = novos.length ? novos : livres, ps = [...new Set(lista.map(i => fotos[i].p))].flatMap(p => Array(Math.min(3, quantas[p])).fill(p));
  const p = ps[Math.floor(Math.random() * ps.length)], dele = lista.filter(i => fotos[i].p === p);
  const foto = dele[Math.floor(Math.random() * dele.length)];
  g.usadas = [...g.usadas, foto].slice(-300);
  return foto;
}

// A foto seguinte já fica sorteada, para todo mundo ir baixando durante a rodada.
function proxima(g, { fotos }) {
  const foto = fotos[g.prox] ? g.prox : sortear(g, fotos);
  Object.assign(g, { f: 'carrega', s: CARREGA, k: g.k + 1, rd: g.rd + 1, ch: {}, foto, prox: sortear(g, fotos), trocas: 0, travou: false });
}
// A foto não carregou: outra no lugar, na mesma rodada, para a sala toda.
function trocar(g, { fotos }) {
  const foto = fotos[g.prox] ? g.prox : sortear(g, fotos);
  Object.assign(g, { s: CARREGA, k: g.k + 1, foto, prox: sortear(g, fotos), trocas: g.trocas + 1 });
}
export function retomar(g, mundo) { if (g.f === 'carrega' && g.travou) { g.travou = false; trocar(g, mundo); g.trocas = 0; } }

export const jogando = (g, vivos) => g.cfg.m === 'elimina' ? g.jog.filter(id => !(id in g.fora) && vivos.includes(id)) : vivos;

export function chutar(g, id, pais, vivos) {
  if (g.f !== 'foto' || g.ch[id] || !jogando(g, vivos).includes(id) || !/^[A-Z]{2}$/.test(pais)) return;
  g.ch[id] = [pais, Math.round(g.s * 10) / 10, 0];
}

function fechar(g, vivos, { fotos, km }) {
  const certo = fotos[g.foto].p, ativos = jogando(g, vivos);
  for (const id in g.ch) {
    const c = g.ch[id];
    c[2] = pontuar(c[0] === certo, c[0] === certo ? 0 : km(c[0], certo), c[1], duracao(g));
    g.pts[id] = (g.pts[id] || 0) + c[2];
  }
  if (g.cfg.m === 'elimina') {
    // Quem saiu da sala está fora. Do resto sai o pior: menos pontos, depois mais longe, depois mais lento.
    // Quem não chutou empata em último e sai junto, menos se for todo mundo. Quem ficou sem a foto não é julgado.
    const julga = ativos.filter(id => g.ch[id] || !g.sem.includes(id));
    for (const id of g.jog) if (!(id in g.fora) && !vivos.includes(id)) g.fora[id] = g.rd;
    const nota = id => { const c = g.ch[id]; return c ? 1e6 + c[2] * 100 + (20100 - (c[0] === certo ? 0 : km(c[0], certo))) / 201 * .9 + c[1] / 1e5 : 0; };
    const pior = Math.min(...julga.map(nota));
    const saem = julga.filter(id => nota(id) === pior);
    if (saem.length < julga.length) for (const id of saem) g.fora[id] = g.rd;
  }
  Object.assign(g, { f: 'resultado', s: RESULTADO, k: g.k + 1 });
}

const acabou = (g, vivos) => g.cfg.m === 'elimina' ? jogando(g, vivos).length < 2 || g.rd >= TETO : g.rd >= g.cfg.r;

// O tempo só começa com a foto aberta. Se ela falhar para alguém, a sala inteira recebe outra; se nenhuma vier
// para ninguém, o jogo espera. Só fica para trás quem não consegue abrir foto nenhuma, ou passa de CARREGA segundos.
function carregar(g, vivos, pronto, falhou, mundo) {
  if (g.travou) return;
  const tem = vivos.filter(pronto), nao = vivos.filter(id => !pronto(id) && falhou(id));
  if (tem.length < vivos.length) {
    // quem já ficou sem foto na rodada anterior não faz a sala trocar de novo
    if (g.trocas < TROCAS && nao.some(id => !g.sem.includes(id))) return trocar(g, mundo);
    if (g.s > 0 && tem.length + nao.length < vivos.length) return;
    if (!tem.length) { if (g.trocas < TROCAS) trocar(g, mundo); else g.travou = true; return; }
  }
  Object.assign(g, { f: 'foto', s: duracao(g), k: g.k + 1, sem: vivos.filter(id => !tem.includes(id)) });
}

// info: { vivos, pronto(id), falhou(id), mundo }
export function passo(g, { vivos, pronto, falhou = () => false, mundo }) {
  if (!vivos.length) return;
  const ativos = jogando(g, vivos);
  if (g.f === 'carrega') carregar(g, vivos, pronto, falhou, mundo);
  else if (g.f === 'foto' && (g.s <= 0 || ativos.every(id => g.ch[id] || (g.sem.includes(id) && !pronto(id))))) fechar(g, vivos, mundo);
  else if (g.f === 'resultado' && g.s <= 0) avancar(g, vivos, mundo);
}
// O dono da sala encerra a rodada sem esperar quem falta.
export function encerrar(g, vivos, mundo) { if (g.f === 'foto') fechar(g, vivos, mundo); }
export function avancar(g, vivos, mundo) {
  if (g.f !== 'resultado') return;
  if (acabou(g, vivos)) Object.assign(g, { f: 'fim', s: 0, k: g.k + 1 }); else proxima(g, mundo);
}

// Ordem final: no eliminatório, quem durou mais; empate e modo pontos, pelos pontos.
export const ordem = (g, ids) => {
  const durou = id => g.cfg.m === 'elimina' ? (id in g.fora ? g.fora[id] : g.jog.includes(id) ? 1e6 : -1) : 0;
  return [...ids].sort((a, b) => durou(b) - durou(a) || (g.pts[b] || 0) - (g.pts[a] || 0));
};
