// Сама мельница Монтефиоре: каменная башня с настоящими проёмами, белая шапка, четыре крыла со ставнями и хвостовое колесо, которое поворачивает шапку за ветром.
// Образцы: снимки The Israel Project, Paul Arps, bagaball (Atlas Obscura), Uri Lenz и Noam Moskowitz (Times of Israel, 2012), Mapillary 462292494837782; только для сверки. Башня 42 фута.
import { THREE, D, patch, lerp, clamp, scene } from './core.js';
import { Geo, L, sign } from './geo.js';
import { frame } from './city.js';
const ST = [240, 234, 220], CAP = [246, 242, 232], WHITE = [246, 240, 224], SHADE = [228, 222, 206], IR = [46, 46, 48], TAU = Math.PI * 2;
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
const H1 = 3.3, HT = 12.75, R0 = 4.32, R1 = 2.55, R = h => h < H1 ? R0 - h * .035 : lerp(R0 - H1 * .035, R1, (h - H1) / (HT - H1)), SL = h => h < H1 ? .035 : (R0 - H1 * .035 - R1) / (HT - H1);
const AD = 2.05, side = (a, s, w, H) => ({ a, s, w, H });
const HOLES = [{ a: AD, s: .06, w: 1.34, H: 2.2, door: 1 }, side(AD, 11.05, .8, .5), ...[-1, 1].flatMap(k => [[1.35, 1, 1.25], [4.9, .98, 1.15], [8.1, .92, 1.05]].map(([s, w, H]) => side(AD + k * Math.PI / 2, s, w, H)))];
function tower(X0, Y0, Z0) {
  const g = new Geo(60000), p = (a, h, d = 0) => { const r = R(h) + d; return [X0 + Math.cos(a) * r, Y0 + h, Z0 + Math.sin(a) * r] }, nr = (a, h) => { const t = SL(h), k = Math.hypot(1, t); return [Math.cos(a) / k, t / k, Math.sin(a) / k] };
  // гладкий кусок стены: углы (a, h), против часовой стрелки, если смотреть снаружи
  const sm = C => { const id = C.map(([a, h]) => g.v(...p(a, h), ...nr(a, h), -a * 3.6, h, ST, L.DRESS)); g.I.push(id[0], id[1], id[2], id[0], id[2], id[3]) };
  const patch_ = (a0, a1, h0, h1) => { if (a1 - a0 < 1e-4 || h1 - h0 < 1e-4) return; const n = Math.ceil((a1 - a0) / .085), m = h0 < H1 && h1 > H1 ? [h0, H1, h1] : [h0, h1]; for (let q = 0; q < m.length - 1; q++) for (let i = 0; i < n; i++) { const x = lerp(a0, a1, i / n), y = lerp(a0, a1, (i + 1) / n); sm([[y, m[q]], [x, m[q]], [x, m[q + 1]], [y, m[q + 1]]]) } };
  for (const [h0, h1] of [[0, 3.6], [3.6, 7], [7, 10.4], [10.4, HT]]) {
    const O = HOLES.filter(o => o.s >= h0 && o.s < h1).sort((a, b) => a.a - b.a), x0 = O[0].a - O[0].w / 2 / R(O[0].s); let x = x0;
    for (const o of O) { const hw = o.w / 2 / R(o.s), a = o.a - hw, b = o.a + hw; patch_(x, a, h0, h1); patch_(a, b, h0, o.s); patch_(a, b, o.s + o.H, h1); opening(o, a, b); x = b } patch_(x, x0 + TAU, h0, h1)
  }
  /** Прямоугольный проём: откосы, гладкие камни по бокам, перемычка, над ней разгрузочная арка вровень со стеной. */
  function opening(o, a0, a1) {
    const { s, H, w } = o, T = s + H, dep = o.door ? .3 : .36, rc = ST.map(v => v * .95), hw = w / 2, r = R(s), e = q => o.a + q / r;
    g.quad(p(a0, s), p(a0, T), p(a0, T, -dep), p(a0, s, -dep), rc, L.SAWN); g.quad(p(a1, T), p(a1, s), p(a1, s, -dep), p(a1, T, -dep), rc, L.SAWN); g.quad(p(a1, s), p(a0, s), p(a0, s, -dep), p(a1, s, -dep), CAP, L.SAWN); g.quad(p(a0, T), p(a1, T), p(a1, T, -dep), p(a0, T, -dep), rc, L.SAWN);
    const face = (Q, d, col) => { const f = Q.map(([q, h]) => p(e(q), h, d)), b = Q.map(([q, h]) => p(e(q), h, -.03)); g.quad(...f, col, L.SAWN); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; g.quad(b[i], b[j], f[j], f[i], col, L.SAWN) } }; // углы справа налево, то есть против часовой снаружи
    const box = (q0, q1, h0, h1, d, c) => { const m = Math.max(1, Math.ceil((q1 - q0) / .5)); for (let i = 0; i < m; i++) { const x = lerp(q0, q1, i / m), y = lerp(q0, q1, (i + 1) / m); face([[y, h0], [x, h0], [x, h1], [y, h1]], d, c) } };
    if (w > .85) {
      const n = Math.max(3, Math.round(H / .32)); for (let i = 0; i < n; i++) { const y0 = lerp(s, T, i / n) + .006, y1 = lerp(s, T, (i + 1) / n) - .006; for (const k of [-1, 1]) { const m = (i + (k > 0)) % 2 ? .2 : .36, c = mix(CAP, ST, (i * 7 + k + 1) % 3 / 4); k < 0 ? box(-hw - m, -hw, y0, y1, .028, c) : box(hw, hw + m, y0, y1, .028, c) } }
      box(-hw - .3, hw + .3, T + .006, T + .3, .03, ST); if (!o.door) box(-hw - .16, hw + .16, s - .17, s - .006, .035, CAP);
      const V = o.door ? 17 : 11, ri = o.door ? .92 : .64, ro = ri + (o.door ? .27 : .22), cy = T + (o.door ? .22 : .16), sq = o.door ? 1 : .7, A = (t, m) => [Math.cos(t) * m, cy + Math.sin(t) * m * sq]; for (let i = 0; i < V; i++) { const t0 = Math.PI * (i + .06) / V, t1 = Math.PI * (i + .94) / V; face([A(t0, ro), A(t0, ri), A(t1, ri), A(t1, ro)], .03, mix(CAP, ST, i * 5 % 3 / 3)) }
    } else box(-hw - .1, hw + .1, s - .14, s - .006, .02, CAP);
    // то, что стоит в проёме, плоское
    const c = Math.cos(o.a), z = Math.sin(o.a), rr = R(s) - dep + .06, F = frame(X0 + c * rr, Z0 + z * rr, z, -c, c, z), sl = -SL(s + H / 2), Q = (q, h, d = 0) => F.p(q, Y0 + h, d + (h - s) * sl);
    const bar = (q0, q1, y0, y1, d, col, l = L.PAINT, th = .05) => { g.quad(Q(q0, y0, d), Q(q1, y0, d), Q(q1, y1, d), Q(q0, y1, d), col, l); g.quad(Q(q0, y0, d - th), Q(q0, y0, d), Q(q0, y1, d), Q(q0, y1, d - th), col, l); g.quad(Q(q1, y0, d), Q(q1, y0, d - th), Q(q1, y1, d - th), Q(q1, y1, d), col, l); g.quad(Q(q0, y1, d), Q(q1, y1, d), Q(q1, y1, d - th), Q(q0, y1, d - th), col, l); g.quad(Q(q0, y0, d - th), Q(q1, y0, d - th), Q(q1, y0, d), Q(q0, y0, d), col, l) };
    if (!o.door) { // стекло в глубине и чёрная решётка
      g.quad(Q(-hw, s, -.03), Q(hw, s, -.03), Q(hw, T, -.03), Q(-hw, T, -.03), [70, 80, 150], L.GLASS, [0, 0, 1, 0, 1, 1, 0, 1]); const f = [44, 46, 50]; for (const q of [-1, 1]) bar(q < 0 ? -hw : hw - .05, q < 0 ? -hw + .05 : hw, s, T, .02, f); bar(-hw, hw, s, s + .05, .02, f); bar(-hw, hw, T - .05, T, .02, f); bar(-.02, .02, s, T, .015, f); bar(-hw, hw, s + H * .6 - .018, s + H * .6 + .018, .015, f);
      const n = Math.round(w / .15), m = Math.max(2, Math.round(H / .28)), K = [30, 30, 32]; for (let i = 1; i < n; i++) g.cyl(Q(-hw + w * i / n, s, .2), Q(-hw + w * i / n, T, .2), .011, K, L.PAINT, 5); for (let i = 1; i < m; i++) g.cyl(Q(-hw, s + H * i / m, .2), Q(hw, s + H * i / m, .2), .013, K, L.PAINT, 5); return
    }
    // синяя филёнчатая дверь с гвоздями в кремовой раме
    const B = [62, 98, 140], B2 = [52, 84, 122], CR = [222, 212, 186]; g.quad(Q(-hw, s, 0), Q(hw, s, 0), Q(hw, T, 0), Q(-hw, T, 0), B2, L.WOOD, [0, 0, w, 0, w, H, 0, H]); for (const q of [-1, 1]) bar(q < 0 ? -hw : hw - .075, q < 0 ? -hw + .075 : hw, s, T, .1, CR); bar(-hw, hw, T - .075, T, .1, CR);
    const D0 = hw - .09; for (const [x0, x1, y0, y1] of [[-D0, -D0 + .13, s, T - .09], [D0 - .13, D0, s, T - .09], [-D0, D0, T - .24, T - .09], [-D0, D0, s, s + .22], [-D0, D0, s + 1.02, s + 1.16]]) bar(x0, x1, y0, y1, .035, B, L.WOOD); for (let i = 0; i < 6; i++) for (let j = 0; j < 11; j++) g.box(Q(-D0 + .22 + i * (D0 * 2 - .44) / 5, s + .3 + j * .155, .006), F.t, F.n, .018, .018, .016, [24, 40, 60], L.PAINT, false);
    g.box(Q(D0 - .09, s + 1.03, .04), F.t, F.n, .05, .2, .015, IR, L.PAINT, false); g.cyl(Q(D0 - .09, s + 1.13, .04), Q(D0 - .09, s + 1.13, .1), .012, IR, L.PAINT, 6); g.cyl(Q(D0 - .2, s + 1.13, .1), Q(D0 - .08, s + 1.13, .1), .013, IR, L.PAINT, 6);
    const K = frame(X0 + c * (R0 + .1), Z0 + z * (R0 + .1), z, -c, c, z); g.box(K.p(0, Y0 - .1, .06), K.t, K.n, w + .7, .17, .74, CAP, L.SAWN);
    // кованый фонарь на витой штанге над гербом
    const at = (q, h, d) => { const u = frame(X0 + c * R(h), Z0 + z * R(h), z, -c, c, z); return u.p(q, Y0 + h, d) }, BK = [26, 26, 28], y = 3.62, d0 = .34, sw = .15; g.cyl(at(0, 5.05, 0), at(0, 4.98, .3), .02, BK, L.PAINT, 6); g.box(at(0, 4.86, .02), F.t, F.n, .1, .3, .04, BK, L.PAINT, false);
    const O2 = at(0, y, d0), W = (q, h, d) => [O2[0] + F.tx * q + F.nx * d, O2[1] + h, O2[2] + F.tz * q + F.nz * d], top = at(0, 4.98, .3); g.cyl(W(0, .66, 0), top, .018, BK, L.PAINT, 6); for (let i = 0; i < 14; i++) { const u = i / 14, v = (i + 1) / 14, k = 9, f = t => { const b = W(0, .7, 0).map((q, n) => lerp(q, top[n], t)); return [b[0] + F.tx * Math.cos(t * k * 2) * .026, b[1], b[2] + F.tz * Math.cos(t * k * 2) * .026] }; g.cyl(f(u), f(v), .009, BK, L.PAINT, 4) }
    g.box(W(0, .52, 0), F.t, F.n, sw * 2.3, .035, sw * 2.3, BK, L.PAINT, false); g.box(W(0, .555, 0), F.t, F.n, sw * 1.4, .09, sw * 1.4, BK, L.PAINT, false); g.box(W(0, 0, 0), F.t, F.n, sw * 2, .03, sw * 2, BK, L.PAINT, false); for (const q of [-1, 1]) for (const d of [-1, 1]) { g.cyl(W(q * sw, 0, d * sw), W(q * sw, .53, d * sw), .013, BK, L.PAINT, 5); for (const [h, k] of [[.56, 1], [-.01, -1]]) for (let i = 0; i < 6; i++) { const f = t => W(q * (sw + .055 - Math.cos(t) * .055), h + k * Math.sin(t) * .055, d * (sw + .055 - Math.cos(t) * .055)); g.cyl(f(i * .75), f(i * .75 + .75), .009, BK, L.PAINT, 4) } }
    for (const [ax, sg] of [[0, 1], [0, -1], [1, 1], [1, -1]]) { const f = (u, h) => ax ? W(sg * sw, h, u) : W(u, h, sg * sw); for (const u of [-.05, .05]) g.cyl(f(u, 0), f(u, .53), .007, BK, L.PAINT, 4); for (const h of [.13, .4]) g.cyl(f(-sw, h), f(sw, h), .008, BK, L.PAINT, 4) } g.lathe(O2[0], O2[1] + .1, O2[2], [[.05, 0], [.055, .02], [.05, .28], [0, .31]], 8, [255, 214, 150], L.EMIS)
  }
  // чёрная доска справа от двери
  { const a = AD - 1.27 / R(1.3), c = Math.cos(a), z = Math.sin(a), F = frame(X0 + c * R(1.3), Z0 + z * R(1.3), z, -c, c, z), u = sign('טחנת מונטיפיורי', '1857'); g.box(F.p(0, Y0 + 1.18, .015), F.t, F.n, .62, .72, .09, [30, 34, 34], L.PAINT, false); g.quad(F.p(-.27, Y0 + 1.5, .064), F.p(.27, Y0 + 1.5, .064), F.p(.27, Y0 + 1.76, .064), F.p(-.27, Y0 + 1.76, .064), [30, 34, 34], L.SIGN, [u[0], u[1], u[2], u[1], u[2], u[3], u[0], u[3]]) }
  g.lathe(X0, Y0, Z0, [[R1, HT - .02], [R1 - .1, HT + .02], [0, HT + .02]], 56, CAP, L.SAWN); g.lathe(X0, Y0, Z0, [[R1 - .12, HT], [R1 - .12, HT + .22]], 48, [48, 46, 44], L.PAINT);
  return g
}
/** Герб Монтефиоре над дверью: щит со львом и оленем, упрощённый рисунок. */
function arms(X0, Y0, Z0) {
  const W = 256, c = document.createElement('canvas'); c.width = c.height = W; const x = c.getContext('2d'), P = (col, f) => { x.fillStyle = col; x.beginPath(); f(); x.fill() }, el = (a, b, r, s, t = 0) => x.ellipse(a, b, r, s, t, 0, 7);
  const sh = k => { const m = v => 128 + (v - 128) * k, n = v => 122 + (v - 122) * k; x.moveTo(m(8), n(14)); x.quadraticCurveTo(m(128), n(30), m(248), n(14)); x.lineTo(m(242), n(170)); x.quadraticCurveTo(m(236), n(206), m(170), n(210)); x.quadraticCurveTo(m(138), n(216), m(128), n(240)); x.quadraticCurveTo(m(118), n(216), m(86), n(210)); x.quadraticCurveTo(m(20), n(206), m(14), n(170)); x.closePath() };
  x.fillStyle = '#d9d2c2'; x.fillRect(0, 0, W, W); P('#b9b2a2', () => sh(1)); P('#f6f3ea', () => sh(.965));
  for (const [k, col, dk] of [[-1, '#e08a1e', '#8a4a10'], [1, '#a9683a', '#5c3418']]) { const X = v => 128 + k * v; P(col, () => el(X(58), 116, 13, 32, k * .35)); P(col, () => el(X(50), 78, 13, 12)); P(col, () => el(X(72), 146, 15, 13)); x.strokeStyle = col; x.lineWidth = 7; x.lineCap = 'round'; for (const [a, b, e, f] of [[52, 98, 32, 90], [54, 110, 32, 112], [66, 150, 54, 172], [78, 148, 88, 172]]) { x.beginPath(); x.moveTo(X(a), b); x.lineTo(X(e), f); x.stroke() } x.strokeStyle = dk; x.lineWidth = 4; x.beginPath(); if (k < 0) { x.moveTo(X(84), 142); x.quadraticCurveTo(X(104), 120, X(92), 96) } else { x.moveTo(X(48), 68); x.lineTo(X(40), 48); x.moveTo(X(54), 68); x.lineTo(X(64), 46); x.moveTo(X(60), 56); x.lineTo(X(72), 54) } x.stroke(); P('#2c4f96', () => x.rect(k > 0 ? X(62) : X(98), 52, 36, 16)); x.strokeStyle = '#6b5432'; x.lineWidth = 3; x.beginPath(); x.moveTo(X(62), 50); x.lineTo(X(62), 104); x.stroke() }
  P('#c9a13a', () => el(128, 122, 31, 36)); P('#2c4f96', () => el(128, 122, 26, 31)); P('#f1ead6', () => { x.moveTo(128, 96); x.lineTo(150, 142); x.lineTo(106, 142) }); P('#4f7d3a', () => x.rect(108, 134, 40, 9)); P('#b3262e', () => el(128, 112, 6, 6)); P('#d8a62c', () => { x.moveTo(108, 78); x.lineTo(104, 56); x.lineTo(118, 68); x.lineTo(128, 48); x.lineTo(138, 68); x.lineTo(152, 56); x.lineTo(148, 78) }); P('#b3262e', () => x.rect(108, 76, 40, 6)); x.strokeStyle = '#8aa06a'; x.lineWidth = 9; x.beginPath(); x.moveTo(62, 176); x.quadraticCurveTo(128, 196, 194, 176); x.stroke(); P('#8d8f96', () => el(128, 198, 9, 10));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const s = new THREE.Shape(), q = (a, b) => [(a - 128) / 256 * .86, (128 - b) / 256 * .86]; s.moveTo(...q(8, 14)); s.quadraticCurveTo(...q(128, 30), ...q(248, 14)); s.lineTo(...q(242, 170)); s.quadraticCurveTo(...q(236, 206), ...q(170, 210)); s.quadraticCurveTo(...q(138, 216), ...q(128, 240)); s.quadraticCurveTo(...q(118, 216), ...q(86, 210)); s.quadraticCurveTo(...q(20, 206), ...q(14, 170)); s.closePath();
  const G = new THREE.ExtrudeGeometry(s, { depth: .04, bevelEnabled: false, curveSegments: 10 }), uv = G.attributes.uv, po = G.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, po.getX(i) / .86 + .5, po.getY(i) / .86 + .5); const m = new THREE.Mesh(G, patch(new THREE.MeshStandardMaterial({ map: t, roughness: .45 }), { key: 'arms' })), h = 2.95, co = Math.cos(AD), si = Math.sin(AD); m.position.set(X0 + co * (R(h) + .05), Y0 + h, Z0 + si * (R(h) + .05)); m.rotation.y = Math.atan2(co, si); m.receiveShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; scene.add(m)
}

