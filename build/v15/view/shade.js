// шейдер ткани, волос, фетра, бархата; потом переносится в people.js
export const V0='attribute vec2 aM; varying vec2 vMt; varying vec2 vTu;',V1='vMt=aM; vTu=uv;';
export const F0='varying vec2 vMt; varying vec2 vTu;';
export function SH(m){m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+V0).replace('#include <begin_vertex>','#include <begin_vertex>\n'+V1);
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+F0).replace('#include <map_fragment>',`#include <map_fragment>
 float mt=floor(vMt.x+.5); diffuseColor.rgb*=vMt.y; `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 float skin=0.;{vec3 k=diffuseColor.rgb;float lk=dot(k,vec3(.33));skin=smoothstep(1.18,1.5,k.r/max(k.b,.01))*smoothstep(.07,.16,lk)*(vTu.x>.5&&vTu.y<.5?1.:0.);roughnessFactor=mix(roughnessFactor,.52,skin);
 roughnessFactor=mt==1.?.62:mt==2.?.93:mt==3.?.42:mt==4.?.9:mt==5.?.22:mt==6.?.45:roughnessFactor;}`)
 .replace('#include <normal_fragment_maps>',`vec3 nG=normal;
 #include <normal_fragment_maps>
 if(mt>0.)normal=nG;`)
 .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 if(mt==1.){vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);float vx=dFdx(vTu.y),vy=dFdy(vTu.y);vec3 Tn=dx*vy-dy*vx;Tn=normalize(-normalize(Tn+1e-7)*.6-(viewMatrix*vec4(0.,1.,0.,0.)).xyz);
  #if NUM_DIR_LIGHTS>0
  vec3 L=directionalLights[0].direction,H=normalize(L+geometryViewDir);float th=dot(Tn,H),s1=pow(sqrt(max(0.,1.-th*th)),22.);reflectedLight.directSpecular+=directLight.color*s1*.022*(.35+diffuseColor.rgb*2.2)*max(0.,dot(nG,L)*.7+.3);
  #endif
 }
 if(mt==4.||mt==2.){float fz=pow(1.-saturate(dot(normal,geometryViewDir)),mt==4.?2.2:3.5);reflectedLight.indirectDiffuse+=(diffuseColor.rgb*.8+.02)*fz*(mt==4.?1.1:.6);}`)}}
