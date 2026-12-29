// Фары машин: чёрное стекло поверх фар становится светящимся (класс 5), до этого ночью спереди горел только фургон изнутри.
// Красные детали внутри колёс Приуса горели как стоп-сигнал.
// Приус: белая полоска в щели капота светилась как фара, а сами фары были чёрным стеклом. node lamp.mjs каталог_игры (после lod.mjs)
import fs from 'fs';import zlib from 'zlib';
const s0=fs.readFileSync(new URL('lod.mjs',import.meta.url),'utf8');const pick=(n)=>s0.match(new RegExp('^const '+n+'=.*$','m'))[0];
const {unz,z}=new Function('zlib','Buffer',['dec','unz','enc','z'].map(pick).join('\n')+'\nreturn {unz,z}')(zlib,Buffer);
for(const [k,y0,y1,z0,z1] of [['prius',.55,.95,-9,-1.74],['suv',.74,1.05,1.72,9],['duster',.7,.95,1.84,9],['sedan',.6,.8,1.86,9],['van',.8,1.12,2.45,9]]){const F=process.argv[2]+`/veh/${k}.z.json`,j=JSON.parse(fs.readFileSync(F)),P=unz(j.P),C=unz(j.C);let a=0,b=0;
for(let i=0;i<j.n;i++){const x=Math.abs(P.readInt16LE(i*8)*j.s),y=P.readInt16LE(i*8+2)*j.s,q=P.readInt16LE(i*8+4)*j.s,c=C[i*4+3];if(c===5&&k==='prius'){C[i*4]=C[i*4+1]=C[i*4+2]=255;C[i*4+3]=1;a++}else if(k==='prius'&&c===6&&P.readInt16LE(i*8+6)){C[i*4]=C[i*4+1]=C[i*4+2]=60;C[i*4+3]=4;a++}else if(c===2&&x>.4&&x<.92&&y>y0&&y<y1&&q>z0&&q<z1){C[i*4]=C[i*4+1]=255;C[i*4+2]=249;C[i*4+3]=5;b++}}
j.C=z(C);if(!unz(j.C).equals(C))throw 1;fs.writeFileSync(F,JSON.stringify(j));console.log(k,'щель',a,'фары',b,fs.statSync(F).size);}
