// Транспорт из настоящих 3D-моделей: загрузка, автомобильная краска, стекло, хром, фары и уровни детализации.
import { THREE, D, U, Q, patch, scene, clamp, texture } from './core.js';
import { json, unz } from './net.js';
import { Geo, L, cityMat, sign } from './geo.js';
import { plateGeo, plateMat } from './plates.js';
const dec = s => { if (s instanceof ArrayBuffer) return s; const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return a.buffer };
export const V = {}; const NAMES = ['suv', 'duster', 'sedan', 'prius', 'van', 'bus', 'bus2a', 'bus2b', 'bike', 'vespa', 'pigeon', 'pram_a', 'pram_b', 'pram_c', 'tram_a', 'tram_b', 'tram_c', 'tram_j'];
export async function loadVeh(prog) {
  { const t = vespaTx.value = await texture('veh/vespa.jpg'); t.flipY = false; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace }
  { const t = busTx.value = await texture(`veh/bus${Q.mobile ? '_m' : ''}.webp`); t.flipY = false; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace }
  { const t = tramTx.value = await texture('veh/tram.webp'); t.flipY = false; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace }
  await Promise.all(NAMES.map(async k => {
    const j = await json(`veh/${k}.z.json`); for (const f of ['P', 'N', 'C', 'T']) if (Array.isArray(j[f])) j[f] = await unz(j[f]); j.L = await Promise.all(j.L.map(l => Array.isArray(l) ? unz(l) : l)); const p = new Int16Array(dec(j.P)), n = j.n, P = new Float32Array(n * 3), W = new Float32Array(n * 2); for (let i = 0; i < n; i++) { P[i * 3] = p[i * 4] * j.s; P[i * 3 + 1] = p[i * 4 + 1] * j.s; P[i * 3 + 2] = p[i * 4 + 2] * j.s; const w = p[i * 4 + 3]; if (w) { W[i * 2] = j.wheels[w - 1][0]; W[i * 2 + 1] = j.wheels[w - 1][1] } }
    const at = { position: new THREE.BufferAttribute(P, 3), normal: new THREE.BufferAttribute(new Int8Array(dec(j.N)), 4, true), acol: new THREE.BufferAttribute(new Uint8Array(dec(j.C)), 4, true), awh: new THREE.BufferAttribute(W, 2) };
    if (k === 'prius') { const N = at.normal.array, C = at.acol.array; for (let i = 0; i < n; i++) { P[i * 3] *= -1; P[i * 3 + 2] *= -1; N[i * 4] *= -1; N[i * 4 + 2] *= -1; W[i * 2 + 1] *= -1; if (C[i * 4 + 3] === 3) { C[i * 4] = C[i * 4 + 1] = C[i * 4 + 2] = 255; C[i * 4 + 3] = 1 } } j.wheels.forEach(w => w[1] *= -1) } // модель такси стояла задом наперёд, а кузов был хромом
    if (j.T) at.tuv = new THREE.BufferAttribute(new Uint16Array(dec(j.T)), 2, true);
    j.geo = j.L.map(s => { const g = new THREE.BufferGeometry(); for (const a in at) g.setAttribute(a, at[a]); const b = dec(s); g.setIndex(new THREE.BufferAttribute(j.u32 ? new Uint32Array(b) : new Uint16Array(b), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9); return g }); delete j.P; delete j.N; delete j.C; delete j.L; V[k] = j; prog?.()
  }))
}
// Вершина колеса: awh.x > 0 крутится вокруг оси на высоте awh.x; awh.x < 0 суппорт, поворачивает с колесом, но не крутится; -100 подножка, на ходу убрана (build/v34-wheels).
// Угол WA: ist.x, а у колясок (ist.z < 0) пройденный путь, делённый на радиус своего колеса.
const VP = `#define WA (ist.z<0.?ist.x/awh.x:ist.x)
attribute vec4 acol; attribute vec2 awh; attribute vec4 ist; varying vec4 vC; flat varying float vCl; varying vec3 vO; varying vec3 vIc; varying vec4 vSt; vec2 rot2(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}`;
const VPOS = 'vC=acol; vCl=acol.a; vO=position; vSt=ist; vIc=instanceColor; if(awh.x<-50.){ if(ist.w>.5) transformed=vec3(0.,.3,0.); } else if(awh.x!=0.){ vec2 ax=vec2(abs(awh.x),awh.y); if(awh.x>0.) transformed.yz=rot2(transformed.yz-ax,WA)+ax; if(ist.y!=0.&&awh.y>0.){ vec2 pc=vec2(sign(position.x)*(abs(position.x)>.96?1.09:.76)*step(.3,abs(position.x)),awh.y); transformed.xz=rot2(transformed.xz-pc,-ist.y)+pc; } } else if(awh.y>0.) transformed.xz=rot2(transformed.xz,-ist.y*awh.y);';
// Класс материала берётся с одной вершины (flat), а цвет зажат в 0..1: на краях треугольника сглаживание уводит его в минус, и pow даёт NaN.
const FMAP = (glass, tx) => `int cl=int(vCl*255.+.5); vec3 b=pow(clamp(vC.rgb,0.,1.),vec3(2.2)); float r=.7,m=0.; vec3 em=vec3(0.); film=0.; float lit=max(uNight,uWet*.8); float dust=0.;
  if(cl==1){ vec3 ic=vIc; b*=ic; float gr=1.-smoothstep(.05,.35,max(ic.r,max(ic.g,ic.b))-min(ic.r,min(ic.g,ic.b))); float mt=gr*(1.-smoothstep(.45,.8,ic.g))*step(.02,ic.g); m=mt*.55; r=.17; gSpk=(.35+mt)*.2; dust=1.; }
  else if(cl==2){ b=vec3(.012,.016,.017); r=.04; }
  else if(cl==3){ b=max(b,vec3(.55)); m=1.; r=.09; }
  else if(cl==4){ r=.88; b=max(b,vec3(.012)); dust=${tx === busTx ? '.55' : '1.6'}; }
  else if(cl==5){ r=.08; em=vec3(1.,.95,.85)*(.35+lit*5.)*vSt.w; b=vec3(.7); m=.4; }
  else if(cl==6){ r=.12; b=max(b,vec3(.25,.005,.005)); em=vec3(1.,.02,.01)*(lit*.7+vSt.z*2.6)*vSt.w; }
  else if(cl==7){ m=.92; r=.30; dust=.8; }
  else if(cl==8){ r=.85; em=b*lit*.9*vSt.w; }
  else if(cl==9){ r=.15; em=b*.15; }
  else if(cl==10){ r=.10; }
  else if(cl==11){ em=b*2.; }
  else if(cl==12){ b*=vIc; r=.82; gSheen=.5; dust=.12; }
  ${tx === busTx ? `if(cl==13||cl==15){ vec3 tb=texture2D(uTx,vTu).rgb; b=tb; if(cl==13){ r=mix(.16,.34,smoothstep(.02,.2,max(tb.r,max(tb.g,tb.b)))); gSpk=0.; dust=.45; } else { r=.05; film=smoothstep(.10,.22,max(tb.r,max(tb.g,tb.b))); b=mix(vec3(.012,.016,.017),tb,film); } }` : tx ? `{ vec3 tt=texture2D(uTx,vTu).rgb; float pa=smoothstep(.35,.65,tt.g),me=smoothstep(.35,.65,tt.b)*(1.-pa); float l=pow(tt.r,2.2); b=mix(mix(vec3(l)*vec3(1.,.97,.92)*.8+.006,vec3(.5+.3*l),me),vIc*mix(.45,1.,tt.r),pa); m=me*.95; r=mix(mix(.62,.2,me),.2,pa); gSpk=0.; dust=.7; }` : ''}
  if(dust>0.){ float dk=dust*(.55*exp(-max(vO.y,0.)*3.2)+.10*smoothstep(.45,.8,vn(vO.xz*2.3+vO.y*3.)))*(1.-uWet*.8); b=mix(b,vec3(.33,.28,.21),clamp(dk,0.,.7)); r=mix(r,.8,clamp(dk*1.3,0.,.85)); m*=1.-clamp(dk,0.,.8); gSpk*=1.-dk; }
  diffuseColor.rgb=b; ${glass ? 'diffuseColor.a=.42;' : ''}`;
// Трамвай: створки дверей ездят в шейдере (ist.x правый борт, ist.y левый), строка табло и тормоз в ist.z, фары в ist.w. Класс 16 нос: стекло там, где в атласе прозрачно.
const VTRAM = 'vC=acol; vCl=acol.a; vO=position; vSt=ist; vIc=instanceColor; vTu=tuv; { float cl_=floor(acol.a*255.+.5); if(awh.x!=0.&&cl_<100.){ float op=awh.x>0.?ist.y:ist.x; transformed.x+=awh.x*.085*smoothstep(0.,.22,op); transformed.z+=awh.y*smoothstep(.12,1.,op); } float q_=ist.z-64.*floor(ist.z/64.); if(cl_==18.) vTu.y+=26./1024.*floor(q_/2.); if(cl_==19.) vTu.y+=42./1024.*floor(ist.z/64.); }';
const FTRAM = glass => `int cl=int(vCl*255.+.5); vec3 b=pow(clamp(vC.rgb,0.,1.),vec3(2.2)); float r=.7,m=0.; vec3 em=vec3(0.); film=0.; float lit=max(uNight,uWet*.5); float dust=0.; float cab=.10+lit*.55; float brk=mod(vSt.z,2.);
  if(cl==1){ m=.15; r=.42; gSpk=.04; dust=.8; }
  else if(cl==2){ b=vec3(.012,.018,.019); r=.04; }
  else if(cl==3){ b=max(b,vec3(.5)); m=1.; r=.22; em=b*lit*.12; }
  else if(cl==4){ r=.8; }
  else if(cl==5){ float on=step(.5,vSt.w); r=.08; em=b*b*(.4+lit*5.)*on; b=vec3(.62); m=.4; }
  else if(cl==6){ float on=step(vSt.w,-.5); r=.12; em=vec3(1.,.03,.01)*(.35+lit*.7+brk*2.6)*on; b=vec3(.2,.01,.01); }
  else if(cl==10){ r=.26; em=b*lit*.06; }
  else if(cl==16){ vec4 tt=texture2D(uTx,vTu); b=tt.rgb; ${glass ? 'if(tt.a>.72) discard; b=vec3(.012,.018,.019); r=.04;' : 'if(tt.a<.72&&vC.r>.5) discard; if(tt.a<.72){ b=vec3(.012,.016,.018); r=.05; } else { float s_=smoothstep(.12,.35,tt.g); m=.15*s_; r=mix(.30,.42,s_); gSpk=.04*s_; dust=.8*s_; }'} }
  else if(cl==17){ vec4 tt=texture2D(uTx,vTu); if(tt.a<.6) discard; b=tt.rgb; r=vC.r; em=b*cab*.8; }
  else if(cl==18||cl==19){ b=texture2D(uTx,vTu).rgb; r=.4; em=b*(cl==19?3.2:1.7); }
  else if(cl==20){ r=.55; em=b*cab; }
  else if(cl==21){ em=vec3(1.,.97,.90)*(.8+lit*1.3); }
  else if(cl==22){ r=.05; b=vec3(.014,.019,.021); em=vec3(1.,.93,.80)*lit*.32*smoothstep(1.,1.8,vO.y); }
  if(dust>0.){ float dk=dust*(.40*exp(-max(vO.y-.1,0.)*4.)+.07*smoothstep(.45,.8,vn(vO.xz*2.3+vO.y*3.)))*(1.-uWet*.8); b=mix(b,vec3(.33,.28,.21),clamp(dk,0.,.7)); r=mix(r,.8,clamp(dk*1.3,0.,.85)); m*=1.-clamp(dk,0.,.8); gSpk*=1.-dk; }
  diffuseColor.rgb=b; ${glass ? 'diffuseColor.a=.30;' : ''}`;
const mkMat = (glass, tx) => { const mat = patch(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, side: THREE.DoubleSide, shadowSide: THREE.BackSide, transparent: glass, depthWrite: !glass }), { mv: !glass, key: 'veh' + (glass ? 'G' : '') + (tx === busTx ? 'B' : tx === tramTx ? 'R' : tx ? 'T' : ''), refl: 1, uniforms: tx ? { uTx: tx } : {}, vPars: VP + (tx ? 'attribute vec2 tuv; varying vec2 vTu;' : ''), vPos: tx === tramTx ? VTRAM : VPOS + (tx ? 'vTu=tuv;' : ''), vNormal: tx === tramTx ? '' : 'if(awh.x>0.) objectNormal.yz=rot2(objectNormal.yz,WA);', fPars: (tx ? 'uniform sampler2D uTx; varying vec2 vTu;' : '') + 'varying vec4 vC; flat varying float vCl; varying vec3 vO; varying vec3 vIc; varying vec4 vSt; float film;', fMap: tx === tramTx ? FTRAM(glass) : FMAP(glass, tx), fRough: 'roughnessFactor=r;', fEmis: 'totalEmissiveRadiance+=em;', fLight: glass ? (tx === tramTx ? 'if(vCl<2.) diffuseColor.a=clamp(.24+.7*pow(1.-saturate(abs(dot(normal,geometryViewDir))),3.),0.,1.); else ' : tx ? 'if(film>0.||vCl>.058) diffuseColor.a=max(film*.96,vTu.y>.786?.40:.72); else ' : '') + 'diffuseColor.a=clamp(.40+.75*pow(1.-saturate(abs(dot(normal,geometryViewDir))),3.),0.,1.);' : '' });
  mat.onBeforeCompile = (o => (s, q) => { o(s, q); s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', 'float metalnessFactor=m;').replace('#include <color_fragment>', '') })(mat.onBeforeCompile); return mat };
/** Коляски, собранные за кадр: [вид, x, z, угол, цвет, пройденный путь]. */
export const prams = [];
const busTx = { value: null }, tramTx = { value: null };
export const vehMat = mkMat(false), busMat = mkMat(false, busTx), busGlass = mkMat(true, busTx), vehGlass = mkMat(true), vespaTx = { value: null }, vespaMat = mkMat(false, vespaTx), tramMat = mkMat(false, tramTx), tramGlass = mkMat(true, tramTx);
const pools = {}, M4 = new THREE.Matrix4();
/** Пул одного вида: каждый кадр собираем видимые экземпляры и раскладываем по уровням. */
function pool(k, cap, extra, plates) {
  const g = V[k].geo, mk = (geo, mat, n, sh) => { const q = geo.clone(); for (const a of ['position', 'normal', 'acol', 'awh', 'tuv']) if (geo.attributes[a]) q.setAttribute(a, geo.attributes[a]); const st = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); st.setUsage(THREE.DynamicDrawUsage); q.setAttribute('ist', st); const m = new THREE.InstancedMesh(q, mat, n); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = sh; m.receiveShadow = true; m.count = 0; scene.add(m); return m };
  const near = k === 'tram_j' ? 32 : Q.mobile ? (k.startsWith('tram') ? 6 : 5) : 14, mat = k === 'vespa' ? vespaMat : /^bus/.test(k) ? busMat : /^tram/.test(k) ? tramMat : vehMat, pm = plates && (() => { const n = near + Math.min(cap, 60), g = plateGeo(plates), a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iPl', a); const m = new THREE.InstancedMesh(g, plateMat(), n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.receiveShadow = true; m.count = 0; scene.add(m); return m })(); return pools[k] = { l: [mk(g[0], mat, near, true), g[1].index.count ? mk(g[1], mat === busMat ? busGlass : mat === tramMat ? tramGlass : vehGlass, near, false) : null, mk(g[2], mat, Math.min(cap, 60), true), mk(g[3], mat, cap, false), extra ? mk(extra, cityMat, near + Math.min(cap, 60), false) : null, pm], n: [0, 0, 0], near, mid: Math.min(cap, 60), cap }
}
export function initPools() {
  // передний и задний номер 520 на 110 мм
  const two = (zf, zb, yf, yb) => [[0, -.26, .26, yf - .055, yf + .055, zf, 1], [0, -.26, .26, yb - .055, yb + .055, zb, -1]];
  pool('suv', 260, null, two(2.245, -2.247, .47, .86)); pool('duster', 260, null, two(2.15, -2.13, .5, .79)); pool('sedan', 260, null, two(2.33, -2.337, .44, .66));
  { const g = new Geo(64), uv = sign('מונית', 'TAXI', 2); for (const s of [1, -1]) g.quad([-.21 * s, 1.52, -.1 + .075 * s], [.21 * s, 1.52, -.1 + .075 * s], [.19 * s, 1.67, -.1 + .03 * s], [-.19 * s, 1.67, -.1 + .03 * s], [255, 220, 90], L.SIGN, [uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]]); pool('prius', 200, g.geometry(), two(2.245, -2.195, .42, .68)) }
  pool('van', 60, null, two(2.91, -2.89, .52, .68));
  // автобусы «Эгед»: номера, табло на лбу, номер маршрута у двери и сзади
  pool('bus', 24, null, [[0, -.26, .26, .345, .455, 5.668, 1], [0, -.26, .26, .52, .63, -6.36, -1], [2, -.68, .68, 2.50, 2.74, x => 5.64 - .088 - .098 * x * x, 1], [3, .28, .62, 2.12, 2.36, -6.345, -1], [3, 3.45, 3.85, 2.26, 2.46, -1.235, 'R']]);
  pool('bus2a', 14, null, [[0, -.26, .26, .345, .455, 5.748, 1], [2, -.70, .70, 2.47, 2.73, x => 5.72 - .086 - .098 * x * x, 1], [3, 3.40, 3.80, 2.18, 2.38, -1.235, 'R']]); pool('bus2b', 14, null, [[0, -.26, .26, .52, .63, -6.64, -1], [3, .28, .62, 2.06, 2.30, -6.625, -1]]);
  pool('bike', 80); for (const k of ['pram_a', 'pram_b', 'pram_c']) pool(k, 40); pool('vespa', 160, null, [[1, -.0775, .0975, .325, .502, -.872, -1]]); pool('tram_a', 28); pool('tram_b', 28); pool('tram_c', 14); pool('tram_j', 56)
}
export const beginVeh = () => { for (const k in pools) pools[k].n = [0, 0, 0] };
const ONE = new THREE.Color(1, 1, 1);
/** d — расстояние до игрока, st — [угол колёс, поворот, стоп-сигнал, включён ли свет]. */
export function putVeh(k, mat, d, col, st, pl) {
  const p = pools[k], S = k.startsWith('tram') || k.startsWith('bus') ? 2.2 : 1; let l = d < (Q.mobile ? 9 : 24) * S && p.n[0] < p.near ? 0 : d < (Q.mobile ? 34 : 75) * S && p.n[1] < p.mid ? 1 : 2; if (l === 2 && S > 2 && k[0] === 't' && p.n[1] < p.mid) l = 1; if (l === 2 && p.n[2] >= p.cap) return; const i = p.n[l]++, put = m => { if (!m) return; m.setMatrixAt(i, mat); m.setColorAt(i, col || ONE); m.geometry.attributes.ist.setXYZW(i, st[0], st[1], st[2], st[3]) };
  if (l === 0) { put(p.l[0]); put(p.l[1]) } else put(p.l[l + 1]); if (l < 2 && p.l[4]) { const m = p.l[4], q = l === 0 ? i : p.near + i; m.setMatrixAt(q, mat) } if (l < 2 && p.l[5] && pl) { const m = p.l[5], q = l === 0 ? i : p.near + i; m.setMatrixAt(q, mat); m.geometry.attributes.iPl.setXYZW(q, pl[0], pl[1], pl[2], pl[3]) }
}
const Z = new THREE.Matrix4().makeScale(0, 0, 0);
export function endVeh() { for (const k in pools) { const p = pools[k], n = p.n; [[p.l[0], n[0]], [p.l[1], n[0]], [p.l[2], n[1]], [p.l[3], n[2]]].forEach(([m, c]) => { if (!m) return; m.count = c; m.visible = c > 0; if (c) { m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = m.geometry.attributes.ist.needsUpdate = true } }); for (const e of [p.l[4], p.l[5]]) if (e) { if (e === p.l[5]) e.geometry.attributes.iPl.needsUpdate = true; for (let i = n[0]; i < p.near; i++) e.setMatrixAt(i, Z); e.count = n[1] ? p.near + n[1] : n[0]; e.visible = e.count > 0; e.instanceMatrix.needsUpdate = true } } }
