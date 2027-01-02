// Lightweight ambient traffic follows the actual connected OSM road segments.
// Not a full intersection/traffic-signal simulator.
function makeTrafficGraph(roads){
 const allowed=new Set(['primary','primary_link','secondary','secondary_link','tertiary','tertiary_link','residential','living_street','unclassified','trunk','trunk_link','motorway','motorway_link']);
 const circleNodes=new Set(roads.filter(r=>r.roundabout&&!r.restricted).flatMap(r=>[r.idA,r.idB].filter(Boolean))),circleServiceWays=new Set(roads.filter(r=>r.hw==='service'&&!r.restricted&&(circleNodes.has(r.idA)||circleNodes.has(r.idB))).map(r=>r.way));
 const edges=roads.filter(r=>(allowed.has(r.hw)||r.roundabout||circleServiceWays.has(r.way))&&!r.restricted&&r.width>=3.25);
 const nodes=new Map();
 const usable=(r,dir,i)=>!r.laneLayout?.[lanePhysicalIndex(r,dir,i)]?.busOnly;
 const laneCount=(r,d)=>Math.max(1,d===1?r.forward:r.backward);
 const hasLane=(r,d)=>Array.from({length:laneCount(r,d)},(_,i)=>i).some(i=>usable(r,d,i));
 function endKey(r,which){return which===0?(r.idA||r.way+':'+r.ax.toFixed(2)+','+r.az.toFixed(2)):(r.idB||r.way+':'+r.bx.toFixed(2)+','+r.bz.toFixed(2));}
 function add(k,edge,dir){if(!nodes.has(k))nodes.set(k,[]);nodes.get(k).push({edge,dir});}
 for(const r of edges){if((!r.one||!r.reverse)&&hasLane(r,1))add(endKey(r,0),r,1);if((!r.one||r.reverse)&&hasLane(r,-1))add(endKey(r,1),r,-1);}
 function choices(c){
  const r=c.edge,dir=c.dir,idx=lanePhysicalIndex(r,dir,c.lane??0),row=r.laneLayout?.[idx],atEnd=dir===1?r.wayEnd:r.wayStart;
  const list=[];
  for(const n of nodes.get(endKey(r,dir>0?1:0))||[]){
   if(n.edge===r&&(!atEnd||!row?.links?.some(x=>x.way===r.way)))continue;if(!hasLane(n.edge,n.dir))continue;if(!r.idA&&!r.idB&&n.edge.way!==r.way&&r.level!==n.edge.level)continue;
   if(Math.abs((dir>0?r.by:r.ay)-(n.dir>0?n.edge.ay:n.edge.by))>=2.2)continue;
   const fx=r.dx*dir,fz=r.dz*dir,tx=n.edge.dx*n.dir,tz=n.edge.dz*n.dir,dot=fx*tx+fz*tz,cross=fx*tz-fz*tx,flag=laneFlag(dot,cross),same=r.way===n.edge.way&&dir===n.dir;
   if(same&&usable(n.edge,n.dir,c.lane??0)){list.push({...n,dot,flag:'through',...(r.laneLayout?{lane:c.lane??0}:{})});continue;}
   if(atEnd&&row?.links!==undefined){
    for(const l of row.links)if(l.way===n.edge.way&&!n.edge.laneLayout?.[l.lane]?.busOnly&&laneDirection(n.edge,l.lane)===n.dir&&laneAccept(laneAllowed(r,dir,c.lane??0),flag)&&(!n.edge.laneLayout||sampleLane(n.edge.laneLayout[l.lane],n.dir===1?0:1)[1]>=1.5))list.push({...n,dot,flag,lane:laneTravelIndex(n.edge,n.dir,l.lane),explicit:true});
    continue;
   }
   if((r.manual||row)&&!laneAccept(laneAllowed(r,dir,c.lane??0),flag))continue;
   if(n.edge.laneLayout){
    const target=Array.from({length:n.edge.lanes},(_,j)=>j).filter(j=>!n.edge.laneLayout[j].busOnly&&laneDirection(n.edge,j)===n.dir&&sampleLane(n.edge.laneLayout[j],n.dir===1?0:1)[1]>=1.5);
    for(const j of target){const k=laneTravelIndex(n.edge,n.dir,j);list.push({...n,dot,flag,lane:k,preferred:Math.abs(k-(c.lane??0))});}
   }else list.push({...n,dot,flag});
  }return list;
 }
 // Find legal exits on the directed circle. A complete reservation is computed
 // once, not every frame or at each tiny segment of the roundabout.
 const circleCache=new WeakMap();
 function circleExits(c){if(circleCache.has(c.edge))return circleCache.get(c.edge);const result=[],queue=[{...c,path:[]}],seen=new Set([c.edge]);for(let i=0;i<queue.length&&i<256;i++){const a=queue[i];for(const n of choices(a)){if(n.edge.roundabout){if(!seen.has(n.edge)){seen.add(n.edge);queue.push({...n,path:[...a.path,n]});}}else result.push([...a.path,n]);}}circleCache.set(c.edge,result);return result;}
 return {edges,nodes,allowed,endKey,choices,circleExits};
}
function buildTraffic(world,scene){
 const {edges,nodes,allowed,endKey,choices,circleExits}=makeTrafficGraph(world.roads);
 const count=12,types=Array.from({length:count},(_,i)=>i%CITY_CARS.length),typeFor=i=>types[i],models=Array(count).fill(null),modelPool=Array.from({length:count},()=>new Map());
 function chooseModels(){for(let i=0;i<count;i++){if(models[i])models[i].g.visible=false;types[i]=Math.floor(rand()*CITY_CARS.length);let m=modelPool[i].get(types[i]);for(const [id,old] of modelPool[i])if(id!==types[i]){scene.remove(old.g);const geos=new Set(),mats=new Set();old.g.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)mats.add(o.material);});for(const g of geos)g.dispose();for(const mat of mats)mat.dispose();modelPool[i].delete(id);}if(!m){m=cityCarMesh(types[i],CAR_COLORS[Math.floor(rand()*CAR_COLORS.length)]);scene.add(m.g);modelPool[i].set(types[i],m);}models[i]=m;m.g.visible=false;}}
 const cars=[],previousCars=new Map(),activeContacts=new Set();let rng=1,active=false;
 function rand(){rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;}
 function lanePos(r,dir,u,index=0){const nominal=laneCenter(r,dir,index),side=roadO(r,u,nominal),p=roadPoint(r,u,nominal);let yaw=Math.atan2(r.dx*dir,-r.dz*dir);if(r.laneLayout){const a=roadPoint(r,Math.max(0,u-.4),nominal),b=roadPoint(r,Math.min(r.len,u+.4),nominal);yaw=Math.atan2((b[0]-a[0])*dir,-(b[1]-a[1])*dir)}return {x:p[0],z:p[1],y:(r.bridge||r.raised?world.roadY(r,u):world.surfaceBase?world.surfaceBase(r,u,side):world.roadY(r,u))+.27,yaw};}
 function laneIndex(r,dir){const n=Math.max(1,dir===1?r.forward:r.backward),tags=(dir===1?r.turnF:r.turnB)||[];let best=-1;for(let i=0;i<n;i++){if(r.laneLayout?.[lanePhysicalIndex(r,dir,i)]?.busOnly)continue;let tag=tags[tags.length-1-i]||'';if(r.laneLayout&&sampleLane(r.laneLayout[lanePhysicalIndex(r,dir,i)],clamp((r.wayD+r.len/2)/r.wayLength,0,1))[1]<1.5)continue;if(best<0)best=i;if(tag.includes('through')||tag==='none'||tag===''){best=i;break;}}return best;}
 function nextEdge(c){const tags=c.dir===1?c.edge.turnF:c.edge.turnB,turn=tags?.[tags.length-1-c.lane]||'',ranked=choices(c).map(n=>{const matches=!turn||turn==='none'||laneMovements(turn).includes(n.flag)||turn.includes('merge')&&n.dot>.45;return {...n,score:n.dot+rand()*.16+(matches?.45:-1.6)-(n.preferred||0)*.4};}).sort((a,b)=>b.score-a.score);return ranked[0]||(!c.edge.manual&&!c.edge.one&&!c.edge.bridge&&!c.edge.raised&&!c.edge.hw.endsWith('_link')&&c.edge.hw==='residential'&&(c.dir===1?c.edge.wayEnd:c.edge.wayStart)&&laneIndex(c.edge,-c.dir)>=0?{edge:c.edge,dir:-c.dir,flag:'left',dot:-1}:null);}
 function fillPlan(c){let probe=c,remaining=0;for(let j=0;j<28&&remaining<135;j++){
  if(probe.edge.roundabout&&!probe.edge.manual){const exits=circleExits(probe);if(exits.length){const path=exits[Math.floor(rand()*exits.length)];c.plan.push(...path);remaining+=path.reduce((sum,n)=>sum+n.edge.len,0);const n=path.at(-1);probe={edge:n.edge,dir:n.dir,lane:n.lane??laneIndex(n.edge,n.dir)};continue;}}
  const n=nextEdge(probe);if(!n)break;c.plan.push(n);remaining+=n.edge.len;probe={edge:n.edge,dir:n.dir,lane:n.lane??laneIndex(n.edge,n.dir)};
  if(probe.edge.roundabout&&!probe.edge.manual){const exits=circleExits(probe);if(exits.length){const path=exits[Math.floor(rand()*exits.length)];c.plan.push(...path);remaining+=path.reduce((sum,n)=>sum+n.edge.len,0);const e=path.at(-1);probe={edge:e.edge,dir:e.dir,lane:e.lane??laneIndex(e.edge,e.dir)};} }
 }}
 let spawnPool=[],spawnX=Infinity,spawnZ=Infinity;const spawnRetry=Array(count).fill(0);
 function newCar(s,index){
  if(Math.hypot(s.x-spawnX,s.z-spawnZ)>40){spawnX=s.x;spawnZ=s.z;spawnPool=world.nearby(s.x,s.z,300).flatMap(t=>t.roads).filter(r=>allowed.has(r.hw)&&!r.restricted&&!r.roundabout&&r.len>12&&r.width>=4.5);}
  const pool=spawnPool;
  if(!pool.length)return null;
  for(let tries=0;tries<24;tries++){const edge=pool[Math.floor(rand()*pool.length)],dir=edge.one?(edge.reverse?-1:1):rand()<.5?1:-1,u=edge.len*(.18+rand()*.65),lane=laneIndex(edge,dir),p=lanePos(edge,dir,u,lane);
   const d=Math.hypot(p.x-s.x,p.z-s.z);if(lane<0||d<85||d>300||cars.some(c=>c&&Math.hypot(c.x-p.x,c.z-p.z)<15))continue;
   const spec=CITY_CARS[typeFor(index)],style=['pokojný','bežný','váhavý'][index%3];return {edge,dir,u,lane,...p,speed:6+rand()*5,want:.93+rand()*.07,color:typeFor(index)===7?CAR_COLORS[Math.floor(rand()*CAR_COLORS.length)]:CAR_COLORS[index%CAR_COLORS.length],index,model:spec.name,length:spec.l,width:spec.w,style,phase:0,turn:0,braking:false,servedControl:null,wait:0,plan:[]};}
  return null;
 }
 function reset(s,seed){rng=seed||1;spawnX=Infinity;spawnRetry.fill(0);chooseModels();cars.length=0;previousCars.clear();activeContacts.clear();for(let i=0;i<count;i++)cars.push(newCar(s,i));active=true;}
 function visibility(on){for(let i=0;i<models.length;i++)if(models[i]){const g=models[i].g;g.visible=on&&!!cars[i];if(!g.visible)g.removeFromParent();else if(!g.parent)scene.add(g);}}
 function buildMatrices(time,s){for(let i=0;i<count;i++){const c=cars[i],m=models[i];if(!m)continue;m.g.visible=!!c;if(!c){m.g.removeFromParent();continue;}if(!m.g.parent)scene.add(m.g);if(m.setColor&&m.lastColor!==c.color){m.setColor(c.color);m.lastColor=c.color;}m.setLOD?.(Math.hypot(c.x-s.x,c.z-s.z));m.g.position.set(c.x,c.y,c.z);m.g.rotation.y=-c.yaw;if(typeof glowSprite==='function'){if(!m.glows){m.glows=[-1,1].flatMap(side=>[{front:true,g:glowSprite(0xffefcf,.82),side},{front:false,g:glowSprite(0xff322c,.65),side}]);for(const l of m.glows){l.g.position.set(l.side*c.width*.33,.67,(l.front?-1:1)*(c.length/2+.065));m.g.add(l.g);}}for(const l of m.glows)l.g.visible=localGlowEnabled&&Math.hypot(c.x-s.x,c.z-s.z)<90&&(l.front?localDaylight<.72:c.braking||localDaylight<.72);}for(const w of m.wheels)w.rotation.x=c.phase;if(m.braking!==c.braking){m.braking=c.braking;for(const l of m.tail)l.material.color.setHex(c.braking?0xff4035:0x8e2621);}for(let j=0;j<m.ind.length;j++)m.ind[j].material.color.setHex((c.crashAt!==undefined||c.turn===(j%2===0?-1:1))&&Math.floor(time*2.5)%2===0?0xffbe28:0x805a21);}}
 function update(s,dt,enabled=true,time=0,buses=[]){
  visibility(enabled);if(!enabled)return;if(!active)reset(s,s.tripSeed);
  const nearbyVehicles=[...cars,...buses];
  const playerX=s.x+Math.sin(s.yaw)*3,playerZ=s.z-Math.cos(s.yaw)*3;
  const trailer=configFor(s).articulated?trailerPose(s):null,sections=busSections(s);
  previousCars.clear();for(const c of cars)if(c)previousCars.set(c.index,carSection(c));
  for(let i=0;i<cars.length;i++){
   let c=cars[i];if(c===null||Math.hypot(c.x-s.x,c.z-s.z)>345){cars[i]=null;if(time>=spawnRetry[i]){cars[i]=newCar(s,i);nearbyVehicles[i]=cars[i];spawnRetry[i]=time+1.5;}continue;}
   c.lastTime=time;const fx=Math.sin(c.yaw),fz=-Math.cos(c.yaw);let target=c.want*(c.edge.laneLayout?.[lanePhysicalIndex(c.edge,c.dir,c.lane)]?.speed||parseInt(c.edge.maxspeed)||50)/3.6;if(c.style==="pokojný")target*=.96;
   const playerDist=Math.min(Math.hypot(playerX-c.x,playerZ-c.z),trailer?Math.hypot(trailer.axleX-c.x,trailer.axleZ-c.z):Infinity);
   // Do not stop a car merely because a bus is nearby, behind it, or in the adjacent lane.
   let nearestAhead=Infinity;for(const part of sections){const dx=part.x-c.x,dz=part.z-c.z,along=dx*fx+dz*fz,lateral=Math.abs(dx*(-fz)+dz*fx);if(along>0&&lateral<2.2&&Math.abs((c.y||0)-(s.y||0))<2.6)nearestAhead=Math.min(nearestAhead,along-part.halfL-c.length/2);}
   if(nearestAhead<31){const busAlong=Math.max(0,s.speed*Math.cos(s.yaw-c.yaw)),safe=Math.max(0,nearestAhead-4);target=Math.min(target,busAlong+safe*.46);}
   for(const other of nearbyVehicles){if(!other||other===c||Math.abs((other.y||0)-(c.y||0))>2.6)continue;let dx=other.x-c.x,dz=other.z-c.z,along=dx*fx+dz*fz,lateral=Math.abs(dx*(-fz)+dz*fx);if(along>0&&along<23&&lateral<1.85)target=Math.min(target,Math.max(0,other.speed+(along-c.length/2-other.length/2-3.8)*.48));}
   // Conservative forward check against each real vehicle section, including the trailer.
   if(playerDist<24&&c.speed>.1&&nearestAhead<18){
    const cb=carSection(c);
    for(const seconds of [.45,.85,1.2]){
     const future={...cb,x:cb.x+fx*c.speed*seconds,z:cb.z+fz*c.speed*seconds};
     if(sections.some(part=>overlapContact({...part,x:part.x+Math.sin(s.yaw)*s.speed*seconds,z:part.z-Math.cos(s.yaw)*s.speed*seconds},future))){target=Math.min(target,Math.max(0,nearestAhead*.42));break;}
    }
   }
   let ending=c.dir>0?c.edge.len-c.u:c.u;
   if(!c.next){
    if(!c.plan.length)fillPlan(c);
    c.next=c.plan.shift()||null;
   }
   if(!c.next){target=Math.min(target,Math.max(0,ending*.55));c.deadEnd=(c.deadEnd||0)+dt;if(c.deadEnd>20&&(playerDist>45||c.deadEnd>40)){cars[i]=null;continue;}}else c.deadEnd=0;
   if(c.edge.roundabout)target=Math.min(target,7.5);
   if(c.next&&ending<25){c.turn=c.next.flag==='left'?-1:c.next.flag==='right'?1:0;}else c.turn=0;
   if(c.next&&c.next.edge.roundabout&&!c.edge.roundabout&&ending<14){const x=c.dir===1?c.edge.bx:c.edge.ax,z=c.dir===1?c.edge.bz:c.edge.az;if(nearbyVehicles.some(a=>a&&a!==c&&a.edge?.roundabout&&Math.hypot(a.x-x,a.z-z)<18&&Math.abs(a.y-c.y)<2))target=Math.min(target,Math.max(0,(ending-3)*.65));}
   if(ending<12&&(c.dir>0?c.edge.joinB:c.edge.joinA)){
    const turn=c.next&&c.next.dot<.78;if(turn){const corner=4.8+Math.max(0,c.next.dot)*3;target=Math.min(target,Math.sqrt(corner*corner+2*1.6*Math.max(0,ending-3)));}
    // Yield to cross traffic of higher road class, and to an already committed vehicle.
    const jx=c.dir===1?c.edge.bx:c.edge.ax,jz=c.dir===1?c.edge.bz:c.edge.az;
    for(const other of cars){if(!other||other===c||Math.abs(other.y-c.y)>2)continue;const od=Math.hypot(other.x-jx,other.z-jz);const perpendicular=Math.abs(Math.cos(other.yaw-c.yaw))<.75;if(!c.edge.roundabout&&od<12&&perpendicular&&other.speed>.6&&(od<4||roadRank(other.edge)>roadRank(c.edge)||roadRank(other.edge)===roadRank(c.edge)&&other.index<c.index))target=Math.min(target,Math.max(0,(ending-3.4)*.7));}
   }
   const scan=playerDist<55?.10:playerDist<140?.25:.45;if(time>=(c.scanAt||0)){c.ctl=world.controlAhead(c.x,c.z,fx,fz,48,c.y,c);c.scanAt=time+scan;}
   const ctl=c.ctl;
   if(ctl){const a=ctl.control,dist=(a.x-c.x)*fx+(a.z-c.z)*fz-c.length*.5-.55;
    let mustStop=false;if(a.kind==='signal'||a.kind==='rail'){const phase=world.signalState(a,time);mustStop=phase==='red'||phase==='redamber'||phase==='amber'&&dist>c.speed*c.speed/5;if(phase==='flash'){target=Math.min(target,7);mustStop=dist>-.5&&cars.some(other=>other&&other!==c&&Math.abs(other.y-c.y)<2.2&&Math.abs(Math.cos(other.yaw-c.yaw))<.72&&Math.hypot(other.x-a.x,other.z-a.z)<14&&other.speed>.55);}}
    else if(c.servedControl!==a.id){if(a.kind==='stop'){mustStop=true;if(dist<2&&c.speed<.22){c.wait+=dt;if(c.wait>1){c.servedControl=a.id;c.wait=0;mustStop=false;}}}
     else{mustStop=cars.some(other=>other&&other!==c&&Math.abs(Math.cos(other.yaw-c.yaw))<.72&&Math.hypot(other.x-a.x,other.z-a.z)<14&&other.speed>.55);}}
    if(mustStop){target=Math.min(target,dist<=.45?0:Math.sqrt(Math.max(0,2*1.65*(dist-.3))));}
   }else{c.wait=0;c.servedControl=null;}
   // Near a stopped obstruction, permit a cautious same-direction pass in an available lane.
   const lanes=c.dir===1?c.edge.forward:c.edge.backward,straight=c.next&&c.next.dot>.88&&!c.edge.roundabout&&!c.next.edge.roundabout;
   c.blocked=(target<1.5&&c.speed<2&&playerDist<100&&!ctl&&straight)?(c.blocked||0)+dt:0;
   const laneClear=idx=>{if(c.edge.laneLayout?.[lanePhysicalIndex(c.edge,c.dir,idx)]?.busOnly)return false;const p=lanePos(c.edge,c.dir,c.u,idx);return ![...nearbyVehicles,...sections].some(a=>a&&a!==c&&Math.abs((a.y??c.y)-c.y)<2.5&&Math.abs((a.x-p.x)*(-fz)+(a.z-p.z)*fx)<1.9&&Math.abs((a.x-p.x)*fx+(a.z-p.z)*fz)<24);};
   // Only pass on two-way roads when there is a long, visible straight corridor and
   // no oncoming vehicle. Never cross the centre at a junction, crossing or roundabout.
   const opposing=!c.edge.one&&c.edge.lanes===2&&c.edge.passing&&c.edge.both===0;
   let runway=ending;for(const e of [c.next,...c.plan]){if(!e||e.edge.way!==c.edge.way||e.dot<.96||e.edge.roundabout)break;runway+=e.edge.len;if(e.dir===1?e.edge.joinB:e.edge.joinA)break;}
   const clearOpposite=()=>![...nearbyVehicles,...sections].some(a=>{if(!a||a===c||Math.abs((a.y??c.y)-c.y)>2.5)return false;const dx=a.x-c.x,dz=a.z-c.z,along=dx*fx+dz*fz,lat=(dx*(-fz)+dz*fx);return along>-18&&along<90&&lat<-1.8&&lat>-7.5;});
   const canOppose=opposing&&runway>90&&clearOpposite()&&!c.edge.laneTaperRange&&!world.controlAhead(c.x,c.z,fx,fz,70,c.y);
   if(!c.edge.manual&&!c.edge.bridge&&!c.edge.raised&&!c.edge.hw.endsWith('_link')&&c.blocked>3&&c.lane===0&&laneClear(1)&&((lanes>1&&!c.edge.turnF.some(t=>t==='left')&&!c.edge.turnB.some(t=>t==='left'))||canOppose)){c.passUntil=time+(canOppose&&lanes===1?7:8);c.passOpposite=canOppose&&lanes===1;c.passWay=c.edge.way;c.lane=1;c.blocked=0;}
   if(c.passUntil&&(time>c.passUntil||c.passOpposite&&(!clearOpposite()||runway<18))&&laneClear(0)){c.lane=0;c.passUntil=0;c.passOpposite=false;}
   if(c.passOpposite&&!clearOpposite())target=Math.min(target,2.0);
   if(s.indicator===-1&&s.speed<2&&s.doors.every(d=>!d)&&nearestAhead<18&&nearestAhead>0)target=Math.min(target,Math.max(0,(nearestAhead-5)*.4));
   if(c.crashAt!==undefined&&time-c.crashAt>10&&(playerDist>55||time-c.crashAt>30)){cars[i]=null;nearbyVehicles[i]=null;spawnRetry[i]=time+3;continue;}if(c.contactHold>0){c.contactHold-=dt;target=0;}const local=playerDist<80&&typeof localTrafficBoxes==='function',boxes=local?localTrafficBoxes(c,s,nearbyVehicles):[],saved=local?{...c,plan:c.plan.slice()}:null;
   if(local)target=localTrafficLimit(c,boxes,target);
   const prior=c.speed;c.speed=approach(c.speed,target,(target<c.speed?(local?6:2.45):1.55)*dt);c.braking=c.speed<prior-.035;c.phase-=c.speed*dt/models[c.index].rad;c.u+=c.dir*c.speed*dt;
   for(let j=0;j<4&&(c.u<0||c.u>c.edge.len);j++){
    const over=c.dir>0?c.u-c.edge.len:-c.u,n=c.next||nextEdge(c);if(!n){c.u=clamp(c.u,0,c.edge.len);c.speed=0;break;}
    c.previous={edge:c.edge,dir:c.dir,lane:c.lane,end:lanePos(c.edge,c.dir,c.dir>0?c.edge.len:0,c.lane)};c.edge=n.edge;c.dir=n.dir;c.u=c.dir>0?over:c.edge.len-over;if(c.passWay!==c.edge.way){c.passUntil=0;c.passOpposite=false;}c.lane=n.lane??(c.passUntil&&((c.dir===1?c.edge.forward:c.edge.backward)>1||c.passOpposite)?1:laneIndex(c.edge,c.dir));if(n.explicit)c.visualLane=c.lane;c.next=null;c.ctl=null;c.scanAt=0;
   }
   if(cars[i]){c.visualLane=approach(c.visualLane??c.lane,c.lane,dt*.65);const n=lanePos(c.edge,c.dir,clamp(c.u,0,c.edge.len),c.visualLane),progress=c.dir>0?c.u:c.edge.len-c.u;
    if(c.previous&&c.previous.edge.way!==c.edge.way&&progress<Math.min(6,c.edge.len*.9)){const f=clamp(progress/Math.min(6,c.edge.len*.9),0,1),blend=f*f*(3-2*f),p=c.previous.end;n.x=n.x*blend+(p.x+Math.sin(p.yaw)*progress)*(1-blend);n.z=n.z*blend+(p.z-Math.cos(p.yaw)*progress)*(1-blend);}else c.previous=null;
    c.x=n.x;c.z=n.z;c.y=n.y;let dif=Math.atan2(Math.sin(n.yaw-c.yaw),Math.cos(n.yaw-c.yaw));c.yaw+=clamp(dif,-dt*2.0,dt*2.0);if(local&&localTrafficBlocked(c,saved,boxes)){Object.assign(c,saved);c.speed=0;c.braking=true;c.hardBlocked=(c.hardBlocked||0)+dt;if(c.hardBlocked>8)c.crashAt??=time;}else if(local&&c.speed<.2&&boxes.some(b=>overlapContact(carSection(c),b)?.penetration>.10)){c.hardBlocked=(c.hardBlocked||0)+dt;if(c.hardBlocked>8)c.crashAt??=time;}else c.hardBlocked=0;}

  }
  buildMatrices(time,s);
 }
 function contacts(s,before,dt){
  const sections=busSections(s),newHits=[],touching=new Set();
  for(const c of cars){
   if(!c||Math.abs((c.y||0)-(s.y||0))>2.6||!sections.some(p=>Math.hypot(c.x-p.x,c.z-p.z)<p.halfL+c.length/2+15))continue;
   const box=carSection(c),old=previousCars.get(c.index),hits=sections.map(part=>judgeContact(part,before.find(v=>v.id===part.id),box,old,dt,s.speed)).filter(Boolean);
   if(!hits.length)continue;
   touching.add(c.index);if(activeContacts.has(c.index))continue;
   // At the joint, use the contact with greatest penetration; don't count twice.
   hits.sort((a,b)=>b.penetration-a.penetration);newHits.push({...hits[0],index:c.index});
  }
  activeContacts.clear();for(const id of touching)activeContacts.add(id);
  return newHits;
 }
 function clearContact(index){const c=cars[index];if(c){c.contactHold=2;c.crashAt??=c.lastTime||0;c.speed=0;c.passUntil=0;c.passOpposite=false;}}

 return {reset,update,visibility,contacts,clearContact,cars};
}
