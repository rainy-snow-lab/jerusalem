# look15.py out.json <скольковряд> <расстояние> <высота> ids...
import json,sys
o,n,d,y,ids=sys.argv[1],int(sys.argv[2]),float(sys.argv[3]),float(sys.argv[4]),sys.argv[5:]
S=[];X,Z=566,8
for k in range(0,len(ids),n):
    g=ids[k:k+n];sp=.62 if d<2 else .85
    js="(()=>{const P=G.PP,I=%s;P.people.length=0;P.pr=[];P.stat=I.map((id,i)=>({x:%f+(i-%f)*%f,z:%f,h:%f,av:P.byId[id],clip:/tallit/.test(id)?'pray':'idle',ph:.1,t:0,sc:1}))})()"%(json.dumps(g),X,(len(g)-1)/2,sp,Z,.35)
    S.append(dict(n='p%d'%(k//n),x=X,z=Z+3,yaw=0,t=1,js=js,at=[X,y,Z+d],to=[X,y,Z],rel=1))
json.dump(S,open(o,'w'));print(len(S))
