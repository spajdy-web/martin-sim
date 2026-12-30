import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import * as S from '../src/engine/simulation.mjs';
import * as THREE from '../vendor/three.module.js';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
globalThis.document={createElement(type){if(type==='canvas')return createCanvas(1,1);throw Error(type);}};
const read=(dir,p)=>readFileSync(new URL('../'+dir+p,import.meta.url),'utf8'),data=JSON.parse(read('','data/martin.json')),TERRAIN_DATA=JSON.parse(read('','data/terrain.json'));
const api=dir=>new Function('THREE','clamp','approach','STOP_MINUTES','TERRAIN_DATA','configFor','resetState',['terrain','scenery','city-assets','neighborhood-assets','landmarks','industry','map-world','map-route','vehicle','bus-traffic','rail-traffic','performance-run'].map(n=>read(dir,'src/'+n+'.mjs')).join('\n')+'\nreturn {buildMapWorld,makeLineRoute,routeCatalog};')(THREE,S.clamp,S.approach,S.STOP_MINUTES,TERRAIN_DATA,S.configFor,S.resetState);
const old=api('../martin-sim-0.10.009/'),cur=api(''),a=old.buildMapWorld(data,new THREE.Scene()),b=cur.buildMapWorld(data,new THREE.Scene());
const id=cur.routeCatalog(data).find(v=>v.id==='10').ids[0],ra=old.makeLineRoute(data,id),rb=cur.makeLineRoute(data,id),points=Array.from({length:2000},(_,i)=>{const p=ra.at(ra.length*i/1999);return [p.x+p.rx*1.6,p.z+p.rz*1.6,p.s]});
let maxHeight=0,maxProject=0,maxNear=0;
for(const [x,z,s] of points){const h=a.heightAt(x,z),g=b.heightAt(x,z),p=ra.project(x,z,s),q=rb.project(x,z,s),n=a.nearest(x,z,65),m=b.nearest(x,z,65);maxHeight=Math.max(maxHeight,Math.abs(h-g));maxProject=Math.max(maxProject,Math.abs(p.s-q.s));maxNear=Math.max(maxNear,Math.abs((n?.d||0)-(m?.d||0)));}
assert(maxProject<1e-6);assert(maxNear<1e-6);assert(maxHeight<.3);
console.log('Route 10 max differences: height m',maxHeight,'projection m',maxProject,'nearest squared distance',maxNear);
function bench(fn){for(let i=0;i<200;i++)fn(...points[i]);const t=performance.now();for(let j=0;j<3;j++)for(const p of points)fn(...p);return +(performance.now()-t).toFixed(1);}
const results={surfaceOld:bench((x,z)=>a.heightAt(x,z)),surfaceNew:bench((x,z)=>b.heightAt(x,z)),nearOld:bench((x,z)=>a.nearest(x,z,65)),nearNew:bench((x,z)=>b.nearest(x,z,65)),projectionOld:bench((x,z,s)=>ra.project(x,z,s)),projectionNew:bench((x,z,s)=>rb.project(x,z,s))};console.log('6000 CPU calls, milliseconds (not GPU FPS):',results);
