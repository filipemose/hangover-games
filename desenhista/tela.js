// Interface. Tudo que vem de outros jogadores entra como texto, nunca como HTML.
import { conectar } from './rede.js';
import { Partida } from './partida.js';
import { Tela, enxugar, ehTexto, abrirTexto, CORES, TAMANHOS, LARG, ALT, ponto } from './tinta.js';
import { PALAVRAS } from './palavras.js';
import { MODOS, MAX, BONUS, etapas, autor } from './jogo.js';
import { apelido, registrar, RECUSAS, anunciar, guardarNaGaleria } from '../ranking/ranking.js';

const $ = i => document.getElementById(i);
const el = (tag, attrs = {}, ...filhos) => {
  const e = document.createElement(tag);
  for (const k in attrs) k === 'onclick' ? e.addEventListener('click', attrs[k]) : k === 'disabled' ? e.disabled = attrs[k] : k === 'class' ? e.className = attrs[k] : e.setAttribute(k, attrs[k]);
  e.append(...filhos.filter(f => f != null && f !== false)); return e;
};
// O prefixo 'rabisco.' é o nome antigo do jogo; fica para ninguém perder nome e personagem salvos.
const guarda = (loja, k, v) => { try { return v === undefined ? loja().getItem('rabisco.' + k) : v === null ? loja().removeItem('rabisco.' + k) : loja().setItem('rabisco.' + k, v); } catch { return null; } };
const local = (k, v) => guarda(() => localStorage, k, v), aba = (k, v) => guarda(() => sessionStorage, k, v);

// ---- personagens: um borrão de tinta com cara, a partir de um número
const TONS = ['#ffd02e', '#ff7eb6', '#33b5e8', '#4cb944', '#ff8a1f', '#b48cf2', '#e2352b', '#2dc7a8', '#f3c29a', '#a9b0bb'];
function cara(n) {
  n = Math.abs(n | 0); const f = Math.floor(n / 10);
  const corpo = ['M20 3c9-2 16 5 16 14s3 18-8 19-23 2-24-10S9 5 20 3z', 'M8 8c6-7 20-6 25 2s4 21-5 25-20 1-23-8S3 14 8 8z', 'M19 4c6-3 13 1 14 8s6 12 0 19-16 5-23 3S2 23 5 15 12 7 19 4z'][f % 3];
  const olhos = ['<circle cx="14" cy="17" r="2.4"/><circle cx="26" cy="17" r="2.4"/>', '<path d="M11 17q3-3 6 0M23 17q3-3 6 0" fill="none" stroke="#17181b" stroke-width="2.2"/>', '<path d="M8 14h11v3a4 4 0 0 1-9 0zM21 14h11l-2 3a4 4 0 0 1-9 0z"/>', '<circle cx="14" cy="17" r="3.4" fill="#fff"/><circle cx="26" cy="17" r="4.4" fill="#fff"/><circle cx="15" cy="17.5" r="1.7"/><circle cx="26" cy="18" r="1.7"/>'][f % 4];
  const boca = ['M14 25q6 6 12 0', 'M15 27q5-4 10 0', 'M14 26h12', 'M14 26q3-3 6 0t6 0', 'M15 24q5 9 10 0z'][f % 5];
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 40 40'); s.setAttribute('class', 'av'); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = `<path d="${corpo}" fill="${TONS[n % 10]}"/><g fill="#17181b" stroke-linecap="round">${olhos}<path d="${boca}" fill="none" stroke="#17181b" stroke-width="2.2"/></g>`;
  return s;
}

const eu = { id: aba('id') || Math.random().toString(36).slice(2, 8), nome: apelido() || local('nome') || '', cor: Number(local('cor') ?? Math.floor(Math.random() * 600)) };
aba('id', eu.id);
$('nome').value = eu.nome; $('cara').append(cara(eu.cor));
$('cara').onclick = () => { eu.cor = (eu.cor + 10 * (1 + Math.floor(Math.random() * 50)) + 1 + Math.floor(Math.random() * 9)) % 600; local('cor', eu.cor); $('cara').replaceChildren(cara(eu.cor)); };
$('nome').oninput = () => { eu.nome = $('nome').value.trim(); local('nome', eu.nome); };

// ---- entrada pelo ponteiro, igual na folha do início e no jogo
function caneta(canvas, enviar, pode, estilo) {
  let ant = null;
  const pos = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * LARG / r.width, (e.clientY - r.top) * ALT / r.height]; };
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  canvas.addEventListener('pointerdown', e => {
    if (!pode() || e.button || ant) return;
    e.preventDefault(); const p = pos(e), { cor, tam, balde } = estilo();
    if (balde) return enviar('#' + A[cor] + ponto(...p));
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    ant = { id: e.pointerId, p }; enviar('!' + A[cor] + A[tam] + ponto(...p));
  });
  canvas.addEventListener('pointermove', e => {
    if (ant?.id !== e.pointerId) return;
    if (!pode()) { ant = null; return; }
    const evs = e.getCoalescedEvents?.() || []; let t = '';
    for (const v of evs.length ? evs : [e]) { const p = pos(v); if (Math.hypot(p[0] - ant.p[0], p[1] - ant.p[1]) > 5) { t += ponto(...p); ant.p = p; } }
    if (t) enviar(t);
  });
  const fim = e => { if (ant?.id === e.pointerId) ant = null; };
  canvas.addEventListener('pointerup', fim); canvas.addEventListener('pointercancel', fim);
}

