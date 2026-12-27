// Рынок Махане-Иегуда по снимкам 2018 года: светлая мембранная крыша на стальных фермах над рядами, прилавки, полосатые маркизы, лампы на тросах.
import { THREE, D, Q, scene, gy, lerp, clamp } from './core.js';
import { Geo, L, photo } from './geo.js';
import { hash, inside, edgeFrame, GEN, trayPh } from './city.js';
const STEEL = [150, 165, 182], DARKS = [52, 56, 62], WALL = [3695, 3696, 3697, 3698, 3699, 3700, 3701, 3702, 3703, 3704, 3734];
/** Крытые ряды: оси проходов. Первый — Эц-Хаим от Агрипас до Яффо. */
const LANES = [
  [-1393.6, -800, -1400, -821, -1409, -858, -1411, -874, -1413, -892, -1415, -908, -1416, -919, -1417, -934, -1419, -952, -1421.6, -996],
  [-1412, -857, -1458, -855], [-1413, -875, -1458, -873], [-1415, -893, -1459, -893], [-1417, -910, -1460, -908], [-1418, -920, -1460, -919], [-1421, -953, -1441, -952], [-1441, -947, -1461, -946],
  [-1426, -855, -1415, -815], [-1438, -854, -1435, -833, -1437, -823], [-1417, -816, -1437, -821.5, -1453, -821.5], [-1438, -950, -1440, -980]];
