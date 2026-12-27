// Поезд Citadis 302: головная секция A, подвесная B, средняя C и гармошка J. Пишет veh/tram_*.b64.json в формате игры.
// Списки: 0 ближний, 1 стекло, 2 средний, 3 дальний. awh у створок дверей: [борт, ход вдоль борта].
import * as T from '/root/work/av/tools/node_modules/three/build/three.module.js';import {mergeVertices} from '/root/work/av/tools/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';import fs from 'fs';
import {W,FL,CE,Y0,Y1,TOP,ROOF,LEN,J,DY0,DY1,NZ,bend,M as SEC,WY,ROWS,SX,POLES,noseZ,nose,AT} from './defs.mjs';
const K={MAT:0,PAINT:1,CHROME:3,RUB:4,HEAD:5,TAIL:6,INT:8,GLOSS:10,GLASS:2,NOSE:16,TEX:17,LED:18,DST:19,LIT:20,LAMP:21,DARK:22,SIDE:23};
const SIL=[178,182,185],BLK=[15,17,18],DGR=[52,56,60],WALL=[176,182,187],CEIL=[150,162,176],SHELL=[58,66,80],YEL=[238,192,26],STL=[196,200,204];
const S=1024;
class Mesh{constructor(){this.P=[];this.N=[];this.C=[];this.T=[];this.W=[];this.L=[[],[],[],[]]}
 add(g,l,cls,col=[255,255,255],o={}){g=g.clone();if(o.m)g.applyMatrix4(o.m);if(!g.index)g=mergeVertices(g,1e-5);const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,b=this.P.length/3,c=o.cell,ng=o.flip&&!g.userData.ok?-1:1;
  for(let i=0;i<p.count;i++){let X=p.getX(i),Y=p.getY(i),Z=p.getZ(i);if(o.bend)X*=bend(Y);this.P.push(X,Y,Z);this.N.push(n.getX(i)*ng,n.getY(i)*ng,n.getZ(i)*ng);this.C.push(...col,cls);const q=o.uv?o.uv(X,Y,Z,i):c?[c[0]+c[2]*u.getX(i),c[1]+c[3]*(1-u.getY(i))]:[0,0];this.T.push(q[0]/S,q[1]/S);this.W.push(...(o.w||[0,0]))}
  const ix=[...g.index.array];if(o.flip)for(let i=0;i<ix.length;i+=3)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]];for(const k of l)for(const i of ix)this.L[k].push(i+b)}
 box(l,cls,x,y,z,w,h,d,col,o={}){const g=new T.BoxGeometry(w,h,d);if(o.rx)g.rotateX(o.rx);if(o.ry)g.rotateY(o.ry);if(o.rz)g.rotateZ(o.rz);g.translate(x,y,z);this.add(g,l,cls,col,o)}
 cyl(l,cls,a,c,r,col,n=8,o={}){const A=new T.Vector3(...a),C=new T.Vector3(...c),d=C.clone().sub(A),g=new T.CylinderGeometry(o.r2??r,r,d.length(),n,1,!!o.open);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));g.translate(...A.add(C).multiplyScalar(.5).toArray());this.add(g,l,cls,col,o)}
 tube(l,cls,pts,r,col,o={}){const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),false,'catmullrom',.35);this.add(new T.TubeGeometry(c,o.n||pts.length*3,r,o.k||7),l,cls,col,o)}
 /** Прямоугольник: центр, ширина, высота, куда смотрит (+x -x +z -z +y -y). */
 card(l,cls,x,y,z,w,h,dir,col,o={}){const g=new T.PlaneGeometry(w,h);if(dir==='+x')g.rotateY(Math.PI/2);if(dir==='-x')g.rotateY(-Math.PI/2);if(dir==='-z')g.rotateY(Math.PI);if(dir==='+y')g.rotateX(-Math.PI/2);if(dir==='-y')g.rotateX(Math.PI/2);if(o.rx)g.rotateX(o.rx);g.translate(x,y,z);this.add(g,l,cls,col,o)}}