// ---- folha do início
{
  const demo = new Tela($('demo')), passos = [];
  const traco = (cor, tam, pts) => { passos.push('!' + 'ABCDEFGHIJKLMN'[cor] + 'ABCD'[tam] + ponto(...pts[0])); for (const p of pts.slice(1)) passos.push(ponto(...p)); };
  const curva = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  const balde = (cor, x, y) => passos.push('#' + 'ABCDEFGHIJKLMN'[cor] + ponto(x, y));
  const T = Math.PI * 2, tr = (t, a) => Math.sin(t * a) * 4;
  traco(0, 1, curva(44, t => [500 + 165 * Math.cos(t * T) + tr(t, 23), 315 + 160 * Math.sin(t * T) + tr(t, 17)])); balde(5, 500, 420);
  for (let i = 0; i < 9; i++) { const a = i / 9 * T - 1.5; traco(4, 1, curva(5, t => [500 + (205 + 75 * t) * Math.cos(a + t * .06), 315 + (200 + 72 * t) * Math.sin(a + t * .06)])); }
  for (const x of [428, 572]) { traco(0, 1, curva(24, t => [x + 56 * Math.cos(t * T), 285 + 40 * Math.sin(t * T)])); balde(0, x, 285); }
  traco(0, 1, [[480, 278], [500, 270], [520, 278]]);
  traco(2, 0, [[402, 280], [420, 264]]); traco(2, 0, [[546, 280], [564, 264]]);
  traco(0, 1, curva(16, t => [430 + 140 * t, 380 + 48 * Math.sin(t * Math.PI)]));
  for (const [y, c] of [[620, 8], [680, 9]]) traco(c, 2, curva(50, t => [70 + 860 * t, y + 20 * Math.sin(t * 26)]));
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) demo.receber(passos.join(''));
  else { const t = setInterval(() => { demo.receber(passos.splice(0, 4).join('')); if (!passos.length) clearInterval(t); }, 30); }
  const cor = [3, 7, 9, 10][Math.floor(Math.random() * 4)];
  caneta($('demo'), t => demo.receber(t), () => !passos.length, () => ({ cor, tam: 1 }));
}

// ---- entrar e sair
let rede = null, jogo = null, entrando = false;
const conexao = conectar().catch(() => null).then(r => rede = r);
const estado = t => { $('estado').textContent = t; };
const doEndereco = () => /^#sala-([a-z0-9]{4})$/i.exec(location.hash)?.[1].toUpperCase();
const linkConvite = c => (document.querySelector('meta[name=convite]').content || location.href.split('#')[0]) + '#sala-' + c.toLowerCase();

async function entrar(codigo) {
  if (entrando || jogo) return;
  eu.nome = $('nome').value.trim();
  if (!eu.nome) { estado('Escreva seu apelido para entrar.'); $('nome').focus(); return; }
  if (!/^[A-Z0-9]{4}$/.test(codigo)) { estado('O código da sala tem 4 letras.'); $('codigo').focus(); return; }
  entrando = true; $('criar').disabled = $('entrar').disabled = true; estado('Entrando na sala…');
  try {
    // o nome da sala é o apelido do ranking; se o ranking não responder, o jogo segue assim mesmo
    const r = await registrar(eu.nome);
    if (r === 'ocupado' || r === 'invalido') throw new Error(r);
    await conexao;
    if (!rede) throw new Error('sem rede');
    const p = new Partida(rede, codigo.toLowerCase(), eu, tela, pintar);
    await p.entrar();
    jogo = p; aba('sala', codigo); location.hash = 'sala-' + codigo.toLowerCase();
    limparTela(); estado(''); $('inicio').hidden = true;
    $('sala').hidden = $('convite').hidden = $('sair').hidden = false;
    $('convite').textContent = 'Convidar · ' + codigo; pintar();
  } catch (e) {
    console.warn('desenhista: entrada', e);
    if (RECUSAS[e.message]) $('codigo').value = codigo;
    estado(RECUSAS[e.message] || (e.message === 'cheia' ? 'Essa sala já está com 10 pessoas.'
      : rede ? 'Não deu para entrar agora. Tente de novo em alguns segundos.'
      : window.claude ? 'Este navegador não está logado no Claude, ou a conta não foi convidada. Aqui no Claude, a sala só abre para o dono e para quem foi convidado por e-mail; o link público só mostra a página.' : 'Não deu para conectar ao servidor das salas. Tente de novo em instantes.'));
  }
  entrando = false; $('criar').disabled = $('entrar').disabled = false;
}
const L = 'ABCDEFGHJKMNPQRSTUVWXYZ';
$('criar').onclick = () => entrar(Array.from({ length: 4 }, () => L[Math.floor(Math.random() * L.length)]).join(''));
$('entrada').onsubmit = e => { e.preventDefault(); entrar($('codigo').value.trim().toUpperCase()); };
$('sair').onclick = async () => {
  const j = jogo; jogo = null; $('visor').close(); aba('sala', null); location.hash = 'inicio';
  $('inicio').hidden = false; $('sala').hidden = $('convite').hidden = $('sair').hidden = $('aviso').hidden = true;
  await j?.sair();
};
let volta = 0;
$('convite').onclick = async () => {
  const c = $('convite'), cod = aba('sala') || jogo.codigo.toUpperCase();
  try { await navigator.clipboard.writeText(`Bora jogar Desenhista? Sala ${cod}: ${linkConvite(cod)}`); c.textContent = 'Convite copiado'; } catch { c.textContent = 'Código: ' + cod; }
  clearTimeout(volta); volta = setTimeout(() => { c.textContent = 'Convidar · ' + cod; }, 2200);
};
{
  const c = doEndereco();
  if (c) { $('codigo').value = c; if (aba('sala') === c && eu.nome) entrar(c); else estado(`Você foi chamado para a sala ${c}. Ponha seu apelido e toque em Entrar.`); }
}

