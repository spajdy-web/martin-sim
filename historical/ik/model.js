/* Martin SIM – Ikarus 280.08/280.10. Original procedural mesh; +Z forward, +Y up, -X right. */
const IK17=(()=>{
const T=THREE,PI=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const J=-1.60,G=.56,F=.94,dimensions={length:16.5,width:2.5,height:3.04,floor:F,axles:[5.79,.39,-5.81],wheelbases:[5.4,6.2],pivot:J,gap:G*2};
const doors=[{id:1,z:7.13,w:1.28},{id:2,z:2.95,w:1.28},{id:3,z:-2.84,w:1.28},{id:4,z:-7.13,w:1.28}];
const configs={'280.08':{seatCount:37,doors:[0,1,2,3],gearbox:'Csepel ZF S6-90U-734'},'280.10':{seatCount:57,doors:[0,2],gearbox:'Csepel ZF S6-90U-734'}};
// 024: fixed-body mounting geometry in the model's own +Z-forward frame.
const mirrorMounts24={"-1":[[1.25,2.0,6.989999999999999],[0.2,0,0.01],[0.14,-0.02,0],22,-0.09],"1":[[-1.25,2.16,7.83],[-0.32,0.03,0.08],[-0.21,0,0.05],28,-0.11]};
function mirrorProfile24(side){const [a,b,c,f,p]=mirrorMounts24[side];return [[-a[0],a[1],0.39-a[2]],[-b[0],b[1],-b[2]],[-c[0],c[1],-c[2]],f,p]}
function addMirrors24(root){
 const dark=new T.MeshStandardMaterial({color:0x202428,roughness:.53}),metal=new T.MeshStandardMaterial({color:0xaeb4b6,roughness:.43,metalness:.65}),glass=new T.MeshStandardMaterial({color:0x91abb3,metalness:.22,roughness:.24});
 const eye=new T.Vector3(...[-0.69, 2.16, -6.3]),flip=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI);
 function box(p,name,pos,size,mat){const m=new T.Mesh(new T.BoxGeometry(...size),mat);m.name=name;m.position.fromArray(pos);p.add(m);return m}
 function link(p,a,b){const d=b.clone().sub(a);if(d.length()<.001)return;const m=box(p,'arm',a.clone().add(b).multiplyScalar(.5).toArray(),[d.length()+.025,.028,.028],metal);m.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),d.normalize())}
 for(const side of [-1,1]){
  const [a,b,c,f,p]=mirrorMounts24[side],g=new T.Group();g.name='Mirror_'+side;g.position.fromArray(a);root.add(g);box(g,'mount',[0,0,0],[.105,.122,.11],dark);
  const el=new T.Vector3(...b),tip=el.clone().add(new T.Vector3(c[0],0,c[2])),head=el.clone().add(new T.Vector3(...c));link(g,new T.Vector3(),el);link(g,el,tip);link(g,tip,head);
  const h=new T.Group();h.name='Mirror_head';h.position.copy(head);g.add(h);
  const center=g.position.clone().add(head).applyQuaternion(flip);center.z+=0.39;
  const half=Math.tan(f*Math.PI/360),out=half*.65-Math.max(.10,Math.abs(center.x)-1.25)/8;
  const n=eye.clone().sub(center).normalize().add(new T.Vector3(side*out,p,1).normalize()).normalize().applyQuaternion(flip);
  h.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(n,new T.Vector3(),new T.Vector3(0,1,0)));
  box(h,'housing',[0,0,0],[.17,.29,.078],dark);box(h,'glass',[0,0,.042],[.153,.269,.009],glass);
 }
 root.userData.mirrorMounts24=mirrorMounts24;
}
function make(lod=0,variant='280.08'){
const hi=lod===0,med=lod<=1,fine=lod<=2,seg=[24,12,8,6][lod],steps=[5,2,1,1][lod],cfg=configs[variant]||configs['280.08'];
const root=new T.Group();root.name='Ikarus_'+variant+'_LOD'+lod;
const group=(name,parent=root)=>{let o=new T.Group();o.name=name;parent.add(o);return o};
const mat=(name,color,roughness=.6,metalness=0,extra={})=>{let m=new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide,...extra});m.name=name;return m};
const control={}, luminous={}, meshes=[];
function m(g,geo,material,x=0,y=0,z=0,name=''){let o=new T.Mesh(geo,material);o.position.set(x,y,z);o.name=name||material.name;o.castShadow=lod<2 && material!==glass;o.receiveShadow=true;g.add(o);meshes.push(o);return o}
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

