// Загрузка файлов: всё нужное до старта качается сразу и параллельно, счёт идёт в байтах, оборванный файл запрашивается снова.
import { FILES } from './files.js';
// Что лежит внутри склеенных файлов, имя и размер по порядку: строку собирает build/pack/pack.mjs
const PACKS = [["tex/ph0.b64.json",[["tex/ph/0.jpg",171737],["tex/ph/1.jpg",107631],["tex/ph/2.jpg",68522],["tex/ph/3.jpg",65108],["tex/ph/4.jpg",102816],["tex/ph/5.jpg",99244],["tex/ph/6.jpg",119790],["tex/ph/7.jpg",66914],["tex/ph/8.jpg",76198],["tex/ph/9.jpg",98309],["tex/ph/10.jpg",102541],["tex/ph/11.jpg",78906],["tex/ph/12.jpg",85046],["tex/ph/13.jpg",164084],["tex/ph/14.jpg",141667],["tex/ph/15.jpg",108750],["tex/ph/16.jpg",76749],["tex/ph/17.jpg",90533],["tex/ph/18.jpg",176501],["tex/ph/19.jpg",87384],["tex/ph/20.jpg",78096],["tex/ph/21.jpg",109780],["tex/ph/22.jpg",192339],["tex/ph/23.jpg",161774],["tex/ph/24.jpg",123628],["tex/ph/25.jpg",149548],["tex/ph/26.jpg",75038],["tex/ph/27.jpg",133417],["tex/ph/28.jpg",136613],["tex/ph/29.jpg",94494],["tex/ph/30.jpg",80023],["tex/ph/31.jpg",80162],["tex/ph/32.jpg",122236],["tex/ph/33.jpg",89841],["tex/ph/34.jpg",143432]]],["tex/ph1.b64.json",[["tex/ph/35.jpg",173838],["tex/ph/36.jpg",170651],["tex/ph/37.jpg",249240],["tex/ph/38.jpg",187708],["tex/ph/39.jpg",183225],["tex/ph/40.jpg",168104],["tex/ph/41.jpg",225925],["tex/ph/42.jpg",142152],["tex/ph/43.jpg",218821],["tex/ph/44.jpg",205435],["tex/ph/45.jpg",228400],["tex/ph/46.jpg",137635],["tex/ph/47.jpg",223335],["tex/ph/48.jpg",191497],["tex/ph/49.jpg",126406],["tex/ph/50.jpg",169777],["tex/ph/51.jpg",155543],["tex/ph/52.jpg",143175],["tex/ph/53.jpg",168190],["tex/ph/54.jpg",157411],["tex/ph/55.jpg",155714]]],["tex/ph2.b64.json",[["tex/ph/56.jpg",167166],["tex/ph/57.jpg",118910],["tex/ph/58.jpg",168326],["tex/ph/59.jpg",96056],["tex/ph/60.jpg",141632],["tex/ph/61.jpg",143963],["tex/ph/62.jpg",153079],["tex/ph/63.jpg",130248],["tex/ph/64.jpg",149282],["tex/ph/65.jpg",120353],["tex/ph/66.jpg",113583],["tex/ph/67.jpg",144221],["tex/ph/68.jpg",82369],["tex/ph/69.jpg",168434],["tex/ph/70.jpg",160540],["tex/ph/71.jpg",175314],["tex/ph/72.jpg",170671],["tex/ph/73.jpg",158694],["tex/ph/74.jpg",179402],["tex/ph/75.jpg",148214],["tex/ph/76.jpg",138354],["tex/ph/77.jpg",126385],["tex/ph/78.jpg",106728],["tex/ph/79.jpg",232208],["tex/ph/80.jpg",139627],["tex/ph/81.jpg",148157],["tex/ph/82.jpg",150240]]],["tex/ph3.b64.json",[["tex/ph/83.jpg",149326],["tex/ph/84.jpg",173092],["tex/ph/85.jpg",169901],["tex/ph/86.jpg",132018],["tex/ph/87.jpg",58888],["tex/ph/88.jpg",93988],["tex/ph/89.jpg",115706],["tex/ph/90.jpg",282477],["tex/ph/91.jpg",190093],["tex/ph/91h.jpg",138010],["tex/ph/92.jpg",211652],["tex/ph/92h.jpg",147921],["tex/ph/93.jpg",207757],["tex/ph/93h.jpg",148628],["tex/ph/94.jpg",185498],["tex/ph/94h.jpg",140886],["tex/ph/95.jpg",199478],["tex/ph/95h.jpg",144736],["tex/ph/96.jpg",207208],["tex/ph/96h.jpg",147568],["tex/ph/97.jpg",225811],["tex/ph/98.jpg",124695],["tex/ph/99.jpg",111398]]],["people/n0.b64.json",[["people/arab1_n.webp",24030],["people/arab2_n.webp",48394],["people/arab3_n.webp",27924],["people/arab4_n.webp",22764],["people/arab5_n.webp",42626],["people/armen1_n.webp",33950],["people/beta1_n.webp",31380],["people/beta2_n.webp",37498],["people/boy1_n.webp",44466],["people/breslov1_n.webp",36136],["people/breslov2_n.webp",32720],["people/breslov3_n.webp",36660],["people/cour1_n.webp",46784],["people/dati1_n.webp",43888],["people/dati2_n.webp",36492],["people/dati3_n.webp",38494],["people/dati4_n.webp",41580],["people/dati5_n.webp",33566],["people/dati6_n.webp",47204]]],["people/n1.b64.json",[["people/ethio1_n.webp",25908],["people/fem1_n.webp",38568],["people/fem2_n.webp",36828],["people/fem3_n.webp",46208],["people/fem4_n.webp",40512],["people/fem5_n.webp",36812],["people/franc1_n.webp",26706],["people/gid1_n.webp",34246],["people/girl1_n.webp",43678],["people/girl2_n.webp",43678],["people/girl3_n.webp",43678],["people/greek1_n.webp",24088],["people/habad1_n.webp",30596],["people/habad2_n.webp",33856],["people/habad3_n.webp",42712],["people/haredi1_n.webp",32810],["people/haredi2_n.webp",38458],["people/haredi3_n.webp",31900],["people/idf1_n.webp",50534]]],["people/n2.b64.json",[["people/idf2_n.webp",42360],["people/idf3_n.webp",47700],["people/idf4_n.webp",65800],["people/kid1_n.webp",44466],["people/kid2_n.webp",47934],["people/local1_n.webp",32696],["people/local2_n.webp",40014],["people/local3_n.webp",38836],["people/local4_n.webp",47438],["people/local5_n.webp",49396],["people/mag1_n.webp",44766],["people/mag2_n.webp",41932],["people/mom1_n.webp",35366],["people/mom2_n.webp",33470],["people/mom3_n.webp",39164]]],["people/n3.b64.json",[["people/nun1_n.webp",29598],["people/old1_n.webp",29412],["people/old2_n.webp",32994],["people/pil1_n.webp",40500],["people/pil2_n.webp",31114],["people/rabbi1_n.webp",38836],["people/rabbi2_n.webp",37284],["people/rabbi3_n.webp",35902],["people/sell1_n.webp",47624],["people/sell2_n.webp",28666],["people/tallit2_n.webp",38494],["people/tallit_n.webp",43888],["people/tour1_n.webp",31150],["people/tour2_n.webp",33408],["people/tour3_n.webp",43266],["people/tour4_n.webp",54478],["people/yem1_n.webp",32024],["people/yem2_n.webp",40654]]]];
const wait = new Map(), Q = []; let busy = 0;
export const net = { got: 0, total: 1, on: null };
// Пока город строится, вкладка должна отвечать: тяжёлая работа идёт кусочками, между ними браузер рисует страницу и слушает мышь.
let since = 0; const door = new MessageChannel(), queue = []; door.port1.onmessage = () => queue.shift()();
/** Пропускает браузер вперёд. Обычный setTimeout здесь не годится: он ждёт не меньше 4 мс, а в фоновой вкладке целую секунду. */
export const rest = () => new Promise(r => { queue.push(() => { since = performance.now(); r() }); door.port2.postMessage(0) });
const due = () => performance.now() - since > 14;
/** Уступка только тогда, когда кусок уже длинный. */
export const breathe = () => due() ? rest() : null;
/** Выполняет шаг загрузки. Тяжёлый шаг пишется как function* и ставит yield там, где его можно прервать. */
export async function run(f) { let g = typeof f === 'function' ? f() : f; if (g?.then) g = await g; if (g?.[Symbol.iterator] && g.next) for (; ;) { const r = g.next(); if (r.done) { g = r.value; break } if (due()) await rest() } if (due()) await rest(); return g }
/** forEach с возможностью прерваться: yield* each(список, что делать). */
export function* each(A, f, n = 16) { for (let i = 0; i < A.length; i++) { f(A[i], i); if (i % n === n - 1) yield } }
/** Тот же шаг целиком, без пауз: для вызовов уже во время игры. */
export const drain = g => { for (; ;) { const r = g.next(); if (r.done) return r.value } };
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
const pump = () => { while (busy < 20 && Q.length) { const [u, s, ok, no] = Q.shift(); busy++; grab(u, s).then(ok, no).finally(() => { busy--; pump() }) } };
/** Начинает качать весь список для этого устройства. */
export function preload(mobile) { const L = FILES[mobile ? 'm' : 'd']; net.total = L.reduce((a, f) => a + f[1], 0); for (const [u, s] of L) { const p = new Promise((ok, no) => Q.push([u, s, ok, no])); p.catch(() => { }); wait.set(u, p) } pump() }
const take = u => { const p = wait.get(u); if (p) { wait.delete(u); return p } return grab(u, 0) };
/** Мелкие картинки склеены в несколько файлов (build/pack): вырезаем нужную, а когда разобраны все, склейку забываем. */
const IN = new Map(), open = new Map(); for (const [f, l] of PACKS) { let o = 0; for (const [u, n] of l) { IN.set(u, [f, o, n, l.length]); o += n } }
const unb = async t => { const n = t.length, B = 1 << 20, g = new Uint8Array(Math.floor(n / 4) * 3 - (t[n - 1] === '=' ? 1 : 0) - (t[n - 2] === '=' ? 1 : 0)); if (g.length && typeof g.setFromBase64 === 'function') { for (let i = 0; i < n; i += B) { g.subarray(i / 4 * 3).setFromBase64(t.slice(i, i + B)); await breathe() } return g } for (let i = 0, o = 0; i < n; i += B) { const s = atob(t.slice(i, i + B)); for (let k = 0; k < s.length; k++) g[o++] = s.charCodeAt(k); await breathe() } return g };
export const get = u => {
  const k = IN.get(u); if (!k) return take(u); const [f, o, n, all] = k; let q = open.get(f); if (!q) open.set(f, q = { left: all, b: take(f).then(r => r.json()).then(unb) });
  if (!--q.left) open.delete(f); return q.b.then(b => new Response(b.subarray(o, o + n), { headers: { 'content-type': /webp$/.test(u) ? 'image/webp' : 'image/jpeg' } }))
};
export const json = async u => (await get(u)).json();
export const bitmap = async (u, o = {}) => createImageBitmap(await (await get(u)).blob(), { colorSpaceConversion: 'none', ...o });

