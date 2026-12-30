// Движение машин: у каждой своя сглаженная траектория по полосе, поэтому машина всегда едет носом вперёд и поворачивает по дуге.
// Держит дистанцию, уступает на перекрёстках, пропускает людей и трамвай, соблюдает одностороннее движение.
import { drain } from './net.js';
import { D, clamp } from './core.js';
import { crowd, railDist } from './ways.js';
import { boxHit } from './city.js';
import { tramZone } from './tram.js';
import { along } from './people.js';
import { SH } from './shabbat.js';
import { V } from './veh.js';

// длина, половина ширины, половина колёсной базы, крейсерская скорость
export const SIZE = { suv: [4.5, .93, 1.33, 8.6], duster: [4.35, .92, 1.33, 8.3], sedan: [4.7, .93, 1.38, 8.8], prius: [4.5, .89, 1.37, 9], van: [5.9, 1.0, 1.8, 7.8], bus: [12.3, 1.28, 2.94, 7], bus2: [11.6, 1.28, 2.95, 6.6], vespa: [1.9, .42, .62, 8.5] };
const RANK = { secondary: 3, tertiary: 2, residential: 1, living_street: 0 }, MAIN = /tertiary|secondary/, ROAD = /tertiary|secondary|residential|living_street/;
export const cars = []; let E, adj, main, near = [], nt = 0; const O = {}, now = { t: 0 }; let tick = 0;
const way = i => D.oneway?.[i] || 0;

export function initDrive() {
  E = D.city.edges; adj = new Map(); main = [];
  E.forEach((e, i) => { if (e[4] || !ROAD.test(e[2]) || e.len < 1 || afoot(e)) return; if (MAIN.test(e[2])) main.push(i); for (const k of [0, 1]) { if (!adj.has(e[k])) adj.set(e[k], []); adj.get(e[k]).push(i) } });
}

/** Пешеходные улицы, которые в данных карты записаны проезжими: машин и асфальта там нет. */
const WALK = /^יוסף ריבלין$/, afoot = e => WALK.test(D.city.names[e[7]]?.[0] || '');
/** Мощение площадей на карте земли местами накрывает проезжую часть: возвращает асфальт на ширину улицы. Вызывать до поребриков и расстановки предметов. */
export function* openRoads() {
  const c = D.city, G = D.ground, im = G.d.data, w = G.w, h = G.h; let n = 0; if (w !== c.w || h !== c.h) return;
  for (const e of c.edges) {
    if (e[4] || !ROAD.test(e[2]) || afoot(e)) continue; yield; const p = e[6], hw = e[3], R = hw + 5.4;
    for (let q = 0; q < p.length - 2; q += 2) {
      const ax = p[q], az = p[q + 1], dx = p[q + 2] - ax, dz = p[q + 3] - az, l = dx * dx + dz * dz || 1;
      for (let j = Math.max(0, Math.floor(Math.min(az, az + dz) - R - c.z0)); j <= Math.min(h - 1, Math.max(az, az + dz) + R - c.z0); j++) for (let i = Math.max(0, Math.floor(Math.min(ax, ax + dx) - R - c.x0)); i <= Math.min(w - 1, Math.max(ax, ax + dx) + R - c.x0); i++) {
        const x = i + .5 + c.x0 - ax, z = j + .5 + c.z0 - az, t = clamp((x * dx + z * dz) / l, 0, 1), d = hw - Math.hypot(x - dx * t, z - dz * t), k = (j * w + i) * 4, v = clamp(128 + d * 24, 0, 255), u = 255 - v; // d: глубина внутрь улицы, м
        if (d > 0 && (im[k] < 128 || im[k + 1] >= 128)) n++; if (im[k] < v) im[k] = v; if (im[k + 1] > u) im[k + 1] = u; if (d > -1.5) im[k + 2] = Math.min(im[k + 2], clamp(u - 36, 0, 255))
      }
    }
  }
  D.gndTex.needsUpdate = true; console.log('асфальт вернулся на', n, 'м²')
}

