import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const {chromium}=require('playwright');import fs from 'fs';import http from 'http';
const N='/root/work/av/tools/node_modules/three/',G='/root/work/ob/g/';const ids=process.argv.slice(3),yaw=+(process.env.YAW||.7);
const page=`<script type="importmap">{"imports":{"three":"/n/build/three.module.js","a/":"/n/examples/jsm/"}}</script><body style="margin:0;background:#889"><script type=module>
import * as T from 'three';import {GLTFLoader} from 'a/loaders/GLTFLoader.js';import {RoomEnvironment} from 'a/environments/RoomEnvironment.js';
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(480,300);r.toneMapping=T.ACESFilmicToneMapping;const pm=new T.PMREMGenerator(r),env=pm.fromScene(new RoomEnvironment(),.04).texture;
window.shot=async(id,yaw)=>{const g=await new GLTFLoader().loadAsync('/g/'+id+'.glb');const s=new T.Scene();s.background=new T.Color(0xaab4c0);s.environment=env;s.add(g.scene);const l=new T.DirectionalLight(0xffffff,2);l.position.set(3,5,4);s.add(l);const b=new T.Box3().setFromObject(g.scene),c=b.getCenter(new T.Vector3()),z=b.getSize(new T.Vector3()),R=z.length()/2;const cam=new T.PerspectiveCamera(30,1.6,R/50,R*50);const Z=window.Z||1;cam.zoom=Z;cam.updateProjectionMatrix();cam.position.set(c.x+Math.sin(yaw)*R*3.1,c.y+R*.8,c.z+Math.cos(yaw)*R*3.1);cam.lookAt(c);r.render(s,cam);let t=0,m=new Set,o=0;g.scene.traverse(q=>{if(q.isMesh){o++;t+=(q.geometry.index?q.geometry.index.count:q.geometry.attributes.position.count)/3;[].concat(q.material).forEach(e=>m.add(e.name))}});return {u:r.domElement.toDataURL('image/jpeg',.85),i:id+' tri '+Math.round(t/1000)+'k obj '+o+' mat '+m.size+' '+z.toArray().map(v=>v.toFixed(1))}};window.OK=1</script>`;
const mt={js:'text/javascript'};const srv=http.createServer((q,s)=>{const u=q.url;if(u==='/'){s.writeHead(200,{'content-type':'text/html'});return s.end(page)}const f=u.startsWith('/n/')?N+u.slice(3):G+u.slice(3);fs.readFile(f,(e,d)=>{s.writeHead(e?404:200,{'content-type':mt[u.split('.').pop()]||''});s.end(d)})}).listen(8150);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});const p=await b.newPage();p.on('pageerror',e=>console.log(e.message));await p.goto('http://localhost:8150/');await p.waitForFunction('window.OK');const out=[];
for(const i of ids){try{const o=await p.evaluate(([i,y])=>window.shot(i,y),[i,yaw]);console.log(o.i);fs.writeFileSync('/tmp/t_'+i+'.jpg',Buffer.from(o.u.split(',')[1],'base64'));out.push(i)}catch(e){console.log(i,String(e).slice(0,120))}}
await b.close();srv.close();
const {execFileSync}=await import('child_process');execFileSync('python3',['-c',`
import sys
from PIL import Image,ImageDraw
a=sys.argv[2:];n=4;s=Image.new('RGB',(480*n,300*((len(a)+n-1)//n)))
for i,k in enumerate(a):
    m=Image.open('/tmp/t_'+k+'.jpg');ImageDraw.Draw(m).text((6,6),k,fill=(200,0,0));s.paste(m,(i%n*480,i//n*300))
s.save(sys.argv[1])`,process.argv[2],...out])
