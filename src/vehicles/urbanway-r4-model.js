/* Martin SIM – R3 hard-surface Iveco Urbanway 12M CNG 2021 vehicle asset. Metres, +X right, -Z forward, +Y up. */
const URBAN = (() => {
const T=THREE, PI=Math.PI, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const dim={length:12,width:2.5,height:3.299,wheelbase:6.12,axles:[-3.40,2.72],floor:[.32,.33,.34],tyreRadius:.478,doors:[{z:-5.05,w:1.26},{z:-.15,w:1.28},{z:4.71,w:1.28}],seats:25};
function make(lod=0){
const hi=lod===0,near=lod<2,mid=lod===2,n=[32,20,12,8][lod],root=new T.Group();root.name='Iveco_Urbanway_12_CNG_2021_LOD'+lod;
const group=(name,parent=root)=>{let g=new T.Group();g.name=name;parent.add(g);return g};
const body=group('01_Coachwork'),glz=group('02_Glazing'),chassis=group('03_Underframe'),sal=group('04_Saloon'),cab=group('05_Cab_mount'),lamp=group('06_Exterior_lights'),sign=group('07_Bustec_LED'),doors=group('08_Door_mechanisms'),axle=group('09_Axles'),mir=group('10_Mirrors'),wipe=group('11_Wipers');
const mat=(name,color,roughness=.64,metalness=0,extra={})=>{let m=new T.MeshStandardMaterial({name,color,roughness,metalness,side:T.DoubleSide,...extra});return m};
const paint=mat('Green_lacquer',0x46aa20,.26,.08), black=mat('Black_glazing_mask',0x12191b,.32,.08), seal=mat('Rubber_window_seal',0x161a1a,.9), silver=mat('Brushed_aluminium',0xd2d8d8,.29,.55), chrome=mat('Polished_reflector',0xe1e5e5,.16,.62), dark=mat('Engine_grille',0x232627,.58,.08), bumper=mat('Bumper',0x15191a,.66), tire=mat('Tyre_rubber',0x222522,.92),rim=mat('Wheel_steel',0x858d90,.47,.61),floor=mat('Floor_rubber',0x42494a,.92),liner=mat('Interior_grey',0xc3c8c0,.76),lowliner=mat('Interior_lower_panel',0x8c9794,.76),rail=mat('Handrails_yellow',0xe8c24d,.35,.2),seat=mat('Seat_upholstery',0x46685b,.91),seatback=mat('Seat_shell',0x777e78,.67),head=mat('Driver_vinyl',0x353c3a,.88),glass=mat('Glazing',near?0x547680:0x283a40,.12,.08,{transparent:near,opacity:near?.39:1,depthWrite:!near}), partition=mat('Partition_glass',0xbad0cc,.15,.02,{transparent:true,opacity:.18,depthWrite:false}), mirror=mat('Reflective_surface',0xa5bac1,.07,.87);
function tex(name,w,h,draw){let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);let t=new T.CanvasTexture(c);t.name=name;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
function liveryArt(right){return tex(right?'Martin_green_livery_R2':'Martin_green_livery_L2',2048,256,(c,w,h)=>{
 c.fillStyle='#46aa20';c.fillRect(0,0,w,h);
 // Reconstructed smooth Turiec motif. Retain blank front/rear panel regions.
 c.save();if(right){c.translate(w,0);c.scale(-1,1)}c.fillStyle='#f7f8ef';
 c.beginPath();c.moveTo(615,194);c.bezierCurveTo(760,188,787,87,872,85);c.bezierCurveTo(965,87,939,180,1045,188);c.bezierCurveTo(1135,193,1183,131,1263,145);c.bezierCurveTo(1406,169,1507,98,1615,123);c.bezierCurveTo(1730,144,1805,177,2008,142);c.lineTo(2008,168);c.bezierCurveTo(1800,204,1736,161,1615,147);c.bezierCurveTo(1500,126,1406,194,1263,170);c.bezierCurveTo(1183,158,1135,216,1045,210);c.bezierCurveTo(917,201,935,116,872,112);c.bezierCurveTo(789,107,760,205,615,206);c.closePath();c.fill();
 // Simplified local architectural silhouettes: independent original graphical reconstruction.
 for(let [x,y,a,b] of [[820,71,32,28],[854,55,26,45],[881,67,48,29],[1151,130,38,28],[1190,117,43,35],[1234,125,36,26],[1532,106,38,34],[1571,95,32,44],[1605,109,40,30]]){c.fillRect(x,y,a,b);c.beginPath();c.moveTo(x-3,y);c.lineTo(x+a/2,y-9);c.lineTo(x+a+3,y);c.fill();c.fillStyle='#46aa20';for(let i=5;i<a-3;i+=10)c.fillRect(x+i,y+9,4,8);c.fillStyle='#f7f8ef'}
 c.restore();
 c.fillStyle='#f5f8ee';c.font='bold 43px Urbanway Sans, Arial';c.textAlign='center';c.fillText('DPMM',right?1690:365,49,164);c.font='bold 15px Urbanway Sans, Arial';c.fillText('DOPRAVNÝ PODNIK MESTA MARTIN',right?1690:365,73,170);
})}
const artLeft=liveryArt(false), artRight=liveryArt(true);
const headerArt=tex('DPMM_CNG_header',1024,64,(c,w,h)=>{c.fillStyle='#192124';c.fillRect(0,0,w,h);c.fillStyle='#f4f6ed';c.font='bold 29px Urbanway Sans, Arial';c.textBaseline='middle';c.fillText('DPMM',20,h/2);c.font='21px Urbanway Sans, Arial';c.fillText('jazdí na alternatívne palivo CNG',155,h/2)});
const headerMat=mat('Operator_CNG_header',0xffffff,.34,.08,{map:headerArt});

const painted=[mat('Martin_livery_left',0xffffff,.27,.08,{map:artLeft}),mat('Martin_livery_right',0xffffff,.27,.08,{map:artRight})];
if(hi){seat.map=tex('Green_woven_seat',128,128,(c,w,h)=>{c.fillStyle='#486c59';c.fillRect(0,0,w,h);for(let y=0;y<h;y+=8)for(let x=0;x<w;x+=8){c.fillStyle=(x+y)%24===0?'#72977b':'#36584c';c.fillRect(x+(y%3),y,3,5)}});seat.color.setHex(0xffffff);let t=tex('Floor_normal',64,64,(c,w,h)=>{for(let y=0;y<h;y++){c.fillStyle='rgb(128,'+(128+Math.round(22*Math.sin(y*PI/2)))+',250)';c.fillRect(0,y,w,1)}});t.colorSpace=T.NoColorSpace;floor.normalMap=t;floor.normalScale.set(.27,.27)}
const L={};function luminous(name,c,emit){return L[name]=mat(name,c,.25,.12,{emissive:emit,emissiveIntensity:0})}
const drl=luminous('DRL_white',0xd6dedc,0xf5faff),low=luminous('Low_beam',0xc4d1d2,0xfff0cc),high=luminous('High_beam',0xbac7c7,0xf4f8ff),tail=luminous('Rear_tail_red',0xa82b25,0xff2118),brake=luminous('Brake_red',0x831c18,0xff251a),reverse=luminous('Reverse_white',0xc8d3d5,0xf2f6ff),markers=luminous('Side_amber',0xb16c1e,0xffa819),turn=[luminous('Turn_left',0xa35d19,0xffaf14),luminous('Turn_right',0xa35d19,0xffaf14)],salLamp=luminous('Saloon_strip',0xc3c9b9,0xffefd0);
const cache=new Map(),control={doors:[],steer:[],spin:[],wipers:[],mirrors:[]};
const driverEye=new T.Vector3(-.65,1.94,-4.88);
const wiperSweep=1.16;
function doorPose(d,progress){let t=clamp(progress,0,1),a=t*PI*88/180,si=Math.sin(a),co=Math.cos(a);return {position:[1.217-(d.len/2+.033)*si,0,d.hingeZ+d.dir*(d.len/2*co)],rotation:[0,d.dir*a,0]}}
function mesh(g,geo,ma,x=0,y=0,z=0,name=ma.name){let o=new T.Mesh(geo,ma);o.name=name;o.position.set(x,y,z);o.castShadow=!ma.transparent;o.receiveShadow=true;g.add(o);return o}
function grid(g,nu,nv,fn,ma,name,uvfn,flip=false){
 let p=[],u=[],ix=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){let a=i/nu,b=j/nv;p.push(...fn(a,b));u.push(...(uvfn?uvfn(a,b):[a,b]))}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){let a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;ix.push(...(flip?[a,d,b,a,c,d]:[a,b,d,a,d,c]))}
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(u,2));geo.setIndex(ix);geo.computeVertexNormals();return mesh(g,geo,ma,0,0,0,name)
}
function box(g,x,y,z,w,h,d,ma,r=0,name=ma.name){let k=[w,h,d,r,lod].join(',');let geo=cache.get(k);if(!geo){if(r&&near){r=Math.min(r,w*.22,h*.22,d*.22);let s=new T.Shape();let a=w/2-r,b=h/2-r;s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.closePath();geo=new T.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelSegments:hi?3:1,steps:1});geo.translate(0,0,-d/2+r)}else geo=new T.BoxGeometry(w,h,d);cache.set(k,geo)}return mesh(g,geo,ma,x,y,z,name)}
function cyl(g,x,y,z,r,h,ma,axis='y',r2=r,nseg=n,name=ma.name){let k=['c',r,h,r2,nseg].join(',');let geo=cache.get(k);if(!geo){geo=new T.CylinderGeometry(r2,r,h,nseg);cache.set(k,geo)}let o=mesh(g,geo,ma,x,y,z,name);if(axis==='x')o.rotation.z=PI/2;if(axis==='z')o.rotation.x=PI/2;return o}
function rod(g,a,b,r,ma,name){let p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p);let o=cyl(g,...p.clone().add(q).multiplyScalar(.5).toArray(),r,v.length(),ma,'y',r,hi?10:6,name);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o}
function torus(g,x,y,z,r,t,ma,axis='z',nn=n){let o=mesh(g,new T.TorusGeometry(r,t,hi?10:5,nn),ma,x,y,z);if(axis==='x')o.rotation.y=PI/2;if(axis==='y')o.rotation.x=PI/2;return o}
function patch(g,pts,map,ma,name){
 const shp=new T.Shape(pts.map(p=>new T.Vector2(...p))),geo0=new T.ShapeGeometry(shp,3),v=geo0.attributes.position,idx=geo0.index,arr=[],uv=[],ix=[];
 const lo=[Math.min(...pts.map(p=>p[0])),Math.min(...pts.map(p=>p[1]))],hi=[Math.max(...pts.map(p=>p[0])),Math.max(...pts.map(p=>p[1]))],N=lod===0?8:lod===1?3:lod===2?2:1;
 for(let t=0;t<(idx?.count||v.count);t+=3){let get=i=>{let j=idx?idx.getX(t+i):t+i;return [v.getX(j),v.getY(j)]},a=get(0),b=get(1),c=get(2),rows=[];
 for(let i=0;i<=N;i++){let row=[];for(let j=0;j<=N-i;j++){let x=a[0]+(b[0]-a[0])*i/N+(c[0]-a[0])*j/N,y=a[1]+(b[1]-a[1])*i/N+(c[1]-a[1])*j/N;row.push(arr.length/3);arr.push(...map(x,y));uv.push((x-lo[0])/(hi[0]-lo[0]||1),(y-lo[1])/(hi[1]-lo[1]||1))}rows.push(row)}
 for(let i=0;i<N;i++)for(let j=0;j<N-i;j++){ix.push(rows[i][j],rows[i+1][j],rows[i][j+1]);if(j<N-i-1)ix.push(rows[i+1][j],rows[i+1][j+1],rows[i][j+1])}}
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(arr,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();geo0.dispose();return mesh(g,geo,ma,0,0,0,name)
}
function interp(a,y){for(let i=1;i<a.length;i++)if(y<=a[i][0])return T.MathUtils.lerp(a[i-1][1],a[i][1],clamp((y-a[i-1][0])/(a[i][0]-a[i-1][0]),0,1));return a.at(-1)[1]}
const half=y=>interp([[.26,1.215],[.34,1.238],[.70,1.248],[.77,1.25],[2.855,1.25],[2.915,1.238],[2.955,1.21],[2.975,1.18]],y);
// Flat longitudinal panels; only the last 160 mm turn into the front/rear.
// End cross section: broad planar centre; local 60 mm radius at outer corners.
const eZ=5.875,corner=.060;
function sideP(s,z,y,d=0){let t=clamp((Math.abs(z)-(eZ-.16))/.16,0,1);return [s*(half(y)-corner*t*t+d),y,z]}
function bulge(s,y){return s<0?interp([[.26,.084],[.44,.102],[.75,.111],[1.10,.125],[1.30,.117],[2.88,.085],[2.975,.071]],y):interp([[.26,.082],[.48,.105],[1.65,.125],[2.20,.119],[2.88,.092],[2.975,.076]],y)}
function endP(s,u,y,d=0){let t=clamp((Math.abs(u)-.88)/.12,0,1),taper=1-t*t;return [(half(y)-corner)*u,y,s*(eZ+bulge(s,y)*taper+d)]}

const ranges=dim.doors.map(d=>[d.z-d.w/2,d.z+d.w/2]),regions=s=>s<0?[[-eZ,eZ]]:[[-eZ,ranges[0][0]],[ranges[0][1],ranges[1][0]],[ranges[1][1],ranges[2][0]],[ranges[2][1],eZ]];
const archR=.594,archC=.478;
function arch(z){let y=.26;for(let a of dim.axles){let d=Math.abs(z-a);if(d<archR)y=Math.max(y,archC+Math.sqrt(archR*archR-d*d))}return y}
function sideStrip(s,a,b,y0,y1,ma,d=0,g=body,cut=false,art=false){
 if(b-a<.0005)return;let N=Math.max(1,Math.ceil((b-a)/[.19,.40,.65,3.8][lod]));let zs=Array.from({length:N+1},(_,i)=>a+(b-a)*i/N);
 if(cut)for(let ax of dim.axles){let R=archR;for(let i=0;i<=(lod===3?5:n);i++){let z=ax+R*Math.cos(i*PI/(lod===3?5:n))*.99999;if(z>a&&z<b)zs.push(z)}for(let y of [y0,y1])if(y>archC&&y<archC+R){let h=Math.sqrt(R*R-(y-archC)**2);for(let z of [ax-h,ax+h])if(z>a&&z<b)zs.push(z)}for(let z of [ax-R-.0001,ax+R+.0001])if(z>a&&z<b)zs.push(z)}
 zs.sort((a,b)=>a-b);zs=zs.filter((z,i)=>!i||z-zs[i-1]>.00001);
 let zsAt=u=>zs[Math.round(u*(zs.length-1))],yAt=(u,v)=>{let low=cut?clamp(arch(zsAt(u)),y0,y1):y0;return low+(y1-low)*v};
 grid(g,zs.length-1,Math.max(1,Math.ceil((y1-y0)/(near?.13:lod===2?.55:4))),(u,v)=>sideP(s,zsAt(u),yAt(u,v),d),ma,'Side_panel',art?(u,v)=>[s===1?1-(zsAt(u)+eZ)/(2*eZ):(zsAt(u)+eZ)/(2*eZ),(yAt(u,v)-.26)/.98]:null,s===1);
}
function endStrip(s,a,b,y0,y1,ma,d=0,g=body){grid(g,Math.max(1,Math.ceil((b-a)*(lod===3?4:n)/2)),Math.max(1,Math.ceil((y1-y0)/(near?.13:lod===2?.55:4))),(u,v)=>endP(s,a+(b-a)*u,y0+(y1-y0)*v,d),ma,'End_panel',null,s<0)}
const yWin=1.30,yTop=2.80;
// Opaque engine-cover band begins immediately aft of the rear entrance
// on BOTH sides. The passenger glazing ends before this band.
const engineSideStart=dim.doors[2].z+dim.doors[2].w/2;
const engineSideCoverMat=mat('Engine_side_opaque_black',0x171b1c,.52,.06);
const engineSideCovers=group('Engine_compartment_side_covers',body);
control.engineSideCovers={group:engineSideCovers,start:engineSideStart,end:eZ};
for(let s of [-1,1]){
 for(let [a,b] of regions(s)){
  sideStrip(s,a,b,.26,1.24,painted[s===1?1:0],0,body,true,true);
  sideStrip(s,a,b,.765,.787,seal,.002,body,true); // continuous panel joint / rubbing strip
  if(near)for(let k=Math.ceil((a+5.40)/1.52);k<=(b+5.40)/1.52;k++){let zz=-5.40+k*1.52;if(zz>a+.05&&zz<b-.05&&arch(zz)<.76)sideStrip(s,zz-.004,zz+.004,.29,.76,seal,.002,body);}
  sideStrip(s,a,b,1.24,yWin+.04,black);sideStrip(s,a,b,yTop-.04,2.908,black);sideStrip(s,a,b,2.908,2.975,paint);
  // Side glazing is an aperture, not a second black wall behind the glass.
  let count=Math.max(1,Math.round((b-a)/1.63));for(let i=0;i<count;i++){let z0=a+(b-a)*i/count,z1=a+(b-a)*(i+1)/count,w=.035;sideStrip(s,z0,z0+w,yWin,yTop,black);sideStrip(s,z1-w,z1,yWin,yTop,black);
   if(z1-z0>.08){
    const glassEnd=Math.min(z1-w,engineSideStart-w);
    if(glassEnd>z0+w+.005){sideStrip(s,z0+w,glassEnd,yWin+.04,yTop-.04,glass,-.012,glz);
     if(near&&z1-z0>.53&&z1<4.2){sideStrip(s,z0+w,glassEnd,2.40,2.43,seal,.002);sideStrip(s,(z0+z1)/2-.012,(z0+z1)/2+.012,2.43,yTop-.04,seal,.003)}
    }
    const coverStart=Math.max(z0+w,engineSideStart);
    if(z1-w>coverStart)sideStrip(s,coverStart,z1-w,yWin+.04,yTop-.04,engineSideCoverMat,0,engineSideCovers);
    if(z0+w<engineSideStart&&z1-w>engineSideStart)sideStrip(s,engineSideStart-w,engineSideStart,yWin+.04,yTop-.04,black);
   }
  }
 }
 if(s===1)for(let [a,b] of ranges){sideStrip(s,a,b,.26,.31,paint);sideStrip(s,a,b,2.77,2.935,black);sideStrip(s,a,b,2.935,2.975,paint)}
 // Sill and thin interior aperture edging; no filled wheel arch.
 for(let [a,b] of regions(s)){sideStrip(s,a,b,1.222,1.24,paint,0.001);if(near){sideStrip(s,a,b,.28,1.24,lowliner,-.055,sal,true);sideStrip(s,a,b,1.21,1.27,liner,-.056,sal)}}
 if(lod<3)for(let ax of dim.axles){grid(body,n,1,(u,v)=>{let a=PI*u,z=ax+archR*Math.cos(a),y=archC+archR*Math.sin(a);return sideP(s,z,y+.025*v,.001)},seal,'Wheel_arch_lip',null,s===1)}
}
// Thin operator header printed on the upper window band.
for(let side of [-1,1])grid(body,near?24:5,1,(u,v)=>sideP(side,side===1?-4.15+4.4*u:.25-4.4*u,2.815+.082*v,.003),headerMat,'Upper_operator_header');
// Flat roof with a slight crown and a narrow actual sheet-metal shoulder.
grid(body,n,Math.max(7,Math.floor(n/2)),(u,v)=>{let x=2*u-1,z=T.MathUtils.lerp(endP(-1,x,2.975)[2],endP(1,x,2.975)[2],v),y=2.975+.016*(1-x*x);let t=clamp((Math.abs(z)-(eZ-.16))/.16,0,1);return [x*(half(2.975)-corner*t*t),y,z]},paint,'Roof_shell',null,true);
for(let s of [-1,1]){
 grid(body,n,1,(u,v)=>{let x=2*u-1,p=endP(s,x,2.975);p[1]+=.016*(1-x*x)*v;return p},paint,'Roof_end_closure',null,s<0);
 endStrip(s,-1,1,2.908,2.975,paint);
}
// Panoramic windshield, full-width black perimeter, and separate upper sign mask.
endStrip(-1,-1,1,1.24,1.315,black);
endStrip(-1,-1,1,2.845,2.908,black);
for(let s of [-1,1])endStrip(-1,s<0?-1:.965,s<0?-.965:1,1.315,2.845,black);
endStrip(-1,-.965,.965,1.315,2.845,glass,-.009,glz);
const frontBanner=mat('Front_destination_dark_glass',0x1b2628,.18,.1);
endStrip(-1,-.965,.965,2.49,2.84,frontBanner,-.023,body);
// Fascia shell: distinct crisp bumper moulding with lower planar face,
// horizontal silver upper edge and convex lower boundary. Lamp recesses cut out.
const maskPts=[[-.78,1.205],[-.52,1.211],[0,1.213],[.52,1.211],[.78,1.205],[.65,1.105],[.42,1.051],[0,1.019],[-.42,1.051],[-.65,1.105]];
const intakePts=[[-.64,.29],[-.61,.39],[-.53,.48],[-.46,.495],[.46,.495],[.53,.48],[.61,.39],[.64,.29]];
const housings=[-1,1].map(s=>[[.66,.645],[.97,.645],[.97,.93],[.91,1.045],[.69,.815]].map(([x,y])=>[x*s,y]));
function cutFascia(poly,holes,s){
 const sh=new T.Shape(poly.map(x=>new T.Vector2(...x)));
 for(let h of holes)sh.holes.push(new T.Path(h.map(x=>new T.Vector2(...x))));
 let geo0=new T.ShapeGeometry(sh),p0=geo0.attributes.position,idx=geo0.index,P=[],U=[],I=[],N=[7,3,2,1][lod];
 for(let t=0;t<idx.count;t+=3){let q=[0,1,2].map(j=>{let i=idx.getX(t+j);return [p0.getX(i),p0.getY(i)]}),rows=[];
  for(let i=0;i<=N;i++){let row=[];for(let j=0;j<=N-i;j++){let x=q[0][0]+(q[1][0]-q[0][0])*i/N+(q[2][0]-q[0][0])*j/N,y=q[0][1]+(q[1][1]-q[0][1])*i/N+(q[2][1]-q[0][1])*j/N;row.push(P.length/3);P.push(...endP(s,x,y));U.push(x*.5+.5,y/3)}rows.push(row)}
  for(let i=0;i<N;i++)for(let j=0;j<N-i;j++){I.push(rows[i][j],rows[i+1][j],rows[i][j+1]);if(j<N-i-1)I.push(rows[i+1][j],rows[i+1][j+1],rows[i][j+1])}}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();geo0.dispose();return mesh(body,g,paint,0,0,0,'Front_moulded_panel_with_openings')
}
cutFascia([[-1,.26],[1,.26],[1,1.24],[-1,1.24]],housings,-1);
patch(body,maskPts,(u,y)=>endP(-1,u,y,.005),silver,'Characteristic_silver_smile');
patch(body,intakePts,(u,y)=>endP(-1,u,y,.009),bumper,'Lower_air_intake');
const brand=tex('IVECO_badge',512,96,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='#343b3c';c.font='bold 75px Urbanway Sans, Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('IVECO',w/2,h/2,w-20)});
const badge=mat('IVECO_lettering',0xffffff,.37,.12,{map:brand,transparent:true,depthWrite:false});grid(body,12,2,(u,v)=>endP(-1,.37-.74*u,1.085+.093*v,.013),badge,'Front_manufacturer_badge');
function eRect(s,u0,u1,y0,y1,ma,d=.009,g=body){grid(g,Math.max(near?5:1,Math.round(n*(u1-u0)*.6)),near?2:1,(u,v)=>endP(s,s===-1?u1-(u1-u0)*u:u0+(u1-u0)*u,y0+(y1-y0)*v,d),ma,'Fascia_detail')}
function lightLine(s,pts,width,ma,name,depth=null){
 let d=depth??(ma===black?.009:.019);
 for(let i=1;i<pts.length;i++){let a=pts[i-1],b=pts[i],dx=(b[0]-a[0])*1.15,dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l*width*.5/1.15,ny=dx/l*width*.5;
 grid(lamp,near?8:lod===2?3:1,1,(u,v)=>{let t=2*v-1;return endP(s,a[0]+(b[0]-a[0])*u+nx*t,a[1]+(b[1]-a[1])*u+ny*t,d)},ma,name)}
}
function lens(s,u,y,r,ma,name,offset=null){
 const points=Array.from({length:near?24:lod===2?12:8},(_,i)=>[u+Math.cos(i*2*PI/(near?24:lod===2?12:8))*r/1.18,y+Math.sin(i*2*PI/(near?24:lod===2?12:8))*r]);
 return patch(lamp,points,(u,y)=>endP(s,u,y,offset??(ma===chrome?.012:.020)),ma,name)
}
const clearLens=mat('Headlamp_clear_polycarbonate',0xe8f1f3,.10,.08,{transparent:true,opacity:.13,depthWrite:false});
for(let i=0;i<2;i++){
 let s=i===0?-1:1,shape=housings[i],q=(u,y)=>[s*u,y];
 // Recessed cavity, with a continuous matte rim and a clear surface flush to the panel.
 grid(lamp,shape.length,1,(u,v)=>{let k=Math.min(shape.length-1,Math.floor(u*shape.length)),t=u*shape.length-k,a=shape[k],b=shape[(k+1)%shape.length];return endP(-1,T.MathUtils.lerp(a[0],b[0],t),T.MathUtils.lerp(a[1],b[1],t),-.023+v*.025)},black,'Headlamp_recess_wall');
 patch(lamp,shape,(u,y)=>endP(-1,u,y,-.023),black,'Headlamp_recess_back');
 const lower=[[.689,.672],[.948,.672],[.948,.825],[.695,.825]].map(p=>q(...p));
 patch(lamp,lower,(u,y)=>endP(-1,u,y,-.016),chrome,'Rectangular_headlamp_reflector');
 const top=[[.706,.835],[.948,.835],[.940,1.006]].map(p=>q(...p));
 patch(lamp,top,(u,y)=>endP(-1,u,y,-.015),silver,'Triangular_indicator_reflector');
 lens(-1,s*.908,.912,.041,turn[i],'Indicator_bulb',-.010);
 for(let [u,y,r,m0] of [[.758,.747,.057,low],[.875,.747,.058,high]]){
  lens(-1,s*u,y,r+.011,chrome,'Recessed_projector_bowl',-.010);lens(-1,s*u,y,r,dark,'Projector_optical_ring',-.007);
  lens(-1,s*u,y,r*.76,m0,'Projector_lens',-.004);if(hi)lens(-1,s*u,y,r*.27,chrome,'Projector_center',-.002);
 }
 lightLine(-1,[[s*.708,.695],[s*.925,.695]],.023,drl,'White_daytime_strip',-.005);
 if(near)patch(lamp,shape,(u,y)=>endP(-1,u,y,.004),clearLens,'Flush_lens_cover');
 lens(-1,s*.915,.46,.052,black,'Fog_lamp_recess',.003);lens(-1,s*.915,.46,.039,chrome,'Fog_lamp_reflector',.006);
}
// Rear moulding: green pillars, large black upper engine cowl and curved
// trapezoidal lower ventilation inset, matching the Martin fleet.
const rearInset=[[-.86,2.155],[.86,2.155],[.74,1.91],[.58,1.84],[-.58,1.84],[-.74,1.91]];
cutFascia([[-1,.26],[1,.26],[1,2.19],[-1,2.19]],[rearInset],1);
patch(body,rearInset,(u,y)=>endP(1,u,y,-.002),dark,'Rear_trapezoid_vent');
const rearUpperW=y=>interp([[2.19,.87],[2.25,.93],[2.43,.95],[2.85,.94],[2.908,.91]],y);
grid(body,n,12,(u,v)=>{let y=2.19+.718*v;return endP(1,(2*u-1)*rearUpperW(y),y)},black,'Rear_upper_black_cowl');
for(let s of [-1,1])grid(body,4,12,(u,v)=>{let y=2.19+.718*v;return endP(1,s*T.MathUtils.lerp(rearUpperW(y),1,u),y)},paint,'Rear_green_pillar');
if(lod<3){
 eRect(1,-.79,.02,2.50,2.76,bumper,.016);
 for(let i=0;i<(hi?19:8);i++){let u=-.775+i*.75/(hi?18:7);eRect(1,u,u+.012,2.52,2.74,dark,.020)}
 eRect(1,.34,.82,2.67,2.79,bumper,.016);
 for(let i=0;i<(hi?15:6);i++){let u=-.72+i*1.44/(hi?14:5);eRect(1,u,u+.012,1.94,2.115,bumper,.006)}
 // Vertical asymmetric engine vents beneath the inset.
 for(let y of [1.50,1.19,.88])patch(body,[[-.70,y],[-.51,y],[-.48,y+.19],[-.70,y+.19]],(u,y)=>endP(1,u,y,.006),dark,'Engine_side_vent');
}
let rearBumper=[[-.81,.26],[.81,.26],[.80,.49],[.68,.56],[.46,.60],[-.46,.60],[-.68,.56],[-.80,.49]];
patch(body,rearBumper,(u,y)=>endP(1,u,y,.009),bumper,'Rear_black_bumper');
for(let s of [-1,1]){
 let ps=[[s*.94,2.63],[s*.96,2.37],[s*.95,1.63],[s*.94,1.02],[s*.89,.79],[s*.80,.60]];
 lightLine(1,ps,.092,black,'Tail_lamp_housing',.011);
 lightLine(1,ps.slice(0,4),.047,tail,'Vertical_red_tail',.018);
 lightLine(1,ps.slice(3),.050,brake,'Brake_lamp',.019);
 lightLine(1,[[s*.94,1.08],[s*.95,.94]],.042,turn[s<0?0:1],'Rear_indicator',.021);
 eRect(1,Math.min(s*.66,s*.59),Math.max(s*.66,s*.59),.405,.45,reverse,.016,lamp)
}
const plate=mat('Blank_number_plate',0xe2e4df,.55);eRect(1,-.19,.19,.405,.51,plate,.018);eRect(-1,-.19,.19,.305,.425,plate,.018);
eRect(1,-.155,.155,1.87,1.925,badge,.025,body);
// White-dot LED destinations; independent canvas textures. No fictitious registration.
let boardTextures=[];function boardTex(name,w,h,initial){let t=tex(name,w,h,()=>{});let c=t.image;function draw(value){let x=c.getContext('2d');x.fillStyle='#131b1a';x.fillRect(0,0,w,h);const cell=4,mask=document.createElement('canvas');mask.width=Math.floor(w/cell);mask.height=Math.floor(h/cell);let m=mask.getContext('2d');m.fillStyle='#fff';m.textAlign='center';m.textBaseline='middle';m.font='bold '+Math.floor(mask.height*.72)+'px Urbanway Sans, Arial, sans-serif';m.fillText(value,mask.width/2,mask.height/2,mask.width-5);let pix=m.getImageData(0,0,mask.width,mask.height).data;x.fillStyle='#f3f7e9';for(let j=0;j<mask.height;j++)for(let i=0;i<mask.width;i++)if(pix[(j*mask.width+i)*4+3]>100){x.beginPath();x.arc(i*cell+2,j*cell+2,1.5,0,2*PI);x.fill()}t.needsUpdate=true}draw(initial);let ma=mat(name,0xffffff,.5,0,{map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.7});boardTextures.push({draw,ma});return ma}
let fm=boardTex('Front_Bustec',768,136,'10  VRÚTKY'),sm=boardTex('Side_Bustec',480,112,'10  VRÚTKY'),rm=boardTex('Rear_Bustec',160,110,'10');
grid(sign,near?24:6,2,(u,v)=>endP(-1,.87-1.74*u,2.53+.265*v,near?-.017:.012),fm,'Front_LED_panel');
grid(sign,8,1,(u,v)=>endP(1,-.14+.28*u,2.54+.17*v,.027),rm,'Rear_LED_panel');
if(lod<3){grid(sign,4,1,(u,v)=>sideP(1,-2.36-1.08*u,2.48+.23*v,near?-.038:.010),sm,'Side_LED_panel');grid(sign,4,1,(u,v)=>sideP(1,-2.36-1.08*u,2.48+.23*v,near?-.045:.004),black,'Side_LED_backplate')};
// Technological covers: true broad flat top and discrete bevel faces,
// profile matches the lower front enclosure and the higher long CNG pod.
function cover(z0,z1,w,top,name){
 const edge=2.999,h=top-edge,r=.095,rr=.16;
 let rings=[[edge,w/2,z0,z1,.12],[edge+.039,w/2,z0+.025,z1-.025,.12],[top-.046,w/2-.055,z0+rr*.72,z1-rr*.72,.09],[top,w/2-r,z0+rr,z1-rr,.065]];
 function section([y,hw,a,b,rad]){
  // Four flat runs linked by explicitly modelled corner chamfers.
  return [[-hw+rad,y,a], [hw-rad,y,a], [hw,y,a+rad],[hw,y,b-rad],[hw-rad,y,b],[-hw+rad,y,b],[-hw,y,b-rad],[-hw,y,a+rad]];
 }
 let R=rings.map(section);
 for(let j=0;j<R.length-1;j++)for(let i=0;i<8;i++){let a=R[j][i],b=R[j][(i+1)%8],c=R[j+1][i],d=R[j+1][(i+1)%8];grid(body,1,1,(u,v)=>a.map((x,k)=>T.MathUtils.lerp(T.MathUtils.lerp(x,b[k],u),T.MathUtils.lerp(c[k],d[k],u),v)),paint,name+'_bevel_'+j)}
 let rtop=R.at(-1),sh=new T.Shape(rtop.map(p=>new T.Vector2(p[0],p[2]))),g=new T.ShapeGeometry(sh);g.rotateX(PI/2);g.translate(0,top,0);mesh(body,g,paint,0,0,0,name+'_flat_top');
 if(lod<3)box(body,0,edge+.014,(z0+z1)/2,w-.025,.024,z1-z0-.03,seal,0,name+'_mounting_seam');
}
cover(-5.03,-2.62,1.78,3.151,'Front_technological_cover');cover(-2.51,3.38,1.98,3.299,'Main_CNG_cover');cover(3.55,5.20,1.82,3.112,'Rear_HVAC');
if(lod<3){box(body,0,3.114,4.35,1.32,.016,.70,dark,.008,'HVAC_intake');for(let i=0;i<(hi?12:5);i++)box(body,-.54+i*1.08/(hi?11:4),3.124,4.35,.024,.016,.67,silver);}

// Low floor and hollow wheel wells. Chassis lies between wheels, never across tyres.
box(chassis,0,.24,0,.99,.22,10.96,dark,0,'Chassis_central');for(let ax of dim.axles)cyl(chassis,0,.478,ax,.058,1.84,dark,'x');
const wellInner=.47,wellOuter=1.19,wellSpan=.68;
function floorY(z){return z<1.46?.33:z<2.10?.33+(z-1.46)*.30/.64:z<3.52?.63:z<4.0?.63-(z-3.52)*.29/.48:.34}
function floorStrip(a,b,x0,x1){if(b<=a)return;let N=Math.max(1,Math.ceil((b-a)/.25));grid(sal,N,1,(u,v)=>{let z=a+(b-a)*u;return [x0+(x1-x0)*v,floorY(z),z]},floor,'Floor_panel',null,x1<x0)}
if(near){floorStrip(-5.76,5.75,-wellInner,wellInner);for(let s of [-1,1]){let spans=[[-5.72,5.72]];for(let ax of dim.axles)spans=spans.flatMap(([a,b])=>[[a,Math.min(b,ax-wellSpan)],[Math.max(a,ax+wellSpan),b]].filter(([a,b])=>b>a));for(let [a,b] of spans)floorStrip(a,b,s*wellInner,s*wellOuter);
 for(let ax of dim.axles){let h=z=>Math.max(floorY(ax+z),archC+Math.sqrt(Math.max(0,.655**2-z*z))+.026);grid(sal,n,2,(u,v)=>{let z=(2*u-1)*wellSpan;return [s*(wellInner+(wellOuter-wellInner)*v),h(z),ax+z]},lowliner,'Curved_wheel_tub',null,s>0);grid(sal,n,1,(u,v)=>{let zz=(2*u-1)*wellSpan;return [s*wellInner,floorY(ax+zz)+(h(zz)-floorY(ax+zz))*v,ax+zz]},lowliner,'Wheel_tub_aisle_wall');for(let t of [-1,1])box(sal,s*.83,(floorY(ax+t*wellSpan)+.34)/2,ax+t*wellSpan,.72,.035,.038,lowliner)}
 }
 box(sal,0,2.887,0,2.25,.065,11.38,liner,.02,'Continuous_ceiling');
 for(let s of [-1,1])for(let [a,b] of regions(s)){box(sal,s*1.13,2.79,(a+b)/2,.12,.14,b-a,liner,.012,'Ceiling_duct')}
 // The full-width, full-height transverse engine cabinet begins BEHIND
 // the third entrance, not in its landing/swept door volume.
 let engine=group('Rear_engine_cabinet',sal);
 const cabinetFront=5.415,cabinetBack=5.815,bottom=.34,top=2.852;
 box(engine,0,(bottom+top)/2,(cabinetFront+cabinetBack)/2,2.38,top-bottom,cabinetBack-cabinetFront,lowliner,.012,'Full_width_engine_bulkhead');
 if(near){
  for(let x of [-.585,.585]){
   box(engine,x,1.56,cabinetFront-.006,1.144,2.38,.014,liner,.007,'Engine_access_cover');
   box(engine,x,1.56,cabinetFront-.017,1.152,.012,.01,dark,0,'Engine_panel_seam');
   box(engine,x+.34,1.08,cabinetFront-.025,.115,.028,.025,seal,.004,'Engine_access_handle');
  }
  box(engine,0,.39,cabinetFront-.018,2.35,.082,.022,seal,.006,'Engine_base_trim');
 }
 control.engineCabinet={group:engine,front:cabinetFront,back:cabinetBack,bottom,top,width:2.38};

 box(sal,-.59,.49,-5.13,1.07,.31,1.10,lowliner,.035,'Original_driver_platform');
}
// Inward translating + rotating leaves, following the SOR NSG sliding/pivot principle.
for(let i=0;i<3;i++){let {z,w}=dim.doors[i],[a,b]=ranges[i],g=group('Door_'+(i+1),doors),pairs=[];
 const threshold=dim.floor[i];box(g,1.17,threshold-.026,z,.17,.052,w-.03,floor,0,'Threshold_below_leaf');box(g,1.239,threshold-.007,z,.024,.015,w-.04,silver,0,'Threshold_nosing');
 for(let end of [-1,1]){let pivot=group('Door_'+(i+1)+(end<0?'_Front_leaf':'_Rear_leaf'),g),d=-end,hingeZ=z+end*(w/2-.022);
  let len=w/2-.038,zc=d*len/2,top=2.77,bot=threshold+.035,hh=top-bot;
  // Preserve all R2 glazing/frame proportions, but recenter the transform at
  // the middle of the leaf. Its jamb-side edge rotates inward and the
  // middle-facing edge follows the outer skin toward its own jamb.
  let p=group('Leaf_geometry',pivot);p.position.z=-d*len/2;
  let cfg={pivot,geometry:p,dir:d,len,hingeZ,threshold,bot,top,doorIndex:i};
  pivot.position.set(...doorPose(cfg,0).position);

  const frame=(y,h,z0=zc,ww=len,ma=black)=>box(p,0,y,z0,.046,h,ww,ma,near?.008:0);
  if(lod===3){box(p,0,(bot+top)/2,zc,.034,hh,len,glass,0,'Distant_door_leaf');pairs.push(cfg);continue}
 frame(bot+.055,.11);frame(top-.04,.08);frame(1.18,.065);
  for(let dz of [d*.019,d*(len-.02)])box(p,0,(bot+top)/2,dz,.046,hh,.038,black,.006);
  box(p,-.005,(bot+.11+1.147)/2,zc,.014,1.147-(bot+.11),len-.077,glass,0,'Lower_door_glass');
  box(p,-.005,(1.213+top-.08)/2,zc,.014,top-.08-1.213,len-.077,glass,0,'Upper_door_glass');
  // Same green lower graphic band as the adjoining painted side, embedded in leaf surface.
  box(p,.018,.50,zc,.009,.22,len-.073,black,0,'Door_lower_kick_panel');
  if(near){
   // Nearly horizontal yellow bar, rising slightly toward the meeting edge.
   let a=[-.063,1.21,d*.095],b=[-.063,1.32,d*(len-.095)];
   rod(p,a,b,.018,rail,'Internal_door_sloped_handle');
   for(let q of [a,b])rod(p,[0,q[1],q[2]],q,.015,rail,'Door_handle_standoff');
   cyl(g,1.204,2.70,hingeZ,.04,.12,dark)
  }
  pairs.push(cfg);
 }
 if(near){box(g,1.16,2.75,z,.16,.095,w-.02,dark,.018,'Door_header_actuator');for(let end of [-1,1])box(g,1.214,1.54,z+end*(w/2-.009),.07,2.42,.033,seal,0,'Jamb')}
 control.doors.push(pairs);
}
// 275/70 R22.5 tires: rounded tyre sidewalls, single front / twin rear, detailed wheel hubs.
for(let ax of dim.axles)for(let s of [-1,1]){let c=group((ax<0?'Front':'Rear')+(s<0?'_L':'_R'),axle);c.position.set(s*(ax<0?1.055:1.035),dim.tyreRadius,ax);let spin=group('Wheel_spin',c);if(ax<0)control.steer.push(c);control.spin.push(spin);
 let profile=[[-.136,.32],[-.143,.401],[-.121,.455],[-.089,.478],[.089,.478],[.121,.455],[.143,.401],[.136,.32]];
 function tyreAt(x){let pts=profile.map(([x0,r])=>new T.Vector2(r,x0));let o=mesh(spin,new T.LatheGeometry(pts,n),tire,x,0,0,'Pneumatic_tyre');o.rotation.z=-PI/2}
 tyreAt(0);if(ax>0&&lod<3)tyreAt(-s*.277);let ox=s*.146;
 cyl(spin,ox,0,0,.303,.028,rim,'x',.303,n,'Rim');if(lod<3){torus(spin,ox+s*.016,0,0,.27,.016,silver,'x');cyl(spin,ox+s*.025,0,0,.116,.055,dark,'x');cyl(spin,ox+s*.051,0,0,.078,.016,rim,'x');}
 if(near){for(let i=0;i<10;i++){let a=2*PI*i/10;cyl(spin,ox+s*.02,Math.cos(a)*.194,Math.sin(a)*.194,.024,.018,dark,'x',.024,hi?10:6,'Recess_and_lug');cyl(spin,ox+s*.035,Math.cos(a)*.194,Math.sin(a)*.194,.013,.017,silver,'x',.013,6)}}
 if(hi){for(let i=0;i<40;i++){let a=2*PI*i/40;let o=box(spin,0,.477*Math.cos(a),.477*Math.sin(a),.175,.003,.022,bumper);o.rotation.x=a}}
}
// Seat positions avoid both door swept zones and rear engine cover. 25 passenger seats.
let seats=[];if(near){
 function chair(x,z,y,dir=1){let g=group('Passenger_seat_'+String(seats.length+1).padStart(2,'0'),sal);g.position.set(x,y,z);g.rotation.y=dir===1?0:PI;
  box(g,0,.43,0,.418,.105,.43,seat,.047,'Fabric_cushion');box(g,0,.72,.185,.428,.52,.10,seatback,.055,'Molded_back');let o=box(g,0,.72,.123,.382,.43,.053,seat,.028,'Fabric_backrest');o.rotation.x=-.06;
  rod(g,[-.13,.37,0],[-.13,.06,.02],.023,dark);rod(g,[.13,.37,0],[.13,.06,.02],.023,dark);box(g,0,.995,.193,.26,.036,.055,rail,.012,'Grab_handle');seats.push({x,y,z,dir});}
 // Raised seats on wheel housings; a wheelchair bay opposite the second entrance.
 for(let z of [-3.40,-2.56])for(let x of [-.97,-.55])chair(x,z,z===-3.4?.99:.34);
 for(let z of [-3.40,-2.54,-1.69])for(let x of [.55,.97])chair(x,z,z===-3.4?.99:.34);
 for(let z of [.99,1.81,2.72,3.55])for(let x of [-.97,-.55])chair(x,z,z===2.72?1.10:floorY(z)+.03);
 for(let z of [1.73,2.72,3.55])for(let x of [.55,.97])chair(x,z,z===2.72?1.10:floorY(z)+.03);
 chair(-.93,4.39,.38);
 if(hi){
  // Wheelchair pads, removable ramp lip and stop-request buttons.
  box(sal,-1.12,1.02,-.16,.11,.73,.32,seatback,.04,'Wheelchair_backrest');rod(sal,[-1.10,.83,-.80],[-1.10,.83,.49],.027,rail);box(sal,-.83,.345,-.15,.62,.014,.96,lowliner,0,'Accessible_bay_floor');
  for(let z of [-4.33,-1.05,.71,2.13,3.81])for(let x of [-.43,.43]){if(z===-4.33&&x<0)continue;rod(sal,[x,floorY(z)+.05,z],[x,2.77,z],.024,rail,'Vertical_grab_pole');box(sal,x,1.42,z,.053,.085,.043,dark,.007);box(sal,x,1.44,z-.025,.035,.039,.013,turn[0],.004,'Stop_request_button')}
  for(let x of [-.42,.42]){rod(sal,[x,2.73,-4.32],[x,2.73,5.36],.025,rail);for(let z of [-3.95,-2.1,-.85,.7,1.85,3.55,5.05]){rod(sal,[x,2.73,z],[x,2.48,z],.013,dark);torus(sal,x,2.41,z,.074,.013,rail,'x',12)}}
 }
 for(let z of [-4,-2,0,2,4,4.85])for(let x of [-.82,.82])box(sal,x,2.825,z,.16,.028,1.00,salLamp,.008,'Ceiling_LED_strip');
 // Driver seat, partition and the existing dashboard attachment area.
 endStrip(-1,-.93,.93,.35,1.25,lowliner,-.045,cab);
 box(cab,-.66,1.04,-4.98,.49,.14,.47,head,.05,'Driver_seat_cushion');let back=box(cab,-.66,1.39,-4.77,.48,.64,.13,head,.055,'Driver_seat_back');back.rotation.x=-.09;box(cab,-.66,.77,-4.98,.30,.40,.32,dark,.026,'Driver_suspension_base');
 box(cab,-.72,1.13,-4.48,1.06,1.05,.075,lowliner,.02,'Driver_partition_lower');box(cab,-.72,2.11,-4.48,1.06,.91,.022,partition,0,'Driver_partition_upper');box(cab,-.185,1.75,-4.81,.035,1.66,.61,partition,0,'Driver_side_screen');
 // Legacy dashboard source is installed by attachLegacyCabin() separately, unmodified.
 if(hi){for(let x of [-.47,-.68]){let p=box(cab,x,.58,-5.55,.105,.035,.22,bumper,.006,'Pedal');p.rotation.x=.45}
  const tft=boardTex('Passenger_TFT',480,192,'Nasleduje:  Vrútky');box(sal,-.02,2.53,-3.93,.62,.29,.06,dark,.021,'TFT_housing');mesh(sal,new T.PlaneGeometry(.58,.235),tft,-.02,2.53,-3.89,'Passenger_display');
 }
}
// Physical asymmetric mirrors: the right head is FORWARD of the windshield,
// the left head remains beside the driver-side glazing. Aim reflective
// normals from the real driver's eye toward a rearward road direction.
for(let s of [-1,1]){
 let g=group(s<0?'Mirror_L':'Mirror_R',mir);
 let left=s<0;
 g.position.set(s*1.20,left?2.73:2.66,left?-5.34:-5.72);
 let arm=group('Arm',g),head=group('Mirror_head',arm);
 let tip=left?[s*.32,-.25,-.11]:[s*.32,-.24,-.87];
 let elbow=left?[s*.24,.015,-.035]:[s*.17,.025,-.55];
 rod(arm,[0,0,0],elbow,.029,black);rod(arm,elbow,tip,.028,black);
 head.position.set(...tip);
 let center=g.position.clone().add(head.position),incident=center.clone().sub(driverEye).normalize();
 let out=new T.Vector3(s*.10,-.04,1).normalize();
 let reflectNormal=out.clone().sub(incident).normalize();
 head.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),reflectNormal);
 box(head,0,0,0,.199,.48,.13,black,.018,'Mirror_shell');
 let face=mesh(head,new T.PlaneGeometry(.161,.42),mirror,0,0,.067,'Reflective_glass');
 control.mirrors.push({side:s,mount:g,arm,head,face,reflectNormal});
}
// One-sided park -> wipe -> park motion on the planar raked windshield.
// The arm, blade and all sampled points stay above the black lower edge.
if(near)for(let s of [-1,1]){
 let py=1.355,base=group(s<0?'Wiper_base_L':'Wiper_base_R',wipe);
 base.position.set(s*.86,py,endP(-1,0,py,.012)[2]);
 base.rotation.x=Math.atan((endP(-1,0,2.35,.012)[2]-base.position.z)/(2.35-py));
 let p=group(s<0?'Wiper_L':'Wiper_R',base);
 const armPts=[[0,0,0],[-s*.26,.08,.003]],bladePts=[[-s*.20,.09,.003],[-s*.80,.09,.003]];
 rod(p,armPts[0],armPts[1],.015,black,'Wiper_arm');
 rod(p,bladePts[0],bladePts[1],.013,seal,'Wiper_blade');
 p.userData={side:s,sweepSign:-s,sweep:wiperSweep,armPts,bladePts};
 control.wipers.push(p)
}
if(near)for(let s of [-1,1]){for(let z of [-4.38,-1.38,1.42,3.78,5.35]){box(lamp,s*1.239,.61,z,.026,.065,.123,markers,.009,'Side_marker')};for(let z of [-4.28,-1.12,1.36,3.92]){if(s>0&&ranges.some(([a,b])=>z>a-.12&&z<b+.12))continue;box(body,s*1.246,1.17,z,.008,.018,.115,black,0,'Service_panel_handle')}}
function apply(state={}){
 for(let i=0;i<3;i++)for(let d of control.doors[i]){let pose=doorPose(d,state.doorPos?.[i]||0);d.pivot.position.set(...pose.position);d.pivot.rotation.set(...pose.rotation)}
 for(let a of control.steer)a.rotation.y=-(state.steer||0)*.43;
 for(let p of control.wipers){let stroke=state.wiperStroke??(state.wipers?.5-.5*Math.cos((state.time||0)*2.7):0);p.rotation.z=p.userData.sweepSign*p.userData.sweep*clamp(stroke,0,1)}
 const on=!!(state.marker||state.low||state.high),blink=state.blink!==false;
 drl.emissiveIntensity=on?1.9:0;low.emissiveIntensity=state.low||state.high?3.5:0;high.emissiveIntensity=state.high?4.6:0;tail.emissiveIntensity=on?2:0;brake.emissiveIntensity=state.brake?3.5:on?.65:0;reverse.emissiveIntensity=state.reverse?2.8:0;markers.emissiveIntensity=on?.8:0;for(let i=0;i<2;i++)turn[i].emissiveIntensity=blink&&(state.hazard||(i===0?state.left:state.right))?3:0;
 salLamp.emissiveIntensity=state.saloon?3:0;for(let m of [floor,liner,lowliner,seat,seatback]){m.emissive.copy(m.color);m.emissiveIntensity=state.saloon?.22:0}
 paint.color.setHex(state.clay?0xa9abad:0x46aa20);badge.opacity=state.clay?0:1;let hm=state.clay||state.plain?null:headerArt;if(headerMat.map!==hm){headerMat.map=hm;headerMat.needsUpdate=true}headerMat.color.setHex(hm?0xffffff:0x192124);
 for(let m of painted){let next=state.plain||state.clay?null:(m===painted[0]?artLeft:artRight);if(m.map!==next){m.map=next;m.needsUpdate=true}m.color.setHex(state.clay?0xa9abad:next?0xffffff:0x46aa20)}
}
function updateDestination(line,dest){boardTextures[0].draw(line+'  '+dest);boardTextures[1].draw(line+'  '+dest);boardTextures[2].draw(line)}
// Merge same-material static siblings. Never merge across a functional pivot.
function batch(g){for(let x of [...g.children])if(x.isGroup)batch(x);
 let by=new Map();for(let x of g.children)if(x.isMesh){let key=x.material.uuid;if(!by.has(key))by.set(key,[]);by.get(key).push(x)}
 for(let arr of by.values()){if(arr.length<2)continue;let pp=[],nn=[],uv=[],ix=[],N=0;for(let o of arr){o.updateMatrix();let p=o.geometry.attributes.position,n=o.geometry.attributes.normal,u=o.geometry.attributes.uv,mn=new T.Matrix3().getNormalMatrix(o.matrix);for(let i=0;i<p.count;i++){let v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrix),no=n?new T.Vector3().fromBufferAttribute(n,i).applyNormalMatrix(mn):new T.Vector3(0,1,0);pp.push(...v.toArray());nn.push(...no.toArray());uv.push(u?u.getX(i):0,u?u.getY(i):0)}let idx=o.geometry.index;for(let i=0;i<(idx?idx.count:p.count);i++)ix.push(N+(idx?idx.getX(i):i));N+=p.count;g.remove(o)}let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pp,3));geo.setAttribute('normal',new T.Float32BufferAttribute(nn,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);mesh(g,geo,arr[0].material,0,0,0,g.name+'_'+arr[0].material.name)}
}
// Flatten the seats into their common saloon group before batching.
for(let g of [...sal.children])if(g.name.startsWith('Passenger_seat_')){g.updateMatrix();for(let o of [...g.children]){o.applyMatrix4(g.matrix);sal.add(o)}g.removeFromParent()}
batch(root);
let used=new Set();root.traverse(o=>{if(!o.isMesh||used.has(o.geometry))return;let g=o.geometry;used.add(g);let p=g.attributes.position,idx=g.index,keep=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();for(let i=0;i<(idx?.count||p.count);i+=3){let ia=idx?idx.getX(i):i,ib=idx?idx.getX(i+1):i+1,ic=idx?idx.getX(i+2):i+2;a.fromBufferAttribute(p,ia);b.fromBufferAttribute(p,ib).sub(a);c.fromBufferAttribute(p,ic).sub(a);if(b.cross(c).lengthSq()>1e-18)keep.push(ia,ib,ic)}g.setIndex(keep);let nn=g.attributes.normal;for(let i=0;i<nn.count;i++){a.fromBufferAttribute(nn,i);if(a.lengthSq()<1e-10)a.set(0,1,0);else a.normalize();nn.setXYZ(i,a.x,a.y,a.z)}});
root.userData={dimensions:dim,lod,forward:'-Z',right:'+X',up:'+Y',seatCount:seats.length,doorLeaves:[2,2,2],legacyDashboard:'Martin SIM 0.10.020; existing camera-relative module retained',integrationOffsetFromRearAxle:-dim.axles[1]};
function count(){let a={triangles:0,drawCalls:0,vertices:0};root.traverse(o=>{if(o.isMesh&&o.visible){a.triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;a.vertices+=o.geometry.attributes.position.count;a.drawCalls++}});return a}
return {root,control,doorPose,driverEye,apply,updateDestination,count,materials:L,cab,seatLayout:seats};
}
return {make,dimensions:dim};
})();
