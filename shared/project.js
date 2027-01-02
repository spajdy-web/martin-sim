export const ROOT=new URL('../',import.meta.url);
export const VERSION='0.11.003';
export function releaseURL(path,revision=VERSION){const u=new URL(path,ROOT);u.searchParams.set('v',revision);return u;}
export const FLEET_LIST=[['urbanway','Iveco Urbanway CNG',true],['sor','SOR NSG 12 CNG',true],['crossway','Irisbus Crossway LE 12M',true],['sm11','Karosa ŠM 11.1630',true],['ik08','Ikarus 280.08',true],['ik10','Ikarus 280.10',true]];
export const EDIT_KEYS=['roads','buildings','stops','trees','crossings','trafficSigns','signals','streetProps','landscape','railCrossings','spawns','routes'];
export const defaultProject=()=>({format:'martin-sim-project',version:1,fleet:Object.fromEntries(FLEET_LIST.map(([id,,v])=>[id,{campaign:v,revision:'built-in'}])),edits:Object.fromEntries(EDIT_KEYS.map(k=>[k,{}])),assets:[],placements:[],signalPrograms:{},controlOverrides:{}});
const DB='martin-sim-studio-v1',BACKUP='martin-sim-project-snapshot-v1';
export function mapInfo(p){const edits=Object.values(p.edits||{}).reduce((n,a)=>n+Object.keys(a).length,0)+Object.keys(p.signalPrograms||{}).length+Object.keys(p.controlOverrides||{}).length;return {revision:p.mapRevision||'published',edits,placements:p.placements?.length||0};}
function shadowRead(){try{const s=globalThis.localStorage?.getItem(BACKUP);return s?JSON.parse(s):null}catch{return null}}
function shadowWrite(p){try{if(p)globalThis.localStorage?.setItem(BACKUP,JSON.stringify(p));else globalThis.localStorage?.removeItem(BACKUP);return !!globalThis.localStorage}catch{return false}}

