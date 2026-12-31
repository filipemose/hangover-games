import test from 'node:test'; import assert from 'node:assert/strict';
import { notas, notaDe } from '../motor.js'; import * as S from '../sala.js'; import { quadro } from '../online.js';

function montar(n) {
  const s = S.novaSala('TESTE', 1e6), vistos = {}, w = { agora: 1e6, vistos, s };
  for (let i = 1; i <= n; i++) vistos[S.entrar(s, 'T' + i, 'x').id] = 1e6;
  w.pedir = (id, acao, ...args) => { vistos[id] = w.agora; S.andar(s, w.agora, vistos); return S.pedir(s, id, acao, args, vistos); };
  w.passar = ms => { w.agora += ms; for (const id in vistos) vistos[id] = w.agora; S.andar(s, w.agora, vistos); };
  w.pedir(1, 'paises', []); return w;
}

test('na sala, o campo do adversário é igual ao do juiz, e a troca de um amigo no intervalo só aparece no segundo tempo', () => {
  const w = montar(2); w.pedir(1, 'comecar'); for (const t of w.s.tecnicos) w.pedir(t.id, 'assumir', t.tres[0]);
  const [a, b] = w.s.tecnicos.map(t => t.humano), r = w.s.m.jogos[3][0], ga = r.find(g => g.includes(a)), gb = r.find(g => g.includes(b));
  if (ga !== gb) { const x = ga[0] === a ? 1 : 0; const y = gb.indexOf(b); [ga[x], gb[y]] = [gb[y], ga[x]]; } // os dois se enfrentam
  for (const t of w.s.tecnicos) w.pedir(t.id, 'pronto', true);
  const campo = l => l.campo.map(c => c.j.id).sort((x, y) => x - y).join();
  const ver = () => { const v = S.verPara(w.s, 1, w.vistos), min = S.minutoDe(w.s), eu = v.m.clubes.find(c => c.id === a), g = quadro(v.jogo, min, eu, [], v.m.clubes).find(g => g.meu), k = g.a === a ? 1 : 0; return { lances: g.p.lances, rival: g.p.lados[k], juiz: S.jogos(w.s, min).feitos.find(x => x.a === a || x.b === a).p.lados[k], min }; };
  let vistas = 0; while (S.minutoDe(w.s) < 45) { w.passar(3000); const x = ver(); if (x.min < 45) { assert.equal(campo(x.rival), campo(x.juiz)); vistas++; } } assert.ok(vistas > 5);
  const antes = campo(ver().rival), juiz = ver().juiz, sai = juiz.campo.find(c => c.j.pos !== 'G'), entra = juiz.banco.find(j => j.pos !== 'G');
  assert.deepEqual(w.pedir(2, 'trocar', sai.j.id, entra.id), {});
  const x = ver(); assert.equal(x.min, 45); assert.equal(campo(x.rival), antes); assert.notEqual(campo(x.juiz), antes); assert.ok(!x.lances.some(l => l.tipo === 'troca' && l.id === entra.id));
  while (S.minutoDe(w.s) === 45) w.passar(1000);
  const y = ver(); assert.equal(campo(y.rival), campo(y.juiz)); assert.ok(y.lances.some(l => l.tipo === 'troca' && l.id === entra.id));
});
test('na sala, a nota que a tela calcula para cada jogador em campo é a mesma do juiz', () => {
  const w = montar(1); w.pedir(1, 'comecar'); w.pedir(1, 'assumir', w.s.tecnicos[0].tres[0]); const a = w.s.tecnicos[0].humano; w.pedir(1, 'pronto', true);
  let vistas = 0; while (S.minutoDe(w.s) < 45) {
    w.passar(3000); const v = JSON.parse(JSON.stringify(S.verPara(w.s, 1, w.vistos))), min = S.minutoDe(w.s), g = quadro(v.jogo, min, v.m.clubes.find(c => c.id === a), [], v.m.clubes).find(g => g.meu), p = S.jogos(w.s, min).feitos.find(x => x.a === g.a && x.copa === g.copa).p;
    const juiz = new Map(notas(p).map(n => [n.id, n])), gols = g.p.lados.map(l => l.gols);
    g.p.lados.forEach((l, i) => l.campo.forEach(({ j }) => {
      const conta = k => g.p.lances.filter(x => x.tipo === 'gol' && x[k] === j.id).length, n = notaDe(g.nota, min, gols, i, j, { gols: conta('id'), passes: conta('passe') });
      assert.ok(Math.abs(n - juiz.get(j.id).nota) < 1e-9, `${j.nome} ${n} ${juiz.get(j.id).nota}`); vistas++;
    }));
  }
  assert.ok(vistas > 100);
});
