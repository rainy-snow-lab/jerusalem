// Обучение 3D-гауссиан на процессоре: плиточный растеризатор, ручные градиенты, Adam, подстройка поз и экспозиции.
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cmath>
#include <vector>
#include <algorithm>
#include <numeric>
#include <chrono>
#include <string>
#include <omp.h>
using namespace std; typedef vector<float> VF;
static const int TS=32; static const float EPS=.30f;
struct Cam{float R[9],t[3],f,cx,cy;}; // R: мир->камера по строкам, Pc=R*p+t
int N,V,W,H; VF P,Q,S,O,C; vector<Cam> cam; vector<unsigned char> img,mask; VF gain; // mask: 0 пропуск,1 снимок,2 небо
struct Adam{VF m,v;float lr;Adam(size_t n,float l):m(n),v(n),lr(l){}};
static inline void step(Adam&a,size_t i,float g,float&x,float lr,float b1c,float b2c){a.m[i]=.9f*a.m[i]+.1f*g;a.v[i]=.999f*a.v[i]+.001f*g*g;x-=lr*(a.m[i]/b1c)/(sqrtf(a.v[i]/b2c+1e-18f));}
struct Pr{float u,v,a,b,c,T[6],x,y,z,o;int x0,x1,y0,y1;bool ok;};
vector<Pr> pr;vector<int> ord;struct Ent{int i;float gu,gv,ga,gb,gc,go,cr,cg,cb;};
vector<vector<Ent>> bin_;VF out,trans;vector<int> stp;
static void project(const Cam&c){
#pragma omp parallel for schedule(static,4096)
 for(int i=0;i<N;i++){Pr&q=pr[i];const float*p=&P[i*3],*R=c.R;q.ok=false;q.z=R[6]*p[0]+R[7]*p[1]+R[8]*p[2]+c.t[2];if(q.z<.25f)continue;q.x=R[0]*p[0]+R[1]*p[1]+R[2]*p[2]+c.t[0];q.y=R[3]*p[0]+R[4]*p[1]+R[5]*p[2]+c.t[1];
  float iz=1/q.z;q.u=c.f*q.x*iz+c.cx;q.v=c.f*q.y*iz+c.cy;if(q.u<-W*.4f||q.u>W*1.4f||q.v<-H*.4f||q.v>H*1.4f)continue;
  float w=Q[i*4],x=Q[i*4+1],y=Q[i*4+2],z=Q[i*4+3],M[9]={1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y),2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x),2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)};float s[3]={expf(S[i*3]),expf(S[i*3+1]),expf(S[i*3+2])};
  for(int k=0;k<3;k++){float a=0,b=0,d=0;for(int j=0;j<3;j++){a+=R[j]*M[j*3+k];b+=R[3+j]*M[j*3+k];d+=R[6+j]*M[j*3+k];}q.T[k]=c.f*iz*(a-q.x*iz*d)*s[k];q.T[3+k]=c.f*iz*(b-q.y*iz*d)*s[k];}
  float A=EPS+q.T[0]*q.T[0]+q.T[1]*q.T[1]+q.T[2]*q.T[2],B=q.T[0]*q.T[3]+q.T[1]*q.T[4]+q.T[2]*q.T[5],D=EPS+q.T[3]*q.T[3]+q.T[4]*q.T[4]+q.T[5]*q.T[5];float det=A*D-B*B;if(det<=1e-9f)continue;q.a=D/det;q.b=-B/det;q.c=A/det;
  float rx=2.8f*sqrtf(A),ry=2.8f*sqrtf(D);if(rx>W*.6f||ry>H*.8f){rx=min(rx,W*.6f);ry=min(ry,H*.8f);}q.x0=max(0,(int)floorf(q.u-rx));q.x1=min(W-1,(int)ceilf(q.u+rx));q.y0=max(0,(int)floorf(q.v-ry));q.y1=min(H-1,(int)ceilf(q.v+ry));if(q.x0>q.x1||q.y0>q.y1)continue;q.o=1/(1+expf(-O[i]));q.ok=true;}
 vector<pair<float,int>> z;z.reserve(N);for(int i=0;i<N;i++)if(pr[i].ok)z.push_back({pr[i].z,i});
 {int T=omp_get_max_threads();size_t n=z.size();vector<size_t> b(T+1);for(int t=0;t<=T;t++)b[t]=n*t/T;
#pragma omp parallel for
  for(int t=0;t<T;t++)sort(z.begin()+b[t],z.begin()+b[t+1]);for(int w=1;w<T;w*=2)
#pragma omp parallel for
   for(int t=0;t<T;t+=2*w)if(t+w<T)inplace_merge(z.begin()+b[t],z.begin()+b[t+w],z.begin()+b[min(T,t+2*w)]);}
 ord.resize(z.size());for(size_t i=0;i<z.size();i++)ord[i]=z[i].second;
 int tw=(W+TS-1)/TS,th=(H+TS-1)/TS;bin_.resize(tw*th);
