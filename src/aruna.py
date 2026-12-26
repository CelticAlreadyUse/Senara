"""Regenerate the interactive asset with blender -b -t 4 -P src/aruna.py."""
from collections import defaultdict
from math import cos, sin, pi, tau
from pathlib import Path
from random import Random

import bpy
from mathutils import Vector

root = Path(__file__).resolve().parent.parent
bpy.ops.wm.read_factory_settings(use_empty=True)
random = Random(42)
batches = defaultdict(lambda: ([], []))
materials = {}
for name, hex_color in {
    "Plinth":"756853", "Travertine":"d9c5a8", "Stone":"c8af88", "Mortar":"928776",
    "Timber":"9e643b", "Ceiling":"c6925a", "Floor":"b3875c", "Reed":"b98a52",
    "Frame":"2b2924", "Glass":"aec9cc", "Roof":"4e5148", "Seam":"67675c", "Grass":"505d36", "Clay":"a47952", "Brass":"bd894f",
    "Linen":"efe3cd", "Sand":"c2a683", "Umber":"865338", "Light":"ffdc91",
    "Soil":"504832", "Bark":"63513e", "Jade":"466343", "Fern":"73904b",
    "Sage":"94a758", "Forest":"263f2c", "Pool":"38625f", "Petal":"fff2da",
}.items():
    material = bpy.data.materials.new(name)
    material.diffuse_color = [((int(hex_color[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4)] + [1]
    material.roughness = .75
    if name == "Glass":
        material.diffuse_color[3] = .18
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = material.diffuse_color
    shader.inputs["Roughness"].default_value = material.roughness
    shader.inputs["Alpha"].default_value = material.diffuse_color[3]
    materials[name] = material


def shape(points, polygons, material, bevel=0):
    if layer == 4 and any(abs(x+.32)<7.96 and abs(y-1.86)<3.5 and 3.53<z<4.2 for x,y,z in points):
        return
    vertices, faces = batches[layer, material, bevel]
    offset = len(vertices)
    vertices.extend(points)
    faces.extend(tuple(offset + i for i in face) for face in polygons)


def box(x, y, z, w, d, h, material, bevel=0, angle=0):
    points = []
    for dz in [-h/2, h/2]:
        for dx, dy in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]:
            points.append((x+dx*cos(angle)-dy*sin(angle), y+dx*sin(angle)+dy*cos(angle), z+dz))
    shape(points, [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)], material, bevel)


def rod(start, end, radius, material, tip=None, sides=8):
    axis = (Vector(end)-Vector(start)).normalized()
    u = axis.orthogonal().normalized()
    v = axis.cross(u)
    points = []
    for center, r in [(start,radius),(end,radius if tip is None else tip)]:
        points.extend(Vector(center)+r*(cos(tau*i/sides)*u+sin(tau*i/sides)*v) for i in range(sides))
    faces = [(i,(i+1)%sides,sides+(i+1)%sides,sides+i) for i in range(sides)]
    shape(points, faces + [tuple(reversed(range(sides))),tuple(range(sides,2*sides))], material)


def disk(x,y,z,r,h,material,top=None):
    rod((x,y,z),(x,y,z+h),r,material,top,24)


layer = 0
box(0,0,-.56,18,12.5,.68,"Plinth",.07)
box(0,0,-.17,17.96,12.46,.1,"Frame")
box(0,0,-.07,18,12.5,.12,"Soil",.025)
box(-1.9,-3.30,.016,11.86,5,.08,"Pool")
for x in (-7.79,3.99):
    box(x,-3.3,.048,.16,5.12,.126,"Travertine",.01)
for y in (-5.76,-.84):
    box(-1.9,y,.04,11.64,.12,.105,"Travertine",.01)
for i in range(7):
    box(6,-5.56+i*.52,.042,2.9,.45,.12,"Travertine",.018)

# Split the planting strips from the stone coping and the solid base.
box(6.36,-3.24,-.004,4.48,5.62,.022,"Grass")
for side in [-8.4,8.36]:
    box(side,0,0,1.12,12.24,.026,"Grass")
for i in range(47):
    box(-7.65+.25*i,-6,.024,.242,.32,.078,"Travertine",.004)
for i in range(13):
    box(-7.52+.94*i,-.48,.19,.91,.4,.32,"Stone",.005)

layer = 1
box(-.25,2.02,.23,14.8,5.86,.50,"Mortar",.025)
box(-.25,2.02,.478,15.22,6.05,.13,"Travertine",.015)
for i in range(60):
    box(-7.62+i*.25,2.02,.562,.244,5.89,.04,"Floor")
for i in range(3):
    box(5.63,-1.07-.41*i,.48-.16*i,3.31,.465,.16,"Travertine",.018)
    box(5.63,-1.295-.41*i,.428-.16*i,3.23,.025,.024,"Light")

layer = 2
# Limestone courses, sliding glazing and bronze mullions
for x,y,w,d in [(-.25,4.65,14.23,.25),(3.15,3.1,.46,3.13),(6.84,3.1,.27,3.2)]:
    box(x,y,2.11,w,d,3.05,"Stone",.015)
for row in range(9):
    for col in range(11):
        box(-6.65+1.28*col,4.495, .75+.338*row,1.272,.05+random.random()*.026,.331,"Stone",.004)
for x in [-7.18,-3.86,2.91,6.88]:
    for y in [.29,4.28]:
        box(x,y,2.1,.104,.104,3.1,"Frame",.006)
for y in [.32,4.27]:
    box(-.15,y,3.54,14.23,.15,.15,"Frame")
for x in [-7.18,6.89]:
    for i in range(4):
        box(x,.8+i*.98,2.05,.017,.959,2.86,"Glass")
        box(x,1.29+i*.98,2.05,.064,.064,2.97,"Frame")
for x in [-6.57,-5.35,-4.13,4.97,6.19]:
    box(x,.32,2.05,1.18,.023,2.88,"Glass")
    for side in [-.59,.59]:
        box(x+side,.32,2.05,.036,.042,2.97,"Frame")
for i in range(18):
    box(-6.9+i*.19,4.28,2.06,.092,.16,2.94,"Timber")
for i in range(14):
    box(4.41+i*.16,3.58,2.06,.083,.16,2.94,"Timber",0,.28)
box(3.15,1.44,2.1,1.47,.41,3.04,"Stone",.012)
box(-.68,2.22,.605,5.08,3.15,.042,"Sand",.015)
# A low sectional, paired armchairs, tables, bowls and cushions
box(-.74,3.43,.72,4.39,1.11,.22,"Timber",.045)
box(-.74,3.84,1.12,4.36,.28,.69,"Sand",.10)
for i in range(4):
    x = -2.27 + i*1.02
    box(x,3.32,.934,1.013,.91,.25,"Linen",.087)
    box(x,3.63,1.31,.987,.29,.59,"Linen",.105)
for x in [-2.52,-1.92,.87]:
    box(x,3.34,1.28,.49,.21,.45,"Umber" if x<0 else "Sand",.092,.12)
for x in [-2.75,1.45]:
    for dx in [-.37,.37]:
        for y in [1.09,1.84]:
            box(x+dx,y,.85,.068,.066,.53,"Timber",.014)
        box(x+dx,1.48,1.16,.084,.93,.067,"Timber",.014)
    box(x,1.51,.98,.74,.82,.20,"Linen",.07)
    box(x,1.12,1.25,.75,.17,.53,"Sand",.07)
disk(-.57,2.09,.63,.51,.28,"Timber",.41)
disk(-.57,2.09,.91,.73,.088,"Timber")
disk(-.43,2.04,1,.09,.068,"Brass",.18)
for i in range(3):
    box(-.92,2.2,1.02+.043*i,.32,.22,.04,["Linen","Umber","Sand"][i],.006,.21*i)
for x in [-3.54,2.13]:
    disk(x,3.31,.59,.27,.035,"Frame")
    disk(x,3.31,.62,.023,1.02,"Brass")
    disk(x,3.31,1.62,.31,.39,"Light",.242)
for x in [-5.46,-.5,5.16]:
    disk(x,2.39,2.87,.015,.75,"Frame")
    disk(x,2.39,2.62,.23,.26,"Light",.08)
    for i in range(26):
        a = tau*i/26
        rod((x+.37*cos(a),2.39+.37*sin(a),2.57),(x+.11*cos(a),2.39+.11*sin(a),2.91),.012,"Reed",sides=4)
box(-5.43,2.42,1.32,1.26,2.6,.094,"Timber",.034)
for x in [-6.04,-4.83]:
    for y in [1.29,3.49]:
        box(x,y,.938,.065,.065,.692,"Frame")
for x in [-6.39,-4.46]:
    for y in [1.67,2.42,3.17]:
        box(x,y,.85,.13,.36,.52,"Timber")
        box(x,y,1.09,.53,.55,.09,"Sand",.035)
        box(x+(.254 if x>-5 else -.254),y,1.29,.07,.51,.44,"Timber",.025)

# Stepped bronze reveals, shadow gaps and trim along the fascia.
for h in [.599,3.48]:
    box(-.15,.32,h,14.17,.064,.03,"Brass")
for x in [-6.04,-4.71,4.4,5.55]:
    box(x,.27,1.59,.017,.064,.41,"Brass",.005)
for i in range(4):
    box(-.46,4.403-i*.009,1.99,2.38-i*.045,.033,.95-i*.045,["Frame","Clay","Sand","Linen"][i])
for i in range(18):
    box(-1.39+.11*i,4.35,1.95,.065,.012,.25+.22*cos(i/3.35),"Clay" if i<9 else "Umber")
for x in [-5.77,-5.12]:
    for y in [1.61,2.41,3.21]:
        disk(x,y,1.37,.15,.018,"Linen",.16)
        disk(x,y,1.389,.092,.045,"Umber",.11)
for i in range(4):
    disk(-5.49,1.72+i*.4,1.37,.047,.085,"Brass",.049)

layer = 3
box(-.32,1.86,3.81,15.8,6.86,.32,"Frame",.021)
box(-.32,1.86,3.982,15.54,6.64,.036,"Roof")
for i in range(35):
    box(-7.97+i*.45,1.86,4.017,.025,6.65,.04,"Seam")
for y in [-1.57,5.29]:
    box(-.32,y,3.83,15.81,.028,.042,"Brass")
    box(-.32,y,3.99,15.81,.039,.067,"Seam")
for x in [-8.21,7.57]:
    box(x,1.86,3.83,.032,6.85,.042,"Brass")
    box(x,1.86,3.99,.035,6.84,.067,"Seam")
for i in range(47):
    box(-.32,-1.45+i*.142,3.62,15.61,.137,.071,"Ceiling" if i%5 else "Timber")
for x in range(-7,8,2):
    for y in [-.76,3.9]:
        disk(x,y,3.573,.065,.019,"Light")
# Raised slatted sun screen over the rear wing
for i in range(34):
    box(3.02+i*.116,3,4.105,.066,3.8,.177,"Timber")

layer = 4
greens = ["Forest","Fern","Jade","Sage"]
def leaf(origin,a,length,width,rise,shade):
    start = Vector(origin)
    along = Vector((cos(a),sin(a),0))*length
    across = Vector((-sin(a),cos(a),0))*width
    middle = start + along*.52 + Vector((0,0,rise*.67+length*.19))
    tip = start + along + Vector((0,0,rise))
    shape([start,middle-across,middle+Vector((0,0,width*.52)),middle+across,tip],
          [(0,1,2),(2,1,4),(0,2,3),(3,2,4)],shade)


def bush(x,y,z,size,n):
    for _ in range(n):
        leaf((x,y,z),random.random()*tau,random.uniform(.38,.97)*size,.105*size,
             random.uniform(.28,1.25)*size,random.choice(greens))


def tree(x,y,h):
    joint = Vector((x+.18,y-.14,h*.49))
    rod((x,y,.01),joint,.17,"Bark",.115)
    for i in range(7):
        a = i*2.4
        mid = joint + Vector((cos(a)*.56,sin(a)*.59,random.uniform(.4,1.23)))
        rod(joint,mid,.094,"Bark",.061)
        for j in range(4):
            b = a+random.uniform(-1.7,1.7)
            end = mid+Vector((cos(b)*random.uniform(.6,1.22),sin(b)*.98,random.uniform(.25,1.05)))
            rod(mid,end,.053,"Bark",.025,5)
            for k in range(19):
                leaf(end,k*2.4,random.uniform(.26,.72),.084,random.uniform(-.16,.49),random.choice(greens))
            if j%2:
                for k in range(5):
                    leaf(end+Vector((0,0,.22)),k*1.26,.136,.054,.064,"Petal")


tree(7.81,-2.04,4.51)
tree(-8.13,1.18,4)
tree(-4.65,5.48,4.9)
tree(5,5.5,4.7)
for i in range(23):
    bush(-8.52+i*.74,5.56,.02,random.uniform(.56,1.18),12)
for x in [-8.46,8.4]:
    for i in range(21):
        bush(x,-5.58+i*.55,.02,random.uniform(.44,.9),12)
for x,y in [(-3.36,.04),(3.9,1.07),(6.09,2.5)]:
    disk(x,y,.58,.23,.6,"Mortar",.33)
    bush(x,y,1.1,.85,18)

# Areca palms. Curved stems and individual tapered leaflets.
def palm(x,y,h,lean):
    crown = Vector((x+lean,y,h))
    root_point = Vector((x,y,.02))
    for i in range(10):
        t=(i+1)/10
        next_point=Vector((x+lean*t*t,y,h*t))
        rod(root_point,next_point,.119-.04*t,"Bark",.112-.04*t)
        root_point=next_point
    for i in range(12):
        a=i*2.4
        radius=random.uniform(1.35,2.06)
        axis=Vector((cos(a),sin(a),0))
        side=Vector((-sin(a),cos(a),0))
        height=random.uniform(-.84,.74)
        def location(t):
            return crown+axis*(radius*t)+Vector((0,0,2.75*t*(1-t)+height*t))
        for j in range(9):
            t=j/9
            start=location(t)
            end=location(t+1/9)
            shape([start-side*.018,start+side*.018,end+side*.018,end-side*.018],[(0,3,2,1)],"Fern")
            shade=random.choice(["Fern","Jade","Forest"])
            for sign in [-1,1]:
                edge=start+axis*.32+side*sign*(.08+.35*sin(pi*t))+Vector((0,0,-.32))
                shape([start,end,edge],[(0,1,2) if sign==1 else (0,2,1)],shade)

palm(-8.42,-2.45,4.52,-.32)
palm(8.43,3.56,5.68,.48)
palm(-.02,5.75,5.51,.7)
for x in [-7.84,4.27,7.76]:
    for i in range(10):
        bush(x,-5.66+i*.42,.012,random.uniform(.21,.37),7)
for x in [4.24,7.63]:
    for y in [-5.57,-3.93,-2.37]:
        disk(x,y,.02,.054,.31,"Frame")
        disk(x,y,.33,.056,.088,"Light")
        disk(x,y,.418,.06,.022,"Frame")
for i in range(42):
    bush(-7.9+i*.38,-6.14,.02,random.uniform(.095,.22),6)

for (stage,mat,bevel),(vertices,faces) in batches.items():
    name = f"S{stage}_{mat}"
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices,[],faces)
    mesh.materials.append(materials[mat])
    mesh.update()
    obj = bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    if bevel:
        modifier = obj.modifiers.new("Eased edges","BEVEL")
        modifier.width = bevel
        modifier.segments = 3 if bevel>.04 else 1

bpy.ops.export_scene.gltf(filepath=str(root/"assets/aruna.glb"),export_format="GLB",
                         export_apply=True,export_yup=True,export_cameras=False,
                         export_texcoords=False,export_extras=False)
