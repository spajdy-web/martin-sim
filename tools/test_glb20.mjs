import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import {loadGLB} from '../shared/glb.js';
const require=createRequire(import.meta.url),{loadImage}=require('@napi-rs/canvas');
global.Image=class {set src(s){fetch(s).then(r=>r.arrayBuffer()).then(b=>loadImage(Buffer.from(b))).then(i=>{this.width=i.width;this.height=i.height;this.onload()}).catch(e=>this.onerror(e))}};
for(const p of ['assets/vehicles/sor.glb','historical/sm/models/Karosa_SM11_LOD0.glb','historical/ik/models/Ikarus_280_08_LOD0_Burgundy.glb']){
 const m=await loadGLB(new Blob([await fs.readFile(new URL('../'+p,import.meta.url))]));
 console.log('PASS GLB',p,m.triangles,m.size.toArray());
}
