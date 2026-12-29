// Отражённый свет: объёмная сетка зондов вокруг игрока. Из каждого зонда лучи идут по карте высот города и собирают свет неба, солнечных стен и мостовой.
import * as THREE from 'three';
export const MOBILE = matchMedia('(pointer:coarse)').matches && !matchMedia('(pointer:fine)').matches; let U, renderer;
const NX = MOBILE ? 32 : 48, NY = MOBILE ? 7 : 10, NZ = NX, C = 2, DY = 1.8, W = NX * NY, H = NZ * 3;
const mk = () => new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
let A, B, mat, qs, cam, job = null, done = null, dirty = false; const sky = { zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, si: { value: 1 } }, org = { value: new THREE.Vector2() };
/** Вклад в материалы: излучённость, делённая на π, с направленностью (сферические гармоники первого порядка). */
export const GIF = `
uniform sampler2D uGI; uniform vec4 uGIo;
vec3 cGI(vec3 p,vec3 n,float hy,out float w){
  const vec3 D=vec3(${NX}.,${NY}.,${NZ}.); vec3 q=vec3((p.x+n.x*.9-uGIo.x)/${C}.-.5,(hy+n.y*.5-.5)/${DY},(p.z+n.z*.9-uGIo.y)/${C}.-.5);
  vec2 e=min(q.xz,D.xz-1.-q.xz); w=uGIo.w*smoothstep(0.,3.5,min(e.x,e.y)); if(w<=0.) return vec3(0.);
  q=clamp(q,vec3(0.),D-1.); float y0=min(floor(q.y),D.y-2.),fy=q.y-y0; vec2 u0=vec2(y0*D.x+q.x+.5,q.z+.5),S=vec2(${W}.,${H}.); vec4 k=vec4(1.,n);
  vec3 o; for(int c=0;c<3;c++){ vec2 u=u0+vec2(0.,float(c)*D.z); float a=dot(texture2D(uGI,u/S),k),b=dot(texture2D(uGI,(u+vec2(D.x,0.))/S),k); o[c]=max(mix(a,b,fy),0.); } return o; }`;
