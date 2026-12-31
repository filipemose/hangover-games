// Temporadas: 4 divisões de 20, duas copas, evolução dos jogadores e mercado dos robôs.
// Dinheiro (bilheteria, estádio, empréstimo) ainda não está aqui: por enquanto só o teto salarial limita os clubes.
import { criarPartida, jogar, notas, penaltis, bonus } from './motor.js';
import { VOLTAS, RODADAS, FORMACOES, PARTIDA as P, AZAR, EVOLUCAO as V, ELENCO, MINIMO_ROBO, TETO, ROBO_FOLHA, ROBO_DIV, PORTE, NOVATOS, SELOS, COROAS, ehCoroa, coroaDe, MUNDO, BASE, ACADEMIA, TREINO, PARADA, salario, recebe, combinar, virarSalario, esquecerSalario } from './regras.js';

const POS = ['G', 'D', 'M', 'A'];
const FORMAS = FORMACOES.map(f => f.split('-').map(Number));
// Quanto um robô pode pagar de salários, com o tamanho dele dentro da divisão.
export const bolso = c => TETO[c.div] * ROBO_DIV[c.div] * (c.porte || 1) ** PORTE.distancia[c.div];
export const gasta = c => bolso(c) * ROBO_FOLHA;
const portePor = pos => PORTE.menor + (PORTE.maior - PORTE.menor) * ((20 - pos) / 19) ** 2;
// De cada coroa (craque, xerife e paredão), só a do mais forte do time vale, e o melhor do mundo passa na frente. Os outros ficam apagados e voltam a brilhar se um sair.
export function conferirCraques(c) {
  const donos = {};
  for (const j of c.elenco) if (ehCoroa(j.selo)) { const d = donos[j.selo]; if (!d || j.mundo || (!d.mundo && (j.forca > d.forca || (j.forca === d.forca && j.id < d.id)))) donos[j.selo] = j; }
  for (const j of c.elenco) if (ehCoroa(j.selo) && j !== donos[j.selo]) j.apagado = true; else delete j.apagado;
}
// Garoto que passa do limite por time vira promessa. Só acontece com elenco real cheio de garotos ou carreira antiga.
function conferirBase(c) {
  c.elenco.filter(j => j.selo === 'base').sort((a, b) => b.forca - a.forca).slice(BASE.porTime).forEach(j => { j.selo = 'promessa'; });
}
export const cheioDeBase = c => c.elenco.filter(j => j.selo === 'base').length >= BASE.porTime;
export const vale = j => j.forca * (j.lesao ? P.sacrificio : 1) * bonus(j);
export const folha = e => e.reduce((s, j) => s + recebe(j), 0);

// Escolhe os 11 e a formação que mais rendem. Sem formação possível, entram os 11 melhores, cada um na sua posição.
export function escalar(elenco) {
  const g = { G: [], D: [], M: [], A: [] };
  for (const j of elenco) if (!j.suspenso) g[j.pos].push(j);
  for (const k of POS) g[k].sort((a, b) => vale(b) - vale(a));
  let melhor = null, nota = -1;
  const tenta = (d, m, a, fator) => {
    if (g.D.length < d || g.M.length < m || g.A.length < a) return;
    const soma = (l, n) => { let s = 0; for (let i = 0; i < n; i++) s += vale(l[i]); return s; };
    const D = soma(g.D, d), M = soma(g.M, m), A = soma(g.A, a);
    const n = fator * ((A + 0.4 * M) / (a + 0.4 * m) * P.ataque[Math.min(7, a)] * (D + 0.4 * M) / (d + 0.4 * m) * P.defesa[Math.min(7, d)]) ** P.pesoAtaque * (M / Math.max(1, m) * P.meio[Math.min(7, m)]) ** (2 * P.pesoMeio);
    if (n > nota) { nota = n; melhor = [d, m, a]; }
  };
  for (const [d, m, a] of FORMAS) tenta(d, m, a, 1);
  if (!melhor) {
    const linha = [...g.D, ...g.M, ...g.A].sort((a, b) => vale(b) - vale(a)).slice(0, 10);
    melhor = ['D', 'M', 'A'].map(k => linha.filter(j => j.pos === k).length);
  }
  const escalacao = [...g.G.slice(0, 1), ...g.D.slice(0, melhor[0]), ...g.M.slice(0, melhor[1]), ...g.A.slice(0, melhor[2])];
  const maior = k => escalacao.reduce((a, b) => (b[k] > a[k] ? b : a)).id;
  return {
    escalacao, banco: elenco.filter(j => !j.suspenso && !escalacao.includes(j)),
    capitao: melhorCapitao(escalacao).id, falta: maior('falta'), penalti: maior('penalti'),
  };
}

// Quem tem mais jogos pelo clube. Empate: o mais velho.
export const melhorCapitao = l => l.reduce((a, b) => ((b.noClube || 0) - (a.noClube || 0) || b.idade - a.idade) > 0 ? b : a);

