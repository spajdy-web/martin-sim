import * as THREE from './vendor/three.mjs';import fs from 'node:fs';import vm from 'node:vm';import {createRequire} from 'node:module';import path from 'node:path';const require=createRequire(import.meta.url);let canvas;try{canvas=require('@napi-rs/canvas')}catch(e){canvas=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/@napi-rs/canvas')}globalThis.THREE=THREE;globalThis.document={createElement:()=>canvas.createCanvas(1,1)};const dir=path.dirname(new URL(import.meta.url).pathname);vm.runInThisContext(fs.readFileSync(dir+'/model.js','utf8')+'\nglobalThis.K=IK17;');vm.runInThisContext(fs.readFileSync(dir+'/exporter.js','utf8'));
Object.assign(globalThis,await import('../../src/engine/simulation.mjs'));
vm.runInThisContext(fs.readFileSync(dir+'/../../src/vehicles/cockpit-profile.js','utf8'));
globalThis.driverEyeLocal21=state=>new THREE.Vector3(...cockpitProfile22(state.vehicleId).eye);
vm.runInThisContext(fs.readFileSync(dir+'/../../src/vehicles/heritage.js','utf8'));
globalThis.scene=new THREE.Scene();
for(let i=0;i<5;i++){
 const k=K.make(0,'280.08');k.apply({doorPos:[0,0,0,0]});
 k.root.getObjectByName('Mirror_1')?.removeFromParent();
 const obj=new THREE.Group();obj.rotation.y=Math.PI;obj.position.z=.39;k.root.add(obj);
 const r=rig17(obj,BUS_CONFIG.ik08,1),d=newDamage17()[1];
 strike17(d,[0,2,5,9,16][i],.23,2);
 r.apply(d);if(i===4)r.zones[1].parent.removeFromParent();if(i<3)r.face.parent.children.at(-1).removeFromParent();
 console.log(i,d.level);fs.writeFileSync(dir+'/tests/stage'+i+'.glb',exportIkarus(k,{animations:false}));
}
