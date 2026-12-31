// Сама мельница Монтефиоре: каменная башня с настоящими проёмами, белая шапка, четыре крыла со ставнями и хвостовое колесо, которое поворачивает шапку за ветром.
// Образец: снимок Mapillary 462292494837782 (вид сзади, с другого склона долины, 2018) и описание восстановления 2012 года: башня 42 фута, низ ровный на четверть высоты, дальше сужается.
import { THREE, D, lerp, clamp, scene } from './core.js';
import { Geo, L, sign } from './geo.js';
import { frame } from './city.js';
const ST = [240, 234, 220], CAP = [246, 242, 232], WHITE = [250, 245, 232], SHADE = [232, 227, 214], IR = [58, 58, 60], OAK = [104, 68, 44], TAU = Math.PI * 2;
const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k)), full = m => { m.geometry.userData.lv.fill(Infinity); return m }; // силуэт виден через весь город: мелочь не выбрасываем
/** Брус переменного сечения: a, b концы, u и v поперечные оси, половины сторон у каждого конца. */
function beam(g, a, b, u, v, [w0, d0], [w1, d1], c, l = L.PAINT) {
  const P = (o, w, d, i, j) => [0, 1, 2].map(k => o[k] + u[k] * w * i + v[k] * d * j), Q4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]], A = Q4.map(q => P(a, w0, d0, ...q)), B = Q4.map(q => P(b, w1, d1, ...q));
  const ax = b.map((q, k) => q - a[k]), up = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], f = ax[0] * up[0] + ax[1] * up[1] + ax[2] * up[2] > 0;
  const q = (p, r, s, t) => f ? g.quad(p, r, s, t, c, l) : g.quad(t, s, r, p, c, l);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; q(A[i], A[j], B[j], B[i]) } q(A[3], A[2], A[1], A[0]); q(B[0], B[1], B[2], B[3])
}
/** Плоскость, видная с обеих сторон. */
const both = (g, a, b, c, d, col, l = L.PAINT) => { g.quad(a, b, c, d, col, l); g.quad(d, c, b, a, col, l) };

