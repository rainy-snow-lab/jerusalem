// Машины: стоящие и едущие.
import { THREE, D, U, Q, gy, rng, lerp, clamp, scene, camera } from './core.js';
import { beginRiders, putRider, endRiders } from './rider.js';
import { putVeh, beginVeh, endVeh, prams } from './veh.js';
import { trams, drawTrams } from './tram.js';
import { number } from './plates.js';
import { tracks, platAt } from './props.js';
import { cars, SIZE, stepCars, inTheWay } from './drive.js';
import { block, shove, curb } from './ways.js';
import { boxHit, inside } from './city.js';
import { curbAt } from './curb.js';
// ---------- машины
const parked = []; const COL = [0xf2f2ef, 0xf2f2ef, 0xeceae4, 0xb4b8bc, 0xb4b8bc, 0x6a7076, 0x24262a, 0x101114, 0x7c1713, 0x16386e, 0x8a7a5c].map(c => new THREE.Color(c)); let PN = [], pt = 0; const TINT = { bike: [0x8c1512, 0x15365e, 0x1e5a34, 0x202020, 0xd8d8d4], vespa: [0xc92018, 0xe8e2d0, 0x9fc4c0, 0x20242a, 0xf0b41c, 0xf2f2ef] }; for (const k in TINT) TINT[k] = TINT[k].map(c => new THREE.Color(c));
const pose = (x, z, h, l) => { const sx = Math.sin(h), sz = Math.cos(h), ya = gy(x + sx * l, z + sz * l), yb = gy(x - sx * l, z - sz * l); eu.set(-Math.atan2(ya - yb, 2 * l), h, 0); return M.compose(pv.set(x, (ya + yb) / 2 + .015, z), qt.setFromEuler(eu), one) };
/** Стоящая машина: колёса на тротуаре выше, чем на дороге. */
const stand = p => { const sx = Math.sin(p.h), sz = Math.cos(p.h), l = p.l, b = p.k === 'vespa' || p.k === 'bike' ? 0 : .72, y = (f, s) => gy(p.x + sx * f + sz * s, p.z + sz * f - sx * s); if (!b) return pose(p.x, p.z, p.h, l); const a = y(l, b), c = y(l, -b), d = y(-l, b), e = y(-l, -b); eu.set(-Math.atan2(a + c - d - e, 4 * l), p.h, Math.atan2(a + d - c - e, 4 * b)); return M.compose(pv.set(p.x, (a + c + d + e) / 4 + .015, p.z), qt.setFromEuler(eu), one) };
export const moving = cars, parkedCars = parked;
export function* buildCars() {
  const r = rng(17), KIND = ['suv', 'duster', 'sedan', 'suv', 'sedan', 'prius', 'duster', 'van']; const free = (x, z) => { if (platAt(x, z) > 0) return false; for (const t of tracks) for (let i = 0; i < t.P.length; i += 2) if (Math.abs(t.P[i][0] - x) < 9 && Math.hypot(t.P[i][0] - x, t.P[i][1] - z) < 9) return false; return Math.hypot(x + 341, z - 554) > 25 && !(x > -284 && x < -255 && z > 558 && z < 695) };
  // дома по клеткам: машина не стоит ни в стене, ни внутри дома
  const BG = new Map(); for (const b of D.bld) { if (!b || b.skip || b[7] || b[3] || b[0] === 7) continue; const p = b[8]; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]) } for (let i = Math.floor(x0 / 200); i <= x1 / 200; i++) for (let j = Math.floor(z0 / 200); j <= z1 / 200; j++) { const k = i + ',' + j; if (!BG.has(k)) BG.set(k, []); BG.get(k).push(p) } }
  const clear = (k, x, z, h) => { const [L, w] = SIZE[k] || [1.7, .25]; return !boxHit(x, z, h, L / 2, w) && !(BG.get(Math.floor(x / 20) + ',' + Math.floor(z / 20)) || []).some(p => inside(p, x * 10, z * 10)) };
  yield; for (let i = parked.length; i--;) if (parked[i].k !== 'bike' && !clear(parked[i].k, parked[i].x, parked[i].z, parked[i].h)) parked.splice(i, 1);
  // мусорный бак, столб или дерево на этом месте
  const thing = (k, x, z, h) => { const [L, w] = SIZE[k] || [1.7, .25], s = Math.sin(h), c = Math.cos(h); return [-1, -.33, .33, 1].some(f => shove({ x: x + s * f * (L / 2 - w), z: z + c * f * (L / 2 - w) }, w - .2)) };
  const add = (k, x, z, h, c, l) => { if (free(x, z) && (k === 'bike' || !D.noPark?.(x, z)) && (k === 'bike' || curb(x, z) < 1.5) /* у края, а не посреди широкой дороги */ && clear(k, x, z, h) && (k === 'bike' || !thing(k, x, z, h))) parked.push({ k, x, z, c, h, l }) };
  for (const e of D.city.edges) if (!e[4] && (e[2] === 'residential' || e[2] === 'tertiary') && e.len > 12) for (let s = 7; s < e.len - 7; s += 6) { yield; const o = {}; walkAt(e, s, o); let sd = r() < .7 ? 1 : -1; const w = e[3] - .1, bad = v => curbAt(o.x - o.dz * w * v, o.z + o.dx * w * v, -o.dz * v, o.dx * v) > 1; if (bad(sd)) sd = bad(-sd) ? 0 : -sd; /* у красно-белого и красно-жёлтого поребрика не стоят */ const x = o.x - o.dz * w * sd, z = o.z + o.dx * w * sd, h = Math.atan2(o.dx * sd, o.dz * sd), q = r(); if (q < .34 || !sd) continue; if (q < .42) { const n = 2 + r() * 3 | 0; for (let i = 0; i < n; i++) { const u = (i - n / 2) * .9; add('vespa', x + o.dx * u - o.dz * .6 * sd, z + o.dz * u + o.dx * .6 * sd, h + 1.35 + r() * .2, TINT.vespa[r() * 6 | 0], .4) } } else { const k = KIND[r() * KIND.length | 0]; const m = sd * ([.35, .15].find(v => clear(k, x - o.dz * v * sd, z + o.dx * v * sd, h) && !thing(k, x - o.dz * v * sd, z + o.dx * v * sd, h)) || 0); /* чуть на тротуар, чтобы автобус прошёл */ add(k, x - o.dz * m, z + o.dx * m, h + (r() - .5) * .04, k === 'van' ? COL[0] : COL[r() * COL.length | 0], 1.4) } }
  // велосипеды у стен на пешеходных улицах
  for (const e of D.city.edges) if (e[4] && !e[5] && e.len > 25 && r() < .30 && e[6][0] < 120) { const o = {}; walkAt(e, e.len * (.2 + r() * .6), o); const sd = r() < .5 ? 1 : -1, w = e[3] - .25; add('bike', o.x - o.dz * w * sd, o.z + o.dx * w * sd, Math.atan2(o.dx, o.dz) + (r() - .5) * .25, TINT.bike[r() * 5 | 0], .5) }
