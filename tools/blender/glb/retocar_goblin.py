"""Retoque de color del Goblin 3D (despues de cortar_bipedo.py; se puede repetir, parte siempre de cortar).

    blender -b -P tools/blender/glb/retocar_goblin.py -- piezas.blend dibujo.png fotos_prefijo

El color por proyeccion del dibujo de frente solo vale para las caras que MIRAN al frente: la espalda y los lados
salian con el dibujo en espejo (manchas verdes en la tunica, gris en la piel). Aqui:
  - caras de frente: se quedan como estan, salvo los OJOS, que se toman del dibujo original (amarillo y pupila negra);
  - caras de lado y de espalda: color por zona (casco, piel, tunica, cinturon, correa, hoja de la espada).
"""
import bpy, sys, math
import numpy as np

a = sys.argv[sys.argv.index('--') + 1:]
BLEND, DIB, FOT = a[0], a[1], a[2]
bpy.ops.wm.open_mainfile(filepath=BLEND)

def lin(r, g, b):
    c = np.array([r, g, b]) / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

PIEL, PIEL_OSC = lin(96, 196, 84), lin(70, 150, 62)
CASCO, CASCO_OSC = lin(118, 128, 136), lin(84, 92, 100)
TUNICA, CUERO = lin(140, 76, 44), lin(88, 40, 20)
HOJA, MANGO = lin(176, 182, 188), lin(110, 62, 32)
OJO, NEGRO = lin(240, 226, 24), lin(12, 16, 10)

# Dibujo original (sin filtrar: el de la paleta perdio los ojos)
img = bpy.data.images.load(DIB); W, H = img.size
px = np.array(img.pixels[:]).reshape(H, W, 4)   # fila 0 = abajo
blanco = px[:, :, :3].min(2) > 0.92
ys, xs = np.where(~blanco & (px[:, :, 3] > 0.5))
ix0, ix1, iy0, iy1 = xs.min(), xs.max(), ys.min(), ys.max()
amarillo = (px[:, :, 0] > 0.78) & (px[:, :, 1] > 0.74) & (px[:, :, 2] < 0.35)
oy, ox = np.where(amarillo)
# Caja de los ojos en el dibujo (con margen) para no tomar como pupila cualquier contorno negro.
ojo_caja = (ox.min() - 12, ox.max() + 12, oy.min() - 6, oy.max() + 10)

objs = [o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith('gobn_')]
P_all = np.vstack([np.array([o.matrix_world @ v.co for v in o.data.vertices]) for o in objs])
mn, mx = P_all.min(0), P_all.max(0)

def al_dibujo(p):
    u = (p[0] - mn[0]) / (mx[0] - mn[0]); w = (p[2] - mn[2]) / (mx[2] - mn[2])
    return int(round(ix0 + u * (ix1 - ix0))), int(round(iy0 + w * (iy1 - iy0)))

def dseg2(x, z, a, b):
    a = np.array(a); b = np.array(b); p = np.array([x, z]); ab = b - a
    t = np.clip((p - a) @ ab / (ab @ ab), 0, 1); return np.linalg.norm(p - (a + t * ab))

cambios = {}
for o in objs:
    parte = o.name[5:]; me = o.data
    fa = me.attributes['fcol']; fc = np.zeros(len(me.polygons) * 4); fa.data.foreach_get('color', fc); fc = fc.reshape(-1, 4)
    n_ojo = n_reg = 0
    for f in me.polygons:
        c = o.matrix_world @ f.center; n = f.normal
        x, y, z = c
        frente = n.y < -0.45
        if frente:
            if parte == 'cabeza' and 0.6 < z < 0.78:
                # ojos: muestras en el centro y en los vertices
                pts = [c] + [o.matrix_world @ me.vertices[v].co for v in f.vertices]
                am = ne = 0
                for p in pts:
                    i, j = al_dibujo(p)
                    if not (ojo_caja[0] <= i <= ojo_caja[1] and ojo_caja[2] <= j <= ojo_caja[3]): continue
                    if amarillo[j, i]: am += 1
                    elif px[j, i, :3].sum() < 0.35: ne += 1
                if am >= 2: fc[f.index, :3] = OJO; n_ojo += 1
                elif ne >= 3 and am == 0 and z > 0.64: fc[f.index, :3] = NEGRO; n_ojo += 1
            # Frente: el dibujo vale, pero el borde blanco y el contorno dejaron motas (verde en la tunica, gris en la piel).
            r_, g_, b_ = fc[f.index, :3]; verde = g_ > 1.4 * r_ and g_ > 1.2 * b_; gris = max(r_, g_, b_) - min(r_, g_, b_) < 0.06 * max(1e-3, max(r_, g_, b_)) * 4
            if parte == 'cuerpo':
                cuello = z > 0.45 and abs(x) < 0.1
                hebilla = (abs(z - 0.29) < 0.04 and abs(x) < 0.07) or (abs(z - 0.4) < 0.035 and -0.03 < x < 0.07)
                if verde and not cuello: fc[f.index, :3] = TUNICA; n_reg += 1
                elif gris and not hebilla and not cuello: fc[f.index, :3] = TUNICA; n_reg += 1
            elif parte.startswith('pierna') or parte == 'brazoI' or (parte == 'brazoD' and not (y < -0.12 and z > 0.3) and z < 0.42):
                if gris and z < 0.5: fc[f.index, :3] = PIEL; n_reg += 1
            continue
        n_reg += 1
        if parte == 'cabeza':
            if z >= 0.57 and abs(x) <= 0.23:
                col = CASCO_OSC if (abs(x) < 0.028 and n.y > 0.3 and z > 0.62) or (0.57 <= z < 0.6) else CASCO
            else:
                col = PIEL
        elif parte == 'cuerpo':
            if z > 0.5 and abs(x) < 0.12: col = PIEL
            elif abs(z - 0.29) < 0.03: col = CUERO
            elif n.y > 0 and dseg2(x, z, (0.16, 0.47), (-0.18, 0.3)) < 0.024: col = CUERO
            else: col = TUNICA
        elif parte == 'brazoD' and y < -0.12 and z > 0.3:
            col = HOJA if z > 0.4 else MANGO
        else:
            col = PIEL if n.z > -0.3 else PIEL_OSC
        fc[f.index, :3] = col
    fa.data.foreach_set('color', fc.astype(np.float32).ravel())
    cambios[parte] = (n_ojo, n_reg)
print('RETOQUE', cambios)
bpy.ops.wm.save_mainfile()

# Fotos de control con el color de las caras (pasado a esquinas para Workbench)
sc = bpy.context.scene
for o in objs:
    me = o.data; fc = np.zeros(len(me.polygons) * 4); me.attributes['fcol'].data.foreach_get('color', fc); fc = fc.reshape(-1, 4)
    ca = me.color_attributes.new('vista', 'FLOAT_COLOR', 'CORNER')
    for f in me.polygons:
        for li in f.loop_indices: ca.data[li].color = fc[f.index]
    me.color_attributes.active_color = ca
sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'VERTEX'
sc.render.resolution_x = sc.render.resolution_y = 512
sc.world = bpy.data.worlds.new('w'); sc.world.color = (0.25, 0.35, 0.28)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = 1.25
for nombre, ang in (('frente', 0), ('perfil', 90), ('espalda', 180), ('tres_cuartos', 35)):
    r = math.radians(ang); cam.location = (3 * math.sin(r), -3 * math.cos(r), 0.5); cam.rotation_euler = (math.radians(90), 0, r)
    sc.render.filepath = FOT + '_' + nombre + '.png'; bpy.ops.render.render(write_still=True)
