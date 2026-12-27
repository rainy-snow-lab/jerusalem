# Лавки, двери и ткани базаров Старого города из снимков Mapillary (sashazykov 2015, mapfool 2023, km2bp 2018)
import cv2,numpy as np,json
S=512
Q=[('o_keff','dav18',(222,42),(388,62),(362,282),(196,236)),('o_kal','dav22',(450,8),(655,8),(622,415),(398,308)),('o_brass','dav30',(5,20),(235,30),(235,332),(10,305)),('o_paint','dav36',(445,60),(655,60),(650,480),(372,400)),
('o_shawl','chq4',(112,5),(262,60),(250,300),(105,425)),('o_ali','chq4',(468,75),(640,5),(640,335),(475,348)),('o_gold','chq5',(160,8),(264,94),(260,305),(172,355)),('o_cards','chq41',(212,140),(370,100),(365,400),(215,372)),
('o_sandal','chq43',(368,28),(655,8),(655,420),(285,330)),('o_bags','chq43',(110,10),(365,15),(350,215),(95,172)),('o_cloth','dol5',(5,5),(395,5),(375,330),(5,282)),('o_icons','dol21',(245,28),(478,45),(440,262),(213,203)),
('o_jack','dol26',(45,15),(350,5),(355,330),(45,215)),('o_book','dav11',(140,3),(580,3),(560,340),(95,245)),('o_gal','chq36',(45,3),(345,5),(302,300),(8,188)),
('o_dteal','chq4',(22,66),(88,80),(74,390),(22,420)),('o_dgreen','chq18',(0,2),(138,42),(120,420),(0,490)),('o_dteal2','chq49',(506,120),(563,96),(560,297),(506,278)),('o_dlime','dol52',(285,5),(510,5),(432,292),(255,235)),('o_shut','dol24',(0,62),(196,66),(174,235),(0,190)),('o_darch','chq22',(405,6),(508,8),(505,337),(415,312)),
('o_pash','dol61',(465,90),(645,75),(650,312),(455,300)),('o_carp','dol21',(475,2),(610,5),(553,218),(440,192)),('o_carp2','dol75',(497,3),(655,3),(655,222),(470,200))]
T=[];ims={}
for n,i,*q in Q:
    a=ims.setdefault(i,cv2.imread(f'/root/work/mly/oo/{i}.jpg')).astype('f4');h,w=a.shape[:2];q=np.array(q,'f4')*np.array([w/660,h/495],'f4')
    t=cv2.warpPerspective(a,cv2.getPerspectiveTransform(q,np.array([[0,0],[S,0],[S,S],[0,S]],'f4')),(S,S),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).clip(0,255)
    lin=(t/255)**2.2;g=(a[::8,::8].reshape(-1,3)/255)**2.2;gw=g.mean(0);lin=lin*(gw.mean()/gw)**.55;L=lin.mean(2);e=.17/np.exp(np.log(L+.004).mean());e=np.clip(e*.62+.38,.6,3.2);lin*=e;lin=lin/(1+np.maximum(lin-.6,0)*.9)
    L=lin.mean(2);b=cv2.GaussianBlur(np.log(L+.02),(0,0),70,borderType=cv2.BORDER_REFLECT);lin*=np.exp((b.mean()-b)*.5)[...,None];t=lin.clip(0,1)**(1/2.2)*255
    s=cv2.GaussianBlur(t,(0,0),1.2);t=(t+(t-s)*.35).clip(0,255).astype('u1');T.append(t)
for j in range(0,len(T),2):cv2.imwrite(f'/root/work/game/tex/ph/{79+j//2}.jpg',np.concatenate([T[j],T[j+1]],0),[1,86])
o=np.zeros((4*250,6*250,3),'u1')
for i,t in enumerate(T):o[i//6*250:i//6*250+246,i%6*250:i%6*250+246]=cv2.resize(t,(246,246),interpolation=cv2.INTER_AREA)
cv2.imwrite('/tmp/q3.jpg',o);print(len(T))
