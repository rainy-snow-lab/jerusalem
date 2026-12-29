// Добавляет в готовые движения хлопки (clap, clap2), подъём рук к ним (clapup, clap2up) и поклон музыкантов (<инструмент>_b).
// Читает игру, пишет out/clips_*.bin и out/people.json, дальше packclips.py. Можно запускать повторно: свои движения сначала убирает.
import * as T from 'three';import fs from 'fs';import zlib from 'zlib';import {makePlay} from './play.mjs';
const G=process.env.GAME||'/root/work/game/',OUT=process.env.OUT||'/root/work/av/out/',CH=!!process.env.CHECK;
const unz=([,len,parts,b64])=>{const a=zlib.gunzipSync(Buffer.from(b64,'base64')),r=new Uint8Array(len);let o=0;for(const[n,st,w,df]of parts){const m=Math.floor(n/st);let q=o;if(st===1)r.set(a.subarray(o,o+n),o);else if(w===2)for(let c=0;c<st;c+=2,q+=2*m){let v=0;for(let i=0,k=o+c;i<m;i++,k+=st){const x=a[q+i]|a[q+m+i]<<8;v=df?v+x&65535:x;r[k]=v;r[k+1]=v>>8}}else for(let c=0;c<st;c++,q+=m){let v=0;for(let i=0,k=o+c;i<m;i++,k+=st){v=df?v+a[q+i]&255:a[q+i];r[k]=v}}if(st>1)r.set(a.subarray(o+m*st,o+n),o+m*st);o+=n}return r};
const M=JSON.parse(fs.readFileSync(G+'people/people.json')),nj=M.joints.length,st=nj*4+4,raw={};for(const s of'mf')raw[s]=new Int16Array(unz(JSON.parse(fs.readFileSync(G+`people/clips_${s}.z.json`))).buffer);
// свои движения стоят в конце, отрезаем
const own=/^clap|_b$/,first=Math.min(M.total,...Object.entries(M.clips).filter(([k])=>own.test(k)).map(([,c])=>c.o));for(const k in M.clips)if(own.test(k))delete M.clips[k];M.total=first;
export const skel=a=>M.joints.map((n,i)=>({n,p:M.parents[i],t:new T.Vector3(...a.rest[i]),s:a.rest[i][3],q:new T.Quaternion(...a.restq[i])}));
export function fk(J,q,ts){const W=[];J.forEach((j,i)=>{const m=new T.Matrix4().compose(ts?ts[i]:j.t,q?q[i]:j.q,new T.Vector3().setScalar(j.s));W[i]=j.p<0?m:W[j.p].clone().multiply(m)});return W}
const rotOf=m=>{const p=new T.Vector3,q=new T.Quaternion,s=new T.Vector3;m.decompose(p,q,s);return q};
function setAbs(J,base,spec,ts){const W0=fk(J,base.q,ts),q=base.q.map(x=>x.clone()),Wr=[];J.forEach((j,i)=>{const pr=j.p<0?new T.Quaternion:Wr[j.p],w0=rotOf(W0[i]),f=spec(j.n);if(f){const w=f.clone().multiply(w0);q[i]=pr.clone().invert().multiply(w);Wr[i]=w}else Wr[i]=pr.clone().multiply(q[i])});return q}
export const frame=(s,f,J)=>{const b=f*st,C=raw[s],H=J[0].t.y;return{q:J.map((_,i)=>new T.Quaternion(C[b+i*4],C[b+i*4+1],C[b+i*4+2],C[b+i*4+3]).normalize()),r:new T.Vector3(C[b+nj*4],C[b+nj*4+1],C[b+nj*4+2]).multiplyScalar(H/16000)}};
const add={m:[],f:[]},ease=x=>x*x*(3-2*x),BASE={m:'local1',f:'fem2'},UP=12,BW=12;let off=first;const meta={};
const push=(k,m,f,d,x={})=>{meta[k]={o:off,n:m.length,d,...x};off+=m.length;for(const[s,l]of[['m',m],['f',f]])for(const e of l)add[s].push(e)};
const R={};for(const s of'mf'){const J=skel(M.avatars.find(a=>a.id===BASE[s])),i0=frame(s,M.clips.idle.o,J);R[s]={J};
 for(const k of['clap','clap2']){const c=makePlay(k,Array.from({length:32},()=>({q:i0.q.map(x=>x.clone()),r:i0.r.clone()})),J,fk,setAbs).fr;R[s][k]=c;
  // подъём: от спокойной стойки к раскрытым ладоням (кадр 5 из 8); локоть сгибается чуть раньше плеча
  R[s][k+'up']=Array.from({length:UP},(_,i)=>{const t=i/(UP-1);return{q:i0.q.map((q,j)=>q.clone().slerp(c[5].q[j],ease(Math.min(1,/Forearm/.test(J[j].n)?t*1.18:/Hand|Finger/.test(J[j].n)?Math.max(0,t*1.15-.15):t)))),r:i0.r.clone()}})}
 for(const k of['violin','clar','acc','guitar','oud','darb']){const f0=frame(s,M.clips[k].o,J),sit=k==='oud'||k==='darb',W=fk(J,f0.q),P=n=>new T.Vector3().setFromMatrixPosition(W[J.findIndex(j=>j.n==='Bip01 '+n)]),lat=P('L UpperArm').sub(P('R UpperArm')).setY(0).normalize();
  R[s][k+'_b']=Array.from({length:BW},(_,i)=>{const e=ease(i/(BW-1)),A=(sit?13:27)*e*Math.PI/180,r=a=>new T.Quaternion().setFromAxisAngle(lat,a);return{q:setAbs(J,f0,n=>n==='Bip01 Spine1'?r(A*.6):n==='Bip01 Spine2'?r(A*.4):n==='Bip01 Head'?r(A*.45):null,J.map((j,i)=>i?j.t:f0.r)),r:f0.r}})}}
