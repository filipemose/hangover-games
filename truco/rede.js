// Sala: quem está nela, o estado de cada um e os recados (sinais e olhares).
// Passa pelo Supabase, que no plano grátis aceita 100 mensagens por segundo no projeto todo.
// O truco manda pouca coisa: uma mensagem por jogada, os sinais e para onde cada um está olhando.
//
//   const sala = await entrarNaSala(codigo, id)
//   sala.publicar({ campo: valor })    // atualiza o meu estado (null apaga o campo)
//   sala.pessoas()                     // [{ id, eu, estado }]
//   sala.recado(dados) · sala.aoRecado(fn)   // vai para todos, uma vez só
//   sala.aoMudar(fn) · sala.conectado() · sala.sair()
import { SUPABASE_URL, SUPABASE_CHAVE } from '../geogover/config.js';

export const real = !!SUPABASE_URL && !new URLSearchParams(location.search).has('local');
export const entrarNaSala = (codigo, eu) => (real ? salaSupabase : salaLocal)(codigo, eu);

const juntar = (estado, x) => { const e = { ...estado, ...x }; for (const k in e) if (e[k] === null) delete e[k]; return e; };

let cliente;
async function abrirCliente() {
  if (!window.supabase) await new Promise((ok, erro) => {
    const s = document.createElement('script');
    s.src = new URL('../geogover/supabase.js', import.meta.url).href; s.onload = ok; s.onerror = () => erro(new Error('supabase.js não carregou'));
    document.head.append(s);
  });
  return cliente ||= window.supabase.createClient(SUPABASE_URL, SUPABASE_CHAVE, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function salaSupabase(codigo, eu) {
  const cli = await abrirCliente(), RITMO = 250;
  const canal = cli.channel('truco-' + codigo, { config: { broadcast: { self: false }, presence: { key: eu } } });
  const outros = new Map(), ouvintes = new Set(), recados = new Set();
  let estado = {}, dentro = new Set([eu]), ligado = false, agendado = 0, ultimo = 0;
  const avisar = () => ouvintes.forEach(f => f());
  const enviar = () => { agendado = 0; ultimo = Date.now(); if (ligado) canal.send({ type: 'broadcast', event: 'e', payload: { id: eu, estado } }); };
  const agendar = ms => { agendado ||= setTimeout(enviar, ms); };
  canal.on('broadcast', { event: 'e' }, ({ payload: m }) => {
    if (typeof m?.id !== 'string' || !m.estado || typeof m.estado !== 'object') return;
    outros.set(m.id, m.estado); avisar();
  });
  canal.on('broadcast', { event: 'r' }, ({ payload: m }) => { if (m && typeof m === 'object') recados.forEach(f => f(m)); });
  canal.on('presence', { event: 'sync' }, () => {
    const agora = new Set(Object.keys(canal.presenceState()));
    const chegou = [...agora].some(id => id !== eu && !dentro.has(id));
    for (const id of outros.keys()) if (dentro.has(id) && !agora.has(id)) outros.delete(id);
    dentro = agora;
    // quem chega não ouviu nada ainda: todos repetem, espalhados no tempo
    if (chegou && Object.keys(estado).length) agendar(Math.random() * 1200);
    avisar();
  });
  await new Promise((ok, erro) => canal.subscribe(s => {
    ligado = s === 'SUBSCRIBED';
    if (ligado) { canal.track({}); if (Object.keys(estado).length) agendar(300); ok(); }
    else erro(new Error('supabase: ' + s));
    avisar();
  }));
  return {
    eu,
    pessoas: () => [{ id: eu, eu: true, estado }, ...[...outros].filter(([id]) => dentro.has(id)).map(([id, e]) => ({ id, eu: false, estado: e }))],
    publicar(x) { estado = juntar(estado, x); agendar(Math.max(20, ultimo + RITMO - Date.now())); },
    recado: m => { if (ligado) canal.send({ type: 'broadcast', event: 'r', payload: m }); },
    aoRecado: f => { recados.add(f); }, aoMudar: f => { ouvintes.add(f); },
    conectado: () => ligado,
    async sair() { clearTimeout(agendado); ouvintes.clear(); recados.clear(); await cli.removeChannel(canal); },
  };
}

// Entre abas do mesmo navegador (?local no endereço): para desenvolver sem servidor.
async function salaLocal(codigo, eu) {
  const canal = new BroadcastChannel('truco:' + codigo);
  const outros = new Map(), ouvintes = new Set(), recados = new Set();
  let estado = {}, agendado = 0;
  const avisar = () => ouvintes.forEach(f => f());
  const enviar = () => { agendado = 0; canal.postMessage({ id: eu, estado }); };
  canal.onmessage = ({ data: m }) => {
    if (m.r) return recados.forEach(f => f(m.r));
    if (m.oi) return enviar();
    if (m.tchau) outros.delete(m.id); else outros.set(m.id, { estado: m.estado, visto: Date.now() });
    avisar();
  };
  const pulso = setInterval(() => { enviar(); for (const [id, o] of outros) if (Date.now() - o.visto > 5000) { outros.delete(id); avisar(); } }, 1000);
  const tchau = () => { try { canal.postMessage({ id: eu, tchau: 1 }); } catch {} };
  addEventListener('pagehide', tchau);
  canal.postMessage({ oi: 1 });
  return {
    eu,
    pessoas: () => [{ id: eu, eu: true, estado }, ...[...outros].map(([id, o]) => ({ id, eu: false, estado: o.estado }))],
    publicar(x) { estado = juntar(estado, x); agendado ||= setTimeout(enviar, 30); },
    recado: m => canal.postMessage({ r: m }),
    aoRecado: f => { recados.add(f); }, aoMudar: f => { ouvintes.add(f); },
    conectado: () => true,
    async sair() { clearInterval(pulso); clearTimeout(agendado); tchau(); canal.close(); ouvintes.clear(); recados.clear(); },
  };
}
