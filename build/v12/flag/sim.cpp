// Ткань флага: XPBD с мелким шагом, ветер по треугольникам, самопересечения. Записывает позиции 60 с по 20 кадров/с.
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <algorithm>
#include <unordered_map>
using namespace std; struct V{float x,y,z;V operator+(V b)const{return{x+b.x,y+b.y,z+b.z};}V operator-(V b)const{return{x-b.x,y-b.y,z-b.z};}V operator*(float k)const{return{x*k,y*k,z*k};}};
static float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static V cr(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
int main(int c,char**v){ int mode=atoi(v[1]);float secs=atof(v[2]);const int NX=65,NY=49,N=NX*NY;float H=mode?1.1f:1.8f,W=H*1.375f,dx=W/(NX-1);const float dt=1/2400.f,TH=.72f*dx;float m=.115f*W*H/N,w0=1/m;
 vector<V>p(N),q(N),u(N),F(N);vector<float>w(N,w0);auto I=[&](int i,int j){return j*NX+i;}; // j=0 низ
 const float A=.80f;V pd={sinf(A),cosf(A),0},fd={cosf(A),-sinf(A),0};
 for(int j=0;j<NY;j++)for(int i=0;i<NX;i++){float a=i*dx,b=j*H/(NY-1);V r;if(mode){r=pd*(.42f*H+b)+fd*a;}else r={a,b-H/2,0};r.z+=.01f*sinf(i*.31f+j*.2f)*i/NX;p[I(i,j)]=r;}
 vector<V>hoist(NY);for(int j=0;j<NY;j++)hoist[j]=p[I(0,j)];
 struct C{int a,b;float l,al;};vector<C>cs;auto add=[&](int i,int j,int k,int l,float comp,float sl=1){if(k<0||l<0||k>=NX||l>=NY)return;V d=p[I(i,j)]-p[I(k,l)];float gx=(i-k)*dx,gy=(j-l)*H/(NY-1);cs.push_back({I(i,j),I(k,l),sqrtf(gx*gx+gy*gy)*sl,comp/(dt*dt)});};
 // цветные группы не нужны: последовательный Гаусс — Зейдель
 float kb=mode?.16f:.3f;for(int j=0;j<NY;j++)for(int i=0;i<NX;i++){add(i,j,i+1,j,1e-5f);add(i,j,i,j+1,1e-5f);add(i,j,i+1,j+1,1.2e-3f);add(i,j,i+1,j-1,1.2e-3f);float hem=(j==0||j==NY-1||i==NX-1)?4.f:1.f;add(i,j,i+2,j,1/(kb*hem));add(i,j,i,j+2,1/(kb*hem));}
 // полотнище держится за два карабина и шнур в подгибе
 for(int j=0;j<NY;j++){bool pin=mode?true:(j==0||j==NY-1);if(pin)w[I(0,j)]=0;else w[I(0,j)]=w0*.25f;}
 float t=0;int out=0,SS=120;FILE*f=fopen(v[3],"wb");long steps=(long)(secs/dt);V U;
 for(long s=0;s<steps;s++,t+=dt){
  if(s%4==0){ float g=6.2832f*t/12.f;float sp=mode?1.15f+.75f*sinf(g)+.45f*sinf(2*g+1.3f):4.1f+1.3f*sinf(g)+.6f*sinf(2*g+1.f)+.4f*sinf(5*g);float ya=mode?1.15f*sinf(g*1.f+.7f)+.4f*sinf(3*g):.16f*sinf(g+2.f)+.08f*sinf(3*g);
   for(auto&z:F)z={0,0,0};float tr=mode?.35f:.20f;
   auto tri=[&](int a,int b,int c0){V x=(p[a]+p[b]+p[c0])*(1/3.f),ve=(u[a]+u[b]+u[c0])*(1/3.f);float X=x.x-sp*t*.75f;V wi={sp*cosf(ya),0,sp*sinf(ya)};wi.z+=sp*tr*(sinf(X*3.1f+x.y*1.3f)+.7f*sinf(X*5.3f-x.y*2.1f+t*1.1f)+.4f*sinf(X*9.1f+x.y*3.7f+2.f));wi.y+=sp*tr*.45f*sinf(X*2.7f+x.z*2.f+1.f+t*.6f);wi.x+=sp*tr*.4f*sinf(X*2.1f+x.y*2.4f+2.f);
     V r=wi-ve,n=cr(p[b]-p[a],p[c0]-p[a]);float ar=sqrtf(dot(n,n))+1e-9f;n=n*(1/ar);ar*=.5f;float vn=dot(r,n),l=sqrtf(dot(r,r));V fo=n*(.6f*ar*vn*(.35f*l+fabsf(vn))*1.5f)+(r-n*vn)*(.6f*ar*l*.03f);fo=fo*(1/3.f);F[a]=F[a]+fo;F[b]=F[b]+fo;F[c0]=F[c0]+fo;};
   for(int j=0;j<NY-1;j++)for(int i=0;i<NX-1;i++){tri(I(i,j),I(i+1,j),I(i+1,j+1));tri(I(i,j),I(i+1,j+1),I(i,j+1));} }
  for(int i=0;i<N;i++){q[i]=p[i];if(w[i]==0)continue;V a=F[i]*w0;a.y-=9.8f;u[i]=(u[i]+a*dt)*(1-.25f*dt);p[i]=p[i]+u[i]*dt;}
  for(auto&k:cs){float wa=w[k.a],wb=w[k.b];if(wa+wb==0)continue;V d=p[k.a]-p[k.b];float l=sqrtf(dot(d,d))+1e-9f,e=l-k.l;V g=d*(e/(l*(wa+wb+k.al)));p[k.a]=p[k.a]-g*wa;p[k.b]=p[k.b]+g*wb;}
  if(s%6==0){ // толщина ткани: складки не проходят друг сквозь друга
   static vector<int>head(1<<15),nx;nx.assign(N,-1);fill(head.begin(),head.end(),-1);auto hs=[&](int a,int b,int c0){return((a*73856093)^(b*19349663)^(c0*83492791))&32767;};float ih=1/TH;
   for(int i=0;i<N;i++){int a=floorf(p[i].x*ih),b=floorf(p[i].y*ih),d=floorf(p[i].z*ih);for(int A1=-1;A1<2;A1++)for(int B=-1;B<2;B++)for(int D=-1;D<2;D++)for(int k=head[hs(a+A1,b+B,d+D)];k>=0;k=nx[k]){if(abs(k%NX-i%NX)<3&&abs(k/NX-i/NX)<3)continue;V e=p[i]-p[k];float l=dot(e,e);if(l>=TH*TH||l<1e-12f)continue;l=sqrtf(l);float ws=w[i]+w[k];if(ws==0)continue;V g=e*((TH-l)/l/ws*.6f);p[i]=p[i]+g*w[i];p[k]=p[k]-g*w[k];V rv=((p[i]-q[i])-(p[k]-q[k]))*.12f;if(w[i])p[i]=p[i]-rv;if(w[k])p[k]=p[k]+rv;}int h=hs(a,b,d);nx[i]=head[h];head[h]=i;} }
  for(int i=0;i<N;i++){if(w[i]==0)continue;if(mode){if(p[i].x<.07f)p[i].x=.07f;}else{float r=sqrtf((p[i].x+.05f)*(p[i].x+.05f)+p[i].z*p[i].z);if(r<.05f){float k=.05f/(r+1e-6f);p[i].x=(p[i].x+.05f)*k-.05f;p[i].z*=k;}}u[i]=(p[i]-q[i])*(1/dt);}
  if(s%SS==0){vector<float>o;for(int i=0;i<N;i++){o.push_back(p[i].x/H);o.push_back(p[i].y/H);o.push_back(p[i].z/H);}fwrite(o.data(),4,o.size(),f);}
 } fclose(f);}
