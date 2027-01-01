from pathlib import Path
import struct,json,math
root=Path(__file__).resolve().parents[1]
count=0
for f in sorted(root.glob('historical/*/models/*.glb')):
 data=f.read_bytes(); magic,version,size,length,kind=struct.unpack_from('<4s4I',data)
 assert magic==b'glTF' and version==2 and size==len(data) and kind==0x4e4f534a, f
 d=json.loads(data[20:20+length]); nodes=d['nodes']; source=nodes[0]['extras']['mirrorMounts24']
 for side in ['-1','1']:
  hit=[n for n in nodes if n.get('name')=='Mirror_'+side]
  assert len(hit)==1,(f,side)
  node=hit[0]; a=source[side][0]
  assert all(abs(n-m)<1e-5 for n,m in zip(node.get('translation',[0,0,0]),a)),(f,side)
  children=[nodes[i] for i in node['children']]
  assert any(n.get('name')=='mount' and 'mesh' in n for n in children)
  head=next(n for n in children if n.get('name')=='Mirror_head')
  assert {nodes[i]['name'] for i in head['children']}=={'housing','glass'}
 count+=1
print('PASS',count,'historical GLB files, two source-native mirror assemblies each')
assert count==24
