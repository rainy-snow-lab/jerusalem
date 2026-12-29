// Где можно ходить: коридор трамвая свободен, люди держатся тротуаров и обходят столики, деревья и скамьи.
import { D, clamp, lerp } from './core.js';
import { collide } from './city.js';
import { tracks, platAt } from './props.js';
export const CLEAR = 2.15; const RC = 8, OC = 4; let rg = null; const ob = new Map(), nk = (i, j) => (i + 8192) * 16384 + j + 8192;
function rails() { rg = new Map(); for (const t of tracks) for (let i = 0; i < t.P.length - 1; i++) { const a = t.P[i], b = t.P[i + 1], s = [a[0], a[1], b[0], b[1]], k = new Set(); for (const p of [a, b]) for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) k.add(nk(Math.floor(p[0] / RC) + u, Math.floor(p[1] / RC) + v)); for (const q of k) { if (!rg.has(q)) rg.set(q, []); rg.get(q).push(s) } } }
/** Расстояние до оси ближайшего пути (не дальше 8 м, иначе 99) и направление рельсов. */
export function railDist(x, z, o) { if (!rg) rails(); let b = 99; for (const s of rg.get(nk(Math.floor(x / RC), Math.floor(z / RC))) || []) { const dx = s[2] - s[0], dz = s[3] - s[1], l = dx * dx + dz * dz || 1, t = clamp(((x - s[0]) * dx + (z - s[1]) * dz) / l, 0, 1), d = Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t); if (d < b) { b = d; if (o) { const m = Math.sqrt(l); o.dx = dx / m; o.dz = dz / m } } } return b }
const fc = new Map(), pk = new Map();
export const block = (x, z, r) => { const k = nk(Math.floor(x / OC), Math.floor(z / OC)); if (!ob.has(k)) ob.set(k, []); const e = [x, z, r]; ob.get(k).push(e); fc.clear(); pk.clear(); return e };
/** Меняет радиус уже стоящей помехи: пледы в дождь убирают, и место снова свободно. */
export const reblock = l => { for (const [e, r] of l) e[2] = r; fc.clear(); pk.clear() };
/** Выталкивает точку из мебели; возвращает true, если пришлось сдвинуть. */
export function shove(p, r) { const cx = Math.floor(p.x / OC), cz = Math.floor(p.z / OC); let h = false; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = ob.get(nk(cx + i, cz + j)); if (l) for (const o of l) { const dx = p.x - o[0], dz = p.z - o[1], m = o[2] + r, d = Math.hypot(dx, dz); if (d < m) { const k = d > .01 ? m / d : 1; p.x = o[0] + (d > .01 ? dx * k : m); p.z = o[1] + dz * k; h = true } } } return h }
/** Газон у стены от ворот до площади Цахаль: там ничего не стоит. */
const lawn = (x, z) => { if (x < -186 || x > -18 || z > 10 || z < -156) return false; const d = (x + 20.9) * .698 - (z - 4.8) * .716; return d < 1 && d > -4.2 };
/** Насколько точка заехала на проезжую часть, в метрах (меньше нуля: столько до края асфальта). Берётся с той же карты, по которой асфальт нарисован. */
export function curb(x, z) { const c = D.city, g = D.ground, i = Math.floor(x - c.x0), j = Math.floor(z - c.z0); if (i < 0 || j < 0 || i >= g.w || j >= g.h) return -5; const k = (j * g.w + i) * 4, d = g.d.data; return Math.min(d[k] - 128, 128 - d[k + 1]) / 24 }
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

