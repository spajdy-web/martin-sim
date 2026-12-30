import bpy, math, sys, os
from mathutils import Vector
from pathlib import Path
p=Path(__file__).resolve().parents[1]
args=sys.argv[sys.argv.index('--')+1:]
pose=args[0]
file=p/'tests'/(pose+'.glb')
if not file.exists(): file=p/'models'/(pose+'.glb')
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(file))
s=bpy.context.scene
s.render.engine='CYCLES';s.cycles.samples=12;s.cycles.use_denoising=False;s.render.resolution_x=960;s.render.resolution_y=580;s.render.resolution_percentage=100
s.world.color=(.025,.035,.055) if pose=='night' else (.3,.3,.3)
s.view_settings.view_transform='AgX'
bpy.ops.mesh.primitive_plane_add(size=200, location=(0,0,-.015))
pl=bpy.context.object;mat=bpy.data.materials.new('Studio');mat.diffuse_color=(.54,.56,.52,1);pl.data.materials.append(mat)
def area(name,loc,power,size,color,target=(0,0,1.4)):
 d=bpy.data.lights.new(name,'AREA');d.energy=power*(.08 if pose=='night' else 1);d.shape='DISK';d.size=size;d.color=color
 o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
area('Key',(8,-9,11),2800,9,(1,.91,.78));area('Fill',(-8,-2,7),2200,7,(.78,.87,1));area('Rim',(1,11,9),2200,7,(1,.98,.89))
d=bpy.data.cameras.new('Camera');cam=bpy.data.objects.new('Camera',d);s.collection.objects.link(cam);s.camera=cam
views={'front3q':((-18,-16,6.2),(0,0,1.6),49),'front':((0,-16,2.1),(0,-3.6,1.55),43),'right':((-24,0,2.4),(0,0,1.5),43),'left':((24,0,2.4),(0,0,1.5),43),'rear':((0,16,2.2),(0,3.8,1.55),43),'rear3q':((-15,12,5.2),(0,0,1.5),39),'driver':((.69,-6.63,2.19),(.69,-7.77,1.68),18),'saloon':((0,-5.58,2.12),(0,5.0,1.88),19),'saloonRear':((0,7.55,2.12),(0,-2.0,1.94),19),'top':((0,0,23),(0,0,0),43),'joint':((-6.3,1.7,2.9),(0,1.6,1.65),35),'jointInside':((0,-.25,2.12),(0,2.9,1.65),19),'doorDetail':((-4.2,-3.30,1.9),(-1.03,-2.95,1.42),46),'wheelDetail':((-4.8,-6.1,1.45),(-1,-5.79,.65),47)}
views['mirror']=((-1.99,-6.73,2.68),(-1.355,-7.98,2.38),52)
for name in args[1:]:
 loc,tar,lens=views[name]
 if name in ['driver','saloon','saloonRear','jointInside']:
  area('Interior '+name,(0,-5.0 if name in ['driver','saloon'] else 2.8,2.78),40,1.5,(1,.95,.86),tar)
 cam.location=loc;cam.rotation_euler=(Vector(tar)-cam.location).to_track_quat('-Z','Y').to_euler();d.lens=lens
 s.render.filepath=str(p/'renders'/f'{pose}_{name}.png')
 bpy.ops.render.render(write_still=True)
