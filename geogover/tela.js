// Interface: liga a foto, o mapa e a partida.
import { conectar, redeSolo } from './rede.js';
import { Partida } from './partida.js';
import { MODOS, LUGARES, SEGUNDOS, MAX, ordem, acertou } from './jogo.js';
import { Pano, baixarFoto, abrirFoto, fecharFoto } from './pano.js';
import { Mapa, lerMundo, distancia } from './mapa.js';
import { apelido, registrar, RECUSAS, anunciar } from '../ranking/ranking.js';

const $ = id => document.getElementById(id);
const guarda = (onde, k, v) => { try { const l = onde(); if (v === undefined) return l.getItem('geogover.' + k); v === null ? l.removeItem('geogover.' + k) : l.setItem('geogover.' + k, v); } catch { return null; } };
const local = (k, v) => guarda(() => localStorage, k, v), aba = (k, v) => guarda(() => sessionStorage, k, v);
const CORES = ['#c8402f', '#2867c4', '#7a45b8', '#b26a00', '#1a7f86', '#b8357f', '#4d6b1f', '#5a5f69', '#8a4b2a', '#3d3f9e'];
const el = (tag, props = {}, ...filhos) => { const e = Object.assign(document.createElement(tag), props); e.append(...filhos); return e; };
const letra = nome => (nome.trim()[0] || '?').toUpperCase();
const avatar = (nome, cor) => { const a = el('span', { className: 'av', textContent: letra(nome) }); a.style.setProperty('--c', CORES[cor % CORES.length]); return a; };
const botao = (texto, aoClicar, classe = '') => el('button', { type: 'button', textContent: texto, className: classe, onclick: aoClicar });
const milhar = n => Math.round(n).toLocaleString('pt-BR');

// Bússola: uma régua que corre conforme o giro. 0 grau é o norte real da foto.
const GRAU = 2.4, ROSA = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'];
$('regua').append(...Array.from({ length: 49 }, (_, i) => {
  const g = (i - 12) * 15, m = el('span', { className: g % 90 ? g % 45 ? '' : 'meio' : 'forte', textContent: g % 45 ? '' : ROSA[(g + 360) % 360 / 45] });
  m.style.left = (g + 180) * GRAU + 'px'; return m;
}));
const pano = new Pano($('foto'), graus => { $('regua').style.transform = `translateX(${-(graus + 180) * GRAU}px)`; });
let paises, fotos, mapa, jogo = null, rede = null;
const eu = { id: aba('id') || Math.random().toString(36).slice(2, 10).padEnd(6, '0'), nome: '', cor: 0 };
aba('id', eu.id);
$('nome').value = apelido() || local('nome') || '';

const json = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); };
const dados = Promise.all([json('mundo.json'), json('fotos.json'), json('famosos.json')]).then(([m, f, famosas]) => {
  paises = lerMundo(m); fotos = [...f, ...famosas]; mapa = new Mapa($('mapa'), paises, escolheu);
});
dados.catch(e => { console.error(e); $('estado').textContent = 'Não consegui carregar o jogo. Recarregue a página.'; });
if (!pano.funciona) { $('estado').textContent = 'Este navegador não mostra fotos 360 (WebGL desligado).'; for (const b of ['criar', 'entrar', 'treino']) $(b).disabled = true; }

// ---- entrada
const CAPA = { a: 'Bahai_Praha', l: 'CC BY-SA 4.0', g: .3 };
const passeio = !matchMedia('(prefers-reduced-motion:reduce)').matches;
async function capa() {
  try { const f = await abrirFoto(await baixarFoto('fotos/capa.webp')); if (jogo) return fecharFoto(f); pano.mostrar(f, CAPA.g); } catch (e) { console.warn(e); return; }
  const andar = () => { if (jogo) return; if (passeio && !pano.dedos.size && !document.hidden) pano.girar(.0007, 0); requestAnimationFrame(andar); };
  andar();
}
const doEndereco = () => /^#sala-([a-z0-9]{4})$/i.exec(location.hash)?.[1].toUpperCase();
const linkConvite = c => (document.querySelector('meta[name=convite]').content || location.href.split('#')[0]) + '#sala-' + c.toLowerCase();
const ERROS = { ...RECUSAS, vazia: 'Não achei ninguém nessa sala. Confira o código.', cheia: `Essa sala já tem ${MAX} pessoas.` };

