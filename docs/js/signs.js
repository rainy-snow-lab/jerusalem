// Приметы еврейских улиц: мезуза у каждой двери и пашкевили, чёрно-белые афиши на стенах религиозных кварталов.
import { D, gy } from './core.js';
import { ART } from './shabbat.js';
import { bitmap } from './net.js';
import { L, photo } from './geo.js';
const h_ = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s) };
const CASE = [[200, 202, 206], [214, 182, 104], [120, 84, 52], [70, 110, 160], [230, 226, 214], [62, 66, 70]];
/** Мезуза на правом косяке, на высоте двух третей двери, верхним концом внутрь дома. */
export function mezuzah(g, F, b, y, seed) { const s = b + .075, Y = y + 1.5 + h_(seed, 2) * .1, c = CASE[Math.floor(h_(seed, 3) * CASE.length)], A = F.p(s + .022, Y, .055), B = F.p(s - .022, Y + .125, .055); g.cyl(A, B, .0135, c, L.PAINT, 5); g.lathe(B[0], B[1] - .004, B[2], [[.014, 0], [.010, .010], [0, .014]], 5, c, L.PAINT) }
/** Насколько плотно улица обклеена афишами: больше всего у Геулы и Меа-Шеарим, немного у Махане-Иегуды и в Нахлаоте. */
const dense = (x, z) => x > -1200 && x < 60 && z < -700 ? Math.min(.62, .12 + (-700 - z) / 500) : x < -1150 && z > -900 && z < -420 ? .12 : x > 220 && x < 520 && z > 60 && z < 330 ? .12 : 0;
/** Афиши между проёмами первого этажа: слоями, внахлёст, часть надорвана. */
export function pashkevil(g, F, l, ops, y0, bi, i) {
  const c = F.p(l / 2, 0, 0), q = dense(c[0], c[2]); if (h_(bi, i + 71) > q || !D.ph.m.pk0) return; const L0 = [...ops].sort((a, b) => a.a - b.a); let s = .3, best = null; for (const o of [...L0, { a: l - .3, b: l }]) { if (o.a - s > 1.3 && (!best || o.a - s > best[1] - best[0])) best = [s, o.a - .15]; s = Math.max(s, o.b + .15) } if (!best) return;
  const w = Math.min(best[1] - best[0], 2.6), a = best[0] + (best[1] - best[0] - w) * h_(bi, i + 72), n = Math.floor(w / .56); for (let k = 0; k < n; k++) for (let r = 0; r < 2; r++) { const S = bi * 3 + i * 17 + k * 5 + r * 31; if (h_(S, 1) < .22) continue; const W = .46 + h_(S, 2) * .1, H = W * 1.36, x = a + (k + .5) * w / n + (h_(S, 3) - .5) * .08, p = F.p(x, 0, .3), Y = gy(p[0], p[2]) + .95 + r * .72 + h_(S, 4) * .06, t = (h_(S, 5) - .5) * .05, e = .014 + ((k + r) % 3) * .004, v = 225 + h_(S, 6) * 30, z = (u, f) => F.p(x + u * W / 2 - (f - .5) * H * t, Y + f * H + u * W / 2 * t, e); if (Y + H > y0 + 3) continue; const cut = h_(S, 7) < .16 ? .62 : 1; g.quad(z(-1, 1 - cut), z(1, 1 - cut), z(1, 1), z(-1, 1), [v, v, v - 10], ...photo('pk' + Math.floor(h_(S, 8) * 6), 0, 1 - cut)) }
}
const F1 = '"Frank Ruhl Libre",serif', TXT = [
  ['בס״ד', 'הודעה חשובה', 'לציבור היקר', 'שיעור תורה', 'בכל ערב בשעה 20:00', 'בבית המדרש השכונתי', 'הציבור מוזמן'],
  ['ב״ה', 'גמ״ח', 'שמלות כלה', 'וכלי בית', 'לזוגות צעירים', 'פתוח בימים א׳ ד׳', 'תזכו למצוות'],
  ['בס״ד', 'יריד', 'ספרי קודש', 'במחירים מוזלים', 'שבוע אחד בלבד', 'ברחוב מלכי ישראל', 'בואו בהמוניכם'],
  ['בעזה״י', 'שבת שלום', 'ומבורך', 'זמן הדלקת נרות', '40 דקות', 'לפני השקיעה', 'נא להקדים'],
  ['בס״ד', 'תלמוד תורה', 'נפתח הרישום', 'לשנת הלימודים', 'כיתות קטנות', 'מלמדים ותיקים', 'ההרשמה בעיצומה'],
  ['ב״ה', 'קול ששון', 'וקול שמחה', 'תזמורת לחתונות', 'ולבר מצווה', 'מחירים נוחים', 'מזל טוב']];
