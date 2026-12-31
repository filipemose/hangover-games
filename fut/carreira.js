// A carreira de quem joga: clube, dinheiro, contratos, leilão, convites e demissão. Não mexe na tela.
import { criarSorte } from './sorte.js';
import { criarHangover } from './hangover.js';
import { nomeClube, nomeJogador, ehInventado, cores, coresDe, EMPRESAS, ASTROS, nomeDeCraque } from './nomes.js';
import { TIMES as BASE_TIMES } from './times.js';
import { ASTRO, calendario, VOLTAS, MEIO, HALL, OFERTA, SERIE_D, ARES, MULTA, folhaMaxima, multaDe, PARTIDA, REFORCO, ELENCO, MINIMO, MINIMO_ROBO, TETO, TETO_PADRAO, escala, limiteFolha, MUNDO, LONGE, GRANDES, ehCoroa, coroaDe, PARADA, MORAL, BASE, TIPOS_BASE, FORMACOES, DINHEIRO as $, CARREIRA as K, EVOLUCAO, salario, recebe, combinar, esquecerSalario } from './regras.js';
import { melhorCapitao, darSelos, darCoroas, arrumarMando, cheioDeBase, conferirCraques, clubeDe, completar, contratar, divisao, classificar, envelhecer, escalar, folha, bolso, gasta, iniciarTemporada, leiloar, nivel, encerrarTemporada, media, melhoresDoMundo, selecaoDoAno, vale, virarAno, zerarJogador, RODADAS, passesDe } from './temporada.js';

export const VERSAO = 1;
const lim = (x, a, b) => Math.max(a, Math.min(b, x));
const POS = ['G', 'D', 'M', 'A'];
const DIST = { G: 2, D: 5, M: 5, A: 4 };
const redondo = x => { const p = x >= 1e6 ? 5e4 : x >= 1e5 ? 1e4 : 1e3; return Math.max(1000, Math.round(x / p) * p); };
// Com 38 rodadas cada valor por rodada é a metade, e arredonda com o dobro do cuidado.
const porRodada = x => redondo(x * VOLTAS) / VOLTAS;

/* ---------- mundo ---------- */
function novoJogador(m, pos, forca, idade, selo) {
  const S = m.sorte;
  forca = lim(Math.round(forca), 1, 88);
  const folga = idade <= 22 ? S.entre(4, 26) : idade <= 28 ? S.entre(1, 11) : S.entre(0, 4);
  return { id: ++m.ids, nome: nomeJogador(S), nac: 'br', pos, forca, idade, selo: selo || null, teto: lim(Math.round(forca + folga), forca, 98), falta: Math.round(lim(forca + S.normal() * 12 - 5, 5, 95)), penalti: Math.round(lim(forca + S.normal() * 10, 5, 95)), lesao: 0, suspenso: 0, amarelos: 0, gols: 0, contrato: S.inteiro(1, 4) };
}
const jovem = (m, pos, media) => {
  const S = m.sorte, tipo = S.peso(Object.keys(TIPOS_BASE), k => TIPOS_BASE[k].chance), T = TIPOS_BASE[tipo], forca = Math.max(BASE.piso, media - T.abaixo + S.normal());
  const j = novoJogador(m, pos || S.peso(POS, p => DIST[p]), forca, S.inteiro(BASE.comeca, BASE.idade), 'base');
  j.tipo = tipo; j.teto = lim(Math.round(media + T.teto + S.normal() * 3), j.forca + 3, 98);
  return j;
};
// Novato que já chega pronto para jogar. O alvo é a força que ele pode alcançar.
const estreante = (m, pos, alvo) => {
  const S = m.sorte, idade = S.inteiro(20, 24), j = novoJogador(m, pos, alvo - S.entre(1, 10), idade, idade < 22 && S.chance(0.5) ? 'promessa' : null);
  j.teto = lim(Math.round(alvo + S.normal() * 4), j.forca + 2, 98);
  return j;
};
function numerar(c) {
  const usados = new Set(c.elenco.map(j => j.numero).filter(Boolean));
  const base = { G: [1, 12, 22], D: [2, 3, 4, 6, 13, 14], M: [5, 8, 10, 15, 16, 17], A: [9, 7, 11, 18, 19] };
  for (const j of c.elenco) if (!j.numero) { let n = base[j.pos].find(n => !usados.has(n)); if (!n) for (n = 20; usados.has(n);) n++; j.numero = n; usados.add(n); }
}
function novoClube(m, div, nv, semTeto) {
  const S = m.sorte, c = { id: ++m.ids, nome: nomeClube(S, m.usados), cores: cores(S), div, elenco: [] };
  for (const pos of POS) for (let i = 0; i < DIST[pos]; i++) {
    const idade = S.inteiro(18, 34);
    c.elenco.push(idade <= BASE.idade && i && S.chance(0.5) ? jovem(m, pos, nv) : novoJogador(m, pos, nv + S.normal() * 5, idade, idade <= 21 && S.chance(0.4) ? 'promessa' : null));
  }
  // A folha inicial precisa caber no teto da divisão.
  const k = semTeto ? 0 : Math.min(0, Math.floor(10 * Math.log2(TETO[div] * 0.92 / folha(c.elenco))));
  for (const j of c.elenco) j.forca = Math.max(1, j.forca + k);
  numerar(c);
  return c;
}
const tetoPadrao = () => Object.fromEntries(Object.entries(TETO_PADRAO).map(([d, v]) => [d, v / VOLTAS]));
const ligar = m => { calendario(m.voltas); Object.assign(TETO, m.teto || tetoPadrao()); return Object.assign(m, { jovem, estreante, reserva: m.fora ? reservaReal : (_, m) => novoClube(m, 4, 40) }); };

