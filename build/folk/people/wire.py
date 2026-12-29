"""Подключает js/folk.js к people.js и tram.js (точечные замены, чтобы не затереть чужие правки): python3 wire.py каталог_игры"""
import sys
G=sys.argv[1]+'/js/'
def R(s,a,b):
    assert s.count(a)==1,(s.count(a),a[:90]);return s.replace(a,b)
p=G+'people.js';s=open(p).read()
if 'folk.js' not in s:
    s=R(s,"import { groupPeople, spinRing } from './groups.js';","import { groupPeople, spinRing } from './groups.js';\nimport { extend, placeFolk, isFolk, plain, FOLK_SUB } from './folk.js';")
    s=R(s,"list.filter((_, i) => i % 5 !== 4 || ","list.filter((_, i) => i % 5 !== 4 || isFolk(_.id) || ")
    s=R(s,"filter(a => !/^(breslov2|dati6|habad2)$/.test(a.id))","filter(a => !/^(breslov2|dati6|habad2)$/.test(a.id) && !FOLK_SUB[a.id])")
    s=R(s,"/idf/.test(a.id) ? .06 : .45","/idf/.test(a.id) || plain(a.id) ? .06 : .45")
    s=R(s,"const role = (k, R, used)","extend(MIX, ROLE, TRP);\nconst role = (k, R, used)")
    s=R(s,"const a = P.byId[l[R() * l.length | 0]]; if (a && !used","const n = l[R() * l.length | 0], a = P.byId[n] || P.byId[FOLK_SUB[n]]; if (a && !used")
    s=R(s,"const SUB = { ","const SUB = { ...FOLK_SUB, ")
    s=R(s,"P.byId[id] || P.av[R() * P.av.length | 0];","known(id, rg);")
    s=R(s,"function spawn(a, p, first)","/** Кого нет на телефоне, того заменяет другой прохожий этого же района. */\nconst known = (id, rg) => { let v = P.byId[id] || P.byId[SUB[id]]; for (let i = 0; i < 12 && !v; i++) v = P.byId[MIX[rg][R() * MIX[rg].length | 0]]; return v || P.av[0] };\nfunction spawn(a, p, first)")
    s=R(s,"/rabbi/.test(id) ? .72 :","/rabbi|^old/.test(id) ? .72 : /cour/.test(id) ? 1.55 :")
    s=R(s,"a.av.w === 'rabbi' ? 'old' : 'walk'","/rabbi|old/.test(a.av.w) ? 'old' : 'walk'")
    s=R(s,"  // никто не стоит на рельсах и внутри столиков","  placeFolk(P, add, along, rng(31));\n  // никто не стоит на рельсах и внутри столиков")
    open(p,'w').write(s)
p=G+'tram.js';s=open(p).read()
if 'folk.js' not in s:
    import re
    m=re.search(r"const SIT = (\[[^\]]*\]|'[^']*'\.split\(' '\))",s);assert m,'SIT'
    s=s.replace(m[0],"const SIT = ["+"..."+m[1]+", ...RIDE]");i=s.index("import ");s=s[:i]+"import { RIDE } from './folk.js';\n"+s[i:];open(p,'w').write(s)
print('ok')
