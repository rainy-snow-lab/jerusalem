# pv.py out.jpg [T=day] x,z,face,dist[,side[,pitch]] : вид на знак спереди
import sys,math,subprocess
a=[]
for q in sys.argv[2:]:
    v=[float(t) for t in q.split(',')];x,z,f,d=v[:4];s=v[4] if len(v)>4 else 0;p=v[5] if len(v)>5 else .12
    r=math.radians(f+s);cx,cz=x+math.sin(r)*d,z-math.cos(r)*d
    yaw=math.degrees(math.atan2(-(x-cx),-(z-cz)));a.append(f'{cx:.2f},{cz:.2f},{yaw:.1f},{p}')
sys.exit(subprocess.call(['python3','view.py',sys.argv[1],'8200',*a]))
