// Interface: liga a partida (regras e rede) à cena em 3D. O que vem dos outros entra como texto, nunca como HTML.
import { Partida } from './partida.js';
import { LISTA, NOMES } from './bichos.js';
import { PEDIDOS, VALORES, VERSOES, NOME_MANILHA, META, dupla, parceiro, podePedir, podeCobrir, forca, nomeDa } from './regras.js';
import { real } from './rede.js';
import { apelido, registrar, RECUSAS } from '../ranking/ranking.js';
import * as som from './som.js';

const $ = i => document.getElementById(i);
const el = (tag, attrs = {}, ...filhos) => { const e = document.createElement(tag); for (const k in attrs) k === 'onclick' ? e.addEventListener('click', attrs[k]) : k === 'disabled' ? e.disabled = attrs[k] : k === 'class' ? e.className = attrs[k] : attrs[k] != null && e.setAttribute(k, attrs[k]); e.append(...filhos.filter(f => f != null)); return e; };
const loja = (l, k, v) => { try { return v === undefined ? l().getItem('truco.' + k) : v === null ? l().removeItem('truco.' + k) : l().setItem('truco.' + k, v); } catch { return null; } };
const local = (k, v) => loja(() => localStorage, k, v), aba = (k, v) => loja(() => sessionStorage, k, v);
const mudar = (e, t) => { if (e.textContent !== t) e.textContent = t; }, tecla = k => el('kbd', {}, k);

const voltou = performance.getEntriesByType('navigation')[0]?.type === 'reload';
const eu = { id: (voltou && aba('id')) || Math.random().toString(36).slice(2, 10), nome: apelido() || local('nome') || '', bicho: LISTA.includes(local('bicho')) ? local('bicho') : LISTA[Math.floor(Math.random() * LISTA.length)] };
aba('id', eu.id); if (!voltou) { aba('mesa', null); aba('sala', null); }
let jogo = null, cena = null, entrando = false;

// ---- cena: as letras precisam chegar antes, porque as cartas e o letreiro são desenhados com elas
const estado = t => { $('estado').textContent = t; };
estado('Arrumando o boteco…');
const pronta = (async () => {
  await Promise.race([Promise.all(['40px Shrikhand', '700 40px "Barlow Semi Condensed"'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 3000))]).catch(() => {});
  const { Cena } = await import('./cena.js'); cena = new Cena($('tela')); cena.casa = true; await cena.sentar(2, eu.bicho); $('estado').textContent = ''; laco();
})().catch(e => { console.error(e); estado('Não deu para abrir a mesa em 3D. O jogo precisa da aceleração gráfica (WebGL) ligada no navegador.'); document.querySelectorAll('#entrada button').forEach(b => { b.disabled = true; }); });

