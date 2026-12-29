// O time da galera. A cada jogo novo são sorteados a posição, a camisa (conforme a posição) e os selos.
const NOMES = ['Mosex', 'Babu', 'Monkey', 'Marcola', 'Trunten', 'Gamarano', 'Primeirão', 'Batis', 'Chino', 'Dinho', 'Kiko', 'Bones', 'João', 'Th', 'Lipin', 'Stold', 'Volghan', 'Sellost'];
// 2 goleiros, 6 defensores, 6 meias e 4 atacantes: fecha qualquer uma das oito formações.
const CAMISAS = { G: [1, 12], D: [2, 3, 4, 6, 13, 14], M: [5, 8, 10, 15, 16, 17], A: [9, 7, 11, 18] };
// Todos novos e parecidos no começo. Não contam como jogadores da base.
const IDADE = [18, 22];
const SELOS = { acima: 5, promessa: 4 };

// Todos com a mesma força (a média da Divisão 1). Quem chama completa o contrato e os ids.
export function criarHangover(sorte, forca) {
  const vagas = Object.entries(CAMISAS).flatMap(([pos, l]) => l.map(numero => ({ pos, numero })));
  const selos = sorte.embaralhar(NOMES.map((_, i) => (i < SELOS.acima ? 'acima' : i < SELOS.acima + SELOS.promessa ? 'promessa' : null)));
  return sorte.embaralhar(NOMES).map((nome, i) => {
    const selo = selos[i], promessa = selo === 'promessa';
    return {
      id: 'hangover-' + nome, nome, nac: 'br', ...vagas[i], selo, forca: Math.round(forca),
      idade: sorte.inteiro(...IDADE),
      teto: Math.min(98, Math.round(forca + (promessa ? sorte.entre(12, 24) : sorte.entre(3, 10)))),
      falta: Math.round(sorte.entre(35, 90)), penalti: Math.round(sorte.entre(45, 90)),
      lesao: 0, suspenso: 0, amarelos: 0, contrato: sorte.inteiro(1, 4),
    };
  }).sort((a, b) => a.numero - b.numero);
}
