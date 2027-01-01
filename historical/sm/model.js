/* Karosa ŠM 11.1630 — original procedural vehicle model, metres, +Z forward, +Y up, -X vehicle right. */
const SM17= (() => {
const T=THREE, PI=Math.PI, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const dimensions={length:11.135,width:2.5,height:3.12,wheelbase:5.5,floor:.885,axles:[3.23,-2.27],doors:[{z:4.54,w:1.13},{z:.06,w:1.18},{z:-4.38,w:1.15}]};
// 024: fixed-body mounting geometry in the model's own +Z-forward frame.
const mirrorMounts24={"-1":[[1.211,2.08,5.17],[0.2,0.04,-0.01],[0.139,0.02,0],20,-0.085],"1":[[-1.205,2.16,5.130000000000001],[-0.19,0.02,0],[-0.115,0,0],24,-0.1]};
function mirrorProfile24(side){const [a,b,c,f,p]=mirrorMounts24[side];return [[-a[0],a[1],-2.27-a[2]],[-b[0],b[1],-b[2]],[-c[0],c[1],-c[2]],f,p]}
function addMirrors24(root){
 const dark=new T.MeshStandardMaterial({color:0x202428,roughness:.53}),metal=new T.MeshStandardMaterial({color:0xaeb4b6,roughness:.43,metalness:.65}),glass=new T.MeshStandardMaterial({color:0x91abb3,metalness:.22,roughness:.24});
 const eye=new T.Vector3(...[-0.66, 2.13, -6.49]),flip=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI);
 function box(p,name,pos,size,mat){const m=new T.Mesh(new T.BoxGeometry(...size),mat);m.name=name;m.position.fromArray(pos);p.add(m);return m}
 function link(p,a,b){const d=b.clone().sub(a);if(d.length()<.001)return;const m=box(p,'arm',a.clone().add(b).multiplyScalar(.5).toArray(),[d.length()+.025,.028,.028],metal);m.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),d.normalize())}
 for(const side of [-1,1]){
  const [a,b,c,f,p]=mirrorMounts24[side],g=new T.Group();g.name='Mirror_'+side;g.position.fromArray(a);root.add(g);box(g,'mount',[0,0,0],[.105,.122,.11],dark);
  const el=new T.Vector3(...b),tip=el.clone().add(new T.Vector3(c[0],0,c[2])),head=el.clone().add(new T.Vector3(...c));link(g,new T.Vector3(),el);link(g,el,tip);link(g,tip,head);
  const h=new T.Group();h.name='Mirror_head';h.position.copy(head);g.add(h);
  const center=g.position.clone().add(head).applyQuaternion(flip);center.z+=-2.27;
  const half=Math.tan(f*Math.PI/360),out=half*.65-Math.max(.10,Math.abs(center.x)-1.25)/8;
  const n=eye.clone().sub(center).normalize().add(new T.Vector3(side*out,p,1).normalize()).normalize().applyQuaternion(flip);
  h.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(n,new T.Vector3(),new T.Vector3(0,1,0)));
  box(h,'housing',[0,0,0],[.17,.29,.078],dark);box(h,'glass',[0,0,.042],[.153,.269,.009],glass);
 }
 root.userData.mirrorMounts24=mirrorMounts24;
}
function make(lod=0){
const hi=lod===0, med=lod<=1, fine=lod<=2, seg=[20,12,8,6][lod], steps=[6,3,2,1][lod];
const root=new T.Group(); root.name='Karosa_SM11_1630_v3_LOD'+lod;
const group=(name,parent=root)=>{let o=new T.Group();o.name=name;parent.add(o);return o};
const body=group('01_Coachwork'), glassGroup=group('02_Glazing'), under=group('03_Underframe'), sal=group('04_Saloon'), cab=group('05_DriverStation'), lights=group('06_ExteriorLights'), sign=group('07_DestinationBoards'), doorGroup=group('08_DoorMechanisms'), axleGroup=group('09_Axles'), wipeGroup=group('10_Wipers');
const mat=(name,color,roughness=.6,metalness=0,extra={})=>{let m=new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide,...extra});m.name=name;return m};
const cream=mat('Livery_Cream',0xe8d8ae,.36,.15),paint=mat('Livery_Accent',0xb72d24,.34,.18),trim=mat('Polished_Aluminium',0xb8b5a6,.29,.80),chrome=mat('Chrome',0xcad3d5,.19,.95),black=mat('Rubber_Seal',0x181b1a,.85),tire=mat('Tyre',0x222522,.9),dark=mat('Underframe',0x30322d,.82,.22),rim=mat('Wheel_Steel',0x656967,.55,.63),inside=mat('Interior_Parchment',0xd1c3a0,.69),lower=mat('Interior_Lower_Panel',0x8e8b7b,.75),seat=mat('Vinyl_Seats',0x292c29,.62),seatEdge=mat('Vinyl_Seams',0x42443e,.76),floor=mat('Ribbed_Rubber',0x373a35,.95),dash=mat('Black_Dashboard',0x242627,.35,.15),dial=mat('Instrument_Dial',0x0f232a,.48),hand=mat('Needle',0xefe9d2,.47),white=mat('Ivory_Lens',0xf3ebd2,.29),rubber=mat('Dark_Rubber',0x242928,.94),glass=mat('Glazing_Clear',0xaccbd2,.10,.08,{transparent:true,opacity:hi?.15:med?.24:.78,depthWrite:false}),partition=mat('Partition_Glass',0xb2c6c0,.15,.02,{transparent:true,opacity:.18,depthWrite:false});
if(hi){let nt=canvasTex('Rubber_floor_normal',128,128,(c,W,H)=>{for(let y=0;y<H;y++){let q=Math.sin(y*Math.PI/2),ny=Math.round(128+q*36),nz=Math.round(128+127*Math.sqrt(1-(q*.28)**2));c.fillStyle='rgb(128,'+ny+','+nz+')';c.fillRect(0,y,W,1)}});nt.colorSpace=T.NoColorSpace;floor.normalMap=nt;floor.normalScale.set(.27,.27)}
const redLens=mat('Tail_Lens',0x8d211a,.29),amber=mat('Amber_Lens',0xa94a14,.26),lens=mat('Headlight_Lens',0xc7c1af,.19,.22);
const control={}, luminous={}, meshes=[];
function m(g,geo,material,x=0,y=0,z=0,name=''){let o=new T.Mesh(geo,material);o.position.set(x,y,z);o.name=name||material.name;o.castShadow=lod<2 && material!==glass && material!==partition;o.receiveShadow=true;g.add(o);meshes.push(o);return o}
let geoCache=new Map();
function rounded(x,y,w,h,r=.05,n=steps){r=Math.min(r,w/2-.0001,h/2-.0001);let pts=[];for(let i=0;i<4;i++){let cx=x+(i===0||i===3?w-r:r),cy=y+(i<2?h-r:r); // clockwise: top right, top left, bottom left, bottom right
 let start=i*PI/2;for(let j=0;j<=n;j++){let a=start+j*PI/2/n;pts.push(new T.Vector2(cx+r*Math.cos(a),cy+r*Math.sin(a)))}}
 return pts;
}
function rect(x,y,w,h){return [new T.Vector2(x,y),new T.Vector2(x+w,y),new T.Vector2(x+w,y+h),new T.Vector2(x,y+h)]}
function shape(points,holes=[]){const s=new T.Shape(points);holes.forEach(h=>s.holes.push(new T.Path(h.slice().reverse())));return s}
function patch(g,pts,holes,map,material,name){let geom=new T.ShapeGeometry(shape(pts,holes),steps);let p=geom.attributes.position,uv=geom.attributes.uv;let minX=Math.min(...pts.map(v=>v.x)),maxX=Math.max(...pts.map(v=>v.x)),minY=Math.min(...pts.map(v=>v.y)),maxY=Math.max(...pts.map(v=>v.y));for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),v=map(x,y);uv.setXY(i,(x-minX)/(maxX-minX||1),(y-minY)/(maxY-minY||1));p.setXYZ(i,...v)}geom.computeVertexNormals();return m(g,geom,material,0,0,0,name)}
function grid(g,nu,nv,fn,material,name){let p=[],uv=[],idx=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){p.push(...fn(i/nu,j/nv));uv.push(i/nu,j/nv)}for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){let a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;idx.push(a,b,d,a,d,c)}let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();return m(g,geo,material,0,0,0,name)}
function box(g,x,y,z,w,h,d,material,bevel=0,name=''){let k=[w,h,d,bevel,steps].join();let geo=geoCache.get(k);if(!geo){if(bevel>0&&lod===0){let r=Math.min(bevel,w/3,h/3,d/3),s=shape(rounded(-w/2+r,-h/2+r,w-2*r,h-2*r,Math.max(.0001,r*.55),2));geo=new T.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:1,steps:1,curveSegments:steps});geo.translate(0,0,-d/2+r);geo.computeVertexNormals()}else geo=new T.BoxGeometry(w,h,d);geoCache.set(k,geo)}return m(g,geo,material,x,y,z,name)}
function cylinder(g,x,y,z,r,h,material,axis='y',r2=r,n=seg,name=''){let key=['c',r,h,r2,n].join();let geo=geoCache.get(key);if(!geo){geo=new T.CylinderGeometry(r2,r,h,n);geoCache.set(key,geo)}let o=m(g,geo,material,x,y,z,name);if(axis==='x')o.rotation.z=PI/2;if(axis==='z')o.rotation.x=PI/2;return o}
function tube(g,points,r,material,name=''){let vs=points.map(a=>new T.Vector3(...a));let curve=new T.CurvePath();for(let i=1;i<vs.length;i++)curve.add(new T.LineCurve3(vs[i-1],vs[i]));const geom=new T.TubeGeometry(curve,Math.max(1,points.length-1),r,Math.max(4,Math.min(seg,6)),false);return m(g,geom,material,0,0,0,name)}
function rod(g,a,b,r,material){let p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p);let o=cylinder(g,...p.clone().add(q).multiplyScalar(.5).toArray(),r,v.length(),material,'y',r,Math.min(seg,8));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o}
function torus(g,x,y,z,r,t,material,axis='z'){let o=m(g,new T.TorusGeometry(r,t,Math.max(4,Math.min(6,seg)),seg*2),material,x,y,z);if(axis==='x')o.rotation.y=PI/2;if(axis==='y')o.rotation.x=PI/2;return o}
function lineProfile(y){const a=[[.30,1.15],[.44,1.21],[.75,1.239],[1.35,1.25],[2.30,1.25],[2.49,1.236],[2.57,1.219],[2.69,1.175],[2.82,1.10]];for(let i=1;i<a.length;i++)if(y<=a[i][0]){let t=clamp((y-a[i-1][0])/(a[i][0]-a[i-1][0]),0,1);return T.MathUtils.lerp(a[i-1][1],a[i][1],t)}return a.at(-1)[1]}
function endBase(y){return 5.29-.105*clamp((y-1.6)/1.22,0,1)-.055*clamp((.55-y)/.25,0,1)}
function sideP(s,z,y,delta=0){return [s*(lineProfile(y)-.055*Math.pow(clamp((Math.abs(z)-4.93)/.36,0,1),2)+delta),y,z/5.29*endBase(y)]}
function endP(s,u,y,delta=0){const f=u;return [(lineProfile(y)-.055)*f,y,s*(endBase(y)+.18*(1-Math.pow(Math.abs(f),5))+delta)]}
const doorRanges=dimensions.doors.map(d=>[d.z-d.w/2,d.z+d.w/2]).sort((a,b)=>a[0]-b[0]);
const sideRegions=s=>s<0?[[-5.29,5.29]]:[[-5.29,doorRanges[0][0]],[doorRanges[0][1],doorRanges[1][0]],[doorRanges[1][1],doorRanges[2][0]],[doorRanges[2][1],5.29]];
const yBands=[[.32,.87,paint],[.87,1.21,cream],[1.21,1.56,paint]];
// Door bottoms sit above the fixed first tread instead of sweeping through it.
const doorBottom=.615, doorBands=[[doorBottom,.87,paint],...yBands.slice(1)];
const archRadius=.632,wellRadius=.604,wellHalf=.66,wellInner=.52;
function doorLayout(i,d){const leaves=i===0?(d===-1?1:2):2;return {leaves,leafw:dimensions.doors[i].w/(i===0?3:4)}}
function applyDoors(s){control.doors.forEach((pairs,i)=>{for(let p of pairs){let ang=(s.doorPos?.[i]??0)*PI*.465;p.pivot.rotation.y=p.d*ang;if(p.child)p.child.rotation.y=-2*p.d*ang}})}
function makeStairs(){
 control.stairBoxes=[];const stairRoot=group('Stairwells',sal);
 for(let i=0;i<3;i++){
  const {z,w}=dimensions.doors[i],g=stairRoot,middleEdge=i===0?.785:.88;
  const obstacles=[];control.stairBoxes.push(obstacles);
  function stair(x,y,z,w,h,d,mat,bevel,name){box(g,x,y,z,w,h,d,mat,bevel,name);obstacles.push({name,min:[-x-w/2,y-h/2,z-d/2],max:[-x+w/2,y+h/2,z+d/2]})}
  // Actual threshold, open upper stair treads, and closed lower body skirt.
  sideStrip(1,z-w/2,z+w/2,.32,.50,paint,0,body,false);
  stair(.95,.53,z,.57,.055,w-.045,floor,0,'Lower_step');
  stair(1.232,.56,z,.026,.018,w-.055,trim,0,'Lower_nosing');
  stair((.52+middleEdge)/2,.70,z,middleEdge-.52,.055,w-.045,floor,0,'Middle_step');
  stair(middleEdge-.012,.73,z,.024,.018,w-.055,trim,0,'Middle_nosing');
  stair(.52,.875,z,.052,.020,w-.055,trim,0,'Upper_nosing');
  if(!med)box(g,.14,.85,z,.76,.07,w-.045,floor,0,'Upper_landing');
  // Vertical risers close the stairs without rising into the door sweep.
  stair(1.115,.425,z,.035,.15,w-.045,dark,0,'Lower_riser');
  stair(middleEdge-.022,.622,z,.025,.166,w-.045,lower,0,'Middle_riser');
  stair(.535,.793,z,.025,.16,w-.045,lower,0,'Upper_riser');
  if(med)for(const dir of [-1,1])stair(.90,.59,z+dir*(w/2+.033),.51,.52,.025,inside,0,'Stairwell_side');
 }
}
function makeWheelFloor(){
 const g=group('Wheel_clearance_floor',sal);
 box(g,0,.85,0,2*wellInner,.07,10.48,floor,0,'Main_aisle');
 // Cut the outboard floor for both wheel wells and for all door apertures.
 for(const s of [-1,1])for(const [a,b] of sideRegions(s)){
  let spans=[[Math.max(a,-5.24),Math.min(b,5.24)]];
  for(const ax of dimensions.axles)spans=spans.flatMap(([l,r])=>[[l,Math.min(r,ax-wellHalf)],[Math.max(l,ax+wellHalf),r]].filter(([l,r])=>r-l>.001));
  for(const [l,r] of spans)if(r>l)box(g,s*(wellInner+1.17)/2,.85,(l+r)/2,1.17-wellInner,.07,r-l,floor,0,'Outboard_floor');
 }
 // Curved closed inner wheel tubs: never a solid block across the top of a tyre.
 for(const s of [-1,1])for(const ax of dimensions.axles){
  const well=g; // static tubs share the floor's three batched materials.
  const height=z=>Math.max(.885,.51+Math.sqrt(Math.max(0,wellRadius*wellRadius-z*z)));
  const n=hi?32:16,zAt=u=>-wellHalf+2*wellHalf*u;
  grid(well,n,1,(u,v)=>[s*(wellInner+(1.17-wellInner)*v),height(zAt(u))+.025,ax+zAt(u)],lower,'Wheel_tub_top');
  grid(well,n,1,(u,v)=>[s*(wellInner+(1.17-wellInner)*v),height(zAt(u)),ax+zAt(u)],dark,'Wheel_tub_inner_curve');
  grid(well,n,1,(u,v)=>[s*wellInner,.32+(height(zAt(u))+.025-.32)*v,ax+zAt(u)],dark,'Wheel_tub_aisle_wall');
  for(const end of [-1,1])box(well,s*(wellInner+1.14)/2,.6025,ax+end*wellHalf,1.14-wellInner,.565,.016,dark,0,'Wheel_tub_end_wall');
  grid(well,n,1,(u,v)=>[s*1.17,height(zAt(u))+.025*v,ax+zAt(u)],dark,'Wheel_tub_outer_edge');
 }
}
function archY(z){let y=.32;for(const ax of dimensions.axles){let d=z-ax,R=archRadius;if(Math.abs(d)<R)y=Math.max(y,.51+Math.sqrt(R*R-d*d))}return y}
function sideStrip(s,a,b,y0,y1,material,offset=0,g=body,arch=true){
 let count=Math.max(2,Math.ceil((b-a)/([.16,.30,.48,1.4][lod]))),zs=Array.from({length:count+1},(_,i)=>a+(b-a)*i/count);
 if(arch)for(const ax of dimensions.axles){
  let n=[24,12,8,6][lod];
  for(let i=0;i<=n;i++){let z=ax+archRadius*Math.cos(i*PI/n)*.99999;if(z>a&&z<b)zs.push(z)}
  for(const y of [y0,y1])if(y>.51&&y<.51+archRadius){let dz=Math.sqrt(archRadius**2-(y-.51)**2);for(let z of [ax-dz,ax+dz])if(z>a&&z<b)zs.push(z)}
  for(let z of [ax-archRadius-.0001,ax+archRadius+.0001])if(z>a&&z<b)zs.push(z)
 }
 zs.sort((a,b)=>a-b);zs=zs.filter((z,i)=>!i||z-zs[i-1]>1e-6);
 grid(g,zs.length-1,1,(u,v)=>{let z=zs[Math.round(u*(zs.length-1))],ylo=arch?clamp(archY(z),y0,y1):y0;return sideP(s,z,ylo+(y1-ylo)*v,offset)},material)
}
const sideWins={
 '-1':[[-5.15,-3.67],[-3.57,-1.96],[-1.86,-.25],[-.15,1.46],[1.56,3.15],[3.25,4.03],[4.13,5.18]],
 '1':[[-5.22,doorRanges[0][0]-.06],[doorRanges[0][1]+.06,-2.30],[-2.20,doorRanges[1][0]-.06],[doorRanges[1][1]+.06,2.24],[2.34,doorRanges[2][0]-.06],[doorRanges[2][1]+.06,5.22]]
};
if(lod===3){
 const opaque=mat('Distant_glazing',0x40575b,.28,.16),lampOff=mat('Distant_lamp',0xc5c4b5,.28,.1,{emissive:0xffe6aa,emissiveIntensity:0}),tailOff=mat('Distant_tail',0x91241e,.28,0,{emissive:0xff3120,emissiveIntensity:0}),brakeOff=mat('Distant_brake',0x9d251b,.28,0,{emissive:0xff3120,emissiveIntensity:0}),turnOff=[-1,1].map(n=>mat('Distant_indicator_'+n,0xad5716,.28,0,{emissive:0xff9b15,emissiveIntensity:0}));
 for(const s of [-1,1]){
  for(const [a,b] of sideRegions(s)){
   let zs=[a,b,...dimensions.axles.flatMap(ax=>[-.65,-.631,-.50,-.32,0,.32,.50,.631,.65].map(d=>ax+d)).filter(z=>z>a&&z<b)].sort((x,y)=>x-y);for(const [lo,up,ma] of yBands)grid(body,zs.length-1,1,(u,v)=>{let z=zs[Math.round(u*(zs.length-1))],y=Math.min(up,Math.max(lo,archY(z)));return sideP(s,z,y+(up-y)*v)},ma);
   grid(body,2,1,(u,v)=>sideP(s,a+(b-a)*u,1.56+1.26*v),cream);
   for(const [z0,z1] of sideWins[s].filter(w=>w[0]>=a&&w[1]<=b&&w[1]-w[0]>.16)){
    patch(body,rect(z0,1.60,z1-z0,.89),[],(z,y)=>sideP(s,z,y,.012),opaque);
    if(z1-z0>.75&&z1<4.1)patch(body,rect(z0+.05,2.60,z1-z0-.1,.175),[],(z,y)=>sideP(s,z,y,.012),opaque);
   }
  }
  if(s===1)for(const [a,b] of doorRanges)grid(body,1,1,(u,v)=>sideP(s,a+(b-a)*u,2.56+.26*v),cream);
  grid(body,6,2,(u,v)=>endP(s,2*u-1,.35+2.47*v),cream);
  for(const [a,b] of [[-.94,-.02],[.02,.94]])grid(body,3,1,(u,v)=>endP(s,a+(b-a)*u,1.61+.965*v,.025),opaque);
  grid(body,6,1,(u,v)=>endP(s,2*u-1,.35+.19*v,.086+Math.sin(v*PI)*.035),paint);
  grid(body,6,1,(u,v)=>{let x=2*u-1,y=2.82+.19*(1-x*x)*v,z=s*(endBase(2.82)+.18*(1-Math.pow(Math.abs(x),5))-.055*(1-x*x)*v);return [(1.10-.055*Math.pow(clamp((Math.abs(z)-4.93)/.36,0,1),2))*x,y,z]},cream);
  for(let f of [-1,1]){for(let i of [0,1]){let p=endP(s,f*(.64+i*.185),.842,.035);let o=m(lights,new T.CircleGeometry(.11,8),s===1?lampOff:(i===0?brakeOff:tailOff),...p);if(s<0)o.rotation.y=PI}let p=endP(s,f*.90,1.49,.018);box(lights,...p,.235,.085,.025,turnOff[f<0?0:1]);}
  if(s===1)patch(body,rect(-.46,.63,.92,.4),[],(u,y)=>endP(1,u,y,.025),dark);
 }
 grid(body,6,6,(u,v)=>{let x=2*u-1,y=2.82+.19*(1-x*x),z=(v*2-1)*(endBase(2.82)+.18*(1-Math.pow(Math.abs(x),5))-.055*(1-x*x));return [(1.1-.055*Math.pow(clamp((Math.abs(z)-4.93)/.36,0,1),2))*x,y,z]},cream);
 box(body,0,3.066,0,.7,.108,.65,cream);box(under,0,.43,0,1.40,.23,10.38,dark);makeStairs();
 control.doors=[];for(let i=0;i<3;i++){let {z,w}=dimensions.doors[i],door=group('Door_'+(i+1),doorGroup),pairs=[];
  for(let d of [-1,1]){let {leaves,leafw}=doorLayout(i,d);let pivot=group('Door_'+(i+1)+(d===1?'_RearPair':'_FrontPair')+'_Hinge',door);pivot.position.set(1.237,0,z-d*w/2);let child=leaves===2?group('Inner_leaf_hinge',pivot):null;if(child)child.position.z=d*leafw;
   for(let leaf of [pivot,child].filter(Boolean)){let a=d>0?0:-leafw;for(let [lo,up,ma] of [...doorBands,[1.56,2.56,cream]])patch(leaf,rect(a+.005,lo,leafw-.01,up-lo),[],(q,y)=>[lineProfile(y)-1.237+.005,y,q],ma);patch(leaf,rect(a+.036,1.62,leafw-.072,.86),[],(q,y)=>[lineProfile(y)-1.237+.012,y,q],opaque)}
   pairs.push({pivot,child,d,leafw,leaves})}control.doors.push(pairs)}
 control.steer=[];for(let i=0;i<2;i++)for(let s of [-1,1]){let w=group((i?'Rear':'Front')+'_Wheel_'+(s>0?'R':'L'),axleGroup);w.position.set(s*.993,.51,dimensions.axles[i]);if(!i)control.steer.push(w);cylinder(w,0,0,0,.51,.25,tire,'x',.51,8);let r=m(w,new T.CircleGeometry(.27,8),rim,s*.129,0,0);r.rotation.y=s*PI/2}
 batch(root);cleanGeometry(root);correctHandedness(root);
 root.userData={dimensions,seatCount:0,lod,forward:'+Z',up:'+Y',right:'-X',left:'+X',revision:3,doorLeaves:[3,4,4]};
 addMirrors24(root);
let counts={triangles:0,meshes:0,vertices:0};root.traverse(o=>{if(o.isMesh){counts.triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;counts.vertices+=o.geometry.attributes.position.count;counts.meshes++}});
 function applyFar(s){cream.color.setHex(s.livery===1?0xe6d7b4:0xe8d8ae);paint.color.setHex(s.livery===1?0x68724a:0xb72d24);applyDoors(s);for(let a of control.steer)a.rotation.y=-(s.steer||0)*.43;lampOff.emissiveIntensity=s.low||s.high?2:0;tailOff.emissiveIntensity=s.marker||s.low||s.high?1.6:0;brakeOff.emissiveIntensity=s.brake?2.2:0;turnOff[0].emissiveIntensity=(s.left||s.hazard)&&s.blink?2:0;turnOff[1].emissiveIntensity=(s.right||s.hazard)&&s.blink?2:0}
 return {root,control,counts,luminous:{},lightPoints:{},apply:applyFar,material:{cream,paint}};
}
function ringWindow(g,win,map,insideMap,sliding=false,glassMat=glass){let [a,b,y0,y1,r]=win,outer=rounded(a,y0,b-a,y1-y0,r),inner=rounded(a+.036,y0+.034,b-a-.072,y1-y0-.068,Math.max(.025,r-.032));patch(g,outer,[inner],map,black,'Rubber_window_gasket');patch(glassGroup,inner,[],insideMap,glassMat,'Window_glass');if(med){let metalOut=rounded(a-.012,y0-.012,b-a+.024,y1-y0+.024,r+.012);patch(g,metalOut,[outer],map,trim,'Window_bead')}
 if(sliding&&lod<3){let y=y1-.27, pts=rect(a+.035,y-.015,b-a-.07,.035);patch(g,pts,[],map,black,'Sliding_window_horizontal');let x=a+(b-a)*.52;patch(g,rect(x-.015,y,.03,y1-y-.04),[],map,black,'Sliding_window_vertical');if(hi)patch(g,rect(x+.02,y+.035,.08,.026),[],map,trim,'Sliding_handle')}
 return outer;
}
for(const s of [-1,1]){
 let map=(z,y)=>sideP(s,z,y,.004),gm=(z,y)=>sideP(s,z,y,-.008);
 for(let [a,b] of sideRegions(s)){
  for(const [lo,hiY,ma] of yBands)sideStrip(s,a,b,lo,hiY,ma);
  const win=sideWins[s].filter(w=>w[0]>=a-.001&&w[1]<=b+.001&&w[1]-w[0]>.19);
  let holes=[];win.forEach(([z0,z1],i)=>{let y0=1.60,y1=2.49;holes.push(ringWindow(body,[z0,z1,y0,y1,.105],map,gm,z1-z0>.85&&i%2===0))});
  patch(body,rect(a,1.56,b-a,.98),holes,(z,y)=>sideP(s,z,y),cream,'Side_window_panel');
  let sky=win.filter(w=>w[1]-w[0]>.75 && w[1]<4.10);let holes2=[];
  sky.forEach(([a,b])=>holes2.push(ringWindow(body,[a+.05,b-.05,2.60,2.775,.075],map,gm)));
  patch(body,rect(a,2.54,b-a,.28),holes2,(z,y)=>sideP(s,z,y),cream,'Upper_skylight_panel');
  if(med){for(const yy of [.871,1.555]){let ps=[];for(let i=0;i<=Math.ceil((b-a)/(hi?.25:.6));i++){let z=T.MathUtils.lerp(a,b,i/Math.ceil((b-a)/(hi?.25:.6)));if(archY(z)>yy-.015){if(ps.length>1)tube(body,ps,.009,trim);ps=[];continue}ps.push(sideP(s,z,yy,.012))}if(ps.length>1)tube(body,ps,.009,trim)}
   if(lod===0){for(let z=a+.50;z<b-.15;z+=.80){if(dimensions.axles.some(ax=>Math.abs(ax-z)<archRadius+.34))continue;let p=sideP(s,z,.55,.014);patch(body,rounded(z-.30,.41,.60,.38,.035),[rounded(z-.292,.418,.584,.364,.028)],(z,y)=>sideP(s,z,y,.008),dark,'Service_panel_seam');box(body,p[0],.72,p[2],.013,.028,.08,trim,.004,'Service_latch')}}
  }
  if(med){ // inner panels follow door openings, no outer paint visible
   sideStrip(s,a,b,.89,1.55,lower,-.055,sal,true);
   sideStrip(s,a,b,1.55,1.60,inside,-.052,sal,false);
  }
 }
 if(s===1)for(const [a,b] of doorRanges){sideStrip(s,a,b,2.56,2.82,cream,0,body,false);if(med)sideStrip(s,a,b,2.54,2.56,black,-.012,body,false)}
 if(med)for(const ax of dimensions.axles){let path=[];for(let i=0;i<=seg;i++){let t=PI*i/seg;path.push(sideP(s,ax+.635*Math.cos(t),.51+.635*Math.sin(t),.014))}tube(body,path,.018,paint,'Flared_wheel_arch');tube(body,path.map(v=>[v[0]-s*.016,v[1]-.018,v[2]]),.009,dark,'Arch_lip')}
}
// Fore and aft panel; window openings are cut in the actual panel.
for(const s of [-1,1]){
 let ep=(u,y)=>endP(s,u,y),mp=(u,y)=>endP(s,u,y,.008),gp=(u,y)=>endP(s,u,y,-.008);
 let hol=[];for(const [a,b] of [[-.94,-.02],[.02,.94]])hol.push(ringWindow(body,[a,b,1.61,2.575,.095],mp,gp));
 grid(body,seg*2,hi?8:4,(u,v)=>ep(-1+2*u,.35+1.23*v),cream,'Lower_end_panel');
 patch(body,rect(-1,1.58,2,1.04),hol,ep,cream,'Curved_window_end_panel');
 let destHoles=[];
 {
  for(const [a,b] of [[-.88,-.54],[-.51,.51],[.54,.88]]){let o=rounded(a,2.64,b-a,.16,.045);destHoles.push(o);patch(sign,o,[],(u,y)=>endP(s,u,y,-.008),a===-.51?dash:inside,'Destination_recess');if(med)patch(sign,rounded(a-.015,2.627,b-a+.03,.187,.055),[o],mp,black,'Destination_gasket')}
 }
 patch(body,rect(-1,2.62,2,.20),destHoles,ep,cream,'Header_panel');
 if(med){ // bumper moulding with curved ends
  grid(body,seg,3,(u,v)=>{let x=-1+2*u, yy=.36+v*.17, p=endP(s,x,yy,.086+Math.sin(v*PI)*.035);return p},paint,'Curved_bumper');
  for(const x of [-.54,.54]){let p=endP(s,x,.45,.077);box(body,p[0],p[1],p[2],.077,.17,.055,black,.014,'Bumper_overrider')}
 }else grid(body,seg,2,(u,v)=>endP(s,-1+2*u,.35+v*.19,.11),paint,'Bumper');
 // roof cap above glazing, curved from side to center
 grid(body,seg,3,(u,v)=>{let x=-1+2*u,y=2.82+.19*(1-x*x)*v;let z=s*(endBase(2.82)+.18*(1-Math.pow(Math.abs(x),5))-.055*(1-x*x)*v);return [((1-v)*1.045+v*(1.10-.055*Math.pow(clamp((Math.abs(z)-4.93)/.36,0,1),2)))*x,y,z]},cream,'Roof_end_cap');
 if(med){let line=[];for(let u=-1;u<=1.001;u+=.05)line.push(endP(s,u,1.585,.012));tube(body,line,.011,trim,'Windshield_belt')}
}
// roof crown, continuous cross-section.
grid(body,seg,Math.max(6,seg),(u,v)=>{let x=-1+2*u,y=2.82+.19*(1-x*x),z=(v*2-1)*(endBase(2.82)+.18*(1-Math.pow(Math.abs(x),5))-.055*(1-x*x));return [(1.10-.055*Math.pow(clamp((Math.abs(z)-4.93)/.36,0,1),2))*x,y,z]},cream,'Crowned_roof');
if(med){for(let z of [-2.4,2.05]){box(body,0,3.025,z,.79,.07,.63,cream,.028,'Roof_vent_hatch');box(body,0,3.08,z,.69,.08,.52,cream,.025,'Roof_vent_cover')}for(const s of [-1,1]){let ps=[];for(let z=-5.15;z<=5.16;z+=hi?.4:1.0)ps.push([s*1.103,2.82,z]);tube(body,ps,.012,trim,'Roof_gutter')}}else box(body,0,3.066,0,.7,.108,.65,cream,.01,'Roof_vent');
// underside, floor and bulkheads
box(under,0,.43,0,1.40,.23,10.38,dark,.045,'Chassis');box(under,0,.65,0,1.38,.23,5.1,dark,.03,'Underfloor_engine');
makeStairs();
if(med){grid(sal,seg,Math.max(6,seg),(u,v)=>{let x=2*u-1,z=(2*v-1)*5.05;return [1.075*x,2.795+.19*(1-x*x),z]},inside,'Interior_ceiling_lining');makeWheelFloor();
 // end lower interior panels
 for(const s of [-1,1])box(sal,0,1.2,s*5.25,2.17,.64,.04,inside,.02,'Inner_end_wall')
 // roof interior thin lining is implied by body; ribbed ceiling joins
 if(hi){
   for(let z=-5;z<5.2;z+=1.55){let p=[];for(let j=0;j<=12;j++){let x=-1+j/6;p.push([x*1.08,2.79+.18*(1-x*x),z])}tube(sal,p,.008,lower,'Ceiling_seam')}
   for(let z=-5.1;z<5.1;z+=.20){box(sal,0,.888,z,.66,.003,.010,lower,0,'Rubber_floor_ridge')}
 }
}
// front radiator and inset light assemblies
let grilleZ=5.449;
if(lod<3){
 patch(body,rounded(-.48,.60,.96,.46,.09),[],(u,y)=>endP(1,u,y,.022),trim,'Radiator_surround');
 patch(body,rounded(-.44,.63,.88,.40,.07),[],(u,y)=>endP(1,u,y,.025),dark,'Radiator_inset');
 if(med){for(let j=0;j<10;j++){let y=.653+j*.037;let pts=[];for(let u=-.42;u<=.421;u+=.06)pts.push(endP(1,u,y,.039));tube(body,pts,.007,trim,'Radiator_horizontal_slats')}for(let u=-.36;u<=.37;u+=.12){let a=endP(1,u,.64,.037),b=endP(1,u,1.02,.037);rod(body,a,b,.005,trim)}}
}else patch(body,rounded(-.46,.63,.92,.4,.06),[],(u,y)=>endP(1,u,y,.027),dark);
const reflectorTex=hi?canvasTex('Headlight_reflector',128,128,(c,W,H)=>{let r=c.createRadialGradient(54,48,2,64,64,64);r.addColorStop(0,'#efeee1');r.addColorStop(.24,'#91978f');r.addColorStop(.53,'#d7d9d2');r.addColorStop(.82,'#a8aba5');r.addColorStop(.93,'#e1e2d9');r.addColorStop(1,'#73766e');c.fillStyle=r;c.fillRect(0,0,W,H);c.strokeStyle='rgba(75,82,80,.22)';c.lineWidth=1.1;for(let x=6;x<128;x+=7){c.beginPath();c.moveTo(x,0);c.lineTo(x,128);c.stroke()}}):null;
function lamp(name,color,emission,position,r,side,kind='round',w=.18,h=.1){
 let mm=mat(name+'_Emitter',color,.28,.13,{emissive:emission,emissiveIntensity:0});let x=position[0],y=position[1],z=position[2];
 if(kind==='round'){cylinder(lights,x,y,z,r*1.13,.027,chrome,'z',r*1.13,seg,name+'_Bezel');cylinder(lights,x,y,z+side*.019,r,.025,mm,'z',r,seg,name);
 if(hi&&name.match(/^(low|high)/)){mm.color.setHex(0xfaf9ee);mm.map=reflectorTex;let face=m(lights,new T.CircleGeometry(r*.97,seg*2),mm,x,y,z+side*.035,name+'_Reflector_glass');if(side<0)face.rotation.y=PI;torus(lights,x,y,z+side*.034,r*.98,.005,chrome)}
 }else{box(lights,x,y,z,w+.025,h+.025,.031,black,.014,name+'_Gasket');box(lights,x,y,z+side*.022,w,h,.027,mm,.014,name)}
 luminous[name]=mm;return {pos:new T.Vector3(x,y,z+side*.05),material:mm};
}
const lightPoints={};
for(const s of [-1,1]){
 for(const i of [0,1]){let u=s*(.64+i*.185);let p=endP(1,u,.842,.027);lightPoints[(i===0?'high':'low')+(s<0?'L':'R')]=lamp((i===0?'high':'low')+(s<0?'L':'R'),0x898c81,0xffe1ad,p,.108,1)}
 lightPoints['indicatorF'+s]=lamp('indicatorF'+s,0x9d4618,0xff8e15,endP(1,s*.90,1.49,.018),0,1,'rect',.235,.085);
 lightPoints['markerF'+s]=lamp('markerF'+s,0xd4cbb7,0xffeac4,endP(1,s*.87,2.62,.02),.033,1);
 // Identical lower lamp positions as the front, but red rear lenses.
 lightPoints['brake'+s]=lamp('brake'+s,0xa1271c,0xff3926,endP(-1,s*.64,.842,.027),.108,-1);
 lightPoints['tail'+s]=lamp('tail'+s,0x8c1818,0xff2921,endP(-1,s*.825,.842,.027),.108,-1);
 lightPoints['indicatorR'+s]=lamp('indicatorR'+s,0xab591b,0xff8d14,endP(-1,s*.90,1.49,.018),0,-1,'rect',.235,.085);
 lightPoints['markerR'+s]=lamp('markerR'+s,0x8c1818,0xff2921,endP(-1,s*.87,2.62,.02),.033,-1);
 if(med){lamp('reflector'+s,0x721609,0x000000,endP(-1,s*.84,.51,.025),.046,-1);
 cylinder(lights,s*.85,.29,5.44,.063,.071,lens,'z',.063,seg,'Auxiliary_light')}
}
// The rear lower end panel remains smooth: no grille, ventilation slots or false engine cover.
if(lod<3){box(body,0,.53,5.47,.40,.105,.033,black,.012,'Empty_plate_holder');box(body,0,.53,-5.47,.40,.105,.033,black,.012,'Empty_rear_plate_holder');}
// door leaves: two pairs of folding wings, actual opening in body.
control.doors=[];
for(let i=0;i<3;i++){let {z,w}=dimensions.doors[i],door=group('Door_'+(i+1),doorGroup),pairs=[];
 for(const d of [-1,1]){
  const {leaves,leafw}=doorLayout(i,d);
  const pivot=group('Door_'+(i+1)+(d===1?'_RearPair':'_FrontPair')+'_Hinge',door);pivot.position.set(1.237,0,z-d*w/2);
  const child=leaves===2?group('Inner_leaf_hinge',pivot):null;if(child)child.position.z=d*leafw;
  function leaf(parent,which){
   let a=d>0?0:-leafw,b=a+leafw;
   const map=(q,y)=>[lineProfile(y)-1.237+.005,y,q];
   const p=(u,y)=>[lineProfile(y)-1.237-.009,y,u];
   // series of panels with trim surrounding authentic vertical opening
   for(const [lo,up,ma] of doorBands)patch(parent,rect(a+.006,lo,leafw-.012,up-lo),[],map,ma,'Door_livery_panel');
   let outer=rounded(a+.039,1.61,leafw-.078,.88,.064),inner=rounded(a+.054,1.631,leafw-.108,.838,.049);
   patch(parent,rect(a+.006,1.56,leafw-.012,1.00),[outer],map,cream,'Door_upper_frame');
   patch(parent,outer,[inner],(q,y)=>[lineProfile(y)-1.237+.012,y,q],black,'Door_glass_seal');
   patch(parent,inner,[],p,glass,'Door_glass');
   if(i===0&&d===-1&&which===0&&med){patch(parent,rounded(a+.055,.65,leafw-.11,.43,.045),[],(q,y)=>[lineProfile(y)-1.237+.009,y,q],black,'Lower_door_window_frame');patch(parent,rounded(a+.075,.67,leafw-.15,.39,.031),[],(q,y)=>[lineProfile(y)-1.237+.013,y,q],glass,'Lower_door_window')}
   if(med){for(const q of [a+.006,b-.006]){let ps=[doorBottom,.75,1.35,2.30,2.49,2.56].map(y=>map(q,y));if(hi)tube(parent,ps,.012,black,'Door_vertical_rubber');else rod(parent,map(q,doorBottom),map(q,2.56),.012,black)}for(let yy of [doorBottom+.012,2.55])rod(parent,map(a,yy),map(b,yy),.011,black);
    box(parent,-.034,1.38,(a+b)/2,.026,.13,.025,trim,.005,'Inner_door_handle')}
  }leaf(pivot,0);if(child)leaf(child,1);pairs.push({pivot,child,d,leafw,leaves});
 }control.doors.push(pairs);
}
// Running gear: tyre lathe and steel dished hub.
control.steer=[];
for(let a=0;a<2;a++){let z=dimensions.axles[a];cylinder(under,0,.50,z,.10,1.98,dark,'x');
 for(let s of [-1,1]){
  const wheel=group((a?'Rear':'Front')+'_Wheel_'+(s>0?'R':'L'),axleGroup);wheel.position.set(s*.993,.51,z);if(a===0)control.steer.push(wheel);
  if(lod===3){cylinder(wheel,0,0,0,.51,.25,tire,'x',.51,10);cylinder(wheel,s*.13,0,0,.26,.02,rim,'x',.26,10);continue}
  const profile=[[.26,-.127],[.40,-.141],[.48,-.114],[.505,-.074],[.51,.073],[.49,.113],[.43,.144],[.29,.129],[.26,.105]].map(p=>new T.Vector2(...p));let geo=new T.LatheGeometry(profile,seg*2);let o=m(wheel,geo,tire);o.rotation.z=PI/2; 
  cylinder(wheel,0,0,0,.288,.253,rim,'x',.288,seg*2);cylinder(wheel,s*.137,0,0,.225,.043,dark,'x');cylinder(wheel,s*.16,0,0,.12,.08,rim,'x',.12,seg);
  if(med){torus(wheel,s*.148,0,0,.269,.012,trim,'x');for(let i=0;i<10;i++){let ang=i*PI/5;let yy=.176*Math.sin(ang),zz=.176*Math.cos(ang);cylinder(wheel,s*.169,yy,zz,.023,.023,dark,'x',.023,8);if(hi)cylinder(wheel,s*.181,yy,zz,.013,.018,trim,'x',.013,6)}}
  if(hi){for(let i=0;i<12;i++){let ang=i*PI/6;cylinder(wheel,s*.142,.237*Math.sin(ang),.237*Math.cos(ang),.025,.006,dark,'x',.025,8)}
   for(let i=0;i<seg*2;i++){let ang=i*PI/seg;let p=[0,.508*Math.cos(ang),.508*Math.sin(ang)];let o=box(wheel,...p,.15,.008,.023,rubber,0,'Tread_sipe');o.rotation.x=ang}
  }
  if(a===1&&med)cylinder(wheel,-s*.145,0,0,.502,.185,tire,'x',.502,seg*2,'Inner_dual_tyre');
 }
}
if(med){ // mirrors with articulated arms and chrome housings
 for(let s of [-1,1]){let base=endP(1,s*.52,1.60,.045);let g=group('Wiper_'+s,wipeGroup);g.position.set(...base);rod(g,[0,0,0],[-s*.20,.52,-.005],.009,black);rod(g,[-s*.20,.28,-.005],[-s*.20,.74,-.018],.013,black);control['wiper'+s]=g}
}
// Decorated destination signs and dash instrument textures are original canvas artwork.
function canvasTex(name,w,h,draw){let c=document.createElement('canvas');c.width=w;c.height=h;let ctx=c.getContext('2d');draw(ctx,w,h);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.name=name;t.anisotropy=4;return t}
function board(text,w,h){return canvasTex('Board_'+text,512,128,(c,W,H)=>{c.fillStyle='#e3d8b8';c.fillRect(0,0,W,H);c.fillStyle='#1d2829';c.font='bold 54px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(text,W/2,H/2,W-16)})}
const signMat=mat('Destination_text',0xffffff,.75,0,{map:board('MARTIN',512,128),emissive:0xffe9bd,emissiveIntensity:0});
const routeMat=mat('Route_text',0xffffff,.8,0,{map:board('10',128,128)});
control.signMat=signMat;
// Passenger seats: 18 left, 8 right and 3 rear = 29.
let seatCount=0;
function passengerSeat(x,z,raised=false,rot=0){
 let y=raised?1.03:.885,g=group('Passenger_seat_'+(++seatCount),sal);g.position.set(x,y,z);g.rotation.y=rot;
 box(g,0,.465,0,.435,.115,.405,seat,.043,'Vinyl_cushion');
 let back=box(g,0,.705,-.173,.435,.39,.09,seat,.045,'Vinyl_backrest');back.rotation.x=-.11;
 if(hi){box(g,0,.50,.002,.398,.018,.365,seatEdge,.009,'Cushion_piping');for(let s of [-1,1]){rod(g,[s*.165,.04,.12],[s*.165,.41,.13],.017,trim);rod(g,[s*.165,.04,-.13],[s*.165,.42,-.13],.017,trim);rod(g,[s*.169,.38,-.16],[s*.169,.89,-.21],.016,trim);rod(g,[s*.20,.09,-.13],[s*.20,.09,.13],.015,trim)}}
 else box(g,0,.25,0,.32,.40,.10,trim,0,'Seat_support');
}
if(med){
 for(let z of [3.26,2.38,1.51,.64,-.25,-1.12,-2.00,-2.89,-3.77])for(let x of [-.87,-.40])passengerSeat(x,z,dimensions.axles.some(a=>Math.abs(a-z)<.55));
 for(let z of [3.33,2.43,1.55,.97,-.96,-1.82,-2.66,-3.38])passengerSeat(.84,z,dimensions.axles.some(a=>Math.abs(a-z)<.55));
 for(let x of [-.87,-.39,.09])passengerSeat(x,-5.00,false);
 // Saloon overhead rail and upright grab bars, unpainted metal with dark sleeves.
 for(const x of [-.72,.72]){rod(sal,[x,2.62,-4.95],[x,2.62,3.98],.020,trim);for(let z=-4.5;z<4;z+=1.55)rod(sal,[x,2.62,z],[x,2.91,z],.014,trim)}
 for(const d of dimensions.doors){for(const dir of [-1,1]){let z=d.z+dir*(d.w/2+.065);rod(sal,[.57,.90,z],[.57,2.69,z],.026,trim);if(hi)rod(sal,[.57,1.21,z],[.57,1.67,z],.032,rubber);rod(sal,[.57,1.62,z],[1.18,1.62,z],.018,trim)}}
 const fluoro=mat('Saloon_fluorescent',0xe8e5ce,.45,0,{emissive:0xffe7be,emissiveIntensity:0});control.saloonMat=fluoro;
 for(let z of [-3.88,-1.9,.12,2.15,3.8]){box(sal,0,2.91,z,.23,.06,.65,trim,.026,'Fluorescent_housing');box(sal,0,2.866,z,.18,.036,.58,fluoro,.012,'Fluorescent_diffuser')}
 if(hi){for(let z of [-2.4,2.05]){box(sal,0,2.92,z,.62,.045,.48,lower,.02,'Inner_roof_vent');for(let j=0;j<7;j++)box(sal,0,2.891,z-.16+j*.05,.48,.009,.017,dark,.002,'Vent_slats')}}
 // Driver platform and beige sidewall
 if(hi){box(cab,-.66,.92,4.60,1.03,.07,1.20,floor,.01,'Driver_platform');box(cab,-1.15,1.28,4.60,.07,.63,1.19,inside,.018,'Cab_sidewall');
 box(cab,-.66,1.22,3.88,1.04,.67,.07,lower,.02,'Cab_partition_lower');rod(cab,[-1.13,1.56,3.88],[-.16,1.56,3.88],.026,black);
 rod(cab,[-.17,.92,3.88],[-.17,2.83,3.88],.032,trim);box(cab,-.67,1.96,3.88,.94,.75,.015,partition,.009,'Cab_partition_glazing');
 // wide black top, cream instrument face mounted in sculpted angled pods
 box(cab,-.04,1.49,5.08,2.21,.19,.41,dash,.065,'Dashboard_top');box(cab,-.07,1.32,5.13,2.18,.25,.31,inside,.026,'Dashboard_lower_trim');
 let panel=group('Instrument_panel',cab);panel.position.set(-.65,1.57,4.91);panel.rotation.x=-.28;
 box(panel,0,0,0,1.01,.385,.105,dash,.085,'Instrument_binnacle');box(panel,0,.008,-.064,.91,.313,.021,inside,.050,'Ivory_instrument_insert');
 control.needles=[];control.gaugeMats=[];
 function gaugeTex(max,label,unit){return canvasTex('Dial_'+label,256,256,(c,W,H)=>{c.fillStyle='#192e37';c.beginPath();c.arc(128,128,127,0,2*PI);c.fill();c.strokeStyle='#e7e5d4';c.fillStyle='#e7e5d4';c.textAlign='center';c.textBaseline='middle';
 for(let i=0;i<=20;i++){let a=PI*.77+i*PI*1.46/20;let r=i%5===0?94:104;c.lineWidth=i%5===0?3.5:1.75;c.beginPath();c.moveTo(128+Math.cos(a)*r,128+Math.sin(a)*r);c.lineTo(128+Math.cos(a)*115,128+Math.sin(a)*115);c.stroke();if(i%5===0){c.font='20px Arial';c.fillText(String(Math.round(max*i/20)),128+Math.cos(a)*77,128+Math.sin(a)*77)}}c.font='18px Arial';c.fillText(label,128,165);c.font='13px Arial';c.fillText(unit,128,185)})}
 function gauge(x,y,r,max,label,unit){cylinder(panel,x,y,-.079,r+.012,.023,chrome,'z',r+.012,seg*2,label+'_bezel');
 const faceMat=mat('Dial_'+label,0xffffff,.72,0,{map:gaugeTex(max,label,unit),emissive:0xd9c699,emissiveIntensity:0});faceMat.emissiveMap=faceMat.map;control.gaugeMats.push(faceMat);
 let face=m(panel,new T.CircleGeometry(r,seg*2),faceMat,x,y,-.095,label+'_dial');face.rotation.y=PI;
 let needleG=group('Needle_'+label,panel);needleG.position.set(x,y,-.108);box(needleG,0,r*.39,0,.006,r*.90,.004,hand,.001,'Needle');cylinder(needleG,0,0,-.004,.012,.008,black,'z',.012,12);needleG.rotation.z=2.27;control.needles.push(needleG);}
 gauge(.11,.024,.123,80,'km/h','');gauge(-.14,.080,.063,10,'bar','I');gauge(-.14,-.066,.062,10,'bar','II');gauge(.345,.082,.054,120,'°C','');gauge(.345,-.062,.054,4,'palivo','');
 control.indicators=[];for(let i=0;i<6;i++){let x=-.385+((i%2)*.094),y=.117-Math.floor(i/2)*.103;let ma=mat('Warning_'+i,i===2?0x145732:i===3?0x234a82:0x7d2018,.32,0,{emissive:i===2?0x63ff75:i===3?0x519bf7:0xff4728,emissiveIntensity:0});control.indicators.push(ma);if(i%2===0)cylinder(panel,x,y,-.085,.024,.022,ma,'z',.024,14);else box(panel,x,y,-.085,.048,.045,.023,ma,.006,'Warning_lens')}
 const switches=group('Toggle_switches',cab);switches.position.set(-.65,1.345,4.87);control.switches=[];
 for(let i=0;i<9;i++){let x=-.41+i*.097;box(switches,x,0,0,.07,.075,.05,dash,.009,'Switch_socket');let sw=group('Switch_'+i,switches);sw.position.set(x,0,-.035);rod(sw,[0,0,0],[0,.035,-.04],.012,chrome);box(sw,0,.033,-.044,.033,.026,.024,black,.006,'Toggle_tip');control.switches.push(sw)}
 // Two-spoke large thin period wheel (photographs); tilt toward driver.
 const wheelMount=group('Steering_column',cab);wheelMount.position.set(-.66,1.00,4.61);rod(wheelMount,[0,0,.12],[0,.80,-.10],.038,dark);cylinder(wheelMount,0,.14,.08,.063,.12,trim,'y');
 const steer=group('Steering_wheel',cab);steer.position.set(-.66,1.75,4.515);steer.rotation.x=PI*.29;
 const spin=group('Steering_rotation',steer);control.wheel=spin;torus(spin,0,0,0,.286,.018,dash);
 for(const dir of [-1,1]){let o=box(spin,0,dir*.137,0,.066,.26,.027,dash,.019,'Steering_spoke');box(spin,0,dir*.135,-.017,.044,.21,.012,trim,.006,'Spoke_insert')}
 cylinder(spin,0,0,-.022,.069,.043,dash,'z');cylinder(spin,0,0,-.05,.037,.009,trim,'z');
 // seat & pedestal
 box(cab,-.65,1.02,4.14,.37,.20,.42,trim,.025,'Driver_seat_base');box(cab,-.65,1.24,4.14,.55,.18,.50,seat,.050,'Driver_seat_cushion');box(cab,-.65,1.57,3.91,.54,.56,.14,seat,.060,'Driver_seat_back');
 // pedals, gear selector, handbrake, side manual window crank
 control.pedals=[];for(let x of [-.46,-.74]){let g=group(x===-.46?'Accelerator_pedal':'Brake_pedal',cab);g.position.set(x,1.02,4.94);let o=box(g,0,0,0,.13,.245,.045,rubber,.015,'Pedal');o.rotation.x=-.50;if(hi)for(let y=0;y<4;y++)box(g,0,-.06+y*.04,-.03-y*.016,.10,.009,.008,trim);control.pedals.push(g)}
 box(cab,-.13,1.29,4.77,.16,.12,.17,dash,.014,'Gear_selector_base');let sel=group('Praga_selector_pivot',cab);sel.position.set(-.13,1.35,4.77);rod(sel,[0,0,0],[0,.17,-.04],.017,chrome);box(sel,0,.19,-.04,.064,.045,.065,black,.015,'Selector_knob');control.gear=sel;
 let pb=group('Parking_brake_pivot',cab);pb.position.set(-.94,1.08,4.17);rod(pb,[0,0,0],[0,.36,.10],.021,dark);box(pb,0,.37,.09,.067,.042,.08,black,.013,'Parking_brake_handle');control.park=pb;
 rod(cab,[-1.12,1.52,4.43],[-1.08,1.56,4.54],.014,chrome);cylinder(cab,-1.06,1.56,4.54,.02,.05,black,'x');
 // interior mirror
 rod(cab,[.26,2.83,5.02],[.26,2.64,4.98],.013,trim);box(cab,.26,2.62,4.97,.25,.12,.04,chrome,.018,'Interior_mirror');
 }else{box(cab,-.65,1.31,4.14,.55,.44,.49,seat);box(cab,-.65,1.62,3.91,.54,.53,.10,seat);box(cab,0,1.48,5.08,2.1,.20,.35,dash);torus(cab,-.65,1.72,4.55,.28,.018,dash);box(cab,-.66,1.25,3.88,1.04,.67,.07,lower)}
}
// Weld static siblings per material while retaining articulated groups and material names.
// Geometries always carry position/normal/uv so stock glTF viewers can import.
// Correct authoring handedness: looking forward (+Z), vehicle right is -X.
// Bake reflections into vertices and poses, not a negative-scale root; preserve text orientation.
function correctHandedness(root){
 const cache=new Map(),reflect=new T.Matrix4().makeScale(-1,1,1);
 root.traverse(o=>{
  o.position.x*=-1;let q=o.quaternion;o.quaternion.set(q.x,-q.y,-q.z,q.w);
  if(!o.isMesh)return;
  const text=/^(Destination_text|Route_text|Dial_)/.test(o.material.name);
  let key=o.geometry.uuid+'_'+text,geo=cache.get(key);
  if(!geo){
   geo=o.geometry.clone();geo.applyMatrix4(reflect);
   let ix=geo.index;for(let i=0;i<ix.count;i+=3){let b=ix.getX(i+1);ix.setX(i+1,ix.getX(i+2));ix.setX(i+2,b)}ix.needsUpdate=true;
   if(text&&geo.attributes.uv){let uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i));uv.needsUpdate=true}
   geo.computeBoundingBox();geo.computeBoundingSphere();cache.set(key,geo);
  }
  o.geometry=geo;
 });
}
function cleanGeometry(root){let done=new Set();root.traverse(o=>{if(!o.isMesh||done.has(o.geometry))return;let g=o.geometry;done.add(g);let p=g.attributes.position,n=g.attributes.normal,idx=g.index,keep=[];let a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();for(let i=0;i<(idx?.count||p.count);i+=3){let ia=idx?idx.getX(i):i,ib=idx?idx.getX(i+1):i+1,ic=idx?idx.getX(i+2):i+2;a.fromBufferAttribute(p,ia);b.fromBufferAttribute(p,ib).sub(a);c.fromBufferAttribute(p,ic).sub(a);if(b.cross(c).lengthSq()>1e-18)keep.push(ia,ib,ic)}g.setIndex(keep);if(n)for(let i=0;i<n.count;i++){a.fromBufferAttribute(n,i);if(a.lengthSq()<1e-12)a.set(0,1,0);else a.normalize();n.setXYZ(i,a.x,a.y,a.z)} });}
function batch(g,recursive=true){if(recursive)g.children.filter(x=>x.isGroup).forEach(x=>batch(x));let by=new Map();for(let x of g.children){if(!x.isMesh)continue;let key=x.material.uuid; if(!by.has(key))by.set(key,[]);by.get(key).push(x)}
 for(let arr of by.values()){if(arr.length<2)continue;let pp=[],nn=[],uv=[],ix=[],N=0;for(let o of arr){o.updateMatrix();let p=o.geometry.attributes.position,n=o.geometry.attributes.normal,u=o.geometry.attributes.uv,matN=new T.Matrix3().getNormalMatrix(o.matrix);for(let i=0;i<p.count;i++){let v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrix),no=n?new T.Vector3().fromBufferAttribute(n,i).applyNormalMatrix(matN):new T.Vector3(0,1,0);pp.push(...v.toArray());nn.push(...no.toArray());uv.push(u?u.getX(i):0,u?u.getY(i):0)}let idx=o.geometry.index;for(let i=0;i<(idx?idx.count:p.count);i++)ix.push(N+(idx?idx.getX(i):i));N+=p.count;g.remove(o);}
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pp,3));geo.setAttribute('normal',new T.Float32BufferAttribute(nn,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);let o=m(g,geo,arr[0].material,0,0,0,g.name+'_'+arr[0].material.name);o.castShadow=arr[0].castShadow;}
}
// bake chairs into saloon as static geometry, preserve exact count metadata.
for(const g of sal.children.filter(x=>x.name.startsWith('Passenger_seat_'))){g.updateMatrix();for(let o of [...g.children]){o.applyMatrix4(g.matrix);sal.add(o)}sal.remove(g)}
batch(root);cleanGeometry(root);correctHandedness(root);
root.userData={dimensions,seatCount,lod,forward:'+Z',up:'+Y',right:'-X',left:'+X',revision:3,doorLeaves:[3,4,4]};
addMirrors24(root);
let counts={triangles:0,meshes:0,vertices:0};
root.traverse(o=>{if(o.isMesh){counts.triangles+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3;counts.vertices+=o.geometry.attributes.position.count;counts.meshes++}});
function livery(n){cream.color.setHex(n===1?0xe6d7b4:0xe8d8ae);paint.color.setHex(n===1?0x68724a:0xb72d24)}
function apply(s,dt=1){livery(s.livery||0);applyDoors(s);
 for(let a of control.steer)a.rotation.y=-(s.steer||0)*.43;if(control.wheel)control.wheel.rotation.z=-PI/2+(s.steer||0)*PI*1.2;
 if(control.needles)control.needles.forEach((n,i)=>n.rotation.z=2.27-(s.gauge||0)*4.54*(i===0?1:.72+i*.045));
 if(control.gaugeMats)for(let m of control.gaugeMats)m.emissiveIntensity=s.dash?.34:0;
 if(control.indicators)control.indicators.forEach((m,i)=>m.emissiveIntensity=s.test?(i%2?1.7:2.4):0);
 if(control.switches)control.switches.forEach((o,i)=>o.rotation.x=(i===0?s.saloon:i===1?s.dash:i===2?s.low:i===3?s.high:i===4?s.test:s.doorPos?.[i-5]>.5)?-.4:.3);
 if(control.gear)control.gear.rotation.x=(s.gear==='D'?.32:s.gear==='R'?-.32:0);if(control.park)control.park.rotation.x=s.park?-.43:0;if(control.pedals)control.pedals.forEach((g,i)=>g.rotation.x=(i===0?s.accel||0:s.pedalBrake||0)*.24);
 if(control.saloonMat){control.saloonMat.emissiveIntensity=s.saloon?2.8:0;for(let ma of [inside,lower,seat,floor]){ma.emissive.copy(ma.color);ma.emissiveIntensity=s.saloon?.20:0}}
 signMat.emissiveIntensity=s.sign?.7:0;
 for(const [name,ma] of Object.entries(luminous)){let on=name.startsWith('low')?s.low||s.high:name.startsWith('high')?s.high:name.startsWith('marker')||name.startsWith('tail')?s.marker||s.low||s.high:name.startsWith('brake')?s.brake:name.startsWith('indicator')?(s.hazard||(s.left&&name.endsWith('-1'))||(s.right&&name.endsWith('1')&&!name.endsWith('-1')))&&s.blink:false;ma.emissiveIntensity=on?(name.startsWith('low')||name.startsWith('high')?3.4:2.2):0;}
 if(control['wiper1'])for(let dir of [-1,1])control['wiper'+dir].rotation.z=s.wipers?-dir*Math.sin(s.time*3)*.65:0;
}
for(const light of Object.values(lightPoints))light.pos.x*=-1;
return {root,control,counts,luminous,lightPoints,apply,material:{cream,paint}};
}
return {make,dimensions,mirrorProfile24};
})();
