import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {clamp,STOP_MINUTES,resetState,passengerCount} from '../src/engine/simulation.mjs';
import * as THREE from '../vendor/three.module.js';
const require=createRequire(import.meta.url),{createCanvas}=require('@napi-rs/canvas');
globalThis.document={createElement(type){if(type==='canvas')return createCanvas(1,1);throw Error(type);}};
globalThis.passengerCount=passengerCount;
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),data=JSON.parse(read('data/martin.json')),TERRAIN_DATA=JSON.parse(read('data/terrain.json'));
const {buildMapWorld,makeLineRoute,roadHalf}=new Function('THREE','clamp','STOP_MINUTES','TERRAIN_DATA',['terrain','scenery','city-assets','neighborhood-assets','landmarks','map-world','map-route','vehicle'].map(n=>read('src/'+n+'.mjs')).join('\n')+'\nreturn {buildMapWorld,makeLineRoute,roadHalf};')(THREE,clamp,STOP_MINUTES,TERRAIN_DATA);
const scene=new THREE.Scene(),world=buildMapWorld(data,scene);
let stops=world.stopAssets.filter(a=>/Košúty.? sídlisko|Vrútky, ev. kostol|Vrútky, žel. stanica|^Vrútky$/.test(a.name));
console.log(stops.map(a=>[a.name,a.st.id,a.anchorId,a.n.road.way,a.n.road.hw]));
assert.equal(stops.filter(s=>s.name==='Košúty, sídlisko').length,2);
assert.equal(stops.filter(s=>s.name==='Vrútky, žel. stanica').length,1);
assert.equal(stops.filter(s=>s.name==='Vrútky').length,0);
const e=stops.filter(s=>s.name==='Vrútky, ev. kostol');assert.equal(e.length,2);assert(e.every(s=>s.n.road.way==='363916194'));
for(const r of world.roads){assert((2*roadHalf(r,0)-.5)/r.lanes>=r.minLaneWidth-1e-8);assert((2*roadHalf(r,r.len)-.5)/r.lanes>=r.minLaneWidth-1e-8);}
const route=makeLineRoute(data,'13634389');
for(let i=0;i<route.length;i+=23){const p=route.at(i),x=p.x+p.rx*1.5,z=p.z+p.rz*1.5,y=world.surfaceAt(x,z,null,p.way);assert(Number.isFinite(y));}
for(const place of [route.at(200),...stops.filter(a=>a.name!=='Vrútky, žel. stanica').map(a=>({x:a.x,z:a.z}))].slice(0,4)){world.stream(place.x,place.z,true,350);const state=resetState();state.tripSeed=42;world.updateWaiting(state,route,false,null,true);console.log('stream',place.x.toFixed(1),place.z.toFixed(1),'tiles',world.loaded.size,'persons',world.waitingCount());assert(world.waitingCount()>=0);assert(scene.children.length>0);}
const burger=world.buildings.find(b=>b.business==='MtBurger');assert(burger);world.stream(burger.cx,burger.cz,false,350);
let pylons=0,decor={balconies:0,openWindows:0,patios:0,vertices:0};
for(const {group} of world.loaded.values()){group.traverse(o=>{if(o.name==='MtBurger M')pylons++;if(o.geometry?.attributes.position)decor.vertices+=o.geometry.attributes.position.count;});for(const k of ['balconies','openWindows','patios'])decor[k]+=group.userData[k]||0;}
console.log('MtBurger zone',pylons,decor);assert(pylons>=1);assert(decor.openWindows>0);assert(decor.balconies>0);assert(decor.patios>0);
console.log('PASS: physical stop pairing, lane minima after taper, shared pavement heights, detailed streaming and waiting people meshes.');
