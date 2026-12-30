import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {clamp,STOP_MINUTES} from '../src/engine/simulation.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const data=JSON.parse(read('data/martin.json'));
const {bridgeOffsets,subtractConvex,makeLineRoute}=new Function('clamp','STOP_MINUTES',read('src/engine/map-world.js')+'\n'+read('src/engine/map-route.js')+'\nreturn {bridgeOffsets,subtractConvex,makeLineRoute};')(clamp,STOP_MINUTES);
const e=bridgeOffsets(data),overpass=data.roads.find(r=>r.id==='34551690');
assert.equal(e.depths.get(overpass.id),6.6);
assert(overpass.n.every(n=>e.offsets.get(n)>=6.6));
const neighboring=data.roads.filter(r=>r.id!==overpass.id&&r.n.some(n=>overpass.n.includes(n)));
assert(neighboring.some(r=>r.n.some(n=>e.offsets.get(n)>0)));
const area=p=>Math.abs(p.reduce((a,v,i)=>a+v[0]*p[(i+1)%p.length][1]-v[1]*p[(i+1)%p.length][0],0))/2;
assert.equal(subtractConvex([[0,0],[4,0],[4,4],[0,4]],[[2,-1],[5,-1],[5,5],[2,5]]).reduce((a,p)=>a+area(p),0),8);
for(const id of ['13634389','13634388']){const r=makeLineRoute(data,id),p=r.at(r.stops[0].s);assert.equal(r.stops[0].s,0);assert(Number.isFinite(p.tx));}
console.log('PASS: Košúty rail crossing 6.6m and connected approach offsets, subtract road polygon, route start coordinates.');
