import * as THREE from '../vendor/three.module.js?v=0.11.003';
import * as simulation from '../src/engine/simulation.mjs?v=0.11.003';
import * as ProjectAPI from '../shared/project.js?v=0.11.003';
import {loadGLB} from '../shared/glb.js?v=0.11.003';
import {readVehiclePackage} from '../shared/vehicle-package.js?v=0.11.003';
async function models25(project){
 if(project.sorPackage)try{
  const {meta,pairs}=await readVehiclePackage(await ProjectAPI.getAsset(project.sorPackage));
  globalThis.SOR_PROFILE25=meta.mirrors;
  return pairs;
 }catch(e){console.warn('Používam vstavaný SOR R2. Balík sa nenačítal.',e)}
 return Promise.all(['sor','sor_mid','sor_far','sor_low'].map(async k=>[k,new Uint8Array(await get('assets/vehicles/'+k+'.glb','arrayBuffer'))]));
}
const root=ProjectAPI.ROOT,VERSION='0.11.003';
const releaseURL=path=>ProjectAPI.releaseURL(path);
async function get(path,kind='json'){const res=await fetch(releaseURL(path));if(!res.ok)throw Error('Chýba '+path);return await res[kind]()}
async function script(path,manifest){
 const hash=manifest.files[path];if(!hash)throw Error('Modul nie je v manifeste: '+path);
 await new Promise((ok,no)=>{const s=document.createElement('script');s.src=releaseURL(path);s.integrity=hash;s.onload=ok;s.onerror=()=>no(Error('Nenačítaný alebo nezhodný modul '+path+' · obnov stránku po dokončení nasadenia'));document.head.append(s)})
}
try{
 if(ProjectAPI.VERSION!==VERSION||window.MARTIN_RELEASE!==VERSION)throw Error('Nezhodná verzia hry. Obnov stránku.');
 const manifestResponse=await fetch(releaseURL('data/build-manifest.json'),{cache:'no-store'});
 if(!manifestResponse.ok)throw Error('Manifest buildu sa ešte nenačítal.');
 const manifest=await manifestResponse.json();
 if(manifest.version!==VERSION||!manifest.files)throw Error('Nasadenie ešte nie je kompletné. Obnov stránku.');
 await window.MartinLoading.stage(.04,'Načítavam mapové dáta');
 document.getElementById('bootStatus').textContent='Načítavam mapu a vozidlá…';
 const [{project,map,info},terrain]=await Promise.all([ProjectAPI.loadMapProject(),get('data/terrain.json')]);
 document.getElementById('mapStatus').textContent='Mapa '+info.revision.slice(0,8)+' · '+info.edits+' úprav · '+info.placements+' objektov';
 const f=document.getElementById('mapFile');f.onchange=async()=>{try{const next=ProjectAPI.validateProject(JSON.parse(await f.files[0].text()));if(!confirm('Načítať úpravy mapy zo zálohy? Kariéra sa nezmení.'))return;project.edits=next.edits;project.signalPrograms=next.signalPrograms;project.controlOverrides=next.controlOverrides;project.placements=next.placements.filter(p=>project.assets.some(a=>a.id===p.asset));await ProjectAPI.saveProject(project);location.reload()}catch(e){alert('Mapa nebola načítaná: '+e.message)}};
 
 const order=manifest.order;if(!Array.isArray(order)||order.at(-1)!=='src/engine/game.js')throw Error('Neplatné poradie modulov.');
 await window.MartinLoading.stage(.20,'Mapa a výškové dáta načítané');
 const [modelPairs,audioPairs,imported]=await Promise.all([
  models25(project),
  Promise.all(['urbanway','ikarus','buzzer','request','horn'].map(async k=>[k,{url:releaseURL('assets/sounds/'+k+'.wav').href,bytes:await get('assets/sounds/'+k+'.wav','arrayBuffer')}])),
  Promise.all(project.assets.filter(a=>project.placements.some(p=>p.asset===a.id)||Object.values(project.fleet).some(f=>f.testAsset===a.id)).map(async a=>{try{return [a.id,await loadGLB(await ProjectAPI.getAsset(a))]}catch(e){console.warn('Importovaný model sa nenačítal',a.name,e);return null}}))
 ]);
 await window.MartinLoading.stage(.40,'Dáta vozidiel a zvuky načítané');
 Object.assign(globalThis,simulation,{THREE,ProjectAPI,PROJECT_DATA:project,PROJECT_MODELS:new Map(imported.filter(Boolean)),MARTIN_DATA:map,TERRAIN_DATA:terrain,SOR_MODEL_DATA:Object.fromEntries(modelPairs),BUS_AUDIO_DATA:Object.fromEntries(audioPairs)});
 const stages={'src/engine/startup-world.js':[.58,'Terén a budovy pripravené'],'src/engine/startup-routes.js':[.65,'Trasy pripravené'],'src/engine/startup-vehicles.js':[.78,'Vozidlá a kabíny pripravené'],'src/engine/startup-environment.js':[.90,'Doprava a prostredie pripravené']};
 for(const path of order){await script(path,manifest);if(stages[path])await window.MartinLoading.stage(...stages[path]);}
 if(!window.martinReady||window.martinSim?.version!==VERSION)throw Error('Herný modul sa nespustil alebo má inú verziu.');
}catch(e){window.martinStartupError?.(e);console.error(e)}