// ---- ferramentas de desenho
const tela = new Tela($('tela')), uso = { cor: 0, tam: 1, balde: false };
const icone = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.innerHTML = `<path d="${d}"/>`; return s; };
const NOMES = ['Preto', 'Cinza', 'Branco (borracha)', 'Vermelho', 'Laranja', 'Amarelo', 'Verde', 'Verde-escuro', 'Azul-claro', 'Azul', 'Roxo', 'Rosa', 'Marrom', 'Bege'];
let ultimaCor = 0;
const marcar = () => {
  [...$('cores').children].forEach((b, i) => b.setAttribute('aria-pressed', i === uso.cor));
  [...$('tams').children].forEach((b, i) => b.setAttribute('aria-pressed', i === uso.tam));
  const m = $('modos').children, borracha = uso.cor === 2 && !uso.balde;
  m[0].setAttribute('aria-pressed', !uso.balde && !borracha); m[1].setAttribute('aria-pressed', uso.balde); m[2].setAttribute('aria-pressed', borracha);
};
const cor = i => { uso.cor = i; if (i !== 2) ultimaCor = i; marcar(); };
const desfazer = () => jogo?.riscar('~');
CORES.forEach((c, i) => $('cores').append(el('button', { type: 'button', style: '--c:' + c, 'aria-label': NOMES[i], title: NOMES[i], onclick: () => cor(i) })));
TAMANHOS.forEach((t, i) => $('tams').append(el('button', { type: 'button', 'aria-label': 'Espessura ' + (i + 1), onclick: () => { uso.tam = i; uso.balde = false; marcar(); } }, el('i', { style: `--d:${[5, 10, 17, 26][i]}px` }))));
[['Lápis', 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4', () => { uso.balde = false; cor(ultimaCor); }],
 ['Balde', 'M4 12.5l8-8 8 8-6.6 6.6a2 2 0 0 1-2.8 0zM4 12.5h16M12 4.5L9.5 2M21.5 16.5c.9 1.4 1.4 2.3 1.4 3.1a1.4 1.4 0 0 1-2.8 0c0-.8.5-1.7 1.4-3.1z', () => { uso.balde = true; cor(ultimaCor); }, 'Balde: preenche a área toda com a cor escolhida'],
 ['Borracha', 'M4 15l9-10 7 6-8 9H8zM9 9l7 7M12 20h8', () => { uso.balde = false; cor(2); }],
 ['Desfazer', 'M4 9h10a5 5 0 0 1 0 10h-4M4 9l4-4M4 9l4 4', desfazer],
 ['Limpar', 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5', () => jogo?.riscar('*'), 'Limpar tudo'],
].forEach(([n, d, f, dica = n]) => $('modos').append(el('button', { type: 'button', 'aria-label': dica, title: dica, onclick: f }, icone(d), el('span', {}, n))));
marcar();
caneta($('tela'), t => jogo?.riscar(t), () => !!jogo?.desenhando, () => uso);
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'z' && jogo?.desenhando) { e.preventDefault(); desfazer(); } });
$('pronto').onclick = () => jogo?.marcarPronto(!jogo.pronto(eu.id));
// Depois de cada chute errado, 1 segundo sem enviar: penalidade leve para quem chuta sem parar. Dá para ir digitando.
const ESPERA = 1000, chute = { k: -1, ate: 0 };
const chutando = g => g?.f === 'desenho' && g.d !== eu.id && !(eu.id in g.ok); // quem acertou conversa à vontade
const esperaChute = g => chutando(g) && chute.k === g.k ? Math.max(0, chute.ate - Date.now()) : 0;
$('chat').onsubmit = e => {
  e.preventDefault(); const t = $('fala').value.trim();
  if (!t || !jogo || esperaChute(jogo.g)) return;
  if (chutando(jogo.g)) Object.assign(chute, { k: jogo.g.k, ate: Date.now() + ESPERA });
  jogo.dizer(t); $('fala').value = ''; pintar();
};

// ---- pintar a sala: cada parte só é refeita quando muda
const vistos = {};
let ultimoLog = 0, semRede = 0;
function limparTela() { for (const k in vistos) delete vistos[k]; ultimoLog = 0; $('log').replaceChildren(); album.clear(); }
const mudou = (k, ...v) => { const s = JSON.stringify(v); if (vistos[k] === s) return false; vistos[k] = s; return true; };
const nome = id => jogo.visto.get(id)?.nome || 'Alguém';

function pintar() {
  if (!jogo) return;
  const g = jogo.g, js = jogo.jogadores;
  if (jogo.a.conectado()) semRede = 0; else semRede ||= Date.now();
  const caiu = semRede && Date.now() - semRede > 2500, local = rede.tipo === 'local';
  $('aviso').hidden = !caiu && !local;
  if (mudou('aviso', caiu, local)) $('aviso').textContent = caiu ? 'Sem conexão com a sala. Tentando voltar…' : local ? 'Modo de teste: a sala só funciona entre abas deste navegador.' : '';
  if (!g) { if (mudou('cartao', 'espera')) cartao('', el('p', {}, 'Abrindo a sala…')); return; }
  const modo = g.cfg.m, souEu = g.d === eu.id, sei = souEu || eu.id in g.ok, w = PALAVRAS[g.w] || '';
  const juntos = g.f === 'todos' || g.f === 'passo', tarefa = modo === 'fone' ? jogo.tarefa() : null, frase = tarefa?.tipo === 'desenho' ? tarefa.texto : '';

  $('ferramentas').hidden = !jogo.desenhando; $('tela').classList.toggle('ativa', jogo.desenhando); $('tela').classList.toggle('balde', uso.balde);
  const meu = jogo.pronto(eu.id), faltam = juntos ? (modo === 'fone' ? js.filter(p => g.par.includes(p.id)) : js) : [], prontos = faltam.filter(p => jogo.pronto(p.id));
  $('pronto').hidden = !juntos;
  if (mudou('pronto', meu)) { $('pronto').textContent = meu ? 'Continuar desenhando' : 'Pronto'; $('pronto').className = meu ? '' : 'go'; }
  if (mudou('rodada', g.f, g.rd, g.cfg, g.k, g.c)) $('rodada').textContent = g.f === 'sala' ? 'Sala de espera' : modo !== 'fone' ? `Rodada ${g.rd} de ${g.cfg.r}` : g.f === 'mostra' ? `Sequência ${g.c + 1} de ${g.par.length}` : g.f === 'fim' ? 'Fim' : `Etapa ${g.k - g.b + 1} de ${etapas(g)}`;
  const s = Math.ceil(jogo.restante()), corre = ['desenho', 'escolha', 'todos', 'votar', 'passo'].includes(g.f);
  if (mudou('tempo', s, corre)) { $('tempo').textContent = corre ? s : ''; $('tempo').className = s <= 10 && corre && g.f !== 'escolha' ? 'pouco' : ''; }
  if (mudou('palavra', modo, g.f, g.w, g.dica, sei, frase)) {
    if (modo === 'fone') { $('palavra').removeAttribute('aria-label'); $('palavra').textContent = frase; $('palavra').className = 'frase'; }
    else { $('palavra').className = Math.max(...w.split(' ').map(p => p.length)) > 10 ? 'larga' : w.length > 14 ? 'longa' : ''; const aberta = modo === 'voto'; mascara(aberta ? (['todos', 'junta', 'votar', 'votos'].includes(g.f) ? w : '') : g.f === 'desenho' ? w : '', aberta || sei ? null : g.dica); }
  }
  const espera = Math.ceil(esperaChute(g) / 1000), enviar = $('chat').lastElementChild;
  if (mudou('espera', espera)) { enviar.textContent = espera || 'Enviar'; enviar.setAttribute('aria-disabled', espera > 0); if (espera) enviar.setAttribute('aria-label', 'Espere para chutar de novo'); else enviar.removeAttribute('aria-label'); }
  if (mudou('fala', g.f, sei, souEu)) $('fala').placeholder = g.f !== 'desenho' ? 'Fale com a sala' : souEu ? 'Você desenha' : sei ? 'Só quem acertou lê' : 'Qual é a palavra?';
  colecionar(g);
  destacarPrimeiro(g);
  if (mudou('jogs', js.map(p => [p.id, p.nome, p.cor]), g.pts, g.ok, g.d, g.f, g.h, g.cfg.m, prontos.map(p => p.id), g.vt)) jogadores(g, js);
  for (const l of g.log) if (Array.isArray(l) && l[0] > ultimoLog) { ultimoLog = l[0]; const p = linha(l, sei, g.um); if (p) $('log').prepend(p); }
  while ($('log').childElementCount > 80) $('log').lastChild.remove();
  // o cartão de escrever não pode ser refeito enquanto a pessoa digita
  if (mudou('cartao', g.id, g.f, g.k, jogo.anfitriao, g.f === 'passo' || g.f === 'junta' ? [tarefa === undefined, tarefa, meu && tarefa?.tipo === 'texto'] : [g.cfg, g.o, g.h, js.length, g.e, g.c, g.p], g.f === 'votar' && meuVoto(g), g.f === 'fim' && [js.map(p => p.id), g.pts])) fase(g, js, souEu, w, tarefa, meu);
  if (g.f === 'passo' && tarefa?.tipo === 'texto' && !meu && jogo.restante() < 1 && mudou('ultimoSegundo', g.id, g.k)) mandarFrase();
  const conta = $('conta'); if (conta) { const t = g.f === 'votar' ? `${Object.keys(g.vt).length} de ${js.length} votaram` : `${prontos.length} de ${faltam.length} prontos`; if (conta.textContent !== t) conta.textContent = t; }
  pintarVisor(g);
  atualizarFolhas();
}
const meuVoto = g => { const v = jogo.gente().find(p => p.eu)?.estado.vt; return v?.[0] === g.k ? v[1] : -1; };

