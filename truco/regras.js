// Regras do truco, sem tela e sem rede. Quem comanda a sala roda isto; os outros só recebem m.
//
// Carta: número de 0 a 39 = valor * 4 + naipe. Lugares de 0 a 3, no sentido anti-horário; duplas 0+2 e 1+3.
// As diferenças entre paulista e mineiro estão todas em VERSOES e em forca().
export const VALORES = ['4', '5', '6', '7', 'Q', 'J', 'K', 'A', '2', '3'];     // da mais fraca para a mais forte
export const NAIPES = ['ouros', 'espadas', 'copas', 'paus'];                     // na ordem das manilhas
export const PEDIDOS = ['', 'truco', 'seis', 'nove', 'doze'], META = 12;
export const VERSOES = {
  // vale: quanto a mão vale a cada pedido · especial: mão de 11 (ou de 10) · joga/corre: o que ela vale
  paulista: { nome: 'Paulista', vale: [1, 3, 6, 9, 12], especial: 11, joga: 1, corre: 1, vira: true, cega: true },
  mineiro: { nome: 'Mineiro', vale: [2, 4, 8, 10, 12], especial: 10, joga: 1, corre: 2, vira: false, cega: false },
};
const FIXAS = { 3: 103, 14: 102, 29: 101, 12: 100 };                             // 4 de paus, 7 de copas, ás de espadas, 7 de ouros
export const valorDe = c => c >> 2, naipeDe = c => c & 3, dupla = s => s & 1, parceiro = s => (s + 2) % 4;
export const nomeDa = c => ({ A: 'Ás', K: 'Rei', Q: 'Dama', J: 'Valete' }[VALORES[c >> 2]] || VALORES[c >> 2]) + ' de ' + NAIPES[c & 3];
export function forca(c, vira) {                                                 // vira null: mineiro
  if (vira == null) return FIXAS[c] ?? c >> 2;
  return c >> 2 === ((vira >> 2) + 1) % 10 ? 100 + (c & 3) : c >> 2;
}
export const NOME_MANILHA = ['Pica-fumo', 'Espadilha', 'Copas', 'Zap'];

