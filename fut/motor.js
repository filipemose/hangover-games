// Motor da partida, minuto a minuto. Não desenha nada: devolve lances, placar e notas.
// Um time: { escalacao: [11 jogadores], banco: [...], postura, capitao, falta, penalti } (os três últimos são ids).
// Um jogador: { id, pos: 'G'|'D'|'M'|'A', forca, idade, selo, falta, penalti, lesao }.
import { FORMACOES, PARTIDA as P, AZAR, TROCAS, MEDICO, ehCoroa, coroaDe, PASSE } from './regras.js';
import { criarSorte } from './sorte.js';

const VALIDAS = new Set(FORMACOES);
const conta = (campo, pos) => campo.reduce((s, c) => s + (c.j.pos === pos), 0);
export const formacaoDe = campo => `${conta(campo, 'D')}-${conta(campo, 'M')}-${conta(campo, 'A')}`;

// Só um craque, um xerife e um paredão por time: o mais fraco fica apagado enquanto os dois estiverem juntos.
export const seloVale = j => (j.apagado && ehCoroa(j.selo) ? null : j.selo);
const tem = (l, selo) => l.campo.some(c => seloVale(c.j) === selo && coroaDe(c.j.pos) === selo);
export const bonus = j => (j.mundo ? P.mundo : P.selo[seloVale(j)] || 1);
const emCampo = (j, minuto) => ({ j, entrou: minuto, minutos: 0, gols: 0, passes: 0, amarelo: false, machucou: false, ferido: j.lesao > 0 });
const criarLado = t => ({
  campo: t.escalacao.map(j => emCampo(j, 0)), banco: [...t.banco], sairam: [], postura: t.postura || 'normal',
  capitao: t.capitao, falta: t.falta, penalti: t.penalti, gols: 0, golsPenalti: 0, trocas: 0, paradas: 0, ultimaParada: -1, robo: t.robo !== false, medico: t.medico || 0,
});

export function criarPartida(casa, fora, sorte, { neutro = false } = {}) {
  const p = { minuto: 0, lados: [criarLado(casa), criarLado(fora)], lances: [], sorte, neutro, suspensos: [], lesoes: [] };
  recalcular(p);
  p.esperado = p.taxa.map((t, i) => t * 90 * golMedio(p, i));
  p.dia = sorte.estado() ^ 0x3c6ef372;
  return p;
}

export const bonusCapitao = j => P.capitao.menor + (P.capitao.maior - P.capitao.menor) * Math.min(1, (j.noClube || 0) / P.capitao.jogos);
export function rende(c) {
  return c.j.forca * (c.ferido ? P.sacrificio : 1) * bonus(c.j);
}

function setores(l, minuto) {
  let sA = 0, sM = 0, sD = 0, nA = 0, nM = 0, nD = 0, gol = 1, capitao = null;
  for (const c of l.campo) {
    const r = rende(c);
    if (c.j.pos === 'A') { sA += r; nA++; } else if (c.j.pos === 'M') { sM += r; nM++; } else if (c.j.pos === 'D') { sD += r; nD++; } else gol = r;
    if (c.j.id === l.capitao) capitao = c;
  }
  let k = l.campo.length === 11 && !VALIDAS.has(`${nD}-${nM}-${nA}`) ? P.improviso : 1;
  if (l.campo.length < 11) k *= P.menosUm ** (11 - l.campo.length);
  if (capitao && minuto >= P.minutoCapitao) k *= 1 + bonusCapitao(capitao.j);
  const misto = (s, n) => (s + 0.4 * sM) / Math.max(1, n + 0.4 * nM);
  return {
    ataque: k * misto(sA, nA) * P.ataque[Math.min(7, nA)],
    meio: k * (nM ? sM / nM : 10) * P.meio[Math.min(7, nM)],
    defesa: k * misto(sD, nD) * P.defesa[Math.min(7, nD)],
    gol: k * gol, k, xerife: tem(l, 'xerife') ? P.xerife : 1, paredao: tem(l, 'paredao') ? P.paredao : 1, pega: tem(l, 'paredao') ? P.penaltiParedao : 1,
  };
}