/* ---------- times reais ---------- */
// Os brasileiros, o River e o Boca vêm um pouco mais fortes que a base, no time e em cada jogador, e entram mais no sorteio.
const reforco = ([nome, pais]) => (pais === 'Brasil' || nome === 'River Plate' || nome === 'Boca Juniors' ? REFORCO.forca : 0);
const TIMES = BASE_TIMES.map(t => [...t.slice(0, 4), t[4] + reforco(t)]);
const chanceDe = t => (reforco(t) ? REFORCO.chance[t[1] === 'Brasil' ? t[2] : 'dupla'] : 1);
// Segunda divisão só da Inglaterra e do Brasil. As outras ficam na lista porque as carreiras salvas guardam a posição de cada time nela.
// As Séries C e D só entram na carreira que escolheu apenas o Brasil (series).
const DUAS = ['Inglaterra', 'Brasil'], entra = (i, series) => (series ? TIMES[i][1] === 'Brasil' : TIMES[i][2] === 1 || (TIMES[i][2] === 2 && DUAS.includes(TIMES[i][1])));
const soBrasil = paises => paises?.length === 1 && paises[0] === 'Brasil';
export const PAISES = [...new Set(TIMES.map(t => t[1]))];
let elencos = null, empresas = null, nacDe = null; // só no navegador de quem carregou o arquivo; nunca neste repositório
// O juiz atende salas com e sem jogadores reais: antes de cada uma, põe a lista certa (ou nenhuma).
export const trocarElencos = (times, marcas = null) => { empresas = marcas; if (times !== elencos) { elencos = times; nacDe = null; } };
// A primeira lista não tinha nacionalidade.
export const temEmpresas = () => !!empresas;
export const temBandeiras = () => !!elencos && Object.values(elencos)[0]?.[0]?.length > 6;
export function usarElencos(texto) {
  let d; try { d = JSON.parse(texto); } catch { return null; }
  if (d?.base !== 'fut-elencos' || d.v !== 1 || typeof d.times !== 'object') return null;
  trocarElencos(d.times, d.empresas);
  return Object.values(elencos).reduce((s, l) => s + l.length, 0);
}
const ANO = 2026;
// Os 16 do time, com as vagas de cada posição, e quem sobra.
function escolher(base, posDe) {
  const vagas = { ...DIST }, fica = [], resto = [];
  for (const j of base) if (vagas[posDe(j)] > 0) { vagas[posDe(j)]--; fica.push(j); } else resto.push(j);
  while (fica.length < 16 && resto.length) { const i = resto.findIndex(j => posDe(j) !== 'G'); if (i < 0) break; fica.push(...resto.splice(i, 1)); }
  return [fica, resto];
}
function clubeReal(m, div, [nome, pais, , cor, forca], sobras, prontos) {
  const S = m.sorte, mais = reforco([nome, pais]), base = elencos?.[`${pais}|${nome}`]?.map(j => (mais ? [j[0], j[1], j[2] + mais, ...j.slice(3)] : j));
  // Falta gente na base: completa com inventados, abaixo do nível do time.
  const fechar = () => {
    for (const p of POS) while (c.elenco.filter(j => j.pos === p).length < MINIMO_ROBO[p]) c.elenco.push(novoJogador(m, p, forca - S.entre(4, 10), S.inteiro(19, 31)));
    while (c.elenco.length < ELENCO.inicio) c.elenco.push(novoJogador(m, S.um(['D', 'M', 'A']), forca - S.entre(6, 12), S.inteiro(19, 31)));
  };
  let c;
  if (prontos) {
    // Já conhecidos no mercado de fora: entram com a força de agora, e as sobras continuam lá.
    const fica = escolher(prontos, j => j.pos)[0].map(j => tirarDeLonge(m, j)); c = { id: ++m.ids, div, elenco: fica };
    fechar();
  } else if (!base) { c = novoClube(m, div, forca - 1, true); m.usados.delete(c.nome); } else {
    const [fica, resto] = escolher(base, j => j[1]);
    c = { id: ++m.ids, div, elenco: fica.map(j => jogadorReal(m, j, forca)) };
    fechar();
    if (sobras) for (const j of resto) sobras.push([j, forca, `f-${TIMES.findIndex(t => t[0] === nome && t[1] === pais)}-${base.indexOf(j)}`]);
  }
  Object.assign(c, { nome, pais, cores: coresDe(cor) });
  numerar(c);
  return c;
}
function jogadorReal(m, [nome, pos, forca, nasc, falta, penalti, nac], doTime) {
  const idade = lim(ANO + Math.max(0, m.ano - 1) - nasc, 16, 41);
  const j = novoJogador(m, pos, forca, idade, idade <= 21 && forca >= doTime - 12 ? 'promessa' : idade <= BASE.idade ? 'base' : null);
  if (j.selo === 'promessa') j.teto = lim(j.teto + m.sorte.inteiro(3, 9), j.forca, 98);
  if (j.selo === 'base') { j.tipo = m.sorte.peso(Object.keys(TIPOS_BASE), k => TIPOS_BASE[k].chance); const T = TIPOS_BASE[j.tipo]; j.teto = lim(Math.round(j.forca + T.abaixo + T.teto + m.sorte.normal() * 3), j.forca + 3, 98); }
  j.nome = nome; j.nac = nac || undefined; if (falta) j.falta = falta; if (penalti) j.penalti = penalti;
  return j;
}
/* ---------- jogadores fora das divisões ---------- */
// Todos os dos países escolhidos que não estão na carreira: os clubes que ficaram de fora e as reservas que não couberam nos elencos.
// Não ficam no estado: saem sempre iguais da lista, da semente da carreira e do ano, e a força muda uma vez por ano. O estado só guarda quem já veio (usados).
const longes = new Map(); // as últimas listas montadas; na sala, a lista vem do juiz
const codigoLonge = m => m.longe.codigo || String(criarSorte(m.longe.semente).n());
const chaveLonge = (m, ano) => `${codigoLonge(m)}|${ano}`;
export const longeParaVer = m => ({ codigo: codigoLonge(m), usados: m.longe.usados });
const guardarLonge = (k, l) => { longes.delete(k); longes.set(k, l); if (longes.size > 4) longes.delete(longes.keys().next().value); return l; };
const abrirLonge = (m, paises) => { m.longe = { semente: m.sorte.estado(), paises, usados: [], entraram: [] }; };
function montarLonge(m, ano) {
  const l = [], dentro = new Set(m.fora);
  TIMES.forEach(([nome, pais, , cor, forca], i) => {
    if (!m.longe.paises.includes(pais) || !entra(i, m.series)) return;
    const base = elencos[`${pais}|${nome}`]; if (!base) return;
    const mais = reforco([nome, pais]), fora = dentro.has(i) || m.longe.entraram.includes(i), longe = { nome, pais, cores: coresDe(cor), i };
    for (const j of fora ? base : escolher(base, j => j[1])[1]) {
      const k = base.indexOf(j), S = criarSorte(m.longe.semente ^ Math.imul(i * 100 + k + 1, 2654435761)), x = jogadorReal({ sorte: S, ano: 1, ids: 0 }, [j[0], j[1], j[2] + mais, ...j.slice(3)], forca);
      let segue = true;
      for (let a = 2; a <= ano && segue; a++) { envelhecer(x, S, S.chance(LONGE.joga)); segue = x.idade < PARADA.idade || !S.chance(PARADA.chance(x.idade)); }
      if (segue) l.push(Object.assign(x, { id: `f-${i}-${k}`, contrato: 3, longe }));
    }
  });
  return l;
}
export function deLonge(m, ano = Math.max(1, m.ano)) {
  if (!m.longe) return [];
  const k = chaveLonge(m, ano); let l = longes.get(k); if (!l) { if (!elencos) return []; l = guardarLonge(k, montarLonge(m, ano)); }
  // Quem já está na carreira com o mesmo nome não aparece duas vezes.
  const usados = new Set(m.longe.usados), nomes = new Set([...m.clubes.flatMap(c => c.elenco), ...m.leilao, ...(m.pool || [])].map(j => j.nome));
  return l.filter(j => !usados.has(j.id) && !nomes.has(j.nome));
}
// Tira da lista e devolve um jogador comum, só desta carreira.
const tirarDeLonge = (m, { longe, ...j }) => { m.longe.usados.push(j.id); return structuredClone(j); };
// Para a sala: a lista do ano vai uma vez só para cada navegador, sem os segredos (sala.js).
export const listaLonge = m => ({ chave: m.longe && chaveLonge(m, Math.max(1, m.ano)), l: m.longe && elencos ? longes.get(chaveLonge(m, Math.max(1, m.ano))) || guardarLonge(chaveLonge(m, Math.max(1, m.ano)), montarLonge(m, Math.max(1, m.ano))) : [] });
export const temLonge = m => !!m.longe;
export const faltaLonge = m => !!m.longe && !longes.has(chaveLonge(m, Math.max(1, m.ano)));
export const CAMPOS_LONGE = ['nome', 'pos', 'forca', 'idade', 'selo', 'falta', 'penalti', 'nac'];
export const receberLonge = ({ chave, times, l }) => { guardarLonge(chave, l.map(([t, k, ...v]) => ({ id: `f-${times[t].i}-${k}`, ...Object.fromEntries(CAMPOS_LONGE.map((c, i) => [c, v[i] || (c === 'selo' ? null : undefined)])), contrato: 3, longe: times[t] }))); };
// Na virada, alguns robôs trocam o mais fraco por alguém de fora bem melhor que caiba na folha. O que sai deixa a carreira: não vira pechincha sem clube.
function robosDeLonge(m) {
  const S = m.sorte; let l = deLonge(m, m.ano + 1).filter(j => j.selo !== 'base').sort((a, b) => b.forca - a.forca); if (!l.length) return;
  for (const c of S.embaralhar(m.clubes.filter(c => !c.humano))) {
    if (!S.chance(LONGE.robo)) continue;
    const fraco = [...c.elenco].filter(j => j.selo !== 'base').sort((a, b) => a.forca - b.forca)[0]; if (!fraco) continue;
    const livre = gasta(c) - folha(c.elenco) + salario(fraco), bons = l.filter(j => j.pos === fraco.pos && j.forca >= fraco.forca + LONGE.melhor && salario(j) <= livre).slice(0, 5);
    if (!bons.length) continue;
    const vem = S.um(bons); l = l.filter(j => j.nome !== vem.nome); c.elenco.splice(c.elenco.indexOf(fraco), 1); contratar(c, tirarDeLonge(m, vem), S.inteiro(2, 4));
  }
}
// Os grandes de cada divisão trocam os titulares mais fracos: primeiro por gente de fora das divisões (só com os elencos reais),
// e depois por quem se destaca nos menores da mesma divisão, que ficam com o que saiu. Ninguém some nem aparece nessa troca: só a distância aumenta.
const TITULAR = { G: 1, D: 4, M: 4, A: 2 };
function grandesSeReforcam(m) {
  const S = m.sorte;
  let l = deLonge(m, m.ano + 1).filter(j => j.selo !== 'base').sort((a, b) => b.forca - a.forca);
  for (const d of [2, 3]) {
    const robos = divisao(m, d).filter(c => !c.humano).sort((a, b) => nivel(b) - nivel(a)), menores = robos.slice(GRANDES[d].times), perdeu = new Map();
    // Um reforço de cada vez, do menor dos grandes ao maior: o topo fica com vários times fortes, e não com um só.
    for (let n = 0; n < GRANDES[d].reforcos; n++) for (const c of robos.slice(0, GRANDES[d].times).reverse()) {
      const titulares = Object.entries(TITULAR).flatMap(([p, k]) => c.elenco.filter(j => j.pos === p).sort((a, b) => b.forca - a.forca).slice(0, k));
      const fraco = titulares.sort((a, b) => a.forca - b.forca)[0], livre = TETO[d] * GRANDES.folha - folha(c.elenco) + salario(fraco);
      const serve = j => j.pos === fraco.pos && j.selo !== 'base' && j.forca >= fraco.forca + GRANDES.melhor && salario(j) <= livre;
      const bons = l.filter(serve).slice(0, 5); let vem = null;
      if (bons.length) { const x = S.um(bons); l = l.filter(j => j.nome !== x.nome); vem = tirarDeLonge(m, x); }
      if (vem) { const sai = c.elenco.filter(j => j.pos === fraco.pos).sort((a, b) => a.forca - b.forca)[0]; c.elenco.splice(c.elenco.indexOf(sai), 1); contratar(c, vem, S.inteiro(2, 4)); continue; }
      const alvos = menores.filter(x => (perdeu.get(x) || 0) < GRANDES.perde).flatMap(x => x.elenco.filter(serve).map(j => ({ j, x }))).sort((a, b) => b.j.forca - a.j.forca).slice(0, 5); if (!alvos.length) continue;
      const { j, x } = S.um(alvos); perdeu.set(x, (perdeu.get(x) || 0) + 1);
      x.elenco.splice(x.elenco.indexOf(j), 1); c.elenco.splice(c.elenco.indexOf(fraco), 1); contratar(c, j, S.inteiro(2, 4)); contratar(x, fraco, S.inteiro(2, 4)); for (const y of [j, fraco]) y.numero = null; numerar(c); numerar(x);
    }
  }
}
// Carreira ou sala começada antes das bandeiras: acha cada jogador da lista pelo nome. Nomes iguais de países diferentes ficam sem.
export function porBandeiras(m) {
  if (m?.clubes && empresas) {
    m.empresas = empresas; // contrato assinado quando só havia empresas inventadas passa a ter o nome da real que faria a mesma proposta
    for (const c of m.clubes) { const p = c.fin?.patrocinio; if (p?.partes && p.ano === m.ano && EMPRESAS.flat().includes(p.nome)) p.nome = propostas(m, c).find(x => x.tipo === p.tipo).nome; }
  }
  if (m?.clubes && m.fora && elencos && !m.longe) abrirLonge(m, [...new Set(m.clubes.map(c => c.pais).filter(Boolean))]); // carreira de antes deste mercado
  if (!m?.clubes || m.band || (elencos && !temBandeiras())) return;
  if (elencos && !nacDe) { nacDe = new Map(); for (const l of Object.values(elencos)) for (const [nome, , , , , , nac] of l) nacDe.set(nome, nacDe.has(nome) && nacDe.get(nome) !== nac ? null : nac); }
  let falta = 0;
  for (const j of [...m.clubes.flatMap(c => c.elenco), ...m.leilao, ...(m.pool || [])]) if (!j.nac) {
    const nac = nacDe?.has(j.nome) ? nacDe.get(j.nome) : String(j.id).startsWith('hangover-') || ehInventado(j.nome) ? 'br' : null;
    if (nac) j.nac = nac; else falta++;
  }
  if (elencos || !falta) m.band = true;
}
// Carreira ou sala de antes do xerife, do paredão, do capitão por jogos no clube e do estádio que cresce no acesso. Na sala, nunca com partida rolando: mudaria o jogo no meio.
export function porNovidades(m) {
  if (!m?.clubes || m.coroas) return;
  for (const j of [...m.clubes.flatMap(c => c.elenco), ...m.leilao, ...(m.pool || [])]) if (j.selo === 'craque') j.selo = coroaDe(j.pos);
  const paises = [...new Set(m.clubes.map(c => c.pais).filter(Boolean))];
  darCoroas(paises.length ? paises.map(p => m.clubes.filter(c => c.pais === p)) : [1, 2, 3, 4].map(d => divisao(m, d)), ['xerife', 'paredao']);
  // Jogos pelo clube, para o capitão: só há registro dos desta temporada.
  for (const c of m.clubes) { conferirCraques(c); crescerEstadio(c); for (const j of c.elenco) if (j.ano?.[1] && !(j.chegou >= m.ano * RODADAS)) j.noClube = j.ano[1]; }
  m.coroas = true;
}
// Os 4 que somem dão lugar a times reais que ficaram de fora, de nível parecido.
function reservaReal(sumiu, m) {
  const fora = m.fora.filter(i => entra(i, m.series)); if (!fora.length) return novoClube(m, 4, 40);
  const alvo = nivel(sumiu), l = fora.sort((a, b) => Math.abs(TIMES[a][4] - alvo) - Math.abs(TIMES[b][4] - alvo)).slice(0, 8), i = m.sorte.um(l);
  const prontos = deLonge(m).filter(j => j.longe.i === i); if (prontos.length) m.longe.entraram.push(i);
  m.fora.splice(m.fora.indexOf(i), 1);
  const c = clubeReal(m, 4, TIMES[i], null, prontos.length ? prontos : null), ja = new Set(m.clubes.flatMap(c => c.elenco).concat(m.leilao).map(j => j.nome));
  for (const j of c.elenco) if (ja.has(j.nome)) { j.nome = nomeJogador(m.sorte); j.nac = 'br'; } // já mudou de clube nesta carreira
  return c;
}
// Os 19 mais fortes na Divisão 1, com o Hangover. O resto é sorteado em faixas cada vez mais fracas.
export function sortearTimes(S, paises) {
  const forca = (a, b) => TIMES[b][4] - TIMES[a][4], series = soBrasil(paises), todos = TIMES.map((_, i) => i).filter(i => entra(i, series));
  let l = todos.filter(i => paises.includes(TIMES[i][1]));
  // Sorteio em que alguns times têm mais chance de sair que os outros.
  const sortear = x => x.map(i => [i, -Math.log(1 - S.n()) / chanceDe(TIMES[i])]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  // Só o Brasil: cada divisão é uma série. O Hangover fica na A, então o mais fraco de cada uma começa uma abaixo. Da D, 19 no sorteio, os mais fortes com mais chance.
  if (series) {
    const da = s => l.filter(i => TIMES[i][2] === s).sort(forca), [a, b, c] = [1, 2, 3].map(da);
    const d = da(4).map(i => [i, -Math.log(1 - S.n()) / (TIMES[i][4] - SERIE_D) ** 2]).sort((x, y) => x[1] - y[1]).slice(0, 19).map(x => x[0]);
    const div = [a.slice(0, 19), [a[19], ...b.slice(0, 19)], [b[19], ...c.slice(0, 19)], [c[19], ...d]], dentro = new Set(div.flat());
    return { div, fora: todos.filter(i => !dentro.has(i)) };
  }
  if (l.length < 79) l = [...l, ...sortear(todos.filter(i => !l.includes(i))).slice(0, 79 - l.length)];
  l.sort(forca);
  const div = [l.slice(0, 19)], resto = l.slice(19), n = resto.length / 3;
  for (let k = 0; k < 3; k++) div.push(sortear(resto.slice(Math.round(k * n), Math.round((k + 1) * n))).slice(0, 20));
  const dentro = new Set(div.flat());
  return { div, fora: todos.filter(i => !dentro.has(i)) };
}
// A sala chega do juiz já sem segredos; aqui ela só ganha os tetos de salário dela.
export const abrirVista = m => ligar(m);
const mediana = l => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];

// paises: lista de países com times reais, ou null para times inventados.
export function novaCarreira(tecnico, semente = Math.floor(Math.random() * 2 ** 32), paises = null, escolher = false, voltas = 1) {
  calendario(voltas);
  const m = { ...(voltas > 1 && { voltas }), v: VERSAO, sorte: criarSorte(semente), ids: 0, usados: new Set(), clubes: [], ano: 0, historico: [], leilao: [], pararam: [], tecnico, avisos: [], titulos: [], passo: 'escritorio', coroas: true };
  const S = m.sorte, sobras = [];
  if (empresas) m.empresas = empresas;
  if (paises) {
    const { div, fora } = sortearTimes(S, paises);
    m.fora = fora; if (soBrasil(paises)) m.series = true; if (elencos) abrirLonge(m, [...paises]);
    div.forEach((l, d) => l.forEach(i => m.clubes.push(clubeReal(m, d + 1, TIMES[i], sobras))));
    darSelos(paises.map(p => m.clubes.filter(c => c.pais === p)));
    m.teto = {};
    for (const d of [1, 2, 3, 4]) m.teto[d] = porRodada(mediana(divisao(m, d).map(c => folha(c.elenco))) * $.tetoReal);
    for (const d of [3, 2, 1]) m.teto[d] = Math.max(m.teto[d], porRodada(m.teto[d + 1] * 1.25));
    ligar(m);
  } else { ligar(m); for (let i = 0; i < 80; i++) if (i !== 9) m.clubes.push(novoClube(m, 1 + Math.floor(i / 20), 72 - i * 0.45 + S.normal() * 2)); darSelos([1, 2, 3, 4].map(d => divisao(m, d))); }
  const media = divisao(m, 1).reduce((s, c) => s + nivel(c), 0) / 19;
  m.clubes.push({ id: ++m.ids, nome: 'Hangover', cores: ['#2c1463', '#c3e339'], div: 1, elenco: criarHangover(S, media), hangover: true });
  // Sem clube: reservas que não couberam nos elencos, ou inventados.
  const fraco = divisao(m, 4).reduce((s, c) => s + nivel(c), 0) / 20;
  for (let i = 0; i < 40; i++) {
    const pos = POS[i % 4], k = sobras.findIndex(([j]) => j[1] === pos && j[2] <= fraco + 4 && j[2] >= fraco - 22 && S.chance(0.1));
    const [j, forca, id] = k < 0 ? [] : sobras.splice(k, 1)[0]; if (id && m.longe) m.longe.usados.push(id);
    m.leilao.push(k < 0 ? novoJogador(m, pos, fraco + S.entre(-24, 4), S.inteiro(19, 32)) : jogadorReal(m, j, forca));
  }
  for (let i = 0; i < 8; i++) m.leilao.push(jovem(m, POS[i % 4], fraco + S.entre(2, 14)));
  const piores = divisao(m, 4).sort((a, b) => nivel(a) - nivel(b)).slice(0, 10);
  // Com escolha, a pessoa vê 3 dos 10 piores e fica com um. Sem escolha (robôs), sai um no sorteio.
  if (escolher) { m.tres = S.embaralhar(piores).slice(0, 3).map(c => c.id); m.passo = 'escolha'; } else assumir(m, S.um(piores).id);
  iniciarTemporada(m);
  return m;
}
export function escolherTime(m, id) {
  if (!m.tres?.includes(id)) return 'Esse time não está entre os três';
  delete m.tres; assumir(m, id); m.passo = 'escritorio';
  return null;
}

