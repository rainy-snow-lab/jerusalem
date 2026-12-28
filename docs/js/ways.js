// Где можно ходить: коридор трамвая свободен, люди держатся тротуаров и обходят столики, деревья и скамьи.
import { D, clamp, lerp } from './core.js';
import { collide } from './city.js';
import { tracks, platAt } from './props.js';
export const CLEAR = 2.15; const RC = 8, OC = 4; let rg = null; const ob = new Map(), nk = (i, j) => (i + 8192) * 16384 + j + 8192;
function rails() { rg = new Map(); for (const t of tracks) for (let i = 0; i < t.P.length - 1; i++) { const a = t.P[i], b = t.P[i + 1], s = [a[0], a[1], b[0], b[1]], k = new Set(); for (const p of [a, b]) for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) k.add(nk(Math.floor(p[0] / RC) + u, Math.floor(p[1] / RC) + v)); for (const q of k) { if (!rg.has(q)) rg.set(q, []); rg.get(q).push(s) } } }
/** Расстояние до оси ближайшего пути (не дальше 8 м, иначе 99) и направление рельсов. */
export function railDist(x, z, o) { if (!rg) rails(); let b = 99; for (const s of rg.get(nk(Math.floor(x / RC), Math.floor(z / RC))) || []) { const dx = s[2] - s[0], dz = s[3] - s[1], l = dx * dx + dz * dz || 1, t = clamp(((x - s[0]) * dx + (z - s[1]) * dz) / l, 0, 1), d = Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t); if (d < b) { b = d; if (o) { const m = Math.sqrt(l); o.dx = dx / m; o.dz = dz / m } } } return b }
export const block = (x, z, r) => { const k = nk(Math.floor(x / OC), Math.floor(z / OC)); if (!ob.has(k)) ob.set(k, []); ob.get(k).push([x, z, r]) };
/** Выталкивает точку из мебели; возвращает true, если пришлось сдвинуть. */
export function shove(p, r) { const cx = Math.floor(p.x / OC), cz = Math.floor(p.z / OC); let h = false; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = ob.get(nk(cx + i, cz + j)); if (l) for (const o of l) { const dx = p.x - o[0], dz = p.z - o[1], m = o[2] + r, d = Math.hypot(dx, dz); if (d < m) { const k = d > .01 ? m / d : 1; p.x = o[0] + (d > .01 ? dx * k : m); p.z = o[1] + dz * k; h = true } } } return h }
/** Газон у стены от ворот до площади Цахаль: там ничего не стоит. */
const lawn = (x, z) => { if (x < -186 || x > -18 || z > 10 || z < -156) return false; const d = (x + 20.9) * .698 - (z - 4.8) * .716; return d < 1 && d > -4.2 };
export function clearAt(x, z, r) { if (lawn(x, z) || x < 60 && platAt(x, z) > 0) return false; const q = { x, z }; if (collide(q, r)) return false; return !shove(q, r) }
const pt = (e, s, o) => { const c = e.cum, p = e[6]; let i = 0; while (i < c.length - 2 && c[i + 1] < s) i++; const l = c[i + 1] - c[i] || 1, t = clamp((s - c[i]) / l, 0, 1); o.x = lerp(p[i * 2], p[i * 2 + 2], t); o.z = lerp(p[i * 2 + 1], p[i * 2 + 3], t); o.dx = (p[i * 2 + 2] - p[i * 2]) / l; o.dz = (p[i * 2 + 3] - p[i * 2 + 1]) / l; return o };
const A = {}, B = {}, ST = 2, MAX = 11;
/** Свободные полосы улицы слева и справа от путей: Float32Array по 4 числа на каждые 2 м [справа от, до, слева от, до]. */
export function lanes(e) {
  if (e.ln !== undefined) return e.ln; e.ln = null; const n = Math.max(2, Math.ceil(e.len / ST) + 1); let par = 0, cnt = 0;
  for (let i = 0; i < n; i++) { pt(e, Math.min(e.len, i * ST), A); let q = 99; for (const o of [0, 3, -3, 6, -6]) { const d = railDist(A.x - A.dz * o, A.z + A.dx * o, B); if (d < q) { q = d; A.c = Math.abs(B.dx * A.dx + B.dz * A.dz) } } if (q < 3) { cnt++; if (A.c > .8) par++ } }
  if (par < n * .5) return null;
  const L = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { pt(e, Math.min(e.len, i * ST), A); for (const k of [0, 1]) { const sd = k ? -1 : 1; let lo = 0, hi = 0, w = 0; for (let o = 0; o <= MAX; o += .5) { const q = { x: A.x - A.dz * o * sd, z: A.z + A.dx * o * sd }; if (o && collide(q, .5)) break; w = o; if (railDist(q.x, q.z) < CLEAR) lo = o + .5 } hi = e[2] === 'pedestrian' ? w : Math.min(w, Math.max(e[3] - .3, lo + 2)); if (lo > w) lo = hi = w; L[i * 4 + k * 2] = lo; L[i * 4 + k * 2 + 1] = hi } }
  const S = L.slice(); for (let i = 0; i < n; i++) for (const k of [0, 2]) { let lo = 0, hi = 99; for (let j = Math.max(0, i - 1); j <= Math.min(n - 1, i + 1); j++) { lo = Math.max(lo, S[j * 4 + k]); hi = Math.min(hi, S[j * 4 + k + 1]) } L[i * 4 + k] = lo; L[i * 4 + k + 1] = Math.max(hi, lo) }
  e.ok = [0, 0]; for (let i = 0; i < n; i++) for (const k of [0, 1]) if (L[i * 4 + k * 2 + 1] - L[i * 4 + k * 2] > .7) e.ok[k] += 1 / n; return e.ln = L
}
/** Полоса в точке s со стороны sd (+1 справа по ходу ребра). */
export function lane(e, s, sd, o) { const L = lanes(e), n = L.length / 4, f = clamp(s / ST, 0, n - 1.001), i = Math.floor(f), t = f - i, k = sd > 0 ? 0 : 2; o.lo = lerp(L[i * 4 + k], L[i * 4 + 4 + k], t); o.hi = lerp(L[i * 4 + k + 1], L[i * 4 + 5 + k], t); return o }

