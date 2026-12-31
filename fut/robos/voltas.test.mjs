// Temporada de 38 rodadas, ida e volta, e os garotos com nome de craque.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../carreira.js';
import * as S from '../sala.js';
import * as X from '../regras.js';
import { ASTROS, camisaDeCraque, nomeDeCraque } from '../nomes.js';
import { criarSorte } from '../sorte.js';
import { jogar } from '../motor.js';
import { clubeDe, criarJogo, divisao, fecharData, folha, completar, proximaData, RODADAS } from '../temporada.js';

const nova = (s, voltas) => C.novaCarreira('T', s, null, false, voltas);
const temporada = m => { const datas = []; for (let d; (d = proximaData(m));) { fecharData(m, d, d.jogos.map(g => ({ ...g, p: jogar(criarJogo(m, clubeDe(m, g.a), clubeDe(m, g.b), d.copa)) }))); C.fecharCaixa(m, d, null); datas.push(d.copa ? `c${m.rodada}` : m.rodada); } return datas; };
const numeros = () => JSON.stringify([X.DINHEIRO, X.PARADA, X.MULTA, X.CARREIRA, X.ARES, X.MORAL, X.OFERTA, X.MUNDO, X.SELOS, X.PARTIDA, X.HALL, X.EVOLUCAO, X.RODADAS, X.VOLTAS, X.MEIO]);

test('ida e volta: cada par joga uma vez em cada casa, 19 em casa para todos e no máximo duas seguidas no mesmo lado', () => {
  const m = nova(1, 2);
  m.jogos.forEach(div => {
    assert.equal(div.length, 38); const pares = new Set(div.flat().map(g => g.join('-'))); assert.equal(pares.size, 380);
    for (const c of new Set(div[0].flat())) { let casa = 0, h = 0, f = 0; for (const r of div) { const l = r.filter(g => g.includes(c)); assert.equal(l.length, 1); if (l[0][0] === c) { casa++; h++; f = 0; } else { f++; h = 0; } assert.ok(h <= 2 && f <= 2); } assert.equal(casa, 19); }
  });
});
test('as duas durações não se misturam: abrir uma carreira traz os números dela', () => {
  X.calendario(1); const um = numeros(); X.calendario(2); const dois = numeros(); assert.notEqual(um, dois);
  const a = C.salvar(nova(2, 1)), b = C.salvar(nova(2, 2));
  for (let i = 0; i < 3; i++) { assert.equal(C.carregar(a).jogos[0].length, 19); assert.equal(numeros(), um); assert.equal(RODADAS, 19); assert.equal(C.carregar(b).jogos[0].length, 38); assert.equal(numeros(), dois); assert.equal(RODADAS, 38); }
  assert.ok(!('voltas' in JSON.parse(a))); X.calendario(1);
});
test('o ano vale o mesmo dinheiro: por rodada é a metade; preços, prêmios, obras e limites são iguais', () => {
  const ver = v => { const m = nova(3, v), c = C.eu(m); return { ano: [folha(c.elenco) * 19 * v, X.limiteFolha(c) * 19 * v, C.ingresso(4) * v, C.ingresso(1) * v, ...C.propostas(m).map(C.totalPatrocinio)], fixo: [c.fin.caixa, C.limite(c), C.custoObra(c), C.premioColocacao(4, 1), C.premioColocacao(1, 3), C.premioArtilheiro(4), C.premioArtilheiro('c1'), C.premioMundo(1), C.custoOlheiro(m), ...c.elenco.map(j => C.preco(j, 'compra')), ...c.elenco.map(j => C.preco(j, 'venda'))] }; };
  const a = ver(1), b = ver(2); a.ano.forEach((x, i) => assert.ok(Math.abs(b.ano[i] / x - 1) < 0.01, `${i} ${x} ${b.ano[i]}`)); a.fixo.forEach((x, i) => assert.ok(Math.abs(b.fixo[i] - x) <= Math.max(1000, x * 0.02), `${i} ${x} ${b.fixo[i]}`));
  X.calendario(1);
});
test('38 rodadas: seis fases de copa, uma a cada 6 rodadas, e a temporada seguinte também tem 38', () => {
  let m, d, vivos, s = 4; do { m = nova(s++, 2); d = temporada(m); vivos = m.copas.map(k => k.vivos.length); C.encerrarAno(m); } while (!m.humano); assert.deepEqual(d.filter(x => x[0] === 'c'), ['c6', 'c12', 'c18', 'c24', 'c30', 'c36']); assert.equal(d.length, 44); assert.deepEqual(vivos, [1, 1]);
  C.fecharLeilao(m, C.poolFim(m), true); C.comecarAno(m); assert.equal(m.jogos[0].length, 38); assert.equal(m.ano, 2); X.calendario(1);
});
test('na sala, só quem abriu escolhe a duração, e só antes de começar', () => {
  let s = S.novaSala('TESTE', 1e6); const V = { 1: 1e6, 2: 1e6 }; for (const n of ['A', 'B']) S.entrar(s, n, 'x'); const pedir = (id, ...a) => S.pedir(s, id, a[0], a.slice(1), V);
  assert.ok(pedir(2, 'voltas', 2).erro && pedir(1, 'voltas', 3).erro); assert.deepEqual(pedir(1, 'voltas', 2), {}); assert.equal(S.verPara(s, 2, V).voltas, 2);
  pedir(1, 'paises', []); assert.deepEqual(pedir(1, 'comecar'), {}); assert.ok(pedir(1, 'voltas', 1).erro);
  X.calendario(1); s = S.abrirSala(S.guardarSala(s)); assert.equal(RODADAS, 38); assert.equal(S.verPara(s, 1, V).m.voltas, 2);
  X.calendario(1); assert.equal(C.abrirVista(JSON.parse(JSON.stringify(S.verPara(s, 1, V).m))).jogos[0].length, 38); assert.equal(RODADAS, 38); X.calendario(1);
});