// Na sala com amigos, a liga é uma só e cada técnico tem as suas coisas. A vista junta as duas partes:
// as funções daqui recebem a vista no lugar da carreira e funcionam igual para quem joga sozinho.
const MEU = new Set(['humano', 'passo', 'avisos', 'proposta', 'tres', 'resumo', 'fimAno', 'titulos', 'historico', 'antigo', 'convidado', 'garantido', 'avisado', 'ares', 'acasos', 'ofertou', 'tecnico', 'olhados']);
export const novoTecnico = tecnico => ({ tecnico, passo: 'escolha', avisos: [], titulos: [], historico: [] });
export const vistaDe = (m, t) => new Proxy(m, {
  get: (_, k) => (MEU.has(k) ? t : m)[k],
  set: (_, k, v) => { (MEU.has(k) ? t : m)[k] = v; return true; },
  deleteProperty: (_, k) => delete (MEU.has(k) ? t : m)[k],
});
export const eu = m => clubeDe(m, m.humano);
// O dinheiro que espera quem assumir: o do clube, se ele já teve técnico, ou o caixa de quem começa na divisão.
export const finDe = c => c.fin || { caixa: TETO[c.div] * $.caixa, divida: 0, lugares: $.lugares[c.div], obras: 0, vermelho: 0, extrato: [], datas: 1 };
export function assumir(m, id) {
  const antigo = m.humano && eu(m), auto = !!antigo?.tatica?.auto;
  if (antigo) { if (m.jogos) datar(antigo, m.ano, dataDe(m)); antigo.humano = false; antigo.tatica = null; for (const j of antigo.elenco) { j.aVenda = false; esquecerSalario(j); delete j.fica; delete j.aumento; } completar(m, antigo); m.antigo = antigo.id; }
  const c = clubeDe(m, id);
  if (m.rodada > 0) m.garantido = m.ano; // assumiu com a temporada andando: ninguém é demitido até ela virar
  m.humano = id; c.humano = true; c.pararam = [];
  c.fin = finDe(c); if (m.jogos && m.rodada < RODADAS) c.elenco.forEach(combinar);
  for (const j of c.elenco) if (j.chegou === undefined || j.veio === undefined) { delete j.tarde; delete j.fins; j.veio = j.forca; j.desde = m.rodada === undefined ? m.ano + 1 : Math.floor(relogio(m) / RODADAS); } // quem já era do time: a força no dia em que a pessoa assumiu
  numerar(c); arrumarTatica(c, true); c.tatica.auto = auto;
}

/* ---------- salvar ---------- */
export const salvar = m => JSON.stringify({ ...m, sorte: m.sorte.estado(), usados: [...m.usados], placares: [] });
export function carregar(texto) {
  const m = JSON.parse(texto);
  if (m.v !== VERSAO) return null;
  calendario(m.voltas);
  m.sorte = criarSorte(m.sorte); m.usados = new Set(m.usados);
  for (const c of m.clubes) for (const j of c.elenco) if (j.pos === 'G') j.suspenso = 0; // carreira antiga: goleiro ainda podia ser suspenso
  if (!m.mando && m.jogos) arrumarMando(m);
  for (const c of m.clubes) if (c.fin) { entregarObras(c); lembrarPagos(c); lembrarForcas(m, c); lembrarPublico(m, c); lembrarDatas(m, c); }
  porBandeiras(m); porNovidades(m); ligar(m);
  if (m.jogos && m.rodada < RODADAS) for (const c of m.clubes) if (c.humano) for (const j of c.elenco) if (j.sal === undefined) combinar(j); // carreira que já estava andando
  return m;
}

/* ---------- tática ---------- */
export const disponivel = j => !j.suspenso;
export function formacaoAtual(c) {
  const l = c.tatica.titulares.map(id => c.elenco.find(j => j.id === id)).filter(Boolean);
  return ['D', 'M', 'A'].map(p => l.filter(j => j.pos === p).length).join('-');
}
// Tira quem não pode jogar e completa com os melhores, sem mexer em quem a pessoa escolheu.
export function arrumarTatica(c, zerar) {
  const ids = l => l.map(j => j.id), bons = c.elenco.filter(j => !j.lesao), melhor = escalar(bons.length > 10 && bons.some(j => j.pos === 'G') ? bons : c.elenco);
  if (zerar || !c.tatica) { c.tatica = { postura: 'normal', titulares: ids(melhor.escalacao), capitao: melhor.capitao, falta: melhor.falta, penalti: melhor.penalti, formacao: null }; c.tatica.formacao = formacaoAtual(c); return true; }
  const t = c.tatica, achar = id => c.elenco.find(j => j.id === id);
  const antes = t.titulares.join();
  // Machucado vai para o banco. Só fica em campo quem a pessoa mandou, até sair do time ou se recuperar.
  t.forca = (t.forca || []).filter(id => t.titulares.includes(id) && achar(id)?.lesao);
  // A formação que a pessoa escolheu (t.minha) só sai de campo enquanto falta gente para ela, e volta sozinha. A que o jogo escolheu muda sem aviso, e de vez se o elenco não tem gente para ela nem com todos em condições.
  const troca = improvisado(c) && cabe(c, t.formacao);
  t.titulares = t.titulares.filter(id => { const j = achar(id); return j && !j.suspenso && !parado(c, j); });
  if (troca || t.titulares.length < 11) preencher(c, formacaoPossivel(c));
  if (!t.minha && improvisado(c) && !formacoesPossiveis(c).includes(t.formacao)) t.formacao = formacaoAtual(c);
  const campo = t.titulares.map(achar);
  for (const k of FUNCOES) if (!t.titulares.includes(t[k]) && campo.length) t[k] = melhorPara(k, campo).id;
  return antes !== t.titulares.join();
}
const FUNCOES = ['capitao', 'falta', 'penalti'];
const melhorPara = (k, campo) => (k === 'capitao' ? melhorCapitao(campo) : campo.reduce((a, b) => ((b[k] || 0) > (a[k] || 0) ? b : a)));
const vagasDe = f => f.split('-').map(Number);
const parado = (c, j) => j.lesao && !c.tatica.forca?.includes(j.id);
const conta = (c, pos, todos) => c.elenco.filter(j => j.pos === pos && !j.suspenso && (todos || !parado(c, j))).length;
const cabe = (c, f, todos) => vagasDe(f).every((n, i) => conta(c, 'DMA'[i], todos) >= n);
// O time em campo está em uma formação que a pessoa não escolheu.
export const improvisado = c => { const f = formacaoAtual(c); return f !== c.tatica.formacao && FORMACOES.includes(f); };
// A escolhida ou, se faltar gente, a mais parecida que o elenco fecha.
function formacaoPossivel(c) {
  const quer = c.tatica.formacao, a = vagasDe(quer);
  if (cabe(c, quer)) return quer;
  const longe = f => vagasDe(f).reduce((s, n, i) => s + Math.abs(n - a[i]), 0);
  // Sem gente sã para nenhuma, os machucados completam.
  const perto = todos => FORMACOES.filter(f => cabe(c, f, todos)).sort((x, y) => longe(x) - longe(y))[0];
  return perto() || perto(true) || null;
}
// Fica quem já estava e cabe; as vagas que sobram vão para os de maior força. Machucado só entra se não houver outro.
function preencher(c, formacao) {
  const t = c.tatica; if (!formacao) { t.titulares = escalar(c.elenco).escalacao.map(j => j.id); return; }
  const n = vagasDe(formacao), quer = { G: 1, D: n[0], M: n[1], A: n[2] }, forca = j => j.forca * (j.lesao ? PARTIDA.sacrificio : 1), dentro = j => t.titulares.includes(j.id);
  t.titulares = POS.flatMap(p => c.elenco.filter(j => j.pos === p && !j.suspenso).sort((a, b) => !!parado(c, a) - !!parado(c, b) || dentro(b) - dentro(a) || forca(b) - forca(a) || vale(b) - vale(a)).slice(0, quer[p]).map(j => j.id));
}
export function mudarFormacao(c, f) {
  if (f === formacaoAtual(c)) { c.tatica.formacao = f; c.tatica.minha = true; return null; } // já joga assim: só passa a ser a escolhida
  const n = f.split('-').map(Number);
  if (['D', 'M', 'A'].some((p, i) => c.elenco.filter(j => j.pos === p && !j.suspenso).length < n[i])) return 'Faltam jogadores para essa formação';
  if (!cabe(c, f)) return 'Sem os machucados, faltam jogadores para essa formação. Para usar um deles, troque você mesmo no campo';
  c.tatica.formacao = f; c.tatica.minha = true; c.tatica.titulares = []; preencher(c, f); arrumarTatica(c);
  return null;
}
// Por que o time não está na formação escolhida.
export function faltaPara(c) {
  const f = c.tatica.formacao, i = vagasDe(f).findIndex((n, i) => conta(c, 'DMA'[i]) < n);
  if (i < 0) return null;
  const tem = conta(c, 'DMA'[i]), nomes = [['defensor', 'defensores'], ['meia', 'meias'], ['atacante', 'atacantes']][i];
  return `Você escolheu o ${f}, que precisa de ${vagasDe(f)[i]} ${nomes[1]}, e só ${tem} ${tem === 1 ? `${nomes[0]} pode` : `${nomes[1]} podem`} jogar. O time joga no ${formacaoAtual(c)} até completar.`;
}
// Os de maior força na formação que a pessoa escolheu, com o melhor capitão e os melhores cobradores entre eles. No empate, fica quem já estava. A postura não muda.
export function escalarMelhores(c) {
  const t = c.tatica;
  t.forca = [];
  const f = formacaoPossivel(c);
  t.titulares = []; preencher(c, f); arrumarTatica(c);
  const campo = t.titulares.map(id => c.elenco.find(j => j.id === id));
  // Para o capitão valem os jogos pelo clube, até o ponto em que o bônus para de crescer.
  const vale = (k, j) => (k === 'capitao' ? Math.min(PARTIDA.capitao.jogos, j.noClube || 0) : j[k] || 0);
  for (const k of FUNCOES) { const x = melhorPara(k, campo), ja = campo.find(j => j.id === t[k]); if (!ja || vale(k, x) > vale(k, ja)) t[k] = x.id; }
  return t.minha && f !== t.formacao ? faltaPara(c) : null;
}
// Chave ligada: entre uma rodada e outra, e a cada reforço, o time se escala sozinho. Uma troca feita à mão vale até o jogo seguinte.
export const prepararTime = c => { if (c.tatica?.auto) escalarMelhores(c); else arrumarTatica(c); };
export function trocarTitular(c, sai, entra) {
  const t = c.tatica, a = c.elenco.find(j => j.id === sai), b = c.elenco.find(j => j.id === entra);
  if (b.suspenso) return `${b.nome} está suspenso`;
  if ((a.pos === 'G') !== (b.pos === 'G')) return 'Goleiro só troca com goleiro';
  t.titulares = t.titulares.map(id => (id === sai ? entra : id));
  t.forca = (t.forca || []).filter(id => id !== sai); if (b.lesao) t.forca.push(entra);
  for (const k of ['capitao', 'falta', 'penalti']) if (t[k] === sai) t[k] = entra;
  // Só troca entre posições muda a formação escolhida.
  const f = formacaoAtual(c); if (a.pos !== b.pos && FORMACOES.includes(f)) { t.formacao = f; t.minha = true; }
  return null;
}
export const formacoesPossiveis = c => FORMACOES.filter(f => f.split('-').every((n, i) => c.elenco.filter(j => j.pos === 'DMA'[i]).length >= +n));
// Antes de jogar: o que impede e o que só merece aviso.
export function conferirTime(c) {
  if (c.elenco.length < ELENCO.min) return { trava: `Seu elenco tem ${c.elenco.length} jogadores. O mínimo é ${ELENCO.min}.` };
  for (const p of POS) if (c.elenco.filter(j => j.pos === p).length < MINIMO[p]) return { trava: p === 'G' ? 'Seu elenco está sem goleiro. Contrate pelo menos 1.' : `Faltam ${{ G: 'goleiros', D: 'defensores', M: 'meias', A: 'atacantes' }[p]}: o mínimo é ${MINIMO[p]}.` };
  const n = c.tatica.titulares.length, gol = c.elenco.filter(j => j.pos === 'G');
  if (gol.every(j => j.lesao)) return { aviso: `${gol.length > 1 ? 'Seus goleiros estão machucados. Quem jogar rende' : `${gol[0].nome} é o seu único goleiro e está machucado. Ele joga com`} metade da força e pode piorar. Dá para contratar outro antes do jogo.` };
  const mal = c.elenco.filter(j => j.lesao && c.tatica.titulares.includes(j.id)).map(j => j.nome);
  if (mal.length) return { aviso: `${mal.join(' e ')} ${mal.length > 1 ? 'estão machucados e vão jogar' : 'está machucado e vai jogar'} com metade da força, com risco de piorar.` };
  if (n < 11) return { aviso: `Seu time vai entrar com ${n} jogadores.` };
  if (c.tatica.minha && improvisado(c) && faltaPara(c)) return { aviso: faltaPara(c), ficar: formacaoAtual(c) };
  if (!FORMACOES.includes(formacaoAtual(c))) return { aviso: `O ${formacaoAtual(c)} não é uma formação do jogo: todos rendem menos.` };
  return {};
}

/* ---------- mercado ---------- */
const palpite = j => ({ forca: j.forca + (BASE.preco[Math.max(19, j.idade)] || 3) + (j.astro ? ASTRO.preco : 0) + ((+j.id || 0) * 37) % 5 - 2 });
export const valor = j => redondo(salario(j.selo === 'base' ? palpite(j) : j) * $.valor * $.idade.find(([ate]) => j.idade <= ate)[1]);
export const preco = (j, tipo) => redondo(valor(j) * { compra: $.compra, fim: $.fimContrato, livre: $.livre, venda: $.venda, lance: $.lanceInicial, ...(j.selo === 'base' && { venda: BASE.venda, fim: BASE.fim, livre: BASE.livre }) }[tipo] * (tipo === 'venda' ? parteDoTime(j) : 1));
export const parteDoTime = j => (j.contrato === 1 ? $.ultimoAno : pensaEmParar(j) ? PARADA.venda : 1);
// Avisou que vai parar na virada, e ninguém o convenceu a ficar.
export const pensaEmParar = j => !!j.para && !j.fica;
// Quem chega aos 40 na virada para sempre.
export const paraSempre = j => j.idade + 1 >= PARADA.naoFica;
export function convencer(j, m) {
  if (!pensaEmParar(j)) return 'Ele não está pensando em parar';
  if (paraSempre(j)) return `Ele faz ${j.idade + 1} anos na virada e vai parar`;
  j.fica = true; j.aVenda = false; j.renovou = relogio(m); return null;
}
// Reserva: não coube no elenco de um clube que está nas divisões. A do clube que a pessoa treina hoje custa como quem está sem clube; as outras, o preço cheio.
export const clubeDaReserva = (m, j) => (j.longe && m.clubes.find(c => c.nome === j.longe.nome && c.pais === j.longe.pais)) || null;
export const minhaReserva = (m, j) => !!j.longe && clubeDaReserva(m, j) === eu(m);
export const tipoDe = (m, j, dono) => (j.longe ? (minhaReserva(m, j) ? 'livre' : 'compra') : !dono ? 'livre' : j.contrato <= 1 ? 'fim' : 'compra');

