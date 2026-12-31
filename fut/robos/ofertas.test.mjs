import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../carreira.js';
import { TIMES } from '../times.js';
import { criarSorte } from '../sorte.js';
import { OFERTA } from '../regras.js';
import { clubeDe, divisao } from '../temporada.js';

const serie = i => TIMES[i][2], br = i => TIMES[i][1] === 'Brasil';
test('só o Brasil: uma série em cada divisão, e o mais fraco de cada uma começa uma abaixo', () => {
  for (let s = 1; s < 20; s++) {
    const { div, fora } = C.sortearTimes(criarSorte(s), ['Brasil']);
    assert.deepEqual(div.map(d => d.length), [19, 20, 20, 20]); assert.equal(new Set([...div.flat(), ...fora]).size, 126);
    assert.ok([...div.flat(), ...fora].every(br)); assert.ok(fora.every(i => serie(i) === 4));
    div.forEach((l, d) => assert.deepEqual(l.filter(i => serie(i) !== d + 1).map(serie), d ? [d] : []));
  }
});
test('com outros países, as Séries C e D não entram, nem na virada', () => {
  for (const P of [C.PAISES, ['Brasil', 'Itália'], ['Portugal']]) { const { div, fora } = C.sortearTimes(criarSorte(5), P); assert.ok([...div.flat(), ...fora].every(i => serie(i) < 3)); }
  const antiga = C.novaCarreira('T', 3, ['Brasil', 'Inglaterra']); assert.ok(!antiga.series);
});
test('só o Brasil: quem fecha as portas dá lugar a outro da Série D', () => {
  const m = C.novaCarreira('T', 3, ['Brasil']); assert.ok(m.series && m.clubes.every(c => c.hangover || c.pais === 'Brasil'));
  const x = C.carregar(C.salvar(m)), novo = x.reserva(divisao(x, 4)[0], x); assert.ok(TIMES.some(t => t[0] === novo.nome && t[1] === 'Brasil' && t[2] === 4));
});

// Uma carreira em que todo mundo já está há mais de uma temporada no clube.
const pronta = s => { const m = C.novaCarreira('T', s, ['Brasil']); m.rodada = 8; for (const j of C.eu(m).elenco) j.contrato = 3; return m; };
const chamar = m => { for (let i = 0; i < 400; i++) { const P = C.proposta(m); if (P) return P; } return null; };
test('proposta: sempre acima da venda na hora, por titular, de clube robô, e no máximo duas por temporada', () => {
  let n = 0;
  for (let s = 1; s < 25; s++) {
    const m = pronta(s), c = C.eu(m); let k = 0;
    for (let P; (P = chamar(m)); k++) {
      const j = c.elenco.find(j => j.id === P.id), clube = clubeDe(m, P.clube);
      assert.ok(P.v > C.preco(j, 'venda') && P.v <= C.preco(j, 'venda') * OFERTA.paga[1] * 1.05 + 1000); assert.ok(c.tatica.titulares.includes(j.id) && !clube.humano && clube.div >= c.div - 1 && clube.div <= c.div); n++;
    }
    assert.ok(k <= OFERTA.porAno);
  }
  assert.ok(n > 15, String(n));
});
test('aceitar leva o jogador e paga uma vez; trazer de volta custa pelo menos o mesmo; recusar não muda nada', () => {
  let feitos = 0;
  for (let s = 1; s < 25; s++) {
    const m = pronta(s), c = C.eu(m), P = chamar(m); if (!P) continue; feitos++;
    const caixa = c.fin.caixa, n = c.elenco.length, k = clubeDe(m, P.clube), nk = k.elenco.length, j = c.elenco.find(j => j.id === P.id);
    assert.ok(C.responderProposta(m, P, 'recusar').fim); assert.deepEqual([c.fin.caixa, c.elenco.length], [caixa, n]);
    assert.ok(C.responderProposta(m, P, 'aceitar').fim);
    assert.deepEqual([c.fin.caixa, c.elenco.length, k.elenco.length], [caixa + P.v, n - 1, nk]); assert.ok(k.elenco.includes(j) && !c.tatica.titulares.includes(j.id));
    assert.ok(C.custo(m, j, 'compra') >= P.v);
    C.responderProposta(m, P, 'aceitar'); assert.equal(c.fin.caixa, caixa + P.v);
  }
  assert.ok(feitos > 10);
});
test('pedir mais: o clube topa e a venda sai na hora por 10% a mais, ou a proposta acaba', () => {
  let sim = 0, nao = 0;
  for (let s = 1; s < 60; s++) {
    const m = pronta(s), c = C.eu(m), P = chamar(m); if (!P) continue;
    const caixa = c.fin.caixa, Q = C.responderProposta(m, P, 'pedir'), foi = !c.elenco.some(j => j.id === P.id); assert.ok(Q.fim);
    assert.equal(c.fin.caixa, caixa + (foi ? C.pedido(P) : 0)); assert.ok(C.pedido(P) > P.v && C.pedido(P) <= P.v * 1.1 + 500); foi ? sim++ : nao++;
  }
  assert.ok(sim > 5 && nao > 5, `${sim} ${nao}`);
});
