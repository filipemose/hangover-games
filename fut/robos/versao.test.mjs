import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resumo } from './versao.mjs';
test('versao.txt acompanha os arquivos (se falhar: node fut/robos/versao.mjs)', () => assert.equal(readFileSync(new URL('../versao.txt', import.meta.url), 'utf8').trim(), resumo()));
