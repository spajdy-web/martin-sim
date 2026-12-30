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
return {roadGraph,makeNavigationRoute,buildMapWorld,makeLineRoute,routeCatalog,roadHalf,makeRailPaths,buildRailTraffic,weightedBusType,feliciaVehicle,feliciaLOD,makeDMJ,industrialType,INDUSTRY_PROPS,INDUSTRY_TYPES,emitIndustryProp,performanceOrigin,atPerformanceOrigin,resetPerformanceTrip,eligiblePerformance,busVisualLOD};`)(THREE,S.clamp,S.approach,S.STOP_MINUTES,TERRAIN_DATA,S.configFor,S.resetState);



const w=api.buildMapWorld(data,new THREE.Scene());
const groups=Object.groupBy(w.buildings.filter(b=>b.industryType),b=>b.industryType);
console.log('Industrial footprint types',Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,v.length])));
assert.equal(Object.keys(groups).length,8);
const tiles=[...w.tiles.values()].filter(t=>t.land.some(a=>a.tags.landuse==='industrial'));
w.setRunSeed(100);
const all=tiles.flatMap(t=>w.industryYard(t));
console.log('Industrial tiles',tiles.length,'props',all.length,'types',new Set(all.map(a=>a.kind)).size);
assert(all.length>20);
for(const a of all){assert(w.industryAt(a.x,a.z));assert(!w.plantForbidden(a.x,a.z,a.r));assert(!w.parkingAt(a.x,a.z));const n=w.nearest(a.x,a.z,40);assert(!n||Math.sqrt(n.d)>n.road.width/2+a.r+1);}
assert.deepEqual(tiles.flatMap(t=>w.industryYard(t)),all);
w.setRunSeed(101);assert.notDeepEqual(tiles.flatMap(t=>w.industryYard(t)),all);
const counts=[];for(const [kind,r] of api.INDUSTRY_PROPS){let n=0;const face=(...p)=>{for(const v of p.slice(0,-1)){assert(v.every(Number.isFinite),kind);n++;}};api.emitIndustryProp({quad:face,tri:face},{kind,r,x:0,z:0,angle:.2,color:0},0,true);assert(n>0,kind);counts.push(n);}
console.log('All',counts.length,'props have finite geometry.');
let s=S.resetState('sor');Object.assign(s,{battery:true,engine:true,air1:8.7,air2:9.1,fuel:34,condition:31,x:10,z:20,yaw:.5,elapsed:315,gear:1,carried:15,earned:21,demandEnabled:true,tripSeed:101,odometer:400});
const before={...s},identity=s;api.resetPerformanceTrip(s);assert.equal(s,identity);
for(const k of ['battery','engine','air1','air2','fuel','condition','x','z','yaw','gear','demandEnabled','tripSeed','odometer'])assert.equal(s[k],before[k],k);
assert.equal(s.elapsed,0);assert.equal(s.serviceElapsed,315);assert.equal(s.carried,0);
const routes=api.routeCatalog(data);let n=0;for(const v of routes)for(const id of v.ids){const r=api.makeLineRoute(data,id,v.short),o=api.performanceOrigin(r,s);Object.assign(s,{x:o.lane[0],z:o.lane[1],yaw:o.forward,speed:0});assert(api.atPerformanceOrigin(r,s));s.yaw+=Math.PI;assert(!api.atPerformanceOrigin(r,s));n++;}
const navSamples=[];
for(const v of routes.filter(v=>['10','24','51','52'].includes(v.id)))for(const id of v.ids){const r=api.makeLineRoute(data,id,v.short),o=api.performanceOrigin(r,s),nav=api.makeNavigationRoute(data,[-812,-860],o.target,'Nástup',{targetHeading:o.forward});const end=nav.at(nav.length),dot=end.tx*o.p.tx+end.tz*o.p.tz,gap=Math.hypot(end.x-o.target[0],end.z-o.target[1]);navSamples.push({id:v.id,dist:Math.round(nav.length),gap:Math.round(gap*10)/10,dot:Math.round(dot*100)/100});assert(gap<15&&dot>.25,JSON.stringify(navSamples.at(-1)));}
console.log('Directed deadheads',navSamples);
console.log('Route starts',n,'direction-aware; state persists.');
assert(!api.eligiblePerformance({trialPassed:false},'10','training',()=>false,true));
assert(api.eligiblePerformance({trialPassed:true},'10','training',()=>false,true));
assert(api.eligiblePerformance({trialPassed:false},'52','line',()=>false,false));
assert.equal(api.busVisualLOD(179,1),0);assert.equal(api.busVisualLOD(181,null),1);
const f=api.feliciaLOD(0x887766);f.setLOD(110);assert.equal(f.g.children[0].visible,false);f.setLOD(25);assert.equal(f.g.children[0].visible,true);
const a=all[0];w.stream(a.x,a.z,false,500,true,0,'auto');for(let i=0;i<400&&(w.streamStats().pending||i<2);i++)w.stream(a.x,a.z,false,500,true,0,'auto',{budget:35});const byTier={};for(const v of w.loaded.values()){let triangles=0;v.group.traverse(o=>{if(o.geometry){const p=o.geometry.getAttribute('position');if(p){assert(p.array.every(Number.isFinite));triangles+=(o.geometry.index?.count||p.count)/3;}}});(byTier[v.tier]??=[]).push(Math.round(triangles));}console.log('Sector triangles by tier',byTier);assert(byTier.near&&byTier.mid&&byTier.far);
for(let i=0;i<60;i++)w.stream(a.x,a.z,false,500,true,0,'auto',{budget:35});assert(w.streamStats().plants>0,'Vegetation chunks generated independently');
const firstSize=w.loaded.size;w.stream(a.x+8,a.z+8,false,500,true,0,'auto',{budget:35});assert(w.loaded.size>=firstSize-1,'No sector churn on small movements');
console.log('Vegetation and stream diagnostics',w.streamStats());
console.log('PASS 0.10.010');
