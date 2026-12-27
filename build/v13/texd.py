# нормали и высоты для компьютера: webp вместо jpg, тот же размер
from PIL import Image,ImageChops,ImageStat;import os
from concurrent.futures import ProcessPoolExecutor
G='/root/work/game/tex/'
def f(a):
    k,i=a;im=Image.open(f'{G}{k}{i}.jpg');im.save(f'{G}{k}{i}.webp',quality=90,method=4,use_sharp_yuv=True);b=Image.open(f'{G}{k}{i}.webp').convert(im.mode);return k,os.path.getsize(f'{G}{k}{i}.jpg'),os.path.getsize(f'{G}{k}{i}.webp'),max(ImageStat.Stat(ImageChops.difference(im,b)).rms)
if __name__=='__main__':
    with ProcessPoolExecutor(3) as p:R=list(p.map(f,[(k,i) for k in 'nh' for i in range(21)]))
    for k in 'nh':print(k,sum(r[1] for r in R if r[0]==k),sum(r[2] for r in R if r[0]==k),'отличие',max(r[3] for r in R if r[0]==k))
