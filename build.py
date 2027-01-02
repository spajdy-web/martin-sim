"""Optional legacy offline export. GitHub Pages runs the modular project directly."""
from pathlib import Path
import sys, base64, json
root=Path(__file__).parent
read=lambda p:(root/p).read_text()
load=lambda p:json.loads(read(p))
enc=lambda f:base64.b64encode(f.read_bytes()).decode('ascii')
v=read('vendor/three.module.js').replace('\nexport {','\nreturn {')
sim=read('src/engine/simulation.mjs').replace('export ','')
data={p.stem:json.loads(p.read_text()) for p in (root/'data/map').glob('*.json')}
project=load('data/project.json')
data_js='const BASE_MAP='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\nconst TERRAIN_DATA='+read('data/terrain.json')+';\n'
data_js+='const ProjectAPI=(()=>{\n'+read('shared/project.js').replace("export const ROOT=new URL('../',import.meta.url);","const ROOT=null;").replace('export ','')+'\nreturn {exportSave,readSave,validateProject,applyEdits,mapInfo};})();\n'
data_js+='const EMBEDDED_PROJECT='+json.dumps(project)+';\n'
data_js+="""const PROJECT_DATA=(()=>{try{const raw=localStorage.getItem('martin-sim-offline-map-v1');if(raw){const p=ProjectAPI.validateProject(JSON.parse(raw));return {...EMBEDDED_PROJECT,edits:p.edits,signalPrograms:p.signalPrograms,controlOverrides:p.controlOverrides,mapRevision:p.mapRevision,savedAt:p.savedAt};}}catch(e){console.warn('Offline mapa:',e)}return EMBEDDED_PROJECT;})();
const MARTIN_DATA=ProjectAPI.applyEdits(BASE_MAP,ProjectAPI.validateProject(PROJECT_DATA));
const PROJECT_MODELS=new Map();
if(typeof document!=='undefined'){const info=ProjectAPI.mapInfo(PROJECT_DATA),label=document.getElementById('mapStatus'),file=document.getElementById('mapFile');if(label)label.textContent='Offline mapa '+info.revision.slice(0,8)+' · '+info.edits+' úprav';if(file)file.onchange=async()=>{try{const p=ProjectAPI.validateProject(JSON.parse(await file.files[0].text()));if(!confirm('Načítať mapové úpravy? Importované GLB sa v offline hre nenačítajú.'))return;localStorage.setItem('martin-sim-offline-map-v1',JSON.stringify(p));location.reload()}catch(e){alert('Mapa nebola načítaná: '+e.message)}}}
"""
data_js+='const SOR_MODEL_DATA='+json.dumps({f.stem:enc(f) for f in (root/'assets/vehicles').glob('*.glb')})+';\nconst BUS_AUDIO_DATA='+json.dumps({f.stem:enc(f) for f in (root/'assets/sounds').glob('*.wav')})+';\n'
order=load('data/scripts.json')
chunks=[['vendor and simulation','const THREE=(()=>{\n'+v+'\n})();\n'+sim],['map and assets',data_js]]+[[path,read(path)] for path in order]
payload=json.dumps(chunks,ensure_ascii=False).replace('</','<\\/')
loader="""(async()=>{const stages={'vendor and simulation':[.10,'Grafický systém pripravený'],'map and assets':[.40,'Mapa a vozidlá načítané'],'src/engine/startup-world.js':[.58,'Terén a budovy pripravené'],'src/engine/startup-routes.js':[.65,'Trasy pripravené'],'src/engine/startup-vehicles.js':[.78,'Vozidlá a kabíny pripravené'],'src/engine/startup-environment.js':[.90,'Doprava a prostredie pripravené']};try{await MartinLoading.stage(.03,'Inicializácia simulátora');for(const [name,code] of OFFLINE21){const s=document.createElement('script');s.textContent=code;document.head.appendChild(s);if(stages[name])await MartinLoading.stage(...stages[name]);}if(!window.martinReady)throw Error('Herný modul sa nespustil.');}catch(e){window.martinStartupError(e)}})();"""
html=read('game/index.html').replace('<link rel="stylesheet" href="game.css?v=0.11.003">','<style>'+read('game/game.css')+'</style>').replace('<script src="../app/loading.js?v=0.11.003"></script>','<script>'+read('app/loading.js')+'</script>').replace('<script type="module" src="../app/bootstrap.js?v=0.11.003"></script>','<script>const OFFLINE21='+payload+';\n'+loader+'</script>')
html=html.replace('</head>','<!-- Three.js license\n'+read('vendor/THREE-LICENSE.txt')+'\n--></head>')
out=Path(sys.argv[1]) if len(sys.argv)>1 and not sys.argv[1].startswith('--') else root/'dist'/'Martin_SIM_0.11.003.html'
out.parent.mkdir(parents=True,exist_ok=True);out.write_text(html);print(out,out.stat().st_size)