function openDB(){return new Promise((ok,no)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
async function io(key,value){const db=await openDB();try{return await new Promise((ok,no)=>{const tx=db.transaction('files',value===undefined?'readonly':'readwrite'),st=tx.objectStore('files'),r=value===undefined?st.get(key):st.put(value,key);tx.oncomplete=()=>ok(r.result);tx.onerror=()=>no(tx.error);tx.onabort=()=>no(tx.error)})}finally{db.close()}}
export function validateProject(raw){
 if(raw?.format!=='martin-sim-project'||raw.version!==1)throw Error('Nepodporovaný formát projektu.');
 const p=defaultProject();
 if(typeof raw.mapRevision==='string')p.mapRevision=raw.mapRevision.slice(0,100);if(Number.isFinite(raw.savedAt))p.savedAt=raw.savedAt;
 for(const [id] of FLEET_LIST){const f=raw.fleet?.[id];if(f)p.fleet[id]={campaign:f.campaign===true,revision:String(f.revision||'built-in').slice(0,120),...(typeof f.testAsset==='string'?{testAsset:f.testAsset}:{})};}
 for(const k of Object.keys(p.edits)){
  for(const [id,row] of Object.entries(raw.edits?.[k]||{})){
   if(!/^[a-zA-Z0-9_-]{1,100}$/.test(id))throw Error('Neplatné ID mapy');
   if(row===null){p.edits[k][id]=null;continue}
   const pointKeys=['stops','trees','crossings','trafficSigns','signals','streetProps','railCrossings','spawns'];
   const tags=Object.fromEntries(Object.entries(row.tags||{}).filter(([a,b])=>typeof b==='string'&&a.length<100).map(([a,b])=>[a,b.slice(0,2000)]));
   if(k==='routes'){
    if(!Array.isArray(row.members)||row.members.length>20000||!row.members.every(m=>['n','w'].includes(m.type)&&typeof m.ref==='string'&&typeof m.role==='string'))throw Error('Neplatná trasa '+id);
    p.edits[k][id]={id,tags,members:row.members.map(m=>({type:m.type,ref:m.ref,role:m.role}))};continue;
   }
   const points=pointKeys.includes(k)?[row.p]:row.p;
   if(!Array.isArray(points)||points.length<(pointKeys.includes(k)?1:k==='buildings'||k==='landscape'&&row.kind==='land'?3:2)||points.length>20000||!points.every(pt=>Array.isArray(pt)&&pt.length===2&&pt.every(v=>Number.isFinite(v)&&Math.abs(v)<100000)))throw Error('Neplatné súradnice '+id);
   if(k==='roads'&&(!Array.isArray(row.n)||row.n.length!==points.length||!row.n.every(n=>typeof n==='string')))throw Error('Neplatná topológia '+id);
   p.edits[k][id]={id,p:row.p,tags,...(k==='roads'?{n:row.n,...(row.laneLayout?{laneLayout:validateLaneLayout(row.laneLayout)}:{})}:k==='stops'?{type:row.type==='way'?'way':'node'}:k==='landscape'?{kind:['land','rail','barrier','path','waterline'].includes(row.kind)?row.kind:'land'}:{})};
  }
 }
 for(const [id,p0] of Object.entries(raw.signalPrograms||{})){
  if(!/^[a-zA-Z0-9_-]{1,80}$/.test(id)||['__proto__','constructor','prototype'].includes(id))throw Error('Neplatné ID radiča');
  const clock=v=>v===''||/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
  if(!Array.isArray(p0.phases)||p0.phases.length<2||p0.phases.length>24||!p0.phases.every(f=>typeof f.name==='string'&&f.name.length<=60&&Number.isFinite(f.duration)&&f.duration>=3&&f.duration<=180&&Array.isArray(f.groups)&&f.groups.length<=40&&f.groups.every(g=>typeof g==='string'&&/^[a-zA-Z0-9_-]{1,50}$/.test(g))))throw Error('Neplatné fázy radiča '+id);
  const c={phases:p0.phases.map(f=>({name:f.name,duration:f.duration,groups:[...new Set(f.groups)]})),yellow:p0.yellow??3,allRed:p0.allRed??2,redYellow:p0.redYellow??2,offset:p0.offset??0,nightStart:p0.nightStart||'',nightEnd:p0.nightEnd||''};
  if(![c.yellow,c.allRed,c.redYellow].every(v=>Number.isFinite(v)&&v>=1&&v<=12)||!Number.isFinite(c.offset)||Math.abs(c.offset)>86400||!clock(c.nightStart)||!clock(c.nightEnd)||!!c.nightStart!==!!c.nightEnd)throw Error('Neplatný čas radiča '+id);
  p.signalPrograms[id]=c;
 }
 for(const [id,v] of Object.entries(raw.controlOverrides||{})){if(typeof id!=='string'||id.length>200||['__proto__','constructor','prototype'].includes(id))throw Error('Neplatné ID značky');if(v&&typeof v==='object'){const a={disabled:v.disabled===true};if(Array.isArray(v.p)&&v.p.length===2&&v.p.every(x=>Number.isFinite(x)&&Math.abs(x)<100000))a.p=[...v.p];if(Number.isFinite(v.yaw))a.yaw=v.yaw;p.controlOverrides[id]=a;}}
 const ids=new Set();
 for(const a of raw.assets||[]){if(!/^[a-zA-Z0-9_-]{1,100}$/.test(a.id)||ids.has(a.id))throw Error('Neplatné ID modelu');ids.add(a.id);p.assets.push({id:a.id,name:String(a.name||a.id).slice(0,120),kind:a.kind==='vehicle'?'vehicle':'object',file:'assets/imported/'+a.id+'.glb',revision:String(a.revision||'1')})}
 for(const a of raw.placements||[]){if(!ids.has(a.asset)||![a.x,a.z,a.rotation,a.scale].every(Number.isFinite)||a.scale<=0||a.scale>100||Math.abs(a.x)>100000||Math.abs(a.z)>100000)throw Error('Neplatné umiestnenie');p.placements.push({id:String(a.id),asset:a.asset,x:a.x,z:a.z,rotation:a.rotation,scale:a.scale})}
 for(const f of Object.values(p.fleet))if(f.testAsset&&!p.assets.some(a=>a.id===f.testAsset&&a.kind==='vehicle'))delete f.testAsset;
 const pkg=raw.sorPackage;
 if(pkg&&typeof pkg.id==='string'&&/^sorpkg_[a-zA-Z0-9_-]{1,80}$/.test(pkg.id)){
  p.sorPackage={id:pkg.id,revision:String(pkg.revision).slice(0,60),name:String(pkg.name).slice(0,80),file:'assets/imported/'+pkg.id+'.vehicle.zip'};
 }
 return p;
}
// Lane records use normalized chainage, signed lateral metres, and independent widths.
export function validateLaneLayout(rows){
 if(!Array.isArray(rows)||!rows.length||rows.length>8)throw Error('Neplatný profil pruhov');
 return rows.map(a=>{
  if(!Array.isArray(a.nodes)||a.nodes.length<2||a.nodes.length>512||a.nodes[0][0]!==0||a.nodes.at(-1)[0]!==1||!a.nodes.every((n,i)=>Array.isArray(n)&&n.length===3&&n.every(Number.isFinite)&&n[0]>=0&&n[0]<=1&&Math.abs(n[1])<=30&&n[2]>=0&&n[2]<=8&&(!i||n[0]>a.nodes[i-1][0])))throw Error('Neplatné uzly pruhu');
  const out={nodes:a.nodes.map(n=>[...n])};
  if(a.links!==undefined){if(!Array.isArray(a.links)||a.links.length>32||!a.links.every(l=>typeof l.way==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(l.way)&&Number.isInteger(l.lane)&&l.lane>=0&&l.lane<8))throw Error('Neplatné spojenie pruhu');out.links=a.links.map(l=>({way:l.way,lane:l.lane}));}
  if(a.arrows!==undefined){if(!Array.isArray(a.arrows)||a.arrows.length>128||!a.arrows.every(m=>Number.isFinite(m.s)&&m.s>=0&&m.s<=1&&typeof m.type==='string'&&/^(through|left|right|reverse)(;(through|left|right|reverse))*$/.test(m.type)&&Number.isFinite(m.size)&&m.size>=.5&&m.size<=2))throw Error('Neplatná šípka');out.arrows=a.arrows.map(m=>({...m}));}
  if(a.speed!==undefined){if(!Number.isFinite(a.speed)||a.speed<5||a.speed>130)throw Error('Neplatná rýchlosť pruhu');out.speed=a.speed;}if(a.busOnly===true)out.busOnly=true;
  return out;
 });
}
export async function getProject(){
 const res=await fetch(releaseURL('data/project.json'),{cache:'no-cache'});if(!res.ok)throw Error('Projektové dáta sa nenačítali');
 const base=validateProject(await res.json());
 let local,error;try{local=await io('project')}catch(e){error=e}const shadow=shadowRead();if(shadow&&(!local||(shadow.savedAt||0)>(local.savedAt||0)))local=shadow;
 if(error&&!local)throw Error('Lokálne úložisko editora nie je dostupné. Otvor hru a editor na rovnakej adrese a povoľ úložisko.');
 return local?validateProject(local):base;
}
export async function resetProject(){await io('project',null);shadowWrite(null);return getProject()}
export async function saveProject(p){const v=validateProject(p);v.savedAt=Date.now();v.mapRevision=uid();try{await io('project',v);const read=await io('project');if(read?.mapRevision!==v.mapRevision)throw Error('Uložené dáta sa nezhodujú')}catch(e){if(!shadowWrite(v))throw e;return v}shadowWrite(v);return v}
export async function putAsset(id,file,revision){await io('asset:'+id,{file,revision})}
export async function getAsset(a){let value;try{value=await io('asset:'+a.id)}catch{}if(value?.file instanceof Blob&&value.revision===a.revision)return value.file;const r=await fetch(releaseURL(a.file,a.revision));if(!r.ok)throw Error('Chýba model '+a.name);return await r.blob()}
export const MAP_KEYS=['metadata','roads','buildings','stops','routes','trees','crossings','signals','landscape','streetProps','parkingAreas','fuelAreas','businesses','trafficSigns','railCrossings','specialPOIs','specialAreas','spawns'];
export async function readMap(keys=MAP_KEYS){return Object.fromEntries(await Promise.all(keys.map(async k=>{const r=await fetch(releaseURL('data/map/'+k+'.json'));if(!r.ok)throw Error('Chýba mapa '+k);return [k,await r.json()]})))}
export function applyEdits(map,p){for(const [k,changes] of Object.entries(p.edits)){if(!map[k])continue;const rows=new Map(map[k].map(a=>[a.id,a]));for(const [id,row] of Object.entries(changes))row?rows.set(id,{...row,studioEdited:true}):rows.delete(id);map[k]=[...rows.values()]}map.signalPrograms=p.signalPrograms||{};map.controlOverrides=p.controlOverrides||{};return map}
export async function loadMapProject(){const [project,base]=await Promise.all([getProject(),readMap()]);return {project,base,map:applyEdits({...base},project),info:mapInfo(project)}}
export function download(data,name,type='application/json'){const url=URL.createObjectURL(data instanceof Blob?data:new Blob([typeof data==='string'?data:JSON.stringify(data,null,2)],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
export const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
export function exportSave(career){return {format:'martin-sim-career',version:1,savedAt:new Date().toISOString(),career:structuredClone(career)}}
export function readSave(raw){if(raw?.format!=='martin-sim-career'||raw.version!==1||!raw.career||!Number.isFinite(raw.career.balance)||typeof raw.career.trialPassed!=='boolean')throw Error('Súbor nie je platná kariéra Martin SIM.');const c=structuredClone(raw.career); // restrict keys used by old normalizers
 c.qualifications=Object.fromEntries(Object.entries(c.qualifications||{}).filter(([k,v])=>/^[a-zA-Z0-9:_-]{1,100}$/.test(k)&&!['__proto__','constructor','prototype'].includes(k)&&v&&typeof v==='object'));
 for(const f of Object.values(c.fleet||{})){if(!f||typeof f!=='object')continue;if(f.damage)for(const d of Object.values(f.damage)){if(d&&typeof d==='object'){d.level=Math.max(0,Math.min(4,Number(d.level)||0));for(const k of ['turn','bend','tilt','wear'])d[k]=Math.max(-10,Math.min(10,Number(d[k])||0));d.attached=d.level!==4;d.functional=d.level<4;}}}
 return c;
}
// Uncompressed ZIP, no network dependency. Paths are generated by this editor.
export function makeZip(files){
 const enc=new TextEncoder(),chunks=[],central=[];let offset=0,cs=0;
 const crc=bytes=>{let c=-1;for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^-1)>>>0};
 for(const [path,data] of files){const n=enc.encode(path),v=data instanceof Uint8Array?data:enc.encode(data),sum=crc(v),h=new Uint8Array(30+n.length),d=new DataView(h.buffer);d.setUint32(0,0x04034b50,true);d.setUint16(4,20,true);d.setUint16(6,0x800,true);d.setUint32(14,sum,true);d.setUint32(18,v.length,true);d.setUint32(22,v.length,true);d.setUint16(26,n.length,true);h.set(n,30);chunks.push(h,v);
 const a=new Uint8Array(46+n.length),b=new DataView(a.buffer);b.setUint32(0,0x02014b50,true);b.setUint16(4,20,true);b.setUint16(6,20,true);b.setUint16(8,0x800,true);b.setUint32(16,sum,true);b.setUint32(20,v.length,true);b.setUint32(24,v.length,true);b.setUint16(28,n.length,true);b.setUint32(42,offset,true);a.set(n,46);central.push(a);offset+=h.length+v.length;cs+=a.length}
 const end=new Uint8Array(22),d=new DataView(end.buffer);d.setUint32(0,0x06054b50,true);d.setUint16(8,files.length,true);d.setUint16(10,files.length,true);d.setUint32(12,cs,true);d.setUint32(16,offset,true);return new Blob([...chunks,...central,end],{type:'application/zip'});
}
export async function exportProject(p){const clean=validateProject(p),files=[['data/project.json',JSON.stringify(clean,null,2)]];for(const a of clean.assets.concat(clean.sorPackage||[]))files.push([a.file,new Uint8Array(await (await getAsset(a)).arrayBuffer())]);download(makeZip(files),'Martin_SIM_project_changes.zip','application/zip')}
