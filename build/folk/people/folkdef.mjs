// Жители версии 30: из каких моделей собраны, чем одеты. Порядок здесь = порядок в people.json.
import {TATREEZ} from './folk.mjs';
const hand=(x,y,r,g,b)=>y>835&&(x<262||x>762)&&r>g*1.08&&r>45,mul=(r,g,b,t)=>t?[r*t[0],g*t[1],b*t[2]]:null;
/** Перекраска халата модели male-adult-21: ткань, обувь, руки. */
const robe=(c,o={})=>(x,y,l,r,g,b)=>{if(hand(x,y,r,g,b))return mul(r,g,b,o.tone);if(y>715&&x>230&&x<790&&(x<345||x>680))return o.shoe?o.shoe.map(v=>v*(.4+l/90)):null;const q=(o.b??.42)+l/255*(o.g??.75);return c.map(v=>v*q)};
const cap=n=>({c:n,k:'twill'});const DK='#17171a';
const greyH=(x,y,r,g,b)=>{ // светлые волосы в седые
  if(b/(g+1)<(y>600?.73:.80)&&(y<430&&Math.hypot((x-512)/225,(y-330)/178)>.95&&Math.hypot((Math.abs(x-512)-262)/46,(y-335)/70)>1||y>690&&x>470)){const l=r*.35+g*.5+b*.15,q=60+l*.72;return[q,q*.985,q*.96]}return null};
export const DEF=[
 ['male-adult-21','m',{head:'male-adult-14',no2:1,w:'monk'},'franc1'],
 ['male-adult-21','m',{head:'business-male-04',no2:1,w:'monk'},'greek1'],
 ['male-adult-21','m',{head:'male-adult-20',no2:1,w:'monk'},'armen1'],
 ['male-adult-21','m',{head:'male-adult-12',no2:1,w:'monk'},'ethio1'],
 ['female-adult-15','f',{w:'monk'},'nun1'],
 ['pilot-female-02','f',{w:'dati'},'beta1'],['male-adult-12','m',{w:'dati'},'beta2'],
 ['male-adult-14','m',{head:'business-male-04',w:'old'},'old1'],['female-adult-17','f',{w:'old'},'old2'],
 ['police-male-04','m',{idf:'p04',boots:[34,33,32],tag:['#24452f','#e6d9a2','torch'],cuff:2,w:'idf'},'mag1'],
 ['security-female-01','f',{idf:'sf',boots:[34,33,32],hair:[.40,.30,.26],pony:1,roll:1,tag:['#24452f','#e6d9a2','torch'],cuff:1,w:'idf'},'mag2'],
 ['male-adult-17','m',{w:'cour'},'cour1'],
 ['delivery-male-01','m',{w:'sell'},'sell1'],['male-adult-13','m',{head:'business-male-07',w:'sell'},'sell2'],
 ['male-adult-21','m',{w:'arab'},'arab4'],['female-adult-06','f',{w:'arab'},'arab5'],
 ['male-adult-07','m',{w:'tour'},'pil1'],['female-adult-05','f',{w:'tour'},'pil2'],['male-adult-05','m',{w:'tour'},'gid1'],
 // йеменские евреи: длинные тонкие пейсы (симаним), высокая чёрная кипа с вышитой лентой
 ['business-male-04','m',{head:'business-male-07',w:'rabbi'},'yem1'],['male-adult-14','m',{head:'business-male-06',w:'dati'},'yem2'],
 ['male-adult-19','m',{w:'arab'},'arab1']]; // с 30.12.2026 седой старик: куфии остались только у пожилых в Мусульманском квартале