// ---------- башня ----------
const H1 = 3.3, HT = 12.7, R0 = 4.32, R1 = 3.05, R = h => h < H1 ? R0 : lerp(R0, R1, (h - H1) / (HT - H1));
const DOOR = { a: 2.05, s: .06, w: 1.4, H: 2.5, door: 1 };
const HOLES = [DOOR, ...[[.35, 1.2], [3.6, 1.2], [5.3, 1.2], [1.15, 4.7], [2.9, 4.7], [4.7, 4.7], [6.1, 4.7], [2.05, 7.5], [.5, 7.5], [3.7, 7.5], [5.2, 7.5], [1.2, 10.2], [2.95, 10.2], [4.5, 10.2]].map(([a, s]) => ({ a, s, w: s > 9 ? .72 : .88, H: s > 9 ? 1.05 : 1.35 }))];
function tower(X0, Y0, Z0) {
  const g = new Geo(60000), p = (a, h, d = 0) => { const r = R(h) + d; return [X0 + Math.cos(a) * r, Y0 + h, Z0 + Math.sin(a) * r] };
  const nr = (a, h, i = 1) => { const t = h > H1 ? (R0 - R1) / (HT - H1) : 0, k = Math.hypot(1, t); return [Math.cos(a) / k * i, t / k * i, Math.sin(a) / k * i] };
  // гладкий кусок стены: углы (a, h), против часовой стрелки, если смотреть снаружи
  const sm = (C, d, col, l) => { const id = C.map(([a, h]) => g.v(...p(a, h, d), ...nr(a, h), -a * 3.7, h, col, l)); g.I.push(id[0], id[1], id[2], id[0], id[2], id[3]) };
  const SEG = .085, patch_ = (a0, a1, h0, h1) => { if (a1 - a0 < 1e-4 || h1 - h0 < 1e-4) return; const n = Math.ceil((a1 - a0) / SEG); for (let i = 0; i < n; i++) { const x = lerp(a0, a1, i / n), y = lerp(a0, a1, (i + 1) / n); sm([[y, h0], [x, h0], [x, h1], [y, h1]], 0, ST, L.DRESS) } };
  const rows = [[0, 1.2 - .5, 3.3], [3.3, 4.7, 6.8], [6.8, 7.5, 9.6], [9.6, 10.2, HT]];
  for (const [h0, , h1] of rows) {
    const O = HOLES.filter(o => o.s >= h0 && o.s < h1).sort((a, b) => a.a - b.a); let x = O[0].a - O[0].w / 2 / R(O[0].s); const x0 = x;
    for (const o of O) { const r = R(o.s), hw = o.w / 2 / r, a = o.a - hw, b = o.a + hw; patch_(x, a, h0, h1); patch_(a, b, h0, o.s); opening(o, a, b, h1); x = b }
    patch_(x, x0 + TAU, h0, h1)
  }
  /** Проём в толще стены: арка, откосы, каменная обвязка, рама или дверь. */
  function opening(o, a0, a1, top) {
    const { s, H, w } = o, n = 10, dep = o.door ? .46 : .34, rise = w * .3, sp = s + H - rise, at = k => sp + rise * Math.sqrt(Math.max(0, 1 - (k * 2 - 1) ** 2)), A = k => lerp(a0, a1, k), rc = ST.map(v => v * .95);
    for (let i = 0; i < n; i++) { const k0 = i / n, k1 = (i + 1) / n; sm([[A(k1), at(k1)], [A(k0), at(k0)], [A(k0), top], [A(k1), top]], 0, ST, L.DRESS); g.quad(p(A(k1), at(k1), -dep), p(A(k0), at(k0), -dep), p(A(k0), at(k0)), p(A(k1), at(k1)), rc, L.SAWN) }
    g.quad(p(a0, s), p(a0, sp), p(a0, sp, -dep), p(a0, s, -dep), rc, L.SAWN); g.quad(p(a1, sp), p(a1, s), p(a1, s, -dep), p(a1, sp, -dep), rc, L.SAWN); g.quad(p(a1, s), p(a0, s), p(a0, s, -dep), p(a1, s, -dep), CAP, L.SAWN);
    // обвязка: клинья арки с замковым камнем и угловые камни через один шире
    const r = R(s), e = (q, h) => o.a + q / r, face = (Q, d, col = CAP) => { const f = Q.map(([q, h]) => p(e(q), h, d)), b = Q.map(([q, h]) => p(e(q), h, -.03)); g.quad(...f, col, L.SAWN); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; g.quad(b[i], b[j], f[j], f[i], col, L.SAWN) } };
    const V = 7, arc = (t, m) => { const c = Math.cos(t), q = Math.sin(t); return [-c * (w / 2 + m), sp + q * (rise + m)] };
    for (let i = 0; i < V; i++) { const t0 = Math.PI * i / V, t1 = Math.PI * (i + 1) / V, key = i === (V >> 1), m = key ? .34 : .25, d = key ? .085 : .06, B = [arc(t1, 0), arc(t0, 0), arc(t0, m), arc(t1, m)]; face(B, d, mix(CAP, ST, i % 2 * .7)) }
    const rowsN = Math.max(3, Math.round((sp - s) / .3)); for (let i = 0; i < rowsN; i++) { const y0 = lerp(s, sp, i / rowsN), y1 = lerp(s, sp, (i + 1) / rowsN) - .008, m = i % 2 ? .22 : .33, c = mix(CAP, ST, (i * 7 % 3) / 3); face([[-w / 2, y0], [-w / 2 - m, y0], [-w / 2 - m, y1], [-w / 2, y1]], .055, c); face([[w / 2 + m, y0], [w / 2, y0], [w / 2, y1], [w / 2 + m, y1]], .055, c) }
    // то, что стоит в проёме, плоское
    const c = Math.cos(o.a), z = Math.sin(o.a), rr = R(s) - dep + .06, F = frame(X0 + c * rr, Z0 + z * rr, z, -c, c, z), sl = (R(s + H) - R(s)) / H, Q = (q, h, d = 0) => F.p(q, Y0 + h, d + (h - s) * sl), T = q => sp + rise * Math.sqrt(Math.max(0, 1 - (q / (w / 2)) ** 2)), hw = w / 2;
    const bar = (q0, q1, y0, y1, d, col, l = L.PAINT, th = .05) => { g.quad(Q(q0, y0, d), Q(q1, y0, d), Q(q1, y1, d), Q(q0, y1, d), col, l); g.quad(Q(q0, y0, d - th), Q(q0, y0, d), Q(q0, y1, d), Q(q0, y1, d - th), col, l); g.quad(Q(q1, y0, d), Q(q1, y0, d - th), Q(q1, y1, d - th), Q(q1, y1, d), col, l); g.quad(Q(q0, y1, d), Q(q1, y1, d), Q(q1, y1, d - th), Q(q0, y1, d - th), col, l); g.quad(Q(q0, y0, d - th), Q(q1, y0, d - th), Q(q1, y0, d), Q(q0, y0, d), col, l) };
    const curve = (inr, d, col) => { for (let i = 0; i < n; i++) { const x = -hw + w * i / n, y = -hw + w * (i + 1) / n, f = v => v * (1 - inr / hw), G = v => sp + (rise - inr) * Math.sqrt(Math.max(0, 1 - (v / hw) ** 2)); g.quad(Q(f(x), G(x), d), Q(f(y), G(y), d), Q(y, T(y), d), Q(x, T(x), d), col, L.PAINT) } };
    if (o.door) {
      const N = 8; for (let i = 0; i < N; i++) { const x = -hw + w * i / N, y = -hw + w * (i + 1) / N - .012; g.quad(Q(x, s, 0), Q(y, s, 0), Q(y, T(y), 0), Q(x, T(x), 0), OAK.map(v => v * (.86 + .2 * ((i * 5) % 4) / 3)), L.WOOD, [x, 0, y, 0, y, H, x, H]) } g.quad(Q(-hw, s, -.02), Q(hw, s, -.02), Q(hw, s + H, -.02), Q(-hw, s + H, -.02), [30, 22, 18], L.PAINT);
      bar(-.045, .045, s, s + H - .03, .05, OAK.map(v => v * .8), L.WOOD); for (const h of [s + .28, s + 1.05, s + 1.85]) for (const q of [-1, 1]) { const f = q < 0 ? [-hw + .02, -.1] : [.1, hw - .02]; bar(f[0], f[1], h, h + .055, .035, IR, L.PAINT, .035); for (let i = 0; i < 4; i++) { const x = lerp(f[0] + .06, f[1] - .06, i / 3); bar(x - .014, x + .014, h + .013, h + .041, .05, [40, 40, 42], L.PAINT, .02) } }
      for (const q of [-.13, .13]) { const m = Q(q, s + 1.24, .06); for (let i = 0; i < 10; i++) { const t = i / 10 * TAU, u = (i + 1) / 10 * TAU, f = v => [m[0] + F.tx * Math.sin(v) * .06, m[1] + Math.cos(v) * .06, m[2] + F.tz * Math.sin(v) * .06]; g.cyl(f(t), f(u), .009, IR, L.PAINT, 4) } }
      const K = frame(X0 + c * (R0 + .2), Z0 + z * (R0 + .2), z, -c, c, z); g.box(K.p(0, Y0 - .1, .06), K.t, K.n, w + .7, .17, .74, CAP, L.SAWN);
      // фонарь над дверью
      const y = Y0 + s + H + .62, q = K.p(0, y, .16); g.cyl(K.p(0, y + .3, -.2), K.p(0, y + .34, .16), .018, IR, L.PAINT, 6); g.cyl(K.p(0, y + .05, -.2), K.p(0, y + .3, .06), .012, IR, L.PAINT, 5); g.lathe(q[0], y, q[2], [[.02, -.02], [.075, 0], [.1, .22]], 6, [255, 214, 150], L.EMIS); g.lathe(q[0], y, q[2], [[.13, .215], [.12, .235], [.03, .34], [.012, .36]], 6, IR, L.PAINT)
    } else {
      for (let i = 0; i < n; i++) { const x = -hw + w * i / n, y = -hw + w * (i + 1) / n; g.quad(Q(x, s, -.02), Q(y, s, -.02), Q(y, T(y), -.02), Q(x, T(x), -.02), [70, 80, 150], L.GLASS, [i / n, 0, (i + 1) / n, 0, (i + 1) / n, 1, i / n, 1]) }
      bar(-hw, -hw + .065, s, sp, .05, WHITE); bar(hw - .065, hw, s, sp, .05, WHITE); bar(-hw, hw, s, s + .075, .05, WHITE); curve(.065, .05, WHITE); bar(-.028, .028, s, s + H - .04, .04, WHITE); for (const k of w > .8 ? [.36, .68] : [.52]) bar(-hw + .05, hw - .05, s + H * k - .015, s + H * k + .015, .03, WHITE);
      const K = frame(X0 + c * R(s), Z0 + z * R(s), z, -c, c, z); g.box(K.p(0, Y0 + s - .13, -.02), K.t, K.n, w + .62, .13, .34, CAP, L.SAWN, false)
    }
  }
  // цоколь, пояс, карниз и чугунный венец с зубьями, по которому ездит шапка
  g.lathe(X0, Y0 - .3, Z0, [[4.62, 0], [4.62, .3], [4.58, .34], [4.33, .36]], 64, CAP, L.SAWN);
  g.lathe(X0, Y0, Z0, [[4.3, 3.2], [4.42, 3.24], [4.44, 3.42], [4.28, 3.5]], 64, CAP, L.SAWN);
  g.lathe(X0, Y0, Z0, [[3.04, 12.3], [3.12, 12.36], [3.12, 12.5], [3.26, 12.62], [3.28, 12.82], [2.4, 12.84], [0, 12.84]], 56, CAP, L.SAWN);
  g.lathe(X0, Y0, Z0, [[3.02, 12.82], [3.02, 13.1]], 56, [62, 58, 54], L.PAINT);
  for (let i = 0; i < 96; i++) { const a = i / 96 * TAU, c = Math.cos(a), s = Math.sin(a); g.box([X0 + c * 3.05, Y0 + 12.88, Z0 + s * 3.05], [-s, 0, c], [c, 0, s], .09, .13, .07, IR, L.PAINT, false) }
  // памятная доска
  { const a = 1.25, c = Math.cos(a), s = Math.sin(a), F = frame(X0 + c * R0, Z0 + s * R0, s, -c, c, s), u = sign('טחנת מונטיפיורי', '1857'); g.box(F.p(0, Y0 + 1.25, .01), F.t, F.n, 1.46, .95, .2, [206, 198, 182], L.SAWN, false); g.quad(F.p(-.68, Y0 + 1.45, .118), F.p(.68, Y0 + 1.45, .118), F.p(.68, Y0 + 1.98, .118), F.p(-.68, Y0 + 1.98, .118), [150, 120, 70], L.SIGN, [u[0], u[1], u[2], u[1], u[2], u[3], u[0], u[3]]); for (const q of [-.66, .66]) for (const h of [1.34, 2.1]) g.cyl(F.p(q, Y0 + h, .1), F.p(q, Y0 + h, .14), .022, [150, 120, 70], L.PAINT, 6) }
  return g
}