// Quanto a pessoa paga de verdade: o próximo garoto da base sai mais caro a cada um comprado que ela já tem.
export const luvas = (m, j, c = eu(m)) => (j.selo === 'base' ? 1 + BASE.encarece * c.elenco.filter(x => x.selo === 'base' && x.comprado).length : 1);
// Vendido por uma pessoa: nesta temporada e na próxima ele custa o preço cheio, e nunca menos do que ela recebeu, para ela e para os amigos.
// Senão daria para vender e trazer de volta por menos, e o dinheiro sairia do nada.
export const foiVendido = (m, j) => !!j.saiu && m.ano <= j.saiu.ano + 1;
const vendido = (m, j, v) => { j.saiu = { v, ano: m.ano }; };
const pisoLance = (m, j) => Math.max(preco(j, 'lance'), foiVendido(m, j) ? j.saiu.v : 0);
export const custo = (m, j, tipo) => redondo((tipo === 'lance' ? pisoLance(m, j) : foiVendido(m, j) ? Math.max(preco(j, 'compra'), j.saiu.v) : preco(j, tipo)) * luvas(m, j));
export const custoLance = (m, j, lance, c) => (j.selo === 'base' ? redondo(lance * luvas(m, j, c)) : lance);
// Quantas rodadas de multa a pessoa precisa ter guardadas: as que faltam na temporada. Quem chega não pode ser vendido logo, então a multa vai durar.
export const rodadasDeMulta = m => (m.rodada < RODADAS ? Math.max(MULTA.reserva, RODADAS - m.rodada) : RODADAS);
export function impedimento(m, j, valor) {
  const c = eu(m);
  // Jogador seu que está no leilão conta: ele pode voltar.
  const voltam = (m.pool || []).filter(x => x.de === c.id && x.contrato > 0 && x !== j);
  if (c.elenco.length + voltam.length >= ELENCO.max) return `Seu elenco já tem ${ELENCO.max} jogadores${voltam.length ? ', contando quem você pôs no leilão' : ''}`;
  if (j.selo === 'base' && [...c.elenco, ...voltam].filter(x => x.selo === 'base').length >= BASE.porTime) return `Só cabem ${BASE.porTime} jogadores da base por time`;
  const nova = folha(c.elenco) + salario(j), multa = multaDe(c, nova);
  if (nova > folhaMaxima(c)) return `O salário passa do teto da sua divisão em mais de ${Math.round(MULTA.ate * 100)}%`;
  if (valor > c.fin.caixa) return 'Falta dinheiro em caixa';
  if (multa && valor + multa * rodadasDeMulta(m) > c.fin.caixa) return `Acima do teto, precisa sobrar caixa para ${rodadasDeMulta(m)} rodadas de multa`;
  return null;
}
// Por que o time dele não solta o jogador.
function presoNoTime(m, j, dono) {
  if (dono.humano) return 'Jogador de amigo, só em leilão';
  if (tipoDe(m, j, dono) === 'compra' && dono.id === m.antigo) return 'Você saiu desse time: só no fim do contrato';
  // Goleiro: os robôs têm só 2 e repõem na hora. Cada time vende no máximo 1 por temporada, para ninguém esvaziar o gol de um rival.
  if (j.pos === 'G' && dono.vendeuGoleiro === m.ano) return 'O time dele já vendeu um goleiro nesta temporada';
  if (dono.elenco.length <= ELENCO.min || dono.elenco.filter(x => x.pos === j.pos).length <= (j.pos === 'G' ? 1 : MINIMO_ROBO[j.pos])) return 'O time dele não pode ficar abaixo do mínimo';
  return null;
}
export function motivoCompra(m, j, dono) {
  const tipo = tipoDe(m, j, dono), preso = dono && presoNoTime(m, j, dono); if (preso) return preso;
  // Abaixo do mínimo, dá para trazer alguém sem clube mesmo sem caixa ou teto. Senão a carreira travaria.
  const c = eu(m);
  if (!dono && !j.longe && emergencia(c, j.pos)) return null;
  return impedimento(m, j, custo(m, j, tipo));
}
const emergencia = (c, pos) => c.elenco.filter(x => x.pos === pos).length < MINIMO[pos] || (c.elenco.length < ELENCO.min && POS.every(p => c.elenco.filter(x => x.pos === p).length >= MINIMO[p]));
function reporNoTime(m, dono, saiu) { if (saiu.pos === 'G') dono.vendeuGoleiro = m.ano; completar(m, dono); }
// Tira o jogador de onde ele está: do time, dos sem clube ou de fora das divisões.
function soltar(m, j, dono) { if (j.longe) return tirarDeLonge(m, j); const l = dono ? dono.elenco : m.leilao; l.splice(l.indexOf(j), 1); return j; }
export function comprar(m, idJogador) {
  const dono = m.clubes.find(c => c.elenco.some(j => j.id === idJogador)), j = (dono ? dono.elenco : m.leilao).find(j => j.id === idJogador) || deLonge(m).find(j => j.id === idJogador);
  if (!j || dono === eu(m)) return 'Jogador indisponível';
  const motivo = motivoCompra(m, j, dono); if (motivo) return motivo;
  const c = eu(m), total = custo(m, j, tipoDe(m, j, dono)), livre = !dono && !j.longe && emergencia(c, j.pos);
  chegar(m, c, soltar(m, j, dono), 3, total); pagar(c, total, `Compra de ${j.nome}`); if (!livre) entrouAcima(c);
  if (dono) reporNoTime(m, dono, j);
  repor(m);
  return null;
}
// Aviso para antes da compra: com dois craques, dois xerifes ou dois paredões, só o mais forte vale.
export const NOME_COROA = { craque: 'craque', xerife: 'xerife', paredao: 'paredão' };
export function avisoCraque(m, j) {
  const meu = ehCoroa(j.selo) && eu(m).elenco.find(x => x.selo === j.selo && !x.apagado), nome = NOME_COROA[j.selo];
  if (!meu) return null;
  const fraco = j.mundo ? meu : meu.mundo ? j : j.forca > meu.forca || (j.forca === meu.forca && j.id < meu.id) ? meu : j;
  return `Só 1 ${nome} vale por time. Com os dois, ${fraco.nome} fica sem o efeito de ${nome}.`;
}
// pago: por quanto a pessoa comprou. veio: a força no dia em que chegou. Os dois aparecem na ficha.
function chegar(m, c, j, anos, pago) { j.comprado = c.humano; j.numero = null; j.aVenda = false; j.de = null; contratar(c, j, anos); numerar(c); delete j.apagado; conferirCraques(c); esquecer(j); if (c.humano) { j.chegou = relogio(m); j.pago = pago; j.veio = j.forca; j.desde = Math.floor(j.chegou / RODADAS); } }
// Quem foi comprado antes de o jogo guardar o preço: vale o que ainda está no extrato.
function lembrarPagos(c) { for (const j of c.elenco) if (j.chegou !== undefined && j.pago === undefined) { const e = c.fin.extrato.find(e => e.v < 0 && (e.texto === `Compra de ${j.nome}` || e.texto === `Leilão de ${j.nome}`)); if (e) j.pago = -e.v; } }
// O mesmo para a força: dá para voltar atrás quando se sabe tudo o que mudou desde a chegada, nesta temporada.
// Senão a conta começa na força do início desta temporada, e a ficha diz isso (tarde).
function lembrarForcas(m, c) {
  if (!c.humano || m.rodada >= RODADAS) return; // na virada a idade também mexe na força
  const feitas = r => Math.floor(r / EVOLUCAO.rodadas), agora = feitas(m.rodada);
  for (const j of c.elenco) if (j.veio === undefined) {
    const r = j.chegou - m.ano * RODADAS, na = r >= 0 && feitas(r); j.desde = m.ano;
    if (na === agora) j.veio = j.forca; else if (na !== false && agora - na === 1) j.veio = j.forca - (j.mudou || 0);
    else { j.veio = j.forca - (j.saldo || 0); if (na !== 0) j.tarde = true; }
  }
}
// A história da força no time: { era, desde (temporada), tarde, fins (força no fim de cada temporada) }.
export const historia = j => (j.veio === undefined ? null : { era: j.veio, desde: j.desde, tarde: !!j.tarde, fins: j.fins || [] });
const esquecer = j => { for (const k of ['pago', 'veio', 'desde', 'tarde', 'fins', 'chegou', 'renovou', 'saiu', 'fica', 'aumento']) delete j[k]; };
export function motivoVenda(c, j) {
  if (c.elenco.length <= ELENCO.min) return `Com ${ELENCO.min} jogadores não dá para vender`;
  if (c.elenco.filter(x => x.pos === j.pos).length <= MINIMO[j.pos]) return 'Você ficaria abaixo do mínimo nessa posição';
  return null;
}
// Quem chegou ou renovou só sai depois de uma temporada inteira de rodadas: comprar ou renovar barato e vender em seguida seria dinheiro de graça.
const relogio = m => m.ano * RODADAS + m.rodada;
const preso = j => Math.max(j.chegou ?? -Infinity, j.renovou ?? -Infinity);
export const recemChegado = (m, j) => relogio(m) - preso(j) < RODADAS;
// Quando a venda dele libera: { ano, rodada }. A conta é a mesma de recemChegado, sempre uma temporada depois da chegada ou da renovação.
const soltaEm = t => ({ ano: Math.floor((t + RODADAS) / RODADAS), rodada: (t + RODADAS) % RODADAS + 1 });
export const vendaLibera = (m, j) => (recemChegado(m, j) ? soltaEm(preso(j)) : null);
export const vendaSeComprar = m => soltaEm(relogio(m));
export const avisoLeilao = j => (pensaEmParar(j) ? 'Ele vai parar de jogar na virada, antes do próximo leilão' : null);
export const avisoVenda = (m, j) => { const v = vendaLibera(m, j); return v && `Ele ${j.renovou >= (j.chegou ?? -Infinity) ? 'renovou' : 'chegou'} há menos de uma temporada. Pode ser vendido a partir da rodada ${v.rodada} da ${v.ano}ª temporada`; };
export const semFormacaoSem = (c, j) => !formacoesPossiveis({ elenco: c.elenco.filter(x => x !== j) }).length;
export const viraGoleiroUnico = (c, j) => j.pos === 'G' && c.elenco.filter(x => x.pos === 'G').length === 2;
// Elenco no mínimo não vende, e acima do teto não contrata: sem a troca, a pessoa ficaria presa.
// Entra alguém da mesma posição que esteja à venda no mercado, e a folha tem de cair ou caber no teto. Devolve [{ j, dono, custo }].
export function substitutos(m, sai) {
  const c = eu(m), resto = folha(c.elenco) - recebe(sai), caixa = Math.max(c.fin.caixa, 0) + preco(sai, 'venda');
  const base = cheioDeBase({ elenco: c.elenco.filter(x => x !== sai) }), l = [];
  for (const dono of [null, ...m.clubes]) if (dono !== c) for (const j of dono ? dono.elenco : [...m.leilao, ...deLonge(m)]) {
    if (j.pos !== sai.pos || (j.selo === 'base' && base) || !(salario(j) < recebe(sai) || resto + salario(j) <= limiteFolha(c))) continue;
    const v = custo(m, j, tipoDe(m, j, dono)); if (v <= caixa && !(dono && presoNoTime(m, j, dono))) l.push({ j, dono, custo: v });
  }
  const cabe = x => resto + salario(x.j) <= limiteFolha(c); // primeiro quem já resolve a folha
  return l.sort((a, b) => cabe(b) - cabe(a) || b.j.forca - a.j.forca || a.custo - b.custo);
}
export function vender(m, id, idEntra) {
  const c = eu(m), j = c.elenco.find(j => j.id === id), motivo = motivoVenda(c, j);
  if (recemChegado(m, j)) return avisoVenda(m, j);
  const entra = motivo && idEntra !== undefined && substitutos(m, j).find(x => x.j.id === idEntra);
  if (motivo && !entra) return idEntra === undefined ? motivo : 'Esse jogador não pode entrar no lugar';
  if (entra) {
    chegar(m, c, soltar(m, entra.j, entra.dono), 3, entra.custo); pagar(c, entra.custo, `Compra de ${entra.j.nome}`); if (entra.dono) reporNoTime(m, entra.dono, entra.j);
  }
  c.elenco.splice(c.elenco.indexOf(j), 1); receber(c, preco(j, 'venda'), `Venda de ${j.nome}`); esquecer(j); vendido(m, j, preco(j, 'venda'));
  conferirCraques(c); delete j.apagado;
  j.numero = null; m.leilao.push(j); arrumarTatica(c); if (entra) repor(m);
  return null;
}
export const custoRenovar = (j, anos) => redondo(valor(j) * $.renovar * anos);
export function renovar(m, id, anos) {
  const c = eu(m), j = c.elenco.find(j => j.id === id), custo = custoRenovar(j, anos);
  if (custo > c.fin.caixa) return 'Falta dinheiro em caixa';
  j.contrato += anos; pagar(c, custo, `Renovação de ${j.nome}`); j.renovou = relogio(m);
  if (m.rodada < RODADAS) combinar(j); // no fim do ano, quem acerta o salário é a virada
  return null;
}
export const custoOlheiro = m => redondo(TETO[eu(m).div] * $.olheiro);
// O olheiro não acerta na mosca: dá uma faixa em volta do limite.
export function olheiro(m, j) {
  const c = eu(m), custo = custoOlheiro(m); if (custo > c.fin.caixa) return 'Falta dinheiro em caixa';
  pagar(c, custo, `Olheiro: ${j.nome}`);
  const erro = m.sorte.inteiro(-3, 3); (m.olhados ||= {})[j.id] = [Math.max(j.forca, j.teto + erro - 4), Math.min(99, Math.max(j.forca, j.teto + erro + 4)), ...(j.selo === 'base' && j.tipo ? [j.tipo] : [])];
  return null;
}
// O relatório é de quem pagou: vale onde o jogador estiver e em qualquer time que a pessoa treinar. j.visto é das carreiras antigas.
export function relatorio(m, j) { const r = m.olhados?.[j.id] || j.visto; return r ? { de: r[0], ate: r[1], tipo: r[2] || j.tipo } : null; }
// Sala que já estava andando: o relatório ficava no jogador e todos viam. O extrato diz quem pagou. Sem registro, continua à vista, para ninguém perder o que comprou.
export function devolverRelatorios(m, vistas) {
  for (const l of [...m.clubes.map(c => c.elenco), m.leilao, m.pool || []]) for (const j of l) if (j.visto) {
    const donos = vistas.filter(v => eu(v)?.fin?.extrato.some(e => e.texto === `Olheiro: ${j.nome}`));
    for (const v of donos) (v.olhados ||= {})[j.id] ||= [...j.visto, ...(j.selo === 'base' && j.tipo ? [j.tipo] : [])];
    if (donos.length) delete j.visto;
  }
}
// Na virada, saem da lista os que pararam de jogar.
const limparRelatorios = (m, vistas) => { const vivos = new Set([...m.clubes.flatMap(c => c.elenco), ...m.leilao, ...(m.pool || []), ...deLonge(m, m.ano + 1)].map(j => String(j.id))); for (const v of vistas) for (const id in v.olhados) if (!vivos.has(id)) delete v.olhados[id]; };

