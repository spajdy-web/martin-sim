// Axle origin (metres). +X passenger side, -Z forward. R2
function nsg(L=0){
const T=THREE,V=T.Vector3,pi=Math.PI,A=[-1,1],hi=L===0,mid=L<2,far=L===3;
function group(p,name,x=0,y=0,z=0){let a=new T.Group;a.name=name;a.position.set(x,y,z);p?.add(a);return a}
const root=group(null,'DPMM • SOR NSG 12 • 54 / LOD '+L),shell=group(root,'Coachwork'),sal=group(root,'Interior'),marks=group(root,'Fleet • 54'),roof=group(root,'CNG + HVAC'),wheels=[],doors=[],seats=[],lamps={},signs=[];
function mat(name,color,r=.6,m=0,extra={}){return new T.MeshStandardMaterial({name,color,roughness:r,metalness:m,side:T.DoubleSide,...extra})}
const paint=mat('Martin green',0x36b939,.32,.11),black=mat('Frit',0x101419,.26),rub=mat('EPDM',0x16181a,.9),steel=mat('INOX',0xc4c9ca,.32,.63),silver=mat('Optics',0xe1e5e6,.25,.35),wall=mat('Lining',0xc4cace),floor=mat('Vinyl',0x595c5e),seat=mat('Polymer',0x373f44),glass=mat('Solar',0x416170,.12,.08,{transparent:mid,opacity:mid?.31:1,depthWrite:!mid}),clear=glass.clone(),yellow=mat('Safety',0xf3be35),soft=mat('Textile',0x326074);
clear.opacity=mid?.14:1;clear.name='Windscreen';
for(let [n,c] of Object.entries({low:0xd5e5f1,main:0xcfdae3,side:0xffffff,left:0xed790d,right:0xed790d,brake:0xb41814,tail:0x971421,salon:0xefffff}))lamps[n]=mat(n,c,.22,.07);
function tex(name,w,h,draw){let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.name=name;return t}
if(hi){soft.color.set(0xffffff);soft.map=tex('woven',128,128,(c)=>{c.fillStyle='#31475b';c.fillRect(0,0,128,128);for(let i=0;i<512;i++){c.fillStyle=['#486682','#284158','#597485','#77a863'][i%4];c.fillRect(i*73%128,i*29%127,2,5)}})}
const geom=new Map();
function cached(k,fn){if(!geom.has(k))geom.set(k,fn());return geom.get(k)}
function mesh(p,g,m,x=0,y=0,z=0){let o=new T.Mesh(g,m);p.add(o);o.position.set(x,y,z);o.name=m.name;return o}
function box(p,m,x,y,z,w,h,d){return mesh(p,cached([w,h,d].join(),()=>new T.BoxGeometry(w,h,d)),m,x,y,z)}
function disc(p,m,x,y,z,r,d,axis='z',n=hi?20:8){let o=mesh(p,cached('C'+[r,d,n],()=>new T.CylinderGeometry(r,r,d,n)),m,x,y,z);if(axis==='x')o.rotation.z=pi/2;if(axis==='z')o.rotation.x=pi/2;return o}
function rod(p,m,a,b,r=.016,n=7){let u=new V(...a),v=new V(...b),c=u.clone().lerp(v,.5),o=disc(p,m,...c.toArray(),r,u.distanceTo(v),'y',n);o.quaternion.setFromUnitVectors(new V(0,1,0),v.sub(u).normalize());return o}
function surface(p,m,rows){let vs=[],ix=[],uv=[],w=rows[0].length;rows.forEach((row,j)=>row.forEach((v,i)=>{let k=vs.length/3;vs.push(...v);uv.push(i/(w-1),j/(rows.length-1));if(i&&j)ix.push(k-w-1,k-w,k,k-w-1,k,k-1)}));let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return mesh(p,g,m)}
function label(p,name,str,x,y,z,w,h,angle=0,bg='#111619',fg='white',lit=false){
 let lines=str.split('|'),m=mat(name,0xffffff,.5);function draw(txt){let c=m.map.image.getContext('2d');c.fillStyle=bg;c.fillRect(0,0,512,128);c.fillStyle=fg;c.textBaseline='middle';c.textAlign='center';let a=txt.split('|');a.forEach((s,i)=>{c.font='bold '+Math.min(112/a.length,460/(s.length*.62))+'px sans-serif';c.fillText(s,256,(i+.5)*128/a.length,485)});m.map.needsUpdate=true}
 m.map=tex(name,512,128,()=>{});draw(str);if(lit){m.emissiveMap=m.map;m.emissive.set(0xffffff);m.emissiveIntensity=.7;signs.push(draw)}
 let o=mesh(p,new T.PlaneGeometry(w,h),m,x,y,z);o.rotation.y=angle;return o}
const centers=[-7.45,-2.36,1.8],axles=[-5.9,0],width=1.36;
// Side skins broken at door reveals and wheel apertures
function strip(p,m,x,a,b,y,t,d=.04){if(b-a>.0001)return box(p,m,x,(y+t)/2,(a+b)/2,d,t-y,b-a)}
for(const s of A){
 let x=s*1.25,panels=s>0?[[-6.77,-3.04],[-1.68,1.12],[2.48,3.085]]:[[-6.86,3.085]];
 strip(shell,paint,x,-8.245,3.085,2.48,2.835,.05);
 // Quarter lights and deep triangular driver glazing.
 const z0=-8.245,z1=s>0?-8.13:-6.86;
 let zz=s>0||far?[z0,-8.232,-8.158,z1]:[z0,-8.19,-8.14,-8.088,-8.01,-7.84,-7.57,-7.47,-7.43,-7.06,-6.978,-6.922,z1];
 let belt=z=>s<0?.552+.23*smooth((z+7.82)/.96):.521;
 let low=z=>s<0?1.011+.19*smooth((z+7.82)/.96)+.222*(1-smooth((z+8.245)/.26)):.647;
 let high=z=>2.394-.108*(1-smooth((z+8.245)/.22));
 function glazing(m,a,b,base,cap){
 surface(shell,m,[base,cap].map(fn=>zz.slice(a,b+1).map(z=>[1.275*s,typeof fn==='function'?fn(z):fn,z])))}
 let last=zz.length-1;
 glazing(paint,0,last,.34,belt);glazing(black,0,last,belt,low);
 glazing(black,0,last,high,2.48);
 glazing(black,0,1,low,high);glazing(black,last-1,last,low,high);
 if(s<0&&!far){glazing(clear,1,7,low,high);glazing(rub,7,8,low,high);glazing(glass,8,last-1,low,high)}
 else glazing(clear,1,2,low,high);
 for(let [a,b] of panels){
 let start=a;
 for(let z of axles.filter(z=>a<z&&z<b)){
 strip(shell,paint,x,start,z-.64,.34,1.18,.05);start=z+.64;
 const n=[36,14,9,5][L],arc=(r,i)=>[z-r*Math.cos(pi*i/n),.48+r*Math.sin(pi*i/n)],range=Array.from({length:n+1},(_,i)=>i);
 surface(shell,paint,[0,1].map(t=>range.map(i=>{let [zz,y]=arc(.64,i);return [s*1.275,t?y:1.18,zz]})));
 
 surface(shell,rub,[.569,.641].map(r=>range.map(i=>[s*1.276,...arc(r,i).reverse()])));
 if(mid){surface(shell,rub,[.5,1.273].map(r=>range.map(i=>[s*r,...arc(.617,i).reverse()])));for(let q of A)box(sal,seat,s*.875,.68,z+q*.635,.735,.68,.022);box(sal,seat,s*.51,.71,z,.034,.74,1.27);box(sal,floor,s*.87,1.117,z,.72,.034,1.3);
 if(hi)for(let i=1;i<110;i++){let [zz,y]=arc(.633,i*n/110),[bz,by]=arc(.57,i*n/110);rod(shell,seat,[s*1.277,y,zz],[s*1.277,by,bz],.002,3)}}
 }
 strip(shell,paint,x,start,b,.34,1.18,.05);
 strip(shell,black,x,a,b,1.18,1.27,.05);strip(shell,black,x,a,b,2.39,2.48,.05);
 let div=far?(s>0?[]:[-6.86,-3.82,-.64,2.31]):s>0?[-5.48,-4.65,-.69,.13]:[-6.86,-5.43,-3.82,-2.26,-.64,.95,2.31];
 let cuts=[a,...div.filter(z=>z>a&&z<b),b];
 for(let i=1;i<cuts.length;i++){let l=cuts[i-1],r=cuts[i];strip(shell,black,x,l,l+.055,1.27,2.39,.05);
 let rear=l>2,slider=r-l>1.3&&mid&&l>-6.85;
 if(rear&&mid){
 let points=[l+.055,l+.093,l+.16,r-.187,r-.118,r-.062,r-.032];
 let y0=[1.70,1.657,1.644,1.627,1.687,2.17,2.39];
 let y1=[2.342,2.381,2.39,2.39,2.39,2.39,2.39];
 let row=y=>points.map((z,j)=>[s*1.275,Array.isArray(y)?y[j]:y,z]);
 surface(shell,black,[row(1.27),row(y0)]);surface(shell,glass,[row(y0),row(y1)]);surface(shell,black,[row(y1),row(2.39)]);
}else strip(shell,rear?black:glass,s*1.264,l+.055,r-.032,1.27,2.39,.018);
 strip(shell,black,x,r-.032,r,1.27,2.39,.05);
 if(slider){strip(shell,black,x,l,r,2.025,2.078,.05);strip(shell,rub,x,(l+r)/2,(l+r)/2+.035,2.078,2.39,.05)}
 }
 if(mid){strip(shell,rub,s*1.276,a,b,1.157,1.177,.006);strip(shell,rub,s*1.276,a,b,2.47,2.49,.006);
 for(let z of [-6.62,-5.16,-3.9,-2.6,-1.34,.83,2.68])if(z>a&&z<b){box(shell,rub,s*1.276,.75,z,.004,.81,.012);box(shell,black,s*1.28,1.065,z+.104,.012,.033,.125);box(shell,lamps[s<0?'left':'right'],s*1.28,.47,z+.067,.012,.044,.086)}}
 }
 if(mid){for(let z of centers)if(s>0)strip(shell,black,x,z-.68,z+.68,2.425,2.48,.05);
 label(marks,'DPMM','D P M M|M A R T I N',s*1.283,s>0?.815:.83,s>0?-4.12:-7.42,.84,s>0?.38:.192,s*pi/2,s>0?'#36b939':'#101419');label(marks,'ID','54',s*1.285,1.115,-6.61,.14,.121,s*pi/2);
 }
}
// R2. Common end sections from skirt to cantrail. Height, longitudinal
// crown and transverse sweep are independent, with a tangent at each side.
const F=-8.245,B=3.085,H=2.835,W=1.275;
const seq=(n,a=0,b=1)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);
function smooth(u){u=clamp(u,0,1);return u*u*(3-2*u)};
const sideZ=s=>s<0?F:B;
function tip(s,y){
 const roll=Math.max(0,y-2.67)/.165;
 if(s>0)return 3.40-.067*roll**3-.023*(y-1.42)**2-.032*smooth((y-2.15)/.68);
 return -8.60+.052*roll**3+.032*(y-1.57)**2+.093*smooth((y-1.94)/1.08)+.058*smooth((.75-y)/.41);
}
function profile(s,x,y){
 let u=Math.min(1,Math.abs(x)/W),v=1-Math.sqrt(Math.max(0,1-u*u));
 return tip(s,y)+(sideZ(s)-tip(s,y))*(.96*v+.04*v*v);
}
let half=seq([32,15,8,3][L],0,pi/2).map(t=>W*Math.sin(t)),xx=[...half.slice(1).reverse().map(x=>-x),...half];
function band(s,m,xs,lower,upper,steps=1,ofs=0,p=shell){
 const get=(a,x)=>typeof a==='function'?a(x):a;
 return surface(p,m,seq(steps).map(t=>xs.map(x=>{let y=get(lower,x)*(1-t)+get(upper,x)*t;return [x,y,profile(s,x,y)+s*ofs]})));
}
function lettering(s,name,text,x,y,w,h,bg='#111619',fg='white',lit=false){
 let p=lit?shell:marks,o=label(p,name,text,0,0,0,w,h,0,bg,fg,lit);
 o.geometry=new T.PlaneGeometry(w,h,mid?22:5,mid?5:1);
 let pos=o.geometry.attributes.position;
 for(let j=0;j<pos.count;j++){let a=x+s*pos.getX(j),b=y+pos.getY(j);pos.setXYZ(j,a,b,profile(s,a,b)+s*.009)}
 o.geometry.computeVertexNormals();
}
function lens(s,m,x,y,r,h,depth=0){
 let a=(profile(s,x+.001,y)-profile(s,x-.001,y))/.002;
 let o=disc(shell,m,x,y,profile(s,x,y)+s*depth,r,h,'z',hi?28:far?6:10);
 o.quaternion.setFromUnitVectors(new V(0,1,0),new V(-s*a,0,s).normalize());
}
const trimY=x=>.704+.273*Math.pow(Math.abs(x)/W,1.57);
const sill=x=>1.055+.064*(x/W)**4,topGlass=x=>2.414-.233*(x/W)**10;
band(-1,black,xx,.34,x=>.52-.175*smooth((Math.abs(x)-.39)/.33));
band(-1,paint,xx,x=>.52-.175*smooth((Math.abs(x)-.39)/.33),trimY,mid?4:1);
band(-1,silver,xx,trimY,x=>trimY(x)+.062);
band(-1,black,xx,x=>trimY(x)+.062,sill);
for(let s of A){
 let split=[29,13,7,3][L],rim=half.slice(split).map(x=>s*x);
 if(rim.length>1){
 band(-1,black,rim,sill,topGlass,mid?14:3);
 band(-1,paint,rim.slice(-2),sill,topGlass,mid?14:3,.002);
 }
}
let windowXs=xx.filter(x=>Math.abs(x)<=half[[29,13,7,3][L]]);
band(-1,clear,windowXs,sill,topGlass,[22,10,4,2][L]);
const brow=x=>2.798-.316*(1-Math.sqrt(Math.max(0,1-(x/W)**8)));
band(-1,black,xx,topGlass,brow,mid?6:1);
band(-1,paint,xx,brow,H,mid?4:1);
if(mid){
 for(let q of A){
 // Green return narrows between the quarter light and curved windshield.
 let edge=seq(hi?38:14,.36,2.722).map(y=>{
 let inset=.024+.026*smooth((1.18-y)/.38)+.115*smooth((y-2.26)/.47);
 return [y,Math.cos(inset*2.7)*W]});
 surface(shell,paint,edge.map(([y,x])=>seq(5,Math.asin(x/W),pi/2).map(t=>[q*(W+.002)*Math.sin(t),y,profile(-1,W*Math.sin(t),y)-.004])));
 }
}
if(!far){
 lettering(-1,'Destination','23   Martin • Stráne',0,2.553,1.81,.234,'#0c1012','#fff9ec',true);
 lettering(-1,'SOR','SOR',0,.921,.23,.106);
 lettering(-1,'ID','54',.55,.986,.127,.10);
 lettering(-1,'EČV','AB 202HA',0,.432,.493,.115,'#edf0e4','#13151b');
}
for(let q of A){
 if(!far){
 let xs=seq(mid?18:4,.675,1.228).map(x=>x*q);
 const ledge=x=>.454+.19*(Math.abs(x)-.68)+.057*Math.exp(-((Math.abs(x)-.677)**2)/.003);
 band(-1,black,xs,.343,ledge,2,.007);
 surface(shell,silver,seq(mid?8:2).map(t=>xs.map(v=>{
 let x=v+q*(.046*(1-t)**3-.02*Math.sin(t*pi))*(1-smooth((Math.abs(v)-.68)/.34));
 let y=ledge(x)*(1-t)+(trimY(x)+.055)*t;
 return [x,y,profile(-1,x,y)-.009]
})));
 for(let i=0;i<2;i++){
 let x=q*(.825+i*.196),y=.61+i*.078;
 if(mid){lens(-1,rub,x,y,.094,.035,.02);lens(-1,steel,x,y,.076,.031,.034)}
 lens(-1,i?lamps.low:lamps.main,x,y,.054,.021,.048);
 }
 }
 if(mid){
 for(let j=0;j<11;j++){let x=q*(.752+j*.042);lens(-1,j<8?lamps.side:lamps[q<0?'left':'right'],x,trimY(x)-.016,.014,.014,.021)}
 lens(-1,steel,.929*q,.443,.045,.02,.023);
 for(let blade of [0,1]){
 let pp;for(let t of seq(hi?11:4)){
 let x=q*(blade?.143+.96*t:.122+.66*t),y=blade?1.112+t*.168:1.034+t*.184;
 let v=[x,y,profile(-1,x,y)-(blade?.038:.026)];if(pp)rod(shell,rub,pp,v,blade?.016:.012,6);pp=v}
 }
 }
}
// Rear return. Inset dark engine bonnet, bowed lower hatch and stacked lamps.
const tailLine=x=>1.485+.104*Math.abs(x/W)**1.4;
band(1,paint,xx,.34,.805,mid?4:1);band(1,rub,xx,.805,.823);band(1,paint,xx,.823,tailLine,mid?5:1);
let backX=mid?seq(30,-.938,.938):[-.938,0,.938];
band(1,black,backX,tailLine,1.77,2);
band(1,black,backX,2.533,2.59);
band(1,paint,xx,2.59,H,mid?9:1);
band(1,glass,mid?seq(22,-.28,.855):[-.28,.855],1.77,2.533,mid?6:1);
band(1,black,mid?seq(13,-.938,-.28):[-.938,-.28],1.77,2.533,mid?6:1);
band(1,black,[.855,.938],1.77,2.533,mid?6:1);
for(let q of A){
 let xs=seq([14,8,4,2][L],Math.asin(.938/W),pi/2).map(a=>q*W*Math.sin(a));
 band(1,paint,xs,tailLine,2.59,mid?9:1);
 band(1,silver,xs,.823,tailLine,mid?5:1,.005);
 band(1,rub,xs,.34,.805,mid?3:1,.005);
 for(let j=0;j<3;j++){let x=q*1.063,y=.961+j*.23;if(mid){lens(1,rub,x,y,.098,.021,.015);lens(1,steel,x,y,.084,.013,.028)}
 lens(1,[lamps.brake,lamps[q<0?'left':'right'],lamps.tail][j],x,y,.071,.016,.034)}
 if(mid){lens(1,lamps.tail,q*1.038,2.677,.063,.026,.014);
 for(let x of [.939,1.188])band(1,rub,[q*x,q*(x+.009)],.825,2.606,8,.01)}
}
if(!far){
 lettering(1,'SOR','SOR',0,1.628,.247,.111);lettering(1,'EČV','AB 202HA',0,.927,.49,.114,'#e5e7db','#111315');
 lettering(1,'Rear LED','23',.479,2.043,.539,.256,'#101415','#fffdee',true);
}
if(mid){
 for(let j=0;j<26;j++)band(1,seat,seq(7,-.712,-.44),1.85+j*.022,1.858+j*.022,1,.006);
 lettering(1,'Funding','NÁKUP AUTOBUSOV PRE MESTSKÚ|AUTOBUSOVÚ DOPRAVU MARTIN',0,1.261,1.18,.174,'#36b939');
 lettering(1,'ID','54',.749,1.094,.139,.114,'#36b939');
 label(shell,'Side LED','23   Martin • Stráne',1.291,2.616,-3.98,1.59,.204,pi/2,'#111419','#fffbee',true);
 box(shell,black,1.269,2.618,-3.98,.034,.325,1.75);
 label(marks,'Programme','EU      SLOVENSKO       MARTIN',1.28,2.62,-5.92,1.947,.218,pi/2,'#e5e7e7','#374c73');
 box(shell,black,1.275,.95,2.787,.017,.24,.231);disc(shell,steel,1.287,.95,2.787,.086,.016,'x');
}
// Full-width roof loft including the raised rear eyebrow and forward fairing.
let stations=[0,.012,.035,.057,.11,.23,.43,.70,1.04,1.39,1.71,2.08,2.52,3.04,4,5,6,7,8,9,9.7,10.03,10.3,10.57,10.83,11,11.18,11.26,11.33];
if(far)stations=[0,.61,1.45,2.8,9.52,10.82,11.33];else if(!mid)stations=[0,.24,.58,1.65,2.78,9.66,10.54,11.16,11.33];
const rxs=xx.map(x=>x/W), rowAt=(a)=>{
 let t=a/(B-F),rise=.203*smooth((a-.035)/.675)*(1-smooth((a-1.42)/1.456))+.207*smooth((a-9.62)/1.21)*(1-smooth((a-11.16)/.23));
 return rxs.map(u=>{
 let x=u*W,z=F+a;
 z+=(profile(-1,x,H)-F)*(1-smooth(a/.748))+(profile(1,x,H)-B)*smooth((a-10.69)/.64);
 let f=Math.sqrt(Math.max(0,1-u**10)),cap=Math.sqrt(smooth(a/.32))*(1-.66*smooth((a-11.09)/.34));
 return [x,H+f*(.078*cap+rise),z]
 })
};
surface(roof,paint,stations.map(rowAt));
let back=rowAt(B-F);
surface(roof,paint,seq(mid?7:1).map(t=>back.map(([x,y,z])=>[x,H+(y-H)*Math.sin(t*pi/2),z+.025*(1-x*x/W/W)*Math.sin(t*pi)])));
box(sal,wall,0,2.69,-2.576,2.424,.033,11.282);
function pod(a,b,w,y,top){
 let ts=mid?[0,.009,.025,.05,.083,.12,.18,.6,.81,.875,.91,.945,.974,.992,1]:[0,.05,.13,.86,.96,1];
 if(far)ts=[0,.105,.89,1];let xx=mid?seq(hi?24:12,-pi/2,pi/2):[-pi/2,-1.1,0,1.1,pi/2];
 let rows=ts.map(t=>{let k=Math.min(1,t/.153,(1-t)/.153),f=Math.sqrt(k*(2-k));
 return xx.map(u=>[Math.sin(u)*w*(.94+.06*f),y+(top-y)*Math.sqrt(1-Math.sin(u)**10)*f,a+(b-a)*t])});
 surface(roof,paint,rows);
 for(let q of A)surface(roof,paint,[rows.map(r=>r[q<0?0:r.length-1]),rows.map(r=>{let v=r[q<0?0:r.length-1];return [v[0],2.866,v[2]]})]);
}
pod(-5.71,-1.35,1.047,2.885,3.29);
pod(-1.32,1.02,.87,2.89,3.103);
if(mid){
 for(let q of A){
 disc(roof,rub,q*.411,3.104,-.22,.342,.019,'y',28);for(let j=-5;j<=5;j++)box(roof,seat,q*.411,3.12,-.22+j*.054,2*Math.sqrt(.112-(j*.054)**2),.012,.013);
 box(roof,rub,q*1.043,2.965,-3.52,.012,.014,3.1)}
 box(roof,black,0,2.936,1.64,.86,.066,.74);box(roof,glass,0,2.972,1.64,.78,.02,.66);
}
// Door leaves. Edge nearest centre slides along sill. Outer edge travels inward.
for(let [i,z] of centers.entries()){
 let pair=[];doors.push(pair);
 for(let q of A){
 let leaf=group(root,'D'+(i+1)+(q<0?'A':'B'));pair.push(leaf);
 box(leaf,glass,0,0,0,.022,1.766,.54);
 for(let k of A){box(leaf,rub,0,0,k*.3,.044,2.06,.064);box(leaf,black,0,k*.955,0,.046,.15,.54)}
 if(mid){box(leaf,black,0,0,.261*q,.034,1.79,.019);
 rod(leaf,steel,[-.057,-.132,-q*.205],[-.057,-.046,q*.205],.019);
 for(let k of A)rod(leaf,steel,[-.057,-.089+.043*k,q*k*.205],[0,-.089+.043*k,q*k*.205]);
 disc(leaf,steel,.016,.776,-q*.13,.019,.008,'x');
 if(q<0){disc(leaf,black,.029,0,-.238,.061,.019,'x');disc(leaf,yellow,.043,0,-.238,.042,.016,'x')}
 }
 }
 if(mid){box(sal,rub,.936,.312,z,.657,.05,1.36);box(sal,yellow,1.23,.338,z,.058,.004,1.32);
 if(i===1){let ramp=group(sal,'PRM ramp',1.208,.338,z);box(ramp,steel,-.415,0,0,.828,.004,1.003);box(ramp,floor,-.41,.003,0,.74,.003,.935);box(ramp,black,-.747,.006,0,.06,.005,.14)}
 for(let q of A){if(i===0&&q===-1)continue;let a=z+q*.785;box(sal,clear,.896,1.256,a,.651,1.782,.024);rod(sal,steel,[.566,.346,a],[.566,2.704,a],.018);box(sal,steel,.893,.35,a,.664,.024,.026);
 if(hi&&q===1){box(sal,seat,.556,1.26,a+.068,.17,.27,.112);box(sal,black,.556,1.28,a+.008,.144,.171,.011);box(sal,soft,.556,1.208,a,.048,.01,.004)}}
 box(sal,wall,.99,2.572,z,.515,.26,1.44);
 }
}
function pose(i,t){let a=t*pi*.49;doors[i].forEach((o,j)=>{let q=2*j-1;o.rotation.y=-q*a;o.position.set(1.238-.332*Math.sin(a),1.389,centers[i]+q*(.668-.332*Math.cos(a)-.083*Math.sin(a)**2))})}
centers.forEach((_,i)=>pose(i,0));
for(let [i,z] of axles.entries())for(let s of A){
 let pivot=group(root,'Axle '+i+' / '+s,1.037*s,.47825,z),w=group(pivot,'Rotation');wheels.push({pivot,w,i});
 let N=[48,24,14,9][L];
 for(let off of i&&mid?[.04,-.251]:[.04]){
 if(mid){let path=[[.292,-.125],[.394,-.137],[.45,-.124],[.47825,-.097],[.47825,.097],[.45,.124],[.391,.137],[.29,.128]];
 surface(w,rub,path.map(([r,x])=>Array.from({length:N+1},(_,j)=>[(off+x)*s,r*Math.sin(j*2*pi/N),r*Math.cos(j*2*pi/N)])))}
 else disc(w,rub,s*off,0,0,.47825,.26,'x',N)
 }
 disc(w,steel,s*.133,0,0,.303,.098,'x',N);
 if(mid){disc(w,seat,s*.184,0,0,.252,.012,'x',N);disc(w,steel,s*.194,0,0,.222,.017,'x',N);
 disc(w,silver,s*.209,0,0,i?.123:.148,.053,'x',N);
 for(let j=0;j<10;j++){let a=2*pi*j/10;disc(w,rub,s*.207,.19*Math.sin(a),.19*Math.cos(a),.029,.01,'x',hi?12:6);
 if(hi)disc(w,steel,s*.239,.106*Math.sin(a),.106*Math.cos(a),.016,.018,'x',6)}
 if(hi)for(let r of [.30,.349,.415]){let ring=mesh(w,new T.TorusGeometry(r,.004,5,48),r===.30?silver:rub,s*(r===.30?.186:.175));ring.rotation.y=pi/2}
 }
}
if(mid){
 box(sal,floor,0,.286,-2.56,.993,.108,11.46);
 for(let q of A){
 for(let [a,b] of [[-8.238,-6.55],[-5.25,-.65],[.65,3.08]])box(sal,floor,q*.866,.283,(a+b)/2,.745,.11,b-a);
 box(sal,wall,q*.857,2.637,-2.605,.762,.142,11.333);
 box(sal,lamps.salon,q*.516,2.558,-2.61,.07,.017,11.26);
 if(hi){
 rod(sal,steel,[q*.395,2.249,-6.59],[q*.395,2.249,2.518],.019);
 for(let j=0;j<13;j++){let z=-6.44+j*.73;rod(sal,steel,[q*.395,2.249,z],[q*.47,2.674,z]);
 for(let k=0;k<4;k++)box(sal,seat,q*.806,2.562,z+k*.034,.246,.01,.014);
 if(j%2){let ring=mesh(sal,new T.TorusGeometry(.074,.011,5,14),seat,q*.395,2.093,z);ring.rotation.y=pi/2;box(sal,rub,q*.395,2.173,z,.026,.148,.029)}}
 }
 }
 box(sal,wall,-.854,1.49,2.765,.754,2.34,.69);
 box(sal,seat,-.85,1.47,2.419,.666,2.19,.018);
 for(let j=0;j<10;j++)box(sal,rub,-.85,2.02+j*.036,2.402,.5,.014,.026);
 box(sal,wall,.376,.897,3.042,1.714,1.131,.1);
 box(sal,floor,0,.456,2.814,2.388,.23,.632);
 box(sal,yellow,0,.57,2.517,2.38,.009,.045);
 // Saloon, explicit positions to leave the wheelchair bay open
 function chair(x,z,h,rev=false,driver=false){
 let p=group(sal,driver?'ISRI':'STER '+(seats.length+1),x,h,z);if(!driver)seats.push(p);
 if(rev)p.rotation.y=pi;
 if(!hi){box(p,seat,0,.427,0,.405,.095,.412);box(p,soft,0,.702,.183,.401,.56,.065);return}
 let back=driver?.85:.57;
 function pad(m,w,H,d,y,Z,r,tilt=0){let g=cached('pad'+[w,H,d,r],()=>new T.ExtrudeGeometry(roundShape(w,H,r),{depth:d,bevelEnabled:false,curveSegments:2}));let o=mesh(p,g,m,0,y,Z);o.rotation.x=tilt}
 pad(seat,.421,.42,.072,.46,0,.05,pi/2);
 pad(soft,.376,.377,.043,.481,-.009,.055,pi/2);
 pad(seat,.423,back,.043,.432+back/2,.19,.076,.12);
 pad(soft,.358,back-.126,.039,.423+back/2,.154,.064,.12);
 for(let k of A){rod(p,steel,[k*.143,.024,.06],[k*.143,.401,.06],.018);rod(p,seat,[k*.134,.39+back,.256],[k*.134,.51+back,.256],.019)}
 rod(p,seat,[-.133,.51+back,.256],[.133,.51+back,.256],.02);
 if(driver){box(p,rub,0,.21,0,.28,.35,.29);box(p,seat,0,1.337,.299,.327,.2,.11)}
 }
 for(let q of A){
 for(let z of [-6.255,-5.55,-4.82,-4.112,-3.412,-1.265,-.511,.252,1.065]){
 let h=axles.some(a=>Math.abs(a-z)<.67)?1.134:Math.abs(z)<1.5?.66:.34;
 if(h===.66&&!(z===1.065&&q>0))box(sal,floor,q*.861,.484,z,.72,.344,.49);
 if(z===1.065&&q>0)continue;
 for(let x of [.6,1.034])if(!(q<0&&z===1.065&&x===.6))chair(q*x,z,h,false);
 }
 }
 // 17 double rows less rear aisle clearance
 for(let x of [-1.03,-.6])chair(x,1.69,.34);
 seats.splice(10,2).forEach(o=>o.removeFromParent());
 if(hi){
 for(let z of [-4.47,-3.105,-1.465,1.01,2.277]){rod(sal,steel,[-.418,.34,z],[-.418,2.569,z],.017);box(sal,yellow,-.416,1.406,z,.064,.155,.069);box(sal,mat('STOP',0xbc1924),-.38,1.409,z,.012,.093,.051)}
 rod(sal,steel,[-1.137,1.042,-3.16],[-1.137,1.042,-1.52],.024);
 box(sal,seat,-1.151,.764,-2.34,.133,.641,.459);
 box(sal,wall,-.652,.624,-7.49,1.118,.576,1.49);
 chair(-.664,-7.256,.915,false,true);
 box(sal,seat,-.655,1.209,-8.20,1.144,.535,.156);
 box(sal,seat,-.635,1.134,-6.832,1.211,1.617,.058);
 box(sal,clear,-.635,2.279,-6.832,1.211,.669,.036);
 box(sal,seat,-.062,.951,-7.634,.055,1.226,1.596);
 box(sal,steel,-.022,1.317,-7.011,.032,.159,.025);
 box(sal,seat,-.062,2.606,-7.634,.062,.15,1.594);
 box(sal,clear,-.062,2.084,-7.63,.03,1.042,1.576);
 for(let z of [-8.445,-6.842])box(sal,rub,-.062,1.457,z,.043,2.22,.037);
 box(sal,seat,-.65,2.511,-8.208,1.01,.199,.043);
 box(sal,seat,-1.181,1.201,-7.459,.114,.151,1.59);
 box(sal,seat,.21,2.302,-6.732,1.049,.324,.049);label(sal,'Vesna','23    Martin • Stráne',.21,2.302,-6.702,1,.255,0,'#1c3339','#f4f4e3',true);
 }
}
if(mid){
 for(let q of A)for(let z of [-5.9,0])for(let k of A)box(shell,black,q*1.249,.407,z+k*.606,.05,.148,.073);
}

if(mid){
 for(let seatObject of seats)for(let o of [...seatObject.children])sal.attach(o);
 for(let seatObject of seats)seatObject.removeFromParent();
 wheels.forEach((v,i)=>batchAmbientBus(v.w,'wheel'+L+i,true));
 doors.flat().forEach((v,i)=>batchAmbientBus(v,'leaf'+L+i,true));
}
for(let p of [shell,roof,sal,marks])batchAmbientBus(p,'nsg'+L+p.name,true);
let cab=null,rigs=root.live18={},s={damage:newDamage17()};
if(!hi)for(let q of A){let r=rigs[q]=rig17(root,BUS_CONFIG.sor,q);r.base.name='Mirror '+q;r.apply(s.damage[q])}
function light(st){for(let [id,m] of Object.entries(lamps)){m.emissive.copy(m.color);m.emissiveIntensity=st[id]?1.7:0}}
root.userData={length:12,width:2.55,height:3.29,wheelbase:5.9,passengers:[33,68],type:'NSG 12 CNG'};
return {root,pose,doors,wheels,cab,rigs,s,seats,signs,lamps,light,marks};
}
