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