/* ---------- caixa ---------- */
function lancar(c, v, texto) { c.fin.caixa += v; c.fin.extrato.unshift({ v, texto }); c.fin.extrato.length = Math.min(maxExtrato(), c.fin.extrato.length); }
// O extrato separado por data. a: temporada. r: rodada (1 a 19), 'c5' é a copa depois da 5ª rodada, 'f' é o fim do ano.
// O que se faz no escritório entra junto com o jogo que vem depois. Por isso o lançamento só ganha a data quando ela fecha.
const maxExtrato = () => 200 * VOLTAS; // cabe uma temporada inteira
const datar = (c, a, r) => { for (const e of c.fin.extrato) if (e.r === undefined) { e.a = a; e.r = r; } };
const dataDe = m => (m.copaAgora ? `c${m.rodada}` : m.rodada >= RODADAS ? 'f' : m.rodada + 1);
// Do mais novo ao mais velho, com o que mudou no caixa e em quanto ele ficou. cortado: o começo dessa data já saiu da lista.
export function extratoPorData(m, c = eu(m)) {
  const l = new Map(), agora = { a: m.ano, r: dataDe(m) }; let caixa = c.fin.caixa;
  for (const e of c.fin.extrato) { const { a, r } = e.r === undefined ? agora : e, k = `${a} ${r}`; if (!l.has(k)) l.set(k, { a, r, k, itens: [], total: 0 }); const g = l.get(k); g.itens.push(e); g.total += e.v; }
  for (const g of l.values()) { g.caixa = caixa; caixa -= g.total; }
  const g = [...l.values()].at(-1); if (g && (c.fin.extrato.length === maxExtrato() || g.r === 'antes')) g.cortado = true;
  return [...l.values()];
}
// Carreira que já estava andando: cada rodada termina nos salários (com os juros e o empréstimo logo depois), e a última é a que acabou de fechar.
function lembrarDatas(m, c) {
  const l = c.fin.extrato; if (c.fin.datas) return; c.fin.datas = 1;
  if (!c.humano) { for (const e of l) { e.a = 0; e.r = 'antes'; } return; }
  let r = null, a = m.ano, i = 0; // do mais novo para o mais velho; o que veio depois da última rodada fica sem data
  for (; i < l.length; i++) {
    if (l[i].texto === 'Salários') { if (r === null) { r = m.rodada; if (!r) { r = RODADAS; a--; } } else if (--r < 1) { r = RODADAS; a--; } for (let k = i - 1; k >= 0 && ['Multa por passar do teto', 'Juros do empréstimo', 'Empréstimo', 'Acaso da rodada'].includes(l[k].texto); k--) { l[k].a = a; l[k].r = r; } }
    if (r !== null && l[i].r === undefined) { l[i].a = a; l[i].r = r; }
  }
  for (const e of l) if ((e.r === 1 || (e.r === undefined && !m.rodada)) && /^(Prêmio (pelo|de campeão)|Leilão)|, (artilheiro d|melhor do mundo)/.test(e.texto)) { e.a = (e.a ?? m.ano) - 1; e.r = 'f'; }
  const v = l.at(-1); if (l.length >= 40 && v.r !== undefined) for (const e of l) if (e.a === v.a && e.r === v.r) { e.a = 0; e.r = 'antes'; }
}
const pagar = (c, v, t) => lancar(c, -v, t);
const receber = (c, v, t) => lancar(c, v, t);
export const limite = c => TETO[c.div] * $.limite;
export function emprestar(c, v) { v = Math.min(v, limite(c) - c.fin.divida); if (v <= 0) return 'Você já está no limite do empréstimo'; c.fin.divida += v; receber(c, v, 'Empréstimo'); return null; }
export function quitar(c, v) { v = Math.min(v, c.fin.divida, c.fin.caixa); if (v <= 0) return 'Falta dinheiro em caixa'; c.fin.divida -= v; pagar(c, v, 'Pagamento do empréstimo'); return null; }
// A primeira ampliação sai barata, e cada uma seguinte custa mais. Carreira antiga: conta o que já passou do tamanho da divisão.
const obras = c => c.fin.obras ?? Math.max(0, Math.round((c.fin.lugares - $.lugares[c.div]) / $.obra.lugares));
// Ao subir, o estádio chega de graça ao padrão da nova divisão, e o que a pessoa ampliou é somado. Cair não tira lugares, e subir de novo não soma duas vezes.
function crescerEstadio(c) {
  if (!c.fin) return 0;
  const f = c.fin, antes = f.lugares; f.obras = obras(c); f.lugares = Math.max(antes, Math.min($.obra.max, $.lugares[c.div] + f.obras * $.obra.lugares));
  return f.lugares - antes;
}
const precoObra = (c, feitas) => redondo($.obra.primeira[c.div] * escala(c.div) ** $.obra.peso * (1 + $.obra.sobe * feitas));
export const custoObra = c => precoObra(c, obras(c));
// Cada melhoria tem a própria espera: depois de comprar, a mesma só daqui a 2 rodadas do campeonato.
export const esperaMelhoria = (c, k) => c.fin.espera?.[k] || 0;
const cedo = (c, k) => { const n = esperaMelhoria(c, k); return n ? `Você melhorou há pouco: ${n > 1 ? `faltam ${n} rodadas` : 'falta 1 rodada'} para a próxima` : null; };
const esperar = (c, k) => { (c.fin.espera ||= {})[k] = $.obra.espera; };
export function ampliar(c) {
  if (cedo(c, 'estadio')) return cedo(c, 'estadio');
  if (c.fin.lugares >= $.obra.max) return 'O estádio já está no tamanho máximo';
  if (custoObra(c) > c.fin.caixa) return 'Falta dinheiro em caixa';
  const feitas = obras(c); pagar(c, custoObra(c), 'Ampliação do estádio'); c.fin.obras = feitas + 1; c.fin.lugares += $.obra.lugares; esperar(c, 'estadio'); return null;
}
// As melhorias valem na hora. Quem salvou o jogo com uma obra pela metade, da versão antiga, recebe o que pagou.
function entregarObras(c) {
  const f = c.fin;
  if (f.obra) f.lugares += f.obraDe || 2500;
  for (const k in f.fazendo) f[k] = nivelDe(c, k) + 1;
  delete f.obra; delete f.obraDe; delete f.fazendo;
}
// Departamento médico e academia de jovens: o preço segue o do estádio, pela quantidade de níveis que o clube já tem.
export const MELHORIAS = { medico: 'Departamento médico', academia: 'Academia de jovens', treino: 'Centro de treinamento', museu: 'Museu do clube' };
export const nivelDe = (c, k) => (k === 'museu' ? c.museu : c.fin[k]) || 0; // o museu fica no clube, à vista de todos na sala
export const custoMelhoria = (c, k) => ($.rico[k] ? $.rico[k][nivelDe(c, k)] ?? Infinity : precoObra(c, nivelDe(c, k)));
export function melhorar(c, k) {
  if (!Object.hasOwn(MELHORIAS, k)) return 'Melhoria desconhecida';
  if (nivelDe(c, k) >= $.niveis) return 'Já está no nível máximo';
  if (cedo(c, k)) return cedo(c, k);
  const v = custoMelhoria(c, k); if (v > c.fin.caixa) return 'Falta dinheiro em caixa';
  pagar(c, v, `Melhoria: ${MELHORIAS[k].toLowerCase()}`); (k === 'museu' ? c : c.fin)[k] = nivelDe(c, k) + 1; esperar(c, k); return null;
}
export const ingresso = d => Math.max(5, Math.round($.ingresso[d] * escala(d) / 5) * 5) / VOLTAS;
// O estádio dos robôs tem o tamanho comum da divisão.
const publicoRobo = (m, c) => publico(m, c, $.lugares[c.div]);
// Quanto dos lugares que sobram da torcida fixa a posição enche. Sem sorteio.
const naPosicao = pos => $.torcida.lider - ($.torcida.lider - $.torcida.lanterna) * (pos - 1) / 19;
export const parteDaPosicao = (m, c) => naPosicao(c.t.j < $.torcida.desde ? 10.5 : classificar(divisao(m, c.div)).indexOf(c) + 1);
const torcida = (div, lugares, parte) => { const fixa = Math.min($.torcida.fixa[div], lugares); return Math.min($.publico[div], Math.round(fixa + (lugares - fixa) * parte)); };
export const publico = (m, c, lugares = c.fin.lugares) => torcida(c.div, lugares, parteDaPosicao(m, c));
/* ---------- patrocínio ---------- */
// Três empresas do porte da divisão. O sorteio sai do ano e do clube: todos veem as mesmas, sem gastar a sorte da carreira.
// Temporadas seguidas que a pessoa terminou neste clube. No jogo sozinho, a mesma lista guarda também o resumo do mundo, que não tem clube.
export const anosNoClube = (m, c = eu(m)) => { const l = (m.historico || []).filter(x => x.clube), i = l.findLastIndex(x => x.clube !== c.nome); return l.length - 1 - i; };
export const crescePatrocinio = (m, c = eu(m)) => Math.min($.patrocinioCresce.max, anosNoClube(m, c) * $.patrocinioCresce.ano);
export function propostas(m, c = eu(m)) {
  const S = criarSorte(m.ano * 7919 + c.id * 104729), nomes = S.embaralhar([...(m.empresas || EMPRESAS)[c.div - 1]]), vezes = 1 + crescePatrocinio(m, c);
  return Object.entries($.patrocinio).map(([tipo, l], i) => ({ tipo, nome: nomes[i], partes: l.map(v => porRodada(v * TETO[c.div] * vezes)) }));
}
// Quanto cai na rodada r (a 1ª é a 0). fixo, vitoria e bolada: contratos assinados antes de 30/12/2026, valem até o fim da temporada deles.
const parcela = (p, r) => (p.partes ? p.partes[r < $.patrocinioMuda ? 0 : 1] : p.fixo);
export const totalPatrocinio = p => p.partes[0] * $.patrocinioMuda + p.partes[1] * (RODADAS - $.patrocinioMuda);
// O contrato é do clube e vale por uma temporada. Os valores ficam guardados nele.
export const patrocinio = (m, c = eu(m)) => (c.fin.patrocinio?.ano === m.ano ? c.fin.patrocinio : null);
export const escolhePatrocinio = m => m.rodada === 0 && !!m.jogos;
export function patrocinar(m, tipo) {
  const c = eu(m), p = propostas(m, c).find(p => p.tipo === tipo); if (!p) return 'Proposta errada';
  if (!escolhePatrocinio(m)) return 'O patrocínio só é escolhido antes da primeira rodada';
  if (patrocinio(m, c)) return 'O patrocínio já foi assinado e vale até o fim da temporada';
  c.fin.patrocinio = { ano: m.ano, ...p }; return null;
}
// Média por rodada: metade dos jogos é em casa.
export function previsao(m) {
  const c = eu(m), gente = publico(m, c);
  const p = patrocinio(m, c) || propostas(m, c)[0], vence = c.t.j ? c.t.v / c.t.j : 0.35;
  return { entra: porRodada(TETO[c.div] * $.tv[c.div] + parcela(p, Math.min(m.rodada, RODADAS - 1)) + (p.vitoria || 0) * vence + (gente + torcida(c.div, $.lugares[c.div], naPosicao(10.5)) * $.visitante) * ingresso(c.div) / 2), sai: folha(c.elenco) + multaAgora(c) + Math.round(c.fin.divida * $.juros) };
}
// Depois de cada data. Devolve o que entrou e saiu, para mostrar na tela.
// Público em casa: { ano, jogos, soma, lugares (soma dos que havia para vender), antes (o mesmo, do ano passado) }.
function contarPublico(m, c, n, lugares = c.fin.lugares) {
  const p = c.fin.publico; if (p?.ano !== m.ano) { if (p) delete p.antes; c.fin.publico = { ano: m.ano, jogos: 0, soma: 0, lugares: 0, antes: p?.ano === m.ano - 1 ? p : undefined }; }
  const x = c.fin.publico; x.jogos++; x.soma += n; x.lugares += lugares;
}
// Carreira que já estava andando: os jogos em casa deste ano ainda estão no extrato.
function lembrarPublico(m, c) {
  if (c.fin.publico || !m.jogos) return;
  const casa = m.jogos[c.div - 1]?.slice(0, m.rodada).filter(r => r.some(g => g[0] === c.id)).length || 0;
  for (const e of c.fin.extrato.filter(e => e.texto.startsWith('Bilheteria: ')).slice(0, casa)) contarPublico(m, c, +e.texto.replace(/\D/g, ''));
}
// Média do ano. Sem jogo em casa ainda, vale a do ano passado. rende: quanto a próxima ampliação traria por jogo em casa.
export function publicoDoAno(m) {
  const c = eu(m), p = c.fin.publico, x = p && (p.ano === m.ano ? p : p.ano === m.ano - 1 ? p : null); if (!x) return null;
  const cheio = Math.min(1, x.soma / x.lugares), media = Math.round(x.soma / x.jogos);
  // A ampliação só traz gente até o máximo da divisão, e traz mais para quem está em cima na tabela.
  const mais = publico(m, c, c.fin.lugares + $.obra.lugares) - publico(m, c);
  return { passado: x.ano !== m.ano, jogos: x.jogos, media, cheio, mais, noMaximo: publico(m, c) >= $.publico[c.div], rende: mais > 0 ? redondo(mais * ingresso(c.div)) : 0 };
}
export function fecharCaixa(m, data, jogo) {
  const c = eu(m), l = [], total = () => l.reduce((s, i) => s + i.v, 0);
  let coberto = 0;
  const por = (v, t) => { if (v) { lancar(c, v, t); l.push({ v, texto: t }); } };
  // Bilheteria: a mesma conta no campeonato e na copa. O visitante leva a parte dele, sem tirar do mandante.
  const portoes = copa => {
    if (jogo && jogo.a === c.id) { const n = publico(m, c); por(porRodada(n * ingresso(c.div)), `${copa ? 'Bilheteria da copa' : 'Bilheteria'}: ${n.toLocaleString('pt-BR')} pessoas`); contarPublico(m, c, n); }
    if (jogo && jogo.b === c.id) { const a = clubeDe(m, jogo.a); por(porRodada(publicoRobo(m, a) * ingresso(a.div) * (copa ? $.visitanteCopa : $.visitante)), copa ? 'Cota de visitante na copa' : 'Cota de visitante'); }
  };
  if (data.copa) {
    if (jogo) {
      portoes(true);
      const P = $.copa[jogo.copa], k = escala(jogo.copa ? 4 : 2);
      if (jogo.passou === c.id) { por(redondo(P.fase * k), 'Prêmio da copa'); if (m.copas[jogo.copa].vivos.length === 1) { por(redondo(P.titulo * k), 'Título da copa'); m.titulos.push({ ano: m.ano, clube: c.nome, nome: jogo.copa ? 'Copa das Divisões 3 e 4' : 'Copa das Divisões 1 e 2' }); } }
    }
    datar(c, m.ano, `c${m.rodada}`); return { itens: l, total: total(), coberto };
  }
  por(porRodada(TETO[c.div] * $.tv[c.div]), 'Cota de TV');
  // Quem não escolheu, ou assumiu o clube com a temporada andando, fica com a proposta segura.
  const P = patrocinio(m, c) || (c.fin.patrocinio = { ano: m.ano, ...propostas(m, c)[0] });
  por(parcela(P, data.rodada), 'Patrocínio');
  if (P.vitoria && jogo?.p) { const [x, y] = jogo.p.lados.map(l => l.gols); if (jogo.a === c.id ? x > y : y > x) por(P.vitoria, 'Patrocínio: bônus por vitória'); }
  portoes(false);
  por(-folha(c.elenco), 'Salários');
  if (pagaMulta(c)) por(-multaDe(c, folha(c.elenco)), 'Multa por passar do teto'); else delete c.fin.multa;
  if (c.fin.divida) por(-Math.round(c.fin.divida * $.juros), 'Juros do empréstimo');
  // Caixa negativo usa o empréstimo sozinho, até o limite.
  if (c.fin.caixa < 0 && c.fin.divida < limite(c)) { const v = Math.min(-c.fin.caixa, limite(c) - c.fin.divida); emprestar(c, v); coberto = v; }
  datar(c, m.ano, data.rodada + 1);
  for (const k in c.fin.espera) if (!--c.fin.espera[k]) delete c.fin.espera[k];
  c.fin.vermelho = !garantido(m) && c.fin.caixa < 0 && c.fin.divida >= limite(c) ? c.fin.vermelho + 1 : 0;
  if (c.fin.vermelho === $.vermelho - 3) m.avisos.push('A diretoria avisou: mais 3 rodadas no vermelho e você está fora.');
  return { itens: l, total: total(), coberto };
}

