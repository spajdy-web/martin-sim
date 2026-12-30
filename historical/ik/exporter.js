/* Small glTF 2.0 writer: indexed meshes, metallic roughness materials, embedded PNGs, named animation channels. */
function exportIkarus(model,options={}){
const T=THREE;
let doc={asset:{version:"2.0",generator:"Martin SIM Ikarus 280 articulated vehicle kit"},scene:0,scenes:[{nodes:[0]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[{byteLength:0}],images:[],textures:[],samplers:[{magFilter:9729,minFilter:9987,wrapS:33071,wrapT:33071}],animations:[]};
let chunks=[],offset=0,materials=new Map(),textures=new Map(),nodes=new Map();
function put(data,target){let aligned=(offset+3)&~3;if(aligned>offset)chunks.push(new Uint8Array(aligned-offset));offset=aligned;let arr=new Uint8Array(data.buffer,data.byteOffset,data.byteLength),i=doc.bufferViews.length;chunks.push(new Uint8Array(arr));doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:arr.byteLength,...(target?{target}:{})});offset+=arr.byteLength;return i}
function accessor(data,type,componentType,target,minmax=false){let n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[type],a={bufferView:put(data,target),componentType,count:data.length/n,type};if(minmax){let lo=Array(n).fill(Infinity),hi=Array(n).fill(-Infinity);for(let i=0;i<data.length;i++){lo[i%n]=Math.min(lo[i%n],data[i]);hi[i%n]=Math.max(hi[i%n],data[i])}a.min=lo;a.max=hi}doc.accessors.push(a);return doc.accessors.length-1}
function texture(t){if(textures.has(t.uuid))return textures.get(t.uuid);let base=t.image.toDataURL('image/png').split(',')[1],bin=typeof Buffer!=='undefined'?new Uint8Array(Buffer.from(base,'base64')):Uint8Array.from(atob(base),c=>c.charCodeAt(0));let i=doc.images.length;doc.images.push({name:t.name||'Canvas_texture',bufferView:put(bin),mimeType:'image/png'});let j=doc.textures.length;doc.textures.push({sampler:0,source:i});textures.set(t.uuid,j);return j}
function material(m){if(materials.has(m.uuid))return materials.get(m.uuid);let mp={name:m.name,pbrMetallicRoughness:{baseColorFactor:[m.color.r,m.color.g,m.color.b,m.opacity],metallicFactor:m.metalness||0,roughnessFactor:m.roughness??1},doubleSided:m.side===T.DoubleSide};
 if(m.map)mp.pbrMetallicRoughness.baseColorTexture={index:texture(m.map)};if(m.normalMap)mp.normalTexture={index:texture(m.normalMap),scale:m.normalScale.x};if(m.transparent)mp.alphaMode='BLEND';if(m.emissiveMap)mp.emissiveTexture={index:texture(m.emissiveMap)};if(m.emissive && m.emissiveIntensity){mp.emissiveFactor=[m.emissive.r,m.emissive.g,m.emissive.b].map(x=>Math.min(1,x*m.emissiveIntensity));if(m.emissiveIntensity>1){mp.emissiveFactor=[m.emissive.r,m.emissive.g,m.emissive.b];mp.extensions={KHR_materials_emissive_strength:{emissiveStrength:m.emissiveIntensity}};doc.extensionsUsed=['KHR_materials_emissive_strength']}}
 let i=doc.materials.length;doc.materials.push(mp);materials.set(m.uuid,i);return i}
// Bake sampled articulated shape targets; runtime uses exact geometric deformation.
const poses=[[-35,0],[-23,0],[-12,0],[12,0],[23,0],[35,0],[0,-4],[0,4]];
const targets=new Map();
if(options.animations!==false){model.articulate(0,0);for(const o of model.control.dynamicMeshes){targets.set(o,{baseP:o.geometry.attributes.position.array.slice(),baseN:o.geometry.attributes.normal.array.slice(),samples:[]})}
 for(const [yaw,pitch] of poses){model.articulate(yaw,pitch);for(const [o,a] of targets){a.samples.push({p:new Float32Array(o.geometry.attributes.position.array.map((v,i)=>v-a.baseP[i])),n:new Float32Array(o.geometry.attributes.normal.array.map((v,i)=>v-a.baseN[i]))})}}model.articulate(0,0)}
function walk(o){let node={name:o.name||'Part',translation:o.position.toArray(),rotation:o.quaternion.toArray(),scale:o.scale.toArray()};let i=doc.nodes.length;doc.nodes.push(node);nodes.set(o,i);
 if(o.isMesh){let geo=o.geometry,p=geo.attributes.position,n=geo.attributes.normal,u=geo.attributes.uv;let attr={POSITION:accessor(new Float32Array(p.array),'VEC3',5126,34962,true)};if(n)attr.NORMAL=accessor(new Float32Array(n.array),'VEC3',5126,34962);if(u){let uv=new Float32Array(u.array);for(let j=1;j<uv.length;j+=2)uv[j]=1-uv[j];attr.TEXCOORD_0=accessor(uv,'VEC2',5126,34962)}
 let idx=geo.index?geo.index.array:new Uint32Array(p.count).map((_,i)=>i),use16=p.count<65536,indices=accessor(use16?new Uint16Array(idx):new Uint32Array(idx),'SCALAR',use16?5123:5125,34963);node.mesh=doc.meshes.length;let prim={attributes:attr,indices,material:material(o.material)},entry={name:o.name,primitives:[prim]};if(targets.has(o)){prim.targets=targets.get(o).samples.map(x=>({POSITION:accessor(x.p,'VEC3',5126,34962,true),NORMAL:accessor(x.n,'VEC3',5126,34962)}));entry.weights=poses.map(()=>0);entry.extras={targetNames:poses.map(p=>'yaw_'+p[0]+'_pitch_'+p[1])}}doc.meshes.push(entry)}
 if(o.children.length)node.children=o.children.map(walk);return i}
walk(model.root);doc.nodes[0].extras=model.root.userData;
function anim(name,tracks,times=[0,1.35]){if(!tracks.length)return;let a={name,samplers:[],channels:[]};let input=accessor(new Float32Array(times),'SCALAR',5126,undefined,true);for(const tr of tracks){if(!tr.obj||!nodes.has(tr.obj))continue;let vals=[];for(const rot of tr.rot){let q=new T.Quaternion().setFromEuler(new T.Euler(...rot));vals.push(...q.toArray())}let ix=a.samplers.length;a.samplers.push({input,output:accessor(new Float32Array(vals),'VEC4',5126),interpolation:'LINEAR'});a.channels.push({sampler:ix,target:{node:nodes.get(tr.obj),path:'rotation'}})}if(a.channels.length)doc.animations.push(a)}
model.control.doors.forEach((pairs,i)=>{let tracks=[];for(let p of pairs){let ang=Math.PI*.465;tracks.push({obj:p.pivot,rot:[[0,0,0],[0,p.d*ang,0]]});if(p.child)tracks.push({obj:p.child,rot:[[0,0,0],[0,-2*p.d*ang,0]]})}anim('Door_'+(i+1)+'_open',tracks)});
let angles=[-1,-.5,0,.5,1],tracks=model.control.steer.map(o=>({obj:o,rot:angles.map(x=>[0,-x*.43,0])}));if(model.control.wheel)tracks.push({obj:model.control.wheel,rot:angles.map(x=>[0,0,x*Math.PI*1.2])});anim('Steering_sweep',tracks,[0,.5,1,1.5,2]);
if(model.control.needles)anim('Gauge_sweep',model.control.needles.map((o,i)=>({obj:o,rot:[0,.5,1,.5,0].map(t=>[0,0,2.27-t*4.54*(i===0?1:.72+i*.045)])})),[0,.5,1,1.5,2]);
if(model.control.wiper1)anim('Wipers',[-1,1].map(s=>({obj:model.control['wiper'+s],rot:[[0,0,0],[0,0,-s*.65],[0,0,0]]})),[0,.65,1.3]);
if(model.control.gear)anim('Manual_gear_lever_demo',[{obj:model.control.gear,rot:[[0,0,0],[.32,0,0],[0,0,0],[-.32,0,0],[0,0,0]]}],[0,.5,1,1.5,2]);
if(model.control.park)anim('Parking_brake',[{obj:model.control.park,rot:[[0,0,0],[-.43,0,0]]}],[0,.7]);
if(model.control.pedals)model.control.pedals.forEach((o,i)=>anim(['Accelerator_pedal','Brake_pedal','Clutch_pedal'][i],[{obj:o,rot:[[0,0,0],[.24,0,0],[0,0,0]]}],[0,.5,1]));
if(options.animations!==false){
 function jointClip(name,poseIndices){let a={name,samplers:[],channels:[]},times=poseIndices.map((_,i)=>i*.55),input=accessor(new Float32Array(times),'SCALAR',5126,undefined,true);
  function track(obj,kind,data,type){let ix=a.samplers.length;a.samplers.push({input,output:accessor(new Float32Array(data),type,5126),interpolation:'LINEAR'});a.channels.push({sampler:ix,target:{node:nodes.get(obj),path:kind}})}
  let angles=poseIndices.map(i=>i<0?[0,0]:poses[i]);
  for(let o of model.control.dynamicMeshes)track(o,'weights',poseIndices.flatMap(i=>poses.map((_,j)=>i===j?1:0)),'SCALAR');
  for(let [o,factor] of [[model.control.rearPivot,1],[model.control.turntable,.5]])track(o,'rotation',angles.flatMap(([y,p])=>new T.Quaternion().setFromEuler(new T.Euler(p*Math.PI/180*factor,y*Math.PI/180*factor,0,'YXZ')).toArray()),'VEC4');
  track(model.control.turntable,'translation',angles.flatMap(([y,p])=>[0,.94+.008+Math.abs(p*Math.PI/180)*.55,-1.60]),'VEC3');
  for(let o of model.control.rearSteer)track(o,'rotation',angles.flatMap(([y])=>new T.Quaternion().setFromEuler(new T.Euler(0,-y*Math.PI/180*.45,0)).toArray()),'VEC4');
  doc.animations.push(a)
 }
 jointClip('Articulation_yaw_sweep',[-1,3,4,5,4,3,-1,2,1,0,1,2,-1]);jointClip('Articulation_pitch_sweep',[-1,6,-1,7,-1]);
}
let end=(offset+3)&~3;if(end>offset)chunks.push(new Uint8Array(end-offset));doc.buffers[0].byteLength=end;
if(!doc.images.length){delete doc.images;delete doc.textures;delete doc.samplers}if(!doc.animations.length||options.animations===false)delete doc.animations;
let enc=new TextEncoder().encode(JSON.stringify(doc)),jl=(enc.length+3)&~3,len=12+8+jl+8+end,buf=new Uint8Array(len),dv=new DataView(buf.buffer);dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,len,true);dv.setUint32(12,jl,true);dv.setUint32(16,0x4e4f534a,true);buf.fill(32,20,20+jl);buf.set(enc,20);dv.setUint32(20+jl,end,true);dv.setUint32(24+jl,0x004e4942,true);let o=28+jl;for(let c of chunks){buf.set(c,o);o+=c.length}return buf
}
