// Todos os números de equilíbrio do jogo ficam aqui. Mudou algum? Rode robos/equilibrio.js.
export const FORMACOES = ['3-4-3', '3-5-2', '4-2-4', '4-3-3', '4-4-2', '4-5-1', '5-3-2', '5-4-1'];
export const MINIMO = { G: 1, D: 3, M: 2, A: 2 };
export const MINIMO_ROBO = { ...MINIMO, G: 2 }; // os robôs seguem com um goleiro reserva
export const ELENCO = { min: 12, max: 20, inicio: 16 };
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
  selo: { craque: 1.04, xerife: 1.04, paredao: 1.04, acima: 1.02 },
  mundo: 1.06,             // o atual melhor do mundo, no lugar do bônus de craque
  golCraque: 1.15,
  // Somado aos 4% de força, dá o mesmo peso do craque: com o xerife o rival cria uns 5% a menos, e com o paredão uns 6% a menos das chances viram gol.
  xerife: 0.96, paredao: 0.96, penaltiParedao: 0.92,
  minutoCapitao: 75,
  capitao: { menor: 0.005, maior: 0.03, jogos: 60 }, // o bônus cresce com os jogos do capitão pelo clube, liga e copa, até chegar ao maior
  // peso de ter mais ou menos gente em cada setor
  ataque: [0.3, 0.9, 1, 1.095, 1.19, 1.27, 1.3, 1.32],
  meio: [0.3, 0.55, 0.79, 0.91, 1, 1.09, 1.12, 1.15],
  defesa: [0.3, 0.55, 0.75, 0.905, 1, 1.085, 1.13, 1.16],
};

// Assistência: em parte dos gols de jogada alguém deu o passe. Não muda a chance de gol.
// media: quanto gols e assistências somam por jogo na nota de cada um. É descontado, para ninguém sair na frente só pela posição.
export const PASSE = { chance: 0.78, peso: { G: 0.02, D: 0.5, M: 1, A: 1 }, nota: 0.35, gol: 0.75, media: { D: 0.02, M: 0.08, A: 0.27 } };

export const AZAR = {
  amarelo: 1.9, vermelho: 0.045, // por time e por jogo
  segundoAmarelo: 0.5,            // quem já tem amarelo se segura: metade das segundas faltas para cartão passa sem punição
  amarelosSuspende: 3,
  lesao: 0.18,                    // por time e por jogo
  riscoSacrificio: 5,             // vezes mais risco para quem joga machucado
};

// Departamento médico: quanto cada nível tira da chance de lesão e do tempo fora.
export const MEDICO = { lesao: 0.1, tempo: 0.1 };
// Academia da base: chance de cada garoto ganhar mais um ponto a cada revisão, por nível, e quanto a mais ele pode crescer no ano. O teto dele não muda.
// Centro de treinamento, por nível: chance de o veterano perder 1 ponto a menos na virada, e de escapar da queda durante a temporada.
export const TREINO = { chance: 0.12 };
export const ACADEMIA = { chance: 0.1, limite: 0.4 };

export const EVOLUCAO = {
  rodadas: 4, bom: 6.2, ruim: 5.35, limite: 6, minutos: 15,
  banco: 1, bancoGoleiro: 0.5, partidasParaCrescer: 1 / 3,
  // Durante a temporada: daqui em diante não sobe mais; depois cai 1 de vez em quando; e no fim cai 1 sempre.
  naoSobe: 32, cai: 35, chanceCai: 0.4, sempreCai: 38,
  // Na virada: a partir de cada idade, de quanto a quanto ele cai.
  virada: [[35, 3, 6], [33, 1, 2]],
};

