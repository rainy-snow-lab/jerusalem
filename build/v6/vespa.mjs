// Мопед: пиксельная текстура материалов вместо цвета в вершинах. R — яркость (у краски затенение), G — краска, B — металл.
import sharp from 'sharp';import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import fs from 'fs';
const d=await new NodeIO().registerExtensions(ALL_EXTENSIONS).read('/root/work/ob/g/77a6c9b3.glb');const t=d.getRoot().listTextures();const raw=async i=>(await sharp(Buffer.from(t[i].getImage())).removeAlpha().toColourspace('srgb').raw().toBuffer());
const c=await raw(0),m=await raw(3),n=1024*1024,o=Buffer.alloc(n*3);
for(let i=0;i<n;i++){const [r,g,b]=c.subarray(i*3,i*3+3),[x,y,z]=m.subarray(i*3,i*3+3);const pa=x>150&&y<90&&z<90,me=!pa&&z>95;const l=.3*r+.59*g+.11*b;o[i*3]=pa?Math.min(255,Math.max(r,g,b)*1.03):l;o[i*3+1]=pa?255:0;o[i*3+2]=me?255:0}
await sharp(o,{raw:{width:1024,height:1024,channels:3}}).jpeg({quality:88,chromaSubsampling:'4:4:4'}).toFile('/root/work/game/veh/vespa.jpg');console.log(fs.statSync('/root/work/game/veh/vespa.jpg').size);
