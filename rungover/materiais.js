// O acabamento arcade: chão com textura, lataria que reflete o céu, mar com ondas, céu com sol e brilho na imagem final.
import * as T from './three.js';

// valores que mudam a cada quadro ou a cada pista, os mesmos para todos os materiais
export const SOL = new T.Vector3(-.8, .3, -.58).normalize();
const v = (value = null) => ({ value });
export const U = {
  tempo: v(0), claro: v(1), noite: v(0), sol: v(SOL), ceuAlto: v(new T.Color('#2b86ea')), ceuBaixo: v(new T.Color('#c8ecff')), corSol: v(new T.Color('#fff0c4')), raso: v(new T.Color('#4fe0dc')),
  // o cenário em volta, para a lataria; e a cena de cabeça para baixo, para a água e o asfalto molhado
  reflexo: v(), espelho: v(), espelhoM: v(new T.Matrix4()), espelhado: v(0), molhado: v(0),
};

const RUIDO = `float sorte(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ruido(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sorte(i),sorte(i+vec2(1,0)),f.x),mix(sorte(i+vec2(0,1)),sorte(i+vec2(1,1)),f.x),f.y);}`;
// sombra das nuvens que passam, e o que se vê refletido num ponto do chão (borra: quanto o reflexo escorre)
const NUVEM = 'outgoingLight*=1.-.26*(1.-noite)*smoothstep(.5,.72,ruido(onde.xz*.0011+tempo*vec2(.022,.013)));';
const ESPELHO = `vec3 refletido(vec3 p,vec2 treme,float borra){vec4 e=espelhoM*vec4(p,1.);vec2 q=e.xy/e.w+treme;vec3 c=vec3(0.);for(int i=0;i<5;i++)c+=texture2D(espelho,clamp(q+vec2(0.,(float(i)-2.)*borra),.002,.998)).rgb;return min(c*.2,vec3(3.));}`;
const MOLHA = `if(molhado>.0){float poca=smoothstep(.5,.66,ruido(onde.xz*.0075)*.7+ruido(onde.xz*.031)*.3),pp=ruido(onde.xz*.12+tempo*.6)-.5;vec3 V=normalize(cameraPosition-onde);
    vec3 e=refletido(onde,vec2(pp,ruido(onde.zx*.12-tempo*.5)-.5)*mix(.012,.004,poca),mix(.011,.002,poca))*espelhado+mix(ceuBaixo,ceuAlto,.6)*claro*(1.-espelhado);
    outgoingLight=mix(outgoingLight*mix(.86,.5,poca),e,molhado*mix(.2,.62,poca)*(.55+.45*pow(1.-V.y,2.)));}`;

