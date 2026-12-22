// Visor de foto 360 em WebGL: arrastar gira, roda ou pinça aproxima.
//
// Formato das fotos (ver fonte/fotos.py): já niveladas e com o norte no centro. Na horizontal são
// 360 graus; na vertical, a faixa que importa (de FAIXA[0] a FAIXA[1] graus) ocupa quase toda a
// altura em resolução cheia, e o céu e o chão ficam comprimidos no resto.
//
// O visor também aceita a foto original (equiretangular, torta como a câmera a gravou), desde que
// venha com a rotação da câmera: nesse caso quem nivela e acha o norte é o shader.
export const FAIXA = [45, -35], SOBRA = 0.13;           // SOBRA: fração da altura para o céu e para o chão, cada um
const PEDACOS = 4;                                      // a foto vira 4 texturas, para caber em qualquer celular
const VS = `#version 300 es
in vec2 a;out vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}`;
const FS = `#version 300 es
precision highp float;in vec2 v;out vec4 cor;uniform sampler2D t0,t1,t2,t3;uniform vec2 e,g;uniform float nivel;uniform bool crua;uniform mat3 R;
void main(){vec3 d=normalize(vec3(v*e,-1.));
float c=cos(g.y),s=sin(g.y);d=vec3(d.x,d.y*c-d.z*s,d.y*s+d.z*c);
float az=atan(d.x,-d.z)+g.x,u=fract(az/6.2831853+.5)*4.,h=degrees(asin(clamp(d.y,-1.,1.))),y;
if(crua){vec3 k=R*vec3(cos(radians(h))*sin(az),cos(radians(h))*cos(az),d.y);
u=fract(atan(k.x,k.z)/6.2831853+.5)*4.;y=atan(k.y,length(k.xz))/3.14159265+.5;}
else if(h>${FAIXA[0]}.)y=(90.-h)/(90.-${FAIXA[0]}.)*${SOBRA};
else if(h>${FAIXA[1]}.)y=${SOBRA}+(${FAIXA[0]}.-h)/${FAIXA[0] - FAIXA[1]}.*(1.-2.*${SOBRA});
else y=1.-${SOBRA}+(${FAIXA[1]}.-h)/(90.+${FAIXA[1]}.)*${SOBRA};
vec2 p=vec2(fract(u),y);
cor=u<1.?textureLod(t0,p,nivel):u<2.?textureLod(t1,p,nivel):u<3.?textureLod(t2,p,nivel):textureLod(t3,p,nivel);}`;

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
    this.ue = gl.getUniformLocation(p, 'e'); this.ug = gl.getUniformLocation(p, 'g'); this.un = gl.getUniformLocation(p, 'nivel'); this.uc = gl.getUniformLocation(p, 'crua'); this.ur = gl.getUniformLocation(p, 'R');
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
    this.foto.forEach((f, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, f); gl.generateMipmap(gl.TEXTURE_2D); });
  }

  // foto: os pedaços devolvidos por abrirFoto · giro: direção inicial, em radianos a partir do norte
  mostrar(foto, giro = 0) {
    if (!this.gl) return;
    if (this.foto && this.foto !== foto) fecharFoto(this.foto);
    this.foto = foto; this.enviar();
    this.x = giro; this.y = 0; this.vx = 0; this.campo = 80; this.pintar();
  }
  limpar() { const gl = this.gl; if (this.foto) fecharFoto(this.foto); this.foto = null; if (gl) { gl.clearColor(.09, .095, .105, 1); gl.clear(gl.COLOR_BUFFER_BIT); } }

  // campo é o ângulo de visão do lado maior da tela
  abertura(w, h) { const f = Math.tan(this.campo * Math.PI / 360); return w > h ? [f, f * h / w] : [f * w / h, f]; }
  pintar() { if (!this.agendado) this.agendado = requestAnimationFrame(() => { this.agendado = 0; this.quadro(); }); }
  quadro() {
    const gl = this.gl, t = this.tela; if (!gl || !this.foto) return;
    const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(t.clientWidth * d), h = Math.round(t.clientHeight * d);
    if (!w || !h) return;
    if (t.width !== w || t.height !== h) { t.width = w; t.height = h; }
    gl.viewport(0, 0, w, h);
    if (!this.dedos.size && Math.abs(this.vx) > .0004) { this.x += this.vx; this.vx *= .93; this.pintar(); }
    const a = this.abertura(w, h);
    gl.uniform2f(this.ue, ...a); gl.uniform2f(this.ug, this.x, this.y);
    // pixels da foto por pixel da tela, no centro: acima de 1, usa a versão menor para não cintilar
    gl.uniform1f(this.un, Math.max(0, Math.log2(this.foto[0].width * PEDACOS / (2 * Math.PI) * 2 * a[0] / w) - .25));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.aoVirar?.(((this.x * 180 / Math.PI) % 360 + 360) % 360);
  }
  girar(dx, dy) { this.x += dx; this.y = Math.max(-1.45, Math.min(1.45, this.y + dy)); this.pintar(); }
  aproximar(f) { this.campo = Math.max(25, Math.min(105, this.campo * f)); this.pintar(); }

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
      if (a) this.girar(...a); else if (e.key === '+' || e.key === '=') this.aproximar(.85); else if (e.key === '-') this.aproximar(1.18); else return;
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
export async function abrirFoto(blob, giro3d) {
  const inteira = await createImageBitmap(blob), w = inteira.width / PEDACOS, h = inteira.height;
  const celular = Math.min(screen.width, screen.height) < 600, k = Math.min(1, (celular ? 5760 : 7680) / inteira.width);
  const f = await Promise.all(Array.from({ length: PEDACOS }, (_, i) => createImageBitmap(inteira, i * w, 0, w, h, k < 1 ? { resizeWidth: Math.round(w * k), resizeHeight: Math.round(h * k), resizeQuality: 'high' } : undefined)));
  inteira.close(); if (giro3d) f.rotacao = matriz(giro3d); return f;
}
function matriz([x, y, z]) {
  const a = Math.hypot(x, y, z) || 1e-9, c = Math.cos(a), s = Math.sin(a), t = 1 - c; x /= a; y /= a; z /= a;
  return new Float32Array([t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c]);
}
