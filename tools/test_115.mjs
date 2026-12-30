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


const g=api.makeTrafficGraph(w.roads),circle=w.roads.filter(r=>r.roundabout&&!r.restricted);
assert(circle.length>0);
assert(circle.every(r=>g.edges.includes(r)));
const kos=circle.filter(r=>['259893772','1349016594','1349016595','1349016596','1349016597'].includes(r.way));
assert(kos.length>0);
let checked=0,isolated=0;for(const r of circle){const dir=r.reverse?-1:1,exits=g.circleExits({edge:r,dir});if(!exits.length){isolated++;continue;}for(const path of exits){let a={edge:r,dir};for(const b of path){assert(g.choices(a).some(n=>n.edge===b.edge&&n.dir===b.dir));a=b;}assert(!a.edge.roundabout);}checked++;}
assert(kos.every(r=>g.circleExits({edge:r,dir:r.reverse?-1:1}).length>0));
console.log('Roundabout segments:',circle.length,'with legal exits:',checked,'isolated:',isolated,'Košúty:',kos.length);
assert.deepEqual(api.laneMovements('through;right'),['through','right']);assert.deepEqual(api.laneMovements('left;through'),['left','through']);
let seams=0,turns=0,healed=0;
for(const r of w.roads){assert(r.moduleProfile.every(a=>a.every(Number.isFinite)&&a[1]>a[0]));if(r.moduleHealed)healed++;for(const a of r.sockets){if(!a.next)continue;const b=a.next,q=b.r,l=a.e?r.len:0,m=b.e?q.len:0,sg=a.e===b.e?-1:1;
for(const side of [-1,1]){const p=api.roadPoint(r,l,side*r.width/2),z=api.roadPoint(q,m,side*sg*q.width/2);assert(Math.hypot(p[0]-z[0],p[1]-z[1])<.001,JSON.stringify([r.way,q.way,p,z]));}
assert(Math.abs(w.roadY(r,l)-w.roadY(q,m))<.001);seams++;if(r.lanes!==q.lanes)turns++;
}}console.log('Module sockets:',seams,'lane count changes',turns,'healed segments',healed,'bays:',w.modules.bays.map(b=>b.id));assert(seams>1000&&turns>0);
for(const bay of w.modules.bays){const rows=bay.c.rows.filter(q=>q.s+q.r.len>=bay.center-30&&q.s<=bay.center+30);console.log('Bay module',bay.id,rows.map(q=>[q.r.way,q.r.lanes,Math.round(q.s-bay.center),q.r.placement]));assert(rows.some(q=>q.r.bayProfile?.some(p=>Math.max(...p)>3)));} 
const under=w.roads.filter(r=>r.way==='293826017').sort((a,b)=>a.wayD-b.wayD);
for(let i=1;i<under.length;i++)for(const side of [-1,1]){const a=w.wallEdges(under[i-1],1,side),b=w.wallEdges(under[i],0,side);for(const k of ['bottom','top','outer'])assert(Math.hypot(...a[k].map((x,j)=>x-b[k][j]))<.001,JSON.stringify([a,b]));}
console.log('Underpass retaining wall seam tests:',(under.length-1)*2);
const laneSigns=w.controls.filter(c=>c.kind==='lanes');assert(laneSigns.length>0&&laneSigns.every(c=>c.laneTags.length>1&&c.approachDistance>=18));
console.log('Lane signs:',laneSigns.length,'range:',Math.min(...laneSigns.map(c=>c.approachDistance)),Math.max(...laneSigns.map(c=>c.approachDistance)));
assert(w.medians.length>0);console.log('Median sections:',w.medians.length);
let routes=0,maxStep=0;for(const v of api.routeCatalog(data).filter(v=>['10','11','24','51','52'].includes(v.id)))for(const id of v.ids){const r=api.makeLineRoute(data,id,v.short);let last=null;for(let s=0;s<r.length;s+=1){const p=api.routeGuidePoint(r,s,w);assert(Number.isFinite(p.x)&&Number.isFinite(p.z));if(last)maxStep=Math.max(maxStep,Math.hypot(p.x-last.x,p.z-last.z));last=p;}routes++;}
console.log('Guide continuity:',routes,'route variants, max 1m sample displacement',maxStep.toFixed(2));assert(maxStep<5);

// Find the physical crossing between the lower arm and bridge, rather than assuming equal heights.
const lower=w.roads.filter(r=>['1235808995','1544410580','1544410579'].includes(r.way)),upper=w.roads.filter(r=>['42749629','1544410581'].includes(r.way));
let cross=0,minClear=Infinity;for(const a of lower)for(const b of upper){const den=a.dx*b.dz-a.dz*b.dx;if(Math.abs(den)<.05)continue;const x=b.ax-a.ax,z=b.az-a.az,t=(x*b.dz-z*b.dx)/den,u=(x*a.dz-z*a.dx)/den;if(t<.5||t>a.len-.5||u<.5||u>b.len-.5)continue;const clear=w.roadY(b,u)-w.roadY(a,t)-.64;console.log('Slimak crossing',a.way,b.way,'clearance',clear.toFixed(2));minClear=Math.min(minClear,clear);cross++;}
assert(cross>0&&minClear>4.5,'Slimak vertical clearance');
for(const r of lower){assert(Math.abs(r.ay-r.by)/r.len<.16);}
let taper=0;for(const r of w.roads){if(r.lanes<2)continue;for(let j=0;j<=4;j++){let prev=-Infinity;for(let i=0;i<19;i++){const o=r.width*(i/18-.5),v=api.roadO(r,r.len*j/4,o);assert(v>=prev-1e-6,'nonmonotone lane mapping '+JSON.stringify([r.way,r.lanes,r.width,j,i,prev,v]));prev=v;}}taper++;}
const vehicle={x:0,z:13,y:0,yaw:0,speed:13,length:4,width:1.8},lead={x:0,z:0,y:0,yaw:0,speed:0,halfL:6,halfW:1.26};assert(S.localTrafficLimit(vehicle,[lead],13)<3.5);assert(S.localTrafficBlocked({...vehicle,z:6},vehicle,[lead]));assert(!S.localTrafficBlocked({...vehicle,x:4,z:6},vehicle,[lead]));
assert.equal(api.dayNightFactors(0),0);assert.equal(api.dayNightFactors(12*3600),1);assert(api.dayNightFactors(6*3600)>.4&&api.dayNightFactors(6*3600)<.6);
console.log('PASS 0.10.015: Slimak clearance, monotone lane mapping',taper,'segments, local collision guard, smooth day/night.');
