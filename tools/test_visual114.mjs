import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import * as THREE from '../vendor/three.module.js';
const require=createRequire(import.meta.url),{createCanvas}=require('@napi-rs/canvas');
globalThis.document={createElement(type){assert.equal(type,'canvas');return createCanvas(1,1);}};
const {planarSurfaceMaterial,makeWorldFX}=new Function('THREE',readFileSync(new URL('../src/engine/visuals.js',import.meta.url),'utf8')+';return {planarSurfaceMaterial,makeWorldFX};')(THREE);
for(const kind of ['asphalt','plaster']){const m=planarSurfaceMaterial(kind);assert(m.isMeshStandardMaterial);assert(m.map&&m.normalMap&&m.roughnessMap);assert.equal(m.map.image.width,128);assert.equal(m.map.colorSpace,THREE.SRGBColorSpace);assert.equal(m.normalMap.colorSpace,THREE.NoColorSpace);assert(m.userData.shared);}
let renderTarget=null,calls=[];const fake={extensions:{has:()=>true},autoClear:false,getDrawingBufferSize:v=>v.set(1000,700),getRenderTarget:()=>renderTarget,setRenderTarget:t=>renderTarget=t,render:(s,c)=>calls.push({target:renderTarget?.width??0,shader:s.children[0]?.material?.isShaderMaterial||false})};
makeWorldFX(fake).render(new THREE.Scene(),new THREE.PerspectiveCamera(),'auto');assert.deepEqual(calls.map(c=>c.target),[1000,250,250,250,0]);assert.equal(fake.autoClear,false);assert.equal(renderTarget,null);
console.log('PASS generated PBR maps, HDR world target, quarter-res bloom and renderer state restoration (CPU mock; not GPU shader validation)');
