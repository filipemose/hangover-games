// Leva o navegador até a foto original no Mapillary, sem expor o token.
// Precisa da variável de ambiente MAPILLARY_TOKEN no projeto da Vercel.
const fotos = new Set(require('../geogover/fotos.json').map(f => f.f));

module.exports = async (req, res) => {
  const id = String(req.query.id || ''), token = process.env.MAPILLARY_TOKEN;
  if (!fotos.has(id)) return res.status(404).send('foto desconhecida');
  if (!token) return res.status(500).send('falta a variável MAPILLARY_TOKEN');
  try {
    const r = await fetch(`https://graph.mapillary.com/${id}?fields=thumb_original_url`, { headers: { Authorization: 'OAuth ' + token } });
    const url = r.ok && (await r.json()).thumb_original_url;
    if (!url) return res.status(502).send('foto indisponível');
    res.setHeader('Cache-Control', 'public, max-age=600, s-maxage=3600'); // o endereço do Mapillary vence depois de um tempo
    res.redirect(302, url);
  } catch { res.status(502).send('foto indisponível'); }
};
