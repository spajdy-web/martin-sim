const $=id=>document.getElementById(id);
let world=$('world'),renderer,renderMode='webgl';
function useFallback(){if(renderMode==='canvas')return;renderMode='canvas';const replace=document.createElement('canvas');replace.id='world';replace.setAttribute('aria-label','Zjednodušená 3D jazdná scéna');world.replaceWith(replace);world=replace;renderer=makeFallbackRenderer(world);renderer.setSize(innerWidth,innerHeight,false);document.documentElement.dataset.renderer='canvas';}
try {renderer=new THREE.WebGLRenderer({canvas:world,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.setSize(innerWidth,innerHeight,false);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;document.documentElement.dataset.renderer='webgl';world.addEventListener('webglcontextlost',event=>{event.preventDefault();try{useFallback();}catch(e){window.martinStartupError(e);}});} catch(err){try{useFallback();}catch(e){window.martinStartupError(e);throw e;}}
const scene=new THREE.Scene();scene.background=new THREE.Color(0xc5dce2);scene.fog=new THREE.FogExp2(0xc5dce2,.00020);
const camera=new THREE.PerspectiveCamera(67,innerWidth/innerHeight,.18,23500);
const skyLight=new THREE.HemisphereLight(0xe4f0ff,0x89916b,2.1);scene.add(skyLight);let sun=new THREE.DirectionalLight(0xffefd4,2.3);sun.position.set(-180,260,-110);scene.add(sun);
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const material=(c,opts={})=>new THREE.MeshStandardMaterial({color:c,roughness:.88,...opts});
const flat=(c,opts={})=>new THREE.MeshBasicMaterial({color:c,...opts});
// Actual OSM road network and both coordinate-preserving route directions.
const osmWorld=buildMapWorld(MARTIN_DATA,scene);
const DEPOT={x:-812,z:-860,radius:24,name:'Podháj – servisné stanovište'};
function depotNear(){return Math.hypot(s.x-DEPOT.x,s.z-DEPOT.z)<DEPOT.radius;}

const catalog=routeCatalog(MARTIN_DATA),catalogById=new Map(catalog.map(v=>[v.id,v])),lineCache=new Map();
function lineRoute(id,dir='forward'){const v=catalogById.get(id)||catalogById.get('10'),r=v.ids[dir==='reverse'&&v.ids.length>1?1:0],key=r+(v.short?':short':'');if(!lineCache.has(key))lineCache.set(key,makeLineRoute(MARTIN_DATA,r,v.short));return lineCache.get(key);}
let route=lineRoute('10'),TOTAL=route.length,STOPS=route.stops;
const trialTarget=STOPS[0].p,LEAD=60;
const FLEET=[{id:'urbanway',name:'Iveco UrbanWay CNG',price:0,ready:true},{id:'man',name:'MAN Lion’s City U CNG',price:1500},{id:'sor',name:'SOR NSG 12',price:2500,ready:true,test:true},{id:'karosa',name:'Karosa B 732/1',price:4000},{id:'c744',name:'Karosa C 744',price:5000},{id:'crossway',name:'Irisbus Crossway LE 12M',price:3000,ready:true,test:true},{id:'sorc105',name:'SOR C 10,5',price:2200}];
const TICKETS=[{name:'Jednorazový',price:1},{name:'Zľavnený',price:.5},{name:'Denný',price:3},{name:'Mesačný',price:25}];
let departureWatch=null,ticketQueue=[],ticketStop=-1,navFree=false,sessionCareer=true,pendingPerformance=null,lastResultHTML=null;
function setRoute(r){route=r;TOTAL=r.length;STOPS=r.stops;buildRouteGuides();}
const originalTrial=()=>makeNavigationRoute(MARTIN_DATA,[DEPOT.x,DEPOT.z],trialTarget,'DPMM');
const at=v=>route.at(v);
function nearest(x,z){return route.project(x,z,typeof projection==='undefined'?null:projection.s);}
function atOffset(p,o,along=0){return {x:p.x+p.rx*o+p.tx*along,z:p.z+p.rz*o+p.tz*along};}
function orient(p){return Math.atan2(-p.tx,-p.tz);}
const routeRibbon=new THREE.Group(),markerMats=[],markerMeshes=[];scene.add(routeRibbon);
const laneOffset=p=>routeLaneOffset(route,p,osmWorld);
function buildRouteGuides(){
 for(const mesh of [...routeRibbon.children]){mesh.geometry?.dispose();mesh.material?.dispose();routeRibbon.remove(mesh);}markerMats.length=markerMeshes.length=0;
 let guidePos=[];
 const point=(d,o)=>{const p=routeGuidePoint(route,d,osmWorld),a=routeGuidePoint(route,d-1,osmWorld),b=routeGuidePoint(route,d+1,osmWorld),dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1,x=p.x-dz/l*o,z=p.z+dx/l*o;return [x,osmWorld.surfaceAt(x,z,null,p.way)+.115,z];};
 for(let d=STOPS[0].s+5;d<STOPS.at(-1).s;d+=8){const end=Math.min(TOTAL,d+3.6);
  for(let v=d;v<end-.02;){const next=Math.min(end,v+.75);
   const A=point(v,-.075),B=point(v,.075),C=point(next,.075),D=point(next,-.075);guidePos.push(...A,...B,...C,...A,...C,...D);v=next;}
 }
 const guideG=new THREE.BufferGeometry();guideG.setAttribute('position',new THREE.Float32BufferAttribute(guidePos,3));routeRibbon.add(new THREE.Mesh(guideG,flat(0x54bd75,{side:THREE.DoubleSide,transparent:true,opacity:.85,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3})));

}
const routeOption=()=>$('line').value||'10';
const lineLabel=()=>route.nav?'X':route.line;
const routeDemandCache=new WeakMap();
function routeDemand(){let weights=routeDemandCache.get(route);if(!weights){weights=route.stops.map(st=>{const p=route.at(st.s);return osmWorld.passengerWeight({id:st.id,name:st.name,p:[p.x,p.z]});});routeDemandCache.set(route,weights);}return {weight:weights[s.next]||1,weights,sequence:s.next};}
let freeSequence=0;
function seedFree(near){seedDemand(s,Math.abs(Number(near.id))%100000,false,{weight:near.weight||1,sequence:freeSequence++});}
function chooseRoute(){if(mode==='trial'){if(!route.nav||route.name!=='DPMM')setRoute(originalTrial());return;}if(mode==='deadhead')return;const r=lineRoute(routeOption(),$('direction').value);if(route!==r)setRoute(r);}

buildRouteGuides();
function meshBox(parent,w,h,d,x,y,z,mat){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);parent.add(m);return m;}
function buildDepot(){const g=new THREE.Group(),y=osmWorld.heightAt(DEPOT.x+6,DEPOT.z),concrete=material(0x9ca49a),green=material(0x25824f),gray=material(0x3f4b48),cream=material(0xefeee0);
 g.position.set(DEPOT.x+8.0,y,DEPOT.z);meshBox(g,4.6,.12,11,0,.03,0,concrete);
 for(const z of [-2.4,2.4]){meshBox(g,.84,1.48,.63,0,.8,z,cream);meshBox(g,.87,.27,.68,0,1.42,z,z<0?green:gray);meshBox(g,.49,.33,.02,0,1.1,z+.33,gray);meshBox(g,.12,.58,.13,.52,.86,z,gray);
  const c=textCanvas(256,96,z<0?'CNG':'NAFTA',{size:52,bg:z<0?'#25824f':'#3f4b48',color:'#ffffff'}),m=new THREE.Mesh(new THREE.PlaneGeometry(.72,.28),canvasMaterial(c));m.position.set(0,1.44,z+.35);g.add(m);}
 for(const z of [-4,4])meshBox(g,.17,4.7,.17,0,2.35,z,gray);meshBox(g,5.6,.20,11.4,0,4.80,0,green);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(3.35,.76),canvasMaterial(textCanvas(512,120,'PODHÁJ · SERVIS',{size:48,bg:'#f0f3e8',color:'#235d40'})));m.position.set(0,4.31,5.75);g.add(m);scene.add(g);}
buildDepot();
// Standalone parking/depot scenery is kept when streaming moves to another tile.
function makeLabel(text,color='#216747',size=28){const c=document.createElement('canvas');c.width=512;c.height=128;let ctx=c.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,512,128);ctx.fillStyle=color;ctx.fillRect(0,0,512,15);ctx.font=`bold ${size}px Arial`;ctx.fillStyle='#234333';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,67,485);let t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide});}
const vehicles={urbanway:makeUrbanway(true),ikarus:makeIkarus(),sor:makeSOR(0,true)};
// Painted bus bays on the concrete apron, independent of generic car parking stripes.
const depotMarks=new THREE.Group();for(const [x,z,len] of [[-787,-853,14],[-797,-836,19],[-787,-877,14],[-797,-882,14]]){
 for(const dx of [-1.85,1.85]){const xx=x+dx,yy=osmWorld.heightAt(xx,z)+.03;meshBox(depotMarks,.10,.018,len,xx,yy,z,flat(0xecebdd));}
 meshBox(depotMarks,3.8,.018,.10,x,osmWorld.heightAt(x,z+len/2)+.03,z+len/2,flat(0xecebdd));
}scene.add(depotMarks);
const parkedBuses=[];
for(const [id,x,z,yaw] of [['urbanway',-787,-850,-.25],['ikarus',-798,-834,-.25]]){const model=id==='urbanway'?makeUrbanway():makeIkarus(),state=resetState(id);Object.assign(state,{x,z,y:osmWorld.heightAt(x,z),yaw,trailerYaw:yaw});model.update(state,0,'VOZOVŇA');scene.add(model.bus);parkedBuses.push({id,x,z,yaw});}
let vehicle=vehicles.urbanway,bus=vehicle.bus;for(const v of Object.values(vehicles)){v.bus.visible=v===vehicle;scene.add(v.bus);}
function selectVehicle(id){if(BUS_CONFIG[id]?.historical&&!vehicles[id]){vehicles[id]=makeHistoric17(id);scene.add(vehicles[id].bus)}if(id==='crossway'&&!vehicles.crossway){vehicles.crossway=makeCrossway(0,true);scene.add(vehicles.crossway.bus);cockpits.crossway=buildCabin(false,false,true);cabinScene.add(cockpits.crossway.cab);}vehicle=vehicles[id]||vehicles.urbanway;bus=vehicle.bus;for(const v of Object.values(vehicles))v.bus.visible=v===vehicle;for(const c of Object.values(cockpits))c.cab.visible=false;cockpit=id==='crossway'?cockpits.crossway:id==='sor'?cockpits.sor:id==='urbanway'?cockpits.urban:cockpits.generic;cab=cockpit.cab;dashCanvas=cockpit.dashCanvas;pcCanvas=cockpit.pcCanvas;positionDashboard();}
const customWorld20=[];
function setupImported20(){
 if(typeof PROJECT_DATA==='undefined'||typeof PROJECT_MODELS==='undefined')return;
 for(const p of PROJECT_DATA.placements){const a=PROJECT_MODELS.get(p.asset);if(!a)continue;const o=a.root.clone(true);o.position.set(p.x,osmWorld.heightAt(p.x,p.z)-.27,p.z);o.rotation.y=p.rotation*Math.PI/180;o.scale.setScalar(p.scale);o.name='Imported '+p.id;scene.add(o);customWorld20.push(o)}
}
setupImported20();
function importedVehicle20(){
 if(typeof PROJECT_DATA==='undefined'||typeof PROJECT_MODELS==='undefined')return;
 const id=s.vehicleId,entry=PROJECT_DATA.fleet[id],model=entry?.testAsset&&PROJECT_MODELS.get(entry.testAsset);
 if(vehicle.custom20){vehicle.custom20.removeFromParent();vehicle.custom20=null;for(const [o,old] of vehicle.customOriginal20||[])o.visible=old}
 if(!test17||!model||configFor(s).articulated)return;
 const root=model.root.clone(true),box=model.box;
 // Keep simulator-owned physical mirrors; named exterior mirrors from imported static shells are suppressed.
 root.traverse(o=>{if(/(^|[_ -])(mirror|zrkadlo|spatne.zrkadlo)([_ -]|$)/i.test(o.name))o.visible=false});
 // Blender vehicle export: +Y up, -Z forward, metres. Align rear axle origin by known chassis extents.
 const wrap=new THREE.Group();root.position.set(-(box.min.x+box.max.x)/2,-box.min.y,-configFor(s).front-box.min.z);wrap.add(root);
 vehicle.customOriginal20=bus.children.filter(o=>!Object.values(vehicle.rigs||{}).some(r=>r.base===o)).map(o=>[o,o.visible]);
 bus.add(wrap);vehicle.custom20=wrap;
}
const busAudio=makeBusAudio();
window.addEventListener('pointerdown',()=>{if(playing&&settings.sound&&(busAudio.status().state!=='running'||busAudio.status().backend==='HTML Audio'))busAudio.kick(s,true);},{passive:true});
window.addEventListener('keydown',()=>{if(playing&&settings.sound&&(busAudio.status().state!=='running'||busAudio.status().backend==='HTML Audio'))busAudio.kick(s,true);},{passive:true});
const cockpits={generic:buildCabin(),sor:buildCabin(true),urban:buildCabin(false,true)};let cockpit=cockpits.urban,cab=cockpit.cab,dashCanvas=cockpit.dashCanvas,pcCanvas=cockpit.pcCanvas;for(const c of Object.values(cockpits)){c.cab.visible=false;}const playerLights=buildPlayerLights(scene);let worldFX=null,fxThrottled=false,fxLow=0,fxHigh=0,adaptiveScale=1;function effectsActive(){return settings.effects!==false;}
const weatherSky=makeWeatherSky();scene.add(weatherSky.mesh);
const daySky=new THREE.Color(0xc5dce2),nightSky=new THREE.Color(0x15243e),duskSky=new THREE.Color(0xd99e78),daySun=new THREE.Color(0xffefd4),nightSun=new THREE.Color(0x91a9ed),tmpSky=new THREE.Color();
function updateDaylight(seconds){localDaylight=dayNightFactors(seconds);localGlowEnabled=effectsActive();const d=localDaylight,twilight=4*d*(1-d);tmpSky.copy(nightSky).lerp(daySky,d).lerp(duskSky,twilight*.28);scene.background.copy(tmpSky);scene.fog.color.copy(tmpSky);scene.fog.density=.00020+(1-d)*.00014;skyLight.intensity=.32+d*1.78;sun.intensity=.12+d*2.18;sun.color.copy(nightSun).lerp(daySun,d);sun.position.set(-180,45+215*d,-110);osmWorld.setDaylight(d);for(const mat of localGlowMaterials.values())mat.opacity=.54+(1-d)*.35;}function renderWorld(){weatherSky.mesh.visible=renderMode==='webgl';weatherSky.update(camera,localDaylight,s.tripSeed||0);if(renderMode==='webgl'&&effectsActive()&&settings.quality==='high'){try{worldFX??=makeWorldFX(renderer);worldFX.render(scene,camera,settings.quality);return;}catch(e){console.warn('FX disabled:',e);worldFX=null;settings.quality='auto';}}renderer.render(scene,camera);}
const cabinScene=new THREE.Scene(),cabAmbient=new THREE.HemisphereLight(0xe4e9e9,0x67665b,2.1);cabinScene.add(cabAmbient);const cabSun=new THREE.DirectionalLight(0xffefd7,1.3);cabSun.position.set(-2,5,-2);cabinScene.add(cabSun);for(const c of Object.values(cockpits))cabinScene.add(c.cab);
const ambientTraffic=buildTraffic(osmWorld,scene);
const busTraffic=buildBusTraffic(osmWorld,scene,catalog,lineRoute);
const railTraffic=buildRailTraffic(osmWorld,scene,MARTIN_DATA);
function positionDashboard(){cockpit.layout(camera.aspect,touchEnabled);}
let lastDoorAlarm=0,lastBlockNotice=-100;
let glance=0,glancePitch=0,glanceZoom=67,lastStreet=null,freeStop=null,freeDwell=0,freeServed=null,contactCooldown=0,lastPCInfo={visible:true};
let s=resetState(),mode='training',playing=false,paused=false,view='cockpit',qUsed=false,aUsed=false,held=new Set(),projection=at(0),frameId=0,tickAt=0,elapsedFrame=0,hudAt=0,instrUntil=0,coachStage=0,lastCoach='',lastCoachAt=-100,flashAt=0,startSeconds=8*3600,stopHinted=-1,nearTimer=0,wrongTimer=0,offTimer=0,speedTimer=0,penaltyCooldown={comfort:0,rules:0,safety:0,turn:0,offroad:0,collision:0},boardedIdx=-1;let settings={route:true,quality:'auto',effects:true,renderDistance:0,mirrors:'normal',traffic:true,sound:true,hints:false}; let hazardBeforeChord=false;let touchEnabled=matchMedia('(pointer:coarse)').matches;
try{settings={...settings,...JSON.parse(localStorage.getItem('martin.settings')||'{}')};}catch(e){}
if(typeof settings.mirrors==='boolean')settings.mirrors=settings.mirrors?'normal':'off';if(!['normal','reduced','off'].includes(settings.mirrors))settings.mirrors='normal';if(!settings.mirrorPrefs20){if(settings.mirrors==='off')settings.mirrors='normal';settings.mirrorPrefs20=true;}delete settings.voice;if(settings.audioVersion!==8){settings.sound=true;settings.audioVersion=8;}
let career=newCareer(),storageAvailable=true,tripId='',tripDirection='forward',orbitAz=.29,orbitPitch=.30,orbitDistance=20;
try{career=normalizeCareer(JSON.parse(localStorage.getItem('martin.career.v09')||localStorage.getItem('martin.career.v05')||'null'));}catch(e){storageAvailable=false;}
function persistCare(){if(sessionCareer&&playing){storeVehicleCare(s,career);persistCareer();}}
function persistCareer(){if(saved17)return;try{localStorage.setItem('martin.career.v09',JSON.stringify(career));}catch(e){storageAvailable=false;}}
const euro=n=>Number(n).toFixed(2).replace('.',',')+' €';
function qualification(id=routeOption()){return id==='10'?career:(career.qualifications[id]||{forward:false,reverse:false});}
function completeLine(id=routeOption()){const q=qualification(id),v=catalogById.get(id);return q.forward&&(v?.ids.length===1||q.reverse);}
function canDriveLine(){return career.trialPassed&&!career.failed&&completeLine();}
function allQualified(){return catalog.every(v=>completeLine(v.id));}
function availableVehicle(id){
 if(!BUS_CONFIG[id]||id==='ikarus')return false;
 if(test17||mode==='free'&&!BUS_CONFIG[id].historical)return true;
 return typeof PROJECT_DATA==='undefined'?(!BUS_CONFIG[id].historical):PROJECT_DATA.fleet[id]?.campaign===true;
}
function setupLineOptions(){$('line').innerHTML=catalog.map(v=>'<option value="'+v.id+'">'+v.label+'</option>').join('');$('line').value='10';}
setupLineOptions();
function updateMenuCareer(){
 const v=catalogById.get(routeOption())||catalog[0],q=qualification(v.id),single=v.ids.length===1,trainingAllowed=career.trialPassed&&(v.id==='10'||completeLine('10'));
 const old=$('direction').value||'forward';$('direction').innerHTML=v.ids.map((id,i)=>{const a=lineRoute(v.id,i?'reverse':'forward'),mark=i?q.reverse:q.forward;return '<option value="'+(i?'reverse':'forward')+'">'+escHtml(a.stops[0].name+' → '+a.stops.at(-1).name)+(single?' · okruh / spoj':'')+(mark?' ✓':'')+(a.inferred?' · odhad':'')+'</option>';}).join('');$('direction').value=single?'forward':old;
 const options=$('vehicle').options;for(const opt of Array.from(options)){opt.disabled=!availableVehicle(opt.value);}
 if(!availableVehicle($('vehicle').value))$('vehicle').value=Array.from(options).find(o=>!o.disabled)?.value||'';
 const id=$('vehicle').value,cfg=BUS_CONFIG[id]||BUS_CONFIG.urbanway,care=normalizeVehicleCare(id,career.fleet?.[id]);$('fleetStatus').textContent=cfg.fuelType+': '+Math.round(care.fuel/cfg.tank*100)+' % · stav '+Math.round(care.condition)+' %';
 $('wallet').textContent=euro(career.balance);
 const count=catalog.filter(v=>completeLine(v.id)).length;$('savedProgress').textContent=career.failed?'KARIÉRA SKONČILA · začni novú hru':!career.trialPassed?'Najprv absolvuj skúšobnú jazdu Podháj → DPMM.':('Kvalifikácia '+count+'/'+catalog.length+' variantov · '+(q.forward?'✓':'○')+(single?'':(q.reverse?' ✓':' ○'))+(completeLine(v.id)?' · samostatná jazda':'')+(!trainingAllowed?' · najprv linka 10':'')+(!storageAvailable?' · len počas relácie':''));
 $('lineMode').disabled=!canDriveLine();$('lineMode').title=canDriveLine()?'':'Najprv absolvuj zácvik variantu.';
 $('start').disabled=!availableVehicle($('vehicle').value)||mode!=='free'&&career.failed||mode==='line'&&!canDriveLine()||mode==='training'&&!trainingAllowed;
}
function exportCareer20(){
 if(sessionCareer&&playing)persistCare();
 const data=typeof ProjectAPI==='undefined'?{format:'martin-sim-career',version:1,savedAt:new Date().toISOString(),career:structuredClone(saved17||career)}:ProjectAPI.exportSave(saved17||career);
 const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download='Martin_SIM_kariera_'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),2000);
 if(playing)tell('Kariéra uložená do súboru.',true);
}
async function loadCareer20(file){
 if(!file)return;
 try{
  if(file.size>2e6)throw Error('Súbor kariéry je príliš veľký.');
  const raw=JSON.parse(await file.text());
  const c=typeof ProjectAPI==='undefined'?(raw.format==='martin-sim-career'&&raw.version===1&&Number.isFinite(raw.career?.balance)&&typeof raw.career.trialPassed==='boolean'?raw.career:null):ProjectAPI.readSave(raw);
  if(!c)throw Error('Neplatná kariéra.');
  const next=normalizeCareer(c);
  if(!confirm('Nahrať kariéru zo súboru? Aktuálny uložený postup sa nahradí.'))return;
  if(playing)goMenu();saved17=null;career=next;persistCareer();setMode('free');updateMenuCareer();$('bootStatus').textContent='Kariéra načítaná.';
 }catch(e){$('bootStatus').textContent='Načítanie zlyhalo: '+e.message;}
}
function resetCareer(){if(!confirm('Naozaj začať celú kariéru odznova? Všetky kvalifikácie a nákupy sa stratia.'))return;career=newCareer();persistCareer();playing=false;paused=false;$('dialog').classList.add('hidden');$('hud').classList.add('hidden');$('menu').classList.remove('hidden');$('line').value='10';$('vehicle').value='urbanway';setMode('training');}
function showFleet(){modal('<h2>Vozový park</h2><p>Zostatok '+euro(career.balance)+' · ďalšie modely pribudnú v budúcnosti.</p>'+FLEET.map(v=>'<div class="settings-row"><div><b>'+escHtml(v.name)+'</b><br><small>'+(v.test?'Bezplatný test · budúca cena '+euro(v.price):!v.ready?'Pripravovaný model · plán '+euro(v.price):career.owned[v.id]?'Vlastnený':euro(v.price)+' · všetky zácviky')+'</small></div>'+(v.id==='ikarus'&&!career.owned.ikarus?'<button id="buyIkarus" class="secondary"'+(!allQualified()||career.balance<v.price||career.failed?' disabled':'')+'>Kúpiť</button>':'')+'</div>').join('')+'<button id="fleetClose">Späť</button>');$('fleetClose').onclick=closeModal;const buy=$('buyIkarus');if(buy)buy.onclick=()=>{if(!allQualified()||career.balance<6000||career.failed)return;career.balance-=6000;career.owned.ikarus=true;persistCareer();updateMenuCareer();showFleet();};}
const escHtml=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function saveSettings(){try{localStorage.setItem('martin.settings',JSON.stringify(settings));}catch(e){}routeRibbon.visible=settings.route&&['line','training','trial','deadhead'].includes(mode);renderer.setPixelRatio(settings.quality==='low'?.75:Math.min(devicePixelRatio||1,settings.quality==='high'?1.5:1.15)*(settings.quality==='auto'?adaptiveScale:1));renderer.setSize(innerWidth,innerHeight,false);}
function sampleVehicleSurface(dt=0){
 const c=configFor(s),fx=Math.sin(s.yaw),fz=-Math.cos(s.yaw),rx=Math.cos(s.yaw),rz=Math.sin(s.yaw);
 const at=(x,z)=>osmWorld.heightAt(x,z,s.surfaceContactY??s.y),contact=(long,side)=>at(s.x+fx*long+rx*side,s.z+fz*long+rz*side);
 const rl=contact(0,-1.03),rr=contact(0,1.03),fl=contact(c.wheelbase,-1.03),fr=contact(c.wheelbase,1.03);
 const base=(rl+rr)/2,grade=clamp(((fl+fr)/2-base)/c.wheelbase,-.24,.24),roll=clamp(((rr+fr)-(rl+fl))/4.12,-.20,.20),blend=dt>0?1-Math.exp(-dt*7):1;
 s.y=dt>0?(s.y+(base-s.y)*(1-Math.exp(-dt*12))):base;s.surfaceContactY=base;s.grade=(s.grade||0)+(grade-(s.grade||0))*blend;s.roll=(s.roll||0)+(roll-(s.roll||0))*blend;
 if(c.articulated){const p=trailerPose(s),tx=Math.cos(p.yaw),tz=Math.sin(p.yaw),l=at(p.axleX-tx*1.03,p.axleZ-tz*1.03),r=at(p.axleX+tx*1.03,p.axleZ+tz*1.03),hitchY=s.y-s.grade*c.hitch;
  const tg=clamp((hitchY-(l+r)/2)/c.trailerAxle,-.24,.24),tr=clamp((r-l)/2.06,-.2,.2);
  s.trailerGrade=(s.trailerGrade||0)+(tg-(s.trailerGrade||0))*blend;s.trailerRoll=(s.trailerRoll||0)+(tr-(s.trailerRoll||0))*blend;
 }
}
function setStartPose(){
 let location=$('spawnLocation')?.value||'Dopravný podnik mesta Martin';
 if(mode==='trial'||mode==='depot'||mode==='free'&&location==='Vozovňa Podháj – servis'){s.x=DEPOT.x;s.z=DEPOT.z;s.yaw=.13;}else if(mode==='free'){const p=osmWorld.spawn(location);s.x=p.x;s.z=p.z;s.yaw=p.yaw;}
 else{const p=at(STOPS[0].s),o=laneOffset(p),back=configFor(s).front+.8;s.x=p.x+p.rx*o-p.tx*back;s.z=p.z+p.rz*o-p.tz*back;s.yaw=Math.atan2(p.tx,-p.tz);}
 s.trailerYaw=s.yaw;s.articulation=0;projection=route.project(s.x,s.z,0);s.y=osmWorld.heightAt(s.x,s.z);s.surfaceContactY=s.y;sampleVehicleSurface();bus.position.set(s.x,s.y,s.z);bus.rotation.y=-s.yaw;
 if(renderMode==='webgl')osmWorld.stream(s.x,s.z,settings.quality==='low',+settings.renderDistance||0,true,s.yaw,settings.quality,{budget:60});
}
setStartPose();
function updateSaved(){updateMenuCareer();}
updateSaved();
function tell(text,force=false){if(mode!=='training'&&mode!=='trial'&&!force)return;if(text===lastCoach&&s.elapsed-lastCoachAt<15)return;lastCoach=text;lastCoachAt=s.elapsed;$('instructorText').textContent=text;$('instructor').classList.remove('hidden');instrUntil=performance.now()+Math.max(5500,Math.min(12000,text.length*70));}
function bad(key,amount,text){s.scores[key]=clamp(s.scores[key]-amount,0,100);s.events.push({time:Math.round(s.elapsed),type:key,text});tell(text);}
const roaming=()=>['free','depot','trial','deadhead'].includes(mode);
function setMode(m,testing=false){
 test17=testing;
 
 if(!test17&&m==='line'&&!canDriveLine())return;if(m==='training'&&!career.trialPassed)m='trial';if(m==='training'&&!completeLine('10'))$('line').value='10';
 mode=m;routeRibbon.visible=settings.route&&['line','training','trial','deadhead'].includes(mode);$('direction').disabled=roaming();
 $('line').disabled=roaming();if(m==='training')$('direction').value=qualification().forward&&!qualification().reverse?'reverse':'forward';
 $('spawnField').classList.toggle('hidden',m!=='free');document.querySelectorAll('.mode').forEach(b=>b.classList.toggle('active',b.dataset.mode===(m==='trial'?'training':m)));
 if(m==='trial'){$('modeInfo').innerHTML='<b>Skúšobná jazda</b><br>Podháj → DPMM. Inštruktor posúdi bezpečnosť, predpisy a komfort. Odmena 150 €.';$('start').innerHTML='Začať skúšobnú jazdu <span>→</span>';}else if(m==='training'){$('modeInfo').innerHTML='<b>Linka '+lineLabel()+' · Zácvik</b><br>Absolvuj oba smery a odomkni samostatné jazdy.';$('start').innerHTML='Začať zácvik <span>→</span>';}
 else if(m==='line'){$('modeInfo').innerHTML='<b>Linka '+lineLabel()+'</b><br>Odjazdi spoj bez inštruktora a zarábaj.';$('start').innerHTML='Začať jazdu <span>→</span>';}
 else if(m==='depot'){$('modeInfo').innerHTML='<b>Vozovňa Podháj</b><br>Údržba kariérneho vozidla za herné peniaze.';$('start').innerHTML='Vstúpiť do vozovne <span>→</span>';}else{$('modeInfo').innerHTML='<b>Voľná jazda</b><br>Testovanie dostupných autobusov bez zásahu do kariéry.';$('start').innerHTML='Voľná jazda <span>→</span>';}
 updateMenuCareer();if(!playing&&availableVehicle($('vehicle').value)){selectVehicle($('vehicle').value);s=resetState($('vehicle').value)}chooseRoute();setStartPose();menu17();
}
document.querySelectorAll('.mode').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
function startGame(continuing=false){continuing=continuing===true;if(!test17&&(mode!=='free'&&career.failed||mode==='line'&&!canDriveLine()||mode==='training'&&(!career.trialPassed||routeOption()!=='10'&&!completeLine('10'))))return;if(!availableVehicle($('vehicle').value))return;busAudio.init();const prevClock=startSeconds+s.elapsed,old=s;if(playing&&!continuing)persistCare();sessionCareer=!test17&&mode!=='free';if(test17&&!saved17){saved17=career;career=structuredClone(career)}pendingPerformance=null;lastResultHTML=null;selectVehicle($('vehicle').value);s=continuing?prepareNextTrip(old):resetState($('vehicle').value);if(!continuing&&sessionCareer)restoreVehicleCare(s,career);importedVehicle20();
 if(!continuing){s.paint17=test17?+$('paint17').value:0;s.emptyRun=test17&&$('empty17').checked;s.manual=test17&&s.vehicleId.startsWith('ik')&&!$('assist17').checked;s.damage??=newDamage17();showBoards17=debug17=false;lod17=0;$('lod17').value='0'}
 $('tool17').classList.toggle('hidden',!test17);for(let i=0;i<4;i++)$('door17'+i).disabled=i>=s.doors.length;
 lastDoorAlarm=s.doorAlarmSeq;lastDoorFault=s.doorFaultSeq;lastBlockNotice=-100;lastStaticContact=-100;tripDirection=$('direction').value;tripId=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);orbitAz=.29;orbitPitch=.30;orbitDistance=configFor(s).articulated?25:20;s.fareRate=mode==='training'?.5:1;departureWatch=null;ticketQueue=[];ticketStop=-1;s.tripSeed=Math.floor(Math.random()*4294967295);chooseRoute();osmWorld.setRunSeed(s.tripSeed);setStartPose();ambientTraffic.reset(s,s.tripSeed);glance=0;freeStop=null;freeDwell=0;freeServed=null;freeSequence=0;contactCooldown=0;playing=true;paused=false;view='cockpit';qUsed=aUsed=false;held.clear();touchHeld.clear();coachStage=0;lastCoach='';lastCoachAt=-100;stopHinted=-1;wrongTimer=offTimer=speedTimer=nearTimer=0;boardedIdx=-1;penaltyCooldown={comfort:0,rules:0,safety:0,turn:0,offroad:0,collision:0};let time=$('departure').value.split(':').map(Number);startSeconds=continuing?prevClock+180:Number.isFinite(time[0])?time[0]*3600+(time[1]||0)*60-(roaming()?0:LEAD):8*3600-LEAD;busTraffic.reset(s,s.tripSeed,startSeconds);railTraffic.reset(s,s.tripSeed);routeRibbon.visible=settings.route&&['line','training','trial','deadhead'].includes(mode);$('menu').classList.add('hidden');$('hud').classList.remove('hidden');showTouch(touchEnabled);$('touchControls').classList.add('dock-closed');$('computer').classList.remove('hidden');$('dialog').classList.add('hidden');$('routehint').firstChild.nodeValue=mode==='trial'?'Skúšobná jazda ':mode==='training'?lineLabel()+' / Zácvik ':mode==='line'?lineLabel()+' / Jazda ':'Voľná jazda ';if(mode==='trial')tell('Rozjazd z Podhája. Bez cestujúcich sa drž zelenej čiary až k DPMM. Jazdi plynulo a bezpečne.',true);else if(mode==='depot')tell('Si na Podháji pri stojanoch. Stlač Enter alebo Servis; náklady sa odpočítajú z kariéry.',true);else if(continuing)tell('Druhý smer: vozidlo je po 3-minútovom obrate pripravené pred východiskovou zastávkou. Obslúž ju a pokračuj.',true);else if(s.vehicleId==='sor')tell('SOR: Q zapne batérie, počkaj na CNG →←, Q naštartuje. Počkaj na vzduch; potom Ctrl + R, R a ↑ + Q. H pripravíš medzerníkom.',true);else tell(touchEnabled?'Ťukni na Batérie, potom Motor, počkaj na vzduch, uvoľni ručnú a staničnú brzdu, zvoľ D.':'Stlač Q pre batérie, potom Q pre motor. Počkaj na vzduch. Ctrl + R uvoľní ručnú, medzerník staničnú, R jazda vpred.',true);if(mode!=='training')setTimeout(()=>{if(mode!=='training')$('instructor').classList.add('hidden');},6500);updateHUD();}
$('start').onclick=startGame;$('fleetBtn').onclick=showFleet;$('newCareerBtn').onclick=resetCareer;$('saveCareer20').onclick=exportCareer20;$('loadCareer20').onclick=()=>$('careerFile20').click();$('careerFile20').onchange=e=>{loadCareer20(e.target.files[0]);e.target.value=''};$('garageVisit').onclick=()=>{setMode('depot');startGame();};bind17();setMode(mode);
$('vehicle').onchange=()=>{if(!playing){selectVehicle($('vehicle').value);s=resetState($('vehicle').value);setStartPose();updateMenuCareer();menu17();s.paint17=+$('paint17').value;}};
$('line').onchange=()=>{if(!playing){if(test17)return setMode(mode,true);if(mode==='line'&&!canDriveLine())setMode('training');else setMode(mode);}};
$('direction').onchange=()=>{if(!playing){chooseRoute();setStartPose();}};
$('spawnLocation').onchange=()=>{if(!playing)setStartPose();};
function showTouch(on){touchEnabled=on;positionDashboard();$('touchControls').classList.toggle('hidden',!on);$('hud').classList.toggle('touch-active',on);$('touchToggle').textContent=on?'Skryť dotyk':'Dotyk';}
$('touchToggle').classList.remove('hidden');$('touchToggle').onclick=()=>showTouch(!touchEnabled);showTouch(touchEnabled);
const touchKeys={left:['ArrowLeft'],right:['ArrowRight'],gas:['KeyQ','ArrowUp'],brake:['KeyQ','ArrowDown']};const touchHeld=new Map();function syncTouch(){for(let k of ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyQ'])held.delete(k);for(let ks of touchHeld.values())for(let k of ks)held.add(k);}
for(const btn of document.querySelectorAll('[data-hold]')){const keys=touchKeys[btn.dataset.hold];const release=e=>{touchHeld.delete(e.pointerId);syncTouch();btn.classList.remove('pressed');};btn.addEventListener('pointerdown',e=>{e.preventDefault();if(!playing||paused)return;btn.setPointerCapture(e.pointerId);touchHeld.set(e.pointerId,keys);syncTouch();btn.classList.add('pressed');});btn.addEventListener('pointerup',release);btn.addEventListener('pointercancel',release);btn.addEventListener('lostpointercapture',release);}
$('recover18').onclick=()=>{if(playing&&!paused&&!s.done)rescue()};$('touchService').onclick=showDepotService;$('depotAction').onclick=showDepotService;$('touchPower').onclick=()=>{if(!s.engine)batteryCycle();else tell('Motor už beží.');};$('touchGear').onclick=()=>gearChange(s.gear===0?1:s.gear===1?-1:0);$('touchStation').onclick=toggleStation;$('touchPark').onclick=togglePark;$('touchDoors').onclick=()=>toggleDoor(0);$('touchOtherDoors').onclick=()=>changeDoors(otherDoors(s));$('touchAllDoors').onclick=()=>{if(doorControlAllowed(s,'Comma'))changeDoors(s.doors.map((_,i)=>i));};$('touchLights').onclick=()=>{if(s.battery){setLightMode(s,(s.lightMode+1)%3);updateHUD();}};$('touchInterior').onclick=()=>toggleInterior();$('touchDemand').onclick=demandToggle;$('touchPhotocell').onclick=photocellToggle;$('touchWarning').onclick=doorSignal;$('touchCenter').onclick=()=>s.steer=0;$('touchRetard').onclick=()=>changeRetarder(s,1);$('touchRetardDown').onclick=()=>changeRetarder(s,-1);$('touchDockToggle').onclick=()=>{$('touchControls').classList.toggle('dock-closed');};$('touchCam').onclick=()=>{view=view==='cockpit'?'external':'cockpit';updateHUD();};$('touchYL').onclick=()=>s.indicator=s.indicator===-1?0:-1;$('touchXR').onclick=()=>s.indicator=s.indicator===1?0:1;


function goMenu(){persistCare();if(saved17){career=saved17;saved17=null}debug17=showBoards17=false;zones17();$('lab17').classList.add('hidden');if(vehicle.rigs)for(let r of Object.values(vehicle.rigs))r.apply(newDamage17()[1]);playing=false;paused=false;held.clear();touchHeld.clear();qUsed=aUsed=false;$('dialog').classList.add('hidden');$('hud').classList.add('hidden');$('menu').classList.remove('hidden');s=resetState($('vehicle').value);setStartPose();if(!sessionCareer)setMode('free');else if(['training','trial','depot','deadhead'].includes(mode))setMode('training');else updateSaved();}
function modal(html){$('modal').innerHTML=html;$('dialog').classList.remove('hidden');held.clear();touchHeld.clear();qUsed=aUsed=false;if(playing)paused=true;}
function closeModal(){if(playing&&s.done)return;$('dialog').classList.add('hidden');paused=false;held.clear();touchHeld.clear();qUsed=aUsed=false;}
const controls=[['Ctrl + D / Backspace','Vrátiť na cestu'],['Q, Q','Batérie, potom motor'],['A, A','Motor, potom batérie vypnúť'],['↑ + Q / A','Plynový pedál: pridať / ubrať'],['↓ + Q / A','Brzdový pedál: pridať / ubrať'],['Pustiť šípku','Pedále sa vrátia na nulu'],['← / →','Jemné riadenie, volant zostáva natočený'],['S','Vycentrovať volant'],['W / E / R','Spiatočka / neutrál / vpred'],['Medzerník','Staničná brzda H (SOR: aktivuje funkciu, potom úplne stlač brzdu pri státí)'],['Ctrl + R','Ručná (parkovacia) brzda · červené R'],['T / Shift + T','Retardér o stupeň nahor / nadol (0–4)'],['Vľavo od X / X','Ľavá / pravá smerovka (fyzická poloha Y/Z)'],['Obe naraz','Výstražné svetlá'],['V','Povolenie dopytového otvárania (Crossway nemá dopyt)'],['Ctrl + V','SOR: automatické zatváranie dverí / fotobunka'],['N / M','Predné / ostatné dvere'],[', (čiarka)','Centrálne otvoriť / zatvoriť všetky dvere (okrem SOR a Crossway)'],['F1','Zapnúť / vypnúť kontextové klávesové tipy'],['F4','Diagnostika výkonu (FPS, geometrie, volania)'],['F3','Mapový režim: okraje, pruhy, dopravné uzly'],['Enter','Servis na Podháji (pri stojacom vozidle)'],['H','Klakson (podrž)'],['B','Dodatočný bzučiak; pred zatvorením je automatický'],['Ctrl + 1 až 4','Jednotlivé dvere pri státí (okrem SOR a Crossway)'],['1 / 2','Podrž: pohľad doľava / doprava'],['3 / 4','Podrž: detail ľavého / pravého zrkadla'],['L / Shift + L','Obrysové / stretávacie svetlá: stupeň hore / dole'],['Ctrl + L','Diaľkové svetlá pri stretávacích'],['I','Svetlá interiéru'],['C','Zmeniť kameru'],['Ťahanie / koliesko','Otáčanie a zoom vo vonkajšej kamere'],['P','Palubný počítač'],['G','Zobraziť trasu'],['Shift + D','Reset systémov vozidla pri státí, bez resetu linky'],['Backspace','Vrátiť autobus na cestu (penalizácia)'],['Esc','Pauza']];
function showHelp(){modal('<h2>Ovládanie</h2><p>Drž ↑ pre plyn alebo ↓ pre brzdu. Q zvyšuje a A znižuje stlačenie vybraného pedála. Kým držíš šípku, poloha zostáva; po pustení šípky sa pedál vráti na nulu. Samotné Q a A ovládajú napájanie a motor. Po štarte počkaj na oba vzduchové okruhy nad 7,5 bar, uvoľni parkovaciu brzdu Ctrl + R. Pred vypnutím motora ju zatiahni. Automatická H brzda sa uvoľní plynom až po zatvorení dverí a vypnutí dopytu V; ručne aktivovanú H vypneš medzerníkom. V SOR-e medzerník pripraví H, plný brzdový pedál pri státí ju aktivuje, plyn ju uvoľní. Fotobunka SOR je po štarte vypnutá.</p><table>'+controls.map(([k,d])=>'<tr><td><kbd>'+escHtml(k)+'</kbd></td><td>'+escHtml(d)+'</td></tr>').join('')+'</table><button id="helpClose">'+(playing?'Pokračovať':'Späť')+'</button>');$('helpClose').onclick=closeModal;}
$('helpBtn').onclick=$('helpGameBtn').onclick=showHelp;
function showSettings(){modal('<h2>Nastavenia</h2><div class="settings-row"><label for="routeSetting">Vodiaca čiara trasy (iba linka)</label><input id="routeSetting" type="checkbox" '+(settings.route?'checked':'')+'></div><div class="settings-row"><label for="qualitySetting">Kvalita</label><select id="qualitySetting"><option value="auto">Vyvážená</option><option value="low">Výkon</option><option value="high">Detailná</option></select></div><div class="settings-row"><label for="effectsSetting">Bloom, svetelné kužele a farby</label><input id="effectsSetting" type="checkbox" '+(settings.effects!==false?'checked':'')+'></div><div class="settings-row"><label for="distanceSetting">Vzdialenosť vykresľovania</label><select id="distanceSetting"><option value="0">Podľa kvality</option><option value="350">350 m</option><option value="500">500 m</option><option value="650">650 m</option></select></div><div class="settings-row"><label for="mirrorSetting">Živé spätné zrkadlá</label><select id="mirrorSetting"><option value="normal">Normálne</option><option value="reduced">Znížené</option><option value="off">Vypnuté</option></select></div><div class="settings-row"><label for="trafficSetting">Okolitá premávka</label><input id="trafficSetting" type="checkbox" '+(settings.traffic?'checked':'')+'></div><div class="settings-row"><label for="soundSetting">Zvuk motora a znamení</label><input id="soundSetting" type="checkbox" '+(settings.sound?'checked':'')+'></div><button id="soundTest" class="secondary small" style="width:100%;margin-top:5px">Otestovať zvuk</button><button id="soundDirect" class="secondary small" style="width:100%;margin-top:5px">Priamy test prehrávača</button><div id="soundFeedback" class="note" style="margin:6px 0"></div><div class="settings-row"><label for="hintSetting">Kontextová nápoveda (F1)</label><input id="hintSetting" type="checkbox" '+(settings.hints?'checked':'')+'></div><p>Mapa vychádza z OSM. Výšky: Copernicus GLO-30, šírky a pruhy z OSM alebo typový odhad. Prejazdy a mosty sú zjednodušené.</p><button id="setSave">Uložiť a späť</button>');const audioStatus=()=>{const a=busAudio.status();return a.backend+' · '+a.state+' · '+a.ready+'/4 nahrávky'+(a.error?' · '+a.error:'');};$('soundFeedback').textContent=audioStatus();$('soundTest').onclick=async()=>{$('soundFeedback').textContent='Overujem prehrávanie…';const ok=await busAudio.test();if($('soundFeedback'))$('soundFeedback').textContent=(ok?'Testovací gong odoslaný. ':'Zvuk sa nepodarilo spustiť. ')+audioStatus();};$('soundDirect').onclick=async()=>{const ok=await busAudio.testDirect();if($('soundFeedback'))$('soundFeedback').textContent=(ok?'Priame prehrávanie spustené. ':'Priamy test zlyhal. ')+audioStatus();};$('qualitySetting').value=settings.quality;$('mirrorSetting').value=settings.mirrors;$('distanceSetting').value=String(settings.renderDistance||0);$('setSave').onclick=()=>{settings.route=$('routeSetting').checked;settings.quality=$('qualitySetting').value;settings.effects=$('effectsSetting').checked;settings.renderDistance=Number($('distanceSetting').value);settings.mirrors=$('mirrorSetting').value;settings.traffic=$('trafficSetting').checked;settings.sound=$('soundSetting').checked;settings.hints=$('hintSetting').checked;if(settings.sound)busAudio.init();saveSettings();closeModal();};}

$('settingsBtn').onclick=showSettings;$('ticketAction').onclick=showTickets;
function pause(){modal('<div class="pause-title"><h2>Jazda pozastavená</h2><span class="mini-chip">MARTIN SIM</span></div><p>Čas ani hodnotenie počas pauzy neplynú.</p><button id="resume">Pokračovať</button><button id="pauseSave20" class="secondary">Uložiť kariéru do súboru</button><button id="pauseSettings" class="secondary">Nastavenia</button><button id="pauseHelp" class="secondary">Ovládanie</button><button id="pausePC" class="secondary">Otvoriť palubný PC</button><button id="pausePerf" class="secondary">Diagnostika výkonu (F4)</button><button id="pauseDepot" class="secondary">Prejazd do vozovne</button><button id="pauseDebug" class="secondary">Diagnostika mapy (F3)</button><button id="pauseTouch" class="secondary">'+(touchEnabled?'Skryť dotyk':'Zapnúť dotyk')+'</button><button id="resetVehicle" class="secondary">Reset vozidla</button><button id="restart" class="secondary">Začať jazdu odznova</button><button id="menuReturn" class="secondary">Hlavné menu</button>');$('resume').onclick=closeModal;$('pauseSave20').onclick=exportCareer20;$('pauseSettings').onclick=showSettings;$('pauseHelp').onclick=showHelp;$('pausePC').onclick=showPerformanceMenu;$('pausePerf').onclick=()=>{togglePerformance();closeModal();};$('pauseDepot').onclick=beginDeadhead;$('pauseDebug').onclick=()=>{mapDebug=!mapDebug;debugAt=0;closeModal();};$('pauseTouch').onclick=()=>{showTouch(!touchEnabled);closeModal();};$('resetVehicle').onclick=()=>{closeModal();resetVehicle();};$('restart').onclick=()=>{if(mode==='deadhead'||mode==='line'&&!sessionCareer||mode==='free'&&sessionCareer){showPerformanceMenu();return;}startGame();};$('menuReturn').onclick=goMenu;}
$('pauseBtn').onclick=pause;
function togglePark(){const r=toggleParking(s);if(r==='air')tell('Počkaj, kým oba vzduchové okruhy dosiahnu 7,5 bar.',true);else if(r==='engine')tell('Pri vypnutom motore musí byť ručná brzda zatiahnutá.',true);else if(r==='moving')tell('Ručnú brzdu ovládaj pri stojacom vozidle.',true);updateHUD();}
function beginDeadhead(){
 if(!playing)return;if(Math.abs(s.speed)>.25&&!s.done){tell('Najprv zastav vozidlo.',true);return;}if(!roaming()&&!s.done&&!confirm('Ukončiť rozjazdený spoj bez kvalifikácie a odmeny za cestujúcich?'))return;
 if(mode==='trial'&&!s.done){tell('Najskôr dokonči skúšobnú jazdu.',true);return;}
 try{if(depotNear()){releaseTripPassengers();mode=sessionCareer?'depot':'free';pendingPerformance=null;s.done=false;paused=false;$('dialog').classList.add('hidden');tell('Už si pri servisnom stanovišti.',true);updateHUD();return;}const r=makeNavigationRoute(MARTIN_DATA,[s.x,s.z],[DEPOT.x,DEPOT.z],'Vozovňa Podháj',{heading:s.yaw});navFree=!sessionCareer;pendingPerformance=null;mode='deadhead';s.done=false;s.passengers=0;s.passengerDestinations=[];clearDemand(s);departureWatch=null;ticketQueue=[];setRoute(r);projection=r.project(s.x,s.z,0);routeRibbon.visible=true;paused=false;$('dialog').classList.add('hidden');$('routehint').firstChild.nodeValue='Prejazd do vozovne ';tell('Prejazd do vozovne – drž sa vodiacej čiary. Pri stojanoch zastav a vypni motor.',true);updateHUD();}catch(e){tell(e.message,true);}
}
function finishNavigation(){
 if(mode==='trial'){const points=Math.round((s.scores.safety+s.scores.rules+s.scores.comfort)/3),pass=points>=75&&s.collisions<3;s.done=true;paused=true;if(pass&&!career.trialPassed){career.trialPassed=true;career.balance+=150;persistCare();}
 modal('<h2>'+(pass?'Skúšobná jazda úspešná':'Skúšobná jazda nesplnená')+'</h2><p>Bezpečnosť, predpisy a komfort: '+points+' % · zavinené kontakty '+s.collisions+'</p><p>'+(pass?'Odmena 150 €. Odomknutý zácvik na linke 10.':'Minimum 75 %, najviac dva zavinené kontakty.')+'</p><button id="trialNext">'+(pass?'Prejsť na linku 10':'Zopakovať skúšku')+'</button>');$('trialNext').onclick=pass?showPerformanceMenu:()=>{goMenu();$('line').value='10';setMode('training');};return;}
 if(mode==='deadhead'&&pendingPerformance){const task=pendingPerformance;pendingPerformance=null;activatePerformance(task);return;}
 if(mode==='deadhead'){mode=navFree?'free':'depot';navFree=false;s.done=false;setRoute(lineRoute('10'));routeRibbon.visible=false;tell('Vozovňa Podháj – zastav pri stojanoch a otvor servis cez Enter.',true);updateHUD();}
}
function bankrupt(){if(career.balance>-100)return false;career.failed=true;persistCare();persistCareer();s.done=true;paused=true;modal('<h2>Koniec kariéry</h2><p>Zostatok '+euro(career.balance)+'. Dosiahol si hranicu −100 €.</p><button id="bankruptReset">Začať odznova</button><button id="bankruptMenu" class="secondary">Menu</button>');$('bankruptReset').onclick=resetCareer;$('bankruptMenu').onclick=goMenu;return true;}
function chargeEarly(st){if(!sessionCareer){bad('schedule',10,'Predčasný odjazd (testovacia jazda).');return;}career.balance-=30;s.earlyFines=(s.earlyFines||0)+30;persistCareer();bad('schedule',10,'Predčasný odjazd zo zastávky '+st.name+' · −30 €');tell('Predčasný odjazd · −30 €',true);bankrupt();}
function prepareTickets(){if(ticketStop===s.next)return;ticketStop=s.next;ticketQueue=[];const n=s.boardCount||0;for(let i=0;i<n;i++){const v=((s.tripSeed>>>0)+s.next*13+i*29)%20;if(v<7)ticketQueue.push(v===0?3:v<=1?2:v<=3?1:0);}}
function showTickets(){const st=STOPS[s.next];if(roaming()||s.done||!st||Math.abs(s.speed)>.2||!atServiceStop(st)||!s.doors.some(Boolean)||!ticketQueue.length)return;modal('<h2>Predaj lístka</h2><p>Cestujúci žiada: <b>'+TICKETS[ticketQueue[0]].name+'</b> · '+ticketQueue.length+' na predaj</p>'+TICKETS.map((t,i)=>'<button id="ticket'+i+'">'+t.name+' · '+euro(t.price)+'</button>').join('')+'<p id="ticketFeedback"></p><button id="ticketExit" class="secondary">Späť</button>');for(let i=0;i<TICKETS.length;i++)$('ticket'+i).onclick=()=>{if(ticketQueue[0]!==i){$('ticketFeedback').textContent='Cestujúci žiada iný lístok.';return;}if(sessionCareer)s.earned=Math.round((s.earned+TICKETS[i].price*.2)*100)/100;s.ticketSales=(s.ticketSales||0)+1;s.elapsed+=4;ticketQueue.shift();if(ticketQueue.length)showTickets();else{closeModal();updateHUD();}};$('ticketExit').onclick=closeModal;}
function showDepotService(){
 if(!playing||s.done)return;if(!depotNear()){tell('Servis a tankovanie sú dostupné na Podháji pri označených stojanoch.',true);return;}
 const cfg=configFor(s),free=!sessionCareer,secured=s.parking&&!s.engine&&Math.abs(s.speed)<.15&&!s.doors.some(Boolean)&&!s.demandEnabled;
 const q=serviceQuote(s,'fuel'),cost=v=>free?'test zdarma':euro(v),disabled=secured?'':' disabled';
 modal('<h2>Vozovňa Podháj</h2><p>Prototyp servisného stanovišťa · '+escHtml(cfg.label)+'</p><table><tr><td>'+escHtml(cfg.fuelType)+'</td><td><b>'+s.fuel.toFixed(1)+' / '+cfg.tank+' '+cfg.fuelUnit+'</b></td></tr>'+(cfg.adBlueTank?'<tr><td>AdBlue</td><td>'+s.adBlue.toFixed(1)+' / '+cfg.adBlueTank+' l</td></tr>':'')+'<tr><td>Technický stav</td><td><b>'+Math.round(s.condition)+' %</b></td></tr><tr><td>Znečistenie</td><td>'+Math.round(s.dirt)+' %</td></tr><tr><td>Kilometre</td><td>'+s.odometer.toFixed(1)+' km</td></tr><tr><td>Zostatok</td><td>'+ (free?'Testovací režim':euro(career.balance))+'</td></tr></table><p>'+ (secured?'Vyber úkon. Ceny sú herné, plnenie sa vykoná okamžite.':'Zastav, zatiahni parkovaciu brzdu, vypni motor, dopyt a zatvor dvere.')+'</p><button id="fillSmall"'+disabled+'>Doplniť '+(Math.min(q.quantity,cfg.tank*.25)).toFixed(1)+' '+cfg.fuelUnit+' · '+cost(Math.min(q.quantity,cfg.tank*.25)*cfg.fuelPrice)+'</button><button id="fillFull"'+disabled+'>Do plna · '+cost(q.price)+'</button><label>Suma tankovania (€)<input id="fuelBudget" type="number" min="1" max="9999" value="20"></label><button id="fillBudget"'+disabled+'>Natankovať za zadanú sumu · '+euro(cfg.fuelPrice)+'/'+cfg.fuelUnit+'</button>'+(cfg.adBlueTank?'<button id="fillAdBlue"'+disabled+'>Doplniť AdBlue · '+cost(serviceQuote(s,'adBlue').price)+'</button>':'')+'<button id="wash" class="secondary"'+disabled+'>Umyť · '+cost(serviceQuote(s,'wash').price)+'</button><button id="inspection" class="secondary"'+disabled+'>Technická údržba · '+cost(serviceQuote(s,'inspection').price)+'</button><button id="mirrorsService" class="secondary"'+disabled+'>Opraviť zrkadlá · zdarma</button><p id="serviceFeedback"  role="status"></p><button id="serviceExit" class="secondary">Späť do vozidla</button>');
 function act(kind,amount){const result=performService(s,kind,career,free,amount);if(result.ok){if(kind==='inspection'){s.damage=newDamage17();persistCare()}if(!free)persistCareer();showDepotService();$('serviceFeedback').textContent='Hotovo'+(kind==='fuel'||kind==='adBlue'?' · '+result.quantity.toFixed(1)+' '+(kind==='fuel'?cfg.fuelUnit:'l'):'')+' · '+cost(result.price);updateHUD();}else $('serviceFeedback').textContent=result.reason==='funds'?'Nedostatok prostriedkov.':result.reason==='secure'?'Najprv odstav vozidlo.':'Tento úkon teraz netreba alebo chýbajú peniaze.';}
 $('mirrorsService').onclick=()=>{if(secured){s.damage=newDamage17();persistCare();$('serviceFeedback').textContent='Zrkadlá opravené.'}};$('fillSmall').onclick=()=>act('fuel',cfg.tank*.25);$('fillFull').onclick=()=>act('fuel');$('fillBudget').onclick=()=>{const v=Number($('fuelBudget').value);if(Number.isFinite(v)&&v>0)act('fuel',v/cfg.fuelPrice);};if(cfg.adBlueTank)$('fillAdBlue').onclick=()=>act('adBlue');$('wash').onclick=()=>act('wash');$('inspection').onclick=()=>act('inspection');$('serviceExit').onclick=closeModal;
}
function batteryCycle(){if(!s.battery){s.battery=true;s.cngInit=0;s.cngReady=false;if(s.vehicleId==='sor'){tell('Batérie zapnuté. Počkaj na oranžovú kontrolku CNG →←, potom naštartuj Q.',true);return;}tell(touchEnabled?'Batérie sú zapnuté. Ťukni na Motor.':'Batérie sú zapnuté. Ešte raz Q, naštartujeme motor.');}else if(!s.engine){const result=tryStartEngine(s);if(result!=='ok'){tell(result==='cng'?'Štart blokovaný – počkaj na oranžovú kontrolku CNG →←.':'Motor sa nedá naštartovať – prázdna nádrž.',true);return;}busAudio.kick(s,settings.sound);tell(s.vehicleId==='sor'?'SOR: Motor beží. Počkaj na vzduch, uvoľni ručnú Ctrl + R a zvoľ D (R).':touchEnabled?'Motor beží. Počkaj na vzduch. Uvoľni ručnú a staničnú brzdu.':'Motor beží. Počkaj na vzduch. Ctrl + R uvoľní ručnú, medzerník staničnú brzdu, R zaradí vpred.');}}
function powerOff(){if(s.engine){if(Math.abs(s.speed)>.3){tell('Motor vypínaj iba v stojacom vozidle.');return;}if(!s.parking){tell('Pred vypnutím motora zatiahni ručnú brzdu (Ctrl + R).',true);return;}s.engine=false;s.pedal=0;s.gear=0;s.transmission=0;s.retarder=0;s.retarderActual=0;}else{if(s.doorCloseTimers.some(v=>v>0)||s.doors.some(Boolean)||s.demandEnabled){tell('Pred vypnutím batérií vypni dopyt a zatvor všetky dvere.',true);return;}s.battery=false;s.cngInit=0;s.cngReady=false;s.lights=false;s.lightMode=0;s.interiorLights=false;s.interiorLightPosition=0;s.stationArmed=false;if(s.vehicleId==='sor')s.stationManual=false;updateStation(s);s.indicator=0;s.doorWarning=0;}}
function gearChange(n){if(Math.abs(s.speed)>.4&&n!==0&&Math.sign(s.speed)!==n){tell('Pri zmene smeru vozidlo najprv zastav.',true);return;}s.gear=n;s.transmission=n===1?Math.max(1,s.transmission):0;if(n===1&&s.engine&&s.stationManual&&s.vehicleId!=='sor')tell(touchEnabled?'Uvoľni ručnú H brzdu a podrž Plyn.':'Uvoľni staničnú H medzerníkom a ručnú Ctrl + R. Potom drž ↑ a Q.',true);updateHUD();}
function toggleStation(){if(s.vehicleId==='sor'){if(!s.battery){tell('Najprv zapni batérie.');return;}const armed=toggleStationArm(s);tell(armed?'H pripravená: úplne stlač brzdu pri státí.':'H deaktivovaná. Automatická H dverí zostáva funkčná.',true);updateHUD();return;}if(!s.stationManual&&Math.abs(s.speed)>.6){tell('Ručnú zastávkovú brzdu aktivuj až po zastavení.',true);return;}setManualStation(s,!s.stationManual);if(s.stationManual)tell('Ručná zastávková brzda zapnutá.');else if(s.doors.some(Boolean))tell('Automatická H drží vozidlo, kým sú otvorené dvere.',true);updateHUD();}

function cycleLights(step=1,high=false){if(!s.battery)return;adjustLights(s,step,high);updateHUD();}
function toggleInterior(position=0){if(s.battery){if((['sor','urbanway','crossway'].includes(s.vehicleId))&&position){s.interiorLights=!(s.interiorLights&&s.interiorLightPosition===position);s.interiorLightPosition=s.interiorLights?position:0;}else{s.interiorLights=!s.interiorLights;if(['sor','urbanway','crossway'].includes(s.vehicleId))s.interiorLightPosition=s.interiorLights?1:0;}updateHUD();}}
function toggleDoor(i){changeDoors([i]);}
function flushDoorAlarm(){if(s.doorAlarmSeq!==lastDoorAlarm){lastDoorAlarm=s.doorAlarmSeq;busAudio.buzzer();}}
function maybeServiceStop(){if(!s.done&&!roaming()&&s.boarded&&!s.demandEnabled&&!s.doors.some(Boolean))serviceStop();}
function changeDoors(indices){
 const r=toggleDoorGroup(s,indices);
 if(r==='battery'){tell('Na ovládanie dverí zapni batérie.',true);return;}
 if(r==='air'){tell('Nedostatok vzduchu. Počkaj na naplnenie okruhov.',true);return;}
 if(r==='moving'){tell('Dvere otvor až po úplnom zastavení.',true);return;}
 flushDoorAlarm();maybeServiceStop();updateHUD();
}
function doorProjection(){const f=configFor(s).front-1.25,x=s.x+Math.sin(s.yaw)*f,z=s.z-Math.cos(s.yaw)*f;return route.project(x,z,projection.s+f);}
function stopMetrics(st){if(!st)return {ok:false,quality:0};const f=configFor(s).front-1.25,x=s.x+Math.sin(s.yaw)*f+Math.cos(s.yaw)*1.25,z=s.z-Math.cos(s.yaw)*f+Math.sin(s.yaw)*1.25;return osmWorld.serviceMetrics(st,at(st.s),{x,z},s);}
function atServiceStop(st){return stopMetrics(st).ok;}
function demandToggle(){if(configFor(s).historical)return;
 if(s.vehicleId==='crossway')return;
 if(!toggleDemand(s)){tell(s.battery?'Dopyt povoľ iba pri stojacom vozidle.':'Najprv zapni batérie.',true);return;}
 if(s.demandEnabled){
  if(roaming()){
   if(route.nav)return;const n=osmWorld.stationNear(s.x,s.z,15);
   if(n){if(n.id!==freeStop){freeStop=n.id;freeDwell=0;freeServed=null;s.boarded=false;s.doorlessServed=false;s.dwell=0;seedFree(n);}openRequestedDoors(s,true);}
  }else{
   const st=STOPS[s.next],p=st&&at(st.s);
   if(atServiceStop(st)){
    seedDemand(s,s.next,s.next===STOPS.length-1,routeDemand());
    openRequestedDoors(s,true);
    const result=stopDwell(s,0,true);if(result){boardedIdx=s.next;if(result==='demand')tell('Zastávka obslúžená dopytom. Vypni V a pokračuj.',true);}
   }
  }
 }
 flushDoorAlarm();maybeServiceStop();updateHUD();
}
function photocellToggle(){const enabled=togglePhotocell(s);if(enabled!==null){tell('Fotobunka SOR: '+(enabled?'zapnutá':'vypnutá')+'. Dopyt zostáva nezmenený.',true);updateHUD();}}
function doorSignal(){if(activateDoorWarning(s)){flushDoorAlarm();updateHUD();}}
function resetVehicle(){
 if(!resetVehicleSystems(s)){tell('Reset vozidla je možný iba pri státí.',true);return;}
 held.clear();touchHeld.clear();qUsed=aUsed=false;lastDoorAlarm=s.doorAlarmSeq;lastDoorFault=s.doorFaultSeq;lastBlockNotice=-100;
 maybeServiceStop();tell('Reset vozidla dokončený. Linka, cestujúci, tržba aj poloha zostali. Zapni batérie Q, naštartuj Q a počkaj na vzduch.',true);updateHUD();
}

function indicators(code){const both=held.has('KeyZ')&&held.has('KeyX');if(both){s.indicator=hazardBeforeChord?0:3;return;}hazardBeforeChord=s.indicator===3;const val=code==='KeyZ'?-1:1;s.indicator=s.indicator===val?0:val;}
function rescue(){
 const target=landing18(s,osmWorld,[...ambientTraffic.cars,...busTraffic.buses].filter(Boolean));
 if(!target){tell('V okolí nie je voľný bezpečný pruh.',true);return false}
 Object.assign(s,target,{trailerYaw:target.yaw,articulation:0,surfaceContactY:target.y,speed:0,pedal:0,steer:0,parking:true,lastAcc:0,offroad:false});
 setManualStation(s,true);held.clear();touchHeld.clear();sampleVehicleSurface();projection=nearest(s.x,s.z);contactCooldown=1;
 if(!test17&&sessionCareer){s.collisions++;bad('safety',18,'Návrat na cestu počas služby.')}
 tell('Vozidlo je na vozovke. Parkovacia brzda je zatiahnutá.',true);updateHUD();return true
}
for(const [id,k] of [['left20','Digit3'],['right20','Digit4']]){
 const el=$(id);el.addEventListener('pointerdown',e=>{if(playing&&!paused){e.preventDefault();el.setPointerCapture(e.pointerId);view='cockpit';held.add(k)}});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,()=>held.delete(k));
}
function key19(e){
 if(e.code==='Numpad3'||e.code==='Numpad4')return 'Digit'+e.code.at(-1);
 return e.code||(/^[34]$/.test(e.key)?'Digit'+e.key:'');
}
window.addEventListener('keydown',e=>{const code=key19(e);if(code==='KeyD'&&e.ctrlKey&&!e.shiftKey&&playing&&!paused){e.preventDefault();if(!e.repeat&&!s.done)rescue();return}if(code==='Enter'&&playing&&!paused){e.preventDefault();if(!e.repeat)showDepotService();return;}if(code==='F3'&&playing){e.preventDefault();if(!e.repeat){mapDebug=!mapDebug;debugAt=0;updateMapDebug(performance.now());}return;}if(code==='F1'&&playing){e.preventDefault();if(!e.repeat){settings.hints=!settings.hints;saveSettings();updateHUD();}return;}if(code==='KeyD'&&e.shiftKey&&playing&&!paused){e.preventDefault();if(!e.repeat)resetVehicle();return;}if(code==='KeyV'&&e.ctrlKey&&playing&&!paused){e.preventDefault();e.stopPropagation();if(!e.repeat)photocellToggle();return;}if(code==='KeyR'&&e.ctrlKey&&playing&&!paused){e.preventDefault();e.stopPropagation();if(!e.repeat)togglePark();return;}if(code==='Escape'&&playing){e.preventDefault();if(!e.repeat&&!s.done){if(paused)closeModal();else pause();}return;}if(!playing||paused)return;
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Backspace','KeyQ','KeyA','KeyW','KeyE','KeyR','KeyT','KeyZ','KeyX','Digit1','Digit2','Digit3','Digit4','KeyL','KeyI','Comma','KeyC','KeyP','KeyG','KeyS','KeyV','KeyN','KeyM','KeyB','KeyH'].includes(code))e.preventDefault();
 if(/^Digit[1-4]$/.test(code)&&e.ctrlKey){if(!e.repeat&&doorControlAllowed(s,code)&&+code.slice(-1)<=s.doors.length)toggleDoor(+code.slice(-1)-1);return;}
 if((code==='Digit3'||code==='Digit4')&&!e.repeat){
   view='cockpit';
 }
 held.add(code);if(code==='KeyH'&&!e.repeat&&s.battery&&settings.sound)busAudio.horn(true);
 const selecting=held.has('ArrowUp')||held.has('ArrowDown');
 if(code==='KeyQ'&&!e.repeat)qUsed=selecting;
 if(code==='KeyA'&&!e.repeat)aUsed=selecting;
 if(selecting&&held.has('KeyQ'))qUsed=true;
 if(selecting&&held.has('KeyA'))aUsed=true;
 if(e.repeat||code==='KeyQ'||code==='KeyA')return;
 if(code==='KeyK')showTickets();if(code==='KeyS')s.steer=0;if(code==='KeyV')demandToggle();if(code==='Comma'&&doorControlAllowed(s,code))changeDoors(s.doors.map((_,i)=>i));if(code==='KeyN')toggleDoor(0);if(code==='KeyM')changeDoors(otherDoors(s));if(code==='KeyB')doorSignal();if(code==='KeyW')gearChange(-1);if(code==='KeyE')gearChange(0);if(code==='KeyR')gearChange(1);if(code==='Space')toggleStation();if(code==='KeyT'){changeRetarder(s,e.shiftKey?-1:1);updateHUD();}if(code==='KeyZ'||code==='KeyX')indicators(code);if(code==='KeyL')cycleLights(e.shiftKey?-1:1,e.ctrlKey);if(code==='KeyI')toggleInterior();if(code==='KeyC'){view=view==='cockpit'?'external':'cockpit';updateHUD();}if(code==='KeyP')$('computer').classList.toggle('hidden');if(code==='KeyG'&&!roaming()){settings.route=!settings.route;routeRibbon.visible=settings.route;}if(code==='Backspace')rescue();
});
window.addEventListener('keyup',e=>{let code=key19(e);if(playing&&!paused&&held.has(code)){if(code==='KeyQ'&&!qUsed)batteryCycle();if(code==='KeyA'&&!aUsed)powerOff();}held.delete(code);if(code==='KeyH')busAudio.horn(false);if(code==='KeyQ')qUsed=false;if(code==='KeyA')aUsed=false;});window.addEventListener('blur',()=>{held.clear();touchHeld.clear();qUsed=aUsed=false;if(playing&&!paused&&!s.done)pause();});document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing&&!paused&&!s.done)pause();});
function serviceStop(){const st=STOPS[s.next];if(!st||boardedIdx!==s.next)return;let quality=stopMetrics(st).quality;s.stopQuality.push(Math.round(quality));s.scores.stops=clamp(s.stopQuality.reduce((a,b)=>a+b,0)/s.stopQuality.length-s.missed*8,0,100);s.served++;if(s.next<STOPS.length-1)departureWatch={st,planned:LEAD+st.time};s.next++;ticketQueue=[];clearDemand(s);s.boarded=false;s.doorlessServed=false;s.dwell=0;boardedIdx=-1;s.stopErrors+=quality<75?1:0;let last=s.next>=STOPS.length;if(last){finish();return;}tell(quality>=80?'Pekné zastavenie. Vypni dopyt. Po zatvorení dverí pridaj plyn a pokračuj na '+STOPS[s.next].name+'.':'Zastav bližšie pri obrubníku a presnejšie pri označníku. Pokračuj na '+STOPS[s.next].name+'.');}
function showTripResult(){if(!lastResultHTML){goMenu();return;}modal(lastResultHTML);$('resultPC').onclick=showPerformanceMenu;$('resultMenu').onclick=goMenu;}
function showPerformanceMenu(){
 if(!playing)return;
 const fromResult=s.done&&!!lastResultHTML,back=()=>fromResult?showTripResult():mode==='trial'&&s.done?goMenu():pause();
 if(Math.abs(s.speed)>.25&&!s.done){modal('<h2>Martintek</h2><p>Výkon možno zmeniť iba pri stojacom vozidle.</p><button id="pcBack">Späť</button>');$('pcBack').onclick=back;return;}
 if(mode==='trial'&&!s.done||sessionCareer&&career.failed){modal('<h2>Martintek</h2><p>Najprv dokonči skúšobnú jazdu alebo začni novú kariéru.</p><button id="pcBack">Späť</button>');$('pcBack').onclick=back;return;}
 const terminal=!route.nav&&!roaming()&&s.done?STOPS.at(-1).name:osmWorld.stationNear(s.x,s.z,120)?.name||'Aktuálna poloha';
 const current=routeOption(),all=[];for(const v of catalog)for(let i=0;i<v.ids.length;i++){const dir=i?'reverse':'forward',r=lineRoute(v.id,dir),o=performanceOrigin(r,s),distance=Math.hypot(o.lane[0]-s.x,o.lane[1]-s.z);all.push({id:v.id,dir,r,label:v.label,local:distance<125&&stopKey(o.st.name)===stopKey(terminal)||distance<35,distance,opposite:v.id===current&&dir!==tripDirection});}
 const sorted=all.sort((a,b)=>(b.opposite&&b.local)-(a.opposite&&a.local)||Number(b.local)-Number(a.local)||a.distance-b.distance);
 let localOnly=sorted.some(x=>x.local),chosen=null;
 const head='<h2 style="margin-bottom:4px">Martintek</h2><p><b>'+escHtml(terminal)+'</b> · '+fmtClock(startSeconds+s.elapsed)+'<br>'+escHtml(configFor(s).label)+' · '+(sessionCareer?'Kariéra':'Testovacia relácia')+'</p>';
 modal(head+'<div class="settings-row"><label for="pcScope">Výkony</label><select id="pcScope"><option value="local">Z tejto konečnej</option><option value="all">Všetky linky</option></select></div><div class="settings-row"><label for="pcRoute">Linka a smer</label><select id="pcRoute"></select></div><div class="settings-row"><label for="pcMode">Režim</label><select id="pcMode"></select></div><p id="pcDetails" role="status"></p><button id="pcApply">Prideliť výkon</button><button id="pcDepot" class="secondary">Prejazd do vozovne</button><button id="pcFree" class="secondary">Voľná jazda</button><button id="pcBack" class="secondary">Späť</button>');
 function options(){const old=$('pcRoute').value,subset=$('pcScope').value==='local'?sorted.filter(a=>a.local):sorted;$('pcRoute').innerHTML=subset.length?subset.map(a=>'<option value="'+sorted.indexOf(a)+'">'+escHtml(a.label+' · '+a.r.stops[0].name+' → '+a.r.stops.at(-1).name)+(a.opposite?' · opačný smer':'')+'</option>').join(''):'<option value="">Žiadny odchod</option>';if(subset.some(a=>String(sorted.indexOf(a))===old))$('pcRoute').value=old;details();}
 function details(){chosen=$('pcRoute').value===''?null:sorted[+$('pcRoute').value];const modes=chosen?['line','training'].filter(m=>eligiblePerformance(career,chosen.id,m,completeLine,sessionCareer)):[];$('pcMode').innerHTML=modes.map(m=>'<option value="'+m+'">'+(m==='training'?'Zácvik':sessionCareer?'Samostatná jazda':'Testovacia jazda')+'</option>').join('')||'<option>Uzamknuté</option>';$('pcApply').disabled=!chosen||!modes.length;$('pcDetails').textContent=!chosen?'Vyber všetky linky.':!modes.length?'Najprv splň požadované zácviky.':atPerformanceOrigin(chosen.r,s)?'Východisková zastávka je pri vozidle.':'Najprv služobný prejazd na '+chosen.r.stops[0].name+' (vzdušnou čiarou '+Math.round(chosen.distance)+' m).';}
 $('pcScope').value=localOnly?'local':'all';$('pcScope').onchange=options;$('pcRoute').onchange=details;options();
 $('pcApply').onclick=()=>{if(!chosen)return;const task={...chosen,mode:$('pcMode').value};if(!eligiblePerformance(career,task.id,task.mode,completeLine,sessionCareer))return;if(!confirmPerformanceChange())return;try{if(atPerformanceOrigin(task.r,s)){activatePerformance(task);return;}const o=performanceOrigin(task.r,s),nav=makeNavigationRoute(MARTIN_DATA,[s.x,s.z],o.target,'Nástup: '+o.st.name,{heading:s.yaw,targetHeading:o.forward});releaseTripPassengers();pendingPerformance=task;mode='deadhead';navFree=!sessionCareer;s.done=false;setRoute(nav);projection=nav.project(s.x,s.z,0);routeRibbon.visible=true;resumePerformance('Služobný prejazd na '+o.st.name+'. Na východiskovej zastávke zastav v správnom smere.');}catch(e){$('pcDetails').textContent=e.message;}};
 $('pcDepot').onclick=beginDeadhead;$('pcFree').onclick=()=>{if(!confirmPerformanceChange())return;releaseTripPassengers();pendingPerformance=null;mode='free';s.done=false;setRoute(lineRoute('10'));routeRibbon.visible=false;resumePerformance('Voľná jazda – vozidlo a čas zostali zachované.');};$('pcBack').onclick=back;
}
function confirmPerformanceChange(){return roaming()||s.done||confirm('Ukončiť rozjazdený spoj bez kvalifikácie a odmeny? Cestujúci vystúpia.');}
function releaseTripPassengers(){s.passengers=0;s.passengerDestinations=[];clearDemand(s);s.boarded=false;s.doorlessServed=false;ticketQueue=[];ticketStop=-1;departureWatch=null;freeStop=null;freeServed=null;freeDwell=0;}
function resumePerformance(message){paused=false;held.clear();touchHeld.clear();qUsed=aUsed=false;$('dialog').classList.add('hidden');$('routehint').firstChild.nodeValue=mode==='deadhead'?'Služobný prejazd ':roaming()?'Voľná jazda ':lineLabel()+(mode==='training'?' / Zácvik ':' / Jazda ');tell(message,true);updateHUD();}
function activatePerformance(task){
 if(!eligiblePerformance(career,task.id,task.mode,completeLine,sessionCareer))return;
 const prevClock=startSeconds+s.elapsed;releaseTripPassengers();resetPerformanceTrip(s);startSeconds=prevClock;mode=task.mode;s.fareRate=sessionCareer?(mode==='training'?.5:1):0;pendingPerformance=null;lastResultHTML=null;
 $('line').value=task.id;updateMenuCareer();$('direction').value=task.dir;tripDirection=task.dir;tripId=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
 setRoute(task.r);projection=route.project(s.x,s.z,0);routeRibbon.visible=settings.route;coachStage=0;lastCoach='';lastCoachAt=-100;stopHinted=-1;wrongTimer=offTimer=speedTimer=nearTimer=0;boardedIdx=-1;penaltyCooldown={comfort:0,rules:0,safety:0,turn:0,offroad:0,collision:0};lastStaticContact=-100;lastDoorFault=s.doorFaultSeq;lastDoorAlarm=s.doorAlarmSeq;freeSequence=0;
 persistCare();resumePerformance('Výkon pridelený. Obslúž východiskovú zastávku '+STOPS[0].name+'.');
}
function finish(){
 if(s.done||roaming())return;s.done=true;paused=true;s.speed=0;s.pedal=0;const r=finalResult(s,STOPS.length,LEAD+(STOPS.at(-1).time||24*60));
 if(sessionCareer){const qualified=completeLine(),credited=completeCareerTrip(career,s,tripDirection,mode==='training',r,tripId,routeOption());if(credited&&!qualified&&completeLine())career.balance+=100;storeVehicleCare(s,career);persistCareer();updateMenuCareer();}
 const msg=mode==='line'?'Jazda ukončená':r.passed?'Zácvik úspešný':'Zácvik ešte nesplnený';
 const names={safety:'Bezpečnosť',rules:'Dopravné predpisy',comfort:'Komfort',stops:'Zastavovanie',schedule:'Grafikon'};
 const scores=Object.entries(names).map(([k,n])=>'<div class="scoreline"><span>'+n+'</span><b>'+Math.round(s.scores[k])+' %</b><div class="bar"><span style="width:'+s.scores[k]+'%"></span></div></div>').join('');
 const nextDirection=catalogById.get(routeOption()).ids.length===1?null:tripDirection==='forward'?'reverse':'forward';
 const note=mode==='training'?(r.passed?(canDriveLine()?'Oba smery zácviku splnené. Samostatné jazdy sú odomknuté.':'Smer splnený. Pokračuj druhým smerom.'): 'Nesplnené podmienky: '+r.reasons.join(' · ')+'.'):sessionCareer?'Tržba je pripísaná k zostatku.':'Testovacia jazda – bez odmeny a kvalifikácie.';
 lastResultHTML='<h2>'+msg+'</h2><p>Linka '+lineLabel()+' · '+escHtml(STOPS[0].name+' → '+STOPS.at(-1).name)+'</p><div class="result-score"><span>Celkové hodnotenie</span><strong>'+r.score+' %</strong></div>'+scores+'<table><tr><td>Obslúžené zastávky</td><td><b>'+s.served+'/'+STOPS.length+'</b></td></tr><tr><td>Meškanie v cieli</td><td><b>'+signedTime(r.delay)+'</b></td></tr><tr><td>Zavinené kolízie / záchrany</td><td><b>'+s.collisions+'</b></td></tr><tr><td>Nezavinené / nejasné kontakty</td><td><b>'+s.otherFault+' / '+s.uncertainIncidents+'</b></td></tr><tr><td>Prepravení cestujúci</td><td><b>'+s.carried+'</b></td></tr><tr><td>Odmena</td><td><b>'+euro(s.earned)+'</b></td></tr><tr><td>Zostatok</td><td><b>'+euro(career.balance)+'</b></td></tr></table><p>'+note+'</p>'+ '<button id="resultPC">Otvoriť palubný PC →</button><button id="resultMenu" class="secondary">Hlavné menu</button>';
 showTripResult();
}
function evaluate(dt,dyn){if(!playing||paused)return;if(mode==='deadhead'){if(pendingPerformance){if(atPerformanceOrigin(pendingPerformance.r,s))finishNavigation();else if(projection.s>TOTAL-20)tell('Zastav pri východiskovej zastávke v správnom smere.',true);return;}if(depotNear()&&Math.abs(s.speed)<.25)finishNavigation();else if(projection.s>TOTAL-20)tell('Vojdi na betónovú plochu vozovne k servisným stojanom.',true);return;}if(roaming()&&mode!=='trial'){evaluateFreePassenger(dt);return;}for(let k in penaltyCooldown)penaltyCooldown[k]=Math.max(0,penaltyCooldown[k]-dt);const kmh=Math.abs(s.speed)*3.6;let road=lastStreet||osmWorld.nearest(s.x,s.z,65,s.y);const margin=osmWorld.drivableAt(s.x,s.z,s.y);let tagged=road?.road?.maxspeed;let speedLimit=Number.parseInt(tagged)||50;let st=STOPS[s.next];
 if(kmh>speedLimit+3){speedTimer+=dt;if(speedTimer>3&&penaltyCooldown.rules===0){penaltyCooldown.rules=15;s.rulesErrors++;bad('rules',4,'Spomaľ. Skontroluj rýchlostný limit na tomto úseku.');}}else speedTimer=0;
 if(kmh>10&&road&&!road.road.one&&Math.abs(projection.offset)<6&&projection.offset<-Math.max(1.5,road.road.width*.10)&&!road.road.joinA&&!road.road.joinB&&projection.d<15){wrongTimer+=dt;if(wrongTimer>2&&penaltyCooldown.safety===0){penaltyCooldown.safety=12;s.safetyErrors++;bad('safety',5,'Drž sa na pravej strane vozovky.');}}else wrongTimer=0;
 if(dyn.accel<-2.9&&kmh>4&&penaltyCooldown.comfort===0){penaltyCooldown.comfort=8;s.comfortErrors++;bad('comfort',4,'Jemnejšie na brzdu, prevážaš cestujúcich.');}
 if(dyn.lateral>2.25&&kmh>9&&penaltyCooldown.turn===0){penaltyCooldown.turn=9;s.comfortErrors++;bad('comfort',5,'Do zákruty vstupuj pomalšie a toč plynule.');}
 if(kmh>4&&margin<-1.7){offTimer+=dt;if(offTimer>1.8&&penaltyCooldown.offroad===0){penaltyCooldown.offroad=12;s.rulesErrors++;bad('rules',5,'Pozor na obrubník. Vráť sa na vozovku.');}}else offTimer=0;
 if(kmh>4&&margin<-7&&offTimer>2.5&&penaltyCooldown.collision===0){penaltyCooldown.collision=5;s.collisions++;s.speed=0;s.pedal=0;setManualStation(s,true);bad('safety',18,'Kolízia mimo vozovky. Použi Backspace, ak sa nevieš vrátiť.');}
 if(mode==='trial'){if(projection.s>TOTAL-18&&Math.hypot(s.x-at(TOTAL).x,s.z-at(TOTAL).z)<30&&Math.abs(s.speed)<.25)finishNavigation();return;}if(departureWatch&&Math.abs(s.speed)>.4){const w=departureWatch;if(w.started===undefined)w.started=s.elapsed;if(doorProjection().s>w.st.s+8){departureWatch=null;if(w.started+0.3<w.planned)chargeEarly(w.st);if(s.done)return;}}
 if(!st)return;const door=doorProjection(),remain=st.s-door.s;const here=atServiceStop(st,door);
 if((here||remain<100&&remain>=-15)&&!s.boarded){seedDemand(s,s.next,s.next===STOPS.length-1,routeDemand());prepareTickets();}
 if(s.demandEnabled&&here&&Math.abs(s.speed)<.2&&openRequestedDoors(s,true)==='ok')tell('Dopytové dvere sa otvorili.');
 if(remain<100&&remain>15&&stopHinted!==s.next){stopHinted=s.next;tell('O chvíľu zastávka '+st.name+'. Spomaľ, signalizuj a zastav pri obrubníku.');}
 const stopResult=stopDwell(s,dt,here);
 if(stopResult){boardedIdx=s.next;tell(stopResult==='demand'?'Zastávka obslúžená dopytom. Vypni V a pokračuj.':'Nástup ukončený. Zatvor dvere; bzučiak zaznie automaticky.'+(s.vehicleId==='crossway'?'':' Vypni dopyt.'),true);}
 maybeServiceStop();
 if(s.done||STOPS[s.next]!==st)return;
 if(here&&Math.abs(s.speed)<.2&&!s.doors.some(Boolean)&&!s.boarded){nearTimer+=dt;if(nearTimer>2&&stopHinted!==-s.next){stopHinted=-s.next;tell(touchEnabled?'Otvor dvere pomocou tlačidla Dvere.':s.vehicleId==='crossway'?'Otvor dvere N / M.':'Otvor dvere N / M alebo povoľ dopytové otváranie V.');}}else nearTimer=0;
 if(remain<-45&&!here&&!s.boarded&&stopKey(st.name)!=='bystricka lazky'){s.missed++;s.stopQuality.push(0);s.scores.stops=clamp(s.stopQuality.reduce((a,b)=>a+b,0)/s.stopQuality.length-s.missed*8,0,100);s.next++;ticketQueue=[];clearDemand(s);s.dwell=0;tell('Zastávka '+st.name+' bola vynechaná.');if(s.next>=STOPS.length)finish();}
}
function evaluateFreePassenger(dt){if(s.emptyRun)return;
 const near=osmWorld.stationNear(s.x,s.z,100);
 if(!near||near.distance>85){if(freeStop!==null){clearDemand(s);freeStop=null;freeDwell=0;freeServed=null;s.boarded=false;s.doorlessServed=false;s.dwell=0;}return;}
 const id=near.id;if(id!==freeStop&&near.distance<65){freeStop=id;freeDwell=0;freeServed=null;s.boarded=false;s.doorlessServed=false;s.dwell=0;seedFree(near);}
 if(freeServed===id)return;
 const here=near.distance<14&&Math.abs(s.speed)<.2;
 if(here&&s.demandEnabled)openRequestedDoors(s,true);
 const result=stopDwell(s,dt,here);if(result){freeServed=id;freeDwell=0;tell(result==='demand'?'Zastávka obslúžená dopytom.':'Nástup ukončený.',true);}
}
function fmtClock(n){n=((Math.floor(n)%86400)+86400)%86400;return Math.floor(n/3600).toString().padStart(2,'0')+':'+Math.floor(n/60%60).toString().padStart(2,'0');}
function showContextHint(){const st=STOPS[s.next],near=roaming()?osmWorld.stationNear(s.x,s.z,15):st&&Math.abs(projection.s-st.s)<15;let hint='';
 if(!s.battery)hint='Q · zapni batérie';else if(!s.engine)hint=s.vehicleId==='sor'&&!s.cngReady?'Počkaj na oranžovú CNG →←':'Q · naštartuj motor';else if(!s.airReady)hint='Počkaj na vzduch v oboch okruhoch';else if(s.doorCloseTimers.some(Boolean))hint='Počkaj na zatvorenie dverí';else if(s.doors.some(Boolean))hint=['sor','crossway'].includes(s.vehicleId)?'N / M · zatvor dvere'+(s.demandEnabled?' / V · vypni dopyt':''):s.demandEnabled?'V · vypni dopyt a zatvor dvere':', · zatvor všetky dvere';else if(s.demandEnabled)hint='V · vypni dopyt';else if(s.parking)hint='Ctrl + R · uvoľni ručnú brzdu';else if(s.stationManual)hint=s.vehicleId==='sor'?'↑ + Q · uvoľni H plynom':'Medzerník · uvoľni staničnú brzdu';else if(!s.gear)hint='R · zaraď vpred';else if(near&&Math.abs(s.speed)<.25&&!s.boarded)hint=configFor(s).historical?'N / M · otvor dvere':s.vehicleId==='crossway'?'N / M · otvor dvere':s.vehicleId==='sor'?'V · dopyt / N a M · dvere':'V · povoľ dopyt / , · otvor všetky dvere';else if(s.stopRequested)hint='↓ + Q · spomaľ pri zastávke';else hint='↑ + Q/A · plyn / ↓ + Q/A · brzda';
 $('contextHint').textContent=hint+'   ·   F1 skryť';$('contextHint').classList.toggle('hidden',!settings.hints||!playing);}
