// node --test fut/robos/
import test from 'node:test';
import assert from 'node:assert/strict';
import { criarSorte } from '../sorte.js';
import { criarPartida, jogar, minuto, trocar, notas, penaltis } from '../motor.js';
import { arrumarMando, tabela, escalar, revisar, criarMundo, jogarTemporada, folha } from '../temporada.js';
import { FORMACOES, ELENCO, MINIMO_ROBO } from '../regras.js';
import { criarHangover } from '../hangover.js';
import { elenco, jovem, onze, jogador } from './base.js';

const time = (S, o) => { const e = elenco(S, 60, 18); return { ...escalar(e), ...o }; };
const conta = (l, p) => l.filter(j => j.pos === p).length;

test('a mesma semente repete a partida', () => {
  const faz = () => { const S = criarSorte(9); return jogar(criarPartida(time(S), time(S), S)).lances.map(l => [l.minuto, l.tipo, l.lado]); };
  assert.deepEqual(faz(), faz());
});
test('5 trocas em 3 paradas, e o intervalo não conta', () => {
  const S = criarSorte(1), p = criarPartida(time(S, { robo: false }), time(S), S), l = p.lados[0];
  const troca = () => { const j = l.banco.find(j => j.pos !== 'G' && l.campo.some(c => c.j.pos === j.pos)); return trocar(p, 0, l.campo.find(c => c.j.pos === j.pos).j.id, j.id); };
  const ate = m => { while (p.minuto < m) minuto(p); };
  ate(10); assert.equal(troca(), null);
  ate(20); assert.equal(troca(), null);
  ate(45); assert.equal(troca(), null); assert.equal(l.paradas, 2);
  ate(60); assert.equal(troca(), null);
  ate(61); assert.equal(troca(), 'acabaram as paradas');
  p.minuto = 60; assert.equal(troca(), null); assert.equal(troca(), 'acabaram as trocas');
});
test('quem saiu não volta, e goleiro só troca com goleiro', () => {
  const S = criarSorte(2), p = criarPartida(time(S, { robo: false }), time(S), S), l = p.lados[0];
  const a = l.campo.find(c => c.j.pos === 'D').j, b = l.banco.find(j => j.pos === 'D');
  assert.equal(trocar(p, 0, l.campo[0].j.id, b.id), 'goleiro só troca com goleiro');
  assert.equal(trocar(p, 0, a.id, b.id), null);
  assert.equal(trocar(p, 0, b.id, a.id), 'jogador indisponível');
});
test('sem formação possível, entram os 11, cada um na sua posição', () => {
  const S = criarSorte(3), l = [['G', 2], ['D', 3], ['M', 2], ['A', 5]].flatMap(([p, n]) => Array.from({ length: n }, () => jogador(S, p, 60)));
  const e = escalar(l).escalacao;
  assert.equal(e.length, 11);
  assert.deepEqual(['G', 'D', 'M', 'A'].map(p => conta(e, p)), [1, 3, 2, 5]);
  const forte = criarPartida({ escalacao: onze(S, '4-4-2', 60), banco: [] }, { escalacao: onze(S, '4-4-2', 60), banco: [] }, S);
  const torto = criarPartida({ escalacao: onze(S, '3-2-5', 60), banco: [] }, { escalacao: onze(S, '4-4-2', 60), banco: [] }, S);
  assert.ok(torto.setores[0].k < forte.setores[0].k);
});
test('machucado só joga se faltar gente, e suspenso nunca', () => {
  const S = criarSorte(4), l = elenco(S, 60, 16);
  const m = l.find(j => j.pos === 'D'); m.lesao = 2; m.forca = 70;
  const s = l.find(j => j.pos === 'M'); s.suspenso = 1; s.forca = 88;
  const e = escalar(l).escalacao;
  assert.ok(!e.includes(m) && !e.includes(s));
  const curto = elenco(S, 60, 12), f = curto.find(j => j.pos === 'D'); f.lesao = 2;
  assert.ok(escalar(curto).escalacao.includes(f));
});
test('goleiro não é expulso, e as notas usam minutos em campo', () => {
  const S = criarSorte(5);
  for (let i = 0; i < 400; i++) {
    const p = jogar(criarPartida(time(S), time(S), S));
    for (const l of p.lados) assert.equal(l.campo.filter(c => c.j.pos === 'G').length, 1);
    for (const n of notas(p)) assert.ok(n.minutos >= 0 && n.minutos <= 90 && n.nota >= 0 && n.nota <= 10);
  }
});
test('a nota do intervalo não mexe na partida, e a do fim só muda pelo que aconteceu', () => {
  const S0 = criarSorte(21), times = [time(S0), time(S0)], faz = olha => { const S = criarSorte(22), p = criarPartida(...structuredClone(times), S); let meio; while (minuto(p)) if (p.minuto === 45 && olha) { meio = notas(p); assert.deepEqual(notas(p), meio); } return { p, meio, fim: notas(p) }; };
  const a = faz(true), b = faz(false); assert.deepEqual(a.p.lances, b.p.lances); assert.deepEqual(a.fim, b.fim);
  assert.ok(a.meio.length >= 22); for (const n of a.meio) assert.ok(Math.abs(n.nota - a.fim.find(x => x.id === n.id).nota) < 3.5);
});
test('banco sempre cai, menos do que quem joga mal, e a força respeita o limite', () => {
  const S = criarSorte(6), faz = notas => { let s = 0; for (let i = 0; i < 500; i++) s += revisar({ pos: 'D', forca: 60, teto: 70, saldo: 0, lesao: 0, notas: [...notas] }, S); return s / 500; };
  assert.equal(faz([]), -1);
  assert.ok(faz([4, 4, 4]) < -2);
  assert.ok(faz([8, 8, 8]) > 0.5);
  const sobe = f => { let n = 0; for (let i = 0; i < 2000; i++) n += revisar({ pos: 'D', forca: f, teto: 99, saldo: 0, lesao: 0, notas: [8] }, S) > 0; return n; };
  assert.ok(sobe(85) < sobe(50));
  const j = { pos: 'A', forca: 69, teto: 70, saldo: 0, lesao: 0, notas: [9] }; revisar(j, S); assert.ok(j.forca <= 70);
});
test('pênaltis sempre têm vencedor', () => {
  const S = criarSorte(7), p = jogar(criarPartida(time(S), time(S), S));
  for (let i = 0; i < 1000; i++) { const [a, b] = penaltis(p); assert.notEqual(a, b); assert.ok(a <= 30 && b <= 30); }
});
test('temporadas: 4 divisões de 20, 4 sobem, 4 caem, 4 somem e elencos válidos', () => {
  const S = criarSorte(8); let id = 0;
  const novo = (d, n) => ({ id: ++id, div: d, elenco: elenco(S, n) });
  const m = criarMundo(Array.from({ length: 80 }, (_, i) => novo(1 + Math.floor(i / 20), 72 - i * 0.45)), S, { reserva: () => novo(4, 40), jovem: jovem(S) });
  for (let a = 0; a < 6; a++) {
    const antes = new Map(m.clubes.map(c => [c.id, c.div])), r = jogarTemporada(m);
    assert.equal(r.placares.length, 760);
    for (const d of [1, 2, 3, 4]) {
      const l = m.clubes.filter(c => c.div === d);
      assert.equal(l.length, 20);
      if (d < 4) assert.equal(l.filter(c => antes.get(c.id) === d + 1).length, 4);
    }
    assert.equal(r.sumiram.length, 4);
    for (const c of m.clubes) {
      assert.ok(c.elenco.length >= ELENCO.min && c.elenco.length <= ELENCO.max, `elenco com ${c.elenco.length}`);
      for (const p in MINIMO_ROBO) assert.ok(conta(c.elenco, p) >= MINIMO_ROBO[p]);
      assert.ok(FORMACOES.length === 8 && folha(c.elenco) > 0);
    }
    const ids = m.clubes.flatMap(c => c.elenco.map(j => j.id)); assert.equal(new Set(ids).size, ids.length);
  }
});
test('Hangover: 18 nomes, mesma força, selos certos e qualquer formação possível', () => {
  const times = [1, 2, 3].map(s => criarHangover(criarSorte(s), 69.6));
  for (const l of times) {
    assert.equal(new Set(l.map(j => j.nome)).size, 18);
    assert.equal(new Set(l.map(j => j.numero)).size, 18);
    assert.ok(l.every(j => j.forca === 70));
    assert.ok(l.every(j => j.idade >= 18 && j.idade <= 22 && j.selo !== 'base'));
    assert.deepEqual(['craque', 'acima', 'promessa'].map(k => l.filter(j => j.selo === k).length), [0, 5, 4]);
    for (const f of FORMACOES) f.split('-').forEach((n, i) => assert.ok(conta(l, 'DMA'[i]) >= +n));
    assert.ok(l.filter(j => j.pos === 'G').every(j => [1, 12].includes(j.numero)));
  }
  assert.notDeepEqual(times[0].map(j => j.nome), times[1].map(j => j.nome));
});
test('tabela: 9 ou 10 jogos em casa, no máximo duas rodadas seguidas fora, e carreira antiga é corrigida', () => {
  const times = Array.from({ length: 20 }, (_, i) => i + 1), t = tabela(times), pares = new Set();
  const casa = id => t.map(r => r.some(g => g[0] === id));
  for (const r of t) { assert.equal(new Set(r.flat()).size, 20); for (const g of r) pares.add([...g].sort((a, b) => a - b).join()); }
  assert.equal(pares.size, 190);
  for (const id of times) { const c = casa(id), n = c.filter(Boolean).length; assert.ok(n === 9 || n === 10); assert.ok(!/000|111/.test(c.map(Number).join(''))); }
  // Tabela antiga: o time 1 sempre fora. A partir da rodada 7, tem que mandar jogos.
  const velha = t.map(r => r.map(([a, b]) => (a === 1 ? [b, a] : [a, b]))), m = { jogos: [velha], rodada: 7 };
  arrumarMando(m);
  assert.equal(velha.slice(0, 7).flat().filter(g => g[0] === 1).length, 0);
  assert.ok(velha.slice(7).flat().filter(g => g[0] === 1).length >= 8);
});

test('a tela do resultado mostra a nota de quem jogou, e só de quem jogou', async () => {
  const T = await import('../temporada.js'), C = await import('../carreira.js');
  const m = C.novaCarreira('Ana', 5); const d = T.proximaData(m);
  const feitos = d.jogos.map(g => ({ ...g, p: jogar(T.criarJogo(m, T.clubeDe(m, g.a), T.clubeDe(m, g.b), d.copa)) }));
  T.fecharData(m, d, feitos);
  for (const f of feitos) {
    const l = T.notasDoJogo(f.p);
    l.forEach((x, i) => { assert.ok(x.length >= 11); for (const n of x) { const j = T.clubeDe(m, i ? f.b : f.a).elenco.find(j => j.id === n.id); assert.ok(n.nota >= 0 && n.nota <= 10); if (j.jogos) assert.ok(Math.abs(T.media(j) - n.nota) < 0.06); } });
    assert.equal(l.flat().reduce((s, n) => s + n.gols, 0), f.p.lados[0].gols + f.p.lados[1].gols - (f.p.contra || 0));
  }
  assert.equal(T.media({ ano: [0, 0] }), null);
});