// Раздельные проезжие части лежат рядом (около 5 м): там только один ряд, иначе он заходит на встречную
const twins = new Map(); function twin(i) {
  if (twins.has(i)) return twins.get(i); const e = E[i], a = {}, b = {}; let r = false; along(e, e.len / 2, a);
  for (const j of main) { if (j === i || r) continue; const q = E[j], p = q[6]; if (Math.hypot(p[0] - a.x, p[1] - a.z) > q.len + 12) continue; for (let s = 0; s <= q.len; s += 3) { along(q, s, b); if (Math.hypot(b.x - a.x, b.z - a.z) < 9.5 && Math.abs(a.dx * b.dx + a.dz * b.dz) > .8 && Math.abs((b.x - a.x) * a.dz - (b.z - a.z) * a.dx) > 2) { r = true; break } } } twins.set(i, r); return r
}
// ---------- полоса ребра i в сторону dir; side выбирает ряд на улице с односторонним движением
const lanesC = new Map();
/** Дом стоит ближе, чем проходит полоса: сдвигает её вбок ровно настолько, чтобы машина прошла мимо стены. */
function nudge(p) {
  const n = p.length, q = new Float32Array(n), N = []; let any = false; if (n < 3) return p;
  for (let k = 0; k < n; k++) { const a = p[Math.max(0, k - 1)], b = p[Math.min(n - 1, k + 1)], h = Math.atan2(b[0] - a[0], b[1] - a[1]), nx = -Math.cos(h), nz = Math.sin(h); N.push([nx, nz]); if (!boxHit(p[k][0], p[k][1], h, 1.4, 1.2)) continue; for (let d = .25; d <= 2.5; d += .25) { const s = [-d, d].find(v => !boxHit(p[k][0] + nx * v, p[k][1] + nz * v, h, 1.4, 1.2)); if (s) { q[k] = s; any = true; break } } }
  if (!any) return p; let o = q.map((v, k) => { for (let j = Math.max(0, k - 3); j <= Math.min(n - 1, k + 3); j++) if (Math.abs(q[j]) > Math.abs(v)) v = q[j]; return v }); for (let t = 0; t < 6; t++) o = o.map((v, k) => (o[Math.max(0, k - 1)] + v * 2 + o[Math.min(n - 1, k + 1)]) / 4);
  return p.map((v, k) => [v[0] + N[k][0] * o[k], v[1] + N[k][1] * o[k]])
}
function laneOf(i, dir, side) {
  const key = i * 4 + (dir > 0 ? 2 : 0) + (side > 0 ? 1 : 0); let L = lanesC.get(key); if (L) return L; const e = E[i], hw = e[3], ow = way(i);
  const off = ow ? (twin(i) ? .5 : hw > 3.6 ? side * hw * .42 : 0) : hw > 3.6 ? hw * .46 : 1.0, tr = n => adj.get(n).length > 2 ? Math.min(6.5, e.len * .36) : Math.min(1.5, e.len * .2), a = tr(dir > 0 ? e[0] : e[1]), b = tr(dir > 0 ? e[1] : e[0]), l = Math.max(.5, e.len - a - b), n = Math.max(1, Math.round(l / 1.5)); let p = [];
  for (let k = 0; k <= n; k++) { const s = a + l * k / n; along(e, dir > 0 ? s : e.len - s, O); const dx = O.dx * dir, dz = O.dz * dir; p.push([O.x - dz * off, O.z + dx * off]) }
  for (let q = 0; q < 6; q++) p = p.map((v, k) => k && k < p.length - 1 ? [(p[k - 1][0] + v[0] * 2 + p[k + 1][0]) / 4, (p[k - 1][1] + v[1] * 2 + p[k + 1][1]) / 4] : v);
  p = nudge(p); L = { i, dir, p, to: dir > 0 ? e[1] : e[0], rank: RANK[e[2]] || 0 }; lanesC.set(key, L); return L
}
/** Накладываются ли два кузова: центр, нос, полудлина, полуширина. */
export function overlap(ax, az, ah, al, aw, bx, bz, bh, bl, bw) {
  const dx = bx - ax, dz = bz - az, s = Math.sin(ah), c = Math.cos(ah), u = Math.sin(bh), v = Math.cos(bh), C = Math.abs(s * u + c * v), S = Math.abs(s * v - c * u);
  return Math.abs(dx * s + dz * c) < al + bl * C + bw * S && Math.abs(dx * c - dz * s) < aw + bl * S + bw * C && Math.abs(dx * u + dz * v) < bl + al * C + aw * S && Math.abs(dx * v - dz * u) < bw + al * S + aw * C
}
/** Стоящие машины (Set), которые задел бы проезжающий транспорт: на полосах и на поворотах перекрёстков. На больших улицах примеряется автобус. */
export function* inTheWay(list) {
  if (!E) initDrive(); const GR = new Map(), r = new Set(), K = 10, kk = (i, j) => (i + 4096) * 8192 + j; for (const p of list) { const z = SIZE[p.k]; if (!z) continue; const k = kk(Math.floor(p.x / K), Math.floor(p.z / K) + 4096); if (!GR.has(k)) GR.set(k, []); GR.get(k).push([p, z[0] / 2, z[1]]) }
  const near = (x, z, R) => { const o = []; for (let i = Math.floor((x - R) / K); i <= Math.floor((x + R) / K); i++) for (let j = Math.floor((z - R) / K); j <= Math.floor((z + R) / K); j++) { const l = GR.get(kk(i, j + 4096)); if (l) o.push(...l) } return o };
  const hit = (x, z, h, l, w) => { for (const q of near(x, z, l + 3)) if (!r.has(q[0]) && overlap(x, z, h, l, w, q[0].x, q[0].z, q[0].h, q[1], q[2])) r.add(q[0]) };
  const sweep = (g, s0, s1) => { const [L, w, a] = SIZE[g.k]; for (g.s = Math.max(s0, a); g.s < s1; g.s += 1.6) { place(g); hit(g.x, g.z, g.h, L / 2, w); if (g.th !== undefined) hit(g.hx - Math.sin(g.th) * 3.1, g.hz - Math.cos(g.th) * 3.1, g.th, 3.1, w) } };
  for (const L of yield* laneSet()) { yield; const m = L.p[L.p.length >> 1]; if (!near(m[0], m[1], E[L.i].len / 2 + 14).length) continue; const big = MAIN.test(E[L.i][2]), end = L.p[L.p.length - 1], J = near(end[0], end[1], 22).length;
    for (const k of big ? ['van', 'bus2'] : ['van']) { const a = SIZE[k][2], c = { k, P: [], i: 0, s: 0 }; addLane(c, L); const e = c.P[c.P.length - 1][2]; if (k !== 'van' || !big) sweep(c, 0, e - a); if (!J) continue;
      for (const i of adj.get(L.to)) { if (i === L.i || k !== 'van' && !MAIN.test(E[i][2])) continue; const d = E[i][0] === L.to ? 1 : -1, o = way(i); if (o && o !== d) continue; const N = laneOf(i, d, L.side), h = dirAt(L.p, L.p.length - 1), q = dirAt(N.p, 0); if (q[0] * h[0] + q[1] * h[1] < -.35) continue; const g = { k, P: c.P.slice(), i: Math.max(0, c.P.length - 12), s: 0 }; addLane(g, N); sweep(g, e - a, Math.min(e + 26, g.P[g.P.length - 1][2] - a)) } } }
  return r
}
/** Все полосы, по которым ездят машины: для проверки, что они не идут сквозь дома. */
export const laneAll = () => drain(laneSet());
function* laneSet() { if (!E) initDrive(); const r = []; for (const i of new Set([...adj.values()].flat())) { yield; const o = way(i); for (const d of o ? [o] : [1, -1]) for (const s of o ? [1, -1] : [1]) r.push({ ...laneOf(i, d, s), side: s }) } return r }
const push = (c, x, z, rank) => { const P = c.P, q = P[P.length - 1]; if (q) { const d = Math.hypot(x - q[0], z - q[1]); if (d < .35) return; P.push([x, z, q[2] + d, 99, rank, railDist(x, z) < 2.3 ? 1 : 0]) } else P.push([x, z, 0, 99, rank, 0]) };
const dirAt = (P, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l] };
function addLane(c, L) {
  const P = c.P, p = L.p, n0 = P.length;
  if (n0 > 1) { // дуга через перекрёсток
    const a = P[n0 - 1], A = dirAt(P, n0 - 1), b = p[0], B = dirAt(p, 0), d = Math.hypot(b[0] - a[0], b[1] - a[1]), h = d * .42, n = Math.max(2, Math.ceil(d / 1.1));
    if (d > .5) for (let k = 1; k < n; k++) { const t = k / n, u = 1 - t, w0 = u * u * u, w1 = 3 * u * u * t, w2 = 3 * u * t * t, w3 = t * t * t; push(c, a[0] * w0 + (a[0] + A[0] * h) * w1 + (b[0] - B[0] * h) * w2 + b[0] * w3, a[1] * w0 + (a[1] + A[1] * h) * w1 + (b[1] - B[1] * h) * w2 + b[1] * w3, L.rank) }
  }
  for (const v of p) push(c, v[0], v[1], L.rank); c.L = L; if (D.halt?.has(L.i * 2 + (L.dir > 0 ? 1 : 0))) (c.hl ||= []).push(P[P.length - 1][2]); // знак «Стоп» в конце улицы
  for (let i = Math.max(2, n0 - 3); i < P.length - 2; i++) { const a = P[i - 2], b = P[i], d = P[i + 2], x1 = b[0] - a[0], z1 = b[1] - a[1], x2 = d[0] - b[0], z2 = d[1] - b[1], l1 = Math.hypot(x1, z1), l2 = Math.hypot(x2, z2), g = Math.abs(Math.atan2(x1 * z2 - z1 * x2, x1 * x2 + z1 * z2)), k = g / ((l1 + l2) / 2 || 1); b[3] = clamp(Math.sqrt(1.9 / Math.max(k, 1e-3)), 2, 99) }
}
/** Проходит ли весь кузов мимо стен от s0 до конца траектории. */
function passes(c, s0) {
  const g = { k: c.k, P: c.P, i: 0, s: 0 }, [L, w, a] = SIZE[c.k], e = c.P[c.P.length - 1][2] - a; for (g.s = Math.max(s0, c.P[0][2] + a); g.s < e; g.s += .8) { place(g); if (boxHit(g.x, g.z, g.h, L / 2, w)) return false; if (g.th !== undefined && boxHit(g.hx - Math.sin(g.th) * 3.1, g.hz - Math.cos(g.th) * 3.1, g.th, 3.1, w)) return false } return true
}
function extend(c) {
  while (!c.end && c.P[c.P.length - 1][2] - c.s < 65) {
    const L = c.L, h = dirAt(L.p, L.p.length - 1); const cs = [], P = c.P, n0 = P.length, s0 = P[n0 - 1][2] - SIZE[c.k][2];
    for (const i of adj.get(L.to)) { if (i === L.i) continue; const e = E[i], dir = e[0] === L.to ? 1 : -1, ow = way(i); if (ow && ow !== dir) continue; if (c.k.startsWith('bus') && !MAIN.test(e[2])) continue; const N = laneOf(i, dir, c.side), q = dirAt(N.p, 0), dt = q[0] * h[0] + q[1] * h[1]; if (dt < -.35) continue; const v = dt + Math.random() * .8 - (MAIN.test(e[2]) ? 0 : 1.1) - (D.ban?.has(L.i + ',' + i) ? 9 : 0); /* поворот запрещён знаком */ cs.push([v, N]) }
    c.end = !cs.sort((a, b) => b[0] - a[0]).some(q => { addLane(c, q[1]); if (passes(c, s0)) return true; P.length = n0; c.L = L; c.hl = c.hl?.filter(h => h <= P[n0 - 1][2]); return false })
  }
  if (c.i > 120) { c.P.splice(0, c.i - 60); c.i = 60 }
}
/** Точка траектории на расстоянии s. */
function pos(c, s, o) { const P = c.P; let i = c.i; while (i > 0 && P[i][2] > s) i--; while (i < P.length - 2 && P[i + 1][2] <= s) i++; const a = P[i], b = P[i + 1], t = (s - a[2]) / (b[2] - a[2] || 1); o.x = a[0] + (b[0] - a[0]) * t; o.z = a[1] + (b[1] - a[1]) * t; return o }

