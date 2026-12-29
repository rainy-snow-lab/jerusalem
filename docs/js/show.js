// То, что вокруг прогулки: ход времени, подстройка скорости, счётчик кадров, пролёт над городом и фоторежим.
import { THREE, Q, U, D, renderer, camera, clamp, lerp, setTime, stepClouds, stepShadowHeight, partOf, HOURS, light, gy } from './core.js';
import { post, gradeSet } from './post.js';
import { prefs, save, axes } from './input.js';
const $ = i => document.getElementById(i), still = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- время идёт само
/** h: час; flow: идёт ли время; rain: насколько затянуло небо, от 0 до 1. Час игры длится полторы минуты, ночью вдвое короче. */
export const day = { h: HOURS.day, flow: true, rain: 0, part: 'day', acc: 0, onpart() { } };
const RATE = 1 / 90;
export function tint(over) { const g = light.g, w = [[.93, 1, 1.07], [.99, 1.005, 1.01], .92, .12], k = day.rain * (1 - light.night), m = (a, b) => Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], k)) : lerp(a, b, k); gradeSet(over || g.map((v, i) => m(v, w[i]))) }
/** Рывком: выбрали в меню или в фоторежиме. */
export function setHour(h, rain) { day.h = (h + 24) % 24; day.rain = rain ? 1 : 0; day.part = partOf(day.h); setTime(day.h, day.rain); tint(photo.on && photo.look); day.acc = 0 }
export function dayTick(dt, wet) {
  const run = day.flow && !photo.on && !fly.on; if (run) day.h = (day.h + dt * RATE * (light.night > .95 ? 2 : 1)) % 24; const to = wet ? 1 : 0, r0 = day.rain; day.rain += clamp(to - day.rain, -dt / 6, dt / 6); day.acc += dt;
  if (day.acc > (r0 !== day.rain ? .12 : .5) && (run || r0 !== day.rain)) { day.acc = 0; setTime(day.h, day.rain, true); tint(); const p = partOf(day.h); if (p !== day.part) { day.part = p; day.onpart(p) } }
  stepClouds(renderer, photo.on ? 0 : dt, camera.position.x, camera.position.z); if (!photo.on) stepShadowHeight(Q.mobile ? 1.5 : 2)
}

// ---------- чёткость подстраивается в обе стороны
const g = { fa: 16, n: 0, ok: 0, wait: 0, back: 20, from: 0, fa0: 0, hold: 0, low: false }; let raws = [];
/** q.pr: чёткость сейчас, q.max: сколько просили; set: применить чёткость; tier: включить или снять лёгкий режим толпы, травы и камня. */
export function govern(raw, q, set, tier) {
  const t = performance.now() / 1000; if (raw > 250) return; g.fa = g.fa * .97 + Math.min(raw, 200) * .03; if (++g.n % 60) return; if (g.hold > t) return;
  const cap = Math.min(q.max, devicePixelRatio, Q.mobile ? Q.cap || 1.25 : 9), min = Math.min(cap, .7), to = v => { q.pr = v; set(); const l = v < Math.min(1.1, cap * .85); if (l !== g.low) { g.low = l; tier(l) } g.fa = Math.min(g.fa, 21); g.n = 0 };
  if (g.from) { // помогло ли прошлое снижение? Если нет, дело не в чёткости, и портить её незачем
    const f = g.from; g.from = 0; if (g.fa > g.fa0 * .96 && g.fa > 24) { if (++g.ok < -1) return; g.miss = (g.miss || 0) + 1; if (g.miss > 1) { g.miss = 0; to(Math.min(cap, f + .4)); g.hold = t + 90; return } } else g.miss = 0 }
  if (g.fa > 25 && q.pr > min) { const p = q.pr; g.fa0 = g.fa; to(Math.max(min, p - (g.fa > 40 ? .3 : .15))); g.from = p; g.ok = 0; if (g.up && t - g.up < 25) g.back = Math.min(240, g.back * 2); return }
  if (g.fa < 18.5 && q.pr < cap - .02) { if (++g.ok >= g.back / 1.5) { g.ok = 0; g.up = t; to(Math.min(cap, q.pr + .1)) } } else g.ok = 0
}
export const calm = () => { g.fa = 17; g.n = 0; g.from = 0; g.ok = 0; g.hold = performance.now() / 1000 + 3 };
let ct = 0; export const meter = { on: !!prefs.fps };
export function count(raw) {
  if (!meter.on) return; raws.push(raw); ct += raw; if (ct < 500) return; ct = 0; if (raws.length > 400) raws = raws.slice(-400); const n = Math.min(raws.length, 180), L = raws.slice(-n), avg = L.reduce((a, b) => a + b, 0) / n, bad = [...L].sort((a, b) => b - a)[Math.floor(n * .01)], c = renderer.domElement;
  $('fps').textContent = `${Math.round(1000 / avg)} кадр/с, рывок ${Math.round(bad)} мс`; $('fpr').textContent = `${c.width}×${c.height}, ${((post.info?.[1] || 0) / 1e6).toFixed(1)} млн`
}
export function setMeter(v) { meter.on = v; raws = []; $('fpb').hidden = !v; save({ fps: v }) }

