// O acabamento arcade: chão com textura, lataria que reflete o céu, mar com ondas, céu com sol e brilho na imagem final.
import * as T from './three.js';

// valores que mudam a cada quadro ou a cada pista, os mesmos para todos os materiais
export const SOL = new T.Vector3(-.8, .3, -.58).normalize();
export const U = { tempo: { value: 0 }, claro: { value: 1 }, sol: { value: SOL }, ceuAlto: { value: new T.Color('#2b86ea') }, ceuBaixo: { value: new T.Color('#c8ecff') }, corSol: { value: new T.Color('#fff0c4') } };

const RUIDO = `float sorte(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ruido(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sorte(i),sorte(i+vec2(1,0)),f.x),mix(sorte(i+vec2(0,1)),sorte(i+vec2(1,1)),f.x),f.y);}`;

// o que cada tipo de superfície soma à luz comum. onde: posição na pista; outgoingLight: a cor calculada pelo three.js
const TIPOS = {
  liso: '',
  coisa: 'vec3 V=normalize(vViewPosition);float r=pow(1.-max(0.,dot(normal,V)),3.);outgoingLight+=corSol*r*.28*max(0.,normal.y+.35)*claro;',
  lata: `vec3 V=normalize(vViewPosition);vec3 R=(vec4(reflect(-V,normal),0.)*viewMatrix).xyz;float nv=max(0.,dot(normal,V));
    vec3 ceu=mix(ceuBaixo,ceuAlto,smoothstep(.05,.75,R.y));ceu=mix(vec3(.3,.24,.2),ceu,smoothstep(-.06,.06,R.y));
    outgoingLight=mix(outgoingLight*1.04,ceu*claro,(.05+.5*pow(1.-nv,4.))*.7)+corSol*pow(max(0.,dot(R,sol)),30.)*2.2*claro;`,
  planta: '', pano: '',
  chao: `float a=ruido(onde.xz*.012),b=ruido(onde.xz*.09),c=sorte(floor(onde.xz*.35)),f=exp(-length(vViewPosition)/1500.);
    outgoingLight*=.93+.12*a+(.1*b+.07*c-.08)*f;outgoingLight*=1.+.045*sin(onde.x*.05+onde.z*.11+3.*a)*f;`,
  pista: `float a=ruido(onde.xz*.02),c=sorte(floor(onde.xz*.45)),f=exp(-length(vViewPosition)/1100.);outgoingLight*=.95+.1*a+(.16*c-.08)*f;`,
  mar: `float a=ruido(onde.xz*vec2(.003,.006)+tempo*.15),b=ruido(onde.xz*vec2(.012,.03)+vec2(tempo*.5,tempo*.3));
    outgoingLight*=.8+.55*a;outgoingLight+=corSol*smoothstep(.7,.8,b)*.6*smoothstep(9000.,1200.,length(vViewPosition))*claro;`,
};
TIPOS.planta = TIPOS.pano = TIPOS.coisa;
// folhas e bandeiras mexem com o vento
const VENTO = {
  planta: 'float al=max(0.,transformed.y-14.)*.01;transformed.x+=sin(tempo*1.7+modelMatrix[3][0]*.01)*al*al*9.;transformed.z+=cos(tempo*1.3+modelMatrix[3][2]*.01+transformed.x*.05)*al*al*6.;',
  pano: 'float px=max(0.,transformed.x-3.);transformed.z+=sin(px*.16-tempo*7.+modelMatrix[3][0])*px*.2;',
};
export function vestir(m, tipo = 'coisa') {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'varying vec3 onde;uniform float tempo;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (VENTO[tipo] || '')).replace('#include <project_vertex>', '#include <project_vertex>\nonde=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = `varying vec3 onde;uniform float tempo,claro;uniform vec3 sol,ceuAlto,ceuBaixo,corSol;\n${RUIDO}\n` + s.fragmentShader.replace('#include <opaque_fragment>', TIPOS[tipo] + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => tipo; return m;
}

