import sys;from PIL import Image
f=sys.argv[2:];n=2;im=[Image.open(x) for x in f];w,h=im[0].size;o=Image.new('RGB',(w*n,h*((len(f)+1)//n)))
for i,x in enumerate(im):o.paste(x,(i%n*w,i//n*h))
o.save(sys.argv[1],quality=88)
