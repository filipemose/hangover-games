import test from 'node:test'; import assert from 'node:assert/strict';
import * as C from '../carreira.js'; import * as S from '../sala.js'; import { calendario } from '../regras.js';
import { clubeDe, criarJogo, fecharData, proximaData } from '../temporada.js'; import { jogar } from '../motor.js';
const andar = (m, ate = 99) => { for (let d; m.rodada < ate && (d = proximaData(m));) fecharData(m, d, d.jogos.map(g => ({ ...g, p: jogar(criarJogo(m, clubeDe(m, g.a), clubeDe(m, g.b), d.copa)) }))); };

for (const voltas of [1, 2]) test(`calendário bate com a tabela e com as copas, ${19 * voltas} rodadas`, () => {
  let m = C.novaCarreira('T', 46, ['Brasil'], false, voltas); andar(m, 8 * voltas); m = C.carregar(C.salvar(m)); andar(m);
  for (const c of m.clubes) {
    const l = C.agenda(m, c), liga = l.filter(x => x.r), n = r => liga.filter(x => x.res === r).length;
    assert.equal(liga.length, 19 * voltas); assert.deepEqual([n('V'), n('E'), n('D')], [c.t.v, c.t.e, c.t.d]);
    assert.equal(liga.reduce((s, x) => s + x.gols[0], 0), c.t.gp); assert.equal(liga.reduce((s, x) => s + x.gols[1], 0), c.t.gc);
    const copa = l.filter(x => x.copa !== undefined), campeao = m.copas.some(k => k.vivos[0] === c.id); assert.ok(copa.every(x => x.feito && x.rival !== c.id));
    assert.equal(copa.filter(x => x.res === 'D').length, campeao ? 0 : 1); assert.ok(copa.every((x, i) => (campeao || i < copa.length - 1 ? x.res === 'V' : x.res === 'D')));
  }
  calendario(1);
});
test('calendário no começo, com sorteio à vista, e em carreira que já estava andando', () => {
  const m = C.novaCarreira('T', 46, ['Brasil']), c = C.eu(m); assert.ok(C.agenda(m).every(x => !x.feito));
  andar(m, 3); const d = proximaData(m); assert.ok(d.copa); const g = d.jogos.find(g => g.a === c.id || g.b === c.id), x = C.agenda(m).find(x => x.copa !== undefined);
  if (g) assert.equal(x.rival, g.a === c.id ? g.b : g.a); else assert.equal(x.fase, 1);
  andar(m, 8); delete m.res; m.copas.forEach(k => delete k.feitos); andar(m, 9);
  const l = C.agenda(m).filter(x => x.r && x.feito); assert.equal(l.length, 9); assert.ok(l[8].gols && !l[7].gols && l[7].res && l[4].res && !l[3].res); assert.equal(l.slice(-5).map(x => x.res).join(''), c.t.ult);
  andar(m); assert.ok(C.agenda(m).length >= 20);
});
test('estatísticas: temporada e história batem para quem só jogou aqui, e quem sai continua na história', () => {
  const m = C.novaCarreira('T', 46, ['Brasil']), c = C.eu(m); andar(m);
  const ano = C.numeros(m, c), tudo = new Map(C.numeros(m, c, true).map(x => [+x.id, x]));
  assert.ok(ano.some(x => x.am) && ano.some(x => x.gols));
  for (const x of ano) { const h = tudo.get(x.id); if (!h) { assert.ok(!x.jogos && !x.gols && !x.am); continue; } for (const k of ['jogos', 'gols', 'passes', 'limpos', 'am', 've']) assert.equal(h[k], x[k], k); if (x.nota) assert.ok(Math.abs(h.nota - x.nota) < 0.02); }
  const [sai] = c.elenco.splice(c.elenco.findIndex(j => j.jogos > 5), 1); assert.equal(C.numeros(m, c, true).find(x => +x.id === sai.id).aqui, false);
  C.encerrarAno(m); assert.ok((c.hall || {})[sai.id]); assert.ok(C.hallDaFama(m, c, { temporadas: 0, jogos: 0, titulos: 0, nota: { G: 0, D: 0, M: 0, A: 0 }, G: 0, D: 0, M: 0, A: 0 }).every(h => h.pontos === h.pontos));
});
test('na sala, o calendário e os números chegam a cada pessoa', () => {
  const s = S.novaSala('TESTE', 1e6), V = { 1: 1e6 }; S.entrar(s, 'A', 'x'); S.pedir(s, 1, 'paises', [[]], V); S.pedir(s, 1, 'comecar', [], V);
  const t = s.tecnicos[0]; if (!t.humano) S.pedir(s, 1, 'assumir', [t.tres[0]], V); andar(s.m, 4);
  const v = C.abrirVista(JSON.parse(JSON.stringify(S.verPara(s, 1, V).m))), c = clubeDe(v, t.humano); assert.ok(c); assert.equal(C.agenda(v, c).filter(x => x.r && x.gols).length, 4); assert.ok(C.numeros(v, c, true).length > 10);
});