function recalcular(p) {
  p.setores = p.lados.map(l => setores(l, p.minuto));
  const abre = P.postura[p.lados[0].postura] * P.postura[p.lados[1].postura];
  p.taxa = [0, 1].map(i => {
    const eu = p.setores[i], ele = p.setores[1 - i];
    const mando = p.neutro ? 1 : i === 0 ? P.mando : 1 / P.mando;
    return P.chances / 90 * abre * mando * (eu.meio / ele.meio) ** P.pesoMeio * (eu.ataque / ele.defesa) ** P.pesoAtaque * ele.xerife;
  });
}

const chanceGol = (quem, k, goleiro) =>
  Math.min(0.7, P.gol * (rende(quem) * k / goleiro) ** P.pesoGoleiro * (seloVale(quem.j) === 'craque' ? P.golCraque : 1));
function golMedio(p, i) {
  let s = 0, n = 0;
  for (const c of p.lados[i].campo) { const w = PESO_CHUTE[c.j.pos]; s += w * chanceGol(c, p.setores[i].k, p.setores[1 - i].gol); n += w; }
  return n ? s / n * p.setores[1 - i].paredao : 0;
}
const PESO_CHUTE = { G: 0, D: 0.35, M: 1, A: 3 };
// O sorteio do passe é à parte: a partida sai igual, com ou sem ele.
function passe(p, l, quem) {
  const S = criarSorte(p.sorte.estado() ^ 0x5bd1e995); if (!S.chance(PASSE.chance)) return null;
  const outros = l.campo.filter(c => c !== quem), c = S.peso(outros, c => PASSE.peso[c.j.pos] * rende(c)); c.passes++; return c.j.id;
}
const lance = (p, i, tipo, c, extra) => p.lances.push({ minuto: p.minuto, lado: i, tipo, id: c && c.j.id, ...extra });

// Batedor escolhido, ou o melhor que estiver em campo.
function batedor(l, tipo) {
  const c = l.campo.find(c => c.j.id === l[tipo]);
  return c || l.campo.reduce((a, b) => ((b.j[tipo] || 0) > (a.j[tipo] || 0) ? b : a));
}

function bater(p, i, id) {
  const l = p.lados[i], quem = l.campo.find(c => c.j.id === id) || batedor(l, 'penalti'), prob = (P.golPenalti + ((quem.j.penalti || 50) - p.setores[1 - i].gol) * 0.003) * p.setores[1 - i].pega;
  if (p.sorte.chance(Math.max(0.04, Math.min(0.92, prob)))) { l.gols++; l.golsPenalti++; quem.gols++; lance(p, i, 'gol', quem, { de: 'penalti' }); } else lance(p, i, 'perdeu', quem, { de: 'penalti' });
}
// Bate o pênalti que estava esperando a escolha. Sem id, vai o cobrador do escritório.
export function cobrar(p, id) { const i = p.espera; if (i === undefined) return; delete p.espera; bater(p, i, id); }

function chance(p, i) {
  const l = p.lados[i], S = p.sorte, goleiro = p.setores[1 - i].gol, r = S.n();
  let quem, prob, tipo;
  if (r < P.penalti) {
    // O time de uma pessoa pode escolher quem bate. No jogo sozinho a partida espera (cobrar); na sala, a escolha já vem em l.escolhas, pelo minuto.
    const padrao = batedor(l, 'penalti'); lance(p, i, 'penalti', padrao, l.robo ? {} : { podem: l.campo.map(c => c.j.id) });
    if (l.pergunta && !l.robo) { p.espera = i; return; }
    return bater(p, i, l.escolhas?.[p.minuto]);
  } else if (r < P.penalti + P.falta) {
    tipo = 'falta'; quem = batedor(l, 'falta');
    prob = P.golFalta + ((quem.j.falta || 50) - goleiro) * 0.003;
  } else {
    tipo = 'jogada'; quem = S.peso(l.campo, c => PESO_CHUTE[c.j.pos] * rende(c) * (seloVale(c.j) === 'craque' ? 1.4 : 1));
    prob = chanceGol(quem, p.setores[i].k, goleiro);
  }
  prob *= p.setores[1 - i].paredao;
  if (S.chance(Math.max(0.04, Math.min(0.92, prob)))) { l.gols++; quem.gols++; const de = tipo === 'jogada' ? passe(p, l, quem) : null; lance(p, i, 'gol', quem, { de: tipo, ...(de && { passe: de }) }); } else lance(p, i, 'perdeu', quem, { de: tipo });
}