// Voltas do campeonato: 1 (19 rodadas) ou 2 (38, ida e volta). Muda com a carreira aberta, como o TETO; veja calendario() no fim do arquivo.
export let VOLTAS = 1, RODADAS = 19, MEIO = 10; // MEIO: o leilão do meio vem depois desta rodada
// Teto de salários por rodada, por divisão. Com times reais, cada carreira tem o seu (carreira.js).
export const TETO_PADRAO = { 1: 4e6, 2: 2e6, 3: 1e6, 4: 5e5 };
export const TETO = { ...TETO_PADRAO };
// TETO mede o porte da divisão e limita os robôs. Quem joga pode ir além; aí é o caixa que segura.
export const FOLGA = 1.5;
// O teto é sempre o da divisão em que o clube está, também para quem acabou de subir.
export const limiteFolha = c => TETO[c.div] * FOLGA;
// Quem tem dinheiro sobrando pode passar do teto, até esta parte dele, com multa por rodada de tantas vezes o que passou.
// Para contratar assim, precisa sobrar em caixa a multa de todas as rodadas que faltam na temporada, e no mínimo a de reserva rodadas.
export const MULTA = { ate: 0.15, vezes: 3, reserva: 5 };
export const folhaMaxima = c => limiteFolha(c) * (1 + MULTA.ate);
export const multaDe = (c, folha) => Math.round(Math.max(0, Math.min(folha, folhaMaxima(c)) - limiteFolha(c)) * MULTA.vezes / 1000) * 1000;
// Ingresso, obra e prêmio de copa acompanham o teto da carreira.
export const escala = d => TETO[d] * VOLTAS / TETO_PADRAO[d];
export const SALARIO_SELO = { craque: 1.3, xerife: 1.3, paredao: 1.3, acima: 1.12, promessa: 1.1, base: 0.5 };
export const salario = j => Math.round(250e3 / VOLTAS * 2 ** ((j.forca - 70) / 10) * (SALARIO_SELO[j.selo] || 1));
// O que ele pede hoje é salario(j). O que a pessoa paga fica combinado (j.sal) até a virada ou a renovação, com a força subindo ou caindo.
// Só os times de pessoas guardam o combinado: os robôs não pagam salário, só respeitam o teto.
// aumento: quem ia parar de jogar e foi convencido a ficar ganha mais por uma temporada.
// salAntes: o que ele ganhava quando a temporada virou, ou quando chegou. Para quem já está no clube, o salário sobe no máximo SOBE_SALARIO por temporada,
// somando virada e renovações; o que faltar fica para os anos seguintes. Descer não tem limite.
export const SOBE_SALARIO = 1.3;
const semAumento = j => (j.sal === undefined ? undefined : j.sal / (j.aumento || 1));
const ate = (j, ref) => (ref === undefined ? salario(j) : Math.min(salario(j), Math.round(ref * SOBE_SALARIO)));
const vezes = (v, x) => (x ? Math.round(v * x / 1000) * 1000 : v);
export const pede = j => vezes(ate(j, j.salAntes ?? semAumento(j)), j.aumento);
export const recebe = j => j.sal ?? pede(j);
export const combinar = j => { j.salAntes ??= semAumento(j) ?? salario(j); j.sal = pede(j); };
// Na virada, a conta dos 30% recomeça do que ele ganhava. Quem troca de clube começa pelo salário cheio.
export const virarSalario = j => { if (j.sal !== undefined) j.salAntes = semAumento(j); delete j.sal; };
export const esquecerSalario = j => { delete j.sal; delete j.salAntes; };
export const proximoSalario = j => vezes(ate(j, semAumento(j)), j.fica && PARADA.aumento); // o da próxima temporada, se a força não mudar até lá
// Aposentadoria: depois desta rodada, cada veterano diz se vai parar na virada. A idade é a que ele terá lá.
export const PARADA = { rodada: 15, idade: 33, chances: [0.1, 0.2, 0.3, 0.45, 0.6, 0.75, 0.9], chance: idade => (idade < 33 ? 0 : PARADA.chances[idade - 33] ?? 1), aumento: 1.5, venda: 0.5, naoFica: 40 };