// ---------- корпуса машин кругами: по ним их видят люди, трамвай и другие машины
const G = new Map(), GC = 8, key = (x, z) => (Math.floor(x / GC) + 4096) * 8192 + Math.floor(z / GC) + 4096;
function index() { for (const l of G.values()) l.length = 0; for (const c of cars) if (c.on) { const [L, w, , ] = SIZE[c.k], n = Math.max(1, Math.round(L / (w * 1.7))), s = Math.sin(c.h), q = Math.cos(c.h); for (let i = 0; i < n; i++) { const f = n > 1 ? (i / (n - 1) - .5) * (L - 2 * w) : 0, x = c.x + s * f, z = c.z + q * f, k = key(x, z); if (!G.has(k)) G.set(k, []); G.get(k).push([x, z, w, c]) } if (c.k === 'bus2' && c.th !== undefined) for (let i = 0; i < 4; i++) { const f = .8 + i * 1.55, x = c.hx - Math.sin(c.th) * f, z = c.hz - Math.cos(c.th) * f, k = key(x, z); if (!G.has(k)) G.set(k, []); G.get(k).push([x, z, w, c]) } } }
export function carsNear(x, z, r, f) { const a = Math.floor((x - r - 1.3) / GC), b = Math.floor((x + r + 1.3) / GC), d = Math.floor((z - r - 1.3) / GC), e = Math.floor((z + r + 1.3) / GC); for (let i = a; i <= b; i++) for (let j = d; j <= e; j++) { const l = G.get((i + 4096) * 8192 + j + 4096); if (l) for (const q of l) { const m = Math.hypot(q[0] - x, q[1] - z) - q[2]; if (m < r && f(q, m)) return true } } return false }

