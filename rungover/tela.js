// Interface. Tudo que vem de outros jogadores entra como texto, nunca como HTML.
import { Partida, MAX } from './partida.js';
import { Pintura, Mapinha, CAMERAS } from './pintura.js';
import { Corrida } from './corrida.js';
import { pista, sortearPista, CENARIOS } from './pistas.js';
import { PODERES, DURA, garrafaEm } from './poderes.js';
import { TINTAS, NOMES_CORES, MODELOS, GARAGEM, doRobo, retrato } from './carros.js';
import { svg } from './icones.js';
import { real } from './rede.js';
import { apelido, registrar, RECUSAS } from '../ranking/ranking.js';
import * as som from './som.js';

const $ = i => document.getElementById(i);
const el = (tag, attrs = {}, ...filhos) => {
  const e = document.createElement(tag);
  for (const k in attrs) k === 'onclick' ? e.addEventListener('click', attrs[k]) : k === 'disabled' ? e.disabled = attrs[k] : k === 'class' ? e.className = attrs[k] : e.setAttribute(k, attrs[k]);
  e.append(...filhos.filter(f => f != null)); return e;
};
const icone = k => { const d = document.createElement('div'); d.innerHTML = svg(k); return d.firstChild; };
const guarda = (loja, k, v) => { try { return v === undefined ? loja().getItem('rungover.' + k) : v === null ? loja().removeItem('rungover.' + k) : loja().setItem('rungover.' + k, v); } catch { return null; } };
const local = (k, v) => guarda(() => localStorage, k, v), aba = (k, v) => guarda(() => sessionStorage, k, v);
const tempo = ms => ms ? `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')},${String(Math.floor(ms / 10) % 100).padStart(2, '0')}` : '–';
const mudar = (e, t) => { if (e.textContent !== t) e.textContent = t; };

// Quem recarrega a página continua sendo a mesma pessoa; aba duplicada é outra.
const voltou = performance.getEntriesByType('navigation')[0]?.type === 'reload';
const eu = { id: (voltou && aba('id')) || Math.random().toString(36).slice(2, 10), nome: apelido() || local('nome') || '', cor: Number(local('cor') ?? Math.floor(Math.random() * 10)) % 10, carro: Number(local('modelo') ?? GARAGEM[Math.floor(Math.random() * 5)]) % MODELOS.length };
aba('id', eu.id); if (!voltou) aba('sala', null);

let pintura; try { pintura = new Pintura($('tela'), (Number(local('qualidade')) || 0) - 1, n => local('qualidade', n)); } catch (e) { $('estado').textContent = 'Este navegador está sem aceleração gráfica (WebGL), e o jogo precisa dela. Ligue nas configurações ou tente outro navegador.'; $('entrada').querySelectorAll('button').forEach(b => { b.disabled = true; }); throw e; }
const mapa = new Mapinha($('mapa'));
pintura.modo = (Number(local('camera')) || 0) % CAMERAS.length;
let jogo = null, entrando = false, alvoVisto = null;

// ---- garagem
function vitrine() {
  $('vitrine').replaceChildren(retrato(eu.carro, eu.cor, 5), MODELOS[eu.carro]);
  [...$('cores').children].forEach((b, i) => b.setAttribute('aria-pressed', i === eu.cor)); local('cor', eu.cor); local('modelo', eu.carro);
}
TINTAS.forEach((t, i) => $('cores').append(el('button', { type: 'button', style: `--c:${t}`, 'aria-label': NOMES_CORES[i], onclick: () => { eu.cor = i; vitrine(); } })));
const passarCarro = d => { eu.carro = GARAGEM[(GARAGEM.indexOf(eu.carro) + d + GARAGEM.length) % GARAGEM.length]; vitrine(); };
$('antes').onclick = () => passarCarro(-1); $('depois').onclick = () => passarCarro(1);
$('nome').value = eu.nome; $('nome').oninput = () => { eu.nome = $('nome').value.trim(); local('nome', eu.nome); };
vitrine();

