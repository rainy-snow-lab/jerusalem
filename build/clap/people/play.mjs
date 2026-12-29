// Музыканты: руки ставятся на инструмент обратной кинематикой, инструмент привязан к груди или голове.
import * as T from 'three';
const V=(x,y,z)=>new T.Vector3(x,y,z),toe=(u,v,w)=>new T.Quaternion().setFromUnitVectors(u.clone().sub(v).normalize(),w.clone().normalize());
const frame=(F,N)=>{const f=F.clone().normalize(),n=N.clone().addScaledVector(f,-N.dot(f)).normalize();return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(f,n,f.clone().cross(n)))};
const rotOf=m=>{const p=new T.Vector3,q=new T.Quaternion,s=new T.Vector3;m.decompose(p,q,s);return q},posOf=m=>new T.Vector3().setFromMatrixPosition(m);
const osc=(t,k,p=0)=>Math.sin(2*Math.PI*(t*k+p));
// всё в осях груди: x влево, y вверх, z вперёд, метры от середины плеч. Возвращает руки [запястье, пальцы, ладонь, сгиб], инструмент [начало, ось, лицо] и кость привязки
const mix=(o,...a)=>{const r=o.clone();for(let i=0;i<a.length;i+=2)r.addScaledVector(a[i],a[i+1]);return r};
// раствор ладоней за один хлопок: отскок, раскрытие, быстрый удар
const clapGap=f=>{const u=f<.58?f/.58:(1-f)/.42;return f<.58?Math.sin(u*Math.PI/2)**.85:1-(1-u)**1.7};
export const KIND={
 violin(t){const d=V(.52,-.07,.85).normalize(),n0=V(-.30,.95,.10),n=mix(n0,d,-n0.dot(d)).normalize(),s=n.clone().cross(d).normalize(),e=V(.085,.062,.055);
  // смычок: четыре хода за круг, у концов замедляется
  const p=(t*2)%1,u=p<.5?p*2:2-p*2,h=.09+.33*(u*u*(3-2*u)),c=mix(e,d,.215,n,.05),vib=.004*osc(t,16),pos=Math.floor(t*4)%4;
  const nk=mix(e,d,.435-.012*(pos===2)+vib);
  return{L:[mix(nk,s,-.040,n,-.105,d,-.015),mix(n,d,.12,s,.10),s,62+6*osc(t,8)],R:[mix(c,s,-h-.045,n,.035,d,-.035),mix(s,d,.55,n,-.42),mix(n.clone().negate(),s,-.1,d,-.15),38],I:[e,d,n],bone:'Spine2',head:[27,9,-14],hold:.35}},
 clar(t){const d=V(0,-.80,.60).normalize(),n=V(0,.6,.8),e=V(0,.150,.135),a=mix(e,d,.24),b=mix(e,d,.42),k=.010*osc(t,6);
  return{L:[mix(a,V(1,0,0),.095,V(0,0,1),.030,V(0,1,0),-.035),V(-.88,.30,.02+k),V(-.18,-.30,-.90),46+8*osc(t,7)],R:[mix(b,V(1,0,0),-.095,V(0,0,1),.030,V(0,1,0),-.045),V(.88,.30,.02-k),V(.18,-.30,-.90),46+8*osc(t,5,.3)],I:[e,d,n],bone:'Head',head:[4*osc(t,1),7,2*osc(t,1,.2)],hold:.8}},
 acc(t){const g=.5-.5*Math.cos(2*Math.PI*t*2),x=.155+.15*g,k=.012*osc(t,7);
  return{L:[V(x+.09,-.205-.03*g,.150),V(-.10,-.28,.95),V(-1,0,-.05),24+8*osc(t,6)],R:[V(-.350+k*.4,-.205+k*1.6,.262),V(.93,-.20,-.10+k),V(-.06,.02,-.99),26+12*osc(t,8)],I:[V(-.085,-.235,.205),V(1,-.02,0),V(0,.05,1)],bone:'Spine2',head:[14+5*osc(t,1),12,-6],hold:.7,w:x}},
 guitar(t){const d=V(.935,.33,.13).normalize(),z=V(-.05,.12,.99),n=mix(z,d,-z.dot(d)).normalize(),v=n.clone().cross(d).normalize(),e=V(-.045,-.345,.165),st=.030*osc(t,8),pos=[.44,.40,.47,.42][Math.floor(t*4)%4];
  return{L:[mix(e,d,pos,v,-.095,n,.030),mix(v,d,-.10,n,.12),mix(n.clone().negate(),d,-.12),58+6*osc(t,8,.2)],R:[mix(e,d,-.045,v,.105+st*.5,n,.095),mix(d.clone().multiplyScalar(.50),v,-.85),n.clone().negate(),30+16*osc(t,8)],I:[e,d,n],bone:'Spine2',head:[16+4*osc(t,1),15,0],hold:.8}},
 oud(t){const d=V(.965,.235,.10).normalize(),z=V(-.05,.20,.97),n=mix(z,d,-z.dot(d)).normalize(),v=n.clone().cross(d).normalize(),e=V(-.055,-.262,.225),st=.020*osc(t,12),pos=[.36,.32,.38,.34][Math.floor(t*4)%4];
  return{L:[mix(e,d,pos,v,-.095,n,.028),mix(v,d,-.10,n,.12),mix(n.clone().negate(),d,-.12),58+6*osc(t,8,.2)],R:[mix(e,d,-.075,v,.095+st,n,.100),mix(d.clone().multiplyScalar(.62),v,-.72),n.clone().negate(),32+12*osc(t,12)],I:[e,d,n],bone:'Spine2',head:[13+5*osc(t,1),17,0],sit:1,hold:.8}},
 darb(t){const a=V(-.30,.16,.94).normalize(),h=V(.115,-.355,.335),hit=p=>Math.max(0,Math.cos(2*Math.PI*p))**3,r=1-hit(t*4),l=1-hit(t*4+.5),up=V(0,1,0);
  return{L:[mix(h,V(1,0,0),.055,up,.165+.03*l,a,-.055+.02*l),V(-.28,-.62,.62),V(-.05,-.55,-.80),20-14*l],R:[mix(h,V(1,0,0),-.205,up,.015,a,.045+.075*r),V(.96,.02,-.10+.25*r),mix(a.clone().negate(),up,-.05),14],I:[h,a,up],bone:'Spine2',head:[-6+5*osc(t,2),10,0],sit:1,hold:.8}},
 // хлопки: в круге четыре удара, ладони сходятся точно в начале каждой четверти. clap перед грудью, clap2 правой ладонью сверху по левой
 clap(t){const f=(t*4)%1,i=Math.floor(t*4+1e-6)%4,o=clapGap(f)*[1,.86,1.08,.93][i],c=V(.004,-.150+.010*o,.300);
  return{L:[mix(c,V(1,0,0),.026+.078*o,V(0,1,0),-.066,V(0,0,1),-.060),V(-.10+.30*o,.76,.62),V(-1,.02+.05*o,-.05+.22*o),9],R:[mix(c,V(1,0,0),-.026-.092*o,V(0,1,0),-.072,V(0,0,1),-.052),V(.18-.36*o,.70,.66),V(1,.02+.05*o,-.05+.22*o),11],I:[c,V(1,0,0),V(0,1,0)],bone:'Spine2',head:[0,3+1.5*o,1.5*osc(t,1)],hold:.6,pole:.62}},
 clap2(t){const f=(t*4)%1,i=Math.floor(t*4+1e-6)%4,o=clapGap(f)*[1,1.1,.9,1.02][i],n=V(-.62,.77,.12).normalize(),c=V(.020,-.205-.006*(1-o),.300);
  return{L:[mix(c,n,-.026-.022*o,V(.62,-.10,-.45),.092),V(-.52,.20,.80),n,12],R:[mix(c,n,.026+.135*o,V(-.45,.10,-.62),.086),V(.42,.34-.10*o,.80),mix(n.clone().negate(),V(0,0,1),.22*o),8],I:[c,V(1,0,0),V(0,1,0)],bone:'Spine2',head:[-2,5+1.5*o,1.5*osc(t,1,.3)],hold:.6,pole:.55}},
 // съёмка и звонок: d поперёк предмета влево от человека (у телефона вверх), n к лицу; предмет привязан к правой кисти
 photo(t){const c=V(.0,.125+.004*osc(t,1),.405),n=V(0,.20,-.98).normalize(),d=V(1,0,0),tap=Math.max(0,Math.cos(2*Math.PI*(t*2+.1)))**12;
  return{L:[mix(c,V(1,0,0),.108,V(0,1,0),-.090,V(0,0,1),.032),V(-.34,.92,.16),V(-.34,.02,-.94),20],R:[mix(c,V(1,0,0),-.108,V(0,1,0),-.090,V(0,0,1),.032),V(.34,.92,.16),V(.34,.02,-.94),20],I:[c,d,n],bone:'Spine2',tie:'R Hand',head:[0,5,1.5*osc(t,1)],hold:.8+tap*.5}},
 snap(t){const c=V(-.045,.150+.005*osc(t,1),.420),n=V(.06,.16,-.98).normalize(),d=V(.03,1,.16);
  return{R:[mix(c,V(1,0,0),-.045,V(0,1,0),-.118,V(0,0,1),.053),V(.42,.90,.06),V(.26,.05,-.96),24],I:[c,d,n],bone:'Spine2',tie:'R Hand',head:[4,3,2*osc(t,1)],hold:.8}},
 cam(t){const c=V(-.030,.168,.182),f=.006*osc(t,2);
  return{L:[mix(c,V(1,0,0),.062+f,V(0,1,0),-.105,V(0,0,1),.010),V(-.34,.62,.70),V(-.62,.55,-.35),36],R:[mix(c,V(1,0,0),-.098,V(0,1,0),-.082,V(0,0,1),-.040),V(.12,.74,.66),V(.95,.02,-.15),46],I:[c,V(1,0,0),V(0,0,-1)],A:V(0,.150,.135),bone:'Head',tie:'R Hand',head:[2*osc(t,1),1,-3],hold:.9}},
 phone(t){const c=V(-.092,.190,.042),d=V(-.10,.86,-.50).normalize(),n=V(.97,.03,-.16);
  return{R:[mix(c,V(1,0,0),-.040,V(0,1,0),-.098,V(0,0,1),.028),V(.12,.93,-.34),V(.97,-.05,.05),30],I:[c,d,n],A:V(0,.150,.135),bone:'Head',tie:'R Hand',head:[7+4*osc(t,1),5+2*osc(t,2,.2),5],hold:.7}}};
