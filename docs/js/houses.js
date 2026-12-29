// Дома нового города: план фасада (одни и те же комнаты друг над другом), подъезды, балконы, жалюзи, башни. Вызывается из building() в city.js.
import { each, drain } from './net.js';
import { U } from './core.js';
import { edgeFrame } from './city.js';
import { SH, jewish } from './shabbat.js';
import { Q } from './core.js';
import { Geo } from './geo.js';
import { addMesh, segF } from './props.js';
import { THREE, D, gy, lerp, clamp } from './core.js';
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
// ---------- крыши
export const { tileRoofOn, flatRoofOn } = (() => {
const TT = [[255, 250, 244], [244, 226, 214], [255, 238, 224], [232, 214, 204]], GREY = [150, 152, 152], STEEL = [176, 178, 178], TW = [240, 240, 236], TB = [36, 36, 38], PV = [30, 40, 58];
const area2 = P => { let a = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) a += P[j][0] * P[i][1] - P[i][0] * P[j][1]; return a / 2 };
const inP = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c } return c };
/** Контур в метрах, по часовой стрелке на карте (внутренняя нормаль ребра = (-dz, dx)), без мелких и прямых изломов. */
function clean(ring, q = .25) { let P = []; for (let i = 0; i < ring.length; i += 2) P.push([ring[i] / 10, ring[i + 1] / 10]); if (area2(P) < 0) P.reverse(); for (let k = 0; k < P.length && P.length > 3;) { const a = P[(k + P.length - 1) % P.length], b = P[k], c = P[(k + 1) % P.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < q || Math.abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / l < .06) { P.splice(k, 1); k = 0 } else k++ } return P }
const line = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; return { dx, dz, nx: -dz, nz: dx } };
/** Скорость угла между рёбрами e и f, когда оба едут внутрь со скоростью 1. */
const speed = (e, f) => { const k = 1 + e.nx * f.nx + e.nz * f.nz; return k < 2e-4 ? null : [(e.nx + f.nx) / k, (e.nz + f.nz) / k] };
/** Контур, сдвинутый внутрь на d (наружу при d < 0). */
function inset(P, d) { const n = P.length, E = P.map((p, i) => line(p, P[(i + 1) % n])); return P.map((p, i) => { let v = speed(E[(i + n - 1) % n], E[i]) || [0, 0]; const m = Math.hypot(...v); if (m > 2.2) v = v.map(q => q * 2.2 / m); return [p[0] + v[0] * d, p[1] + v[1] * d] }) }
/** Вальмовая крыша над любым контуром: контур сжимается, каждое ребро оставляет за собой скат. Возвращает полосы скатов, рёбра и коньки или null. */
function hips(P0) {
  const n0 = P0.length, E = P0.map((p, i) => Object.assign(line(p, P0[(i + 1) % n0]), { o: p })), bands = [], ribs = []; let todo = [{ t: 0, V: P0.map((p, i) => ({ p, e: E[i] })) }], guard = 0;
  while (todo.length) {
    if (guard++ > 90) return null; let { t, V } = todo.pop();
    for (let i = 0, again = 0; i < V.length && V.length > 2 && again < 200; again++) { // нулевые рёбра и схлопнувшиеся языки
      const m = V.length, a = V[(i + m - 1) % m], b = V[i], c = V[(i + 1) % m], ab = Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]), bc = Math.hypot(c.p[0] - b.p[0], c.p[1] - b.p[1]);
      if (bc < 4e-3) { c.p = b.p; V.splice(i, 1); i = 0; continue }
      if (a.e.nx * b.e.nx + a.e.nz * b.e.nz < -.9998 && ab > 4e-3) { ribs.push([b.p, t, ab < bc ? a.p : c.p, t]); if (ab < bc) a.e = b.e; V.splice(i, 1); i = 0; continue } i++
    }
    if (V.length < 3 || Math.abs(area2(V.map(v => v.p))) < .02) { if (V.length === 2 || V.length > 2) { let b = 0, s = null; for (const u of V) for (const w of V) { const d = Math.hypot(u.p[0] - w.p[0], u.p[1] - w.p[1]); if (d > b) { b = d; s = [u.p, t, w.p, t] } } if (b > .3) ribs.push(s) } continue }
    const n = V.length, S = V.map((v, i) => speed(V[(i + n - 1) % n].e, v.e)); if (S.some(s => !s)) return null; const at = (i, d) => [V[i].p[0] + S[i][0] * d, V[i].p[1] + S[i][1] * d];
    let best = 1e9, sp = null; for (let i = 0; i < n; i++) { const j = (i + 1) % n, e = V[i].e, l = (V[j].p[0] - V[i].p[0]) * e.dx + (V[j].p[1] - V[i].p[1]) * e.dz, r = (S[j][0] - S[i][0]) * e.dx + (S[j][1] - S[i][1]) * e.dz; if (r < -1e-6) { const d = Math.max(0, -l / r); if (d < best) { best = d; sp = null } } }
    for (let i = 0; i < n; i++) { const a = V[(i + n - 1) % n].e, b = V[i].e; if (a.dx * b.dz - a.dz * b.dx > -1e-3) continue; // только вогнутые углы делят контур
      for (let j = 0; j < n; j++) { const k = (j + 1) % n; if (j === i || k === i) continue; const e = V[j].e, h = (V[i].p[0] - V[j].p[0]) * e.nx + (V[i].p[1] - V[j].p[1]) * e.nz, r = 1 - (S[i][0] * e.nx + S[i][1] * e.nz); if (h < -1e-3 || r < 1e-6) continue; const d = h / r; if (d >= best - 1e-6) continue; const p = at(i, d), u = at(j, d), w = at(k, d), s = (p[0] - u[0]) * e.dx + (p[1] - u[1]) * e.dz; if (s < -1e-3 || s > (w[0] - u[0]) * e.dx + (w[1] - u[1]) * e.dz + 1e-3) continue; best = d; sp = [i, j] } }
    if (best > 1e3) return null; const N = V.map((_, i) => at(i, best)); if (best > 1e-4) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = V[(i + n - 1) % n].e, b = V[i].e; bands.push([V[i].e, V[i].p, V[j].p, N[j], N[i], t, t + best]); const k = a.dx * b.dz - a.dz * b.dx; if (Math.abs(k) > .05) ribs.push([V[i].p, t, N[i], t + best, k < 0]) }
    const W = V.map((v, i) => ({ p: N[i], e: v.e })); t += best;
    if (sp) { const [i, j] = sp, p = N[i], A = [{ p, e: V[j].e }], B = [{ p, e: V[i].e }]; for (let q = (j + 1) % n; q !== i; q = (q + 1) % n) A.push(W[q]); for (let q = (i + 1) % n; ; q = (q + 1) % n) { B.push(W[q]); if (q === j) break } todo.push({ t, V: A }, { t, V: B }) } else todo.push({ t, V: W })
  }
  let s = 0; for (const b of bands) s += Math.abs(area2(b.slice(1, 5))); return Math.abs(s / area2(P0) - 1) < .015 ? { bands, ribs } : null
}
/** Черепичная крыша: скаты, свес с подшивкой и жёлобом, коньковая черепица, труба, нагреватель на южном скате. false, если контур не сошёлся. */
function tileRoofOn(g, ring, top, st, bi) {
  const P = clean(ring), O = inset(P, -.45), H = P.length > 2 && hips(O); if (!H) return false; const K = .52, SL = Math.hypot(1, K), c = pick(TT, hash(bi, 81)), Y = t => top + .02 + t * K, v = (p, t, d = 0) => [p[0], Y(t) + d, p[1]];
  for (const [e, a, b, d, f, t0, t1] of H.bands) { const u = p => (p[0] - e.o[0]) * e.dx + (p[1] - e.o[1]) * e.dz; const A = v(a, t0), B = v(b, t0), C = v(d, t1), F = v(f, t1), w = t0 * SL, z = t1 * SL, ab = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ab > .01) { if (Math.hypot(d[0] - f[0], d[1] - f[1]) < .01) g.tri(B, A, F, c, L.TILE, [u(b), w, u(a), w, u(f), z]); else g.quad(B, A, F, C, c, L.TILE, [u(b), w, u(a), w, u(f), z, u(d), z]) } else g.tri(A, F, C, c, L.TILE, [u(a), w, u(f), z, u(d), z]) }
  const n = O.length; for (let i = 0; i < n; i++) { const a = O[i], b = O[(i + 1) % n], p = P[i], q = P[(i + 1) % n], y = top - .14; g.quad([b[0], y, b[1]], [a[0], y, a[1]], v(a, 0), v(b, 0), [150, 122, 98], L.WOOD); if (g.lod) continue; g.quad([a[0], y, a[1]], [b[0], y, b[1]], [q[0], y, q[1]], [p[0], y, p[1]], [176, 150, 122], L.WOOD); const e = line(a, b), G = (s) => [s[0] - e.nx * .06, top - .05, s[1] - e.nz * .06]; g.cyl(G(a), G(b), .065, [198, 194, 184], L.PAINT, 6) }
  if (g.lod) return true;
  const rc = c.map(x => x * .86); for (const [a, s, b, t, valley] of H.ribs) if (!valley && Math.hypot(a[0] - b[0], a[1] - b[1]) > .25) g.cyl(v(a, s, .01), v(b, t, .01), .115, rc, L.TILE, 7);
  let big = null, south = null; for (const b of H.bands) { const l = Math.hypot(b[1][0] - b[2][0], b[1][1] - b[2][1]), m = Math.min(l, 9) * (b[6] - b[5]); if (!big || m > big.m) big = { m, b }; if (b[0].nz < -.45 && l > 3.4 && b[6] - b[5] > 2.4 && (!south || m > south.m)) south = { m, b } }
  const on = ([e, a, b, , , t0, t1], s, k) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = lerp(t0, t1, k); return { x: a[0] + e.dx * l * s + e.nx * (t - t0), z: a[1] + e.dz * l * s + e.nz * (t - t0), y: Y(t), e } };
  if (big && hash(bi, 82) < .6) { const q = on(big.b, .36 + hash(bi, 83) * .28, .72), X = [q.e.dx, 0, q.e.dz], Z = [q.e.nx, 0, q.e.nz]; g.box([q.x, q.y - .5, q.z], X, Z, .62, 1.75, .5, st.wallc, st.wall); g.box([q.x, q.y + 1.25, q.z], X, Z, .8, .1, .68, st.trim, L.SAWN, false); for (const s of [-.15, .15]) g.lathe(q.x + X[0] * s, q.y + 1.35, q.z + X[2] * s, [[.1, 0], [.09, .3], [.02, .3]], 8, [190, 112, 84], L.PLAST) }
  if (south && hash(bi, 84) < .7) { const [e] = south.b, q = on(south.b, .5, .42), k = 1 / SL, N = [-e.nx * K * k, k, -e.nz * K * k], U = [e.nx * k, K * k, e.nz * k], at = (s, h, d) => [q.x + e.dx * s + U[0] * h + N[0] * d, q.y + U[1] * h + N[1] * d, q.z + e.dz * s + U[2] * h + N[2] * d]; for (const s of [-.55, .55]) { g.quad(at(s + .5, -.95, .12), at(s - .5, -.95, .12), at(s - .5, .95, .12), at(s + .5, .95, .12), STEEL, L.PAINT); g.quad(at(s + .45, -.9, .13), at(s - .45, -.9, .13), at(s - .45, .9, .13), at(s + .45, .9, .13), PV, L.PAINT); g.quad(at(s + .5, -.95, 0), at(s - .5, -.95, 0), at(s - .5, -.95, .12), at(s + .5, -.95, .12), STEEL, L.PAINT) } g.cyl(at(-.65, 1.25, .34), at(.65, 1.25, .34), .27, TW, L.PAINT, 10); for (const s of [-1, 1]) { const m = at(s * .65, 1.25, .34); for (let i = 0; i < 8; i++) { const r = a => { const c = Math.cos(a / 8 * 6.2832) * .27, h = Math.sin(a / 8 * 6.2832) * .27; return [m[0] + U[0] * c + N[0] * h, m[1] + U[1] * c + N[1] * h, m[2] + U[2] * c + N[2] * h] }; s > 0 ? g.tri(m, r(i), r(i + 1), GREY, L.PAINT) : g.tri(m, r(i + 1), r(i), GREY, L.PAINT) } } }
  return true
}
/** Парапет: стена над кровлей с внутренней стороной и каменной крышкой. P обходит дом так, что кровля слева по ходу, если dir = 1. */
function parapet(g, P, top, h, w, st, skip, cap = 1) {
  const n = P.length, I = inset(P, w), O2 = cap && !g.lod ? inset(P, -.05) : P, I2 = cap && !g.lod ? inset(P, w + .05) : I, y = top + h, c = st.wallc, l = st.wall, v = (p, h) => [p[0], h, p[1]], hc = cap && !g.lod ? .09 : 0; let u = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = P[i], b = P[j], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (skip?.(a, b)) { u += len; continue } const uv = [u + len, top, u, top, u, y, u + len, y];
    g.quad(v(b, top), v(a, top), v(a, y), v(b, y), c, l, uv); g.quad(v(I[i], top - .12), v(I[j], top - .12), v(I[j], y), v(I[i], y), [242, 241, 237], L.PLAST);
    if (hc) { g.quad(v(O2[j], y), v(O2[i], y), v(O2[i], y + hc), v(O2[j], y + hc), st.trim, L.SAWN); g.quad(v(I2[i], y), v(I2[j], y), v(I2[j], y + hc), v(I2[i], y + hc), st.trim, L.SAWN); g.quad(v(I2[j], y), v(I2[i], y), v(O2[i], y), v(O2[j], y), st.trim, L.SAWN) }
    g.quad(v(O2[j], y + hc), v(O2[i], y + hc), v(I2[i], y + hc), v(I2[j], y + hc), st.trim, L.SAWN); u += len }
}
/** Вода и солнце: бак на подставке; бойлер с коллекторами лицом на юг. */
function tank(g, x, y, z, black, k = 1) { const r = .46 * k, h = 1.15 * k, c = black ? TB : TW; if (g.lod) { g.lathe(x, y, z, [[r, .15], [r, h], [.02, h + .2]], 6, c, L.PAINT); return } g.box([x, y, z], [1, 0, 0], [0, 0, 1], r * 1.9, .16, r * 1.9, [186, 180, 168], L.PLAST); const p = [[r * .96, .16], [r, .2]]; for (let i = 1; i < 5; i++) { const v = .16 + (h - .16) * i / 5; p.push([r, v - .03], [r * .95, v], [r, v + .03]) } p.push([r, h - .04], [r * .86, h + .08], [r * .4, h + .17], [r * .36, h + .23], [.01, h + .24]); g.lathe(x, y, z, p, 14, c, L.PAINT); g.cyl([x + r, y + .3, z], [x + r + .25, y + .3, z], .025, GREY, L.PAINT, 4); g.cyl([x + r + .25, y + .3, z], [x + r + .25, y, z], .025, GREY, L.PAINT, 4) }
function boiler(g, x, y, z, two) {
  const w = two ? 1 : .55, Q0 = (s, k, d = 0) => [x + s, y + .28 + k * 1.05 + d * .75, z + .75 - k * 1.25 + d * .65]; const q = (a, b, k0, k1, d, c) => g.quad(Q0(a, k0, d), Q0(b, k0, d), Q0(b, k1, d), Q0(a, k1, d), c, L.PAINT);
  if (g.lod) { q(-w, w, 0, 1, 0, PV); g.quad(Q0(w, 0), Q0(-w, 0), Q0(-w, 1), Q0(w, 1), GREY, L.PAINT); g.box([x, y + 1.15, z - .8], [1, 0, 0], [0, 0, 1], 1.2, .5, .5, TW, L.PAINT); return }
  for (const m of two ? [-.52, .52] : [0]) { q(m - .5, m + .5, 0, 1, .08, STEEL); q(m - .46, m + .46, .03, .97, .09, PV); for (let i = -2; i < 3; i++) q(m + i * .17 - .008, m + i * .17 + .008, .03, .97, .095, [74, 86, 104]); g.quad(Q0(m + .5, 0), Q0(m - .5, 0), Q0(m - .5, 1), Q0(m + .5, 1), GREY, L.PAINT); g.quad(Q0(m - .5, 0), Q0(m + .5, 0), Q0(m + .5, 0, .08), Q0(m - .5, 0, .08), STEEL, L.PAINT); for (const s of [-.5, .5]) { const A = [Q0(m + s, 0), Q0(m + s, 1), Q0(m + s, 1, .08), Q0(m + s, 0, .08)]; s > 0 ? g.quad(...A, STEEL, L.PAINT) : g.quad(A[1], A[0], A[3], A[2], STEEL, L.PAINT) } }
  const zt = z - .85, yt = y + 1.42; g.cyl([x - .62, yt, zt], [x + .62, yt, zt], .28, TW, L.PAINT, 12); for (const e of [-1, 1]) { g.disc([x + e * .62, yt, zt], [e, 0, 0], .28, [214, 214, 210], L.PAINT, 12); g.cyl([x + e * .5, y, zt - .22], [x + e * .5, yt - .1, zt - .2], .022, GREY, L.PAINT, 4); g.cyl([x + e * .5, y, zt + .24], [x + e * .5, yt - .1, zt + .2], .022, GREY, L.PAINT, 4); g.cyl([x + e * w * .9, y, z + .72], [x + e * w * .9, y + .3, z + .72], .022, GREY, L.PAINT, 4); g.cyl([x + e * .5, y + .5, zt + .24], [x + e * .5, y + .3, z + .72], .018, GREY, L.PAINT, 4) } g.cyl([x + .3, yt - .26, zt], [x + w * .8, y + .3, z + .7], .018, [120, 74, 50], L.PAINT, 4)
}
function dish(g, x, y, z, r, a, h) { const E = .72, ax = [Math.sin(a) * Math.cos(E), Math.sin(E), Math.cos(a) * Math.cos(E)], u = [Math.cos(a), 0, -Math.sin(a)], w = [-Math.sin(a) * Math.sin(E), Math.cos(E), -Math.cos(a) * Math.sin(E)], c = [x + ax[0] * .1, y + h, z + ax[2] * .1], p = (i, R, d) => { const q = i / 12 * 6.2832, C = Math.cos(q) * R, S = Math.sin(q) * R; return [0, 1, 2].map(k => c[k] + u[k] * C + w[k] * S + ax[k] * d) }, f = [222, 220, 214], b = [168, 168, 164]; g.cyl([x, y, z], [x, y + h, z], .025, GREY, L.PAINT, 5);
  for (let i = 0; i < 12; i++) { const A = p(i, r * .55, r * .08), B = p(i + 1, r * .55, r * .08), C = p(i + 1, r, r * .26), F = p(i, r, r * .26); g.tri(c, A, B, f, L.PAINT); g.quad(A, F, C, B, f, L.PAINT); g.tri(c, B, A, b, L.PAINT); g.quad(B, C, F, A, b, L.PAINT) } const e = p(9, r * .3, r * 1.15); g.cyl(p(9, r, r * .26), e, .014, GREY, L.PAINT, 4); g.cyl(e, p(9, r * .12, r * 1.0), .035, [90, 90, 92], L.PAINT, 5) }
