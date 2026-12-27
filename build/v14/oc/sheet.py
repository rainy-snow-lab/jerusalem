import sys,json,os
from PIL import Image,ImageDraw
pre,out,ids=sys.argv[1],sys.argv[2],sys.argv[3:]
P=json.load(open('pts.json'))
fs=[i for i in (map(int,ids) if ids else range(len(P))) if os.path.exists(f'{pre}{i}.jpg')]
W,H=480,309;n=20
for s in range(0,len(fs),n):
    o=Image.new('RGB',(W*4,H*5))
    for k,i in enumerate(fs[s:s+n]):
        im=Image.open(f'{pre}{i}.jpg').convert('RGB').resize((W-2,H-2));ImageDraw.Draw(im).text((3,3),f'{i} {P[i][0]:.0f},{P[i][1]:.0f} {P[i][3]}',fill=(255,255,0),stroke_width=2,stroke_fill=(0,0,0));o.paste(im,(k%4*W,k//4*H))
    o.save(f'{out}{s//n}.jpg',quality=85)
print(len(fs))
