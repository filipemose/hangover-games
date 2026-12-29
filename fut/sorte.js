// Sorteio com semente: a mesma semente repete a mesma partida.
export function criarSorte(semente) {
  let a = semente >>> 0;
  const n = () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    n,
    estado: () => a >>> 0, // para salvar e continuar do mesmo ponto
    chance: p => n() < p,
    entre: (x, y) => x + n() * (y - x),
    inteiro: (x, y) => x + Math.floor(n() * (y - x + 1)),
    um: l => l[Math.floor(n() * l.length)],
    normal: () => Math.sqrt(-2 * Math.log(1 - n())) * Math.cos(2 * Math.PI * n()),
    peso(l, f) {
      let t = 0; for (const x of l) t += f(x);
      let r = n() * t;
      for (const x of l) if ((r -= f(x)) <= 0) return x;
      return l[l.length - 1];
    },
    embaralhar(l) {
      const b = [...l];
      for (let i = b.length - 1; i > 0; i--) { const k = Math.floor(n() * (i + 1)); [b[i], b[k]] = [b[k], b[i]]; }
      return b;
    },
  };
}
