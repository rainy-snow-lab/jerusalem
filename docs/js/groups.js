// Брацлавские хасиды пляшут у своего фургона, хабадники зовут прохожих наложить тфилин.
import { D, gy, rng, scene } from './core.js';
import { Geo, L, W, sign } from './geo.js';
import { block, reblock, clearAt, railDist } from './ways.js';
import { SH } from './shabbat.js';
import { cells } from './props.js';
import { BANDS } from './music.js';
const VAN = { x: -1078, z: -872, w: 7, d: 8.6 }, STAND = [{ k: 'kotel', x: 578, z: 3, w: 4, d: 4.6 }, { k: 'jaffa', x: -905, z: -672, w: 3.4, d: 4 }, { k: 'mahane', x: -1262, z: -842, w: 3.4, d: 4 }];
export const GROUPS = { van: null, stands: [] };
/** Свободная площадка w на d метров рядом с точкой: середина заднего края и поворот лицом к улице. */
function place({ x: X, z: Z, w, d }, R, rail) {
  for (let r = 0; r < R; r += 1.4) for (let i = 0, n = r ? 14 : 1; i < n; i++) { const a = i / n * 6.283 + r, x = X + Math.cos(a) * r, z = Z + Math.sin(a) * r; if (railDist(x, z) < rail || !clearAt(x, z, .5)) continue; let best = null, bv = 0;
    for (let j = 0; j < 16; j++) { const h = j / 16 * 6.283, s = Math.sin(h), c = Math.cos(h), at = (u, v) => [x + s * v + c * u, z + c * v - s * u]; let ok = true; for (let u = -w / 2; ok && u <= w / 2 + .01; u += w / 5) for (let v = -1; ok && v <= d; v += .9) { const q = at(u, v); if (railDist(...q) < 2.6 || !clearAt(q[0], q[1], .42)) ok = false }
      if (!ok) continue; let v = 0; for (const u of [-2, 0, 2]) if (!clearAt(...at(u, -3.2), .3)) v++; if (railDist(...at(0, d)) < railDist(x, z)) v += 2; if (v >= bv) { bv = v; best = { x, z, h, at } } }
    if (best) return best }
  return null
}
const quad = (g, F, x, y, w, h, z, back, col, u) => { const s = back ? -1 : 1, a = [F(x - s * w / 2, y, z), F(x + s * w / 2, y, z), F(x + s * w / 2, y + h, z), F(x - s * w / 2, y + h, z)]; g.quad(...a, col, u ? L.SIGN : L.PAINT, u ? [u[0], u[1], u[2], u[1], u[2], u[3], u[0], u[3]] : undefined) };
export function buildGroups() {
  const g = new Geo(6000), BK = []; g.cl = W.OPEN; // в шаббат ни музыки, ни столиков
  // ---------- фургон с колонками на крыше, перед ним круг танцующих
  const V = GROUPS.van = place(VAN, 60, 5.4); if (V) {
    const { x, z, h, at } = V, s = Math.sin(h), c = Math.cos(h), y = gy(x, z), T = [c, 0, -s], N = [s, 0, c], F = (u, v, w) => { const q = at(u, w); return [q[0], y + v, q[1]] };
    (D.groupPark ||= []).push({ k: 'van', x, z, h: h + Math.PI / 2, l: 1.4 }); const u = sign('נ נח נחמ נחמן מאומן', ''), e = sign('ישמח ישראל בעושיו', '');
    for (const b of [0, 1]) { const o = b ? -1.035 : 1.035; quad(g, F, -.95, 1.30, 3, .62, o, b, [28, 66, 160], u) }
    for (const k of [-.75, .75]) { g.box(F(k - .7, 2.78, 0), T, N, .52, .62, .5, [30, 30, 32], L.PAINT); for (const [r, yy] of [[.19, .22], [.09, .48]]) for (const f of [1]) { const n = 14, cc = F(k - .7, 2.78 + yy, .256 * f); for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283, P = q => [cc[0] + T[0] * Math.cos(q) * r, cc[1] + Math.sin(q) * r, cc[2] + T[2] * Math.cos(q) * r]; g.tri(cc, P(a), P(b), [92, 94, 98], L.PAINT, [0, 0, .1, 0, .1, .1]) } } }
    g.box(F(-.7, 2.70, 0), T, N, 2.6, .06, .9, [70, 72, 76], L.PAINT); V.y = y; V.c = at(0, 4.6);
    BANDS.push(V.band = { k: 'nanach', x, z, px: x, pz: z, h, who: [], tr: ['freylekhs', 'hava'], v: 1.35, ls: 0 })
  }
  // ---------- столики хабадников
  for (const S of STAND) {
    const p = place(S, 40, 5); if (!p) { console.log('нет места для столика', S.k); continue } const { x, z, h, at } = p, s = Math.sin(h), c = Math.cos(h), y = gy(...at(0, 1.1)), T = [c, 0, -s], N = [s, 0, c], F = (u, v, w) => { const q = at(u, w); return [q[0], y + v, q[1]] };
    p.k = S.k; p.y = y; GROUPS.stands.push(p); const u = sign('הנחת תפילין', 'חב״ד'), w = sign('הנח תפילין', 'Put on Tefillin');
    g.box(F(0, .02, 1.1), T, N, 1.7, .74, .72, [30, 48, 104], L.PAINT); g.box(F(0, .76, 1.1), T, N, 1.78, .025, .8, [238, 236, 228], L.PAINT, false); quad(g, F, 0, .22, 1.4, .42, 1.466, 0, [226, 178, 44], u);
    // тфилин в чехлах, ремешки, стопки молитвенников
    for (const k of [-.55, -.22]) { const b = F(k, .785, 1.22); g.box(b, T, N, .075, .012, .085, [18, 18, 20], L.PAINT); g.box([b[0], b[1] + .012, b[2]], T, N, .044, .04, .044, [14, 14, 16], L.PAINT); let q = null; for (let i = 0; i <= 16; i++) { const a = i / 16 * 6.283, w = F(k + .08 + Math.cos(a) * .065, .80, 1.02 + Math.sin(a) * .05); if (q) g.cyl(q, w, .007, [16, 16, 18], L.PAINT, 5); q = w } }
    g.box(F(.05, .785, .98), T, N, .2, .11, .16, [52, 30, 84], L.PAINT); for (let i = 0; i < 5; i++) g.box(F(.42 + (i % 2) * .008, .785 + i * .026, 1.15), T, N, .13, .024, .18, [[120, 28, 34], [24, 44, 92], [30, 74, 52], [92, 60, 30], [40, 40, 44]][i], L.PAINT); for (let i = 0; i < 3; i++) g.box(F(.68, .785 + i * .02, 1.05), T, N, .15, .018, .21, [[232, 196, 70], [240, 238, 230], [60, 96, 160]][i], L.PAINT);
    // щит на ножках рядом со столом
    const X = 1.45; for (const b of [0, 1]) quad(g, F, X, .5, .92, .72, (b ? 1.0 : 1.2), b, [30, 48, 104], w); g.box(F(X, .46, 1.1), T, N, .98, .04, .2, [180, 182, 186], L.PAINT); g.box(F(X, 1.2, 1.1), T, N, .98, .04, .2, [180, 182, 186], L.PAINT); for (const k of [-.46, .46]) g.box(F(X + k, 0, 1.1), T, N, .05, 1.2, .2, [180, 182, 186], L.PAINT);
    for (const k of [-.6, 0, .6]) BK.push([block(...at(k, 1.1), .42), .42]); BK.push([block(...at(X, 1.1), .45), .45])
  }
  SH.f.push(s => reblock(BK.map(([e, r]) => [e, s.on ? -9 : r]))); const m = g.mesh(true); if (m) { scene.add(m); m.geometry.computeBoundingSphere(); cells.push([m, 0, 0, 1e9]) }
}
/** Люди этих групп. add(x, z, поворот, кто, движение, прочее) */
export function groupPeople(P, add) {
  const r = rng(23), has = l => l.filter(i => P.byId[i]), pk = l => { l = has(l); return l[r() * l.length | 0] }, V = GROUPS.van;
  if (V) { const [cx, cz] = V.c, B = has(['breslov1', 'breslov3', 'breslov2', 'breslov1', 'breslov2', 'breslov3']), n = B.length; for (let i = 0; i < n; i++) { const a = i / n * 6.283; add(cx + Math.sin(a) * 1.75, cz + Math.cos(a) * 1.75, a + Math.PI, B[i], 'dance', { fan: V.band, ring: [cx, cz, a, 1.75], v: .97 + r() * .06 }) } for (let k = .6; k < 2; k += .6) for (let i = 0; i < 8; i++) block(cx + Math.sin(i * .785) * k, cz + Math.cos(i * .785) * k, .3);
    for (const [u, v, id, c] of [[-3, 6.4, 'tour4', 'photo'], [-2.1, 7.3, 'dati5', 'idle'], [.2, 7.9, 'fem4', 'photo'], [1.4, 7.7, 'dati4', 'talk'], [2.9, 6.6, 'boy1', 'idle']]) { const q = V.at(u, v); if (railDist(...q) > 2.6) add(q[0], q[1], Math.atan2(cx - q[0], cz - q[1]), P.byId[id] ? id : pk(['tour1', 'fem1']), c, { fan: V.band }) } }
  for (const S of GROUPS.stands) { const f = (u, v, h, id, c) => { const q = S.at(u, v); add(q[0], q[1], S.h + h, id, c) }; f(-.35, .35, .1, pk(['habad1', 'habad2']), 'idle'); f(-.5, 2.35, .9, pk(['habad3', 'habad1']), 'talk'); f(.35, 2.75, -2.1, S.k === 'kotel' ? 'local3' : pk(['local1', 'local4', 'dati2', 'tour2']), 'idle'); if (S.k === 'kotel') f(.7, .3, -.3, 'habad3', 'talk') }
}
/** Хоровод: сдвигает танцующего по кругу. */
export const spinRing = (o, t) => { const [x, z, a0, r] = o.ring, a = a0 + t * .34; o.x = x + Math.sin(a) * r; o.z = z + Math.cos(a) * r; o.h = a + Math.PI + .5 };
