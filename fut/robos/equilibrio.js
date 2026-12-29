// Robôs jogam milhares de partidas e mostram se alguma escolha ganha demais.
// Uso: node robos/equilibrio.js [liga|taticas|elencos|carreira]   (sem nada, roda tudo)
import { criarSorte } from '../sorte.js';
import { criarPartida, jogar } from '../motor.js';
import { FORMACOES, TETO, salario } from '../regras.js';
import { criarMundo, jogarTemporada, folha } from '../temporada.js';
import { elenco, jovem, onze } from './base.js';

const parte = process.argv[2], sementes = +process.argv[3] || 1;
const pct = (a, b) => (b ? (a / b * 100).toFixed(1) : '-') + '%';
const media = l => l.reduce((a, b) => a + b, 0) / (l.length || 1);
let cid = 0;
const clube = (S, d, n) => ({ id: ++cid, div: d, elenco: elenco(S, n) });
function mundo(S, ajuste) {
  const l = [];
  for (let i = 0; i < 80; i++) l.push(clube(S, 1 + Math.floor(i / 20), 72 - i * 0.45 + S.normal() * 2));
  if (ajuste) ajuste(l);
  return criarMundo(l, S, { reserva: () => clube(S, 4, 40), jovem: jovem(S) });
}

function liga() {
  const S = criarSorte(sementes), c = { n: 0, v: 0, e: 0, g: 0, zero: 0, golea: 0 }, dif = {};
  for (let k = 0; k < 60; k++) {
    const m = mundo(S), r = jogarTemporada(m);
    for (const [x, y] of r.placares) { c.n++; c.v += x > y; c.e += x === y; c.g += x + y; c.zero += !(x + y); c.golea += Math.abs(x - y) >= 5; }
  }
  console.log(`\nLIGA (${c.n} jogos): gols ${(c.g / c.n).toFixed(2)}, mandante ${pct(c.v, c.n)}, empate ${pct(c.e, c.n)}, visitante ${pct(c.n - c.v - c.e, c.n)}, 0 a 0 ${pct(c.zero, c.n)}, 5 ou mais de diferença ${pct(c.golea, c.n)}`);
  for (const d of [5, 10, 15, 20]) {
    let v = 0, e = 0; const n = 6000, t = f => ({ escalacao: onze(S, '4-4-2', f), banco: [] });
    for (let i = 0; i < n; i++) { const [a, b] = jogar(criarPartida(t(60 + d / 2), t(60 - d / 2), S, { neutro: true })).lados; v += a.gols > b.gols; e += a.gols === b.gols; }
    console.log(`  ${d} pontos mais forte: vence ${pct(v, n)}, empata ${pct(e, n)}, perde ${pct(n - v - e, n)}`);
  }
}

function serie(S, a, b, n) {
  let s = 0;
  for (let i = 0; i < n; i++) { const [x, y] = jogar(criarPartida(a, b, S, { neutro: true })).lados; s += x.gols > y.gols ? 3 : x.gols === y.gols ? 1 : 0; }
  return s / n;
}
function taticas() {
  const S = criarSorte(sementes + 10), t = (f, x = 60, o) => ({ escalacao: onze(S, f, x), banco: [], ...o });
  console.log('\nFORMAÇÕES, pontos por jogo entre times iguais');
  const r = [...FORMACOES, '3-2-5'].map(f => [f, media(FORMACOES.map(g => serie(S, t(f), t(g), 4000)))]);
  for (const [f, p] of r.sort((a, b) => b[1] - a[1])) console.log(`  ${f}: ${p.toFixed(3)}`);
  console.log('POSTURAS, pontos por jogo (contra postura normal)');
  for (const [nome, x, y] of [['times iguais', 60, 60], ['mais forte', 65, 55], ['mais fraco', 55, 65]])
    console.log(`  ${nome}: ` + ['defensiva', 'normal', 'ofensiva'].map(p => `${p} ${serie(S, t('4-4-2', x, { postura: p, robo: false }), t('4-4-2', y, { robo: false }), 16000).toFixed(3)}`).join(', '));
}