// ---------- шапка; свои оси: z вперёд к крыльям, x вбок, y вверх от венца ----------
// Дощатая призма: доски внахлёст идут вдоль, спереди и сзади плоские стенки, конёк острый, бока выпуклые.
const UB = -3.95, UF = 3, CH = 4.2, CWD = 2.78, PRO = [[0, 1], [.12, .985], [.28, .945], [.42, .885], [.55, .79], [.67, .645], [.78, .47], [.88, .27], [.95, .125], [.985, .05], [1, 0]];
const half = v => { const k = clamp(v / CH, 0, 1); let i = 1; while (i < PRO.length - 1 && PRO[i][0] < k) i++; const [a, b] = PRO[i - 1], [c, d] = PRO[i]; return CWD * lerp(b, d, (k - a) / (c - a)) };
const HUB = [0, 1.95, 4.2], TILT = .115;
function cap() {
  const g = new Geo(40000), X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], DK = [92, 86, 78];
  // боковые доски: шаг по длине дуги, нижняя кромка каждой выступает
  const arc = []; { let s = 0, a = [half(0), 0]; arc.push([0, ...a]); for (let i = 1; i <= 200; i++) { const b = [half(CH * i / 200), CH * i / 200]; s += Math.hypot(b[0] - a[0], b[1] - a[1]); arc.push([s, ...b]); a = b } } const S = arc.at(-1)[0], at = s => { let i = 1; while (i < 200 && arc[i][0] < s) i++; const a = arc[i - 1], b = arc[i], k = clamp((s - a[0]) / (b[0] - a[0]), 0, 1); return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)] }, N = 33;
  for (let i = 0; i < N; i++) { const a = at(S * i / N), b = at(S * (i + 1) / N), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], t = .034, c = WHITE.map(v => v * (.965 + .035 * (i * 5 % 4) / 3)); for (const s of [-1, 1]) { const A = z => [s * (a[0] + n[0] * t), a[1] + n[1] * t, z], B = z => [s * b[0], b[1], z], C = z => [s * a[0], a[1], z], q = s > 0 ? [A(UF + .05), A(UB - .05), B(UB - .05), B(UF + .05)] : [A(UB - .05), A(UF + .05), B(UF + .05), B(UB - .05)], e = s > 0 ? [C(UF), C(UB), A(UB), A(UF)] : [C(UB), C(UF), A(UF), A(UB)]; g.quad(...q, c, L.PAINT); g.quad(...e, SHADE.map(v => v * .72), L.PAINT); g.quad(...(s > 0 ? [B(UF), B(UB), C(UB), C(UF)].reverse() : [B(UB), B(UF), C(UF), C(UB)].reverse()).reverse(), DK, L.PAINT) } }
  beam(g, [0, CH + .01, UB - .07], [0, CH + .01, UF + .07], X, Y, [.09, .045], [.09, .045], WHITE);
  // торцы: такие же доски внахлёст
  const M = 27; for (const [u, s] of [[UF, 1], [UB, -1]]) for (let i = 0; i < M; i++) { const y0 = CH * i / M, y1 = CH * (i + 1) / M, a = half(y0), b = half(y1), z0 = u + s * .055, z1 = u + s * .002, c = WHITE.map(v => v * (.955 + .045 * (i * 7 % 4) / 3)), Q = [[-a, y0, z0], [a, y0, z0], [b, y1, z1], [-b, y1, z1]], E = [[-a, y0, u], [a, y0, u], [a, y0, z0], [-a, y0, z0]], sw = q => s > 0 ? q : [q[1], q[0], q[3], q[2]]; g.quad(...sw(Q), c, L.PAINT); g.quad(...sw(E), SHADE.map(v => v * .72), L.PAINT) }
  // тёмный низ с балками: сзади шапка далеко выступает за башню
  g.quad([-CWD, .05, UB], [CWD, .05, UB], [CWD, .05, UF], [-CWD, .05, UF], [64, 56, 48], L.WOOD); for (let i = 0; i < 14; i++) g.box([0, -.03, lerp(UB + .1, UF - .1, i / 13)], X, Z, CWD * 2 - .06, .08, .07, DK, L.PAINT, false); for (const s of [-1, 1]) g.box([s * 1.5, -.1, (UB + UF) / 2], X, Z, .2, .14, UF - UB - .1, DK, L.PAINT, false);
  // спереди: люк над валом, чугунная горловина и вал
  g.box([0, 2.3, UF + .02], X, Z, .84, .74, .07, [120, 96, 72], L.WOOD, false); g.box([0, 2.36, UF + .03], X, Z, .7, .62, .07, [38, 30, 26], L.PAINT, false);
  { const ax = k => [0, HUB[1] - Math.sin(TILT) * k, HUB[2] - Math.cos(TILT) * k]; g.cyl(ax(1.8), ax(-.05), .25, IR, L.PAINT, 18); g.cyl(ax(1.18), ax(1), .38, IR, L.PAINT, 20); g.disc(ax(1), Z, .38, IR, L.PAINT, 20); g.box([0, 1.45, UF + .1], X, Z, .8, .26, .26, IR, L.PAINT, false) }
  // сзади: наклонная площадка у конька, раскосы от нижних углов, стойки колеса, привод и цепи
  const zb = UB - .04, ze = UB - 2.05, y0 = 3.02, [, fy, fz] = FAN, up = z => y0 + (zb - z) * .1; for (const s of [-1, 1]) { beam(g, [s * .62, up(zb) - .05, zb + .1], [s * .62, up(ze) - .05, ze], X, Y, [.06, .085], [.05, .07], WHITE); beam(g, [s * 1.35, .3, zb], [s * .64, up(ze + .45) - .1, ze + .45], X, Z, [.065, .065], [.055, .055], WHITE); beam(g, [s * .78, 1.5, zb], [s * .5, fy + .12, fz], X, Z, [.065, .075], [.05, .06], WHITE); beam(g, [s * .62, up(ze + .3), ze + .3], [s * .52, fy - .1, fz - .02], X, Z, [.035, .035], [.035, .035], WHITE); g.box([s * .52, fy - .08, fz], X, Z, .13, .17, .2, IR, L.PAINT, false) }
  for (let i = 0; i < 11; i++) { const z = zb - .1 - i * .18; g.box([0, up(z), z], X, Z, 1.36, .05, .13, WHITE.map(v => v * (.95 + .05 * (i % 2))), L.PAINT, false) } g.box([0, up(ze) - .1, ze], X, Z, 1.5, .13, .1, WHITE, L.PAINT, false); for (const s of [-1, 1]) for (const h of [.45, .85]) { g.cyl([s * .66, up(zb) + h, zb], [s * .66, up(ze) + h, ze + .02], .02, WHITE, L.PAINT, 6); if (h > .5) for (const z of [zb - .75, ze + .02]) g.cyl([s * .66, up(z), z], [s * .66, up(z) + h, z], .024, WHITE, L.PAINT, 6) }
  g.cyl([-.62, fy, fz], [.82, fy, fz], .035, IR, L.PAINT, 8); g.cyl([.66, fy, fz], [.72, fy, fz], .15, IR, L.PAINT, 12); g.cyl([.72, fy - .1, fz], [.35, 2.2, zb - .14], .022, IR, L.PAINT, 6); g.cyl([.35, 2.2, zb - .14], [.2, .12, zb - .14], .024, IR, L.PAINT, 6); g.box([.2, -.12, zb - .12], X, Z, .34, .36, .28, IR, L.PAINT, false);
  { const c = [-.8, fy, fz], n = 14, f = t => [c[0], c[1] + Math.sin(t) * .2, c[2] + Math.cos(t) * .2]; for (let i = 0; i < n; i++) g.cyl(f(i / n * TAU), f((i + 1) / n * TAU), .018, IR, L.PAINT, 5); for (let i = 0; i < 4; i++) g.cyl(c, f(i / 4 * TAU), .012, IR, L.PAINT, 4); g.cyl([-.62, fy, fz], [-.84, fy, fz], .03, IR, L.PAINT, 6) } // ручное колесо
  const loop = (a, b, y, d) => { const n = 12, f = i => { const t = i / n; return a.map((v, k) => lerp(v, b[k], t) - (k === 1 ? 0 : 0)) }, P = [a, ...Array.from({ length: n + 1 }, (_, i) => { const q = f(i), u = i / n * 2 - 1; return [q[0], y - d * (1 - u * u), q[2]] }), b]; for (let i = 0; i < P.length - 1; i++) g.cyl(P[i], P[i + 1], .011, [96, 96, 98], L.PAINT, 4) }; const wy = up(ze) - .06; beam(g, [0, wy, ze + .3], [0, wy + .06, ze - .55], X, Y, [.05, .06], [.04, .05], WHITE); loop([0, wy, ze - .5], [0, wy, ze + .05], -4.6, .5); loop([.06, wy, ze + .05], [.06, .1, zb - .3], -4.9, .4);
  return g
}
const FAN = [0, 4.75, UB - 1.25];

