import sys,os,time,pyarrow.parquet as pq,pyarrow as pa,pyarrow.compute as pc,urllib.request,re
from concurrent.futures import ThreadPoolExecutor
import pyarrow.fs as fs
theme,typ=sys.argv[1:3]
B=(35.2080,31.7670,35.2420,31.7890)
s3=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ.get('HTTPS_PROXY') or os.environ['https_proxy'],tls_ca_file_path='/root/.ccr/ca-bundle.crt') 
base=f'overturemaps-us-west-2/release/2026-12-16.0/theme={theme}/type={typ}'
files=[f.path for f in s3.get_file_info(fs.FileSelector(base)) if f.path.endswith('.parquet')]
def one(p):
    for a in range(3):
        try:
            f=pq.ParquetFile(s3.open_input_file(p)); md=f.metadata; out=[]
            names=[md.row_group(0).column(i).path_in_schema for i in range(md.num_columns)] 
            ix={k:names.index('bbox.'+k) for k in('xmin','xmax','ymin','ymax')}
            for g in range(md.num_row_groups):
                r=md.row_group(g);st={k:r.column(i).statistics for k,i in ix.items()}
                if st['xmin'].min>B[2] or st['xmax'].max<B[0] or st['ymin'].min>B[3] or st['ymax'].max<B[1]: continue
                t=f.read_row_group(g); b=t['bbox'].combine_chunks()
                m=pc.and_(pc.and_(pc.less(b.field('xmin'),B[2]),pc.greater(b.field('xmax'),B[0])),pc.and_(pc.less(b.field('ymin'),B[3]),pc.greater(b.field('ymax'),B[1])))
                t=t.filter(m)
                if len(t): out.append(t)
            return out
        except Exception as e:
            err=e; time.sleep(1)
    print('FAIL',p,err); return []
t0=time.time()
with ThreadPoolExecutor(12) as ex: res=sum(ex.map(one,files),[])
t=pa.concat_tables(res,promote_options='default'); pq.write_table(t,f'/root/work/osm/{typ}.parquet' if os.path.isdir('/root/work') else os.path.expanduser(f'~/work/osm/{typ}.parquet'))
print(typ,len(files),len(t),round(time.time()-t0),'s')