function spawn(c, pl, seen) {
  const i = near[Math.random() * near.length | 0], ow = way(i), dir = ow || (Math.random() < .5 ? 1 : -1); c.side = c.r < .5 ? 1 : -1; const L = laneOf(i, dir, c.side), k = Math.random() * L.p.length | 0, p = L.p[k], d = Math.hypot(p[0] - pl.x, p[1] - pl.z); if (d < 70 || d > 330 || d < 170 && seen(p[0], p[1], 4)) return false;
  const gap = c.k === 'bus2' ? 30 : c.k === 'bus' ? 20 : 13; if (cars.some(o => o.on && Math.hypot(o.x - p[0], o.z - p[1]) < gap + (o.k === 'bus2' ? 14 : o.k === 'bus' ? 7 : 0))) return false; if (L.p.length < 4) return false;
  c.P = []; c.hl = null; c.ht = 0; c.i = 0; c.end = false; addLane(c, L); c.s = clamp(c.P[Math.min(k, c.P.length - 1)][2], SIZE[c.k][2] + .1, 1e9); if (c.s > c.P[c.P.length - 1][2] - .5) return false; if (!passes(c, c.s)) return false; extend(c); c.lim = c.ax = c.th = undefined; c.v = 5; c.on = true; c.wait = 0; c.acc = 0; place(c); return true
}
const F = {}, B = {}; function place(c) { const a = SIZE[c.k][2]; while (c.i < c.P.length - 2 && c.P[c.i + 1][2] <= c.s) c.i++; pos(c, c.s + a, F); pos(c, c.s - a, B); c.x = (F.x + B.x) / 2; c.z = (F.z + B.z) / 2; c.h = Math.atan2(F.x - B.x, F.z - B.z); c.fx = F.x; c.fz = F.z; c.bx = B.x; c.bz = B.z; if (c.k === 'bus2') trail(c) }
/** Прицеп сочленённого автобуса: ось сочленения в 5,24 м за серединой базы, колёса прицепа тянутся за ней. */
function trail(c) { const q = Math.sin(c.h), w = Math.cos(c.h), R = 3.62; c.hx = c.x - q * 5.24; c.hz = c.z - w * 5.24; if (c.ax === undefined || Math.hypot(c.ax - c.hx, c.az - c.hz) > 8) { pos(c, Math.max(0, c.s - 5.24 - R), B); const l = Math.hypot(c.hx - B.x, c.hz - B.z); if (l > 1) { c.ax = B.x; c.az = B.z } else { c.ax = c.hx - q * R; c.az = c.hz - w * R } } const dx = c.hx - c.ax, dz = c.hz - c.az, l = Math.hypot(dx, dz) || 1; c.th = Math.atan2(dx, dz); c.ax = c.hx - dx / l * R; c.az = c.hz - dz / l * R }

