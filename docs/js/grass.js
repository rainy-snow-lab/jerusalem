// Трава: настоящие травинки вокруг человека. Рядом густой газон, дальше травинки реже и шире, ещё дальше остаётся рисунок земли того же цвета.
import { THREE, D, U, Q, patch, gy, rng, scene, camera } from './core.js';
const mob = Q.mobile;
/** Общие для земли и травинок формулы: где трава, какого она цвета. Поэтому травинки и земля под ними всегда совпадают. */
export const GRASSF = `
float gh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}
float gDens(vec2 P){ return 1.-smoothstep(.655,.80,gn(P*.11+5.)*.62+gn(P*.55)*.26+gn(P*2.3)*.12); }
float gWild(vec2 P){ float a=smoothstep(110.,135.,P.y)*smoothstep(-240.,-215.,P.x),b=smoothstep(290.,320.,P.x); return max(a,b)*smoothstep(.35,.62,gn(P*.06+17.)); }
vec3 gTint(vec2 P,float wild){ float a=gn(P*.05+2.)*.6+gn(P*.21)*.4,b=gn(P*.75+9.),d=smoothstep(.50,.78,gn(P*.13+31.)*.72+gn(P*1.1)*.28);
  vec3 c=mix(vec3(.088,.128,.020),vec3(.150,.185,.036),smoothstep(.25,.75,a)); c=mix(c,vec3(.062,.112,.024),smoothstep(.62,.85,b)*.6);
  return mix(c,vec3(.235,.205,.088),d*(.30+.45*wild)); }`;
