// Погода и воздух: дождь с брызгами, пыль в лучах, столбы света под сводами базара.
import { THREE, D, U, Q, scene, camera, renderer, clamp, lerp, rng, gy } from './core.js';
import { jafD } from './jaffa.js';
import { IH } from './sky.js';
import { buildLights } from './around.js';
const F = { rain: { value: 0 }, cov: { value: 0 }, day: { value: 1 }, px: { value: 1 } };
let rain, splash, dust, shaft, halo, hills, wet = 0; const VH = { value: 720 }, JL = [.95, 4.25];
const HEAD = `uniform vec4 uWorld; uniform sampler2D uTop,uGround,uShH; uniform float uTime,rain,cov,day,px; uniform vec3 uCam;
  vec2 W(vec2 p){return (p-uWorld.xy)/uWorld.zw;} float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
  float gnd(vec2 p){ vec2 s=vec2(textureSize(uGround,0)); return texture2D(uGround,((p-uWorld.xy)/4.+.5)/s).r; }`;
const uni = o => ({ uWorld: U.uWorld, uTop: U.uTop, uGround: U.uGround, uShH: U.uShH, uTime: U.uTime, uCam: U.uCam, uSunC: U.uSunC, uAmbC: U.uAmbC, uSunUp: U.uSunUp, uNight: U.uNight, ...F, ...o });
const mat = (vs, fs, add = true) => new THREE.ShaderMaterial({ uniforms: uni(), vertexShader: HEAD + vs, fragmentShader: fs, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide });
export function buildFx() {
  const add = (o, k = 8) => { o.frustumCulled = false; o.renderOrder = k; o.matrixAutoUpdate = false; scene.add(o); return o }, r = rng(41);
  { // капли: отрезки, размазанные вдоль падения; под крышей и сводами их нет
    const n = Q.mobile ? 1500 : 4200, P = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const a = [r(), r(), r()]; P.set([...a, ...a], i * 6) } const e = new Float32Array(n * 2); for (let i = 0; i < n; i++) e[i * 2 + 1] = 1; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1));
    rain = add(new THREE.LineSegments(g, mat(`attribute float e; varying float a; void main(){ vec3 B=vec3(22.,14.,22.); float sp=9.5+position.x*3.; vec3 w=vec3(.9,-1.,.35); vec3 p=position*B+vec3(uTime*1.1,-uTime*sp,uTime*.5); p=mod(p-uCam+B*.5,B)-B*.5+uCam; vec3 q=p-w*vec3(.12,1.,.12)*e*(.30+position.z*.22); float top=max(texture2D(uTop,W(p.xz)).r,gnd(p.xz)); float d=distance(p,uCam); a=rain*(1.-cov)*step(top,p.y)*smoothstep(.6,2.,d)*(1.-smoothstep(7.,11.,d))*(1.-e*.7); gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`, `uniform vec3 uAmbC; uniform float uNight; varying float a; void main(){ gl_FragColor=vec4(uAmbC*mix(.75,1.6,uNight)+vec3(.05),a*.34); }`)))
  }
  { // брызги на мостовой
    const n = Q.mobile ? 500 : 1400, P = new Float32Array(n * 3); for (let i = 0; i < P.length; i++) P[i] = r(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    splash = add(new THREE.Points(g, mat(`varying float a,k; void main(){ float t=uTime*(2.2+position.z)+position.y*17.; k=fract(t); float id=floor(t); vec2 c=vec2(h1(position.x*91.+id),h1(position.z*57.+id*1.7)); vec2 B=vec2(18.); vec2 p=mod(c*B-uCam.xz+B*.5,B)-B*.5+uCam.xz; float y=gnd(p); float up=texture2D(uTop,W(p)).r; float d=distance(vec3(p.x,y,p.y),uCam); a=rain*(1.-cov)*step(up,y+.6)*(1.-k)*(1.-smoothstep(6.,9.,d)); gl_Position=projectionMatrix*viewMatrix*vec4(p.x,y+.03,p.y,1.); gl_PointSize=a<.01?0.:px*(26.+30.*k)/max(d,1.); }`, `uniform vec3 uAmbC; uniform float uNight; varying float a,k; void main(){ vec2 q=gl_PointCoord*2.-1.; q.y=q.y*1.6+.5; float l=length(q); float c=smoothstep(.14,.0,abs(l-k*.7-.1))*step(q.y,.5)+smoothstep(.12,.0,length(q-vec2(.3-k*.5,.4-k*1.3)))+smoothstep(.12,.0,length(q-vec2(-.35+k*.3,.3-k*1.)));gl_FragColor=vec4(uAmbC*mix(.8,1.6,uNight)+.05,a*c*.5); }`)))
  }
  { // сияние вокруг горящих фонарей: воздух над городом чуть светится
    const P = [], I = []; for (const [x, z, r, m] of D.city.lamps) { const jl = !m && Math.abs(jafD(x, z)) < 14, o = m ? .25 : jl ? JL[0] : .9, y = m ? 2.82 : jl ? JL[1] : 4.46; P.push(x + Math.sin(r) * o, gy(x, z) + y, z + Math.cos(r) * o); I.push(m ? .6 : 1) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(I, 1));
    halo = add(new THREE.Points(g, mat(`attribute float k; uniform float vh,uNight; varying float a; void main(){ vec3 e=uCam-position; float d=length(e); vec4 q=viewMatrix*vec4(position+e/max(d,.01)*.35,1.); gl_Position=projectionMatrix*q; float on=smoothstep(.35,.8,uNight); a=on*k*smoothstep(1.2,4.,d)*(1.-smoothstep(150.,260.,d))*(1.3-rain*.25); gl_PointSize=a<.01?0.:clamp(1.45*k*(1.+rain*.12)*projectionMatrix[1][1]*vh/max(d,.5),3.,260.); }`, `varying float a; void main(){ float l=length(gl_PointCoord*2.-1.); if(l>1.) discard; float f=exp(-l*l*9.)*.55+pow(1.-l,2.6)*.30+exp(-l*l*160.)*1.2; gl_FragColor=vec4(vec3(1.,.70,.38)*f,a*.62); }`)), 9); halo.material.uniforms.vh = VH }
  { // огни на холмах: издали фонарь меньше точки экрана, поэтому точка не мельчает, а тускнеет
    hills = add(new THREE.Points(buildLights(), mat(`attribute vec4 lc,lk; uniform float vh,uNight; varying vec4 c; void main(){ vec3 e=uCam-position; float d=length(e),k=lk.x,s=projectionMatrix[1][1]*vh*.5/max(d,1.)*(k==1.?.55:1.5),lo=max(2.2,vh/480.); gl_Position=projectionMatrix*viewMatrix*vec4(position+e/max(d,.01)*min(2.,d*.01),1.);
      float on=smoothstep(.42,.72,uNight+lk.y*.0008-.1),f=k==1.?smoothstep(170.,420.,d):k==4.?smoothstep(140.,250.,d):k==5.?1.:smoothstep(60.,150.,d); float a=on*f*lc.a*2.*max(k==5.?.16:.05,min(1.,pow(s/lo,.62)))*exp(-d*mix(1./60000.,1./650.,rain));
      if(d>900.) a*=.86+.14*sin(uTime*(2.+lk.y*.017)+lk.y); if(k==3.) a*=.25+.75*smoothstep(-.2,.6,sin(uTime*1.7+lk.y)); c=vec4(pow(lc.rgb,vec3(2.2)),a); gl_PointSize=a<.004?0.:clamp(s*1.6,lo,lo*6.); }`, `varying vec4 c; void main(){ float l=length(gl_PointCoord*2.-1.); float f=max(0.,exp(-l*l*5.)-.0067),w=exp(-l*l*22.); gl_FragColor=vec4(mix(c.rgb,vec3(1.,.93,.80)*max(c.r,c.g),w*.55)*(f*3.2+w*2.6),c.a); }`)), 7); hills.material.uniforms.vh = VH }
  { // пылинки: видны только там, куда попадает солнце
    const n = Q.mobile ? 160 : 420, P = new Float32Array(n * 3); for (let i = 0; i < P.length; i++) P[i] = r(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    dust = add(new THREE.Points(g, mat(`varying float a; void main(){ vec3 B=vec3(9.,5.,9.); vec3 p=position*B+vec3(uTime*.10+sin(uTime*.4+position.y*40.)*.25,-uTime*.025+sin(uTime*.5+position.x*50.)*.12,sin(uTime*.33+position.z*60.)*.3); p=mod(p-uCam+B*.5,B)-B*.5+uCam; float d=distance(p,uCam); float lit=smoothstep(-.1,.3,p.y-texture2D(uShH,W(p.xz)).r); a=day*(1.-rain)*lit*(1.-cov)*smoothstep(.35,.9,d)*(1.-smoothstep(3.,4.5,d))*(.4+.6*sin(uTime*2.+position.x*90.)*sin(uTime*1.3+position.z*70.)); a=max(a,0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); gl_PointSize=a<.01?0.:px*(5.+4.*position.x)/max(d,.7); }`, `uniform vec3 uSunC; varying float a; void main(){ float l=length(gl_PointCoord*2.-1.); gl_FragColor=vec4(uSunC*1.1,a*smoothstep(1.,.1,l)*.5); }`)))
  }
  if (D.shafts?.length) { // свет из отверстий в своде
    const P = [], T = [], I = []; for (const [x, y0, y1, z] of D.shafts) for (const an of [0, 1.05, 2.1]) { const c = Math.cos(an), s = Math.sin(an), k = P.length / 3; for (const [u, v] of [[-1, 1], [1, 1], [1, 0], [-1, 0]]) { const w = v ? .42 : .95, lx = v ? 0 : .55, lz = v ? 0 : -.35; P.push(x + c * u * w + lx, v ? y1 : y0, z + s * u * w + lz); T.push(u, v) } I.push(k, k + 1, k + 2, k, k + 2, k + 3) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I);
    shaft = add(new THREE.Mesh(g, mat(`varying vec2 v; varying vec3 p; varying float a; void main(){ v=uv; p=position; float d=distance(position,uCam); a=day*mix(1.,.35,rain)*smoothstep(.6,2.2,d)*(1.-smoothstep(38.,60.,d)); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`, `uniform vec3 uSunC; uniform float uTime; varying vec2 v; varying vec3 p; varying float a; ${IH} void main(){ float e=1.-abs(v.x); float s=.55+.45*in2(vec2(p.x*2.+p.z*2.+uTime*.12,p.y*.9-uTime*.10))+.25*in2(vec2(p.x*7.-uTime*.2,p.y*4.)); gl_FragColor=vec4(uSunC*vec3(1.,.95,.86),a*e*e*(.25+.75*v.y)*s*.085); }`), ), 7)
  }
}
/** Плавно мочит и сушит город. */
export function updateFx(dt, on, cover, night) {
  F.rain.value = lerp(F.rain.value, on ? 1 : 0, 1 - Math.exp(-dt * .9)); wet = clamp(wet + (on ? dt / 7 : -dt / 14), 0, 1); U.uWet.value = wet * wet * (3 - 2 * wet); F.cov.value = lerp(F.cov.value, cover ? 1 : 0, 1 - Math.exp(-dt * 5)); F.day.value = night ? 0 : 1; F.px.value = innerHeight * .0011 * (Q.pr || 1);
  if (halo) { hills.visible = halo.visible = U.uNight.value > .3; VH.value = renderer.domElement.height }
  if (rain) { rain.visible = splash.visible = F.rain.value > .01; dust.visible = !night && F.rain.value < .95 } if (shaft) shaft.visible = !night; return F.rain.value * (1 - F.cov.value)
}
export const wetNow = v => { wet = F.rain.value = v };
