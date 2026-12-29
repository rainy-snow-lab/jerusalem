// Одежда и ткани на вешалках: у вещей есть объём, рукава, складки и вышивка (рисунок даёт шейдер, материал CLOTH с uv от 50).
import { Q } from './core.js';
import { L } from './geo.js';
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
export function garment(g, M0, top, sd) {
  const h = hash(sd, 1), s = .92 + hash(sd, 2) * .16, tw = (hash(sd, 3) - .5) * .5, ct = Math.cos(tw), st = Math.sin(tw), M = (a, b, y) => M0(a * ct - b * st, a * st + b * ct, y), T = h < .30 ? 0 : h < .62 ? 1 : h < .80 ? 2 : 5, c = pick([TEE, THOBE, GAL, 0, 0, DRESS][T], hash(sd, 4)), N = Q.mobile ? 6 : 8, y = top - .13, H = (T === 0 ? .66 : 1.08 + hash(sd, 5) * .22) * s, w = .215 * s, hem = T === 0 ? .225 : T === 5 ? .27 : .25, f = hash(sd, 6) * .04;
  tube(g, M, Q.mobile ? [[0, y, .055, .05, 1], [0, y - .07, w * .92, .06, .94], [0, y - .3 * s, w * .9, .085, .66], [0, y - H, hem, .09, 0]] : [[0, y + .01, .06, .055, 1], [0, y - .025, w * .55, .062, .975], [0, y - .07, w * .97, .06, .93], [0, y - .24 * s, w * .92, .09, .74], [0, y - H * .55, w * (T === 5 ? .82 : .95), .08, .45], [f, y - H, hem, .10, 0]], N, c, T, T === 0 ? .06 : .20, sd);
  const sl = (T === 0 ? .23 : .50) * s; for (const k of [-1, 1]) tube(g, M, Q.mobile ? [[k * w * .8, y - .06, .05, .05, .9], [k * (w + .10 + sl * .16), y - .08 - sl, T === 0 ? .075 : .095, .035, .35]] : [[k * w * .72, y - .055, .055, .055, .93], [k * (w + .05), y - .12, .07, .058, .8], [k * (w + .10 + sl * .16), y - .08 - sl, T === 0 ? .08 : .105, .04, .35]], Q.mobile ? 4 : 6, c, T, .05, sd + k);
  if (!Q.mobile) { g.cyl(M(-w * .7, 0, y - .02), M(0, 0, y + .06), .006, IRON, L.PAINT, 3); g.cyl(M(w * .7, 0, y - .02), M(0, 0, y + .06), .006, IRON, L.PAINT, 3) } g.cyl(M(0, 0, y + .04), M(0, 0, top + .01), .005, IRON, L.PAINT, 3); return w + .1
}
/** Платок, перекинутый через перекладину: волны, бахрома, рисунок пашмины или куфии. */
export function scarf(g, M, top, sd, w = .17, len = 1) {
  const T = hash(sd, 11) < .24 ? 3 : 4, c = T === 3 ? [238, 236, 230] : pick(SC, hash(sd, 12)), nx = Q.mobile ? 3 : 5, ny = Q.mobile ? 2 : 4, l = (.75 + hash(sd, 13) * .5) * len, O = M(0, 0, 0), Z = M(0, 1, 0), n = [Z[0] - O[0], Z[2] - O[2]], ph = hash(sd, 14) * 6, sk = (hash(sd, 15) - .5) * .06;
  for (const side of [1, -1]) { const b = g.n, L_ = side > 0 ? l : l * (.7 + hash(sd, 16) * .25); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, a = u * 9.5 + ph, am = .012 + .026 * v, p = M((u - .5) * 2 * w * (.86 + .14 * v) + sk * v, side * (.018 + .02 * v) + Math.sin(a) * am, top - v * L_), dn = -Math.cos(a) * am * 9.5 / (2 * w), X = M(1, 0, 0), t = [X[0] - O[0], X[2] - O[2]], k = Math.hypot(1, dn) * side; g.v(p[0], p[1], p[2], (n[0] + t[0] * dn) / k, 0, (n[1] + t[1] * dn) / k, 50 + T * 10 + u * .98 + .01, 1 - v, c, L.CLOTH) } const X = M(1, 0, 0), fl = ((X[0] - O[0]) * n[1] - (X[2] - O[2]) * n[0] > 0) !== side > 0; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const p = b + j * (nx + 1) + i, q = p + nx + 1; if (fl) g.I.push(p, p + 1, q, p + 1, q + 1, q); else g.I.push(p, q, p + 1, p + 1, q, q + 1) } }
}
/** Стопка сложенных тканей: у каждой сгиб спереди, края лежат неровно. */
export function pile(g, F, s, y, d, w, dep, n, sd) {
  for (let k = 0; k < n; k++) { const h = .045 + hash(sd, k, 21) * .025, c = pick(SC, hash(sd, k, 22)), o = (hash(sd, k, 23) - .5) * .05, e = (hash(sd, k, 24) - .5) * .05, W = w * (.92 + hash(sd, k, 25) * .1) / 2, a = s - W + o, b = s + W + o, D1 = d + dep / 2 + e, r = h / 2, T = 60 + 50, z = Q.mobile ? [[D1 - r, 0], [D1, r], [D1 - r, h]] : [[D1 - r, 0], [D1 - r * .3, r * .3], [D1, r], [D1 - r * .3, h - r * .3], [D1 - r, h]], back = d - dep / 2 + e;
    for (let i = 0; i < z.length - 1; i++) { const v = i / (z.length - 1); g.quad(F.p(a, y + z[i][1], z[i][0]), F.p(b, y + z[i][1], z[i][0]), F.p(b, y + z[i + 1][1], z[i + 1][0]), F.p(a, y + z[i + 1][1], z[i + 1][0]), c, L.CLOTH, [T, v, T + .98, v, T + .98, v + .2, T, v + .2]) }
    if (k === n - 1) g.quad(F.p(a, y + h, D1 - r), F.p(b, y + h, D1 - r), F.p(b, y + h, back), F.p(a, y + h, back), c, L.CLOTH, [T, 0, T + .98, 0, T + .98, 1, T, 1]);
    for (const [x, q] of [[a, 1], [b, -1]]) { const A = F.p(x, y, back), B = F.p(x, y, D1 - r), C = F.p(x, y + h, D1 - r), E = F.p(x, y + h, back), m = F.p(x, y + r, D1), cc = c.map(v => v * .8), uv = [41, 0, 41.1, 0, 41.1, .1, 41, .1]; if (q > 0) { g.quad(A, B, C, E, cc, L.CLOTH, uv); g.tri(B, m, C, cc, L.CLOTH, uv.slice(0, 6)) } else { g.quad(B, A, E, C, cc, L.CLOTH, uv); g.tri(m, B, C, cc, L.CLOTH, uv.slice(0, 6)) } }
    y += h * .94 } return y
}