function updateHUD(){
 $('touchAllDoors').classList.toggle('hidden',!doorControlAllowed(s,'Comma'));$('touchDemand').classList.toggle('hidden',s.vehicleId==='crossway'||!!vehicle.historic);for(let n of ['touchRetard','touchRetardDown','retarder'])$(n).classList.toggle('hidden',!!vehicle.historic);$('touchLights').textContent=['Svetlá OFF','Obrysové','Stretávacie','Diaľkové'][s.lightMode||0];$('touchInterior').classList.toggle('engaged',s.interiorLights);$('touchPhotocell').hidden=s.vehicleId!=='sor';$('touchPhotocell').classList.toggle('hidden',s.vehicleId!=='sor');$('touchPhotocell').textContent=s.photocellEnabled?'Foto ON':'Foto OFF';
 showContextHint();$('depotAction').classList.toggle('hidden',!playing||s.done||!depotNear());$('touchService').classList.toggle('hidden',!depotNear());
 $('hud').classList.toggle('cockpit',view==='cockpit');
 const st=STOPS[s.next],kmh=Math.abs(s.speed)*3.6,clock=fmtClock(startSeconds+s.elapsed),ret=retarderPercent(s)+'%';
 const street=osmWorld.nearest(s.x,s.z,65);let dest=STOPS.at(-1).name;
 const clockStop=departureWatch?.st||st,planned=LEAD+(clockStop?.time??STOPS.at(-1).time),countdown=planned-s.elapsed;let diff=s.elapsed-planned;
 const sm=st&&!route.nav&&!roaming()&&Math.abs(st.s-projection.s)<45?stopMetrics(st):null;
 let info={line:lineLabel(),destination:dest,direction:mode==='training'?'Zácvik':'Linka '+lineLabel(),clock,label:'NASLEDUJÚCA ZASTÁVKA',next:st?.name||'Koniec trasy',distance:st?Math.max(0,Math.round(sm?(sm.ok?0:sm.along):st.s-projection.s))+' m':'—',delay:signedTime(diff),late:diff>120,delayColor:Math.round(diff)<0?'#ec5148':Math.round(diff)>120?'#e7b938':'#69bb82',departure:clockStop?fmtClock(startSeconds+planned):'—',countdown:countdown>=0?'odchod za '+signedTime(countdown).slice(1):'po čase '+signedTime(-countdown).slice(1),progress:s.served+'/'+STOPS.length,visible:!$('computer').classList.contains('hidden')};
 if(route.nav){info={...info,line:'X',destination:route.name,direction:mode==='trial'?'Skúšobná jazda':'Prejazd',label:'CIEĽ JAZDY',next:route.name,distance:Math.max(0,Math.round(TOTAL-projection.s))+' m',delay:'',departure:'',countdown:'',progress:'',late:false};}else if(roaming()){const close=osmWorld.stationNear(s.x,s.z,800);info={...info,line:'–',destination:street?.road.name||'Martin',direction:mode==='depot'?'Vozovňa':'Voľná jazda',label:'NAJBLIŽŠIA ZASTÁVKA',next:close?.name||'Mimo zastávky',distance:close?Math.round(close.distance)+' m':'—',delay:'',departure:'',countdown:'',progress:'',late:false};}
 $('ticketAction').classList.toggle('hidden',roaming()||s.done||!ticketQueue.length||Math.abs(s.speed)>.2||!s.doors.some(Boolean)||!atServiceStop(st));$('ticketAction').textContent='Predaj lístkov · '+ticketQueue.length;info.passengers=s.passengers;info.earned=roaming()?null:s.earned;lastPCInfo=info;cockpit.update(s,info);$('pcPassengers').textContent=s.passengers+' os.'+(roaming()?'':' · '+euro(s.earned));
 $('speed').textContent=Math.round(kmh);$('gear').textContent=gearLabel(s);$('retarder').textContent='R '+ret;$('clock').textContent=info.clock;$('nextStop').textContent=info.next;$('distance').textContent=info.distance;$('delay').textContent=info.delay;$('delay').classList.toggle('late',info.late);$('delay').style.color=info.delayColor||'';$('stopCount').textContent=info.progress;$('routeProgress').textContent=roaming()?'Martin a okolie':s.served+' z '+STOPS.length+' zastávok';$('limit').textContent=Number.parseInt(street?.road?.maxspeed)||50;$('pcLine').textContent=info.line;$('pcDestination').textContent=info.destination;$('pcNextLabel').textContent=info.label;$('pcDeparture').textContent=info.departure?'Odchod '+info.departure+' · '+info.countdown:'';
 $('vehicleStatus').textContent=!s.battery?'BATÉRIE VYP.':!s.engine?'MOTOR VYP.':!s.airReady?'VZDUCH '+Math.min(s.air1,s.air2).toFixed(1)+' bar':s.parking?'R · RUČNÁ BRZDA':s.doorCloseTimers.some(v=>v>0)?'ZATVÁRANIE DVERÍ':s.demandEnabled?'DOPYT POVOLENÝ':s.doors.some(Boolean)?'DVERE OTVORENÉ':s.station?'H · ZASTÁVKOVÁ BRZDA':s.stopRequested?'STOP':'MOTOR BEŽÍ';
 $('gasBar').style.height=Math.max(0,s.pedal)+'%';$('brakeBar').style.height=Math.max(0,-s.pedal)+'%';
 $('touchPower').textContent=!s.battery?'Batérie':!s.engine?'Motor':'Motor ✓';$('touchGear').textContent=gearLabel(s);$('touchStation').classList.toggle('engaged',s.vehicleId==='sor'?s.stationArmed:s.station);$('touchPark').classList.toggle('engaged',s.parking);$('touchDoors').classList.toggle('engaged',s.doors[0]);$('touchOtherDoors').textContent='Dvere '+(otherDoors(s).map(i=>i+1).join('+'));$('touchOtherDoors').classList.toggle('engaged',s.doors.slice(1).some(Boolean));$('touchAllDoors').classList.toggle('engaged',s.doors.some(Boolean));$('touchDemand').classList.toggle('engaged',s.demandEnabled);$('touchRetard').textContent='R '+RETARDER_LEVELS[s.retarder]+'% +';$('touchRetardDown').textContent='R −';$('touchWarning').classList.remove('engaged');
 $('touchYL').classList.toggle('engaged',s.indicator===-1||s.indicator===3);$('touchXR').classList.toggle('engaged',s.indicator===1||s.indicator===3);let flash=Math.floor(performance.now()/420)%2===0;$('indL').classList.toggle('on',flash&&(s.indicator===-1||s.indicator===3));$('indR').classList.toggle('on',flash&&(s.indicator===1||s.indicator===3));
 markerMats.forEach((m,i)=>{m.color.setHex(i===s.next?0x38b969:i<s.next?0x94a497:0xe9c55d);m.opacity=i===s.next?.68:i<s.next?.13:.26;});
}
function cockpitAction(action){
 if(action==='battery-switch'){if(!s.battery)batteryCycle();else if(!s.engine)powerOff();else tell('Najprv vypni motor.');}else if(action==='engine-switch'){if(s.engine)powerOff();else if(s.battery)batteryCycle();else tell('Najprv zapni batérie.');}else if(action==='front')toggleDoor(0);else if(action==='other')changeDoors(otherDoors(s));else if(action==='warning')doorSignal();else if(action==='drive')gearChange(1);else if(action==='neutral')gearChange(0);else if(action==='reverse')gearChange(-1);else if(action==='station')toggleStation();else if(action==='parking')togglePark();else if(action==='demand')demandToggle();else if(action==='photocell')photocellToggle();else if(action==='lights'){if(s.battery){setLightMode(s,(s.lightMode+1)%3);updateHUD();}}else if(action==='interior')toggleInterior();else if(action==='interior-lower')toggleInterior(1);else if(action==='interior-upper')toggleInterior(2);else if(action==='hazard'){s.indicator=s.indicator===3?0:3;updateHUD();}
}
const raycaster=new THREE.Raycaster();
window.addEventListener('pointerdown',e=>{if(!playing||paused||view!=='cockpit'||renderMode!=='webgl'||e.target!==world)return;
 const rect=world.getBoundingClientRect();const point=new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1);
 raycaster.setFromCamera(point,camera);const hit=raycaster.intersectObjects(cockpit.controls,false)[0];if(hit){cockpitAction(hit.object.userData.action);e.preventDefault();}
});
const orbitPointers=new Map();let orbitPinch=0;
window.addEventListener('pointerdown',e=>{if(!playing||paused||view!=='external'||e.target!==world)return;orbitPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(orbitPointers.size===2){const [a,b]=orbitPointers.values();orbitPinch=Math.hypot(a.x-b.x,a.y-b.y);}try{world.setPointerCapture(e.pointerId);}catch(err){}e.preventDefault();});
window.addEventListener('pointermove',e=>{if(!orbitPointers.has(e.pointerId)||view!=='external'||paused)return;const p=orbitPointers.get(e.pointerId);orbitPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(orbitPointers.size===2){const [a,b]=orbitPointers.values(),d=Math.hypot(a.x-b.x,a.y-b.y);if(orbitPinch>0)orbitDistance=clamp(orbitDistance*orbitPinch/Math.max(10,d),8,42);orbitPinch=d;}
 else {orbitAz-=(e.clientX-p.x)*.006;orbitPitch=clamp(orbitPitch+(e.clientY-p.y)*.005,.08,1.14);}
 e.preventDefault();
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(event,e=>{orbitPointers.delete(e.pointerId);orbitPinch=0;});
window.addEventListener('wheel',e=>{if(playing&&!paused&&view==='external'&&e.target===world){orbitDistance=clamp(orbitDistance+e.deltaY*.014,8,42);e.preventDefault();}},{passive:false});
function mirrorSide20(){return held.has('Digit3')?-1:held.has('Digit4')?1:0}
function mirrorRange20(mode){
 const range=Number(settings.renderDistance)||(settings.quality==='low'?380:settings.quality==='high'?OSM_VIEW:560);
 return range*(mode==='reduced'?.25:.5);
}
function driverEye20(state,b){
 const pos=state.vehicleId==='sm11'?[-.69,2.18,-6.43]:state.vehicleId==='ik08'||state.vehicleId==='ik10'?[-.69,2.18,-6.24]:[-.76,2.1,-configFor(state).front+1.23];
 return b.localToWorld(new THREE.Vector3(...pos));
}
function reflectCamera20(cam,rig,eye,range){
 const T=THREE,face=rig.face,center=face.getWorldPosition(new T.Vector3()),q=face.getWorldQuaternion(new T.Quaternion());
 const n=new T.Vector3(0,0,1).applyQuaternion(q),up=new T.Vector3(0,1,0).applyQuaternion(q);
 center.addScaledVector(n,.0047);const distance=eye.clone().sub(center).dot(n);
 if(distance<.03)return false;
 cam.position.copy(eye).addScaledVector(n,-2*distance);cam.up.copy(up);cam.lookAt(cam.position.clone().add(n));cam.updateMatrixWorld(true);
 const g=face.geometry.parameters,near=distance+.001;
 let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
 for(const x of [-g.width/2,g.width/2])for(const y of [-g.height/2,g.height/2]){
  const v=face.localToWorld(new T.Vector3(x,y,.0047)).applyMatrix4(cam.matrixWorldInverse);
  const u=v.x*near/-v.z,w=v.y*near/-v.z;l=Math.min(l,u);r=Math.max(r,u);b=Math.min(b,w);t=Math.max(t,w);
 }
 cam.near=near;cam.far=range;cam.projectionMatrix.makePerspective(l,r,t,b,near,range);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();return true;
}
let headBlend20=0,headSide20=0;
function renderDrivingWorld20(){
 if(vehicle.historic){renderWorld();return}
 // Hide the modern exterior shell for the synthetic dashboard view. Its mirror assemblies remain in the world.
 const rigs=Object.values(vehicle.rigs||{}).map(r=>r.base),saved=bus.children.map(c=>[c,c.visible]);
 bus.visible=true;for(const [c] of saved)if(!rigs.includes(c))c.visible=false;
 try{renderWorld()}finally{for(const [c,v] of saved)c.visible=v;bus.visible=true}
}
function updateCamera(dt){
 s.damage??=newDamage17();
 const base=s.y??osmWorld.heightAt(s.x,s.z);s.y=base;
 vehicle.update(s,dt,roaming()?'SLUŽOBNÁ JAZDA':lineLabel()+'  '+STOPS.at(-1).name.toUpperCase());
 playerLights.update(s,playing&&view==='cockpit',playing,perfFlags.lights,effectsActive(),localDaylight);
 bus.visible=true;mirrors17(dt);if(vehicle.custom20){if(test17){for(const [o] of vehicle.customOriginal20)o.visible=false;vehicle.custom20.visible=true}else{vehicle.custom20.removeFromParent();vehicle.custom20=null;for(const [o,old] of vehicle.customOriginal20)o.visible=old}}
 for(const o of customWorld20)o.visible=Math.hypot(s.x-o.position.x,s.z-o.position.z)<(Number(settings.renderDistance)||560)+100;
 const fx=Math.sin(s.yaw),fz=-Math.cos(s.yaw),rx=Math.cos(s.yaw),rz=Math.sin(s.yaw);
 if(!playing){bus.visible=true;cab.visible=false;camera.position.set(s.x+fx*20+rx*12,base+5.5,s.z+fz*20+rz*12);camera.lookAt(s.x+fx*3,base+1.6,s.z+fz*3);}
 else if(view==='external'){bus.visible=true;cab.visible=false;
 const target=configFor(s).articulated?0:2.5,tx=s.x+fx*target,tz=s.z+fz*target;
 const distance=orbitDistance*Math.cos(orbitPitch),a=s.yaw+orbitAz;
 camera.position.set(tx-Math.sin(a)*distance,Math.max(base+1.7+orbitDistance*Math.sin(orbitPitch),osmWorld.terrain.at(tx-Math.sin(a)*distance,tz+Math.cos(a)*distance)+1.4),tz+Math.cos(a)*distance);camera.lookAt(tx,base+1.65,tz);}
 else{
  bus.visible=true;cab.visible=true;
  const eye=driverEye20(s,bus);camera.position.copy(eye);
  const baseLook=bus.localToWorld(new THREE.Vector3(-.69,2.18-(vehicle.historic?4.8:.26),-configFor(s).front-15));
  camera.lookAt(baseLook);cab.position.copy(eye);cab.quaternion.copy(camera.quaternion);
  if(vehicle.historic){for(const ch of cab.children)ch.visible=false;}
  else {
   // A pillars stay fixed relative to the vehicle at the windshield.
   for(const [i,p] of cockpit.pillars.entries()){
    const wp=bus.localToWorld(new THREE.Vector3(i?1.19:-1.19,2.21,-configFor(s).front+.43));
    p.position.copy(cab.worldToLocal(wp));p.scale.set(.86,.61,.8);
   }
  }
  const side=mirrorSide20();if(side)headSide20=side;
  headBlend20+=(Number(!!side)-headBlend20)*(1-Math.exp(-9*dt));
  const rig=vehicle.rigs?.[headSide20],normal=baseLook.clone().sub(eye).normalize();
  let desired=clamp(s.steer/35,-1,1)*.19*(.3+.7*Math.min(1,Math.abs(s.speed)/4));
  if(held.has('Digit1'))desired=-.75;else if(held.has('Digit2'))desired=.75;
  glance+=(desired-glance)*(1-Math.exp(-dt*5));
  normal.applyAxisAngle(new THREE.Vector3(0,1,0),-glance);
  // Widen the ordinary view enough to contain both physical mirror heads on landscape screens.
  const forward=bus.localToWorld(new THREE.Vector3(0,0,-20)).sub(bus.getWorldPosition(new THREE.Vector3())).normalize();
  let angle=0;for(const r of Object.values(vehicle.rigs)){const v=bus.localToWorld(r.nominal.clone()).sub(eye).normalize();angle=Math.max(angle,Math.acos(clamp(v.dot(forward),-1,1)))}
  const defaultFov=clamp(2*Math.atan(Math.tan(Math.min(1.15,angle+.12))/camera.aspect)*180/Math.PI,vehicle.historic?72:67,100);
  if(rig&&headBlend20>.0001){
   const shifted=eye.clone().add(new THREE.Vector3(headSide20*.16,.02,-.10).applyQuaternion(bus.quaternion));
   camera.position.lerp(shifted,headBlend20);
   const target=s.damage[headSide20]?.attached?rig.face.getWorldPosition(new THREE.Vector3()):bus.localToWorld(rig.nominal.clone());
   normal.lerp(target.sub(camera.position).normalize(),headBlend20).normalize();
  }
  camera.lookAt(camera.position.clone().add(normal));camera.rotateZ(Math.atan(s.roll||0));
  const zoom=defaultFov*(1-headBlend20)+45*headBlend20;
  glanceZoom+=(zoom-glanceZoom)*(1-Math.exp(-dt*9));
 }
 if(!playing||view!=='cockpit'){glance=glancePitch=headBlend20=0;glanceZoom=67;}
 camera.fov=glanceZoom;camera.updateProjectionMatrix();

}
let mapDebug=false,debugAt=0,debugLine=null;
function updateMapDebug(now){$('mapDebug').classList.toggle('hidden',!mapDebug||!playing);if(!mapDebug||!playing){if(debugLine)debugLine.visible=false;return;}if(now-debugAt<550)return;debugAt=now;
 const p=osmWorld.nearest(s.x,s.z,80,s.y),a=osmWorld.controlAhead(s.x,s.z,Math.sin(s.yaw),-Math.cos(s.yaw),65,s.y),park=osmWorld.parkingAt(s.x,s.z);$('mapDebug').textContent=(park?'Parkovisko · ':p?.road.name||'Úsek')+' · '+(p?(roadHalf(p.road,p.u*p.road.len)*2).toFixed(2)+' m / '+p.road.lanes+' pruhy × '+((roadHalf(p.road,p.u*p.road.len)*2-2*ROAD_EDGE)/p.road.lanes).toFixed(2)+' m · OSM '+p.road.way:'mimo cesty')+(a?' · '+(a.control.kind==='signal'?'semafor '+osmWorld.signalState(a.control,startSeconds+s.elapsed):a.control.kind)+' '+Math.round(a.distance)+' m':'')+' · x '+s.x.toFixed(1)+' / z '+s.z.toFixed(1)+' · sklon '+((s.grade||0)*100).toFixed(1)+' % / náklon '+((s.roll||0)*100).toFixed(1)+' % · F3 skryť';
 if(renderMode!=='webgl')return;if(debugLine){scene.remove(debugLine);debugLine.geometry.dispose();debugLine.material.dispose();}const pos=[],colors=[];
 const line=(x,y,z,xx,yy,zz,c)=>{const co=new THREE.Color(c);pos.push(x,y,z,xx,yy,zz);colors.push(co.r,co.g,co.b,co.r,co.g,co.b);};
 for(const t of osmWorld.nearby(s.x,s.z,125)){for(const r of t.roads){if(Math.hypot((r.ax+r.bx)/2-s.x,(r.az+r.bz)/2-s.z)>170)continue;for(const o of [-r.width/2,r.width/2,...Array.from({length:Math.max(0,r.lanes-1)},(_,i)=>laneDivider(r,i+1))])for(let l=0;l<r.len;l+=6){let b=Math.min(l+6,r.len),a0=roadO(r,l,o),a1=roadO(r,b,o);line(r.ax+r.dx*l-r.dz*a0,osmWorld.surfaceBase(r,l,a0)+.47,r.az+r.dz*l+r.dx*a0,r.ax+r.dx*b-r.dz*a1,osmWorld.surfaceBase(r,b,a1)+.47,r.az+r.dz*b+r.dx*a1,Math.abs(o)>=r.width/2-.01?0xfb872f:0x28d9fa);}
 for(const [x,z,id,y] of [[r.ax,r.az,r.idA,r.ay],[r.bx,r.bz,r.idB,r.by]])if(id)line(x,y+.3,z,x,y+1.4,z,0xeca82b);}
 for(const a of t.parking){if(tileIndex(a.cx)!==t.i||tileIndex(a.cz)!==t.j)continue;for(let i=0;i<a.p.length;i++){const u=a.p[i],v=a.p[(i+1)%a.p.length];line(u[0],osmWorld.terrain.at(...u)+.48,u[1],v[0],osmWorld.terrain.at(...v)+.48,v[1],0x41e29e);}}
 for(const a of t.controls)line(a.x,osmWorld.terrain.at(a.x,a.z)+.3,a.z,a.x,osmWorld.terrain.at(a.x,a.z)+3,a.z,0xe044ff);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));debugLine=new THREE.LineSegments(g,new THREE.LineBasicMaterial({vertexColors:true,depthTest:true,transparent:true,opacity:.8}));debugLine.renderOrder=10;scene.add(debugLine);
}
function hardObstacle(parts,y){for(const p of parts){const fx=Math.sin(p.yaw),fz=-Math.cos(p.yaw),rx=Math.cos(p.yaw),rz=Math.sin(p.yaw);for(const a of [-p.halfL*.88,0,p.halfL*.88])for(const b of [-p.halfW*.9,0,p.halfW*.9]){const x=p.x+fx*a+rx*b,z=p.z+fz*a+rz*b,hit=osmWorld.obstacleAt(x,z,y);if(hit)return hit;}}return null;}
const perfFlags={vegetation:true,cars:true,buses:true,rail:true,lights:true,mirrors:true,people:true};
let perfEnabled=false,perfFrame=0,perfLast=performance.now(),perfStats={fps:0,ms:0,calls:0,triangles:0,geometries:0,textures:0},perfPanel=document.createElement('div'),perfText=document.createElement('div'),frameTimes=[],cpuTimes={};
perfPanel.style.cssText='position:fixed;top:8%;left:12px;padding:8px 11px;background:#1a2821ed;color:#e5f1e7;font:12px monospace;white-space:pre;z-index:18;display:none';perfPanel.appendChild(perfText);document.body.appendChild(perfPanel);
const perfButtons={};for(const [k,name] of Object.entries({vegetation:'Vegetácia',cars:'Autá',buses:'MHD',rail:'Vlaky',lights:'Svetlá',mirrors:'Zrkadlá',people:'Ľudia'})){const btn=document.createElement('button');btn.textContent=name;btn.style.cssText='font:11px monospace;padding:4px;margin:2px;';btn.onclick=()=>{if(['cars','buses','rail'].includes(k)&&mode!=='free')return;perfFlags[k]=!perfFlags[k];btn.style.opacity=perfFlags[k]?1:.45;};perfPanel.appendChild(btn);perfButtons[k]=btn;}
function togglePerformance(){perfEnabled=!perfEnabled;perfPanel.style.display=perfEnabled?'block':'none';}
window.addEventListener('keydown',e=>{if(e.code==='F4'){e.preventDefault();if(!e.repeat)togglePerformance();}});
function perfTick(now,ms){perfFrame++;frameTimes.push(ms);if(frameTimes.length>120)frameTimes.shift();if(now-perfLast>=600){const fps=perfFrame*1000/(now-perfLast),ri=renderer.info,sorted=frameTimes.slice().sort((a,b)=>a-b),ws=osmWorld.streamStats();perfStats={fps:Math.round(fps*10)/10,ms:Math.round(1000/Math.max(.01,fps)*10)/10,p95:Math.round(sorted[Math.floor((sorted.length-1)*.95)]||0),worst:Math.round(sorted.at(-1)||0),calls:ri?.render.calls||0,triangles:ri?.render.triangles||0,geometries:ri?.memory.geometries||0,textures:ri?.memory.textures||0,stream:ws,cpu:{...cpuTimes}};if(playing&&settings.quality==='auto'){fxLow=fps<24?fxLow+1:0;fxHigh=fps>36?fxHigh+1:0;if(fxLow>=5&&adaptiveScale>.65){adaptiveScale=Math.max(.65,adaptiveScale-.12);fxLow=0;renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.15)*adaptiveScale);renderer.setSize(innerWidth,innerHeight,false);}if(fxHigh>=12&&adaptiveScale<1){adaptiveScale=Math.min(1,adaptiveScale+.10);fxHigh=0;renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.15)*adaptiveScale);renderer.setSize(innerWidth,innerHeight,false);}}perfLast=now;perfFrame=0;if(perfEnabled){perfText.textContent='FPS '+perfStats.fps+' · '+perfStats.ms+' ms · p95 '+perfStats.p95+' / max '+perfStats.worst+' ms\nVolania '+perfStats.calls+' · trojuholníky '+perfStats.triangles.toLocaleString('sk-SK')+'\nGeometrie '+perfStats.geometries+' · textúry '+perfStats.textures+'\nSektory '+osmWorld.loaded.size+' · čaká '+ws.pending+' · zeleň '+ws.plants+' / '+ws.plantJobs+'\nCPU ms: '+Object.entries(cpuTimes).map(([k,v])=>k+' '+v.toFixed(1)).join(' · ')+'\nPremávka: vypínače len vo voľnej jazde';for(const k of ['cars','buses','rail']){perfButtons[k].disabled=mode!=='free';perfButtons[k].style.opacity=perfFlags[k]?1:.45;}}}}
let lastStaticContact=-100,waitingAt=-1000,lastDoorFault=0;
// Directional radar: charge only once on crossing its detection plane.
function checkSpeedRadar(before){if(!playing||paused)return;for(const r of osmWorld.radars||[]){const d0=(before.x-r.x)*r.fx+(before.z-r.z)*r.fz,d1=(s.x-r.x)*r.fx+(s.z-r.z)*r.fz,lat=(s.x-r.x)*-r.fz+(s.z-r.z)*r.fx;if(d0>=0||d1<0||Math.abs(lat)>r.width/2+.5||Math.abs(s.y-osmWorld.surfaceAt(r.x,r.z,null,r.road.way))>2||Math.abs(s.speed)*3.6<=r.limit+5)continue;s.radarCooldown??={};if((s.radarCooldown[r.id]??-1000)+60>s.elapsed)continue;s.radarCooldown[r.id]=s.elapsed;const excess=Math.round(Math.abs(s.speed)*3.6-r.limit),fine=excess>25?80:excess>15?50:25;s.radarFines=(s.radarFines||0)+fine;if(sessionCareer){career.balance-=fine;persistCareer();bankrupt();}tell('Radar Sever: prekročenie o '+excess+' km/h. Pokuta '+euro(fine)+'.',true);}}
function tick(now){
 frameId=requestAnimationFrame(tick);const raw=Math.max(.001,(now-(tickAt||now-16))/1000),dt=Math.min(.25,raw);tickAt=now;let stamp=performance.now();
 busAudio.update(s,playing&&!paused&&!s.done,settings.sound,held.has('KeyH'));
 if(playing&&!paused&&!s.done){
  if(raw>dt&&raw<3&&!document.hidden)s.elapsed+=raw-dt;
  const before=busSections(s),oldPosition={x:s.x,z:s.z,yaw:s.yaw,trailerYaw:s.trailerYaw,articulation:s.articulation,y:s.y,surfaceContactY:s.surfaceContactY};
  let left=dt;while(left>0&&!paused&&!s.done){const h=Math.min(left,1/60);left-=h;const dyn=driveStep(s,h,held);projection=nearest(s.x,s.z);lastStreet=osmWorld.nearest(s.x,s.z,65,s.y);s.surfaceContactY=osmWorld.heightAt(s.x,s.z,s.surfaceContactY??s.y);s.offroad=osmWorld.drivableAt(s.x,s.z,s.y)<-1.7;s.lastAcc=dyn.accel;evaluate(h,dyn);
   // Delayed door closure can finish a stop without another button press.
   flushDoorAlarm();if(s.doorFaultSeq!==lastDoorFault){lastDoorFault=s.doorFaultSeq;tell('Porucha dverí – nedovreli sa. Zopakuj zatváranie N/M.',true);}if(dyn.doorsClosed)maybeServiceStop();
  }
  if(!paused&&!s.done&&Math.abs(s.speed)>.5&&osmWorld.drivableAt(s.x,s.z,s.y)<1.2){const hit=hardObstacle(busSections(s),s.y);if(hit&&!hardObstacle(before,oldPosition.y)){Object.assign(s,oldPosition);s.speed=0;s.pedal=0;setManualStation(s,true);projection=nearest(s.x,s.z);if(s.elapsed-lastStaticContact>5){lastStaticContact=s.elapsed;if(!roaming()||mode==='trial'){s.collisions++;bad('safety',10,'Kontakt s objektom: '+hit+'.');}tell('Pozor, '+hit+'. Zapni spiatočku, ak potrebuješ odísť.',true);}}}
  checkSpeedRadar(oldPosition);sampleVehicleSurface(dt);physical17(oldPosition,dt);cpuTimes.fyzika=performance.now()-stamp;stamp=performance.now();
  flushDoorAlarm();
  if(!paused&&!s.done){
   railTraffic.update(s,dt,settings.traffic&&(mode!=='free'||perfFlags.rail),startSeconds+s.elapsed,camera);busTraffic.update(s,dt,settings.traffic&&(mode!=='free'||perfFlags.buses),startSeconds+s.elapsed,(mode!=='free'||perfFlags.cars)?ambientTraffic.cars:[],camera);ambientTraffic.update(s,dt,settings.traffic&&(mode!=='free'||perfFlags.cars),startSeconds+s.elapsed,(mode!=='free'||perfFlags.buses)?busTraffic.buses:[]);
   if(settings.traffic&&(mode!=='free'||perfFlags.buses)){for(const hit of busTraffic.contacts(s,before,dt)){if(hit.fault==='driver'){s.speed=0;s.pedal=0;setManualStation(s,true);tell('Kontakt s autobusom MHD.',true);}else tell('Kontakt s AI autobusom – bez pokuty.',true);busTraffic.clearContact(hit.index);}}
   if(settings.traffic&&(mode!=='free'||perfFlags.cars)){for(const hit of ambientTraffic.contacts(s,before,dt)){
    s.trafficIncidents++;
    if(hit.fault==='driver'){s.collisions++;s.speed=0;s.pedal=0;setManualStation(s,true);bad('safety',15,'Kontakt spôsobený autobusom. Zastav a skontroluj okolie.');}
    else{
     if(hit.fault==='ai')s.otherFault++;else s.uncertainIncidents++;
     s.events.push({time:Math.round(s.elapsed),type:'traffic',text:hit.fault==='ai'?'Kontakt spôsobilo auto AI.':'Nejednoznačný kontakt v premávke.'});
     tell(hit.fault==='ai'?'Auto AI narazilo do autobusu. Bez penalizácie.':'Nejasný kontakt v premávke. Bez penalizácie.',true);
     // Hold the AI car briefly after contact instead of deleting it in view.
     ambientTraffic.clearContact(hit.index);
    }
   }}
   if(s.pedal>8&&Math.abs(s.speed)<.25&&performance.now()-lastBlockNotice>3500){
    const reason=driveBlock(s);if(reason){lastBlockNotice=performance.now();tell(reason,true);}
   }
  }
  cpuTimes.AI=performance.now()-stamp;stamp=performance.now();
  if(mode==='training'&&s.departed&&coachStage===0){coachStage=1;tell(touchEnabled?'Obslúž východiskovú zastávku, potom sa drž zelenej čiary. Pusti plyn a podrž Brzda, keď potrebuješ spomaliť.':'Obslúž východiskovú zastávku, potom sa drž zelenej čiary. Šípka dole vyberá brzdu, Q pridáva a A uberá.');}
  if(now-hudAt>200){updateHUD();hudAt=now;}if(view==='cockpit')cockpit.updateGauges(s);else $('speed').textContent=Math.round(Math.abs(s.speed)*3.6);cpuTimes.UI=performance.now()-stamp;if(sessionCareer&&s.elapsed-(s.lastCareSave||0)>20){s.lastCareSave=s.elapsed;persistCare();}
 }else if(!playing){ambientTraffic.visibility(false);busTraffic.visibility(false);railTraffic.visibility(false);}
 if(instrUntil&&now>instrUntil){$('instructor').classList.add('hidden');instrUntil=0;}
 routeRibbon.visible=settings.route&&['line','training','trial','deadhead'].includes(mode);if(!vehicle.historic)updateSalon(vehicle,s);
 updateCamera(dt);
 updateMapDebug(now);
 stamp=performance.now();if(renderMode==='webgl'){const lookAhead=roaming()?[]:[90,180,270].map(x=>route.at(Math.min(TOTAL,projection.s+x)));osmWorld.stream(s.x,s.z,settings.quality==='low',+settings.renderDistance||0,true,s.yaw,settings.quality,{lookAhead,vegetation:perfFlags.vegetation});if(now-waitingAt>350){updateDaylight(startSeconds+s.elapsed);osmWorld.updateSignals(startSeconds+s.elapsed);osmWorld.updateWaiting(s,route,roaming(),freeServed,playing);waitingAt=now;}for(const v of osmWorld.loaded.values()){const q=v.group.userData.waiting;if(q)q.mesh.visible=!s.emptyRun&&perfFlags.people&&Math.hypot((v.tile.i+.5)*OSM_TILE-s.x,(v.tile.j+.5)*OSM_TILE-s.z)<330;}}cpuTimes.stream=performance.now()-stamp;stamp=performance.now();
 try{
  if(renderer.info){renderer.info.autoReset=false;renderer.info.reset();}
  if(renderMode==='webgl'&&playing&&settings.mirrors!=='off'&&perfFlags.mirrors)cockpit.renderMirrors(renderer,scene,bus,s,now,settings.mirrors,view==='cockpit'?camera.position:driverEye20(s,bus));
  if(renderMode==='webgl'&&playing&&view==='cockpit'){
   const prevAuto=renderer.autoClear;
   try{renderDrivingWorld20();cab.visible=true;cabAmbient.intensity=.22+localDaylight*1.88+(s.interiorLights&&s.battery?.35:0);cabSun.intensity=.08+localDaylight*1.22;renderer.autoClear=false;renderer.clearDepth();renderer.render(cabinScene,camera);}
   finally{renderer.autoClear=prevAuto;cab.visible=true;}
  }else renderWorld();
 }catch(e){if(renderMode==='webgl'){try{console.warn('Martin SIM render fallback:',e);useFallback();renderer.render(scene,camera);}catch(err){cancelAnimationFrame(frameId);window.martinStartupError(err);}}else{cancelAnimationFrame(frameId);window.martinStartupError(e);}}
 cpuTimes.render=performance.now()-stamp;perfTick(now,raw*1000);
}
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();positionDashboard();renderer.setSize(innerWidth,innerHeight,false);});
saveSettings();if(typeof PROJECT_DATA!=='undefined'&&typeof location!=='undefined'){
 const params=new URLSearchParams(location.search),id=params.get('test');if(id&&BUS_CONFIG[id]&&id!=='ikarus'){$('vehicle').value=id;setMode('free',true);$('vehicle').onchange()}
}
requestAnimationFrame(tick);window.martinReady=true;updateMenuCareer();$('bootStatus').textContent=renderMode==='canvas'?'Úsporné 3D zobrazenie':'Pripravené na jazdu';
// Small test/debug interface: read-only snapshot for automated testing, no cheat controls.
window.addEventListener('pagehide',persistCare);
window.martinSim={snapshot:()=>({performance:{...perfStats},state:structuredClone(s),variant:routeOption(),routeId:route.id,routeLength:TOTAL,stopCount:STOPS.length,map:{roads:MARTIN_DATA.roads.length,buildings:MARTIN_DATA.buildings.length,stops:MARTIN_DATA.stops.length,tiles:osmWorld.loaded.size,heightAMSL:Math.round((s.y||0)+350),waitingPeople:osmWorld.waitingCount(),stopAssets:osmWorld.stopAssets.length,bridges:osmWorld.roads.filter(r=>r.bridge).length,parking:osmWorld.parking.length,fuelStations:osmWorld.fuelStations.length,controls:osmWorld.controls.length,railCrossings:osmWorld.railwayCrossings.length,specialBuildings:osmWorld.buildings.filter(b=>b.special).length,aiBuses:busTraffic.buses.filter(Boolean).length},mode,paused,playing,audio:busAudio.status(),glance,mirrorFrames:cockpit.mirrorFrames(),trafficModels:ambientTraffic.cars.filter(Boolean).map(c=>c.model),aiBuses:busTraffic.buses.filter(Boolean).map(b=>({type:b.busType,line:b.route.line,next:b.route.stops[b.next]?.name,speed:b.speed,doors:b.doors,x:b.x,z:b.z,lod:b.lod,variant:b.variant,dir:b.dir,progress:b.progress})),trains:railTraffic.trains.map(t=>({cars:t.cars,path:t.path.id,progress:t.progress,dir:t.dir,lod:t.lod,speed:t.speed,dwell:t.dwell})),trafficCount:settings.traffic?ambientTraffic.cars.filter(Boolean).length:0,view,orbitAz,orbitDistance,career:{...career},projection:{...projection}}),mapAudit:()=>({stops:osmWorld.stopAssets.map(a=>({id:a.st.id,anchorId:a.anchorId,name:a.name,way:a.n.road.way,hw:a.n.road.hw,x:a.x,z:a.z})),lanes:osmWorld.roads.map(r=>({way:r.way,lanes:r.lanes,width:r.width,minWidth:Math.min(roadHalf(r,0),roadHalf(r,r.len))*2}))}),career:()=>({...career}),version:'0.10.016',renderer:()=>renderMode};
