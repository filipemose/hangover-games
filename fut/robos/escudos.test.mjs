import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { TIMES } from '../times.js';
import { escudo, usarEscudos, temEscudos, faltamEscudos } from '../escudos.js';

test('escudo: sem o código, um desenho com as cores do time; lista ruim é recusada', () => {
  const c = { nome: 'Santos', pais: 'Brasil', cores: ['#ffffff', '#101418'] };
  assert.match(escudo(c), /^<svg/); assert.equal(escudo(c), escudo(c));
  assert.notEqual(escudo(c), escudo({ ...c, cores: ['#c8102e', '#ffffff'] }));
  for (const t of ['', 'x', '{}', '{"colunas":16,"nomes":["a"],"imagem":"<x>"}']) assert.equal(usarEscudos(t), 0);
});
test('os escudos de verdade não entram no repositório: a única imagem do jogo é a das bandeiras', () => {
  assert.deepEqual(readdirSync(new URL('..', import.meta.url), { recursive: true }).filter(f => /\.(webp|png|jpe?g|svg|avif|gif)$/.test(f)), ['bandeiras.webp']);
});
test('imagem guardada antes das Séries C e D é reconhecida como velha', () => {
  globalThis.document = { documentElement: { style: { setProperty() {} } } };
  const usar = l => usarEscudos(JSON.stringify({ colunas: 16, nomes: l.map(t => `${t[1]}/${t[0]}`), imagem: 'AAAA' }));
  assert.ok(faltamEscudos()); const br = TIMES.filter(t => t[1] === 'Brasil');
  usar(br.slice(0, 40)); assert.ok(temEscudos() && faltamEscudos()); usar(br); assert.ok(!faltamEscudos());
  delete globalThis.document;
});
