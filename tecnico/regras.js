// Todos os números de equilíbrio do jogo ficam aqui. Mudou algum? Rode robos/equilibrio.js.
export const FORMACOES = ['3-4-3', '3-5-2', '4-2-4', '4-3-3', '4-4-2', '4-5-1', '5-3-2', '5-4-1'];
export const MINIMO = { G: 2, D: 3, M: 2, A: 2 };
export const ELENCO = { min: 12, max: 18, inicio: 16 };
export const TROCAS = { total: 5, paradas: 3 };

export const PARTIDA = {
  chances: 4.05,           // chances claras por time em 90 minutos, entre iguais
  mando: 1.1,              // quem joga em casa cria mais, e o visitante menos
  pesoMeio: 0.45,          // domínio do meio-campo
  pesoAtaque: 0.95,        // ataque contra a defesa
  pesoGoleiro: 0.5,        // finalizador contra o goleiro
  gol: 0.29,               // chance clara que vira gol
  penalti: 0.045, falta: 0.09, // parte das chances que nasce de bola parada
  golPenalti: 0.76, golFalta: 0.16,
  postura: { defensiva: 0.82, normal: 1, ofensiva: 1.2 }, // vale para os dois lados: atacar mais também abre a defesa
  improviso: 0.9,          // fora das oito formações, todos rendem 90%
  menosUm: 0.88,           // cada jogador a menos em campo pesa em todos os outros
  sacrificio: 0.5,         // machucado em campo
  selo: { craque: 1.04, acima: 1.02 },
  golCraque: 1.15,
  minutoCapitao: 75,
  // peso de ter mais ou menos gente em cada setor
  ataque: [0.3, 0.9, 1, 1.095, 1.19, 1.27, 1.3, 1.32],
  meio: [0.3, 0.55, 0.79, 0.91, 1, 1.09, 1.12, 1.15],
  defesa: [0.3, 0.55, 0.75, 0.905, 1, 1.085, 1.13, 1.16],
};

export const AZAR = {
  amarelo: 1.9, vermelho: 0.045, // por time e por jogo
  amarelosSuspende: 3,
  lesao: 0.24,                    // por time e por jogo
  riscoSacrificio: 5,             // vezes mais risco para quem joga machucado
};

export const EVOLUCAO = {
  rodadas: 4, bom: 6.2, ruim: 5.35, limite: 6, minutos: 15,
  banco: 1, bancoGoleiro: 0.5, partidasParaCrescer: 1 / 3,
};

// Teto de salários por rodada, por divisão.
export const TETO = { 1: 4e6, 2: 2e6, 3: 1e6, 4: 5e5 };
export const SALARIO_SELO = { craque: 1.3, acima: 1.12, promessa: 1.1 };
export const salario = j => Math.round(250e3 * 2 ** ((j.forca - 70) / 10) * (SALARIO_SELO[j.selo] || 1));
