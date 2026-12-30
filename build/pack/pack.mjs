// Склеивает много мелких картинок в несколько файлов: у страницы игры предел 512 файлов на версию.
// node pack.mjs КАТАЛОГ_ИГРЫ : картинки из build/pack/src → *.b64.json, строка PACKS в js/net.js, строки в js/files.js
// Новые people/*_n.webp, которые сборка людей положила прямо в игру, сначала переносятся в src.
// base64 в json, а не двоичный файл: двоичные страница игры не отдаёт гостям по открытой ссылке.
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const H=path.dirname(fileURLToPath(import.meta.url)),G=process.argv[2],SETS=[['tex/ph/','tex/ph',/\.jpg$/,4],['people/','people/n',/_n\.webp$/,4]]; // каталог, начало имени склейки, какие файлы, на сколько частей
const P=[];for(const[D,O,RX,N]of SETS){const S=`${H}/src/${D}`;fs.mkdirSync(S,{recursive:true});
if(fs.existsSync(`${G}/${D}`))for(const f of fs.readdirSync(`${G}/${D}`))if(RX.test(f)){fs.copyFileSync(`${G}/${D}${f}`,S+f);fs.unlinkSync(`${G}/${D}${f}`)}
const L=fs.readdirSync(S).filter(f=>RX.test(f)).sort((a,b)=>(parseInt(a)-parseInt(b))||(a<b?-1:1)).map(f=>[D+f,fs.readFileSync(S+f)]);
const all=L.reduce((a,f)=>a+f[1].length,0),B=Array.from({length:N},()=>[]);let s=0;for(const f of L){B[Math.min(N-1,Math.floor(s/all*N))].push(f);s+=f[1].length}
B.forEach((b,i)=>{const n=`${O}${i}.b64.json`;fs.writeFileSync(`${G}/${n}`,JSON.stringify(Buffer.concat(b.map(f=>f[1])).toString('base64')));P.push([n,b.map(f=>[f[0],f[1].length])])});console.log(D,L.length,'→',N,(all/1e6).toFixed(1),'МБ')}
{const n=`${G}/js/net.js`,t=fs.readFileSync(n,'utf8');fs.writeFileSync(n,t.replace(/^const PACKS = .*$/m,()=>'const PACKS = '+JSON.stringify(P)+';'))}
const F=`${G}/js/files.js`,src=fs.readFileSync(F,'utf8'),i=src.indexOf('{"m"'),o=JSON.parse(src.slice(i).trim().replace(/;$/,''));
for(const[D,O]of SETS){const mine=P.filter(p=>p[0].startsWith(O)),q=new Set(mine.flatMap(p=>[p[0],...p[1].map(f=>f[0])]));
for(const k of ['m','d'])if(o[k].some(f=>q.has(f[0]))){const at=o[k].findIndex(f=>q.has(f[0]));o[k]=o[k].filter(f=>!q.has(f[0]));o[k].splice(at,0,...mine.map(p=>[p[0],fs.statSync(`${G}/${p[0]}`).size]))}}
fs.writeFileSync(F,src.slice(0,i)+JSON.stringify(o).replace(/\],\[/g,'],\n[')+';\n');
