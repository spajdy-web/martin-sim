import * as THREE from './vendor/three.mjs';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import vm from 'node:vm';
const require=createRequire(import.meta.url);
let canvas;try{canvas=require(process.env.CANVAS_PACKAGE || '@napi-rs/canvas')}catch(e){canvas=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/@napi-rs/canvas')}
globalThis.THREE=THREE;globalThis.document={createElement(type){if(type==='canvas')return canvas.createCanvas(1,1);throw Error(type)}};
const dir=path.dirname(new URL(import.meta.url).pathname);fs.mkdirSync(dir+'/models',{recursive:true});
vm.runInThisContext(fs.readFileSync(dir+'/model.js','utf8')+'\nglobalThis.K=SM17;');vm.runInThisContext(fs.readFileSync(dir+'/exporter.js','utf8'));
vm.runInThisContext(fs.readFileSync(dir+'/../../src/vehicles/heritage.js','utf8'));
const all=[];
function physical(k){
 const obj=new THREE.Group();obj.rotation.y=Math.PI;obj.position.z=-2.27;k.root.add(obj);
 for(let side of [-1,1]){const r=rig17(obj,{historical:true,front:7.8375},side);r.apply(newDamage17()[side]);r.face.parent.children.at(-1).removeFromParent()}
 for(const side of [false,true]){
 const c=canvas.createCanvas(side?896:256,256),x=c.getContext('2d');x.fillStyle='#edc746';x.fillRect(0,0,c.width,256);x.fillStyle='#17160f';x.textAlign='center';x.textBaseline='middle';x.font='bold 188px serif';x.fillText('10',128,134,231);if(side){x.font='bold 76px serif';x.fillText('Vrútky, žel. stanica',567,81,614);x.font='bold 49px serif';x.fillText('Martin – Priekopa',567,174,608)}
 const b=new THREE.Mesh(new THREE.PlaneGeometry(side?.91:.29,.27),new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(c),roughness:.88}));
 b.name=side?'PaperSide':'PaperFront';b.position.set(side?1.222:.72,1.72,side?-5.55:-7.55);b.rotation.y=side?Math.PI/2:Math.PI;obj.add(b)}
}
for(let i=0;i<4;i++){let k=K.make(i);physical(k);k.apply({doorPos:[0,0,0],livery:0});let ext=new THREE.Box3().setFromObject(k.root);let counts={...k.counts,seatCount:k.root.userData.seatCount,bounds:ext.getSize(new THREE.Vector3()).toArray()};console.log(i,counts);
 for(let l=0;l<2;l++){k.material.cream.color.setHex(l?0xe6d7b4:0xe8d8ae);k.material.paint.color.setHex(l?0x68724a:0xb72d24);fs.writeFileSync(dir+'/models/Karosa_SM11_LOD'+i+(l?'_Olive':'')+'.glb',exportSM11(k))}
 all.push(counts);
}
fs.writeFileSync(dir+'/tests/model_counts.json',JSON.stringify(all,null,2))
