import * as THREE from '../vendor/three.mjs';
import fs from 'node:fs';import vm from 'node:vm';import {createRequire} from 'node:module';import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
let canvas;try{canvas=require('@napi-rs/canvas')}catch{canvas=require(process.env.CANVAS_PACKAGE||'/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/@napi-rs/canvas')}
globalThis.THREE=THREE;globalThis.document={createElement:()=>canvas.createCanvas(1,1)};
vm.runInThisContext(fs.readFileSync(new URL('../model.js',import.meta.url),'utf8')+'\nglobalThis.K=SM17;');
const tests=[];function check(n,fn){fn();tests.push(n);console.log('PASS',n)}
for(let i=0;i<4;i++){let b=K.make(i);let N=0;check('LOD '+i+' finite positions, normals unit length, valid nondegenerate indexed triangles',()=>{b.root.traverse(o=>{if(!o.isMesh)return;let g=o.geometry,p=g.attributes.position,n=g.attributes.normal;for(let v of p.array)assert(Number.isFinite(v));for(let j=0;j<n.count;j++)assert(Math.abs(Math.hypot(n.getX(j),n.getY(j),n.getZ(j))-1)<1e-4);for(let ix of g.index.array)assert(ix>=0&&ix<p.count);N+=g.index.count/3});assert.equal(N,b.counts.triangles)});
check('LOD '+i+' budgets and axle wheelbase',()=>{assert(N<=[120000,25000,7000,1500][i]);assert(Math.abs(K.dimensions.axles[0]-K.dimensions.axles[1]-5.5)<1e-9);assert.equal(b.control.doors.length,3);assert.equal(b.control.steer.length,2)});
check('LOD '+i+' livery switching is reversible',()=>{b.apply({livery:0});let color=b.material.paint.color.getHex();b.apply({livery:1});assert.notEqual(b.material.paint.color.getHex(),color);b.apply({livery:0});assert.equal(b.material.paint.color.getHex(),color)});
check('LOD '+i+' 3 independently articulated doors, 3/4/4 leaves, sampled 0–100% motion',()=>{
 assert.deepEqual(b.root.userData.doorLeaves,[3,4,4]);
 for(let d=0;d<3;d++){let dim=K.dimensions.doors[d],pairs=b.control.doors[d];assert.equal(pairs.length,2);assert.equal(pairs.reduce((n,p)=>n+1+Number(!!p.child),0),d===0?3:4);
  for(let t of [0,.1,.25,.5,.75,1]){let pos=[0,0,0];pos[d]=t;b.apply({doorPos:pos});b.root.updateMatrixWorld(true);
   for(let k of [0,1,2])for(let p of b.control.doors[k]){assert(Math.abs(p.pivot.rotation.y-(k===d?t:0)*p.d*Math.PI*.465)<1e-7);if(p.child)assert(Math.abs(p.child.rotation.y+2*(k===d?t:0)*p.d*Math.PI*.465)<1e-7)}
   for(let p of pairs){let end=new THREE.Vector3(0,1.4,p.d*p.leafw).applyMatrix4((p.child||p.pivot).matrixWorld);assert(end.x>=-1.26);assert(Math.abs(end.z-dim.z)<=dim.w/2+.03);assert(end.x<-.84)}
  }
 }
});
check('LOD '+i+' stair clearance: every door triangle at 61 positions vs real tread, riser and nosing boxes',()=>{
 const tri=new THREE.Triangle(),p=new THREE.Vector3(),bb=new THREE.Box3();
 for(let d=0;d<3;d++){
  const door=b.root.getObjectByName('Door_'+(d+1)),boxes=b.control.stairBoxes[d].map(o=>({name:o.name,box:new THREE.Box3(new THREE.Vector3(...o.min),new THREE.Vector3(...o.max)).expandByScalar(-.001)}));
  for(let k=0;k<=60;k++){let pos=[0,0,0];pos[d]=k/60;b.apply({doorPos:pos});b.root.updateMatrixWorld(true);
   door.traverse(o=>{if(!o.isMesh)return;bb.setFromObject(o);let near=boxes.filter(v=>v.box.intersectsBox(bb));if(!near.length)return;let g=o.geometry,ps=g.attributes.position,ix=g.index;
    for(let j=0;j<ix.count;j+=3){for(let h=0;h<3;h++)[tri.a,tri.b,tri.c][h].fromBufferAttribute(ps,ix.getX(j+h)).applyMatrix4(o.matrixWorld);
     for(const v of near)assert(!v.box.intersectsTriangle(tri),'door '+(d+1)+' t='+k+'/60 vs '+v.name+' in '+o.name);
    }
   });
  }
 }
});
if(i<=1)check('LOD '+i+' tyre upper arc clearance: floor and curved tubs against swept front and rear tyre envelope',()=>{
 // Conservative local boxes enclose the top of the tyre, rotating with its wheel.
 const obstacle=b.root.getObjectByName('Wheel_clearance_floor'),tri=new THREE.Triangle(),v=new THREE.Vector3(),inv=new THREE.Matrix4(),bb=new THREE.Box3();
 const positions=[-1,-.75,-.5,-.25,0,.25,.5,.75,1];
 for(const turn of positions){b.apply({steer:turn});b.root.updateMatrixWorld(true);
  for(const name of ['Front_Wheel_L','Front_Wheel_R','Rear_Wheel_L','Rear_Wheel_R']){
   const w=b.root.getObjectByName(name);inv.copy(w.matrixWorld).invert();let boxList=[];
   // Thin vertical slabs enclose the circular tyre cross section from floor height upwards.
   for(let y=.30;y<.515;y+=.015){let z=Math.sqrt(Math.max(0,.52**2-y*y)),x0=name.startsWith('Rear')?-.25:-.15,x1=name.startsWith('Rear')?.25:.15;boxList.push(new THREE.Box3(new THREE.Vector3(x0,y,-z),new THREE.Vector3(x1,y+.015,z)))}
   obstacle.traverse(o=>{if(!o.isMesh)return;let g=o.geometry,ps=g.attributes.position,ix=g.index;let transform=new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld);
    for(let j=0;j<ix.count;j+=3){for(let h=0;h<3;h++)[tri.a,tri.b,tri.c][h].fromBufferAttribute(ps,ix.getX(j+h)).applyMatrix4(transform);
     bb.setFromPoints([tri.a,tri.b,tri.c]);for(let box of boxList)if(box.intersectsBox(bb))assert(!box.intersectsTriangle(tri),name+' steer '+turn+' vs '+o.name);
    }
   });
  }
 }
});
check('LOD '+i+' steering responds',()=>{b.apply({steer:1});assert(Math.abs(b.control.steer[0].rotation.y+.43)<1e-6);b.apply({steer:-1});assert(Math.abs(b.control.steer[1].rotation.y-.43)<1e-6)});
check('LOD '+i+' physical handedness: right-side entrances, left-side wheels and driver',()=>{
 b.apply({doorPos:[0,0,0]});b.root.updateMatrixWorld(true);assert.equal(b.root.userData.right,'-X');for(let pairs of b.control.doors)for(let p of pairs)assert(p.pivot.getWorldPosition(new THREE.Vector3()).x<-1.2);
 assert(b.root.getObjectByName('Front_Wheel_R').position.x<0);assert(b.root.getObjectByName('Front_Wheel_L').position.x>0);
 if(i===0)assert(b.root.getObjectByName('Steering_wheel').getWorldPosition(new THREE.Vector3()).x>.6);
 if(i<=1){let g=b.root.getObjectByName('05_DriverStation');let seat=g.children.find(o=>o.isMesh&&o.material.name==='Vinyl_Seats');assert(seat);assert(new THREE.Box3().setFromObject(seat).getCenter(new THREE.Vector3()).x>.45)}
});
check('LOD '+i+' front and rear round-lamp symmetry; no rear ventilation',()=>{
 if(i<3){for(let s of [-1,1]){let suffix=s<0?'L':'R';for(let [f,r] of [['low'+suffix,'tail'+s],['high'+suffix,'brake'+s],['indicatorF'+s,'indicatorR'+s],['markerF'+s,'markerR'+s]]){let a=b.lightPoints[f].pos,c=b.lightPoints[r].pos;assert(Math.abs(a.x-c.x)<1e-8);assert(Math.abs(a.y-c.y)<1e-8);assert(Math.abs(a.z+c.z)<1e-8)}}}
 let found=false;b.root.traverse(o=>{if(/Rear_vent_slot|Rear_service_cover/.test(o.name))found=true});assert(!found);
});
if(i===0)check('LOD0 29 seats, 5 needles, 6 indicators; lights and gauge test',()=>{assert.equal(b.root.userData.seatCount,29);assert.equal(b.control.needles.length,5);assert.equal(b.control.indicators.length,6);b.apply({low:true,brake:true,dash:true,saloon:true,test:true,gauge:1,sign:true,blink:true,left:true});assert(b.luminous.lowL.emissiveIntensity>0);assert(b.luminous['indicatorF-1'].emissiveIntensity>0);assert.equal(b.luminous.indicatorF1.emissiveIntensity,0);assert(b.lightPoints['indicatorF-1'].pos.x>0);assert(b.luminous.brake1.emissiveIntensity>0);assert(b.control.gaugeMats.every(m=>m.emissiveIntensity>0));assert(b.control.indicators.every(m=>m.emissiveIntensity>0));assert(b.control.saloonMat.emissiveIntensity>0);assert(b.control.needles[0].rotation.z<0);b.apply({});assert(b.luminous.lowL.emissiveIntensity===0)})
}
for(let name of fs.readdirSync(new URL('../models/',import.meta.url)).filter(n=>n.endsWith('.glb'))){check(name+' GLB 2.0 chunks, accessor ranges, named animations and embedded image signatures',()=>{let f=fs.readFileSync(new URL('../models/'+name,import.meta.url));assert.equal(f.readUInt32LE(0),0x46546c67);assert.equal(f.readUInt32LE(4),2);assert.equal(f.readUInt32LE(8),f.length);let jl=f.readUInt32LE(12);let doc=JSON.parse(f.subarray(20,20+jl).toString());assert.equal(f.readUInt32LE(24+jl),0x004e4942);let bytes=f.readUInt32LE(20+jl),base=28+jl;assert.equal(base+bytes,f.length);for(let v of doc.bufferViews)assert(v.byteOffset+v.byteLength<=bytes);for(let m of doc.meshes)for(let p of m.primitives){assert(doc.accessors[p.indices].count%3===0);let a=doc.accessors[p.indices],v=doc.bufferViews[a.bufferView],n=doc.accessors[p.attributes.POSITION].count;for(let i=0;i<a.count;i++){let j=base+v.byteOffset+i*(a.componentType===5123?2:4);assert((a.componentType===5123?f.readUInt16LE(j):f.readUInt32LE(j))<n)}}for(let im of doc.images||[]){let v=doc.bufferViews[im.bufferView];assert.equal(f.subarray(base+v.byteOffset,base+v.byteOffset+8).toString('hex'),'89504e470d0a1a0a')}for(let i=1;i<=3;i++)assert.equal(doc.animations.find(a=>a.name==='Door_'+i+'_open').channels.length,i===1?3:4);assert.deepEqual(doc.nodes[0].extras.doorLeaves,[3,4,4]);assert(doc.animations.some(a=>a.name==='Steering_sweep'))})}
fs.writeFileSync(new URL('validation.json',import.meta.url),JSON.stringify({passed:tests.length,tests},null,2));
