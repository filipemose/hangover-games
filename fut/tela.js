// As telas do Fut Hangover. As regras ficam em carreira.js, temporada.js e motor.js.
import * as C from './carreira.js';
import { minuto, trocar, trocarVarias, planejar, cobrar, mudarPostura, formacaoDe, notaDe } from './motor.js';
import { clubeDe, conferirCraques, classificar, criarJogo, divisao, fecharData, folha, media, nivel, notasDoJogo, proximaData, RODADAS } from './temporada.js';
import { abrirElencos, abrirEscudos, descomprimir } from './elencos.js';
import { escudo, temEscudos, faltamEscudos, lerEscudos, guardarEscudos } from './escudos.js';
import { bandeira, pais } from './bandeiras.js';
import { chamar, escutar, esquecer, lembrar, lugares, quadro, limparCodigo, codigoVale } from './online.js';
import { MEIO, VOLTAS, OFERTA, ARES, multaDe, MULTA, TREINO, BASE as DA_BASE, TIPOS_BASE, ELENCO, FORMACOES, limiteFolha, TETO, TROCAS, DINHEIRO, MEDICO, ACADEMIA, salario, recebe, pede, proximoSalario, PARTIDA, PARADA, MUNDO, CARREIRA, EVOLUCAO, SOBE_SALARIO, AZAR } from './regras.js';
import { camisaDeCraque } from './nomes.js';

