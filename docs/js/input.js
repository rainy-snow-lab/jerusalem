// Управление: клавиши, мышь и два пальца сводятся к одному: куда идти, бежать ли и на сколько повернуть голову.
import { clamp } from './core.js';
export const keys = {}, joy = { x: 0, y: 0, run: false };
/** sens: чувствительность обзора; free: мышь захватить нельзя, смотрим с зажатой кнопкой; looked: сколько уже осмотрелись, для подсказок. */
export const inp = { sens: 1, free: false, looked: 0, locked: false };
const R = 52, DEAD = .12; let lx = 0, ly = 0, tv = 0, knob = () => { };
const on = (...c) => c.some(k => keys[k]) ? 1 : 0;
export const axes = () => { const f = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown') - joy.y, r = on('KeyD') - on('KeyA') + joy.x; return { f, r, run: !!on('ShiftLeft', 'ShiftRight') || joy.run } };
/** Поворот за кадр. Палец сглаживается, чтобы картинка не дрожала; мышь идёт без задержки. */
export function turnStep(dt, look) {
  tv += ((on('ArrowRight') - on('ArrowLeft')) * 1.9 - tv) * (1 - Math.exp(-dt * 12)); if (Math.abs(tv) > .01) look(tv * dt, 0);
  if (Math.abs(lx) + Math.abs(ly) > 1e-4) { const k = 1 - Math.exp(-dt / .028), x = lx * k, y = ly * k; lx -= x; ly -= y; look(x, y) }
}
export function stop() { for (const k in keys) keys[k] = 0; joy.x = joy.y = lx = ly = 0; joy.run = false; T.clear(); knob() }
const T = new Map();
export function bindTouch(c, jb, kn, ok) {
  knob = () => { jb.classList.remove('on', 'run'); jb.style.left = jb.style.top = jb.style.bottom = ''; kn.style.transform = '' };
  const put = q => { jb.style.left = q.x - 60 + 'px'; jb.style.top = q.y - 60 + 'px'; jb.style.bottom = 'auto' };
  c.addEventListener('touchstart', e => {
    e.preventDefault(); if (!ok()) return; document.body.classList.add('touch');
    for (const t of e.changedTouches) {
      const L = t.clientX < innerWidth * .46 && ![...T.values()].some(q => q.L), q = { L, x: t.clientX, y: t.clientY }; T.set(t.identifier, q);
      if (L) { put(q); jb.classList.add('on') }
    }
  }, { passive: false });
  c.addEventListener('touchmove', e => {
    e.preventDefault(); for (const t of e.changedTouches) {
      const q = T.get(t.identifier); if (!q) continue; let dx = t.clientX - q.x, dy = t.clientY - q.y;
      if (!q.L) { const g = inp.sens * .0056 * clamp(390 / Math.min(innerWidth, innerHeight), .7, 1.15) * (1 + Math.min(.7, Math.hypot(dx, dy) / 45)); lx += dx * g; ly += dy * g * .8; inp.looked += Math.abs(dx) + Math.abs(dy); q.x = t.clientX; q.y = t.clientY; continue }
      let d = Math.hypot(dx, dy); joy.run = d > R * (joy.run ? 1.15 : 1.4); jb.classList.toggle('run', joy.run);
      if (d > R * 1.55) { const k = 1 - R * 1.55 / d; q.x += dx * k; q.y += dy * k; dx -= dx * k; dy -= dy * k; d = R * 1.55; put(q) } // кольцо едет за пальцем, и повернуть назад можно сразу
      const m = clamp((d / R - DEAD) / (1 - DEAD), 0, 1) ** 1.35, v = d > .01 ? 1 / d : 0; joy.x = dx * v * m; joy.y = dy * v * m; const s = Math.min(d, R * 1.4) * v; kn.style.transform = `translate(${dx * s}px,${dy * s}px)`
    }
  }, { passive: false });
  const end = e => { for (const t of e.changedTouches) { if (T.get(t.identifier)?.L) { joy.x = joy.y = 0; joy.run = false; knob() } T.delete(t.identifier) } }; c.addEventListener('touchend', end); c.addEventListener('touchcancel', end)
}
let own = false, had = false;
export const unlock = () => { if (document.pointerLockElement) { own = true; document.exitPointerLock() } };
export function lock(c) { if (document.body.classList.contains('touch')) return; const act = navigator.userActivation?.isActive !== false, no = () => { if (!had && act) inp.free = true }; try { if (!c.requestPointerLock) return no(); c.requestPointerLock()?.catch?.(no) } catch { no() } }
/** left вызывается, когда человек сам отпустил мышь клавишей Esc. */
export function bindMouse(c, look, ok, left) {
  let dr = null; const turn = (x, y) => { inp.looked += Math.abs(x) + Math.abs(y); look(x * .0021 * inp.sens, y * .0021 * inp.sens) };
  c.addEventListener('mousedown', e => { if (!ok()) return; if (!document.pointerLockElement) lock(c); dr = [e.clientX, e.clientY] }); addEventListener('mouseup', () => dr = null);
  addEventListener('mousemove', e => { if (!ok()) return; if (document.pointerLockElement === c) turn(clamp(e.movementX, -160, 160), clamp(e.movementY, -160, 160)); else if (dr) { turn((e.clientX - dr[0]) * -1.6, (e.clientY - dr[1]) * -1.6); dr = [e.clientX, e.clientY] } });
    document.addEventListener('pointerlockchange', () => { inp.locked = document.pointerLockElement === c; if (inp.locked && document.body.classList.contains('phm')) return unlock(); if (inp.locked) { had = true; inp.free = false; own = false; return } dr = null; const me = own; own = false; if (!me) left() })
}
// ---------- то, что помнит браузер между прогулками
export const prefs = (() => { try { return JSON.parse(localStorage.getItem('jer-set')) || {} } catch { return {} } })();
export const save = o => { Object.assign(prefs, o); try { localStorage.setItem('jer-set', JSON.stringify(prefs)) } catch { } };
