// A conversa com o juiz (api/fut.mjs). Quem decide é ele; aqui só se pede, se escuta e se lembra do lugar da pessoa em cada sala.
import { SUPABASE_URL, SUPABASE_CHAVE } from '../geogover/config.js';

// O código da sala como ele fica guardado: maiúscula, acento, espaço e traço não fazem diferença. De 4 a 10 letras ou números.
export const limparCodigo = t => String(t ?? '').normalize('NFD').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const codigoVale = c => /^[A-Z0-9]{4,10}$/.test(c);

const LUGARES = 'fut-hangover-salas';
export const lugares = () => { try { return JSON.parse(localStorage.getItem(LUGARES)) || []; } catch { return []; } };
const gravar = l => { try { localStorage.setItem(LUGARES, JSON.stringify(l.slice(0, 8))); } catch { /* sem armazenamento, o lugar vale até fechar a página */ } };
export const lembrar = x => gravar([x, ...lugares().filter(y => y.codigo !== x.codigo)]);
export const esquecer = codigo => gravar(lugares().filter(y => y.codigo !== codigo));

export async function chamar(q) {
  try {
    const r = await fetch('/api/fut/', { method: 'POST', signal: AbortSignal.timeout(20000), headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(q) });
    return await r.json();
  } catch (e) { console.warn('sala', e); return { recusa: 'fora' }; }
}

// O juiz cutuca o canal da sala quando algo muda. Sem o canal, a tela pergunta de tempos em tempos.
let cliente;
export async function escutar(codigo, aviso) {
  const canal = { vivo: false, sair() {} };
  try {
    if (!window.supabase) await new Promise((ok, erro) => { const s = document.createElement('script'); s.src = new URL('../desenhista/supabase.js', import.meta.url).href; s.onload = ok; s.onerror = erro; document.head.append(s); });
    cliente ||= window.supabase.createClient(SUPABASE_URL, SUPABASE_CHAVE, { auth: { persistSession: false, autoRefreshToken: false } });
    const c = cliente.channel(`fut-${codigo}`);
    c.on('broadcast', { event: 'm' }, ({ payload }) => aviso(+payload?.v || 0)).subscribe(s => { canal.vivo = s === 'SUBSCRIBED'; });
    canal.sair = () => cliente.removeChannel(c);
  } catch (e) { console.warn('canal', e); }
  return canal;
}

// Remonta a rodada até um minuto a partir dos lances que o juiz mandou. O resultado tem o mesmo formato do jogo sozinho.
// ordens: o que a pessoa acabou de mandar e o juiz ainda não confirmou.
export function quadro(jogo, minuto, meuTime, ordens = [], clubes = []) {
  return jogo.jogos.map(g => {
    const lances = g.lances.filter(l => l.minuto <= minuto), p = { minuto, lances, lados: [0, 1].map(i => ({ gols: lances.filter(l => l.tipo === 'gol' && l.lado === i).length })) };
    if (g.meu) {
      const i = g.a === meuTime.id ? 0 : 1; for (const o of ordens) if (o.tipo === 'troca' && !lances.some(l => l.tipo === 'troca' && l.id === o.id)) lances.push({ ...o, lado: i });
      const { elenco, tatica } = meuTime, achar = id => elenco.find(j => j.id === id), fora = new Set();
      const eu = { campo: tatica.titulares.map(achar).filter(j => j && !j.suspenso).map(j => ({ j, ferido: j.lesao > 0 })), trocas: 0, paradas: 0, postura: ordens.findLast(o => o.tipo === 'postura')?.v || g.posturas[i], gols: p.lados[i].gols };
      let ultima = -1;
      for (const l of lances) if (l.lado === i) {
        const c = eu.campo.find(c => c.j.id === l.id);
        if (l.tipo === 'amarelo' && c) c.amarelo = true;
        if (l.tipo === 'lesao' && c) c.ferido = true;
        if (l.tipo === 'vermelho') { eu.campo = eu.campo.filter(x => x !== c); fora.add(l.id); }
        if (l.tipo === 'troca' && eu.campo.some(x => x.j.id === l.sai)) { eu.campo = eu.campo.filter(x => x.j.id !== l.sai); fora.add(l.sai); eu.campo.push({ j: achar(l.id) }); eu.trocas++; if (l.minuto !== 45 && l.minuto !== ultima) { eu.paradas++; ultima = l.minuto; } }
      }
      eu.ultimaParada = ultima;
      eu.banco = elenco.filter(j => !j.suspenso && !fora.has(j.id) && !eu.campo.some(c => c.j === j));
      p.lados[i] = eu;
      const r = g.rival && clubes.find(c => c.id === (i ? g.a : g.b)), quem = id => r.elenco.find(j => j.id === id);
      if (r) {
        let campo = g.rival.ids.map(quem).filter(Boolean).map(j => ({ j, ferido: j.lesao > 0 }));
        for (const l of lances) if (l.lado !== i) {
          const c = campo.find(c => c.j.id === l.id);
          if (l.tipo === 'amarelo' && c) c.amarelo = true;
          if (l.tipo === 'lesao' && c) c.ferido = true;
          if (l.tipo === 'vermelho') campo = campo.filter(x => x !== c);
          if (l.tipo === 'troca') { campo = campo.filter(x => x.j.id !== l.sai); if (quem(l.id)) campo.push({ j: quem(l.id) }); }
        }
        Object.assign(p.lados[1 - i], { campo, capitao: g.rival.capitao });
      }
    }
    return { ...g, p };
  });
}