// ---------- шапка; свои оси: z вперёд к крыльям, x вбок, y вверх от венца ----------
const UB = -3.35, UF = 3.3, CH = u => 3 - .022 * u * u - (u > 0 ? .012 * u * u : 0), CW = u => 3.42 * Math.sqrt(1 - (u / 4.15) ** 2 * .98), PW = .86;
const skin = (u, t) => [CW(u) * Math.cos(t), CH(u) * Math.pow(Math.max(0, Math.sin(t)), PW), u];
const HUB = [0, 1.78, 4.75], TILT = .115;
function cap() {
  const g = new Geo(40000), N = 21, M = 26, th = j => Math.PI * j / M, nrm = (u, t) => { const e = .01, a = skin(u, clamp(t, .03, Math.PI - .03) - e), b = skin(u, clamp(t, .03, Math.PI - .03) + e), c = skin(u - e, t), d = skin(u + e, t), p = b.map((v, i) => v - a[i]), q = d.map((v, i) => v - c[i]); let n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; const m = Math.hypot(...n) || 1, s = n[0] * Math.cos(t) + n[1] * Math.sin(t) < 0 ? -1 : 1; return n.map(v => v * s / m) };
  const sm = (C, d, col) => { const id = C.map(([u, t]) => { const P = skin(u, t), n = nrm(u, t); return g.v(P[0] + n[0] * d, P[1] + n[1] * d, P[2] + n[2] * d, ...n, u, t * 3, col, L.PAINT) }); g.I.push(id[0], id[2], id[1], id[0], id[3], id[2]) };
  for (let i = 0; i < N; i++) { const u0 = lerp(UB, UF, i / N), u1 = lerp(UB, UF, (i + 1) / N), c = WHITE.map(v => v * (.965 + .035 * (i * 5 % 3) / 2)); for (let j = 0; j < M; j++) { sm([[u1, th(j)], [u1, th(j + 1)], [u0, th(j + 1)], [u0, th(j)]], 0, c); // доска, стык закрыт рейкой
      const w = .024, x = u1; if (i < N - 1) { sm([[x + w, th(j)], [x + w, th(j + 1)], [x - w, th(j + 1)], [x - w, th(j)]], .013, WHITE); for (const s of [-1, 1]) { const A = skin(x + s * w, th(j)), B = skin(x + s * w, th(j + 1)), n0 = nrm(x, th(j)), n1 = nrm(x, th(j + 1)), A1 = A.map((v, k) => v + n0[k] * .013), B1 = B.map((v, k) => v + n1[k] * .013); s < 0 ? g.quad(A, B, B1, A1, SHADE, L.PAINT) : g.quad(B, A, A1, B1, SHADE, L.PAINT) } } } }
  // передняя и задняя стенки внахлёст, доска за доской, и ветровая доска по краю
  const half = (u, v) => { const k = clamp(v / CH(u), 0, 1); return CW(u) * Math.sqrt(Math.max(0, 1 - Math.pow(k, 2 / PW))) };
  for (const [u, s] of [[UF, 1], [UB, -1]]) { const n = 17, h = CH(u); for (let i = 0; i < n; i++) { const y0 = h * i / n, y1 = h * (i + 1) / n, a = half(u, y0), b = half(u, y1), z0 = u + s * .035, z1 = u + s * .006, c = WHITE.map(v => v * (.95 + .05 * (i * 7 % 4) / 3)), Q = [[-a, y0, z0], [a, y0, z0], [b, y1, z1], [-b, y1, z1]]; s > 0 ? g.quad(...Q, c, L.PAINT) : g.quad(Q[1], Q[0], Q[3], Q[2], c, L.PAINT); const E = [[-a, y0, u], [a, y0, u], [a, y0, z0], [-a, y0, z0]]; s > 0 ? g.quad(...E, SHADE, L.PAINT) : g.quad(E[1], E[0], E[3], E[2], SHADE, L.PAINT) }
    for (let j = 0; j < M; j++) { const f = (t, m, z) => { const P = skin(u, t), k = 1 - m / 3; return [P[0] * k, P[1] * k, u + s * z] }, a = th(j), b = th(j + 1), Q = [f(a, .2, .06), f(a, -.05, .06), f(b, -.05, .06), f(b, .2, .06)], O = [f(a, -.05, .06), f(a, -.05, -.05), f(b, -.05, -.05), f(b, -.05, .06)], I = [f(a, .2, 0), f(a, .2, .06), f(b, .2, .06), f(b, .2, 0)]; for (const q of [Q, O, I]) s > 0 ? g.quad(...q, WHITE, L.PAINT) : g.quad(...q.reverse(), WHITE, L.PAINT) } }
  // низ: несущие балки, закрытое дно и юбка над венцом
  const K = 40, rim = i => { const u = lerp(UB, UF, i / K); return [CW(u), u] }; for (let i = 0; i < K; i++) { const [a, u] = rim(i), [b, v] = rim(i + 1); g.quad([-a, 0, u], [a, 0, u], [b, 0, v], [-b, 0, v], SHADE.map(q => q * .8), L.PAINT); for (const s of [-1, 1]) { const A = [s * a, -.16, u], B = [s * b, -.16, v], C = [s * b, .1, v], E = [s * a, .1, u], o = q => [q[0] + s * .035, q[1], q[2]]; s > 0 ? g.quad(o(B), o(A), o(E), o(C), WHITE, L.PAINT) : g.quad(o(A), o(B), o(C), o(E), WHITE, L.PAINT); s > 0 ? g.quad(A, B, C, E, SHADE, L.PAINT) : g.quad(B, A, E, C, SHADE, L.PAINT) } }
  g.lathe(0, 0, 0, [[3.2, -.3], [3.2, .02]], 56, WHITE, L.PAINT); for (let i = 0; i < 56; i++) { const a = i / 56 * TAU, c = Math.cos(a), s = Math.sin(a); g.box([c * 3.21, -.3, s * 3.21], [-s, 0, c], [c, 0, s], .035, .31, .02, SHADE, L.PAINT, false) }
  for (const s of [-1, 1]) beam(g, [s * 1.25, -.02, UB - .25], [s * 1.25, -.02, UF + .3], [1, 0, 0], [0, 1, 0], [.13, .16], [.13, .16], WHITE);
  // спереди: ветровая балка, горловина и чугунный вал
  g.box([0, 1.02, UF + .12], [1, 0, 0], [0, 0, 1], 3.5, .34, .3, WHITE, L.PAINT, false); for (const s of [-1, 1]) beam(g, [s * 1.25, .1, UF + .16], [s * 1.02, 1.04, UF + .16], [1, 0, 0], [0, 0, 1], [.1, .1], [.1, .1], WHITE);
  { const ax = k => [0, HUB[1] - Math.sin(TILT) * k, HUB[2] - Math.cos(TILT) * k]; g.cyl(ax(2.2), ax(-.05), .23, IR, L.PAINT, 18); g.cyl(ax(1.38), ax(1.2), .42, WHITE, L.PAINT, 20); g.disc(ax(1.2), [0, 0, 1], .42, SHADE, L.PAINT, 20); g.cyl(ax(1.2), ax(1.1), .31, [44, 44, 46], L.PAINT, 18); g.disc(ax(1.1), [0, 0, 1], .31, [44, 44, 46], L.PAINT, 18); g.box([0, 1.36, UF + .14], [1, 0, 0], [0, 0, 1], .72, .24, .34, IR, L.PAINT, false) }
  // смотровой лючок сбоку от вала
  for (const s of [-1, 1]) { g.box([s * 1.35, 1.55, UF + .05], [1, 0, 0], [0, 0, 1], .5, .62, .05, SHADE, L.PAINT, false); g.box([s * 1.35, 1.6, UF + .07], [1, 0, 0], [0, 0, 1], .4, .52, .05, WHITE, L.PAINT, false) }
  // сзади: дверца, площадка хвостового колеса на раскосах, лесенка
  const zb = UB - .03, X = [1, 0, 0], Z = [0, 0, 1], y0 = 2.42, z1 = UB - 1.35;
  g.box([-.62, .32, zb], X, Z, .84, 1.7, .06, SHADE, L.PAINT, false); g.box([-.62, .37, zb - .03], X, Z, .74, 1.6, .06, WHITE, L.PAINT, false); for (const h of [.62, 1.66]) g.box([-.72, h, zb - .07], X, Z, .5, .05, .03, IR, L.PAINT, false); g.cyl([-.34, 1.1, zb - .06], [-.34, 1.24, zb - .06], .02, IR, L.PAINT, 6);
  for (let i = 0; i < 8; i++) g.box([0, y0, UB - .02 - i * .17], X, Z, 1.9, .05, .155, WHITE.map(v => v * (.95 + .05 * (i % 2))), L.WOOD, false); for (const s of [-1, 1]) { beam(g, [s * .8, y0 - .07, UB + .6], [s * .8, y0 - .07, z1 + .02], X, [0, 1, 0], [.07, .07], [.06, .06], WHITE); beam(g, [s * .3, .95, zb], [s * .8, y0 - .1, z1 + .16], X, Z, [.055, .055], [.055, .055], WHITE) } g.box([0, y0 - .14, z1 + .1], X, Z, 1.9, .13, .1, WHITE, L.PAINT, false); g.box([0, .86, zb - .03], X, Z, .85, .14, .1, WHITE, L.PAINT, false);
  { const c = WHITE, r = [[-.92, y0, UB - .35], [-.92, y0, z1 + .06], [.92, y0, z1 + .06], [.92, y0, UB - .35]]; for (let i = 0; i < 3; i++) for (const h of [.42, .84]) g.cyl([r[i][0], y0 + h, r[i][2]], [r[i + 1][0], y0 + h, r[i + 1][2]], .022, c, L.PAINT, 6); for (const q of [...r, [0, y0, z1 + .06]]) g.cyl(q, [q[0], y0 + .86, q[2]], .026, c, L.PAINT, 6) }
  for (const s of [.42, .8]) g.cyl([s, -.1, zb - .16], [s, y0 + .02, zb - .16], .024, WHITE, L.PAINT, 6); for (let i = 0; i < 9; i++) g.cyl([.42, .05 + i * .28, zb - .16], [.8, .05 + i * .28, zb - .16], .016, WHITE, L.PAINT, 5);
  // стойки хвостового колеса, подшипники и привод вниз к венцу
  const [, fy, fz] = FAN; for (const s of [-1, 1]) { beam(g, [s * .66, y0, fz], [s * .5, fy + .2, fz], X, Z, [.06, .085], [.05, .065], WHITE); beam(g, [s * .66, y0 + .04, z1 + .12], [s * .53, fy - .25, fz - .03], X, Z, [.035, .04], [.035, .04], WHITE); beam(g, [s * .66, CH(UB + .5) - .1, UB + .5], [s * .53, fy - .25, fz + .03], X, Z, [.035, .04], [.035, .04], WHITE); g.box([s * .52, fy - .08, fz], X, Z, .13, .16, .2, IR, L.PAINT, false) }
  g.box([0, fy + .16, fz], X, Z, 1.1, .09, .1, WHITE, L.PAINT, false); g.cyl([-.62, fy, fz], [.7, fy, fz], .032, IR, L.PAINT, 8); g.cyl([.6, fy, fz], [.7, fy, fz], .13, IR, L.PAINT, 12); g.cyl([.66, fy - .1, fz], [.3, y0 - .3, zb - .12], .02, IR, L.PAINT, 6); g.cyl([.3, y0 - .3, zb - .12], [.12, .12, zb - .12], .022, IR, L.PAINT, 6); g.box([.12, -.2, zb - .12], X, Z, .34, .36, .3, IR, L.PAINT, false);
  return g
}
const FAN = [0, 4.42, UB - .62];

