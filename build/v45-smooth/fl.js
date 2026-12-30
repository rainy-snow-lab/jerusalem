// рябь: камера медленно поворачивается, сумма вторых разностей яркости по кадрам
G.wet=false;G.setTime('day');const r=G.renderer,gl=r.getContext(),out={};
for(const [n,x,z,a,b] of [['kryshi',330,60,[372,16,112],[340,6,76]],['vorota',null,null,null,null],['ulitsa',null,null,null,null]]){
 if(x!==null)await at({x,z,t:3});else await at({go:n==='vorota'?'jaffa':'zion',t:3,pitch:.03});
 const c=G.camera,p=c.position.clone(),q=c.quaternion.clone();const y0=x!==null?G.gy(x,z):0;
 for(const t of [false,true]){G.post.taa=t;G.post.reset();const w=r.domElement.width,h=r.domElement.height,B=[];let s=0,k=0;
  for(let i=0;i<30;i++){if(x!==null){c.position.set(a[0],a[1]+y0,a[2]);c.lookAt(b[0],b[1]+y0,b[2])}else{c.position.copy(p);c.quaternion.copy(q)}c.rotateY(i*.00035);c.updateMatrixWorld();G.draw(c,.016);const u=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,u);B.push(u);if(B.length>3)B.shift();if(i>12){for(let j=1;j<w*h*4;j+=12){s+=Math.abs(B[0][j]-2*B[1][j]+B[2][j]);k++}}}
  (out[n]||=[]).push(+(s/k).toFixed(3))}
 G.post.taa=true}
return [out,gl.getError()]
