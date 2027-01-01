// Embedded GLB: shared immutable mesh geometry and textures, independent animated pivots.
const sorAssets=new Map();let sorEnvironment=null;
function sorReflection(){
 if(sorEnvironment)return sorEnvironment;
 // Small offline sky/horizon reflection, shared by every SOR, not a scene-wide effect.
 if(typeof renderMode==='undefined'||renderMode!=='webgl')return null;
 try{const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);
 for(const [t,col] of [[0,'#77a4c8'],[.38,'#bdd6e1'],[.49,'#eff2e7'],[.51,'#a9ad9b'],[1,'#686d62']])g.addColorStop(t,col);
 x.fillStyle=g;x.fillRect(0,0,512,256);
 for(const [a,w,h] of [[30,48,32],[130,72,48],[255,45,41],[365,65,56],[450,30,30]]){x.fillStyle='#84918e';x.fillRect(a,128-h,w,h);x.fillStyle='#d5dad3';for(let j=3;j<w-5;j+=10)x.fillRect(a+j,131-h,5,h-7);}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.mapping=THREE.EquirectangularReflectionMapping;
 const pm=new THREE.PMREMGenerator(renderer);sorEnvironment=pm.fromEquirectangular(t).texture;t.dispose();pm.dispose();return sorEnvironment;
 }catch(e){return null;}
}
function readSORAsset(key){
 if(sorAssets.has(key))return sorAssets.get(key);
 const bytes=typeof SOR_MODEL_DATA[key]==='string'?Uint8Array.from(atob(SOR_MODEL_DATA[key]),c=>c.charCodeAt(0)):SOR_MODEL_DATA[key],dv=new DataView(bytes.buffer),jlen=dv.getUint32(12,true),g=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+jlen))),bin=20+jlen+8;
 const types={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},dims={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
 function accessor(i){const a=g.accessors[i],b=g.bufferViews[a.bufferView],T=types[a.componentType],n=dims[a.type],p=bin+(b.byteOffset||0)+(a.byteOffset||0),stride=b.byteStride||n*T.BYTES_PER_ELEMENT;let arr;if(stride===n*T.BYTES_PER_ELEMENT)arr=new T(bytes.buffer,p,a.count*n);else{arr=new T(a.count*n);for(let j=0;j<a.count;j++)arr.set(new T(bytes.buffer,p+j*stride,n),j*n);}return new THREE.BufferAttribute(arr,n,a.normalized||false);}
 const textures=(g.textures||[]).map(t=>{const im=g.images[t.source],b=g.bufferViews[im.bufferView],url=URL.createObjectURL(new Blob([bytes.subarray(bin+(b.byteOffset||0),bin+(b.byteOffset||0)+b.byteLength)],{type:im.mimeType||'image/png'})),tex=new THREE.Texture(),img=new Image();tex.colorSpace=THREE.SRGBColorSpace;tex.flipY=false;img.onload=()=>{tex.image=img;tex.needsUpdate=true;URL.revokeObjectURL(url);};img.onerror=()=>URL.revokeObjectURL(url);img.src=url;return tex;});
 const env=sorReflection();
 const mats=g.materials.map(m=>{const p=m.pbrMetallicRoughness||{},c=p.baseColorFactor||[1,1,1,1],e=m.emissiveFactor||[0,0,0];return new THREE.MeshStandardMaterial({name:m.name,envMap:env,envMapIntensity:.65,color:new THREE.Color(c[0],c[1],c[2]),map:p.baseColorTexture?textures[p.baseColorTexture.index]:null,emissiveMap:m.emissiveTexture?textures[m.emissiveTexture.index]:null,metalness:p.metallicFactor??0,roughness:p.roughnessFactor??1,opacity:c[3],transparent:m.alphaMode==='BLEND'||c[3]<1,depthWrite:c[3]>=1,side:m.doubleSided?THREE.DoubleSide:THREE.FrontSide,emissive:new THREE.Color(...e)});});
 const models=g.meshes.map(m=>m.primitives.map(p=>{const geo=new THREE.BufferGeometry();for(const [k,v] of Object.entries(p.attributes)){const a={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',COLOR_0:'color'}[k];if(a)geo.setAttribute(a,accessor(v));}if(p.indices!==undefined)geo.setIndex(accessor(p.indices));if(!geo.attributes.normal)geo.computeVertexNormals();geo.computeBoundingSphere();return {geo,mat:mats[p.material]};}));
 const asset={g,models,accessor};sorAssets.set(key,asset);return asset;
}
// The R2 chassis is already based at the rear axle, unlike the old centred mesh.
function makeSOR(lod=0,player=false){
 const level=player?0:Math.min(3,Math.max(1,lod)),key=['sor','sor_mid','sor_far','sor_low'][level];
 const {g,models,accessor}=readSORAsset(key),bus=new THREE.Group(),signs=[],lamps=new Map(),wheels=[],tracks=[],inside=[];
 bus.name='SOR NSG 12 · DPMM · LOD '+level;
 const nodes=g.nodes.map(n=>{
  const o=new THREE.Group();o.name=n.name||'';
  if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);
  if(n.mesh!==undefined)for(const {geo,mat} of models[n.mesh]){
   let m=mat;
   if(['Destination','Rear LED','Side LED','Vesna'].includes(mat.name)){
    const c=document.createElement('canvas');c.width=mat.name==='Rear LED'?192:768;c.height=128;
    const tex=new THREE.CanvasTexture(c);tex.flipY=false;tex.colorSpace=THREE.SRGBColorSpace;
    m=new THREE.MeshBasicMaterial({map:tex,toneMapped:false,side:THREE.DoubleSide});
    signs.push({c,tex,m,kind:mat.name});
   }else if(['main','low','brake','tail','left','right','salon','side'].includes(mat.name)){
    if(!lamps.has(mat.name))lamps.set(mat.name,mat.clone());m=lamps.get(mat.name);
   }else if(player&&['Polymer','Lining','Vinyl','Textile'].includes(mat.name)){
    m=mat.clone();inside.push(m);
   }
   o.add(new THREE.Mesh(geo,m));
  }
  return o;
 });
 g.nodes.forEach((n,i)=>{for(const child of n.children||[])nodes[i].add(nodes[child])});
 for(const i of g.scenes[g.scene||0].nodes)bus.add(nodes[i]);
 for(const o of nodes)if(o.name.startsWith('Axle '))wheels.push({pivot:o,w:o.getObjectByName('Rotation'),front:o.name.startsWith('Axle 0')});
 // Use the two coupled tracks from each exported door clip, including its guided travel.
 for(const clip of g.animations||[]){
  if(!/^D[123]$/.test(clip.name))continue;
  for(const ch of clip.channels){
   const a=clip.samplers[ch.sampler],attr=accessor(a.output);
   tracks.push({index:+clip.name[1]-1,obj:nodes[ch.target.node],rotation:ch.target.path==='rotation',attr});
  }
 }
 const pos=[0,0,0],v=new THREE.Vector3(),q=new THREE.Quaternion();
 function animate(i,t){
  for(const h of tracks)if(h.index===i){
   const f=t*(h.attr.count-1),j=Math.min(h.attr.count-2,Math.floor(f));
   if(h.rotation)h.obj.quaternion.fromBufferAttribute(h.attr,j).slerp(q.fromBufferAttribute(h.attr,j+1),f-j);
   else h.obj.position.fromBufferAttribute(h.attr,j).lerp(v.fromBufferAttribute(h.attr,j+1),f-j);
  }
 }
 const reverse=flat(0x858889),entry=[];
 if(level<=1){
  for(let side of [-1,1])meshBox(bus,.138,.04,.031,.58*side,.752,3.376,reverse);
  for(const z of [-7.45,-2.36,1.8]){const m=flat(0x434844);entry.push(m);meshBox(bus,.05,.016,.43,1.185,2.437,z,m)}
 }
 let phase=0,last=null;
 function update(s,dt,destination='MHD'){
  bus.position.set(s.x,s.y||0,s.z);bus.rotation.set(Math.atan(s.grade||0),-s.yaw,Math.atan(s.roll||0),'YXZ');
  phase=(phase-(s.speed||0)*dt/.47825)%(2*Math.PI);
  for(const a of wheels){if(a.front)a.pivot.rotation.y=-(s.steer||0)*Math.PI/180;a.w.rotation.x=phase}
  for(let i=0;i<3;i++){let p=approach(pos[i],s.doors?.[i]?1:0,dt*.86);if(pos[i]!==p){animate(i,p);pos[i]=p}}
  const mode=s.battery?(s.lightMode??(s.lights?2:0)):0,brake=s.pedal<-.1||(s.retarderActual>5&&Math.abs(s.speed)>.5),flash=s.battery&&Math.floor(performance.now()/400)%2===0;
  const room=s.battery&&s.interiorLights,on={low:mode>=2,main:mode===3,side:mode,tail:mode,brake,left:flash&&(s.indicator===-1||s.indicator===3),right:flash&&(s.indicator===1||s.indicator===3),salon:room};
  for(const [name,m] of lamps){m.emissive.copy(m.color);m.emissiveIntensity=on[name]?1.7:0}
  reverse.color.setHex(s.battery&&s.gear===-1?0xfff9e3:0x858889);
  entry.forEach((m,i)=>m.color.setHex(s.battery&&pos[i]>.01?0xfff7ce:0x434844));
  for(const m of inside){m.emissive.copy(m.color);m.emissiveIntensity=room?.48:0}
  for(const a of signs)a.m.color.setScalar(s.battery?1:.025);
  if(last!==destination){
   last=destination;
   for(const {c,tex,kind} of signs){
    const ctx=c.getContext('2d'),rear=kind==='Rear LED';
    ctx.fillStyle='#101416';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#fff9e8';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 92px sans-serif';
    ctx.fillText(rear?destination.split(' ')[0]:destination,c.width/2,66,c.width-17);tex.needsUpdate=true;
   }
  }
 }
 return {bus,update,sorR2:true,level,doors:pos,wheels,lamps,signs};
}
