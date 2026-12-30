import test from 'node:test';
import assert from 'node:assert/strict';
import { bonusCapitao, criarPartida, jogar, penaltis } from '../motor.js';
import { criarSorte } from '../sorte.js';

test('disputa de pênaltis: as cobranças batem com o placar e alternam os lados', () => {
  for (let s = 1; s < 400; s++) {
    const time = () => ({ escalacao: ['G', 'D', 'D', 'D', 'D', 'M', 'M', 'M', 'A', 'A', 'A'].map((pos, i) => ({ id: i + 1, nome: 'J' + i, pos, forca: 50, idade: 25, falta: 50, penalti: 50, lesao: 0 })), banco: [], postura: 'normal' });
    const p = jogar(criarPartida(time(), time(), criarSorte(s), { neutro: true })), r = penaltis(p);
    assert.deepEqual([0, 1].map(i => p.cobrancas.filter(c => c[0] === i && c[2]).length), r); assert.notEqual(r[0], r[1]);
    p.cobrancas.forEach((c, k) => assert.equal(c[0], k % 2));
  }
});
test('xerife e paredão: o rival faz menos gols, e no banco ou apagado não vale', () => {
  const time = (b, selo, pos, fora) => { let k = 0; const l = []; for (const [p, n] of [['G', 1], ['D', 4], ['M', 4], ['A', 2]]) for (let i = 0; i < n; i++) l.push({ id: b + ++k, pos: p, forca: 70, idade: 26, selo: p === pos && !i ? selo : null, ...(p === pos && !i && fora && { apagado: true }), falta: 60, penalti: 60 }); return { escalacao: l, banco: [] }; };
  const rival = (...x) => { const p = criarPartida(time(0, ...x), time(100), criarSorte(1), { neutro: true }); return { chances: p.taxa[1], gols: p.esperado[1], meus: p.esperado[0] }; };
  const nada = rival(), x = rival('xerife', 'D'), g = rival('paredao', 'G'), craque = rival('craque', 'A');
  assert.ok(x.chances / nada.chances > 0.94 && x.chances / nada.chances < 0.96); assert.ok(g.gols / nada.gols > 0.93 && g.gols / nada.gols < 0.95); assert.equal(g.chances, nada.chances);
  assert.deepEqual(rival('xerife', 'D', true), nada); assert.deepEqual(rival('paredao', 'G', true), nada); assert.ok(craque.meus > nada.meus);
  let faz = [0, 0]; for (let s = 0; s < 3000; s++) ['paredao', null].forEach((selo, i) => { faz[i] += penaltis(criarPartida(time(0, selo, 'G'), time(100), criarSorte(s), { neutro: true }))[1]; }); assert.ok(faz[0] < faz[1] * 0.97, faz.join(' '));
});
test('capitão: o bônus cresce com os jogos pelo clube, e a idade não conta', () => {
  assert.equal(bonusCapitao({ idade: 38 }), 0.005); assert.ok(bonusCapitao({ idade: 19, noClube: 30 }) > bonusCapitao({ idade: 38, noClube: 10 })); assert.equal(bonusCapitao({ noClube: 60 }).toFixed(4), '0.0300'); assert.equal(bonusCapitao({ noClube: 300 }), bonusCapitao({ noClube: 60 }));
});
