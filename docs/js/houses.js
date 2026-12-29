// Дома нового города: план фасада (одни и те же комнаты друг над другом), подъезды, балконы, жалюзи, башни. Вызывается из building() в city.js.
import { U } from './core.js';
import { edgeFrame } from './city.js';
import { SH, jewish } from './shabbat.js';
import { Q } from './core.js';
import { Geo } from './geo.js';
import { addMesh, segF } from './props.js';
import { D, gy, lerp, clamp } from './core.js';
import { L } from './geo.js';
const hash = (a, b = 0, c = 0) => { const t = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return t - Math.floor(t) }, pick = (a, h) => a[Math.floor(h * a.length) % a.length];
const IRON = [40, 46, 44], GAL = [178, 180, 178], WHITE = [232, 230, 224], CREAM = [226, 214, 188], DARK = [58, 58, 60], CONC = [206, 200, 188];
/** Комнаты: ширина пролёта, окно (ширина, низ, высота), вид. */
const ROOM = { liv: [3.9, 2.5, .08, 2.25, 'liv'], bed: [3.1, 1.45, .95, 1.3, 'win'], kid: [2.7, 1.1, .95, 1.3, 'win'], kit: [2.5, 1.0, 1.15, 1.05, 'win'], bath: [1.7, .55, 1.55, .65, 'bath'], lau: [2.3, 1.5, .85, 1.55, 'lau'], stair: [2.7, .8, 1.75, 1.15, 'stair'] };
const FRONT = [['bed', 'liv', 'kit', 'stair', 'kit', 'liv', 'bed'], ['liv', 'bed', 'bath', 'stair', 'bath', 'bed', 'liv'], ['kid', 'bed', 'liv', 'stair', 'liv', 'bed', 'kid'], ['liv', 'kit', 'stair', 'bed', 'liv', 'kid']];
const BACK = [['bed', 'bath', 'lau', 'kit', 'bed'], ['kid', 'lau', 'bath', 'bed', 'kit'], ['lau', 'kit', 'bed', 'liv', 'bath'], ['bed', 'bed', 'bath', 'lau']];
export const isNew = (b, st) => !b[6] && !b[7] && !b[3] && (st.s === 'modern' || st.s === 'mandate' || st.s === 'tower') && b[1] > 3;

