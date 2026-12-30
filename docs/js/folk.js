// Жители, без которых Иерусалим не Иерусалим: духовенство, паломники с гидом, эфиопские евреи, старики, пограничники, курьеры, продавцы рынка.
// Модели собирает build/folk/people. Здесь только то, кто где бывает.
import { D, Q } from './core.js';
import { collide } from './city.js';
/** Кого добавить к прохожим каждого района (people.js, MIX). Чаще назван, чаще встречается. */
const ADD = {
  jaffa: 'old1 old2 old1 old2 beta2 beta1 beta2 yem1 yem2 yem2 cour1 cour1 mag1',
  old: 'greek1 franc1 armen1 yem1 yem2 arab5 arab5 mag1 mag2 old1',
  jq: 'old1 old2 beta1 beta2 yem1 yem2 yem1 yem2 mag2',
  kotel: 'beta1 beta2 yem1 yem2 yem1 old1 old2 mag1 mag2',
  chr: 'greek1 greek1 franc1 franc1 armen1 armen1 ethio1 nun1 nun1 pil1 pil2 arab5 mag1 mag2'
};
const CLERGY = ['franc1', 'greek1', 'armen1', 'ethio1', 'nun1'], NEW = [...CLERGY, 'beta1', 'beta2', 'old1', 'old2', 'mag1', 'mag2', 'cour1', 'sell1', 'sell2', 'arab4', 'arab5', 'pil1', 'pil2', 'gid1', 'yem1', 'yem2'];
export const isFolk = id => NEW.includes(id);
/** На телефон грузим не всех; кем заменить остальных. */
export const FOLK_SUB = { mag2: 'mag1', sell2: 'sell1', pil1: 'pil2', arab4: 'arab1' };
/** Одежда, которую нельзя перекрашивать от человека к человеку: облачение, форма, фирменные куртки, белое платье. */
export const plain = id => isFolk(id) && !/^(old|beta2|arab|sell|yem)/.test(id);
export const RIDE = ['old1', 'old2', 'beta1', 'beta2', 'yem1', 'yem2', 'mag1', 'mag2'];
export function extend(MIX, ROLE, TRP) {
  for (const k in ADD) MIX[k].push(...ADD[k].split(' '));
  ROLE.pil = ['pil1', 'pil2']; ROLE.gid = ['gid1']; ROLE.monk = CLERGY.slice(0, 4); ROLE.nun = ['nun1']; ROLE.oldw = ['old2', 'fem3']; ROLE.trip.push('fem1', 'local2', 'local4', 'local5', 'local1', 'old1', 'old2'); ROLE.mom.push('fem2', 'fem5', 'beta1', 'mom2'); ROLE.rabbi.push('yem1'); ROLE.dad.push('yem2', 'dati6', 'beta2', 'habad2', 'rabbi3'); ROLE.kid.push('girl1'); ROLE.boy.push('girl3'); /* чем больше выбор, тем реже двойники */
  const g = [['gid', 0, 1.5, 'walk'], ['pil', -.5, .5, 'walk'], [Q.mobile ? 'trip' : 'pil', .45, .4, 'walk'], ['trip', -.1, -.5, 'walk'], ['trip', .6, -.8, 'walk'], ['trip', -.65, -.9, 'walk']];
  TRP.push(g, g.slice(0, 4), [['monk', -.4, 0, 'walk'], ['monk', .4, .08, 'walk']], [['nun', -.38, 0, 'walk'], ['oldw', .38, .1, 'walk']]);
}
/** Стоящие и сидящие: часть прежних людей заменяется, добавляются только священники у храма и продавцы у прилавков. */
export function placeFolk(P, add, along, r) {
  const S = P.stat, B = id => P.byId[id] || P.byId[FOLK_SUB[id]], put = (o, id) => { const v = B(id); if (v) o.av = v }, at = (x, z, d, f) => S.filter(o => Math.hypot(o.x - x, o.z - z) < d && f.test(o.av.id));
  for (const [x, z] of [[-36, 3], [545, -6], [310, -9]]) at(x, z, 1.2, /^idf/).forEach((o, i) => put(o, i ? 'mag2' : 'mag1'));
  // группа паломников в жёлтых кепках и гид с флажком у храма
  at(191, -152, 1.6, /./).slice(0, Q.mobile ? 2 : 3).forEach((o, i) => { put(o, i ? 'pil' + i : 'gid1'); o.fix = 1; if (!i) o.clip = 'talk' });
  add(187.6, -159.4, 1.1, 'greek1', 'talk'); add(188.5, -159, -2.0, 'franc1', 'idle'); add(192.2, -160.4, -.7, 'armen1', 'idle'); add(191.5, -159.6, 2.4, 'ethio1', 'talk'); add(186, -153.6, 3.0, 'nun1', 'idle');
  for (const o of S) {
    const id = o.av.id, q = r(); if (o.ring || o.ins) continue;
    if (o.clip === 'sit') { if (/^(rabbi|local)/.test(id) && q < .38) put(o, q < .2 ? 'old1' : 'old2') }
    else if (/^(pray|bow)$/.test(o.clip)) { if (/^dati[13]$/.test(id) && q < .3) put(o, 'beta2'); else if (id === 'fem2' && q < .5) put(o, 'beta1') }
  }
  const T = {}; for (const e of D.city.edges) if (!e[4] && /pedestrian|footway|living/.test(e[2]) && Math.abs(e[6][0] + 1432) < 45 && Math.abs(e[6][1] + 900) < 105 && e[3] > 1.2) for (let s = 3 + r() * 8, k = r() * 2 | 0; s < e.len; s += (Q.mobile ? 30 : 22) + r() * 12) { along(e, s, T); const sd = ++k & 1 ? 1 : -1, o = e[3] * .5 + .15, q = { x: T.x - T.dz * o * sd, z: T.z + T.dx * o * sd }; collide(q, 1.45); /* перед прилавком, а не в стене */ if (Math.hypot(q.x - T.x, q.z - T.z) > e[3]) continue; add(q.x, q.z, Math.atan2(T.dz * sd, -T.dx * sd) + (r() - .5) * .7, r() < .5 ? 'sell1' : 'sell2', r() < .6 ? 'talk' : 'idle') }
}
/**
 * Куфию носят редко: несколько стариков у Дамасских ворот и в Мусульманском квартале, больше нигде.
 * Заменяет часть мужчин, которые там и так стоят или сидят; потом их никто не меняет (в KIN их нет).
 */
