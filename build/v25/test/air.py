import json,sys
S=[]
for i,a in enumerate(sys.argv[2:]):
    x,z,d,h,ang=map(float,a.split(','));import math
    S.append(dict(n=str(i),x=x,z=z,yaw=0,t=1,js="G.PP.people.length=0;",rel=1,at=[x+math.sin(ang)*d,h,z+math.cos(ang)*d],to=[x,3,z]))
json.dump(S,open(sys.argv[1],'w'))
