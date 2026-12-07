# ═══════════════════════════════════════════════════════
# DUENDE QUEST — familia «personajes»: personajes hechos desde el arte del dueño (imagen → forma 3D → piezas)
#
# Flujo (ver tools/blender/glb/):
#   1. Forma 3D desde la imagen (Hunyuan3D 2.1, solo forma) → promo/3d/<x>_forma.glb
#   2. preparar_glb.py: de pie, 1 m, ~4000 triángulos y un color por cara sacado del dibujo → <x>_listo.glb
#   3. cortar_bipedo.py (+ retocar_personaje.py: ojos y espalda): piezas del rig (cuerpo, cabeza, brazos, piernas) con el origen en su pivote
#      → tools/blender/fuentes/<hoja>.blend (atributo de cara 'fcol')
#   4. Aquí: cada pieza es un modelo `bes_<pref>_<pieza>` del paquete dq_personajes; mundo/js/bestias.js arma el rig.
# Estilo: low-poly con un color plano por cara (como el dibujo), sin tinte (marca 'liso').
# Los niveles 1 y 2 se reducen sobre la malla soldada y luego se vuelven a separar las caras (lods='propio'):
# reducir caras sueltas abriría huecos.
# ═══════════════════════════════════════════════════════
import os
import bpy, bmesh
import numpy as np
from dq_lib import *
from dq_lib import _attr

AQUI = os.path.dirname(os.path.abspath(__file__))
FUENTES = os.path.join(os.path.dirname(AQUI), 'fuentes')
PERSONAJE = dict(ao=0.45, ao_dist=0.3, suelo=False, lods='propio')


def pieza_de(archivo, nombre, lod, tris):
    """Carga una pieza de fuentes/<archivo>.blend, la reduce para el nivel y deja un color plano por cara en 'col'."""
    ruta = os.path.join(FUENTES, archivo + '.blend')
    with bpy.data.libraries.load(ruta, link=False) as (src, dst):
        dst.objects = [nombre]
    o = dst.objects[0]
    bpy.context.scene.collection.objects.link(o)
    o.location = (0, 0, 0)   # el origen ya es el pivote: la pieza se exporta relativa a él
    o.data.materials.clear(); o.data.materials.append(bpy.data.materials.get('dq_liso') or bpy.data.materials.new('dq_liso'))
    n = len(o.data.polygons)
    if lod > 0 or n > tris[0]:   # la tanda 2 tambien se reduce de cerca
        m = o.modifiers.new('dec', 'DECIMATE'); m.ratio = max(0.02, tris[lod] / max(1, n) * 0.98)
        aplicar(o)
    me = o.data
    nf = len(me.polygons)
    if 'emis' in me.attributes:   # caras que brillan (orbe del mago...): marca 'emisivo'
        em = np.zeros(nf, dtype=np.int32); me.attributes['emis'].data.foreach_get('value', em)
        if em.any():
            me.materials.append(bpy.data.materials.get('dq_emisivo') or bpy.data.materials.new('dq_emisivo'))
            me.polygons.foreach_set('material_index', em.astype(np.int32)); me.update()
    fc = np.ones(nf * 4, dtype=np.float32)
    if 'fcol' in me.attributes: me.attributes['fcol'].data.foreach_get('color', fc)
    fc = fc.reshape(-1, 4)
    # Separar las caras: cada una con sus propios vértices (color plano).
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.split_edges(bm, edges=bm.edges[:])
    bm.to_mesh(me); bm.free(); me.update()
    C = np.ones((len(me.vertices), 3))
    for p in me.polygons:
        for vi in p.vertices: C[vi] = fc[p.index, :3]
    poner_color(o, C)
    _attr(me, 'viento', 'FLOAT', 0.0)
    me.shade_flat()
    o['dq_afilado'] = 1
    return o


def registrar(archivo, pref, piezas):
    for pz, tris in piezas.items():
        def fn(lod, pz=pz, tris=tris): return pieza_de(archivo, '%s_%s' % (pref, pz), lod, tris)
        modelo('bes_%s_%s' % (pref, pz), tris=tris, **PERSONAJE)(fn)


# ═══════════ GOBLIN (goblin_normal) — arte del dueño, forma con Hunyuan3D 2.1 ═══════════
# Pivotes (juego, relativos al padre; bestias.js): piernas (±0.12, 0.2, 0) en la raíz; cuerpo (0, 0.2, 0) en la raíz;
# brazos (±0.2, 0.26, 0) y cabeza (0, 0.3, 0) en el cuerpo. Brazo derecho (x−) con la espada.
registrar('goblin_normal', 'gobn', {
    'cuerpo': (1200, 520, 200),
    'cabeza': (1700, 700, 260),
    'brazoD': (470, 200, 80),
    'brazoI': (350, 150, 60),
    'piernaD': (180, 90, 40),
    'piernaI': (180, 90, 40),
})