function azares(p, i) {
  const l = p.lados[i], S = p.sorte;
  if (S.chance(AZAR.amarelo / 90)) {
    const c = S.peso(l.campo, c => (c.j.pos === 'G' ? 0.2 : c.j.pos === 'A' ? 0.7 : 1));
    if (c.amarelo && c.j.pos !== 'G') { if (S.chance(AZAR.segundoAmarelo)) expulsar(p, i, c); } else if (!c.amarelo) { c.amarelo = true; lance(p, i, 'amarelo', c); }
  }
  if (S.chance(AZAR.vermelho / 90)) {
    const linha = l.campo.filter(c => c.j.pos !== 'G');
    if (linha.length) expulsar(p, i, S.um(linha));
  }
  const risco = l.campo.reduce((s, c) => s + (c.ferido ? AZAR.riscoSacrificio : 1), 0);
  if (S.chance(AZAR.lesao / 90 * risco / 11 * (1 - MEDICO.lesao * l.medico))) {
    const c = S.peso(l.campo, c => (c.ferido ? AZAR.riscoSacrificio : 1));
    const antes = c.ferido;
    c.ferido = true; c.machucou = true;
    // Quase sempre 1 ou 2 rodadas; às vezes, muitas. Quem já estava machucado fica mais tempo fora.
    const tempo = Math.min(12, 1 + Math.floor(-Math.log(1 - S.n()) * (antes ? 3.5 : 2) * (1 - MEDICO.tempo * l.medico)));
    p.lesoes.push({ id: c.j.id, rodadas: (c.j.lesao || 0) + tempo });
    lance(p, i, 'lesao', c, { rodadas: tempo });
    p.mudou = true;
    if (l.robo) {
      const r = l.banco.filter(j => j.pos === c.j.pos && !j.lesao).sort((a, b) => b.forca - a.forca)[0];
      if (r) trocar(p, i, c.j.id, r.id);
    }
  }
}

function sair(p, l, c) { l.campo.splice(l.campo.indexOf(c), 1); l.sairam.push(c); p.mudou = true; }
function expulsar(p, i, c) { p.suspensos.push(c.j.id); lance(p, i, 'vermelho', c); sair(p, p.lados[i], c); }