// ---------- плавная смена места
let ft = 0;
/** Темнеет, переносит, светлеет. */
export function hop(f, then) { const e = $('fade'); if (still || photo.on) { f(); then?.(); return } clearTimeout(ft); e.classList.add('on'); ft = setTimeout(() => { f(); requestAnimationFrame(() => requestAnimationFrame(() => { e.classList.remove('on'); then?.() })) }, 260) }

// ---------- пролёт
export const fly = { on: false, orbit: false, t: 0, T: 6.5 }; const A = new THREE.Vector3(), o = { a: 0, x: 0, z: 0 };
const ease = x => x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2, soft = x => x * x * (3 - 2 * x);
/** Выше всех крыш вокруг точки. */
const roof = (x, z) => { const C = D.city, H = D.height; let m = gy(x, z); for (let j = -3; j < 4; j++) for (let i = -3; i < 4; i++) { const X = Math.floor(x + i * 5 - C.x0), Z = Math.floor(z + j * 5 - C.z0); if (X >= 0 && Z >= 0 && X < C.w && Z < C.h) m = Math.max(m, D.base1[Z * C.w + X] + H[Z * C.w + X]) } return m };
/** Откуда смотреть на место: сторона, где камеру и вид меньше заслоняют высокие дома. */
function vista(x, z, y, R, yaw) {
  let best = 1e9, a0 = 0, h0 = 0; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; let top = 0, cost = .6 * (1 - Math.cos(a - yaw - 2.5)); for (let k = -3; k < 4; k++) { const b = a + k * .13, s = Math.sin(b), c = Math.cos(b); top = Math.max(top, roof(x + s * R, z + c * R) - y); for (let r = 40; r < R + 40; r += 14) cost += Math.max(0, roof(x + s * r, z + c * r) - y - 12 - r * .4) * .05 } cost += Math.max(0, top - 50) * .1; if (cost < best) { best = cost; a0 = a; h0 = Math.max(78, top + 22) } } o.a0 = a0; o.h = h0
}
/** Пока человек на первом экране, камера медленно качается по дуге над выбранным местом. */
export function orbit(me, dt, far) {
  fly.orbit = true; o.a += dt; const R = 150, y = me.y; if (far) { camera.position.set(me.x, y + 1.7, me.z); camera.rotation.set(-.04 + .015 * Math.sin(o.a * .13), me.yaw + .22 * Math.sin(o.a * .09), 0); return }
  if (o.a0 === undefined || Math.hypot(o.x - me.x, o.z - me.z) > 1) { o.a = 0; o.x = me.x; o.z = me.z; vista(me.x, me.z, y, R, me.yaw) } const a = o.a0 + .36 * Math.sin(o.a * .11 - .9);
  camera.position.set(me.x + Math.sin(a) * R, y + o.h, me.z + Math.cos(a) * R); camera.lookAt(me.x, y + 6, me.z); o.p = camera.position.clone(); o.q = camera.quaternion.clone()
}
export function takeoff(me, cover, done) { fly.orbit = false; if (still || !o.p) { done(); return } fly.on = true; fly.t = 0; fly.T = prefs.flown ? 4.5 : 6.5; fly.cover = cover; fly.done = done; save({ flown: 1 }); document.body.classList.add('fly') }
export function land() { if (!fly.on) return; fly.on = false; o.p = null; document.body.classList.remove('fly'); $('fade').classList.remove('on'); fly.done?.() }
const E = new THREE.Euler(0, 0, 0, 'YXZ'), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
/** Спуск: сначала камера подходит к месту сверху, потом опускается на улицу и поднимает взгляд. */
export function flyStep(dt, me) {
  if (!fly.on) return; fly.t += Math.min(dt, .04) / fly.T; const t = Math.min(1, fly.t), h = ease(Math.min(1, t / .72)), v = ease(clamp((t - .12) / .88, 0, 1)), y = me.y + me.eye; A.set(lerp(o.p.x, me.x, h), 0, lerp(o.p.z, me.z, h)); const safe = h < .97 ? roof(A.x, A.z) + 5 : -1e9; A.y = lerp(o.p.y, y, v); if (A.y < safe && !fly.cover) A.y = lerp(safe, A.y, soft(clamp((h - .9) / .07, 0, 1)));
  camera.position.copy(A); const down = -1.05 * Math.sin(Math.PI * clamp((t - .2) / .75, 0, 1)) ** 1.5; q1.setFromEuler(E.set(clamp(me.pitch + down, -1.35, 1.3), me.yaw, 0)); q2.copy(o.q).slerp(q1, soft(clamp(t / .62, 0, 1))); camera.quaternion.copy(q2);
  if (fly.cover) { const top = roof(me.x, me.z) + 9; if (A.y < top || t > .8) { fly.cover = false; $('fade').classList.add('on'); fly.end = performance.now() + 270 } } if (fly.end) { if (performance.now() > fly.end) { fly.end = 0; land(); post.reset() } else { camera.position.y = Math.max(A.y, roof(me.x, me.z) + 7) } return } if (t >= 1) land()
}