function cleanGeometry(root){let done=new Set();root.traverse(o=>{if(!o.isMesh||done.has(o.geometry))return;let g=o.geometry;done.add(g);let p=g.attributes.position,n=g.attributes.normal,idx=g.index,keep=[];let a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();for(let i=0;i<(idx?.count||p.count);i+=3){let ia=idx?idx.getX(i):i,ib=idx?idx.getX(i+1):i+1,ic=idx?idx.getX(i+2):i+2;a.fromBufferAttribute(p,ia);b.fromBufferAttribute(p,ib).sub(a);c.fromBufferAttribute(p,ic).sub(a);if(b.cross(c).lengthSq()>1e-18)keep.push(ia,ib,ic)}g.setIndex(keep);if(n)for(let i=0;i<n.count;i++){a.fromBufferAttribute(n,i);if(a.lengthSq()<1e-12)a.set(0,1,0);else a.normalize();n.setXYZ(i,a.x,a.y,a.z)} });}
function batch(g,recursive=true){if(recursive)g.children.filter(x=>x.isGroup).forEach(x=>batch(x));let by=new Map();for(let x of g.children){if(!x.isMesh||x.name==='Continuous_corrugated_bellows'||x.name==='Continuous_joint_floor')continue;let key=x.material.uuid; if(!by.has(key))by.set(key,[]);by.get(key).push(x)}
 for(let arr of by.values()){if(arr.length<2)continue;let pp=[],nn=[],uv=[],ix=[],N=0;for(let o of arr){o.updateMatrix();let p=o.geometry.attributes.position,n=o.geometry.attributes.normal,u=o.geometry.attributes.uv,matN=new T.Matrix3().getNormalMatrix(o.matrix);for(let i=0;i<p.count;i++){let v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrix),no=n?new T.Vector3().fromBufferAttribute(n,i).applyNormalMatrix(matN):new T.Vector3(0,1,0);pp.push(...v.toArray());nn.push(...no.toArray());uv.push(u?u.getX(i):0,u?u.getY(i):0)}let idx=o.geometry.index;for(let i=0;i<(idx?idx.count:p.count);i++)ix.push(N+(idx?idx.getX(i):i));N+=p.count;g.remove(o);}
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pp,3));geo.setAttribute('normal',new T.Float32BufferAttribute(nn,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);let o=m(g,geo,arr[0].material,0,0,0,g.name+'_'+arr[0].material.name);o.castShadow=arr[0].castShadow;}
}
const cream=mat('Livery_Cream',0xe8e5d7,.42,.12),paint=mat('Livery_Accent',0x7d242b,.38,.16),bumper=mat('Period_White_Bumpers',0xe6e1d2,.47,.12),trim=mat('Aluminium',0xaab0ae,.32,.72),chrome=mat('Polished_Metal',0xc7cdce,.22,.85),black=mat('Rubber_Gaskets',0x191b1b,.83),tire=mat('Tyre',0x232524,.94),dark=mat('Chassis',0x292c2c,.84,.18),rim=mat('Wheel_Steel',0x666967,.57,.45),inside=mat('Interior_Beige',0xd6c6a9,.69),lower=mat('Wall_Panel',0x9d8c77,.8),seat=mat('Brown_Vinyl',0x704034,.64),seatBase=mat('Vinyl_Dark_Edge',0x442d28,.76),floor=mat('Ribbed_Rubber',0x373a38,.94),dash=mat('Instrument_Enamel',0x343737,.52,.1),hand=mat('Needle',0xf3ddad,.6),bellMat=mat('Bellows_Rubber',0x303335,.94),bellRing=mat('Bellows_Support_Collar',0x454947,.7,.25),glass=mat('Clear_Glazing',0xabc7cf,.11,.08,{transparent:med,opacity:hi?.17:med?.23:1,depthWrite:!med}),glassFar=mat('Distant_glazing',0x3f5158,.36,.15);
const red=0x9f151b,amber=0xc16c17;
function canvasTex(name,w,h,fn){let c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);let t=new T.CanvasTexture(c);t.name=name;t.colorSpace=T.SRGBColorSpace;return t}
if(hi){let nt=canvasTex('Floor_normal',128,128,(c,W,H)=>{for(let y=0;y<H;y++){let q=Math.sin(y*PI/2);c.fillStyle='rgb(128,'+Math.round(128+q*42)+','+Math.round(128+127*Math.sqrt(1-(q*.33)**2))+')';c.fillRect(0,y,W,1)}});nt.colorSpace=T.NoColorSpace;floor.normalMap=nt;floor.normalScale.set(.27,.27)}
const lum=(name,col,em)=>{const a=mat(name,col,.30,.05,{emissive:em,emissiveIntensity:0});luminous[name]=a;return a};
const lowLamp=lum('low',0xdbd6b7,0xffefcb),highLamp=lum('high',0xd8d7c8,0xfff0cc),tailLamp=lum('tail',red,0xff281c),brakeLamp=lum('brake',red,0xff281c),markLamp=lum('marker',0xe3c996,0xffdba0),turnLeft=lum('indicatorL',amber,0xffaa18),turnRight=lum('indicatorR',amber,0xffaa18),salLamp=lum('saloon',0xe4ddbb,0xffe6b9);
const front=group('Front_article'),rearPivot=group('Rear_article_pivot');rearPivot.position.set(0,F,J);rearPivot.rotation.order='YXZ';const rear=group('Rear_article',rearPivot);rear.position.set(0,-F,-J);
const joint=group('Articulation_module');control.rearPivot=rearPivot;control.doors=[];control.steer=[];control.rearSteer=[];control.stairBoxes=[];control.seats=[];control.dynamicMeshes=[];
const activeDoors=cfg.doors.map(i=>({...doors[i],slot:i}));
const bodyParts=[{g:front,a:J+G,b:8.25,ax:dimensions.axles.slice(0,2),end:1},{g:rear,a:-8.25,b:J-G,ax:[dimensions.axles[2]],end:-1}];
const archR=.66,wellR=.65,wellHalf=.72,wellInner=.53,doorBottom=.61;
function width(y){if(y<.48)return 1.207+(y-.32)*.18;if(y<.76)return 1.236+(y-.48)*.05;if(y<2.66)return 1.25;if(y<2.90)return 1.25-(y-2.66)*.27;return 1.185}
function sideP(part,s,z,y,d=0){let e=part.end,dist=8.25-Math.abs(z),round=part.end*z>0?.11*clamp((.36-dist)/.36,0,1)**2:0;return [s*(width(y)-round+d),y,z-e*(part.end*z>0?(.043*clamp((.36-dist)/.36,0,1)+.050*clamp((y-1.6)/1.3,0,1)+.035*clamp((.56-y)/.24,0,1)):0)]}
function endP(e,u,y,d=0){let w=width(y)-.11, z=8.207-.103*Math.pow(Math.abs(u),5)-.050*clamp((y-1.6)/1.3,0,1)-.035*clamp((.56-y)/.24,0,1);return [u*w,y,e*(z+d)]}
function archY(part,z){let y=.33;for(let ax of part.ax){let d=z-ax;if(Math.abs(d)<archR)y=Math.max(y,.51+Math.sqrt(archR**2-d*d))}return y}
function strip(part,g,s,a,b,y0,y1,ma,off=0,arch=true){if(b-a<.0001)return;let n=Math.max(1,Math.ceil((b-a)/[.20,.42,.9,2][lod])),zs=Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);if(arch)for(let ax of part.ax){for(let i=0;i<=[24,14,8,6][lod];i++){let z=ax+archR*Math.cos(PI*i/[24,14,8,6][lod])*.999999;if(z>a&&z<b)zs.push(z)}for(let yy of [y0,y1])if(yy>.51&&yy<.51+archR){let d=Math.sqrt(archR**2-(yy-.51)**2);for(let z of [ax-d,ax+d])if(z>a&&z<b)zs.push(z)}for(let z of [ax-archR-.0001,ax+archR+.0001])if(z>a&&z<b)zs.push(z)}
zs=[...new Set(zs)].sort((a,b)=>a-b);grid(g,zs.length-1,1,(u,v)=>{let z=zs[Math.round(u*(zs.length-1))],yl=arch?clamp(archY(part,z),y0,y1):y0;return sideP(part,s,z,yl+(y1-yl)*v,off)},ma,'Coachwork_strip')}
function windowRing(g,glassG,a,b,y0,y1,map,gm,sliding=true,r=.075){let outer=rounded(a,y0,b-a,y1-y0,r),inn=rounded(a+.027,y0+.027,b-a-.054,y1-y0-.054,Math.max(.018,r-.027));patch(g,outer,[inn],map,black,'Rubber_window_gasket');patch(glassG,inn,[],gm,med?glass:glassFar,'Window_glass');if(med){let o=rounded(a-.008,y0-.008,b-a+.016,y1-y0+.016,r+.008);patch(g,o,[outer],map,trim,'Window_bead')}
if(sliding&&fine){let y=y1-.24;patch(g,rect(a+.027,y-.014,b-a-.054,.028),[],map,black,'Sliding_window_rail');let x=a+(b-a)*.49;patch(g,rect(x-.012,y,.024,y1-y-.025),[],map,black,'Sliding_window_mullion');if(hi)patch(g,rect(x+.02,y+.035,.07,.025),[],map,trim,'Sliding_handle')}return outer}
function spans(part,s){let a=part.a,b=part.b,arr=[];if(s>0)return [[a,b]];for(let d of activeDoors.filter(d=>d.z>a&&d.z<b).sort((a,b)=>a.z-b.z)){arr.push([a,d.z-d.w/2]);a=d.z+d.w/2}arr.push([a,b]);return arr.filter(([a,b])=>b-a>.005)}
function winList(a,b,s,part){let l=a+.075,r=b-.075;let length=r-l;if(length<.31)return [];let n=Math.max(1,Math.round(length/1.39)),out=[];if(part.end===1&&s>0&&b===part.b&&length>3){r=b-1.28;length=r-l;n=Math.max(1,Math.round(length/1.37));out.push([b-1.18,b-.12])}
for(let i=0;i<n;i++)out.push([l+i*length/n+.018,l+(i+1)*length/n-.018]);return out.sort((a,b)=>a[0]-b[0])}
const wheelGroups=[];
for(const part of bodyParts){
 const body=group('Coachwork',part.g),gl=group('Glazing',part.g),sal=group('Saloon',part.g),under=group('Underframe',part.g),lit=group('Lights',part.g),doorsG=group('Door_mechanisms',part.g);part.body=body;part.sal=sal;
 for(const s of [-1,1]){
  const map=(z,y)=>sideP(part,s,z,y,.004),gm=(z,y)=>sideP(part,s,z,y,-.007);
  for(const [a,b] of spans(part,s)){
   strip(part,body,s,a,b,.33,1.53,paint);let holes=[];for(let [z0,z1] of winList(a,b,s,part)){
    let yy=s>0&&part.end===1&&z1>7.06?1.54:1.56;
    if(lod>=2){patch(body,rounded(z0,yy,z1-z0,2.72-yy,.05),[],map,glassFar)}else holes.push(windowRing(body,gl,z0,z1,yy,2.72,map,gm,z1-z0>.80))
   }
   patch(body,rect(a,1.53,b-a,1.37),holes,(z,y)=>sideP(part,s,z,y),cream,'Window_band');
   if(lod===3){/* opaque glazing is layered over coachwork at distance */}
   // Black waist rub rail, thin metal skirt rail and service seams. Follow arch cut-outs.
   if(med){let p=[];let n=Math.ceil((b-a)/(hi?.10:.23));for(let i=0;i<=n;i++){let z=a+(b-a)*i/n;if(archY(part,z)>.86){if(p.length>1)tube(body,p,.019,black,'Waist_rub_rail');p=[];continue}p.push(sideP(part,s,z,.89,.013))}if(p.length>1)tube(body,p,.019,black,'Waist_rub_rail')}
   if(med){strip(part,sal,s,a,b,F,1.53,lower,-.055,true);strip(part,sal,s,a,b,2.72,2.89,inside,-.052,false);
    for(let z=a+.48;z<b-.45;z+=.97){if(part.ax.some(ax=>Math.abs(ax-z)<archR+.47))continue;let rt=rounded(z-.40,.39,.80,.43,.024);patch(body,rt,[rounded(z-.392,.398,.784,.414,.018)],map,black,'Service_panel_gap');if(hi){let p=map(z,.77);box(body,p[0]+s*.008,p[1],p[2],.013,.028,.11,trim,.004,'Service_latch')}}
   }
  }
  if(s<0)for(let d of activeDoors.filter(d=>d.z>part.a&&d.z<part.b)){strip(part,body,s,d.z-d.w/2,d.z+d.w/2,.33,.55,paint,0,false);strip(part,body,s,d.z-d.w/2,d.z+d.w/2,2.76,2.90,cream,0,false)}
  for(let ax of part.ax)if(fine){let p=[];for(let i=0;i<=seg;i++){let t=PI*i/seg;p.push(sideP(part,s,ax+archR*Math.cos(t),.51+archR*Math.sin(t),.006))}tube(body,p,.014,paint,'Wheel_arch_lip')}
  if(med){for(let z0 of [part.a+.35,part.b-.35]){let z=z0; if(s<0&&activeDoors.some(d=>Math.abs(d.z-z)<d.w/2+.1))z+=z0<(part.a+part.b)/2?1.12:-1.12;let p=sideP(part,s,z,1.18,.01);box(lit,...p,.025,.085,.11,s>0?turnLeft:turnRight,.01,'Side_marker')}}
 }
 // Longitudinal roof surface: rounded shoulders, slightly arched crown, no cap holes.
 grid(body,[18,12,8,4][lod],Math.ceil((part.b-part.a)/.8),(u,v)=>{let x=(u*2-1)*width(2.90),z=part.a+(part.b-part.a)*v,y=2.90+.14*(1-(x/width(2.90))**2);let shrink=part.end*z>0?.11*clamp((.36-(8.25-Math.abs(z)))/.36,0,1)**2:0;return [x*(1-shrink/width(2.90)),y,z-part.end*(part.end*z>0?.05+.043*clamp((.36-(8.25-Math.abs(z)))/.36,0,1)+.103*Math.pow(Math.abs(u*2-1),5)*clamp((.36-(8.25-Math.abs(z)))/.36,0,1)+.01*clamp((.36-(8.25-Math.abs(z)))/.36,0,1):0)]},cream,'Curved_roof');
 if(med){for(let z=part.a+1.25;z<part.b-1.0;z+=3.0){box(body,0,3.008,z,.78,.045,.66,cream,.018,'Roof_hatch');if(hi)for(let k=0;k<4;k++)box(body,0,3.037,z-.18+k*.12,.57,.009,.017,black,0,'Vent_louvre')}}
 // Shallow wrapping end face, separate windshield cutouts, rounded top closure.
 let e=part.end,emap=(u,y)=>endP(e,u,y,.005),egm=(u,y)=>endP(e,u,y,-.007);
 grid(body,lod===3?5:12,lod===3?1:5,(u,v)=>endP(e,u*2-1,.33+(1.53-.33)*v),paint,'End_lower_panel');
 let endHoles=[];if(e>0){for(let [a,b] of [[-.965,-.015],[.015,.965]])endHoles.push(windowRing(body,gl,a,b,1.57,2.84,emap,egm,false,.075))}else endHoles.push(windowRing(body,gl,-.965,.965,1.57,2.82,emap,egm,false,.10));
 patch(body,rect(-1,1.53,2,1.37),endHoles,(u,y)=>endP(e,u,y),cream,'End_window_panel');
 grid(body,lod===3?5:12,1,(u,v)=>{let x=2*u-1,p=endP(e,x,2.90);return [p[0],2.90+.14*(1-x*x)*v,p[2]-.01*e*v]},cream,'Roof_end_cap');
 // Curved edge return closes the narrow transition between the flat side and the front panel.
 for(let s of [-1,1]){for(let [lo,up,ma] of [[.33,1.53,paint],[1.53,2.9,cream]])grid(body,lod===3?1:4,lod===3?2:8,(u,v)=>{let y=lo+(up-lo)*v,p=sideP(part,s,e*8.25,y),q=endP(e,s,y);return p.map((a,i)=>a+(q[i]-a)*u)},ma,'End_corner_return')}
 // Underbody, sealed floor/arches and threshold openings.
 if(fine)box(under,0,.47,(part.a+part.b)/2,1.06,.27,part.b-part.a-.17,dark,.02,'Chassis_spine');
 if(med){
 function floorBand(x0,x1,l,r,name){
  // Shape the floor return under the inner wall of the compound end panel.
  const limit=x=>Math.min(8.09,8.207-.103*Math.pow(Math.min(1,Math.abs(x)/1.14),5)-.026);
  const surface=(u,v,h)=>{let x=x0+(x1-x0)*u,L=Math.max(l,-limit(x)),R=Math.min(r,limit(x));return [x,h,L+(R-L)*v]};
  for(let y of [F,F-.066])grid(sal,8,1,(u,v)=>surface(u,v,y),floor,name);
  for(let k of [0,1])grid(sal,8,1,(u,v)=>surface(u,k,F-.066*v),floor,'Floor_end');
  for(let k of [0,1])grid(sal,1,1,(u,v)=>surface(k,u,F-.066*v),floor,'Floor_edge');
 }
 floorBand(-wellInner,wellInner,part.a,part.b,'Aisle_floor');
 for(let s of [-1,1])for(let [a,b] of spans(part,s)){let ss=[[a,b]];for(let ax of part.ax)ss=ss.flatMap(([l,r])=>[[l,Math.min(r,ax-wellHalf)],[Math.max(l,ax+wellHalf),r]].filter(([l,r])=>r-l>.001));for(let [l,r] of ss)floorBand(s*wellInner,s*1.18,l,r,'Outboard_floor')}
 for(let s of [-1,1])for(let ax of part.ax){let H=z=>Math.max(F,.51+Math.sqrt(Math.max(0,wellR**2-z*z)));let n=hi?28:12;grid(sal,n,1,(u,v)=>[s*(wellInner+(1.19-wellInner)*v),H(-wellHalf+2*wellHalf*u)+.024,ax-wellHalf+2*wellHalf*u],dark,'Curved_wheel_tub');grid(sal,n,1,(u,v)=>[s*wellInner,.34+(H(-wellHalf+2*wellHalf*u)+.024-.34)*v,ax-wellHalf+2*wellHalf*u],dark,'Wheel_tub_aisle_wall');for(let z of [-wellHalf,wellHalf])box(sal,s*.86,.64,ax+z,.65,.60,.015,dark,0,'Wheel_tub_end')}
 // Internal roof lining ends exactly at the joint mating plane.
 grid(sal,8,Math.ceil((part.b-part.a)/1.3),(u,v)=>{let x=(u*2-1)*1.16;return [x,2.88+.102*(1-(x/1.16)**2),part.a+(part.b-part.a)*v]},inside,'Interior_ceiling');
 box(sal,0,1.20,e*(8.25-.17),2.16,.52,.04,lower,.02,'End_inner_wall');}
 // White bumper, black rubber blocks, front inset grille, single circular headlights.
 grid(body,lod===3?6:20,3,(u,v)=>endP(e,u*2-1,.445+.235*v,.025+.018*Math.sin(v*PI)),bumper,'Wraparound_bumper');
 for(let s of [-1,1]){patch(body,rounded(s*.62-.115,.503,.23,.115,.013),[],(u,y)=>endP(e,u,y,.047),black,'Bumper_rubber_block');
  if(e>0){let x=s*.86;if(s===1){grid(body,lod===3?6:24,1,(u,v)=>endP(1,-.96+1.92*u,.716+.292*v,.010),black,'Grille_recess');if(fine)for(let j=0;j<7;j++)grid(body,12,1,(u,v)=>endP(1,-.65+1.30*u,.752+j*.035+.012*v,.017),j===3?trim:rim,'Radiator_grille_slats')}
   cylinder(lit,x,.86,8.187,.125,.043,black,'z',.125,seg,'Headlamp_recess');cylinder(lit,x,.86,8.209,.107,.026,chrome,'z',.107,seg,'Headlamp_bezel');cylinder(lit,x,.86,8.226,.091,.018,lowLamp,'z',.091,seg,'Headlamp_lens');if(hi){for(let j=-3;j<=3;j++)box(lit,x+j*.019,.86,8.236,.005,.14*Math.sqrt(1-(j/4)**2),.004,trim,0,'Lens_fluting')}
   box(lit,x,1.15,8.189,.177,.083,.024,s>0?turnLeft:turnRight,.018,'Front_indicator');box(lit,s*1.02,2.91,8.127,.085,.035,.035,markLamp,.006,'Clearance_lamp');
  }else{
   // Rear has the characteristic low horizontal rectangular lamp clusters.
   box(lit,s*.84,.83,-8.179,.43,.155,.026,black,.010,'Rear_lamp_bezel');
   for(let [i,ma] of [s>0?turnLeft:turnRight,brakeLamp,tailLamp].entries())box(lit,s*(.70+i*.135),.83,-8.197,.123,.123,.018,ma,.008,'Rear_signal_lens');
   box(lit,s*.9,.38,-8.138,.11,.055,.025,tailLamp,.006,'Rear_reflector');
  }
 }
 if(e>0){if(hi){let badge=mat('Ikarus_badge',0xffffff,.42,.3,{transparent:true,depthWrite:false,map:canvasTex('Badge',256,64,(c)=>{c.clearRect(0,0,256,64);c.fillStyle='#b8bdbd';c.font='italic bold 51px serif';c.textAlign='center';c.textBaseline='middle';c.fillText('Ikarus',128,32)})});m(body,new T.PlaneGeometry(.31,.077),badge,0,1.31,8.220,'Ikarus_script')}
 if(med){const tab=group('PaperBoards',front);
 for(let side of [false,true]){let ma=mat(side?'PaperSide':'PaperFront',0xffffff,.88,0,{map:canvasTex(side?'Direction':'Route',side?768:256,256,(c,w,h)=>{c.fillStyle='#edc746';c.fillRect(0,0,w,h);c.fillStyle='#151309';c.textAlign='center';c.textBaseline='middle';c.font='bold 188px serif';c.fillText('10',124,132);if(side){c.font='bold 72px serif';c.fillText('VRÚTKY',495,85,470);c.font='bold 55px serif';c.fillText('Žel. stanica',495,173,470)}})});let o=m(tab,new T.PlaneGeometry(side?.86:.29,.29),ma,side?-1.226:-.72,1.76,side?5.68:8.035,ma.name);if(side)o.rotation.y=-PI/2;}
 }
 if(fine){for(let s of [-1,1]){let xx=s*.55;let pivot=group('Wiper_'+s,body);pivot.position.set(xx,1.61,8.167);rod(pivot,[0,0,0],[s*.23,.66,.005],.009,black);rod(pivot,[s*.23,.46,.014],[s*.21,.92,.014],.014,black);control['wiper'+s]=pivot}}
 }
 // Each door has two pairs with independent hinges; four long glazed folding leaves.
 for(let d of activeDoors.filter(d=>d.z>part.a&&d.z<part.b)){
  const {z,w,slot}=d,pairs=[],dg=group('Door_'+(slot+1),doorsG),leafw=w/4;
  for(let dir of [-1,1]){
   let pivot=group('Outer_hinge_'+dir,dg);pivot.position.set(-1.237,0,z-dir*w/2);let child=group('Inner_hinge',pivot);child.position.z=dir*leafw;
   for(let leaf of [pivot,child]){let a=dir>0?0:-leafw,lo=a+.008,up=a+leafw-.008,map=(q,y)=>[0,y,q],gm=(q,y)=>[.007,y,q],hs=[];
    if(lod>=2){patch(leaf,rect(lo,doorBottom,up-lo,2.76-doorBottom),[],(q,y)=>[0,y,q],cream,'Door_leaf_skin');for(let yy of [.81,1.72])patch(leaf,rect(lo+.047,yy,up-lo-.094,.76),[],(q,y)=>[-.017,y,q],glassFar)}
    else{for(let [y0,y1] of [[.78,1.45],[1.61,2.63]])hs.push(windowRing(leaf,leaf,lo+.027,up-.027,y0,y1,map,gm,false,.075));patch(leaf,rect(lo,doorBottom,up-lo,2.76-doorBottom),hs,(q,y)=>[.002,y,q],cream,'Door_leaf_skin');for(let zz of [lo,up])box(leaf,.008,(doorBottom+2.76)/2,zz,.033,2.76-doorBottom,.016,black,0,'Leaf_seal')}
   }pairs.push({pivot,child,d:dir,leafw,slot})
  }control.doors[slot]=pairs;
  const obstacles=[];control.stairBoxes.push({slot,obstacles,z,w});
  const stair=(x,y,wid,h,name,ma=floor)=>{box(sal,x,y,z,wid,h,w-.046,ma,0,name);obstacles.push({min:[x-wid/2,y-h/2,z-w/2+.023],max:[x+wid/2,y+h/2,z+w/2-.023],name})};
  stair(-.958,.535,.55,.055,'Lower_step');stair(-1.222,.567,.027,.014,'Lower_nosing',trim);
  stair(-.665,.725,.25,.05,'Middle_step');stair(-.778,.754,.025,.015,'Middle_nosing',trim);
  stair(-.53,.929,.035,.022,'Upper_nosing',trim);stair(-1.10,.425,.04,.16,'Lower_riser',dark);stair(-.781,.634,.025,.16,'Middle_riser',lower);stair(-.54,.824,.025,.18,'Upper_riser',lower);
  if(med)for(let s of [-1,1]){let zz=z+s*(w/2+.055);rod(sal,[-.54,F,zz],[-.54,2.85,zz],.023,black);rod(sal,[-.54,1.66,zz],[-1.16,1.66,zz],.016,black)}
 }
 // Axles with tyre and wheel hubs, middle axle dual tyres.
 for(let ax of part.ax){
  let ai=dimensions.axles.indexOf(ax);if(fine)cylinder(under,0,.51,ax,.105,1.86,dark,'x');
  for(let s of [-1,1]){
   let p=group('Axle_'+(ai+1)+'_Wheel_'+(s>0?'L':'R'),part.g);p.position.set(s*.99,.51,ax);if(ai===0)control.steer.push(p);if(ai===2)control.rearSteer.push(p);
   let ww=hi?.265:.26;
   if(med){torus(p,0,0,0,.388,.118,tire,'x');cylinder(p,0,0,0,.36,ww,rubberMat(),'x',.36,seg);for(let j of [-1,1])cylinder(p,j*.123,0,0,.367,.019,tire,'x',.367,seg);if(ai===1){torus(p,-s*.245,0,0,.388,.118,tire,'x');cylinder(p,-s*.245,0,0,.36,ww,tire,'x')}}
   else cylinder(p,0,0,0,.51,.28,tire,'x',.51,Math.max(8,seg));
   cylinder(p,s*.144,0,0,.294,.035,rim,'x',.294,seg,'Steel_wheel_disc');
   if(fine){cylinder(p,s*.165,0,0,.205,.026,dark,'x',.205,seg,'Recessed_rim');cylinder(p,s*.184,0,0,.105,.065,rim,'x',.102,seg,'Hub');for(let j=0;j<(hi?10:5);j++){let a=2*PI*j/(hi?10:5);cylinder(p,s*.185,Math.sin(a)*.151,Math.cos(a)*.151,.017,.024,chrome,'x',.017,6,'Wheel_nut');if(hi)cylinder(p,s*.166,Math.sin(a)*.245,Math.cos(a)*.245,.027,.006,black,'x',.027,8,'Wheel_vent')}}
  }
 }
 function rubberMat(){return tire}
 // Passenger seating. Rows kept out of door stairwells; exact seat count at LOD0/1.
 if(med){
  let rows=[];
  const row=(s,z,n=2)=>{for(let i=0;i<n;i++)rows.push({x:s*(.96-i*.465),z})};
  if(variant==='280.10'){
   if(e>0){for(let z of [5.82,5.05,4.28,3.51,2.74,1.97,1.20,.43,-.34])row(1,z);for(let z of [5.07,4.30,3.53,2.76,1.99,1.22,.45,-.32])row(-1,z)}
   else {for(let z of [-2.84,-3.61,-4.38,-5.15,-5.92,-6.69,-7.46])row(1,z);for(let z of [-4.16,-4.93,-5.70,-6.47])row(-1,z);row(-1,-7.24,1)}
  }else{
   if(e>0){for(let z of [5.82,5.02,4.22,3.42,2.62,1.82,1.02,.22,-.56])row(1,z,1);for(let z of [5.82,5.04,4.26,1.30,.50,-.30])row(-1,z,2);row(-1,2.04,1)}
   else{for(let z of [-2.66,-3.40,-4.14,-4.88,-5.62,-6.36,-7.10,-7.82])row(1,z,1);for(let z of [-3.91,-4.69,-5.47])row(-1,z,2);row(-1,-6.18,1)}
  }
  for(let {x,z} of rows){let raise=part.ax.some(a=>Math.abs(a-z)<.66)&&Math.abs(x)>.35?.23:0,y=F+raise;control.seats.push({x,z,article:e});
   box(sal,x,y+.38,z,.43,.105,.44,seat,hi?.037:0,'Vinyl_seat_cushion');box(sal,x,y+.68,z-.198,.43,.53,.105,seat,hi?.035:0,'Vinyl_seat_back');if(hi){box(sal,x,y+.935,z-.20,.38,.025,.10,seatBase,.007,'Seat_upper_seam');for(let s of [-1,1])rod(sal,[x+s*.15,y+.03,z+.12],[x+s*.15,y+.34,z+.09],.016,black);rod(sal,[x-.16,y+.95,z-.22],[x+.16,y+.95,z-.22],.017,trim)}else box(sal,x,y+.18,z,.09,.32,.10,dark);
  }
  for(let x of [-.78,.78]){rod(sal,[x,2.72,part.a+.14],[x,2.72,part.b-.16],.022,black);if(hi)for(let z=part.a+.6;z<part.b-.3;z+=1.55)rod(sal,[x,2.72,z],[x,2.95,z],.014,black)}
  for(let z=part.a+.75;z<part.b-.45;z+=1.65){box(sal,0,2.95,z,.22,.055,.66,trim,.016,'Fluorescent_housing');box(sal,0,2.911,z,.18,.027,.60,salLamp,.008,'Light_diffuser')}
 }
}
// The articulated tunnel is a closed continuous corrugated mesh. Each cross-section point
// moves between its fixed front flange and its rigidly transformed trailer flange.
function ringPoints(n){let out=[];let m=Math.max(2,n),push=(x,y,nx,ny)=>out.push({x,y,nx,ny});for(let i=0;i<m;i++){let x=-1.195+2.39*i/m;push(x,.36,0,-1)}
for(let i=0;i<m*2;i++){let y=.36+(2.90-.36)*i/(m*2);push(width(y)-.012,y,1,0)}
for(let i=0;i<m*2;i++){let x=width(2.90)*(1-2*i/(m*2));push(x,2.90+.14*(1-(x/width(2.90))**2),x*.23,1)}
for(let i=0;i<m*2;i++){let y=2.90-(2.90-.36)*i/(m*2);push(-width(y)+.012,y,-1,0)}return out}
const rings=ringPoints([8,5,3,2][lod]),N=rings.length,folds=[15,10,6,3][lod],U=folds*[6,4,3,2][lod];
function makeDynamic(g,nu,nv,closed,ma,name){let p=new Float32Array((nu+1)*nv*3),uv=[],idx=[];for(let i=0;i<=nu;i++)for(let j=0;j<nv;j++)uv.push(j/(nv-1),i/nu);
for(let i=0;i<nu;i++)for(let j=0;j<(closed?nv:nv-1);j++){let a=i*nv+j,b=(i+1)*nv+j,c=i*nv+(j+1)%nv,d=(i+1)*nv+(j+1)%nv;idx.push(a,b,d,a,d,c)}
let g0=new T.BufferGeometry();g0.setAttribute('position',new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage));g0.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g0.setIndex(idx);let o=m(g,g0,ma,0,0,0,name);o.frustumCulled=false;return o}
let mech=makeDynamic(joint,U,N,true,bellMat,'Continuous_corrugated_bellows'),floorMesh=med?makeDynamic(joint,8,7,false,floor,'Continuous_joint_floor'):null;
control.dynamicMeshes=[mech,...(floorMesh?[floorMesh]:[])];
const turntable=group('Turntable_pivot',joint);turntable.position.set(0,F,J);control.turntable=turntable;
if(med){cylinder(turntable,0,.005,0,.91,.019,floor,'y',.635,seg*2,'Rotating_floor_disc');
 torus(turntable,0,.015,0,.90,.009,black,'y');
 for(let s of [-1,1]){for(let k of [.31,.64,.98]){let ps=[];for(let i=0;i<=12;i++){let a=-1.07+2.14*i/12;ps.push([s*.91*Math.cos(a),k,.76*Math.sin(a)])}tube(turntable,ps,.022,black,'Joint_safety_rail')}
 for(let a of [-.96,0,.96])rod(turntable,[s*.91*Math.cos(a),.04,.76*Math.sin(a)],[s*.91*Math.cos(a),.99,.76*Math.sin(a)],.024,black)}
}
if(fine){cylinder(joint,0,.49,J,.43,.20,dark,'y',.43,seg,'Pivot_bearing');cylinder(joint,0,.36,J,.28,.10,trim,'y',.28,seg,'Pivot_plate')}
function flange(part,z){let o=group('Bellows_flange',part.g),n=rings.length;grid(o,n,1,(u,v)=>{let r=rings[Math.round(u*n)%n];return [r.x+r.nx*.05*(v-.5),r.y+r.ny*.015*(v-.5),z+(v-.5)*.064]},bellRing,'Flange_ring');
 if(med){let p=rings.map(r=>[r.x*.965,r.y,z]);p.push(p[0]);tube(o,p,.025,black,'Interior_joint_seal')}}