// ---------- обход мебели и углов: клетки 0,4 м, путь ищется, только если прямая до цели занята
const NC = .4, NW = 44, nc = v => Math.floor(v / NC), hits = (x, z, r) => { const cx = Math.floor(x / OC), cz = Math.floor(z / OC); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = ob.get(nk(cx + i, cz + j)); if (l) for (const o of l) if (Math.hypot(x - o[0], z - o[1]) < o[2] + r) return true } return false };
/** Клетка: 0 занята, 1 свободна, 2 на трамвайных путях. */
function cell(i, j) { const k = (i + 32768) * 65536 + j + 32768; let v = fc.get(k); if (v !== undefined) return v; const x = (i + .5) * NC, z = (j + .5) * NC, q = { x, z }; v = hits(x, z, .27) || collide(q, .28) ? 0 : x < 560 && railDist(x, z) < CLEAR ? 2 : 1; if (fc.size > 150000) fc.clear(); fc.set(k, v); return v }
const ck_ = (i, j) => (i + 32768) * 65536 + j + 32768;
/** Не закуток ли это между столиками и стеной: из закутка нет выхода, туда никто не идёт. */
function open_(i, j) { const k = ck_(i, j); let v = pk.get(k); if (v !== undefined) return v; const S = new Set([k]), Q_ = [i, j]; let n = 0; v = false; while (n < Q_.length) { if (S.size > 170) { v = true; break } const a = Q_[n++], b = Q_[n++]; for (let q = 0; q < 4; q++) { const x = a + DI[q], z = b + DJ[q], m = ck_(x, z); if (S.has(m) || !cell(x, z)) continue; if (pk.get(m)) { v = true; n = 1e9; break } S.add(m); Q_.push(x, z) } } if (pk.size > 150000) pk.clear(); for (const m of S) pk.set(m, v); return v }
export const pocket = (x, z) => { const i = nc(x), j = nc(z); return !cell(i, j) || !open_(i, j) };
/** Насколько свободно место: 0 занято, 1 тесно, 2 просторно. */
export const room = (x, z) => { const i = nc(x), j = nc(z); return !cell(i, j) || !open_(i, j) ? 0 : cell(i + 1, j) && cell(i - 1, j) && cell(i, j + 1) && cell(i, j - 1) ? 2 : 1 };
/** Можно ли пройти по прямой. */
export function clear(x, z, X, Z, off) { const d = Math.hypot(X - x, Z - z), n = Math.ceil(d / .2); for (let k = 1; k <= n; k++) { if (k * .2 < .3 && k < n) continue; const c = cell(nc(x + (X - x) * k / n), nc(z + (Z - z) * k / n)); if (!c || off && c === 2) return false } return true }
const gc = new Float32Array(NW * NW), fr = new Int16Array(NW * NW), dn = new Uint8Array(NW * NW), DI = [1, -1, 0, 0, 1, 1, -1, -1], DJ = [0, 0, 1, -1, 1, -1, 1, -1];
/** Путь в обход препятствий: список точек или null. */
export function path(x, z, X, Z) {
  const i0 = nc((x + X) / 2) - NW / 2, j0 = nc((z + Z) / 2) - NW / 2, A = nc(x) - i0, B = nc(z) - j0, gi = nc(X) - i0, gj = nc(Z) - j0; if (Math.min(A, B, gi, gj) < 2 || Math.max(A, B, gi, gj) > NW - 3 || !cell(nc(X), nc(Z))) return null;
  gc.fill(1e9); dn.fill(0); const H = [], h = k => { const a = Math.abs(Math.floor(k / NW) - gi), b = Math.abs(k % NW - gj); return Math.max(a, b) + .414 * Math.min(a, b) };
  const push = (k, f) => { let i = H.length; H.push([f, k]); while (i) { const p = i - 1 >> 1; if (H[p][0] <= H[i][0]) break; const t = H[p]; H[p] = H[i]; H[i] = t; i = p } }, pop = () => { const r = H[0], e = H.pop(); if (H.length) { H[0] = e; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[i][0] <= H[c][0]) break; const t = H[c]; H[c] = H[i]; H[i] = t; i = c } } return r[1] };
  const in_ = pocket(x, z), W_ = in_ ? 5 : 0; if (!open_(nc(X), nc(Z))) return null;
  for (let i = -W_; i <= W_; i++) for (let j = -W_; j <= W_; j++) { if (A + i < 0 || B + j < 0 || A + i >= NW || B + j >= NW || !cell(A + i + i0, B + j + j0) || !open_(A + i + i0, B + j + j0)) continue; const k = (A + i) * NW + B + j; gc[k] = Math.hypot(i, j) * 2; fr[k] = -1; push(k, gc[k] + h(k)) }
  const end = gi * NW + gj; let n = 0, ok = false; while (H.length && n < 700) { const k = pop(); if (dn[k]) continue; dn[k] = 1; n++; if (k === end) { ok = true; break } const a = Math.floor(k / NW), b = k % NW; for (let q = 0; q < 8; q++) { const i = a + DI[q], j = b + DJ[q]; if (i < 0 || j < 0 || i >= NW || j >= NW) continue; const m = i * NW + j; if (dn[m]) continue; const c = cell(i + i0, j + j0); if (!c || q > 3 && !(cell(a + i0, j + j0) && cell(i + i0, b + j0))) continue; const g = gc[k] + (q > 3 ? 1.414 : 1) * (c === 2 ? 3 : 1); if (g < gc[m]) { gc[m] = g; fr[m] = k; push(m, g + h(m)) } } }
  if (!ok) return null; const P = []; for (let k = end; k >= 0; k = fr[k]) P.push([(Math.floor(k / NW) + i0 + .5) * NC, (k % NW + j0 + .5) * NC]); P.reverse(); P[P.length - 1] = [X, Z];
  const O = []; let c = 0; O.push(P[0]); while (c < P.length - 1) { let e = c + 1; for (let k = Math.min(P.length - 1, c + 16); k > e; k--) if (clear(...P[c], ...P[k], true)) { e = k; break } O.push(P[e]); c = e } return O
}
export const { busy, keepStill } = (() => {
// Сколько людей на какой улице: главные улицы людные, боковые тихие, но не пустые.
// групп прохожих на 100 м (в группе в среднем двое)
const MAIN = {
  'יפו': 45, 'בן יהודה': 22, 'מחנה יהודה': 18, 'עץ חיים': 22, 'השוק הגרוזיני': 18, 'אגריפס': 20, "המלך ג'ורג'": 11,
  'דוד': 28, 'שוק הקצבים': 18, 'שוק אבטימוס': 18, 'בית הבד': 24, 'הנוצרים': 18, 'שער שכם': 34, 'הגיא': 22, 'השלשלת': 20, 'הכותל המערבי': 22, 'היהודים': 17, 'הקארדו': 17, 'ויה דולורוזה': 17, 'מוריסטאן': 13, 'סנט הלנה': 12, 'שער האריות': 10,
  // торговые переулки у Бен-Иегуды и Нахалат-Шива: оживлённо, но тише главных
  'לונץ': 14, 'דורות ראשונים': 14, 'מרדכי בן הלל': 11, 'יואל משה סלומון': 13, 'יוסף ריבלין': 11, 'נחלת שבעה': 11, 'תפארת ישראל': 10
};
const SIDE = { pedestrian: 4.5, living_street: 3, footway: 3, steps: 2.8, residential: 2.6, path: .8, service: .4 };
// площади без названий: [x, z, радиус, групп на 100 м]
const SPOT = [[-1420, -878, 78, 15], [-25, 10, 62, 26], [222, -578, 40, 26], [-762, -585, 34, 16], [377, 170, 42, 12], [-335, 590, 42, 10], [-195, -160, 150, 20], [-370, -380, 105, 11]];
const at = (x, z) => { if (x > 530 && x < 645 && z > -60 && z < 110) return 24; let b = 0; for (const s of SPOT) if (s[3] > b && Math.hypot(x - s[0], z - s[1]) < s[2]) b = s[3]; return b };
/** Групп на метр улицы. Тротуары и лестницы главной улицы берут её число, безымянные площади — число места; остальное боковое. */
function busy(e) { const s = SIDE[e[2]]; if (!s) return 0; const n = D.city.names[e[7]], p = e[6], m = Math.floor(p.length / 4) * 2, open = /pedestrian|living|footway|steps/.test(e[2]); let v = Math.max(s, open && n && MAIN[n[0]] || 0); if (e[2] === 'pedestrian') v = Math.max(v, at(p[m], p[m + 1])); else if (open && p[m] > 530) v = Math.max(v, at(p[m], p[m + 1]) * .4); return v / 100 }
/** Доля стоящих компаний, которые остаются на улице: на главных все, на боковой каждая четвёртая. */
const keepStill = e => Math.min(1, Math.max(.25, busy(e) / .14));
return { busy, keepStill }
})();
