// Долина Кедрон и западный склон Масличной горы: террасы, кладбища, дороги, оливы и кипарисы. Данные build/v26/vale.py.
import { THREE, D, Q, patch, gy, clamp, scene, texture } from './core.js';
import { Geo, L, cityMat } from './geo.js';
import { jz } from './net.js';
import { hash, frame, wall } from './city.js';
import { addMesh, scatter } from './props.js';
const mob = Q.mobile, X = [1, 0, 0], Z = [0, 0, 1], ST = [228, 214, 188], CAP = [240, 232, 214], LOOK = [1418, 93]; let V = null, M = null;
export const valeU = { uVale: { value: null } };
/** Рисунок земли склона поверх обычной раскраски; near = доля вблизи зрителя. */
export const VALE = `uniform sampler2D uVale;
vec3 valeC(vec2 P,vec3 c,float gd,float near){ vec2 q=(P-vec2(868.,-640.))/vec2(640.,1280.),e=min(q,1.-q); float k=smoothstep(0.,.03,min(e.x*step(.5,q.x)+step(q.x,.5),e.y)); if(q.x<0.||k<=0.) return c;
  vec3 v=texture2D(uVale,q).rgb; float n=1.-smoothstep(20.,160.,gd); if(n>0.) v*=mix(1.,.62+.42*vn(P*2.3)+.36*vn(P*9.7),n); v=mix(v,v*(.86+.28*vn(P*.21)),.8); return mix(c,v,k*mix(near,1.,smoothstep(50.,170.,gd))); }
`;
export async function loadVale() {
  const [j, t] = await Promise.all([jz('data/vale'), texture(`data/${mob ? 'valem' : 'vale'}.webp`)]); V = j; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = mob ? 4 : 8; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; valeU.uVale.value = t;
  const { unz } = await import('./net.js');[M, V.T] = await Promise.all([unz(V.m).then(b => new Uint8Array(b)), unz(V.t).then(b => new DataView(b))])
}
const inBox = (x, z) => x > V.box[0] && x < V.box[0] + V.box[2] - 20 && z > V.box[1] && z < V.box[1] + V.box[3];
const kind = (x, z) => { const i = Math.floor(x - V.box[0]), j = Math.floor(z - V.box[1]); return i < 0 || j < 0 || i >= V.box[2] || j >= V.box[3] ? 0 : M[j * V.box[2] + i] };
/** До постройки земли и домов: свои деревья, лишние дома убрать, высоты монастырей и сараев поправить. */
export function tuneVale() {
  const C = D.city, mount = t => t[0] > 570 && t[0] < 905 && t[1] > -390 && t[1] < 90 && t[3] === 38;
  C.trees = C.trees.filter(t => !mount(t) && !(t[0] > 893 && t[1] > -560 && t[1] < 330 && !(t[0] > 1405 && t[1] > 50 && t[1] < 140)));
  const n = V.T.byteLength / 6; for (let i = 0; i < n; i++) { if (mob && i % 3 === 0) continue; const o = i * 6, x = V.T.getInt16(o, true) / 16, z = V.T.getInt16(o + 2, true) / 16, k = V.T.getUint8(o + 4), s = V.T.getUint8(o + 5) / 100, up = x < 905 && z > -390 && z < 90 && x < 877 + (z + 390) * .065; const y = up ? 38 : gy(x, z); C.trees.push(k === 6 ? [x, z, 2, y - .75 * s, s * .66] : [x, z, k, y, s]) }
  const bye = (x, z) => D.bld.forEach(b => { const r = b[8]; let u = 0, v = 0; for (let k = 0; k < r.length; k += 2) { u += r[k]; v += r[k + 1] } if (Math.hypot(u / r.length / 5 - x, v / r.length / 5 - z) < 1.6) { b.skip = true; b[1] = 0; lower(r) } });
  const c = D.city, lower = r => { let a = 1e9, b = -1e9, p = 1e9, q = -1e9; for (let k = 0; k < r.length; k += 2) { a = Math.min(a, r[k]); b = Math.max(b, r[k]); p = Math.min(p, r[k + 1]); q = Math.max(q, r[k + 1]) } for (let z = Math.floor(p / 10 - c.z0); z <= q / 10 - c.z0; z++) for (let x = Math.floor(a / 10 - c.x0); x <= b / 10 - c.x0; x++) if (x >= 0 && z >= 0 && x < c.w && z < c.h) { const i = z * c.w + x; D.height[i] = Math.min(D.height[i], 2) } };
  for (const [x, z] of [[925.3, -115.2], [1016.8, -375.9], [897.7, -166.5], [890.1, -216], [880.1, -250.3], [885, -270.4], [879.3, -298.9], [879.3, -323.9], [906.2, -51.9], [883.9, -91.5], [873.8, 73.2], [808, 151.8], [921.6, 95.2]]) bye(x, z);
  // раскопки у Южной стены: низкие каменные остатки, а не дома
  for (const [x, z, h] of [[922, 85.5, 1.2], [913.8, 105.9, 1.2], [878.1, 110.5, 2.2], [870.8, 133.5, 2.6], [813.1, 76.9, 3.4], [908.9, 1.9, 1.5]]) D.bld.forEach(b => { const r = b[8]; let u = 0, v = 0; for (let k = 0; k < r.length; k += 2) { u += r[k]; v += r[k + 1] } if (Math.hypot(u / r.length / 5 - x, v / r.length / 5 - z) < 1.6) { b[1] = h; b[4] = 0; lower(r) } });
  // дворовые ограды снесённых здесь домов, их высота и тёмный след на земле
  c.infill.forEach(q => { const p = q[1]; if (p.length && p[0] > 900 && p[0] < 920 && p[1] > 80 && p[1] < 96) q[1] = [] });
  for (const e of c.edges) if (e[4] && e[6][0] > 900 && e[6][0] < 930 && e[6][1] > 80 && e[6][1] < 112) e[4] = 0;
  const li = D.lightImg.d.data, soft = (x0, z0, x1, z1, top, pad) => { for (let z = Math.floor(z0 - c.z0) - pad; z < z1 - c.z0 + pad; z++) for (let x = Math.floor(x0 - c.x0) - pad; x < x1 - c.x0 + pad; x++) { const i = z * c.w + x, e = Math.max(0, x0 - c.x0 - x, x - x1 + c.x0, z0 - c.z0 - z, z - z1 + c.z0); if (e <= 0) { D.height[i] = Math.min(D.height[i], top); li[i * 4 + 2] = 0 } const k = Math.max(0, 1 - e / pad); li[i * 4] = Math.max(li[i * 4], li[i * 4] + (190 - li[i * 4]) * k) } };
  soft(912, 89, 932, 97, 1.5, 6); soft(847, 97, 935, 123, 1.5, 14); soft(866, 124, 878, 140, 2.6, 8);
  for (const b of D.bld) { const x = b[8][0] / 10, z = b[8][1] / 10; if (x > 960 && z < 60 && !b.skip && b[1] > 4.5) b[1] = 4 + hash(x, z) * 1.2 }
  D.valeH = (x, z, h) => { if (!inBox(x, z)) return h; if (V.h.some(q => Math.hypot(q[0] - x, q[1] - z) < 15)) return 0; for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4], [0, 0]]) if (kind(x + a, z + b) === 1) return 0; return z < 200 && z > -480 && x < 1420 ? Math.min(h, 3.6 + hash(x, z) * 3) : h };
  D.valeOwn = (x, z) => inBox(x, z) && z < 330
}
// ---------- террасы и ограды
function walls() {
  let g = new Geo(60000); const P = [], I = [], N = []; const flush = () => { addMesh(g, false); g = new Geo(60000) };
  for (const [k, hd, p] of V.w) {
    const h = hd / 10, n = p.length / 2, q = i => [p[i * 2] / 10, p[i * 2 + 1] / 10], nr = i => { const a = q(Math.max(0, i - 1)), b = q(Math.min(n - 1, i + 1)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] }; let run = 0;
    const pts = []; for (let i = 0; i < n; i++) { const [x, z] = q(i), m = nr(i), y = gy(x, z); pts.push({ x, z, m, y, lo: Math.min(y, gy(x + m[0], z + m[1])) - .7 }) }
    for (let i = 0; i < n - 1; i++) {
      const a = pts[i], b = pts[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z); if (l < .15) continue; const s = 250 - 18 * hash(a.x, a.z), c = [s, s * .965, s * .89], uv = (y0, y1, y2, y3) => [run, y0, run + l, y1, run + l, y2, run, y3];
      if (k === 0) { // лицо террасы, светлый верхний ряд и насыпь за ней
        const T = v => v.y + h, w = .42; g.quad([a.x, a.lo, a.z], [b.x, b.lo, b.z], [b.x, T(b), b.z], [a.x, T(a), a.z].slice(), c, L.RUBBLE, uv(a.lo, b.lo, T(b), T(a)));
        g.quad([a.x, T(a), a.z], [b.x, T(b), b.z], [b.x - b.m[0] * w, T(b), b.z - b.m[1] * w], [a.x - a.m[0] * w, T(a), a.z - a.m[1] * w], CAP, L.RUBBLE);
        const back = v => { let d = 1; while (d < 9 && gy(v.x - v.m[0] * d, v.z - v.m[1] * d) < v.y + h) d += .5; const x = v.x - v.m[0] * d, z = v.z - v.m[1] * d; return [x, gy(x, z) - .05, z] }, A = back(a), B = back(b), o = P.length / 3;
        P.push(a.x - a.m[0] * w * .5, T(a) - .03, a.z - a.m[1] * w * .5, b.x - b.m[0] * w * .5, T(b) - .03, b.z - b.m[1] * w * .5, ...B, ...A); for (let t = 0; t < 4; t++) N.push(0, 1, 0); I.push(o, o + 1, o + 2, o, o + 2, o + 3)
      } else { const lo = Math.min(a.y, b.y) - .5, t = [(b.x - a.x) / l, (b.z - a.z) / l], e = .2, F = frame(a.x, a.z, t[0], t[1], -t[1], t[0]), B = frame(b.x, b.z, -t[0], -t[1], t[1], -t[0]); for (const [f, y0, y1] of [[F, a.y, b.y], [B, b.y, a.y]]) g.quad(f.p(0, lo, e), f.p(l, lo, e), f.p(l, y1 + h, e), f.p(0, y0 + h, e), c, L.DRESS, uv(lo, lo, y1 + h, y0 + h)); g.quad(F.p(0, a.y + h, e), F.p(l, b.y + h, e), F.p(l, b.y + h, -e), F.p(0, a.y + h, -e), CAP, L.SAWN); for (const [f, y] of [[F, a.y], [B, b.y]]) g.quad(f.p(0, lo, -e), f.p(0, lo, e), f.p(0, y + h, e), f.p(0, y + h, -e), c, L.RUBBLE) }
      if (a.x < 955 && b.x < 955 && h > .95) wall(a.x, a.z, b.x, b.z); run += l
    } if (g.n > 55000) flush()
  } flush();
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); b.setIndex(I); b.computeVertexNormals(); const m = new THREE.Mesh(b, D.aroundMat); m.matrixAutoUpdate = false; m.receiveShadow = true; scene.add(m)
}
// ---------- надгробия
/** Настоящие сочетания с надгробий, без имён: здесь покоится, да будет душа его завязана в узел жизни. */
function letters() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; const T = [['פ״נ', 'איש תם וישר', 'ירא אלוקים', 'כל ימי חייו', 'הלך בדרך טובים', 'תנצב״ה'], ['פ״נ', 'אשה יקרה', 'צנועה וחסודה', 'עטרת בעלה', 'ותפארת בניה', 'תנצב״ה'], ['פה נטמן', 'עלה מארץ מרחק', 'אוהב תורה', 'ורודף שלום', 'זכרו לברכה', 'תנצב״ה'], ['מצבת קודש', 'עסק בצדקה', 'וגמילות חסדים', 'בירושלים', 'עיר הקודש', 'תנצב״ה']];
  T.forEach((l, i) => l.forEach((s, k) => { x.font = `${k === 0 || k === 5 ? 800 : 600} ${k === 0 || k === 5 ? 62 : 44}px "Frank Ruhl Libre",serif`; x.fillStyle = '#2b2620'; x.fillText(s, 128 + i * 256, 52 + k * 80, 226) }));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
