// CPU perspective renderer used only when WebGL2 is unavailable. It preserves the same
// simulation and route coordinates; graphics are deliberately simplified.
function makeFallbackRenderer(canvas){
 const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw new Error('Zariadenie neposkytuje WebGL 2 ani Canvas 2D.');
 let ratio=1,w=innerWidth,h=innerHeight;
 const resize=()=>{canvas.width=Math.max(1,Math.floor(w*ratio));canvas.height=Math.max(1,Math.floor(h*ratio));ctx.setTransform(ratio,0,0,ratio,0,0);};
 const color=(n,m=1)=>`rgb(${Math.round(Math.min(255,((n>>16)&255)*m))},${Math.round(Math.min(255,((n>>8)&255)*m))},${Math.round(Math.min(255,(n&255)*m))})`;
 const rearViews=[-1,1].map(side=>{const c=document.createElement('canvas');c.width=104;c.height=230;return{side,c,ctx:c.getContext('2d')};});let rearAt=0;
 function rearDraw(a){
  const c=a.ctx,W=a.c.width,H=a.c.height,side=a.side,fx=Math.sin(s.yaw),fz=-Math.cos(s.yaw),rx=Math.cos(s.yaw),rz=Math.sin(s.yaw);
  const x=s.x+fx*(configFor(s).front-1.13)+rx*side*1.72,z=s.z+fz*(configFor(s).front-1.13)+rz*side*1.72,eye=2.55,theta=s.yaw+Math.PI-side*.10+side*2*(s.damage?.[side]?.turn||0),dx=Math.sin(theta),dz=-Math.cos(theta),rX=Math.cos(theta),rZ=Math.sin(theta),f=H*.93;
  const cam=p=>[(p[0]-x)*rX+(p[2]-z)*rZ,p[1]+(p[3]===true?0:osmWorld.terrain.at(p[0],p[2]))-eye-(s.y||0),(p[0]-x)*dx+(p[2]-z)*dz];
  function poly(p,col){let pts=p.map(cam),cl=[];for(let i=0;i<pts.length;i++){const u=pts[i],v=pts[(i+1)%pts.length],ia=u[2]>.5,ib=v[2]>.5;if(ia)cl.push(u);if(ia!==ib){let n=(.5-u[2])/(v[2]-u[2]);cl.push([u[0]+(v[0]-u[0])*n,u[1]+(v[1]-u[1])*n,.5]);}}if(cl.length<3)return;c.beginPath();cl.forEach((v,i)=>{const xx=W/2-v[0]*f/v[2],yy=H*.38-v[1]*f/v[2];i?c.lineTo(xx,yy):c.moveTo(xx,yy);});c.closePath();c.fillStyle=col;c.fill();}
  c.fillStyle='#bad3da';c.fillRect(0,0,W,H);c.fillStyle='#92a77e';c.fillRect(0,H*.38,W,H*.62);
  const tiles=osmWorld.nearby(x,z,mirrorRange20(settings.mirrors)),items=[];
  for(const t of tiles){for(const r of t.roads){let mx=(r.ax+r.bx)/2,mz=(r.az+r.bz)/2,depth=cam([mx,0,mz])[2];if(depth<-15||depth>120)continue;items.push({r,depth});}}
  items.sort((a,b)=>b.depth-a.depth);for(const {r} of items){const p=(l,o,y)=>[r.ax+r.dx*l-r.dz*roadO(r,l,o),osmWorld.surfaceBase(r,l,o)+.24+y,r.az+r.dz*l+r.dx*roadO(r,l,o),true],half=r.width/2;poly([p(0,-half-.8,0),p(r.len,-half-.8,0),p(r.len,half+.8,0),p(0,half+.8,0)],'#c0bfb4');poly([p(0,-half,.035),p(r.len,-half,.035),p(r.len,half,.035),p(0,half,.035)],'#626965');if(r.lanes>1)for(let l=0;l<r.len;l+=8)poly([p(l,-.05,.05),p(Math.min(r.len,l+3),-.05,.05),p(Math.min(r.len,l+3),.05,.05),p(l,.05,.05)],'#e8e9de');}
  const objects=[];
  for(const t of tiles)for(const b of t.buildings){const dep=cam([b.cx,0,b.cz])[2];if(dep<1||dep>105||Math.hypot(b.cx-x,b.cz-z)>125)continue;for(let i=0;i<b.pts.length;i++){const a=b.pts[i],v=b.pts[(i+1)%b.pts.length];const q=[[a[0],0,a[1]],[v[0],0,v[1]],[v[0],b.h,v[1]],[a[0],b.h,a[1]]];objects.push({p:q,d:q.reduce((sum,z)=>sum+cam(z)[2],0)/4,col:color(b.color,i%2?.88:1)});}}
  objects.sort((a,b)=>b.d-a.d);for(const o of objects)poly(o.p,o.col);
  // Actual simulated cars from the same world, simplified as projected rectangles.
  for(const v of (settings.traffic?ambientTraffic.cars:[])){if(!v)continue;let q=cam([v.x,.5,v.z]);if(q[2]<3||q[2]>mirrorRange20(settings.mirrors))continue;let w=1.75*f/q[2],hh=1.4*f/q[2],xx=W/2-q[0]*f/q[2],yy=H*.38-q[1]*f/q[2];c.fillStyle=color(v.color);c.fillRect(xx-w/2,yy-hh/2,w,hh);c.fillStyle='#385251';c.fillRect(xx-w*.42,yy-hh*.35,w*.84,hh*.26);}
  const inner=side<0?W-16:0;c.fillStyle=s.vehicleId==='ikarus'?'#812d32':'#4b9b37';c.fillRect(inner,0,16,H);c.fillStyle='#263c3a';c.fillRect(inner,0,16,H*.40);c.fillStyle='#e2e8d7';c.fillRect(inner,H*.56,16,3);
 }
 function render(scene,camera){camera.updateMatrixWorld(true);const m=camera.matrixWorldInverse.elements,f=h/(2*Math.tan(camera.fov*Math.PI/360));const cx=w/2,cy=h/2;
  const tr=p=>{let [x,y,z,absolute]=p;if(!absolute)y+=osmWorld.terrain.at(x,z);return [m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];};
  const pr=p=>[cx+p[0]*f/-p[2],cy-p[1]*f/-p[2]];
  const poly=(verts,fill)=>{let pts=verts.map(tr),cl=[];for(let i=0;i<pts.length;i++){let a=pts[i],b=pts[(i+1)%pts.length],ia=a[2]<-.35,ib=b[2]<-.35;if(ia)cl.push(a);if(ia!==ib){let n=(-.35-a[2])/(b[2]-a[2]);cl.push([a[0]+(b[0]-a[0])*n,a[1]+(b[1]-a[1])*n,-.35]);}}if(cl.length<3)return;let p=cl.map(pr);if(p.every(a=>a[0]<-50)||p.every(a=>a[0]>w+50)||p.every(a=>a[1]<-50)||p.every(a=>a[1]>h+50))return;ctx.beginPath();ctx.moveTo(p[0][0],p[0][1]);p.slice(1).forEach(a=>ctx.lineTo(a[0],a[1]));ctx.closePath();ctx.fillStyle=fill;ctx.fill();};
  const vp=new THREE.Vector3();camera.getWorldDirection(vp);let horizon=cy+Math.tan(Math.asin(vp.y))*f;ctx.fillStyle='#c5dce2';ctx.fillRect(0,0,w,h);ctx.fillStyle='#8da275';ctx.fillRect(0,Math.max(0,horizon),w,h);let objects=[];
  function box(x,y,z,ww,hh,dd,yaw,c,absolute=false){let v=[];for(let yy of [-hh/2,hh/2])for(let [xx,zz] of [[-ww/2,-dd/2],[ww/2,-dd/2],[ww/2,dd/2],[-ww/2,dd/2]])v.push([x+Math.cos(yaw)*xx+Math.sin(yaw)*zz,y+yy,z-Math.sin(yaw)*xx+Math.cos(yaw)*zz,absolute]);let faces=[[0,1,5,4,.83],[1,2,6,5,.96],[2,3,7,6,.78],[3,0,4,7,.91],[4,5,6,7,1.08]];for(let fs of faces){let pts=fs.slice(0,4).map(i=>v[i]);let depth=pts.reduce((a,b)=>a+tr(b)[2],0)/4;if(depth<1)objects.push({depth,pts,fill:color(c,fs[4])});}}
  // Visible OSM tiles only; draw actual road segments and actual building footprints.
  const range=Math.min(450,Number(settings.renderDistance)||380);let roadPolys=[],tiles=osmWorld.nearby(camera.position.x,camera.position.z,range);
  for(const t of tiles){for(const a of t.parking||[]){if(tileIndex(a.cx)!==t.i||tileIndex(a.cz)!==t.j)continue;poly(a.p.map(p=>[p[0],.25,p[1]]),a.depot||a.terminal?'#a9aaa3':'#777974');}for(const a of t.land||[]){if(tileIndex(a.cx)!==t.i||tileIndex(a.cz)!==t.j||a.p.length>200)continue;const tg=a.tags,col=tg.natural==='water'?'#719da6':tg.natural==='wood'||tg.landuse==='forest'?'#6c8c56':'#99aa85';poly(a.p.map(p=>[p[0],-.065,p[1]]),col);}
   for(const r of t.landLines||[]){if(r.kind==='waterline'||r.kind==='rail'||r.kind==='path'){const width=r.kind==='path'?1.5:r.kind==='rail'?2.4:numeric(r.tags.width,r.tags.waterway==='river'?(r.tags.name==='Váh'?35:11):r.tags.waterway==='canal'?11:2);const a=width/2;poly([[r.ax-r.dz*a,-.02,r.az+r.dx*a],[r.bx-r.dz*a,-.02,r.bz+r.dx*a],[r.bx+r.dz*a,-.02,r.bz-r.dx*a],[r.ax+r.dz*a,-.02,r.az-r.dx*a]],r.kind==='path'?'#c2bca5':r.kind==='rail'?'#77756b':'#719da6');}}
  }
  for(const t of tiles)for(const r of t.roads){
   const mx=(r.ax+r.bx)/2,mz=(r.az+r.bz)/2,d2=(mx-camera.position.x)**2+(mz-camera.position.z)**2;
   if(d2>range*range)continue;const depth=tr([mx,0,mz])[2];if(depth>32||depth<-range-30)continue;
   roadPolys.push({r,depth});
  }
  roadPolys.sort((a,b)=>a.depth-b.depth);
  const roadStrip=(r,l0,l1,o0,o1,y,fill)=>{if(l1<=l0)return;const p=(l,o)=>[r.ax+r.dx*l-r.dz*o,osmWorld.surfaceBase(r,l,o)+.24+y,r.az+r.dz*l+r.dx*o,true];poly([p(l0,o0),p(l1,o0),p(l1,o1),p(l0,o1)],fill);};
  for(const {r} of roadPolys){
   const half=r.width/2,trimA=r.joinA?Math.min(r.len/2,half+1):0,trimB=r.joinB?Math.min(r.len/2,half+1):0;
   if(r.sidewalkL)roadStrip(r,trimA,r.len-trimB,-half-1.6,-half,.17,'#c6c6b8');
   if(r.sidewalkR)roadStrip(r,trimA,r.len-trimB,half,half+1.6,.17,'#c6c6b8');
   const c=['gravel','ground','unpaved','dirt'].includes(r.surface)?'#a49b82':'#646965';
   roadStrip(r,0,r.len,-half,half,.035,c);for(const [x,z] of [[r.ax,r.az],[r.bx,r.bz]]){let p=[];for(let i=0;i<12;i++){let a=i*Math.PI/6;p.push([x+half*Math.cos(a),.035,z+half*Math.sin(a)]);}poly(p,c);}
   if(!['service','track','living_street','pedestrian'].includes(r.hw))for(let l=1;l<r.lanes;l++){const o=laneDivider(r,l);for(let d=trimA;d<r.len-trimB;d+=8)roadStrip(r,d,Math.min(r.len-trimB,d+3),o-.045,o+.045,.051,'#eaede4');}
  }
  if(['line','training','trial','deadhead'].includes(mode)&&settings.route){let start=Math.max(STOPS[0].s,projection.s-100),end=Math.min(TOTAL,projection.s+range);for(let d=start;d<end;d+=8){let a=at(d),b=at(Math.min(TOTAL,d+3.6)),ao=laneOffset(a),bo=laneOffset(b);poly([[a.x+a.rx*(ao-.075),.067,a.z+a.rz*(ao-.075)],[a.x+a.rx*(ao+.075),.067,a.z+a.rz*(ao+.075)],[b.x+b.rx*(bo+.075),.067,b.z+b.rz*(bo+.075)],[b.x+b.rx*(bo-.075),.067,b.z+b.rz*(bo-.075)]],'#67be79');}}
  for(const t of tiles)for(let b of t.buildings){if(b.fuelCanopy)continue;let d2=(b.cx-camera.position.x)**2+(b.cz-camera.position.z)**2,depth=tr([b.cx,0,b.cz])[2];if(d2>range*range||depth>30||depth<-range)continue;
    for(let i=0;i<b.pts.length;i++){const a=b.pts[i],c=b.pts[(i+1)%b.pts.length],p=[[a[0],0,a[1]],[c[0],0,c[1]],[c[0],b.h,c[1]],[a[0],b.h,a[1]]];objects.push({depth:p.reduce((q,v)=>q+tr(v)[2],0)/4,pts:p,fill:color(b.color,i%2?.88:1)});
     if(d2<120*120&&b.area>35){const len=Math.hypot(c[0]-a[0],c[1]-a[1]),count=Math.floor(len/3.3);if(count<1)continue;const ux=(c[0]-a[0])/len,uz=(c[1]-a[1])/len;for(let f=0;f<Math.min(b.levels,8);f++)for(let j=0;j<count;j++){let v=(j+.5)*len/count,y=f*b.h/b.levels+.8,aa=v-.54,bb=v+.54;let q=[[a[0]+ux*aa,y,a[1]+uz*aa],[a[0]+ux*bb,y,a[1]+uz*bb],[a[0]+ux*bb,y+1.12,a[1]+uz*bb],[a[0]+ux*aa,y+1.12,a[1]+uz*aa]];objects.push({depth:p.reduce((t,v)=>t+tr(v)[2],0)/4+.002,pts:q,fill:'#637d80'});}}
    }
    objects.push({depth:depth-.2,pts:b.pts.map(p=>[p[0],b.h,p[1]]),fill:color(b.roof)});
  }
  for(const t of tiles)for(const a of t.stopAssets){const {x,z,design,ux,uz,s:side}=a;if(Math.hypot(x-camera.position.x,z-camera.position.z)>range)continue;const angle=Math.atan2(ux,uz);box(x,1.35,z,.09,2.7,.09,angle,0x89938e);box(x,2.22,z,.55,1.2,.09,angle,0x415764);box(x,1.20,z,.34,.44,.10,angle,0xe3e8da);if(design.type!=='none'){const xx=x-ux*3.2-uz*side*1.2,zz=z-uz*3.2+ux*side*1.2;box(xx,2.35,zz,1.85,.13,4.1,angle,design.type==='blue'?0x365985:0x344845);box(xx-uz*side*.75,1.2,zz+ux*side*.75,.10,2.3,4,angle,0x8fa5a1);}}
  for(const t of tiles)for(const a of osmWorld.plantsFor(t)){const {x,z,h,r,kind}=a;if(Math.hypot(x-camera.position.x,z-camera.position.z)>Math.min(range,230))continue;if(kind!=='shrub')box(x,h*.28,z,.19,h*.56,.19,0,0x806c54);box(x,h*.72,z,r*1.5,h*.62,r*1.5,0,0x668746);}
  for(const t of tiles){for(const a of t.fuel){box(a.x,4.7,a.z,a.w,.35,a.d,a.yaw,a.name==='Martinská Mušľa'?0xe6b72d:0xc34c3d);for(const q of [-1,1]){box(a.x+q*3,2.2,a.z,.20,4.4,.20,a.yaw,0x6a716c);box(a.x+q*3,1.1,a.z,.75,1.55,.60,a.yaw,0xe7e5df);}}for(const a of t.controls){if(a.signX===null||Math.hypot(a.x-camera.position.x,a.z-camera.position.z)>range)continue;box(a.signX,1.6,a.signZ,.085,3.2,.085,0,0x737a72);if(a.kind==='signal'||a.kind==='rail'){box(a.signX,3.2,a.signZ,.43,.98,.30,0,0x303734);const phase=osmWorld.signalState(a,startSeconds+s.elapsed);const lit=a.kind==='signal'?trafficSignalPhase(a,startSeconds+s.elapsed):{red:phase==='red',green:phase==='green'};for(const [i,k] of ['red','amber','green'].entries())box(a.signX,3.52-i*.32,a.signZ,.48,.21,.33,0,lit[k]?[0xff3d2c,0xffc42c,0x38e66b][i]:[0x552522,0x554920,0x224b2e][i]);}else box(a.signX,2.75,a.signZ,.65,.65,.13,Math.atan2(-a.fx,-a.fz),0xc43e36);}}
  if(Math.hypot(camera.position.x-DEPOT.x,camera.position.z-DEPOT.z)<range){box(DEPOT.x+8,4.8,DEPOT.z,5.6,.2,11.4,0,0x25824f);for(const z of [-4,4])box(DEPOT.x+8,2.35,DEPOT.z+z,.17,4.7,.17,0,0x474f4b);for(const p of parkedBuses)if(p.model.bus.visible)box(p.x,1.7,p.z,2.5,3.22,p.id==='ikarus'?16:12,-p.yaw,p.id==='ikarus'?0x812d32:0x56b631);}
  if(settings.traffic&&playing)for(const v of ambientTraffic.cars){if(!v||Math.hypot(v.x-camera.position.x,v.z-camera.position.z)>range)continue;const spec=CITY_CARS.find(m=>m.name===v.model)||CITY_CARS[0];box(v.x,.61+v.y,v.z,spec.w,.7,spec.l,-v.yaw,v.color,true);box(v.x,.79+(spec.h-.8)/2+v.y,v.z,spec.w*.85,spec.h-.8,spec.l*.56,-v.yaw,0x34494b,true);}
  if(settings.traffic&&playing)for(const b of busTraffic.buses){if(!b||Math.hypot(b.x-camera.position.x,b.z-camera.position.z)>range)continue;box(b.x,1.78+b.y,b.z,2.5,2.67,12,-b.yaw,0x56b732,true);box(b.x,2.33+b.y,b.z,2.54,1.22,11.9,-b.yaw,0x294449,true);box(b.x,3.34+b.y,b.z,1.78,.34,4.2,-b.yaw,0x56b732,true);}
  if(settings.traffic&&playing)for(const t of railTraffic.trains){const c=t.path.at(t.progress);if(Math.hypot(c.x-camera.position.x,c.z-camera.position.z)>range+60)continue;for(let i=0;i<t.cars;i++){const p=t.path.at(t.progress+(i-(t.cars-1)/2)*19.7*t.dir),angle=Math.atan2(-p.dx,-p.dz),y=osmWorld.terrain.at(p.x,p.z);box(p.x,2+y,p.z,2.77,2.6,19.5,angle,0xe5e6e1,true);box(p.x,1.31+y,p.z,2.8,.7,19.5,angle,0xb72d31,true);box(p.x,2.45+y,p.z,2.81,.85,19.2,angle,0x34545f,true);}}
  if(!playing||view==='external'){
   if(s.vehicleId==='ikarus'){
    function segment(x,z,yaw,from,to,ax,doorPos){
     const y=-yaw,pos=(lx,ly,lz)=>[x+Math.cos(y)*lx+Math.sin(y)*lz,ly+(s.y||0),z-Math.sin(y)*lx+Math.cos(y)*lz],part=(lx,ly,lz,ww,hh,dd,c)=>box(...pos(lx,ly,lz),ww,hh,dd,y,c,true);
     const mid=(from+to)/2,len=to-from;
     part(0,1.79,mid,2.50,2.36,len,0x812d32);part(0,3.015,mid,2.54,.22,len,0xe4ddca);
     for(let zz=from+.75;zz<to-.42;zz+=1.43)for(const side of [-1,1])if(!(side===1&&doorPos.some(d=>Math.abs(d[0]-zz)<.95)))part(side*1.28,2.35,zz,.07,.95,1.28,0x344c50);
     for(const [zz,index] of doorPos){part(1.33,1.55,zz,.10,2.08,1.17,s.doors[index]?0x202323:0xe4ddca);if(!s.doors[index])for(let i=0;i<4;i++)part(1.39,1.74,zz-.43+i*.28,.04,1.42,.15,0x344c50);}
     for(const zz of [from,to]){part(0,2.36,zz,2.24,1.07,.08,0x344c50);part(0,.76,zz,2.48,.21,.10,0xe4ddca);}
     for(const zz of ax)for(const side of [-1,1]){part(side*1.26,.53,zz,.32,1.05,1.05,0x202423);part(side*1.45,.53,zz,.05,.59,.59,0xb6aea0);}
    }
    const hp=trailerPose(s);segment(s.x,s.z,s.yaw,-8.05,1.66,[-5.4,0],[[-7.05,0],[-2.16,1]]);segment(hp.x,hp.z,hp.yaw,.43,7.50,[4.65],[[1.32,2],[6.45,3]]);box(hp.x,1.72+(s.y||0),hp.z,2.35,2.43,.95,-(s.yaw+hp.yaw)/2,0x484742,true);
   }else{
const bYaw=-s.yaw,bpos=(x,y,z)=>[s.x+Math.cos(bYaw)*x+Math.sin(bYaw)*z,y+(s.y||0),s.z-Math.sin(bYaw)*x+Math.cos(bYaw)*z];let bPart=(x,y,z,ww,hh,dd,c)=>box(...bpos(x,y,z),ww,hh,dd,bYaw,c,true);const cw=s.vehicleId==='crossway';bPart(0,1.82,-2.8,2.53,2.96,12,cw?0x1489bd:0x327b49);bPart(0,3.12,-2.8,2.45,.2,11.9,cw?0x1489bd:0x56b631);if(!cw){bPart(0,3.35,-.2,1.8,.34,4.5,0x56b631);bPart(0,3.34,-5.1,1.65,.3,2.6,0x70c847);}bPart(0,2.38,-8.84,2.3,1.17,.06,0x294449);bPart(0,2.72,3.23,2.35,.8,.08,0x243b3d);for(let zz=-7.4;zz<2.8;zz+=1.55)for(let side of [-1,1])bPart(side*1.28,2.35,zz,.055,1.16,1.37,0x294449);for(let z of [-6.1,0])for(let x of [-1.22,1.22])bPart(x,.49,z,.31,.9,.9,0x1b2620);
   }
  }
  objects.sort((a,b)=>a.depth-b.depth);for(let o of objects)poly(o.pts,o.fill);
  if(playing&&view==='cockpit'){
   const place=(layout,c)=>{const pw=layout.w*f/-layout.z,ph=layout.h*f/-layout.z,px=cx+layout.x*f/-layout.z-pw/2,py=cy-layout.y*f/-layout.z-ph/2;ctx.fillStyle='#202a27';ctx.fillRect(px-6,py-6,pw+12,ph+12);ctx.drawImage(c,px,py,pw,ph);return {px,py,pw,ph};};
   ctx.fillStyle='#333e39';ctx.fillRect(0,h*.93,w,h*.07);ctx.fillRect(0,0,Math.max(3,w*.007),h);ctx.fillRect(w-Math.max(3,w*.007),0,Math.max(3,w*.007),h);
   let p,pc;
   if(s.vehicleId==='sor'||s.vehicleId==='urbanway'||s.vehicleId==='crossway'){
    const l=sorDashboardLayout(camera.aspect,touchEnabled);if(s.vehicleId==='urbanway'||s.vehicleId==='crossway'){l.tilt=-Math.PI*.22;l.y-=.03;}const projectDeck=(x,y,z=0)=>{const a=sorDeckPoint(l,x,y,z);return [cx+a.x*f/-a.z,cy-a.y*f/-a.z];};
    const quad=(x,y,ww,hh,z=0)=>[projectDeck(x-ww/2,y+hh/2,z),projectDeck(x+ww/2,y+hh/2,z),projectDeck(x+ww/2,y-hh/2,z),projectDeck(x-ww/2,y-hh/2,z)];
    const fillQuad=(pts,col)=>{ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=col;ctx.fill();};
    function textureQuad(canvas,pts){
     // Two affine triangles; no dependency on WebGL when only Canvas is available.
     const src=[[0,0],[canvas.width,0],[canvas.width,canvas.height],[0,canvas.height]];
     for(const ids of [[0,1,2],[0,2,3]]){
      const [a,b,d]=ids.map(i=>src[i]),[A,B,D]=ids.map(i=>pts[i]);
      const den=(b[0]-a[0])*(d[1]-a[1])-(d[0]-a[0])*(b[1]-a[1]);
      const u=((B[0]-A[0])*(d[1]-a[1])-(D[0]-A[0])*(b[1]-a[1]))/den,v=((B[1]-A[1])*(d[1]-a[1])-(D[1]-A[1])*(b[1]-a[1]))/den;
      const j=((D[0]-A[0])*(b[0]-a[0])-(B[0]-A[0])*(d[0]-a[0]))/den,k=((D[1]-A[1])*(b[0]-a[0])-(B[1]-A[1])*(d[0]-a[0]))/den;
      ctx.save();ctx.beginPath();ctx.moveTo(...A);ctx.lineTo(...B);ctx.lineTo(...D);ctx.closePath();ctx.clip();ctx.transform(u,v,j,k,A[0]-u*a[0]-j*a[1],A[1]-v*a[0]-k*a[1]);ctx.drawImage(canvas,0,0);ctx.restore();
     }
    }
    const deck=quad(0,0,2.88,.70);fillQuad(deck,'#414849');
    for(const x of [-1.065,1.065])fillQuad(quad(x,-.016,.676,.555,.008),'#272c2e');
    textureQuad(dashCanvas,quad(0,-.048,1.414,.455,.023));if(cockpit.sorTellCanvas)textureQuad(cockpit.sorTellCanvas,quad(0,.248,1.428,.075,.023));
    // Simplified projected controls in the fallback (keyboard and touch dock remain available).
    for(const [x,y] of [[-.825,.202],[.825,.202]]){const [px,py]=projectDeck(x,y,.031);ctx.beginPath();ctx.ellipse(px,py,14*l.scale,10*l.scale,0,0,Math.PI*2);ctx.fillStyle='#171b1c';ctx.fill();}
    const symbol=(x,y,t,col='#d8dfe0')=>{const [px,py]=projectDeck(x,y,.04);ctx.fillStyle=col;ctx.font='bold '+Math.max(9,Math.round(h*.015*l.scale))+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,px,py);};
    for(const [x,y,i] of (s.vehicleId==='crossway'?[]:s.vehicleId==='urbanway'?[[1.02,.08,0],[1.132,.08,1],[1.244,.08,2]]:[[1.341,.069,0],[1.341,-.047,1],[1.341,-.163,2]])){const on=[s.gear===1,s.gear===0,s.gear===-1][i];fillQuad(quad(x,y,.083,.083,on?.02:.047),i===1?'#235caa':'#25282a');symbol(x,y,['D','N','R'][i],on&&s.battery?'#ffd84a':'#e9ebeb');}
    for(const [x,y,t] of (s.vehicleId==='crossway'?[[-1.30,.19,'±'],[-1.19,.19,'↻'],[-1.30,.045,'☼']]:s.vehicleId==='urbanway'?[[.97,-.055,'DEV'],[-1.30,.19,'±'],[-1.19,.19,'↻'],[-1.19,.045,'☼']]:[[.956,.02,'↔'],[1.065,.02,'▥'],[.996,.206,'☼'],[1.106,.206,'↕']])){fillQuad(quad(x,y,.068,.092,.03),'#373a3a');symbol(x,y,t,s.lightMode>0?'#b6d594':'#eee');}
    for(const [x,i,t] of [[.843,0,'1'],[.969,1,'2+'],[1.146,2,'♪']]){const [px,py]=projectDeck(x,-.236,.045);ctx.beginPath();ctx.ellipse(px,py,10*l.scale,7*l.scale,0,0,Math.PI*2);ctx.fillStyle=(i===0?s.doors[0]:i===1?s.doors.slice(1).some(Boolean):false)?'#e53a2d':'#9c2621';ctx.fill();symbol(x,-.236,t);}
    pc=place(sorPCLayout(camera.aspect,touchEnabled),pcCanvas);
   }else{
    p=place(dashboardLayout(camera.aspect,touchEnabled),dashCanvas);pc=place(pcLayout(camera.aspect,touchEnabled),pcCanvas);
    ctx.fillStyle='#2d3934';ctx.fillRect(pc.px,pc.py+pc.ph+6,pc.pw,Math.min(38,h-pc.py-pc.ph-5));
    for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(pc.px+pc.pw*(.18+i*.26),pc.py+pc.ph+22,Math.max(6,pc.pw*.05),0,Math.PI*2);ctx.fillStyle=(i===0?s.doors[0]:i===1?s.doors.slice(1).some(Boolean):false)?'#ee493f':'#83322c';ctx.fill();}
    const lx=Math.max(w*.10,p.px-w*.07),ly=h*.9;ctx.fillStyle='#28322e';ctx.fillRect(lx-13,ly-3,26,13);ctx.save();ctx.translate(lx,ly);ctx.rotate(s.parking?-.46:.45);ctx.fillStyle='#1b2420';ctx.fillRect(-3,-25,6,26);ctx.fillStyle='#3d4842';ctx.fillRect(-8,-30,16,10);ctx.restore();
   }
   const wheelR=h*.13,wheelY=h*1.06,wx=w*.48;ctx.save();ctx.translate(wx,wheelY);ctx.rotate(-s.steer*Math.PI/180*3.4);ctx.beginPath();ctx.arc(0,0,wheelR,0,Math.PI*2);ctx.strokeStyle='#1f2623';ctx.lineWidth=Math.max(12,h*.025);ctx.stroke();ctx.restore();

  }
  if(playing&&vehicle.rigs){
   for(const a of rearViews){
    const rig=vehicle.rigs[a.side],d=s.damage[a.side];if(!rig)continue;
    const q=o=>{const v=o.getWorldPosition(new THREE.Vector3());return [v.x,v.y,v.z,true]};
    const line=(u,v)=>{const A=tr(u),B=tr(v);if(A[2]>-.12||B[2]>-.12)return;ctx.beginPath();ctx.moveTo(...pr(A));ctx.lineTo(...pr(B));ctx.strokeStyle='#303638';ctx.lineWidth=4;ctx.stroke()};
    const base=q(rig.mount);poly([[base[0]-.05,base[1]-.06,base[2],true],[base[0]+.05,base[1]-.06,base[2],true],[base[0]+.05,base[1]+.06,base[2],true],[base[0]-.05,base[1]+.06,base[2],true]],'#555c59');
    if(!d.attached)continue;
    line(base,q(rig.zones[1]));line(q(rig.zones[1]),q(rig.zones[2]));line(q(rig.zones[2]),q(rig.face));
    const surface=rig.face,g=surface.geometry.parameters;
    const verts=[[ -g.width/2,g.height/2],[g.width/2,g.height/2],[g.width/2,-g.height/2],[-g.width/2,-g.height/2]].map(([x,y])=>{const v=surface.localToWorld(new THREE.Vector3(x,y,.005));return tr([v.x,v.y,v.z,true])});
    if(verts.some(v=>v[2]>-.12))continue;
    const pts=verts.map(pr);ctx.save();ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.fillStyle='#56686e';ctx.fill();ctx.strokeStyle='#252928';ctx.lineWidth=5;ctx.stroke();ctx.clip();
    if(settings.mirrors!=='off'&&perfFlags.mirrors){rearDraw(a);const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),l=Math.min(...xs),t=Math.min(...ys);ctx.drawImage(a.c,l,t,Math.max(1,Math.max(...xs)-l),Math.max(1,Math.max(...ys)-t))}
    if(d.level===3){ctx.strokeStyle='#bbc9cb';ctx.beginPath();const x=(pts[0][0]+pts[2][0])/2,y=(pts[0][1]+pts[2][1])/2;for(const p of pts){ctx.moveTo(x,y);ctx.lineTo(...p)}ctx.stroke()}
    ctx.restore();
   }
  }


 }
 resize();return {setSize(a,b){w=a;h=b;resize();},setPixelRatio(r){ratio=Math.min(r,1.25);resize();},getPixelRatio(){return ratio;},render};
}
