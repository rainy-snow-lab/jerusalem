# Звуки трамвая Alstom Citadis 302 (Freesound): дополняет ../game/snd/s.b64.json, остальное не трогает.
import json,subprocess,base64,sys,os,numpy as np
from scipy.signal import butter,sosfiltfilt
FS=os.environ.get('FS','/tmp/tr/fs/');SR=32000;OUT='../game/snd/s.b64.json';P=json.load(open(OUT))
def rd(i,a=0,b=None,af=None):
    c=['ffmpeg','-v','error','-ss',str(a)]+(['-t',str(b-a)] if b else [])+['-i',f'{FS}{i}.mp3','-ac','1','-ar',str(SR)]+(['-af',af] if af else [])+['-f','f32le','-']
    return np.frombuffer(subprocess.run(c,capture_output=True).stdout,np.float32).astype(float)
def flat(x,w=.5,k=.85): # ровная громкость, чтобы петля не дышала
    n=int(w*SR);e=np.sqrt(np.convolve(x**2,np.hanning(n)/np.hanning(n).sum(),'same')+1e-10);return x*(np.sqrt((x**2).mean())/e)**k
def rms(x,db): x=x*(10**(db/20)/np.sqrt((x**2).mean()+1e-12));return np.tanh(x*1.05)/1.05 if abs(x).max()>.89 else x
def peak(x,p=.89): return x*(p/abs(x).max())
def fade(x,a,b): x=x.copy();n=int(a*SR);m=int(b*SR);x[:n]*=np.sin(np.linspace(0,np.pi/2,n));x[-m:]*=np.cos(np.linspace(0,np.pi/2,m));return x
def join(a,b,f): n=int(f*SR);t=np.linspace(0,np.pi/2,n);return np.concatenate([a[:-n],a[-n:]*np.cos(t)+b[:n]*np.sin(t),b[n:]])
def loop(x,f,pad=.25):
    n=int(f*SR);L=len(x)-n;t=np.linspace(0,np.pi/2,n);y=x[:L].copy();y[:n]=x[:n]*np.sin(t)+x[L:]*np.cos(t);p=int(pad*SR);return np.concatenate([y[-p:],y,y[:p]]),(pad,pad+L/SR)
def hp(x,f): return sosfiltfilt(butter(4,f,'hp',fs=SR,output='sos'),x)
def bp(x,a,b): return sosfiltfilt(butter(4,[a,b],'bp',fs=SR,output='sos'),x)
def lp(x,f): return sosfiltfilt(butter(4,f,'lp',fs=SR,output='sos'),x)
def put(k,x,br,l=None):
    d=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a',f'{br}k','-write_xing','0','-f','mp3','-'],input=x.astype(np.float32).tobytes(),capture_output=True).stdout
    P[k]={'d':base64.b64encode(d).decode(),**({'l':l} if l else {})};print(k,f'{len(x)/SR:.1f} с',len(d)//1000,'КБ rms %.0f пик %.2f'%(20*np.log10(np.sqrt((x**2).mean())),abs(x).max()))
def L(k,x,db,f,br): y,l=loop(x,f);put(k,rms(y,db),br,l)
# снаружи: проезд в Ле-Мане, три тележки мимо микрофона
L('tram',flat(hp(rd(458858,6.7,12.0),45),.7,.9),-20,.9,72)
# в салоне: езда и стоянка, Роттердам
L('trin',flat(hp(rd(381810,8.2,16.4,'equalizer=f=1000:t=q:w=9:g=-7'),35),.7,.85),-19,1.1,72)
L('tridle',flat(hp(rd(56878,42.3,47.5),35),.8,.6),-25,1.0,56)
# трогается от остановки: снаружи Барселона, в салоне Роттердам
put('trgo',fade(rms(hp(rd(186035,30.6,35.3,'afftdn=nr=8:nf=-38,equalizer=f=8000:t=q:w=20:g=-30'),70),-20),.7,1.4),64)
put('trgi',fade(rms(hp(rd(56878,64.2,72.5),90),-21),.6,2.2),64)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'tram2.py')).read())
P.pop('doors',None)
json.dump(P,open(OUT,'w'));print(os.path.getsize(OUT)//1000,'КБ')
