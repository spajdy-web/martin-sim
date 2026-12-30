import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {defaultProject,validateProject,applyEdits,makeZip,exportSave,readSave,MAP_KEYS} from '../shared/project.js';
import {loadGLB} from '../shared/glb.js';
import {newCareer,normalizeCareer} from '../src/engine/simulation.mjs';
function glb(desc,bytes){
 const txt=new TextEncoder().encode(JSON.stringify(desc)), n=(txt.length+3)&~3,b=(bytes.byteLength+3)&~3;
 const file=new Uint8Array(28+n+b),d=new DataView(file.buffer);
 [0x46546c67,2,file.length,n,0x4e4f534a].forEach((v,i)=>d.setUint32(i*4,v,true));
 file.fill(32,20,20+n);file.set(txt,20);d.setUint32(20+n,b,true);d.setUint32(24+n,0x004e4942,true);file.set(bytes,28+n);return new Blob([file]);
}
const data=new Uint8Array(new Float32Array([0,0,0,2,0,0,0,3,1]).buffer);
const desc={asset:{version:'2.0'},buffers:[{byteLength:data.length}],bufferViews:[{buffer:0,byteLength:data.length}],accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3'}],meshes:[{primitives:[{attributes:{POSITION:0}}]}],nodes:[{mesh:0}],scenes:[{nodes:[0]}],scene:0};
const file=glb(desc,data),model=await loadGLB(file);assert.equal(model.triangles,1);assert.deepEqual(model.size.toArray(),[2,3,1]);await assert.rejects(loadGLB(new Blob(['bad'])));
await assert.rejects(loadGLB(glb({...desc,nodes:[{children:[1]},{children:[0]}]},data)),/hierarchie/);
const p=defaultProject();assert.equal(Object.values(p.fleet).filter(f=>f.campaign).length,3);p.fleet.sm11.campaign=true;p.fleet.sor.campaign=false;
const map=Object.fromEntries(await Promise.all(MAP_KEYS.map(async k=>[k,JSON.parse(await fs.readFile(new URL('../data/map/'+k+'.json',import.meta.url),'utf8'))])));
const old=map.roads[0];p.edits.roads[old.id]={...old,tags:{...old.tags,lanes:'2'}};
p.edits.roads.new={id:'new',n:[old.n[0],'newnode'],p:[old.p[0],[old.p[0][0]+10,old.p[0][1]+10]],tags:{highway:'residential'}};
p.edits.buildings[map.buildings[0].id]=null;
p.edits.stops.newstop={id:'newstop',p:[3,4],tags:{name:'Nová zastávka'}};
p.assets.push({id:'test',name:'test vehicle',kind:'vehicle',revision:'2'});p.fleet.urbanway.testAsset='test';p.placements.push({id:'testp',asset:'test',x:10,z:20,rotation:90,scale:2});
const next=validateProject(p),m=applyEdits(map,next);assert.equal(m.roads.find(r=>r.id===old.id).tags.lanes,'2');assert(m.roads.some(r=>r.id==='new'));assert(m.stops.some(r=>r.id==='newstop'));assert.equal(next.placements[0].rotation,90);assert.equal(next.fleet.urbanway.testAsset,'test');
const save=exportSave({...newCareer(),balance:876,qualifications:{'11:A':{forward:true}},fleet:{sor:{fuel:22,condition:30,damage:{'-1':{level:4},1:{level:0}}}}});
const c=normalizeCareer(readSave(JSON.parse(JSON.stringify(save))));assert.equal(c.balance,876);assert(c.qualifications['11:A'].forward);assert.equal(c.fleet.sor.damage[-1].attached,false);assert.throws(()=>readSave({foo:1}));
const zip=makeZip([['data/project.json',JSON.stringify(next)],['assets/imported/test.glb',new Uint8Array(await file.arrayBuffer())]]);await fs.writeFile(process.argv[2]||'/tmp/martin-project-test.zip',new Uint8Array(await zip.arrayBuffer()));
console.log('PASS static GLB parse, project schema, map changes, fleet flags, imported model placement, portable career roundtrip and change ZIP generated.');
