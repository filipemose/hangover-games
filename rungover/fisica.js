// Como o carro anda. Cada jogador calcula o próprio carro, sempre em passos de DT.
import { LARGURA, MUNDO, RAMPA, BOOST, lugar } from './pistas.js';

export const DT = 1 / 60, MAX = 480, QUEIMA = 585, TURBO = 690;   // normal, turbo do Shift, energético
const GASTA = .42, RECARREGA = 1 / 12, MINIMO = .15;   // do tanque, por segundo; e quanto precisa ter para acender
// aderência dos pneus: quanto mais rápido, mais aberta a curva. Freando antes ela fecha; o freio de mão solta a traseira e gira além disso
const ADERE = 850, FREIA = 780, SOLTO = 200;   // SOLTO: quanto perde por segundo só de tirar o pé do acelerador
export const PESO = 580;            // gravidade, com o carro no ar
const EMBALO = .85;                 // segundos de energético que a faixa de boost dá
const SOBE = 250;                   // o máximo que uma rampa joga para cima
const prende = (v, a, b) => v < a ? a : v > b ? b : v;
export const giro = d => { d = (d + Math.PI) % (2 * Math.PI); return d < 0 ? d + Math.PI : d - Math.PI; };

// p: posição no traçado somando as voltas, em pontos do eixo. Negativa antes da largada.
// Tempos em segundos: turbo (energético), roda (rodando), caiu, tontura (volante invertido), borra (vista embaçada), escudo, taxi, imune (logo depois de rodar)
export function novoCarro(pista, vaga) {
  const p = -4 - vaga * 2.1, l = lugar(pista, p, vaga % 2 ? 40 : -40);
  return { x: l.x, y: l.y, a: l.a, vx: 0, vy: 0, p, longe: 0, nitro: .5, h: 0, vh: 0, noAr: 0, turbo: 0, roda: 0, caiu: 0, tontura: 0, borra: 0, escudo: 0, taxi: 0, imune: 0, deriva: false, queima: false, fora: false, contra: 0 };
}

// altura da rampa debaixo do carro; 0 se não há nenhuma
function rampaEm(c, pista) {
  for (const r of pista.rampas) { const dx = c.x - r.x, dy = c.y - r.y, u = dx * r.tx + dy * r.ty; if (u >= 0 && u <= RAMPA.L && Math.abs(dy * r.tx - dx * r.ty) < r.larg / 2 + 8) return Math.max(1, u / RAMPA.L * RAMPA.H); }
  return 0;
}
// Faixa de boost: vale uma vez por passada, no sentido da corrida. Devolve true na hora em que pega
function acelerar(c, pista) {
  const em = !c.noAr && c.h <= 0 && !(c.roda > 0) && pista.boosts.some(b => { const dx = c.x - b.x, dy = c.y - b.y, u = dx * b.tx + dy * b.ty; return u > 0 && u < BOOST.L && Math.abs(dy * b.tx - dx * b.ty) < BOOST.larg / 2 + 6 && c.vx * b.tx + c.vy * b.ty > 60; });
  const pegou = em && !c.noBoost; c.noBoost = em; if (!pegou) return false;
  c.turbo = Math.max(c.turbo, EMBALO); c.vx += Math.cos(c.a) * 70; c.vy += Math.sin(c.a) * 70; return true;
}
// Sobe a rampa e, no fim dela, solta o carro. Devolve true quando ele decola
function subir(c, pista) {
  const chao = rampaEm(c, pista);
  if (chao) { c.vh = chao > c.h ? Math.min(SOBE, (chao - c.h) / DT) : 0; c.h = Math.min(chao, c.h + 420 * DT); return false; }
  if (c.h <= 0) { c.vh = 0; return false; }
  c.vh = c.h > 12 ? c.vh : 0; c.noAr = DT; return true;
}

function situar(c, pista) {
  const N = pista.N, base = Math.round(c.p); let melhor = 1e9, qual = base;
  for (let j = base - 9; j <= base + 9; j++) {
    const q = pista.eixo[((j % N) + N) % N], d = (q.x - c.x) ** 2 + (q.y - c.y) ** 2;
    if (d < melhor) { melhor = d; qual = j; }
  }
  const q = pista.eixo[((qual % N) + N) % N];
  c.p = qual + prende(((c.x - q.x) * q.tx + (c.y - q.y) * q.ty) / 24, -.5, .5);
  return Math.sqrt(melhor);
}