// ---- álbum: o que saiu na partida, guardado neste navegador para salvar na galeria durante o jogo ou no fim
const album = new Map(); // chave: { chave, legenda, partes: [{ id, quem, frase ou s, completo }] }
let albumFechado = false;
const chaveDesenho = (g, id, k) => `${g.id}.${k}.${id}`, chaveSequencia = (g, c) => `${g.id}.${g.b}.seq${c}`;
function colecionar(g) {
  if (g.f === 'fim') { albumFechado = true; return; }
  if (albumFechado || g.f === 'sala') { album.clear(); albumFechado = false; }
  const parte = (id, k) => { const b = jogo.acervo.ler(id, k); return b?.s && { id, quem: nome(id), completo: b.completo, ...(ehTexto(b.s) ? { frase: abrirTexto(b.s) } : { s: b.s }) }; };
  const juntar = (chave, legenda, partes) => { if (partes.length) album.set(chave, { chave, legenda, partes }); };
  const desenho = (id, k, legenda) => { const p = parte(id, k); if (p?.s) juntar(chaveDesenho(g, id, k), legenda, [p]); };
  if (g.f === 'revela') desenho(g.d, g.k, PALAVRAS[g.w]);
  else if (g.f === 'votar' || g.f === 'votos') for (const id of g.e) desenho(id, g.k, PALAVRAS[g.w]);
  else if (g.f === 'mostra') {
    const partes = []; let frase = '';
    for (let i = 0; i < g.p; i++) {
      const id = autor(g, g.c, i), p = parte(id, g.b + i); if (!p) continue;
      partes.push(p); if (p.s) desenho(id, g.b + i, frase); else frase = p.frase;
    }
    if (g.p >= etapas(g) && partes.some(p => p.s)) juntar(chaveSequencia(g, g.c), partes[0].frase || '', partes);
  }
}
const ehSequencia = a => a.chave.includes('.seq');

// Botão de salvar. A situação fica fora do botão, porque o cartão é refeito durante o jogo.
const SALVO = { salvando: 'Salvando…', ok: 'Salvo na galeria', repetida: 'Já está na galeria', retirada: 'Foi tirado da galeria', calma: 'Você chegou ao limite de hoje', cheia: 'A galeria está cheia', sem_apelido: 'Só salva quem tem apelido', invalido: 'Não dá para salvar este', fora: 'Não deu. Tentar de novo' };
const salvos = new Map();
function botaoSalvar(chave, rotulo = 'Salvar na galeria') {
  const b = el('button', { type: 'button', class: 'salvar', 'data-chave': chave, onclick: () => salvar(chave) }, rotulo);
  pintarSalvar(b); return b;
}
function pintarSalvar(b) {
  const r = salvos.get(b.dataset.chave); if (!r) return;
  b.textContent = SALVO[r] || SALVO.fora; b.disabled = r !== 'fora'; b.classList.toggle('feito', r === 'ok' || r === 'repetida');
}
async function salvar(chave) {
  const marca = r => { salvos.set(chave, r); document.querySelectorAll('.salvar').forEach(b => b.dataset.chave === chave && pintarSalvar(b)); };
  marca('salvando');
  // o fim do desenho pode ainda estar chegando
  for (let i = 0; i < 15 && !album.get(chave)?.partes.every(p => p.completo); i++) await new Promise(r => setTimeout(r, 200));
  const a = album.get(chave); if (!a) return marca('fora');
  marca(await guardarNaGaleria(chave, a.legenda, a.partes.map(({ quem, frase, s }) => s ? { quem, desenho: enxugar(s) } : { quem, frase })));
}

