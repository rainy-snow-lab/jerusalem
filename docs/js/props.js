// Достопримечательности, стены, сводчатые рынки, деревья, фонари, флаги, рельсы.
import { each } from './net.js';
import { buildHurva } from './houses.js';
import { jafD, pole } from './jaffa.js';
import { lampLod } from './lamps.js';
import { litterKind, litterTpl } from './street.js';
import { THREE, D, U, Q, patch, gy, rng, lerp, clamp, scene } from './core.js';
import { Geo, L, cityMat, depthMat, sign } from './geo.js';
import { block, curb } from './ways.js';
import { planTrams, STOPS } from './tram.js';
import { layRails } from './rails.js';
import { wall, ray, frame, hash, hex, pick, cap, goods, crenel, IRON, WHITE, DARK } from './city.js';
const STONE = [238, 235, 228], TRIM = [246, 243, 236];
export const cells = []; // [mesh, x, z, maxDist]
export const addMesh = (g, sh = true) => { const m = g.mesh(sh); if (m) scene.add(m); return m };
/** Раскладывает копии одной модели по клеткам, чтобы дальние не рисовались. */
export function scatter(geom, mat, list, o = {}) {
  const S = o.cell || 160, by = new Map(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(), p = new THREE.Vector3();
  for (const e of list) { const k = Math.floor(e.x / S) + ',' + Math.floor(e.z / S); if (!by.has(k)) by.set(k, []); by.get(k).push(e) }
  for (const a of by.values()) { const m = new THREE.InstancedMesh(geom, mat, a.length); let cx = 0, cz = 0; a.forEach((e, i) => { q.setFromAxisAngle(up, e.r || 0); s.set(e.sx || e.s || 1, e.sy || e.s || 1, e.sx || e.s || 1); p.set(e.x, e.y ?? gy(e.x, e.z), e.z); m.setMatrixAt(i, M.compose(p, q, s)); if (e.c) m.setColorAt(i, e.c); cx += e.x; cz += e.z }); m.castShadow = o.shadow !== false; m.receiveShadow = true; if (o.depth || mat === cityMat) m.customDepthMaterial = o.depth || depthMat; m.computeBoundingSphere(); scene.add(m); cells.push([m, cx / a.length, cz / a.length, o.dist || 500]) }
}
export function cullCells(p) { lampLod(); for (const c of cells) c[0].visible = Math.hypot(c[1] - p.x, c[2] - p.z) < c[3] + 110 }
export const segF = (x1, z1, x2, z2) => { const l = Math.hypot(x2 - x1, z2 - z1), tx = (x2 - x1) / l, tz = (z2 - z1) / l; return { F: frame(x1, z1, tx, tz, -tz, tx), B: frame(x2, z2, -tx, -tz, tz, -tx), l } };
const isect = (a, b, c, d) => { const r0 = b[0] - a[0], r1 = b[1] - a[1], s0 = d[0] - c[0], s1 = d[1] - c[1], k = r0 * s1 - r1 * s0; if (Math.abs(k) < 1e-9) return null; const t = ((c[0] - a[0]) * s1 - (c[1] - a[1]) * s0) / k, u = ((c[0] - a[0]) * r1 - (c[1] - a[1]) * r0) / k; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : null };
/** Участок стены толщиной th с арочным проёмом или без него. */
function wallPiece(g, x1, z1, x2, z2, top, th, lay, cren, gate, c = STONE, joint = 0) {
  const { F, B, l } = segF(x1, z1, x2, z2); if (l < .05) return; const h = th / 2;
  for (const f of [F, B]) { const bot = Math.min(gy(x1, z1), gy(x2, z2)) - 1.5; if (gate) { const g0 = gy((x1 + x2) / 2, (z1 + z2) / 2), sp = g0 + gate.sp, rise = gate.rise, n = 12; for (let i = 0; i < n; i++) { const a = i / n * l, b = (i + 1) / n * l, y = k => { const q = k * 2 - 1; return sp + rise * Math.pow(Math.max(0, 1 - Math.abs(q) ** 1.7), .62) }; const ya = y(i / n), yb = y((i + 1) / n); g.quad(f.p(a, ya, h), f.p(b, yb, h), f.p(b, top, h), f.p(a, top, h), c, lay, [a, ya, b, yb, b, top, a, top]); if (f === F) g.quad(f.p(a, ya, -h), f.p(b, yb, -h), f.p(b, yb, h), f.p(a, ya, h), c, lay) }
      if (f === F) { g.quad(f.p(0, bot, h), f.p(0, bot, -h), f.p(0, sp, -h), f.p(0, sp, h), c, lay); g.quad(f.p(l, bot, -h), f.p(l, bot, h), f.p(l, sp, h), f.p(l, sp, -h), c, lay) } }
    else g.quad(f.p(0, bot, h), f.p(l, bot, h), f.p(l, top, h), f.p(0, top, h), c, lay, [x1 + z1, bot, x1 + z1 + l, bot, x1 + z1 + l, top, x1 + z1, top]);
    if (cren && l > 1) crenel(g, frame(f.ax + f.nx * h, f.az + f.nz * h, f.tx, f.tz, f.nx, f.nz), l, top, { wallc: c, wall: lay }) }
  const e0 = Math.min(gy(x1, z1), gy(x2, z2)) - 1.5; if (!(joint & 1)) g.quad(F.p(0, e0, -h), F.p(0, e0, h), F.p(0, top, h), F.p(0, top, -h), c, lay); if (!(joint & 2)) g.quad(F.p(l, e0, h), F.p(l, e0, -h), F.p(l, top, -h), F.p(l, top, h), c, lay); // торцы: соседний участок бывает ниже или стоит под углом
  g.quad(F.p(0, top, h), F.p(l, top, h), F.p(l, top, -h), F.p(0, top, -h), c, L.FLAG)
}
const inMount = (x, z) => { const r = D.city.mount; let c = false; const n = r.length / 2; for (let i = 0, j = n - 1; i < n; j = i++) { const xi = r[i * 2], zi = r[i * 2 + 1], xj = r[j * 2], zj = r[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c } return c };
function mdist(x, z) { const r = D.city.mount; let m = 1e9; for (let i = 0; i < r.length - 2; i += 2) { const dx = r[i + 2] - r[i], dz = r[i + 3] - r[i + 1], t = clamp(((x - r[i]) * dx + (z - r[i + 1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); m = Math.min(m, Math.hypot(x - r[i] - dx * t, z - r[i + 1] - dz * t)) } return m }
/** Прожектор у подножия: полоса a-b наружной грани, высота до y1, сила k, цвет c (0 тёплый, 1 белый). Рисует js/fx.js. */
export const flood = (a, b, y1, k, c = 0, y0) => (D.flood ||= []).push([a[0], a[1], b[0], b[1], y1, k, c, y0]);
const floodBox = (x, z, w, h, k, c, A = 0) => { const y = gy(x, z), r = w / 2 + .06, P = i => { const a = A + Math.PI / 4 + i * Math.PI / 2, q = r * Math.SQRT2; return [x + Math.cos(a) * q, z + Math.sin(a) * q] }; for (let i = 0; i < 4; i++) flood(P(i + 1), P(i), y + h, k, c) };
export function* buildWalls() {
  // городские стены Сулеймана
  const eg = D.city.edges.filter(e => e[5] !== 1).concat([[0, 0, '', 1.9, 1, 0, [-97, -314, -104, -330]]]); // последнее: Новые ворота
   let g = new Geo(40000), k = 0;
  for (const w of D.city.cwall) for (let j = w.length - 4; j > 1; j -= 2) { const ax = w[j - 2], az = w[j - 1], dx = w[j + 2] - ax, dz = w[j + 3] - az, l = Math.hypot(dx, dz); if (l < 40 && Math.abs((w[j] - ax) * dz - (w[j + 1] - az) * dx) / l < .4 && ((w[j] - ax) * dx + (w[j + 1] - az) * dz) > 0) w.splice(j, 2) }
  for (const w of D.city.cwall) for (let i = 0; i < w.length - 2; i += 2) {
    yield; const a = [w[i], w[i + 1]], b = [w[i + 2], w[i + 3]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .3) continue; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, md = mdist(mx, mz), onM = md < 16 && mx > 540;
    if (onM && (mx < 860 && mz < 60)) continue; if (Math.abs(mx + 21) < 9 && Math.abs(mz - 12) < 10 || D.ownWall?.(mx, mz)) continue;
    const cuts = []; for (const e of eg) { const p = e[6]; for (let j = 0; j < p.length - 2; j += 2) { if (Math.abs(p[j] - mx) > l + 60) continue; const t = isect(a, b, [p[j], p[j + 1]], [p[j + 2], p[j + 3]]); if (t !== null) cuts.push([t * l, e[3] + .6]) } }
    cuts.sort((p, q) => p[0] - q[0]); const m = []; for (const c of cuts) { const s = Math.max(.2, c[0] - c[1]), e = Math.min(l - .2, c[0] + c[1]); if (e - s < 1.6) continue; const q = m[m.length - 1]; if (q && s < q[1] + 1) q[1] = Math.max(e, q[1]); else m.push([s, e]) }
    // на изломе участки удлиняются до пересечения наружных граней
    const nw = w.length, loop = w[0] === w[nw - 2] && w[1] === w[nw - 1], miter = (p, q, r) => { const u = [q[0] - p[0], q[1] - p[1]], v = [r[0] - q[0], r[1] - q[1]], k = Math.hypot(...u) * Math.hypot(...v); if (k < .01) return 0; const c = clamp((u[0] * v[0] + u[1] * v[1]) / k, -1, 1); return c < -.5 ? 1.3 : Math.min(1.3, 1.3 * Math.sqrt((1 - c) / (1 + c))) + .02 }, prev = i ? [w[i - 2], w[i - 1]] : loop ? [w[nw - 4], w[nw - 3]] : null, next = i < nw - 4 ? [w[i + 4], w[i + 5]] : loop ? [w[2], w[3]] : null, x0 = prev ? miter(prev, a, b) : 0, x1 = next ? miter(a, b, next) : 0;
    const P = s => [a[0] + (b[0] - a[0]) * s / l, a[1] + (b[1] - a[1]) * s / l]; const run = (s, e, gate) => { const n = gate ? 1 : Math.max(1, Math.round((e - s) / 14)); for (let q = 0; q < n; q++) { const u = P(lerp(s, e, q / n) - (s === 0 && !q ? x0 : 0)), v = P(lerp(s, e, (q + 1) / n) + (e === l && q === n - 1 ? x1 : 0)); const top = onM ? 41 : Math.max(gy(...u), gy(...v)) + (gate ? 11.5 : 10.5); wallPiece(g, u[0], u[1], v[0], v[1], top, 2.6, onM ? L.OLD : L.RUBBLE, true, gate, onM ? [252, 240, 212] : STONE, onM ? (q ? 1 : 0) | (q < n - 1 ? 2 : 0) : 0); { const q = segF(u[0], u[1], v[0], v[1]), f = (q.F.nx * ((u[0] + v[0]) / 2 - 400) + q.F.nz * ((u[1] + v[1]) / 2 + 80)) > 0 ? q.F : q.B, A = f.p(0, 0, 1.36), Z = f.p(q.l, 0, 1.36), so = onM && f.nz > .5; /* восточная стена над Кедроном ночью почти не освещена, юго-восточный угол самый яркий */ flood([A[0], A[2]], [Z[0], Z[2]], onM ? 39.4 : top - 1.9, so ? 1.5 : f.nx > .6 && u[0] > 700 ? .05 : gate ? .8 : .6, 0, gate ? Math.max(gy(...u), gy(...v)) + 6.8 : undefined) } if (!gate) for (const h of [1.3, -1.3]) { const f = segF(u[0], u[1], v[0], v[1]).F, p = f.p(0, 0, h), r = f.p(Math.hypot(v[0] - u[0], v[1] - u[1]), 0, h); wall(p[0], p[2], r[0], r[2], 10) } } };
    for (const [s, e] of m) { const u = P(s), v = P(e), { F, B, l: gl } = segF(...u, ...v); (D.gates ||= []).push({ x: (u[0] + v[0]) / 2, z: (u[1] + v[1]) / 2, F, B, l: gl, y: gy((u[0] + v[0]) / 2, (u[1] + v[1]) / 2) }) }
    let x = 0; for (const [s, e] of m) { if (s - x > .1) run(x, s); run(s, e, { sp: 2.9, rise: 1.9 }); for (const q of [s, e]) { const f = segF(a[0], a[1], b[0], b[1]).F, p = f.p(q, 0, 1.3), r = f.p(q, 0, -1.3); wall(p[0], p[2], r[0], r[2]) } x = e } if (l - x > .1) run(x, l);
    // башенные выступы
    if (l > 40 && !onM) for (let s = 22; s < l - 10; s += 46) { const [px, pz] = P(s), f = segF(a[0], a[1], b[0], b[1]).F; const y = gy(px, pz); g.box([px, y - 1.5, pz], f.t, f.n, 9, 14.6, 5.4, STONE, L.RUBBLE, true, STONE, L.FLAG); if (!(px > 700 && Math.abs(f.nx) > .6)) { const e = f.nx * (px - 400) + f.nz * (pz + 80) > 0 ? 2.76 : -2.76, A = f.p(s - 4.5, 0, e), Z = f.p(s + 4.5, 0, e); e > 0 ? flood([A[0], A[2]], [Z[0], Z[2]], y + 11.5, .7) : flood([Z[0], Z[2]], [A[0], A[2]], y + 11.5, .7) } }
    if (++k % 60 === 0) { addMesh(g); g = new Geo(40000) }
  }
  // Яффские ворота
  const J = [[-20.9, 4.8], [-28.1, 11.7], [-21.4, 19], [-14.8, 12.7]], yj = gy(-21, 12), tp = yj + 15; for (let i = 0; i < 4; i++) { const a = J[i], b = J[(i + 1) % 4]; const l = Math.hypot(a[0] - b[0], a[1] - b[1]), q = s => [lerp(a[0], b[0], s), lerp(a[1], b[1], s)]; if (i === 0 || i === 3) { const u = q(i ? .1 : .27), v = q(i ? .62 : .73); wallPiece(g, a[0], a[1], u[0], u[1], tp, 1.6, L.SAWN, true); wallPiece(g, u[0], u[1], v[0], v[1], tp, 1.6, L.SAWN, true, { sp: 3.6, rise: 2.4 }); wallPiece(g, v[0], v[1], b[0], b[1], tp, 1.6, L.SAWN, true); wall(...a, ...u, 14, .8); wall(...v, ...b, 14, .8); const f = segF(u[0], u[1], v[0], v[1]); for (const F of [f.F, f.B]) { const uv = sign('שער יפו', 'Jaffa Gate · باب الخليل'); g.quad(F.p(f.l / 2 - 1.3, yj + 8.55, .86), F.p(f.l / 2 + 1.3, yj + 8.55, .86), F.p(f.l / 2 + 1.3, yj + 9.25, .86), F.p(f.l / 2 - 1.3, yj + 9.25, .86), [240, 236, 224], L.SIGN, [uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]]) } } else { wallPiece(g, a[0], a[1], b[0], b[1], tp, 1.6, L.SAWN, true); wall(...a, ...b, 14, .8) } }
  for (let i = 0; i < 4; i++) { const a = J[i], b = J[(i + 1) % 4], q = segF(...a, ...b), f = q.F.nx * ((a[0] + b[0]) / 2 + 21.3) + q.F.nz * ((a[1] + b[1]) / 2 - 12) > 0 ? q.F : q.B, back = f === q.B, P = s => { const p = f.p((back ? 1 - s : s) * q.l, 0, .84); return [p[0], p[2]] }; const e = (s, t, y0) => back ? flood(P(t), P(s), tp - 1.6, 1, 0, y0) : flood(P(s), P(t), tp - 1.6, 1, 0, y0); if (i === 0 || i === 3) { const u = i ? .1 : .27, v = i ? .62 : .73; e(0, u); e(v, 1); e(u, v, yj + 9.4) } else e(0, 1) } // проём и табличку прожектор не трогает
  cap(g, J.flat().map(v => v * 10), [], tp - .1, STONE, L.FLAG); cap(g, J.flat().map(v => v * 10), [], yj + 7, STONE, L.OLD, true);
  // минарет Башни Давида
  { const x = 4, z = 88, y = gy(x, z); g.lathe(x, y, z, [[2.6, 0], [2.6, 21], [3.3, 22], [3.3, 23], [2.1, 23], [2.1, 29], [2.5, 29.4], [2.3, 30.2], [1.7, 32.4], [.7, 34], [.1, 35]], 16, STONE, L.DRESS); g.cyl([x, y + 35, z], [x, y + 37, z], .05, [180, 150, 70], L.GOLD) }
  for (const [x, z, w, h] of [[2, 34, 15, 19], [48, 26, 13, 17], [56, 62, 14, 16]]) { const y = gy(x, z); floodBox(x, z, w, h - 2, 1, 0, Math.atan2(.5, .86)); g.box([x, y - 1, z], [.86, 0, .5], [-.5, 0, .86], w, h, w, STONE, L.OLD, true, STONE, L.FLAG); for (let i = 0; i < 4; i++) { const a = Math.atan2(.5, .86) + i * Math.PI / 2, t = [Math.cos(a), Math.sin(a)], n = [-t[1], t[0]]; crenel(g, frame(x + n[0] * w / 2 - t[0] * w / 2, z + n[1] * w / 2 - t[1] * w / 2, t[0], t[1], n[0], n[1]), w, y + h - 1, { wallc: STONE, wall: L.OLD }) } }
  addMesh(g);
  // дворовые стены вдоль переулков
  g = new Geo(60000); yield; yield* each(D.city.infill, ([h, p, own], i0) => {
    const i = own ?? i0, lay = [L.OLD, L.RUBBLE, L.DRESS][i % 3], c = [222 + i % 20, 220 + i % 18, 212 + i % 14]; let top = -1e9; for (let j = 0; j < p.length; j += 2) top = Math.max(top, gy(p[j], p[j + 1]) + h); let run = i * 1.7;
    for (let j = 0; j < p.length - 2; j += 2) {
      if (D.infSkip.has(i0 * 100 + j)) continue; const l0 = Math.hypot(p[j + 2] - p[j], p[j + 3] - p[j + 1]); if (l0 < .1) continue; const { F, B } = segF(p[j], p[j + 1], p[j + 2], p[j + 3]), a = -.24, b = l0 + .24, bot = Math.min(gy(p[j], p[j + 1]), gy(p[j + 2], p[j + 3])) - .8, T = Math.min(top, Math.max(gy(p[j], p[j + 1]), gy(p[j + 2], p[j + 3])) + h + .4);
      for (const f of [F, B]) g.quad(f.p(a, bot, .25), f.p(b, bot, .25), f.p(b, T, .25), f.p(a, T, .25), c, lay, [run, bot, run + b - a, bot, run + b - a, T, run, T]); for (const [e, k] of [[a, 1], [b, -1]]) { const q = [F.p(e, bot, -.25 * k), F.p(e, bot, .25 * k), F.p(e, T, .25 * k), F.p(e, T, -.25 * k)]; g.quad(...q, c, lay) }
      g.box(F.p(l0 / 2, T, 0), F.t, F.n, l0 + .56, .12, .62, TRIM, L.SAWN); wall(p[j], p[j + 1], p[j + 2], p[j + 3], T - Math.max(gy(p[j], p[j + 1]), gy(p[j + 2], p[j + 3])), .25); run += l0
    }
  });
  // стена кончается посреди площади: каменный столб с плитой, под цвет самой стены
  for (const [x, z, an, h, i] of D.city.posts || []) { const y = gy(x, z), t = [Math.cos(an), 0, Math.sin(an)], n = [-t[2], 0, t[0]], c = [222 + i % 20, 220 + i % 18, 212 + i % 14]; g.box([x, y - .8, z], t, n, .9, h + 1.65, .9, c, L.DRESS); g.box([x, y + h + .85, z], t, n, 1.1, .16, 1.1, TRIM, L.SAWN); g.box([x, y - .8, z], t, n, 1.02, 1.1, 1.02, c, L.SAWN); wall(x - t[0] * .45, z - t[2] * .45, x + t[0] * .45, z + t[2] * .45) }
  addMesh(g)
}
export function buildLandmarks() {
  const g = new Geo(20000);
  // колокольни
  for (const [x, z, h, w] of [[244.5, -128.5, 44, 7], [175, -170, 24, 7], [-37, -262, 34, 5], [-93, -109, 26, 4], [156, 39.5, 20, 4], [167, -36.5, 21, 3.4], [428.5, -360.5, 20, 3.4], [81.5, 533, 40, 6]]) { const y = gy(x, z); if (h > 30) floodBox(x, z, w, h * .72, 1.2, x === -37 ? 1 : 0); g.box([x, y - 1, z], [1, 0, 0], [0, 0, 1], w, h * .72 + 1, w, STONE, L.DRESS); g.box([x, y + h * .72, z], [1, 0, 0], [0, 0, 1], w + .7, .5, w + .7, TRIM, L.SAWN); for (const i of [-1, 1]) for (const j of [-1, 1]) g.box([x + i * (w / 2 - .4), y + h * .72 + .5, z + j * (w / 2 - .4)], [1, 0, 0], [0, 0, 1], .8, h * .14, .8, STONE, L.DRESS); g.box([x, y + h * .86, z], [1, 0, 0], [0, 0, 1], w + .4, .5, w + .4, TRIM, L.SAWN); g.lathe(x, y + h * .86 + .5, z, [[w * .62, 0], [w * .3, h * .07], [.05, h * .14]], 4, [210, 208, 204], L.LEAD, 1, Math.PI / 4); g.box([x, y + h, z], [1, 0, 0], [0, 0, 1], .1, 1.5, .1, IRON, L.PAINT); g.box([x, y + h + .9, z], [1, 0, 0], [0, 0, 1], .8, .1, .1, IRON, L.PAINT) }
  // купола Храма Гроба Господня
  { const y = gy(188, -180) + 12; const dome = (x, z, r, c, l) => { const p = [[r, 0], [r, r * .55]]; for (let k = 1; k <= 10; k++) { const t = k / 10 * Math.PI / 2; p.push([Math.cos(t) * r + .01, r * .55 + Math.sin(t) * r * .82]) } g.lathe(x, y, z, p, 32, c, l); g.box([x, y + r * 1.37, z], [1, 0, 0], [0, 0, 1], .16, 2.6, .16, [214, 170, 80], L.GOLD); g.box([x, y + r * 1.37 + 1.6, z], [1, 0, 0], [0, 0, 1], 1.3, .16, .16, [214, 170, 80], L.GOLD) }; dome(160, -190, 9.6, [200, 202, 206], L.LEAD); dome(190, -186, 5.4, [236, 232, 222], L.PLAST) }
  buildHurva();
  // крыша рынка Махане-Иегуда: полупрозрачные навесы над рядами
  addMesh(g)
}
/** Попадает ли точка лестницы на поперечную улицу: там ступеней нет. */
function crossing(p) {
  const n = p.length, near = D.city.edges.filter(e => { if (!e[4] || e[2] === 'steps') return false; const q = e[6]; for (let i = 0; i < q.length - 2; i += 2) if (Math.max(q[i], q[i + 2]) > Math.min(p[0], p[n - 2]) - 6 && Math.min(q[i], q[i + 2]) < Math.max(p[0], p[n - 2]) + 6 && Math.max(q[i + 1], q[i + 3]) > Math.min(p[1], p[n - 1]) - 6 && Math.min(q[i + 1], q[i + 3]) < Math.max(p[1], p[n - 1]) + 6) return true; return false });
  return (x, z) => { let t = [1, 0], b = 1e9; for (let i = 0; i < n - 2; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l = Math.hypot(dx, dz) || 1, k = clamp(((x - p[i]) * dx + (z - p[i + 1]) * dz) / (l * l), 0, 1), d = Math.hypot(x - p[i] - dx * k, z - p[i + 1] - dz * k); if (d < b) { b = d; t = [dx / l, dz / l] } }
    if (Math.hypot(x - 874, z + 462) < 9) return true; // проезд у Львиных ворот
    return near.some(e => { const q = e[6]; for (let i = 0; i < q.length - 2; i += 2) { const dx = q[i + 2] - q[i], dz = q[i + 3] - q[i + 1], l = Math.hypot(dx, dz) || 1; if (Math.abs(dx * t[0] + dz * t[1]) / l > .85) continue; const k = clamp(((x - q[i]) * dx + (z - q[i + 1]) * dz) / (l * l), 0, 1); if (Math.hypot(x - q[i] - dx * k, z - q[i + 1] - dz * k) < e[3] + .7) return true } return false }) }
}
/** Расстояние до ближайшей оси путей по карте: рельсы ещё не уложены, railDist из ways.js спрашивать рано. */
function toRail(x, z) { let b = 1e9; for (const r of D.city.rails) for (let i = 0; i < r.length - 2; i += 2) { const dx = r[i + 2] - r[i], dz = r[i + 3] - r[i + 1], k = clamp(((x - r[i]) * dx + (z - r[i + 1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); b = Math.min(b, Math.hypot(x - r[i] - dx * k, z - r[i + 1] - dz * k)) } return b }
/** До постройки города: фонари с путей переезжают на ближайший тротуар, деревья с путей убираются. */
export function tuneRails() {
  const C = D.city, FREE = 2.2; let moved = 0, gone = 0; C.trees = C.trees.filter(t => toRail(t[0], t[1]) > 3.6 || (gone++, false));
  C.lamps = C.lamps.filter(l => { const [x, z, , wall] = l; if (wall || toRail(x, z) > FREE) return true; for (let r = .5; r < 14; r += .5) for (let a = 0; a < 24; a++) { const X = x + Math.cos(a * Math.PI / 12) * r, Z = z + Math.sin(a * Math.PI / 12) * r; if (toRail(X, Z) > FREE && curb(X, Z) < -.4 && D.walk(X, Z)) { l[0] = X; l[1] = Z; moved++; return true } } gone++; return false });
  console.log('пути свободны: передвинуто', moved, 'убрано', gone)
}
/** Проезжая часть, трамвайные пути и мощёная Яффо: линии лестниц в данных доходят до оси улицы, но сами ступени кончаются у её края. */
const onStreet = (x, z) => curb(x, z) > -.1 || Math.abs(jafD(x, z)) < 11 || toRail(x, z) < 5;
const PIPE = [92, 98, 98];
/** Поручень вдоль лестницы и пандус для тележек. st: ступени подряд, без разрывов. У стены поручень держат кронштейны, на открытом месте стойки, на обоих концах опора есть всегда. */
function stairs(g, st, h) {
  const side = h < .5 ? 3 : 4, k = side === 3 ? 1 : -1, runs = []; let r = null;
  for (const s of st) { const w = side === 3 ? s.R : s.Q, on = side === 3 ? s.wr : s.wq; if (!r || r.on !== on || Math.abs(r.w - w) > .5) runs.push(r = { on, s: [] }); r.w = w; r.s.push([s, w]) }
  for (const { on, s } of runs) {
    const P = []; s.forEach(([t, w], i) => { const at = q => t.F.p(q * t.l, lerp(t.y0, t.y1, q) + .92, (w - .13) * k), a = at(0), b = at(1), e = P.at(-1), W = t.F.p(0, 0, w * k), o = [W[0] - a[0], W[2] - a[2]]; if (!e || Math.hypot(e.p[0] - a[0], e.p[2] - a[2]) > .25) P.push({ p: a, o }); else e.p = e.p.map((v, j) => (v + a[j]) / 2); P.push({ p: b, o }) });
    let N = 0; for (let i = 1; i < P.length; i++) N += Math.hypot(...P[i].p.map((v, j) => v - P[i - 1].p[j])); if (s.length < 3 || N < 1.8) continue;
    const hold = ({ p, o }) => on ? g.cyl(p, [p[0] + o[0], p[1] - .1, p[2] + o[1]], .012, PIPE, L.PAINT, 4) : g.cyl([p[0], gy(p[0], p[2]) - .1, p[2]], p, .02, PIPE, L.PAINT, 5), n = Math.max(1, Math.round(N / 1.5)); let q = 0, c = 0; hold(P[0]);
    for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], d = Math.hypot(...b.p.map((v, j) => v - a.p[j])); if (d < .01) continue; g.cyl(a.p, b.p, .021, PIPE, L.PAINT, 5); for (; c + 1 < n && (c + 1) * N / n <= q + d; c++) { const f = ((c + 1) * N / n - q) / d; hold({ p: a.p.map((v, j) => lerp(v, b.p[j], f)), o: a.o }) } q += d } hold(P.at(-1))
  }
  if (h > .25) for (const { F, l, y0, y1, R, Q, wr, wq } of st) if (wr && wq && R + Q > 2.6) { const c = (side === 3 ? -Q + .62 : R - .62), up = .035; for (const e of [-.42, .06]) g.quad(F.p(0, y0 + up, c + e + .34), F.p(l, y1 + up, c + e + .34), F.p(l, y1 + up, c + e), F.p(0, y0 + up, c + e), [196, 192, 184], L.SAWN) }
}
/** Ступени переулков: каждая от стены до стены, края закрыты щекой до самой земли. Где рядом нет стен, лестница остаётся только на настоящем склоне: на ровной площади её плиты торчали бы углами. */
export function* buildSteps() {
  let g = new Geo(30000), kept = 0, gone = 0; const C = [214, 210, 202]; D.stepped = new Set(); for (const [hw, p] of D.city.steps) { yield;
    const T = []; for (let i = 0; i < p.length - 2; i += 2) { const l = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]), n = Math.max(1, Math.ceil(l / .2)); for (let k = 0; k < n; k++) T.push([lerp(p[i], p[i + 2], k / n), lerp(p[i + 1], p[i + 3], k / n)]) } T.push([p[p.length - 2], p[p.length - 1]]);
    if (D.noStep?.(p)) continue; const cross = crossing(p), S = T.map(q => onStreet(...q)), all = []; let a = 0, ya = gy(...T[0]), sL = hash(p[0] | 0) * 9;
    for (let i = 1; i < T.length; i++) { const y = gy(...T[i]); if (Math.abs(y - ya) < .15 && i < T.length - 1 && S[i] === S[i - 1] && S[i] === S[i + 1]) continue; const { F, l } = segF(...T[a], ...T[i]), s = { F, l, y0: ya, y1: y, sL, a: T[a] };
      if (l > .05 && Math.abs(y - ya) > .04 && !cross((T[a][0] + T[i][0]) / 2, (T[a][1] + T[i][1]) / 2)) {
        const m = F.p(l / 2, 0, 0), r = ray(m[0], m[2], F.nx, F.nz, hw + 1.9), q = ray(m[0], m[2], -F.nx, -F.nz, hw + 1.9); s.wr = r !== null; s.wq = q !== null; s.R = s.wr ? r + .05 : hw + .15; s.Q = s.wq ? q + .05 : hw + .15; const c = [[0, s.R], [l, s.R], [0, -s.Q], [l, -s.Q]], G = c.map(([u, o]) => { const v = F.p(u, 0, o); return gy(v[0], v[2]) });
        s.top = Math.max(y, ya) + .015; s.lo = Math.min(y, ya, ...G) - .25; s.ok = ![...c, [l / 2, 0]].some(([u, o]) => { const v = F.p(u, 0, o); return onStreet(v[0], v[2]) }); s.out = Math.max(...[0, 1, 2, 3].map(j => (j < 2 ? s.wr : s.wq) ? 0 : s.top - G[j]))
      } all.push(s); sL += l; a = i; ya = y }
    all.forEach((s, i) => { if (!s.ok || s.wr && s.wq) return; let l = 0, n = 0; for (let j = Math.max(0, i - 2); j <= Math.min(all.length - 1, i + 2); j++) { l += all[j].l; n++ } s.flat = l / n > 1.8 || s.l > 2.4 || s.out > .55 }); for (const s of all) if (s.flat) s.ok = false;
    const runs = []; let r = null; for (const s of all) { if (!s.ok) { r = null; continue } if (!r) runs.push(r = []); r.push(s) }
    for (const st of runs) { if (st.length < 3 && !st.every(s => s.wr && s.wq) || st.length < 5 && st.reduce((v, s) => v + s.l, 0) > st.length * 1.8) { gone += st.length; continue }
      for (const { F, l, y0, y1, R, Q, top, lo, sL, a } of st) { kept++; const lay = a[1] < -548 ? L.FLAG : L.COURSE; g.quad(F.p(0, top, R), F.p(l, top, R), F.p(l, top, -Q), F.p(0, top, -Q), C, lay, [sL, R, sL + l, R, sL + l, -Q, sL, -Q]); g.quad(F.p(0, lo, -Q), F.p(0, lo, R), F.p(0, top, R), F.p(0, top, -Q), C, L.SAWN); g.quad(F.p(l, lo, R), F.p(l, lo, -Q), F.p(l, top, -Q), F.p(l, top, R), C, L.SAWN); g.quad(F.p(0, lo, R), F.p(l, lo, R), F.p(l, top, R), F.p(0, top, R), C, L.SAWN); g.quad(F.p(l, lo, -Q), F.p(0, lo, -Q), F.p(0, top, -Q), F.p(l, top, -Q), C, L.SAWN);
        for (let s = 0; s <= l + .5; s += .5) for (let o = -Q; o <= R + .5; o += .5) { const v = F.p(Math.min(s, l), 0, Math.min(o, R)); D.stepped.add(Math.floor(v[0]) * 4096 + Math.floor(v[2])) } }
      if (st.length > 4 && p[1] > -548) stairs(g, st, hash(p[0] | 0, p[1] | 0)); if (g.n > 25000) { addMesh(g); g = new Geo(30000) } } for (const s of all) if (s.flat) gone++ } addMesh(g); console.log('ступени', kept, 'убрано с ровных мест', gone)
}
// ---------- остановки: платформа идёт вдоль пути, край у самого вагона, на концах пандусы
export const plats = []; const PE = 1.42, PH = .28;
const onTrack = (P, x, z, i0 = 0, i1 = P.length - 1) => { let b = 1e9, s = 0, X = 0, Z = 0, ux = 1, uz = 0; for (let i = i0; i < i1; i++) { const p = P[i], q = P[i + 1]; if (Math.abs(p[0] - x) > b + 4) continue; const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.sqrt(dx * dx + dz * dz) || 1, t = clamp(((x - p[0]) * dx + (z - p[1]) * dz) / l / l, 0, 1), ex = p[0] + dx * t - x, ez = p[1] + dz * t - z, d = Math.sqrt(ex * ex + ez * ez); if (d < b) { b = d; s = p[2] + l * t; X = p[0] + dx * t; Z = p[1] + dz * t; ux = dx / l; uz = dz / l } } return { s, d: b, o: (x - X) * uz - (z - Z) * ux } };
function planPlats() {
  for (const q of D.city.plats) {
    const a = [q[1], q[2]], b = [q[q.length - 2], q[q.length - 1]], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, N = tracks.map(t => ({ t, ...onTrack(t.P, mx, mz) })).sort((a, b) => a.d - b.d), t = N[0].t, sd = N[0].o > 0 ? 1 : -1, e0 = onTrack(t.P, ...a).s, e1 = onTrack(t.P, ...b).s, i = STOPS.findIndex(e => e[0] === q[0]);
    const isl = N[1].d < 6.5 && islands(t, N[1].t, mx, mz), len = Math.max(Math.abs(e1 - e0), 76), c0 = (e0 + e1) / 2;
    const p = { i, n: q[0], t, t2: isl ? N[1].t : null, sd, s0: c0 - len / 2, s1: c0 + len / 2 };
    p.at = (s, o, r) => { const P = t.P; let a = 0, b = P.length - 1; while (b - a > 1) { const m = (a + b) >> 1; P[m][2] <= s ? a = m : b = m } const l = P[b][2] - P[a][2] || 1, k = (s - P[a][2]) / l, dx = (P[b][0] - P[a][0]) / l, dz = (P[b][1] - P[a][1]) / l; r.x = lerp(P[a][0], P[b][0], k) + dz * o * sd; r.z = lerp(P[a][1], P[b][1], k) - dx * o * sd; r.h = Math.atan2(dx, dz); r.dx = dx; r.dz = dz; return r };
    const i0 = Math.max(0, t.P.findIndex(e => e[2] > p.s0 - 40) - 1), i1 = Math.min(t.P.length - 1, t.P.findLastIndex(e => e[2] < p.s1 + 40) + 1); /* только свой участок пути: функция вызывается для каждого прохожего каждый кадр */ p.on = (x, z) => { const e = onTrack(t.P, x, z, i0, i1); return { s: e.s, o: e.o * sd } }; p.c = p.at(c0, 2.5, {}); p.wd = []; for (let s = p.s0; s <= p.s1 + .1; s += (p.s1 - p.s0) / 24) { let w = 2.9; if (isl) { const c = p.at(s, 0, {}); w = onTrack(N[1].t.P, c.x, c.z).d - 2 * PE } p.wd.push(w) } plats.push(p)
  }
}
const islands = (t, u, x, z) => { const a = onTrack(t.P, x, z), b = onTrack(u.P, x, z), at_ = (P, s) => P.find(p => p[2] >= s) || P[P.length - 1], A = at_(t.P, a.s), B = at_(u.P, b.s); return (A[0] - x) * (B[0] - x) + (A[1] - z) * (B[1] - z) < 0 };
/** Высота платформы над землёй в точке. */
export function platAt(x, z) { for (const p of plats) { const dx = x - p.c.x, dz = z - p.c.z; if (dx * dx + dz * dz > 2600) continue; const e = p.on(x, z), k = (e.s - p.s0) / (p.s1 - p.s0); if (k < 0 || k > 1 || e.o < PE - .02) continue; const w = p.wd[Math.round(k * 24)]; if (e.o > PE + w) continue; return PH * clamp(Math.min(e.s - p.s0, p.s1 - e.s) / 3.2, 0, 1) } return 0 }
function buildPlat(g, p) {
  const n = 24, C = {}, R = [], sd = p.sd; for (let k = 0; k <= n; k++) { const s = p.s0 + (p.s1 - p.s0) * (k === 1 ? 3.2 / (p.s1 - p.s0) : k === n - 1 ? 1 - 3.2 / (p.s1 - p.s0) : k / n), h = PH * clamp(Math.min(s - p.s0, p.s1 - s) / 3.2, 0, 1) + .012, w = p.wd[k], q = (o, d = 0) => { p.at(s, o, C); return [C.x, gy(C.x, C.z) + h + d, C.z] }; R.push({ q, w, s }) }
  const quad = (a, b, c, d, col, l) => sd < 0 ? g.quad(d, c, b, a, col, l) : g.quad(a, b, c, d, col, l);
  for (let k = 0; k < n; k++) { const a = R[k], b = R[k + 1], m = 5; for (let j = 0; j < m; j++) quad(a.q(PE + a.w * j / m), a.q(PE + a.w * (j + 1) / m), b.q(PE + b.w * (j + 1) / m), b.q(PE + b.w * j / m), [222, 218, 210], L.PAVE); const lo = (e, o) => { const v = e.q(o); return [v[0], v[1] - .5, v[2]] }; quad(lo(a, PE), a.q(PE), b.q(PE), lo(b, PE), [176, 172, 164], L.PAVE); quad(a.q(PE + a.w), lo(a, PE + a.w), lo(b, PE + b.w), b.q(PE + b.w), [176, 172, 164], L.PAVE);
    for (const [f, t, c] of [[.02, .12, [236, 234, 226]], [.42, .72, [226, 184, 52]], ...p.t2 ? [[a.w - .12, a.w - .02, [236, 234, 226]], [a.w - .72, a.w - .42, [226, 184, 52]]] : []]) quad(a.q(PE + f, .006), a.q(PE + t, .006), b.q(PE + t, .006), b.q(PE + f, .006), c, L.PAINT) }
  // навесы: стойки и стекло у заднего края, скамья, название
  const len = p.s1 - p.s0; for (const c of [.28, .72]) { const s = p.s0 + len * c, off = p.t2 ? PE + p.wd[12] / 2 : PE + 2.45, m = p.at(s, off, {}), y = gy(m.x, m.z) + PH, t = [m.dx, 0, m.dz], v = [m.dz * sd, 0, -m.dx * sd], at = (a, h, b) => [m.x + t[0] * a + v[0] * b, y + h, m.z + t[2] * a + v[2] * b];
    for (const s of [-3, 0, 3]) { const e = at(s, 0, 0); g.box(e, t, v, .12, 2.7, .12, [84, 90, 94], L.PAINT); block(e[0], e[2], .2) } for (const s of [-2, -1, 1, 2]) { const e = at(s, 0, 0); block(e[0], e[2], .22) } g.box(at(0, 2.7, -.35), t, v, 7.4, .1, 2.2, [200, 206, 210], L.PAINT, false);
    for (const [x0, x1] of [[-3, 3], [3, -3]]) g.quad(at(x0, .3, 0), at(x1, .3, 0), at(x1, 2.3, 0), at(x0, 2.3, 0), [90, 120, 90], L.GLASS); g.box(at(0, .42, -.30), t, v, 4, .06, .42, [140, 100, 64], L.WOOD, false); for (const s of [-1.6, 1.6]) g.box(at(s, 0, -.30), t, v, .08, .42, .34, [84, 90, 94], L.PAINT);
    const uv = sign(p.n, 'הרכבת הקלה · Light Rail'); for (const e of [1, -1]) { const u = e * sd, P = (a, h) => at(a * u, h, -1.46 - .05 * e); g.box(at(0, 2.42, -1.46), t, v, 2.5, .56, .08, [30, 44, 78], L.PAINT, false); g.quad(P(1.2, 2.44), P(-1.2, 2.44), P(-1.2, 2.96), P(1.2, 2.96), [26, 46, 88], L.SIGN, [uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]]) } }
  // таблички с названием и автомат у концов платформы
  for (const c of [.12, .5, .88]) { const s = p.s0 + len * c, m = p.at(s, PE + (p.t2 ? p.wd[12] / 2 : 2.5), {}), y = gy(m.x, m.z) + PH, t = [m.dx, 0, m.dz], v = [m.dz * sd, 0, -m.dx * sd]; if (c === .5) { g.box([m.x, y, m.z], t, v, .62, 1.75, .42, [58, 64, 70], L.PAINT); for (const e of [-.215, .215]) { g.box([m.x + v[0] * e, y + 1.05, m.z + v[2] * e], t, v, .40, .32, .02, [150, 196, 220], L.PAINT); g.box([m.x + v[0] * e, y + .72, m.z + v[2] * e], t, v, .44, .18, .03, [226, 184, 52], L.PAINT); g.box([m.x + v[0] * e, y + 1.5, m.z + v[2] * e], t, v, .5, .12, .02, [196, 34, 40], L.PAINT) } block(m.x, m.z, .4) } else { g.cyl([m.x, y, m.z], [m.x, y + 2.9, m.z], .05, [84, 90, 94], L.PAINT, 8); block(m.x, m.z, .12) } }
}
// ---------- рельсы, контактная сеть, остановки
export const tracks = [];
export function* buildRails() {
  for (const p of D.city.rails) { const P = []; let s = 0; for (let i = 0; i < p.length - 2; i += 2) { const l = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]), n = Math.max(1, Math.round(l / 2)); for (let k = 0; k < n; k++) P.push([lerp(p[i], p[i + 2], k / n), lerp(p[i + 1], p[i + 3], k / n), s + l * k / n]); s += l } P.push([p[p.length - 2], p[p.length - 1], s]); /* изломы ломаной сглажены: поезд поворачивает плавно */ for (let q = 0; q < 6; q++) { let ax = P[0][0], az = P[0][1]; for (let i = 1; i < P.length - 1; i++) { const b = P[i], c = P[i + 1], x = b[0], z = b[1]; b[0] = (ax + 2 * x + c[0]) / 4; b[1] = (az + 2 * z + c[1]) / 4; ax = x; az = z } } s = 0; for (let i = 1; i < P.length; i++) P[i][2] = s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); tracks.push({ P, len: s }) }
  yield; planPlats(); let g = new Geo(40000), wires = new Geo(8000);
  // съезды у конечных: по ним поезд переходит на соседний путь
  for (const r of planTrams()) { const P = r.P.filter(p => p[2] > r.X0 - 3 && p[2] < r.X1 + 3); layRails(P, () => .028, tracks); for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], h = 5.9; wires.cyl([a[0], gy(a[0], a[1]) + h, a[1]], [b[0], gy(b[0], b[1]) + h, b[1]], .012, [40, 38, 36], L.PAINT, 3) } }
  // улица с путями продолжается и за краем карты: издали не видно, что город кончается
  tracks.forEach(({ P }, ri) => { const E = Math.min(D.city.x0, 0), Z0 = D.city.z0; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; if (a[0] > E + 3 && b[0] > E + 3 && a[1] > Z0 + 3 && b[1] > Z0 + 3) continue; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, mx = -(b[1] - a[1]) / l, mz = (b[0] - a[0]) / l, w = a[0] < -1000, q = (p, o, u = 0) => { const X = p[0] + mx * o, Z = p[1] + mz * o; return [X, gy(X, Z) + .26 * clamp(Math.max(E + 3 - X, Z0 + 3 - Z) / 14, 0, 1) + .012 * ri + u, Z] }; const S = w ? [[-3.4, 2.6, [214, 210, 202], L.PAVE], [2.6, 7.4, [222, 218, 210], L.PAVE]] : [[-4.7, -2.6, [222, 218, 210], L.PAVE], [-2.6, 2.6, [255, 255, 255], L.ASPH], [2.6, 7.4, [255, 255, 255], L.ASPH], [7.4, 11, [222, 218, 210], L.PAVE]]; for (const [o0, o1, c, t] of S) g.quad(q(a, o1), q(b, o1), q(b, o0), q(a, o0), c, t) } });
  const lift = (x, z) => { const m = Math.max(D.city.x0 + 4 - x, D.city.z0 + 4 - z); return .022 + .29 * clamp(m / 14, 0, 1) + .014 * clamp(m, 0, 1) };
  for (const [ri, { P }] of tracks.entries()) {
    yield;     layRails(P, lift, null, tracks[1 - ri].P); let nx = 0, nz = 0, np = 0; let last = null;
    yield; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l; const mx = -tz, mz = tx; if (!i) { nx = mx; nz = mz } const vis = true;
      if (vis) { const h = 5.9, u = [a[0], gy(a[0], a[1]) + h, a[1]], v = [b[0], gy(b[0], b[1]) + h, b[1]]; wires.cyl(u, v, .012, [40, 38, 36], L.PAINT, 3) }
      if (vis && a[2] >= np) { np = a[2] + 34; const sd = ri ? 1 : -1; const other = D.city.rails[1 - ri]; let o = sd * 3.4; { let d1 = 1e9, d2 = 1e9; for (let k = 0; k < other.length; k += 2) { d1 = Math.min(d1, Math.hypot(other[k] - a[0] - mx * 3.4, other[k + 1] - a[1] - mz * 3.4)); d2 = Math.min(d2, Math.hypot(other[k] - a[0] + mx * 3.4, other[k + 1] - a[1] + mz * 3.4)) } o = d1 > d2 ? 3.4 : -3.4 } const jf = Math.abs(jafD(a[0], a[1])) < 6; if (jf) o *= 1.24; const X = a[0] + mx * o, Z = a[1] + mz * o, y = gy(X, Z); if (jf) { const k = Math.sign(-o); pole(g, X, Z, mx * k, mz * k); (D.poles ||= []).push([X, Z]) } else g.lathe(X, y - .1, Z, [[.17, 0], [.17, .5], [.1, .55], [.075, 7.4], [0, 7.45]], 8, [74, 84, 84], L.PAINT); g.cyl([X, y + 6.7, Z], [a[0], y + 6.55, a[1]], .035, [74, 84, 84], L.PAINT, 5); g.cyl([a[0], y + 6.55, a[1]], [a[0], y + 5.9, a[1]], .015, DARK, L.PAINT, 3); if (a[0] > -1500 && !(jf && hash(np, 5) < .45)) { const r = Math.atan2(tx, tz); D.flags.push({ x: X, y: y + (jf ? 3.8 : 4.9), z: Z, s: 1.2, r: Math.atan2(-mz * o, mx * o) + .5, wall: 1, mast: 1 }); if (hash(np, 3) < .5) D.flags.push({ x: X, y: y + (jf ? 3.8 : 4.9), z: Z, s: 1.2, r: Math.atan2(-mz * o, mx * o) + Math.PI + .5, wall: 1, mast: 1 }) } }
      nx = mx; nz = mz }
    addMesh(g, false); addMesh(wires, false); g = new Geo(20000); wires = new Geo(8000)
  }
  // платформы и навесы остановок
  for (const q of plats) { yield; buildPlat(g, q) }
  // зебры
  for (const [x, z, a, hw] of D.city.cross) { const t = [Math.cos(a), Math.sin(a)], n = [-t[1], t[0]]; for (let o = -hw + .4; o < hw; o += 1) { const P = (s, e) => { const X = x + t[0] * s + n[0] * e, Z = z + t[1] * s + n[1] * e; return [X, gy(X, Z) + .02, Z] }; // полоса кладётся только на асфальт: на поребрик и островок не заходит
    const on = s => [o, o + .25, o + .5].every(e => { const q = P(s, e); return curb(q[0], q[2]) > .04 }); let a = null; for (let s = -1.5; s <= 1.76; s += .25) { const v = s < 1.51 && on(s); if (v && a === null) a = s; if (!v && a !== null) { const b = s - .25; if (b - a > .45) g.quad(P(a, o + .5), P(b, o + .5), P(b, o), P(a, o), [232, 230, 224], L.PAINT); a = null } } } }
  // разметка
  for (const [k, hw, , p] of D.city.roads) { if (hw < 4) continue; let s = 0; for (let i = 0; i < p.length - 2; i += 2) { const { F, l } = segF(p[i], p[i + 1], p[i + 2], p[i + 3]); for (let q = 1; q < l - 2; q += 5) { const Y = (a, d) => { const v = F.p(a, 0, d); v[1] = gy(v[0], v[2]) + .018; return v }; g.quad(Y(q, .06), Y(q + 2, .06), Y(q + 2, -.06), Y(q, -.06), [226, 224, 216], L.PAINT) } } } addMesh(g, false)
}
/** Скамейки и урны (сами фонари в js/lamps.js). */
export function buildBenches() {
  const n = new Geo(400), w = [140, 98, 60]; for (const z of [-.16, 0, .16]) n.box([0, .44, z], [1, 0, 0], [0, 0, 1], 1.7, .04, .12, w, L.WOOD, false); for (const y of [.6, .76]) n.box([0, y, -.24], [1, 0, 0], [0, 0, 1], 1.7, .11, .03, w, L.WOOD); for (const x of [-.7, .7]) { n.box([x, -.05, 0], [1, 0, 0], [0, 0, 1], .06, .49, .44, IRON, L.PAINT); n.box([x, .44, -.26], [1, 0, 0], [0, 0, 1], .06, .45, .04, IRON, L.PAINT) }
  const bl = D.city.benches.map(b => ({ x: b[0], z: b[1], r: hash(b[0]) * 6 })); const T = tracks[0]; if (T) for (let i = 20; i < T.P.length; i += 23) { const p = T.P[i], q = T.P[i + 1] || p; if (p[0] < -1500 || p[0] > -230 || p[1] < -1100) continue; const a = Math.atan2(q[1] - p[1], q[0] - p[0]); for (const o of [7.4, -9.6]) if (hash(i, o) < .6) bl.push({ x: p[0] - Math.sin(a) * o, z: p[1] + Math.cos(a) * o, r: -a + (o < 0 ? 0 : Math.PI) }) } D.benches = bl; scatter(n.geometry(), cityMat, bl, { dist: 160 });
  // урны: вид зависит от улицы и района (js/street.js)
  const ur = {}; for (const q of [...D.city.bins.map(b => ({ x: b[0], z: b[1] })), ...bl.filter((_, i) => i % 3 === 0).map(b => ({ x: b.x + 1.4, z: b.z }))]) { q.r = hash(q.x, q.z) * 6; (ur[litterKind(q.x, q.z)] ||= []).push(q) } for (const k in ur) scatter(litterTpl(k).geometry(), cityMat, ur[k], { dist: 110 })
}
// ---------- флаги Израиля (сама ткань в flags.js)
export function placeFlags() { // флаги на площадях, воротах и домах
  const F = D.flags, add = (x, z, h, s, r = 0) => F.push({ x, z, y: gy(x, z) + h - s * .55, s, r, pole: h }); for (const [x, z] of [[-330, -372], [-318, -364], [-306, -356], [-294, -348]]) add(x, z, 9, 2, -.3); add(-46, 6, 10, 2.6); add(-60, -8, 8, 1.9); add(-40, 26, 8, 1.9); add(405, 235, 9, 2.2); add(338, 178, 8, 1.8); add(-1190, -905, 9, 2.2); add(560, 26, 8, 2); add(556, 48, 8, 2); add(552, 70, 8, 2);
  D.bld.forEach((b, i) => { if (b[0] > 2 || b[3] || hash(i, 77) > (b[6] ? .10 : .13)) return; const r = b[8], n = r.length / 2; for (let k = 0; k < n; k++) if (+b[9][k] >= 2) { const j = (k + 1) % n, x1 = r[k * 2] / 10, z1 = r[k * 2 + 1] / 10, x2 = r[j * 2] / 10, z2 = r[j * 2 + 1] / 10, l = Math.hypot(x2 - x1, z2 - z1); if (l < 4) continue; if (b[6] && (x1 < 230 || z1 < 10)) return; const sg = b[11], nx = (z2 - z1) / l * sg, nz = -(x2 - x1) / l * sg, mx = (x1 + x2) / 2 + nx * .12, mz = (z1 + z2) / 2 + nz * .12, y = b[4] - 700 + (b[6] ? 5.4 : 7.4); if (y + 1 > b[4] - 700 + b[1]) return; F.push({ x: mx, z: mz, y, s: 1.05, r: Math.atan2(-nz, nx) + .5, wall: 1 }); return } });
  // гирлянды флажков над Яффо и Бен-Иегуда
  D.city.edges.forEach((e, i) => { const n = D.city.names[e[7]]; if (!n || e[4] || !/^Ben Yehuda|Yoel Moshe|Nahalat|HaRav Kook|Lunz|Dorot|Mamilla/.test(n[1]) || !/pedestrian|living/.test(e[2])) return; const p = e[6]; let s = 6, a = 0; for (let j = 0; j < p.length - 2; j += 2) { const l = Math.hypot(p[j + 2] - p[j], p[j + 3] - p[j + 1]); while (s < a + l) { const t = (s - a) / l, x = lerp(p[j], p[j + 2], t), z = lerp(p[j + 1], p[j + 3], t), nx = -(p[j + 3] - p[j + 1]) / l, nz = (p[j + 2] - p[j]) / l, w = e[3] + 1.2, y = gy(x, z) + 5.2; D.bunting.push([[x - nx * w, y, z - nz * w], [x + nx * w, y, z + nz * w]]); s += 13 } a += l } });
  const T = tracks[0]; if (T) for (let i = 60; i < T.P.length - 1; i += 24) { const p = T.P[i], q = T.P[i + 1]; if (p[0] < -1480 || p[0] > -330 || p[1] < -1080) continue; const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l, nz = (q[0] - p[0]) / l, y = gy(p[0], p[1]) + 7.6; D.bunting.push([[p[0] - nx * 10, y, p[1] - nz * 10], [p[0] + nx * 10, y, p[1] + nz * 10]]) }
}
