# точные позы: SIFT + сборка сцены COLMAP по исправленным снимкам
import pycolmap,sys,os,shutil,json,numpy as np,cv2,time
S=sys.argv[1];OV=int(sys.argv[2]) if len(sys.argv)>2 else 10;M=json.load(open(S+'/meta.json'));D=S+'/sfm';shutil.rmtree(D,ignore_errors=True);os.makedirs(D+'/im')
RA=[int(v) for v in sys.argv[3].split('-')] if len(sys.argv)>3 else [0,9999]
for i,m in enumerate(M):
    if not RA[0]<=i<=RA[1]:continue
    im=cv2.imread(f"{S}/{m['id']}.jpg");h,w=im.shape[:2];s=1400/w;cv2.imwrite(f'{D}/im/{i:03d}.jpg',cv2.resize(im,(1400,round(h*s)),interpolation=cv2.INTER_AREA),[1,95]);f=m['f']/m['w']*1400;H=round(h*s)
t=time.time();db=D+'/db.db'
ro=pycolmap.ImageReaderOptions();ro.camera_model='PINHOLE' if 0 else 'SIMPLE_RADIAL';ro.camera_params=f'{f},700,{H/2},0'
eo=pycolmap.FeatureExtractionOptions();eo.use_gpu=False;eo.sift.max_num_features=6000
pycolmap.extract_features(db,D+'/im',camera_mode=pycolmap.CameraMode.SINGLE,reader_options=ro,extraction_options=eo,device=pycolmap.Device.cpu);print('точки',round(time.time()-t),flush=True)
mo=pycolmap.FeatureMatchingOptions();mo.use_gpu=False
po=pycolmap.SequentialPairingOptions();po.overlap=OV;po.quadratic_overlap=False
pycolmap.match_sequential(db,matching_options=mo,pairing_options=po,device=pycolmap.Device.cpu);print('пары',round(time.time()-t),flush=True)
io=pycolmap.IncrementalPipelineOptions();io.multiple_models=False;io.min_model_size=5;io.extract_colors=False
r=pycolmap.incremental_mapping(db,D+'/im',D,options=io);print('сборка',round(time.time()-t))
for k,q in r.items():print(k,q.summary());[print(c) for c in q.cameras.values()]
