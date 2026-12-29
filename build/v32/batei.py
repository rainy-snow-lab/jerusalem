# Площадь Батей-Махсе: fill.json + правки -> fill2.json. Запускать после layout.py и до pack.py
import json,os,math,sys
H=os.path.dirname(os.path.abspath(__file__));IN=os.path.join(H,'..');sys.path.insert(0,H)
from osm import L,nm
import shapely.geometry as G
f=json.load(open(H+'/fill.json'));B=dict(json.load(open(IN+'/t/bb.json'))['b'])
sq=[r['g'] for r in L('land_use') if nm(r)=='כיכר בתי מחסה'][0].buffer(.25,join_style=2)
# дома, которые заходят на площадь: контур без неё; прежние рёбра сохраняют вид, новые смотрят на площадь
cut=[]
for i in(2018,2019,2312,2313,4051):
    r=B[i][8];fl=B[i][9];P=[(r[j]/10,r[j+1]/10) for j in range(0,len(r),2)];n=len(P);p=G.Polygon(P);p=p if p.is_valid else p.buffer(0)
    q=p.difference(sq);q=max(getattr(q,'geoms',[q]),key=lambda t:t.area).buffer(-.35,join_style=2).buffer(.35,join_style=2);q=max(getattr(q,'geoms',[q]),key=lambda t:t.area).simplify(.12)
    c=list(q.exterior.coords)[:-1];A=lambda c:sum(c[k][0]*c[(k+1)%len(c)][1]-c[(k+1)%len(c)][0]*c[k][1] for k in range(len(c)))
    if A(c)*A(P)<0: c=c[::-1]
    F=''
    for k in range(len(c)):
        a,b=c[k],c[(k+1)%len(c)];m=G.Point((a[0]+b[0])/2,(a[1]+b[1])/2);d=[(G.LineString([P[j],P[(j+1)%n]]).distance(m),fl[j]) for j in range(n)];d=min(d);F+=d[1] if d[0]<.3 else '1'
    cut.append([i,len(r),[round(v*10) for t in c for v in t],F]);print(i,round(p.area),'->',round(q.area),F)
f['open']=dict(area=[round(v,1) for t in list(sq.simplify(.2).exterior.coords)[:-1] for v in t],cut=cut,gone=[[5544,len(B[5544][8])],[5552,len(B[5552][8])]],wall=[[418.7,273.4],[419.8,269.6]],lamps=[[427.5,241.2,0,1],[452.2,247.5,2.2,1],[424.5,264.5,1.2,1],[415.5,279,.6,1]])
I=f['items'];at=lambda t,x,z,a=0,s=None:I.append([t,x,z,a]+([s] if s is not None else []))
at('arcade',413.0,255.6,math.pi/2,[25.2,7]);at('ionic',430.5,250.2,.3);at('capital',434.2,251.8,.9);at('verse',425.4,241.6,0);at('well',423.6,259.2,.4)
for x,z,a in((436.6,245.6,2.6),(440.9,246.3,-2.4),(436.3,256.6,2.8),(444.4,256.0,-2.7),(447.2,242.6,2.9),(422.2,246.6,-1.4),(420.6,279.6,2.4)): at('bench',x,z,a);f['sits'].append([x,z,a,.4])
for x,z in((428.6,257.4),(449.9,250.6)): at('bin',x,z)
f['folk']+=[['kids',431.5,262.2,1.9,4.2],['kids',442.6,250.3,.5,3.6],['kids',418.4,253.6,.2,4]]
json.dump(f,open(H+'/fill2.json','w'),separators=(',',':'))
