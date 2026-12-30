"""Extend the existing snapshot with OSM crossings, station and medical POIs."""
import sys,json,math,tempfile,os,re
from pathlib import Path
from osgeo import gdal
src,dst=sys.argv[1:];d=json.loads(Path(dst).read_text());builds={b['id']:b for b in d['buildings']}
coords=lambda x,y:[round((x-18.923)*111320*math.cos(math.radians(49.065)),2),round((49.065-y)*111132,2)]
keys=['amenity','healthcare','name','railway','public_transport','crossing','crossing:barrier','crossing:light','crossing:bell','building','shop','brand','direction','traffic_sign','highway','layer','bridge','tunnel','operator','genus','species','leaf_type']
fd,conf=tempfile.mkstemp(suffix='.ini');os.close(fd);Path(conf).write_text(re.sub(r'^attributes=.*$','attributes='+','.join(keys),Path('/usr/share/gdal/osmconf.ini').read_text(),flags=re.M));gdal.SetConfigOption('OSM_CONFIG_FILE',conf);gdal.SetConfigOption('OGR_INTERLEAVED_READING','YES')
ds=gdal.OpenEx(src,gdal.OF_VECTOR)
for i in range(ds.GetLayerCount()):ds.GetLayerByIndex(i).SetSpatialFilterRect(18.845,48.992,19.012,49.148)
pois=[];rail=[];areas=[];signs={s['id']:s for s in d['trafficSigns']};trees={v['id']:v for v in d['trees']}
def tags(f):return {k:str(v) for k in keys if (v:=f.GetField(k.replace(':','_'))) is not None}
def category(t):
 a=t.get('amenity');h=t.get('healthcare');b=t.get('building')
 if a in ('hospital','clinic','doctors','pharmacy','dentist','veterinary') or h or b in ('hospital','clinic'):return 'medical'
 if a=='bus_station' or b=='train_station' or t.get('railway') in ('station','halt'):return 'station'
 if a=='car_wash':return 'wash'
 return None
while True:
 res=ds.GetNextFeature()
 if not res[0]:break
 f,layer=res[:2];typ=layer.GetName();g=f.GetGeometryRef()
 if not g or typ not in ('points','multipolygons'):continue
 t=tags(f)
 if typ=='points':
  ident=str(f.GetField('osm_id'));p=coords(g.GetX(),g.GetY())
  if t.get('railway')=='level_crossing':rail.append({'id':ident,'p':p,'tags':t})
  if category(t):pois.append({'id':ident,'p':p,'tags':t,'kind':category(t)})
  if ident in signs:signs[ident]['tags'].update(t)
  if ident in trees:trees[ident]['tags'].update(t)
 else:
  ident=str(f.GetField('osm_way_id') or f.GetField('osm_id'));kind=category(t)
  if ident in builds and kind:builds[ident]['tags'].update(t)
  if kind:
   for i in range(g.GetGeometryCount()):
    poly=g.GetGeometryRef(i)
    if not poly.GetGeometryCount():continue
    pts=[coords(x,y) for x,y,*_ in poly.GetGeometryRef(0).GetPoints()[:-1]]
    if len(pts)<3:continue
    c=poly.Centroid();pois.append({'id':ident,'p':coords(c.GetX(),c.GetY()),'tags':t,'kind':kind})
    areas.append({'id':ident,'p':pts,'tags':t,'kind':kind})
d['railCrossings']=rail;d['specialPOIs']=pois;d['specialAreas']=areas
Path(dst).write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')));os.unlink(conf)
print('level crossings',len(rail),'POIs',len(pois),'areas',len(areas))
