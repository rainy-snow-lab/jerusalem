// Накопитель геометрии: одна сетка на квартал, один материал на весь город.
import { THREE, D, U, Q, patch, clamp, gy } from './core.js';
import { json, bitmap, breathe } from './net.js';
import { lite } from './lite.js';
export const L = { DRESS: 0, OLD: 1, SAWN: 2, KOTEL: 3, FLAG: 4, PAVE: 5, ASPH: 6, PLAST: 7, GRASS: 8, WOOD: 9, SHUT: 10, ROOF: 11, TILE: 12, PROD: 13, EARTH: 14, RUBBLE: 15, GLASS: 16, EMIS: 17, BARS: 18, SIGN: 19, PAINT: 20, CLOTH: 21, SHOP: 22, WIN: 23, GOLD: 24, FAIENCE: 25, LEAD: 26, ROCK: 27, MEMB: 28, SKYL: 29, COURSE: 30, WALL: 31, PH: 32, PHE: 140 };
export const SCALE = [2.3, 3.75, 3.3, 8, 4, 3.6, 4, 3, 5, 1.6, 2, 4, 2.4, 1.1, 5, 3.1, 2.3, 1, 1, 2.42, 2.4];
/** Когда видна деталь (Geo.cl): открыто по будням, закрыто в шаббат, то же для рынка (он закрыт и ночью), свечи шаббата, вечерние бары рынка, деталь снята в шаббат совсем. */
export const W = { OPEN: 1, SHUT: 2, MOPEN: 3, MSHUT: 4, CAND: 5, BAR: 6 };
export const uVis = { value: [1, 1, 0, 1, 0, 0, 0, 0] };
const VISV = 'attribute float wk; uniform float uVis[8];', VISP = ' { int w_=int(wk+.5); if(w_>0&&uVis[w_]<.5) transformed=vec3(0.,-900.,0.); }';
export class Geo {
  /** Всё, что рисует f, получает метку c. */
  as(c, f) { const o = this.cl; this.cl = c; const r = f(); this.cl = o; return r }
  constructor(n = 4096) { this.n = 0; this.cap = n; this.P = new Float32Array(n * 3); this.N = new Int8Array(n * 4); this.T = new Float32Array(n * 2); this.C = new Uint8Array(n * 4); this.I = []; this.lod = 0; this.wg = 0; this.cl = 0; this.cls = 0 }
  grow() { const c = this.cap *= 2; for (const k of ['P', 'N', 'T', 'C']) { const o = this[k], m = new o.constructor(o.length * 2); m.set(o); this[k] = m } }
  v(x, y, z, nx, ny, nz, u, w, c, l) { if (this.n >= this.cap) this.grow(); const i = this.n++; this.P[i * 3] = x; this.P[i * 3 + 1] = y; this.P[i * 3 + 2] = z; this.N[i * 4] = nx * 127; this.N[i * 4 + 1] = ny * 127; this.N[i * 4 + 2] = nz * 127; if (this.cl) { this.N[i * 4 + 3] = this.cl; this.cls = 1 } this.T[i * 2] = u; this.T[i * 2 + 1] = w; this.C[i * 4] = c[0]; this.C[i * 4 + 1] = c[1]; this.C[i * 4 + 2] = c[2]; this.C[i * 4 + 3] = l; return i }
  /** Четырёхугольник a,b,c,d (против часовой стрелки), нормаль считается сама. */
  quad(a, b, c, d, col, l, uv) {
    let ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const m = Math.hypot(nx, ny, nz) || 1; nx /= m; ny /= m; nz /= m;
    if (!uv) { const w = Math.hypot(ux, uy, uz), h = Math.hypot(vx, vy, vz); uv = [0, 0, w, 0, w, h, 0, h] }
    const i = this.v(a[0], a[1], a[2], nx, ny, nz, uv[0], uv[1], col, l); this.v(b[0], b[1], b[2], nx, ny, nz, uv[2], uv[3], col, l); this.v(c[0], c[1], c[2], nx, ny, nz, uv[4], uv[5], col, l); this.v(d[0], d[1], d[2], nx, ny, nz, uv[6], uv[7], col, l);
    this.I.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  tri(a, b, c, col, l, uv) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const m = Math.hypot(nx, ny, nz) || 1; nx /= m; ny /= m; nz /= m; uv = uv || [a[0], a[2], b[0], b[2], c[0], c[2]];
    const i = this.v(...a, nx, ny, nz, uv[0], uv[1], col, l); this.v(...b, nx, ny, nz, uv[2], uv[3], col, l); this.v(...c, nx, ny, nz, uv[4], uv[5], col, l); this.I.push(i, i + 1, i + 2) }
  /** Коробка в локальных осях: o — центр основания, t — вправо, n — вперёд. */
  box(o, t, n, w, h, d, col, l, skipBottom = true, topCol, topL) {
    if (t[0] * n[2] - t[2] * n[0] < 0) t = [-t[0], t[1], -t[2]]; // оси левой руки выворачивают коробку наизнанку
    const p = (s, y, e) => [o[0] + t[0] * s + n[0] * e, o[1] + y, o[2] + t[2] * s + n[2] * e]; const a = w / 2, e = d / 2;
    this.quad(p(-a, 0, e), p(a, 0, e), p(a, h, e), p(-a, h, e), col, l); this.quad(p(a, 0, -e), p(-a, 0, -e), p(-a, h, -e), p(a, h, -e), col, l);
    this.quad(p(a, 0, e), p(a, 0, -e), p(a, h, -e), p(a, h, e), col, l); this.quad(p(-a, 0, -e), p(-a, 0, e), p(-a, h, e), p(-a, h, -e), col, l);
    this.quad(p(-a, h, e), p(a, h, e), p(a, h, -e), p(-a, h, -e), topCol || col, topL ?? l); if (!skipBottom || !this.lod && o[1] - (this.wg ? gy(o[0], o[2]) : 0) > .25) this.quad(p(-a, 0, -e), p(a, 0, -e), p(a, 0, e), p(-a, 0, e), col, l)
  }
  /** Тело вращения вокруг вертикали: prof = [[r,y],...] снизу вверх. */
  lathe(x, y, z, prof, seg, col, l, us = 1, a0 = 0) {
    if (Q.mobile && seg > 8) seg = Math.max(8, Math.round(seg * .62));
    const m = prof.length, b = this.n; let vlen = 0; for (let j = 0; j < m; j++) { const [r, h] = prof[j], q = prof[Math.min(j + 1, m - 1)], p = prof[Math.max(j - 1, 0)]; const dr = q[0] - p[0], dh = q[1] - p[1], k = Math.hypot(dr, dh) || 1; if (j) vlen += Math.hypot(r - prof[j - 1][0], h - prof[j - 1][1]); for (let i = 0; i <= seg; i++) { const a = a0 + i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); this.v(x + c * r, y + h, z + s * r, c * dh / k, -dr / k, s * dh / k, i / seg * us * Math.max(prof[0][0], .2) * 6.283, vlen, col, l) } }
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < seg; i++) { const p = b + j * (seg + 1) + i, q = p + seg + 1; this.I.push(p, q, p + 1, p + 1, q, q + 1) }
  }
  cyl(a, b, r, col, l, seg = 6) { // цилиндр между двумя точками
    if (Q.mobile && seg > 4) seg = r < .05 ? 4 : Math.max(5, Math.round(seg * .7));
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], m = Math.hypot(...d) || 1, w = d.map(v => v / m), h = Math.abs(w[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; let u = [w[1] * h[2] - w[2] * h[1], w[2] * h[0] - w[0] * h[2], w[0] * h[1] - w[1] * h[0]]; const k = Math.hypot(...u); u = u.map(v => v / k); const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]]; const i0 = this.n;
    for (let i = 0; i <= seg; i++) { const q = i / seg * 6.2832, c = Math.cos(q), s = Math.sin(q), n = [u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s]; this.v(a[0] + n[0] * r, a[1] + n[1] * r, a[2] + n[2] * r, ...n, i / seg * r * 6, 0, col, l); this.v(b[0] + n[0] * r, b[1] + n[1] * r, b[2] + n[2] * r, ...n, i / seg * r * 6, m, col, l) }
    for (let i = 0; i < seg; i++) { const p = i0 + i * 2; this.I.push(p, p + 2, p + 1, p + 1, p + 2, p + 3) }
  }
  /** Круглое дно трубы: c — центр, w — куда смотрит (по одной из осей x или z). */
  disc(c, w, r, col, l, seg = 10) { const P = i => { const a = i / seg * 6.2832; return [c[0] - w[2] * Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2] + w[0] * Math.cos(a) * r] }; for (let i = 0; i < seg; i++) this.tri(c, P(i + 1), P(i), col, l) }
  geometry() {
    const g = new THREE.BufferGeometry(), n = this.n; g.setAttribute('position', new THREE.BufferAttribute(this.P.slice(0, n * 3), 3)); if (this.cls) { const b = new THREE.InterleavedBuffer(this.N.slice(0, n * 4), 4); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(b, 3, 0, true)); g.setAttribute('wk', new THREE.InterleavedBufferAttribute(b, 1, 3, false)) } else g.setAttribute('normal', new THREE.BufferAttribute(this.N.slice(0, n * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(this.T.slice(0, n * 2), 2)); g.setAttribute('acol', new THREE.BufferAttribute(this.C.slice(0, n * 4), 4, true));
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(this.I) : new Uint16Array(this.I), 1)); g.computeBoundingSphere(); return g
  }
  mesh(shadow = true) { if (!this.n) return null; const m = new THREE.Mesh(this.geometry(), cityMat); m.castShadow = shadow; m.receiveShadow = true; m.matrixAutoUpdate = false; m.customDepthMaterial = depthMat; return lite(m) }
}
const texU = { uCol: { value: null }, uNrm: { value: null }, uSign: { value: null }, uPh: { value: null }, uScale: { value: SCALE }, uDep: { value: null }, uVis };
export const TEXU = texU;
const TBN = `mat3 cTBN(vec3 N,vec2 uv){vec3 dp1=dFdx(-vViewPosition),dp2=dFdy(-vViewPosition);vec2 a=dFdx(uv),b=dFdy(uv);vec3 p2=cross(dp2,N),p1=cross(N,dp1);vec3 T=p2*a.x+p1*b.x,B=p2*a.y+p1*b.y;float m=max(dot(T,T),dot(B,B));float s=m==0.?0.:inversesqrt(m);return mat3(T*s,B*s,N);}`;
const STAR = `float tri(vec2 p){p.x=abs(p.x);return max(p.x*.866+p.y*.5,-p.y);} float star(vec2 p,float r,float w){float a=abs(tri(p)-r*.5),b=abs(tri(vec2(p.x,-p.y))-r*.5);return min(a,b)-w;}`;
/** Настоящий объём: луч взгляда идёт сквозь карту высот, второй луч к солнцу даёт тени от каждого камня. */
export const DEPTH = [.032, .046, .020, .100, .014, .012, .009, .004, .030, .010, .020, .020, .060, .050, .022, .052, .070, .01, .01, .009, .012];
texU.uDep.value = DEPTH;
export const POMF = `uniform float uDep[21]; float gFin=0.;
  /* Дешёвый объём для телефона: один шаг смещения и тень от разницы высот в сторону солнца. */
  vec2 bumpHit(vec2 p,float l,vec2 dir,vec2 gx,vec2 gy,out float hh){ hh=textureGrad(uCol,vec3(p,l),gx,gy).a; return p+dir*(1.-hh)*.75; }
  float bumpSun(vec2 q,float l,vec2 dir,float h,vec2 gx,vec2 gy){ float a=textureGrad(uCol,vec3(q+dir*.16,l),gx,gy).a-h-.09,b=textureGrad(uCol,vec3(q+dir*.5,l),gx,gy).a-h-.42; return 1.-smoothstep(0.,.30,max(a,b)); }
  vec2 pomHit(vec2 p,float l,vec2 dir,vec2 gx,vec2 gy,float nz,out float hh){ int n=int(mix(float(POMN),float(POMN)*.45,nz)); float st=1./float(n),y=1.; vec2 d=dir*st,q=p; float h=textureGrad(uCol,vec3(q,l),gx,gy).a,ph=h; 
    for(int i=0;i<n;i++){ if(y<=h) break; ph=h; y-=st; q+=d; h=textureGrad(uCol,vec3(q,l),gx,gy).a; } float a=h-y,b=y+st-ph; float w=clamp(a/max(a+b,1e-4),0.,1.); q-=d*w; hh=clamp(y+st*w,0.,1.); return q; }
  float pomSun(vec2 q,float l,vec2 dir,float h,vec2 gx,vec2 gy){ float s=0.; for(int i=1;i<=POMS;i++){ float k=float(i)/float(POMS); k*=k; float y=h+(1.-h)*k; s=max(s,(textureGrad(uCol,vec3(q+dir*(1.-h)*k,l),gx,gy).a-y-.03)*(1.3-k)); } return 1.-smoothstep(0.,.16,s); }`;
