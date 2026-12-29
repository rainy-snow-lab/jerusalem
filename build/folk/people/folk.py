import json
S=[];X,Z=566,8
def row(n,I,clip,h,d,y=1.0,sp=.95,ph=.2):
    js="(()=>{const P=G.PP,I=%s;P.people.length=0;P.pr=[];P.stat=I.map((id,i)=>({x:%f+(i-%f)*%f,z:%f,h:%f,av:P.byId[id],clip:'%s',v:.0001,ph:%f,shoot:1,t:.11+i*.27,sc:1}))})()"%(json.dumps(I),X,(len(I)-1)/2,sp,Z,h,clip,ph)
    S.append(dict(n=n,x=X,z=Z+3,yaw=0,t=1,js=js,at=[X,y+.25,Z+d],to=[X,y,Z],rel=1))
A=['franc1','greek1','armen1','ethio1','nun1','beta1','beta2'];B=['old1','old2','mag1','mag2','cour1','sell1','sell2'];C=['arab4','arab5','pil1','pil2','gid1']
import sys
row('1',A,'walk',.35,5.2);row('2',B,'walk',.35,5.2);row('3',C,'walk',.35,5.2);row('4',A,'talk',.35,5.2);row('5',A,'idle',3.5,5.2);row('6',['old1','old2','beta1','mag1','beta2'],'sit',.5,4.2)
json.dump(S[:3],open('a.json','w'));json.dump(S[3:],open('b.json','w'))
def pl(n,x,z,yaw,**k):return dict(n=n,x=x,z=z,yaw=yaw,t=30,**k)
json.dump([pl('g1',186,-150,0),pl('g2',-40,20,2.4)],open('c.json','w'));json.dump([pl('m1',-1411,-880,0),pl('k1',560,10,-1.57)],open('d.json','w'))
