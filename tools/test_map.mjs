import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {clamp,STOP_MINUTES} from '../src/engine/simulation.mjs';
const root=new URL('../',import.meta.url);
const data=JSON.parse(readFileSync(new URL('data/martin.json',root),'utf8'));
// These modules are also loaded into the classic-script offline build.
const roadCode=readFileSync(new URL('src/engine/map-world.js',root),'utf8'),routeCode=readFileSync(new URL('src/engine/map-route.js',root),'utf8');
const {makeLineRoute,roadProfile}=new Function('clamp','STOP_MINUTES',roadCode+'\n'+routeCode+'\nreturn {makeLineRoute,roadProfile};')(clamp,STOP_MINUTES);
assert(data.roads.length>5000);assert(data.buildings.length>25000);assert(data.stops.length>400);
assert(data.roads.every(w=>w.n.length===w.p.length));
assert(data.buildings.every(b=>b.p.length>=3));
for(const w of data.roads){assert(w.p.every(p=>p.length===2&&Number.isFinite(p[0])&&Number.isFinite(p[1])));assert(roadProfile(w.tags).width>0);}
const forward=makeLineRoute(data,'13634389');
assert(forward.length>9000&&forward.length<10000);
assert.equal(forward.stops.length,19);
assert.match(forward.stops[0].name,/Dopravný podnik/);
assert.match(forward.stops.at(-1).name,/Vrútky/);
assert(forward.stops.every((s,i)=>i===0||s.s>=forward.stops[i-1].s));
const rev=makeLineRoute(data,'13634388');assert(rev.length>8000);assert.match(rev.stops[0].name,/Vrútky/);
for(let s=0;s<forward.length;s+=50){let p=forward.at(s);let q=forward.project(p.x,p.z,s);assert(Math.abs(q.s-s)<2, 'route roundtrip '+s);}
const wids=new Set(data.roads.map(w=>w.id));for(const r of data.routes.filter(r=>r.tags.ref==='10'))assert(r.members.filter(m=>m.type==='w'&&!m.role).every(m=>wids.has(m.ref)));
console.log('PASS: coordinates, roads, footprints, both real line-10 directions, stops and route projection.');