/** Распаковка: gzip, затем столбцы байтов и разности соседних записей обратно в исходный порядок. */
export async function unz([, len, parts, b64]) {
  const g = await unb(b64);
  const a = new Uint8Array(await new Response(new Blob([g]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), r = new Uint8Array(len); let o = 0;
  for (const [n, st, w, df] of parts) {
    const m = Math.floor(n / st); let q = o;
    if (st === 1) r.set(a.subarray(o, o + n), o);
    else if (w === 2) for (let c = 0; c < st; c += 2, q += 2 * m) { await breathe(); let v = 0; for (let i = 0, k = o + c; i < m; i++, k += st) { const x = a[q + i] | a[q + m + i] << 8; v = df ? v + x & 65535 : x; r[k] = v; r[k + 1] = v >> 8 } }
    else for (let c = 0; c < st; c++, q += m) { await breathe(); let v = 0; for (let i = 0, k = o + c; i < m; i++, k += st) { v = df ? v + a[q + i] & 255 : a[q + i]; r[k] = v } }
    if (st > 1) r.set(a.subarray(o + m * st, o + n), o + m * st); o += n; await breathe()
  }
  return r.buffer
}
export const bz = async u => unz(await json(u + '.z.json'));
export const jz = async u => JSON.parse(new TextDecoder().decode(await bz(u)));
