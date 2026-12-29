// Usado por vestir.py: tira triângulos sem estragar a estampa, os ossos nem a pele em volta dos olhos.
import { readFileSync, writeFileSync } from 'node:fs';
const { MeshoptSimplifier: S } = await import(process.env.MESHOPT || 'meshoptimizer'), [, , d, n, alvo] = process.argv;
const ler = (f, A) => { const b = readFileSync(`${d}/${f}`); return new A(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
await S.ready; const pesos = Array(+n).fill(.4).fill(.25, 0, 3).fill(1, 3, 5);
const [i, erro] = S.simplifyWithAttributes(ler('i', Uint32Array), ler('p', Float32Array), 3, ler('a', Float32Array), +n, pesos, ler('t', Uint8Array), alvo * 3, .02);
console.log('erro', erro.toFixed(5)); writeFileSync(`${d}/s`, Buffer.from(i.buffer, i.byteOffset, i.byteLength));
