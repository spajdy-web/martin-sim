#!/usr/bin/env python3
"""Add mapped water, railway, land use and barriers from the public PBF."""
import json,sys,osmium,math
from pathlib import Path
from extract_osm import S,W,N,E,meter,attrs
class Landscape(osmium.SimpleHandler):
 def __init__(self):super().__init__();self.features=[];self.props=[]
 def node(self,n):
  t=n.tags
  if t.get('amenity') in ('bench','waste_basket','fountain') or t.get('leisure')=='playground' or t.get('highway')=='street_lamp':
   if n.location.valid() and W<=n.lon<=E and S<=n.lat<=N:self.props.append({'id':str(n.id),'p':meter(n.lon,n.lat),'tags':attrs(t,['amenity','leisure','highway'])})
 def way(self,w):
  t=w.tags; natural=t.get('natural'); landuse=t.get('landuse');waterway=t.get('waterway');railway=t.get('railway'); barrier=t.get('barrier');leisure=t.get('leisure')
  if railway in ('rail','light_rail','tram','narrow_gauge'):kind='rail'
  elif waterway in ('river','stream','canal','ditch'):kind='waterline'
  elif natural in ('water','wood','scrub','grassland','wetland') or landuse in ('forest','grass','meadow','recreation_ground','village_green','cemetery','orchard','industrial') or leisure in ('park','pitch','garden','playground'):kind='land'
  elif t.get('highway') in ('footway','path','cycleway','steps','pedestrian'):kind='path'
  elif barrier in ('fence','hedge','wall','retaining_wall'):kind='barrier'
  else:return
  locs=[(n.ref,n.lon,n.lat) for n in w.nodes if n.location.valid()]
  if len(locs)<2:return
  if min(x[1] for x in locs)>E or max(x[1] for x in locs)<W or min(x[2] for x in locs)>N or max(x[2] for x in locs)<S:return
  if kind=='land' and (len(locs)<4 or locs[0][0]!=locs[-1][0]):return
  pts=[meter(x[1],x[2]) for x in locs]
  if kind=='land':pts=pts[:-1]
  tags=attrs(t,['name','natural','landuse','waterway','water','railway','barrier','leisure','width','bridge','tunnel','layer','height','surface','highway','footway'])
  self.features.append({'id':str(w.id),'kind':kind,'p':pts,'tags':tags})
h=Landscape();h.apply_file(sys.argv[1],locations=True,idx='sparse_mmap_array')
p=Path(sys.argv[2]);d=json.loads(p.read_text());d['landscape']=h.features;d['streetProps']=h.props
p.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
from collections import Counter
print('Landscape',len(h.features),Counter(f['kind'] for f in h.features),flush=True)
