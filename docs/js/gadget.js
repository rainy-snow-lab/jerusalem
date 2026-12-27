// Телефоны и фотоаппараты в руках: предмет привязан к правой кисти, место берётся из кадров движения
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
