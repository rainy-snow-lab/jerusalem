import numpy as np,json,sys,os
from PIL import Image,ImageDraw
sys.path.insert(0,'/root/work/scripts')
from concurrent.futures import ThreadPoolExecutor
B='/root/work/ph2/big/';O='/root/work/game/tex/ph/';os.makedirs(O,exist_ok=True)
R=lambda x0,y0,x1,y1:[(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
# имя: (фото, четырёхугольник tl,tr,br,bl, яркость)
P={ # двери 512x1024
'd_silver':(649,[(375,523),(857,523),(857,1537),(375,1537)]),'d_green':(654,R(488,1249,836,1938)),'d_double':(667,R(345,718,999,1436)),'d_white':(669,R(281,587,965,1700)),
'd_plank':(675,[(274,198),(1122,198),(1033,1466),(311,1458)]),'d_light':(685,R(337,187,872,1440)),'d_carved':(699,[(289,240),(913,240),(902,1493),(324,1505)]),
'd_stud':(709,[(390,690),(956,690),(948,1536),(394,1532)]),'d_brown':(724,[(304,411),(902,411),(902,1475),(304,1505)]),'d_blue':(735,[(436,368),(871,368),(851,1190),(425,1179)]),
'd_arm':(739,R(421,194,894,1555)),'d_old':(756,[(258,194),(875,175),(878,1559),(277,1536)]),'d_star':(757,[(180,213),(1026,213),(1076,1700),(157,1700)]),'d_iron':(766,R(184,4,917,1609)),
'd_mosque':(768,R(215,368,1014,1675)),'d_grill':(789,[(572,271),(1037,330),(979,1194),(572,1256)]),'d_dark':(791,[(770,163),(1076,202),(1037,1047),(766,1097)]),
'w_bars':(1994,R(484,182,796,760)),'w_arch':(1990,[(478,262),(811,262),(884,988),(406,988)]),'w_closed':(2023,R(213,156,541,858)),'w_blue':(1998,R(208,218,416,780)),
's_optic':(1771,[(432,722),(872,722),(872,1505),(425,1440)]),'i_judaica':(5079,R(0,300,1280,1700)),'i_textile':(5046,R(310,0,1280,1660)),'i_vases':(5068,R(300,560,1085,1500)),'i_dress':(5061,R(150,60,1130,1650))}
H={ # пары по полслоя: ставни 256x1024
'v_teal':(1990,[(291,156),(447,218),(380,978),(114,967)]),'v_blue':(1994,R(262,158,440,756))}
W={ # широкие, повёрнуты
's_cloth':(1296,R(170,622,1142,1335)),'s_electro':(1766,[(205,290),(958,290),(958,862),(205,845)]),'s_pharm':(1764,[(345,338),(905,330),(905,712),(345,690)]),'s_fashion':(1760,R(398,485,624,765)),
's_home':(1774,R(85,320,620,602)),'s_grille':(1774,R(705,322,1110,600)),'s_food':(1775,[(246,880),(790,890),(800,1400),(262,1500)]),'s_bakery':(1761,R(0,30,1000,780)),
'i_spice':(5026,R(0,0,1280,960)),'i_spice2':(5022,R(0,0,1280,960)),'i_plates':(5078,R(60,40,980,900)),'i_scarf':(5062,R(0,150,1130,840)),'i_jewel':(5056,R(270,40,1280,960)),'i_bowls':(5033,R(0,100,1200,950)),
'g_spice':(5004,R(0,220,1270,1150)),'g_bowls':(5034,R(108,260,1148,840)),'g_spice2':(5003,R(0,155,1280,775)),'g_beads':(5012,R(0,0,1280,780)),'g_candy':(5042,R(0,330,1280,890)),'g_herbs':(5001,R(0,60,1280,900)),'g_nuts':(1473,R(0,440,1280,950))}
Q={ # квадраты 512x512
'g_bread':(5044,R(80,190,1150,610)),'g_walnut':(5041,[(497,539),(990,679),(958,932),(324,648)]),'g_pine':(1519,R(500,900,1270,1500)),'g_burekas':(1516,R(100,150,1200,900)),'g_bagel':(1761,R(0,265,560,480)),'t_tile':(5075,R(0,0,1270,960))}
GAIN={'i_judaica':1.0,'i_vases':1.6,'s_cloth':1.25,'s_electro':1.35,'s_pharm':1.3,'s_home':1.2,'s_grille':1.2,'s_food':1.25,'i_plates':1.2,'i_dress':.95,'d_mosque':1.35,'d_arm':1.4,'d_dark':1.2,'d_silver':1.05,'d_grill':1.25,'d_brown':1.0}
def get(n,q,w,h,name):
    im=Image.open(f'{B}{n}.jpg').convert('RGB');k=2 if abs(q[1][0]-q[0][0])>w*1.9 else 1
    d=[c for p in (q[0],q[3],q[2],q[1]) for c in p];im=im.transform((w*k,h*k),Image.QUAD,d,Image.BICUBIC)
    if k>1: im=im.resize((w,h),Image.LANCZOS)
    a=np.asarray(im).astype('f4')/255;g=GAIN.get(name,1.05);a=1-(1-a)**g if g>1 else a*g
    return Image.fromarray((np.clip(a,0,1)*255).astype('u1'))
L=[];M={};J=[]
for n,(i,q) in P.items(): M[n]=[len(L),0,0,1,1,0];L.append([(n,i,q,512,1024,0,0,0)])
k=list(H.items());M[k[0][0]]=[len(L),0,0,.5,1,0];M[k[1][0]]=[len(L),.5,0,1,1,0];L.append([(k[0][0],*k[0][1],256,1024,0,0,0),(k[1][0],*k[1][1],256,1024,256,0,0)])
for n,(i,q) in W.items(): M[n]=[len(L),0,0,1,1,1];L.append([(n,i,q,1024,512,0,0,1)])
k=list(Q.items())
for j in range(0,len(k),2):
    M[k[j][0]]=[len(L),0,.5,1,1,0];M[k[j+1][0]]=[len(L),0,0,1,.5,0];L.append([(k[j][0],*k[j][1],512,512,0,0,0),(k[j+1][0],*k[j+1][1],512,512,0,512,0)])
def one(z):
    o=Image.new('RGB',(512,1024))
    for n,i,q,w,h,x,y,r in L[z]:
        a=get(i,q,w,h,n)
        if r:a=a.transpose(Image.ROTATE_90)
        o.paste(a,(x,y))
    o.save(O+f'{z}.jpg',quality=80);return o
with ThreadPoolExecutor(4) as e: A=list(e.map(one,range(len(L))))
json.dump({'n':len(L),'m':M},open(O+'ph.json','w'))
S=Image.new('RGB',(16*124,((len(L)+15)//16)*248))
for z,a in enumerate(A): S.paste(a.resize((122,246)),(z%16*124,z//16*248));ImageDraw.Draw(S).text((z%16*124+3,z//16*248+3),str(z),fill='red',stroke_width=2,stroke_fill='white')
S.save('/tmp/ph.jpg');print(len(L),sum(os.path.getsize(O+f'{z}.jpg') for z in range(len(L)))/1e6)
