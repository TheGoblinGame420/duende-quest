"""Corta un personaje bipedo (salida de preparar_glb.py) en piezas para el rig de pivotes del 3D.

    blender -b -P tools/blender/glb/cortar_bipedo.py -- entrada.glb salida.blend fotos_prefijo [hoja]

Piezas: cuerpo, cabeza, brazoD (x-, con el arma), brazoI (x+), piernaD (x-), piernaI (x+).
Cada pieza queda con su ORIGEN en el pivote (cadera, cuello, hombro) y un color por cara en el atributo
'fcol' (FACE). Los pivotes van en las propiedades de cada objeto ('piv', coordenadas de Blender).
Los cortes se deciden por cercania a huesos (segmentos) con radio propio: cada personaje tiene su CFG.
"""
import bpy, bmesh, sys, math
import numpy as np
from mathutils import Vector

a = sys.argv[sys.argv.index('--') + 1:]
ENT, SAL, FOT = a[0], a[1], a[2]
NOMBRE = a[3] if len(a) > 3 else 'goblin_normal'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=ENT)
ob = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
ob.data.transform(ob.matrix_world); ob.matrix_world.identity()
me = ob.data
# Configuracion por personaje (coordenadas de Blender del *_listo.glb, ANTES de centrar):
#   dy: cuanto se corre en y para que el tronco quede en y = 0;  huesos: (pieza, a, b, radio) por cercania;
#   cabeza_z / pies_z: cortes de altura;  armas: (pieza, a, b, radio) que ganan a todo (lanza, espada);
#   cajas: (pieza, condicion(x, y, z)) que ganan a los huesos;  piv: pivote de cada pieza.
CFG = {
    'goblin_normal': dict(
        dy=0.1, cabeza_z=0.52, pies_z=0.13,
        huesos=[('cuerpo', (0, 0.1, 0.14), (0, 0.1, 0.50), 0.17),
                ('brazoD', (-0.21, 0.1, 0.46), (-0.29, 0.06, 0.27), 0.1),
                ('brazoI', (0.21, 0.1, 0.46), (0.29, 0.1, 0.24), 0.1)],
        armas=[], cajas=[('brazoD', lambda x, y, z: (x < -0.2) & (y < 0.0) & (z > 0.28))],
        piv={'cuerpo': (0, 0.1, 0.2), 'cabeza': (0, 0.1, 0.5), 'brazoD': (-0.2, 0.1, 0.46), 'brazoI': (0.2, 0.1, 0.46),
             'piernaD': (-0.12, 0.1, 0.2), 'piernaI': (0.12, 0.1, 0.2)}),
    'goblin_guard': dict(
        dy=0.08, cabeza_z=0.56, pies_z=0.17,
        huesos=[('cuerpo', (0, 0.08, 0.16), (0, 0.08, 0.54), 0.17),
                ('brazoD', (-0.21, 0.08, 0.5), (-0.27, 0.02, 0.32), 0.1),
                ('brazoI', (0.21, 0.08, 0.5), (0.29, 0.05, 0.3), 0.1)],
        armas=[('brazoD', (-0.18, 0.11, 0.0), (-0.415, -0.30, 0.99), 0.045), ('brazoD', (-0.30, -0.10, 0.5), (-0.415, -0.30, 0.99), 0.075)],
        cajas=[('brazoI', lambda x, y, z: (x > 0.23) & (z > 0.1) & (z < 0.52)),
               ('brazoI', lambda x, y, z: (x > 0.16) & (y < -0.06) & (z > 0.12) & (z < 0.48))],
        piv={'cuerpo': (0, 0.08, 0.2), 'cabeza': (0, 0.08, 0.55), 'brazoD': (-0.2, 0.08, 0.5), 'brazoI': (0.2, 0.08, 0.5),
             'piernaD': (-0.11, 0.08, 0.2), 'piernaI': (0.11, 0.08, 0.2)}),
    'goblin_mage': dict(   # mago de túnica: los pies solo asoman por delante; la barba va con la cabeza
        dy=0.03, cabeza_z=0.56, pies_z=-1,
        huesos=[('cuerpo', (0, 0.03, 0.05), (0, 0.03, 0.54), 0.2),
                ('brazoD', (-0.18, 0.03, 0.5), (-0.27, -0.12, 0.37), 0.09),
                ('brazoI', (0.18, 0.03, 0.5), (0.26, 0.0, 0.33), 0.09)],
        armas=[('brazoD', (-0.245, -0.16, 0.0), (-0.25, -0.2, 0.5), 0.045), ('brazoD', (-0.25, -0.2, 0.5), (-0.31, -0.3, 0.9), 0.05),
               ('brazoD', (-0.31, -0.3, 0.82), (-0.31, -0.3, 0.84), 0.1)],
        cajas=[('cabeza', lambda x, y, z: (z > 0.33) & (np.abs(x) < 0.15) & (y < -0.06)),
               ('brazoD', lambda x, y, z: (x < -0.235) & (y < -0.14) & (z > 0.45)),
               ('brazoI', lambda x, y, z: (x > 0.22) & (z > 0.08) & (z < 0.56)),
               ('piernaD', lambda x, y, z: (z < 0.07) & (y < -0.06) & (x < 0) & (x > -0.21)),
               ('piernaI', lambda x, y, z: (z < 0.07) & (y < -0.06) & (x >= 0) & (x < 0.21))],
        piv={'cuerpo': (0, 0.03, 0.15), 'cabeza': (0, 0.03, 0.55), 'brazoD': (-0.18, 0.03, 0.5), 'brazoI': (0.18, 0.03, 0.5),
             'piernaD': (-0.1, 0.03, 0.15), 'piernaI': (0.1, 0.03, 0.15)}),
    # ── Tanda 2 (7-dic-2026). armas con puntos de 2 valores (x, z) = distancia solo de frente (palos y hojas finas) ──
    'esqueleto': dict(   # agachado, espada en la derecha y escudo redondo en la izquierda
        dy=0.05, cabeza_z=0.64, pies_z=0.1,
        huesos=[('cuerpo', (-0.03, 0.05, 0.33), (-0.05, 0.05, 0.62), 0.14),
                ('brazoD', (-0.14, 0.03, 0.6), (-0.3, 0.0, 0.45), 0.09),
                ('brazoI', (0.1, 0.05, 0.6), (0.2, 0.05, 0.45), 0.09),
                ('piernaD', (-0.08, 0.05, 0.32), (-0.17, 0.03, 0.05), 0.09),
                ('piernaI', (0.05, 0.05, 0.32), (0.13, 0.0, 0.05), 0.09)],
        armas=[('brazoD', (-0.33, 0.4), (-0.47, 0.76), 0.06)],
        cajas=[('brazoI', lambda x, y, z: (x > 0.04) & (y < 0.0) & (z > 0.28)),
               ('brazoD', lambda x, y, z: (x < -0.3) & (z > 0.3) & (z < 0.8))],
        piv={'cuerpo': (-0.03, 0.05, 0.33), 'cabeza': (-0.08, 0.05, 0.63), 'brazoD': (-0.14, 0.03, 0.6), 'brazoI': (0.1, 0.05, 0.6),
             'piernaD': (-0.08, 0.05, 0.32), 'piernaI': (0.05, 0.05, 0.32)}),
    'goblin_samurai': dict(   # katana a dos manos hacia la derecha, saya en la cintura
        dy=0.0, cabeza_z=0.6, pies_z=0.1,
        huesos=[('cuerpo', (0, 0, 0.28), (0, 0, 0.6), 0.16),
                ('brazoD', (-0.15, 0, 0.6), (-0.1, -0.05, 0.42), 0.09),
                ('brazoI', (0.14, 0, 0.6), (0.05, -0.08, 0.42), 0.09),
                ('piernaD', (-0.07, 0, 0.3), (-0.2, 0, 0.03), 0.1),
                ('piernaI', (0.07, 0, 0.3), (0.25, 0, 0.03), 0.1)],
        armas=[('brazoD', (-0.1, 0.43), (-0.46, 0.52), 0.04), ('cuerpo', (0.0, 0.37), (0.43, 0.26), 0.03)],
        cajas=[('brazoD', lambda x, y, z: (x < -0.12) & (z > 0.45) & (z < 0.74)),
               ('brazoI', lambda x, y, z: (x > 0.14) & (z > 0.45) & (z < 0.74))],
        piv={'cuerpo': (0, 0, 0.3), 'cabeza': (0, 0, 0.6), 'brazoD': (-0.15, 0, 0.6), 'brazoI': (0.14, 0, 0.6),
             'piernaD': (-0.07, 0, 0.3), 'piernaI': (0.07, 0, 0.3)}),
    'goblin_assassin': dict(   # agachado con dos dagas
        dy=0.05, cabeza_z=0.74, pies_z=0.08,
        huesos=[('cuerpo', (0, 0.05, 0.42), (0, 0.05, 0.72), 0.15),
                ('brazoD', (-0.15, 0.05, 0.68), (-0.26, 0.0, 0.58), 0.08), ('brazoD', (-0.26, 0.0, 0.58), (-0.28, -0.05, 0.48), 0.08),
                ('brazoI', (0.15, 0.05, 0.68), (0.27, 0.0, 0.6), 0.08), ('brazoI', (0.27, 0.0, 0.6), (0.2, -0.05, 0.45), 0.08),
                ('piernaD', (-0.08, 0.05, 0.4), (-0.22, 0.05, 0.25), 0.1), ('piernaD', (-0.22, 0.05, 0.25), (-0.18, 0.05, 0.04), 0.1),
                ('piernaI', (0.08, 0.05, 0.4), (0.27, 0.05, 0.25), 0.1), ('piernaI', (0.27, 0.05, 0.25), (0.42, 0.05, 0.04), 0.1)],
        armas=[('brazoD', (-0.28, 0.48), (-0.52, 0.36), 0.05)],
        cajas=[('cuerpo', lambda x, y, z: (np.abs(x - 0.03) < 0.1) & (z > 0.12) & (z < 0.45) & (y < 0.0))],
        piv={'cuerpo': (0, 0.05, 0.42), 'cabeza': (0, 0.05, 0.73), 'brazoD': (-0.15, 0.05, 0.68), 'brazoI': (0.15, 0.05, 0.68),
             'piernaD': (-0.08, 0.05, 0.4), 'piernaI': (0.08, 0.05, 0.4)}),
    'goblin_knight': dict(   # maza en la derecha, escudo grande en la izquierda
        dy=0.05, cabeza_z=0.79, pies_z=0.12,
        huesos=[('cuerpo', (0, 0.05, 0.35), (0, 0.05, 0.76), 0.2),
                ('brazoD', (-0.2, 0.05, 0.75), (-0.35, 0.05, 0.55), 0.12), ('brazoD', (-0.35, 0.05, 0.55), (-0.3, 0.0, 0.45), 0.1),
                ('brazoI', (0.2, 0.05, 0.75), (0.3, 0.05, 0.5), 0.12),
                ('piernaD', (-0.12, 0.05, 0.35), (-0.2, 0.05, 0.04), 0.12),
                ('piernaI', (0.12, 0.05, 0.35), (0.2, 0.05, 0.04), 0.12)],
        armas=[],
        cajas=[('brazoD', lambda x, y, z: (x < -0.14) & (z > 0.62) & (z < 0.91)),   # hombreras (las orejas quedan arriba)
               ('brazoI', lambda x, y, z: (x > 0.14) & (z > 0.62) & (z < 0.91)),
               ('brazoD', lambda x, y, z: (x < -0.38) & (z < 0.56) & (z > 0.25)),
               ('brazoI', lambda x, y, z: (x > 0.15) & (y < -0.02) & (z > 0.22) & (z < 0.9))],
        piv={'cuerpo': (0, 0.05, 0.38), 'cabeza': (0, 0.05, 0.8), 'brazoD': (-0.2, 0.05, 0.75), 'brazoI': (0.2, 0.05, 0.75),
             'piernaD': (-0.12, 0.05, 0.38), 'piernaI': (0.12, 0.05, 0.38)}),
    'goblin_peasant': dict(   # horca en la derecha, sombrero de paja
        dy=-0.05, cabeza_z=0.6, pies_z=0.1,
        huesos=[('cuerpo', (0, -0.05, 0.2), (0, -0.05, 0.58), 0.17),
                ('brazoD', (-0.12, -0.05, 0.5), (-0.24, -0.05, 0.33), 0.09),
                ('brazoI', (0.12, -0.05, 0.5), (0.25, -0.05, 0.3), 0.09),
                ('piernaD', (-0.07, -0.05, 0.22), (-0.1, -0.05, 0.03), 0.09),
                ('piernaI', (0.07, -0.05, 0.22), (0.12, -0.05, 0.03), 0.09)],
        armas=[('brazoD', (-0.31, 0.62), (-0.16, 0.02), 0.035)],
        cajas=[('brazoD', lambda x, y, z: (x < -0.29) & (z < 0.8) & (z > 0.3))],
        piv={'cuerpo': (0, -0.05, 0.22), 'cabeza': (0, -0.05, 0.6), 'brazoD': (-0.13, -0.05, 0.5), 'brazoI': (0.13, -0.05, 0.5),
             'piernaD': (-0.07, -0.05, 0.22), 'piernaI': (0.07, -0.05, 0.22)}),
    'hechicero': dict(   # capucha y capa; bastón con calavera y llama verde en la derecha
        dy=0.05, cabeza_z=0.6, pies_z=0.06,
        huesos=[('cuerpo', (0.02, 0.05, 0.05), (0.02, 0.05, 0.58), 0.25),
                ('brazoD', (-0.12, 0.0, 0.6), (-0.27, -0.15, 0.47), 0.09),
                ('brazoI', (0.15, 0.05, 0.6), (0.22, 0.0, 0.32), 0.09)],
        armas=[('brazoD', (-0.29, 0.0), (-0.3, 0.66), 0.035)],
        cajas=[('cuerpo', lambda x, y, z: (z > 0.6) & (z < 0.7) & (np.abs(x - 0.02) > 0.15)),
               ('brazoD', lambda x, y, z: (x < -0.15) & (z > 0.6))],
        piv={'cuerpo': (0.02, 0.05, 0.12), 'cabeza': (0.03, 0.05, 0.6), 'brazoD': (-0.12, 0.05, 0.6), 'brazoI': (0.15, 0.05, 0.6),
             'piernaD': (-0.08, 0.05, 0.12), 'piernaI': (0.08, 0.05, 0.12)}),
    'goblin_lord': dict(   # corona, capa de piel y bastón con calavera en la derecha
        dy=0.05, cabeza_z=0.72, pies_z=0.08,
        huesos=[('cuerpo', (0, 0.05, 0.2), (0, 0.05, 0.7), 0.22),
                ('brazoD', (-0.18, 0.05, 0.68), (-0.28, -0.05, 0.5), 0.1),
                ('brazoI', (0.18, 0.05, 0.68), (0.27, 0.0, 0.45), 0.1),
                ('piernaD', (-0.08, 0.05, 0.3), (-0.12, 0.05, 0.04), 0.08),
                ('piernaI', (0.08, 0.05, 0.3), (0.14, 0.05, 0.04), 0.08)],
        armas=[('brazoD', (-0.27, 0.03), (-0.27, 0.78), 0.035)],
        cajas=[('cuerpo', lambda x, y, z: (np.abs(x) > 0.14) & (z > 0.72) & (z < 0.85)),   # cuello de piel
               ('brazoD', lambda x, y, z: (x < -0.17) & (z > 0.72))],
        piv={'cuerpo': (0, 0.05, 0.3), 'cabeza': (0, 0.05, 0.7), 'brazoD': (-0.18, 0.05, 0.68), 'brazoI': (0.18, 0.05, 0.68),
             'piernaD': (-0.08, 0.05, 0.3), 'piernaI': (0.08, 0.05, 0.3)}),
}
cfg = CFG[NOMBRE]
PREFIJOS = {'goblin_normal': 'gobn', 'goblin_guard': 'gobg', 'goblin_mage': 'gobm', 'esqueleto': 'esq', 'goblin_samurai': 'gobs',
            'goblin_assassin': 'goba', 'goblin_knight': 'gobk', 'goblin_peasant': 'gobp', 'hechicero': 'hech', 'goblin_lord': 'gobl'}