const D={clap:.92,clap2:.92};for(const k of['clap','clap2']){push(k,R.m[k],R.f[k],D[k]);push(k+'up',R.m[k+'up'],R.f[k+'up'],.55)}
for(const k of['violin','clar','acc','guitar','oud','darb']){const p=s=>{const q=M.clips[k].play[s];return{...q,t:Array(BW).fill(q.t[0]),...(q.w?{w:Array(BW).fill(q.w[0])}:{})}};push(k+'_b',R.m[k+'_b'],R.f[k+'_b'],.8,{play:{m:p('m'),f:p('f')}})}
fs.mkdirSync(OUT,{recursive:true});for(const s of'mf'){const J=R[s].J,H=J[0].t.y,a=[];for(const f of add[s]){for(const q of f.q)a.push(q.x,q.y,q.z,q.w);a.push(f.r.x/H,f.r.y/H,f.r.z/H,0)}const n=new Int16Array(first*st+a.length);n.set(raw[s].subarray(0,first*st));n.set(a.map(v=>Math.round(Math.max(-2,Math.min(2,v))*16000)),first*st);fs.writeFileSync(OUT+`clips_${s}.bin`,Buffer.from(n.buffer))}
fs.writeFileSync(OUT+'people.json',JSON.stringify({...M,clips:{...M.clips,...meta},total:off}));console.log('кадров',first,'->',off);
// зазор между серединами ладоней при ударе и в раскрытии у каждой фигуры (м в росте фигуры)
if(CH)for(const a of M.avatars){const J=skel(a),o=[];for(const k of['clap','clap2'])for(const i of[0,5]){const f=R[a.sx][k][i],W=fk(J,f.q),P=n=>new T.Vector3().setFromMatrixPosition(W[J.findIndex(j=>j.n==='Bip01 '+n)]),pl=s=>P(s+' Hand').lerp(P(s+' Finger2'),.8),d=pl('L').sub(pl('R')),n=new T.Vector3;const m=pl('L').add(pl('R')).multiplyScalar(.5),c=P('Spine2');o.push(`${d.x.toFixed(3)},${d.y.toFixed(3)},${d.z.toFixed(3)} z${(m.z-c.z).toFixed(2)} y${(m.y-c.y).toFixed(2)}`)}console.log(a.id,o.join(' | '))}
