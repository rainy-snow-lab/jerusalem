// Рендер, свет, небо и общая «городская» модель освещения.
import * as THREE from 'three';
import { bitmap } from './net.js';
import { GIF, initGI, giSky, MOBILE } from './gi.js';
import { hourLight, HOURS, partOf, COVER, cld, skyU, SKYF, cloudLight, stepClouds } from './sky.js';
export { HOURS, partOf, stepClouds };
export const D = {};                       // загруженные данные города
export const Q = { mobile: MOBILE, high: true };
export const U = {                         // общие uniform-переменные всех материалов
  uLight: { value: null }, uGround: { value: null }, uShH: { value: null }, uOld: { value: null },
  uWorld: { value: new THREE.Vector4() }, uTime: { value: 0 }, uMip: { value: 1 }, uNight: { value: 0 }, uSunUp: { value: 1 },
  uBounce: { value: new THREE.Color(0xffd9a0) }, uShR: { value: 70 }, uEye: { value: new THREE.Vector3() }, uTop: { value: null }, uSunC: { value: new THREE.Color() }, uAmbC: { value: new THREE.Color() }, uSunD: { value: new THREE.Vector3(0, 1, 0) }, uGlow: { value: new THREE.Color() }, uCam: { value: new THREE.Vector3() }, uPom: { value: 1 }, uWet: { value: 0 }, uHaze: { value: .000055 }, uCld: cld, uGI: { value: null }, uGIo: { value: new THREE.Vector4() }, uShN: { value: new THREE.Vector4(14, 72, 0, 0) }
};
const COMMON_V = `varying vec3 vWP; varying vec3 vWN;
`;
const COMMON_F = `
varying vec3 vWP; varying vec3 vWN;
uniform sampler2D uLight,uGround,uShH; uniform vec4 uWorld; uniform float uTime,uNight,uSunUp,uShR,uMip; uniform vec3 uBounce,uEye,uSunC,uAmbC,uSunD,uGlow,uCam; uniform sampler2D uTop; uniform float uPom,uWet; uniform vec4 uShN; uniform float uHaze; uniform vec4 uCld;
${COVER}
/* Тени облаков плывут по городу: где облако закрывает солнце, там прямой свет слабее. */
float cloudSh(vec3 p){ return uCld.w<=0.?1.:1.-uCld.w*cloudW(p.xz+uSunD.xz/max(uSunD.y,.14)*1900.); }
float gWet=0.; float gSpk=0.,gSheen=0.,gPol=0.,gThin=0.;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){return in2(p);}
vec2 wuv(vec2 p){return (p-uWorld.xy)/uWorld.zw;}
float cGround(vec2 p){return texture2D(uGround,((p-uWorld.xy)/4.+.5)/vec2(textureSize(uGround,0))).r;}
struct City{float ao;float sun;float cov;float hy;float lamp;}; City city;
void cityInit(){
  vec2 q=wuv(vWP.xz+vWN.xz*.9); { vec2 oq=abs(q-.5); if(max(oq.x,oq.y)>.5){ city.hy=9.; city.lamp=mix(.035,.004,smoothstep(70.,420.,distance(vWP,uCam))); /* вдали светят только настоящие фонари (js/around.js) */ city.cov=0.; city.ao=.60*(.62+.38*clamp(vWN.y*.5+.75,0.,1.)); city.sun=cloudSh(vWP); return; } } vec4 L=texture2D(uLight,q); float hy=vWP.y-cGround(vWP.xz);
  float top=max(L.g*63.,3.); float k=clamp(hy/top,0.,1.); city.hy=hy;
  city.cov=L.b*(1.-smoothstep(4.0,4.9,hy)); city.lamp=L.a*(1.-smoothstep(3.6,8.5,hy))*(.72+.28*vWN.y); if(uNight>.3){ /* издали город светится целиком: свет улиц поднимается по стенам */ float fd=smoothstep(260.,1000.,distance(vWP,uCam)); if(fd>0.) city.lamp+=fd*(L.a*.45+.018)*exp(-max(hy,0.)*.07)*(1.-.75*max(vWN.y,0.)); }
  float a=mix(L.r,1.,k*k*(3.-2.*k)*.85); a=a*(.62+.38*clamp(vWN.y*.5+.75,0.,1.));
  city.ao=clamp(mix(a,.14,city.cov),.05,1.);
  float d=distance(vWP.xz,uEye.xz); float w=smoothstep(uShR*.72,uShR*.95,d);
  float s=1.;
  if(w>0.){float sh=texture2D(uShH,wuv(vWP.xz+vWN.xz*1.2)).r; s=smoothstep(-.7,.7,vWP.y+.35-sh);}
  city.sun=mix(1.,s,w)*(1.-smoothstep(.35,.7,city.cov)); if(city.sun>0.) city.sun*=cloudSh(vWP);
}
/* Отражение настоящих домов: луч идёт по карте высот города. */
vec4 cRefl(vec3 p,vec3 r){ float t=1.1; vec3 q=p; float h=0.,mn=9.,al0=1.; vec3 qm=p; float tm=1.; bool hit=false;
  for(int i=0;i<RSTEPS;i++){ q=p+r*t; h=texture2D(uTop,wuv(q.xz)).r; if(q.y<h-.15){hit=true;break;} float cl=(q.y-h+.15)/t; if(cl<mn){mn=cl;qm=q;tm=t;} t*=1.36; }
  /* камень не зеркало: край дома в отражении размыт */
  if(!hit){ if(mn>.55) return vec4(0.); al0=1.-smoothstep(0.,.55,mn); q=qm; t=tm; } else { float a=t/1.36,b=t; for(int i=0;i<4;i++){ float m=(a+b)*.5; q=p+r*m; if(q.y<texture2D(uTop,wuv(q.xz)).r-.15) b=m; else a=m; } q=p+r*a; }
  float g=cGround(q.xz), hy=q.y-g; float sh=smoothstep(-.6,.6,q.y+.3-texture2D(uShH,wuv(q.xz-normalize(r.xz+1e-4)*.8)).r);
  float al=abs(r.x)>abs(r.z)?q.z:q.x; vec2 f=fract(vec2(al/3.1,(hy-3.6)/3.4)); vec3 c=vec3(.56,.48,.36);
  float win=step(.32,f.x)*step(f.x,.66)*step(.3,f.y)*step(f.y,.78)*step(3.6,hy)*(1.-smoothstep(12.,40.,t)); 
  if(hy<.4&&r.y<.1) c=vec3(.34,.32,.29); else if(hy<3.4){ float k=floor(al/4.3); c=mix(vec3(.12,.09,.07),vec3(.34,.24,.17)+vec3(.16,.10,.09)*cos(6.28*(h21(vec2(k,3.))+vec3(0.,.33,.67))),step(2.6,hy)); win=0.; }
  c=mix(c,vec3(.05,.06,.07),win); vec3 o=c*(uAmbC*(.35+.3*clamp(hy/9.,0.,1.))+uSunC*sh*.55);
  o+=vec3(1.,.66,.34)*uNight*(win*step(.5,h21(floor(vec2(al/3.1,(hy-3.6)/3.4))))*.5+step(hy,3.4)*step(.4,hy)*.4)+c*uNight*step(2.6,hy)*step(hy,3.4)*step(.45,h21(vec2(floor(al/4.3),9.)))*.9; return vec4(o,al0); }
float cGloss=0.;
${GIF}
/* Искры кристаллов: у каждой крупинки свой наклон, поэтому блеск переливается при движении. */
float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 cGlint(vec2 p,vec3 N,vec3 H,float s,float dens,float sp){ vec2 g=p*s,i=mod(floor(g),409.),f=fract(g)-.5; float r=hs(i+s); if(r>dens) return vec3(0.); vec2 t=vec2(hs(i+3.1),hs(i+9.7))-.5; r/=dens; t+=.035*vec2(sin(uTime*(1.1+r)+r*50.),cos(uTime*(.8+r)+r*90.)); vec3 a=normalize(cross(N,vec3(.31,.83,.47))),b=cross(N,a); vec3 m=normalize(N+(a*t.x+b*t.y)*1.05); float k=max(dot(m,H),0.); vec3 c=mix(vec3(1.,.84,.62),vec3(.80,.93,1.15),smoothstep(.35,.9,r)); return c*pow(k,sp)*smoothstep(.5,.12,length(f-t*.4))*(.35+1.3*r*r); }`;
/* Две карты теней вокруг игрока (чёткая рядом, широкая дальше), за ними тень города по карте высот. Чем дальше от предмета, тем мягче край, как от настоящего солнца. */
const SUNF = `
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
  { DirectionalLight dl=directionalLights[0]; getDirectionalLightInfo( dl, directLight ); float sh=1.;
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    if(receiveShadow){ vec3 c0=vDirectionalShadowCoord[0].xyz; float nl=max(dot(geometryNormal,directLight.direction),.05),tn=min(sqrt(1.-nl*nl)/nl,4.),wn=0.;
    #if NUM_DIR_LIGHT_SHADOWS > 1
      vec3 c1=vDirectionalShadowCoord[1].xyz; vec2 e=abs(c1.xy*2.-1.); wn=1.-smoothstep(.80,.96,max(e.x,e.y)); if(wn>0.) sh=cPcss(directionalShadowMap[1],c1,uShN.x,directionalLightShadows[1].shadowMapSize.x,CBIAS,.16,tn);
    #endif
      if(wn<1.) sh=mix(cPcss(directionalShadowMap[0],c0,uShN.y,directionalLightShadows[0].shadowMapSize.x,max(.12,CBIAS),.32,tn),sh,wn); }
  #endif
    directLight.color*=city.sun*sh;
  #ifdef CTHIN
    reflectedLight.directDiffuse+=directLight.color*max(-dot(geometryNormal,directLight.direction),0.)*gThin*pow(max(diffuseColor.rgb,vec3(1e-4)),vec3(1.25))*RECIPROCAL_PI; // солнце просвечивает сквозь ткань
  #endif
    RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }
#endif`;
const PCSS = `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
float cPcss(sampler2D m,vec3 c,float R,float sz,float bias,float sr,float tn){ if(c.z>1.||min(c.x,c.y)<0.||max(c.x,c.y)>1.) return 1.;
  const float RG=419.; float an=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.283,k=.5/R,tx=2.*R/sz; vec2 rt=vec2(cos(an),sin(an)); mat2 M=mat2(rt.x,rt.y,-rt.y,rt.x); const mat2 GA=mat2(-.7374,.6755,-.6755,-.7374);
  float b=0.,n=0.; vec2 d=M*vec2(1.,0.); for(int i=0;i<PCB;i++){ float r=sqrt((float(i)+.5)/float(PCB))*sr; float z=unpackRGBAToDepth(texture2D(m,c.xy+d*r*k)); if(z<c.z-(bias+r*tn)/RG){b+=z;n+=1.;} d=GA*d; }
  float w; if(n<.5) w=tx*.7; else w=clamp((c.z-b/n)*RG*.0085,tx*.7,sr); float s=0.; for(int i=0;i<PCF;i++){ float r=sqrt((float(i)+.5)/float(PCF))*w; s+=step(c.z-(bias+r*tn)/RG,unpackRGBAToDepth(texture2D(m,c.xy+d*r*k))); d=GA*d; } return s/float(PCF); }
#endif`;
const FOGF = `
#ifdef USE_FOG
  { float fd=vFogDepth; float fh=max(vWP.y,uCam.y)-60.; float fq=min(fd,1500.); /* вблизи дымка прежняя, вдали растёт медленно: в ясный день видно холмы и горы за Мёртвым морем */ float fk=min(1.-exp(-fogDensity*fogDensity*fq*fq-((1.-exp(-fd/700.))*.224+fd*uHaze)*exp(-max(fh,-60.)*.004)),.95); vec3 fv=normalize(vWP-uCam); float m=max(dot(fv,uSunD),0.); vec3 fc=fogColor+uGlow*(pow(m,6.)*.30+pow(m,40.)*.5); gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,clamp(fk,0.,1.)); }
#endif
  if(gWet>0.&&vWN.y>.7) gl_FragColor.a=1.-min(gWet,1.)*(1.-smoothstep(25.,70.,distance(vWP,uCam))); /* мокрое: здесь js/post.js рисует отражения */`;
