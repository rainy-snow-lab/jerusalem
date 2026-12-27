// Израильские номера и табло маршрутов: у каждой машины свой номер, цифры собирает шейдер из одной текстуры.
import { THREE, Q, patch } from './core.js';
// маршруты «Эгед» в Иерусалиме: номер и конечная
export const ROUTES = [['22', 'תלפיות'], ['7', 'רמת רחל'], ['13', 'תלפיות'], ['51', 'מקור ברוך'], ['74', 'הר חומה'], ['71', 'מהיר'], ['1', 'הכותל המערבי'], ['32', 'גילה']];
const DW = 64, LW = 1024, LH = 64;
function atlas() { // верх: цифры, точка, синяя полоса с флагом; ниже по строке на маршрут
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 1024, 128); x.fillStyle = '#0c0b08'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = '700 122px "Heebo","Rubik","Arial Narrow",Arial,sans-serif';
  for (let i = 0; i < 10; i++) { const w = x.measureText(i).width; x.save(); x.translate(i * DW + 32, 109); x.scale(Math.min(1, 57 / w), 1.06); x.fillText(i, 0, 0); x.restore() } x.fillRect(10 * DW + 20, 56, 24, 17);
  { const X = 704, w = 64; x.fillStyle = '#1140a0'; x.fillRect(X, 0, w, 128); x.fillStyle = '#fff'; x.fillRect(X + 7, 8, 50, 35); x.fillStyle = x.strokeStyle = '#1d4fb8'; x.fillRect(X + 7, 12, 50, 5); x.fillRect(X + 7, 34, 50, 5); x.lineWidth = 2; for (const s of [1, -1]) { x.beginPath(); for (let k = 0; k < 4; k++) { const a = k * 2.0944 - s * 1.5708; x[k ? 'lineTo' : 'moveTo'](X + 32 + Math.cos(a) * 8, 25.5 + Math.sin(a) * 8) } x.stroke() } x.fillStyle = '#fff'; x.font = '800 40px Heebo,Arial,sans-serif'; x.fillText('IL', X + 32, 80); x.font = '700 17px Heebo,Arial,sans-serif'; x.fillText('ישראל', X + 32, 101); x.font = '700 15px Arial,sans-serif'; x.fillText('إسرائيل', X + 32, 120) }
  const t = document.createElement('canvas'); t.width = 170; t.height = 16; const y = t.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#000'; x.fillRect(0, 128, 1024, 896); ROUTES.forEach(([n, d], r) => { y.fillStyle = '#000'; y.fillRect(0, 0, 170, 16); y.fillStyle = '#fff'; y.textBaseline = 'middle'; y.font = '700 17px Heebo,Arial,sans-serif'; y.textAlign = 'center'; y.fillText(n, 16, 9); y.direction = 'rtl'; y.font = '600 16px Heebo,Arial,sans-serif'; y.fillText(d, 104, 8, 126); const p = y.getImageData(0, 0, 170, 16).data; for (let j = 0; j < 16; j++) for (let i = 0; i < 170; i++) { x.fillStyle = p[(j * 170 + i) * 4] > 118 ? '#fff' : '#161616'; x.fillRect(i * 6 + 1, 128 + r * 112 + 4 + j * 6.5, 4.6, 5) } });
  const T = new THREE.CanvasTexture(c); T.flipY = false; T.colorSpace = THREE.NoColorSpace; T.anisotropy = 8; return T
}
const uP = { uPlT: { value: null } };
const FM = `vec2 q=vPk.yz; vec3 b; float r=.42; vec3 em=vec3(0.); int kd=int(vPk.x+.5);
  if(kd<2){ int f8=int(vPl.x+.5)==8?1:0; int nd=7+f8; float asp=kd==0?4.727:.943; b=vec3(.96,.62,.02); vec2 e=vec2(q.x*asp,q.y),L=vec2(asp,1.); float ed=min(min(e.x,L.x-e.x),min(e.y,L.y-e.y)); 
    vec2 g=vec2(-1.); float X=-1.; int k0=0,n=nd; float tot,x0,x1,yy; int dA=f8==1?3:2,dB=5;
    if(kd==0){ x0=.105; x1=.985; yy=(q.y-.10)/.80; if(f8==0){ x0=.125; x1=.965; } } else if(q.y<.5){ x0=.05; x1=.95; yy=(q.y-.07)/.41; n=5; } else { x0=.26; x1=f8==1?.95:.78; yy=(q.y-.52)/.41; k0=5; n=nd; }
    int cnt=n-k0; float dots=(kd==0?2.:k0==0?1.:0.)*.42; tot=float(cnt)+dots; float t=(q.x-x0)/(x1-x0)*tot; float a=0.; int hit=-2; float fr=0.;
    for(int i=k0;i<n;i++){ if(((i==dA)||(i==dB))&&i>k0){ if(t>=a&&t<a+.42){ hit=10; fr=(t-a)/.42*.5+.25; } a+=.42; } if(t>=a&&t<a+1.){ int nh=nd-4; float v=i<nh?vPl.y:vPl.z; int pw=i<nh?nh-1-i:3-(i-nh); float p=pw==0?1.:pw==1?10.:pw==2?100.:1000.; hit=int(mod(floor(v/p+.0005),10.)+.5); fr=t-a; } a+=1.; }
    float sc=tot/(x1-x0); vec2 dx=vec2(dFdx(q.x)*sc/16.,dFdx(q.y)/6.4),dy=vec2(dFdy(q.x)*sc/16.,dFdy(q.y)/6.4);
    if(hit>=0&&yy>0.&&yy<1.){ float k=textureGrad(uPlT,vec2((float(hit)+clamp(fr,.03,.97))/16.,yy*.125),dx,dy).r; b=mix(vec3(.012),b,k); }
    vec4 bd=kd==0?vec4(.012,.05,.082,.95):vec4(.05,.53,.22,.95); if(q.x>bd.x&&q.x<bd.z&&q.y>bd.y&&q.y<bd.w){ vec2 u=(q-bd.xy)/(bd.zw-bd.xy); b=pow(textureGrad(uPlT,vec2((11.+clamp(u.x,.02,.98))/16.,u.y*.125),dFdx(q)/vec2((bd.z-bd.x)*16.,8.*(bd.w-bd.y)),dFdy(q)/vec2((bd.z-bd.x)*16.,8.*(bd.w-bd.y))).rgb,vec3(2.2)); }
    if(ed<.035) b=vec3(.015); em=b*uNight*.10;
  } else { float rw=floor(vPl.w+.5); vec2 u=vec2(kd==2?q.x:q.x*.185,(128.+rw*112.+q.y*112.)/1024.); float k=texture2D(uPlT,u).r; float on=smoothstep(.3,.7,k); b=vec3(.012); em=vec3(1.,.42,.05)*on*(2.1+uNight*2.2); r=.25; }
  diffuseColor.rgb=b;`;