// Miniaturas do álbum: uma folha só, reaproveitada, desenha todas.
let molde = null;
function miniatura(s) {
  molde ||= new Tela(el('canvas')); molde.zerar(); molde.receber(s);
  const c = el('canvas', { width: 480, height: 360, role: 'img', 'aria-label': 'Desenho' }), x = c.getContext('2d');
  x.imageSmoothingQuality = 'high'; x.drawImage(molde.x.canvas, 0, 0, 480, 360); return c;
}
function mostrarAlbum() {
  const itens = [...album.values()], grupo = (titulo, l) => l.length > 0 && [el('h3', {}, titulo), el('div', { class: 'galeria' }, ...l.map(a => {
    const d = a.partes.find(p => p.s), seq = ehSequencia(a), n = a.partes.length;
    return el('div', {}, miniatura(d.s), el('b', { class: 'legenda' }, a.legenda || 'Sem legenda'), el('span', {}, seq ? `Sequência com ${n} partes` : `por ${d.quem}`), botaoSalvar(a.chave, seq ? 'Salvar sequência' : 'Salvar na galeria'));
  }))];
  const partes = [grupo('Sequências da partida', itens.filter(ehSequencia)), grupo('Desenhos da partida', itens.filter(a => !ehSequencia(a)))].filter(Boolean).flat();
  return partes.length > 0 && el('section', { class: 'album' }, el('p', {}, 'Gostou de algum? Salve, e ele aparece na galeria do site.'), el('a', { class: 'botao', href: 'galeria/', target: '_blank' }, 'Ver galeria'), ...partes);
}

// ---- desenhos em miniatura, que se completam conforme chegam
let folhas = [];
function folha(quem, k) {
  const c = el('canvas', { role: 'img', 'aria-label': 'Desenho' }), f = { c, quem, k, t: new Tela(c), n: 0, sid: null };
  folhas.push(f); return c;
}
// Os traços ficam guardados na ordem em que foram feitos: revelar aos poucos refaz o desenho, acelerado.
const menosAnimacao = matchMedia('(prefers-reduced-motion:reduce)');
const revelados = {}; // { chave: { de: início, dura } }, para o desenho não recomeçar quando o cartão é refeito
function revelar(quem, k, chave) {
  const c = folha(quem, k), n = jogo.acervo.ler(quem, k)?.s.length || 0;
  folhas.at(-1).r = revelados[chave] ||= { de: Date.now(), dura: menosAnimacao.matches ? 0 : Math.max(1800, Math.min(7000, n * .9)) };
  return c;
}
const falta = r => Math.max(0, r.de + r.dura - Date.now());
function animar() {
  atualizarFolhas();
  if (folhas.some(f => f.r && falta(f.r))) requestAnimationFrame(animar);
}
function atualizarFolhas() {
  folhas = folhas.filter(f => f.c.isConnected);
  for (const f of folhas) {
    const b = jogo.acervo.ler(f.quem, f.k); if (!b || ehTexto(b.s)) continue;
    if (b.sid !== f.sid) { f.sid = b.sid; f.n = 0; f.t.zerar(); }
    const ate = f.r && falta(f.r) ? Math.floor(b.s.length * (1 - falta(f.r) / f.r.dura)) : b.s.length;
    if (ate > f.n) { f.t.receber(b.s.slice(f.n, ate)); f.n = ate; }
  }
  const fecho = $('fecho');
  if (fecho?.hidden && !folhas.some(f => f.r && falta(f.r))) { fecho.hidden = false; rolarAte(fecho); }
}

let rascunho = { k: '', t: '' };
function mandarFrase() {
  const t = rascunho.t.trim(); if (!t) return false;
  jogo.escrever(t); return true;
}

function mascara(w, dica) {
  let i = 0;
  $('palavra').replaceChildren(...w.split(' ').map(p => {
    const s = el('span'); for (const c of p) { const letra = /[\p{L}\d]/u.test(c); s.append(!dica ? el('i', { class: 'livre' }, c) : el('i', letra ? {} : { class: 'livre' }, !letra || dica.includes(i) ? c : '')); i++; }
    i++; if (!dica) s.style.gap = '0'; return s;
  }));
  if (w) $('palavra').setAttribute('aria-label', dica ? `${w.replace(/[^\p{L}\d]/gu, '').length} letras` : w); else $('palavra').removeAttribute('aria-label');
}

function jogadores(g, js) {
  const ordem = [...js].sort((a, b) => (g.pts[b.id] || 0) - (g.pts[a.id] || 0));
  $('jogadores').replaceChildren(...ordem.map(p => {
    const dono = jogo.gente().some(x => x.id === g.h && x.j.id === p.id);
    const txt = g.d === p.id && (g.f === 'desenho' || g.f === 'escolha') ? 'desenhando' : g.f === 'desenho' && p.id in g.ok ? (p.id === g.um ? '1º a acertar' : 'acertou') : (g.f === 'todos' || g.f === 'passo') && jogo.pronto(p.id) ? 'pronto' : g.f === 'votar' && p.id in g.vt ? 'votou' : dono ? 'anfitrião' : p.id === eu.id ? 'você' : '';
    return el('li', { class: (g.d === p.id && ['escolha', 'desenho', 'revela'].includes(g.f) ? 'vez ' : '') + ((g.f === 'desenho' && p.id in g.ok) || ((g.f === 'todos' || g.f === 'passo') && jogo.pronto(p.id)) || (g.f === 'votar' && p.id in g.vt) ? 'ok' : '') }, cara(p.cor), el('div', {}, el('b', {}, p.nome), txt && el('small', {}, txt)), g.f === 'sala' || g.cfg.m === 'fone' ? null : el('span', { class: 'pt' }, String(g.pts[p.id] || 0)));
  }));
}

// Faixa sobre a folha por alguns segundos; quem entra depois do acerto não a vê.
let vezVista = '', fimDestaque = 0;
function destacarPrimeiro(g) {
  const caixa = $('primeiro'), vez = `${g.id}.${g.k}`, acertou = g.f === 'desenho' && g.um;
  if (acertou && vezVista === vez) {
    vezVista = ''; fimDestaque = Date.now() + 3000;
    caixa.replaceChildren(el('b', {}, g.um === eu.id ? 'Você acertou primeiro!' : `${nome(g.um)} acertou primeiro!`), el('span', {}, `+${BONUS} de bônus`));
  } else if (!g.um) vezVista = vez;
  caixa.hidden = !acertou || Date.now() > fimDestaque;
}

