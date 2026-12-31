// Historic player adapter. The approved generators use +Z forward.
let test17=false,saved17=null,showBoards17=false,debug17=false,lod17=0;
function makeHistoric17(id){
 const sm=id==='sm11',bus=new THREE.Group(),cache=[],door=[],cfg=BUS_CONFIG[id];let active,phase=0;
 function load(l){
  const a=sm?SM17.make(l):IK17.make(l,id==='ik08'?'280.08':'280.10');
  a.root.rotation.y=Math.PI;a.root.position.z=sm?-2.27:.39;bus.add(a.root);
  a.wheels=[];a.root.traverse(n=>{if(/^Mirror_[-1]/.test(n.name)||n.name==='PaperBoards')n.visible=false;if(/_Wheel_[LR]$/.test(n.name)){n.rotation.order='YXZ';a.wheels.push(n)}});
  prepareCab18(a,sm);return a;
 }
 const boards=[false,true].map(side=>{
  const c=document.createElement('canvas');c.width=side?896:256;c.height=256;
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  const p=new THREE.Mesh(new THREE.PlaneGeometry(side?.91:.29,.27),new THREE.MeshStandardMaterial({map,roughness:.88}));
  p.name=side?'PaperSide':'PaperFront';p.position.set(side?1.222:.72,sm?1.72:1.76,side?(sm?-5.55:-5.29):(sm?-7.55:-7.645));p.rotation.y=side?Math.PI/2:Math.PI;bus.add(p);return p;
 });
 let last='';
 function signage(){
  const visible=showBoards17||playing&&!roaming()&&mode!=='deadhead'&&mode!=='trial';
  for(const p of boards)p.visible=visible;
  if(!visible)return;
  const num=showBoards17?'10':lineLabel(),dest=showBoards17?'Vrútky, žel. stanica':STOPS.at(-1)?.name||'',from=showBoards17?'Martin':STOPS[0]?.name||'',via=showBoards17?'Priekopa':STOPS[Math.floor(STOPS.length/2)]?.name||'';
  const key=[num,dest,from,via,route.id].join('|');if(last===key)return;last=key;
  for(const [i,p] of boards.entries()){const map=p.material.map,c=map.image,x=c.getContext('2d');x.fillStyle='#edc746';x.fillRect(0,0,c.width,c.height);x.fillStyle='#17160f';x.textAlign='center';x.textBaseline='middle';x.font='bold 188px serif';x.fillText(num,128,134,231);if(i){x.font='bold 76px serif';x.fillText(dest,567,81,614);x.font='bold 49px serif';x.fillText(from+' – '+via,567,174,608)}map.needsUpdate=true}
 }
 return {bus,historic:true,boards,cache,update(s,dt){
  const l=test17?lod17:0;if(active!==cache[l]||!active){if(active)active.root.visible=false;active=cache[l]??=load(l);active.root.visible=true;bus.optics18={front:active.root,back:sm?active.root:active.root.getObjectByName('Rear_article')}}
  bus.position.set(s.x,s.y||0,s.z);bus.rotation.set(Math.atan(s.grade||0),-s.yaw,Math.atan(s.roll||0),'YXZ');
  s.doors.forEach((v,i)=>door[i]=approach(door[i]||0,+v,dt*1.28));
  const blink=s.elapsed%.8<.4,km=Math.abs(s.speed)*3.6;
  active.apply({livery:s.paint17||0,doorPos:id==='ik10'?[door[0],0,door[1],0]:door,steer:s.steer*Math.PI/180/.43,yaw:-s.articulation*180/Math.PI,pitch:(Math.atan(s.grade||0)-Math.atan(s.trailerGrade??s.grade??0))*57.296,
   gear:s.gear<0?'R':!s.gear?'N':sm?'D':String(s.transmission||1),park:s.parking,clutch:+(s.shift17>0),accel:Math.max(s.pedal,0)/100,pedalBrake:Math.max(-s.pedal,0)/100,time:s.elapsed,marker:s.lights,low:s.lightMode>=2,high:s.lightMode>=3,brake:s.pedal<0,left:s.indicator===-1,right:s.indicator===1,hazard:s.indicator===3,blink,saloon:s.battery&&s.interiorLights,dash:s.battery&&s.lights},dt);
  phase=(phase+dt*s.speed/.51)%(Math.PI*2);for(const w of active.wheels)w.rotation.x=phase;
  const q=sm?[km/80,s.air1/10,s.air2/10,s.oilTemp/120,s.fuel/cfg.tank]:[s.rpm/2500,km/100,s.air1/10,s.air2/10],flags=[s.parking,!s.airReady,!s.engine,s.indicator&&blink,s.doors.some(Boolean),s.lights,s.lightMode===3,s.stopRequested];
  active.control.needles?.forEach((n,i)=>n.rotation.z=-2.27+clamp(q[i]||0,0,1)*4.54);
  active.control.indicators?.forEach((a,i)=>a.emissiveIntensity=s.battery&&flags[i]?1.7:0);
  lightCab18(active,s);signage();
 }};
}
// Local component damage. State is plain data, kept separate from GPU resources.
const parts17=['mount','arm','housing','glass'];
function newDamage17(){return Object.fromEntries([-1,1].map(side=>[side,{id:'mirror'+side,side,level:0,bend:0,turn:0,tilt:0,wear:0,attached:true,functional:true,repair:false}]))}
function strike17(d,speed,angle,part,hard=1){
 if(!d.attached)return;
 const severity=Math.abs(speed)*(.19+.81*Math.abs(Math.cos(angle)))*hard*([1.13,1,.97,.91][part]||1);
 if(severity<.45)return;
 d.wear+=severity;
 d.level=Math.max(d.level,d.wear>=12?4:d.wear>=7||part===3&&severity>4?3:d.wear>=3.5?2:1);
 const dir=Math.cos(angle)>=0?1:-1;
 d.turn=dir*Math.min(.36,.085+.034*d.wear);d.tilt=.23*Math.sin(angle);
 if(d.level>=2)d.bend=dir*Math.min(.59,.19+d.wear*.043);
 d.attached=d.level<4;d.functional=d.attached;d.repair=true;d.part=parts17[part];d.contactSpeed=speed;
}
let crackMap17;
function cracks17(){
 if(!crackMap17){const c=document.createElement('canvas');c.width=256;c.height=512;const x=c.getContext('2d');x.fillStyle='#222b30ce';x.beginPath();x.moveTo(0,0);x.lineTo(130,234);x.lineTo(0,366);x.fill();x.strokeStyle='#e8f4ffdb';x.lineWidth=2;
 for(let i=0;i<16;i++){x.beginPath();x.moveTo(130,234);for(let j=1;j<=9;j++){let a=i*2.4+.081*Math.sin(i*j);x.lineTo(130+Math.cos(a)*38*j,234+Math.sin(a)*38*j)}x.stroke()}
 crackMap17=new THREE.CanvasTexture(c)}
 return new THREE.MeshBasicMaterial({map:crackMap17,transparent:true,depthWrite:false})
}
function rig17(parent,cfg,side){
 const T=THREE,h=cfg.historical,sor=cfg===BUS_CONFIG.sor,cross=cfg===BUS_CONFIG.crossway,w=h?.17:sor?.22:.21,height=h?.29:sor?.54:cross?.43:.46,base=new T.Group(),loose=new T.Group(),elbow=new T.Group(),head=new T.Group();
 const id=Object.keys(BUS_CONFIG).find(k=>BUS_CONFIG[k]===cfg)||'urbanway',profile=cockpitProfile22(id);
 const [x,y,z,span,extension]=side===-1?profile.left:profile.right;
 base.position.set(x,y,z);parent.add(base);base.add(loose);loose.add(elbow);
 // Mount plate intersects a real corner panel; both continuous arm sections reach the head.
 elbow.position.set(side*span*.45,0,extension*.55);elbow.add(head);head.position.set(side*span*.55,h?-.18:-.24,extension*.45);
 const dark=new T.MeshStandardMaterial({color:0x202428,roughness:.53}),metal=new T.MeshStandardMaterial({color:0xaeb4b6,roughness:.35,metalness:.65});
 function box(g,name,x,y,z,a,b,c,mat=dark){const o=new T.Mesh(new T.BoxGeometry(a,b,c),mat);o.position.set(x,y,z);o.name=name;g.add(o);return o}
 const mount=box(base,'mount',0,0,0,.105,.122,.11,dark.clone()),arm=box(loose,'arm',side*span*.225,0,0,span*.45,.036,.042,metal),tip=box(elbow,'arm',side*span*.275,0,0,span*.55,.036,.042,metal);
 const stem=box(elbow,'arm',head.position.x,head.position.y*.5,0,.036,-head.position.y,.04,metal),housing=box(head,'housing',0,0,0,w,height,.078),face=box(head,'glass',0,0,.042,w-.017,height-.021,.009,new T.MeshStandardMaterial({color:0x91abb3,metalness:.22,roughness:.24}));
 function armBetween(o,a,b){o.position.copy(a).add(b).multiplyScalar(.5);o.scale.x=a.distanceTo(b)/o.geometry.parameters.width;o.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),b.clone().sub(a).normalize());}
 armBetween(arm,new T.Vector3(),elbow.position);
 armBetween(tip,new T.Vector3(),new T.Vector3(head.position.x,0,head.position.z));
 stem.position.z=head.position.z;
 const eye=driverEyeLocal21({vehicleId:id}),center=base.position.clone().add(elbow.position).add(head.position);
 // Bisect the ray to the driver and a rearward view down the outside of the bus.
 // A small outward aim leaves the vehicle flank on the inner edge of the mirror.
 const neutralQ=new T.Quaternion(),testCam=new T.PerspectiveCamera();
 const eyeWorld=parent.localToWorld(eye.clone()),flankWorld=parent.localToWorld(new T.Vector3(side*1.24,1.88,cfg.rear-.40));
 // Calibrate the actual mirror plane to place the rear flank at the inner edge
 // of its asymmetric frustum. The remaining view is the road and traffic.
 let lo=-.20,hi=.16;
 function aim(offset){
  const back=new T.Vector3(side*offset,-.035,1).normalize();
  const normal=eye.clone().sub(center).normalize().add(back).normalize();
  neutralQ.setFromRotationMatrix(new T.Matrix4().lookAt(normal,new T.Vector3(),new T.Vector3(0,1,0)));
  head.quaternion.copy(neutralQ);head.updateWorldMatrix(true,true);
  reflectCamera20(testCam,{face},eyeWorld,300);testCam.updateMatrixWorld(true);
  return side*flankWorld.clone().project(testCam).x;
 }
 for(let i=0;i<14;i++){const mid=(lo+hi)/2;if(aim(mid)>.76)hi=mid;else lo=mid;}
 aim((lo+hi)/2);
 const crack=new T.Mesh(new T.PlaneGeometry(w-.017,height-.021),cracks17());head.add(crack);crack.position.z=.048;
 let key='',drop=null;const nominal=new T.Vector3();face.updateWorldMatrix(true,false);parent.worldToLocal(face.getWorldPosition(nominal));
 function apply(d,adjust={yaw:0,pitch:0}){
 const k=[d.level,d.turn,d.bend,d.tilt,d.attached,d.attached?adjust.yaw:0,d.attached?adjust.pitch:0].join();if(key===k)return;key=k;
 loose.rotation.y=-side*d.turn;elbow.rotation.set(0,-side*d.bend,side*d.tilt);head.quaternion.copy(neutralQ).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),side*d.bend*.83));
 if(d.attached)head.quaternion.multiply(new T.Quaternion().setFromEuler(new T.Euler(adjust.pitch,adjust.yaw,0,'YXZ')));
 mount.material.color.setHex(d.attached?0x202428:0x815b42);crack.visible=d.level>=3;
 if(drop){drop.removeFromParent();drop=null}
 loose.visible=true;
 if(!d.attached){drop=loose.clone();drop.traverse(o=>{if(o.isMesh&&o.material.map?.isRenderTargetTexture)o.visible=false});loose.updateWorldMatrix(true,false);loose.matrixWorld.decompose(drop.position,drop.quaternion,drop.scale);scene.add(drop);loose.visible=false;drop.userData.life=0;drop.userData.v=0}
 }
 function step(dt,s){if(!drop)return;let a=drop.userData;a.life+=dt;a.v+=dt*9.81;drop.position.y-=a.v*dt;if(drop.position.y<(s.y||0)+.1){drop.position.y=(s.y||0)+.1;a.v*=-.23}else{drop.rotation.x+=dt*5;drop.position.x+=dt*(Math.sin(s.yaw)*s.speed*.54+side);drop.position.z-=dt*Math.cos(s.yaw)*s.speed*.54}if(a.life>2.8){drop.removeFromParent();drop=null}}
 return {base,face,apply,step,loose,mount,nominal,crack,zones:[mount,arm,tip,stem,housing,face]};
}
function physical17(old,dt){
 if(!vehicle.rigs||!s.damage||dt<=0)return;
 const T=THREE,front=configFor(s).front,x=s.x+Math.sin(s.yaw)*front,z=s.z-Math.cos(s.yaw)*front;
 const here=vehicle.near17;
 const near=[],walls=[],tiles=here&&Math.hypot(x-here.x,z-here.z)<2?here.tiles:osmWorld.nearby(x,z,12);
 if(tiles!==here?.tiles)vehicle.near17={x,z,tiles};
 function add(o,r,hard){if(Math.abs(o.x-x)<6&&Math.abs(o.z-z)<6&&Math.abs((o.y??s.y)-s.y)<3.3)near.push({x:o.x,z:o.z,r,hard})}
 for(const t of tiles){
  for(const a of t.plants||[])if(a.h>2.2&&a.kind!=='shrub'&&perfFlags.vegetation)add(a,.16,.9);
  for(const a of t.controls)if(a.signX!=null)add({x:a.signX,z:a.signZ},.065,1);
  for(const b of t.buildings){const [l,u,r,v]=b.bounds;if(!b.fuelCanopy&&x>l-6&&x<r+6&&z>u-6&&z<v+6&&Math.abs(osmWorld.terrain.at(x,z)-s.y)<3)walls.push(b.pts)}
 }
 for(const v of osmWorld.loaded.values())if(tiles.includes(v.tile))for(const a of v.group.userData.poles17||[])add(a,.09,1);
 if(settings.traffic)for(const a of [...ambientTraffic.cars,...busTraffic.buses])if(a&&Math.hypot(a.x-x,a.z-z)<16&&Math.abs((a.y??s.y)-s.y)<2.6)near.push({...carSection(a),r:0,hard:.78,vx:Math.sin(a.yaw)*a.speed||0,vz:-Math.cos(a.yaw)*a.speed||0});
 const matrix=(o)=>new T.Matrix4().makeRotationFromEuler(new T.Euler(Math.atan(s.grade||0),-o.yaw,Math.atan(s.roll||0),'YXZ')).setPosition(o.x,o.y||0,o.z);
 const prev=matrix(old),now=matrix(s);
 for(const side of [-1,1]){
  const d=s.damage[side],rig=vehicle.rigs[side];if(!d.attached)continue;if(!near.length&&!walls.length){d.touching=false;continue}
  rig.base.updateWorldMatrix(true,true);const inv=bus.matrixWorld.clone().invert();let best=0,impact,overlap=false;
  for(const part of rig.zones){
   const local=part.getWorldPosition(new T.Vector3()).applyMatrix4(inv),p=local.clone().applyMatrix4(prev),q=local.clone().applyMatrix4(now),a=part.geometry.parameters;
   const radius=part.name==='arm'?Math.max(.024,a.width*.49):a.width*.49;
   const vx=(q.x-p.x)/dt,vz=(q.z-p.z)/dt;
   function contact(dx,dz,r,hard,ux=0,uz=0){
    const dist=Math.hypot(dx,dz);if(dist>r+radius)return;overlap=true;
    const rx=vx-ux,rz=vz-uz,v=Math.hypot(rx,rz),cos=clamp(-(dx*rx+dz*rz)/(dist*v||1),-1,1);
    if(cos<-.05)return;
    const f=v*(.19+.81*cos)*hard;if(f>best){best=f;const sign=rx*Math.sin(s.yaw)-rz*Math.cos(s.yaw)>=0?1:-1;impact=[v,Math.acos(sign*cos)*side,parts17.indexOf(part.name),hard]}
   }
   for(const a of near){
    const dx=p.x-a.x,dz=p.z-a.z,rx=(vx-(a.vx||0))*dt,rz=(vz-(a.vz||0))*dt;
    if(a.halfL){const c=Math.cos(a.yaw),u=Math.sin(a.yaw),n=Math.max(1,Math.ceil(Math.hypot(rx,rz)/.065));for(let j=0;j<=n;j++){
     let X=dx+rx*j/n,Z=dz+rz*j/n,L=X*u-Z*c,W=X*c+Z*u;L-=clamp(L,-a.halfL,a.halfL);W-=clamp(W,-a.halfW,a.halfW);contact(L*u+W*c,-L*c+W*u,0,a.hard,a.vx,a.vz)
    }}else{const k=clamp(-(dx*rx+dz*rz)/(rx*rx+rz*rz||1),0,1),h=Math.sqrt(Math.max(0,(radius+a.r)**2-(dx+rx*k)**2-(dz+rz*k)**2)),t=Math.max(0,k-h/(Math.hypot(rx,rz)||1)+.0001);contact(dx+rx*Math.min(k,t),dz+rz*Math.min(k,t),a.r,a.hard)}
   }
   for(const pts of walls)for(let i=0;i<pts.length;i++){
    const [ax,az]=pts[i],[bx,bz]=pts[(i+1)%pts.length],ux=bx-ax,uz=bz-az,n=Math.max(1,Math.ceil(Math.hypot(vx,vz)*dt/.055));
    for(let j=0;j<=n;j++){const X=p.x+vx*dt*j/n-ax,Z=p.z+vz*dt*j/n-az,k=clamp((X*ux+Z*uz)/(ux*ux+uz*uz||1),0,1);contact(X-ux*k,Z-uz*k,0,1.15)}
   }
  }
  if(impact&&!d.touching&&s.elapsed>(d.until??-1)){strike17(d,...impact);d.until=s.elapsed+.28}d.touching=overlap
 }
}
function mirrors17(dt){
 if(!s.damage)return;
 if(!vehicle.rigs){vehicle.rigs=bus.live18={};for(const side of [-1,1])vehicle.rigs[side]=rig17(bus,configFor(s),side)}
 for(const m of cockpit.mirrors){
  const rig=vehicle.rigs[m.side],d=s.damage[m.side];rig.apply(d,mirrorAdjustment22(s.vehicleId,m.side));rig.step(dt,s);
  if(!rig.feed){
   const mat=new THREE.MeshBasicMaterial({map:m.target.texture,toneMapped:false,fog:false});
   const geo=new THREE.PlaneGeometry(rig.face.geometry.parameters.width,rig.face.geometry.parameters.height);
   const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i));
   rig.feed=new THREE.Mesh(geo,mat);rig.feed.position.z=.0047;rig.face.add(rig.feed)
  }
  rig.feed.material.map=m.target.texture;rig.feed.visible=playing&&settings.mirrors!=='off'&&perfFlags.mirrors&&renderMode==='webgl'&&d.attached;
  rig.base.visible=true;

 }
 if(test17&&!$('lab17').classList.contains('hidden')){
 const d=s.damage[+$('side17').value||1];
 $('info17').textContent=['Neporušené','Vychýlené','Ohnuté','Rozbité','Odtrhnuté'][d.level]+' · '+d.level+'/4 · '+(({mount:'úchyt',arm:'rameno',glass:'sklo',housing:'teleso'})[d.part]||'–')+' · '+(s.articulation*57.296).toFixed(1)+'° · '+(s.transmission||'N');
 }
 zones17();
}
const helpers17=[];
function zones17(){
 let i=0;
 function mark(mat,w,h,l,col){let g=helpers17[i++];if(!g){g=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial({wireframe:true,depthTest:false,transparent:true}));g.renderOrder=999;scene.add(g);helpers17.push(g)}
 g.visible=true;g.material.color.setHex(col);g.matrixAutoUpdate=false;g.matrix.copy(mat).scale(new THREE.Vector3(w,h,l));g.matrixWorldNeedsUpdate=true}
 if(test17&&debug17){
 for(const a of busSections(s))mark(new THREE.Matrix4().makeRotationY(-a.yaw).setPosition(a.x,(s.y||0)+1.5,a.z),a.halfW*2,3,a.halfL*2,0x33daff);
 for(const r of Object.values(vehicle.rigs))for(const o of r.zones){o.updateWorldMatrix(true,false);const p=o.geometry.parameters;mark(o.matrixWorld,p.width+.005,p.height+.005,p.depth+.005,0xff9023)}
 }
 for(;i<helpers17.length;i++)helpers17[i].visible=false;
}
function gear17(delta){if(s.manual&&s.gear===1&&!s.shift17){s.transmission=clamp((s.transmission||1)+delta,1,6);s.shift17=.38}}
function bind17(){
 $('lab17').addEventListener('pointerdown',e=>e.stopPropagation());
 $('lab17').addEventListener('wheel',e=>e.stopPropagation());
 const current=()=>s.damage[+$('side17').value||1];
 $('test17').onclick=()=>{if(!test17)$('vehicle').value='sm11';setMode(test17?'free':$('run17').value,!test17);$('vehicle').onchange()};
 $('run17').onchange=()=>setMode($('run17').value,true);
 $('paint17').onchange=()=>s.paint17=+$('paint17').value;
 $('tool17').onclick=()=>$('lab17').classList.toggle('hidden');
 $('hit17').onclick=()=>strike17(current(),+$('force17').value/3.6,+$('ang17').value*Math.PI/180,+$('part17').value);
 $('reset17').onclick=()=>s.damage=newDamage17();
 $('adjust17').onclick=()=>{const d=current();if(d.level===1)s.damage[d.side]=newDamage17()[d.side];else if(d.attached)d.turn=0};
 $('dbg17').onclick=()=>debug17=!debug17;
 $('board17').onclick=()=>showBoards17=!showBoards17;
 $('lod17').onchange=()=>lod17=+$('lod17').value;
 $('up17').onclick=()=>gear17(1);$('down17').onclick=()=>gear17(-1);
 window.addEventListener('keydown',e=>{if(playing&&s.manual&&!paused&&!e.repeat&&['BracketLeft','BracketRight'].includes(e.code))gear17(e.code==='BracketLeft'?-1:1)});
 for(let i=0;i<4;i++)$('door17'+i).onclick=()=>{if(i<s.doors.length&&Math.abs(s.speed)<.1){s.doors[i]=!s.doors[i];s.doorCloseTimers[i]=0;updateStation(s)}};
 $('lamp17').onclick=()=>{s.lightMode=(s.lightMode+1)%4;s.lights=!!s.lightMode};
 $('flash17').onclick=()=>s.indicator=s.indicator?0:3;
 $('room17').onclick=()=>s.interiorLights=!s.interiorLights;
}
function menu17(){
 const historical=!!BUS_CONFIG[$('vehicle').value]?.historical; $('setup17').classList.toggle('hidden',!test17&&(!historical||menuMode21==='home'));$('run17').classList.toggle('hidden',!test17);$('emptyLabel21').classList.toggle('hidden',!test17);
 $('test17').classList.toggle('hidden',!test17);$('test17').textContent=test17?'Ukončiť testovací režim':'Testovací režim · historické vozy';
 for(const o of Array.from($('vehicle').options))o.hidden=false;
 const id=$('vehicle').value;
 $('paint17').options[0].textContent=id==='sm11'?'Červeno-krémová':'Bordová';
 $('paint17').options[1].textContent=id==='sm11'?'Olivovo-krémová':'Modrá';
 $('paint17').disabled=!BUS_CONFIG[id]?.historical;
 $('assist17').disabled=!id.startsWith('ik');
 if(!test17)return;
 $('modeInfo').innerHTML='<b>Test vozidla</b> · Bez zápisu do kariéry. Diagnostiku otvoríš cez Test. Manuálne radenie [ a ].';
 $('start').disabled=false;$('start').textContent='Začať test →';
}