async function entrar(codigo, { criar = false, solo = false } = {}) {
  eu.nome = $('nome').value.trim().slice(0, 16) || 'Alguém'; local('nome', $('nome').value.trim());
  const bs = [...$('entrada').querySelectorAll('button')]; bs.forEach(b => { b.disabled = true; });
  $('estado').textContent = criar ? 'Preparando…' : 'Procurando a sala…';
  try {
    // o nome da sala é o apelido do ranking; se o ranking não responder, o jogo segue assim mesmo
    const nome = solo ? '' : $('nome').value.trim(), r = nome && await registrar(nome);
    if (r === 'ocupado' || r === 'invalido') { if (!criar) $('codigo').value = codigo; throw new Error(r); }
    await dados;
    rede = solo ? redeSolo() : await conectar();
    if (!rede) throw new Error('rede');
    const p = new Partida(rede, codigo, eu, { fotos, km: (a, b) => distancia(paises, a, b), vistas: () => vistas().map(v => fotos.findIndex(f => f.f === v)).filter(i => i >= 0) }, pintar);
    await p.entrar(criar);
    jogo = p; $('estado').textContent = ''; $('inicio').hidden = true; $('sala').hidden = false;
    if (solo) { aba('sala', null); p.configurar({ m: 'pontos' }); }
    else { aba('sala', codigo); location.hash = 'sala-' + codigo.toLowerCase(); $('convite').textContent = 'Convidar · ' + codigo; }
    $('convite').hidden = solo; visto = {}; pintar();
  } catch (e) {
    console.warn(e); aba('sala', null);
    $('estado').textContent = ERROS[e.message] || 'A sala ao vivo não abriu aqui. Dá para treinar sozinho.';
  }
  bs.forEach(b => { b.disabled = false; });
}
const novoCodigo = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 31)]).join('');
$('criar').onclick = () => entrar(novoCodigo(), { criar: true });
$('treino').onclick = () => entrar('solo', { criar: true, solo: true });
$('entrada').onsubmit = e => {
  e.preventDefault(); const c = $('codigo').value.trim().toUpperCase();
  if (/^[A-Z0-9]{4}$/.test(c)) entrar(c); else { $('estado').textContent = 'O código tem 4 letras ou números.'; $('codigo').focus(); }
};
$('sair').onclick = async () => {
  const p = jogo; jogo = null; aba('sala', null); aba('jogo', null); location.hash = 'inicio';
  $('sala').hidden = $('aviso').hidden = true; $('inicio').hidden = false; await p?.sair(); capa();
};
$('convite').onclick = async () => {
  const c = $('convite'), cod = jogo.codigo;
  try { await navigator.clipboard.writeText(linkConvite(cod)); c.textContent = 'Link copiado'; } catch { c.textContent = 'Código: ' + cod; }
  setTimeout(() => { c.textContent = 'Convidar · ' + cod; }, 1800);
};
$('encerrar').onclick = () => jogo.encerrar();
$('verCreditos').onclick = async () => {
  await dados;
  const autores = new Map(); for (const f of [...fotos, CAPA]) { const k = f.a + ' · ' + f.l; autores.set(k, (autores.get(k) || 0) + 1); }
  $('creditos').querySelector('ul').replaceChildren(...[...autores].sort((a, b) => b[1] - a[1]).map(([a, n]) => el('li', { textContent: `${a} (${n === 1 ? '1 foto' : n + ' fotos'})` })));
  $('creditos').showModal();
};
$('creditos').querySelector('button').onclick = () => $('creditos').close();

// Fotos que esta pessoa já viu: quem abre a sala começa pelas que ainda não apareceram.
const vistas = () => { try { return JSON.parse(local('vistas')) || []; } catch { return []; } };
const lembrar = f => local('vistas', JSON.stringify([...vistas().filter(v => v !== f), f].slice(-600)));

