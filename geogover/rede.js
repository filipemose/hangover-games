// Rede: a única parte que sabe COMO os jogadores se falam.
//
// O resto do jogo usa só este contrato:
//   const rede = await conectar();            // { tipo, entrar }
//   const sala = await rede.entrar(nome);     // entra numa sala pelo nome
//   sala.eu                                   // id desta aba, igual para todos
//   sala.publicar({campo: valor})             // atualiza o MEU estado (até 4 KB somados)
//   sala.pessoas()                            // [{id, eu, estado}] de quem está na sala
//   sala.aoMudar(fn)                          // avisa quando algo muda
//   sala.conectado()  sala.sair()
//
// rede.lento: cada mensagem custa cota, então o anfitrião repete o estado com menos frequência.
//
// Cada pessoa publica o próprio estado e enxerga o de todas. Estados intermediários
// podem se perder; só o último vale. Há três transportes: Claude (artefato),
// Supabase (site, quando config.js está preenchido) e abas do mesmo navegador (teste).

const espera = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms, null))]);

export async function conectar() {
  if (window.claude?.use) {
    const room = await espera(window.claude.use('room'), 20000).catch(() => null);
    return room ? redeClaude(room) : null;
  }
  const { SUPABASE_URL: url, SUPABASE_CHAVE: chave } = await import('./config.js');
  if (url && chave) return redeSupabase(url, chave);
  return 'BroadcastChannel' in window ? redeLocal() : null;
}

function redeClaude(room) {
  return {
    tipo: 'claude',
    async entrar(nome) {
      const r = await room.join(nome);
      let fim = null, caiu = false;
      const ouvintes = new Set();
      const pessoas = () => r.peers().filter(p => p.kind === 'viewer')
        .map(p => ({ id: p.peer, eu: p.sameTab, estado: p.presence }));
      const cair = () => { caiu = true; ouvintes.forEach(f => f()); };
      const eu = await new Promise((ok, erro) => {
        const t = setTimeout(() => erro(new Error('sem resposta da sala')), 12000);
        fim = r.onPeers(() => {
          const m = r.peers().find(p => p.sameTab);
          if (m) { clearTimeout(t); ok(m.peer); }
          ouvintes.forEach(f => f());
        }, e => { clearTimeout(t); cair(); erro(new Error(e.code)); });
      });
      return {
        eu, pessoas,
        publicar: x => { if (!caiu) r.presence(x).catch(e => console.warn('rede', e.code || e)); },
        aoMudar: f => { ouvintes.add(f); },
        conectado: () => !caiu && r.connected(),
        sair: () => { ouvintes.clear(); fim?.(); return r.leave().catch(() => {}); },
      };
    },
  };
}

// Supabase Realtime. A presença do Supabase só diz quem está na sala (ela aceita poucas
// atualizações por minuto); o estado de cada um vai por broadcast. Não usa banco de dados.
async function redeSupabase(url, chave) {
  await new Promise((ok, erro) => {
    const s = document.createElement('script');
    s.src = new URL('./supabase.js', import.meta.url).href; s.onload = ok; s.onerror = () => erro(new Error('supabase.js não carregou'));
    document.head.append(s);
  });
  const cliente = window.supabase.createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });
  const eu = Math.random().toString(36).slice(2, 12), RITMO = 200;
  return {
    tipo: 'supabase', lento: true,
    async entrar(nome) {
      const canal = cliente.channel(nome, { config: { broadcast: { self: false }, presence: { key: eu } } });
      const outros = new Map(), ouvintes = new Set();
      let estado = {}, dentro = new Set([eu]), ligado = false, agendado = 0, ultimo = 0;
      const avisar = () => ouvintes.forEach(f => f());
      const enviar = () => { agendado = 0; ultimo = Date.now(); if (ligado) canal.send({ type: 'broadcast', event: 'e', payload: { id: eu, estado } }); };
      const agendar = ms => { agendado ||= setTimeout(enviar, ms); };
      canal.on('broadcast', { event: 'e' }, ({ payload: m }) => {
        if (typeof m?.id !== 'string' || !m.estado || typeof m.estado !== 'object') return;
        outros.set(m.id, m.estado); avisar();
      });
      canal.on('presence', { event: 'sync' }, () => {
        const agora = new Set(Object.keys(canal.presenceState()));
        const chegou = [...agora].some(id => id !== eu && !dentro.has(id));
        for (const id of outros.keys()) if (dentro.has(id) && !agora.has(id)) outros.delete(id);
        dentro = agora;
        // quem chega não ouviu nada ainda: todos repetem, espalhados no tempo
        if (chegou && Object.keys(estado).length) agendar(Math.random() * 1500);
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
        publicar(x) {
          estado = { ...estado, ...x };
          for (const k in estado) if (estado[k] === null) delete estado[k];
          agendar(Math.max(20, ultimo + RITMO - Date.now()));
        },
        aoMudar: f => { ouvintes.add(f); },
        conectado: () => ligado,
        sair: async () => { clearTimeout(agendado); ouvintes.clear(); await cliente.removeChannel(canal); },
      };
    },
  };
}

// Treino: uma pessoa só, sem rede nenhuma.
export function redeSolo() {
  return {
    tipo: 'solo',
    async entrar() {
      let estado = {};
      return {
        eu: 'solo', pessoas: () => [{ id: 'solo', eu: true, estado }],
        publicar: x => { estado = { ...estado, ...x }; }, aoMudar() {}, conectado: () => true, async sair() {},
      };
    },
  };
}

// Entre abas do mesmo navegador: serve para desenvolver sem servidor nenhum.
function redeLocal() {
  return {
    tipo: 'local',
    async entrar(nome) {
      const canal = new BroadcastChannel('geogover:' + nome);
      const eu = Math.random().toString(36).slice(2, 12);
      const outros = new Map(), ouvintes = new Set();
      let estado = {}, agendado = 0;
      const avisar = () => ouvintes.forEach(f => f());
      const enviar = () => { agendado = 0; canal.postMessage({ id: eu, estado }); };
      canal.onmessage = ({ data: m }) => {
        if (m.oi) return enviar();
        if (m.tchau) outros.delete(m.id); else outros.set(m.id, { estado: m.estado, visto: Date.now() });
        avisar();
      };
      const pulso = setInterval(() => {
        enviar();
        for (const [id, o] of outros) if (Date.now() - o.visto > 5000) { outros.delete(id); avisar(); }
      }, 1000);
      const sair = async () => { clearInterval(pulso); canal.postMessage({ id: eu, tchau: 1 }); canal.close(); ouvintes.clear(); };
      addEventListener('pagehide', () => { try { canal.postMessage({ id: eu, tchau: 1 }); } catch {} });
      canal.postMessage({ oi: 1 });
      return {
        eu, sair,
        pessoas: () => [{ id: eu, eu: true, estado }, ...[...outros].map(([id, o]) => ({ id, eu: false, estado: o.estado }))],
        publicar(x) {
          estado = { ...estado, ...x };
          for (const k in estado) if (estado[k] === null) delete estado[k];
          if (!agendado) agendado = setTimeout(enviar, 30);
        },
        aoMudar: f => { ouvintes.add(f); },
        conectado: () => true,
      };
    },
  };
}
