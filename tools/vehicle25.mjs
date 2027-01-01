// Build the data-only vehicle package. No dashboard or exterior mirror copies on the player's model.
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import * as THREE from '../vendor/three.module.js';
import {BUS_CONFIG,clamp} from '../src/engine/simulation.mjs';
import {makeZip} from '../shared/project.js';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
Object.assign(globalThis,{THREE,clamp,BUS_CONFIG,document:{createElement:()=>createCanvas(1,1)}});
const read=f=>fs.readFileSync(f,'utf8'),base='assets/vehicles/';
const take=(file,start,end)=>{let t=read(file);return t.slice(t.indexOf(start),t.indexOf(end,t.indexOf(start)+start.length))};
for(const js of [take('src/vehicles/vehicle.js','function roundShape','function makeUrbanway()'),read('src/vehicles/cockpit-profile.js'),take('src/vehicles/heritage.js','function newDamage17','function physical17'),read(base+'sor-r2/model.js'),read(base+'sor-r2/exporter.js')])vm.runInThisContext(js);
globalThis.driverEyeLocal21=()=>new THREE.Vector3(...cockpitProfile22("sor").eye);
const meta={format:'martin-sim-vehicle',version:1,id:'sor',revision:'DPMM R2',binding:'sor-nsg12-v1',dashboard:'sor',mirrors:MIRROR23.sor,doors:3,lights:['low','main','side','brake','tail','left','right','salon'],lod:[]};
let files=[];
for(const [i,key] of ['sor','sor_mid','sor_far','sor_low'].entries()){
 const m=nsg(i),raw=writeGLB(m),name='NSG12_LOD'+i+'.glb';
 fs.writeFileSync(base+key+'.glb',raw);files.push([name,raw]);meta.lod.push(name);
}
fs.writeFileSync(base+'sor-r2/vehicle.json',JSON.stringify(meta,null,2));
files.push(['vehicle.json',JSON.stringify(meta,null,2)]);
fs.writeFileSync(process.argv[2]||'SOR_NSG12_R2.vehicle.zip',new Uint8Array(await new Blob([makeZip(files)]).arrayBuffer()));
