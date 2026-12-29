// Temporadas: 4 divisões de 20, duas copas, evolução dos jogadores e mercado dos robôs.
// Dinheiro (bilheteria, estádio, empréstimo) ainda não está aqui: por enquanto só o teto salarial limita os clubes.
import { criarPartida, jogar, notas, penaltis } from './motor.js';
import { FORMACOES, PARTIDA as P, AZAR, EVOLUCAO as V, ELENCO, MINIMO, TETO, salario } from './regras.js';

const POS = ['G', 'D', 'M', 'A'];
const FORMAS = FORMACOES.map(f => f.split('-').map(Number));
const vale = j => j.forca * (j.lesao ? P.sacrificio : 1) * (P.selo[j.selo] || 1);
export const folha = e => e.reduce((s, j) => s + salario(j), 0);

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
    capitao: maior('idade'), falta: maior('falta'), penalti: maior('penalti'),
  };
}

const zero = () => ({ pts: 0, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0 });
export const classificar = l => [...l].sort((a, b) => b.t.pts - a.t.pts || b.t.v - a.t.v || (b.t.gp - b.t.gc) - (a.t.gp - a.t.gc) || b.t.gp - a.t.gp);

export function criarMundo(clubes, sorte, { reserva = () => null, jovem }) {
  return { clubes, sorte, reserva, jovem, ano: 0, historico: [], leilao: [], pararam: [] };
}

function disputar(m, a, b, { copa = false } = {}) {
  const ta = escalar(a.elenco), tb = escalar(b.elenco);
  if (a.postura) ta.postura = a.postura;
  if (b.postura) tb.postura = b.postura;
  const p = jogar(criarPartida(ta, tb, m.sorte, { neutro: copa }));
  const [x, y] = p.lados.map(l => l.gols);
  for (const c of [a, b]) for (const j of c.elenco) { if (j.suspenso) j.suspenso--; if (j.lesao) j.lesao--; }
  const n = new Map(notas(p).map(r => [r.id, r]));
  for (const c of [a, b]) for (const j of c.elenco) {
    const r = n.get(j.id);
    if (!r) continue;
    j.gols += r.gols;
    if (r.minutos >= V.minutos) { j.notas.push(r.nota); j.jogos++; }
    if (r.amarelo && ++j.amarelos >= AZAR.amarelosSuspende) { j.amarelos = 0; j.suspenso = 1; }
    if (p.suspensos.includes(j.id)) j.suspenso = 1;
  }
  for (const l of p.lesoes) { const j = a.elenco.find(j => j.id === l.id) || b.elenco.find(j => j.id === l.id); j.lesao = Math.max(j.lesao, l.rodadas); }
  if (copa) { let v = x - y; if (!v) { const q = penaltis(p); v = q[0] - q[1]; } return v > 0 ? a : b; }
  for (const [c, f, s] of [[a, x, y], [b, y, x]]) {
    c.t.j++; c.t.gp += f; c.t.gc += s;
    if (f > s) { c.t.pts += 3; c.t.v++; } else if (f === s) { c.t.pts++; c.t.e++; } else c.t.d++;
  }
  m.placares.push([x, y]);
  return p;
}

// Turno único: 19 rodadas, com o mando alternado.
function tabela(times) {
  const l = [...times], n = l.length, r = [];
  for (let k = 0; k < n - 1; k++) {
    r.push(Array.from({ length: n / 2 }, (_, i) => ((k + i) % 2 ? [l[n - 1 - i], l[i]] : [l[i], l[n - 1 - i]])));
    l.splice(1, 0, l.pop());
  }
  return r;
}

// A cada 4 rodadas: jogou bem sobe, jogou mal cai, banco sempre cai um pouco.
export function revisar(j, sorte) {
  let d = 0;
  if (j.notas.length) {
    const media = j.notas.reduce((a, b) => a + b, 0) / j.notas.length;
    // Quanto maior a força, menor a chance de subir.
    if (media >= V.bom && sorte.chance(Math.min(1, 1.35 - j.forca / 100))) d = sorte.inteiro(1, 3);
    else if (media <= V.ruim) d = -sorte.inteiro(2, 3);
  } else if (!j.lesao) d = sorte.chance(j.pos === 'G' ? V.bancoGoleiro : 1) ? -V.banco : 0;
  j.notas = [];
  const novo = Math.max(-V.limite, Math.min(V.limite, j.saldo + d));
  d = novo - j.saldo; j.saldo = novo;
  j.forca = Math.max(1, Math.min(j.teto, j.forca + d));
  return d;
}

