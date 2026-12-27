// Уличные кошки: скелет, позы и поведение. Сидят, умываются, лежат, дремлют, гуляют, подходят к игроку и уступают дорогу людям и машинам.
import { THREE, D, Q, patch, gy, rng, lerp, clamp, scene, texture } from './core.js';
import { json, unz } from './net.js';
import { collide } from './city.js';
import { crowd, stills, shove, railDist } from './ways.js';
import { carsNear } from './drive.js';
import { poser, CLIPS, OFF, ROWS, GROUND, STRIDE, TROT } from './catpose.js';
const S = .27, FAR = 45, MAX = Q.mobile ? 14 : 28, h16 = THREE.DataUtils.toHalfFloat, M4 = new THREE.Matrix4(), qu = new THREE.Quaternion(), eu = new THREE.Euler(), ps = new THREE.Vector3(), sc = new THREE.Vector3(), sph = new THREE.Sphere(ps, .6), fr = new THREE.Frustum();
let C = null, mesh = null, A = null, K = null, still = 0;
export async function loadCat() {
  const [j, t] = await Promise.all([json('veh/cat.z.json'), texture('veh/cat.webp')]); t.flipY = false; t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace;
  const b = await unz(j.b); let o = 0; const rd = (T, n) => { const r = new T(b, o, n); o += Math.ceil(n * T.BYTES_PER_ELEMENT / 4) * 4; return r }, n = j.nv;
  const p = rd(Int16Array, n * 4), nr = rd(Int8Array, n * 4), uv = rd(Uint16Array, n * 2), ji = rd(Uint8Array, n * 4), wt = rd(Uint8Array, n * 4), ix = rd(Uint16Array, j.ni), P = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = p[i * 4 + k] / 16000;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(ji, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(wt, 4, true)); g.setIndex(new THREE.BufferAttribute(ix, 1));
  // кости всех движений: строка текстуры = кадр
  const R = j.rest.map(v => new THREE.Vector3(...v)), nj = R.length, pose = poser(R, j.par), B = new Uint16Array(nj * 3 * ROWS * 4), m = new THREE.Matrix4(), T = new THREE.Matrix4();
  for (const c in CLIPS) for (let f = 0; f < CLIPS[c][0]; f++) { const [q, w] = pose(c, f / CLIPS[c][0]); for (let i = 0; i < nj; i++) { m.makeRotationFromQuaternion(q[i]).setPosition(w[i]).multiply(T.makeTranslation(-R[i].x, -R[i].y, -R[i].z)); const e = m.elements, k = ((OFF[c] + f) * nj + i) * 12; for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) B[k + y * 4 + x] = h16(e[x * 4 + y]) } }
  const bt = new THREE.DataTexture(B, nj * 3, ROWS, THREE.RGBAFormat, THREE.HalfFloatType); bt.needsUpdate = true; C = { g, t, bt }
}
const VP = `attribute vec4 skinIndex; attribute vec4 skinWeight; attribute vec4 iA; attribute vec4 iC; uniform sampler2D uBones; varying vec2 vT; varying vec4 vK; varying vec3 vO;
mat4 bM(float r,float j){int x=int(j)*3; vec4 a=texelFetch(uBones,ivec2(x,int(r)),0),b=texelFetch(uBones,ivec2(x+1,int(r)),0),c=texelFetch(uBones,ivec2(x+2,int(r)),0);return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.);}
mat4 sk(){mat4 m=mat4(0.);for(int i=0;i<4;i++){float w=skinWeight[i];if(w>0.){m+=w*(bM(iA.x,skinIndex[i])*(1.-iA.z)+bM(iA.y,skinIndex[i])*iA.z);}}return m;}`;
// Окрас: рыжий с фотографии остаётся, из него же получаются серый полосатый, чёрный, чёрно-белый, трёхцветный и белый с пятнами.
const COAT = `{ vec3 b=diffuseColor.rgb; float mx=max(b.r,max(b.g,b.b)),mn=min(b.r,min(b.g,b.b)),st=(mx-mn)/max(mx,.02),l=dot(b,vec3(.3,.55,.15)); bool eye=vT.x>.76&&vT.y>.83; bool dk=vT.x>.82&&vT.y>.5&&vT.y<.6; float ty=vK.x;
  if(!eye&&!dk&&ty>.5){ float o=smoothstep(.30,.62,st), pk=smoothstep(.12,.3,b.r-b.g)*smoothstep(.05,-.02,b.g-b.b); o*=1.-pk; vec3 grey=vec3(.98,.90,.80)*(pow(l,1.25)*1.65+.012), blk=vec3(.030,.027,.025)+l*.05, wht=vec3(.66,.63,.58)*(.72+.6*l);
    float n=vn(vO.xz*3.1+vK.yz*9.+vO.y*1.7)*.65+vn(vO.zy*6.3+vK.zy*7.)*.35, pt=smoothstep(.47,.53,n), p2=smoothstep(.50,.55,vn(vO.zx*2.6+vK.zy*5.+4.));
    if(ty<1.5) b=mix(b*vec3(.96,.97,1.),grey,o); else if(ty<2.5) b=mix(blk,b,pk); else if(ty<3.5) b=mix(mix(b,wht,.5),blk,o); else if(ty<4.5) b=mix(wht,mix(b*1.05,blk,p2),pt*(1.-pk)); else b=mix(wht,grey,pt*smoothstep(-.35,-.05,vO.y)*(1.-pk)); }
  float fur=vn(vT*vec2(520.,260.))*.6+vn(vT*vec2(900.,340.))*.4; if(!eye) b*=.80+.40*fur; b*=.92+.16*vK.w; diffuseColor.rgb=b; }`;
