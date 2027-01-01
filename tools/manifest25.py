"""Generate or check the release manifest used for classic-script SRI."""
from pathlib import Path
import hashlib, base64, json, sys
root=Path(__file__).resolve().parent.parent
order=json.loads((root/'data/scripts.json').read_text())
version='0.10.025'
files={p:'sha256-'+base64.b64encode(hashlib.sha256((root/p).read_bytes()).digest()).decode() for p in order}
out=root/'data/build-manifest.json'
manifest={'version':version,'order':order,'files':files}
if '--check' in sys.argv:
 assert json.loads(out.read_text())==manifest, 'Manifest does not match files'
 print('PASS release manifest',len(order),'scripts')
else:
 out.write_text(json.dumps(manifest,indent=2)+'\n')