const zero = () => ({ pts: 0, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0 });
export const classificar = l => [...l].sort((a, b) => b.t.pts - a.t.pts || b.t.v - a.t.v || (b.t.gp - b.t.gc) - (a.t.gp - a.t.gc) || b.t.gp - a.t.gp);

export function criarMundo(clubes, sorte, { reserva = () => null, jovem }) {
  return { clubes, sorte, reserva, jovem, ano: 0, historico: [], leilao: [], pararam: [] };
}

// O time que entra em campo: o que a pessoa montou, ou o melhor possível para os robôs.
export function timeDe(c) {
  conferirCraques(c);
  if (!c.tatica) return escalar(c.elenco);
  const t = c.tatica, achar = id => c.elenco.find(j => j.id === id);
  const escalacao = t.titulares.map(achar).filter(j => j && !j.suspenso);
  return { escalacao, banco: c.elenco.filter(j => !j.suspenso && !escalacao.includes(j)), capitao: t.capitao, falta: t.falta, penalti: t.penalti, postura: t.postura, robo: false, medico: c.fin?.medico };
}
export const criarJogo = (m, a, b, copa, sorte = m.sorte) => criarPartida(timeDe(a), timeDe(b), sorte, { neutro: copa });

const SEM_SOFRER = 60;
// Hall da fama: só o que o jogador fez no clube, enquanto uma pessoa treina o time. O registro é do clube e fica quando o jogador sai.
// n nome, p posição, k país, j jogos, g gols, d assistências, s soma das notas, f maior força, t temporadas, a último ano, b jogos nesse ano, c títulos, x prêmios, l jogos sem sofrer gol, m e v cartões amarelos e vermelhos, y e w gols e assistências em entradas rápidas, que não contam como jogo, z clube que fechou com ele
function noHall(m, c, j, r, limpo, expulso) {
  const vale = r.minutos >= V.minutos; if (!vale && !r.gols && !r.passes && !r.amarelo && !expulso) return;
  const h = (c.hall ||= {})[j.id] ||= { n: j.nome, p: j.pos, k: j.nac, j: 0, g: 0, d: 0, s: 0, f: 0, t: 0, c: 0, x: 0, l: 0 };
  if (r.amarelo) h.m = (h.m || 0) + 1; if (expulso) h.v = (h.v || 0) + 1;
  if (!vale) { if (r.gols) h.y = (h.y || 0) + r.gols; if (r.passes) h.w = (h.w || 0) + r.passes; return; }
  if (h.a !== m.ano) { h.a = m.ano; h.b = 0; h.t++; }
  h.l += limpo; h.j++; h.b++; h.g += r.gols; h.d = (h.d || 0) + r.passes; h.s = Math.round((h.s + r.nota) * 10) / 10; h.f = Math.max(h.f, j.forca);
}

// Passa o resultado de uma partida para a tabela e para os jogadores. Na copa, devolve quem passou.
export function encerrarPartida(m, a, b, p, copa) {
  const [x, y] = p.lados.map(l => l.gols);
  for (const c of [a, b]) for (const j of c.elenco) { if (j.suspenso) j.suspenso--; if (j.lesao) j.lesao--; }
  const n = new Map(notas(p).map(r => [r.id, r]));
  for (const c of [a, b]) for (const j of c.elenco) {
    const r = n.get(j.id);
    if (!r) continue;
    // Sem sofrer gol: só defensor e goleiro, com pelo menos SEM_SOFRER minutos em campo.
    const limpo = +((j.pos === 'G' || j.pos === 'D') && r.minutos >= SEM_SOFRER && !(c === a ? y : x));
    if (r.gols) {
      // Gols separados por disputa, para os artilheiros. Save antigo no meio do ano: tudo conta para a liga.
      j.por ||= j.gols ? { [c.div]: j.gols } : {};
      const k = copa ? (c.div < 3 ? 'c0' : 'c1') : c.div; j.por[k] = (j.por[k] || 0) + r.gols;
    }
    if (r.passes) { const k = copa ? (c.div < 3 ? 'c0' : 'c1') : c.div; (j.deu ||= {})[k] = (j.deu[k] || 0) + r.passes; }
    j.gols += r.gols; j.ultima = r.minutos ? r.nota : null;
    const expulso = p.suspensos.includes(j.id); if (r.amarelo) j.cAm = (j.cAm || 0) + 1; if (expulso) j.cVe = (j.cVe || 0) + 1;
    if (c.humano) noHall(m, c, j, r, limpo, expulso);
    if (limpo) j.limpos = (j.limpos || 0) + 1;
    if (r.minutos >= V.minutos) { j.notas.push(r.nota); j.jogos++; j.noClube = (j.noClube || 0) + 1; if (j.ano) { j.ano[0] = Math.round((j.ano[0] + r.nota) * 10) / 10; j.ano[1]++; } }
    if (r.amarelo && j.pos !== 'G' && ++j.amarelos >= AZAR.amarelosSuspende) { j.amarelos = 0; j.suspenso = 1; }
    if (expulso) j.suspenso = 1;
  }
  for (const l of p.lesoes) { const j = a.elenco.find(j => j.id === l.id) || b.elenco.find(j => j.id === l.id); j.lesao = Math.max(j.lesao, l.rodadas); }
  if (copa) { if (x === y) p.penaltis = penaltis(p); return (p.penaltis ? p.penaltis[0] > p.penaltis[1] : x > y) ? a : b; }
  for (const [c, f, s] of [[a, x, y], [b, y, x]]) {
    c.t.j++; c.t.gp += f; c.t.gc += s;
    if (f > s) { c.t.pts += 3; c.t.v++; } else if (f === s) { c.t.pts++; c.t.e++; } else c.t.d++;
    c.t.ult = ((c.t.ult || '') + (f > s ? 'V' : f === s ? 'E' : 'D')).slice(-5); // o mais novo no fim
  }
  m.placares.push([x, y]);
  return null;
}

