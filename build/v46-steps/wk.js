// темп и покрытие при настоящей ходьбе
G.Au.startAudio();await new Promise(r=>setTimeout(r,1500));
const o={};let n=0;const c=AudioContext.prototype,p=c.createStereoPanner;BaseAudioContext.prototype.createStereoPanner&&0;const P=BaseAudioContext.prototype,op=P.createStereoPanner;P.createStereoPanner=function(){n++;return op.call(this)};
for(const [k,x,z] of [['jaffa'],['zion'],['kotel'],['mahane'],['mill'],['cityofdavid'],['olives'],['mamilla'],['safra'],['cardo']]){if(x===undefined)G.go(k,true);else{G.me.x=x;G.me.z=z}for(let i=0;i<20;i++)G.frame(.016,false);const r=[];for(const run of [0,1]){n=0;let d=0;G.joy.y=-1;G.joy.run=!!run;for(let i=0;i<180;i++){const a=G.me.x,b=G.me.z;G.move(1/60);d+=Math.hypot(G.me.x-a,G.me.z-b)}G.joy.y=0;G.joy.run=false;r.push((d/3).toFixed(1)+' м/с '+(n/3).toFixed(1)+' шаг/с')}o[k]=r}
P.createStereoPanner=op;return o
