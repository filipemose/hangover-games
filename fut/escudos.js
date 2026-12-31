// O escudo de cada clube. Sem o código de jogadores, é um desenho simples com as cores do time, feito aqui.
// Os de verdade são marcas dos clubes: ficam no banco, em uma imagem só, e NUNCA entram neste repositório, que é público.
import { TIMES } from './times.js';
const FORMA = 'M16 1.5 29 5v13c0 8-6 13-13 16.5C9 31 3 26 3 18V5z';
const DESENHOS = [
  '<path d="M11 0h10v36H11z"/>', '<path d="M3 0h5v36H3zM13.5 0h5v36h-5zM24 0h5v36h-5z"/>', '<path d="M0 11h32v9H0z"/>', '<path d="M-3 7 3 0l32 29-6 8z"/>',
  '<path d="M16 0h16v36H16z"/>', '<path d="M0 0h16v16H0zM16 16h16v20H16z"/>', '<path d="m0 11 16 10 16-10v9L16 30 0 20z"/>', '<circle cx="16" cy="16.5" r="7.5"/>',
  '<path d="M0 0h32v11H0z"/>', '<path d="M0 7h32v5H0zM0 17h32v5H0zM0 27h32v5H0z"/>',
];
const CANECA = '<path d="M9 12h12v14H9z"/><path d="M21 14.5h3.5v8H21" fill="none" stroke-width="2.2"/><path d="M8 12.5a3 3 0 0 1 3-4.5 4.5 4.5 0 0 1 8 0 3 3 0 0 1 3 4.5z" fill="#fff"/>';
// Nas letras a segunda cor é clareada para dar leitura (nomes.js); no escudo vale a cor cheia.
const CHEIA = { '#ff8a7a': '#c8102e', '#9cc4ff': '#0b4da2', '#8fe0b0': '#00693e', '#f0a6b8': '#7a1f3d' };
const sorte = t => [...t].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7);
let reais = null, conta = 0;
const prontos = new Map();

function desenhado(c) {
  const f = c.cores[0], t = CHEIA[c.cores[1]] || c.cores[1], k = `${c.nome}|${f}|${t}`;
  if (!prontos.has(k)) {
    const id = `es${++conta}`, miolo = c.nome === 'Hangover' ? CANECA : DESENHOS[sorte(c.nome) % DESENHOS.length];
    prontos.set(k, `<svg class="esc" viewBox="0 0 32 36" aria-hidden="true"><clipPath id="${id}"><path d="${FORMA}"/></clipPath><path d="${FORMA}" fill="${f}"/><g clip-path="url(#${id})" fill="${t}" stroke="${t}" stroke-width="0">${miolo}</g><path d="${FORMA}" fill="none" stroke="#fff" stroke-width="2"/></svg>`);
  }
  return prontos.get(k);
}
export function escudo(c) {
  const i = reais?.lugar.get(`${c.pais}/${c.nome}`);
  return i === undefined ? desenhado(c) : `<i class="esc real" aria-hidden="true" style="--x:${i % reais.colunas};--y:${Math.floor(i / reais.colunas)}"></i>`;
}
// texto: { colunas, nomes: ['Brasil/Santos', …], imagem: webp em base64 }. Devolve quantos escudos entraram.
export function usarEscudos(texto) {
  let d; try { d = JSON.parse(texto); } catch { return 0; }
  if (!(d?.colunas > 0) || !Array.isArray(d.nomes) || !/^[A-Za-z0-9+/=]+$/.test(d.imagem || '')) return 0;
  const linhas = Math.ceil(d.nomes.length / d.colunas), raiz = document.documentElement.style;
  if (reais) URL.revokeObjectURL(reais.url);
  const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(d.imagem), x => x.charCodeAt(0))], { type: 'image/webp' }));
  reais = { url, colunas: d.colunas, lugar: new Map(d.nomes.map((n, i) => [n, i])) };
  raiz.setProperty('--escudos', `url(${url})`); raiz.setProperty('--ecol', d.colunas); raiz.setProperty('--elin', linhas);
  return d.nomes.length;
}
export const temEscudos = () => !!reais;
// O navegador pode ter guardado a imagem de antes de entrarem clubes novos. Do Brasil todos têm escudo, então, se falta algum, ela é velha.
export const faltamEscudos = () => !reais || TIMES.some(([nome, pais]) => pais === 'Brasil' && !reais.lugar.has(`${pais}/${nome}`));
// Ficam guardados no navegador, fora do espaço das carreiras, que é pequeno.
const GAVETA = 'fut-hangover-escudos', NOME = '/fut/escudos-guardados';
export async function lerEscudos() {
  try { const r = await (await caches.open(GAVETA)).match(NOME); if (r) usarEscudos(await r.text()); } catch { /* fica o desenhado */ }
}
export async function guardarEscudos(texto) {
  if (!usarEscudos(texto)) return false;
  try { await (await caches.open(GAVETA)).put(NOME, new Response(texto)); } catch { /* valem até fechar a página */ }
  return true;
}