function aerial(g, x, y, z, a, h) { const t = [Math.cos(a), 0, Math.sin(a)], n = [-t[2], 0, t[0]], P = (s, e, v) => [x + t[0] * s + n[0] * e, y + v, z + t[2] * s + n[2] * e]; g.cyl([x, y, z], P(0, 0, h), .022, GREY, L.PAINT, 4); g.cyl(P(-.7, 0, h - .1), P(.7, 0, h - .1), .012, STEEL, L.PAINT, 4); for (let i = 0; i < 7; i++) { const s = -.65 + i * .21, w = .42 - i * .035; g.cyl(P(s, -w, h - .1), P(s, w, h - .1), .007, STEEL, L.PAINT, 4) } }
function cooler(g, x, y, z, X, Z) { const P = (s, v, e) => [x + X[0] * s + Z[0] * e, y + v, z + X[2] * s + Z[2] * e], c = [218, 216, 208]; g.box([x, y + .1, z], X, Z, .86, .66, .34, c, L.PAINT, false); if (g.lod) return; for (const s of [-.3, .3]) g.box(P(s, 0, 0), X, Z, .06, .1, .4, GREY, L.PAINT); const m = [-.12, .43], k = X[0] * Z[2] - X[2] * Z[0] > 0 ? 1 : -1; for (let i = 0; i < 10; i++) { const q = j => { const a = j / 10 * 6.2832; return P(m[0] + Math.cos(a) * .26, m[1] + Math.sin(a) * .26, .176) }; k > 0 ? g.tri(P(...m, .176), q(i), q(i + 1), [52, 54, 56], L.PAINT) : g.tri(P(...m, .176), q(i + 1), q(i), [52, 54, 56], L.PAINT) } g.cyl(P(.36, .3, .1), P(.36, .02, .6), .02, [230, 230, 226], L.PAINT, 4) }
const LIN = [[236, 234, 228], [214, 224, 236], [196, 90, 84], [92, 120, 160], [232, 206, 150], [120, 150, 120], [60, 64, 78]];
function laundry(g, x, y, z, X, l, sd) { const P = (s, v) => [x + X[0] * s, y + v, z + X[2] * s]; for (const s of [-l / 2, l / 2]) { g.cyl(P(s, 0), P(s, 1.95), .025, GREY, L.PAINT, 4) } g.cyl(P(-l / 2, 1.85), P(l / 2, 1.83), .008, [210, 210, 206], L.PAINT, 4); let s = -l / 2 + .15; for (let i = 0; s < l / 2 - .5 && i < 9; i++) { const w = .4 + hash(sd, i) * .7, h = .5 + hash(sd, i, 2) * .8; if (s + w > l / 2 - .1) break; if (hash(sd, i, 3) < .85) { const c = pick(LIN, hash(sd, i, 4)); g.quad(P(s, 1.84 - h), P(s + w, 1.84 - h), P(s + w, 1.84), P(s, 1.84), c, L.CLOTH); g.quad(P(s + w, 1.84 - h), P(s, 1.84 - h), P(s, 1.84), P(s + w, 1.84), c, L.CLOTH) } s += w + .1 } }
function dome(g, x, y, z, r, c, k = .55) { const p = [[r, 0], [r, .16]], n = g.lod ? 3 : 7; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; p.push([Math.cos(a) * r * .95 + .001, .16 + Math.sin(a) * r * k]) } g.lathe(x, y, z, p, g.lod ? 8 : 22, c, L.PLAST) }
/** Плоская крыша: гидроизоляция, парапет и всё, что стоит на крышах Иерусалима. */
function flatRoofOn(g, b, bi, st, top, edgeSkip) {
  const [, , roof, , , , old, mt, ring, , holes] = b, P = clean(ring, .08); if (P.length < 3) return; const A = Math.abs(area2(P)), H = (k, i = 0) => hash(bi, 90 + k, i), church = st.s === 'church', tw = st.s === 'tower', md = st.s === 'modern' || st.s === 'hotel', HL = holes.map(h => clean(h, .08)).filter(h => h.length > 2);
  let ax = null, al = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > al) { al = l; ax = line(p, q) } }); const X = [ax.dx, 0, ax.dz], Z = [ax.nx, 0, ax.nz], o = P[0], W = (u, v) => [o[0] + ax.dx * u + ax.nx * v, o[1] + ax.dz * u + ax.nz * v], loc = p => [(p[0] - o[0]) * ax.dx + (p[1] - o[1]) * ax.dz, (p[0] - o[0]) * ax.nx + (p[1] - o[1]) * ax.nz];
  // кровля: побелка, бетон, рулонный битум (синева в цвете включает швы в шейдере)
  const k = H(0), col = old ? k < .3 ? [250, 248, 240] : k < .75 ? [230, 224, 210] : [214, 206, 190] : k < .38 ? [184, 187, 190] : k < .5 ? [156, 159, 163] : k < .8 ? [250, 250, 247] : [226, 221, 210], ph = mt || st.s === 'fort' ? 0 : tw ? 1.35 : church ? .5 : old ? .4 + H(1) * .55 : md ? .95 : .7 + H(1) * .2;
  { const y = top - (ph ? .02 : .1), V = [...P, ...HL.flat()], t = THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(...p)), HL.map(h => h.slice().reverse().map(p => new THREE.Vector2(...p)))), i0 = g.n, VV = [...P, ...HL.flatMap(h => h.slice().reverse())]; for (const p of VV) g.v(p[0], y, p[1], 0, 1, 0, ...loc(p), col, L.ROOF); for (const f of t) g.I.push(i0 + f[0], i0 + f[2], i0 + f[1]) }
  if (ph) { const w = A < 25 ? .14 : .22; parapet(g, P, top, ph, w, st, edgeSkip, !tw); for (const h of HL) parapet(g, h.slice().reverse(), top, Math.max(.8, ph), .2, st) }
  if (mt || church || st.s === 'fort' || A < 14) return;
  const y = top - .02, LP = P.map(loc), u0 = Math.min(...LP.map(p => p[0])), u1 = Math.max(...LP.map(p => p[0])), v0 = Math.min(...LP.map(p => p[1])), v1 = Math.max(...LP.map(p => p[1])), LH = HL.map(h => h.map(loc)), put = [];
  const fits = (u, v, a, d, m) => { a += m; d += m; for (const [s, e] of [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [0, 0], [-.5, -1], [.5, -1], [.5, 1], [-.5, 1]]) { if (!inP(LP, u + s * a, v + e * d) || LH.some(h => inP(h, u + s * a, v + e * d))) return false } for (const q of LP) if (Math.abs(q[0] - u) < a && Math.abs(q[1] - v) < d) return false; for (const q of put) if (Math.abs(q[0] - u) < q[2] + a && Math.abs(q[1] - v) < q[3] + d) return false; return true };
  const spot = (id, i, a, d, m = .35, tries = 10) => { for (let t = 0; t < tries; t++) { const u = lerp(u0, u1, H(id, i * 17 + t)), v = lerp(v0, v1, H(id + 40, i * 23 + t)); if (fits(u, v, a, d, m)) { put.push([u, v, a, d]); return W(u, v) } } return null };
  const rnd = r => Math.round(r), many = Q.mobile ? .6 : 1, wc = st.wallc, wl = st.wall;
  /** Надстройка: выход на крышу или комната. */
  const room = (id, i, w, d, h, kind) => { const p = spot(id, i, w / 2, d / 2, .7, 14); if (!p) return null; const [x, z] = p, f = (s, v, e) => [x + X[0] * s + Z[0] * e, y + v, z + X[2] * s + Z[2] * e]; g.box([x, y, z], X, Z, w, h, d, wc, wl, true, col, L.ROOF); g.box([x, y + h, z], X, Z, w + .24, .14, d + .24, st.trim, L.SAWN, false, col, L.ROOF); if (h > 2 && !g.lod) { const e = d / 2 + .02, q = (a, b, y0, y1, c, l, k = 0) => { const R = [f(a, y0, e + k), f(b, y0, e + k), f(b, y1, e + k), f(a, y1, e + k)]; g.quad(R[1], R[0], R[3], R[2], c, l) }; const dc = pick([[78, 104, 96], [120, 118, 112], [96, 74, 54], [70, 92, 116]], H(id + 3, i)), s = -w * .18; q(s - .52, s + .52, .02, 2.12, st.trim, L.SAWN); q(s - .43, s + .43, .02, 2.03, dc, L.PAINT, .012); q(s + .3, s + .36, .98, 1.04, STEEL, L.PAINT, .02); if (w > 3) { q(w * .22 - .45, w * .22 + .45, 1, 1.95, st.trim, L.SAWN); q(w * .22 - .38, w * .22 + .38, 1.07, 1.88, [60, 60, 40], L.GLASS, .012) } const B = (a, b, y0, y1, c, l, k) => g.quad(f(a, y0, -e - k), f(b, y0, -e - k), f(b, y1, -e - k), f(a, y1, -e - k), c, l); if (H(id + 4, i) < .7) { B(-.5, .5, .95, 1.95, st.trim, L.SAWN, 0); B(-.42, .42, 1.03, 1.87, [60, 60, 140], L.GLASS, .012) } } return p };
  if (tw) { room(1, 0, Math.min(9, (u1 - u0) * .4), Math.min(6, (v1 - v0) * .35), 3.4); for (let i = 0; i < 3; i++) { const p = spot(2, i, 1.3, 1.3, .8); if (p) { g.box([p[0], y, p[1]], X, Z, 2.5, 1.9, 2.5, STEEL, L.SHUT, true, GREY, L.PAINT); g.lathe(p[0], y + 1.9, p[1], [[.95, 0], [.95, .4], [.8, .4], [.75, .1], [.01, .1]], g.lod ? 8 : 18, GREY, L.PAINT) } } for (let i = 0; i < 6; i++) { const p = spot(3, i, .6, .6); if (p) cooler(g, p[0], y, p[1], X, Z) } return }
  if (old) {
    // крупные кровли в Старом городе сложены из многих домов: террасы и комнаты на разных уровнях
    const nb = Math.min(9, Math.floor(A / 75)); for (let i = 0; i < nb; i++) { const h = H(5, i), w = 3 + H(6, i) * (A > 300 ? 6 : 3), d = 2.8 + H(7, i) * (A > 300 ? 4 : 2), hh = h < .45 ? .35 + h : h < .6 ? 1.1 : 2.45 + (h - .6); const p = room(8, i, w, d, hh); if (p && H(9, i) < .4 && Math.min(w, d) > 2.8) dome(g, p[0], y + hh + .1, p[1], Math.min(w, d) * .4, col) }
    if (roof === 2 || H(10) < .3) { const r = Math.min(2.3, Math.max(1, Math.sqrt(A) * (.16 + H(11) * .1))), n = Math.max(1, Math.min(8, Math.floor(A / (r * r * 13)))); for (let i = 0; i < n; i++) { const p = spot(12, i, r, r, .25, 16); if (p) { g.box([p[0], y, p[1]], X, Z, r * 2.08, .14, r * 2.08, col, L.PLAST); dome(g, p[0], y + .12, p[1], r, [240, 236, 226], .5 + H(13) * .25) } } }
    const nt = Math.min(7, rnd(A / 42 * many + H(14))), blk = H(15); for (let i = 0; i < nt; i++) { const p = spot(16, i >> 1 << 1, .55, .55, .15, 6) || spot(17, i, .55, .55, .15); if (p) tank(g, p[0], y, p[1], H(18, i) < (blk < .5 ? .75 : .2), .85 + H(19, i) * .3) }
    const ns = Math.min(3, rnd(A / 120 * many + H(20) * .8)); for (let i = 0; i < ns; i++) { const p = spot(21, i, 1.25, 1.25, .2); if (p) boiler(g, p[0], y, p[1], H(22, i) < .5) }
  } else {
    const nh = Math.min(3, Math.max(A > 70 ? 1 : 0, Math.floor(A / 320))); for (let i = 0; i < nh; i++) room(8, i, 4.2 + H(6, i), 2.8, 2.5);
    if (st.s !== 'market') { const n = Math.min(16, rnd((A > 60 ? A / 38 : 1) * many)), a0 = H(23) * 1.5, X0 = P.map(p => p[0]), Z0 = P.map(p => p[1]), C = []; for (let z = Math.min(...Z0) + 1.6 + a0; z < Math.max(...Z0) - 1; z += 3.3) for (let x = Math.min(...X0) + 1.5 + a0; x < Math.max(...X0) - 1; x += 2.55) { const [u, v] = loc([x, z]); if (hash(x, z) > .2 && fits(u, v, 1.2, 1.2, .15)) C.push([x, z, u, v]) } const M = Math.min(C.length, rnd(n * 1.5)), f0 = Math.floor(H(41) * (C.length - M + 1)); /* ряд стоит кучно, но с пропусками */ for (let i = 0, k = 0; i < M && k < n; i++) { const [x, z, u, v] = C[A > 500 ? Math.floor(i * C.length / M) : f0 + i]; if (hash(z, x) < .25) continue; k++; put.push([u, v, 1.2, 1.2]); boiler(g, x, y, z, hash(x, z, 3) < .6) } }
    const nt = Math.min(3, rnd(A / 260 + H(14) * .7)); for (let i = 0; i < nt; i++) { const p = spot(17, i, .55, .55, .2); if (p) tank(g, p[0], y, p[1], H(18, i) < .25, 1.05) }
    const na = Math.min(6, rnd(A / (st.s === 'market' ? 60 : 130) + H(24) * .8)); for (let i = 0; i < na; i++) { const p = spot(25, i, .5, .5, .15); if (p) cooler(g, p[0], y, p[1], X, Z) }
  }
  if (g.lod) return;
  const nd = Math.min(old ? 6 : 3, rnd(A / (old ? 50 : 160) * many + H(26))); for (let i = 0; i < nd; i++) { const p = spot(27, i, .4, .4, .05); if (p) dish(g, p[0], y, p[1], .34 + H(28, i) * .2, -.15 + H(29, i) * .5, .55 + H(30, i) * .5) }
  if (H(31) < .5) { const p = spot(32, 0, .2, .2, .1); if (p) aerial(g, p[0], y, p[1], H(33) * 6, 2.2 + H(34) * 1.4) }
  const nl = st.s === 'market' ? 0 : Math.min(2, rnd(A / (old ? 90 : 300) * H(35) * 1.6)); for (let i = 0; i < nl; i++) { const l = 2.6 + H(36, i) * 1.8, p = spot(37, i, l / 2, .25, .2); if (p) laundry(g, p[0], y, p[1], X, l, bi * 3 + i) }
  const nv = Math.min(6, rnd(A / 55)); for (let i = 0; i < nv; i++) { const p = spot(38, i, .12, .12, .1); if (p) { const h = .35 + H(39, i) * .5; g.cyl([p[0], y, p[1]], [p[0], y + h, p[1]], .055, [206, 204, 196], L.PAINT, 6); g.lathe(p[0], y + h, p[1], [[.09, -.02], [.09, .03], [.01, .08]], 8, GREY, L.PAINT) } }
}
return { tileRoofOn, flatRoofOn }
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
function* bakeGlow() {
  const C = D.city, w = C.w, h = C.h, t = performance.now(), A = new Float32Array(w * h), a = D.lightImg.d.data, H = D.height;
  const add = (x, z, R, s, k, f) => { // пятно радиусом R; дома заслоняют свет
    const X = x - C.x0, Z = z - C.z0, i0 = Math.max(0, Math.floor(X - R)), i1 = Math.min(w - 1, Math.ceil(X + R)), j0 = Math.max(0, Math.floor(Z - R)), j1 = Math.min(h - 1, Math.ceil(Z + R));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = i + .5 - X, dz = j + .5 - Z, d = Math.hypot(dx, dz); if (d >= R) continue; let v = s * Math.pow(1 + d * d / (k * k), -1.35) * (1 - (d / R) ** 4); if (f) v *= f(dx, dz); if (v < .004) continue; if (d > 3) { let b = 0; const n = Math.ceil(d / 1.6); for (let q = 1; q < n; q++) { const u = q / n; if (H[Math.floor(Z + dz * u) * w + Math.floor(X + dx * u)] > 6) { b++; if (b > 1) break } } if (b > 1) continue } A[j * w + i] += v } };
  for (const [x, z, r, m] of C.lamps) { yield; m ? add(x + Math.sin(r) * .3, z + Math.cos(r) * .3, 10, .62, 2.7) : add(x + Math.sin(r) * .9, z + Math.cos(r) * .9, 17, .85, 4.4) }
  for (const e of D.glow || []) add(...e);
  // витрины: полоса света на тротуаре, у каждой лавки своя яркость
  let n = 0; yield* each(D.bld, (b, bi) => { if (b.skip) return; for (let i = 0; i < b[8].length / 2; i++) { if (+b[9][i] < 3) continue; const { F, l } = edgeFrame(b[8], i, b[11]); if (l < 2.8) continue; const m = Math.max(1, Math.round(l / 4.3)); for (let q = 0; q < m; q++) { const p = F.p((q + .5) * l / m, 0, .5), e = hash(bi * 7 + i, q, 3); if (e < .22 || SH.on && jewish(p[0], p[2])) continue; n++; add(p[0], p[2], 8, .22 + .34 * e, 2.1, (dx, dz) => dx * F.nx + dz * F.nz > -.9 ? 1 : 0) } } });
  yield; for (let i = 0; i < A.length; i++) a[i * 4 + 3] = Math.min(255, 255 * (1 - Math.exp(-A[i] * 1.15))); U.uLight.value.needsUpdate = true; last = SH.on; console.log('вечерний свет: фонарей', C.lamps.length, 'витрин', n, Math.round(performance.now() - t), 'мс')
}
/** Шабат гасит еврейские витрины: карта считается заново только при смене. */
const syncGlow = () => { if (last !== null && last !== SH.on) drain(bakeGlow()) };
return { bakeGlow, syncGlow }
})();
