// Склеивает много мелких картинок в несколько файлов: у страницы игры предел 512 файлов на версию.
// node pack.mjs КАТАЛОГ_ИГРЫ : build/pack/src/tex/ph/*.jpg → tex/ph0..3.bin, js/packs.js, строки в js/files.js
// Первые 8 байт заголовок: без него общее хранилище принимает склейку за jpg и переписывает её начало.
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const H=path.dirname(fileURLToPath(import.meta.url)),G=process.argv[2],N=4,D='tex/ph/';
const L=fs.readdirSync(`${H}/src/${D}`).filter(f=>/\.jpg$/.test(f)).sort((a,b)=>parseInt(a)-parseInt(b)||(a<b?-1:1)).map(f=>[D+f,fs.readFileSync(`${H}/src/${D}${f}`)]);
const all=L.reduce((a,f)=>a+f[1].length,0),B=Array.from({length:N},()=>[]);let s=0;for(const f of L){B[Math.min(N-1,Math.floor(s/all*N))].push(f);s+=f[1].length}
const P=B.map((b,i)=>{const n=`tex/ph${i}.bin`;fs.writeFileSync(`${G}/${n}`,Buffer.concat([Buffer.from('JERPACK1'),...b.map(f=>f[1])]));return [n,b.map(f=>[f[0],f[1].length])]});
fs.writeFileSync(`${G}/js/packs.js`,'// Собрано build/pack/pack.mjs: что лежит внутри склеенных файлов, имя и размер по порядку.\nexport const PACKS = '+JSON.stringify(P)+';\n');
const F=`${G}/js/files.js`,src=fs.readFileSync(F,'utf8'),i=src.indexOf('{"m"'),o=JSON.parse(src.slice(i).trim().replace(/;$/,'')),q=new Set(P.flatMap(p=>[p[0],...p[1].map(f=>f[0])]));
for(const k of ['m','d'])if(o[k].some(f=>q.has(f[0]))){const at=o[k].findIndex(f=>q.has(f[0]));o[k]=o[k].filter(f=>!q.has(f[0]));o[k].splice(at,0,...P.map(p=>[p[0],p[1].reduce((a,f)=>a+f[1],8)]))}
fs.writeFileSync(F,src.slice(0,i)+JSON.stringify(o).replace(/\],\[/g,'],\n[')+';\n');console.log(L.length,'→',N,(all/1e6).toFixed(1),'МБ');
