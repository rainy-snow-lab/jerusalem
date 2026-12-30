const C=await import('./js/city.js');const [x,z]=PT;let best=null;
for(let i=0;i<24;i++){const a=i/24*6.283,dx=Math.cos(a),dz=Math.sin(a);const out=C.ray(x+dx*.25,z+dz*.25,dx,dz,6)??6;let s=0;const px=x+dx*1.5,pz=z+dz*1.5,r=C.ray(px,pz,-dx,-dz,3);if(r===null)continue;const l=C.ray(px-dz*.6,pz+dx*.6,-dx,-dz,3),q=C.ray(px+dz*.6,pz-dx*.6,-dx,-dz,3);if(l===null||q===null)continue;const e=Math.abs(l-q)+Math.abs(r-1.5);if(e<.5&&out>1.4){const v=Math.min(out,3.6)-e*4;if(!best||v>best.v)best={v,dx,dz,out}}}
if(!best)return 'none';const d=Math.min(best.out-.25,3.3),X=x+best.dx*d,Z=z+best.dz*d;
await at({x:X,z:Z,t:3});const y=G.gy(X,Z);G.camera.fov=72;G.camera.updateProjectionMatrix();return pic({at:[X,y+1.7,Z],to:[x,y+1.35,z]})
