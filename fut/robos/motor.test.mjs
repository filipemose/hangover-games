import test from 'node:test';
import assert from 'node:assert/strict';
import { criarPartida, jogar, penaltis } from '../motor.js';
import { criarSorte } from '../sorte.js';

test('disputa de pênaltis: as cobranças batem com o placar e alternam os lados', () => {
  for (let s = 1; s < 400; s++) {
    const time = () => ({ escalacao: ['G', 'D', 'D', 'D', 'D', 'M', 'M', 'M', 'A', 'A', 'A'].map((pos, i) => ({ id: i + 1, nome: 'J' + i, pos, forca: 50, idade: 25, falta: 50, penalti: 50, lesao: 0 })), banco: [], postura: 'normal' });
    const p = jogar(criarPartida(time(), time(), criarSorte(s), { neutro: true })), r = penaltis(p);
    assert.deepEqual([0, 1].map(i => p.cobrancas.filter(c => c[0] === i && c[2]).length), r); assert.notEqual(r[0], r[1]);
    p.cobrancas.forEach((c, k) => assert.equal(c[0], k % 2));
  }
});
