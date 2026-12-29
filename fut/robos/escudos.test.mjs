import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { escudo, usarEscudos } from '../escudos.js';

test('escudo: sem o código, um desenho com as cores do time; lista ruim é recusada', () => {
  const c = { nome: 'Santos', pais: 'Brasil', cores: ['#ffffff', '#101418'] };
  assert.match(escudo(c), /^<svg/); assert.equal(escudo(c), escudo(c));
  assert.notEqual(escudo(c), escudo({ ...c, cores: ['#c8102e', '#ffffff'] }));
  for (const t of ['', 'x', '{}', '{"colunas":16,"nomes":["a"],"imagem":"<x>"}']) assert.equal(usarEscudos(t), 0);
});
test('os escudos de verdade não entram no repositório: a única imagem do jogo é a das bandeiras', () => {
  assert.deepEqual(readdirSync(new URL('..', import.meta.url), { recursive: true }).filter(f => /\.(webp|png|jpe?g|svg|avif|gif)$/.test(f)), ['bandeiras.webp']);
});