// o que cada tipo de superfície soma à luz comum. onde: posição na pista; outgoingLight: a cor calculada pelo three.js
const TIPOS = {
  liso: '',
  coisa: 'vec3 V=normalize(vViewPosition);float r=pow(1.-max(0.,dot(normal,V)),3.);outgoingLight+=corSol*r*.28*max(0.,normal.y+.35)*claro;' + NUVEM,
  planta: `vec3 V=normalize(vViewPosition);float r=pow(1.-max(0.,dot(normal,V)),3.),f=exp(-length(vViewPosition)/1700.),a=ruido(onde.xz*.13+onde.y*vec2(.1,.16)),b=ruido(onde.xz*.42+onde.y*vec2(.37,.31));
    outgoingLight*=1.+((a-.5)*.42+(b-.5)*.5)*f;outgoingLight+=corSol*r*.22*max(0.,normal.y+.35)*claro;` + NUVEM,
  grama: NUVEM,
  // as cores dizem o que é cada peça: vidro e tinta refletem, borracha não, e as lanternas acendem
  lata: `vec3 V=normalize(vViewPosition),R=(vec4(reflect(-V,normal),0.)*viewMatrix).xyz;float nv=max(0.,dot(normal,V)),m=max(vColor.r,max(vColor.g,vColor.b)),vidro=smoothstep(.042,.06,m)*(1.-step(.112,m)),verniz=mix(.12,1.,smoothstep(.02,.06,m));
    vec3 em=textureLod(reflexo,R,mix(4.,.6,verniz)).rgb*claro;outgoingLight=mix(outgoingLight*1.05,min(em,vec3(2.5)),(mix(.1,.5,vidro)+.55*pow(1.-nv,4.))*verniz);
    outgoingLight+=corSol*verniz*claro*(pow(max(0.,dot(R,normalize(vec3(-.52,1.15,-.38)))),70.)*1.5+pow(max(0.,dot(R,sol)),40.)*1.4);
    float breu=max(noite,1.-claro),tras=step(.95,vColor.r)*step(vColor.g,.06),frente=step(.98,vColor.r)*step(.85,vColor.g)*step(vColor.b,.73);
    outgoingLight=mix(outgoingLight,vec3(1.,.05,.03)*(.9+.7*breu+4.5*freio),tras);outgoingLight=mix(outgoingLight,vec3(1.,.93,.75)*(1.1+2.2*breu),frente);`,
  chao: `float a=ruido(onde.xz*.012),b=ruido(onde.xz*.09),c=sorte(floor(onde.xz*.35)),f=exp(-length(vViewPosition)/1500.);
    outgoingLight*=.93+.12*a+(.1*b+.07*c-.08)*f;outgoingLight*=1.+(1.-molhado)*(.045*sin(onde.x*.05+onde.z*.11+3.*a)+.05*sin(onde.x*.16-onde.z*.09+9.*a)*smoothstep(.45,.7,ruido(onde.xz*.004)))*f;` + MOLHA + NUVEM,
  pista: `float a=ruido(onde.xz*.02),c=sorte(floor(onde.xz*.45)),g=sorte(floor(onde.xz*1.1)),f=exp(-length(vViewPosition)/900.),d=ruido(onde.xz*.0065+40.);
    outgoingLight*=.95+.1*a+(.13*c+.13*g-.13)*f;outgoingLight*=1.-.13*smoothstep(.62,.66,d)*(1.-molhado);outgoingLight+=corSol*step(.985,g)*f*f*.13*claro;` + MOLHA + NUVEM,
  // mar: raso perto da ilha, espuma que chega na beira, ondas que mexem no reflexo
  mar: `vec3 V=normalize(cameraPosition-onde);float dist=length(vViewPosition),perto=smoothstep(9000.,900.,dist);vec2 q=abs(onde.xz-vec2(2200.,1500.))-vec2(2090.,1390.);float beira=length(max(q,0.))+min(max(q.x,q.y),0.)-170.;
    vec2 w=onde.xz*.011+vec2(tempo*.35,tempo*.22);vec2 w2=onde.zx*.031-vec2(tempo*.5,-tempo*.3);float h=ruido(w),h2=ruido(w2);vec2 g=vec2(ruido(w+vec2(.35,0.))-h,ruido(w+vec2(0.,.35))-h)+.6*vec2(ruido(w2+vec2(.35,0.))-h2,ruido(w2+vec2(0.,.35))-h2);
    float larga=ruido(onde.xz*vec2(.003,.006)+tempo*.15);outgoingLight=mix(raso*(outgoingLight/max(vColor.rgb,vec3(.02))),outgoingLight,smoothstep(-10.,430.,beira+larga*160.-60.))*(.78+.4*larga+.16*h);
    vec3 e=mix(mix(ceuBaixo,ceuAlto,.45)*claro,refletido(onde,g*vec2(.05,.09)*(.3+.7*perto),.004),espelhado);float fr=clamp(.12+.88*pow(1.-V.y,2.6)-g.y*.5*perto,0.,.86);outgoingLight=mix(outgoingLight,e,fr*.72);
    float crista=smoothstep(.66,.74,h*.55+h2*.45)*perto;outgoingLight+=corSol*crista*.3*claro;
    float ida=beira+18.*ruido(onde.xz*.02+tempo*.2),onda=fract(ida/120.+tempo*.16),fio=smoothstep(.8,.93,onda)*smoothstep(1.,.96,onda)*smoothstep(260.,20.,beira),orla=smoothstep(26.+9.*sin(tempo*.9),12.,ida-6.),furo=smoothstep(.25,.55,ruido(onde.xz*.055-tempo*.12));
    outgoingLight=mix(outgoingLight,mix(vec3(.9,.97,1.),corSol,.2)*claro*mix(1.,.55,noite),clamp(orla+fio*furo*.8,0.,1.)*.9);
    outgoingLight+=corSol*pow(max(0.,dot(reflect(-V,normalize(vec3(-g.x*1.6,1.,-g.y*1.6))),sol)),60.)*1.6*claro;`,
};
TIPOS.pano = TIPOS.coisa;
// folhas e bandeiras mexem com o vento; as rodas giram e as da frente viram
const MEXE = {
  planta: 'float al=max(0.,transformed.y-14.)*.01;transformed.x+=sin(tempo*1.7+modelMatrix[3][0]*.01)*al*al*9.;transformed.z+=cos(tempo*1.3+modelMatrix[3][2]*.01+transformed.x*.05)*al*al*6.;',
  pano: 'float px=max(0.,transformed.x-3.);transformed.z+=sin(px*.16-tempo*7.+modelMatrix[3][0])*px*.2;',
  grama: 'float al=transformed.y*transformed.y*.012;transformed.x+=sin(tempo*2.1+transformed.x*.012+transformed.z*.02)*al;transformed.z+=cos(tempo*1.6+transformed.z*.015)*al*.7;',
  lata: 'if(roda.y>0.){transformed=rodar(transformed-roda)+roda;}',
};
const EXTRA = { lata: ['samplerCube reflexo;uniform float freio;', 'attribute vec3 roda;uniform vec2 rolo;vec3 rodar(vec3 p){float c=cos(rolo.x),s=sin(rolo.x);p.xy=mat2(c,-s,s,c)*p.xy;if(roda.x>0.){c=cos(rolo.y);s=sin(rolo.y);p.xz=mat2(c,-s,s,c)*p.xz;}return p;}'] };
const REFLETE = ['pista', 'chao', 'mar'];
// valores que são de um material só (as rodas e o freio de cada carro) ficam em userData
export function vestir(m, tipo = 'coisa') {
  if (tipo === 'lata') m.userData = { freio: v(0), rolo: v(new T.Vector2()), ...m.userData };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, m.userData); const [f, vert] = EXTRA[tipo] || ['', ''];
    s.vertexShader = `varying vec3 onde;uniform float tempo;${vert}\n` + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (MEXE[tipo] || '')).replace('#include <project_vertex>', '#include <project_vertex>\nonde=(modelMatrix*vec4(transformed,1.)).xyz;');
    if (tipo === 'lata') s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nif(roda.y>0.)objectNormal=rodar(objectNormal);');
    s.fragmentShader = `varying vec3 onde;uniform float tempo,claro,noite;uniform vec3 sol,ceuAlto,ceuBaixo,corSol,raso;${f && 'uniform ' + f}${RUIDO}\n${REFLETE.includes(tipo) ? 'uniform sampler2D espelho;uniform mat4 espelhoM;uniform float espelhado,molhado;' + ESPELHO : ''}\n` + s.fragmentShader.replace('#include <opaque_fragment>', TIPOS[tipo] + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => tipo; return m;
}

