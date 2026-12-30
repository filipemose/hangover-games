// As janelas do meio do jogo (pênalti e lesão) e o cargo garantido de quem assume um time com a temporada andando.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../sala.js';
import * as C from '../carreira.js';
import { cobrar, criarPartida, jogar, minuto } from '../motor.js';
import { classificar, clubeDe, divisao } from '../temporada.js';
import { criarSorte } from '../sorte.js';
import { jogador, onze } from './base.js';
import { montar } from './sala.test.mjs';

const R = criarSorte(3), time = () => ({ escalacao: onze(R, '4-4-2', 60), banco: ['G', 'D', 'M', 'A'].map(p => jogador(R, p, 50)), robo: false });

test('jogo sozinho: a partida espera a escolha, e quem foi escolhido bate', () => {
  let vistos = 0;
  for (let i = 0; i < 80; i++) {
    const p = criarPartida(time(), time(), criarSorte(i)), l = p.lados[0]; l.pergunta = true;
    while (p.minuto < 90) {
      minuto(p); if (p.espera === undefined) continue;
      const x = p.lances.findLast(l => l.tipo === 'penalti'), id = x.podem.at(-1), n = p.lances.length; vistos++;
      assert.equal(x.lado, 0); assert.ok(!p.lances.some(l => l.de === 'penalti' && l.minuto === x.minuto && l.lado === 0));
      cobrar(p, id); assert.equal(p.lances.length, n + 1); assert.equal(p.lances.at(-1).id, id); assert.equal(p.espera, undefined);
    }
    assert.equal(l.gols, p.lances.filter(x => x.tipo === 'gol' && x.lado === 0).length);
  }
  assert.ok(vistos > 5);
});
test('sem escolha, bate o cobrador do escritório, também no último minuto', () => {
  for (let i = 0; i < 300; i++) { const p = criarPartida(time(), time(), criarSorte(i)); p.lados[0].pergunta = true; jogar(p); assert.equal(p.lances.filter(l => l.tipo === 'penalti').length, p.lances.filter(l => l.de === 'penalti').length); }
});

// Uma sala com duas pessoas, na semente que dá o lance procurado.
function salaCom(tipo, ate = 40) {
  for (let i = 1; i < 400; i++) {
    const w = montar(2); w.pedir(1, 'comecar'); for (const t of w.s.tecnicos) w.pedir(t.id, 'assumir', t.tres[0]);
    for (const t of w.s.tecnicos) w.pedir(t.id, 'pronto', true);
    for (let k = 1; k < 60; k++) {
      w.s.viva.semente = i * 1000 + k;
      for (const t of w.s.tecnicos) { const g = S.jogos(w.s, 90, new Set([t.humano])).feitos[0], lado = g.a === t.humano ? 0 : 1, l = g.p.lances.find(l => l.lado === lado && l.tipo === tipo && l.minuto > 3 && l.minuto < ate); if (l) return { w, t, l, lado, outro: w.s.tecnicos.find(x => x !== t) }; }
    }
  }
}
const chegar = (w, k) => w.passar(Math.ceil(30000 * k / 45) + 100 - (w.s.agora - w.s.viva.inicio));
const meu = (w, t) => S.verPara(w.s, t.id, w.vistos).jogo.jogos.find(g => g.a === t.humano || g.b === t.humano);