// Dinheiro. Tudo acompanha o teto da divisão, para subir valer a pena.
export const DINHEIRO = {
  // Quanto a idade pesa no valor do jogador: até cada idade, o peso.
  // Depois dos 28 desce um degrau por ano, para não haver idade em que o jogador fica barato antes de piorar.
  idade: [[22, 1.5], [28, 1.2], [29, 1.15], [30, 1.1], [31, 1.05], [32, 1], [33, 0.9], [34, 0.8], [35, 0.7], [36, 0.6], [99, 0.5]],
  // Cota de TV por rodada, em tetos, igual para todos da divisão. Quem vai bem ganha mais só pelo público.
  // Alvo do Filipe, com a folha em 1,33 teto: a cada 2 jogos (casa e fora) sobra uns 0,07 teto do 7º ao 9º e mais para quem está em cima.
  tv: { 1: 0.625, 2: 0.695, 3: 0.715, 4: 0.7 },
  ingresso: { 1: 120, 2: 90, 3: 70, 4: 55 },
  // Público em casa, decidido com o Filipe: a torcida fixa da divisão vai sempre, e a posição enche uma parte dos lugares que sobram (em linha reta do líder ao lanterna).
  // Nas primeiras rodadas vale o meio da tabela. A fixa é a menor com que jogo em casa não dá prejuízo ao lanterna, nem com a folha no teto.
  torcida: { fixa: { 1: 28000, 2: 16500, 3: 10500, 4: 6800 }, lider: 0.85, lanterna: 0.1, desde: 3 },
  publico: { 1: Infinity, 2: 35000, 3: 20000, 4: 12000 }, // o máximo de gente que a divisão leva a um jogo, por maior que seja o estádio (na 1, o que couber nele)
  visitante: 0.22, visitanteCopa: 0.3,         // parte da bilheteria que o visitante também recebe, sem tirar do mandante: no campeonato e na copa
  lugares: { 1: 40000, 2: 24000, 3: 15000, 4: 10000 },
  // Patrocínio: três empresas por temporada, só com valor fixo por rodada, em tetos: o das rodadas 1 a 9 e o das 10 a 19. Quem não escolhe fica com a igual.
  // No ano: igual 1,9 teto; a que paga mais no começo, 10% a menos; a que paga mais no fim, 10% a mais.
  patrocinio: { igual: [0.1, 0.1], comeco: [0.14, 0.045], fim: [0.045, 0.1685] }, patrocinioMuda: 9,
  patrocinioCresce: { ano: 0.05, max: 0.25 },  // a mais por temporada terminada seguida no mesmo clube. Trocou de clube, recomeça
  caixa: 2.5,                                  // caixa inicial, em tetos
  limite: 4, juros: 0.02, vermelho: 8,         // empréstimo e demissão
  // Obras pequenas: a 1ª fica entre 200 e 300 mil na Divisão 4 e cada uma custa 40% da 1ª a mais que a anterior. O teto da carreira pesa pouco (peso).
  obra: { lugares: 1000, primeira: { 1: 430e3, 2: 330e3, 3: 260e3, 4: 200e3 }, peso: 0.4, sobe: 0.4, espera: 2, max: 80000 },
  // Departamento médico e academia da base: mesmos preços e prazo do estádio, 5 níveis. O nível fica no clube. Os robôs ficam no nível zero.
  niveis: 5,
  // Melhorias de clube rico: preço de cada nível, igual em todas as divisões. Nenhuma devolve dinheiro.
  rico: { treino: [4e6, 8e6, 12e6, 16e6, 20e6], museu: [5e6, 10e6, 15e6, 20e6, 30e6] },
  // Prêmios de fim de ano, em tetos. O acesso paga pouco e a colocação nas Divisões 2 e 3 paga bem: o dinheiro para brigar por mais uma subida vem de ficar e terminar bem, não de ter acabado de subir. Quem sobe recebe tudo igual, do 1º ao 4º; o campeão só soma o título.
  colocacao: { 1: 3.5, 2: 5, 3: 4.5, 4: 2 }, acesso: 1, titulo: 1,
  artilheiro: 1,                               // artilheiro da divisão, em tetos
  artilheiroCopa: 0.4,                         // artilheiro da copa, em parte do prêmio do título
  copa: [{ fase: 0.6e6, titulo: 8e6 }, { fase: 0.12e6, titulo: 1.2e6 }],
  valor: 12, compra: 1.25, fimContrato: 0.7, venda: 0.5, livre: 0.4, renovar: 0.04, ultimoAno: 0.5, // no último ano de contrato, o time recebe só metade: na venda e no leilão
  olheiro: 0.03,
  // Acontecimentos depois do jogo, por rodada. dinheiro: a parte deles que é de pagar ou receber. Do 1º ao 5º, cimaPaga é a chance de pagar; do 16º ao 20º, baixoRecebe é a de receber; no meio e nas primeiras rodadas, metade. descanso: rodadas sem nada depois de qualquer um deles, mesmo na virada. contas: máximo de contas sem recusa por temporada, com entreContas rodadas entre uma e outra.
  acaso: { chance: 0.12, dinheiro: 0.7, valor: [0.15, 0.4], cima: 5, baixo: 5, cimaPaga: 0.6, baixoRecebe: 0.75, desde: 3, descanso: 3, contas: 2, entreContas: 4 },
  // Leilão: o lance inicial, quantos robôs disputam um lote, até onde cada um vai (partes do valor) e de quanto em quanto sobe.
  lanceInicial: 0.6, disputa: { robos: 3, vai: [0.6, 1], sobe: 0.12 },
  tetoReal: 1.2,                               // com times reais: teto = folha do time do meio da divisão vezes isto
};
// Moral do técnico, de 0 a 100: só mostra a situação, não muda nada no jogo. Cada posição acima ou abaixo da esperada, os 4 primeiros, os últimos 5 jogos e cada rodada no vermelho.
// jogos: a partir de quantos a tabela vale inteira. A zona de demissão só pinta de vermelho depois de zona jogos.
export const MORAL = { meio: 50, posicao: 5, topo: 15, recente: 3, vermelho: 8, jogos: 6, zona: 4, bem: 62, mal: 35 };
// Procurar novos ares: até quantos pontos de força média de diferença, quantas posições de diferença na mesma divisão, e de onde vêm os outros (os primeiros da de baixo, os últimos da de cima).
// casa: temporadas seguidas terminadas no clube para vir oferta da divisão de cima, e só a partir da rodada desde. Sem isso, trocar todo ano era o atalho mais rápido até a Divisão 1.
export const ARES = { forca: 2, perto: 4, topo: 6, fundo: 4, casa: 3, desde: 8 };
// melhor: o convite só vem de time com pelo menos tantos pontos de força média a mais que o da pessoa.
export const CARREIRA = { melhor: 3, desde: 8, demite: 12, pessimo: 17, otimo: 4, distancia: 6, chanceConvite: 0.6 };