const YC={c:'#f2c21b',k:'twill'},APR={c:'#1f3b2c',k:'twill'};
const veilB={yf:.150,y1:.075,alpha:.80};
const brown=(k)=>(x,y,r,g,b)=>r>g*1.12&&r>40?[r*k[0],g*k[1],b*k[2]]:null;
export const G15={
 yem1:{age:1,kip:{yem:1,c:'#17161a',d:'#c9a24a',e:'#9a7fae',size:1.12,back:.20,th:.010,tall:.016,n:14},beard:{chin:.072,cheek:.012,side:.6,n:480,puff:.03,mus:.013},bc:'#d6d1c6',payot:{L:.155,r:.0048,turns:6.5},specs:{},
  hdye:brown([.86,.79,.71]),dye:(x,y,l,r,g,b)=>hand(x,y,r,g,b)?[r*.86,g*.79,b*.71]:null},
 arab1:{age:.9,beard:{chin:.026,cheek:.010,mus:.013,side:.6,n:480},bc:'#c4beb2',hdye:(x,y,r,g,b)=>{const l=r*.35+g*.5+b*.15,e=Math.hypot((x-512)/215,(y-640)/210);if(y>440&&e<1&&l<92&&!(Math.hypot((x-512)/70,(y-590)/28)<1)){const k=Math.min(1,(92-l)/45),q=95+l*1.1;return[r+(q-r)*k,g+(q*.98-g)*k,b+(q*.94-b)*k]}return null}},
 yem2:{kip:{yem:1,c:'#17161a',d:'#d8d2c0',e:'#a5333a',size:1.08,back:.24,th:.010,tall:.013,n:16},crop:{},beard:{chin:.040,cheek:.010,side:.6,n:480,mus:.011},bc:'#17110e',hc:'#17110e',payot:{L:.170,r:.0050,turns:7},tz:{L:.28,y:1.008,yb:1.024,over:1},
  hdye:brown([.84,.76,.67]),dye:(x,y,l,r,g,b)=>{if(hand(x,y,r,g,b))return[r*.84,g*.76,b*.67];if(y<440&&(x<345||x>680)){const q=.35+l/200;return[52*q,56*q,68*q]}if(y>835&&(x<350||x>674||y>935))return null;const q=.60+l/330;return[206*q,214*q,222*q]}},
 franc1:{beard:{chin:.034,cheek:.012,side:.6,mus:.012,n:460},crop:{},ca:{c:'#4c3222',k:'twill'},sw:{8:'#efe9da'},dye:robe([98,68,48],{shoe:[74,48,32]}),folk:[['cape',{L:.15,k:5,s:1,y:.085}],['hoodBack',{k:3}],['rope',{c:8,y:1.03}]]},
 greek1:{beard:{chin:.150,cheek:.024,side:.62,n:520,puff:.12,mus:.024},bc:'#b9b2a6',age:.8,ca:{c:'#19191c',k:'twill'},sw:{8:'#c39a3e'},dye:robe([25,25,29],{b:.5,shoe:[18,18,19]}),folk:[['tub',{H:.128}],['veil',{yf:.172,y1:.10,alpha:1.85,drop:.52,k:5,s:2,th:.014,shut:0}],['cross',{y:1.19,S:.050}]]},
 armen1:{scarf:0,beard:{chin:.052,cheek:.015,side:.6,n:480,mus:.015},bc:'#1d1613',ca:{c:'#141417',k:'twill'},sw:{8:'#c9ccd2'},dye:robe([23,23,27],{b:.5,shoe:[18,18,19]}),folk:[['veil',{...veilB,yf:.170,alpha:.92,apex:.105,drop:.40,k:5,s:2,back:.3,th:.013}],['cross',{y:1.17,S:.045,lift:.022}]]},
 ethio1:{beard:{chin:.060,cheek:.013,side:.6,n:460,mus:.012},bc:'#6d6a66',tichel:{tails:0,bun:0,S:1.22,back:.22,mat2:0},cb:{c:'#efece2',d:'#efece2',k:'twill'},ca:{c:'#ece6d2',k:'bands',bands:[[.80,.84,'#2f7a46'],[.86,.90,'#d9b437'],[.92,.96,'#a92f2c']]},sw:{8:'#c39a3e'},dye:robe([27,25,28],{b:.5,shoe:[18,18,19],tone:[.52,.43,.38]}),folk:[['cape',{L:.40,k:3,s:.98,y:.07,back:.25,off:.014}],['cross',{y:1.08,S:.050,lift:.026}]]},
 nun1:{scarf:1,neck:[188,186,182],veil:1,cb:{c:'#1a1a1e',k:'twill'},ca:{c:'#8c8a86',k:'twill'},sw:{8:'#b9bcc2',4:'#f4f2ec'},skirt:[1.0,.17,'aline'],dye:(x,y,l,r,g,b)=>{if(b>r*1.08){const q=.55+l/150;return[132*q,130*q,126*q]}return null},
  folk:[['veil',{yf:.150,y1:.075,alpha:.76,yc:-.035,close:1,drop:.23,back:-.95,c:4,th:.0065,in:-.14,flare:.40,n2:12}],['veil',{yf:.160,y1:.078,alpha:.90,drop:.44,back:.25,k:5,s:2,cb:1,th:.021}],['cross',{y:1.20,S:.030,lift:.02}]]},
 beta1:{scarf:1,veil:1,cb:{c:'#f3f0e6',k:'bands',bands:[[.86,.90,'#2f6f8a'],[.92,.97,'#c9a13a']]},ca:{c:'#f1eee4',k:'bands',bands:[[.84,.88,'#2f6f8a'],[.90,.95,'#c9a13a']]},sw:{4:'#f4f1e8',10:'#c9a13a'},skirt:[1.02,.16,'aline'],
  dye:(x,y,l,r,g,b)=>r>g*1.14&&r-b>32?[r*.60,g*.50,b*.46]:l>90?[236*(.4+l/400),232*(.4+l/400),221*(.4+l/400)]:null,hdye:(x,y,r,g,b)=>(y>740&&x<380)?null:[r*.62,g*.53,b*.50],
  folk:[['veil',{yf:.166,y1:.080,alpha:.95,drop:.50,back:.2,k:5,s:1,th:.012}]]},
 beta2:{kip:{knit:1,c:'#2d3f66',d:'#e8dfc8',size:.70},crop:{}},
 old1:{age:1,beard:{chin:.012,cheek:.006,mus:.019,n:300,must:1},bc:'#cfcac0',specs:{},cb:{c:'#6d675b',d:'#4d483f',e:'#8b8474',k:'plaid'},dye:(x,y,l,r,g,b)=>{const side=x<330||x>700;if(side&&y>835||x>200&&x<830&&y>700&&r>g*1.3&&l<90)return null;if(side&&y<440){const q=.35+l/230;return[118*q,108*q,92*q]}const u=x%46,v=y%46,q=(.5+l/230)*((u<3||v<3)?.80:(u>22&&u<25||v>22&&v<25)?.90:1);return[176*q,190*q,204*q]},folk:[['cap',{puff:.018,visor:.045,back:.10,fr:.5,cb:1,k:6,S:1.40}]]},
 old2:{age:.95,hdye:greyH,odye:(x,y,r,g,b)=>{const l=r*.35+g*.5+b*.15,q=50+l*.75;return[q,q*.985,q*.96]},specs:{round:1},ca:{c:'#5d5a66',k:'twill'},skirt:[1.0,.34,'aline'],
  dye:(x,y,l,r,g,b)=>{if(y>560&&(x<345||x>685)&&!(r>g*1.12&&r-b>30)){const q=.55+l/420;return[168*q,132*q,112*q]}if(g>r*1.12){const q=.45+l/230,u=(x+((y/34|0)%2)*17)%34-17,v=y%34-17,d=Math.hypot(u,v);const c=d<4?[226,196,92]:d<9?[214,112,128]:[74,72,112];return c.map(k=>k*q)}return null}},
 mag1:{ol:[72,80,70],chest:'מג״ב',hdye:(x,y,r,g,b)=>y>620&&x>380&&r>g*1.7?[r*.20,r*.44,r*.27]:null,cb:{c:'#3c4338',k:'twill'},ca:{c:'#343a31',k:'twill'},folk:[['shell',{y0:1.03,y1:1.40,off:.020,cb:1}],['box',{x:.075,y:1.10,h:[.036,.055,.018],off:.034,k:1}],['box',{x:-.012,y:1.10,h:[.036,.055,.018],off:.034,k:1}],['box',{x:-.10,y:1.24,h:[.024,.050,.016],off:.034,c:1}],['box',{x:.075,y:1.265,h:[.045,.016,.004],off:.026,c:7}]],sw:{7:'#c9c59c'}},
 mag2:{ol:[72,80,70],chest:'מג״ב',sw:{6:'#23402d',7:'#c9c59c'},cb:{c:'#3c4338',k:'twill'},ca:{c:'#343a31',k:'twill'},folk:[['shell',{y0:1.05,y1:1.40,off:.018,cb:1}],['box',{x:.06,y:1.11,h:[.034,.05,.017],off:.030,k:1}],['box',{x:-.03,y:1.11,h:[.034,.05,.017],off:.030,k:1}]]},
 cour1:{pack:6,cube:1,ca:{c:'#12a5bd',k:'twill'},sw:{4:'#e8ecee'},dye:(x,y,l,r,g,b)=>b>r*1.7&&b>70?[10+r*.3,b*.98,b*1.10]:(l>120&&Math.abs(r-b)<26&&x>300&&x<720&&y<800)?[44+l*.12,48+l*.12,54+l*.12]:null},
 sell1:{ca:APR,sw:{9:'#1f3b2c'},folk:[['panel',{y0:1.33,y1:.62,w:k=>k<.28?.085+.075*Math.min(1,k/.28)**2:.165,off:.012,hang:1}],['tie',{y:1.04,c:9}]]},
 sell2:{age:.6,beard:{chin:.012,cheek:.006,mus:.021,n:300,must:1},bc:'#4a4440',ca:{c:'#e9e6dc',k:'twill'},sw:{9:'#dedacd'},dye:(x,y,l,r,g,b)=>{if(y>720||(x<330||x>700)&&y<440)return null;const q=.72+l/700;return[112*q,46*q,44*q]},folk:[['panel',{y0:1.04,y1:.50,w:k=>.18,off:.012,hang:1}],['tie',{y:1.04,c:9,h:.03}]]},
 arab4:{age:.8,beard:{chin:.040,cheek:.012,mus:.014,side:.6,n:460},bc:'#bdb7ab',dye:robe([176,168,152],{b:.25,g:.80}),odye:(x,y,r,g,b)=>{const w=Math.min(g,b)/Math.max(60,r),q=w>.86?1:Math.max(.10,(w-.42)*1.5);return[238*q*r/250,236*q*r/250,230*q*r/250]}},
 arab5:{skirt:[.98,.14,'aline'],ca:{k:'tatreez',c:'#141216',svg:(w,h)=>`<rect width="${w}" height="${h}" fill="#141216"/><svg y="${h*.52}" height="${h*.48}" width="${w}">${TATREEZ(w,h*.48|0)}</svg>`},cb:{k:'tatreez',c:'#141216',svg:(w,h)=>TATREEZ(w,h)},
  dye:(x,y,l,r,g,b)=>r>g*1.25&&l>90?null:l>55||y>380?[20+l*.10,18+l*.09,22+l*.10]:null,folk:[['panel',{y0:1.36,y1:1.12,w:k=>.105,off:.006,cb:1,fit:1}]]},
 pil1:{pk:1,pack:1,ca:{c:'#2b3a55',k:'twill'},cb:YC,beard:{chin:.010,cheek:.006,mus:.010,side:.5,n:420,under:.6,rough:1},folk:[['cap',{puff:.004,visor:.090,cb:1,k:6,seam:1}]]},
 pil2:{cb:YC,folk:[['cap',{puff:.005,visor:.088,cb:1,k:6,seam:1}]]},
 gid1:{pk:1,pack:1,sun:{},cb:{c:'#d9c391',k:'straw'},ca:{c:'#c2372f',k:'twill'},sw:{3:'#8a8d90'},folk:[['flag',{k:1,s:.5}]]}};
