import * as T from '../vendor/three.module.js?v=0.11.001';
import {loadGLB} from '../shared/glb.js?v=0.11.001';
import {getProject,saveProject,putAsset,getAsset,exportProject,uid} from '../shared/project.js?v=0.11.001';
const $=id=>document.getElementById(id),status=$('status');
let project,selected,blob,renderer,scene,camera,model,az=.6,pitch=.3,dist=10,target=new T.Vector3(),pointer=null;
try{renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));$('preview').append(renderer.domElement);scene=new T.Scene();scene.background=new T.Color(0xd9e3dd);scene.add(new T.HemisphereLight(0xffffff,0x89928a,2.4));const sun=new T.DirectionalLight(0xffffff,2.5);sun.position.set(6,10,5);scene.add(sun);camera=new T.PerspectiveCamera(42,1,.05,10000);const grid=new T.GridHelper(40,40,0x8b9b90,0xaab7ac);scene.add(grid);const can=renderer.domElement;
can.onpointerdown=e=>{pointer=[e.clientX,e.clientY];can.setPointerCapture(e.pointerId)};can.onpointermove=e=>{if(pointer){az-=(e.clientX-pointer[0])*.009;pitch=Math.max(-.4,Math.min(1.4,pitch+(e.clientY-pointer[1])*.009));pointer=[e.clientX,e.clientY]}};can.onpointerup=can.onpointercancel=()=>pointer=null;can.onwheel=e=>{e.preventDefault();dist=Math.max(.2,dist*Math.exp(e.deltaY*.001))};
let lastW=0,lastH=0;function frame(){requestAnimationFrame(frame);const w=$('preview').clientWidth,h=$('preview').clientHeight;if(w>0&&h>0&&(lastW!==w||lastH!==h)){lastW=w;lastH=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}camera.position.set(target.x+Math.sin(az)*dist*Math.cos(pitch),target.y+Math.sin(pitch)*dist,target.z+Math.cos(az)*dist*Math.cos(pitch));camera.lookAt(target);renderer.render(scene,camera)}frame()}catch(e){$('preview').textContent='WebGL 2 nie je dostupný. Súbor je možné načítať a overiť bez 3D náhľadu.'}
function view(a){if(renderer){if(model)scene.remove(model.root);model=a;scene.add(a.root);a.box.getCenter(target);dist=Math.max(2,a.size.length()*1.5)}return Math.round(a.triangles).toLocaleString('sk-SK')+' trojuholníkov · '+a.size.toArray().map(n=>n.toFixed(2)).join(' × ')+' m'+(a.animations||a.morphTargets?' · animácie/morfy v súbore, statický import základnej polohy':'')}
function list(){const root=$('assets'),sel=$('replace');root.replaceChildren();sel.replaceChildren(new Option('Nový model',''));for(const a of project.assets){sel.append(new Option(a.name,a.id));const row=document.createElement('div');row.className='row';const t=document.createElement('span');t.textContent=a.name+' · '+a.kind+' · revízia '+a.revision;const b=document.createElement('button');b.textContent='Náhľad';b.className='secondary';b.onclick=async()=>{try{status.textContent=view(await loadGLB(await getAsset(a)))}catch(e){status.textContent=e.message}};row.append(t,b);root.append(row)}if(!project.assets.length)root.textContent='Zatiaľ žiadne importované modely.'}
try{project=await getProject();list()}catch(e){status.textContent=e.message}
$('file').onchange=async e=>{try{$('add').disabled=true;blob=e.target.files[0];if(!blob)return;selected=await loadGLB(blob);$('name').value=blob.name.replace(/\.glb$/i,'');status.textContent=view(selected);$('add').disabled=false}catch(e){status.textContent=e.message;selected=null}};
$('add').onclick=async()=>{if(!selected||!project)return;try{const id=$('replace').value||uid(),old=project.assets.find(a=>a.id===id),kind=$('kind').value;if(old&&old.kind!==kind)throw Error('Pri aktualizácii zachovaj typ modelu.');const a={id,name:$('name').value.trim()||blob.name,kind,revision:String(Date.now()),file:'assets/imported/'+id+'.glb'};await putAsset(id,blob,a.revision);project.assets=project.assets.filter(x=>x.id!==id);project.assets.push(a);project=await saveProject(project);list();status.textContent='Model uložený. '+(kind==='vehicle'?'Priraď ho na stránke Vozidlá.':'Umiestni ho v editore mapy.');$('add').disabled=true}catch(e){status.textContent=e.message}};
$('export').onclick=async()=>{try{await exportProject(project);status.textContent='Export pripravený.'}catch(e){status.textContent=e.message}};

$('closer').onclick=()=>dist=Math.max(.2,dist*.75);$('further').onclick=()=>dist=Math.min(10000,dist/ .75);

import {readVehiclePackage} from '../shared/vehicle-package.js?v=0.11.001';
const picker=$('pkgFile'),apply=$('pkgApply'),reset=$('pkgReset'),msg=$('pkgMsg');
let pending;
function current(){
 $('pkgCurrent').textContent='Aktívny model · '+(project?.sorPackage?.name||'vstavaný DPMM R2');
 reset.disabled=!project?.sorPackage;
}
current();
picker.onchange=async()=>{
 pending=null;apply.disabled=true;
 const file=picker.files[0];if(!file)return;
 picker.disabled=true;msg.textContent='Overujem balík…';
 try{
  const {meta,pairs}=await readVehiclePackage(file);
  const preview=await loadGLB(new Blob([pairs[0][1]]));
  view(preview);pending={file,meta};apply.disabled=!project;
  msg.textContent=meta.revision+' · 4 LOD · 3 dvere · pripravené na uloženie';
 }catch(e){msg.textContent=e.message}finally{picker.disabled=false}
};
async function install(pkg){
 picker.disabled=apply.disabled=reset.disabled=true;
 try{
  const next=await getProject();
  if(pkg){
   const id='sorpkg_'+uid(),revision=String(Date.now());
   await putAsset(id,pkg.file,revision);
   next.sorPackage={id,revision,name:pkg.meta.revision};
  }else delete next.sorPackage;
  delete next.fleet.sor.testAsset;
  next.fleet.sor.revision=pkg?.meta.revision||'DPMM R2';
  project=await saveProject(next);pending=null;picker.value='';
  if(!pkg&&model&&scene){scene.remove(model.root);model=null}
  msg.textContent='Uložené. Skúšobná jazda načíta aktívny model.';
 }catch(e){msg.textContent=e.message}finally{current();picker.disabled=false;apply.disabled=!pending}
}
apply.onclick=()=>pending&&install(pending);
reset.onclick=()=>install(null);
