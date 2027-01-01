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
for k,edits in project['edits'].items():
 rows={r['id']:r for r in data[k]}
 for id,r in edits.items():
  if r is None:rows.pop(id,None)
  else:rows[id]=r
 data[k]=list(rows.values())
data_js='const MARTIN_DATA='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\nconst TERRAIN_DATA='+read('data/terrain.json')+';\n'
data_js+='const ProjectAPI=(()=>{\n'+read('shared/project.js').replace("export const ROOT=new URL('../',import.meta.url);","const ROOT=null;").replace('export ','')+'\nreturn {exportSave,readSave};})();\n'
data_js+='const SOR_MODEL_DATA='+json.dumps({f.stem:enc(f) for f in (root/'assets/vehicles').glob('*.glb')})+';\nconst BUS_AUDIO_DATA='+json.dumps({f.stem:enc(f) for f in (root/'assets/sounds').glob('*.wav')})+';\n'
# Project manifest can be included for campaign fleet, without local/GLB overrides.
if '--default-only' not in sys.argv:data_js+='const PROJECT_DATA='+json.dumps(project)+';\nconst PROJECT_MODELS=new Map();\n'
order=load('data/scripts.json')
chunks=[['vendor and simulation','const THREE=(()=>{\n'+v+'\n})();\n'+sim],['map and assets',data_js]]+[[path,read(path)] for path in order]
payload=json.dumps(chunks,ensure_ascii=False).replace('</','<\\/')
loader="""(async()=>{const stages={'vendor and simulation':[.10,'Grafický systém pripravený'],'map and assets':[.40,'Mapa a vozidlá načítané'],'src/engine/startup-world.js':[.58,'Terén a budovy pripravené'],'src/engine/startup-routes.js':[.65,'Trasy pripravené'],'src/engine/startup-vehicles.js':[.78,'Vozidlá a kabíny pripravené'],'src/engine/startup-environment.js':[.90,'Doprava a prostredie pripravené']};try{await MartinLoading.stage(.03,'Inicializácia simulátora');for(const [name,code] of OFFLINE21){const s=document.createElement('script');s.textContent=code;document.head.appendChild(s);if(stages[name])await MartinLoading.stage(...stages[name]);}if(!window.martinReady)throw Error('Herný modul sa nespustil.');}catch(e){window.martinStartupError(e)}})();"""
html=read('game/index.html').replace('<link rel="stylesheet" href="game.css?v=0.10.024">','<style>'+read('game/game.css')+'</style>').replace('<script src="../app/loading.js?v=0.10.024"></script>','<script>'+read('app/loading.js')+'</script>').replace('<script type="module" src="../app/bootstrap.js?v=0.10.024"></script>','<script>const OFFLINE21='+payload+';\n'+loader+'</script>')
html=html.replace('</head>','<!-- Three.js license\n'+read('vendor/THREE-LICENSE.txt')+'\n--></head>')
out=Path(sys.argv[1]) if len(sys.argv)>1 and not sys.argv[1].startswith('--') else root/'dist'/'Martin_SIM_0.10.024.html'
out.parent.mkdir(parents=True,exist_ok=True);out.write_text(html);print(out,out.stat().st_size)