const LAMPS = `
  { float ao=city.ao,gw=0.; vec3 gi=vec3(0.); if(city.cov<1.){ vec3 wN=inverseTransformDirection(normal,viewMatrix); gi=cGI(vWP,normalize(mix(vWN*(gl_FrontFacing?1.:-1.),wN,.7)),city.hy,gw); gw*=1.-city.cov; gi*=1.+.85*(1.-ao)*uSunUp; /* свет ещё несколько раз отражается от светлого камня узкого переулка */ }
    reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse*ao,diffuseColor.rgb*(1.-metalnessFactor)*gi,gw); reflectedLight.indirectSpecular*=mix(mix(ao*ao,1.,.12)*.9,1.,cGloss);
    vec3 lit=uBounce*(uSunUp*.34*(1.-city.cov)*smoothstep(1.,.3,ao)*(1.1-.5*clamp(vWN.y,0.,1.)));
    float lp=(.5+.5*sin(vWP.x*.9)*sin(vWP.z*.9)); 
    vec3 warm=mix(vec3(1.,.70,.40),vec3(1.,.74,.47),uNight)*(city.cov*(.30+.34*lp)*(.75+.25*vWN.y)+uNight*(1.-city.cov)*((.038+.045*(1.-smoothstep(0.,9.,city.hy)))*mix(1.,.15,smoothstep(40.,260.,distance(vWP,uCam)))+1.35*city.lamp));
    reflectedLight.indirectDiffuse+=diffuseColor.rgb*(lit*(1.-gw)+warm);
    if(gWet>0.){ float nv=saturate(dot(normalize(vWN+vec3(0.,.35,0.)),normalize(uCam-vWP))); float fr=(.05+.95*pow(1.-nv,4.))*gWet; reflectedLight.indirectDiffuse*=1.-fr; reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,radiance*mix(.75,1.,ao)*(1.-.55*city.cov),fr); }
    if(gSpk>0.||gSheen>0.||gPol>0.){ vec3 gV=normalize(uCam-vWP),gN=inverseTransformDirection(normal,viewMatrix),gH=normalize(gV+uSunD); float nl=max(dot(gN,uSunD),0.); float shd=clamp(dot(reflectedLight.directDiffuse,vec3(1.))/(dot(diffuseColor.rgb*uSunC,vec3(1.))*nl+1e-3),0.,1.);
      if(gSpk>0.){ float gd=distance(vWP,uCam); vec2 gp=abs(vWN.y)>.6?mod(vWP.xz,64.):mod(vec2(vWP.x*abs(vWN.z)+vWP.z*abs(vWN.x),vWP.y),64.); float lv=max(0.,ceil(log2(gd/1.7))),s1=250./exp2(lv); vec3 gl=cGlint(gp,gN,gH,s1,.16,380.)*14.+cGlint(gp+3.7,gN,gH,min(s1*.42,70.),.07,240.)*20.; reflectedLight.directSpecular+=uSunC*shd*smoothstep(0.,.2,nl)*gSpk*gl*(.2+.8*uSunUp)*(1.-smoothstep(14.,30.,gd)); }
      if(gPol>0.){ float vh=1.-saturate(dot(gV,gH)),nh=saturate(dot(gN,gH)); float f5=.07+.93*pow(vh,4.); reflectedLight.directSpecular+=uSunC*shd*nl*gPol*f5*(pow(nh,46.)*2.2+pow(nh,320.)*9.); reflectedLight.indirectSpecular+=uAmbC*ao*gPol*.35*pow(1.-saturate(dot(gN,gV)),4.); }
      if(gSheen>0.){ float fr=pow(1.-saturate(dot(gN,gV)),3.); reflectedLight.indirectSpecular+=diffuseColor.rgb*gSheen*fr*(uAmbC*ao*1.2+uSunC*shd*.6); } } }`;
