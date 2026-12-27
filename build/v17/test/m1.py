import json,sys
# группа крупно: вид спереди, сбоку
def sh(n,k,u,v,y,tu,tv,ty,**kw):
    js="(()=>{const b=G.D.bands.find(b=>b.k==='%s');const S=Math.sin(b.h),c=Math.cos(b.h),at=(u,v)=>[b.px+S*v-c*u,b.pz+c*v+S*u];const m=G.me,q=at(%f,%f),t=at(%f,%f);m.x=q[0];m.z=q[1];m.y=G.gy(m.x,m.z);s.at=[q[0],G.gy(b.px,b.pz)+%f,q[1]];s.to=[t[0],G.gy(b.px,b.pz)+%f,t[1]];G.post.dof=G.post.mb=false;%s})()"%(k,u,v,tu,tv,y,ty,kw.pop('hide',''))
    return dict(n=n,t=6,js=js,at=[0,0,0],to=[0,0,0],rel=0,**kw)

if __name__=='__main__':
    H="G.PP.stat=G.PP.stat.filter(o=>o.ins||Math.hypot(o.x-b.px,o.z-b.pz)>9);G.PP.people.forEach(a=>a.on=false);G.PP.people.length=0;"
    json.dump([sh('a','zion',0,3.1,1.55,0,0,1.05,hide=H),sh('b','zion',1.7,1.6,1.6,0,0,1.1,hide=H)],open('/tmp/va.json','w'))
    json.dump([sh('c','safra',0,2.5,1.5,0,0,1.05,hide=H),sh('d','mahane',0,2.4,1.3,0,0,.75,hide=H)],open('/tmp/vb.json','w'))
    json.dump([sh('a','zion',.35,1.05,1.6,0,.1,1.35,hide=H),sh('b','zion',-1.0,1.25,1.4,-1.0,0,1.2,hide=H)],open('/tmp/va.json','w'))
    J="(async()=>{const P=G.PP,C=P.man.clips;for(const id of ['dati3','local5','local4','arab1'])for(const k of ['oud','darb','sit']){const a=P.byId[id];const J=P.man.joints;const bt=a.hi.M.material.uniforms;console.log('NOTE',id,k)}})();"
    json.dump([sh('c','safra',.2,1.2,1.35,.45,0,1.0,hide=H),sh('d','mahane',0,1.3,1.1,0,0,.75,hide=H)],open('/tmp/vb.json','w'))
