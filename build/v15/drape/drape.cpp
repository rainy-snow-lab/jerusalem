// расчёт укладки талита 1,8 на 1,3 м на фигуру: частицы, связи, трение о тело, столкновения ткани с собой
#include <bits/stdc++.h>
using namespace std;struct V{float x,y,z;};
V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};}V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};}V operator*(V a,float s){return{a.x*s,a.y*s,a.z*s};}
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}float len(V a){return sqrtf(dot(a,a));}V cr(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
const int GX=128,GY=164,GZ=128;const float H=.0125f;vector<float>F;
float sdf(V p){float x=(p.x+.8f)/H,y=p.y/H,z=(p.z+.8f)/H;x=min(max(x,0.f),GX-1.01f);y=min(max(y,0.f),GY-1.01f);z=min(max(z,0.f),GZ-1.01f);int i=x,j=y,k=z;x-=i;y-=j;z-=k;auto f=[&](int a,int b,int c){return F[((i+a)*GY+j+b)*GZ+k+c];};
 auto l=[](float a,float b,float t){return a+(b-a)*t;};return l(l(l(f(0,0,0),f(0,0,1),z),l(f(0,1,0),f(0,1,1),z),y),l(l(f(1,0,0),f(1,0,1),z),l(f(1,1,0),f(1,1,1),z),y),x);}
V grad(V p){const float e=.008f;V g{sdf({p.x+e,p.y,p.z})-sdf({p.x-e,p.y,p.z}),sdf({p.x,p.y+e,p.z})-sdf({p.x,p.y-e,p.z}),sdf({p.x,p.y,p.z+e})-sdf({p.x,p.y,p.z-e})};float l=len(g)+1e-6f;return g*(1/l);}
int main(int c,char**v){string id=v[1];float T=c>2?atof(v[2]):5;const int NU=121;const float S=.015f;ifstream m(id+".txt");int mode;V fh,nk,hd;m>>mode;const int NV=mode?72:88;m>>fh.x>>fh.y>>fh.z>>nk.x>>nk.y>>nk.z>>hd.x>>hd.y>>hd.z;
 F.resize(GX*GY*GZ);ifstream(id+".sdf",ios::binary).read((char*)F.data(),F.size()*4);int N=NU*NV;vector<V>p(N),q,vel(N,V{0,0,0});vector<V>tg(N);vector<float>pw(N,0),pe(N,0);
 mt19937 r(3);uniform_real_distribution<float>U(-1,1);
 for(int j=0;j<NV;j++)for(int i=0;i<NU;i++){float u=(i-(NU-1)/2)*S,d=j*S,a=fabs(u),s=u<0?-1:1;V x;
  if(mode==0){float g=min(1.f,d/.35f);x={u*(1-.16f*g)+fh.x*(1-min(1.f,d/.2f))+hd.x*min(1.f,d/.2f),1.87f+.004f*U(r)+g*.034f*sinf(u*31.f+1.2f*sinf(d*2.5f)),fh.z-d};if(j<2&&a<.05){tg[j*NU+i]={u+fh.x,fh.y+.028f-.012f*a/.05f,fh.z-.012f-d};pw[j*NU+i]=1;pe[j*NU+i]=1e9;}}
  else{ // край вокруг шеи: сзади за шеей, по бокам через плечи на грудь
   float R=.085f,L=R*1.45f;V e,D;if(a<L){float t=a/R;e={s*R*sinf(t),nk.y+.045f-.02f*t,nk.z+.0f-R*cosf(t)};D={s*sinf(t),0,-cosf(t)};}else{float t=L/R,b=a-L;e={s*(R*sinf(t)-.10f*min(b,.25f)),nk.y+.016f+.02f,nk.z-R*cosf(t)+b};D={s*1.f,0,-.1f};float l=len(D);D=D*(1/l);}
   x=e+D*d;x.y+=.03f+.003f*U(r)+.10f*min(d,.3f)+min(1.f,d/.3f)*.045f*sinf(u*29.f+1.5f*sinf(d*3.f));if(j<2&&a<.36f){V g=e;if(a>L){float b=a-L;g={s*(R*sinf(L/R)-.12f*b),nk.y+.02f-.75f*b,nk.z-R*cosf(L/R)+min(b,.13f)*1.f};for(int k=0;k<40;k++){float f=sdf(g);if(f<.012f)g=g+grad(g)*(.013f-f);}}tg[j*NU+i]=g+V{0,-.002f*j,0};pw[j*NU+i]=.2f;pe[j*NU+i]=1e9;}}
  p[j*NU+i]=x;}
 struct C{int a,b;float l,k;};vector<C>cs;auto add=[&](int i,int j,int di,int dj,float k){int x=i+di,y=j+dj;if(x<0||y<0||x>=NU||y>=NV)return;cs.push_back({j*NU+i,y*NU+x,S*sqrtf(di*di+dj*dj),k});};
 for(int par=0;par<2;par++)for(int j=0;j<NV;j++)for(int i=0;i<NU;i++){if((i+j)%2!=par)continue;add(i,j,1,0,1);add(i,j,0,1,1);add(i,j,1,1,.35);add(i,j,-1,1,.35);add(i,j,2,0,.10);add(i,j,0,2,.10);add(i,j,5,0,.012);add(i,j,0,5,.012);}
 const int sub=14;const float dt=1/60.f/sub;int st=T*60*sub;const float th=.012f,sc=.011f;q=p;
 for(int s=0;s<st;s++){float t=s*dt;for(int i=0;i<N;i++){vel[i].y-=9.8f*dt;vel[i]=vel[i]*(1-1.6f*dt);float l=len(vel[i]);if(l>3)vel[i]=vel[i]*(3/l);q[i]=p[i];p[i]=p[i]+vel[i]*dt;}
  auto con=[&](const C&k){V d=p[k.b]-p[k.a];float l=len(d)+1e-9f,e=(l-k.l);if(k.k<.2f&&e>0)return;float f=.5f*k.k*e/l;p[k.a]=p[k.a]+d*f;p[k.b]=p[k.b]-d*f;};
  if(s&1)for(auto&k:cs)con(k);else for(int i=cs.size()-1;i>=0;i--)con(cs[i]);
  if(s%4==0){unordered_map<long,vector<int>>M;M.reserve(N*2);auto K=[&](int a,int b,int c){return(long)(a+500)*4000000+(b+500)*2000L+c+500;};for(int i=0;i<N;i++)M[K(floor(p[i].x/sc),floor(p[i].y/sc),floor(p[i].z/sc))].push_back(i);
   for(int i=0;i<N;i++){int a=floor(p[i].x/sc),b=floor(p[i].y/sc),e=floor(p[i].z/sc);for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){auto it=M.find(K(a+x,b+y,e+z));if(it==M.end())continue;for(int j:it->second){if(j<=i)continue;if(abs(i%NU-j%NU)<2&&abs(i/NU-j/NU)<2)continue;V d=p[j]-p[i];float l=len(d);if(l<sc&&l>1e-6f){float f=.5f*(sc-l)/l;p[i]=p[i]-d*f;p[j]=p[j]+d*f;V vi=p[i]-q[i],vj=p[j]-q[j],a=(vi+vj)*.5f;p[i]=q[i]+vi*.7f+a*.3f;p[j]=q[j]+vj*.7f+a*.3f;}}}}}
  for(int i=0;i<N;i++){float f=sdf(p[i]);if(f<th){V n=grad(p[i]);p[i]=p[i]+n*(th-f);V d=p[i]-q[i];V tn=d-n*dot(d,n);float l=len(tn),mx=(mode==0&&p[i].y>1.5f?1.6f:.55f)*(th-f)+.00002f;p[i]=p[i]-tn*(l<mx?1.f:mx/l);}
   if(pw[i]>0&&t<pe[i]){float k=min(1.f,pw[i]);if(mode==0)k=t<.4f?.02f:.2f;else k=t<.5f?.03f:.2f;p[i]=p[i]+(tg[i]-p[i])*k;}
   if(mode==0){int a=abs(i%NU-(NU-1)/2),j=i/NU;if(a<5&&j<22){float w=min(1.f,j*S/.2f),tx=(i%NU-(NU-1)/2)*S+fh.x*(1-w)+hd.x*w;p[i].x+=(tx-p[i].x)*.05f;}}
   if(p[i].y<.02f)p[i].y=.02f;vel[i]=(p[i]-q[i])*(1/dt);if(t>T-.8f)vel[i]=vel[i]*.995f;}
 }
 vector<V>n(N,V{0,0,0});for(int j=0;j<NV;j++)for(int i=0;i<NU;i++){V a=p[j*NU+max(0,i-1)],b=p[j*NU+min(NU-1,i+1)],e=p[max(0,j-1)*NU+i],f=p[min(NV-1,j+1)*NU+i];V k=cr(b-a,e-f);float l=len(k)+1e-9f;n[j*NU+i]=k*(1/l);}
 double str=0;for(auto&k:cs)if(k.k==1)str=max(str,(double)len(p[k.a]-p[k.b])/k.l);float mv=0;for(auto&a:vel)mv=max(mv,len(a));fprintf(stderr,"%s stretch %.3f vmax %.3f\n",id.c_str(),str,mv);
 // сетка вывода: каждая вторая по ширине и каждая третья по длине внизу не нужна, берём шаг 2 и 87->44
 ofstream o(id+"_cloth.json");int nu=(NU+1)/2,nv=(NV+1)/2;o<<setprecision(4)<<fixed<<"{\"nu\":"<<nu<<",\"nv\":"<<nv<<",\"p\":[";bool z=0;for(int j=0;j<nv;j++)for(int i=0;i<nu;i++){V a=p[min(NV-1,j*2)*NU+i*2];o<<(z?",":"")<<a.x<<","<<a.y<<","<<a.z;z=1;}o<<"],\"n\":[";z=0;for(int j=0;j<nv;j++)for(int i=0;i<nu;i++){V a=n[min(NV-1,j*2)*NU+i*2];o<<(z?",":"")<<a.x<<","<<a.y<<","<<a.z;z=1;}o<<"]}";}
