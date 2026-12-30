// Водители мопедов: человек в движении ride (build/v34-wheels/people/addride.mjs) и открытый шлем на голове.
import { THREE, Q, patch, scene } from './core.js';
import { P } from './people.js';
import { cars } from './drive.js';
import { SH } from './shabbat.js';
const WHO = ['cour1', 'local1', 'fem2', 'local5', 'local3', 'cour1', 'fem5', 'local2'], COL = [0xf2f2ef, 0x16181c, 0xb3202a, 0x20407a, 0xd9dcdf].map(c => new THREE.Color(c)), MAX = 8;
let shell, visor, head = -1, n = 0; const M = new THREE.Matrix4(), B = new THREE.Matrix4(), T = new THREE.Matrix4();
/** Шлем в покое модели: середина (0, 0, 0), полуоси A; лицо открыто спереди. */
const A = [.121, .137, .150], pt = (th, ph, k) => [Math.sin(th) * Math.sin(ph) * A[0] * k, Math.cos(th) * A[1] * k, Math.sin(th) * Math.cos(ph) * A[2] * k], RAD = Math.PI / 180;
const TOP = 58 * RAD, LOW = 128 * RAD, SIDE = 68 * RAD;
function sheet(o, t0, t1, p0, p1, nt, np, k, c, out = 1) {
  const b = o.p.length / 3; for (let i = 0; i <= nt; i++) for (let j = 0; j <= np; j++) { const q = pt(t0 + (t1 - t0) * i / nt, p0 + (p1 - p0) * j / np, k), l = new THREE.Vector3(q[0] / A[0] ** 2, q[1] / A[1] ** 2, q[2] / A[2] ** 2).normalize().multiplyScalar(out); o.p.push(...q); o.n.push(l.x, l.y, l.z); o.c.push(...c) }
  for (let i = 0; i < nt; i++) for (let j = 0; j < np; j++) { const a = b + i * (np + 1) + j, d = a + np + 1; out > 0 ? o.i.push(a, d, a + 1, a + 1, d, d + 1) : o.i.push(a, a + 1, d, a + 1, d + 1, d) }
}
function tube(o, pts, r, c) { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), true, 'catmullrom', .1), 72, r, 5, true), b = o.p.length / 3; o.p.push(...g.attributes.position.array); o.n.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) o.c.push(...c); for (const i of g.index.array) o.i.push(b + i) }
const geo = o => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); g.setIndex(o.i); return g };
function init() {
  const PI = Math.PI, o = { p: [], n: [], c: [], i: [] }, W = [1, 1, 1], D = [.018, .018, .02], e = [];
  for (const [k, c, s] of [[1, W, 1], [.955, D, -1]]) { sheet(o, 0, TOP, 0, PI * 2, 8, 32, k, c, s); sheet(o, TOP, LOW, SIDE, PI * 2 - SIDE, 9, 26, k, c, s) }
  // тёмная кромка: по низу сзади, вверх по щекам и надо лбом
  for (let i = 0; i <= 14; i++) e.push(pt(LOW, SIDE + (PI * 2 - 2 * SIDE) * i / 14, .98)); for (let i = 1; i < 6; i++) e.push(pt(LOW + (TOP - LOW) * i / 6, -SIDE, .98)); for (let i = 0; i <= 8; i++) e.push(pt(TOP, -SIDE + 2 * SIDE * i / 8, .98)); for (let i = 1; i < 6; i++) e.push(pt(TOP + (LOW - TOP) * i / 6, SIDE, .98)); tube(o, e, .0055, D);
  // ремешок под подбородком
  const s = []; for (let i = 0; i <= 10; i++) { const a = -1 + i / 5; s.push([a * .088, -.085 - .075 * Math.sqrt(1 - a * a * .98), .045 + .02 * (1 - a * a)]) } const r = s.slice().reverse().map(q => [q[0], q[1] + .004, q[2] - .016]); tube(o, [...s, ...r], .003, D);
  const v = { p: [], n: [], c: [], i: [] }; sheet(v, TOP - 5 * RAD, 104 * RAD, -SIDE - .06, SIDE + .06, 8, 18, 1.05, [.05, .06, .07]);
  const mk = (g, m, key, sh) => { const I = new THREE.InstancedMesh(g, patch(new THREE.MeshStandardMaterial(m), { mv: !m.transparent, key }), MAX); I.instanceMatrix.setUsage(THREE.DynamicDrawUsage); I.frustumCulled = false; I.castShadow = sh; I.receiveShadow = true; I.count = 0; I.visible = false; scene.add(I); return I };
  shell = mk(geo(o), { vertexColors: true, roughness: .22, metalness: .05, side: THREE.DoubleSide }, 'helm', true); shell.setColorAt(0, COL[0]); shell.instanceColor.setUsage(THREE.DynamicDrawUsage);
  visor = mk(geo(v), { vertexColors: true, roughness: .06, metalness: .1, transparent: true, opacity: .32, side: THREE.DoubleSide, depthWrite: false }, 'helmV', false)
}
export const beginRiders = () => { n = 0; if (!shell && P.man) init() };
/** Водитель мопеда c: m — матрица мопеда, d — расстояние до игрока, t — время. */
export function putRider(c, m, d, t) {
  const C = P.man?.clips.ride; if (!C || n >= MAX) return; if (head < 0) head = P.man.joints.indexOf('Bip01 Head');
  if (!c.av || SH.on !== c.sh) { c.sh = SH.on; const L = WHO.filter(i => P.byId[i] && !(SH.on && /^cour/.test(i))); c.av = P.byId[L[(c.ri ??= cars.filter(q => q.k === 'vespa').indexOf(c)) % L.length]] } const a = c.av; if (!a) return;
  let L = d < (Q.mobile ? 4 : 7) ? a.hi : d < (Q.mobile ? 11 : 24) ? a.mid : a.lo; if (L.M.count >= L.max) L = a.lo; const i = L.M.count < L.max ? L.M.count++ : L.max - 1, u = (t / C.d + c.r) % 1 * C.n, f0 = Math.floor(u) % C.n, f1 = (f0 + 1) % C.n, f = u - Math.floor(u);
  L.M.setMatrixAt(i, m); L.A.setXYZW(i, C.o + f0, C.o + f1, f, c.r); L.M.visible = true; L.M.instanceMatrix.needsUpdate = L.A.needsUpdate = true;
  // кость головы: те же полукадры, что видит шейдер
  const E = B.elements, w = a.bones, nj = P.man.joints.length, h = THREE.DataUtils.fromHalfFloat, o0 = ((C.o + f0) * nj + head) * 12, o1 = ((C.o + f1) * nj + head) * 12; B.identity(); for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) E[x * 4 + y] = h(w[o0 + y * 4 + x]) * (1 - f) + h(w[o1 + y * 4 + x]) * f;
  M.multiplyMatrices(m, B).multiply(a.sx === 'f' ? T.makeTranslation(0, 1.622, -.048) : T.makeTranslation(0, 1.698, .024)); shell.setMatrixAt(n, M); visor.setMatrixAt(n, M); shell.setColorAt(n, COL[c.ri % COL.length]); n++
}
export function endRiders() { if (!shell) return; for (const I of [shell, visor]) { I.count = n; I.visible = n > 0; if (n) I.instanceMatrix.needsUpdate = true } if (n) shell.instanceColor.needsUpdate = true }
