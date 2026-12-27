# экраны телефонов: виды мест из shots/ -> tex/phone.webp (1024x640): сверху 6 лежачих 320x150, снизу 6 стоячих 150x320, справа внизу погашенный экран
from PIL import Image,ImageDraw
G='/root/work/game/';S=4
o=Image.new('RGB',(1024,640),(6,7,9));N='kotel jaffa david mahane mill olives'.split()
def ui(w,h,im):
    im=im.resize((w*S,h*S),Image.LANCZOS);d=ImageDraw.Draw(im,'RGBA');L=w>h;b=int((w if L else h)*.17)*S;W,H=im.size
    d.rectangle((W-b,0,W,H) if L else (0,H-b,W,H),fill=(0,0,0,150));t=int(b*.28);d.rectangle((0,0,t,H) if L else (0,0,W,t),fill=(0,0,0,130))
    cx,cy=(W-b/2,H/2) if L else (W/2,H-b/2);r=b*.33
    d.ellipse((cx-r,cy-r,cx+r,cy+r),outline=(255,255,255,255),width=S*2);r*=.76;d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=(255,255,255,255))
    for k in(1,2):
        for q in((W-b)*k/3,H*k/3) if L else (W*k/3,(H-b)*k/3):pass
    x0,x1,y0,y1=(t,W-b,0,H) if L else (0,W,t,H-b)
    for k in(1,2):
        x=x0+(x1-x0)*k/3;y=y0+(y1-y0)*k/3;d.line((x,y0,x,y1),fill=(255,255,255,90),width=S//2);d.line((x0,y,x1,y),fill=(255,255,255,90),width=S//2)
    fx,fy=(x0+x1)/2,(y0+y1)/2;q=11*S;d.rectangle((fx-q,fy-q,fx+q,fy+q),outline=(255,214,60,230),width=S)
    return im.resize((w,h),Image.LANCZOS)
for i,n in enumerate(N):
    a=Image.open(G+f'shots/{n}_l.webp').convert('RGB');W,H=a.size;h=int(W*150/320);y=max(0,(H-h)//2);o.paste(ui(320,150,a.crop((0,y,W,y+h))),(i%3*330+2,i//3*156+2))
    w=int(H*150/320);x=(W-w)//2;o.paste(ui(150,320,a.crop((x,0,x+w,H))),(i*156+2,316))
o.save(G+'tex/phone.webp',quality=82,method=6);o.save('/tmp/ph.jpg')
