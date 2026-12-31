// Times e jogadores inventados, enquanto os elencos reais não entram.
const PRE = ['Atlético', 'Esporte', 'União', 'Real', 'Sporting', 'Racing', 'Nacional', 'Independente', 'Ferroviário', 'Operário', 'Guarani', 'Botafogo', 'Estrela', 'Juventude', 'Comercial', 'Olímpico'];
const LUGAR = ['Vila Torta', 'Pedra Mole', 'Ribeirão Seco', 'Monte Baixo', 'Porto Velhaco', 'Serra Rasa', 'Lagoa Funda', 'Campo Largado', 'Ponte Nova Mente', 'Santa Preguiça', 'São Nunca', 'Barra Pesada', 'Morro do Sono', 'Vale Quanto', 'Boa Mira', 'Rio do Peixe Frito', 'Jacaré Manso', 'Costa Quente', 'Alto da Glória Vã', 'Nova Esperança Velha', 'Coqueiral', 'Praia do Meio', 'Arraial do Gato', 'Capim Dourado', 'Curva do Vento', 'Fazenda Grande', 'Ilha Seca', 'Mata Rala', 'Olho Vivo', 'Pau a Pique', 'Quebra Mar', 'Rancho Fundo'];
const SO = ['Fumaça FC', 'Tijolo AC', 'Bigorna EC', 'Trovão da Vila', 'Relâmpago SC', 'Pangaré FC', 'Canário Azul', 'Leão do Asfalto', 'Galo Cego', 'Tubarão do Cerrado', 'Carcará EC', 'Mandacaru FC', 'Ventania AC', 'Farofa EC', 'Boleiros Unidos', 'Meia Lua FC', 'Bola Murcha EC', 'Várzea Real', 'Chuteira Preta', 'Barranco SC'];
const NOME = ['Adílson', 'Alan', 'Bruno', 'Caio', 'Cléber', 'Dudu', 'Édson', 'Elias', 'Fábio', 'Felipe', 'Gerson', 'Gil', 'Hugo', 'Igor', 'Ivan', 'Jair', 'Jonas', 'Juninho', 'Kauã', 'Léo', 'Lucas', 'Luan', 'Marcos', 'Mateus', 'Nando', 'Nilton', 'Otávio', 'Paulinho', 'Pedro', 'Rafa', 'Renan', 'Robson', 'Ruan', 'Samuel', 'Tales', 'Tiago', 'Vágner', 'Valdir', 'Vítor', 'Wesley', 'Yuri', 'Zeca', 'Diego', 'Martín', 'Pablo', 'Enzo', 'Luca', 'Hans', 'Pierre', 'Oliver'];
const SOBRE = ['Souza', 'Lima', 'Prado', 'Rocha', 'Maia', 'Bastos', 'Pires', 'Moura', 'Farias', 'Leal', 'Dantas', 'Ramos', 'Teles', 'Brito', 'Vidal', 'Cunha', 'Peixoto', 'Barros', 'Amaral', 'Viana', 'Goiano', 'Baiano', 'Capixaba', 'Mineiro', 'Pantera', 'Foguete', 'Canhota', 'Paredão', 'Trator', 'Bala', 'Neto', 'Filho', 'Rossi', 'Keller', 'Moreau', 'Harris', 'Silva', 'Santos', 'Duarte', 'Freitas'];
const CORES = [['#c8102e', '#ffffff'], ['#0b3d91', '#ffffff'], ['#101418', '#ffffff'], ['#00693e', '#ffffff'], ['#f2c230', '#14213d'], ['#7a1f3d', '#f6d9a8'], ['#1f6fb2', '#f7e463'], ['#e8641b', '#10141a'], ['#5b2a86', '#ffffff'], ['#ffffff', '#c8102e'], ['#ffffff', '#0b3d91'], ['#9bd4f5', '#12263a'], ['#101418', '#f2c230'], ['#101418', '#ff7a6b'], ['#f2c230', '#00693e'], ['#00796b', '#ffe9c9'], ['#8a5a2b', '#fff3dc'], ['#d83a7c', '#ffffff'], ['#33415c', '#ffb703'], ['#ffffff', '#00693e']];

