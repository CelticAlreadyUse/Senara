"""Render the studio's paper study with blender -b -P src/aruna.py -P src/maquette.py."""
import bpy
from math import radians
from mathutils import Vector
from pathlib import Path

scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=28
scene.cycles.max_bounces=4
scene.cycles.use_denoising=True
scene.render.resolution_x=1280
scene.render.resolution_y=1440
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.quality=90
scene.render.filepath=str(Path(__file__).resolve().parent.parent/'assets/maquette.webp')
scene.world=bpy.data.worlds.new('Workshop')
scene.world.color=(.46,.47,.49)
for obj in list(scene.objects):
    if obj.name.startswith('S3_'):
        obj.location.z+=2.6
    if obj.name.startswith('S4_') and obj.name.split('_')[1] in ('Bark','Forest','Sage','Petal','Jade','Fern'):
        obj.hide_render=True
for mat in bpy.data.materials:
    bs=mat.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(.88,.814,.697,1)
    if mat.name in ['Timber','Ceiling','Roof','Seam','Floor','Bark','Plinth']:
        bs.inputs['Base Color'].default_value=(.68,.46,.26,1)
    if mat.name=='Pool':
        bs.inputs['Base Color'].default_value=(.37,.48,.46,1)
bpy.ops.mesh.primitive_plane_add(size=400,location=(0,0,-.91))
bpy.context.object.data.materials.append(bpy.data.materials['Stone'])
bpy.ops.object.light_add(type='SUN')
sun=bpy.context.object
sun.rotation_euler=(radians(51),radians(10),radians(47))
sun.data.energy=3.2
sun.data.color=(1,.91,.77)
sun.data.angle=.106
bpy.ops.object.camera_add(location=(-17,-29,23))
cam=bpy.context.object
cam.rotation_euler=(Vector((0,0,2.9))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO'
cam.data.ortho_scale=26.3
scene.camera=cam
bpy.ops.render.render(write_still=True)