// O cenário em volta, visto do meio da pista: é o que aparece na lataria. Feito uma vez por pista.
export class Redoma {
  constructor(r, lado = 256) { this.r = r; this.alvo = new T.WebGLCubeRenderTarget(lado, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); this.camera = new T.CubeCamera(14, 22000, this.alvo); this.camera.layers.enable(CHAO); }
  pintar(cena, x, y, z) { this.camera.position.set(x, y, z); this.camera.update(this.r, cena); return this.alvo.texture; }
}
// O que fica nesta camada não aparece no espelho: o próprio chão, marcas de pneu e nomes.
export const CHAO = 1;
// A cena vista de baixo do chão. altura: a do espelho d'água.
export class Espelho {
  constructor(r) { this.r = r; this.alvo = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); this.camera = new T.PerspectiveCamera(); this.tam = new T.Vector2(); this.meio = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); U.espelho.value = this.alvo.texture; }
  pintar(cena, de, altura) {
    const { camera: c, alvo, r } = this, { x, y } = r.getDrawingBufferSize(this.tam), l = Math.max(1, x >> 1), a = Math.max(1, y >> 1); if (alvo.width !== l || alvo.height !== a) alvo.setSize(l, a);
    de.updateMatrixWorld(); const e = de.matrixWorld.elements, p = de.position; c.position.set(p.x, 2 * altura - p.y, p.z);
    c.up.set(e[4], -e[5], e[6]); c.lookAt(p.x - e[8], 2 * altura - p.y + e[9], p.z - e[10]); c.updateMatrixWorld(); c.projectionMatrix.copy(de.projectionMatrix); c.projectionMatrixInverse.copy(de.projectionMatrixInverse);
    U.espelhoM.value.copy(this.meio).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const sombra = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(alvo); r.render(cena, c); r.setRenderTarget(null); r.shadowMap.autoUpdate = sombra;
  }
}