/** Лавки с карточек: имя, ширина и высота в метрах. */
const SHOTS = [['miz', 4.4], ['spices', 3.2], ['miz2', 4.2], ['basher', 4.4], ['kahana', 4], ['sweets', 3.2], ['donuts', 4.2], ['blue', 4], ['bar1', 3.4], ['juice2', 3.8], ['super', 4.2], ['tahini', 3.6], ['kubbe', 2.7], ['green', 2.7], ['store', 4]];
const TRAYS = [['m_dried'], ['m_fruit'], ['m_nuts'], ['m_sweet'], ['m_front']], TR = { spice: ['m_dried', 'm_nuts', 'g_spice', 'm_dried', 'g_nuts', 'm_nuts', 'g_spice2'], fruit: ['m_fruit', 'm_fruit', 'm_dried', 'm_fruit', 'g_herbs'], bread: ['m_sweet', 'g_burekas', 'g_bread', 'm_sweet', 'g_bagel'] };
/** Прилавок рынка: товар с настоящих снимков, лоток из стали или зелёной фанеры с лампой, щит лавки, ценники. */
export function stall(g, F, a, b, kind, seed) {
  const w = b - a, m = Math.max(1, Math.round(w / 1.55)), T = TR[kind] || TR.spice, h = hash(seed, 31), q = F.p((a + b) / 2, 0, .7), y = gy(q[0], q[2]), fr = h < .34 ? [[44, 96, 78], L.PAINT] : h < .62 ? [[150, 156, 160], L.PAINT] : h < .8 ? [[46, 50, 54], L.PAINT] : [[122, 92, 64], L.WOOD], dp = 1.12;
  for (let i = 0; i < m; i++) { const s0 = a + i * w / m, s1 = a + (i + 1) * w / m; trayPh(g, F, s0, s1, y, .72, 1.02, .08, dp, T[Math.floor(hash(seed, i, 33) * T.length)], seed + i, fr); for (let k = 0; k < 3; k++) { const s = lerp(s0 + .2, s1 - .2, hash(seed, i, 40 + k)), t = .15 + hash(seed, i, 50 + k) * .6, d = lerp(dp, .08, t), v = y + lerp(.72, 1.02, t) + .06, c = [[252, 226, 60], [250, 250, 246], [120, 226, 110]][Math.floor(hash(seed, i, 60 + k) * 3)], A = F.p(s - .05, v, d + .03), B = F.p(s + .05, v, d + .03), C = F.p(s + .05, v + .08, d - .01), E = F.p(s - .05, v + .08, d - .01); g.quad(A, B, C, E, c, L.PAINT); for (const e of [.02, .048]) g.quad(F.p(s - .03, v + e, d + .032 - e / 2), F.p(s + .025, v + e, d + .032 - e / 2), F.p(s + .025, v + e + .012, d + .026 - e / 2), F.p(s - .03, v + e + .012, d + .026 - e / 2), [60, 40, 90], L.PAINT) } }
  if (h < .34) { g.box(F.p((a + b) / 2, y + .5, dp + .05), F.t, F.n, Math.min(1.2, w * .6), .045, .05, [236, 255, 226], L.EMIS, false) } else if (h >= .62 && h < .8 && kind === 'spice') { const c = (a + b) / 2, k = Math.min(w / 2 - .1, .8), p = photo('m_front'); g.quad(F.p(c - k, y + .04, dp + .035), F.p(c + k, y + .04, dp + .035), F.p(c + k, y + .72, dp + .035), F.p(c - k, y + .72, dp + .035), [255, 255, 255], ...p) }
}
/** Стопка ящиков из-под фруктов у стены между лавками. */
export function crates(g, F, s, seed) { const q = F.p(s, 0, .4), y = gy(q[0], q[2]), c = [[52, 122, 62], [150, 40, 34], [40, 42, 46], [176, 140, 96], [196, 164, 116]], n = 2 + Math.floor(hash(seed, 81) * 4); for (let i = 0; i < n; i++) { const o = F.p(s + (hash(seed, i, 82) - .5) * .05, y - .02 + i * .27, .38), k = c[Math.floor(hash(seed, i >> 1, 83) * 5)]; g.box(o, F.t, F.n, .56, .23, .38, k, L.PLAST, false, k.map(v => v * .35)); g.quad(F.p(s - .1, y + .13 + i * .27, .576), F.p(s + .1, y + .13 + i * .27, .576), F.p(s + .1, y + .17 + i * .27, .576), F.p(s - .1, y + .17 + i * .27, .576), k.map(v => v * .3), L.PAINT) } }
const GOODS = { miz: 'spice', spices: 'spice', miz2: 'spice', kahana: 'spice', sweets: 'bread', juice2: 'fruit', tahini: 'spice', store: 'fruit', basher: 'bread' };
export const hasStall = k => k in TR;
export const marketGoods = n => GOODS[n];
export const marketSize = n => { const s = SHOTS.find(q => q[0] === n); return s && [s[1], 3.25] };
/** Лавка для пролёта: соседние не повторяются. */
export const marketShop = (k, q) => SHOTS[(Math.floor(hash(k, 5) * 15) + q * 4) % 15][0];
const poly = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]); return o };
/** До земли и домов: восточный ряд Эц-Хаим, мостовая рынка, лавки в домах открытой улицы. */
export function tuneMarket() {
  [...SHOTS, ...TRAYS].forEach(([n], i) => { D.ph.m[n] = [69 + (i >> 1), .003, i & 1 ? .002 : .502, .997, i & 1 ? .498 : .998, 0] });
  const C = D.city, set = (r, h, up) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < r.length; i += 2) { a = Math.min(a, r[i]); c = Math.max(c, r[i]); b = Math.min(b, r[i + 1]); d = Math.max(d, r[i + 1]) } for (let v = Math.floor(b / 10); v <= d / 10; v++) for (let u = Math.floor(a / 10); u <= c / 10; u++) { const i = Math.floor(v - C.z0) * C.w + Math.floor(u - C.x0); if ((up || D.height[i] > h) && inside(r, u * 10 + 5, v * 10 + 5)) D.height[i] = h } };
  for (const e of C.edges) if (!e[4] && e[3] > 1.7 && e[3] < 3) { const p = e[6]; let k = 0; for (let i = 0; i < p.length; i += 2) if (laneD(p[i], p[i + 1]) < 2.6) k++; if (k * 2 === p.length) e[3] = 1.7 } // прилавки сужают проход
  D.mkE = new Set(); const mark = (bi, f) => { const B = D.bld[bi], c = [...B[9]]; for (let i = 0; i < c.length; i++) { const { F, l } = edgeFrame(B[8], i, B[11]); if (l > 2.8 && f(F)) { c[i] = '4'; D.mkE.add(bi * 1000 + i) } } B[9] = c.join('') };
  const E = D.bld[3734]; E[0] = 6; E[1] = 5.2; E[2] = 0; E[6] = 0; mark(3734, F => F.nx < -.8); set(E[8], 5.2);
  // Восточная сторона южной части: на карте её нет, на снимках там такие же лавки
  const e = [-1409.4, -872, -1406.6, -858, -1397.6, -821, -1392.4, -803], w = [-1386, -806, -1391, -822, -1400, -859, -1403, -873], r = [...e, ...w].map(v => Math.round(v * 10)); let a = 1e9, b = -1e9; for (let i = 0; i < r.length; i += 2) { const y = gy(r[i] / 10, r[i + 1] / 10); a = Math.min(a, y); b = Math.max(b, y) }
  let ar = 0; for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; ar += r[i] * r[j + 1] - r[j] * r[i + 1] } const bi = D.bld.length; D.bld.push([6, 5.2, 0, 0, a + 700, b + 700, 0, 0, r, '11111111', [], ar > 0 ? 1 : -1, '']);
  { const F = edgeFrame(r, 0, D.bld[bi][11]).F; if (F.nx > 0) D.bld[bi][11] *= -1 } mark(bi, F => F.nx < -.8); set(r, 5.2, true); WALL.push(bi);
  for (const k of [3707, 3706, 3705, 3693, 3694, 3797]) mark(k, F => F.nx > .9);
  // мостовая: метка 2 — крытые ряды, 3 — открытая улица
  const m = D.jafTex.image, T = m.data, ca = -.0863, sa = .9963; for (let j = 28; j < 136; j++) for (let i = 22; i < 74; i++) { const x = -1520 + i * 2, z = -1062 + j * 2, k = (j * m.width + i) * 4; if (T[k + 3] && !(Math.abs(T[k + 1]) > 8 && laneD(x, z) < 5) || z > -797 || z < -1003 || x < -1475 || laneD(x, z) > 6.5 && x > -1420 + (z + 1003) * .13) continue; T[k] = x * ca + z * sa; T[k + 1] = x * sa - z * ca; T[k + 2] = 1e3; T[k + 3] = laneD(x, z) < 4 || x > -1455 ? 2 : 3 } D.jafTex.needsUpdate = true
}
const laneD = (x, z) => { let b = 99; for (const p of LANES) for (let i = 0; i < p.length - 2; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], t = clamp(((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz), 0, 1); b = Math.min(b, Math.hypot(x - p[i] - dx * t, z - p[i + 1] - dz * t)) } return b };
/** Расстояние от точки до ближайшей стены рынка в направлении (dx, dz). */
let SEG = null; const cast = (x, z, dx, dz) => { SEG ||= WALL.flatMap(k => { const r = D.bld[k][8], n = r.length / 2; return [...Array(n)].map((_, i) => { const j = (i + 1) % n; return [r[i * 2] / 10, r[i * 2 + 1] / 10, r[j * 2] / 10, r[j * 2 + 1] / 10] }) }); let b = null; for (const [a, c, e, f] of SEG) { const ex = e - a, ez = f - c, q = dx * ez - dz * ex; if (Math.abs(q) < 1e-6) continue; const t = ((a - x) * ez - (c - z) * ex) / q, u = ((a - x) * dz - (c - z) * dx) / q; if (t > .3 && t < 5.6 && u >= 0 && u <= 1 && (b === null || t < b)) b = t } return b };
const EAVE = 4.28, PROF = [[1, 0], [.93, .62], [.78, 1.18], [.56, 1.62], [.32, 1.92], [.13, 2.06]], RIDGE = 2.36;
/** Сечения ряда через полтора метра: середина между стенами, ширина, высота земли. */
function sections(p, main) {
  const P = poly(p), S = []; for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 1.5)), dx = (bx - ax) / l, dz = (bz - az) / l; for (let k = 0; k < n; k++) { const x = lerp(ax, bx, k / n), z = lerp(az, bz, k / n); S.push({ x, z, dx, dz, r: cast(x, z, -dz, dx), l: cast(x, z, dz, -dx) }) } }
  while (!main && S.length && !(S[0].r && S[0].l)) S.shift(); while (!main && S.length && !(S.at(-1).r && S.at(-1).l)) S.pop(); if (S.length < 4) return [];
  for (const k of ['r', 'l']) { const v = S.map(s => s[k]); S.forEach((s, i) => { if (v[i] === null) for (let d = 1; d < S.length; d++) { const q = v[i - d] ?? v[i + d]; if (q) { s[k] = q; break } } }); for (let t = 0; t < 3; t++) { const c = S.map(s => s[k]); S.forEach((s, i) => { s[k] = (c[Math.max(0, i - 1)] + c[i] * 2 + c[Math.min(S.length - 1, i + 1)]) / 4 }) } }
  for (let t = 0; t < 3; t++) { const c = S.map(s => [s.dx, s.dz]); S.forEach((s, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(S.length - 1, i + 1)], x = a[0] + c[i][0] * 2 + b[0], z = a[1] + c[i][1] * 2 + b[1], m = Math.hypot(x, z); s.dx = x / m; s.dz = z / m }) }
  S.forEach(s => { const o = (s.r - s.l) / 2; s.w = (s.r + s.l) / 2; s.cx = s.x - s.dz * o; s.cz = s.z + s.dx * o; s.y = gy(s.cx, s.cz) }); for (let t = 0; t < 6; t++) { const c = S.map(s => s.y); S.forEach((s, i) => { s.y = (c[Math.max(0, i - 1)] + c[i] * 2 + c[Math.min(S.length - 1, i + 1)]) / 4 }) } let d = 0; S.forEach((s, i) => { if (i) d += Math.hypot(s.cx - S[i - 1].cx, s.cz - S[i - 1].cz); s.s = d }); return S
}
const pt = (s, u, h) => [s.cx - s.dz * u, s.y + h, s.cz + s.dx * u];
/** Лампа-колокол на проводе. */
export function hang(g, x, y0, z, y1, k = 1) { g.cyl([x, y1, z], [x, y0, z], .012, DARKS, L.PAINT, 3); const n = Q.mobile ? 7 : 12; g.lathe(x, y1 - .34 * k, z, [[.27, 0], [.25, .07], [.15, .16], [.07, .21], [.06, .32], [.02, .36]].map(q => [q[0] * k, q[1] * k]), n, [70, 74, 80], L.PAINT); g.lathe(x, y1 - .34 * k, z, [[0, -.05], [.12, -.02], [.21, .02]].map(q => [q[0] * k, q[1] * k]), n, [255, 232, 196], L.EMIS) }
const bulb = (g, x, y, z) => { g.cyl([x, y + .1, z], [x, y + .75, z], .006, DARKS, L.PAINT, 3); g.lathe(x, y - .06, z, [[.004, 0], [.05, .03], [.055, .08], [.022, .14], [.02, .2]], 6, [255, 226, 176], L.EMIS) };
const flood = (g, s, u, h) => { const p = pt(s, u, h), n = [Math.sign(u) * s.dz, 0, -Math.sign(u) * s.dx], t = [s.dx, 0, s.dz]; g.box(p, t, n, .34, .2, .14, DARKS, L.PAINT, false); const q = [p[0] + n[0] * .075, p[1] + .02, p[2] + n[2] * .075], a = e => [q[0] + t[0] * e, q[1], q[2] + t[2] * e], up = v => [v[0], v[1] + .16, v[2]], sg = n[0] * t[2] - n[2] * t[0] < 0; const A = a(sg ? .15 : -.15), B = a(sg ? -.15 : .15); g.quad(A, B, up(B), up(A), [236, 244, 255], L.EMIS); g.quad(B, A, up(A), up(B), [236, 244, 255], L.EMIS) };
function roof(S, no) {
  const g = new Geo(20000), M = Q.mobile, two = (a, b, c, d, col, l, uv) => { g.quad(a, b, c, d, col, l, uv); g.quad(b, a, d, c, col, l, [uv[2], uv[3], uv[0], uv[1], uv[6], uv[7], uv[4], uv[5]]) };
  for (let i = 0; i < S.length - 1; i++) { const a = S[i], b = S[i + 1]; if (Math.hypot(a.cx - b.cx, a.cz - b.cz) > 4) continue;
    for (const k of [1, -1]) { let v = 0;
      for (let j = 0; j < PROF.length - 1; j++) { const [u0, h0] = PROF[j], [u1, h1] = PROF[j + 1], n = v + Math.hypot((u1 - u0) * a.w, h1 - h0), A = pt(a, u0 * a.w * k, EAVE + h0), B = pt(b, u0 * b.w * k, EAVE + h0), C = pt(b, u1 * b.w * k, EAVE + h1), E = pt(a, u1 * a.w * k, EAVE + h1); two(A, B, C, E, [250, 250, 248], 28, [a.s, v, b.s, v, b.s, n, a.s, n]); v = n }
      const [u0, h0] = PROF.at(-1), A = pt(a, u0 * a.w * k, EAVE + h0), B = pt(b, u0 * b.w * k, EAVE + h0); two(A, B, pt(b, 0, EAVE + RIDGE), pt(a, 0, EAVE + RIDGE), [196, 222, 244], 29, [a.s, 0, b.s, 0, b.s, .5, a.s, .5]);
      // жёлоб вдоль стены, трубы и лоток с проводами
      const w0 = a.w - .1, w1 = b.w - .1; g.cyl(pt(a, w0 * k, EAVE - .12), pt(b, w1 * k, EAVE - .12), .15, STEEL, L.PAINT, M ? 5 : 8); if (!M) { g.cyl(pt(a, (w0 - .26) * k, EAVE - .02), pt(b, (w1 - .26) * k, EAVE - .02), .05, STEEL, L.PAINT, 5); g.cyl(pt(a, (w0 + .02) * k, EAVE - .42), pt(b, (w1 + .02) * k, EAVE - .42), .035, [120, 124, 128], L.PAINT, 4) }
      g.cyl(pt(a, PROF[3][0] * a.w * k, EAVE + PROF[3][1] - .1), pt(b, PROF[3][0] * b.w * k, EAVE + PROF[3][1] - .1), .035, STEEL, L.PAINT, 4); g.cyl(pt(a, u0 * a.w * k, EAVE + h0 - .03), pt(b, u0 * b.w * k, EAVE + h0 - .03), .045, STEEL, L.PAINT, 5) } }
  let nt = 0; for (let i = 0; i < S.length; i += 2, nt++) { const s = S[i], r = M ? 4 : 6;
    for (const k of [1, -1]) { for (let j = 0; j < PROF.length - 1; j++) g.cyl(pt(s, PROF[j][0] * s.w * k, EAVE + PROF[j][1] - .08), pt(s, PROF[j + 1][0] * s.w * k, EAVE + PROF[j + 1][1] - .08), .045, STEEL, L.PAINT, r); g.cyl(pt(s, .13 * s.w * k, EAVE + 1.98), pt(s, 0, EAVE + RIDGE - .04), .035, STEEL, L.PAINT, 4); g.cyl(pt(s, .56 * s.w * k, EAVE + 1.54), pt(s, 0, EAVE + 1.62), .03, STEEL, L.PAINT, 4); g.cyl(pt(s, .32 * s.w * k, EAVE + 1.84), pt(s, 0, EAVE + 1.62), .024, STEEL, L.PAINT, 4)
      if (nt % 2 === (k > 0 ? 0 : 1)) flood(g, s, (s.w - .42) * k, EAVE - .22) }
    g.cyl(pt(s, 0, EAVE + 1.62), pt(s, 0, EAVE + RIDGE - .04), .026, STEEL, L.PAINT, 4);
    if (nt % 2 === 0 && i > 0 && i < S.length - 1) { const p = pt(s, 0, 0); hang(g, p[0], s.y + EAVE + 1.62, p[2], s.y + 4.75) }
    if (nt % 4 === 1) for (const q of [-.3, 0, .3]) { const p = pt(s, q, EAVE + 1.42); g.lathe(p[0], p[1], p[2], [[.09, 0], [.1, .06], [.07, .2]], 7, DARKS, L.PAINT); g.lathe(p[0], p[1] - .005, p[2], [[0, 0], [.085, .004]], 7, [255, 240, 214], L.EMIS) } }
  // лампочки над прилавками и щиты поперёк прохода
  for (let i = 0; i < S.length - 1; i++) for (const k of [1, -1]) { const s = S[i], h = hash(no * 97 + i, k + 2); if (!(k > 0 ? s.r : s.l)) continue; const q = pt(s, (s.w + .3) * k, 0); if (!WALL.some(b => inside(D.bld[b][8], q[0] * 10, q[2] * 10))) continue;
    if (hash(no * 31 + (i >> 2), k + 5) < .55 && !(M && i % 2)) { const p = pt(s, (s.w - .85) * k, 2.95); bulb(g, ...p) }
    if (i % 5 === 2 && h < .6) { const e = GEN.market[Math.floor(hash(no, i, k + 9) * GEN.market.length)], uv = e.uv, c = [[124, 28, 28], [32, 70, 48], [236, 226, 200], [30, 34, 40], [214, 160, 44]][Math.floor(hash(i, no, k + 3) * 5)], W = 1.0, H = .25, P = (u, h) => { const p = pt(s, (s.w - .1 - W / 2 - u) * k, 3.62 + h); return [p[0], p[1], p[2]] }, t = [-s.dz, 0, s.dx], n = [s.dx, 0, s.dz], o = P(0, -.02); g.box(o, t, n, W + .04, H + .14, .05, c, L.PAINT, false); g.cyl(P(-W / 2, H + .2), P(W / 2, H + .2), .014, DARKS, L.PAINT, 3); for (const f of [1, -1]) { const X = (u, h) => { const p = [o[0] + t[0] * u + n[0] * .028 * f, o[1] + .07 + h, o[2] + t[2] * u + n[2] * .028 * f]; return p }, m = f > 0 ? -1 : 1; const A = X(-W / 2 * m, 0), B = X(W / 2 * m, 0), C = X(W / 2 * m, H), E = X(-W / 2 * m, H), ux = B[0] - A[0], uz = B[2] - A[2], ok = (-uz * n[0] + ux * n[2]) * f > 0, z = [uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]]; ok ? g.quad(A, B, C, E, c, L.SIGN, z) : g.quad(B, A, E, C, c, L.SIGN, z) } } }
  const m = g.mesh(true); if (m) scene.add(m); return g.n
}
/** Маркизы открытой улицы: полосатые полотна почти без разрывов. */
const STR = [[[46, 112, 78], [236, 236, 228]], [[150, 34, 38], [238, 232, 222]], [[214, 196, 158], [226, 212, 180]], [[60, 74, 92], [226, 226, 220]], [[128, 28, 38], [128, 28, 38]], [[206, 150, 52], [240, 228, 196]]];
function awnings() {
  const g = new Geo(30000), side = [[], []]; D.mkE.forEach(k => { const bi = Math.floor(k / 1000); if (![3707, 3706, 3705, 3693, 3694, 3797].includes(bi)) return; side[0].push([bi, k % 1000]) }); for (const bi of WALL) for (let i = 0; i < D.bld[bi][9].length; i++) { const B = D.bld[bi], { F, l } = edgeFrame(B[8], i, B[11]), p = F.p(l / 2, 0); if (F.nx < -.9 && l > 4 && p[0] < -1452) side[1].push([bi, i]) }
  side.forEach((v, sd) => v.forEach(([bi, i]) => { const B = D.bld[bi], { F, l } = edgeFrame(B[8], i, B[11]), n = Math.max(1, Math.round(l / 5.4)); for (let q = 0; q < n; q++) { const a = l * q / n + .04, b = l * (q + 1) / n - .04, h = hash(bi, i, q + 60), st = STR[Math.floor(h * STR.length)], p = F.p((a + b) / 2, 0, .8), y = gy(p[0], p[2]) + 3.52 + hash(bi, q, 61) * .14, dp = 1.9 + hash(bi, q, 62) * .7, yo = y - .75, ns = Math.max(4, Math.round((b - a) / .27)) & ~1;
    for (let k = 0; k < ns; k++) { const s0 = lerp(a, b, k / ns), s1 = lerp(a, b, (k + 1) / ns), c = st[k & 1], uv = [41, 0, 41.2, 0, 41.2, dp, 41, dp], c1 = F.p(s0, yo, dp), c2 = F.p(s1, yo, dp), c3 = F.p(s1, y, .06), c4 = F.p(s0, y, .06); g.quad(c1, c2, c3, c4, c, L.CLOTH, uv); g.quad(c2, c1, c4, c3, c.map(e => e * .9), L.CLOTH, uv); const d1 = F.p(s0, yo - .24, dp), d2 = F.p(s1, yo - .24, dp); g.quad(d1, d2, c2, c1, c, L.CLOTH, [41, 0, 41.2, 0, 41.2, .24, 41, .24]); g.quad(d2, d1, c1, c2, c, L.CLOTH, [41, 0, 41.2, 0, 41.2, .24, 41, .24]) }
    g.cyl(F.p(a, yo + .01, dp), F.p(b, yo + .01, dp), .028, [206, 208, 208], L.PAINT, 5); for (const s of [a + .12, b - .12]) { g.cyl(F.p(s, y - .5, .05), F.p(s, yo, dp - .02), .018, [200, 202, 202], L.PAINT, 4) } for (let s = a + .9; s < b - .3; s += 1.7) { const e = F.p(s, yo - .28, 1.15); bulb(g, ...e) } } }));
  // лампы над серединой улицы на тросах от дома к дому
  for (let z = -990; z < -826; z += 11) { const x = lerp(-1466.4, -1459.2, (z + 1001) / 175), y = gy(x, z) + 6.1; let p = null; for (let k = 0; k <= 8; k++) { const u = k / 8 * 2 - 1, q = [x + u * 6.2, y + u * u * .55, z]; if (p) g.cyl(p, q, .011, DARKS, L.PAINT, 3); p = q } hang(g, x, y, z, y - .28, 1.15) }
  if (!Q.mobile) for (let z = -996; z < -826; z += 3.67) { const x = lerp(-1466.4, -1459.2, (z + 1001) / 175), y = gy(x, z) + 6.6; let p = null; for (let k = 0; k <= 6; k++) { const u = k / 6 * 2 - 1, q = [x + u * 6.2, y + u * u * .5, z]; if (p) g.cyl(p, q, .006, DARKS, L.PAINT, 3); p = q } }
  const m = g.mesh(true); scene.add(m); return g.n
}
export function buildMarket() {
  let n = 0; LANES.forEach((p, i) => { const S = sections(p, i === 0); if (!S.length) { console.log('ряд без стен', i); return } if (i === 0) for (let k = 0; k < S.length - 1; k += 24) n += roof(S.slice(k, k + 25), k); else n += roof(S, 100 + i) }); n += awnings(); console.log('рынок, вершин', n);
  const c = D.covered; D.covered = (x, z) => c(x, z) || (x > -1456 && x < -1385 && z > -1000 && z < -797 && laneD(x, z) < 3.2)
}
