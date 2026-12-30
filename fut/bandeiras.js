// Bandeiras de flag-icons 7.10 (licença MIT, Panayiotis Lipiridis), em uma imagem só: bandeiras.webp, 16 por linha, nesta ordem.
const CODIGOS = 'ad ae al am ao ar at au ba bb be bf bg bi bj bo br by ca cd cf cg ch ci cl cm cn co cr cv cw cy cz de dk do dz ec ee eg es fi fo fr ga gb-eng gb-nir gb-sct gb-wls ge gh gm gn gq gr gw hn hr ht hu id ie il iq ir is it jm jo jp ke km kr kz lb lc lt lu lv ly ma md me mg mk ml mr mt mw mx mz na ne ng nl no nz pa pe ph pl pr pt py qa ro rs ru rw sa se si sk sl sn sr sy tg th tn tr tt tz ua ug us uy uz ve xk za zm zw'.split(' ');
const NOMES = { 'gb-eng': 'Inglaterra', 'gb-sct': 'Escócia', 'gb-wls': 'País de Gales', 'gb-nir': 'Irlanda do Norte', xk: 'Kosovo', nl: 'Holanda' };
let lingua; try { lingua = new Intl.DisplayNames('pt-BR', { type: 'region' }); } catch { /* navegador antigo: fica a sigla */ }
export const pais = c => NOMES[c] || lingua?.of(c.toUpperCase()) || c.toUpperCase();
// Sem nacionalidade na fonte, sem bandeira.
export function bandeira(c) {
  const i = CODIGOS.indexOf(c); if (i < 0) return '';
  return `<i class="band" role="img" aria-label="${pais(c)}" title="${pais(c)}" style="--x:${i % 16};--y:${Math.floor(i / 16)}"></i>`;
}
