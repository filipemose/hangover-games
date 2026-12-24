// O desenho: uma sequência de comandos em texto que só cresce. Todo mundo que
// recebe a mesma sequência chega à mesma imagem.
//   !CTxxyy  começa um traço (cor, tamanho, ponto)   xxyy  continua o traço
//   #Cxxyy   balde de tinta                          ~  desfaz      *  limpa
export const LARG = 1000, ALT = 750;
export const CORES = ['#1b1b1f', '#8b8b93', '#ffffff', '#e2352b', '#ff8a1f', '#ffd02e', '#4cb944', '#12805c', '#33b5e8', '#2446c8', '#8a3fc0', '#ff7eb6', '#8a4b22', '#f3c29a'];
export const TAMANHOS = [5, 12, 26, 56];
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const num = (s, i) => A.indexOf(s[i]) * 64 + A.indexOf(s[i + 1]);
const cod = v => A[v >> 6] + A[v & 63];
const lim = (v, m) => Math.max(0, Math.min(m - 1, Math.round(v)));
export const ponto = (x, y) => cod(lim(x, LARG)) + cod(lim(y, ALT));

export class Tela {
  constructor(canvas) {
    canvas.width = LARG; canvas.height = ALT;
    this.x = canvas.getContext('2d', { willReadFrequently: true });
    this.x.lineCap = this.x.lineJoin = 'round';
    this.zerar();
  }
  zerar() { this.feitos = []; this.resto = ''; this.branco(); }
  branco() { this.x.fillStyle = '#fff'; this.x.fillRect(0, 0, LARG, ALT); }
  receber(texto) {
    const s = this.resto + texto;
    let i = 0;
    while (i < s.length) {
      const c = s[i], n = c === '!' ? 7 : c === '#' ? 6 : c === '~' || c === '*' ? 1 : 4;
      if (i + n > s.length) break;
      if (c === '!') this.novo({ cor: A.indexOf(s[i + 1]), tam: A.indexOf(s[i + 2]), p: [[num(s, i + 3), num(s, i + 5)]] });
      else if (c === '#') this.novo({ balde: 1, cor: A.indexOf(s[i + 1]), p: [[num(s, i + 2), num(s, i + 4)]] });
      else if (c === '*') this.novo({ limpa: 1 });
      else if (c === '~') { this.feitos.pop(); this.refazer(); }
      else {
        const t = this.feitos.at(-1);
        if (t?.p && !t.balde) { t.p.push([num(s, i), num(s, i + 2)]); this.risco(t, t.p.length - 1); }
      }
      i += n;
    }
    this.resto = s.slice(i);
  }
  novo(t) { this.feitos.push(t); this.aplicar(t); }
  aplicar(t) {
    if (t.limpa) this.branco();
    else if (t.balde) this.balde(t);
    else for (let i = 0; i < t.p.length; i++) this.risco(t, i);
  }
  refazer() {
    this.branco();
    const de = Math.max(0, this.feitos.findLastIndex(t => t.limpa));
    for (const t of this.feitos.slice(de)) this.aplicar(t);
  }
  risco(t, i) {
    const x = this.x, a = t.p[Math.max(0, i - 1)], b = t.p[i];
    x.strokeStyle = CORES[t.cor] || CORES[0]; x.lineWidth = TAMANHOS[t.tam] || 5;
    x.beginPath(); x.moveTo(...a); x.lineTo(b[0] + (a === b ? .01 : 0), b[1]); x.stroke();
  }
  balde(t) {
    const img = this.x.getImageData(0, 0, LARG, ALT), d = img.data, [x0, y0] = t.p[0];
    if (x0 >= LARG || y0 >= ALT) return;
    const h = parseInt((CORES[t.cor] || CORES[0]).slice(1), 16), n = [h >> 16, h >> 8 & 255, h & 255];
    const o = (y0 * LARG + x0) * 4, r = d[o], g = d[o + 1], b = d[o + 2];
    const feito = new Uint8Array(LARG * ALT), pilha = [y0 * LARG + x0];
    const serve = i => { const j = i * 4; return !feito[i] && Math.abs(d[j] - r) + Math.abs(d[j + 1] - g) + Math.abs(d[j + 2] - b) < 150; };
    const pinta = i => { feito[i] = 1; const j = i * 4; d[j] = n[0]; d[j + 1] = n[1]; d[j + 2] = n[2]; };
    while (pilha.length) {
      let i = pilha.pop();
      if (!serve(i)) continue;
      const lin = Math.floor(i / LARG) * LARG;
      while (i > lin && serve(i - 1)) i--;
      let cima = false, baixo = false;
      for (; i < lin + LARG && serve(i); i++) {
        pinta(i);
        const c = i >= LARG && serve(i - LARG), e = i + LARG < LARG * ALT && serve(i + LARG);
        if (c && !cima) pilha.push(i - LARG);
        if (e && !baixo) pilha.push(i + LARG);
        cima = c; baixo = e;
      }
    }
    this.x.putImageData(img, 0, 0);
  }
}

