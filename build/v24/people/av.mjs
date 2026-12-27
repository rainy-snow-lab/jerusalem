import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer';
import sharp from 'sharp';import * as T from 'three';import fs from 'fs';
await MeshoptDecoder.ready;await MeshoptSimplifier.ready;
import {makePlay} from './play.mjs';
import {kit,atlas,undercoat,flat,A as AT,at as atu,M as MM} from './groom.mjs';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const SRC='../full/',MO='../mo/',OUT='/root/work/av/out/';fs.mkdirSync(OUT,{recursive:true});
const SRC0=f=>SRC+f+'.glb';const FACE=/Caninus|Cheek|Eye|brow|Masseter|Mouth|Upperlip|UpperLip|BottomLip|Jaw|Tongue|Nose/;
const lerp1=(a,b,t)=>a+(b-a)*t;const V=a=>new T.Vector3(...a),Q=a=>new T.Quaternion(...a);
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
function setAbs(J,base,spec,ts){ // spec: name -> Quaternion world-space rotation applied to base world orientation
  const W0=fk(J,base.q,ts),q=base.q.map(x=>x.clone()),Wr=[];
  J.forEach((j,i)=>{const pr=j.p<0?new T.Quaternion:Wr[j.p];const w0=rotOf(W0[i]);const f=spec(j.n);
    if(f){const w=f.clone().multiply(w0);q[i]=pr.clone().invert().multiply(w);Wr[i]=w}else Wr[i]=pr.clone().multiply(q[i])});
  return q}
function makeWalk(idle,J,N,fem,O={}){const am=O.amp??1;
  const rest=fk(J),I=n=>J.findIndex(j=>j.n==='Bip01 '+n);
  const fwd=posOf(rest[I('L Toe0')]).sub(posOf(rest[I('L Foot')])).add(posOf(rest[I('R Toe0')])).sub(posOf(rest[I('R Foot')])).setY(0).normalize(),lat=new T.Vector3(0,1,0).cross(fwd).normalize();// rot +lat : ?
  const R=(a,ax=lat)=>new T.Quaternion().setFromAxisAngle(ax,a*Math.PI/180);
  // base: rest legs + idle arms/head
  const base={q:J.map((j,i)=>/Thigh|Calf|Foot|Toe|Pelvis|Spine|Neck|Head/.test(j.n)||i==0?j.q.clone():idle.fr[0].q[i].clone())};
  const g=(x,c,w)=>{let d=Math.abs(x-c);d=Math.min(d,1-d);return Math.exp(-d*d/(2*w*w))};
  const hip=p=>4+(fem?21:23)*am*Math.cos(2*Math.PI*p)+3*Math.cos(4*Math.PI*p-1.2)*.6,knee=p=>4+13*g(p,.13,.06)+58*g(p,.735,.095),
    foot=p=>16*g(p,0,.045)-52*g(p,.6,.06)-14*g(p,.7,.07)+8*g(p,.88,.06);
  const fr=[];
  for(let i=0;i<N;i++){const ph=i/N;const s=-1; // +lat rotation swings leg backwards -> s
    const leg=(side,p)=>({t:R(s*hip(p)),c:R(s*(hip(p)-knee(p))),f:R(s*foot(p)),o:R(s*Math.max(foot(p),-22+0*p))});
    const L=leg('L',ph),Rr=leg('R',(ph+.5)%1);const tw=Math.cos(2*Math.PI*ph);
    const arm=(a,e)=>[R(s*a),R(s*(a+e))];const la=arm(-(fem?15:18)*tw-2,14-8*tw),ra=arm((fem?15:18)*tw-2,14+8*tw);const yaw=a=>new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),a*Math.PI/180);
    const Rf=a=>new T.Quaternion().setFromAxisAngle(fwd,a*Math.PI/180);const sg=lat.dot(posOf(rest[I('L UpperArm')]).sub(posOf(rest[I('R UpperArm')])))>0?1:-1;const lean=R(O.lean??3);if(O.arms==='push'){for(const a of[la,ra]){const w=1.5*Math.cos(4*Math.PI*ph);const e=Rf((a===la?-sg:sg)*16);a[0]=R(s*(17+w));a[1]=e.multiply(R(s*(48+w)))}}if(O.arms==='back'){la[0]=Rf(sg*7).multiply(R(s*-27));la[1]=Rf(-sg*50).multiply(R(s*-34));ra[0]=Rf(-sg*7).multiply(R(s*-27));ra[1]=Rf(sg*50).multiply(R(s*-30))}if(O.arms==='lead'){la[0]=Rf(sg*9).multiply(R(s*(4+3*tw)));la[1]=Rf(sg*12).multiply(R(s*(14+3*tw)))}if(O.arms==='led'){ra[0]=Rf(-sg*30).multiply(R(s*8));ra[1]=Rf(-sg*158).multiply(R(s*-14))}const up=yaw(5*tw).multiply(lean),pel=yaw(-5*tw);
    const q=setAbs(J,base,n=>({'Bip01 Pelvis':pel,'Bip01 L Thigh':L.t,'Bip01 L Calf':L.c,'Bip01 L Foot':L.f,'Bip01 L Toe0':L.o,'Bip01 R Thigh':Rr.t,'Bip01 R Calf':Rr.c,'Bip01 R Foot':Rr.f,'Bip01 R Toe0':Rr.o,'Bip01 Spine':yaw(0).multiply(lean),'Bip01 Spine1':up,'Bip01 Spine2':up,'Bip01 Neck':R((O.lean??3)*.9),'Bip01 Head':R(O.head??1),'Bip01 L UpperArm':la[0],'Bip01 L Forearm':la[1],'Bip01 R UpperArm':ra[0],'Bip01 R Forearm':ra[1]}[n]));
    const W=fk(J,q);const lo=Math.min(...['L','R'].flatMap(k=>[posOf(W[I(k+' Foot')]).y-.0,posOf(W[I(k+' Toe0')]).y+(posOf(rest[I(k+' Foot')]).y-posOf(rest[I(k+' Toe0')]).y)*1.0]));
    const r=J[0].t.clone();r.y+=(posOf(rest[I('L Foot')]).y-lo)*.95;fr.push({q,r,pt:J[1].t.clone(),W})}
  const z=f=>posOf(f.W[I('L Foot')]).dot(fwd);const a=fr[Math.round(N*.12)],b=fr[Math.round(N*.45)];const stride=Math.abs(z(b)-z(a))/.33;{const h=posOf(fr[0].W[I('L Hand')]),r=posOf(fr[0].W[I('Pelvis')]);console.log('hand L',O.arms||'walk',h.y.toFixed(2),h.clone().sub(r).dot(fwd).toFixed(2),h.clone().sub(r).dot(lat).toFixed(2),'R',posOf(fr[0].W[I('R Hand')]).y.toFixed(2))}console.log('stride',stride.toFixed(2),'fwd',fwd.toArray().map(v=>v.toFixed(2)).join());
  return{fr,J,stride}}
// молитва: ступни стоят на месте, наклон идёт от таза и поясницы, ноги подстраиваются под таз (обратная кинематика)
// f(i/N) -> [наклон 0..1, глубина поклона 0..1]
function makePray(idle,J,N,f){const rest=fk(J),I=n=>J.findIndex(j=>j.n==='Bip01 '+n),b=idle.fr[0],ts0=J.map(j=>j.t);ts0[0]=b.r;
  const fwd=posOf(rest[I('L Toe0')]).sub(posOf(rest[I('L Foot')])).add(posOf(rest[I('R Toe0')])).sub(posOf(rest[I('R Foot')])).setY(0).normalize(),lat=new T.Vector3(0,1,0).cross(fwd);
  const R=a=>new T.Quaternion().setFromAxisAngle(lat,a*Math.PI/180),W0=fk(J,b.q,ts0),P0=n=>posOf(W0[I(n)]);
  const legs=['L','R'].map(k=>({k,hip:P0(k+' Thigh'),kn:P0(k+' Calf'),an:P0(k+' Foot')}));for(const l of legs){l.a=l.kn.distanceTo(l.hip);l.b=l.an.distanceTo(l.kn)}
  const mid=legs[0].hip.clone().add(legs[1].hip).multiplyScalar(.5),ank=legs[0].an.clone().add(legs[1].an).multiplyScalar(.5),fr=[];
  const toe=(u,v,w)=>new T.Quaternion().setFromUnitVectors(u.clone().sub(v).normalize(),w);
  for(let i=0;i<N;i++){const[k,d]=f(i/N);
    const hp=2+8*k+26*d,s1=3+20*k+40*d,s2=3+28*k+50*d,ar=s2-6;
    const spec={Pelvis:R(hp),Spine:R(hp),Spine1:R(s1),Spine2:R(s2),Neck:R(s2+7+3*d),Head:R(s2+15+2*k+6*d),'L UpperArm':R(-22+ar),'R UpperArm':R(-22+ar),'L Forearm':R(-86+ar*.8),'R Forearm':R(-86+ar*.8)};
    // таз уходит назад против наклона
    const want=mid.clone();const m2=ank.clone().sub(mid).dot(fwd);want.addScaledVector(fwd,m2+.015-.045*k-.10*d);want.y-=.004+.006*k+.018*d;
    let q=setAbs(J,{q:b.q},n=>spec[n.replace('Bip01 ','')]);const r=b.r.clone();
    const place=()=>{const ts=J.map(j=>j.t);ts[0]=r;const W=fk(J,q,ts),h=posOf(W[I('L Thigh')]).add(posOf(W[I('R Thigh')])).multiplyScalar(.5);r.add(want.clone().sub(h));return W};place();
    let W=place();for(const l of legs){const H=posOf(W[I(l.k+' Thigh')]);const D=l.an.clone().sub(H),L=D.length(),mx=(l.a+l.b)*.9992;if(L>mx)r.y-=L-mx}
    {const ts=J.map(j=>j.t);ts[0]=r;W=fk(J,q,ts)}
    for(const l of legs){const H=posOf(W[I(l.k+' Thigh')]),D=l.an.clone().sub(H),L=Math.min(D.length(),(l.a+l.b)*.9995),u=D.clone().normalize(),x=(l.a*l.a-l.b*l.b+L*L)/(2*L),y=Math.sqrt(Math.max(0,l.a*l.a-x*x)),pole=fwd.clone().addScaledVector(u,-fwd.dot(u)).normalize(),K=H.clone().addScaledVector(u,x).addScaledVector(pole,y);
      spec[l.k+' Thigh']=toe(l.kn,l.hip,K.clone().sub(H).normalize());spec[l.k+' Calf']=toe(l.an,l.kn,l.an.clone().sub(K).normalize());spec[l.k+' Foot']=R(0);spec[l.k+' Toe0']=R(0)}
    q=setAbs(J,{q:b.q},n=>spec[n.replace('Bip01 ','')]);
    // сидур перед грудью: обе ладони снизу под обложкой, большие пальцы у внешних краёв
    {const ts=J.map(j=>j.t);ts[0]=r;W=fk(J,q,ts);const U=new T.Vector3(0,1,0),ab=R(s2*.8),up=U.clone().applyQuaternion(ab),fw=fwd.clone().applyQuaternion(ab);
      const sh=['L','R'].map(k=>posOf(W[I(k+' UpperArm')])),S=sh[0].clone().add(sh[1]).multiplyScalar(.5),L1=sh[0].clone().sub(sh[1]).setY(0).normalize(),tl=BOOK.tilt*Math.PI/180;
      const al=(P0('L Forearm').distanceTo(P0('L UpperArm'))+P0('L Hand').distanceTo(P0('L Forearm')))/.52;if(i===0)console.log('длина руки',al.toFixed(3));const C=S.clone().addScaledVector(up,-BOOK.down*al).addScaledVector(fw,BOOK.out*al),nr=up.clone().multiplyScalar(Math.cos(tl)).addScaledVector(fw,-Math.sin(tl)),pu=fw.clone().multiplyScalar(Math.cos(tl)).addScaledVector(up,Math.sin(tl)),wr=[];
      ['L','R'].forEach((k,z)=>{const o=L1.clone().multiplyScalar(z?-1:1),h0=P0(k+' Hand'),e0=P0(k+' Forearm'),s0=P0(k+' UpperArm'),a=e0.distanceTo(s0),c=h0.distanceTo(e0);
        const Wr=C.clone().addScaledVector(o,BOOK.wx).addScaledVector(pu,BOOK.wu).addScaledVector(nr,BOOK.wn);wr[z]=Wr;
        const frame=(F,N)=>{const f=F.clone().normalize(),n=N.clone().addScaledVector(f,-N.dot(f)).normalize();return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(f,n,f.clone().cross(n)))};
        const F0=P0(k+' Finger2').sub(h0),T0=P0(k+' Finger0').sub(h0),N0=F0.clone().cross(T0).multiplyScalar(z?-1:1);
        const HQ=frame(o.clone().multiplyScalar(-BOOK.fi).add(pu.clone().multiplyScalar(BOOK.fu)).addScaledVector(nr,BOOK.fn),nr).multiply(frame(F0,N0).invert());
        const D=Wr.clone().sub(sh[z]),L=Math.min(D.length(),(a+c)*.998),u=D.clone().normalize(),x=(a*a-c*c+L*L)/(2*L),y=Math.sqrt(Math.max(0,a*a-x*x)),pole=up.clone().multiplyScalar(-1).addScaledVector(o,.42).addScaledVector(fw,-.35);pole.addScaledVector(u,-pole.dot(u)).normalize();
        const E=sh[z].clone().addScaledVector(u,x).addScaledVector(pole,y),fd=Wr.clone().sub(E).normalize(),FQ=toe(h0,e0,fd);
        // поворот кисти вокруг предплечья делим пополам, чтобы рукав не перекручивался
        const d=HQ.clone().multiply(FQ.clone().invert());if(d.w<0)d.set(-d.x,-d.y,-d.z,-d.w);const tw=2*Math.atan2(d.x*fd.x+d.y*fd.y+d.z*fd.z,d.w);if(i===0)console.log('кисть',k,(tw*57.3).toFixed(0),'°, локоть',E.y.toFixed(2),'дотянулся',(D.length()/(a+c)).toFixed(2));
        spec[k+' UpperArm']=toe(e0,s0,E.clone().sub(sh[z]).normalize());spec[k+' Forearm']=new T.Quaternion().setFromAxisAngle(fd,tw*.55).multiply(FQ);spec[k+' Hand']=HQ;
        const tb=o.clone().multiplyScalar(BOOK.to).addScaledVector(pu,BOOK.tu).addScaledVector(nr,BOOK.tn).normalize();spec[k+' Finger0']=toe(BOOK.th?P0(k+' Finger0'):T0,BOOK.th?h0:new T.Vector3,tb)});
      q=setAbs(J,{q:b.q},n=>spec[n.replace('Bip01 ','')]);
      if(i===0){const W2=fk(J,q,ts),bx=wr[1].clone().sub(wr[0]).normalize(),bq=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(bx,nr,bx.clone().cross(nr))),w=wr[0].distanceTo(wr[1]),off=C.clone().sub(wr[0].clone().add(wr[1]).multiplyScalar(.5)).applyQuaternion(bq.clone().invert()).multiplyScalar(1/w);
        idle.book={q:rotOf(W2[I('L Hand')]).invert().multiply(bq).toArray().map(v=>+v.toFixed(5)),o:off.toArray().map(v=>+v.toFixed(4)),w:+w.toFixed(4)}}}
    fr.push({q,r,pt:J[1].t.clone()})}
  return{fr,J,book:idle.book}}
