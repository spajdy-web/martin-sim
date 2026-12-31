import * as THREE from '../vendor/three.module.js';
import * as simulation from '../src/engine/simulation.mjs';
import * as ProjectAPI from '../shared/project.js';
import {loadGLB} from '../shared/glb.js';
const root=ProjectAPI.ROOT;
async function get(path,kind='json'){const res=await fetch(new URL(path,root));if(!res.ok)throw Error('Chýba '+path);return await res[kind]()}
async function script(path){await new Promise((ok,no)=>{const s=document.createElement('script');s.src=new URL(path,root);s.onload=ok;s.onerror=()=>no(Error('Nenačítaný modul '+path));document.head.append(s)})}
try{
 await window.MartinLoading.stage(.04,'Načítavam mapové dáta');
 document.getElementById('bootStatus').textContent='Načítavam mapu a vozidlá…';
 const [project,map,terrain,order]=await Promise.all([ProjectAPI.getProject(),ProjectAPI.readMap(),get('data/terrain.json'),get('data/scripts.json')]);
 await window.MartinLoading.stage(.20,'Mapa a výškové dáta načítané');
 const [modelPairs,audioPairs,imported]=await Promise.all([
  Promise.all(['sor','sor_mid'].map(async k=>[k,new Uint8Array(await get('assets/vehicles/'+k+'.glb','arrayBuffer'))])),
  Promise.all(['urbanway','ikarus','buzzer','request','horn'].map(async k=>[k,{url:new URL('assets/sounds/'+k+'.wav',root).href,bytes:await get('assets/sounds/'+k+'.wav','arrayBuffer')}])),
  Promise.all(project.assets.filter(a=>project.placements.some(p=>p.asset===a.id)||Object.values(project.fleet).some(f=>f.testAsset===a.id)).map(async a=>{try{return [a.id,await loadGLB(await ProjectAPI.getAsset(a))]}catch(e){console.warn('Importovaný model sa nenačítal',a.name,e);return null}}))
 ]);
 await window.MartinLoading.stage(.40,'Dáta vozidiel a zvuky načítané');
 Object.assign(globalThis,simulation,{THREE,ProjectAPI,PROJECT_DATA:project,PROJECT_MODELS:new Map(imported.filter(Boolean)),MARTIN_DATA:ProjectAPI.applyEdits(map,project),TERRAIN_DATA:terrain,SOR_MODEL_DATA:Object.fromEntries(modelPairs),BUS_AUDIO_DATA:Object.fromEntries(audioPairs)});
 const stages={'src/engine/startup-world.js':[.58,'Terén a budovy pripravené'],'src/engine/startup-routes.js':[.65,'Trasy pripravené'],'src/engine/startup-vehicles.js':[.78,'Vozidlá a kabíny pripravené'],'src/engine/startup-environment.js':[.90,'Doprava a prostredie pripravené']};
 for(const path of order){await script(path);if(stages[path])await window.MartinLoading.stage(...stages[path]);}
 if(!window.martinReady)throw Error('Herný modul sa nespustil.');
}catch(e){window.martinStartupError?.(e);console.error(e)}
