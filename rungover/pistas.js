// As pistas: traçado, medidas e onde ficam as caixas e os objetos do cenário. Sem tela.
export const MUNDO = { L: 4400, A: 3000 }, LARGURA = 176, PASSO = 24, RAMPA = { L: 96, H: 42 }, BOOST = { L: 134, larg: 60 };   // comprimento e altura da rampa; comprimento e largura da faixa de boost

// Cada corrida sorteia um cenário e um traçado novo. Tudo sai de um número só (a semente),
// que vai para a sala: com a mesma semente, todo mundo monta a mesma pista.
export const CENARIOS = [
  { id: 'cidade', nome: 'Cidade à noite' },
  { id: 'praia', nome: 'Praia' },
  { id: 'neve', nome: 'Neve' },
  { id: 'deserto', nome: 'Deserto' },
];

export function sorteador(semente) {
  let s = semente >>> 0;
  return () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// O contorno de uma mancha de quadradinhos que cresce ao acaso: dá sempre uma volta
// fechada que nunca se cruza. Depois os cantos são empurrados e alguns, cortados.
const COL = 6, LIN = 4;
function contorno(sorte) {
  const cheio = new Set(), k = (x, y) => y * 10 + x, tem = (x, y) => cheio.has(k(x, y)) ? 1 : 0;
  // o vizinho só entra se a mancha continuar inteira, sem buraco e sem quadradinhos ligados só pela quina
  const cabe = (x, y) => {
    if (tem(x, y)) return false;
    const r = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]].map(([a, b]) => tem(x + a, y + b));
    let trocas = 0; for (let i = 0; i < 8; i++) trocas += r[i] !== r[(i + 1) % 8];
    return trocas === 2 && r[0] + r[2] + r[4] + r[6] > 0;
  };
  cheio.add(k(Math.floor(sorte() * COL), Math.floor(sorte() * LIN)));
  const alvo = 11 + Math.floor(sorte() * 5);
  for (let n = 0; n < 400 && cheio.size < alvo; n++) { const x = Math.floor(sorte() * COL), y = Math.floor(sorte() * LIN); if (cabe(x, y)) cheio.add(k(x, y)); }
  const sai = new Map();
  for (const c of cheio) {
    const x = c % 10, y = (c - x) / 10;
    if (!tem(x, y - 1)) sai.set(k(x, y), k(x + 1, y));
    if (!tem(x + 1, y)) sai.set(k(x + 1, y), k(x + 1, y + 1));
    if (!tem(x, y + 1)) sai.set(k(x + 1, y + 1), k(x, y + 1));
    if (!tem(x - 1, y)) sai.set(k(x, y + 1), k(x, y));
  }
  const nos = [], ini = [...sai.keys()][0]; let q = ini;
  do { nos.push([q % 10, Math.floor(q / 10)]); q = sai.get(q); } while (q !== ini && nos.length < 99);
  const n = nos.length, canto = i => { const a = nos[(i + n - 1) % n], b = nos[(i + 1) % n]; return a[0] !== b[0] && a[1] !== b[1]; };
  const dx = (MUNDO.L - 800) / COL, dy = (MUNDO.A - 760) / LIN;
  let pts = nos.map(([x, y], i) => [400 + x * dx + (sorte() - .5) * 190, 380 + y * dy + (sorte() - .5) * 170, canto(i) && sorte() < .3]);
  pts = pts.filter((p, i) => !p[2] || pts[(i + n - 1) % n][2]);
  if (sorte() < .5) pts.reverse();
  return pts.map(p => [Math.round(p[0]), Math.round(p[1])]);
}

// Curva suave que passa por todos os pontos, reamostrada a cada PASSO.
function amostrar(p) {
  const fino = [], n = p.length;
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [p[(i + n - 1) % n], p[i], p[(i + 1) % n], p[(i + 2) % n]];
    // variante centrípeta: não faz laços quando os pontos estão a distâncias diferentes
    const dt = (u, v) => Math.max(1e-3, Math.sqrt(Math.hypot(u[0] - v[0], u[1] - v[1])));
    const t1 = dt(a, b), t2 = t1 + dt(b, c), t3 = t2 + dt(c, d);
    const mix = (u, v, x, y, t) => [0, 1].map(k => ((y - t) * u[k] + (t - x) * v[k]) / (y - x));
    for (let j = 0; j < 40; j++) {
      const t = t1 + (t2 - t1) * j / 40;
      const A = mix(a, b, 0, t1, t), B = mix(b, c, t1, t2, t), C = mix(c, d, t2, t3, t);
      fino.push(mix(mix(A, B, 0, t2, t), mix(B, C, t1, t3, t), t1, t2, t));
    }
  }
  let total = 0; const s = [0];
  for (let i = 1; i <= fino.length; i++) { const u = fino[i - 1], v = fino[i % fino.length]; s.push(total += Math.hypot(v[0] - u[0], v[1] - u[1])); }
  const N = Math.round(total / PASSO), r = [];
  for (let i = 0, j = 0; i < N; i++) {
    const q = i * total / N; while (s[j + 1] < q) j++;
    const f = (q - s[j]) / (s[j + 1] - s[j]), u = fino[j], v = fino[(j + 1) % fino.length];
    // arredondado, para navegadores diferentes chegarem ao mesmo número
    r.push({ x: Math.round((u[0] + (v[0] - u[0]) * f) * 100) / 100, y: Math.round((u[1] + (v[1] - u[1]) * f) * 100) / 100 });
  }
  r.forEach((q, i) => { const u = r[(i + N - 1) % N], v = r[(i + 1) % N], d = Math.hypot(v.x - u.x, v.y - u.y); q.tx = (v.x - u.x) / d; q.ty = (v.y - u.y) / d; });
  r.forEach((q, i) => { const u = r[(i + N - 2) % N], v = r[(i + 2) % N]; q.k = (u.tx * v.ty - u.ty * v.tx) / (4 * PASSO); });
  // a largada fica no trecho mais reto
  let onde = 0, menor = 1e9;
  for (let i = 0; i < N; i++) { let c = 0; for (let j = -26; j < 8; j++) c += Math.abs(r[(i + j + N) % N].k); if (c < menor - 1e-6) { menor = c; onde = i; } }
  return [...r.slice(onde), ...r.slice(0, onde)];
}

