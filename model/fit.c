// Penalised multinomial ball model. usage: fit data.bin theta_init|- out.bin iters emrounds
// data.bin: int32 N,F,P,K,G ; int32 grp[P] ; int32 X[N*F] ; uint8 y[N] ; float w[N] ; float lam[G*K]
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <pthread.h>
static int N,F,P,K,G,*grp,*X;static unsigned char*y;static float*w,*lam;
#define NT 2
typedef struct{int a,b;double f;float*th;double*g;double*h;}J;
static void*run(void*v){J*j=v;double f=0;for(int i=j->a;i<j->b;i++){float s[8]={0};int*x=X+(long)i*F;
 for(int q=0;q<F;q++){if(x[q]<0)continue;float*t=j->th+(long)x[q]*K;for(int k=0;k<K;k++)s[k]+=t[k];}
 float e[8],Z=1;for(int k=0;k<K;k++){e[k]=expf(s[k]);Z+=e[k];}
 float wi=w[i],iz=1/Z;f-=wi*((y[i]?s[y[i]-1]:0)-logf(Z));
 float r[8];for(int k=0;k<K;k++){e[k]*=iz;r[k]=wi*(e[k]-(y[i]==k+1));}
 for(int q=0;q<F;q++){if(x[q]<0)continue;double*t=j->g+(long)x[q]*K;for(int k=0;k<K;k++)t[k]+=r[k];}
 if(j->h)for(int q=0;q<F;q++){if(x[q]<0)continue;double*t=j->h+(long)x[q]*K;for(int k=0;k<K;k++)t[k]+=wi*e[k]*(1-e[k]);}
 }j->f=f;return 0;}
static double *G1[NT],*H1[NT];
static double eval(float*th,double*g,double*h){long D=(long)P*K;pthread_t t[NT];J j[NT];
 for(int a=0;a<NT;a++){memset(G1[a],0,D*8);if(h)memset(H1[a],0,D*8);j[a]=(J){(long)N*a/NT,(long)N*(a+1)/NT,0,th,G1[a],h?H1[a]:0};pthread_create(t+a,0,run,j+a);}
 double f=0;for(int a=0;a<NT;a++){pthread_join(t[a],0);f+=j[a].f;}
 for(long i=0;i<D;i++){double l=lam[grp[i/K]*K+i%K];g[i]=l*th[i];f+=.5*l*th[i]*th[i];for(int a=0;a<NT;a++)g[i]+=G1[a][i];if(h){h[i]=0;for(int a=0;a<NT;a++)h[i]+=H1[a][i];}}
 return f;}
int main(int c,char**v){FILE*f=fopen(v[1],"rb");int hd[5];fread(hd,4,5,f);N=hd[0];F=hd[1];P=hd[2];K=hd[3];G=hd[4];
 grp=malloc(4L*P);X=malloc(4L*N*F);y=malloc(N);w=malloc(4L*N);lam=malloc(4L*G*K);
 fread(grp,4,P,f);fread(X,4,(long)N*F,f);fread(y,1,N,f);fread(w,4,N,f);fread(lam,4,G*K,f);fclose(f);
 long D=(long)P*K;for(int a=0;a<NT;a++){G1[a]=malloc(D*8);H1[a]=malloc(D*8);}
 float*th=calloc(D,4),*tn=malloc(D*4);if(v[2][0]!='-'){f=fopen(v[2],"rb");if(f){fread(th,4,D,f);fclose(f);}}
 double*g=malloc(D*8),*gn=malloc(D*8),*h=malloc(D*8),*d=malloc(D*8);int it=atoi(v[4]),em=atoi(v[5]);
 enum{M=8};double*S[M],*Y[M],rho[M];for(int i=0;i<M;i++){S[i]=malloc(D*8);Y[i]=malloc(D*8);}
 for(int e=0;e<=em;e++){
  double fx=eval(th,g,h);int n=0;double f0=fx;
  int kk;for(kk=0;kk<it;kk++){
   for(long i=0;i<D;i++)d[i]=g[i];double al[M];int m=n<M?n:M;
   for(int q=n-1;q>=n-m;q--){int z=q%M;double a=0;for(long i=0;i<D;i++)a+=S[z][i]*d[i];a*=rho[z];al[z]=a;for(long i=0;i<D;i++)d[i]-=a*Y[z][i];}
   for(long i=0;i<D;i++)d[i]/=(h[i]+lam[grp[i/K]*K+i%K])*(n?1:3);
   for(int q=n-m;q<n;q++){int z=q%M;double b=0;for(long i=0;i<D;i++)b+=Y[z][i]*d[i];b*=rho[z];for(long i=0;i<D;i++)d[i]+=S[z][i]*(al[z]-b);}
   double gd=0;for(long i=0;i<D;i++)gd+=g[i]*d[i];double st=1,fn;int ok=0;
   for(int ls=0;ls<12;ls++){for(long i=0;i<D;i++)tn[i]=th[i]-st*d[i];fn=eval(tn,gn,0);if(fn<=fx-1e-4*st*gd){ok=1;break;}st*=.4;}
   if(!ok)break;int z=n%M;double sy=0;for(long i=0;i<D;i++){S[z][i]=tn[i]-th[i];Y[z][i]=gn[i]-g[i];sy+=S[z][i]*Y[z][i];}
   if(sy>1e-12){rho[z]=1/sy;n++;}float*t=th;th=tn;tn=t;double*u=g;g=gn;gn=u;double df=fx-fn;fx=fn;if(df<fx*2e-7)break;}
  eval(th,g,h);printf("em %d it %d f %.1f -> %.1f\n",e,kk,f0,fx);
  if(e<em){for(int q=0;q<G;q++)for(int k=0;k<K;k++){double s=0;long n=0;for(int p=0;p<P;p++)if(grp[p]==q&&h[(long)p*K+k]>1e-3){long i=(long)p*K+k;s+=th[i]*(double)th[i]+1/(h[i]+lam[q*K+k]);n++;}
    if(n>3){double l=n/s;if(l<.5)l=.5;if(l>3000)l=3000;lam[q*K+k]=l;}}}
 }
 f=fopen(v[3],"wb");fwrite(th,4,D,f);float*hf=malloc(D*4);for(long i=0;i<D;i++)hf[i]=h[i];fwrite(hf,4,D,f);fwrite(lam,4,G*K,f);fclose(f);return 0;}