// Последняя защита всех материалов: NaN и бесконечность гасим, слишком яркие блики срезаем, иначе свечение и размытие разносят одну точку по экрану.
THREE.ShaderChunk.dithering_fragment += `
  { uvec3 e_=floatBitsToUint(gl_FragColor.rgb)&0x7f800000u; if(any(equal(e_,uvec3(0x7f800000u)))) gl_FragColor.rgb=vec3(0.); gl_FragColor.rgb=clamp(gl_FragColor.rgb,0.,40.); }`;
/** Подключает городской свет к любому стандартному материалу three.js. */
export function patch(mat, o = {}) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + COMMON_V + (o.vPars || ''));
    if (o.vNormal) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + o.vNormal);
    if (o.vPos) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + o.vPos);
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 wp_=vec4(transformed,1.); vec3 wn_=objectNormal;
      #ifdef USE_INSTANCING
        wp_=instanceMatrix*wp_; wn_=mat3(instanceMatrix)*wn_;
      #endif
      vWP=(modelMatrix*wp_).xyz; vWN=normalize(mat3(modelMatrix)*wn_);} ${o.vEnd || ''}`);
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\n' + COMMON_F + (o.fPars || ''));
    f = f.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if(!gl_FrontFacing) {} cityInit();');
    if (o.fMap) f = f.replace('#include <map_fragment>', '#include <map_fragment>\n' + o.fMap);
    if (o.fRough) f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + o.fRough);
    if (o.fNormal) f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + o.fNormal);
    if (o.fEmis) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + o.fEmis);
    f = f.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(/#if \( NUM_DIR_LIGHTS > 0 \) && defined\( RE_Direct \)[\s\S]*?#pragma unroll_loop_end\s*#endif/, SUNF));
    f = f.replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n' + PCSS);
    f = f.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + LAMPS + (o.fLight || ''));
    f = f.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      #ifdef CREFL
      if(material.roughness<.5){ vec3 vd=normalize(vWP-uCam), wn=inverseTransformDirection(normal,viewMatrix); wn=normalize(mix(wn,vec3(0.,1.,0.),smoothstep(.7,.9,wn.y)*.85)); vec3 rr=normalize(reflect(vd,wn)); cGloss=(1.-smoothstep(.28,.5,material.roughness))*(1.-.45*step(.7,wn.y)); if(rr.y>-.35){ vec4 rc=cRefl(vWP+wn*.6,rr); radiance=mix(radiance,rc.rgb,rc.a*cGloss); } }
      #endif`).replace('#include <fog_fragment>', FOGF + (o.mv ? '\n  gl_FragColor.a=diffuseColor.a>.75?3.:diffuseColor.a; /* у края волоска это доля закрытого пикселя (alphaToCoverage), внутри 3: */ /* движется само: js/post.js не тянет за ним прошлые кадры */' : ''));
    s.fragmentShader = `#define RSTEPS ${Q.mobile ? 9 : 14}\n#define PCB ${Q.mobile ? 5 : 10}\n#define PCF ${Q.mobile ? 8 : 18}\n${o.refl ? '#define CREFL\n' : ''}${o.thin ? '#define CTHIN\n#define CBIAS .6\n' : '#define CBIAS .022\n'}` + f;
  };
  mat.customProgramCacheKey = () => o.key || 'city';
  return mat;
}
export let renderer, scene, camera, sun, sunN, hemi, sky, skyMat, pmrem;
export function initCore(canvas) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(68, 1, .08, 80000); camera.rotation.order = 'YXZ';
  sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; const R = Q.mobile ? 45 : 72; U.uShR.value = R;
  const c = sun.shadow.camera; c.left = c.bottom = -R; c.right = c.top = R; c.near = 1; c.far = 420;
  sun.shadow.mapSize.setScalar(Q.mobile ? 1536 : 3072); sun.shadow.bias = -.0004; sun.shadow.normalBias = .045; sun.shadow.radius = 2.2;
  sunN = new THREE.DirectionalLight(0x000000, 0); sunN.castShadow = true; const Rn = Q.mobile ? 11 : 14; U.uShN.value.set(Rn, R, 0, 0); { const n = sunN.shadow.camera; n.left = n.bottom = -Rn; n.right = n.top = Rn; n.near = 1; n.far = 420; sunN.shadow.mapSize.setScalar(Q.mobile ? 1024 : 2048); sunN.shadow.normalBias = .012 }
  scene.add(sun, sun.target, sunN, sunN.target);
  scene.fog = new THREE.FogExp2(0xcfd8e0, .00022);
  skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { sd: { value: new THREE.Vector3() }, zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, cl: { value: new THREE.Color() }, disc: { value: 1 }, ov: { value: 0 }, night: U.uNight, t: U.uTime, ...skyU },
    vertexShader: `varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`, fragmentShader: SKYF });
  sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), skyMat); sky.frustumCulled = false; sky.renderOrder = -5; scene.add(sky);
  pmrem = new THREE.PMREMGenerator(renderer); initGI(U, renderer);
}
export const TIMES = { morning: { n: 'Утро', h: HOURS.morning }, day: { n: 'День', h: HOURS.day }, gold: { n: 'Закат', h: HOURS.gold }, night: { n: 'Вечер', h: HOURS.night } };
export const sunDir = new THREE.Vector3(); export let timeKey = 'morning', hour = HOURS.morning, light = null; let envRT = null, envT = 0; const baked = new THREE.Vector3();
/** Те же часы суток, но под сплошными облаками. */
const wetSky = (t, k) => { const n = t.night, C = v => new THREE.Color(v), m = (a, b, d, q) => a.clone().lerp(C(b), q * k).lerp(C(d), n * k); return { ...t, sun: m(t.sun, 0xdfe6ee, 0x9fb0d0, .8), i: lerp(t.i, t.i * lerp(.09, .5, n), k), zen: m(t.zen, 0x5d6771, 0x0b1018, .92), hor: m(t.hor, 0x99a2a9, 0x2a2c33, .85), glow: m(t.glow, 0x6a6f74, 0x14161c, .92), cl: m(t.cl, 0x8e979f, 0x23262e, 1), env: lerp(t.env, t.env * lerp(1.12, 1, n), k), exp: lerp(t.exp, t.exp * lerp(1.18, 1, n), k), fog: m(t.fog, 0x929ba3, 0x1b2028, .85), over: k } };
/** Ставит час (0…24) или время суток по имени. soft: солнце само чуть сдвинулось, тяжёлые карты обновляются понемногу. */
export function setTime(k, rain = 0, soft = false) {
  hour = typeof k === 'number' ? (k % 24 + 24) % 24 : HOURS[k]; timeKey = partOf(hour); rain = +rain; const t = light = rain > 0 ? wetSky(hourLight(hour), rain) : hourLight(hour), e = t.el * Math.PI / 180, a = t.az * Math.PI / 180, ov = t.over || 0;
  sunDir.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); const moon = t.up === 0 && t.el > 5; // азимут от севера, -z = север
  sun.color.copy(t.sun); sun.intensity = t.i; const u = skyMat.uniforms; u.sd.value.copy(sunDir); u.zen.value.copy(t.zen); u.hor.value.copy(t.hor); u.glow.value.copy(t.glow); u.cl.value.copy(t.cl); u.ov.value = ov; scene.fog.density = lerp(.00022, .0011, ov); u.disc.value = moon ? 0 : 1;
  if (moon) skyU.md.value.copy(sunDir); skyU.mo.value = moon ? clamp((t.night - .6) / .35, 0, 1) * (1 - ov) : 0; skyU.rot.value = hour / 24 * 6.2832; U.uNight.value = t.night; U.uSunUp.value = t.up; U.uBounce.value.copy(t.sun); renderer.toneMappingExposure = t.exp; scene.fog.color.copy(t.fog); U.uHaze.value = lerp(.000055, .0011, ov); cloudLight(sunDir, t, ov > .5);
  U.uSunD.value.copy(sunDir); U.uSunC.value.copy(t.sun).multiplyScalar(t.i / Math.PI); U.uAmbC.value.copy(t.zen).lerp(t.hor, .6).multiplyScalar(t.env * 2.1); U.uGlow.value.copy(t.glow).multiplyScalar(lerp(.9, .1, clamp(t.night * 1.2 - .2, 0, 1)));
  scene.environmentIntensity = t.env * 2.3; const n = performance.now(); if (soft && n - envT < (Q.mobile ? 9000 : 5000)) return; envT = n; if (!soft) stepClouds(renderer, 0, camera.position.x, camera.position.z, true);
  const es = new THREE.Scene(), m = sky.clone(); es.add(m); m.scale.setScalar(50); const tm = renderer.toneMapping, dv = u.disc.value, mo = skyU.mo.value; renderer.toneMapping = THREE.NoToneMapping; u.disc.value = skyU.mo.value = 0;
  const cs = renderer.outputColorSpace; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const rt = pmrem.fromScene(es, 0, .1, 100); renderer.outputColorSpace = cs; renderer.toneMapping = tm; u.disc.value = dv; skyU.mo.value = mo;
  if (envRT) envRT.dispose(); envRT = rt; scene.environment = rt.texture; giSky(t.zen, t.hor, t.glow, t.env * 2.3, soft);
  if (!soft) { shJob = null; buildShadowHeight(); renderer.shadowMap.needsUpdate = true }
}
/** Дальние тени города догоняют солнце понемногу, без рывков. */
export function stepShadowHeight(ms = 2) { if (!shJob && baked.dot(sunDir) < .9994 && D.height && sunDir.y > .02) shJob = shadowSweep(); if (!shJob) return; const t = performance.now(); do if (shJob.next().done) { shJob = null; break } while (performance.now() - t < ms) }
let shJob = null;
/** Тень всего города за один проход: для каждой клетки хранится высота, ниже которой темно. */
let shArr = null, shTex = null, topT = null;
function* buildTop() { const { w, h } = D.city, hf = new Uint16Array(w * h), T = THREE.DataUtils.toHalfFloat; for (let i = 0; i < hf.length; i++) { hf[i] = T(D.base1[i] + D.height[i]); if (i % 65536 === 0) yield } topT = new THREE.DataTexture(hf, w, h, THREE.RedFormat, THREE.HalfFloatType); topT.minFilter = topT.magFilter = THREE.LinearFilter; topT.needsUpdate = true; U.uTop.value = topT }
function buildShadowHeight() { if (D.height && !(shTex && baked.dot(sunDir) > .999999)) for (const _ of shadowSweep()); }
/** При загрузке тени города считаются заранее и с паузами: setTime потом возьмёт готовые. */
export function* buildShade(h) { const l = hourLight(h), e = l.el * Math.PI / 180, a = l.az * Math.PI / 180; sunDir.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); yield* buildTop(); yield* shadowSweep() }
function* shadowSweep() {
  const { w, h } = D.city, H = D.height, B = D.base1; if (!H) return; if (!topT) for (const _ of buildTop()); if (!shArr) shArr = new Float32Array(w * h);
  baked.copy(sunDir); const sx = sunDir.x, sz = sunDir.z, l = Math.hypot(sx, sz), tan = Math.max(.03, sunDir.y) / l; let dx = sx / l, dz = sz / l; const S = shArr;
  const horiz = Math.abs(dx) > Math.abs(dz), step = 1 / Math.max(Math.abs(dx), Math.abs(dz)), drop = tan * step; dx *= step; dz *= step;
  const go = (x, z) => { const px = x + dx, pz = z + dz, i = z * w + x; let v = -999; const x0 = Math.floor(px), z0 = Math.floor(pz), x1 = Math.min(x0 + 1, w - 1), z1 = Math.min(z0 + 1, h - 1);
    if (x0 >= 0 && z0 >= 0 && x0 < w && z0 < h) { if (horiz) { const f = pz - z0, a = z0 * w + Math.round(px), b = z1 * w + Math.round(px); v = Math.max(S[a], B[a] + H[a]) * (1 - f) + Math.max(S[b], B[b] + H[b]) * f - drop } else { const f = px - x0, r = Math.round(pz) * w; v = Math.max(S[r + x0], B[r + x0] + H[r + x0]) * (1 - f) + Math.max(S[r + x1], B[r + x1] + H[r + x1]) * f - drop } }
    S[i] = v };
  if (horiz) for (let a = 0; a < w; a++) { const x = dx > 0 ? w - 1 - a : a; for (let z = 0; z < h; z++) go(x, z); if (a % 16 === 0) yield }
  else for (let a = 0; a < h; a++) { const z = dz > 0 ? h - 1 - a : a; for (let x = 0; x < w; x++) go(x, z); if (a % 16 === 0) yield }
  const hf = new Uint16Array(w * h), T = THREE.DataUtils.toHalfFloat; for (let i = 0; i < hf.length; i++) { hf[i] = T(Math.max(-300, S[i])); if (i % 65536 === 0) yield }
  if (shTex) { shTex.image.data = hf; shTex.needsUpdate = true; return } shTex = new THREE.DataTexture(hf, w, h, THREE.RedFormat, THREE.HalfFloatType); shTex.minFilter = shTex.magFilter = THREE.LinearFilter; shTex.needsUpdate = true; U.uShH.value = shTex;
}
const v3 = new THREE.Vector3();
let lastS = new THREE.Vector3(1e9, 0, 0);
/** Сдвигает карту теней целыми её точками: края теней не дрожат, когда человек едет или идёт. */
const sr = new THREE.Vector3(), su = new THREE.Vector3();
function snapS(t, l) { const c = l.shadow.camera, q = (c.right - c.left) / l.shadow.mapSize.x, d = sunDir; sr.set(d.z, 0, -d.x).normalize(); su.crossVectors(d, sr); const a = t.dot(sr), b = t.dot(su); t.addScaledVector(sr, Math.round(a / q) * q - a).addScaledVector(su, Math.round(b / q) * q - b) }
export function updateSun(p, force) {
  U.uCam.value.copy(camera.position); U.uEye.value.copy(p); const f = camera.getWorldDirection(v3).setY(0).normalize(), R = U.uShR.value, tx = p.x + f.x * R * .5, tz = p.z + f.z * R * .5;
  U.uEye.value.set(tx, p.y, tz); const g = 6;
  const mv = force || Math.hypot(tx - lastS.x, tz - lastS.z) > g; if (mv) { lastS.set(tx, p.y, tz); snapS(lastS, sun) }
  sun.target.position.copy(lastS); sun.position.copy(lastS).addScaledVector(sunDir, 200); sun.target.updateMatrixWorld(); U.uEye.value.copy(lastS);
  { const r = U.uShN.value.x * .62, t = sunN.target.position; t.set(p.x + f.x * r, p.y + 1, p.z + f.z * r); snapS(t, sunN); sunN.position.copy(t).addScaledVector(sunDir, 200); sunN.target.updateMatrixWorld() }
  return mv
}
// ---------- высота земли: все координаты y в игре отсчитываются от 700 м над уровнем моря
export function gy(x, z) {
  if (D.flats) for (const f of D.flats) if (x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1) { const y = f.y(x, z); if (y !== null) return y }
  if (D.gyo && (x < D.city.x0 || z < D.city.z0 || x > D.city.x0 + D.city.w || z > D.city.z0 + D.city.h)) return D.gyo(x, z);
  const T = D.terr, W = D.tw, fx = (x - D.city.x0) / 4, fz = (z - D.city.z0) / 4; let i = Math.floor(fx), j = Math.floor(fz); i = i < 0 ? 0 : i > W - 2 ? W - 2 : i; j = j < 0 ? 0 : j > D.th - 2 ? D.th - 2 : j;
  const a = Math.min(1, Math.max(0, fx - i)), b = Math.min(1, Math.max(0, fz - j)), k = j * W + i; return (T[k] * (1 - a) + T[k + 1] * a) * (1 - b) + (T[k + W] * (1 - a) + T[k + W + 1] * a) * b + (D.lift ? D.lift(x, z) : 0);
}
export function rng(s) { let a = (s * 2654435761) >>> 0 || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
export const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export { THREE };
/** Картинка для материала; развёртка моделей не требует переворота. */
export const texture = async u => { const t = new THREE.Texture(await bitmap(u, { premultiplyAlpha: 'none' })); t.flipY = false; t.needsUpdate = true; return t };

/** Двоичные данные лежат в JSON как base64: так их отдаёт любая ссылка на страницу. */
export const bin = async u => { const s = atob(await (await fetch(u + '.b64.json')).json()), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); return b.buffer };