// Com rotação (r), f é o número da foto no Mapillary e quem traz o arquivo é a função do servidor; sem r, é um arquivo da pasta fotos.
// pelo: o servidor entrega o próprio arquivo, para quando o navegador bloqueia o endereço das imagens (bloqueador de anúncios, rede de empresa).
// As comuns, do Wikimedia Commons, trazem o endereço (i).
const endereco = (f, pelo) => f.i && !pelo ? f.i : f.r || f.i ? `/api/foto/?id=${f.f}${pelo ? '&pelo=1' : ''}` : 'fotos/' + f.f;

// ---- fotos: a da vez, com novas tentativas. Se nenhuma der certo, o anfitrião troca a foto da sala toda.
let vez = -1, falha = -1;
// Guarda o arquivo da foto da vez e o da seguinte, que vem baixando durante a rodada.
const guardadas = new Map();
let bloqueado = false; // o caminho direto falhou nesta visita: vai logo pelo servidor
function baixar(i, aoAndar) {
  let b = guardadas.get(i);
  if (!b) {
    b = { ouvir: null }; guardadas.set(i, b);
    b.arquivo = baixarFoto(endereco(fotos[i], bloqueado), (n, t) => b.ouvir?.(n, t)); b.arquivo.catch(() => { if (guardadas.get(i) === b) guardadas.delete(i); });
    for (const k of guardadas.keys()) if (guardadas.size > 3 && k !== i && k !== vez) guardadas.delete(k);
  }
  if (aoAndar) b.ouvir = aoAndar;
  return b.arquivo;
}
// A foto começa virada para um lado sorteado, o mesmo para a sala toda. Com ponto turístico (v: direção dele),
// o sorteio é só de quanto ele fica fora do centro.
const giro = f => { const g = jogo.g; let n = g.rd * 7919; for (const c of g.id) n = (n * 31 + c.charCodeAt(0)) % 100003; n /= 100003; return f.v === undefined ? n * 2 * Math.PI : (f.v + (n - .5) * 60) * Math.PI / 180; };
async function trazer(i) {
  vez = i; pano.limpar(); $('carregando').hidden = false;
  const barra = $('carregando').querySelector('b');
  barra.style.width = '0';
  for (let n = 0; vez === i; n++) try {
    const f = await abrirFoto(await baixar(i, (a, t) => { if (vez === i) barra.style.width = Math.min(100, a / (t || fotos[i].b) * 100) + '%'; }), fotos[i].r, fotos[i].t, !!fotos[i].i);
    if (vez !== i || !jogo) return fecharFoto(f);
    pano.mostrar(f, giro(fotos[i])); $('carregando').hidden = true; pronta = i; pintar();
    if (fotos[jogo.g?.prox]) baixar(jogo.g.prox).catch(() => {});
    return;
  } catch (e) {
    console.warn(e); guardadas.delete(i); bloqueado = !bloqueado;
    if (vez !== i) return;
    barra.style.width = '0';
    if (n >= 2) { falha = i; pintar(); }        // avisa a sala, e segue tentando enquanto a foto for esta
    await new Promise(r => setTimeout(r, n < 2 ? 500 : 4000));
  }
}
$('denovo').onclick = () => jogo?.retomar();
let pronta = -1;

// ---- mapa
function escolheu(id) { const b = $('confirmar'); b.disabled = false; b.className = 'go pronto'; b.textContent = 'Confirmar ' + paises.get(id).nome; }
const grande = sim => $('painel').classList.toggle('grande', sim);
$('abrir').onclick = () => { grande(true); };
$('fechar').onclick = () => { grande(false); };
$('painel').addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && podeChutar()) grande(true); });
$('foto').addEventListener('pointerdown', () => grande(false));
$('confirmar').onclick = () => { if (mapa.escolha && podeChutar()) { jogo.chutar(mapa.escolha); grande(false); } };
const [zf1, zf2] = $('zoom').children, [zm1, zm2] = $('zmapa').children;
zf1.onclick = () => pano.aproximar(.8); zf2.onclick = () => pano.aproximar(1.25);
zm1.onclick = () => mapa.aproximar(1.7); zm2.onclick = () => mapa.aproximar(1 / 1.7);
const podeChutar = () => !!jogo?.g && jogo.g.f === 'foto' && pronta === jogo.g.foto && jogo.jogo && !jogo.chute && !jogo.g.ch[eu.id];

