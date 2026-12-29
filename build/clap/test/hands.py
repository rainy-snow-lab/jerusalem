# Ряд людей вблизи с хлопком clap или clap2 в момент удара (2.375) и раскрытия (1.9): python3 hands.py out.json clap 0,60 id,id
import json,sys
o,k,rots,ids=sys.argv[1:5];ids=ids.split(',');S=[];X,Z=566,8
for u in(2.375,1.9):
  for r in rots.split(','):
    js="(()=>{const P=G.PP,I=%s;P.people.length=0;P.pr=[];P.stat=I.map((id,i)=>({x:%f+(i-%f)*.62,z:%f,h:%f,av:P.byId[id],clip:'idle',fan:{u:%f},cp:{k:'%s',s:0,p:1,e:9},ph:0,t:.11+i*.27,sc:1}))})()"%(json.dumps(ids),X,(len(ids)-1)/2,Z,float(r)/57.3,u,k)
    S.append(dict(n=f'{k}{u}_{r}',x=X,z=Z+3,yaw=0,t=1,js=js,at=[X,1.3,Z+2.0],to=[X,1.2,Z],rel=1))
json.dump(S,open(o,'w'))
