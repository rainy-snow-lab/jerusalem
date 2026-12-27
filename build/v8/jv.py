# виды игры с точек снимков: python3 jv.py <список jm|jaf> <вых.json> номера…
import json,math,sys
K=json.load(open(f'/root/work/mly/{sys.argv[1]}.json'));o=[]
for i in map(int,sys.argv[3:]):
    x,z,h=K[i][:3];a=math.radians(h);jm=sys.argv[1]=='jm';dy=.9 if jm else .1
    o.append(dict(n=i,time='gold' if 0 else 'day',t=6,x=x,z=z,at=[x,dy,z],to=[x+math.sin(a)*20,dy-(3.2 if jm else 0),z-math.cos(a)*20],rel=2))
json.dump(o,open(sys.argv[2],'w'))
