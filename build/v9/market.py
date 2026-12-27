# Прилавки рынка Махане-Иегуда из снимков Mapillary (richlv, декабрь 2018): выпрямление, баланс белого, общий свет
import cv2,json,math,numpy as np
K=json.load(open('/root/work/mly/mk.json'));k=3.072;S=512
Q=[('miz',86,(225,155),(615,155),(610,385),(230,385)),('spices',93,(402,45),(662,8),(662,300),(388,300)),('miz2',93,(28,90),(305,30),(300,300),(34,250)),('basher',95,(205,125),(560,198),(548,350),(212,420)),('kahana',40,(215,88),(480,2),(482,318),(218,325)),('sweets',79,(305,180),(555,170),(560,430),(300,430)),
('donuts',97,(300,185),(590,60),(590,470),(300,390)),('blue',80,(108,92),(553,178),(520,350),(110,340)),('bar1',131,(410,60),(662,2),(662,370),(410,330)),('juice2',133,(395,130),(664,50),(664,490),(395,420)),('super',54,(95,110),(400,115),(385,420),(100,430)),('tahini',125,(283,100),(560,30),(563,270),(283,300)),
('kubbe',127,(437,50),(608,12),(607,495),(432,430)),('green',127,(285,130),(437,100),(430,415),(285,410)),('store',39,(10,90),(420,180),(410,495),(10,495)),
('m_dried',93,(440,335),(660,335),(655,408),(425,385)),('m_fruit',133,(410,385),(658,340),(658,495),(420,488)),('m_nuts',86,(0,408),(110,408),(110,495),(0,495)),('m_sweet',74,(300,380),(535,428),(520,490),(290,445)),('m_front',93,(8,333),(236,328),(226,455),(14,438))]
ims={};out=[];T=[]
for n,i,*q in Q:
    a=ims.setdefault(i,cv2.imread(f'/root/work/mly/mo/{i}.jpg')).astype('f4');q=np.array(q,'f4')*k;w=(np.linalg.norm(q[1]-q[0])+np.linalg.norm(q[2]-q[3]))/2;h=(np.linalg.norm(q[3]-q[0])+np.linalg.norm(q[2]-q[1]))/2
    t=cv2.warpPerspective(a,cv2.getPerspectiveTransform(q,np.array([[0,0],[S,0],[S,S],[0,S]],'f4')),(S,S),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).clip(0,255)
    lin=(t/255)**2.2;m=a[::8,::8].reshape(-1,3);g=(m/255)**2.2;gw=g.mean(0);gain=(gw.mean()/gw)**.55;lin=lin*gain;L=lin.mean(2);e=.17/np.exp(np.log(L+.004).mean());e=np.clip(e*.62+.38,.7,3.4);lin*=e;lin=lin/(1+np.maximum(lin-.6,0)*.9)
    # спрятать жёсткую тень сверху вниз: выровнять крупный свет наполовину
    L=lin.mean(2);b=cv2.GaussianBlur(np.log(L+.02),(0,0),70,borderType=cv2.BORDER_REFLECT);lin*=np.exp((b.mean()-b)*.45)[...,None];t=(lin.clip(0,1)**(1/2.2)*255)
    s=cv2.GaussianBlur(t,(0,0),1.2);t=(t+(t-s)*.35).clip(0,255).astype('u1');T.append(t)
    u=q[:,0].mean()/2048-.5;x,z,hd=K[i][:3];an=math.radians(hd)+math.atan(u/1.0274);H=3.25 if h/k>120 else 2.8;out.append([n,round(float(x),1),round(float(z),1),round(float(an),3),round(float(w/h*H),2),H])
for j in range(0,len(T),2):
    b=T[j+1] if j+1<len(T) else T[j];cv2.imwrite(f'/root/work/game/tex/ph/{69+j//2}.jpg',np.concatenate([T[j],b],0),[1,86])
c=5;o=np.zeros((4*250,c*250,3),'u1')
for i,t in enumerate(T):o[i//c*250:i//c*250+246,i%c*250:i%c*250+246]=cv2.resize(t,(246,246),interpolation=cv2.INTER_AREA)
cv2.imwrite('/tmp/q2.jpg',o);json.dump(out,open('/root/work/gsv/market.json','w'));print(len(T),out[:4])