// As notas de quem entrou em campo, para a tela do resultado. Chamar depois de encerrarPartida.
export const notasDoJogo = p => p.lados.map(l => [...l.campo, ...l.sairam].filter(c => c.minutos && c.j.ultima != null)
  .map(c => ({ id: c.j.id, nome: c.j.nome, pos: c.j.pos, nota: Math.round(c.j.ultima * 10) / 10, gols: c.gols, passes: c.passes, reserva: c.entrou > 0 }))
  .sort((a, b) => POS.indexOf(a.pos) - POS.indexOf(b.pos) || a.reserva - b.reserva || b.nota - a.nota));
export const media = j => (j.ano?.[1] ? j.ano[0] / j.ano[1] : null);

// Turno único: 19 rodadas, ou 38 com a volta e o mando trocado. A volta começa pela 2ª rodada: na mesma ordem, haveria quem jogasse três seguidas fora. Cada time joga 9 ou 10 em casa e nunca mais de duas seguidas fora.
export function tabela(times, voltas = 1) {
  const l = [...times], n = l.length, r = [];
  for (let k = 0; k < n - 1; k++) {
    r.push(Array.from({ length: n / 2 }, (_, i) => ((i ? i : k) % 2 ? [l[n - 1 - i], l[i]] : [l[i], l[n - 1 - i]])));
    l.splice(1, 0, l.pop());
  }
  return voltas > 1 ? [...r, ...[...r.slice(1), r[0]].map(x => x.map(([a, b]) => [b, a]))] : r;
}

// A cada 4 rodadas: jogou bem sobe, jogou mal cai, banco sempre cai um pouco.
// Com 38 rodadas são o dobro de revisões, e cada uma vale metade das vezes: o ano muda a força tanto quanto o de 19.
export function revisar(j, sorte, academia = 0, treino = 0) {
  if (VOLTAS > 1 && !sorte.chance(1 / VOLTAS)) { j.notas = []; return 0; }
  let d = 0;
  if (j.notas.length) {
    const media = j.notas.reduce((a, b) => a + b, 0) / j.notas.length;
    // Quanto maior a força, menor a chance de subir.
    if (media >= V.bom && sorte.chance(Math.min(1, 1.35 - j.forca / 100))) d = sorte.inteiro(1, 3);
    else if (media <= V.ruim) d = -sorte.inteiro(2, 3);
  } else if (!j.lesao) d = sorte.chance(j.pos === 'G' ? V.bancoGoleiro : 1) ? -V.banco : 0;
  // Jogador da base nunca cai: cresce devagar no banco e mais rápido jogando.
  const garoto = j.selo === 'base' && !j.lesao;
  if (garoto) d = j.notas.length ? Math.max(d, sorte.inteiro(...BASE.jogando)) : sorte.chance(BASE.banco) ? 1 : 0;
  else if (j.selo === 'base') d = Math.max(d, 0);
  const aluno = academia > 0 && j.idade <= ACADEMIA.ate;
  if (aluno && sorte.chance(ACADEMIA.chance * academia)) d++;
  if (j.idade >= V.naoSobe) {
    d = Math.min(d, 0);
    if (j.idade >= V.sempreCai || (j.idade >= V.cai && sorte.chance(V.chanceCai))) { if (!(treino && sorte.chance(TREINO.chance * treino))) d = Math.min(d, -1); }
  }
  j.notas = [];
  const novo = Math.max(-V.limite, Math.min(V.limite + (aluno ? Math.floor(ACADEMIA.limite * academia + (String(j.id).slice(-1).charCodeAt() % 2) / 2) : 0), j.saldo + d));
  d = novo - j.saldo; j.saldo = novo;
  j.forca = Math.max(1, Math.min(j.teto, j.forca + d));
  return d;
}