// 018: retain the 3D driver's desk. Dial and switch artwork is baked once.

function dial18(m,max,unit){
 const c=m.map.image;c.width=c.height=512;const x=c.getContext('2d');x.translate(256,256);
 const g=x.createRadialGradient(-55,-90,8,0,0,260);g.addColorStop(0,'#343c39');g.addColorStop(1,'#0c1010');x.fillStyle=g;x.fillRect(-256,-256,512,512);
 x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff7dd';x.lineWidth=4;
 const n=max===4?16:max===25?25:40;
 for(let i=0;i<=n;i++){
  const t=i/n,a=.77*Math.PI+4.54*t,major=i%(max===25?5:n/4)===0;
  x.strokeStyle=(unit.startsWith('bar')&&t<.55||unit==='°C'&&t>.85||unit==='x100'&&t>.85)?'#ec7154':'#fff9e3';x.lineWidth=major?9:4;
  x.beginPath();for(const r of [major?185:211,233])x.lineTo(r*Math.cos(a),r*Math.sin(a));x.stroke();
  if(major){x.font='bold 70px Arial';x.fillText(Math.round(t*max),140*Math.cos(a),140*Math.sin(a),94)}
 }
 x.font='bold 48px Arial';x.fillText(unit,0,174,175);m.map.needsUpdate=true;
}
function legend18(parent,index,sm){
 const c=document.createElement('canvas');c.width=128;c.height=100;const x=c.getContext('2d');
 x.lineWidth=7;x.strokeStyle=x.fillStyle='#fff5cf';x.lineJoin='round';x.lineCap='round';x.textAlign='center';
 const type=(sm?['lamp','dash','low','high','warning','1','2','3','fan']:['1','2','3','4','low','high','lamp','warning','fan','dash','park','air'])[index];
 function line(...p){x.beginPath();for(let i=0;i<p.length;i+=2)x.lineTo(p[i],p[i+1]);x.stroke()}
 if(+type){x.strokeRect(21,13,86,75);line(42,14,42,88);x.font='bold 66px Arial';x.fillText(type,74,75)}
 else if(type==='low'||type==='high'){x.beginPath();x.arc(68,49,32,-1.57,1.57);x.closePath();x.stroke();for(let y of [26,48,70])line(54,y,16,y+(type==='low'?13:0))}
 else if(type==='lamp'){x.strokeRect(26,21,76,21);for(let i=-1;i<=1;i++)line(64+i*19,54,64+i*37,82)}
 else if(type==='warning'){line(64,9,112,87,16,87,64,9);line(64,39,64,58);line(64,71,64,72)}
 else if(type==='fan'){for(let i=0;i<4;i++){x.save();x.translate(64,50);x.rotate(i*1.571);x.beginPath();x.ellipse(17,10,19,10,.5,0,Math.PI*2);x.fill();x.restore()}}
 else if(type==='dash'){x.beginPath();x.arc(64,68,42,Math.PI,2*Math.PI);x.stroke();line(64,68,83,41)}
 else{x.font='bold 57px Arial';x.fillText(type==='park'?'Ⓟ':'bar',64,69)}
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 const o=new THREE.Mesh(new THREE.PlaneGeometry(sm?.071:.060,sm?.055:.044),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false}));
 o.rotation.y=Math.PI;o.position.set(0,sm?-.023:0,sm?-.004:-.014);o.name='Symbol_'+type;o.renderOrder=4;parent.add(o)
}
function prepareCab18(a,sm){
 const ranges=sm?[[80,'km/h'],[10,'bar I'],[10,'bar II'],[120,'°C'],[4,'palivo']]:[[25,'x100'],[100,'km/h'],[10,'bar I'],[10,'bar II']];
 a.control.gaugeMats?.forEach((m,i)=>dial18(m,...ranges[i]));
 a.control.switches?.forEach((o,i)=>legend18(o,i,sm));
 const set=new Set();a.root.traverse(o=>{const m=o.material;if(!m?.emissive)return;
 if(/^(Interior_|Brown_Vinyl|Vinyl_|Ribbed_Rubber|Needle|Instrument_Enamel|Black_Dashboard)/.test(m.name))set.add(m);
 if(m.name==='Needle')m.color.setHex(0xff7846);
 if(m.metalness>.05)m.roughness=Math.max(.42,m.roughness);if(m.name==="Livery_Accent")m.metalness=.025
 });
 a.cabin18=[...set];a.cabin18.forEach(m=>m.emissive.copy(m.color))
}
function lightCab18(a,s){
 const on=s.battery&&s.interiorLights,back=s.battery&&s.lights;
 for(const m of a.cabin18)m.emissiveIntensity=m.name==='Needle'?(back?.95:.2):on?(/Vinyl|Rubber/.test(m.name)?.84:.51):0;
 for(const m of a.control.gaugeMats||[])m.emissiveIntensity=back?.98:.32;
}
function landing18(state,world,actors){
 const cfg=configFor(state),options=[];
 for(const r of world.roadCandidates(state.x,state.z,220)){
  if(r.len<.5||r.roundabout||r.width<2.8)continue;
  const t=clamp((state.x-r.ax)*r.dx+(state.z-r.az)*r.dz,0,r.len);
  for(const dir of r.one?[r.reverse?-1:1]:[1,-1]){
   const lanes=dir===1?r.forward:r.backward;
   if(!lanes&&r.lanes>1)continue;
   for(let j=0;j<Math.max(1,lanes||1);j++)for(const u of new Set([t,r.len*.5,clamp(t-15,0,r.len),clamp(t+15,0,r.len)])){
    const [x,z]=roadPoint(r,u,laneCenter(r,dir,j)),yaw=Math.atan2(r.dx*dir,-r.dz*dir),distance=Math.hypot(x-state.x,z-state.z);
    if(distance>220)continue;
    const h=r.ay==null?state.y:r.ay+(r.by-r.ay)*u/r.len+.27;
    options.push({x,z,yaw,h,way:r.way,cost:distance+14*(1-Math.cos(state.yaw-yaw))+Math.abs((state.y||0)-h)*2+j*.4})
   }
  }
 }
 for(const p of options.sort((a,b)=>a.cost-b.cost)){
  const {x,z,yaw}=p,y=world.surfaceAt(x,z,p.h,p.way);
  if(!Number.isFinite(y))continue;
  const parts=busSections({vehicleId:state.vehicleId,x,z,yaw,trailerYaw:yaw});
  if(actors.some(o=>Math.abs((o.y??y)-y)<3&&parts.some(b=>overlapContact({...b,halfW:b.halfW+.35,halfL:b.halfL+1},carSection(o)))))continue;
  const f=Math.sin(yaw),c=Math.cos(yaw);
  let ok=true,last;
  for(let i=0;i<=14&&ok;i++){
   const l=-cfg.rear+(cfg.front+cfg.rear)*i/14,X=x+f*l,Z=z-c*l,Y=world.heightAt(X,Z,y);
   if(!Number.isFinite(Y)||Math.abs(Y-y)>1.65||i&&Math.abs(Y-last)>.32||world.drivableAt(X,Z,Y)<1.29){ok=false;break}
   last=Y;
   for(const w of [-1.25,0,1.25])if(world.obstacleAt(X+c*w,Z+f*w,Y)||world.drivableAt(X+c*w,Z+f*w,Y)<0){ok=false;break}
  }
  if(ok)return {x,y,z,yaw}
 }
 return null
}