/** Все идущие и стоящие люди этого кадра: по сетке их находят соседи, машины и трамвай. */
const CC = 3, ck = (x, z) => (Math.floor(x / CC) + 8192) * 16384 + Math.floor(z / CC) + 8192;
const mk = () => ({
  g: new Map(), clear() { for (const l of this.g.values()) l.length = 0; if (this.g.size > 4000) this.g.clear() }, add(o) { const k = ck(o.x, o.z); let l = this.g.get(k); if (!l) this.g.set(k, l = []); l.push(o) },
  near(x, z, r, f) { const a = Math.floor((x - r) / CC), b = Math.floor((x + r) / CC), c = Math.floor((z - r) / CC), d = Math.floor((z + r) / CC); for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) { const l = this.g.get((i + 8192) * 16384 + j + 8192); if (l) for (const o of l) if (f(o)) return true } return false },
  /** Есть ли кто-то в круге сейчас или через t секунд. */
  any(x, z, r, t) { return this.near(x, z, r + 1.6, o => Math.hypot(o.x - x, o.z - z) < r + o.r || t && Math.hypot(o.x + o.vx * t - x, o.z + o.vz * t - z) < r + o.r) }
});
export const crowd = mk(), stills = mk();

/** Христианские места: кварталы и храмы, рядом с которыми религиозные евреи не гуляют. Круги [x, z, радиус] по центрам зданий. */
const QUARTER = [-14, -16, -130, -130, -178, -165, -172, -300, -32, -362, 40, -432, 120, -482, 190, -512, 268, -490, 300, -484, 303, -112, 262, -106, 262, -16], CROSS = [866, -460, 735, -430, 650, -420, 540, -395, 400, -368, 444, -312, 290, -285];
const CHURCH = [[-1312, -298, 40], [-1266, -156, 50], [-1255, 650, 45], [-935, 245, 55], [-779, 106, 45], [-630, -913, 42], [-467, -539, 48], [-303, -702, 32], [-280, -724, 32], [-170, -901, 32], [-152, -579, 40], [-132, -424, 52], [-18, 520, 40], [110, 525, 42], [142, 480, 30], [225, 375, 26], [121, 241, 40], [134, 75, 34], [163, 31, 20], [403, 601, 42], [441, -359, 26], [489, -393, 32], [515, -399, 32], [562, -409, 32], [605, -418, 32], [819, -519, 55], [150, -720, 32], [195, -886, 55]];
const inPoly = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c };
export function christian(x, z) {
  if (x > -180 && x < 304 && z < -15 && z > -513 && inPoly(QUARTER, x, z)) return true; for (const c of CHURCH) if ((x - c[0]) ** 2 + (z - c[1]) ** 2 < c[2] * c[2]) return true;
  if (x > 270 && x < 890 && z < -270 && z > -480) for (let i = 0; i < CROSS.length - 2; i += 2) { const dx = CROSS[i + 2] - CROSS[i], dz = CROSS[i + 3] - CROSS[i + 1], t = clamp(((x - CROSS[i]) * dx + (z - CROSS[i + 1]) * dz) / (dx * dx + dz * dz), 0, 1); if (Math.hypot(x - CROSS[i] - dx * t, z - CROSS[i + 1] - dz * t) < 14) return true } return false
}
/** Куда религиозные евреи не заходят: христианские места и Храмовая гора. */
export const shunned = (x, z) => christian(x, z) || x > 645 && x < 930 && z > -385 && z < 65;
