// Busca os elencos reais no banco com a senha do grupo. O banco está em banco.sql; a lista e a senha não ficam neste repositório.
import { SUPABASE_URL, SUPABASE_CHAVE } from '../geogover/config.js';

// Devolve { texto } ou { erro }: senha, espera, desligada ou fora.
export async function abrirElencos(senha) {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/fut_elencos_abrir`, {
      method: 'POST', signal: AbortSignal.timeout(20000),
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_CHAVE }, body: JSON.stringify({ p_senha: senha }),
    });
    if (r.status === 404) return { erro: 'desligada' };
    if (!r.ok) throw new Error(r.status);
    const { dados, erro } = await r.json();
    if (!dados) return { erro: erro || 'fora' };
    const bytes = Uint8Array.from(atob(dados), c => c.charCodeAt(0));
    return { texto: await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text() };
  } catch (e) { console.warn('elencos', e); return { erro: 'fora' }; }
}
