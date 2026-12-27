# исправление объектива, окна по 10 кадров через Depth Anything 3 -> позы и глубины
import sys,os,json,time,numpy as np,cv2,onnxruntime as o
S=sys.argv[1];D=f'/root/work/mly/{S}';L=json.load(open(D+'/meta.json'));W,H=int(sys.argv[2]),int(sys.argv[3]);sel=[int(i) for i in sys.argv[4].split(',')] if len(sys.argv)>4 and sys.argv[4]!='all' else range(len(L));L=[L[i] for i in sel]
os.makedirs(S,exist_ok=True);M=np.array([.485,.456,.406],'f4');SD=np.array([.229,.224,.225],'f4');X=[];meta=[]
for r in L:
    im=cv2.imread(f"{D}/{r['id']}.jpg");h,w=im.shape[:2];f,k1,k2=r['camera_parameters'];m=max(w,h);K=np.array([[f*m,0,w/2],[0,f*m,h/2],[0,0,1]]);dc=np.array([k1,k2,0,0.]);K2,_=cv2.getOptimalNewCameraMatrix(K,dc,(w,h),0);fz=(K2[0,0]+K2[1,1])/2;K2=np.array([[fz,0,w/2],[0,fz,h/2],[0,0,1]]);u=cv2.undistort(im,K,dc,None,K2);fn=f"{S}/{r['id']}.jpg";cv2.imwrite(fn,u,[cv2.IMWRITE_JPEG_QUALITY,94])
    X.append(((cv2.resize(u,(W,H),interpolation=cv2.INTER_AREA)[:,:,::-1]/255-M)/SD).astype('f4').transpose(2,0,1));g=r['computed_geometry']['coordinates'];meta.append(dict(id=r['id'],f=fz,w=w,h=h,rot=r['computed_rotation'],x=(g[0]-35.2278)*94600,z=-(g[1]-31.7767)*110900,cl=r['sfm_cluster']['id']))
json.dump(meta,open(S+'/meta.json','w'));n=len(X);N=9;st=6;s=o.InferenceSession('/root/work/da3/base/model.onnx',providers=['CPUExecutionProvider']);k=0;a=0
while True:
    a=min(a,max(0,n-N));t=time.time()
    if os.path.exists(f'{S}/w{k}.npz') and int(np.load(f'{S}/w{k}.npz')['a'])==a:
        k+=1
        if a+N>=n:break
        a+=st;continue
    d,c,E,K=s.run(None,{'pixel_values':np.stack(X[a:a+N])[None]});np.savez(f'{S}/w{k}.npz',a=a,d=d[0],c=c[0],E=E[0],K=K[0])
    C=np.array([-E[0,j,:,:3].T@E[0,j,:,3] for j in range(d.shape[1])]);G=np.array([[m['x'],m['z']] for m in meta[a:a+N]]);print(k,a,round(time.time()-t,1),'масштаб м/ед',(np.linalg.norm(G[-1]-G[0])/np.linalg.norm(C[-1]-C[0])).round(2),'f',K[0,:,0,0].mean().round(0),'ожид',round(meta[a]['f']/meta[a]['w']*W),'conf',np.median(c).round(2),flush=True);k+=1
    if a+N>=n:break
    a+=st