function linha([, tipo, quem, texto], sei, um) {
  texto = String(texto); const n = () => el('b', {}, nome(quem) + ' ');
  switch (tipo) {
    case 'fala': return el('p', {}, n(), texto);
    case 'dentro': return sei ? el('p', { class: 'dentro' }, n(), texto) : null;
    case 'psiu': return quem === eu.id ? el('p', { class: 'quase' }, 'Não vale entregar a palavra.') : null;
    case 'quase': return quem === eu.id ? el('p', { class: 'quase' }, `“${texto}” passou perto!`) : null;
    case 'acertou': return el('p', { class: 'acertou' }, `${nome(quem)} acertou${quem === um ? ' primeiro' : ''}! +${texto}`);
    case 'era': return el('p', { class: 'sis' }, 'A palavra era ', el('b', {}, texto));
    case 'entrou': return el('p', { class: 'sis' }, `${texto} entrou`);
    case 'saiu': return el('p', { class: 'sis' }, `${texto} saiu`);
    case 'inicio': return el('p', { class: 'sis' }, 'Começou!');
    case 'poucos': return el('p', { class: 'sis' }, 'Menos de dois desenhos, então não teve votação.');
    case 'faltou': return el('p', { class: 'sis' }, 'Faltou gente para continuar.');
  }
  return null;
}

function cartao(classe, ...x) {
  $('cartao').className = classe; $('cartao').replaceChildren(...x.filter(Boolean));
  $('cartao').parentNode.classList.toggle('livre', classe.includes('solto'));
}
const opcoes = (rot, lista, atual, muda) => [el('span', {}, rot), el('div', { class: 'ops', role: 'group', 'aria-label': rot }, ...lista.map(v => el('button', { type: 'button', 'aria-pressed': v === atual, disabled: !jogo.anfitriao, onclick: () => muda(v) }, String(v))))];
const SOBRE = { adivinha: ['Adivinhar', 'Um desenha, os outros chutam.'], voto: ['Votação', 'Todos desenham a mesma palavra e votam no melhor.'], fone: ['Telefone sem fio', 'Frase vira desenho, que vira frase, que vira desenho.'] };
const assinatura = id => el('span', { class: 'autor' }, cara(jogo.visto.get(id)?.cor), el('b', {}, nome(id)));

function fase(g, js, souEu, w, tarefa, meu) {
  const dono = jogo.gente().find(p => p.id === g.h)?.j.nome || 'o anfitrião', mando = jogo.anfitriao, m = MODOS[g.cfg.m];
  if (g.f === 'sala') {
    const faltam = m.min - js.length;
    cartao('solto', el('h2', {}, js.length < 2 ? 'Chame os amigos' : `${js.length} na sala`),
      el('p', {}, js.length < 2 ? `Mande o código ${jogo.codigo.toUpperCase()}. Cabem ${MAX} pessoas.` : mando ? 'Escolha o jogo e comece quando todo mundo chegar.' : `Esperando ${dono} começar.`),
      el('div', { class: 'modos', role: 'group', 'aria-label': 'Jogo' }, ...Object.keys(MODOS).map(k => el('button', { type: 'button', 'aria-pressed': k === g.cfg.m, disabled: !mando, onclick: () => jogo.configurar({ m: k, r: MODOS[k].r, s: MODOS[k].s }) }, el('b', {}, SOBRE[k][0]), el('span', {}, SOBRE[k][1])))),
      el('div', { class: 'cfg' }, ...(m.rodadas ? opcoes('Rodadas', m.rodadas, g.cfg.r, r => jogo.configurar({ r })) : []), ...opcoes(g.cfg.m === 'fone' ? 'Segundos por desenho' : 'Segundos', m.segundos, g.cfg.s, s => jogo.configurar({ s }))),
      mando && el('button', { class: 'go', disabled: faltam > 0, onclick: () => jogo.comecar() }, 'Começar'),
      faltam > 0 && el('p', {}, `${faltam > 1 ? `Faltam ${faltam} pessoas` : 'Falta 1 pessoa'} para este jogo.`));
  } else if (g.f === 'escolha') {
    if (souEu) cartao('solto', el('h2', {}, 'Sua vez! Escolha a palavra'), el('div', { class: 'linha' }, ...g.o.map((i, n) => el('button', { onclick: e => { e.target.parentNode.querySelectorAll('button').forEach(b => { b.disabled = true; }); jogo.escolher(n); } }, PALAVRAS[i] || ''))), el('p', {}, 'Tem média, difícil e engraçada.'));
    else cartao('', cara(jogo.visto.get(g.d)?.cor), el('h2', {}, `${nome(g.d)} está escolhendo a palavra`));
  } else if (g.f === 'desenho') { cartao(''); if (!souEu && matchMedia('(min-width:960px)').matches) $('fala').focus({ preventScroll: true }); }
  else if (g.f === 'revela') {
    const n = Object.keys(g.ok).filter(p => p !== g.d).length;
    cartao('barra', el('h2', {}, 'Era ' + w), el('p', {}, (n > 1 ? `${n} acertaram${g.um ? `, ${g.um === eu.id ? 'você' : nome(g.um)} primeiro` : ''}.` : n ? '1 acertou.' : 'Ninguém acertou.') + (g.ok[eu.id] ? ` Você ganhou ${g.ok[eu.id]} pontos.` : '')), album.has(chaveDesenho(g, g.d, g.k)) && botaoSalvar(chaveDesenho(g, g.d, g.k)));
  } else if (g.f === 'aviso') cartao('', el('p', {}, 'Todo mundo desenha:'), el('h2', { class: 'grande' }, w));
  else if (g.f === 'todos') cartao('');
  else if (g.f === 'junta') cartao('barra', el('h2', {}, 'Tempo! Juntando tudo…'));
  else if (g.f === 'votar') galeria(g, meuVoto(g));
  else if (g.f === 'votos') resultado(g);
  else if (g.f === 'passo') etapa(g, tarefa, meu);
  else if (g.f === 'mostra') sequencia(g, mando, dono);
  else fim(g, js, mando, dono);
}

function galeria(g, voto) {
  cartao('solto', el('h2', {}, 'Qual ficou melhor?'), el('p', {}, voto < 0 ? 'Toque em um desenho para ver de perto. No seu não dá para votar.' : 'Voto registrado. Dá para trocar enquanto houver tempo.'),
    el('div', { class: 'galeria' + (g.e.length === 2 || g.e.length === 4 ? ' par' : '') }, ...g.e.map((id, i) => {
      const seu = id === eu.id;
      return el('div', { class: i === voto ? 'top' : '' },
        el('button', { type: 'button', class: 'ver', 'aria-label': `Ampliar o desenho ${i + 1}`, onclick: () => abrirVisor(i) }, folha(id, g.k), icone(LUPA)),
        el('button', { type: 'button', class: 'voto', 'aria-pressed': i === voto, disabled: seu, onclick: () => jogo.votar(i) }, rotuloVoto(seu, i === voto, i)));
    })), el('p', { id: 'conta' }));
}

