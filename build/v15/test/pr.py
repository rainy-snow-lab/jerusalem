import json
X,Z=566,8
def row(n,id,clip,phs,yaw,L=3.4):
    js="(()=>{const P=G.PP,I=%s;P.people.length=0;P.pr=[];P.stat=I.map((q,i)=>({x:%f+(i-%f)*1.15,z:%f,h:%f,av:P.byId['%s'],clip:'%s',ph:q,v:1e-9,t:.4,sc:1}))})()"%(json.dumps(phs),X,(len(phs)-1)/2,Z,yaw,id,clip)
    return dict(n=n,x=X,z=Z+3,yaw=0,t=1,js=js,at=[X,1.1,Z+4.2],to=[X,.95,Z],rel=1)
a=[0,.17,.34,.5];b=[.1,.68,.74,.8,.92]
S=[]
for id in ['haredi1','tallit','tallit2','mom1','rabbi2','idf2']:
    S+=[row(id+'_p',id,'pray',a,1.57)]+[row(id+'_b',id,'bow',b,1.57)]
json.dump(S,open('/tmp/pr.json','w'))