const NOME = 'Fut Hangover', CHAVE = 'fut-hangover-carreira', BASE = 'fut-hangover-elencos', CODIGO = 'fut-hangover-codigo';
const $ = s => document.querySelector(s), app = $('#app');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const dinheiro = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return s + 'R$ ' + (a >= 1e6 ? (a / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' mi' : a >= 1e3 ? Math.round(a / 1e3).toLocaleString('pt-BR') + ' mil' : Math.round(a)); };
const POSICAO = { G: 'Goleiro', D: 'Defensor', M: 'Meia', A: 'Atacante' }, ORDEM = { G: 0, D: 1, M: 2, A: 3 };
const nPasses = n => `${n} assistência${n === 1 ? '' : 's'}`;
const SELO = { craque: 'Craque', xerife: 'Xerife', paredao: 'Paredão', acima: 'Acima da média', promessa: 'Promessa', base: 'Jogador da base' };
const POSTURA = { defensiva: 'Defensiva', normal: 'Normal', ofensiva: 'Ofensiva' };
const COPA = ['Copa das Divisões 1 e 2', 'Copa das Divisões 3 e 4'];
const luzDe = hex => { const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contraste = (a, b) => { const [x, y] = [luzDe(a), luzDe(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
// Se a segunda cor do clube não der para ler em cima da primeira, a letra fica branca ou preta.
const letra = ([f, t]) => (contraste(f, t) >= 4.5 ? t : contraste(f, '#ffffff') >= contraste(f, '#101418') ? '#ffffff' : '#101418');
const cor = c => `style="--c1:${c.cores[0]};--c2:${letra(c.cores)}"`;
const amigo = c => sala && c.humano && c.id !== m.humano;
const nomeTecnico = c => sala?.S.tecnicos.find(t => t.clube === c.id)?.nome || '';
const faixa = (c, clica) => (clica ? `<button class="time ${amigo(c) ? 'amigo' : ''}" ${cor(c)} data-a="clube" data-v="${c.id}">${escudo(c)}${esc(c.nome)}</button>` : `<span class="time ${amigo(c) ? 'amigo' : ''}" ${amigo(c) ? `title="Técnico: ${esc(nomeTecnico(c))}"` : ''} ${cor(c)}>${escudo(c)}${esc(c.nome)}</span>`);
// A cor do time, escurecida só até a letra branca ficar legível em cima.
const fundos = new Map();
function fundo(hex) {
  if (fundos.has(hex)) return fundos.get(hex);
  const cor = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), luz = l => { const [r, g, b] = l.map(v => ((v /= 255) <= 0.04 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  let l, k = 0.9; do { l = cor.map((v, i) => Math.round(v * k + [16, 20, 26][i] * (1 - k))); k -= 0.05; } while (1.05 / (luz(l) + 0.05) < 5.5 && k > 0.1);
  fundos.set(hex, `rgb(${l})`); return fundos.get(hex);
}
const tinta = c => `style="--f:${c ? fundo(c.cores[0]) : '#3b433a'}"`;
// Um jogo: metade da linha na cor de cada time, com o placar no meio.
const doisLados = (a, b) => `style="--a:${fundo(a.cores[0])};--b:${fundo(b.cores[0])}"`;
const COROA = '<svg viewBox="0 0 20 14" width="15" height="11" aria-hidden="true"><path d="M2 13h16l1.5-10-5 4L10 1 5.5 7l-5-4z"/></svg>';
const ESTRELA = '<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d="M10 1l2.6 5.9 6.4.6-4.8 4.3 1.4 6.3L10 14.8l-5.6 3.3 1.4-6.3L1 7.5l6.4-.6z"/></svg>';
const MURO = '<svg viewBox="0 0 20 14" width="16" height="11" aria-hidden="true"><path d="M1 1h8v3.4H1zM10.5 1H19v3.4h-8.5zM1 5.5h4v3.4H1zM6.5 5.5h7v3.4h-7zM15 5.5h4v3.4h-4zM1 10h8v3.4H1zM10.5 10H19v3.4h-8.5z"/></svg>';
const ICONE = { craque: COROA, xerife: ESTRELA, paredao: MURO };
const craqueAtivo = j => m?.clubes.find(c => c.elenco.includes(j))?.elenco.find(x => x.selo === j.selo && !x.apagado);
const porQue = j => `Desativado enquanto ${esc(craqueAtivo(j)?.nome || `outro ${C.NOME_COROA[j.selo]}`)} for o ${C.NOME_COROA[j.selo]} do time. Volta a valer se um dos dois sair, ou se ele ficar mais forte.`;
const GLOBO = '<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10" cy="10" r="8.2"/><ellipse cx="10" cy="10" rx="3.6" ry="8.2"/><path d="M2 10h16"/></g></svg>';
const selo = j => (j.mundo ? `<span class="selo mundo" title="${EXPLICA.mundo}">${GLOBO}Melhor do mundo</span>` : j.selo ? `<span class="selo ${j.selo}${j.apagado ? ' apagado' : ''}" ${j.apagado ? `title="${porQue(j)}"` : ''}>${ICONE[j.selo] || ''}${SELO[j.selo]}${j.apagado ? ' desativado' : ''}</span>` : '');
const bt = (a, texto, { v = '', classe = '', off, on } = {}) => `<button data-a="${a}" data-v="${esc(v)}" class="${classe}" ${off ? 'disabled' : ''} ${on === undefined ? '' : `aria-pressed="${!!on}"`}>${texto}</button>`;

let sala = null; // a sala com amigos, ou null jogando sozinho
let m = null, aba = 'time', sel = null, plano = null, jogo = null, vivo = null, vendoDiv = 0;
// min e max: salário por rodada, em milhares. de e ate: idade. folha: só quem cabe no espaço de agora do teto.
const LIVRES = { pos: '', tipo: '', selo: '', nac: '', min: '', max: '', de: '', ate: '', precoMin: '', precoMax: '', forcaMin: '', forcaMax: '', folha: false };
let filtro = { ...LIVRES, cabe: true, ordem: 'forca', nome: '' };
const marcados = new Set();

/* ---------- guardar ---------- */
// Três espaços. O primeiro usa a chave de quando só havia um, então a carreira antiga continua lá.
const VAGAS = [CHAVE, CHAVE + '-2', CHAVE + '-3'];
let vaga = 0;
const lerVaga = i => { try { return localStorage.getItem(VAGAS[i]); } catch { return null; } };
const vagaLivre = () => VAGAS.findIndex((_, i) => !lerVaga(i));
function guardar() { if (sala) return; try { localStorage.setItem(VAGAS[vaga], C.salvar(m)); } catch { avisar('Não deu para salvar neste navegador'); } }
function buscar(i) { try { const t = lerVaga(i); return t && C.carregar(t); } catch { return null; } }
let tAviso;
function avisar(t) { const e = $('#aviso'); e.textContent = t; e.className = 'on'; clearTimeout(tAviso); tAviso = setTimeout(() => { e.className = ''; }, 3200); }

/* ---------- janela ---------- */
let voltarFoco;
function abrir(html) { if ($('#modal').hidden) voltarFoco = document.activeElement; $('#modal').innerHTML = `<div class="papel pilha" role="dialog" aria-modal="true">${html}</div>`; $('#modal').hidden = false; $('#modal button')?.focus({ preventScroll: true }); }
function fechar() { pergunta = null; $('#modal').hidden = true; $('#modal').innerHTML = ''; if (voltarFoco?.isConnected) voltarFoco.focus({ preventScroll: true }); }

/* ---------- jogadores ---------- */
const estado = j => [j.lesao ? `machucado, ${j.lesao} jogo${j.lesao > 1 ? 's' : ''}` : '', j.suspenso ? 'suspenso' : '', j.aVenda ? 'vai a leilão' : '', j.fica ? 'fica mais uma temporada' : j.para ? 'pensa em se aposentar' : ''].filter(Boolean).join(', ');
// Dívida e dinheiro negativo sempre em vermelho.
const conta = (v, ruim = v < 0) => (ruim ? `<span class="ruim">${dinheiro(v)}</span>` : dinheiro(v));
// Sem temporada anterior no jogo, um traço. Goleiro não mostra.
const golsDe = j => (j.pos === 'G' ? '' : `Gols: ${j.gols || 0}, assistências: ${C.passesDe(j)}. Ano\u00a0passado:\u00a0${j.antes ?? '–'}${j.deuAntes === undefined ? '' : ` e ${j.deuAntes}`}`);
// Nota de 0 a 10: verde de 7 para cima, vermelha abaixo de 5.
const notaTxt = n => n.toFixed(1).replace('.', ',');
const chip = (n, t = 'Nota média na temporada') => (n == null ? '' : `<span class="nota${n >= 7 ? ' boa' : n < 5 ? ' ma' : ''}" title="${t}">${notaTxt(n)}</span>`);
const linha = (j, { a = 'jogador', v = j.id, extra = '', preco = '', classe = '', gols = false, time, nota = '' } = {}) => `<${a ? 'button' : 'div'} class="linha ${classe} ${time === undefined ? '' : 'pintada'}" ${time === undefined ? '' : tinta(time)} ${a ? `data-a="${a}" data-v="${v}"` : ''}><span class="pos ${j.pos}">${j.pos}</span><span>${bandeira(j.nac)}<b>${esc(j.nome)}</b>${selo(j)}<small>${media(j) === null ? '' : `${chip(media(j))} `}${j.idade} anos${extra ? ', ' + extra : ''}${estado(j) ? `, <span class="ruim">${estado(j)}</span>` : ''}</small>${gols && golsDe(j) ? `<small>${golsDe(j)}</small>` : ''}${nota ? `<small>${nota}</small>` : ''}</span><span class="p">${preco}</span><span class="f">${j.forca}${j.mudou ? `<small class="${j.mudou > 0 ? 'ok' : 'ruim'}">${j.mudou > 0 ? '+' : ''}${j.mudou}</small>` : ''}</span></${a ? 'button' : 'div'}>`;
const avisoC = j => { const a = C.avisoCraque(m, j); return a ? `<p class="ruim">${esc(a)}</p>` : ''; };
const porPos = l => [...l].sort((a, b) => ORDEM[a.pos] - ORDEM[b.pos] || b.forca - a.forca);
// O que vem do toque é texto. Jogador tem número; os do Hangover têm um código em texto.
const idDe = v => (/^\d+$/.test(v) ? +v : v);
const achar = id => { for (const c of m.clubes) { const j = c.elenco.find(j => String(j.id) === id); if (j) return { j, dono: c }; } const j = [...m.leilao, ...(m.pool || []), ...C.deLonge(m)].find(j => String(j.id) === id); return { j, dono: null }; };
const EXPLICA = { mundo: 'Ganhou o prêmio na última temporada. Rende mais que qualquer craque, xerife ou paredão, até o próximo prêmio, e tem também o efeito da posição dele. Se o time tiver outro com o mesmo selo, é o dele que vale.', craque: 'Decide mais jogos e finaliza melhor. Só 1 vale por time: o mais forte. A coroa é do jogador e vai com ele para qualquer time. Ele só perde se passar 2 temporadas seguidas abaixo do esperado.', xerife: 'Com ele em campo, o adversário cria uns 5% menos chances de gol. Só 1 vale por time: o mais forte. O selo é do defensor e vai com ele para qualquer time. Ele só perde se passar 2 temporadas seguidas abaixo do esperado.', paredao: 'Com ele no gol, uns 6% menos chances do adversário viram gol, e ele defende mais pênaltis. Só 1 vale por time: o mais forte. O selo é do goleiro e vai com ele para qualquer time. Ele só perde se passar 2 temporadas seguidas abaixo do esperado.', acima: 'Rende um pouco mais do que a força mostra.', promessa: 'Cresce mais que os outros a cada ano, se jogar.', base: `Cresce até no banco, e mais rápido se jogar, até os ${DA_BASE.ate} anos. O salário é baixo. Depois vira jogador comum. Cada time pode ter ${DA_BASE.porTime}, e cada um que você compra deixa o próximo mais caro.` };
// Quando dá para vender: quem chegou fica pelo menos uma temporada.
const rodadaVenda = v => `rodada ${v.rodada} ${v.ano === m.ano ? 'desta temporada' : v.ano === m.ano + 1 ? 'da próxima temporada' : `da ${v.ano}ª temporada`}`;
const contrato = j => (j.contrato <= 1 ? 'último ano de contrato' : `contrato de ${j.contrato} anos`);

const emJogo = () => (sala ? sala.S?.fase === 'jogo' : !!jogo?.g);
// De quanto para quanto a força foi, desde o primeiro dia no time.
function forcaNoTime(j) {
  const h = C.historia(j), anos = h && m.ano - h.desde; if (!h) return '';
  const quando = h.tarde ? `Força no começo da ${h.desde}ª temporada` : j.chegou === undefined ? 'Força quando você assumiu' : 'Força na chegada';
  return `<dt>${quando}</dt><dd>${h.era}${h.tarde ? '' : anos > 0 ? `, há ${anos} temporada${anos > 1 ? 's' : ''}` : ', nesta temporada'}</dd><dt>Força agora</dt><dd>${j.forca}${evolucao(j.forca - h.era)}</dd>${h.fins.length ? `<dt>Fim de cada temporada</dt><dd>${h.fins.join(', ')}</dd>` : ''}`;
}
const evolucao = d => (d ? ` <span class="${d > 0 ? 'ok' : 'ruim'}">(${d > 0 ? '+' : ''}${d})</span>` : '');
const saldo = v => (v ? `<span class="${v > 0 ? 'ok' : 'ruim'}">${v > 0 ? 'lucro' : 'prejuízo'} de ${dinheiro(Math.abs(v))}</span>` : 'sem lucro nem prejuízo');
// Quem vai passar do teto vê a multa antes de decidir.
const multaHtml = (c, j) => { const v = C.multaCom(c, j); return v ? `<p class="ruim"><b>Com ele, a folha passa do teto: multa de ${dinheiro(v)} por rodada</b>, até a folha voltar a caber.</p>` : ''; };
const ondeLonge = j => `${esc(j.longe.nome)}, ${C.clubeDaReserva(m, j) ? 'reserva' : 'fora das divisões'}`;
function cartao(id) {
  const { j, dono } = achar(id), c = C.eu(m), meu = dono === c, noLeilao = m.pool?.includes(j), fin = c.fin, solta = meu && C.vendaLibera(m, j);
  const olhado = C.relatorio(m, j), vistoTxt = olhado ? `${olhado.de} a ${olhado.ate}` : 'desconhecido';
  const rolando = emJogo(); // com a bola rolando é só para ver: nada de comprar, vender ou renovar
  let acoes = '';
  if (rolando) acoes = ''; else if (meu) {
    const venda = C.motivoVenda(c, j) || C.avisoVenda(m, j), formas = C.semFormacaoSem(c, j), trava = venda && !C.recemChegado(m, j);
    acoes = `<div><h3>Renovar contrato (luvas)</h3><div class="lado">${[1, 2, 3].map(n => bt('renovar', `+${n} ano${n > 1 ? 's' : ''}: ${dinheiro(C.custoRenovar(j, n))}`, { v: `${j.id}|${n}`, off: j.contrato + n > 5 || C.custoRenovar(j, n) > fin.caixa })).join('')}</div><p class="mudo">${mudaSalario(j)}. Com isso, sua folha ${pede(j) === recebe(j) ? 'continua em' : 'vai para'} ${dinheiro(folha(c.elenco) - recebe(j) + pede(j))}, de um teto de ${dinheiro(limiteFolha(c))}.${pede(j) === recebe(j) ? '' : ' Sem renovar agora, o salário só muda na próxima temporada. O aumento é de no máximo 30% por temporada.'}</p><p class="mudo">Quem renova só pode ser vendido depois de uma temporada: se for agora, a partir da ${rodadaVenda(C.vendaSeComprar(m))}.</p></div>
    <div><h3>Negociar</h3><div class="lado">${bt('vender', `Vender já por ${dinheiro(C.preco(j, 'venda'))}`, { v: j.id, classe: 'mal', off: venda })}${trava ? bt('trocarPor', 'Vender e pôr outro no lugar', { v: j.id, classe: 'go' }) : ''}${bt('aVenda', j.aVenda ? 'Tirar do leilão' : 'Pôr no próximo leilão', { v: j.id, off: (venda || C.avisoLeilao(j)) && !j.aVenda })}</div>${C.pensaEmParar(j) ? `<p class="ruim">Ele pensa em se aposentar no fim da temporada, e por isso a venda paga metade. Se nada mudar, ele para na virada.</p>${ofertaFica(j)}` : j.contrato === 1 ? '<p class="mudo">No último ano de contrato, a venda paga metade, e no leilão você recebe metade do lance.</p>' : ''}${venda ? `<p class="mudo">${venda}.</p>` : formas ? '<p class="ruim">Sem ele, seu elenco não fecha nenhuma formação.</p>' : C.viraGoleiroUnico(c, j) ? '<p class="ruim">Sem ele, você fica com um goleiro só. Se o outro se machucar, joga com metade da força.</p>' : ''}</div>`;
  } else if (!noLeilao) {
    const tipo = C.tipoDe(m, j, dono), motivo = C.motivoCompra(m, j, dono);
    acoes = `<div>${bt('comprar', `Contratar por ${dinheiro(C.custo(m, j, tipo))}`, { v: j.id, classe: 'go', off: motivo })}${motivo ? '' : multaHtml(c, j)}${C.pensaEmParar(j) ? '<p class="ruim">Ele pensa em se aposentar no fim desta temporada.</p>' : ''}${motivo ? `<p class="ruim">${motivo}.</p>` : ''}${C.foiVendido(m, j) ? '<p class="mudo">Ele foi vendido por um técnico há pouco tempo: custa o preço cheio até o fim da temporada seguinte à venda.</p>' : ''}${avisoC(j)}</div>`;
  }
  abrir(`<div class="lado entre"><h2>${bandeira(j.nac)}${esc(j.nome)}</h2><span class="num" style="font-size:40px">${j.forca}</span></div>
  <div class="lado">${dono ? faixa(dono) : j.longe ? `${faixa(j.longe)}<span class="mudo">${C.clubeDaReserva(m, j) ? 'Reserva' : 'Fora das divisões'}</span>` : `<span class="mudo">${noLeilao ? 'No leilão' : 'Sem clube'}</span>`}${selo(j)}</div>${j.selo ? `${j.apagado ? `<p class="mudo">${porQue(j)}</p>` : ''}${j.ruim ? `<p class="ruim">Ficou abaixo do esperado na última temporada. Com mais uma assim, perde ${j.selo === 'craque' ? 'a coroa' : 'o selo'}.</p>` : ''}` : ''}
  <dl class="fatos">${meu ? forcaNoTime(j) : ''}<dt>Posição</dt><dd>${POSICAO[j.pos]}</dd><dt>Idade</dt><dd>${j.idade} anos</dd><dt>Falta e pênalti</dt><dd>${j.falta} e ${j.penalti}</dd><dt>Salário por rodada</dt><dd>${dinheiro(meu ? recebe(j) : salario(j))}${meu && m.rodada < RODADAS ? ', fixo até o fim da temporada' : ''}</dd><dt>Valor</dt><dd>${dinheiro(C.valor(j))}</dd>${meu ? `<dt>Preço de compra</dt><dd>${j.pago !== undefined ? dinheiro(j.pago) : j.chegou !== undefined ? 'sem registro, compra antiga' : 'nenhum, já era do time'}</dd><dt>Preço de venda agora</dt><dd>${dinheiro(C.preco(j, 'venda'))}${j.pago !== undefined ? `, ${saldo(C.preco(j, 'venda') - j.pago)}` : ''}</dd>` : ''}${dono ? `<dt>Contrato</dt><dd>${contrato(j)}</dd>` : ''}${meu ? `<dt>Pode vender</dt><dd>${solta ? `a partir da ${rodadaVenda(solta)}` : 'já'}</dd>` : rolando || noLeilao ? '' : `<dt>Se contratar agora</dt><dd>só pode vender a partir da ${rodadaVenda(C.vendaSeComprar(m))}</dd>`}${j.longe ? '' : `<dt>Temporada</dt><dd>${j.jogos || 0} jogos, ${j.gols || 0} gols${j.pos === 'G' ? '' : `, ${nPasses(C.passesDe(j))}`}</dd>${dono ? `<dt>Pelo clube</dt><dd>${jogos(j.noClube || 0)}</dd>` : ''}${media(j) === null ? '' : `<dt>Nota média</dt><dd>${chip(media(j))}${j.ultima == null ? '' : `; no último jogo, ${notaTxt(j.ultima)}`}</dd>`}${j.pos === 'G' ? '' : `<dt>Temporada passada</dt><dd>${j.antes === undefined ? '–' : `${j.antes} gols${j.deuAntes === undefined ? '' : `, ${nPasses(j.deuAntes)}`}`}</dd>`}`}${j.premios?.some(p => p.k === 'mundo') ? `<dt>Melhor do mundo</dt><dd>${j.premios.filter(p => p.k === 'mundo').map(p => `${p.ano}ª temporada, nota ${notaTxt(p.nota)}, ${p.gols} gols`).join('<br>')}</dd>` : ''}${j.premios?.some(p => p.k !== 'mundo') ? `<dt>Artilheiro</dt><dd>${j.premios.filter(p => p.k !== 'mundo').map(p => `${C.NOME_DISPUTA[p.k]}, ${p.ano}ª temporada, ${p.gols} gols`).join('<br>')}</dd>` : ''}<dt>Até onde pode chegar</dt><dd>${vistoTxt}</dd>${j.selo === 'base' && (!olhado || olhado.tipo) ? `<dt>Tipo</dt><dd>${olhado ? TIPOS_BASE[olhado.tipo].nome : 'só o olheiro descobre'}</dd>` : ''}</dl>
  ${olhado || rolando ? '' : bt('olheiro', `Mandar olheiro: ${dinheiro(C.custoOlheiro(m))}`, { v: j.id, off: C.custoOlheiro(m) > fin.caixa })}
  ${bt('historico', 'Histórico', { v: j.id })}${acoes}${bt('fechar', 'Fechar')}`);
}
// O que já aconteceu na vida do jogador, uma linha por temporada. Vai com ele quando troca de clube.
function verHistorico(id) {
  const { j } = achar(id), l = C.historicoDe(m, j), atras = j.pos === 'G' || j.pos === 'D', soma = k => l.reduce((a, x) => a + x[k], 0), nota = v => v.toLocaleString('pt-BR', { minimumFractionDigits: 1 }), jogos = soma('jogos');
  abrir(`<div class="lado entre"><h2>${bandeira(j.nac)}${esc(j.nome)}</h2>${bt('jogador', 'Voltar à ficha', { v: j.id })}</div><h3>Histórico</h3>${l.length ? `<div class="rolar"><table class="historico"><thead><tr><th>Ano</th><th>Clube</th><th>Jogos</th><th>Gols na liga</th><th>Gols na copa</th>${j.pos === 'G' ? '' : '<th>Assist.</th>'}${atras ? '<th>Sem sofrer gol</th>' : ''}<th>Nota</th><th>Força</th></tr></thead><tbody>${l.map(x => `<tr><td>${x.ano}ª</td><td><b>${esc(x.clube)}</b><br><span class="mudo">Divisão ${x.div}</span></td><td>${x.jogos}</td><td>${x.liga}</td><td>${x.copa}</td>${j.pos === 'G' ? '' : `<td>${x.passes}</td>`}${atras ? `<td>${x.limpos}</td>` : ''}<td>${nota(x.nota)}</td><td>${x.forca}</td></tr>`).join('')}</tbody><tfoot><tr><td></td><td>Total</td><td>${jogos}</td><td>${soma('liga')}</td><td>${soma('copa')}</td>${j.pos === 'G' ? '' : `<td>${soma('passes')}</td>`}${atras ? `<td>${soma('limpos')}</td>` : ''}<td>${nota(Math.round(l.reduce((a, x) => a + x.nota * x.jogos, 0) / jogos * 10) / 10)}</td><td></td></tr></tfoot></table></div><p class="mudo">O clube é o do fim de cada temporada.</p>` : '<p class="mudo">Ainda não há temporada fechada. Cada uma entra aqui quando termina.</p>'}`);
}
function hallHtml(c) {
  const E = C.HALL.exige, num = (v, d = 2) => v.toFixed(d).replace('.', ',');
  const l = C.hallDaFama(m, c), n = (v, um, dois) => `${v} ${v === 1 ? um : dois}`;
  const fatos = h => [n(h.t, 'temporada', 'temporadas'), n(h.j, 'jogo', 'jogos'), n(h.g, 'gol', 'gols') + (h.p === 'A' || h.p === 'M' ? ` (${num(h.g / h.j)} por jogo)` : ''), h.d && nPasses(h.d), (h.p === 'G' || h.p === 'D') && `${n(h.l, 'jogo', 'jogos')} sem sofrer gol (${Math.floor(h.l / h.j * 100)}%)`, `maior força ${h.f}`].filter(Boolean).join(', ');
  const onde = o => ` <span class="onde ${o.tipo}">${{ aqui: 'no elenco', clube: o.clube && faixa(o.clube, true), livre: 'sem clube', fora: `${esc(o.nome)}, fora das divisões`, parou: 'aposentado' }[o.tipo]}</span>`;
  const tacas = h => [h.c && n(h.c, 'título', 'títulos'), h.x && n(h.x, 'prêmio', 'prêmios')].filter(Boolean).join(' e ');
  return `<section class="papel pilha"><h2>Hall da fama</h2>${l.length ? `<ol class="hall">${l.map((h, i) => `<li${i < 3 ? ' class="podio"' : ''}><b class="num">${i + 1}º</b><span class="pos ${h.p}">${h.p}</span><div><b>${bandeira(h.k)}${esc(h.n)}</b>${onde(h.onde)}<small>${fatos(h)}</small>${tacas(h) ? `<small class="taca">${tacas(h)}</small>` : ''}</div>${chip(h.media, 'Nota média no clube')}</li>`).join('')}</ol>` : ''}${l.length ? '' : '<p>Ninguém cumpriu os requisitos ainda.</p>'}<p class="mudo">Para entrar, o jogador precisa ter no clube:</p><ul class="mudo exige"><li>pelo menos ${E.temporadas} temporadas, ${E.jogos} jogos e ${E.titulos} títulos</li><li>atacante: nota média ${num(E.nota.A, 1)} e ${num(E.A)} gol por jogo</li><li>meia: nota média ${num(E.nota.M, 1)} e ${num(E.M)} gol por jogo</li><li>defensor e goleiro: nota média ${num(E.nota.D, 1)} e ${E.D * 100}% dos jogos sem sofrer gol</li></ul><p class="mudo">Contam a liga e as copas. Quem sai do clube com tudo isso fica no hall; quem ainda joga nele pode sair da lista se a média cair.${l.length ? ' À direita, a nota média no clube.' : ''}</p></section>`;
}
function verClube(id) {
  const c = clubeDe(m, +id), pos = classificar(divisao(m, c.div)).indexOf(c) + 1, escolhendo = m.passo === 'proposta' && m.proposta;
  abrir(`<div class="lado entre"><span class="lado">${faixa(c)}${estrelas(c)}</span>${bt('fechar', 'Fechar')}</div><div><p class="mudo">${c.pais ? c.pais + ', ' : ''}${c.t.j ? `${pos}º na ` : ''}Divisão ${c.div}, força média ${Math.round(nivel(c))}${amigo(c) ? `. Técnico: ${esc(nomeTecnico(c))}` : ''}</p></div><div class="lista">${porPos(c.elenco).map(j => linha(j, { a: m.tres || escolhendo ? '' : 'jogador', extra: contrato(j), preco: escolhendo ? dinheiro(recebe(j)) : '' })).join('')}</div>${escolhendo && m.proposta.ofertas.includes(c.id) ? bt('aceitar', 'Assumir este time', { v: c.id, classe: 'go' }) : ''}${m.tres ? bt('assumir', 'Ficar com este time', { v: c.id, classe: 'go' }) : ''}`);
}

/* ---------- telas ---------- */
const credito = () => (temEscudos() ? '<p class="mudo credito">Escudos: <a href="https://football-logos.cc" target="_blank" rel="noopener">football-logos.cc</a>. Séries C e D: <a href="https://github.com/neofoot-app/database" target="_blank" rel="noopener">NeoFoot</a>, CC BY-SA 4.0. As marcas são dos clubes.</p>' : '');
const VOLTAS_DE = [[1, '19, só ida'], [2, '38, ida e volta']], SOBRE_VOLTAS = 'Com 38, a temporada leva o dobro do tempo. Salários e cotas por rodada caem pela metade, então o dinheiro do ano é parecido.';
function inicio() {
  const salvas = VAGAS.map((_, i) => ({ i, tem: !!lerVaga(i), x: buscar(i) })).filter(s => s.tem), cheio = salvas.length === VAGAS.length, tecnico = salvas.findLast(s => s.x)?.x.tecnico || '';
  app.innerHTML = `<div class="capa"><h1>${NOME.replace(' ', '<br>')}</h1><p>Pegue um time da quarta divisão e leve ao topo.</p>
  ${salvas.length ? `<div class="papel pilha salvas"><h2>Suas carreiras</h2>${salvas.map(({ i, x }) => { const c = x?.humano && C.eu(x); return `<div class="salva"><div>${c ? faixa(c) : ''}<p>${x ? `${esc(x.tecnico)}, ${x.ano}ª temporada${x.voltas > 1 ? ' de 38 rodadas' : ''}${c ? `, Divisão ${c.div}` : ''}` : 'Esta carreira não abriu neste navegador.'}</p></div>${x ? bt('continuar', 'Continuar', { v: i, classe: 'go' }) : ''}${bt('apagar', 'Apagar', { v: i, classe: 'mal' })}</div>`; }).join('')}</div>` : ''}
  ${LINK ? amigosHtml(tecnico) : ''}<form class="papel pilha" id="nova"><label>Nome do técnico<input type="text" name="nome" maxlength="24" required autocomplete="off" value="${esc(tecnico)}"></label>
  <fieldset><legend>Países</legend><div class="paises">${C.PAISES.map(p => `<label><input type="checkbox" name="pais" value="${p}" ${['Brasil', 'Inglaterra'].includes(p) ? 'checked' : ''}>${p}</label>`).join('')}</div><p class="mudo">Só o Brasil traz as Séries A, B, C e D, uma em cada divisão. Com outros países, entram as Séries A e B. Se faltar time, os outros completam por sorteio. Se não marcar nenhum, os times são inventados.</p></fieldset>
  <fieldset><legend>Rodadas por temporada</legend><div class="paises">${VOLTAS_DE.map(([v, t]) => `<label><input type="radio" name="voltas" value="${v}" ${v === 1 ? 'checked' : ''}>${t}</label>`).join('')}</div><p class="mudo">${SOBRE_VOLTAS}</p></fieldset>
  ${temBase ? `<p><b>Jogadores reais liberados:</b> ${temBase.toLocaleString('pt-BR')}.</p>` : ''}${temBase && C.temBandeiras() && temEscudos() && codigoGuardado() ? '' : `<div class="senha"><label>Código de jogadores<input type="text" id="senha" form="abrir" maxlength="70" autocomplete="off" autocapitalize="none" spellcheck="false"></label><button form="abrir">Liberar</button><p class="mudo" id="senhaDiz" role="status">${temBase ? 'Escreva o código mais uma vez. Depois disso, este navegador lembra dele e busca as novidades da lista sozinho.' : 'Opcional. Sem o código, o jogo funciona igual, com jogadores inventados.'}</p><label class="arquivo" hidden>Usar o arquivo de elencos<input type="file" id="base" accept=".json,application/json"></label></div>`}<button class="${salvas.length ? '' : 'go'}" ${cheio ? 'disabled' : ''}>Começar carreira nova</button><p class="mudo">${cheio ? 'Os 3 espaços estão ocupados. Apague uma carreira para começar outra.' : `Você pode ter até ${VAGAS.length} carreiras salvas neste navegador.`}</p></form><form id="abrir"></form>${LINK ? '' : amigosHtml(tecnico)}${credito()}</div>`;
}

function escolha() {
  app.innerHTML = `<div class="papel pilha"><div><h1>Três clubes querem você</h1><p>${sala ? (sala.S.tecnicos.length > 6 ? 'Com mais de 6 pessoas, algum time pode aparecer para duas: fica com quem escolher primeiro. Todos são' : 'Cada pessoa da sala recebeu três times diferentes. Todos são') + ' da Divisão 4' : 'Todos estão entre os 10 mais fracos da Divisão 4'} e têm ${dinheiro(TETO[4] * DINHEIRO.caixa)} em caixa. Escolha um para começar.</p></div>
  <div class="tres">${m.tres.map(id => {
    const c = clubeDe(m, id);
    return `<section class="pilha"><h2>${faixa(c)}</h2><dl><div><dt>Força média</dt><dd>${Math.round(nivel(c))}</dd></div><div><dt>Esperado</dt><dd>${c.esperado}º</dd></div><div><dt>Sobra de salário</dt><dd>${dinheiro(Math.max(0, limiteFolha(c) - folha(c.elenco)))}</dd></div><div><dt>Idade média</dt><dd>${Math.round(c.elenco.reduce((s, j) => s + j.idade, 0) / c.elenco.length)}</dd></div></dl>
    <div><h3>Destaques</h3><div class="lista">${[...c.elenco].sort((a, b) => b.forca - a.forca).slice(0, 3).map(j => linha(j, { a: '' })).join('')}</div></div>${bt('assumir', 'Ficar com este time', { v: id, classe: 'go' })}${bt('clube', 'Ver elenco', { v: id })}</section>`;
  }).join('')}</div><div>${sala ? '' : bt('desistirTime', 'Voltar')}</div></div>`;
}

const MORAIS = { bem: 'Bem', neutro: 'Neutro', mal: 'Mal' };
// A cor muda aos poucos com o quanto a barra enche: vermelho, amarelo no meio, verde.
const corMoral = v => { const x = Math.max(0, Math.min(1, (v - 15) / 70)), [a, b, k] = x < 0.5 ? [[2, 58], [44, 52], x * 2] : [[44, 52], [138, 45], x * 2 - 1]; return `hsl(${Math.round(a[0] + (b[0] - a[0]) * k)} 80% ${Math.round(a[1] + (b[1] - a[1]) * k)}%)`; };
const moralHtml = () => { const { v, nivel } = C.moral(m); return `<div class="moral ${nivel}" role="img" aria-label="Moral: ${MORAIS[nivel]}"><span>Moral</span><i><b style="width:${v}%;--v:${v}%;--m:${corMoral(v)}"><em>${MORAIS[nivel]}</em></b></i></div>`; };
function topo() {
  const c = C.eu(m), pos = classificar(divisao(m, c.div)).indexOf(c) + 1, f = folha(c.elenco);
  return `<header class="topo" ${cor(c)}>${escudo(c)}<div class="quem"><h1>${esc(c.nome)}</h1><span>${esc(m.tecnico)}, ${m.ano}ª temporada ${estrelas(c)}</span></div>${m.fimAno || m.fimPool ? '' : moralHtml()}<dl><div><dt>Divisão ${c.div}</dt><dd>${m.fimAno || m.fimPool ? 'virada' : c.t.j ? pos + 'º' : 'estreia'}</dd></div><div><dt>Caixa</dt><dd>${conta(c.fin.caixa)}</dd></div>${c.fin.divida ? `<div class="deve paga"><div><dt>Dívida</dt><dd>${dinheiro(c.fin.divida)}</dd></div>${m.passo === 'escritorio' ? bt('quitar', 'Pagar tudo', { v: c.fin.divida, off: c.fin.caixa < c.fin.divida }) : ''}</div>` : ''}<div class="${f > limiteFolha(c) ? 'deve' : ''}"><dt>Salários / teto</dt><dd>${dinheiro(f)} / ${dinheiro(limiteFolha(c))}</dd></div></dl></header>`;
}
// Onde o time está na tabela. Na copa entra a divisão, porque os adversários vêm de duas.
const lugarNaTabela = (c, copa) => { const pos = c.t.j ? `${classificar(divisao(m, c.div)).indexOf(c) + 1}º` : 'estreia'; return copa ? `${c.t.j ? pos + ' na ' : ''}Divisão ${c.div}` : pos; };
const meuJogo = d => d?.jogos.find(g => g.a === m.humano || g.b === m.humano);
const faseCopa = (k, fase, n) => (fase === 0 ? 'prévia' : n === 2 ? 'final' : n === 4 ? 'semifinal' : n === 8 ? 'quartas de final' : n === 16 ? 'oitavas de final' : 'fase de 32');

// Quem acabou de subir: por que o teto ainda é o da divisão de baixo.
function avisoTeto(c) {
  const passa = folha(c.elenco) - limiteFolha(c), x = passa > 0 && C.saiPeloTeto(m); if (passa <= 0) return '';
  if (C.pagaMulta(c)) return `<div class="papel" style="margin-bottom:10px"><p><b class="ruim">Folha acima do teto: multa de ${dinheiro(C.multaAgora(c))} por rodada.</b> ${x ? `Passa de ${pct(MULTA.ate)}: no leilão da rodada ${MEIO}, ${esc(x.j.nome)} sai.` : 'Ela acaba quando a folha voltar a caber no teto.'}</p></div>`;
  const podeMulta = passa <= limiteFolha(c) * MULTA.ate && c.fin.caixa >= multaDe(c, folha(c.elenco)) * C.rodadasDeMulta(m);
  return `<div class="papel" style="margin-bottom:10px"><p><b class="ruim">Seus salários passaram do teto em ${dinheiro(passa)} por rodada.</b> O time joga normal, mas não contrata até caber. ${m.meio !== m.ano && x ? `Venda alguém até o leilão da rodada ${MEIO}; senão, ${esc(x.j.nome)} vai a leilão.` : 'Para contratar, venda alguém.'}</p>${podeMulta ? `<div style="margin-top:6px">${bt('multa', `Manter o elenco e pagar multa de ${dinheiro(multaDe(c, folha(c.elenco)))} por rodada`)}</div>` : ''}</div>`;
}
// Quem avisou que vai parar: a pessoa convence, vende ou deixa parar. Fica na tela até resolver.
const ofertaFica = j => (C.paraSempre(j) ? `<p class="mudo">Ele faz ${j.idade + 1} anos na virada e para de jogar. Não dá para convencer.</p>` : bt('convencer', 'Oferecer 50% a mais para ele ficar', { v: j.id, classe: 'go' }));
function avisoParada(c) {
  const l = porPos(c.elenco.filter(C.pensaEmParar)); if (!l.length) return '';
  return `<div class="papel pilha" style="margin-bottom:10px">${l.map(j => { const nao = C.motivoVenda(c, j) || C.avisoVenda(m, j); return `<div><p><b>${esc(j.nome)}, ${j.idade} anos e força ${j.forca}, está pensando em se aposentar no fim da temporada.</b></p><div class="lado" style="margin-top:6px">${ofertaFica(j)}${bt('vender', `Vender por ${dinheiro(C.preco(j, 'venda'))}`, { v: j.id, classe: 'mal', off: nao })}</div>${nao ? `<p class="mudo">${nao}.</p>` : ''}</div>`; }).join('')}<p class="mudo">Quem aceita joga mais uma temporada com certeza, ganhando 50% a mais nela. Sem oferta, ele para na virada e o clube não recebe nada.</p></div>`;
}
function escritorio() {
  const c = C.eu(m), d = proximaData(m), g = meuJogo(d), rival = g && clubeDe(m, g.a === c.id ? g.b : g.a), ck = C.conferirTime(c);
  const onde = g && (d.copa ? `${COPA[g.copa]}, ${faseCopa(g.copa, d.fase, m.copas[g.copa].vivos.length)}` : `Rodada ${d.rodada + 1} de ${RODADAS}, ${g.a === c.id ? 'em casa' : 'fora'}`);
  const abas = [['time', 'Time'], ['mercado', 'Mercado'], ['tabela', 'Tabela'], ['copa', 'Copas'], ['calendario', 'Calendário'], ['clube', 'Clube'], ['opcoes', 'Opções']];
  const falta = MEIO - m.rodada;
  app.innerHTML = `${topo()}<nav>${abas.map(([k, t]) => `<button data-a="aba" data-v="${k}" ${aba === k ? 'aria-current="page"' : ''}>${t}</button>`).join('')}</nav>
  ${m.avisos.length ? `<div class="papel" style="margin-bottom:10px"><div class="lado entre"><div>${m.avisos.map(a => `<p>${esc(a)}</p>`).join('')}</div>${bt('limparAvisos', 'Ok')}</div></div>` : ''}
  ${avisoTeto(c)}
  ${patrocinioHtml(c)}
  ${avisoParada(c)}
  ${falta > 0 && falta <= 2 ? `<div class="papel" style="margin-bottom:10px"><p><b>O leilão vem logo depois da rodada ${MEIO}, antes da ${MEIO + 1}.</b> Quem estiver acima do teto de salários perde o jogador mais caro.</p></div>` : ''}
  ${sala?.S.leilaoVem ? `<div class="papel" style="margin-bottom:10px"><p><b>Agora vem o leilão, antes da rodada ${m.rodada + 1}.</b> Ele abre quando todos apertarem o botão, ou quando o tempo acabar. Você marca até 4 jogadores para disputar.</p></div>` : ''}
  ${{ time: abaTime, mercado: abaMercado, tabela: abaTabela, calendario: abaCalendario, copa: abaCopa, clube: abaClube, opcoes: abaOpcoes }[aba](c)}
  <div class="barra"><div><p>${g ? `${sala?.S.leilaoVem ? `Leilão, e depois ${onde.replace('Rodada', 'rodada')}` : onde}<br>${faixa(rival)} <span class="posicao">${lugarNaTabela(rival, d.copa)}${d.copa || c.t.j ? `, você ${lugarNaTabela(c, d.copa)}` : ''}</span>` : ''}</p>${sala ? botaoPronto(textoPronto()) : bt('jogar', 'Jogar', { classe: 'go', off: ck.trava })}</div></div>`;
}

function campoHtml(lista, c, { modo, banco }) {
  const filas = ['A', 'M', 'D', 'G'].map(p => `<div class="fila">${lista.filter(x => x.j.pos === p).map(x => camisa(x, c, modo)).join('')}</div>`).join('');
  return `<div class="campo">${filas}</div><div class="banco">${porPos(banco).map(j => camisa({ j }, c, modo, true)).join('') || '<span style="color:#fff">Banco vazio</span>'}</div>`;
}
// Selos em volta da camisa, durante o jogo: nota no alto, chuteira e bola embaixo, com o número só de dois em diante.
const CHUTEIRA = '<svg class="chuteira" viewBox="0 0 28 22" aria-hidden="true"><path d="M2 2.500C4 4.500 7.500 4.500 10 2l7 6.500c1.600 1.300 3.600 1.700 5.700 2.200 2.800.7 4.300 2.300 4.300 4.500V17H1.500zM4 18.500h3.500V22H4zM11 18.500h3.500V22H11zM20.500 18.500H24V22h-3.500z" fill="#fff"/><path d="M11.500 8.500l2.500-2M14.500 11.200l2.500-2" stroke="#10130f" stroke-width="1.600" stroke-linecap="round"/></svg>';
function feitosDe(j, lado) {
  const { p, nota } = jogo.g, id = j.id, base = nota || p, l = p.lances, gols = l.filter(x => x.tipo === 'gol' && x.id === id).length, passes = l.filter(x => x.tipo === 'gol' && x.passe === id).length;
  const n = base.esperado ? notaDe(base, p.minuto, p.lados.map(l => l.gols), lado, j, { gols, passes }) : null, mostra = (k, classe, i) => (k ? `<span class="feito ${classe}">${i}${k > 1 ? `<b>${k}</b>` : ''}</span>` : '');
  const diz = [n == null ? '' : `nota ${notaTxt(n)}`, gols && `${gols} gol${gols > 1 ? 's' : ''}`, passes && nPasses(passes)].filter(Boolean).join(', ');
  return { diz, html: `${chip(n, 'Nota até agora')}${mostra(passes, 'passe', CHUTEIRA)}${mostra(gols, 'gol', '⚽')}` };
}
function camisa({ j, amarelo, ferido }, c, modo, doBanco) {
  const P = modo === 'jogo' && plano, papel = P ? (P.sai.includes(j.id) ? 'sai' : P.entra.includes(j.id) ? 'entra' : '') : '', fora = P && !papel && !(doBanco ? P.entra : P.sai).some(id => posDe(id) === j.pos);
  const alvo = sel && sel !== j.id && podeTrocar(sel, j.id, modo);
  const marca = [c.tatica?.capitao === j.id && !doBanco ? 'C' : '', amarelo ? '🟨' : '', ferido || j.lesao ? '✚' : '', j.suspenso ? '⛔' : ''].filter(Boolean).join(' ');
  const f = modo === 'jogo' && !doBanco ? feitosDe(j, jogo.lado) : { diz: '', html: '' };
  return `<button class="camisa ${sel === j.id ? 'sel' : ''} ${alvo ? 'pode' : ''} ${papel}" data-a="camisa" data-v="${j.id}" aria-label="${esc(j.nome)}, ${POSICAO[j.pos]}, força ${j.forca}${f.diz ? `, ${f.diz}` : ''}${papel ? `, ${papel}` : ''}" ${j.suspenso || fora || (sel && !alvo && sel !== j.id) ? 'disabled' : ''}><div class="peito"><u><i ${cor(c)}>${j.numero}</i></u>${f.html}</div>${nomeCamisa(j.nome, j.astro)}<em>${doBanco ? j.pos + ' ' : ''}${j.forca} ${marca}</em></button>`;
}
const avisarMachucado = (c, id) => { const j = c.elenco.find(j => j.id === id); if (j.lesao) avisar(`${j.nome} está machucado: joga com metade da força e pode piorar`); };
function podeTrocar(a, b, modo) {
  const c = C.eu(m), dentro = modo === 'jogo' ? new Set(jogo.eu.campo.map(x => x.j.id)) : new Set(c.tatica.titulares);
  const [x, y] = [a, b].map(id => c.elenco.find(j => j.id === id));
  return dentro.has(a) !== dentro.has(b) && (x.pos === 'G') === (y.pos === 'G');
}

const jogos = n => `${n} jogo${n === 1 ? '' : 's'}`, pct = x => `${(x * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
// Nome comprido (Schweinsteigerzinho) quebra em duas linhas quando não cabe, para o fim não sumir.
const nomeCamisa = (nome, craque) => { const n = camisaDeCraque(nome, craque) || ultimo(nome), k = Math.ceil(n.length / 2); return n.length > 9 ? `<span class="longo">${n.includes(' ') ? esc(n) : `${esc(n.slice(0, k))}&shy;${esc(n.slice(k))}`}</span>` : `<span>${esc(n)}</span>`; };
// O nome que vai embaixo da camisa: o último, mas "Jr." sozinho não diz quem é.
const ultimo = nome => nome.match(/(\S+ )?\S+$/)[0].replace(/^\S+ (?!Jr\.?$)/, '');
const AUTO = 'Escalar os melhores sozinho antes de cada rodada';
function abaTime(c) {
  const t = c.tatica, tit = t.titulares.map(id => c.elenco.find(j => j.id === id)).filter(Boolean), ck = C.conferirTime(c), f = C.formacaoAtual(c);
  const quem = (k, nome, atr) => `<label class="${k}">${nome}<select data-m="${k}">${[...tit].sort((a, b) => (b[atr] || 0) - (a[atr] || 0)).map(j => `<option value="${j.id}" ${t[k] === j.id ? 'selected' : ''}>${esc(j.nome)} (${j[atr] || 0})</option>`).join('')}</select></label>`;
  return `<div class="duas"><section class="papel pilha"><div class="lado entre"><h2>Escalação ${f}</h2><div class="lado">${bt('melhores', 'Escalar os melhores')}<input type="checkbox" role="switch" class="desliza" data-m="auto" ${t.auto ? 'checked' : ''} aria-label="${AUTO}" title="${AUTO}"></div></div>
  ${ck.trava || ck.aviso ? `<p class="ruim">${ck.trava || ck.aviso}</p>` : ''}${ck.ficar ? `<div>${bt('ficar', `Ficar no ${ck.ficar}`, { v: ck.ficar })}</div>` : ''}
  <p class="mudo">${sel ? 'Agora toque em quem entra no lugar.' : 'Toque em um jogador do campo ou do banco para trocar.'}</p>
  ${campoHtml(tit.map(j => ({ j })), c, { modo: 'time', banco: c.elenco.filter(j => !t.titulares.includes(j.id)) })}
  <div class="escolhas"><label>Formação<select data-m="formacao">${FORMACOES.includes(f) ? '' : `<option selected>${f}</option>`}${FORMACOES.map(x => `<option ${x === f ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
  <label>Postura<select data-m="postura">${Object.entries(POSTURA).map(([k, v]) => `<option value="${k}" ${t.postura === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>${quem('capitao', 'Capitão (jogos pelo clube)', 'noClube')}${quem('falta', 'Cobra falta', 'falta')}${quem('penalti', 'Cobra pênalti', 'penalti')}</div></section>
  <section class="papel"><h2>Elenco: ${c.elenco.length} de ${ELENCO.max}</h2><p class="mudo">Toque no nome para renovar, vender ou mandar o olheiro.</p><div class="lista">${porPos(c.elenco).map(j => linha(j, { nota: C.vendaLibera(m, j) ? `Venda a partir da ${rodadaVenda(C.vendaLibera(m, j))}` : '', extra: `${contrato(j)}${j.jogos ? `, ${j.gols} gol${j.gols === 1 ? '' : 's'}${C.passesDe(j) ? `, ${nPasses(C.passesDe(j))}` : ''}` : ''}`, preco: dinheiro(recebe(j)) })).join('')}</div></section></div>`;
}

// Listas longas em páginas. Mudou o filtro, a ordem ou a lista, volta para a primeira.
const POR_PAGINA = 40; let pagina = 0, paginaDe = '';
function paginar(l, onde) {
  const de = `${onde} ${m.ano} ${JSON.stringify(filtro)}`; if (de !== paginaDe) { paginaDe = de; pagina = 0; }
  const n = Math.max(1, Math.ceil(l.length / POR_PAGINA)), p = pagina = Math.min(pagina, n - 1);
  const barra = n > 1 ? `<div class="paginas">${bt('pagina', 'Anterior', { v: p - 1, off: !p })}<span>Página <b>${p + 1}</b> de ${n}</span>${bt('pagina', 'Próxima', { v: p + 1, off: p === n - 1 })}</div>` : '';
  return { l: l.slice(p * POR_PAGINA, (p + 1) * POR_PAGINA), barra };
}

// Procurar pelo nome: sem acento e sem maiúscula, com as palavras em qualquer ordem.
const LETRA = { ø: 'o', đ: 'd', ð: 'd', ł: 'l', ı: 'i', ß: 'ss', æ: 'ae', œ: 'oe', þ: 'th' };
const semAcento = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’.]/g, '').replace(/[øđðłıßæœþ]/g, x => LETRA[x]);
const palavrasDe = t => semAcento(t).split(/[\s-]+/).filter(Boolean);
const procurado = (j, palavras) => { const n = semAcento(j.nome); return palavras.every(p => n.includes(p)); };
// Com um nome escrito, os outros filtros não valem: quem existe no mercado sempre aparece.
function noMercado(c, F = filtro) {
  const espaco = limiteFolha(c) - folha(c.elenco), todos = [], nome = palavrasDe(F.nome);
  const entre = (v, de, ate) => (!de || v >= +de) && (!ate || v <= +ate);
  const cabeNoSalario = s => (!F.min || Math.round(s / 1e3) >= +F.min) && (!F.max || Math.round(s / 1e3) <= +F.max) && (!F.folha || s <= espaco);
  for (const d of [{ elenco: m.leilao }, { elenco: C.deLonge(m) }, ...m.clubes]) if (d !== c) for (const j of d.elenco) {
    if (nome.length ? !procurado(j, nome) : (F.pos && j.pos !== F.pos) || (F.selo && j.selo !== F.selo) || (F.nac && j.nac !== F.nac) || !entre(j.idade, F.de, F.ate) || !entre(j.forca, F.forcaMin, F.forcaMax) || !cabeNoSalario(salario(j))) continue;
    const dono = d.id ? d : null, tipo = !j.longe ? C.tipoDe(m, j, dono) : C.minhaReserva(m, j) ? 'minha' : C.clubeDaReserva(m, j) ? 'reserva' : 'longe', p = C.custo(m, j, C.tipoDe(m, j, dono));
    if (!nome.length && (!entre(Math.round(p / 1e3), F.precoMin, F.precoMax) || (F.tipo && tipo !== F.tipo) || (F.cabe && (p > c.fin.caixa || C.motivoCompra(m, j, dono))))) continue;
    todos.push({ j, dono, tipo, p });
  }
  return todos;
}
function achados(c) {
  const F = filtro, nome = palavrasDe(F.nome), todos = noMercado(c);
  // Mais gols: os desta temporada; no começo do ano, ou no empate, valem os da passada.
  const maisGols = (a, b) => (b.gols || 0) - (a.gols || 0) || (b.antes || 0) - (a.antes || 0) || b.forca - a.forca;
  todos.sort((a, b) => (F.ordem === 'passes' ? C.passesDe(b.j) - C.passesDe(a.j) || (b.j.deuAntes || 0) - (a.j.deuAntes || 0) || b.j.forca - a.j.forca : F.ordem === 'gols' ? maisGols(a.j, b.j) : F.ordem === 'preco' ? a.p - b.p : F.ordem === 'idade' ? a.j.idade - b.j.idade || b.j.forca - a.j.forca : b.j.forca - a.j.forca));
  const pag = paginar(todos, 'mercado'), trocados = [['O salário mínimo está maior', F.min, F.max], ['O preço mínimo está maior', F.precoMin, F.precoMax], ['A idade mínima está maior', F.de, F.ate], ['A força mínima está maior', F.forcaMin, F.forcaMax]].find(([, a, b]) => a && b && +a > +b);
  const meus = nome.length ? c.elenco.filter(j => procurado(j, nome)) : [];
  return `${nome.length && todos.length ? '<p class="mudo">Procurando em todos os jogadores. Apague o nome para voltar aos filtros.</p>' : ''}${meus.length ? `<p class="mudo">Já no seu time: ${meus.map(j => esc(j.nome)).join(', ')}.</p>` : ''}
  <div class="lado entre conta"><b>${todos.length === 1 ? '1 jogador encontrado' : `${todos.length.toLocaleString('pt-BR')} jogadores encontrados`}</b>${!nome.length && Object.keys(LIVRES).some(k => F[k]) ? bt('limpar', 'Limpar filtros') : ''}</div>
  <div class="lista">${pag.l.map(({ j, dono, tipo, p }) => linha(j, { extra: `${dono ? esc(dono.nome) : j.longe ? ondeLonge(j) : 'sem clube'}${tipo === 'fim' ? ', último ano' : ''}, salário ${dinheiro(salario(j))}`, preco: dinheiro(p), gols: !j.longe, time: dono || j.longe || null })).join('') || (nome.length ? (meus.length ? '' : '<p>Ninguém com esse nome no mercado. Tente só o sobrenome.</p>') : trocados ? `<p>${trocados[0]} que ${trocados[0][0] === 'O' ? 'o máximo' : 'a máxima'}.</p>` : '<p>Ninguém com esses filtros. Venda alguém para abrir espaço no teto, ou desligue "Só quem posso contratar".</p>')}</div>${pag.barra}`;
}
const numerico = 'inputmode="numeric" autocomplete="off" enterkeyhint="done"';
// Os números ao lado dos países já contam com os outros filtros.
function verPaises() {
  const n = new Map(); for (const { j } of noMercado(C.eu(m), { ...filtro, nac: '', nome: '' })) if (j.nac) n.set(j.nac, (n.get(j.nac) || 0) + 1);
  const item = (v, t, q = '') => `<button class="linhaPais${filtro.nac === v ? ' on' : ''}" data-a="pais" data-v="${v}">${bandeira(v)}<span>${t}</span><b class="num">${q}</b></button>`;
  abrir(`<div class="lado entre"><h2>País do jogador</h2>${bt('fechar', 'Fechar')}</div><p class="mudo">Só países com jogadores nos outros filtros que você escolheu.</p><div class="listaPaises">${item('', 'Todos os países')}${[...n].sort((a, b) => b[1] - a[1] || pais(a[0]).localeCompare(pais(b[0]))).map(([v, q]) => item(v, pais(v), q.toLocaleString('pt-BR'))).join('')}</div>`);
}
function abaMercado(c) {
  const F = filtro, espaco = limiteFolha(c) - folha(c.elenco);
  const op = (k, l) => `<select data-f="${k}" aria-label="${k}">${l.map(([v, t]) => `<option value="${v}" ${F[k] === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  return `<section class="papel pilha"><div><h2>Contratar jogadores</h2><p>Cabem mais ${dinheiro(Math.max(0, espaco))} de salário por rodada no teto. Você tem ${ELENCO.max - c.elenco.length} vaga${ELENCO.max - c.elenco.length === 1 ? '' : 's'} no elenco.</p><p>Por rodada devem entrar uns ${dinheiro(C.previsao(m).entra)} e sair ${dinheiro(C.previsao(m).sai)}.${C.previsao(m).sai > C.previsao(m).entra ? ' <span class="ruim">A diferença sai do caixa.</span>' : ''}</p></div>
  <input type="text" id="procurar" value="${esc(F.nome)}" placeholder="Procurar jogador pelo nome" aria-label="Procurar jogador pelo nome" maxlength="40" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search">
  <div class="lado filtros">${op('pos', [['', 'Todas as posições'], ...Object.entries(POSICAO)])}${op('tipo', [['', 'Qualquer contrato'], ['livre', 'Sem clube'], ['fim', 'Último ano de contrato'], ['compra', 'Com contrato'], ...(C.temLonge(m) ? [['minha', 'Reservas do meu clube'], ['reserva', 'Reservas de outros clubes'], ['longe', 'Fora das divisões']] : [])])}${op('selo', [['', 'Todos os selos'], ...Object.entries(SELO)])}${op('ordem', [['forca', 'Mais fortes'], ['preco', 'Mais baratos'], ['idade', 'Mais novos'], ['gols', 'Mais gols'], ['passes', 'Mais assistências']])}${bt('paises', F.nac ? `${bandeira(F.nac)}${pais(F.nac)}` : 'Todos os países', { classe: 'escolhe' })}${bt('cabe', 'Só quem posso contratar', { on: F.cabe })}</div>
  <div class="lado salarios"><span>Salário por rodada</span><label>de <input type="text" id="salMin" value="${F.min}" maxlength="6" ${numerico}> mil</label><label>até <input type="text" id="salMax" value="${F.max}" maxlength="6" ${numerico}> mil</label>${bt('naFolha', 'Cabe na minha folha', { on: F.folha })}</div>
  <div class="lado salarios"><span>Preço</span><label>de <input type="text" id="precoMin" value="${F.precoMin}" maxlength="6" ${numerico}> mil</label><label>até <input type="text" id="precoMax" value="${F.precoMax}" maxlength="6" ${numerico}> mil</label></div>
  <div class="lado salarios idades"><span>Força</span><label>de <input type="text" id="forcaMin" value="${F.forcaMin}" maxlength="2" ${numerico}></label><label>até <input type="text" id="forcaMax" value="${F.forcaMax}" maxlength="2" ${numerico}></label></div>
  <div class="lado salarios idades"><span>Idade</span><label>de <input type="text" id="idMin" value="${F.de}" maxlength="2" ${numerico}> anos</label><label>até <input type="text" id="idMax" value="${F.ate}" maxlength="2" ${numerico}> anos</label></div>
  <div class="pilha" id="achados">${achados(c)}</div></section>`;
}

// Quantas posições o time ganhou ou perdeu na última rodada.
const seta = d => (d === undefined ? '' : `<i class="${d > 0 ? 'mais' : d < 0 ? 'menos' : ''}" title="${d ? `${d > 0 ? 'Subiu' : 'Caiu'} ${Math.abs(d)} na rodada` : 'Mesma posição'}">${d > 0 ? '▲' : d < 0 ? '▼' : '–'}${d ? Math.abs(d) : ''}</i>`);
const NOME_RES = { V: 'vitória', E: 'empate', D: 'derrota' };
const ultimos = u => (u ? `<span class="ult" role="img" title="Do mais antigo ao mais novo: ${[...u].map(x => NOME_RES[x]).join(', ')}" aria-label="${[...u].map(x => NOME_RES[x]).join(', ')}">${[...u].map(x => `<b class="${x}">${x}</b>`).join('')}</span>` : '');
function tabelaHtml(div) {
  const l = classificar(divisao(m, div));
  return `<div class="rolar"><table class="liga"><thead><tr><th>#</th><th>Time</th><th>Pts</th><th class="some">J</th><th class="some">V</th><th class="some">E</th><th class="some">D</th><th>SG</th><th class="ult5">Últ. 5</th></tr></thead><tbody>${l.map((c, i) => { const s = c.t.gp - c.t.gc, meu = c.id === m.humano; return `<tr class="${meu ? 'eu' : ''} ${amigo(c) ? 'amigo' : ''} ${i < 4 && div > 1 ? 'sobe' : i > 15 ? 'cai' : ''}" data-a="clube" data-v="${c.id}" ${tinta(c)}><td class="num"><span>${i + 1}${seta(c.lugar && c.lugar - i - 1)}</span></td><td><div class="quem">${escudo(c)}<div><button data-a="clube" data-v="${c.id}">${esc(c.nome)}</button>${meu ? '<small>você</small>' : amigo(c) ? `<small>${esc(nomeTecnico(c))}</small>` : ''}</div></div></td><td class="num">${c.t.pts}</td><td class="some">${c.t.j}</td><td class="some">${c.t.v}</td><td class="some">${c.t.e}</td><td class="some">${c.t.d}</td><td>${s > 0 ? '+' : ''}${s}</td><td class="ult5">${ultimos(c.t.ult)}</td></tr>`; }).join('')}</tbody></table></div><p class="mudo">${div > 1 ? 'Os 4 primeiros sobem. ' : ''}${div < 4 ? 'Os 4 últimos caem.' : 'Os 4 últimos fecham as portas.'}</p>`;
}
function artilheirosHtml(k, n, lista = C.artilharia) {
  const l = lista(m, k).slice(0, n);
  return l.length ? `<table class="liga art"><tbody>${l.map(({ j, x, gols }, i) => `<tr class="${x.id === m.humano ? 'eu' : ''}" ${tinta(x)} data-a="clube" data-v="${x.id}"><td class="num">${i + 1}</td><td><b>${bandeira(j.nac)}${esc(j.nome)}</b><small>${esc(x.nome)}</small></td><td class="num">${gols}</td></tr>`).join('')}</tbody></table>` : `<p class="mudo">${lista === C.garcons ? 'Ainda não saiu assistência.' : 'Ainda não saiu gol.'}</p>`;
}
function abaTabela(c) {
  const d = vendoDiv || c.div;
  return `<div class="duas"><section class="papel pilha"><div class="lado">${[1, 2, 3, 4].map(n => bt('div', `Divisão ${n}`, { v: n, on: n === d })).join('')}</div>${tabelaHtml(d)}</section><section class="papel"><h2>Artilheiros</h2>${artilheirosHtml(d, 10)}<p class="mudo">No fim do ano, o clube do artilheiro da Divisão ${d} ganha ${dinheiro(C.premioArtilheiro(d))}.</p><h2 style="margin-top:16px">Garçons</h2>${artilheirosHtml(d, 10, C.garcons)}</section></div>${credito()}`;
}
const FASES = ['prévia', 'fase de 32', 'oitavas de final', 'quartas de final', 'semifinal', 'final'];
function dataHtml(x, c, proxima) {
  if (x.leilao) return `<li class="dia marco"><span class="quando"><b>Leilão</b></span><span>${x.feito ? 'Já aconteceu' : `Depois da rodada ${x.depois}`}</span></li>`;
  const v = x.rival && clubeDe(m, x.rival), quando = x.copa === undefined ? `<b>${x.r}ª</b><small>rodada</small>` : `<b>Copa</b><small>${FASES[x.fase]}</small>`;
  const onde = x.copa !== undefined ? (x.feito ? '' : `depois da rodada ${x.depois}`) : `${x.casa ? 'em casa' : 'fora'}${!x.feito && v.t.j ? `, ${classificar(divisao(m, v.div)).indexOf(v) + 1}º na tabela` : ''}`;
  const fim = x.gols ? `<b class="gols">${x.gols.join(' a ')}</b>${x.pen ? `<small>${x.pen.join(' a ')} nos pênaltis</small>` : ''}` : x.feito ? '<small>sem placar</small>' : proxima ? '<small class="agora">Próximo</small>' : '';
  return `<li class="dia ${v ? '' : 'vago'} ${x.copa === undefined ? '' : 'daCopa'} ${proxima ? 'eu' : ''}" ${v ? `${tinta(v)} data-a="clube" data-v="${v.id}"` : ''}><span class="quando">${quando}</span><div class="quem">${v ? escudo(v) : ''}<div>${v ? `<button data-a="clube" data-v="${v.id}">${esc(v.nome)}</button>` : `<b>${x.talvez ? 'Se você passar' : 'Adversário por sorteio'}</b>`}${onde ? `<small>${onde}</small>` : ''}</div></div><span class="fim">${fim}</span>${x.res ? `<span class="ult"><b class="${x.res}" title="${NOME_RES[x.res]}">${x.res}</b></span>` : ''}</li>`;
}
function abaCalendario(c) {
  const l = C.agenda(m, c), feitos = l.filter(x => x.feito).reverse(), falta = l.filter(x => !x.feito), jogo = falta.find(x => !x.leilao), n = r => feitos.filter(x => x.res === r).length;
  return `<div class="duas agenda"><section class="papel"><h2>Próximos jogos</h2>${falta.length ? `<ul>${falta.map(x => dataHtml(x, c, x === jogo)).join('')}</ul>` : '<p class="mudo">A temporada acabou.</p>'}</section><section class="papel"><h2>Resultados</h2>${feitos.length ? `<p class="mudo">${n('V')} vitória${n('V') === 1 ? '' : 's'}, ${n('E')} empate${n('E') === 1 ? '' : 's'} e ${n('D')} derrota${n('D') === 1 ? '' : 's'}.</p><ul>${feitos.map(x => dataHtml(x, c)).join('')}</ul>` : '<p class="mudo">Nenhum jogo ainda.</p>'}</section></div>`;
}
function abaCopa(c) {
  return `<div class="duas">${m.copas.map((k, i) => { const l = [...(k.previa || []), ...k.vivos], dentro = l.includes(c.id), minha = i === (c.div > 2 ? 1 : 0); return `<section class="papel pilha"><h2>${COPA[i]}</h2><p>${l.length === 1 ? 'Campeão:' : k.previa ? 'Os 16 mais fracos jogam a prévia. O resto entra na fase de 32.' : `${l.length} times na disputa.`}${minha && l.length > 1 ? (dentro ? ' <b class="ok">Você está dentro.</b>' : ' <b class="ruim">Você foi eliminado.</b>') : ''}</p><div class="times">${l.map(id => { const x = clubeDe(m, id); return `<button class="${x === c ? 'eu' : ''} ${amigo(x) ? 'amigo' : ''}" ${tinta(x)} data-a="clube" data-v="${id}">${esc(x.nome)}</button>`; }).join('')}</div><div><h3>Artilheiros da copa</h3>${artilheirosHtml('c' + i, 5)}<p class="mudo">O clube do artilheiro ganha ${dinheiro(C.premioArtilheiro('c' + i))}.</p></div><div><h3>Garçons da copa</h3>${artilheirosHtml('c' + i, 5, C.garcons)}</div></section>`; }).join('')}</div><p style="color:#fff;margin-top:10px">As copas são jogadas depois das rodadas ${[1, 2, 3, 4, 5].map(n => n * 3 * VOLTAS).join(', ')} e ${18 * VOLTAS}, em jogo único. Empate vai para os pênaltis.</p>`;
}
const NIVEL = {
  medico: n => `${Math.round(MEDICO.lesao * n * 100)}% menos lesões, e quem se machuca volta antes`,
  academia: n => { const x = ACADEMIA.chance * n * Math.ceil(19 / EVOLUCAO.rodadas); return `cada um ganha até uns ${x.toLocaleString('pt-BR')} ponto${x >= 2 ? 's' : ''} de força a mais por temporada`; },
  treino: n => `quem perderia força pela idade tem ${pct(TREINO.chance * n)} de chance de perder 1 ponto a menos`,
  museu: n => `os visitantes veem ${n} estrela${n > 1 ? 's' : ''} ao lado do nome do clube`,
};
const faltaHtml = (c, k) => { const n = C.esperaMelhoria(c, k); return n ? ` <b>${n > 1 ? `Faltam ${n} rodadas` : 'Falta 1 rodada'}</b>` : ''; };
const SEM_NIVEL = { medico: 'Diminui as lesões e o tempo de recuperação.', academia: 'Faz os jovens do time crescerem mais rápido.', treino: 'Os mais velhos perdem força mais devagar.', museu: 'Só prestígio: não muda nada em campo nem no dinheiro.' };
const estrelas = c => (c.museu ? `<span class="estrelas" title="Museu do clube, nível ${c.museu}">${'★'.repeat(c.museu)}</span>` : '');
function melhoriaHtml(c, k, quem = '') {
  const n = C.nivelDe(c, k), max = DINHEIRO.niveis, v = C.custoMelhoria(c, k);
  return `<h3>${C.MELHORIAS[k]}<span class="nivel" role="img" aria-label="Nível ${n} de ${max}">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'sim' : ''}"></i>`).join('')}</span></h3>${quem ? `<p class="mudo">${quem}</p>` : ''}<p>${n ? `Nível ${n}: ${NIVEL[k](n)}.` : SEM_NIVEL[k]}</p>${n >= max ? '<p class="ok">Nível máximo.</p>' : `<div>${bt('melhorar', `Nível ${n + 1}: ${dinheiro(v)}`, { v: k, off: v > c.fin.caixa || C.esperaMelhoria(c, k) })}${faltaHtml(c, k)}</div><p class="mudo">Com o nível ${n + 1}: ${NIVEL[k](n + 1)}.</p>`}`;
}
// O público do ano, e em quantos jogos em casa a próxima ampliação se paga.
function publicoHtml(c) {
  const gente = n => n.toLocaleString('pt-BR'), max = DINHEIRO.publico, teto = c.div > 1 ? `Na Divisão ${c.div}, vão no máximo ${gente(max[c.div])} pessoas por jogo.` : 'Na Divisão 1, o público só é limitado pelo tamanho do estádio.';
  const p = C.publicoDoAno(m); if (!p) return `<p class="mudo">${teto} A média de público aparece depois do primeiro jogo em casa.</p>`;
  const paga = Math.ceil(C.custoObra(c) / p.rende), media = `<p><b>Média de público ${p.passado ? 'do ano passado' : 'deste ano'}: ${gente(p.media)} pessoas</b> em ${p.jogos} jogo${p.jogos > 1 ? 's' : ''} em casa, ${Math.round(p.cheio * 100)}% do estádio.</p>`;
  if (c.fin.lugares >= DINHEIRO.obra.max) return `${media}<p class="mudo">${teto}</p>`;
  const conta = `<p class="mudo">Torcida que sempre vai: ${gente(Math.min(DINHEIRO.torcida.fixa[c.div], c.fin.lugares))}. A sua posição enche mais ${Math.round(C.parteDaPosicao(m, c) * 100)}% dos lugares que sobram: hoje iriam ${gente(C.publico(m, c))}. ${teto}</p>`;
  if (p.noMaximo) return `${media}${conta}<p class="ruim">Seu estádio já chega nisso: ampliar agora não traz mais dinheiro, só quando o time subir${c.div > 2 ? ` (na Divisão ${c.div - 1}, vão até ${gente(max[c.div - 1])})` : ''}.</p>`;
  return `${media}${conta}<p class="${paga > 19 ? 'ruim' : 'mudo'}">A próxima ampliação traz mais ${gente(p.mais)} torcedor${p.mais === 1 ? '' : 'es'}, uns ${dinheiro(p.rende)} por jogo em casa, e se paga em ${paga} jogo${paga > 1 ? 's' : ''} em casa.${paga > 19 ? ' Nesta posição, ampliar rende pouco.' : ''}</p>`;
}
/* patrocínio: três empresas por temporada, até a bola rolar na 1ª rodada */
// Contratos assinados antes de só haver valor fixo ainda têm bônus e bolada.
const ANTIGO = { segura: 'Segura', resultado: 'Por resultado', ousada: 'Ousada' };
const marca = p => esc(p.nome || ANTIGO[p.tipo]);
const RITMO = { igual: 'O mesmo valor o ano todo', comeco: 'Paga mais no começo', fim: 'Paga mais no fim' };
const pagaHtml = (p, c) => (p.partes ? (p.partes[0] === p.partes[1] ? [`${dinheiro(p.partes[0])} por rodada`] : [`${dinheiro(p.partes[0])} por rodada até a ${DINHEIRO.patrocinioMuda}ª`, `${dinheiro(p.partes[1])} da ${DINHEIRO.patrocinioMuda + 1}ª em diante`])
  : [`${dinheiro(p.fixo)} por rodada`, p.vitoria && `${dinheiro(p.vitoria)} por vitória`, p.bolada && `${dinheiro(p.bolada)} ${c.div > 1 ? 'se subir de divisão' : 'se for campeão'}`]).filter(Boolean);
const propostasHtml = c => `<div class="tres patrocinio">${C.propostas(m, c).map(p => `<section class="pilha"><h3>${marca(p)}</h3><p class="mudo">${RITMO[p.tipo]}</p><p>${pagaHtml(p, c).map(x => `<b>${x}</b>`).join('<br>')}</p><p>No ano todo: ${dinheiro(C.totalPatrocinio(p))}</p>${bt('patrocinar', 'Escolher', { v: p.tipo, classe: 'go' })}</section>`).join('')}</div>`;
function confirmarPatrocinio(tipo) {
  const c = C.eu(m), p = C.propostas(m, c).find(p => p.tipo === tipo);
  abrir(`<h2>Assinar com ${marca(p)}?</h2><p>${pagaHtml(p, c).join(p.partes ? ' e ' : ', mais ')}. No ano todo: ${dinheiro(C.totalPatrocinio(p))}.</p><p><b>Depois de assinar, não dá para trocar até o fim da temporada.</b></p><div class="lado">${bt('assinar', 'Assinar', { v: tipo, classe: 'go' })}${bt('fechar', 'Voltar')}</div>`);
}
const comoFunciona = c => `O dinheiro cai toda rodada, ganhando ou perdendo, até o fim da temporada. Se você não escolher, fecha com ${marca(C.propostas(m, c)[0])}.${C.crescePatrocinio(m, c) ? ` <b>Já com ${pct(C.crescePatrocinio(m, c))} a mais pelo seu tempo no clube.</b>` : ''}`;
function patrocinioHtml(c) {
  if (!C.escolhePatrocinio(m)) return '';
  const p = C.patrocinio(m, c), caixa = x => `<div class="papel pilha" style="margin-bottom:10px">${x}</div>`;
  if (p) return caixa(`<p><b>Patrocínio: ${marca(p)}.</b> ${pagaHtml(p, c).join(p.partes ? ' e ' : ', mais ')}. Vale até o fim da temporada.</p>`);
  return caixa(`<div><h2>Escolha o patrocinador</h2><p>${comoFunciona(c)} Depois de assinar, não dá para trocar.</p></div>${propostasHtml(c)}`);
}
// Quem vai jogar sem ter escolhido vê as propostas antes. Devolve se abriu a janela.
function faltaPatrocinio() {
  const c = C.eu(m); if (!C.escolhePatrocinio(m) || C.patrocinio(m, c)) return false;
  abrir(`<div class="lado entre"><h2>Falta escolher o patrocinador</h2>${bt('fechar', 'Fechar')}</div><p>${comoFunciona(c)}</p>${propostasHtml(c)}`); return true;
}
const contratoHtml = c => { const p = C.patrocinio(m, c); return p ? `<section class="papel pilha"><h2>Patrocínio</h2><p><b>${marca(p)}:</b> ${pagaHtml(p, c).join(p.partes ? ' e ' : ', mais ')}.</p><p class="mudo">Você escolhe outro contrato no começo da próxima temporada.</p></section>` : ''; };
// Uma parte por rodada, com quanto o caixa mudou. As duas mais novas vêm abertas, e o que a pessoa abriu ou fechou fica como ela deixou.
const dobras = new Map();
document.addEventListener('toggle', e => { const k = e.target.dataset?.dia; if (k) dobras.set(k, e.target.open); }, true);
const NOME_DATA = (g, agora) => `${g.r === 'antes' ? 'Mais antigos' : g.r === 'f' ? 'Fim da temporada' : String(g.r)[0] === 'c' ? `Copa, depois da rodada ${g.r.slice(1)}` : `Rodada ${g.r}`}${g.a && g.a !== m.ano ? `, ${g.a}ª temporada` : ''}${agora ? ', até agora' : ''}`;
function extratoHtml(c) {
  const l = C.extratoPorData(m, c); if (!l.length) return '<p class="mudo">Nada entrou nem saiu ainda.</p>';
  return `<p class="mudo">O que você faz antes do jogo entra na rodada dele.</p>${l.map((g, i) => { const k = `${c.id} ${g.k}`; return `<details data-dia="${k}" ${dobras.get(k) ?? i < 2 ? 'open' : ''}><summary><b>${NOME_DATA(g, g.itens[0].r === undefined)}</b><span class="${g.total < 0 ? 'ruim' : 'ok'}">${g.total > 0 ? '+' : ''}${dinheiro(g.total)}</span></summary><table><tbody>${g.itens.map(e => `<tr><td>${esc(e.texto)}</td><td></td><td class="${e.v < 0 ? 'ruim' : 'ok'}">${dinheiro(e.v)}</td></tr>`).join('')}</tbody></table>${g.cortado ? '' : `<p class="mudo">Caixa no fim: ${dinheiro(g.caixa)}</p>`}</details>`; }).join('')}`;
}
function aresHtml() {
  const motivo = C.motivoAres(m), c = C.eu(m);
  return `<section class="papel pilha"><h2>Procurar novos ares</h2><p>Receba ofertas de times parecidos com o seu, uma vez por temporada.${c.div > 1 && (C.anosNoClube(m) < ARES.casa || m.rodada < ARES.desde) ? ` Da divisão de cima, só depois de ${ARES.casa} temporadas seguidas neste clube e a partir da rodada ${ARES.desde}.` : ''}</p><div>${bt('ares', 'Ver ofertas', { off: motivo })}</div>${motivo ? `<p class="mudo">${motivo}.</p>` : ''}</section>`;
}
function confirmarAres() { abrir(`<h2>Procurar novos ares?</h2><p>Você vê até 3 ofertas e pode ficar onde está. Só dá para procurar uma vez por temporada.</p><div class="lado">${bt('verAres', 'Ver ofertas', { classe: 'go' })}${bt('fechar', 'Voltar')}</div>`); }
// Estatísticas: tocar no nome de uma coluna ordena por ela.
let verNumeros = '', ordemNum = 'jogos';
const COLUNAS = [['jogos', 'J', 'Jogos'], ['gols', 'G', 'Gols'], ['passes', 'A', 'Assistências'], ['nota', 'Nota', 'Nota média'], ['limpos', 'SSG', 'Jogos sem sofrer gol'], ['am', 'CA', 'Cartões amarelos'], ['ve', 'CV', 'Cartões vermelhos']];
const partesClube = () => `<div class="lado partes">${[['', 'Clube'], ['ano', 'Estatísticas']].map(([v, t]) => bt('verNumeros', t, { v, on: !!verNumeros === !!v })).join('')}</div>`;
function numerosHtml(c) {
  const tudo = verNumeros === 'tudo', k = ordemNum, l = C.numeros(m, c, tudo).sort((a, b) => (b[k] ?? -1) - (a[k] ?? -1) || b.jogos - a.jogos || a.nome.localeCompare(b.nome)), pag = paginar(l, `numeros${c.id}${tudo}${k}`);
  const novos = !tudo && c.elenco.some(j => j.jogos > (j.noClube || 0));
  return `<section class="papel pilha"><div class="lado">${[['ano', 'Temporada atual'], ['tudo', 'História do clube']].map(([v, t]) => bt('verNumeros', t, { v, on: verNumeros === v })).join('')}</div>${l.length ? `<div class="rolar" id="numeros"><table class="numeros"><thead><tr><th>Jogador</th>${COLUNAS.map(([v, t, x]) => `<th aria-sort="${v === k ? 'descending' : 'none'}"><button data-a="ordenar" data-v="${v}" title="${x}" aria-label="Ordenar por ${x.toLowerCase()}">${t}</button></th>`).join('')}</tr></thead><tbody>${pag.l.map(x => `<tr ${x.aqui ? `data-a="jogador" data-v="${x.id}"` : ''}><td><div><span class="pos ${x.pos}">${x.pos}</span>${bandeira(x.nac)}<span>${esc(x.nome)}${x.aqui ? '' : ' <small>saiu</small>'}</span></div></td>${COLUNAS.map(([v]) => `<td${v === k ? ' class="on"' : ''}>${v === 'nota' ? (x.nota == null ? '–' : notaTxt(x.nota)) : v === 'limpos' && x.pos !== 'G' && x.pos !== 'D' ? '–' : x[v]}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${pag.barra}` : '<p>Os números aparecem depois do primeiro jogo.</p>'}<p class="mudo">Liga e copas. Toque no nome da coluna para ordenar. SSG: jogos sem sofrer gol, só goleiro e defensor. CA e CV: cartões amarelos e vermelhos.${tudo ? ' A história conta desde que uma pessoa treina o clube.' : novos ? ' Quem chegou no meio do ano traz os números do outro clube.' : ''}</p></section>`;
}
function abaClube(c) {
  if (verNumeros) return partesClube() + numerosHtml(c);
  const f = c.fin, L = C.limite(c), passo = L / 4, paga = v => Math.min(v, f.divida, f.caixa) > 0 ? Math.min(v, f.divida, f.caixa) : passo;
  return `${partesClube()}<div class="duas"><div class="pilha">${contratoHtml(c)}<section class="papel pilha"><h2>Empréstimo</h2><p>Você deve ${conta(f.divida, f.divida > 0)} de um limite de ${dinheiro(L)}. Juros de ${DINHEIRO.juros * 100}% por rodada.</p><div class="lado">${bt('emprestar', `Pegar ${dinheiro(passo)}`, { v: passo, off: f.divida >= L })}${bt('quitar', `Pagar ${dinheiro(paga(passo))}`, { v: paga(passo), off: !f.divida || f.caixa <= 0 })}${paga(f.divida) > paga(passo) ? bt('quitar', `${f.caixa < f.divida ? 'Pagar o que dá' : 'Pagar tudo'}: ${dinheiro(paga(f.divida))}`, { v: paga(f.divida) }) : ''}</div>${f.divida && f.caixa > 0 && f.caixa < Math.min(passo, f.divida) ? '<p class="mudo">Seu caixa não cobre a parcela inteira, então paga só o que tem.</p>' : ''}<p class="mudo">Se o caixa ficar negativo no fim da rodada, o jogo pega o que falta emprestado sozinho.</p>${f.vermelho ? `<p class="ruim">${f.vermelho} rodadas no vermelho com o empréstimo no limite. Com ${DINHEIRO.vermelho}, você é demitido.</p>` : ''}</section>
  <section class="papel pilha melhorias"><h2>Melhorias do clube</h2><p class="mudo">A melhoria vale na hora. Cada uma pode ser feita de novo depois de ${DINHEIRO.obra.espera} rodadas, custando mais.</p><h3>Estádio</h3><p>${f.lugares.toLocaleString('pt-BR')} lugares, ingresso a ${dinheiro(C.ingresso(c.div))}. O público cresce quando o time vai bem.</p>${publicoHtml(c)}${bt('ampliar', `Fazer mais ${DINHEIRO.obra.lugares.toLocaleString('pt-BR')} lugares: ${dinheiro(C.custoObra(c))}`, { off: C.esperaMelhoria(c, 'estadio') || C.custoObra(c) > f.caixa || f.lugares >= DINHEIRO.obra.max })}${faltaHtml(c, 'estadio')}${melhoriaHtml(c, 'medico')}${melhoriaHtml(c, 'academia', `Vale para todos os jogadores do time até ${ACADEMIA.ate} anos, com selo ou sem. O limite de cada um não muda.`)}${melhoriaHtml(c, 'treino')}${melhoriaHtml(c, 'museu')}</section>
  ${hallHtml(c)}<section class="papel pilha"><h2>Sua carreira</h2>${m.titulos.length ? m.titulos.map(t => `<p><b>${t.nome}</b>, ${t.ano}ª temporada, ${esc(t.clube)}</p>`).join('') : '<p class="mudo">Nenhum título ainda.</p>'}${m.historico.map(h => `<p>${h.ano}ª temporada: ${h.pos}º na Divisão ${h.div}, ${esc(h.clube)}</p>`).join('')}<p class="mudo">A diretoria espera algo perto do ${c.esperado}º lugar nesta temporada.</p>${C.garantido(m) ? `<p class="ok"><b>Seu cargo está garantido até o fim desta temporada</b>, porque você assumiu o time com ela em andamento.${c.div === 4 ? ' Mas os 4 últimos da Divisão 4 continuam fechando as portas.' : ''}</p>` : ''}</section>
  ${aresHtml()}</div>
  <section class="papel pilha extrato"><h2>Extrato</h2>${extratoHtml(c)}</section></div>`;
}

const SOBRE_REGRAS = 'O que cada selo faz, idade, contratos, dinheiro, demissão e o resto.';
// Os números vêm de regras.js, para o texto nunca ficar velho.
function verRegras() {
  const c = C.eu(m), $ = DINHEIRO, E = C.HALL.exige, K = CARREIRA, P = PARTIDA.capitao, V = EVOLUCAO, n = (v, d = 1) => v.toFixed(d).replace('.', ',');
  const etiqueta = (k, t) => `<span class="selo ${k}">${k === 'mundo' ? GLOBO : ICONE[k] || ''}${t}</span>`;
  const selos = [['mundo', 'Melhor do mundo'], ...Object.entries(SELO)].map(([k, t]) => [etiqueta(k, t), EXPLICA[k]]);
  const partes = [
    ['Selos', selos.map(([e, t]) => `${e}<br>${t}`)],
    ['Escalação e capitão', [
      `O capitão melhora o time todo depois dos ${PARTIDA.minutoCapitao} minutos. O bônus vai de ${pct(P.menor)} a ${pct(P.maior)} e cresce com os jogos dele pelo clube, até ${P.jogos}.`,
      'O botão "Escalar os melhores" põe os de maior força na sua formação e escolhe entre eles o capitão com mais jogos pelo clube e quem cobra melhor falta e pênalti.',
      `A chave ao lado de "Escalar os melhores" faz isso sozinha antes de cada rodada.`,
      `Fora das ${FORMACOES.length} formações do jogo, todos rendem ${pct(1 - PARTIDA.improviso)} menos.`,
      `São ${TROCAS.total} trocas por jogo, em até ${TROCAS.paradas} paradas. O intervalo não conta como parada.`,
      `Durante o jogo, o número ao lado da camisa é a nota até aquele minuto. Nela, uma assistência vale perto de metade de um gol. Pênalti e falta não têm assistência.`,
      `Machucado em campo joga com metade da força e pode piorar. Com ${AZAR.amarelosSuspende} cartões amarelos, o jogador fica 1 jogo suspenso.`]],
    ['Força, idade e aposentadoria', [
      `A cada ${V.rodadas} rodadas a força pode subir ou cair, pela nota nos jogos. Quem fica no banco cai um pouco.`,
      `Durante a temporada, a partir dos ${V.naoSobe} anos a força não sobe mais, dos ${V.cai} pode cair, e dos ${V.sempreCai} sempre cai.`,
      `A academia de jovens vale para todos os jogadores do time até ${ACADEMIA.ate} anos, com selo da base ou sem. Eles sobem mais rápido, mas o limite de cada um não muda.`,
      `Na virada, a força cai de ${V.virada[1][1]} a ${V.virada[1][2]} pontos desde os ${V.virada[1][0]} anos, e de ${V.virada[0][1]} a ${V.virada[0][2]} desde os ${V.virada[0][0]}. O preço vai caindo a cada ano depois dos ${DINHEIRO.idade[1][0]}.`,
      `Depois da rodada ${PARADA.rodada}, quem vai ter ${PARADA.idade} anos ou mais na próxima temporada pode avisar que quer parar. Você pode vender, ou convencer com ${pct(PARADA.aumento - 1)} a mais de salário por uma temporada. A chance cresce com a idade, e aos ${PARADA.naoFica} todos param.`]],
    ['Contratos e salários', [
      `O salário não muda durante a temporada. Na virada ou na renovação ele acompanha a força: sobe no máximo ${pct(SOBE_SALARIO - 1)} por temporada e pode cair à vontade.`,
      `O teto de salários é o da divisão em que o clube está. Hoje o seu é de ${dinheiro(limiteFolha(c))} por rodada.`,
      `Dá para passar até ${pct(MULTA.ate)} do teto, com multa por rodada de ${MULTA.vezes} vezes o que passou. Para contratar assim, precisa ter em caixa a multa de todas as rodadas que faltam na temporada.`,
      'Quem não renova vai a leilão no fim do contrato, e você não recebe por ele.']],
    ['Compra e venda', [
      `O elenco tem de ${ELENCO.min} a ${ELENCO.max} jogadores.`,
      'Em toda virada, 2 ou 3 garotos da base surgem com nome de craque, como Zidaninho, Wesley Zidane ou Pirlo Júnior. Eles vão ao leilão, nascem um pouco mais fortes, custam mais e têm mais chance de virar craque, mas sem garantia.',
      'Quem chega ou renova só pode ser vendido depois de uma temporada inteira.',
      `A venda paga ${pct($.venda)} do valor do jogador, ou ${pct(DA_BASE.venda)} se ele for da base. No último ano de contrato, paga metade disso, e no leilão você recebe metade do lance.`,
      `Jogador sem clube ou reserva do seu clube custa ${pct($.livre)} do valor, e em último ano de contrato, ${pct($.fimContrato)}. Com contrato, custa ${pct($.compra)}.`,
      `Até ${OFERTA.porAno} vezes por temporada, outro clube pode querer um dos seus titulares que mais se destacam, sempre por mais do que a venda paga na hora. Não vale para quem chegou ou renovou há menos de uma temporada, está no último ano de contrato, é da base ou tem mais de ${OFERTA.idade} anos. Você também pode pedir ${pct(OFERTA.pede.mais)} a mais, uma vez só: se o clube aceitar, a venda sai na hora; se não, a proposta acaba.`]],
    ['Dinheiro e estádio', [
      'A cota de TV é igual para todos da divisão. O público em casa cresce com a posição na tabela e com os lugares do estádio.',
      `No campeonato, o visitante recebe uma cota de ${pct($.visitante)} da bilheteria, e na copa, de ${pct($.visitanteCopa)}. Ela não sai do que o mandante ganha.`,
      `O patrocínio cresce ${pct($.patrocinioCresce.ano)} por temporada seguida no mesmo clube, até ${pct($.patrocinioCresce.max)}. Quem troca de clube recomeça.`,
      `Ao subir, o estádio chega de graça ao padrão da nova divisão: ${[4, 3, 2, 1].map(d => `${$.lugares[d].toLocaleString('pt-BR')} na ${d}`).join(', ')}. O que você ampliou é somado.`,
      `O empréstimo cobra ${pct($.juros)} de juros por rodada. Na sua divisão, o limite é ${dinheiro(C.limite(c))}. Se faltar caixa, ele é usado sozinho.`,
      `Depois dos jogos pode acontecer algo que dá ou tira dinheiro. Do 1º ao ${$.acaso.cima}º lugar é mais comum pagar, e do ${21 - $.acaso.baixo}º ao 20º, receber. Depois de um acontecimento, são pelo menos ${$.acaso.descanso} rodadas sem outro, e no máximo ${$.acaso.contas} contas sem escolha por temporada.`]],
    ['Demissão e convites', [
      `Nas rodadas ${K.desde} e ${K.desde * 2}, a diretoria avisa quem está do ${K.pessimo}º lugar para baixo e bem abaixo do que ela esperava.`,
      `Quem já foi avisado e continua assim na rodada ${K.demite} é demitido. No fim da temporada, quem termina assim também é.`,
      `São demitidos também os que passam ${$.vermelho} rodadas seguidas no vermelho com o empréstimo no limite.`,
      'Os 4 últimos da Divisão 4 fecham as portas. Quem perde o clube sempre recebe convite de outro.',
      'A barra de Moral mostra como você está com a diretoria: a posição na tabela contra a que ela esperava, os últimos 5 jogos e as rodadas no vermelho. No "Mal", o emprego pode estar em risco. Ela só mostra, não muda nada no jogo.',
      'Quem faz um trabalho muito acima do esperado pode receber convite de um time da divisão de cima, sempre com elenco mais forte que o seu.',
      `Na aba Clube, "Procurar novos ares" traz, uma vez por temporada, ofertas de times com até ${ARES.forca} pontos de força média de diferença. Da divisão de cima, só a partir da rodada ${ARES.desde} e para quem terminou ${ARES.casa} temporadas seguidas no clube. Não vale com dívida nem com o cargo em risco.`]],
    ['Hall da fama', [
      `Pelo menos ${E.temporadas} temporadas, ${E.jogos} jogos e ${E.titulos} títulos pelo clube.`,
      `Atacante: nota média ${n(E.nota.A)} e ${n(E.A, 2)} gol por jogo. Meia: nota ${n(E.nota.M)} e ${n(E.M, 2)} gol por jogo.`,
      `Defensor e goleiro: nota média ${n(E.nota.D)} e ${pct(E.D)} dos jogos sem sofrer gol.`]],
  ];
  abrir(`<div class="lado entre"><h2>Regras</h2>${bt('fechar', 'Fechar')}</div><div class="regras">${partes.map(([t, l]) => `<details name="regras"><summary>${t}</summary><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul></details>`).join('')}</div>`);
}
function abaOpcoes() {
  if (!sala) return `<section class="papel pilha"><h2>Opções</h2><p>Sua carreira fica salva neste navegador. Para seguir depois, toque em Continuar na tela inicial.</p><div>${bt('sair', 'Voltar ao menu', { classe: 'sair' })}</div><h3>Código de jogadores</h3><p>${temBase ? 'Busca a lista mais nova de jogadores e de empresas.' : 'Libera os jogadores reais para as próximas carreiras.'} Sua carreira continua igual.</p><div>${bt('codigo', 'Atualizar código')}</div><h3>Regras</h3><p>${SOBRE_REGRAS}</p><div>${bt('regras', 'Ver as regras')}</div></section>`;
  return `<div class="duas"><section class="papel pilha">${placarHtml()}</section><section class="papel pilha"><h2>Sala ${esc(sala.S.codigo)}</h2>${velozSala()}<h3>Regras</h3><p>${SOBRE_REGRAS}</p><div>${bt('regras', 'Ver as regras')}</div>${sala.S.real ? `<h3>Jogadores e escudos</h3><p>Os jogadores já vêm atualizados. Se faltar algum escudo, busque aqui, sem código.</p><div>${bt('escudosSala', 'Atualizar escudos')}</div>` : ''}<h3>Sair</h3><p>Seu time e seu lugar ficam guardados. Para voltar, abra a sala de novo na tela inicial, neste navegador.</p><div class="lado">${bt('sair', 'Voltar ao menu')}${bt('sairPartida', 'Sair da partida', { classe: 'sair' })}</div><p class="mudo">Ao voltar ao menu, a sala ainda espera por você por cerca de 1 minuto. Ao sair da partida, ela segue na hora sem você.</p></section></div>`;
}

/* ---------- partida ---------- */
// Um grupo por divisão (ou por copa), com o jogo da pessoa em cima no grupo dela.
function agrupar(data, feitos, g) {
  const grupos = []; for (const f of feitos) { const k = data.copa ? f.copa : f.div - 1; (grupos[k] ||= { k, nome: data.copa ? COPA[k] : `Divisão ${k + 1}`, jogos: [] }).jogos[f === g ? 'unshift' : 'push'](f); }
  return grupos;
}
function comecarJogo() {
  const c = C.eu(m), ck = C.conferirTime(c); if (ck.trava) return avisar(ck.trava);
  const data = proximaData(m), feitos = data.jogos.map(g => ({ ...g, p: criarJogo(m, clubeDe(m, g.a), clubeDe(m, g.b), data.copa) }));
  const g = feitos.find(g => g.a === c.id || g.b === c.id), lado = g.a === c.id ? 0 : 1;
  const nomes = new Map(); for (const f of feitos) for (const id of [f.a, f.b]) for (const j of clubeDe(m, id).elenco) nomes.set(j.id, j.nome);
  const grupos = agrupar(data, feitos, g);
  jogo = { data, feitos, g, lado, eu: Object.assign(g.p.lados[lado], { pergunta: true }), nomes, veloz: jogo?.veloz || 1, parado: false, painel: false, fez: new Map(), grupos: grupos.filter(Boolean) };
  sel = null; m.avisos = []; scrollTo(0, 0); telaJogo(); andar();
}
let tJogo;
function andar() { clearTimeout(tJogo); if (jogo && !jogo.parado && !pergunta) tJogo = setTimeout(tique, 30000 / 45 / jogo.veloz); }
// A tela é refeita a cada minuto. Com o dedo no botão ela espera, senão o toque se perde no 4x.
let apertou = 0;
document.addEventListener('pointerdown', () => { apertou = Date.now(); });
for (const e of ['pointerup', 'pointercancel']) document.addEventListener(e, () => setTimeout(() => { apertou = 0; }));
function tique() {
  if (Date.now() - apertou < 800) { tJogo = setTimeout(tique, 40); return; }
  const J = jogo, p = J.g.p, antes = p.lances.length;
  passar(J);
  const novos = p.lances.slice(antes), eu = J.lado;
  const fim = p.minuto >= 90;
  if (p.minuto === 45 || fim) J.parado = true;
  if (p.minuto === 45) J.painel = true;
  J.fila = novos.filter(l => l.lado === eu && ((l.tipo === 'penalti' && p.espera === eu) || (l.tipo === 'lesao' && !fim)));
  telaJogo(); seguinte();
}
function passar(J) { for (const f of J.feitos) comGol(J, f, () => minuto(f.p)); }
function comGol(J, f, faz) { const a = f.p.lances.length; faz(); const gol = f.p.lances.slice(a).findLast(l => l.tipo === 'gol'); if (gol) J.fez.set(f, gol); }

/* as janelas do meio do jogo: quem bate o pênalti e quem entra no lugar do machucado */
let pergunta = null; // { l: o lance, prazo: só na sala }
// Jogo sozinho: uma de cada vez, com a partida parada, e depois a bola volta a rolar.
function seguinte() { pergunta = null; const l = jogo.fila?.shift(); if (l && !perguntar(l)) return seguinte(); if (!l) andar(); }
function fecharPergunta() { pergunta = null; fechar(); if (!sala) { telaJogo(); seguinte(); } }
const quemE = id => C.eu(m).elenco.find(j => j.id === id);
const linhaPergunta = (a, j, n, nota) => `<button class="linha" data-a="${a}" data-v="${j.id}"><span class="pos ${j.pos}">${j.pos}</span><span>${bandeira(j.nac)}<b>${esc(j.nome)}</b>${selo(j)}<small>${nota}</small></span><span class="p"></span><span class="f">${n}</span></button>`;
// Devolve se abriu a janela.
function perguntar(l) {
  const J = jogo, relogio = l.prazo ? '<div class="prazo"><i></i></div>' : '';
  if (l.tipo === 'penalti') {
    const p = quemE(l.id), outros = l.podem.map(quemE).filter(j => j && j !== p).sort((a, b) => b.penalti - a.penalti || b.forca - a.forca); if (!p) return false;
    pergunta = { l }; abrir(`<h2>Pênalti para você!</h2>${relogio}<p>Quem bate? O número é a qualidade de cada um na cobrança.</p>${bt('bater', `${esc(p.nome)} bate: ${p.penalti}`, { v: p.id, classe: 'go' })}<p class="mudo">É o seu cobrador${l.prazo ? ', e bate se o tempo acabar' : ''}. Força ${p.forca}.</p><div class="lista">${outros.map(j => linhaPergunta('bater', j, j.penalti, `Força ${j.forca}`)).join('')}</div>`);
    return true;
  }
  const j = quemE(l.id), e = J.eu, nome = esc(j.nome), min = J.g.p.minuto; if (!e.campo.some(c => c.j.id === l.id)) return false;
  const banco = e.banco.filter(x => (x.pos === 'G') === (j.pos === 'G')).sort((a, b) => !!a.lesao - !!b.lesao || (b.pos === j.pos) - (a.pos === j.pos) || b.forca - a.forca), melhor = banco[0];
  const semTroca = e.trocas >= TROCAS.total ? 'acabaram as trocas' : min !== 45 && e.ultimaParada !== min && e.paradas >= TROCAS.paradas ? 'acabaram as paradas' : !melhor ? 'não há reserva para o lugar' : '';
  if (semTroca) { avisar(`${j.nome} se machucou e continua em campo: ${semTroca}`); return false; }
  const n = J.eu.campo.length, f = x => { const c = e.campo.map(c => (c.j.id === l.id ? { j: x } : c)), v = formacaoDe(c); return n === 11 && !FORMACOES.includes(v) ? `o time fica no ${v} e rende menos` : `o time vai para o ${v}`; };
  const nota = x => [`${POSICAO[x.pos]}`, x.lesao ? 'também machucado' : '', x.pos !== j.pos ? f(x) : ''].filter(Boolean).join(', ');
  pergunta = { l }; abrir(`<h2>${nome} se machucou</h2>${relogio}<p>${POSICAO[j.pos]}, força ${j.forca}. ${l.rodadas ? `Deve ficar ${l.rodadas} jogo${l.rodadas > 1 ? 's' : ''} fora. ` : ''}Quem entra? Restam ${TROCAS.total - e.trocas} trocas.</p>${bt('entra', `Entra ${esc(melhor.nome)}: ${melhor.forca}`, { v: melhor.id, classe: 'go' })}<p class="mudo">${nota(melhor)}${l.prazo && melhor.pos === j.pos && !melhor.lesao ? '. Entra sozinho se o tempo acabar' : ''}.</p><div class="lista">${banco.slice(1).map(x => linhaPergunta('entra', x, x.forca, nota(x))).join('')}</div><div>${bt('sacrificio', `Deixar ${nome} em campo`, { classe: 'mal' })}<p class="mudo">Ele joga com metade da força e pode piorar.</p></div>`);
  return true;
}
const FRASE = {
  penalti: () => 'Pênalti!',
  gol: (n, l, N) => `Gol de ${n}${l.de === 'penalti' ? ', de pênalti' : l.de === 'falta' ? ', de falta' : ''}${l.passe && N.get(l.passe) ? `, passe de ${N.get(l.passe)}` : ''}!`,
  perdeu: (n, l) => (l.de === 'penalti' ? `${n} perde o pênalti` : l.de === 'falta' ? `${n} cobra a falta, e o goleiro pega` : [`${n} chuta para fora`, `Defesa no chute de ${n}`, `${n} acerta a trave`][l.minuto % 3]),
  amarelo: n => `🟨 Amarelo para ${n}`, vermelho: n => `🟥 ${n} é expulso`, lesao: n => `✚ ${n} se machuca`,
  troca: (n, l, N) => `Entra ${n}, sai ${N.get(l.sai)}`,
};
// Na copa da sala, quem já caiu acompanha o quadro dos outros.
const quadroHtml = (J, linhaJogo) => `<div class="quadro n${J.grupos.length}">${J.grupos.map(G => `<section class="papel ${J.g && G.jogos[0] === J.g ? 'minha' : ''}"><h2>${G.nome}</h2><div class="outros">${G.jogos.map(linhaJogo).join('')}</div></section>`).join('')}</div>`;
// A posição é a de antes da rodada, como no placar de cima. Na sala, embaixo do time de cada pessoa vai o nome dela.
const linhaDe = (J, min) => {
  const pos = new Map(); for (const d of [1, 2, 3, 4]) classificar(divisao(m, d)).forEach((c, i) => { if (c.t.j) pos.set(c.id, `${i + 1}º`); });
  const nome = (c, fora) => { const n = `<i>${pos.get(c.id) || ''}</i>`; return `<button class="nome" style="--l:${largura(c.nome)}" data-a="clube" data-v="${c.id}" title="Ver o plantel">${fora ? '' : n}<span>${esc(c.nome)}</span>${fora ? n : ''}</button>`; };
  const tecnico = c => (sala && c.humano ? `<b class="tec" title="Técnico: ${esc(nomeTecnico(c))}">${esc(nomeTecnico(c))}</b>` : '<b></b>');
  return f => {
    const x = J.fez.get(f), [a, b] = [f.a, f.b].map(id => clubeDe(m, id));
    return `<div class="outro ${f === J.g ? 'eu' : amigo(a) || amigo(b) ? 'doAmigo' : ''} ${x && min - x.minuto < 3 ? 'fez' : ''}" ${doisLados(a, b)}>${nome(a)}${escudo(a)}<span class="num">${f.p.lados[0].gols} x ${f.p.lados[1].gols}</span>${escudo(b)}${nome(b, true)}<div class="pe">${tecnico(a)}<small>${x ? `${x.minuto}' ${x.tipo === 'penalti' ? 'Pênalti!' : esc(J.nomes.get(x.id))}` : ''}</small>${tecnico(b)}</div></div>`;
  };
};
const botoesVeloz = agora => `<span class="veloz" role="group" aria-label="Velocidade">${[1, 2, 4].map(v => bt('veloz', `${v}x`, { v, on: agora === v })).join('')}</span>`;
// Na sala a velocidade é uma só: quem abriu muda, os outros veem qual está valendo.
const velozNaSala = () => { const S = sala.S; return S.dono === S.eu ? botoesVeloz(S.veloz) : `<span class="velozVe">Velocidade ${S.veloz}x</span>`; };
// Largura do nome na letra da lista, em "em": o estilo usa para encolher os compridos.
const larguras = new Map(), pincel = document.createElement('canvas').getContext('2d');
document.fonts?.addEventListener('loadingdone', () => larguras.clear());
const largura = nome => { if (!larguras.has(nome)) { pincel.font = "600 100px 'Barlow Condensed',system-ui,sans-serif"; larguras.set(nome, (pincel.measureText(nome).width / 100 + 0.1).toFixed(2)); } return larguras.get(nome); };
const doPlacar = c => `${escudo(c)}<button class="nome" data-a="clube" data-v="${c.id}" title="Ver o plantel">${esc(c.nome)}</button>`;
/* mudar a formação no meio do jogo: o jogo propõe quem sai e quem entra, a pessoa ajusta no campo e confirma tudo de uma vez */
const posDe = id => C.eu(m).elenco.find(j => j.id === id)?.pos;
function conferirPlano(J, min) {
  if (!J.painel || min >= 90) plano = null; if (!plano) return;
  const n = planejar(J.eu, plano.formacao, min), pos = l => l.map(posDe).sort().join(), vale = pos(n.sai) === pos(plano.sai) && pos(n.entra) === pos(plano.entra) && plano.sai.every(id => J.eu.campo.some(c => c.j.id === id)) && plano.entra.every(id => J.eu.banco.some(j => j.id === id));
  if (n.motivo || n.atual) { if (n.motivo) avisar(`Não dá mais para ir ao ${plano.formacao}: ${n.motivo}`); plano = null; } else if (!vale) plano = n;
}
function ajustarPlano(id) {
  const l = plano.sai.includes(id) || plano.entra.includes(id) ? null : jogo.eu.campo.some(c => c.j.id === id) ? plano.sai : plano.entra, k = l ? l.findIndex(x => posDe(x) === posDe(id)) : -1;
  if (k >= 0) { l.splice(k, 1); l.push(id); }
}
const paresDoPlano = () => plano.sai.map((id, k) => [id, plano.entra[k]]);
function escolherFormacao(f) { const n = planejar(jogo.eu, f, jogo.g.p.minuto); sel = null; plano = n.motivo || n.atual || plano?.formacao === f ? null : n; }
function formacoesHtml(J, min, meio) {
  if (plano) {
    const nomes = l => l.map(id => esc(J.nomes.get(id))).join(', ').replace(/, ([^,]*)$/, ' e $1'), n = plano.sai.length;
    return `<div class="plano pilha"><h3>Mudar para o ${plano.alvo}</h3><p><b class="sai">${n > 1 ? 'Saem' : 'Sai'}</b> ${nomes(plano.sai)}.<br><b class="entra">Entra${n > 1 ? 'm' : ''}</b> ${nomes(plano.entra)}.</p><p class="mudo">Quer outro? Toque nele no campo ou no banco.</p><div class="lado">${bt('confirmarPlano', `Confirmar ${n} troca${n > 1 ? 's' : ''}${meio || J.eu.ultimaParada === min ? '' : ', 1 parada'}`, { classe: 'go' })}${bt('largarPlano', 'Cancelar')}</div></div>`;
  }
  return `<div><h3>Formação, só neste jogo</h3><div class="formas">${FORMACOES.map(f => { const n = planejar(J.eu, f, min); return `<button data-a="formar" data-v="${f}" aria-pressed="${!!n.atual}" ${n.motivo || n.atual ? 'disabled' : ''}><b>${f}</b><small>${n.atual ? 'em campo' : n.motivo || `${n.sai.length} troca${n.sai.length > 1 ? 's' : ''}`}</small></button>`; }).join('')}</div>${J.eu.campo.length < 11 ? '<p class="mudo">Com um a menos, a formação perde uma vaga, de preferência no ataque.</p>' : ''}</div>`;
}
// Em cima do placar: a rodada, ou a copa com a fase, e o minuto.
function relogioHtml(J, tempo) {
  const k = J.g?.copa ?? 0, qual = J.data.copa ? `${J.g ? COPA[k] : 'Copas'}, ${m.copas[k].previa ? 'prévia' : faseCopa(k, 1, 2 * J.feitos.filter(f => f.copa === k).length)}` : `Rodada ${J.data.rodada + 1} de ${RODADAS}`;
  return `<div class="relogio"><span>${qual}</span> · ${tempo}</div>`;
}
// O time do adversário em campo, só para olhar.
function rivalHtml(l, c) {
  if (!l.campo?.length) return '';
  const um = ({ j, amarelo, ferido }) => { const marca = [l.capitao === j.id ? 'C' : '', amarelo ? '🟨' : '', ferido ? '✚' : ''].filter(Boolean).join(' '); return `<div class="camisa"><div class="peito"><u><i ${cor(c)}>${j.numero || ''}</i></u>${feitosDe(j, 1 - jogo.lado).html}</div>${nomeCamisa(j.nome, j.astro)}<em>${j.forca} ${marca}</em></div>`; };
  return `<section class="papel pilha rival"><div class="lado entre">${faixa(c)}<h2>${formacaoDe(l.campo)}</h2></div><div class="campo">${['A', 'M', 'D', 'G'].map(p => `<div class="fila">${l.campo.filter(x => x.j.pos === p).map(um).join('')}</div>`).join('')}</div></section>`;
}
function telaJogo() {
  conferirPlano(jogo, jogo.g.p.minuto);
  const J = jogo, p = J.g.p, [a, b] = [J.g.a, J.g.b].map(id => clubeDe(m, id)), l = J.eu, c = C.eu(m), fim = p.minuto >= 90, meio = p.minuto === 45 && J.parado;
  const frase = x => `${x.tipo === 'gol' || x.tipo === 'penalti' ? faixa(x.lado ? b : a) + ' ' : `<span class="doTime" title="${esc((x.lado ? b : a).nome)}">${escudo(x.lado ? b : a)}</span>`}${esc(FRASE[x.tipo](J.nomes.get(x.id), x, J.nomes))}`, ultimo = p.lances.at(-1);
  const lances = `<section class="papel"><h2>Lances do seu jogo</h2><ol class="lances">${[...p.lances].reverse().map(x => `<li class="${x.tipo}"><span class="num">${x.minuto}'</span><span>${frase(x)}</span></li>`).join('') || '<li><span></span><span class="mudo">A bola está rolando.</span></li>'}</ol></section>`;
  const rolou = $('.lances')?.scrollTop || 0;
  app.innerHTML = `<div class="pilha rodada"><section class="placar vivo">${relogioHtml(J, fim ? 'Fim de jogo' : meio ? 'Intervalo' : `${p.minuto}'`)}<div class="linhaP" ${doisLados(a, b)}><div class="lugar">${doPlacar(a)}<small>${lugarNaTabela(a, J.data.copa)}</small></div><div class="gols">${p.lados[0].gols} x ${p.lados[1].gols}</div><div class="lugar">${doPlacar(b)}<small>${lugarNaTabela(b, J.data.copa)}</small></div></div><div class="tempo"><i style="width:${p.minuto / 0.9}%"></i></div><p class="ultimo">${ultimo ? `${ultimo.minuto}' ${frase(ultimo)}` : 'A bola está rolando.'}</p>
  <div class="lado" style="justify-content:center">${sala ? `${meio ? botaoPronto('Começar o 2º tempo') : ''}${fim ? '' : velozNaSala()}${fim ? '' : bt('mexer', 'Mexer<span class="some"> no time</span>', { on: J.painel })}` : fim ? bt('fimJogo', 'Continuar', { classe: 'go' }) : `${bt('pausa', J.parado ? (p.minuto === 45 ? 'Começar o 2º tempo' : 'Voltar ao jogo') : 'Pausar', { classe: J.parado ? 'go' : '' })}${botoesVeloz(J.veloz)}${bt('mexer', 'Mexer<span class="some"> no time</span>', { on: J.painel })}${bt('pular', 'Ir ao fim')}`}</div></section>
  ${J.painel && !fim ? `<div class="duas"><section class="papel pilha"><div class="lado entre"><h2>${formacaoDe(l.campo)}</h2><span>${TROCAS.total - l.trocas} trocas, ${TROCAS.paradas - l.paradas} paradas</span></div>${l.campo.length === 11 && !FORMACOES.includes(formacaoDe(l.campo)) ? '<p class="ruim">Essa não é uma das oito formações: todos rendem menos.</p>' : ''}<div class="lado">${Object.entries(POSTURA).map(([k, v]) => bt('postura', v, { v: k, on: l.postura === k })).join('')}</div>${formacoesHtml(J, p.minuto, meio)}${plano ? '' : `<p class="mudo">${sel ? 'Agora toque em quem entra ou sai.' : 'Para trocar, toque em um jogador do campo e em um do banco.'}${meio ? ' No intervalo, a troca não gasta parada.' : ''}</p>`}${campoHtml(l.campo, c, { modo: 'jogo', banco: l.banco })}</section><div class="pilha">${lances}${rivalHtml(p.lados[1 - J.lado], J.lado ? a : b)}</div></div>` : ''}
  ${J.painel && !fim ? quadroHtml(J, linhaDe(J, p.minuto)) : J.data.copa ? `<div class="diaCopa">${quadroHtml(J, linhaDe(J, p.minuto))}${lances}</div>` : quadroHtml(J, linhaDe(J, p.minuto)) + lances}</div>`;
  const ol = $('.lances'); if (ol) ol.scrollTop = rolou;
}

/* ---------- depois do jogo ---------- */
function terminarJogo() {
  const J = jogo, c = C.eu(m), { g, data } = J, p = g.p;
  const pos = d => classificar(divisao(m, c.div)).indexOf(c) + 1;
  const reviu = fecharData(m, data, J.feitos), caixa = C.fecharCaixa(m, data, g);
  C.prepararTime(c);
  const R = { a: g.a, b: g.b, gols: p.lados.map(l => l.gols), penaltis: p.penaltis || null, cobrancas: p.cobrancas, copa: data.copa, itens: caixa.itens, total: caixa.total, coberto: caixa.coberto, notas: notasDoJogo(p), pos: pos() };
  if (data.copa) R.passou = g.passou === c.id, R.titulo = R.passou && m.copas[g.copa].vivos.length === 1;
  else {
    if (reviu) R.mudou = c.elenco.filter(j => j.mudou).map(j => ({ nome: j.nome, d: j.mudou, forca: j.forca })).sort((a, b) => b.d - a.d);
    R.acaso = C.acaso(m); m.proposta = C.avaliar(m); if (!R.acaso && !m.proposta) R.oferta = C.proposta(m);
  }
  jogo = { veloz: J.veloz }; sel = null; m.resumo = R; m.passo = 'resumo'; guardar(); desenhar(true);
}
// Na sala, a virada do ano vem antes desta tela: o adversário do último jogo pode já ter fechado as portas.
const SUMIU = { nome: 'Clube que fechou', cores: ['#3a3f4a', '#ffffff'] };
// A disputa da copa passa cobrança por cobrança, rápido. O resto da tela espera, para não contar o fim antes.
const COBRANCA = 350; let disputa = null;
function passarDisputa(R) {
  const chave = `${m.ano} ${m.rodada} ${R.a} ${R.b} ${R.cobrancas.length}`, parado = matchMedia('(prefers-reduced-motion:reduce)').matches;
  if (disputa?.chave !== chave) disputa = { chave, inicio: parado ? 0 : Date.now() };
  clearTimeout(disputa.relogio);
  const n = Math.min(R.cobrancas.length, Math.floor((Date.now() - disputa.inicio) / COBRANCA)), acabou = n === R.cobrancas.length, l = R.cobrancas.slice(0, n), e = $('#cobrancas');
  if (!e) return;
  const lado = i => `<ol>${l.filter(x => x[0] === i).map(([, nome, fez]) => `<li class="${fez ? 'fez' : 'perdeu'}"><b>${fez ? '✓' : '✕'}</b><span>${esc(nome)}</span><span class="so">${fez ? 'fez' : 'errou'}</span></li>`).join('')}</ol>`;
  $('#pens').textContent = `Pênaltis: ${[0, 1].map(i => l.filter(x => x[0] === i && x[2]).length).join(' x ')}`;
  e.innerHTML = `${lado(0)}${lado(1)}${acabou ? '' : bt('fimDisputa', 'Ver o resultado')}`;
  e.closest('.pilha').classList.toggle('disputando', !acabou);
  if (!acabou) disputa.relogio = setTimeout(() => { if (m?.passo === 'resumo' && m.resumo?.cobrancas) passarDisputa(m.resumo); }, COBRANCA - (Date.now() - disputa.inicio) % COBRANCA + 5);
}
// Um clube quer um dos seus titulares. Depois da resposta, fica só a frase com o que aconteceu.
function ofertaHtml(P, c) {
  const j = c.elenco.find(j => j.id === P.id), k = clubeDe(m, P.clube);
  if (P.fim || !j || !k) return `<section class="papel pilha"><h2>${esc(P.diz || 'O clube desistiu do negócio.')}</h2></section>`;
  return `<section class="papel pilha oferta"><h2>Querem comprar ${esc(j.nome)}</h2><p>${faixa(k)} <span class="mudo">Divisão ${k.div}</span></p><div class="lista">${linha(j, { a: 'jogador', extra: contrato(j) })}</div>
  <dl class="valores"><div><dt>Proposta</dt><dd class="ok">${dinheiro(P.v)}</dd></div><div><dt>Venda agora</dt><dd>${dinheiro(C.preco(j, 'venda'))}</dd></div>${j.pago ? `<div><dt>Você pagou</dt><dd>${dinheiro(j.pago)}</dd></div>` : ''}</dl>
  <div class="lado">${bt('oferta', `Vender por ${dinheiro(P.v)}`, { v: 'aceitar', classe: 'go' })}${bt('oferta', `Pedir ${dinheiro(C.pedido(P))}`, { v: 'pedir' })}${bt('oferta', 'Recusar', { v: 'recusar' })}</div><p class="mudo">Se pedir mais, o clube aceita e a venda sai na hora, ou rejeita e a proposta acaba.</p></section>`;
}
function resumo() {
  const R = m.resumo, [a, b] = [R.a, R.b].map(id => clubeDe(m, id) || R.times?.find(c => c.id === id) || SUMIU), c = C.eu(m);
  app.innerHTML = `${topo()}<div class="pilha"><section class="placar"><div class="linhaP" ${doisLados(a, b)}><div class="lugar">${escudo(a)}<b class="nome">${esc(a.nome)}</b></div><div class="gols">${R.gols[0]} x ${R.gols[1]}</div><div class="lugar">${escudo(b)}<b class="nome">${esc(b.nome)}</b></div></div>${R.penaltis ? `<div class="relogio" id="pens">Pênaltis: ${R.penaltis[0]} x ${R.penaltis[1]}</div>` : ''}${R.cobrancas ? '<div class="cobrancas" id="cobrancas"></div>' : ''}${R.copa ? `<h2>${R.titulo ? 'Você é campeão da copa!' : R.passou ? 'Você passou de fase' : 'Você está fora da copa'}</h2>` : `<h2>Você está em ${R.pos}º lugar</h2>`}</section>
  ${R.acaso ? `<section class="papel pilha"><h2>${esc(R.acaso.texto)}</h2><div class="lado">${R.acaso.opcoes.map((o, i) => bt('acaso', `${o.nome}${o.caixa ? ` (${o.caixa > 0 ? '+' : ''}${conta(o.caixa)})` : ''}${o.forca ? `, força ${o.forca[1] > 0 ? '+' : ''}${o.forca[1]}` : ''}${o.fora ? ' (fica 1 jogo fora)' : ''}`, { v: i })).join('')}</div></section>` : ''}
  ${R.oferta ? ofertaHtml(R.oferta, c) : ''}
  <div class="duas"><section class="papel"><h2>Dinheiro</h2><table><tbody>${R.itens.map(i => `<tr><td>${esc(i.texto)}</td><td></td><td class="${i.v < 0 ? 'ruim' : 'ok'}">${dinheiro(i.v)}</td></tr>`).join('')}<tr><td><b>${R.total < 0 ? 'Prejuízo' : 'Lucro'} da rodada</b></td><td></td><td class="${R.total < 0 ? 'ruim' : 'ok'}"><b>${dinheiro(R.total)}</b></td></tr>${R.coberto ? `<tr><td>Coberto pelo empréstimo</td><td></td><td class="ruim">${dinheiro(R.coberto)}</td></tr>` : ''}</tbody></table>${R.coberto ? `<p class="ruim">Faltou caixa, e o banco cobriu. Você deve ${dinheiro(c.fin.divida)} de um limite de ${dinheiro(C.limite(c))}.</p>` : ''}</section>
  ${R.mudou ? `<section class="papel"><h2>Quem mudou de força</h2>${R.mudou.length ? `<table><tbody>${R.mudou.map(j => `<tr><td>${esc(j.nome)}</td><td class="num ${j.d > 0 ? 'ok' : 'ruim'}">${j.d > 0 ? '+' : ''}${j.d}</td><td class="num">${j.forca}</td></tr>`).join('')}</tbody></table>` : '<p>Ninguém mudou desta vez.</p>'}</section>` : ''}</div>
  <div>${bt('seguir', 'Continuar', { classe: 'go', off: R.acaso || (R.oferta && !R.oferta.fim) })}</div>
  ${R.notas ? notasDaPartida(R, [a, b]) : ''}</div>`;
  if (R.cobrancas) passarDisputa(R);
}

// Os dois times lado a lado, com o melhor em campo marcado.
function notasDaPartida(R, times) {
  const melhor = R.notas.flat().sort((a, b) => b.nota - a.nota || b.gols - a.gols)[0]; if (!melhor) return '';
  return `<section class="papel pilha"><div class="lado entre"><h2>Notas da partida</h2><span class="mudo">Melhor em campo: <b>${esc(melhor.nome)}</b>, ${notaTxt(melhor.nota)}</span></div><div class="notas">${R.notas.map((l, i) => `<div${times[i].id === m.humano ? ' class="meu"' : ''}><h3>${faixa(times[i])}</h3>${l.map(x => `<div class="n${x === melhor ? ' melhor' : ''}"><span class="pos ${x.pos}">${x.pos}</span><span>${esc(x.nome)}${x.reserva ? ' <small class="mudo">entrou depois</small>' : ''}</span><b class="g">${[x.gols && `${x.gols} gol${x.gols > 1 ? 's' : ''}`, x.passes && `${x.passes} passe${x.passes > 1 ? 's' : ''}`].filter(Boolean).join('<br>')}</b>${chip(x.nota, 'Nota na partida')}</div>`).join('')}</div>`).join('')}</div></section>`;
}

// Decide a próxima tela depois de um jogo, de uma proposta ou de um leilão.
function seguir() {
  m.resumo = null; aba = 'time';
  if (m.proposta) { m.passo = 'proposta'; return; }
  for (let d; (d = proximaData(m)) && d.copa && !meuJogo(d);) fecharData(m, d, d.jogos.map(g => { const p = criarJogo(m, clubeDe(m, g.a), clubeDe(m, g.b), true); while (minuto(p)); return { ...g, p }; }));
  C.prepararTime(C.eu(m));
  if (m.rodada === MEIO && m.meio !== m.ano) { m.meio = m.ano; m.pool = C.poolMeio(m); m.fimPool = false; m.passo = 'leilao'; marcados.clear(); return; }
  if (!proximaData(m)) { m.fimAno = C.encerrarAno(m); m.passo = 'fim'; return; }
  m.passo = 'escritorio';
}

// Os mesmos campos em todos os clubes, na mesma ordem, para comparar lado a lado.
// O que importa saber de um clube antes de assumir. No meio do ano, a tabela de agora; na virada, como ele terminou.
function fichaDe(c) {
  const f = C.finDe(c), l = classificar(divisao(m, c.div)), i = l.indexOf(c), corre = c.t.j && m.rodada < RODADAS && !m.fimAno, s = c.t.gp - c.t.gc, d = (t, v, k = '') => `<div class="${k}"><dt>${t}</dt><dd>${v}</dd></div>`;
  const zona = i > 15 ? `${l[15].t.pts - c.t.pts} ponto${l[15].t.pts - c.t.pts === 1 ? '' : 's'} para sair` : `${c.t.pts - l[16].t.pts} ponto${c.t.pts - l[16].t.pts === 1 ? '' : 's'} acima`;
  return `<dl>${corre ? d(`Posição na Divisão ${c.div}`, `${i + 1}º de 20`) + d('Campanha', `${c.t.pts} pontos em ${c.t.j} jogos`) + d('Vitórias, empates, derrotas', `${c.t.v}, ${c.t.e}, ${c.t.d}`) + d('Saldo de gols', `${s > 0 ? '+' : ''}${s}`) + d('Zona de queda', `<span class="${i > 15 ? 'ruim' : ''}">${zona}</span>`, 'larga') : d('Vai jogar a', `Divisão ${c.div}`) + d('Última temporada', c.fim ? `${c.fim.pos}º na Divisão ${c.fim.div}` : 'Não disputou')}
  ${d('Força média', `${Math.round(nivel(c))}, ${[...l].sort((a, b) => nivel(b) - nivel(a)).indexOf(c) + 1}ª de 20`)}${d('Caixa', conta(f.caixa))}${d('Dívida', f.divida ? `<span class="ruim">${dinheiro(f.divida)}</span>` : 'Nenhuma')}${d('Estádio', `${f.lugares.toLocaleString('pt-BR')} lugares`)}${d('Elenco', `${c.elenco.length} jogadores`)}${d('Idade média', `${Math.round(c.elenco.reduce((s, j) => s + j.idade, 0) / c.elenco.length)} anos`)}${d('Salários / teto', `${dinheiro(folha(c.elenco))} / ${dinheiro(limiteFolha(c))}`, 'larga')}</dl>
  <div class="bons"><h3>Melhores jogadores</h3><div class="lista">${[...c.elenco].sort((a, b) => b.forca - a.forca).slice(0, 3).map(j => linha(j, { a: '', extra: contrato(j) })).join('')}</div></div>`;
}
function proposta() {
  const P = m.proposta, demitido = P.tipo === 'demitido', atual = m.humano && C.eu(m);
  const cartoes = P.ofertas.map(id => { const c = clubeDe(m, id); return `<section class="pilha"><h2>${faixa(c)}</h2>${fichaDe(c)}${bt('aceitar', 'Assumir este time', { v: id, classe: 'go' })}${bt('clube', 'Ver elenco inteiro', { v: id })}</section>`; });
  if (!demitido) cartoes.push(`<section class="pilha"><h2>${faixa(atual)} <small class="mudo">seu time hoje</small></h2>${fichaDe(atual)}${bt('recusar', `Ficar no ${esc(atual.nome)}`)}${bt('clube', 'Ver elenco inteiro', { v: atual.id })}</section>`);
  app.innerHTML = `<div class="papel pilha"><h1>${demitido ? 'Você foi demitido' : P.tipo === 'ares' ? 'Novos ares' : 'Você recebeu um convite'}</h1><p>${demitido ? `${P.motivo} ${P.ofertas.length > 1 ? 'Estes clubes querem você como técnico. Compare e escolha um para continuar.' : 'Este clube quer você como técnico.'}` : P.tipo === 'ares' ? `${P.ofertas.length > 1 ? 'Estes times, parecidos com o seu, aceitam' : 'Este time, parecido com o seu, aceita'} você como técnico. Se trocar, ficam no clube antigo o elenco, o estádio, as melhorias e o patrocínio.` : `Seu trabalho chamou atenção. Um time da Divisão ${clubeDe(m, P.ofertas[0]).div}, com elenco mais forte que o seu, quer você agora. Compare com o seu antes de decidir.`}</p>${m.rodada && m.rodada < RODADAS ? '<p>Quem assume com a temporada andando fica até o fim dela: sem demissão e sem outro convite até lá.</p>' : ''}<div class="tres n${cartoes.length}">${cartoes.join('')}</div></div>`;
}

// Quem ganhou e quem perdeu a coroa: os do meu time e os da minha divisão primeiro.
function coroas(F) {
  const l = F.selos.map(s => ({ ...s, peso: s.meu ? 0 : s.div === F.div ? 1 : 1 + s.div })).sort((a, b) => a.peso - b.peso);
  const lista = (g, t) => { const x = l.filter(s => s.ganhou === g); return x.length ? `<table><tbody><tr><th colspan="2">${t}</th></tr>${x.map(s => `<tr class="${s.meu ? 'eu' : ''}"><td><b>${esc(s.nome)}</b>, ${esc(s.clube)} <span class="selo ${s.selo || 'craque'}">${ICONE[s.selo || 'craque']}${SELO[s.selo || 'craque']}</span></td><td style="white-space:nowrap">Divisão ${s.div}</td></tr>`).join('')}</tbody></table>` : ''; };
  return `<div><h2>Craques, xerifes e paredões</h2><div class="duas">${lista(true, 'Ganharam')}${lista(false, 'Perderam')}</div><p class="mudo">Em cada divisão viram craque o artilheiro e os 3 meias ou atacantes de melhor nota. Viram xerife os 2 melhores defensores, e paredão os 2 melhores goleiros. Perde quem passa 2 temporadas seguidas abaixo do esperado.</p></div>`;
}
// Os 3 primeiros, com o vencedor em destaque.
// Os 11 melhores do ano, no campinho. Sem toque: é só para ver.
function selecaoDoAno(F) {
  const fila = p => `<div class="fila">${F.selecao.filter(x => x.pos === p).map(x => `<div class="camisa ${x.mundo ? 'mundial' : ''} ${x.meu ? 'meu' : ''}"><u>${escudo(x.time)}</u>${nomeCamisa(x.nome, x.astro)}<small>${esc(x.clube)}</small><em>${x.nota.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}${x.gols ? `, ${x.gols} gol${x.gols === 1 ? '' : 's'}` : ''}</em></div>`).join('')}</div>`;
  const meus = F.selecao.filter(x => x.meu).length;
  return `<section class="selecao"><h2>Seleção do ano</h2><div class="campo">${['A', 'M', 'D', 'G'].map(fila).join('')}</div><p class="mudo">Os melhores de cada posição, no máximo ${MUNDO.naSelecao.porClube} por clube. O melhor do mundo aparece em azul.${meus ? ` <b>${meus === 1 ? 'Tem 1 jogador seu' : `Tem ${meus} jogadores seus`}, em amarelo.</b>` : ''}</p></section>`;
}
function melhorDoMundo(F) {
  const titulo = k => (k > 0 ? `campeão da Divisão ${k}` : `campeão da ${C.NOME_DISPUTA[k]}`);
  return `<section class="mundo"><h2>${GLOBO}Melhor do mundo</h2><div>${F.mundo.map((x, i) => `<div class="${i ? '' : 'um'}${x.meu ? ' eu' : ''}"><span class="num">${i + 1}º</span><span><b>${bandeira(x.nac)}${esc(x.nome)}</b><small>${POSICAO[x.pos]}, ${esc(x.clube)}, Divisão ${x.div}</small><small>${x.gols} gol${x.gols === 1 ? '' : 's'}${x.titulos.map(k => `, ${titulo(k)}`).join('')}</small></span>${chip(x.nota)}</div>`).join('')}</div><p class="mudo">Contam a nota média, os gols e os títulos, e cada um vale mais nas divisões de cima. Até o próximo prêmio, o vencedor fica com o selo mais alto da posição dele e rende um pouco mais. O clube dele recebe um prêmio em dinheiro.</p></section>`;
}
function fim() {
  const F = m.fimAno;
  app.innerHTML = `<div class="papel pilha"><h1>${F.pos === 1 ? 'Campeão!' : F.subiu ? 'Você subiu de divisão!' : F.sumiu ? 'Seu clube fechou as portas' : F.caiu ? 'Seu time caiu' : 'Fim da temporada'}</h1><p>Você terminou em ${F.pos}º na Divisão ${F.div}.${F.estadio ? ` Com o acesso, seu estádio cresceu de graça para ${F.estadio.toLocaleString('pt-BR')} lugares.` : ''}</p>
  <div class="duas"><table><tbody>${F.premios.map(i => `<tr><td>${esc(i.texto)}</td><td></td><td class="ok">${dinheiro(i.v)}</td></tr>`).join('')}</tbody></table><table><tbody>${F.campeoes.map((n, i) => `<tr><td>Divisão ${i + 1}</td><td><b>${esc(n)}</b></td></tr>`).join('')}${F.copas.map((n, i) => `<tr><td>${COPA[i]}</td><td><b>${esc(n)}</b></td></tr>`).join('')}</tbody></table></div>${F.mundo?.length ? melhorDoMundo(F) : ''}${F.selecao?.length ? selecaoDoAno(F) : ''}${F.artilheiros?.length ? `<div><h2>Artilheiros do ano</h2><table><tbody>${F.artilheiros.map(a => `<tr class="${a.meu ? 'eu' : ''}"><td>${C.NOME_DISPUTA[a.k]}</td><td><b>${esc(a.nome)}</b>, ${esc(a.clube)}</td><td class="num">${a.gols}</td></tr>`).join('')}</tbody></table><p class="mudo">O clube do artilheiro recebe um prêmio em dinheiro.</p></div>` : ''}${F.selos?.length ? coroas(F) : ''}<div>${bt('depoisFim', 'Continuar', { classe: 'go' })}</div></div>`;
}
// O salário acompanha a força: quem renova passa a ganhar pela força de agora.
const mudaSalario = (j, para = pede(j)) => { const de = recebe(j); return de === para ? `O salário dele é de ${dinheiro(de)} e não muda ao renovar` : `O salário dele ${para > de ? 'sobe' : 'cai'} de ${dinheiro(de)} para <b class="${para > de ? 'ruim' : 'ok'}">${dinheiro(para)}</b> ao renovar`; };
function contratos() {
  const c = C.eu(m), l = porPos(c.elenco.filter(j => C.pensaEmParar(j) || (j.contrato <= 1 && !j.fica)));
  // A folha do ano que vem, pela força de agora: quem já tem contrato, e somando quem ainda dá para renovar.
  const T = limiteFolha(c), soma = x => x.reduce((a, j) => a + proximoSalario(j), 0), certos = soma(c.elenco.filter(j => !l.includes(j))), todos = certos + soma(l.filter(j => !C.pensaEmParar(j))), cor2 = v => `<b class="${v > T ? 'ruim' : ''}">${dinheiro(v)}</b>`;
  app.innerHTML = `${topo()}<div class="papel pilha"><div><h1>Contratos que acabam</h1><p>Quem não renovar vai a leilão, e você não recebe por ele. Quem renovar só pode ser vendido depois de uma temporada. Na nova temporada, o salário de todos é acertado pela força de cada um, e sobe no máximo 30%.</p><p>Folha com quem já tem contrato: ${cor2(certos)}.${todos > certos ? ` Se renovar com todos os de baixo: ${cor2(todos)}.` : ''} O teto da Divisão ${c.div} é ${dinheiro(T)} por rodada.</p></div>${l.map(j => `<div class="lado entre" style="border-top:1px solid var(--linha);padding-top:8px"><div class="lado"><span class="pos ${j.pos}">${j.pos}</span><span class="num" style="font-size:25px">${j.forca}</span><span>${bandeira(j.nac)}<b>${esc(j.nome)}</b>${selo(j)}<br><span class="mudo">${j.idade} anos. ${mudaSalario(j, proximoSalario(j))}.</span></span></div><div class="lado">${C.pensaEmParar(j) ? `<span class="ruim">Vai se aposentar.</span>${ofertaFica(j)}` : [1, 2, 3].map(n => bt('renovar', `${n} ano${n > 1 ? 's' : ''}: ${dinheiro(C.custoRenovar(j, n))}`, { v: `${j.id}|${n}`, off: C.custoRenovar(j, n) > c.fin.caixa })).join('')}</div></div>`).join('') || '<p>Nenhum contrato pendente.</p>'}<div>${sala ? botaoPronto() : bt('virar', 'Ir para o leilão', { classe: 'go' })}</div></div>`;
}

/* ---------- leilão ---------- */
function leilao() {
  const c = C.eu(m), livre = limiteFolha(c) - folha(c.elenco), l = m.pool.filter(j => (!filtro.pos || j.pos === filtro.pos) && (!filtro.selo || j.selo === filtro.selo) && (!filtro.cabe || (j.de !== c.id && !C.impedimento(m, j, C.custo(m, j, 'lance'))))).sort((a, b) => (m.fimPool && !!b.astro) - (m.fimPool && !!a.astro) || b.forca - a.forca);
  const pag = paginar(l, `leilao${m.fimPool}`);
  const gente = Object.keys(POSICAO).map(p => `${c.elenco.filter(j => j.pos === p).length} ${p}`).join(', ');
  app.innerHTML = `${topo()}<div class="papel pilha"><div><h1>${m.fimPool ? 'Leilão da virada do ano' : 'Leilão do meio da temporada'}</h1><p>${sala ? 'Toque em até 4 que você quer disputar. O leilão ao vivo passa pelos marcados de todos.' : 'Toque em quem você quer disputar. O leilão ao vivo só passa pelos marcados.'} Seu elenco tem ${c.elenco.length} jogadores (${gente}) e sobram ${dinheiro(Math.max(0, livre))} de salário no teto.</p></div>
  ${m.avisos.map(a => `<p class="${a.startsWith('Surgi') ? 'ok' : 'ruim'}">${esc(a)}</p>`).join('')}
  <div class="lado">${[['', 'Todos'], ...Object.entries(POSICAO)].map(([v, t]) => bt('pos', t, { v, on: filtro.pos === v })).join('')}<select data-f="selo" aria-label="selo">${[['', 'Todos os selos'], ...Object.entries(SELO)].map(([v, x]) => `<option value="${v}" ${filtro.selo === v ? 'selected' : ''}>${x}</option>`).join('')}</select>${bt('cabe', 'Só quem posso disputar', { on: filtro.cabe })}</div>
  <div class="lista" id="lotes">${pag.l.map(j => linha(j, { a: 'marcar', classe: marcados.has(String(j.id)) ? 'marcado' : '', extra: `salário ${dinheiro(salario(j))}${j.de === c.id ? ', era seu' : ''}`, preco: `desde ${dinheiro(C.custo(m, j, 'lance'))}`, gols: true, time: (j.de && clubeDe(m, j.de)) || null })).join('') || '<p>Ninguém cabe no seu teto e no seu caixa agora. Desligue "Só quem posso disputar" para ver todos.</p>'}</div>${pag.barra}</div>
  <div class="barra"><div><p>${marcados.size} marcado${marcados.size === 1 ? '' : 's'}</p>${sala ? botaoPronto(textoPronto()) : bt('abrirLeilao', marcados.size ? 'Começar o leilão' : 'Seguir sem disputar', { classe: 'go' })}</div></div>`;
}
let tLeilao;
function proximoLote() {
  clearInterval(tLeilao);
  const j = vivo.fila.shift(); if (!j) return fecharLeilao();
  m.pool = m.pool.filter(x => x !== j);
  vivo.lote = C.abrirLote(m, j); vivo.vendido = false; vivo.saiu = false; vivo.resta = vivo.tudo = 7000; vivo.robo = 900 + Math.random() * 1600;
  telaLote(); tLeilao = setInterval(bater, 100);
}
function bater() {
  const V = vivo, L = V.lote;
  if (V.vendido) { if ((V.resta -= 100) <= 0) proximoLote(); return; }
  V.robo -= 100; V.resta -= 100;
  if (V.robo <= 0) { V.robo = 700 + Math.random() * 2000; if (C.lanceRobo(m, L)) { V.resta = V.tudo = 5000; telaLote(); } }
  if (V.saiu) while (C.lanceRobo(m, L));
  if (V.resta <= 0 || V.saiu) { C.baterMartelo(m, L); V.vendido = true; V.resta = 1800; telaLote(); return; }
  const i = $('.martelo .tempo i'); if (i) i.style.width = V.resta / V.tudo * 100 + '%';
}
function telaLote() {
  const { lote: L, vendido, fila } = vivo, { j } = L, c = C.eu(m), dono = L.dono && clubeDe(m, L.dono), p = C.proximoLance(L), motivo = L.dono === c.id ? '' : j.de === c.id ? 'Esse jogador era seu' : C.impedimento(m, j, C.custoLance(m, j, p));
  app.innerHTML = `${topo()}<div class="papel martelo"><p class="mudo">${fila.length ? `Depois deste, mais ${fila.length}` : 'Último da lista'}</p><div class="lado"><span class="pos ${j.pos}">${j.pos}</span><h1>${bandeira(j.nac)}${esc(j.nome)}</h1><span class="num" style="font-size:40px">${j.forca}</span>${selo(j)}</div><p>${j.idade} anos, salário ${dinheiro(salario(j))} por rodada, valor ${dinheiro(C.valor(j))}</p>${golsDe(j) ? `<p>${golsDe(j)}</p>` : ''}
  <div class="lance">${dinheiro(L.atual || L.minimo)}</div><div>${dono ? faixa(dono) : 'Sem lances'}</div>
  ${vendido ? `<h2>${dono ? (dono === c ? 'É seu!' : 'Vendido!') : 'Ninguém quis'}</h2>` : `<div class="tempo"><i style="width:${vivo.resta / vivo.tudo * 100}%"></i></div><div class="lado" style="justify-content:center">${bt('lance', L.dono === c.id ? 'O lance é seu' : `Dar lance de ${dinheiro(p)}${C.custoLance(m, j, p) > p ? `, você paga ${dinheiro(C.custoLance(m, j, p))}` : ''}`, { classe: 'go', off: motivo || L.dono === c.id })}${sala ? '' : bt('desistir', 'Passar', { off: L.dono === c.id })}</div>${motivo ? `<p class="ruim">${motivo}</p>` : L.dono === c.id ? '' : multaHtml(c, j)}${L.dono === c.id || j.de === c.id ? '' : avisoC(j)}`}</div>`;
}
function fecharLeilao() {
  clearInterval(tLeilao); vivo = null; marcados.clear();
  C.fecharLeilao(m, m.pool, m.fimPool); m.pool = null;
  if (m.fimPool) { C.comecarAno(m); m.fimPool = false; aba = 'time'; m.passo = 'escritorio'; } else seguir();
  guardar(); desenhar(true);
}

/* ---------- comandos ---------- */
const TELAS = { escolha, escritorio, resumo, proposta, fim, contratos, leilao };
function desenhar(subir) { if (sala) return desenharSala(subir); if (!m) inicio(); else { m.clubes.forEach(conferirCraques); for (const j of [...m.leilao, ...(m.pool || [])]) delete j.apagado; TELAS[m.passo](); } if (subir) scrollTo(0, 0); }
let elencoDe = '';
const feito = (erro, ok) => {
  if (erro) return avisar(erro); if (ok) avisar(ok);
  // Com a chave ligada, o time só se escala de novo aqui se alguém chegou ou saiu: um empréstimo não desfaz a troca feita à mão.
  const c = C.eu(m), ids = c.elenco.map(j => j.id).join(); if (ids !== elencoDe) C.prepararTime(c); else C.arrumarTatica(c); elencoDe = ids;
  fechar(); guardar(); desenhar();
};
const aindaDeve = () => { const d = C.eu(m).fin.divida; return d ? `Você deve ${dinheiro(d)}` : 'Empréstimo pago: você não deve nada'; };
const ACOES = {
  continuar(v) { vaga = +v; m = buscar(vaga); aba = 'time'; desenhar(true); },
  apagar(v) { const x = buscar(+v), c = x?.humano && C.eu(x); abrir(`<h2>Apagar esta carreira?</h2><p>${x ? `${esc(x.tecnico)}, ${x.ano}ª temporada${c ? `, ${esc(c.nome)}` : ''}. ` : ''}Não dá para desfazer.</p><div class="lado">${bt('fechar', 'Ficar com ela')}${bt('apagarJa', 'Apagar', { v, classe: 'mal' })}</div>`); },
  apagarJa(v) { localStorage.removeItem(VAGAS[+v]); fechar(); desenhar(); },
  assumir(v) {
    if (vagaLivre() < 0) return avisar('Os 3 espaços estão ocupados. Apague uma carreira primeiro.');
    if (C.escolherTime(m, +v)) return;
    vaga = vagaLivre();
    const c = C.eu(m); fechar();
    m.avisos.push(`Você assumiu o ${c.nome}, da Divisão 4. A diretoria espera algo perto do ${c.esperado}º lugar, mas os 4 últimos fecham as portas.`);
    aba = 'time'; guardar(); desenhar(true);
  },
  desistirTime() { m = null; desenhar(true); },
  sair() { guardar(); m = null; desenhar(true); },
  aba(v) { aba = v; verNumeros = ''; filtro.nome = ''; sel = null; desenhar(); },
  div(v) { vendoDiv = +v; desenhar(); },
  clube: verClube, jogador: cartao, historico: verHistorico, regras: verRegras, codigo: pedirCodigo, fechar,
  limparAvisos() { m.avisos = []; guardar(); desenhar(); },
  comprar(v) { const { j } = achar(v); feito(C.comprar(m, j.id), `${j.nome} chegou`); },
  vender(v) { const { j } = achar(v); feito(C.vender(m, j.id), `${j.nome} foi vendido`); },
  // Até 3 opções de cada força: a lista vai do mais forte ao mais barato sem ficar enorme.
  trocarPor(v) {
    const { j } = achar(v), c = C.eu(m), vezes = {}, l = C.substitutos(m, j), sobra = x => folha(c.elenco) - recebe(j) + salario(x);
    abrir(`<div class="lado entre"><h2>Quem entra no lugar de ${esc(j.nome)}?</h2>${bt('fechar', 'Fechar')}</div><p>Você vende por ${dinheiro(C.preco(j, 'venda'))} e traz, na hora, alguém da mesma posição. A folha tem de cair ou caber no teto. O teto é ${dinheiro(limiteFolha(c))}.</p>
    <div class="lista">${l.filter(x => (vezes[x.j.forca] = (vezes[x.j.forca] || 0) + 1) <= 3).map(({ j: x, dono, custo }) => linha(x, { a: 'venderPor', v: `${j.id}|${x.id}`, extra: `${dono ? esc(dono.nome) : x.longe ? ondeLonge(x) : 'sem clube'}, salário ${dinheiro(salario(x))}, a folha fica em ${dinheiro(sobra(x))}`, preco: dinheiro(custo) })).join('') || '<p>Ninguém serve agora. Tente com outro jogador.</p>'}</div>`);
  },
  venderPor(v) { const [a, b] = v.split('|').map(x => achar(x).j); feito(C.vender(m, a.id, b.id), `${a.nome} saiu e ${b.nome} chegou`); },
  aVenda(v) { const { j } = achar(v); j.aVenda = !j.aVenda; feito(null, j.aVenda ? `${j.nome} vai para o próximo leilão` : `${j.nome} fica`); },
  convencer(v) { const { j } = achar(v); feito(C.convencer(j, m), `${j.nome} fica mais uma temporada`); },
  renovar(v) { const [id, n] = v.split('|'), { j } = achar(id); feito(C.renovar(m, j.id, +n), `${j.nome} renovou`); },
  olheiro(v) { const { j } = achar(v), e = C.olheiro(m, j); if (e) return avisar(e); guardar(); desenhar(); cartao(v); },
  melhores() { const x = C.escalarMelhores(C.eu(m)); if (x) avisar(x); sel = null; guardar(); desenhar(); },
  camisa(v) {
    if (jogo?.g && plano) { ajustarPlano(idDe(v)); return telaJogo(); }
    const c = C.eu(m), id = c.elenco.find(j => String(j.id) === v).id;
    if (!sel) sel = id; else if (sel === id) sel = null; else {
      const dentro = jogo?.g ? jogo.eu.campo.some(x => x.j.id === sel) : c.tatica.titulares.includes(sel), [sai, entra] = dentro ? [sel, id] : [id, sel];
      const e = jogo?.g ? trocar(jogo.g.p, jogo.lado, sai, entra) : C.trocarTitular(c, sai, entra);
      sel = null; if (e) avisar(e[0].toUpperCase() + e.slice(1)); else if (!jogo?.g) { guardar(); avisarMachucado(c, entra); }
    }
    if (jogo?.g) telaJogo(); else desenhar();
  },
  ficar(v) { if (sala) return void pedirJa({ faz() { C.mudarFormacao(C.eu(m), v); } }, 'formacao', v); C.mudarFormacao(C.eu(m), v); guardar(); desenhar(); },
  cabe() { filtro.cabe = !filtro.cabe; desenhar(); },
  naFolha() { filtro.folha = !filtro.folha; desenhar(); },
  verNumeros(v) { verNumeros = v; desenhar(); }, ordenar(v) { ordemNum = v; desenhar(); },
  pagina(v) { pagina = +v; if ($('#achados')) mostrarAchados(); else desenhar(); $('#achados, #lotes, #numeros')?.scrollIntoView({ block: 'start' }); },
  limpar() { Object.assign(filtro, LIVRES); desenhar(); },
  paises() { verPaises(); },
  pais(v) { filtro.nac = v; fechar(); desenhar(); },
  pos(v) { filtro.pos = v; desenhar(); },
  emprestar(v) { feito(C.emprestar(C.eu(m), +v), aindaDeve()); }, quitar(v) { feito(C.quitar(C.eu(m), +v), aindaDeve()); }, ampliar() { feito(C.ampliar(C.eu(m)), 'Melhoria feita'); },
  patrocinar: confirmarPatrocinio, assinar(v) { fechar(); feito(C.patrocinar(m, v), 'Patrocínio assinado'); },
  jogar() { if (faltaPatrocinio()) return; const a = C.conferirTime(C.eu(m)).aviso; if (a) abrir(`<h2>Jogar assim mesmo?</h2><p>${a}</p><div class="lado">${bt('jogarJa', 'Jogar assim', { classe: 'go' })}${bt('fechar', 'Arrumar o time')}</div>`); else comecarJogo(); },
  jogarJa() { fechar(); comecarJogo(); },
  pausa() { jogo.parado = !jogo.parado; if (!jogo.parado) { jogo.painel = false; sel = null; } telaJogo(); andar(); },
  mexer() { jogo.painel = !jogo.painel; jogo.parado = jogo.painel || jogo.parado; sel = null; telaJogo(); andar(); },
  veloz(v) { jogo.veloz = +v; telaJogo(); andar(); },
  postura(v) { mudarPostura(jogo.g.p, jogo.lado, v); telaJogo(); },
  bater(v) { comGol(jogo, jogo.g, () => cobrar(jogo.g.p, idDe(v))); fecharPergunta(); },
  entra(v) { const e = trocar(jogo.g.p, jogo.lado, pergunta.l.id, idDe(v)); if (e) avisar(e[0].toUpperCase() + e.slice(1)); fecharPergunta(); },
  sacrificio() { fecharPergunta(); },
  formar(v) { escolherFormacao(v); telaJogo(); }, largarPlano() { plano = null; telaJogo(); },
  confirmarPlano() { const e = trocarVarias(jogo.g.p, jogo.lado, paresDoPlano()); plano = null; if (e) avisar(e[0].toUpperCase() + e.slice(1)); telaJogo(); },
  melhorar(v) { feito(C.melhorar(C.eu(m), v), 'Melhoria feita'); },
  fimDisputa() { disputa.inicio = 0; passarDisputa(m.resumo); },
  pular() { clearTimeout(tJogo); while (jogo.g.p.minuto < 90) passar(jogo); comGol(jogo, jogo.g, () => cobrar(jogo.g.p)); jogo.parado = true; jogo.painel = false; telaJogo(); },
  fimJogo: terminarJogo,
  acaso(v) { C.resolverAcaso(m, m.resumo.acaso, +v); m.resumo.acaso = null; guardar(); desenhar(); },
  oferta(v) { m.resumo.oferta = C.responderProposta(m, m.resumo.oferta, v); guardar(); desenhar(); },
  seguir() { seguir(); guardar(); desenhar(true); },
  aceitar(v) { fechar(); C.assumir(m, +v); m.proposta = null; m.avisos = []; aba = 'time'; depoisProposta(); },
  recusar() { m.proposta = null; depoisProposta(); },
  multa() { feito(C.aceitarMulta(m), 'A multa entra a partir da próxima rodada'); },
  ares: confirmarAres, verAres() { fechar(); const e = C.procurarAres(m); if (e) return avisar(e); guardar(); desenhar(true); },
  depoisFim() { m.proposta = m.fimAno.proposta?.ofertas.length ? m.fimAno.proposta : null; m.passo = m.proposta ? 'proposta' : 'contratos'; guardar(); desenhar(true); },
  virar() { m.fimAno = null; m.pool = C.poolFim(m); m.fimPool = true; m.passo = 'leilao'; marcados.clear(); filtro.pos = ''; guardar(); desenhar(true); },
  marcar(v) { if (marcados.has(v)) marcados.delete(v); else marcados.add(v); desenhar(); },
  abrirLeilao() { m.avisos = []; vivo = { fila: m.pool.filter(j => marcados.has(String(j.id))).sort((a, b) => b.forca - a.forca) }; scrollTo(0, 0); proximoLote(); },
  lance() { const e = C.meuLance(m, vivo.lote); if (e) return avisar(e); vivo.resta = vivo.tudo = 5000; vivo.robo = 900 + Math.random() * 1800; telaLote(); },
  desistir() { vivo.saiu = true; },
};
function depoisProposta() { if (m.fimAno) m.passo = 'contratos'; else seguir(); guardar(); desenhar(true); }

document.addEventListener('click', e => {
  if (e.target.id === 'modal') return fechar();
  const b = e.target.closest('[data-a]'); if (b && !b.disabled) ((sala && NA_SALA[b.dataset.a]) || ACOES[b.dataset.a])(b.dataset.v);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden && !pergunta) fechar(); });
let temBase = 0;
await lerEscudos();
try { const b = localStorage.getItem(BASE); if (b) temBase = C.usarElencos(b) || 0; } catch { /* sem armazenamento, joga com inventados */ }
function usarBase(texto) {
  const n = texto && C.usarElencos(texto); if (!n) return false;
  temBase = n; try { localStorage.setItem(BASE, texto); } catch { avisar('Liberado só até fechar esta página'); }
  const nome = $('#nova input[name=nome]').value, marcados = [...document.querySelectorAll('[name=pais]:checked')].map(x => x.value), voltas = document.querySelector('[name=voltas]:checked')?.value;
  inicio(); document.querySelectorAll('[name=voltas]').forEach(x => { x.checked = x.value === voltas; }); $('#nova input[name=nome]').value = nome; document.querySelectorAll('[name=pais]').forEach(x => { x.checked = marcados.includes(x.value); });
  return true;
}
// O código fica só neste navegador. A lista é buscada de novo sozinha, no máximo a cada 6 horas; se o código foi trocado, o campo volta.
const lembrarCodigo = senha => { try { senha ? localStorage.setItem(CODIGO, JSON.stringify({ senha, em: Date.now() })) : localStorage.removeItem(CODIGO); } catch { /* sem armazenamento */ } };
const codigoGuardado = () => { try { return JSON.parse(localStorage.getItem(CODIGO)); } catch { return null; } };
async function atualizarLista() {
  const x = codigoGuardado(); if (!x?.senha || !temBase) return;
  if (temEscudos() && faltamEscudos()) { const e = await abrirEscudos(x.senha); if (e.texto && await guardarEscudos(e.texto) && !sala && m?.passo === 'escritorio') desenhar(); }
  if (Date.now() - x.em < 6 * 3600e3 && C.temEmpresas()) return;
  const { texto, erro } = await abrirElencos(x.senha);
  if (erro === 'senha') { lembrarCodigo(null); if (!m && !sala && $('#nova')) usarBase(localStorage.getItem(BASE)); return; }
  if (!texto) return;
  lembrarCodigo(x.senha); if (texto === localStorage.getItem(BASE)) return;
  if (!m && !sala && $('#nova') && document.activeElement?.tagName !== 'INPUT') usarBase(texto); else try { localStorage.setItem(BASE, texto); } catch { /* fica a lista de antes */ } // com carreira aberta, vale na próxima vez
}
const SENHA_ERRO = { senha: 'Código errado. Confira com o grupo, ou deixe em branco para jogar com inventados.', espera: 'Muitas tentativas erradas. Espere uns 15 minutos e tente de novo.', desligada: 'O código ainda não foi ligado. Por enquanto, use o arquivo.', fora: 'Não deu para falar com o servidor. Tente de novo ou use o arquivo.' };
let abrindo = false;
async function liberar() {
  const senha = $('#senha').value.trim(); if (abrindo) return false;
  if (!senha) { $('#senhaDiz').textContent = 'Escreva o código de jogadores.'; return false; }
  abrindo = true; $('#senhaDiz').className = 'mudo'; $('#senhaDiz').textContent = 'Conferindo o código…';
  const { texto, erro } = await abrirElencos(senha);
  if (texto) { const e = await abrirEscudos(senha); if (e.texto) await guardarEscudos(e.texto); }
  abrindo = false;
  if (!$('#senha')) return false; // saiu da tela enquanto esperava
  if (usarBase(texto)) { lembrarCodigo(senha); return true; }
  $('#senhaDiz').className = 'ruim'; $('#senhaDiz').textContent = SENHA_ERRO[erro] || SENHA_ERRO.fora;
  $('.senha .arquivo').hidden = erro === 'senha' || erro === 'espera';
  return false;
}
// Na aba Opções, sem sair da carreira. Código errado ou servidor fora do ar não mexe em nada do que já estava salvo.
function pedirCodigo() {
  abrir(`<div class="lado entre"><h2>Atualizar código</h2>${bt('fechar', 'Fechar')}</div><form id="codigoNovo" class="senha"><label>Código de jogadores<input type="text" name="codigo" maxlength="70" autocomplete="off" autocapitalize="none" spellcheck="false"></label><button>Atualizar</button></form><p id="codigoDiz" class="mudo" role="status">${codigoGuardado()?.senha ? 'Em branco, usa o código que já está guardado neste navegador.' : 'O código fica guardado só neste navegador.'}</p>`);
}
async function trocarCodigo(digitado) {
  const senha = digitado || codigoGuardado()?.senha;
  const diz = (t, classe) => { const e = $('#codigoDiz'); if (e) { e.className = classe; e.textContent = t; } else if (classe !== 'mudo') avisar(t); };
  if (abrindo) return; if (!senha) return diz('Escreva o código de jogadores.', 'ruim');
  abrindo = true; diz('Conferindo o código…', 'mudo');
  try {
    const { texto, erro } = await abrirElencos(senha), n = texto && C.usarElencos(texto);
    if (!n) return diz(erro === 'senha' ? 'Código errado. A lista que você já tinha continua valendo.' : erro === 'espera' ? SENHA_ERRO.espera : 'Não deu para falar com o servidor. A lista que você já tinha continua valendo.', 'ruim');
    temBase = n; lembrarCodigo(senha); try { localStorage.setItem(BASE, texto); } catch { /* vale até fechar a página */ }
    const e = await abrirEscudos(senha); if (e.texto) await guardarEscudos(e.texto);
    if (m && !sala) { C.porBandeiras(m); C.porNovidades(m); guardar(); if (m.passo === 'escritorio') desenhar(); }
    diz(`Pronto! A lista está atualizada, com ${n.toLocaleString('pt-BR')} jogadores.`, 'ok');
  } finally { abrindo = false; }
}
// Só a lista muda enquanto a pessoa escreve: o campo fica quieto, e o acento e o teclado do celular também.
const mostrarAchados = () => { const l = $('#achados'); if (l && m) l.innerHTML = achados(C.eu(m)); };
const CAMPOS = { procurar: 'nome', salMin: 'min', salMax: 'max', idMin: 'de', idMax: 'ate', precoMin: 'precoMin', precoMax: 'precoMax', forcaMin: 'forcaMin', forcaMax: 'forcaMax' };
document.addEventListener('input', e => { const k = CAMPOS[e.target.id]; if (!k) return; if (k !== 'nome') e.target.value = e.target.value.replace(/\D/g, ''); filtro[k] = e.target.value; mostrarAchados(); });
document.addEventListener('keydown', e => { if (CAMPOS[e.target.id] && e.key === 'Enter') e.target.blur(); });
document.addEventListener('change', async e => {
  if (e.target.id === 'base') {
    if (!usarBase(await e.target.files[0]?.text())) avisar('Esse arquivo não é a lista de elencos do jogo');
    return;
  }
  const { m: k, f } = e.target.dataset, v = e.target.value;
  if (f) { filtro[f] = v; return desenhar(); }
  if (!k) return;
  if (k === 'auto') {
    const sim = e.target.checked, faz = () => { const c = C.eu(m); c.tatica.auto = sim; C.prepararTime(c); }; sel = null;
    if (sala) return void pedirJa({ faz }, 'auto', sim);
    faz(); guardar(); return desenhar();
  }
  if (sala) return void (k === 'formacao' ? pedirJa({ faz() { C.mudarFormacao(C.eu(m), v); } }, 'formacao', v) : k === 'postura' ? NA_SALA.postura(v) : pedirJa({ faz() { C.eu(m).tatica[k] = idDe(v); } }, 'papel', k, idDe(v)));
  const c = C.eu(m);
  if (k === 'formacao') { const x = C.mudarFormacao(c, v); if (x) avisar(x); } else if (k === 'postura') c.tatica.postura = v; else c.tatica[k] = c.elenco.find(j => String(j.id) === v).id;
  guardar(); desenhar();
});
document.addEventListener('submit', async e => {
  e.preventDefault();
  if (e.target.id === 'abrir') return void liberar();
  if (e.target.id === 'codigoNovo') return void trocarCodigo(new FormData(e.target).get('codigo').trim());
  if (e.target.id === 'reais') { const c = new FormData(e.target).get('codigo').trim(); return void (c ? pedir('reais', c) : avisar('Escreva o código de jogadores')); }
  if (e.target.id === 'amigos') return void entrarSala(new FormData(e.target), e.submitter?.value);
  if ($('#senha')?.value.trim() && !await liberar()) return; // escreveu o código e foi direto para "Começar"
  const f = new FormData($('#nova')), nome = f.get('nome').trim(), paises = f.getAll('pais'); if (!nome || vagaLivre() < 0) return;
  m = C.novaCarreira(nome, undefined, paises.length ? paises : null, true, +f.get('voltas') || 1);
  desenhar(true);
});
/* ---------- sala com amigos ---------- */
const RECUSA = {
  senha: 'Código de jogadores errado. Confira com o grupo, ou deixe em branco para jogar com inventados.', espera: 'Muitas tentativas seguidas. Espere uns 15 minutos.', desligada: 'As salas ainda não foram ligadas.',
  semcodigo: 'O código de jogadores ainda não foi ligado. Deixe em branco para jogar com inventados.', sala: 'Não achei essa sala. Confira o código da sala.',
  codigo: 'O código da sala precisa ter de 4 a 10 letras ou números.', ocupado: 'Esse código de sala já está em uso. Escolha outro, ou entre nela se for a da turma.',
  lugar: 'Seu lugar nessa sala não vale mais. Entre de novo.', cheia: 'A sala está muito movimentada. Tente de novo.', fora: 'Não deu para falar com o servidor. Tente de novo.',
};
const LINK = limparCodigo(new URLSearchParams(location.search).get('sala')).slice(0, 10);
const FASE = { espera: 'Esperando a turma', escolha: 'Escolha do time', janela: 'Próxima rodada', jogo: 'Bola rolando', virada: 'Fim da temporada', marcar: 'Escolha quem disputar', leilao: 'Leilão ao vivo' };

function amigosHtml(nome) {
  const l = lugares();
  return `<form class="papel pilha" id="amigos"><div><h2>Jogar com amigos</h2><p class="mudo">Até 10 técnicos na mesma liga, cada um no seu aparelho.</p></div>
  ${l.map(x => `<div class="salva"><p><b class="num">${esc(x.codigo)}</b><br>${esc(x.nome)}</p>${bt('voltarSala', 'Voltar', { v: x.codigo, classe: 'go' }).replace('<button', '<button type="button"')}${bt('esquecerSala', 'Tirar', { v: x.codigo }).replace('<button', '<button type="button"')}</div>`).join('')}
  <label>Seu nome<input type="text" name="nome" maxlength="24" required autocomplete="off" value="${esc(nome)}"></label>
  ${LINK ? `<input type="hidden" name="sala" value="${esc(LINK)}"><button class="go" value="entrar">Entrar na sala ${esc(LINK)}</button>` : `<section class="ou"><h3>Entrar em uma sala</h3><label>Código da sala${campoSala('sala')}</label><button class="go" value="entrar">Entrar na sala</button></section>
  <section class="ou"><h3>Criar uma sala</h3><label>Escolha o código da sala${campoSala('nova')}</label><p class="mudo">De 4 a 10 letras ou números, para passar aos amigos. Em branco, o jogo sorteia um.</p><label>Código de jogadores${campoCodigo('codigo')}</label><p class="mudo">É outro código, o que libera os jogadores reais. Opcional: em branco, a sala usa jogadores inventados.</p><button value="criar">Criar sala nova</button></section>`}<p class="ruim" id="amigosDiz" role="status"></p></form>`;
}
const campoSala = nome => `<input type="text" class="sala" name="${nome}" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false">`;
const campoCodigo = nome => `<input type="text" name="${nome}" maxlength="70" autocomplete="off" autocapitalize="none" spellcheck="false">`;
let entrando = false;
async function entrarSala(f, acao) {
  const nome = f.get('nome').trim(), digitado = (f.get('sala') || '').trim(), codigo = limparCodigo(digitado), nova = (f.get('nova') || '').trim(), diz = t => { const e = $('#amigosDiz'); if (e) e.textContent = t; };
  // Enter dentro dos campos de criar aciona o primeiro botão, que é o de entrar.
  if (acao !== 'criar' && !digitado && (nova || f.get('codigo'))) acao = 'criar';
  if (acao !== 'criar' && !digitado) return diz('Escreva o código da sala, ou crie uma nova.');
  if (acao === 'criar' ? nova && !codigoVale(limparCodigo(nova)) : !codigoVale(codigo)) return diz(RECUSA.codigo);
  const ja = acao !== 'criar' && lugares().find(l => l.codigo === codigo); if (ja) return abrirLugar(ja); // já tem lugar nela
  if (entrando) return; entrando = true; diz('Abrindo a sala…');
  const r = await chamar(acao === 'criar' ? { acao, nome, senha: f.get('codigo'), quer: nova } : { acao: 'entrar', codigo, nome }); entrando = false;
  if (r.recusa) return diz(RECUSA[r.recusa] || r.recusa);
  const lugar = { codigo: r.codigo || codigo, id: r.id, token: r.token, nome }; lembrar(lugar); abrirLugar(lugar);
}
async function abrirLugar(lugar) {
  history.replaceState(null, '', `?sala=${lugar.codigo}${new URLSearchParams(location.search).has('local') ? '&local' : ''}`);
  const s = sala = { lugar, S: null, versao: 0, desvio: 0, canal: { vivo: false, sair() {} }, J: null, visto: 0, buscando: false, texto: '', adiante: [], toque: Date.now(), respondidas: new Set() };
  m = null; jogo = null; sel = null; app.innerHTML = '<div class="capa"><h1>Abrindo a sala…</h1></div>';
  await buscarSala(); if (sala !== s) return;
  s.relogio = setInterval(baterSala, 200);
  const canal = await escutar(lugar.codigo, v => { if (sala === s && v > s.versao) s.pedirEm ||= Date.now() + (s.S?.fase === 'janela' ? 600 + Math.random() * 1200 : Math.random() * 150); });
  if (sala === s) s.canal = canal; else canal.sair();
}
function sairSala(aviso) {
  clearInterval(sala.relogio); sala.canal.sair(); sala = null; m = null; jogo = null; sel = null; $('#sala').hidden = true; document.body.classList.remove('pedindo');
  history.replaceState(null, '', location.pathname); fechar(); desenhar(true); if (aviso) avisar(aviso);
}
const agoraSala = () => Date.now() + sala.desvio;

async function buscarSala() {
  const s = sala; if (s.buscando) return; s.buscando = true; s.pedirEm = 0; s.visto = Date.now();
  const { codigo, id, token } = s.lugar, r = await chamar({ acao: 'ver', codigo, id, token, versao: s.versao }); s.buscando = false;
  if (sala === s) receber(r);
}
// O que não mexe em dinheiro aparece na hora do toque, e o juiz confirma depois. Se ele recusar, a tela volta com o aviso.
// Enquanto a confirmação não chega, o toque é refeito por cima de cada resposta. faz: mexe na sala da tela. ordem: vale na partida.
function pedirJa({ faz, ordem }, pedido, ...args) {
  const s = sala, x = { faz, ordem: [ordem || []].flat().map(o => ({ ...o, minuto: Math.max(0, s.min) })) };
  s.adiante.push(x); faz?.(); mostrarSala();
  return pedir(pedido, ...args).adiantado(x);
}
function mostrarSala() { if (sala.S.fase === 'jogo') montarJogo(); else desenhar(); }
// Um pedido por vez, na ordem dos toques. A resposta já traz a sala como ficou.
function pedir(pedido, ...args) {
  const s = sala; document.body.classList.add('pedindo');
  let x; const vez = (s.fila || Promise.resolve()).then(async () => {
    if (sala !== s) return { erro: '' };
    const { codigo, id, token } = s.lugar, r = await chamar({ acao: 'pedir', codigo, id, token, versao: s.versao, pedido, args });
    if (s.fila === vez) document.body.classList.remove('pedindo');
    if (sala !== s) return { erro: '' };
    if (x) { s.adiante.splice(s.adiante.indexOf(x), 1); s.texto = ''; if (r.erro || r.recusa) { s.versao = 0; s.pedirEm = 1; } }
    receber(r); if (sala === s && s.S.fase === 'jogo') { s.veloVisto = ''; baterSala(); }
    if (r.erro || r.aviso) avisar(r.erro || r.aviso);
    return r;
  });
  vez.adiantado = y => { x = y; return vez; };
  return (s.fila = vez);
}
function receber(r) {
  const s = sala;
  if (r.recusa) { if (r.recusa === 'lugar' || r.recusa === 'sala') { esquecer(s.lugar.codigo); sairSala(RECUSA[r.recusa]); } else if (!s.S) sairSala(RECUSA[r.recusa] || RECUSA.fora); else avisar(RECUSA[r.recusa] || RECUSA.fora); return; }
  s.desvio = r.agora - Date.now(); s.visto = Date.now();
  const eraLonge = s.S && euNaSala().longe, fase = s.S?.fase;
  if (r.igual) { for (const t of s.S.tecnicos) t.presente = r.presentes.includes(t.id); if (r.jogo) s.S.jogo = r.jogo; barraSala(); return; }
  if (r.versao < s.versao) return; // resposta velha que chegou depois
  const antes = s.S, texto = JSON.stringify([r.sala.fase, r.sala.m, r.sala.leilao, r.sala.m ? 0 : r.sala]);
  s.versao = r.versao; s.S = r.sala; if (antes && (fase !== s.S.fase || (!eraLonge && euNaSala().longe))) s.toque = 0;
  m = r.sala.m ? C.abrirVista(r.sala.m) : null;
  marcados.clear(); for (const id of r.sala.leilao?.marcas || []) marcados.add(String(id));
  if (!antes || antes.fase === r.sala.fase) for (const x of s.adiante) x.faz?.();
  if (r.sala.fase !== 'jogo') { jogo = null; s.min = -1; }
  if (antes && antes.fase !== r.sala.fase) { sel = null; fechar(); if (r.sala.fase === 'janela') aba = 'time'; }
  // Saiu do resumo, do convite ou da virada: volta ao Time. Depois disso, as novidades da sala não trocam a aba da pessoa.
  const mudou = !!s.passo && !!m && m.passo !== s.passo, voltou = mudou && m.passo === 'escritorio'; s.passo = m?.passo;
  if (voltou) { aba = 'time'; sel = null; }
  barraSala();
  if (texto === s.texto) { if (!antes || antes.dono !== r.sala.dono || $('[data-a=pronto]')) trocarPronto(); return; }
  if (s.S.real && s.S.m && C.faltaLonge(s.S.m) && !s.pediuLonge) { s.pediuLonge = true; longeDaSala(s); }
  if (s.S.real && faltamEscudos() && !s.pediuEscudos) { s.pediuEscudos = true; escudosDaSala(s); }
  s.texto = texto; desenharQuandoDer(mudou || !antes || antes.fase !== r.sala.fase);
}
// Os jogadores fora das divisões não vão em toda resposta: a lista vem uma vez por temporada.
async function longeDaSala(s) {
  const { codigo, id, token } = s.lugar, r = await chamar({ acao: 'longe', codigo, id, token });
  if (r.longe?.chave) { C.receberLonge(r.longe); if (sala === s && s.S.fase !== 'jogo') desenharQuandoDer(); }
  setTimeout(() => { s.pediuLonge = false; }, r.longe ? 1000 : 20000);
}
// Numa sala com jogadores reais, os escudos vêm para todos, com ou sem o código. Se não vierem, ficam os desenhados.
async function escudosDaSala(s) {
  const { codigo, id, token } = s.lugar, r = await chamar({ acao: 'escudos', codigo, id, token });
  try {
    if (!r.escudos || !await guardarEscudos(await descomprimir(r.escudos))) return false;
    if (sala === s && s.S.fase !== 'jogo') desenharQuandoDer(); return true;
  } catch (e) { console.warn('escudos', e); return false; }
}
// Com o dedo na tela ou um menu aberto, espera um pouco: redesenhar perderia o toque.
let tDesenho, atrasou = false;
function desenharQuandoDer(subir) {
  clearTimeout(tDesenho);
  if (Date.now() - apertou < 800 || (!subir && document.activeElement?.tagName === 'SELECT' && document.activeElement.dataset.aberto)) { tDesenho = setTimeout(desenharQuandoDer, 60, subir); return; }
  // Escrevendo no campo de procurar, só a lista muda. O resto da tela espera a pessoa sair dele.
  if (sala && !subir && m && CAMPOS[document.activeElement?.id]) { tDesenho = null; atrasou = true; mostrarAchados(); return; }
  if (sala) desenhar(subir);
}

document.addEventListener('focusout', e => { if (CAMPOS[e.target.id] && atrasou) { atrasou = false; setTimeout(desenharQuandoDer); } });
document.addEventListener('pointerdown', e => { if (e.target.tagName === 'SELECT') e.target.dataset.aberto = 1; });
for (const t of ['change', 'focusout']) document.addEventListener(t, e => { if (e.target.dataset?.aberto) delete e.target.dataset.aberto; }, true);

// O juiz só fica sabendo que a pessoa está aqui quando faz diferença: se ela voltou, ou se o prazo acaba e ela só olhou.
for (const t of ['pointerdown', 'pointermove', 'keydown', 'wheel']) document.addEventListener(t, () => { if (sala) sala.toque = Date.now(); }, { passive: true });
function darSinal(s, agora) {
  const S = s.S, eu = euNaSala(); if (!S.m || !s.toque || Date.now() - s.toque < 300 || document.body.classList.contains('pedindo')) return;
  if (eu.longe || (!S.tocou && !eu.pronto && S.fase !== 'jogo' && S.fase !== 'leilao' && S.ate - agora < 12e3 && S.ate > agora)) { s.toque = 0; pedir('aqui'); }
}
function baterSala() {
  const s = sala, S = s.S; if (!S) return;
  const agora = agoraSala(), calado = Date.now() - s.visto; darSinal(s, agora);
  if (S.fase === 'jogo' && S.jogo) {
    const J = S.jogo, meia = J.meia, x = agora - J.inicio, noMeio = x >= meia && x < meia + J.intervalo;
    // Quem estava adiantado quando a velocidade mudou espera; o relógio nunca volta.
    const visto = `${S.veloz} ${S.dono}`, min = Math.max(s.min, Math.min(J.ate, x < meia + J.intervalo ? Math.min(45, Math.floor(x / meia * 45)) : Math.min(90, 45 + Math.floor((x - meia - J.intervalo) / meia * 45))));
    if ((min !== s.min || noMeio !== s.noMeio || visto !== s.veloVisto) && Date.now() - apertou > 800) { s.veloVisto = visto; s.min = min; s.noMeio = noMeio; montarJogo(); }
    perguntarNaSala(agora);
    // Acabou o prazo de alguém: o resultado já pode vir.
    if (calado > 300 && J.jogos.some(g => g.lances.some(l => l.prazo && l.prazo + 60 < agora))) s.pedirEm ||= Date.now() + Math.random() * 200;
    if (J.ate < 90 && !noMeio && (J.ate === 45 ? x >= meia + J.intervalo : J.ate - min < 8) && calado > 400) s.pedirEm ||= 1;
  }
  if (S.ate && agora > S.ate + 150 && calado > 700) s.pedirEm ||= Date.now() + Math.random() * 400;
  if (calado > (s.canal.vivo ? 8000 : S.fase === 'leilao' ? 900 : 2500)) s.pedirEm ||= 1;
  if (s.pedirEm && Date.now() >= s.pedirEm) buscarSala();
  const falta = Math.max(0, S.ate - agora), r = $('#sala .conta'); if (r) r.textContent = S.ate && S.fase !== 'jogo' && S.fase !== 'leilao' ? `${Math.floor(falta / 60e3)}:${String(Math.floor(falta / 1e3) % 60).padStart(2, '0')}` : '';
  if (vivo && S.fase === 'leilao') { const i = $('.martelo .tempo i'); if (i) i.style.width = Math.min(100, falta / vivo.tudo * 100) + '%'; }
}
function montarJogo() {
  const s = sala, S = s.S, c = m && C.eu(m); if (!m) return;
  const feitos = quadro(S.jogo, Math.max(0, s.min), c, s.adiante.flatMap(x => x.ordem), m.clubes), g = feitos.find(f => f.meu), data = { copa: S.jogo.copa, rodada: S.jogo.rodada }, fez = new Map();
  for (const f of feitos) { const x = f.p.lances.findLast(l => l.tipo === 'gol' || (l.tipo === 'penalti' && l.prazo > agoraSala())); if (x) fez.set(f, x); }
  s.nomes ||= new Map(); for (const c of m.clubes) for (const j of c.elenco) s.nomes.set(j.id, j.nome);
  jogo = { data, feitos, g, lado: g && (g.a === c.id ? 0 : 1), eu: g && g.p.lados[g.a === c.id ? 0 : 1], nomes: s.nomes, parado: s.noMeio, painel: jogo?.painel || false, fez, grupos: agrupar(data, feitos, g).filter(Boolean) };
  if (s.noMeio && !s.abriu) { s.abriu = true; jogo.painel = true; } else if (!s.noMeio && s.abriu) { s.abriu = false; jogo.painel = false; sel = null; }
  if (g) telaJogo();
  else app.innerHTML = `<div class="pilha rodada"><section class="placar vivo">${relogioHtml(jogo, s.min >= 90 ? 'Fim de jogo' : s.noMeio ? 'Intervalo' : `${Math.max(0, s.min)}'`)}<p class="ultimo">${c ? 'Seu time não joga esta fase. Acompanhe os outros.' : 'Você escolhe seu time quando a rodada acabar.'}</p>${s.min >= 90 ? '' : `<div class="lado" style="justify-content:center">${velozNaSala()}</div>`}</section>${quadroHtml(jogo, linhaDe(jogo, s.min))}</div>`;
}

/* a faixa de cima: fase, relógio e quem está pronto */
const euNaSala = () => sala.S.tecnicos.find(t => t.id === sala.S.eu);
const botaoPronto = (texto = 'Pronto') => { const S = sala.S, l = S.tecnicos.filter(t => t.presente && (S.fase !== 'jogo' || S.jogo.jogos.some(g => g.a === t.clube || g.b === t.clube))), eu = euNaSala(); return bt('pronto', `${eu.pronto ? 'Esperando' : texto}, ${l.filter(t => t.pronto).length} de ${l.length}`, { classe: 'go', on: eu.pronto }); };
function trocarPronto() { const b = $('#app [data-a=pronto]'); if (b) b.outerHTML = botaoPronto(textoPronto()); }
const textoPronto = () => { const S = sala.S; return S.fase === 'jogo' ? 'Começar o 2º tempo' : S.fase === 'janela' && S.leilaoVem ? 'Ir para o leilão' : S.fase === 'marcar' && !marcados.size ? 'Seguir sem marcar' : 'Pronto'; };
function barraSala() {
  const S = sala.S, e = $('#sala'); e.hidden = false;
  // Quem abriu a sala, já pronto, pode seguir sem quem está atrasando.
  const eu = euNaSala(), espera = S.dono === S.eu && eu.pronto && ['janela', 'virada', 'marcar', 'jogo'].includes(S.fase), segura = t => espera && t.id !== S.eu && t.presente && !t.pronto && (S.fase !== 'jogo' || (sala.noMeio && S.jogo?.jogos.some(g => g.a === t.clube || g.b === t.clube)));
  const html = `<div><b>${S.fase === 'janela' && S.leilaoVem ? 'Leilão a seguir' : FASE[S.fase]}</b><span class="conta num"></span><span class="gente">${S.tecnicos.map(t => `<i class="${t.presente ? '' : 'longe'} ${t.pronto ? 'sim' : ''}" title="${esc(t.nome)}: ${t.presente ? (t.pronto ? 'pronto' : 'escolhendo') : 'fora da sala, um robô escala por ele'}">${esc(t.nome.slice(0, 8))}</i>${segura(t) ? bt('naoEsperar', 'Não esperar', { v: t.id }) : ''}`).join('')}</span>${bt('placarSala', 'Placar')}</div>${eu.longe ? '<p>A sala não está esperando você. Toque em qualquer lugar para voltar.</p>' : ''}`;
  if (sala.barra !== html) { sala.barra = html; e.innerHTML = html; for (const t of document.querySelectorAll('.tecnicos')) t.outerHTML = tecnicosHtml(); }
}
function espera() {
  const S = sala.S, dono = S.dono === S.eu, link = `${location.origin}${location.pathname}?sala=${S.codigo}`;
  app.innerHTML = `<div class="papel pilha"><div><h1>Sala ${esc(S.codigo)}</h1><p>Passe o código <b>${esc(S.codigo)}</b> para a turma digitar na tela inicial, ou mande o link.</p></div><div class="lado"><input type="text" readonly value="${esc(link)}" aria-label="Link da sala" style="flex:1 1 220px">${bt('copiar', 'Copiar link', { v: link })}</div>
  <div><h2>${S.tecnicos.length} de 10 técnicos</h2><div class="lista">${S.tecnicos.map(t => `<div class="linha" style="grid-template-columns:1fr auto"><b>${esc(t.nome)}</b><span class="mudo">${t.id === S.dono ? 'abriu a sala' : t.presente ? 'na sala' : 'saiu'}</span></div>`).join('')}</div></div>
  <div class="pilha"><h2>${S.real ? 'Jogadores reais' : 'Jogadores inventados'}</h2>${S.real ? '<p>Os times entram com os elencos de verdade.</p>' : dono ? `<form id="reais" class="senha"><label>Código de jogadores${campoCodigo('codigo')}</label><button>Usar</button></form>` : '<p>Quem abriu a sala pode colocar o código de jogadores.</p>'}</div>
  <fieldset ${dono ? '' : 'disabled'}><legend>Países</legend><div class="paises">${C.PAISES.map(p => `<label class="lado"><input type="checkbox" data-pais="${p}" ${S.paises.includes(p) ? 'checked' : ''}>${p}</label>`).join('')}</div><p class="mudo">Só o Brasil traz as Séries A, B, C e D, uma em cada divisão.</p></fieldset>
  <div><h3>Rodadas por temporada</h3><div class="lado">${VOLTAS_DE.map(([v, t]) => bt('voltasSala', t, { v, on: S.voltas === v, off: !dono })).join('')}</div><p class="mudo">${SOBRE_VOLTAS}</p></div>
  ${velozSala()}<div class="lado">${dono ? bt('comecarSala', 'Começar a liga', { classe: 'go' }) : '<p>Quem abriu a sala começa a liga.</p>'}${bt('sair', 'Sair')}</div></div>`;
}
const velozSala = () => { const S = sala.S, dono = S.dono === S.eu; return `<div><h3>Duração da partida</h3><div class="lado">${[[1, '1 minuto'], [2, '30 segundos'], [4, '15 segundos']].map(([v, t]) => bt('velozSala', t, { v, on: S.veloz === v, off: !dono })).join('')}</div></div>`; };
// Entre amigos, qualquer um marca qualquer um. Quem está com a página aberta volta sozinho ao mexer em algo.
function tecnicosHtml() {
  const S = sala.S, l = [...S.tecnicos].sort((a, b) => b.pontos - a.pontos), ver = id => m?.clubes.find(c => c.id === id);
  return `<table class="liga art tecnicos"><tbody>${l.map((t, i) => { const c = ver(t.clube); return `<tr class="${t.id === S.eu ? 'eu' : ''}" ${tinta(c)}><td class="num">${i + 1}</td><td><b>${esc(t.nome)}</b>${c ? `<small>${esc(c.nome)}, Divisão ${c.div}</small>` : ''}</td><td class="num">${t.pontos} ponto${t.pontos === 1 ? '' : 's'}</td>${m ? `<td><div class="lado">${bt('presente', 'Presente', { v: t.id, on: t.presente })}${bt('ausente', 'Ausente', { v: t.id, on: !t.presente })}</div></td>` : ''}</tr>`; }).join('')}</tbody></table>`;
}
function placarHtml() {
  const S = sala.S, l = S.tecnicos;
  return `<h2>Placar de técnicos</h2>${tecnicosHtml()}
  ${m ? '<p class="mudo">Qualquer um pode marcar. A sala não espera quem está ausente, e um robô escala por ele. Quem mexer em algo na própria tela volta a ficar presente.</p>' : ''}
  ${l.some(t => t.feitos.length) ? `<div>${l.flatMap(t => t.feitos.map(f => `<p>${esc(t.nome)}: ${esc(f.motivo)}, ${f.ano}ª temporada, <b>+${f.n}</b></p>`)).join('')}</div>` : ''}
  <p class="mudo">Título: 10 na Divisão 1, 7 na 2, 5 na 3 e 4 na 4. Acesso sem título: 2. Copa: 6 na grande e 3 na pequena. Artilheiro: 1. Sala ${esc(S.codigo)}, com jogadores ${S.real ? 'reais' : 'inventados'}.</p>`;
}
function placarSala() { abrir(`<div class="lado" style="justify-content:flex-end">${bt('fechar', 'Fechar')}</div>${placarHtml()}${sala.S.fase !== 'jogo' && m ? velozSala() : ''}`); }
const marcarGente = (pedido, id, ok) => pedir(pedido, id).then(r => { if (sala && r.erro === undefined && !r.recusa) avisar(ok); });

// Uma tela com defeito não pode prender a pessoa: ela sempre tem por onde seguir.
function desenharSala(subir) {
  try { telaDaSala(subir); } catch (e) {
    console.error('tela', m?.passo, e); const anda = ['resumo', 'fim'].includes(m?.passo) && !m.resumo?.acaso && !(m.resumo?.oferta && !m.resumo.oferta.fim);
    app.innerHTML = `<div class="papel pilha"><h1>Esta tela não abriu</h1><p>A sala e o seu time estão salvos. Se não der para continuar, espere o tempo acabar: a sala segue sozinha.</p><div class="lado">${anda ? bt('seguir', 'Continuar', { classe: 'go' }) : ''}${bt('atualizar', 'Abrir de novo', { classe: anda ? '' : 'go' })}</div></div>`;
  }
}
function telaDaSala(subir) {
  const S = sala.S;
  if (!S) return;
  if (!m) espera();
  else {
    m.clubes.forEach(conferirCraques); for (const j of [...m.leilao, ...(m.pool || [])]) delete j.apagado;
    vivo = null;
    if (S.fase === 'jogo') { sala.min = -1; baterSala(); }
    else if (m.passo === 'escolha') escolha();
    else if (S.fase === 'marcar') leilao();
    else if (S.fase === 'leilao') {
      const L = S.leilao.lote, chave = `${L.j.id} ${L.atual} ${L.vendido}`;
      if (sala.lote !== chave) { sala.lote = chave; sala.tudo = Math.max(1000, S.ate - agoraSala()); }
      vivo = { lote: L, vendido: L.vendido, fila: { length: S.leilao.falta }, tudo: sala.tudo, resta: Math.max(0, S.ate - agoraSala()) }; telaLote();
    } else (TELAS[m.passo] || escritorio)();
  }
  if (subir) scrollTo(0, 0);
}
const dizer = async (p, ok) => { const r = await p; if (r.erro === undefined && !r.recusa) { fechar(); if (ok) avisar(ok); } };
// Na sala a partida segue: a janela tem prazo, e quando ele acaba vale o padrão.
const chaveDe = l => `${sala.S.jogo.rodada} ${sala.S.jogo.copa} ${l.tipo} ${l.minuto} ${l.id}`;
function responderSala() { sala.respondidas.add(chaveDe(pergunta.l)); fecharPergunta(); }
function perguntarNaSala(agora) {
  const s = sala, S = s.S, J = S.jogo, meu = J.jogos.find(g => g.meu);
  if (pergunta) {
    const falta = pergunta.l.prazo - agora - 300, i = $('#modal .prazo i'); if (i) i.style.width = `${Math.max(0, falta / pergunta.tudo * 100)}%`;
    if (falta <= 0) responderSala(); return;
  }
  if (Date.now() - apertou < 800 || !jogo?.g || !meu) return;
  for (const l of meu.lances) if (l.prazo - 1500 > agora && l.minuto <= s.min && l.lado === jogo.lado && !s.respondidas.has(chaveDe(l)) && (l.tipo === 'lesao' || l.podem)) {
    if (perguntar(l)) { pergunta.tudo = l.prazo - agora; return; }
    s.respondidas.add(chaveDe(l));
  }
}
const contaJa = async (qual, v) => { const r = await pedirJa({ faz() { C[qual](C.eu(m), v); } }, qual, v); if (r.erro === undefined && !r.recusa) avisar(aindaDeve()); };
const NA_SALA = {
  escudosSala() { const s = sala; if (s.puxando) return; s.puxando = true; avisar('Buscando os escudos…'); escudosDaSala(s).then(ok => avisar(ok ? 'Escudos atualizados' : 'Não deu para buscar os escudos agora. Os que você tinha continuam valendo.')).finally(() => { s.puxando = false; }); },
  sair() { sairSala(); }, copiar(v) { navigator.clipboard?.writeText(v).then(() => avisar('Link copiado'), () => avisar('Copie o link do campo')); },
  comecarSala() { pedir('comecar'); }, voltasSala(v) { pedir('voltas', +v); }, placarSala, velozSala(v) { pedir('veloz', +v).then(() => { if (!$('#modal').hidden) placarSala(); else desenhar(); }); },
  assinar(v) { fechar(); avisar('Patrocínio assinado'); pedirJa({ faz() { C.patrocinar(m, v); } }, 'patrocinar', v); },
  presente(v) { const t = sala.S.tecnicos.find(t => t.id === +v); if (!t.presente) marcarGente('presente', t.id, `${t.nome} voltou a contar. Com a página fechada, fica ausente de novo em cerca de 1 minuto.`); },
  ausente(v) { const t = sala.S.tecnicos.find(t => t.id === +v); if (t.presente) marcarGente('ausente', t.id, `A sala não espera mais por ${t.nome}.`); },
  sairPartida() { const s = sala, sai = () => { if (sala === s) sairSala('Você saiu da partida. Seu time ficou guardado.'); }; pedir('ausente', s.lugar.id).then(sai, sai); },
  naoEsperar(v) { const t = sala.S.tecnicos.find(t => t.id === +v); dizer(pedir('naoEsperar', t.id), `A sala não espera mais por ${t.nome}. Se mexer em algo, volta a contar.`); },
  pronto() { const sim = !euNaSala().pronto; if (sim && sala.S.fase === 'janela' && m.passo === 'escritorio' && faltaPatrocinio()) return; pedirJa({ faz() { euNaSala().pronto = sim; } }, 'pronto', sim); },
  assumir(v) { dizer(pedir('assumir', +v)); },
  comprar(v) { const { j } = achar(v); dizer(pedir('comprar', j.id), `${j.nome} chegou`); },
  vender(v) { const { j } = achar(v); dizer(pedir('vender', j.id), `${j.nome} foi vendido`); },
  venderPor(v) { const [a, b] = v.split('|').map(x => achar(x).j); dizer(pedir('vender', a.id, b.id), `${a.nome} saiu e ${b.nome} chegou`); },
  aVenda(v) { const { j } = achar(v); dizer(pedir('aVenda', j.id), j.aVenda ? `${j.nome} fica` : `${j.nome} vai para o próximo leilão`); },
  convencer(v) { const { j } = achar(v); dizer(pedir('convencer', j.id), `${j.nome} fica mais uma temporada`); },
  renovar(v) { const [id, n] = v.split('|'), { j } = achar(id); dizer(pedir('renovar', j.id, +n), `${j.nome} renovou`); },
  olheiro(v) { pedir('olheiro', achar(v).j.id).then(r => { if (sala && !r.erro && !r.recusa) cartao(v); }); },
  melhores() { sel = null; pedirJa({ faz() { C.escalarMelhores(C.eu(m)); } }, 'melhores'); },
  camisa(v) {
    if (jogo?.g && plano) { ajustarPlano(idDe(v)); return montarJogo(); }
    const c = C.eu(m), id = idDe(v);
    if (!sel) sel = id; else if (sel === id) sel = null; else {
      const vivoJ = sala.S.fase === 'jogo', dentro = vivoJ ? jogo.eu.campo.some(x => x.j.id === sel) : c.tatica.titulares.includes(sel), [sai, entra] = dentro ? [sel, id] : [id, sel];
      sel = null; if (!vivoJ) avisarMachucado(c, entra); pedirJa(vivoJ ? { ordem: { tipo: 'troca', sai, id: entra } } : { faz() { const c = C.eu(m); if (c.tatica.titulares.includes(sai)) C.trocarTitular(c, sai, entra); } }, vivoJ ? 'trocar' : 'titular', sai, entra);
    }
    if (jogo) montarJogo(); else desenhar();
  },
  veloz(v) { dizer(pedir('veloz', +v)); },
  mexer() { jogo.painel = !jogo.painel; sel = null; montarJogo(); },
  postura(v) { pedirJa(sala.S.fase === 'jogo' ? { ordem: { tipo: 'postura', v } } : { faz() { C.eu(m).tatica.postura = v; } }, 'postura', v); },
  bater(v) { const k = pergunta.l.minuto; responderSala(); pedir('penalti', k, idDe(v)); },
  entra(v) { const sai = pergunta.l.id; responderSala(); pedirJa({ ordem: { tipo: 'troca', sai, id: idDe(v) } }, 'trocar', sai, idDe(v)); },
  sacrificio() { const id = pergunta.l.id; responderSala(); pedir('fica', id); },
  formar(v) { escolherFormacao(v); montarJogo(); }, largarPlano() { plano = null; montarJogo(); },
  confirmarPlano() { const l = paresDoPlano(); plano = null; pedirJa({ ordem: l.map(([sai, id]) => ({ tipo: 'troca', sai, id })) }, 'trocas', l); },
  melhorar(v) { dizer(pedir('melhorar', v), 'Melhoria feita'); },
  // O valor muda na hora do toque. Sem isso a pessoa tocava de novo, achando que não tinha ido, e pegava dois empréstimos.
  emprestar(v) { contaJa('emprestar', +v); }, quitar(v) { contaJa('quitar', +v); }, ampliar() { dizer(pedir('ampliar'), 'Melhoria feita'); },
  acaso(v) { pedir('acaso', +v); }, oferta(v) { pedir('oferta', v); }, seguir() { pedir('seguir'); }, depoisFim() { pedir('seguir'); }, recusar() { pedir('recusar'); }, verAres() { fechar(); pedir('ares'); }, multa() { dizer(pedir('multa'), 'A multa entra a partir da próxima rodada'); }, limparAvisos() { pedir('limparAvisos'); },
  aceitar(v) { fechar(); pedir('aceitar', +v); aba = 'time'; },
  marcar(v) { pedirJa({ faz() { if (!marcados.delete(v) && marcados.size < 4) marcados.add(v); } }, 'marcar', idDe(v)); },
  lance() { const L = sala.S.leilao.lote; pedir('lance', L.j.id, C.proximoLance(L)); },
};
Object.assign(ACOES, {
  voltarSala(v) { const x = lugares().find(l => l.codigo === v); if (x) abrirLugar(x); },
  esquecerSala(v) { abrir(`<h2>Tirar a sala ${esc(v)}?</h2><p>Ela continua para os outros, mas este aparelho perde o seu lugar nela.</p><div class="lado">${bt('fechar', 'Deixar')}${bt('esquecerJa', 'Tirar', { v, classe: 'mal' })}</div>`); },
  esquecerJa(v) { esquecer(v); fechar(); desenhar(); },
});
document.addEventListener('change', e => { if (e.target.dataset.pais && sala) pedir('paises', [...document.querySelectorAll('[data-pais]:checked')].map(x => x.dataset.pais)); });

/* ---------- telas grandes ---------- */
// Em tela grande, tudo fica 10% maior, na mesma proporção (número do Filipe; mais que isso ele achou grande demais). Notebook e celular ficam como estão.
function ajustarTela() {
  const z = Math.min(innerWidth * 0.88 / 1480, innerHeight / 820, 1.1), e = document.documentElement, grande = z > 1.03;
  e.style.setProperty('--z', grande ? z.toFixed(3) : 1); e.classList.toggle('grande', grande);
}
ajustarTela(); addEventListener('resize', ajustarTela);

/* ---------- versão nova ---------- */
// versao.txt muda a cada publicação. Página aberta há tempo avisa, mas nunca no meio de uma partida.
let versaoAberta = '', versaoVista = 0, temNova = false;
async function verVersao() {
  if (document.hidden || temNova || Date.now() - versaoVista < 120e3) return; versaoVista = Date.now();
  try {
    const r = await fetch('versao.txt', { cache: 'no-store' }), t = r.ok ? (await r.text()).trim() : ''; if (!/^[0-9a-f]{12}$/.test(t)) return;
    versaoAberta ||= t; temNova = t !== versaoAberta;
  } catch { /* sem internet: tenta depois */ }
}
setInterval(() => {
  if (Date.now() - versaoVista > 600e3) verVersao();
  const e = $('#versao'), mostra = temNova && !emJogo(); if (e.hidden === !mostra) return;
  e.innerHTML = mostra ? `<span>Saiu uma versão nova do jogo. Seu progresso fica salvo.</span>${bt('atualizar', 'Atualizar')}` : ''; e.hidden = !mostra;
}, 1000);
ACOES.atualizar = () => location.reload();
document.addEventListener('visibilitychange', verVersao); verVersao();

const meuLugar = LINK && lugares().find(l => l.codigo === LINK);
if (meuLugar) abrirLugar(meuLugar); else { desenhar(); atualizarLista(); }
