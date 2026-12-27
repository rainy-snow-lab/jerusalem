# позы и глубины: многокадровая модель + уточнение краёв одиночной
import sys,time,numpy as np,onnxruntime as o
from PIL import Image
P='/root/work/kv/p/%d.jpg';M=np.array([.485,.456,.406],'f4');S=np.array([.229,.224,.225],'f4')
mode=sys.argv[1]
if mode=='mv':
    ids=[int(i) for i in sys.argv[3].split(',')];W,H=int(sys.argv[4]),int(sys.argv[5])
    x=np.stack([(np.asarray(Image.open(P%i).convert('RGB').resize((W,H),Image.LANCZOS),'f4')/255-M)/S for i in ids]).transpose(0,3,1,2)[None].astype('f4')
    so=o.SessionOptions();so.intra_op_num_threads=int(sys.argv[6]) if len(sys.argv)>6 else 4
    d,c,E,K=o.InferenceSession('/root/work/da3/base/model.onnx',so,providers=['CPUExecutionProvider']).run(None,{'pixel_values':x});np.savez(sys.argv[2],d=d[0],c=c[0],E=E[0],K=K[0],ids=ids)
    for j,i in enumerate(ids):print(i,(-E[0,j,:,:3].T@E[0,j,:,3]).round(2),E[0,j,2,:3].round(2),float(np.median(c[0,j]).round(1)))
else:
    s=o.InferenceSession('/root/work/da3/mono/mono.onnx',providers=['CPUExecutionProvider'])
    for i in range(1,25):
        x=((np.asarray(Image.open(P%i).convert('RGB').resize((518,518),Image.LANCZOS),'f4')/255-M)/S).transpose(2,0,1)[None].astype('f2');t=time.time();y=s.run(None,{'input':x})[0][0,0].astype('f4');np.save(f'mono{i}.npy',y)
        if i<3:print(i,time.time()-t,y.min(),y.max(),(y<=0.001).mean(),flush=True)