#pragma omp parallel for schedule(dynamic)
 for(int ty=0;ty<th;ty++){for(int x=0;x<tw;x++)bin_[ty*tw+x].clear();for(int i:ord){Pr&q=pr[i];if(q.y0>=(ty+1)*TS||q.y1<ty*TS)continue;for(int x=q.x0/TS;x<=q.x1/TS;x++)bin_[ty*tw+x].push_back({i});}}
}
static void forward(const float*bg){int tw=(W+TS-1)/TS;
#pragma omp parallel for schedule(dynamic)
 for(int t=0;t<(int)bin_.size();t++){int X0=(t%tw)*TS,Y0=(t/tw)*TS,X1=min(W,X0+TS),Y1=min(H,Y0+TS);for(int y=Y0;y<Y1;y++)for(int x=X0;x<X1;x++){int p=y*W+x;trans[p]=1;stp[p]=-1;out[p*3]=out[p*3+1]=out[p*3+2]=0;}
  int J=(int)bin_[t].size();for(int j=0;j<J;j++){Ent&e=bin_[t][j];const Pr&q=pr[e.i];const float*c=&C[e.i*3];int xa=max(q.x0,X0),xb=min(q.x1+1,X1);for(int y=max(q.y0,Y0);y<min(q.y1+1,Y1);y++){float dy=y+.5f-q.v,k0=q.c*dy*dy,k1=2*q.b*dy;float*T=&trans[y*W],*o=&out[y*W*3];int*sp=&stp[y*W];
#pragma omp simd
    for(int x=xa;x<xb;x++){float dx=x+.5f-q.u,m=q.a*dx*dx+k1*dx+k0;float al=m<8.f?q.o*expf(-.5f*m):0.f;al=al>.985f?.985f:al;bool on=T[x]>.003f;float w=on?T[x]*al:0.f;sp[x]=on?j:sp[x];o[x*3]+=w*c[0];o[x*3+1]+=w*c[1];o[x*3+2]+=w*c[2];T[x]-=w;}}}
  if(bg)for(int y=Y0;y<Y1;y++)for(int x=X0;x<X1;x++){int p=y*W+x;for(int k=0;k<3;k++)out[p*3+k]+=trans[p]*bg[k];}}}
