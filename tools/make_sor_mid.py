import bpy,sys
src,dst=sys.argv[sys.argv.index('--')+1:]
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=src)
for ob in list(bpy.context.scene.objects):
 if ob.type!='MESH' or len(ob.data.polygons)<130:continue
 bpy.context.view_layer.objects.active=ob
 m=ob.modifiers.new('Visual LOD','DECIMATE');m.ratio=.38
 bpy.ops.object.modifier_apply(modifier=m.name)
bpy.ops.export_scene.gltf(filepath=dst,export_format='GLB',export_animations=False)
