# Позы камеры вдоль стены: исправление объектива + COLMAP
import pycolmap,json,os,shutil,numpy as np,cv2,time
S='/root/work/mly/s_wall';M=sorted(json.load(open(S+'/meta.json')),key=lambda m:m['i']);D='/root/work/gsv/s_wall';shutil.rmtree(D,ignore_errors=True);os.makedirs(D+'/im');os.makedirs(D+'/full')
for m in M:
    im=cv2.imread(f"{S}/{m['i']:02d}.jpg");h,w=im.shape[:2];f,k1,k2=m['camera_parameters'];mm=max(w,h);K=np.array([[f*mm,0,w/2],[0,f*mm,h/2],[0,0,1]]);u=cv2.undistort(im,K,np.array([k1,k2,0,0.]));cv2.imwrite(f"{D}/full/{m['i']:02d}.jpg",u,[1,95]);s=1600/w;cv2.imwrite(f"{D}/im/{m['i']:02d}.jpg",cv2.resize(u,(1600,round(h*s)),interpolation=cv2.INTER_AREA),[1,95])
print(w,h,f,flush=True);t=time.time();db=D+'/db.db';H=round(h*s);mm=max(1600,H)
ro=pycolmap.ImageReaderOptions();ro.camera_model='SIMPLE_RADIAL';ro.camera_params=f'{f*mm},800,{H/2},0';eo=pycolmap.FeatureExtractionOptions();eo.use_gpu=False;eo.sift.max_num_features=6000
pycolmap.extract_features(db,D+'/im',camera_mode=pycolmap.CameraMode.SINGLE,reader_options=ro,extraction_options=eo,device=pycolmap.Device.cpu);print('точки',round(time.time()-t),flush=True)
mo=pycolmap.FeatureMatchingOptions();mo.use_gpu=False;po=pycolmap.SequentialPairingOptions();po.overlap=5;po.quadratic_overlap=False
pycolmap.match_sequential(db,matching_options=mo,pairing_options=po,device=pycolmap.Device.cpu);print('пары',round(time.time()-t),flush=True)
io=pycolmap.IncrementalPipelineOptions();io.min_model_size=4;io.multiple_models=True;io.extract_colors=False
r=pycolmap.incremental_mapping(db,D+'/im',D,options=io);print('сборка',round(time.time()-t))
for k,q in r.items():print(k,q.num_reg_images(),sorted(i.name for i in q.images.values())[:60],q.compute_mean_reprojection_error())
