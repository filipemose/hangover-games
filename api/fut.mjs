// O juiz das salas do Fut Hangover. Lê a sala no Supabase, aplica o pedido com fut/sala.js e grava.
// Precisa da variável FUT_JUIZ no projeto da Vercel (a chave que o fut/salas.sql cria). Sem ela, as salas ficam desligadas.
import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { gzipSync, gunzipSync } from 'node:zlib';
import * as S from '../fut/sala.js';
import { limparCodigo, codigoVale } from '../fut/online.js';
import { trocarElencos, porBandeiras, porNovidades } from '../fut/carreira.js';
import { SUPABASE_URL, SUPABASE_CHAVE } from '../geogover/config.js';

const URL_BANCO = process.env.FUT_BANCO || `${SUPABASE_URL}/rest/v1/rpc`; // FUT_BANCO: só nos testes
const resumo = t => createHash('sha256').update(String(t)).digest('hex');
class Recusa extends Error {}

async function banco(funcao, dados) {
  const r = await fetch(`${URL_BANCO}/${funcao}`, {
    method: 'POST', signal: AbortSignal.timeout(8000),
    headers: { 'Content-Type': 'application/json', apikey: SUPABASE_CHAVE }, body: JSON.stringify({ p_chave: process.env.FUT_JUIZ, ...dados }),
  });
  if (r.status === 404 || r.status === 401 || r.status === 403) throw new Recusa('desligada');
  if (!r.ok) throw new Error(`${funcao} ${r.status} ${(await r.text()).slice(0, 200)}`);
  return r.json();
}
// Avisa os navegadores de que há novidade. É só um cutuque: quem recebe vem buscar aqui.
async function cutucar(codigo, versao) {
  if (process.env.FUT_MUDO) return; // só nos testes
  await fetch(`${SUPABASE_URL}/realtime/v1/api/broadcast`, {
    method: 'POST', signal: AbortSignal.timeout(2500), headers: { 'Content-Type': 'application/json', apikey: SUPABASE_CHAVE },
    body: JSON.stringify({ messages: [{ topic: `fut-${codigo}`, event: 'm', payload: { v: versao } }] }),
  }).catch(e => console.warn('cutucar', e.message));
}

const guardadas = new Map(); // a última versão de cada sala que esta máquina viu, para não baixar de novo
function guardar(codigo, versao, texto) { guardadas.delete(codigo); guardadas.set(codigo, { versao, texto }); if (guardadas.size > 20) guardadas.delete(guardadas.keys().next().value); }

// Os jogadores reais ficam na memória da máquina; clubes novos entram na virada do ano, então a lista faz falta a temporada toda.
let reais = null;
async function buscarReais() {
  const d = await banco('fut_elencos_juiz', {}); if (!d) throw new Recusa('semcodigo');
  const { times, empresas } = JSON.parse(gunzipSync(Buffer.from(d, 'base64')).toString()); reais = { times, empresas };
}
let escudos = null, escudosEm = 0; // de tempo em tempo busca de novo: a imagem do banco pode ter mudado
async function buscarEscudos() {
  try { if (!escudos || Date.now() - escudosEm > 600e3) { escudos = await banco('fut_escudos_juiz', {}) || escudos; escudosEm = Date.now(); } } catch (e) { console.warn('escudos', e.message); } // sem eles, a tela desenha os seus
  return escudos;
}
// Criar sala não pede código, então cada endereço cria poucas por vez.
const criadas = new Map();
function podeCriar(ip) {
  const agora = Date.now(), l = (criadas.get(ip) || []).filter(t => agora - t < 600e3); if (l.length >= 6) throw new Recusa('espera');
  l.push(agora); criadas.set(ip, l); if (criadas.size > 1000) criadas.clear();
}

// Nesta máquina, um pedido por vez em cada sala. Entre máquinas diferentes, quem decide é o número da versão no banco.
const filas = new Map();
function mexer(codigo, ...a) {
  const vez = (filas.get(codigo) || Promise.resolve()).catch(() => {}).then(() => tentar(codigo, ...a));
  filas.set(codigo, vez); vez.catch(() => {}).finally(() => { if (filas.get(codigo) === vez) filas.delete(codigo); });
  return vez;
}
// Abre a sala, anda até agora, aplica f e grava. Se outra pessoa gravou no meio, começa de novo com o que ela deixou.
async function tentar(codigo, quem, versaoDele, f) {
  for (let i = 0; i < 15; i++) {
    const g = guardadas.get(codigo), r = await banco('fut_sala_abrir', { p_codigo: codigo, p_versao: g?.versao || 0, p_quem: quem });
    if (r.erro) throw new Recusa('sala');
    if (r.estado) guardar(codigo, r.versao, gunzipSync(Buffer.from(r.estado, 'base64')).toString());
    // Daqui até a resposta pronta não há espera: os tetos de salário são da sala aberta agora.
    const antes = guardadas.get(codigo).texto; let s = S.abrirSala(antes);
    if (s.real && !reais) { await buscarReais(); s = S.abrirSala(antes); }
    trocarElencos(s.real ? reais.times : null, s.real ? reais.empresas : null); porBandeiras(s.m); if (s.fase !== 'jogo') porNovidades(s.m);
    S.andar(s, r.agora, r.vistos);
    const { diz = {}, novo = null, quem: id = quem } = f(s, r.vistos) || {};
    const { agora, ...resto } = s, mudou = S.guardarSala(resto) !== S.guardarSala({ ...S.abrirSala(antes), agora: undefined });
    const vistos = novo ? { ...r.vistos, [novo]: r.agora } : r.vistos, texto = (mudou || novo) && S.guardarSala(s);
    const resposta = versao => ({ ...diz, versao, agora: r.agora, ...(versao === versaoDele ? { igual: true, presentes: S.presentes(s, vistos), jogo: s.fase === 'jogo' ? S.verJogo(s, s.tecnicos.find(t => t.id === id)) : undefined } : { sala: S.verPara(s, id, vistos) }) });
    if (!mudou && !novo) return resposta(r.versao);
    const pronta = resposta(r.versao + 1);
    const v = await banco('fut_sala_gravar', { p_codigo: codigo, p_versao: r.versao, p_estado: gzipSync(texto).toString('base64'), p_novo: novo });
    if (v === null) { await new Promise(ok => setTimeout(ok, 20 + Math.random() * 60 * (i + 1))); continue; }
    guardar(codigo, v, texto);
    return { ...pronta, cutuque: v };
  }
  throw new Recusa('cheia');
}

