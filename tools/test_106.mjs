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
const bridges=world.roads.filter(r=>r.bridge);assert(bridges.length>0);assert(bridges.every(r=>Math.abs(r.ay-r.by)/r.len<.25));let maxGap=0;const joints=new Map();for(const r of world.roads)for(const [id,y] of [[r.idA,r.ay],[r.idB,r.by]])if(id){if(joints.has(id))maxGap=Math.max(maxGap,Math.abs(joints.get(id)-y));else joints.set(id,y);}
assert(maxGap<1e-6);console.log('Bridge sections',bridges.length,'shared node gap',maxGap);
const html=read('src/index.template.html'),choices=html.match(/<select id="spawnLocation">([\s\S]*?)<\/select>/)[1].match(/<option>[^<]+<\/option>/g).map(s=>s.slice(8,-9));
for(const name of choices.filter(n=>!n.includes('Vozovňa'))){const p=world.spawn(name);assert(Number.isFinite(p.x)&&Number.isFinite(p.z)&&world.drivableAt(p.x,p.z)>0,name+JSON.stringify(p));assert(p.stop!=='Martin',name);console.log('spawn',name,'→',p.stop,p.road);}
for(const n of [2,3])for(const detail of [true,false]){const m=api.makeDMJ(n,detail);assert.equal(m.modules.length,n);assert.equal(m.bogies.length,n+1);let offset=-m.length/2;for(let i=0;i<n-1;i++){offset+=m.modules[i].L;assert(Math.abs(m.bogies[i+1].offset-offset)<1e-8);} }
console.log('PASS 0.10.006: exclusions, shared bridge heights, spawn options and Jacobs bogies.');
