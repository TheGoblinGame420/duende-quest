"""Prepara un modelo 3D hecho por IA (forma sin color, p. ej. Hunyuan3D) para Duende Quest.

    blender -b -P tools/blender/glb/preparar_glb.py -- entrada.glb dibujo.png salida_prefijo [triangulos]

1. Importa la forma, la pone de pie (Z arriba), mirando a -Y, con los pies en 0 y 1 m de alto.
2. La reduce a ~N triangulos (Decimate) para que corra en celular.
3. La pinta con el dibujo: proyeccion de frente (x, z -> pixel), la espalda con el mismo dibujo algo mas oscuro.
4. Guarda <prefijo>.glb (colores por vertice) y <prefijo>_vistas.png (frente, perfil, espalda, 3/4).
"""
import bpy, bmesh, sys, os, math
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:]
ENT, DIB, SAL = args[0], args[1], args[2]
TRIS = int(args[3]) if len(args) > 3 else 3000

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=ENT)
mallas = [o for o in bpy.context.scene.objects if o.type == 'MESH']
bpy.ops.object.select_all(action='DESELECT')
for o in mallas: o.select_set(True)
bpy.context.view_layer.objects.active = mallas[0]
if len(mallas) > 1: bpy.ops.object.join()
ob = bpy.context.view_layer.objects.active
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# Medidas: 1 m de alto, centrado en x/y, pies en z=0.
def caja(o):
    vs = [o.matrix_world @ v.co for v in o.data.vertices]
    return Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs))), Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs)))
mn, mx = caja(ob)
alto = mx.z - mn.z
for v in ob.data.vertices:
    v.co = Vector(((v.co.x - (mn.x + mx.x) / 2) / alto, (v.co.y - (mn.y + mx.y) / 2) / alto, (v.co.z - mn.z) / alto))

# Reducir
n0 = len(ob.data.polygons)
mod = ob.modifiers.new('reducir', 'DECIMATE'); mod.ratio = min(1.0, TRIS / max(1, n0))
bpy.ops.object.modifier_apply(modifier=mod.name)
bpy.ops.object.shade_flat()
print('triangulos', n0, '->', len(ob.data.polygons))

# Pintar desde el dibujo
img = bpy.data.images.load(DIB)
W, H = img.size; px = list(img.pixels)
def pix(x, y):
    x = min(W - 1, max(0, int(x))); y = min(H - 1, max(0, int(y))); i = (y * W + x) * 4
    return px[i:i + 4]
# Caja del personaje en el dibujo (lo que no es blanco)
xs, ys = [], []
for y in range(0, H, 4):
    for x in range(0, W, 4):
        r, g, b, a = pix(x, y)
        if a > 0.5 and min(r, g, b) < 0.92: xs.append(x); ys.append(y)
ix0, ix1, iy0, iy1 = min(xs), max(xs), min(ys), max(ys)   # y de Blender: 0 abajo
mn, mx = caja(ob)
me = ob.data
col = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
for poly in me.polygons:
    atras = poly.normal.y > 0.25          # mira hacia +Y = espalda
    # Un color por cara (estilo low-poly del juego): se toma en el centro de la cara.
    v = poly.center
    u = (v.x - mn.x) / (mx.x - mn.x); w = (v.z - mn.z) / (mx.z - mn.z)
    for li in poly.loop_indices:
        x = ix0 + ((1 - u) if atras else u) * (ix1 - ix0); y = iy0 + w * (iy1 - iy0)   # la espalda: el dibujo en espejo
        r, g, b, a = pix(x, y)
        # Si cae en blanco (borde), busca el pixel de color mas cercano hacia el centro
        k = 0
        while min(r, g, b) > 0.92 and k < 12:
            k += 1; x += (W / 2 - x) * 0.04; y += (iy0 + (iy1 - iy0) * 0.5 - y) * 0.04; r, g, b, a = pix(x, y)
        f = 0.82 if atras else 1.0
        col.data[li].color = (r * f, g * f, b * f, 1)
# Suavizado por mayoria: una cara de color distinto a casi todas sus vecinas toma el de ellas (quita las motas).
from collections import Counter
vecinas = [[] for _ in me.polygons]
por_arista = {}
for p in me.polygons:
    for k in p.edge_keys: por_arista.setdefault(k, []).append(p.index)
for caras in por_arista.values():
    for i in caras:
        for j in caras:
            if i != j: vecinas[i].append(j)
cc = [tuple(round(c, 3) for c in col.data[me.polygons[i].loop_indices[0]].color) for i in range(len(me.polygons))]
for _ in range(3):
    nuevo = cc[:]
    for i, vs in enumerate(vecinas):
        if not vs: continue
        c, n = Counter(cc[j] for j in vs).most_common(1)[0]
        if c != cc[i] and n >= max(2, len(vs) * 0.6): nuevo[i] = c
    cc = nuevo
for i, p in enumerate(me.polygons):
    for li in p.loop_indices: col.data[li].color = cc[i]
me.color_attributes.active_color = col

bpy.ops.export_scene.gltf(filepath=SAL + '.glb', export_format='GLB', use_selection=False, export_vertex_color='ACTIVE', export_materials='NONE', export_yup=True)

# Fotos de control (Workbench, color por vertice)
sc = bpy.context.scene
sc.render.engine = 'BLENDER_WORKBENCH'
sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'VERTEX'
sc.render.resolution_x = sc.render.resolution_y = 512
sc.render.film_transparent = False
sc.world = bpy.data.worlds.new('w'); sc.world.color = (0.25, 0.35, 0.28)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = 1.25
fotos = []
for nombre, ang in (('frente', 0), ('perfil', 90), ('espalda', 180), ('tres_cuartos', 35)):
    a = math.radians(ang)
    cam.location = (3 * math.sin(a), -3 * math.cos(a), 0.5)
    cam.rotation_euler = (math.radians(90), 0, a)
    f = SAL + '_' + nombre + '.png'; sc.render.filepath = f
    bpy.ops.render.render(write_still=True); fotos.append(f)
print('FOTOS', ';'.join(fotos))