// Paulista: as 40 cartas. Mineiro: só Q, J, K, A, 2 e 3, mais as manilhas fixas (27 cartas).
export const baralhoDe = versao => Array.from({ length: 40 }, (_, c) => c).filter(c => versao === 'paulista' || c >> 2 >= 4 || c in FIXAS);
export function embaralhar(versao, sorteio = Math.random) {
  const b = baralhoDe(versao);
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(sorteio() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

// J: { versao, pontos: [a, b], m: mão pública, maos: [4 listas de 3 cartas, segredo de quem comanda] }
// m.fase: especial (jogar ou correr?), jogar, resposta (a um pedido), vaza (quatro cartas na mesa), fim
// m.us[s]: posições já jogadas · m.passo muda a cada jogada, para uma ação velha não valer · m.ev: últimos acontecimentos
export function novoJogo(versao, pe = 3) { return { versao, pontos: [0, 0], n: 0, pe, m: null, maos: null, ev: 0 }; }
export function darCartas(J, baralho = embaralhar(J.versao)) {
  const V = VERSOES[J.versao], b = [...baralho], esp = [0, 1].filter(t => J.pontos[t] === V.especial);
  J.n++; J.pe = (J.pe + 1) % 4;
  J.maos = [0, 1, 2, 3].map(() => b.splice(0, 3));
  const vez = (J.pe + 1) % 4;
  J.m = {
    n: J.n, pe: J.pe, vira: V.vira ? b[0] : null, nv: esp.length ? V.joga : 0, vez, mesa: [], vazas: [], us: [[], [], [], []], jogadas: [],
    fase: esp.length === 1 ? 'especial' : 'jogar', esp: esp.length === 1 ? esp[0] : null, ferro: esp.length === 2, cega: esp.length === 2 && V.cega,
    pode: null, pedido: null, fim: null, passo: (J.m?.passo || 0) + 1, ev: J.m?.ev || [],
  };
  if (J.m.ferro) J.m.nv = 0;
  evento(J, -1, 'deu'); return J;
}
const evento = (J, s, tipo, x = 0) => { J.m.ev = [...J.m.ev, [++J.ev, s, tipo, x]].slice(-8); };
export const vale = (J, nv = J.m.nv) => VERSOES[J.versao].vale[nv];

// O lugar s pode pedir aumento agora?
export function podePedir(J, s) {
  const m = J.m, nv = m.pedido ? m.pedido.nv : m.nv;
  if (m.ferro || m.esp != null || nv >= 4) return false;
  if (m.fase === 'resposta') return dupla(s) !== dupla(m.pedido.s);
  return m.fase === 'jogar' && m.vez === s && (m.pode == null || m.pode === dupla(s));
}
export const podeCobrir = m => m.vazas.length > 0 && !m.cega;

// a: { t: 'carta', i, f } · { t: 'pede' } · { t: 'aceita' } · { t: 'corre' }. Devolve false se não vale.
export function agir(J, s, a) {
  const m = J.m; if (!m || !a) return false;
  if (a.t === 'carta') {
    if (m.fase !== 'jogar' || m.vez !== s || ![0, 1, 2].includes(a.i) || m.us[s].includes(a.i) || (a.f && !podeCobrir(m))) return false;
    // carta coberta não conta para a mesa: ninguém fica sabendo qual era
    m.mesa.push({ s, c: a.f ? null : J.maos[s][a.i], i: a.i }); m.us[s].push(a.i); if (!a.f) m.jogadas.push(J.maos[s][a.i]); m.vez = (s + 1) % 4; m.passo++;
    if (m.mesa.length === 4) fecharVaza(J);
    return true;
  }
  if (a.t === 'pede') {
    if (!podePedir(J, s)) return false;
    const nv = (m.pedido ? m.pedido.nv : m.nv) + 1;
    if (m.pedido) m.nv = m.pedido.nv;                                            // aumentar é aceitar o que foi pedido
    m.pedido = { s, nv }; m.fase = 'resposta'; m.passo++; evento(J, s, 'pede', nv); return true;
  }
  const responde = m.fase === 'resposta' ? dupla(s) !== dupla(m.pedido.s) : m.fase === 'especial' && dupla(s) === m.esp;
  if (!responde) return false;
  if (a.t === 'aceita') {
    if (m.fase === 'resposta') { m.nv = m.pedido.nv; m.pode = dupla(s); m.pedido = null; }
    m.fase = 'jogar'; m.passo++; evento(J, s, 'aceita', m.nv); return true;
  }
  if (a.t === 'corre') {
    const especial = m.fase === 'especial'; evento(J, s, 'corre'); m.passo++;
    encerrar(J, 1 - dupla(s), especial ? VERSOES[J.versao].corre : vale(J), 'correu'); m.pedido = null; return true;
  }
  return false;
}

function fecharVaza(J) {
  const m = J.m, f = m.mesa.map(x => x.c == null ? -1 : forca(x.c, m.vira)), top = Math.max(...f);
  const donos = m.mesa.filter((x, i) => f[i] === top).map(x => x.s), empate = top < 0 || donos.some(s => dupla(s) !== dupla(donos[0]));
  m.vazas.push(empate ? -1 : dupla(donos[0])); m.levou = empate ? -1 : donos[0];
  m.vez = top < 0 ? m.mesa[0].s : donos[0]; m.fase = 'vaza';                     // empatou: torna quem empatou primeiro
}
// Quem ganhou a mão com estas vazas? 0 ou 1; -1 ninguém; null ainda não acabou.
export function resultado([a, b, c]) {
  if (b === undefined) return null;
  if (a === -1) { if (b !== -1) return b; } else if (b === a || b === -1) return a;
  if (c === undefined) return null;
  return c === -1 ? a : c;
}
// Depois da pausa com as quatro cartas na mesa.
export function continuar(J) {
  const m = J.m; if (m.fase !== 'vaza') return false;
  const r = resultado(m.vazas); m.passo++;
  if (r == null) { m.fase = 'jogar'; m.mesa = []; } else encerrar(J, r, r < 0 ? 0 : m.ferro ? META : vale(J), r < 0 ? 'empate' : 'vazas');
  return true;
}
function encerrar(J, t, p, por) {
  const m = J.m; m.fase = 'fim'; m.fim = { t, p, por };
  if (t >= 0) J.pontos[t] = Math.min(META, J.pontos[t] + p);
}
export const vencedor = J => J.pontos.findIndex(p => p >= META);                 // -1: a partida segue
