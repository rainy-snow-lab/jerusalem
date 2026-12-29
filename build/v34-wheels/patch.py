"""Правки игры для колёс и водителей: python3 patch.py каталог_игры. Второй раз ничего не меняет."""
import sys,shutil,os
G=sys.argv[1]+'/js/';H=os.path.dirname(os.path.abspath(__file__));shutil.copyfile(H+'/js/rider.js',G+'rider.js')
E=[('veh.js',"if(awh.x>0.){ transformed.yz=rot2(transformed.yz-awh,-ist.x)+awh; if(ist.y","if(awh.x<-50.){ if(ist.w>.5) transformed=vec3(0.,.3,0.); } else if(awh.x!=0.){ vec2 ax=vec2(abs(awh.x),awh.y); if(awh.x>0.) transformed.yz=rot2(transformed.yz-ax,WA)+ax; if(ist.y"),
('veh.js',"if(awh.x>0.) objectNormal.yz=rot2(objectNormal.yz,-ist.x);","if(awh.x>0.) objectNormal.yz=rot2(objectNormal.yz,WA);"),
('veh.js',"const VP = `attribute vec4 acol;","// Вершина колеса: awh.x > 0 крутится вокруг оси на высоте awh.x; awh.x < 0 суппорт, поворачивает с колесом, но не крутится; -100 подножка, на ходу убрана (build/v34-wheels).\n// Угол WA: ist.x, а у колясок (ist.z < 0) пройденный путь, делённый на радиус своего колеса.\nconst VP = `#define WA (ist.z<0.?ist.x/awh.x:ist.x)\nattribute vec4 acol;"),
('veh.js',"[вид, x, z, угол, цвет]","[вид, x, z, угол, цвет, пройденный путь]"),
('people.js',"const mkPram = R => {","/** Сколько коляска прокатилась вперёд (назад — меньше нуля): по этому пути крутятся колёса. */\nconst roll = (q, x, z, h) => { const d = q.x === undefined ? 0 : (x - q.x) * Math.sin(h) + (z - q.z) * Math.cos(h); q.x = x; q.z = z; return q.run = ((q.run || 0) + (Math.abs(d) < 1 ? d : 0)) % 1000 };\nconst mkPram = R => {"),
('people.js',"prams.push([m.pram.k, m.x + (m.qx || 0) + Math.sin(m.h) * d, m.z + (m.qz || 0) + Math.cos(m.h) * d, m.h, m.pram.c]) }","const x = m.x + (m.qx || 0) + Math.sin(m.h) * d, z = m.z + (m.qz || 0) + Math.cos(m.h) * d; prams.push([m.pram.k, x, z, m.h, m.pram.c, roll(m.pram, x, z, m.h)]) }"),
('people.js',"P.av.push({ ...a, book:","P.av.push({ ...a, bones: B, book:"),
('veh.js',"[[1, -.0875, .0875, .47, .647, -.80, -1]]","[[1, -.0775, .0975, .325, .502, -.872, -1]]"),
('traffic.js',"import { putVeh,","import { beginRiders, putRider, endRiders } from './rider.js';\nimport { putVeh,"),
('traffic.js',"ST[0] = ST[1] = ST[2] = ST[3] = 0; for (const q of prams) if (vis(q[1], q[2], 1)) putVeh(","ST[0] = ST[1] = ST[2] = ST[3] = 0; ST[2] = -1; for (const q of prams) if (vis(q[1], q[2], 1)) putVeh("),
('traffic.js',"Math.hypot(q[1] - pl.x, q[2] - pl.z) * 1.4, q[4], ST);","Math.hypot(q[1] - pl.x, q[2] - pl.z) * 1.4, q[4], (ST[0] = q[5] || 0, ST)); ST[0] = ST[2] = 0;"),
('traffic.js',"  beginVeh(); const cd","  beginVeh(); beginRiders(); const cd"),
('traffic.js',"Math.hypot(c.x - pl.x, c.z - pl.z), c.c, ST, c.pl);\n    if (c.k === 'bus2')","Math.hypot(c.x - pl.x, c.z - pl.z), c.c, ST, c.pl); if (c.k === 'vespa') putRider(c, M, Math.hypot(c.x - pl.x, c.z - pl.z), performance.now() / 1000);\n    if (c.k === 'bus2')"),
('traffic.js',"drawTrams(pl, vis); endVeh();","drawTrams(pl, vis); endVeh(); endRiders();")]
for f,a,b in E:
    t=open(G+f,encoding='utf8').read()
    if b in t:continue
    assert t.count(a)==1,(f,t.count(a),a[:80]);open(G+f,'w',encoding='utf8').write(t.replace(a,b))
print('правки на месте')
