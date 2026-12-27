# текстуры для телефона: тот же размер, до которого игра уменьшала их сама, в пяти файлах вместо 170
import json
from PIL import Image
G='/root/work/game/tex/';O=G+'m/';import os;os.makedirs(O,exist_ok=True)
S=512;n=21
for k,mode in(('c','RGB'),('n','RGB'),('h','L')):
    o=Image.new(mode,(S*7,S*3))
    for i in range(n):o.paste(Image.open(f'{G}{k}{i}.jpg').convert(mode).resize((S,S),Image.LANCZOS),(i%7*S,i//7*S))
    if k=='n': # каналы нормали независимы, поэтому хранятся тремя серыми слоями: цветное сжатие их портит
        p=Image.new('L',(S*7,S*9));[p.paste(c,(0,S*3*q)) for q,c in enumerate(o.split())];o=p
    o.save(O+k+'.webp',quality={'c':84,'n':72,'h':86}[k],method=5,exact=True,use_sharp_yuv=True);print(k,os.path.getsize(O+k+'.webp'))
J=json.load(open(G+'ph/ph.json'));N=J['n'];W=256;H=512;C=16;R=-(-N//C);o=Image.new('RGB',(W*C,H*R));hl=J.get('h') or [];h=Image.new('L',(W*8,H*max(1,-(-len(hl)//8))),128)
for i in range(N):o.paste(Image.open(f'{G}ph/{i}.jpg').convert('RGB').resize((W,H),Image.LANCZOS),(i%C*W,i//C*H))
for j,i in enumerate(hl):h.paste(Image.open(f'{G}ph/{i}h.jpg').convert('L').resize((W,H),Image.LANCZOS),(j%8*W,j//8*H))
o.save(O+'ph.webp',quality=82,method=6);h.save(O+'phh.webp',quality=86,method=6);print(N,len(hl),o.size,os.path.getsize(O+'ph.webp'),os.path.getsize(O+'phh.webp'))
for f in('light','height','ground','old'):
    im=Image.open(f'/root/work/game/data/{f}.png');im.save(f'/root/work/game/data/{f}.webp',lossless=True,quality=100,method=5,exact=True);b=Image.open(f'/root/work/game/data/{f}.webp').convert(im.mode if im.mode in('RGB','RGBA') else 'RGB');a=im.convert(b.mode);print(f,im.mode,im.size,os.path.getsize(f'/root/work/game/data/{f}.png'),os.path.getsize(f'/root/work/game/data/{f}.webp'),'совпадает',a.tobytes()==b.tobytes())
