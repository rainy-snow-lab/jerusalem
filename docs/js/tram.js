// Трамвай Красной линии: составы из двух вагонов Citadis 302, конечные с оборотом, двери, места, пассажиры, машинист и посадка.
import { RIDE } from './folk.js';
import { THREE, D, Q, gy, rng, lerp, clamp, camera } from './core.js';
import { putVeh, initPools } from './veh.js';
import { tracks, plats, platAt } from './props.js';
import { carsNear } from './drive.js';
import { crowd } from './ways.js';
import { P as PP, joinStreet, leaveStreet } from './people.js';
export const trams = []; let bell = () => { }, say = () => { }; export const setBell = f => { bell = f }, setSay = f => { say = f };
export const FL = .38, STOPS = [['שבטי ישראל', 'Шивтей-Исраэль'], ['שער שכם', 'Дамасские ворота'], ['העיריה', 'Мэрия'], ['יפו – מרכז', 'Яффо-центр'], ['הדוידקה', 'Давидка'], ['מחנה יהודה', 'Рынок Махане-Иегуда']];
const R = rng(1948), pk = a => a[R() * a.length | 0];
// ---------- состав: положение в вагоне меряется вдоль состава от его начала (b) и поперёк (o, влево, если смотреть к началу)
const LEN = { a: 7.9, b: 6.6, c: 3.5 }, UL = 32.5, GAP = .5, TL = UL * 2 + GAP, W = 1.325, MD = [], JN = [], SEATS = [], STANDS = [], DOORS = [];
for (let u = 0; u < 2; u++) { let b = u * (UL + GAP); ['a', 'b', 'c', 'b', 'a'].forEach((k, i) => { MD.push({ k, c: i < 3 ? 1 : -1, b0: b, L: LEN[k], u }); b += LEN[k]; if (i < 4) JN.push({ b, i: MD.length - 1 }) }) }
const ROWS = { a: [[.10, -1, .10], [-1.40, 1, .10], [-1.92, -1, .10], [-3.36, 1, .10]], b: [[.74, -1, 0], [-.74, 1, 0]], c: [[.80, -1, .10], [-.80, 1, .10]] };
for (const m of MD) { const B = (z, x) => ({ b: m.b0 + m.L / 2 - z * m.c, o: x * m.c, u: m.u }); for (const [z, f, p] of ROWS[m.k]) for (const e of [1, -1]) for (const x of [.575, 1.01]) SEATS.push({ ...B(z, e * x), f: f * m.c, y: p, w: x > .8 }); if (m.k === 'b') for (const z of [1.96, -1.96]) { for (const [x, d] of [[.36, .32], [-.36, -.34], [.92, .84], [-.92, .86]]) STANDS.push({ ...B(z + d * Math.sign(z), x), h: R() * 6.28 }); DOORS.push({ ...B(z, 0), w: .66 }) } if (m.k === 'a') { STANDS.push({ ...B(1.16, -.55), h: R() * 6.28 }); DOORS.push({ ...B(1.03, 0), w: .41 }) } }
const POLE = MD.filter(m => m.k === 'b').flatMap(m => [m.b0 + m.L / 2 - 1.96, m.b0 + m.L / 2 + 1.96]);
// ---------- пути: два хода, на обеих конечных поезд меняет направление и переходит на соседний путь
const at = (P, s, o) => { let a = 0, b = P.length - 1; while (b - a > 1) { const m = (a + b) >> 1; P[m][2] <= s ? a = m : b = m } const l = P[b][2] - P[a][2] || 1, k = clamp((s - P[a][2]) / l, 0, 1); o.x = lerp(P[a][0], P[b][0], k); o.z = lerp(P[a][1], P[b][1], k); o.dx = (P[b][0] - P[a][0]) / l; o.dz = (P[b][1] - P[a][1]) / l; return o };
const near = (P, x, z) => { let b = 1e9, s = 0; for (let i = 0; i < P.length - 1; i++) { const p = P[i], q = P[i + 1]; if (Math.abs(p[0] - x) > b + 4) continue; const dx = q[0] - p[0], dz = q[1] - p[1], l = dx * dx + dz * dz || 1, t = clamp(((x - p[0]) * dx + (z - p[1]) * dz) / l, 0, 1), d = Math.hypot(p[0] + dx * t - x, p[1] + dz * t - z); if (d < b) { b = d; s = p[2] + (q[2] - p[2]) * t } } return { s, d: b } };
const cum = L => { let s = 0; return L.map((p, i) => { if (i) s += Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]); return [p[0], p[1], s] }) };
export const runs = [];
/** Ход: от носа поезда на конечной пути ta назад, съезд на путь tb и по нему до следующей конечной. */
function makeRun(ta, sa, tb, sb, X) { const L = [], o = {}, T = TL + 6; for (let s = 0; s <= T; s += 1.5) { at(ta.P, sa - s, o); L.push([o.x, o.z]) } const e = at(ta.P, sa - T - X, {}), s1 = near(tb.P, e.x, e.z).s; for (let s = 1.5; s < X; s += 1.5) { const k = s / X, w = k * k * (3 - 2 * k), a = at(ta.P, sa - T - s, {}), b = at(tb.P, s1 - X + s, o); L.push([lerp(a.x, b.x, w), lerp(a.z, b.z, w)]) } for (let s = s1; s < sb; s += 1.5) { at(tb.P, s, o); L.push([o.x, o.z]) } at(tb.P, sb, o); L.push([o.x, o.z]); const P = cum(L); return { P, len: P[P.length - 1][2], X0: T, X1: T + X, stops: [] } }
const idx = n => STOPS.findIndex(e => e[0] === n);
/** Считает ходы и остановки. Вызывается до укладки рельсов, чтобы съезды были на улице. */
export function planTrams() {
  if (runs.length) return runs; const [A, B] = tracks, end = (t, n) => { const p = plats.find(q => q.i === n && (q.t === t || q.t2 === t)), m = at(p.t.P, (p.s0 + p.s1) / 2, {}); return Math.min(near(t.P, m.x, m.z).s + TL / 2, t.len) }, sA = Math.min(end(A, 5), 3006), sB = end(B, 0);
  runs.push(makeRun(B, sB, A, sA, 46), makeRun(A, sA, B, sB, 36));
  runs.forEach((r, k) => { const t = k ? B : A; for (const p of plats) { const isl = p.t !== t; if (isl && p.t2 !== t) continue; const m = at(p.t.P, (p.s0 + p.s1) / 2, {}), last = p.i === (k ? 0 : 5); if (!last && p.i === (k ? 5 : 0)) continue; const s = last ? r.len : near(r.P, m.x, m.z).s + TL / 2, c = at(r.P, s - TL / 2, {}), q = p.at((p.s0 + p.s1) / 2, 3, {}); r.stops.push({ s, i: p.i, p, last, side: (q.x - c.x) * c.dz - (q.z - c.z) * c.dx > 0 ? 1 : -1 }) } r.stops.sort((a, b) => a.s - b.s); r.dest = k ? 0 : 5 }); return runs
}
const SIT = [...'tour1 tour2 tour3 tour4 fem1 fem2 fem3 fem4 fem5 local1 local2 local3 local4 local5 dati1 dati2 dati3 dati4 dati5 dati6 habad1 habad3 mom1 mom2 mom3 haredi1 haredi2 haredi3 rabbi1 rabbi2 rabbi3 idf1 idf2 idf3 idf4 breslov1'.split(' '), ...RIDE];
const person = (o, near) => { let av = null; for (let i = 0; i < 60 && !av; i++) { av = PP.byId[pk(SIT)] || null; if (av && i < 45 && near?.some(r => r.av === av)) av = null } /* в одном вагоне и на одной платформе без двойников */ return { av: av || PP.av[0], ph: R(), t: R(), sc: .97 + R() * .06, tr: 1, clip: 'idle', hp: 0, hb: 0, ...o } };
export function buildTrams() {
  initPools(); planTrams(); const N = 7, tot = runs[0].len + runs[1].len - TL * 2;
  for (let k = 0; k < N; k++) { let s = k / N * tot + 260, r = 0; if (s > runs[0].len - TL) { s -= runs[0].len - TL; r = 1; if (s > runs[1].len - TL) { s -= runs[1].len - TL; r = 0 } } const grp = [...MD.map(m => ({ k: 'tram_' + m.k, m })), ...JN.map(j => ({ k: 'tram_j', j }))].map(g => ({ ...g, position: new THREE.Vector3(), rotation: new THREE.Euler(0, 0, 0, 'YXZ'), visible: true, st: [0, 0, 0, 0] })); trams.push({ run: runs[r], ri: r, flip: !!r, s: s + TL, v: 7, wait: 0, door: 0, ds: 1, br: 0, grp, mod: grp.slice(0, MD.length), len: TL, riders: [], occ: new Map(), stop: null, J: MD.map(() => [0, 0, 0, 0, 0, 0]), led: 0, id: k }) }
}
/** Пассажиры и ожидающие на платформах. Вызывается, когда люди загружены. */
export function seatPeople() {
  for (const T of trams) { const n = Q.mobile ? 26 : 44; T.drv = person({ clip: 'sit' }); T.drv.av = PP.byId.local2 || PP.byId.local1 || PP.av[0]; for (let i = 0; i < n; i++) settle(T, person({}, T.riders)) }
  for (const p of plats) { if (!runs.some(r => r.stops.some(s => s.p === p))) continue; p.ppl = []; const n = Q.mobile ? 7 : 11; for (let i = 0; i < n; i++) wait(p, person({}, p.ppl), true) }
}
/** Сажает на свободное место, а если мест нет, ставит в проходной площадке. Возвращает false, когда всё занято. */
const spotFor = (T, u, b) => { const f = SEATS.filter((e, i) => (u < 0 || e.u === u) && !T.occ.has(i)), g = STANDS.map((e, i) => i).filter(i => (u < 0 || STANDS[i].u === u) && !T.occ.has('s' + i)); if (f.length > (u < 0 ? 20 : 10) || !g.length || R() < .7 && f.length) { if (!f.length) return null; const q = b === undefined ? pk(f) : f.sort((x, y) => Math.abs(x.b - b) - Math.abs(y.b - b))[Math.min(f.length - 1, R() * 8 | 0)]; return SEATS.indexOf(q) } return 's' + (b === undefined ? pk(g) : g.sort((x, y) => Math.abs(STANDS[x].b - b) - Math.abs(STANDS[y].b - b))[0]) };
const spot = k => typeof k === 'string' ? STANDS[+k.slice(1)] : SEATS[k];
function rest(r, k) { const q = spot(k), sit = typeof k !== 'string'; r.b = q.b; r.o = q.o; r.dy = sit ? q.y : 0; r.hb = sit ? (q.f > 0 ? 0 : Math.PI) : q.h + (R() - .5); r.clip = sit ? 'sit' : r.t < .35 ? 'phone' : r.t < .5 ? 'talk' : 'idle'; r.go = null }
function settle(T, r, u = -1) { const k = spotFor(T, u); if (k === null) return false; T.occ.set(k, r); r.k = k; r.T = T; rest(r, k); T.riders.push(r); return true }
function wait(p, r, now) { r.p = p; r.tr = 2; r.s1 = p.s0 + 6 + R() * (p.s1 - p.s0 - 12); r.o1 = 2 + R() * 1.1; r.st = 'wait'; if (now) { r.s = r.s1; r.o = r.o1; r.go = null; idle(r) } p.ppl.push(r) }
const idle = r => { r.clip = r.t < .3 ? 'phone' : r.t < .5 ? 'talk' : 'idle'; r.hp = -Math.PI / 2 + (R() - .5) * 1.5 };
// ---------- положение вагонов
const A = {}, B2 = {}, C = {};
const sOf = (T, b) => T.flip ? T.s - (TL - b) : T.s - b, bNose = T => T.flip ? TL : 0;
function pose(T, pl) {
  const P = T.run.P; MD.forEach((m, i) => { const J = T.J[i], g = T.mod[i]; at(P, sOf(T, m.b0), A); at(P, sOf(T, m.b0 + m.L), B2); J[0] = A.x; J[1] = gy(A.x, A.z) + .03; J[2] = A.z; J[3] = B2.x; J[4] = gy(B2.x, B2.z) + .03; J[5] = B2.z; const h = Math.atan2(A.x - B2.x, A.z - B2.z), d = Math.hypot(A.x - B2.x, A.z - B2.z) || 1; g.position.set((J[0] + J[3]) / 2, (J[1] + J[4]) / 2, (J[2] + J[5]) / 2); g.h = h; g.rotation.set(-Math.atan2(J[1] - J[4], d) * m.c, h + (m.c < 0 ? Math.PI : 0), 0, 'YXZ'); g.visible = Math.hypot(g.position.x - pl.x, g.position.z - pl.z) < 700 });
  JN.forEach((j, n) => { const g = T.grp[MD.length + n], a = T.mod[j.i], b = T.mod[j.i + 1], J = T.J[j.i]; let dh = b.h - a.h; dh -= Math.round(dh / 6.28318) * 6.28318; g.position.set(J[3], J[4], J[5]); g.rotation.set((a.rotation.x * a.m.c + b.rotation.x * b.m.c) / 2, a.h + dh / 2, 0, 'YXZ'); g.visible = a.visible });
  const hd = T.mod[T.flip ? MD.length - 1 : 0], tl = T.J[T.flip ? MD.length - 1 : 0], e = T.flip ? 3 : 0; T.fx = T.x = tl[e]; T.fy = tl[e + 1]; T.fz = T.z = tl[e + 2]; T.fh = hd.h + (T.flip ? Math.PI : 0); const c = T.J[4]; T.cx = c[3]; T.cy = c[4]; T.cz = c[5]; T.h = T.mod[4].h
}
const modOf = b => { let i = 0; while (i < MD.length - 1 && b >= MD[i + 1].b0) i++; return i };
/** Точка вагона в мире: пол, координаты и направление к началу состава. */
export function inTram(T, b, o, q) { const i = modOf(b), m = MD[i], J = T.J[i], k = clamp((b - m.b0) / m.L, 0, 1); let h = T.mod[i].h; const e = .45, to = (j, w) => { let d = T.mod[j].h - h; d -= Math.round(d / 6.28318) * 6.28318; h += d * w }; if (b - m.b0 < e && i && MD[i - 1].u === m.u) to(i - 1, .5 * (1 - (b - m.b0) / e)); else if (m.b0 + m.L - b < e && MD[i + 1]?.u === m.u) to(i + 1, .5 * (1 - (m.b0 + m.L - b) / e)); q.h = h; q.x = lerp(J[0], J[3], k) + Math.cos(h) * o; q.z = lerp(J[2], J[5], k) - Math.sin(h) * o; q.y = lerp(J[1], J[4], k) + FL - .03; return q }
/** Где точка мира относительно состава: b, o или null, если не рядом. */
export function toTram(T, x, z, q, R = 3) { let bo = R, ok = false; for (let i = 0; i < MD.length; i++) { const g = T.mod[i], m = MD[i], dx = x - g.position.x, dz = z - g.position.z, s = Math.sin(g.h), c = Math.cos(g.h), f = dx * s + dz * c, o = dx * c - dz * s; if (Math.abs(f) <= m.L / 2 + .05 && Math.abs(o) < bo) { bo = Math.abs(o); q.b = m.b0 + m.L / 2 - f; q.o = o; ok = true } } return ok ? q : null }
// ---------- дорога поезда: люди и машины уступают ему, а не он им
export const KEEP = 1.8; const ZC = 6, Z = new Map(), zk = (x, z) => (Math.floor(x / ZC) + 4096) * 8192 + Math.floor(z / ZC) + 4096; let zn = 0;
/** Едет ли рядом поезд (или тот, в котором человек). */
export const tramMoving = (p, R) => trams.some(T => T.v > .2 && (p.ride === T || Math.hypot(T.cx - p.x, T.cz - p.z) < R + TL / 2));
/** Точки пути под поездом и перед ним на столько, сколько он проедет за шесть секунд: [x, z, вперёд x, z, метров до носа, поезд]. */
function zones(pl) {
  for (const l of Z.values()) l.length = 0; if (Z.size > 3000) Z.clear(); zn = 0;
  for (const T of trams) { if (Math.hypot(T.cx - pl.x, T.cz - pl.z) > 190) continue; const st = T.run.stops.find(e => e.s > T.s + .02 && e !== T.stop); let F = T.wait > 5 ? 1.5 : T.wait > 0 ? 16 : clamp(T.v * 6.5 + 9, 18, 62); if (st && T.wait <= 0) F = Math.min(F, st.s - T.s + 2);
    for (let d = -TL; d < F; d += 1.5) { const s = T.s + d; if (s > T.run.len) break; at(T.run.P, s, A); const k = zk(A.x, A.z); let l = Z.get(k); if (!l) Z.set(k, l = []); l.push([A.x, A.z, A.dx, A.dz, d, T]); zn++ } }
}
/** Ближайшая дорога едущего поезда: o.l вбок от оси, o.d метров до носа (меньше нуля рядом с вагонами), o.nx и o.nz вбок. */
export function tramZone(x, z, R, o) { if (!zn) return null; let b = R * R, q = null; const i = Math.floor(x / ZC) + 4096, j = Math.floor(z / ZC) + 4096; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const l = Z.get((i + u) * 8192 + j + v); if (l) for (const p of l) { const dx = x - p[0], dz = z - p[1], e = dx * dx + dz * dz; if (e < b) { b = e; q = p } } } if (!q) return null; o.nx = q[3]; o.nz = -q[2]; o.l = (x - q[0]) * o.nx + (z - q[1]) * o.nz; o.d = q[4]; o.T = q[5]; return o }
/** Не пускает на пути перед поездом того, кто стоял в стороне. Возвращает true, если остановил. */
const zq = {}; export function tramKeep(q, ox, oz) { const w = tramZone(q.x, q.z, 3, zq); if (!w || Math.abs(w.l) >= KEEP) return false; const l0 = w.l + (ox - q.x) * w.nx + (oz - q.z) * w.nz; if (Math.abs(l0) < KEEP - .02) return false; const k = Math.sign(l0) * KEEP - w.l; q.x += w.nx * k; q.z += w.nz * k; return true }
/** Кто-то стоит на пути и не успеет уйти: P точка пути, d до неё от носа, v скорость поезда. */
export const dbgWay = { o: null }; const inWay = (P, d, v) => { const nx = P.dz, nz = -P.dx; return crowd.near(P.x, P.z, 2.2, o => { const dx = o.x - P.x, dz = o.z - P.z; if (Math.abs(dx * P.dx + dz * P.dz) > .95) return false; const l = dx * nx + dz * nz, w = W + o.r * .6; if (Math.abs(l) > w) return false; const u = o.vx * nx + o.vz * nz; return !(Math.abs(u) > .3 && (w - l * Math.sign(u)) / Math.abs(u) < d / Math.max(v, 1.5) - .6) && (dbgWay.o = o) }) };
const carWay = (P, d, v) => carsNear(P.x, P.z, 1.5, q => { const c = q[3], s = c.v || 0; if (s < 1) return true; const f = Math.abs(Math.sin(c.h) * P.dz - Math.cos(c.h) * P.dx); return !(f > .45 && (4 + (c.k?.startsWith('bus') ? 9 : 3)) / (s * f) < d / Math.max(v, 1.5) - .5) });
// ---------- движение
let bellT = 0, tick = 0;
const open = T => T.wait > 0 && T.door > .85;
export { open as doorsOpen };
const depot = []; // в шаббат вагоны стоят в депо, платформы пустые
export const tramsOff = off => { if (off === !!depot.length || off && !trams.length) return; off ? depot.push(...trams.splice(0)) : trams.push(...depot.splice(0)); if (off) { for (const p of plats) p.near = false; for (const l of Z.values()) l.length = 0; zn = 0 } };
export function updateTrams(dt, pl) {
  if (depot.length) return;
  bellT -= dt; tick++;
  for (const T of trams) {
    const P = T.run.P, st = T.run.stops.find(e => e.s > T.s + .02 && e !== T.stop); const dn = Math.min(Math.hypot(T.cx - pl.x, T.cz - pl.z), Math.hypot(T.fx - pl.x, T.fz - pl.z)) || 1e9, by = dn < (Q.mobile ? 95 : 140);
    if (T.wait > 0) {
      T.v = 0; T.br = 1; T.el += dt; const S = T.stop; if (T.el > .8 && !T.met) { T.met = true; exchange(T, S, by) }
      if (S.last && !T.turned && T.el > 17) turn(T); T.led = S.last && !T.turned ? 6 : T.turned && T.el < 26 ? 8 : S.i;
      const busy = T.riders.some(r => r.go && r.dw) || T.want?.some(r => r.go) || pl.ride === T && Math.abs(pl.to) > 1.02 || !pl.ride && by && T.wait < 3 && atDoor(T, pl.x, pl.z, 1.9); T.wait -= dt; if (busy && T.wait < 3.2 && T.el < 50) T.wait = 3.2; if (T.wait < 3.1 && !T.beep) { T.beep = true; if (dn < 90) say(T, 'close') }
      const w = T.el > .7 && T.wait > 1.9 ? 1 : 0; if (w && !T.dop) { T.dop = true; if (dn < 90) say(T, 'open') } if (!w && T.dop && T.wait <= 1.9) { T.dop = false; if (dn < 90) say(T, 'shut') } T.door = clamp(T.door + (w ? dt / 1.5 : -dt / 1.5), 0, 1); if (T.wait <= 0) { T.wait = 0; T.door = 0; T.el = 0; for (const r of [...T.want || []]) free(T, r); T.want = null; if (pl.ride === T) T.ann = 3.5 }
    } else {
      let lim = 8.3; T.door = 0; if (st) { lim = Math.min(lim, Math.sqrt(Math.max(0, 1.7 * (st.s - T.s)))); T.led = st.i } const X = T.run; if (T.s > X.X0 - 12 && T.s - TL < X.X1 + 4) lim = Math.min(lim, 4.6);
      // не догоняет соседний поезд и не въезжает на занятую конечную
      for (const O of trams) if (O !== T) { let g = 1e9; if (O.ri === T.ri && O.s > T.s) g = O.s - TL - T.s - 14; else if (O.ri !== T.ri && O.s - TL < O.run.X1 + 6) g = T.run.len - (TL + 6 + (T.ri ? 46 : 36)) - 14 - T.s; if (g > -8 && g < 90) lim = Math.min(lim, Math.sqrt(Math.max(0, 1.6 * g))) }
      let ob = 1e9; if (dn < 320 && (T.lk = !T.lk || T.v < 3)) { for (let d = .6; d < 26; d += 1.5) { at(P, Math.min(X.len, T.s + d), A); if (pl.ride !== T && Math.hypot(A.x - pl.x, A.z - pl.z) < 1.72 || carWay(A, d, T.v) || inWay(A, d, T.v)) { ob = d; break } } T.ob = ob } else ob = dn < 320 ? T.ob ?? 1e9 : 1e9; if (ob < 1e9) { lim = Math.min(lim, Math.max(0, (ob - 5.5) * .8)); if (bellT < 0 && dn < 200) { bellT = 2.6; bell(.8, T) } }
      T.br = lim < T.v - .05 ? 1 : 0; T.v += clamp(lim - T.v, -2.4 * dt, .95 * dt); if (T.v < .02 && lim < .05) T.v = 0; if (T.ann > 0 && (T.ann -= dt) <= 0 && st) say(T, st.last ? 'last' : 'next', st.i);
      if (st && st.s - T.s < .06) { T.s = st.s; T.wait = st.last ? 38 : 17; T.el = 0; T.stop = st; T.met = T.turned = T.beep = T.dop = false; T.ds = (T.flip ? -1 : 1) * st.side; T.led = st.i; if (dn < 90) { bell(.4, T); if (pl.ride === T) say(T, st.last ? 'end' : 'here', st.i) } } else T.s = Math.min(st ? Math.max(T.s, st.s - .03) : X.len, T.s + Math.max(T.v, st && st.s - T.s < 1 && ob > 8 ? .12 : 0) * dt)
    }
    pose(T, pl); steps(T, dt, by)
  }
  zones(pl);
  for (const p of plats) platform(p, dt, pl)
}
/** Конечная: поезд едет обратно, головной становится бывшая хвостовая кабина. */
function turn(T) { T.turned = true; T.ri ^= 1; T.run = runs[T.ri]; T.s = TL; T.flip = !T.flip }
/** Посадка и высадка. Вдали от игрока люди меняются без показа. */
function exchange(T, S, by) {
  const L = T.riders.filter(r => !r.go), out = S.last ? L : L.filter(() => R() < .13); if (!by) { for (const r of out) drop(T, r); const n = S.last ? 26 : out.length + (T.riders.length < 40 ? 3 : 0); for (let i = 0; i < Math.min(n, (Q.mobile ? 28 : 48) - T.riders.length); i++) settle(T, person({})); return }
  out.sort((a, b) => dd(a) - dd(b)); const cnt = {}; for (const r of out) { const d = door(T, r), n = cnt[d.b] = (cnt[d.b] || 0) + 1; r.go = way(r.b, r.o, d.b, 0).concat([[d.b, T.ds * 1.1], [d.b, T.ds * 1.75]]); r.dl = .9 + n * .85 + R() * .5; r.out = S.p; r.dw = true }
  const W = S.p.ppl.filter(r => r.st === 'wait' && !r.go).sort((a, b) => a.t - b.t).slice(0, S.last ? 11 : 3 + R() * 4 | 0); T.want = []; const c2 = {}; W.forEach(r => { const q = S.p.at(r.s, r.o, C); let best = null, bd = 1e9; for (const d of DOORS) { inTram(T, d.b, T.ds * 1.9, A); const e = Math.hypot(A.x - q.x, A.z - q.z); if (e < bd) { bd = e; best = d } } const k = spotFor(T, best.u, best.b); if (k === null) return; T.occ.set(k, r); r.k = k; const n = c2[best.b] = (c2[best.b] || 0) + 1; inTram(T, best.b, T.ds * 1.95, A); const e = S.p.on(A.x, A.z), sd = n % 2 ? .85 : -.85; r.go = [[e.s + sd, e.o + .25 + n * .16], [e.s, e.o]]; r.dl = R() * .8; r.hold = (S.last ? 17 : 0) + (cnt[best.b] || 0) * .9 + 1.4 + n * .7; r.to = best; r.st = 'board'; T.want.push(r) })
}
const dd = r => Math.min(...DOORS.map(d => Math.abs(d.b - r.b))), door = (T, r) => { const u = spot(r.k).u; return DOORS.filter(d => d.u === u).sort((a, b) => Math.abs(a.b - r.b) - Math.abs(b.b - r.b))[0] };
const drop = (T, r) => { T.occ.delete(r.k); const i = T.riders.indexOf(r); if (i >= 0) T.riders.splice(i, 1) };
/** Путь по проходу: сначала в проход, вокруг стоек, затем к месту. */
export function way(b0, o0, b1, o1) { const L = []; if (Math.abs(o0) > .3) L.push([b0, 0]); const d = Math.sign(b1 - b0); for (const p of (d > 0 ? POLE : [...POLE].reverse())) if ((p - b0) * d > .1 && (b1 - p) * d > .1) L.push([p - d * .5, .1], [p, .36], [p + d * .5, .1]); if (Math.abs(o1) > .3) L.push([b1, 0]); L.push([b1, o1]); return L }
let you = null; export const setYou = m => { you = m };
/** Идёт по точкам вагона, пропускает того, кто стоит на пути. */
function steps(T, dt, by) {
  for (let i = T.riders.length; i--;) {
    const r = T.riders[i]; if (!r.go) continue; if (!by) { if (r.out) drop(T, r); else rest(r, r.k); r.out = null; r.dw = false; continue } if (r.dl > 0) { r.dl -= dt; continue } if (r.dw && !r.out && Math.abs(r.o) < .8) r.dw = false; const g = r.go[0]; if (!g) { r.go = null; if (r.out) leave(T, r); else { r.dw = false; rest(r, r.k) } continue }
    if (Math.abs(g[1]) > 1 && T.door < .9) { r.clip = 'idle'; if (T.wait <= 0) { r.go = null; r.out = null; r.dw = false; r.go = way(r.b, r.o, spot(r.k).b, spot(r.k).o); r.dl = 0 } continue }
    const db = g[0] - r.b, o = g[1] - r.o, d = Math.hypot(db, o); if (d < .07) { r.go.shift(); continue } const v = Math.min(d, 1.15 * dt); let hit = false; if (you?.ride === T && !you.seat) { const e = Math.hypot(you.tb - r.b, you.to - r.o); if (e < .62 && (you.tb - r.b) * db + (you.to - r.o) * o > 0) hit = true } if (!hit) for (const q of T.riders) if (q !== r && q.go && !(q.dl > 0) && Math.hypot(q.b - r.b, q.o - r.o) < .5 && (q.b - r.b) * db + (q.o - r.o) * o > 0 && q.t > r.t) { hit = true; break } if (hit && (r.st_ = (r.st_ || 0) + dt) < 2.2) { r.clip = 'idle'; continue } if (!hit) r.st_ = 0; else if (r.st_ > 3.4) r.st_ = 0;
    r.b += db / d * v; r.o += o / d * v; r.dy = 0; r.clip = 'walk'; r.ph += v / (r.av.str.walk * r.sc); let dh = Math.atan2(o, -db) - r.hb; dh -= Math.round(dh / 6.28318) * 6.28318; r.hb += dh * Math.min(1, dt * 8)
  }
}
/** Вышел: дальше идёт по платформе к ближнему краю и на улицу. */
function leave(T, r) { drop(T, r); const q = inTram(T, r.b, r.o, C), p = r.out, e = p.on(q.x, q.z); r.p = p; r.tr = 2; r.out = null; r.dw = false; r.s = e.s; r.o = e.o; const up = R() < clamp((e.s - p.s0) / (p.s1 - p.s0), .15, .85), o = 2.2 + R() * .7; r.go = [[e.s + (up ? 1.2 : -1.2), o], [up ? p.s1 + 2.5 : p.s0 - 2.5, o]]; r.dl = 0; r.st = 'off'; r.hp = p.sd * (q.h + r.hb - p.at(r.s, r.o, B2).h); p.ppl.push(r) }
function platform(p, dt, pl) {
  const c = p.c, d = Math.hypot(c.x - pl.x, c.z - pl.z); p.near = d < (Q.mobile ? 95 : 150); if (!p.ppl) return; if (!p.near) { if (p.ppl.some(r => r.st !== 'wait' || r.go)) p.ppl = p.ppl.filter(r => { if (r.st === 'off') return false; if (r.go && r.st === 'wait') { r.s = r.s1; r.o = r.o1; r.go = null; idle(r) } return true }); return }
  for (let i = p.ppl.length; i--;) {
    const r = p.ppl[i]; if (r.st === 'wait' && !r.go && Math.hypot(r.s - r.s1, r.o - r.o1) > .3) r.go = [[r.s1, r.o1]]; if (!r.go) continue; if (r.dl > 0) { r.dl -= dt; continue } const g = r.go[0];
    if (!g) { r.go = null; if (r.st === 'off') { p.ppl.splice(i, 1); p.at(r.s, r.o, C); joinStreet(r.av, C.x, C.z, r.hw ?? 0) } else if (r.st === 'board') r.go = []; idle(r); continue }
    if (r.st === 'board') { const T = trams.find(t => t.want?.includes(r)); if (!T || T.wait <= 1.9) { free(T, r); continue } if (r.go.length === 1 && (T.el < r.hold || T.door < .9)) { r.clip = 'idle'; r.hp = -Math.PI / 2; continue } if (r.go.length === 1 && Math.hypot(g[0] - r.s, g[1] - r.o) < .1) { p.ppl.splice(i, 1); T.want.splice(T.want.indexOf(r), 1); r.tr = 1; r.T = T; r.b = r.to.b; r.o = T.ds * 1.95; r.hb = Math.atan2(-T.ds, 0); const q = spot(r.k); r.go = [[r.b, T.ds * 1.0], [r.b, T.ds * .55], ...way(r.b, .2, q.b, q.o)]; r.dl = 0; r.dw = true; r.dy = 0; r.st_ = 0; T.riders.push(r); continue } }
    const ds = g[0] - r.s, o = g[1] - r.o, l = Math.hypot(ds, o); if (l < .08) { r.go.shift(); continue } const v = Math.min(l, 1.2 * dt); r.s += ds / l * v; r.o += o / l * v; r.clip = 'walk'; r.ph += v / (r.av.str.walk * r.sc); let dh = Math.atan2(o, ds) - r.hp; dh -= Math.round(dh / 6.28318) * 6.28318; r.hp += dh * Math.min(1, dt * 7)
  }
  p.fill = (p.fill ?? 2) - dt; if (p.fill < 0) { p.fill = 1.6 + R() * 2; if (p.ppl.filter(r => r.st === 'wait').length < (Q.mobile ? 6 : 10)) { camera.getWorldDirection(V3); const seen = d < 80 && (c.x - pl.x) * V3.x + (c.z - pl.z) * V3.z > -45; if (!seen) wait(p, person({}, p.ppl), true); else { const e = leaveStreet(c.x, c.z, (p.s1 - p.s0) / 2 + 9); if (e) { const q = p.on(e.x, e.z), r = person({}); r.av = e.av; r.sc = e.sc; r.s = q.s; r.o = q.o; r.hp = 0; wait(p, r); r.go = [[r.s1, r.o1]]; r.dl = 0 } } } }
}
function free(T, r) { if (T) { T.want.splice(T.want.indexOf(r), 1); T.occ.delete(r.k) } r.st = 'wait'; r.go = [[r.s1, r.o1]] }
const V3 = new THREE.Vector3();
/** Рисует пассажиров, машинистов и ожидающих: put из people.js. */
export function drawRiders(p, put, t, C_) {
  const far = Q.mobile ? 34 : 62; for (const T of trams) { if (Math.hypot(T.cx - p.x, T.cz - p.z) > 40 + far) continue; for (const r of T.riders) { inTram(T, r.b, r.o, A); if (Math.hypot(A.x - p.x, A.z - p.z) > far) continue; r.x = A.x; r.z = A.z; r.y = A.y + (r.dy || 0); put(r, r.clip, r.clip === 'walk' ? r.ph : t / C_[r.clip].d + r.ph, A.h + r.hb) } const d = T.drv; if (d) { inTram(T, T.flip ? TL - 1.98 : 1.98, 0, A); d.x = A.x; d.z = A.z; d.y = A.y + .42; put(d, 'sit', t / C_.sit.d, T.fh) } }
  for (const q of plats) if (q.near && q.ppl) for (const r of q.ppl) { q.at(r.s, r.o, A); r.x = A.x; r.z = A.z; r.y = gy(A.x, A.z) + platAt(A.x, A.z); r.hw = A.h + q.sd * r.hp; put(r, r.clip, r.clip === 'walk' ? r.ph : t / C_[r.clip].d + r.ph, r.hw) }
}
export const platCrowd = f => { for (const q of plats) if (q.near && q.ppl) for (const r of q.ppl) if (r.x !== undefined) f(r, r.x, r.z, 0, 0, .25, r) };
const M = new THREE.Matrix4(), qt = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
/** Рисует вагоны: у модуля [дверь справа, дверь слева, табло и тормоз, фары]. */
export function drawTrams(pl, vis) {
  for (const T of trams) for (let i = 0; i < T.grp.length; i++) { const g = T.grp[i]; if (!g.visible || !vis(g.position.x, g.position.z, 7)) continue; if (g.m) { const L = g.m.c === T.ds, d = T.door; g.st[0] = L ? 0 : d; g.st[1] = L ? d : 0; g.st[2] = T.br + 2 * T.led + 64 * (T.run.dest ? 1 : 0); g.st[3] = i === 0 ? (T.flip ? -1 : 1) : i === MD.length - 1 ? (T.flip ? 1 : -1) : .1 } putVeh(g.k, M.compose(g.position, qt.setFromEuler(g.rotation), one), Math.hypot(g.position.x - pl.x, g.position.z - pl.z), null, g.st) }
}
// ---------- игрок в вагоне
const lim = (k, z) => { if (k === 'a') return z > .46 ? .98 : z < -3.62 ? .5 : .2; const a = Math.abs(z); if (k === 'c') return a < 1.14 ? .2 : .5; return a < 1.12 ? .2 : a < 2.98 ? .98 : .5 };
const width = b => { const m = MD[modOf(b)]; return lim(m.k, (m.b0 + m.L / 2 - b) * m.c) };
const inDoor = (b, u, e = .2) => DOORS.find(d => d.u === u && Math.abs(d.b - b) < d.w - e);
/** Шаг по вагону: vb вдоль, vo поперёк. Возвращает true, если человек вышел в открытую дверь. */
export function walkTram(T, m, vb, vo, dt) {
  const u = m.tb < UL + GAP / 2 ? 0 : 1, lo = u * (UL + GAP) + 2.73, hi = u * (UL + GAP) + UL - 2.73, dr = open(T) && Math.sign(m.to || vo) === T.ds && inDoor(m.tb, u); let nb = clamp(m.tb + vb * dt, lo, hi); if (Math.abs(m.to) > 1.0 && !inDoor(nb, u)) nb = m.tb; const w = width(nb), a = Math.abs(m.to);
  if (a > w + .02 && !dr && nb !== m.tb) { m.to -= Math.sign(m.to) * Math.min(a - w, Math.abs(vb) * dt * 1.1); if (width(nb) < width(m.tb)) nb = m.tb } let no = m.to + vo * dt; const W0 = dr ? 1.7 : Math.max(width(nb), Math.min(a, .98)); no = clamp(no, -W0, W0); if (dr) no = T.ds > 0 ? Math.max(no, -.98) : Math.min(no, .98);
  for (const p of POLE) { const x = nb - p, d = Math.hypot(x, no); if (d < .27) { const k = .27 / (d || 1); nb = p + (d ? x * k : .27); no *= k } }
  for (const r of T.riders) if (r.clip !== 'sit' && r.dl !== 1e9) { const x = nb - r.b, y = no - r.o, d = Math.hypot(x, y); if (d < .4 && d > .01 && !(m.sq > .9)) { nb = r.b + x / d * .4; no = r.o + y / d * .4 } } const mv = Math.hypot(nb - m.tb, no - m.to) / (dt || 1); m.sq = (vb || vo) && mv < .25 ? (m.sq || 0) + dt : Math.max(0, (m.sq || 0) - dt * .5); const L2 = dr ? 1.7 : Math.max(width(nb), Math.min(Math.abs(no), .98)); m.tb = clamp(nb, lo, hi); m.to = clamp(no, -L2, L2); return dr && Math.abs(m.to) > 1.5
}
/** Открытая дверь рядом с точкой снаружи: [состав, дверь] */
export function atDoor(T, x, z, R) { if (!open(T)) return null; let b = null, bd = R; for (const d of DOORS) { inTram(T, d.b, T.ds * 1.45, A); const e = Math.hypot(A.x - x, A.z - z); if (e < bd) { bd = e; b = d } } return b && { T, d: b, l: bd } }
/** Точка у ближайшей двери со стороны платформы, оттуда слышны створки. */
export function doorSpot(T, x, z) { let b = null, bd = 1e9; for (const d of DOORS) { inTram(T, d.b, T.ds * 1.3, A); const e = Math.hypot(A.x - x, A.z - z); if (e < bd) { bd = e; b = { x: A.x, y: A.y, z: A.z } } } return b }
export const nearDoor = (x, z, R = 5) => { let b = null; for (const T of trams) if (open(T)) { const q = atDoor(T, x, z, b ? b.l : R); if (q) b = q } return b };
/** Свободное место рядом, на которое смотрит человек. */
export function freeSeat(T, m) { let b = -1, bs = 1.5; const h = inTram(T, m.tb, m.to, A).h, fx = -Math.sin(m.yaw), fz = -Math.cos(m.yaw), vb = -(fx * Math.sin(h) + fz * Math.cos(h)), vo = fx * Math.cos(h) - fz * Math.sin(h); SEATS.forEach((e, i) => { if (T.occ.has(i)) return; const x = e.b - m.tb, y = e.o - m.to, d = Math.hypot(x, y); if (d > 1.7) return; const s = d - .75 * (x * vb + y * vo) / (d || 1); if (s < bs) { bs = s; b = i } }); return b }
export const seatAt = i => SEATS[i];
export const doorFor = (T, b) => { const u = b < UL + GAP / 2 ? 0 : 1; return DOORS.filter(d => d.u === u).sort((a, c) => Math.abs(a.b - b) - Math.abs(c.b - b))[0] };
/** Кузов твёрдый: сквозь трамвай не пройти. Возвращает дверь, если человек вошёл в неё. */
export function tramWall(q, ox, oz) { for (const T of trams) { if (Math.hypot(T.cx - q.x, T.cz - q.z) > 40) continue; const e = toTram(T, q.x, q.z, C, W + .3); if (!e) continue; const u = e.b < UL + GAP / 2 ? 0 : 1; if (open(T) && Math.sign(e.o) === T.ds && inDoor(e.b, u, .12)) { if (Math.abs(e.o) < 1.28) return { T, b: e.b, o: e.o }; continue } const s = Math.sign(toTram(T, ox, oz, B2, 4)?.o || e.o) || 1; inTram(T, e.b, s * (W + .31), A); q.x = A.x; q.z = A.z } return null }

/** Сдвиг прохожего с пути трамвая: [dx, dz] или null. */
let mods = [];
export function tramNear(p) { mods = []; for (const T of trams) for (const m of T.mod) if (Math.hypot(m.position.x - p.x, m.position.z - p.z) < 130) { const s = T.flip ? -1 : 1; mods.push([m.position.x, m.position.z, Math.sin(m.h) * s, Math.cos(m.h) * s, m === T.mod[T.flip ? MD.length - 1 : 0] && T.v > .3 ? 13 : 4.2]) } }
export function tramPush(x, z) { for (const [mx, mz, s, c, f] of mods) { const dx = x - mx, dz = z - mz, a = dx * s + dz * c, b = dx * c - dz * s; if (a > -4.2 && a < f && Math.abs(b) < 1.7) { const k = (b < 0 ? -1.7 : 1.7) - b; return [c * k, -s * k] } } return null }
export const dbgTram = { MD, SEATS, STANDS, DOORS, POLE, TL };