PREF = PREFIJOS[NOMBRE]
HUESOS, PIV = cfg['huesos'], cfg['piv']

def dseg(p, a, b):
    if len(a) == 2: p = p[:, [0, 2]]   # (x, z): solo de frente
    a = np.array(a); b = np.array(b); ab = b - a
    t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(p - (a + t[:, None] * ab), axis=1)

n = len(me.polygons)
C = np.zeros(n * 3); me.polygons.foreach_get('center', C); C = C.reshape(-1, 3)
D = np.stack([dseg(C, h[1], h[2]) / h[3] for h in HUESOS], 1)
parte = np.array([HUESOS[i][0] for i in D.argmin(1)], dtype=object)
x, y, z = C[:, 0], C[:, 1], C[:, 2]
if cfg['cabeza_z'] is not None: parte[z > cfg['cabeza_z']] = 'cabeza'
for pz, cond in cfg['cajas']: parte[cond(x, y, z)] = pz
pies = z < cfg['pies_z']
parte[pies & (x < 0)] = 'piernaD'; parte[pies & (x >= 0)] = 'piernaI'
for pz, a_, b_, r_ in cfg['armas']:
    d = dseg(C, a_, b_); parte[(d < r_) & ~(pies & (d > 0.035))] = pz   # en los pies, solo lo pegado al palo
