import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import * as S from '../src/engine/simulation.mjs';
import * as THREE from '../vendor/three.module.js';
const require=createRequire(import.meta.url),{createCanvas}=require('@napi-rs/canvas');
globalThis.document={createElement(type){if(type==='canvas')return createCanvas(1,1);throw Error(type);}};
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),data=JSON.parse(read('data/martin.json')),TERRAIN_DATA=JSON.parse(read('data/terrain.json'));
const api=new Function('THREE','clamp','approach','STOP_MINUTES','TERRAIN_DATA',['terrain','scenery','city-assets','neighborhood-assets','landmarks','map-world','map-route','vehicle','bus-traffic','rail-traffic'].map(n=>read('src/'+n+'.mjs')).join('\n')+`
const material=(c,opts={})=>new THREE.MeshStandardMaterial({color:c,...opts}),flat=c=>new THREE.MeshBasicMaterial({color:c}),meshBox=(p,w,h,d,x,y,z,mat)=>{let o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);p.add(o);return o;};
return {buildMapWorld,makeLineRoute,routeCatalog,roadHalf,makeRailPaths,buildRailTraffic,weightedBusType,feliciaVehicle,feliciaLOD,makeDMJ};`)(THREE,S.clamp,S.approach,S.STOP_MINUTES,TERRAIN_DATA);
const world=api.buildMapWorld(data,new THREE.Scene()),route=api.makeLineRoute(data,'13638317'),end=route.stops.at(-1),p=route.at(end.s);
assert.equal(end.name,'Bystrička, Lázky');
for(const [x,z] of [[-4034,565],[-4032,575],[-4022,579]]){assert(world.parkingAt(x,z)?.terminal);assert(world.drivableAt(x,z)>0);assert(world.serviceMetrics(end,p,{x,z},{x,z}).ok);}
// Sample populated tiles from corridors, and independently verify every retained plant.
let count=0,tiles=0;for(const t of world.tiles.values()){if(!t.landLines.some(r=>r.kind==='rail'||r.kind==='waterline')||tiles>=140)continue;tiles++;for(const p of world.plantsFor(t)){assert(!world.plantForbidden(p.x,p.z,p.r),JSON.stringify(p));count++;}}
assert(count>0);console.log('Vegetation audit:',count,'plants in',tiles,'rail/water corridor tiles');
const bridges=world.roads.filter(r=>r.bridge);assert(bridges.length>0);assert(bridges.every(r=>Number.isFinite(r.ay)&&Number.isFinite(r.by)));let maxGap=0;const joints=new Map();for(const r of world.roads)for(const [id,y] of [[r.idA,r.ay],[r.idB,r.by]])if(id){if(joints.has(id))maxGap=Math.max(maxGap,Math.abs(joints.get(id)-y));else joints.set(id,y);}
assert(maxGap<1e-6);console.log('Bridge sections',bridges.length,'shared node gap',maxGap);
const html=read('src/index.template.html'),choices=html.match(/<select id="spawnLocation">([\s\S]*?)<\/select>/)[1].match(/<option>[^<]+<\/option>/g).map(s=>s.slice(8,-9));
for(const name of choices.filter(n=>!n.includes('Vozovňa'))){const p=world.spawn(name);assert(Number.isFinite(p.x)&&Number.isFinite(p.z)&&world.drivableAt(p.x,p.z)>0,name+JSON.stringify(p));assert(p.stop!=='Martin',name);console.log('spawn',name,'→',p.stop,p.road);}
for(const n of [2,3])for(const detail of [true,false]){const m=api.makeDMJ(n,detail);assert.equal(m.modules.length,n);assert.equal(m.bogies.length,n+1);let offset=-m.length/2;for(let i=0;i<n-1;i++){offset+=m.modules[i].L;assert(Math.abs(m.bogies[i+1].offset-offset)<1e-8);} }
for(const r of world.nearby(-4033,562,110).flatMap(t=>t.roads).filter(r=>Math.hypot((r.ax+r.bx)/2+4033,(r.az+r.bz)/2-562)<110)){assert(Math.max(r.offA,r.offB)<4,JSON.stringify(r));}
const wide=world.roads.filter(r=>['1017791186','1017855246'].includes(r.way));assert(wide.length&&wide.every(r=>r.width>=8.4));
const kos=world.roads.filter(r=>['34551688','34551689','34551690','34551691','34551692','34551693','35547667','35547668','196217648','196217649','200356869','261120399','304853276','304853279'].includes(r.way));
console.log('Košúty height spread',Math.min(...kos.map(r=>Math.min(r.ay,r.by))),Math.max(...kos.map(r=>Math.max(r.ay,r.by))));assert(kos.every(r=>Math.abs(r.ay-r.by)/r.len<.12));
for(const [x,z] of [[-4033,562],[-20,-5596],[600,-3080]]){const t=world.tiles.get(Math.floor(x/240)+','+Math.floor(z/240)),ground=world.groundFor(t),r=world.nearest(x,z,20);assert(r);const h=world.surfaceAt(r.x,r.z);assert(ground.at(r.x,r.z)<h+.02||r.road.bridge);console.log('site',x,z,'road',h,'terrain',ground.at(r.x,r.z));}
const weights=world.stopAssets.filter(a=>/žel. stanica|Lázky|Nemocnica|Hotel Turiec/.test(a.name)).map(a=>[a.name,a.demandWeight]);console.log('Demand weights',weights);assert(weights.some(([n,w])=>n.includes('žel. stanica')&&w===3));assert(weights.some(([n,w])=>n.includes('Lázky')&&w<1));
let s=S.resetState('sor');assert.equal(s.condition,30);assert.equal(s.fuel,49.5);let healthy=S.resetState('urbanway');s.air1=healthy.air1=9.5;s.air2=healthy.air2=9.5;S.updateAir(s,60);S.updateAir(healthy,60);assert(s.air1<healthy.air1&&s.air2<healthy.air2);
s.air1=s.air2=9.5;s.airReady=true;s.battery=true;s.engine=true;let failures=0;
for(let i=0;i<80;i++){s.air1=s.air2=9.5;s.airReady=true;S.applyDoors(s,[0],true);S.scheduleDoorClose(s,[0]);S.advanceDoorTimers(s,2);if(s.doors[0]){failures++;S.scheduleDoorClose(s,[0]);S.advanceDoorTimers(s,2);assert(!s.doors[0]);}}
assert(failures>0&&failures<80);s.engine=false;assert(S.performService(s,'inspection',{balance:200},false).ok);assert.equal(s.condition,100);for(let i=0;i<20;i++){s.air1=s.air2=9.5;s.airReady=true;S.applyDoors(s,[0],true);S.scheduleDoorClose(s,[0]);S.advanceDoorTimers(s,2);assert(!s.doors[0]);}
let riders=S.resetState('urbanway');riders.tripSeed=9;const w=[1,3,.6,2,1.3,1];for(let i=0;i<w.length;i++){S.seedDemand(riders,i,i===w.length-1,{sequence:i,weight:w[i],weights:w});assert(riders.alightCount<=riders.passengers);assert(riders.passengers-riders.alightCount+riders.boardCount<=80);S.completePassengers(riders);assert.equal(riders.passengers,riders.passengerDestinations.length);assert(riders.passengerDestinations.every(x=>x>i&&x<w.length));}assert.equal(riders.passengers,0);assert(riders.carried>0);
for(const n of [2,3]){const m=api.makeDMJ(n,true);assert(m.modules.every(a=>a.g.userData.doorPairs===1));assert(m.length<(n===2?39.8:59));}
console.log('PASS 0.10.007: critical map sites, passenger destinations, worn SOR, repair, DMJ articulation. Door failures:',failures);
