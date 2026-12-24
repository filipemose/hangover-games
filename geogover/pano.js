// Visor de foto 360 em WebGL: arrastar gira, roda ou pinça aproxima.
//
// Formato das fotos (ver fonte/fotos.py): já niveladas e com o norte no centro. Na horizontal são
// 360 graus; na vertical, a faixa que importa (de FAIXA[0] a FAIXA[1] graus) ocupa quase toda a
// altura em resolução cheia, e o céu e o chão ficam comprimidos no resto.
//
// O visor também aceita a foto original (equiretangular, torta como a câmera a gravou), desde que
// venha com a rotação da câmera: nesse caso quem nivela e acha o norte é o shader.
//
// Foto comum, que não dá a volta (plana): arrastar passeia por ela. Nesse caso x e y são o ponto no centro da
// tela e meio é metade da largura à vista, tudo medido em meias larguras da foto.
export const FAIXA = [45, -35], SOBRA = 0.13;           // SOBRA: fração da altura para o céu e para o chão, cada um
const PEDACOS = 4;                                      // a foto vira 4 texturas, para caber em qualquer celular
const VS = `#version 300 es
in vec2 a;out vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}`;
const FS = `#version 300 es
precision highp float;in vec2 v;out vec4 cor;uniform sampler2D t0,t1,t2,t3,chao;uniform vec2 e,g,passo;uniform float nivel,nitidez,borda;uniform bool crua;uniform mat3 R;uniform vec2 plana;
vec3 ler(float u,float y){u=mod(u,4.);vec2 p=vec2(fract(u),y);
return(u<1.?textureLod(t0,p,nivel):u<2.?textureLod(t1,p,nivel):u<3.?textureLod(t2,p,nivel):textureLod(t3,p,nivel)).rgb;}
void main(){
if(plana.x>0.){vec2 q=(v*e+g)/plana*.5+.5;q.y=1.-q.y;float x=q.x*4.,z=q.y;
if(min(q.x,q.y)<0.||max(q.x,q.y)>1.){cor=vec4(.09,.095,.105,1.);return;}
x=min(x,3.9999);float i=floor(x),X=clamp(x,i+passo.x*.5,i+1.-passo.x*.5);
vec3 m=ler(X,z),k=(ler(max(X-passo.x,i),z)+ler(min(X+passo.x,i+.9999),z)+ler(X,z-passo.y)+ler(X,z+passo.y))*.25;
cor=vec4(clamp(m+(m-k)*nitidez*.5,0.,1.),1.);return;}
vec3 d=normalize(vec3(v*e,-1.));
float c=cos(g.y),s=sin(g.y);d=vec3(d.x,d.y*c-d.z*s,d.y*s+d.z*c);
float az=atan(d.x,-d.z)+g.x,u=fract(az/6.2831853+.5)*4.,h=degrees(asin(clamp(d.y,-1.,1.))),y;
if(crua){vec3 k=R*vec3(cos(radians(h))*sin(az),cos(radians(h))*cos(az),d.y);
u=fract(atan(k.x,k.z)/6.2831853+.5)*4.;y=atan(k.y,length(k.xz))/3.14159265+.5;}
else if(h>${FAIXA[0]}.)y=(90.-h)/(90.-${FAIXA[0]}.)*${SOBRA};
else if(h>${FAIXA[1]}.)y=${SOBRA}+(${FAIXA[0]}.-h)/${FAIXA[0] - FAIXA[1]}.*(1.-2.*${SOBRA});
else y=1.-${SOBRA}+(${FAIXA[1]}.-h)/(90.+${FAIXA[1]}.)*${SOBRA};
// realça o contorno sem criar halo: o resultado nunca sai da faixa de tons dos vizinhos
vec3 m=ler(u,y),l=ler(u-passo.x,y),r=ler(u+passo.x,y),n=ler(u,y-passo.y),o=ler(u,y+passo.y);
vec3 a=min(m,min(min(l,r),min(n,o))),b=max(m,max(max(l,r),max(n,o)));
cor=vec4(clamp(m+(m-(l+r+n+o)*.25)*nitidez,a-(b-a)*.12,b+(b-a)*.12),1.);
// tampa o chão bem embaixo da câmera, onde fica o adesivo de quem fotografou
if(crua)cor.rgb=mix(cor.rgb,texture(chao,vec2(u*.25,(y-borda)/(1.-borda))).rgb,smoothstep(borda-.012,borda,y));}`;