const grid=(rows,f)=>{const P=[],U=[],I=[],n=rows[0].length;rows.forEach((r,i)=>r.forEach((v,j)=>{P.push(v[0],v[1],v[2]);U.push(j/(n-1),i/(rows.length-1))}));for(let i=0;i<rows.length-1;i++)for(let j=0;j<n-1;j++){if(f&&!f(i,j))continue;const a=i*n+j,b=a+1,c=a+n,d=c+1;I.push(a,b,d,a,d,c)}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(P),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(U),2));g.setIndex(I);g.computeVertexNormals();return g};
/** Панель в плоскости (z,y) на борту e, снаружи (s=1) или лицом внутрь (s=-1). */
const wall=(g,e,x,s=1)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setXYZ(i,e*x,p.getY(i),p.getX(i));const N=g.attributes.normal;for(let i=0;i<N.count;i++)N.setXYZ(i,e*s,0,0);g.userData.ok=1;return g};
const hole=(a,b,c,d,r=.06)=>{const t=new T.Path();if(!r){t.moveTo(a,c);t.lineTo(b,c);t.lineTo(b,d);t.lineTo(a,d);t.closePath();return t}t.moveTo(a+r,c);t.lineTo(b-r,c);t.absarc(b-r,c+r,r,-Math.PI/2,0);t.lineTo(b,d-r);t.absarc(b-r,d-r,r,0,Math.PI/2);t.lineTo(a+r,d);t.absarc(a+r,d-r,r,Math.PI/2,Math.PI);t.lineTo(a,c+r);t.absarc(a+r,c+r,r,Math.PI,Math.PI*1.5);return t};
const rect=(a,b,ys)=>{const q=new T.Shape();q.moveTo(a,ys[0]);for(const y of ys.slice(1))q.lineTo(a,y);for(const y of [...ys].reverse())q.lineTo(b,y);q.closePath();return q};
// борт заваливается внутрь: чтобы изгиб был виден, треугольники режутся по высоте
const cut=(g,ys)=>{let ps=[];const p=g.toNonIndexed().attributes.position;for(let i=0;i<p.count;i+=3)ps.push([0,1,2].map(k=>[p.getX(i+k),p.getY(i+k)]));for(const y of ys){const o=[];for(const t of ps){const up=[],dn=[];for(let i=0;i<3;i++){const a=t[i],b=t[(i+1)%3];(a[1]>=y?up:dn).push(a);if((a[1]>=y)!==(b[1]>=y)){const k=(y-a[1])/(b[1]-a[1]),m=[a[0]+(b[0]-a[0])*k,y];up.push(m);dn.push(m)}}for(const q of[up,dn])for(let i=1;i<q.length-1;i++)o.push([q[0],q[i],q[i+1]])}ps=o}const P=[],N=[];for(const t of ps){if(Math.abs((t[1][0]-t[0][0])*(t[2][1]-t[0][1])-(t[2][0]-t[0][0])*(t[1][1]-t[0][1]))<1e-6)continue;for(const v of t){P.push(v[0],v[1],0);N.push(0,0,1)}}const r=new T.BufferGeometry();r.setAttribute('position',new T.BufferAttribute(new Float32Array(P),3));r.setAttribute('normal',new T.BufferAttribute(new Float32Array(N),3));return r};
const YC=[1.0,1.5,2.0,2.45];
/** Сиденье: одно место, спинка к -f. */
function seat(m,x,z,f,pod,wl){const y=FL+pod,Yc=y+.44;if(pod)m.box([0],K.LIT,x,FL+pod/2,z+f*.02,.44,pod,.56,[84,94,108]);
 // чаша
 m.box([0],K.LIT,x,Yc-.045,z+f*.01,.43,.05,.44,SHELL);m.box([0],K.LIT,x,Yc+.30,z-f*.245,.43,.66,.045,SHELL,{rx:-f*.13});
 {const g=new T.BoxGeometry(.405,.075,.43,3,1,3),p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>0){const u=p.getX(i)/.2025,v=p.getZ(i)/.215;p.setY(i,p.getY(i)-.018*u*u*u*u-.026*Math.max(0,v*f)**4)}g.computeVertexNormals();g.translate(x,Yc,z+f*.02);m.add(g,[0],K.TEX,[215,0,0],{cell:AT.fab})}
 {const g=new T.BoxGeometry(.405,.56,.06,3,3,1),p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getZ(i)*f>0){const u=p.getX(i)/.2025,v=p.getY(i)/.28;p.setZ(i,p.getZ(i)-f*(.018*u*u*u*u+.02*Math.max(0,v)**4))}g.computeVertexNormals();g.rotateX(-f*.13);g.translate(x,Yc+.33,z-f*.215);m.add(g,[0],K.TEX,[215,0,0],{cell:AT.fab})}
 m.box([0],K.MAT,x,(y+Yc)/2-.03,z-f*.02,.30,Yc-y-.06,.06,[34,37,42]);
 // ручка на углу спинки у прохода
 if(!wl){const e=Math.sign(x);m.tube([0],K.CHROME,[[x-e*.17,Yc+.52,z-f*.29],[x-e*.21,Yc+.70,z-f*.33],[x-e*.12,Yc+.72,z-f*.33],[x-e*.02,Yc+.66,z-f*.31]],.012,STL,{n:8,k:5})}
 m.box([2],K.TEX,x,Yc-.02,z,.42,.10,.44,[215,0,0],{uv:()=>[40,560]});m.box([2],K.TEX,x,Yc+.31,z-f*.24,.42,.62,.06,[215,0,0],{uv:()=>[40,560]})}
