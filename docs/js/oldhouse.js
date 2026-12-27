// Мелочи на стенах домов Старого города, как на снимках улиц: водостоки, кабели, счётчики, кондиционеры, эркеры, козырьки и фонари у дверей.
import { gy, lerp } from './core.js';
import { Geo, L } from './geo.js';
import { hash, pick } from './city.js';
const IRON = [58, 64, 62], TRIM = [246, 243, 236], CAB = [38, 37, 36], PIPE = [[150, 152, 148], [118, 92, 70], [84, 108, 96], [196, 192, 182]], WOODC = [[112, 78, 50], [84, 60, 42], [74, 98, 92], [132, 98, 64]], TIN = [[60, 104, 84], [70, 104, 136], [150, 156, 154], [122, 60, 44]];
/** Квартал по месту: a армянский, j еврейский, c христианский, m мусульманский. */
export const quarter = (x, z) => x > 300 && z < -8 ? 'm' : x < 300 && z < 20 ? 'c' : x < 262 ? 'a' : 'j';
/** Эркер: закрытый деревянный или каменный балкон на кронштейнах. */
function oriel(g, F, s, y, h, wood) {
  const w = 1.0, d = .62, H = 2.35, c = wood ? pick(WOODC, h) : [236, 230, 218], l = wood ? L.WOOD : L.DRESS, wood2 = c.map(v => v * .8), B = (u, v, e, a, b, q, cc = c, ll = l) => g.box(F.p(s + u, y + v, e), F.t, F.n, a, b, q, cc, ll, false);
  for (const u of [-w + .15, 0, w - .15]) { B(u, -.34, .16, .16, .34, .32, TRIM, L.SAWN); B(u, -.17, .36, .16, .17, .3, TRIM, L.SAWN) }
  B(0, 0, d / 2, w * 2, .9, d); B(0, H - .3, d / 2, w * 2, .3, d); B(0, H, d / 2 + .06, w * 2 + .24, .09, d + .22, wood ? wood2 : TRIM, wood ? L.WOOD : L.SAWN);
  for (const u of [-w + .05, -w / 3, w / 3, w - .05]) B(u, .9, d - .05, .1, H - 1.2, .1, wood2); for (const u of [-w + .05, w - .05]) B(u, .9, .05, .1, H - 1.2, .1, wood2);
  g.quad(F.p(s - w + .08, y + .9, d - .07), F.p(s + w - .08, y + .9, d - .07), F.p(s + w - .08, y + H - .3, d - .07), F.p(s - w + .08, y + H - .3, d - .07), [h * 80, 60, h * 255], L.GLASS);
  for (const [u, k] of [[-w + .06, 1], [w - .06, -1]]) { const a = F.p(s + u, y + .9, k > 0 ? 0 : d - .06), b = F.p(s + u, y + .9, k > 0 ? d - .06 : 0); g.quad(a, b, [b[0], b[1] + H - 1.2, b[2]], [a[0], a[1] + H - 1.2, a[2]], [h * 80, 60, h * 255], L.GLASS) }
  if (wood) for (let k = 0; k < 6; k++) B(0, .98 + k * .19, d - .035, w * 2 - .12, .035, .025, wood2, L.PAINT)
}
/** Эмалевая табличка с номером дома. */
const SEG = [119, 36, 93, 109, 46, 107, 123, 37, 127, 111];
function plate(g, F, s, y, n, blue) {
  const bg = blue ? [36, 70, 128] : [238, 236, 228], fg = blue ? [240, 240, 236] : [30, 44, 84], d = String(n), w = .075 * d.length + .05; g.box(F.p(s, y, .012), F.t, F.n, w, .15, .02, bg, L.PAINT, false);
  [...d].forEach((c, i) => { const m = SEG[+c], x = s - (d.length - 1) * .0375 + i * .075, q = (a, b, u, v) => g.quad(F.p(x + a, y + .03 + u, .025), F.p(x + b, y + .03 + u, .025), F.p(x + b, y + .03 + v, .025), F.p(x + a, y + .03 + v, .025), fg, L.PAINT); [[-.022, .022, .08, .092], [-.024, -.012, .044, .09], [.012, .024, .044, .09], [-.022, .022, .04, .052], [-.024, -.012, 0, .048], [.012, .024, 0, .048], [-.022, .022, -.004, .008]].forEach((k, b) => { if (m >> b & 1) q(...k) }) })
}
/** Блок кондиционера на кронштейнах с трубкой в стену. */
function acUnit(g, F, s, y) { g.box(F.p(s, y, .28), F.t, F.n, .82, .56, .3, [214, 212, 205], L.PAINT, false); g.quad(F.p(s - .34, y + .06, .435), F.p(s + .14, y + .06, .435), F.p(s + .14, y + .5, .435), F.p(s - .34, y + .5, .435), [74, 76, 76], L.SHUT); for (const u of [-.3, .3]) g.box(F.p(s + u, y - .05, .2), F.t, F.n, .04, .05, .42, IRON, L.PAINT, false); g.cyl(F.p(s + .38, y + .3, .2), F.p(s + .46, y + .75, .03), .022, [226, 224, 218], L.PAINT, 4) }
export function oldFacade(g, F, l, st, bi, i, f, ref, top, ops, up) {
  const H = k => hash(bi, i, k), G = s => { const p = F.p(s, 0, .3); return gy(p[0], p[2]) }, m = F.p(l / 2, 0), q = quarter(m[0], m[2]), free = (s, w, y0, y1) => ops.every(o => o.b < s - w || o.a > s + w || o.t < y0 || o.s > y1);
  if (l > 2 && H(41) < .42) { const s = H(42) < .5 ? .2 : l - .2, y = G(s), c = pick(PIPE, H(43)); if (free(s, .1, y, top)) { g.cyl(F.p(s, y + .12, .075), F.p(s, top - .12, .075), .045, c, L.PAINT, 6); for (let h = y + 1; h < top - .3; h += 1.9) g.box(F.p(s, h, .05), F.t, F.n, .14, .05, .12, c.map(v => v * .8), L.PAINT, false); g.box(F.p(s, top - .22, .09), F.t, F.n, .22, .2, .2, c, L.PAINT, false); g.cyl(F.p(s, y + .13, .075), F.p(s, y + .05, .2), .045, c, L.PAINT, 6) } }
  if (f >= 2 && st.gate !== 0) {
    // кабели тянутся вдоль стены выше дверей
    const n = Math.max(1, Math.round(l / 2.2)), hc = 3.18; if (H(44) < .72) for (let c = 0; c < 1 + (H(45) * 2.6 | 0); c++) { let p = null; for (let k = 0; k <= n; k++) { const s = l * k / n, a = F.p(s, G(s) + hc + c * .07 + (k % n ? (hash(bi, i, k * 7 + c) - .5) * .08 : 0), .03 + c * .012); if (p) { const mid = [(p[0] + a[0]) / 2, (p[1] + a[1]) / 2 - .035 - c * .012, (p[2] + a[2]) / 2]; g.cyl(p, mid, .011, CAB, L.PAINT, 3); g.cyl(mid, a, .011, CAB, L.PAINT, 3) } p = a } }
    // счётчики и щитки
    if (l > 3 && H(46) < .24) { const s = .5 + H(47) * (l - 1), y = G(s) + 1.35; if (free(s, .95, y - .3, y + 1)) { const c = H(48) < .5 ? [198, 198, 192] : [150, 158, 152], n2 = 1 + (H(49) * 2.4 | 0); for (let k = 0; k < n2; k++) { const u = s + (k - (n2 - 1) / 2) * .42; g.box(F.p(u, y, .08), F.t, F.n, .36, .5, .16, c, L.PAINT, false); g.quad(F.p(u - .1, y + .24, .165), F.p(u + .1, y + .24, .165), F.p(u + .1, y + .4, .165), F.p(u - .1, y + .4, .165), [44, 50, 52], L.PAINT); g.cyl(F.p(u, y + .5, .05), F.p(u, y + 1.8, .035), .016, CAB, L.PAINT, 4) } } }
    // над дверями козырёк или фонарь, рядом табличка с номером
    for (const o of ops) if (o.k === 'door') { const c = (o.a + o.b) / 2, h = hash(o.h, bi, 3), w = o.b - o.a; if (o.b + .5 < l) { const s = o.b + .32, y = o.s + 1.75; plate(g, F, s, y, 1 + (hash(bi, o.h, 9) * 88 | 0), h < .5) }
      if (h < .2) { const t = pick(TIN, o.h * 3.3 % 1), y = o.t + .3, e = .85; const a = [F.p(o.a - .3, y + .28, .02), F.p(o.b + .3, y + .28, .02), F.p(o.b + .3, y, e), F.p(o.a - .3, y, e)]; g.quad(a[3], a[2], a[1], a[0], t, L.SHUT); g.quad(a[0], a[1], a[2], a[3], t.map(v => v * .7), L.PAINT); g.cyl(a[3], a[2], .02, t, L.PAINT, 4); for (const s of [o.a - .28, o.b + .28]) g.cyl(F.p(s, y - .35, .02), F.p(s, y, e), .015, IRON, L.PAINT, 4) }
      else if (h < .55) { const y = o.t + .42, p = F.p(c, y, .3); g.cyl(F.p(c, y + .22, 0), F.p(c, y + .22, .3), .014, IRON, L.PAINT, 4); g.cyl(F.p(c, y + .22, .3), F.p(c, y + .08, .3), .008, IRON, L.PAINT, 3); g.lathe(p[0], y - .2, p[2], [[.05, 0], [.1, .22], [.02, .32]], 6, [214, 206, 180], L.PAINT); g.lathe(p[0], y - .23, p[2], [[.02, 0], [.065, .03]], 6, IRON, L.PAINT) } }
  }
  // верхние этажи: эркеры и кондиционеры
  if (up && l > 3.2) { let used = 9e9; if (H(50) < (q === 'm' ? .2 : q === 'c' ? .12 : .05) && f >= 2) { const w = up.ops.filter(o => o.k === 'win' && o.a > 1 && o.b < l - 1), o = w[H(51) * w.length | 0]; if (o && up.yb - up.ya > 2.9) { used = (o.a + o.b) / 2; oriel(g, F, used, up.ya + .1, H(52), H(53) < .75) } }
    for (const o of up.ops) if (o.k === 'win' && Math.abs((o.a + o.b) / 2 - used) > 1.8 && hash(o.h, bi, 5) < .13 && o.b + 1.1 < l && up.ops.every(v => v === o || v.a > o.b + 1.05 || v.b < o.a)) acUnit(g, F, o.b + .58, o.s + .1) }
}
