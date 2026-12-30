"""Enrich bundled OSM snapshot from the same public PBF using GDAL's OSM driver.
Run: /usr/bin/python3 tools/enrich_city.py ../data/slovakia-latest.osm.pbf data/martin.json
"""
import sys,json,math,tempfile,os
from pathlib import Path
from osgeo import gdal,ogr
src,dst=sys.argv[1:];d=json.loads(Path(dst).read_text());roads={r['id']:r for r in d['roads']};builds={b['id']:b for b in d['buildings']}
coords=lambda x,y:[round((x-18.923)*111320*math.cos(math.radians(49.065)),2),round((49.065-y)*111132,2)]
roadkeys=['turn:lanes','turn:lanes:forward','turn:lanes:backward','lanes:both_ways','placement','width:lanes','change:lanes','sidewalk','surface','junction','parking:lane:both','parking:lane:right','parking:lane:left']
keys=['amenity','shop','name','brand','building','man_made','highway','traffic_sign','direction','traffic_signals:direction','parking','surface','access','capacity','landuse','leisure','sport','operator']
fd,conf=tempfile.mkstemp(suffix='.ini');os.close(fd)
orig=Path('/usr/share/gdal/osmconf.ini').read_text()
import re
allkeys=','.join(dict.fromkeys(keys+roadkeys))
orig=re.sub(r'^attributes=.*$', 'attributes='+allkeys,orig,flags=re.M)
Path(conf).write_text(orig)
gdal.SetConfigOption('OSM_CONFIG_FILE',conf)
gdal.SetConfigOption('OGR_INTERLEAVED_READING','YES')
ds=gdal.OpenEx(src,gdal.OF_VECTOR)
for i in range(ds.GetLayerCount()):ds.GetLayerByIndex(i).SetSpatialFilterRect(18.845,48.992,19.012,49.148)
areas=[];pois=[];signs=[];nr=0
def tags(f,ks):
 return {k:str(v) for k in ks if (v:=f.GetField(k.replace(':','_'))) is not None}
while True:
 res=ds.GetNextFeature()
 if not res[0]:break
 f,layer=res[:2];typ=layer.GetName();g=f.GetGeometryRef()
 if not g:continue
 if typ=='lines':
  ident=str(f.GetField('osm_id'))
  if ident in roads:roads[ident]['tags'].update(tags(f,roadkeys));nr+=1
 elif typ=='points':
  t=tags(f,keys)
  if t.get('amenity') in ('fuel','fast_food','restaurant','cafe','pub','bar') or 'shop' in t:
   pois.append({'id':str(f.GetField('osm_id')),'p':coords(g.GetX(),g.GetY()),'tags':t})
  if t.get('highway') in ('stop','give_way','traffic_signals') or t.get('traffic_sign'):
   signs.append({'id':str(f.GetField('osm_id')),'p':coords(g.GetX(),g.GetY()),'tags':t})
 elif typ=='multipolygons':
  t=tags(f,keys);ident=str(f.GetField('osm_way_id') or f.GetField('osm_id'))
  if ident in builds:builds[ident]['tags'].update({k:v for k,v in t.items() if k in ('amenity','shop','brand','name','building')})
  if t.get('amenity') not in ('parking','fuel') and not (t.get('amenity') in ('fast_food','restaurant','cafe') or 'shop' in t):continue
  if t.get('parking') in ('underground','multi-storey','rooftop'):continue
  for i in range(g.GetGeometryCount()):
   p=g.GetGeometryRef(i)
   if p.GetGeometryCount()==0:continue
   ring=p.GetGeometryRef(0);pts=[coords(x,y) for x,y,*_ in ring.GetPoints()[:-1]]
   if len(pts)<3:continue
   if t.get('amenity')=='parking' or t.get('amenity')=='fuel':areas.append({'id':ident+'-'+str(i),'p':pts,'tags':t})
   if t.get('amenity')!='parking' and ident not in builds:
    center=p.Centroid();pois.append({'id':ident,'p':coords(center.GetX(),center.GetY()),'tags':t})
d['parkingAreas']=[a for a in areas if a['tags'].get('amenity')=='parking'];d['fuelAreas']=[a for a in areas if a['tags'].get('amenity')=='fuel'];d['businesses']=pois;d['trafficSigns']=signs
Path(dst).write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')))
print('Roads enriched',nr,'parking',len(d['parkingAreas']),'fuel',len(d['fuelAreas']),'businesses',len(pois),'signs',len(signs))
os.unlink(conf)
