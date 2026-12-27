import sys,json,os
from PIL import Image,ImageDraw
pre,out,a,b=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
P={q['n']:q for f in sys.argv[5:] for q in json.load(open(f))}
fs=[i for i in sorted(P,key=lambda s:(len(s),s)) if os.path.exists(f'{pre}{i}.jpg') and (not i.isdigit() or a<=int(i)<=b)];W,H=480,309
o=Image.new('RGB',(W*4,H*max(1,(len(fs)+3)//4)))
for k,i in enumerate(fs):
    im=Image.open(f'{pre}{i}.jpg').convert('RGB').resize((W-2,H-2));ImageDraw.Draw(im).text((3,3),f"{i} {P[i]['x']:.0f},{P[i]['z']:.0f}",fill=(255,255,0),stroke_width=2,stroke_fill=(0,0,0));o.paste(im,(k%4*W,k//4*H))
o.save(out,quality=85);print(len(fs))