let mat = null;
export function plateMat() { if (mat) return mat; uP.uPlT.value = atlas(); return mat = patch(new THREE.MeshStandardMaterial({ roughness: .42, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { key: 'plate', uniforms: uP, vPars: 'attribute vec3 pk; attribute vec4 iPl; varying vec3 vPk; flat varying vec4 vPl;', vPos: 'vPk=pk; vPl=iPl;', fPars: 'uniform sampler2D uPlT; varying vec3 vPk; flat varying vec4 vPl;', fMap: FM, fRough: 'roughnessFactor=r;', fEmis: 'totalEmissiveRadiance+=em;' }) }
/** Список табличек: [вид, x0, x1, y0, y1, z или функция z(x), сторона (1 вперёд, -1 назад, 'R' правый борт)]. */
export function plateGeo(list) {
  const P = [], K = [], I = []; for (const [kd, x0, x1, y0, y1, z, s] of list) { const n = typeof z === 'function' ? 8 : 1; for (let i = 0; i <= n; i++) for (const v of [0, 1]) { const t = i / n, y = y1 + (y0 - y1) * v; if (s === 'R') P.push(z, y, x0 + (x1 - x0) * t); else { const x = s > 0 ? x0 + (x1 - x0) * t : x1 + (x0 - x1) * t; P.push(x, y, n > 1 ? z(x) : z) } K.push(kd, t, v) } const b = P.length / 3 - (n + 1) * 2; for (let i = 0; i < n; i++) { const a = b + i * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2) } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('pk', new THREE.BufferAttribute(new Float32Array(K), 3)); g.setIndex(I); g.computeVertexNormals(); return g
}
/** Номер по виду машины: семь цифр у машин до 2017 года, восемь у новых; у такси окончание 25 или 26, у автобусов «Эгед» 69. */
export function number(k, r) {
  const i = n => Math.floor(r() * n), p = (a, b, c) => [7, a * 10 + Math.floor(b / 100), b % 100 * 100 + c, 0]; if (k.startsWith('bus')) { const q = p(75 + i(4), 100 + i(900), 69); q[3] = i(ROUTES.length); return q } if (k === 'prius') return p(20 + i(70), 100 + i(900), 25 + i(2));
  if (r() < .45) return p(10 + i(80), 100 + i(900), 1 + i(39)); const a = 100000 + i(900000), b = a * 100 + 1 + i(4); return [8, Math.floor(b / 1e4), b % 1e4, 0]
}