// Serve para correr? Nem curva impossível, nem trechos colados, nem curta ou comprida demais.
function boa(eixo) {
  const N = eixo.length; if (N < 560 || N > 740) return false;
  for (const q of eixo) if (Math.abs(q.k) > 1 / 105 || Math.min(q.x, q.y, MUNDO.L - q.x, MUNDO.A - q.y) < 170) return false;
  for (let i = 0; i < N; i += 3) for (let j = i + 24; j < N - 24 + Math.min(i, 24); j += 3) if ((eixo[i].x - eixo[j].x) ** 2 + (eixo[i].y - eixo[j].y) ** 2 < 335 ** 2) return false;
  return true;
}

// Objetos de cada cenário: [tipo, raio, quantos, sólido]. O raio também vale para a batida.
const OBJETOS = {
  cidade: [['predio', 170, 9, 1], ['predio', 115, 14, 1], ['casa', 78, 12, 1], ['arvore', 46, 26, 1], ['poste', 13, 44, 1], ['parado', 34, 16, 1], ['bueiro', 18, 12, 0]],
  praia: [['barraca', 100, 4, 1], ['palmeira', 72, 20, 1], ['guardasol', 58, 22, 1], ['toalha', 42, 16, 0], ['castelo', 40, 7, 1], ['prancha', 44, 9, 0], ['bola', 20, 9, 0], ['concha', 11, 30, 0]],
  neve: [['lago', 170, 3, 0], ['cabana', 105, 6, 1], ['pinheiro', 70, 32, 1], ['pinheiro', 48, 26, 1], ['pedra', 44, 9, 1], ['boneco', 34, 9, 1], ['toco', 20, 12, 0]],
  deserto: [['rocha', 150, 5, 1], ['rocha', 80, 12, 1], ['tenda', 84, 4, 1], ['cacto', 34, 34, 1], ['moita', 28, 26, 0], ['caveira', 26, 6, 0], ['pedra', 26, 20, 1]],
};

