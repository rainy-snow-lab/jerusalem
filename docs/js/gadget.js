// Телефоны и фотоаппараты в руках: предмет привязан к правой кисти, место берётся из кадров движения
import { U } from './core.js';
import { THREE, D, Q, patch, scene, texture } from './core.js';
import { mergeGeometries } from './music.js';
const HELD = { photo: 'phone', snap: 'phone', phone: 'phone', cam: 'cam' }, MAX = 90, LOOK = [[590, 25], [-60, 10], [280, -20], [-1411, -880], [-330, 600], [1500, 250]];
const BODY = ['#17181b', '#2b2d33', '#c9ccd1', '#1f3350', '#d8cdb8', '#17181b', '#5b2430'].map(c => new THREE.Color(c));
const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), s = new THREE.Vector3(); let body, glass, screen, cam, scr, n = 0, k = 0;
const tint = (g, c) => { if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); for (const a of Object.keys(g.attributes)) if (!/^(position|normal)$/.test(a)) g.deleteAttribute(a); const N = g.attributes.position.count, A = new Float32Array(N * 3), C = new THREE.Color(c); for (let i = 0; i < N; i++) C.toArray(A, i * 3); g.setAttribute('color', new THREE.BufferAttribute(A, 3)); return g };
/** Плитка со скруглёнными углами: a вдоль x, b вдоль z, толщина t, середина (x, y, z). */
function slab(a, b, t, r, x, y, z, c, bv = .0012, seg = 4) { const h = new THREE.Shape(), u = a / 2 - bv, v = b / 2 - bv; h.moveTo(-u + r, -v); h.lineTo(u - r, -v); h.absarc(u - r, -v + r, r, -Math.PI / 2, 0); h.lineTo(u, v - r); h.absarc(u - r, v - r, r, 0, Math.PI / 2); h.lineTo(-u + r, v); h.absarc(-u + r, v - r, r, Math.PI / 2, Math.PI); h.lineTo(-u, -v + r); h.absarc(-u + r, -v + r, r, Math.PI, Math.PI * 1.5); const g = new THREE.ExtrudeGeometry(h, { depth: t - 2 * bv, bevelThickness: bv, bevelSize: bv, bevelSegments: 1, curveSegments: seg }); g.translate(0, 0, -t / 2 + bv); g.rotateX(Math.PI / 2); g.translate(x, y, z); return tint(g, c) }
const cyl = (r0, r1, h, x, y, z, c, seg = 18) => tint(new THREE.CylinderGeometry(r0, r1, h, seg).translate(x, y, z), c);
const box = (a, b, t, x, y, z, c, rx = 0) => tint(new THREE.BoxGeometry(a, b, t).rotateX(rx).translate(x, y, z), c);
/** Шейный ремень: от ушка корпуса свисает дугой и уходит назад к шее. */
function strap(e) { const c = new THREE.CatmullRomCurve3([[.066, .002, .028], [.078, .012, -.035], [.082, .050, -.095], [.080, .085, -.105], [.072, .118, -.080]].map(([x, y, z]) => new THREE.Vector3(e * x, y, z))), P = c.getPoints(14), A = [], I = []; P.forEach((v, i) => { const w = i < 2 ? .003 : .0065; A.push(v.x, v.y - w * .5, v.z - w, v.x, v.y + w * .5, v.z + w); if (i) { const b = i * 2; I.push(b - 2, b - 1, b, b - 1, b + 1, b) } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(A), 3)); g.setIndex(I); g.computeVertexNormals(); return tint(g, '#141414') }
export function initGadgets() {
  const mk = (g, o, key) => { const M = new THREE.InstancedMesh(g, patch(new THREE.MeshStandardMaterial(o), { key, ...(o.uv || {}) }), MAX); M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); M.frustumCulled = false; M.castShadow = !Q.mobile && key !== 'gadS'; M.receiveShadow = true; M.count = 0; M.visible = false; scene.add(M); return M };
  // телефон: x вверх (или влево в лежачем), y к лицу, z вправо
  const lens = [[.060, .021], [.060, .003], [.043, .012]].flatMap(([x, z]) => [cyl(.0072, .0078, .0022, x, -.0068, z, '#3a3c40', 14), cyl(.0056, .0056, .0006, x, -.0082, z, '#05070c', 14)]);
  body = mk(slab(.152, .073, .0082, .0085, 0, 0, 0, '#ffffff'), { vertexColors: true, roughness: .34, metalness: .35 }, 'gad'); body.setColorAt(0, BODY[0]); body.instanceColor.setUsage(THREE.DynamicDrawUsage);
  glass = mk(mergeGeometries([slab(.1505, .0715, .0012, .008, 0, .0040, 0, '#050608', .0003), slab(.036, .036, .0026, .008, .052, -.0048, .012, '#26282c', .0006), ...lens]), { vertexColors: true, roughness: .12, metalness: .1 }, 'gad');
  const P = new THREE.PlaneGeometry(.144, .0665).rotateX(-Math.PI / 2).translate(0, .0049, 0), at = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); at.setUsage(THREE.DynamicDrawUsage); P.setAttribute('iS', at);
  scr = at; screen = mk(P, { color: 0x000000, roughness: .16, metalness: 0 }, 'gadS');
  // стоячий экран: вправо z, вверх x; лежачий: вправо -x, вверх z
  patchScreen(screen.material);
  // зеркалка: x влево от человека, y к лицу, z вверх
  const K = '#17181a', K2 = '#0c0d0f', prism = new THREE.CylinderGeometry(.020, .031, .024, 4, 1).rotateY(Math.PI / 4).rotateX(Math.PI / 2).translate(0, -.002, .048);
  cam = mk(mergeGeometries([slab(.128, .076, .040, .010, 0, 0, 0, K, .003, 3), slab(.030, .074, .026, .008, -.049, -.026, -.001, K2, .004, 3), tint(prism, K), box(.024, .010, .016, 0, .024, .046, K2), box(.018, .002, .011, 0, .0295, .046, '#02030a'), box(.066, .003, .046, .008, .0212, -.008, '#07080b'), box(.020, .016, .003, 0, -.002, .0612, '#5c5f63'),
    cyl(.034, .034, .012, .006, -.026, -.002, '#8e9195', 24), cyl(.0335, .0325, .036, .006, -.049, -.002, K, 24), cyl(.0345, .0345, .020, .006, -.053, -.002, K2, 24), cyl(.0335, .0360, .030, .006, -.081, -.002, K, 24), cyl(.0362, .0362, .0025, .006, -.0675, -.002, '#a3262a', 24), cyl(.0290, .0290, .001, .006, -.0964, -.002, '#1b2350', 24), cyl(.0175, .0175, .001, .006, -.0972, -.002, '#35204f', 20),
    tint(new THREE.CylinderGeometry(.0095, .0095, .008, 14).rotateX(Math.PI / 2).translate(-.040, .002, .041), K2), tint(new THREE.CylinderGeometry(.0052, .0052, .006, 12).rotateX(Math.PI / 2).translate(-.050, -.026, .038), '#9a9da1'), strap(1), strap(-1)]), { vertexColors: true, roughness: .42, metalness: .08, side: THREE.DoubleSide }, 'gadC');
  texture('tex/phone.webp').then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; TX.value = t; ON.value = 1 }).catch(() => 0)
}
const TX = { value: null }, ON = { value: 0 };
function patchScreen(M) { patch(M, { key: 'gadS', uniforms: { uPh: TX, uPhOn: ON }, vPars: 'attribute vec4 iS; varying vec4 vS; varying vec2 vQ;', vPos: 'vS=iS; vQ=uv;', fPars: 'uniform sampler2D uPh; uniform float uPhOn; varying vec4 vS; varying vec2 vQ;', fMap: 'vec2 pq=vS.z>1.5?vec2(0.):vS.z>.5?vec2(1.-vQ.y,1.-vQ.x):vec2(1.-vQ.x,vQ.y); vec2 pz=vS.z>.5?vec2(150.,320.):vec2(320.,150.); vec3 phc=vS.z>1.5?vec3(.004):texture2D(uPh,(vS.xy+pq*pz)/vec2(1024.,640.)).rgb*uPhOn;', fLight: 'reflectedLight.indirectDiffuse+=phc*vS.w;' }) }
/** Кадры предмета для одной фигуры: hand(f) -> матрица правой кисти. */
export function gadgetFrames(clips, sx, hand) { const R = {}; for (const c in HELD) { const C = clips[c], G = C?.play?.[sx]; if (!G) continue; const t = G.t[0], F = new Float32Array(C.n * 8), o = new THREE.Matrix4().compose(p.fromArray(t), q.set(t[3], t[4], t[5], t[6]), s.setScalar(t[7])); for (let i = 0; i < C.n; i++) { m.multiplyMatrices(hand(C.o + i), o).decompose(p, q, s); F.set([p.x, p.y, p.z, G.al, q.x, q.y, q.z, q.w], i * 8) } R[c] = F } return R }
/** Чем снимает человек: фотоаппарат у туристов без шляп с полями, у остальных телефон двумя руками или одной. */
export const shooter = a => { const r = a.t * 61.7 % 1; return /^(tour[23]|local[235]|fem[1-5])$/.test(a.av.id) && r < (/tour/.test(a.av.id) ? .6 : .25) ? 'cam' : r * 7.3 % 1 < .45 ? 'snap' : 'photo' };
const near = (x, z) => { let b = 0, d = 1e9; LOOK.forEach(([u, v], i) => { const e = (x - u) ** 2 + (z - v) ** 2; if (e < d) { d = e; b = i } }); return b };
export const beginGadgets = () => { n = k = 0 };
/** M: матрица человека, a: человек, clip: движение, d: расстояние до камеры, f0,f1,f: кадры и доля. */
export function putGadget(M, a, clip, d, f0, f1, f) {
  const F = a.av.held[clip]; if (!F || d > (Q.mobile ? 34 : 60)) return; const A = f0 * 8, B = f1 * 8, L = i => F[A + i] + (F[B + i] - F[A + i]) * f; q.set(F[A + 4], F[A + 5], F[A + 6], F[A + 7]).slerp(q2.set(F[B + 4], F[B + 5], F[B + 6], F[B + 7]), f); m.compose(p.set(L(0), L(1), L(2)), q, s.setScalar(L(3))).premultiply(M);
  if (HELD[clip] === 'cam') { if (k < MAX) cam.setMatrixAt(k++, m); return } if (n >= MAX) return; body.setMatrixAt(n, m); glass.setMatrixAt(n, m); screen.setMatrixAt(n, m); body.setColorAt(n, BODY[a.t * 997 % BODY.length | 0]);
  const i = a.look ??= near(a.x, a.z); if (clip === 'phone') scr.setXYZW(n, 0, 0, 2, 0); else if (clip === 'snap') scr.setXYZW(n, i * 156 + 2, 316, 1, .62); else scr.setXYZW(n, i % 3 * 330 + 2, (i / 3 | 0) * 156 + 2, 0, .62); n++
}
export function endGadgets() { for (const [M, c] of [[body, n], [glass, n], [screen, n], [cam, k]]) { M.count = c; M.visible = c > 0; if (c) M.instanceMatrix.needsUpdate = true } if (n) { body.instanceColor.needsUpdate = true; scr.needsUpdate = true } }
// ---------- зонты
export const { initBrolly, brollyPose, brolly, beginBrolly, putBrolly, endBrolly } = (() => {
// Зонты в дождь: раскрываются не разом, у каждого свой порог; правая рука берёт позу «держу перед собой» (uArm в js/people.js).
const MAX = Q.mobile ? 40 : 110, N = 8, R = .54, TAU = Math.PI * 2; let cloth, frame, n = 0;
const COL = ['#141518', '#141518', '#17191d', '#1b1c20', '#1c2740', '#39404a', '#5a1f28', '#23423a', '#8c2a2c', '#a9b0b6', '#31486b', '#b58a3c'].map(c => new THREE.Color(c));
const m = new THREE.Matrix4(), t = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), e = new THREE.Euler();
/** Купол из восьми клиньев: ткань между спицами провисает, край вогнут. */
function dome() {
  const P = [], C = [], I = [], S = 4, K = 5; for (let i = 0; i < N * S + 1; i++) { const a = i / (N * S) * TAU, f = i % S / S, sag = Math.sin(f * Math.PI); for (let k = 0; k <= K; k++) { const u = k / K, r = R * Math.sin(u * 1.18) / Math.sin(1.18) * (1 - .085 * sag * u * u), y = .25 * (Math.cos(u * 1.5) - .07) * 1 - .012 * sag * Math.sin(u * 3.1); P.push(Math.cos(a) * r, y, Math.sin(a) * r); const c = f === 0 ? .72 : 1; C.push(c, c, c) } }
  for (let i = 0; i < N * S; i++) for (let k = 0; k < K; k++) { const a = i * (K + 1) + k, b = a + K + 1; I.push(a, a + 1, b, a + 1, b + 1, b) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g
}
/** Трость, спицы и изогнутая ручка. Ноль в вершине купола, рука ниже на H. */
const H = .72;
function bones() {
  const P = [], No = [], C = [], I = [], tube = (a, b, r, c, sg = 5) => { const d = new THREE.Vector3().subVectors(b, a).normalize(), u = new THREE.Vector3(Math.abs(d.y) > .9 ? 1 : 0, Math.abs(d.y) > .9 ? 0 : 1, 0).cross(d).normalize(), v = d.clone().cross(u), o = P.length / 3; for (let i = 0; i <= sg; i++) { const w = i / sg * TAU, x = Math.cos(w), y = Math.sin(w), nn = [u.x * x + v.x * y, u.y * x + v.y * y, u.z * x + v.z * y]; for (const z of [a, b]) { P.push(z.x + nn[0] * r, z.y + nn[1] * r, z.z + nn[2] * r); No.push(...nn); C.push(...c) } } for (let i = 0; i < sg; i++) { const k = o + i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) } }, V = (x, y, z) => new THREE.Vector3(x, y, z), ST = [.32, .33, .35], BK = [.03, .03, .035];
  tube(V(0, -H + .02, 0), V(0, .30, 0), .0055, ST); tube(V(0, -H - .09, 0), V(0, -H + .05, 0), .013, BK, 7); let o = V(0, -H - .09, 0); for (let i = 1; i <= 6; i++) { const a = i / 6 * Math.PI, w = V(.035 - Math.cos(a) * .035, -H - .09 - Math.sin(a) * .035, 0); tube(o, w, .012, BK, 6); o = w }
  if (!Q.mobile) for (let i = 0; i < N; i++) { const a = i / N * TAU, at = u => V(Math.cos(a) * R * Math.sin(u * 1.18) / Math.sin(1.18), .25 * (Math.cos(u * 1.5) - .07) - .006, Math.sin(a) * R * Math.sin(u * 1.18) / Math.sin(1.18)); tube(at(.05), at(.5), .0022, ST, 3); tube(at(.5), at(1), .0022, ST, 3); tube(V(0, -.06, 0), at(.5), .002, ST, 3) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(No, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g
}
function initBrolly() {
  const mk = (g, o, key) => { const M = new THREE.InstancedMesh(g, patch(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, ...o }), { key }), MAX); M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); M.frustumCulled = false; M.receiveShadow = true; M.castShadow = key === 'brl'; M.count = 0; M.visible = false; scene.add(M); return M };
  cloth = mk(dome(), { roughness: .42 }, 'brl'); cloth.setColorAt(0, COL[0]); cloth.instanceColor.setUsage(THREE.DynamicDrawUsage); frame = mk(bones(), { roughness: .35, metalness: .4 }, 'brlf')
}
const NO = /^(idf|kid|boy|girl|tallit|you)/, OK = { walk: 1, idle: 1, talk: 1, old: 1 };
/** Под крышей рынка и сводами зонт не нужен. */
const roof = (x, z) => { const c = D.city, i = Math.floor(x - c.x0), j = Math.floor(z - c.z0); return i >= 0 && j >= 0 && i < c.w && j < c.h && D.lightImg.d.data[(j * c.w + i) * 4 + 2] > 90 };
/** Насколько раскрыт зонт у этого человека: 0 нет, 1 полностью. */
function brolly(a, clip, d) {
  const w = U.uWet.value; if (w < .06 || d > (Q.mobile ? 45 : 90) || n >= MAX || !OK[clip] || !a.av.brl || a.in || a.tr || a.ins || a.pram || NO.test(a.av.id)) return 0;
  const h = a.t * 41.3 % 1; if (h > .62) return 0; if (roof(a.x, a.z)) return 0; const k = (w - .06 - h * .7) / .12; return k <= 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k)
}
const beginBrolly = () => { n = 0 };
/** M: матрица человека, b: место кисти в позе с зонтом. */
function putBrolly(M, a, b, k) { if (n >= MAX) return; const w = Math.max(.12, k); t.makeTranslation(0, H, 0); m.compose(p.set(b[0], b[1], b[2]), q.setFromEuler(e.set(-.17 + (a.t * 7 % 1) * .1, a.t * 30, b[0] > 0 ? .10 : -.10 * -1, 'ZXY')), s.set(1, 1, 1)).multiply(t).premultiply(M); frame.setMatrixAt(n, m); m.scale(s.set(w, 1 + (1 - w) * 1.2, w)); cloth.setMatrixAt(n, m); cloth.setColorAt(n, COL[a.t * 613 % COL.length | 0]); n++ }
function endBrolly() { for (const M of [cloth, frame]) { M.count = n; M.visible = n > 0; if (n) M.instanceMatrix.needsUpdate = true } if (n) cloth.instanceColor.needsUpdate = true }

