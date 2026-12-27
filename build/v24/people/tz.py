import json,sys
# tz.py out ids clip ph dist y  sp  rots...
out,ids,clip,ph,d,y=sys.argv[1],sys.argv[2].split(','),sys.argv[3],float(sys.argv[4]),float(sys.argv[5]),float(sys.argv[6]);rots=[float(r) for r in sys.argv[7].split(',')]
S=[];X,Z=566,8;sp=float(sys.argv[8]) if len(sys.argv)>8 else .72
for k,r in enumerate(rots):
    js="(()=>{const P=G.PP,I=%s;P.people.length=0;P.pr=[];P.stat=I.map((id,i)=>({x:%f+(i-%f)*%f,z:%f,h:%f,av:P.byId[id],clip:/tallit/.test(id)?'pray':'%s',v:0.0001,ph:%f,shoot:1,t:.11+i*.27,sc:1}))})()"%(json.dumps(ids),X,(len(ids)-1)/2,sp,Z,r,clip,ph)
    S.append(dict(n='z%d'%k,x=X,z=Z+3,yaw=0,t=1,js=js,at=[X,y,Z+d],to=[X,y-.1,Z],rel=1))
json.dump(S,open(out,'w'))
