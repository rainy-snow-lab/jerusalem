import sys,random,numpy as np
from eng import *
FD={'E':-1,'F':1,'B':-1}
CH={'Em':(4,3,7),'Am':(9,3,7),'E':(4,4,7),'E7':(4,4,7),'B7':(11,4,7),'D7':(2,4,7),'D':(2,4,7),'G':(7,4,7),'C':(0,4,7),'Dm':(2,3,7),'Gm':(7,3,7),'Cm':(0,3,7),'F':(5,4,7),'Bb':(10,4,7),'A':(9,4,7),'A7':(9,4,7)}
def chord(c,lo):r,a,b=CH[c];R=[(r+x-lo)%12+lo for x in(0,a,b)];return sorted(R)
def bassn(c,lo,five=False):r=CH[c][0]+(7 if five else 0);return (r-lo)%12+lo
def grid(chs):# "Em|Am Em|..." -> [(начало, длина, аккорд)] в восьмых, такт 8
    o=[]
    for i,b in enumerate(chs.replace(' |','|').replace('| ','|').strip('|').split('|')):
        q=b.split();
        for k,c in enumerate(q):o.append((i*8+k*8/len(q),8/len(q),c))
    return o
def oompah(ac,bs,G,T,v=70,bass=36,lo=57,bulgar=False):
    for b,d,c in G:
        for k in range(int(d//2)):
            t=T(b+k*2);e=T(b+k*2+1)
            if bs:bs.note(t+bs.r.gauss(0,.006),(e-t)*1.5,bassn(c,bass,k%2==1 and d>=8),v+12-4*(k%2)+bs.r.gauss(0,3))
            for n in chord(c,lo):ac.note(e+ac.r.gauss(0,.005),(e-t)*.55,n,v-4+ac.r.gauss(0,4))
        for x in range(int(d)):ac.cc(T(b+x),2,v+6);ac.cc(T(b+x),11,v+18)
def pad(p,G,T,v=62,lo=52,bass=None):
    V=[set(chord(c,lo)+([bassn(c,bass)] if bass else [])) for _,_,c in G];on={}
    for i,(b,d,c) in enumerate(G):
        t,e=T(b),T(b+d);nx=V[i+1] if i+1<len(V) else set()
        for n in V[i]:on.setdefault(n,t+p.r.random()*.02)
        for n in list(on):
            if n not in nx or i%4==3:p.note(on.pop(n),0,n,v) if 0 else p.note((q:=on.pop(n)),e+(.10 if n not in nx else -.03)-q,n,v)
        n=max(2,int((e-t)/.05))
        for k in range(n):x=k/n;L=v*(.90+.12*np.sin(np.pi*x));p.cc(t+k*.05,2,L*1.05);p.cc(t+k*.05,11,L*1.25)
def clap(y,n=9,seed=1,at=None):
    R=np.random.RandomState(seed);L=int(4.6*SR);c=np.zeros((L,2),np.float32)
    for i in range(n):
        f=R.uniform(900,2300);p=R.uniform(.19,.27);t=R.uniform(0,.35);g=R.uniform(.4,1);pn=R.uniform(-.8,.8);end=R.uniform(2.4,4.3);a=(pn+1)*np.pi/4
        while t<end:
            m=int(.05*SR);k=int(t*SR);w=R.randn(m)*np.exp(-np.arange(m)/SR*R.uniform(85,130));w=filt(filt(w,'pk',f,9,1.1),'hp',500)*g*R.uniform(.7,1)*(1-.6*(t/end)**3);e=min(m,L-k);c[k:k+e,0]+=w[:e]*np.cos(a);c[k:k+e,1]+=w[:e]*np.sin(a);t+=p*R.uniform(.9,1.1)
    c=room(c,.2,.8);c*=.055/rms(c);return np.concatenate([y,np.zeros((max(0,0),2),np.float32),c])
def hatikva():
    A="EFGA B2B2|cBce B4|A2AF G2G2|FEFG E4|";B="E2e2 e2e2|dedc B4|E2e2 e2e2|dedc B4|d2d2 G2G2|ABcd BAG2|A2A2 G2G2|FEFG E4|A2AF G2G2|ABcd BAG2|A2A2 G2G2|FEFG E4|"
    K={'F':1};ga="Em|Am Em|Am Em|B7 Em|";gb="Em C|D7 G|Em C|D7 G|G|D7 G|Am Em|B7 Em|Am Em|D7 G|Am Em|B7 Em|"
    intro=16;n1,l1=notes(A+A+B,K);n2,l2=notes(B,K);tot=intro+l1+l2;T=Tempo([(0,66),(intro,70),(intro+64,72),(intro+l1-8,64),(intro+l1,74),(tot-16,70),(tot-4,46),(tot+8,44)],tot,.03)
    sh=lambda n,o:[(a+o,b,c) for a,b,c in n];v=Part('v',17,40,3);v2=Part('v2',17,42,5);a=Part('a',17,21,7);b=Part('b',0,43,9)
    v.sing(sh(n1,intro),T,86,15,.10,slide=.35);v.sing(sh(n2,intro+l1),T,98,17,.12,octv=12,slide=.35)
    G=grid("Em|B7 Em|"+ga+ga+gb+gb);pad(a,G,T,58,52)
    low=[(x+intro+l1,d,p-12) for x,d,p in n2];v2.sing(low,T,74,10,0,slide=.2)
    c=[]
    for x,d,ch in G:
        if x>=intro+64:c.append((x,d,bassn(ch,40)))
    for x,d,p in c:b.note(T(x),T(x+d)-T(x),p,66)
    r=render([v,v2,a,b],'hat');L=T(tot)+2.2
    return mix([(filt(r['v'],'pk',2600,-2),0,-.12),(r['v2'],-7,.18),(r['a'],-8,.28),(r['b'],-9,0)],'hatikva.mp3',.16,1.1,L)
def hava():
    A1="E2E3^GFE|^G2G3BAG|A2A3cBA|^G2F/E/F^G4|";A2=A1[:A1.rindex('^G4')]+"E4|"
    B1="^GG2FEEE2|FF2EDDD2|D2F>EDDA2|^G2F/E/F^G4|".replace('F>E','F3/2E/');B2=B1[:B1.rindex('^G4')]+"E4|"
    C="A4A4|A2A2A2A2|A/A/Ac3/2B/AcBA|A/A/Ac3/2B/AcBA|B/B/Bd3/2c/BdcB|B/B/Bd3/2c/BdcB|B/B/Be2B/B/Be2|B/B/Be2e4|EEc/B/A/^G/A4|"
    ga="E|E|Am|E Dm|";gb="E|Dm|Dm|E Dm|".replace('E Dm','E');gc="Am|Am|Am|Am|Dm|Dm|E|E|E7 Am|"
    one=A1+A2+B1+B2+C;n,l=notes(one,{});tot=16+l*2
    T=Tempo([(0,100),(16,104),(16+64,118),(16+l,128),(16+l+64,146),(tot-8,160),(tot-7.9,132),(tot,120)],tot,.012)
    sh=lambda n,o:[(a+o,b,c) for a,b,c in n];cl=Part('c',17,71,4);v=Part('v',17,40,8);a=Part('a',18,21,6);b=Part('b',0,32,2);d=Part('d',0,0,5,True)
    cl.sing(sh(n,16),T,94,14,.30,octv=0,slide=.5,rate=5.9);v.sing([x for x in sh(n,16) if 80<=x[0]-0<16+l],T,74,12,.15,octv=0);v.sing(sh(n,16+l),T,98,14,.28,octv=12,slide=.4)
    cl.sing([(x+16+l,y,p) for x,y,p in n],T,84,12,.25,octv=0)
    G=grid("E|E|"+(ga+ga+gb+gb+gc)*2);oompah(a,b,G,T,72,28,56)
    for i in range(int(tot)):
        t=T(i);k=i%8;a_=1 if i>=16 else .6
        if i>=8:d.note(t+d.r.gauss(0,.004),.1,54,(78 if k%2 else 52)*a_+d.r.gauss(0,4))
        if i>=80 and k in(0,3,6):d.note(t,.1,36 if k!=3 else 41,70)
    r=render([cl,v,a,b,d],'hav');return mix([(r['c'],0,-.15),(r['v'],-2.5,.2),(r['a'],-7.5,.35),(r['b'],-5,0),(r['d'],-13,-.3)],'hava.mp3',.11,.8,T(tot)+1.6)
def freylekhs():
    A="D2FGA2A2|BAGAF2D2|G2GAB2AG|A6z2|D2FGA2A2|c2BAB2A2|GBAGFAGF|EGFED4|"
    B="d2d3/2c/BcdB|c2c3/2B/ABcA|B2B3/2A/GABG|A2FAD4|d2d3/2c/BcdB|c2c3/2B/ABcA|GBAGFAGF|E2FED4|"
    C="AA/A/A2B2c2|d4c2B2|cc/c/c2B2A2|B4A2G2|GG/G/G2A2B2|c2BAB2A2|GBAGFAGF|EGFED2d2|"
    ga="D|D|Gm|D|D|Gm|Gm D|Cm D|";gb="Gm|F|Gm|D|Gm|F|Gm D|Cm D|";gc="D|Gm|F|Gm|Gm|Cm Gm|Gm D|Cm D|"
    n,l=notes(A+A+B+B+C+C+A+B,FD);tot=16+l;T=Tempo([(0,116),(16,120),(tot-64,138),(tot-8,146),(tot,126)],tot,.012,4)
    v=Part('v',17,40,11);a=Part('a',18,21,12);b=Part('b',0,32,13);d=Part('d',0,0,14,True);cl=Part('c',17,71,15)
    m=[(x+16,y,p) for x,y,p in n];v.sing(m,T,98,14,.34,octv=0,slide=.5)
    cl.sing([(x,y,p) for x,y,p in m if (x-16)%128>=64 and x>140],T,72,12,.2,octv=0)
    G=grid("D|D|"+ga+ga+gb+gb+gc+gc+ga+gb);oompah(a,b,G,T,72,28,55)
    for i in range(8,int(tot)):
        k=i%8;d.note(T(i)+d.r.gauss(0,.004),.1,54,(74 if k in(0,3,6) else 46)+d.r.gauss(0,4))
    r=render([v,a,b,d,cl],'fre');return mix([(r['v'],0,-.1),(r['c'],-6,.25),(r['a'],-7,.35),(r['b'],-5,0),(r['d'],-14,-.3)],'freylekhs.mp3',.11,.8,T(tot)+1.6)
def evening():
    K={'B':-1};A="A2df2e|d3B3|c2de2d|c6|B2df2d|c3A3|G2BA2G|A6|";A2="A2df2e|d3B3|c2de2d|c6|B2dg2f|f2ed2c|B2G^c2e|d6|";B="f3a3|g2fe3|f2ed2A|B6|g3b3|a2gf3|e2fg2e|a6|"
    ga="Dm|Gm|C|F|Bb|F|Gm|A|Dm|Gm|C|F|Bb|F|Gm A|Dm|";gb="F|C|Dm|Bb|Gm|F|A|A|"
    n,l=notes(A+A2+B+A2,K);i0=12;tot=i0+l+12;T=Tempo([(0,72),(i0,78),(i0+48,80),(i0+96,86),(tot-30,76),(tot-10,56),(tot,48)],tot,.03,6)
    f=Part('f',17,71,21);g=Part('g',0,24,22);c=Part('c',17,42,23)
    f.sing([(x+i0,y,p) for x,y,p in n],T,84,13,.12,octv=0,slide=.15,rate=5.0)
    G=[]
    for i,b in enumerate(("Dm|Dm|"+ga+gb+ga.split('|Dm|',2)[0]+'|' if 0 else "Dm|Dm|"+ga+gb+"|".join(ga.strip('|').split('|')[8:])+"|Dm|Dm|").strip('|').split('|')):
        q=b.split();G+=[(i*6+k*6/len(q),6/len(q),x) for k,x in enumerate(q)]
    for b,d,ch in G:
        lo=bassn(ch,40);C=chord(ch,52)+[chord(ch,52)[0]+12];seq=[lo,C[1],C[2],C[3],C[2],C[1]] if d==6 else [lo,C[1],C[2]]
        for k,p in enumerate(seq):t=T(b+k)+g.r.gauss(0,.009);g.note(t,(T(b+d)-t)*1.02,p,(76 if k==0 else 58+6*(k==3))+g.r.gauss(0,4))
    for b,d,ch in G:
        if b>=i0+96:c.sing([(b,d,bassn(ch,43))],T,60,7,0,slide=0)
    r=render([f,g,c],'eve');return mix([(r['f'],-1,.15),(filt(r['g'],'pk',220,-2),-1,-.2),(r['c'],-9,.05)],'evening.mp3',.17,1.3,T(tot)+2.4)
def oud():
    A="D2FGA2GF|G2AGFED2|E2FGA2BA|G2FED4|D2FGA2GF|G2AGFED2|E2FGA2BA|GFEFD4|";B="d2cBA2BA|G2ABA4|cBAGBAGF|EFGED4|d2cBA2BA|G2ABc2d2|cBAGBAGF|EFGED4|"
    C="d4d2_ed|c2dcB2A2|B4B2cB|A2BAG2F2|G2AGF2GF|E2FED2C2|D2FGA2BA|GFEFD4|"
    n,l=notes(A+A+B+B+C+A+B,FD);i0=48;tot=i0+l+4;T=Tempo([(0,84),(24,92),(i0-4,96),(i0,104),(tot-32,112),(tot-6,104),(tot,80)],tot,.02,9)
    r=random.Random(5);R=np.random.RandomState(7);N_=int((T(tot)+3)*SR);o=np.zeros(N_,np.float32);dr=np.zeros(N_,np.float32);sd=[0]
    def put(b,x,t):k=int(t*SR);m=min(len(x),N_-k);b[k:k+m]+=x[:m]
    def pl(t,p,v,d=1.6):
        for q,dc in((0,-3),(.004,4)):
            sd[0]+=1;f=440*2**((p-12-69+dc/100)/12);put(o,pluck(f,d,v,.55,pos=.16,seed=sd[0],fall=.9955),max(0,t+q+r.gauss(0,.004)))
    def line(ns,o0,rich=.5):
        for b,d,p in ns:
            t=T(b+o0);e=T(b+o0+d);D=e-t;v=.8+.15*(b%8==0)+r.uniform(-.1,.06)
            if D>.75:
                k=0;s=.095
                while k*s<D*.94:pl(t+k*s,p,v*(.62+.25*np.sin(np.pi*k*s/D)) if k else v,.5 if k*s<D*.8 else 1.6);k+=1
            else:
                if r.random()<.16 and D>.2:pl(t-.055,p+1,v*.55,.2)
                pl(t,p,v,min(1.6,D+.5))
                if D>.4 and r.random()<rich:pl(t+D/2,p,v*.62,1)
            if b%4==0 and r.random()<.45:pl(t,38+12 if p>62 else 45+12-7,.6,1.8)
    # вступление: свободный таксим
    tq,_=notes("D4z2D2|E/F/G2F E2D2-|D4 A2B/A/G|A4-A2z2|G/F/E F2 E/F/G A2|G/F/E/D/ E2 D4|",FD);line(tq,0,.2);line(n,i0)
    pat=[('D',0,1),('T',1,.8),('T',3,.85),('D',4,.95),('T',6,.85)];g=[(.5,.3),(1.5,.35),(2,.45),(2.5,.35),(3.5,.35),(5,.45),(5.5,.35),(6.5,.35),(7,.4),(7.5,.4)]
    for bar in range(int(tot-4-i0+16)//8):
        b0=i0-16+bar*8;lv=.45 if bar<2 else .85
        for k,x,v in pat:put(dr,drum(k,v*lv*r.uniform(.9,1.05),R),T(b0+x)+r.gauss(0,.004))
        for x,v in g:
            if r.random()<.62:put(dr,drum('k',v*lv*r.uniform(.7,1.1),R),T(b0+x)+r.gauss(0,.005))
        if bar%4==3:
            for x in np.arange(6,8,.25):put(dr,drum('T' if x%.5 else 'k',.55*lv,R),T(b0+x))
    t=T(tot-4);put(dr,drum('D',1,R),t)
    for p in(38,45,50,57,62):pl(t+.02*(p-38)/12,p+12,.9,2.6)
    o=filt(filt(filt(filt(o,'pk',210,5,1.2),'pk',480,3,1.4),'hs',5200,-7),'hp',70);dr=filt(dr,'hp',55)
    return mix([(o,0,-.12),(dr,-4.5,.2)],'oud.mp3',.12,.9,T(tot)+2)
if __name__=='__main__':
    import time
    for k in sys.argv[1:]:t=time.time();y=clap(globals()[k](),n=8+len(k)%4,seed=len(k));open('/tmp/x','w').close();subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','96k',k+'.mp3'],input=y.astype('<f4').tobytes());np.save(f'/tmp/mus_{k}.npy',y.astype(np.float16));print(k,round(time.time()-t),'с')