// céu em degradê, com sol de dia; lua e estrelas à noite
export const ceu = k => new T.ShaderMaterial({
  side: T.BackSide, depthTest: false, depthWrite: false,
  uniforms: { ...U, meio: { value: new T.Color(k.meio) }, noite: { value: k.noite ? 1 : 0 } },
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 ceuAlto,ceuBaixo,meio,sol,corSol;uniform float tempo,claro,noite;${RUIDO}
    void main(){vec3 n=normalize(d);float y=n.y,r=acos(clamp(dot(n,sol),-1.,1.));
    vec3 c=mix(mix(ceuBaixo,meio,smoothstep(0.,.16,y)),ceuAlto,smoothstep(.1,.55,y));
    c+=corSol*(exp(-r*4.)*mix(.55,.25,noite)+smoothstep(mix(.085,.062,noite),mix(.07,.057,noite),r)*mix(3.,1.5,noite));
    vec2 g=n.xz/(abs(y)+.35)*70.;c+=noite*vec3(1.3)*step(.98,sorte(floor(g)))*smoothstep(.4,.1,length(fract(g)-.5))*smoothstep(.06,.3,y)*(.6+.4*sin(tempo*2.+sorte(floor(g))*900.));
    gl_FragColor=vec4(c*claro,1.);
    #include <colorspace_fragment>
    }`,
});

// flocos e poeira que flutuam em volta da câmera
export function flocos() {
  const n = 420, p = new Float32Array(n * 3); for (let i = 0; i < p.length; i++) p[i] = Math.random();
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
  const m = new T.Points(g, new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...U, cor: { value: new T.Color() }, cai: { value: 1 }, tam: { value: 1 }, escala: { value: 600 } },
    vertexShader: `uniform float tempo,cai,tam,escala;varying float some;
      void main(){vec3 l=vec3(1500.,620.,1500.),q=position*l+vec3(sin(tempo*.7+position.y*40.)*30.+tempo*(60.+140.*(1.-cai)),-tempo*90.*cai,tempo*40.);
      vec3 c=vec3(cameraPosition.x,0.,cameraPosition.z)-l*vec3(.5,0.,.5);q=mod(q-c,l)+c;vec4 v=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*v;
      gl_PointSize=escala*tam*(.5+position.x)/-v.z;some=smoothstep(60.,220.,-v.z)*smoothstep(1300.,800.,-v.z);}`,
    fragmentShader: `uniform vec3 cor;uniform float claro;varying float some;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(cor*claro,smoothstep(.5,.2,r)*some*.85);
      #include <colorspace_fragment>
      }`,
  })); m.frustumCulled = false; m.renderOrder = 40; return m;
}

// rastro de luz do turbo: uma fita que fica para trás e apaga
const PONTOS = 22;
export class Rastro {
  constructor(cor, altura, largura) {
    const g = this.geo = new T.BufferGeometry(), c = new Float32Array(PONTOS * 6), k = new T.Color(cor), ix = []; this.h = [];
    for (let i = 0; i < PONTOS; i++) { const f = 1.7 * (1 - i / (PONTOS - 1)) ** 1.6; for (const j of [0, 3]) c.set([k.r * f, k.g * f, k.b * f], i * 6 + j); if (i < PONTOS - 1) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(PONTOS * 6), 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setIndex(ix);
    this.m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); this.m.frustumCulled = false; this.m.visible = false; Object.assign(this, { altura, largura });
  }
  // sem posição, a fita vai encolhendo até sumir. O passo é fixo, para ter o mesmo tamanho em qualquer monitor
  por(dt, x, y, h = 0) {
    this.t = (this.t || 0) + dt; const anda = this.t > .012; if (anda) this.t = 0;
    if (x === undefined) { if (anda) this.h.splice(-2); } else if (anda || !this.h.length) { this.h.unshift([x, y, h]); if (this.h.length > PONTOS) this.h.pop(); } else this.h[0] = [x, y, h];
    this.m.visible = this.h.length > 1; if (!this.m.visible) return;
    const p = this.geo.attributes.position; for (let i = 0; i < PONTOS; i++) { const [a, b, h] = this.h[Math.min(i, this.h.length - 1)]; p.array.set([a, h + this.altura, b, a, h + this.altura + this.largura, b], i * 6); } p.needsUpdate = true;
  }
}

// A cena vai para uma imagem intermediária; daqui saem o brilho das luzes, as cores vivas e as linhas de velocidade.
export class Acabamento {
  constructor(r) {
    this.r = r; this.cena = new T.Scene(); this.camera = new T.PerspectiveCamera(); this.tam = new T.Vector2(); this.brilho = true;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.folha = new T.Mesh(g); this.folha.frustumCulled = false; this.cena.add(this.folha);
    const passo = (codigo, uniforms) => new T.ShaderMaterial({ vertexShader: 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;' + codigo, uniforms, depthTest: false, depthWrite: false }), v = (value = null) => ({ value });
    this.claros = passo('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++)c+=min(texture2D(t,u+vec2(float(i%2)*2.-1.,float(i/2)*2.-1.)*px).rgb,vec3(6.));c*=.25;gl_FragColor=vec4(c*smoothstep(1.4,1.9,max(c.r,max(c.g,c.b))),1.);}', { t: v(), px: v(new T.Vector2()) });
    this.borra = passo('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,u).rgb*.227+(texture2D(t,u+px*1.385).rgb+texture2D(t,u-px*1.385).rgb)*.316+(texture2D(t,u+px*3.231).rgb+texture2D(t,u-px*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}', { t: v(), px: v(new T.Vector2()) });
    this.fim = passo(`uniform sampler2D t,perto,longe;uniform float forca,turbo,aspecto,tempo;${RUIDO}
      void main(){vec2 q=u-vec2(.5,.52);float r=length(q*vec2(aspecto,1.)),z=turbo*.006*smoothstep(.45,1.1,r);vec3 c=vec3(0.);for(int i=0;i<4;i++)c+=texture2D(t,u-q*z*float(i)).rgb;c*=.25;
      c+=(texture2D(perto,u).rgb*.6+texture2D(longe,u).rgb)*forca;c=max(vec3(0.),mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.2));
      float linha=smoothstep(.72,.95,ruido(vec2(atan(q.y,q.x*aspecto)*26.,floor(tempo*14.)*7.3)))*smoothstep(.55,1.05,r)*turbo;c=mix(c,vec3(1.),linha*.32);
      gl_FragColor=vec4(c*(1.-.16*smoothstep(.45,1.15,r)),1.);
      #include <colorspace_fragment>
      }`, { t: v(), perto: v(), longe: v(), forca: v(.34), turbo: v(0), aspecto: v(1), tempo: U.tempo });
    const alvo = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, ...o });
    this.imagem = alvo({ samples: 4, depthBuffer: true }); this.perto = [alvo(), alvo()]; this.longe = [alvo(), alvo()];
  }
  // níveis baixos de qualidade: sem brilho e sem suavizar as bordas
  nivel(leve) { this.brilho = !leve; const n = leve ? 0 : 4; if (this.imagem.samples !== n) { this.imagem.samples = n; this.imagem.dispose(); } }
  // monta os programas destes passos junto com os outros, antes da primeira imagem
  montar() { for (const [m, alvo] of [[this.claros, this.perto[0]], [this.borra, this.perto[0]], [this.fim, null]]) { this.folha.material = m; this.r.setRenderTarget(alvo); this.r.compile(this.cena, this.camera); } this.r.setRenderTarget(null); }
  passar(material, alvo) { this.folha.material = material; this.r.setRenderTarget(alvo); this.r.render(this.cena, this.camera); }
  borrar(de, [para, aux], largura = 1) {
    const u = this.borra.uniforms; u.t.value = de.texture; u.px.value.set(largura / aux.width, 0); this.passar(this.borra, aux);
    u.t.value = aux.texture; u.px.value.set(0, largura / para.height); this.passar(this.borra, para);
  }
  pintar(cena, camera, turbo) {
    const { x: w, y: h } = this.r.getDrawingBufferSize(this.tam);
    if (this.imagem.width !== w || this.imagem.height !== h) { this.imagem.setSize(w, h); this.perto.forEach(t => t.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2))); this.longe.forEach(t => t.setSize(Math.max(1, w >> 3), Math.max(1, h >> 3))); }
    this.r.setRenderTarget(this.imagem); this.r.render(cena, camera);
    if (this.brilho) { const u = this.claros.uniforms; u.t.value = this.imagem.texture; u.px.value.set(1 / w, 1 / h); this.passar(this.claros, this.perto[0]); this.borrar(this.perto[0], this.perto); this.borrar(this.perto[0], this.longe, 1.6); this.borrar(this.longe[0], this.longe, 2.6); }
    const f = this.fim.uniforms; f.t.value = this.imagem.texture; f.perto.value = this.perto[0].texture; f.longe.value = this.longe[0].texture; f.forca.value = this.brilho ? .34 : 0; f.turbo.value = turbo; f.aspecto.value = w / h; this.passar(this.fim, null);
  }
}