// ---- pintura
let visto = {};
const mudou = (k, v) => { const s = JSON.stringify(v); if (visto[k] === s) return false; visto[k] = s; return true; };

function pintar() {
  const p = jogo, g = p?.g; if (!g) return;
  const caiu = !p.a.conectado(); $('aviso').hidden = !caiu; if (caiu) $('aviso').textContent = 'Você perdeu a conexão. Recarregue para voltar à sala.';
  const emJogo = ['carrega', 'foto', 'resultado'].includes(g.f), res = g.f === 'resultado', solo = p.rede.tipo === 'solo';

  if (emJogo && vez !== g.foto) trazer(g.foto);
  if (!emJogo && vez !== -1) { vez = pronta = falha = -1; $('carregando').hidden = true; }
  if ((g.f === 'carrega' || g.f === 'foto') && pronta === g.foto && mudou('pr', g.k)) p.carregada(g.k);
  if (g.f === 'carrega' && pronta !== g.foto && falha === g.foto && mudou('fa', g.k)) p.falhou(g.k);
  // com a foto já aberta aqui, o aviso é que falta alguém
  const espera = g.f === 'carrega' && pronta === g.foto && !solo;
  if (emJogo) $('carregando').hidden = res || pronta === g.foto && !espera;
  $('carregando').classList.toggle('espera', espera);
  $('carregando').querySelector('span').textContent = g.travou ? 'As fotos não estão chegando. O tempo está parado.' + (p.anfitriao ? '' : ' O dono da sala pode tentar de novo.')
    : espera ? 'Esperando a foto abrir para todo mundo…' : g.f === 'foto' ? 'A foto não chegou para você. Tentando de novo…' : g.trocas ? 'Essa foto não abriu. Buscando outra…' : 'Indo para outro país…';
  $('denovo').hidden = !(g.travou && p.anfitriao);

  if (mudou('fase', [g.f, g.k, g.id])) {
    if (g.f === 'carrega' || g.f === 'foto') { mapa.mostrar(null); mapa.ativo = true; grande(false); }
    if (res) {
      lembrar(fotos[g.foto].f);
      const c = fotos[g.foto].p;
      $('painel').classList.add('res');
      requestAnimationFrame(() => mapa.mostrar({ certo: c, chutes: Object.entries(g.ch).map(([id, [pais]]) => ({ pais, cor: CORES[p.cor(id) % CORES.length], letra: letra(p.nome(id)) })) }));
    } else $('painel').classList.remove('res');
  }
  $('rodada').textContent = !emJogo ? '' : g.cfg.m === 'elimina' ? `Rodada ${g.rd} · restam ${g.jog.filter(id => !(id in g.fora)).length}` : `Rodada ${g.rd} de ${g.cfg.r}`;
  const s = g.f === 'foto' && g.cfg.s ? Math.ceil(p.restante()) : ''; $('tempo').textContent = s; $('tempo').className = s !== '' && s <= 10 ? 'pouco' : '';
  $('encerrar').hidden = !(g.f === 'foto' && !g.cfg.s && p.anfitriao && !solo && !podeChutar());
  $('convite').hidden = solo || !$('encerrar').hidden;
  $('zoom').hidden = !emJogo || res || pronta !== g.foto; $('bussola').hidden = $('zoom').hidden || !!fotos[g.foto].i; // foto comum não tem norte

  const pode = podeChutar(), b = $('confirmar'), chutou = p.chute || g.ch[eu.id]?.[0];
  const ve = g.f === 'foto' && (pronta === g.foto || !!chutou); $('painel').hidden = !(res || ve);
  $('abrir').classList.toggle('vale', ve && !$('painel').classList.contains('grande'));
  if (g.f === 'foto' && mudou('bot', [g.k, pode, chutou])) {
    mapa.ativo = pode; b.disabled = true; b.className = 'go'; b.textContent = chutou ? `Chute dado: ${paises.get(chutou)?.nome}` : pode ? 'Clique em um país' : 'Você está só assistindo';
    $('abrir').textContent = chutou ? 'Ver o mapa' : pode ? 'Chutar no mapa' : 'Ver o mapa';
    if (chutou) { mapa.escolha = chutou; mapa.pintar(); }
  }

  // jogadores ao lado
  const lista = !emJogo || res || solo ? [] : ordem(g, p.vivos).map(id => ({ id, nome: p.nome(id), cor: p.cor(id), pts: g.pts[id] || 0, out: g.cfg.m === 'elimina' && (id in g.fora || !g.jog.includes(id)), fez: g.f === 'foto' && p.jaChutou(id) }));
  if (mudou('jog', lista)) $('jogadores').replaceChildren(...lista.map(j => {
    const a = avatar(j.nome, j.cor); if (j.fez) a.classList.add('feito');
    return el('li', { className: j.out ? 'out' : '', title: j.fez ? j.nome + ' já chutou' : j.nome }, a, el('span', { className: 'nome', textContent: j.nome }), el('span', { className: 'pts', textContent: j.out ? 'fora' : milhar(j.pts) }));
  }));
  if (res && mudou('res', [g.k, p.anfitriao])) resumo(p, g);
  cartao(p, g, solo);
}

