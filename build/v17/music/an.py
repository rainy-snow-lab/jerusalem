import numpy as np,sys
from scipy.signal import stft
from PIL import Image
R=[]
for k in sys.argv[1:]:
    y=np.load(f'/tmp/mus_{k}.npy').astype(np.float32).mean(1);y=y[44100*20:44100*34]
    f,t,Z=stft(y,44100,nperseg=4096,noverlap=3072);S=20*np.log10(np.abs(Z)+1e-5);i=np.round(4096/44100*np.geomspace(60,9000,300)).astype(int);S=S[i][::-1];S=np.clip((S+85)/60,0,1);im=Image.fromarray((S*255).astype(np.uint8)).resize((1400,230));R.append(im)
    e=np.sqrt(np.convolve(y**2,np.ones(2205)/2205,'same'))[::2205];print(k,'громкость дБ',np.round(20*np.log10(e[::6]+1e-5)).astype(int).tolist())
o=Image.new('L',(1400,235*len(R)))
for j,im in enumerate(R):o.paste(im,(0,j*235))
o.save('/tmp/spec.png')