// ---------- крылья: чугунный крест, хлыст, решётка, ставни, которые открывает «паук» на носу вала ----------
const SR = 10.6, S0 = 2.05, BAY = 11;
function sails() {
  const g = new Geo(40000), W = [250, 250, 246], Z = [0, 0, 1], bl = (SR - .15 - S0) / BAY;
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2, d = [Math.cos(a), Math.sin(a), 0], n = [-d[1], d[0], 0], p = (r, e, q = 0) => [d[0] * r + n[0] * e, d[1] * r + n[1] * e, q], tw = r => lerp(.36, .07, clamp((r - S0) / (SR - S0), 0, 1)), E = (r, e, q = 0) => p(r, e, e * tw(r) + q);
    beam(g, p(.12, 0, k % 2 ? .12 : -.06), p(SR, 0, .02), n, Z, [.17, .15], [.065, .05], W); for (const r of [.42, .7]) g.box(p(r, 0, k % 2 ? .12 : -.06).map((v, i) => i === 1 ? v - .19 : v), [1, 0, 0], Z, .38, .38, .05, IR, L.PAINT, false);
    for (const [e0, e1] of [[-.15, -1.2], [.15, .64]]) {
      const m = (e0 + e1) / 2; beam(g, E(S0, e1), E(SR - .15, e1), n, Z, [.02, .032], [.02, .028], W);
      for (let b = 0; b <= BAY; b++) { const r = S0 + b * bl; beam(g, E(r, 0), E(r, e1), d, Z, [.022, .032], [.018, .024], W); if (b === BAY) break;
        for (let q = 0; q < 3; q++) { const c = r + bl * (q + .5) / 3, h = bl / 6 * .97, o = .62, dr = h * Math.cos(o), dz = h * Math.sin(o), A = E(c - dr, e0, dz), B = E(c - dr, e1 * 1.03, dz), C = E(c + dr, e1 * 1.03, -dz), F = E(c + dr, e0, -dz); both(g, A, B, C, F, q % 2 ? W : W.map(v => v * .97)) } }
      g.cyl(E(S0, m, .085), E(SR - .3, m, .085), .011, IR, L.PAINT, 4)
    }
    // чугунные рычаги, которые открывают ставни
    const K = [30, 30, 32]; for (const q of [-.13, .13]) { g.cyl(p(1.2, q, .1), p(1.42, q, .55), .026, K, L.PAINT, 5); g.cyl(p(1.72, q, .1), p(1.42, q, .55), .026, K, L.PAINT, 5) } g.cyl(p(1.42, -.6, .55), p(1.42, .38, .55), .03, K, L.PAINT, 6); g.cyl([0, 0, 1.02], p(1.42, 0, .62), .02, K, L.PAINT, 5); for (const e of [-.6, .38]) g.cyl(p(1.42, e, .55), E(S0 + .1, e, .085), .017, K, L.PAINT, 5)
  }
  g.box([0, -.27, -.02], [1, 0, 0], Z, .54, .54, .62, IR, L.PAINT, false); g.cyl([0, 0, .28], [0, 0, .4], .16, IR, L.PAINT, 14); g.disc([0, 0, .4], Z, .16, IR, L.PAINT, 14); g.cyl([0, 0, .3], [0, 0, 1.12], .035, [120, 120, 122], L.PAINT, 8); g.cyl([0, 0, .97], [0, 0, 1.07], .1, IR, L.PAINT, 10); g.disc([0, 0, 1.07], Z, .1, IR, L.PAINT, 10);
  return g
}
function fan() {
  const g = new Geo(4000), W = [250, 250, 246]; g.cyl([0, 0, -.12], [0, 0, .12], .11, IR, L.PAINT, 12); for (const s of [-1, 1]) g.disc([0, 0, s * .12], [0, 0, s], .11, IR, L.PAINT, 12);
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]], p = (r, e, q) => [d[0] * r + n[0] * e, d[1] * r + n[1] * e, q], c = W.map(v => v * (k % 2 ? 1 : .97)); g.cyl([0, 0, 0], p(1.2, 0, 0), .026, W, L.PAINT, 6); both(g, p(.42, -.15, .13), p(1.36, -.42, .24), p(1.36, .42, -.24), p(.42, .15, -.13), c); for (const [r, e, q] of [[.6, .19, .15], [1.15, .35, .21]]) g.cyl(p(r, -e, q - .02), p(r, e, -q - .02), .014, W, L.PAINT, 4) }
  return g
}
const AZ = az => Math.atan2(Math.sin(az), -Math.cos(az)); // поворот шапки по азимуту, откуда дует ветер
let head, wheel, tail, yaw = 0, time = 0;
/** Ветер ходит между юго-западом и западом: на снимке мельница смотрит на запад. */
const wind = t => (238 - 20 * Math.cos(t / 97) + 9 * Math.sin(t / 41)) * Math.PI / 180;
export function windmill(x, y, z, add) {
  full(add(tower(x, y, z), 5000)); arms(x, y, z);
  head = new THREE.Group(); head.position.set(x, y + HT + .02, z); head.rotation.y = AZ(yaw = wind(0)); const put = (g, parent) => { const m = full(g.mesh()); m.matrixAutoUpdate = true; parent.add(m); return m };
  put(cap(), head); const h = new THREE.Group(); h.position.set(...HUB); h.rotation.x = -TILT; head.add(h); wheel = put(sails(), h); wheel.rotation.z = .35;
  const f = new THREE.Group(); f.position.set(...FAN); f.rotation.y = Math.PI / 2; head.add(f); tail = put(fan(), f); D.mill = { head, wheel, tail }; scene.add(head)
}
/** Крылья идут против часовой стрелки, если смотреть спереди; хвостовое колесо крутится, пока шапка догоняет ветер. */
export function turn(dt) {
  if (!head) return; time += dt; wheel.rotation.z += dt * (.62 + .1 * Math.sin(time / 7)); const e = wind(time) - yaw, v = clamp(e * .5, -.012, .012); yaw += v * dt; head.rotation.y = AZ(yaw); tail.rotation.z += dt * (v * 260 + .12 * Math.sin(time * .7))
}