function resumo(p, g) {
  const f = fotos[g.foto], certo = f.p, meu = g.ch[eu.id], elim = g.cfg.m === 'elimina';
  const ids = [...new Set([...Object.keys(g.ch), ...p.vivos.filter(id => !elim || g.jog.includes(id) && (!(id in g.fora) || g.fora[id] === g.rd))])].sort((a, b) => (g.ch[b]?.[2] ?? -1) - (g.ch[a]?.[2] ?? -1));
  const sairam = elim ? ids.filter(id => g.fora[id] === g.rd) : [];
  const sub = sairam.length ? `${new Intl.ListFormat('pt-BR').format(sairam.map(id => id === eu.id ? 'Você' : p.nome(id)))} ${sairam.length > 1 ? 'saem' : 'sai'} nesta rodada.`
    : elim ? 'Empate geral: ninguém sai.' : meu ? (acertou(f, meu[0]) ? 'Você acertou.' : `Seu chute foi ${paises.get(meu[0])?.nome}.`) : 'Você não chutou desta vez.';
  const ultima = elim ? g.jog.filter(id => !(id in g.fora) && p.vivos.includes(id)).length < 2 : g.rd >= g.cfg.r;
  $('resumo').replaceChildren(
    el('h2', { textContent: paises.get(certo).nome }), ...(f.n ? [el('p', { className: 'lugar', textContent: f.o ? `${f.n}, na divisa com ${paises.get(f.o).nome}` : f.n })] : []), el('p', { className: 'sub', textContent: sub }),
    el('ol', {}, ...ids.map(id => {
      const c = g.ch[id];
      return el('li', { className: c && acertou(f, c[0]) ? 'acertou' : '' }, avatar(p.nome(id), p.cor(id)), el('span', { className: 'nome', textContent: p.nome(id) }), el('b', { textContent: '+' + (c?.[2] || 0) }), el('small', { textContent: c ? paises.get(c[0])?.nome || '?' : 'não chutou' }));
    })),
    ...(p.anfitriao ? [botao(ultima ? 'Ver resultado' : 'Próxima foto', () => p.avancar(), 'go')] : []),
    el('p', { className: 'fonte' }, f.i ? `Foto de ${f.a} no Wikimedia Commons, ${f.l}. ` : `Foto de ${f.a} no Mapillary, ${f.l}, nivelada e recomprimida. `, el('a', { href: f.u, target: '_blank', rel: 'noopener', textContent: 'Ver original' })));
}

