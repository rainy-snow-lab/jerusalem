import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer';
import sharp from 'sharp';import * as T from 'three';import fs from 'fs';
await MeshoptDecoder.ready;await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const SRC='../full/',MO='../mo/',OUT='/root/work/av/out/';fs.mkdirSync(OUT,{recursive:true});
const FACE=/Caninus|Cheek|Eye|brow|Masseter|Mouth|Upperlip|UpperLip|BottomLip|Jaw|Tongue|Nose/;
const V=a=>new T.Vector3(...a),Q=a=>new T.Quaternion(...a);
function skel(doc){ // ordered joint list with parents, incl. root
  const s=doc.getRoot().listSkins()[0],js=s.listJoints();const root=js[0].getParentNode();const L=[root,...js];
  const J=L.map(n=>({n:n===root?'Bip01':n.getName(),p:L.indexOf(n.getParentNode()),t:V(n.getTranslation()),q:Q(n.getRotation()),s:n.getScale()[0]}));return{J,L,js,s}}
function fk(J,qs,ts){const W=[];J.forEach((j,i)=>{const m=new T.Matrix4().compose(ts?.[i]||j.t,qs?.[i]||j.q,new T.Vector3(j.s,j.s,j.s));W[i]=j.p<0?m:W[j.p].clone().multiply(m)});return W}
const rotOf=m=>{const p=new T.Vector3,q=new T.Quaternion,s=new T.Vector3;m.decompose(p,q,s);return q};const posOf=m=>new T.Vector3().setFromMatrixPosition(m);
// ---------- clips
async function clip(f,frames,t0,len,loopFade=6){
  const d=await io.read(MO+f+'.glb');const S=skel(d);const an=d.getRoot().listAnimations()[0];
  const ch={};for(const c of an.listChannels()){const n=c.getTargetNode(),i=S.L.indexOf(n);if(i<0)continue;(ch[i]??={})[c.getTargetPath()]=c.getSampler()}
  const samp=(s,t,n)=>{const I=s.getInput(),O=s.getOutput();let a=0,b=I.getCount()-1;const g=i=>I.getElement(i,[])[0];while(b-a>1){const m=(a+b)>>1;g(m)<=t?a=m:b=m}
    const ta=g(a),tb=g(b),k=tb>ta?Math.min(1,Math.max(0,(t-ta)/(tb-ta))):0;const A=O.getElement(a,[]),B=O.getElement(b,[]);return n==4?Q(A).slerp(Q(B),k):V(A).lerp(V(B),k)};
  const fr=[];const at=t=>({q:S.J.map((j,i)=>ch[i]?.rotation?samp(ch[i].rotation,t,4):j.q.clone()),r:ch[0]?.translation?samp(ch[0].translation,t,3):S.J[0].t.clone(),pt:ch[1]?.translation?samp(ch[1].translation,t,3):S.J[1].t.clone()});
  for(let i=0;i<frames;i++)fr.push(at(t0+len*i/frames));
  for(let i=0;i<loopFade;i++){const k=1-(i+.0)/loopFade,e=at(t0+len+len*i/frames);fr[i].q.forEach((q,j)=>q.slerp(e.q[j],k));fr[i].r.lerp(e.r,k);fr[i].pt.lerp(e.pt,k)}
  return{fr,J:S.J,len}}
const names=J=>J.map(j=>j.n);
function setAbs(J,base,spec){ // spec: name -> Quaternion world-space rotation applied to base world orientation
  const W0=fk(J,base.q),q=base.q.map(x=>x.clone()),Wr=[];
  J.forEach((j,i)=>{const pr=j.p<0?new T.Quaternion:Wr[j.p];const w0=rotOf(W0[i]);const f=spec(j.n);
    if(f){const w=f.clone().multiply(w0);q[i]=pr.clone().invert().multiply(w);Wr[i]=w}else Wr[i]=pr.clone().multiply(q[i])});
  return q}
