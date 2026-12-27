# Пары: снимок и кадр игры с той же точки. python3 cmp.py <префикс> <выход> номера…
import json,sys;from PIL import Image,ImageOps
K=json.load(open('/root/work/mly/near.json'));N=[int(v) for v in sys.argv[3:]];W,H=600,400;c=4 if len(N)>2 else 2;r=-(-len(N)*2//c)
o=Image.new('RGB',(W*c,H*r))
for i,n in enumerate(N):
  a=ImageOps.fit(ImageOps.exif_transpose(Image.open(f'/root/work/mly/t/{K[n][3]}.jpg')).convert('RGB'),(W,H));b=ImageOps.fit(Image.open(f'{sys.argv[1]}_{n}.jpg').convert('RGB'),(W,H))
  o.paste(a,(i*2%c*W,i*2//c*H));o.paste(b,((i*2+1)%c*W,i*2//c*H))
o.save(sys.argv[2],quality=90)
