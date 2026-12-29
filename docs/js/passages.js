// Крытые улицы, сводчатые проходы под домами и арки Старого города. Размер каждого свода снимается с настоящих стен по обе стороны, поэтому он всегда опирается на них.
import { each } from './net.js';
import { D, gy, lerp, clamp } from './core.js';
import { Geo, L } from './geo.js';
import { wall, ray, hash, frame, pick, vaultOn, IRON } from './city.js';
import { addMesh } from './props.js';
const STONE = [236, 230, 218], TRIM = [246, 243, 236];
/** Дома-мостики с карты заменены сводами ниже. */
export function tunePassages() {
  for (const i of [928, 929, 930]) if (D.bld[i][0] === 5) D.bld[i].skip = true; if (D.bld[4287][0] === 7) D.bld[4287].skip = true; // Дамасские ворота собраны отдельно в oldgates.js
  const P = D.city.edges.filter(e => e[4] && e[5] === 2);
  D.bld.forEach(b => { if (!b[6] || !(b[3] > 0)) return; const r = b[8]; let x = 0, z = 0; for (let i = 0; i < r.length; i += 2) { x += r[i] / 5 / r.length; z += r[i + 1] / 5 / r.length } if (P.some(e => { const p = e[6]; for (let i = 0; i < p.length - 2; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], t = clamp(((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.hypot(x - p[i] - dx * t, z - p[i + 1] - dz * t) < 9) return true } return false })) b.skip = true });
  const K = (x, z) => Math.floor(x / 2) + ',' + Math.floor(z / 2), S = new Set(); for (const e of P) for (const q of walk(e[6], 1)) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) S.add(K(q[0] + i * 2, q[1] + j * 2)); D.inPass = (x, z) => S.has(K(x, z))
}
/** Точки через равный шаг: [x, z, путь]. */
function walk(p, d) { const o = []; let s = 0; for (let i = 0; i < p.length - 2; i += 2) { const l = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]), n = Math.max(1, Math.round(l / d)); if (l < .05) continue; for (let k = 0; k < n; k++) o.push([lerp(p[i], p[i + 2], k / n), lerp(p[i + 1], p[i + 3], k / n), s + l * k / n]); s += l } o.push([p[p.length - 2], p[p.length - 1], s]); return o }
/** Сечения вдоль пути: середина, направление поперёк и расстояния до стен. */
function sections(T, def, max, embed = .14) {
  const S = T.map((q, i) => { const a = T[Math.max(0, i - 1)], b = T[Math.min(T.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-t[1], t[0]]; return { x: q[0], z: q[1], s: q[2], t, n, R: ray(q[0], q[1], n[0], n[1], max), L: ray(q[0], q[1], -n[0], -n[1], max) } });
  for (const k of ['L', 'R']) { const v = S.map(q => q[k]); S.forEach((q, i) => { const w = v.slice(Math.max(0, i - 2), i + 3).filter(x => x !== null); q[k + 'o'] = v[i] === null; let d = v[i] ?? (w.length ? Math.max(...w) : def); q[k + 'd'] = clamp(d, Math.min(def, 1), max) + embed }) }
  return S
}
/** Каменный свод по сечениям. o: sp высота пяты, top высота верха над мостовой, flat ровный верх, win окна над аркой, ribs рёбра. */
export function vaultRun(g, S, o) {
  const N = o.N || 10, c = o.col || STONE, lay = o.lay ?? L.OLD, P = (q, u, h) => [q.x + q.n[0] * u, h, q.z + q.n[1] * u]; if (S.length < 2) return;
  for (const q of S) { q.y = gy(q.x, q.z); q.w = (q.Ld + q.Rd) / 2; q.m = (q.Rd - q.Ld) / 2; q.rise = o.rise ?? clamp(q.w * .82, .7, 2.1) }
  const top = o.flat ? Math.max(...S.map(q => q.y + o.sp + q.rise)) + (o.top - o.sp - 1.7) : 0, Y = q => o.flat ? top : q.y + Math.max(o.top, o.sp + q.rise + .28), A = (q, k) => { const a = k / N * Math.PI; return [q.m - Math.cos(a) * q.w, q.y + o.sp + Math.sin(a) * q.rise] };
  for (let i = 0; i < S.length - 1; i++) {
    const a = S[i], b = S[i + 1]; let arc = 0; for (let k = 0; k < N; k++) { const [u0, h0] = A(a, k), [u1, h1] = A(a, k + 1), [v0, j0] = A(b, k), [v1, j1] = A(b, k + 1), d = Math.hypot(u1 - u0, h1 - h0); g.quad(P(b, v0, j0), P(b, v1, j1), P(a, u1, h1), P(a, u0, h0), c, o.in ?? L.DRESS, [arc, b.s, arc + d, b.s, arc + d, a.s, arc, a.s]); arc += d }
    const Ya = Y(a), Yb = Y(b), ea = .02;
    // бока снаружи: видны там, где соседний дом ниже или улицу пересекает переулок
    for (const s of [-1, 1]) { const u = q => (s > 0 ? q.Rd : -q.Ld) + s * ea, e = [P(a, u(a), a.y + o.sp - .02), P(b, u(b), b.y + o.sp - .02), P(b, u(b), Yb), P(a, u(a), Ya)], uv = [a.s, e[0][1], b.s, e[1][1], b.s, Yb, a.s, Ya]; s < 0 ? g.quad(e[1], e[0], e[3], e[2], c, lay, [uv[2], uv[3], uv[0], uv[1], uv[6], uv[7], uv[4], uv[5]]) : g.quad(...e, c, lay, uv) }
    g.quad(P(a, a.Rd + .03, Ya), P(b, b.Rd + .03, Yb), P(b, -b.Ld - .03, Yb), P(a, -a.Ld - .03, Ya), [236, 233, 226], L.ROOF)
  }
  const face = (q, dir) => { const T = Y(q); for (let k = 0; k < N; k++) { const [u0, h0] = A(q, k), [u1, h1] = A(q, k + 1), e = [P(q, u0, h0), P(q, u1, h1), P(q, u1, T), P(q, u0, T)], uv = [u0, h0, u1, h1, u1, T, u0, T]; dir > 0 ? g.quad(e[1], e[0], e[3], e[2], c, lay, [uv[2], uv[3], uv[0], uv[1], uv[6], uv[7], uv[4], uv[5]]) : g.quad(...e, c, lay, uv) }
    // тёсаная арка по краю проёма
    const f = (u, h) => { const p = P(q, u, h); return [p[0] + q.t[0] * dir * .04, p[1], p[2] + q.t[1] * dir * .04] }, G = k => { const [u, h] = A(q, k), a = k / N * Math.PI, cu = -Math.cos(a), su = Math.sin(a); return [[u, h], [q.m + cu * (q.w + .34), q.y + o.sp + su * (q.rise + .34)]] }; for (let k = 0; k < N; k++) { const [i0, o0] = G(k), [i1, o1] = G(k + 1), e = [f(...i0), f(...i1), f(...o1), f(...o0)]; dir > 0 ? g.quad(e[1], e[0], e[3], e[2], TRIM, L.SAWN) : g.quad(...e, TRIM, L.SAWN); const r = [f(...i0), f(...i1), P(q, ...i1), P(q, ...i0)]; dir > 0 ? g.quad(...r, TRIM, L.SAWN) : g.quad(r[1], r[0], r[3], r[2], TRIM, L.SAWN) }
    // карниз и окно над аркой
    const p = P(q, q.m, T - .1), F = frame(p[0], p[2], ...(dir > 0 ? [q.n[0] * -1, q.n[1] * -1] : [q.n[0], q.n[1]]), q.t[0] * dir, q.t[1] * dir); g.box(p, F.t, F.n, q.w * 2 + .1, .16, .34, TRIM, L.SAWN, false);
    const wy = q.y + o.sp + q.rise + .75; if (o.win && T - wy > 1.6) { const n = q.w > 1.7 ? 2 : 1; for (let k = 0; k < n; k++) { const s = n === 1 ? 0 : (k - .5) * q.w * .95, w = .42; g.quad(F.p(s - w, wy, .03), F.p(s + w, wy, .03), F.p(s + w, wy + 1.15, .03), F.p(s - w, wy + 1.15, .03), [90, 90, 90], L.WIN, [0, 0, 1, 0, 1, 1, 0, 1]); g.quad(F.p(s - w, wy, .07), F.p(s + w, wy, .07), F.p(s + w, wy + 1.15, .07), F.p(s - w, wy + 1.15, .07), IRON, L.BARS, [0, 0, w * 2, 0, w * 2, 1.15, 0, 1.15]); for (const [x, y, ww, h] of [[-w - .08, 0, .16, 1.15], [w + .08, 0, .16, 1.15], [0, 1.15, w * 2 + .32, .2], [0, -.12, w * 2 + .4, .12]]) g.box(F.p(s + x, wy + y, .04), F.t, F.n, ww, h, .12, TRIM, L.SAWN, false) } } };
  if (o.a !== 0) face(S[0], -1); if (o.b !== 0) face(S[S.length - 1], 1)
}
/** Рёбра, фонари и световые окна крытых базаров. */
function dress(g, S, o) {
  for (let i = 1; i < S.length - 1; i++) {
    const q = S[i], a = S[i - 1], m = [q.x + q.n[0] * q.m, q.z + q.n[1] * q.m], P = (u, h, d = 0) => [m[0] + q.n[0] * u + q.t[0] * d, h, m[1] + q.n[1] * u + q.t[1] * d], hit = d => Math.floor(q.s / d) !== Math.floor(a.s / d);
    if (hit(4.8)) { const N = 10, f = (k, e) => { const t = k / N * Math.PI; return [-Math.cos(t) * (q.w - e), q.y + o.sp + Math.sin(t) * (q.rise - e)] }; for (let k = 0; k < N; k++) { const A = f(k, 0), B = f(k + 1, 0), C = f(k, .17), E = f(k + 1, .17); g.quad(P(...C, .2), P(...E, .2), P(...E, -.2), P(...C, -.2), TRIM, L.SAWN); g.quad(P(...B, -.2), P(...A, -.2), P(...C, -.2), P(...E, -.2), TRIM, L.SAWN); g.quad(P(...A, .2), P(...B, .2), P(...E, .2), P(...C, .2), TRIM, L.SAWN) } }
    if (o.sky && hit(7)) { const h = q.y + o.sp + q.rise - .06, k = P(0, h); (D.shafts ||= []).push([k[0], q.y + .05, h - .06, k[2]]); g.box(P(0, h - .02), [q.t[0], 0, q.t[1]], [q.n[0], 0, q.n[1]], 1, .12, 1, TRIM, L.SAWN, false); g.quad([k[0] - .38, h - .03, k[2] - .38], [k[0] + .38, h - .03, k[2] - .38], [k[0] + .38, h - .03, k[2] + .38], [k[0] - .38, h - .03, k[2] + .38], [235, 240, 255], L.EMIS) }
    if (hit(o.sky ? 4 : 5)) { const u = (i % 2 ? 1 : -1) * q.w * .35, ce = q.y + o.sp + q.rise * Math.sqrt(Math.max(0, 1 - (u / q.w) ** 2)), hh = q.y + Math.min(3.8, o.sp + q.rise - .55), k = P(u, hh); g.cyl(k, P(u, ce), .012, [46, 44, 42], L.PAINT, 3); g.lathe(k[0], hh - .16, k[2], [[.02, 0], [.085, .06], [.08, .13], [.02, .17]], 8, [255, 206, 130], L.EMIS); g.lathe(k[0], hh - .02, k[2], [[.2, 0], [.05, .12]], 10, [60, 70, 66], L.PAINT) }
  }
}
export function* buildPassages() {
  let g = new Geo(40000), n = 0; const flush = () => { addMesh(g); g = new Geo(30000) }, taken = [];
  // крытые базары
  yield* each(D.city.vault, ([nm, hw, p]) => { const T = walk(p, 1.5), runs = []; let r = null; for (const q of T) { if (vaultOn(nm, q[0], q[1], q[2])) { if (!r) runs.push(r = []); r.push(q) } else r = null } for (const R of runs) { if (R.length < 3) continue; const S = sections(R, hw + .75, hw + 1.6); const o = { sp: 3.5, rise: 1.6, top: 5.35, in: L.DRESS }; vaultRun(g, S, o); dress(g, S, { ...o, sky: 1 }); n++; if (g.n > 25000) flush() } for (const q of T) if (vaultOn(nm, q[0], q[1], q[2])) taken.push(q) });
  // проходы под домами, отмеченные на карте: соседние участки соединяются в один
  const E = D.city.edges.filter(e => e[4] && e[5] === 2).map(e => ({ a: e[0], b: e[1], p: [...e[6]], hw: e[3] })); for (let k = 0; k < E.length; k++) for (let j = E.length - 1; j > k; j--) { const u = E[k], v = E[j], rv = p => { const o = []; for (let i = p.length - 2; i >= 0; i -= 2) o.push(p[i], p[i + 1]); return o }; if (u.b === v.a) { u.p.push(...v.p.slice(2)); u.b = v.b } else if (u.b === v.b) { u.p.push(...rv(v.p).slice(2)); u.b = v.a } else if (u.a === v.b) { u.p = v.p.concat(u.p.slice(2)); u.a = v.a } else if (u.a === v.a) { u.p = rv(v.p).concat(u.p.slice(2)); u.a = v.b } else continue; E.splice(j, 1); j = E.length }
  D.passages = []; yield* each(E, (e, i) => { const T = walk(e.p, 1.1), S = sections(T, e.hw + .5, 4.2), o = { sp: 2.55, top: 6.6 + hash(i, 5) * 1.6, flat: T[T.length - 1][2] < 40, win: 1, in: [L.OLD, L.DRESS][i % 2], lay: L.OLD }; if (S.length < 3) return; vaultRun(g, S, o); dress(g, S, o); for (const s of ['L', 'R']) for (let k = 0; k < S.length - 1; k++) if (S[k][s + 'o'] && S[k + 1][s + 'o']) sideWall(g, S[k], S[k + 1], s, o.sp); taken.push(...T); D.passages.push(T); n++ }); flush();
  // арки и дома-мостики над узкими переулками: только там, где по обе стороны стоят дома
  const near = (x, z, d) => taken.some(q => Math.abs(q[0] - x) < d && Math.abs(q[1] - z) < d && Math.hypot(q[0] - x, q[1] - z) < d), H = (x, z) => { const u = Math.floor(x - D.city.x0), v = Math.floor(z - D.city.z0); return D.height[v * D.city.w + u] || 0 }; let na = 0, nb = 0; D.arches ||= [];
  yield* each(D.city.edges, (e, i) => { if (!e[4] || e[5] || e[3] > 2.4) return; const T = walk(e[6], .8); let next = 6 + hash(i, 3) * 26;
    for (let k = 5; k < T.length - 6; k++) { const q = T[k]; if (q[2] < next || q[1] < -596 || q[0] > 530 && q[1] > -40 && q[1] < 200 || Math.hypot(q[0] - 190, q[1] + 162) < 22 || near(q[0], q[1], 14)) continue; const br = hash(i, k, 7) < .3, m = br ? 4 : 1, S = sections(T.slice(k, k + m + 1), 1.8, 3.4, .16); if (S.length < m + 1 || S.some(s => s.Lo || s.Ro || s.Ld + s.Rd > 5.6 || s.Ld + s.Rd < 1.9)) continue;
      const w = S.map(s => s.Ld + s.Rd); if (Math.max(...w) - Math.min(...w) > .7) continue; const hs = S.flatMap(s => [H(s.x + s.n[0] * (s.Rd + 1), s.z + s.n[1] * (s.Rd + 1)), H(s.x - s.n[0] * (s.Ld + 1), s.z - s.n[1] * (s.Ld + 1))]), mh = Math.min(...hs); if (mh < (br ? 6.4 : 4.8)) continue;
      const o = br ? { sp: 2.7, top: Math.min(mh - .3, 7.4), flat: 1, win: 1, in: L.OLD, lay: pick([L.OLD, L.DRESS], hash(i, k)) } : { sp: 2.9, top: Math.min(mh - .2, 4.6 + hash(i, k, 2) * .8), flat: 1, in: L.OLD, lay: L.OLD }; vaultRun(g, S, o); br ? nb++ : na++; for (const s of S) D.arches.push([s.x, s.z]); taken.push(q); next = q[2] + 30 + hash(i, k, 4) * 40; if (g.n > 25000) flush() } }); flush(); console.log('своды', n, 'арки', na, 'мостики', nb)
}
/** Стена прохода там, где на карте сбоку пусто. */
function sideWall(g, a, b, s, h) {
  const k = s === 'R' ? 1 : -1, at = (q, o) => { const d = (k > 0 ? q.Rd : -q.Ld) + k * o; return [q.x + q.n[0] * d, q.z + q.n[1] * d] }, I = -.14, O = .3, A = at(a, I), B = at(b, I), A2 = at(a, O), B2 = at(b, O), y0 = Math.min(a.y, b.y) - .5, ya = a.y + h + .1, yb = b.y + h + .1, p = (q, y) => [q[0], y, q[1]];
  // грань обходится так, чтобы смотреть наружу: с левой стороны порядок точек обратный
  const f = (q, uv, l = L.OLD) => k > 0 ? g.quad(q[1], q[0], q[3], q[2], STONE, l, uv && [uv[2], uv[3], uv[0], uv[1], uv[6], uv[7], uv[4], uv[5]]) : g.quad(...q, STONE, l, uv), uv = [a.s, y0, b.s, y0, b.s, yb, a.s, ya];
  f([p(A, y0), p(B, y0), p(B, yb), p(A, ya)], uv); f([p(B2, y0), p(A2, y0), p(A2, ya), p(B2, yb)], [b.s, y0, a.s, y0, a.s, ya, b.s, yb]); f([p(A, ya), p(B, yb), p(B2, yb), p(A2, ya)], null, L.SAWN); f([p(A2, y0), p(A, y0), p(A, ya), p(A2, ya)]); f([p(B, y0), p(B2, y0), p(B2, yb), p(B, yb)]); wall(...A, ...B)
}