// ---- entrar e sair
const estado = t => { $('estado').textContent = t; };
// endereço de teste: a prévia de um PR na Vercel ou o próprio computador. O apelido só é reservado no site de verdade
const PREVIA = /^(localhost|127\.0\.0\.1|hangover-games-.+\.vercel\.app)$/.test(location.hostname);
const linkConvite = c => location.href.split('#')[0] + '#sala-' + c.toLowerCase();
async function entrar(codigo, sozinho) {
  if (entrando || jogo) return;
  eu.nome = $('nome').value.trim();
  if (!eu.nome) { estado('Escreva seu apelido para entrar.'); $('nome').focus(); return; }
  if (!/^[A-Z0-9]{4}$/.test(codigo)) { estado('O código da sala tem 4 letras.'); $('codigo').focus(); return; }
  som.ligar(); entrando = true; const bs = [$('criar'), $('entrar'), $('treinar')]; bs.forEach(b => { b.disabled = true; }); estado(sozinho ? 'Chamando os robôs…' : 'Entrando na sala…');
  try {
    // o nome na pista é o apelido do ranking; se o ranking não responder, o jogo segue assim mesmo. Em teste (?local) e nas prévias não reserva nada
    const r = real && !PREVIA ? await registrar(eu.nome) : 'ok'; if (r === 'ocupado' || r === 'invalido') throw new Error(r);
    const p = new Partida(codigo.toLowerCase(), eu, acontece, atualizar);
    p.guardado = v => v === undefined ? (() => { try { return JSON.parse(aba('corrida')); } catch { return null; } })() : aba('corrida', v && JSON.stringify(v));
    await p.entrar(); jogo = p; painelFeito = '';
    aba('sala', codigo); history.replaceState(null, '', '#sala-' + codigo.toLowerCase());
    estado(''); $('inicio').hidden = true; $('topo').hidden = false; $('convite').textContent = 'Convidar · ' + codigo;
    if (sozinho) { while (jogo === p && !p.g) await new Promise(r => setTimeout(r, 100)); p.configurar({ b: 7, n: 4 }); p.comecar(); }
    atualizar();
  } catch (e) {
    console.warn('rungover: entrada', e);
    if (RECUSAS[e.message] && !sozinho) $('codigo').value = codigo;
    estado(RECUSAS[e.message] || (e.message === 'cheia' ? 'Essa sala já está com 10 pessoas.' : 'Não deu para entrar agora. Tente de novo em alguns segundos.'));
  }
  entrando = false; bs.forEach(b => { b.disabled = false; });
}
const L = 'ABCDEFGHJKMNPQRSTUVWXYZ', sorteado = () => Array.from({ length: 4 }, () => L[Math.floor(Math.random() * L.length)]).join('');
$('criar').onclick = () => entrar(sorteado()); $('treinar').onclick = () => entrar(sorteado(), true);
$('entrada').onsubmit = e => { e.preventDefault(); entrar($('codigo').value.trim().toUpperCase()); };
$('sair').onclick = async () => { const j = jogo; jogo = null; aba('sala', null); aba('corrida', null); history.replaceState(null, '', location.pathname + location.search); $('inicio').hidden = false; $('topo').hidden = $('painel').hidden = $('hud').hidden = $('aviso').hidden = true; document.body.classList.remove('borrado'); $('espuma').hidden = true; som.rodar(0, 0, 0, false); vitrineDaCasa(); await j?.sair(); };
let volta = 0;
$('convite').onclick = async () => {
  const cod = jogo.codigo.toUpperCase(), c = $('convite');
  try { await navigator.clipboard.writeText(`Bora correr no Rungover? Sala ${cod}: ${linkConvite(cod)}`); c.textContent = 'Convite copiado'; } catch { c.textContent = 'Código: ' + cod; }
  clearTimeout(volta); volta = setTimeout(() => { c.textContent = 'Convidar · ' + cod; }, 2200);
};
const rotuloSom = () => { $('som').textContent = som.mudo ? 'Ligar som' : 'Tirar som'; }; rotuloSom();
$('som').onclick = () => { som.trocarMudo(); rotuloSom(); };

