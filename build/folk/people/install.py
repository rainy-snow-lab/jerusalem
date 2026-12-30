"""Ставит собранных жителей в каталог игры, не трогая чужие правки: python3 install.py откуда(game) куда(game)
Дописывает фигуры в people.json, копирует модели и js/folk.js, подключает его (wire.py), дополняет js/files.js."""
import sys,json,os,shutil,subprocess
A,B=sys.argv[1],sys.argv[2];H=os.path.dirname(os.path.abspath(__file__))
src=json.load(open(A+'/people/people.json'));I='franc1 greek1 armen1 ethio1 nun1 beta1 beta2 old1 old2 mag1 mag2 cour1 sell1 sell2 arab4 arab5 pil1 pil2 gid1 yem1 yem2 arab1'.split()
NOM=('mag2','sell2','pil1','arab4') # не грузятся на телефон, см. FOLK_SUB
d=json.load(open(B+'/people/people.json'));assert d['joints']==src['joints'];M={a['id']:a for a in src['avatars']}
d['avatars']=[a for a in d['avatars'] if a['id'] not in I]+[M[i] for i in I];open(B+'/people/people.json','w').write(json.dumps(d,separators=(',',':'),ensure_ascii=False))
F={'m':[],'d':[]}
for i in I:
    for s in('.z.json','.webp','_m.webp','_n.webp'):shutil.copyfile(f'{A}/people/{i}{s}',f'{B}/people/{i}{s}')
    F['d']+=[i+'.z.json',i+'.webp',i+'_n.webp']
    if i not in NOM:F['m']+=[i+'.z.json',i+'_m.webp']
# js/folk.js здесь не копируется: в игре он новее, чем в каталоге сборки
subprocess.check_call([sys.executable,H+'/wire.py',B])
t=open(B+'/js/files.js').read();k=t.index('{',t.index('FILES ='));L=json.loads(t[k:].rstrip().rstrip(';'));z=lambda p:os.path.getsize(B+'/'+p)
for m in L:
    mine={'people/'+n for n in F[m]};L[m]=[[p,z(p) if p in('people/people.json',) else n] for p,n in L[m] if p not in mine]+[['people/'+n,z('people/'+n)] for n in F[m]];print(m,len(L[m]),round(sum(n for _,n in L[m])/1e6,1),'МБ')
open(B+'/js/files.js','w').write(t[:k]+json.dumps(L,separators=(',',':'),ensure_ascii=False).replace('],[','],\n[')+';\n')
