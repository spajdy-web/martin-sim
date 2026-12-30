"""Adjust original GLB lamp dimensions; preserve all pivots and texture data."""
import json,struct,sys, pathlib
import numpy as np
src,dst=map(pathlib.Path,sys.argv[1:3])
b=src.read_bytes(); jlen=struct.unpack_from('<I',b,12)[0]; g=json.loads(b[20:20+jlen]); bin=bytearray(b[28+jlen:])
affected=[]
for node in g['nodes']:
 name=node.get('name','')
 ratios=next((v for k,v in [('Headlamp optical unit',.72),('Tail lamp optical unit',.72),('Fog lamp',.78),('Upper marker lamp',.78),('Rear silver lamp tower',.86),('Sculpted front lamp inner surround',.88)] if name.startswith(k)),None)
 if ratios is None or 'mesh' not in node:continue
 for prim in g['meshes'][node['mesh']]['primitives']:
  a=g['accessors'][prim['attributes']['POSITION']]; bv=g['bufferViews'][a['bufferView']]
  arr=np.ndarray((a['count'],3),dtype='<f4',buffer=bin,offset=bv.get('byteOffset',0)+a.get('byteOffset',0),strides=(bv.get('byteStride',12),4))
  center=(arr.min(axis=0)+arr.max(axis=0))/2
  arr[:,:2]=(arr[:,:2]-center[:2])*ratios+center[:2]
  a['min']=arr.min(axis=0).tolist();a['max']=arr.max(axis=0).tolist()
 affected.append(name)
j=json.dumps(g,separators=(',',':'),ensure_ascii=False).encode();j+=b' '*(-len(j)%4)
dst.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(bin))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(bin),b'BIN\0')+bin)
print('Adjusted',len(affected),'light components')