// ---- teclado
const TECLAS = { KeyW: 'w', ArrowUp: 'w', KeyS: 's', ArrowDown: 's', KeyA: 'a', ArrowLeft: 'a', KeyD: 'd', ArrowRight: 'd', ShiftLeft: 'turbo', ShiftRight: 'turbo', Space: 'mao', KeyE: 'poder' }, baixo = new Set();
const passar = () => { if (jogo) jogo.teclas = { gas: baixo.has('w'), freio: baixo.has('s'), vira: baixo.has('d') - baixo.has('a'), mao: baixo.has('mao'), turbo: baixo.has('turbo'), poder: baixo.has('poder') }; };
const naPista = () => jogo?.g?.f === 'corre';
addEventListener('keydown', e => { if (e.code === 'KeyQ' && naPista() && !e.ctrlKey && !e.metaKey && !e.altKey) { const co = jogo.corrida, c = co?.dono; if (!e.repeat && c?.outro && !c.fim) { co.trocar(c); som.toca.troca(); } return; } if (e.code === 'KeyC' && naPista() && !e.repeat && !e.ctrlKey && !e.metaKey) { pintura.modo = (pintura.modo + 1) % CAMERAS.length; local('camera', pintura.modo); return; } const t = TECLAS[e.code]; if (!t || !naPista() || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); if (document.activeElement?.tagName === 'BUTTON') document.activeElement.blur(); som.ligar(); baixo.add(t); passar(); });
addEventListener('keyup', e => { const t = TECLAS[e.code]; if (t && baixo.delete(t)) { if (naPista()) e.preventDefault(); passar(); } });
addEventListener('blur', () => { baixo.clear(); passar(); });

// ---- painel: sala de espera, placar e pódio. Só refaz quando algo muda.
let painelFeito = '';
const opcoes = (rotulo, atual, lista, mando, ao) => el('div', {}, el('span', {}, rotulo), el('div', { class: 'ops' }, ...lista.map(([v, t]) => el('button', { 'aria-pressed': v === atual, disabled: !mando, onclick: () => ao(v) }, t))));
const guia = () => el('div', { class: 'guia' },
  el('div', { class: 'teclas' }, ...[['WASD', 'dirigir'], ['Shift', 'turbo'], ['Espaço', 'freio de mão'], ['E', 'usar poder'], ['Q', 'trocar de poder'], ['C', 'trocar a câmera']].map(([k, t]) => el('span', {}, el('kbd', {}, k), t)), el('span', { class: 'dica' }, 'Freie antes das curvas fechadas: rápido demais, o carro abre e sai da pista. Nas mais apertadas, puxe o freio de mão para virar de lado; isso também enche o turbo. Nas rampas, entre reto: no ar o carro não faz curva, e cair dentro da pista enche o turbo. As setas azuis no chão dão um empurrão.')),
  el('div', { class: 'poderes' }, ...Object.entries(PODERES).map(([k, p]) => el('div', {}, icone(k), p.nome, el('small', {}, p.faz)))));

