// Small offline PBF extractor: industrial/commercial land-use closed ways in Martin.
#include <fstream>
#include <iostream>
#include <string>
#include <string_view>
#include <vector>
#include <unordered_map>
#include <cmath>
#include <cstdint>
#include <zlib.h>
using namespace std; using SV=string_view; using I=int64_t;
struct R{SV s;size_t p=0;uint64_t v(){uint64_t a=0;int b=0;while(p<s.size()){unsigned char c=s[p++];a|=uint64_t(c&127)<<b;if(!(c&128))break;b+=7;}return a;} SV bytes(){auto n=v();auto r=s.substr(p,n);p+=n;return r;} bool next(int &f,int &w,uint64_t &n,SV &a){if(p>=s.size())return false;auto t=v();f=t>>3;w=t&7;if(w==0)n=v();else if(w==2)a=bytes();else if(w==1)p+=8;else if(w==5)p+=4;else return false;return true;}};
I zz(uint64_t a){return (a>>1)^-I(a&1);}
struct P{double x,z;};unordered_map<I,P> nodes;int total=0;
void block(SV b){R r{b};int f,w;uint64_t n;SV a;vector<SV> groups,st;I gran=100,lat0=0,lon0=0;
 while(r.next(f,w,n,a)){if(f==1){R q{a};int k,l;uint64_t v;SV c;while(q.next(k,l,v,c))if(k==1)st.push_back(c);}else if(f==2)groups.push_back(a);else if(f==17)gran=n;else if(f==19)lat0=n;else if(f==20)lon0=n;}
 auto store=[&](I id,I la,I lo){double lat=(lat0+gran*la)*1e-9,lon=(lon0+gran*lo)*1e-9;if(lat>=48.992&&lat<=49.148&&lon>=18.845&&lon<=19.012)nodes[id]={(lon-18.923)*111320*cos(49.065*3.141592653589793/180),(49.065-lat)*111132};};
 for(auto gr:groups){R q{gr};int k,l;uint64_t v;SV c;while(q.next(k,l,v,c)){
 if(k==2){R d{c};int j,t;uint64_t u;SV x,ids,las,los;while(d.next(j,t,u,x)){if(j==1)ids=x;else if(j==8)las=x;else if(j==9)los=x;}R i{ids},la{las},lo{los};I id=0,lat=0,lon=0;while(i.p<i.s.size()&&la.p<la.s.size()&&lo.p<lo.s.size()){id+=zz(i.v());lat+=zz(la.v());lon+=zz(lo.v());store(id,lat,lon);}}
 else if(k==1){R d{c};int j,t;uint64_t u;SV x;I id=0,lat=0,lon=0;while(d.next(j,t,u,x)){if(j==1)id=zz(u);else if(j==8)lat=zz(u);else if(j==9)lon=zz(u);}store(id,lat,lon);}
 else if(k==3){R d{c};int j,t;uint64_t u;SV x,keys,vals,refs;I id=0;while(d.next(j,t,u,x)){if(j==1)id=u;else if(j==2)keys=x;else if(j==3)vals=x;else if(j==8)refs=x;}R ks{keys},vs{vals};SV land;while(ks.p<ks.s.size()&&vs.p<vs.s.size()){auto ki=ks.v(),vi=vs.v();if(ki<st.size()&&vi<st.size()&&st[ki]=="landuse")land=st[vi];}if(land!="industrial")continue;R rr{refs};I ref=0,first=0;vector<P> p;bool ok=true;while(rr.p<rr.s.size()){ref+=zz(rr.v());if(!first)first=ref;auto it=nodes.find(ref);if(it==nodes.end()){ok=false;break;}p.push_back(it->second);}if(!ok||ref!=first||p.size()<4)continue;cout<<id;for(size_t i=0;i+1<p.size();i++)cout<<' '<<p[i].x<<' '<<p[i].z;cout<<'\n';total++;}
 }}
}
int main(int argc,char**argv){ifstream in(argv[1],ios::binary);unsigned char n[4];while(in.read((char*)n,4)){int len=(n[0]<<24)|(n[1]<<16)|(n[2]<<8)|n[3];string h(len,0);in.read(h.data(),len);R rh{h};int f,w;uint64_t v;SV a;int size=0;SV type;while(rh.next(f,w,v,a)){if(f==1)type=a;if(f==3)size=v;}string blob(size,0);in.read(blob.data(),size);if(type!="OSMData")continue;R rb{blob};SV raw,zip;unsigned long rs=0;while(rb.next(f,w,v,a)){if(f==1)raw=a;else if(f==2)rs=v;else if(f==3)zip=a;}if(!zip.empty()){string out(rs,0);if(uncompress((Bytef*)out.data(),&rs,(const Bytef*)zip.data(),zip.size())==Z_OK)block(SV(out.data(),rs));}else if(!raw.empty())block(raw);}cerr<<nodes.size()<<" nodes, "<<total<<" industrial ways\n";}