const pole=(m,x,z,y0=FL,y1=CE)=>{m.cyl([0],K.CHROME,[x,y0,z],[x,y1,z],.017,STL,8);m.cyl([2],K.CHROME,[x,y0,z],[x,y1,z],.02,STL,3);m.cyl([0],K.CHROME,[x,FL,z],[x,FL+.02,z],.045,STL,10);for(const[a,b]of[[.98,1.30],[1.62,1.90]])m.cyl([0],K.GLOSS,[x,a,z],[x,b,z],.0205,YEL,8)};
function build(id){const m=new Mesh(),D=SEC[id],L2=LEN[id]/2,za=-(L2-J),zb=id==='A'?NZ:L2-J,sides=[1,-1];
 for(const e of sides){const fl=e>0;
  // --- наружный борт
  const sh=(w,d,ys)=>{const q=rect(za,zb,ys);if(w)for(const[a,b]of D.win)q.holes.push(hole(a,b,WY[0],WY[1]));if(d)for(const[a,b]of D.door)q.holes.push(hole(a,b,Math.max(DY0,ys[0]+.004),Math.min(DY1,ys.at(-1)-.006),0));return q};
  m.add(wall(cut(new T.ShapeGeometry(sh(1,1,[Y0,Y1]),4),YC),e,W),[0],K.PAINT,SIL,{bend:1,flip:fl});m.add(wall(cut(new T.ShapeGeometry(sh(0,1,[Y0,Y1]),1),[1,2]),e,W),[2],K.PAINT,SIL,{bend:1,flip:fl});m.add(wall(cut(new T.ShapeGeometry(sh(0,0,[Y0,Y1]),1),[1]),e,W),[3],K.PAINT,SIL,{bend:1,flip:fl});
  // швы панелей и порог
  m.box([0],K.MAT,e*(W+.001),.42,(za+zb)/2,.004,.012,zb-za-.02,[92,96,99]);m.box([0,2],K.MAT,e*(W-.02),Y0+.02,(za+zb)/2,.05,.05,zb-za,[30,32,34]);
  // --- внутренняя обшивка
  m.add(wall(cut(new T.ShapeGeometry(sh(1,1,[FL,CE+.02]),4),[1.6]),e,W-.085,-1),[0],K.LIT,WALL,{bend:1,flip:!fl});
  m.box([0],K.LIT,e*(W-.10),FL+.05,(za+zb)/2,.03,.10,zb-za,[70,76,84]);
  for(const[a,b]of D.win){const g=new T.PlaneGeometry(b-a,WY[1]-WY[0],1,3);g.translate((a+b)/2,(WY[0]+WY[1])/2,0);m.add(wall(g,e,W-.018),[1],K.GLASS,[255,255,255],{bend:1,flip:fl});m.add(wall(g.clone().translate(0,0,0),e,W-.012),[2,3],K.DARK,BLK,{bend:1,flip:fl});
   // чёрная рамка окна: снаружи тонкая полоса, внутри откос
   const q=new T.Shape();q.moveTo(a-.045,WY[0]-.05);q.lineTo(b+.045,WY[0]-.05);q.lineTo(b+.045,WY[1]+.05);q.lineTo(a-.045,WY[1]+.05);q.closePath();q.holes.push(hole(a+.03,b-.03,WY[0]+.03,WY[1]-.03));m.add(wall(cut(new T.ShapeGeometry(q,4),[1.5,2]),e,W+.003),[0],K.GLOSS,BLK,{bend:1,flip:fl});m.add(wall(cut(new T.ShapeGeometry(q,4),[1.5,2]),e,W-.03,-1),[0],K.MAT,[30,32,35],{bend:1,flip:!fl});
   for(const[y,h]of[[WY[0],.02],[WY[1],-.02]])m.box([0],K.LIT,e*(W-.055)*bend(y),y,(a+b)/2,.075,.02,b-a,[120,126,132]);for(const z of[a,b])m.box([0],K.LIT,e*(W-.055)*bend(1.7),(WY[0]+WY[1])/2,z,.075,WY[1]-WY[0],.02,[120,126,132],{rz:e*.028});
   // форточка сверху у больших окон
   if(b-a>1.35)m.box([0],K.MAT,e*(W-.02)*bend(2.02),2.02,(a+b)/2,.02,.03,b-a-.06,[22,24,26])}
  // --- двери
  for(const[a,b,n]of D.door){const x=W-.035,LV=n===2?[[a+.02,(a+b)/2-.004,-1],[(a+b)/2+.004,b-.02,1]]:[[a+.02,b-.02,-1]];
   for(const[u,v,s]of LV){const w=[e,s*(v-u+.03)],q=rect(u,v,[DY0+.01,DY1-.01]);q.holes.push(hole(u+.07,v-.07,DY0+.16,.98,.05),hole(u+.07,v-.07,1.06,DY1-.12,.05));m.add(wall(cut(new T.ShapeGeometry(q,3),[1.0,1.7]),e,x),[0],K.GLOSS,[26,29,31],{bend:1,flip:fl,w});m.add(wall(cut(new T.ShapeGeometry(q,3),[1.0,1.7]),e,x-.035,-1),[0],K.LIT,[170,175,178],{bend:1,flip:!fl,w});
    for(const[c,d]of[[DY0+.16,.98],[1.06,DY1-.12]]){const g=new T.PlaneGeometry(v-u-.12,d-c+.02,1,2);g.translate((u+v)/2,(c+d)/2,0);m.add(wall(g,e,x-.018),[1],K.GLASS,[255,255,255],{bend:1,flip:fl,w})}
    m.add(wall(cut(new T.ShapeGeometry(rect(u,v,[DY0+.01,DY1-.01])),[1.4]),e,x),[2],K.DARK,[20,23,25],{bend:1,flip:fl,w});
    // резиновый край и кнопка
    const zz=s<0?v:u;m.box([0],K.RUB,e*(x-.018)*bend(1.4),(DY0+DY1)/2,zz-s*0+(s<0?-.008:.008),.05,DY1-DY0-.04,.02,[14,15,16],{w});if(s<0){for(const[X,d]of[[x+.006,e>0?'+x':'-x'],[x-.043,e>0?'-x':'+x']])m.card([0],K.TEX,e*X*bend(1.15),1.15,v-.036,.055,.055,d,[90,0,0],{cell:AT.btn,w});m.card([0],K.TEX,e*(x-.05)*bend(1.75),1.75,(u+v)/2+.0,.11,.22,e>0?'-x':'+x',[120,0,0],{cell:AT.warn,w})}
    // поручень на створке
    m.tube([0],K.CHROME,[[e*(x-.05)*bend(.95),.95,u+.04+(s>0?v-u-.08:0)],[e*(x-.085)*bend(1.2),1.2,u+.04+(s>0?v-u-.08:0)],[e*(x-.05)*bend(1.5),1.5,u+.04+(s>0?v-u-.08:0)]],.012,STL,{n:6,k:5,w})}
   m.add(wall(new T.PlaneGeometry(b-a,DY1-DY0).translate((a+b)/2,(DY0+DY1)/2,0),e,W+.004),[3],K.DARK,[20,23,25],{bend:1,flip:fl});
   // порог, косяки, короб привода
   m.box([0,2],K.MAT,e*(W-.09),FL-.012,(a+b)/2,.17,.03,b-a,[104,108,110]);for(let k=0;k<5;k++)m.box([0],K.MAT,e*(W-.15+k*.03),FL+.004,(a+b)/2,.012,.006,b-a-.04,[60,63,66]);for(const z of[a,b])m.box([0],K.MAT,e*(W-.055)*bend(1.4),(DY0+DY1)/2,z,.10,DY1-DY0,.025,[24,26,28],{rz:e*.024});m.box([0,2],K.MAT,e*(W-.055)*bend(DY1),DY1+.005,(a+b)/2,.10,.025,b-a,[24,26,28]);
   m.box([0],K.LIT,e*(W-.20),CE-.055,(a+b)/2,.20,.20,b-a+.12,[176,182,188],{rz:-e*.35});
   m.card([0],K.TEX,e*(W-.265),CE-.075,(a+b)/2,.98,.10,e>0?'-x':'+x',[120,0,0],{cell:AT.map});
   // поручни у проёма
   for(const[z,s]of[[a-.09,1],[b+.09,-1]]){if(z<za+.1||(id==='A'&&z>1.5))continue;m.tube([0],K.CHROME,[[e*(W-.10),.62,z],[e*(W-.26),.74,z],[e*(W-.30),1.1,z],[e*(W-.32),1.7,z],[e*(W-.36),CE-.02,z]],.016,STL,{n:12,k:7});m.tube([0],K.GLOSS,[[e*(W-.30),1.12,z],[e*(W-.309),1.36,z]],.02,YEL,{n:3,k:7})}}
  // кромка крыши, жёлоб, боковые обтекатели
  const CR=[[W*bend(Y1),Y1],[1.215,2.95],[1.13,3.03],[1.02,TOP]],g=grid(CR.map(([x,y])=>[za,zb].map(z=>[e*x,y,z])));m.add(g,[0,2],K.PAINT,SIL,{flip:e<0});m.box([0],K.MAT,e*W*bend(Y1),Y1,(za+zb)/2,.012,.014,zb-za-.02,[80,84,87]);
  const zf=id==='A'?zb+.25:zb-.12,F=grid([[1.03,TOP-.01],[1.0,TOP+.17],[.93,ROOF]].map(([x,y])=>[za+.12,zf].map(z=>[e*x,y,z])));m.add(F,[0,2],K.PAINT,SIL,{flip:e<0});for(let z=za+.5;z<zf-.8;z+=1.9)for(let k=0;k<4;k++)m.box([0],K.MAT,e*(1.015-.012*k),TOP+.05+k*.035,z+.35,.012,.014,.7,[70,74,78]);
 }
 // --- крыша
 m.box([0,2],K.PAINT,0,TOP-.01,(za+zb)/2,2.06,.03,zb-za,[150,154,157]);m.box([3],K.PAINT,0,(Y1+ROOF)/2-.02,(za+zb)/2,2.2,ROOF-Y1,zb-za-.1,SIL);
 {const eq=(z,w,h,d,c=[128,132,135])=>{m.box([0,2],K.MAT,0,TOP+h/2,z,w,h,d,c);for(let k=0;k<3;k++)m.box([0],K.MAT,0,TOP+h+.004,z-d/2+d*(k+.5)/3,w*.7,.01,d*.2,[60,63,66])};if(id==='A'){eq(-2.3,1.5,.24,2.0);eq(.2,1.4,.20,1.6)}if(id==='B'){eq(-1.7,1.5,.24,1.9);eq(1.4,1.5,.22,2.2)}
  if(id==='C'){// токоприёмник
   const y=TOP+.06,h=5.88;for(const e of sides){m.cyl([0,2],K.MAT,[e*.45,y,.9],[e*.45,y,-.9],.025,[70,74,78],5);m.cyl([0,2],K.MAT,[e*.42,y+.02,-.8],[e*.10,4.35,.95],.022,[84,88,92],5);m.cyl([0,2],K.MAT,[e*.10,4.35,.95],[e*.55,h-.05,-.15],.018,[84,88,92],5)}m.cyl([0,2],K.MAT,[-.10,4.35,.95],[.10,4.35,.95],.024,[84,88,92],5);for(const z of[-.06,.12])m.tube([0,2],K.MAT,[[-.85,h-.16,z-.12],[-.6,h-.01,z-.12],[0,h,z-.12],[.6,h-.01,z-.12],[.85,h-.16,z-.12]],.016,[36,38,40],{n:10,k:4});for(const z of[-.8,.8])m.box([0],K.MAT,0,y-.02,z,1.0,.05,.08,[70,74,78])}}
 // --- низ, пол, потолок
 m.box([0,2,3],K.MAT,0,.23,(za+zb)/2,2.3,.14,zb-za-.05,[14,15,16]);
 {const z1=id==='A'?3.0:zb,n=Math.round((z1-za)/1.1);for(let i=0;i<n;i++){const a=za+(z1-za)*i/n,b=za+(z1-za)*(i+1)/n;for(const e of sides)m.card([0],K.TEX,e*.62,FL,(a+b)/2,1.24,b-a,'+y',[110,0,0],{cell:AT.flo})}m.card([2],K.TEX,0,FL,(za+zb)/2,2.5,zb-za,'+y',[110,0,0],{uv:()=>[190,580]})}
 const zc=id==='A'?1.5:zb;
 m.card([0],K.LIT,0,CE,(za+zc)/2,1.5,zc-za,'-y',CEIL);m.card([2],K.LIT,0,CE,(za+zc)/2,2.3,zc-za,'-y',CEIL);for(const e of sides){const g=grid([[.75,CE],[1.0,CE-.03],[1.17,CE-.13]].map(([x,y])=>[za,zc].map(z=>[e*x,y,z])));m.add(g,[0],K.LIT,CEIL,{flip:e>0});
  // световая линия и сплошной верхний поручень
  m.card([0],K.LAMP,e*.86,CE-.022,(za+zc)/2,.10,zc-za-.3,'-y',[255,250,238]);m.cyl([0],K.CHROME,[e*.42,CE-.16,za+.35],[e*.42,CE-.16,zc-.25],.016,STL,7);for(let z=za+.4;z<zc-.2;z+=1.4)m.cyl([0],K.CHROME,[e*.42,CE-.16,z],[e*.42,CE,z],.012,STL,5);
  for(let z=za+.7;z<zc-.4;z+=.62){m.tube([0],K.RUB,[[e*.42,CE-.15,z],[e*.42,CE-.32,z-.012]],.009,[34,36,40],{n:2,k:4});m.add(new T.TorusGeometry(.055,.009,5,12).rotateY(Math.PI/2).translate(e*.42,CE-.38,z),[0],K.GLOSS,YEL)}}
 for(const z of[za+1.0,zc-1.0]){m.cyl([0],K.MAT,[0,CE-.002,z],[0,CE-.05,z],.055,[24,26,28],12);}
 // --- торцы с порталом
 const portal=(z,s)=>{const o=(pad,h)=>{const q=new T.Shape(),w=(W-.012);q.moveTo(-w,Y0+.05);q.lineTo(w,Y0+.05);q.lineTo(w*bend(1.6),1.6);q.lineTo(w*bend(2.4),2.4);q.lineTo(w*bend(Y1),Y1);q.lineTo(1.13,3.03);q.lineTo(-1.13,3.03);q.lineTo(-w*bend(Y1),Y1);q.lineTo(-w*bend(2.4),2.4);q.lineTo(-w*bend(1.6),1.6);q.closePath();q.holes.push(hole(-.80,.80,FL,2.20,.16));return new T.ShapeGeometry(q,5)};m.add(o().translate(0,0,z),[0,2],K.MAT,[60,64,68],{flip:s<0});m.add(o().translate(0,0,z-s*.03),[0],K.LIT,[150,160,172],{flip:s>0});
  // обод портала
  const R=[];for(const[x,y]of[[-.80,FL],[-.80,2.04],[-.755,2.155],[-.64,2.20],[.64,2.20],[.755,2.155],[.80,2.04],[.80,FL]])R.push([x,y,z-s*.045]);const c=new T.CurvePath();for(let i=0;i<R.length-1;i++)c.add(new T.LineCurve3(new T.Vector3(...R[i]),new T.Vector3(...R[i+1])));m.add(new T.TubeGeometry(c,28,.03,5),[0],K.LIT,[104,118,136]);
  m.box([0],K.MAT,0,2.30,z-s*.075,1.12,.13,.05,[16,17,18]);m.card([0],K.LED,0,2.30,z-s*.103,1.06,.085,s>0?'-z':'+z',[255,255,255],{cell:AT.led});
  // приборы оплаты на стойках у прохода
  if(id==='B')for(const e of sides){pole(m,e*.86,z-s*.10,FL,2.36);m.box([0],K.GLOSS,e*.86,1.24,z-s*.17,.12,.20,.07,[28,30,33],{rx:s*.3});m.card([0],K.TEX,e*.86,1.245,z-s*.21,.10,.14,s>0?'-z':'+z',[80,0,0],{cell:AT.scr})}};
 portal(za,-1);if(id!=='A')portal(zb,1);
 // --- места
 for(const[z,f,p]of ROWS[id])for(const e of sides)SX.forEach((x,i)=>seat(m,e*x,z,f,p,i));
 for(const[z,f]of ROWS[id])for(const e of sides){const zz=z-f*.27;if(!ROWS[id].some(([q,g])=>g!==f&&Math.abs(q-g*.27-zz)<.35&&q>z))pole(m,e*.37,zz-f*.03)}
 // тройная стойка в тамбуре
 for(const[x,z]of POLES[id]){m.cyl([0],K.CHROME,[x,FL,z],[x,1.0,z],.02,STL,9);m.cyl([2],K.CHROME,[x,FL,z],[x,CE,z],.022,STL,3);m.cyl([0],K.CHROME,[x,FL,z],[x,FL+.03,z],.06,STL,12);m.cyl([0],K.CHROME,[x,1.72,z],[x,CE,z],.02,STL,9);for(let k=0;k<3;k++){const a=k*2.0944,c=Math.cos(a)*.085,s=Math.sin(a)*.085;m.tube([0],K.CHROME,[[x,.98,z],[x+c*.8,1.03,z+s*.8],[x+c,1.12,z+s],[x+c,1.6,z+s],[x+c*.8,1.69,z+s*.8],[x,1.74,z]],.015,STL,{n:14,k:6});m.cyl([0],K.GLOSS,[x+c,1.18,z+s],[x+c,1.52,z+s],.0185,YEL,7)}}
 if(id==='B')m.card([0],K.TEX,W+.006,.73,0,.86,.41,'+x',[60,0,0],{cell:AT.logo}),m.card([0],K.TEX,-W-.006,.73,0,.86,.41,'-x',[60,0,0],{cell:AT.logo});
 if(id==='A')for(const e of sides)m.card([0],K.TEX,e*(W*bend(2.63)+.007),2.63,.2,.42,.19,e>0?'+x':'-x',[60,0,0],{cell:AT.num});
 // тележки
 if(id!=='B'){const z0=id==='A'?-1.65:0;for(const dz of[-.8,.8])for(const e of sides){const g=new T.CylinderGeometry(.27,.27,.11,16).rotateZ(Math.PI/2).translate(e*.72,.27,z0+dz);m.add(g,[0,2],K.MAT,[62,60,58])}m.box([0],K.MAT,0,.20,z0,1.6,.14,2.3,[20,21,22])}
 if(id==='A')cab(m);
 return m}
