// Leva o navegador até a foto original no Mapillary, sem expor o token.
// Precisa da variável de ambiente MAPILLARY_TOKEN no projeto da Vercel. Nas prévias, que não têm o token,
// quem responde é o site publicado.
// ?pelo=1 entrega o próprio arquivo, para quem tem o endereço das imagens bloqueado no navegador.
const { Readable } = require('stream');
const { pipeline } = require('stream/promises');
const fotos = new Map([...require('../geogover/fotos.json'), ...require('../geogover/famosos.json')].map(f => [f.f, f]));

async function endereco(id, token) {
  for (let n = 0; n < 2; n++) try {
    const r = await fetch(`https://graph.mapillary.com/${id}?fields=thumb_original_url`, { headers: { Authorization: 'OAuth ' + token }, signal: AbortSignal.timeout(4000) });
    const url = r.ok && (await r.json()).thumb_original_url;
    if (url) return url;
  } catch {}
}

// O Wikimedia às vezes recusa um pedido (429) e aceita o seguinte: insiste um pouco e, por fim, pega a versão menor.
async function buscarComum(url) {
  const menor = url.replace('/3840px-', '/1920px-');
  for (const [u, espera] of [[url, 0], [url, 400], [url, 1200], [menor, 0], [menor, 1200]]) {
    if (espera) await new Promise(r => setTimeout(r, espera));
    const r = await fetch(u, { headers: { 'User-Agent': 'geogover-game/1.0 (browser geography game)' }, signal: AbortSignal.timeout(15000) }).catch(() => null);
    if (r?.ok) return r;
    await r?.body?.cancel();
  }
}

module.exports = async (req, res) => {
  const id = String(req.query.id || ''), pelo = req.query.pelo === '1', token = process.env.MAPILLARY_TOKEN, site = process.env.VERCEL_PROJECT_PRODUCTION_URL || 'hangover-games.vercel.app';
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (!fotos.has(id)) return res.status(404).send('foto desconhecida');
  const comum = fotos.get(id).i; // foto do Wikimedia Commons: já tem endereço e dispensa o token
  if (!token && !comum) {
    if (process.env.VERCEL_ENV !== 'production') return res.redirect(302, `https://${site}/api/foto/?id=${id}${pelo ? '&pelo=1' : ''}`);
    return res.status(500).send('falta a variável MAPILLARY_TOKEN');
  }
  const url = comum || await endereco(id, token);
  if (!url) return res.status(502).send('foto indisponível');
  if (!pelo) {
    res.setHeader('Cache-Control', 'public, max-age=600, s-maxage=3600'); // o endereço do Mapillary vence depois de um tempo
    return res.redirect(302, url);
  }
  try {
    const r = await (comum ? buscarComum(comum) : fetch(url));
    if (!r?.ok) throw 0;
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800');
    if (r.headers.get('content-length')) res.setHeader('Content-Length', r.headers.get('content-length'));
    await pipeline(Readable.fromWeb(r.body), res);
  } catch { if (!res.headersSent) { res.removeHeader('Cache-Control'); res.status(502).send('foto indisponível'); } else res.destroy(); }
};
