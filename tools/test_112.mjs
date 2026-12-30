import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import * as S from '../src/engine/simulation.mjs';
import * as THREE from '../vendor/three.module.js';
const require=createRequire(import.meta.url),{createCanvas}=require('@napi-rs/canvas');
globalThis.document={createElement(type){if(type==='canvas')return createCanvas(1,1);throw Error(type);}};
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),data=JSON.parse(read('data/martin.json')),TERRAIN_DATA=JSON.parse(read('data/terrain.json'));
const api=new Function('THREE','clamp','approach','STOP_MINUTES','TERRAIN_DATA','configFor','resetState',['terrain','scenery','city-assets','neighborhood-assets','landmarks','industry','map-world','map-route','vehicle','bus-traffic','rail-traffic','performance-run'].map(n=>read('src/'+n+'.mjs')).join('\n')+`
const material=(c,opts={})=>new THREE.MeshStandardMaterial({color:c,...opts}),flat=c=>new THREE.MeshBasicMaterial({color:c}),meshBox=(p,w,h,d,x,y,z,mat)=>{let o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);p.add(o);return o;};
return {movementLane,routeLaneOffset,trafficSignalPhase,roadO,laneTransition,roadGraph,makeNavigationRoute,buildMapWorld,makeLineRoute,routeCatalog,roadHalf,makeRailPaths,buildRailTraffic,weightedBusType,feliciaVehicle,feliciaLOD,makeDMJ,industrialType,INDUSTRY_PROPS,INDUSTRY_TYPES,emitIndustryProp,performanceOrigin,atPerformanceOrigin,resetPerformanceTrip,eligiblePerformance,busVisualLOD};`)(THREE,S.clamp,S.approach,S.STOP_MINUTES,TERRAIN_DATA,S.configFor,S.resetState);



const w=api.buildMapWorld(data,new THREE.Scene());

const c={group:{id:'17'},axis:0};
for(const [t,state] of [[0,'redamber'],[2,'green'],[25,'green'],[28,'amber'],[30,'red'],[63,'red'],[64,'redamber']])assert.equal(api.trafficSignalPhase(c,t).state,state);
for(let t=0;t<64;t+=.25){const a=api.trafficSignalPhase(c,t),b=api.trafficSignalPhase({...c,axis:1},t);assert(!(a.green&&b.green));}
assert.equal(api.movementLane({forward:2,turnF:['left','through']},1,'left'),1);
assert.equal(api.movementLane({forward:2,turnF:['through','right']},1,'through'),1);
assert.equal(api.movementLane({backward:2,turnB:['left','through']},-1,'left'),1);
const under=w.roads.filter(r=>r.way==='293826017');assert(under.length>0&&under.every(r=>r.underpass&&r.cutA>5&&r.cutB>5));
const clearances=under.map(r=>w.terrain.at((r.ax+r.bx)/2,(r.az+r.bz)/2)-(r.ay+r.by)/2);assert(clearances.every(x=>x>3.7),clearances);
const taper=w.roads.filter(r=>r.moduleProfile.length>1);assert(taper.length>0);for(const r of taper){for(const l of [0,r.len])assert(api.roadO(r,l,r.width/2)>api.roadO(r,l,-r.width/2));}
assert(w.controls.some(c=>c.id.startsWith('generated:yield:')));assert(w.controls.some(c=>c.kind==='priority'));assert(w.controls.some(c=>c.kind==='lanes'));assert(w.buildings.some(b=>b.special==='railHalt'));assert(w.buildings.some(b=>b.special==='school'));assert(w.buildings.some(b=>b.special==='restaurant'));
console.log('PASS 0.10.012 signal phases, no conflicting green, lane selection, '+taper.length+' continuous module transitions, '+under.length+' underpass segments, clearance',clearances,'generated signs and building categories');