function makeWalk(idle,J,N,fem){
  const rest=fk(J),I=n=>J.findIndex(j=>j.n==='Bip01 '+n);
  const fwd=posOf(rest[I('L Toe0')]).sub(posOf(rest[I('L Foot')])).add(posOf(rest[I('R Toe0')])).sub(posOf(rest[I('R Foot')])).setY(0).normalize(),lat=new T.Vector3(0,1,0).cross(fwd).normalize();// rot +lat : ?
  const R=(a,ax=lat)=>new T.Quaternion().setFromAxisAngle(ax,a*Math.PI/180);
  // base: rest legs + idle arms/head
  const base={q:J.map((j,i)=>/Thigh|Calf|Foot|Toe|Pelvis|Spine|Neck|Head/.test(j.n)||i==0?j.q.clone():idle.fr[0].q[i].clone())};
  const g=(x,c,w)=>{let d=Math.abs(x-c);d=Math.min(d,1-d);return Math.exp(-d*d/(2*w*w))};
  const hip=p=>4+(fem?21:23)*Math.cos(2*Math.PI*p)+3*Math.cos(4*Math.PI*p-1.2)*.6,knee=p=>4+13*g(p,.13,.06)+58*g(p,.735,.095),
    foot=p=>16*g(p,0,.045)-52*g(p,.6,.06)-14*g(p,.7,.07)+8*g(p,.88,.06);
  const fr=[];
  for(let i=0;i<N;i++){const ph=i/N;const s=-1; // +lat rotation swings leg backwards -> s
    const leg=(side,p)=>({t:R(s*hip(p)),c:R(s*(hip(p)-knee(p))),f:R(s*foot(p)),o:R(s*Math.max(foot(p),-22+0*p))});
    const L=leg('L',ph),Rr=leg('R',(ph+.5)%1);const tw=Math.cos(2*Math.PI*ph);
    const arm=(a,e)=>[R(s*a),R(s*(a+e))];const la=arm(-(fem?15:18)*tw-2,14-8*tw),ra=arm((fem?15:18)*tw-2,14+8*tw);const yaw=a=>new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),a*Math.PI/180);
    const lean=R(3);const up=yaw(5*tw).multiply(lean),pel=yaw(-5*tw);
    const q=setAbs(J,base,n=>({'Bip01 Pelvis':pel,'Bip01 L Thigh':L.t,'Bip01 L Calf':L.c,'Bip01 L Foot':L.f,'Bip01 L Toe0':L.o,'Bip01 R Thigh':Rr.t,'Bip01 R Calf':Rr.c,'Bip01 R Foot':Rr.f,'Bip01 R Toe0':Rr.o,'Bip01 Spine':yaw(0).multiply(lean),'Bip01 Spine1':up,'Bip01 Spine2':up,'Bip01 Neck':R(2),'Bip01 Head':R(1),'Bip01 L UpperArm':la[0],'Bip01 L Forearm':la[1],'Bip01 R UpperArm':ra[0],'Bip01 R Forearm':ra[1]}[n]));
    const W=fk(J,q);const lo=Math.min(...['L','R'].flatMap(k=>[posOf(W[I(k+' Foot')]).y-.0,posOf(W[I(k+' Toe0')]).y+(posOf(rest[I(k+' Foot')]).y-posOf(rest[I(k+' Toe0')]).y)*1.0]));
    const r=J[0].t.clone();r.y+=(posOf(rest[I('L Foot')]).y-lo)*.95;fr.push({q,r,pt:J[1].t.clone(),W})}
  const z=f=>posOf(f.W[I('L Foot')]).dot(fwd);const a=fr[Math.round(N*.12)],b=fr[Math.round(N*.45)];const stride=Math.abs(z(b)-z(a))/.33;console.log('stride',stride.toFixed(2),'fwd',fwd.toArray().map(v=>v.toFixed(2)).join());
  return{fr,J,stride}}
