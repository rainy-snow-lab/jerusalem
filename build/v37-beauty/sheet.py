import sys
from PIL import Image
o,c,*f=sys.argv[1:];c=int(c);I=[Image.open(x).convert('RGB') for x in f];w,h=I[0].size;S=Image.new('RGB',(w*c,h*-(-len(I)//c)))
for k,i in enumerate(I):S.paste(i.resize((w,h)),(k%c*w,k//c*h))
S.save(o)
