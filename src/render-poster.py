"""Run with blender -b -t 4 -P src/aruna.py -P src/render-poster.py."""
from pathlib import Path
root = Path(__file__).resolve().parent.parent
import bpy, mathutils
from math import radians
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=32
scene.cycles.max_bounces=4
scene.cycles.use_denoising=True
scene.render.resolution_x=1728
scene.render.resolution_y=918
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.quality=92
scene.render.filepath=str(root/'assets/aruna-model.webp')
scene.world=bpy.data.worlds.new('Studio')
scene.world.color=(.68,.735,.82)
for mat in bpy.data.materials:
    mat.use_nodes=True
    bs=mat.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=mat.diffuse_color
    if mat.name=='Glass':
        bs.inputs['Alpha'].default_value=.13
        bs.inputs['Roughness'].default_value=.14
    if mat.name=='Light':
        bs.inputs['Emission Color'].default_value=(1,.51,.17,1)
        bs.inputs['Emission Strength'].default_value=3
bpy.ops.mesh.primitive_plane_add(size=1000, location=(0,0,-.907))
bpy.context.object.data.materials.append(bpy.data.materials.new('StoneFloor'))
bpy.context.object.active_material.diffuse_color=(.77,.694,.562,1)
bpy.ops.mesh.primitive_plane_add(size=2,location=(-1.9,-3.3,.106))
bpy.context.object.scale=(5.81,2.395,1)
m=bpy.data.materials.new('Water')
m.use_nodes=True
bs=m.node_tree.nodes.get('Principled BSDF')
bs.inputs['Base Color'].default_value=(.03,.20,.177,1)
bs.inputs['Roughness'].default_value=.085
bs.inputs['Metallic'].default_value=.45
bpy.context.object.data.materials.append(m)
bpy.ops.object.light_add(type='SUN',location=(3,-4,10))
sun=bpy.context.object
sun.rotation_euler=(radians(44),radians(-32),radians(-20))
sun.data.energy=3
sun.data.color=(1,.845,.631)
sun.data.angle=.16
bpy.ops.object.camera_add(location=(-12,-27,9.5))
cam=bpy.context.object
cam.rotation_euler=(mathutils.Vector((0,0,1.18))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens=37
scene.camera=cam
bpy.ops.render.render(write_still=True)