export function envelhecer(j, sorte, cresce) {
  j.idade++;
  let d = 0;
  if (j.idade <= 22) d = cresce ? sorte.inteiro(2, 5) + (j.selo === 'promessa' ? 1 : 0) : 0;
  else if (j.idade <= 28) d = cresce ? sorte.inteiro(0, 2) : 0;
  else if (j.idade >= 35) d = -sorte.inteiro(3, 6);
  j.forca = Math.max(1, Math.min(Math.max(j.teto, j.forca), j.forca + d));
  j.pico = Math.max(j.pico || 0, j.forca);
  if (j.selo === 'promessa' && j.idade > 23) j.selo = j.forca >= 80 ? 'craque' : j.teto - j.forca < 4 ? 'acima' : null;
}

function copa(times, forca) {
  const l = [...times].sort((a, b) => forca(b) - forca(a));
  return { vivos: l.slice(0, 24), previa: l.slice(24) };
}
function fase(m, c) {
  const par = l => { const s = m.sorte.embaralhar(l), v = []; for (let i = 0; i < s.length; i += 2) v.push(disputar(m, s[i], s[i + 1], { copa: true })); return v; };
  if (c.previa) { c.vivos.push(...par(c.previa)); c.previa = null; } else if (c.vivos.length > 1) c.vivos = par(c.vivos);
}
export const nivel = c => { const e = escalar(c.elenco.map(j => ({ ...j, lesao: 0, suspenso: 0 }))).escalacao; return e.reduce((s, j) => s + j.forca, 0) / e.length; };

export function jogarTemporada(m) {
  m.ano++; m.placares = [];
  const S = m.sorte;
  for (const c of m.clubes) { c.t = zero(); c.inicio = nivel(c); for (const j of c.elenco) Object.assign(j, { notas: [], saldo: 0, jogos: 0, gols: 0, amarelos: 0, suspenso: 0, lesao: 0 }); }
  const divisao = d => m.clubes.filter(c => c.div === d);
  const jogos = [1, 2, 3, 4].map(d => tabela(S.embaralhar(divisao(d))));
  const copas = [[1, 2], [3, 4]].map(ds => copa(m.clubes.filter(c => ds.includes(c.div)), c => c.inicio));
  for (let r = 0; r < 19; r++) {
    for (const d of jogos) for (const [a, b] of d[r]) disputar(m, a, b);
    if (r % 3 === 2) copas.forEach(c => fase(m, c));
    if (r % V.rodadas === V.rodadas - 1 || r === 18) for (const c of m.clubes) for (const j of c.elenco) revisar(j, S);
  }
  const fim = [1, 2, 3, 4].map(d => classificar(divisao(d)));
  const resumo = {
    ano: m.ano, campeoes: fim.map(l => l[0].id), copas: copas.map(c => c.vivos[0].id),
    niveis: fim.map(l => l.reduce((s, c) => s + c.inicio, 0) / 20),
    tabela: fim.map(l => l.map((c, i) => ({ id: c.id, pos: i + 1, pts: c.t.pts, nivel: c.inicio }))), placares: m.placares,
  };
  fim.forEach((l, d) => { if (d > 0) l.slice(0, 4).forEach(c => { c.div = d; }); if (d < 3) l.slice(-4).forEach(c => { c.div = d + 2; }); });
  const some = fim[3].slice(-4);
  resumo.sumiram = some.map(c => c.id);
  m.clubes = m.clubes.filter(c => !some.includes(c));
  for (const c of some) { const n = m.reserva(c, m); n.div = 4; m.clubes.push(n); }
  virada(m, resumo);
  m.historico.push(resumo);
  return resumo;
}

