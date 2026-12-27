# Маленький оркестр: ноты -> живое исполнение -> MIDI для сэмплов MuseScore General (MIT) + свои струны и дарбука.
import re,random,struct,subprocess,numpy as np,os
from fractions import Fraction as F
SR=44100;SF='/usr/share/sounds/sf2/MuseScore_General_Full.sf2'
N=dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11)
def notes(s,key={},tr=0):
    """Строка в духе ABC, длительности в восьмых. Возвращает [(начало, длина, высота)] и общую длину."""
    o=[];t=F(0);bar={};tie=False
    for m in re.finditer(r"([_^=]*)([A-Ga-gz])([,']*)(\d*)(/?)(\d*)(-?)|(\|)",s.replace(' ','')):
        if m[8]:bar={};continue
        d=F(int(m[4] or 1));d=d/int(m[6] or 2) if m[5] else d
        if m[2]=='z':t+=d;continue
        n=m[2].upper()
        if m[1]:bar[n]=m[1].count('^')-m[1].count('_')
        p=60+N[n]+(12 if m[2].islower() else 0)+12*m[3].count("'")-12*m[3].count(',')+bar.get(n,key.get(n,0))+tr
        if tie and o and o[-1][2]==p:o[-1]=(o[-1][0],o[-1][1]+d,p)
        else:o.append((t,d,p))
        tie=bool(m[7]);t+=d
    return [(float(a),float(b),c) for a,b,c in o],float(t)
class Tempo:
    """Карта: восьмая -> секунды, с плавными изменениями темпа. pts=[(восьмая, четвертей в минуту)]"""
    def __init__(s,pts,L,sway=.0,seed=1):
        g=np.arange(0,L+64,.25);q=np.interp(g,[p[0] for p in pts],[p[1] for p in pts]);r=np.random.RandomState(seed)
        if sway:q=q*(1+sway*np.sin(g/16*np.pi-.8)+sway*.35*np.convolve(r.randn(len(g)),np.hanning(16)/6,'same'))
        s.g=g;s.t=np.concatenate([[0],np.cumsum(.25*30/q)[:-1]])
    def __call__(s,b):return float(np.interp(b,s.g,s.t))
class Part:
    def __init__(s,name,bank,prog,seed=1,drum=False):s.name=name;s.b=bank;s.p=prog;s.ev=[];s.r=random.Random(seed);s.ch=9 if drum else 0
    def cc(s,t,c,v):s.ev.append((max(0,t),1,bytes([0xB0|s.ch,c,int(max(0,min(127,v)))])))
    def bend(s,t,c):v=int(8192+c/200*8191);v=max(0,min(16383,v));s.ev.append((max(0,t),1,bytes([0xE0|s.ch,v&127,v>>7])))
    def note(s,t,d,p,v):
        t=max(0,t);s.ev.append((t,2,bytes([0x90|s.ch,p,int(max(1,min(127,v)))])));s.ev.append((t+d,0,bytes([0x80|s.ch,p,0])))
    def sing(s,ns,T,vol=90,vib=16,orn=.0,leg=.97,slide=.2,dyn=None,octv=0,late=.0,rate=5.6):
        """Певучий голос: дыхание фразы, вибрато с запаздыванием, подъезды и форшлаги."""
        r=s.r;s.bend(0,0);prev=None
        for i,(b,d,p) in enumerate(ns):
            p+=octv;t=T(b)+late+r.gauss(0,.008);e=T(b+d)+late;D=e-t;nx=ns[i+1] if i+1<len(ns) else None;gap=nx and nx[0]-b-d>.01 or not nx
            beat=b%8;acc=7 if beat==0 else 3 if beat==4 else 0;ph=np.sin(np.pi*((b%32)/32))*9;L=vol+ph+acc+(p-69)*.35+r.gauss(0,2.5)
            if dyn:L*=dyn(b)
            if orn and D>.16 and r.random()<orn and (prev is None or abs(prev-p)<8):
                g=.05+.02*r.random();q=p+(1 if r.random()<.6 else 2);s.note(t-.012,g,q,L*.8);t+=g*.75
            elif prev and slide and abs(prev-p)>=3 and D>.22 and r.random()<slide*1.6:
                for k in range(8):s.bend(t+k*.012,-(90 if p>prev else -70)*(1-k/7)**1.5)
            o=1.03 if (not gap and D>.12) else (.80 if D>.3 else .72);s.note(t,D*leg*o if not gap else D*.9,p,min(120,L*.92+8))
            st=.02;n=max(2,int(D/st))
            for k in range(n):
                x=k/n;sw=(.80+.20*np.sin(np.pi*min(1,x*1.15+.08))) if D>.35 else .95;s.cc(t+k*st,2,L*sw*1.12);s.cc(t+k*st,11,min(127,L*sw*1.18))
                if D>.30:
                    a=vib*min(1,max(0,(k*st-.13)/.22))*(1-.25*x);s.bend(t+k*st+.1*(k<1),a*np.sin(2*np.pi*rate*(1+.04*np.sin(k*.05))*k*st))
            s.bend(e-.004,0);prev=p
    def midi(s,f):
        s.ev.sort(key=lambda e:(e[0],e[1]));tr=bytearray();last=0
        def vl(n):
            o=[n&127];n>>=7
            while n:o.append(n&127|128);n>>=7
            return bytes(reversed(o))
        for c in([0xB0|s.ch,0,s.b if not s.ch else 0],[0xB0|s.ch,32,0],[0xC0|s.ch,s.p],[0xB0|s.ch,7,110]):tr+=b'\0'+bytes(c)
        for t,_,b in s.ev:k=round(t*1000);tr+=vl(k-last)+b;last=k
        tr+=vl(2500)+b'\xff\x2f\0';open(f,'wb').write(b'MThd'+struct.pack('>IHHh',6,0,1,500)+b'MTrk'+struct.pack('>I',len(tr)+7)+b'\0\xff\x51\x03'+(500000).to_bytes(3,'big')+tr)