export function initGI(u_, r_) {
  U = u_; renderer = r_;
  A = mk(); B = mk(); cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); qs = new THREE.Scene();
  mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uTop: U.uTop, uShH: U.uShH, uGround: U.uGround, uWorld: U.uWorld, uSunC: U.uSunC, uSunD: U.uSunD, uAmbC: U.uAmbC, uNight: U.uNight, org, ...sky },
    vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `precision highp float; precision highp int; uniform sampler2D uTop,uShH,uGround; uniform vec4 uWorld; uniform vec2 org; uniform vec3 uSunC,uSunD,uAmbC,zen,hor,glow; uniform float si,uNight;
    vec2 wuv(vec2 p){return (p-uWorld.xy)/uWorld.zw;} float T(vec2 p){return texture2D(uTop,wuv(p)).r;} float G(vec2 p){return texture2D(uGround,((p-uWorld.xy)/4.+.5)/vec2(textureSize(uGround,0))).r;}
    const int M=${MOBILE ? 40 : 72}; const int ST=${MOBILE ? 13 : 16};
    void main(){
      ivec2 t=ivec2(gl_FragCoord.xy); int ch=t.y/${NZ},iz=t.y%${NZ},iy=t.x/${NX},ix=t.x%${NX}; vec3 p; p.xz=org+(vec2(ix,iz)+.5)*${C}.; float g=G(p.xz); p.y=g+.5+float(iy)*${DY};
      if(p.y<T(p.xz)+.05){ /* зонд внутри дома: сдвигаем к ближайшему открытому месту */ bool ok=false; for(int i=0;i<24&&!ok;i++){ float a=float(i%8)*.7854,r=1.1*float(i/8+1); vec2 q=p.xz+vec2(cos(a),sin(a))*r; if(p.y>T(q)+.1){p.xz=q;ok=true;} } if(!ok) p.y=T(p.xz)+.4; }
      float o=0.; vec3 o1=vec3(0.);
      for(int i=0;i<M;i++){ float y=1.-2.*(float(i)+.5)/float(M),r=sqrt(1.-y*y),a=float(i)*2.399963; vec3 d=vec3(cos(a)*r,y,sin(a)*r); float s=.45; vec3 q=p; bool hit=false; float pv=0.;
        for(int k=0;k<ST;k++){ q=p+d*s; if(q.y<T(q.xz)-.02){hit=true;break;} pv=s; s=s*1.30+.12; }
        vec3 L; if(!hit){ float up=max(d.y,0.),m=max(dot(d,uSunD),0.); L=d.y>-.02?(mix(hor,zen,pow(up,.48))*1.08+glow*pow(m,5.)*.35*(1.-up*.6))*si:vec3(.45,.40,.32)*(uAmbC*.6+uSunC*max(uSunD.y,0.)); }
        else { float b=s; for(int k=0;k<4;k++){ float m=(pv+b)*.5; q=p+d*m; if(q.y<T(q.xz)-.02) b=m; else pv=m; } q=p+d*pv; float gh=G(q.xz),tp=T(q.xz+d.xz*.4); vec3 n,al; 
          if(q.y-gh<.35&&tp-gh<.8){ n=vec3(0.,1.,0.); al=vec3(.50,.43,.33); } else if(tp-q.y<.5&&d.y<-.1){ n=vec3(0.,1.,0.); al=vec3(.52,.48,.42); } else { vec2 gr=vec2(T(q.xz+vec2(1.2,0.))-T(q.xz-vec2(1.2,0.)),T(q.xz+vec2(0.,1.2))-T(q.xz-vec2(0.,1.2))); n=length(gr)>.3?vec3(-normalize(gr).x,0.,-normalize(gr).y):-normalize(vec3(d.x,0.,d.z)+1e-4); if(dot(n,d)>0.) n=-n; al=vec3(.56,.46,.32); }
          float sh=smoothstep(-.4,.4,q.y+.25-texture2D(uShH,wuv(q.xz+n.xz*1.1)).r); float hh=clamp((q.y-gh)/9.,0.,1.); L=al*(uSunC*max(dot(n,uSunD),0.)*sh+uAmbC*(n.y>.5?.55:.28+.22*hh)); L+=al*vec3(1.,.66,.36)*uNight*exp(-max(q.y-gh,0.)*.35)*.35; }
        float v=ch==0?L.r:ch==1?L.g:L.b; o+=v; o1+=v*d; }
      gl_FragColor=vec4(o/float(M),o1*2./float(M)); }` });
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const m = new THREE.Mesh(tri, mat); m.frustumCulled = false; qs.add(m)
}
const PARTS = MOBILE ? 24 : 8;
function part(k, n) { const y0 = Math.floor(H * k / n), y1 = Math.floor(H * (k + 1) / n); B.scissorTest = true; B.scissor.set(0, y0, W, y1 - y0); const r = renderer.getRenderTarget(), sm = renderer.shadowMap.needsUpdate, ac = renderer.autoClear; renderer.shadowMap.needsUpdate = false; renderer.autoClear = false; renderer.setRenderTarget(B); renderer.render(qs, cam); renderer.setRenderTarget(r); renderer.autoClear = ac; renderer.shadowMap.needsUpdate = sm }
const start = (x, z) => { org.value.set(x, z); job = { x, z, k: 0 } }, swap = () => { [A, B] = [B, A]; U.uGI.value = A.texture; U.uGIo.value.set(job.x, job.z, 0, 1); done = job; job = null };
/** Небо сменилось: считаем заново. env — сила света неба в этой сцене. */
export function giSky(zen, hor, glow, si, soft) { sky.zen.value.copy(zen); sky.hor.value.copy(hor); sky.glow.value.copy(glow); for (const c of [sky.zen.value, sky.hor.value]) { const l = c.r * .3 + c.g * .59 + c.b * .11; c.r += (l - c.r) * .22; c.g += (l - c.g) * .22; c.b += (l - c.b) * .22 } sky.si.value = si; if (soft) dirty = true; else done = null }
export function updateGI(me, all) {
  if (!A) return; const s = 8, x = Math.round(me.x / s) * s - NX * C / 2, z = Math.round(me.z / s) * s - NZ * C / 2;
  if (all || !done || Math.abs(x - done.x) + Math.abs(z - done.z) > 60) { start(x, z); part(0, 1); swap(); return }
  if (!job && (dirty || x !== done.x || z !== done.z)) { dirty = false; start(x, z) } if (job) { part(job.k++, PARTS); if (job.k === PARTS) swap() }
}
/** Для ранней подготовки шейдера зондов (js/post.js). */
export const giPass = () => [qs, cam];