export function keffiyeh(P, S) {
  const gate = (x, z) => Math.hypot(x - 230, z + 568) < 60, L = S.filter(o => /^arab[14]$/.test(o.av.id)); let n = 0; for (const o of S) {
    if (n > 7) break; const g = gate(o.x, o.z); if (!g && !(o.x > 300 && o.x < 645 && o.z < -70 && o.z > -520) || o.av.sx === 'f' || o.ring || o.ins || o.fix || !/^(idle|talk|sit)$/.test(o.clip) || !/^(local|tour|old)/.test(o.av.id)) continue;
    if (L.some(q => Math.hypot(q.x - o.x, q.z - o.z) < (g ? 14 : 45))) continue; o.av = P.byId[n++ & 1 ? 'arab1' : 'arab4'] || P.byId.arab1; o.fix = 1; L.push(o)
  }
}

// ---------- чтобы рядом не было двух одинаковых людей
const L_ = t => t.split(' '), RELM = L_('haredi1 haredi2 haredi3 rabbi1 rabbi2 rabbi3 habad1 habad2 habad3 breslov1 breslov2 breslov3 dati1 dati3 dati4 dati5 dati6 yem1 yem2'), SECM = L_('tour1 tour2 tour3 local1 local2 local3 local4 local5 dati2 old1 beta2'), SECF = L_('tour4 fem1 fem2 fem3 fem4 fem5 old2'), RELF = L_('mom1 mom2 mom3 fem2 fem5 beta1 old2'), KIDS = L_('boy1 kid1 girl1 girl2 girl3'), SOLD = L_('idf1 idf2 idf3 idf4 mag1 mag2'), SELL = L_('sell1 sell2 local1 local4 local5 dati2 dati4 beta2 old1');
/** Кем можно заменить человека: [близкие по роли, запасные на случай тесноты]. */
const KIN = {}; for (const [l, x] of [[SECM, RELM.slice(12)], [RELM, SECM], [SECF, RELF], [RELF, SECF], [KIDS, []], [SOLD, []], [['sell1', 'sell2'], SELL], [['arab2', 'arab3', 'arab5'], []], [CLERGY.slice(0, 4), []], [['tallit', 'tallit2'], RELM]]) for (const i of l) KIN[i] ||= [l, x.filter(k => !l.includes(k))];
const PRAYM = [...RELM, 'tallit', 'tallit2', 'idf2', 'idf4', 'beta2'], PRAYF = [...RELF, 'girl1', 'girl2', 'girl3'], DANCE = L_('breslov1 breslov2 breslov3 dati3 dati4 dati5 dati6 idf2 haredi2 kid1');
export const kin = o => o.ring ? [DANCE, []] : /^(pray|bow)$/.test(o.clip) ? [o.av.sx === 'f' ? PRAYF : PRAYM, []] : o.in && !o.wk ? [L_('local1 local3 local4 local5 sell1 sell2 arab2 arab3 arab5'), []] : KIN[o.av.id];
/**
 * Стоящие и сидящие: каждому подбирается фигура, ближайший двойник которой дальше всего. ok(o, av) запрещает неуместных.
 * Возвращает детей, которым замены не нашлось: их лучше убрать.
 */
