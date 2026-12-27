// Позы кошки: повороты костей считаются от позы покоя, лапы ставит обратная кинематика, поэтому они стоят на земле и не скользят.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), Qt = () => new THREE.Quaternion(), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), rad = Math.PI / 180, lerp = (a, b, t) => a + (b - a) * t, sm = t => t * t * (3 - 2 * t);
export const GROUND = -.865, STRIDE = 1.24, TROT = 2.1; // единицы модели: длина корпуса с хвостом 2,5
/** Кадров и секунд в каждом движении. */
export const CLIPS = { walk: [28, .6], trot: [16, .42], stand: [40, 6], sit: [48, 8], groom: [36, 3], loaf: [32, 8], sleep: [20, 5] };
let o = 0; export const OFF = {}; for (const k in CLIPS) { OFF[k] = o; o += CLIPS[k][0] } export const ROWS = o;
const LEG = { fl: [13, 14, 15, 16], fr: [18, 19, 20, 21], hl: [29, 30, 31, 32], hr: [34, 35, 36, 37] };
/** R: положения суставов в покое, par: родители. Возвращает функцию (движение, фаза 0..1) → [поворот, положение] для каждой кости. */
export function poser(R, par) {
  const n = R.length, D = R.map((p, i) => par[i] < 0 ? p.clone() : p.clone().sub(R[par[i]]));
  const ang = v => Math.atan2(v.z, v.y); // наклон в плоскости бега
  const rot = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x * rad, y * rad, z * rad, 'YXZ'));
  return (clip, f) => {
    const w = f * 2 * Math.PI, A = Array(n).fill(null), P = [], t = {}; // t: задание позы
    const br = Math.sin(w * 2) * .5 + .5; let foot = {}, root = V(0, 0, 0), rear = [0, 0, 0], front = [0, 0, 0], neck = [0, 0, 0], head = [0, 0, 0], tail = null;
    const st = (z, y = 0, p = 0, m = 0) => ({ z, y, p, m }); // лапа: вынос вперёд, подъём, наклон лапы, наклон плюсны
    if (clip === 'walk' || clip === 'trot') {
      const tr = clip === 'trot', duty = tr ? .5 : .64, S = tr ? 1.05 : STRIDE * duty, ph = tr ? { hl: 0, fr: 0, hr: .5, fl: .5 } : { hl: 0, fl: .23, hr: .5, fr: .73 };
      for (const k in ph) { const q = (f + ph[k]) % 1, h = k[0] === 'h', c = h ? .02 : .06; if (q < duty) { const u = q / duty; foot[k] = st(c + S * (.5 - u), 0, u > .8 ? (u - .8) * 5 * 34 : 0, h ? lerp(-14, 26, u) : lerp(-4, 16, u)) } else { const u = (q - duty) / (1 - duty), e = sm(u), l = Math.sin(Math.PI * Math.pow(u, .8)); foot[k] = st(c + S * (e - .5), l * (tr ? .20 : .135), lerp(34, -10, u) + 26 * l, h ? lerp(26, -14, u) + 24 * l : lerp(16, -4, u) + 62 * l) } }
      root.y = -.045 + (tr ? .035 : .014) * Math.cos(w * 2 + .6); root.x = tr ? 0 : .018 * Math.sin(w);
      rear = [2 + 1.6 * Math.sin(w * 2), 5 * Math.sin(w), 3 * Math.sin(w)]; front = [-1.5 * Math.sin(w * 2), -4 * Math.sin(w), 0]; neck = [tr ? 10 : 14, -2 * Math.sin(w), 0]; head = [2 * Math.sin(w * 2), 0, 0];
      tail = [0, 1, 2, 3].map(i => [(tr ? 8 : 26) + i * (tr ? 3 : 13), 7 * Math.sin(w - i * .8)])
    } else if (clip === 'stand') {
      foot = { fl: st(.02), fr: st(-.04), hl: st(-.03, 0, 0, 4), hr: st(.07, 0, 0, -6) }; root.y = -.012 + .004 * br; const l = Math.sin(w), l2 = Math.sin(w * 2 + 1); neck = [6 + 5 * l2, 16 * l, 0]; head = [-4 * l2, 24 * l, 3 * l]; tail = [0, 1, 2, 3].map(i => [30 + i * 14, 9 * Math.sin(w * 2 - i * .9) * (1 + i * .5)])
    } else if (clip === 'sit' || clip === 'groom') {
      const g = clip === 'groom'; rear = [-36, 0, 0]; front = [-39, 0, 0]; root.y = -.300 + .003 * br; root.z = -.10;
      foot = { fl: st(-.22, 0), fr: st(-.19, 0), hl: st(.44, .012, 0, -64), hr: st(.42, .012, 0, -64) };
      const l = Math.sin(w) * .8 + Math.sin(w * 2 + 2) * .5, l2 = Math.sin(w * 3) * .5; neck = [-10 + 4 * l2, 16 * l, 0]; head = [-3 * l2 + 2, 26 * l, 4 * l];
      if (g) { const k = Math.sin(w * 3); neck = [36 + 7 * k, -14, 0]; head = [44 + 13 * k, -18, 8]; foot.fr = st(.10, .52 + .04 * k, 80, 90) }
      tail = [0, 1, 2, 3].map(i => [[-24, -4, 0, 0][i], [18, 62, 104, 138 + (g ? 0 : 8 * Math.sin(w * 2))][i]])
    } else if (clip === 'loaf') {
      root.y = -.505 + .006 * br; rear = [-3, 0, 0]; front = [-3, 0, 0]; foot = { fl: st(.17, .02, 0, -72), fr: st(.14, .02, 0, -72), hl: st(.30, .012, 0, -66), hr: st(.30, .012, 0, -66) };
      const l = Math.sin(w), l2 = Math.sin(w * 2 + .7); neck = [-4 + 3 * l2, 12 * l, 0]; head = [4 - 2 * l2, 24 * l, 0]; tail = [0, 1, 2, 3].map(i => [[-46, -30, -4, 0][i], [24, 58, 92, 122 + 9 * Math.sin(w * 2)][i]])
    } else { // дремлет, положив голову на лапы
      root.y = -.515 + .010 * br; rear = [-2, 9, 0]; front = [2, -9, 0]; foot = { fl: st(.21, .02, 0, -74), fr: st(.13, .02, 0, -74), hl: st(.33, .012, 0, -66), hr: st(.30, .012, 0, -66) };
      neck = [40 - 2 * br, -12, 0]; head = [10, -26, 9]; tail = [0, 1, 2, 3].map(i => [[-46, -28, -4, 0][i], [28, 66, 106, 140][i]])
    }
    const Af = rot(...front), Ar = rot(...rear); const set = (i, q) => { A[i] = q };
    for (let i = 0; i < n; i++) { const p = par[i], a = p < 0 ? null : A[p]; P[i] = p < 0 ? R[i].clone().add(root) : P[p].clone().add(D[i].clone().applyQuaternion(a)); A[i] = a ? a.clone() : Qt();
      if (i === 2) set(i, Af); else if (i === 22) set(i, Ar); else if (i === 3) set(i, Af.clone().multiply(rot(0, neck[1] * .25))); else if (i === 4) set(i, rot(neck[0] + front[0] * .4, neck[1] + front[1])); else if (i === 5) set(i, rot(...head).premultiply(rot(0, front[1])));
      else if (i > 5 && i < 12) { A[i] = A[5].clone(); P[i] = P[5].clone().add(R[i].clone().sub(R[5]).applyQuaternion(A[5])) } } // уши, глаза и челюсть вместе с головой
    { const m = Af.clone().slerp(Ar, .5); for (const i of [0, 1]) { A[i] = m; P[i] = P[2].clone().add(R[i].clone().sub(R[2]).applyQuaternion(m)) } }
    // ноги
    for (const k in LEG) { const [h, e, a, w1] = LEG[k], F = foot[k], fr = k[0] === 'f', body = fr ? Af : Ar, yaw = rot(0, fr ? front[1] : rear[1]), H = P[h], sd = Math.sign(R[h].x);
      const paw = V(R[w1].x, R[w1].y + F.y, R[w1].z + F.z); if (Math.abs(front[1]) > 20 || Math.abs(rear[1]) > 20) { const c = P[fr ? 3 : 23], c0 = R[fr ? 3 : 23]; paw.x -= c0.x; paw.z -= c0.z; paw.applyQuaternion(yaw); paw.x += c.x; paw.z += c.z } else paw.x += root.x * .2; paw.z += fr ? 0 : 0;
      const Am = yaw.clone().multiply(rot(F.m)), Ap = yaw.clone().multiply(rot(F.p)); const ank = paw.clone().sub(D[w1].clone().applyQuaternion(F.p ? Am : Am));
      const l1 = Math.hypot(D[e].y, D[e].z), l2 = Math.hypot(D[a].y, D[a].z), iy = yaw.clone().invert(), d = ank.clone().sub(H).applyQuaternion(iy); let L = Math.hypot(d.y, d.z); const Lm = l1 + l2; if (L > Lm * .998) { const s = Lm * .998 / L; d.y *= s; d.z *= s; L = Lm * .998 } const Ln = Math.abs(l1 - l2) + .02; L = Math.max(L, Ln);
      const base = Math.atan2(d.z, d.y), c = Math.acos(THREE.MathUtils.clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1)), s = fr ? 1 : -1; // локоть назад, колено вперёд
      const a1 = base + s * c, k1 = V(0, Math.cos(a1) * l1, Math.sin(a1) * l1), v2 = V(0, d.y, d.z).sub(k1), a2 = Math.atan2(v2.z, v2.y); const q1 = yaw.clone().multiply(Qt().setFromAxisAngle(X, a1 - ang(D[e]))), q2 = yaw.clone().multiply(Qt().setFromAxisAngle(X, a2 - ang(D[a])));
      A[h] = q1; P[e] = H.clone().add(D[e].clone().applyQuaternion(q1)); A[e] = q2; P[a] = P[e].clone().add(D[a].clone().applyQuaternion(q2)); A[a] = Am; P[w1] = P[a].clone().add(D[w1].clone().applyQuaternion(Am)); A[w1] = Ap }
    // хвост: высота и поворот каждого звена
    if (tail) for (let i = 0; i < 4; i++) { const j = 24 + i, el = tail[i][0] * rad, yw = tail[i][1] * rad, dir = V(-Math.sin(yw) * Math.cos(el), Math.sin(el), -Math.cos(yw) * Math.cos(el)).applyQuaternion(rot(0, rear[1])); const d0 = (i < 3 ? D[j + 1] : D[27]).clone().normalize(); A[j] = Qt().setFromUnitVectors(d0, dir); P[j] = P[j - 1].clone().add(D[j].clone().applyQuaternion(A[j - 1])); if (A[j] && P[j].y < GROUND + .075) P[j].y = GROUND + .075 }
    return [A, P]
  }
}
