// Busca os elencos reais no banco com a senha do grupo. O banco está em banco.sql; a lista e a senha não ficam neste repositório.
import { SUPABASE_URL, SUPABASE_CHAVE } from '../geogover/config.js';

export const abrirElencos = senha => abrir('fut_elencos_abrir', senha);
export const abrirEscudos = senha => abrir('fut_escudos_abrir', senha);
export const descomprimir = async b64 => new Response(new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
// Devolve { texto } ou { erro }: senha, espera, desligada ou fora.
async function abrir(funcao, senha) {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${funcao}`, {
      method: 'POST', signal: AbortSignal.timeout(20000),
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_CHAVE }, body: JSON.stringify({ p_senha: senha }),
    });
    if (r.status === 404) return { erro: 'desligada' };
    if (!r.ok) throw new Error(r.status);
    const { dados, erro } = await r.json();
    if (!dados) return { erro: erro || 'fora' };
    return { texto: await descomprimir(dados) };
  } catch (e) { console.warn('elencos', e); return { erro: 'fora' }; }
}
