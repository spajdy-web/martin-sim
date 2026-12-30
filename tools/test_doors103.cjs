const fs=require('fs'),vm=require('vm'),{createCanvas}=require('@napi-rs/canvas'),assert=require('node:assert/strict');
const path=require('path'),root=path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,'src',name+'.mjs'),'utf8');
const lib=fs.readFileSync(path.join(root,'vendor','three.module.js'),'utf8').replace('\nexport {','\nreturn {');
const model=Object.fromEntries(['sor','sor_mid'].map(n=>[n,fs.readFileSync(path.join(root,'assets','models',n+'.glb')).toString('base64')]));
const code='const THREE=(()=>{'+lib+'})();\n'+read('simulation').replace(/export /g,'')+'\n'+read('vehicle')+'\n'+read('sor')+'\n'+`
const material=(c,opts={})=>new THREE.MeshStandardMaterial({color:c,...opts}),flat=(c,opts={})=>new THREE.MeshBasicMaterial({color:c,...opts});
function meshBox(parent,w,h,d,x,y,z,mat){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);parent.add(m);return m;}
for(const lod of [0,1]){
 const model=makeSOR(lod),s=resetState('sor'),leaves=[];
 model.bus.traverse(o=>{if(/^Door_\\d+_(front|rear)$/.test(o.name))leaves.push(o);});
 assert.equal(leaves.length,6);
 const origins=leaves.map(o=>o.position.clone());
 s.doors.fill(true);model.update(s,.5,'10 TEST');model.bus.updateMatrixWorld(true);
 leaves.forEach((o,i)=>{assert(o.position.x<origins[i].x-.60);assert(Math.abs(o.rotation.y)>1.5);});
 s.doors.fill(false);model.update(s,.5,'10 TEST');
 leaves.forEach((o,i)=>{assert(o.position.distanceTo(origins[i])<1e-8);assert(Math.abs(o.rotation.y)<1e-6);});
}
console.log('PASS SOR detailed/mid: six inward translating and rotating leaves, exact closed positions');
`;
vm.runInNewContext(code,{console,document:{createElement:()=>createCanvas(1,1)},performance,assert,SOR_MODEL_DATA:model,atob,TextDecoder,Blob,URL:{createObjectURL:()=>'',revokeObjectURL:()=>{}},Image:class{}});
