# fill.json → data/fill.z.json
import sys,json,os;sys.path.insert(0,'/mnt/project-files/jerusalem-walk/build/v13');import pack
H=os.path.dirname(os.path.abspath(__file__));b=open(H+'/fill2.json','rb').read();o=sys.argv[1]+'/data/fill.z.json';json.dump(pack.z([(b,[(1,1,0)])]),open(o,'w'),separators=(',',':'));print('fill.z.json',os.path.getsize(o)//1024,'КБ')