export const nomeJogador = S => `${S.um(NOME)} ${S.um(SOBRE)}`;
export const ehInventado = nome => { const i = nome.indexOf(' '); return NOME.includes(nome.slice(0, i)) && SOBRE.includes(nome.slice(i + 1)); };
export const cores = S => S.um(CORES);
export function nomeClube(S, usados) {
  for (let i = 0; i < 400; i++) {
    const n = S.chance(0.2) ? S.um(SO) : `${S.um(PRE)} ${S.um(LUGAR)}`;
    if (!usados.has(n)) { usados.add(n); return n; }
  }
  return `Clube ${usados.size + 1}`;
}

// Cores dos times reais (times.js): a primeira letra é o fundo, a segunda é o texto.
const COR = { r: '#c8102e', b: '#0b4da2', n: '#14213d', w: '#ffffff', k: '#101418', g: '#00693e', y: '#f2c230', o: '#e8641b', p: '#5b2a86', m: '#7a1f3d', s: '#9bd4f5', x: '#8a6a14', t: '#f0a6c4' };
export const coresDe = par => { const [f, t] = par; const escuro = 'bnkgpmr'; if ('syt'.includes(f) && t === 'w') return [COR[f], COR.n]; return [COR[f], escuro.includes(f) && escuro.includes(t) ? { r: '#ff8a7a', b: '#9cc4ff', g: '#8fe0b0', m: '#f0a6b8' }[t] || '#ffffff' : COR[t]]; };

// Empresas inventadas para o patrocínio, das maiores (Divisão 1) às do bairro (Divisão 4). As reais vêm com o Código de jogadores, fora deste repositório.
export const EMPRESAS = [
  ['Banco Ressaca', 'Petrochope', 'TeleSaideira', 'Aéreas Tontura', 'Energia Engov', 'Seguros Amanhã Eu Vejo', 'Cervejaria Última Rodada', 'Motores Pé na Tábua'],
  ['Supermercado Fim de Mês', 'Farmácia Dor de Cabeça', 'Lojas Compro Depois', 'Refrigerante Borbulha', 'Construtora Puxadinho', 'Café Olho Aberto', 'Colchões Cinco Minutinhos', 'Tênis Pé Quente'],
  ['Pizzaria Meia Calabresa', 'Autoescola Baliza', 'Transportadora Chega Já', 'Material de Construção Tijolão', 'Rede de Postos Reserva', 'Sorvetes Brisa', 'Móveis Parafuso Sobrando', 'Academia Segunda Eu Começo'],
  ['Padaria do Seu Zé', 'Bar do Toninho', 'Oficina do Baixinho', 'Açougue Boi Manso', 'Pastelaria Vento Puro', 'Barbearia Só as Pontas', 'Lava-Rápido Brilhou', 'Quitanda da Esquina'],
];

