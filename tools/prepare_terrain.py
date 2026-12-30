"""Pack a georeferenced GDAL XYZ grid (north-to-south rows) as decimetre heights."""
import sys,json,base64,math
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter
xyz=np.loadtxt(sys.argv[1]); w=len(np.unique(xyz[:,0])); h=len(xyz)//w
grid=xyz[:,2].reshape(h,w)
assert grid.min()>200 and grid.max()<2500
grid=gaussian_filter(grid,.65)
mx=111320*math.cos(math.radians(49.065)); mz=111132
data=dict(width=w,height=h,x0=(xyz[0,0]-18.923)*mx,z0=(49.065-xyz[0,1])*mz,dx=(xyz[1,0]-xyz[0,0])*mx,dz=(xyz[0,1]-xyz[w,1])*mz,base=350,heights=base64.b64encode(np.rint((grid-350)*10).astype('<i2').tobytes()).decode(),source='Copernicus DEM GLO-30, resampled and smoothed')
Path(sys.argv[2]).write_text(json.dumps(data,separators=(',',':')))
print(w,h,grid.min(),grid.max(),data['dx'],data['dz'])
