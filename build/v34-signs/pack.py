# set.json -> js/signart.js (низ файла) и места запрета стоянки для поребриков
import json,random,os
from boards import T
j=json.load(open('set.json'));rnd=random.Random(5)
O=['stop','yield','wtram','bump','kids','narrow','twoway','lights','cross','oneway','park','deadend','tram','dis','noentry','closed']
P=[]
for p in j['POST']:
    s=[k for k in p['s'] if not k.startswith('num') and not(k=='park' and p['c'] in(2,3)) and not(k=='nopark' and p['c']==1)]
    if not s: continue
    if 'noentry' in s and 'cross' in s: s.sort(key=lambda k:k!='cross')
    else: s.sort(key=lambda k:O.index(k) if k in O else 99)
    if len(s)>1 and any(k in s for k in ('wtram','cross','stop','yield')): s=[k for k in s if k not in('dis','park')] or s
    s=s[:3];o=[]
    for k in s:
        o.append(k)
        if k=='dis': o+=[q for q in p['s'] if q.startswith('num')]
        if k=='wtram' and len(s)<3:o.append('both')
        if k=='park' and len(s)==1:o.append('pay')
        if k=='closed' and len(s)<3:o.append('perm')
        if k=='nopark' and len(s)==1 and rnd.random()<.38:o.append(rnd.choice(['load','load','perm']))
    P.append([round(p['x'],2),round(p['z'],2),round(p['f']),' '.join(o)])
R={};rows=[]
def row(k,c,d):
    t=T[k];q=[c,d,*t[:3]]+([t[3]] if len(t)>3 else [])
    key=json.dumps(q)
    if key not in R:R[key]=len(rows);rows.append(q)
    return R[key]
B=[]
for b in j['BRD']:
    r=[]
    for q in b['r'].split(','):
        k,d=q.split(' ')
        if b['k']=='g': r.append(row(k,'b' if k in('telaviv','adumim') else 'g',d))
        elif b['k']=='a': r.append(row(k[1:],k[0],d))
        else: r.append(row(k,'k',d))
    B.append([round(b['x'],2),round(b['z'],2),round(b['f']),b['k'],r]+([1] if b['p'] else []))
# таблички остановок: улица, код, маршруты
RT=['7','13','22','32','51','71','74'];S=[]
for i,b in enumerate([b for b in j['BUS'] if b['c'] in(0,3)]):
    n=b['n'];
    for q in('רחוב ','שדרות ','דרך '): n=n.replace(q,'') if len(n)>16 else n
    if not any('\u0590'<c<'\u05ff' for c in n): n='ירושלים'
    k=rnd.sample(RT,rnd.choice([2,3,4,4]));k.sort(key=int)
    S.append([round(b['x'],2),round(b['z'],2),round(b['f']),n,str(1000+(i*37)%890),k])
d=lambda v:json.dumps(v,ensure_ascii=False,separators=(',',':'))
J='/home/user/w/game/js/signart.js';M='// ==== Места знаков (данные) ====\n';art=open(J).read().split(M)[0]
open(J,'w').write(art+M+'// Собрано build/v34-signs (settle.js, pack.py). Правки вручную сотрёт пересборка.\n// Столбы: x, z, куда смотрит (румб), знаки сверху вниз.\nexport const POSTS = '+d(P).replace('],[','],\n[')+';\n// Строки щитов: цвет, стрелка, иврит, арабский, английский, значок.\nexport const ROWS = '+d(rows).replace('],[','],\n[')+';\n// Щиты: x, z, румб, вид, строки, знак стоянки сверху.\nexport const BOARDS = '+d(B).replace('],[','],\n[')+';\n// Остановки: x, z, румб, название, код, маршруты.\nexport const STOPS = '+d(S)+';\n// Стоп-линии: концы и вид (1 сплошная, 0 прерывистая).\nexport const LINES = '+d(j['LN'])+';\n// Запрещённые повороты [с ребра, на ребро] и рёбра со знаком «Стоп» (ребро*2 + 1, если по ходу ребра).\nexport const BANS = '+d(j['bans'])+';\nexport const HALTS = '+d([int(h) for h in j['halts']])+';\n')
C='/mnt/project-files/jerusalem-walk/build/v34-curb/in/';os.makedirs(C,exist_ok=True)
json.dump([[p[0],p[1],k,p[2]] for p in P for k in p[3].split() if k in('nopark','nostop')],open(C+'noparking.json','w'))
print(len(P),len(rows),len(B),len(S),os.path.getsize(J),sorted({s[3] for s in S})[:80])
