return await (async()=>{const o={};const {collide}=await import('./js/city.js');const P=[];document.getElementById('load').hidden=true;
// места меню
const ks=[...document.querySelectorAll('#places [data-k]')].map(b=>b.dataset.k);o.menu=ks.map(k=>{G.go(k,true);return [k,G.reach(G.me.x,G.me.z),+G.me.x.toFixed(1),+G.me.z.toFixed(1)]});
// нажатия по карте: сетка точек, куда человек попадает и свободно ли там
let n=0,no=0,bad=[],move=0;for(let z=-1100;z<700;z+=37)for(let x=-1550;x<940;x+=37){n++;const q=G.landing(x,z,30);if(!q){no++;continue}move=Math.max(move,Math.hypot(q.x-x,q.z-z));const p={x:q.x,z:q.z};if(!G.reach(q.x,q.z)||collide(p,.33))bad.push([x,z,q])}
o.map={n,no,bad:bad.slice(0,5),nb:bad.length,move};
// узлы улиц, прежние точки переноса: сколько из них недоступны пешком
const N=G.D.city.nodes.filter(v=>v[0]>-1550&&v[0]<930&&v[1]>-1110&&v[1]<710);o.nodes=[N.length,N.filter(v=>!G.reach(v[0],v[1])).length];
o.mount=[[709,-146],[740,-27],[700,-300],[850,0],[735,65]].map(v=>G.landing(v[0],v[1],60));
o.un=[[709,-146],[392,190],[585,103],[740,20]].map(([x,z])=>{G.me.x=x;G.me.z=z;const u=G.unstick();return [x,z,u,+G.me.x.toFixed(1),+G.me.z.toFixed(1)]});return o})()
