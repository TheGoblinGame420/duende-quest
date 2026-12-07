"""Corta un personaje bipedo (salida de preparar_glb.py) en piezas para el rig de pivotes del 3D.

    blender -b -P tools/blender/glb/cortar_bipedo.py -- entrada.glb salida.blend fotos_prefijo

Piezas: cuerpo, cabeza, brazoD (x-, con el arma), brazoI (x+), piernaD (x-), piernaI (x+).
Cada pieza queda con su ORIGEN en el pivote (cadera, cuello, hombro) y un color por cara en el atributo
'fcol' (FACE). Los pivotes van en las propiedades de cada objeto ('piv', coordenadas de Blender).
Los cortes se deciden por cercania a huesos (segmentos) con radio propio: ajusta HUESOS si cambia el modelo.
"""
import bpy, bmesh, sys, math
import numpy as np
from mathutils import Vector

a = sys.argv[sys.argv.index('--') + 1:]
ENT, SAL, FOT = a[0], a[1], a[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=ENT)
ob = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
ob.data.transform(ob.matrix_world); ob.matrix_world.identity()
me = ob.data
# Centrar el tronco en y (el centro del cuerpo estaba en y = 0.1)
me.transform(__import__('mathutils').Matrix.Translation((0, -0.1, 0)))

# Huesos: (pieza, a, b, radio). Coordenadas de Blender (z arriba, frente -y, la derecha del personaje en x-).
HUESOS = [
    ('cuerpo', (0, 0, 0.14), (0, 0, 0.50), 0.17),
    ('brazoD', (-0.21, 0.0, 0.46), (-0.29, -0.04, 0.27), 0.1),
    ('brazoI', (0.21, 0.0, 0.46), (0.29, 0.0, 0.24), 0.1),
]
PIV = {'cuerpo': (0, 0, 0.2), 'cabeza': (0, 0, 0.5), 'brazoD': (-0.2, 0, 0.46), 'brazoI': (0.2, 0, 0.46),
       'piernaD': (-0.12, 0, 0.2), 'piernaI': (0.12, 0, 0.2)}

def dseg(p, a, b):
    a = np.array(a); b = np.array(b); ab = b - a
    t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(p - (a + t[:, None] * ab), axis=1)

n = len(me.polygons)
C = np.zeros(n * 3); me.polygons.foreach_get('center', C); C = C.reshape(-1, 3)
D = np.stack([dseg(C, h[1], h[2]) / h[3] for h in HUESOS], 1)
parte = np.array([HUESOS[i][0] for i in D.argmin(1)], dtype=object)
x, y, z = C[:, 0], C[:, 1], C[:, 2]
espada = (x < -0.2) & (y < -0.1) & (z > 0.28)
parte[z > 0.52] = 'cabeza'
parte[espada] = 'brazoD'
pies = z < 0.13
parte[pies & (x < 0)] = 'piernaD'; parte[pies & (x >= 0)] = 'piernaI'

# Color de cada cara (de la esquina)
col = me.color_attributes[0]
fc = np.zeros((n, 4))
for p in me.polygons: fc[p.index] = col.data[p.loop_indices[0]].color

# Separar
bm0 = bmesh.new(); bm0.from_mesh(me)
COLRES = {'cuerpo': (0.9, 0.5, 0.2), 'cabeza': (0.3, 0.6, 1), 'brazoD': (1, 0.2, 0.2), 'brazoI': (0.2, 1, 0.3), 'piernaD': (0.9, 0.9, 0.2), 'piernaI': (0.8, 0.3, 0.9)}
salida = []
for nom in PIV:
    idx = np.where(parte == nom)[0]
    bm = bm0.copy(); bm.faces.ensure_lookup_table()
    quitar = [f for f in bm.faces if parte[f.index] != nom]
    bmesh.ops.delete(bm, geom=quitar, context='FACES')
    m2 = bpy.data.meshes.new('gobn_' + nom); bm.to_mesh(m2); bm.free()
    fa = m2.attributes.new('fcol', 'FLOAT_COLOR', 'FACE')
    fa.data.foreach_set('color', fc[idx].astype(np.float32).ravel())
    pv = Vector(PIV[nom]); m2.transform(__import__('mathutils').Matrix.Translation(-pv))
    o = bpy.data.objects.new('gobn_' + nom, m2); bpy.context.scene.collection.objects.link(o)
    o.location = pv; o['piv'] = list(PIV[nom])
    salida.append(o)
    print('PIEZA', nom, len(idx), 'caras')
bpy.data.objects.remove(ob)
bpy.ops.wm.save_as_mainfile(filepath=SAL)

# Foto de control: cada pieza de un color
sc = bpy.context.scene
for o in salida:
    m = bpy.data.materials.new(o.name); m.diffuse_color = (*COLRES[o.name[5:]], 1); o.data.materials.append(m)
sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'MATERIAL'
sc.render.resolution_x = sc.render.resolution_y = 400
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = 1.25
for nombre, ang in (('frente', 0), ('perfil', 90), ('espalda', 180)):
    r = math.radians(ang); cam.location = (3 * math.sin(r), -3 * math.cos(r), 0.5); cam.rotation_euler = (math.radians(90), 0, r)
    sc.render.filepath = FOT + '_' + nombre + '.png'; bpy.ops.render.render(write_still=True)
