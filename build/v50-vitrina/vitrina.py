# Лавка с иконами на базаре → витрина с расписными тарелками (просьба человека, 30.12.2026).
# Рама и ковёр на снимке прежние, за стеклом снимок i_plates (37.jpg). python3 vitrina.py КАТАЛОГ_ph
import sys
from PIL import Image,ImageDraw,ImageFilter
P=sys.argv[1]+'/';A=Image.open(P+'84.jpg').convert('RGB');K=4;f=512/1000
s=A.crop((0,512,512,1024))
def mask(*ps):
    m=Image.new('L',(512*K,512*K));d=ImageDraw.Draw(m)
    for p in ps:d.polygon([(x*f*K,y*f*K) for x,y in p],fill=255)
    return m.resize((512,512),Image.LANCZOS)
pl=Image.open(P+'37.jpg').convert('RGB').transpose(Image.ROTATE_270) # 1024 x 512
g=pl.crop((132,14,132+478,14+478)).resize((512,512),Image.LANCZOS)
sh=Image.linear_gradient('L').resize((512,512)).point(lambda v:175+v//4) # под рамой темнее
g=Image.composite(g,Image.new('RGB',g.size,(18,16,16)),sh)
s.paste(g,(0,0),mask([(56,44),(503,36),(478,941),(46,936)],[(526,36),(984,24),(974,400),(944,655),(944,712),(962,745),(895,728),(812,786),(790,946),(499,943)]))
carp=Image.open(P+'89.jpg').convert('RGB');w=carp.crop((20,30,48,300)).resize((28,300),Image.LANCZOS)
b=Image.new('RGB',(512,512));b.paste(w,(0,15));s.paste(b,(0,0),mask([(0,40),(52,72),(46,590),(0,586)]))
A.paste(s,(0,512));A.save(P+'84.jpg',quality=88,subsampling=0);s.resize((1024,1024)).save('/tmp/w/new.jpg')
