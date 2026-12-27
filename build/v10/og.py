import json,sys,os,urllib.request,concurrent.futures as c
from PIL import Image,ImageOps,ImageDraw
H={'User-Agent':'street-research/1.0'};N=sys.argv[2:]
def g(a):
    s,i=a.split(':');q=json.load(open(s+'.json'))[int(i)];f=f'oo/{s}{i}.jpg'
    if not os.path.exists(f):
        d=json.load(urllib.request.urlopen(urllib.request.Request(f"https://graph.mapillary.com/{q[3]}?fields=thumb_2048_url",headers=H),timeout=30));open(f,'wb').write(urllib.request.urlopen(d['thumb_2048_url'],timeout=60).read())
    return f
os.makedirs('oo',exist_ok=True);F=list(c.ThreadPoolExecutor(8).map(g,N));W,Hh=660,495
for s in range(0,len(F),9):
    o=Image.new('RGB',(3*W,3*Hh))
    for i,f in enumerate(F[s:s+9]):
        im=ImageOps.exif_transpose(Image.open(f)).convert('RGB')
        if i==0:print(im.size)
        im=im.resize((W,Hh));ImageDraw.Draw(im).text((4,4),f[3:-4],fill=(255,255,0),stroke_width=2,stroke_fill=(0,0,0));o.paste(im,(i%3*W,i//3*Hh))
    o.save(f'/tmp/{sys.argv[1]}{s//9}.jpg',quality=88)