/** Поза руки: плечо и локоть считаются по месту кисти, пальцы сжаты как на телефоне. S: матрицы кожи, hand: середина кулака. */
function brollyPose(a, C, st, J, W, IR, Hh) {
  const N_ = J.joints, id = k => N_.indexOf('Bip01 R ' + k), U_ = id('UpperArm'), E_ = id('Forearm'), K_ = id('Hand'); if (U_ < 0 || E_ < 0 || K_ < 0) return null; const nj = N_.length, V = () => new THREE.Vector3(), mm = new THREE.Matrix4(), T1 = new THREE.Matrix4(), T2 = new THREE.Matrix4(), v = V(), Q_ = new THREE.Quaternion(), sc = V();
  const pose = f => { const b = f * st; for (let i = 0; i < nj; i++) { const r = a.rest[i]; Q_.set(C[b + i * 4], C[b + i * 4 + 1], C[b + i * 4 + 2], C[b + i * 4 + 3]).normalize(); if (!i) v.set(C[b + nj * 4], C[b + nj * 4 + 1], C[b + nj * 4 + 2]).multiplyScalar(Hh / 16000); else v.set(r[0], r[1], r[2]); mm.compose(v, Q_, sc.setScalar(r[3])); if (J.parents[i] < 0) W[i].copy(mm); else W[i].multiplyMatrices(W[J.parents[i]], mm) } };
  pose(J.clips.phone.o + 8); const inv = W[K_].clone().invert(), fin = []; for (let i = K_ + 1; i < nj; i++) if (J.parents[i] === K_) fin.push([i, inv.clone().multiply(W[i])]);
  pose(J.clips.idle.o); const S = V().setFromMatrixPosition(W[U_]), E = V().setFromMatrixPosition(W[E_]), K = V().setFromMatrixPosition(W[K_]), l1 = S.distanceTo(E), l2 = E.distanceTo(K), sd = Math.sign(S.x) || -1, k = (l1 + l2) / .56;
  const T = S.clone().add(V().set(-sd * .035 * k, -.115 * k, .27 * k)), d = T.clone().sub(S), L = Math.min(d.length(), (l1 + l2) * .98); d.normalize(); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), pole = V().set(sd * .4, -1, -.25); pole.addScaledVector(d, -pole.dot(d)).normalize(); const E1 = S.clone().addScaledVector(d, x).addScaledVector(pole, h);
  const swing = (o, from, to, L_) => { Q_.setFromUnitVectors(from.clone().sub(o).normalize(), to.clone().sub(o).normalize()); T1.makeTranslation(o.x, o.y, o.z).multiply(T2.makeRotationFromQuaternion(Q_)).multiply(T2.makeTranslation(-o.x, -o.y, -o.z)); for (const i of L_) W[i].premultiply(T1) }, arm = [U_, E_, K_];
  swing(S, E, E1, arm); K.setFromMatrixPosition(W[K_]); swing(E1, K, T, [E_, K_]); for (const [i, r] of fin) W[i].multiplyMatrices(W[K_], r);
  const c = V(); fin.forEach(([i]) => c.add(V().setFromMatrixPosition(W[i]))); c.multiplyScalar(1 / (fin.length || 1)); return { S: W.map((w, i) => w.clone().multiply(IR[i])), hand: [c.x, c.y, c.z] }
}
return { initBrolly, brollyPose, brolly, beginBrolly, putBrolly, endBrolly }
})();