function cab(m){const e2=[1,-1],YN=[.10,.17,.30,.42,.55,.70,.85,1.0,1.12,1.3,1.5,1.7,1.9,2.1,2.3,2.5,2.65,2.78,2.86],YL=[.10,.42,1.0,1.6,2.2,2.86];
 const UU=[];for(let i=0;i<=40;i++){const t=i/20-1;UU.push(Math.sign(t)*Math.abs(t)**.8)}const UL=[-1,-.7,-.45,-.2,0,.2,.45,.7,1];
 const uvN=(us,ys)=>(X,Y,Z,i)=>{const n=us.length;return[(us[i%n]*.5+.5)*1024,(AT.y1-ys[i/n|0])/(AT.y1-AT.y0)*512]};
 const shell=(us,ys)=>grid(ys.map(y=>us.map(u=>{const[x,z]=nose(u,y);return[x,y,z]})));
 m.add(shell(UU,YN),[0,1],K.NOSE,[255,255,255],{uv:uvN(UU,YN),flip:true});m.add(shell(UU,YN),[2],K.NOSE,[0,0,0],{uv:uvN(UU,YN),flip:true});m.add(shell(UL,YL),[3],K.NOSE,[0,0,0],{uv:uvN(UL,YL),flip:true});
 // крыша кабины: скругление к верху
 {const r=[[2.86,1,0],[2.95,.965,.05],[3.02,.90,.17],[3.055,.80,.34],[3.06,.0,1.0]];const g=grid(r.map(([y,k,b])=>UU.map(u=>{const[x,z]=nose(u,2.86);return[x*k,y,NZ+(z-NZ)*(1-b*.9)]})));m.add(g,[0,2],K.PAINT,SIL,{flip:true});m.box([3],K.PAINT,0,2.94,1.8,2.2,.2,1.0,SIL)}
 {const g=grid([[NZ-.05,ROOF,.93],[2.0,TOP+.24,.88],[2.35,TOP+.06,.70],[2.42,TOP-.03,.6]].map(([z,y,w])=>[-w,-w*.5,0,w*.5,w].map(x=>[x,y,z])));m.add(g,[0,2],K.PAINT,SIL,{});}
 // фары, габариты: по три круглых лампы в чёрной полосе
 for(const e of e2){for(const[x,y,r,k,c]of[[.60,.80,.072,K.HEAD,[255,250,235]],[.77,.83,.060,K.HEAD,[255,250,235]],[.44,.775,.048,K.TAIL,[200,12,8]],[.30,.765,.030,K.HEAD,[255,190,90]]]){const f=u=>nose(u,y);let u=0;for(let i=0;i<24;i++){const d=1/2**(i+1);if(f(u+d)[0]<x)u+=d}const z=f(u)[1],q=f(u+.01),a=Math.atan2(-(q[1]-z),q[0]-x);m.add(new T.CylinderGeometry(r+.012,r+.016,.025,18).rotateX(Math.PI/2).rotateY(e*a).translate(e*x,y,z+.004),[0],K.CHROME,[150,154,158]);m.add(new T.SphereGeometry(r,14,6,0,6.2832,0,Math.PI/2).scale(1,.35,1).rotateX(Math.PI/2).rotateY(e*a).translate(e*x,y,z+.012),[0,2],k,c)}m.box([3],K.HEAD,e*.68,.81,nose(.35,.8)[1]+.03,.24,.12,.04,[255,250,235])
  // зеркало-камера и повторитель
  m.box([0,2],K.MAT,e*(W+.05),2.52,2.0,.13,.09,.16,[22,24,26],{ry:e*.1});m.box([0],K.TAIL,e*(W+.004),1.9,.54,.012,.05,.05,[210,90,10])}
 {const[,z]=nose(0,.62);m.card([0],K.TEX,0,.62,z+.012,.26,.11,'+z',[60,0,0],{cell:AT.num})}
 // дворник
 {const p=(x,y)=>{let u=0;const a=Math.abs(x);for(let i=0;i<20;i++){const d=1/2**(i+1);if(nose(u+d,y)[0]<a)u+=d}return[x,y,nose(u,y)[1]+.03]};m.tube([0],K.MAT,[p(.05,1.10),p(-.25,1.45),p(-.42,1.85)],.012,[10,10,11],{n:6,k:4});m.tube([0],K.RUB,[p(-.30,1.45),p(-.42,1.85),p(-.50,2.2)],.010,[10,10,11],{n:6,k:4})}
 // табло маршрута за стеклом
 {const z=2.46;m.box([0],K.MAT,0,2.62,z-.06,1.34,.25,.10,[12,13,14]);m.card([0],K.DST,0,2.62,z-.005,1.30,.16,'+z',[255,255,255],{cell:AT.dst});m.card([2],K.DST,0,2.62,2.84,1.30,.16,'+z',[255,255,255],{cell:AT.dst})}
 // --- кабина: перегородка со стеклом и дверью, пульт, кресло
 const zp=1.50;{const q=new T.Shape();q.moveTo(-1.22,FL);q.lineTo(1.22,FL);q.lineTo(1.16,CE);q.lineTo(-1.16,CE);q.closePath();q.holes.push(hole(-.98,-.42,1.25,2.12,.05),hole(-.30,.34,1.25,2.12,.05),hole(.46,.98,1.25,2.12,.05));for(const s of[1,-1])m.add(new T.ShapeGeometry(q,3).translate(0,0,zp+s*.02),[0],K.LIT,s>0?[70,74,78]:WALL,{flip:s<0});m.card([1],K.GLASS,0,1.685,zp,2.0,.88,'-z',[255,255,255]);for(const x of[-.36,.40])m.box([0],K.MAT,x,1.30,zp-.022,.012,1.86,.01,[70,74,78]);m.box([0],K.CHROME,.30,1.12,zp-.05,.03,.12,.03,STL);m.card([0],K.TEX,-.70,1.72+.0,zp-.0255,.0,.0,'-z',[0,0,0]);m.box([0],K.MAT,0,2.27,zp-.045,1.12,.13,.05,[16,17,18]);m.card([0],K.LED,0,2.27,zp-.073,1.06,.085,'-z',[255,255,255],{cell:AT.led});m.card([2],K.LIT,0,1.4,zp,2.4,2.1,'-z',WALL)}
 {// пульт
  const g=grid([[1.0,2.98],[1.10,2.80],[1.06,2.62],[.98,2.60],[FL,2.66]].map(([y,z])=>[-1.05,-.5,0,.5,1.05].map(x=>[x*(y>.9?1:.98),y,z+.12*Math.max(0,Math.abs(x)-.4)*-1.6])));m.add(g,[0],K.MAT,[36,39,43],{flip:true});m.add(g.clone(),[0],K.MAT,[36,39,43]);for(const[x,w]of[[-.30,.26],[.02,.26],[.36,.22]]){m.box([0],K.GLOSS,x,1.20,2.80,w,.18,.03,[16,18,20],{rx:.45});m.card([0],K.TEX,x,1.202,2.782,w-.04,.13,'-z',[80,0,0],{cell:AT.scr})}
  for(let i=0;i<9;i++)m.cyl([0],i%3?K.GLOSS:K.TAIL,[-.4+i*.1,1.085,2.70],[-.4+i*.1,1.10,2.695],.014,[[230,230,226],[60,150,80],[220,170,30]][i%3],8);m.cyl([0],K.MAT,[-.42,1.05,2.52],[-.42,1.16,2.50],.02,[20,21,23],7);m.cyl([0],K.GLOSS,[-.42,1.16,2.50],[-.42,1.20,2.49],.032,[20,21,23],9);
  // кресло машиниста
  const z=2.02,y=FL+.12;m.cyl([0],K.MAT,[0,FL,z],[0,y+.32,z],.05,[30,32,35],8);m.box([0],K.TEX,0,y+.38,z,.50,.10,.48,[215,0,0],{cell:AT.fab});m.box([0],K.TEX,0,y+.74,z-.26,.48,.64,.09,[215,0,0],{cell:AT.fab,rx:-.12});m.box([0],K.TEX,0,y+1.16,z-.32,.26,.18,.07,[215,0,0],{cell:AT.fab});for(const e of e2)m.box([0],K.MAT,e*.28,y+.58,z-.02,.05,.04,.34,[30,32,35]);
  m.card([0],K.LIT,0,2.46,2.05,1.9,1.05,'-y',[90,96,102])}
}
/** Гармошка: кольца снаружи и внутри, круг пола. */
function bellows(){const m=new Mesh(),n=9,h=.33;const ring=(w,y0,y1,c)=>[[-w,y0],[-w*bend(1.6),1.6],[-w*bend(y1-c),y1-c],[-(w-c)*.93,y1],[(w-c)*.93,y1],[w*bend(y1-c),y1-c],[w*bend(1.6),1.6],[w,y0]];
 for(const[l,st]of[[[0],1],[[2],4],[[3],8]]){const R=[];for(let k=0;k<=n*2;k+=st>2?st:1)R.push(ring(W-.03-(k&1?.055:0),.30,2.98-(k&1?.05:0),.2).map(([x,y])=>[x,y,-h+2*h*k/(n*2)]));m.add(grid(R),l,K.MAT,[42,45,49],{flip:true})}
 {const R=[];for(let k=0;k<=n*2;k++){const i=k&1?.05:0;R.push([[-.82-i,FL-.02],[-.82-i,2.06+i],[-.74-i*.7,2.19+i*.7],[-.62,2.24+i],[.62,2.24+i],[.74+i*.7,2.19+i*.7],[.82+i,2.06+i],[.82+i,FL-.02]].map(([x,y])=>[x,y,-h+2*h*k/(n*2)]))}m.add(grid(R),[0],K.LIT,[92,102,116],{})}
 m.add(new T.CylinderGeometry(.80,.80,.012,40).translate(0,FL+.002,0),[0],K.TEX,[110,0,0],{uv:(X,Y,Z)=>[132+60+X*66,516+60+Z*66]});m.add(new T.TorusGeometry(.80,.012,4,40).rotateX(Math.PI/2).translate(0,FL+.008,0),[0],K.CHROME,[150,154,158]);
 m.box([0,2],K.MAT,0,.24,0,1.5,.12,.7,[14,15,16]);return m}
