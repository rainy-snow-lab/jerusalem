cd /root/work/test; rm -f /tmp/$1[0-9]*.jpg; timeout 118 node walkv.mjs /tmp/$1 $2 $3 $4; python3 -c "
from PIL import Image,ImageDraw;import glob
f=sorted(glob.glob('/tmp/$1[0-9]*.jpg'));c=4;o=Image.new('RGB',(500*c,312*-(-len(f)//c)));d=ImageDraw.Draw(o)
for i,p in enumerate(f):o.paste(Image.open(p).resize((500,312)),(i%c*500,i//c*312));d.text((i%c*500+6,i//c*312+4),str(i),fill=(255,0,0))
o.save('/tmp/$1.jpg',quality=88);print(len(f))"
