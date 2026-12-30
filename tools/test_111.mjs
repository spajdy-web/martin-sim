import assert from 'node:assert/strict';
import * as S from '../src/engine/simulation.mjs';
import * as THREE from '../vendor/three.module.js';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{createCanvas}=require('@napi-rs/canvas');
globalThis.document={createElement:()=>createCanvas(1,1)};
const read=n=>readFileSync(new URL('../src/'+n+'.mjs',import.meta.url),'utf8');
const api=new Function('THREE','clamp','approach','configFor', ['dashboard','sor-dashboard','urban-dashboard','crossway-dashboard','vehicle','crossway','bus-traffic'].map(read).join('\n')+`
const material=(c,opts={})=>new THREE.MeshStandardMaterial({color:c,...opts}),flat=c=>new THREE.MeshBasicMaterial({color:c}),meshBox=(p,w,h,d,x,y,z,mat)=>{let o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);p.add(o);return o;};
return {makeCrossway,buildCabin,weightedBusType,batchAmbientBus};`)(THREE,S.clamp,S.approach,S.configFor);
let s=S.resetState('crossway');assert.equal(s.doors.length,3);assert.equal(S.configFor(s).fuelType,'Nafta');assert(s.adBlue>0);s.battery=true;s.engine=true;s.airReady=true;s.air1=s.air2=9;
assert(!S.toggleDemand(s));assert(!S.doorControlAllowed(s,'Comma'));assert(!S.doorControlAllowed(s,'Digit1'));assert(S.doorControlAllowed(s,'KeyN'));assert.equal(S.toggleDoorGroup(s,[0]),'ok');assert.equal(S.toggleDoorGroup(s,[1,2]),'ok');assert(s.doors.every(Boolean));
let prev=s.adBlue;S.updateVehicleCare(s,1,10,.5,0,0);assert(s.adBlue<prev);
assert.equal(api.weightedBusType(.1,'crossway'),'crossway');assert.equal(api.weightedBusType(.9,'crossway'),'crossway');assert.equal(api.weightedBusType(.1,'urbanway'),'urbanway');assert.equal(api.weightedBusType(.9,'urbanway'),'sor');
const tris=[],counts=[];for(let lod=0;lod<3;lod++){const v=api.makeCrossway(lod);v.update(s,1,'10 VRÚTKY');assert(v.doorParts.every(a=>a.every(d=>d.p.position.x>.10)));s.doors.fill(false);v.update(s,1,'10 VRÚTKY');assert(v.doorParts.every(a=>a.every(d=>d.p.position.x===0)));s.doors.fill(true);let n=0,m=0;v.bus.traverse(o=>{if(o.isMesh){m++;const p=o.geometry.getAttribute('position');assert(p.array.every(Number.isFinite));n+=(o.geometry.index?.count||p.count)/3;}});tris.push(n);api.batchAmbientBus(v.bus,'cw-test:'+lod,true);let after=0;v.bus.traverse(o=>{if(o.isMesh)after++;});counts.push([m,after]);assert(after<m);v.setLivery('#a0a0a0');}
assert(tris[0]>tris[1]&&tris[1]>tris[2]);console.log('Crossway triangle counts',tris,'mesh counts before/after batching',counts);
const cab=api.buildCabin(false,false,true);cab.layout(1.33,true);cab.updateGauges(s);assert(!cab.controls.some(o=>['demand','drive','neutral','reverse','photocell'].includes(o.userData.action)));assert(cab.controls.some(o=>o.userData.action==='front'));assert(cab.controls.some(o=>o.userData.action==='other'));cab.update(s,{visible:true});console.log('PASS Crossway configuration, switches, doors, diesel, AdBlue, fleet, geometry, LOD and dashboard');