# ═══════════ GOBLIN GUARDIA (goblin_guard) — caz_guardia de Venice, forma con Hunyuan3D 2.1 ═══════════
# Pivotes (juego): piernas (±0.11, 0.2, 0) y cuerpo (0, 0.2, 0) en la raíz; brazos (±0.2, 0.3, 0) y cabeza (0, 0.35, 0)
# en el cuerpo. Brazo derecho (x−) con la lanza; el izquierdo (x+) con el escudo.
registrar('goblin_guard', 'gobg', {
    'cuerpo': (1100, 480, 190),
    'cabeza': (1300, 560, 220),
    'brazoD': (560, 240, 90),
    'brazoI': (630, 270, 100),
    'piernaD': (240, 110, 46),
    'piernaI': (240, 110, 46),
})


# ═══════════ GOBLIN MAGO (goblin_mage) — enemigo_mago de Venice ═══════════
# Pivotes (juego): piernas (±0.1, 0.15, 0) y cuerpo (0, 0.15, 0) en la raíz; brazos (±0.18, 0.35, 0) y cabeza (0, 0.4, 0)
# en el cuerpo. Brazo derecho (x−) con el bastón y el orbe (brilla); el izquierdo (x+) con el escudo.
registrar('goblin_mage', 'gobm', {
    'cuerpo': (1650, 700, 260),
    'cabeza': (1050, 460, 180),
    'brazoD': (700, 300, 110),
    'brazoI': (600, 260, 100),
    'piernaD': (50, 30, 16),
    'piernaI': (50, 30, 16),
})


# ═══════════ TANDA 2 (7-dic-2026): siete personajes con el modo automatico de retocar_personaje.py ═══════════
# Mas livianos que los tres primeros (~2400 triangulos de cerca): todos los paquetes se bajan al abrir el 3D.
# Pivotes: los de cortar_bipedo.py; bestias.js los usa con bipedoP(..., { piv }).
# Esqueleto (enemigo_esqueleto): agachado, espada en la derecha y escudo redondo en la izquierda; ojos que brillan
registrar('esqueleto', 'esq', {
    'cuerpo': (660, 270, 100),
    'cabeza': (510, 210, 80),
    'brazoD': (200, 80, 30),
    'brazoI': (620, 260, 100),
    'piernaD': (160, 70, 30),
    'piernaI': (250, 100, 40),
})
# Goblin Samurái (enemigo_samurai): katana a dos manos y saya en la cintura
registrar('goblin_samurai', 'gobs', {
    'cuerpo': (650, 270, 100),
    'cabeza': (690, 290, 110),
    'brazoD': (190, 80, 30),
    'brazoI': (370, 150, 60),
    'piernaD': (210, 90, 30),
    'piernaI': (300, 120, 50),
})
# Goblin Asesino (enemigo_asesino): agachado con dos dagas
registrar('goblin_assassin', 'goba', {
    'cuerpo': (840, 350, 130),
    'cabeza': (470, 190, 70),
    'brazoD': (100, 40, 20),
    'brazoI': (300, 120, 50),
    'piernaD': (140, 60, 20),
    'piernaI': (550, 230, 90),
})
# Goblin Caballero (enemigo_caballero): maza en la derecha y escudo grande en la izquierda
registrar('goblin_knight', 'gobk', {
    'cuerpo': (480, 200, 80),
    'cabeza': (290, 120, 50),
    'brazoD': (570, 240, 90),
    'brazoI': (630, 260, 100),
    'piernaD': (210, 90, 30),
    'piernaI': (220, 90, 30),
})
# Goblin Campesino (caz_campesino): horca y sombrero de paja
registrar('goblin_peasant', 'gobp', {
    'cuerpo': (380, 160, 60),
    'cabeza': (1360, 570, 220),
    'brazoD': (180, 80, 30),
    'brazoI': (290, 120, 50),
    'piernaD': (70, 30, 12),
    'piernaI': (110, 50, 20),
})
# Hechicero (caz_nigromante): capucha, capa y bastón con calavera y llama verde (brilla)
registrar('hechicero', 'hech', {
    'cuerpo': (1620, 670, 260),
    'cabeza': (270, 110, 40),
    'brazoD': (290, 120, 50),
    'brazoI': (60, 30, 12),
    'piernaD': (70, 30, 12),
    'piernaI': (80, 30, 12),
})
# Rey Goblin (jefe_rey_goblin): corona, capa de piel y bastón con calavera
registrar('goblin_lord', 'gobl', {
    'cuerpo': (1080, 450, 170),
    'cabeza': (460, 190, 70),
    'brazoD': (460, 190, 70),
    'brazoI': (160, 70, 30),
    'piernaD': (120, 50, 20),
    'piernaI': (120, 50, 20),
})