/** План стены i дома bi: пролёты слева направо. Он один на все этажи, поэтому окна и балконы стоят столбиками. */
export function plan(bi, i, l, st, f) {
  const h = hash(bi, 21), hi = hash(bi, i, 22), P = []; if (l < 2) return P;
  if (st.s === 'modern') {
    const seq = f >= 2 || l > 17 && hi < .4 ? pick(FRONT, h) : pick(BACK, hi); let L0 = 0; const R = [];
    if (l < 5) { const k = f >= 2 ? 'stair' : hi < .5 ? 'bed' : 'bath'; R.push(k); L0 = ROOM[k][0] } else for (let q = 0; ; q++) { const k = seq[q % seq.length]; if (L0 + ROOM[k][0] * .8 > l - .5 && R.length) break; R.push(k); L0 += ROOM[k][0]; if (q > 60) break }
    if (f >= 2 && !R.includes('stair')) R[R.length >> 1] = 'stair'; L0 = R.reduce((s, k) => s + ROOM[k][0], 0); const k = l / L0; let x = 0, first = true;
    for (const r of R) { const [w, ow, s, t, kind] = ROOM[r], W = w * k; let q = kind; if (q === 'stair' && (f < 2 && l < 17)) q = 'win'; P.push({ c: x + W / 2, W, w: Math.min(ow * Math.min(1.2, Math.max(.85, k)), W - .5), s, h: t, k: q, door: q === 'stair' && first && f >= 2 }); if (q === 'stair') first = false; x += W }
  } else if (st.s === 'mandate') {
    const n = Math.max(1, Math.round(l / 3.5)), W = l / n, mid = n >> 1, sym = n % 2 === 1; for (let q = 0; q < n; q++) { const ax = sym ? q === mid : n > 2 && q === mid - (hi < .5 ? 1 : 0), two = !ax && W > 3 && (Math.min(q, n - 1 - q) + (h * 7 | 0)) % 3 !== 0; P.push({ c: (q + .5) * W, W, w: ax ? Math.min(2.5, W - .7) : two ? Math.min(1.75, W - .8) : 1.0, s: ax ? .1 : .8, h: ax ? 2.45 : 1.85, k: ax ? 'axis' : two ? 'pair' : 'one', door: ax && f >= 2 }) }
    if (f >= 2 && !P.some(p => p.door)) P[P.length >> 1].door = true;
  } else {
    const n = Math.max(2, Math.round(l / 3.4)), W = l / n, m = 2 + Math.floor(h * 3); for (let q = 0; q < n; q++) { const e = Math.min(q, n - 1 - q), log = h < .5 ? e === 0 : e % m === 1, core = !log && (e + (h * 5 | 0)) % m === 0; P.push({ c: (q + .5) * W, W, w: log ? W - .5 : core ? W * .42 : W - .75, s: log ? .06 : core ? .9 : .45, h: log ? 2.6 : core ? 1.7 : 2.3, k: log ? 'log' : core ? 'core' : 'pane' }) }
  }
  return P
}
/** Проёмы этажа r по плану. ya, yb = низ и верх этажа, g0 = уровень входа. */
export function rowOps(P, F, st, bi, i, r, nr, ya, yb, g0) {
  const ops = [], fy = r ? ya : g0, tw = st.s === 'tower'; P.forEach((p, q) => {
    const sd = bi * 7 + i * 3 + q * 13 + r * 101; let { w, s, h, k } = p; const yy = (c => { const a = F.p(c, 0, .4); return gy(a[0], a[2]) })(p.c);
    if (!r) {
      if (p.door && yy > ya - .1 && yy + 2.6 < yb) { const W = st.s === 'modern' ? Math.min(2.1, p.W - .5) : Math.min(1.35, p.W - .4); ops.push({ a: p.c - W / 2, b: p.c + W / 2, s: yy, t: yy + (st.s === 'modern' ? 2.5 : 2.65), k: 'entry', h: hash(sd, 4), d: st.s === 'modern' ? .9 : .35, arch: st.s === 'mandate' ? st.arch : 0 }); return }
      if (tw) { w = p.W - .5; s = .3; h = 2.9 } else if (k === 'liv' || k === 'axis') { w = st.s === 'modern' ? 1.6 : 1.2; s = .95; h = 1.45; k = 'win' } else if (k === 'stair') return; else if (st.s === 'mandate') { s = 1.1; h = 1.6 }
    }
    const top = tw && r >= nr - 1; if (top && st.crown) return; const S = fy + s, T = Math.min(S + h, yb - .28); if (T - S < .4 || yy > S - .35 && k !== 'log' || p.W < w + .25) return; const O = (a, b, e = {}) => ops.push({ a, b, s: S, t: T, k: 'win', h: hash(sd, 5, r), arch: st.s === 'mandate' ? st.arch : 0, d: tw && k === 'log' ? .9 : .22, nk: k, r, q, ...e });
    if (k === 'pair' || k === 'axis') { const n = k === 'axis' ? 3 : 2, gap = .22, ww = (w - gap * (n - 1)) / n; for (let e = 0; e < n; e++) { const a = p.c - w / 2 + e * (ww + gap); O(a, a + ww, { mul: e < n - 1 ? 1 : 0, ...(k === 'axis' && e !== 1 && r ? { s: S + .75 } : {}) }) } } else O(p.c - w / 2, p.c + w / 2)
  }); return ops.sort((a, b) => a.a - b.a)
}
const SHC = [[236, 234, 226], [224, 214, 192], [206, 204, 198], [186, 170, 146]];
/** Окно квартиры: алюминиевая рама, коробка и полотно жалюзи, спущенное у каждого на свою высоту, решётка, кондиционер. */
export function newWin(g, F, o, st, bi, ax) {
  const w = o.b - o.a, h = o.t - o.s, d = -(o.d || .2) + .02, hv = o.h * 7.13 % 1, m = (o.a + o.b) / 2, mn = st.s === 'mandate', tw = st.s === 'tower';
  ax.fill(g, F, o, d - .01, [o.h * 80, 60, o.h * 255], L.GLASS); const fc = st.frame, e = o.arch ? ax.arcY(o, .06) : o.t, bar = (a, b, y0, y1, z = .035) => g.quad(F.p(a, y0, d + z), F.p(b, y0, d + z), F.p(b, y1, d + z), F.p(a, y1, d + z), fc, L.PAINT);
  bar(o.a, o.a + .055, o.s, e); bar(o.b - .055, o.b, o.s, e); bar(o.a, o.b, o.s, o.s + .055); if (!o.arch) bar(o.a, o.b, o.t - .055, o.t);
  if (o.nk === 'bath') { bar(o.a, o.b, o.s + h * .5 - .015, o.s + h * .5 + .015) } else for (let n = Math.max(2, Math.round(w / 1.0)), q = 1; q < n; q++) bar(o.a + w * q / n - .025, o.a + w * q / n + .025, o.s, o.t - (o.arch ? .06 : 0)); if (mn && h > 1.4) bar(o.a, o.b, o.s + h * .66 - .02, o.s + h * .66 + .02);
  if (tw) { if (o.nk === 'log') rail(g, F, o.a, o.b, o.s, -.06, 1.05, 2, st); return }
  if (!mn && o.nk !== 'bath' && o.nk !== 'stair') { // жалюзи
    const c = pick(SHC, hash(bi, 23)), z = d + .07, k = hv < .3 ? .12 : hv < .55 ? .35 : hv < .72 ? .6 : hv < .9 ? .85 : 1, y = o.t - .16 - (h - .16) * (k - .1); g.box(F.p(m, o.t - .17, d + .08), F.t, F.n, w, .17, .12, c, L.PAINT, false); if (k > .15) { g.quad(F.p(o.a + .03, y, z), F.p(o.b - .03, y, z), F.p(o.b - .03, o.t - .16, z), F.p(o.a + .03, o.t - .16, z), c, L.SHUT); g.box(F.p(m, y - .03, z), F.t, F.n, w - .06, .05, .03, GAL, L.PAINT, false) }
  }
  if (mn) { if (st.surround) ax.surround(g, F, o, st, h); if (o.mul) { const x = o.b + .11; g.box(F.p(x, o.s, .02), F.t, F.n, .16, e - o.s, .1, st.trim, L.SAWN, false); g.box(F.p(x, e - .12, .03), F.t, F.n, .24, .12, .14, st.trim, L.SAWN, false) }
    if (st.shut && o.nk === 'one' && hv < .8) { const sw = w / 2, c = st.shut; for (const [a, b] of [[o.a - sw - .05, o.a - .05], [o.b + .05, o.b + sw + .05]]) { g.box(F.p((a + b) / 2, o.s, .045), F.t, F.n, sw - .02, e - o.s, .035, c, L.PAINT); g.quad(F.p(a + .05, o.s + .05, .066), F.p(b - .05, o.s + .05, .066), F.p(b - .05, e - .05, .066), F.p(a + .05, e - .05, .066), c, L.SHUT) } } }
  if (o.s - o.r * 0 && !(o.nk === 'liv' && o.r) && !(o.nk === 'axis' && o.r)) g.box(F.p(m, o.s - .08, .03), F.t, F.n, w + .2, .08, .16, st.trim, L.SAWN, false);
  if (o.r === 0 && o.nk !== 'stair' || o.nk === 'win' && o.r === 1 && hv < .25) { const z = mn ? .03 : .1; g.quad(F.p(o.a, o.s, z), F.p(o.b, o.s, z), F.p(o.b, e, z), F.p(o.a, e, z), IRON, L.BARS); for (const y of [o.s + .02, (o.s + e) / 2, e - .02]) g.cyl(F.p(o.a, y, z), F.p(o.b, y, z), .012, IRON, L.PAINT, 4) }
  if (!mn && o.nk === 'win' && o.r && hash(o.h * 53, 3) < .42) acUnit(g, F, o.b + .18, o.s - .72, o.h);
}
function acUnit(g, F, x, y, h) { g.box(F.p(x, y, .24), F.t, F.n, .82, .58, .3, [212, 210, 202], L.PAINT, false); g.quad(F.p(x - .32, y + .06, .395), F.p(x + .2, y + .06, .395), F.p(x + .2, y + .52, .395), F.p(x - .32, y + .52, .395), [84, 84, 84], L.SHUT); for (const s of [-.3, .3]) g.box(F.p(x + s, y - .05, .2), F.t, F.n, .04, .05, .4, GAL, L.PAINT, false); g.cyl(F.p(x + .36, y + .3, .06), F.p(x + .36, y - 1.6 - h, .05), .02, [226, 222, 210], L.PAINT, 4) }
/** Ограждение: 0 каменный парапет, 1 прутья, 2 стекло. */
function rail(g, F, a, b, y, z, H, kind, st) {
  if (kind === 2) { const c = [90, 60, 40]; g.quad(F.p(a, y, z), F.p(b, y, z), F.p(b, y + H, z), F.p(a, y + H, z), [120, 150, 150], L.SKYL); g.quad(F.p(b, y, z - .01), F.p(a, y, z - .01), F.p(a, y + H, z - .01), F.p(b, y + H, z - .01), [120, 150, 150], L.SKYL); g.cyl(F.p(a, y + H, z), F.p(b, y + H, z), .025, GAL, L.PAINT, 5) }
  else if (kind === 1) { g.quad(F.p(a, y, z), F.p(b, y, z), F.p(b, y + H, z), F.p(a, y + H, z), st.rail, L.BARS); g.quad(F.p(b, y, z), F.p(a, y, z), F.p(a, y + H, z), F.p(b, y + H, z), st.rail, L.BARS); g.cyl(F.p(a, y + H, z), F.p(b, y + H, z), .025, st.rail, L.PAINT, 4) }
}
const LAUN = [[232, 230, 226], [70, 96, 140], [178, 60, 56], [36, 40, 52], [206, 190, 150], [120, 150, 130], [226, 226, 230]];
function balc(g, F, a, b, y, dep, H, st, bi, sd, far) {
  const kd = Math.floor(hash(bi, 24) * 3), m = (a + b) / 2, w = b - a, c = st.wallc; // вдали остаются плита и парапет
  g.box(F.p(m, y - .18, dep / 2), F.t, F.n, w, .18, dep, CONC, L.PLAST, false);
  if (kd === 0 || far) { const cc = kd === 0 ? c : kd === 1 ? [96, 98, 96] : [150, 168, 168], ly = kd === 0 ? st.wall : L.PLAST, tr = [[a, b, dep, 0]]; g.quad(F.p(a, y, dep), F.p(b, y, dep), F.p(b, y + 1, dep), F.p(a, y + 1, dep), cc, ly); g.quad(F.p(a, y, 0), F.p(a, y, dep), F.p(a, y + 1, dep), F.p(a, y + 1, 0), cc, ly); g.quad(F.p(b, y, dep), F.p(b, y, 0), F.p(b, y + 1, 0), F.p(b, y + 1, dep), cc, ly); if (!far) { g.quad(F.p(b, y, dep - .12), F.p(a, y, dep - .12), F.p(a, y + 1, dep - .12), F.p(b, y + 1, dep - .12), cc, L.PLAST); for (const [s, k] of [[a + .1, 1], [b - .1, -1]]) { const p = F.p(s, y, k > 0 ? dep : 0), q = F.p(s, y, k > 0 ? 0 : dep); g.quad(p, q, [q[0], y + 1, q[2]], [p[0], y + 1, p[2]], cc, L.PLAST) } g.box(F.p(m, y + 1, dep - .06), F.t, F.n, w + .06, .07, .2, st.trim, L.SAWN, false); for (const s of [a + .05, b - .05]) g.box(F.p(s, y + 1, dep / 2), F.t, F.n, .16, .07, dep, st.trim, L.SAWN, false) } }
  else { rail(g, F, a, b, y, dep - .05, 1.02, kd, st); const s = (x, k) => { const p = F.p(x, y, k ? 0 : dep - .05), q = F.p(x, y, k ? dep - .05 : 0), u = v => [v[0], y + 1.02, v[2]]; for (const [P, Q] of [[p, q], [q, p]]) g.quad(P, Q, u(Q), u(P), kd === 1 ? st.rail : [120, 150, 150], kd === 1 ? L.BARS : L.SKYL); g.cyl(u(p), u(q), .025, kd === 1 ? st.rail : GAL, L.PAINT, 4) }; s(a + .03, 1); s(b - .03, 0) }
  if (far) return; const q = hash(sd, 31), q2 = hash(sd, 32);
  if (q < .34) { const yy = y + 1.5; for (const z of [dep - .1, dep + .12, dep + .32]) g.cyl(F.p(a + .1, yy - .42, z), F.p(b - .1, yy - .42, z), .006, GAL, L.PAINT, 3); let x = a + .2, n = 0; while (x < b - .5) { const ww = .28 + hash(sd, n, 33) * .4, hh = .4 + hash(sd, n, 34) * .5, z = dep + .12 + (n % 2) * .2, cc = pick(LAUN, hash(sd, n, 35)), y1 = yy - .42; if (hash(sd, n, 36) < .8) { const A = F.p(x, y1 - hh, z + .03), B = F.p(x + ww, y1 - hh * .96, z - .02), C = F.p(x + ww, y1, z), E = F.p(x, y1, z); g.quad(A, B, C, E, cc, L.CLOTH); g.quad(B, A, E, C, cc, L.CLOTH) } x += ww + .06; n++ } }
  else if (q < .7) { for (let k = 0, n = 2 + (q2 * 4 | 0); k < n; k++) { const s = lerp(a + .3, b - .3, (k + hash(sd, k, 37) * .7) / n), z = dep - .32, p = F.p(s, y, z), r = .13 + hash(sd, k, 38) * .06; g.lathe(p[0], y, p[2], [[r * .75, 0], [r, .28], [r * .8, .28]], 7, [168, 92, 58], L.PAINT); bush(g, F, s, y + .28, z, .34 + hash(sd, k, 39) * .55, sd + k) } }
  if (q2 < .3) { const p = F.p(m + .3, y, dep * .45); for (const e of [-.55, .55]) { const c0 = F.p(m + e, y, dep * .45); g.box([c0[0], y + .4, c0[2]], F.t, F.n, .44, .04, .44, WHITE, L.PAINT, false); g.box(F.p(m + e * 1.38, y + .44, dep * .45), F.t, F.n, .04, .42, .42, WHITE, L.PAINT, false) } g.lathe(p[0], y, p[2], [[.03, 0], [.03, .66], [.34, .68], [.34, .71], [0, .71]], 9, WHITE, L.PAINT) }
}
/** Куст из листьев-лепестков, развёрнутых во все стороны. */
export function bush(g, F, s, y, z, H, sd, cols = [[62, 96, 46], [84, 116, 56], [48, 82, 44]], w = .3) { const n = Math.round(10 + H * 16); for (let i = 0; i < n; i++) { const t = (i + .5) / n, a = hash(sd, i, 41) * 6.283, r = w * Math.sin(Math.min(1, t * 1.15 + .12) * 2.6) * (.5 + hash(sd, i, 42) * .7), y0 = y + t * H * .85, p = F.p(s, y0, z), q = F.p(s + Math.cos(a) * r, y0 + H * .16, z + Math.sin(a) * r), e = .06 + H * .05, u = [-Math.sin(a) * e, Math.cos(a) * e], m = [(p[0] + q[0]) / 2, y0 + H * .12, (p[2] + q[2]) / 2], c = pick(cols, hash(sd, i, 43)); const A = [m[0] + F.tx * u[0] + F.nx * u[1], m[1], m[2] + F.tz * u[0] + F.nz * u[1]], B = [m[0] - F.tx * u[0] - F.nx * u[1], m[1], m[2] - F.tz * u[0] - F.nz * u[1]]; g.quad(p, A, q, B, c, L.PAINT); g.quad(p, B, q, A, c, L.PAINT) } }
/** Подъезд: ниша со стеклянной дверью, козырёк, домофон, почтовые ящики, номер. */
export function entry(g, F, o, st, bi, ax) {
  const w = o.b - o.a, m = (o.a + o.b) / 2, d = -o.d + .02, md = st.s === 'modern', fc = md ? pick([[196, 198, 196], [70, 72, 74], [110, 82, 56]], o.h) : pick([[64, 88, 78], [96, 66, 42], [54, 62, 70]], o.h);
  if (md) { ax.fill(g, F, o, d - .01, [40, 60, 190 + o.h * 60], L.GLASS); const dw = Math.min(1.05, w * .56), x = o.a + dw, bar = (a, b, y0, y1) => g.box(F.p((a + b) / 2, y0, d + .02), F.t, F.n, b - a, y1 - y0, .05, fc, L.PAINT, false); bar(o.a, o.a + .06, o.s, o.t); bar(o.b - .06, o.b, o.s, o.t); bar(x - .04, x + .04, o.s, o.t); bar(o.a, o.b, o.t - .07, o.t); bar(o.a, x, o.s + 2.05, o.s + 2.12); bar(o.a, x, o.s, o.s + .22); g.cyl(F.p(x - .14, o.s + .85, d + .1), F.p(x - .14, o.s + 1.35, d + .1), .018, GAL, L.PAINT, 5);
    // почтовые ящики на боковой стене ниши
    const n = 4, y0 = o.s + .95; for (let r = 0; r < 3; r++) for (let q = 0; q < n; q++) { const z = -.08 - q * .17, p = F.p(o.b - .012, y0 + r * .2, z), e = F.p(o.b - .012, y0 + r * .2, z - .155); g.quad(p, e, [e[0], e[1] + .18, e[2]], [p[0], p[1] + .18, p[2]], [172, 168, 158], L.PAINT) }
    g.box(F.p(m, o.t + .06, .55), F.t, F.n, w + .9, .16, 1.3, CONC, L.PLAST, false); g.box(F.p(m, o.t + .22, .55), F.t, F.n, w + .94, .05, 1.34, GAL, L.PAINT, false); const lp = F.p(m, o.t + .03, .5); g.box(lp, F.t, F.n, .3, .035, .3, [255, 232, 190], L.EMIS, false) }
  else { ax.fill(g, F, o, d, fc, L.PAINT); const e = o.arch ? ax.arcY(o, .06) : o.t, n = 2; for (let k = 0; k < n; k++) for (const [y0, y1] of [[.15, .85], [1.0, 1.9]]) { const a = o.a + w * k / n + .09, b = o.a + w * (k + 1) / n - .09; g.box(F.p((a + b) / 2, o.s + y0, d + .01), F.t, F.n, b - a, y1 - y0, .03, fc.map(v => v * 1.12), L.PAINT, false) } g.quad(F.p(m - .012, o.s, d + .02), F.p(m + .012, o.s, d + .02), F.p(m + .012, e, d + .02), F.p(m - .012, e, d + .02), [20, 20, 20], L.PAINT); g.lathe(...(p => [p[0], p[1], p[2]])(F.p(m + .1, o.s + 1.02, d + .06)), [[.0, -.03], [.03, 0], [0, .03]], 6, [190, 150, 70], L.GOLD); ax.surround(g, F, o, st); const kx = F.p(m, o.t - .04, .05); g.box(kx, F.t, F.n, .26, .36, .16, st.trim, L.SAWN, false); for (const s of [-1, 1]) { const p = F.p(m + s * (w / 2 + .32), o.s + 1.95, .16); g.lathe(p[0], p[1], p[2], [[.03, 0], [.08, .05], [.1, .24], [.02, .32]], 6, [255, 226, 170], L.EMIS); g.cyl(F.p(m + s * (w / 2 + .32), o.s + 2.3, 0), [p[0], p[1] + .32, p[2]], .014, IRON, L.PAINT, 4) } }
  g.box(F.p(o.b + .28, o.s + 1.2, .02), F.t, F.n, .16, .34, .05, [150, 152, 150], L.PAINT, false); for (let k = 0; k < 4; k++) g.box(F.p(o.b + .28, o.s + 1.25 + k * .05, .05), F.t, F.n, .08, .025, .012, [40, 42, 44], L.PAINT, false);
  g.box(F.p(m, o.s - .14, .3), F.t, F.n, w + .5, .16, .8, st.trim, L.SAWN)
}
/** Всё, что держится на стене между окнами: балконы, пояса, трубы, щитки, рустовка углов, рёбра и верх башен. far = упрощённый вид издалека. */
export function dress(g, F, l, st, bi, i, f, P, rows, g0, top, far) {
  const nr = rows.length, md = st.s === 'modern', mn = st.s === 'mandate', tw = st.s === 'tower', H = hash(bi, 24);
  rows.forEach(([ya, yb], r) => { if (!r) return; for (let q = 0; q < P.length; q++) { const p = P[q], sd = bi * 7 + i * 3 + q * 13 + r * 101; if (yb - ya < 2.6) continue;
    if (md && p.k === 'liv' && !(f >= 3 && r === 1)) balc(g, F, Math.max(.15, p.c - p.W * .47), Math.min(l - .15, p.c + p.W * .47), ya + .02, 1.35, 1, st, bi, sd, far);
    else if (mn && p.k === 'axis' && !far && (r === 1 || hash(bi, 25) < .5) && !(f >= 3 && r === 1)) { const a = p.c - p.w / 2 - .45, b = p.c + p.w / 2 + .45, y = ya + .08; g.box(F.p(p.c, y - .16, .5), F.t, F.n, b - a, .16, 1.0, st.trim, L.SAWN, false); for (let n = 4, k = 0; k < n; k++) { const s = lerp(a + .15, b - .15, k / (n - 1)); g.box(F.p(s, y - .42, .22), F.t, F.n, .16, .26, .44, st.trim, L.SAWN, false); g.box(F.p(s, y - .62, .11), F.t, F.n, .14, .2, .22, st.trim, L.SAWN, false) } const T = z => z; rail(g, F, a, b, y, .96, .98, 1, st); for (const [x, k] of [[a + .03, 1], [b - .03, 0]]) { const c = F.p(x, y, k ? 0 : .96), e = F.p(x, y, k ? .96 : 0), u = v => [v[0], y + .98, v[2]]; g.quad(c, e, u(e), u(c), st.rail, L.BARS); g.cyl(u(c), u(e), .025, st.rail, L.PAINT, 4) } }
    else if (tw && p.k === 'log') { g.box(F.p(p.c, ya - .12, .45), F.t, F.n, p.W - .06, .22, .9, WHITE, L.PLAST, false); if (far) { g.quad(F.p(p.c - p.W / 2 + .05, ya + .1, .88), F.p(p.c + p.W / 2 - .05, ya + .1, .88), F.p(p.c + p.W / 2 - .05, ya + 1.1, .88), F.p(p.c - p.W / 2 + .05, ya + 1.1, .88), [132, 152, 156], L.PLAST) } else { rail(g, F, p.c - p.W / 2 + .05, p.c + p.W / 2 - .05, ya + .1, .86, 1.02, 2, st) } } }
    if (md && H > .45 && !far || mn && r > 1 && !far) g.box(F.p(l / 2, ya - .13, .03), F.t, F.n, l + .06, .2, .09, st.trim, L.SAWN, false) });
  if (tw) { // рёбра во всю высоту, технический пояс и венец
    const y0 = rows[Math.min(1, nr - 1)][0], n = P.length, stp = 1 + Math.floor(H * 2); for (let q = 0; q <= n; q += stp) { const s = clamp(q * l / n, .2, l - .2); g.box(F.p(s, y0, .16), F.t, F.n, .42, top - y0 + 1.6, .34, st.trim, L.SAWN, false) }
    g.box(F.p(l / 2, y0 - .35, .3), F.t, F.n, l + .6, .5, .7, st.trim, L.SAWN, false); for (let r = 9; r < nr - 3; r += 9) { const y = rows[r][0]; g.box(F.p(l / 2, y - .3, .12), F.t, F.n, l + .2, .42, .3, CONC, L.PLAST, false) }
    if (nr > 4) { const [ya] = rows[nr - 1]; g.quad(F.p(.3, ya + .3, .04), F.p(l - .3, ya + .3, .04), F.p(l - .3, top - .3, .04), F.p(.3, top - .3, .04), [120, 122, 122], L.SHUT) } g.box(F.p(l / 2, top + 1.35, .1), F.t, F.n, l + .5, .5, .5, st.trim, L.SAWN, false); return }
  if (far) return;
  if (mn) { const n = Math.floor((top - g0) / .42); for (const s of [.2, l - .2]) for (let k = 0; k < n; k++) { const w = k % 2 ? .3 : .5; g.quad(F.p(s < 1 ? 0 : l - w, g0 + k * .42 + .02, .022), F.p(s < 1 ? w : l, g0 + k * .42 + .02, .022), F.p(s < 1 ? w : l, g0 + k * .42 + .4, .022), F.p(s < 1 ? 0 : l - w, g0 + k * .42 + .4, .022), st.trim, L.DRESS) } for (let s = .5; s < l; s += .62) g.box(F.p(s, top - .5, .12), F.t, F.n, .18, .24, .22, st.trim, L.SAWN, false) }
  if (f < 3) { // цоколь
    const cut = P.filter(p => p.door).map(p => [p.c - 1.1, p.c + 1.1]); let x = 0; for (const [a, b] of [...cut, [l, l]]) { if (a - x > .3) { const n = Math.ceil((a - x) / 4); for (let k = 0; k < n; k++) { const s0 = lerp(x, a, k / n), s1 = lerp(x, a, (k + 1) / n), y = Math.max(...[s0, s1].map(s => (v => gy(v[0], v[2]))(F.p(s, 0, .2)))); if (y < g0 + 1.4) g.box(F.p((s0 + s1) / 2, y - .4, .02), F.t, F.n, s1 - s0, .95, .07, st.wallc.map(v => v * .9), L.ROCK) } } x = Math.max(x, b) } }
  // водосток, щитки, газовые трубы
  const pipe = s => { const y = (v => gy(v[0], v[2]))(F.p(s, 0, .2)), c = md ? [208, 202, 188] : [70, 92, 82]; g.cyl(F.p(s, y, .1), F.p(s, top - .3, .1), .045, c, L.PAINT, 6); for (let v = y + 1.5; v < top - 1; v += 3.2) g.box(F.p(s, v, .07), F.t, F.n, .14, .05, .14, c, L.PAINT, false) };
  if (l > 6) { const h = hash(bi, i, 26); pipe(h < .5 ? .28 : l - .28); if (l > 18) { const k = P[Math.floor(P.length * .5)]; pipe(clamp(k.c - k.W / 2, .3, l - .3)) } }
  if (md && f <= 2 && l > 7) { const p = P[Math.floor(hash(bi, i, 27) * P.length)], s = clamp(p.c - p.W / 2, 1, l - 1), y = (v => gy(v[0], v[2]))(F.p(s, 0, .3)); if (!P.some(q => q.door && Math.abs(q.c - s) < 2)) for (let k = 0; k < 2; k++) { g.box(F.p(s - .3 + k * .62, y + .5, .13), F.t, F.n, .58, 1.1, .24, [186, 190, 186], L.PAINT, false); g.quad(F.p(s - .56 + k * .62, y + .54, .255), F.p(s - .04 + k * .62, y + .54, .255), F.p(s - .04 + k * .62, y + 1.56, .255), F.p(s - .56 + k * .62, y + 1.56, .255), [150, 156, 152], L.SHUT) } }
}
// ---------- синагога Хурва
export const { buildHurva } = (() => {
// Синагога Хурва: каменный куб с четырьмя большими арками, угловыми башенками, барабаном и белым куполом (вершина 24 м над улицей).
const ST = [246, 240, 226], TR = [240, 234, 220], WH = [250, 249, 245], IR = [58, 60, 62], GL = [60, 74, 90];
const AR = (o, k) => { const w = (o.b - o.a) / 2, q = k * 2 - 1; return o.t - w + w * Math.sqrt(Math.max(0, 1 - q * q)) }, K = (i, n) => (1 - Math.cos(i / n * Math.PI)) / 2;
/** Стена от a до b с арочными проёмами O = [{a,b,s,t}], проёмы одного ряда не пересекаются. */
function wall(g, F, a, b, y0, y1, O, d, dep, N = 14) {
  const q = (s0, s1, v0, v1) => { if (s1 - s0 > .01 && v1 - v0 > .01) g.quad(F.p(s0, v0, d), F.p(s1, v0, d), F.p(s1, v1, d), F.p(s0, v1, d), ST, L.DRESS, [s0, v0, s1, v0, s1, v1, s0, v1]) }; let x = a;
  for (const o of O) { q(x, o.a, y0, y1); q(o.a, o.b, y0, o.s); const e = AR(o, 0), w = o.b - o.a, D1 = d - dep; for (const [s, k] of [[o.a, 1], [o.b, -1]]) { const p = [F.p(s, o.s, d), F.p(s, o.s, D1), F.p(s, e, D1), F.p(s, e, d)]; if (k < 0) p.reverse(); g.quad(...p, TR, L.DRESS, k > 0 ? [0, o.s, dep, o.s, dep, e, 0, e] : [0, e, dep, e, dep, o.s, 0, o.s]) }
    g.quad(F.p(o.a, o.s, d), F.p(o.b, o.s, d), F.p(o.b, o.s, D1), F.p(o.a, o.s, D1), TR, L.SAWN);
    for (let i = 0; i < N; i++) { const s0 = o.a + w * K(i, N), s1 = o.a + w * K(i + 1, N), v0 = AR(o, K(i, N)), v1 = AR(o, K(i + 1, N)); g.quad(F.p(s0, v0, d), F.p(s1, v1, d), F.p(s1, y1, d), F.p(s0, y1, d), ST, L.DRESS, [s0, v0, s1, v1, s1, y1, s0, y1]); g.quad(F.p(s0, v0, D1), F.p(s1, v1, D1), F.p(s1, v1, d), F.p(s0, v0, d), TR, L.SAWN) } x = o.b }
  q(x, b, y0, y1)
}
/** Обвод арки: каменная полоса шириной q, выступает на h. */
function band(g, F, o, d, q, h, N = 14) {
  const m = (o.a + o.b) / 2, w = (o.b - o.a) / 2, c = o.t - w, P = (i, r, e) => { const t = Math.PI * (1 - i / N); return F.p(m + Math.cos(t) * r, c + Math.sin(t) * r, e) }, D1 = d + h;
  for (let i = 0; i < N; i++) { g.quad(P(i, w, D1), P(i + 1, w, D1), P(i + 1, w + q, D1), P(i, w + q, D1), TR, L.SAWN, [i * .5, 0, i * .5 + .5, 0, i * .5 + .5, q, i * .5, q]); g.quad(P(i, w + q, D1), P(i + 1, w + q, D1), P(i + 1, w + q, d), P(i, w + q, d), TR, L.SAWN); g.quad(P(i, w, d), P(i + 1, w, d), P(i + 1, w, D1), P(i, w, D1), TR, L.SAWN) }
  for (const s of [o.a - q / 2, o.b + q / 2]) g.box(F.p(s, o.s, d + h / 2), F.t, F.n, q, c - o.s, h, TR, L.SAWN)
}
/** Окно с переплётом в арочном проёме на глубине d. */
function pane(g, F, o, d, seed) {
  const N = 10, w = o.b - o.a, m = (o.a + o.b) / 2; for (let i = 0; i < N; i++) { const s0 = o.a + w * K(i, N), s1 = o.a + w * K(i + 1, N), k0 = K(i, N), k1 = K(i + 1, N), H = o.t - o.s; g.quad(F.p(s0, o.s, d), F.p(s1, o.s, d), F.p(s1, AR(o, k1), d), F.p(s0, AR(o, k0), d), [hash(seed) * 255, 90, hash(seed) * 255], L.WIN, [k0, 0, k1, 0, k1, (AR(o, k1) - o.s) / H, k0, (AR(o, k0) - o.s) / H]) }
  g.box(F.p(m, o.s, d + .05), F.t, F.n, .07, o.t - o.s - .05, .06, WH, L.PAINT); const e = o.t - w / 2; for (let y = o.s + 1; y <= e + .05; y += (e - o.s) / Math.max(2, Math.round((e - o.s) / 1.1))) g.box(F.p(m, y - .03, d + .05), F.t, F.n, w, .06, .06, WH, L.PAINT, false)
}
function buildHurva() {
  const bi = D.bld.findIndex(b => b[12] === 'Hurva Synagogue' || b[13] === 'בית הכנסת החורבה'); if (bi < 0) return;
  const r = D.bld[bi][8].map(v => v / 10), g = new Geo(20000), P = [[r[0], r[1]], [r[2], r[3]], [r[4], r[5]], [r[6], r[7]]], mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  /* P0–P3 северная стена, P1–P2 южная. Восточная часть длинного участка занята залом, к западу от него ниже: вход и галереи. */
  const W = Math.hypot(P[2][0] - P[1][0], P[2][1] - P[1][1]), S = Math.hypot(P[3][0] - P[2][0], P[3][1] - P[2][1]), k = 1 - Math.min(1, S / W), A = mix(P[0], P[3], k), B = mix(P[1], P[2], k), base = 65.5 + 1.0, lo = base - 3, top = base + 16;
  const cx = (A[0] + B[0] + P[2][0] + P[3][0]) / 4, cz = (A[1] + B[1] + P[2][1] + P[3][1]) / 4, side = (a, b) => { const s = segF(a[0], a[1], b[0], b[1]), m = [(a[0] + b[0]) / 2 - cx, (a[1] + b[1]) / 2 - cz]; return { F: s.F.n[0] * m[0] + s.F.n[2] * m[1] > 0 ? s.F : s.B, l: s.l } };
  const SD = [side(P[3], A), side(B, P[2]), side(P[2], P[3]), side(A, B)];
  SD.forEach(({ F, l }, n) => {
    const m = l / 2, R = 6.5, west = n === 3, big = { a: m - R, b: m + R, s: west ? base + 10.8 : base + 1.1, t: base + 14.7 }, dep = 1.1; if (west) { const y = base + 11.4; big.s = y; big.a = m - 3; big.b = m + 3; big.t = y + 3.2 }
    wall(g, F, 0, l, lo, top, [big], 0, dep, 22); band(g, F, big, 0, .55, .12, 22);
    const up = west ? [{ a: m - 1, b: m + 1, s: base + 11.7, t: base + 14.1 }] : [{ a: m - 4.6, b: m - 2.7, s: base + 8, t: base + 11.6 }, { a: m - 1.15, b: m + 1.15, s: base + 8, t: base + 13 }, { a: m + 2.7, b: m + 4.6, s: base + 8, t: base + 11.6 }];
    const dn = west ? [] : [{ a: m - 4.4, b: m - 2.5, s: base + 2.4, t: base + 6.6 }, { a: m + 2.5, b: m + 4.4, s: base + 2.4, t: base + 6.6 }], mid = base + 7.3;
    if (!west) wall(g, F, big.a - .3, big.b + .3, big.s, mid, dn, -dep, .45, 10); wall(g, F, big.a - .3, big.b + .3, west ? big.s : mid, big.t, up, -dep, .45, 10);
    for (const o of [...dn, ...up]) { pane(g, F, o, -dep - .4, n * 7 + o.a); band(g, F, o, -dep, .22, .07, 10); g.box(F.p((o.a + o.b) / 2, o.s - .2, -dep + .08), F.t, F.n, o.b - o.a + .6, .2, .24, TR, L.SAWN, false) }
    if (!west) g.box(F.p(m, mid - .12, -dep + .08), F.t, F.n, R * 2, .28, .22, TR, L.SAWN, false);
    for (const s of [1.55, l - 1.55]) { g.box(F.p(s, lo, .12), F.t, F.n, 3.1, top - lo, .5, ST, L.DRESS); g.box(F.p(s, base + 7.2, .16), F.t, F.n, 3.3, .3, .66, TR, L.SAWN, false); if (!west) for (const y of [base + 3, base + 9.2]) { const o = { a: s - .42, b: s + .42, s: y, t: y + 2.3 }; pane(g, F, o, .39, s + y); band(g, F, o, .37, .16, .07, 8) } }
    if (!west) g.box(F.p(m, lo, .2), F.t, F.n, l + .8, base + .9 - lo, .7, TR, L.SAWN); g.box(F.p(m, top - .45, .22), F.t, F.n, l + 1.2, .3, .95, TR, L.SAWN, false); g.box(F.p(m, top - .15, .3), F.t, F.n, l + 1.5, .2, 1.2, TR, L.SAWN, false); g.box(F.p(m, top, -.1), F.t, F.n, l, .75, .35, ST, L.DRESS)
  });
  g.quad(...[A, B, P[2], P[3]].map(p => [p[0], top + .06, p[1]]), [236, 233, 226], L.ROOF); g.quad(...[P[3], P[2], B, A].map(p => [p[0], top + .05, p[1]]), [236, 233, 226], L.ROOF);
  // башенки на углах
  for (const p of [A, B, P[2], P[3]]) { const q = mix(p, [cx, cz], .095), F = SD[1].F; g.box([q[0], top, q[1]], F.t, F.n, 2.5, 2.3, 2.5, ST, L.DRESS); g.box([q[0], top + 2.3, q[1]], F.t, F.n, 2.9, .22, 2.9, TR, L.SAWN, false); g.lathe(q[0], top + 2.52, q[1], [[1.2, 0], [1.15, .35], [.9, .8], [.5, 1.12], [.06, 1.3], [.06, 1.75]], 14, WH, L.PLAST) }
  // барабан с двенадцатью окнами, балкон вокруг него, купол
  const Rd = 7.7, y = top; g.lathe(cx, y, cz, [[Rd + 1.5, 0], [Rd + 1.5, .55], [Rd, .55]], 36, TR, L.SAWN); for (let i = 0; i < 48; i++) { const a = i / 48 * 6.2832, x = cx + Math.cos(a) * (Rd + 1.4), z = cz + Math.sin(a) * (Rd + 1.4); g.cyl([x, y + .55, z], [x, y + 1.55, z], .022, IR, L.PAINT, 4) } for (const h of [1.55, 1.05]) g.lathe(cx, y + h, cz, [[Rd + 1.37, 0], [Rd + 1.44, 0], [Rd + 1.44, .05], [Rd + 1.37, .05]], 36, IR, L.PAINT);
  g.lathe(cx, y, cz, [[Rd, .5], [Rd, 3.1]], 48, ST, L.DRESS); g.lathe(cx, y, cz, [[Rd, 2.95], [Rd + .35, 3.05], [Rd + .35, 3.3], [Rd - .1, 3.3]], 48, TR, L.SAWN);
  for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * 6.2832, c = Math.cos(a), s = Math.sin(a), F = segF(cx + c * (Rd - .04) + s, cz + s * (Rd - .04) - c, cx + c * (Rd - .04) - s, cz + s * (Rd - .04) + c), f = F.F.n[0] * c + F.F.n[2] * s > 0 ? F.F : F.B, o = { a: .5, b: 1.5, s: y + .95, t: y + 2.75 }; pane(g, f, o, .06, i * 3); band(g, f, o, .02, .18, .1, 8) }
  const pr = []; for (let i = 0; i <= 16; i++) { const t = i / 16 * Math.PI / 2; pr.push([Math.cos(t) * (Rd - .1) + .001, 3.3 + Math.sin(t) * 6.1]) } g.lathe(cx, y, cz, pr, 48, [252, 250, 244], L.PAINT);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; let q = null; for (let j = 0; j <= 10; j++) { const t = j / 10 * 1.45, h = [cx + Math.cos(a) * Math.cos(t) * (Rd - .08), y + 3.3 + Math.sin(t) * 6.12, cz + Math.sin(a) * Math.cos(t) * (Rd - .08)]; if (q) g.cyl(q, h, .07, [252, 250, 244], L.PAINT, 5); q = h } }
  g.lathe(cx, y + 9.3, cz, [[.9, 0], [.9, .25], [.5, .35], [.45, .9], [.2, 1.2], [.05, 1.7]], 14, WH, L.PLAST);
  // западная часть со входом: ниже зала, три арки
  const H = base + 10.4, WS = [side(P[1], B), side(A, P[0]), side(P[0], P[1])]; { const mx = (P[0][0] + P[1][0] + A[0] + B[0]) / 4, mz = (P[0][1] + P[1][1] + A[1] + B[1]) / 4; WS.forEach((q, i) => { const e = [[P[1], B], [A, P[0]], [P[0], P[1]]][i], s = segF(e[0][0], e[0][1], e[1][0], e[1][1]), m = [(e[0][0] + e[1][0]) / 2 - mx, (e[0][1] + e[1][1]) / 2 - mz]; q.F = s.F.n[0] * m[0] + s.F.n[2] * m[1] > 0 ? s.F : s.B }) }
  WS.forEach(({ F, l }, n) => { const c = Math.max(1, Math.round(l / 4.4)), w = l / c, dn = [], up = []; for (let i = 0; i < c; i++) { const m = (i + .5) * w, p = F.p(m, 0, 1), gr = Math.max(base - 1.2, gy(p[0], p[2])); dn.push({ a: m - 1, b: m + 1, s: gr + (n === 2 && i === c >> 1 ? .1 : 1.4), t: gr + 4.4, dr: n === 2 && i === c >> 1 }); up.push({ a: m - .75, b: m + .75, s: base + 6.4, t: base + 9.2 }) }
    wall(g, F, 0, l, lo, base + 5.6, dn, 0, .45, 10); wall(g, F, 0, l, base + 5.6, H, up, 0, .45, 10); for (const o of [...dn, ...up]) { if (o.dr) { g.quad(F.p(o.a, o.s, -.4), F.p(o.b, o.s, -.4), F.p(o.b, o.t, -.4), F.p(o.a, o.t, -.4), [104, 72, 46], L.WOOD); g.box(F.p((o.a + o.b) / 2, o.s, -.36), F.t, F.n, .06, 2.9, .05, [60, 40, 26], L.WOOD) } else pane(g, F, o, -.4, n * 9 + o.a); band(g, F, o, 0, .24, .09, 10) }
    g.box(F.p(l / 2, base + 5.45, .06), F.t, F.n, l + .1, .26, .2, TR, L.SAWN, false); g.box(F.p(l / 2, H - .3, .14), F.t, F.n, l + .5, .3, .5, TR, L.SAWN, false); g.box(F.p(l / 2, H, -.15), F.t, F.n, l, .7, .3, ST, L.DRESS) });
  g.quad(...[P[0], P[1], B, A].map(p => [p[0], H + .05, p[1]]), [236, 233, 226], L.ROOF); g.quad(...[A, B, P[1], P[0]].map(p => [p[0], H + .04, p[1]]), [236, 233, 226], L.ROOF);
  console.log('Хурва: вершин', g.n, 'зал', S.toFixed(1), 'участок', W.toFixed(1)); addMesh(g)
}
return { buildHurva }
})();
// ---------- одежда и ткани
export const { garment, scarf, pile } = (() => {
// Одежда и ткани на вешалках: у вещей есть объём, рукава, складки и вышивка (рисунок даёт шейдер, материал CLOTH с uv от 50).
const hash = (a, b = 0, c = 0) => { const t = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return t - Math.floor(t) }, pick = (a, h) => a[Math.floor(h * a.length) % a.length];
const IRON = [90, 94, 94];
/** Труба из колец [x, высота, полуширина, полуглубина, v]; M(вдоль, поперёк, вверх) переводит в мир. */
function tube(g, M, rows, N, c, T, wob, sd) {
  const b = g.n, O = M(0, 0, 0), X = M(1, 0, 0), Z = M(0, 1, 0), t = [X[0] - O[0], X[2] - O[2]], n = [Z[0] - O[0], Z[2] - O[2]];
  for (const [x, y, w, d, v] of rows) for (let i = 0; i <= N; i++) { const a = Math.PI + i / N * Math.PI * 2, f = 1 + wob * (1 - v) * Math.sin(i * 2.4 + sd * 9), ca = Math.cos(a) * f, sa = -Math.sin(a) * f, p = M(x + ca * w, sa * d, y), q = i / N * 2, k = Math.hypot(ca * d, sa * w) || 1; g.v(p[0], p[1], p[2], (t[0] * ca * d + n[0] * sa * w) / k, .08, (t[1] * ca * d + n[1] * sa * w) / k, 50 + T * 10 + (q <= 1 ? q : 2 - q) * .98 + .01, v, c, L.CLOTH) }
  const flip = t[0] * n[1] - t[1] * n[0] > 0; for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < N; i++) { const p = b + r * (N + 1) + i, q = p + N + 1; if (flip) g.I.push(p, p + 1, q, p + 1, q + 1, q); else g.I.push(p, q, p + 1, p + 1, q, q + 1) }
}
const TEE = [[236, 236, 232], [36, 40, 52], [186, 44, 48], [52, 96, 160], [214, 178, 70], [70, 110, 84], [206, 206, 204]], THOBE = [[30, 28, 34], [84, 20, 34], [26, 40, 84], [226, 218, 200], [24, 66, 62], [70, 30, 74]], GAL = [[232, 226, 210], [150, 156, 168], [196, 172, 132], [96, 84, 74], [120, 134, 124]], DRESS = [[176, 52, 84], [36, 92, 130], [206, 120, 60], [90, 44, 104], [38, 116, 108], [196, 190, 176]];
const SC = [[176, 40, 60], [40, 78, 130], [226, 214, 188], [60, 120, 110], [204, 132, 56], [104, 56, 116], [40, 42, 54], [196, 78, 120], [120, 140, 90]];
/** Вещь на плечиках. top = высота перекладины. Возвращает полуширину. */
function garment(g, M0, top, sd) {
  const h = hash(sd, 1), s = .92 + hash(sd, 2) * .16, tw = (hash(sd, 3) - .5) * .5, ct = Math.cos(tw), st = Math.sin(tw), M = (a, b, y) => M0(a * ct - b * st, a * st + b * ct, y), T = h < .30 ? 0 : h < .62 ? 1 : h < .80 ? 2 : 5, c = pick([TEE, THOBE, GAL, 0, 0, DRESS][T], hash(sd, 4)), N = Q.mobile ? 6 : 8, y = top - .13, H = (T === 0 ? .66 : 1.08 + hash(sd, 5) * .22) * s, w = .215 * s, hem = T === 0 ? .225 : T === 5 ? .27 : .25, f = hash(sd, 6) * .04;
  tube(g, M, Q.mobile ? [[0, y, .055, .05, 1], [0, y - .07, w * .92, .06, .94], [0, y - .3 * s, w * .9, .085, .66], [0, y - H, hem, .09, 0]] : [[0, y + .01, .06, .055, 1], [0, y - .025, w * .55, .062, .975], [0, y - .07, w * .97, .06, .93], [0, y - .24 * s, w * .92, .09, .74], [0, y - H * .55, w * (T === 5 ? .82 : .95), .08, .45], [f, y - H, hem, .10, 0]], N, c, T, T === 0 ? .06 : .20, sd);
  const sl = (T === 0 ? .23 : .50) * s; for (const k of [-1, 1]) tube(g, M, Q.mobile ? [[k * w * .8, y - .06, .05, .05, .9], [k * (w + .10 + sl * .16), y - .08 - sl, T === 0 ? .075 : .095, .035, .35]] : [[k * w * .72, y - .055, .055, .055, .93], [k * (w + .05), y - .12, .07, .058, .8], [k * (w + .10 + sl * .16), y - .08 - sl, T === 0 ? .08 : .105, .04, .35]], Q.mobile ? 4 : 6, c, T, .05, sd + k);
  if (!Q.mobile) { g.cyl(M(-w * .7, 0, y - .02), M(0, 0, y + .06), .006, IRON, L.PAINT, 3); g.cyl(M(w * .7, 0, y - .02), M(0, 0, y + .06), .006, IRON, L.PAINT, 3) } g.cyl(M(0, 0, y + .04), M(0, 0, top + .01), .005, IRON, L.PAINT, 3); return w + .1
}
/** Платок, перекинутый через перекладину: волны, бахрома, рисунок пашмины или куфии. */
function scarf(g, M, top, sd, w = .17, len = 1) {
  const T = hash(sd, 11) < .24 ? 3 : 4, c = T === 3 ? [238, 236, 230] : pick(SC, hash(sd, 12)), nx = Q.mobile ? 3 : 5, ny = Q.mobile ? 2 : 4, l = (.75 + hash(sd, 13) * .5) * len, O = M(0, 0, 0), Z = M(0, 1, 0), n = [Z[0] - O[0], Z[2] - O[2]], ph = hash(sd, 14) * 6, sk = (hash(sd, 15) - .5) * .06;
  for (const side of [1, -1]) { const b = g.n, L_ = side > 0 ? l : l * (.7 + hash(sd, 16) * .25); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, a = u * 9.5 + ph, am = .012 + .026 * v, p = M((u - .5) * 2 * w * (.86 + .14 * v) + sk * v, side * (.018 + .02 * v) + Math.sin(a) * am, top - v * L_), dn = -Math.cos(a) * am * 9.5 / (2 * w), X = M(1, 0, 0), t = [X[0] - O[0], X[2] - O[2]], k = Math.hypot(1, dn) * side; g.v(p[0], p[1], p[2], (n[0] + t[0] * dn) / k, 0, (n[1] + t[1] * dn) / k, 50 + T * 10 + u * .98 + .01, 1 - v, c, L.CLOTH) } const X = M(1, 0, 0), fl = ((X[0] - O[0]) * n[1] - (X[2] - O[2]) * n[0] > 0) !== side > 0; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const p = b + j * (nx + 1) + i, q = p + nx + 1; if (fl) g.I.push(p, p + 1, q, p + 1, q + 1, q); else g.I.push(p, q, p + 1, p + 1, q, q + 1) } }
}
/** Стопка сложенных тканей: у каждой сгиб спереди, края лежат неровно. */
function pile(g, F, s, y, d, w, dep, n, sd) {
  for (let k = 0; k < n; k++) { const h = .045 + hash(sd, k, 21) * .025, c = pick(SC, hash(sd, k, 22)), o = (hash(sd, k, 23) - .5) * .05, e = (hash(sd, k, 24) - .5) * .05, W = w * (.92 + hash(sd, k, 25) * .1) / 2, a = s - W + o, b = s + W + o, D1 = d + dep / 2 + e, r = h / 2, T = 60 + 50, z = Q.mobile ? [[D1 - r, 0], [D1, r], [D1 - r, h]] : [[D1 - r, 0], [D1 - r * .3, r * .3], [D1, r], [D1 - r * .3, h - r * .3], [D1 - r, h]], back = d - dep / 2 + e;
    for (let i = 0; i < z.length - 1; i++) { const v = i / (z.length - 1); g.quad(F.p(a, y + z[i][1], z[i][0]), F.p(b, y + z[i][1], z[i][0]), F.p(b, y + z[i + 1][1], z[i + 1][0]), F.p(a, y + z[i + 1][1], z[i + 1][0]), c, L.CLOTH, [T, v, T + .98, v, T + .98, v + .2, T, v + .2]) }
    if (k === n - 1) g.quad(F.p(a, y + h, D1 - r), F.p(b, y + h, D1 - r), F.p(b, y + h, back), F.p(a, y + h, back), c, L.CLOTH, [T, 0, T + .98, 0, T + .98, 1, T, 1]);
    for (const [x, q] of [[a, 1], [b, -1]]) { const A = F.p(x, y, back), B = F.p(x, y, D1 - r), C = F.p(x, y + h, D1 - r), E = F.p(x, y + h, back), m = F.p(x, y + r, D1), cc = c.map(v => v * .8), uv = [41, 0, 41.1, 0, 41.1, .1, 41, .1]; if (q > 0) { g.quad(A, B, C, E, cc, L.CLOTH, uv); g.tri(B, m, C, cc, L.CLOTH, uv.slice(0, 6)) } else { g.quad(B, A, E, C, cc, L.CLOTH, uv); g.tri(m, B, C, cc, L.CLOTH, uv.slice(0, 6)) } }
    y += h * .94 } return y
}
return { garment, scarf, pile }
})();
// ---------- вечерний свет
export const { bakeGlow, syncGlow } = (() => {
// Вечерний свет: пятна под настоящими фонарями и перед витринами. Карта 1 м на точку лежит в свободном канале uLight.
let last = null;
function bakeGlow() {
  const C = D.city, w = C.w, h = C.h, t = performance.now(), A = new Float32Array(w * h), a = D.lightImg.d.data, H = D.height;
  const add = (x, z, R, s, k, f) => { // пятно радиусом R; дома заслоняют свет
    const X = x - C.x0, Z = z - C.z0, i0 = Math.max(0, Math.floor(X - R)), i1 = Math.min(w - 1, Math.ceil(X + R)), j0 = Math.max(0, Math.floor(Z - R)), j1 = Math.min(h - 1, Math.ceil(Z + R));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = i + .5 - X, dz = j + .5 - Z, d = Math.hypot(dx, dz); if (d >= R) continue; let v = s * Math.pow(1 + d * d / (k * k), -1.35) * (1 - (d / R) ** 4); if (f) v *= f(dx, dz); if (v < .004) continue; if (d > 3) { let b = 0; const n = Math.ceil(d / 1.6); for (let q = 1; q < n; q++) { const u = q / n; if (H[Math.floor(Z + dz * u) * w + Math.floor(X + dx * u)] > 6) { b++; if (b > 1) break } } if (b > 1) continue } A[j * w + i] += v } };
  for (const [x, z, r, m] of C.lamps) m ? add(x + Math.sin(r) * .3, z + Math.cos(r) * .3, 10, .62, 2.7) : add(x + Math.sin(r) * .9, z + Math.cos(r) * .9, 17, .85, 4.4);
  for (const e of D.glow || []) add(...e);
  // витрины: полоса света на тротуаре, у каждой лавки своя яркость
  let n = 0; D.bld.forEach((b, bi) => { if (b.skip) return; for (let i = 0; i < b[8].length / 2; i++) { if (+b[9][i] < 3) continue; const { F, l } = edgeFrame(b[8], i, b[11]); if (l < 2.8) continue; const m = Math.max(1, Math.round(l / 4.3)); for (let q = 0; q < m; q++) { const p = F.p((q + .5) * l / m, 0, .5), e = hash(bi * 7 + i, q, 3); if (e < .22 || SH.on && jewish(p[0], p[2])) continue; n++; add(p[0], p[2], 8, .22 + .34 * e, 2.1, (dx, dz) => dx * F.nx + dz * F.nz > -.9 ? 1 : 0) } } });
  for (let i = 0; i < A.length; i++) a[i * 4 + 3] = Math.min(255, 255 * (1 - Math.exp(-A[i] * 1.15))); U.uLight.value.needsUpdate = true; last = SH.on; console.log('вечерний свет: фонарей', C.lamps.length, 'витрин', n, Math.round(performance.now() - t), 'мс')
}
/** Шабат гасит еврейские витрины: карта считается заново только при смене. */
const syncGlow = () => { if (last !== null && last !== SH.on) bakeGlow() };
return { bakeGlow, syncGlow }
})();
