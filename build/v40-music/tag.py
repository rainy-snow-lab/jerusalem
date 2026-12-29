# AST-разметка: что слышно в записи (инструменты, голос), громкость, динамика
import sys,json,numpy as np,subprocess,onnxruntime as ort,re
so=ort.SessionOptions();so.intra_op_num_threads=1
S=ort.InferenceSession('m/model_quantized.onnx',so);L=json.load(open('m/config.json'))['id2label'];inp=S.get_inputs()[0].name
def mel():
    f=np.linspace(0,8000,257);m=lambda x:1127*np.log(1+x/700);p=np.linspace(m(20),m(8000),130);F=np.zeros((128,257));mf=m(f)
    for i in range(128): F[i]=np.maximum(0,np.minimum((mf-p[i])/(p[i+1]-p[i]),(p[i+2]-mf)/(p[i+2]-p[i+1])))
    return F
M=mel();w=np.hanning(400)
def feat(x):
    n=1024;x=x*1.0;fr=np.stack([x[i*160:i*160+400] for i in range(n)]);fr=fr-fr.mean(1,keepdims=True);fr=np.concatenate([fr[:,:1]*.03,fr[:,1:]-.97*fr[:,:-1]],1)*w
    P=np.abs(np.fft.rfft(fr,512))**2;return ((np.log(np.maximum(P@M.T,1.19e-7))+4.2677393)/(4.5689974*2)).astype('f')
for f in sys.argv[1:]:
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','16000','-f','s16le','-'],capture_output=True).stdout,'<i2')/32768.
    d=len(x)/16000;T=[]
    for t in np.linspace(.12,.8,4)*d:
        a=int(t*16000);s=x[a:a+164400]
        if len(s)<164400: s=np.pad(s,(0,164400-len(s)))
        T.append(1/(1+np.exp(-S.run(None,{inp:feat(s)[None]})[0][0])))
    p=np.mean(T,0);k=[i for i in np.argsort(-p) if L[str(i)] not in('Music',)][:9]
    print(f"{f.split('/')[-1][:44]} {d:.0f}s | "+', '.join(f"{L[str(i)][:22]} {p[i]:.2f}" for i in k),flush=True)