export function voltarPista(c, pista) {
  const l = lugar(pista, c.p);
  Object.assign(c, { x: l.x, y: l.y, a: l.a, vx: 0, vy: 0, caiu: 0, longe: 0, roda: 0, h: 0, vh: 0, noAr: 0 });
}

// ent: { gas, freio, vira (-1 a 1), mao, turbo } · molhado: pista escorregadia
// Devolve o que aconteceu no passo: 'queda', 'batida', 'salto', 'pouso', 'boost' ou ''.
export function andar(c, ent, pista, molhado) {
  for (const k of ['turbo', 'roda', 'tontura', 'borra', 'escudo', 'taxi', 'imune']) if (c[k] > 0) c[k] = Math.max(0, c[k] - DT);
  c.canta = false;
  if (c.caiu > 0) { c.caiu -= DT; c.x += c.vx * DT * .4; c.y += c.vy * DT * .4; if (c.caiu <= 0) voltarPista(c, pista); return ''; }

  if (c.taxi > 0) {                                    // o táxi dirige sozinho, rápido e pelo meio
    const l = lugar(pista, c.p + 5), d = giro(Math.atan2(l.y - c.y, l.x - c.x) - c.a);
    c.a += prende(d, -7 * DT, 7 * DT);
    c.vx = Math.cos(c.a) * 740; c.vy = Math.sin(c.a) * 740; c.x += c.vx * DT; c.y += c.vy * DT;
    c.deriva = c.queima = c.fora = false; c.h *= .85; c.vh = c.noAr = 0; situar(c, pista); return '';
  }
  // no ar não há volante, freio nem turbo: o carro segue reto, do jeito que saiu da rampa
  if (c.noAr > 0) {
    c.noAr += DT; c.vh -= PESO * DT; c.h += c.vh * DT; c.x += c.vx * DT; c.y += c.vy * DT; c.deriva = c.queima = c.fora = false; c.nitro = prende(c.nitro + RECARREGA * DT, 0, 1);
    const longe = situar(c, pista); if (c.h > 0) return tocar(c, pista);
    const voou = c.noAr; c.h = c.vh = c.noAr = 0; if (tocar(c, pista) === 'queda') return 'queda';
    if (voou > .3 && longe < LARGURA / 2) c.nitro = Math.min(1, c.nitro + .2);   // caiu dentro da pista: ganha turbo
    return voou > .3 ? 'pouso' : '';
  }

  const cos = Math.cos(c.a), sen = Math.sin(c.a);
  let vf = c.vx * cos + c.vy * sen, vl = -c.vx * sen + c.vy * cos;
  const rodando = c.roda > 0, vira = c.tontura > 0 ? -ent.vira : ent.vira;
  const dist = situar(c, pista); c.fora = dist > LARGURA / 2 + 6;
  c.queima = !rodando && ent.turbo && c.nitro > (c.queima ? 0 : MINIMO) && vf > 40;
  c.nitro = prende(c.nitro + (c.queima ? -GASTA : RECARREGA) * DT, 0, 1);
  const forte = c.queima || c.turbo > 0, teto = (c.turbo > 0 ? TURBO : c.queima ? QUEIMA : MAX) * (c.fora ? forte ? .68 : .46 : 1);

  if (rodando) { vf *= 1 - 1.9 * DT; c.a += 13 * DT; }
  else {
    const mao = ent.mao && vf > 90;
    if (ent.gas || forte) vf += vf < teto ? (c.turbo > 0 ? 900 : c.queima ? 620 : 430) * (1 - .72 * Math.max(0, vf) / teto) * DT : 0;
    else if (!ent.freio) vf -= Math.sign(vf) * Math.min(Math.abs(vf), SOLTO * DT);
    if (ent.freio) vf -= vf > 0 ? FREIA * DT : vf > -150 ? 320 * DT : 0;
    if (vf > teto) vf -= Math.min(vf - teto, (c.fora ? 900 : 330) * DT);
    if (mao) vf -= 210 * DT;
    const ritmo = prende(Math.abs(vf) / 170, 0, 1) * Math.sign(vf) * (2.75 - .55 * prende(vf / MAX, 0, 1.3));
    const limite = ADERE * (molhado ? .85 : 1) / Math.max(1, Math.abs(vf));
    c.canta = !mao && Math.abs(vira * ritmo) > limite * 1.12;   // o pneu canta: rápido demais para a curva
    c.a += (mao ? vira * ritmo * 1.42 : prende(vira * ritmo, -limite, limite)) * DT;
  }
  // girar o carro não gira a velocidade: o que sobra de lado é a derrapagem
  const vx = cos * vf - sen * vl, vy = sen * vf + cos * vl, c2 = Math.cos(c.a), s2 = Math.sin(c.a);
  vf = vx * c2 + vy * s2; vl = -vx * s2 + vy * c2;
  const garra = rodando ? 1.2 : ent.mao ? (molhado ? 2.2 : 4.4) : (c.fora ? 5 : 8.5) * (molhado ? .32 : 1), antes = Math.abs(vl);
  vl *= Math.exp(-garra * DT);
  if (!rodando && vf > 60) vf += (antes - Math.abs(vl)) * .42;   // a derrapagem devolve parte do embalo
  c.deriva = !rodando && Math.abs(vl) > 85 && vf > 120;
  // o tanque volta sozinho; a derrapagem puxada no freio de mão enche mais depressa
  c.puxou = ent.mao ? .6 : Math.max(0, (c.puxou || 0) - DT);
  if (c.deriva && !c.fora && !c.queima && c.puxou > 0) c.nitro = Math.min(1, c.nitro + .5 * prende(Math.abs(vl) / 230, .3, 1) * DT);
  c.vx = vf * c2 - vl * s2; c.vy = vf * s2 + vl * c2;
  c.x += c.vx * DT; c.y += c.vy * DT;

  const saiu = subir(c, pista), houve = tocar(c, pista); if (houve) return houve;
  // muito longe do próprio trecho (cortou caminho ou se perdeu): volta para onde estava
  c.longe = dist > 330 ? c.longe + DT : 0;
  if (c.longe > 1.6) voltarPista(c, pista);
  const q = pista.eixo[((Math.round(c.p) % pista.N) + pista.N) % pista.N];
  c.contra = c.vx * q.tx + c.vy * q.ty < -60 ? c.contra + DT : 0;
  return acelerar(c, pista) ? 'boost' : saiu && c.vh > 80 ? 'salto' : '';
}
// batida nos objetos e queda para fora do mapa
function tocar(c, pista) {
  let houve = '';
  if (c.h < 60) for (const o of pista.solidos) {
    const dx = c.x - o.x, dy = c.y - o.y, d = Math.hypot(dx, dy), m = o.r + 17;
    if (d < m && d > 0) {
      const nx = dx / d, ny = dy / d, v = c.vx * nx + c.vy * ny; c.x = o.x + nx * m; c.y = o.y + ny * m;
      if (v < 0) { c.vx -= 1.45 * v * nx; c.vy -= 1.45 * v * ny; if (v < -120) houve = 'batida'; }
    }
  }
  if (c.x < 0 || c.y < 0 || c.x > MUNDO.L || c.y > MUNDO.A) { c.caiu = 1.1; c.h = c.vh = c.noAr = 0; c.nitro *= .6; return 'queda'; }
  return houve;
}

