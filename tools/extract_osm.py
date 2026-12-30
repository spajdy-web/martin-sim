#!/usr/bin/env python3
"""Build a compact, reproducible road/building/stop dataset from public OSM PBF.
Run: python -m pip install osmium && python tools/extract_osm.py input.osm.pbf data/martin.json
"""
import sys, json, math, collections, datetime
from pathlib import Path
import osmium
# Geographic envelope includes Martin, Vrútky, Bystrička, Lipovec and Turčianske Kľačany.
S,W,N,E=48.992,18.845,49.148,19.012
LAT,LON=49.065,18.923
MX=111320*math.cos(math.radians(LAT)); MZ=111132
ROAD_TYPES={'motorway','motorway_link','trunk','trunk_link','primary','primary_link','secondary','secondary_link','tertiary','tertiary_link','unclassified','residential','living_street','service','road','track','busway','bus_guideway','pedestrian'}
ROAD_TAGS=('name','ref','highway','lanes','lanes:forward','lanes:backward','oneway','width','surface','maxspeed','bridge','tunnel','layer','junction','access','bus','psv','service','sidewalk','cycleway')
BUILD_TAGS=('building','building:levels','height','roof:shape','roof:height','roof:colour','building:colour','building:material','name','amenity','shop')
def inside(lon,lat):return W<=lon<=E and S<=lat<=N
def meter(lon,lat):return [round((lon-LON)*MX,2),round((LAT-lat)*MZ,2)]
def attrs(tags,keys):return {k:tags[k] for k in keys if k in tags}
class Extract(osmium.SimpleHandler):
 def __init__(self):
  super().__init__();self.roads=[];self.buildings=[];self.stops=[];self.routes=[];self.road_ids=set();self.stop_ids=set();self.byid={};self.ground=[]
 def node(self,n):
  t=n.tags
  if t.get('highway')!='bus_stop' and t.get('public_transport') not in ('platform','stop_position'):return
  if not n.location.valid() or not inside(n.location.lon,n.location.lat):return
  self.stops.append({'id':str(n.id),'type':'node','p':meter(n.location.lon,n.location.lat),'tags':attrs(t,['name','ref','highway','public_transport','bus','shelter','bench'])});self.stop_ids.add(n.id)
 def way(self,w):
  t=w.tags; hw=t.get('highway'); building=t.get('building')
  if hw not in ROAD_TYPES and not building and t.get('public_transport')!='platform':return
  locs=[(n.ref,n.lon,n.lat) for n in w.nodes if n.location.valid()]
  if len(locs)<2:return
  lo=min(x[1] for x in locs);hi=max(x[1] for x in locs);la=min(x[2] for x in locs);ha=max(x[2] for x in locs)
  if lo>E or hi<W or la>N or ha<S:return
  pts=[meter(x[1],x[2]) for x in locs]
  if hw in ROAD_TYPES:
   self.roads.append({'id':str(w.id),'n':[str(x[0]) for x in locs],'p':pts,'tags':attrs(t,ROAD_TAGS)});self.road_ids.add(w.id)
  if building and building!='no' and len(pts)>=4 and locs[0][0]==locs[-1][0]:
   self.buildings.append({'id':str(w.id),'p':pts[:-1],'tags':attrs(t,BUILD_TAGS)})
  if t.get('public_transport')=='platform' and t.get('bus','yes')!='no':
   self.stops.append({'id':str(w.id),'type':'way','p':[round(sum(p[0] for p in pts)/len(pts),2),round(sum(p[1] for p in pts)/len(pts),2)],'tags':attrs(t,['name','ref','public_transport','bus','shelter','bench'])})
 def relation(self,r):
  t=r.tags
  if t.get('route')!='bus':return
  if not any(m.type=='w' and m.ref in self.road_ids for m in r.members):return
  self.routes.append({'id':str(r.id),'tags':attrs(t,['ref','name','from','to','operator','network','route']), 'members':[{'type':m.type,'ref':str(m.ref),'role':m.role} for m in r.members]})
def main():
 h=Extract();h.apply_file(sys.argv[1],locations=True,idx='sparse_mmap_array')
 result={'metadata':{'source':'© OpenStreetMap contributors; Geofabrik public Slovakia extract','license':'ODbL 1.0','source_url':'https://download.geofabrik.de/europe/slovakia.html','bbox':[S,W,N,E],'origin':[LAT,LON],'units':'metres','x':'east','z':'south','generated_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'limitations':'No terrain elevation or multipolygon buildings; lane data only when tagged. Includes only supporting features extracted from public map data.'},'roads':h.roads,'buildings':h.buildings,'stops':h.stops,'routes':h.routes}
 p=Path(sys.argv[2]);p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
 print('Output',p,p.stat().st_size)
 print({k:len(result[k]) for k in ('roads','buildings','stops','routes')})
 print('Road classes:',collections.Counter(v['tags'].get('highway') for v in h.roads))
 for r in h.routes:
  if r['tags'].get('ref')=='10':print('ROUTE 10:',r['id'],r['tags'],len(r['members']))
if __name__=='__main__':main()