/* ---------- convites e demissão ---------- */
const ofertas = (m, div, ruins) => {
  const l = classificar(divisao(m, div)).filter(c => !c.humano);
  return m.sorte.embaralhar(ruins(l)).slice(0, 3).map(c => c.id);
};
// Convite: um time da divisão de cima com elenco mais forte que o da pessoa, fora os 4 primeiros. Ninguém troca para ficar igual ou pior.
const convite = (m, c, div, lugar) => {
  const forca = nivel(c) + K.melhor, l = divisao(m, div).filter(x => !x.humano && lugar(x) > K.otimo && nivel(x) >= forca);
  return l.length ? { tipo: 'convite', ofertas: [m.sorte.um(l).id] } : null;
};
export const garantido = m => m.garantido === m.ano;
const naZona = (c, pos) => pos >= K.pessimo && pos - c.esperado >= K.distancia;
// Quem corre risco de verdade fica sempre no vermelho, e quem está garantido na temporada nunca, a não ser que o clube possa fechar as portas.
export function moral(m) {
  const c = eu(m), M = MORAL, j = c.t.j, pos = classificar(divisao(m, c.div)).indexOf(c) + 1, peso = Math.min(1, j / M.jogos), aviso = m.avisado === m.ano;
  let v = M.meio;
  if (j) v += peso * ((c.esperado - pos) * M.posicao + (pos <= K.otimo ? M.topo : 0)) + [...(c.t.ult || '')].reduce((s, x) => s + (x === 'V' ? 1 : x === 'D' ? -1 : 0), 0) * M.recente;
  v -= c.fin.vermelho * M.vermelho;
  const fecha = c.div === 4 && pos >= K.pessimo && m.rodada >= K.demite, risco = fecha || c.fin.vermelho >= $.vermelho - 3 || (!garantido(m) && naZona(c, pos) && (aviso || j >= M.zona));
  if (risco) v = Math.min(v, M.mal - 10); else if (garantido(m)) v = Math.max(v, M.mal); else if (aviso) v = Math.min(v, M.bem - 1);
  v = Math.round(Math.max(5, Math.min(100, v)));
  return { v, nivel: v >= M.bem ? 'bem' : v >= M.mal ? 'neutro' : 'mal' };
}
/* ---------- procurar novos ares ---------- */
// Uma vez por temporada, a pessoa pede ofertas de times parecidos. Não serve para fugir de demissão nem para largar dívida.
export function motivoAres(m) {
  const c = eu(m), pos = classificar(divisao(m, c.div)).indexOf(c) + 1;
  if (m.ares === m.ano) return 'Você já procurou nesta temporada';
  if (garantido(m)) return 'Você assumiu este time nesta temporada';
  if (c.fin.divida > 0 || c.fin.caixa < 0) return 'Antes de sair, pague a dívida do clube';
  if (m.avisado === m.ano || (c.t.j && naZona(c, pos)) || moral(m).nivel === 'mal') return 'Com o cargo em risco, nenhum clube procura você';
  return null;
}
// Um da mesma divisão, um dos primeiros da de baixo e um dos últimos da de cima, quando existir. Antes da 1ª rodada, vale a posição esperada.
export function procurarAres(m) {
  const motivo = motivoAres(m); if (motivo) return motivo;
  const c = eu(m), forca = nivel(c), lugar = d => { const l = classificar(divisao(m, d)); return x => (c.t.j ? l.indexOf(x) + 1 : x.esperado); }, meu = lugar(c.div)(c);
  const um = (d, serve) => { if (d < 1 || d > 4) return []; const pos = lugar(d), l = divisao(m, d).filter(x => !x.humano && x.id !== m.antigo && Math.abs(nivel(x) - forca) <= ARES.forca && serve(pos(x))); return l.length ? [m.sorte.um(l).id] : []; };
  const l = [...um(c.div, p => Math.abs(p - meu) <= ARES.perto), ...um(c.div + 1, p => p <= ARES.topo), ...(anosNoClube(m) >= ARES.casa && m.rodada >= ARES.desde ? um(c.div - 1, p => p > 20 - ARES.fundo) : [])];
  if (!l.length) return 'Nenhum time parecido com o seu agora. Tente depois de outra rodada';
  m.ares = m.ano; m.proposta = { tipo: 'ares', ofertas: l }; m.passo = 'proposta'; return null;
}
export function avaliar(m) {
  const c = eu(m), S = m.sorte;
  if (garantido(m)) return null; // nem demissão, nem outro convite
  if (c.fin.vermelho >= $.vermelho) return { tipo: 'demitido', motivo: `Foram ${$.vermelho} rodadas seguidas no vermelho.`, ofertas: ofertas(m, Math.min(4, c.div + 1), l => l.slice(10)) };
  if (m.rodada < K.desde || m.rodada % (4 * VOLTAS) || m.rodada >= RODADAS) return null;
  const pos = classificar(divisao(m, c.div)).indexOf(c) + 1;
  // Ninguém cai sem aviso: a diretoria avisa nas rodadas 8 e 16, e na 12 só demite quem já foi avisado.
  if (naZona(c, pos)) {
    if (m.rodada === K.demite && m.avisado === m.ano) return { tipo: 'demitido', motivo: `O time está em ${pos}º mesmo depois do aviso, e a diretoria esperava algo perto do ${c.esperado}º lugar.`, ofertas: ofertas(m, Math.min(4, c.div + 1), l => l.slice(10)) };
    m.avisado = m.ano;
    m.avisos.push(`Aviso da diretoria: o time está em ${pos}º, e ela esperava algo perto do ${c.esperado}º lugar. ${m.rodada < K.demite ? `Se não melhorar até a rodada ${K.demite}, você está fora.` : 'Se terminar a temporada assim, você está fora.'}`);
    return null;
  }
  if (c.div > 1 && m.convidado !== m.ano && pos <= K.otimo && c.esperado - pos >= K.distancia && S.chance(K.chanceConvite)) {
    const tabela = classificar(divisao(m, c.div - 1)), P = convite(m, c, c.div - 1, x => tabela.indexOf(x) + 1);
    if (P) m.convidado = m.ano; // sem time melhor, o convite do ano não se gasta
    return P;
  }
  return null;
}

/* ---------- acaso ---------- */
// A posição muda só a chance de pagar ou receber, decidido com o Filipe: quem está em cima paga mais vezes, quem está embaixo recebe mais.
// Os valores são os mesmos para todos. alto: só faz sentido para quem está na metade de cima.
const PAGA = [
  ['gramado', 'A chuva acabou com o gramado, e o conserto ficou por sua conta.'],
  ['bicho', 'O time está em boa fase, e o elenco cobrou o bicho prometido.', 'alto'],
  ['onibus', 'O ônibus do time quebrou na estrada, e foi preciso alugar outro.'],
  ['sinalizador', 'A torcida acendeu sinalizadores na arquibancada, e o clube levou multa.'],
  ['vestiario', 'Um cano estourou e alagou o vestiário.'],
  ['festa', 'A torcida pediu uma festa pela boa campanha, e a conta veio para o clube.', 'alto'],
  ['refletor', 'Um refletor do estádio queimou no meio do treino da noite.'],
];
const RECEBE = [
  ['mercadinho', 'Um mercadinho do bairro quer a marca na camisa por uma rodada.', 'Aceitar'],
  ['vaquinha', 'A torcida fez uma vaquinha para ajudar o clube.', 'Agradecer'],
  ['rifa', 'A rifa de uma camisa autografada vendeu todos os números.', 'Ótimo'],
  ['amistoso', 'Uma cidade do interior pagou por um amistoso com o seu time.', 'Aceitar'],
  ['camisa', 'A camisa antiga do clube voltou à moda e esgotou na loja.', 'Ótimo'],
  ['show', 'Uma banda alugou o estádio para um show no dia de folga.', 'Aceitar'],
  ['idolo', 'Um ex-jogador do clube fez uma doação para ajudar.', 'Agradecer'],
];
export function acaso(m) {
  const S = m.sorte, c = eu(m), T = TETO[c.div] * VOLTAS, A = $.acaso;
  const dia = m.ano * RODADAS + m.rodada, h = m.acasos?.ano === m.ano ? m.acasos : { ano: m.ano, l: [], dia: m.acasos?.dia, conta: m.acasos?.conta };
  if (dia - (h.dia ?? -99) <= A.descanso || !S.chance(A.chance)) return null;
  m.acasos = h;
  const inedito = l => { const n = l.filter(x => !m.acasos.l.includes(x[0])), x = S.um(n.length ? n : l); m.acasos.l.push(x[0]); h.dia = dia; return x; };
  const pos = classificar(divisao(m, c.div)).indexOf(c) + 1, v = Math.max(1000, redondo(T * S.entre(...A.valor)));
  const paga = c.t.j < A.desde ? 0.5 : pos <= A.cima ? A.cimaPaga : pos > 20 - A.baixo ? 1 - A.baixoRecebe : 0.5;
  if (S.chance(A.dinheiro)) {
    if (S.chance(paga)) {
      // Conta barrada não vira dinheiro: não acontece nada no lugar.
      if ((h.contas || 0) >= A.contas || dia - (h.conta ?? -99) <= A.entreContas) return null;
      h.contas = (h.contas || 0) + 1; h.conta = dia;
      return { texto: inedito(PAGA.filter(x => !x[2] || pos <= 10))[1], opcoes: [{ nome: 'Pagar', caixa: -v }] };
    }
    const x = inedito(RECEBE); return { texto: x[1], opcoes: [{ nome: x[2], caixa: v }] };
  }
  // Do elenco: a chance é igual para todos. Só ganha força quem ainda pode subir. Na sala, quem não responde fica com a última opção.
  const são = c.elenco.filter(j => !j.lesao && !j.suspenso), j = S.um(são.length ? são : c.elenco), sobem = são.filter(j => j.idade < EVOLUCAO.naoSobe && j.forca < j.teto), k = sobem.length && S.um(sobem);
  return inedito([
    ['gripe', { texto: `${j.nome} pegou uma gripe forte.`, opcoes: [{ nome: 'Melhoras', fora: j.id }] }],
    ['atraso', { texto: `${j.nome} chegou atrasado ao treino.`, opcoes: [{ nome: 'Multar', caixa: T * 0.1, forca: [j.id, -1] }, { nome: 'Perdoar' }] }],
    ['documentario', { texto: `Um canal quer gravar um documentário no vestiário. ${j.nome} não gosta de câmeras e vai perder o foco.`, opcoes: [{ nome: 'Aceitar', caixa: T * 0.35, forca: [j.id, -1] }, { nome: 'Recusar' }] }],
    ...(k ? [['treino', { texto: `${k.nome} pediu um treino extra com um preparador famoso.`, opcoes: [{ nome: 'Pagar o treino', caixa: -T * 0.25, forca: [k.id, 1] }, { nome: 'Agora não' }] }],
      ['churrasco', { texto: `O elenco quer um churrasco para unir o grupo, e ${k.nome} é o mais animado.`, opcoes: [{ nome: 'Pagar o churrasco', caixa: -T * 0.25, forca: [k.id, 1] }, { nome: 'Agora não' }] }]] : []),
  ])[1];
}
export function resolverAcaso(m, ev, i) {
  const c = eu(m), o = ev.opcoes[i];
  if (o.caixa) { lancar(c, Math.round(o.caixa), 'Acaso da rodada'); const u = c.fin.extrato.find(e => e.r !== undefined); if (u) Object.assign(c.fin.extrato[0], { a: u.a, r: u.r }); }
  if (o.fora) c.elenco.find(j => j.id === o.fora).lesao = 1;
  if (o.forca) { const j = c.elenco.find(j => j.id === o.forca[0]); j.forca = lim(j.forca + o.forca[1], 1, j.teto); conferirCraques(c); }
  arrumarTatica(c);
}

