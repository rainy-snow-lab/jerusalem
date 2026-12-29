// Обработка кадра: HDR, сглаживание, затенение в углах, свечение, лучи солнца, привыкание глаза, плёночная цветокоррекция.
import { rest, breathe } from './net.js';
import { THREE, Q, U, renderer, scene, sunDir, sky } from './core.js';
import { cloudPass } from './sky.js';
import { giPass } from './gi.js';
const V = `varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), qs = new THREE.Scene(), tri = new THREE.BufferGeometry();
tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
const quad = new THREE.Mesh(tri); quad.frustumCulled = false; qs.add(quad);
const mk = (f, u) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: `precision highp float; varying vec2 v;\n` + f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
const T = () => ({ value: null }), V2 = () => ({ value: new THREE.Vector2() });
const down = mk(`uniform sampler2D t; uniform vec2 px; uniform float first;
  vec3 s(vec2 o){vec3 c=clamp(texture2D(t,v+o*px).rgb,0.,24.); if(first>.5)c*=1./(1.+max(c.r,max(c.g,c.b))*.25); return c;}
  void main(){vec3 c=s(vec2(0.))*.125+(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125+(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.)))*.0625+(s(vec2(-2.,-2.))+s(vec2(2.,-2.))+s(vec2(-2.,2.))+s(vec2(2.,2.)))*.03125; gl_FragColor=vec4(max(c,0.),1.);}`, { t: T(), px: V2(), first: { value: 0 } });
const up = mk(`uniform sampler2D t,b; uniform vec2 px; uniform float k;
  void main(){vec3 c=texture2D(t,v).rgb*4.; c+=(texture2D(t,v+px*vec2(1.,0.)).rgb+texture2D(t,v-px*vec2(1.,0.)).rgb+texture2D(t,v+px*vec2(0.,1.)).rgb+texture2D(t,v-px*vec2(0.,1.)).rgb)*2.; c+=texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+px*vec2(1.,-1.)).rgb+texture2D(t,v+px*vec2(-1.,1.)).rgb; gl_FragColor=vec4(mix(texture2D(b,v).rgb,c/16.,k),1.);}`, { t: T(), b: T(), px: V2(), k: { value: .55 } });
const lumM = mk(`uniform sampler2D t,p; uniform float k; void main(){float s=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec2 q=vec2(float(i)+.5,float(j)+.5)/4.;vec3 c=texture2D(t,q).rgb;s+=log(max(dot(c,vec3(.25,.65,.1)),.004));} s=exp(s/16.); float o=texture2D(p,vec2(.5)).r; gl_FragColor=vec4(o>0.?mix(o,s,k):s,0.,0.,1.);}`, { t: T(), p: T(), k: { value: .05 } });
const aoM = mk(`uniform sampler2D d; uniform vec2 px; uniform vec4 pj; uniform mat4 pm; uniform float fr;
  float lz(float z){return pj.z/(z*pj.w-pj.w+1.);} 
  float Z(vec2 u){float n=texture2D(d,u).r*2.-1.;return pm[3][2]/(n+pm[2][2]);}
  vec3 P(vec2 u){float z=Z(u);return vec3((u*2.-1.)*pj.xy*z,-z);}
  void main(){ float dd=texture2D(d,v).r; if(dd>=.99999){gl_FragColor=vec4(1.,1.,0.,1.);return;}
    vec3 p=P(v); vec3 a=P(v+vec2(px.x,0.))-p,b=p-P(v-vec2(px.x,0.)),c=P(v+vec2(0.,px.y))-p,e=p-P(v-vec2(0.,px.y)); vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
    float ph=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.283; float z=-p.z; float R=.75; float rs=min(R/(z*pj.y)*.5,.16); float o=0.;
    for(int i=0;i<12;i++){float k=(float(i)+.5)/12.; float an=ph+float(i)*2.39996; vec2 u=v+vec2(cos(an)*pj.y/pj.x,sin(an))*rs*k; vec3 q=P(u)-p; float l=dot(q,q); float f=max(0.,1.-l/(R*R)); o+=max(0.,dot(q,n)-.012*z*.12-.015)/sqrt(l+1e-4)*f; }
    float ao=clamp(1.-o/12.*2.6,0.,1.); ao=mix(ao,1.,smoothstep(40.,90.,z)); gl_FragColor=vec4(ao,z/200.,0.,1.);}`, { d: T(), px: V2(), pj: { value: new THREE.Vector4() }, pm: { value: new THREE.Matrix4() }, fr: { value: 0 } });
const blM = mk(`uniform sampler2D t; uniform vec2 px; void main(){vec2 c=texture2D(t,v).rg; float s=0.,w=0.; for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){vec2 q=texture2D(t,v+vec2(float(i),float(j))*px).rg; float k=exp(-abs(q.y-c.y)*200./(.05+c.y*8.)); s+=q.x*k;w+=k;} gl_FragColor=vec4(s/w,c.y,0.,1.);}`, { t: T(), px: V2() });
const rayM = mk(`uniform sampler2D t; uniform vec2 s; uniform float asp; void main(){vec2 d=(s-v); float l=length(d*vec2(asp,1.)); d*=min(1.,.55/max(l,.001))/20.; float j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))); vec3 c=vec3(0.);vec2 p=v+d*j;float w=1.; for(int i=0;i<20;i++){vec3 q=texture2D(t,clamp(p,.002,.998)).rgb; float m=max(0.,dot(q,vec3(.33))-1.1); c+=q/(1.+dot(q,vec3(.33)))*min(m,3.)*w; w*=.94;p+=d;} gl_FragColor=vec4(c/20.*smoothstep(1.3,.0,l),1.);}`, { t: T(), s: V2(), asp: { value: 1 } });
const post0 = new THREE.Vector2(.5, .47);
// Глубина резкости: фокус как у глаза, на том, что в центре кадра.
const LZ = 'uniform sampler2D d; uniform mat4 pm; float Z(vec2 u){float n=texture2D(d,u).r*2.-1.;return pm[3][2]/(n+pm[2][2]);}';
const foM = mk(LZ + `uniform sampler2D p; uniform float k; uniform vec2 fp; void main(){ float z=0.,w=0.; for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){ vec2 o=vec2(float(i),float(j))*.018; float g=exp(-dot(o,o)*900.); z+=g/clamp(Z(fp+o),.4,400.); w+=g; } z=z/w; float o=texture2D(p,vec2(.5)).r; gl_FragColor=vec4(o>0.?mix(o,z,k):z,0.,0.,1.); }`, { d: T(), pm: { value: new THREE.Matrix4() }, p: T(), k: { value: .1 }, fp: { value: post0 } });
const dofM = mk(LZ + `uniform sampler2D t,fo; uniform vec2 px; uniform float R; uniform vec3 nf,ff; uniform float cnt; float C(vec2 u,float f){ float z=Z(u); float q=1./max(z,.2)-f; return q>0.?clamp((q-nf.x)*nf.y,0.,nf.z):clamp((q+ff.x)*ff.y,-ff.z,0.); }
  void main(){ float f=texture2D(fo,vec2(.5)).r; float c0=C(v,f); vec3 a=texture2D(t,v).rgb; float ph=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.283; vec3 s=a; float w=1.; for(int i=0;i<72;i++){ if(float(i)>=cnt) break; float r=sqrt((float(i)+.5)/cnt),an=ph+float(i)*2.39996; vec2 u=v+vec2(cos(an),sin(an))*r*R*px; float c=C(u,f); float m=smoothstep(r-.25,r+.05,c>c0+.04?abs(c)*step(0.,c):min(abs(c),abs(c0))); vec3 q=min(texture2D(t,u).rgb,vec3(30.)); s+=q*m; w+=m; } gl_FragColor=vec4(s/w,1.); }`, { d: T(), pm: foM.uniforms.pm, t: T(), fo: T(), px: V2(), R: { value: 9 }, nf: { value: new THREE.Vector3(.9, .55, .7) }, ff: { value: new THREE.Vector3(.24, 1.35, .6) }, cnt: { value: 20 } });
// Смаз при повороте и движении камеры.
const mbM = mk(`uniform sampler2D t,d; uniform mat4 ip,pv; uniform float useD,k; void main(){ vec4 h=vec4(v*2.-1.,useD>.5?texture2D(d,v).r*2.-1.:.9995,1.); vec4 w=ip*h; w/=w.w; vec4 q=pv*w; vec2 ve=(h.xy-q.xy/max(q.w,1e-4))*.5*k; float l=length(ve); ve*=min(1.,.045/max(l,1e-5)); float j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5; vec3 c=vec3(0.); for(int i=0;i<8;i++) c+=texture2D(t,clamp(v-ve*((float(i)+.5+j)/8.-.5),.001,.999)).rgb; gl_FragColor=vec4(c/8.,1.); }`, { t: T(), d: T(), ip: { value: new THREE.Matrix4() }, pv: { value: new THREE.Matrix4() }, useD: { value: 0 }, k: { value: .5 } });
const out = mk(`uniform sampler2D t,bl,ao,ray,lm,sm; uniform vec2 px,sp; uniform float exp_,useAO,useRay,night,time,ca,fl,asp,rn,sat,con; uniform vec3 wb,shT,hiT;
  float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  vec2 drops(vec2 u){ vec2 o=vec2(0.); for(int k=0;k<2;k++){ float sc=k==0?7.:13.; vec2 g=u*vec2(asp,1.)*sc; vec2 id=floor(g); float r=hh(id+float(k)*31.); float tt=time*.11+r*9.; float n=floor(tt); float r2=hh(id+n*1.7+float(k)*9.); if(r2>.09) continue; vec2 c=vec2(hh(id+n+3.),hh(id+n+8.))*.5+.25; float age=fract(tt); vec2 q=fract(g)-c+vec2(0.,age*age*.2); q.y*=.86; float R=mix(.10,.20,r)*smoothstep(0.,.02,age); float l=length(q); float m=smoothstep(R,R*.72,l)*(1.-smoothstep(.7,1.,age)); o-=q/sc*m*.9; } return o; }
  float disk(vec2 p,vec2 c,float r,float s){return smoothstep(r,r*s,length(p-c));}
  vec3 flare(vec2 u){ vec2 a=(sp-.5)*vec2(asp,1.),p=(u-.5)*vec2(asp,1.); vec3 c=vec3(0.); float l=length(p-a); c+=vec3(1.,.82,.55)*exp(-l*5.)*.16; c+=vec3(1.,.7,.4)*exp(-abs(p.y-a.y)*90.)*exp(-abs(p.x-a.x)*2.6)*.11; float an=atan(p.y-a.y,p.x-a.x); c+=vec3(1.,.86,.66)*pow(.5+.5*sin(an*7.+sin(an*3.)*2.),12.)*exp(-l*8.)*.14;
    c+=vec3(.30,.55,.36)*disk(p,-a*.42,.055,.75)*.030; c+=vec3(.62,.34,.16)*disk(p,-a*.78,.12,.86)*.020; c+=vec3(.20,.34,.62)*disk(p,-a*1.25,.20,.9)*.014; c+=vec3(.7,.5,.2)*disk(p,a*.38,.03,.6)*.04; float rg=length(p+a*.9); c+=vec3(smoothstep(.02,.0,abs(rg-.40)),smoothstep(.02,.0,abs(rg-.415)),smoothstep(.02,.0,abs(rg-.43)))*.014; return c; }
  float L(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
  vec3 tm(vec3 x){ // мягкая кривая: линейная середина, плавные света и тени
    const float P=1.,a=1.02,m=.24,l=.42,c=1.22,b=0.; float l0=(P-m)*l/a; float S0=m+l0,S1=m+a*l0; float C2=a*P/(P-S1); vec3 w0=1.-smoothstep(0.,m,x),w2=step(m+l0,x),w1=1.-w0-w2; vec3 Tt=m*pow(max(x,0.)/m,vec3(c))+b,S=P-(P-S1)*exp(-C2*(x-S0)/P),Li=m+a*(x-m); return Tt*w0+Li*w1+S*w2; }
  void main(){
    vec2 v0=v; vec2 v=v0; if(rn>.01) v+=drops(v0)*rn; vec2 qv=v-.5; vec3 c=texture2D(t,v).rgb; if(ca>0.){ vec2 o=qv*dot(qv,qv)*ca; c.r=texture2D(t,v+o).r; c.b=texture2D(t,v-o).b; } vec3 n=texture2D(t,v+vec2(0.,px.y)).rgb,s=texture2D(t,v-vec2(0.,px.y)).rgb,e=texture2D(t,v+vec2(px.x,0.)).rgb,w=texture2D(t,v-vec2(px.x,0.)).rgb;
    float lc=L(c),mn=min(lc,min(min(L(n),L(s)),min(L(e),L(w)))),mx=max(lc,max(max(L(n),L(s)),max(L(e),L(w)))); float am=sqrt(clamp(min(mn,2.-min(mx,2.))/max(mx,1e-3),0.,1.))*-.13; c=max((c+(n+s+e+w)*am)/(1.+4.*am),0.);
    if(useAO>.5){float a=texture2D(ao,v).r; c*=mix(vec3(a),vec3(1.),clamp(lc*.12+vec3(.10,.04,0.),0.,1.));}
    c=mix(c,texture2D(bl,v).rgb*1.25,mix(.055,.11,night)); if(useRay>.0)c+=texture2D(ray,v).rgb*wb*useRay;
    if(fl>0.){ vec3 sv=texture2D(sm,clamp(sp,.01,.99)).rgb; c+=flare(v)*wb*fl*smoothstep(4.,14.,dot(sv,vec3(.33)))*9.; } float A=texture2D(lm,vec2(.5)).r; float ad=clamp(pow(mix(.42,.10,night)/max(A,.01),.47),.72,1.9); c*=exp_*ad;
    c*=wb; float l=L(c); c=max(mix(vec3(l),c,sat),0.); c=tm(c); c=mix(c,c*c*(3.-2.*c),con); l=L(c); c*=mix(shT,vec3(1.),smoothstep(0.,.42,l))*mix(vec3(1.),hiT,smoothstep(.45,.95,l)); 
    c*=1.-dot(qv,qv)*.46; c=clamp(c,0.,1.); c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
    c+=(fract(52.9829*fract(dot(gl_FragCoord.xy+time*61.,vec2(.06711,.00584))))-.5)*(1.6/255.+.012*(1.-l)*.5); gl_FragColor=vec4(c,1.);}`, { t: T(), bl: T(), ao: T(), ray: T(), lm: T(), sm: T(), px: V2(), sp: V2(), ca: { value: .02 }, fl: { value: 0 }, asp: { value: 1 }, rn: { value: 0 }, sat: { value: 1.1 }, con: { value: 0 }, shT: { value: new THREE.Vector3(.98, .994, 1.03) }, hiT: { value: new THREE.Vector3(1, 1, 1) }, exp_: { value: 1 }, useAO: { value: 0 }, useRay: { value: 0 }, night: U.uNight, time: U.uTime, wb: { value: new THREE.Color(1, 1, 1) } });
/* Отражения в мокрой мостовой: луч идёт по картинке кадра. Где мокро, сказано в альфе. */
const ssrM = mk(`uniform sampler2D t,d; uniform mat4 pm,ip; uniform vec3 up; uniform float time; vec3 P(vec2 u){ vec4 h=ip*vec4(u*2.-1.,texture2D(d,u).r*2.-1.,1.); return h.xyz/h.w; } vec2 S(vec3 p){ vec4 h=pm*vec4(p,1.); return h.xy/h.w*.5+.5; }
  void main(){ float k=1.-texture2D(t,v).a; if(k<.03){ gl_FragColor=vec4(0.); return; } vec3 p=P(v),V=normalize(p); float j=fract(52.9829*fract(dot(gl_FragCoord.xy+time*37.,vec2(.06711,.00584)))); vec3 N=normalize(up+(1.-k)*.035*vec3(j-.5,0.,fract(j*7.3)-.5)); float nv=max(dot(-V,N),0.); vec3 R=reflect(V,N); float s=.12*(1.+j*.5),q=0.; vec2 u=v; bool hit=false;
    for(int i=0;i<${Q.mobile ? 16 : 34};i++){ vec3 r=p+R*s; if(r.z>-.1) break; u=S(r); if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) break; float z=P(u).z,g=z-r.z; if(g>.02&&g<.25+s*${Q.mobile ? '.45' : '.22'}){ hit=true; break; } q=s; s=s*${Q.mobile ? '1.42' : '1.17'}+.03; }
    if(!hit){ gl_FragColor=vec4(0.); return; } float a=q,b=s; for(int i=0;i<5;i++){ float m=(a+b)*.5; vec3 r=p+R*m; vec2 w=S(r); if(P(w).z>r.z+.01) b=m; else a=m; u=w; }
    vec3 c=min(texture2D(t,u).rgb,vec3(9.)); vec2 e=smoothstep(vec2(0.),vec2(.10,.12),min(u,1.-u)); float f=.05+.95*pow(1.-nv,3.2); float al=clamp(f*1.25,0.,.92)*smoothstep(.03,.75,k)*e.x*e.y*(1.-smoothstep(25.,60.,s)); gl_FragColor=vec4(c*al,al); }`, { t: T(), d: T(), pm: { value: new THREE.Matrix4() }, ip: { value: new THREE.Matrix4() }, up: { value: new THREE.Vector3() }, time: U.uTime });
const wetM = mk(`uniform sampler2D t,r; uniform vec2 px; void main(){ vec4 c=texture2D(t,v); if(c.a<.97){ vec4 s=texture2D(r,v)*.28; s+=(texture2D(r,v+px*vec2(0.,1.5))+texture2D(r,v-px*vec2(0.,1.5)))*.18+(texture2D(r,v+px*vec2(1.2,0.))+texture2D(r,v-px*vec2(1.2,0.)))*.10+(texture2D(r,v+px*vec2(0.,3.5))+texture2D(r,v-px*vec2(0.,3.5)))*.08; c.rgb=c.rgb*(1.-s.a)+s.rgb; } gl_FragColor=vec4(c.rgb,1.); }`, { t: T(), r: T(), px: V2() });
let refl = null, wetT = null; const uv3 = new THREE.Vector3();
let main = null, mips = [], ups = [], ao = null, ao2 = null, ray = null, tmp = null, tmp2 = null, foc = [], lum = [], W = 0, H = 0, ok = null, snap = true, cut = true; const vp = new THREE.Matrix4(), pvp = new THREE.Matrix4();
/** Цветокоррекция [тени, света, насыщенность, контраст], значения по часам в js/sky.js. */
export const gradeSet = g => { const o = out.uniforms; o.shT.value.fromArray(g[0]); o.hiT.value.fromArray(g[1]); o.sat.value = g[2]; o.con.value = g[3] };
export const post = { ssr: true, focus: post0, lensK: null, dof: true, mb: true, lens: true, rain: 0, flash: 0, depth: false, ao: true, wb: out.uniforms.wb.value, on: true, reset() { snap = cut = true }, steady() { cut = true } };
const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
const needD = () => !Q.mobile && (post.ao || post.dof) || post.depth || wetOn();
const wetOn = () => post.ssr && U.uWet.value > .05;
function alloc(w, h) {
  for (const r of [main, ao, ao2, ray, ...mips, ...ups, ...(lum.length ? [] : [])]) r?.dispose(); W = w; H = h; const aoOn = post.ao && !Q.mobile, dep = needD(); tmp?.dispose(); tmp2?.dispose(); tmp = tmp2 = null; refl?.dispose(); wetT?.dispose(); refl = wetT = null;
  main = rt(w, h, { depthBuffer: true, samples: Q.mobile ? 2 : 4 }); if (dep) { main.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }
  mips = []; ups = []; const n = Q.mobile ? 5 : 6; for (let i = 1; i <= n; i++) { mips.push(rt(w >> i, h >> i)); if (i < n) ups.push(rt(w >> i, h >> i)) }
  ao = aoOn ? rt(w >> 1, h >> 1) : null; ao2 = aoOn ? rt(w >> 1, h >> 1) : null; ray = rt(w >> 2, h >> 2); if (!lum.length) lum = [rt(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), rt(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })]
}
const pass = (m, r) => { quad.material = m; renderer.setRenderTarget(r); renderer.render(qs, cam) }, sv = new THREE.Vector3(), sz = new THREE.Vector2();
export function draw(camera, dt = .016) {
  if (ok === null) { const x = renderer.extensions; ok = !!(x.has('EXT_color_buffer_float') || x.has('EXT_color_buffer_half_float')) }
  if (!ok || !post.on) { renderer.setRenderTarget(null); renderer.render(scene, camera); return }
  renderer.getDrawingBufferSize(sz); if (sz.x !== W || sz.y !== H || !!ao !== (post.ao && !Q.mobile) || !!main.depthTexture !== !!needD()) alloc(sz.x, sz.y);
  renderer.setRenderTarget(main); renderer.render(scene, camera); const I = [renderer.info.render.calls, renderer.info.render.triangles]; post.info = I; const sa = renderer.shadowMap.enabled; 
  const d = down.uniforms; let base = main; if (wetOn() && main.depthTexture) { refl ||= rt(W >> 1, H >> 1); wetT ||= rt(W, H); const s = ssrM.uniforms, w = wetM.uniforms; s.t.value = main.texture; s.d.value = main.depthTexture; s.pm.value.copy(camera.projectionMatrix); s.ip.value.copy(camera.projectionMatrixInverse); s.up.value.copy(uv3.set(0, 1, 0).transformDirection(camera.matrixWorldInverse)); pass(ssrM, refl); w.t.value = main.texture; w.r.value = refl.texture; w.px.value.set(2 / W, 2 / H); pass(wetM, wetT); base = wetT }
  let src = base; mips.forEach((m, i) => { d.t.value = src.texture; d.px.value.set(1 / src.width, 1 / src.height); d.first.value = i ? 0 : 1; pass(down, m); src = m });
  const l = lumM.uniforms; l.t.value = src.texture; l.p.value = lum[0].texture; l.k.value = snap ? 1 : 1 - Math.exp(-dt * 1.4); snap = false; pass(lumM, lum[1]); lum.reverse();
  const u = up.uniforms; for (let i = ups.length - 1; i >= 0; i--) { u.t.value = src.texture; u.b.value = mips[i].texture; u.px.value.set(1 / src.width, 1 / src.height); pass(up, ups[i]); src = ups[i] }
  const o = out.uniforms; if (ao) { const a = aoM.uniforms; a.d.value = main.depthTexture; a.px.value.set(1 / W, 1 / H); const e = camera.projectionMatrix.elements; a.pj.value.set(1 / e[0], 1 / e[5], 0, 0); a.pm.value.copy(camera.projectionMatrix); pass(aoM, ao); blM.uniforms.t.value = ao.texture; blM.uniforms.px.value.set(1 / ao.width, 1 / ao.height); pass(blM, ao2); o.ao.value = ao2.texture; o.useAO.value = 1 } else o.useAO.value = 0;
  sv.copy(sunDir).multiplyScalar(1000).add(camera.position).project(camera); const front = sunDir.dot(camera.getWorldDirection(new THREE.Vector3())); const s = front > 0 && U.uNight.value < .5 ? Math.max(0, 1 - Math.max(Math.abs(sv.x), Math.abs(sv.y), 1) + .6) / .6 : 0; o.useRay.value = Math.max(0, Math.min(1, s)) * .55; if (s > 0) { const r = rayM.uniforms; r.t.value = mips[1].texture; r.s.value.set(sv.x * .5 + .5, sv.y * .5 + .5); r.asp.value = W / H; pass(rayM, ray) }
  let img = base; const P2 = camera.projectionMatrix; tmp ||= rt(W, H);
  const LK = post.lensK; if (post.dof && (LK !== null ? LK > .01 : !post.still) && main.depthTexture) { /* в вагоне резко всё: поручень в центре кадра не размывает улицу за окном */ if (!foc.length) foc = [0, 1].map(() => rt(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })); const f = foM.uniforms, q = dofM.uniforms; f.d.value = q.d.value = main.depthTexture; f.pm.value.copy(P2); f.p.value = foc[0].texture; f.k.value = 1 - Math.exp(-dt * 5); pass(foM, foc[1]); foc.reverse(); q.t.value = base.texture; q.fo.value = foc[0].texture; q.px.value.set(1 / W, 1 / H); if (LK !== null) { q.nf.value.set(.02, .4 + LK * 5, LK); q.ff.value.set(.012, .8 + LK * 11, LK); q.R.value = H * .026; q.cnt.value = 64; f.k.value = 1 - Math.exp(-Math.max(dt, .016) * 9) } else { q.nf.value.set(.9, .55, .7); q.ff.value.set(.24, 1.35, .6); q.R.value = H * .0125; q.cnt.value = 20 } pass(dofM, tmp); img = tmp }
  vp.multiplyMatrices(P2, camera.matrixWorldInverse); if (post.mb && !post.still && !cut && dt > 0) { let e = 0; for (let i = 0; i < 16; i++) e += Math.abs(vp.elements[i] - pvp.elements[i]) * (i > 11 ? .02 : 1); if (e > .02) { const m = mbM.uniforms; m.t.value = img.texture; m.d.value = main.depthTexture; m.useD.value = main.depthTexture ? 1 : 0; m.ip.value.copy(vp).invert(); m.pv.value.copy(pvp); m.k.value = Math.min(1.2, .5 * .0166 / dt * 1.6); const r = img === tmp ? (tmp2 ||= rt(W, H)) : tmp; pass(mbM, r); img = r } } pvp.copy(vp); cut = false;
  o.ca.value = post.lens ? .0045 : 0; o.asp.value = W / H; o.sp.value.set(sv.x * .5 + .5, sv.y * .5 + .5); o.fl.value = post.lens && s > 0 ? Math.min(1, s) : 0; o.sm.value = mips[2].texture; o.rn.value = post.lens ? post.rain : 0;
  o.t.value = img.texture; o.bl.value = src.texture; o.ray.value = ray.texture; o.lm.value = lum[0].texture; o.px.value.set(1 / W, 1 / H); o.exp_.value = renderer.toneMappingExposure * (1 + post.flash * 1.8); pass(out, null)
}
// ---------- подготовка видеокарты до первого кадра
// Без неё первый кадр сразу собирает все материалы и отправляет сотни мегабайт картинок и моделей, и вкладка замирает на несколько секунд.
/** Ждёт, пока видеокарта доделает отправленное: очередь не копится, и страница продолжает рисоваться. */
const settled = async (max = 1500) => { const gl = renderer.getContext(), s = !document.hidden && gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!s) return rest(); gl.flush(); const t = performance.now(); do await new Promise(r => setTimeout(r, 4)); while (gl.getSyncParameter(s, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() - t < max); gl.deleteSync(s) };
const one = o => ({ traverseVisible() { }, traverse(f) { f(o) } });
const SIDE = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide };
/** Большая картинка из слоёв уходит на видеокарту по несколько слоёв, уменьшенные копии считаются один раз в конце. */
async function send(t) {
  const i = t.image, n = i?.depth || 1, B = i?.data?.byteLength || 0, CH = 8e6; if (!t.isDataArrayTexture || B < CH * 1.5) { renderer.initTexture(t); return B || (i?.width || 0) * (i?.height || 0) * 4 }
  const gl = renderer.getContext(), up_ = t.onUpdate, k = Math.max(1, Math.floor(CH / (B / n))); t.onUpdate = null; gl.generateMipmap = () => { };
  for (let a = 0; a < n; a += k) { const end = a + k >= n; for (let q = a; q < Math.min(n, a + k); q++) t.addLayerUpdate(q); if (end) { delete gl.generateMipmap; t.onUpdate = up_ } t.needsUpdate = true; renderer.initTexture(t); await settled() } return 0
}
/** Самые тяжёлые шейдеры отправляются в работу первыми и собираются, пока качаются файлы. */
export function warmEarly() { const low = rt(4, 4); renderer.setRenderTarget(low); for (const [s, c] of [cloudPass(renderer), giPass()]) renderer.compile(s, c); renderer.compile(sky, cam, new THREE.Scene()); renderer.setRenderTarget(null); low.dispose() }
/** Ждёт, пока видеокарта соберёт всё, что ей уже дали. */
export async function linked(step) {
  const L = renderer.info.programs, wait = new Set(L), all = wait.size, t = performance.now(); while (wait.size && performance.now() - t < 20000) { for (const p of wait) if (p.isReady()) wait.delete(p); step?.(1 - wait.size / all); if (wait.size) await settled(200) } await settled(); for (const p of [...L]) { p.getUniforms(); await breathe() }
}
export async function warmUp(camera, step) {
  renderer.debug.checkShaderErrors = location.hash === '#test'; const T0 = performance.now(), low = rt(4, 4, { depthBuffer: true }), seen = new Map(), geos = new Set(), mats = new Set(), dep = [], eye = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), ball = new THREE.Sphere();
  /* дальнее и не попавшее в кадр отправится само, когда до него дойдут: память телефона не занимается зря */ const near = (o, g) => { if (!o.frustumCulled || !g.attributes.position) return true; if (!g.boundingSphere) g.computeBoundingSphere(); ball.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); return ball.distanceToPoint(camera.position) < 300 || eye.intersectsSphere(ball) };
  const see = (o, on) => { on &&= o.visible; if (o.material && o.geometry && o.layers.mask) { const g = o.geometry; if (on && (o.isInstancedMesh || near(o, g))) geos.add(g); for (const m of [].concat(o.material)) { const k = [m.uuid, o.isInstancedMesh ? 1 : 0, o.instanceColor ? 1 : 0, o.receiveShadow ? 1 : 0, o.castShadow ? 1 : 0, o.customDepthMaterial?.uuid, Object.keys(g.attributes).join()].join(); if (!seen.has(k)) seen.set(k, [o, m]); mats.add(m) } } for (const c of o.children) see(c, on) }; see(scene, true);
  const build = (o, m, cam_, sc, to) => { renderer.setRenderTarget(to); renderer.compile(one(Object.create(o, { material: { value: m } })), cam_, sc);
    if (o.isInstancedMesh && !o.count && !o.instanceColor) renderer.compile(one(Object.create(o, { material: { value: m }, instanceColor: { value: true } })), cam_, sc); /* цвет появится вместе с первым человеком или машиной */ renderer.setRenderTarget(null) };
  // материалы: видеокарта собирает их параллельно, пока идёт остальная загрузка
  for (const [o, m] of seen.values()) {
    build(o, m, camera, scene, low); await breathe(); if (!o.castShadow) continue; let d = o.customDepthMaterial; if (!d) { d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dep.push(d) }
    d.side = m.shadowSide ?? SIDE[m.side]; d.alphaTest = m.alphaToCoverage ? .5 : m.alphaTest; d.map = m.map; d.alphaMap = m.alphaMap; mats.add(d); const fog = scene.fog; scene.fog = null; build(o, d, camera, scene, low); scene.fog = fog; await breathe()
  }
  for (const m of [down, up, lumM, rayM, mbM, out, ...(Q.mobile ? [] : [aoM, blM, foM, dofM, ssrM, wetM])]) { build(quad, m, cam, qs, m === out ? null : low); await breathe() }
  const t1 = performance.now(); console.log('WARM материалов', renderer.info.programs.length, Math.round(t1 - T0), 'мс'); await linked(k => step?.(.5 * k)); post.warmed = renderer.info.programs.length;
  // картинки
  const tex = new Set(), add = t => { if (t?.isTexture && !t.isRenderTargetTexture && t.version > 0 && t.image) tex.add(t) }; for (const m of mats) { for (const k in m) add(m[k]); const u = renderer.properties.get(m).uniforms; for (const k in u) { const v = u[k]?.value; Array.isArray(v) ? v.forEach(add) : add(v) } }
  const t2 = performance.now(); let n = 0, B = 0; for (const t of tex) { B += await send(t); if (B > 8e6) { B = 0; await settled() } else await breathe(); step?.(.5 + .3 * ++n / tex.size) } await settled();
  // модели: каждая отправляется пустым вызовом, на экране ничего не появляется
  const t3 = performance.now(), sc = new THREE.Scene(), m = new THREE.MeshBasicMaterial(), M = new THREE.Mesh(tri, m); M.frustumCulled = false; sc.add(M); let sum = 0; n = B = 0;
  for (const g of geos) { const r = g.drawRange.count; let b = g.index?.array?.byteLength || 0; for (const k in g.attributes) b += (g.attributes[k].data || g.attributes[k]).array?.byteLength || 0; M.geometry = g; g.drawRange.count = 0; renderer.setRenderTarget(low); renderer.render(sc, cam); renderer.setRenderTarget(null); g.drawRange.count = r; B += b; sum += b; if (B > 6e6) { B = 0; await settled() } else await breathe(); step?.(.8 + .2 * ++n / geos.size) }
  await settled(); m.dispose(); low.dispose(); console.log('WARM ожидание', Math.round(t2 - t1), 'картинки', tex.size, Math.round(t3 - t2), 'модели', geos.size, Math.round(sum / 1e6), 'МБ', Math.round(performance.now() - t3))
}
