// Route-bound ambient MHD. Simulation stays independent of visual LOD.
function makeDistantBus(silhouette=false,type='sor'){
 const bus=new THREE.Group(),paint=material(0x56b732),glass=material(0x243b3e),black=material(0x1e2523),wheel=material(0x202322),trim=material(0xb7c4c0);
 meshBox(bus,2.50,2.60,12,0,1.79,-2.75,paint);meshBox(bus,2.40,.22,11.9,0,3.10,-2.75,paint);
 if(type==='urbanway'){meshBox(bus,1.92,.36,5.1,0,3.36,-2.05,paint);meshBox(bus,1.65,.18,2.35,0,3.29,-6.7,paint);}else meshBox(bus,1.72,.38,4.2,0,3.36,-3.9,paint);for(const side of [-1,1]){meshBox(bus,.055,1.32,11.7,side*1.265,2.26,-2.75,glass);for(const z of [-6,0]){const m=new THREE.Mesh(new THREE.CylinderGeometry(.50,.50,.32,10),wheel);m.rotation.z=Math.PI/2;m.position.set(side*1.17,.50,z);bus.add(m);}}
 meshBox(bus,2.23,1.58,.08,0,2.23,-8.79,glass);meshBox(bus,2.22,1.13,.08,0,2.37,3.29,glass);for(const x of [-.95,.95])meshBox(bus,.28,.30,.08,x,.87,-8.82,trim);
 if(!silhouette)for(const side of [-1,1]){for(const z of [-7,-5,-3,-1,1,3])meshBox(bus,.06,1.33,.065,side*1.30,2.26,z,black);meshBox(bus,.045,.30,11.8,side*1.28,1.01,-2.75,trim);for(const x of [-1.10,1.10])meshBox(bus,.10,.73,.11,x,1.25,3.31,material(0xa32d29));}
 const canvas=textCanvas(384,96,'MHD',{size:56,bg:'#19221e',color:'#f5efcf'}),m=new THREE.Mesh(new THREE.PlaneGeometry(2.03,.37),canvasMaterial(canvas));m.position.set(0,2.87,-8.86);m.rotation.y=Math.PI;bus.add(m);
 const back=textCanvas(160,94,'MHD',{size:60,bg:'#19221e',color:'#f5efcf'}),r=new THREE.Mesh(new THREE.PlaneGeometry(.61,.30),canvasMaterial(back));r.position.set(.56,2.18,3.35);bus.add(r);
 const leaves=[];if(!silhouette)for(const z of [-7.40,-2.62,1.93]){const a=[];for(const side of [-1,1]){const hinge=new THREE.Group();hinge.position.set(1.30,1.61,z+side*.55);bus.add(hinge);meshBox(hinge,.07,2.08,.54,0,0,-side*.27,black);meshBox(hinge,.09,1.55,.44,.03,.20,-side*.27,glass);a.push({hinge,side});}leaves.push(a);}
 let last='';function update(s,dt,destination){bus.position.set(s.x,s.y,s.z);bus.rotation.y=-s.yaw;for(let i=0;i<leaves.length;i++)for(const p of leaves[i])p.hinge.rotation.y=approach(p.hinge.rotation.y,s.doors[i]?p.side*1.2:0,dt*4);if(last!==destination){last=destination;for(const [c,tex,txt] of [[canvas,m.material.map,destination],[back,r.material.map,destination.split(' ')[0]]]){const q=c.getContext('2d');q.fillStyle='#19221e';q.fillRect(0,0,c.width,c.height);q.fillStyle='#f5efcf';q.font='bold 54px Arial';q.textAlign='center';q.textBaseline='middle';q.fillText(txt,c.width/2,c.height/2,c.width-8);tex.needsUpdate=true;}}}
 return {bus,update};
}
function busVisualLOD(distance,old){const cuts=[180,330,450,700];if(old==null||old<0)return distance<180?0:distance<330?1:distance<450?2:distance<700?3:-1;let l=old;while(l>0&&distance<cuts[l-1])l--;while(l<4&&distance>cuts[l]+(l===3?0:10))l++;return l===4?-1:l;}
function weightedBusType(u,playerId){
 const era=fleetEra21(playerId);return era===0?'sm11':era===1?(u<.65?'ik08':'ik10'):era===2?'crossway':u<35/45?'urbanway':'sor';
}
function makeHistoricAI21(type,lod){
 const sm=type==='sm11',a=sm?SM17.make(Math.max(1,lod)):IK17.make(Math.max(1,lod),type==='ik10'?'280.10':'280.08'),bus=new THREE.Group(),cfg=BUS_CONFIG[type];
 a.root.rotation.y=Math.PI;a.root.position.z=sm?-2.27:.39;bus.add(a.root);const door=[0,0,0,0];let phase=0;
 function update(s,dt){
  bus.position.set(s.x,s.y,s.z);bus.rotation.y=-s.yaw;
  for(let i=0;i<4;i++)door[i]=approach(door[i],Number(!!s.doors[i]),dt*1.25);
  a.apply({livery:0,doorPos:type==='ik10'?[door[0],0,door[1],0]:door,marker:true,low:true,brake:s.pedal<0,yaw:-(s.articulation||0)*180/Math.PI,saloon:localDaylight<.4,blink:true},dt);
 }
 return {bus,update,historicAI:true};
}
function buildBusTraffic(world,scene,catalog,lineRoute){
 const buses=[],pool=[],history=new Map(),count=10;let groups=null,rng=1,active=false,refresh=0;
 function rand(){rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;}
 function interval(){return 300+rand()*300;}
 function ensureRoutes(){if(groups)return;groups=new Map();for(const v of catalog)for(let i=0;i<v.ids.length;i++){try{const r=lineRoute(v.id,v.ids[i]);if(r.stops.length<2)continue;const line=String(r.line||v.id),key=line+':'+i;if(!groups.has(key))groups.set(key,{key,rows:[],next:0,retry:0});groups.get(key).rows.push({route:r,variant:v.id,dir:i,key});}catch(e){}}}
 function ensurePool(){if(pool.length)return;for(let i=0;i<count;i++)pool.push({models:{}});}
 function visualKey21(type,lod){return type+':'+((type==='urbanway'||type==='sor'||BUS_CONFIG[type]?.historical)?Math.max(1,lod):lod)}
 function visual(m,lod,type){const key=visualKey21(type,lod);if(!m.models[key]){const v=BUS_CONFIG[type]?.historical?makeHistoricAI21(type,lod):type==='crossway'?makeCrossway(Math.min(lod,2)):type==='urbanway'?makeUrbanwayR4(false,Math.max(1,lod)):(type==='sor'?makeSOR(Math.max(1,lod)):makeDistantBus(lod===3,type));if(type==='crossway')batchAmbientBus(v.bus,'crossway:'+Math.min(lod,2),true);v.bus.visible=false;v.visualLOD=lod;v.busType=type;m.models[key]=v;}return m.models[key];}
 function hide(m){if(m.current){m.current.bus.visible=false;m.current.bus.removeFromParent();}m.current=null;}
 function lodFor(distance,old){return busVisualLOD(distance,old);}
 // Lane target based on route direction. The virtual progress measures the bus centre.
 function pose(b){const r=b.route,p=routeGuidePoint(r,b.progress,world),pa=routeGuidePoint(r,b.progress-3.1,world),pb=routeGuidePoint(r,b.progress+3.1,world),dx=pb.x-pa.x,dz=pb.z-pa.z;return {x:p.x,z:p.z,y:world.surfaceAt(p.x,p.z,null,p.way),yaw:Math.atan2(dx,-dz)};}
 function position(b){const p=pose(b);Object.assign(b,p);return p;}
 function spawn(s,i,time,row,progress,cars=[],initial=false){
  const r=row.route,end=r.stops.at(-1).s,b={...row,progress};if(progress>=end-6)return null;
  const p=pose(b),dist=Math.hypot(p.x-s.x,p.z-s.z);
  if(dist<50||buses.some(v=>v&&Math.hypot(v.x-p.x,v.z-p.z)<38)||cars.some(v=>v&&Math.hypot(v.x-p.x,v.z-p.z)<18)||world.drivableAt(p.x,p.z,p.y)<.2)return null;
  const same=buses.filter(v=>v&&v.key===row.key);if(same.length>=2||same.some(v=>v.route===r&&Math.abs(v.progress-progress)<500))return null;
  Object.assign(b,p,{index:i,busType:weightedBusType(rand(),s.vehicleId),model:'MHD '+r.line,length:12,width:2.55,speed:initial?4+rand()*4:0,doors:[false,false,false],wait:0,dwell:0,servedControl:null,controlWait:0,pedal:0,indicator:0,lights:true,lod:-1});
  const cfg=BUS_CONFIG[b.busType];b.length=cfg.front+cfg.rear;b.doors=Array(cfg.doors).fill(false);b.next=initial?r.stops.findIndex(st=>st.s>progress+5):0;if(b.next<0)return null;
  b.departAt=initial?time-(r.stops[Math.max(0,b.next-1)].time||0):time;return b;
 }
 function reset(s,seed,time=0){rng=seed||1;buses.length=count;buses.fill(null);history.clear();active=true;refresh=0;ensureRoutes();ensurePool();for(const m of pool)hide(m);
  for(const g of groups.values()){g.next=time+interval();g.retry=0;}
  // Seed a sparse snapshot of services already en route; variants share a departure clock.
  const candidates=[];for(const g of groups.values())for(const row of g.rows){const r=row.route,pr=r.project(s.x,s.z);if(pr.d>350*350)continue;for(const offset of [160,-220,330,-400]){const progress=pr.s+offset;if(progress<r.stops[0].s+15||progress>r.stops.at(-1).s-15)continue;const p=pose({route:r,progress});const distance=Math.hypot(p.x-s.x,p.z-s.z);if(distance>=110&&distance<520)candidates.push({row,progress,rank:distance+rand()*300});}}
  candidates.sort((a,b)=>a.rank-b.rank);const used=new Set();let i=0;for(const c of candidates){if(i>=3)break;if(used.has(c.row.key))continue;const b=spawn(s,i,time,c.row,c.progress,[],true);if(b){buses[i++]=b;used.add(c.row.key);}}
 }
 function visibility(on){for(const m of pool)if(!on)hide(m);}
 function update(s,dt,enabled,time,cars=[],camera=null){
  if(!enabled){visibility(false);active=false;return;}if(!active)reset(s,s.tripSeed,time);
  refresh+=dt;
  if(refresh>=2){refresh=0;
   // Single departure per physical line/direction in each 5–10 minute slot;
   // no catch-up spawns or re-spawns just because a bus left draw distance.
   const due=[...groups.values()].filter(g=>time>=g.next&&time>=g.retry).sort((a,b)=>a.next-b.next);
   for(const g of due){let i=buses.indexOf(null);if(i<0){g.next=time+interval();continue;}
    const rows=g.rows.map(row=>({row,d:row.route.project(s.x,s.z).d})).filter(c=>c.d<450*450).sort((a,b)=>a.d-b.d);let spawned=false;
    for(const {row} of rows){const progress=Math.max(0,row.route.stops[0].s-.4),p=pose({route:row.route,progress});if(Math.hypot(p.x-s.x,p.z-s.z)>1250)continue;
     const b=spawn(s,i,time,row,progress,cars,false);if(b){buses[i]=b;spawned=true;break;}}
    if(spawned||!rows.length)g.next=time+interval();else{g.retry=time+25;if(time-g.next>90)g.next=time+interval();}
   }
  }
  history.clear();for(const b of buses)if(b)history.set(b.index,carSection(b));
  const parts=busSections(s),cam=camera?.position||s,nearbyVehicles=[...cars,...buses];let builds=0;
  for(let i=0;i<count;i++){
   let b=buses[i],m=pool[i];if(!b){hide(m);continue;}b.lastTime=time;if(b.crashAt!==undefined&&time-b.crashAt>10&&(Math.hypot(b.x-s.x,b.z-s.z)>55||time-b.crashAt>30)){buses[i]=null;hide(m);continue;}
   const st=b.route.stops[b.next],remain=st?st.s-b.progress:Infinity,fx=Math.sin(b.yaw),fz=-Math.cos(b.yaw);
   const p=b.route.at(b.progress),next=b.route.at(Math.min(b.route.length,b.progress+13)),turn=Math.acos(clamp(p.tx*next.tx+p.tz*next.tz,-1,1));
   let target=Math.min(13.5,(laneSpeedAt(world.nearest(b.x,b.z,12,b.y)))/3.6,turn>.60?5.0:turn>.35?9.0:13.5);
   if(st)target=Math.min(target,Math.sqrt(Math.max(0,2*1.35*(remain-.45))));
   let nearestAhead=Infinity;for(const part of parts){const dx=part.x-b.x,dz=part.z-b.z,along=dx*fx+dz*fz,lat=Math.abs(-fz*dx+fx*dz);if(along>0&&lat<2.8&&Math.abs((s.y||0)-b.y)<2.4)nearestAhead=Math.min(nearestAhead,along-b.length/2-part.halfL);}
   if(nearestAhead<28)target=Math.min(target,Math.max(0,s.speed*Math.cos(s.yaw-b.yaw)+(nearestAhead-4)*.36));
   for(const other of nearbyVehicles){if(!other||other===b||Math.abs(other.y-b.y)>2.6)continue;let dx=other.x-b.x,dz=other.z-b.z,along=dx*fx+dz*fz,lat=Math.abs(-fz*dx+fx*dz);if(along>0&&along<35&&lat<2.5)target=Math.min(target,Math.max(0,other.speed*Math.max(0,Math.cos(other.yaw-b.yaw))+(along-b.length/2-other.length/2-3.2)*.38));}
   const scanDist=Math.hypot(b.x-s.x,b.z-s.z);if(time>=(b.scanAt||0)){b.ctl=world.controlAhead(b.x,b.z,fx,fz,48,b.y,{bus:true});b.scanAt=time+(scanDist<60?.10:scanDist<180?.25:.55);}const ctl=b.ctl;if(ctl){const c=ctl.control,dist=(c.x-b.x)*fx+(c.z-b.z)*fz-6.1;let stop=false;if(c.kind==='signal'||c.kind==='rail')stop=['red','redamber'].includes(world.signalState(c,time))||world.signalState(c,time)==='amber'&&dist>b.speed*b.speed/4;else if(c.kind==='stop'&&b.servedControl!==c.id){stop=true;if(dist<1.6&&b.speed<.3){b.controlWait+=dt;if(b.controlWait>1){b.servedControl=c.id;stop=false;}}}if(c.kind==='signal'&&world.signalState(c,time)==='flash'){target=Math.min(target,7);stop=dist>-.5&&nearbyVehicles.some(a=>a&&a!==b&&Math.abs(a.y-b.y)<2.2&&Math.abs(Math.cos(a.yaw-b.yaw))<.72&&Math.hypot(a.x-c.x,a.z-c.z)<14&&a.speed>.55)}if(stop)target=Math.min(target,Math.sqrt(Math.max(0,2*1.4*(dist-.3))));}else{b.servedControl=null;b.controlWait=0;}
   if(b.dwell>0){b.dwell-=dt;target=0;b.doors.fill(true);if(b.dwell<=0){b.doors.fill(false);b.next++;if(!b.route.stops[b.next])b.terminal=true;}}
   else if(st&&remain<1.4&&b.speed<.38){b.progress=st.s-.4;b.dwell=b.next===b.route.stops.length-1?6+rand()*4:clamp(b.departAt+st.time-time,5,16)+2;b.doors.fill(true);b.passengers=Math.max(0,Math.min(80,(b.passengers||15)+Math.floor(rand()*12)-5));target=0;}
   if(b.terminal){b.wait+=dt;const runout=b.route.length-b.progress;target=runout>3?Math.min(4,target):0;if(runout<=3||b.wait>12){buses[i]=null;hide(m);continue;}}
   if(b.contactHold>0){b.contactHold-=dt;target=0;}const local=scanDist<85&&typeof localTrafficBoxes==='function',boxes=local?localTrafficBoxes(b,s,nearbyVehicles):[],before=local?{...b}:null;if(local)target=localTrafficLimit(b,boxes,target);
   const old=b.speed;b.speed=approach(b.speed,target,(target<b.speed?(local?5:2.1):1.15)*dt);b.pedal=b.speed<old-.018?-35:5;b.progress=Math.min(b.route.length,b.progress+b.speed*dt);position(b);if(local&&localTrafficBlocked(b,before,boxes)){Object.assign(b,before);b.speed=0;b.pedal=-35;b.hardBlocked=(b.hardBlocked||0)+dt;if(b.hardBlocked>8)b.crashAt??=time;}else b.hardBlocked=0;
   b.stuck=b.speed<.25&&b.dwell<=0&&!b.terminal?(b.stuck||0)+dt:0;
   if(b.stuck>90&&Math.hypot(b.x-s.x,b.z-s.z)>110){buses[i]=null;hide(m);continue;}
   // Rear axle used by render models, centre used by collision calculations.
   const cfg=BUS_CONFIG[b.busType],offset=(cfg.front-cfg.rear)/2,prev=b.route.at(Math.max(0,b.progress-5)),rearYaw=Math.atan2(prev.tx,-prev.tz),articulation=cfg.articulated?clamp(Math.atan2(Math.sin(rearYaw-b.yaw),Math.cos(rearYaw-b.yaw)),-.60,.60):0;const renderState={...b,x:b.x-Math.sin(b.yaw)*offset,z:b.z+Math.cos(b.yaw)*offset,articulation,steer:0,battery:true,lights:true,lightMode:2,gear:1};
   const distance=Math.min(Math.hypot(b.x-cam.x,b.z-cam.z),Math.hypot(b.x-s.x,b.z-s.z)),lod=lodFor(distance,b.lod);b.lod=lod;
   if(lod<0){hide(m);continue;}
   const key=visualKey21(b.busType,lod);let model=m.models[key];
   // Build at most one new AI bus model per frame; retain the visible fallback.
   if(!model&&builds<1){model=visual(m,lod,b.busType);builds++;}
   if(!model)model=m.current;
   if(model&&lod===1&&distance<240&&!m.models[visualKey21(b.busType,0)]&&builds<1){visual(m,0,b.busType);builds++;}
   if(model){if(typeof glowSprite==='function'&&!model.urbanR4&&!model.historicAI){if(!model.glows){const cfg=configFor({vehicleId:model.busType||b.busType||'urbanway'}),f=model.visualLOD>=2||model.busType==='urbanway'&&model.visualLOD>0?8.89:cfg.front+.13,back=model.visualLOD>=2||model.busType==='urbanway'&&model.visualLOD>0?3.42:cfg.rear+.13;model.glows=[-1,1].flatMap(side=>[{front:true,g:glowSprite(0xffefcf,1.15),side},{front:false,g:glowSprite(0xff322c,.8),side}]);for(const l of model.glows){if(model.sorR2)l.g.position.set(l.side*(l.front?1.02:1.063),l.front?.69:.96,l.front?-8.52:3.34);else l.g.position.set(l.side*.93,.87,l.front?-f-.12:back+.10);model.bus.add(l.g);if(l.front&&!model.sorR2){l.lens=new THREE.Mesh(new THREE.PlaneGeometry(.21,.14),new THREE.MeshBasicMaterial({color:0xfff0ce,toneMapped:false,side:THREE.DoubleSide}));l.lens.position.set(l.side*.93,.87,-f);model.bus.add(l.lens);}}}for(const l of model.glows){l.g.visible=localGlowEnabled&&distance<220&&(l.front?true:b.pedal<0||localDaylight<.72);if(l.lens)l.lens.visible=true;}}if(m.current!==model){hide(m);m.current=model;scene.add(model.bus);}model.bus.visible=true;model.update(renderState,dt,b.route.line+'  '+b.route.stops.at(-1).name.toUpperCase());}

  }
 }
 function contacts(s,before,dt){const out=[];for(const b of buses){if(!b||!busSections(s).some(p=>Math.hypot(b.x-p.x,b.z-p.z)<p.halfL+b.length/2+15)||Math.abs(b.y-s.y)>2.4)continue;const box=carSection(b),hits=busSections(s).map(part=>judgeContact(part,before.find(v=>v.id===part.id),box,history.get(b.index),dt,s.speed)).filter(Boolean);if(hits.length)out.push({...hits[0],index:b.index});}return out;}
 function clearContact(i){const b=buses[i];if(b){b.crashAt??=b.lastTime||0;b.speed=0;b.contactHold=2;}}
 return {buses,reset,update,visibility,contacts,clearContact,schedule:()=>[...groups.values()].map(g=>({key:g.key,next:g.next,variants:g.rows.length}))};
}
