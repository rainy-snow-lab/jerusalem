// Загрузка файлов: всё нужное до старта качается сразу и параллельно, счёт идёт в байтах, оборванный файл запрашивается снова.
import { FILES } from './files.js';
import { PACKS } from './packs.js';
const wait = new Map(), Q = []; let run = 0;
export const net = { got: 0, total: 1, on: null };
const nap = ms => new Promise(r => setTimeout(r, ms));
async function grab(u, size) {
  for (let k = 0; ; k++) {
    let got = 0; const add = n => { got += n; net.got += n; net.on?.() };
    try {
      const r = await fetch(u); if (!r.ok) throw new Error(`${u}: ${r.status}`); if (!size) return r;
      if (!r.body?.getReader) { const b = await r.blob(); add(size); return new Response(b) }
      const rd = r.body.getReader(), P = []; let raw = 0; for (; ;) { const { done, value } = await rd.read(); if (done) break; P.push(value); raw += value.length; const n = Math.min(size, raw) - got; if (n > 0) add(n) } if (got < size) add(size - got);
      return new Response(new Blob(P, { type: r.headers.get('content-type') || '' }))
    } catch (e) { add(-got); if (k > 2) throw e; await nap(500 * 3 ** k) }
  }
}
const pump = () => { while (run < 20 && Q.length) { const [u, s, ok, no] = Q.shift(); run++; grab(u, s).then(ok, no).finally(() => { run--; pump() }) } };
/** Начинает качать весь список для этого устройства. */
export function preload(mobile) { const L = FILES[mobile ? 'm' : 'd']; net.total = L.reduce((a, f) => a + f[1], 0); for (const [u, s] of L) { const p = new Promise((ok, no) => Q.push([u, s, ok, no])); p.catch(() => { }); wait.set(u, p) } pump() }
const take = u => { const p = wait.get(u); if (p) { wait.delete(u); return p } return grab(u, 0) };
/** Мелкие картинки склеены в несколько файлов (build/pack): вырезаем нужную, а когда разобраны все, склейку забываем. */
const IN = new Map(), open = new Map(); for (const [f, l] of PACKS) { let o = 0; for (const [u, n] of l) { IN.set(u, [f, o, n, l.length]); o += n } }
const unb = t => { const s = atob(t), g = new Uint8Array(s.length); for (let i = 0; i < g.length; i++) g[i] = s.charCodeAt(i); return g };
export const get = u => {
  const k = IN.get(u); if (!k) return take(u); const [f, o, n, all] = k; let q = open.get(f); if (!q) open.set(f, q = { left: all, b: take(f).then(r => r.json()).then(unb) });
  if (!--q.left) open.delete(f); return q.b.then(b => new Response(b.subarray(o, o + n), { headers: { 'content-type': 'image/jpeg' } }))
};
export const json = async u => (await get(u)).json();
export const bitmap = async (u, o = {}) => createImageBitmap(await (await get(u)).blob(), { colorSpaceConversion: 'none', ...o });

/** Распаковка: gzip, затем столбцы байтов и разности соседних записей обратно в исходный порядок. */
export async function unz([, len, parts, b64]) {
  const s = atob(b64), g = new Uint8Array(s.length); for (let i = 0; i < g.length; i++) g[i] = s.charCodeAt(i);
  const a = new Uint8Array(await new Response(new Blob([g]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), r = new Uint8Array(len); let o = 0;
  for (const [n, st, w, df] of parts) {
    const m = Math.floor(n / st); let q = o;
    if (st === 1) r.set(a.subarray(o, o + n), o);
    else if (w === 2) for (let c = 0; c < st; c += 2, q += 2 * m) { let v = 0; for (let i = 0, k = o + c; i < m; i++, k += st) { const x = a[q + i] | a[q + m + i] << 8; v = df ? v + x & 65535 : x; r[k] = v; r[k + 1] = v >> 8 } }
    else for (let c = 0; c < st; c++, q += m) { let v = 0; for (let i = 0, k = o + c; i < m; i++, k += st) { v = df ? v + a[q + i] & 255 : a[q + i]; r[k] = v } }
    if (st > 1) r.set(a.subarray(o + m * st, o + n), o + m * st); o += n
  }
  return r.buffer
}
export const bz = async u => unz(await json(u + '.z.json'));
export const jz = async u => JSON.parse(new TextDecoder().decode(await bz(u)));