static void backward(const VF&g,const float*bg){int tw=(W+TS-1)/TS;
#pragma omp parallel for schedule(dynamic)
 for(int t=0;t<(int)bin_.size();t++){int X0=(t%tw)*TS,Y0=(t/tw)*TS,X1=min(W,X0+TS),Y1=min(H,Y0+TS);float B0[TS*TS],B1[TS*TS],B2[TS*TS],Tt[TS*TS];for(int y=Y0;y<Y1;y++)for(int x=X0;x<X1;x++){int k=(y-Y0)*TS+x-X0;B0[k]=bg[0];B1[k]=bg[1];B2[k]=bg[2];Tt[k]=trans[y*W+x];}
  auto&L=bin_[t];for(int j=(int)L.size()-1;j>=0;j--){Ent&e=L[j];const Pr&q=pr[e.i];const float*c=&C[e.i*3];int xa=max(q.x0,X0),xb=min(q.x1+1,X1);float gu=0,gv=0,ga=0,gb=0,gc=0,go=0,r0=0,r1=0,r2=0;
   for(int y=max(q.y0,Y0);y<min(q.y1+1,Y1);y++){float dy=y+.5f-q.v,k0=q.c*dy*dy,k1=2*q.b*dy;const float*G=&g[y*W*3];const int*sp=&stp[y*W];int off=(y-Y0)*TS-X0;
#pragma omp simd reduction(+:gu,gv,ga,gb,gc,go,r0,r1,r2)
    for(int x=xa;x<xb;x++){float dx=x+.5f-q.u,m=q.a*dx*dx+k1*dx+k0;int k=off+x;float ex=m<8.f?expf(-.5f*m):0.f,al0=q.o*ex,al=al0>.985f?.985f:al0;float on=j<=sp[x]?1.f:0.f;al*=on;float Ta=Tt[k],Tb=Ta/(1-al);
     float w=Tb*al;r0+=w*G[x*3];r1+=w*G[x*3+1];r2+=w*G[x*3+2];float dA=Tb*(G[x*3]*(c[0]-B0[k])+G[x*3+1]*(c[1]-B1[k])+G[x*3+2]*(c[2]-B2[k]))*on;dA=al0>.985f?(dA>0?dA:0.f):dA;go+=dA*ex;float z=dA*al,ax=q.a*dx+q.b*dy,ay=q.b*dx+q.c*dy;gu+=z*ax;gv+=z*ay;ga+=z*ax*ax*.5f;gb+=z*ax*ay*.5f;gc+=z*ay*ay*.5f;
     B0[k]=al*c[0]+(1-al)*B0[k];B1[k]=al*c[1]+(1-al)*B1[k];B2[k]=al*c[2]+(1-al)*B2[k];Tt[k]=Tb;}}
   e.gu=gu;e.gv=gv;e.ga=ga;e.gb=gb;e.gc=gc;e.go=go;e.cr=r0;e.cg=r1;e.cb=r2;}}}
