# pair.sh spots...  -> /tmp/pair.jpg : слева маджентой изнанка
cd /root/work/test; python3 /tmp/mk.py /tmp/pr.json "$@"; rm -f /tmp/PB_*; ROOT=/root/work/gb P=8171 timeout 112 node shg.mjs /tmp/pr.json /tmp/PB_ 640 420 | grep -iE "err|shader"
python3 -c "
from PIL import Image,ImageDraw;import glob
f=sorted(glob.glob('/tmp/PB_*.jpg'),key=lambda s:int(s[8:-4]));c=3;o=Image.new('RGB',(640*c,420*-(-len(f)//c)));d=ImageDraw.Draw(o)
for i,p in enumerate(f):o.paste(Image.open(p),(i%c*640,i//c*420));d.text((i%c*640+6,i//c*420+4),p[8:-4],fill=(255,255,0))
o.save('/tmp/pair.jpg',quality=88)"
