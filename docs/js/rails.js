// Желобчатый рельс, утопленный в мостовую: головка с накатанной полосой, глубокий жёлоб, губка и заливка по краям. Размеры как у профиля Ri60, вид сверен со снимками улицы Яффо.
import { THREE, D, Q, gy, patch, clamp, scene } from './core.js';
import { TEXU } from './geo.js';
import { jafD } from './jaffa.js';
const GA = .7175, IN = .092, OUT = .140; // половина колеи; полоса внутрь и наружу от рабочей грани, м
const mat = patch(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1 }), {
  key: 'rails', uniforms: TEXU, vPars: 'attribute vec4 trk; attribute vec3 lat; varying vec4 vK; varying vec3 vL;', vPos: 'vK=trk; vL=lat;',
  fPars: `precision highp sampler2DArray; uniform sampler2DArray uCol; varying vec4 vK; varying vec3 vL; float rR,rM; vec3 rN;
    float box(float a,float b,float u,float f){ return clamp((u+f-a)/(2.*f),0.,1.)-clamp((u+f-b)/(2.*f),0.,1.); }
    const float GW=.036,HW=.056,LW=.021,GD=.043;`,
  fMap: `
    { float f=max(fwidth(vK.x)*.6,.0006), s=vK.w, gd=distance(vWP,uCam), near=1.-smoothstep(4.,14.,gd); vec3 V0=normalize(vWP-uCam); vec2 L0=normalize(vL.xy);
      float n1=vn(vec2(s*7.,vK.x*3.)),n2=vn(vec2(s*29.,vK.x*40.)),n3=vn(vec2(s*.23,sign(vK.x)*5.));
      /* свой рельс и рельсы путей, от которых отходит съезд: x от рабочей грани наружу */
      float hd=0.,gr=0.,lp=0.,gu=0.,gs=1.,hu=.02; float a0=abs(vK.x)-${GA};
      bool own=!(vK.y<90.&&abs(vK.y-vK.x)<.115||vK.z<90.&&abs(vK.z-vK.x)<.115);
      for(int i=0;i<3;i++){ float o=i==0?vK.x:i==1?vK.y:vK.z; if(o>90.||i==0&&!own) continue; float u=abs(o)-${GA}; if(abs(u)>.3) continue; float h=box(0.,HW,u,f),g=box(-GW,0.,u,f),l=box(-GW-LW,-GW,u,f); if(h>hd) hu=u; if(g>gr){ gu=u; gs=sign(o); } hd=max(hd,h); gr=max(gr,g); lp=max(lp,l); }
      hd*=1.-gr; lp*=(1.-gr)*(1.-hd); float st=hd+lp+gr;
      /* рваный край заливки, как на снимках */
      float eo=mix(.082,.112,vL.z)+(n1-.5)*.034*mix(.5,1.,vL.z)+(n2-.5)*.012, ei=-.078-(n1-.5)*.016-(n2-.5)*.008; float ed=max(a0-eo,ei-a0); if(ed>0.&&f<.006&&st<.02) discard;
      vec3 tx=vec3(mix(1.,dot(texture(uCol,vec3(vWP.xz/.72,17.)).rgb,vec3(.333))/.30,.6*near));
      vec3 c=mix(vec3(.128,.126,.114),vec3(.170,.166,.148),n3)*mix(1.25,1.,vL.z)*(.84+.32*n1)*tx; float R=.86,M=0.; vec2 tl=vec2(0.);
      /* ржавчина и железная пыль у самого рельса, тёмный шов по краю */
      float rs=exp(-max(max(a0-HW,-GW-LW-a0),0.)/.020); c=mix(c,c*vec3(.86,.62,.44),rs*(.45+.4*n1)); c*=1.-.45*exp(-abs(ed)/.004)*near; c*=1.-.55*exp(-abs(max(a0-HW,-GW-LW-a0))/.003)*near;
      if(st>0.){
        float wd=abs(mod(s+sign(vK.x)*.6,18.)-9.), wl=1.-smoothstep(.018,.03,wd);
        /* головка: светлая полоса качения, края темнее */
        float cw=.019+.004*(n3-.5), pol=1.-smoothstep(.013,.013+.006+f,abs(hu-cw)); pol=mix(pol,.56,smoothstep(.012,.04,f)); float ln=mix(.5,vn(vec2(s*.9,hu*900.)),1.-smoothstep(.0006,.0016,f)); vec3 dull=mix(vec3(.155,.125,.098),vec3(.21,.18,.15),n2);
        vec3 hc=mix(dull,vec3(.60,.595,.58)*(.90+.16*ln*near),pol); hc*=1.-.30*wl*near; float hr=mix(.52,.20+.07*n1+.06*ln*near,pol), hm=mix(.55,1.,pol);
        float bend=clamp((hu-.022)/.034,-1.,1.); bend=bend*.10+sign(bend)*smoothstep(.72,1.,abs(bend))*.55;
        vec3 lc=mix(vec3(.17,.135,.105),vec3(.32,.30,.275),smoothstep(.35,.8,n1*.6+n2*.4)); 
        /* жёлоб: луч взгляда доходит до стенки или до дна, второй луч ищет солнце */
        float a=dot(V0.xz,L0)*gs/max(-V0.y,.02), dw=a>0.?-gu/max(a,1e-4):(-GW-gu)/min(a,-1e-4), d=clamp(min(dw,GD),0.,GD), hx=gu+a*d; bool wall=dw<GD; float dk=d/GD;
        vec3 gc=wall?mix(vec3(.26,.225,.19),vec3(.05,.042,.034),smoothstep(0.,.55,dk)):vec3(.052,.044,.035)*(.6+.8*n1); if(!wall&&n2>.66) gc=mix(gc,vec3(.15,.105,.055),.6*smoothstep(.55,.75,n1)); gc*=mix(1.,.42,dk);
        float sx=hx+dot(uSunD.xz,L0)*gs/max(uSunD.y,.08)*d, sl=smoothstep(-GW-.003,-GW+.004,sx)*(1.-smoothstep(-.004,.003,sx)); float fa=smoothstep(.010,.030,f); gc=mix(gc,vec3(.034,.029,.024),fa); sl=mix(sl,.35,fa);
        c=c*(1.-st)+hc*hd+lc*lp+gc*gr; R=R*(1.-st)+hr*hd+.42*lp+.9*gr; M=hm*hd+.7*lp; city.sun*=mix(1.,sl,gr);
        tl=L0*sign(vK.x)*(bend*hd-.25*lp*(a0+GW+LW*.5)/LW)*(1.-smoothstep(.004,.014,f));
        if(uWet>0.){ float w=uWet*(1.-smoothstep(.3,.7,city.cov)); gR_w=w*gr*step(.5,1.-float(wall)); }
      }
      if(uWet>0.){ float w=uWet*(1.-smoothstep(.3,.7,city.cov)); c*=mix(1.,.55,w*(1.-hd)); R=mix(R,min(R,.22),w); R=mix(R,.06,gR_w); gWet=w*(.30+.62*smoothstep(.46,.62,vn(vWP.xz*.23+31.)*.75+vn(vWP.xz*.9)*.25))*(1.-st)+gR_w; }
      R=clamp(R+min(f*2.,.10)*hd,.05,1.); gPol=.25*(1.-st); diffuseColor.rgb=c; rR=R; rM=M; rN=vec3(tl.x,0.,tl.y); }`.replace('{ float f=max', '{ float gR_w=0.; float f=max'),
  fRough: 'roughnessFactor=rR;', fNormal: 'normal=normalize((viewMatrix*vec4(normalize(vWN+rN),0.)).xyz);'
});
mat.onBeforeCompile = (o => (s, r) => { o(s, r); s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', 'float metalnessFactor=rM;') })(mat.onBeforeCompile);
/** Смещение точки от оси пути вдоль поперечной (nx, nz) или 99, когда путь далеко. */
function off(P, x, z, nx, nz) { let b = 1e9, r = 99; for (let i = 0; i < P.length - 1; i++) { const p = P[i], q = P[i + 1]; if (Math.abs(p[0] - x) > 12 || Math.abs(p[1] - z) > 12) continue; const dx = q[0] - p[0], dz = q[1] - p[1], t = clamp(((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), X = x - p[0] - dx * t, Z = z - p[1] - dz * t, d = X * X + Z * Z; if (d < b) { b = d; r = X * nx + Z * nz } } return b < 100 ? r : 99 }
const zones = []; // съезды: там полотно сплошное между путями
/** Укладывает два рельса вдоль пути P: [x, z, расстояние]. near: соседние пути, с которыми съезд сходится. bed: соседний путь, если под рельсами нужно своё полотно. lift(x, z): подъём над землёй. */
export function layRails(P, lift, near, bed) {
  if (near) { const c = P[P.length >> 1]; zones.push([c[0], c[1], P[P.length - 1][2] - P[0][2]]) }
  const N = P.length, S = Q.mobile ? 60 : 90; const nr = (i, o) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; o[0] = -(b[1] - a[1]) / l; o[1] = (b[0] - a[0]) / l; return o }, m = [0, 0];
  for (let i0 = 0; i0 < N - 1; i0 += S) {
    const i1 = Math.min(N - 1, i0 + S), V = [], G = [], K = [], A = [], I = [];
    for (let i = i0; i <= i1; i++) {
      nr(i, m); const [x, z, s] = P[i], [nx, nz] = m, o = near ? near.map(t => off(t.P, x, z, nx, nz)) : [99, 99], b = V.length / 3;
      for (const e of [-GA - OUT, -GA + IN, GA - IN, GA + OUT]) { const X = x + nx * e, Z = z + nz * e, q = 1 / Math.hypot(gy(X - 1, Z) - gy(X + 1, Z), 2, gy(X, Z - 1) - gy(X, Z + 1)); V.push(X, gy(X, Z) + lift(X, Z), Z); G.push((gy(X - 1, Z) - gy(X + 1, Z)) * q, 2 * q, (gy(X, Z - 1) - gy(X, Z + 1)) * q); K.push(e, o[0] > 90 ? 99 : o[0] + e, o[1] > 90 ? 99 : o[1] + e, s); A.push(nx, nz, jafD(x, z) < 99 ? 1 : 0) }
      if (i < i1) for (const k of [0, 2]) I.push(b + k, b + k + 1, b + k + 4, b + k + 1, b + k + 5, b + k + 4)
    }
    const g = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', V, 3], ['normal', G, 3], ['trk', K, 4], ['lat', A, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); g.setIndex(I); g.computeBoundingSphere(); const M = new THREE.Mesh(g, mat); M.receiveShadow = true; M.matrixAutoUpdate = false; scene.add(M)
  }
  if (bed) layBed(P, lift, bed, nr)
}

// ---------- полотно вне улицы Яффо: ряды светлой колотой брусчатки поперёк путей и бетонный бортик по краю (снимок у Дамасских ворот)
const bedMat = patch(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }), {
  key: 'railbed', uniforms: TEXU, vPars: 'attribute vec4 trk; attribute vec2 lat; varying vec4 vK; varying vec2 vL;', vPos: 'vK=trk; vL=lat;',
  fPars: 'precision highp sampler2DArray; uniform sampler2DArray uCol,uNrm; varying vec4 vK; varying vec2 vL; float rR; vec3 rN;',
  fMap: `
    { float o=vK.x,s=vK.w,gd=distance(vWP,uCam),near=1.-smoothstep(5.,18.,gd); vec2 L0=normalize(vL),T0=vec2(L0.y,-L0.x); float fs=fwidth(s)*.6+.0008,fo=fwidth(o)*.6+.0008;
      float wv=(vn(vec2(o*1.3,s*.8))-.5)*.05, rs=(s+wv)/.225, ri=floor(rs), rf=rs-ri; float ln=mix(.30,.44,h21(vec2(ri,3.))), co=(o+h21(vec2(ri,9.))*2.)/ln, ci=floor(co), cf=co-ci; float h=h21(vec2(ri,ci)),h2=h21(vec2(ci+5.,ri*1.7));
      float js=min(rf,1.-rf)*.225, jo=min(cf,1.-cf)*ln; float jw=.005+.005*vn(vec2(s*9.,o*9.)); float js_=1.-clamp((js+fs-jw)/(2.*fs),0.,1.), jo_=1.-clamp((jo+fo-jw)/(2.*fo),0.,1.); float J=max(js_*(1.-smoothstep(.05,.2,fs)*.6),jo_*(1.-smoothstep(.05,.2,fo)*.6));
      vec2 sp=vec2(o,s)+vec2(h,h2)*7.; vec3 q1=vec3(sp/.72,17.),q2=vec3(sp.yx/1.9+h,17.); float m1=dot(texture(uCol,q1).rgb,vec3(.333))/.30,m2=dot(texture(uCol,q2).rgb,vec3(.333))/.30; vec3 n1=texture(uNrm,q1).rgb,n2=texture(uNrm,q2).rgb;
      vec3 c=mix(vec3(.330,.312,.275),vec3(.395,.365,.305),h2)*(.80+.30*h)*mix(1.,m1,.7*near)*mix(1.,m2,.7*near); c=mix(c,vec3(.165,.152,.130),J*.8);
      vec2 nn=((n1.xy*2.-1.)*.7+(n2.xy*2.-1.)*.9)*near; float ro=1.-smoothstep(.0,.028,min(js,jo)); nn+=vec2(jo<js?(cf<.5?-1.:1.):0.,jo<js?0.:(rf<.5?-1.:1.))*ro*.45*near; float R=.80+(n1.b-.74)*near*.6;
      /* бортик */ float e=abs(vK.y)-abs(o),k=vK.z*(1.-clamp((e-.24+fo)/(2.*fo),0.,1.)); if(k>0.){ float u=mod(s,1.0); float jl=1.-clamp((min(min(u,1.-u),abs(e-.235))+fs-.004)/(2.*fs),0.,1.); vec3 kc=vec3(.40,.385,.345)*(.85+.25*vn(vWP.xz*3.))*mix(1.,m1,.5*near); kc=mix(kc,vec3(.12,.11,.10),jl*.8*near); c=mix(c,kc,k); nn*=1.-.6*k; }
      /* масло и железная пыль между рельсами */ float ax=abs(o); c*=1.-.16*(1.-smoothstep(.1,.5,ax))*vn(vec2(s*.5,2.)); c*=mix(vec3(1.),vec3(.80,.70,.60),.55*exp(-pow((ax-.74)/.10,2.))); c*=.92+.16*vn(vWP.xz*.21);
      if(uWet>0.){ float w=uWet*(1.-smoothstep(.3,.7,city.cov)); float pd=smoothstep(.46,.62,vn(vWP.xz*.23+31.)*.75+vn(vWP.xz*.9)*.25+J*.1); c*=mix(1.,.5,w); R=mix(R,mix(.24,.06,pd),w); nn*=mix(1.,.35,pd*w); gWet=w*(.22+.78*pd); }
      diffuseColor.rgb=c; rR=clamp(R,.05,1.); rN=vec3(L0.x*nn.x+T0.x*nn.y,0.,L0.y*nn.x+T0.y*nn.y)*.8; }`,
  fRough: 'roughnessFactor=rR;', fNormal: 'normal=normalize((viewMatrix*vec4(normalize(vWN+rN),0.)).xyz);'
});
/** Убирает траву и цветы с полотна: правит карту газонов (расстояние до края, 24 единицы на метр, ноль на 128). */
function clearGrass(x, z, w) { const c = D.city, g = D.ground, im = g.d.data, kx = g.w / c.w, kz = g.h / c.h, R = w + 5; for (let j = Math.max(0, Math.floor((z - R - c.z0) * kz)); j <= Math.min(g.h - 1, (z + R - c.z0) * kz); j++) for (let i = Math.max(0, Math.floor((x - R - c.x0) * kx)); i <= Math.min(g.w - 1, (x + R - c.x0) * kx); i++) { const k = (j * g.w + i) * 4 + 2, v = 128 + 24 * (Math.hypot((i + .5) / kx + c.x0 - x, (j + .5) / kz + c.z0 - z) - w); if (im[k] > v) im[k] = Math.max(0, v) } }
function layBed(P, lift, other, nr) {
  const N = P.length, S = Q.mobile ? 60 : 90, m = [0, 0], HW = 1.69;
  for (let i0 = 0; i0 < N - 1; i0 += S) {
    const i1 = Math.min(N - 1, i0 + S), V = [], G = [], K = [], A = [], I = [];
    for (let i = i0; i <= i1; i++) {
      nr(i, m); const [x, z, s] = P[i], [nx, nz] = m, d = off(other, x, z, nx, nz), b = V.length / 3; if (jafD(x, z) === 99) clearGrass(x, z, HW + .15); const side = e => { const c = d < 90 && Math.sign(-d) === e && Math.abs(d) < (zones.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] * .5 + 4) ? 11 : 5.2); return c ? [Math.abs(d) / 2 + .02, 0] : [HW, 1] }; // к соседнему пути полотно доходит до середины
      for (const e of [-1, 1]) { const [w, k] = side(e); for (const o of e < 0 ? [-w, 0] : [0, w]) { const X = x + nx * o, Z = z + nz * o, q = 1 / Math.hypot(gy(X - 1, Z) - gy(X + 1, Z), 2, gy(X, Z - 1) - gy(X, Z + 1)); V.push(X, gy(X, Z) + lift(X, Z) - .010, Z); G.push((gy(X - 1, Z) - gy(X + 1, Z)) * q, 2 * q, (gy(X, Z - 1) - gy(X, Z + 1)) * q); K.push(o, w, k, s); A.push(nx, nz) } }
      if (i < i1 && !(jafD(x, z) < 99 && jafD(P[i + 1][0], P[i + 1][1]) < 99)) for (const k of [0, 2]) I.push(b + k, b + k + 1, b + k + 4, b + k + 1, b + k + 5, b + k + 4)
    }
    if (!I.length) continue; D.gndTex.needsUpdate = true; const g = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', V, 3], ['normal', G, 3], ['trk', K, 4], ['lat', A, 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); g.setIndex(I); g.computeBoundingSphere(); const M = new THREE.Mesh(g, bedMat); M.receiveShadow = true; M.matrixAutoUpdate = false; scene.add(M)
  }
}