const TIER = mob ? [{ s: 1, n: 950, r: 4.4, w: .0095, seg: 1, max: 70 }, { s: 2, n: 620, r: 16, w: .019, seg: 0, max: 170 }] : [{ s: 1, n: 1700, r: 7.5, w: .0075, seg: 1, max: 150 }, { s: 2, n: 1100, r: 24, w: .013, seg: 0, max: 420 }, { s: 5, n: 460, r: 64, w: .030, seg: 0, max: 330 }];
const FL = 8, flat_ = { value: Array.from({ length: FL }, () => new THREE.Vector4(0, 0, 0, 0)) }, flatA = { value: new Float32Array(FL) }, uEyeG = { value: new THREE.Vector3() }; let T = [], K = 1, has = null, spots = [], lx = 1e9, lz = 0;
/** Прямоугольники, где трава примята: пледы. [x, z, половина ширины, половина длины, поворот] */
export const flatten = l => { spots = l; lx = 1e9 };
/** Густота по настройке графики: 1 полная, 0 без травинок. */
export const setGrass = k => { K = k };
/** Клочок газона s×s метров: у каждой травинки корень, край, высота вдоль стебля и своё случайное число. */
function tile({ s, n, seg }, seed) {
  const r = rng(seed), P = [], B = [], I = []; for (let i = 0; i < n; i++) { const x = r() * s, z = r() * s, a = r() * 6.2832, q = r(), k = P.length / 3, v = (e, t) => { P.push(x, t, z); B.push(e, a, q, r()) }; const h = B.length;
    if (seg) { v(-1, 0); v(1, 0); v(-.78, .5); v(.78, .5); v(0, 1); I.push(k, k + 1, k + 3, k, k + 3, k + 2, k + 2, k + 3, k + 4) } else { v(-1, 0); v(1, 0); v(0, 1); I.push(k, k + 1, k + 2) } const o = B[h + 3]; for (let j = h + 3; j < B.length; j += 4) B[j] = o }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(P.length), 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(B, 4)); g.setIndex(I); return g
}
const VPARS = `attribute vec4 aB; attribute vec3 iT; uniform sampler2D uGndV,uTopV; uniform highp sampler2D uGroundV; uniform vec4 uWorldV; uniform float uTimeV; uniform vec3 uCamV,uEyeG; uniform vec4 uTier; uniform vec4 uFlat[${FL}]; uniform float uFlatA[${FL}]; varying vec3 vGc; varying float vGt;
${GRASSF}
/* высота той же сетки треугольников, по которой нарисована земля */
float gY(vec2 p){ vec2 q=(p-uWorldV.xy)/4.; ivec2 i=ivec2(floor(q)); vec2 f=q-vec2(i); float a=texelFetch(uGroundV,i,0).r,b=texelFetch(uGroundV,i+ivec2(1,0),0).r,c=texelFetch(uGroundV,i+ivec2(0,1),0).r,d=texelFetch(uGroundV,i+ivec2(1,1),0).r; return f.x+f.y<1.?a+(b-a)*f.x+(c-a)*f.y:d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y); }`;
const VMAIN = `vec3 gp=vec3(0.); { float s=uTier.x; vec2 l=position.xz-s*.5; float ro=iT.z; l=ro<1.?l:ro<2.?vec2(-l.y,l.x):ro<3.?-l:vec2(l.y,-l.x); vec2 R=iT.xy+s*.5+l; float t=position.y,q=aB.z,q2=aB.w,d=distance(R,uCamV.xz);
  vec3 sd=(textureLod(uGndV,(R-uWorldV.xy)/uWorldV.zw,0.).rgb*255.-128.)/24.; float ed=sd.b+(gn(R*3.)-.5)*.5; if(sd.r>-.1||sd.g>-.1) ed=-1.;
  float y=gY(R),wild=gWild(R),dn=gDens(R); float keep=step(q2,dn*smoothstep(-.05,.35,ed)*1.02)*step(.02,ed+.05);
  keep*=step(texture2D(uTopV,(R-uWorldV.xy)/uWorldV.zw).r-y,.6);
  /* на границе круга травинки не исчезают разом, а становятся ниже */
  float fo=smoothstep(uTier.y,uTier.y*.72,d+q2*uTier.y*.16); float nearK=uTier.z>0.?smoothstep(uTier.z*.45,uTier.z*.95,d):1.;
  for(int i=0;i<${FL};i++){ vec4 f=uFlat[i]; if(f.z>0.){ vec2 e=R-f.xy; float c=cos(uFlatA[i]),k=sin(uFlatA[i]); e=abs(vec2(e.x*c-e.y*k,e.x*k+e.y*c)); if(e.x<f.z&&e.y<f.w) keep=0.; } }
  float h=(.045+.075*q*q+.030*q2)*(.60+.95*gn(R*.9+3.))*(.7+.6*gn(R*5.))*mix(1.,2.6+1.6*step(.8,q),wild)*(.55+.45*smoothstep(0.,.8,ed))*(.6+.4*dn)*fo; h*=1.+.35*smoothstep(8.,30.,d);
  float w=max(uTier.w*(.75+.5*q2),d*.00115)*mix(.75,1.,nearK)*mix(1.,1.25,wild); float a=aB.y+ro*1.5708; vec2 sd2=vec2(cos(a),sin(a)),ln=vec2(-sd2.y,sd2.x);
  float wv=sin(uTimeV*1.7+R.x*.55+R.y*.35)*.5+sin(uTimeV*2.9+R.x*1.7-R.y*1.1+q*6.)*.28; float gu=.25+.75*gn(R*.10-vec2(uTimeV*.35,uTimeV*.2)); vec2 bend=ln*(.30+.75*q2)+vec2(.8,.45)*wv*gu*.55;
  vec2 pf=R-uEyeG.xz; float pd=length(pf); bend+=pf/max(pd,.05)*(1.-smoothstep(.12,.42,pd))*1.6;
  float tt=t*t; vec2 off=bend*h*tt; float up=h*t*(1.-.22*min(dot(bend,bend),1.6)*t);
  gp=vec3(R.x+sd2.x*aB.x*w*.5+off.x,y+up-.004,R.y+sd2.y*aB.x*w*.5+off.y); if(keep<.5||h<.004) gp=vec3(R.x,y-1.,R.y);
  vec3 gN=normalize(vec3(gY(R-vec2(1.,0.))-gY(R+vec2(1.,0.)),2.,gY(R-vec2(0.,1.))-gY(R+vec2(0.,1.)))); objectNormal=normalize(gN+vec3(ln.x,0.,ln.y)*(.28+.25*t)*sign(q-.5));
  vec3 c=gTint(R,wild); c*=.62+.75*q; c=mix(c,vec3(.27,.225,.105),step(.93-.10*wild,q2/max(dn,.2))*.75); c=mix(c,c*vec3(1.40,1.22,.75),t*.6); /* у корней темно, но издалека тёмные корешки рябят, там они светлее */ vGc=c*mix(mix(.20,.95,smoothstep(2.5,12.,d)),1.22,t); vGt=t; }`;
