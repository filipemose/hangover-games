// Sons feitos na hora, sem arquivos. Só tocam depois do primeiro clique, como o navegador exige.
const VOLUME = .3;
let ctx = null, geral, motor, ruido, chiado;
const guardado = () => { try { return localStorage.getItem('rungover.mudo') === '1'; } catch { return false; } };
export let mudo = guardado();
export function ligar() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new AudioContext(); } catch { return; }
  geral = ctx.createGain(); geral.gain.value = mudo ? 0 : VOLUME; geral.connect(ctx.destination);
  const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; ruido = b;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; const g = ctx.createGain(); g.gain.value = 0; f.connect(g).connect(geral);
  const os = [1, 1.51].map((k, i) => { const o = ctx.createOscillator(); o.type = i ? 'square' : 'sawtooth'; o.frequency.value = 50 * k; o.connect(f); o.start(); return [o, k]; }); motor = { os, f, g };
  const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; const bf = ctx.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = 1500; bf.Q.value = 3; const sg = ctx.createGain(); sg.gain.value = 0; s.connect(bf).connect(sg).connect(geral); s.start(); chiado = sg;
}
export function trocarMudo() { mudo = !mudo; try { localStorage.setItem('rungover.mudo', mudo ? '1' : '0'); } catch {} if (geral) geral.gain.value = mudo ? 0 : VOLUME; return mudo; }
export function rodar(vel, forte, deriva, vivo) {
  if (!ctx) return; const t = ctx.currentTime, h = 46 + vel * .2 + (forte ? 34 : 0);
  for (const [o, k] of motor.os) o.frequency.setTargetAtTime(h * k, t, .07);
  motor.f.frequency.setTargetAtTime(260 + vel * 1.1 + (forte ? 700 : 0), t, .1); motor.g.gain.setTargetAtTime(vivo ? .085 : 0, t, .1); chiado.gain.setTargetAtTime(vivo && deriva ? .13 : 0, t, .05);
}
function nota(de, ate, dur, tipo = 'square', vol = .16, quando = 0) { if (!ctx) return; const t = ctx.currentTime + quando, o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, ate), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(geral); o.start(t); o.stop(t + dur); }
function sopro(freq, dur, vol = .3, tipo = 'highpass') { if (!ctx) return; const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = ruido; f.type = tipo; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f).connect(g).connect(geral); s.start(t, Math.random() * .5, dur); }
export const toca = {
  acertou: () => { nota(740, 740, .08, 'square', .12); nota(1110, 1110, .16, 'square', .12, .08); }, perto: () => nota(1250, 1250, .05, 'square', .09),
  troca: () => nota(620, 820, .07, 'triangle', .16),
  bipe: () => nota(440, 440, .16), ja: () => nota(880, 880, .5), caixa: () => { for (let i = 0; i < 5; i++) nota(500 + i * 130, 520 + i * 130, .07, 'square', .07, i * .06); },
  jogar: () => sopro(700, .3, .2, 'bandpass'), vidro: () => { sopro(3500, .35, .35); nota(2400, 900, .12, 'triangle', .12); }, turbo: () => { sopro(500, .7, .3, 'bandpass'); nota(140, 520, .5, 'sawtooth', .1); },
  mal: () => nota(420, 110, .55, 'sawtooth', .14), bom: () => { nota(520, 780, .14, 'triangle', .2); nota(780, 1040, .2, 'triangle', .2, .12); }, volta: () => { nota(660, 660, .1); nota(990, 990, .2, 'square', .14, .1); },
  fim: () => [523, 659, 784, 1047].forEach((f, i) => nota(f, f, .22, 'square', .14, i * .13)), salto: () => nota(260, 620, .28, 'triangle', .2), pouso: () => { sopro(220, .18, .4, 'lowpass'); nota(120, 60, .14, 'sine', .25); }, queda: () => nota(600, 70, .8, 'sine', .25), batida: () => sopro(300, .15, .4, 'lowpass'), alerta: () => { nota(900, 900, .08); nota(900, 900, .08, 'square', .14, .14); },
};
