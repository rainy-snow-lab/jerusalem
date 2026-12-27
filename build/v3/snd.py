# Записи из FSD50K (Freesound, CC0 и CC BY) -> короткие mp3 в base64: бесшовные петли и одиночные звуки.
import numpy as np,subprocess,json,base64,os
SR=32000; M=json.load(open('all.json'))
def rd(i,a=0,b=None,af=None):
    c=['ffmpeg','-v','error','-ss',str(a)]+(['-t',str(b-a)] if b else [])+['-i',f'clips/{i}.wav','-ac','1','-ar',str(SR)]+(['-af',af] if af else [])+['-f','f32le','-']
    return np.frombuffer(subprocess.run(c,capture_output=True).stdout,np.float32).copy()
def nrm(x,rms=None,pk=.89):
    x=x-x.mean(); 
    if rms: x=x*(10**(rms/20)/np.sqrt((x**2).mean()+1e-12)); x=np.tanh(x*1.05)/1.05 if abs(x).max()>pk else x; return x
    return x*(pk/abs(x).max())
def loop(x,f=1.0,pad=.25): # перекрёстное сшивание конца с началом, запас по краям для кодека
    n=int(f*SR); L=len(x)-n; t=np.linspace(0,np.pi/2,n); y=x[:L].copy(); y[:n]=x[:n]*np.sin(t)+x[L:]*np.cos(t); p=int(pad*SR); return np.concatenate([y[-p:],y,y[:p]]),(pad,pad+L/SR)
def fade(x,a=.004,b=.05):
    a=int(a*SR);b=int(b*SR);x=x.copy();x[:a]*=np.linspace(0,1,a);x[-b:]*=np.linspace(1,0,b);return x
P={};used=set()
def put(k,x,i,br,lp=None):
    d=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a',f'{br}k','-write_xing','0','-f','mp3','-'],input=x.astype(np.float32).tobytes(),capture_output=True).stdout
    P[k]={'d':base64.b64encode(d).decode(),**({'l':lp} if lp else {})}; used.update(i if isinstance(i,list) else [i]); print(k,f'{len(x)/SR:.1f}s',len(d)//1000,'KB rms %.0f'%(20*np.log10(np.sqrt((x**2).mean()))))
DN='dynaudnorm=f=400:g=15:m=8'
def L(k,i,a,b,rms=-22,f=1.2,af=None,br=56):
    x,l=loop(nrm(rd(i,a,b,af),rms),f); put(k,x,str(i),br,l)
L('market',102821,1,29,af='highpass=90,'+DN); L('crowd',72006,1,25,af='highpass=90,'+DN); L('street',425077,1,18.5,af='highpass=50')
L('birds',32855,.5,20.5,af='highpass=500'); L('night',395207,2,20,af='highpass=2300'); L('rain',65338,1,22,af='highpass=80,'+DN,br=64)
L('tram',398683,8.5,13.5,f=.8,af=DN); L('squeal',417658,8,14,f=.8,af='highpass=700,'+DN); L('bus',54909,1,9,f=.8,af='highpass=35'); L('car',257028,3.6,6.8,f=.8,af=DN); L('moped',168768,1,7,f=.6,af=DN); L('purr',64004,.2,2.4,f=.3)
def S(k,i,a,b,pk=.89,af=None,br=64,o=.15): put(k,fade(nrm(rd(i,a,b,af),None,pk),.004,o),str(i),br)
S('bells',394152,0,21,af='highpass=150,afftdn=nr=12',o=2.5); S('carillon',269394,0,23,af='highpass=250,afftdn=nr=14',o=2.5); S('doors',12674,.3,7.6,o=.3); S('hiss',253973,.6,3.4,o=.5); S('horn',66586,0,.9); S('bike',383595,0,2.4,o=.8)
S('meow1',334435,0,1.6,o=.2); S('meow2',202407,0,2.9,o=.3); S('meow3',54058,0,.68,o=.08); S('flap',231270,4.2,9.3,af='highpass=200',o=1.2); S('coo',55054,.3,5.3,af='highpass=180,afftdn=nr=10',o=.5); S('sing',4250,.2,9,af='highpass=900',o=.6)
S('thunder1',394070,.9,4.6,o=1.2); S('thunder2',394071,2,14,o=3)
def hits(i,n,af=None,mn=.28,ln=.32):
    x=rd(i,0,None,af);w=160;e=np.sqrt((x[:len(x)//w*w].reshape(-1,w)**2).mean(1));T=np.percentile(e,99)*.45;o=[];l=-9e9
    for j in range(1,len(e)):
        if e[j]>T and e[j-1]<=T and j*w-l>mn*SR: o.append(j);l=j*w
    r=[]
    for j in o:
        s=max(0,j*w-int(.02*SR)); y=x[s:s+int(ln*SR)]
        if len(y)>=ln*SR*.9: r.append(y)
    r.sort(key=lambda y:-abs(y).max()); return r[:n]
def steps(k,src,af=None):
    n=0
    for i,c in src:
        for y in hits(i,c,af): put(f'{k}{n}',fade(nrm(y,None,.8),.003,.09),str(i),64); n+=1
    print(k,n)
steps('stone',[(422756,2),(422762,1),(371015,3)]); steps('soft',[(72030,6)],'afftdn=nr=10')
json.dump(P,open('../game/snd/s.b64.json','w')); print(os.path.getsize('../game/snd/s.b64.json')//1000,'KB')
json.dump([[i,M[i][1],M[i][3],M[i][2]] for i in sorted(used,key=int)],open('used.json','w'),ensure_ascii=False); print(open('used.json').read())
