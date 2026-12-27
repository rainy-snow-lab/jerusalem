// Смотровая площадка Рехавам на Масличной горе: весь Иерусалим как на ладони.
import { D, gy, lerp, clamp, scene } from './core.js';
import { Geo, L, sign } from './geo.js';
import { frame, hash, pick } from './city.js';
import { block } from './ways.js';
import { cells } from './props.js';
const ST = [240, 234, 220], CAP = [246, 242, 232], X = [1, 0, 0], Z = [0, 0, 1], C = [1424, 93], N = 7, W = 1.15, H = .48; // амфитеатр: семь каменных ступеней к склону
export const VP = { x0: 1413, x1: 1446.5, z0: 62, z1: 124 };
let Y = 0; const E = 1424, lev = x => x >= E ? Y : Y - Math.min(N, Math.floor((E - x) / W) + 1) * H, half = x => 25 - (E - x) * .9;
const roadY = (x, z) => lerp(D.gyo(1446.4, z), D.gyo(1454.4, z), (x - 1446.4) / 8) + .22; // дорога лежит по склону, иначе земля накрывает её верхний край
export const atOlives = x => x > D.city.x0 + D.city.w;
export function clampOlives(q) { q.x = clamp(q.x, E - N * W + .5, VP.x1 - .5); const z = q.x < E ? 24.4 - Math.max(0, E - q.x) * .9 : 30; q.z = clamp(q.z, C[1] - z, C[1] + z) }
const stair = z => [-9.5, 0, 9.5].some(o => Math.abs(z - C[1] - o) < .8);
export function tuneOlives() {
  for (let z = 62; z <= 124; z += 6) for (const x of [1424, 1435, 1446]) Y = Math.max(Y, D.gyo(x, z)); Y += .12; console.log('OLIVES', Y.toFixed(1), [1405, 1416, 1424, 1435, 1446, 1456].map(x => [64, 93, 122].map(z => D.gyo(x, z).toFixed(1))).join(' | ')); (D.flats_ ||= []).push({ x0: E - N * W, x1: VP.x1, z0: VP.z0, z1: VP.z1, y: (x, z) => Math.abs(z - C[1]) > (x < E ? half(x) : 31) ? null : x < E && stair(z) ? Y - (E - x) / W * H : lev(x) }, { x0: VP.x1, x1: 1456, z0: 60, z1: 132, y: roadY });
  D.olivePark = [['prius', 72], ['suv', 81], ['van', 92], ['prius', 103], ['sedan', 112]].map(([k, z], i) => ({ k, x: 1448, z, h: Math.PI, l: 1.4, ci: i * 2 }));
  D.oliveSkip = (x, z) => x > 1408 && x < 1456 && z > 52 && z < 134; const r = i => hash(i, 77);
  D.oliveStand = []; for (let i = 0; i < 13; i++) { const x = 1425.4 + r(i) * 2.2, z = 70 + i * 3.6 + r(i + 40); D.oliveStand.push([x, z, -Math.PI / 2 + (r(i + 9) - .5) * .8, pick(['photo', 'photo', 'idle', 'talk', 'phone'], r(i + 3))]) } D.oliveStand.push([1417.2, 87.2, -1.7, 'photo'], [1417.1, 88.1, -1.4, 'idle'], [1417.3, 111, -1.9, 'talk'], [1436, 84, .4, 'talk'], [1436.7, 84.7, -2.6, 'idle'], [1435.4, 101, 1.8, 'talk'], [1436.6, 100.8, -1.5, 'phone']);
  const T = (k, x, z, s) => D.city.trees.push([x, z, k, gyG(x, z), s]); for (let i = 0; i < 7; i++) T(i % 3 ? 3 : 2, 1444.6, 66 + i * 9, .8 + r(i) * .3); for (const [k, x, z, s] of [[1, 1441, 58, 1.2], [2, 1432, 55, 1.1], [2, 1441, 131, 1.2], [3, 1433, 130, 1], [3, 1428, 57, .9], [2, 1420, 131, .9]]) T(k, x, z, s)
}
const gyG = (x, z) => Math.abs(z - C[1]) < 31 && x >= E && x < VP.x1 ? Y : D.gyo(x, z);
export function buildOlives() {
  const g = new Geo(30000), z0 = C[1] - 31, z1 = C[1] + 31, low = D.gyo(1408, 93) - 5;
  g.quad([E, Y, z1], [VP.x1, Y, z1], [VP.x1, Y, z0], [E, Y, z0], [236, 228, 212], L.FLAG); for (const [z, s] of [[z0, -1], [z1, 1]]) { const F = s < 0 ? frame(VP.x1, z, -1, 0, 0, -1) : frame(E, z, 1, 0, 0, 1), l = VP.x1 - E; g.quad(F.p(0, low), F.p(l, low), F.p(l, Y), F.p(0, Y), ST, L.RUBBLE); g.box(F.p(l / 2, Y, -.2), F.t, F.n, l, .8, .4, ST, L.DRESS); g.box(F.p(l / 2, Y + .8, -.2), F.t, F.n, l, .1, .5, CAP, L.SAWN) }
  for (let i = 0; i < N; i++) { const x1 = E - i * W, y = Y - (i + 1) * H, h = half(x1 - W / 2); g.box([x1 - W / 2, low, C[1]], X, Z, W, y - low, h * 2, i % 2 ? ST : CAP, L.DRESS, true, CAP, L.SAWN); g.box([x1 - .22, y + H - .1, C[1]], X, Z, .5, .1, (h + .5) * 2, CAP, L.SAWN) }
  g.quad([E, Y - H - .1, C[1] - 25.5], [E, Y - H - .1, C[1] + 25.5], [E, Y, C[1] + 25.5], [E, Y, C[1] - 25.5], ST, L.DRESS); for (const [z0, z1] of [[C[1] - 31, C[1] - 24], [C[1] + 24, C[1] + 31]]) g.quad([E, low, z0], [E, low, z1], [E, Y, z1], [E, Y, z0], ST, L.DRESS); // лицо верхней площадки
  for (const o of [-9.5, 0, 9.5]) for (let i = 0; i < N * 2; i++) g.box([E - (i + .5) * W / 2, low, C[1] + o], X, Z, W / 2, Y - (i + .5) * H / 2 - low, 1.6, [224, 214, 196], L.SAWN);
  { // край верхней площадки: столбики с цепью, проходы к лестницам открыты
    for (let z = -24; z <= 24; z += 2.4) { if (stair(C[1] + z)) continue; g.lathe(E + .5, Y, C[1] + z, [[.11, 0], [.11, .08], [.05, .14], [.045, .86], [.08, .9], [.02, 1]], 8, [58, 62, 66], L.PAINT); if (!stair(C[1] + z + 2.4) && !stair(C[1] + z + 1.2) && z < 22) for (const h of [.5, .82]) { let p = [E + .5, Y + h, C[1] + z]; for (let k = 1; k <= 5; k++) { const t = k / 5, q = [E + .5, Y + h - Math.sin(t * Math.PI) * .13, C[1] + z + t * 2.4]; g.cyl(p, q, .013, [58, 62, 66], L.PAINT, 4); p = q } } } }
  { const xb = E - N * W, h = half(xb + W / 2), F = frame(xb, C[1] - h, 0, 1, -1, 0); g.box(F.p(h, Y - N * H, -.2), F.t, F.n, h * 2, .62, .4, ST, L.DRESS); g.box(F.p(h, Y - N * H + .62, -.2), F.t, F.n, h * 2, .1, .5, CAP, L.SAWN) }
  { // стела с названием и панорама
    const x = 1437, z = 93, u = sign('מצפור רחבעם', 'Rehavam Lookout'); g.box([x, Y, z], X, Z, .5, 1.7, 3.6, ST, L.DRESS, true, CAP, L.SAWN); g.quad([x - .26, Y + .55, z - 1.6], [x - .26, Y + .55, z + 1.6], [x - .26, Y + 1.45, z + 1.6], [x - .26, Y + 1.45, z - 1.6], [96, 78, 56], L.SIGN, [u[0], u[1], u[2], u[1], u[2], u[3], u[0], u[3]]); block(x, z - 1.2, .6); block(x, z, .6); block(x, z + 1.2, .6);
    const p = sign('הר הבית · העיר העתיקה', 'Temple Mount · Old City'); for (const o of [-14, 14]) { const xx = 1425.6, zz = C[1] + o; g.box([xx, Y, zz], X, Z, .4, .85, 2, ST, L.DRESS); g.quad([xx + .32, Y + .86, zz + 1], [xx + .32, Y + .86, zz - 1], [xx - .3, Y + 1.12, zz - 1], [xx - .3, Y + 1.12, zz + 1], [52, 84, 120], L.SIGN, [p[0], p[1], p[2], p[1], p[2], p[3], p[0], p[3]]); block(xx, zz, .9) } }
  for (const z of [72, 82, 104, 114]) { for (const s of [-.8, .8]) g.box([1433, Y, z + s], X, Z, .46, .42, .3, CAP, L.SAWN); for (let k = 0; k < 4; k++) g.box([1433 - .17 + k * .115, Y + .42, z], X, Z, .09, .045, 2.1, [150, 104, 66], L.WOOD, false); block(1433, z, .7) }
  for (let i = 0; i < 6; i++) { const z = 67.5 + i * 10.2; if (Math.abs(z - 93) < 3) continue; g.box([1440.5, Y, z], X, Z, 1.2, .5, 4.4, ST, L.RUBBLE, true, [96, 74, 54], L.EARTH); for (let q = 0; q < 6; q++) (D.flora ||= []).push([pick(['lavender', 'rosemary', 'rose', 'geranium', 'oleander'], hash(i, 5)), 1440.5, z - 1.8 + q * .72, { y: Y + .48, s: .9 }]); for (const o of [-1.5, 0, 1.5]) block(1440.5, z + o, .8) }
  // дорога к гостинице и автобусы у бордюра
  for (let z = 60; z < 130; z += 5) { const q = (x0, x1, c, l, u = 0) => g.quad([x0, roadY(x0, z + 5) + u, z + 5], [x1, roadY(x1, z + 5) + u, z + 5], [x1, roadY(x1, z) + u, z], [x0, roadY(x0, z) + u, z], c, l); q(1446.4, 1454.4, [255, 255, 255], L.ASPH); if (z < 80 || z > 95) { q(1454.4, 1456, CAP, L.SAWN, .12); g.quad([1454.4, roadY(1454.4, z) - .1, z], [1454.4, roadY(1454.4, z + 5) - .1, z + 5], [1454.4, roadY(1454.4, z + 5) + .12, z + 5], [1454.4, roadY(1454.4, z) + .12, z], CAP, L.SAWN) } else q(1454.4, 1456.4, [255, 255, 255], L.ASPH);
    { const a = roadY(1446.5, z), b = roadY(1446.5, z + 5), u = Math.max(Y, a, b) + .02, d = Math.min(Y, a, b) - .4; g.box([1446.5, d, z + 2.5], X, Z, .34, u - d, 5, CAP, L.SAWN) } if (z % 10 === 0) g.quad([1450.4, roadY(1450.4, z + 3) + .012, z + 3], [1450.55, roadY(1450.55, z + 3) + .012, z + 3], [1450.55, roadY(1450.55, z) + .012, z], [1450.4, roadY(1450.4, z) + .012, z], [240, 240, 236], L.PAINT) }
  for (const [px, pz, rgb] of [[1427, 63.4, 0], [1427, 122.6, 0]]) { g.lathe(px, Y, pz, [[.16, 0], [.16, .1], [.06, .14], [.045, 7.6], [.09, 7.7], [.01, 7.85]], 10, [226, 226, 224], L.PAINT); D.flags.push({ x: px, y: Y + 6.3, z: pz, s: 2, r: .4, top: Y + 7.7 }) }
  for (let i = 0; i < 150; i++) { const a = hash(i, 21) * 6.283, d = 26 + hash(i, 22) * 62, x = C[0] + 10 + Math.cos(a) * d, z = C[1] + Math.sin(a) * d * 1.2; if (x < 1417 && x > 1340 || D.oliveSkip(x, z) && x > 1412 || x > 1445 && x < 1457 || x > 1456 && x < 1503 && z > 48 && z < 115) continue; (D.flora ||= []).push([pick(['wild', 'wild', 'wild', 'wild', 'rosemary', 'sabra'], Math.pow(hash(i, 23), 1.15)), x, z, { y: D.gyo(x, z) - .03, s: .8 + hash(i, 24) * .6 }]) }
  const m = g.mesh(true); scene.add(m); m.geometry.computeBoundingSphere(); cells.push([m, C[0], C[1], 700]);
}
