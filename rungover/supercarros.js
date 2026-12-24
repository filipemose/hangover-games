// Os superesportivos. Cada um é uma casca feita de cortes ao longo do comprimento, espelhada nos dois lados.
import * as T from './three.js';
import { caixa, tubo, bola } from './formas.js';

const ESCURO = '#17132b', PRETO = '#262338', VIDRO = '#1d3049', PRATA = '#cfd3e6', FAROL = '#fff7d6', LANTERNA = '#ff3b30';

// curva que passa por todos os cortes (reta quando o carro é todo de quinas)
function curva(est, quina) {
  const n = est.length, m = est.map((e, i) => { const a = est[Math.max(0, i - 1)], b = est[Math.min(n - 1, i + 1)]; return e.map((_, k) => (b[k] - a[k]) / (b[0] - a[0])); });
  return x => {
    let i = 0; while (i < n - 2 && x > est[i + 1][0]) i++;
    const a = est[i], b = est[i + 1], h = b[0] - a[0], t = Math.max(0, Math.min(1, (x - a[0]) / h)), t2 = t * t, t3 = t2 * t;
    return a.map((v, k) => k === 0 ? x : quina ? v + (b[k] - v) * t : (2 * t3 - 3 * t2 + 1) * v + (t3 - 2 * t2 + t) * h * m[i][k] + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * h * m[i + 1][k]);
  };
}
// liga os cortes. contorno(e): meia seção em pontos [y, z], do meio do teto ao meio do chão. cor(x, faixa)
function casca(o, est, quina, contorno, cor) {
  const f = curva(est, quina), xs = []; est.slice(1).forEach((e, i) => { const n = quina ? 1 : 4; for (let j = 0; j < n; j++) xs.push(est[i][0] + (e[0] - est[i][0]) * j / n); }); xs.push(est.at(-1)[0]);
  const s = xs.map(x => contorno(f(x)).map(([y, z]) => [x, y, z])), e = p => [p[0], p[1], -p[2]];
  for (let i = 0; i < s.length - 1; i++) for (let j = 0; j < s[0].length - 1; j++) {
    const k = cor((xs[i] + xs[i + 1]) / 2, j), [a, b, c, d] = [s[i][j], s[i + 1][j], s[i + 1][j + 1], s[i][j + 1]];
    o.quad(k, d, c, b, a).quad(k, e(a), e(b), e(c), e(d));
  }
  for (const [p, frente] of [[s[0], 1], [s.at(-1), 0]]) for (let j = 1; j < p.length - 1; j++) { const k = cor(p[0][0], j), t = [p[0], p[j], p[j + 1]]; o.tri(k, ...(frente ? [...t].reverse() : t)).tri(k, ...(frente ? t.map(e) : t.map(e).reverse())); }
  return f;
}