/** Лист афиш для слоя фотографий: две колонки, три ряда. */
export function drawPash(c) {
  const x = c.getContext('2d'), W = c.width, H = c.height, w = W / 2, h = H / 3, hr = x.fillText.bind(x); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#e9e5da'; x.fillRect(0, 0, W, H); x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl';
  TXT.forEach((t, i) => { const X = i % 2 * w, Y = Math.floor(i / 2) * h, k = w / 256, cx = X + w / 2, fit = (s, z, f = 700) => { do { x.font = `${f} ${z * k}px ${F1}`; z -= 2 } while (x.measureText(s).width > w - 34 * k && z > 8) }; x.fillStyle = ['#f3f0e6', '#f6f2dc', '#f0eee8'][i % 3]; x.fillRect(X, Y, w, h); x.strokeStyle = x.fillStyle = '#15130f'; x.lineWidth = 5 * k; x.strokeRect(X + 8 * k, Y + 8 * k, w - 16 * k, h - 16 * k); x.lineWidth = 1.2 * k; x.strokeRect(X + 14 * k, Y + 14 * k, w - 28 * k, h - 28 * k); fit(t[0], 15, 400); hr(t[0], cx, Y + 28 * k); fit(t[1], 62, 900); hr(t[1], cx, Y + 72 * k);
    if (i % 2) { x.fillRect(X + 20 * k, Y + 108 * k, w - 40 * k, 56 * k); x.fillStyle = '#f3f0e6' } fit(t[2], 46, 900); hr(t[2], cx, Y + 138 * k); x.fillStyle = '#15130f'; fit(t[3], 36); hr(t[3], cx, Y + 192 * k); fit(t[4], 25); hr(t[4], cx, Y + 232 * k); fit(t[5], 25); hr(t[5], cx, Y + 262 * k); x.fillRect(X + 40 * k, Y + 282 * k, w - 80 * k, 1.5 * k); fit(t[6], 28, 900); hr(t[6], cx, Y + 306 * k) });
  for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${90 + i % 50},${80 + i % 40},60,${.02 + (i % 7) * .006})`; x.fillRect((i * 97.3) % W, (i * 61.7) % H, 8 + i % 40, 1 + i % 3) }
}
// Живые приметы города: афиши, рисунки на шторах рынка.
/** Добавочные слои фотографий (geo.js, loadTextures): лист афиш и по два рисунка для штор рынка в слое. */
export function initVibe() {
  const art = bitmap('tex/shut.webp').catch(() => null); D.phx = [async (c, x, l, m) => { drawPash(c); for (let i = 0; i < 6; i++) { const u = i % 2 * .5, v = 1 - Math.floor(i / 2) / 3; m['pk' + i] = [l, u + .003, v - 1 / 3 + .002, u + .497, v - .002, 0] } }];
  for (let k = 0; k < 4; k++) D.phx.push(async (c, x, l, m) => { const b = await art; if (!b) return; const w = b.width / 4, h = b.height / 2; for (let i = 0; i < 2; i++) { x.drawImage(b, k * w, i * h, w, h, 0, i * c.height / 2, c.width, c.height / 2); m['sh' + (k * 2 + i)] = [l, .003, i ? .002 : .502, .997, i ? .498 : .998, 0] } ART.n = k * 2 + 2 })
}