export function* spread(S, byId, ok, r, R = 30) {
  const g = new Map(), key = (x, z) => Math.floor(x / R) * 65536 + Math.floor(z / R); for (const o of S) { const k = key(o.x, o.z); g.has(k) ? g.get(k).push(o) : g.set(k, [o]) } const near = new Map();
  const scan = o => { near.clear(); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of g.get(key(o.x + i * R, o.z + j * R)) || []) if (q !== o) { const d = Math.hypot(q.x - o.x, q.z - o.z); if (d < (near.get(q.av) ?? R)) near.set(q.av, d) } };
  const lone = [], put = new Map(); for (let n = 0; n < 4; n++) for (const o of S) {
    yield;     if (o.ins || o.fix) continue; const K = kin(o); if (!K) continue; scan(o); const d0 = ok(o, o.av) ? near.get(o.av) ?? R : -99; if (d0 >= R) { if (n === 3) put.set(o, R); continue } let b = d0 + 1, v = null;
    K.forEach((l, e) => { for (const id of l) { const a = byId[id]; if (!a || a === o.av || !ok(o, a)) continue; const q = (near.get(a) ?? R) - e * 9 + r() * .8; if (q > b) { b = q; v = a } } }); if (v) o.av = v; if (n === 3) { const d = near.get(o.av) ?? R; put.set(o, d); if (d < 6 && KIDS.includes(o.av.id) && /^(idle|talk)$/.test(o.clip) && !o.pic) { lone.push(o); const k = g.get(key(o.x, o.z)); k.splice(k.indexOf(o), 1) } }
  }
  // двойники, которых не развести: другой цвет одежды, бороды и рост
  for (const [o, d] of put) if (d < 16) { const T = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of g.get(key(o.x + i * R, o.z + j * R)) || []) if (q !== o && q.av === o.av && Math.hypot(q.x - o.x, q.z - o.z) < 16) T.push(q.t); let b = -1, t = o.t; for (let i = 0; i < 10; i++) { const c = r(), e = Math.min(...T.map(q => unlike(c, q))); if (e > b) { b = e; t = c } } o.t = t }
  return lone
}
const fr = v => v - Math.floor(v);
/** Насколько по-разному выглядят два человека одной модели (числа те же, что в шейдере people.js). */
export const unlike = (a, b) => { let s = 0; for (const k of [13, 29, 37, 53]) s += Math.min(.4, Math.abs(fr(a * k) - fr(b * k))); return s };
/** Сколько перекраски выдержит одежда: [ткань и кожа, волосы и борода]. Форма, облачения и чёрно-белая одежда не перекрашиваются. */
export const vary = id => [plain(id) || /^(idf|tallit|haredi|rabbi|habad|breslov|sell)/.test(id) ? 0 : /^yem/.test(id) ? .3 : /^(mom|boy|arab)/.test(id) ? .6 : 1, /^(haredi|habad|breslov|dati|local|tour[123])/.test(id) ? 1 : 0];