def wav(f):
    import scipy.io.wavfile as w;r,d=w.read(f);return d.astype(np.float32)/(32768 if d.dtype==np.int16 else 1)
def render(parts,tag):
    P=[]
    for i,p in enumerate(parts):
        b=f'/tmp/mus_{tag}_{i}';p.midi(b+'.mid');P.append((p,b,subprocess.Popen(['fluidsynth','-ni','-q','-R','0','-C','0','-g','0.7','-r',str(SR),'-o','synth.midi-bank-select=mma' if p.b>127 else 'synth.midi-bank-select=gs','-F',b+'.wav',SF,b+'.mid'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)))
        if len(P)%3==0:P[-1][2].wait()
    r={}
    for p,b,q in P:
        q.wait();r[p.name]=wav(b+'.wav');os.remove(b+'.wav');os.remove(b+'.mid')
    return r
def filt(x,kind,f,g=0,q=.7):
    from scipy.signal import lfilter
    A=10**(g/40);w=2*np.pi*f/SR;c,s=np.cos(w),np.sin(w);al=s/2/q
    if kind=='lp':b=[(1-c)/2,1-c,(1-c)/2];a=[1+al,-2*c,1-al]
    elif kind=='hp':b=[(1+c)/2,-(1+c),(1+c)/2];a=[1+al,-2*c,1-al]
    elif kind=='pk':b=[1+al*A,-2*c,1-al*A];a=[1+al/A,-2*c,1-al/A]
    elif kind=='hs':k=2*np.sqrt(A)*al;b=[A*((A+1)+(A-1)*c+k),-2*A*((A-1)+(A+1)*c),A*((A+1)+(A-1)*c-k)];a=[(A+1)-(A-1)*c+k,2*((A-1)-(A+1)*c),(A+1)-(A-1)*c-k]
    return lfilter(np.array(b)/a[0],np.array(a)/a[0],x,axis=0).astype(np.float32)
def room(x,wet=.12,t=.9,seed=3,lp=5200):
    from scipy.signal import fftconvolve
    n=int(SR*t*1.3);r=np.random.RandomState(seed);e=np.exp(-6.9*np.arange(n)/SR/t);h=r.randn(n,2)*e[:,None];h[:int(.012*SR)]=0
    for d,g in((.013,.9),(.021,.7),(.034,.55),(.049,.4)):
        for c in(0,1):h[int(d*(1+.11*c)*SR),c]+=g*9
    h=filt(filt(h.astype(np.float32),'lp',lp),'hp',180);h/=np.sqrt((h**2).sum(0));m=x.mean(1);y=np.stack([fftconvolve(m,h[:,c])[:len(x)] for c in(0,1)],1);return x+wet*y.astype(np.float32)
def pan(x,p):
    m=x.mean(1) if x.ndim>1 else x;a=(p+1)*np.pi/4;w=.35*(x-x.mean(1,keepdims=True)) if x.ndim>1 else 0;return np.stack([m*np.cos(a),m*np.sin(a)],1)*1.41+w
def rms(x):
    m=np.abs(x).max(1) if x.ndim>1 else np.abs(x);k=m>m.max()*.03;return np.sqrt((x[k]**2).mean()+1e-12)
def mix(tr,out,wet=.12,t=.9,length=None,lufs=.12):
    n=int(length*SR) if length else max(len(x) for x,_,_ in tr);y=np.zeros((n,2),np.float32)
    for x,db,p in tr:x=pan(x,p);x=x/rms(x)*10**(db/20)*.1;m=min(n,len(x));y[:m]+=x[:m]
    y=room(y,wet,t);y=filt(y,'hp',45);y=y/rms(y)*lufs;y=np.tanh(y*1.05)/1.05;k=int(1.2*SR);y[-k:]*=np.linspace(1,0,k)[:,None]**1.5;pk=np.abs(y).max();y*=min(1,.95/pk)
    p=subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','96k',out],input=y.astype('<f4').tobytes());print(out,round(n/SR,1),'c пик',round(float(pk),2),os.path.getsize(out)//1024,'К');return y
# ---- щипковые струны своим расчётом
def pluck(f,d,v,bright=.5,body=((180,5),(330,4),(520,3)),pos=.18,seed=0,fall=.9965):
    from scipy.signal import lfilter
    n=int(SR*d);r=np.random.RandomState(seed);P=SR/f;K=int(P);fr=P-K-.5
    if fr<0:K-=1;fr+=1
    ex=r.uniform(-1,1,K);ex=lfilter([1-(.75-.6*bright*v)],[1,-(.75-.6*bright*v)],ex);k=max(1,int(K*pos));ex=ex-np.roll(ex,k);ex/=np.abs(ex).max()+1e-9
    c=(1-fr)/(1+fr);s=.5;x=np.zeros(n);x[:min(n,K)]=ex[:n];g=fall**(1 if f>180 else .55)
    # петля: среднее соседей и дробная задержка в одном знаменателе
    num=np.zeros(K+3);den=np.zeros(K+3);A=np.array([1,c]);H=g*np.convolve([s,1-s],[c,1]);den[0:2]+=A;den[K:K+3]-=H;y=lfilter([1,c],den,x);y*=np.minimum(1,np.arange(n)/40)*np.minimum(1,(n-np.arange(n))/1500);return (y*v).astype(np.float32)
def drum(kind,v,r):
    n=int(SR*(.55 if kind=='D' else .22));t=np.arange(n)/SR;w=r.randn(n)
    if kind=='D':y=np.sin(2*np.pi*(92*t+9*(1-np.exp(-t*34))/3.4))*np.exp(-t*8.5)+.35*np.sin(2*np.pi*188*t)*np.exp(-t*19)+.10*filt(w,'lp',1800)*np.exp(-t*70)
    elif kind=='T':y=.5*sum(a*np.sin(2*np.pi*f*t+i)*np.exp(-t*q) for i,(f,a,q) in enumerate(((392,.55,26),(815,.7,34),(1310,.5,42),(2140,.35,60))))+.55*filt(filt(w,'hp',1500),'lp',8000)*np.exp(-t*95)
    else:y=.30*sum(a*np.sin(2*np.pi*f*t+i)*np.exp(-t*q) for i,(f,a,q) in enumerate(((430,.4,40),(890,.7,55),(1500,.5,70))))+.40*filt(filt(w,'hp',2200),'lp',9000)*np.exp(-t*130)
    return (y*v).astype(np.float32)
