// Жители, без которых Иерусалим не Иерусалим: духовенство, паломники с гидом, эфиопские евреи, старики, пограничники, курьеры, продавцы рынка.
// Модели собирает build/folk/people. Здесь только то, кто где бывает.
import { D, Q } from './core.js';
import { collide } from './city.js';
/** Кого добавить к прохожим каждого района (people.js, MIX). Чаще назван, чаще встречается. */
const ADD = {
  jaffa: 'old1 old2 old1 old2 beta2 beta1 beta2 cour1 cour1 mag1',
  old: 'greek1 franc1 armen1 arab4 arab4 arab5 arab5 mag1 mag2 old1',
  jq: 'old1 old2 beta1 beta2 mag2',
  kotel: 'beta1 beta2 old1 old2 mag1 mag2',
  chr: 'greek1 greek1 franc1 franc1 armen1 armen1 ethio1 nun1 nun1 pil1 pil2 arab4 arab5 mag1 mag2'
};
const CLERGY = ['franc1', 'greek1', 'armen1', 'ethio1', 'nun1'], NEW = [...CLERGY, 'beta1', 'beta2', 'old1', 'old2', 'mag1', 'mag2', 'cour1', 'sell1', 'sell2', 'arab4', 'arab5', 'pil1', 'pil2', 'gid1'];
export const isFolk = id => NEW.includes(id);
/** На телефон грузим не всех; кем заменить остальных. */
export const FOLK_SUB = { mag2: 'mag1', sell2: 'sell1', pil1: 'pil2' };
/** Одежда, которую нельзя перекрашивать от человека к человеку: облачение, форма, фирменные куртки, белое платье. */
export const plain = id => isFolk(id) && !/^(old|beta2|arab|sell)/.test(id);
export const RIDE = ['old1', 'old2', 'beta1', 'beta2', 'mag1', 'mag2'];
export function extend(MIX, ROLE, TRP) {
  for (const k in ADD) MIX[k].push(...ADD[k].split(' '));
  ROLE.pil = ['pil1', 'pil2']; ROLE.gid = ['gid1']; ROLE.monk = CLERGY.slice(0, 4); ROLE.nun = ['nun1'];
  const g = [['gid', 0, 1.5, 'walk'], ['pil', -.5, .5, 'walk'], ['pil', .45, .4, 'walk'], ['trip', -.1, -.5, 'walk'], ['pil', .6, -.8, 'walk'], ['pil', -.65, -.9, 'walk']];
  TRP.push(g, g.slice(0, 4), [['monk', -.4, 0, 'walk'], ['monk', .4, .08, 'walk']], [['nun', -.38, 0, 'walk'], ['nun', .38, .1, 'walk']]);
}
/** Стоящие и сидящие: часть прежних людей заменяется, добавляются только священники у храма и продавцы у прилавков. */
export function placeFolk(P, add, along, r) {
  const S = P.stat, B = id => P.byId[id] || P.byId[FOLK_SUB[id]], put = (o, id) => { const v = B(id); if (v) o.av = v }, at = (x, z, d, f) => S.filter(o => Math.hypot(o.x - x, o.z - z) < d && f.test(o.av.id));
  for (const [x, z] of [[-36, 3], [545, -6], [310, -9]]) at(x, z, 1.2, /^idf/).forEach((o, i) => put(o, i ? 'mag2' : 'mag1'));
  // группа паломников в жёлтых кепках и гид с флажком у храма
  for (const [x, z] of [[191, -152], [188, -165]]) at(x, z, 1.6, /./).forEach((o, i) => { put(o, i ? 'pil' + (1 + i % 2) : 'gid1'); if (!i) o.clip = 'talk' });
  add(187.6, -159.4, 1.1, 'greek1', 'talk'); add(188.5, -159, -2.0, 'franc1', 'idle'); add(192.2, -160.4, -.7, 'armen1', 'idle'); add(191.5, -159.6, 2.4, 'ethio1', 'talk'); add(186, -153.6, 3.0, 'nun1', 'idle');
  for (const o of S) {
    const id = o.av.id, q = r(); if (o.ring || o.ins) continue;
    if (o.clip === 'sit') { if (/^(rabbi|local)/.test(id) && q < .38) put(o, q < .2 ? 'old1' : 'old2') }
    else if (/^(pray|bow)$/.test(o.clip)) { if (/^dati[13]$/.test(id) && q < .3) put(o, 'beta2'); else if (id === 'fem2' && q < .5) put(o, 'beta1') }
  }
  const T = {}; for (const e of D.city.edges) if (!e[4] && /pedestrian|footway|living/.test(e[2]) && Math.abs(e[6][0] + 1432) < 45 && Math.abs(e[6][1] + 900) < 105 && e[3] > 1.2) for (let s = 3 + r() * 8, k = r() * 2 | 0; s < e.len; s += (Q.mobile ? 30 : 22) + r() * 12) { along(e, s, T); const sd = ++k & 1 ? 1 : -1, o = e[3] * .5 + .15, q = { x: T.x - T.dz * o * sd, z: T.z + T.dx * o * sd }; collide(q, 1.45); /* перед прилавком, а не в стене */ if (Math.hypot(q.x - T.x, q.z - T.z) > e[3]) continue; add(q.x, q.z, Math.atan2(T.dz * sd, -T.dx * sd) + (r() - .5) * .7, r() < .5 ? 'sell1' : 'sell2', r() < .6 ? 'talk' : 'idle') }
}
