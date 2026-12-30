# Mapové dáta
`martin.json` je odvodený výrez **OpenStreetMap**, © OpenStreetMap contributors, distribuovaný pod **Open Database License 1.0 (ODbL)**.
- Pôvod: verejný výrez Slovakia, Geofabrik, https://download.geofabrik.de/europe/slovakia.html
- OSM autorstvo a licencia: https://www.openstreetmap.org/copyright
- Plné znenie ODbL: https://opendatacommons.org/licenses/odbl/1-0/
- Presné parametre výrezu, osí a dátumu importu sú v `metadata`.
- ID ciest, uzlov, budov, zastávok a relácií sú zachované. Neobsahuje stiahnutú PBF databázu celého Slovenska ani osobné profily prispievateľov.
- Import: `tools/extract_osm.py`, doplnkové body: `tools/extract_roadside.py`.
- Doplnenie 0.7: `tools/enrich_city.py` (GDAL OSM driver, rovnaký verejný PBF) – odbočovacie pruhy, parkovacie polygóny, čerpacie stanice, obchodné POI a značky.
- Krajinné plochy, vodné toky, železničné trate a bariéry: `tools/extract_landscape.py`.

## Terrain
terrain.json: original GLO-30 raster resampled to ~50 × 51m, lightly smoothed and packed as signed decimetres above 350m.
produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.
https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM
