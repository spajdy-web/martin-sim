// Lightweight DOM/Canvas smoke harness. No actual browser/WebGL or audio validation.
const fs=require('fs'),assert=require('node:assert/strict'),{createCanvas}=require('@napi-rs/canvas');
const root=require('node:path').resolve(__dirname,'..'),modular=process.argv.includes('--modular');
const html=fs.readFileSync(modular?root+'/game/index.html':(process.argv[2]||root+'/dist/Martin_SIM_0.10.021.html'),'utf8');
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
const chunks=modular?null:JSON.parse(scripts.at(-1)[1].match(/const OFFLINE21=([\s\S]*?);\n\(async/)[1]);
let code=modular?fs.readFileSync(root+"/src/engine/game.js","utf8"):chunks.at(-1)[1];
code=code.replace("window.martinSim={","window.__smoke={world,renderer,scene,camera,chooseMenu21,menuSections21,creditKm21,purchase21,canPurchase21,driverEyeLocal21,loadCareer20,exportCareer20,mirrorSide20,mirrorRange20,reflectCamera20,driverEye20,signalArrowMaterial,playerLights,rescue,landing18,optics:()=>bus.optics18,switchView:()=>view=view==='external'?'cockpit':'external',sampleVehicleSurface,tick,seedDemand,configFor,storeVehicleCare,restoreVehicleCare,resetState,updateCamera,goMenu,availableVehicle,gear17,physical17,driveStep,mirrors17,busSections,prepareNextTrip,resetVehicleSystems,osmWorld,scene,car:()=>vehicle,career:()=>career,setMode,startGame,showPerformanceMenu,activatePerformance,lineRoute,performanceOrigin,finishNavigation,finish,pause,settings:()=>settings,state:()=>s,cockpit:()=>cockpit,clock:()=>startSeconds+s.elapsed};window.martinSim={");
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
}else{global.location={search:''};const vm=require('node:vm');for(const [name,source] of chunks)vm.runInThisContext(name==='src/engine/game.js'?code:source,{filename:name});}assert(window.martinReady);
const g=window.__smoke;

