// Times inventados para os testes. Nenhum dado real aqui.
import { ELENCO } from '../regras.js';
let id = 0;
export const zerarIds = () => { id = 0; };
const lim = (x, a, b) => Math.max(a, Math.min(b, x));
export function jogador(S, pos, forca, idade = S.inteiro(18, 34), selo = null) {
  forca = lim(Math.round(forca), 1, 88);
  const folga = idade <= 22 ? S.entre(4, 26) : idade <= 28 ? S.entre(1, 11) : S.entre(0, 4);
  return { id: ++id, pos, forca, idade, selo, teto: lim(Math.round(forca + folga), forca, 98), falta: lim(forca + S.normal() * 12 - 5, 5, 95), penalti: lim(forca + S.normal() * 10, 5, 95), lesao: 0, suspenso: 0, amarelos: 0, contrato: S.inteiro(1, 4) };
}
export const DISTRIBUICAO = { 12: [2, 4, 3, 3], 16: [2, 5, 5, 4], 18: [2, 6, 6, 4] };
export function elenco(S, nivel, n = ELENCO.inicio, espalha = 5) {
  const l = [];
  'GDMA'.split('').forEach((pos, k) => {
    for (let q = 0; q < DISTRIBUICAO[n][k]; q++) l.push(jogador(S, pos, nivel + S.normal() * espalha));
  });
  return l;
}
export function onze(S, forma, forca, selo) {
  const [d, m, a] = forma.split('-').map(Number), l = [jogador(S, 'G', forca, 27)];
  for (const [pos, n] of [['D', d], ['M', m], ['A', a]]) for (let i = 0; i < n; i++) l.push(jogador(S, pos, forca, 27, selo));
  return l;
}
export const jovem = S => (m, pos, potencial) => {
  const teto = lim(Math.round(potencial + S.normal() * 5), 15, 98), falta = S.entre(12, 26);
  const j = jogador(S, pos || S.peso(['G', 'D', 'M', 'A'], p => ({ G: 2, D: 5, M: 5, A: 4 })[p]), teto - falta, S.inteiro(17, 19), falta > 20 && teto > 60 ? 'promessa' : null);
  j.teto = Math.max(j.forca, teto);
  return j;
};
