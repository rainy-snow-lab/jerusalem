// Звук: записи с открытыми лицензиями (snd/), расставленные в пространстве, с эхом улиц и приглушением за домами. Пока записи грузятся или если их нет, шаги и ветер синтезируются.
import { D, Q, camera, clamp } from './core.js';
import { moving } from './traffic.js';
import { trams, doorSpot } from './tram.js';
import { BANDS } from './music.js';
import { sched } from './clap.js';
import { SH } from './shabbat.js';
let A = null, master, world, wet, alley, hall, inside, wind, muted = false; const B = {}, bed = {}, live = new Map();
const noise = (s, k) => { const b = A.createBuffer(1, A.sampleRate * s, A.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; l = k ? (l + .02 * w) / 1.02 : w; d[i] = k ? l * 3.5 : w } return b };
const G = v => { const g = A.createGain(); g.gain.value = v; return g }, to = (p, v, t = .3) => p.setTargetAtTime(v, A.currentTime, t);
/** Импульсный отклик: ранние отражения от стен и затухающий хвост. */
function ir(len, dec, refl, lp) { const n = A.sampleRate * len | 0, b = A.createBuffer(2, n, A.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const t = i / A.sampleRate; l += ((Math.random() * 2 - 1) - l) * (lp * Math.exp(-t * 1.6) + .04); d[i] = l * Math.exp(-t * dec) * Math.min(1, t * 60) } for (const [t, g] of refl) { const i = (t * (1 + c * .13)) * A.sampleRate | 0; for (let k = 0; k < 40; k++) d[i + k] += g * (Math.random() * 2 - 1) * (1 - k / 40) } } return b }
export function startAudio() {
  if (A) { A.resume(); return } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; A = new C(); master = G(muted ? 0 : 1.5); const cp = A.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 4; cp.release.value = .3; master.connect(cp).connect(A.destination);
  world = G(1); inside = A.createBiquadFilter(); inside.type = 'lowpass'; inside.frequency.value = 18000; inside.connect(master); world.connect(master); wet = G(1); alley = G(0); hall = G(0); const c1 = A.createConvolver(), c2 = A.createConvolver(); c1.buffer = ir(.9, 6.5, [[.011, .5], [.019, .4], [.031, .3], [.052, .2]], .55); c2.buffer = ir(2.2, 2.5, [[.014, .4], [.027, .35], [.043, .3], [.071, .22]], .4); wet.connect(alley).connect(c1).connect(master); wet.connect(hall).connect(c2).connect(master);
  const w = A.createBufferSource(); w.buffer = noise(4, 1); w.loop = true; const wf = A.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 420; wind = G(.03); w.connect(wf).connect(wind).connect(inside); w.start(); B.wh = noise(2, 0); load();
  document.addEventListener('visibilitychange', () => document.hidden ? A.suspend() : A.resume())
}
async function load() {
  try { const j = await (await fetch('snd/s.b64.json')).json(); await Promise.all(Object.entries(j).map(async ([k, v]) => { const s = atob(v.d), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); const b = await A.decodeAudioData(u.buffer); b.l = v.l; B[k] = b })) } catch (e) { console.warn('звук', e); return }
  cutSteps();
  for (const k of ['market', 'crowd', 'street', 'birds', 'night', 'rain']) { const g = bed[k] = G(0); g.connect(inside); for (const p of [-1, 1]) { const s = src(k), n = A.createStereoPanner(); n.pan.value = p * .75; s.connect(n).connect(g); s.start(0, B[k].l[0] + (p > 0 ? (B[k].l[1] - B[k].l[0]) * .47 : 0)) } }
  for (const k of ['trin', 'tridle']) if (B[k]) { const g = bed[k] = G(0), s = bed[k + 's'] = src(k); g.connect(master); s.connect(g); s.start(0, B[k].l[0]) }
  B.ok = true
}
const src = k => { const s = A.createBufferSource(), b = B[k]; s.buffer = b; if (b.l) { s.loop = true; s.loopStart = b.l[0]; s.loopEnd = b.l[1] } return s };
/** Доля домов между слушателем и источником: чем их больше, тем глуше звук. */
const solid = (x, z) => { const i = Math.floor(x - D.city.x0), j = Math.floor(z - D.city.z0); return i >= 0 && j >= 0 && i < D.city.w && j < D.city.h && D.height[j * D.city.w + i] > 2.6 };
function occ(x, z) { const p = camera.position, d = Math.hypot(x - p.x, z - p.z), n = Math.min(26, Math.ceil(d / 2.5)); let h = 0; for (let i = 1; i < n; i++) if (solid(p.x + (x - p.x) * i / n, p.z + (z - p.z) * i / n)) h++; return Math.min(1, h * 2.5 / 14) }
/** Источник в точке мира. ref — расстояние, на котором звук звучит в полную силу. */
function emit(k, x, y, z, v, ref = 5, o = {}) {
  if (!B.ok || !B[k]) return null; const s = src(k), g = G(o.loop ? 0 : v), f = A.createBiquadFilter(), p = A.createPanner(), q = occ(x, z); f.type = 'lowpass'; f.frequency.value = 17000 * (1 - q) ** 2 + 700; p.panningModel = Q.mobile ? 'equalpower' : 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = o.roll || 1.15; place(p, x, y, z); s.playbackRate.value = o.rate || 1; const sd = G(o.send ?? .5); s.connect(g).connect(f).connect(p).connect(world); p.connect(sd).connect(wet); const e = { s, g, f, p, v, set(x, y, z, v, r) { place(p, x, y, z, .06); to(g.gain, v * (1 - .55 * e.q), .12); if (r) to(s.playbackRate, r, .15) }, q, look(x, z) { e.q = occ(x, z); to(f.frequency, 17000 * (1 - e.q) ** 2 + 700, .2) }, stop() { to(g.gain, 0, .15); s.stop(A.currentTime + .9) } };
  if (!o.loop) g.gain.value = v * (1 - .5 * q); s.onended = () => { p.disconnect(); sd.disconnect() }; o.at !== undefined ? s.start(0, o.at) : o.loop ? s.start(0, B[k].l[0] + Math.random() * 2) : s.start(A.currentTime + (o.delay || 0)); return e
}
const place = (p, x, y, z, t) => { if (p.positionX) { if (t) { to(p.positionX, x, t); to(p.positionY, y, t); to(p.positionZ, z, t) } else { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z } } else p.setPosition(x, y, z) };
function listen() { const l = A.listener, c = camera.position, e = camera.matrixWorld.elements; if (l.positionX) { to(l.positionX, c.x, .05); to(l.positionY, c.y, .05); to(l.positionZ, c.z, .05); to(l.forwardX, -e[8], .05); to(l.forwardY, -e[9], .05); to(l.forwardZ, -e[10], .05); to(l.upX, e[4], .05); to(l.upY, e[5], .05); to(l.upZ, e[6], .05) } else { l.setPosition(c.x, c.y, c.z); l.setOrientation(-e[8], -e[9], -e[10], e[4], e[5], e[6]) } }
let purr = null; const T = { bell: 9, horn: 22, meow: 12, coo: 5, sing: 7, bike: 30, thunder: 7, oc: 0 }, rnd = (a, b) => a + Math.random() * (b - a);
const BELLS = [[187, 22, -176, 'bells'], [-120, 40, 1010, 'carillon'], [-1010, 45, -120, 'carillon'], [330, 25, -60, 'bells']];
/** Раз в несколько кадров. s: crowd, sky (0..1), night, rain, covered, market, flocks, thunder(cb). */
export function tick(dt, me, s) {
  if (!A || A.state !== 'running') return; listen(); const c = camera.position, near = (x, z) => Math.hypot(x - c.x, z - c.z), ride = !!me.ride, open = s.covered ? 0 : s.sky, ins = ride ? .45 : 1;
  to(inside.frequency, ride ? 900 : s.covered ? 5200 : 18000, .5); to(alley.gain, s.covered ? .12 : clamp(.95 - s.sky, 0, .8) * .55, .6); to(hall.gain, s.covered ? .5 : 0, .6); to(wind.gain, (.012 + .05 * open * open) * (s.night ? .8 : 1) + (s.rain ? .02 : 0), 1); if (!B.ok) return;
  const day = s.night ? .4 : 1, quiet = s.rain ? .55 : 1; let road = 0; for (const m of moving) if (m.on) { const d = near(m.x, m.z); road += Math.max(0, 1 - d / 170) * .09 }
  const mkv = s.sh && s.market > s.souk ? 0 : s.market * (s.souk > .08 && !s.night ? .3 : 1); to(bed.market.gain, mkv * .5 * day * quiet * ins, .9); to(bed.crowd.gain, Math.min(.42, .03 + s.crowd * .014) * (1 - .5 * mkv) * (s.bars ? 1.1 : day) * quiet * ins, .9); to(bed.street.gain, Math.min(.5, road) * ins * (s.covered ? .3 : 1), 1.1); to(bed.birds.gain, s.night || s.rain ? 0 : open * .26 * ins, 1.2); to(bed.night.gain, s.night && !s.rain ? .02 + open * .13 : 0, 1.2); to(bed.rain.gain, s.rain ? (s.covered ? .14 : .5) : 0, .8);
  { const r = me.ride, v = r ? r.v / 8.3 : 0; if (bed.trin) { to(bed.trin.gain, r ? .85 * Math.pow(v, .8) : 0, r ? .35 : .2); to(bed.trins.playbackRate, .84 + .20 * v, .4); to(bed.tridle.gain, r ? .55 - .3 * v : 0, .4) } to(world.gain, r ? .62 : 1, .5) }
  bands(c);
  // движущийся транспорт
  const want = new Map(); for (const m of moving) if (m.on) { const d = near(m.x, m.z); if (d < 75) want.set(m, d) } const top = [...want].sort((a, b) => a[1] - b[1]).slice(0, Q.mobile ? 4 : 7).map(e => e[0]); for (const t of trams) if (near(t.fx, t.fz) < 130 || near(t.cx, t.cz) < 130) top.push(t);
  for (const [m, l] of live) if (!top.includes(m)) { l.e?.stop(); l.q?.stop(); l.h?.stop(); live.delete(m) } T.oc -= dt; const oc = T.oc < 0; if (oc) T.oc = .35;
  for (const m of top) { let l = live.get(m); if (trams.includes(m)) { // трамвай: ближайший к слушателю вагон
      let bx = m.fx, bz = m.fz, by = m.fy + 1, bd = 1e9; for (const g of m.mod) { const d = near(g.position.x, g.position.z); if (d < bd) { bd = d; bx = g.position.x; bz = g.position.z; by = g.position.y + .6 } } if (!l) { const e = emit('tram', bx, by, bz, 0, 7, { loop: 1 }), q = emit('squeal', bx, by, bz, 0, 6, { loop: 1 }), h = emit('tridle', bx, by, bz, 0, 3.5, { loop: 1 }); if (!e) break; live.set(m, l = { e, q, h, go: m.v > .3 }) }
      const v = m.v / 8.3, at = m === me.ride; l.e.set(bx, by, bz, at ? .10 * v : v < .02 ? 0 : .05 + 1.0 * Math.pow(v, 1.15), .80 + .24 * v); l.h?.set(bx, by + 2, bz, at ? 0 : .30, 1); l.q.set(bx, by, bz, m.br && v > .08 && v < .55 ? .10 * (at ? .4 : 1) : 0, .95); if (oc) { l.e.look(bx, bz); l.q.look(bx, bz); l.h?.look(bx, bz) }
      const go = m.v > .25; if (go && !l.go && m.wait <= 0) at ? emit('trgi', bx, by, bz, .9, 6) : emit('trgo', bx, by, bz, .8, 7); l.go = go
    } else { const k = m.k.startsWith('bus') ? 'bus' : m.k === 'vespa' ? 'moped' : 'car', v = m.v / 8; if (!l) { const e = emit(k, m.x, c.y - .8, m.z, 0, k === 'bus' ? 6 : 4, { loop: 1 }); if (!e) break; live.set(m, l = { e, w: false }) } l.e.set(m.x, c.y - .8, m.z, k === 'bus' ? .35 + .45 * v : k === 'moped' ? .3 + .3 * v : .08 + .62 * v, k === 'car' ? .8 + .3 * v : .82 + .38 * v); if (oc) l.e.look(m.x, m.z); const w = m.v < .3; if (w && !l.w && k === 'bus') emit('hiss', m.x, c.y - .5, m.z, .3, 5); l.w = w } }
  // случайные звуки города
  const go = (k, a, b) => { T[k] -= dt; if (T[k] < 0) { T[k] = rnd(a, b); return true } return false }; s.ride = ride; voices(dt, c, s, near, go);
  if (go('bell', 55, 120) && !s.night) { const l = BELLS.map(b => [near(b[0], b[2]), b]).sort((a, b) => a[0] - b[0]), b = l[Math.random() < .7 ? 0 : 1][1]; emit(b[3], b[0], b[1] + c.y, b[2], .9, 45, { send: .9, roll: 1 }) }
  if (!s.sh && go('horn', 24, 70)) { const m = moving.filter(m => m.on && near(m.x, m.z) < 160).sort(() => Math.random() - .5)[0]; if (m && !s.night) emit('horn', m.x, c.y, m.z, .5, 7, { rate: rnd(.88, 1.1) }) }
  if (go('meow', 9, 26)) { const q = D.cats?.filter(q => near(q.x, q.z) < 16)[0]; if (q) meow(q) } if (go('coo', 6, 14) && !s.rain && !s.night) { const f = s.flocks?.find(f => f.up <= 0 && near(f.x, f.z) < 38); if (f) emit('coo', f.x + rnd(-2, 2), c.y - 1.2, f.z + rnd(-2, 2), .5, 4) }
  if (go('sing', 9, 24) && open > .45 && !s.night && !s.rain) { const a = rnd(0, 6.28), d = rnd(9, 24); emit('sing', c.x + Math.cos(a) * d, c.y + 6, c.z + Math.sin(a) * d, .4, 7, { rate: rnd(.94, 1.08) }) }
  if (go('bike', 28, 70) && s.crowd > 3 && !s.night && !ride) { const a = rnd(0, 6.28); emit('bike', c.x + Math.cos(a) * 12, c.y - .6, c.z + Math.sin(a) * 12, .35, 4) }
  if (s.rain && go('thunder', 16, 42)) { const d = rnd(.5, 3), a = rnd(0, 6.28); s.thunder?.(d); emit(d < 1.3 ? 'thunder1' : 'thunder2', c.x + Math.cos(a) * 60, c.y + 50, c.z + Math.sin(a) * 60, d < 1.3 ? 1 : .8, 60, { delay: d, send: .8 }) }
  const cat = D.cats?.find(q => near(q.x, q.z) < 2.6); if (purr && purr.q0 !== cat) { purr.stop(); purr = null } if (cat && !purr) { purr = emit('purr', cat.x, c.y - 1.4, cat.z, 0, 1, { loop: 1 }); if (purr) { purr.q0 = cat; purr.set(cat.x, c.y - 1.4, cat.z, .5) } }
}
// ---------- голоса города: муэдзины с нескольких минаретов, сирена перед шаббатом, шофар и гул молитвы у Стены, базар, крики зазывал. Файлы v_*.b64.json берутся, только когда человек рядом
const pend = {}, bytes = d => { const s = atob(d), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer };
const VA = 'shofar1 shofar2 shofar3 cry1 cry2 swift1 swift2 shutter dice kids'.split(' ');
/** Загружает голос; готов ли он уже. Короткие лежат одним файлом v_a. */
function need(k) { if (B[k]) return true; const f = VA.includes(k) ? 'a' : k; if (!pend[f]) pend[f] = (async () => { try { const j = await (await fetch(`snd/v_${f}.b64.json`)).json(), C = Q.mobile ? new OfflineAudioContext(1, 1, 32000) : A; await Promise.all(Object.entries(f === 'a' ? j : { [k]: j }).map(async ([n, v]) => { const b = await C.decodeAudioData(bytes(v.d)); b.l = v.l; B[n] = b })) } catch (e) { console.warn('голоса', e) } finally { setTimeout(() => { delete pend[f] }, B[k] ? 0 : 60000) } })(); return false }
const loops = {}; /** Постоянный голос в одном месте: звучит, пока on. */
function spot(id, k, on, x, y, z, v, ref) { const l = loops[id]; if (!on) { if (l) { l.stop(); delete loops[id] } return } if (!l) { if (!need(k)) return; const e = emit(k, x, y, z, 0, ref, { loop: 1, roll: 1.3 }); if (e) loops[id] = e; return } l.set(x, y, z, v); if (T.oc < 0) l.look(x, z) }
const MINARETS = [[199, 30, -144], [142, 30, -310], [640, 34, -60], [648, 34, -395], [830, 32, -330], [668, 32, 95], [330, 26, -470]];
let mz = 0, mzk = '', queue = [], az = []; const azV = c => .06 + .14 * clamp((Math.hypot(c.x - 618, c.z + 8) - 130) / 220, 0, 1); /* призыв звучит фоном, у Стены Плача едва слышно; громкость меняется и на ходу */ T.shof = 40; T.pil = 6; T.sw = 5; T.shut = 6; T.cry = 4;
/** Азан: ближние минареты вступают один за другим, голоса разные и расходятся, как в городе. */
function azan(c) { if (!need('muez1') | !need('muez2')) return false; const L = MINARETS.map(m => [Math.hypot(m[0] - c.x, m[2] - c.z), m]).sort((a, b) => a[0] - b[0]).slice(0, Q.mobile ? 3 : 4), k0 = Math.random() < .5 ? 0 : 1; az = L.map(([, m], i) => ({ m, y: c.y + m[1], e: emit('muez' + ((i + k0) % 2 + 1), m[0], c.y + m[1], m[2], azV(c), 62, { delay: i ? i * rnd(2.6, 5) : 0, rate: rnd(.965, 1.03), send: .7, roll: 1.1 }) })).filter(q => q.e); az.forEach(q => q.e.s.addEventListener('ended', () => { az = az.filter(p => p !== q) })); delete B.muez1; delete B.muez2; return true }
/** Сирена, которой в Иерусалиме провожают неделю: ровный тон с крыш. */
export function siren() { const f = () => { if (!A) return; if (!B.ok || !need('siren')) { if (n++ < 40) setTimeout(f, 300); return } const c = camera.position; emit('siren', c.x - 130, c.y + 55, c.z - 90, .75, 110, { send: .8, roll: 1 }); emit('siren', c.x + 420, c.y + 60, c.z + 160, .5, 110, { send: .8, roll: 1, delay: .9, rate: .99 }); delete B.siren }; let n = 0; f() }
function voices(dt, c, s, near, go) {
  const X = c.x, Z = c.z, y = c.y, old = near(330, -60) < 520, day = s.tk === 'day', eve = s.tk === 'gold', wall = near(618, -8), mk = near(-1415, -900) < 110, ride = s.ride; for (const { m, y, e } of az) e.set(m[0], y, m[2], azV(c));
  if (mzk !== s.tk) { mz = mzk ? rnd(20, 40) : rnd(45, 75); mzk = s.tk } if (s.tk !== 'morning' && near(420, -150) < 1500 && !ride) { mz -= dt; if (mz < 6) { need('muez1'); need('muez2') } if (mz < 0 && azan(c)) mz = rnd(380, 520) }
  spot('souk', 'souk', s.souk > .08 && !s.night && !ride, X, y + .4, Z - 3, s.souk * .5, 4);
  spot('pray', 'pray', wall < 62 && !s.rain && !ride, 619, y - .2, -10, s.night ? .55 : .75, 7);
  spot('kids', 'kids', near(366, 167) < 60 && !s.night && !s.rain, 366, y - .4, 167, .5, 6);
  const q = !ride && !s.sh && !s.night && D.seats?.find(q => !q.dice0 && near(q.x, q.z) < 13); if (q && !dq) dq = q; if (dq && (s.sh || s.night || ride || near(dq.x, dq.z) > 17)) { spot('dice', 'dice', false); dq = null } if (dq) spot('dice', 'dice', true, dq.x, y - .7, dq.z, .5, 2.2);
  if (ride) return;
  if (wall < 130 && !s.sh && !s.night && go('shof', 95, 210)) { if (need('shofar1')) emit('shofar' + (1 + Math.random() * 3 | 0), 612 + rnd(-5, 5), y, -14 + rnd(-9, 9), .8, 11, { send: .9 }); else T.shof = 3 }
  if (near(420, -350) < 260 && !s.night && !s.rain && go('pil', 150, 260)) { const p = [[550, -399], [470, -372], [395, -330], [300, -290], [330, -400]].sort((a, b) => near(...a) - near(...b))[0]; if (near(...p) < 95) { if (need('pilgrim')) { emit('pilgrim', p[0], y, p[1], .8, 8, { send: .8 }); delete B.pilgrim } else T.pil = 3 } else T.pil = 5 }
  if ((s.tk === 'morning' || eve) && !s.rain && (old || wall < 200) && s.sky > .4 && !s.covered && go('sw', 5, 15)) { if (need('swift1')) { const a = rnd(0, 6.28); emit('swift' + (Math.random() < .5 ? 1 : 2), X + Math.cos(a) * 16, y + 22, Z + Math.sin(a) * 16, .5, 14, { rate: rnd(.95, 1.06) }) } else T.sw = 3 }
  if (mk && !s.sh && (day || s.tk === 'morning') && go('cry', 6, 15)) { if (need('cry1')) { const a = rnd(0, 6.28), d = rnd(6, 17); emit('cry' + (Math.random() < .5 ? 1 : 2), X + Math.cos(a) * d, y, Z + Math.sin(a) * d, .75, 5, { rate: rnd(.9, 1.1), send: .7 }) } else T.cry = 2 }
  if (mk && !s.sh && (eve || s.night) && go('shut', 14, 38)) { if (need('shutter')) { const a = rnd(0, 6.28), d = rnd(9, 24); emit('shutter', X + Math.cos(a) * d, y, Z + Math.sin(a) * d, .6, 5, { rate: rnd(.92, 1.08), send: .8 }) } else T.shut = 2 }
}
let dq = null; export const poke = () => { mz = 5; for (const k of ['shof', 'pil', 'sw', 'shut', 'cry']) T[k] = 0 }; // для проверки: всё, что ждало своего часа, звучит сейчас
// ---------- музыка: группы на улицах играют каждая на своём месте, по кругу; можно включить мелодию и для себя
const cache = new Map(); let mm = 'street', radio = null, say = () => { }, last = '';
export const music = { get mode() { return mm }, set mode(v) { mm = v; if (v === 'off') stopBands() }, get now() { return radio?.k || null },  onsay(f) { say = f } };
async function track(k) { if (!cache.has(k)) cache.set(k, (async () => { const v = await (await fetch(`snd/m_${k}.b64.json`)).json(), s = atob(v.d), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return (Q.mobile ? new OfflineAudioContext(2, 1, 32000) : A).decodeAudioData(u.buffer) })().catch(e => { setTimeout(() => cache.delete(k), 1e4); console.warn('музыка', e) })); return cache.get(k) }
const drop = b => { if (b.on) { b.on.e.stop(); b.on = null } }, stopBands = () => BANDS.forEach(drop), trim = () => { const u = new Set([radio?.k, cafK, ...BANDS.map(b => b.want)]); for (const k of cache.keys()) if (!u.has(k)) cache.delete(k) };
function bands(c) {
  const R = Q.mobile ? 62 : 85, L = BANDS.filter(b => b.px !== undefined).map(b => [Math.hypot(b.px - c.x, b.pz - c.z), b]).sort((a, b) => a[0] - b[0]);
  L.forEach(([d, b], i) => { const go = mm === 'street' && !radio && !SH.on && i < (Q.mobile ? 1 : 2) && d < (b.want ? R + 14 : R); if (!go) { if (b.want) { b.want = null; drop(b); trim() } return } const [k, t, len] = sched(b); if (b.want !== k) { drop(b); b.want = k; trim() } if (b.on && Math.abs(b.on.time() - t) > .9) drop(b); /* вкладку прятали: звук отстал от расписания */ if (b.on) { b.on.e.set(b.px, c.y - .3, b.pz, .95); if (T.oc < 0) b.on.e.look(b.px, b.pz); if (d < 13 && last !== b.k + k) { last = b.k + k; say(k) } return } if (t > len - 2 || b.ld) return; b.ld = true; track(k).then(u => { b.ld = false; if (!u || b.want !== k || b.on || radio || mm !== 'street') return; const t = sched(b); if (t[0] !== k || t[1] > u.duration - 1) return; B.m_ = u; const e = emit('m_', b.px, c.y - .3, b.pz, 0, 6.5, { loop: 1, roll: 1.25, send: .35, at: t[1] }); if (e) { const t0 = A.currentTime - t[1]; b.on = { e, k, time: () => A.currentTime - t0 - (A.outputLatency || 0) }; const f = e.s.onended; e.s.onended = () => { f?.(); if (b.on?.e === e) b.on = null } } }) });
}
/** Включает мелодию для слушателя без места в городе. k: имя из TRACKS или файл человека. */
export async function play(k, buf, ended) { quiet(); if (!A) startAudio(); const my = radio = { k }; stopBands(); BANDS.forEach(b => b.want = null); const u = buf ? await A.decodeAudioData(buf).catch(() => null) : await track(k); if (radio !== my) return false; if (!u) { radio = null; return false } trim(); const s = A.createBufferSource(), g = G(0); s.buffer = u; s.connect(g).connect(master); to(g.gain, .34, .3); s.start(); my.s = s; my.g = g; s.onended = () => { if (radio === my) { radio = null; ended?.(k) } }; return true }
export function quiet() { const r = radio; radio = null; if (r?.s) { to(r.g.gain, 0, .2); r.s.stop(A.currentTime + 1) } }
/* Шаги. Каблук и носок одного шага берутся из записей ударов подошвы: из каждой вырезан только первый чистый удар, чтобы в шаг не попадал обрывок следующего.
   lp — глухость подошвы на этом покрытии, v — громкость, toe — сила носка, grit — песок под подошвой, echo — отклик стен. */
