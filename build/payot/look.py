import json
S=[];X,Z=566,8
def row(n,I,h,d=.95,y=1.62,sp=.36):
    js="(()=>{const P=G.PP,I=%s;P.people.length=0;P.pr=[];P.stat=I.map(([id,t],i)=>({x:%f+(i-%f)*%f,z:%f,h:%f,av:P.byId[id],clip:'idle',ph:.1,t,sc:/boy/.test(id)?1.27:1}))})()"%(json.dumps(I),X,(len(I)-1)/2,sp,Z,h)
    S.append(dict(n=n,x=X,z=Z+3,yaw=0,t=1,js=js,at=[X,y,Z+d],to=[X,y,Z],rel=1))
# t=0 с пейсами (если доля больше 0), t=.055 -> .935 без
for h,q in((.6,'a'),(1.2,'b')):
    row('1'+q,[['haredi1',0],['haredi1',.055],['haredi2',0],['haredi2',.055]],h)
row('2a',[['rabbi1',.055],['rabbi3',0],['rabbi3',.055],['boy1',0]],.7)
row('3a',[['dati4',0],['dati5',0],['breslov1',.055],['rabbi2',.055]],.7)
json.dump(S,open('s.json','w'))