function montar(semente) {
  const t = CENARIOS[semente % CENARIOS.length], sorte = sorteador(semente), eixo = amostrar(contorno(sorte)), N = eixo.length, objetos = [];
  const livre = (x, y, r) => eixo.every(q => Math.hypot(q.x - x, q.y - y) > LARGURA / 2 + r + 22) && objetos.every(o => Math.hypot(o.x - x, o.y - y) > o.r + r + 8);
  for (const [tipo, r, quantos, solido] of OBJETOS[t.id])
    for (let i = 0; i < quantos; i++) for (let j = 0; j < 90; j++) {
      const x = r + 30 + sorte() * (MUNDO.L - 2 * r - 60), y = r + 30 + sorte() * (MUNDO.A - 2 * r - 60);
      if (livre(x, y, r)) { objetos.push({ tipo, x, y, r, solido: !!solido, a: sorte() * 6.283, v: Math.floor(sorte() * 1000) }); break; }
    }
  // ao longo da pista: setas nas curvas fechadas, público, anúncios, plantas e bandeiras. Os grandes não ficam por dentro da curva, para não tapar a pista
  const [verde, rv] = { cidade: ['arvore', 46], praia: ['palmeira', 46], neve: ['pinheiro', 48], deserto: ['cacto', 34] }[t.id];
  const poe = (tipo, r, i, l, folga, v) => { const q = eixo[i], d = l * (LARGURA / 2 + r + folga), x = q.x - q.ty * d, y = q.y + q.tx * d; if (Math.min(x, y, MUNDO.L - x, MUNDO.A - y) < r + 8 || !livre(x, y, r)) return false; objetos.push({ tipo, x, y, r, solido: true, a: Math.atan2(-q.tx * l, q.ty * l), v }); return true; };
  for (let i = 12, j = 0; i < N - 6; i += 9, j++) { const q = eixo[i]; if (Math.abs(q.k) > .0042) poe('seta', 24, i, -Math.sign(q.k), 24, q.k > 0 ? 1 : 0); }
  for (let i = 5, j = 0; i < N; i += 4, j++) { const l = j % 2 ? 1 : -1, limpo = !eixo.slice(i, i + 16).some(q => q.k * l > .0018); if (limpo && j % 13 === 2 && poe('arquibancada', 92, i, l, 26, 0)) continue; if (limpo && j % 13 === 8 && poe('outdoor', 64, i, l, 26, j)) continue; if (j % 3 ? poe(verde, rv, i, l, 26, i * 7) : poe('bandeira', 13, i, l, 24, j)) continue; poe('bandeira', 13, i, l, 24, j); }
  for (let i = 2; i < N; i += 3) { const q = eixo[i], l = i % 2 ? 1 : -1, d = l * (LARGURA / 2 + 30 + i * 7 % 18); objetos.push({ tipo: 'canteiro', k: t.id, x: q.x - q.ty * d, y: q.y + q.tx * d, r: 12 + i % 3 * 2, solido: false, a: 0, v: i }); }
  // quatro fileiras de caixas, longe da largada
  const caixas = [];
  for (const f of [.16, .39, .62, .85]) {
    let i = Math.round(f * N); for (let j = 0; j < 14 && Math.abs(eixo[i].k) > .0012; j++) i++;
    const q = eixo[i];
    for (const l of [-54, 0, 54]) caixas.push({ x: q.x - q.ty * l, y: q.y + q.tx * l, i });
  }
  // rampas: onde a pista segue reta o bastante para cair nela, longe da largada, das caixas e umas das outras.
  // A do trecho mais reto toma a pista toda; as outras deixam um lado livre e ficam do lado para onde a pista vai
  const rampas = [], vagas = [];
  for (let i = 24; i < N - 44; i++) {
    if (caixas.some(q => i - q.i > -8 && i - q.i < 6)) continue; const q = eixo[i]; let torto = 0, vai = 0;
    for (let j = -8; j < 24; j++) { const p = eixo[i + j], d = (p.y - q.y) * q.tx - (p.x - q.x) * q.ty; torto = Math.max(torto, Math.abs(d) * (j < 0 ? 3 : 1)); if (j > 12) vai += d; }
    if (torto < 62) vagas.push([torto, i, vai]);
  }
  vagas.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (const [, i, vai] of vagas) {
    if (rampas.length > 3) break; if (rampas.some(r => Math.abs(r.i - i) < 75)) continue;
    const q = eixo[i], cheia = !rampas.length, lado = cheia ? 0 : (Math.abs(vai) > 100 ? vai > 0 : i % 2) ? 42 : -42; rampas.push({ i, x: q.x - q.ty * lado, y: q.y + q.tx * lado, tx: q.tx, ty: q.ty, larg: cheia ? 164 : 82 });
  }
  // faixas de boost: tomam um terço da pista, num lado só. Longe das rampas, porque o salto com boost cairia fora; a curva pode vir logo depois
  const boosts = [], retos = [];
  for (let i = 30; i < N - 30; i++) {
    if (rampas.some(r => r.i - i > -24 && r.i - i < 52) || caixas.some(q => Math.abs(i - q.i) < 9)) continue;
    let k = 0; for (let j = -4; j < 16; j++) k = Math.max(k, Math.abs(eixo[i + j].k)); if (k < .0034) retos.push([k, i]);
  }
  retos.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (const [, i] of retos) {
    if (boosts.length > 2) break; if (boosts.some(b => Math.abs(b.i - i) < 100)) continue;
    const q = eixo[i], lado = i % 2 ? 54 : -54; boosts.push({ i, lado, x: q.x - q.ty * lado, y: q.y + q.tx * lado, tx: q.tx, ty: q.ty });
  }
  return { ...t, semente, eixo, N, objetos, solidos: objetos.filter(o => o.solido), caixas, rampas, boosts };
}

let ultima = null;
export const pista = semente => ultima?.semente === semente ? ultima : ultima = montar(semente);

// Só quem comanda a sala sorteia; os outros recebem a semente pronta.
export function sortearPista(cenario, acaso = Math.random) {
  for (;;) { const s = Math.floor(acaso() * 5e8) * CENARIOS.length + cenario; if (boa(amostrar(contorno(sorteador(s))))) return s; }
}

// Lugar no traçado: índice com fração, deslocado para o lado.
export function lugar(p, s, lado = 0) {
  s = ((s % p.N) + p.N) % p.N;
  const i = Math.floor(s), f = s - i, a = p.eixo[i], b = p.eixo[(i + 1) % p.N];
  const tx = a.tx + (b.tx - a.tx) * f, ty = a.ty + (b.ty - a.ty) * f;
  return { x: a.x + (b.x - a.x) * f - ty * lado, y: a.y + (b.y - a.y) * f + tx * lado, a: Math.atan2(ty, tx) };
}