for (const p of [...D.olivePark || [], ...D.groupPark || []]) parked.push({ ...p, c: COL[p.k === 'prius' || p.k === 'van' ? 0 : p.ci] });
  // у дорожных знаков: ни на столбе, ни в запретной зоне (стоянки из fill.js и других файлов)
  yield; if (D.signIn) for (let i = parked.length; i--;) if (parked[i].k !== 'bike' && (D.noPark(parked[i].x, parked[i].z) || D.signIn(parked[i], SIZE[parked[i].k]))) parked.splice(i, 1);
  yield; { const t = performance.now(), w = yield* inTheWay(parked); for (let i = parked.length; i--;) if (w.has(parked[i])) parked.splice(i, 1); console.log('CARS с дороги убрано', w.size, 'за', Math.round(performance.now() - t), 'мс') }
  yield; const n = { suv: 8, duster: 7, sedan: 10, prius: 11, van: 5, bus: 6, bus2: 4, vespa: 5 }; for (const k in n) for (let i = 0; i < n[k]; i++) cars.push({ k, spin: 0, br: 0, st: 0, c: k === 'prius' || k === 'van' || k.startsWith('bus') ? COL[0] : k === 'vespa' ? TINT.vespa[i % 6] : COL[i % COL.length], on: false, r: r(), pl: number(k, r) }); for (const p of parked) if (p.k !== 'bike') p.pl = number(p.k, r); for (const p of parked) if (SIZE[p.k] && p.k !== 'vespa') { const [L, w] = SIZE[p.k], s = Math.sin(p.h), c = Math.cos(p.h); for (const f of [-1, -.33, .33, 1]) block(p.x + s * f * (L / 2 - w), p.z + c * f * (L / 2 - w), w) } else block(p.x, p.z, .4)
}
const walkAt = (e, s, o) => { const c = e.cum, p = e[6]; let i = 0; while (i < c.length - 2 && c[i + 1] < s) i++; const l = c[i + 1] - c[i] || 1, t = clamp((s - c[i]) / l, 0, 1); o.x = lerp(p[i * 2], p[i * 2 + 2], t); o.z = lerp(p[i * 2 + 1], p[i * 2 + 3], t); o.dx = (p[i * 2 + 2] - p[i * 2]) / l; o.dz = (p[i * 2 + 3] - p[i * 2 + 1]) / l; return o };
const ST = [0, 0, 0, 0], cdv = new THREE.Vector3(); const M = new THREE.Matrix4(), qt = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), one = new THREE.Vector3(1, 1, 1), pv = new THREE.Vector3();
export function updateCars(dt, pl) {
  beginVeh(); beginRiders(); const cd = camera.getWorldDirection(cdv), vis = (x, z, r) => { const dx = x - camera.position.x, dz = z - camera.position.z; return dx * cd.x + dz * cd.z > -r - 5 || dx * dx + dz * dz < 900 };
  stepCars(dt, pl, trams, (x, z, r) => { const dx = x - camera.position.x, dz = z - camera.position.z; return dx * cd.x + dz * cd.z > Math.hypot(dx, dz) * .25 - r });
  for (const c of cars) { if (!c.on || !vis(c.x, c.z, 7)) continue; const ya = gy(c.fx, c.fz), yb = gy(c.bx, c.bz), wb = SIZE[c.k][2] * 2; eu.set(-Math.atan2(ya - yb, wb) + clamp(-c.acc * .0065, -.02, .03) * (c.k === 'vespa' ? .3 : 1), c.h, c.k === 'vespa' ? -clamp(c.v * c.v * Math.tan(c.st) / wb / 9.8, -.5, .5) : clamp(c.v * c.v * Math.tan(c.st) / wb * .008, -.03, .03)); ST[0] = c.spin % 6.28318; ST[1] = c.st; ST[2] = c.br; ST[3] = 1; putVeh(c.k === 'bus2' ? 'bus2a' : c.k, M.compose(pv.set(c.x, (ya + yb) / 2 + .015, c.z), qt.setFromEuler(eu), one), Math.hypot(c.x - pl.x, c.z - pl.z), c.c, ST, c.pl); if (c.k === 'vespa') putRider(c, M, Math.hypot(c.x - pl.x, c.z - pl.z), performance.now() / 1000);
    if (c.k === 'bus2') { const yh = ya + (yb - ya) * (2.95 + 5.24) / 5.9, yw = gy(c.ax, c.az); eu.set(-Math.atan2(yh - yw, 3.62), c.th, 0); let th = c.h - c.th; th -= Math.round(th / 6.28318) * 6.28318; ST[1] = th; putVeh('bus2b', M.compose(pv.set(c.hx, yh + .015, c.hz), qt.setFromEuler(eu), one), Math.hypot(c.hx - pl.x, c.hz - pl.z), c.c, ST, c.pl) } }
  // стоящие машины и вагоны трамвая
  ST[0] = ST[1] = ST[2] = ST[3] = 0; pt -= dt; if (pt < 0) { pt = .4; PN = parked.filter(p => { p.d = Math.hypot(p.x - pl.x, p.z - pl.z); return p.d < (Q.mobile ? 130 : 210) }).sort((a, b) => a.d - b.d); for (const p of PN) if (!p.m) p.m = stand(p).clone() } for (const p of PN) if (vis(p.x, p.z, 4)) putVeh(p.k, p.m, Math.hypot(p.x - pl.x, p.z - pl.z), p.c, ST, p.pl);
  ST[0] = ST[1] = ST[2] = ST[3] = 0; ST[2] = -1; for (const q of prams) if (vis(q[1], q[2], 1)) putVeh(q[0], pose(q[1], q[2], q[3], .32), Math.hypot(q[1] - pl.x, q[2] - pl.z) * 1.4, q[4], (ST[0] = q[5] || 0, ST)); ST[0] = ST[2] = 0;
  drawTrams(pl, vis); endVeh(); endRiders();
}