export function buildCats() {
  const ub = { uBones: { value: C.bt } }, mat = patch(new THREE.MeshStandardMaterial({ map: C.t, roughness: .88, metalness: 0, side: THREE.DoubleSide }), { key: 'cat2', uniforms: ub, vPars: VP, vNormal: 'mat4 SK=sk(); objectNormal=mat3(SK)*objectNormal;', vPos: 'transformed=(SK*vec4(transformed,1.)).xyz; vT=uv; vK=iC; vO=position;', fPars: 'varying vec2 vT; varying vec4 vK; varying vec3 vO;', fMap: COAT, fRough: 'gSheen=.55; if((vT.x>.76&&vT.y>.83)||(vT.x>.82&&vT.y>.5&&vT.y<.6)){ roughnessFactor=.07; gSheen=0.; }' });
  const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dm.onBeforeCompile = s => { s.uniforms.uBones = ub.uBones; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VP).replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed=(sk()*vec4(transformed,1.)).xyz;') };
  mesh = new THREE.InstancedMesh(C.g, mat, MAX); mesh.customDepthMaterial = dm; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); const at = () => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); a.setUsage(THREE.DynamicDrawUsage); return a }; C.g.setAttribute('iA', A = at()); C.g.setAttribute('iC', K = at()); scene.add(mesh);
  const r = rng(77), sp = [[-1409, -879], [-1186, -884], [-41, -4], [-38, 12], [560, 60], [571, -6], [188, -160], [191, -166], [327, 163], [395, 196], [-338, 588], [-347, 584], [294, -90], [-512, -404], [-640, -497], [-905, -676], [-300, -296], [-1010, -770], [-700, -548]]; D.cats = [];
  const put = (x, z) => { const t = r(); D.cats.push({ x, z, hx: x, hz: z, h: r() * 6.28, s: S * (.92 + r() * .2), ty: t < .20 ? 0 : t < .56 ? 1 : t < .67 ? 2 : t < .82 ? 3 : t < .92 ? 4 : 5, a: r(), b: r(), c: r(), clip: ['loaf', 'sit', 'loaf', 'sleep', 'sit', 'groom', 'stand'][r() * 7 | 0], ph: r(), left: 3 + r() * 14, k: 1, v: 0, ok: 0 }) };
  for (const [x, z] of sp) put(x, z); for (const e of D.city.edges) { if (e[5] || (!e[4] && r() > .12)) continue; const p = e[6]; let len = 0; for (let i = 0; i < p.length - 2; i += 2) len += Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); if (r() < len / 95) { const k = (r() * (p.length / 2 - 1) | 0) * 2, t = r(), l = Math.hypot(p[k + 2] - p[k], p[k + 3] - p[k + 1]) || 1, s = r() < .5 ? 1 : -1, o = e[3] + .15; put(lerp(p[k], p[k + 2], t) - (p[k + 3] - p[k + 1]) / l * o * s, lerp(p[k + 1], p[k + 3], t) + (p[k + 2] - p[k]) / l * o * s) } }
}
const q = {}, busy = (x, z, r) => stills.near(x, z, 1, o => Math.hypot(o.x - x, o.z - z) < r + o.r) || !!carsNear(x, z, r + .2, () => true);
/** Место, где кошка помещается целиком: не в стене, не в мебели, не на рельсах и не под машиной. */
function free(x, z, r = .24) { q.x = x; q.z = z; if (collide(q, r) || shove(q, r)) return false; return railDist(x, z) > 2.3 && !busy(x, z, r) }
function place(c) { for (let i = 0; i < 40; i++) { const a = i * 2.4 + c.a * 6, d = i ? .2 + i * .11 : 0, x = c.hx + Math.cos(a) * d, z = c.hz + Math.sin(a) * d; if (free(x, z)) { c.x = c.hx = x; c.z = c.hz = z; c.ok = 1; return } } c.ok = -1; c.x = c.z = 1e6 }
const set = (c, clip, left) => { if (c.clip === clip) { c.left = left; return } c.r0 = row(c); c.clip = clip; c.k = 0; c.ph = clip === 'walk' || clip === 'trot' ? 0 : Math.random(); c.left = left; c.dur = clip === 'trot' ? .18 : /loaf|sleep/.test(clip) ? .9 : .5 };
const row = c => { const [n] = CLIPS[c.clip]; return OFF[c.clip] + Math.floor(c.ph * n) % n };
/** Цель прогулки: до неё можно дойти по прямой, ничего не задев. */
function aim(c, a, d0, d1, wide = 1) { for (let i = 0; i < 14; i++) { const h = a === null ? Math.random() * 6.28 : a + (Math.random() - .5) * wide * (1 + i * .2), d = d0 + Math.random() * (d1 - d0), x = c.x + Math.sin(h) * d, z = c.z + Math.cos(h) * d; if (Math.hypot(x - c.hx, z - c.hz) > 14 || Math.abs(gy(x, z) - gy(c.x, c.z)) > d * .5) continue; let ok = true; for (let s = .3; ok && s < d + .2; s += .3) ok = free(c.x + Math.sin(h) * s, c.z + Math.cos(h) * s, .17); if (ok) { c.tx = x; c.tz = z; return true } } return false }
function next(c, me) {
  const u = Math.random(), T = (a, b) => a + Math.random() * (b - a), dm = Math.hypot(me.x - c.x, me.z - c.z);
  if (c.clip === 'walk' || c.clip === 'trot') return set(c, 'stand', T(.8, 3));
  if (c.clip === 'stand') { // спокойного человека рядом кошка подходит обнюхать
    if (c.go) { c.go = 0; if (still > 2 && dm < 8 && dm > 1.6 && u < .6) { const a = Math.atan2(me.x - c.x, me.z - c.z); if (aim(c, a, dm - 1.25, dm - .9, .1)) { c.pet = 1; return set(c, 'walk', 30) } } if (aim(c, null, 1.5, 7)) return set(c, 'walk', 30) }
    if (c.pet) { c.pet = 0; return set(c, 'sit', T(8, 16)) } return u < .45 ? set(c, 'sit', T(8, 22)) : u < .62 ? set(c, 'loaf', T(14, 34)) : (c.go = 1, set(c, 'stand', T(.4, 2)))
  }
  if (c.clip === 'sit') return u < .38 ? set(c, 'groom', T(4, 10)) : u < .55 ? set(c, 'loaf', T(14, 34)) : (c.go = 1, set(c, 'stand', T(.7, 1.6)));
  if (c.clip === 'groom') return set(c, 'sit', T(5, 14)); if (c.clip === 'loaf') return u < .4 ? set(c, 'sleep', T(16, 40)) : (c.go = u < .8 ? 1 : 0, set(c, 'stand', T(.9, 2))); return set(c, 'loaf', T(5, 12))
}
function flee(c, x, z, me) { const a = Math.atan2(c.x - x, c.z - z); if (aim(c, a, 2.2, 5, 1.6) || aim(c, null, 1.5, 4)) { c.go = c.pet = 0; c.scare = 2.5; set(c, 'trot', 9) } else c.scare = .5 }
const sD = (a, b) => { let d = (a - b) % 6.28319; if (d > 3.14159) d -= 6.28319; if (d < -3.14159) d += 6.28319; return d };
function step(c, dt, me, near) {
  const mv = c.clip === 'walk' || c.clip === 'trot', cyc = c.s * (c.clip === 'trot' ? TROT : STRIDE); c.scare = Math.max(0, (c.scare || 0) - dt); if (c.k < 1) c.k = Math.min(1, c.k + dt / (c.dur || .5));
  if (near && c.scare <= 0) { // кто-то наступает: человек, машина или бегущий игрок
    const pv = Math.hypot(me.vx || 0, me.vz || 0), dp = Math.hypot(me.x - c.x, me.z - c.z); if (dp < .42 || pv > 2.7 && dp < 2) flee(c, me.x, me.z, me);
    else { let o = null; crowd.near(c.x, c.z, 2, w => { if (w.r === .3 && w.x === me.x) return false; const s = Math.hypot(w.vx, w.vz); if (s < .1) { if (Math.hypot(w.x - c.x, w.z - c.z) < w.r + .15) { o = w; return true } return false } const dx = c.x - w.x, dz = c.z - w.z, al = (dx * w.vx + dz * w.vz) / s, ac = Math.abs(dx * w.vz - dz * w.vx) / s; if (al > -.2 && al < s * .95 + .3 && ac < w.r + .24) { o = w; return true } return false }); if (o) flee(c, o.x, o.z, me); else carsNear(c.x, c.z, 1.1, w => { flee(c, w[0], w[1], me); return true }) } }
  if (mv) {
    const dx = c.tx - c.x, dz = c.tz - c.z, d = Math.hypot(dx, dz), tv = c.clip === 'trot' ? 1.75 : .56; const H = Math.atan2(dx, dz), e = sD(H, c.h); c.h += clamp(e, -dt * (c.clip === 'trot' ? 7 : 2.8), dt * (c.clip === 'trot' ? 7 : 2.8));
    let v = tv * clamp(1.15 - Math.abs(e) * .75, .12, 1) * clamp(d * 2.2, .25, 1); if (c.clip === 'walk' && near && crowd.any(c.x + Math.sin(c.h) * .4, c.z + Math.cos(c.h) * .4, .16, .5) && Math.hypot(me.x - c.x, me.z - c.z) > 1.4) v = 0; c.v += clamp(v - c.v, -dt * 4, dt * (c.clip === 'trot' ? 7 : 1.8));
    const x = c.x + Math.sin(c.h) * c.v * dt, z = c.z + Math.cos(c.h) * c.v * dt; q.x = x; q.z = z; collide(q, .13); shove(q, .13); const got = Math.hypot(q.x - c.x, q.z - c.z); c.x = q.x; c.z = q.z; c.ph += Math.max(got, 0) / cyc; c.stuck = got < c.v * dt * .4 || c.v < .05 ? (c.stuck || 0) + dt : 0; if (d < .12 || c.stuck > .9 || (c.left -= dt) < 0) { c.v = c.stuck = 0; next(c, me) } return
  }
  c.v = 0; c.ph += dt / CLIPS[c.clip][1]; if ((c.left -= dt) < 0) next(c, me)
}
const near = [];
export function updateCats(dt, me, camera) {
  if (!mesh) return; still = Math.hypot(me.vx || 0, me.vz || 0) < .2 ? still + dt : 0; near.length = 0; for (const c of D.cats) { const d = Math.hypot(c.x - me.x, c.z - me.z); if (d > FAR || !c.ok && (place(c), c.ok < 0)) continue; c.d = d; near.push(c) } near.sort((a, b) => a.d - b.d); fr.setFromProjectionMatrix(M4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  let n = 0; for (const c of near) { step(c, dt, me, c.d < 30); if (n >= MAX) continue; const y = gy(c.x, c.z) + .006; ps.set(c.x, y + .15, c.z); if (c.d > 8 && !fr.intersectsSphere(sph)) continue; const l = .17, a = gy(c.x + Math.sin(c.h) * l, c.z + Math.cos(c.h) * l), b = gy(c.x - Math.sin(c.h) * l, c.z - Math.cos(c.h) * l), pt = clamp(Math.atan2(b - a, 2 * l), -.5, .5); c.pt = lerp(c.pt ?? pt, pt, Math.min(1, dt * 6)); c.y = lerp(c.y ?? y, Math.max(y, (a + b) / 2), Math.min(1, dt * 9 + (dt ? 0 : 1)));
    M4.compose(ps.set(c.x, c.y - GROUND * c.s, c.z), qu.setFromEuler(eu.set(c.pt, c.h, 0, 'YXZ')), sc.setScalar(c.s)); mesh.setMatrixAt(n, M4); const [N] = CLIPS[c.clip], f = (c.ph - Math.floor(c.ph)) * N, f0 = Math.floor(f) % N; if (c.k < 1) { const k = c.k * c.k * (3 - 2 * c.k); A.setXYZW(n, c.r0, OFF[c.clip] + f0, k, 0) } else A.setXYZW(n, OFF[c.clip] + f0, OFF[c.clip] + (f0 + 1) % N, f - Math.floor(f), 0); K.setXYZW(n, c.ty, c.a, c.b, c.c); n++ }
  mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = A.needsUpdate = K.needsUpdate = true
}