export function envelhecer(j, sorte, cresce, treino = 0) {
  j.idade++;
  let d = 0;
  if (j.idade <= 22) d = cresce ? sorte.inteiro(2, 5) + (j.selo === 'promessa' ? 1 : 0) : 0;
  else if (j.idade <= 28) d = cresce ? sorte.inteiro(0, 2) : 0;
  else { const cai = V.virada.find(([de]) => j.idade >= de); if (cai) d = -sorte.inteiro(cai[1], cai[2]); if (d && treino && sorte.chance(TREINO.chance * treino)) d++; }
  j.forca = Math.max(1, Math.min(Math.max(j.teto, j.forca), j.forca + d));
  j.pico = Math.max(j.pico || 0, j.forca);
  if (j.selo === 'base' && j.idade > BASE.ate) j.selo = j.teto - j.forca >= 6 ? 'promessa' : null;
  if (j.selo === 'promessa' && j.idade > 23) j.selo = j.teto - j.forca < 4 ? 'acima' : null;
}

export const nivel = c => { const e = escalar(c.elenco.map(j => ({ ...j, lesao: 0, suspenso: 0 }))).escalacao; return e.reduce((s, j) => s + j.forca, 0) / e.length; };

export { RODADAS };
export const clubeDe = (m, id) => m.clubes.find(c => c.id === id);
export const divisao = (m, d) => m.clubes.filter(c => c.div === d);
// antes: gols da temporada que acabou. Quem não estava em nenhum clube fica sem o número.
// Assistências da temporada, por disputa como os gols.
export const passesDe = j => Object.values(j.deu || {}).reduce((a, b) => a + b, 0);
const zerarJogador = j => Object.assign(j, { antes: j.notas ? j.gols : undefined, deuAntes: j.notas && j.deu ? passesDe(j) : undefined, por: undefined, deu: undefined, notas: [], ano: [0, 0], saldo: 0, jogos: 0, gols: 0, limpos: undefined, cAm: undefined, cVe: undefined, amarelos: 0, suspenso: 0, lesao: 0 });
export { zerarJogador };

// Carreira antiga: a tabela dava a alguns times o ano inteiro fora de casa. Nos jogos que faltam, manda quem mandou menos.
export function arrumarMando(m) {
  for (const div of m.jogos) {
    const casa = new Map(), soma = id => casa.set(id, (casa.get(id) || 0) + 1);
    div.forEach((r, k) => { if (k >= m.rodada) r.forEach(g => { if ((casa.get(g[0]) || 0) > (casa.get(g[1]) || 0)) g.reverse(); }); r.forEach(g => soma(g[0])); });
  }
  m.mando = true;
}

export function iniciarTemporada(m) {
  const S = m.sorte;
  m.ano++; m.mando = true; m.placares = []; m.res = []; m.rodada = 0; m.fila = [];
  for (const c of m.clubes) { conferirBase(c); conferirCraques(c); c.t = zero(); c.lugar = undefined; c.inicio = nivel(c); c.elenco.forEach(zerarJogador); if (c.humano) c.elenco.forEach(combinar); }
  m.leilao?.filter(j => j.notas).forEach(zerarJogador); // senão os gols do ano passado contariam neste
  for (const d of [1, 2, 3, 4]) classificar(divisao(m, d)).sort((a, b) => b.inicio - a.inicio).forEach((c, i) => { c.esperado = i + 1; c.porte ??= Math.max(PORTE.menor, Math.min(PORTE.teto, folha(c.elenco) / (TETO[c.div] * ROBO_FOLHA))); });
  m.jogos = [1, 2, 3, 4].map(d => tabela(S.embaralhar(divisao(m, d)).map(c => c.id), m.voltas));
  m.copas = [[1, 2], [3, 4]].map(ds => {
    const l = m.clubes.filter(c => ds.includes(c.div)).sort((a, b) => b.inicio - a.inicio).map(c => c.id);
    return { vivos: l.slice(0, 24), previa: l.slice(24), fase: 0 };
  });
}

// A próxima data: uma rodada da liga, ou uma fase das copas (depois das rodadas 3, 6, 9, 12, 15 e 18, ou do dobro de cada uma com 38).
export function proximaData(m) {
  if (m.copaAgora) {
    const S = m.sorte;
    return { copa: true, fase: m.copas[0].fase, jogos: m.copas.flatMap((c, k) => {
      const l = c.sorteio || (c.sorteio = S.embaralhar(c.previa || c.vivos)), r = [];
      for (let i = 0; i < l.length; i += 2) r.push({ a: l[i], b: l[i + 1], copa: k });
      return r;
    }) };
  }
  if (m.rodada >= RODADAS) return null;
  return { copa: false, rodada: m.rodada, jogos: m.jogos.flatMap((d, k) => d[m.rodada].map(([a, b]) => ({ a, b, div: k + 1 }))) };
}

