// Os poderes das caixas. Quem está atrás recebe os mais fortes.
import { lugar } from './pistas.js';

export const PODERES = {
  garrafada: { nome: 'Garrafada', faz: 'São três. Mira sozinha em quem está perto; com S, vai para trás' },
  teleguiada: { nome: 'Garrafa teleguiada', faz: 'Persegue o carro da frente até acertar' },
  poca: { nome: 'Poça de cerveja', faz: 'Quem passa roda. Também para a teleguiada' },
  tontura: { nome: 'Tontura', faz: 'Inverte o volante de quem está na frente' },
  borra: { nome: 'Vista embaçada', faz: 'Embaça a tela de todos na frente' },
  saideira: { nome: 'Saideira', faz: 'Vai direto no primeiro colocado' },
  energetico: { nome: 'Energético', faz: 'Um turbo forte' },
  cafe: { nome: 'Café amargo', faz: 'Cura e protege do próximo ataque' },
  taxi: { nome: 'Táxi', faz: 'Dirige por você, voando baixo' },
};

// atras: 0 para o líder, 1 para o último. A maioria das caixas traz algo para atrapalhar os outros.
// O líder não tem em quem mirar: recebe poça, café ou energético. tem: os poderes já guardados, que não repetem; ultimo: o que saiu na caixa anterior
export function sortearPoder(atras, sozinho, tem = [], ultimo = '') {
  const x = sozinho || atras === 0 ? 0 : 1, chances = {
    garrafada: x * .8, teleguiada: x * (1.4 + atras), poca: 2.6 - 1.8 * atras,
    tontura: x * (.9 + .6 * atras), borra: x * (.3 + 1.2 * atras), saideira: x && atras >= .6 ? .5 : 0,
    energetico: .8 + 1.4 * atras, cafe: 1.4 - .8 * atras, taxi: x && atras >= .75 ? 1 : 0,
  };
  for (const k in chances) if (tem.includes(k)) chances[k] = 0; else if (k === ultimo) chances[k] *= .35;
  let r = Math.random() * Object.values(chances).reduce((a, b) => a + b, 0);
  for (const k in chances) if ((r -= chances[k]) < 0) return k;
  return 'energetico';
}

export const DURA = { turbo: 1.6, roda: .95, tontura: 3.5, borra: 4.5, escudo: 8, taxi: 3.2, imune: 2.4 }, POCA_MS = 22000, POCA_R = 58, TIROS = 3;

// Garrafas no ar. Todos calculam o mesmo caminho a partir da hora do disparo.
//   reta: { x, y, a }  ·  teleguiada e saideira: { p, lado, alvo }, andando pelo traçado
export const VOO = { garrafada: { v: 980, ms: 1700 }, teleguiada: { v: 1050 / 24, ms: 5000 }, saideira: { v: 2300 / 24, ms: 13000 } };
export const garrafaEm = (g, t) => g.p + VOO[g.tipo].v * (t - g.em) / 1000;
export function lugarGarrafa(g, t, pista) {
  if (g.tipo === 'garrafada') { const d = VOO.garrafada.v * Math.max(0, t - g.em) / 1000; return { x: g.x + Math.cos(g.a) * d, y: g.y + Math.sin(g.a) * d, a: g.a }; }
  return lugar(pista, garrafaEm(g, t), g.lado * (1 - Math.min(1, (t - g.em) / 500)));
}
