import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {clamp,STOP_MINUTES} from '../src/engine/simulation.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const terrainData=JSON.parse(read('data/terrain.json')),data=JSON.parse(read('data/martin.json'));
const {buildTerrain,makeLineRoute}=new Function('clamp','STOP_MINUTES',read('src/engine/terrain.js')+'\n'+read('src/engine/map-world.js')+'\n'+read('src/engine/map-route.js')+'\nreturn {buildTerrain,makeLineRoute};')(clamp,STOP_MINUTES);
const terrain=buildTerrain(terrainData);
const route=makeLineRoute(data,'13634389');
const heights=[];let maxGrade=0;
for(let d=0;d<=route.length;d+=10){const p=route.at(d),y=terrain.at(p.x,p.z)+350;assert(y>350&&y<650);if(heights.length)maxGrade=Math.max(maxGrade,Math.abs(y-heights.at(-1))/10);heights.push(y);}
assert(Math.max(...heights)-Math.min(...heights)>15);
assert(terrainData.dx<55&&terrainData.dz<55);
assert(data.landscape.filter(a=>a.kind==='path').length>3000);
assert(data.roads.filter(r=>r.tags.bridge&&r.tags.bridge!=='no').length>150);
console.log('PASS: GLO-30 raster, usable extents, real route terrain: '+Math.min(...heights).toFixed(1)+' to '+Math.max(...heights).toFixed(1)+' m AMSL; maximum sampled grade '+(maxGrade*100).toFixed(1)+'%. Mapped paths and bridges available.');
