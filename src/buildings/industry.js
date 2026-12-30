// Procedural industrial assets with map-preserving footprints and deterministic yard layouts.
const INDUSTRY_TYPES=['brick','steel','concrete','hangar','workshop','logistics','office','technology'];
function industrialType(b,inside){
 const t=b.rawTags||{},k=t.building||'yes',name=(t.name||'').toLowerCase();
 if(b.special||['apartments','residential','house','detached','semidetached_house','school','church','hospital','retail','supermarket','mall','hotel','train_station','hut','carport','roof'].includes(k)||t.shop)return null;
 if(!inside&&!['industrial','warehouse','factory','manufacture'].includes(k))return null;
 if(k==='office'||/administrat|kancelár/.test(name))return 'office';
 if(k==='warehouse'||/sklad|logist/.test(name))return 'logistics';
 if(/hangár|hangar/.test(name)||t['roof:shape']==='round')return 'hangar';
 if(/silo|kotol|technolog|čistič|elektrár|teplár/.test(name))return 'technology';
 if(k==='garage'||k==='service'||k==='shed'||b.area<170)return 'workshop';
 if(k==='commercial'&&b.area<450)return 'office';
 if(b.area>1600)return ['steel','logistics','concrete','brick'][b.hash%4];
 return ['brick','steel','concrete','hangar','workshop','technology'][b.hash%6];
}
function industryStyle(b){
 const t=b.industryType,pal={brick:[0x987263,0x966453,0xb08b78],steel:[0xa6b1b2,0xc0c7c1,0x829caa],concrete:[0xb8b8ac,0x9ca5a0,0xaaa79c],hangar:[0x94a2a3,0x899c93,0xa9aeb1],workshop:[0xb2b1a3,0x95a3a1,0xbda993],logistics:[0x9eaead,0xc4c9c4,0xa6a7a5],office:[0xc0c4bd,0xb6bbb2,0xadb9b9],technology:[0x969b94,0xbaa99a,0xaaa8a1]};
 const defaultH=t==='office'?Math.max(3,Math.min(4,b.levels)*3):t==='workshop'?4.1:t==='hangar'?5.0:t==='technology'?7.5:Math.min(11,5.5+Math.sqrt(b.area)/22);
 b.h=b.rawTags.height||b.rawTags['building:levels']?b.h:defaultH;b.levels=t==='office'?Math.max(1,Math.round(b.h/3)):1;b.flats=false;b.industrial=true;b.shop=false;b.flat=true;b.color=pal[t][b.hash%3];b.roof=[0x747e7d,0x898c86,0x657173][(b.hash>>>6)%3];
}
function industrialBox(buf,p,x,y,z,w,h,d,c,top=c){
 const a=p(x-w/2,y,z-d/2),b=p(x+w/2,y,z-d/2),e=p(x-w/2,y,z+d/2),f=p(x+w/2,y,z+d/2),A=p(x-w/2,y+h,z-d/2),B=p(x+w/2,y+h,z-d/2),E=p(x-w/2,y+h,z+d/2),F=p(x+w/2,y+h,z+d/2);
 buf.quad(a,b,B,A,c);buf.quad(b,f,F,B,c);buf.quad(f,e,E,F,c);buf.quad(e,a,A,E,c);buf.quad(A,B,F,E,top);
}
function industrialCylinder(buf,p,x,y,z,r,h,c,n=10){
 for(let i=0;i<n;i++){const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,u=[x+r*Math.cos(a),z+r*Math.sin(a)],v=[x+r*Math.cos(b),z+r*Math.sin(b)];buf.quad(p(u[0],y,u[1]),p(v[0],y,v[1]),p(v[0],y+h,v[1]),p(u[0],y+h,u[1]),c);buf.tri(p(x,y+h,z),p(u[0],y+h,u[1]),p(v[0],y+h,v[1]),c);}
}
function emitIndustrialBuilding(bb,db,b,terrain,detail){
 const {pts,h,color,roof,industryType:t}=b,edges=pts.map((a,i)=>({a,c:pts[(i+1)%pts.length],len:Math.hypot(pts[(i+1)%pts.length][0]-a[0],pts[(i+1)%pts.length][1]-a[1])})),long=edges.reduce((a,c)=>a.len>c.len?a:c),rect=pts.length===4&&edges.every(e=>e.len>3)&&Math.abs(edges[0].len-edges[2].len)<edges[0].len*.14&&Math.abs(edges[1].len-edges[3].len)<edges[1].len*.14;
 const glass=0x465b60,trim=0x667370,door=0x596661,accent=[0x54777c,0x9b6248,0x768c61,0x405e77][(b.hash>>>3)%4];
 for(const {a,c,len} of edges){if(len<.1)continue;const ux=(c[0]-a[0])/len,uz=(c[1]-a[1])/len,p=(u,y,o=0)=>[a[0]+ux*u+uz*o*b.winding,y,a[1]+uz*u-ux*o*b.winding],q=(u,v,lo,hi,co,o=.07)=>db.quad(p(u,lo,o),p(v,lo,o),p(v,hi,o),p(u,hi,o),co);
  bb.quad(p(0,Math.min(-.2,terrain.at(...a)-b.base-.2)),p(len,Math.min(-.2,terrain.at(...c)-b.base-.2)),p(len,h),p(0,h),color);
  if(!detail)continue;
  q(0,len,.08,.54,0x858b85);q(0,len,h-.35,h,accent,.09);
  if(t==='office'){for(let f=0;f<b.levels;f++)for(let u=1.2;u<len-1;u+=2.8){const y=f*h/b.levels+.8;q(u,u+Math.min(1.65,len-u-.2),y,Math.min(h-.55,y+1.4),glass);q(u+.7,u+.76,y,Math.min(h-.55,y+1.4),trim,.10);}continue;}
  const doorWall=len===long.len||t==='workshop'&&len>8;
  const n=doorWall?Math.max(1,Math.min(t==='logistics'?7:4,Math.floor(len/7))):0;
  if(n&&len>4){for(let j=0;j<n;j++){let v=(j+.5)*len/n,w=Math.min(len/n*.59,4.0),lo=t==='logistics'?.8:.1,hi=Math.min(h-.75,lo+3.45);q(v-w/2-.13,v+w/2+.13,lo-.08,hi+.13,trim);q(v-w/2,v+w/2,lo,hi,door,.12);for(let y=lo+.25;y<hi;y+=.32)q(v-w/2,v+w/2,y,y+.035,0x8c9794,.14);if(t==='logistics'){q(v-w/2,v+w/2,.12,lo,0x494d49,.19);industrialBox(db,p,v,.05,.70,w+1,.70,1.30,0x969990);}}}
  if(h>4.5&&len>5){let y=Math.max(2.4,h*.66),hi=Math.min(h-.6,y+Math.min(1.5,h*.25));if(hi>y+.3){for(let u=1;u<len-1;u+=t==='brick'?3.2:5.5){let end=Math.min(len-.5,u+(t==='brick'?2.1:4.2));q(u,end,y,hi,glass);q(u+(end-u)/2-.035,u+(end-u)/2+.035,y,hi,0x9fa7a3,.11);}}}
  for(let u=2;u<len-1;u+=t==='steel'||t==='logistics'?3.5:6){q(u-.045,u+.045,.55,h-.36,t==='brick'?0xb19785:0x87938e,.09);}
 }
 if(rect&&(t==='hangar'||t==='brick')){
  let p=edges[0].len>=edges[1].len?pts:pts.slice(1).concat(pts.slice(0,1)),a=p[0],c=p[1],d=p[2],e=p[3],W=Math.hypot(a[0]-e[0],a[1]-e[1]),L=Math.hypot(a[0]-c[0],a[1]-c[1]);
  if(t==='hangar'){const n=detail?12:5,rise=Math.min(4,W*.23),v=(u,s)=>[a[0]+(c[0]-a[0])*u+(e[0]-a[0])*s,h+Math.sin(Math.PI*s)*rise,a[1]+(c[1]-a[1])*u+(e[1]-a[1])*s];for(let j=0;j<n;j++){let s=j/n,k=(j+1)/n;bb.quad(v(0,s),v(1,s),v(1,k),v(0,k),roof);for(const u of [0,1])bb.quad([v(u,s)[0],h,v(u,s)[2]],[v(u,k)[0],h,v(u,k)[2]],v(u,k),v(u,s),color);}}
  else {const n=Math.max(1,Math.min(8,Math.round(W/9))),rise=Math.min(2.5,W/n*.40),v=(u,s,y)=>[a[0]+(c[0]-a[0])*u+(e[0]-a[0])*s,h+y,a[1]+(c[1]-a[1])*u+(e[1]-a[1])*s];for(let j=0;j<n;j++){let s=j/n,k=(j+1)/n,m=s+(k-s)*.72;bb.quad(v(0,s,0),v(1,s,0),v(1,m,rise),v(0,m,rise),roof);bb.quad(v(0,m,rise),v(1,m,rise),v(1,k,0),v(0,k,0),glass);for(const u of [0,1]){bb.tri(v(u,s,0),v(u,m,rise),v(u,m,0),color);bb.tri(v(u,m,0),v(u,m,rise),v(u,k,0),color);}}}
 }else{for(const [a,c,d] of THREE.ShapeUtils.triangulateShape(pts.map(p=>new THREE.Vector2(...p)),[]))bb.tri(...[a,c,d].map(i=>[pts[i][0],h,pts[i][1]]),roof);}
 if(detail&&t==='technology'&&rect&&b.area>100){const p=(x,y,z)=>[b.cx+x,y,b.cz+z];for(let i=-1;i<=1;i++)industrialCylinder(db,p,i*1.6,h,0,.60,2.4,0xaab3b0);industrialBox(db,p,0,h+.25,2,4.2,.46,.38,trim);}
}
// Radius per asset includes its complete horizontal footprint, for road/rail/structure exclusion.
const INDUSTRY_PROPS=[
 ['pallet',1],['palletStack',1],['crate',1.2],['crates',1.8],['boards',2.4],['timber',2.8],['pipes',2.8],['steel',2.8],['concrete',2.2],['container20',3.3],['container40',6.3],['containerStack',3.3],['drums',1.4],['ibc',1.2],['skip',2.2],['dumpster',1.4],['scrap',2.0],['tyres',1.7],['forklift',1.9],['trailer',6.9],['flatbed',4.2],['rack',2.3],['spools',1.7],['tank',1.8],['silo',2.1],['cage',1.5],['guardhouse',2.2],['barrier',2.2],['bollards',1.1],['lamp',.8]
];
function emitIndustryProp(buf,a,y,detail){
 const c=Math.cos(a.angle),s=Math.sin(a.angle),p=(x,h,z)=>[a.x+x*c-z*s,y+h,a.z+x*s+z*c],box=(x,h,z,w,H,d,col,top)=>industrialBox(buf,p,x,h,z,w,H,d,col,top),cyl=(x,h,z,r,H,col)=>industrialCylinder(buf,p,x,h,z,r,H,col,detail?10:6),k=a.kind,paint=[0x657d84,0x915b4a,0x64806b,0x9c9b88][a.color%4],wood=0xb19668,metal=0x858f8b,dark=0x424b49;
 if(k.startsWith('container')){const L=k==='container40'?12:6,n=k==='containerStack'?2:1;for(let i=0;i<n;i++){box(0,i*2.6,0,2.44,2.59,L,paint);if(detail)for(let z=-L/2+.22;z<L/2;z+=.36)for(const x of [-1.23,1.23])box(x,i*2.6+.12,z,.035,2.34,.075,dark);for(const x of [-.61,.61])box(x,i*2.6+.12,L/2+.015,1.13,2.31,.045,paint);for(const x of [-.35,.35])box(x,i*2.6+.16,L/2+.06,.055,2.14,.055,metal);}}
 else if(k==='pallet'||k==='palletStack'){for(let i=0;i<(k==='pallet'?1:4);i++){for(const x of [-.45,0,.45])box(x,i*.15,0,.12,.08,.85,wood);for(let j=-2;j<=2;j++)box(0,i*.15+.08,j*.18,1.12,.07,.13,wood);}}
 else if(['boards','timber','pipes','steel','concrete'].includes(k)){for(let j=0;j<(detail?12:5);j++){let x=(j%3-1)*.34,h=Math.floor(j/3)*.18;box(x,h,0,.28,.16,k==='concrete'?3.5:4.5,['boards','timber'].includes(k)?wood:k==='concrete'?0xb1b1a5:metal);}for(const z of [-1.2,1.2])box(0,0,z,1.4,.11,.15,wood);}
 else if(['drums','spools','tyres','tank','silo'].includes(k)){let n=k==='drums'?4:k==='tyres'||k==='spools'?3:1;for(let j=0;j<n;j++){let x=(j%2-.5)*.8,z=(Math.floor(j/2)-.5)*.8,r=k==='tank'?1.25:k==='silo'?1.45:.36,H=k==='silo'?5:k==='tank'?2.3:k==='tyres'?.5:.84;cyl(x,0,z,r,H,k==='tyres'?dark:paint);if(k==='drums')for(let h of [.17,.68])cyl(x,h,z,r+.023,.055,metal);}}
 else if(k==='forklift'){box(0,.35,0,1.15,.85,2.0,0xc8a13e);box(0,1.2,.18,1.02,.08,1.22,dark);for(const x of [-.46,.46]){box(x,1.25,.68,.07,1.02,.07,dark);box(x,1.25,-.42,.07,1.02,.07,dark);box(x,.12,-1.37,.11,.08,1.24,metal);}box(0,2.19,.13,1.12,.10,1.32,dark);for(const x of [-.62,.62])for(const z of [-.66,.66])box(x,.04,z,.25,.49,.5,dark);}
 else if(k==='trailer'||k==='flatbed'){let L=k==='trailer'?12.4:7.2;box(0,.95,0,2.45,k==='trailer'?2.85:.18,L,paint);for(const x of [-1,1])for(const z of [L/2-1,L/2-2,L/2-3])box(x,.05,z,.39,.85,.85,dark);for(const x of [-.8,.8])box(x,.05,-L/2+2,.16,.9,.16,metal);}
 else if(k==='lamp'){box(0,0,0,.14,6,.14,metal);box(.35,5.9,0,.8,.13,.36,metal);}
 else if(k==='guardhouse'){box(0,0,0,2.8,2.6,3,paint);box(0,2.6,0,3.05,.13,3.25,dark);box(0,1.2,1.52,1.7,.85,.03,0x40575b);}
 else if(k==='rack'||k==='cage'){for(const x of [-.7,.7])for(const z of [-1.3,1.3])box(x,0,z,.12,2,.12,metal);for(let h=.2;h<2;h+=.8)box(0,h,0,1.6,.12,2.8,wood);}
 else if(k==='barrier'||k==='bollards'){for(const x of [-.65,.65])box(x,0,0,.12,1.10,.12,0xc9a742);if(k==='barrier')box(0,.85,0,2.8,.12,.12,0xcba950);}
 else if(['skip','dumpster','scrap'].includes(k)){box(0,.06,0,k==='skip'?2.8:1.55,1.0,1.38,paint);box(0,1.07,0,k==='skip'?2.9:1.65,.10,1.46,dark);if(k==='scrap')for(let j=0;j<4;j++)box((j%2-.5)*.48,1.17+Math.floor(j/2)*.12,0,.45,.12,1.1,metal);}
 else {for(let j=0;j<(k==='crates'?3:1);j++)box((j%2-.5)*.85,Math.floor(j/2)*.76,0,.75,.75,.85,k==='ibc'?0xd8dcd4:wood);if(k==='ibc')for(const x of [-.8,0])box(x,.10,0,.045,.65,.90,metal);}
}