export function makePlay(kind,base,J,fk,setAbs){const I=n=>J.findIndex(j=>j.n==='Bip01 '+n),N=base.length,fr=[],K=KIND[kind],out={o:[],q:[]};let meta=null;
 const rest=fk(J),fwd=posOf(rest[I('L Toe0')]).sub(posOf(rest[I('L Foot')])).add(posOf(rest[I('R Toe0')])).sub(posOf(rest[I('R Foot')])).setY(0).normalize();
 for(let i=0;i<N;i++){const f=base[i],ts=J.map(j=>j.t);ts[0]=f.r;let q=f.q.map(x=>x.clone()),W=fk(J,q,ts);const P=n=>posOf(W[I(n)]),k0=K(i/N);
  // голова
  const Y=V(0,1,0),lat=Y.clone().cross(fwd),ax=(v,a)=>new T.Quaternion().setFromAxisAngle(v,a*Math.PI/180),[hy,hp,hr]=k0.head,hd=ax(Y,hy).multiply(ax(lat,hp)).multiply(ax(fwd,hr));
  {const w=rotOf(W[I('Head')]),r0=rotOf(rest[I('Head')]);const abs=hd.clone().multiply(r0);const sp={};sp['Bip01 Head']=abs.multiply(w.invert());const ne=rotOf(W[I('Neck')]);sp['Bip01 Neck']=ax(Y,hy*.4).multiply(ax(lat,hp*.6)).multiply(rotOf(rest[I('Neck')])).multiply(ne.invert());q=setAbs(J,{q,W},n=>sp[n],ts);W=fk(J,q,ts)}
  const sh=['L','R'].map(k=>P(k+' UpperArm')),S=sh[0].clone().add(sh[1]).multiplyScalar(.5),X=sh[0].clone().sub(sh[1]).setY(0).normalize(),Z=X.clone().cross(Y).normalize(),al=(P('L Forearm').distanceTo(P('L UpperArm'))+P('L Hand').distanceTo(P('L Forearm')))/.52;
  if(Z.dot(fwd)<0)throw'ось';const D=v=>X.clone().multiplyScalar(v.x).addScaledVector(Y,v.y).addScaledVector(Z,v.z);
  // точки у рта берём от головы
  let O=S.clone();if(k0.bone==='Head'){const h=P('Head'),m=h.clone().addScaledVector(Y,.045*al).addScaledVector(Z,.105*al);O=m.sub(D(k0.A||k0.I[0]).multiplyScalar(al))}
  const at=v=>O.clone().add(D(v).multiplyScalar(al)),spec={};
  ['L','R'].forEach((k,z)=>{if(!k0[k])return;const[w,fi,pa,cu]=k0[k],Wr=at(w),h0=P(k+' Hand'),e0=P(k+' Forearm'),s0=sh[z],a=e0.distanceTo(s0),c=h0.distanceTo(e0),o=X.clone().multiplyScalar(z?-1:1);
   const F0=P(k+' Finger2').sub(h0),T0=P(k+' Finger0').sub(h0),N0=F0.clone().cross(T0).multiplyScalar(z?-1:1),FD=D(fi),ND=D(pa),HQ=frame(FD,ND).multiply(frame(F0,N0).invert());
   const Dv=Wr.clone().sub(s0),L=Math.min(Dv.length(),(a+c)*.995),u=Dv.clone().normalize(),x=(a*a-c*c+L*L)/(2*L),y=Math.sqrt(Math.max(0,a*a-x*x)),pole=Y.clone().multiplyScalar(-1).addScaledVector(o,kind==='violin'&&!z?-.25:kind==='violin'?.9:kind==='acc'&&z?1.5:kind==='cam'?.95:k0.pole??.55).addScaledVector(Z,kind==='cam'?-.45:-.25);pole.addScaledVector(u,-pole.dot(u)).normalize();
   const E=s0.clone().addScaledVector(u,x).addScaledVector(pole,y),fd=Wr.clone().sub(E).normalize(),FQ=toe(h0,e0,fd),d=HQ.clone().multiply(FQ.clone().invert());if(d.w<0)d.set(-d.x,-d.y,-d.z,-d.w);const tw=2*Math.atan2(d.x*fd.x+d.y*fd.y+d.z*fd.z,d.w),bend=Math.acos(Math.min(1,Math.max(-1,FD.clone().normalize().dot(fd))))*57.3;
   if(i===0||i===N>>2)console.log(kind,i,k,'кисть',(tw*57.3).toFixed(0),'сгиб',bend.toFixed(0),'дотянулся',(Dv.length()/(a+c)).toFixed(2));
   spec['Bip01 '+k+' UpperArm']=toe(e0,s0,E.clone().sub(s0));spec['Bip01 '+k+' Forearm']=new T.Quaternion().setFromAxisAngle(fd,tw*.55).multiply(FQ);spec['Bip01 '+k+' Hand']=HQ;
   const f=FD.clone().normalize(),n=ND.clone().addScaledVector(f,-ND.dot(f)).normalize(),axb=f.clone().cross(n);for(let j=1;j<5;j++)spec['Bip01 '+k+' Finger'+j]=new T.Quaternion().setFromAxisAngle(axb,(cu+(j-2)*3)*Math.PI/180).multiply(HQ);spec['Bip01 '+k+' Finger0']=new T.Quaternion().setFromAxisAngle(axb,Math.min(cu,30)*k0.hold*Math.PI/180).multiply(HQ)});
  q=setAbs(J,{q},n=>spec[n],ts);W=fk(J,q,ts);
  // место инструмента относительно кости
  {const[o,d,n]=k0.I,dd=D(d).normalize(),nn=D(n).addScaledVector(dd,-D(n).dot(dd)).normalize(),m=new T.Matrix4().makeBasis(dd,nn,dd.clone().cross(nn)).setPosition(at(o)),b=W[I(k0.tie||k0.bone)].clone().invert().multiply(m);const p=new T.Vector3,qq=new T.Quaternion,s=new T.Vector3;b.decompose(p,qq,s);
   if(!k0.tie||!meta)(meta??={bone:k0.tie||k0.bone,al:+al.toFixed(4),t:[]}).t.push([...p.toArray(),...qq.toArray(),s.x].map(v=>+v.toFixed(4)));if(k0.w)(meta.w??=[]).push(+(k0.w*al).toFixed(4))}
  fr.push({q,r:f.r.clone(),pt:f.pt})}
 return{fr,J,play:meta}}
