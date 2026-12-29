// Облегчение кадра: мелочь, которую с такого расстояния всё равно не видно, не рисуется; большие модели порезаны на куски; скорость подбирается сама в обе стороны.
import { THREE, Q, renderer, camera } from './core.js';
const T = [.02, .04, .08, .16, .32, .64], K = T.length, live = new Set(), drop = function () { this.array = null };
/** Сортирует треугольники от крупных к мелким. lv[k] = сколько индексов нужно, если мельче T[k] метра не рисовать. */
function rank(P, I, pick) {
  const n = pick ? pick.length : I.length / 3, cls = new Uint8Array(n), cnt = new Uint32Array(K + 1);
  for (let i = 0; i < n; i++) {
    const o = (pick ? pick[i] : i) * 3, a = I[o] * 3, b = I[o + 1] * 3, c = I[o + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], wx = ux - vx, wy = uy - vy, wz = uz - vz;
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, m = Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, wx * wx + wy * wy + wz * wz), t = m ? Math.sqrt((x * x + y * y + z * z) / m) : 0; // высота треугольника над самой длинной стороной
    let k = 0; while (k < K && t >= T[k]) k++; cls[i] = k; cnt[k]++
  }
  const at = new Uint32Array(K + 1), lv = []; for (let k = K, s = 0; k >= 0; k--) { at[k] = s; s += cnt[k] * 3; if (k) lv[k - 1] = s }
  const R = P.length / 3 > 65535 ? new Uint32Array(n * 3) : new Uint16Array(n * 3); for (let i = 0; i < n; i++) { const o = (pick ? pick[i] : i) * 3; let q = at[cls[i]]; R[q++] = I[o]; R[q++] = I[o + 1]; R[q++] = I[o + 2]; at[cls[i]] = q }
  return { R, lv }
}
const range = (g, t) => { let k = -1; while (k < K - 1 && t >= T[k + 1]) k++; return k < 0 ? Infinity : g.userData.lv[k] };
/** Подробности карты теней: в широкой карте точка в несколько сантиметров, тоньше неё тени не бывает. */
function before(r, o, c, sc, g) { const w = (sc.right - sc.left) / (Q.mobile ? 1536 : 3072); g.userData.was = g.drawRange.count; if (w > .03) g.drawRange.count = Math.min(g.drawRange.count, g.userData.lv[1]) }
function after(r, o, c, sc, g) { g.drawRange.count = g.userData.was }
/** Готовит неподвижную модель: порядок треугольников, память после отправки на видеокарту. */
export function lite(m, I = m.geometry.index.array) {
  const g = m.geometry, P = g.attributes.position.array, { R, lv } = rank(P, I); g.setIndex(new THREE.BufferAttribute(R, 1)); adopt(m, lv); return m
}
function adopt(m, lv) { const g = m.geometry; g.userData.lv = lv; m.onBeforeShadow = before; m.onAfterShadow = after; live.add(m); g.addEventListener('dispose', () => live.delete(m)) }
const frees = g => { g.index?.onUpload(drop); for (const k in g.attributes) { const a = g.attributes[k]; (a.isInterleavedBufferAttribute ? a.data : a).onUpload(drop) } };
/** Модели на полгорода режутся на клетки: рисуется только то, что в кадре. */
function carve(m) {
  const g = m.geometry, P = g.attributes.position.array, I = g.index.array, n = I.length / 3, C = [], MIN = Q.mobile ? 9000 : 7000;
  const cut = (L, x, z, S) => { if (!L.length) return; if (L.length < MIN || S <= 72) { C.push(L); return } const h = S / 2, B = [[], [], [], []]; for (const i of L) { const a = I[i * 3] * 3; B[(P[a] >= x + h ? 1 : 0) + (P[a + 2] >= z + h ? 2 : 0)].push(i) } B.forEach((b, k) => cut(b, x + (k & 1) * h, z + (k >> 1) * h, h)) };
  { const c = g.boundingSphere.center, r = g.boundingSphere.radius; cut([...Array(n).keys()], c.x - r, c.z - r, r * 2) }
  if (C.length < 2) return; live.delete(m);
  for (const p of C) { const { R, lv } = rank(P, I, p), q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new THREE.BufferAttribute(R, 1));
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (let i = 0; i < R.length; i++) { const a = R[i] * 3, x = P[a], y = P[a + 1], z = P[a + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z }
    q.boundingSphere = new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2); q.index.onUpload(drop);
    const c = new THREE.Mesh(q, m.material); c.castShadow = m.castShadow; c.receiveShadow = m.receiveShadow; c.customDepthMaterial = m.customDepthMaterial; c.matrixAutoUpdate = false; c.renderOrder = m.renderOrder; adopt(c, lv); m.add(c) }
  m.layers.disableAll(); // сама модель больше не рисуется, только её куски; видимость по-прежнему общая
}
/** Один раз после сборки города. */
export function* settleScene() {
  for (const m of [...live]) { const g = m.geometry; if (g.boundingSphere.radius > 90 && g.index.count > 9000) { carve(m); yield } }
  for (const m of live) frees(m.geometry);
}
/** Память новых подробных домов. */
export const freed = m => { if (m) frees(m.geometry); return m };
let tick = 0;
/** Сколько мелочи рисовать: треугольник тоньше точки экрана пропускаем. */
const cw = new THREE.Vector3(); // сетка может быть сдвинута или вращаться (крылья мельницы, вагоны)
export function liteTick(now) {
  if (tick++ % 8 && !now) return; const h = renderer.domElement.height || 720, px = 2 * Math.tan(camera.fov * .00872665) / h * (Q.mobile ? 1.1 : .75), p = camera.position;
  for (const m of live) { const g = m.geometry, s = g.boundingSphere, d = Math.max(0, cw.copy(s.center).applyMatrix4(m.matrixWorld).distanceTo(p) - s.radius); g.drawRange.count = range(g, d * px) }
}