/* ---------- proposta por um jogador da pessoa ---------- */
// Um clube robô, da mesma divisão ou da de cima, que ganharia força com ele e pode pagar o salário. O jogador vai mesmo para lá, e o clube libera o mais fraco da posição.
const maisFraco = (c, pos) => c.elenco.filter(j => j.pos === pos).sort((a, b) => a.forca - b.forca)[0];
const podeLevar = (c, j) => { const sai = maisFraco(c, j.pos); return !!sai && j.forca >= sai.forca + 3 && folha(c.elenco) - salario(sai) + salario(j) <= gasta(c); };
export function proposta(m) {
  const S = m.sorte, c = eu(m), O = OFERTA;
  if (m.ofertou?.ano === m.ano && m.ofertou.n >= O.porAno) return null;
  if (m.rodada < O.desde || m.rodada > O.ate || !S.chance(O.chance)) return null;
  // Chama atenção quem está acima dos titulares da mesma posição na divisão. Assim goleiro e zagueiro contam igual a quem faz gol.
  const pontos = j => j.forca + ((media(j) ?? 6) - 6) * O.nota + (j.gols || 0) * O.gol + passesDe(j) * O.passe + (j.limpos || 0) * O.limpo, regua = {};
  for (const p of POS) { const l = divisao(m, c.div).flatMap(x => x.elenco.filter(j => j.pos === p)).sort((a, b) => b.forca - a.forca).slice(0, 20 * TITULAR[p]).map(pontos), meio = l.reduce((a, b) => a + b, 0) / l.length; regua[p] = [meio, Math.sqrt(l.reduce((a, b) => a + (b - meio) ** 2, 0) / l.length) || 1]; }
  const destaque = j => (pontos(j) - regua[j.pos][0]) / regua[j.pos][1];
  const melhores = c.elenco.filter(j => c.tatica.titulares.includes(j.id)).sort((a, b) => destaque(b) - destaque(a)).slice(0, O.melhores)
    .filter(j => j.selo !== 'base' && j.idade <= O.idade && j.contrato > 1 && !j.lesao && !pensaEmParar(j) && !recemChegado(m, j) && !motivoVenda(c, j));
  for (const j of S.embaralhar(melhores)) {
    const clubes = m.clubes.filter(x => !x.humano && x.div <= c.div && x.div >= c.div - 1 && podeLevar(x, j)); if (!clubes.length) continue;
    m.ofertou = { ano: m.ano, n: (m.ofertou?.ano === m.ano ? m.ofertou.n : 0) + 1 };
    return { id: j.id, clube: S.um(clubes).id, v: Math.max(preco(j, 'venda') + 1000, redondo(preco(j, 'venda') * S.entre(...O.paga))) };
  }
  return null;
}
export const pedido = P => Math.round(P.v * (1 + OFERTA.pede.mais) / 1000) * 1000;
// r: 'aceitar', 'recusar' ou 'pedir'. Devolve a proposta encerrada, e diz conta como foi.
export function responderProposta(m, P, r) {
  const c = eu(m), j = c.elenco.find(j => j.id === P.id), k = clubeDe(m, P.clube), fim = diz => ({ ...P, fim: true, diz });
  if (!j || !k || k.humano || motivoVenda(c, j)) return fim('O clube desistiu do negócio.');
  if (r === 'recusar') return fim(`${j.nome} fica no seu time.`);
  if (r === 'pedir') {
    if (!m.sorte.chance(OFERTA.pede.chance)) return fim(`O clube não aceitou. ${j.nome} fica no seu time.`);
    P = { ...P, v: pedido(P) };
  }
  c.elenco.splice(c.elenco.indexOf(j), 1); receber(c, P.v, `Venda de ${j.nome}`); esquecer(j); vendido(m, j, P.v); conferirCraques(c); delete j.apagado;
  j.numero = null; j.aVenda = false;
  const sai = maisFraco(k, j.pos); k.elenco.splice(k.elenco.indexOf(sai), 1); sai.numero = null; sai.de = null; m.leilao.push(sai);
  contratar(k, j, m.sorte.inteiro(2, 4)); numerar(k); conferirCraques(k); arrumarTatica(c);
  return fim(r === 'pedir' ? `O clube aceitou: ${j.nome} saiu por mais.` : `Negócio fechado: ${j.nome} deixou o seu time.`);
}

/* ---------- leilão ---------- */
// Meio da temporada: sem clube, alguns de times de robô e quem você pôs à venda.
// Quem o leilão do meio leva de um time acima do teto: o maior salário. Com o elenco no mínimo, entra o sem clube mais barato da posição.
// Quem escolheu pagar a multa: vale enquanto a folha estiver acima do teto e o clube na mesma divisão. Quem passou do teto sem contratar, na virada ou na queda, não paga e se ajusta até o leilão do meio.
export const pagaMulta = c => c.fin.multa === c.div && folha(c.elenco) > limiteFolha(c);
export const multaAgora = c => (pagaMulta(c) ? multaDe(c, folha(c.elenco)) : 0);
export const multaCom = (c, j) => multaDe(c, folha(c.elenco) + salario(j)); // a multa por rodada se ele chegar
export function aceitarMulta(m) {
  const c = eu(m), f = folha(c.elenco), v = multaDe(c, f);
  if (!v) return 'A folha está dentro do teto';
  if (f > folhaMaxima(c)) return `A folha passa do teto em mais de ${Math.round(MULTA.ate * 100)}%`;
  if (c.fin.caixa < v * rodadasDeMulta(m)) return `Precisa ter em caixa ${rodadasDeMulta(m)} rodadas de multa`;
  c.fin.multa = c.div; return null;
}
const entrouAcima = c => { if (c.humano && c.fin && folha(c.elenco) > limiteFolha(c)) c.fin.multa = c.div; };
export function saiPeloTeto(m) {
  const c = eu(m); if (folha(c.elenco) <= (pagaMulta(c) ? folhaMaxima(c) : limiteFolha(c))) return null;
  const caros = [...c.elenco].sort((a, b) => recebe(b) - recebe(a)), j = caros.find(j => !motivoVenda(c, j)); if (j) return { j };
  for (const j of caros) {
    const entra = m.leilao.filter(x => x.pos === j.pos && x.selo !== 'base' && !foiVendido(m, x) && salario(x) < recebe(j)).sort((a, b) => salario(a) - salario(b))[0];
    if (entra) return { j, entra };
  }
  return null;
}
export function poolMeio(m, vistas = [m]) {
  const S = m.sorte, pool = [];
  const tirar = (l, j, de) => { l.splice(l.indexOf(j), 1); j.de = de; pool.push(j); };
  for (const v of vistas) {
    const c = eu(v);
    // Quem passou do teto tem até aqui para se ajustar. Agora, o maior salário vai a leilão.
    for (let x; (x = saiPeloTeto(v)); ) {
      const { j, entra } = x; v.avisos.push(`A folha passou do teto: ${j.nome} vai a leilão${entra ? `, e ${entra.nome} entra no lugar` : ''}.`);
      if (entra) { const total = custo(v, entra, 'livre'); m.leilao.splice(m.leilao.indexOf(entra), 1); chegar(m, c, entra, 3, total); pagar(c, total, `Compra de ${entra.nome}`); }
      tirar(c.elenco, j, c.id);
    }
    for (const j of c.elenco.filter(j => j.aVenda && !recemChegado(m, j))) if (!motivoVenda(c, j)) tirar(c.elenco, j, c.id);
  }
  for (const r of S.embaralhar(m.clubes.filter(c => !c.humano)).slice(0, 26)) {
    const l = r.elenco.filter(j => !motivoVenda(r, j)); if (l.length) tirar(r.elenco, S.um(l), r.id);
  }
  for (const j of [...m.leilao].sort((a, b) => b.forca - a.forca).slice(0, 10)) tirar(m.leilao, j, null);
  for (const v of vistas) arrumarTatica(eu(v));
  return pool;
}
// Alguns dos garotos que acabaram de nascer ganham nome de craque. O mesmo craque só volta, em qualquer formato, depois que o outro para de jogar.
// O sorteio é à parte, para não mudar o resto da virada.
function batizar(m, novos, pool, vistas) {
  const S = criarSorte(m.sorte.estado() ^ 0x5bd1e995), craques = new Set([...m.clubes.flatMap(c => c.elenco), ...m.leilao, ...pool].map(j => j.astro)), l = [...novos], vieram = [];
  for (let n = S.inteiro(...ASTRO.nascem); n > 0 && l.length; n--) {
    const j = S.peso(l, x => ASTRO.peso[x.tipo]); l.splice(l.indexOf(j), 1);
    const livres = ASTROS[j.pos].filter(a => !craques.has(a.craque)); if (!livres.length) continue;
    const a = S.um(livres); craques.add(a.craque); Object.assign(j, nomeDeCraque(S, a), { astro: a.craque, forca: j.forca + ASTRO.forca, teto: Math.min(98, j.teto + ASTRO.forca) }); vieram.push(j.nome);
  }
  if (vieram.length) for (const v of vistas) v.avisos.push(`${vieram.length > 1 ? 'Surgiram' : 'Surgiu'} na base, com nome de craque: ${vieram.join(', ').replace(/, ([^,]*)$/, ' e $1')}. ${vieram.length > 1 ? 'Estão' : 'Está'} no leilão.`);
}
export function poolFim(m, vistas = [m]) {
  const ids = m.ids, pool = virarAno(m); batizar(m, pool.filter(j => j.id > ids && j.selo === 'base'), pool, vistas); limparRelatorios({ ...m, clubes: m.clubes, leilao: m.leilao, pool }, vistas);
  for (const v of vistas) {
    const c = eu(v);
    for (const j of c.elenco.filter(j => j.aVenda && !recemChegado(m, j))) if (!motivoVenda(c, j)) { c.elenco.splice(c.elenco.indexOf(j), 1); j.de = c.id; j.vendido = true; pool.push(j); }
    if (c.pararam.length) v.avisos.push(`Pendurou a chuteira: ${c.pararam.splice(0).join(', ')}.`);
    arrumarTatica(c);
  }
  return pool;
}
export function abrirLote(m, j) {
  const S = m.sorte, v = valor(j);
  const pode = c => !c.humano && c.id !== j.de && c.elenco.length < 18 && c.elenco.filter(x => x.pos === j.pos).length <= DIST[j.pos] && folha(c.elenco) + salario(j) <= bolso(c) && !(j.selo === 'base' && cheioDeBase(c)) && j.forca >= (c.elenco.length < 11 ? c.inicio : nivel(c)) - 8;
  const robos = S.embaralhar(m.clubes.filter(pode)).slice(0, $.disputa.robos).map(c => ({ id: c.id, max: v * S.entre(...$.disputa.vai) }));
  return { j, atual: 0, minimo: pisoLance(m, j), dono: null, robos };
}
export const proximoLance = l => (l.dono ? redondo(l.atual * (1 + $.disputa.sobe) + 1000) : l.minimo);
// Um robô dá lance, se algum ainda quiser. Devolve o id dele, ou null.
export function lanceRobo(m, l) {
  const p = proximoLance(l), r = l.robos.filter(r => r.id !== l.dono && r.max >= p);
  if (!r.length) return null;
  l.dono = m.sorte.um(r).id; l.atual = p; return l.dono;
}
export function meuLance(m, l) {
  const p = proximoLance(l), motivo = l.j.de === m.humano ? 'Esse jogador é seu' : l.dono === m.humano ? 'O lance já é seu' : impedimento(m, l.j, custoLance(m, l.j, p));
  if (motivo) return motivo;
  l.dono = m.humano; l.atual = p; return null;
}
export function baterMartelo(m, l) {
  // Quem saiu com o contrato acabado não rende nada ao time antigo.
  const { j } = l, de = j.de && clubeDe(m, j.de), paga = de?.humano && j.contrato > 0;
  if (!l.dono) return devolver(m, j, de);
  const dono = clubeDe(m, l.dono);
  if (paga) receber(de, redondo(l.atual * parteDoTime(j)), `Leilão de ${j.nome}${j.contrato === 1 ? ', último ano de contrato' : ''}`);
  const total = dono.humano ? custoLance(m, j, l.atual, dono) : 0;
  chegar(m, dono, j, dono.humano ? 3 : m.sorte.inteiro(2, 4), total);
  if (paga && !dono.humano) vendido(m, j, l.atual);
  if (dono.humano) { pagar(dono, total, `Leilão de ${j.nome}`); entrouAcima(dono); }
}
function repor(m) { for (const pos of POS) while (m.leilao.filter(j => j.pos === pos).length < 5) m.leilao.push(novoJogador(m, pos, m.sorte.entre(14, 40), m.sorte.inteiro(19, 31))); }
function devolver(m, j, de) { j.aVenda = false; if (de && j.contrato > 0 && (de.humano || (de.elenco.length < ELENCO.max && !(j.selo === 'base' && cheioDeBase(de))))) { j.de = null; de.elenco.push(j); } else m.leilao.push(j); }
// O que você não acompanhou é resolvido entre os robôs.
export function fecharLeilao(m, resto, fim) {
  // Jogador seu que ninguém arrematou ao vivo ainda pode achar comprador.
  for (const j of resto.filter(j => j.contrato > 0 && clubeDe(m, j.de)?.humano)) { const l = abrirLote(m, j); while (lanceRobo(m, l)); baterMartelo(m, l); resto = resto.filter(x => x !== j); }
  if (fim) leiloar(m, [...m.leilao.splice(0), ...resto]);
  else { for (const j of resto) devolver(m, j, j.de && clubeDe(m, j.de)); m.clubes.forEach(r => { if (!r.humano) completar(m, r); }); }
  // Sempre há alguém sem clube em cada posição, para ninguém ficar travado.
  repor(m);
  for (const c of m.clubes) if (c.humano) prepararTime(c);
}