# Hebras: caras larguisimas y finisimas que la IA tiende entre dos partes (la linea que cruzaba la maza del caballero,
# la que unia el baston del hechicero con el pecho). Ninguna pieza de verdad tiene caras asi: se descartan.
for pl in me.polygons:
    v = [me.vertices[i].co for i in pl.vertices]
    L = max((v[k] - v[(k + 1) % len(v)]).length for k in range(len(v)))
    if L > 0.5 and pl.area / (L * L) < 0.04: parte[pl.index] = 'hebra'
print('HEBRAS', int((parte == 'hebra').sum()))
# Centrar el tronco en y
me.transform(__import__('mathutils').Matrix.Translation((0, -cfg['dy'], 0)))
PIV = {k: (v[0], v[1] - cfg['dy'], v[2]) for k, v in PIV.items()}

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
    m2 = bpy.data.meshes.new(PREF + '_' + nom); bm.to_mesh(m2); bm.free()
    fa = m2.attributes.new('fcol', 'FLOAT_COLOR', 'FACE')
    fa.data.foreach_set('color', fc[idx].astype(np.float32).ravel())
    pv = Vector(PIV[nom]); m2.transform(__import__('mathutils').Matrix.Translation(-pv))
    o = bpy.data.objects.new(PREF + '_' + nom, m2); bpy.context.scene.collection.objects.link(o)
    o.location = pv; o['piv'] = list(PIV[nom])
    salida.append(o)
    print('PIEZA', nom, len(idx), 'caras')
bpy.data.objects.remove(ob)
bpy.ops.wm.save_as_mainfile(filepath=SAL)

# Foto de control: cada pieza de un color
sc = bpy.context.scene
for o in salida:
    m = bpy.data.materials.new(o.name); m.diffuse_color = (*COLRES[o.name.split('_', 1)[1]], 1); o.data.materials.append(m)
sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'MATERIAL'
sc.render.resolution_x = sc.render.resolution_y = 400
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = 1.25
for nombre, ang in (('frente', 0), ('perfil', 90), ('espalda', 180)):
    r = math.radians(ang); cam.location = (3 * math.sin(r), -3 * math.cos(r), 0.5); cam.rotation_euler = (math.radians(90), 0, r)
    sc.render.filepath = FOT + '_' + nombre + '.png'; bpy.ops.render.render(write_still=True)
