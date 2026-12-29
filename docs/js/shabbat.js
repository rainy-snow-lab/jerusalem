// Шаббат и вечерний рынок: что закрыто, где железные шторы, чьи улицы живут по еврейскому календарю.
// Сетка города не пересобирается: у вершин стоит метка (Geo.cl, W в geo.js), шейдер прячет лишнее по uVis.
import { gy } from './core.js';
import { L, W, uVis, photo, sign } from './geo.js';
/** on: сейчас шаббат, night: вечер, bars: вечер на рынке, когда вместо лавок бары. */
export const SH = { on: false, night: false, bars: false, f: [] };
export function setShabbat(on, k) {
  SH.on = !!on; SH.night = k === 'night'; SH.bars = SH.night && !SH.on; const dusk = k === 'gold' || SH.night, v = uVis.value;
  v[W.OPEN] = on ? 0 : 1; v[W.SHUT] = on ? 1 : 0; v[W.MOPEN] = on || SH.night ? 0 : 1; v[W.MSHUT] = 1 - v[W.MOPEN]; v[W.CAND] = on && dusk ? 1 : 0; v[W.BAR] = SH.bars ? 1 : 0; for (const f of SH.f) f(SH)
}
const inPoly = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c };
const CHR = [-14, -16, -130, -130, -178, -165, -172, -300, -32, -362, 40, -432, 120, -482, 190, -512, 268, -490, 300, -484, 303, -22, 0, -22];
/** Закрываются ли здесь лавки на шаббат. Христианский, Мусульманский и Армянский кварталы, улица Давида и улицы за Дамасскими воротами торгуют как обычно. */
export function jewish(x, z) {
  if (inPoly(CHR, x, z)) return false; if (x > -20 && z > -30 && z < 2 && x < 530) return false; if (x > 300 && z < 2) return x > 530 && z > -40; if (z < -470 && x > 70) return false;
  if (x > -20 && z >= 2 && z < 420) return x > 220; return !(x > 300 && z >= 420)
}
/** Рынок Махане-Иегуда: и крытые ряды, и открытая улица. */
export const mahane = (x, z) => x > -1475 && x < -1384 && z > -1003 && z < -797;
const COL = [[150, 152, 150], [186, 184, 176], [120, 126, 128], [168, 160, 146], [96, 112, 128], [132, 120, 104], [84, 104, 96]], h_ = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s) };
/** Рисунки на шторах рынка: сколько их и имена участков в слоях фотографий. */
export const ART = { n: 0, name: i => 'sh' + i };
/** Спущенная железная штора: полотно, направляющие, нижняя планка с замком; на рынке у многих нарисован портрет. */
export function shutter(g, F, a, b, y, T, d, seed, mk, cl) {
  const w = b - a, c = COL[Math.floor(h_(seed, 3) * COL.length)], m = (a + b) / 2, h = T - y; if (w < .5 || h < 1) return;
  g.as(cl ?? (mk ? W.MSHUT : W.SHUT), () => {
    const art = mk && ART.n && w > 1.9 && h_(seed, 5) < .62 ? ART.name(Math.floor(h_(seed, 7) * ART.n)) : null;
    if (g.lod) { art ? g.quad(F.p(a, y, d), F.p(b, y, d), F.p(b, T, d), F.p(a, T, d), [190, 190, 190], ...photo(art, 0, 0, 1, 1, true)) : g.quad(F.p(a, y, d), F.p(b, y, d), F.p(b, T, d), F.p(a, T, d), c, L.PAINT); return }
    if (art) g.quad(F.p(a, y, d), F.p(b, y, d), F.p(b, T, d), F.p(a, T, d), [190, 190, 190], ...photo(art, 0, 0, 1, 1, true)); else g.quad(F.p(a, y, d), F.p(b, y, d), F.p(b, T, d), F.p(a, T, d), c, L.SHUT, [0, 0, w, 0, w, h, 0, h]);
    const k = c.map(v => v * .62); for (const s of [a + .035, b - .035]) g.box(F.p(s, y, d + .03), F.t, F.n, .07, h, .06, k, L.PAINT); g.box(F.p(m, y, d + .025), F.t, F.n, w - .14, .09, .05, k, L.PAINT, false);
    g.box(F.p(m + (h_(seed, 9) - .5) * w * .5, y + .09, d + .045), F.t, F.n, .09, .11, .05, [196, 168, 92], L.PAINT, false); g.box(F.p(m, T - .02, d + .1), F.t, F.n, w, .2, .22, k, L.PAINT, false);
    if (!mk && h_(seed, 11) < .22 && w > 1.4) { const u = sign('סגור לשבת', 'שבת שלום'), x = a + .35 + h_(seed, 13) * (w - 1.1), Y = y + 1.25, e = d + .012; g.quad(F.p(x, Y, e), F.p(x + .42, Y, e), F.p(x + .42, Y + .15, e), F.p(x, Y + .15, e), [244, 242, 232], L.SIGN, [u[0], u[1], u[2], u[1], u[2], u[3], u[0], u[3]]) }
  })
}
/** Пара субботних свечей на подоконнике: s по фасаду, y подоконник, d глубина. */
export function candles(g, F, s, y, d, seed) {
  g.as(W.CAND, () => {
    const n = h_(seed, 21) < .75 ? 2 : 3 + Math.floor(h_(seed, 22) * 3), st = .11, S = [206, 208, 214]; g.box(F.p(s, y, d), F.t, F.n, st * n + .06, .012, .11, S, L.PAINT, false);
    for (let i = 0; i < n; i++) { const x = s + (i - (n - 1) / 2) * st, q = (dx, h, dz) => F.p(x + dx, y + h, d + dz); g.cyl(q(0, .01, 0), q(0, .09, 0), .012, S, L.PAINT, 4); g.cyl(q(0, .09, 0), q(0, .19, 0), .011, [250, 244, 226], L.PLAST, 4); for (const [u, v] of [[.017, 0], [0, .017]]) { const A = q(-u, .205, -v), B = q(u, .205, v), C = q(0, .27, 0), E = q(0, .192, 0); g.quad(E, B, C, A, [255, 208, 118], L.EMIS); g.quad(E, A, C, B, [255, 208, 118], L.EMIS) } }
    // тёплый отсвет на стекле за свечами
    const w = st * n / 2 + .16, p = (a, b) => F.p(s + a * w, y + .02 + b * .42, d - .055); g.quad(p(-1, 0), p(1, 0), p(.62, 1), p(-.62, 1), [96, 58, 24], L.EMIS)
  })
}
export const shopY = (F, a, b) => { const p = F.p(a, 0, .4), q = F.p(b, 0, .4); return (gy(p[0], p[2]) + gy(q[0], q[2])) / 2 };
