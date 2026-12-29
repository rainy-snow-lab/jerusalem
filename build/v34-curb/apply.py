"""Подключает поребрики к игре: python3 apply.py каталог_игры. Правит core, city, main, traffic; повторный запуск ничего не портит."""
import sys
R=sys.argv[1]+'/js/'
E=[('core.js',"T[k + W + 1] * a) * b;","T[k + W + 1] * a) * b + (D.lift ? D.lift(x, z) : 0);"),
('city.js',"  for (let j = 0; j < H - 1; j += T) for (let i = 0; i < W - 1; i += T) {\n","  D.gndMat = mat; const up = D.lift; D.lift = null; // подъём тротуара кладёт curb.js\n  for (let j = 0; j < H - 1; j += T) for (let i = 0; i < W - 1; i += T) {\n"),
('city.js',"m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m)\n  }\n}","m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m)\n  } D.lift = up\n}"),
('city.js',"c=mix(c,vec3(.55,.53,.49)*(.9+.2*step(.5,fract((P.x+P.y)*.7))),curb*.9);","curb*=smoothstep(${Q.mobile ? '45.,65.' : '125.,150.'},gd); /* вблизи камень настоящий, js/curb.js */ c=mix(c,vec3(.55,.53,.49)*(.9+.2*step(.5,fract((P.x+P.y)*.7))),curb*.9);"),
('main.js',"import { buildStreet, streetNear } from './street.js';","import { buildStreet, streetNear as streetN } from './street.js';\nimport { loadCurb, initCurb, curbNear } from './curb.js';\nconst streetNear = (p, all) => { const a = curbNear(p, all); return streetN(p, all) || a };"),
('main.js',"loadFill(),","loadFill(), loadCurb(),"),
('main.js',"tuneFill(); buildTerrain();","tuneFill(); initCurb(); buildTerrain();"),
('traffic.js',"walkAt(e, s, o); const sd = r() < .7 ? 1 : -1, w = e[3] - .1,","walkAt(e, s, o); let sd = r() < .7 ? 1 : -1; const w = e[3] - .1, bad = v => curbAt(o.x - o.dz * w * v, o.z + o.dx * w * v, -o.dz * v, o.dx * v) > 1; if (bad(sd)) sd = bad(-sd) ? 0 : -sd; /* у красно-белого и красно-жёлтого поребрика не стоят */ const"),
('traffic.js',"if (q < .34) continue; if (q < .42)","if (q < .34 || !sd) continue; if (q < .42)"),
('traffic.js',"import { boxHit, inside } from './city.js';","import { boxHit, inside } from './city.js';\nimport { curbAt } from './curb.js';"),
('traffic.js',"export const moving = cars","/** Стоящая машина: колёса на тротуаре выше, чем на дороге. */\nconst stand = p => { const sx = Math.sin(p.h), sz = Math.cos(p.h), l = p.l, b = p.k === 'vespa' || p.k === 'bike' ? 0 : .72, y = (f, s) => gy(p.x + sx * f + sz * s, p.z + sz * f - sx * s); if (!b) return pose(p.x, p.z, p.h, l); const a = y(l, b), c = y(l, -b), d = y(-l, b), e = y(-l, -b); eu.set(-Math.atan2(a + c - d - e, 4 * l), p.h, Math.atan2(a + d - c - e, 4 * b)); return M.compose(pv.set(p.x, (a + c + d + e) / 4 + .015, p.z), qt.setFromEuler(eu), one) };\nexport const moving = cars"),
('traffic.js',"p.m = pose(p.x, p.z, p.h, p.l).clone()","p.m = stand(p).clone()")]
T={f:open(R+f).read() for f in {e[0] for e in E}};bad=0
for f,a,b in E:
  if b in T[f]:print('уже есть',f);continue
  if T[f].count(a)!=1:print('НЕ НАЙДЕНО',f,a[:60]);bad=1;continue
  T[f]=T[f].replace(a,b)
if bad:sys.exit(1)
for f,t in T.items():open(R+f,'w').write(t)
