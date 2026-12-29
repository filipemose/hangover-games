import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../carreira.js';
import { TIMES } from '../times.js';
import { criarSorte } from '../sorte.js';
import { quadro } from '../online.js';

const segunda = (pais, div) => div === 2 && !['Inglaterra', 'Brasil'].includes(pais);
test('segunda divisão só da Inglaterra e do Brasil, no sorteio e entre os que ficam de fora', () => {
  for (const P of [C.PAISES, ['Portugal', 'Espanha'], ['Brasil', 'Itália']]) for (let s = 1; s < 20; s++) {
    const { div, fora } = C.sortearTimes(criarSorte(s), P);
    assert.deepEqual(div.map(d => d.length), [19, 20, 20, 20]);
    assert.ok([...div.flat(), ...fora].every(i => !segunda(TIMES[i][1], TIMES[i][2])));
  }
});
test('carreira salva com o Porto B abre, mas nenhum outro time dessas divisões entra na virada', () => {
  const m = C.novaCarreira('T', 3, ['Brasil', 'Inglaterra']), porto = TIMES.findIndex(t => t[1] === 'Portugal' && t[2] === 2);
  m.clubes[70].nome = TIMES[porto][0]; m.fora = TIMES.map((_, i) => i).filter(i => segunda(TIMES[i][1], TIMES[i][2]));
  const x = C.carregar(C.salvar ? C.salvar(m) : JSON.stringify({ ...m, sorte: m.sorte.estado?.() ?? 1, usados: [...m.usados] }));
  assert.equal(x.clubes[70].nome, TIMES[porto][0]);
  const novo = x.reserva(x.clubes[70], x); assert.ok(!TIMES.some(t => t[0] === novo.nome));
});
test('na sala, a troca e a postura aparecem antes da resposta, sem repetir quando ela chega', () => {
  const elenco = [...'GDDDDMMMMAAGDA'].map((pos, i) => ({ id: i + 1, pos })), time = { id: 7, elenco, tatica: { titulares: elenco.slice(0, 11).map(j => j.id) } };
  const jogo = lances => ({ jogos: [{ a: 7, b: 8, meu: true, posturas: ['normal', 'normal'], lances }] }), troca = { tipo: 'troca', sai: 2, id: 13, minuto: 5 }, ordens = [troca, { tipo: 'postura', v: 'ofensiva' }];
  for (const l of [[], [{ ...troca, lado: 0 }]]) {
    const [{ p }] = quadro(jogo(l), 6, time, ordens), eu = p.lados[0];
    assert.deepEqual([eu.campo.length, eu.trocas, eu.postura, p.lances.length], [11, 1, 'ofensiva', 1]);
    assert.ok(eu.campo.some(c => c.j.id === 13) && !eu.campo.some(c => c.j.id === 2));
  }
});
