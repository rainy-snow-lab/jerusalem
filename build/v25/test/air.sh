cd /root/work/test; python3 /tmp/air.py /tmp/ar.json "$@"; rm -f /tmp/AR_*; ROOT=${R:-/root/work/gb} P=8172 timeout 115 node shg.mjs /tmp/ar.json /tmp/AR_ 1000 640 | grep -iE "err|shader"
python3 -c "
from PIL import Image;import glob
f=sorted(glob.glob('/tmp/AR_*.jpg'),key=lambda s:int(s[8:-4]));o=Image.new('RGB',(2000,640*-(-len(f)//2)))
for i,p in enumerate(f):o.paste(Image.open(p),(i%2*1000,i//2*640))
o.save('/tmp/air.jpg',quality=88)"