// ---------- фоторежим
const LOOKS = [['Обычный', null], ['Тёплый', [[1, .97, .92], [1.07, 1, .86], 1.12, .14]], ['Плёнка', [[.90, 1.0, 1.05], [1.06, 1.0, .88], .88, .28]], ['Чёрно-белый', [[1, 1, 1], [1, 1, 1], 0, .30]]], SHAPE = [['Экран', 0], ['Квадрат', 1], ['Сторис', 9 / 16], ['Кино', 2.39]];
export const photo = { on: false, look: null, shape: 0, fov: 60, x: 0, z: 0, h: 1.68, blur: 0 }; let keep = null, api = null, blob = null, url = null, ht = 0;
const rect = () => { const W = innerWidth, H = innerHeight, a = photo.shape || W / H; const w = Math.min(W, H * a); return { w, h: w / a } };
function frameBox() { const r = rect(), e = $('phf'); e.style.width = r.w + 'px'; e.style.height = r.h + 'px'; e.hidden = !photo.shape }
function lens() { post.focus.set(photo.u ?? .5, photo.v ?? .5); post.lensK = photo.on ? photo.blur : null }
const lab = () => { const h = Math.floor(day.h), m = Math.floor(day.h % 1 * 60 / 5) * 5; $('pth').textContent = `${h}:${String(m).padStart(2, '0')}` };
/** a: { frame, resize, quality, drag } из main.js */
export function openPhoto(me, a) {
  if (photo.on) return; api = a; keep = { h: day.h, dof: post.dof, depth: post.depth }; Object.assign(photo, { on: true, x: 0, z: 0, h: me.eye, fov: camera.fov, blur: Q.mobile ? 0 : .25, look: null, shape: 0, u: .5, v: .5 }); post.dof = post.depth = true; document.body.classList.add('phm'); $('phu').hidden = false; $('phs').hidden = true;
  $('pzo').value = 100 - (photo.fov - 14) / .76; $('pbl').value = photo.blur * 100; $('phh').value = photo.h * 100; $('pti').value = day.h * 10; lab(); segs(); frameBox(); lens()
}
function segs() { const mk = (id, L, cur, f) => { const e = $(id); e.textContent = ''; for (const [n, v] of L) { const b = document.createElement('button'); b.textContent = n; b.className = v === cur() ? 'on' : ''; b.setAttribute('aria-pressed', v === cur()); b.onclick = () => { f(v); mk(id, L, cur, f) }; e.append(b) } }; mk('pfl', LOOKS, () => photo.look, v => { photo.look = v; tint(v) }); mk('pfs', SHAPE, () => photo.shape, v => { photo.shape = v; frameBox() }) }
export function closePhoto() { if (!photo.on) return; photo.on = false; raws = []; ct = 0; calm(); clearTimeout(ht); post.dof = keep.dof; post.depth = keep.depth; post.lensK = null; post.focus.set(.5, .47); document.body.classList.remove('phm'); $('phu').hidden = true; shut(); setHour(keep.h, day.rain); api.quality(); api.part(); post.reset() }
function shut() { $('phs').hidden = true; if (url) URL.revokeObjectURL(url); url = blob = null; $('phi').removeAttribute('src') }
/** Камера фоторежима: можно отойти на несколько шагов, присесть и поднять камеру над головой. */
export function photoCam(dt, me) { const { f, r } = axes(), s = Math.sin(me.yaw), c = Math.cos(me.yaw), v = 1.6 * Math.min(dt, .05); let x = photo.x + (-s * f + c * r) * v, z = photo.z + (-c * f - s * r) * v; const q = { x: me.x + x, z: me.z + z }; api.collide(q, .3); x = q.x - me.x; z = q.z - me.z; const d = Math.hypot(x, z), k = d > 7 ? 7 / d : 1; photo.x = x * k; photo.z = z * k; camera.position.set(me.x + photo.x, lerp(me.y, gy(me.x + photo.x, me.z + photo.z), Math.min(1, d)) + photo.h, me.z + photo.z); camera.rotation.set(me.pitch, me.yaw, 0); if (Math.abs(camera.fov - photo.fov) > .01) { camera.fov = photo.fov; camera.updateProjectionMatrix() } }
async function shoot() {
  const r = rect(), a = r.w / r.h, L = Q.mobile ? 2200 : 3200, w = Math.round(a >= 1 ? L : L * a), h = Math.round(a >= 1 ? L / a : L), f0 = camera.fov, c = renderer.domElement, max = renderer.capabilities.maxTextureSize, k = Math.min(1, max / Math.max(w, h)); $('psh').disabled = true; $('fade').classList.add('snap'); setTimeout(() => $('fade').classList.remove('snap'), 160);
  try { renderer.setPixelRatio(1); renderer.setSize(w * k, h * k, false); camera.aspect = a; camera.fov = 2 * Math.atan(Math.tan(f0 * .00872665) * r.h / innerHeight) * 57.29578; camera.updateProjectionMatrix(); post.still = true; api.shot(); const p = new Promise(q => c.toBlob(q, 'image/jpeg', .94)); blob = await p } finally { api.resize(); camera.fov = f0; camera.updateProjectionMatrix(); $('psh').disabled = false }
  if (!blob || !photo.on) return; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob); $('phi').src = url; $('phs').hidden = false; const file = new File([blob], name(), { type: 'image/jpeg' }); $('psr').hidden = !navigator.canShare?.({ files: [file] }); photo.file = file; api.sound?.()
}
const name = () => { const d = new Date, p = v => String(v).padStart(2, '0'); return `jerusalem-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.jpg` };
async function store() { const dl = await Promise.race([window.claude?.use?.('downloads').catch(() => null), new Promise(r => setTimeout(r, 400, null))]); if (dl) { try { await dl.save({ filename: photo.file.name, data: blob }); return } catch { } } const l = document.createElement('a'); l.href = url; l.download = photo.file.name; document.body.append(l); l.click(); l.remove() }
export function bindPhoto(me, look) {
  const e = $('phc'), T = new Map(); let mv = 0, pin = 0;
  e.addEventListener('pointerdown', p => { e.setPointerCapture(p.pointerId); T.set(p.pointerId, [p.clientX, p.clientY]); mv = T.size > 1 ? 99 : 0; pin = 0 });
  e.addEventListener('pointermove', p => { const q = T.get(p.pointerId); if (!q) return; const dx = p.clientX - q[0], dy = p.clientY - q[1]; q[0] = p.clientX; q[1] = p.clientY; mv += Math.abs(dx) + Math.abs(dy); if (T.size > 1) { const [a, b] = [...T.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pin) zoom(photo.fov * pin / d); pin = d; return } const k = camera.fov / innerHeight * .01745; look(-dx * k, -dy * k) });
  const up = p => { if (!T.delete(p.pointerId)) return; if (mv < 8 && p.type === 'pointerup') { photo.u = p.clientX / innerWidth; photo.v = 1 - p.clientY / innerHeight; lens(); const m = $('phm'); m.style.left = p.clientX + 'px'; m.style.top = p.clientY + 'px'; m.classList.remove('go'); void m.offsetWidth; m.classList.add('go') } pin = 0 }; e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up);
  const zoom = v => { photo.fov = clamp(v, 14, 90); $('pzo').value = 100 - (photo.fov - 14) / .76 }; e.addEventListener('wheel', w => { w.preventDefault(); zoom(photo.fov * Math.exp(clamp(w.deltaY, -120, 120) * .0012)) }, { passive: false });
  $('pzo').oninput = v => photo.fov = 14 + (100 - v.target.value) * .76; $('pbl').oninput = v => { photo.blur = v.target.value / 100; lens() }; $('phh').oninput = v => photo.h = v.target.value / 100; $('pti').oninput = v => { day.h = Math.min(23.99, v.target.value / 10); lab(); if (ht) return; ht = setTimeout(() => { ht = 0; if (!photo.on) return; setHour(day.h, day.rain); api.part() }, 120) };
  $('psh').onclick = shoot; $('pcl').onclick = () => api.close(); $('psa').onclick = store; $('psr').onclick = () => navigator.share({ files: [photo.file] }).catch(() => { }); $('pmo').onclick = shut; addEventListener('resize', () => photo.on && frameBox())
}
export const photoKey = k => { if (k === 'Escape') { if (!$('phs').hidden) shut(); else api.close(); return } if (k === 'Enter' || k === 'Space') { if ($('phs').hidden) shoot() } };