const send=(event,code)=>eventHandlers[event].forEach(fn=>fn({code,preventDefault(){},stopPropagation(){}}));
const original=JSON.stringify(g.career());g.settings().sound=false;
for(const id of ['urbanway','sor','crossway','sm11','ik08','ik10']){
 g.chooseMenu21('free');$('vehicle').value=id;$('vehicle').onchange();g.startGame();
 g.updateCamera(.2);g.tick(performance.now()+20);
 const s=g.state(),v=g.car();assert.equal(s.vehicleId,id);assert.equal(Object.keys(v.rigs).length,2);
 if(id==='urbanway'){assert(v.urbanR4);assert(!v.asset.root.getObjectByName('10_Mirrors').visible);assert(g.cockpit().worldMount.parent===v.asset.cab);assert.equal(v.asset.control.doors.length,3);s.doors[0]=true;g.updateCamera(.5);assert(v.asset.control.doors[0][0].pivot.rotation.y!==0)}
 for(const aspect of [4/3,16/9,9/16]){
  g.camera.aspect=aspect;g.updateCamera(2);g.camera.updateMatrixWorld(true);
  const defaultProjections=[-1,1].map(side=>v.rigs[side].face.getWorldPosition(new THREE.Vector3()).project(g.camera));console.log('DEFAULT',id,aspect,defaultProjections.map(p=>p.toArray().map(x=>x.toFixed(2))));if(aspect>1)for(const p of defaultProjections)assert(Math.abs(p.x)<.95&&Math.abs(p.y)<.9,id+' mirror excluded from default view '+p.toArray());
  for(const side of [-1,1]){
   const rig=v.rigs[side],two=side===-1?'Digit3':'Digit4';
   send('keydown',two);g.updateCamera(1);g.camera.updateMatrixWorld(true);const p=rig.face.getWorldPosition(new THREE.Vector3()).project(g.camera);
   assert(Math.abs(p.x)<.04&&Math.abs(p.y)<.08,id+' focus '+p.toArray());send('keyup',two);g.updateCamera(1);
   const eye=g.driverEye20(s,v.bus),m=g.cockpit().mirrors.find(q=>q.side===side);
   assert(g.reflectCamera20(m.camera,rig,eye,g.mirrorRange20('normal')));
   const center=rig.face.getWorldPosition(new THREE.Vector3()),n=new THREE.Vector3(0,0,1).applyQuaternion(rig.face.getWorldQuaternion(new THREE.Quaternion()));
   const incident=center.clone().sub(eye).normalize(),out=incident.reflect(n),local=out.applyQuaternion(v.bus.getWorldQuaternion(new THREE.Quaternion()).invert());
   assert(local.z>.96,id+' reflection rear direction '+local.toArray());
   m.camera.updateMatrixWorld(true);
   const flank=[];for(let z of [0,configFor(s).rear*.6,configFor(s).rear-.2]){const q=v.bus.localToWorld(new THREE.Vector3(side*1.24,1.8,z)).project(m.camera);flank.push(q.x.toFixed(2));}
   if(aspect===4/3){
    // Occlusion from the actual driver position to glass, excluding the rig itself.
    const delta=center.clone().sub(eye);const rc=new THREE.Raycaster(eye,delta.clone().normalize(),.03,delta.length()-.05);
    const obj=v.historic||v.urbanR4?v.bus:g.cockpit().cab;
    const hits=rc.intersectObject(obj,true).filter(h=>{let o=h.object;while(o){if(!o.visible||o===rig.base)return false;o=o.parent}const m=h.object.material;return !m.transparent&&m.opacity!==0});
    assert.equal(hits.length,0,id+' occluded');assert(Math.abs(+flank.at(-1))<.96,id+' own flank out of mirror '+flank);console.log('SIGHT',id,side,'clear, flank NDCS',flank);
   }

   console.log('MIRROR',id,aspect,side,local.toArray().map(x=>x.toFixed(3)));
  }
 }
 const mock={n:0,getRenderTarget(){},setRenderTarget(){},clear(){},render(){this.n++}};
 g.cockpit().renderMirrors(mock,g.scene,v.bus,s,0,'normal');assert.equal(mock.n,2);
 for(const side of [-1,1]){const rig=v.rigs[side],d=s.damage[side];strike17(d,5,0,2);g.updateCamera(.1);assert(d.level>=1&&rig.loose.visible);strike17(d,30,0,2);g.updateCamera(.1);assert.equal(d.level,4);assert(!rig.loose.visible);const count=mock.n;g.cockpit().renderMirrors(mock,g.scene,v.bus,s,0,'normal');assert.equal(mock.n,count+1);s.damage[side]=newDamage17()[side];g.updateCamera(.1);}
 if(id==='sm11'||id.startsWith('ik')){assert(v.historic);assert.equal(s.doors.length,id==='sm11'?3:id==='ik08'?4:2);}
 g.goMenu();assert.equal(JSON.stringify(g.career()),original);
 console.log('PASS vehicle',id);
}
g.chooseMenu21('training');assert(g.availableVehicle('sm11'));assert(!g.availableVehicle('urbanway'));assert(!g.canPurchase21(g.career(),'ik08'));
const c=g.career();for(const missing of ['balance','km','carried']){const trial=structuredClone(c);Object.assign(trial,{balance:10000,km:200,carried:1000});trial[missing]=0;assert(!canPurchase21(trial,'ik08'),missing+' gating');}c.balance=10000;c.km=200;c.carried=1000;assert(g.purchase21(c,'ik08'));assert(g.availableVehicle('ik08'));assert(!g.purchase21(c,'ik08'));assert.equal(c.km,200);assert.equal(c.carried,1000);
console.log('PASS campaign three-way unlock and ownership');
g.chooseMenu21('line');$('vehicle').value='crossway';g.startGame();assert.equal(g.state().vehicleId,'crossway');const old=g.state();old.fuel=44;old.battery=true;old.engine=true;g.showPerformanceMenu();$('pcJourney').value='Presun';$('pcFree').onclick();assert.equal(g.state(),old);assert.equal(old.fuel,44);assert(old.engine);g.goMenu();console.log('PASS onboard same-vehicle transition');
for(const [id,era] of [['sm11',0],['ik08',1],['ik10',1],['crossway',2],['urbanway',3],['sor',3]])for(let u of [.1,.9])assert.equal(fleetEra21(weightedBusType(u,id)),era);
console.log('PASS AI era rules');assert.equal(g.mirrorRange20('reduced'),g.mirrorRange20('normal')/2);
await g.loadCareer20(new Blob([JSON.stringify(ProjectAPI.exportSave(c))]));assert(g.career().owned.ik08);assert.equal(g.career().km,200);console.log('PASS portable career');
})().catch(e=>{console.error(e);process.exitCode=1});