const CARROS = {
  // cortes: [x, meia largura, base, ombro, para-lama, meio]  ·  cabine: [x, meia largura embaixo, em cima, base, teto]
  berlineta: {
    corpo: [[-31, 13.4, 6, 12.6, 14, 14.6], [-27, 15.4, 5, 14, 16.2, 15.6], [-17, 16.4, 4.5, 14.4, 17.4, 15.6], [-5, 15, 4.5, 12.6, 14, 14], [6, 14.6, 4.5, 12, 13.4, 13], [17, 15.8, 4.5, 13.6, 15.6, 11.8], [25, 14.8, 4.5, 9.2, 11.4, 9.2], [31, 10.5, 4.5, 6.8, 7.4, 7]],
    cabine: [[-26, 7, 5, 14.4, 15.6], [-15, 11, 7.6, 14.4, 19.6], [-5, 12.4, 8.8, 13.4, 22.4], [1, 12.4, 8.8, 13, 22], [8, 12, 8.4, 12.6, 18], [17, 10, 7.6, 11, 11.8]],
    teto: (x, lado) => lado ? x < -10 : x > -6 && x < 3, rodas: [-18, 18],
    faz(o, t, p) {
      p.lado(ESCURO, [[-3, 7.5], [-10, 12.4], [-9, 7]]); p.lado(PRETO, [[14, 6], [3, 8.4], [3, 6.2], [14, 5.2]]);
      p.cima(FAROL, [[25.5, 11.4], [16, 13.2], [17, 10.8], [24, 9.6]]); p.cima(ESCURO, [[24, 5.6], [19, 7], [19, 1.4], [24, 1.4]]);
      for (const x of [-12, -16, -20]) o.por(caixa(1.3, .7, 9), t, [x, p.teto(x) + .4, 0]);
      for (const s of [-1, 1]) { for (const z of [7.4, 11.6]) o.por(tubo(2.6, 2.6, 1, 12), ESCURO, [-31, 11.6, z * s], [0, 0, Math.PI / 2]).por(tubo(2, 2, 1.4, 12), LANTERNA, [-31, 11.6, z * s], [0, 0, Math.PI / 2]); o.por(caixa(2, 2.6, 6.5), ESCURO, [30.4, 5.8, 5.6 * s]); for (const z of [3, 6]) o.por(tubo(1.2, 1.2, 3, 8), PRATA, [-31.5, 7, z * s], [0, 0, Math.PI / 2]); }
      o.por(caixa(3, 3, 22), PRETO, [-30.6, 5.6, 0]).por(caixa(4, 1.2, 25), t, [-29.6, 15.4, 0], [0, 0, .18]);
    },
  },
  navalha: {
    quina: true,
    corpo: [[-31, 14.6, 6.4, 14, 15, 15], [-22, 17, 4.4, 14.6, 16.8, 15.4], [-8, 15.6, 4.4, 12.4, 13.6, 14], [8, 14.8, 4.4, 10.8, 12.4, 12.4], [18, 16.4, 4.4, 13, 14, 10.6], [27, 14.8, 4, 7, 8.4, 7.2], [33, 7, 4, 5.4, 5.7, 5.6]],
    cabine: [[-27, 6, 4.6, 14.6, 15.4], [-9, 12, 7.6, 13.6, 21.2], [0, 12.6, 7.8, 12.6, 20.6], [20, 10, 6.4, 9.8, 10.4]],
    teto: (x, lado) => lado ? x < -9 : x > -9 && x < 0, rodas: [-19.5, 18.5],
    faz(o, t, p) {
      p.lado(ESCURO, [[2, 6.6], [-11, 12.6], [-9.5, 6]]); p.lado(PRETO, [[12, 5.2], [-10, 6.2], [-10, 4.6], [12, 4.4]]);
      p.cima(FAROL, [[28.4, 9.4], [21, 13.6], [21.6, 11.6], [27.4, 8.2]]); p.cima(FAROL, [[25, 11.4], [22.6, 9.2], [23.8, 8.8], [26, 10.6]]); p.cima(ESCURO, [[17, 7], [9, 9.6], [9, 8], [17, 5]]);
      for (const x of [-12, -16, -20, -24]) o.por(caixa(1.6, .9, 12 - (-12 - x) * .3), t, [x, p.teto(x) + .5, 0], [0, 0, .35]);
      o.por(caixa(5, 1, 27), PRETO, [28.5, 3.9, 0]);
      for (const s of [-1, 1]) { o.por(caixa(4, 2.6, 7), ESCURO, [28.6, 5.6, 8.2 * s], [0, s * .5, 0]); o.por(caixa(1.4, 1.3, 7), LANTERNA, [-31, 12, 9.4 * s], [s * .35, 0, 0]).por(caixa(1.4, 1.3, 4), LANTERNA, [-31, 10.4, 7.6 * s], [s * -.7, 0, 0]); o.por(caixa(4, 5.4, 1), ESCURO, [-28, 17.6, 9 * s], [0, 0, .3]).por(caixa(7, 3.4, 1), t, [-30, 20.6, 16 * s]); for (const x of [-30.4]) o.por(caixa(2, 4, 1), PRETO, [x, 6, 6 * s]); }
      o.por(caixa(6, 1, 32), t, [-30, 20.8, 0], [0, 0, .14]).por(caixa(3, 4, 24), PRETO, [-30.2, 6.4, 0]).por(tubo(2.2, 2.2, 3, 6), PRATA, [-31.6, 8.4, 0], [0, 0, Math.PI / 2]);
    },
  },
  bolido: {
    corpo: [[-30.5, 12, 6, 11.4, 13, 13.6], [-26, 15.4, 5, 13.6, 16, 16], [-16, 16.4, 4.5, 14.4, 17.6, 16.4], [-4, 14.4, 4.5, 13, 14.6, 14.4], [8, 14, 4.5, 12.8, 14.4, 13.4], [17, 15, 4.5, 13.4, 16.4, 12.6], [24, 14.2, 4.8, 11, 14.8, 10.8], [29.5, 10.5, 5, 8, 9.6, 8.4]],
    cabine: [[-28, 7, 5, 15, 15.6], [-17, 10.6, 7.4, 15.4, 20.8], [-7, 12, 8.6, 14.2, 24.4], [1, 12, 8.6, 13.8, 24.2], [7, 11.6, 8.4, 13.2, 20.6], [14.5, 10, 7.6, 12.4, 13.2]],
    teto: (x, lado) => lado ? x < -14 : x < 3 && (x > -10 || x < -17), rodas: [-18, 18],
    faz(o, t, p) {
      for (const s of [-1, 1]) { o.por(bola(4.2, 2), t, [22, 12.2, 10.7 * s], [0, 0, -.5], [1.2, 1, .95]).por(bola(3.3, 2), FAROL, [24.6, 12.4, 10.7 * s], [0, 0, -.5], [.8, 1, .95]).por(caixa(2, 2.4, 6), ESCURO, [28.4, 6.4, 7 * s], [0, s * .35, 0]); o.por(caixa(5, 4, 1), PRETO, [-26, 18.4, 8 * s], [0, 0, .5]); for (const z of [2, 5]) o.por(tubo(1.3, 1.3, 3, 8), PRATA, [-31, 6.6, z * s], [0, 0, Math.PI / 2]); }
      p.lado(ESCURO, [[-7, 9.6], [-9.4, 13], [-9.4, 8.6]]); p.lado(PRETO, [[11, 5.8], [-10, 6.4], [-10, 5], [11, 5]]);
      o.por(caixa(1.4, 1.5, 23), LANTERNA, [-30.4, 11.8, 0]).por(caixa(2.4, 3, 20), PRETO, [-30, 6.2, 0]).por(caixa(7, 1.1, 29), t, [-28.6, 20.4, 0], [0, 0, .12]);
      for (const x of [-20, -22, -24]) o.por(caixa(.9, .8, 9), ESCURO, [x, p.teto(x) + .3, 0]);
    },
  },
  relampago: {
    corpo: [[-32, 14.6, 6.6, 12.6, 14.6, 11], [-25, 17, 4.5, 14.6, 17.6, 13], [-16, 17, 4.5, 14.6, 18, 13.8], [-5, 13.4, 4.5, 10, 11.6, 12.6], [7, 13.4, 4.5, 9.8, 11.4, 12], [17, 17, 4.5, 13.6, 16.6, 11], [25, 16.2, 4.2, 9.6, 13, 8.4], [32.5, 11, 4.2, 6, 7, 6.4]],
    cabine: [[-28, 2.6, 1.6, 12, 14], [-14, 8, 4.6, 12.6, 20], [-4, 10, 6.2, 12, 22], [4, 10.4, 6.4, 11.6, 20.6], [15, 8.4, 5.6, 10.4, 11.6]],
    teto: (x, lado) => !lado && x < -8, rodas: [-19, 18.5],
    faz(o, t, p) {
      p.lado(ESCURO, [[9, 6], [-7, 9.6], [-10, 12], [-10, 6]]); p.cima(FAROL, [[27.6, 10], [20, 14.6], [20.6, 12.8], [26.4, 9]]); p.cima(ESCURO, [[26, 6.4], [19, 8.4], [19, 2], [26, 2]]); p.cima(ESCURO, [[-13, 13.6], [-19, 13.8], [-19, 10.4], [-13, 10.4]]);
      o.quad(t, [-6, 22, .6], [-31, 25, .6], [-31, 12, .6], [-14, 17, .6]).quad(t, [-14, 17, -.6], [-31, 12, -.6], [-31, 25, -.6], [-6, 22, -.6]).quad(t, [-6, 22, -.6], [-31, 25, -.6], [-31, 25, .6], [-6, 22, .6]).quad(t, [-31, 25, .6], [-31, 25, -.6], [-31, 12, -.6], [-31, 12, .6]);
      for (const s of [-1, 1]) o.por(caixa(1, 7, 3), ESCURO, [-32, 11.6, 12 * s]).por(caixa(1.4, 5.4, 1.6), LANTERNA, [-32, 11.6, 12 * s]).por(caixa(9, 8, 1), t, [-30.5, 21.6, 16.6 * s]).por(caixa(1.6, 1.6, 6), LANTERNA, [-32, 13.4, 9.6 * s]);
      o.por(caixa(7, 1.1, 33), PRETO, [-31, 24.8, 0], [0, 0, .12]).por(caixa(5, 1, 29), PRETO, [29, 4, 0]).por(caixa(3, 4, 25), PRETO, [-31, 6.8, 0]).por(tubo(1.7, 1.7, 3, 8), PRATA, [-32.4, 9.4, 2.2], [0, 0, Math.PI / 2]).por(tubo(1.7, 1.7, 3, 8), PRATA, [-32.4, 9.4, -2.2], [0, 0, Math.PI / 2]);
    },
  },
  imperador: {
    corpo: [[-31.5, 13.6, 6, 12.6, 14, 14.4], [-27, 16, 4.8, 14.6, 16.6, 15.8], [-17, 17.2, 4.5, 15, 18, 16.4], [-6, 15.8, 4.5, 13.4, 14.8, 14.6], [6, 15.2, 4.5, 13, 14.4, 14], [17, 16.2, 4.5, 13.8, 15.8, 13.4], [25, 15, 4.5, 11.4, 13.2, 11.8], [31, 10.6, 4.5, 8.8, 9.8, 9.8]],
    cabine: [[-25, 6, 4, 15, 16.2], [-14, 10.6, 7.2, 15, 20.4], [-5, 12.6, 9, 14, 23], [2, 12.6, 9, 13.8, 22.4], [9, 12, 8.4, 13.4, 18.4], [16, 10, 7.6, 12.6, 13.4]],
    teto: (x, lado) => !lado && x > -9 && x < 3, rodas: [-18.5, 18.5],
    faz(o, t, p) {
      // o arco que abraça a porta, claro sobre escuro
      p.lado(ESCURO, [[-3, 12.6], [-9, 13.4], [-11.4, 9.6], [-9, 6.4], [-3, 6.2], [-6, 9.4]]);
      for (const s of [-1, 1]) { const a = [[3, 14.2], [-5, 14.4], [-9.6, 12.4], [-11.2, 9.4], [-9.4, 6.6], [-3, 5.8]]; for (let i = 0; i < a.length - 1; i++) { const [q, r] = [a[i], a[i + 1]], x = (q[0] + r[0]) / 2; o.por(caixa(Math.hypot(r[0] - q[0], r[1] - q[1]) + .8, 1.1, 1), PRATA, [x, (q[1] + r[1]) / 2, s * (p.larg(x) + .2)], [0, 0, Math.atan2(r[1] - q[1], r[0] - q[0])]); } }
      p.cima(FAROL, [[26.4, 11.6], [22, 13.8], [21.4, 12.2], [25.4, 10]]); p.cima(ESCURO, [[-17, 7], [-27, 6.4], [-27, 1.2], [-17, 1.2]]);
      o.por(tubo(4.4, 4.4, 1.6, 16), PRATA, [30.6, 7.6, 0], [0, 0, Math.PI / 2], [.95, 1, .9]).por(tubo(3.7, 3.7, 2, 16), ESCURO, [30.8, 7.6, 0], [0, 0, Math.PI / 2], [.95, 1, .9]);
      for (const x of [-10, -4, 2]) o.por(caixa(6, .8, 1.2), ESCURO, [x, p.teto(x) + .2, 0]);
      for (const s of [-1, 1]) o.por(caixa(3, 2.4, 5), ESCURO, [28.6, 6, 8.6 * s], [0, s * .5, 0]).por(caixa(2, 2.4, 3.4), PRATA, [-32, 6.8, 2 * s]);
      o.por(caixa(1.2, 1.3, 27), LANTERNA, [-31.6, 12.2, 0]).por(caixa(3, 3.4, 23), PRETO, [-31, 6, 0]).por(caixa(5.4, 1.1, 30), t, [-29.8, 18.4, 0], [0, 0, .12]);
      for (const s of [-1, 1]) o.por(caixa(2, 3, 1.4), PRETO, [-28.6, 16.8, 7 * s]);
    },
  },
};
export const SUPER = Object.keys(CARROS);