// Tira o que não aparece mais (desfeito, ou de antes de limpar), para guardar o desenho menor.
export function enxugar(texto) {
  let l = [];
  for (let i = 0; i < texto.length;) {
    const c = texto[i], n = c === '!' ? 7 : c === '#' ? 6 : c === '~' || c === '*' ? 1 : 4, t = texto.slice(i, i + n);
    if (t.length < n) break;
    if (c === '~') l.pop(); else if (n > 4 || c === '*') l.push(t); else if (l.at(-1)?.[0] === '!') l[l.length - 1] += t;
    i += n;
  }
  return l.slice(l.lastIndexOf('*') + 1).join('');
}

// Acervo: tudo que cada pessoa produziu em cada etapa (desenho ou texto), copiado
// para todo mundo. O estado publicado cabe em 4 KB e pode pular versões, então cada
// um anuncia o que tem, pede o pedaço que falta e recebe até três pedaços por vez.
const PED = 900, MAXPED = 330;
const novoSid = () => Math.random().toString(36).slice(2, 7);
export class Acervo {
  constructor(eu) { this.eu = eu; this.meus = new Map(); this.deles = new Map(); this.giro = 0; }
  esquecer(antesDe) {
    for (const m of [this.meus, ...this.deles.values()]) for (const k of m.keys()) if (k < antesDe) m.delete(k);
  }
  acrescentar(k, t) {
    if (!this.meus.has(k)) this.meus.set(k, { sid: novoSid(), s: '' });
    const b = this.meus.get(k); if (b.s.length + t.length <= PED * MAXPED) b.s += t;
  }
  escrever(k, texto) { this.meus.set(k, { sid: novoSid(), s: '"' + encodeURIComponent(texto) }); }
  // situação do que `quem` fez na etapa k: { sid, s: conteúdo contínuo, completo }
  ler(quem, k) {
    if (quem === this.eu) { const b = this.meus.get(k); return b?.s ? { ...b, completo: true } : null; }
    const b = this.deles.get(quem)?.get(k); return b?.n ? { sid: b.sid, s: b.s, completo: b.s.length >= b.n } : null;
  }
  receber(quem, t) {
    if (!t || quem === this.eu || !Array.isArray(t.a) || !Array.isArray(t.c)) return;
    if (!this.deles.has(quem)) this.deles.set(quem, new Map());
    const m = this.deles.get(quem);
    for (const [k, sid, n] of t.a.slice(0, 20)) {
      if (!Number.isInteger(k) || !(n >= 0 && n <= PED * MAXPED)) continue;
      let b = m.get(k);
      if (b?.sid !== sid) m.set(k, b = { sid, n: 0, s: '', ped: [] });
      b.n = Math.max(b.n, n);
    }
    for (const [sid, i, txt] of t.c) for (const b of m.values()) if (b.sid === sid && i >= 0 && i < MAXPED && typeof txt === 'string') {
      if (txt.length > (b.ped[i]?.length || 0)) b.ped[i] = txt;
      for (let j = Math.floor(b.s.length / PED); b.ped[j]; j++) { b.s += b.ped[j].slice(b.s.length - j * PED); if (b.ped[j].length < PED) break; }
    }
  }
  pedidos(base) {
    const q = {};
    for (const [quem, m] of this.deles) {
      const f = [...m].filter(([k, b]) => k >= base && b.s.length < b.n).sort((a, b) => b[0] - a[0])[0];
      if (f) q[quem] = [f[1].sid, Math.floor(f[1].s.length / PED)];
    }
    return q;
  }
  // vivo: etapa em andamento, vai sempre o final dela (ou tudo, se inteiro)
  pacote(base, vivo, pedidos, limite = 3, inteiro = false) {
    const a = [], c = [], pode = [];
    const por = (l, b, i) => { const t = b.s.slice(i * PED, (i + 1) * PED); if (i >= 0 && t && !l.some(x => x[0] === b.sid && x[1] === i)) l.push([b.sid, i, t]); };
    for (const [k, b] of this.meus) if (k >= base && b.s) {
      a.push([k, b.sid, b.s.length]);
      const u = Math.floor(b.s.length / PED);
      if (k === vivo) for (let i = inteiro ? Math.max(0, u - limite + 1) : u - 1; i <= u; i++) por(c, b, i);
    }
    for (let d = 0; d < limite; d++) for (const [sid, i] of pedidos) for (const b of this.meus.values()) if (b.sid === sid && !c.some(x => x[0] === sid && x[1] === i + d)) por(pode, b, i + d);
    const vagas = limite - c.length;
    if (pode.length > vagas) { const g = Math.floor(this.giro++ / 2) * vagas; for (let n = 0; n < vagas; n++) c.push(pode[(g + n) % pode.length]); } else c.push(...pode);
    return { a, c };
  }
}
export const ehTexto = s => s[0] === '"';
export const abrirTexto = s => { try { return decodeURIComponent(s.slice(1)).slice(0, 90); } catch { return ''; } };