// танец брацлавских хасидов: подскоки с ноги на ногу, руки подняты и ходят из стороны в сторону
function makeDance(idle,J,N){const rest=fk(J),I=n=>J.findIndex(j=>j.n==='Bip01 '+n),fwd=posOf(rest[I('L Toe0')]).sub(posOf(rest[I('L Foot')])).add(posOf(rest[I('R Toe0')])).sub(posOf(rest[I('R Foot')])).setY(0).normalize(),Y=new T.Vector3(0,1,0),lat=Y.clone().cross(fwd);
  const ax=(v,a)=>new T.Quaternion().setFromAxisAngle(v,a*Math.PI/180),R=a=>ax(lat,a),F=a=>ax(fwd,a),sg=lat.dot(posOf(rest[I('L UpperArm')]).sub(posOf(rest[I('R UpperArm')])))>0?1:-1,fr=[],ss=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
  for(let i=0;i<N;i++){const p=i/N,sw=Math.sin(2*Math.PI*p),lift=q=>{q=((q%1)+1)%1;return ss(q/.18)*(1-ss((q-.32)/.18))},soft=q=>.5-.5*Math.cos(4*Math.PI*q);
    const leg=q=>{const l=lift(q),b=10+12*(1-soft(p));return{t:R(-(l*58+b*.55)),c:R(l*34+b*.62),f:R(l*30),o:R(l*30)}},L=leg(p),Q=leg(p+.5),k=5*sw,tl=F(sg*k*.7);
    const arm=(s,q)=>{const w=7*Math.sin(2*Math.PI*p+q)+3*Math.cos(4*Math.PI*p);return[F(s*(104+w)).multiply(R(-12)),F(s*(158+w*1.5+k*s)).multiply(R(-16)),F(s*(168+w*2.2)).multiply(R(-10))]},A=arm(sg,0),B=arm(-sg,2.4);
    const spec={Pelvis:ax(Y,6*sw),'L Thigh':L.t,'L Calf':L.c,'L Foot':L.f,'L Toe0':L.o,'R Thigh':Q.t,'R Calf':Q.c,'R Foot':Q.f,'R Toe0':Q.o,Spine:R(3),Spine1:tl.clone().multiply(R(1)),Spine2:tl.clone().multiply(ax(Y,-5*sw)),Neck:tl.clone().multiply(R(-3)),Head:tl.clone().multiply(R(-7+4*soft(p))),'L UpperArm':A[0],'L Forearm':A[1],'L Hand':A[2],'R UpperArm':B[0],'R Forearm':B[1],'R Hand':B[2]};
    const q=setAbs(J,idle.fr[0],n=>spec[n.replace('Bip01 ','')]),W=fk(J,q),lo=Math.min(...['L','R'].flatMap(k=>[posOf(W[I(k+' Foot')]).y,posOf(W[I(k+' Toe0')]).y+posOf(rest[I(k+' Foot')]).y-posOf(rest[I(k+' Toe0')]).y]));
    const r=J[0].t.clone();r.y+=posOf(rest[I('L Foot')]).y-lo+.055*Math.max(0,Math.sin(4*Math.PI*p+.4))**1.5;fr.push({q,r,pt:J[1].t.clone()})}
  return{fr,J}}
const PLAY=['violin','clar','acc','guitar','oud','darb'],G={},BOOK={tilt:48,down:.27,out:.33,wx:.135,wu:-.10,wn:-.040,fi:.62,fu:.8,fn:.05,to:-.05,tu:.95,tn:.28,th:1};
for(const s of['m','f']){const idle=await clip(s+'-idle-neutral-01',36,.5,9),talk=await clip(s+'-gestic-talk-neutral-01',40,1,6),sit=await clip('m-sit-chair-idle-neutral-01',16,1,5);
  
  G[s]={idle,talk,sit,walk:makeWalk(idle,idle.J,32,s=='f'),push:makeWalk(idle,idle.J,32,s=='f',{arms:'push',lean:6,amp:.92}),old:makeWalk(idle,idle.J,32,s=='f',{arms:'back',lean:11,head:4,amp:.66}),lead:makeWalk(idle,idle.J,32,s=='f',{arms:'lead'}),led:makeWalk(idle,idle.J,32,s=='f',{arms:'led',amp:1.05}),pray:makePray(idle,idle.J,24,t=>[(1-Math.cos(2*Math.PI*t))/2,0]),
  bow:makePray(idle,idle.J,80,t=>{const e=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)},d=e((t-.62)/.13)*(1-e((t-.82)/.15));return[t<.6?(1-Math.cos(2*Math.PI*t*5))/2*.8:0,d]})}}
for(const s of['m','f'])for(const f of G[s].sit.fr){f.r=f.r.clone();f.r.y-=.295} // стул 45 см: ступни на земле
for(const s of['m','f']){const g=G[s],st=makePray(g.idle,g.idle.J,48,t=>[.10+.10*Math.sin(2*Math.PI*t),0]).fr,si=g.sit.fr,se=Array.from({length:48},(_,i)=>{const k=i/48*si.length,a=si[k|0],b=si[((k|0)+1)%si.length],f=k%1;return{q:a.q.map((q,j)=>q.clone().slerp(b.q[j],f)),r:a.r.clone().lerp(b.r,f),pt:a.pt}});for(const k of PLAY)g[k]=makePlay(k,k==='oud'||k==='darb'?se:st,k==='oud'||k==='darb'?g.sit.J:g.idle.J,fk,setAbs)}
const HOLD=['photo','phone','snap','cam'];for(const s of['m','f'])for(const k of HOLD)G[s][k]=makePlay(k,G[s].idle.fr,G[s].idle.J,fk,setAbs);
for(const s of['m','f'])G[s].dance=makeDance(G[s].idle,G[s].idle.J,32);
const DUR={dance:1.12,violin:3.2,clar:4,acc:4,guitar:4,oud:4,darb:2.31,idle:9,talk:6,photo:9,snap:9,cam:9,sit:5,phone:9,walk:1.05,pray:2.1,bow:10.5,push:1.1,old:1.35,lead:1.05,led:.9};
// global joint reduction
const J0=G.m.idle.J;const keep=J0.map((j,i)=>i).filter(i=>!FACE.test(J0[i].n)&&!/Finger\d[12]$/.test(J0[i].n)),remap=J0.map((j,i)=>{let k=i;while(!keep.includes(k))k=J0[k].p;return keep.indexOf(k)});
console.log('joints',keep.length);
const clipsMeta={};const bufs={m:[],f:[]};let off=0;
for(const c of['walk','idle','talk','photo','sit','phone','pray','push','old','lead','led','bow',...PLAY,'dance','snap','cam']){clipsMeta[c]={o:off,n:G.m[c].fr.length,d:DUR[c]};off+=G.m[c].fr.length;
  for(const s of['m','f'])for(const f of G[s][c].fr){const a=[];for(const i of keep)a.push(...f.q[i].toArray());a.push(f.r.x/G[s][c].J[0].t.y,f.r.y/G[s][c].J[0].t.y,f.r.z/G[s][c].J[0].t.y,0);bufs[s].push(a)}}
