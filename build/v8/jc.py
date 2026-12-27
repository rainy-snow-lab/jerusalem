# пары снимок/было/стало: python3 jc.py <jm|jaf> <выход> <префикс,префикс> номера…
import json,sys;from PIL import Image,ImageOps
s=sys.argv[1];K=json.load(open(f'/root/work/mly/{s}.json'));P=sys.argv[3].split(',');N=sys.argv[4:];W,H=640,430;o=Image.new('RGB',(W*(1+len(P)),H*len(N)))
import os
for r,n in enumerate(N):
    f=f'/root/work/mly/t/{K[int(n)][3]}.jpg';f=f if os.path.exists(f) else f'/root/work/mly/jo/{n}.jpg'
    for c,q in enumerate([f]+[f'{p}{n}.jpg' for p in P]):o.paste(ImageOps.fit(ImageOps.exif_transpose(Image.open(q)).convert('RGB'),(W,H)),(c*W,r*H))
o.save(sys.argv[2],quality=88)
