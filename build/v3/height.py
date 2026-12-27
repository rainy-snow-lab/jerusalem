# Высоты рельефа из карт нормалей (бесшовное интегрирование через БПФ) + мелкая фактура из яркости.
import numpy as np
from PIL import Image
S=512
for i in range(17):
    n=np.asarray(Image.open(f'tex/n{i}.jpg').convert('RGB').resize((S,S),Image.LANCZOS),np.float32)/127.5-1
    # растр сверху вниз: y нормали смотрит вверх
    gx=-n[...,0]; gy=n[...,1]
    fx=np.fft.fftfreq(S)*2*np.pi; X,Y=np.meshgrid(fx,fx); D=X*X+Y*Y; D[0,0]=1
    H=(-1j*X*np.fft.fft2(gx)-1j*Y*np.fft.fft2(gy))/(D+1e-4)
    H*=1-np.exp(-(np.hypot(X,Y)/(2*np.pi/S*1.6))**2)   # убрать самые длинные волны
    h=np.real(np.fft.ifft2(H)); a,b=np.percentile(h,[1.5,98.5]); h=np.clip((h-a)/(b-a),0,1)
    Image.fromarray((h*255).astype(np.uint8)).save(f'tex/h{i}.jpg',quality=82)
    print(i,round(float(h.mean()),2),end=' ')