export const cityMat = patch(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, shadowSide: THREE.DoubleSide }), {
  key: 'cityA', refl: 1, uniforms: texU,
  vPars: 'attribute vec4 acol; varying vec4 vC; varying vec2 vT; uniform float uTime; ' + VISV, vPos: 'vC=acol; vT=uv;' + VISP + ' if(wk>4.5&&wk<5.5) vC.rgb*=.86+.14*sin(uTime*11.+position.x*7.)*sin(uTime*6.3+position.z*5.);',
  fPars: `
#define POMN ${Q.mobile ? 10 : 22}\n#define POMS ${Q.mobile ? 4 : 9}\n#define POMR ${Q.mobile ? '7.' : '16.'}
    precision highp sampler2DArray; varying vec4 vC; varying vec2 vT; uniform sampler2DArray uCol,uNrm,uSign,uPh; uniform float uScale[21]; float gDet; ${TBN} ${STAR} ${POMF}
    int cL; vec3 cN; float cR; float cM; vec3 cE; vec2 cUV;`,
  fMap: `
    { float sf=dot(normalize(vWN)*(gl_FrontFacing?1.:-1.),uSunD); city.sun*=smoothstep(0.,.07,sf); } cL=int(vC.a*255.+.5); cN=vec3(0.,0.,1.); cR=.8; cM=0.; cE=vec3(0.); vec3 tint=vC.rgb; cUV=vT;
    int ty0=cL; if(cL==27)cL=16; if(cL==30)cL=20; bool stoneT=ty0<16||ty0==27||ty0==30; float dist=length(vViewPosition);
    if(stoneT){ float sc=uScale[cL]; vec2 p0=vT/sc, gx=dFdx(p0), gy=dFdy(p0); 
      if(cL<4||cL==15||cL==16){ p0.x+=h21(vec2(floor(p0.y),3.)); }
      float hh=1.,fd=1.-smoothstep(POMR*.6,POMR,dist); fd*=step(.1,uPom);
      if(fd>0.){ vec3 dx=dFdx(vWP),dy=dFdy(vWP); vec2 ux=dFdx(vT),uy=dFdy(vT); vec3 N0=normalize(vWN); vec3 p2=cross(dy,N0),p1=cross(N0,dx); vec3 T0=normalize(p2*ux.x+p1*uy.x),B0=normalize(p2*ux.y+p1*uy.y); vec3 V0=normalize(vWP-uCam); float nz=max(-dot(V0,N0),.16); float dm=uDep[cL]*fd*mix(.3,1.,smoothstep(.5,3.2,dist))/sc; vec2 pv=vec2(dot(V0,T0),dot(V0,B0))/nz*dm; if(cL==13||cL==14||cL==9||cL==10) pv*=.6;
        if(uPom>.9) p0=pomHit(p0,float(cL),pv,gx,gy,nz,hh); else p0=bumpHit(p0,float(cL),pv,gx,gy,hh); float sl=dot(uSunD,N0); if(sl>.04&&uSunUp>.5){ vec2 ps=vec2(dot(uSunD,T0),dot(uSunD,B0))/max(sl,.16)*dm; city.sun*=mix(1.,uPom>.9?pomSun(p0,float(cL),ps,hh,gx,gy):bumpSun(p0,float(cL),ps,hh,gx,gy),fd); } hh=mix(1.,hh,fd); }
      vec3 q=vec3(p0,float(cL)); vec4 t4=textureGrad(uCol,q,gx,gy); vec3 t=t4.rgb, n=textureGrad(uNrm,q,gx,gy).rgb; if((cL==15||cL==1)&&dist>7.){ /* издали подмешиваем ту же кладку с другим сдвигом, чтобы рисунок не повторялся */ float mw=smoothstep(.38,.62,vn(vT*.31+7.))*smoothstep(7.,16.,dist); if(mw>0.) t=mix(t,textureGrad(uCol,vec3(p0*vec2(-.83,.83)+vec2(.37,.21),q.z),gx,gy).rgb,mw); } if(cL!=9&&cL!=13) t*=mix(1.,.70+.34*t4.a,fd);
      cN=vec3((n.xy*2.-1.)*mix(.75,1.,smoothstep(.6,3.,dist)),0.); cR=n.b; if(cL<4||cL==15||cL==16){ float top=smoothstep(.5,.95,t4.a); cR=clamp(cR-.18*top*(.4+.6*h21(floor(p0*vec2(3.,10.)))),.30,1.); gSpk=.7*(.4+top); gPol=(cL==2?.42:.30)*top; }
      float near=1.-smoothstep(2.,11.,dist); if(near>0.&&cL!=12&&cL!=13&&cL!=10){ /* поры, зёрна и кристаллы известняка вблизи */ float ms=cL==3?1.1:.66; vec2 o3=p0*sc-vT; vec3 dq=vec3((mat2(.96,.28,-.28,.96)*(vT+o3))/ms,17.); vec3 dc=texture(uCol,dq).rgb,dn=texture(uNrm,dq).rgb; float k=cL==9?.3:cL==3?1.:.8; t*=mix(1.,dot(dc,vec3(.333))/.30,near*.8*k); cN.xy+=(dn.xy*2.-1.)*near*.75*k; cR=clamp(cR+(dn.b-.74)*near*.9*k,.2,1.); }
      cN.z=sqrt(max(.05,1.-dot(cN.xy,cN.xy)));
      float big=vn(vWP.xz*.09+vWP.y*.05); t*=.93+.14*big;
      vec3 tq=tint*tint; if(cL<3||cL==15||cL==16){ float tl=dot(tq,vec3(.3,.59,.11)); tq=mix(vec3(tl),tq,.45)*1.02; } vec3 c=t*tq*1.36; if(cL==12) c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.72)*vec3(.94,1.,1.02);
      if(ty0==11&&vWN.y>.9){ /* кровля: грязь там, где стоит вода, кромки высохших луж, швы рулонов, заплаты */ vec2 P=vWP.xz; float q=vn(P*.17+19.); c*=1.-vec3(.20,.23,.27)*smoothstep(.45,.85,vn(P*.21)*.7+vn(P*1.4)*.3); c*=1.-.15*(1.-smoothstep(.01,.04,abs(q-.62)))*smoothstep(.2,.6,vn(P*.9+5.)); float w=fwidth(vT.x)+fwidth(vT.y);
        if(tint.b>tint.r){ float f=fract(vT.x),r=floor(vT.x),g=vT.y/8.+h21(vec2(r,5.)),e=fract(g); float s=max(1.-smoothstep(.015,.03+w,min(f,1.-f)),(1.-smoothstep(.002,.004+w*.09,min(e,1.-e)))*(1.-smoothstep(.04,.2,w))); c*=(.90+.18*h21(vec2(r,floor(g))))*(1.-.42*s*(1.-smoothstep(.15,.6,w))); cR=clamp(cR-.12,.3,1.); }
        else if(tint.r>.82){ vec2 g=vT/3.3,i=floor(g),f=fract(g); float h=h21(i+3.); vec2 a=vec2(.08+.2*h21(i),.1+.2*h21(i+8.)); vec2 m=smoothstep(a-w*.3,a+w*.3+.01,f)*(1.-smoothstep(.82-w*.3,.83+w*.3,f+a*.5)); c*=1.+(h21(i+1.)-.6)*.4*m.x*m.y*step(.78,h); } }
      if((cL==4||cL==5||cL==6||cL==20||cL==11)&&vWN.y>.7&&uWet>0.){ float w=uWet*(1.-smoothstep(.3,.7,city.cov)); float pd=smoothstep(.46,.62,vn(vWP.xz*.23+31.)*.75+vn(vWP.xz*.9)*.25); c*=mix(1.,.5,w); if(cL==11) pd*=.4; cR=mix(cR,mix(.24,.05,pd),w); cN.xy*=mix(1.,.35,pd*w); gWet=w*(.22+.78*pd); } if(cL<4||cL==15||cL==7||cL==16){ float hy=city.hy; float gn=vn(vec2((vWP.x+vWP.z)*.8,vWP.y*.7)); float grime=exp(-max(hy,0.)*1.6)*.34*(.4+gn)+smoothstep(.62,.9,vn(vec2((vWP.x+vWP.z)*1.1,vWP.y*.09)))*.09; c*=1.-grime*vec3(.8,.95,1.1); if(uWet>0.){ float wl=uWet*(.35+.65*smoothstep(.35,.7,vn(vec2((vWP.x+vWP.z)*.7,vWP.y*.12)))); c*=1.-.34*wl; cR=mix(cR,.36,wl*.7); } }
      diffuseColor.rgb=c;
    } else if(cL==16||cL==23){ // стекло; 23 — плоское окно дальнего плана с рамой
      float id=vC.b; float on=step(.52,fract(id*37.7)); vec3 c=vec3(.028,.034,.04)*(1.+vC.r); cR=.06+.06*vC.g;
      if(cL==23){ vec2 e=min(vT,1.-vT); float fr=step(min(e.x*1.3,e.y*1.7),.07)+step(abs(vT.x-.5),.025); c=mix(c,vec3(.42,.4,.36),clamp(fr,0.,1.)); cR=mix(.12,.8,clamp(fr,0.,1.)); c*=mix(.35,1.,smoothstep(1.,.86,vT.y)); cE=mix(vec3(1.,.70,.38),vec3(.76,.92,.96),step(.72,fract(id*57.1)))*on*uNight*(.3+.7*fract(id*91.3))*.75*(1.-clamp(fr,0.,1.)); }
      else { // занавеска и комната со смещением по взгляду
        vec3 V0=normalize(vWP-uCam); vec3 N0=normalize(vWN); vec3 T0=normalize(vec3(N0.z,0.,-N0.x)+1e-4); vec3 vl=vec3(dot(V0,T0),V0.y,max(-dot(V0,N0),.08)); vec2 pc=vT+vl.xy/vl.z*.12;
        float dep=2.6; vec2 rp=vT+vl.xy/vl.z*dep; vec2 lo=vec2(-1.3,-.9),hi=vec2(2.6,2.1); float k=1.; 
        vec2 tx=vec2(vl.x>0.?(hi.x-vT.x):(lo.x-vT.x),vl.y>0.?(hi.y-vT.y):(lo.y-vT.y))/(vl.xy+1e-4); float tz=dep/vl.z; float tm=min(tz,min(tx.x,tx.y)); vec3 hp=vec3(vT,0.)+vl*tm;
        vec3 wallc=mix(vec3(.34,.30,.24),vec3(.22,.26,.28),fract(id*13.3)); vec3 rc=wallc*(tm==tz?.9:tm==tx.y?(vl.y>0.?1.1:.45):.65); if(tm==tz){ vec2 f=fract(hp.xy*vec2(.7,.9)+id*3.); rc=mix(rc,mix(vec3(.16,.09,.05),vec3(.3,.12,.1),fract(id*71.)),step(.35,f.x)*step(f.x,.75)*step(f.y,.6)); }
        float light=exp(-max(hp.z,0.)*.55)*.20; c=rc*(light+.015); vec3 warm=mix(vec3(1.,.72,.42),vec3(.82,.95,.98),step(.72,fract(id*57.1)))*(.7+.6*fract(id*91.3));
        float ck=step(.35,fract(id*5.7)); float cw=.16+.30*fract(id*23.); float ed=min(pc.x-.02,1.05-pc.x); float fold=.72+.28*sin(pc.x*62.+sin(pc.y*3.)*1.2); float lace=ck*(1.-smoothstep(cw,cw+.02,ed)); vec3 cc=mix(vec3(.62,.58,.50),mix(vec3(.45,.2,.16),vec3(.25,.33,.4),fract(id*3.3)),step(.7,fract(id*9.1)))*fold; c=mix(c,cc*.16,lace*.93);
        cE=(rc*warm*1.5*(1.-lace)+cc*warm*.6*lace)*on*uNight; }
      diffuseColor.rgb=c;
    } else if(cL==17){ diffuseColor.rgb=tint*.4; cE=tint*tint*(1.3+uNight*2.2); cR=.6;
    } else if(cL==18){ if(fract(vT.x*7.)>.2&&fract(vT.y+.04)>.08&&abs(fract(vT.y)-.5)>.02) discard; diffuseColor.rgb=tint*tint; cR=.45; cM=.4;
    } else if(cL==19){ float t=texture(uSign,vec3(fract(vT.x),vT.y,mod(floor(vT.x),64.))).r; if(vT.x>63.5&&t<.4) discard; vec3 bg=tint*tint; float lum=dot(bg,vec3(.3,.6,.1)); vec3 fg=lum<.3?vec3(.95,.93,.86):vec3(.02,.035,.13); diffuseColor.rgb=mix(bg,fg,smoothstep(.25,.75,t)); cE=diffuseColor.rgb*uNight*.8*step(vT.x,63.5); cR=.35;
    } else if(cL==31){ // Стена Плача: цвет и рельеф рядов со снимка, вблизи зерно настоящего камня
      float ly=91.+floor(vC.r*255.+.5); vec2 S=vec2(9.87,19.), p0=vT, gx=dFdx(p0), gy=dFdy(p0); float hh=1.,fd=(1.-smoothstep(POMR,POMR*2.2,dist))*step(.1,uPom); vec3 dx=dFdx(vWP),dy=dFdy(vWP); vec2 ux=dFdx(vT*S),uy=dFdy(vT*S); vec3 N0=normalize(vWN),p2=cross(dy,N0),p1=cross(N0,dx),T0=normalize(p2*ux.x+p1*uy.x),B0=normalize(p2*ux.y+p1*uy.y); float dm=.13*fd;
      if(fd>0.){ vec3 V0=normalize(vWP-uCam); float nz=max(-dot(V0,N0),.2); vec2 pv=vec2(dot(V0,T0),dot(V0,B0))/nz*dm/S; float st=1./float(POMN),y=1.,h=textureGrad(uPh,vec3(p0,ly),gx,gy).a,ph=h; vec2 d=pv*st,q=p0; for(int i=0;i<POMN;i++){ if(y<=h) break; ph=h; y-=st; q+=d; h=textureGrad(uPh,vec3(q,ly),gx,gy).a; } float a=h-y,b=y+st-ph,w=clamp(a/max(a+b,1e-4),0.,1.); p0=q-d*w; hh=clamp(y+st*w,0.,1.);
        float sl=dot(uSunD,N0); if(sl>.04&&uSunUp>.5){ vec2 ps=vec2(dot(uSunD,T0),dot(uSunD,B0))/max(sl,.16)*dm/S; float s=0.; for(int i=1;i<=POMS;i++){ float k=float(i)/float(POMS); k*=k; s=max(s,(textureGrad(uPh,vec3(p0+ps*(1.-hh)*k,ly),gx,gy).a-(hh+(1.-hh)*k)-.03)*(1.3-k)); } city.sun*=mix(1.,1.-smoothstep(0.,.18,s),fd); } }
      vec4 t4=textureGrad(uPh,vec3(p0,ly),gx,gy); vec2 e=vec2(1./512.,1./1024.)*1.4; float hx=textureGrad(uPh,vec3(p0+vec2(e.x,0.),ly),gx,gy).a-textureGrad(uPh,vec3(p0-vec2(e.x,0.),ly),gx,gy).a,hy=textureGrad(uPh,vec3(p0+vec2(0.,e.y),ly),gx,gy).a-textureGrad(uPh,vec3(p0-vec2(0.,e.y),ly),gx,gy).a; float nk=1.-smoothstep(30.,90.,dist); vec2 nn=vec2(-hx,-hy)*1.5*nk; vec3 c=t4.rgb; cR=.72-.16*smoothstep(.6,.95,t4.a);
      float near=1.-smoothstep(4.,20.,dist); if(near>0.){ vec2 m=p0*S; vec3 q1=vec3(mat2(.8,-.6,.6,.8)*m/.47,17.),q2=vec3(mat2(.96,.28,-.28,.96)*m/1.1,17.); vec3 c1=texture(uCol,q1).rgb,c2=texture(uCol,q2).rgb,n1=texture(uNrm,q1).rgb,n2=texture(uNrm,q2).rgb; float n0=1.-smoothstep(2.,12.,dist),up=smoothstep(.35,.7,t4.a); c*=mix(1.,mix(1.,dot(c1,vec3(.333))/.30,.35*up*n0),near); c*=mix(1.,dot(c2,vec3(.333))/.30,.75*n0); nn+=(n1.xy*2.-1.)*.4*n0*up+(n2.xy*2.-1.)*.8*n0; cR=clamp(cR+(n2.b-.74)*n0*.8,.2,1.); float hgt=vWP.y-28.6; float pol=n0*smoothstep(2.2,1.2,hgt)*smoothstep(.5,1.,hgt)*up; cR=mix(cR,.34,pol*.6); c*=mix(vec3(1.),vec3(.93,.89,.82),pol*.7); gPol=.35*pol; }
      cN=vec3(nn,1.); gSpk=.35*smoothstep(.5,.95,t4.a); if(uWet>0.){ float wl=uWet*(.35+.65*smoothstep(.35,.7,vn(vec2(vWP.z*.7,vWP.y*.12)))); c*=1.-.34*wl; cR=mix(cR,.36,wl*.7); } diffuseColor.rgb=c; cE=c*vec3(1.,.80,.50)*uNight*.62*(.55+.6*exp(-pow((vWP.y-33.)/7.,2.)))*(.75+.35*vn(vec2(vWP.z*.12,3.)));
    } else if(cL>=32){ // фотографии настоящих дверей, лавок и товаров
      bool em=cL>=140; float ly=float(cL-(em?140:32)); vec3 t=texture(uPh,vec3(vT,ly)).rgb; vec2 e=vec2(1./512.,1./1024.)*1.5; const vec3 W=vec3(.33); float h0=dot(t,W),hx=dot(texture(uPh,vec3(vT+vec2(e.x,0.),ly)).rgb,W),hy=dot(texture(uPh,vec3(vT+vec2(0.,e.y),ly)).rgb,W); float near=1.-smoothstep(3.,16.,dist); cN=vec3((h0-hx)*2.2*near,(h0-hy)*2.2*near,1.);
      diffuseColor.rgb=t*tint*tint; cR=em?(tint.b>.99?.07:.55):.62; if(em){ cE=t*vec3(1.,.86,.66)*(.10+uNight*.75)*(tint.r<.8?.34:1.); }
    } else if(cL==21&&vT.x>49.5){ // вещи с плечиков: вышивка, полосы, куфия, пашмина с бахромой
      float ty=floor((vT.x-49.9)/10.); vec2 p=vec2(vT.x-50.-ty*10.,vT.y); float s=h21(floor(tint.rg*99.)); vec3 b=tint*tint; float dn=1.-smoothstep(2.5,11.,dist); float fo=p.x*31.+s*9.+sin(p.y*4.+s*20.)*1.4; cN=vec3(cos(fo)*.34*(1.15-p.y),0.,.95); vec3 c=b*(.86+.14*sin(fo)); cR=.86; gSheen=.7;
      vec3 red=vec3(.42,.03,.045),gold=vec3(.62,.42,.12); if(dot(b,vec3(.333))<.02) red=vec3(.55,.05,.06);
      if(ty<.5){ vec2 q=(p-vec2(.5,.66))*vec2(.44,.66); float r=length(q); vec3 ink=dot(b,vec3(.33))>.35?vec3(.03,.07,.25):vec3(.86,.85,.8); float e=s<.5?1.-smoothstep(.0,.006,star(q,.055,.0045)):max(1.-smoothstep(.0,.006,abs(r-.075)-.006),step(abs(q.y),.018)*step(abs(q.x),.055)*step(.4,fract(q.x*70.))); c=mix(c,ink,e); float t=step(abs(q.y+.115),.012)*step(abs(q.x),.09)*step(.35,fract(q.x*55.)); c=mix(c,ink,t*.85); c*=1.-.35*smoothstep(.02,.0,abs(p.y-.03)); }
      else if(ty<1.5){ vec2 g=p*vec2(22.,54.); float d=abs(fract(g.x)-.5)+abs(fract(g.y)-.5),d2=abs(fract(g.x*.25)-.5)+abs(fract(g.y*.25)-.5); float m=max(step(d,.36)*step(.16,abs(d2-.3)),step(abs(d2-.42),.05)); m=mix(.55,m,dn); float ax=abs(p.x-.5); float z=max(step(ax,.17)*step(.58,p.y)*step(p.y,.92),max(step(p.y,.20)*step(.03,p.y),step(abs(ax-.33),.045)*step(p.y,.6))); c=mix(c,mix(red,gold,step(.5,fract(g.y*.125+s))*.6),m*z); c=mix(c,gold,z*step(abs(ax-.17),.012)*step(.58,p.y)); }
      else if(ty<2.5){ float r=fract(p.x*17.); c=mix(c,b*mix(.45,1.25,step(.5,s)),mix(.3,step(r,.22)+.6*step(abs(r-.5),.05),dn)*.7); float ax=abs(p.x-.5); c=mix(c,gold*.7,step(abs(ax-.05),.012)*step(.55,p.y)); c=mix(c,vec3(.02),step(ax,.012)*step(.55,p.y)*step(.6,fract(p.y*26.))); }
      else if(ty<3.5){ vec3 k=s<2.?(h21(floor(vWP.xz*1.7))<.5?vec3(.02):vec3(.42,.03,.04)):vec3(.02); vec2 g=p*vec2(13.,34.); float a=abs(fract(g.x+g.y)-.5),e=abs(fract(g.x-g.y)-.5); float m=max(step(a,.10),step(e,.10)); float bd=step(p.y,.24)*step(.09,p.y); m=mix(m,step(.45,fract(p.y*28.)),bd); c=mix(c,k,mix(.38,m,dn)*.9); if(p.y<.07&&fract(p.x*24.)>.45) discard; }
      else if(ty<4.5){ vec3 a2=.5+.5*cos(6.283*(vec3(.0,.15,.33)+s*3.1)); a2=mix(b,a2*a2*.7,.7); float r=fract(p.y*(5.+floor(s*5.))+.1*sin(p.x*20.)); vec2 g=vec2(p.x*7.,p.y*22.),f=fract(g)-.5; float pa=1.-smoothstep(.20,.27,length(f*vec2(1.,.8)+vec2(.12*sin(f.y*6.),0.))); c=mix(c,a2,step(.72,r)); c=mix(c,gold,pa*dn*step(r,.6)*.65); c=mix(c,gold,step(abs(r-.70),.02)*.8); cR=.42; gSheen=1.2; gSpk=.2; if(p.y<.07&&fract(p.x*22.)>.5) discard; }
      else if(ty<5.5){ float z=max(smoothstep(.72,.9,p.y)*step(abs(p.x-.5),.26),smoothstep(.16,.0,p.y)); vec2 g=p*vec2(30.,74.); float d=length(fract(g)-.5); c=mix(c,gold*1.3,step(d,.26)*step(.45,h21(floor(g)))*z*dn); vec2 g2=p*vec2(5.,12.); vec2 f=fract(g2)-.5; float fl=1.-smoothstep(.14,.2,length(f)*(1.+.3*cos(atan(f.y,f.x)*5.))); c=mix(c,mix(vec3(.75,.7,.6),b*.3,step(.5,s)),fl*.55*step(.35,h21(floor(g2)))); cR=.6; }
      else { float r=fract(p.y*3.+s); c=b*(.80+.2*sin(p.x*9.+s*20.)*sin(p.y*7.)); c=mix(c,vec3(.75,.68,.5),step(.8,s)*step(.7,fract(p.x*9.))*.7); }
      vec2 w=vec2(p.x*300.,p.y*500.); c*=1.-.14*(1.-smoothstep(1.5,5.,dist))*step(0.,sin(w.x)*sin(w.y)); diffuseColor.rgb=c;
    } else if(cL==21){ vec3 base=tint*tint; float s=vT.x>40.?.2:h21(floor(tint.rg*99.)); float fo=vT.x*(20.+s*14.)+sin(vT.y*2.3+s*9.)*1.2; cN=vec3(cos(fo)*.42,0.,.9); float st=0.; if(s>.45){ float r=fract(vT.y*(2.+s*5.)); st=step(.82,r)+.6*step(.4,r)*step(r,.46); } vec3 c2=mix(vec3(.9,.75,.35),vec3(.85),step(.7,s))*.7; diffuseColor.rgb=mix(base*(.84+.16*sin(fo)),c2,st*.55*step(.45,s)); vec2 w=vT*420.; diffuseColor.rgb*=1.-.12*(1.-smoothstep(2.,7.,dist))*step(0.,sin(w.x)*sin(w.y)); cR=s>.45?.42:.9; gSheen=s>.45?1.2:.7; if(s>.45) gSpk=.2;
    } else if(cL==22){ // витрина: полки с товаром и тёплый свет
      float sd=floor(vC.b*255.+.5); int ty=int(floor(vC.r*4.99)); vec3 c; vec3 wall=mix(vec3(.21,.16,.11),vec3(.30,.28,.24),h21(vec2(sd,2.)));
      if(ty==0){ vec2 g=vT*vec2(2.7,2.1); vec2 id=floor(g),f=fract(g); float r2=h21(id+7.7+sd); float nb=2.+floor(r2*5.); float bx=fract(f.x*nb),bi=floor(f.x*nb); float r3=h21(vec2(bi+id.x*7.,id.y*3.+sd)); float hg=.3+.42*r2+.1*r3; float rr=smoothstep(.5,.40,length(vec2(bx-.5,max(0.,f.y-hg+.32)*1.4)));
        vec3 it=.5+.5*cos(6.283*(vec3(.0,.12,.28)+h21(id+sd)*.9+r3*.12)); it=mix(vec3(.6,.5,.38),it,.5)*(.25+.4*r3); c=mix(wall*(.5+.5*f.y),it,rr*step(.08,f.y)); c=mix(vec3(.30,.21,.13),c,step(.055,f.y)); }
      else if(ty==1){ float n=vT.x*4.2; float i=floor(n),fx=fract(n)-.5; float r=h21(vec2(i,sd)); float top=1.75+.12*r, bot=.55+.35*r; float w=.34+.07*sin(vT.y*5.+r*9.)-.16*smoothstep(top-.28,top,vT.y); float in_=smoothstep(w,w-.05,abs(fx))*step(bot,vT.y)*step(vT.y,top); vec3 it=.5+.5*cos(6.283*(vec3(.0,.18,.35)+r*1.3)); it=mix(vec3(dot(it,vec3(.33))),it,.55)*(.16+.55*h21(vec2(i,sd+4.))); it*=.75+.25*cos(fx*15.); c=mix(wall*(.55+.35*vT.y/2.7),it,in_); c=mix(c,vec3(.4),step(abs(vT.y-1.84),.015)); }
      else if(ty==2){ c=wall*(.45+.3*smoothstep(0.,1.,vT.y)); c=mix(vec3(.17,.10,.06)*(.8+.3*fract(vT.x*3.)),c,step(.95,vT.y)); float lx=fract(vT.x*.8+.3)-.5; float dl=length(vec2(lx/.8,vT.y-2.05)); c+=vec3(1.,.66,.32)*(exp(-dl*dl*9.)*.55+smoothstep(.11,.09,dl)*1.6); float hx=fract(vT.x*1.1+sd*.1)-.5; float hd=smoothstep(.13,.11,length(vec2(hx/1.1,vT.y-1.42)))+step(abs(hx),.2)*step(.9,vT.y)*step(vT.y,1.28); c=mix(c,vec3(.10,.08,.07),clamp(hd,0.,1.)*step(.4,h21(vec2(floor(vT.x*1.1+sd*.1),sd)))); }
      else if(ty==3){ c=wall*1.5*(.6+.4*vT.y/2.7); vec2 g=vT*vec2(3.4,2.6); vec2 id=floor(g),f=fract(g)-.5; float r=h21(id+sd); float o=smoothstep(.33*(.6+.4*r),.28*(.6+.4*r),length(f*vec2(1.,.8+.6*r)+vec2(0.,.12))); vec3 it=.5+.5*cos(6.283*(vec3(.02,.3,.55)*.7+r*2.)); it=mix(vec3(.62,.45,.18),it,.5)*(.35+.5*h21(id+sd+3.)); it+=smoothstep(.14,.0,length(f-vec2(-.1,.08)))*.35; c=mix(c,it,o); c=mix(c,vec3(.55,.55,.5),step(abs(fract(g.y)-.03),.03)); }
      else { c=vec3(.5,.52,.5)*(.7+.3*vT.y/2.7); vec2 g=vT*vec2(7.,3.4); vec2 id=floor(g),f=fract(g); float r=h21(id+sd); vec3 it=mix(vec3(.75),.5+.5*cos(6.283*(vec3(.0,.33,.66)+r)),.35)*(.5+.4*r); c=mix(c,it*.6,step(.1,f.x)*step(f.x,.9)*step(.08,f.y)*step(f.y,.35+.5*r)); }
      float isg=vC.g; diffuseColor.rgb=c*mix(1.,.45,isg); cE=c*vec3(1.,.82,.58)*(.42+uNight*1.7)*(isg>.5?.8:.6); cR=mix(.8,.06,isg);
    } else if(cL==24){ diffuseColor.rgb=vec3(.92,.58,.17); cE=vec3(.80,.42,.09)*uNight*.32; cM=1.; cR=.24; vec2 g=fract(vT*vec2(1.,1.)); cN.xy=(step(g,vec2(.03))-step(.97,g))*.25+(vec2(vn(vT*3.),vn(vT*3.+9.))-.5)*.10; gSpk=.5; cR=.2+.12*vn(vT*5.);
    } else if(cL==25){ // изразцы Купола Скалы
      vec2 g=vT; vec2 f=fract(g*2.)-.5; float a=length(f); float b=abs(f.x)+abs(f.y); vec3 c=vec3(.035,.14,.36); c=mix(c,vec3(.05,.36,.45),smoothstep(.02,0.,abs(a-.36)-.05)); c=mix(c,vec3(.75,.78,.74),smoothstep(.02,0.,abs(b-.3)-.02)); c=mix(c,vec3(.72,.5,.12),smoothstep(.02,0.,a-.09));
      float band=fract(g.y/3.2); if(band<.09)c=mix(vec3(.02,.07,.25),vec3(.85),step(.5,vn(vec2(g.x*9.,g.y*7.)))); c=mix(c,vec3(.165,.27,.33)*(.86+.28*vn(g*.8)),smoothstep(.12,.8,fwidth(g.x)+fwidth(g.y))); diffuseColor.rgb=c*tint; cE=(c*.75+.10)*vec3(.90,.95,1.)*uNight*1.6; cR=.13+.1*h21(floor(g*2.)); cN.xy=(vec2(h21(floor(g*2.)),h21(floor(g*2.)+5.))-.5)*.06; gSpk=.25;
    } else if(cL==28||cL==29){ // мембрана и стекло крыши рынка: свет проходит насквозь
      float f=fract(vT.x*1.34),sm=smoothstep(.0,.035,min(f,1.-f)); float day=uSunUp*(1.-uNight); vec3 t2=tint*tint; vec3 lt=uSunC*max(uSunD.y,.15)*(cL==28?.17:.30)+uAmbC*(cL==28?.30:.70); if(cL==28){ t2*=mix(.62,1.,sm)*(.90+.10*sin(f*3.14159))*(.90+.16*vn(vWP.xz*.6)); cN=vec3(cos(f*6.2832)*.10,0.,1.); } diffuseColor.rgb=t2*(cL==28?.55:.10); cR=cL==28?.55:.08; cE=t2*lt+t2*vec3(1.,.80,.56)*uNight*(cL==28?.10:.0);
    } else if(cL==26){ diffuseColor.rgb=vec3(.17,.185,.19)*(.85+.3*vn(vT*1.3)); cM=.55; cR=.45; vec2 g=fract(vT); cN.x=(step(g.x,.05)-step(.95,g.x))*.4;
    } else { diffuseColor.rgb=tint*tint; cR=.55; cM=vC.r+vC.g+vC.b<.0?1.:0.; if(dot(tint,vec3(1.))<1.9){ cR=.38; cM=.55; } }`,
  fRough: 'roughnessFactor=cR;', fNormal: 'if(stoneT||cL==24||cL==25||cL==26||cL==21||cL==28||cL>=31){ normal=normalize(cTBN(normalize(normal),vT)*vec3(cN.xy*(gl_FrontFacing?1.:-1.),max(cN.z,.3))); }',
  fEmis: 'totalEmissiveRadiance+=cE;', fLight: 'if(cL==21){ vec3 L=(viewMatrix*vec4(uSunD,0.)).xyz; float bk=max(0.,-dot(normal,L)); reflectedLight.directDiffuse+=diffuseColor.rgb*uSunC*bk*.38*city.sun; }'
});
cityMat.onBeforeCompile = (o => (s, r) => { o(s, r); s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', 'float metalnessFactor=cM;') })(cityMat.onBeforeCompile);
export const depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
depthMat.onBeforeCompile = s => { s.uniforms.uVis = uVis; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 acol; varying vec4 vC; varying vec2 vT; ' + VISV).replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=acol; vT=uv;' + VISP); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vC; varying vec2 vT;').replace('#include <map_fragment>', '#include <map_fragment>\n int cL=int(vC.a*255.+.5); if(cL==18&&fract(vT.x*7.)>.2&&fract(vT.y+.04)>.08) discard;') };
export async function loadTextures(prog) {
  const once = t => { t.onUpdate = () => { t.onUpdate = null; t.image.data = null }; return t }; /* копия в памяти после отправки на видеокарту не нужна */
  const S = Q.mobile ? 512 : 1024, n = 21, cv = document.createElement('canvas'); cv.width = cv.height = S; const cx = cv.getContext('2d', { willReadFrequently: true });
  const A = new Uint8Array(S * S * 4 * n), B = new Uint8Array(S * S * 4 * n);
  const img = u => bitmap(u), tile = (x, im, w, h, sx, sy) => { x.setTransform(1, 0, 0, -1, 0, h); x.drawImage(im, sx, sy, w, h, 0, 0, w, h); return x.getImageData(0, 0, w, h).data };
  if (Q.mobile) { // телефону хватает 512 точек: слои лежат сеткой 7 на 3 в трёх файлах, каналы нормалей друг под другом
    const [C, N, H] = await Promise.all(['c', 'n', 'h'].map(k => img(`tex/m/${k}.webp`)));
    for (let i = 0; i < n; i++) { const sx = i % 7 * S, sy = Math.floor(i / 7) * S, o = S * S * 4 * i; A.set(tile(cx, C, S, S, sx, sy), o); let d = tile(cx, H, S, S, sx, sy); for (let q = 0; q < d.length; q += 4) A[o + q + 3] = d[q]; for (let c = 0; c < 3; c++) { d = tile(cx, N, S, S, sx, sy + c * S * 3); for (let q = 0; q < d.length; q += 4) B[o + q + c] = d[q] } for (let q = 3; q < d.length; q += 4) B[o + q] = 255; if (i % 7 === 6) prog?.(); await breathe() }
    for (const b of [C, N, H]) b.close()
  } else {
    const hs = [...Array(n)].map((_, i) => img(`tex/h${i}.jpg`));
    await Promise.all([...Array(n * 2)].map(async (_, k) => { const i = k >> 1, im = await img(`tex/${k & 1 ? 'n' : 'c'}${i}.jpg`); cx.setTransform(1, 0, 0, -1, 0, S); cx.drawImage(im, 0, 0, S, S); (k & 1 ? B : A).set(cx.getImageData(0, 0, S, S).data, S * S * 4 * i); im.close(); prog?.(); await breathe() }));
    for (let i = 0; i < n; i++) { await breathe(); const im = await hs[i]; cx.setTransform(1, 0, 0, -1, 0, S); cx.drawImage(im, 0, 0, S, S); im.close(); const d = cx.getImageData(0, 0, S, S).data; for (let q = 0, o = S * S * 4 * i; q < d.length; q += 4) A[o + q + 3] = d[q] }
  }
  const mk = (d, srgb) => { const t = new THREE.DataArrayTexture(d, S, S, n); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = Q.mobile ? 4 : 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return once(t) };
  texU.uCol.value = mk(A, true); texU.uNrm.value = mk(B, false);
  const J = D.ph = await json('tex/ph/ph.json'), w = Q.mobile ? 256 : 512, h = w * 2, EX = D.phx || [], H = new Uint8Array(w * h * 4 * (J.n + EX.length)), c2 = document.createElement('canvas'); c2.width = w; c2.height = h; const x2 = c2.getContext('2d', { willReadFrequently: true });
  if (Q.mobile) { const [P, M] = await Promise.all([img('tex/m/ph.webp'), img('tex/m/phh.webp')]); for (let i = 0; i < J.n; i++) { const o = w * h * 4 * i, k = J.h?.indexOf(i) ?? -1; H.set(tile(x2, P, w, h, i % 16 * w, (i >> 4) * h), o); if (k >= 0) { const d = tile(x2, M, w, h, k % 8 * w, (k >> 3) * h); for (let q = 0; q < d.length; q += 4) H[o + q + 3] = d[q] } await breathe() } P.close(); M.close(); prog?.() }
  else await Promise.all([...Array(J.n)].map(async (_, i) => { const im = await img(`tex/ph/${i}.jpg`); x2.setTransform(1, 0, 0, -1, 0, h); x2.drawImage(im, 0, 0, w, h); H.set(x2.getImageData(0, 0, w, h).data, w * h * 4 * i); im.close(); await breathe(); if (J.h?.includes(i)) { const m = await img(`tex/ph/${i}h.jpg`); x2.drawImage(m, 0, 0, w, h); m.close(); const d = x2.getImageData(0, 0, w, h).data, o = w * h * 4 * i; for (let q = 0; q < d.length; q += 4) H[o + q + 3] = d[q] } if (i % 3 === 0) prog?.(); await breathe() }));
  // добавочные слои (D.phx) рисует сама игра: афиши и шторы рынка
  for (const [i, f] of EX.entries()) { x2.setTransform(1, 0, 0, 1, 0, 0); x2.clearRect(0, 0, w, h); await f(c2, x2, J.n + i, J.m); const d = x2.getImageData(0, 0, w, h).data, o = w * h * 4 * (J.n + i); for (let y = 0; y < h; y++) H.set(d.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), o + y * w * 4); await breathe() }
  const t = new THREE.DataArrayTexture(H, w, h, J.n + EX.length); t.format = THREE.RGBAFormat; t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = Q.mobile ? 4 : 8; t.needsUpdate = true; texU.uPh.value = once(t);
}
// ---------- надписи: одна маска на все вывески и таблички
const PW = 2048, PH = 4096, CW = 512, CH = 128; export const signs = { n: 0, pages: [], map: new Map() };
let sc, sx;
const cell = () => { const i = signs.n++, per = (PW / CW) * (PH / CH), p = Math.floor(i / per), k = i % per; const c = k % (PW / CW), r = Math.floor(k / (PW / CW)); if (!signs.pages[p]) { sc = document.createElement('canvas'); sc.width = PW; sc.height = PH; sx = sc.getContext('2d', { willReadFrequently: true }); signs.pages[p] = sc } sx = signs.pages[p].getContext('2d'); return { x: c * CW, y: r * CH, p, uv: [p + (c * CW + 3) / PW, 1 - (r + 1) * CH / PH + 3 / PH, p + ((c + 1) * CW - 3) / PW, 1 - r * CH / PH - 3 / PH] } };
const fit = (t, f, max, size) => { do { sx.font = f.replace('$', size); if (sx.measureText(t).width <= max) break; size -= 3 } while (size > 14); return size };
export function sign(main, sub, font = 0) { const key = main + '|' + sub; if (signs.map.has(key)) return signs.map.get(key); const c = cell(); sx.fillStyle = '#fff'; sx.textAlign = 'center'; sx.textBaseline = 'middle'; const F = ['800 $px Heebo', '400 $px "Suez One"', '900 $px Rubik', '700 $px "Frank Ruhl Libre"', '400 $px "Secular One"'][font % 5] + ',Arial,sans-serif', cx = c.x + CW / 2;
  if (sub) { fit(main, F, CW - 30, 74); sx.fillText(main, cx, c.y + 46); fit(sub, '600 $px Rubik,Arial,sans-serif', CW - 40, 38); sx.fillText(sub, cx, c.y + 101) } else { fit(main, F, CW - 30, 92); sx.fillText(main, cx, c.y + 68) } signs.map.set(key, c.uv); return c.uv }
export function street(he, ar, en) { const key = 'st' + he; if (signs.map.has(key)) return signs.map.get(key); const c = cell(), cx = c.x + CW / 2; sx.fillStyle = '#fff'; sx.strokeStyle = '#fff'; sx.lineWidth = 5; sx.strokeRect(c.x + 9, c.y + 8, CW - 18, CH - 16); sx.textAlign = 'center'; sx.textBaseline = 'middle'; fit(he, '700 $px Heebo,Arial', CW - 50, 50); sx.fillText(he, cx, c.y + 37); if (ar) { fit(ar, '700 $px Cairo,Arial', CW - 50, 34); sx.fillText(ar, cx, c.y + 70) } if (en) { fit(en, '600 $px Heebo,Arial', CW - 50, 28); sx.fillText(en, cx, c.y + 100) } signs.map.set(key, c.uv); return c.uv }
export function* signTexture() { const n = signs.pages.length, A = new Uint8Array(PW * PH * n); for (const [k, p] of signs.pages.entries()) for (let y0 = 0; y0 < PH; y0 += 256) { yield; const d = p.getContext('2d').getImageData(0, y0, PW, 256).data; for (let y = y0; y < y0 + 256; y++) { let o = (k * PH + PH - 1 - y) * PW, i = (y - y0) * PW * 4 + 3; for (let x = 0; x < PW; x++, i += 4) A[o + x] = d[i] } if (y0 + 256 >= PH) p.width = 1 } const t = new THREE.DataArrayTexture(A, PW, PH, n); t.format = THREE.RedFormat; t.unpackAlignment = 1; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; t.onUpdate = () => { t.onUpdate = null; t.image.data = null }; texU.uSign.value = t }
export const STARGLSL = STAR;

/** Участок фотографии: s — вправо, t — вверх, обе от 0 до 1. Возвращает [код слоя, развёртка четырёхугольника]. */
export function photo(name, s0 = 0, t0 = 0, s1 = 1, t1 = 1, glow = false) { const [l, a, b, c, d, r] = D.ph.m[name], f = (s, t) => r ? [1 - t, s] : [a + (c - a) * s, b + (d - b) * t]; return [(glow ? L.PHE : L.PH) + l, [...f(s0, t0), ...f(s1, t0), ...f(s1, t1), ...f(s0, t1)]] }
export const photoAt = (name, s, t) => { const [, a, b, c, d, r] = D.ph.m[name]; return r ? [1 - t, s] : [a + (c - a) * s, b + (d - b) * t] };
