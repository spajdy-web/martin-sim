// Optional visual/geometry audit. Run with @napi-rs/canvas installed.
// Uses the same vendored Three.js and the actual cockpit builder, no WebGL required.
const fs=require('fs'),vm=require('vm'),{createCanvas}=require('@napi-rs/canvas'),assert=require('node:assert/strict');
const path=require('path'),root=path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,'src',name+'.mjs'),'utf8');
const lib=fs.readFileSync(path.join(root,'vendor','three.module.js'),'utf8').replace('\nexport {','\nreturn {');
const script='const THREE=(()=>{'+lib+'})();\n'+read('simulation').replace(/export /g,'')+'\n'+read('dashboard')+'\n'+read('sor-dashboard')+'\n'+read('vehicle')+'\n'+`
const material=(c,opts={})=>new THREE.MeshStandardMaterial({color:c,roughness:.88,...opts}),flat=(c,opts={})=>new THREE.MeshBasicMaterial({color:c,...opts});
function meshBox(parent,w,h,d,x,y,z,mat){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);parent.add(m);return m;}
const generic=buildCabin(),sor=buildCabin(true);
const s=resetState('sor');Object.assign(s,{battery:true,engine:true,air1:9.2,air2:9.4,airReady:true,gear:1,transmission:3,rpm:1500,speed:9.5,oilTemp:82,drivingTime:740,meters:2310,lightMode:2,lights:true});
const info={visible:true,line:'10',destination:'Vrútky',clock:'08:01',direction:'Linka 10',label:'NASLEDUJÚCA ZASTÁVKA',next:'Turčan',distance:'100 m',delay:'+00:00',progress:'1/19'};
const box=(group,camera)=>{let b={minX:Infinity,maxX:-Infinity,minY:Infinity,maxY:-Infinity};group.traverseVisible(o=>{if(!o.isMesh||o.material.opacity===0)return;const pos=o.geometry.attributes.position;for(let i=0;i<pos.count;i++){const p=new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).project(camera);b.minX=Math.min(b.minX,p.x);b.maxX=Math.max(b.maxX,p.x);b.minY=Math.min(b.minY,p.y);b.maxY=Math.max(b.maxY,p.y);}});return b;};
for(const ratio of [4/3,16/9,1.1,2.1])for(const touch of [false,true]){
 sor.layout(ratio,touch);sor.update(s,info);sor.cab.updateMatrixWorld(true);
 const camera=new THREE.PerspectiveCamera(67,ratio,.18,23500);camera.updateMatrixWorld(true);
 const deck=box(sor.sorDeck,camera),pc=box(sor.cab.getObjectByName('Trip computer'),camera);
 assert(Math.abs(sor.sorDeck.rotation.x+Math.PI/4)<1e-10);
 assert(deck.maxY<pc.minY-.015,'computer vertical gap absent '+JSON.stringify({ratio,touch,deck,pc}));
 assert(pc.maxX<1&&pc.minX>-1,'PC offscreen');
 const dash=box(sor.cab.getObjectByName('SOR digital display'),camera),wheel=box(sor.cab.getObjectByName('Steering wheel'),camera);const covered=Math.max(0,Math.min(wheel.maxY,dash.maxY)-dash.minY)/(dash.maxY-dash.minY);assert(covered<.20,'wheel occludes too much of screen '+covered);
 for(const control of sor.controls){const q=control.getWorldPosition(new THREE.Vector3()).project(camera);assert(Math.abs(q.x)<1&&Math.abs(q.y)<1,'offscreen control '+control.userData.action);const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(q.x,q.y),camera);const hit=ray.intersectObjects(sor.controls,false)[0];assert(hit&&hit.object.userData.action===control.userData.action,'blocked control '+control.userData.action);}
 console.log('projection',ratio.toFixed(2),touch?'touch':'desktop','upper edge screen height',((1-deck.maxY)/2).toFixed(3),'PC gap',((pc.minY-deck.maxY)/2).toFixed(3));
}
assert.deepEqual(SOR_GAUGE_RANGES.air.red,[[5,7.5],[11,12]]);
assert.deepEqual(SOR_GAUGE_RANGES.oil.red,[[100,120]]);
assert(sor.sorGear[0].pivot.position.z<sor.sorGear[1].pivot.position.z);
assert.equal(sor.sorGear[0].icon.material.color.getHex(),0xffd84a);
s.gear=0;sor.update(s,info);assert(sor.sorGear[1].pivot.position.z<sor.sorGear[0].pivot.position.z);
const demand=sor.sorRockers.find(x=>x.action==='demand'),interior=sor.sorRockers.find(x=>x.action==='interior-lower');
assert.equal(demand.positions,2);assert.equal(demand.position,2);s.demandEnabled=true;sor.update(s,info);assert.equal(demand.position,1);assert(demand.pivot.rotation.x>0);
assert.equal(interior.positions,3);assert.equal(interior.position,0);s.interiorLights=true;s.interiorLightPosition=1;sor.update(s,info);assert.equal(interior.position,1);s.interiorLightPosition=2;sor.update(s,info);assert.equal(interior.position,2);assert(interior.pivot.rotation.x<0);
s.interiorLights=false;s.demandEnabled=false;s.gear=1;sor.update(s,info);
generic.layout(16/9,false);generic.update(resetState(),info);
if(output){
 sor.layout(4/3,true);sor.update(s,info);sor.cab.updateMatrixWorld(true);
 write(output+'/display-drive.png',sor.dashCanvas.toBuffer('image/png'));
 // Export the actual meshes, poses and textures for a renderer-independent audit.
 const meshes=[],textures=new Map();let seq=0;
 sor.cab.traverseVisible(o=>{
  if(!o.isMesh||o.material.opacity===0)return;
  const g=o.geometry,mat=o.material,pos=g.attributes.position,uv=g.attributes.uv,vertices=[],texcoords=[],indices=g.index?Array.from(g.index.array):Array.from({length:pos.count},(_,i)=>i);
  for(let i=0;i<pos.count;i++){const p=new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);vertices.push([p.x,p.y,p.z]);if(uv)texcoords.push([uv.getX(i),uv.getY(i)]);}
  const im=mat.map?.image;let texture=null;if(im&&typeof im.toBuffer==='function'){if(!textures.has(im)){const name='tex'+seq+++'.png';write(output+'/'+name,im.toBuffer('image/png'));textures.set(im,name);}texture=textures.get(im);}
  meshes.push({name:o.name||'mesh',vertices,texcoords,indices,color:mat.color?.toArray()||[.1,.1,.1],texture,tint:mat.color?.toArray()||[1,1,1],basic:mat.isMeshBasicMaterial,transparent:mat.transparent||false,rough:mat.roughness||.8});
 });
 write(output+'/cockpit.json',JSON.stringify(meshes));
 s.speed=0;s.demandEnabled=true;s.doors[1]=true;s.requestedDoors[0]=true;sor.update(s,info);write(output+'/display-doors.png',sor.dashCanvas.toBuffer('image/png'));
}
console.log('PASS SOR 0.10.002: sloped unified deck, no PC overlap, controls on-screen, gear travel, yellow active, two/three positions, warning bands, render');
`;
vm.runInNewContext(script,{console,document:{createElement:()=>createCanvas(1,1)},performance,assert,output:process.argv[2]||'',write:fs.writeFileSync});