// feitos: [{ a, b, copa, p }] com todas as partidas da data. Devolve se houve revisão de força.
export function fecharData(m, data, feitos) {
  if (data.copa) {
    const passam = [[], []]; m.copas.forEach(c => { (c.feitos ||= [])[c.fase] = []; });
    for (const f of feitos) { f.passou = encerrarPartida(m, clubeDe(m, f.a), clubeDe(m, f.b), f.p, true).id; passam[f.copa].push(f.passou); m.copas[f.copa].feitos[data.fase].push([f.a, f.b, ...f.p.lados.map(l => l.gols), ...(f.p.penaltis || [])]); }
    m.copas.forEach((c, k) => { c.vivos = c.previa ? [...c.vivos, ...passam[k]] : passam[k]; c.previa = null; c.sorteio = null; c.fase++; });
    m.copaAgora = false;
    return false;
  }
  // A posição antes da rodada, para a seta da tabela.
  for (const d of [1, 2, 3, 4]) classificar(divisao(m, d)).forEach((c, i) => { c.lugar = m.rodada ? i + 1 : undefined; });
  for (const f of feitos) encerrarPartida(m, clubeDe(m, f.a), clubeDe(m, f.b), f.p, false);
  // Os placares da rodada para o calendário: dois algarismos por jogo, na ordem da tabela.
  const gols = new Map(feitos.map(f => [f.a, f.p.lados.map(l => Math.min(35, l.gols).toString(36)).join('')]));
  (m.res ||= [])[m.rodada] = m.jogos.map(d => d[m.rodada].map(g => gols.get(g[0]) || '--').join('')).join('');
  const r = m.rodada++;
  if (m.rodada === PARADA.rodada) pensarEmParar(m);
  m.copaAgora = m.rodada % (3 * VOLTAS) === 0;
  if (r % V.rodadas !== V.rodadas - 1 && r !== RODADAS - 1) return false;
  for (const c of m.clubes) for (const j of c.elenco) j.mudou = revisar(j, m.sorte, c.fin?.academia, c.fin?.treino);
  m.clubes.forEach(conferirCraques);
  return true;
}

