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
 const asset={g,models};sorAssets.set(key,asset);return asset;
}
// Remove only connected mirror islands from the player's packed static meshes.
function stripSOR18(geo){
 const pos=geo.attributes.position,idx=geo.index?.array||Array.from({length:pos.count},(_,i)=>i);
 const parent=Int32Array.from({length:pos.count},(_,i)=>i),find=i=>parent[i]===i?i:(parent[i]=find(parent[i]));
 for(let i=0;i<idx.length;i+=3){let a=find(idx[i]);parent[find(idx[i+1])]=a;parent[find(idx[i+2])]=a}
 const bad=new Set();
 for(let i=0;i<pos.count;i++)if(Math.abs(pos.getX(i))>1.28&&pos.getY(i)>1.9&&pos.getZ(i)<-5)bad.add(find(i));
 const result=geo.clone();result.setIndex(Array.from(idx).filter(i=>!bad.has(find(i))));return result;
}
function makeSOR(lod=0,player=false){
 const {g,models}=readSORAsset(lod&&SOR_MODEL_DATA.sor_mid?'sor_mid':'sor'),bus=new THREE.Group(),model=new THREE.Group(),signs=[],lamps=[],doorPivots=[],wheels=[];
 model.position.z=-2.60;bus.add(model);
 const nodes=g.nodes.map(n=>{
  const o=new THREE.Group();o.name=n.name||'';
  if(n.matrix){o.matrix.fromArray(n.matrix);o.matrix.decompose(o.position,o.quaternion,o.scale);}else{if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);}
  if(n.mesh!==undefined)for(const p of models[n.mesh]){
   let mat=p.mat;
   if(/destination pixel matrix/.test(mat.name)){const c=textCanvas(768,148,'MHD',{size:64,bg:'#111c17',color:'#f5e8a8'}),tex=new THREE.CanvasTexture(c);tex.flipY=false;tex.colorSpace=THREE.SRGBColorSpace;mat=new THREE.MeshBasicMaterial({map:tex,toneMapped:false,side:THREE.DoubleSide});signs.push({c,tex,rear:/Rear/.test(p.mat.name)});}
   else if(/Headlamp optical unit|Tail lamp optical unit|Side amber marker/.test(o.name)){mat=mat.clone();lamps.push({mat,base:mat.color.clone(),baseEmissive:mat.emissive.clone(),name:o.name,kind:/reverse|white|clear/i.test(mat.name)&&o.name.startsWith('Tail')?'reverse':/amber/i.test(mat.name)||o.name.startsWith('Side')?'indicator':o.name.startsWith('Headlamp')?'head':'brake',side:(o.position.x||((p.geo.boundingBox||(()=>{p.geo.computeBoundingBox();return p.geo.boundingBox;})()).min.x+(p.geo.boundingBox.max.x))*.5)<0?-1:1});}
   if(player&&mat.transparent&&/glass|glazing/i.test(mat.name)){mat=mat.clone();mat.opacity=Math.min(mat.opacity,.17);mat.depthWrite=false;}
   const clean=player&&/^Static (Satin aluminium|Black painted mask)$/.test(o.name);
   o.add(new THREE.Mesh(clean?stripSOR18(p.geo):p.geo,mat));
  }
  if(/^Door_\d+_(front|rear)$/.test(o.name))doorPivots.push({o,i:+o.name.split('_')[1]-1,dir:o.name.endsWith('front')?-1:1,base:o.quaternion.clone(),origin:o.position.clone(),progress:0});
  if(/^Wheel_[12]_[LR]$/.test(o.name))wheels.push({o,base:o.quaternion.clone(),front:o.name.startsWith('Wheel_1')});
  return o;
 });
 g.nodes.forEach((n,i)=>{for(const c of n.children||[])nodes[i].add(nodes[c]);});for(const n of g.scenes[g.scene||0].nodes)model.add(nodes[n]);
 // Tiny reverse strips on the rear bumper and white entrance lamps, extra geometry
 // independent of the baked optical lenses.
 const reverseMat=flat(0x9ca6a6),doorLampMats=[],frontBlinkMats=[];
 for(const side of [-1,1]){const m=material(0x80552d,{emissive:0});roundBox(bus,.18,.044,.025,side*1.04,1.19,-8.32,m,.013);frontBlinkMats.push({m,side});}
 for(const x of [-.65,.65])roundBox(bus,.16,.085,.025,x,.78,3.38,reverseMat,.02);
 for(const z of [-7.3,-2.36,1.8]){const m=flat(0x78827f);meshBox(bus,.028,.045,.36,1.305,2.77,z,m);doorLampMats.push(m);}
 let phase=0,last='';const spin=new THREE.Quaternion(),turn=new THREE.Quaternion(),axisX=new THREE.Vector3(1,0,0),axisY=new THREE.Vector3(0,1,0);
 function update(s,dt,destination){
  bus.position.set(s.x,s.y||0,s.z);bus.rotation.set(Math.atan(s.grade||0),-s.yaw,Math.atan(s.roll||0),'YXZ');
  phase=(phase-s.speed*dt/.515)%(Math.PI*2);spin.setFromAxisAngle(axisX,phase);
  for(const w of wheels){turn.setFromAxisAngle(axisY,w.front?-(s.steer||0)*Math.PI/180:0);w.o.quaternion.copy(turn).multiply(spin).multiply(w.base);}
  for(const d of doorPivots){d.progress=approach(d.progress,s.doors[d.i]?1:0,dt*2);const angle=d.progress*Math.PI/2;turn.setFromAxisAngle(axisY,-d.dir*angle);d.o.quaternion.copy(turn).multiply(d.base);d.o.position.copy(d.origin);d.o.position.x-=.655*Math.sin(angle);}
  reverseMat.color.setHex(s.battery&&s.gear===-1?0xfff8df:0x9ca6a6);doorLampMats.forEach((m,i)=>m.color.setHex(s.battery&&s.doors[i]?0xffe6bc:0x78827f));
  const flash=Math.floor(performance.now()/400)%2===0;
  for(const {m,side} of frontBlinkMats){const on=flash&&(s.indicator===side||s.indicator===3);m.color.setHex(on?0xffbe38:0x80552d);m.emissive.setHex(on?0xffa525:0);m.emissiveIntensity=on?1.4:0;}
  for(const l of lamps){l.mat.color.copy(l.base);l.mat.emissive.copy(l.baseEmissive);l.mat.emissiveIntensity=1;
   const brake=s.pedal<-.1||s.retarderActual>5&&Math.abs(s.speed)>.5,mode=s.lightMode??(s.lights?2:0);
   let col=0,power=0;if(l.kind==='head'&&mode){col=0xfff8df;power=mode>=2?1.6:.3;}
   else if(l.kind==='brake'&&(brake||mode)){col=0xff3328;power=brake?1.6:.35;}
   else if(l.kind==='reverse'&&s.gear===-1&&s.battery){col=0xfff5e6;power=1.6;}
   else if(l.kind==='indicator'&&flash&&(s.indicator===3||s.indicator===l.side)){col=0xffbf22;power=1.4;}
   if(!col&&l.name.startsWith('Side')&&mode){col=0xffa634;power=.25;}
   if(col){l.mat.color.setHex(col);l.mat.emissive.setHex(col);l.mat.emissiveIntensity=power;}
  }
  if(destination!==last){last=destination;for(const {c,tex,rear} of signs){const ctx=c.getContext('2d');ctx.fillStyle='#111c17';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#f5e8a8';ctx.font='bold 72px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(rear?destination.split(' ')[0]:destination,c.width/2,c.height/2,c.width-16);tex.needsUpdate=true;}}
 }
 return {bus,update};
}