function* tombs() {
  const near = [[], [], [], [], [], []], far = new Map(), text = [], stones = [], col = new THREE.Color(), A = -.36, ca = Math.cos(A), sa = Math.sin(A), PU = 2.32, PV = 1.13, R0 = mob ? 38 : 72, w = V.box; let n = 0;
  const put = (x, z, a, s, h, w1, c) => { const k = Math.floor(x / 160) + ',' + Math.floor(z / 160); far.has(k) || far.set(k, []); far.get(k).push([x, z, a, s, h, w1, c]); n++ };
  // еврейские участки: ряды смотрят на Храмовую гору
  const U = 520, W = 760; for (let i = -U; i < U; i++) for (let j = -W; j < W; j++) {
    if (j === -W && i % 8 === 0) yield;     if ((i + 700) % 8 === 7 || (j + 900) % 18 === 17) continue; const r = hash(i, j), b = hash(Math.floor((i + 700) / 8), Math.floor((j + 900) / 18)), u = i * PU + (r - .5) * .16, v = j * PV, x = 1240 + u * ca - v * sa, z = 40 + u * sa + v * ca; if (x < w[0] || x > 1500 || z < -240 || z > 480 || kind(x, z) !== 1 || r > .955 - b * .08) continue;
    const d = Math.hypot(x - LOOK[0], z - LOOK[1]); if (mob && (d > 260 || d > 70 && (i + j) % 2)) continue; const h = r < .06 ? 1.05 + b * .3 : .42 + b * .26 + hash(j, i) * .3, a = -A + (hash(j, i, 2) - .5) * .05, t = .80 + .2 * hash(i, j, 5) - .12 * b, wide = mob && d > 70 ? 2 : 1;
    if (d < R0) { const q = hash(i, j, 9), k = h > 1 ? 1 : q < .5 ? 0 : q < .68 ? 2 : q < .82 ? 3 : q < .9 ? 4 : 5, y = gy(x, z), S = 1.12; near[k].push({ x, z, y, r: a, sx: 1, sy: h / .6, c: new THREE.Color(t * S, t * S * .985, t * S * .95) }); if (d < 34 && k !== 4) text.push({ x, y: y + (h / .6) * (k === 1 ? .605 : k === 3 ? .33 : .60) + .008, z, r: a, v: Math.floor(q * 97) % 4 }); if (d < 44 && k !== 4) { const m = Math.floor(hash(j, i, 4) * 5); for (let e = 0; e < m; e++) { const o = (hash(i + e, j, 6) - .5) * 1.5, p = (hash(i, j + e, 7) - .5) * .6, ra = -a; stones.push({ x: x + o * Math.cos(ra) - p * Math.sin(ra), z: z + o * Math.sin(ra) + p * Math.cos(ra), y: y + (h / .6) * (k === 3 ? .33 : .60), r: o * 9, s: .035 + .04 * hash(e, i, j) }) } } }
    else put(x, z, a, 2.0, h, .9 * wide, t * .70)
  }
  // мусульманские и христианские участки у стены: мельче и вразнобой
  const mus = [[], [], []];
  yield; for (let z = w[1]; z < 90; z += 2.6) for (let x = w[0]; x < 1400; x += 1.9) { const r = hash(x, z), k = kind(x, z); if (k < 2 || r > (mob ? .4 : .74)) continue; const X1 = x + r * .9, Z1 = z + hash(z, x) * 1.1, A1 = 1.45 + (r - .5) * .3;
    if (X1 < 985) { const q = hash(z, x, 5), t = .74 + .2 * hash(z, x, 3); if (mob && x > 945) continue; mus[q < .42 ? 0 : q < .72 ? 1 : 2].push({ x: X1, z: Z1, y: gy(X1, Z1), r: A1, sx: .92 + r * .16, sy: .8 + r * .6, c: new THREE.Color(t, t * .98, t * .93) }); const c = Math.cos(A1) * .85, e = -Math.sin(A1) * .85; wall(X1 - c, Z1 - e, X1 + c, Z1 + e); put(X1, Z1, A1, 1.5, .1, .5, .5 + .2 * r); continue } // здесь ходят: подробные памятники, сквозь которые не пройти
    put(X1, Z1, A1, 1.7, .3 + r * .5, .62, .56 + .3 * hash(z, x, 3)) }
  const mk = f => { const g = new Geo(400); f(g); return g.geometry() }, C = [244, 238, 224], T = [252, 248, 238], bx = (g, x, y, z, a, h, b, c = C, l = L.SAWN) => g.box([x, y, z], X, Z, a, h, b, c, l, true, T, L.SAWN);
  const G = [g => { bx(g, 0, -.8, 0, 1.88, 1.3, .82, C, L.DRESS); bx(g, 0, .5, 0, 2.02, .1, .94) }, g => { bx(g, 0, -.8, 0, 1.8, 1.31, .84, C, L.DRESS); bx(g, 0, .51, 0, 1.98, .095, .98); g.quad([.905, .16, .16], [.905, .16, -.16], [.905, .34, -.16], [.905, .34, .16], [24, 22, 20], L.PAINT) }, g => { bx(g, 0, -.8, 0, 2.02, .98, .96, C, L.DRESS); bx(g, 0, .18, 0, 1.8, .42, .76) }, g => { bx(g, 0, -.8, 0, 1.96, 1.13, .9, C, L.DRESS); bx(g, -.9, .3, 0, .16, .92, .78) }, g => { bx(g, 0, -.8, 0, 1.94, 1.05, .9, C, L.DRESS); const n = 7, pt = i => [Math.cos(i / n * Math.PI) * .42, .25 + Math.sin(i / n * Math.PI) * .42]; for (let i = 0; i < n; i++) { const [z0, y0] = pt(i), [z1, y1] = pt(i + 1); g.quad([-.92, y0, z0], [.92, y0, z0], [.92, y1, z1], [-.92, y1, z1], T, L.PLAST); for (const s of [-1, 1]) s > 0 ? g.tri([.92, .25, 0], [.92, y1, z1], [.92, y0, z0], C, L.PLAST) : g.tri([-.92, .25, 0], [-.92, y0, z0], [-.92, y1, z1], C, L.PLAST) } }, g => { bx(g, 0, -.8, 0, 1.9, 1.24, .84, C, L.RUBBLE); bx(g, 0, .44, 0, 2.0, .06, .92); bx(g, 0, .5, 0, 1.7, .1, .7) }].map(mk);
  { // камни мусульманских могил: ступени, стоячие плиты в изголовье и в ногах, у части сверху земля с травой
    const S1 = [236, 230, 216], S2 = [246, 243, 234], slab = (g, x, h, w) => { bx(g, x, .2, 0, .1, h, w, S2); const n = 4; for (let i = 0; i < n; i++) { const p = k => [Math.cos(k / n * Math.PI) * w / 2, .2 + h + Math.sin(k / n * Math.PI) * w * .42], [z0, y0] = p(i), [z1, y1] = p(i + 1); g.quad([x - .05, y0, z0], [x + .05, y0, z0], [x + .05, y1, z1], [x - .05, y1, z1], S2, L.SAWN); g.tri([x + .05, .2 + h, 0], [x + .05, y1, z1], [x + .05, y0, z0], S2, L.SAWN, [0, 0, z1, y1 - h, z0, y0 - h]); g.tri([x - .05, .2 + h, 0], [x - .05, y0, z0], [x - .05, y1, z1], S2, L.SAWN, [0, 0, z0, y0 - h, z1, y1 - h]) } };
    const MG = [g => { bx(g, 0, -.6, 0, 1.9, .74, .84, S1, L.DRESS); bx(g, 0, .14, 0, 1.66, .2, .6, S2); bx(g, 0, .34, 0, 1.42, .16, .38, S2); slab(g, -.8, .72, .46); slab(g, .8, .42, .4) }, g => { for (const e of [-.36, .36]) bx(g, 0, -.6, e, 1.86, .98, .12, S1, L.DRESS); for (const e of [-.87, .87]) bx(g, e, -.6, 0, .12, .98, .84, S1, L.DRESS); g.quad([-.82, .3, .32], [.82, .3, .32], [.82, .3, -.32], [-.82, .3, -.32], [120, 96, 66], L.EARTH); slab(g, -.87, .8, .5) }, g => { bx(g, 0, -.6, 0, 1.84, .82, .8, S1, L.RUBBLE); bx(g, 0, .22, 0, 1.7, .1, .66, S2); slab(g, -.78, .55, .44) }];
    mus.forEach((l, i) => l.length && scatter(mk(MG[i]), cityMat, l, { cell: 60, dist: mob ? 90 : 190, shadow: true })); console.log('у Львиных ворот', mus.map(l => l.length).join())
  }
  yield; near.forEach((l, i) => l.length && scatter(G[i], cityMat, l, { cell: 60, dist: 700, shadow: true }));
  if (stones.length) scatter(mk(g => g.lathe(0, -.2, 0, [[.7, 0], [1, .35], [.75, .85], [.1, 1.05]], 5, [214, 204, 184], L.ROCK)), cityMat, stones, { cell: 90, dist: 200, shadow: false });
  if (text.length) { const m = patch(new THREE.MeshStandardMaterial({ map: letters(), transparent: true, depthWrite: false, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { key: 'epitaph' }); for (let v = 0; v < 4; v++) { const l = text.filter(t => t.v === v), g = new THREE.PlaneGeometry(.66, 1.3), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setX(i, (uv.getX(i) + v) / 4); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI / 2); if (l.length) scatter(g, m, l, { cell: 400, dist: 200, shadow: false }) } }
  // дальние: простой блок без дна
  const g = new THREE.BoxGeometry(1, 1, 1), ix = g.index.array, keep = []; for (let f = 0; f < 6; f++) if (f !== 3) for (let i = 0; i < 6; i++) keep.push(ix[f * 6 + i]); g.setIndex(keep); g.translate(0, .5, 0);
  const mat = patch(new THREE.MeshStandardMaterial({ roughness: .95 }), { key: 'grave', fMap: '{ float e=vn(vWP.xz*2.3+vWP.y),f=vn(vWP.xz*.23); diffuseColor.rgb*=(.74+.42*e)*(.88+.24*f); if(vWN.y<.5) diffuseColor.rgb*=.80; else diffuseColor.rgb*=1.10; }' }), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (const a of far.values()) { yield; const m = new THREE.InstancedMesh(g, mat, a.length); a.forEach(([x, z, r, l, h, w1, t], i) => { q.setFromAxisAngle(up, r); s.set(l, h + .7, w1); m.setMatrixAt(i, mt.compose(p.set(x, gy(x, z) - .7, z), q, s)); m.setColorAt(i, col.setRGB(t * 1.08, t * .96, t * .78)) }); m.computeBoundingSphere(); m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m) }
  console.log('надгробий', n, near.map(l => l.length).join())
}
// ---------- дома на склоне
function houses() {
  const g = new Geo(8000), ROOFC = [118, 128, 136];
  V.h.forEach(([x, z, l, w, a], i) => { l = Math.min(l, 13); w = Math.min(w, 8.5); const t = [Math.cos(a), 0, Math.sin(a)], n = [-t[2], 0, t[0]], y = Math.max(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => gy(x + t[0] * l / 2 * p + n[0] * w / 2 * q, z + t[2] * l / 2 * p + n[2] * w / 2 * q))), h = 2.7; g.box([x, y - 4, z], t, n, l, h + 4, w, ST, i % 2 ? L.DRESS : L.RUBBLE); g.box([x, y + h, z], t, n, l + 1.1, .2, w + 1.1, ROOFC, L.LEAD, false); g.box([x, y + h + .2, z], t, n, l + .5, .1, w + .5, ROOFC, L.ROOF);
    if (l > 7) { const cx = x + t[0] * l * .15, cz = z + t[2] * l * .15; g.lathe(cx, y + h + .3, cz, [[1.1, 0], [1.1, .75], [1.25, .8], [1.05, 1.05], [.6, 1.35], [.05, 1.5]], 14, [240, 238, 230], L.PLAST) }
    for (const [s, e, tt, nn, len] of [[-l / 2, w / 2, t, n, l], [l / 2, -w / 2, t.map(v => -v), n.map(v => -v), l], [l / 2, w / 2, n.map(v => -v), t, w], [-l / 2, -w / 2, n, t.map(v => -v), w]]) { const F = frame(x + t[0] * s + n[0] * e, z + t[2] * s + n[2] * e, tt[0], tt[2], nn[0], nn[2]), k = Math.max(1, Math.floor(len / 3)); for (let c = 0; c < k; c++) { const u = (c + .5) / k * len, dr = c === 0 && len === l; g.quad(F.p(u - .5, y + (dr ? .05 : 1), .03), F.p(u + .5, y + (dr ? .05 : 1), .03), F.p(u + .5, y + 2.1, .03), F.p(u - .5, y + 2.1, .03), dr ? [62, 84, 92] : [40, 42, 44], L.PAINT) } } });
  { // церковь Святого Стефана у дороги на Иерихон
    const x = 1012, z = -376, a = -.25, t = [Math.cos(a), 0, Math.sin(a)], n = [-t[2], 0, t[0]], y = gy(x, z), W = [246, 240, 226], P = (s, e) => [x + t[0] * s + n[0] * e, z + t[2] * s + n[2] * e], bl = (s, e, w, h, d) => { const [u, v] = P(s, e); g.box([u, y - 6, v], t, n, w, h + 6, d, W, L.SAWN, true, [214, 206, 190], L.ROOF); g.box([u, y + h, v], t, n, w + .5, .35, d + .5, W, L.SAWN); for (const k of [-1, 1]) for (const [T1, N1, len, off] of [[t, n, w, d], [n, t, d, w]]) { const T2 = T1.map(q => q * k * (T1 === t ? 1 : -1)), N2 = N1.map(q => q * k), F = frame(u + N2[0] * off / 2 - T2[0] * len / 2, v + N2[2] * off / 2 - T2[2] * len / 2, T2[0], T2[2], N2[0], N2[2]); for (let f = 0; f * 3.6 + 3 < h; f++) for (let c = 0, m = Math.floor(len / 2.8); c < m; c++) { const s0 = (c + .5) / m * len; g.quad(F.p(s0 - .45, y + 1 + f * 3.6, .04), F.p(s0 + .45, y + 1 + f * 3.6, .04), F.p(s0 + .45, y + 2.9 + f * 3.6, .04), F.p(s0 - .45, y + 2.9 + f * 3.6, .04), [84, 92, 100], L.PAINT) } } return [u, v] };
    bl(0, 0, 17, 11.5, 11); bl(-10, 1.5, 9, 7.5, 9); bl(9.5, -1, 7, 8, 8); const [u, v] = bl(4.5, 2.5, 4.8, 18, 4.8); g.lathe(u, y + 18.3, v, [[2.3, 0], [2.3, 1.3], [2.1, 2.3], [1.3, 3.5], [.1, 4.2]], 14, [204, 206, 206], L.PLAST); g.box([u, y + 22.4, v], X, Z, .14, 1.8, .14, [200, 160, 70], L.GOLD); g.box([u, y + 23.4, v], X, Z, .9, .14, .14, [200, 160, 70], L.GOLD)
  }
  addMesh(g, false)
}
export function* buildVale() { walls(); yield; yield* tombs(); yield; houses(); M = V.T = null }
export const valeData = () => V;