function makePray(idle,J,N){const rest=fk(J),I=n=>J.findIndex(j=>j.n==='Bip01 '+n);const fwd=posOf(rest[I('L Toe0')]).sub(posOf(rest[I('L Foot')])).add(posOf(rest[I('R Toe0')])).sub(posOf(rest[I('R Foot')])).setY(0).normalize(),lat=new T.Vector3(0,1,0).cross(fwd);
  const R=a=>new T.Quaternion().setFromAxisAngle(lat,a*Math.PI/180);const fr=[];
  for(let i=0;i<N;i++){const k=(1-Math.cos(2*Math.PI*i/N))/2,a=4+13*k;const b=idle.fr[0];
    const q=setAbs(J,{q:b.q},n=>({'Bip01 Spine':R(a*.5),'Bip01 Spine1':R(a*.8),'Bip01 Spine2':R(a),'Bip01 Neck':R(a+8),'Bip01 Head':R(a+14),'Bip01 L UpperArm':R(-18+a*.5),'Bip01 R UpperArm':R(-18+a*.5),'Bip01 L Forearm':R(-88+a*.6),'Bip01 R Forearm':R(-88+a*.6)}[n]));fr.push({q,r:b.r.clone(),pt:b.pt.clone()})}
  return{fr,J}}
const G={};
for(const s of['m','f']){const idle=await clip(s+'-idle-neutral-01',36,.5,9),talk=await clip(s+'-gestic-talk-neutral-01',40,1,6),photo=await clip(s+'-take-picture',24,2.2,2.4),sit=await clip('m-sit-chair-idle-neutral-01',16,1,5);
  const phone=await clip('m-cell-phone-talk-01',24,2,5);
  G[s]={idle,talk,photo,sit,phone,walk:makeWalk(idle,idle.J,32,s=='f'),pray:makePray(idle,idle.J,24)}}
const DUR={idle:9,talk:6,photo:2.4,sit:5,phone:5,walk:1.05,pray:1.9};
// global joint reduction
const J0=G.m.idle.J;const keep=J0.map((j,i)=>i).filter(i=>!FACE.test(J0[i].n)&&!/Finger\d[12]$/.test(J0[i].n)),remap=J0.map((j,i)=>{let k=i;while(!keep.includes(k))k=J0[k].p;return keep.indexOf(k)});
console.log('joints',keep.length);
const clipsMeta={};const bufs={m:[],f:[]};let off=0;
for(const c of['walk','idle','talk','photo','sit','phone','pray']){clipsMeta[c]={o:off,n:G.m[c].fr.length,d:DUR[c]};off+=G.m[c].fr.length;
  for(const s of['m','f'])for(const f of G[s][c].fr){const a=[];for(const i of keep)a.push(...f.q[i].toArray());a.push(f.r.x/G[s][c].J[0].t.y,f.r.y/G[s][c].J[0].t.y,f.r.z/G[s][c].J[0].t.y,0);bufs[s].push(a)}}
clipsMeta.walk.stride={m:G.m.walk.stride,f:G.f.walk.stride};
for(const s of['m','f']){const a=new Int16Array(bufs[s].flat().map(v=>Math.round(Math.max(-2,Math.min(2,v))*16000)));fs.writeFileSync(OUT+'clips_'+s+'.bin',Buffer.from(a.buffer))}
// ---------- avatars
const sw=(i)=>[ .5+.125*(i%4)+.0625, .5+.125*(i>>2)+.0625 ]; // swatches in lower-right quadrant (uv, v down)
const SW=['#0c0c0e','#17171b','#3a2a1c','#777068','#f2f0ea','#1d2c5c','#7b2f2a','#40502f','#c9b78e','#5a4632','#22303c','#a5342c','#e8e4da','#333','#8a6d4b','#c0c0c0'];
const HAIR={dark:'#1b1512',brown:'#3a2719',grey:'#8d8a86',red:'#5b321b'};
const hair=async b=>{const{data:a}=await sharp(b).ensureAlpha().raw().toBuffer({resolveWithObject:true});let sd=7;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647;
 for(const c of [1,9,3,2]){const X=c%4*256,Y=(c>>2)*256;const L=new Float32Array(65536).fill(.55);for(let q=0;q<5200;q++){let x=rn()*256,y=rn()*250-20,l=30+rn()*50,g=.35+rn()*1.25,dx=(rn()-.5)*.35;for(let k=0;k<l;k++){const yy=Math.round(y+k),xx=Math.round(x+dx*k+Math.sin(k*.09+q)*1.6);if(yy>=0&&yy<256&&xx>=0&&xx<256)L[yy*256+xx]=g}}
  const len=[...Array(256)].map((_,i)=>205+rn()*50+Math.sin(i*.12)*8);for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=((Y+y)*1024+X+x)*4,g=L[y*256+x];for(let k=0;k<3;k++)a[i+k]=Math.min(255,(a[i+k]+8)*g);a[i+3]=y>len[x]?0:255}}
 return sharp(a,{raw:{width:1024,height:1024,channels:4}}).png().toBuffer()};