export function supercarro(o, qual, t) {
  const c = CARROS[qual];
  const corpo = casca(o, c.corpo, c.quina, ([, w, yb, ys, yf, yc]) => [[yc, 0], [yc, w * .44], [yf, w * .76], [ys, w], [yb + 2.4, w * .985], [yb, w * .94], [yb, 0]], (x, j) => j > 3 ? PRETO : t);
  const cab = casca(o, c.cabine, c.quina, ([, wb, wt, yb, yt]) => [[yt, 0], [yt - .3, wt * .6], [yt - 1.2, wt], [yb - 1.5, wb], [yb - 1.5, 0]], (x, j) => c.teto(x, j === 2) ? t : VIDRO);
  // altura da casca em (x, z), para assentar faróis e entradas de ar
  const alt = (x, z) => { const [, w, , ys, yf, yc] = corpo(x), a = Math.abs(z) / w, l = (p, q, u, v) => u + (v - u) * Math.max(0, Math.min(1, (a - p) / (q - p))); return a < .44 ? yc : a < .76 ? l(.44, .76, yc, yf) : l(.76, 1, yf, ys); };
  const pinta = (cor, pts) => { for (const s of [-1, 1]) for (let i = 1; i < pts.length - 1; i++) { const q = [pts[0], pts[i], pts[i + 1]].map(p => [p[0], p[1], p[2] * s]); o.tri(cor, ...q).tri(cor, ...[...q].reverse()); } };
  c.faz(o, t, {
    lado: (cor, pts) => pinta(cor, pts.map(([x, y]) => [x, y, corpo(x)[1] + .35])),
    cima: (cor, pts) => pinta(cor, pts.map(([x, z]) => [x, alt(x, z) + .8, z])),
    teto: x => cab(x)[4], larg: x => corpo(x)[1],
  });
  // rodas grandes, com raios e a caixa de roda escura
  for (const x of c.rodas) for (const s of [-1, 1]) {
    const w = corpo(x)[1], r = 6.7, deita = [Math.PI / 2, 0, 0];
    o.por(tubo(7.7, 7.7, 1, 18), ESCURO, [x, r + .2, s * (w - .2)], deita).por(tubo(r, r, 6, 18), '#0f0d1c', [x, r, s * (w - 2.4)], deita).por(tubo(4.9, 4.9, .5, 16), '#3b3a52', [x, r, s * (w + .6)], deita);
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5 + .3; o.por(caixa(4.8, 1.3, .5), PRATA, [x + Math.cos(a) * 2.6, r + Math.sin(a) * 2.6, s * (w + .95)], [0, 0, a]); }
  }
  { const x = c.cabine.at(-1)[0] - 6, e = cab(x), y = e[3] + 1.6; for (const s of [-1, 1]) o.por(caixa(1, .8, 4), ESCURO, [x, y - .6, s * (e[1] + .8)]).por(caixa(2.4, 2, 2.8), t, [x, y, s * (e[1] + 2.8)]); }   // retrovisores
}
