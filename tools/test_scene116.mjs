import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import * as S from '../src/engine/simulation.mjs';
import * as THREE from '../vendor/three.module.js';
const require=createRequire(import.meta.url),{createCanvas}=require('@napi-rs/canvas');
globalThis.document={createElement(type){if(type==='canvas')return createCanvas(1,1);throw Error(type);}};
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),data=JSON.parse(read('data/martin.json')),TERRAIN_DATA=JSON.parse(read('data/terrain.json'));
const api=new Function('THREE','clamp','approach','STOP_MINUTES','TERRAIN_DATA','configFor','resetState',['terrain','scenery','visuals','city-assets','neighborhood-assets','landmarks','industry','map-world','map-route','vehicle','bus-traffic','rail-traffic','performance-run','traffic'].map(n=>read('src/'+n+'.mjs')).join('\n')+`
const material=(c,opts={})=>new THREE.MeshStandardMaterial({color:c,...opts}),flat=c=>new THREE.MeshBasicMaterial({color:c}),meshBox=(p,w,h,d,x,y,z,mat)=>{let o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);p.add(o);return o;};
return {dayNightFactors,roadPoint,roadModules,moduleBounds,makeTrafficGraph,laneMovements,routeGuidePoint,movementLane,routeLaneOffset,trafficSignalPhase,roadO,laneTransition,roadGraph,makeNavigationRoute,buildMapWorld,makeLineRoute,routeCatalog,roadHalf,makeRailPaths,buildRailTraffic,weightedBusType,feliciaVehicle,feliciaLOD,makeDMJ,industrialType,INDUSTRY_PROPS,INDUSTRY_TYPES,emitIndustryProp,performanceOrigin,atPerformanceOrigin,resetPerformanceTrip,eligiblePerformance,busVisualLOD};`)(THREE,S.clamp,S.approach,S.STOP_MINUTES,TERRAIN_DATA,S.configFor,S.resetState);



const w=api.buildMapWorld(data,new THREE.Scene());



const signals=w.controls.filter(c=>c.kind==='signal'&&c.signX!==null);assert(signals.length);
const c=signals.find(c=>(c.dir===1?c.road.forward:c.road.backward)>1)||signals[0];
w.stream(c.x,c.z,true,80,false,0,'auto',{budget:100000,vegetation:false});
w.setDaylight(0);w.updateSignals(12345);
const heads=[...w.loaded.values()].flatMap(v=>v.group.userData.signalDisplays||[]);assert(heads.length&&heads.some(h=>Object.keys(h.hoods).length));assert(heads.some(h=>Object.values(h.glows).some(g=>g.visible)));
console.log('PASS scene construction with',heads.length,'signals and actual meshes; lit glow sprites',heads.reduce((n,h)=>n+Object.values(h.glows).filter(g=>g.visible).length,0));
assert(w.radars.length===1,'radar generated');assert(w.controls.some(c=>c.kind==='speed'));assert(w.controls.some(c=>c.kind==='crosswalk'));
assert(w.roads.filter(r=>['196217649','261120399'].includes(r.way)).every(r=>r.lanes>=3));
const flat=w.roads.filter(r=>!r.bridge&&Math.hypot(r.ax+468,r.az+1128)<45&&Math.hypot(r.bx+468,r.bz+1128)<45);assert(flat.length>5);assert(Math.max(...flat.flatMap(r=>[w.surfaceBase(r,0),w.surfaceBase(r,r.len)]))-Math.min(...flat.flatMap(r=>[w.surfaceBase(r,0),w.surfaceBase(r,r.len)]))<.01);
const glows=[...w.loaded.values()].flatMap(v=>v.group.userData.nightGlows||[]);assert(glows.length&&glows.some(g=>g.visible));w.setDaylight(1);assert(glows.every(g=>!g.visible));
console.log('PASS 0.10.016 radar, crosswalk and speed signs, connected lane corridor, bypass level platform, night glow batches:',glows.length);
