// Mapa-múndi clicável em canvas: arrastar, aproximar e escolher um país.
const RAD = Math.PI / 180, px = lon => lon * RAD, py = lat => -Math.log(Math.tan(Math.PI / 4 + Math.max(-85, Math.min(85, lat)) * RAD / 2));
const TOPO = py(83.7), BASE = py(-56.5), ESQ = -169 * RAD, DIR = 191 * RAD;
const FONTE = 'Geist,system-ui,sans-serif';

// Lê mundo.json: [código, nome, polígonos], com coordenadas em 1/50 de grau.
export function lerMundo(dados) {
  const paises = new Map();
  for (const [id, nome, polis] of dados) {
    const forma = new Path2D(), pedacos = []; let maior = null;
    const caixa = [9, 9, -9, -9];
    for (const poli of polis) poli.forEach((anel, i) => {
      const c = [9, 9, -9, -9], xy = [], pts = [];
      for (let j = 0; j < anel.length; j += 2) {
        const lon = anel[j] / 50, lat = anel[j + 1] / 50, x = px(lon), y = py(lat);
        j ? forma.lineTo(x, y) : forma.moveTo(x, y); xy.push(x, y);
        c[0] = Math.min(c[0], x); c[1] = Math.min(c[1], y); c[2] = Math.max(c[2], x); c[3] = Math.max(c[3], y);
        if (!i) pts.push(lon * RAD, lat * RAD);
      }
      forma.closePath();
      if (i) return;
      for (const k of [0, 1]) { caixa[k] = Math.min(caixa[k], c[k]); caixa[k + 2] = Math.max(caixa[k + 2], c[k + 2]); }
      const area = (c[2] - c[0]) * (c[3] - c[1]);
      pedacos.push({ x: (c[0] + c[2]) / 2, y: (c[1] + c[3]) / 2, pts });
      if (!maior || area > maior.area) maior = { area, c, xy };
    });
    // Para medir distância, só o corpo do país e o que está perto: a Guiana Francesa não faz da França vizinha do Brasil.
    const m = maior.c, pontos = pedacos.filter(p => Math.hypot(p.x - (m[0] + m[2]) / 2, p.y - (m[1] + m[3]) / 2) < .3 + (m[2] - m[0]) / 2).flatMap(p => p.pts);
    paises.set(id, { id, nome, forma, caixa, corpo: maior.c, area: maior.area, pontos, ...centro(maior) });
  }
  return paises;
}

// Lugar do nome: na faixa mais larga do maior pedaço do país.
function centro({ c, xy }) {
  let melhor = { x: (c[0] + c[2]) / 2, y: (c[1] + c[3]) / 2, larg: 0 }, nota = -1;
  for (let i = 1; i < 12; i++) {
    const y = c[1] + (c[3] - c[1]) * i / 12, xs = [];
    for (let j = 0, n = xy.length; j < n; j += 2) {
      const x1 = xy[j], y1 = xy[j + 1], x2 = xy[(j + 2) % n], y2 = xy[(j + 3) % n];
      if (y1 > y !== y2 > y) xs.push(x1 + (y - y1) / (y2 - y1) * (x2 - x1));
    }
    xs.sort((a, b) => a - b);
    for (let j = 0; j + 1 < xs.length; j += 2) { const l = xs[j + 1] - xs[j], v = l * (1 - Math.abs(i - 6) / 14); if (v > nota) { nota = v; melhor = { x: (xs[j] + xs[j + 1]) / 2, y, larg: l }; } }
  }
  return melhor;
}

// Distância em km entre as fronteiras de dois países (0 para vizinhos).
export function distancia(paises, a, b) {
  const p = paises.get(a)?.pontos, q = paises.get(b)?.pontos; if (!p || !q) return 20000;
  const passo = l => Math.max(1, Math.ceil(l.length / 2 / 500)) * 2;
  const vet = l => { const o = []; for (let i = 0, s = passo(l); i < l.length; i += s) { const c = Math.cos(l[i + 1]); o.push(c * Math.cos(l[i]), c * Math.sin(l[i]), Math.sin(l[i + 1])); } return o; };
  const u = vet(p), v = vet(q); let m = -1;
  for (let i = 0; i < u.length; i += 3) for (let j = 0; j < v.length; j += 3) { const d = u[i] * v[j] + u[i + 1] * v[j + 1] + u[i + 2] * v[j + 2]; if (d > m) m = d; }
  const km = Math.acos(Math.min(1, m)) * 6371;
  return km < 60 ? 0 : km;
}