const precisa = (c, pos) => c.elenco.filter(j => j.pos === pos).length;
const IDEAL = { G: 2, D: 5, M: 5, A: 4 };

// Fim de ano: idade, aposentadoria, contratos, jovens novos e leilão entre robôs.
function virada(m, resumo) {
  const S = m.sorte; const vagas = [], pool = m.leilao;
  m.leilao = [];
  for (const c of m.clubes) {
    for (const j of [...c.elenco]) {
      envelhecer(j, S, j.jogos === undefined || j.jogos >= 19 * V.partidasParaCrescer);
      if (j.idade >= 35 && S.chance((j.idade - 33) * 0.15)) { c.elenco.splice(c.elenco.indexOf(j), 1); vagas.push(j); continue; }
      if (--j.contrato <= 0) { if (S.chance(0.6)) j.contrato = S.inteiro(2, 4); else { c.elenco.splice(c.elenco.indexOf(j), 1); pool.push(j); } }
    }
    // Acima do teto da divisão: o maior salário vai a leilão até caber.
    while (folha(c.elenco) > TETO[c.div] && c.elenco.length) { const j = c.elenco.reduce((a, b) => (salario(b) > salario(a) ? b : a)); c.elenco.splice(c.elenco.indexOf(j), 1); pool.push(j); }
  }
  // Cada um que para abre lugar para um jovem com potencial parecido. Sem isso, o nível cai ano a ano.
  for (const j of [...vagas, ...m.pararam.splice(0)]) pool.push(m.jovem(m, null, j.pico || j.teto));
  leiloar(m, pool);
  resumo.sobras = m.leilao.length;
}

export function leiloar(m, pool) {
  const S = m.sorte;
  pool.sort((a, b) => b.forca - a.forca);
  // Na segunda volta, os clubes aceitam gastar mais em um jogador só.
  for (const [volta, gasto] of [[0, 1.6], [1, 3]]) for (const j of volta ? m.leilao.splice(0) : pool) {
    const s = salario(j);
    // Quem tem mais espaço no teto dá o maior lance; um pouco de sorte entre parecidos.
    let dono = null, lance = 0;
    for (const c of m.clubes) {
      const alvo = c.tamanho || ELENCO.inicio, tem = precisa(c, j.pos), falta = alvo - c.elenco.length;
      const ideal = c.ideal || IDEAL;
      if (falta <= 0 || tem >= ideal[j.pos]) continue;
      const livre = TETO[c.div] - folha(c.elenco) - s;
      if (livre < 0) continue;
      const mediaVaga = (TETO[c.div] - folha(c.elenco)) / falta;
      if (s > mediaVaga * gasto) continue;
      const v = s / mediaVaga * S.entre(0.7, 1.3) * (tem < MINIMO[j.pos] ? 1.5 : 1);
      const util = v * TETO[c.div] ** 0.5;
      if (util > lance) { lance = util; dono = c; }
    }
    if (dono) { j.contrato = S.inteiro(2, 4); dono.elenco.push(j); } else m.leilao.push(j);
  }
  // Ninguém pode ficar sem o mínimo: pega o mais barato que sobrou, ou um jovem fraco do leilão.
  for (const c of m.clubes) for (const pos of POS) {
    const ideal = c.ideal || IDEAL;
    while (precisa(c, pos) < Math.min(ideal[pos], MINIMO[pos] + 1) || (c.elenco.length < ELENCO.min && precisa(c, pos) < ideal[pos])) {
      const op = m.leilao.filter(j => j.pos === pos && salario(j) <= Math.max(TETO[c.div] - folha(c.elenco), 0));
      let j = op.sort((a, b) => b.forca - a.forca)[0];
      if (j) m.leilao.splice(m.leilao.indexOf(j), 1); else j = m.jovem(m, pos, 30);
      j.contrato = S.inteiro(1, 3); c.elenco.push(j);
    }
  }
  // Quem ficou sem clube pode desistir da carreira.
  m.leilao = m.leilao.filter(j => { j.idade++; const fica = j.idade < 34 && S.chance(0.6); if (!fica) m.pararam.push(j); return fica; });
}