/* ---------- calendário ---------- */
// Todas as datas do clube na temporada, em ordem. rival null: a copa ainda não sorteou. gols undefined em jogo feito: carreira de antes do calendário, que só guardou o resultado dos últimos 5.
export function agenda(m, c = eu(m)) {
  const l = [], passo = 3 * VOLTAS, k = c.div > 2 ? 1 : 0, copa = m.copas[k], dentro = (copa.previa || []).includes(c.id) || copa.vivos.includes(c.id);
  const res = (a, b) => (a > b ? 'V' : a < b ? 'D' : 'E'), ult = c.t.ult || '';
  for (let r = 0; r < RODADAS; r++) {
    const d = m.jogos[c.div - 1][r], i = d.findIndex(g => g.includes(c.id)), casa = d[i][0] === c.id, x = { r: r + 1, casa, rival: d[i][casa ? 1 : 0], feito: r < m.rodada };
    if (x.feito) {
      const p = m.res?.[r]?.substr(((c.div - 1) * 10 + i) * 2, 2);
      if (p && p !== '--') { const g = [...p].map(n => parseInt(n, 36)); x.gols = casa ? g : g.reverse(); x.res = res(...x.gols); } else x.res = ult[ult.length - m.rodada + r];
    }
    l.push(x);
    if ((r + 1) % passo === 0) {
      const f = (r + 1) / passo - 1, y = { copa: k, fase: f, depois: r + 1 };
      if (f < copa.fase) {
        const g = copa.feitos?.[f]?.find(g => g[0] === c.id || g[1] === c.id);
        if (g) { const eu = g[0] === c.id, v = ([a, b]) => (eu ? [a, b] : [b, a]); Object.assign(y, { feito: true, rival: g[eu ? 1 : 0], gols: v(g.slice(2, 4)), pen: g.length > 4 ? v(g.slice(4, 6)) : null }); y.res = res(...(y.pen || y.gols)); l.push(y); }
      } else if (dentro && !(f === 0 && copa.previa && !copa.previa.includes(c.id))) {
        const g = f === copa.fase && m.copaAgora && copa.sorteio ? copa.sorteio.indexOf(c.id) : -1;
        l.push({ ...y, rival: g < 0 ? null : copa.sorteio[g ^ 1], talvez: f > copa.fase });
      }
    }
    if (r + 1 === MEIO) l.push({ leilao: true, depois: MEIO, feito: m.meio === m.ano });
  }
  return l;
}

/* ---------- fim de ano ---------- */
// Artilheiros por disputa: divisões 1 a 4 e as duas copas. Só contam os gols feitos nela. Empate: quem jogou menos partidas.
export { passesDe };
export const DISPUTAS = [1, 2, 3, 4, 'c0', 'c1'];
export const NOME_DISPUTA = { 1: 'Divisão 1', 2: 'Divisão 2', 3: 'Divisão 3', 4: 'Divisão 4', c0: 'Copa das Divisões 1 e 2', c1: 'Copa das Divisões 3 e 4' };
export const premioArtilheiro = k => redondo(k > 0 ? TETO[k] * $.artilheiro : $.copa[+k[1]].titulo * escala(k === 'c1' ? 4 : 2) * $.artilheiroCopa);
export const premioMundo = div => redondo(TETO[div] * MUNDO.premio);
export const golsEm = (j, x, k) => (j.por ? j.por[k] || 0 : k === x.div ? j.gols || 0 : 0);
// Garçons: quem mais deu passe para gol na disputa.
export const garcons = (m, k) => m.clubes.filter(x => (k > 0 ? x.div === k : (x.div < 3) === (k === 'c0'))).flatMap(x => x.elenco.map(j => ({ j, x, gols: j.deu?.[k] || 0 }))).filter(a => a.gols).sort((a, b) => b.gols - a.gols || a.j.jogos - b.j.jogos || a.j.id - b.j.id);
export const artilharia = (m, k) => m.clubes.filter(x => (k > 0 ? x.div === k : (x.div < 3) === (k === 'c0'))).flatMap(x => x.elenco.map(j => ({ j, x, gols: golsEm(j, x, k) }))).filter(a => a.gols).sort((a, b) => b.gols - a.gols || a.j.jogos - b.j.jogos || a.j.id - b.j.id);
// Do 1º ao 4º, onde há acesso, a colocação vale o mesmo.
export const premioColocacao = (div, pos, T = TETO[div]) => T * $.colocacao[div] * (21 - (div > 1 ? Math.max(pos, 4) : pos)) / 20;
// Histórico: uma linha por temporada, compacta, só para quem jogou. O clube vai pelo número; os que fecharam as portas deixam o nome em m.sumidos.
const HISTORICO = 10;
function anotarAno(m) {
  for (const c of m.clubes) for (const j of c.elenco) if (j.ano?.[1]) {
    const gols = f => Object.entries(j.por || {}).reduce((a, [k, n]) => a + (f(k) ? n : 0), 0), copa = gols(k => k[0] === 'c');
    j.hist = [...(j.hist || []), [m.ano, c.id, c.div, j.ano[1], (j.gols || 0) - copa, copa, Math.round(media(j) * 10), j.forca, j.limpos || 0, passesDe(j)].join(' ')].slice(-HISTORICO);
  }
}
export const nomeDoClube = (m, id) => clubeDe(m, id)?.nome || m.sumidos?.[id] || 'Outro clube';
export const historicoDe = (m, j) => (j.hist || []).map(x => { const [ano, clube, div, jogos, liga, copa, nota, forca, limpos = 0, passes = 0] = x.split(' ').map(Number); return { ano, clube: nomeDoClube(m, clube), div, jogos, liga, copa, nota: nota / 10, forca, limpos, passes }; });
// A pontuação junta tempo de casa, notas, gols, títulos e prêmios. Gol de quem joga atrás vale mais, para todas as posições terem vez.
// A nota média muda o quanto cada jogo vale: com 7 vale quase três vezes o de quem tem 6, e abaixo de 6 vale menos.
// Para entrar, o jogador cumpre tudo em exige: temporadas, jogos, nota e títulos no clube, mais gols por jogo (A e M) ou a parte dos jogos sem sofrer gol (G e D).
export { HALL };
const pontosHall = h => h.j * HALL.jogo[h.p] + h.g * HALL.gol[h.p] + h.l * HALL.limpo + (h.j ? Math.max(HALL.piso, (h.s / h.j - 6) * HALL.nota) * h.j : 0) + h.c * HALL.titulo + h.x * HALL.premio;
const entraNoHall = (h, e) => h.t >= e.temporadas && h.j >= e.jogos && h.c >= e.titulos && h.s / h.j >= e.nota[h.p] && (h.p === 'A' || h.p === 'M' ? h.g : h.l) / h.j >= e[h.p];
const ordemHall = c => Object.entries(c.hall || {}).map(([id, h]) => ({ id, ...h, pontos: pontosHall(h) })).sort((a, b) => b.pontos - a.pontos || a.n.localeCompare(b.n));
// Onde o jogador está hoje. Quem não está em clube nenhum nem à procura de um parou de jogar; h.z é o clube dele que fechou as portas.
function ondeEsta(m, c, { id, z }) {
  const tem = l => (l || []).some(j => String(j.id) === id), dono = m.clubes.find(x => tem(x.elenco));
  if (dono) return dono === c ? { tipo: 'aqui' } : { tipo: 'clube', clube: dono };
  return tem(m.leilao) || tem(m.pool) ? { tipo: 'livre' } : z ? { tipo: 'fora', nome: nomeDoClube(m, z) } : { tipo: 'parou' };
}
export const hallDaFama = (m, c, exige = HALL.exige) => ordemHall(c).filter(h => entraNoHall(h, exige)).slice(0, HALL.nomes).map(h => ({ ...h, media: Math.round(h.s / h.j * 100) / 100, onde: ondeEsta(m, c, h) }));
// Os números de cada um: no ano, o elenco de hoje; na história, todos que jogaram pelo clube com uma pessoa no comando.
export function numeros(m, c, historia) {
  if (!historia) return c.elenco.map(j => ({ id: j.id, nome: j.nome, pos: j.pos, nac: j.nac, aqui: true, jogos: j.jogos || 0, gols: j.gols || 0, passes: passesDe(j), nota: media(j), limpos: j.limpos || 0, am: j.cAm || 0, ve: j.cVe || 0 }));
  const hoje = new Set(c.elenco.map(j => String(j.id)));
  return Object.entries(c.hall || {}).map(([id, h]) => ({ id, nome: h.n, pos: h.p, nac: h.k, aqui: hoje.has(id), jogos: h.j, gols: h.g + (h.y || 0), passes: (h.d || 0) + (h.w || 0), nota: h.j ? h.s / h.j : null, limpos: h.l, am: h.m || 0, ve: h.v || 0 }));
}
function fecharHall(m, titulos, premiados) {
  for (const c of m.clubes) if (c.hall) {
    for (const j of c.elenco) { const h = c.hall[j.id]; if (!h || h.a !== m.ano) continue; if (h.b >= HALL.titular) h.c += titulos.filter(id => id === c.id).length; h.x += premiados.filter(x => x === j).length; }
    const nele = new Set(c.elenco.map(j => String(j.id))); c.hall = Object.fromEntries(ordemHall(c).filter((h, i) => i < HALL.guarda || nele.has(h.id) || entraNoHall(h, HALL.exige)).map(h => [h.id, c.hall[h.id]]));
  }
}
export const encerrarAno = m => encerrarAnos(m, [m])[0];
// Uma conta só para a liga, e uma saída para cada técnico.
export function encerrarAnos(m, vistas) {
  const antes = vistas.map(v => { const c = eu(v); return { v, c, T: TETO[c.div], div: c.div, pos: classificar(divisao(m, c.div)).indexOf(c) + 1, esperado: c.esperado, bolada: patrocinio(v, c)?.bolada }; });
  const artilheiros = DISPUTAS.map(k => ({ k, ...artilharia(m, k)[0] })).filter(a => a.j);
  const nomes = new Map(m.clubes.map(x => [x.id, x.nome]));
  const todos = melhoresDoMundo(m), comNota = x => ({ ...x, div: x.c.div, nota: Math.round(media(x.j) * 100) / 100, gols: x.j.gols }), mundo = todos.slice(0, 3).map(comNota);
  const selecao = selecaoDoAno(todos).map(comNota);
  for (const c of m.clubes) if (c.humano) for (const j of c.elenco) if (!(j.desde > m.ano)) (j.fins ||= []).push(j.forca);
  anotarAno(m);
  const donos = m.clubes.map(c => [c.id, c.elenco.map(j => j.id)]);
  const r = encerrarTemporada(m); r.estadios = new Map(m.clubes.map(c => [c, crescerEstadio(c)]));
  for (const { k, j, gols } of artilheiros) (j.premios ||= []).push({ ano: m.ano, k, gols });
  if (mundo[0]) (mundo[0].j.premios ||= []).push({ ano: m.ano, k: 'mundo', gols: mundo[0].gols, nota: mundo[0].nota });
  fecharHall(m, [...r.campeoes, ...r.copas], [...artilheiros.map(a => a.j), ...(mundo[0] ? [mundo[0].j] : []), ...selecao.map(x => x.j)]);
  for (const id of r.sumiram) (m.sumidos ||= {})[id] = nomes.get(id);
  for (const [id, l] of donos) if (r.sumiram.includes(id)) for (const c of m.clubes) if (c.hall) for (const j of l) if (c.hall[j]) c.hall[j].z = id;
  const sumiu = c => r.sumiram.includes(c.id);
  for (const { v, c } of antes) if (sumiu(c)) { v.humano = null; c.humano = false; }
  return antes.map(({ v, c, T, div, pos, esperado, bolada }) => {
    const premios = [], por = (x, t) => { receber(c, Math.round(x), t); premios.push({ v: Math.round(x), texto: t }); };
    por(premioColocacao(div, pos, T), `Prêmio pelo ${pos}º lugar`);
    if (pos <= 4 && div > 1) por(T * $.acesso, 'Prêmio pelo acesso');
    if (pos === 1) { por(T * $.titulo, 'Prêmio de campeão'); v.titulos.push({ ano: m.ano, clube: c.nome, nome: `Divisão ${div}` }); }
    if (bolada && pos <= (div > 1 ? 4 : 1)) por(bolada, 'Bolada do patrocínio');
    for (const { k, j, x } of artilheiros) if (x === c) por(premioArtilheiro(k), `${j.nome}, artilheiro da ${NOME_DISPUTA[k]}`);
    if (mundo[0]?.c === c) por(premioMundo(div), `${mundo[0].j.nome}, melhor do mundo`);
    const saida = { ano: m.ano, div, pos, premios, estadio: r.estadios.get(c) > 0 ? c.fin.lugares : 0, selos: r.selos.map(s => ({ ...s, meu: s.clube === c.nome })), artilheiros: artilheiros.map(({ k, j, x, gols }) => ({ k, nome: j.nome, clube: x.nome, gols, meu: x === c })), mundo: mundo.map(x => ({ nome: x.j.nome, pos: x.j.pos, nac: x.j.nac, clube: x.c.nome, cores: x.c.cores, div: x.div, nota: x.nota, gols: x.gols, titulos: x.titulos, meu: x.c === c })), selecao: selecao.map(x => ({ nome: x.j.nome, astro: x.j.astro, pos: x.j.pos, clube: x.c.nome, time: { nome: x.c.nome, pais: x.c.pais, cores: x.c.cores, id: x.c.id, hangover: x.c.hangover }, nota: x.nota, gols: x.gols, mundo: x.j === mundo[0]?.j, meu: x.c === c })), sumiu: sumiu(c), campeoes: r.campeoes.map(id => nomes.get(id)), copas: r.copas.map(id => nomes.get(id)), subiu: pos <= 4 && div > 1, caiu: pos > 16 && div < 4 };
    v.historico.push({ ano: m.ano, clube: c.nome, div, pos });
    if (sumiu(c) || (!garantido(v) && pos >= K.pessimo && pos - esperado >= K.distancia)) {
      const alvo = Math.min(4, div + 1);
      saida.proposta = { tipo: 'demitido', motivo: sumiu(c) ? 'O clube ficou entre os 4 últimos da Divisão 4 e fechou as portas.' : `O time terminou em ${pos}º, bem abaixo do esperado.`, ofertas: ofertasFim(m, alvo) };
    } else if (div > 1 && v.convidado !== m.ano && pos <= 6 && esperado - pos >= K.distancia) {
      const P = convite(m, c, div - 1, x => (x.fim?.div === div - 1 ? x.fim.pos : 20)); if (P) saida.proposta = P;
    }
    return saida;
  });
}
// Na virada, vão mal os times que ficaram na parte de baixo da divisão, pela força.
function ofertasFim(m, div) {
  const l = divisao(m, div).filter(c => !c.humano).sort((a, b) => nivel(a) - nivel(b)).slice(0, 8);
  return m.sorte.embaralhar(l).slice(0, 3).map(c => c.id);
}
export const comecarAno = m => { for (const c of m.clubes) { numerar(c); if (c.humano) datar(c, m.ano, 'f'); } robosDeLonge(m); grandesSeReforcam(m); iniciarTemporada(m); for (const c of m.clubes) if (c.humano) prepararTime(c); };
