// Вечерний свет: пятна под настоящими фонарями и перед витринами. Карта 1 м на точку лежит в свободном канале uLight.
import { D, U } from './core.js';
import { edgeFrame, hash } from './city.js';
import { SH, jewish } from './shabbat.js';
let last = null;
export function bakeGlow() {
  const C = D.city, w = C.w, h = C.h, t = performance.now(), A = new Float32Array(w * h), a = D.lightImg.d.data, H = D.height;
  const add = (x, z, R, s, k, f) => { // пятно радиусом R; дома заслоняют свет
    const X = x - C.x0, Z = z - C.z0, i0 = Math.max(0, Math.floor(X - R)), i1 = Math.min(w - 1, Math.ceil(X + R)), j0 = Math.max(0, Math.floor(Z - R)), j1 = Math.min(h - 1, Math.ceil(Z + R));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = i + .5 - X, dz = j + .5 - Z, d = Math.hypot(dx, dz); if (d >= R) continue; let v = s * Math.pow(1 + d * d / (k * k), -1.35) * (1 - (d / R) ** 4); if (f) v *= f(dx, dz); if (v < .004) continue; if (d > 3) { let b = 0; const n = Math.ceil(d / 1.6); for (let q = 1; q < n; q++) { const u = q / n; if (H[Math.floor(Z + dz * u) * w + Math.floor(X + dx * u)] > 6) { b++; if (b > 1) break } } if (b > 1) continue } A[j * w + i] += v } };
  for (const [x, z, r, m] of C.lamps) m ? add(x + Math.sin(r) * .3, z + Math.cos(r) * .3, 10, .62, 2.7) : add(x + Math.sin(r) * .9, z + Math.cos(r) * .9, 17, .85, 4.4);
  // витрины: полоса света на тротуаре, у каждой лавки своя яркость
  let n = 0; D.bld.forEach((b, bi) => { if (b.skip) return; for (let i = 0; i < b[8].length / 2; i++) { if (+b[9][i] < 3) continue; const { F, l } = edgeFrame(b[8], i, b[11]); if (l < 2.8) continue; const m = Math.max(1, Math.round(l / 4.3)); for (let q = 0; q < m; q++) { const p = F.p((q + .5) * l / m, 0, .5), e = hash(bi * 7 + i, q, 3); if (e < .22 || SH.on && jewish(p[0], p[2])) continue; n++; add(p[0], p[2], 8, .22 + .34 * e, 2.1, (dx, dz) => dx * F.nx + dz * F.nz > -.9 ? 1 : 0) } } });
  for (let i = 0; i < A.length; i++) a[i * 4 + 3] = Math.min(255, 255 * (1 - Math.exp(-A[i] * 1.15))); U.uLight.value.needsUpdate = true; last = SH.on; console.log('вечерний свет: фонарей', C.lamps.length, 'витрин', n, Math.round(performance.now() - t), 'мс')
}
/** Шабат гасит еврейские витрины: карта считается заново только при смене. */
export const syncGlow = () => { if (last !== null && last !== SH.on) bakeGlow() };
