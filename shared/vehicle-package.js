// Fixed SOR v1 rig. Only our five uncompressed data files are accepted.
const keys=['sor','sor_mid','sor_far','sor_low'], names=keys.map((_,i)=>'NSG12_LOD'+i+'.glb');
const decoder=new TextDecoder();
function check(ok,msg='Neplatný alebo poškodený balík SOR.'){if(!ok)throw Error(msg)}
function checkRig(bytes,level){
 const dv=new DataView(bytes.buffer),u=i=>dv.getUint32(i,true),bin=28+u(12);
 check(u(0)===0x46546c67&&u(4)===2&&u(8)===bytes.length&&u(16)===0x4e4f534a&&u(bin-4)===0x004e4942&&bin+u(bin-8)===bytes.length);
 const g=JSON.parse(decoder.decode(bytes.subarray(20,bin-8)));
 check(g.buffers.length===1&&!g.buffers[0].uri&&!(g.images||[]).some(a=>a.uri)&&g.nodes.length<3000);
 for(const a of g.accessors){
  const b=g.bufferViews[a.bufferView],width=({SCALAR:1,VEC2:2,VEC3:3,VEC4:4})[a.type]*({5126:4,5125:4,5123:2,5121:1})[a.componentType];
  check(width&&Number.isSafeInteger(a.count)&&a.count>0&&!b.byteStride&&!a.sparse&&
    [b.byteOffset??0,a.byteOffset??0,b.byteLength].every(x=>Number.isSafeInteger(x)&&x>=0)&&
    (a.byteOffset||0)+a.count*width<=b.byteLength&&bin+(b.byteOffset||0)+b.byteLength<=bytes.length);
 }
 const used=new Set();
 function visit(i,depth=0){
  check(!used.has(i)&&depth<40);used.add(i);
  const n=g.nodes[i];check(n&&!n.name?.startsWith('Driver dashboard'));
  if(n.mesh!=null)for(const p of g.meshes[n.mesh].primitives)check(g.materials[p.material]&&g.accessors[p.attributes.POSITION]);
  for(const j of n.children||[])visit(j,depth+1);
 }
 for(const i of g.scenes[g.scene||0].nodes)visit(i);
 check(used.size===g.nodes.length&&g.nodes.filter(n=>n.name?.startsWith('Mirror ')).length===(level?2:0));
 const axles=g.nodes.filter(n=>n.name?.startsWith('Axle '));
 check(axles.length===4&&axles.every(n=>n.children.some(i=>g.nodes[i].name==='Rotation')));
 for(const name of ['D1','D2','D3']){
  const clip=g.animations.find(c=>c.name===name);
  check(clip?.channels.length===4);
  for(const leaf of ['A','B'])for(const path of ['translation','rotation']){
   const ch=clip.channels.find(c=>g.nodes[c.target.node].name===name+leaf&&c.target.path===path);
   const a=g.accessors[clip.samplers[ch?.sampler]?.output];check(a?.count>=2&&a.type===(path==='rotation'?'VEC4':'VEC3'));
  }
 }
}
export async function readVehiclePackage(file){
 check(file?.size>22&&file.size<=25*1024*1024);
 const bytes=new Uint8Array(await file.arrayBuffer()),d=new DataView(bytes.buffer);
 const u=i=>d.getUint32(i,true),s=i=>d.getUint16(i,true),end=bytes.length-22;
 check(u(end)===0x06054b50&&s(end+10)===5&&u(end+16)+u(end+12)===end);
 const files=new Map();let cd=u(end+16),off=0;
 for(let i=0;i<5;i++){
  check(u(cd)===0x02014b50&&u(cd+42)===off&&u(off)===0x04034b50&&s(off+8)===0&&!(s(off+6)&9),'Použi pôvodný nekomprimovaný súbor .vehicle.zip.');
  const size=u(off+18),start=off+30+s(off+26)+s(off+28),name=decoder.decode(bytes.subarray(off+30,off+30+s(off+26)));
  check(!files.has(name)&&[...names,'vehicle.json'].includes(name)&&size===u(off+22)&&size===u(cd+20)&&start+size<=u(end+16)&&decoder.decode(bytes.subarray(cd+46,cd+46+s(cd+28)))===name);
  const raw=bytes.slice(start,start+size);let crc=-1;
  for(const b of raw){crc^=b;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
  check(((crc^-1)>>>0)===u(off+14)&&u(cd+16)===u(off+14));
  files.set(name,raw);off=start+size;cd+=46+s(cd+28)+s(cd+30)+s(cd+32);
 }
 check(cd===end&&off===u(end+16));
 const meta=JSON.parse(decoder.decode(files.get('vehicle.json')));
 check(meta.format==='martin-sim-vehicle'&&meta.version===1&&meta.id==='sor'&&meta.binding==='sor-nsg12-v1'&&meta.dashboard==='sor'&&meta.doors===3&&typeof meta.revision==='string'&&meta.revision.length<=80&&JSON.stringify(meta.lod)===JSON.stringify(names));
 for(const side of ['left','right']){
  const a=meta.mirrors[side];check(a.length===5&&a.slice(0,3).every(v=>Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<10))&&Number.isFinite(a[3])&&a[3]>=15&&a[3]<=45&&Number.isFinite(a[4])&&Math.abs(a[4])<.6);
 }
 return {meta,pairs:keys.map((key,i)=>{const b=files.get(names[i]);checkRig(b,i);return [key,b]})};
}