// Quanto cada um foi melhor ou pior que a nota de quem tem a mesma posição e força parecida na divisão.
export function desempenho(clubes) {
  const saida = [];
  for (const pos of POS) {
    const l = clubes.flatMap(c => c.elenco.filter(j => j.pos === pos && j.ano?.[1] >= SELOS.jogos).map(j => ({ j, c, nota: j.ano[0] / j.ano[1] })));
    if (l.length < 2) continue;
    const mf = l.reduce((s, x) => s + x.j.forca, 0) / l.length, mn = l.reduce((s, x) => s + x.nota, 0) / l.length;
    const k = Math.max(0, l.reduce((s, x) => s + (x.j.forca - mf) * (x.nota - mn), 0) / (l.reduce((s, x) => s + (x.j.forca - mf) ** 2, 0) || 1));
    for (const x of l) saida.push({ ...x, saldo: x.nota - mn - k * (x.j.forca - mf) });
  }
  return saida;
}
// Fim de ano de uma divisão: quem ganha e quem perde a coroa ou o selo de acima da média.
function julgarSelos(clubes, d) {
  const l = desempenho(clubes).sort((a, b) => b.nota - a.nota || a.j.id - b.j.id), mudou = [];
  const troca = ({ j, c }, novo) => { if (ehCoroa(j.selo) || ehCoroa(novo)) mudou.push({ id: j.id, nome: j.nome, clube: c.nome, div: d + 1, ganhou: ehCoroa(novo), selo: ehCoroa(novo) ? novo : j.selo }); j.selo = novo; delete j.apagado; delete j.ruim; };
  const linha = l.filter(x => x.j.pos !== 'G');
  const gols = clubes.flatMap(c => c.elenco.map(j => ({ j, c, gols: j.por ? j.por[d + 1] || 0 : j.gols || 0 }))).filter(x => coroaDe(x.j.pos) === 'craque' && x.gols).sort((a, b) => b.gols - a.gols || a.j.jogos - b.j.jogos || a.j.id - b.j.id);
  const coroa = new Map([...gols.slice(0, 1), ...COROAS.flatMap(k => l.filter(x => coroaDe(x.j.pos) === k).slice(0, SELOS.ganha[k]))].map(x => [x.j.id, x]));
  const bons = new Set([...coroa.keys(), ...linha.filter(x => !coroa.has(x.j.id)).slice(0, SELOS.ganha.acima).map(x => x.j.id)]);
  for (const x of l) {
    const s = x.j.selo; if ((!ehCoroa(s) && s !== 'acima') || bons.has(x.j.id)) { delete x.j.ruim; continue; }
    if (x.saldo >= SELOS.exige[s]) delete x.j.ruim; else if ((x.j.ruim = (x.j.ruim || 0) + 1) >= SELOS.anos) troca(x, ehCoroa(s) ? 'acima' : null);
  }
  for (const x of coroa.values()) if (!ehCoroa(x.j.selo)) troca(x, coroaDe(x.j.pos));
  for (const x of linha) if (bons.has(x.j.id) && !x.j.selo) troca(x, 'acima');
  return mudou;
}
// Os candidatos a melhor do mundo, do 1º em diante. Quem mudou de time leva a nota e os gols; os títulos são os do clube de agora.
export function melhoresDoMundo(m) {
  const W = MUNDO.peso, camp = [1, 2, 3, 4].map(d => classificar(divisao(m, d))[0]), copas = m.copas.map(k => (k.vivos.length === 1 ? k.vivos[0] : null));
  return m.clubes.flatMap(c => c.elenco.filter(j => j.ano?.[1] >= MUNDO.jogos).map(j => {
    let pontos = W[c.div] * MUNDO.nota * (media(j) - 5);
    for (const k in j.por) pontos += MUNDO.gol * j.por[k] * (W[k] || 0);
    let taca = camp.includes(c) ? MUNDO.liga * W[c.div] : 0;
    copas.forEach((id, k) => { if (id === c.id) taca += MUNDO.copa * W[`c${k}`]; });
    pontos += taca;
    return { j, c, pontos, taca, titulos: [...(camp.includes(c) ? [c.div] : []), ...copas.flatMap((id, k) => (id === c.id ? [`c${k}`] : []))] };
  })).sort((a, b) => b.pontos - a.pontos || b.j.forca - a.j.forca || (a.j.id < b.j.id ? -1 : 1));
}
// Seleção do ano: o melhor do mundo e os seguintes de cada posição. O título pesa menos e há um máximo por clube, para o campeão não ocupar tudo.
export function selecaoDoAno(todos) {
  const $ = MUNDO.naSelecao, conta = x => x.pontos - x.taca * (1 - $.titulo), vagas = { ...MUNDO.selecao }, clubes = new Map(), saida = [];
  for (const x of [todos[0], ...todos.slice(1).sort((a, b) => conta(b) - conta(a))]) {
    const n = clubes.get(x?.c) || 0;
    if (!x || !vagas[x.j.pos] || n >= $.porClube) continue;
    vagas[x.j.pos]--; clubes.set(x.c, n + 1); saida.push(x);
  }
  return Object.keys(vagas).flatMap(p => saida.filter(x => x.j.pos === p));
}
// Vale até o próximo prêmio. Ele sempre tem a coroa da posição dele.
function coroarMundo(m, x, selos) {
  for (const j of [...m.clubes.flatMap(c => c.elenco), ...(m.leilao || [])]) delete j.mundo;
  if (!x) return;
  const selo = coroaDe(x.j.pos);
  if (x.j.selo !== selo) selos.push({ id: x.j.id, nome: x.j.nome, clube: x.c.nome, div: x.c.div, ganhou: true, selo });
  x.j.selo = selo; x.j.mundo = true; delete x.j.apagado; delete x.j.ruim;
}
// Selos do começo: em cada grupo (país escolhido, ou divisão nos times inventados), os melhores ganham a coroa da posição, 1 de cada por time, e os seguintes ficam acima da média.
export function darSelos(grupos) {
  darCoroas(grupos, COROAS);
  for (const clubes of grupos) porForca(clubes).filter(({ j }) => !j.selo).slice(0, Math.round(SELOS.total.craque / grupos.length) * SELOS.acima).forEach(({ j }) => { j.selo = 'acima'; });
}
const porForca = clubes => clubes.flatMap(c => c.elenco.map(j => ({ j, c }))).sort((a, b) => b.j.forca - a.j.forca || (a.j.id < b.j.id ? -1 : 1));
// Quem já tem a coroa conta, e o time dele não ganha outra igual.
export function darCoroas(grupos, quais) {
  for (const clubes of grupos) {
    const l = porForca(clubes);
    for (const k of quais) {
      const n = Math.round(SELOS.total[k] / grupos.length), donos = new Set(l.filter(({ j }) => j.selo === k).map(x => x.c));
      for (const { j, c } of l) if (donos.size < n && coroaDe(j.pos) === k && j.selo !== 'base' && !donos.has(c)) { donos.add(c); j.selo = k; }
    }
  }
}

