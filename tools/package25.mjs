import fs from 'node:fs';
import assert from 'node:assert/strict';
import {readVehiclePackage} from '../shared/vehicle-package.js';
import {defaultProject,validateProject} from '../shared/project.js';
import {loadGLB} from '../shared/glb.js';
import {createRequire} from 'node:module';const {Image}=createRequire(import.meta.url)('@napi-rs/canvas');
globalThis.Image=class extends Image{
 set src(url){fetch(url).then(r=>r.arrayBuffer()).then(b=>{super.src=Buffer.from(b)})}
};
const data=fs.readFileSync(process.argv[2]||'SOR_NSG12_R2.vehicle.zip');
const {pairs,meta}=await readVehiclePackage(new Blob([data]));
assert.deepEqual(meta,JSON.parse(fs.readFileSync('assets/vehicles/sor-r2/vehicle.json')));
for(const [id,b] of pairs){
 assert(fs.readFileSync('assets/vehicles/'+id+'.glb').equals(b));
 const a=await loadGLB(new Blob([b]));
 console.log(id,a.triangles,a.size.toArray().map(x=>x.toFixed(3)));
}
const p=defaultProject();p.sorPackage={id:'sorpkg_check',file:'../bad',revision:'23',name:'DPMM R2'};
assert.equal(validateProject(p).sorPackage.file,'assets/imported/sorpkg_check.vehicle.zip');
await assert.rejects(readVehiclePackage(new Blob([data.subarray(0,-1)])));
data[150]^=1;await assert.rejects(readVehiclePackage(new Blob([data])));
console.log('PASS package, preview loader, exported paths and damaged archives');
// Exercise the studio handlers using in-memory substitutes for the DOM and IndexedDB.
const entries={},ui={},realFetch=globalThis.fetch;
globalThis.fetch=url=>String(url).startsWith('file:')?Promise.resolve(Response.json(defaultProject())):realFetch(url);
globalThis.indexedDB={open(){
 const req={result:{close(){},transaction(){
  const tx={objectStore:()=>({get:k=>({result:entries[k]}),put:(v,k)=>({result:entries[k]=v})})};
  queueMicrotask(()=>tx.oncomplete());return tx;
 }}};
 queueMicrotask(()=>req.onsuccess());return req;
}};
globalThis.document={getElementById:id=>ui[id]??={append(){},replaceChildren(){}}};
globalThis.Option=class {};
await import('../import/import.js');
ui.pkgFile.files=[new Blob([data])];await ui.pkgFile.onchange();assert(ui.pkgApply.disabled);
data[150]^=1;ui.pkgFile.files=[new Blob([data])];await ui.pkgFile.onchange();assert(!ui.pkgApply.disabled,ui.pkgMsg.textContent);
await ui.pkgApply.onclick();
const api=await import('../shared/project.js'),stored=await api.getProject();
assert.equal(stored.sorPackage.name,meta.revision);
assert.equal((await readVehiclePackage(await api.getAsset(stored.sorPackage))).pairs.length,4);
await ui.pkgReset.onclick();assert(!(await api.getProject()).sorPackage);
console.log('PASS studio rejection, install, reload, reset (mock storage)');