export class Pano {
  // aoVirar(graus): para onde a pessoa olha, 0 = norte, 90 = leste
  constructor(tela, aoVirar) {
    this.tela = tela; this.aoVirar = aoVirar; this.x = 0; this.y = 0; this.campo = 80; this.vx = 0; this.foto = null;
    this.dedos = new Map();
    tela.addEventListener('webglcontextlost', e => e.preventDefault());
    tela.addEventListener('webglcontextrestored', () => { this.montar(); if (this.foto) this.enviar(); this.pintar(); });
    this.montar(); this.gestos();
    this.obs = new ResizeObserver(() => this.pintar()); this.obs.observe(tela);
  }
  get funciona() { return !!this.gl; }

  montar() {
    const gl = this.gl = this.tela.getContext('webgl2', { antialias: false, alpha: false });
    if (!gl) return;
    const p = gl.createProgram();
    for (const [tipo, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    this.ue = gl.getUniformLocation(p, 'e'); this.ug = gl.getUniformLocation(p, 'g'); this.un = gl.getUniformLocation(p, 'nivel'); this.up = gl.getUniformLocation(p, 'passo'); this.uz = gl.getUniformLocation(p, 'nitidez'); this.uc = gl.getUniformLocation(p, 'crua'); this.ur = gl.getUniformLocation(p, 'R');
    this.ub = gl.getUniformLocation(p, 'borda'); this.ul = gl.getUniformLocation(p, 'plana'); gl.uniform1i(gl.getUniformLocation(p, 'chao'), PEDACOS);
    gl.activeTexture(gl.TEXTURE0 + PEDACOS); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    for (let i = 0; i < PEDACOS; i++) {
      gl.uniform1i(gl.getUniformLocation(p, 't' + i), i); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 1);
    }
  }
  enviar() {
    const gl = this.gl, R = this.foto.rotacao;
    gl.uniform1i(this.uc, R ? 1 : 0); if (R) gl.uniformMatrix3fv(this.ur, true, R);
    gl.uniform2f(this.ul, this.foto.plana ? 1 : 0, this.foto.plana || 0);
    const c = this.foto.chao; gl.uniform1f(this.ub, c ? c.borda : 2);
    if (c) { gl.activeTexture(gl.TEXTURE0 + PEDACOS); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, c.largura, c.altura, 0, gl.RGBA, gl.UNSIGNED_BYTE, c.cores); }
    this.foto.forEach((f, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, f); gl.generateMipmap(gl.TEXTURE_2D); });
  }

  // foto: os pedaços devolvidos por abrirFoto · giro: direção inicial, em radianos a partir do norte
  mostrar(foto, giro = 0) {
    if (!this.gl) return;
    if (this.foto && this.foto !== foto) fecharFoto(this.foto);
    this.foto = foto; this.enviar();
    this.x = giro; this.y = 0; this.vx = 0; this.campo = this.campoIdeal();
    if (foto.plana) { const [cobre, cabe] = this.cortes(); this.x = 0; this.meio = cabe < cobre * 1.6 ? cobre : cobre * 1.35; } // cobre a tela, se não cortar demais
    this.pintar();
  }
  // Foto comum: quanto se vê ao cobrir a tela toda e ao caber inteira.
  cortes() { const a = this.foto.plana * (this.tela.clientWidth || 1) / (this.tela.clientHeight || 1); return [Math.min(1, a), Math.max(1, a)]; }
  prender() {
    const t = this.tela, f = this.foto, minimo = t.clientWidth * Math.min(devicePixelRatio || 1, 2) / (f[0].width * PEDACOS * 2.5);
    const [cobre, cabe] = this.cortes(); this.meio = Math.max(Math.min(minimo, cobre), Math.min(cabe, this.meio));
    const sx = Math.max(0, 1 - this.meio), sy = Math.max(0, f.plana - this.meio * t.clientHeight / t.clientWidth);
    this.x = Math.max(-sx, Math.min(sx, this.x)); this.y = Math.max(-sy, Math.min(sy, this.y));
  }
  // Abre com um ângulo em que a foto não precise ser esticada, entre 80 e 100 graus: em tela grande, abre mais.
  campoIdeal() {
    const t = this.tela, lado = Math.max(t.clientWidth, t.clientHeight) * Math.min(devicePixelRatio || 1, 2);
    const largura = this.foto[0].width * PEDACOS;
    return Math.max(80, Math.min(100, 2 * Math.atan(lado * Math.PI / largura) * 180 / Math.PI));
  }
  limpar() { const gl = this.gl; if (this.foto) fecharFoto(this.foto); this.foto = null; if (gl) { gl.clearColor(.09, .095, .105, 1); gl.clear(gl.COLOR_BUFFER_BIT); } }

  // campo é o ângulo de visão do lado maior da tela
  abertura(w, h) { if (this.foto?.plana) return [this.meio, this.meio * h / w]; const f = Math.tan(this.campo * Math.PI / 360); return w > h ? [f, f * h / w] : [f * w / h, f]; }
  pintar() { if (!this.agendado) this.agendado = requestAnimationFrame(() => { this.agendado = 0; this.quadro(); }); }
  quadro() {
    const gl = this.gl, t = this.tela; if (!gl || !this.foto) return;
    const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(t.clientWidth * d), h = Math.round(t.clientHeight * d);
    if (!w || !h) return;
    if (t.width !== w || t.height !== h) { t.width = w; t.height = h; }
    gl.viewport(0, 0, w, h);
    if (!this.dedos.size && Math.abs(this.vx) > .0004) { this.x += this.vx; this.vx *= .93; this.pintar(); }
    const plana = this.foto.plana; if (plana) this.prender();
    const a = this.abertura(w, h);
    gl.uniform2f(this.ue, ...a); gl.uniform2f(this.ug, this.x, this.y);
    // pixels da foto por pixel da tela, no centro: acima de 1, usa a versão menor para não cintilar
    const f = this.foto[0], nivel = Math.max(0, Math.log2(f.width * PEDACOS / (plana ? 2 : 2 * Math.PI) * 2 * a[0] / w) - .25), k = 2 ** nivel;
    gl.uniform1f(this.un, nivel); gl.uniform2f(this.up, k / f.width, k / f.height); gl.uniform1f(this.uz, .6);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!plana) this.aoVirar?.(((this.x * 180 / Math.PI) % 360 + 360) % 360);
  }
  girar(dx, dy) { this.x += dx; this.y = Math.max(-1.45, Math.min(1.45, this.y + dy)); this.pintar(); } // a foto comum tem o próprio limite, em prender
  aproximar(f) { if (this.foto?.plana) this.meio *= f; else this.campo = Math.max(25, Math.min(105, this.campo * f)); this.pintar(); }

  gestos() {
    const t = this.tela, por = () => 2 * this.abertura(t.clientWidth, t.clientHeight)[0] / (t.clientWidth || 1);
    const vao = () => { const [a, b] = [...this.dedos.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    t.addEventListener('pointerdown', e => { t.setPointerCapture(e.pointerId); this.dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); this.vx = 0; });
    t.addEventListener('pointermove', e => {
      const p = this.dedos.get(e.pointerId); if (!p) return;
      const antes = this.dedos.size === 2 ? vao() : 0, dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (antes) { this.aproximar(antes / Math.max(1, vao())); return; }
      if (this.dedos.size > 1) return;
      const k = por(); this.vx = -dx * k; this.em = e.timeStamp; this.girar(-dx * k, dy * k);
    });
    const solta = e => {
      if (!this.dedos.delete(e.pointerId)) return;
      if (e.timeStamp - (this.em || 0) > 60 || matchMedia('(prefers-reduced-motion:reduce)').matches) this.vx = 0;
      this.pintar();
    };
    t.addEventListener('pointerup', solta); t.addEventListener('pointercancel', solta);
    t.addEventListener('wheel', e => { e.preventDefault(); this.aproximar(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .0025)); }, { passive: false });
    t.addEventListener('keydown', e => {
      const a = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key];
      if (a) { const k = this.foto?.plana ? this.meio * 1.5 : 1; this.girar(a[0] * k, a[1] * k); } else if (e.key === '+' || e.key === '=') this.aproximar(.85); else if (e.key === '-') this.aproximar(1.18); else return;
      e.preventDefault();
    });
  }
}

