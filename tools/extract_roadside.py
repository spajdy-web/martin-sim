#!/usr/bin/env python3
"""Add mapped roadside trees, crossings and traffic-light locations to the map package."""
import json,sys,osmium
from pathlib import Path
from extract_osm import inside,meter,attrs
class Points(osmium.SimpleHandler):
 def __init__(self):super().__init__();self.trees=[];self.crossings=[];self.signals=[]
 def node(self,n):
  t=n.tags
  if t.get('natural')!='tree' and t.get('highway') not in ('crossing','traffic_signals'):return
  if not n.location.valid() or not inside(n.location.lon,n.location.lat):return
  item={'id':str(n.id),'p':meter(n.location.lon,n.location.lat),'tags':attrs(t,['height','diameter_crown','species','leaf_type','crossing','crossing:markings','traffic_signals:direction','name'])}
  if t.get('natural')=='tree':self.trees.append(item)
  elif t.get('highway')=='crossing':self.crossings.append(item)
  else:self.signals.append(item)
h=Points();h.apply_file(sys.argv[1])
p=Path(sys.argv[2]);d=json.loads(p.read_text());d.update(trees=h.trees,crossings=h.crossings,signals=h.signals)
p.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
print('Trees',len(h.trees),'crossings',len(h.crossings),'traffic signals',len(h.signals))
