// Lightweight DOM/Canvas smoke harness. No actual browser/WebGL or audio validation.
const fs=require('fs'),assert=require('node:assert/strict'),{createCanvas}=require('@napi-rs/canvas');
const root=require('node:path').resolve(__dirname,'..'),modular=process.argv.includes('--modular');
const html=fs.readFileSync(modular?root+'/game/index.html':process.argv[2]||root+'/dist/Martin_SIM_0.10.020.html','utf8');
(async()=>{
const elements=new Map(),eventHandlers={},storage=new Map();let calls=0;
function element(type='div',id=''){
 let el=type==='canvas'?createCanvas(1,1):{},v='',content='',opts=[];
 Object.assign(el,{id,style:{},dataset:{},classList:{add(){},remove(){},toggle(){},contains(){return false;}},firstChild:{nodeValue:''},appendChild(){},replaceWith(x){elements.set(id,x)},setAttribute(){},addEventListener(){},querySelector(){return element()},getBoundingClientRect(){return {width:1024,height:768,left:0,top:0}}});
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
let code=modular?fs.readFileSync(root+"/src/engine/game.js","utf8"):scripts.at(-1)[1];
code=code.replace("window.martinSim={","window.__smoke={world,renderer,scene,camera,loadCareer20,exportCareer20,mirrorSide20,mirrorRange20,reflectCamera20,driverEye20,signalArrowMaterial,playerLights,rescue,landing18,optics:()=>bus.optics18,switchView:()=>view=view==='external'?'cockpit':'external',sampleVehicleSurface,tick,seedDemand,configFor,storeVehicleCare,restoreVehicleCare,resetState,updateCamera,goMenu,availableVehicle,gear17,physical17,driveStep,mirrors17,busSections,prepareNextTrip,resetVehicleSystems,osmWorld,scene,car:()=>vehicle,career:()=>career,setMode,startGame,showPerformanceMenu,activatePerformance,lineRoute,performanceOrigin,finishNavigation,finish,pause,settings:()=>settings,state:()=>s,cockpit:()=>cockpit,clock:()=>startSeconds+s.elapsed};window.martinSim={");
if(modular){
 const vm=require('node:vm'),read=p=>fs.readFileSync(root+'/'+p,'utf8'),json=p=>JSON.parse(read(p));
 const ProjectAPI=await import(root+'/shared/project.js'),THREE=await import(root+'/vendor/three.module.js'),sim=await import(root+'/src/engine/simulation.mjs');
 const project=ProjectAPI.validateProject(json('data/project.json'));
 Object.assign(globalThis,sim,{THREE,ProjectAPI,PROJECT_DATA:project,PROJECT_MODELS:new Map(),MARTIN_DATA:ProjectAPI.applyEdits(Object.fromEntries(ProjectAPI.MAP_KEYS.map(k=>[k,json('data/map/'+k+'.json')])),project),TERRAIN_DATA:json('data/terrain.json'),SOR_MODEL_DATA:Object.fromEntries(['sor','sor_mid'].map(k=>[k,new Uint8Array(fs.readFileSync(root+'/assets/vehicles/'+k+'.glb'))])),BUS_AUDIO_DATA:Object.fromEntries(['urbanway','ikarus','buzzer','request','horn'].map(k=>[k,{bytes:fs.readFileSync(root+'/assets/sounds/'+k+'.wav').buffer,url:'test:'+k}]))});
 global.location={search:''};
 const testRoot=new THREE.Group();testRoot.add(new THREE.Mesh(new THREE.BoxGeometry(2,2,11),new THREE.MeshBasicMaterial({color:0xaaaaaa})));
 const box=new THREE.Box3().setFromObject(testRoot);
 PROJECT_MODELS.set('qa-asset',{root:testRoot,box,size:box.getSize(new THREE.Vector3())});
 PROJECT_DATA.assets.push({id:'qa-asset',name:'QA',kind:'vehicle',revision:'1'});
 PROJECT_DATA.placements.push({id:'qa-placement',asset:'qa-asset',x:10,z:20,rotation:90,scale:2});
 for(const path of json('data/scripts.json'))vm.runInThisContext(path==='src/engine/game.js'?code:read(path),{filename:path});
}else new Function(code)();assert(window.martinReady);
const g=window.__smoke;
function check19(id){
 g.settings().sound=false;
 const send=(ev,code)=>eventHandlers[ev].forEach(fn=>fn({code,preventDefault(){},stopPropagation(){}}));
 const a0=g.camera.aspect,c=g.cockpit(),v=g.car();
 for(const aspect of [4/3,16/9,9/16]){
 g.camera.aspect=aspect;
 for(const code of ['Digit3','Digit4','Numpad3','Numpad4']){
 g.settings().mirrors='off';send('keydown',code);const side=code.endsWith('3')?-1:1;
 assert.equal(g.mirrorSide20(),side);g.updateCamera(1);
 const r=v.rigs[side],cam=g.camera;cam.updateMatrixWorld(true);
 if(modular&&aspect===4/3&&code.startsWith('Digit')){
 const center=r.face.getWorldPosition(cam.position.clone()),dir=center.clone().sub(cam.position);const rc=new THREE.Raycaster(cam.position,dir.clone().normalize(),.03,dir.length()-.05);
 const hits=rc.intersectObject(v.historic?v.bus:c.cab,true).filter(h=>{let o=h.object;while(o){if(!o.visible)return false;o=o.parent}const m=h.object.material;return !m.transparent&&m.opacity!==0});
 assert.equal(hits.length,0,id+' opaque shell in mirror sightline '+side);
 }
 const p=r.face.getWorldPosition(cam.position.clone()).project(cam);assert(Math.abs(p.x)<.03&&Math.abs(p.y)<.06,id+' focus '+p.toArray());assert(r.base.visible&&r.loose.visible);
 assert(!r.feed.visible);
 send('keyup',code);g.updateCamera(1);
 if(aspect>=1.3){for(const r of Object.values(v.rigs)){const p=r.face.getWorldPosition(cam.position.clone()).project(cam);assert(Math.abs(p.x)<1.02&&Math.abs(p.y)<.95,id+' default '+p.toArray());}}
 }
 }
 g.settings().mirrors='normal';g.camera.aspect=a0;g.updateCamera(1);
 for(const m of c.mirrors){const r=v.rigs[m.side];assert(g.reflectCamera20(m.camera,r,g.driverEye20(g.state(),v.bus),g.mirrorRange20('normal')));assert(m.camera.projectionMatrix.elements.every(Number.isFinite))}
 assert.equal(g.mirrorRange20('reduced'),g.mirrorRange20('normal')/2);console.log('PASS physical framing',id);
}for(const id of ['sm11','ik08','ik10']){
 assert(!g.availableVehicle(id));const old=JSON.stringify(g.career());$('run17').value='line';$('test17').onclick();$('vehicle').value=id;$('vehicle').onchange();$('empty17').checked=true;g.startGame();
 const s=g.state();g.tick(performance.now());g.tick(performance.now()+20);assert.equal(s.vehicleId,id);assert.equal(s.doors.length,{sm11:3,ik08:4,ik10:2}[id]);g.updateCamera(.05);const v=g.car();assert(v.historic);check19(id);assert(v.boards[0].visible);
 for(let l=0;l<4;l++){ $('lod17').value=''+l;$('lod17').onchange();for(let i=0;i<2;i++){s.paint17=i;s.doors.fill(!!i);g.updateCamera(.9);assert(v.cache[l].root.visible);assert(Number.isFinite(v.cache[l].root.position.z))}}
 $('dbg17').onclick();g.updateCamera(.1);$('dbg17').onclick();
 for(let side of [-1,1]){ $('side17').value=String(side);$('part17').value='2';$('ang17').value='0';for(let [f,l] of [[6,1],[9,2],[13,3],[22,4]]){
 $('force17').value=''+f;$('hit17').onclick();g.updateCamera(.05);assert.equal(s.damage[side].level,l);assert.equal(v.rigs[side].loose.visible,l!==4);
 assert.equal(g.prepareNextTrip(s).damage[side].level,l)}
 $('reset17').onclick();g.updateCamera(.1);assert.equal(s.damage[side].level,0)}
 const mock={getRenderTarget(){},setRenderTarget(){},clear(){},render(scene,c){assert(c.position.toArray().every(Number.isFinite));this.n++},n:0};
 let ms=1000+10000*["sm11","ik08","ik10"].indexOf(id);const mirror=()=>{for(let i=0;i<2;i++)g.cockpit().renderMirrors(mock,g.scene,v.bus,s,ms+=150,'normal')};
 mirror();assert.equal(mock.n,4);const oldQ=g.cockpit().mirrors[0].camera.quaternion.clone();
 $('side17').value='-1';$('force17').value='19';$('hit17').onclick();g.updateCamera(.1);mirror();assert(oldQ.angleTo(g.cockpit().mirrors[0].camera.quaternion)>.1);
 $('force17').value='77';$('hit17').onclick();g.updateCamera(.1);mirror();assert.equal(mock.n,10);g.switchView();$('lod17').value='0';$('lod17').onchange();g.updateCamera(.2);assert.equal(s.damage[-1].level,4);g.switchView();$('reset17').onclick();g.updateCamera(.1);
 const a=v.cache[0];assert(a.cabin18.length>0);s.battery=s.interiorLights=true;s.lightMode=2;s.lights=true;g.updateCamera(.1);assert(a.cabin18.every(m=>m.emissiveIntensity>0));assert(a.control.switches[0].children.some(c=>c.name.startsWith('Symbol_')));
 for(const m of g.cockpit().mirrors)assert.equal(v.rigs[m.side].feed.material.map,m.target.texture);
 if(id!=='sm11'){for(const angle of [-.54,0,.54]){s.articulation=angle;s.trailerYaw=s.yaw+angle;g.updateCamera(.1);
 const h=g.playerLights.halos.find(h=>!h.front&&h.side===1);const q=h.g.position.clone().set(-.97,.83,-8.26);a.control.rearPivot.children.find(c=>c.name==='Rear_article').localToWorld(q);assert(q.distanceTo(h.g.position)<.001);}}
 const snap=JSON.stringify(s.damage);assert(g.rescue());assert.equal(s.speed,0);assert(s.parking);const blocked=g.landing18(s,g.osmWorld,[{x:s.x,z:s.z,yaw:s.yaw,length:5,width:2}]);assert(!blocked||Math.hypot(s.x-blocked.x,s.z-blocked.z)>2.5);assert.equal(s.trailerYaw,s.yaw);assert.equal(JSON.stringify(s.damage),snap);const light=g.osmWorld.nearby(s.x,s.z,800).flatMap(t=>t.controls).find(c=>c.signX!=null);
 assert(light);const original={x:s.x,z:s.z,yaw:s.yaw,y:s.y};
 for(let side of [-1,1]){
  const X=light.signX,Z=light.signZ;s.x=X-v.rigs[side].nominal.x;s.z=Z-v.rigs[side].nominal.z-.06;s.yaw=s.trailerYaw=0;s.y=g.osmWorld.heightAt(X,Z);s.elapsed=10;s.speed=5;g.updateCamera(.02);
  const oldPose={...s,z:s.z+.4};g.physical17(oldPose,.08);const d=s.damage[side];assert(d.level>0);const wear=d.wear;g.physical17(oldPose,.08);assert.equal(d.wear,wear);assert.equal(s.speed,5);
  const save={};g.storeVehicleCare(s,save);const restored=g.resetState(id);g.restoreVehicleCare(restored,save);assert.equal(restored.damage[side].wear,wear);
  console.log('MAP SIGN',id,side,X,Z,d.level,d.part);$('reset17').onclick();g.updateCamera(.1)
 }
 Object.assign(s,original);s.trailerYaw=s.yaw;g.seedDemand(s,0);assert.equal(s.boardCount,0);s.emptyRun=false;g.seedDemand(s,0);assert(s.boardCount>=0);
 const tex=v.boards[1].material.map,version=tex.version;$('board17').onclick();g.updateCamera(.02);assert(tex.version>version);const fixed=tex.version;g.updateCamera(.02);assert.equal(tex.version,fixed);$('board17').onclick();
 for(const kind of ['roundabout','bridge']){let road=g.osmWorld.roads.find(r=>r[kind]&&r.len>2);assert(road);for(let i=0;i<=12;i++){s.x=road.ax+road.dx*road.len*i/12;s.z=road.az+road.dz*road.len*i/12;s.surfaceContactY=null;g.sampleVehicleSurface();g.updateCamera(.02);assert(Number.isFinite(s.y)&&Number.isFinite(s.grade))}}Object.assign(s,original);g.sampleVehicleSurface();
 if(id!=='sm11'){s.gear=1;s.manual=true;s.transmission=1;g.gear17(1);assert.equal(s.transmission,2);s.manual=false}
 s.doors.fill(false);Object.assign(s,{engine:true,battery:true,parking:false,stationManual:false,station:false,air1:9,air2:9,airReady:true,gear:1,speed:5,steer:18,pedal:1});for(let i=0;i<140;i++){g.driveStep(s,.025,new Set(['ArrowUp','KeyQ']));assert(Number.isFinite(s.speed));assert(Math.abs(s.articulation)<=.611)}
 console.log('forward',id,s.speed,s.articulation);s.speed=-3;s.gear=-1;s.pedal=.3;for(let i=0;i<160;i++)g.driveStep(s,.025,new Set());console.log('reverse',s.speed,s.articulation);assert.equal(g.busSections(s).length,id==='sm11'?1:2);
 g.updateCamera(.05);g.goMenu();assert.equal(JSON.stringify(g.career()),old);assert(!g.availableVehicle(id));console.log('PASS',id)
}
for(const id of ['urbanway','sor','crossway']){
 g.setMode('free');$('vehicle').value=id;g.startGame();g.tick(performance.now()+100);g.updateCamera(.1);g.tick(performance.now()+180);const s=g.state();assert.equal(s.vehicleId,id);check19(id);if(id==='sor'){let checked=0;g.car().bus.traverse(o=>{if(/^Static (Satin aluminium|Black painted mask)$/.test(o.name)){for(const mesh of o.children){const p=mesh.geometry.attributes.position;for(const i of mesh.geometry.index.array)assert(!(Math.abs(p.getX(i))>1.28&&p.getZ(i)<-5&&p.getY(i)>1.9));checked++}}});assert(checked>=2)}assert(g.car().rigs[-1]);assert(g.car().rigs[1]);g.goMenu();console.log('PASS modern',id)
}

for(const tag of ['left','right','through','through;right']){const m=g.signalArrowMaterial(tag);assert.equal(m.color.getHex(),0);const data=m.map.image.getContext('2d').getImageData(0,0,192,192).data;assert(data.some(v=>v>0))}
console.log('PASS arrow, recovery, mirrors, lighting, SOR and cab checks')

if(modular){assert(g.scene.getObjectByName('Imported qa-placement'));PROJECT_DATA.fleet.urbanway.testAsset='qa-asset';g.setMode('free',true);$('vehicle').value='urbanway';g.startGame();g.updateCamera(.1);assert(g.car().custom20?.visible);assert(g.car().customOriginal20.every(([o])=>!o.visible));g.goMenu();g.setMode('free');$('vehicle').value='urbanway';g.startGame();g.updateCamera(.1);assert(!g.car().custom20);g.goMenu();console.log('PASS imported asset placement and test-only vehicle substitution');const c=g.career(),old=JSON.stringify(c);PROJECT_DATA.fleet.sm11.campaign=true;assert(g.availableVehicle('sm11'));PROJECT_DATA.fleet.sor.campaign=false;g.setMode('training');assert(!g.availableVehicle('sor'));PROJECT_DATA.fleet.sor.campaign=true;assert(g.availableVehicle('sor'));const save=ProjectAPI.exportSave(c);save.career.balance=987;save.career.qualifications['11:a']={forward:true};await g.loadCareer20(new Blob([JSON.stringify(save)]));assert.equal(g.career().balance,987);assert(g.career().qualifications['11:a'].forward);await g.loadCareer20(new Blob([JSON.stringify({bogus:true})]));assert.equal(g.career().balance,987);console.log('PASS campaign toggles and career file import');}
})().catch(e=>{console.error(e);process.exitCode=1});