// Devolve null se valeu, ou o motivo da recusa.
export function trocar(p, i, sai, entra) {
  const l = p.lados[i], c = l.campo.find(c => c.j.id === sai), k = l.banco.findIndex(j => j.id === entra);
  if (!c || k < 0) return 'jogador indisponível';
  if ((c.j.pos === 'G') !== (l.banco[k].pos === 'G')) return 'goleiro só troca com goleiro';
  if (l.trocas >= TROCAS.total) return 'acabaram as trocas';
  const intervalo = p.minuto === 45, nova = !intervalo && l.ultimaParada !== p.minuto;
  if (nova && l.paradas >= TROCAS.paradas) return 'acabaram as paradas';
  if (nova) { l.paradas++; l.ultimaParada = p.minuto; }
  l.trocas++;
  sair(p, l, c);
  const j = l.banco.splice(k, 1)[0];
  l.campo.push(emCampo(j, p.minuto));
  lance(p, i, 'troca', { j }, { sai });
  return null;
}
const podeParar = (l, minuto) => minuto === 45 || l.ultimaParada === minuto || l.paradas < TROCAS.paradas;
// Várias trocas de uma vez, numa parada só. Ou valem todas, ou nenhuma.
export function trocarVarias(p, i, pares) {
  const l = p.lados[i], sai = pares.map(x => l.campo.find(c => c.j.id === x[0])), entra = pares.map(x => l.banco.find(j => j.id === x[1]));
  if (!pares.length || [...sai, ...entra].includes(undefined) || new Set(sai).size + new Set(entra).size !== pares.length * 2) return 'jogador indisponível';
  if (sai.some((c, k) => (c.j.pos === 'G') !== (entra[k].pos === 'G'))) return 'goleiro só troca com goleiro';
  if (l.trocas + pares.length > TROCAS.total) return 'faltam trocas para essa mudança';
  if (!podeParar(l, p.minuto)) return 'acabaram as paradas';
  for (const [a, b] of pares) trocar(p, i, a, b);
  return null;
}
// O que é preciso para chegar a uma formação no meio do jogo. Quem está em campo só joga na sua posição, então mudar de formação é trocar gente.
// Com expulso, a formação perde uma vaga: a que pedir menos trocas, de preferência no ataque. motivo: por que não dá.
const LINHAS = ['D', 'M', 'A'], PLURAL = ['defensor', 'meia', 'atacante'];
export function planejar(l, formacao, minuto) {
  const tem = LINHAS.map(p => conta(l.campo, p)), quer = formacao.split('-').map(Number), banco = LINHAS.map(p => l.banco.filter(j => j.pos === p));
  const menos = Math.max(0, quer.reduce((a, b) => a + b) - tem.reduce((a, b) => a + b));
  let m = null;
  for (let a = 0; a <= menos; a++) for (let b = 0; b <= menos - a; b++) {
    const alvo = [quer[0] - (menos - a - b), quer[1] - b, quer[2] - a]; if (alvo.some(n => n < 1)) continue;
    const mais = alvo.map((n, k) => Math.max(0, n - tem[k])), n = mais.reduce((x, y) => x + y), falta = mais.findIndex((n, k) => n > banco[k].length), nota = n + (falta >= 0 ? 50 : 0) - a * 0.01 - b * 0.001;
    if (!m || nota < m.nota) m = { nota, alvo, mais, n, falta };
  }
  if (!m) return { formacao, sai: [], entra: [], motivo: 'falta gente em campo' };
  const r = { formacao, alvo: m.alvo.join('-'), sai: [], entra: [], motivo: null, atual: !m.n };
  if (r.atual) return r;
  const vale = j => rende({ j, ferido: j.lesao > 0 });
  if (m.falta >= 0) { const n = m.mais[m.falta] - banco[m.falta].length; r.motivo = `falta${n > 1 ? 'm' : ''} ${n} ${PLURAL[m.falta]}${n > 1 ? (m.falta ? 's' : 'es') : ''} no banco`; }
  else if (m.n > TROCAS.total - l.trocas) r.motivo = `pede ${m.n} troca${m.n > 1 ? 's' : ''}, resta${TROCAS.total - l.trocas === 1 ? '' : 'm'} ${TROCAS.total - l.trocas}`;
  else if (!podeParar(l, minuto)) r.motivo = 'acabaram as paradas';
  LINHAS.forEach((p, k) => {
    r.sai.push(...l.campo.filter(c => c.j.pos === p).sort((a, b) => rende(a) - rende(b)).slice(0, Math.max(0, tem[k] - m.alvo[k])).map(c => c.j.id));
    r.entra.push(...[...banco[k]].sort((a, b) => vale(b) - vale(a)).slice(0, m.mais[k]).map(j => j.id));
  });
  return r;
}
export function mudarPostura(p, i, postura) { p.lados[i].postura = postura; p.mudou = true; }

// O técnico robô: usa reservas parecidos no segundo tempo e arrisca quando está perdendo.
function robo(p, i) {
  // Na sala, o pênalti de uma pessoa pode ser decidido depois do minuto dele. O robô não olha para esses gols, senão o que já passou mudaria.
  const l = p.lados[i], r = p.lados[1 - i], saldo = l.gols - r.gols + (p.refeita && !r.robo ? r.golsPenalti : 0);
  if (p.minuto === 70) {
    let feitas = 0;
    for (const j of [...l.banco].sort((a, b) => b.forca - a.forca)) {
      if (feitas === 3 || j.pos === 'G' || j.lesao) continue;
      const c = l.campo.filter(c => c.j.pos === j.pos && c.entrou === 0).sort((a, b) => rende(a) - rende(b))[0];
      if (c && j.forca >= rende(c) * 0.93 && !trocar(p, i, c.j.id, j.id)) feitas++;
    }
  }
  if (p.minuto === 65 && saldo < 0) mudarPostura(p, i, 'ofensiva');
  if (p.minuto === 80 && saldo === 1) mudarPostura(p, i, 'defensiva');
}