function atualizar() {
  if (!jogo) return; const g = jogo.g, p = $('painel');
  $('aviso').hidden = jogo.sala.conectado(); mudar($('aviso'), 'Sem conexão. Tentando voltar…');
  if (!g) { p.hidden = true; return; }
  const js = jogo.jogadores, mando = jogo.mando, dono = js.find(x => x.id === g.h)?.nome || 'Quem criou a sala';
  const marca = JSON.stringify([g.f, g.k, g.cfg, g.res, g.h, js.map(x => [x.id, x.nome, x.cor, x.carro])]);
  if (marca !== painelFeito) { painelFeito = marca; const foco = document.activeElement?.closest?.('#painel') && document.activeElement.textContent; p.replaceChildren(...(g.f === 'sala' ? [espera(g, js, mando, dono)] : g.f === 'placar' || g.f === 'fim' ? [placar(g, js, mando, dono)] : [])); if (foco) [...p.querySelectorAll('button')].find(b => b.textContent === foco)?.focus(); }
  p.hidden = g.f === 'corre'; $('hud').hidden = g.f !== 'corre' || !jogo.corrida;
  if (g.f === 'corre' && !jogo.corrida) { p.hidden = false; }
  const s = $('conta'); if (s) mudar(s, String(Math.max(0, Math.ceil((g.s - jogo.relogio()) / 1000))));
  if (g.f === 'sala' && !casa) vitrineDaCasa();
}
function espera(g, js, mando, dono) {
  const n = Math.min(g.cfg.b, MAX - js.length);
  return el('div', { class: 'sala' },
    el('header', {}, el('h2', {}, 'Na largada'), el('span', {}, 'Sala ', el('b', {}, jogo.codigo.toUpperCase()))),
    el('ol', { class: 'pilotos' }, ...js.map(x => el('li', {}, retrato(x.carro, x.cor), el('span', { class: 'nome' }, x.nome), x.id === eu.id ? el('small', {}, 'você') : null)), ...(n > 0 ? [el('li', { class: 'vaga' }, `+ ${n} ${n === 1 ? 'robô' : 'robôs'}`)] : js.length < 2 ? [el('li', { class: 'vaga' }, 'Chame a galera pelo convite.')] : [])),
    el('div', { class: 'ajustes' },
      opcoes('Corridas', g.cfg.n, [[1, '1'], [2, '2'], [4, '4'], [6, '6']], mando, n => jogo.configurar({ n })),
      opcoes('Robôs', g.cfg.b, [[0, 'Nenhum'], [3, '3'], [5, '5'], [9, 'Encher']], mando, b => jogo.configurar({ b })),
      opcoes('Modo Ressaca', g.cfg.rs, [[false, 'Desligado'], [true, 'Ligado']], mando, rs => jogo.configurar({ rs })),
      el('p', { class: 'dica' }, 'No modo Ressaca, a 2ª e a 3ª voltas atrapalham todo mundo: pista molhada, tela girando ou farol no escuro.'),
      mando ? el('button', { class: 'go', onclick: () => jogo.comecar() }, 'Largar') : el('p', {}, `${dono} dá a largada.`)),
    guia());
}
function placar(g, js, mando, dono) {
  const fim = g.f === 'fim', vaga = Object.fromEntries(g.vagas.map(v => [v[0], v])), total = Object.entries(g.pts).filter(([id]) => vaga[id]).sort((a, b) => b[1] - a[1]);
  const tabela = el('table', { class: 'tabela' }, el('thead', {}, el('tr', {}, ...['', '', 'Piloto', 'Tempo', 'Melhor volta', 'Pontos', 'Total'].map((t, i) => el('th', i === 4 ? { class: 'mv' } : {}, t)))),
    el('tbody', {}, ...g.res.map(([i, f, m, p], n) => { const [id, nome, cor, car] = g.vagas[i]; return el('tr', { class: id === eu.id ? 'eu' : '' }, el('td', {}, String(n + 1)), el('td', {}, retrato(car, cor)), el('td', {}, nome), el('td', {}, f ? tempo(f) : 'não chegou'), el('td', { class: 'mv' }, tempo(m)), el('td', { class: 'mais' }, '+' + p), el('td', {}, String(g.pts[id] || 0))); })));
  if (!fim) return el('div', { class: 'fim' }, el('div', { class: 'linha' }, el('h2', {}, `Corrida ${g.ci + 1} de ${g.cfg.n}`), el('span', {}, g.ci + 1 < g.cfg.n ? 'Próxima pista em ' : 'Pódio em ', el('b', { id: 'conta' }))), tabela);
  const t = total.slice(0, 3), b = ['#ffc61a', '#cfd3e6', '#d98b4a'], v = vaga[t[0]?.[0]];
  return el('div', { class: 'fim' }, el('h2', {}, t[1] && t[0][1] === t[1][1] ? 'Deu empate!' : `${v?.[1]} ganhou!`),
    el('div', { class: 'podio' }, ...[1, 0, 2].map(i => t[i] ? el('div', {}, retrato(vaga[t[i][0]][3], vaga[t[i][0]][2], 3), el('b', { class: 'nome' }, vaga[t[i][0]][1]), el('span', {}, t[i][1] + ' pontos'), el('i', { style: `--b:${b[i]};--h:${[110, 78, 54][i]}px` }, String(i + 1))) : el('div'))),
    total.length > 3 ? el('p', { class: 'dica' }, total.slice(3).map(([id, p], i) => `${i + 4}º ${vaga[id][1]}, ${p}`).join('  ·  ')) : null,
    mando ? el('div', { class: 'linha' }, el('button', { onclick: () => jogo.voltar() }, 'Voltar para a sala'), el('button', { class: 'go', onclick: () => jogo.comecar() }, 'Correr de novo')) : el('p', {}, `${dono} pode começar outra.`));
}