for(const c of['walk','push','old','lead','led'])clipsMeta[c].stride={m:G.m[c].stride,f:G.f[c].stride};
for(const c of[...PLAY,...HOLD])clipsMeta[c].play={m:G.m[c].play,f:G.f[c].play};
for(const c of['pray','bow'])clipsMeta[c].book={m:G.m[c].book,f:G.f[c].book};
for(const s of['m','f']){const a=new Int16Array(bufs[s].flat().map(v=>Math.round(Math.max(-2,Math.min(2,v))*16000)));fs.writeFileSync(OUT+'clips_'+s+'.bin',Buffer.from(a.buffer))}
// ---------- avatars
async function tallitTex(o){ // 1,8 на 1,3 м: шерсть, полосы у коротких краёв, воротник, уголки, бахрома и кисти
  const W=1024,HC=799,col=o.blue?'#22357e':'#15151a',c2=o.blue?'#3a51a8':'#26262c';let sv='';const X=m=>m/1.8*W;
  for(const s of[0,1]){const at=(m,w,c=col,op=1)=>{const x=X(m),q=X(w);sv+=`<rect x="${(s?W-x-q:x).toFixed(1)}" y="0" width="${q.toFixed(1)}" height="${HC}" fill="${c}" fill-opacity="${op}"/>`};
    if(o.blue){at(.10,.012);at(.125,.05);at(.187,.012);at(.23,.02);at(.262,.006,c2);at(.29,.02);at(.34,.05);at(.402,.012)}else{at(.085,.010);at(.105,.075);at(.190,.010);at(.222,.014);at(.246,.014);at(.270,.014);at(.302,.045);at(.357,.010);at(.390,.008,c2)}}
  // уголки и воротник
  const Y=m=>m/1.3*HC;for(const x of[0,W-X(.085)])for(const y of[0,HC-Y(.085)])sv+=`<rect x="${x}" y="${y}" width="${X(.085)}" height="${Y(.085)}" fill="#f6f4ee" stroke="#d9d4c6" stroke-width="2"/>`;
  const aw=X(.74),ah=Y(.085),ax=(W-aw)/2;sv+=`<rect x="${ax}" y="0" width="${aw}" height="${ah}" fill="${o.blue?'#dfe2ea':'#dcd8cc'}"/><rect x="${ax+3}" y="3" width="${aw-6}" height="${ah-6}" fill="none" stroke="${o.blue?'#5d6fae':'#a7a191'}" stroke-width="2.5"/>`;
  for(let i=0;i<22;i++){const x=ax+aw*(i+.5)/22,y=ah/2;sv+=`<path d="M${x-8} ${y} L${x} ${y-12} L${x+8} ${y} L${x} ${y+12} Z" fill="none" stroke="${o.blue?'#6d7fbc':'#b3ac99'}" stroke-width="2.4"/><circle cx="${x}" cy="${y}" r="3" fill="${o.blue?'#5d6fae':'#9d967f'}"/>`}
  let sd=11;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647;let fr='';for(let x=2;x<W;x+=7){const l=40+rn()*12;fr+=`<path d="M${x} 818 q${(rn()-.5)*5} ${l/2} ${(rn()-.5)*6} ${l}" stroke="${rn()<.5?'#efece3':'#dedacd'}" stroke-width="4.2" fill="none"/>`}
  let tz='';const y0=(.905)*1024;for(let k=0;k<5;k++)for(let i=0;i<8;i++){const x=12+k*58+i*7;tz+=`<path d="M${x} ${y0-7} l4 14" stroke="#d2ccbc" stroke-width="2.5"/>`}
  tz=`<rect x="8" y="${y0-7}" width="330" height="14" rx="5" fill="#f1eee6"/>${tz}`;for(let k=0;k<6;k++)tz+=`<rect x="${8+k*62}" y="${y0-11}" width="15" height="22" rx="6" fill="#e9e5da"/>`;for(let i=0;i<8;i++){const y=y0+(i-3.5)*6.4;tz+=`<path d="M325 ${y0+(i-3.5)*1.4} C420 ${y} 520 ${y+(rn()-.5)*14} ${860+rn()*130} ${y+(rn()-.5)*8}" stroke="${i%2?'#efece3':'#ddd8ca'}" stroke-width="4" fill="none"/>`}
  const base=await sharp(Buffer.from(`<svg width="1024" height="1024"><rect width="1024" height="${HC+8}" fill="#efebe0"/>${sv}${fr}${tz}</svg>`)).ensureAlpha().raw().toBuffer();
  for(let y=0;y<HC+8;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4,tw=((x+y)&3)<2?1:.965,g=(.975+.05*rn())*tw;const dark=base[i]<90;for(let k=0;k<3;k++)base[i+k]=Math.min(255,base[i+k]*g+(dark?rn()*7:0))}
  return sharp(base,{raw:{width:1024,height:1024,channels:4}}).png({compressionLevel:1}).toBuffer()}
const sw=flat; // ровные цвета
const SW=['#0c0c0e','#17171b','#3a2a1c','#777068','#f2f0ea','#1d2c5c','#7b2f2a','#40502f','#c9b78e','#5a4632','#22303c','#a5342c','#e8e4da','#333','#4a3222','#d6d2c9'];
const HF='Liberation Sans';const HAIR={dark:'#1b1512',brown:'#3a2719',grey:'#8d8a86',red:'#5b321b'};
const hair=async b=>{const{data:a}=await sharp(b).ensureAlpha().raw().toBuffer({resolveWithObject:true});let sd=7;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647;
 for(const c of [1,9,3,2,14,15]){const X=c%4*256,Y=(c>>2)*256;const L=new Float32Array(65536).fill(.55);for(let q=0;q<5200;q++){let x=rn()*256,y=rn()*250-20,l=30+rn()*50,g=.35+rn()*1.25,dx=(rn()-.5)*.35;for(let k=0;k<l;k++){const yy=Math.round(y+k),xx=Math.round(x+dx*k+Math.sin(k*.09+q)*1.6);if(yy>=0&&yy<256&&xx>=0&&xx<256)L[yy*256+xx]=g}}
  const len=[...Array(256)].map((_,i)=>205+rn()*50+Math.sin(i*.12)*8);for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=((Y+y)*1024+X+x)*4,g=L[y*256+x];for(let k=0;k<3;k++)a[i+k]=Math.min(255,(a[i+k]+8)*g);a[i+3]=y>len[x]?0:255}}
 return sharp(a,{raw:{width:1024,height:1024,channels:4}}).png().toBuffer()};
const DEF=[
 ['business-male-01','m',{hat:1,beard:0,tie:1,w:'haredi'},'haredi1'],['business-male-03','m',{hat:1,beard:3,w:'haredi'},'haredi2'],['business-male-05','m',{hat:1,beard:2,w:'haredi',tie:1},'haredi3'],
 ['business-male-06','m',{kip:0,w:'dati'},'dati1'],['male-adult-08','m',{kip:5,w:'dati'},'dati2'],['male-adult-14','m',{kip:2,w:'dati',beard:3},'dati3'],['business-male-06','m',{drape:'hood',tef:1,beard:4,long:1,sw:{15:'#35281f'},w:'kotel'},'tallit'],
 ['male-adult-01','m',{sun:8,pack:6,w:'tour'},'tour1'],['male-adult-16','m',{pack:5,w:'tour'},'tour2'],['male-adult-11','m',{w:'local'},'local1'],['male-adult-04','m',{w:'local'},'local4'],['male-adult-20','m',{w:'local'},'local5'],['female-adult-12','f',{w:'local'},'fem4'],['business-female-04','f',{w:'dati'},'fem5'],['male-adult-12','m',{pack:13,w:'tour'},'tour3'],['male-adult-05','m',{w:'local'},'local2'],['male-adult-03','m',{w:'local'},'local3'],
 ['male-adult-19','m',{w:'arab'},'arab1'],['police-male-04','m',{idf:'p04',boots:[96,52,36],pin:1,tag:['#7d2230','#f4efe2','wing'],cuff:3,w:'idf'},'idf1'],['police-male-01','m',{idf:'p01',head:'police-male-06',hand:[1.12,1.20,1.24],boots:[34,32,31],kip:5,sw:{5:'#23335c',6:'#4d2c56'},roll:1,tag:['#4d2c56','#f4efe2','fox'],cuff:2,w:'idf'},'idf2'],
 ['security-female-01','f',{idf:'sf',boots:[34,32,31],hair:[.46,.38,.34],pony:1,sw:{6:'#1c1d20'},roll:1,tag:['#22406e','#f0d060','torch'],cuff:2,w:'idf'},'idf3'],['police-male-04','m',{idf:'p04',head:'police-male-07',boots:[92,50,35],sw:{6:'#5a3a22'},roll:1,tag:['#3f5a2c','#f0d060','tree'],cuff:3,w:'idf'},'idf4'],['male-child-01','m',{kip:5,w:'kid'},'kid1'],
 ['business-female-02','f',{w:'local'},'fem1'],['female-adult-02','f',{w:'dati'},'fem2'],['female-adult-06','f',{w:'arab'},'arab2'],['female-adult-07','f',{w:'local'},'fem3'],['female-adult-14','f',{pack:7,sun:12,w:'tour'},'tour4'],['female-adult-10','f',{w:'arab'},'arab3'],['female-child-02','f',{w:'kid'},'kid2'],
 ['female-adult-15','f',{neck:[226,222,214],scarf:1,cut:.6,sw:{10:'#6d2536',11:'#23262e'},skirt:[.99,.30,11,0],w:'dati'},'mom1'],['business-female-03','f',{scarf:2,sw:{10:'#2b3a34',11:'#4a4038'},skirt:[.98,.28,11,0],w:'dati'},'mom2'],['female-adult-11','f',{neck:[52,46,66],scarf:3,fx:'mom3',sw:{10:'#c9c2b4',11:'#1d2436'},skirt:[.98,.24,11,0],w:'dati'},'mom3'],
 ['male-adult-03','m',{hat:1,beard:4,long:1,coat:1,fx:'rab1',w:'rabbi'},'rabbi1'],['business-male-04','m',{shtr:1,beard:4,long:1,coat:1,payot:1,fx:'rab2',w:'rabbi'},'rabbi2'],['business-male-07','m',{kip:0,beard:4,long:1,payot:1,fx:'rab3',w:'rabbi'},'rabbi3'],
 ['male-child-01','m',{kip:5,payot:1,beardless:1,fx:'boy',w:'kid'},'boy1'],['female-child-01','f',{fx:'girl',sw:{11:'#262c44'},skirt:[.92,.30,11,0],w:'kid'},'girl1'],
 ['female-child-01','f',{fx:'girl',top:[128,34,46],hair:[.40,.33,.30],braid:2,sw:{11:'#2b2d36',14:'#3b2618',13:'#f0ece2'},skirt:[.92,.28,11,0],w:'kid'},'girl2'],
 ['female-child-01','f',{fx:'girl',top:[44,56,96],hair:[.66,.50,.40],braid:1,sw:{11:'#5b2a35',14:'#5a3620',13:'#7a2433'},skirt:[.92,.28,11,0],w:'kid'},'girl3'],
 // v19: брацлавские хасиды, религиозные сионисты в вязаных кипах, хабадники
 ['business-male-06','m',{head:'male-adult-10',w:'breslov'},'breslov1'],['male-adult-03','m',{head:'male-adult-11',fx:'rab1',w:'breslov'},'breslov2'],['business-male-07','m',{head:'male-adult-16',fx:'rab3',w:'breslov'},'breslov3'],
 ['male-adult-11','m',{head:'male-adult-20',fx:'rc',w:'dati'},'dati4'],['male-adult-16','m',{head:'business-male-01',fx:'rc',w:'dati'},'dati5'],['male-adult-20','m',{head:'male-adult-03',fx:'rc',w:'dati'},'dati6'],
 ['business-male-03','m',{head:'male-adult-08',w:'habad'},'habad1'],['male-adult-03','m',{head:'business-male-07',fx:'rab1',w:'habad'},'habad2'],['business-male-06','m',{head:'male-adult-20',w:'habad'},'habad3'],
 ['male-adult-14','m',{drape:'sh',kip:4,beard:3,blue:1,sw:{5:'#f2f0ea'},w:'kotel'},'tallit2']];
