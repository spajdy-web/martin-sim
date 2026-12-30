import * as T from '../vendor/three.mjs';import fs from 'node:fs';import vm from 'node:vm';import {createRequire} from 'node:module';import assert from 'node:assert/strict';const require=createRequire(import.meta.url);const {createCanvas}=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/@napi-rs/canvas');globalThis.THREE=T;globalThis.document={createElement:()=>createCanvas(1,1)};vm.runInThisContext(fs.readFileSync(new URL('../model.js',import.meta.url),'utf8')+'\nglobalThis.K=IK17;');let report=[];
for(let variant of Object.keys(K.configs)){let b=K.make(0,variant);b.apply({});b.root.updateMatrixWorld(true);
 // Seat footprints against entry apertures. Seat geometry is 0.43 x 0.44m.
 for(let s of b.control.seats)if(s.x<-.55)for(let i of K.configs[variant].doors){let d=K.doors[i];assert(Math.abs(s.z-d.z)>=d.w/2+.22-1e-6,'seat/door overlap '+JSON.stringify(s)+' slot '+i)}
 let wheelTest=0,tri=new T.Triangle(),triBox=new T.Box3(),inverse=new T.Matrix4(),transform=new T.Matrix4();
 for(let [yaw,steer] of [[-35,-1],[-28,-.75],[-17,-.5],[0,0],[17,.5],[28,.75],[35,1]]){b.apply({yaw,steer});b.root.updateMatrixWorld(true);
  for(let i of [1,2,3])for(let s of ['L','R']){let w=b.root.getObjectByName('Axle_'+i+'_Wheel_'+s);inverse.copy(w.matrixWorld).invert();let obstacles=w.parent.children.filter(x=>['Coachwork','Saloon'].includes(x.name));let slices=[];
  // Conservative tyre envelope above the hub, local X width includes the middle axle's twin.
  for(let yy=.30;yy<.506;yy+=.012){let z=Math.sqrt(Math.max(0,.507**2-yy*yy)),l=-.13,r=.13;if(i===2){if(s==='L')l=-.375;else r=.375}let box=new T.Box3(new T.Vector3(l,yy,-z),new T.Vector3(r,yy+.012,z));slices.push(box)}
  for(let g of obstacles)g.traverse(o=>{if(!o.isMesh)return;let p=o.geometry.attributes.position,ix=o.geometry.index;transform.multiplyMatrices(inverse,o.matrixWorld);
   for(let j=0;j<ix.count;j+=3){for(let h=0;h<3;h++)[tri.a,tri.b,tri.c][h].fromBufferAttribute(p,ix.getX(j+h)).applyMatrix4(transform);triBox.setFromPoints([tri.a,tri.b,tri.c]);if(!slices.some(v=>v.intersectsBox(triBox)))continue;for(let v of slices)assert(!v.intersectsTriangle(tri),'wheel clearance '+variant+' '+i+s+' yaw '+yaw+' steer '+steer+' '+o.name);wheelTest++}
  })
 }
 }
 report.push({variant,seatFootprints:'pass',wheelUpperEnvelope:'pass',poses:7,axles:3,checkedTyreEnvelopeCandidateTriangles:wheelTest});console.log('PASS',report.at(-1))
}
fs.writeFileSync(new URL('clearance.json',import.meta.url),JSON.stringify(report,null,2));