export class Mapa {
  constructor(tela, paises, aoEscolher) {
    Object.assign(this, { tela, paises, aoEscolher, z: 1, cx: 0, cy: (TOPO + BASE) / 2, escolha: null, resultado: null, ativo: true });
    this.ctx = tela.getContext('2d'); this.dedos = new Map();
    this.ordem = [...paises.values()].sort((a, b) => b.area - a.area);
    this.gestos();
    new ResizeObserver(() => this.pintar()).observe(tela);
    document.fonts?.ready.then(() => this.pintar());
  }
  // pontos de tela por unidade do mapa; z = 1 mostra o mundo inteiro
  get esc() { const { clientWidth: w, clientHeight: h } = this.tela; return Math.max(w / (DIR - ESQ), Math.min(h / (BASE - TOPO), w / (DIR - ESQ) * 1.6)) * this.z; }
  pontual(p) { return Math.max(p.corpo[2] - p.corpo[0], p.corpo[3] - p.corpo[1]) * this.esc < 9; }

  inicio() { this.z = 1; this.cx = .2; this.cy = (TOPO + BASE) / 2 - .15; this.pintar(); }
  limitar() {
    const { clientWidth: w, clientHeight: h } = this.tela, e = this.esc, mx = w / 2 / e, my = h / 2 / e;
    this.cx = mx * 2 >= DIR - ESQ ? (ESQ + DIR) / 2 : Math.max(ESQ + mx, Math.min(DIR - mx, this.cx));
    this.cy = my * 2 >= BASE - TOPO ? (TOPO + BASE) / 2 : Math.max(TOPO + my, Math.min(BASE - my, this.cy));
  }
  aproximar(f, x = this.tela.clientWidth / 2, y = this.tela.clientHeight / 2) {
    const a = this.esc, dx = x - this.tela.clientWidth / 2, dy = y - this.tela.clientHeight / 2;
    this.z = Math.max(1, Math.min(60, this.z * f)); const b = this.esc;
    this.cx += dx / a - dx / b; this.cy += dy / a - dy / b; this.pintar();
  }
  // Enquadra uma lista de países
  enquadrar(ids) {
    const l = ids.map(i => this.paises.get(i)).filter(Boolean); if (!l.length) return this.inicio();
    const c = [9, 9, -9, -9]; for (const p of l) { for (const k of [0, 1]) { c[k] = Math.min(c[k], p.corpo[k]); c[k + 2] = Math.max(c[k + 2], p.corpo[k + 2]); } }
    this.z = 1; const e = this.esc, { clientWidth: w, clientHeight: h } = this.tela;
    this.z = Math.max(1, Math.min(9, .62 * Math.min(w / (c[2] - c[0]) / e, h / (c[3] - c[1]) / e)));
    this.cx = (c[0] + c[2]) / 2; this.cy = (c[1] + c[3]) / 2; this.pintar();
  }
  // resultado: { certo, chutes: [{ pais, cor, letra }] }
  mostrar(resultado) { this.resultado = resultado; this.escolha = null; resultado ? this.enquadrar([resultado.certo, ...resultado.chutes.map(c => c.pais)]) : this.inicio(); }

  achar(x, y) {
    const { clientWidth: w, clientHeight: h } = this.tela, e = this.esc, mx = this.cx + (x - w / 2) / e, my = this.cy + (y - h / 2) / e;
    // País minúsculo na tela: basta tocar perto do pontinho, desde que ele esteja à vista.
    let perto = null, d = 13;
    for (const p of this.pontinhos || []) { const k = Math.hypot(p.x - mx, p.y - my) * e; if (k < d) { d = k; perto = p; } }
    if (perto) return perto.id;
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (const p of this.ordem) if (mx >= p.caixa[0] && mx <= p.caixa[2] && my >= p.caixa[1] && my <= p.caixa[3] && this.ctx.isPointInPath(p.forma, mx, my)) return p.id;
    return null;
  }