const rotuloVoto = (seu, votei, i) => seu ? 'O seu' : votei ? 'Seu voto' : `Votar no ${i + 1}`;

// ---- desenho ampliado na votação: ver de perto não conta como voto
const LUPA = 'M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM15.5 15.5L20 20M10.5 7.5v6M7.5 10.5h6';
const ZOOM = 5, visor = { i: 0, z: 1, x: 0, y: 0, dedos: new Map(), gesto: null };
$('vfechar').append(icone('M6 6l12 12M18 6L6 18')); $('vantes').append(icone('M15 5l-7 7 7 7')); $('vdepois').append(icone('M9 5l7 7-7 7'));

function abrirVisor(i) {
  mostrarNoVisor(i);
  if (!$('visor').open) $('visor').showModal();
  enquadrar(1);
}
function mostrarNoVisor(i) {
  const g = jogo.g; visor.i = (i + g.e.length) % g.e.length;
  $('vpalco').replaceChildren(folha(g.e[visor.i], g.k)); enquadrar(1); pintar();
}
function pintarVisor(g) {
  if (!$('visor').open) return;
  if (g.f !== 'votar') return $('visor').close();
  const { i } = visor, seu = g.e[i] === eu.id, votei = meuVoto(g) === i, s = Math.ceil(jogo.restante());
  if (mudou('visor', i, seu, votei, g.e.length, g.w)) {
    $('vqual').textContent = `${i + 1} de ${g.e.length} · ${PALAVRAS[g.w] || ''}`;
    $('vvotar').textContent = seu ? 'Este é o seu' : votei ? 'Seu voto' : 'Votar neste';
    $('vvotar').disabled = seu; $('vvotar').className = votei ? '' : 'go'; $('vvotar').setAttribute('aria-pressed', votei);
  }
  if (mudou('vtempo', s)) { $('vtempo').textContent = s; $('vtempo').className = s <= 10 ? 'pouco' : ''; }
}
// Muda o zoom mantendo parado o ponto (px, py), medido a partir do centro do palco.
function enquadrar(z, px = 0, py = 0) {
  const v = visor, p = $('vpalco'), c = p.firstChild; if (!c) return;
  z = Math.max(1, Math.min(ZOOM, z));
  v.x = px - (px - v.x) * z / v.z; v.y = py - (py - v.y) * z / v.z; v.z = z;
  const mx = Math.max(0, (c.offsetWidth * z - p.clientWidth) / 2), my = Math.max(0, (c.offsetHeight * z - p.clientHeight) / 2);
  v.x = Math.max(-mx, Math.min(mx, v.x)); v.y = Math.max(-my, Math.min(my, v.y));
  c.style.transform = `translate(${v.x}px,${v.y}px) scale(${z})`;
  p.classList.toggle('perto', z > 1);
  $('vzoom').textContent = z > 1 ? 'Inteiro' : 'Zoom';
}
{
  const p = $('vpalco'), { dedos } = visor;
  const centro = e => { const r = p.getBoundingClientRect(); return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2]; };
  const medir = () => { const [a, b = a] = [...dedos.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.hypot(a[0] - b[0], a[1] - b[1]) }; };
  p.addEventListener('pointerdown', e => {
    if (e.button) return;
    try { p.setPointerCapture(e.pointerId); } catch {}
    dedos.set(e.pointerId, centro(e));
    if (dedos.size === 1) visor.gesto = { de: centro(e), mexeu: false };
    else visor.gesto.mexeu = visor.gesto.pinca = true;
  });
  p.addEventListener('pointermove', e => {
    if (!dedos.has(e.pointerId)) return;
    const a = medir(); dedos.set(e.pointerId, centro(e)); const b = medir(), g = visor.gesto;
    if (!g.mexeu && Math.hypot(b.x - g.de[0], b.y - g.de[1]) < 8) { dedos.set(e.pointerId, [a.x, a.y]); return; }
    g.mexeu = true;
    if (visor.z > 1 || g.pinca) g.arrastou = true;
    visor.x += b.x - a.x; visor.y += b.y - a.y;
    enquadrar(a.d && b.d ? visor.z * b.d / a.d : visor.z, b.x, b.y);
  });
  const soltar = e => {
    if (!dedos.delete(e.pointerId) || dedos.size) return;
    const g = visor.gesto, [x, y] = centro(e), dx = x - g.de[0], dy = y - g.de[1];
    if (e.type === 'pointercancel') return;
    if (!g.mexeu) enquadrar(visor.z > 1 ? 1 : 2.5, x, y);
    else if (!g.arrastou && Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) mostrarNoVisor(visor.i + (dx < 0 ? 1 : -1));
  };
  p.addEventListener('pointerup', soltar); p.addEventListener('pointercancel', soltar);
  p.addEventListener('wheel', e => { e.preventDefault(); enquadrar(visor.z * Math.exp(-e.deltaY * (e.deltaMode ? .05 : .002)), ...centro(e)); }, { passive: false });
  $('vzoom').onclick = () => enquadrar(visor.z > 1 ? 1 : 2.5);
  $('vantes').onclick = () => mostrarNoVisor(visor.i - 1); $('vdepois').onclick = () => mostrarNoVisor(visor.i + 1);
  $('vvotar').onclick = () => jogo.votar(visor.i);
  $('vfechar').onclick = () => $('visor').close();
  $('visor').addEventListener('close', () => { dedos.clear(); p.replaceChildren(); delete vistos.visor; delete vistos.vtempo; });
  $('visor').addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); mostrarNoVisor(visor.i + d); } });
  addEventListener('resize', () => { if ($('visor').open) enquadrar(visor.z); });
}

function resultado(g) {
  const votos = g.e.map((id, i) => [id, Object.keys(g.vt).filter(v => g.vt[v] === i)]).sort((a, b) => b[1].length - a[1].length);
  const topo = votos[0][1].length, lideres = votos.filter(v => v[1].length === topo);
  cartao('solto', el('h2', {}, !topo ? 'Ninguém votou' : lideres.length > 1 ? 'Empate na votação!' : `${nome(votos[0][0])} levou essa`),
    el('div', { class: 'galeria' + (g.e.length === 2 || g.e.length === 4 ? ' par' : '') }, ...votos.map(([id, v]) => el('div', { class: topo && v.length === topo ? 'top' : '' }, folha(id, g.k), assinatura(id),
      el('span', { class: 'votos', 'aria-label': v.length ? 'Votos de ' + v.map(nome).join(', ') : 'Sem votos' }, ...v.map(p => cara(jogo.visto.get(p)?.cor)), v.length ? `+${v.length * 100}` : 'sem votos'), botaoSalvar(chaveDesenho(g, id, g.k))))));
}

