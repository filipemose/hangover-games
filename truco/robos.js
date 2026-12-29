// Robôs. Só usam o que uma pessoa naquele lugar saberia: as próprias cartas, a mesa e os sinais que viu.
import { forca, dupla, parceiro, podePedir, podeCobrir, resultado, valorDe, VERSOES } from './regras.js';

const acaso = l => l[Math.floor(Math.random() * l.length)];
// Carta que um jogador razoável escolheria, para o robô e para as mãos imaginadas.
function escolher(mao, mesa, s, F) {
  const o = [...mao].sort((a, b) => F(a) - F(b));
  if (!mesa.length) return o.at(-1) && F(o.at(-1)) >= 101 && o.length > 1 ? o.at(-2) : o.at(-1);
  let top = -1, dono = -1;
  for (const x of mesa) { const f = x.c == null ? -1 : F(x.c); if (f > top) { top = f; dono = x.s; } }
  if (dono >= 0 && dupla(dono) === dupla(s) && (mesa.length === 3 || top >= 8)) return o[0];
  return o.find(c => F(c) > top) ?? o.find(c => F(c) === top) ?? o[0];
}
// Chance de a dupla de s ganhar a mão, imaginando muitas vezes as cartas que ele não vê.
export function chance(J, s, sinais = [], vezes = 90) {
  const m = J.m, F = c => forca(c, m.vira), minhas = m.cega ? [] : J.maos[s].filter((_, i) => !m.us[s].includes(i));
  const vistas = new Set([...(m.cega ? [] : J.maos[s]), ...(m.vira == null ? [] : [m.vira]), ...m.jogadas]);
  if (m.esp === dupla(s)) J.maos[parceiro(s)].forEach(c => vistas.add(c));
  const resto = Array.from({ length: 40 }, (_, i) => i).filter(c => !vistas.has(c));
  const quemPediu = m.pedido?.s, ditos = sinais.filter(x => x.s !== s && resto.some(c => F(c) === 100 + x.x));
  let g = 0;
  for (let k = 0; k < vezes; k++) {
    const b = [...resto]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
    const maos = [0, 1, 2, 3].map(q => {
      const n = 3 - m.us[q].length;
      if (q === s && !m.cega) return [...minhas];
      if (q === parceiro(s) && m.esp === dupla(s)) return J.maos[q].filter((_, i) => !m.us[q].includes(i));
      const h = b.splice(0, n);
      // quem pediu truco costuma ter carta: fica com a melhor de duas mãos
      if (q === quemPediu && Math.random() < .7) { const h2 = b.splice(0, n), v = x => Math.max(0, ...x.map(F)); if (v(h2) > v(h)) return h2; }
      // sinal todo mundo vê: do parceiro o robô acredita quase sempre; do adversário, desconfia
      const d = ditos.find(x => x.s === q); if (d && n && Math.random() < (dupla(q) === dupla(s) ? .85 : .55)) { const i = b.findIndex(c => F(c) === 100 + d.x); if (i >= 0) h[0] = b.splice(i, 1)[0]; }
      return h;
    });
    let mesa = m.fase === 'vaza' ? [] : [...m.mesa], vez = m.vez; const vazas = [...m.vazas]; let r = resultado(vazas);
    while (r == null) {
      while (mesa.length < 4) { const c = escolher(maos[vez], mesa, vez, F); maos[vez].splice(maos[vez].indexOf(c), 1); mesa.push({ s: vez, c }); vez = (vez + 1) % 4; }
      const f = mesa.map(x => x.c == null ? -1 : F(x.c)), t = Math.max(...f), d = mesa.filter((_, i) => f[i] === t).map(x => x.s);
      vazas.push(t < 0 || d.some(q => dupla(q) !== dupla(d[0])) ? -1 : dupla(d[0])); vez = d[0]; mesa = []; r = resultado(vazas);
    }
    g += r === dupla(s) ? 1 : r < 0 ? .5 : 0;
  }
  return g / vezes;
}
// O que o robô do lugar s faz agora.
export function decidir(J, s, sinais) {
  const m = J.m, V = VERSOES[J.versao], p = chance(J, s, sinais), t = dupla(s), falta = 12 - J.pontos[t], deles = 12 - J.pontos[1 - t];
  if (m.fase === 'especial') return { t: p > .42 ? 'aceita' : 'corre' };
  if (m.fase === 'resposta') {
    const agora = V.vale[m.nv], novo = V.vale[m.pedido.nv];
    if (podePedir(J, s) && novo < falta && (p > .8 || Math.random() < .03)) return { t: 'pede' };
    // correr perde `agora`; aceitar ganha ou perde `novo`
    const corte = (Math.min(novo, deles) - agora) / (Math.min(novo, deles) + Math.min(novo, falta));
    return { t: p > corte + .06 - Math.random() * .1 || agora >= deles ? 'aceita' : 'corre' };
  }
  if (podePedir(J, s) && V.vale[m.nv] < falta) {
    const blefe = m.nv === 0 ? .045 : .01;
    if (p > .74 + m.nv * .04 || Math.random() < blefe) return { t: 'pede' };
  }
  const livres = [0, 1, 2].filter(i => !m.us[s].includes(i));
  if (m.cega) return { t: 'carta', i: acaso(livres) };
  const F = c => forca(c, m.vira), c = escolher(livres.map(i => J.maos[s][i]), m.mesa, s, F), i = J.maos[s].indexOf(c);
  const top = Math.max(-1, ...m.mesa.map(x => x.c == null ? -1 : F(x.c)));
  return { t: 'carta', i, f: podeCobrir(m) && m.mesa.length > 0 && F(c) < top && Math.random() < .3 };
}
// Manilha mais forte na mão, para o sinal: 0 a 3, ou -1.
export function melhorManilha(J, s) { const m = J.m; return Math.max(-1, ...J.maos[s].filter((_, i) => !m.us[s].includes(i)).map(c => forca(c, m.vira) - 100)); }
