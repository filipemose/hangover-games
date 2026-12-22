// Junta catálogo e desenhos em ../objetos.js. Uso: node montar.cjs <pasta dos pacotes @iconify-json>
const fs=require('fs'),path=require('path');const dir=process.argv[2];
const {chromium}=require('/opt/node-tools/node_modules/playwright');
const own={...require('./desenhos1.js').A,...require('./desenhos2.js'),...require('./desenhos3.js'),...require('./desenhos4.js'),...require('./desenhos5.js'),...require('./desenhos7.js'),...require('./desenhos8.js'),...require('./desenhos9.js')},{F}=require('./desenhos6.js'),{T}=require('./lista.js');
const load=p=>JSON.parse(fs.readFileSync(path.join(dir,fs.readdirSync(dir).find(a=>a.includes('json-'+p)),'package/icons.json')));
const S={f:load('fluent'),n:load('noto')};
(async()=>{const out=[];
for(const c in T)for(const l of T[c].trim().split('\n')){const [id,n,g,m,e,t,src='',obs='',ex='']=l.split('|');let art;
  if(src.startsWith('s:'))art=`<g fill="#000000">${fs.readFileSync(path.join(__dirname,'silhuetas',src.slice(2)+'.svg'),'utf8')}</g>`;
  else if(src.startsWith('p:')){const [,f,k]=src.split(':');art=F[f](k)}
  else if(src){const [s,k]=src.split(':'),i=S[s].icons[k];if(!i)throw Error(src);art=i.body}else{if(!own[id])throw Error(id);art=own[id]()}
  const x=Object.fromEntries(ex.split(',').filter(Boolean).map(a=>a.split('=').map((v,i)=>i?+v:v)));
  art=art.replace(/id="/g,`id="${id}_`).replace(/url\(#/g,`url(#${id}_`).replace(/href="#/g,`href="#${id}_`);
  if(x.r)art=`<g transform="rotate(${x.r})">${art}</g>`;
  if(src.startsWith('s:'))art=art.replace(/d="([^"]*)"/g,(_,d)=>'d="'+d.replace(/-?\d+\.\d+/g,n=>+(+n).toFixed(1)).replace(/\s+/g,' ').replace(/ ?([a-zA-Z]) ?/g,'$1').replace(/ -/g,'-')+'"');
  if(x.sx||x.sy)art=`<g transform="scale(${x.sx||1} ${x.sy||1})">${art}</g>`;
  out.push({L:x.L,id,n,g,m:+m,e,t,obs,c,art,box:x.b||+m/(x.f||1)})}
if(new Set(out.map(o=>o.id)).size!==out.length)throw Error('id repetido');
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}),p=await b.newPage();await p.setContent('<svg id=s></svg>');
// contorno visível de cada desenho, medido em pixels
const bx=await p.evaluate(async L=>{const r=[];for(const a of L){const s=document.getElementById('s');s.innerHTML='<g>'+a+'</g>';const q=s.firstChild.getBBox(),M=Math.max(q.width,q.height),d=M*.15,V=[q.x-d,q.y-d,q.width+2*d,q.height+2*d],k=900/Math.max(V[2],V[3]);
  const im=new Image();im.src='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${V.join(' ')}" width="${V[2]*k}" height="${V[3]*k}">${a}</svg>`);await im.decode();
  const c=new OffscreenCanvas(Math.ceil(V[2]*k),Math.ceil(V[3]*k)),g=c.getContext('2d');g.drawImage(im,0,0);const D=g.getImageData(0,0,c.width,c.height).data;let x0=1e9,y0=1e9,x1=-1,y1=-1;
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(D[(y*c.width+x)*4+3]>90){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  // cor que ocupa mais área: vira a tinta da silhueta
  const Q={};for(let i=0;i<D.length;i+=4)if(D[i+3]>250){const z=D[i]>>3<<10|D[i+1]>>3<<5|D[i+2]>>3;Q[z]=(Q[z]||0)+1}
  const z=+Object.keys(Q).reduce((a,b)=>Q[a]>Q[b]?a:b);const lum=(.3*(z>>10)+.59*(z>>5&31)+.11*(z&31))/31;
  r.push([V[0]+x0/k,V[1]+y0/k,(x1-x0+1)/k,(y1-y0+1)/k,lum])}return r},out.map(o=>o.art));
await b.close();const f=n=>+n.toPrecision(5);
// silhueta: as cores viram 4 tons (@0 = tinta, @1 a @3 = detalhes cada vez mais claros), pintados na página
const tons=(art,main)=>art.replace(/#([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3})(?=["\s;)])/gi,(_,h)=>{if(h.length===3)h=[...h].map(c=>c+c).join('');
  const n=parseInt(h.slice(0,6),16),d=Math.abs((.3*(n>>16)+.59*(n>>8&255)+.11*(n&255))/255-main);return '@'+(d<.07?0:d<.2?1:d<.42?2:3)+h.slice(6)});
const J=out.map((o,i)=>{const l0=bx[i].pop(),lum=o.L??l0;o.art=tons(o.art,lum);const B=bx[i].map(f),u=o.box/(o.e==='a'?B[3]:B[2]);const {box,L,...q}=o;return {...q,b:B,u:f(u),w:f(B[2]*u),h:f(B[3]*u)}});
const cj=require('./silhuetas/creditos.json'),cred=[...new Set(out.filter(o=>cj[o.id]&&!cj[o.id].cc0).map(o=>`${o.n}: ${cj[o.id].autor} (CC BY ${cj[o.id].licenca.match(/by\/([\d.]+)/)[1]})`))];
const lic=fs.readFileSync(path.join(__dirname,'LICENCAS.txt'),'utf8').replace(/\*\//g,'');
fs.writeFileSync('../objetos.js',`/* Escala: objetos e desenhos. Arquivo gerado por fonte/montar.cjs.\n${lic}*/\nconst OBJ=[\n${J.map(o=>JSON.stringify(o)).join(',\n')}\n];\nconst CREDITOS=${JSON.stringify(cred)};\n`);
console.log(J.length,Object.keys(T).map(c=>c+' '+J.filter(o=>o.c===c).length).join(', '),fs.statSync('../objetos.js').size);
})()
