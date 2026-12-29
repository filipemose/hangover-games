// node --test truco/
import test from 'node:test'; import assert from 'node:assert/strict';
import * as R from './regras.js'; import { decidir } from './robos.js';
const c = t => R.VALORES.indexOf(t.slice(0, -1)) * 4 + 'oehp'.indexOf(t.at(-1));   // o ouros, e espadas, h copas, p paus
const mesa = (versao, vira, maos, pontos = [0, 0]) => {
  const J = R.novoJogo(versao); J.pontos = pontos; const usadas = maos.flat().map(c);
  R.darCartas(J, [...usadas, ...(vira ? [c(vira)] : [])]); return J;               // pé 0, começa o lugar 1
};
const jogar = (J, ...l) => l.forEach(x => { if (x === '/') return assert(R.continuar(J)); const [s, i, f] = x; assert(R.agir(J, s, { t: 'carta', i, f }), 'jogada ' + x); });

test('ordem das cartas e manilhas', () => {
  const o = ['4o', '5o', '6o', '7e', 'Qo', 'Jo', 'Ko', 'Ao', '2o', '3o'].map(c);
  for (let i = 1; i < o.length; i++) assert(R.forca(o[i], c('4h')) > R.forca(o[i - 1], c('4h')) || i === 2 || i === 1);
  assert.deepEqual(['4p', '7h', 'Ae', '7o', '3p'].map(x => R.forca(c(x), null)), [103, 102, 101, 100, 9]);
  assert.deepEqual(['5p', '5h', '5e', '5o'].map(x => R.forca(c(x), c('4o'))), [103, 102, 101, 100]);
  assert.equal(R.forca(c('4p'), c('3o')), 103, 'depois do 3 vem o 4'); assert.equal(R.forca(c('Jp'), c('Qo')), 103, 'depois da dama vem o valete');
});
test('baralho de cada versão', () => {
  assert.equal(R.embaralhar('paulista').length, 40);
  const m = new Set(R.embaralhar('mineiro')); assert.equal(m.size, 27);
  assert.deepEqual([...m].filter(x => x >> 2 < 4).sort((a, b) => a - b), ['4p', '7o', '7h'].map(c));
});
test('resultado das vazas', () => {
  for (const [v, r] of [[[0], null], [[0, 0], 0], [[0, 1], null], [[0, 1, 1], 1], [[-1, 1], 1], [[1, -1], 1], [[0, 1, -1], 0], [[-1, -1], null], [[-1, -1, 0], 0], [[-1, -1, -1], -1]]) assert.equal(R.resultado(v), r, String(v));
});
test('mão simples: quem ganha a vaza sai na próxima', () => {
  const J = mesa('paulista', '4o', [['3o', '6o', '7o'], ['Ko', 'Qo', 'Jo'], ['5p', '5h', '6e'], ['Ke', 'Qe', 'Je']]);
  assert.equal(J.m.vez, 1); assert(!R.agir(J, 0, { t: 'carta', i: 0 }), 'fora da vez');
  jogar(J, [1, 0], [2, 0], [3, 0], [0, 1]); assert.equal(J.m.vez, 2); jogar(J, '/', [2, 1], [3, 1], [0, 0], [1, 1], '/');
  assert.deepEqual(J.m.fim, { t: 0, p: 1, por: 'vazas' }); assert.deepEqual(J.pontos, [1, 0]);
});
test('empate: a carta igual da outra dupla amarra, a da mesma dupla não', () => {
  const J = mesa('paulista', '4o', [['6o', '6e', '6h'], ['3o', 'Qo', 'Jo'], ['3e', '2h', '7e'], ['Ke', 'Qe', 'Je']]);
  jogar(J, [1, 0], [2, 0], [3, 0], [0, 0]); assert.deepEqual(J.m.vazas, [-1]); assert.equal(J.m.vez, 1, 'torna quem empatou primeiro');
  jogar(J, '/', [1, 1], [2, 1], [3, 1], [0, 1], '/'); assert.equal(J.m.fim.t, 0);
  const K = mesa('mineiro', null, [['3o', '6e', '6h'], ['Ko', 'Qo', 'Jo'], ['3e', '2h', '7e'], ['Ke', 'Qe', 'Je']]);
  jogar(K, [1, 0], [2, 0], [3, 0], [0, 0]); assert.deepEqual(K.m.vazas, [0]);
});
test('carta coberta: só da segunda vaza em diante e nunca ganha', () => {
  const J = mesa('mineiro', null, [['4p', '6e', '6h'], ['7h', 'Qo', 'Jo'], ['5e', '4h', '5o'], ['Ke', 'Qe', 'Je']]);
  assert(!R.agir(J, 1, { t: 'carta', i: 0, f: true })); jogar(J, [1, 1], [2, 0], [3, 0], [0, 0], '/', [0, 1], [1, 0, true], [2, 1], [3, 1]);
  assert.equal(J.m.mesa[1].c, null); assert.equal(J.m.levou, 3);
});
test('pedidos: valores, quem pode aumentar e correr', () => {
  for (const [v, vale] of [['paulista', [1, 3, 6, 9, 12]], ['mineiro', [1, 3, 6, 9, 12]]]) {
    const n = () => { const J = R.novoJogo(v); return R.darCartas(J); };
    let J = n(); assert(!R.agir(J, 2, { t: 'pede' }), 'fora da vez'); assert(R.agir(J, 1, { t: 'pede' })); assert(!R.agir(J, 1, { t: 'carta', i: 0 })); assert(!R.agir(J, 3, { t: 'aceita' }), 'parceiro de quem pediu');
    R.agir(J, 0, { t: 'corre' }); assert.deepEqual(J.pontos, [0, vale[0]]);
    J = n(); R.agir(J, 1, { t: 'pede' }); R.agir(J, 2, { t: 'aceita' }); assert.equal(R.vale(J), vale[1]); assert(!R.podePedir(J, 1)); R.agir(J, 1, { t: 'carta', i: 0 }); assert(R.podePedir(J, 2), 'quem aceitou pode aumentar');
    J = n(); R.agir(J, 1, { t: 'pede' }); R.agir(J, 2, { t: 'pede' }); R.agir(J, 3, { t: 'pede' }); R.agir(J, 0, { t: 'pede' }); assert(!R.podePedir(J, 1)); R.agir(J, 3, { t: 'corre' }); assert.deepEqual(J.pontos, [vale[3], 0]);
  }
});
test('mão de onze e mão de ferro', () => {
  let J = R.novoJogo('paulista'); J.pontos = [11, 5]; R.darCartas(J); assert.equal(J.m.fase, 'especial'); assert(!R.agir(J, 1, { t: 'aceita' })); assert(R.agir(J, 2, { t: 'aceita' })); assert.equal(R.vale(J), 3); assert(!R.podePedir(J, J.m.vez));
  J = R.novoJogo('paulista'); J.pontos = [11, 5]; R.darCartas(J); R.agir(J, 0, { t: 'corre' }); assert.deepEqual(J.pontos, [11, 6]);
  J = R.novoJogo('mineiro'); J.pontos = [4, 11]; R.darCartas(J); assert.equal(J.m.esp, 1); assert.equal(R.vale(J), 3); R.agir(J, 1, { t: 'corre' }); assert.deepEqual(J.pontos, [5, 11]);
  J = R.novoJogo('paulista'); J.pontos = [11, 11]; R.darCartas(J); assert(J.m.ferro && J.m.cega && J.m.fase === 'jogar' && !R.podePedir(J, 1));
  J = R.novoJogo('mineiro'); J.pontos = [10, 10]; R.darCartas(J); assert(!J.m.ferro && J.m.fase === 'jogar', 'não existe mão de dez');
  J = R.novoJogo('mineiro'); J.pontos = [11, 11]; R.darCartas(J); assert(J.m.ferro && J.m.cega);
});
test('robôs terminam partidas inteiras, sem jogada inválida', () => {
  for (const v of ['paulista', 'mineiro']) for (let k = 0; k < 12; k++) {
    const J = R.novoJogo(v); let n = 0;
    while (R.vencedor(J) < 0) {
      R.darCartas(J); assert.equal(new Set(J.maos.flat()).size, 12); assert(J.maos.flat().every(x => R.baralhoDe(v).includes(x)));
      while (J.m.fase !== 'fim') {
        assert(n++ < 5000);
        if (J.m.fase === 'vaza') { R.continuar(J); continue; }
        const s = J.m.fase === 'jogar' ? J.m.vez : J.m.fase === 'especial' ? J.m.esp : (J.m.pedido.s + 1) % 4;
        assert(R.agir(J, s, decidir(J, s)), 'robô jogou errado');
      }
    }
  }
});