// Motorista automático: robôs, e o carro de quem já terminou.
// b: { lado, calma, nervo } dá um jeito próprio a cada robô
export function dirigir(c, pista, b) {
  const v = Math.hypot(c.vx, c.vy), alvo = lugar(pista, c.p + 4 + v / 62, b.lado);
  let d = giro(Math.atan2(alvo.y - c.y, alvo.x - c.x) - c.a);
  // a velocidade que cada trecho à frente aguenta, somada ao que ainda dá para frear até lá; com folga, para o robô não ser perfeito
  let curva = 0, bom = 1e3; const i = Math.round(c.p);
  for (let j = 0; j < 6 + v / 26; j++) { const k = Math.abs(pista.eixo[(((i + j) % pista.N) + pista.N) % pista.N].k); if (j > 2) curva = Math.max(curva, k); bom = Math.min(bom, Math.sqrt(ADERE * .45 * b.nervo / Math.max(k, 1e-4) + FREIA * .4 * j * 24)); }
  if (c.tontura > 0 && b.nervo < 1.1) d *= .2;
  return { gas: v < Math.min(bom, MAX * b.calma), freio: v > bom + 25, vira: prende(d * 3.2, -1, 1), mao: false, turbo: curva < .0016 && (c.queima || c.nitro > .7) && !c.fora && Math.abs(d) < .2 };
}
