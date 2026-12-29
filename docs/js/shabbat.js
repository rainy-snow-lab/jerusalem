// Шаббат и вечерний рынок: что закрыто, где железные шторы, чьи улицы живут по еврейскому календарю.
// Сетка города не пересобирается: у вершин стоит метка (Geo.cl, W в geo.js), шейдер прячет лишнее по uVis.
import { gy, Q } from './core.js';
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
    const art = mk && ART.n && w > 1.9 && h_(seed, 5) < .62 ? ART.name(((Math.floor(F.p(m, 0)[0] / 3.6) * 3 + Math.floor(F.p(m, 0)[2] / 3.6) * 5) % ART.n + ART.n) % ART.n) : null;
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
  })
}
export const shopY = (F, a, b) => { const p = F.p(a, 0, .4), q = F.p(b, 0, .4); return (gy(p[0], p[2]) + gy(q[0], q[2])) / 2 };
/** Лавки, которые вечером становятся барами: место и поворот стойки. Заполняет город, гостей ставит people.js. */
export const BARS = new Map();
export function addBar(F, a, b, seed) { const m = (a + b) / 2, w = Math.min(b - a, 4), p = s => { const q = F.p(m + s, 0, 1.62); return [q[0], q[2]] }; BARS.set(seed, { p: [p(-w * .32), p(w * .02), p(w * .36)], h: Math.atan2(-F.n[0], -F.n[2]) }) }
const BOT = [[34, 74, 40], [96, 52, 22], [188, 204, 200], [120, 26, 30], [212, 160, 60], [40, 62, 110]], NEON = [[255, 92, 132], [96, 214, 255], [255, 178, 70], [146, 255, 158]], NAMES = [['בירה מהחבית', 'BAR'], ['יין · ערק · בירה', 'Mahane Yehuda'], ['צ׳ייסר?', 'לחיים!'], ['הבר של השוק', 'Open late']];
/** Бар вместо прилавка: стойка с подсветкой, краны, бутылки и стаканы, гирлянда, светящаяся вывеска. */
export function bar(g, F, a, b, y, T, seed) {
  g.as(W.BAR, () => {
    const m = (a + b) / 2, w = Math.min(b - a - .1, 4), A = m - w / 2, B = m + w / 2, wood = [[120, 82, 50], [92, 62, 42], [150, 110, 72]][Math.floor(h_(seed, 51) * 3)], c = NEON[Math.floor(h_(seed, 52) * 4)], q = F.p(m, 0, .9), y0 = Math.max(y, gy(q[0], q[2])), Y = y0 + 1.06, dim = c.map(v => v * .55);
    g.box(F.p(m, y0 - .1, .86), F.t, F.n, w, 1.14, .42, wood, L.WOOD); g.box(F.p(m, Y - .02, .9), F.t, F.n, w + .1, .05, .62, [70, 46, 32], L.WOOD, false); g.box(F.p(m, Y - .075, 1.09), F.t, F.n, w - .1, .022, .02, c, L.EMIS, false); g.cyl(F.p(A + .1, y0 + .2, 1.2), F.p(B - .1, y0 + .2, 1.2), .018, [196, 160, 92], L.PAINT, 6);
    // задняя стенка: доски, полки с бутылками, тёплый свет под каждой полкой
    const bd = -.13, tint = c.map((v, i) => (v * .35 + [255, 196, 120][i] * .65) * .62), st = Q.mobile ? .16 : .105; g.quad(F.p(a, y, bd), F.p(b, y, bd), F.p(b, T, bd), F.p(a, T, bd), wood.map(v => v * .8), L.WOOD, [0, 0, b - a, 0, b - a, T - y, 0, T - y]);
    for (let r = 0; r < 3; r++) { const sy = y + 1.12 + r * .44; if (sy + .4 > T) break; g.box(F.p(m, sy, bd + .09), F.t, F.n, b - a - .2, .03, .17, [58, 40, 28], L.WOOD, false); g.box(F.p(m, sy + .385, bd + .02), F.t, F.n, b - a - .24, .016, .016, tint.map(v => Math.min(255, v * 1.7)), L.EMIS, false); g.quad(F.p(a + .12, sy + .06, bd + .004), F.p(b - .12, sy + .06, bd + .004), F.p(b - .12, sy + .39, bd + .004), F.p(a + .12, sy + .39, bd + .004), tint.map(v => v * .55), L.EMIS);
      for (let s = a + .2, i = 0; s < b - .2; s += st * (.8 + h_(seed, r * 50 + i) * .7), i++) { const k = h_(seed + r, i + 200), p = F.p(s, sy + .03, bd + .1), H = .2 + h_(seed + r, i + 260) * .08; g.lathe(p[0], p[1], p[2], [[.033, 0], [.034, H * .62], [.013, H * .8], [.013, H], [0, H]], 6, BOT[Math.floor(k * 5.99)], L.PAINT) } }
    // краны с пивом и бутылки
    const t = A + w * (.25 + h_(seed, 53) * .5); g.cyl(F.p(t - .2, Y + .38, .84), F.p(t + .2, Y + .38, .84), .035, [206, 208, 212], L.PAINT, 8); for (const s of [-.15, .15]) g.cyl(F.p(t + s, Y + .02, .84), F.p(t + s, Y + .38, .84), .022, [206, 208, 212], L.PAINT, 6); for (const [i, s] of [-.13, 0, .13].entries()) { g.cyl(F.p(t + s, Y + .36, .9), F.p(t + s, Y + .28, .95), .01, [206, 208, 212], L.PAINT, 5); g.box(F.p(t + s, Y + .41, .86), F.t, F.n, .035, .16, .03, NEON[i], L.PAINT) }
    for (let i = 0, n = Math.floor(w * 4.5); i < n; i++) { const s = A + .12 + (i + h_(seed, i + 60) * .6) * (w - .3) / n, k = h_(seed, i + 90); if (Math.abs(s - t) < .3) continue; const p = F.p(s, Y + .03, .78 + h_(seed, i + 120) * .2); if (k < .55) g.lathe(p[0], p[1], p[2], [[.036, 0], [.038, .17], [.014, .24], [.014, .30], [0, .30]], 7, BOT[Math.floor(k * 10.9)], L.PAINT); else if (k < .85) { g.lathe(p[0], p[1], p[2], [[.03, 0], [.038, .13]], 7, [236, 170, 48], L.PAINT); g.lathe(p[0], p[1] + .13, p[2], [[.038, 0], [.036, .022], [0, .026]], 7, [250, 246, 232], L.PLAST) } }
    // свеча в стакане, гирлянда, вывеска
    { const p = F.p(A + w * .12, Y + .03, .98); g.lathe(p[0], p[1], p[2], [[.03, 0], [.036, .07]], 7, [255, 170, 84], L.EMIS) }
    const N = Math.max(5, Math.round(w / .36)); let o = null; for (let i = 0; i <= N; i++) { const k = i / N, s = A - .1 + (w + .2) * k, p = F.p(s, T - .18 - Math.sin(k * Math.PI * 2) ** 2 * .16, 1.02); if (o) g.cyl(o, p, .006, [30, 30, 32], L.PAINT, 3); o = p; g.lathe(p[0], p[1] - .11, p[2], [[.004, 0], [.032, .022], [.034, .05], [.014, .10]], 6, [255, 214, 146], L.EMIS) } for (const s of [A - .1, B + .1]) g.cyl(F.p(s, T - .18, .05), F.p(s, T - .18, 1.02), .008, [30, 30, 32], L.PAINT, 3);
    const e = NAMES[Math.floor(h_(seed, 54) * NAMES.length)], u = sign(...e), sw = Math.min(1.7, w * .6), sh = sw / 4.2, x = m - sw / 2, sy = y0 + .42; g.box(F.p(m, sy - .03, 1.075), F.t, F.n, sw + .08, sh + .06, .02, dim, L.EMIS, false); g.quad(F.p(x, sy, 1.092), F.p(x + sw, sy, 1.092), F.p(x + sw, sy + sh, 1.092), F.p(x, sy + sh, 1.092), [24, 20, 26], L.SIGN, [u[0], u[1], u[2], u[1], u[2], u[3], u[0], u[3]]);
    // высокий столик-бочка перед стойкой
    if (w > 2.2) { const p = F.p(m + w * .36 + .55, 0, 1.75), yy = gy(p[0], p[2]); g.lathe(p[0], yy - .02, p[2], [[.22, 0], [.29, .3], [.3, .5], [.27, .78], [.22, 1.0], [0, 1.0]], 12, wood, L.WOOD); for (const v of [.18, .74]) g.lathe(p[0], yy + v, p[2], [[.285, 0], [.297, .02], [.285, .05]], 12, [84, 86, 90], L.PAINT); g.lathe(p[0] + .08, yy + .98, p[2], [[.03, 0], [.038, .13], [0, .13]], 7, [236, 170, 48], L.PAINT) }
  })
}
export const barSigns = () => NAMES.forEach(n => sign(...n));
