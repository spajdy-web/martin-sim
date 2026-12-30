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
return {roadGraph,makeNavigationRoute,buildMapWorld,makeLineRoute,routeCatalog,roadHalf,makeRailPaths,buildRailTraffic,weightedBusType,feliciaVehicle,feliciaLOD,makeDMJ};`)(THREE,S.clamp,S.approach,S.STOP_MINUTES,TERRAIN_DATA);


const w=api.buildMapWorld(data,new THREE.Scene()),g=api.roadGraph(data);
assert(g.nodes.size>30000&&g.edges.size>30000);
const depot=[-812,-860],dpmm=[-934.7,2360.57];
const nearDepot=w.parkingAt(...depot);assert(nearDepot?.depot);
let n=0;const points=[[...dpmm],[-909,2251],[-20,-5596],[-4033,562],[600,-3080]];
const choices=read('src/index.template.html').match(/<select id="spawnLocation">([\s\S]*?)<\/select>/)[1].match(/<option>[^<]+<\/option>/g).map(s=>s.slice(8,-9));
for(const name of choices.filter(n=>!n.includes('Vozovňa'))){const p=w.spawn(name);points.push([p.x,p.z]);}
for(const p of points){const nav=api.makeNavigationRoute(data,p,depot);assert(nav.length>0&&nav.segments.length>0,JSON.stringify(p));assert(Math.hypot(nav.at(nav.length).x-depot[0],nav.at(nav.length).z-depot[1])<.001);assert(Math.hypot(nav.at(0).x-p[0],nav.at(0).z-p[1])<45,JSON.stringify(p));assert(nav.segments.every((s,i)=>i===0||Math.hypot(s.x-nav.segments[i-1].bx,s.z-nav.segments[i-1].bz)<.001));n++;}
const trial=api.makeNavigationRoute(data,depot,dpmm,'DPMM');assert(Math.hypot(trial.at(0).x-depot[0],trial.at(0).z-depot[1])<.001);assert(Math.hypot(trial.at(trial.length).x-dpmm[0],trial.at(trial.length).z-dpmm[1])<.001);console.log('Navigation:',n,'starting locations to the parking stand, trial outbound',Math.round(trial.length),'m.');
const rs=w.roads.filter(r=>r.name==='Kollárova'&&Math.hypot((r.ax+r.bx)/2+910,(r.az+r.bz)/2-2200)<650);
console.log('Kollarova ways',Object.entries(Object.groupBy(rs,r=>r.way)).map(([id,a])=>[id,a.length,a[0].lanes,a[0].width,Math.min(...a.map(r=>r.ay)),Math.max(...a.map(r=>r.ay)),Math.max(...a.map(r=>Math.abs(r.ay-r.by)/r.len))]));
let breaks=[],total=0;for(const r of rs){for(let off=-r.width/2+.4;off<r.width/2;off+=.75){let prev=null;for(let l=0;l<=r.len;l+=.2){const x=r.ax+r.dx*l-r.dz*off,z=r.az+r.dz*l+r.dx*off,h=w.heightAt(x,z,prev?.h??w.roadY(r,l)+.27),expected=w.surfaceBase(r,l,off)+.27,q=w.nearest(x,z,23,prev?.h??expected);total++;if(prev&&Math.abs(h-prev.h)>.11||Math.abs(h-expected)>.5){breaks.push({x,z,off,way:r.way,q:q?.road.way,h,expected,delta:prev?h-prev.h:0});}prev={h};}}}
assert.equal(breaks.length,0,JSON.stringify(breaks.slice(0,5)));console.log('DPMM road footprint:',total,'surface queries, no abrupt >11 cm jump per 20 cm travelled.');

let maxPen=-Infinity,maxGap=0,terrainChecks=0,issues=[];
for(const r of rs)for(let l=.25;l<r.len;l+=1){for(const off of [-r.width/2+.5,-r.width/4,0,r.width/4,r.width/2-.5]){
 const x=r.ax+r.dx*l-r.dz*off,z=r.az+r.dz*l+r.dx*off,h=w.surfaceBase(r,l,off)+.27,ground=w.groundMeshHeight(x,z),g=ground-h;maxPen=Math.max(maxPen,g);if(g>.025)issues.push([x,z,g,r.way]);terrainChecks++;
}for(const off of [-r.width/2,r.width/2]){const x=r.ax+r.dx*l-r.dz*off,z=r.az+r.dz*l+r.dx*off,h=w.surfaceBase(r,l,off)+.27;maxGap=Math.max(maxGap,h-w.groundMeshHeight(x,z));}}
console.log('DPMM terrain samples',terrainChecks,'maximum terrain above road',maxPen.toFixed(3),'max shoulder gap before verge',maxGap.toFixed(3),'issues',issues.slice(0,8));assert(issues.length===0);
let seam=0;for(const t of w.tiles.values()){if(Math.hypot((t.i+.5)*240+915,(t.j+.5)*240-2220)>400)continue;const q=w.tiles.get((t.i+1)+','+t.j);if(q)for(let z=t.j*240;z<=(t.j+1)*240;z+=4)seam=Math.max(seam,Math.abs(w.groundFor(t).at((t.i+1)*240,z)-w.groundFor(q).at((t.i+1)*240,z)));}
assert(seam<.02,'Terrain tile seam '+seam);console.log('Terrain tile seam',seam);
console.log('PASS 0.10.008: deadhead graph, actual road surface, road support and tile continuity.');