template<class T>static void rd(FILE*f,T*p,size_t n){if(fread(p,sizeof(T),n,f)!=n){puts("чтение");exit(1);}}
static void savep(const char*n,const VF&o){FILE*f=fopen(n,"wb");fprintf(f,"P6\n%d %d\n255\n",W,H);for(size_t i=0;i<o.size();i++)fputc((int)min(255.f,max(0.f,o[i]*255)),f);fclose(f);}
int main(int c,char**a){ // gs вход выход минут [шагов]
 FILE*f=fopen(a[1],"rb");int h[4];rd(f,h,4);N=h[0];V=h[1];W=h[2];H=h[3];P.resize(N*3);Q.resize(N*4);S.resize(N*3);O.resize(N);C.resize(N*3);rd(f,P.data(),N*3);rd(f,Q.data(),N*4);rd(f,S.data(),N*3);rd(f,O.data(),N);rd(f,C.data(),N*3);cam.resize(V);rd(f,cam.data(),V);img.resize((size_t)V*W*H*3);mask.resize((size_t)V*W*H);rd(f,img.data(),img.size());rd(f,mask.data(),mask.size());fclose(f);
 double mins=atof(a[3]);int CAP=c>5?atoi(a[5]):N;int IT=c>4?atoi(a[4]):100000;pr.resize(N);out.resize(W*H*3);trans.resize(W*H);stp.resize(W*H);gain.assign(V*3,0.f);bool ren=mins<=0;
 Adam aP(N*3,0),aQ(N*3,0),aS(N*3,0),aO(N,0),aC(N*3,0),aG(V*3,0),aM(V*6,0),aF(1,0);vector<int> cnt(V,0);vector<float> S0=S;auto t0=chrono::steady_clock::now();auto el=[&]{return chrono::duration<double>(chrono::steady_clock::now()-t0).count()/60;};
 if(ren){float bg[3]={.75f,.8f,.86f};for(int v=0;v<V;v++){project(cam[v]);forward(bg);savep((string(a[2])+to_string(v)+".ppm").c_str(),out);}return 0;}
 VF g(W*H*3),E(W*H*3),gi;vector<float> gu(N),gv(N),ga(N),gb(N),gc(N),go(N),gr(N*3);vector<int> perm(V);iota(perm.begin(),perm.end(),0);srand(3);double run=0;int rn=0;VF ac(N,0.f);vector<int> tcam(1,0);
 for(int it=0;it<IT;it++){double pg=max(it/(double)IT,el()/mins);if(pg>=1)break;if(it%V==0)random_shuffle(perm.begin(),perm.end());int v=perm[it%V];Cam&K=cam[v];project(K);float bg[3]={rand()%256/255.f,rand()%256/255.f,rand()%256/255.f};forward(bg);
  const unsigned char*I=&img[(size_t)v*W*H*3],*M=&mask[(size_t)v*W*H];float G[3]={expf(gain[v*3]),expf(gain[v*3+1]),expf(gain[v*3+2])};double ls=0;double gg[3]={0,0,0};long cn=0;
#pragma omp parallel for reduction(+:ls,cn)
  for(int p=0;p<W*H;p++)for(int k=0;k<3;k++){float t=M[p]==2?bg[k]:I[p*3+k]/255.f/G[k];E[p*3+k]=M[p]?out[p*3+k]-t:0;if(M[p]==1){ls+=fabsf(E[p*3+k]);cn++;}}
  const float dl=.012f;auto sg=[&](float e){return e/(fabsf(e)+dl);};
#pragma omp parallel for
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){int p=y*W+x;for(int k=0;k<3;k++){int q=p*3+k;float r=sg(E[q])*.6f;float L=1.1f;if(M[p]){if(x+1<W&&M[p+1]==M[p])r+=L*sg(E[q]-E[q+3]);if(x&&M[p-1]==M[p])r+=L*sg(E[q]-E[q-3]);if(y+1<H&&M[p+W]==M[p])r+=L*sg(E[q]-E[q+W*3]);if(y&&M[p-W]==M[p])r+=L*sg(E[q]-E[q-W*3]);}else r=0;g[q]=r;}}
  for(int p=0;p<W*H;p+=3)if(M[p]==1)for(int k=0;k<3;k++)gg[k]+=sg(E[p*3+k])*I[p*3+k]/255.f/G[k];
  backward(g,bg);
#pragma omp parallel for
  for(int i=0;i<N;i++)if(pr[i].ok){gu[i]=gv[i]=ga[i]=gb[i]=gc[i]=go[i]=gr[i*3]=gr[i*3+1]=gr[i*3+2]=0;}
  for(auto&b:bin_)for(auto&e:b){int i=e.i;gu[i]+=e.gu;gv[i]+=e.gv;ga[i]+=e.ga;gb[i]+=e.gb;gc[i]+=e.gc;go[i]+=e.go;gr[i*3]+=e.cr;gr[i*3+1]+=e.cg;gr[i*3+2]+=e.cb;}
  int s=it+1;float b1=1-powf(.9f,min(s,500)),b2=1-powf(.999f,s);float dec=powf(.06f,pg);double cg[6]={0};
#pragma omp parallel for schedule(static,2048) reduction(+:cg[:6])
  for(size_t j=0;j<ord.size();j++){int i=ord[j];Pr&q=pr[i];float iz=1/q.z,jx=K.f*iz;float dx=jx*gu[i],dy=jx*gv[i],dz=-(q.x*dx+q.y*dy)*iz;cg[0]+=dx;cg[1]+=dy;cg[2]+=dz;ac[i]+=sqrtf(gu[i]*gu[i]+gv[i]*gv[i]);cg[3]+=q.y*dz-q.z*dy;cg[4]+=q.z*dx-q.x*dz;cg[5]+=q.x*dy-q.y*dx;
   const float*R=K.R;float lp=.00035f*min(40.f,q.z)*dec;for(int k=0;k<3;k++)step(aP,i*3+k,R[k]*dx+R[3+k]*dy+R[6+k]*dz,P[i*3+k],lp,b1,b2);
   // ковариация: dT=2*GS*T, dM=(JW)^T dT
   float D[6];for(int k=0;k<3;k++){D[k]=2*(ga[i]*q.T[k]+gb[i]*q.T[3+k]);D[3+k]=2*(gb[i]*q.T[k]+gc[i]*q.T[3+k]);}
   float w=Q[i*4],x=Q[i*4+1],y=Q[i*4+2],z=Q[i*4+3],m[9]={1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y),2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x),2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)},sc[3]={expf(S[i*3]),expf(S[i*3+1]),expf(S[i*3+2])};
   // dM в системе гауссианы: U=Rq^T W^T J^T D
   float U[9];for(int l=0;l<3;l++){float A=0,B=0,Z=0;for(int r=0;r<3;r++){A+=R[r]*m[r*3+l];B+=R[3+r]*m[r*3+l];Z+=R[6+r]*m[r*3+l];}float ju=jx*(A-q.x*iz*Z),jv=jx*(B-q.y*iz*Z);for(int k=0;k<3;k++)U[l*3+k]=ju*D[k]+jv*D[3+k];}
   for(int k=0;k<3;k++){float&sx=S[i*3+k];step(aS,i*3+k,U[k*3+k]*sc[k],sx,.006f*dec,b1,b2);sx=min(max(sx,-7.f),S0[i*3+k]+1.1f);}
   float o[3]={(U[7]*sc[1]-U[5]*sc[2]),(U[2]*sc[2]-U[6]*sc[0]),(U[3]*sc[0]-U[1]*sc[1])},d[3]={0,0,0};for(int k=0;k<3;k++)step(aQ,i*3+k,o[k],d[k],.004f*dec,b1,b2);
   {float q0=1,q1=d[0]*.5f,q2=d[1]*.5f,q3=d[2]*.5f,a0=w*q0-x*q1-y*q2-z*q3,a1=w*q1+x*q0+y*q3-z*q2,a2=w*q2-x*q3+y*q0+z*q1,a3=w*q3+x*q2-y*q1+z*q0,n=1/sqrtf(a0*a0+a1*a1+a2*a2+a3*a3);Q[i*4]=a0*n;Q[i*4+1]=a1*n;Q[i*4+2]=a2*n;Q[i*4+3]=a3*n;}
   step(aO,i,go[i]*q.o*(1-q.o)+.35f*q.o*(1-q.o)*(pg<.7),O[i],.03f,b1,b2);O[i]=min(O[i],6.f);for(int k=0;k<3;k++){step(aC,i*3+k,gr[i*3+k],C[i*3+k],.004f*(.3f+.7f*dec),b1,b2);C[i*3+k]=min(1.f,max(0.f,C[i*3+k]));}}
  // поза и экспозиция кадра
  {cnt[v]++;float c1=1-powf(.9f,cnt[v]),c2=1-powf(.999f,cnt[v]);float d[6]={0};for(int k=0;k<6;k++)step(aM,v*6+k,cg[k],d[k],(k<3?.0035f:.00035f)*dec,c1,c2);float*R=K.R,n[9];float wx=d[3],wy=d[4],wz=d[5];for(int k=0;k<3;k++){n[k]=R[k]-wz*R[3+k]+wy*R[6+k];n[3+k]=R[3+k]+wz*R[k]-wx*R[6+k];n[6+k]=R[6+k]-wy*R[k]+wx*R[3+k];}float t[3]={K.t[0]-wz*K.t[1]+wy*K.t[2]+d[0],K.t[1]+wz*K.t[0]-wx*K.t[2]+d[1],K.t[2]-wy*K.t[0]+wx*K.t[1]+d[2]};
   auto nr=[&](float*q){float l=1/sqrtf(q[0]*q[0]+q[1]*q[1]+q[2]*q[2]);q[0]*=l;q[1]*=l;q[2]*=l;};nr(n);float dd=n[0]*n[3]+n[1]*n[4]+n[2]*n[5];for(int k=0;k<3;k++)n[3+k]-=dd*n[k];nr(n+3);n[6]=n[1]*n[5]-n[2]*n[4];n[7]=n[2]*n[3]-n[0]*n[5];n[8]=n[0]*n[4]-n[1]*n[3];memcpy(R,n,36);memcpy(K.t,t,12);
   for(int k=0;k<3;k++)step(aG,v*3+k,(float)gg[k],gain[v*3+k],.002f,c1,c2);float mm[3]={0,0,0};for(int j=0;j<V;j++)for(int k=0;k<3;k++)mm[k]+=gain[j*3+k]/V;for(int j=0;j<V;j++)for(int k=0;k<3;k++)gain[j*3+k]-=mm[k];}
  if((it+1)%250==0&&pg<.72){ // перенос прозрачных и рост: делим те, что сильнее всего тянет
   vector<int> dead;for(int i=0;i<N;i++)if(O[i]<-3.2f)dead.push_back(i);int grow=min(CAP-N,(int)(CAP*.07f));if(grow>0){int n0=N;N+=grow;P.resize(N*3);Q.resize(N*4);S.resize(N*3);O.resize(N);C.resize(N*3);S0.resize(N*3);ac.resize(N,0.f);pr.resize(N);for(auto*x:{&gu,&gv,&ga,&gb,&gc,&go})x->resize(N);gr.resize(N*3);for(auto*x:{&aP,&aQ,&aS,&aC}){x->m.resize(N*3);x->v.resize(N*3);}aO.m.resize(N);aO.v.resize(N);for(int i=n0;i<N;i++){dead.push_back(i);O[i]=-9;ac[i]=0;}}
   int k=min((int)dead.size(),N/8);vector<int> id(N);iota(id.begin(),id.end(),0);auto sc=[&](int i){return O[i]<-1.5f?0.f:ac[i];};nth_element(id.begin(),id.begin()+k,id.end(),[&](int x,int y){return sc(x)>sc(y);});int mv=0;
   for(int j=0;j<k;j++){int s=id[j],d=dead[j];if(sc(s)<=0||s==d)continue;mv++;int ax=0;for(int q=1;q<3;q++)if(S[s*3+q]>S[s*3+ax])ax=q;float w=Q[s*4],x=Q[s*4+1],y=Q[s*4+2],z=Q[s*4+3],m[9]={1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y),2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x),2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)},h=expf(S[s*3+ax])*.7f;S[s*3+ax]-=.55f;for(int q=0;q<3;q++){float v=m[q*3+ax]*h;P[d*3+q]=P[s*3+q]+v;P[s*3+q]-=v;S[d*3+q]=S[s*3+q];S0[d*3+q]=S0[s*3+q];C[d*3+q]=C[s*3+q];for(auto*A:{&aP,&aQ,&aS,&aC}){A->m[d*3+q]=0;A->v[d*3+q]=A->v[s*3+q];}}memcpy(&Q[d*4],&Q[s*4],16);O[d]=O[s];aO.m[d]=0;aO.v[d]=aO.v[s];}
   fill(ac.begin(),ac.end(),0.f);printf("  перенос %d, всего %d\n",mv,N);}
  run+=ls/max(1L,cn);rn++;if((it+1)%200==0){printf("%d  L1 %.4f  %.1f мин  видно %zu\n",it+1,run/rn,el(),ord.size());fflush(stdout);run=0;rn=0;}
 }
 f=fopen(a[2],"wb");h[0]=N;fwrite(h,4,4,f);fwrite(P.data(),4,N*3,f);fwrite(Q.data(),4,N*4,f);fwrite(S.data(),4,N*3,f);fwrite(O.data(),4,N,f);fwrite(C.data(),4,N*3,f);fwrite(cam.data(),sizeof(Cam),V,f);fwrite(gain.data(),4,V*3,f);fclose(f);
}
