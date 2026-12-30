import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as S from '../src/engine/simulation.mjs';
const sandbox={...S,console,Math,makeSOR:()=>({bus:{visible:false},update(){}}),laneCenter:()=>0};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(new URL('../src/engine/bus-traffic.js',import.meta.url),'utf8')+'\nfunction makeDistantBus(){return {bus:{visible:false},update(){}}}',sandbox);
const world={heightAt:()=>0,drivableAt:()=>2,controlAhead:()=>null},scene={add(){}},catalog=[{id:'52',ids:['a','b']},{id:'52short',ids:['c','d']}];
function route(v,d){const sign=d==='reverse'?-1:1,profile={maxspeed:50};return {line:'52',length:1800,stops:[{s:0,time:0,name:'A'},{s:900,time:180,name:'B'},{s:1800,time:360,name:'C'}],at(t){return{x:sign===1?0:12,z:sign*t,tx:0,tz:sign,profile}},project(x,z){return{s:Math.abs(z),d:x*x}}}}
let s=S.resetState();Object.assign(s,{x:40,z:400,y:0,yaw:0,tripSeed:9});let a=sandbox.buildBusTraffic(world,scene,catalog,route);a.reset(s,9,0);
assert.equal(a.schedule().length,2);for(const g of a.schedule()){assert.equal(g.variants,2);assert(g.next>=300&&g.next<=600);}
assert(a.buses.filter(Boolean).length<=2);
const b=a.buses.find(Boolean);assert(b);const id=b.index;
for(const [distance,lod] of [[30,0],[110,1],[250,2],[500,3],[800,-1],[30,0]]){a.update(s,.001,true,.01,[],{position:{x:b.x+distance,z:b.z}});assert.equal(b.lod,lod);}
const original=a.buses.filter(Boolean).length;s.x=3000;
for(let t=1;t<=30;t++)a.update(s,1,true,t,[],{position:s});
assert.equal(a.buses.filter(Boolean).length,original,'leaving visible range must not respawn or despawn active route buses');
s.x=40;s.z=400;b.next=2;b.progress=1799.8;b.speed=0;b.dwell=0;for(let t=31;t<48;t++)a.update(s,1,true,t,[],{position:s});assert.equal(a.buses[id],null,'terminal must clear after short dwell');
console.log('PASS: shared variant clocks, 300–600s intervals, sparse initial service, camera-relative 4-band LOD, no range-triggered spawning, terminal clears');