const DEF=[
 ['business-male-01','m',{hat:1,beard:0,tie:1,w:'haredi'},'haredi1'],['business-male-03','m',{hat:1,beard:3,w:'haredi'},'haredi2'],['business-male-05','m',{hat:1,beard:2,w:'haredi',tie:1},'haredi3'],
 ['business-male-06','m',{kip:0,w:'dati'},'dati1'],['male-adult-08','m',{kip:5,w:'dati'},'dati2'],['male-adult-14','m',{kip:2,w:'dati',beard:3},'dati3'],['business-male-06','m',{tallit:1,kip:4,beard:2,w:'kotel'},'tallit'],
 ['male-adult-01','m',{sun:8,pack:6,w:'tour'},'tour1'],['male-adult-16','m',{pack:5,w:'tour'},'tour2'],['male-adult-11','m',{w:'local'},'local1'],['male-adult-04','m',{w:'local'},'local4'],['male-adult-20','m',{w:'local'},'local5'],['female-adult-12','f',{w:'local'},'fem4'],['business-female-04','f',{w:'dati'},'fem5'],['male-adult-12','m',{pack:13,w:'tour'},'tour3'],['male-adult-05','m',{w:'local'},'local2'],['male-adult-03','m',{w:'local'},'local3'],
 ['male-adult-19','m',{w:'arab'},'arab1'],['military-male-05','m',{olive:1,w:'idf'},'idf1'],['male-child-01','m',{kip:5,w:'kid'},'kid1'],
 ['business-female-02','f',{w:'local'},'fem1'],['female-adult-02','f',{w:'dati'},'fem2'],['female-adult-06','f',{w:'arab'},'arab2'],['female-adult-07','f',{w:'local'},'fem3'],['female-adult-14','f',{pack:7,sun:12,w:'tour'},'tour4'],['female-adult-10','f',{w:'arab'},'arab3'],['female-child-02','f',{w:'kid'},'kid2']];
