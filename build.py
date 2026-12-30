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
scripts='\n'.join(read(p) for p in load('data/scripts.json'))
html=read('game/index.html').replace('<link rel="stylesheet" href="game.css">','<style>'+read('game/game.css')+'</style>').replace('<script type="module" src="../app/bootstrap.js"></script>','<script>\nconst THREE=(()=>{\n'+v+'\n})();\n'+sim+'\n'+data_js+'\n'+scripts+'\n</script>')
html=html.replace('<a href="../" style="color:inherit;font-size:12px">← Projekt</a>','')
html=html.replace('</head>','<!-- Three.js license\n'+read('vendor/THREE-LICENSE.txt')+'\n--></head>')
out=Path(sys.argv[1]) if len(sys.argv)>1 and not sys.argv[1].startswith('--') else root/'dist'/'Martin_SIM_0.10.020.html'
out.parent.mkdir(parents=True,exist_ok=True);out.write_text(html);print(out,out.stat().st_size)
