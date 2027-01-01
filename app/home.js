import {getProject,saveProject,download,exportProject,validateProject,resetProject} from '../shared/project.js?v=0.10.025';
const $=id=>document.getElementById(id),status=$('status');
let p;
try{p=await getProject();status.textContent=p.assets.length+' modelov · '+Object.values(p.edits).reduce((a,v)=>a+Object.keys(v).length,0)+' úprav mapy · '+Object.values(p.fleet).filter(f=>f.campaign).length+' vozidiel kampane';}catch(e){status.textContent=e.message}
$('export').onclick=async()=>{try{await exportProject(p);status.textContent='Export pripravený.'}catch(e){status.textContent=e.message}};
$('json').onclick=()=>download(p,'project.json');
$('load').onchange=async e=>{try{const next=validateProject(JSON.parse(await e.target.files[0].text()));if(confirm('Nahradiť lokálnu konfiguráciu? GLB musia byť dostupné na tomto zariadení alebo v repozitári.')){p=await saveProject(next);status.textContent='Konfigurácia načítaná.'}}catch(e){status.textContent=e.message}finally{e.target.value=''}};

$('reset').onclick=async()=>{if(!confirm('Zrušiť lokálne úpravy mapy a vozového parku a obnoviť publikované dáta? Kariéra zostane nezmenená.'))return;try{p=await resetProject();location.reload()}catch(e){status.textContent=e.message}};