// Garotos da base com nome de craque aposentado, na posição dele: o craque, a nacionalidade e o diminutivo.
export const ASTROS = Object.fromEntries(Object.entries({
  G: 'Taffarel br Taffarelzinho, São Marcos br São Marquinho, Ceni br Ceninho, Yashin ru Yashinho, Buffon it Buffonzinho, Kahn de Kahnzinho, Casillas es Casillinho, Schmeichel dk Schmeichelzinho, Chilavert py Chilavertinho, Higuita co Higuitinha, Van der Sar nl Van der Sarzinho, Cech cz Cechinho, Lehmann de Lehmannzinho',
  D: 'Cafu br Cafuzinho, Roberto Carlos br Roberto Carlinhos, Aldair br Aldairzinho, Lúcio br Lucinho, Carlos Alberto br Carlos Albertinho, Baresi it Baresinho, Maldini it Maldininho, Cannavaro it Cannavarinho, Nesta it Nestinha, Beckenbauer de Beckenbauerzinho, Puyol es Puyolzinho, Desailly fr Desaillyzinho, Gamarra py Gamarrinha, Figueroa cl Figueroazinho, Zanetti ar Zanettinho, Stam nl Stamzinho, Vidic rs Vidiczinho, Materazzi it Materazzinho',
  M: 'Zidane fr Zidaninho, Maradona ar Maradoninha, Zico br Ziquinho, Sócrates br Socratinho, Rivelino br Rivelininho, Kaká br Kakazinho, Falcão br Falcãozinho, Dunga br Dunguinha, Platini fr Platininho, Pirlo it Pirlinho, Xavi es Xavizinho, Iniesta es Iniestinha, Matthäus de Matthäuzinho, Riquelme ar Riquelminho, Gerrard gb-eng Gerrardinho, Lampard gb-eng Lampardinho, Beckham gb-eng Beckhamzinho, Figo pt Figuinho, Deco pt Dequinho, Cruyff nl Cruyffinho, Seedorf nl Seedorfinho, Valderrama co Valderraminha, Schweinsteiger de Schweinsteigerzinho, Vieira fr Vieirazinho, Hagi ro Hagizinho, Nedved cz Nedvedinho, Gattuso it Gattusinho, Ballack de Ballackinho',
  A: 'Pelé br Pelezinho, Garrincha br Garrinchinha, Romário br Romarinho, Fenômeno br Fenomeninho, Bebeto br Bebetinho, Imperador br Imperadorzinho, Edmundo br Edmundinho, Henry fr Henryzinho, Batistuta ar Batistutinha, Van Basten nl Van Bastinho, Eusébio pt Eusebinho, Puskas hu Puskinho, Klose de Klosinho, Raúl es Raulzinho, Baggio it Baggiozinho, Totti it Tottizinho, Shevchenko ua Shevchenkinho, Drogba ci Drogbinha, Etoo cm Etoozinho, Weah lr Weahzinho, Rooney gb-eng Rooneyzinho, Forlán uy Forlanzinho, Ibrahimovic se Ibrahimoviczinho, Bergkamp nl Bergkampinho, Cantona fr Cantoninha, Stoichkov bg Stoichkovinho, Shearer gb-eng Shearerzinho, Van Nistelrooy nl Van Nistelrooyzinho',
}).map(([pos, l]) => [pos, l.split(', ').map(x => { const [, craque, nac, inho] = x.match(/^(.+?) ([a-z]{2}(?:-[a-z]+)?) (.+)$/); return { craque, nac, inho }; })]));
// Os três formatos, decididos com o Filipe: Zidaninho; o craque como sobrenome de um nome brasileiro (Wesley Zidane), e aí ele é brasileiro; e Zidane Júnior ou Neto.
const NOME_BR = ['Wesley', 'Maicon', 'Cleiton', 'Uéslei', 'Jefferson', 'Washington', 'Wellington', 'Valdisnei', 'Claudinei', 'Genivaldo', 'Ednaldo', 'Creiton', 'Deivid', 'Maiquel', 'Francisco', 'Adenílson', 'Josivaldo', 'Gleidson', 'Uóxinton', 'Raimundo', 'Severino', 'Kléberson', 'Jackson', 'Richarlyson', 'Tarcísio', 'Vanderlei', 'Robervaldo', 'Juscelino', 'Everaldo', 'Marivaldo', 'Jeferson', 'Wallace'];
export function nomeDeCraque(S, { craque, nac, inho }) {
  const tipo = S.n();
  return tipo < 0.4 ? { nome: inho, nac } : tipo < 0.8 ? { nome: `${S.um(NOME_BR)} ${craque}`, nac: 'br' } : { nome: `${craque} ${S.um(['Júnior', 'Neto'])}`, nac };
}
// O que vai na camisa: o craque inteiro (Van Basten, e não só Basten), sem o Júnior.
export const camisaDeCraque = (nome, craque) => (craque && (nome.endsWith(` ${craque}`) || nome.startsWith(`${craque} `)) ? craque : null);
