import sys
from PIL import Image,ImageDraw
o,*f=sys.argv[1:];W,H=1000,600
im=Image.new('RGB',(2*W,(len(f)+1)//2*H))
for i,p in enumerate(f):
    a=Image.open(p).resize((W,H));ImageDraw.Draw(a).text((8,8),p,fill='red');im.paste(a,(i%2*W,i//2*H))
im.save(o,quality=85)