// Os robôs não gastam o teto inteiro. É a folga que recompensa quem cuida bem do elenco.
export const ROBO_FOLHA = 0.95;
// Nas de baixo eles gastam mais, principalmente na 3 e na 2, para o degrau de quem sobe ser de verdade: o normal é ficar pelo menos uma temporada em cada divisão.
export const ROBO_DIV = { 1: 1, 2: 1.25, 3: 1.8, 4: 1.15 };
// Tamanho do clube: o maior da divisão gasta mais que o menor. Muda aos poucos com a colocação, para existir time grande sem ele ser eterno.
export const PORTE = { maior: 1.8, menor: 0.7, teto: 2.1, muda: 0.25, subiu: 13, caiu: 10, distancia: { 1: 1, 2: 1, 3: 1, 4: 1 } };
// Quem para de jogar dá lugar a um novato: parte vem da base, o resto chega pronto para jogar, com 20 a 24 anos.
export const NOVATOS = { base: 0.3, ajuste: 3 };
// Brasileiros, River Plate e Boca Juniors: pontos a mais em cada jogador e chance no sorteio de times (os outros têm 1): 1ª divisão, 2ª divisão e os dois argentinos.
// Proposta por um jogador da pessoa, decidido com o Filipe: sempre mais do que a venda na hora paga, mesmo que seja menos do que ele custou.
// chance por rodada, de qual a qual rodada, quantas por temporada, entre quantos dos que mais se destacam e até que idade.
// paga: quantas vezes o preço da venda. Perto do fim da faixa, passa do preço de mercado (2,5 vezes a venda).
// pede: quem pede mais uma vez, quanto a mais e a chance de o clube topar. Se topa, a venda sai na hora; se não, a proposta acaba. Decidido com o Filipe; a chance é escolha do Claude.
export const OFERTA = { chance: 0.18, desde: 3, ate: 17, porAno: 2, melhores: 5, idade: 33, paga: [1.2, 2.8], nota: 4, gol: 0.4, passe: 0.3, limpo: 0.5, pede: { mais: 0.1, chance: 0.5 } }; // nota a limpo: o quanto a nota, os gols, as assistências e os jogos sem sofrer gol pesam no destaque, além da força
// Série D: abaixo desta força (já com o reforço do Brasil) o clube nem entraria no sorteio. Quanto mais acima, mais chance.
export const SERIE_D = 24;
export const REFORCO = { forca: 6, chance: { 1: 3, 2: 2, dupla: 6 } };
// Jogadores fora das divisões (só com os elencos reais). Preço cheio, com as mesmas regras de compra. Na virada, cada robô traz no máximo um, com esta chance e se for bem melhor.
// Os maiores robôs de cada divisão do meio se reforçam na virada, com até folha tetos de salários. São eles que seguram quem acabou de subir:
// o topo fica mais longe, e o resto da divisão continua do mesmo tamanho.
export const GRANDES = { 2: { times: 8, reforcos: 8 }, 3: { times: 8, reforcos: 8 }, melhor: 3, perde: 2, folha: 2.4 };
export const LONGE = { robo: 0.5, melhor: 3, joga: 0.5 };
// O selo mais alto de cada posição. De cada tipo, só 1 vale por time.
export const coroaDe = pos => (pos === 'G' ? 'paredao' : pos === 'D' ? 'xerife' : 'craque');
export const COROAS = ['craque', 'xerife', 'paredao'], ehCoroa = s => COROAS.includes(s);
// Selos do início: os melhores de cada país escolhido, no máximo 1 de cada coroa por time, até somar uns `total` na carreira. Acima da média são os seguintes: `acima` para cada craque.
// No fim de cada ano, em cada divisão, o artilheiro e os de melhor nota de cada posição ganham o selo. Dois anos seguidos abaixo do esperado e ele se perde.
// Esperado é a nota de quem joga na mesma posição e divisão com força parecida. Só conta quem fez `jogos` partidas.
// Melhor do mundo, no fim de cada ano: cada ponto de nota média acima de 5 vale `nota`, cada gol vale `gol`, e há pontos por título.
// Tudo é multiplicado pelo peso da divisão ou da copa. premio: em tetos da divisão, para o clube (o dobro do artilheiro).
// Medido em 128 temporadas: 97% saem da Divisão 1, e 1 em cada 5 não é atacante.
export const MUNDO = { peso: { 1: 1, 2: 0.8, 3: 0.35, 4: 0.2, c0: 0.9, c1: 0.3 }, nota: 10, gol: 0.25, liga: 3, copa: 2, jogos: 10, premio: 2, selecao: { G: 1, D: 4, M: 3, A: 3 }, naSelecao: { titulo: 1 / 3, porClube: 3 } };
export const SELOS = { total: { craque: 40, xerife: 20, paredao: 20 }, acima: 2, ganha: { craque: 3, xerife: 2, paredao: 2, acima: 5 }, jogos: 10, exige: { craque: 0.05, xerife: 0.05, paredao: 0.05, acima: 0 }, anos: 2 };