// ---- início
const vitrine = () => { $('quem').textContent = NOMES[eu.bicho]; local('bicho', eu.bicho); };
const passar = async d => { eu.bicho = LISTA[(LISTA.indexOf(eu.bicho) + d + LISTA.length) % LISTA.length]; vitrine(); await pronta; if (!jogo) { await cena?.sentar(2, eu.bicho); cena?.gesto(2, ['piscar', 'beijo', 'lingua', 'cocar', 'rir'][Math.floor(Math.random() * 5)]); } };
$('antes').onclick = () => passar(-1); $('depois').onclick = () => passar(1); vitrine();
$('nome').value = eu.nome; $('nome').oninput = () => { eu.nome = $('nome').value.trim(); local('nome', eu.nome); };
const PREVIA = /^(localhost|127\.0\.0\.1|hangover-games-.+\.vercel\.app)$/.test(location.hostname);
async function entrar(codigo, treino) {
  if (entrando || jogo) return; eu.nome = $('nome').value.trim() || (treino ? 'Você' : '');
  if (!eu.nome) { estado('Escreva seu apelido para entrar.'); $('nome').focus(); return; }
  if (!/^[A-Z0-9]{4}$/.test(codigo)) { estado('O código da mesa tem 4 letras.'); $('codigo').focus(); return; }
  som.ligar(); entrando = true; const bs = [...document.querySelectorAll('#entrada button')]; bs.forEach(b => { b.disabled = true; }); estado(treino ? 'Chamando os robôs…' : 'Puxando uma cadeira…');
  try {
    await pronta; if (!cena) throw new Error('3d'); const r = real && !PREVIA && !treino ? await registrar(eu.nome) : 'ok'; if (r === 'ocupado' || r === 'invalido') throw new Error(r);
    const p = new Partida(codigo.toLowerCase(), eu, acontece, atualizar); p.guardar = v => aba('mesa', JSON.stringify({ codigo, ...v })); let g = null; if (voltou) try { g = JSON.parse(aba('mesa')); if (g?.codigo !== codigo) g = null; } catch {}
    await p.entrar(g); jogo = p; zerar(); aba('sala', codigo); history.replaceState(null, '', '#mesa-' + codigo.toLowerCase()); estado(''); $('inicio').hidden = true; $('topo').hidden = false; document.body.classList.remove('casa'); rotuloConvite(); cena.casa = false;
    if (treino) { while (jogo === p && !p.g) await new Promise(r => setTimeout(r, 60)); p.configurar({ versao: treino, tempo: 0 }); p.comecar(); } atualizar();
  } catch (e) { console.warn('truco: entrada', e); if (e.message !== '3d') estado(RECUSAS[e.message] || (e.message === 'cheia' ? 'Essa mesa já está com 4 pessoas.' : 'Não deu para entrar agora. Tente de novo em alguns segundos.')); }
  entrando = false; bs.forEach(b => { b.disabled = false; });
}
const L = 'ABCDEFGHJKMNPQRSTUVWXYZ', sorteado = () => Array.from({ length: 4 }, () => L[Math.floor(Math.random() * L.length)]).join('');
$('criar').onclick = () => entrar(sorteado()); $('entrada').onsubmit = e => { e.preventDefault(); entrar($('codigo').value.trim().toUpperCase()); };
document.querySelectorAll('[data-treino]').forEach(b => { b.onclick = () => entrar(sorteado(), b.dataset.treino); });
$('sair').onclick = async () => {
  const j = jogo; jogo = null; aba('sala', null); aba('mesa', null); history.replaceState(null, '', location.pathname + location.search); for (const i of ['topo', 'painel', 'hud', 'aviso']) $(i).hidden = true; $('nomes').replaceChildren(); placas.length = 0; $('inicio').hidden = false; document.body.classList.add('casa');
  cena.limpar(); cena.casa = true; for (const i of [0, 1, 3]) cena.sentar(i, null); cena.cartasDe(2, 0); cena.sentar(2, eu.bicho); await j?.sair();
};
const rotuloConvite = () => { $('convite').textContent = 'Convidar · ' + jogo.codigo.toUpperCase(); };
$('convite').onclick = async () => { const c = jogo.codigo.toUpperCase(); try { await navigator.clipboard.writeText(`Bora um truco? Mesa ${c}: ${location.href.split('#')[0]}#mesa-${c.toLowerCase()}`); $('convite').textContent = 'Convite copiado'; } catch { $('convite').textContent = 'Código: ' + c; } setTimeout(() => jogo && rotuloConvite(), 2200); };
const rotuloSom = () => { $('som').textContent = som.mudo ? 'Ligar som' : 'Tirar som'; }; rotuloSom(); $('som').onclick = () => { som.trocarMudo(); rotuloSom(); };
{ const m = /^#mesa-([a-z0-9]{4})$/i.exec(location.hash); if (m) { $('codigo').value = m[1].toUpperCase(); if (voltou && aba('sala') === m[1].toUpperCase() && eu.nome) entrar(m[1].toUpperCase()); } }

// ---- sinais: só o nome do gesto, sem dizer o que significa
const GESTO = [['piscar', '😉', 'Piscar', 'Q'], ['beijo', '😘', 'Mandar beijinho', 'W', 'Beijinho'], ['copo', '🍺', 'Pegar o copo', 'E', 'Copo'], ['amendoim', '🥜', 'Pegar o amendoim', 'R', 'Amendoim'], ['cocar', '🤔', 'Coçar a cabeça', 'Y', 'Coçar'], ['lingua', '😛', 'Mostrar a língua', 'A', 'Língua'], ['sobrancelha', '🤨', 'Levantar a sobrancelha', 'S', 'Sobrancelha'], ['bater', '✊', 'Bater na mesa', 'D', 'Bater'], ['ombros', '🤷', 'Dar de ombros', 'X', 'Ombros'], ['rir', '😂', 'Rir', 'Z']];
$('sinais').append(...GESTO.map((g, i) => el('button', { class: i === 5 ? 'pula' : null, 'aria-label': g[2], onclick: () => { som.ligar(); jogo?.sinalizar(g[0]); } }, el('span', {}, g[1]), el('b', {}, g[4] || g[2]), tecla(g[3]))));

// ---- placas com nome, tempo e balão em cima de cada um
const placas = [], baloes = [null, null, null, null];
const rel = s => ((s - Math.max(0, jogo.lugar)) % 4 + 4) % 4, abs = r => (r + Math.max(0, jogo.lugar)) % 4;
function balao(r, texto, tipo = '', dur = 2400, legenda) { baloes[r] = { e: el('div', { class: 'balao ' + tipo }, texto, legenda ? el('span', {}, legenda) : null), ate: performance.now() + dur }; }
function desenharPlacas(agora) {
  const g = jogo?.g; if (!g || !cena) return; const m = g.f === 'jogo' ? g.m : null;
  while (placas.length < 4) { const p = el('div', { class: 'placa' }); p.b = el('div'); p.n = el('div', { class: 'n' }); p.t = el('div', { class: 'tempo' }, el('i')); p.append(p.b, p.n, p.t); $('nomes').append(p); placas.push(p); }
  for (let r = 0; r < 4; r++) {
    const s = abs(r), l = g.lug[s], p = placas[r], b = baloes[r]; if (b && agora > b.ate) baloes[r] = null; const q = baloes[r]?.e; if (p.b.firstChild !== (q || null)) p.b.replaceChildren(...(q ? [q] : []));
    if (r === 0) { p.n.hidden = true; p.t.hidden = true; p.style.transform = `translate(${innerWidth / 2}px, ${innerHeight * .6}px) translateY(-100%)`; continue; }
    const v = l && cena.naTela(r, (l.bicho === 'capivara' || l.bicho === 'boto' ? 1.57 : 1.51) - (r & 1 ? .06 : 0)); p.hidden = !v || (!q && (v[0] < -30 || v[0] > innerWidth + 30)); if (p.hidden) continue;
    // quem está fora do quadro (celular em pé) fica com a placa na beirada
    const larg = Math.max(p.n.offsetWidth, q?.offsetWidth || 0) / 2 + 8, canto = r === 3 && q && innerWidth > 760, x = Math.max(larg + (canto ? 182 : 0), Math.min(innerWidth - larg, v[0])), y = Math.max((innerWidth < 760 ? 236 : canto ? 128 : 96) + (q ? q.offsetHeight + 10 : 0), v[1]) + (q ? 0 : 0); p.style.transform = `translate(${x}px, ${y}px) translateY(-100%)`; p.style.setProperty('--c', dupla(r) ? 'var(--eles)' : 'var(--sol)');
    const vez = m && (m.fase === 'jogar' ? m.vez === s : m.fase === 'resposta' ? dupla(s) !== dupla(m.pedido.s) : m.fase === 'especial' && dupla(s) === m.esp); p.classList.toggle('vez', !!vez);
    const nota = !l.robo && !jogo.aqui(l.id) ? 'caiu' : m && m.pe === s ? 'pé' : '', marca = l.nome + '|' + nota; if (p.marca !== marca) { p.marca = marca; p.n.replaceChildren(l.nome, ...(nota ? [el('small', {}, nota)] : [])); }
    const resta = vez && g.prazo && !l.robo ? (g.prazo - jogo.relogio()) / (g.cfg.tempo * 1000) : 0; p.t.hidden = !(resta > 0); p.t.firstChild.style.transform = `scaleX(${Math.min(1, resta)})`;
  }
}

// ---- o que muda na mesa vira animação
let visto = {}; const zerar = () => { visto = {}; cobrir = false; hudFeito = painelFeito = acoesFeitas = ''; }; let cobrir = false, hudFeito = '', painelFeito = '', acoesFeitas = '';
const FALAS = { aceita: ['Desce!', 'Cai dentro!', 'Pode vir!', 'Tô pagando!'], corre: ['Tô fora…', 'Essa não.', 'Corri.', 'Leva essa.'] }, alto = p => p ? p[0].toUpperCase() + p.slice(1) : '';
function acontece(tipo, d) {
  if (!jogo || !cena) return; const r = rel(d.s), l = jogo.g.lug[d.s];
  if (tipo === 'olhar') { if (r) cena.bichos[r]?.olhar(d.y, d.p); if (cena.bichos[r]) cena.bichos[r].olhando = performance.now(); return; }
  if (tipo === 'opiniao') { if (dupla(r) === 0 && r) balao(r, d.sim ? 'Eu pagava!' : 'Corre dessa…', '', 4000); return; }
  const g = GESTO.find(x => x[0] === d.g); if (!g) return; cena.gesto(r, d.g); balao(r, g[1], 'sinal', 2300, g[2]); d.g === 'bater' ? setTimeout(som.toca.tapa, 170) : d.g === 'copo' ? setTimeout(som.toca.brinde, 380) : d.g === 'rir' ? som.gritar('ha ha ha ha', l.bicho, .7) : som.toca.sinal();
  $('narra').textContent = `${l.nome}: ${g[2].toLowerCase()}`;
}
function acompanhar() {
  const g = jogo.g, eus = Math.max(0, jogo.lugar); for (let r = 0; r < 4; r++) { const l = g.lug[abs(r)]; cena.sentar(r, l?.bicho || null); }
  if (g.f === 'sala') { if (visto.f !== 'sala') cena.limpar(); [1, 2, 3].forEach(r => cena.cartasDe(r, 0)); visto = { f: 'sala' }; return; } const m = g.m; visto.f = g.f;
  // enquanto não chegam as minhas cartas (cifradas), espera
  const c = jogo.cartas?.n === m.n && jogo.cartas?.k === g.k ? jogo.cartas : null; if (!c && jogo.lugar >= 0) return; const minhas = c?.minhas || [];
  if (cena.bichos.some((b, r) => r && !b)) return;
  const mao = g.k + '.' + m.n + '.' + eus;
  if (visto.mao !== mao) {
    const nova = !m.mesa.length && !m.vazas.length && m.fase !== 'fim'; visto = { f: g.f, mao, na: m.mesa.length, vz: m.vazas.length, fase: '', ev: Math.max(visto.ev || 0, (m.ev.filter(e => e[2] === 'deu').at(-1)?.[0]) || 0) }; cobrir = false;
    if (nova) { cena.dar(rel(m.pe), m.vira, minhas); som.toca.dar(); } else cena.arrumar(minhas.map((x, i) => [x, i]).filter(([, i]) => !m.us[eus].includes(i)), [0, 1, 2, 3].map(r => 3 - m.us[abs(r)].length), m.mesa.map(x => [rel(x.s), x.c]), m.vira, rel(m.pe));
  }
  for (const [id, s, tipo, x] of m.ev) {
    if (id <= visto.ev) continue; visto.ev = id; const r = rel(s), l = g.lug[s];
    if (tipo === 'pede') { const t = PEDIDOS[x].toUpperCase() + '!'; balao(r, t, 'grito', 3200); cena.gesto(r, 'grito'); som.toca.pede(); som.gritar(alto(PEDIDOS[x]) + '!', l.bicho); $('narra').textContent = `${l.nome} pediu ${PEDIDOS[x]}`; }
    if (tipo === 'aceita' || tipo === 'corre') { const f = FALAS[tipo][id % 4]; balao(r, f); cena.gesto(r, tipo === 'aceita' ? 'sim' : 'nao'); som.gritar(f, l.bicho, .8); if (cena.bichos[r]) cena.bichos[r].fala = .8; $('narra').textContent = `${l.nome} ${tipo === 'aceita' ? 'aceitou' : 'correu'}`; }
  }
  if (m.vazas.length > visto.vz && m.fase !== 'vaza' && !m.mesa.length && visto.na) { cena.recolher(rel(m.levou)); visto.na = 0; }
  else if (visto.na > m.mesa.length) { cena.recolher(m.levou == null || m.levou < 0 ? -1 : rel(m.levou)); visto.na = 0; }
  for (; visto.na < m.mesa.length; visto.na++) {
    const x = m.mesa[visto.na], forte = x.c != null && (forca(x.c, m.vira) >= 101 || (m.nv > 0 && forca(x.c, m.vira) >= 8)); cena.jogar(rel(x.s), x.c, x.i, forte, forte ? som.toca.tapa : som.toca.carta); $('narra').textContent = `${g.lug[x.s].nome} jogou ${x.c == null ? 'uma carta coberta' : nomeDa(x.c)}`;
  }
  visto.vz = m.vazas.length;
  if (m.fase !== visto.fase) { if (m.fase === 'vaza' && m.levou >= 0) setTimeout(() => cena.destacar(rel(m.levou)), 650); if (m.fase === 'fim') m.fim.t < 0 || jogo.lugar < 0 ? 0 : m.fim.t === dupla(eus) ? som.toca.ganhou() : som.toca.perdeu(); visto.fase = m.fase; }
  const meu = m.fase === 'jogar' && m.vez === jogo.lugar && g.f === 'jogo'; if (meu && !visto.meu) som.toca.vez(); visto.meu = meu;
  if (g.f === 'fim' && !visto.acabou) { visto.acabou = true; som.toca.fim(); g.lug.forEach((l, s) => { if (rel(s)) cena.gesto(rel(s), g.pontos[dupla(s)] >= META ? 'copo' : 'ruim'); }); }
}

// ---- painéis
const possoJogar = () => { const g = jogo?.g, m = g?.m; return !!m && g.f === 'jogo' && m.fase === 'jogar' && m.vez === jogo.lugar && jogo.cartas?.n === m.n; };
const J = () => ({ versao: jogo.g.cfg.versao, pontos: jogo.g.pontos, m: jogo.g.m });
const jogarCarta = i => { if (!possoJogar() || jogo.g.m.us[jogo.lugar].includes(i) || visto.clicou === jogo.g.m.passo) return; visto.clicou = jogo.g.m.passo; const f = cobrir && podeCobrir(jogo.g.m); cobrir = false; jogo.fazer({ t: 'carta', i, f }); };
const agirCom = t => { const m = jogo?.g?.m; if (!m || visto.agiu === m.passo + t) return; visto.agiu = m.passo + t; som.ligar(); jogo.fazer({ t }); };
const { miniatura } = await import('./cartas.js');

function hud() {
  const g = jogo.g, m = g.m; $('hud').hidden = g.f !== 'jogo'; if (g.f !== 'jogo') { hudFeito = acoesFeitas = ''; $('acoes').replaceChildren(); cena.folga = 0; $('faixa').replaceChildren(); return; }
  const eus = Math.max(0, jogo.lugar), eu2 = dupla(eus), V = VERSOES[g.cfg.versao], marca = JSON.stringify([g.pontos, g.vale, m.vazas, m.n, m.vira, m.fase, m.fim, eus, m.ferro, m.nv]);
  if (marca !== hudFeito) {
    hudFeito = marca; const bolas = t => el('span', { class: 'bolas ' + (t === eu2 ? 'nos' : 'eles') }, ...[0, 1, 2].map(i => el('i', { class: m.vazas[i] === t ? 'g' : m.vazas[i] === -1 ? 'x' : null })));
    $('placar').replaceChildren(el('span', {}, 'Nós'), el('b', { class: 'nos' }, String(g.pontos[eu2])), bolas(eu2), el('span', {}, 'Eles'), el('b', { class: 'eles' }, String(g.pontos[1 - eu2])), bolas(1 - eu2), el('div', { class: 'vale' }, ...(m.ferro ? [m.cega ? 'Mão de ferro: no escuro' : 'Mão de ferro: decide tudo'] : ['Esta mão vale ', el('strong', {}, String(g.vale))])));
    const lista = V.vira ? ['♦', '♠', '♥', '♣'].map((n, i) => [VALORES[((m.vira >> 2) + 1) % 10] + n, i % 2 === 0]) : [['7♦', 1], ['A♠', 0], ['7♥', 1], ['4♣', 0]];
    $('manilha').replaceChildren(el('span', {}, V.vira ? 'Vira ' + VALORES[m.vira >> 2] + ', manilha ' + VALORES[((m.vira >> 2) + 1) % 10] : 'Manilhas'), el('span', { class: 'l' }, ...lista.map(([t, v]) => el('span', { class: v ? 'v' : null }, t))));
    const f = $('faixa'); f.replaceChildren(); if (m.fase === 'fim') { const { t, p, por } = m.fim, nos = t === eu2; f.append(el('div', { class: t < 0 ? '' : nos ? 'bom' : 'mau' }, el('h2', {}, t < 0 ? 'Mão empatada' : nos ? `Nossa! Mais ${p}` : `${p === 1 ? 'Um ponto' : p + ' pontos'} deles`), el('p', {}, t < 0 ? 'Ninguém marca.' : por === 'correu' ? (nos ? 'Eles correram.' : 'Nossa dupla correu.') : nos ? 'Levamos a mão.' : 'Eles levaram a mão.'))); }
  }
  // ações: só o que posso fazer agora
  const meu = jogo.lugar >= 0, respondo = meu && m.fase === 'resposta' && dupla(m.pedido.s) !== eu2, decido = meu && m.fase === 'especial' && m.esp === eu2, vez = possoJogar(), marcaA = JSON.stringify([m.passo, respondo, decido, vez, cobrir, m.fase, jogo.cartas?.n]);
  if (marcaA === acoesFeitas) return; acoesFeitas = marcaA; const a = $('acoes'), b = [];
  const bt = (t, txt, k, cls, on) => el('button', { class: cls, onclick: on || (() => agirCom(t)) }, txt, tecla(k));
  if (respondo) { const nv = m.pedido.nv, V2 = V.vale; b.push(el('div', { class: 'caixa' }, el('h2', {}, `${g.lug[m.pedido.s].nome} pediu ${PEDIDOS[nv]}!`), el('p', {}, `Aceitar põe a mão em ${V2[nv]}. Correr dá ${V2[m.nv]} ${V2[m.nv] === 1 ? 'ponto' : 'pontos'} para eles.`), el('div', { class: 'linha' }, bt('corre', 'Correr', 'F'), bt('aceita', 'Aceitar', '↵', 'go'), podePedir(J(), jogo.lugar) ? bt('pede', alto(PEDIDOS[nv + 1]) + '!', 'T', 'truco') : null))); }
  else if (decido) { const p = jogo.cartas?.par; b.push(el('div', { class: 'caixa' }, el('h2', {}, `Mão de ${V.especial === 11 ? 'onze' : 'dez'}`), el('p', {}, `Vocês podem ver as cartas um do outro. Jogar vale ${V.vale[V.joga]}. Correr dá ${V.corre} para eles.`), p ? el('div', { class: 'parceiro' }, el('span', {}, g.lug[parceiro(jogo.lugar)].nome), ...p.map(c => miniatura(c))) : null, el('div', { class: 'linha' }, bt('corre', 'Correr', 'F'), bt('aceita', 'Jogar', '↵', 'go')))); }
  else if (vez) {
    const l = []; if (podeCobrir(m)) l.push(el('button', { 'aria-pressed': cobrir, onclick: () => { cobrir = !cobrir; atualizar(); } }, 'Jogar coberta', tecla('C'))); if (podePedir(J(), jogo.lugar)) l.push(bt('pede', alto(PEDIDOS[m.nv + 1]) + '!', 'T', 'truco'));
    b.push(el('span', { class: 'dica' }, cobrir ? 'Escolha a carta que vai virada para baixo.' : 'Sua vez. Clique em uma carta.')); if (l.length) b.push(el('div', { class: 'linha' }, ...l));
  } else if (meu && m.fase === 'resposta') b.push(el('span', { class: 'dica' }, 'Esperando eles responderem…')); else if (meu && m.fase === 'especial') b.push(el('span', { class: 'dica' }, `Mão de ${V.especial === 11 ? 'onze' : 'dez'} deles: estão decidindo se jogam.`));
  a.replaceChildren(...b); cena.folga = a.offsetHeight;
}
const opcoes = (rotulo, atual, lista, mando, ao) => el('div', { class: 'ajuste' }, el('span', {}, rotulo), el('div', { class: 'ops' }, ...lista.map(([v, t]) => el('button', { 'aria-pressed': v === atual, disabled: !mando, onclick: () => ao(v) }, t))));
function painel() {
  const g = jogo.g, p = $('painel'), mando = jogo.mando, dono = g.lug.find(l => l?.id === g.h)?.nome || 'Quem criou a mesa', marca = JSON.stringify([g.f, g.lug, g.cfg, g.h, g.pontos, jogo.lugar]);
  p.hidden = g.f === 'jogo'; if (marca === painelFeito) return; painelFeito = marca; if (g.f === 'jogo') { p.replaceChildren(); return; } const eu2 = dupla(Math.max(0, jogo.lugar));
  if (g.f === 'fim') { const nos = g.pontos[eu2] >= META; p.replaceChildren(el('h2', { class: 'fim' }, nos ? 'Ganhamos!' : 'Deu eles.'), el('div', { class: 'pts' }, `${g.pontos[eu2]} a ${g.pontos[1 - eu2]}`), el('p', {}, g.lug.filter((l, s) => l && g.pontos[dupla(s)] >= META).map(l => l.nome).join(' e ') + ' levaram a partida.'), mando ? el('div', { class: 'linha' }, el('button', { class: 'go', onclick: () => jogo.comecar() }, 'Jogar de novo'), el('button', { onclick: () => jogo.voltar() }, 'Trocar duplas')) : el('p', { class: 'nota' }, `${dono} pode começar outra.`)); return; }
  const cad = s => { const l = g.lug[s]; return el('button', { class: l ? null : 'vaga', disabled: s === jogo.lugar, onclick: () => jogo.sentar(s) }, el('span', {}, l ? l.nome : 'Sentar aqui'), el('small', {}, l ? NOMES[l.bicho] + (s === jogo.lugar ? ', você' : '') : 'ou fica um robô')); };
  const gente = g.lug.filter(Boolean).length;
  p.replaceChildren(el('header', {}, el('h2', {}, 'Na mesa'), el('b', {}, jogo.codigo.toUpperCase())),
    el('div', { class: 'duplas' }, el('div', { style: '--c:var(--sol)' }, el('h3', {}, 'Dupla amarela'), cad(0), cad(2)), el('div', { style: '--c:var(--eles)' }, el('h3', {}, 'Dupla vermelha'), cad(1), cad(3))),
    opcoes('Versão', g.cfg.versao, [['paulista', 'Paulista'], ['mineiro', 'Mineiro']], mando, versao => jogo.configurar({ versao })), el('p', { class: 'nota' }, g.cfg.versao === 'paulista' ? 'Vira uma carta e a manilha é a seguinte. A mão vale 1, truco vale 3.' : 'Só Q, J, K, A, 2, 3 e as manilhas fixas: zap, copas, espadilha e pica-fumo. A mão vale 2, truco vale 4.'),
    opcoes('Tempo por jogada', g.cfg.tempo, [[20, '20 s'], [30, '30 s'], [60, '60 s'], [0, 'Sem']], mando, tempo => jogo.configurar({ tempo })),
    mando ? el('button', { class: 'go', onclick: () => { som.ligar(); jogo.comecar(); } }, gente === 4 ? 'Dar as cartas' : gente === 3 ? 'Começar com 1 robô' : `Começar com ${4 - gente} robôs`) : el('p', {}, `${dono} começa a partida.`));
}
function atualizar() {
  if (!jogo) return; $('aviso').hidden = jogo.sala.conectado(); mudar($('aviso'), 'Sem conexão. Tentando voltar…'); if (!jogo.g || !cena) return; acompanhar(); hud(); painel();
}

// ---- regras
$('regras').onclick = () => {
  const p = (t, ...l) => [el('h3', {}, t), ...l.map(x => el('p', {}, x))], d = $('ajuda');
  d.replaceChildren(el('h2', {}, 'Regras da mesa'), ...p('O básico', 'Duplas de frente uma para a outra. Cada um recebe 3 cartas e a mão é uma melhor de três: quem leva duas vazas ganha. A partida vai até 12 pontos.', 'Da mais forte para a mais fraca: 3, 2, A, K, J, Q e, só no paulista, 7, 6, 5, 4. Acima de todas estão as manilhas.'),
    ...p('Paulista', 'Baralho sem 8, 9 e 10. Vira uma carta, e as quatro manilhas são as da carta seguinte a ela; entre elas, paus (zap) ganha de copas, que ganha de espadas (espadilha), que ganha de ouros (pica-fumo). A mão vale 1; os pedidos levam a 3, 6, 9 e 12. Com 11 pontos, a dupla vê as cartas do parceiro e decide se joga por 3 ou corre e dá 1. Com 11 a 11, todos jogam sem ver as próprias cartas.'), ...p('Mineiro', 'Só tem Q, J, K, A, 2, 3 e as manilhas, que são fixas. Da mais forte para a mais fraca: 4 de paus (zap), 7 de copas, ás de espadas (espadilha) e 7 de ouros (pica-fumo). A mão vale 2; os pedidos levam a 4, 8, 10 e 12. Com 10 pontos, a dupla decide se joga por 4 ou corre e dá 2.'),
    ...p('Empates', 'Empatou a primeira vaza, quem levar a segunda ganha a mão. Empatou depois, vale quem levou a primeira. Se as três empatarem, ninguém marca.'), ...p('Pedidos e carta coberta', 'Truco se pede na sua vez, antes de jogar. Quem aceitou é que pode aumentar depois. Da segunda vaza em diante dá para jogar uma carta virada para baixo, que não ganha de nada.'),
    ...p('Sinais', 'Todo mundo na mesa vê os gestos. O que cada um quer dizer, só quem fez sabe.'), el('button', { class: 'go', onclick: () => d.close() }, 'Entendi')); d.showModal(); d.scrollTop = 0;
};
$('ajuda').onclick = e => { if (e.target === $('ajuda')) $('ajuda').close(); };

// ---- mouse, dedo e teclado
let arrasta = null, olhei = [0, 0], olheiEm = 0; const tela = $('tela');
tela.addEventListener('pointermove', e => {
  if (!cena) return; if (e.pointerType === 'mouse') { cena.mira = [-(e.clientX / innerWidth - .5) * .95, -(e.clientY / innerHeight - .5) * .3]; cena.sobre = possoJogar() ? cena.cartaEm(e.clientX, e.clientY) : -1; tela.classList.toggle('pega', cena.sobre >= 0); }
  else if (arrasta) { cena.mira = [Math.max(-.95, Math.min(.95, arrasta.m[0] + (e.clientX - arrasta.x) / innerWidth * 1.5)), Math.max(-.25, Math.min(.25, arrasta.m[1] + (e.clientY - arrasta.y) / innerHeight * .8))]; if (Math.hypot(e.clientX - arrasta.x, e.clientY - arrasta.y) > 10) arrasta.andou = true; }
});
tela.addEventListener('pointerdown', e => { som.ligar(); arrasta = { x: e.clientX, y: e.clientY, m: [...(cena?.mira || [0, 0])], andou: false }; });
tela.addEventListener('pointerup', e => { if (arrasta && !arrasta.andou && cena && possoJogar()) { const i = cena.cartaEm(e.clientX, e.clientY); if (i >= 0) jogarCarta(i); } arrasta = null; }); tela.addEventListener('pointercancel', () => { arrasta = null; });
addEventListener('keydown', e => {
  if (!jogo || jogo.g?.f !== 'jogo' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || $('ajuda').open || document.activeElement?.tagName === 'INPUT') return; const k = e.key.toUpperCase(), m = jogo.g.m, L2 = jogo.lugar;
  if ('123'.includes(k)) { const l = [0, 1, 2].filter(i => !m.us[L2]?.includes(i)); if (l[k - 1] != null) jogarCarta(l[k - 1]); } else if (k === 'T' && podePedir(J(), L2)) agirCom('pede'); else if (k === 'C' && possoJogar() && podeCobrir(m)) { cobrir = !cobrir; atualizar(); }
  else if ((k === 'F' || (k === 'ENTER' && document.activeElement?.tagName !== 'BUTTON')) && ((m.fase === 'resposta' && dupla(m.pedido.s) !== dupla(L2)) || (m.fase === 'especial' && m.esp === dupla(L2)))) agirCom(k === 'F' ? 'corre' : 'aceita'); else { const g = GESTO.find(g => g[3] === k); if (g) { som.ligar(); jogo.sinalizar(g[0]); } }
});
addEventListener('resize', () => cena?.medir());

// ---- quadro a quadro
const ANG = [0, -.78, 0, .78]; let antes = performance.now();
function laco(agora = performance.now()) {
  requestAnimationFrame(laco); const dt = Math.min(.05, Math.max(.001, (agora - antes) / 1000)); antes = agora; const g = jogo?.g, m = g?.f === 'jogo' ? g.m : null;
  // no celular em pé a câmera acompanha quem está jogando
  const ator = m && (m.fase === 'jogar' ? rel(m.vez) : m.fase === 'resposta' ? rel(m.pedido.s) : 0); cena.vista = cena.emPe && ator && !arrasta ? ANG[ator] * .62 : 0;
  for (let r = 1; r < 4; r++) { const b = cena.bichos[r]; if (!b || !g) continue; if (!b.olhando || agora - b.olhando > 9000 || g.lug[abs(r)]?.robo) { const alvo = ator == null || !m ? 0 : ator, d = ((alvo - r) % 4 + 4) % 4; b.olhar(alvo === r || !m ? Math.sin(agora / 3100 + r * 2) * .12 : [0, -.7, 0, .7][d], alvo === r ? .3 : .03); } b.pensa = !!m && m.fase === 'jogar' && ator === r; }
  if (jogo && m && cena.giro && agora - olheiEm > 700 && Math.hypot(cena.giro[0] - olhei[0], cena.giro[1] - olhei[1]) > .12) { olheiEm = agora; olhei = [...cena.giro]; jogo.olhar(olhei[0] * 1.4, -olhei[1]); }
  desenharPlacas(agora); cena.quadro(dt);
}
if (new URLSearchParams(location.search).has('teste')) window.truco = { get jogo() { return jogo; }, get cena() { return cena; }, eu, entrar, jogarCarta, agirCom };