// v15: волосы, бороды и одежда
const FED={H:.116,brim:.058,curl:.020,dip:.018,pinch:1.9};const BLK={c:'#121214',k:'twill'},VEL={c:'#141416',d:'#141416'},STR='#d9c391';
const NN={knit:1,c:'#f1eee4',d:'#2a4fa8',text:'נ נח נחמ נחמן מאומן',size:1.24,back:.40,th:.0085,pom:.012,rings:26};
const G15={
 breslov1:{kip:NN,beard:{chin:.105,cheek:.020,side:.6,n:480,puff:.06,mus:.018},bc:'#2c1d14',hc:'#2c1d14',payot:{L:.150,r:.0085,turns:4.6},crop:{},tz:{L:.30,y:.998,yb:1.014,over:1}},
 breslov2:{kip:NN,beard:{chin:.125,cheek:.022,side:.62,n:500,puff:.10,mus:.020},bc:'#7a4526',hc:'#7a4526',payot:{L:.165,r:.0085,turns:5},crop:{},coat:1,ca:BLK},
 breslov3:{kip:NN,beard:{chin:.070,cheek:.018,side:.6,n:460,mus:.016},bc:'#a97c48',hc:'#b58a55',payot:{L:.125,r:.0085,turns:4.2},crop:{},tz:{L:.30,y:.992,yb:1.012,over:1,blue:1}},
 dati4:{kip:{knit:1,c:'#7c2a35',size:.98,th:.0075,rings:24,teeth:18,bands:[[.30,.36,'#e8dfc8'],[.48,.62,'#d8a13c','z'],[.70,.76,'#e8dfc8'],[.78,.92,'#2f6f74','d'],[.94,1.1,'#e8dfc8']]},beard:{chin:.030,cheek:.012,mus:.012,side:.6,n:480},bc:'#3a251a',hc:'#3a251a',crop:{},payot:{L:.055,r:.006,turns:2.6},tz:{L:.29,y:.895,yb:.900},rc:{top:[176,196,206],plaid:[[44,70,104],[122,36,44]],s:.55}},
 dati5:{kip:{knit:1,c:'#e9e2cf',size:1.04,th:.0075,rings:24,teeth:14,bands:[[.40,.46,'#3c6aa0'],[.55,.74,'#3c6aa0','z'],[.80,.86,'#79a35a'],[.93,1.1,'#3c6aa0']]},beard:{chin:.012,cheek:.007,mus:.009,side:.5,n:520,under:.6,rough:1},bc:'#241812',hc:'#241812',crop:{},payot:{L:.080,r:.007,turns:3},tz:{L:.29,y:.892,yb:.912,blue:1},rc:{top:[122,128,92],logo:1}},
 dati6:{kip:{knit:1,c:'#2b2f38',d:'#c9b98f',size:.84,teeth:20},beard:{chin:.040,cheek:.013,side:.6,mus:.014,n:460},bc:'#9a938a',hc:'#8f8a84',crop:{},specs:{},rc:{top:[58,74,104]}},
 habad1:{hat:FED,beard:{chin:.085,cheek:.020,side:.6,n:480,puff:.05,mus:.017},bc:'#3b2417',tz:{L:.25,y:.812,jk:1}},
 habad2:{hat:FED,beard:{chin:.140,cheek:.024,side:.62,n:520,puff:.12,mus:.024},bc:'#bdb6ab',hc:'#a09a92',coat:1,sash:1,ca:BLK,specs:{round:1}},
 habad3:{hat:FED,beard:{chin:.040,cheek:.015,side:.6,n:460,mus:.013},bc:'#5a3a22',hc:'#4a2f1c',tz:{L:.28,y:.998,yb:1.014,over:1}},
 haredi1:{hat:{},beard:{chin:.052,cheek:.013,side:.5},bc:'#1f1713',payot:{L:.060,r:.0045},tz:{L:.25,y:.822,jk:1}},
 haredi2:{hat:{brim:.074},beard:{chin:.105,cheek:.018,side:.55,n:420},bc:'#4b2e1b',payot:{L:.085},specs:{},tz:{L:.25,y:.812,jk:1}},
 haredi3:{hat:{H:.106,brim:.066},beard:{chin:.034,cheek:.010,side:.5},bc:'#2b1f17',payot:{L:.05,r:.004},tz:{L:.25,y:.812,jk:1}},
 dati1:{kip:{knit:1,c:'#e9e6dc',d:'#31508e',size:.70},crop:{},beard:{chin:.014,cheek:.009,mus:.010,side:.6,n:520,under:.62,rough:1.0},tz:{L:.27,y:.998,yb:1.014,over:1}},
 dati2:{kip:{knit:1,c:'#23315a',d:'#b9c4de',size:.66},crop:{}},
 dati3:{kip:{knit:1,c:'#5a4230',d:'#d8c9a4',size:.72},hc:'#4a2f20',bc:'#70452a',crop:{},beard:{chin:.036,cheek:.013,side:.6},tz:{L:.28,y:1.008,yb:1.024,over:1}},
 tallit:{beard:{chin:.13,cheek:.020,side:.6,n:430,puff:.1},bc:'#5b5148'},
 tallit2:{kip:{knit:1,c:'#efece3',d:'#a9b7d6',size:.72},crop:{},beard:{chin:.055,cheek:.015,side:.6}},
 tour1:{sun:{},cb:{c:STR,k:'straw'},ca:{c:'#5d6b3f',k:'twill'},pk:1},tour2:{pk:1,crop:{},ca:{c:'#28407a',k:'twill'}},tour3:{pk:1,crop:{},ca:{c:'#3a3d42',k:'twill'},specs:{r:.0012}},tour4:{sun:{},pk:1,cb:{c:'#e3d3a6',k:'straw'},ca:{c:'#8c3a34',k:'twill'},sw:{1:'#7a2f2a'}},
 local1:{crop:{}},local2:{crop:{}},local3:{specs:{round:1}},local4:{crop:{}},local5:{crop:{}},arab1:{beard:{chin:.011,cheek:.007,mus:.013,side:.5,n:520,under:.6,rough:1.0}},
 idf2:{kip:{knit:1,c:'#23335c',d:'#e4e0d2',size:.62},crop:{}},kid1:{kip:{knit:1,c:'#2c4c8c',d:'#f0ece0',size:.78},crop:{}},
 mom1:{tichel:{},cb:{c:'#6d2536',d:'#c98f86',e:'#e7d2b4',k:'floral',s:5},skirt:[1.07,.30,'aline'],ca:{c:'#23262e',k:'twill'},hc:'#2a1c14'},
 mom2:{tichel:{tails:0,bun:.030,mat2:0},cb:{c:'#5a7468',k:'knit'},skirt:[.98,.28,'pleat'],hem:3,sw:{3:'#64503e'},ca:{c:'#4a4038',k:'twill'}},
 mom3:{tichel:{},cb:{c:'#c9c2b4',d:'#6d7f9d',e:'#33405e',k:'stripe',s:9},skirt:[1.0,.24,'aline'],ca:{c:'#28344f',k:'denim'}},
 rabbi1:{hat:{brim:.072},beard:{chin:.155,cheek:.024,side:.62,n:520,puff:.12,mus:.024},bc:'#cbc5ba',payot:{L:.07},coat:1,ca:BLK,specs:{},hc:'#8d8a86'},
 rabbi2:{shtr:1,beard:{chin:.185,cheek:.026,side:.62,n:560,puff:.12,mus:.024},bc:'#b6aea0',payot:{L:.115,turns:4.4,r:.0068},coat:1,sash:1,ca:{c:'#101014',k:'robe',d:'#17171d',e:'#1f1f28'},hc:'#4a2f1c'},
 rabbi3:{kip:{c:'#121214',size:.84},beard:{chin:.15,cheek:.024,side:.62,n:500,puff:.12,mus:.022},bc:'#8d857a',payot:{L:.09},specs:{round:1},tz:{L:.30,y:.992,yb:1.012,over:1},crop:{}},
 boy1:{kip:{c:'#121214',size:.86},payot:{L:.075,r:.0055,turns:3.2},bc:'#33231a',crop:{},tz:{L:.21,y:.724}},
 girl1:{plait:1,hc:'#8f6b42',skirt:[.92,.30,'pleat'],ca:{c:'#262c44',k:'twill'}},
 girl2:{plait:2,hc:'#2c1c12',skirt:[.92,.28,'pleat'],ca:{c:'#2b2d36',d:'#7a2433',e:'#c9c2b4',k:'plaid'}},
 girl3:{plait:1,hc:'#5a3620',skirt:[.92,.28,'aline'],ca:{c:'#5b2a35',k:'twill'}}};
