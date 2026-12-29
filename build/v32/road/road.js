(async()=>{const St=await import('./js/street.js'),Pe=await import('./js/people.js'),D=G.D;const R=Pe.onRoad,o={};const g=D.ground,c=D.city;const W=await import("./js/ways.js"),dep=W.curb;
const add=(n,l)=>{const h=l.filter(q=>dep(q[0],q[1])>-.15),e=h.filter(q=>dep(q[0],q[1])>0);o[n]=[l.length,h.length,e.length,e.slice(0,6).map(q=>[+q[0].toFixed(1),+q[1].toFixed(1),+dep(q[0],q[1]).toFixed(1)])]};
add('lamps',c.lamps);add('trees',c.trees);add('bins',c.bins);add('benches',c.benches);add('stops',c.stops.map(s=>[s[0],s[1]]));add('signals',c.signals.map(s=>[s[0],s[1]]));add('posts',c.posts);add('gates',c.gates.map(s=>[s[0],s[1]]));add('flora',D.flora.map(f=>[f[1],f[2]]));add('parked',G.parked.map(q=>[q.x,q.z]));add('pots',D.pots.map(q=>[q.x,q.z]));add('seats',D.seats.map(q=>[q.x,q.z]));
o.off=[1,1,D.offRoad.moved.length,D.offRoad.n];if(window.PUT){const by={};for(const [n,x,z] of window.PUT)(by[n]||=[]).push([x,z]);for(const n in by)add('i:'+n,by[n])}
return o})()
