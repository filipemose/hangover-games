import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../carreira.js';
import { TIMES } from '../times.js';
import { bandeira } from '../bandeiras.js';
import { iniciarTemporada } from '../temporada.js';

const POS = 'GGDDDDDMMMMMAAAA', lista = nac => Object.fromEntries(TIMES.map(([nome, pais, , , f], t) => [`${pais}|${nome}`, [...POS].map((p, i) => { const j = [`Fulano ${t}-${i}`, p, f, 2000, null, null]; return nac ? [...j, i ? 'uy' : null] : j; })]));
const usar = nac => assert.ok(C.usarElencos(JSON.stringify({ base: 'fut-elencos', v: 1, times: lista(nac) })));
const todos = m => [...m.clubes.flatMap(c => c.elenco), ...m.leilao];

test('cada jogador traz a bandeira da lista; sem nacionalidade, sem bandeira', () => {
  usar(true); const m = C.novaCarreira('T', 5, ['Brasil', 'Itália']);
  for (const j of todos(m)) assert.equal(j.nac, !j.nome.startsWith('Fulano') ? 'br' : j.nome.endsWith('-0') ? undefined : 'uy');
  assert.equal(bandeira(undefined), ''); assert.match(bandeira('gb-eng'), /Inglaterra/); assert.match(bandeira('uy'), /Uruguai/);
  C.trocarElencos(null);
});
test('carreira antiga ganha as bandeiras quando a lista nova chega', () => {
  usar(false); const m = C.novaCarreira('T', 5, ['Brasil', 'Itália']); for (const j of todos(m)) delete j.nac;
  C.porBandeiras(m); assert.ok(todos(m).every(j => !j.nac) && !m.band);
  usar(true); C.porBandeiras(m); assert.ok(m.band);
  for (const j of todos(m)) assert.equal(j.nac, !j.nome.startsWith('Fulano') ? 'br' : j.nome.endsWith('-0') ? undefined : 'uy');
  C.trocarElencos(null);
});
test('os gols do ano que acabou ficam guardados e não contam no novo, nem para quem está sem clube', () => {
  const m = C.novaCarreira('T', 7), a = m.clubes[0].elenco[3], b = m.clubes[1].elenco[4], livre = m.leilao[0];
  assert.equal(a.antes, undefined); a.gols = 9; m.clubes[1].elenco.splice(4, 1); b.gols = 6; m.leilao.push(b);
  iniciarTemporada(m);
  assert.deepEqual([a.antes, a.gols, b.antes, b.gols, livre.antes, livre.jogos], [9, 0, 6, 0, undefined, undefined]);
});