// ---------- крылья: чугунный крест, хлыст, решётка, ставни, которые открывает «паук» на носу вала ----------
const SR = 10.6, S0 = 2.05, BAY = 11;
function sails() {
  const g = new Geo(40000), W = [250, 250, 246], Z = [0, 0, 1], bl = (SR - .15 - S0) / BAY;
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2, d = [Math.cos(a), Math.sin(a), 0], n = [-d[1], d[0], 0], p = (r, e, q = 0) => [d[0] * r + n[0] * e, d[1] * r + n[1] * e, q], tw = r => lerp(.36, .07, clamp((r - S0) / (SR - S0), 0, 1)), E = (r, e, q = 0) => p(r, e, e * tw(r) + q);
    beam(g, p(.1, 0, .02), p(3.1, 0, .02), n, Z, [.15, .1], [.085, .06], IR); for (const r of [.9, 1.5, 2.1, 2.7]) g.cyl(p(r, 0, -.14), p(r, 0, .3), .03, IR, L.PAINT, 6);
    beam(g, p(.45, 0, .17), p(SR, 0, .07), n, Z, [.115, .1], [.06, .045], W);
    for (const [e0, e1] of [[-.12, -1.2], [.12, .64]]) {
      const m = (e0 + e1) / 2; beam(g, E(S0, e1), E(SR - .15, e1), n, Z, [.02, .032], [.02, .028], W);
      for (let b = 0; b <= BAY; b++) { const r = S0 + b * bl; beam(g, E(r, 0), E(r, e1), d, Z, [.022, .032], [.018, .024], W); if (b === BAY) break;
        for (let q = 0; q < 3; q++) { const c = r + bl * (q + .5) / 3, h = bl / 6 * .97, o = .62, dr = h * Math.cos(o), dz = h * Math.sin(o), A = E(c - dr, e0, dz), B = E(c - dr, e1 * .975, dz), C = E(c + dr, e1 * .975, -dz), F = E(c + dr, e0, -dz); both(g, A, B, C, F, q % 2 ? W : W.map(v => v * .97)) } }
      g.cyl(E(S0, m, .085), E(SR - .3, m, .085), .011, IR, L.PAINT, 4)
    }
    // раскосы и тяга к «пауку»
    for (const e of [-.8, .45]) g.cyl(p(1.2, 0, .1), E(S0 + bl * 2, e), .018, W, L.PAINT, 5);
    const x = p(1.35, -.2, .3); g.cyl([0, 0, 1.02], x, .02, IR, L.PAINT, 5); g.cyl(x, E(S0, -.66, .085), .014, IR, L.PAINT, 5); g.cyl(x, E(S0, .38, .085), .014, IR, L.PAINT, 5); g.cyl(p(1.35, -.2, .1), x, .025, IR, L.PAINT, 5)
  }
  g.cyl([0, 0, -.3], [0, 0, .2], .34, IR, L.PAINT, 18); g.disc([0, 0, .2], Z, .34, IR, L.PAINT, 18); g.cyl([0, 0, .2], [0, 0, .34], .2, IR, L.PAINT, 14); g.disc([0, 0, .34], Z, .2, IR, L.PAINT, 14); g.cyl([0, 0, .3], [0, 0, 1.12], .035, [120, 120, 122], L.PAINT, 8); g.cyl([0, 0, .97], [0, 0, 1.07], .1, IR, L.PAINT, 10); g.disc([0, 0, 1.07], Z, .1, IR, L.PAINT, 10);
  return g
}
function fan() {
  const g = new Geo(4000), W = [250, 250, 246], B = [38, 88, 152]; g.cyl([0, 0, -.12], [0, 0, .12], .11, IR, L.PAINT, 12); for (const s of [-1, 1]) g.disc([0, 0, s * .12], [0, 0, s], .11, IR, L.PAINT, 12);
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]], p = (r, e, q) => [d[0] * r + n[0] * e, d[1] * r + n[1] * e, q], c = k % 2 ? B : W; g.cyl([0, 0, 0], p(1.16, 0, 0), .024, W, L.PAINT, 6); both(g, p(.4, -.13, .1), p(1.22, -.27, .16), p(1.22, .27, -.16), p(.4, .13, -.1), c); for (const r of [.55, 1.05]) { const e = lerp(.13, .27, (r - .4) / .82), q = lerp(.1, .16, (r - .4) / .82); g.cyl(p(r, -e, q - .02), p(r, e, -q - .02), .014, W, L.PAINT, 4) } }
  return g
}
const AZ = az => Math.atan2(Math.sin(az), -Math.cos(az)); // поворот шапки по азимуту, откуда дует ветер
let head, wheel, tail, yaw = 0, time = 0;
/** Ветер ходит между юго-западом и западом: на снимке мельница смотрит на запад. */
const wind = t => (238 - 20 * Math.cos(t / 97) + 9 * Math.sin(t / 41)) * Math.PI / 180;
export function windmill(x, y, z, add) {
  full(add(tower(x, y, z), 5000));
  head = new THREE.Group(); head.position.set(x, y + 13.1, z); head.rotation.y = AZ(yaw = wind(0)); const put = (g, parent) => { const m = full(g.mesh()); m.matrixAutoUpdate = true; parent.add(m); return m };
  put(cap(), head); const h = new THREE.Group(); h.position.set(...HUB); h.rotation.x = -TILT; head.add(h); wheel = put(sails(), h); wheel.rotation.z = .35;
  const f = new THREE.Group(); f.position.set(...FAN); f.rotation.y = Math.PI / 2; head.add(f); tail = put(fan(), f); D.mill = { head, wheel, tail }; scene.add(head)
}
/** Крылья идут против часовой стрелки, если смотреть спереди; хвостовое колесо крутится, пока шапка догоняет ветер. */
export function turn(dt) {
  if (!head) return; time += dt; wheel.rotation.z += dt * (.62 + .1 * Math.sin(time / 7)); const e = wind(time) - yaw, v = clamp(e * .5, -.012, .012); yaw += v * dt; head.rotation.y = AZ(yaw); tail.rotation.z += dt * (v * 260 + .12 * Math.sin(time * .7))
}
