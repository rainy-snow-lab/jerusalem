// галерея: все виды в ряд у Стены Плача
const L=await import('./js/lamps.js');const T=G.THREE;window.gal=(n,o={})=>{const ks=['jaffa','crook','yoke','lant','globe','acorn','ell','led','led2'];if(!window.gd){window.gd=1;L.putLamps(ks.map((k,i)=>({x:560+0,z:-22+i*2.6,r:-Math.PI/2+.5,k})))}};gal();