test('sala, pênalti: ninguém recebe o resultado antes da escolha; ela vale; o resto da partida não muda', () => {
  const { w, t, l, lado, outro } = salaCom('penalti'), k = l.minuto, penal = g => g.lances.filter(x => x.minuto === k && x.lado === lado && (x.tipo === 'penalti' || x.de === 'penalti'));
  chegar(w, Math.max(1, k - 3)); assert.deepEqual(penal(meu(w, t)).map(x => x.tipo), ['penalti'], 'nem adiantado');
  assert.ok(w.pedir(t.id, 'penalti', k, l.podem[1]).erro, 'antes da hora não');
  chegar(w, k); const v = meu(w, t), x = penal(v)[0]; assert.equal(penal(v).length, 1); assert.ok(x.prazo > w.s.agora && x.podem.length > 5);
  const deFora = S.verPara(w.s, outro.id, w.vistos).jogo.jogos.find(g => g.a === t.humano || g.b === t.humano); assert.deepEqual(penal(deFora).map(x => [x.tipo, x.podem]), [['penalti', undefined]]);
  const resto = g => g.p.lances.filter(x => !(x.minuto === k && x.de === 'penalti')).map(x => [x.minuto, x.lado, x.tipo, x.id]), jogo = () => S.jogos(w.s, 90, new Set([t.humano])).feitos[0], antes = resto(jogo());
  assert.ok(w.pedir(t.id, 'penalti', k, 9e9).erro); assert.ok(w.pedir(outro.id, 'penalti', k, x.podem[2]).erro);
  assert.deepEqual(w.pedir(t.id, 'penalti', k, x.podem[2]), {}); assert.ok(w.pedir(t.id, 'penalti', k, x.podem[3]).erro, 'só uma vez');
  w.s = S.abrirSala(S.guardarSala(w.s));
  assert.equal(penal(meu(w, t)).find(x => x.de === 'penalti').id, x.podem[2]); assert.deepEqual(resto(jogo()), antes);
});
test('sala, pênalti sem resposta: no fim do prazo vale o cobrador do escritório', () => {
  const { w, t, l, lado } = salaCom('penalti'), k = l.minuto; chegar(w, k); w.passar(9500); assert.ok(meu(w, t).lances.find(x => x.tipo === 'penalti' && x.minuto === k && x.lado === lado).prazo);
  w.passar(700); const r = meu(w, t).lances; assert.equal(r.find(x => x.de === 'penalti' && x.minuto === k && x.lado === lado).id, l.id); assert.ok(w.pedir(t.id, 'penalti', k, l.podem[1]).erro);
});
test('sala: pênalti no fim segura a rodada, e mudar a velocidade não reabre nem encurta a escolha', () => {
  let { w, t, l } = salaCom('penalti'); chegar(w, l.minuto); const p = () => meu(w, t).lances.find(x => x.tipo === 'penalti' && x.minuto === l.minuto)?.prazo, antes = p();
  w.pedir(1, 'veloz', 4); assert.equal(p(), antes); w.passar(10500); assert.equal(p(), undefined); if (w.s.fase === 'jogo') { w.pedir(1, 'veloz', 1); assert.equal(p(), undefined); }
  ({ w, t, l } = salaCom('penalti', 91)); for (let i = 0; i < 30 && (!i || l.minuto < 86); i++) ({ w, t, l } = salaCom2(86)); assert.ok(l.minuto >= 86);
  w.passar(75e3 * l.minuto / 90 + 1); while (S.minutoDe(w.s) < l.minuto) w.passar(200); const prazo = p(), { podem } = meu(w, t).lances.find(x => x.tipo === 'penalti' && x.minuto === l.minuto); w.passar(prazo - w.s.agora - 300); assert.equal(w.s.fase, 'jogo'); assert.deepEqual(w.pedir(t.id, 'penalti', l.minuto, podem[4]), {}); w.passar(3000); assert.equal(w.s.fase, 'janela');
});
// Sem lesão no time antes do pênalti: a troca dela mudaria o resto do jogo, e o pênalti poderia nem acontecer.
function salaCom2(min) { const w = montar(1); w.pedir(1, 'comecar'); const t = w.s.tecnicos[0]; w.pedir(1, 'assumir', t.tres[0]); w.pedir(1, 'pronto', true); for (let k = 1; k < 4000; k++) { w.s.viva.semente = k; const g = S.jogos(w.s, 90, new Set([t.humano])).feitos[0], lado = g.a === t.humano ? 0 : 1, l = g.p.lances.find(l => l.lado === lado && l.tipo === 'penalti' && l.minuto >= min); if (l && !g.p.lances.some(x => x.tipo === 'lesao' && x.lado === lado && x.minuto <= l.minuto)) return { w, t, l, lado }; } }