async function conferirSenha(senha, ip) {
  const r = await banco('fut_senha_confere', { p_senha: String(senha || '').slice(0, 200), p_quem: resumo(ip) });
  if (r !== 'ok') throw new Recusa(r === 'desligada' ? 'semcodigo' : r);
}
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const entrar = (nome, token) => s => { const r = S.entrar(s, nome, resumo(token)); if (r.erro) throw new Recusa(r.erro); return { novo: r.id, quem: r.id, diz: { id: r.id, token } }; };

async function atender(q, ip) {
  if (!process.env.FUT_JUIZ) throw new Recusa('desligada');
  if (q.acao === 'criar') {
    // Código escolhido por quem cria. Vazio: sorteado.
    const quer = limparCodigo(q.quer); if (quer ? !codigoVale(quer) : String(q.quer ?? '').trim()) throw new Recusa('codigo');
    const real = !!String(q.senha || '').trim(); if (real) await conferirSenha(q.senha, ip);
    podeCriar(ip);
    for (let i = 0; i < (quer ? 1 : 5); i++) {
      const codigo = quer || Array.from({ length: 6 }, () => LETRAS[randomInt(LETRAS.length)]).join(''), token = randomBytes(24).toString('hex'), s = { ...S.novaSala(codigo, Date.now()), real };
      const { novo, diz } = entrar(q.nome, token)(s);
      if (await banco('fut_sala_gravar', { p_codigo: codigo, p_versao: 0, p_estado: gzipSync(S.guardarSala(s)).toString('base64'), p_novo: novo })) return { ...diz, codigo };
    }
    if (quer) throw new Recusa('ocupado'); // a sala que já existe fica como está
    throw new Error('sem código livre');
  }
  const codigo = limparCodigo(q.codigo); if (!codigoVale(codigo)) throw new Recusa('sala');
  if (q.acao === 'entrar') return mexer(codigo, null, 0, entrar(q.nome, randomBytes(24).toString('hex')));
  const id = q.id, token = Buffer.from(resumo(q.token)); if (!Number.isSafeInteger(id)) throw new Recusa('lugar');
  const provar = s => { const t = s.tecnicos.find(t => t.id === id); if (!t || !timingSafeEqual(Buffer.from(t.senha), token)) throw new Recusa('lugar'); };
  if (q.acao === 'ver') return mexer(codigo, id, q.versao, provar);
  if (q.acao === 'escudos') {
    let real; await mexer(codigo, id, 0, s => { provar(s); real = s.real; });
    return { escudos: real ? await buscarEscudos() : null };
  }
  if (q.acao === 'longe') { let longe; await mexer(codigo, id, 0, s => { provar(s); longe = s.m && S.empacotarLonge(s.m); }); return { longe }; }
  if (q.acao !== 'pedir') throw new Recusa('pedido');
  if (q.pedido === 'reais') await conferirSenha(q.args?.[0], ip);
  return mexer(codigo, id, q.versao, (s, vistos) => { provar(s); const { volta, ...diz } = S.pedir(s, id, String(q.pedido), q.args, vistos); return { diz, novo: volta }; });
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ erro: 'pedido' });
  try {
    const q = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    if (!q || typeof q !== 'object') return res.status(400).json({ erro: 'pedido' });
    const { cutuque, ...r } = await atender(q, String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0]);
    // Quem pediu não espera o aviso aos outros: na Vercel ele termina depois da resposta.
    const aviso = cutuque && cutucar(limparCodigo(q.codigo), cutuque), depois = globalThis[Symbol.for('@vercel/request-context')]?.get?.()?.waitUntil;
    if (aviso) if (depois) depois(aviso); else await aviso;
    return res.status(200).json(r);
  } catch (e) {
    if (e instanceof Recusa) return res.status(200).json({ recusa: e.message });
    console.error('fut', e); return res.status(500).json({ recusa: 'fora' });
  }
}