/** Шаг всех машин. trams: составы, pl: игрок (vx, vz скорость), seen(x, z, r): видно ли точку. */
const ZQ = {}, onRail = c => { const s = Math.sin(c.h), q = Math.cos(c.h), h = SIZE[c.k][0] / 2; for (const f of [-h, 0, h]) if (railDist(c.x + s * f, c.z + q * f) < 2.1) return true; return false };
export function stepCars(dt, pl, trams, seen) {
  if (!E) initDrive(); now.t += dt; tick++; nt -= dt; if (nt < 0) { nt = 1.5; near = main.filter(i => { const p = E[i][6]; return Math.hypot(p[0] - pl.x, p[1] - pl.z) < 330 }) }
  for (const c of cars) { if (SH.on && (c.r > .4 || c.k.startsWith('bus'))) { c.on = false; continue } if (c.on && Math.hypot(c.x - pl.x, c.z - pl.z) > 380) c.on = false; if (!c.on && near.length) spawn(c, pl, seen) } index();
  if (dt > 0) cars.forEach((c, ci) => {
    if (!c.on) return; extend(c); const [L, w, a, vm] = SIZE[c.k], P = c.P, ov = L / 2, far = clamp(c.v * c.v / 5 + 9, 14, 32), dp = Math.hypot(c.x - pl.x, c.z - pl.z); let lim = vm * (.92 + c.r * .16), i = c.i; const look = (tick + ci) % (dp < 60 ? 2 : 4) === 0 || c.lim === undefined; const stop = (d, m) => { lim = Math.min(lim, d <= m ? 0 : Math.sqrt(2 * 2.4 * (d - m))) }; let why = null;
    const slack = c.wait > 9 || c.wait > 2.5 && (c.why?.why === c || onRail(c)) ? -.4 : .12, crowdy = dp < 130; let last = -9, g0 = -1, g1 = -1, gb = -1; const on = look && onRail(c); /* переезд впереди: начало и конец рельсов, место затора за ними */
    if (look) for (; i < P.length; i++) {
      const p = P[i], d = p[2] - c.s; if (d < 0) continue; if (d > far + ov) break; lim = Math.min(lim, Math.sqrt(p[3] * p[3] + 2 * 1.7 * Math.max(0, d - a))); if (d < ov - .3 || p[2] - last < .75) continue; last = p[2]; const g = d - ov;
      if (carsNear(p[0], p[1], w + slack, q => { if (q[3] === c) return false; why = q[3]; return true })) { stop(g, 1); if (why.v < 3.5) gb = g; break }
      if (crowdy && crowd.any(p[0], p[1], w + .35, 1.1)) { stop(g, 1.2); why = 'ped'; gb = g; break }
      if (dp < 60 && Math.hypot(p[0] - pl.x - (pl.vx || 0) * .7, p[1] - pl.z - (pl.vz || 0) * .7) < w + .75) { stop(g, 1.6); why = 'you'; break }
      if (p[5] && g > 1 && (g0 < 0 || g - g1 < 5)) { if (g0 < 0) g0 = g; g1 = g; if (why !== 'tram') { const z = tramZone(p[0], p[1], 2, ZQ); if (z && Math.abs(z.l) < 1.7 && (!on || z.d < 4)) { stop(on ? g : g0, on ? 1.4 : 2.2); why = 'tram' } } }
    }
    if (g0 > 0 && gb > 0 && gb < g1 + L + 1.5 && !on) stop(g0, 2.2); // не выезжает на рельсы, пока за ними нет места
    if (c.hl?.length) { const d = c.hl[0] - c.s - ov; if (d < -1) { c.hl.shift(); c.ht = 0 } else if (d < 40) { if (c.v < .3 && d < 1.2) c.ht += dt; if (c.ht > 1.3) { c.hl.shift(); c.ht = 0 } else stop(d, .5) } } // у знака «Стоп» машина встаёт полностью
    if (c.end) stop(P[P.length - 1][2] - c.s - a, .3);
    // чужая траектория пересекает мою: уступает тот, у кого дорога младше или кто дальше от точки встречи
    if (look && c.wait < 7) for (let j = 0; j < cars.length; j++) { const o = cars[j]; if (o === c || !o.on || Math.hypot(o.x - c.x, o.z - c.z) > 38 || Math.cos(o.h - c.h) > .9) continue; const R = w + SIZE[o.k][1] + (Math.cos(o.h - c.h) < -.85 ? .25 : .55 + (c.k.startsWith('bus') || o.k.startsWith('bus') ? 2 : 1));
      for (let t = .5; t < 3.6; t += .5) { const sm = c.s + Math.max(c.v, 3) * t, so = o.s + Math.max(o.v, o.wait > 1 ? 1 : 3) * t; pos(c, sm, F); pos(o, so, B); if (Math.hypot(F.x - B.x, F.z - B.z) < R) { const mr = P[c.i][4], or = o.P[o.i][4]; const yld = mr !== or ? mr < or : Math.abs(c.v - o.v) > 1 ? c.v < o.v : ci > j; const dc = sm - c.s - ov; if (yld && dc > .8) { stop(dc, 3.2); why = o } break } } }
    if (look) { c.lim = lim; c.why = why } else lim = Math.min(lim, c.lim);
    const acc = clamp(lim - c.v, -6.5 * dt, 1.9 * dt * (1 - c.v / (vm * 1.3))); c.v = Math.max(0, c.v + acc); if (lim < .15 && c.v < .3) c.v = 0; c.acc += ((acc / dt) - c.acc) * Math.min(1, dt * 5); c.br = acc / dt < -.6 || c.v < .15 ? 1 : 0; c.wait = c.v < .25 ? c.wait + dt : 0;
    c.s = Math.min(c.s + c.v * dt, P[P.length - 1][2] - a - .01); c.spin += c.v * dt / (V[c.k === 'bus2' ? 'bus2a' : c.k].wheels[0]?.[2] || .33); const h0 = c.h; place(c); let dh = c.h - h0; dh -= Math.round(dh / 6.28318) * 6.28318; const st = c.v > .3 ? clamp(Math.atan(dh / (c.v * dt) * 2 * a), -.6, .6) : c.st || 0; c.st = (c.st || 0) + (st - (c.st || 0)) * Math.min(1, dt * 6);
    if ((c.end && P[P.length - 1][2] - c.s < a + 1.2 || c.wait > 30) && (!seen(c.x, c.z, 5) && dp > 25 || dp > 110)) c.on = false
  })
}