// Jogador da base: cresce até no banco, e mais rápido se jogar. Depois dos 21 vira jogador comum ou promessa.
// Cada garoto da base comprado que o time já tem encarece o próximo. Os que já eram do clube não contam.
// O salário é baixo. O preço soma um potencial médio pela idade, igual para todos os tipos, para não entregar quem é o diamante.
export const BASE = { comeca: 16, idade: 19, ate: 21, porTime: 5, encarece: 0.25, banco: 0.7, jogando: [1, 2], venda: 0.8, fim: 0.7, livre: 0.4, piso: 10, preco: { 19: 8, 20: 5, 21: 3 } };
// Os três tipos, em pontos abaixo da média do clube que o formou e no teto em relação a essa média. Só o olheiro revela.
export const TIPOS_BASE = {
  pronto: { nome: 'Pronto', chance: 0.35, abaixo: 15, teto: 0 },
  equilibrado: { nome: 'Equilibrado', chance: 0.5, abaixo: 20, teto: 8 },
  diamante: { nome: 'Diamante bruto', chance: 0.15, abaixo: 25, teto: 20 },
};
export const HALL = { nomes: 10, exige: { temporadas: 3, jogos: 45, nota: { G: 6, D: 6, M: 6.2, A: 6.2 }, titulos: 2, A: 0.7, M: 0.3, G: 0.25, D: 0.25 }, guarda: 300, jogo: { G: 0.6, D: 0.5, M: 0.6, A: 0.5 }, gol: { G: 3, D: 2, M: 1.2, A: 0.8 }, limpo: 0.7, nota: 0.9, piso: -0.4, titulo: 8, premio: 10, titular: 5 };

