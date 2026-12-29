// Храмовая гора: сады, верхняя площадка с лестницами и аркадами, Купол Скалы, Аль-Акса, Золотые ворота, купольные беседки.
import { D, gy, lerp } from './core.js';
import { Geo, L } from './geo.js';
import { cap, frame, wall, hash } from './city.js';
import { addMesh, segF } from './props.js';
import { valeData } from './vale.js';
const ST = [244, 236, 218], PAV = [236, 230, 214], CAP = [246, 242, 230], W = [255, 255, 255], X1 = [1, 0, 0], Z1 = [0, 0, 1], LO = 38, UP = 42, CX = 709, CZ = -146;
/** Прямоугольник по четырём углам дома из карты: середина, длинная ось, размеры. */
function obb(r) { const p = i => [r[i * 2 % 8] / 10, r[(i * 2 + 1) % 8] / 10], a = p(0), b = p(1), c = p(2), u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; return lu > lv ? { m, t: u.map(q => q / lu), l: lu, w: lv } : { m, t: v.map(q => q / lv), l: lv, w: lu } }
const mid = r => { let x = 0, z = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1] } return [x / r.length / 5, z / r.length / 5] };
/** Стрельчатая арка в плоскости F: проём от s-w до s+w, низ y0, пята y1; сверху заполнение до y2. */
export function archBand(g, F, s0, s1, y1, y2, d, c, l) { const n = 8, w = (s1 - s0) / 2, m = (s0 + s1) / 2, f = k => y1 + w * 1.05 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(k), 1.8)), .6); for (let i = 0; i < n; i++) { const a = i / n * 2 - 1, b = (i + 1) / n * 2 - 1, A = m + a * w, B = m + b * w; g.quad(F.p(A, f(a), d), F.p(B, f(b), d), F.p(B, y2, d), F.p(A, y2, d), c, l); g.quad(F.p(B, f(b), -d), F.p(A, f(a), -d), F.p(A, y2, -d), F.p(B, y2, -d), c, l); g.quad(F.p(A, f(a), -d), F.p(B, f(b), -d), F.p(B, f(b), d), F.p(A, f(a), d), c, l) } }
const archFill = (g, F, s, w, y0, y1, d, c, l) => { g.quad(F.p(s - w, y0, d), F.p(s + w, y0, d), F.p(s + w, y1, d), F.p(s - w, y1, d), c, l); const n = 6; let p = null; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI, q = F.p(s + Math.cos(a) * w, y1 + Math.sin(a) * w * 1.1, d); if (p) g.tri(F.p(s, y1, d), p, q, c, l); p = q } };
const ARC = [[790.9, -157], [674.6, -133.8], [700.2, -246.8], [723.7, -83.5], [766.9, -90.8], [743.1, -252.2], [665.2, -83.2]];
const DOMES = [[660.5, -188.3, 4.6], [670.2, -170.3, 3.6], [685.4, -166.8, 1.5], [644.9, -61.2, 3.7], [690, 44.5, 2.6], [707.8, -342.3, 4.2], [663.3, -339.1, 2.8], [628, -340, 3], [666.8, -228.6, 1.8], [632.4, -119.6, 2.4], [647.6, -151.8, 3.2]];
let arcs = [];
/** Плоские навесы из общей застройки уступают место настоящим беседкам и аркадам. */
export function tuneMount() {
  // фонари в садах между куполом и восточной стеной, как на ночных снимках с Масличной горы
  for (let i = 0; i < 4; i++) for (let j = 0; j < 14; j++) { const x = 796 + i * 21 + hash(i, j) * 6, z = -232 + j * 18.5 + hash(j, i) * 6; D.city.lamps.push([x, z, hash(i * 7, j) * 6.28, 0]); (D.hl ||= []).push([x, LO + 6.4, z, 255, 164, 78, .85, 0], [x, LO + 5, z, 255, 158, 78, .4, 7]) }
  for (let i = 0; i < 8; i++) { const q = k => { const a = Math.PI / 8 - .16 + k * Math.PI / 4; return [710 + Math.cos(a) * 27.02, -146 + Math.sin(a) * 27.02] }; (D.flood ||= []).push([...q(i + 1), ...q(i), UP + 5.3, 1.9, 1, UP]) } // белый свет на восьмиграннике Купола Скалы
  for (const b of D.bld) { if (!b[7]) continue; const [x, z] = mid(b[8]), near = l => l.some(q => Math.hypot(q[0] - x, q[1] - z) < 2.2); if (near(ARC)) { arcs.push(obb(b[8])); b.skip = true; b[1] = 0 } else if (near(DOMES)) { b.skip = true; b[1] = 0 } }
}
function gardens(g, V) {
  for (const r of V.g) {
    const c = hash(r[0], r[1]); cap(g, r, [], LO + .24, c < .5 ? [150, 148, 104] : [168, 150, 112], c < .62 ? L.GRASS : L.EARTH); let s = 0; const n = r.length / 2; for (let i = 0; i < n; i++) s += r[i * 2] * r[(i + 1) % n * 2 + 1] - r[(i + 1) % n * 2] * r[i * 2 + 1];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = [r[i * 2] / 10, r[i * 2 + 1] / 10], b = [r[j * 2] / 10, r[j * 2 + 1] / 10], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .2) continue; g.box([(a[0] + b[0]) / 2, LO, (a[1] + b[1]) / 2], [(b[0] - a[0]) / l, 0, (b[1] - a[1]) / l], [-(b[1] - a[1]) / l, 0, (b[0] - a[0]) / l], l + .3, .42, .36, ST, L.SAWN) }
  }
}
function platform(g, r) {
  cap(g, r, [], UP, PAV, L.FLAG); const n = r.length / 2; let s = 0; for (let i = 0; i < n; i++) s += r[i * 2] * r[(i + 1) % n * 2 + 1] - r[(i + 1) % n * 2] * r[i * 2 + 1];
  for (let i = 0; i < n; i++) { let a = [r[i * 2] / 10, r[i * 2 + 1] / 10], j = (i + 1) % n, b = [r[j * 2] / 10, r[j * 2 + 1] / 10]; if (s > 0) [a, b] = [b, a]; const { F, l } = segF(...a, ...b); g.quad(F.p(0, LO - .2), F.p(l, LO - .2), F.p(l, UP), F.p(0, UP), ST, L.DRESS); g.box(F.p(l / 2, UP, -.25), F.t, F.n, l, .55, .4, CAP, L.SAWN) }
}
/** Аркада на краю площадки и широкая лестница к ней. */
function arcade(g, o) {
  let [tx, tz] = o.t, nx = -tz, nz = tx; if ((o.m[0] - CX) * nx + (o.m[1] - CZ) * nz < 0) { nx = -nx; nz = -nz; tx = -tx; tz = -tz } const l = o.l, F = frame(o.m[0] - tx * l / 2, o.m[1] - tz * l / 2, tx, tz, nx, nz), n = Math.max(3, Math.round(l / 4.2)), pw = .75, w = l / n;
  for (let i = 0; i <= n; i++) g.box(F.p(i * w, UP, 0), F.t, F.n, i % n ? pw * .7 : pw * 1.5, 4, i % n ? .7 : 1.15, ST, L.SAWN); for (let i = 0; i < n; i++) archBand(g, F, i * w + pw * .35, (i + 1) * w - pw * .35, UP + 3.7, UP + 7, .42, ST, L.SAWN); for (let i = 0; i <= n; i++) g.box(F.p(i * w, UP + 3.9, 0), F.t, F.n, pw * .74, 3.1, .84, ST, L.SAWN); g.box(F.p(l / 2, UP + 7, 0), F.t, F.n, l + 1.3, .5, 1.2, CAP, L.SAWN);
  const m = 14; for (let i = 0; i < m; i++) { const h = (UP - LO) * (1 - (i + .5) / m); g.box(F.p(l / 2, LO - .2, 1 + i * .62), F.t, F.n, l - .6, h + .2, .62, CAP, L.SAWN) } for (const e of [-.1, l + .1]) g.box(F.p(e, LO - .2, 2.6), F.t, F.n, .7, 2.6, 4.6, ST, L.DRESS)
}
function kiosk(g, x, z, r, y) {
  const n = 8, h = r * 1.15 + 1.4; for (let i = 0; i < n; i++) { const a = (i + .5) / n * 6.2832, b = (i + 1.5) / n * 6.2832, A = [x + Math.cos(b) * r, z + Math.sin(b) * r], B = [x + Math.cos(a) * r, z + Math.sin(a) * r], { F, l } = segF(...A, ...B); g.quad(F.p(0, y), F.p(l, y), F.p(l, y + h), F.p(0, y + h), ST, L.SAWN); archFill(g, F, l / 2, l * .28, y + .1, y + h * .55, .04, [92, 88, 82], L.PAINT) }
  g.lathe(x, y + h, z, [[r + .3, 0], [r + .3, .22], [r * .86, .3], [r * .84, .3 + r * .28], [r * .82, .5 + r * .4], [r * .62, .5 + r * .82], [r * .3, .5 + r * 1.06], [.04, .5 + r * 1.16]], 20, r > 4 ? [206, 208, 206] : [226, 222, 212], r > 4 ? L.LEAD : L.PLAST); g.lathe(x, y + h + .5 + r * 1.12, z, [[.1, 0], [.05, .5], [.12, .7], [.02, 1.2]], 6, W, L.GOLD)
}
function domeOfRock(g) {
  const X = 710, Z = -146, Y = UP, R = 26.9, a0 = Math.PI / 8 - .16, FA = [236, 238, 226]; for (let i = 0; i < 8; i++) {
    const a = a0 + i * Math.PI / 4, b = a + Math.PI / 4, A = [X + Math.cos(b) * R, 0, Z + Math.sin(b) * R], B = [X + Math.cos(a) * R, 0, Z + Math.sin(a) * R], l = Math.hypot(A[0] - B[0], A[2] - B[2]), F = frame(A[0], A[2], (B[0] - A[0]) / l, (B[2] - A[2]) / l, Math.cos((a + b) / 2), Math.sin((a + b) / 2)), q = (y0, y1, d, c, u) => g.quad(F.p(0, Y + y0, d), F.p(l, Y + y0, d), F.p(l, Y + y1, d), F.p(0, Y + y1, d), c, u);
    q(0, 5.4, 0, [244, 240, 232], L.SAWN); q(5.4, 11, 0, FA, L.FAIENCE); q(11, 12.2, .08, [90, 120, 176], L.FAIENCE); g.box(F.p(l / 2, Y + 12.2, 0), F.t, F.n, l + .3, .35, .5, CAP, L.SAWN); g.box(F.p(l / 2, Y + 5.3, 0), F.t, F.n, l + .1, .22, .3, CAP, L.SAWN); g.box(F.p(l / 2, Y, .2), F.t, F.n, l + .3, .5, .6, ST, L.SAWN);
    for (let k = 0; k < 7; k++) { const s = (k + .5) * l / 7, w = l / 7 * .33, door = k === 3 && i % 2 === 0; if (door) { g.box(F.p(s, Y, 1.4), F.t, F.n, 7.4, 5.4, 2.8, ST, L.SAWN); archFill(g, F, s, 1.7, Y, Y + 3.4, 2.84, [62, 92, 78], L.PAINT); g.lathe(...F.p(s, Y + 5.4, 1.2), [[2.3, 0], [2.1, .8], [1.2, 1.6], [.05, 2]], 14, [200, 204, 204], L.LEAD) } else { g.quad(F.p(s - w - .35, Y + .9, .05), F.p(s + w + .35, Y + .9, .05), F.p(s + w + .35, Y + 4.9, .05), F.p(s - w - .35, Y + 4.9, .05), k % 2 ? [214, 206, 198] : [226, 222, 214], L.SAWN) } archFill(g, F, s, w + .3, Y + 5.7, Y + 8.9, .05, [244, 242, 230], L.SAWN); archFill(g, F, s, w, Y + 5.8, Y + 8.9, .09, [44, 72, 132], L.GLASS) }
  }
  const oct = r => [...Array(8)].flatMap((_, i) => { const a = a0 + i * Math.PI / 4; return [(X + Math.cos(a) * r) * 10, (Z + Math.sin(a) * r) * 10] }); // пологая свинцовая крыша поднимается к барабану
  for (let i = 0; i < 8; i++) { const a = a0 + i * Math.PI / 4, b = a + Math.PI / 4, p = (q, r, y) => [X + Math.cos(q) * r, y, Z + Math.sin(q) * r]; g.quad(p(b, R - .3, Y + 12.4), p(a, R - .3, Y + 12.4), p(a, 11.2, Y + 14.6), p(b, 11.2, Y + 14.6), [122, 124, 122], L.PLAST) } cap(g, oct(R - .2), [], Y + 12.2, [200, 202, 200], L.LEAD);
  g.lathe(X, Y + 13, Z, [[11.1, 0], [11.1, 1.8]], 48, [84, 116, 172], L.FAIENCE); g.lathe(X, Y + 14.8, Z, [[11.05, 0], [11.05, 4.6]], 48, FA, L.FAIENCE); for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * 6.2832, F = frame(X + Math.cos(a) * 11.1 + Math.sin(a) * 1.05, Z + Math.sin(a) * 11.1 - Math.cos(a) * 1.05, -Math.sin(a), Math.cos(a), Math.cos(a), Math.sin(a)); archFill(g, F, 1.05, .8, Y + 15.4, Y + 17.4, .12, [38, 58, 108], L.GLASS) } g.lathe(X, Y + 19.3, Z, [[11.5, 0], [11.7, .3], [11.6, .7]], 48, CAP, L.SAWN);
  const dp = [[11.4, 0]]; for (let k = 1; k <= 18; k++) { const q = k / 18 * Math.PI / 2; dp.push([Math.max(.02, Math.cos(q * .985) * 11.9 * (1 - .02 * Math.sin(q * 2))), .8 + Math.pow(Math.sin(q), .93) * 13.6]) } g.lathe(X, Y + 19.7, Z, dp, 64, W, L.GOLD, .7); g.lathe(X, Y + 34, Z, [[.5, 0], [.15, .8], [.4, 1.3], [.1, 1.8], [.06, 4]], 10, W, L.GOLD);
  g.lathe(752, UP, -153, [[6.2, 0], [6.2, .3], [5.9, .3]], 11, ST, L.SAWN); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.2832; g.cyl([752 + Math.cos(a) * 5.8, UP + .3, -153 + Math.sin(a) * 5.8], [752 + Math.cos(a) * 5.8, UP + 4, -153 + Math.sin(a) * 5.8], .24, [214, 222, 210], L.SAWN, 6) } g.lathe(752, UP + 4, -153, [[6.3, 0], [6.3, 1.5], [6.7, 1.6], [3.2, 2.9], [3.2, 5.2], [3.4, 5.3], [3, 6.6], [1.8, 7.9], [.05, 8.6]], 22, [176, 190, 206], L.LEAD) // Купол Цепи
}
/** Аль-Акса: высокий средний неф под двускатной крышей, боковые нефы, галерея на севере, свинцовый купол на юге. */
function aqsa(g, r) {
  const y = LO, ring = r.map(v => v / 10), n = ring.length / 2; let a = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; a += ring[i * 2] * ring[j * 2 + 1] - ring[j * 2] * ring[i * 2 + 1] }
  const ang = -.150, ux = Math.sin(-ang), uz = -Math.cos(ang), t = [-uz, 0, ux], S = [ux, 0, uz]; // S: на север вдоль здания, t: на восток
  const [mx, mz] = [745, 85], P = (e, s) => [mx + t[0] * e + S[0] * s, mz + t[2] * e + S[2] * s]; let e0 = 1e9, e1 = -1e9, s0 = 1e9, s1 = -1e9; for (let i = 0; i < n; i++) { const dx = ring[i * 2] - mx, dz = ring[i * 2 + 1] - mz, e = dx * t[0] + dz * t[2], s = dx * S[0] + dz * S[2]; e0 = Math.min(e0, e); e1 = Math.max(e1, e); s0 = Math.min(s0, s); s1 = Math.max(s1, s) }
  console.log('Аль-Акса', [e0, e1, s0, s1].map(v => v.toFixed(1)).join(' ')); const SA = Math.max(s0 + 3, -7.5) /* не дальше южной стены Горы */, N1 = Math.min(s1, 76), LEADC = [142, 143, 138];
  const edge = e => { const q = P(e, 0), w = (q[0] - 757.6) * .1745 + (q[1] - 95) * .9847, k = S[0] * .1745 + S[2] * .9847; return Math.max(SA, (-1.1 - w) / k) }; const nave = (a, b, h, ridge, c) => { const SA = Math.max(edge(a), edge(b)), A = P(a, SA), B = P(b, SA), C = P(b, N1), E = P(a, N1), M0 = P((a + b) / 2, SA), M1 = P((a + b) / 2, N1), v = (p, q) => [p[0], y + q, p[1]]; g.quad(v(B, 0), v(C, 0), v(C, h), v(B, h), ST, L.DRESS); g.quad(v(E, 0), v(A, 0), v(A, h), v(E, h), ST, L.DRESS); g.quad(v(C, 0), v(E, 0), v(E, h), v(C, h), ST, L.DRESS); g.quad(v(A, 0), v(B, 0), v(B, h), v(A, h), ST, L.DRESS); g.quad(v(B, h), v(C, h), v(M1, ridge), v(M0, ridge), LEADC, L.PLAST); g.quad(v(E, h), v(A, h), v(M0, ridge), v(M1, ridge), LEADC, L.PLAST); g.tri(v(C, h), v(E, h), v(M1, ridge), ST, L.DRESS); g.tri(v(A, h), v(B, h), v(M0, ridge), ST, L.DRESS);
    for (const [Q, dx, nn] of [[B, S, t], [E, S.map(q => -q), t.map(q => -q)]]) { const F = frame(Q[0], Q[1], dx[0], dx[2], nn[0], nn[2]), len = N1 - SA, k = Math.floor(len / 5.2); for (let i = 0; i < k; i++) archFill(g, F, (i + .5) / k * len, .95, y + c, y + c + 1.9, .35, [104, 100, 92], L.PAINT) } };
  nave(-9, 9, 15.5, 18.6, 12.4); nave(-22, -9.1, 10.5, 12.4, 6.6); nave(9.1, 22, 10.5, 12.4, 6.6); if (e1 > 25) nave(22.1, Math.min(e1, 38), 8.6, 9.8, 4.8); if (e0 < -25) nave(Math.max(e0, -38), -22.1, 8.6, 9.8, 4.8);
  { const F = frame(...P(22, N1 + 5), -t[0], -t[2], S[0], S[2]), w = 44 / 7; for (let i = 0; i <= 7; i++) g.box(F.p(i * w, y, 0), F.t, F.n, 1.3, 6, 1.4, ST, L.SAWN); for (let i = 0; i < 7; i++) archBand(g, F, i * w + .65, (i + 1) * w - .65, y + 5, y + 9.6, .55, ST, L.SAWN); g.box(F.p(22, y + 9.6, -2.4), F.t, F.n, 45, .7, 6.4, CAP, L.SAWN); g.box(F.p(22, y + 10.3, .3), F.t, F.n, 14, 2.2, .8, ST, L.SAWN) }
  const [dx, dz] = P(0, 0), p = [[8.4, 0], [8.4, 1], [7.7, 1.2], [7.7, 5.2], [8.1, 5.4]]; for (let k = 1; k <= 14; k++) { const q = k / 14 * Math.PI / 2; p.push([Math.cos(q) * 8 + .01, 5.4 + Math.pow(Math.sin(q), .95) * 9.2]) } g.lathe(dx, y + 15.5, dz, p, 40, [112, 120, 128], L.LEAD); g.lathe(dx, y + 30, dz, [[.3, 0], [.1, .8], [.35, 1.2], [.05, 2.6]], 8, W, L.GOLD); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, F = frame(dx + Math.cos(a) * 7.72 + Math.sin(a) * .7, dz + Math.sin(a) * 7.72 - Math.cos(a) * .7, -Math.sin(a), Math.cos(a), Math.cos(a), Math.sin(a)); archFill(g, F, .7, .55, y + 17.4, y + 19.2, .05, [50, 56, 66], L.PAINT) }
}
/** Золотые ворота: замурованный двойной проём в восточной стене. */
function golden(g) {
  const a = [893.8, -242.6], b = [892.2, -260.4], { F, l } = segF(a[0] + 1.2, a[1], b[0] + 1.2, b[1]), f = F.nx > 0 ? F : segF(b[0] + 1.2, b[1], a[0] + 1.2, a[1]).F, y = gy(898, -251); // лицом на восток
  g.box(f.p(l / 2, y - 3, -4.6), f.t, f.n, l, 45.6 - y, 10, ST, L.OLD, true, ST, L.FLAG); for (let i = 0; i < Math.floor(l / 1.7); i++) g.box(f.p(.6 + i * 1.7, 42.6, .1), f.t, f.n, .95, 1.1, .6, ST, L.OLD);
  for (const s of [l * .28, l * .72]) { archFill(g, f, s, 2.9, y - .5, y + 5, .46, CAP, L.SAWN); archFill(g, f, s, 2.3, y - .5, y + 5, .52, [206, 192, 166], L.RUBBLE) } g.box(f.p(l / 2, y - 1, .55), f.t, f.n, 1.1, 6.6, .5, ST, L.SAWN); for (const s of [.5, l - .5]) g.box(f.p(s, y - 1, .4), f.t, f.n, 1.2, 12, .7, ST, L.DRESS); g.box(f.p(l / 2, y + 9.4, .5), f.t, f.n, l, .5, .5, CAP, L.SAWN);
  for (const s of [l * .28, l * .72]) { const q = f.p(s, 42.6, -5); g.lathe(q[0], 42.6, q[2], [[3.2, 0], [3.2, .8], [2.6, 2], [1.4, 2.9], [.05, 3.2]], 16, [222, 214, 196], L.PLAST) }
}
export function buildMount() {
  const V = valeData(), M = D.city.mount; let g = new Geo(40000); cap(g, M.map(v => v * 10), [], LO, PAV, L.FLAG); for (let i = 0; i < M.length - 2; i += 2) wall(M[i], M[i + 1], M[i + 2], M[i + 3]);
  gardens(g, V); platform(g, V.up); for (const o of arcs) arcade(g, o); for (const [x, z, r] of DOMES) kiosk(g, x, z, r, x > 652 && x < 790 && z > -245 && z < -85 ? UP : LO); addMesh(g);
  g = new Geo(40000); domeOfRock(g); aqsa(g, V.aq); golden(g);
  for (const [x, z] of [[616, -76], [663, 89], [566, -372], [740, -380]]) { for (let k = 0; k < 30; k++) { const a = k / 30 * 6.2832; (D.hl ||= []).push([x + Math.cos(a) * 2.75, LO + 26.7, z + Math.sin(a) * 2.75, 150, 255, 170, .26, 6]) } g.box([x, LO - 2, z], X1, Z1, 5, 17, 5, ST, L.DRESS); g.box([x, LO + 15, z], X1, Z1, 5.5, .4, 5.5, CAP, L.SAWN); g.lathe(x, LO + 15.4, z, [[2, 0], [2, 9], [2.9, 10], [2.9, 11], [2.75, 11], [2.75, 10.2], [1.6, 10.2], [1.6, 15], [2, 15.4], [1.7, 17], [.8, 18.8], [.05, 19.6]], 14, ST, L.DRESS); g.lathe(x, LO + 34.8, z, [[.12, 0], [.05, 1], [.16, 1.4], [.02, 2.2]], 6, W, L.GOLD) }
  addMesh(g)
}