export function minuto(p) {
  cobrar(p);
  p.minuto++;
  if (p.minuto === P.minutoCapitao) p.mudou = true;
  for (const i of [0, 1]) if (p.lados[i].robo) robo(p, i);
  if (p.mudou) { recalcular(p); p.mudou = false; }
  const primeiro = p.sorte.chance(0.5) ? 0 : 1;
  for (const i of [primeiro, 1 - primeiro]) { if (p.sorte.chance(p.taxa[i])) chance(p, i); azares(p, i); }
  for (const l of p.lados) for (const c of l.campo) c.minutos++;
  return p.minuto < 90;
}

export function jogar(p) { while (minuto(p)); cobrar(p); return p; }

// Devolve o placar e deixa em p.cobrancas quem bateu, na ordem: [lado, nome, 1 se fez].
export function penaltis(p) {
  const S = p.sorte, placar = [0, 0]; p.cobrancas = [];
  const filas = p.lados.map(l => [...l.campo].sort((a, b) => (b.j.id === l.penalti) - (a.j.id === l.penalti) || b.j.penalti - a.j.penalti));
  const bate = (i, n) => {
    const c = filas[i][n % filas[i].length];
    const fez = S.chance(Math.max(0.4, Math.min(0.92, (P.golPenalti + ((c.j.penalti || 50) - p.setores[1 - i].gol) * 0.003) * p.setores[1 - i].pega)));
    if (fez) placar[i]++;
    p.cobrancas.push([i, c.j.nome, fez ? 1 : 0]);
  };
  for (let n = 0; ; n++) {
    bate(0, n);
    if (n < 5 && Math.abs(placar[0] - placar[1]) > (placar[0] > placar[1] ? 5 - n : 4 - n)) break;
    bate(1, n);
    if (n < 5 ? Math.abs(placar[0] - placar[1]) > 4 - n : placar[0] !== placar[1]) break;
  }
  return placar;
}

// O dia bom ou ruim de cada um é sorteado à parte e não muda durante o jogo: a nota do intervalo só anda com o que acontece em campo.
const diaDe = (dia, id) => { let h = dia; for (const x of String(id)) h = Math.imul(h ^ x.charCodeAt(), 0x01000193); return criarSorte(h).normal(); };
// Nota de 0 a 10. O que conta é jogar melhor do que o esperado contra aquele adversário, até o minuto em que a partida está.
// base: { esperado, dia } da partida. Na sala, a tela não tem a partida inteira: recebe só isso do juiz e faz a mesma conta.
export function notaDe({ esperado, dia }, minuto, gols, lado, j, { gols: fez, passes, expulso }) {
  const parte = Math.min(1, minuto / 90), saldo = gols[0] - gols[1] - (esperado[0] - esperado[1]) * parte;
  const surpresa = Math.max(-3, Math.min(3, (lado ? -1 : 1) * saldo)), sofridos = gols[1 - lado] - esperado[1 - lado] * parte, atras = j.pos === 'G' || j.pos === 'D';
  let n = 5.92 + 0.28 * surpresa + 0.7 * diaDe(dia, j.id) + (atras ? -0.15 * sofridos : PASSE.gol * fez) + (j.pos === 'G' ? 0 : PASSE.nota * passes);
  if (j.pos !== 'G') n -= PASSE.media[j.pos] * parte;
  if (expulso) n -= 1.5;
  return Math.max(0, Math.min(10, n));
}
export function notas(p) {
  const gols = p.lados.map(l => l.gols);
  return p.lados.flatMap((l, i) => [...l.campo, ...l.sairam].map(c => ({ id: c.j.id, lado: i, nota: notaDe(p, p.minuto, gols, i, c.j, { ...c, expulso: p.suspensos.includes(c.j.id) }), minutos: c.minutos, gols: c.gols, passes: c.passes, amarelo: c.amarelo })));
}
