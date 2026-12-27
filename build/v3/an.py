import numpy as np,json,subprocess,glob,os
from PIL import Image,ImageDraw
M=json.load(open('all.json'));fs=sorted(glob.glob('clips/*.wav'))
order=[i for l in open('cand.txt') for i in l.split()[1:]]+['342254','55054','405140']
T=[]
for i in order:
    f=f'clips/{i}.wav'
    if not os.path.exists(f) or os.path.getsize(f)<99: print('missing',i);continue
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','22050','-f','s16le','-'],capture_output=True).stdout,np.int16)/32768
    d=len(x)/22050; n=512; k=max(1,(len(x)-n)//256); idx=np.arange(k)[:,None]*256+np.arange(n); 
    if len(x)<n+300: continue
    S=20*np.log10(np.abs(np.fft.rfft(x[idx]*np.hanning(n),axis=1))+1e-3); im=np.clip((S.T[::-1]+30)/70,0,1)*255
    r=np.sqrt((x[idx]**2).mean(1)); im=Image.fromarray(im.astype('uint8')).resize((240,90)); c=Image.new('L',(246,110)); c.paste(im,(0,20)); dr=ImageDraw.Draw(c); dr.text((0,0),f"{i} {M[i][1][:20]}",255); dr.text((0,9),f"{d:.1f}s rms{20*np.log10(r.mean()+1e-6):.0f} pk{abs(x).max():.2f}",200)
    e=np.interp(np.linspace(0,1,240),np.linspace(0,1,k),r/r.max()); [dr.line((q,110,q,110-e[q]*18),255) for q in range(240)]
    T.append(c)
W=8;H=(len(T)+W-1)//W;o=Image.new('L',(246*W,112*H))
for j,c in enumerate(T):o.paste(c,(j%W*246,j//W*112))
o.save('/tmp/spec.png');print(len(T),o.size)
