// Celebridades: figura neutra de pé (base PhyloPic, CC0), com roupa e um acessório da profissão.
// Não retratam o rosto nem o corpo de ninguém: só a altura e o nome identificam a pessoa.
const {P,R,O,L,N}=require('./desenhos1.js');
const K='#222222',A='#444444',B='#777777',D='#cccccc';
const [HO,MU]=require('./silhuetas/bases.json').map(s=>`<g fill="${K}">${s}</g>`);
const esp=s=>s+`<g transform="scale(-1 1)">${s}</g>`;
/* roupas */
const camisa=(f=B)=>P('M-7 31 -19 34.500Q-25.500 39 -25.500 60L-15.500 62 -15 56 -17 84H17L15 56 15.500 62 25.500 60Q25.500 39 19 34.500L7 31Q0 38 -7 31Z',f),
 calcao=(f=A,y=118)=>P(`M-18.500 82H18.500L20.500 ${y}H3L0 100 -3 ${y}H-20.500Z`,f),
 meias=(f=B)=>esp(P('M4 142H16L13 170H5.500Z',f)),tenis=(f=D)=>esp(P('M5 171H13L17 177Q17 180.200 14 180H6Q4.500 180 5 171Z',f)),
 regata=(f=B)=>P('M-11 32Q-13 46 -17 56L-15 70-19 92H19L15 70 17 56Q13 46 11 32H7Q0 46 -7 32Z',f),
 terno=()=>P('M-19 98H19L17 176H4L0 108-4 176H-17Z',K)+P('M-8 29-20 34Q-27 39-27 66L-31 94H-22L-16.500 62-20 106H20L16.500 62 22 94H31L27 66Q27 39 20 34L8 29 0 58Z',A)+P('M-6 29 0 58 6 29 0 34Z',D)+P('M-1.600 34H1.600L2.200 52 0 57-2.200 52Z',K)+O(0,72,.9,D)+O(0,82,.9,D)+esp(P('M4 172H15L18 178Q18 180 14 180H4Z',A)),
 calca=(f=A)=>P('M-18.500 84H18.500Q21 96 19 112L17 172H4L0 104-4 172H-17L-19 112Q-21 96-18.500 84Z',f),
 jaqueta=(f=B)=>P('M-8 30-20 34Q-27 39-27 66L-31 92H-22L-16.500 62-19 90H-3V44ZM8 30 20 34Q27 39 27 66L31 92H22L16.500 62 19 90H3V44Z',f),
 longo=(f=B)=>P('M-10 36Q-13 50-12 64L-19 92-27 177H27L19 92 12 64Q13 50 10 36Q0 46-10 36Z',f)+L('M-8 100-14 172M0 96V174M8 100 14 172',A,1),
 saia=(f=B)=>P('M-10 34Q-13 50-12 64L-22 114H22L12 64Q13 50 10 34Q0 44-10 34Z',f),
 collant=(f=B)=>P('M-10 33Q-13 50-12 64L-18.500 90 0 97 18.500 90 12 64Q13 50 10 33Q0 44-10 33Z',f)+L('M-11 42 0 62 11 42',D,1.6),
 macacao=(f=A)=>P('M-7 30-19 34Q-27 38-27 66L-30 94H-21L-16 62-20 96-17 172H-4L0 104 4 172H17L20 96 16 62 21 94H30L27 66Q27 38 19 34L7 30Q0 34-7 30Z',f)+R(-16,74,32,4,D)+L('M0 34V74',D,1)+R(-13,46,9,5,B)+R(4,46,9,5,B),
 cabelo=(f=A)=>P('M-9.300 11Q-10.500-.2 0 0T9.300 11Q8 5.500 3 5T-9.300 11Z',f),faixa=()=>R(-9.300,6,18.600,3,D),
 numero=(n,c=D)=>`<path d="${{10:'M-6 46V60M1.500 46H6V60H1.500Z',7:'M-4 46H4L-1 60',9:'M4 60V46H-4V53H4',11:'M-3 46V60M3 46V60',23:'M-7 47H-1.500V53H-7V60H-1.500M1.500 47H7V60H1.500M2 53H7',34:'M-7 47H-1.500V60H-7M-6 53H-1.500M1.500 47V54H7M7 47V60',14:'M-5 46V60M1 46V54H7M7 46V60'}[n]}" fill="none" stroke="${c}" stroke-width="1.900"/>`;
