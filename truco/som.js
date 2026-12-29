// Sons feitos na hora, sem arquivos, e o grito de truco pela voz do próprio navegador, quando houver uma em português.
const VOLUME = .32; let ctx = null, geral, ruido;
export let mudo = (() => { try { return localStorage.getItem('truco.mudo') === '1'; } catch { return false; } })();
export function ligar() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new AudioContext(); } catch { return; }
  geral = ctx.createGain(); geral.gain.value = mudo ? 0 : VOLUME; geral.connect(ctx.destination); ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
export function trocarMudo() { mudo = !mudo; try { localStorage.setItem('truco.mudo', mudo ? '1' : '0'); } catch {} if (geral) geral.gain.value = mudo ? 0 : VOLUME; if (mudo) try { speechSynthesis.cancel(); } catch {} }
function nota(de, ate, dur, tipo = 'triangle', vol = .2, quando = 0) { if (!ctx) return; const t = ctx.currentTime + quando, o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, ate), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(geral); o.start(t); o.stop(t + dur); }
function sopro(freq, dur, vol = .3, tipo = 'bandpass', quando = 0) { if (!ctx) return; const t = ctx.currentTime + quando, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = ruido; f.type = tipo; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f).connect(g).connect(geral); s.start(t, Math.random() * .5, dur); }
export const toca = {
  carta: () => { sopro(2600, .07, .35); sopro(500, .06, .3, 'lowpass', .02); }, dar: () => { for (let i = 0; i < 9; i++) sopro(3000 + i * 60, .06, .2, 'bandpass', i * .1); },
  tapa: () => { sopro(260, .22, 1, 'lowpass'); nota(110, 45, .2, 'sine', .7); sopro(3600, .16, .12, 'highpass', .03); },
  vez: () => { nota(660, 660, .1, 'triangle', .18); nota(880, 880, .16, 'triangle', .18, .1); }, sinal: () => nota(900, 1350, .12, 'sine', .14),
  ganhou: () => [523, 659, 784].forEach((f, i) => nota(f, f, .2, 'triangle', .22, i * .1)), perdeu: () => [392, 330, 262].forEach((f, i) => nota(f, f * .97, .26, 'triangle', .2, i * .14)), fim: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => nota(f, f, .24, 'square', .1, i * .13)),
  pede: () => { nota(180, 260, .28, 'sawtooth', .16); nota(240, 340, .28, 'sawtooth', .12); }, brinde: () => { nota(2400, 2300, .5, 'sine', .14); nota(3150, 3050, .4, 'sine', .1, .03); },
};
const TOM = { caramelo: [1.15, 1.15], capivara: [.6, .85], tucano: [1.7, 1.25], jacare: [.3, 1], onca: [.8, 1.1], boto: [1.3, .95] };
export function gritar(texto, bicho, alto = 1) {
  if (mudo || !ctx) return;
  try { const v = speechSynthesis.getVoices().filter(v => /^pt/i.test(v.lang)), voz = v.find(x => /br/i.test(x.lang)) || v[0]; if (!voz) return; const u = new SpeechSynthesisUtterance(texto); u.voice = voz; u.lang = voz.lang; [u.pitch, u.rate] = TOM[bicho] || [1, 1]; u.volume = .55 * alto; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch {}
}
try { speechSynthesis.getVoices(); } catch {}