const FLOOR = { stone: { set: 'heel', lp: 5200, v: .55, toe: .34, grit: .030, echo: .34 }, pave: { set: 'heel', lp: 3600, v: .46, toe: .34, grit: .026, echo: .26 }, road: { set: 'heel', lp: 1900, v: .45, toe: .42, grit: .040, echo: .12 }, tram: { set: 'heel', lp: 1000, v: .40, toe: .40, grit: 0, echo: 0 }, grass: { set: 'rustle', lp: 3000, v: .24, toe: 0, grit: 0, echo: .04 }, earth: { set: 'rustle', lp: 1700, v: .30, toe: 0, grit: .045, echo: .06 } };
const SET = {}; function cutSteps() {
  const cut = (k, len) => { const b = B[k], a = b.getChannelData(0), r = b.sampleRate; let i = 0; while (i < a.length && Math.abs(a[i]) < .03) i++; i = Math.max(0, i - r * .002 | 0); const n = Math.min(a.length - i, r * len | 0), o = A.createBuffer(1, n, r), d = o.getChannelData(0); let e = 0; for (let q = 0; q < n; q++) { d[q] = a[i + q] * Math.min(1, q / (r * .001)) * Math.min(1, (1 - q / n) * 1.6); e += d[q] * d[q] } const g = .055 / Math.sqrt(e / (r * .1)); for (let q = 0; q < n; q++) d[q] *= Math.min(g, 1.6); return o };
  SET.heel = [0, 1, 2, 3, 4].map(i => cut('stone' + i, i < 2 ? .16 : .085)); SET.rustle = [1, 2, 4, 5].map(i => cut('soft' + i, .3))
}
const used = {}, pick = k => { const l = SET[k]; let i = Math.random() * l.length | 0; if (i === used[k]) i = (i + 1) % l.length; used[k] = i; return l[i] }; let foot = 1;
/** Один шаг. floor: ключ из FLOOR, sp: скорость, м/с, wet: лужи. */
export function step(o = {}) {
  if (!A || A.state !== 'running') return; const F = FLOOR[o.floor] || FLOOR.stone, t = A.currentTime + .004, run = clamp(((o.sp || 2) - 2.6) / 2.6, 0, 1), soft = clamp((o.sp || 2) / 2, .55, 1); foot = -foot; const out = G(F.v * soft * (1 + .45 * run) * rnd(.82, 1.1)), pan = A.createStereoPanner(); pan.pan.value = foot * .09; out.connect(pan).connect(master); if (F.echo) { const w = G(F.echo); pan.connect(w).connect(wet) }
  const hit = (b, at, v, lp, r) => { const s = A.createBufferSource(), f = A.createBiquadFilter(), g = G(v); s.buffer = b; s.playbackRate.value = r; f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = .4; s.connect(f).connect(g).connect(out); s.start(at) };
  const hiss = (at, len, fr, v) => { const s = A.createBufferSource(), f = A.createBiquadFilter(), e = G(0); s.buffer = B.wh; f.type = 'bandpass'; f.Q.value = .7; f.frequency.value = fr; e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(v, at + len * .3); e.gain.exponentialRampToValueAtTime(.0004, at + len); s.connect(f).connect(e).connect(out); s.start(at, Math.random() * 1.5, len + .02) };
  const roll = (.105 - .055 * run) * rnd(.88, 1.12), tone = foot > 0 ? 1 : .965; /* от каблука до носка; правая и левая нога звучат чуть по-разному */
  if (B.ok && SET.heel) { hit(pick(F.set), t, 1, F.lp * rnd(.85, 1.15) * (1 + .3 * run), tone * rnd(.95, 1.05) * (1 - .06 * run)); if (F.toe) hit(pick(F.set), t + roll, F.toe * rnd(.7, 1.2) * (1 - .5 * run), F.lp * .55, tone * rnd(1.08, 1.2)) } else hiss(t, .09, rnd(700, 1200), .2);
  if (F.grit) hiss(t + .02, roll + rnd(.03, .07), rnd(2600, 4200), F.grit * rnd(.3, 1.3)); if (o.wet) hiss(t + .01, .2, rnd(1500, 2400), .14)
}
/** Колокол трамвая: запись звонка настоящего вагона, перед отправлением два удара. */
export function tramBell(v = .6, T) { if (!B.ok || !T) return; const at = T.ride ? 1.5 : 1; emit('trbell', T.fx, T.fy + 1, T.fz, Math.min(1.4, v * 1.5 * at), 11, { send: .7 }); if (v > .5) emit('trbell', T.fx, T.fy + 1, T.fz, v * 1.3 * at, 11, { send: .7, delay: .42 }) }
/** Двери, предупреждающий сигнал и объявление остановки голосом, если в браузере есть иврит. on: слушатель внутри. */
export function tramSay(T, k, n, on) {
  if (!B.ok) return; const p = doorSpot(T, camera.position.x, camera.position.z), g = on ? 1.7 : 1; if (k === 'open') emit('tropen', p.x, p.y + 1.6, p.z, .75 * g, 4); if (k === 'shut') emit('trshut', p.x, p.y + 1.6, p.z, .8 * g, 4); if (k === 'close') emit('trbeep', p.x, p.y + 2.1, p.z, .5 * g, 4);
  if (on && (k === 'next' || k === 'last' || k === 'here' || k === 'end')) voice((k === 'next' ? 'התחנה הבאה: ' : k === 'last' ? 'התחנה הבאה, תחנה אחרונה: ' : k === 'end' ? 'תחנה אחרונה: ' : '') + n[0].replace('–', ''))
}
function voice(t) { const S = window.speechSynthesis; if (muted || !S || !window.SpeechSynthesisUtterance) return; const v = S.getVoices().find(v => /^(he|iw)/i.test(v.lang)); if (!v) return; const u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = v.lang; u.rate = .92; u.volume = .8; S.cancel(); S.speak(u) }
export function mute(m) { muted = m; if (m) window.speechSynthesis?.cancel(); if (master) to(master.gain, m ? 0 : 1.5, .05) }
export function meow(q) { if (!A || !B.ok) return; const p = q || { x: camera.position.x, z: camera.position.z }; emit('meow' + (1 + Math.random() * 3 | 0), p.x, camera.position.y - 1.3, p.z, .55, 3, { rate: rnd(.92, 1.12) }) }
export function flap(f) { if (!A) return; const p = f || camera.position; emit('flap', p.x, camera.position.y, p.z, .9, 6) }
let an = null; export const dbg = () => { if (!an) { an = A.createAnalyser(); an.fftSize = 32768; master.connect(an) } const d = new Float32Array(32768); an.getFloatTimeDomainData(d); let e = 0, p = 0; for (const v of d) { e += v * v; p = Math.max(p, Math.abs(v)) } return { db: +(10 * Math.log10(e / d.length + 1e-9)).toFixed(1), peak: +p.toFixed(2), state: A?.state, ok: !!B.ok, n: Object.keys(B).length, live: [...live.keys()].map(m => m.k || (m.t ? 'tram' : 'cat')), beds: Object.fromEntries(Object.entries(bed).filter(([, g]) => g.gain).map(([k, g]) => [k, +g.gain.value.toFixed(3)])), alley: +alley?.gain.value.toFixed(2), hall: +hall?.gain.value.toFixed(2) } };
const env = (o, v, t, d) => { const g = A.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0003, t + d); o.connect(g).connect(master); o.start(t); o.stop(t + d + .05) };
export function chime() { if (!A) return; const t = A.currentTime; [587, 740, 880, 1175].forEach((f, i) => { const o = A.createOscillator(); o.type = 'triangle'; o.frequency.value = f; env(o, .13, t + i * .11, 1.1) }) }
// кофейни: из приёмника негромко играет живая запись, в Старом городе своя
const CAFES = [[-748, -590, 'asmar'], [-1417, -930, 'asmar'], [150, 0, 'doulab'], [300, -30, 'doulab']]; let caf = null, cafK = '', cafW = 0;
export function cafe(x, z) {
  if (!A) return; let v = 0, k = ''; for (const c of CAFES) { const q = 1 - Math.hypot(c[0] - x, c[1] - z) / 32; if (q > v) { v = q; k = c[2] } }
  if (v < .02 || mm !== 'street' || radio || SH.on || BANDS.some(b => b.on)) k = ''; if (k !== cafK) { cafK = k; if (caf) { to(caf.g.gain, 0, .4); caf.s.stop(A.currentTime + 2.5); caf = null } trim() } if (!k) return;
  if (caf) { to(caf.g.gain, .085 * v, .4); return } if (cafW > performance.now()) return; cafW = performance.now() + 15000;
  track(k).then(u => { cafW = 0; if (!u) { cafW = performance.now() + 60000; return } if (caf || cafK !== k) return; const s = A.createBufferSource(), h = A.createBiquadFilter(), l = A.createBiquadFilter(), g = G(0); s.buffer = u; s.loop = true; s.loopEnd = u.duration - 5; h.type = 'highpass'; h.frequency.value = 260; l.type = 'lowpass'; l.frequency.value = 3600; s.connect(h).connect(l).connect(g).connect(inside); s.start(0, performance.now() / 1000 % (s.loopEnd || 1)); caf = { s, g } })
}
