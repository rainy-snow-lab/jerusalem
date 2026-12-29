# Живые записи → snd/m_*.b64.json: обрезка, ровная громкость, аплодисменты в последние 4,6 с (см. js/clap.js APP)
import subprocess,json,base64,numpy as np,sys,re
SR=44100;S=sys.argv.pop(1)+'/';OUT=sys.argv.pop(1)+'/' # mk.py каталог_исходников каталог_snd [имена]
T={ # имя: файл, начало, конец, затухание
'uskudar':('fma/837_59_Turku_Nom_Uskudara_Gideriken.mp3',0,999,.3),'rampi':('fma/837_63_Turku_Nom_Rampi_Rampi.mp3',0,999,.3),
 'lchaim':('fma/260_18_Rozsa_has_L_chaim.mp3',9.5,138,3),'nacht':('fma/260_16_Rozsa_has_Nacht_en_gan_Eden.mp3',0,139,3),
 'golden':('fma/260_28_Rozsa_has_Goldenshteyn.mp3',2.2,134.6,.3),'asmar':('fma/837_61_Turku_Nom_Mastoom_Mastoom_Asmar_Asmar.mp3',0,240.2,.3),
 'doulab':('fma/30_7_Zikrayat_Doulab_Nahawand_Murassaa.mp3',.45,205,5),'dror':('dl/Dror_Yikra_Georgia_Style.ogg',0,999,.3),'damari':('dl/Truth_God_Your_Name.ogg',0,999,.5)}
def dec(b=None,f=None,a=()):
    r=subprocess.run(['ffmpeg','-v','error','-i',f or '-',*a,'-f','f32le','-ar',str(SR),'-ac','2','-'],input=b,capture_output=True);assert r.returncode==0,r.stderr;return np.frombuffer(r.stdout,'<f4').reshape(-1,2).copy()
clap=dec(f=__file__.replace('mk.py','claps.flac'))[-int(4.6*SR):] # хлопки из прежней дорожки: под ними музыки нет
def lufs(y):
    e=subprocess.run(['ffmpeg','-hide_banner','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','ebur128=framelog=quiet','-f','null','-'],input=y.astype('<f4').tobytes(),capture_output=True).stderr.decode();return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',e)[-1])
for k in sys.argv[1:] or T:
    f,a,b,fo=T[k];y=dec(f=S+f);y=y[int(a*SR):int(min(b*SR,len(y)))];n=int(fo*SR);y[-n:]*=np.cos(np.linspace(0,np.pi/2,n))[:,None]**2;m=int(.02*SR) if a<1 else int(.6*SR);y[:m]*=np.linspace(0,1,m)[:,None]
    y*=10**((-16.1-lufs(y))/20);p=np.abs(y).max()
    if p>.89: # мягкий ограничитель
        y=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','alimiter=limit=0.84:level=0:attack=4:release=80','-f','f32le','-'],input=y.astype('<f4').tobytes(),capture_output=True).stdout,'<f4').reshape(-1,2).copy()
    if k!='damari': y=np.concatenate([y,np.zeros((int(.15*SR),2),'f'),clap])
    q=['-ac','1','-b:a','64k'] if k=='damari' else ['-b:a','96k']
    o=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-map_metadata','-1','-c:a','libmp3lame',*q,'-f','mp3','-'],input=y.astype('<f4').tobytes(),capture_output=True).stdout
    z=dec(o);json.dump({'d':base64.b64encode(o).decode()},open(OUT+f'm_{k}.b64.json','w'));print(k,round(len(z)/SR,1),'с, LUFS',lufs(z),'пик',round(float(np.abs(z).max()),2),round(len(o)*4/3e6,2),'МБ',flush=True)