export const fecharFoto = f => f.forEach(p => p.close?.());

// Traz o arquivo da foto, avisando o progresso. Desiste se passar PARADA ms sem chegar nada.
const PARADA = 10000;
export async function baixarFoto(url, aoAndar) {
  const corta = new AbortController(); let relogio;
  const viva = () => { clearTimeout(relogio); relogio = setTimeout(() => corta.abort(), PARADA); };
  viva();
  try {
    const r = await fetch(url, { signal: corta.signal }); if (!r.ok) throw new Error('foto ' + r.status);
    const total = +r.headers.get('content-length') || 0, partes = []; let n = 0;
    const l = r.body.getReader();
    for (;;) { const { done, value } = await l.read(); if (done) break; viva(); partes.push(value); n += value.length; aoAndar?.(n, total); }
    return new Blob(partes, { type: r.headers.get('content-type') || 'image/webp' });
  } finally { clearTimeout(relogio); }
}
// Decodifica e corta. No celular, reduz um pouco: a tela não mostra a diferença e poupa memória.
// giro3d: rotação da câmera (eixo vezes ângulo, como o Mapillary informa), só para foto original.
// tampa: quantos graus cobrir em volta do ponto logo abaixo da câmera, também só para foto original.
// plana: foto comum, que não dá a volta.
export async function abrirFoto(blob, giro3d, tampa, plana) {
  const inteira = await createImageBitmap(blob), w = inteira.width / PEDACOS, h = inteira.height;
  const celular = Math.min(screen.width, screen.height) < 600, k = Math.min(1, (celular ? 5760 : 12288) / inteira.width);
  const f = await Promise.all(Array.from({ length: PEDACOS }, (_, i) => createImageBitmap(inteira, i * w, 0, w, h, k < 1 ? { resizeWidth: Math.round(w * k), resizeHeight: Math.round(h * k), resizeQuality: 'high' } : undefined)));
  if (plana) f.plana = h / inteira.width;
  if (giro3d) f.rotacao = matriz(giro3d);
  if (giro3d && tampa) f.chao = chaoLiso(inteira, 1 - tampa / 180);
  inteira.close(); return f;
}
// Prolonga para dentro as cores da beirada da tampa, cada vez mais misturadas até o centro.
function chaoLiso(img, borda) {
  const L = 64, A = 16, t = document.createElement('canvas'); t.width = L; t.height = 1;
  const c = t.getContext('2d', { willReadFrequently: true }), alto = img.height * .02;
  c.imageSmoothingQuality = 'high'; c.drawImage(img, 0, img.height * borda - alto * 1.6, img.width, alto, 0, 0, L, 1);
  const p = c.getImageData(0, 0, L, 1).data, cores = new Uint8Array(L * A * 4);
  for (let y = 0; y < A; y++) {
    const raio = 2 + Math.round(y / (A - 1) * (L / 2 - 2));
    for (let x = 0; x < L; x++) for (let k = 0; k < 4; k++) {
      let s = 0; for (let j = -raio; j <= raio; j++) s += p[((x + j + L) % L) * 4 + k];
      cores[(y * L + x) * 4 + k] = s / (2 * raio + 1);
    }
  }
  return { borda, cores, largura: L, altura: A };
}
function matriz([x, y, z]) {
  const a = Math.hypot(x, y, z) || 1e-9, c = Math.cos(a), s = Math.sin(a), t = 1 - c; x /= a; y /= a; z /= a;
  return new Float32Array([t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c]);
}
