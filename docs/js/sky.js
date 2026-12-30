// Небо: объёмные облака, звёзды, луна и ход времени от рассвета до ночи.
import * as THREE from 'three';
import { MOBILE } from './gi.js';
const C = h => new THREE.Color(h), R = Math.PI / 180;
/** Опорные часы суток. el и az: высота и азимут светила; g: цветокоррекция [тени, света, насыщенность, контраст]. Между ними всё меняется плавно. */
const KEYS = [
  { h: 4.6, el: 20, az: 150, sun: 0x8fa8d8, i: .20, zen: 0x040a18, hor: 0x1f2230, glow: 0x20202a, cl: 0x1d212e, env: .34, exp: 1.15, fog: 0x161a25, night: 1, up: 0, g: [[.90, .97, 1.14], [1.05, 1, .92], 1.08, .08] },
  { h: 5.35, el: 14, az: 158, sun: 0x8fa8d8, i: 0, zen: 0x1c315c, hor: 0x8c7f92, glow: 0x9c5a48, cl: 0x7a6a80, env: .46, exp: 1.02, fog: 0x565a74, night: .75, up: 0, g: [[.92, .97, 1.12], [1.04, 1, .95], 1.10, .10] },
  { h: 5.36, el: -1.2, az: 91, sun: 0xff8a50, i: 0, zen: 0x1c315c, hor: 0x8c7f92, glow: 0x9c5a48, cl: 0x7a6a80, env: .46, exp: 1.02, fog: 0x565a74, night: .75, up: 0, g: [[.92, .97, 1.12], [1.04, 1, .95], 1.10, .10] },
  { h: 6.1, el: 4, az: 96, sun: 0xffb27c, i: 2.3, zen: 0x456fae, hor: 0xf0d0b0, glow: 0xff9c60, cl: 0xffcfb4, env: .52, exp: .86, fog: 0xcabbb0, night: .12, up: .8, g: [[.94, .98, 1.08], [1.03, .998, .95], 1.04, .11] },
  { h: 8, el: 24, az: 112, sun: 0xffe6c0, i: 4.6, zen: 0x5590cf, hor: 0xdfe8ec, glow: 0xffd9a6, cl: 0xfff4e6, env: .60, exp: .82, fog: 0xd3dfe8, night: 0, up: 1, g: [[.96, .99, 1.05], [1.02, 1, .97], 1.04, .09] },
  { h: 12, el: 58, az: 180, sun: 0xfff8ea, i: 5.4, zen: 0x4582cc, hor: 0xd8e6f0, glow: 0xfff6e0, cl: 0xffffff, env: .62, exp: .75, fog: 0xcbdbe9, night: 0, up: 1, g: [[.975, .995, 1.035], [1.01, 1.002, .985], 1.04, .09] },
  { h: 15, el: 43, az: 232, sun: 0xfff3de, i: 5.2, zen: 0x4a88cf, hor: 0xdce7ee, glow: 0xfff0d0, cl: 0xffffff, env: .60, exp: .77, fog: 0xcddce8, night: 0, up: 1, g: [[.975, .995, 1.035], [1.01, 1.002, .985], 1.04, .09] },
  { h: 17.1, el: 13, az: 262, sun: 0xffc890, i: 5.0, zen: 0x4f86c8, hor: 0xf2dfba, glow: 0xffbc70, cl: 0xffe8d0, env: .55, exp: .80, fog: 0xcdc6bb, night: .12, up: 1, g: [[.95, .985, 1.075], [1.03, .998, .95], 1.03, .12] },
  { h: 17.9, el: 3.2, az: 268, sun: 0xffac74, i: 2.7, zen: 0x466a9e, hor: 0xf3c08e, glow: 0xff8c48, cl: 0xffc6a0, env: .50, exp: .88, fog: 0xb0a29c, night: .3, up: .8, g: [[.94, .98, 1.09], [1.035, .995, .95], 1.04, .12] },
  { h: 18.3, el: -1, az: 271, sun: 0xff7440, i: 0, zen: 0x2c4580, hor: 0xe08a70, glow: 0xf05a34, cl: 0xe88c80, env: .46, exp: .95, fog: 0x7f7494, night: .6, up: 0, g: [[.92, .96, 1.13], [1.05, .98, .92], 1.12, .13] },
  { h: 18.31, el: 12, az: 138, sun: 0x8fa8d8, i: 0, zen: 0x2c4580, hor: 0xe08a70, glow: 0xf05a34, cl: 0xe88c80, env: .46, exp: .95, fog: 0x7f7494, night: .6, up: 0, g: [[.92, .96, 1.13], [1.05, .98, .92], 1.12, .13] },
  { h: 18.65, el: 14, az: 141, sun: 0x8fa8d8, i: .10, zen: 0x1d3a6c, hor: 0x72707c, glow: 0xb0683c, cl: 0x484c60, env: .34, exp: 1.02, fog: 0x43465a, night: .85, up: 0, g: [[.92, .97, 1.12], [1.05, .99, .92], 1.10, .11] },
  { h: 19, el: 16, az: 144, sun: 0x8fa8d8, i: .22, zen: 0x0d1d40, hor: 0x3c4058, glow: 0x5a3a34, cl: 0x2c3044, env: .34, exp: 1.12, fog: 0x262b3b, night: .95, up: 0, g: [[.90, .97, 1.14], [1.05, 1, .92], 1.10, .09] },
  { h: 20, el: 20, az: 150, sun: 0x8fa8d8, i: .20, zen: 0x040a18, hor: 0x1f2230, glow: 0x20202a, cl: 0x1d212e, env: .34, exp: 1.15, fog: 0x161a25, night: 1, up: 0, g: [[.90, .97, 1.14], [1.05, 1, .92], 1.08, .08] }
];
for (const k of KEYS) for (const c of ['sun', 'zen', 'hor', 'glow', 'cl', 'fog']) k[c] = C(k[c]);
const mix = (a, b, k) => a + (b - a) * k;
/** Свет и цвета неба в любой час, от 0 до 24. */
export function hourLight(h) {
  h = (h % 24 + 24) % 24; const n = KEYS.length, dark = h < KEYS[0].h || h >= KEYS[n - 1].h; let i = 0; if (!dark) while (KEYS[i + 1].h <= h) i++;
  const a = dark ? KEYS[n - 1] : KEYS[i], b = dark ? a : KEYS[i + 1]; let k = dark ? 0 : (h - a.h) / (b.h - a.h); const o = { h }; for (const f of ['el', 'az', 'i', 'env', 'exp', 'night', 'up']) o[f] = mix(a[f], b[f], k);
  for (const f of ['sun', 'zen', 'hor', 'glow', 'cl', 'fog']) o[f] = a[f].clone().lerp(b[f], k); o.g = a.g.map((v, j) => Array.isArray(v) ? v.map((q, m) => mix(q, b.g[j][m], k)) : mix(v, b.g[j], k)); return o
}
export const HOURS = { morning: 8, day: 15, gold: 17.1, night: 20 };
export const partOf = h => h >= 5.4 && h < 10.5 ? 'morning' : h >= 10.5 && h < 16.3 ? 'day' : h >= 16.3 && h < 18.45 ? 'gold' : 'night';

