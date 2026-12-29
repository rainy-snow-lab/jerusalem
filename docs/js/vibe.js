// Живые приметы города: афиши, рисунки на шторах рынка.
import { D, Q } from './core.js';
import { ART } from './shabbat.js';
import { drawPash } from './signs.js';
import { bitmap } from './net.js';
/** Добавочные слои фотографий (geo.js, loadTextures): лист афиш и по два рисунка для штор рынка в слое. */
export function initVibe() {
  const art = bitmap('tex/shut.webp').catch(() => null); D.phx = [async (c, x, l, m) => { drawPash(c); for (let i = 0; i < 6; i++) { const u = i % 2 * .5, v = 1 - Math.floor(i / 2) / 3; m['pk' + i] = [l, u + .003, v - 1 / 3 + .002, u + .497, v - .002, 0] } }];
  for (let k = 0; k < 4; k++) D.phx.push(async (c, x, l, m) => { const b = await art; if (!b) return; const w = b.width / 4, h = b.height / 2; for (let i = 0; i < 2; i++) { x.drawImage(b, k * w, i * h, w, h, 0, i * c.height / 2, c.width, c.height / 2); m['sh' + (k * 2 + i)] = [l, .003, i ? .002 : .502, .997, i ? .498 : .998, 0] } ART.n = k * 2 + 2 })
}