// ---- o que acontece na corrida
let recadoAte = 0, grandeAte = 0;
const grande = (t, ms, texto) => { $('grande').className = texto ? 'texto' : ''; mudar($('grande'), t); grandeAte = performance.now() + ms; };
const recado = (t, mal) => { $('recado').className = mal ? 'mal' : ''; mudar($('recado'), t); recadoAte = performance.now() + 2200; };
const EFEITOS = { molhado: ['Pista molhada', 'O carro escorrega mais'], gira: ['Tudo girando', 'Respira fundo'], escuro: ['Apagou a luz', 'Só o farol salva'] };
const CACOS = { garrafada: '#2f9e52', teleguiada: '#e0452c', saideira: '#3d6cf0', poca: '#f5a81c' };
// quem acertou quem, no canto; e um aviso grande para quem acertou
function feito({ c, poder, de, salvo }, co) {
  const li = el('li', { class: de?.meu || c.meu ? 'meu' : '' }, el('span', { class: 'nome' }, de && de !== c ? de.nome : ''), icone(poder), el('span', { class: 'nome' }, c.nome), salvo ? icone('cafe') : null), l = $('feitos');
  l.append(li); while (l.children.length > 4) l.firstChild.remove(); setTimeout(() => li.remove(), 4500);
  if (!de?.meu || de === c || co !== jogo?.corrida) return;
  if (salvo) recado(`${c.nome} se defendeu com o café`); else { som.toca.acertou(); recado({ tontura: `${c.nome} ficou tonto!`, borra: `Você embaçou a vista de ${c.nome}!`, poca: `${c.nome} rodou na sua poça!` }[poder] || `Você acertou ${c.nome}!`); }
}
function acontece(tipo, d) {
  const co = jogo?.corrida, c = d?.c || d, vejo = co && alvoVisto && pintura.cam && Math.hypot((c?.x ?? 0) - pintura.cam.x, (c?.y ?? 0) - pintura.cam.y) < 900, nome = i => co?.carros[i]?.nome;
  if (tipo === 'nova') { casa = null; pintura.nova(d); mapa.nova(d.pista); alvoVisto = null; $('lista').replaceChildren(); $('feitos').replaceChildren(); contou = 9; return; }
  if (tipo === 'pegou') { feito(d, co); if (!d.salvo) { pintura.pancada(c.x, c.y, CACOS[d.poder] || '#ff6fb5'); if (vejo) (d.poder === 'tontura' || d.poder === 'borra' ? som.toca.mal : som.toca.vidro)(); } return; }
  if (tipo === 'garrafa') { if (d.alvo >= 0 && co?.carros[d.alvo]?.meu) { som.toca.alerta(); recado(d.tipo === 'saideira' ? 'A Saideira está vindo em você!' : 'Garrafa teleguiada atrás de você!', true); } return; }
  if (tipo === 'estouro' || tipo === 'quebrou') { const l = tipo === 'quebrou' ? d : co?.carros[d.alvo] || alvoVisto; if (l && tipo === 'quebrou') pintura.poeira(l.x, l.y, '#bff0c8', 12, 200, .4, 6); return; }
  if (tipo === 'pouso') { pintura.poeira(c.x, c.y, '#ffffff', 12, 130, .45, 9, 4); if (c.meu) { som.toca.pouso(); pintura.tremor = Math.max(pintura.tremor, 7); } }
  if (tipo === 'salto' && c.meu) som.toca.salto();
  if (tipo === 'boost') { pintura.poeira(c.x, c.y, '#19c8ff', 10, 150, .35, 5, 8); if (c.meu) som.toca.turbo(); }
  if (tipo === 'queda') { pintura.poeira(c.x, c.y, '#ffffff', 18, 160, .6, 10); }
  if (!c?.meu) return;
  if (tipo === 'atingido') { pintura.tremor = 26; const de = d.de !== c.i && nome(d.de); recado({ poca: de ? `Você passou na poça de ${de}` : 'Você passou na própria poça', tontura: `${de} te deixou tonto: volante invertido!`, borra: `${de} embaçou sua vista` }[d.poder] || `${de || 'Você mesmo'} te acertou${d.poder === 'saideira' ? ' com a Saideira' : ''}!`, true); }
  else if (tipo === 'defendeu') { som.toca.bom(); recado('O café segurou essa!'); }
  else if (tipo === 'usou') { ({ energetico: som.toca.turbo, taxi: som.toca.turbo, cafe: som.toca.bom }[d.poder] || som.toca.jogar)(); }
  else if (tipo === 'caixa') som.toca.caixa();
  else if (tipo === 'queda') { som.toca.queda(); recado('Você caiu para fora!', true); }
  else if (tipo === 'batida') { som.toca.batida(); pintura.tremor = 10; }
  else if (tipo === 'volta') { som.toca.volta(); const e = EFEITOS[co.efeito(c)]; if (e) { grande(e[0], 2400, true); recado(e[1]); } else if (c.volta === co.voltas - 1) grande('Última volta!', 2000, true); else grande('Volta ' + (c.volta + 1), 1500, true); }
  else if (tipo === 'chegou') { som.toca.fim(); grande(`${co.pos(c)}º lugar`, 6000, true); recado(tempo(c.fim)); recadoAte += 4000; }
}