const man=[];const IMGN={};const only=process.argv[2];
for(const[f,sx,o,id]of DEF){ if(fs.statSync('../full/'+f+'.glb').size<999){console.log('skip',id);continue}if(only&&!only.split(',').includes(id))continue;
  const d=await io.read(SRC+f+'.glb'),S=skel(d),rest=fk(S.J);const jmap=S.js.map(j=>S.L.indexOf(j));const nm=names(S.J);
  const gi=i=>remap[J0.findIndex(j=>j.n===nm[i])];
  const ibm=S.s.getInverseBindMatrices();const JM=S.js.map((j,i)=>rest[jmap[i]].clone().multiply(new T.Matrix4().fromArray(ibm.getElement(i,[]))));
  const P=[],Nn=[],U=[],JI=[],WT=[],IX=[],part=[];const img={};{const D=await io.read('../full/'+f+'.glb');for(const mt of D.getRoot().listMaterials()){const k=/head/.test(mt.getName())?1:/opac|keff/.test(mt.getName())?2:/body|f204/.test(mt.getName())?0:9;if(k===9)console.log('  extra',f,mt.getName());const t=mt.getBaseColorTexture();if(t)img[k]=t.getImage();const q=mt.getNormalTexture();if(q)(img.n??={})[k]=q.getImage()}}
  for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives()){const mt=p.getMaterial(),k=/head/.test(mt.getName())?1:/opac|keff/.test(mt.getName())?2:/body|f204/.test(mt.getName())?0:9;if(k===9)continue;
    const A=n=>p.getAttribute(n),b0=P.length/3,n=A('POSITION').getCount();const e=[];
    for(let i=0;i<n;i++){const v=V(A('POSITION').getElement(i,[])),no=V(A('NORMAL').getElement(i,[])),j=A('JOINTS_0').getElement(i,[]),w=A('WEIGHTS_0').getElement(i,[]);const sum=w.reduce((a,b)=>a+b)||1;
      const m4=new T.Matrix4();m4.elements.fill(0);for(let q=0;q<4;q++)for(let z=0;z<16;z++)m4.elements[z]+=JM[j[q]].elements[z]*w[q]/sum;
      const pp=v.applyMatrix4(m4);const nn=no.transformDirection(m4);P.push(...pp.toArray());Nn.push(...nn.toArray());
      const uv=A('TEXCOORD_0').getElement(i,[]);const fr=x=>x-Math.floor(x);U.push((k==1?.5:0)+Math.min(.9985,Math.max(.0015,fr(uv[0])))*.5,(k==2?.5:0)+Math.min(.9985,Math.max(.0015,fr(uv[1])))*.5);
      const acc={};for(let q=0;q<4;q++)if(w[q]>0){const g=gi(jmap[j[q]]);acc[g]=(acc[g]||0)+w[q]/sum}const a=Object.entries(acc).sort((x,y)=>y[1]-x[1]).slice(0,4);while(a.length<4)a.push([0,0]);JI.push(...a.map(x=>+x[0]));WT.push(...a.map(x=>x[1]));part.push(k)}
    const id_=p.getIndices();for(let i=0;i<id_.getCount();i++)IX.push(b0+id_.getScalar(i))}
  const jp=n=>posOf(rest[nm.indexOf('Bip01 '+n)]);const fwd=jp('L Toe0').sub(jp('L Foot')).add(jp('R Toe0')).sub(jp('R Foot')).setY(0).normalize();const lat=new T.Vector3(0,1,0).cross(fwd);
  const hj=remap[J0.findIndex(j=>j.n==='Bip01 Head')],sj=remap[J0.findIndex(j=>j.n==='Bip01 Spine2')];
  // head bounds
  let top=-9,fr_=-9,bk=9;const hc=jp('Head');for(let i=0;i<part.length;i++)if(part[i]==1&&JI[i*4]==hj&&WT[i*4]>.8){top=Math.max(top,P[i*3+1]);const z=(P[i*3]-hc.x)*fwd.x+(P[i*3+2]-hc.z)*fwd.z;fr_=Math.max(fr_,z);bk=Math.min(bk,z)}
  if(part.some(p=>p==2))for(let i=0;i<part.length;i++)if(part[i]==2&&JI[i*4]==hj)top=Math.max(top,Math.min(top+.03,P[i*3+1]));
  const cz=(fr_*.8+bk)/2;const C=new T.Vector3(hc.x,0,hc.z).addScaledVector(fwd,cz);
  const add=(g,m4,s,j)=>{g=g.index?g:g;const b0=P.length/3;const pa=g.attributes.position,na=g.attributes.normal;const uv=sw(s);const nm3=new T.Matrix3().getNormalMatrix(m4);
    for(let i=0;i<pa.count;i++){const v=new T.Vector3().fromBufferAttribute(pa,i).applyMatrix4(m4),n=new T.Vector3().fromBufferAttribute(na,i).applyMatrix3(nm3).normalize();P.push(v.x,v.y,v.z);Nn.push(n.x,n.y,n.z);U.push(...uv);JI.push(j,0,0,0);WT.push(1,0,0,0);part.push(3)}
    const ix=g.index;if(ix)for(let i=0;i<ix.count;i++)IX.push(b0+ix.getX(i));else for(let i=0;i<pa.count;i++)IX.push(b0+i)};
  const basis=(y,sc=1,back=0)=>new T.Matrix4().makeBasis(lat.clone().multiplyScalar(sc),new T.Vector3(0,sc,0),fwd.clone().multiplyScalar(sc)).setPosition(C.x-fwd.x*back,y,C.z-fwd.z*back);
  const lathe=(pts,n=20)=>new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),n);
  if(o.hat){const g=lathe([[.0,.118],[.045,.122],[.075,.116],[.09,.1],[.099,.02],[.101,.0],[.135,-.006],[.165,.004],[.166,.008],[.135,-.001],[.1,.006]].reverse());g.scale(.97,1,1.12);const pa=g.attributes.position;for(let i=0;i<pa.count;i++){const x=pa.getX(i),z=pa.getZ(i);if(pa.getY(i)>.09)pa.setY(i,pa.getY(i)-.022*Math.exp(-x*x/.0009));if(Math.hypot(x,z)>.12&&z>0)pa.setY(i,pa.getY(i)-.05*z)}g.computeVertexNormals();add(g,basis(top-.075),0,hj);const b=new T.CylinderGeometry(.1015,.103,.022,20,1,true);b.scale(.97,1,1.12);add(b,basis(top-.06),1,hj)}
  if(o.sun){const g=lathe([[0,.1],[.06,.1],[.088,.085],[.1,.0],[.17,-.03],[.172,-.026],[.1,.006]].reverse());g.scale(.98,1,1.12);g.computeVertexNormals();add(g,basis(top-.068),o.sun,hj)}
  if(o.kip!==undefined){const g=new T.SphereGeometry(.098,16,5,0,Math.PI*2,0,.95);g.scale(.86,.86,1);g.translate(0,-.084,0);const m=basis(top+.007,1,.028).multiply(new T.Matrix4().makeRotationX(-.22));add(g,m,o.kip,hj)}
  if(o.beard!==undefined){const yN=hc.y+.045,yB=hc.y-.07;const nv=part.length;const map={};const hx=hc;const sel=i=>part[i]==1&&(()=>{const y=P[i*3+1],z=(P[i*3]-hc.x)*fwd.x+(P[i*3+2]-hc.z)*fwd.z;return y<yN+.0&&y>yB&&z>cz-.005+(y>hc.y+.0?.02:0)&&WT[i*4]>.35})();
    const n0=IX.length;for(let t=0;t<n0;t+=3){const a=[IX[t],IX[t+1],IX[t+2]];if(!a.every(sel))continue;for(const i of a){if(map[i]===undefined){map[i]=P.length/3;const y=P[i*3+1],z=(P[i*3]-hc.x)*fwd.x+(P[i*3+2]-hc.z)*fwd.z;const l=Math.abs((P[i*3]-hc.x)*lat.x+(P[i*3+2]-hc.z)*lat.z);const k=Math.max(0,Math.min(1,(yN-y)/.055));const mouth=(Math.abs(y-(hc.y+.022))<.011&&l<.022)?0:1;
        const dn=k*(z>fr_*.6?.055:.015);const of=(.003+.013*k)*mouth-(mouth?0:.004);P.push(P[i*3]+Nn[i*3]*of+fwd.x*.01*k,y+Nn[i*3+1]*of*.4-dn,P[i*3+2]+Nn[i*3+2]*of+fwd.z*.01*k);Nn.push(Nn[i*3],Nn[i*3+1]*.5+.2,Nn[i*3+2]);const s=[2,2,14,3][o.beard]===undefined?2:[1,9,3,2][o.beard];const uv=sw(s),la=(P[i*3]-hc.x)*lat.x+(P[i*3+2]-hc.z)*lat.z;U.push(uv[0]+Math.max(-.055,Math.min(.055,la*.62)),uv[1]+Math.max(-.056,Math.min(.056,(.2-(y-yB)/(yN-yB))*.14+(k>.6?.02:0))));JI.push(hj,0,0,0);WT.push(1,0,0,0);part.push(3)}IX.push(map[i])}}
    if(o.hat)for(const s of[1,-1]){const c=new T.TubeGeometry(new T.CatmullRomCurve3([...Array(9)].map((_,i)=>new T.Vector3(Math.cos(i*1.3)*.005,-i*.011,Math.sin(i*1.3)*.005))),16,.004,5);const p=hc.clone().addScaledVector(lat,s*.078).addScaledVector(fwd,cz+.012);add(c,new T.Matrix4().makeTranslation(p.x,hc.y+.075,p.z),[1,9,3,2][o.beard],hj)}}
  if(o.pack){const c=jp('Spine2');const g=new T.SphereGeometry(1,14,10);const pa=g.attributes.position;for(let i=0;i<pa.count;i++){const f=a=>Math.sign(a)*Math.pow(Math.abs(a),.45);pa.setXYZ(i,f(pa.getX(i))*.145,f(pa.getY(i))*.21,f(pa.getZ(i))*.085)}g.computeVertexNormals();let bz=0;for(let i=0;i<part.length;i++)if(part[i]==0&&Math.abs(P[i*3+1]-c.y)<.06&&Math.abs((P[i*3]-c.x)*lat.x+(P[i*3+2]-c.z)*lat.z)<.1)bz=Math.min(bz,(P[i*3]-c.x)*fwd.x+(P[i*3+2]-c.z)*fwd.z);
    add(g,new T.Matrix4().makeBasis(lat,new T.Vector3(0,1,0),fwd).setPosition(c.x+fwd.x*(bz-.065),c.y-.06,c.z+fwd.z*(bz-.065)),o.pack,sj)}
  if(o.tallit){const map={};const n0=IX.length;const ok=new Set([sj,...['Spine','Spine1','L Clavicle','R Clavicle','L UpperArm','R UpperArm','L Forearm','R Forearm','Neck','Pelvis','L Thigh','R Thigh'].map(n=>remap[J0.findIndex(j=>j.n==='Bip01 '+n)])]);const hipY=jp('Pelvis').y-.12;
    for(let t=0;t<n0;t+=3){const a=[IX[t],IX[t+1],IX[t+2]];if(!a.every(i=>part[i]==0&&ok.has(JI[i*4])&&P[i*3+1]>hipY))continue;for(const i of a){if(map[i]===undefined){map[i]=P.length/3;for(let k=0;k<3;k++)P.push(P[i*3+k]+Nn[i*3+k]*.028);Nn.push(Nn[i*3],Nn[i*3+1],Nn[i*3+2]);const y=P[i*3+1];const uv=sw((y<hipY+.09&&y>hipY+.03)?0:4);U.push(...uv);for(let k=0;k<4;k++){JI.push(JI[i*4+k]);WT.push(WT[i*4+k])}part.push(3)}IX.push(map[i])}}
    // hood over head
    const g=new T.SphereGeometry(.125,16,10,0,Math.PI*2,0,2.0);g.scale(.88,1.05,1.12);add(g,basis(top-.112,1,.034),4,hj)}
  // simplified LOD
  const Pf=new Float32Array(P),ix=new Uint32Array(IX);const [mid]=MeshoptSimplifier.simplifyWithAttributes(ix,Pf,3,new Float32Array(U),2,[.4,.4],null,2800*3,.05,['Permissive']);const [lo]=MeshoptSimplifier.simplifyWithAttributes(ix,Pf,3,new Float32Array(U),2,[.4,.4],null,Math.floor(900)*3,.08,['Permissive']);
  const nv=P.length/3;let ymin=9,ymax=-9;for(let i=0;i<nv;i++){ymin=Math.min(ymin,P[i*3+1]);ymax=Math.max(ymax,P[i*3+1])}
  // binary
  const pos=new Int16Array(nv*4),nor=new Int8Array(nv*4),uv=new Uint16Array(nv*2),ji=new Uint8Array(nv*4),wt=new Uint8Array(nv*4);
  for(let i=0;i<nv;i++){for(let k=0;k<3;k++){pos[i*4+k]=Math.round(P[i*3+k]*12000);nor[i*4+k]=Math.round(Nn[i*3+k]*127)}uv[i*2]=U[i*2]*65535;uv[i*2+1]=U[i*2+1]*65535;let s=0;for(let k=0;k<4;k++){ji[i*4+k]=JI[i*4+k];wt[i*4+k]=Math.round(WT[i*4+k]*255);s+=wt[i*4+k]}wt[i*4]+=255-s}
  const i1=new Uint16Array(IX),i2=new Uint16Array(mid),i3=new Uint16Array(lo);const pad=b=>Buffer.concat([b,Buffer.alloc((4-b.length%4)%4)]);
  fs.writeFileSync(OUT+id+'.bin',Buffer.concat([pos,nor,uv,ji,wt,i1,i2,i3].map(a=>pad(Buffer.from(a.buffer,a.byteOffset,a.byteLength)))));
  // texture atlas
  const t=async(b,fx)=>{let s=sharp(Buffer.from(b)).resize(1024,1024,{fit:'fill'}).ensureAlpha();const{data}=await s.raw().toBuffer({resolveWithObject:true});if(fx)for(let i=0;i<data.length;i+=4)fx(data,i);return sharp(data,{raw:{width:1024,height:1024,channels:4}}).png({compressionLevel:1}).toBuffer()};
  const fxB=o.olive?(a,i)=>{const l=(a[i]*.3+a[i+1]*.6+a[i+2]*.1);const q=l*.35+62;a[i]=q*.80;a[i+1]=q*.79;a[i+2]=q*.52}:o.tie?(a,i)=>{const mx=Math.max(a[i],a[i+1],a[i+2]),mn=Math.min(a[i],a[i+1],a[i+2]);const red=(a[i]>a[i+1]*1.6&&a[i]>70&&a[i+1]<110)||(id=='haredi3'&&a[i+2]>a[i+1]*1.35&&a[i]>a[i+1]*1.2);if(red&&!(a[i]>150&&a[i+1]>90)){const l=20+mx*.12;a[i]=a[i+1]=a[i+2]=l}}:null;
  const sws=Buffer.from(`<svg width="1024" height="1024">${SW.map((c,i)=>`<rect x="${i%4*256}" y="${(i>>2)*256}" width="256" height="256" fill="${c}"/>`).join('')}</svg>`);const swh=await hair(sws);
  const comp=[{input:await t(img[0],fxB),left:0,top:0},{input:swh,left:1024,top:1024}];if(img[1])comp.push({input:await t(img[1]),left:1024,top:0});if(img[2])comp.push({input:await t(img[2]),left:0,top:1024});
  const big=await sharp({create:{width:2048,height:2048,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(comp).png({compressionLevel:1}).toBuffer();
  await sharp(big).resize(1536).webp({quality:82,alphaQuality:70}).toFile(OUT+id+'.webp');await sharp(big).resize(1024).webp({quality:78,alphaQuality:70}).toFile(OUT+id+'_m.webp');
  {const c=[];for(const k of [0,1])if(img.n?.[k])c.push({input:await sharp(Buffer.from(img.n[k])).removeAlpha().resize(1024,1024,{fit:'fill'}).png({compressionLevel:1}).toBuffer(),left:k*1024,top:0});const nb=await sharp({create:{width:2048,height:2048,channels:3,background:{r:128,g:128,b:255}}}).composite(c).png({compressionLevel:1}).toBuffer();await sharp(nb).resize(1024).webp({quality:80}).toFile(OUT+id+'_n.webp')}
  man.push({id,sx,w:o.w,nv,i1:i1.length,i2:i2.length,i3:i3.length,h:+(ymax-ymin).toFixed(3),fwd:fwd.toArray(),rest:keep.map(i=>{const k=nm.indexOf(J0[i].n);const j=S.J[k];return[...j.t.toArray().map(v=>+v.toFixed(4)),j.s]}),restq:keep.map(i=>S.J[nm.indexOf(J0[i].n)].q.toArray().map(v=>+v.toFixed(5)))});
  console.log(id,nv,i1.length/3,i2.length/3,i3.length/3,(ymax-ymin).toFixed(2),fs.statSync(OUT+id+'.webp').size>>10)}
fs.writeFileSync(OUT+'people.json',JSON.stringify({joints:keep.map(i=>J0[i].n),parents:keep.map(i=>keep.indexOf(J0[i].p)),clips:clipsMeta,total:off,avatars:man}));