// Mesmo dinheiro em salários, elencos de tamanhos diferentes.
const TIPOS = {
  '12 jogadores': { n: 12, estrelas: 0 }, '16 jogadores': { n: 16, estrelas: 0 }, '18 jogadores': { n: 18, estrelas: 0 },
  '16, com 3 estrelas': { n: 16, estrelas: 3 },
  '18, reservas fracos': { n: 18, fracos: 7 },
};
function montar(S, tipo, orcamento) {
  const l = elenco(S, 45, tipo.n, 0);
  for (const j of l) { j.selo = null; j.idade = 27; }
  if (tipo.estrelas) ['A', 'M', 'D'].slice(0, tipo.estrelas).forEach(p => { l.find(j => j.pos === p).forca += 22; });
  if (tipo.fracos) for (const [p, q] of [['G', 1], ['D', 2], ['M', 2], ['A', 2]]) l.filter(j => j.pos === p).slice(-q).forEach(j => { j.forca -= 15; });
  const k = 10 * Math.log2(orcamento / folha(l));
  // salario() dobra a cada 10 pontos, então somar k acerta a folha.
  for (const j of l) { j.forca = Math.max(1, Math.round(j.forca + k + S.entre(-0.5, 0.5))); j.teto = Math.min(98, j.forca + 5); }
  return l;
}
function elencos() {
  for (const div of [4, 1].filter(d => !process.argv[4] || d === +process.argv[4])) {
    const S = criarSorte(sementes + 20 + div), r = {};
    for (let k = 0; k < 90; k++) {
      const marca = new Map();
      const m = mundo(S, l => {
        const alvo = l.filter(c => c.div === div);
        alvo.forEach((c, i) => { const nome = Object.keys(TIPOS)[i % 5]; c.elenco = montar(S, TIPOS[nome], TETO[div] * 0.9); marca.set(c.id, [nome, [...c.elenco]]); });
      });
      const t = jogarTemporada(m).tabela[div - 1];
      for (const x of t) {
        const [nome, jogs] = marca.get(x.id), q = (r[nome] ??= { pts: [], top: 0, z: 0, n: 0, nivel: [], valor: [] });
        q.pts.push(x.pts); q.top += x.pos <= 4; q.z += x.pos > 16; q.n++; q.nivel.push(x.nivel); q.valor.push(jogs.reduce((s, j) => s + j.saldo, 0) / jogs.length);
      }
    }
    console.log(`\nELENCOS com a mesma folha, Divisão ${div}`);
    for (const [nome, q] of Object.entries(r)) console.log(`  ${nome}: titulares ${media(q.nivel).toFixed(1)}, ${media(q.pts).toFixed(1)} pontos, 4 primeiros ${pct(q.top, q.n)}, 4 últimos ${pct(q.z, q.n)}, força do elenco no ano ${media(q.valor).toFixed(1)}`);
  }
}

function carreira() {
  const S = criarSorte(sementes + 30), niveis = {}, inicio = { n: 0, sobe: 0, some: 0 }, titulos = [], fortes = [];
  for (let k = 0; k < 12; k++) {
    const m = mundo(S), seq = [];
    for (let a = 0; a < 30; a++) {
      const r = jogarTemporada(m); seq.push(r.campeoes[0]);
      (niveis[r.ano] ??= []).push(r.niveis);
      const fracos = [...r.tabela[3]].sort((x, y) => x.nivel - y.nivel).slice(0, 10);
      for (const x of fracos) { inicio.n++; inicio.sobe += x.pos <= 4; inicio.some += x.pos > 16; }
      const f = m.clubes.flatMap(c => c.elenco).map(j => j.forca); fortes.push([Math.max(...f), f.filter(x => x > 90).length]);
    }
    titulos.push(new Set(seq).size);
  }
  console.log('\nCARREIRA, 12 mundos de 30 temporadas. Força média dos titulares por divisão');
  for (const a of [1, 5, 10, 20, 30]) console.log(`  ano ${a}: ` + [0, 1, 2, 3].map(d => media(niveis[a].map(x => x[d])).toFixed(1)).join(' | '));
  console.log(`  campeões diferentes em 30 anos: ${media(titulos).toFixed(1)}; mais forte do mundo: ${media(fortes.map(x => x[0])).toFixed(0)}; jogadores acima de 90: ${media(fortes.map(x => x[1])).toFixed(1)}`);
  console.log(`  começando entre os 10 piores da Divisão 4: sobe ${pct(inicio.sobe, inicio.n)}, some ${pct(inicio.some, inicio.n)}`);
}
const PARTES = { liga, taticas, elencos, carreira };
for (const k of parte && parte !== 'tudo' ? [parte] : Object.keys(PARTES)) PARTES[k]();