// ---------- облака
/** Случайное число для клетки шума. Считается в целых числах: дробная формула на видеокартах телефонов давала у соседних клеток разные значения, и небо шло плитками. */
export const IH = `float ih(ivec2 p){uvec2 q=uvec2(p)*uvec2(1597334673u,3812015801u);uint n=(q.x^q.y)*1597334673u;n^=n>>15;return float(n>>8)/16777216.;}
float in2(vec2 p){vec2 b=floor(p),f=p-b;ivec2 i=ivec2(b);f=f*f*(3.-2.*f);return mix(mix(ih(i),ih(i+ivec2(1,0)),f.x),mix(ih(i+ivec2(0,1)),ih(i+ivec2(1,1)),f.x),f.y);}`;
/** Где стоят облака. Одна формула и для неба, и для их теней на городе. uCld: сдвиг ветром (x, z), порог, сила тени. */
export const COVER = `${IH}
float cloudW(vec2 p){ p=(p-uCld.xy)/2100.+50.; float n=in2(p)*.52+in2(p*2.17+17.)*.32+in2(p*4.9+5.)*.16; return smoothstep(uCld.z,uCld.z+.26,n); }`;
export const cld = { value: new THREE.Vector4(0, 0, .555, .72) };
const LOW = 1500, TOP = 2450, W = MOBILE ? 1024 : 2048, H = MOBILE ? 288 : 512, PARTS = MOBILE ? 72 : 96;
let A, B, P, qs, cam, mat, part = 0, renderer, fresh = true;
const seed = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
function noise3() { // R: мягкий шум, G: клубы (ячейки Вороного), куб повторяется без швов
  const N = 32, d = new Uint8Array(N * N * N * 2), r = seed(5), G = 5, F = Array.from({ length: G * G * G }, () => [r(), r(), r()]); let o = 0;
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const p = [x / N * G, y / N * G, z / N * G], c = p.map(Math.floor); let m = 9; for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const f = F[(c[0] + i + G) % G + (c[1] + j + G) % G * G + (c[2] + k + G) % G * G * G], q = (c[0] + i + f[0] - p[0]) ** 2 + (c[1] + j + f[1] - p[1]) ** 2 + (c[2] + k + f[2] - p[2]) ** 2; if (q < m) m = q } d[o++] = r() * 255; d[o++] = 255 * (1 - Math.min(1, Math.sqrt(m))) }
  const t = new THREE.Data3DTexture(d, N, N, N); t.format = THREE.RGFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t
}
const mk = () => { const t = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }); t.texture.wrapS = THREE.RepeatWrapping; return t };
const now = { sd: new THREE.Vector3(0, 1, 0), sun: C(0xffffff), zen: C(0), hor: C(0), at: new THREE.Vector2(), amt: 1 };
export const skyU = { cA: { value: null }, cB: { value: null }, cK: { value: 1 }, md: { value: new THREE.Vector3(.4, .5, .76).normalize() }, mo: { value: 0 }, rot: { value: 0 }, pa: { value: .001 } };
function initClouds() {
  P = mk(); A = mk(); B = mk(); cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); qs = new THREE.Scene();
  mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { n3: { value: noise3() }, uCld: { value: new THREE.Vector4() }, sd: { value: new THREE.Vector3() }, sun: { value: C(0) }, zen: { value: C(0) }, hor: { value: C(0) }, at: { value: new THREE.Vector2() }, jt: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `precision highp float; precision highp sampler3D; varying vec2 v; uniform sampler3D n3; uniform vec4 uCld; uniform vec3 sd,sun,zen,hor; uniform vec2 at; uniform float jt; ${COVER}
    const float ER=6371000.,LO=${LOW}.,HI=${TOP}.;
    float shell(vec3 d,float h){ float b=ER*d.y; return -b+sqrt(b*b+2.*ER*h+h*h); }
    float den(vec3 p,float w,bool fine){ float h=(p.y-LO)/(HI-LO); if(h<0.||h>1.||w<.01) return 0.; float top=.22+.78*w; float b=w*smoothstep(0.,.09,h)*(1.-smoothstep(top*.45,top,h)); vec3 q=p-vec3(uCld.x,0.,uCld.y); float e=texture(n3,q/vec3(2300.,1500.,2300.)).g*.55+texture(n3,q/vec3(950.,700.,950.)+.3).g*.45; float d=b*1.3-(1.-e)*.80; if(d<=0.) return 0.; if(fine){ float f=texture(n3,q/390.+.7).g*.6+texture(n3,q/150.).g*.4; d-=(1.-f)*.52*(1.-smoothstep(.05,.75,d)); } return max(d,0.); }
    float hg(float m,float g){ return (1.-g*g)/pow(1.+g*g-2.*g*m,1.5)*.0796; }
    void main(){ float a=v.x*6.2831853,e=v.y*v.y*1.5707963; vec3 d=vec3(sin(a)*cos(e),sin(e),cos(a)*cos(e)); float m=dot(d,sd);
      float t0=shell(d,LO),t1=min(shell(d,HI),t0+7000.); const int N=${MOBILE ? 40 : 64}; float st=(t1-t0)/float(N),j=fract(52.9829*fract(dot(gl_FragCoord.xy+jt,vec2(.06711,.00584)))); float t=t0+st*j; float T=1.; vec3 L=vec3(0.); float ph=mix(hg(m,-.15),hg(m,.72),.55)*9.+.42;
      if(t0<90000.) for(int i=0;i<N;i++){ vec3 p=d*t; float r=length(p.xz); p.y+=r*r/(2.*ER); p.xz+=at; float w=cloudW(p.xz); float q=den(p,w,true);
        if(q>0.){ float o=0.,s=70.; vec3 z=p; for(int k=0;k<${MOBILE ? 4 : 6};k++){ z+=sd*s; o+=den(z,cloudW(z.xz),false)*s; s*=1.55; } float h=clamp((p.y-LO)/(HI-LO),0.,1.); float sh=exp(-o*.009)*.72+exp(-o*.0022)*.28; float pw=1.-.55*exp(-q*9.); vec3 c=sun*sh*pw*ph+mix(hor*.62,zen*.55+hor*.45,h)*(.45+.55*h); float x=exp(-q*.021*st); L+=c*T*(1.-x); T*=x; if(T<.015) break; } t+=st; }
      float fade=exp(-t0/24000.)*smoothstep(.0,.05,e); vec3 col=L*fade; float A=1.-(1.-T)*fade;
      { /* перистые облака высоко над остальными */ float tc=shell(d,8200.); vec2 p=(d.xz*tc+at-uCld.xy*1.7)/vec2(5200.,2300.); p.x+=in2(p*.7)*1.6; float f=0.,k=.5; vec2 q=p; for(int i=0;i<5;i++){ f+=k*in2(q); q=mat2(1.6,1.2,-1.2,1.6)*q+3.1; k*=.5; } float c=smoothstep(.50,.86,f)*.42*smoothstep(.02,.35,e)*smoothstep(.35,.65,in2(p*.31+9.)); col+=A*c*(sun*(.55+1.1*pow(max(m,0.),6.))*.62+hor*.35); A*=1.-c; }
      gl_FragColor=vec4(max(col,0.),clamp(A,0.,1.)); }` });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); const q = new THREE.Mesh(g, mat); q.frustumCulled = false; qs.add(q)
}
function strip(k, n) {
  if (!k) { const u = mat.uniforms; u.uCld.value.copy(cld.value); u.sd.value.copy(now.sd); u.sun.value.copy(now.sun); u.zen.value.copy(now.zen); u.hor.value.copy(now.hor); u.at.value.copy(now.at); u.jt.value = (u.jt.value + 5.588) % 640 }
  const y0 = Math.floor(H * k / n), y1 = Math.floor(H * (k + 1) / n), r = renderer.getRenderTarget(), sm = renderer.shadowMap.needsUpdate, ac = renderer.autoClear; P.scissorTest = true; P.scissor.set(0, y0, W, y1 - y0); renderer.shadowMap.needsUpdate = false; renderer.autoClear = false; renderer.setRenderTarget(P); renderer.render(qs, cam); renderer.setRenderTarget(r); renderer.autoClear = ac; renderer.shadowMap.needsUpdate = sm
}
const turn = () => { [A, B, P] = [B, P, A]; skyU.cA.value = A.texture; skyU.cB.value = B.texture };
/** Запоминает цвета для следующего прохода облаков. */
export function cloudLight(sd, t, over) { now.sd.copy(sd); now.sun.copy(t.cl).multiplyScalar(1.02); now.zen.copy(t.zen); now.hor.copy(t.hor); cld.value.w = over ? 0 : .72 * t.up }
/** Небо считается по узкой полосе за кадр: объёмные облака почти ничего не стоят. all: сразу целиком, когда время сменили рывком. */
export function stepClouds(r, dt, x, z, all) {
  renderer = r; if (!mat) initClouds(); cld.value.x += dt * 7; cld.value.y += dt * 2.6; now.at.set(x, z);
  if (all || fresh) { fresh = false; strip(0, 1); turn(); strip(0, 1); turn(); part = 0; skyU.cK.value = 1; return }
  strip(part++, PARTS); skyU.cK.value = part / PARTS; if (part === PARTS) { part = 0; turn(); skyU.cK.value = 0 }
}
/** Шейдер небесного купола. */
export const SKYF = `varying vec3 d;uniform vec3 sd,zen,hor,glow,cl,md;uniform float disc,night,t,ov,cK,mo,rot,pa; uniform sampler2D cA,cB;
    ${IH}
    float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*in2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.;a*=.5;}return s;}
    vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
    /* звёзды: точки в клетках пространства, размер всегда около точки экрана, яркие встречаются редко */
    vec3 stars(vec3 v,float s,float keep,float gain){ vec3 g=v*s,b=floor(g),o=vec3(0.); for(int i=0;i<8;i++){ vec3 c=b+vec3(i&1,(i>>1)&1,(i>>2)&1)-step(fract(g),vec3(.5)); vec3 r=h3(c); if(r.z>keep) continue; vec3 q=c+.2+.6*h3(c+17.); float l=length(q); if(abs(l-s)>.5) continue; float a=length(v-q/l); float m=r.z/keep; float lum=gain*(.05+.95*pow(1.-m,6.)); float w=pa*(.62+.5*lum); float tw=.82+.18*sin(t*(2.+r.x*4.)+r.y*40.); o+=mix(vec3(.72,.83,1.),vec3(1.,.86,.68),r.x*r.x)*lum*tw*exp(-a*a/(w*w)); } return o; }
    void main(){vec3 v=normalize(d);float y=max(v.y,0.);float m=max(dot(v,sd),0.);
      vec3 c=mix(hor,zen,pow(y,mix(.48,.34,1.-smoothstep(.06,.42,abs(sd.y))))); float low=exp(-y*7.); vec2 az=normalize(v.xz+1e-5),as=normalize(sd.xz+1e-5); float near=dot(az,as)*.5+.5;
      float sunset=1.-smoothstep(.06,.42,abs(sd.y)); sunset*=1.-smoothstep(.55,.95,night); /* у горизонта небо разное: у солнца горит, напротив розово-сиреневый пояс над синей тенью Земли */
      c=mix(c,mix(vec3(.46,.42,.62)*dot(hor,vec3(.36)),vec3(.86,.56,.62)*dot(hor,vec3(.40)),smoothstep(.03,.16,y)),sunset*(1.-near)*(1.-smoothstep(.12,.42,y))*.75); c+=glow*low*near*near*sunset*.30;
      c+=glow*(pow(m,5.)*.30*(1.-y*.6)+pow(m,60.)*.5+pow(m,900.)*1.2*disc);
      if(night>.35&&ov<.5&&v.y>0.){ vec3 ax=vec3(0.,.5266,-.8501); float cr=cos(rot),sr=sin(rot); vec3 w=v*cr+cross(ax,v)*sr+ax*dot(ax,v)*(1.-cr); float ho=smoothstep(.02,.35,v.y)*smoothstep(.35,.95,night); float mw=exp(-pow(dot(w,normalize(vec3(.52,.36,.77)))*3.6,2.)); float du=fb(w.xy*4.+w.z*3.); vec3 s=stars(w,34.,.30,1.5)+stars(w,96.,.22,.42)+stars(w,150.,.10+.5*mw,.20); c+=(s+vec3(.50,.56,.78)*mw*smoothstep(.25,.8,du)*.045)*ho*(1.-mo*.25); }
      vec2 q=vec2(atan(v.x,v.z)*.15915494,sqrt(asin(clamp(v.y,0.,1.))*.63661977)); vec2 px=vec2(.5)/vec2(textureSize(cA,0)); vec4 k=vec4(0.); for(int i=0;i<4;i++){ vec2 o=q+px*vec2(i&1,(i>>1)&1)*2.4-px*1.2; k+=mix(texture2D(cA,o),texture2D(cB,o),cK)*.25; } k=mix(vec4(0.,0.,0.,1.),k,smoothstep(0.,.03,v.y)*(1.-ov));
      if(mo>.001){ /* луна: диск с морями и мягкое сияние */ float a=length(v-md),R=.0125; float ds=1.-smoothstep(R-pa,R+pa*.5,a); vec3 u=normalize(cross(md,vec3(0.,1.,0.))); vec2 e=vec2(dot(v,u),dot(v,cross(u,md)))/R; float ma=smoothstep(.38,.72,fb(e*1.35+3.)); float lim=sqrt(max(0.,1.-dot(e,e))); float phs=smoothstep(-.25,.35,e.x*.72+lim*.75); c=mix(c,vec3(1.,.97,.90)*(1.25-.55*ma)*(.35+.65*lim)*mix(.05,1.,phs),ds*mo); c+=vec3(.55,.62,.80)*(exp(-a*26.)*.16+exp(-a*7.)*.045)*mo*(1.-ds); }
      c+=vec3(1.,.93,.8)*(glow*.6+.4)*smoothstep(.99985,.99993,m)*40.*disc*(1.-ov)*smoothstep(-.03,.02,sd.y);
      c*=1.+.38*smoothstep(0.,.55,sd.y)*(1.-night)*(1.-ov); /* в ясный день небо ярче камня */
      c=c*k.a+k.rgb*(1.+.15*smoothstep(0.,.55,sd.y)*(1.-night));
      if(ov>0.){ vec2 p=v.xz/(v.y+.12)*1.15+t*.002; float a=fb(p),b=fb(p+sd.xz*.16); float f=smoothstep(.0,.3,v.y)*(.55+.45*smoothstep(.3,.6,a)); c=mix(c,cl*(1.02+clamp((a-b)*2.6,-.34,.42)),f*.85*(1.-night*.5)*ov); }
      if(v.y<0.)c=mix(c,hor*.55,smoothstep(0.,-.12,v.y));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
/** Для ранней подготовки шейдера облаков (js/post.js). */
export const cloudPass = r => { renderer = r; if (!mat) initClouds(); return [qs, cam] };
