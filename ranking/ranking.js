// Apelido e ranking, iguais para todos os jogos. O banco está em banco.sql.
// Nada aqui lança erro: sem banco ou sem internet, os jogos seguem sem ranking.
import { SUPABASE_URL, SUPABASE_CHAVE } from '../geogover/config.js';

const LUGAR = 'hangover.jogador';
const ler = () => { try { return JSON.parse(localStorage.getItem(LUGAR)) || {}; } catch { return {}; } };
const gravar = v => { try { localStorage.setItem(LUGAR, JSON.stringify(v)); return true; } catch { return false; } };

async function chamar(funcao, dados) {
  if (!SUPABASE_URL) return null;
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${funcao}`, {
      method: 'POST', signal: AbortSignal.timeout(6000),
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_CHAVE }, body: JSON.stringify(dados),
    });
    if (!r.ok) throw new Error(r.status);
    return await r.json();
  } catch (e) { console.warn('ranking', funcao, e); return null; }
}

// O dia no relógio de quem joga, como AAAA-MM-DD.
export const hoje = (d = new Date()) => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
export const apelido = () => ler().apelido || '';

// Reserva o apelido para este navegador, ou troca o que ele já tinha.
// Se o apelido já tem dono, pergunta se é a mesma pessoa em outro aparelho.
// Devolve ok, ocupado, invalido, ou fora quando o ranking não respondeu.
export async function registrar(nome) {
  nome = nome.replace(/\s+/g, ' ').trim();
  const eu = ler();
  if (eu.apelido && eu.apelido === nome) return 'ok';
  // o segredo é guardado antes do pedido: se a resposta se perder, a próxima tentativa ainda é do mesmo dono
  if (!eu.segredo) { eu.segredo = crypto.randomUUID(); if (!gravar(eu)) return 'fora'; }
  const pedir = () => chamar('ranking_apelido', { p_segredo: eu.segredo, p_apelido: nome });
  let r = await pedir();
  if (r === 'ocupado' && await perguntar(nome, eu.apelido)) {
    const s = await chamar('ranking_sou_eu', { p_segredo: eu.segredo, p_apelido: nome });
    if (s === 'ok' || s === 'livre') r = await pedir(); // agora é dele: grava do jeito que foi escrito
  }
  if (r === 'ok') gravar({ ...eu, apelido: nome });
  return r || 'fora';
}

// "Sou eu": usa a caixa e os botões do jogo em que está.
function perguntar(nome, atual) {
  const el = (tag, p = {}, ...f) => { const e = Object.assign(document.createElement(tag), p); e.append(...f); return e; };
  const cx = el('dialog', {},
    el('h2', { textContent: `“${nome}” já tem dono. É você?` }),
    el('p', { textContent: 'Se você criou esse apelido em outro aparelho ou navegador, pode usar aqui também, com os mesmos pontos.' + (atual ? ` Este navegador deixa de usar “${atual}”.` : '') }),
    el('div', {}, el('button', { type: 'button', className: 'go', textContent: 'Sou eu', onclick: () => cx.close('sim') }), el('button', { type: 'button', textContent: 'Escolher outro', onclick: () => cx.close() })));
  cx.style.cssText = 'margin:auto;border:0;border-radius:22px;padding:26px;width:min(430px,calc(100vw - 32px));background:#fff;color:#17181b;text-align:left';
  cx.children[0].style.cssText = 'font-size:26px;line-height:1.15;overflow-wrap:anywhere;margin:0'; cx.children[1].style.margin = '12px 0 20px'; cx.children[2].style.cssText = 'display:flex;flex-wrap:wrap;gap:10px';
  document.body.append(cx); cx.showModal();
  return new Promise(ok => cx.addEventListener('close', () => { cx.remove(); ok(cx.returnValue === 'sim'); }));
}
export const RECUSAS = { ocupado: 'Esse apelido já tem dono. Escolha outro.', invalido: 'Esse apelido não vale. Escolha outro.', fora: 'O ranking não respondeu. Tente de novo daqui a pouco.' };

export async function pontuar(jogo, pontos, partida, dia = hoje()) {
  const eu = ler(); if (!eu.apelido) return 'sem_apelido';
  const r = await chamar('ranking_pontuar', { p_segredo: eu.segredo, p_jogo: jogo, p_pontos: pontos, p_partida: partida, p_dia: dia });
  if (r === 'sem_apelido') gravar({ segredo: eu.segredo }); // o apelido foi apagado no banco
  return r || 'fora';
}

// { total, eu, linhas: [{ pos, apelido, pontos, partidas, eu }] }, ou null se o ranking não respondeu
export async function ver(jogo, periodo, dia = hoje()) {
  const eu = ler(), v = await chamar('ranking_ver', { p_jogo: jogo, p_periodo: periodo, p_dia: dia, p_segredo: eu.segredo || null });
  if (v?.eu && v.eu.apelido !== eu.apelido && ler().apelido === eu.apelido) gravar({ ...eu, apelido: v.eu.apelido }); // trocado em outro aparelho
  return v;
}

// Galeria do Desenhista. O banco dela está em ../desenhista/banco.sql.
// partes: [{ quem, desenho }] para um desenho só; a sequência do telefone tem também { quem, frase }
export async function guardarNaGaleria(origem, legenda, partes) {
  const eu = ler(); if (!eu.apelido) return 'sem_apelido';
  return await chamar('galeria_guardar', { p_segredo: eu.segredo, p_origem: origem, p_legenda: legenda, p_partes: partes }) || 'fora';
}
// [{ id, legenda, partes, salvo_por, criado_em, meu }], do mais novo para o mais antigo, ou null
export const verGaleria = (antes = null) => chamar('galeria_ver', { p_antes: antes, p_segredo: ler().segredo || null });
export const tirarDaGaleria = id => chamar('galeria_tirar', { p_segredo: ler().segredo || null, p_id: id });

const UNIDADE = { desenhista: ['vitória', 'vitórias'] };
export const contar = (jogo, n) => `${Number(n).toLocaleString('pt-BR')} ${(UNIDADE[jogo] || ['ponto', 'pontos'])[n === 1 ? 0 : 1]}`;

// Linha para o fim de uma partida: guarda o resultado, se houver, e escreve a posição do dia em `alvo`.
const enviadas = new Map();
export async function anunciar(alvo, jogo, pontos, partida) {
  const link = Object.assign(document.createElement('a'), { href: `../ranking/#${jogo}`, target: '_blank', textContent: 'Ver ranking' });
  alvo.replaceChildren(link);
  if (pontos > 0) { if (!enviadas.has(partida)) enviadas.set(partida, pontuar(jogo, pontos, partida)); await enviadas.get(partida); }
  const eu = (await ver(jogo, 'hoje'))?.eu;
  if (eu) alvo.replaceChildren(`Você está em ${eu.pos}º no ranking de hoje, com ${contar(jogo, eu.pontos)}. `, link);
}
