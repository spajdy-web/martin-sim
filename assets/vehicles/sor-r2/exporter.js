/* Small glTF 2.0 writer: indexed meshes, metallic roughness materials, embedded PNGs, named animation channels. */
function writeGLB(model,options={}){
const T=THREE;
let doc={asset:{version:"2.0",generator:"Martin SIM SOR NSG R2"},scene:0,scenes:[{nodes:[0]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[{byteLength:0}],images:[],textures:[],samplers:[{magFilter:9729,minFilter:9987,wrapS:33071,wrapT:33071}],animations:[]};
let chunks=[],offset=0,materials=new Map(),textures=new Map(),nodes=new Map();
function put(data,target){let aligned=(offset+3)&~3;if(aligned>offset)chunks.push(new Uint8Array(aligned-offset));offset=aligned;let arr=new Uint8Array(data.buffer,data.byteOffset,data.byteLength),i=doc.bufferViews.length;chunks.push(new Uint8Array(arr));doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:arr.byteLength,...(target?{target}:{})});offset+=arr.byteLength;return i}
function accessor(data,type,componentType,target,minmax=false){let n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[type],a={bufferView:put(data,target),componentType,count:data.length/n,type};if(minmax){let lo=Array(n).fill(Infinity),hi=Array(n).fill(-Infinity);for(let i=0;i<data.length;i++){lo[i%n]=Math.min(lo[i%n],data[i]);hi[i%n]=Math.max(hi[i%n],data[i])}a.min=lo;a.max=hi}doc.accessors.push(a);return doc.accessors.length-1}
function texture(t){if(textures.has(t.uuid))return textures.get(t.uuid);let base=t.image.toDataURL('image/png').split(',')[1],bin=typeof Buffer!=='undefined'?new Uint8Array(Buffer.from(base,'base64')):Uint8Array.from(atob(base),c=>c.charCodeAt(0));let i=doc.images.length;doc.images.push({name:t.name||'Canvas_texture',bufferView:put(bin),mimeType:'image/png'});let j=doc.textures.length;doc.textures.push({sampler:0,source:i});textures.set(t.uuid,j);return j}
function material(m){if(materials.has(m.uuid))return materials.get(m.uuid);let mp={name:m.name,pbrMetallicRoughness:{baseColorFactor:[m.color.r,m.color.g,m.color.b,m.opacity],metallicFactor:m.metalness||0,roughnessFactor:m.roughness??1},doubleSided:m.side===T.DoubleSide};
 if(m.isMeshBasicMaterial&&m.map){mp.emissiveTexture={index:texture(m.map)};mp.emissiveFactor=[.6,.6,.6]}if(m.map)mp.pbrMetallicRoughness.baseColorTexture={index:texture(m.map)};if(m.normalMap)mp.normalTexture={index:texture(m.normalMap),scale:m.normalScale.x};if(m.transparent)mp.alphaMode='BLEND';if(m.emissiveMap)mp.emissiveTexture={index:texture(m.emissiveMap)};if(m.emissive && m.emissiveIntensity){mp.emissiveFactor=[m.emissive.r,m.emissive.g,m.emissive.b].map(x=>Math.min(1,x*m.emissiveIntensity));if(m.emissiveIntensity>1){mp.emissiveFactor=[m.emissive.r,m.emissive.g,m.emissive.b];mp.extensions={KHR_materials_emissive_strength:{emissiveStrength:m.emissiveIntensity}};doc.extensionsUsed=['KHR_materials_emissive_strength']}}
 let i=doc.materials.length;doc.materials.push(mp);materials.set(m.uuid,i);return i}
function walk(o){let node={name:o.name||'Part',translation:o.position.toArray(),rotation:o.quaternion.toArray(),scale:o.scale.toArray()};let i=doc.nodes.length;doc.nodes.push(node);nodes.set(o,i);
 if(o.isMesh){let geo=o.geometry,p=geo.attributes.position,n=geo.attributes.normal,u=geo.attributes.uv;let attr={POSITION:accessor(new Float32Array(p.array),'VEC3',5126,34962,true)};if(n)attr.NORMAL=accessor(new Float32Array(n.array),'VEC3',5126,34962);if(u){let uv=new Float32Array(u.array);for(let j=1;j<uv.length;j+=2)uv[j]=1-uv[j];attr.TEXCOORD_0=accessor(uv,'VEC2',5126,34962)}
 let idx=geo.index?geo.index.array:new Uint32Array(p.count).map((_,i)=>i),use16=p.count<65536,indices=accessor(use16?new Uint16Array(idx):new Uint32Array(idx),'SCALAR',use16?5123:5125,34963);node.mesh=doc.meshes.length;doc.meshes.push({name:o.name,primitives:[{attributes:attr,indices,material:material(o.material)}]})}
 if(o.children.length)node.children=o.children.filter(c=>c.visible).map(walk);return i}
walk(model.root);doc.nodes[0].extras=model.root.userData;
function anim(name,tracks,times=[0,1.35]){
 if(!tracks.length)return;let a={name,samplers:[],channels:[]};
 let input=accessor(new Float32Array(times),'SCALAR',5126,undefined,true);
 for(const tr of tracks){if(!tr.obj||!nodes.has(tr.obj))continue;
  for(let path of ['rotation','translation']){
   let values=path==='rotation'?tr.rot:tr.pos;if(!values)continue;
   let vals=[];for(let v of values){if(path==='rotation')vals.push(...new T.Quaternion().setFromEuler(new T.Euler(...v)).toArray());else vals.push(...v)}
   let ix=a.samplers.length;a.samplers.push({input,output:accessor(new Float32Array(vals),path==='rotation'?'VEC4':'VEC3',5126),interpolation:'LINEAR'});
   a.channels.push({sampler:ix,target:{node:nodes.get(tr.obj),path}})
  }
 }
 if(a.channels.length)doc.animations.push(a)
}
model.doors.forEach((pair,i)=>{let tracks=pair.map(obj=>({obj,rot:[],pos:[]})),times=[];for(let j=0;j<=32;j++){times.push(j/24);model.pose(i,.5-.5*Math.cos(Math.PI*j/32));tracks.forEach(t=>{t.rot.push(t.obj.rotation.toArray().slice(0,3));t.pos.push(t.obj.position.toArray())})}anim('D'+(i+1),tracks,times);model.pose(i,0)});
anim('Steer',model.wheels.filter(t=>!t.i).map(t=>({obj:t.pivot,rot:[[0,-.43,0],[0,0,0],[0,.43,0]]})),[0,1,2]);
let end=(offset+3)&~3;if(end>offset)chunks.push(new Uint8Array(end-offset));doc.buffers[0].byteLength=end;
if(!doc.images.length){delete doc.images;delete doc.textures;delete doc.samplers}if(!doc.animations.length||options.animations===false)delete doc.animations;
let enc=new TextEncoder().encode(JSON.stringify(doc)),jl=(enc.length+3)&~3,len=12+8+jl+8+end,buf=new Uint8Array(len),dv=new DataView(buf.buffer);dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,len,true);dv.setUint32(12,jl,true);dv.setUint32(16,0x4e4f534a,true);buf.fill(32,20,20+jl);buf.set(enc,20);dv.setUint32(20+jl,end,true);dv.setUint32(24+jl,0x004e4942,true);let o=28+jl;for(let c of chunks){buf.set(c,o);o+=c.length}return buf
}