const b64=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64');
for(const[k,m]of[['tram_a',build('A')],['tram_b',build('B')],['tram_c',build('C')],['tram_j',bellows()]]){const N=m.P.length/3,sc=8/32767,P=new Int16Array(N*4),Nn=new Int8Array(N*4),C=new Uint8Array(m.C.map(Math.round)),t=new Uint16Array(m.T.map(v=>Math.round(Math.min(1,Math.max(0,v))*65535)));
 // створки: пара [борт, ход] хранится таблицей, как колёса у машин
 const wh=[],id=new Map();for(let i=0;i<N;i++){for(let q=0;q<3;q++){P[i*4+q]=Math.round(m.P[i*3+q]/sc);Nn[i*4+q]=Math.round(m.N[i*3+q]*127)}const a=m.W[i*2],b=m.W[i*2+1];if(a){const s=a+','+b.toFixed(3);if(!id.has(s)){wh.push([a,+b.toFixed(3)]);id.set(s,wh.length)}P[i*4+3]=id.get(s)}}if(m.P.some(v=>!isFinite(v))||m.N.some(v=>!isFinite(v)))throw k;if(N>65535)throw N;
 fs.writeFileSync('/root/work/game/veh/'+k+'.b64.json',JSON.stringify({s:sc,n:N,wheels:wh,P:b64(P),N:b64(Nn),C:b64(C),T:b64(t),L:m.L.map(l=>b64(new Uint16Array(l))),u32:false}));console.log(k,N,m.L.map(l=>l.length/3).join(' '))}