const NOMES = { pontos: 'Pontos', elimina: 'Eliminatório', mundo: 'Mundo todo', famosos: 'Lugares famosos' };
function cartao(p, g, solo) {
  const c = $('cartao'); c.hidden = !['sala', 'fim'].includes(g.f); if (c.hidden) { visto.cartao = null; return; }
  const gente = p.jogadores.map(j => [j.id, j.nome, j.cor]);
  if (!mudou('cartao', [g.f, g.k, g.cfg, g.pts, gente, p.anfitriao])) return;
  const dono = p.anfitriao, falta = gente.length < MODOS[g.cfg.m].min;
  const comecar = texto => Object.assign(botao(falta ? 'Falta gente para começar' : texto, () => p.comecar(), 'go'), { disabled: falta });
  if (g.f === 'sala') {
    const ops = (rotulo, lista, atual, por, nome = x => x) => el('div', {}, el('span', { textContent: rotulo }), dono
      ? el('div', { className: 'ops' }, ...lista.map(v => { const b = botao(nome(v), () => p.configurar(por(v))); b.setAttribute('aria-pressed', v === atual); return b; })) : el('b', { textContent: nome(atual) }));
    c.replaceChildren(
      ...(solo ? [el('h2', { textContent: 'Treino' })] : [el('p', { textContent: 'Passe este código para os amigos' }), el('div', { className: 'cod', textContent: p.codigo }),
        el('ul', { className: 'gente' }, ...gente.map(([, nome, cor]) => el('li', {}, avatar(nome, cor), el('span', { className: 'nome', textContent: nome }))))]),
      el('div', { className: 'cfg' },
        ...(solo ? [] : [ops('Modo', Object.keys(MODOS), g.cfg.m, m => ({ m }), m => NOMES[m])]),
        ...(g.cfg.m === 'pontos' ? [ops('Rodadas', MODOS.pontos.rodadas, g.cfg.r, r => ({ r }))] : []),
        ops('Fotos', LUGARES, g.cfg.l || 'mundo', l => ({ l }), l => NOMES[l]),
        ops('Tempo por foto', SEGUNDOS, g.cfg.s, s => ({ s }), s => s ? s + ' s' : 'Livre')),
      el('p', { textContent: g.cfg.m === 'elimina' ? 'O pior chute de cada rodada sai. Se todo mundo acertar, sai o mais lento. O último que sobrar vence.' : 'Acertar o país vale até 1.000 pontos, e mais rápido vale mais. Errar por perto também pontua.' }),
      dono ? comecar('Começar') : el('p', { textContent: 'Esperando o dono da sala começar.' }));
    return;
  }
  // treino e sala de uma pessoa só não contam no ranking
  const ranking = el('p', { className: 'rk' });
  if (!solo) anunciar(ranking, 'geogover', Object.keys(g.pts).length > 1 ? g.pts[eu.id] || 0 : 0, g.id + g.k);
  const ids = ordem(g, [...new Set([...Object.keys(g.pts), ...p.vivos])]), v = ids[0];
  c.replaceChildren(
    el('h2', { textContent: solo ? `${milhar(g.pts[eu.id] || 0)} pontos` : v === eu.id ? 'Você venceu' : `${p.nome(v)} venceu` }),
    ...(solo ? [el('p', { textContent: `De ${milhar(g.cfg.r * 1000)} possíveis em ${g.cfg.r} fotos.` })] : [el('ol', { className: 'final' }, ...ids.map(id => el('li', {}, avatar(p.nome(id), p.cor(id)), el('span', { className: 'nome', textContent: p.nome(id) }), el('b', { textContent: milhar(g.pts[id] || 0) }))))]),
    ...(solo ? [] : [ranking]),
    dono ? el('div', { className: 'linha' }, botao('Mudar regras', () => p.voltar()), comecar('Jogar de novo')) : el('p', { textContent: 'O dono da sala pode começar outra.' }));
}
setInterval(() => { if (jogo) pintar(); }, 250);

// ---- volta para a sala depois de recarregar, ou abre pelo link do convite
capa();
{ const c = aba('sala'), link = doEndereco(); if (c && (!link || c === link)) entrar(c); else if (link) { $('codigo').value = link; $('estado').textContent = `Convite para a sala ${link}. Ponha seu apelido e toque em Entrar.`; } }
