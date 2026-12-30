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
let good=0,bad=[];
for(const v of api.routeCatalog(data))for(const id of v.ids){let route;try{route=api.makeLineRoute(data,id,v.short);}catch{continue;}for(const st of route.stops){const p=route.at(st.s),a=world.stopTarget(st,p),door={x:a.x+a.rx*(a.half-.4),z:a.z+a.rz*(a.half-.4)},q=world.serviceMetrics(st,p,door,door);assert(q.ok&&q.quality>=98,st.name);const ideal={x:p.x+p.rx*(p.profile.width/2-.65),z:p.z+p.rz*(p.profile.width/2-.65)},q2=world.serviceMetrics(st,p,ideal,ideal);if(q2.ok)good++;else bad.push([st.name,a.layout?.anchorId,Math.round(q2.along),q2.gap.toFixed(2)]);}}
console.log('Route guide ideal-door checks:',good,'outside physical stop',bad.length, bad.slice(0,12));
assert(world.fillets.length>10);const signal=world.controls.filter(a=>a.kind==='signal'),hidden=signal.filter(a=>a.signX===null);
assert(signal.length>0);for(const a of signal.filter(a=>a.signX!==null))assert(world.drivableAt(a.signX,a.signZ,world.roadY(a.road,Math.max(0,Math.min(a.road.len,(a.x-a.road.ax)*a.road.dx+(a.z-a.road.az)*a.road.dz)))+.27)<.2);
assert(world.buildings.some(b=>b.id==='321475499'&&b.special==='kosutyChurch'));
for(const a of world.stopAssets)assert(Number.isFinite(a.y));
console.log('Road/stop audit:',world.fillets.length,'fillets;',signal.length,'signal approaches,',hidden.length,'unmounted;',world.suppressedBuildings,'duplicate building shells; sign at Odtoky',world.stopAssets.filter(a=>a.name.includes('Odtoky')).map(a=>[a.y,world.terrain.at(a.x,a.z)]));
const paths=api.makeRailPaths(data);assert.equal(paths.length,2);assert(paths.every(r=>r.length>9000&&r.stations.length>=2));for(const r of paths)for(let i=1;i<r.segs.length;i++)assert.equal(r.segs[i-1].b,r.segs[i].a);
const rail=api.buildRailTraffic(world,new THREE.Scene(),data);rail.reset({x:0,z:0},42);assert.equal(rail.trains.length,2);assert.deepEqual(rail.trains.map(t=>t.cars),[3,2]);let crossings=0;
for(const a of world.railwayCrossings){const t=rail.trains.find(t=>t.path.project(a.x,a.z).d<22**2);if(!t)continue;const s=t.path.project(a.x,a.z).s;t.progress=s;t.speed=15;assert.equal(rail.phase(a),'closed');crossings++;}
assert(crossings>0);console.log('Rail corridors',paths.map(r=>[r.id,Math.round(r.length),r.stations.map(s=>s.name)]),'synchronised crossings',crossings);
let types={urbanway:0,sor:0};for(let i=0;i<4500;i++)types[api.weightedBusType((i+.5)/4500)]++;assert.deepEqual(types,{urbanway:3500,sor:1000});
const count=g=>{let v=0;g.traverse(o=>{if(o.geometry){let a=o.geometry.attributes.position;v+=a.count;assert(a.array.every(Number.isFinite));}});return v;};
const hi=api.feliciaVehicle(0x60889f,true),lo=api.feliciaVehicle(0x60889f,false);assert(count(hi.g)>count(lo.g));let b=new THREE.Box3().setFromObject(hi.g),size=b.getSize(new THREE.Vector3());assert(size.z>3.88&&size.z<4.05);assert(Math.abs(hi.wheels[2].position.z-hi.wheels[0].position.z-2.45)<1e-6);assert(size.y>=1.415-1e-6);
const train3=api.makeDMJ(3,true),train2=api.makeDMJ(2,false);assert(count(train3.group)>count(train2.group));assert.equal(train3.modules.length,3);assert.equal(train2.modules.length,2);
console.log('Asset geometry:',count(hi.g),count(lo.g),'Felicia vertices; DMJ',count(train3.group),count(train2.group),'vertices; fleet mix',types);
console.log('PASS 0.10.004: apron, physical curb, fillets, signal placements, church, rail paths, crossing state, fleet weights, asset geometry.');
if(process.env.AUDIT_MESH){const out=process.env.AUDIT_MESH,{writeFileSync,mkdirSync}=await import('node:fs');mkdirSync(out,{recursive:true});
 function exportMesh(g,name){g.updateMatrixWorld(true);const items=[];g.traverse(o=>{if(!o.isMesh)return;const pos=o.geometry.attributes.position,vertices=[],idx=o.geometry.index?Array.from(o.geometry.index.array):Array.from({length:pos.count},(_,i)=>i);for(let i=0;i<pos.count;i++)vertices.push(new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).toArray());items.push({vertices,idx,color:o.material.color?.toArray()||[.25,.25,.25]});});writeFileSync(out+'/'+name+'.json',JSON.stringify(items));}
 exportMesh(hi.g,'felicia');let off=-train3.length/2;for(const m of train3.modules){m.g.position.z=off+m.L/2;off+=m.L;}exportMesh(train3.group,'dmj3');
}