// ---- painel de corrida
// o que está valendo no meu carro, com o tempo que falta
const VALENDO = [['vem', 'Garrafa chegando!', 1], ['tontura', 'Volante invertido', 1], ['borra', 'Vista embaçada', 1], ['escudo', 'Protegido', 0], ['taxi', 'Táxi', 0]].map(([k, t, mal]) => { const i = el('i'), e = el('div', { class: mal ? 'mal' : '', hidden: '' }, t, i); $('valendo').append(e); return [k, e, i]; });
let bipou = 0;
function valendo(co, c, agora) {
  let vem = 0; if (c.meu) for (const r of co.garrafas.values()) if (r.alvo === c.i) vem = Math.max(vem, 1 - (c.p - garrafaEm(r, agora)) / 60, .05);
  if (vem && agora - bipou > 420 - 320 * Math.min(1, vem)) { bipou = agora; som.toca.perto(); }
  for (const [k, e, i] of VALENDO) { const v = !c.meu || c.fim ? 0 : k === 'vem' ? vem : c[k] / DURA[k]; if (e.hidden === v > 0) e.hidden = !(v > 0); if (v > 0) i.style.transform = `scaleX(${Math.min(1, v)})`; }
}
let contou = 9, tLista = 0; const vistos = {};
// uma das duas vagas de poder; só refaz quando muda. Devolve o poder que acabou de aparecer
function vaga(id, tecla, q, co, t) {
  const gira = !!q?.poder && co.t < q.sorteio, k = q?.poder ? gira ? Object.keys(PODERES)[Math.floor(t / 90) % 9] : q.poder : '', tiros = k && !gira && q.tiros > 1 ? '×' + q.tiros : '';
  if (vistos[id] === k + gira + tiros) return ''; const novo = !vistos[id]?.startsWith(k + gira); vistos[id] = k + gira + tiros;
  const d = $(id); d.className = !k ? 'vazio' : gira ? 'gira' : ''; d.replaceChildren(...(k ? [icone(k), ...(gira ? [] : [el('kbd', {}, tecla), el('b', {}, tiros)])] : [])); return k && !gira && novo ? k : '';
}
function hud(co, c, agora) {
  const falta = (co.largada - agora) / 1000, n = Math.ceil(falta), t = performance.now();
  if (falta > 3) { grande(co.pista.nome, 100, true); mudar($('recado'), `Corrida ${jogo.g.ci + 1} de ${jogo.g.cfg.n}`); recadoAte = t + 100; }
  else if (falta > 0) { if (n !== contou) { contou = n; som.toca.bipe(); } grande(String(n), 100); }
  else if (contou && contou < 9) { contou = 0; som.toca.ja(); grande('Já!', 800); } else if (contou === 9) contou = 0;
  if (t > grandeAte) mudar($('grande'), ''); if (t > recadoAte) mudar($('recado'), co.dono ? c.contra > .8 && !c.fim ? 'Você está na contramão!' : '' : `Você entra na próxima. Assistindo ${c.nome}.`);
  if (t - tLista > 150) {
    tLista = t; const o = co.ordem(), l = $('lista'); while (l.children.length > o.length) l.lastChild.remove();
    o.forEach((q, i) => { let li = l.children[i]; if (!li) l.append(li = el('li', {}, el('b'), el('i'), el('span', { class: 'nome' }), el('span'))); li.className = q === c ? 'eu' : ''; mudar(li.children[0], String(i + 1)); li.children[1].style.setProperty('--c', TINTAS[q.cor]); mudar(li.children[2], q.nome); mudar(li.children[3], q.fim ? '✓' : ''); });
    const p = o.indexOf(c) + 1; if ($('lugar').dataset.p !== String(p)) { $('lugar').dataset.p = p; $('lugar').replaceChildren(String(p), el('small', {}, 'º')); }
    mudar($('volta'), `Volta ${Math.min(co.voltas, c.volta + 1)}/${co.voltas}`); if (falta < 0 && !$('hud').hidden) mapa.quadro(co, c); else mapa.quadro(co, c);
  }
  $('itens').hidden = !c.meu;
  const guardou = vaga('poder2', 'Q', c.outro, co, t), k = vaga('poder', 'E', c, co, t) || guardou; if (k) recado(PODERES[k].nome + ': ' + PODERES[k].faz[0].toLowerCase() + PODERES[k].faz.slice(1));
    valendo(co, c, agora); $('nitro').className = c.queima ? 'usa' : c.nitro < .15 ? 'pouco' : ''; $('nitro').firstChild.style.transform = `scaleX(${c.nitro})`;
}

