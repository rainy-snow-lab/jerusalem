// Дорожные знаки, указатели и таблички остановок. Рисунки в signart.js, места там же, внизу (сборка build/v34-signs).
import { THREE, D, Q, patch, gy, scene } from './core.js';
import { Geo, L } from './geo.js';
import { ART, row, blade, foot, bus, POSTS, ROWS, BOARDS, STOPS, LINES, BANS, HALTS } from './signart.js';
import { cells, addMesh } from './props.js';
import { block, curb, railDist } from './ways.js';
import { collide } from './city.js';
const PPM = 300, AW = 2048, CELL = 128, h_ = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s) };
// размеры в метрах: строка щита, щиток со стрелкой, строка пешеходной таблички, табличка остановки
const RW = 1.85, RH = .49, BW = 1.3, BH = .31, FW = .72, FH = .30, SW = .46, SH = .62;
let tex = null; const UV = new Map();
/** Раскладка листа полками и сам рисунок. Второй раз лист рисуется, когда приехали шрифты. */
function sheet() {
  const it = []; for (const k in ART) { const a = ART[k]; it.push([k, a[1], a[2], (x, w, h) => { x.scale(w / 100, h / 100); a[3](x) }, 1.05]) }
  const kind = new Map(); for (const b of BOARDS) for (const r of b[4]) kind.set(r, b[3]); ROWS.forEach((r, i) => { const k = kind.get(i); it.push(['r' + i, ...k === 'g' ? [RW, RH, (x, w, h) => row(x, w, h, r), .76] : k === 'a' ? [BW, BH, (x, w, h) => blade(x, w, h, r), .95] : [FW, FH, (x, w, h) => foot(x, w, h, r), 1]]) });
  const N = new Map(); for (const s of STOPS) { const k = 'b' + s[3] + s[5]; if (!N.has(k)) { N.set(k, 1); it.push([k, SW, SH, (x, w, h) => bus(x, w, h, s.slice(3)), .95]) } }
  const K = Q.mobile ? .56 : 1, W = AW * K; let X = 12, Y = 2, hh = 10; const P = []; for (const [k, w, h, f, m] of it.sort((a, b) => b[2] * b[4] - a[2] * a[4])) { const pw = Math.round(w * PPM * m * K), ph = Math.round(h * PPM * m * K); if (X + pw + 6 > W) { X = 2; Y += hh + 6; hh = 0 } P.push([k, X, Y, pw, ph, f]); hh = Math.max(hh, ph); X += pw + 6 }
  const c = document.createElement('canvas'); c.width = W; c.height = Math.ceil((Y + hh + 4) / 128) * 128; for (const [k, x, y, w, h] of P) UV.set(k, [x / W, y / c.height, w / W, h / c.height]); UV.set('', [4 / W, 4 / c.height, 0, 0]);
  const draw = () => { const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); for (const [, X, Y, w, h, f] of P) { x.save(); x.beginPath(); x.rect(X - 2, Y - 2, w + 4, h + 4); x.clip(); x.translate(X, Y); f(x, w, h); x.restore() } };
  draw(); tex = new THREE.CanvasTexture(c); tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = Q.mobile ? 4 : 8; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
  const S = [['700 30px Heebo', 'אבג Abc 1'], ['600 30px Heebo', 'Abc'], ['800 30px Heebo', '12'], ['700 30px Cairo', 'باب']]; if (document.fonts && !S.every(([f, t]) => document.fonts.check(f, t))) Promise.all(S.map(([f, t]) => document.fonts.load(f, t))).then(() => { draw(); tex.needsUpdate = true }).catch(() => { }); console.log('SIGNS лист', c.width, c.height)
}
const lin = c => c.map(v => Math.pow(v / 255, 2.2)), STEEL = lin([150, 155, 158]), BACK = lin([138, 142, 145]), DARK = lin([44, 48, 51]), CREAM = lin([232, 230, 222]), CONC = lin([150, 146, 138]);
/** Накопитель: положение, нормаль, место на листе, оттенок и вид (1 лицо знака, 0 металл). */
class Acc {
  constructor() { this.P = []; this.N = []; this.T = []; this.C = []; this.I = []; this.k = 0; this.c = [1, 1, 1] }
  v(p, n, u) { this.P.push(...p); this.N.push(...n); this.T.push(u[0], u[1]); this.C.push(...this.c, this.k); return this.P.length / 3 - 1 }
  mesh() { const g = new THREE.BufferGeometry(), A = (n, a, s) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), s)); A('position', this.P, 3); A('normal', this.N, 3); A('st', this.T, 2); A('tint', this.C, 4); g.setIndex(this.P.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.I), 1) : this.I); g.computeBoundingSphere(); const m = new THREE.Mesh(g, material()); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; return m }
}
let mat = null; const material = () => mat ||= patch(new THREE.MeshStandardMaterial({ roughness: .5, metalness: 0 }), {
  key: 'roadsign', uniforms: { uSgT: { value: tex } }, vPars: 'attribute vec2 st; attribute vec4 tint; varying vec2 vSt; varying vec4 vTi;', vPos: 'vSt=st; vTi=tint;', fPars: 'uniform sampler2D uSgT; varying vec2 vSt; varying vec4 vTi;',
  // плёнка чуть выгорает, снизу и по краям пыль; металл в разводах
  fMap: `float fc=step(.5,vTi.a); vec3 sg=texture2D(uSgT,vSt).rgb*vTi.rgb; float dn=vn(vWP.xz*5.+vWP.y*vec2(3.1,7.3))*.6+vn(vec2(vWP.x+vWP.z,vWP.y*.35)*19.)*.4; sg=mix(sg*(.80+.36*dn),mix(sg,vec3(.42,.38,.31),.05+.13*smoothstep(.45,.85,dn)),fc); diffuseColor.rgb=sg;`,
  fRough: 'roughnessFactor=mix(.46,.40+.25*dn,fc);', fEmis: 'totalEmissiveRadiance+=sg*fc*uNight*.11;'
});
const OUT = { c: 0, t: [[.5, 1], [1, 0], [0, 0]], y: [[0, 1], [1, 1], [.5, 0]], o: 0, s: [[0, 0], [1, 0], [1, 1], [0, 1]], r: [[0, 0], [1, 0], [1, 1], [0, 1]], R: [[0, 0], [.862, 0], [1, .5], [.862, 1], [0, 1]], L: [[.138, 0], [1, 0], [1, 1], [.138, 1], [0, .5]] };
/** Контур знака: углы скруглены, как у настоящего листа. */
const shapes = {}; function outline(s) {
  if (shapes[s]) return shapes[s]; let p; const n = Q.mobile ? 16 : 24; if (s === 'c') p = [...Array(n)].map((_, i) => { const a = i / n * 6.2832; return [.5 + Math.cos(a) * .5, .5 + Math.sin(a) * .5] }); else if (s === 'o') p = [...Array(8)].map((_, i) => { const a = (i + .5) * Math.PI / 4; return [.5 + Math.cos(a) * .5412, .5 + Math.sin(a) * .5412] });
  else { let q = OUT[s]; { let a = 0; q.forEach((v, i) => { const w = q[(i + 1) % q.length]; a += v[0] * w[1] - w[0] * v[1] }); if (a < 0) q = [...q].reverse() } const r = s === 't' || s === 'y' ? .055 : s === 's' ? .06 : .02; p = []; q.forEach((v, i) => { const a = q[(i + q.length - 1) % q.length], b = q[(i + 1) % q.length], u = (w, d) => { const l = Math.hypot(w[0] - v[0], w[1] - v[1]); return [v[0] + (w[0] - v[0]) * d / l, v[1] + (w[1] - v[1]) * d / l] }, A = u(a, r), B = u(b, r); for (const t of [0, .5, 1]) p.push([(A[0] * (1 - t) + v[0] * t) * (1 - t) + (v[0] * (1 - t) + B[0] * t) * t, (A[1] * (1 - t) + v[1] * t) * (1 - t) + (v[1] * (1 - t) + B[1] * t) * t]) }) } return shapes[s] = p
}
/** Местные оси столба: X вправо, если смотреть на знак, Y вверх, Z к зрителю. */
const axes = (x, y, z, f) => { const a = f * Math.PI / 180, n = [Math.sin(a), -Math.cos(a)]; return { p: (X, Y, Z) => [x + n[1] * X + n[0] * Z, y + Y, z - n[0] * X + n[1] * Z], n: (X, Y, Z) => [n[1] * X + n[0] * Z, Y, -n[0] * X + n[1] * Z] } };
function plate(g, A, key, sh, cx, y0, w, h, z, both, back = BACK) {
  const o = outline(sh), [u0, v0, uw, vh] = UV.get(key), white = UV.get(''), m = o.length, q = (s, Z) => A.p(cx + (s[0] - .5) * w, y0 + s[1] * h, Z);
  const face = (Z, d, tx) => { g.k = tx ? 1 : 0; const t = .93 + h_(cx + y0, A.p(0, 0, 0)[0]) * .09; g.c = tx ? [t, t, t] : back; const b = o.map(s => g.v(q(s, Z), A.n(0, 0, d), tx ? [u0 + (d > 0 ? s[0] : 1 - s[0]) * uw, v0 + (1 - s[1]) * vh] : white)); for (let i = 1; i < m - 1; i++) d > 0 ? g.I.push(b[0], b[i], b[i + 1]) : g.I.push(b[0], b[i + 1], b[i]) };
  const e = both ? .02 : .006; face(z, 1, true); face(z - e, -1, both); g.k = 0; g.c = back; for (let i = 0; i < m; i++) { const a = o[i], b = o[(i + 1) % m], nx = (b[1] - a[1]) * h, ny = -(b[0] - a[0]) * w, l = Math.hypot(nx, ny) || 1, n = A.n(nx / l, ny / l, 0), k = [q(a, z), q(a, z - e), q(b, z - e), q(b, z)].map(p => g.v(p, n, white)); g.I.push(k[0], k[1], k[2], k[0], k[2], k[3]) }
}
function pole(g, A, x, z, h, r, col) {
  const n = Q.mobile ? 5 : 8, w = UV.get(''); g.k = 0; g.c = col; const b = g.P.length / 3; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, c = Math.cos(a), s = Math.sin(a), N = A.n(c, 0, s); g.v(A.p(x + c * r, -.15, z + s * r), N, w); g.v(A.p(x + c * r, h, z + s * r), N, w) } for (let i = 0; i < n; i++) { const a = b + i * 2; g.I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3) }
  const t = g.v(A.p(x, h + r * .35, z), [0, 1, 0], w), k = []; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832; k.push(g.v(A.p(x + Math.cos(a) * r, h, z + Math.sin(a) * r), [0, 1, 0], w)) } for (let i = 0; i < n; i++) g.I.push(t, k[i + 1], k[i])
  // бетонная заделка у земли
  g.c = CONC; const R = r * 2.6, d = g.v(A.p(x, .025, z), [0, 1, 0], w), e = []; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832; e.push(g.v(A.p(x + Math.cos(a) * R, .004, z + Math.sin(a) * R), [0, 1, 0], w)) } for (let i = 0; i < n; i++) g.I.push(d, e[i + 1], e[i])
}
function bar(g, A, x0, x1, y, h, z0, z1, col) { g.k = 0; g.c = col; const w = UV.get(''), q = (a, b, c, d, n) => { const k = [a, b, c, d].map(p => g.v(A.p(...p), A.n(...n), w)); g.I.push(k[0], k[1], k[2], k[0], k[2], k[3]) }; const Y = y + h; q([x1, y, z0], [x0, y, z0], [x0, Y, z0], [x1, Y, z0], [0, 0, -1]); q([x0, y, z1], [x1, y, z1], [x1, Y, z1], [x0, Y, z1], [0, 0, 1]); q([x0, Y, z1], [x1, Y, z1], [x1, Y, z0], [x0, Y, z0], [0, 1, 0]); q([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, -1, 0]); q([x0, y, z0], [x0, y, z1], [x0, Y, z1], [x0, Y, z0], [-1, 0, 0]); q([x1, y, z1], [x1, y, z0], [x1, Y, z0], [x1, Y, z1], [1, 0, 0]) }
export const signs = []; let zones = null;
/** Нельзя ли здесь ставить машину: участок под знаком запрета, у перехода и у остановки. */
export function noPark(x, z) { for (const q of zones?.get(Math.floor(x / 24) + ',' + Math.floor(z / 24)) || []) { const dx = x - q[0], dz = z - q[1], s = dx * q[2] + dz * q[3], o = Math.abs(dx * -q[3] + dz * q[2]); if (s > q[4] && s < q[5] && o < 3.4) return true } return false }
function zone(x, z, f, a, b) { const t = (f + 180) * Math.PI / 180, q = [x, z, Math.sin(t), -Math.cos(t), a, b], i0 = Math.floor((x - 24) / 24), j0 = Math.floor((z - 24) / 24); for (let i = i0; i <= i0 + 2; i++) for (let j = j0; j <= j0 + 2; j++) { const k = i + ',' + j; let l = zones.get(k); if (!l) zones.set(k, l = []); l.push(q) } }
/** Стоит ли столб внутри этой машины (s: длина и полуширина). */
const signIn = (p, s) => { if (!s) return false; const a = Math.sin(p.h), b = Math.cos(p.h); return signs.some(q => { const x = q.x - p.x, z = q.z - p.z; return Math.abs(x * a + z * b) < s[0] / 2 + .1 && Math.abs(x * b - z * a) < s[1] + .1 }) };
export function* buildRoadSigns() {
  sheet(); zones = new Map(); D.noPark = noPark; D.signIn = signIn; D.ban = new Set(BANS); D.halt = new Set(HALTS); const G = new Map(), at = (x, z) => { const i = Math.floor(x / CELL), j = Math.floor(z / CELL), k = i + ',' + j; let c = G.get(k); if (!c) G.set(k, c = { x: (i + .5) * CELL, z: (j + .5) * CELL, g: new Acc() }); return c.g }; let lost = 0;
  // дома и улицы могли измениться после расстановки: столб в стене, на рельсах или на асфальте не ставится
  const bad = (x, z) => collide({ x, z }, .12) || curb(x, z) > .15 || railDist(x, z) < 1.9; const add = (x, z, r, s) => { block(x, z, r); signs.push({ x, z, s }) };
  for (const [x, z, f, s] of POSTS) {
    yield;     if (bad(x, z)) { lost++; continue } const L_ = s.split(' '), A = axes(x, gy(x, z), z, f + (h_(x, z) - .5) * 9), g = at(x, z), base = 2.12 + h_(z, x) * .16; let H = 0; for (const k of L_) H += ART[k][2] + .03; let y = base + H; const top = y; add(x, z, .1, s); pole(g, A, 0, 0, top - .02, .033, STEEL);
    for (const k of L_) { const [sh, w, h] = ART[k]; y -= h + .03; plate(g, A, k, sh, 0, y, w, h, .052); if (h > .2) for (const t of sh === 't' ? [.18, .5] : sh === 'y' ? [.5, .82] : [.25, .75]) bar(g, A, -w * .2, w * .2, y + h * t - .014, .028, .03, .046, STEEL); if (k === 'nopark' || k === 'nostop') zone(x, z, f, -4, 19); else if (k === 'cross') zone(x, z, f, -7, 6) }
  }
  for (const [x, z, f, k, r, p] of BOARDS) {
    yield;     if (bad(x, z)) { lost++; continue } const A = axes(x, gy(x, z), z, f), g = at(x, z), n = r.length;
    if (k === 'g') { const y0 = 2.25, H = n * RH, X = RW / 2 - .32; for (const s of [-X, X]) { const q = A.p(s, 0, 0); pole(g, A, s, 0, y0 + H - .04, .045, STEEL); add(q[0], q[2], .12, 'щит') } r.forEach((i, j) => plate(g, A, 'r' + i, 'r', 0, y0 + H - (j + 1) * RH, RW, RH - .008, .075)); for (let j = 0; j < n; j++) bar(g, A, -RW / 2 + .05, RW / 2 - .05, y0 + (j + .5) * RH - .02, .04, .045, .068, STEEL); if (p) { const [sh, w, h] = ART.park; pole(g, A, X, .001, y0 + H + h, .03, STEEL); plate(g, A, 'park', sh, X, y0 + H + .02, w, h, .052) } }
    else if (k === 'a') { const H = n * (BH + .02); let y = 2.35 + H; pole(g, A, 0, 0, y + .03, .04, STEEL); add(x, z, .11, 'щитки'); for (const i of r) { y -= BH + .02; const d = ROWS[i][1]; plate(g, A, 'r' + i, d, d === 'R' ? BW * .16 : -BW * .16, y, BW, BH, .06); bar(g, A, -.12, .12, y + .05, .2, .036, .054, STEEL) } }
    else { const H = n * FH, y0 = 1.95; pole(g, A, -FW / 2 - .05, 0, y0 + H + .12, .042, DARK); const q = A.p(-FW / 2 - .05, 0, 0); add(q[0], q[2], .12, 'табличка'); bar(g, A, -FW / 2, FW / 2, y0 - .05, H + .1, -.02, .02, DARK); for (const y of [y0 - .09, y0 + H + .05]) bar(g, A, -FW / 2, FW / 2, y, .04, -.022, .022, lin([72, 178, 170])); for (const y of [y0 + .1, y0 + H - .14]) bar(g, A, -FW / 2 - .1, -FW / 2, y, .04, -.03, .03, DARK); r.forEach((i, j) => plate(g, A, 'r' + i, 'r', 0, y0 + H - (j + 1) * FH, FW - .01, FH, .026, false, DARK)) }
  }
  for (const s of STOPS) { const [x, z, f] = s; if (bad(x, z)) { lost++; continue } const A = axes(x, gy(x, z), z, f), g = at(x, z), k = 'b' + s[3] + s[5]; add(x, z, .12, 'остановка'); zone(x, z, f, -13, 3); pole(g, A, 0, 0, 2.95, .04, STEEL); plate(g, A, k, 'r', SW / 2 + .06, 2.28, SW, SH, .01, true); for (const y of [2.36, 2.8]) bar(g, A, 0, .08, y, .03, -.012, .012, STEEL); bar(g, A, -.15, .15, 1.15, .46, .04, .075, CREAM); bar(g, A, -.13, .13, 1.52, .06, .075, .079, lin([27, 79, 163])); for (let i = 0; i < 6; i++) bar(g, A, -.12, .12, 1.19 + i * .05, .012, .075, .078, i % 2 ? DARK : lin([247, 180, 20])) }
  for (const c of G.values()) { yield; const m = c.g.mesh(); scene.add(m); cells.push([m, c.x, c.z, Q.mobile ? 70 : 150]) }
  // стоп-линии
  const g = new Geo(2000), C = [226, 224, 216]; for (const [x1, z1, x2, z2, k] of LINES) { const l = Math.hypot(x2 - x1, z2 - z1), u = (x2 - x1) / l, v = (z2 - z1) / l, w = k ? .2 : .15, P = (s, o) => { const X = x1 + u * s - v * o, Z = z1 + v * s + u * o; return [X, gy(X, Z) + .02, Z] }, st = k ? .5 : .75, d = k ? .5 : .5; for (let s = 0; s < l - .1; s += st) { const e = Math.min(l, s + d), q = [P(s, w), P(e, w), P(e, -w), P(s, -w)]; g.quad(...q, C, L.PAINT) } } addMesh(g, false);
  console.log('SIGNS', signs.length, 'щитов', BOARDS.length, 'не встало', lost)
}
