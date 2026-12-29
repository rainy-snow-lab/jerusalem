import json
S=[];X,Z=-822,-148
def row(n,I,h,d=2.6,y=.9,sp=1.0,ty=.35,ph=.1):
    js="(()=>{const P=G.PP,I=%s;P.people.length=0;P.pr=[];P.stat.length=0;P.stat.push(...I.map(([id,c],i)=>({x:%f+(i-%f)*%f,z:%f,h:%f,av:P.byId[id],clip:c,ph:%f,v:.0001,t:.3+i*.1,y:G.gy(%f+(i-%f)*%f,%f)+.02,sc:/boy|girl|kid/.test(id)?.8:1})))})()"%(json.dumps(I),X,(len(I)-1)/2,sp,Z,h,ph,X,(len(I)-1)/2,sp,Z)
    S.append(dict(n=n,x=X,z=Z+3,yaw=0,t=1,js=js,at=[X,y,Z+d],to=[X,ty,Z],rel=1))
A=[['local1','pic1'],['dati4','pic1e'],['local4','pic2'],['fem1','pic1'],['fem3','pic2']]
B=[['mom1','pic4'],['girl1','pic4'],['fem2','pic4'],['boy1','pic1'],['haredi1','pic1']]
row('a',A,.4,sp=1.05);row('b',B,.4,sp=1.05)
row('c',[['local2','pic3'],['fem4','pic3'],['local5','pic5'],['fem1','pic5']],1.57+.3,sp=1.9 if 0 else 1.0,y=1.6,d=3)
row('d',[['local1','toss'],['fem2','toss'],['boy1','toss'],['dad' if 0 else 'dati1','toss']],.5,y=1.4,ty=.9,d=3)
json.dump(S,open('p.json','w'))