flange(bodyParts[0],J+G);flange(bodyParts[1],J-G);
let lastYaw=NaN,lastPitch=NaN;
function articulate(yaw,pitch){yaw=clamp(yaw,-35,35)*PI/180;pitch=clamp(pitch,-4,4)*PI/180;if(yaw===lastYaw&&pitch===lastPitch)return;lastYaw=yaw;lastPitch=pitch;rearPivot.rotation.set(pitch,yaw,0,'YXZ');turntable.rotation.set(pitch/2,yaw/2,0,'YXZ');turntable.position.y=F+.008+Math.abs(pitch)*.55;
 for(let a of control.rearSteer)a.rotation.y=-yaw*.45;
 const q=rearPivot.quaternion, rp=rearPivot.position, A=new T.Vector3(),B=new T.Vector3(),normal=new T.Vector3(),n2=new T.Vector3();
 let p=mech.geometry.attributes.position;
 for(let i=0;i<=U;i++){let u=i/U,fold=(.5-.5*Math.cos(u*folds*2*PI)),ease=Math.min(1,u*U/2,(1-u)*U/2);for(let j=0;j<N;j++){let r=rings[j];A.set(r.x,r.y,J+G);B.set(r.x,r.y-F,-G).applyQuaternion(q).add(rp);let dist=A.distanceTo(B),amp=Math.min(.058,dist/folds*.48)*fold*ease;normal.set(r.nx,r.ny,0).normalize();n2.copy(normal).applyQuaternion(q);normal.lerp(n2,u).normalize();A.lerp(B,u).addScaledVector(normal,-amp);p.setXYZ(i*N+j,A.x,A.y,A.z)}}
 p.needsUpdate=true;mech.geometry.computeVertexNormals();mech.geometry.computeBoundingSphere();
 if(floorMesh){let p=floorMesh.geometry.attributes.position;for(let i=0;i<=8;i++){let u=i/8;for(let j=0;j<7;j++){let x=-1.17+2.34*j/6;A.set(x,F,J+G);B.set(x,0,-G).applyQuaternion(q).add(rp);A.lerp(B,u);p.setXYZ(i*7+j,...A.toArray())}}p.needsUpdate=true;floorMesh.geometry.computeVertexNormals();floorMesh.geometry.computeBoundingSphere()}
}
articulate(0,0);
// Ikarus cab: shallow angled enamel instrument board, three-spoke wheel, tall manual stick.
if(med){
 const cab=group('Driver_station',front);
 box(cab,.69,1.22,6.45,.52,.24,.53,seat,hi?.045:0,'Driver_seat_cushion');box(cab,.69,1.63,6.19,.52,.64,.13,seat,hi?.04:0,'Driver_seat_back');box(cab,.69,1.04,6.45,.30,.15,.37,dark,.02,'Seat_pedestal');
 box(cab,.68,1.25,5.99,1.04,.62,.045,lower,.013,'Cab_partition');if(hi){box(cab,.69,1.95,6.0,.95,.72,.012,glass,0,'Cab_partition_glass');rod(cab,[.17,1.53,5.99],[.17,2.75,5.99],.022,black)}
 // Late Martin city configuration: fully screened cab, vs the half-partition of regional .10.
 if(variant==='280.08'){const partition=group('City_enclosed_cab_partition',cab);
  box(partition,.16,1.19,6.65,.045,.49,1.32,lower,.008,'Cab_side_lower');
  box(partition,.16,2.04,6.65,.014,1.15,1.32,glass,0,'Cab_side_glass');
  for(let z of [6.00,6.37,7.05,7.30])rod(partition,[.16,1.42,z],[.16,2.67,z],.016,black);
  for(let y of [1.43,2.65])rod(partition,[.16,y,6.0],[.16,y,7.30],.018,black);
  box(partition,.16,2.72,6.65,.055,.12,1.34,lower,.008,'Cab_side_header');
  if(hi)rod(partition,[.128,1.52,6.91],[.128,1.52,7.03],.014,chrome);
 }
 box(cab,0,1.44,7.99,2.16,.22,.38,dash,.04,'Dashboard_base');
 let panel=group('Instrument_board',cab);panel.position.set(.56,1.57,7.74);panel.rotation.x=-.30;
 box(panel,0,0,0,1.18,.39,.11,dash,.033,'Angled_enamel_panel');
 let side=group('Right_switch_board',cab);side.position.set(-.31,1.53,7.64);side.rotation.y=.27;side.rotation.x=-.35;
 box(side,0,0,0,.56,.45,.11,dash,.024,'Switch_console');
 control.needles=[];control.gaugeMats=[];control.indicators=[];control.switches=[];
 function gaugeTex(max,label){return canvasTex('Dial_'+label,256,256,(c)=>{c.fillStyle='#252a2a';c.beginPath();c.arc(128,128,127,0,PI*2);c.fill();c.strokeStyle='#e7e5d4';c.fillStyle='#e7e5d4';c.textAlign='center';c.textBaseline='middle';for(let i=0;i<=20;i++){let a=PI*.77+i*PI*1.46/20;let rr=i%5===0?91:102;c.lineWidth=i%5===0?3.5:1.75;c.beginPath();c.moveTo(128+Math.cos(a)*rr,128+Math.sin(a)*rr);c.lineTo(128+Math.cos(a)*114,128+Math.sin(a)*114);c.stroke();if(i%5===0){c.font='20px Arial';c.fillText(String(Math.round(max*i/20)),128+Math.cos(a)*77,128+Math.sin(a)*77)}}c.font='18px Arial';c.fillText(label,128,171)})}
 function gauge(x,y,r,max,label){cylinder(panel,x,y,-.066,r+.010,.023,chrome,'z',r+.01,seg*2,'Gauge_bezel');const ma=mat('Dial_'+label,0xffffff,.68,0,{map:gaugeTex(max,label),emissive:0xd9c699,emissiveIntensity:0});ma.emissiveMap=ma.map;control.gaugeMats.push(ma);let o=m(panel,new T.CircleGeometry(r,seg*2),ma,x,y,-.081,'Gauge_face');o.rotation.y=PI;let pivot=group('Needle_'+label,panel);pivot.position.set(x,y,-.095);box(pivot,0,r*.39,0,.006,r*.89,.004,hand,0,'Needle');cylinder(pivot,0,0,-.004,.012,.008,black,'z',.012,10);control.needles.push(pivot)}
 gauge(.31,.015,.136,25,'x100');gauge(-.30,.012,.145,100,'km/h');gauge(.025,.073,.064,10,'bar I');gauge(.025,-.075,.064,10,'bar II');
 if(hi){for(let i=0;i<12;i++){let x=-.19+(i%4)*.125,y=.145-Math.floor(i/4)*.135;let color=i<4?0x9e2520:i<8?0x184b35:0xb87320;let ma=mat('Warning_'+i,color,.39,0,{emissive:i<4?0xff3924:i<8?0x38ff81:0xffbb39,emissiveIntensity:0});box(side,x,y,-.062,.070,.050,.025,black,.006,'Rocker_socket');let sw=group('Rocker_'+i,side);sw.position.set(x,y,-.077);box(sw,0,0,0,.057,.039,.025,ma,.004,'Rocker_button');control.indicators.push(ma);control.switches.push(sw)}}
 let col=group('Steering_column',cab);rod(col,[.69,F,7.24],[.69,1.76,7.14],.053,dark);cylinder(col,.69,1.12,7.22,.095,.34,black,'y',.075);
 let mount=group('Steering_wheel_mount',cab);mount.position.set(.69,1.78,7.10);mount.rotation.x=PI*.31;let spin=group('Steering_rotation',mount);control.wheel=spin;torus(spin,0,0,0,.294,.019,black);for(let a of [0,2*PI/3,4*PI/3]){let s=box(spin,Math.sin(a)*.143,Math.cos(a)*.143,0,.078,.254,.028,dash,.012,'Steering_spoke');s.rotation.z=-a}cylinder(spin,0,0,-.017,.084,.043,dash,'z',.084,seg,'Horn_pad');
 let gear=group('Manual_gear_lever',cab);gear.position.set(.20,F+.05,6.92);control.gear=gear;cylinder(gear,0,.09,0,.079,.18,black,'y',.042);rod(gear,[0,.09,0],[.025,.61,.09],.018,chrome);box(gear,.025,.62,.09,.067,.067,.071,black,.019,'Shift_knob');
 control.pedals=[];for(let [i,x] of [.91,.70,.46].entries()){let p=group(['Accelerator','Brake','Clutch'][i],cab);p.position.set(x,F+.105,7.60);let o=box(p,0,0,0,.12,.19,.04,black,.012,'Pedal');o.rotation.x=-.47;control.pedals.push(p)}
 let pb=group('Parking_brake',cab);pb.position.set(1.05,1.03,6.77);rod(pb,[0,0,0],[0,.32,.11],.019,chrome);box(pb,0,.33,.11,.05,.075,.05,black,.008);control.park=pb;
 if(hi){rod(cab,[0,2.86,7.95],[0,2.67,7.91],.013,black);box(cab,0,2.66,7.90,.27,.11,.035,chrome,.012,'Interior_mirror')}
}
// Batch static geometry without collapsing animated pivots or dynamic joint surfaces.
batch(root); // joint dynamic meshes each use distinct material and aren't merged with other mesh siblings.
cleanGeometry(root);
root.userData={dimensions,variant,seatCount:control.seats.length,prototypeSeatCount:cfg.seatCount,doorSlots:cfg.doors,doorLeaves:cfg.doors.map(()=>4),lod,forward:'+Z',up:'+Y',right:'-X',left:'+X',maxPreviewYaw:35,maxPreviewPitch:4,gearbox:cfg.gearbox};
addMirrors24(root);
let counts={triangles:0,meshes:0,vertices:0};root.traverse(o=>{if(o.isMesh){counts.triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;counts.vertices+=o.geometry.attributes.position.count;counts.meshes++}});
function apply(s){paint.color.setHex(s.livery===1?0x235b91:0x82292f);cream.color.setHex(0xe4e1d3);for(let [i,pairs] of control.doors.entries()){if(!pairs)continue;for(let p of pairs){let ang=(s.doorPos?.[i]||0)*PI*.465;p.pivot.rotation.y=p.d*ang;p.child.rotation.y=-2*p.d*ang}}
 articulate(s.yaw||0,s.pitch||0);for(let a of control.steer)a.rotation.y=-(s.steer||0)*.43;
 if(control.wheel)control.wheel.rotation.z=(s.steer||0)*PI*1.2;
 if(control.needles)control.needles.forEach((n,i)=>n.rotation.z=2.27-(s.gauge||0)*4.54*(i===0?1:.72+i*.045));
 if(control.gaugeMats)for(let a of control.gaugeMats)a.emissiveIntensity=s.dash?.5:0;
 if(control.indicators)control.indicators.forEach((a,i)=>a.emissiveIntensity=s.test?(i%2?1.7:2.4):0);
 if(control.switches)control.switches.forEach((o,i)=>o.rotation.x=s.doorPos?.[i]>.5?-.25:0);
 if(control.gear){control.gear.rotation.x=s.gear==='N'?0:(+s.gear%2===0?.12:-.12);control.gear.rotation.z=s.gear==='N'?0:s.gear==='R'?-.18:((+s.gear-1)/2|0)*.10-.10}
 if(control.park)control.park.rotation.x=s.park?-.43:0;if(control.pedals)control.pedals.forEach((g,i)=>g.rotation.x=(i===0?s.accel||0:i===1?s.pedalBrake||0:s.clutch||0)*.24);
 for(let [name,a] of Object.entries(luminous)){let on=name==='low'?s.low||s.high:name==='high'?s.high:name==='tail'||name==='marker'?s.marker||s.low||s.high:name==='brake'?s.brake:name==='indicatorL'?(s.hazard||s.left)&&s.blink:name==='indicatorR'?(s.hazard||s.right)&&s.blink:name==='saloon'?s.saloon:name==='sign'?s.sign:false;a.emissiveIntensity=on?(name==='low'?(s.high?5:3):name==='saloon'?2.8:name==='sign'?.9:2.2):0}
 for(let dir of [-1,1])if(control['wiper'+dir])control['wiper'+dir].rotation.z=s.wipers?-dir*Math.sin((s.time||0)*3)*.65:0;
}
return {root,control,counts,apply,articulate,luminous,material:{cream,paint}};
}
return {make,dimensions,configs,doors,mirrorProfile24};
})();
