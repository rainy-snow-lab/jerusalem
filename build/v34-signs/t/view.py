# view.py out port x,z,yawdeg[,pitch] ... : лист снимков
import sys,json,subprocess,urllib.request
from PIL import Image,ImageDraw
out,port=sys.argv[1],sys.argv[2];T=[]
import os
tk=os.environ.get('T','day')
for n,a in enumerate(sys.argv[3:]):
    v=[float(q) for q in a.split(',')];x,z,y=v[:3];p=v[3] if len(v)>3 else -.03;up=v[4] if len(v)>4 else 0
    js=f"const m=G.me;if(window.tk_!=='{tk}'){{G.setTime('{tk}');window.tk_='{tk}'}}m.x={x};m.z={z};m.y=G.gy({x},{z});m.eye={1.68+up};m.yaw={y}*Math.PI/180;m.pitch={p};m.vx=m.vz=0;G.frame(0,false);let n=0;while(G.stream(m,400)&&n++<200);const st=await import('/js/street.js');for(let i=0;i<60;i++)st.streetNear(m,true);for(let k=0;k<6;k++)G.frame(.05,false);G.frame(0,false);G.post.reset();G.frame(0,true);const i=G.renderer.info;return {{img:G.renderer.domElement.toDataURL('image/jpeg',.9),out:'/home/user/w/v_{port}_{n}.jpg',inf:G.post.info||0,p:[m.x,m.z]}}"
    r=urllib.request.urlopen(urllib.request.Request(f'http://localhost:{port}/',js.encode()),timeout=300).read().decode();print(a,r[:300])
    im=Image.open(f'/home/user/w/v_{port}_{n}.jpg');ImageDraw.Draw(im).text((8,8),a,fill=(255,0,0));T.append(im)
c=2 if len(T)>1 else 1;w,h=T[0].size;S=Image.new('RGB',(w*c,h*((len(T)+c-1)//c)))
for n,im in enumerate(T): S.paste(im,(n%c*w,n//c*h))
S.save(out,quality=88)