export function encerrarTemporada(m) {
  const fim = [1, 2, 3, 4].map(d => classificar(divisao(m, d))), mundo = melhoresDoMundo(m)[0];
  const resumo = {
    ano: m.ano, selos: fim.flatMap(julgarSelos), campeoes: fim.map(l => l[0].id), copas: m.copas.map(c => c.vivos[0]),
    niveis: fim.map(l => l.reduce((s, c) => s + c.inicio, 0) / 20),
    tabela: fim.map(l => l.map((c, i) => ({ id: c.id, nome: c.nome, pos: i + 1, pts: c.t.pts, nivel: c.inicio }))), placares: m.placares,
  };
  coroarMundo(m, mundo, resumo.selos);
  for (const l of fim) l.forEach((c, i) => { c.porte = (c.porte ?? portePor(i + 1)) * (1 - PORTE.muda) + portePor(i + 1) * PORTE.muda; });
  fim.forEach((l, d) => { if (d > 0) l.slice(0, 4).forEach(c => { c.div = d; c.porte = portePor(PORTE.subiu); }); if (d < 3) l.slice(-4).forEach(c => { c.div = d + 2; c.porte = portePor(PORTE.caiu); }); });
  fim.forEach((l, d) => l.forEach((c, i) => { c.fim = { div: d + 1, pos: i + 1 }; })); // para quem recebe convite na virada saber como o time terminou
  const some = fim[3].slice(-4);
  resumo.sumiram = some.map(c => c.id);
  m.clubes = m.clubes.filter(c => !some.includes(c));
  resumo.novos = some.map(c => { const n = m.reserva(c, m); n.div = 4; n.t = zero(); n.inicio = nivel(n); m.clubes.push(n); return n.id; });
  return resumo;
}

export function jogarTemporada(m) {
  iniciarTemporada(m);
  for (let data; (data = proximaData(m));) fecharData(m, data, data.jogos.map(g => ({ ...g, p: jogar(criarJogo(m, clubeDe(m, g.a), clubeDe(m, g.b), data.copa)) })));
  const resumo = encerrarTemporada(m);
  leiloar(m, virarAno(m));
  resumo.sobras = m.leilao.length;
  m.historico.push(resumo);
  return resumo;
}

const precisa = (c, pos) => c.elenco.filter(j => j.pos === pos).length;
const IDEAL = { G: 2, D: 5, M: 5, A: 4 };

// O sorteio de quem para sai antes da virada, para dar tempo de convencer ou vender. Quem não foi avisado não para neste ano.
function pensarEmParar(m) {
  m.parada = m.ano;
  for (const c of m.clubes) for (const j of c.elenco) if (j.idade + 1 >= PARADA.idade && m.sorte.chance(PARADA.chance(j.idade + 1))) j.para = true;
}

// Fim de ano: idade, aposentadoria, contratos e jovens novos. Devolve quem vai a leilão.
export function virarAno(m) {
  const S = m.sorte, vagas = [], pool = m.leilao, avisou = m.parada === m.ano; // carreira antiga, com a rodada do aviso já passada: sorteia na hora
  m.leilao = [];
  for (const c of m.clubes) {
    const tirar = j => c.elenco.splice(c.elenco.indexOf(j), 1);
    for (const j of [...c.elenco]) {
      virarSalario(j); envelhecer(j, S, j.jogos === undefined || j.jogos >= RODADAS * V.partidasParaCrescer, c.fin?.treino);
      const para = avisou ? j.para && !j.fica : j.idade >= PARADA.idade && S.chance(PARADA.chance(j.idade)), fica = j.fica;
      delete j.para; delete j.fica; delete j.aumento;
      if (fica) { j.aumento = PARADA.aumento; j.contrato = Math.max(j.contrato, 2); }
      if (para) { tirar(j); vagas.push(j); c.pararam?.push(j.nome); continue; }
      if (--j.contrato <= 0) { if (!c.humano && S.chance(0.6)) j.contrato = S.inteiro(2, 4); else { tirar(j); j.de = c.id; pool.push(j); } }
    }
    // Acima do teto da divisão: o maior salário vai a leilão até caber. A pessoa tem até o meio da temporada.
    while (!c.humano && folha(c.elenco) > gasta(c) && c.elenco.length) { const j = c.elenco.reduce((a, b) => (salario(b) > salario(a) ? b : a)); tirar(j); j.de = c.id; pool.push(j); }
  }
  // Cada um que para abre lugar para um jovem com potencial parecido. Sem isso, o nível cai ano a ano.
  for (const j of [...vagas, ...m.pararam.splice(0)]) {
    const alvo = j.pico || j.teto;
    pool.push(!m.estreante ? m.jovem(m, j.pos, alvo) : S.chance(NOVATOS.base) ? m.jovem(m, j.pos, alvo - NOVATOS.ajuste) : m.estreante(m, j.pos, alvo));
  }
  return pool;
}

