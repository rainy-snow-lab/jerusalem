import sys,time,numpy as np,onnxruntime as o
from PIL import Image,ImageOps
M=np.array([.485,.456,.406],'f4');S=np.array([.229,.224,.225],'f4')
def load(i,w=280,h=504):
    im=Image.open(f'/root/work/kv/p/{i}.jpg').convert('RGB').resize((w,h),Image.LANCZOS);return (np.asarray(im,'f4')/255-M)/S
s=o.InferenceSession('/root/work/da3/base/model.onnx',providers=['CPUExecutionProvider'])
ids=[int(x) for x in sys.argv[2].split(',')]
x=np.stack([load(i) for i in ids]).transpose(0,3,1,2)[None].astype('f4');t=time.time()
d,c,E,K=s.run(None,{'pixel_values':x});print('сек',time.time()-t,d.shape,E.shape,K.shape)
np.savez(sys.argv[1],d=d[0],c=c[0],E=E[0],K=K[0],ids=ids)
for k,i in enumerate(ids):
    R,T=E[0,k,:,:3],E[0,k,:,3];C=-R.T@T;f=R.T@[0,0,1];print(i,'центр',C.round(2),'взгляд',f.round(2),'f',K[0,k,0,0].round(0),'глуб',np.percentile(d[0,k],[5,50,95]).round(2),'conf',np.median(c[0,k]).round(2))
