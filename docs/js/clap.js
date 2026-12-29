// Аплодисменты: мелодия кончается, музыканты кланяются, слушатели по-настоящему хлопают под записанные хлопки, прохожие останавливаются.
import { D } from './core.js';
import { TRACKS } from './music.js';
import { railDist } from './ways.js';
/** Пауза между мелодиями и длина записанных хлопков в конце каждой из них (build/v17/music/tunes.py, clap). */
export const GAP = 7, APP = 4.6;
/** Что играет группа по расписанию: мелодия, секунда, длина. */
export function sched(b, now = performance.now() / 1000) { const L = b.tr.map(k => TRACKS[k].s + GAP), S = L.reduce((a, v) => a + v, 0); let t = (now + b.x * -.13) % S; if (t < 0) t += S; for (let i = 0; i < L.length; i++) { if (t < L[i]) return [b.tr[i], t, L[i] - GAP]; t -= L[i] } return [b.tr[0], 0, L[0] - GAP] }
const hash = (a, k) => { const v = Math.sin(a.t * 127.1 + a.sc * 311.7 + k * 74.7) * 43758.5; return v - Math.floor(v) }, ease = x => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x) };
let C = null;
/** Раз в кадр: где каждая группа в своей мелодии. b.u: секунды от первого хлопка (до него меньше нуля). */
export function beginClap(clips) { C = clips; for (const b of D.bands || []) if (b.px !== undefined) { const q = b.test || sched(b); let t = q[1]; const h = b.on?.time?.(); if (h !== undefined && Math.abs(h - t) < 1) t = h; b.s = t; b.u = t - (q[2] - APP) } }
// ---------- слушатель: у каждого свой темп, начало и конец, те же пределы, что у записанных хлопков
const BL = .3, UP = .55, DN = .6;
const own = a => a.cp ||= { k: hash(a, 1) < .62 ? 'clap' : 'clap2', s: hash(a, 2) * .35, p: .19 + hash(a, 3) * .08, e: 2.5 + hash(a, 4) * 1.8 };
const X = { a: 0, b: 0, k: 0 }, span = (o, n, x) => { const f = Math.max(0, Math.min(n - 1, x * (n - 1))), i = Math.min(n - 2, Math.floor(f)); X.a = o + i; X.b = o + i + 1; X.k = f - i; return X };
/** Кадры хлопающего в момент u или null, если он не хлопает. from: кадр (общий счёт), из которого человек поднимает руки и куда возвращается. */
export function clapping(a, u, from) {
  const q = own(a), c = C[q.k], up = C[q.k + 'up'], n = Math.ceil((q.e - q.s) / q.p), e = q.s + n * q.p; if (u < q.s - UP - BL || u > e + DN + BL) return null;
  if (u < q.s - UP) { X.a = from; X.b = up.o; X.k = ease((u - q.s + UP + BL) / BL); return X } if (u < q.s) return span(up.o, up.n, (u - q.s + UP) / UP);
  if (u < e) { const f = ((5 / 8 + (u - q.s) / q.p) / 4 % 1) * c.n, i = Math.floor(f); X.a = c.o + i % c.n; X.b = c.o + (i + 1) % c.n; X.k = f - i; return X }
  if (u < e + DN) return span(up.o, up.n, 1 - ease((u - e) / DN)); X.a = up.o; X.b = from; X.k = ease((u - e - DN) / BL); return X
}
const cur = (clip, ph) => { const c = C[clip]; return c.o + Math.floor((ph - Math.floor(ph)) * c.n) % c.n };
/** Неподвижный слушатель (a.fan): снимающие на телефон продолжают снимать, остальные хлопают. */
export const fan = (a, ph) => { const u = a.fan.u; return u > -1.2 && u < 6 && /^(idle|talk)$/.test(a.clip) ? clapping(a, u, cur(a.clip, ph)) : null };
// ---------- музыкант: доигрывает, замирает, кланяется под хлопки и ждёт следующей мелодии
const M = { a: 0, b: 0, k: 0, c: '' };
export function performer(a) {
  const b = a.band, c = C[a.ins], B = C[a.ins + '_b'], u = b.u; M.c = a.ins; if (u < -1.6 || !B) { const f = (b.s / c.d * (a.v || 1) % 1) * c.n, i = Math.floor(f); M.a = c.o + i; M.b = c.o + (i + 1) % c.n; M.k = f - i; return M }
  if (u < -1.1) { const f = ((b.s - u - 1.6) / c.d * (a.v || 1) % 1) * c.n; M.a = c.o + Math.round(f) % c.n; M.b = c.o; M.k = ease((u + 1.6) / .5); return M }
  const w = u - .15 - hash(a, 5) * .35, bow = ease(w / .85) * (1 - ease((w - 1.35) / 1)), br = .05 * (.5 - .5 * Math.cos((u + 1.1) * 1.5)) * ease((APP + GAP - u) * 1.5), x = Math.min(1, bow + br * (1 - bow)), f = x * (B.n - 1), i = Math.min(B.n - 2, Math.floor(f)); M.c = a.ins + '_b'; M.a = B.o + i; M.b = B.o + i + 1; M.k = f - i; return M
}
// ---------- хоровод: пляшет под музыку, после неё останавливается лицом к кругу и хлопает
export function dancer(a, t, spin) {
  const b = a.fan, u = b.u; if (b.rt !== t) { const dt = b.rt === undefined ? 0 : Math.min(.1, Math.max(0, t - b.rt)); b.rt = t; b.sp = (b.sp ?? t) + dt * (1 - ease((u + 1.9) / .8)) * ease(b.s / .8) } spin(a, b.sp); a.h -= .5 * ease((u + 1.9) / .9);
  const c = C.dance, ph = cur('dance', b.sp / c.d * (a.v || 1) + a.ph), idle = cur('idle', t / C.idle.d + a.t); if (u < -1.5) { const k = ease(b.s / .5); if (k >= 1) return null; X.a = idle; X.b = ph; X.k = k; return X }
  if (u < -1.0) { X.a = ph; X.b = idle; X.k = ease((u + 1.5) / .5); return X } const r = clapping(a, u, idle); if (r) return r; X.a = X.b = idle; X.k = 0; return X
}
// ---------- прохожий: часть идущих мимо останавливается, поворачивается к музыкантам и хлопает вместе со всеми
export function stopBy(a) {
  if (a.m || a.h === null) return null; let b = a.ap; if (!b) { if (hash(a, 6) > .6 || a.e[2] === 'steps') return null; for (const q of D.bands || []) if (q.u > -1.3 && q.u < -.9) { const x = a.x - q.px, z = a.z - q.pz, d = Math.hypot(x, z), f = x * Math.sin(q.h) + z * Math.cos(q.h); if (d < 9 && f > 1.6 && railDist(a.x, a.z) > 3) { b = a.ap = q; a.apf = -1; a.apu = q.u; break } } if (!b) return null }
  if (b.u > own(a).e + 1.6 || b.u < -1.4) { a.ap = null; return null } return b
}
