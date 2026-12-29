// Grava em fut/versao.txt um resumo dos arquivos do jogo. Rodar antes de cada publicação: node fut/robos/versao.mjs
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const pasta = new URL('../', import.meta.url);
export function resumo() {
  const h = createHash('sha256');
  for (const f of readdirSync(pasta).filter(f => /\.(js|css|html)$/.test(f)).sort()) h.update(f).update(readFileSync(new URL(f, pasta)));
  return h.digest('hex').slice(0, 12);
}
if (process.argv[1]?.endsWith('versao.mjs')) writeFileSync(new URL('versao.txt', pasta), resumo() + '\n');
