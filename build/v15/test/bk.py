import json,sys
X,Z=566,8
D=[('haredi1','pray',.1,1.9),('mom1','pray',.4,1.9),('boy1','pray',.1,1.9),('tallit','pray',.1,1.9)] if len(sys.argv)<2 else eval(sys.argv[1])
def S(n,cam):
    js="(()=>{const P=G.PP,I=%s;P.people.length=0;P.pr=[];P.stat=I.map((q,i)=>({x:%f+(i-%f)*.95,z:%f,h:q[3],av:P.byId[q[0]],clip:q[1],ph:q[2],v:1e-9,t:.1+i*.23,sc:1}))})()"%(json.dumps(D),X,(len(D)-1)/2,Z)
    return dict(n=n,x=X,z=Z+2,yaw=0,t=1,js=js,at=[X+cam[0],cam[1],Z+cam[2]],to=[X+cam[0]*.6,1.2,Z],rel=1)
json.dump([S('a',(0,1.5,2.5)),S('b',(0,2.3,-1.3))],open('/tmp/bk.json','w'))