test('nome de craque: 2 ou 3 por virada, na posição dele, sem repetir quem ainda joga, e com aviso', () => {
  const m = nova(5, 1); let n = 0;
  for (let a = 0; a < 6; a++) {
    temporada(m); C.encerrarAno(m); if (!m.humano) C.assumir(m, divisao(m, 4)[0].id); m.avisos = []; const antes = new Set(m.clubes.flatMap(c => c.elenco).map(j => j.id)), p = C.poolFim(m), l = p.filter(j => j.astro && !antes.has(j.id) && j.idade <= X.BASE.idade && j.selo === 'base');
    for (const j of l) assert.ok(ASTROS[j.pos].some(a => a.craque === j.astro && (j.nome === a.inho || j.nome.includes(a.craque)))); if (m.avisos.some(x => x.startsWith('Surgi'))) n++;
    C.fecharLeilao(m, p, true); completar(m, C.eu(m)); C.comecarAno(m);
    const nomes = [...m.clubes.flatMap(c => c.elenco), ...m.leilao].filter(j => j.astro).map(j => j.astro); assert.equal(new Set(nomes).size, nomes.length); assert.ok(nomes.length <= 3 * (a + 1));
  }
  assert.equal(n, 6);
});
test('nome de craque custa mais, e o tipo continua escondido na sala', () => {
  const j = { id: 5, pos: 'M', forca: 40, idade: 17, selo: 'base', contrato: 3 }; assert.ok(C.valor({ ...j, astro: 1 }) > C.valor(j) * 1.15);
  const s = S.novaSala('TESTE', 1e6), V = { 1: 1e6 }; S.entrar(s, 'A', 'x'); S.pedir(s, 1, 'paises', [[]], V); S.pedir(s, 1, 'comecar', [], V); Object.assign(s.m.leilao.find(x => x.selo === 'base'), { astro: 'Zidane', nome: 'Zidaninho' });
  const x = S.verPara(s, 1, V).m.leilao.find(x => x.nome === 'Zidaninho'); assert.ok(x && x.tipo === undefined && x.teto === undefined);
});
test('nome de craque: em inho, como sobrenome de um nome brasileiro ou com Júnior e Neto, e a camisa mostra o craque', () => {
  const S = criarSorte(8), a = ASTROS.M.find(a => a.craque === 'Zidane'), l = Array.from({ length: 600 }, () => nomeDeCraque(S, a)), n = { inho: 0, br: 0, jr: 0 };
  for (const x of l) {
    const k = x.nome === 'Zidaninho' ? 'inho' : /^\S+ Zidane$/.test(x.nome) ? 'br' : /^Zidane (Júnior|Neto)$/.test(x.nome) ? 'jr' : null; assert.ok(k, x.nome); n[k]++;
    assert.equal(x.nac, k === 'br' ? 'br' : 'fr'); assert.equal(camisaDeCraque(x.nome, 'Zidane'), k === 'inho' ? null : 'Zidane');
  }
  assert.ok(n.inho > 190 && n.br > 190 && n.jr > 80, JSON.stringify(n)); assert.equal(camisaDeCraque('Cafuzinho', 'Cafu'), null);
  const todos = Object.values(ASTROS).flat(); assert.equal(new Set(todos.map(a => a.craque)).size, todos.length); assert.ok(todos.every(a => a.craque && /inh[oa]/.test(a.inho)));
});