for(const d of DEF){const o=d[2],g=G15[d[3]];for(const k of['hat','beard','kip','sun','payot','beardless','long','shtr','coat','braid','skirt'])delete o[k];if(o.scarf&&!g?.tichel)delete o.scarf;if(o.pack!==undefined&&!g?.pk)delete o.pack;Object.assign(o,g||{})}
const lumAt=async b=>sharp(Buffer.from(b)).removeAlpha().resize(256,256,{fit:'fill'}).blur(1.5).raw().toBuffer();
const man=[];const IMGN={};const only=process.argv[2];
for(const[f,sx,o,id]of DEF){ if(fs.statSync('../full/'+f+'.glb').size<999){console.log('skip',id);continue}if(only&&!only.split(',').includes(id))continue;
  const d=await io.read(SRC+f+'.glb'),S=skel(d),rest=fk(S.J);const jmap=S.js.map(j=>S.L.indexOf(j));const nm=names(S.J);
  const gi=i=>remap[J0.findIndex(j=>j.n===nm[i])];
  const ibm=S.s.getInverseBindMatrices();const JM=S.js.map((j,i)=>rest[jmap[i]].clone().multiply(new T.Matrix4().fromArray(ibm.getElement(i,[]))));
  const P=[],Nn=[],U=[],JI=[],WT=[],IX=[],part=[];const img={};{const D=await io.read('../full/'+f+'.glb');for(const mt of D.getRoot().listMaterials()){const k=/head/.test(mt.getName())?1:/opac|keff/.test(mt.getName())?2:/body|f204/.test(mt.getName())?0:9;if(k===9)console.log('  extra',f,mt.getName());const t=mt.getBaseColorTexture();if(t)img[k]=t.getImage();const q=mt.getNormalTexture();if(q)(img.n??={})[k]=q.getImage()}}
  let hd=null;if(o.head){const e=await io.read(SRC0(o.head)),Sh=skel(e),rh=fk(Sh.J),jm=Sh.js.map(j=>Sh.L.indexOf(j)),nh=names(Sh.J),ib=Sh.s.getInverseBindMatrices();const at=(R,n,N)=>posOf(R[N.indexOf('Bip01 '+n)]);const sh=at(rest,'Head',nm).sub(at(rh,'Head',nh));const D=await io.read('../full/'+o.head+'.glb');for(const mt of D.getRoot().listMaterials())if(/head/.test(mt.getName())){img[1]=mt.getBaseColorTexture().getImage();const q=mt.getNormalTexture();if(q)(img.n??={})[1]=q.getImage()}
    hd={d:e,JM:Sh.js.map((j,i)=>new T.Matrix4().makeTranslation(sh.x,sh.y,sh.z).multiply(rh[jm[i]]).multiply(new T.Matrix4().fromArray(ib.getElement(i,[])))),gi:i=>remap[J0.findIndex(j=>j.n===nh[jm[i]])]}}
  const prims=[...d.getRoot().listMeshes().flatMap(m=>m.listPrimitives()).filter(p=>!hd||!/head/.test(p.getMaterial().getName())).map(p=>[p,JM,i=>gi(jmap[i])]),...(hd?hd.d.getRoot().listMeshes().flatMap(m=>m.listPrimitives()).filter(p=>/head/.test(p.getMaterial().getName())).map(p=>[p,hd.JM,hd.gi]):[])];
  for(const[p,JM,gj]of prims){{const mt=p.getMaterial(),k=/head/.test(mt.getName())?1:/opac|keff/.test(mt.getName())?2:/body|f204/.test(mt.getName())?0:9;if(k===9)continue;
    const A=n=>p.getAttribute(n),b0=P.length/3,n=A('POSITION').getCount();const e=[];
    for(let i=0;i<n;i++){const v=V(A('POSITION').getElement(i,[])),no=V(A('NORMAL').getElement(i,[])),j=A('JOINTS_0').getElement(i,[]),w=A('WEIGHTS_0').getElement(i,[]);const sum=w.reduce((a,b)=>a+b)||1;
      const m4=new T.Matrix4();m4.elements.fill(0);for(let q=0;q<4;q++)for(let z=0;z<16;z++)m4.elements[z]+=JM[j[q]].elements[z]*w[q]/sum;
      const pp=v.applyMatrix4(m4);const nn=no.transformDirection(m4);P.push(...pp.toArray());Nn.push(...nn.toArray());
      const uv=A('TEXCOORD_0').getElement(i,[]);const fr=x=>x-Math.floor(x);U.push((k==1?.5:0)+Math.min(.9985,Math.max(.0015,fr(uv[0])))*.5,(k==2?.5:0)+Math.min(.9985,Math.max(.0015,fr(uv[1])))*.5);
      const acc={};for(let q=0;q<4;q++)if(w[q]>0){const g=gj(j[q]);acc[g]=(acc[g]||0)+w[q]/sum}const a=Object.entries(acc).sort((x,y)=>y[1]-x[1]).slice(0,4);while(a.length<4)a.push([0,0]);JI.push(...a.map(x=>+x[0]));WT.push(...a.map(x=>x[1]));part.push(k)}
    const id_=p.getIndices();for(let i=0;i<id_.getCount();i++)IX.push(b0+id_.getScalar(i))}}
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
  const COR=[],pj0=[C.x,0,C.z];const dr=o.drape&&await drape();
  async function drape(){ // талит: ткань посчитана отдельно (drape.cpp) на фигуре в молитвенной позе, здесь её возвращают в исходную позу костей
    const fr=G.m.pray.fr[6],qs=S.J.map(j=>{const k=J0.findIndex(q=>q.n===j.n);return k<0?j.q:fr.q[k]}),ts=S.J.map(j=>j.t);ts[0]=fr.r.clone().multiplyScalar(S.J[0].t.y/G.m.pray.J[0].t.y);
    const Wp=fk(S.J,qs,ts),BM=keep.map(i=>{const k=nm.indexOf(J0[i].n);return Wp[k].clone().multiply(rest[k].clone().invert())});
    const mix=(ji,wt)=>{const m=new T.Matrix4();m.elements.fill(0);for(let q=0;q<ji.length;q++)for(let z=0;z<16;z++)m.elements[z]+=BM[ji[q]].elements[z]*wt[q];return m};
    const n=part.length,pp=[],pn=[];for(let i=0;i<n;i++){const m=mix(JI.slice(i*4,i*4+4),WT.slice(i*4,i*4+4));const v=new T.Vector3(P[i*3],P[i*3+1],P[i*3+2]).applyMatrix4(m),q=new T.Vector3(Nn[i*3],Nn[i*3+1],Nn[i*3+2]).transformDirection(m);pp.push(v.x,v.y,v.z);pn.push(q.x,q.y,q.z)}
    const pj=n=>posOf(Wp[nm.indexOf('Bip01 '+n)]).toArray(),fh=new T.Vector3(C.x+fwd.x*(fr_-cz-.018),top-.045,C.z+fwd.z*(fr_-cz-.018)).applyMatrix4(BM[hj]).toArray();
    fs.writeFileSync('../drape/'+id+'_body.json',JSON.stringify({p:pp.map(v=>+v.toFixed(4)),n:pn.map(v=>+v.toFixed(3)),part,ix:IX,head:pj('Head'),neck:pj('Neck'),fh,mode:o.drape,bk:(()=>{const M=n=>Wp[nm.indexOf('Bip01 '+n)],B=G.m.pray.book,a=posOf(M('L Hand')),b=posOf(M('R Hand')),q=rotOf(M('L Hand')).multiply(Q(B.q));return[...V(B.o).multiplyScalar(a.distanceTo(b)).applyQuaternion(q).add(a.add(b).multiplyScalar(.5)).toArray(),...q.toArray()]})()}));
    if(process.env.DUMP){console.log('dumped',id);process.exit(0)}
    return{pp,pn,mix,bn:n,...JSON.parse(fs.readFileSync('../drape/'+id+'_cloth.json'))}}
  if(dr){const{pp,pn,mix,bn:n,nu,nv:mv,p:cp,n:cn}=dr,cell=.05,H=new Map,ky=(x,y,z)=>(Math.floor(x/cell)+99)*1e6+(Math.floor(y/cell)+99)*1e3+Math.floor(z/cell)+99;
    for(let i=0;i<n;i++){if(part[i]===2||part[i]===3)continue;const k=ky(pp[i*3],pp[i*3+1],pp[i*3+2]);(H.get(k)??H.set(k,[]).get(k)).push(i)}
    const near=(x,y,z)=>{let L=[];for(let r=1;r<15&&L.length<10;r++){L=[];for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)for(let c=-r;c<=r;c++){const l=H.get(ky(x+a*cell,y+b*cell,z+c*cell));if(l)for(const i of l)L.push([(pp[i*3]-x)**2+(pp[i*3+1]-y)**2+(pp[i*3+2]-z)**2,i])}}return L.sort((a,b)=>a[0]-b[0]).slice(0,24)};
    const NJ=keep.length,Wc=[],cov=new Set,AR=keep.map((i,k)=>{const t=J0[i].n.match(/^Bip01 ([LR]) (Forearm|Hand|Finger)/);return t?keep.findIndex(q=>J0[q].n==='Bip01 '+t[1]+' UpperArm'):k});/* предплечья с сидуром скручены, ткань держится за плечо */for(let q=0;q<nu*mv;q++){const w=new Float32Array(NJ),L=near(cp[q*3],cp[q*3+1],cp[q*3+2]),d0=Math.sqrt(L[0][0])+.02;for(const[d,i]of L){const k=Math.exp(-d/(d0*d0));for(let e=0;e<4;e++)w[AR[JI[i*4+e]]]+=k*WT[i*4+e]}
      // пальцы и кисти ткань не тянут за собой
      const s=w.reduce((a,b)=>a+b);for(let e=0;e<NJ;e++)w[e]/=s;Wc.push(w)}
    for(let it=0;it<14;it++){const W2=Wc.map(w=>w.slice());for(let j=0;j<mv;j++)for(let i=0;i<nu;i++){const q=j*nu+i,w=Wc[q];let c=1;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=i+a,y=j+b;if(x<0||y<0||x>=nu||y>=mv)continue;c++;const u=W2[y*nu+x];for(let e=0;e<NJ;e++)w[e]+=u[e]}for(let e=0;e<NJ;e++)w[e]/=c}}
    const top4=w=>{const a=[...w].map((v,i)=>[i,v]).sort((x,y)=>y[1]-x[1]).slice(0,4),s=a.reduce((q,x)=>q+x[1],0);return a.map(x=>[x[0],x[1]/s])};
    const put=(x,y,z,nx,ny,nz,u,v,w4)=>{const m=mix(w4.map(a=>a[0]),w4.map(a=>a[1])).invert(),p=new T.Vector3(x,y,z).applyMatrix4(m),k=new T.Vector3(nx,ny,nz).transformDirection(m);P.push(p.x,p.y,p.z);Nn.push(k.x,k.y,k.z);U.push(u*.5,.5+v*.5);JI.push(...w4.map(a=>a[0]));WT.push(...w4.map(a=>a[1]));part.push(4);return P.length/3-1};
    // тело под тканью не нужно
    const CH=new Map;for(let j=2;j<mv-2;j++)for(let i=2;i<nu-2;i++){const q=(j*nu+i)*3,k=ky(cp[q],cp[q+1],cp[q+2]);(CH.get(k)??CH.set(k,[]).get(k)).push(q)}
    for(let i=0;i<n;i++){if(part[i]!==0)continue;let b=9;for(let a=-1;a<2;a++)for(let c=-1;c<2;c++)for(let d=-1;d<2;d++){for(const q of CH.get(ky(pp[i*3]+a*cell,pp[i*3+1]+c*cell,pp[i*3+2]+d*cell))||[]){const x=cp[q]-pp[i*3],y=cp[q+1]-pp[i*3+1],z=cp[q+2]-pp[i*3+2],l=Math.hypot(x,y,z);if(l<b&&(x*pn[i*3]+y*pn[i*3+1]+z*pn[i*3+2])>l*.35)b=l}}if(b<.036)cov.add(i)}
    {let w=0;for(let t=0;t<IX.length;t+=3){if(cov.has(IX[t])&&cov.has(IX[t+1])&&cov.has(IX[t+2]))continue;IX[w++]=IX[t];IX[w++]=IX[t+1];IX[w++]=IX[t+2]}IX.length=w}
    const VT=.78,id0=[];for(let j=0;j<mv;j++)for(let i=0;i<nu;i++){const q=j*nu+i;id0[q]=put(cp[q*3],cp[q*3+1],cp[q*3+2],cn[q*3],cn[q*3+1],cn[q*3+2],.004+.992*i/(nu-1),.004+(VT-.008)*j/(mv-1),top4(Wc[q]))}
    for(let j=0;j<mv-1;j++)for(let i=0;i<nu-1;i++){const a=id0[j*nu+i],b=a+1,c=a+nu,d=c+1;(i+j)&1?IX.push(a,c,b,b,c,d):IX.push(a,c,d,a,d,b)}
    const cv=q=>new T.Vector3(cp[q*3],cp[q*3+1],cp[q*3+2]),nr=q=>new T.Vector3(cn[q*3],cn[q*3+1],cn[q*3+2]);
    for(const e of[0,nu-1]){let pr=null;for(let j=0;j<mv;j++){const q=j*nu+e,q2=j*nu+(e?e-2:2),a=cv(q),d=a.clone().sub(cv(q2)).normalize().multiplyScalar(.6).add(new T.Vector3(0,-.6,0)).normalize().multiplyScalar(.075),b=a.clone().add(d),n=nr(q),w=top4(Wc[q]),u=.004+.992*j/(mv-1);const r=[put(a.x,a.y,a.z,n.x,n.y,n.z,u,.80,w),put(b.x,b.y,b.z,n.x,n.y,n.z,u,.852,w)];if(pr)IX.push(pr[0],pr[1],r[0],r[0],pr[1],r[1]);pr=r}}
    // цицит на четырёх углах
    const ed=(s0,st,lim,f)=>{let l=0,k=s0;while(l<.045&&k!==lim){l+=cv(f(k)).distanceTo(cv(f(k+st)));k+=st}return k};
    for(const e of[0,1])for(const g of[0,1]){const j0=g?mv-1:0,i0=e?nu-1:0,i=ed(i0,e?-1:1,nu>>1,k=>j0*nu+k),j=ed(j0,g?-1:1,mv>>1,k=>k*nu+i0),q=j*nu+i,w=top4(Wc[q]),m=mix(w.map(a=>a[0]),w.map(a=>a[1])).invert(),a=cv(q),n=nr(q);if(n.dot(a.clone().sub(new T.Vector3(...pj0)).setY(0))<0)n.negate();COR.push({a:a.addScaledVector(n,.006),n,w,m})}
  }
  // волосы, бороды, головные уборы, одежда (groom.mjs)
  const skj=n=>remap[J0.findIndex(j=>j.n==='Bip01 '+n)],MT=[],SH=[],X1=[],X2=[],X3=[];
  const kill=f=>{let w=0;for(let t=0;t<IX.length;t+=3){const a=[IX[t],IX[t+1],IX[t+2]];if(f(a))continue;IX[w++]=a[0];IX[w++]=a[1];IX[w++]=a[2]}IX.length=w};
  const loc=(i)=>[(P[i*3]-hc.x)*lat.x+(P[i*3+2]-hc.z)*lat.z,P[i*3+1]-hc.y,(P[i*3]-hc.x)*fwd.x+(P[i*3+2]-hc.z)*fwd.z];
  const addS=(g,s,jw,uvf)=>{const b0=P.length/3,pa=g.attributes.position,na=g.attributes.normal,u0=g.attributes.uv,uv=sw(s);for(let i=0;i<pa.count;i++){const v=new T.Vector3().fromBufferAttribute(pa,i),n=new T.Vector3().fromBufferAttribute(na,i);P.push(v.x,v.y,v.z);Nn.push(n.x,n.y,n.z);const q=uvf?[0,0]:[0,0];U.push(uv[0]+q[0],uv[1]+q[1]);const w=jw(v,i);while(w.length<4)w.push([0,0]);JI.push(...w.map(x=>x[0]));WT.push(...w.map(x=>x[1]));part.push(3)}for(let i=0;i<g.index.count;i++)IX.push(b0+g.index.getX(i))};
  const IXA=IX.slice(),armJ=new Set(['Clavicle','UpperArm','Forearm','Hand','Finger0','Finger1','Finger2','Finger3','Finger4'].flatMap(n=>[skj('L '+n),skj('R '+n)])),bodyN=part.length;let ymn=9;for(let i=0;i<bodyN;i++)ymn=Math.min(ymn,P[i*3+1]);const Yb=y=>ymn+y*(top-ymn)/1.75;
  const jpo=(n,q)=>{const i=nm.indexOf('Bip01 '+n);return i<0?(q?null:hc.clone()):posOf(rest[i])};
  const X={P,Nn,U,JI,WT,part,MT,SH,IX,X1,X2,X3,hc,fwd,lat,cz,top,hj,skj,jp:jpo,armJ,bodyN,cap2:!o.scarf,seed:id.length*7+id.charCodeAt(id.length-1)},K=kit(X);
  const hd3=await sharp(Buffer.from(img[1])).removeAlpha().resize(256,256,{fit:'fill'}).blur(1.2).raw().toBuffer(),hcol=(u,v)=>{const i=(Math.min(255,v*256|0)*256+Math.min(255,Math.max(0,u*256|0)))*3;return[hd3[i],hd3[i+1],hd3[i+2]]};
  if(o.scarf){kill(a=>a.every(i=>part[i]==2&&P[i*3+1]>hc.y-.35));
    if(o.cut)kill(a=>a.every(i=>part[i]==1)&&a.some(i=>{const v=(U[i*2+1])*2,u=(U[i*2]-.5)*2;return v>o.cut&&(u<.27||u>.62||v>.84)&&!(u<.36&&v>.6)&&loc(i)[2]<.05}));
    for(let i=0;i<part.length;i++)if(part[i]==1&&WT[i*4]>.5&&JI[i*4]==hj){const l=loc(i);if(l[1]>.02&&l[2]<cz-.02){const r=Math.hypot(l[0]/.082,(l[2]-cz)/.10);if(r>1){const k=1/r;P[i*3]+=lat.x*l[0]*(k-1)+fwd.x*(l[2]-cz)*(k-1);P[i*3+2]+=lat.z*l[0]*(k-1)+fwd.z*(l[2]-cz)*(k-1)}}}}
  if(o.plait)kill(a=>a.every(i=>part[i]===1&&U[i*2+1]>.31&&U[i*2]>.75&&loc(i)[2]<cz-.03));
  K.collect();
  // цвет волос и кожи с самой текстуры
