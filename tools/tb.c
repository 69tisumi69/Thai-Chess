#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
typedef unsigned char u8;
int nm[3][64],mv[3][64][9],kn,kmv[64][8],knm[64];
static u8 *W,*B; // plies to mate; 0=unknown
#define ID(k,a,b,e) (((k)<<18)|((a)<<12)|((b)<<6)|(e))
int near1(int a,int b){int r=abs((a>>3)-(b>>3)),f=abs((a&7)-(b&7));return (r>f?r:f);}
int T[2];
u8 at[3][64][64];
int att(int k,int a,int b,int s){ if(near1(k,s)==1)return 1; if(a>=0&&at[T[0]][a][s])return 1; if(b>=0&&at[T[1]][b][s])return 1; return 0;}
int main(int c,char**v){
 int D[3][8][2]={{{1,1},{1,-1},{-1,1},{-1,-1}},{{1,1},{1,-1},{-1,1},{-1,-1},{1,0}},{{2,1},{2,-1},{-2,1},{-2,-1},{1,2},{1,-2},{-1,2},{-1,-2}}};int N[3]={4,5,8};
 for(int t=0;t<3;t++)for(int s=0;s<64;s++)for(int i=0;i<N[t];i++){int r=(s>>3)+D[t][i][0],f=(s&7)+D[t][i][1];if(r>=0&&r<8&&f>=0&&f<8){mv[t][s][nm[t][s]++]=r*8+f;at[t][s][r*8+f]=1;}}
 for(int s=0;s<64;s++)for(int e=0;e<64;e++)if(near1(s,e)==1)kmv[s][knm[s]++]=e;
 T[0]=strchr("MSN",v[1][0])-"MSN";T[0]=v[1][0]=='M'?0:v[1][0]=='S'?1:2;T[1]=v[1][1]=='M'?0:v[1][1]=='S'?1:2;
 W=calloc(1<<24,1);B=calloc(1<<24,1); // B: 255 illegal
 long tot=0,win=0;int last=0;
 #define EACH for(int k=0;k<64;k++)for(int a=0;a<64;a++)if(a!=k)for(int b=0;b<64;b++)if(b!=k&&b!=a)for(int e=0;e<64;e++)if(e!=k&&e!=a&&e!=b&&near1(k,e)>1)
 for(int d=1;d<250;d++){long ch=0;
  if(d&1){ EACH{int i=ID(k,a,b,e);if(B[i])continue; // black to move lost at d (1=mated now)
    int ok=1,any=0;for(int j=0;j<knm[e];j++){int t=kmv[e][j];if(near1(k,t)<=1)continue;
      // remove black king is a leaper so no xray
      if(t==a){ if(!att(k,-1,b,t)){ok=0;break;}continue;} if(t==b){ if(!att(k,a,-1,t)){ok=0;break;}continue;}
      if(att(k,a,b,t))continue; any=1; u8 w=W[ID(k,a,b,t)]; if(!w||w>=d){ok=0;break;}}
    if(!ok)continue; if(!any&&!att(k,a,b,e))continue; if(!any&&d>1)continue; if(any&&d==1)continue; B[i]=d;ch++;}
  }else{ EACH{int i=ID(k,a,b,e);if(W[i])continue; if(at[T[0]][a][e]||at[T[1]][b][e]){W[i]=255;continue;}
    int f=0;for(int j=0;j<knm[k]&&!f;j++){int t=kmv[k][j];if(t==a||t==b||near1(t,e)<=1)continue;f=B[ID(t,a,b,e)]==d-1;}
    for(int j=0;j<nm[T[0]][a]&&!f;j++){int t=mv[T[0]][a][j];if(t==k||t==b||t==e)continue;f=B[ID(k,t,b,e)]==d-1;}
    for(int j=0;j<nm[T[1]][b]&&!f;j++){int t=mv[T[1]][b][j];if(t==k||t==a||t==e)continue;f=B[ID(k,a,t,e)]==d-1;}
    if(f){W[i]=d;ch++;}}}
  if(ch)last=d; else if(d>last+2)break;}
 // stats + regression: cost ~ tab[par][e] + slopes
 double S[2][64]={0},C[2][64]={0};static double dd[4][8],dc[4][8];long over=0;int lim=(v[2]?atoi(v[2]):64)-4;
 EACH{int i=ID(k,a,b,e);if(W[i]==255)continue;tot++;if(!W[i])continue;win++;if(W[i]>2*lim)over++;
  int p=T[1]==0?(((b>>3)+b)&1):0;S[p][e]+=W[i];C[p][e]++;dd[0][near1(k,e)]+=W[i];dc[0][near1(k,e)]++;dd[1][near1(a,e)]+=W[i];dc[1][near1(a,e)]++;dd[2][near1(b,e)]+=W[i];dc[2][near1(b,e)]++;}
 printf("%s win%% %.1f maxplies %d wins over count limit %.2f%%\n",v[1],100.*win/tot,last,100.*over/win);
 for(int p=0;p<(T[1]==0?2:1);p++){printf("par%d\n",p);for(int r=7;r>=0;r--){for(int f=0;f<8;f++)printf("%4.0f",S[p][r*8+f]/fmax(1,C[p][r*8+f]));puts("");}}
 for(int x=0;x<3;x++){for(int q=1;q<8;q++)printf("%5.1f",dd[x][q]/fmax(1,dc[x][q]));puts("");}
}