// Garotos com nome de craque (Zidaninho), decidido com o Filipe: quantos nascem por virada na liga toda, e o peso de cada tipo na escolha.
// O nome cai em garotos que nasceriam de qualquer jeito. Com estes pesos, uns 40% são diamante (15% nos outros). forca: a mais que os outros, já ao nascer e no limite dele. O preço cobra pela força e, em pontos (preco), pela chance maior.
export const ASTRO = { nascem: [2, 3], peso: { pronto: 0.35, equilibrado: 0.8, diamante: 3.2 }, forca: 4, preco: 4 };

/* ---------- 38 rodadas ---------- */
// Com o dobro de rodadas, o ano tem de valer o mesmo: o que é por rodada cai pela metade (salário, teto, TV, patrocínio, ingresso, juros),
// e o que é contado em tetos, em rodadas ou em jogos dobra. Assim preços, prêmios e obras ficam iguais aos de 19 rodadas.
// Estas listas dizem o que dobra e o que cai pela metade. O resto não muda.
const DOBRA = [
  [PARADA, 'rodada'], [MULTA, 'reserva'], [CARREIRA, 'desde', 'demite'], [ARES, 'desde'], [MORAL, 'jogos', 'zona'],
  [DINHEIRO, 'patrocinioMuda', 'caixa', 'limite', 'vermelho', 'colocacao', 'acesso', 'titulo', 'artilheiro', 'valor', 'olheiro'], [DINHEIRO.obra, 'espera'], [DINHEIRO.acaso, 'descanso', 'entreContas'],
  [OFERTA, 'desde', 'ate'], [MUNDO, 'jogos', 'premio'], [SELOS, 'jogos'], [PARTIDA.capitao, 'jogos'], [HALL.exige, 'jogos'], [HALL, 'titular'],
];
const METADE = [[DINHEIRO, 'juros'], [DINHEIRO.acaso, 'chance'], [MORAL, 'vermelho'], [OFERTA, 'chance', 'gol', 'passe', 'limpo'], [MUNDO, 'gol'], [HALL, 'jogo', 'gol', 'limpo', 'nota', 'piso']];
const vezesTudo = (v, x) => (typeof v === 'number' ? v * x : Object.fromEntries(Object.entries(v).map(([k, y]) => [k, vezesTudo(y, x)])));
const UMA_VOLTA = [[DOBRA, v => v], [METADE, v => 1 / v]].flatMap(([l, f]) => l.flatMap(([o, ...ks]) => ks.map(k => [o, k, o[k], f])));
export function calendario(voltas = 1) {
  if (voltas === VOLTAS) return;
  VOLTAS = voltas; RODADAS = 19 * voltas; MEIO = voltas > 1 ? 19 : 10;
  for (const [o, k, v, f] of UMA_VOLTA) o[k] = voltas > 1 ? vezesTudo(v, f(voltas)) : v;
}