let tc=[0,0,0],tn=0;const sk=hcol(.5,.235),lm=c=>c[0]*.3+c[1]*.6+c[2]*.1;{const L=[];for(let i=0;i<bodyN;i++)if(part[i]===1){const l=loc(i);if(l[1]>.05&&l[2]<cz)L.push(hcol((U[i*2]-.5)*2,U[i*2+1]*2))}L.sort((a,b)=>lm(a)-lm(b));for(const c of L.slice(L.length*.1|0,Math.max(1,L.length*.4|0))){for(let k=0;k<3;k++)tc[k]+=c[k];tn++}}tc=tc.map(v=>v/Math.max(1,tn));const dst=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),bald=dst(tc,sk)<45;const hx=c=>'#'+c.map(v=>Math.round(Math.min(255,Math.max(0,v))).toString(16).padStart(2,'0')).join('');
  o.hc??=hx(tc.map(v=>v*1.15+8));o.bc??=hx(tc.map(v=>v*1.05+5));console.log(id,'hair',o.hc,'skin',hx(sk),bald?'BALD':'');if(bald)delete o.crop;
  const FLT=0;
  if(o.hat)K.hat(o.hat);if(o.sun)K.sun(o.sun);if(o.shtr)K.shtr();if(o.kip)K.kippa(o.kip);if(o.tichel)K.tichel(o.tichel);
  if(o.scarf)kill(a=>a.every(i=>part[i]===1)&&a.some(i=>{const l=loc(i);return l[2]<-.088||(l[1]>.06&&l[2]<-.05)||(l[1]>.075&&l[2]<0&&Math.abs(l[0])>.082)||(l[1]>-.02&&Math.abs(l[0])>.100)||(l[1]<-.02&&Math.abs(l[0])>.074&&l[2]<.05)}));
  if(o.beard)K.beard(o.beard);if(o.payot)K.payot(o.payot);if(o.specs)K.specs(o.specs);
  if(o.crop)K.crop({...o.crop,sh:(u,v)=>Math.min(1,Math.max(.45,lm(hcol(u,v))/lm(tc)*.86))},(u,v,p)=>{const l=K.L3(p);if(l[1]<.03||(l[2]>cz+.02&&l[1]<.155&&Math.abs(l[0])<.066))return 0;if(X.kip&&X.kip(p))return 0;if(Math.hypot((Math.abs(u-.5)-.252)/.05,(v-.335)/.075)<1)return 0;const c=hcol(u,v);return dst(c,tc)<dst(c,sk)*.8?1:0});
  if(o.tef){const d=new T.Vector3(0,1,0).multiplyScalar(.62).addScaledVector(fwd,.78).normalize(),p0=K.V(0,.115,cz),p=p0.clone().addScaledVector(d,K.headR(p0,d)+.004),y=new T.Vector3().crossVectors(d,lat).normalize(),bx=(q,w,e)=>new T.BoxGeometry(q,w,e),m=new T.Matrix4().makeBasis(lat,y,d).setPosition(p.x,p.y,p.z);add(bx(.034,.032,.032),m.clone().multiply(new T.Matrix4().makeTranslation(0,.002,.018)),0,hj);add(bx(.050,.044,.007),m,0,hj)}
  if(o.pack!==undefined)K.pack({});if(o.plait)K.plait(o.plait,{bk});
  if(o.skirt)K.skirt(Yb(o.skirt[0]),Yb(o.skirt[1]),o.skirt[2],{band:o.hem===undefined,hem:o.hem});if(o.coat)K.skirt(Yb(1.06),Yb(.36),'coat',{flare:.04});if(o.sash)K.sash(Yb(1.05),0);
  if(o.coat)for(let i=0;i<5;i++){const y=Yb(1.0-i*.055)}
  if(o.tz)K.tzitzit(o.tz);
  for(const c of COR){const sd=new T.Vector3(c.n.z,0,-c.n.x);if(sd.lengthSq()<.01)sd.set(1,0,0);sd.normalize();const nz=new T.Vector3(-sd.z,0,sd.x);K.fringe(d=>c.a.clone().addScaledVector(c.n,.004*Math.min(1,d/.03)).add(new T.Vector3(0,-d,0)),.32,{n:{x:sd,z:nz},r:.0034,mat:0,xf:p=>p.applyMatrix4(c.m),wf:()=>c.w.map(x=>x.slice())})}
  if(o.skirt||o.coat){const[a,b]=o.skirt||[1.06,.36];K.cutBody(Yb(a)-.010,Yb(b+.10))}
  if(o.scarf){const {data}=await sharp(Buffer.from(img[1])).removeAlpha().resize(512,512).blur(2).raw().toBuffer({resolveWithObject:true});const lum=i=>{const x=Math.min(511,(U[i*2]-.5)*1024|0),y=Math.min(511,U[i*2+1]*1024|0),q=(y*512+x)*3;return data[q]};const lo=[];for(let i=0;i<part.length;i++){const l=part[i]===1?loc(i):0;lo[i]=l&&lum(i)<112&&((l[2]<cz+.01&&l[1]<.10)||l[1]<-.03||Math.abs(l[0])>.078)}kill(a=>a.filter(i=>lo[i]).length>=2)
    // мелкие обрывки волос
    const pr=new Map,gk=i=>Math.round(P[i*3]*4000)+','+Math.round(P[i*3+1]*4000)+','+Math.round(P[i*3+2]*4000),fd=k=>{while(pr.get(k)!==k)k=pr.get(k);return k};for(let t=0;t<IX.length;t+=3)if(part[IX[t]]===1){const k=[0,1,2].map(e=>gk(IX[t+e]));for(const q of k)if(!pr.has(q))pr.set(q,q);for(const q of[1,2]){const x=fd(k[0]),y=fd(k[q]);if(x!==y)pr.set(x,y)}}
    const cn=new Map;for(let t=0;t<IX.length;t+=3)if(part[IX[t]]===1){const r=fd(gk(IX[t])),c=cn.get(r)||[0,0,0];const l=loc(IX[t]);c[0]++;c[1]+=l[2];c[2]+=l[1];cn.set(r,c)}kill(a=>{if(part[a[0]]!==1)return false;const c=cn.get(fd(gk(a[0])));return c[0]<70&&c[1]/c[0]<cz+.02});K.nape()}
  if(o.idf){
    const uvq=(x,y,w,h)=>(u,v)=>[(x+u*w)/2048,(1024+y+(1-v)*h)/2048];const addT=(g,m,q,j)=>{const b=P.length/3,u=g.attributes.uv;add(g,m,0,j);for(let i=0;i<u.count;i++){const t=q(u.getX(i),u.getY(i));U[(b+i)*2]=t[0];U[(b+i)*2+1]=t[1]}};
    if(o.idf==='sf')kill(a=>a.every(i=>part[i]===0)&&a.every(i=>{const x=U[i*2]*2,y=U[i*2+1]*2;return y>.845&&x>.38&&x<.62}));
    const SJ=jp('L UpperArm'),EJ=jp('L Forearm'),NJ=jp('Neck'),up=new T.Vector3(0,1,0),dn=EJ.clone().sub(SJ).normalize(),no=up.clone().addScaledVector(dn,-up.dot(dn)).normalize(),wd=new T.Vector3().crossVectors(dn,no).normalize(),cl=skj('L Clavicle'),ua=skj('L UpperArm');
    const near=(c,dir,r)=>{let m=-9;for(let i=0;i<bodyN;i++){if(part[i]!==0)continue;const v=new T.Vector3(P[i*3],P[i*3+1],P[i*3+2]).sub(c),h=v.dot(dir);if(v.addScaledVector(dir,-h).length()<r&&h<.16)m=Math.max(m,h)}return m};
    {const c=SJ.clone().addScaledVector(dn,.062),h=near(c,no,.035);const g=new T.PlaneGeometry(1,1,4,4),pa=g.attributes.position;for(let i=0;i<pa.count;i++){const x=pa.getX(i);pa.setXYZ(i,x*.050,pa.getY(i)*.062,-.030*x*x)}g.computeVertexNormals();const X=new T.Vector3().crossVectors(dn.clone().negate(),no);addT(g,new T.Matrix4().makeBasis(X,dn.clone().negate(),no).setPosition(...c.addScaledVector(no,h+.007).toArray()),uvq(20,20,320,400),ua)}
    if(o.roll){const a=NJ.clone().lerp(SJ,.70);a.y=SJ.y;const ys=[];const N=9;for(let k=0;k<N;k++){const z=(k/(N-1)-.5)*.17,c=a.clone().addScaledVector(fwd,z);ys.push(c.y+Math.max(-.04,near(c,up,.03)))}
      const g=new T.SphereGeometry(1,22,16),pa=g.attributes.position;const Z=z=>{const t=Math.min(N-1.001,Math.max(0,(z/.17+.5)*(N-1))),i=t|0;return lerp1(ys[i],ys[i+1],t-i)};
      for(let i=0;i<pa.count;i++){const f=(q,e)=>Math.sign(q)*Math.pow(Math.abs(q),e);const x=f(pa.getX(i),.6)*.029,y=f(pa.getY(i),.7)*.0125,z=f(pa.getZ(i),.6)*.082;const w=1+.10*Math.sin(z*70+x*60);pa.setXYZ(i,x*w,Z(z)-a.y+.010+y*w-(Math.abs(x)>.02?.003:0),z)}g.computeVertexNormals();
      const M=new T.Matrix4().makeBasis(lat,up,fwd).setPosition(a.x,a.y,a.z);const cl2=()=>[[cl,.8],[sj,.2]];g.applyMatrix4(M);const b0=P.length/3;addS(g,6,cl2,(u,v)=>[(((u*3)%1)-.5)*.08,(v-.5)*.08]);const u=g.attributes.uv;for(let i=0;i<u.count;i++){const t=uvq(420,20,500,250)(u.getX(i),u.getY(i));U[(b0+i)*2]=t[0];U[(b0+i)*2+1]=t[1]}
      const st=new T.BoxGeometry(.135,.004,.040,8,1,2),sp=st.attributes.position;const xs=[...Array(9)].map((_,i)=>{const c=a.clone().addScaledVector(lat,(i/8-.5)*.135);return c.y+near(c,up,.022)-a.y}).map((v,i,A)=>i<4?Math.min(v,A[4]+.012):v);for(let i=0;i<sp.count;i++){const x=sp.getX(i),k=x/.0675,q=Math.round((k*.5+.5)*8),b=Math.max(0,1-Math.pow(Math.abs(x)/.040,3));sp.setY(i,sp.getY(i)+(b>0?Math.max(xs[q]+.003,Z(0)-a.y+.024*b):xs[q]+.003))}st.computeVertexNormals();st.applyMatrix4(M);const b1=P.length/3;addS(st,7,cl2);const su=st.attributes.uv;for(let i=0;i<su.count;i++){const t=uvq(420,300,500,130)(su.getX(i),su.getY(i));U[(b1+i)*2]=t[0];U[(b1+i)*2+1]=t[1]}
      const pn=new T.SphereGeometry(1,10,8);pn.scale(.010,.012,.004);const zf=.079;pn.applyMatrix4(new T.Matrix4().makeBasis(lat,up,fwd).setPosition(a.x+fwd.x*zf,Z(zf)+.012,a.z+fwd.z*zf));const b2=P.length/3;addS(pn,8,cl2);for(let i=b2;i<P.length/3;i++){U[i*2]=(20+90)/2048;U[i*2+1]=(1024+520)/2048}}
    if(o.idf==='p04'){const pc=jp('Pelvis');let y=-9;for(let i=0;i<bodyN;i++)if(part[i]===0&&U[i*2+1]*2*900/1<16&&(U[i*2]*2*900<262||U[i*2]*2*900>640))y=Math.max(y,P[i*3+1]);const c=pc.clone().setY(y-.020),h=near(c,fwd,.025);const g=new T.BoxGeometry(.046,.034,.008);addT(g,new T.Matrix4().makeBasis(lat,up,fwd).setPosition(c.x+fwd.x*(h+.008),c.y,c.z+fwd.z*(h+.008)),uvq(40,470,100,150),skj('Pelvis'))}
    if(o.pin){const c=hc.clone().addScaledVector(lat,.030);let m=-9;const y=top-.045;for(let i=0;i<bodyN;i++)if(part[i]===1&&Math.abs(P[i*3+1]-y)<.018){const l=loc(i);if(Math.abs(l[0]-.030)<.02)m=Math.max(m,l[2])}const g=new T.PlaneGeometry(.026,.030);g.rotateY(.28);addT(g,new T.Matrix4().makeBasis(lat,up,fwd).setPosition(c.x+fwd.x*(m+.004),y,c.z+fwd.z*(m+.004)),uvq(200,460,160,184),hj)}
  }
  // simplified LOD
  const Pf=new Float32Array(P),Uf=new Float32Array(U),sim=(f,n,e)=>{const L=[];for(let t=0;t<IX.length;t+=3)if(f(part[IX[t]]))L.push(IX[t],IX[t+1],IX[t+2]);return L.length<=n*3?L:[...MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(L),Pf,3,Uf,2,[.4,.4],null,n*3,e,['Permissive'])[0]]};
  // лицо упрощается отдельно и бережнее остального
  const hd_=p=>p===1,rs=p=>p!==1,mid=[...sim(hd_,o.midh||1250,.05),...sim(rs,o.mid||2350,.05)],lo=[...sim(hd_,330,.08),...sim(rs,o.lo||950,.08)];
  const nv=P.length/3;let ymin=9,ymax=-9;for(let i=0;i<nv;i++){ymin=Math.min(ymin,P[i*3+1]);ymax=Math.max(ymax,P[i*3+1])}
  // binary
  const pos=new Int16Array(nv*4),nor=new Int8Array(nv*4),uv=new Uint16Array(nv*2),ji=new Uint8Array(nv*4),wt=new Uint8Array(nv*4);
  for(let i=0;i<nv;i++){for(let k=0;k<3;k++){pos[i*4+k]=Math.round(P[i*3+k]*12000);nor[i*4+k]=Math.round(Nn[i*3+k]*127)}pos[i*4+3]=MT[i]||0;nor[i*4+3]=Math.round((SH[i]??1)*127);uv[i*2]=U[i*2]*65535;uv[i*2+1]=U[i*2+1]*65535;let s=0;for(let k=0;k<4;k++){ji[i*4+k]=JI[i*4+k];wt[i*4+k]=Math.round(WT[i*4+k]*255);s+=wt[i*4+k]}wt[i*4]+=255-s}
  const i1=new Uint16Array([...IX,...X1]),i2=new Uint16Array([...mid,...X2]),i3=new Uint16Array([...lo,...X3]);const pad=b=>Buffer.concat([b,Buffer.alloc((4-b.length%4)%4)]);
  fs.writeFileSync(OUT+id+'.bin',Buffer.concat([pos,nor,uv,ji,wt,i1,i2,i3].map(a=>pad(Buffer.from(a.buffer,a.byteOffset,a.byteLength)))));
  // texture atlas
  const t=async(b,fx)=>{let s=sharp(Buffer.from(b)).resize(1024,1024,{fit:'fill'}).ensureAlpha();const{data}=await s.raw().toBuffer({resolveWithObject:true});if(fx)for(let i=0;i<data.length;i+=4)fx(data,i);return sharp(data,{raw:{width:1024,height:1024,channels:4}}).png({compressionLevel:1}).toBuffer()};
  const tH=async(b,fx)=>{const p=await t(b,fx);if(!o.beard)return p;const a=await sharp(p).raw().toBuffer();undercoat(a,1024,1024,o.beard,o.bc);return sharp(a,{raw:{width:1024,height:1024,channels:4}}).png({compressionLevel:1}).toBuffer()};
  const fxB=o.olive?(a,i)=>{const l=(a[i]*.3+a[i+1]*.6+a[i+2]*.1);const q=l*.35+62;a[i]=q*.80;a[i+1]=q*.79;a[i+2]=q*.52}:/^haredi|^habad1/.test(id)?(a,i)=>{const r=a[i],g=a[i+1],b=a[i+2],y=i/4/1024|0,x=i/4%1024,l=(r+g+b)/3;if(r>g*1.14&&r>95&&y>560&&(x<330||x>690))return;const mx=Math.max(r,g,b),mn=Math.min(r,g,b);if(l>150&&mx-mn<42)return;const q=7+l*.30+(mx-mn>25?6:0);a[i]=q;a[i+1]=q;a[i+2]=q*1.06}:o.tie?(a,i)=>{const mx=Math.max(a[i],a[i+1],a[i+2]),mn=Math.min(a[i],a[i+1],a[i+2]);const red=(a[i]>a[i+1]*1.6&&a[i]>70&&a[i+1]<110)||(id=='haredi3'&&a[i+2]>a[i+1]*1.35&&a[i]>a[i+1]*1.2);if(red&&!(a[i]>150&&a[i+1]>90)){const l=20+mx*.12;a[i]=a[i+1]=a[i+2]=l}}:null;
  const RCL=0,RCM={'male-adult-11':46,'male-adult-16':95,'male-adult-20':50}[f]||120,RCA=()=>RCM;
  const skin=(r,g,y)=>y>845&&r>g*1.12&&r>95;
  const FX={rab1:(a,i)=>{const r=a[i],g=a[i+1],b=a[i+2],x=i/4%1024,y=i/4/1024|0,l=(r+g+b)/3;if(skin(r,g,y)&&(x<250||x>775))return;if(r>g*1.6&&r>40){a[i]=a[i+1]=a[i+2]=Math.min(238,150+l*.9);return}const q=9+l*.26;a[i]=q;a[i+1]=q;a[i+2]=q*1.05},
   rab2:(a,i)=>{const r=a[i],g=a[i+1],b=a[i+2],y=i/4/1024|0,l=(r+g+b)/3;if(skin(r,g,y))return;const q=8+l*.24;a[i]=q;a[i+1]=q;a[i+2]=q*1.06},
   rab3:(a,i)=>{const r=a[i],g=a[i+1],b=a[i+2],x=i/4%1024,y=i/4/1024|0,l=(r+g+b)/3;if(skin(r,g,y))return;if(y<440&&(x<330||x>700)||(x>330&&x<690&&y>60&&y<850&&!(Math.abs(x-512)<34&&y>480&&y<760))){const q=6+l*(y<440&&(x<330||x>700)?.3:.13);a[i]=q;a[i+1]=q;a[i+2]=q*1.08}},
   rc:(a,i)=>{const r=a[i],g=a[i+1],b=a[i+2],x=i/4%1024,y=i/4/1024|0,l=r*.3+g*.6+b*.1,K=o.rc,side=x<330||x>700;if(side&&y<440)return;if((y>835&&(side||f==='male-adult-16'||x<345||x>680))||(r>g*1.14&&r-b>40&&r>95&&side&&y>560))return;const s=K.s??RCL;let q=Math.min(1.3,.35+.65*l/RCA(x,y));if(K.logo&&x>420&&x<600&&y>540&&y<760)q=.97+.05*Math.sin(x*.7)*Math.sin(y*.7);let c=K.top;if(K.plaid){const u=x%52,v=y%52,A=(u<18?.55:0)+(v<18?.55:0);c=c.map((z,k)=>{let w=z+(K.plaid[0][k]-z)*Math.min(.85,A);if((u>32&&u<36)||(v>32&&v<36))w=w+(K.plaid[1][k]-w)*.6;return w})}for(let k=0;k<3;k++)a[i+k]=Math.min(250,c[k]*q)},
   boy:(a,i)=>{const r=a[i],g=a[i+1],b=a[i+2],x=i/4%1024,y=i/4/1024|0,l=(r+g+b)/3;if(y>855&&r>g*1.1&&r>95)return;if(x>300&&x<720&&y<870){const c=Math.abs(x-512)<30&&y>470&&y<560;const q=c?215+l*.15:10+l*.14;a[i]=a[i+1]=q;a[i+2]=q*1.08}else if(y>440&&y<850){const q=Math.min(246,176+l*.62);a[i]=q;a[i+1]=q;a[i+2]=Math.min(250,q*1.02)}else if(y<=440){const q=8+l*.2;a[i]=a[i+1]=q;a[i+2]=q*1.08}else{const q=l*.22;a[i]=a[i+1]=a[i+2]=q}},
   girl:(a,i)=>{const r=a[i],g=a[i+1],b=a[i+2],x=i/4%1024,y=i/4/1024|0,l=(r+g+b)/3;if(y<300&&(x<330||x>700)){if(r>g*1.1&&r>150&&g>90)return;const q=l*.35+20;a[i]=a[i+1]=a[i+2]=q;return}if(y>530&&(x<330||x>700)){const q=20+l*.12;a[i]=q;a[i+1]=q;a[i+2]=q*1.15;return}if(r>g*1.8&&b>g*1.8){const q=.35+l/170,c=o.top||[150,168,196];a[i]=Math.min(255,c[0]*q);a[i+1]=Math.min(255,c[1]*q);a[i+2]=Math.min(255,c[2]*q)}},
   mom3:(a,i)=>{const r=a[i],g=a[i+1],b=a[i+2],l=(r+g+b)/3;if(l>112)return;const q=.5+l/80;a[i]=70*q;a[i+1]=62*q;a[i+2]=84*q}};
  // --- форма ЦАХАЛа: гладкая оливковая ткань вместо исходной
  let bodyPre=null,bodyPost=null;const OL=[112,108,74];
  if(o.idf){const K={p01:{g:.0052,b:.46},p04:{g:.0150,b:.60},sf:{g:.0100,b:.58}}[o.idf],s=1024/900;
    const boot={p01:(x,y)=>y>625&&x>185&&x<715&&!(y<720&&x>295&&x<612)&&!(y<752&&(x<214||x>686)),p04:(x,y)=>y>545&&x>188&&x<712&&!(x>278&&x<622&&y<668)&&!(y>765&&y<832&&x>322&&x<578),sf:(x,y)=>y>655&&!(y<750&&(x<225||x>684))&&((x>195&&x<330)||(x>575&&x<705))}[o.idf];
    const belt={p01:(x,y)=>x>574&&x<665&&y<440,p04:(x,y)=>y<21&&(x<262||x>640),sf:()=>0}[o.idf];
    const buck={p01:(x,y)=>x>574&&x<665&&y>378&&y<440,p04:()=>0,sf:()=>0}[o.idf];
    const tee={p01:()=>0,p04:()=>0,sf:(x,y)=>(x>395&&x<495&&y>425&&y<632)||(x>300&&x<620&&y>625&&y<700)}[o.idf];
    const skn={p01:(x,y)=>y>715&&(x<235||x>665),p04:(x,y)=>y>552&&(x<266||x>634),sf:(x,y)=>y>735&&(x<235||x>665)}[o.idf];
    FX.idf=(a,i)=>{const x=(i/4%1024)/s,y=(i/4/1024|0)/s,r=a[i],g=a[i+1],b=a[i+2],l=r*.3+g*.6+b*.1;if(skn(x,y)&&r-b>22&&r>g*1.08){if(o.hand)for(let k=0;k<3;k++)a[i+k]=Math.min(255,a[i+k]*o.hand[k]);return}const put=(c,q)=>{a[i]=Math.min(255,c[0]*q);a[i+1]=Math.min(255,c[1]*q);a[i+2]=Math.min(255,c[2]*q)};
      if(boot(x,y))return put(o.boots,.62+l*(o.idf==='p01'?.011:.013));if(buck(x,y))return put([150,132,84],.5+l*.008);if(belt(x,y))return put([58,58,42],.62+l*.012);if(tee(x,y)&&l>70)return put([84,84,60],.45+l*.0026);
      put(OL,Math.min(1.35,K.b+l*K.g))};o.fx='idf';
    // закрасить чужие эмблемы соседней тканью: [x,y,w,h,откуда x,откуда y]
    bodyPre={p01:[[98,444,68,54,98,512],[732,440,68,66,732,512],[346,328,56,26,346,296],[498,328,56,26,498,296]],p04:[[110,408,46,26,110,440],[750,408,46,26,750,440],[338,442,76,27,338,520],[503,502,40,42,503,548],[304,478,34,28,286,478],[562,478,34,28,584,478]],sf:[[382,205,136,44,382,250],[338,420,54,30,338,458]]}[o.idf];
    const cf={p01:[[131,470],[766,470]],p04:[[131,462],[773,462]],sf:[[105,482],[788,482]]}[o.idf];
    const zh={p01:[506,418],p04:[517,456],sf:[532,409]}[o.idf];
    const ch=(x,y)=>[...Array(o.cuff)].map((_,k)=>`<path d="M${x-17} ${y+k*7.2} q17 -5 34 0" stroke="#bdb794" stroke-width="3.2" fill="none"/>`).join('');
    bodyPost=Buffer.from(`<svg width="1024" height="1024" viewBox="0 0 900 900">${cf.map(([x,y])=>`<rect x="${x-20}" y="${y-8}" width="40" height="${o.cuff*7.2+9}" rx="2" fill="#4a4a31"/>${ch(x,y)}`).join('')}<g transform="translate(${zh[0]},${zh[1]})"><rect x="-29" y="-11" width="58" height="22" rx="1.5" fill="#45462e" stroke="#33341f" stroke-width="1"/><text x="0" y="7.6" text-anchor="middle" font-family="${HF}" font-weight="bold" font-size="21" fill="#cfc592">צה״ל</text></g></svg>`)}
  let fxB2=o.fx?FX[o.fx]:fxB;
  const fl=Buffer.from(`<svg width="1024" height="128">${SW.map((c,i)=>o.sw?.[i]||c).map((c,i)=>`<rect x="${i*64}" y="0" width="64" height="128" fill="${c}"/>`).join('')}</svg>`);const gl=await atlas(o);
  if(o.neck){const cj=new Set([skj('Spine'),skj('Spine1'),skj('Spine2'),skj('L Clavicle'),skj('R Clavicle'),skj('Neck')]);let pg='';for(let q=0;q<IXA.length;q+=3){const v=[IXA[q],IXA[q+1],IXA[q+2]];if(!v.every(i=>part[i]===0&&cj.has(JI[i*4])))continue;pg+=`<polygon points="${v.map(i=>`${(U[i*2]*2048).toFixed(1)},${(U[i*2+1]*2048).toFixed(1)}`).join(' ')}"/>`}
    const mk=await sharp(Buffer.from(`<svg width="1024" height="1024"><g fill="#fff" stroke="#fff" stroke-width="3">${pg}</g></svg>`)).extractChannel(0).raw().toBuffer(),nc=o.neck,f0=fxB2;fxB2=(a,i)=>{if(mk[i>>2]>128){const r=a[i],g=a[i+1],b=a[i+2];if(r>g*1.22&&g>b*1.02&&r>88){const l=.62+.38*Math.min(1.1,r/215);a[i]=nc[0]*l;a[i+1]=nc[1]*l;a[i+2]=nc[2]*l;return}}f0&&f0(a,i)}}
  const comp=[{input:await t(img[0],fxB2),left:0,top:0},{input:fl,left:1024,top:1024},...gl];if(img[1])comp.push({input:await tH(img[1],o.hair&&((a,i)=>{const r=a[i]+1,g=a[i+1],b=a[i+2],ss=(x,p,q)=>{x=Math.min(1,Math.max(0,(x-p)/(q-p)));return x*x*(3-2*x)};const y=i/4/1024|0,x=i/4%1024;if(o.plait){if(y>610)return;const dx=(x-512)/215,dy=(y-345)/178,w=ss(b/(g+1),.84,.75)*ss(Math.hypot(dx,dy),.93,1.04)*ss(y,470,415)*ss(Math.hypot((Math.abs(x-512)-262)/48,(y-335)/70),.75,1.1);for(let k=0;k<3;k++)a[i+k]*=1-w+w*o.hair[k];return}if(y>640&&x<400)return;if(o.pony&&y>560){if(!(x>470&&y>580+(1000-x)*.625))return;if(r+g+b>70)for(let k=0;k<3;k++)a[i+k]*=o.hair[k];return}const dx=(x-512)/225,dy=(y-330)/175,fc=y>640?1:ss(Math.hypot(dx,dy),.88,1.06),nk=y>640?1:ss(y,470,415);const w=ss(b/(g+1),.755,.69)*fc*nk;for(let k=0;k<3;k++)a[i+k]*=1-w+w*o.hair[k]})),left:1024,top:0});if(img[2])comp.push({input:await t(img[2]),left:0,top:1024});
  if(dr)comp.push({left:0,top:1024,input:await tallitTex(o)});
  if(o.idf){const s=1024/900,b0=await sharp(Buffer.from(img[0])).resize(1024,1024,{fit:'fill'}).removeAlpha().png().toBuffer();const pc=[];for(const[x,y,w,h,X,Y]of bodyPre){const q=v=>Math.round(v*s);const W=q(w),H=q(h);const a=await sharp(b0).extract({left:q(X),top:q(Y),width:W,height:H}).ensureAlpha().raw().toBuffer();for(let j=0;j<H;j++)for(let i=0;i<W;i++){const e=Math.min(i,j,W-1-i,H-1-j);a[(j*W+i)*4+3]=Math.min(255,e*64+40)}pc.push({input:await sharp(a,{raw:{width:W,height:H,channels:4}}).png().toBuffer(),left:q(x),top:q(y)})}
    const b1=await sharp(b0).composite(pc).png().toBuffer();comp[0].input=await sharp(await t(b1,fxB2)).composite([{input:bodyPost}]).png().toBuffer();
    const [c0,c1,em]=o.tag,E={wing:'<path d="M160 120 L160 290 M160 170 Q90 130 40 160 Q70 220 160 240 M160 170 Q230 130 280 160 Q250 220 160 240" fill="none" stroke="C" stroke-width="16"/>',fox:'<path d="M70 250 Q90 160 180 170 L215 110 L235 165 L270 185 L225 215 L210 290 L185 235 L120 240 L105 290 Z" fill="C"/>',torch:'<path d="M145 180 h30 l-8 130 h-14 Z M160 70 Q205 120 175 170 h-30 Q115 125 160 70 Z" fill="C"/>',tree:'<path d="M150 310 V210 M160 80 Q250 90 235 165 Q250 225 160 220 Q70 225 85 165 Q70 90 160 80 Z M145 210 h30 v110 h-30 Z" fill="C"/>'}[em].replaceAll('C',c1);
    const sc=o.sw?.[6]||'#7b2f2a';let wv='';for(let i=0;i<900;i++)wv+=`<path d="M${420+(i*37)%500} ${20+(i*53)%250} l${3+i%5} ${(i%3)-1}" stroke="${i%2?'#fff':'#000'}" stroke-opacity=".10" stroke-width="2"/>`;
    comp.push({left:0,top:1024,input:await sharp(Buffer.from(`<svg width="1024" height="1024"><rect width="1024" height="1024" fill="rgb(${OL})"/><rect x="20" y="20" width="320" height="400" fill="#3a3b26"/><path d="M34 34 H326 V250 Q320 360 180 410 Q40 360 34 250 Z" fill="${c0}" stroke="${c1}" stroke-width="12"/><g transform="translate(20,20)">${E}</g>
     <rect x="410" y="10" width="520" height="270" fill="${sc}"/>${wv}<rect x="410" y="290" width="520" height="150" fill="rgb(${OL.map(v=>v*.93|0)})"/><path d="M425 312 H915 M425 418 H915" stroke="#3d3c26" stroke-width="4" stroke-dasharray="10 5"/><circle cx="880" cy="365" r="20" fill="#5b5636" stroke="#2f2e1c" stroke-width="4"/>
     <rect x="20" y="450" width="160" height="190" fill="#8f7d48"/><rect x="190" y="450" width="180" height="200" fill="#7d2230"/><path d="M280 470 L345 520 V590 L280 635 L215 590 V520 Z" fill="#c9b36a" stroke="#6d5a26" stroke-width="7"/><path d="M280 495 V612 M240 560 Q280 520 320 560" stroke="#6d5a26" stroke-width="9" fill="none"/></svg>`)).png().toBuffer()})}
  const big=await sharp({create:{width:2048,height:2048,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(comp).png({compressionLevel:1}).toBuffer();
  await sharp(big).resize(1536).webp({quality:82,alphaQuality:70}).toFile(OUT+id+'.webp');await sharp(big).resize(1024).webp({quality:78,alphaQuality:70}).toFile(OUT+id+'_m.webp');
  {const c=[];for(const k of [0,1])if(img.n?.[k])c.push({input:await sharp(Buffer.from(img.n[k])).removeAlpha().resize(1024,1024,{fit:'fill'}).png({compressionLevel:1}).toBuffer(),left:k*1024,top:0});const nb=await sharp({create:{width:2048,height:2048,channels:3,background:{r:128,g:128,b:255}}}).composite(c).png({compressionLevel:1}).toBuffer();await sharp(nb).resize(1024).webp({quality:80}).toFile(OUT+id+'_n.webp')}
  man.push({id,sx,w:o.w,nv,i1:i1.length,i2:i2.length,i3:i3.length,h:+(ymax-ymin).toFixed(3),fwd:fwd.toArray(),rest:keep.map(i=>{const k=nm.indexOf(J0[i].n);const j=S.J[k];return[...j.t.toArray().map(v=>+v.toFixed(4)),j.s]}),restq:keep.map(i=>S.J[nm.indexOf(J0[i].n)].q.toArray().map(v=>+v.toFixed(5)))});
  console.log(id,nv,i1.length/3,i2.length/3,i3.length/3,(ymax-ymin).toFixed(2),fs.statSync(OUT+id+'.webp').size>>10)}
if(only){const E=JSON.parse(fs.readFileSync(OUT+'people.json'));const M=Object.fromEntries([...E.avatars,...man].map(a=>[a.id,a]));man.length=0;man.push(...DEF.map(d=>M[d[3]]).filter(Boolean))}
fs.writeFileSync(OUT+'people.json',JSON.stringify({joints:keep.map(i=>J0[i].n),parents:keep.map(i=>keep.indexOf(J0[i].p)),clips:clipsMeta,total:off,avatars:man}));
