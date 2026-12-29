// Поребрики: бетонные камни по метру вдоль всех проезжих частей, приподнятый тротуар за ними и окраска по израильским правилам. Где какой цвет, лежит в data/curb.z.json (снимки Mapillary и правила, сборка build/v34-curb).
import { THREE, D, Q, gy, patch, clamp, scene } from './core.js';
import { TEXU } from './geo.js';
import { jz } from './net.js';
export const GREY = 0, BLUE = 1, RED = 2, STOP = 3; // стоянка свободная, платная, запрещена, остановка автобуса
const H = .135, WD = .17, FLAT = 1, END = 2.6, CH = 48; // высота, ширина камня, ровная часть тротуара, где подъём кончается, клетка сборки
let Z = [], R = null, K = null, K0 = null, w = 0, h = 0, x0 = 0, z0 = 0; const zg = new Map(), cells = new Map(), ready = new Map();
export const loadCurb = async () => { Z = await jz('data/curb') };
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) };
const bil = (A, x, z) => { let u = x - x0 - .5, v = z - z0 - .5; if (u < 0 || v < 0 || u >= w - 1 || v >= h - 1) return -9; const i = u | 0, j = v | 0, k = j * w + i; u -= i; v -= j; return (A[k] * (1 - u) + A[k + 1] * u) * (1 - v) + (A[k + w] * (1 - u) + A[k + w + 1] * u) * v };
/** Подъём тротуара над уровнем проезжей части. */
function lift(x, z) {
  const i = Math.floor(x - x0), j = Math.floor(z - z0); if (i < 1 || j < 1 || i >= w - 1 || j >= h - 1) return 0; const r = R[j * w + i]; if (r > 1.5 || r < -END - 1.5) return 0;
  const d = -bil(R, x, z); if (d <= 0 || d >= END) return 0; return H * Math.min(1, d / .12) * (d < FLAT ? 1 : 1 - (d - FLAT) / (END - FLAT)) * bil(K, x, z)
}
/** Цвет поребрика у точки. nx, nz: в какую сторону от дороги тротуар (можно не указывать). */
export function curbAt(x, z, nx, nz) {
  let b = 1e9, c = GREY; for (const s of zg.get(Math.floor(x / 16) * 8192 + Math.floor(z / 16)) || []) {
    const ex = s[2] - s[0], ez = s[3] - s[1], l = Math.hypot(ex, ez) || 1, ux = ex / l, uz = ez / l, t = clamp((x - s[0]) * ux + (z - s[1]) * uz, 0, l), px = x - s[0] - ux * t, pz = z - s[1] - uz * t; let d = Math.hypot(px, pz); if (d > s[6] + 3 || d < s[6] - 3) continue; /* край стоянки во дворе не красят */
    const rx = -uz * s[4], rz = ux * s[4]; if (px * rx + pz * rz < 0) continue; if (nx !== undefined && rx * nx + rz * nz < .5) d += 6; if (d < b) { b = d; c = s[5] }
  } return c
}
/** До постройки земли: подъём тротуара учитывает gy, поэтому люди, столбы и лавки встают на него сами. */
export function* initCurb() {
  const C = D.city, g = D.ground, im = g.d.data, t0 = performance.now(); w = C.w; h = C.h; x0 = C.x0; z0 = C.z0; if (g.w !== w || g.h !== h) { console.log('CURB другая карта земли', g.w, g.h); return }
  R = new Float32Array(w * h); K = new Float32Array(w * h); const T = D.jafTex.image;
  for (let k = 0, n = w * h; k < n; k++) { if (k % 65536 === 0) yield; const r = (im[k * 4] - 128) / 24, p = (im[k * 4 + 1] - 128) / 24; R[k] = Math.min(r, -p); K[k] = D.old.o[k] > 100 ? 0 : 1 - smooth(-1.1, -.2, p) }
  const box = (x, z, rad, f) => { for (let j = Math.max(0, Math.ceil(z - rad - z0 - .5)); j <= Math.min(h - 1, z + rad - z0 - .5); j++) for (let i = Math.max(0, Math.ceil(x - rad - x0 - .5)); i <= Math.min(w - 1, x + rad - x0 - .5); i++) { const k = j * w + i; K[k] = Math.min(K[k], f(i + x0 + .5 - x, j + z0 + .5 - z)) } };
  // пешеходная Яффо и рынок без бордюров
  for (let j = 0; j < T.height; j++) { if (j % 32 === 0) yield; for (let i = 0; i < T.width; i++) { const k = (j * T.width + i) * 4, m = T.data[k + 3]; if (!m) continue; if (m > 1.5 || Math.abs(T.data[k + 1]) < 7) box(-1520 + i * 2, -1062 + j * 2, 1.6, () => 0) } }
  for (const r of C.rails) for (let i = 0; i < r.length - 2; i += 2) { yield; const l = Math.hypot(r[i + 2] - r[i], r[i + 3] - r[i + 1]), n = Math.ceil(l / 1.5); for (let q = 0; q <= n; q++) box(r[i] + (r[i + 2] - r[i]) * q / n, r[i + 1] + (r[i + 3] - r[i + 1]) * q / n, 4, (a, b) => smooth(2.6, 3.8, Math.hypot(a, b))) }
  // у перехода камень утоплен почти вровень с асфальтом
  for (const [x, z, a, hw] of C.cross) { const tx = Math.cos(a), tz = Math.sin(a); box(x, z, hw + 4, (p, q) => { const s = Math.abs(p * tx + q * tz), e = Math.abs(-p * tz + q * tx); return e > hw + 3.5 ? 1 : .1 + .9 * smooth(1.4, 2.8, s) }) }
  for (const f of D.flats_ || []) box((f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, Math.max(f.x1 - f.x0, f.z1 - f.z0) / 2 + 1, (p, q) => Math.abs(p) < (f.x1 - f.x0) / 2 + 1 && Math.abs(q) < (f.z1 - f.z0) / 2 + 1 ? 0 : 1);
  yield; for (const s of Z) for (let i = Math.floor((Math.min(s[0], s[2]) - 14) / 16); i <= (Math.max(s[0], s[2]) + 14) / 16; i++) for (let j = Math.floor((Math.min(s[1], s[3]) - 14) / 16); j <= (Math.max(s[1], s[3]) + 14) / 16; j++) { const k = i * 8192 + j; if (!zg.has(k)) zg.set(k, []); zg.get(k).push(s) }
  yield* chains(); K0 = K.slice();
  // за камнем газон: он остаётся на своём уровне
  yield; for (let k = 0; k < K.length; k++) if (K[k] > 0) K[k] *= 1 - smooth(-.5, .1, (im[k * 4 + 2] - 128) / 24); D.lift = lift; D.curbAt = curbAt;
  console.log('CURB', cells.size, 'клеток за', Math.round(performance.now() - t0), 'мс')
}
/** Линии края проезжей части из карты земли, сглаженные и разбитые на камни по метру. */
function* chains() {
  const nx = new Map(), pt = new Map(), EH = (i, j) => (j * w + i) * 2, EV = (i, j) => (j * w + i) * 2 + 1;
  const P = (e, k, d) => { if (!pt.has(e)) { const t = R[k] / (R[k] - R[k + d]), i = k % w, j = (k - i) / w; pt.set(e, d === 1 ? [x0 + i + .5 + t, z0 + j + .5] : [x0 + i + .5, z0 + j + .5 + t]) } return e };
  for (let j = 0; j < h - 1; j++) { if (j % 32 === 0) yield; for (let i = 0; i < w - 1; i++) {
    const k = j * w + i, a = R[k] >= 0 ? 1 : 0, b = R[k + 1] >= 0 ? 1 : 0, c = R[k + w + 1] >= 0 ? 1 : 0, d = R[k + w] >= 0 ? 1 : 0, m = a + b * 2 + c * 4 + d * 8; if (!m || m === 15) continue;
    const t = () => P(EH(i, j), k, 1), r = () => P(EV(i + 1, j), k + 1, w), u = () => P(EH(i, j + 1), k + w, 1), l = () => P(EV(i, j), k, w), S = (p, q) => nx.set(p, q); // дорога всегда слева по ходу линии (z вниз)
    switch (m) { case 1: S(t(), l()); break; case 2: S(r(), t()); break; case 3: S(r(), l()); break; case 4: S(u(), r()); break; case 6: S(u(), t()); break; case 7: S(u(), l()); break; case 8: S(l(), u()); break; case 9: S(t(), u()); break; case 11: S(r(), u()); break; case 12: S(l(), r()); break; case 13: S(t(), r()); break; case 14: S(l(), t()); break; case 5: S(t(), l()); S(u(), r()); break; case 10: S(r(), t()); S(l(), u()); break }
  } }
  const has = new Set(nx.values()), used = new Set(), run = s => { const o = []; let e = s; while (e !== undefined && !used.has(e)) { used.add(e); o.push(pt.get(e)); e = nx.get(e) } return [o, e === s] };
  const L = []; for (const e of nx.keys()) if (!has.has(e)) { L.push(run(e)); yield } for (const e of nx.keys()) if (!used.has(e)) { L.push(run(e)); yield }
  for (let [p, loop] of L) {
    yield;     if (p.length < 5) continue; if (loop) p.push(p[0]); const n = p.length;
    for (let q = 0; q < (n < 70 ? 1 : 4); q++) { const c = p; p = c.map((v, i) => { const a = i ? c[i - 1] : loop ? c[n - 2] : v, b = i < n - 1 ? c[i + 1] : loop ? c[1] : v; return [(a[0] + 2 * v[0] + b[0]) / 4, (a[1] + 2 * v[1] + b[1]) / 4] }) }
    let len = 0; const cu = [0]; for (let i = 1; i < n; i++) cu.push(len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const N = Math.max(2, Math.round(len)) * 3, o = []; let i = 0;
    for (let q = 0; q <= N; q++) { const s = q * len / N; while (i < n - 2 && cu[i + 1] < s) i++; const t = clamp((s - cu[i]) / (cu[i + 1] - cu[i] || 1), 0, 1); o.push([p[i][0] + (p[i + 1][0] - p[i][0]) * t, p[i][1] + (p[i + 1][1] - p[i][1]) * t]) }
    for (let q = 0; q < N; q += 3) { const m = o[q + 1], k = Math.floor(m[0] / CH) * 4096 + Math.floor(m[1] / CH); const S = [o[Math.max(0, q - 1)], o[q], m, o[q + 2], o[q + 3], o[Math.min(N, q + 4)], q / 3]; if (loop) { if (!q) S[0] = o[N - 1]; if (q + 3 === N) S[5] = o[1] } if (bil(K, S[1][0], S[1][1]) <= .02 && bil(K, S[4][0], S[4][1]) <= .02) continue; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(S) }
  }
}
const mat = patch(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }), {
  key: 'curb', uniforms: TEXU, vPars: 'attribute vec4 ck; attribute vec2 cr; varying vec4 vK; varying vec2 vR;', vPos: 'vK=ck; vR=cr;',
  fPars: 'precision highp sampler2DArray; uniform sampler2DArray uCol,uNrm; varying vec4 vK; varying vec2 vR; float rR; vec3 rN;',
  fMap: `
    { float s=vK.x,v=vK.y,gd=distance(vWP,uCam),near=1.-smoothstep(5.,18.,gd); float fs=fwidth(s)*.6+.0008; vec2 sp=vec2(s+vR.x*17.,v);
      vec3 q1=vec3(sp/.72,17.),q2=vec3(sp.yx/1.7+vR.x*5.,17.); float m1=dot(texture(uCol,q1).rgb,vec3(.333))/.30,m2=dot(texture(uCol,q2).rgb,vec3(.333))/.30; vec2 nn=((texture(uNrm,q1).xy*2.-1.)*.6+(texture(uNrm,q2).xy*2.-1.)*.5)*near;
      vec3 c=mix(vec3(.40,.38,.335),vec3(.50,.475,.42),vR.x)*mix(1.,m1,.7*near)*mix(1.,m2,.45*near); float R=.86;
      float ty=floor(vK.z+.5);
      if(ty>.5){ float ev=vR.y; vec3 A=ty<1.5?vec3(.040,.125,.330):vec3(.420,.036,.026), B=ty<2.5?vec3(.62,.61,.57):vec3(.66,.41,.030); vec3 pc=mix(A,B,ev);
        /* краска стирается на ребре и у асфальта, на разных камнях по-разному */
        float w1=vn(sp*vec2(9.,14.)),w2=vn(sp*vec2(37.,41.)),w3=vn(vWP.xz*.11+ty*9.); float old=.36+.40*w3+.22*(vR.x-.5); float ed=exp(-abs(v-.135)/.018)*.22+(1.-smoothstep(.0,.035,v))*.25; float k=smoothstep(old-.10,old+.10,w1*.62+w2*.38+.30-ed); k=mix(k,.80,smoothstep(.02,.10,fs)); pc=mix(pc,vec3(dot(pc,vec3(.35,.5,.15))),.12+.16*w3)*(.82+.25*w1);
        c=mix(c,pc,k*.93); R=mix(R,.62,k); }
      /* шов между камнями и сколы */ float js=min(s,vK.w-s); float j=1.-clamp((js+fs-.005-.006*vn(sp*21.))/(2.*fs),0.,1.); c=mix(c,vec3(.10,.095,.085),j*.85*(1.-smoothstep(.03,.12,fs)));
      /* пыль и след шин у асфальта */ float lo=1.-smoothstep(.0,.075,v); c=mix(c,vec3(.17,.155,.13)*(.7+.6*vn(sp*5.)),lo*.55); c*=.88+.2*vn(vWP.xz*.8); 
      if(uWet>0.){ float w=uWet*(1.-smoothstep(.3,.7,city.cov)); c*=mix(1.,.58,w); R=mix(R,.30,w); gWet=w*.25; }
      rN=vec3(nn.x,nn.y*.6,nn.x)*.45; diffuseColor.rgb=c; rR=clamp(R,.05,1.); }`,
  fRough: 'roughnessFactor=rR;', fNormal: 'normal=normalize((viewMatrix*vec4(normalize(vWN+rN),0.)).xyz);'
});
// сечение: [от края дороги, высота, нормаль наружу к дороге, нормаль вверх, длина по сечению]
const PR = [[0, -.06, 1, .08, -.06], [.012, .092, 1, .08, .092], [.012, .092, .92, .38, .092], [.045, .132, .38, .92, .143], [.045, .135, 0, 1, .143], [WD, .135, 0, 1, .268], [WD, .135, -1, 0, .268], [WD, -.03, -1, 0, .43]];
const h1 = a => { const t = Math.sin(a * 127.1) * 43758.5453; return t - Math.floor(t) }, raw = (x, z) => gy(x, z) - lift(x, z);
function stones(S) {
  const V = [], N = [], C = [], A = [], I = [];
  for (const q of S) {
    const mx = q[2], dx = q[4][0] - q[1][0], dz = q[4][1] - q[1][1], l = Math.hypot(dx, dz) || 1, ox = -dz / l, oz = dx / l; // наружу, к тротуару
    const ty = curbAt(mx[0], mx[1], ox, oz), r = h1(mx[0] * 3.1 + mx[1] * 7.7), dy = (r - .5) * .012, b = V.length / 3, st = Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1]) * 3;
    for (let i = 1; i < 5; i++) { const p = q[i], a = q[i - 1], c = q[i + 1]; let tx = c[0] - a[0], tz = c[1] - a[1]; const m = Math.hypot(tx, tz) || 1; tx /= m; tz /= m; const nx = -tz, nz = tx, g = raw(p[0], p[1]), hh = clamp(bil(K0, p[0] + nx * .3, p[1] + nz * .3), .12, 1);
      for (const [e, y, no, nu, v] of PR) { const X = p[0] + nx * e, Zz = p[1] + nz * e; V.push(X, g + (y > 0 ? y * hh + dy * hh : y), Zz); N.push(-nx * no, nu, -nz * no); C.push((i - 1) / 3 * st, v, ty, st); A.push(r, q[6] & 1) } }
    for (let i = 0; i < 3; i++) for (const k of [0, 2, 4, 6]) { const a = b + i * 8 + k, c = a + 8; I.push(a, a + 1, c, a + 1, c + 1, c) }
  }
  return geo({ position: [V, 3], normal: [N, 3], ck: [C, 4], cr: [A, 2] }, I)
}
const geo = (A, I) => { const g = new THREE.BufferGeometry(); for (const k in A) g.setAttribute(k, new THREE.Float32BufferAttribute(...A[k])); g.setIndex(I); g.computeBoundingSphere(); return g };
/** Поверхность тротуара за камнем: та же земля, поднятая на высоту поребрика и сходящая на нет к домам. */
function walkway(ci, cj) {
  const V = [], N = [], I = [], cut = (P, l, up) => { const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], ka = up ? a[2] >= l : a[2] <= l, kb = up ? b[2] >= l : b[2] <= l; if (ka) o.push(a); if (ka !== kb) { const t = (l - a[2]) / (b[2] - a[2]); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, l]) } } return o };
  const i0 = Math.floor(ci * CH - x0 - .5), j0 = Math.floor(cj * CH - z0 - .5);
  for (let j = Math.max(1, j0); j < Math.min(h - 2, j0 + CH); j++) for (let i = Math.max(1, i0); i < Math.min(w - 2, i0 + CH); i++) {
    const k = j * w + i, a = -R[k], b = -R[k + 1], c = -R[k + w + 1], d = -R[k + w]; if (Math.max(a, b, c, d) < .1 || Math.min(a, b, c, d) > END || K[k] + K[k + 1] + K[k + w] + K[k + w + 1] < .02) continue;
    const x = x0 + i + .5, z = z0 + j + .5, pa = [x, z, a], pb = [x + 1, z, b], pc = [x + 1, z + 1, c], pd = [x, z + 1, d];
    for (const T of [[pa, pd, pc], [pa, pc, pb]]) for (const [lo, hi] of [[.1, FLAT], [FLAT, END]]) { const P = cut(cut(T, lo, true), hi, false); if (P.length < 3) continue; const n = V.length / 3; for (const p of P) { const y = raw(p[0], p[1]), f = p[2] < FLAT + .01 ? 1 : 1 - (p[2] - FLAT) / (END - FLAT); V.push(p[0], y + H * f * bil(K, p[0], p[1]) - (1 - f) * .03 + .004, p[1]); const X = raw(p[0] - 1, p[1]) - raw(p[0] + 1, p[1]), Y = raw(p[0], p[1] - 1) - raw(p[0], p[1] + 1), m = Math.hypot(X, 2, Y); N.push(X / m, 2 / m, Y / m) } for (let q = 1; q < P.length - 1; q++) I.push(n, n + q, n + q + 1) }
  }
  return I.length ? geo({ position: [V, 3], normal: [N, 3] }, I) : null
}
let lx = 1e9, lz = 1e9, todo = [];
/** Собирает клетки вокруг игрока, по одной за кадр; all: сразу все. */
export function curbNear(p, all) {
  if (!R) return false; const RD = Q.mobile ? 95 : 190;
  if (Math.hypot(p.x - lx, p.z - lz) > 10) { lx = p.x; lz = p.z; const d = k => { const i = Math.floor(k / 4096 + .5), j = k - i * 4096; return Math.hypot((i + .5) * CH - lx, (j + .5) * CH - lz) }; todo = [...cells.keys()].filter(k => !ready.has(k) && d(k) < RD).sort((a, b) => d(a) - d(b)); for (const [k, m] of ready) if (d(k) > RD + 50) { for (const e of m) { scene.remove(e); e.geometry.dispose() } ready.delete(k) } }
  while (todo.length) { const k = todo.shift(), i = Math.floor(k / 4096 + .5), j = k - i * 4096, m = []; for (const [g, t] of [[stones(cells.get(k)), mat], [walkway(i, j), D.gndMat]]) if (g) { const e = new THREE.Mesh(g, t); e.receiveShadow = true; e.castShadow = t === mat && !Q.mobile; e.matrixAutoUpdate = false; scene.add(e); m.push(e) } ready.set(k, m); if (!all) break } return todo.length > 0
}
