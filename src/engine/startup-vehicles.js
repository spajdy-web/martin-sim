const vehicles={urbanway:makeUrbanwayR4(true),ikarus:makeIkarus(),sor:makeSOR(0,true)};
// Painted bus bays on the concrete apron, independent of generic car parking stripes.
const depotMarks=new THREE.Group();for(const [x,z,len] of [[-787,-853,14],[-797,-836,19],[-787,-877,14],[-797,-882,14]]){
 for(const dx of [-1.85,1.85]){const xx=x+dx,yy=osmWorld.heightAt(xx,z)+.03;meshBox(depotMarks,.10,.018,len,xx,yy,z,flat(0xecebdd));}
 meshBox(depotMarks,3.8,.018,.10,x,osmWorld.heightAt(x,z+len/2)+.03,z+len/2,flat(0xecebdd));
}scene.add(depotMarks);
const parkedBuses=[];
for(const [id,x,z,yaw] of [['urbanway',-787,-850,-.25],['ikarus',-798,-834,-.25]]){const model=id==='urbanway'?makeUrbanway():makeIkarus(),state=resetState(id);Object.assign(state,{x,z,y:osmWorld.heightAt(x,z),yaw,trailerYaw:yaw});model.update(state,0,'VOZOVŇA');scene.add(model.bus);parkedBuses.push({id,x,z,yaw,model});}
let vehicle=vehicles.urbanway,bus=vehicle.bus;for(const v of Object.values(vehicles)){v.bus.visible=v===vehicle;scene.add(v.bus);}
function selectVehicle(id){if(BUS_CONFIG[id]?.historical&&!vehicles[id]){vehicles[id]=makeHistoric17(id);scene.add(vehicles[id].bus)}if(id==='crossway'&&!vehicles.crossway){vehicles.crossway=makeCrossway(0,true);scene.add(vehicles.crossway.bus);cockpits.crossway=buildCabin(false,false,true);cabinScene.add(cockpits.crossway.cab);mountCabin22(vehicles.crossway,cockpits.crossway,"crossway");}vehicle=vehicles[id]||vehicles.urbanway;bus=vehicle.bus;for(const v of Object.values(vehicles))v.bus.visible=v===vehicle;for(const c of Object.values(cockpits))c.cab.visible=false;cockpit=id==='crossway'?cockpits.crossway:id==='sor'?cockpits.sor:id==='urbanway'?cockpits.urban:cockpits.generic;cab=cockpit.cab;dashCanvas=cockpit.dashCanvas;pcCanvas=cockpit.pcCanvas;positionDashboard();}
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
 vehicle.customOriginal20=bus.children.filter(o=>o!==cockpit.worldMount&&!Object.values(vehicle.rigs||{}).some(r=>r.base===o)).map(o=>[o,o.visible]);
 bus.add(wrap);vehicle.custom20=wrap;
}
const busAudio=makeBusAudio();
window.addEventListener('pointerdown',()=>{if(playing&&settings.sound&&(busAudio.status().state!=='running'||busAudio.status().backend==='HTML Audio'))busAudio.kick(s,true);},{passive:true});
window.addEventListener('keydown',()=>{if(playing&&settings.sound&&(busAudio.status().state!=='running'||busAudio.status().backend==='HTML Audio'))busAudio.kick(s,true);},{passive:true});
const cockpits={generic:buildCabin(),sor:buildCabin(true),urban:buildCabin(false,true)};let cockpit=cockpits.urban,cab=cockpit.cab,dashCanvas=cockpit.dashCanvas,pcCanvas=cockpit.pcCanvas;for(const c of Object.values(cockpits)){c.cab.visible=false;}mountUrbanwayR4(vehicles.urbanway,cockpits.urban);mountCabin22(vehicles.sor,cockpits.sor,"sor");const playerLights=buildPlayerLights(scene);let worldFX=null,fxThrottled=false,fxLow=0,fxHigh=0,adaptiveScale=1;function effectsActive(){return settings.effects!==false;}