test('sala, lesão: a pessoa troca, deixa em campo ou, no fim do prazo, entra o melhor da posição', () => {
  // sem expulsão no time, que tiraria o machucado de campo por outro motivo
  const nova = () => { for (;;) { const x = salaCom('lesao'); if (clubeDe(x.w.s.m, x.t.humano).elenco.find(j => j.id === x.l.id).pos !== 'G' && !S.jogos(x.w.s, 60, new Set([x.t.humano])).feitos[0].p.lances.some(l => l.tipo === 'vermelho' && l.lado === x.lado)) return x; } };
  const lado = (w, t) => { const g = S.jogos(w.s, S.minutoDe(w.s), new Set([t.humano])).feitos[0]; return g.p.lados[g.a === t.humano ? 0 : 1]; }, dentro = (w, t, id) => lado(w, t).campo.some(c => c.j.id === id);
  let { w, t, l } = nova(); chegar(w, l.minuto); assert.ok(meu(w, t).lances.find(x => x.tipo === 'lesao' && x.id === l.id).prazo);
  const r = lado(w, t).banco.find(j => j.pos !== 'G'); assert.deepEqual(w.pedir(t.id, 'trocar', l.id, r.id), {}); assert.ok(dentro(w, t, r.id)); w.passar(11e3); assert.equal(lado(w, t).trocas, 1);
  ({ w, t, l } = nova()); chegar(w, l.minuto); assert.deepEqual(w.pedir(t.id, 'fica', l.id), {}); assert.equal(meu(w, t).lances.find(x => x.id === l.id && x.tipo === 'lesao').prazo, undefined); w.passar(11e3); assert.ok(dentro(w, t, l.id)); assert.equal(lado(w, t).trocas, 0);
  ({ w, t, l } = nova()); chegar(w, l.minuto); const pos = clubeDe(w.s.m, t.humano).elenco.find(j => j.id === l.id).pos, melhor = lado(w, t).banco.filter(j => j.pos === pos && !j.lesao).sort((a, b) => b.forca - a.forca)[0]; w.passar(9e3); assert.ok(dentro(w, t, l.id)); w.passar(2e3); assert.equal(dentro(w, t, l.id), !melhor); if (melhor) assert.ok(dentro(w, t, melhor.id));
});

test('quem assume no meio da temporada só pode ser demitido na seguinte', () => {
  const m = C.novaCarreira('x', 7, null); assert.equal(C.garantido(m), false);
  m.rodada = 8; const pior = () => { const c = classificar(divisao(m, 3)).at(-1); return c; }; for (const c of m.clubes) c.t.pts = 20 - c.esperado + 5;
  const alvo = divisao(m, 3).find(c => c.esperado === 5); C.assumir(m, alvo.id); assert.ok(C.garantido(m)); alvo.t.pts = 0; assert.equal(pior(), alvo);
  alvo.fin.vermelho = 20; assert.equal(C.avaliar(m), null); alvo.fin.caixa = -1e9; alvo.fin.divida = C.limite(alvo); C.fecharCaixa(m, { copa: false }, null); assert.equal(alvo.fin.vermelho, 0); alvo.t.pts = 99; for (let i = 0; i < 40; i++) assert.equal(C.avaliar(m), null, 'nem outro convite'); alvo.t.pts = 0;
  const antes = C.carregar(C.salvar(m)); assert.ok(C.garantido(antes));
  antes.garantido = undefined; assert.equal(C.avaliar(antes), null); antes.rodada = 12; assert.equal(C.avaliar(antes)?.tipo, 'demitido'); // sem a garantia, cairia
  m.rodada = 19; const fim = C.encerrarAno(m); assert.notEqual(fim.proposta?.tipo, 'demitido'); m.ano++; assert.equal(C.garantido(m), false);
});

test('diretoria: avisa nas rodadas 8 e 16, e na 12 só demite quem foi avisado e não melhorou', () => {
  const mal = (rodadas, melhora) => {
    const m = C.novaCarreira('x', 7, null), c = C.eu(m), saiu = []; c.esperado = 5;
    for (const r of rodadas) { m.rodada = r; m.avisos = []; for (const x of m.clubes) x.t.pts = 20; c.t.pts = melhora === r ? 99 : 0; saiu.push(C.avaliar(m)?.tipo || m.avisos.length); if (r === 8) { const n = C.carregar(C.salvar(m)); assert.equal(n.avisado, m.avisado); } }
    return saiu;
  };
  assert.deepEqual(mal([4, 7, 8, 9, 11, 12]), [0, 0, 1, 0, 0, 'demitido']);
  assert.deepEqual(mal([8, 12, 16], 8), [0, 1, 1]); // caiu depois da 8ª: aviso na 12, e a 16 não demite
  assert.deepEqual(mal([8, 12, 16], 12), [1, 0, 1]);
});