// céu em degradê, com sol de dia; lua e estrelas à noite
export const ceu = (k, proprios = {}) => new T.ShaderMaterial({
  side: T.BackSide, depthTest: false, depthWrite: false,
  uniforms: { ...U, meio: { value: new T.Color(k.meio) }, noite: { value: k.noite ? 1 : 0 }, ...proprios },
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

// A cena vai para uma imagem intermediária; daqui saem as sombras de contato, o brilho das luzes, os raios de sol, as cores e as linhas de velocidade.
export class Acabamento {
  constructor(r) {
    this.r = r; this.cena = new T.Scene(); this.camera = new T.PerspectiveCamera(); this.tam = new T.Vector2(); this.brilho = this.contato = true; this.eixo = new T.Vector3();
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.folha = new T.Mesh(g); this.folha.frustumCulled = false; this.cena.add(this.folha);
    const passo = (codigo, uniforms) => new T.ShaderMaterial({ vertexShader: 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;' + codigo, uniforms, depthTest: false, depthWrite: false });
    this.claros = passo('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++)c+=min(texture2D(t,u+vec2(float(i%2)*2.-1.,float(i/2)*2.-1.)*px).rgb,vec3(6.));c*=.25;gl_FragColor=vec4(c*smoothstep(1.4,1.9,max(c.r,max(c.g,c.b))),1.);}', { t: v(), px: v(new T.Vector2()) });
    this.borra = passo('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,u).rgb*.227+(texture2D(t,u+px*1.385).rgb+texture2D(t,u-px*1.385).rgb)*.316+(texture2D(t,u+px*3.231).rgb+texture2D(t,u-px*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}', { t: v(), px: v(new T.Vector2()) });
    // sombra de contato: quanto cada ponto está cercado. O chão não grava profundidade, então a dele sai da conta do plano
    this.cantos = passo(`uniform highp sampler2D fundura;uniform vec2 px,abre;uniform vec3 eixo;uniform float altura,de,ate;
      float longe(vec2 q){float d=texture2D(fundura,q).r,z=de*ate/(ate-d*(ate-de)),k=dot(eixo,vec3((q*2.-1.)*abre,-1.));return min(z,k<0.?-altura/k:1e5);}
      vec3 ponto(vec2 q){return vec3((q*2.-1.)*abre,-1.)*longe(q);}
      void main(){vec3 p=ponto(u);float z=-p.z;if(z>2300.){gl_FragColor=vec4(1.,z,0.,1.);return;}
      vec3 a=ponto(u+vec2(px.x,0.))-p,b=p-ponto(u-vec2(px.x,0.)),c=ponto(u+vec2(0.,px.y))-p,d=p-ponto(u-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
      float R=30.,g=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283,s=0.;vec2 raio=min(R/z/abre*.5,vec2(.11));
      for(int i=0;i<10;i++){float k=(float(i)+.5)/10.,t=float(i)*2.4+g;vec3 q=ponto(u+vec2(cos(t),sin(t))*raio*k)-p;float l=dot(q,q),f=max(0.,1.-l/(R*R));s+=f*f*max(0.,dot(q,n)-.5-z*.0018)/(sqrt(l)+1.);}
      gl_FragColor=vec4(mix(clamp(1.-s*.3,0.,1.),1.,smoothstep(1300.,2300.,z)),z,0.,1.);}`, { fundura: v(), px: v(new T.Vector2()), abre: v(new T.Vector2()), eixo: v(this.eixo), altura: v(0), de: v(1), ate: v(2) });
    this.alisa = passo('uniform sampler2D t;uniform vec2 px;void main(){float z=texture2D(t,u).g,s=0.,n=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec2 q=texture2D(t,u+(vec2(float(i),float(j))-1.5)*px).rg;float k=max(.001,1.-abs(q.g-z)/(z*.03+4.));s+=q.r*k;n+=k;}gl_FragColor=vec4(vec3(s/n),1.);}', { t: v(), px: v(new T.Vector2()) });
    this.fim = passo(`uniform sampler2D t,perto,longe,canto;uniform float forca,turbo,aspecto,tempo,raios,contato;uniform vec2 solTela;uniform vec3 corSol;${RUIDO}
      void main(){vec2 q=u-vec2(.5,.52);float r=length(q*vec2(aspecto,1.)),z=turbo*.006*smoothstep(.45,1.1,r);vec3 c=vec3(0.);for(int i=0;i<4;i++)c+=texture2D(t,u-q*z*float(i)).rgb;c*=.25;
      c*=mix(vec3(1.),mix(vec3(.2,.17,.38),vec3(1.),texture2D(canto,u).r),contato);
      c+=(texture2D(perto,u).rgb*.6+texture2D(longe,u).rgb)*forca;
      vec2 s=(u-solTela)*vec2(aspecto,1.);float a=atan(s.y,s.x),feixe=ruido(vec2(a*7.+20.,tempo*.12))*.6+ruido(vec2(a*19.+50.,-tempo*.09))*.4;c+=corSol*raios*exp(-length(s)*1.7)*(.3+1.1*smoothstep(.35,.75,feixe));
      c=max(vec3(0.),mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.2));
      float linha=smoothstep(.72,.95,ruido(vec2(atan(q.y,q.x*aspecto)*26.,floor(tempo*14.)*7.3)))*smoothstep(.55,1.05,r)*turbo;c=mix(c,vec3(1.),linha*.32);
      c=mix(c,.68+.32*(1.-exp(-(c-.68)/.32)),step(.68,c));
      gl_FragColor=vec4(c*(1.-.2*smoothstep(.45,1.15,r)),1.);
      #include <colorspace_fragment>
      vec3 o=clamp(gl_FragColor.rgb,0.,1.);o=mix(o,o*o*(3.-2.*o),.3);gl_FragColor.rgb=o+vec3(-.012,-.004,.022)*(1.-smoothstep(0.,.45,dot(o,vec3(.33))));
      }`, { t: v(), perto: v(), longe: v(), canto: v(), forca: v(.34), turbo: v(0), aspecto: v(1), raios: v(0), contato: v(1), solTela: v(new T.Vector2()), corSol: U.corSol, tempo: U.tempo });
    const alvo = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, ...o });
    this.imagem = alvo({ samples: 4, depthBuffer: true, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) }); this.perto = [alvo(), alvo()]; this.longe = [alvo(), alvo()]; this.canto = [alvo(), alvo()];
  }
  // níveis baixos de qualidade: primeiro saem as sombras de contato; depois o brilho e a suavização das bordas
  nivel(q) { this.contato = q < 2; this.brilho = q < 3; const n = q < 3 ? 4 : 0; if (this.imagem.samples !== n) { this.imagem.samples = n; this.imagem.dispose(); } }
  // monta os programas destes passos junto com os outros, antes da primeira imagem
  montar() { for (const [m, alvo] of [[this.claros, this.perto[0]], [this.borra, this.perto[0]], [this.cantos, this.canto[0]], [this.alisa, this.canto[0]], [this.fim, null]]) { this.folha.material = m; this.r.setRenderTarget(alvo); this.r.compile(this.cena, this.camera); } this.r.setRenderTarget(null); }
  passar(material, alvo) { this.folha.material = material; this.r.setRenderTarget(alvo); this.r.render(this.cena, this.camera); }
  borrar(de, [para, aux], largura = 1) {
    const u = this.borra.uniforms; u.t.value = de.texture; u.px.value.set(largura / aux.width, 0); this.passar(this.borra, aux);
    u.t.value = aux.texture; u.px.value.set(0, largura / para.height); this.passar(this.borra, para);
  }
  // sol: quanto os raios aparecem quando a câmera olha para ele
  pintar(cena, camera, turbo, sol = 0) {
    const { x: w, y: h } = this.r.getDrawingBufferSize(this.tam);
    if (this.imagem.width !== w || this.imagem.height !== h) { this.imagem.setSize(w, h); for (const [par, n] of [[this.canto, 1], [this.perto, 2], [this.longe, 3]]) par.forEach(t => t.setSize(Math.max(1, w >> n), Math.max(1, h >> n))); }
    this.r.setRenderTarget(this.imagem); this.r.render(cena, camera);
    const abre = Math.tan(camera.fov * Math.PI / 360), f = this.fim.uniforms;
    if (this.contato) {
      const u = this.cantos.uniforms; this.eixo.set(0, 1, 0).transformDirection(camera.matrixWorldInverse); u.fundura.value = this.imagem.depthTexture; u.px.value.set(1 / w, 1 / h); u.abre.value.set(abre * camera.aspect, abre); u.altura.value = camera.position.y; u.de.value = camera.near; u.ate.value = camera.far; this.passar(this.cantos, this.canto[1]);
      this.alisa.uniforms.t.value = this.canto[1].texture; this.alisa.uniforms.px.value.set(1 / this.canto[1].width, 1 / this.canto[1].height); this.passar(this.alisa, this.canto[0]);
    }
    if (this.brilho) { const u = this.claros.uniforms; u.t.value = this.imagem.texture; u.px.value.set(1 / w, 1 / h); this.passar(this.claros, this.perto[0]); this.borrar(this.perto[0], this.perto); this.borrar(this.perto[0], this.longe, 1.6); this.borrar(this.longe[0], this.longe, 2.6); }
    const d = this.eixo.copy(SOL).transformDirection(camera.matrixWorldInverse), z = Math.max(.12, -d.z); f.solTela.value.set(.5 + d.x / z / abre / camera.aspect / 2, .5 + d.y / z / abre / 2); f.raios.value = sol * Math.max(0, Math.min(1, (-d.z - .1) / .5));
    f.t.value = this.imagem.texture; f.canto.value = this.canto[0].texture; f.contato.value = +this.contato; f.perto.value = this.perto[0].texture; f.longe.value = this.longe[0].texture; f.forca.value = this.brilho ? .34 : 0; f.turbo.value = turbo; f.aspecto.value = w / h; this.passar(this.fim, null);
  }
}