// Os clubes de robô dividem os jogadores entre si. O da pessoa fica de fora: ela compra no leilão ao vivo.
export function leiloar(m, pool) {
  const S = m.sorte, robos = m.clubes.filter(c => !c.humano);
  pool.sort((a, b) => b.forca - a.forca);
  // Na segunda volta, os clubes aceitam gastar mais em um jogador só.
  for (const [volta, gasto] of [[0, 1.6], [1, 3]]) for (const j of volta ? m.leilao.splice(0) : pool) {
    const s = salario(j);
    // Quem tem mais espaço no teto dá o maior lance; um pouco de sorte entre parecidos.
    let dono = null, lance = 0;
    for (const c of robos) {
      const alvo = c.tamanho || ELENCO.inicio, tem = precisa(c, j.pos), falta = alvo - c.elenco.length;
      const ideal = c.ideal || IDEAL;
      if (falta <= 0 || tem >= ideal[j.pos] || (j.selo === 'base' && cheioDeBase(c))) continue;
      const livre = gasta(c) - folha(c.elenco) - s;
      if (livre < 0) continue;
      const mediaVaga = (gasta(c) - folha(c.elenco)) / falta;
      if (s > mediaVaga * gasto) continue;
      // Robô que já tem essa coroa dá menos por outra igual, porque só um vale.
      const v = (ehCoroa(j.selo) && c.elenco.some(x => x.selo === j.selo) ? 0.6 : 1) * s / mediaVaga * S.entre(0.7, 1.3) * (tem < MINIMO_ROBO[j.pos] ? 1.5 : 1);
      const util = v * TETO[c.div] ** 0.5;
      if (util > lance) { lance = util; dono = c; }
    }
    if (dono) contratar(dono, j, S.inteiro(2, 4)); else m.leilao.push(j);
  }
  // Quem sobrou e é melhor que alguém de um clube com folga entra no lugar dele. Sem isso, craque caro ficava sem clube e a divisão de cima murchava.
  const fila = m.leilao.splice(0).sort((a, b) => b.forca - a.forca);
  while (fila.length) {
    const j = fila.shift(), s = salario(j); let dono = null, sai = null, nota = 0;
    if (j.selo !== 'base') for (const c of robos) {
      const fraco = c.elenco.filter(x => x.pos === j.pos && x.selo !== 'base').sort((a, b) => a.forca - b.forca)[0];
      if (!fraco || j.forca < fraco.forca + 3 || folha(c.elenco) - salario(fraco) + s > gasta(c)) continue;
      const v = gasta(c) * S.entre(0.6, 1.4); if (v > nota) { nota = v; dono = c; sai = fraco; }
    }
    if (!dono) { m.leilao.push(j); continue; }
    dono.elenco.splice(dono.elenco.indexOf(sai), 1); contratar(dono, j, S.inteiro(2, 4));
    const i = fila.findIndex(x => x.forca < sai.forca); fila.splice(i < 0 ? fila.length : i, 0, sai);
  }
  for (const c of robos) completar(m, c);
  // Quem ficou sem clube pode desistir da carreira.
  m.leilao = m.leilao.filter(j => { j.idade++; const fica = j.idade < 34 && S.chance(0.6); if (!fica) m.pararam.push(j); return fica; });
}

// Nenhum robô fica abaixo do mínimo: pega o melhor que couber entre os sem clube, ou um jovem fraco.
export function completar(m, c) {
  const S = m.sorte, ideal = c.ideal || IDEAL;
  for (const pos of POS) while (precisa(c, pos) < Math.min(ideal[pos], MINIMO_ROBO[pos] + 1) || (c.elenco.length < ELENCO.min && precisa(c, pos) < ideal[pos])) {
    const op = m.leilao.filter(j => j.pos === pos && salario(j) <= Math.max(TETO[c.div] - folha(c.elenco), 0) && !(j.selo === 'base' && cheioDeBase(c)));
    let j = op.sort((a, b) => b.forca - a.forca)[0];
    if (j) m.leilao.splice(m.leilao.indexOf(j), 1); else { j = m.jovem(m, pos, 30); if (cheioDeBase(c)) j.selo = null; }
    // Elenco que era de uma pessoa pode estar cheio: sai o mais fraco da posição que mais sobra.
    if (c.elenco.length >= ELENCO.max) {
      const sobra = POS.filter(p => p !== pos).sort((a, b) => precisa(c, b) - ideal[b] - precisa(c, a) + ideal[a])[0], sai = c.elenco.filter(x => x.pos === sobra).sort((a, b) => a.forca - b.forca)[0];
      c.elenco.splice(c.elenco.indexOf(sai), 1); sai.numero = null; sai.de = null; m.leilao.push(sai);
    }
    contratar(c, j, S.inteiro(1, 3));
  }
}
export function contratar(c, j, anos) {
  if (!j.notas) zerarJogador(j);
  j.contrato = anos; j.de = null; delete j.noClube; esquecerSalario(j); if (c.humano) combinar(j); c.elenco.push(j);
}
