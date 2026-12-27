import sys,glob
from PIL import Image
f=sorted(glob.glob(f'/root/work/oc/{sys.argv[1]}*.jpg'));w,h=Image.open(f[0]).size;o=Image.new('RGB',(w*2,h*((len(f)+1)//2)))
for k,i in enumerate(f):o.paste(Image.open(i),(k%2*w,k//2*h))
o.save(sys.argv[2],quality=82);print([q.split('/')[-1] for q in f])
