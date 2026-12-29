import io,os,sys,requests,pyarrow as pa,pyarrow.parquet as pq,fsspec,time
from concurrent.futures import ThreadPoolExecutor
CA=os.path.expanduser('~/.ccr/ca-bundle.crt'); os.environ['SSL_CERT_FILE']=CA
U='https://huggingface.co/datasets/wikimedia/wit_base/resolve/main/data/train-%05d-of-00330.parquet'
def thrift(b):
    p=0
    def var():
        nonlocal p; r=s=0
        while 1:
            c=b[p]; p+=1; r|=(c&127)<<s; s+=7
            if c<128: return r
    zz=lambda n:(n>>1)^-(n&1)
    def val(t):
        nonlocal p
        if t in(1,2): return t==1
        if t==3: p+=1; return b[p-1]
        if t in(4,5,6): return zz(var())
        if t==7: p+=8; return 0
        if t==8: n=var(); p+=n; return b[p-n:p]
        if t in(9,10):
            h=b[p]; p+=1; n=h>>4
            if n==15:n=var()
            return [val(h&15) for _ in range(n)]
        if t==12: return st()
        raise Exception(t)
    def st():
        nonlocal p; o={}; f=0
        while 1:
            h=b[p]; p+=1
            if h==0: return o
            d=h>>4; f=f+d if d else zz(var()); o[f]=val(h&15)
    r=st(); return r,p
def get(job):
    k,rg,row,name=job; s=requests.Session(); s.verify=CA; L=s.get(U%k,headers={'Range':'bytes=0-9'},allow_redirects=False).headers['location']
    n=int(s.get(L,headers={'Range':'bytes=0-0'}).headers['content-range'].split('/')[1]); R=lambda a,m:s.get(L,headers={'Range':f'bytes={a}-{a+m-1}'}).content
    t=R(n-8,8); fl=int.from_bytes(t[:4],'little'); foot=R(n-8-fl,fl+8)
    buf=foot; md=pq.read_metadata(io.BytesIO(b'PAR1'+buf)); c=md.row_group(rg).column(0); o=c.dictionary_page_offset or c.data_page_offset; dic=None; at=0; q=0
    cod=pa.Codec('snappy')
    while 1:
        m=0
        for N in (200,4096,1<<18,1<<22):
            try: h,m=thrift(R(o,N)); break
            except IndexError: pass
        q+=1; sz=h[3]
        if h[1]==2: dic=(o+m,sz,h[2]); o+=m+sz; continue
        nv=h[5][1]
        if at+nv<=row: at+=nv; o+=m+sz; continue
        d=cod.decompress(R(o+m,sz),decompressed_size=h[2]).to_pybytes(); enc=h[5][2]; dl=int.from_bytes(d[:4],'little'); d=d[4+dl:]
        def plain(d,i):
            p=0
            for _ in range(i): p+=4+int.from_bytes(d[p:p+4],'little')
            l=int.from_bytes(d[p:p+4],'little'); return d[p+4:p+4+l]
        if enc==0: img=plain(d,row-at)
        else:
            bw=d[0]; p=1; out=[]; 
            while len(out)<=row-at:
                h_=0;sh=0
                while 1:
                    x=d[p];p+=1;h_|=(x&127)<<sh;sh+=7
                    if x<128:break
                if h_&1:
                    g=h_>>1; by=int.from_bytes(d[p:p+g*bw],'little'); p+=g*bw; out+=[(by>>(i*bw))&((1<<bw)-1) for i in range(g*8)]
                else:
                    w=(bw+7)//8; out+=[int.from_bytes(d[p:p+w],'little')]*(h_>>1); p+=w
            a,z,us=dic; img=plain(cod.decompress(R(a,z),decompressed_size=us).to_pybytes(),out[row-at])
        open(f'im_{name}.jpg','wb').write(img); return name,len(img),q
def safe(j):
    t=time.time()
    try: return get(j),round(time.time()-t)
    except Exception as e: return j,repr(e)[:300]
if __name__=='__main__':
    J=[(int(a),int(b),int(c),d) for a,b,c,d in (x.split(',') for x in sys.argv[1:])]
    with ThreadPoolExecutor(4) as ex:
        for r in ex.map(safe,J): print(r,flush=True)