function etapa(g, t, meu) {
  if (t === null) return cartao('', el('h2', {}, 'Partida em andamento'), el('p', {}, 'Você entra na próxima. No fim dá para ver tudo que saiu.'));
  if (!t) return cartao('', el('p', {}, 'Recebendo a sequência…'));
  if (t.tipo === 'desenho') return cartao('');
  if (meu) return cartao('', el('h2', {}, 'Enviado!'), el('p', {}, 'Esperando os outros.'), el('p', { id: 'conta' }));
  const k = g.id + g.k; if (rascunho.k !== k) rascunho = { k, t: '' };
  const campo = el('input', { id: 'frase', maxlength: 80, autocomplete: 'off', enterkeyhint: 'send', placeholder: t.quem ? 'O que é isso?' : 'Um tatu pedindo pizza na praia', 'aria-label': t.quem ? 'Descreva o desenho' : 'Sua frase' });
  campo.value = rascunho.t; campo.oninput = () => { rascunho.t = campo.value; };
  const f = el('form', { class: 'escrever' }, campo, el('button', { class: 'go' }, 'Enviar'));
  f.onsubmit = e => { e.preventDefault(); if (mandarFrase()) jogo.marcarPronto(true); else campo.focus(); };
  cartao('solto', el('h2', {}, t.quem ? 'Descreva este desenho' : 'Escreva uma frase para alguém desenhar'), t.quem && el('div', { class: 'unica' }, folha(t.quem, t.k)), f, el('p', { id: 'conta' }));
  if (matchMedia('(min-width:960px)').matches) campo.focus({ preventScroll: true });
}

const rolarAte = e => e.scrollIntoView({ block: 'nearest', behavior: menosAnimacao.matches ? 'auto' : 'smooth' });
function sequencia(g, mando, dono) {
  const passos = [];
  for (let i = 0; i < g.p; i++) {
    const id = autor(g, g.c, i), b = jogo.acervo.ler(id, g.b + i);
    if (b) passos.push({ i, id, k: g.b + i, frase: ehTexto(b.s) ? abrirTexto(b.s) : null });
  }
  const balao = t => el('p', { class: 'dito' }, t), ultima = g.p >= etapas(g), acabou = ultima && g.c >= g.par.length - 1;
  const origem = passos[0]?.i === 0 && passos[0].frase !== null ? passos.shift() : null, fim = passos.at(-1);
  const itens = passos.map(p => el('div', { class: 'item' }, assinatura(p.id), p.frase !== null ? balao(p.frase) : p.i === g.p - 1 ? revelar(p.id, p.k, g.id + p.k + p.id) : folha(p.id, p.k), p.frase === null && botaoSalvar(chaveDesenho(g, p.id, p.k))));
  const botao = mando ? el('button', { class: 'go', onclick: () => jogo.avancar() }, acabou ? 'Terminar' : ultima ? 'Próxima sequência' : 'Mostrar o próximo') : el('p', {}, `${dono} passa para o próximo.`);
  cartao('solto', origem ? el('div', { class: 'origem' }, el('span', {}, `${nome(origem.id)} começou com`), el('h2', {}, origem.frase)) : el('h2', {}, `Começou com ${nome(g.par[g.c])}`),
    itens.length > 0 && el('div', { class: 'fila' }, ...itens),
    // o fecho só aparece quando o último desenho termina de ser refeito
    ultima ? el('div', { id: 'fecho', hidden: '' }, origem && fim && el('div', { class: 'comparar' },
      el('div', {}, el('h3', {}, 'Começou assim'), balao(origem.frase)),
      el('div', {}, el('h3', {}, 'Terminou assim'), fim.frase !== null ? balao(fim.frase) : folha(fim.id, fim.k))),
      el('div', { class: 'linha' }, album.has(chaveSequencia(g, g.c)) && botaoSalvar(chaveSequencia(g, g.c), 'Salvar sequência na galeria'), botao)) : botao);
  if (itens.length) rolarAte(itens.at(-1));
  animar();
}

function fim(g, js, mando, dono) {
  const fone = g.cfg.m === 'fone', r = [...js].sort((a, b) => (g.pts[b.id] || 0) - (g.pts[a.id] || 0)), max = Math.max(1, g.pts[r[0]?.id] || 0), t = r.slice(0, 3);
  const empate = r[1] && (g.pts[r[0].id] || 0) === (g.pts[r[1].id] || 0);
  // No ranking contam as vitórias; empate no topo vale para todos que empataram.
  // Com duas pessoas não conta: quem desenha ganha o mesmo que quem acerta, e sempre dá empate.
  const ranking = fone ? null : el('p', { class: 'rk' }), topo = Math.max(0, ...Object.values(g.pts));
  if (ranking) anunciar(ranking, 'desenhista', js.length > 2 && topo && g.pts[eu.id] === topo ? 1 : 0, g.id + g.k);
  const lembrancas = mostrarAlbum();
  cartao(lembrancas ? 'solto' : '', el('h2', {}, fone ? 'Fim do telefone!' : empate ? 'Deu empate!' : `${r[0]?.nome} ganhou!`),
    fone ? el('p', {}, 'Aqui ninguém perde. Bora mais uma?') : el('div', { class: 'podio' }, ...[t[1], t[0], t[2]].filter(Boolean).map(p => el('div', { class: p === t[0] ? 'p1' : '' }, cara(p.cor), el('b', {}, p.nome), el('i', { style: `--h:${40 + 60 * (g.pts[p.id] || 0) / max}px` }, String(g.pts[p.id] || 0))))),
    ranking,
    mando ? el('div', { class: 'linha' }, el('button', { class: 'go', disabled: js.length < MODOS[g.cfg.m].min, onclick: () => jogo.comecar() }, 'Jogar de novo'), el('button', { onclick: () => jogo.voltar() }, 'Trocar de jogo')) : el('p', {}, `${dono} pode começar outra.`), lembrancas);
}