/* acessórios */
const futebol=()=>O(36,168.500,11.500,K)+P('M36 162 41.500 166 39.500 172.500H32.500L30.500 166Z',D)+L('M36 162V157.500M41.500 166 46.500 164M39.500 172.500 42.500 177M32.500 172.500 29.500 177M30.500 166 25.500 164',D,1.2),
 basquete=()=>O(34,102,12.500,B)+L('M34 89.500V114.500M21.500 102H46.500M25.500 93Q32 102 25.500 111M42.500 93Q36 102 42.500 111',K,1.1),
 raquete=()=>L('M28.500 100 33 124',A,3)+`<ellipse cx="37" cy="141" rx="10.500" ry="14" transform="rotate(-12 37 141)" fill="none" stroke="${K}" stroke-width="2.500"/>`+L('M31 131 39 154M37 129 44 151M28 138 47 134M30 147 48 143',B,.8),
 medalha=()=>L('M-7 32 0 58 7 32',D,2.200)+O(0,61,4.500,D),
 luvas=()=>esp(O(27,100,8,B)+R(21.500,88,9,5,D)),
 capacete=()=>P('M20 92Q20 78 34 78T48 92V100Q48 104 44 104H26Q20 104 20 98Z',B)+P('M32 86H48V94H32Q29 90 32 86Z',D),
 claquete=()=>`<g transform="rotate(8 36 112)">${R(24,106,25,18,K,1)+R(24,100,25,5,D)+P('M28 100 32 105H36L32 100ZM37 100 41 105H45L41 100Z',K)+L('M27 112H46M27 117H46',B,1)}</g>`,
 microfone=()=>L('M37 62V174',K,2)+R(28,174,18,4,A,2)+`<g transform="rotate(-20 37 60)">${R(35.500,54,3,12,A,1)}</g>`+O(35,51,4,B),
 cartola=()=>'',livro=()=>`<g transform="rotate(10 30 104)">${R(22,96,16,21,B,1)+R(24,99,12,2,D)}</g>`,
 chapeuN=()=>P('M-17 6Q0-1 17 6Q14 1 8 .300Q0-.3-8 .300Q-14 1-17 6Z',B),oculosA=()=>P('M-8.500 11H-1.500V14.500Q-5-1 0 14Z',D),
 prancha=()=>P('M40 8Q52 50 49 120Q47 165 40 180Q33 165 31 120Q28 50 40 8Z',B)+L('M40 14V176',D,1.200),
 faixaPres=()=>P('M-19 36-13 33 17 88 14 96Z',D),toucas=()=>P('M-9.500 9Q-10-.2 0 0T9.500 9Q0 6-9.500 9Z',D)+R(-8,11,16,3.200,B,1.500);
const F={
 fut:n=>HO+camisa()+calcao()+meias()+tenis(A)+(n?numero(n):'')+futebol(),
 futF:n=>MU+camisa()+calcao()+meias()+tenis(A)+(n?numero(n):'')+futebol(),
 bas:n=>HO+regata()+calcao(A,130)+tenis()+(n?numero(n):'')+basquete(),
 basF:n=>MU+regata()+calcao(A,122)+tenis()+(n?numero(n):'')+basquete(),
 corr:()=>HO+regata()+calcao(A,108)+tenis()+medalha(),
 nado:()=>HO+calcao(B,112)+toucas()+medalha(),
 ten:()=>HO+cabelo()+faixa()+camisa()+calcao()+tenis()+raquete(),
 tenF:()=>MU+saia()+tenis()+raquete(),
 gin:()=>MU+collant()+medalha(),
 pil:()=>HO+macacao()+capacete(),
 lut:()=>HO+calcao(B,114)+R(-18.500,82,37,4,D)+luvas(),
 surf:()=>HO+cabelo()+calcao(B,122)+prancha(),
 cine:()=>HO+cabelo()+jaqueta()+calca()+tenis(A)+claquete(),
 cineC:()=>HO+jaqueta()+calca()+tenis(A)+claquete(),
 cantF:()=>MU+longo()+microfone(),
 cant:()=>HO+cabelo()+jaqueta()+calca()+tenis(A)+microfone(),
 moda:()=>MU+longo(),
 pol:()=>HO+cabelo()+terno(),
 hist:()=>HO+cabelo()+terno()+livro(),
 nap:()=>HO+cabelo()+calca(D)+esp(P('M4 134H17.500L15 172 18 178Q18 180 14 180H4Z',K))+P('M-8 29-20 34Q-27 39-27 66L-31 94H-22L-16.500 62-18 80-23 128H-10L-4 84H4L10 128H23L18 80 16.500 62 22 94H31L27 66Q27 39 20 34L8 29 0 40Z',A)+P('M-7 36H7L5 84H-5Z',D)+esp(O(9,52,1,D)+O(9,62,1,D)+O(8.500,72,1,D)+P('M14 34 24 38 26 42 15 38Z',D)),
 vol:n=>HO+camisa()+calcao(A,110)+tenis()+(n?numero(n):'')+O(34,102,11,D)+L('M24 98Q34 104 44 97M27 110Q34 100 32 91M41 110Q38 100 40 93',B,1)
};
module.exports={F};
if(require.main===module){const {chromium}=require('/opt/node-tools/node_modules/playwright');(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage({viewport:{width:1500,height:700}});
 await p.setContent('<body style="margin:6px;background:#d9dadd"><div style="display:grid;grid-template-columns:repeat(10,1fr);gap:6px">'+Object.keys(F).map(k=>`<div style="text-align:center"><svg style="width:100%;height:310px" viewBox="-40 -2 95 184">${F[k](10)}</svg>${k}</div>`).join('')+'</div>');await p.screenshot({path:'../m.png'});await b.close()})()}
