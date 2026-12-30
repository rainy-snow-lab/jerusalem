// у каждого настенного фонаря луч в стену на трёх высотах: есть ли за накладкой настоящая поверхность
const {THREE,scene,D,gy}=await import('./js/core.js');const {near:_}={};const st=await import('./js/street.js');
const W=D.city.lamps.filter(l=>l.K.w_&&(l.put.x>-450));const part=0,nP=6;const list=W.filter((l,i)=>i%nP===part);const out=[];const A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3();
const rc=new THREE.Raycaster();let meshes=null;
for(const l of list){const p=l.put;G.me.x=p.x;G.me.z=p.z;G.me.y=gy(p.x,p.z);if(!meshes||1){G.frame(0,false);let n=0;while(G.stream(G.me,400)&&n++<200);}
const f=[Math.sin(p.r),Math.cos(p.r)],r=[f[1],-f[0]];const c=[];scene.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||!o.geometry.attributes.position?.array)return;if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();const s=o.geometry.boundingSphere;A.copy(s.center).applyMatrix4(o.matrixWorld);if(Math.hypot(A.x-p.x,A.z-p.z)<s.radius+2)c.push(o)});
const g=[];for(const y of [2.75,3.2,3.5])for(const u of [0]){rc.set(new THREE.Vector3(p.x+f[0]*.5+r[0]*u,p.y+y,p.z+f[1]*.5+r[1]*u),new THREE.Vector3(-f[0],0,-f[1]));rc.far=3;const h=c.flatMap(o=>{const m=o.material,s=m.side;m.side=THREE.DoubleSide;const q=rc.intersectObject(o,false);m.side=s;return q}).sort((a,b)=>a.distance-b.distance)[0];g.push(h?+(h.distance-.5).toFixed(2):99)}
if(Math.max(...g)>.12||Math.min(...g)<-.12)out.push([l.pt[4],+p.x.toFixed(1),+p.z.toFixed(1),+p.r.toFixed(2),...g])}
return {n:list.length,bad:out.length,out}
