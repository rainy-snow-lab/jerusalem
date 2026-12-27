import cv2,numpy as np
k=2048/2000;C={246:900,253:900-600*k,91:870-1199*k}
Q={246:[(192,345),(962,353),(1125,541),(72,566)],253:[(110,898),(1000,914),(1085,1108),(40,1118)],91:[(655,1484),(1210,1508),(1385,1652),(480,1618)]}
for i,(n,q) in enumerate(Q.items()):
    a=cv2.imread(f'/root/work/mly/jo/{n}.jpg');q=np.array([(x*k,y*k+C[n]) for x,y in q],'f4');W,H=[(1400,600),(1700,600),(1400,600)][i]
    cv2.imwrite(f'/tmp/r{n}.png',cv2.warpPerspective(a,cv2.getPerspectiveTransform(q,np.array([[0,0],[W,0],[W,H],[0,H]],'f4')),(W,H),flags=cv2.INTER_CUBIC))
o=np.zeros((1810,1700,3),'u1')
for i,n in enumerate(Q): r=cv2.imread(f'/tmp/r{n}.png');o[i*605:i*605+600,:r.shape[1]]=r
cv2.imwrite('/tmp/r.jpg',o)