// ---- a corrida que passa no fundo da tela inicial
let casa = null;
function vitrineDaCasa() {
  const ini = Date.now();
  casa = new Corrida({ pista: pista(sortearPista(Math.floor(Math.random() * CENARIOS.length))), k: 0, voltas: 99, ressaca: false, largada: ini - 1, vagas: Array.from({ length: 8 }, (_, i) => ['r' + i, '', i, doRobo(i), 1]), eu: '', relogio: () => Date.now(), mando: () => true, ao: () => {} });
  pintura.nova(casa); pintura.cam = null;
}

let antes = performance.now();
function quadro(t) {
  requestAnimationFrame(quadro); const dt = Math.min(.1, (t - antes) / 1000); antes = t;
  const co = jogo?.corrida || casa; if (!co) return;
  if (co === casa) { casa.atualizar({}); const o = casa.ordem(); return pintura.quadro(casa, o[2], dt, ''); }
  if (jogo.g.f !== 'sala') co.atualizar(jogo.teclas);
  let c = co.dono; if (!c || (c.fim && co.relogio() - co.largada - c.fim > 6000)) c = (co.ordem().find(q => !q.fim) || co.dono || co.ordem()[0]);
  if (!c) return; if (alvoVisto !== c) alvoVisto = c;
  pintura.quadro(co, c, dt, c.meu ? co.efeito(c) : '');
  const borra = !!co.dono && co.dono.borra > 0 && !co.dono.fim; document.body.classList.toggle('borrado', borra); $('espuma').hidden = !borra;
  if (jogo.g.f === 'corre') { hud(co, c, co.relogio()); }
  som.rodar(Math.hypot(c.vx, c.vy), c.queima || c.turbo > 0 || c.taxi > 0, c.deriva || c.canta, jogo.g.f === 'corre' && !(c.caiu > 0));
}
vitrineDaCasa(); requestAnimationFrame(quadro);

{ const c = /^#sala-([a-z0-9]{4})$/i.exec(location.hash)?.[1].toUpperCase();
  if (c) { $('codigo').value = c; if (aba('sala') === c && eu.nome) entrar(c); else estado(`Você foi chamado para a sala ${c}. Ponha seu apelido e clique em Entrar.`); } }
window.addEventListener('pagehide', () => { const s = jogo?.corrida?.salvar?.(); if (s) aba('corrida', JSON.stringify(s)); });
if (new URLSearchParams(location.search).has('teste')) window.rungover = { get jogo() { return jogo; }, pintura };