  pintar() { if (!this.agendado) this.agendado = requestAnimationFrame(() => { this.agendado = 0; this.quadro(); }); }
  quadro() {
    const { ctx, tela: t } = this, w = t.clientWidth, h = t.clientHeight; if (!w || !h) return;
    this.limitar();
    const d = Math.min(devicePixelRatio || 1, 2), e = this.esc, W = Math.round(w * d), H = Math.round(h * d);
    if (t.width !== W || t.height !== H) { t.width = W; t.height = H; }
    const tx = w / 2 - this.cx * e, ty = h / 2 - this.cy * e, r = this.resultado;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#dfe3e8'; ctx.fillRect(0, 0, W, H);
    ctx.setTransform(e * d, 0, 0, e * d, tx * d, ty * d);
    ctx.lineWidth = .8 / e; ctx.lineJoin = 'round'; ctx.strokeStyle = '#aeb3bb';
    const cor = p => r ? (p.id === r.certo ? '#12805c' : r.chutes.some(c => c.pais === p.id) ? '#c9ccd2' : '#fff') : p.id === this.escolha ? '#17181b' : p.id === this.sobre ? '#eceef1' : '#fff';
    const dentro = c => c[2] * e + tx > 0 && c[0] * e + tx < w && c[3] * e + ty > 0 && c[1] * e + ty < h;
    const vis = this.ordem.filter(p => dentro(p.caixa));
    for (const p of vis) { ctx.fillStyle = cor(p); ctx.fill(p.forma); ctx.stroke(p.forma); }
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';

    // Nomes: primeiro o que importa, depois do maior país ao menor, sem encavalar.
    const caixas = [], livre = b => caixas.every(c => b[0] > c[2] || b[2] < c[0] || b[1] > c[3] || b[3] < c[1]);
    const marca = id => id === this.escolha || r && (id === r.certo || r.chutes.some(c => c.pais === id));
    this.pontinhos = [];
    const pinos = new Map(); for (const c of r?.chutes || []) pinos.set(c.pais, [...(pinos.get(c.pais) || []), c]);
    for (const p of [...vis].sort((a, b) => marca(b.id) - marca(a.id) || this.pontual(a) - this.pontual(b))) {
      const x = p.x * e + tx, y = p.y * e + ty, m = marca(p.id), ponto = this.pontual(p), larg = Math.max(p.larg, Math.sqrt(p.area) * .75) * e;
      if (x < -20 || x > w + 20 || y < -20 || y > h + 20) continue;
      if (ponto && !m && e < 260) continue;
      const tam = Math.max(11.5, Math.min(16, 9 + larg / 22)); ctx.font = `${m ? 600 : 500} ${m ? Math.max(13, tam) : tam}px ${FONTE}`;
      const l = ctx.measureText(p.nome).width, dy = ponto ? 13 : 0;
      const pino = pinos.get(p.id), topo = pino ? 34 : 0;
      const cx = m ? Math.max(l / 2 + 6, Math.min(w - l / 2 - 6, x)) : x, b = [cx - l / 2 - 3, y + dy - tam * .65 - topo, cx + l / 2 + 3, y + dy + tam * .65];
      if (ponto) {
        this.pontinhos.push(p); ctx.beginPath(); ctx.arc(x, y, m ? 6 : 4, 0, 7); ctx.fillStyle = cor(p) === '#fff' ? '#6d727b' : cor(p); ctx.fill();
      }
      if (m || (larg > l * .72 || ponto && e > 420 || e > 900) && livre(b)) {
        caixas.push(b); ctx.lineWidth = 3.5; ctx.strokeStyle = cor(p) === '#fff' || ponto ? '#fffc' : cor(p);
        ctx.fillStyle = !ponto && ['#17181b', '#12805c'].includes(cor(p)) ? '#fff' : '#33363c';
        ctx.strokeText(p.nome, cx, y + dy); ctx.fillText(p.nome, cx, y + dy);
      }
      pino?.forEach((c, i) => {
        const gx = x + (i - (pino.length - 1) / 2) * 22, gy = y - 26;
        ctx.beginPath(); ctx.arc(gx, gy, 12, 0, 7); ctx.fillStyle = c.cor; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
        ctx.font = `600 13px ${FONTE}`; ctx.fillStyle = '#fff'; ctx.fillText(c.letra, gx, gy + .5);
      });
    }
  }

  gestos() {
    const t = this.tela, em = e => { const r = t.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    t.addEventListener('pointerdown', e => { t.setPointerCapture(e.pointerId); if (!this.dedos.size) this.andou = 0; this.dedos.set(e.pointerId, em(e)); if (this.dedos.size > 1) this.andou = 99; });
    t.addEventListener('pointermove', e => {
      const p = this.dedos.get(e.pointerId), n = em(e);
      if (!p) { if (e.pointerType === 'mouse' && this.ativo && !this.resultado) { const s = this.achar(n.x, n.y); if (s !== this.sobre) { this.sobre = s; t.style.cursor = s ? 'pointer' : ''; this.pintar(); } } return; }
      const [a, b] = [...this.dedos.values()], antes = b && Math.hypot(a.x - b.x, a.y - b.y);
      const dx = n.x - p.x, dy = n.y - p.y; this.andou += Math.hypot(dx, dy); Object.assign(p, n);
      if (this.andou < 6) return;
      const e1 = this.esc, parte = this.dedos.size; this.cx -= dx / e1 / parte; this.cy -= dy / e1 / parte;
      if (b) this.aproximar(Math.hypot(a.x - b.x, a.y - b.y) / Math.max(1, antes), (a.x + b.x) / 2, (a.y + b.y) / 2);
      this.pintar();
    });
    t.addEventListener('pointerup', e => {
      const p = this.dedos.get(e.pointerId); if (!p) return; this.dedos.delete(e.pointerId);
      if (this.dedos.size || this.andou >= 6 || !this.ativo || this.resultado) return;
      const id = this.achar(p.x, p.y); if (id) { this.escolha = id; this.pintar(); this.aoEscolher(id); }
    });
    t.addEventListener('pointercancel', e => this.dedos.delete(e.pointerId));
    t.addEventListener('pointerleave', () => { if (this.sobre) { this.sobre = null; this.pintar(); } });
    t.addEventListener('wheel', e => { e.preventDefault(); const p = em(e); this.aproximar(Math.exp(-Math.max(-80, Math.min(80, e.deltaY)) * .004), p.x, p.y); }, { passive: false });
  }
}
