// Desenhos dos poderes, usados no painel e na pista.
const T = '#17132b', g = (vidro, rotulo, extra = '') => `<g transform="rotate(38 24 24)"><path d="M20 3h8v11c0 3 5 5 5 10v18q0 3-3 3H18q-3 0-3-3V24c0-5 5-7 5-10z" fill="${vidro}" stroke="${T}" stroke-width="2.6" stroke-linejoin="round"/><path d="M19.4 2.5h9.2v5h-9.2z" fill="#ffd23f" stroke="${T}" stroke-width="2"/><path d="M15 26h18v11H15z" fill="${rotulo}"/><path d="M19 17q-2 3-2 6" stroke="#fff" stroke-width="2" fill="none" opacity=".7" stroke-linecap="round"/></g>${extra}`;
export const DESENHOS = {
  garrafada: g('#2f9e52', '#fff6e6'),
  teleguiada: g('#e0452c', '#fff6e6', `<circle cx="35" cy="35" r="8" fill="#fff" stroke="${T}" stroke-width="2.4"/><path d="M35 29v12M29 35h12" stroke="#e0452c" stroke-width="2.4"/>`),
  saideira: g('#3d6cf0', '#ffd23f', `<path d="M27 40l2-11 5 4 3-6 3 6 5-4 1 11z" fill="#ffd23f" stroke="${T}" stroke-width="2.2" stroke-linejoin="round"/>`),
  poca: `<path d="M7 27c-5 7 1 13 9 12 4 5 14 5 17 0 8 2 13-5 8-11 4-7-3-13-9-11-4-6-13-6-16 0-7-2-12 4-9 10z" fill="#f5a81c" stroke="${T}" stroke-width="2.6"/><g fill="#fff6e6"><circle cx="17" cy="27" r="4.5"/><circle cx="25" cy="24" r="6"/><circle cx="32" cy="29" r="4"/><circle cx="23" cy="33" r="3.4"/></g>`,
  tontura: `<path d="M24 24c0-3 5-3 5 1s-7 6-10 1 1-13 9-11 10 14 2 19-20 1-20-10S20 5 32 8" fill="none" stroke="${T}" stroke-width="8" stroke-linecap="round"/><path d="M24 24c0-3 5-3 5 1s-7 6-10 1 1-13 9-11 10 14 2 19-20 1-20-10S20 5 32 8" fill="none" stroke="#ff6fb5" stroke-width="4" stroke-linecap="round"/>`,
  borra: `<g stroke="${T}" stroke-width="2.6"><path d="M4 24q20-22 40 0-20 22-40 0z" fill="#fff6e6"/><circle cx="19" cy="24" r="7.5" fill="#35c2d6"/><circle cx="29" cy="24" r="7.5" fill="#35c2d6" fill-opacity=".65"/></g><circle cx="19" cy="24" r="3" fill="${T}"/><circle cx="29" cy="24" r="3" fill="${T}"/>`,
  energetico: `<rect x="14" y="5" width="20" height="38" rx="5" fill="#35c2d6" stroke="${T}" stroke-width="2.6"/><path d="M17 9h14" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M27 13l-9 13h6l-3 11 9-14h-6z" fill="#ffd23f" stroke="${T}" stroke-width="2" stroke-linejoin="round"/>`,
  cafe: `<path d="M35 22h4a5 5 0 0 1 0 11h-5" fill="none" stroke="${T}" stroke-width="7"/><path d="M35 22h4a5 5 0 0 1 0 11h-5" fill="none" stroke="#fff6e6" stroke-width="2.6"/><path d="M9 18h27v14q0 10-10 10h-7q-10 0-10-10z" fill="#fff6e6" stroke="${T}" stroke-width="2.6"/><path d="M12 21h21v4H12z" fill="#7a4526"/><path d="M17 13q-3-4 0-8M26 13q-3-4 0-8" fill="none" stroke="#fff6e6" stroke-width="3" stroke-linecap="round"/>`,
  taxi: `<path d="M5 24l5-2 5-10h18l5 10 5 2v12H5z" fill="#ffd23f" stroke="${T}" stroke-width="2.6" stroke-linejoin="round"/><path d="M17 15h6v7h-9zM26 15h5l3 7h-8z" fill="#35c2d6"/><path d="M5 27h38" stroke="${T}" stroke-width="3" stroke-dasharray="4 4"/><path d="M18 6h12v6H18z" fill="#fff6e6" stroke="${T}" stroke-width="2"/><g fill="${T}"><circle cx="14" cy="37" r="5"/><circle cx="34" cy="37" r="5"/></g>`,
};
export const svg = k => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="96" height="96">${DESENHOS[k]}</svg>`;
const imagens = {};
export const imagem = k => imagens[k] ||= Object.assign(new Image(), { src: 'data:image/svg+xml,' + encodeURIComponent(svg(k)) });
Object.keys(DESENHOS).forEach(imagem);
