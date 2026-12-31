// Mudar a formação no meio do jogo e as melhorias do clube.
import test from 'node:test';
import assert from 'node:assert/strict';
import { criarPartida, formacaoDe, jogar, planejar, trocarVarias } from '../motor.js';
import { criarSorte } from '../sorte.js';
import { ACADEMIA, DINHEIRO, FORMACOES } from '../regras.js';
import { revisar } from '../temporada.js';
import * as C from '../carreira.js';
import { jogador, onze } from './base.js';

const S = criarSorte(3);
const time = (forma, banco) => ({ escalacao: onze(S, forma, 60), banco: banco.split('').map((p, i) => jogador(S, p, 50 + i)), robo: false });
const nova = (forma, banco) => criarPartida(time(forma, banco), time('4-4-2', 'GDMA'), criarSorte(9));

test('o plano leva exatamente à formação, numa parada só', () => {
  for (const de of FORMACOES) for (const para of FORMACOES) {
    const p = nova(de, 'GDDDMMMMAAA'), l = p.lados[0]; p.minuto = 20;
    const n = planejar(l, para, 20);
    if (de === para) { assert.ok(n.atual); continue; }
    assert.equal(n.motivo, null); assert.equal(n.sai.length, n.entra.length);
    assert.equal(trocarVarias(p, 0, n.sai.map((x, i) => [x, n.entra[i]])), null);
    assert.equal(formacaoDe(l.campo), para); assert.equal(l.campo.length, 11); assert.equal(l.trocas, n.sai.length); assert.equal(l.paradas, 1);
  }
});
test('sai o mais fraco, entra o mais forte e o machucado do banco fica por último', () => {
  const p = nova('4-4-2', 'GAA'), l = p.lados[0], [a, b] = l.banco.filter(j => j.pos === 'A'); b.forca = 80; b.lesao = 2; a.forca = 55;
  const fraco = l.campo.find(c => c.j.pos === 'M'); fraco.j.forca = 20;
  assert.deepEqual(planejar(l, '4-3-3', 10), { formacao: '4-3-3', alvo: '4-3-3', sai: [fraco.j.id], entra: [a.id], motivo: null, atual: false });
});
test('motivos: banco, trocas e paradas; pedido errado não muda nada', () => {
  let p = nova('4-4-2', 'GDMA'), l = p.lados[0];
  assert.match(planejar(l, '3-4-3', 5).motivo || '', /^$/); assert.match(planejar(l, '5-3-2', 5).motivo || '', /^$/);
  l.banco = l.banco.filter(j => j.pos !== 'A'); assert.equal(planejar(l, '4-3-3', 5).motivo, 'falta 1 atacante no banco');
  p = nova('4-4-2', 'GDDMMAAA'); l = p.lados[0]; l.trocas = 4; assert.equal(planejar(l, '3-4-3', 5).motivo, null); assert.match(planejar(l, '4-2-4', 5).motivo, /pede 2 trocas, resta 1/);
  const d = l.campo.filter(c => c.j.pos === 'M').map(c => c.j.id), e = l.banco.filter(j => j.pos === 'A').map(j => j.id), antes = l.campo.map(c => c.j.id).join();
  for (const x of [[[d[0], e[0]], [d[1], e[1]]], [[d[0], e[0]], [d[0], e[1]]], [[d[0], 999]], [], [[d[0], l.banco.find(j => j.pos === 'G').id]]]) assert.ok(trocarVarias(p, 0, x));
  assert.equal(l.campo.map(c => c.j.id).join(), antes); assert.equal(l.trocas, 4);
  l.trocas = 3; l.paradas = 3; p.minuto = 60; assert.equal(planejar(l, '4-3-3', 60).motivo, 'acabaram as paradas'); assert.equal(trocarVarias(p, 0, [[d[0], e[0]]]), 'acabaram as paradas');
  p.minuto = 45; assert.equal(planejar(l, '4-3-3', 45).motivo, null);
});
test('com expulso, a formação perde uma vaga, de preferência no ataque', () => {
  const p = nova('4-4-2', 'GDDMMAA'), l = p.lados[0];
  l.campo.splice(l.campo.findIndex(c => c.j.pos === 'D'), 1); // 3-4-2
  assert.equal(planejar(l, '4-4-2', 30).sai.length, 0); assert.ok(planejar(l, '4-4-2', 30).atual);
  const n = planejar(l, '5-3-2', 30); assert.equal(n.alvo, '4-3-2'); assert.equal(n.sai.length, 1);
  for (const f of FORMACOES) { const x = planejar(l, f, 30); assert.equal(x.alvo.split('-').reduce((a, b) => a + +b, 0), 9); }
});
test('departamento médico: menos lesões e volta mais rápida', () => {
  const mede = medico => { let n = 0, r = 0; for (let i = 0; i < 6000; i++) { const p = jogar(criarPartida({ ...time('4-4-2', 'GDMA'), medico }, { ...time('4-4-2', 'GDMA'), medico }, criarSorte(i))); n += p.lesoes.length; for (const x of p.lesoes) r += x.rodadas; } return [n, r / n]; };
  const [n0, r0] = mede(0), [n5, r5] = mede(5);
  assert.ok(Math.abs(n5 / n0 - 0.5) < 0.06, `${n0} ${n5}`); assert.ok(r5 < r0 * 0.7, `${r0} ${r5}`);
});
test('academia: o garoto cresce mais, sem passar do teto', () => {
  const ano = (n, joga, teto) => { const R = criarSorte(5); let s = 0; for (let i = 0; i < 3000; i++) { const j = { id: i, idade: 18, selo: 'base', pos: 'M', forca: 40, teto, saldo: 0, notas: [], lesao: 0 }; for (let k = 0; k < 5; k++) { if (joga) j.notas = [6]; revisar(j, R, n); } assert.ok(j.forca <= teto); s += j.forca - 40; } return s / 3000; };
  const v = [ano(0, 0, 90), ano(5, 0, 90), ano(0, 1, 90), ano(5, 1, 90)]; console.log('garoto por ano: banco', v[0], v[1], 'jogando', v[2], v[3]);
  assert.ok(v[1] > v[0] + 1 && v[3] > v[2] + 1 && v[3] <= 6 + ACADEMIA.limite * 5); assert.ok(ano(5, 1, 42) <= 2);
});
test('academia: vale para todos até a idade dela, com selo da base ou sem', () => {
  const ano = (n, idade, id) => { const R = criarSorte(7); let s = 0; for (let i = 0; i < 3000; i++) { const j = { id: id || i, idade, selo: null, pos: 'M', forca: 50, teto: 90, saldo: 0, notas: [], lesao: 0 }; for (let k = 0; k < 5; k++) { j.notas = [6]; revisar(j, R, n); } s += j.forca - 50; } return s / 3000; };
  assert.ok(ano(5, ACADEMIA.ate) > ano(0, ACADEMIA.ate) + 1); assert.equal(ano(5, ACADEMIA.ate + 1), ano(0, ACADEMIA.ate + 1));
  assert.ok(ano(5, 20, 'hangover-Fulano') > ano(0, 20) + 1, 'jogador do Hangover tem id de texto');
});
test('melhorias: preço do estádio, valem na hora, 5 níveis, e ficam no clube', () => {
  const m = C.novaCarreira('x', 4, null), c = C.eu(m); c.fin.caixa = 1e9;
  assert.equal(C.custoMelhoria(c, 'medico'), C.custoObra(c)); assert.ok(C.melhorar(c, 'toString'));
  for (let n = 1; n <= DINHEIRO.niveis; n++) {
    const v = C.custoMelhoria(c, 'medico'), antes = c.fin.caixa; assert.equal(C.melhorar(c, 'medico'), null); assert.equal(c.fin.caixa, antes - v);
    assert.equal(C.nivelDe(c, 'medico'), n); if (n === DINHEIRO.niveis) break;
    if (n === 1) { assert.equal(C.ampliar(c), null); assert.equal(C.melhorar(c, 'academia'), null); } // cada uma com a própria espera
    C.fecharCaixa(m, { copa: 1 }, null); assert.equal(C.esperaMelhoria(c, 'medico'), DINHEIRO.obra.espera);
    for (let r = 0; r < DINHEIRO.obra.espera; r++) { assert.ok(C.melhorar(c, 'medico')); C.fecharCaixa(m, { copa: false }, null); }
  }
  assert.equal(C.melhorar(c, 'medico'), 'Já está no nível máximo'); assert.equal(C.nivelDe(c, 'academia'), 1);
  assert.equal(C.nivelDe(C.eu(C.carregar(C.salvar(m))), 'medico'), 5);
  // Jogo salvo com obras da versão antiga: tudo é entregue ao abrir, uma vez só.
  const l = c.fin.lugares; Object.assign(c.fin, { obra: 3, obraDe: 1000, fazendo: { academia: 2 } });
  const v = C.eu(C.carregar(C.salvar(C.carregar(C.salvar(m))))); assert.equal(v.fin.lugares, l + 1000); assert.equal(C.nivelDe(v, 'academia'), 2); assert.equal(v.fin.obra, undefined);
});