// тот же рисунок проплешин, что gDens в шейдере: пледы ложатся только на густую траву
const fc = v => v - Math.floor(v), gh = (x, y) => { let a = fc(x * .1031), b = fc(y * .1031), c = a; const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return fc((a + b) * c) }, gn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (gh(i, j) * (1 - u) + gh(i + 1, j) * u) * (1 - v) + (gh(i, j + 1) * (1 - u) + gh(i + 1, j + 1) * u) * v };
export const dens = (x, z) => { const k = Math.min(1, Math.max(0, (gn(x * .11 + 5, z * .11 + 5) * .62 + gn(x * .55, z * .55) * .26 + gn(x * 2.3, z * 2.3) * .12 - .655) / .145)); return 1 - k * k * (3 - 2 * k) };
export function buildGrass() {
  const { w, h, x0, z0 } = D.city, g = D.ground, im = g.d.data, s = 1; has = new Uint8Array(w * h >> 2); const W = w >> 1; // есть ли трава в клетке 2 м
  for (let z = 0; z < h; z += 2) for (let x = 0; x < w; x += 2) { let on = 0; for (let j = 0; j < 2 && !on; j++) for (let i = 0; i < 2; i++) { const k = (Math.floor((z + j) * g.h / h) * g.w + Math.floor((x + i) * g.w / w)) * 4; if (im[k + 2] > 122 && im[k] < 130 && im[k + 1] < 130) { on = 1; break } } has[(z >> 1) * W + (x >> 1)] = on }
  // общая карта высот хранит шаг 6 см, для травинок это много: своя, точная
  const hg = new THREE.DataTexture(D.terr, D.tw, D.th, THREE.RedFormat, THREE.FloatType); hg.minFilter = hg.magFilter = THREE.NearestFilter; hg.needsUpdate = true;
  T = TIER.map((t, i) => {
    const geo = tile(t, 40 + i), A = new THREE.InstancedBufferAttribute(new Float32Array(t.max * 3), 3); A.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('iT', A); geo.instanceCount = 0; const lt = { value: new THREE.Vector4(t.s, t.r, i ? TIER[i - 1].r : 0, t.w) };
    const mat = patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .62, metalness: 0 }), { key: 'grass', uniforms: { uGndV: { value: D.gndTex }, uGroundV: { value: hg }, uTopV: U.uTop, uWorldV: U.uWorld, uTimeV: U.uTime, uCamV: U.uCam, uEyeG, uTier: lt, uFlat: flat_, uFlatA: flatA }, vPars: VPARS, vNormal: VMAIN, vPos: 'transformed=gp;', fPars: 'varying vec3 vGc; varying float vGt;', fMap: 'diffuseColor.rgb=vGc*mix(1.,.62,uWet);', fNormal: 'normal=normalize((viewMatrix*vec4(vWN,0.)).xyz);',
      fLight: '{ float bk=max(0.,dot(normalize(vWP-uCam),uSunD)); reflectedLight.directDiffuse+=diffuseColor.rgb*uSunC*vec3(1.1,1.15,.45)*(.10+.55*bk*bk)*vGt*city.sun; reflectedLight.directSpecular*=.35*vGt; reflectedLight.indirectSpecular*=.5*vGt; }' });
    const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.visible = false; scene.add(m); return { ...t, m, A, geo }
  })
}
const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), sp = new THREE.Sphere(new THREE.Vector3(), 1);
/** Каждый кадр выбирает клочки, которые видны и где есть трава, от ближних к дальним. */
export function updateGrass(p) {
  uEyeG.value.set(p.x, p.y, p.z); const { x0, z0, w, h } = D.city, W = w >> 1; if (!has) return;
  if (Math.hypot(p.x - lx, p.z - lz) > 2) { lx = p.x; lz = p.z; const l = spots.map(q => [Math.hypot(q[0] - lx, q[1] - lz), q]).filter(q => q[0] < 40).sort((a, b) => a[0] - b[0]); for (let i = 0; i < FL; i++) { const q = l[i]?.[1]; if (q) { flat_.value[i].set(q[0], q[1], q[2], q[3]); flatA.value[i] = q[4] } else flat_.value[i].set(0, 0, 0, 0) } }
  fr.setFromProjectionMatrix(pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const cx = camera.position.x, cz = camera.position.z;
  for (const t of T) {
    const s = t.s, R = t.r, a = t.A.array, L = []; if (K > 0) for (let j = Math.floor((cz - R) / s); j <= (cz + R) / s; j++) for (let i = Math.floor((cx - R) / s); i <= (cx + R) / s; i++) { const X = i * s, Z = j * s, d = Math.hypot(X + s / 2 - cx, Z + s / 2 - cz); if (d > R + s * .7) continue; let on = false; for (let v = Z; v < Z + s + 1.9 && !on; v += 2) for (let u = X; u < X + s + 1.9; u += 2) { const q = Math.floor((u - x0) / 2), e = Math.floor((v - z0) / 2); if (q >= 0 && e >= 0 && q < W && e < h >> 1 && has[e * W + q]) { on = true; break } } if (!on) continue; if (d > s) { sp.center.set(X + s / 2, gy(X + s / 2, Z + s / 2), Z + s / 2); sp.radius = s * .75 + .8; if (!fr.intersectsSphere(sp)) continue } L.push([d, X, Z, (i * 7 + j * 13 + (i * j & 3)) & 3]) }
    L.sort((a, b) => a[0] - b[0]); const n = Math.min(t.max, L.length); for (let i = 0; i < n; i++) { a[i * 3] = L[i][1]; a[i * 3 + 1] = L[i][2]; a[i * 3 + 2] = L[i][3] + .5 } t.A.needsUpdate = n > 0; t.geo.instanceCount = n; t.m.visible = n > 0; t.geo.setDrawRange(0, Math.floor(t.n * K) * (t.seg ? 9 : 3))
  }
}
