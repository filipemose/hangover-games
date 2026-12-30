// Assistências.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../carreira.js';
import { jogar } from '../motor.js';
import { criarJogo, divisao, encerrarPartida, notasDoJogo } from '../temporada.js';

test('assistência: só em gol de jogada e nunca de quem fez o gol; conta por disputa, nas notas, nos garçons e no histórico', () => {
  const m = C.novaCarreira('x', 6); let tela = 0, gols = 0;
  for (let r = 0; r < 8; r++) for (const d of [1, 4]) {
    const l = m.sorte.embaralhar(divisao(m, d));
    for (let i = 0; i < 20; i += 2) {
      const p = jogar(criarJogo(m, l[i], l[i + 1])), g = p.lances.filter(x => x.tipo === 'gol'); gols += g.length;
      for (const x of g) if (x.passe) { assert.equal(x.de, 'jogada'); assert.notEqual(x.passe, x.id); assert.ok([...p.lados[x.lado].campo, ...p.lados[x.lado].sairam].some(c => c.j.id === x.passe)); }
      encerrarPartida(m, l[i], l[i + 1], p);
      const n = notasDoJogo(p).flat().reduce((s, x) => s + x.passes, 0); assert.equal(n, g.filter(x => x.passe).length); tela += n;
    }
  }
  assert.ok(tela / gols > 0.5 && tela / gols < 0.8, `${tela / gols}`);
  const g = [...C.garcons(m, 1), ...C.garcons(m, 4)]; assert.equal(g.reduce((s, x) => s + x.gols, 0), tela);
  assert.equal(g.reduce((s, x) => s + C.passesDe(x.j), 0), tela); assert.ok(g[0].gols >= g[1].gols); assert.equal(C.garcons(m, 'c1').length, 0);
});
test('histórico de antes das assistências continua abrindo, com zero', () => {
  const m = C.novaCarreira('x', 6), j = { hist: ['1 1 4 19 8 2 63 50 0', '2 1 4 19 8 2 63 50 0 7'] };
  assert.deepEqual(C.historicoDe(m, j).map(x => x.passes), [0, 7]);
});
