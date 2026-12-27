import time,numpy as np,onnxruntime as o
from PIL import Image
W,H=336,602;M=np.array([.485,.456,.406],'f4');S=np.array([.229,.224,.225],'f4')
def load(i):return (np.asarray(Image.open(f'/root/work/kv/p/{i}.jpg').convert('RGB').resize((W,H),Image.LANCZOS),'f4')/255-M)/S
s=o.InferenceSession('/root/work/da3/base/model.onnx',providers=['CPUExecutionProvider'])
wins=[list(range(a,a+8)) for a in (1,5,9,13,17)]
for k,w in enumerate(wins):
    x=np.stack([load(i) for i in w]).transpose(0,3,1,2)[None].astype('f4');t=time.time();d,c,E,K=s.run(None,{'pixel_values':x});np.savez(f'w{k}.npz',d=d[0],c=c[0],E=E[0],K=K[0],ids=w)
    C=np.array([-E[0,j,:,:3].T@E[0,j,:,3] for j in range(8)]);F=np.array([E[0,j,2,:3] for j in range(8)]);print(w,round(time.time()-t,1),C.round(2).tolist(),F.round(2).tolist())
