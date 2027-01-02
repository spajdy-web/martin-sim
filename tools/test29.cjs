// Lightweight DOM/Canvas smoke harness. No actual browser/WebGL or audio validation.
const fs=require('fs'),assert=require('node:assert/strict'),{createCanvas}=require('@napi-rs/canvas');
const root=require('node:path').resolve(__dirname,'..'),modular=process.argv.includes('--modular');
const html=fs.readFileSync(modular?root+'/game/index.html':(process.argv[2]||root+'/dist/Martin_SIM_0.11.003.html'),'utf8');
(async()=>{
const elements=new Map(),eventHandlers={},storage=new Map();let calls=0;
function element(type='div',id=''){
 let el=type==='canvas'?createCanvas(1,1):{},v='',content='',opts=[];
 Object.assign(el,{id,style:{},dataset:{},classList:{add(){},remove(){},toggle(){},contains(){return false;}},firstChild:{nodeValue:''},append(x){opts.push(x)},appendChild(){},replaceWith(x){elements.set(id,x)},setAttribute(){},addEventListener(){},querySelector(){return element()},getBoundingClientRect(){return {width:1024,height:768,left:0,top:0}}});
 Object.defineProperties(el,{innerHTML:{get:()=>content,set:s=>{content=s;opts=[...s.matchAll(/<option(?:[^>]*?value="([^"]*)")?[^>]*>([^<]*)<\/option>/g)].map(m=>({value:m[1]??m[2],textContent:m[2],disabled:false}));if(opts.length)v=opts[0].value;for(const m of s.matchAll(/<(\w+)[^>]*\bid="([^"]+)"[^>]*>/g))if(!elements.has(m[2]))elements.set(m[2],element(m[1],m[2]));}},value:{get:()=>v,set:s=>{v=String(s)}},options:{get:()=>opts}});
 return el;
}
for(const m of html.split('<script')[0].matchAll(/<(\w+)[^>]*\bid="([^"]+)"[^>]*>/g)){const e=element(m[1],m[2]);elements.set(m[2],e);const val=m[0].match(/\bvalue="([^"]*)"/);if(val)e.value=val[1];}
for(const m of html.matchAll(/<select[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)){if(elements.has(m[1]))elements.get(m[1]).innerHTML=m[2];}
const $=id=>{if(!elements.has(id))elements.set(id,element('div',id));return elements.get(id)};
global.document={createElement:t=>element(t),getElementById:$,documentElement:{dataset:{}},body:element(),querySelectorAll:()=>[],addEventListener(){}};
global.Image=class {};global.window=global;global.innerWidth=1024;global.innerHeight=768;global.devicePixelRatio=1;global.matchMedia=()=>({matches:false});global.localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};global.addEventListener=(e,fn)=>(eventHandlers[e]??=[]).push(fn);global.requestAnimationFrame=()=>++calls;global.cancelAnimationFrame=()=>{};global.confirm=()=>true;
window.martinStartupError=e=>{throw e};
const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)];
const chunks=modular?null:JSON.parse(scripts.at(-1)[1].match(/const OFFLINE21=([\s\S]*?);\n\(async/)[1]);
let code=modular?fs.readFileSync(root+"/src/engine/game.js","utf8"):chunks.at(-1)[1];
code=code.replace("window.martinSim={","window.__smoke={isPlaying:()=>playing,qualifiedDirection,completeLine,canDriveLine,updateMenuCareer,world,renderer,scene,camera,chooseMenu21,menuSections21,creditKm21,purchase21,canPurchase21,driverEyeLocal21,mirrorAdjustment22,mirrorKeys22,openMirrorPanel23,closeMirrorPanel23,changeMirror23,held:()=>held,loadCareer20,exportCareer20,mirrorSide20,mirrorRange20,reflectCamera20,driverEye20,signalArrowMaterial,playerLights,rescue,landing18,optics:()=>bus.optics18,switchView:()=>view=view==='external'?'cockpit':'external',sampleVehicleSurface,tick,seedDemand,configFor,storeVehicleCare,restoreVehicleCare,resetState,updateCamera,goMenu,availableVehicle,gear17,physical17,driveStep,mirrors17,busSections,prepareNextTrip,resetVehicleSystems,osmWorld,scene,car:()=>vehicle,career:()=>career,setMode,startGame,showPerformanceMenu,activatePerformance,lineRoute,performanceOrigin,finishNavigation,finish,pause,settings:()=>settings,state:()=>s,cockpit:()=>cockpit,clock:()=>startSeconds+s.elapsed};window.martinSim={");
if(modular){
 const vm=require('node:vm'),read=p=>fs.readFileSync(root+'/'+p,'utf8'),json=p=>JSON.parse(read(p));
 const ProjectAPI=await import(root+'/shared/project.js'),THREE=await import(root+'/vendor/three.module.js'),sim=await import(root+'/src/engine/simulation.mjs');
 const project=ProjectAPI.validateProject(process.env.QA_MAP?JSON.parse(fs.readFileSync(process.env.QA_MAP,'utf8')):json('data/project.json'));
 Object.assign(globalThis,sim,{THREE,ProjectAPI,PROJECT_DATA:project,PROJECT_MODELS:new Map(),MARTIN_DATA:ProjectAPI.applyEdits(Object.fromEntries(ProjectAPI.MAP_KEYS.map(k=>[k,json('data/map/'+k+'.json')])),project),TERRAIN_DATA:json('data/terrain.json'),SOR_MODEL_DATA:Object.fromEntries(['sor','sor_mid','sor_far','sor_low'].map(k=>[k,new Uint8Array(fs.readFileSync(root+'/assets/vehicles/'+k+'.glb'))])),BUS_AUDIO_DATA:Object.fromEntries(['urbanway','ikarus','buzzer','request','horn'].map(k=>[k,{bytes:fs.readFileSync(root+'/assets/sounds/'+k+'.wav').buffer,url:'test:'+k}]))});
 global.location={search:''};
 if(process.env.EDITOR_QA){
  const r=MARTIN_DATA.roads.find(a=>a.id==='4630901'),p=r.p[0],q=r.p[1],x=(p[0]+q[0])/2,z=(p[1]+q[1])/2;
  r.tags.width='11';r.tags['studio:lane_widths']='3|3.5|4';r.tags['studio:markings']='solid|none';
  MARTIN_DATA.spawns.push({id:'qa-spawn',p:[x,z],tags:{name:'QA',yaw:'90'}});
  MARTIN_DATA.trafficSigns.push({id:'qa-signal',p:[x,z],tags:{highway:'traffic_signals',direction:'forward','studio:group':'QA','studio:phase':'1'}});
  MARTIN_DATA.streetProps.push({id:'qa-lamp',p:[x+8,z],tags:{highway:'street_lamp','studio:lamp':'modern',height:'6'}});
 }
 const testRoot=new THREE.Group();testRoot.add(new THREE.Mesh(new THREE.BoxGeometry(2,2,11),new THREE.MeshBasicMaterial({color:0xaaaaaa})));
 const box=new THREE.Box3().setFromObject(testRoot);
 PROJECT_MODELS.set('qa-asset',{root:testRoot,box,size:box.getSize(new THREE.Vector3())});
 PROJECT_DATA.assets.push({id:'qa-asset',name:'QA',kind:'vehicle',revision:'1'});
 PROJECT_DATA.placements.push({id:'qa-placement',asset:'qa-asset',x:10,z:20,rotation:90,scale:2});
 for(const path of json('data/scripts.json'))vm.runInThisContext(path==='src/engine/game.js'?code:read(path),{filename:path});
}else{global.location={search:''};const vm=require('node:vm');for(const [name,source] of chunks)vm.runInThisContext(name==='src/engine/game.js'?code:source,{filename:name});}assert(window.martinReady);
const g=window.__smoke;
if(process.env.INVENTORY){const inv=storage.get('martin-sim-control-inventory-v1');assert(inv);fs.writeFileSync(process.env.INVENTORY,inv);console.log('PASS baseline control inventory',JSON.parse(inv).rows.length);return;}
if(process.env.SIGNALS_QA){
 const a=osmWorld.controls.find(c=>c.id==='qa-head:manual:0'),b=osmWorld.controls.find(c=>c.id==='qa-head:manual:1');assert(a&&b&&b.signX===null&&a.laneIndex!==b.laneIndex);
 const seg=osmWorld.roads.filter(r=>r.way==='qa-signal-road').find(r=>r.wayD<=30&&r.wayD+r.len>=30);for(const n of [0,1]){const u=30-seg.wayD,pt=roadPoint(seg,u,laneCenter(seg,1,n)),found=osmWorld.controlAhead(pt[0],pt[1],0,1,45,osmWorld.roadY(seg,u)+.27,{edge:seg,dir:1,lane:n});assert(found&&found.control.laneIndex===lanePhysicalIndex(seg,1,n));}
 const suppressed=Object.entries(PROJECT_DATA.controlOverrides).find(([_,a])=>a.disabled);if(suppressed&&suppressed[0]!=='generated:yield:example:1:1')assert(!osmWorld.controls.some(c=>c.id===suppressed[0]));
 const pg=PROJECT_DATA.signalPrograms.QA;assert.equal(osmWorld.signalState(a,23*3600),'flash');assert.equal(osmWorld.signalState(b,5*3600),'flash');assert.equal(osmWorld.signalState(a,12*3600),programPhase(pg,'A',12*3600).state);
 const pe=osmWorld.controls.filter(c=>c.id.startsWith('ped:qa-ped:'));assert.equal(pe.length,2);for(let t=0;t<180;t++)assert.equal(osmWorld.signalState(pe[0],t),osmWorld.signalState(pe[1],t));
 const row=osmWorld.roads.find(r=>r.way==='qa-signal-road');assert(row.laneLayout[0].busOnly&&row.laneLayout[1].speed===30);
 const c=osmWorld.controls.find(c=>c.id==='qa-head:manual:0');assert(c.signX===1020&&c.signZ===1001&&c.road.way==='qa-signal-road');
 const road=osmWorld.roads.filter(r=>r.way==='qa-signal-road').at(-1);const graph=makeTrafficGraph(osmWorld.roads);assert(graph.choices({edge:road,dir:1,lane:0}).every(a=>a.lane===undefined||!a.edge.laneLayout?.[lanePhysicalIndex(a.edge,a.dir,a.lane)]?.busOnly));
 // Build actual scene objects for a small sector, without GPU.
 osmWorld.stream(1000,1050,true,75,false,0,'low',{vegetation:false});const displays=[...osmWorld.loaded.values()].flatMap(v=>v.group.userData.signalDisplays||[]);const heads=displays.filter(d=>d.c.id==='qa-head:manual:0');assert.equal(heads.length,1);assert(heads[0].timer);assert(displays.filter(d=>d.c.id.startsWith('ped:qa-ped:')).length===2);osmWorld.updateSignals(23*3600);assert.equal(heads[0].lamps.amber.material.color.getHex(),0xffc42c);osmWorld.updateSignals(23*3600+.5);assert.equal(heads[0].lamps.amber.material.color.getHex(),0x554920);console.log('PASS physical head scene, countdown and synchronized pedestrian geometry, amber on/off');
 console.log('PASS gameplay runtime: manual heads, separate lane bindings and placement, flash, paired pedestrians, speed, BUS lane access');return;
}

if(process.env.QA_MAP&&!process.env.SIGNALS_QA){
 const a=osmWorld.roads.filter(r=>r.way==='qa-lanes-a'),b=osmWorld.roads.filter(r=>r.way==='qa-lanes-b');assert(a.length&&b.length);const first=a[0],last=a.at(-1),end=b[0];assert(first.manual&&last.wayEnd);
 assert(Math.abs(roadO(first,0,laneCenter(first,1,1))+1.75)<.001);assert(Math.abs(roadO(last,last.len,laneCenter(last,1,0))+1.75)<.001);assert(Math.abs(roadO(end,0,laneCenter(end,1,0))+1.75)<.001);
 const traffic=makeTrafficGraph(osmWorld.roads),links=traffic.choices({edge:last,dir:1,lane:0});assert(links.length&&links.every(n=>n.edge.way==='qa-lanes-b'&&n.lane===0));const stop=traffic.choices({edge:b.at(-1),dir:1,lane:0});assert.equal(stop.length,0);
 assert(PROJECT_DATA.mapRevision&&MARTIN_DATA.spawns.some(a=>a.id.startsWith('studio-')));
 const gi=window.martinSim.snapshot();assert(gi.map.roads===MARTIN_DATA.roads.length);
 console.log('PASS saved editor project used by game, continuous taper, actual traffic graph links and closed exit');
}

if(process.env.EDITOR_QA){
 const r=osmWorld.roads.find(a=>a.way==='4630901');assert.deepEqual(r.customWidths,[3,3.5,4]);assert.equal(laneDivider(r,1),-2.25);assert.equal(r.markings[0],'solid');
 const p=osmWorld.spawn('studio:qa-spawn');assert.equal(p.yaw,Math.PI/2);const c=osmWorld.controls.find(a=>a.id.startsWith('qa-signal'));assert(c&&c.axis===1&&c.group.manual==='QA');assert([...osmWorld.tiles.values()].some(t=>t.props.some(p=>p.id==='qa-lamp')));
 console.log('PASS edited lane/marking, group/phase, lamp and spawn in real world');
}
for(let i=0;i<4;i++){
 const m=makeSOR(i,i===0),s=g.resetState('sor'),a=m.bus.getObjectByName('D1A'),b=m.bus.getObjectByName('D2A'),p=a.position.clone(),q=b.position.clone();
 Object.assign(s,{battery:true,doors:[true,false,true],steer:15,speed:2,lightMode:3,interiorLights:true,pedal:-10});
 m.update(s,.6,'23  MARTIN');
 assert(a.position.distanceTo(p)>.01&&b.position.equals(q));
 assert.equal(m.wheels.length,4);assert(m.wheels.some(w=>w.front&&w.pivot.rotation.y<0&&w.w.rotation.x<0));
 assert(m.lamps.get('brake').emissiveIntensity>0);
 if(i<2)assert(m.signs.length&&m.lamps.get('low').emissiveIntensity>0);
 s.doors.fill(false);s.pedal=0;m.update(s,1,'23  MARTIN');assert(a.position.distanceTo(p)<.001);assert(!m.lamps.get('brake').emissiveIntensity);
 console.log('PASS SOR R2 LOD',i,m.signs.length,Array.from(m.lamps.keys()).join(','));
}



const send=(event,code,ctrlKey=false,repeat=false)=>eventHandlers[event].forEach(fn=>fn({code,ctrlKey,repeat,preventDefault(){},stopPropagation(){}}));
const original=JSON.stringify(g.career());g.settings().sound=false;
function visible(o,skip){while(o){if(!o.visible||o===skip)return false;o=o.parent}return true}
function point(gp,b){return b.worldToLocal(gp.clone()).toArray().map(n=>n.toFixed(3))}
for(const id of ['urbanway','sor','crossway','sm11','ik08','ik10']){
 g.setMode('free',true);$('vehicle').value=id;$('vehicle').onchange();g.startGame();g.updateCamera(2);g.tick(performance.now()+20);
 const s=g.state(),v=g.car(),b=v.bus;b.updateWorldMatrix(true,true);assert.equal(s.vehicleId,id);assert.equal(Object.keys(v.rigs).length,2);
 s.battery=true;s.engine=true;g.cockpit().updateGauges(s);
 const c=g.cockpit(),profile=cockpitProfile22(id),eye=g.driverEye20(s,b),historic=!!v.historic;
 if(!historic){assert(c.worldMount && visible(c.worldMount));assert(c.worldMount.getObjectByName('Steering wheel'));assert(c.worldMount.getObjectByName('Trip computer'));assert(c.sorDeck.parent===c.worldMount);}
 const dash=historic?v.cache[0].root.getObjectByName(id==='sm11'?'Instrument_panel':'Instrument_board'):c.sorDeck;
 // Actual geometry of the dashboard, PC, and mirrors projected into the fixed driver's view.
 for(const aspect of [4/3,16/9,21/9,9/16]){
  g.camera.aspect=aspect;g.updateCamera(2);b.updateWorldMatrix(true,true);g.camera.updateMatrixWorld(true);
  const cpos=g.driverEye20(s,b);assert(g.camera.position.distanceTo(cpos)<.00001);
  if(!historic){
   for(const screen of [c.sorDeck.getObjectByName('SOR screen surface'),c.controls.find(o=>o.userData.action==='pc-open')]){
    assert(screen&&visible(screen));const g=screen.geometry.parameters;
    for(const xx of [-g.width/2,g.width/2])for(const yy of [-g.height/2,g.height/2]){
     const q=screen.localToWorld(new THREE.Vector3(xx,yy,0)).project(window.__smoke.camera);
     assert(Math.abs(q.x)<1.02&&Math.abs(q.y)<1.02&&q.z<1,id+' screen corner '+q.toArray());
    }
    const p=screen.getWorldPosition(new THREE.Vector3()),d=p.clone().sub(cpos);
    const occluded=new THREE.Raycaster(cpos,d.clone().normalize(),.03,d.length()-.009).intersectObject(b,true).filter(h=>visible(h.object,screen)&&!h.object.material.transparent);
    assert.equal(occluded.length,0,id+' screen blocked');
   }
  }
  const proj=dash.getWorldPosition(new THREE.Vector3()).project(g.camera);
  console.log('DASH',id,aspect,proj.toArray().map(x=>x.toFixed(3)), 'fov',g.camera.fov.toFixed(1));
  assert(Math.abs(proj.x)<.92&&Math.abs(proj.y)<.97&&proj.z<1,id+' dash center not visible');
  if(historic){let count=0;v.cache[0].root.traverse(o=>{if(o.isMesh&&o.material?.name?.startsWith('Dial_')){const q=o.getWorldPosition(new THREE.Vector3()).project(g.camera);assert(Math.abs(q.x)<.99&&Math.abs(q.y)<.99,id+' dial outside view');count++;}});assert(count>=4);}
  if(!historic){const pc=c.worldMount.getObjectByName('Trip computer').getWorldPosition(new THREE.Vector3()).project(g.camera);console.log('PC',id,aspect,pc.toArray().map(x=>x.toFixed(3)));assert(Math.abs(pc.x)<.98&&Math.abs(pc.y)<.97,id+' PC center not visible');}
  if(id==='sm11'&&aspect>=16/9){
   const f=v.rigs[-1].face,center=f.getWorldPosition(new THREE.Vector3()).project(g.camera);
   console.log('SM LEFT DEFAULT',aspect,center.toArray());assert(Math.abs(center.x)<.98&&Math.abs(center.y)<.98&&center.z<1);
  }
  for(const side of [-1,1]){
   const rig=v.rigs[side],key=side===-1?'Digit3':'Digit4';
   send('keydown',key);g.updateCamera(2);g.camera.updateMatrixWorld(true);const p=rig.face.getWorldPosition(new THREE.Vector3()).project(g.camera);
   assert(Math.abs(p.x)<.01&&Math.abs(p.y)<.01,id+' focus '+p.toArray());assert(g.camera.position.distanceTo(g.driverEye20(s,b))<.00001);
   send('keyup',key);g.updateCamera(2);
  }
 }
 for(const side of [-1,1]){
  const rig=v.rigs[side],key=side===-1?'Digit3':'Digit4';
  if(historic){assert(b.mirrorWindows24.length>0);const source=v.cache[0].root.getObjectByName('Mirror_'+side);assert(source&&!source.visible);assert(source.getWorldPosition(new THREE.Vector3()).distanceTo(rig.base.getWorldPosition(new THREE.Vector3()))<.00001);const head=source.getObjectByName('housing');assert(head.getWorldPosition(new THREE.Vector3()).distanceTo(rig.face.parent.getWorldPosition(new THREE.Vector3()))<.00001);}
  const center=rig.face.getWorldPosition(new THREE.Vector3()),n=new THREE.Vector3(0,0,1).applyQuaternion(rig.face.getWorldQuaternion(new THREE.Quaternion()));
  const incidence=eye.clone().sub(center).normalize().dot(n);assert(incidence>.45,id+' edge on '+incidence);
  const delta=center.clone().sub(eye);
  const rc=new THREE.Raycaster(eye,delta.clone().normalize(),.03,delta.length()-.05);
  const hits=rc.intersectObject(b,true).filter(h=>visible(h.object,rig.base)&&!h.object.material.transparent&&h.object.material.opacity!==0);
  console.log('SIGHT',id,side,incidence.toFixed(2),hits.map(h=>[h.object.name||h.object.parent.name,point(h.point,b)]).slice(0,5));assert.equal(hits.length,0,id+' mirror center obstructed');
  // Prove mounting plate contacts actual model at its point of attachment.
  const am=rig.base.getWorldPosition(new THREE.Vector3()),dir=new THREE.Vector3(-side,0,0).applyQuaternion(b.quaternion),start=am.clone().addScaledVector(dir,-.33);
  const aa=new THREE.Raycaster(start,dir,0,.53).intersectObject(b,true).find(h=>visible(h.object,rig.base));
  console.log('ANCHOR',id,side,aa?point(aa.point,b):'NONE',aa?aa.point.distanceTo(am).toFixed(3):'');assert(aa&&!aa.object.material.transparent&&aa.point.distanceTo(am)<.0525,'mount plate disconnected '+id+' '+side);
  // Sample reflected rays in the actual bus geometry, including the rear article.
  // Check multiple positions on the physical face, not only the centre.
  let clear=0;const faceSize=rig.face.geometry.parameters;
  for(const u of [-.35,0,.35])for(const v of [-.35,0,.35]){
   const point=rig.face.localToWorld(new THREE.Vector3(u*faceSize.width,v*faceSize.height,.005)),d=point.clone().sub(eye);
   const blocked=new THREE.Raycaster(eye,d.clone().normalize(),.03,d.length()-.008).intersectObject(b,true).some(h=>visible(h.object,rig.base)&&!h.object.material.transparent&&h.object.material.opacity!==0);
   if(!blocked)clear++;
  }
  console.log('FACE VISIBILITY',id,side,clear+'/9');assert.equal(clear,9,id+' reflection face occlusion');
  const m=c.mirrors.find(q=>q.side===side);assert(g.reflectCamera20(m.camera,rig,eye,g.mirrorRange20('normal')));m.camera.updateMatrixWorld(true);
  const optical=m.camera.getWorldDirection(new THREE.Vector3());
  const toEye=eye.clone().sub(rig.face.getWorldPosition(new THREE.Vector3()).addScaledVector(n,.0047)).normalize();
  assert(optical.dot(n.clone().multiplyScalar(2*toEye.dot(n)).sub(toEye).normalize())>.99999);
  assert(m.camera.far===g.mirrorRange20('normal')&&m.camera.near===.04);
  const local=n.clone().applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion()).invert());console.log('NORMAL',id,side,local.toArray().map(x=>x.toFixed(2)));
  let grid=[];
  for(const yy of [-.65,-.3,0,.3,.65]){
   let row='';for(let i=0;i<20;i++){const xx=-.95+i*.10;const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(xx,yy),m.camera);ray.near=m.camera.near+.003;ray.far=30;
    const h=ray.intersectObject(b,true).find(h=>visible(h.object,rig.base)&&!Object.values(v.rigs).some(r=>!visible(h.object,r.base)));
    row+=h?'#':'.';
   }grid.push(row)
  }console.log('REFLECT',id,side,grid.join(' '));const frac=grid.join('').replace(/\./g,'').length/100;assert(frac>=.06&&frac<=.28,id+' flank coverage '+frac);assert(grid.every(row=>row.slice(7,13).split('').every(c=>c==='.')),id+' center blocked');assert(grid.some(row=>side===-1?row.startsWith('#'):row.endsWith('#')),id+' wrong flank side');
  send('keydown',key);const q=rig.face.getWorldQuaternion(new THREE.Quaternion());send('keydown','ControlLeft',true);send('keydown','ArrowLeft',true);g.updateCamera(.2);assert(!g.held().has('ArrowLeft'));assert(g.mirrorAdjustment22(id,side).yaw>0);assert(q.angleTo(rig.face.getWorldQuaternion(new THREE.Quaternion()))>.002);
  strike17(s.damage[side],5,0,2);g.updateCamera(.2);const damage=JSON.stringify(s.damage[side]);g.switchView();g.updateCamera(.2);g.switchView();g.updateCamera(.2);assert.equal(JSON.stringify(s.damage[side]),damage);if(historic){lod17=1;g.updateCamera(.2);assert.equal(v.rigs[side],rig);assert.equal(JSON.stringify(s.damage[side]),damage);lod17=0;g.updateCamera(.2);}send('keydown','Home',true);g.updateCamera(.2);assert.equal(g.mirrorAdjustment22(id,side).yaw,0);assert.equal(JSON.stringify(s.damage[side]),damage);
  strike17(s.damage[side],30,0,2);g.updateCamera(.1);assert.equal(s.damage[side].level,4);assert(!rig.loose.visible);const countMock={n:0,getRenderTarget(){},setRenderTarget(){},clear(){},render(){this.n++}};c.renderMirrors(countMock,g.scene,b,s,0,'normal');assert.equal(countMock.n,1);send('keydown','ArrowRight',true);assert.equal(g.mirrorAdjustment22(id,side).yaw,0);send('keyup','ControlLeft');send('keyup',key);s.damage[side]=newDamage17()[side];g.updateCamera(.1);
 }
 // Test the swept collision zones against a real signpost in the existing map.
 const sign=g.osmWorld.nearby(s.x,s.z,800).flatMap(t=>t.controls).find(c=>c.signX!=null);
 assert(sign);const keep={x:s.x,z:s.z,y:s.y,yaw:s.yaw,trailerYaw:s.trailerYaw,grade:s.grade,roll:s.roll,speed:s.speed,elapsed:s.elapsed};
 for(const side of [-1,1]){
  const rig=v.rigs[side],local=b.worldToLocal(rig.face.getWorldPosition(new THREE.Vector3()));
  Object.assign(s,{x:sign.signX-local.x,z:sign.signZ-local.z-.035,y:g.osmWorld.heightAt(sign.signX,sign.signZ),yaw:0,trailerYaw:0,grade:0,roll:0,elapsed:10,speed:5});
  s.damage=newDamage17();g.updateCamera(.02);
  const oldPose={...s,z:s.z+.4};g.physical17(oldPose,.08);const damage=s.damage[side];assert(damage.level>0,id+' map sign strike '+side);
  const wear=damage.wear;g.physical17(oldPose,.08);assert.equal(damage.wear,wear);assert.equal(s.speed,5);
  const stateSave={};g.storeVehicleCare(s,stateSave);const restored=g.resetState(id);g.restoreVehicleCare(restored,stateSave);assert.equal(restored.damage[side].wear,wear);
  console.log('MAP CONTACT',id,side,damage.level,damage.part);
  Object.assign(s,keep);s.damage=newDamage17();g.updateCamera(.1);
 }
 const mock={n:0,getRenderTarget(){},setRenderTarget(){},clear(){},render(){this.n++;for(const [mesh,original,tint] of b.mirrorWindows24||[])assert.equal(mesh.material,tint)}};
 c.renderMirrors(mock,g.scene,b,s,0,'normal');assert.equal(mock.n,2);for(const [mesh,original] of b.mirrorWindows24||[])assert.equal(mesh.material,original);
 if(id.startsWith('ik'))for(const angle of [-.32,.32]){
  s.articulation=angle;g.updateCamera(.1);b.updateWorldMatrix(true,true);
  let rearHits=0;
  for(const r of Object.values(v.rigs)){const m=c.mirrors.find(q=>v.rigs[q.side]===r);assert(g.reflectCamera20(m.camera,r,g.driverEye20(s,b),g.mirrorRange20('normal')));m.camera.updateMatrixWorld(true);
   for(const yy of [-.55,0,.55])for(let i=0;i<16;i++){const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(-.94+i*.125,yy),m.camera);ray.near=m.camera.near+.003;ray.far=30;const h=ray.intersectObject(b,true).find(h=>visible(h.object,r.base)&&b.worldToLocal(h.point.clone()).z>1.8);if(h){let o=h.object;while(o){if(o.name==='Rear_article'){rearHits++;break;}o=o.parent;}}}
  }
  console.log('ARTICULATION',id,angle,'rear ray hits',rearHits);assert(rearHits>0,id+' rear article missing');
 }
 g.goMenu();assert.equal(JSON.stringify(g.career()),original);console.log('PASS vehicle',id);
}
assert.deepEqual(newCareer().owned,{urbanway:true});
assert.deepEqual(normalizeCareer({...newCareer(),progression:21,owned:{sm11:true}}).owned,{urbanway:true});
assert.deepEqual(normalizeCareer({...newCareer(),progression:21,owned:{sm11:true,ik08:true},km:22}).owned,{urbanway:true,sm11:true,ik08:true});
for(const id of ['sm11','ik08','ik10'])for(let l=0;l<4;l++){
 const model=id==='sm11'?SM17.make(l):IK17.make(l,id==='ik08'?'280.08':'280.10');
 model.root.updateMatrixWorld(true);
 for(const side of [-1,1]){
  const m=model.root.getObjectByName('Mirror_'+side);assert(m&&m.visible);
  const a=model.root.userData.mirrorMounts24[side][0];assert(m.position.distanceTo(new THREE.Vector3(...a))<1e-8);
  assert(m.getObjectByName('housing')&&m.getObjectByName('glass'));
 }
}
console.log('PASS model-native mirror geometry all historic LODs');
for(const mode of ['training','line','free']){g.chooseMenu21(mode);assert(g.availableVehicle('urbanway'));assert(!g.availableVehicle('sm11'));assert(!$('vehicle').options.find(o=>o.value==='sm11').hidden);assert($('vehicle').options.find(o=>o.value==='sm11').disabled)}
g.chooseMenu21('training');assert.equal($('vehicle').value,'urbanway');g.startGame();assert.equal(g.state().vehicleId,'urbanway');g.goMenu();
const c=g.career();for(const missing of ['balance','km','carried']){const trial=structuredClone(c);Object.assign(trial,{balance:10000,km:200,carried:1000});trial[missing]=0;assert(!canPurchase21(trial,'ik08'),missing+' gating');}c.balance=10000;c.km=200;c.carried=1000;assert(g.purchase21(c,'ik08'));assert(g.availableVehicle('ik08'));assert(!g.purchase21(c,'ik08'));
// The actual runtime must reject an untrained direction in both menus and PC.
const group=catalogById.get('X51')||catalogById.get('10'),a=group.ids[0],b=group.ids[1],third=group.ids[2];
const migrated=migrateVariantQualifications(normalizeCareer({trialPassed:true,forward:true,reverse:false,qualifications:{'51':{reverse:true,bestReverse:90}}}),catalog);
assert(variantQualified(migrated,catalogById.get('10'),'13634389'));assert(!variantQualified(migrated,catalogById.get('10'),'13634388'));
assert(variantQualified(migrated,catalogById.get('51'),'13638318'));assert(!variantQualified(migrated,catalogById.get('51'),'13638317'));
assert.deepEqual(normalizeCareer(migrated).variantQualifications,migrated.variantQualifications);
const partial=migrateVariantQualifications(normalizeCareer({trialPassed:true,qualifications:{'51':{forward:true},'24short':{reverse:true}}}),catalog.map(v=>v.id==='51'?{...v,ids:['13638318']}:v));
assert(!variantQualified(partial,catalogById.get('51'),'13638318'));assert(variantQualified(partial,catalogById.get('24short'),'13634390'));assert(!variantQualified(partial,catalogById.get('24'),'13634390'));
c.trialPassed=true;
const select=(menu,id,dir)=>{g.chooseMenu21(menu);$('line').value=id;$('line').onchange();$('direction').value=dir;$('direction').onchange();};
select('line',group.id,a);assert($('start').disabled);g.startGame();assert(!g.isPlaying());
g.chooseMenu21('free');$('vehicle').value='urbanway';g.startGame();g.showPerformanceMenu();$('pcScope').value='all';$('pcScope').onchange();const locked=$('pcRoute').options.find(o=>o.textContent.includes(group.label+' ·')&&o.textContent.includes(g.lineRoute(group.id,a).stops[0].name));assert(locked);$('pcRoute').value=locked.value;$('pcRoute').onchange();assert($('pcApply').disabled);g.goMenu();
function train(dir,pass){$('careerRun').value='training';select('training',group.id,dir);assert(!$('start').disabled);g.startGame();assert.equal(window.martinSim.snapshot().routeId,g.lineRoute(group.id,dir).id);const s=g.state();s.served=g.lineRoute(group.id,dir).stops.length;s.missed=0;s.elapsed=0;s.collisions=pass?0:3;g.finish();g.goMenu();}
train(a,false);assert(!g.qualifiedDirection(group.id,a));
train(a,true);assert(g.qualifiedDirection(group.id,a));assert(!g.qualifiedDirection(group.id,b));assert(!g.completeLine(group.id));
select('line',group.id,b);assert($('start').disabled);g.startGame();assert(!g.isPlaying());
select('line',group.id,a);assert(!$('start').disabled);g.startGame();assert.equal(window.martinSim.snapshot().routeId,g.lineRoute(group.id,a).id);
g.showPerformanceMenu();$('pcScope').value='all';$('pcScope').onchange();const unlocked=$('pcRoute').options.find(o=>o.textContent.includes(group.label+' ·')&&o.textContent.includes(g.lineRoute(group.id,a).name));assert(unlocked);$('pcRoute').value=unlocked.value;$('pcRoute').onchange();assert(!$('pcApply').disabled&&$('pcMode').options.some(o=>o.value==='line'));
const lockedB=$('pcRoute').options.find(o=>o.textContent.includes(group.label+' ·')&&o.textContent.includes(g.lineRoute(group.id,b).name));assert(lockedB);$('pcRoute').value=lockedB.value;$('pcRoute').onchange();assert($('pcApply').disabled);g.goMenu();
if(third){train(third,true);assert(g.qualifiedDirection(group.id,third));assert(!g.qualifiedDirection(group.id,b));assert(!g.completeLine(group.id));select('line',group.id,third);assert(!$('start').disabled);g.startGame();assert.equal(window.martinSim.snapshot().routeId,g.lineRoute(group.id,third).id);g.goMenu();}
assert(g.qualifiedDirection(group.id,a));const progress=normalizeCareer(JSON.parse(storage.get('martin.career.v09')));assert(variantQualified(progress,group,a)&&!variantQualified(progress,group,b));
console.log('PASS per-variant training pass/fail, standalone and onboard locks, third variant selection, migration and save');
if(group.id!=='10'){const v=catalogById.get('10');c.variantQualifications[variantKey(v,v.ids[0])]={passed:true,best:100};}
$('line').value='10';$('direction').value=catalogById.get('10').ids[0];
g.chooseMenu21('line');$('vehicle').value='crossway';g.startGame();assert.notEqual(g.state().vehicleId,'crossway');$('vehicle').value='urbanway';g.startGame();assert.equal(g.state().vehicleId,'urbanway');const old=g.state();old.fuel=44;old.battery=true;old.engine=true;g.showPerformanceMenu();$('pcJourney').value='Presun';$('pcFree').onclick();assert.equal(g.state(),old);assert.equal(old.fuel,44);assert(old.engine);g.goMenu();console.log('PASS ownership, onboard same-vehicle transition');
g.chooseMenu21('free');$('vehicle').value='ik08';$('vehicle').onchange();g.startGame();g.updateCamera(1);send('keydown','Digit3');send('keydown','ArrowLeft',true);assert(g.mirrorAdjustment22('ik08',-1).yaw>0);send('keyup','Digit3');g.goMenu();const saved=structuredClone(g.career());await g.loadCareer20(new Blob([JSON.stringify(ProjectAPI.exportSave(saved))]));assert(g.career().owned.ik08);assert.equal(g.career().mirrorAdjustments.ik08[-1].yaw,saved.mirrorAdjustments.ik08[-1].yaw);console.log('PASS persistent adjustment and portable career');
// The live adjustment panel pauses the vehicle, focuses the actual mirror and saves
// independent driver preferences in test studio, never the campaign or damage.
const beforeStudio=JSON.stringify(g.career());g.setMode('free',true);$('vehicle').value='ik08';$('vehicle').onchange();g.startGame();g.updateCamera(1);
g.openMirrorPanel23();assert.equal(g.mirrorSide20(),-1);assert(window.martinSim.snapshot().paused);
$('mirror23R').onclick();g.updateCamera(2);assert.equal(g.mirrorSide20(),1);
const rig23=g.car().rigs[1],q23=rig23.face.getWorldQuaternion(new THREE.Quaternion()),cam23=g.cockpit().mirrors.find(x=>x.side===1).camera;
g.reflectCamera20(cam23,rig23,g.driverEye20(g.state(),g.car().bus),g.mirrorRange20('normal'));const dir23=cam23.getWorldDirection(new THREE.Vector3());
$('mirror23Right').onclick();g.updateCamera(.2);
assert(rig23.face.getWorldQuaternion(new THREE.Quaternion()).angleTo(q23)>.002);
g.reflectCamera20(cam23,rig23,g.driverEye20(g.state(),g.car().bus),g.mirrorRange20('normal'));assert(cam23.getWorldDirection(new THREE.Vector3()).angleTo(dir23)>.003);
const studioPref=JSON.parse(storage.get('martin.settings')).mirrorAdjustments23.ik08[1];assert.equal(studioPref.yaw,-.0045);
assert(!g.held().has('ArrowRight'));assert.equal(JSON.stringify(g.state().damage[1]),JSON.stringify(newDamage17()[1]));
g.closeMirrorPanel23();assert.equal(g.mirrorSide20(),0);g.goMenu();assert.equal(JSON.stringify(g.career()),beforeStudio);
g.setMode('free',true);$('vehicle').value='ik08';$('vehicle').onchange();g.startGame();g.updateCamera(1);
assert.deepEqual(g.mirrorAdjustment22('ik08',1),studioPref);g.openMirrorPanel23();$('mirror23R').onclick();$('mirror23Reset').onclick();assert.deepEqual(g.mirrorAdjustment22('ik08',1),{yaw:0,pitch:0});
g.closeMirrorPanel23();g.goMenu();assert.equal(JSON.stringify(g.career()),beforeStudio);console.log('PASS touch panel, live direction change, test preference reload, isolation');
for(const [id,era] of [['sm11',0],['ik08',1],['ik10',1],['crossway',2],['urbanway',3],['sor',3]])for(let u of [.1,.9])assert.equal(fleetEra21(weightedBusType(u,id)),era);assert.equal(g.mirrorRange20('reduced'),g.mirrorRange20('normal')/2);
})().catch(e=>{console.error(e);process.exitCode=1});
