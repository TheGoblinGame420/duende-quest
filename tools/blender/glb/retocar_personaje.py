"""Retoque de color de un personaje 3D (despues de cortar_bipedo.py; se puede repetir, parte siempre de cortar).

    blender -b -P tools/blender/glb/retocar_personaje.py -- piezas.blend dibujo.png fotos_prefijo [hoja]

Cada hoja (goblin_normal, goblin_guard) tiene sus zonas de color en `zona_<hoja>` y `frente_<hoja>`.

El color por proyeccion del dibujo de frente solo vale para las caras que MIRAN al frente: la espalda y los lados
salian con el dibujo en espejo (manchas verdes en la tunica, gris en la piel). Aqui:
  - caras de frente: se quedan como estan, salvo los OJOS, que se toman del dibujo original (amarillo y pupila negra);
  - caras de lado y de espalda: color por zona (casco, piel, tunica, cinturon, correa, hoja de la espada).
"""
import bpy, sys, math
import numpy as np

a = sys.argv[sys.argv.index('--') + 1:]
BLEND, DIB, FOT = a[0], a[1], a[2]
HOJA_P = a[3] if len(a) > 3 else 'goblin_normal'
OJOS_PLACA = HOJA_P in ('goblin_guard', 'goblin_normal')   # ojos amarillos del dibujo como placas propias
PREF = {'goblin_normal': 'gobn', 'goblin_guard': 'gobg', 'goblin_mage': 'gobm', 'esqueleto': 'esq', 'goblin_samurai': 'gobs',
        'goblin_assassin': 'goba', 'goblin_knight': 'gobk', 'goblin_peasant': 'gobp', 'hechicero': 'hech', 'goblin_lord': 'gobl'}[HOJA_P]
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
ojo_caja = (ox.min() - 12, ox.max() + 12, oy.min() - 6, oy.max() + 10) if len(ox) else (0, -1, 0, -1)

objs = [o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith(PREF + '_')]
P_all = np.vstack([np.array([o.matrix_world @ v.co for v in o.data.vertices]) for o in objs])
mn, mx = P_all.min(0), P_all.max(0)

def al_dibujo(p):
    u = (p[0] - mn[0]) / (mx[0] - mn[0]); w = (p[2] - mn[2]) / (mx[2] - mn[2])
    return int(round(ix0 + u * (ix1 - ix0))), int(round(iy0 + w * (iy1 - iy0)))

def dseg2(x, z, a, b):
    a = np.array(a); b = np.array(b); p = np.array([x, z]); ab = b - a
    t = np.clip((p - a) @ ab / (ab @ ab), 0, 1); return np.linalg.norm(p - (a + t * ab))


# ── Goblin (goblin_normal) ──
def frente_goblin_normal(parte, fc, f, x, y, z, n):
    # Frente: el dibujo vale, pero el borde blanco y el contorno dejaron motas (verde en la tunica, gris en la piel).
    r_, g_, b_ = fc[f.index, :3]; verde = g_ > 1.4 * r_ and g_ > 1.2 * b_; gris = max(r_, g_, b_) - min(r_, g_, b_) < 0.06 * max(1e-3, max(r_, g_, b_)) * 4
    if parte == 'cuerpo':
        cuello = z > 0.45 and abs(x) < 0.1
        hebilla = (abs(z - 0.29) < 0.04 and abs(x) < 0.07) or (abs(z - 0.4) < 0.035 and -0.03 < x < 0.07)
        if verde and not cuello: fc[f.index, :3] = TUNICA; return 1
        elif gris and not hebilla and not cuello: fc[f.index, :3] = TUNICA; return 1
    elif parte.startswith('pierna') or parte == 'brazoI' or (parte == 'brazoD' and not (y < -0.12 and z > 0.3) and z < 0.42):
        if gris and z < 0.5: fc[f.index, :3] = PIEL; return 1
    return 0


def zona_goblin_normal(parte, x, y, z, n):
    if parte == 'cabeza':
        if z >= 0.57 and abs(x) <= 0.23:
            return CASCO_OSC if (abs(x) < 0.028 and n.y > 0.3 and z > 0.62) or (0.57 <= z < 0.6) else CASCO
        else:
            return PIEL
    elif parte == 'cuerpo':
        if z > 0.5 and abs(x) < 0.12: return PIEL
        elif abs(z - 0.29) < 0.03: return CUERO
        elif n.y > 0 and dseg2(x, z, (0.16, 0.47), (-0.18, 0.3)) < 0.024: return CUERO
        else: return TUNICA
    elif parte == 'brazoD' and y < -0.12 and z > 0.3:
        return HOJA if z > 0.4 else MANGO
    else:
        return PIEL if n.z > -0.3 else PIEL_OSC


# ── Goblin Guardia (goblin_guard): casco, bufanda roja, peto, cinturón, faldar, short rojo, botas, lanza y escudo ──
ROJO, ROJO_OSC = lin(196, 36, 36), lin(150, 26, 30)
PETO, MADERA, MADERA_OSC = lin(140, 148, 156), lin(150, 96, 52), lin(112, 70, 38)
BOTA = lin(130, 78, 40)
_esc = None
def escudo():
    """Disco del escudo (centro, normal y radio): plano por PCA desde los vertices de mas afuera del brazo izquierdo,
    y dos vueltas tomando todo lo que queda pegado a ese plano."""
    global _esc
    if _esc is None:
        o = [b for b in objs if b.name.endswith('_brazoI')][0]
        P = np.array([o.matrix_world @ v.co for v in o.data.vertices])
        Q = P[P[:, 0] > P[:, 0].max() - 0.09]
        for _ in range(3):
            c = Q.mean(0); nrm = np.linalg.svd(Q - c)[2][2]
            if nrm[0] < 0: nrm = -nrm
            h = (P - c) @ nrm; rr = np.linalg.norm((P - c) - np.outer(h, nrm), axis=1)
            Q = P[(np.abs(h) < 0.05) & (rr < 0.24)]
        h = (Q - c) @ nrm; R = np.linalg.norm((Q - c) - np.outer(h, nrm), axis=1).max()
        _esc = (c, nrm, R); print('ESCUDO', c.round(3), nrm.round(2), round(R, 3), len(Q))
    return _esc

def en_escudo(x, y, z):
    c, nrm, R = escudo(); v = np.array([x, y, z]) - c; h = v @ nrm; r = np.linalg.norm(v - h * nrm) / R
    return (abs(h) < 0.05 and r < 1.04), h, r

def lanza(x, y, z):
    a = np.array([-0.18, 0.03, 0.0]); b = np.array([-0.415, -0.38, 0.99]); p = np.array([x, y, z]); ab = b - a
    t = np.clip((p - a) @ ab / (ab @ ab), 0, 1); return np.linalg.norm(p - (a + t * ab)), t

def color_lanza(z):
    return HOJA if z > 0.73 or z < 0.04 else MANGO

PALETA_G = None
CUR = {}
def del_dibujo(f, actual, paleta=None, gris=None, blanco=None):
    """Color de frente tomado del DIBUJO ORIGINAL (colores vivos) en el centro y los vertices de la cara, cada muestra
    llevada al color de la paleta del personaje mas parecido; gana el mas votado. Sin muestras validas: el actual.
    gris: color para lo poco saturado (metal); blanco: color para lo casi blanco (barba), si el personaje lo tiene."""
    global PALETA_G
    if paleta is None:
        if PALETA_G is None:
            PALETA_G = np.array([PIEL, CASCO, ROJO, CUERO, MADERA, BOTA, MANGO])   # los ojos van aparte (solo caras con el centro amarillo)
        paleta, gris = PALETA_G, CASCO
    pal = list(paleta) + ([gris] if gris is not None else []) + ([blanco] if blanco is not None else [])
    PAL = np.array(pal); ig = len(paleta) if gris is not None else -1; ib = len(pal) - 1 if blanco is not None else -1
    o = CUR['o']; me = o.data
    pts = [o.matrix_world @ f.center] + [o.matrix_world @ me.vertices[v].co for v in f.vertices]
    votos = np.zeros(len(PAL))
    Ps = np.array(paleta) ** (1 / 2.2)
    for p in pts:
        i, j = al_dibujo(p)
        if not (0 <= i < W and 0 <= j < H): continue
        c = px[j, i, :3]
        if c.sum() < 0.45: continue                          # contorno negro
        if c.min() > 0.9:
            if ib >= 0: votos[ib] += 0.6                     # blanco: barba (o fondo en el borde: pesa menos)
            continue
        if c.max() - c.min() < 0.16:
            if c.mean() > 0.72 and ib >= 0: votos[ib] += 1
            elif ig >= 0: votos[ig] += 1
            continue
        cr = c / c.sum(); d = np.abs(Ps / Ps.sum(1, keepdims=True) - cr).sum(1) * 3 + np.abs(Ps.mean(1) - c.mean()); votos[d.argmin()] += 1
    if votos.sum() == 0: return actual
    return PAL[votos.argmax()]

def frente_goblin_guard(parte, fc, f, x, y, z, n):
    if parte == 'brazoI' and en_escudo(x, y, z)[0]:   # el escudo queda mas afuera que en el dibujo: se pinta por zonas
        fc[f.index, :3] = zona_goblin_guard(parte, x, y, z, n); return 1
    if not (parte == 'cabeza' and (fc[f.index, :3] == OJO).all() or (fc[f.index, :3] == NEGRO).all()):
        fc[f.index, :3] = del_dibujo(f, fc[f.index, :3])
    r_, g_, b_ = fc[f.index, :3]; verde = g_ > 1.4 * r_ and g_ > 1.2 * b_
    if parte == 'cuerpo' and verde and z < 0.52: fc[f.index, :3] = PETO; return 1
    if parte == 'brazoD':
        d, t = lanza(x, y, z)
        if d < 0.07 and (z > 0.42 or z < 0.28): fc[f.index, :3] = color_lanza(z); return 1
    return 0

def zona_goblin_guard(parte, x, y, z, n):
    if parte == 'cabeza':
        if z >= 0.58 and abs(x - 0.03) <= 0.22:
            return CASCO_OSC if 0.73 < z < 0.78 else CASCO
        return PIEL
    if parte == 'cuerpo':
        if z > 0.49: return ROJO
        if z > 0.335: return PETO
        if z > 0.285: return CUERO
        if z > 0.215 and abs(x) > 0.06: return PETO
        return ROJO_OSC
    if parte == 'brazoD':
        d, t = lanza(x, y, z)
        if d < 0.075 and (z > 0.42 or z < 0.28 or d < 0.03): return color_lanza(z)
        if z > 0.47: return PETO
        if z > 0.4: return ROJO
        if z > 0.335: return CUERO
        return PIEL
    if parte == 'brazoI':
        dentro, h, r = en_escudo(x, y, z)
        if dentro:
            if h < -0.012: return MADERA_OSC if r < 0.86 else PETO          # cara de atras (hacia el brazo)
            if r < 0.24 or r > 0.86: return PETO                             # umbo y aro
            if abs(r - 0.55) < 0.05: return CUERO                            # tabla
            return MADERA
        if z > 0.47: return PETO
        if z > 0.4: return ROJO
        return PIEL
    # piernas
    if z > 0.125: return PETO if n.y < 0 else ROJO_OSC
    return BOTA


# ── Goblin Mago (goblin_mage): enemigo_mago de Venice. Túnica azul con ribete dorado, sombrero con estrellas,
#    barba blanca, bastón con orbe que brilla y escudo de madera con aro y umbo dorados ──
AZUL, AZUL_OSC, ORO = lin(44, 62, 168), lin(30, 42, 120), lin(232, 182, 48)
CARA, BLANCO, PALO = lin(236, 176, 146), lin(236, 236, 242), lin(118, 72, 40)
ORBE, MORADO = lin(96, 226, 236), lin(70, 44, 76)
EMIS = {}   # caras que brillan (marca 'emisivo'), por pieza

def baston(x, y, z):
    p = np.array([x, y, z]); best = 9
    for a_, b_ in (((-0.245, -0.19, 0.0), (-0.25, -0.23, 0.5)), ((-0.25, -0.23, 0.5), (-0.31, -0.33, 0.9))):
        a_ = np.array(a_); b_ = np.array(b_); ab = b_ - a_; t = np.clip((p - a_) @ ab / (ab @ ab), 0, 1)
        best = min(best, np.linalg.norm(p - (a_ + t * ab)))
    return best

def orbe(x, y, z):
    return np.linalg.norm(np.array([x, y, z]) - np.array([-0.315, -0.31, 0.84]))

def estrella(x, z):
    return (int(abs(x) * 7919 + z * 104729) % 100) < 9   # ~9 % de caras doradas, siempre las mismas

def frente_goblin_mage(parte, fc, f, x, y, z, n):
    if parte == 'brazoI' and en_escudo(x, y, z)[0]:
        fc[f.index, :3] = zona_goblin_mage(parte, x, y, z, n, f); return 1
    if parte == 'brazoD' and (z > 0.6 or orbe(x, y, z) < 0.105 or baston(x, y, z) < 0.05 or (x < -0.235 and z > 0.45)):
        fc[f.index, :3] = zona_goblin_mage(parte, x, y, z, n, f); return 1
    if parte == 'cabeza':
        c = del_dibujo(f, fc[f.index, :3], [AZUL, ORO, CARA, PALO, lin(214, 60, 50)], gris=None, blanco=BLANCO)
        if z > 0.64 and (c == BLANCO).all(): c = AZUL      # brillos del sombrero y su borde contra el fondo
    else:
        c = del_dibujo(f, fc[f.index, :3], [AZUL, ORO, CARA, PALO, MORADO], gris=AZUL)
    fc[f.index, :3] = c
    return 1

def zona_goblin_mage(parte, x, y, z, n, f=None):
    if parte == 'cabeza':
        if z > 0.66 or (z > 0.6 and np.hypot(x, y) > 0.2): return ORO if estrella(x, z) and z > 0.7 else AZUL
        return BLANCO                                     # pelo y barba
    if parte == 'cuerpo':
        if z < 0.035: return ORO                          # ribete del ruedo
        return AZUL if n.y > -0.2 else AZUL_OSC
    if parte == 'brazoD':
        if orbe(x, y, z) < (0.125 if z > 0.74 else 0.105): EMIS.setdefault(parte, set()).add(CUR['f']); return ORBE
        if z > 0.6 or baston(x, y, z) < 0.05 or (x < -0.235 and z > 0.45): return PALO
        if z < 0.42 and y < -0.04: return CARA            # mano
        return AZUL
    if parte == 'brazoI':
        dentro, h, r = en_escudo(x, y, z)
        if dentro:
            if h < -0.012: return MADERA_OSC if r < 0.86 else ORO
            if r < 0.24 or r > 0.86: return ORO
            if abs(r - 0.55) < 0.05: return CUERO
            return MADERA
        return AZUL
    return PALO                                           # zapatos

FRENTE = {'goblin_normal': frente_goblin_normal, 'goblin_guard': frente_goblin_guard, 'goblin_mage': frente_goblin_mage}
ZONA = {'goblin_normal': zona_goblin_normal, 'goblin_guard': zona_goblin_guard, 'goblin_mage': zona_goblin_mage}

# ── Modo automatico (personajes sin zonas a mano): paleta del dibujo por k-medias; el frente toma el color del dibujo
#    (voto de muestras al color de paleta mas cercano) y los lados y la espalda copian el del frente mas cercano de la
#    misma pieza (la espalda un poco mas oscura). GLOW: colores del dibujo que brillan (ojos, llamas, orbes).
GLOW = {'esqueleto': [(70, 190, 240)], 'hechicero': [(150, 235, 70), (250, 120, 40)], 'goblin_lord': [(140, 230, 70)]}
def paleta_auto(k=11):
    m = (px[:, :, 3] > 0.5) & (px[:, :, :3].min(2) < 0.95) & (px[:, :, :3].sum(2) > 0.22)
    X = px[:, :, :3][m]; rng = np.random.default_rng(1); X = X[rng.choice(len(X), min(len(X), 40000), replace=False)]
    C = X[rng.choice(len(X), k, replace=False)]
    for _ in range(30):
        d = ((X[:, None, :] - C[None]) ** 2).sum(2); l = d.argmin(1)
        C = np.array([X[l == i].mean(0) if (l == i).any() else C[i] for i in range(k)])
    return C
def a_lin(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
if HOJA_P not in FRENTE:
    from mathutils.kdtree import KDTree
    PAL_S = paleta_auto(); PAL_L = a_lin(PAL_S)
    glow_i = set()
    for g in GLOW.get(HOJA_P, []):
        d = np.abs(PAL_S - np.array(g) / 255).sum(1)
        if d.min() < 0.35: glow_i.add(int(d.argmin()))
    print('PALETA', [tuple(int(v * 255) for v in c) for c in PAL_S], 'brilla', glow_i)
    cambios = {}
    for o in objs:
        parte = o.name.split('_', 1)[1]; me = o.data; CUR['o'] = o
        fa = me.attributes['fcol']; fc = np.zeros(len(me.polygons) * 4); fa.data.foreach_get('color', fc); fc = fc.reshape(-1, 4)
        idx = np.full(len(me.polygons), -1)
        frentes = []
        for f in me.polygons:
            c = o.matrix_world @ f.center
            if f.normal.y < -0.35:
                votos = np.zeros(len(PAL_S))
                for q in [c] + [o.matrix_world @ me.vertices[v].co for v in f.vertices]:
                    i, j = al_dibujo(q)
                    if not (0 <= i < W and 0 <= j < H): continue
                    cc = px[j, i, :3]
                    if cc.sum() < 0.22 or cc.min() > 0.95 or px[j, i, 3] < 0.5: continue
                    # las sombras y el borde del pixel art pesan menos: si no, el modelo queda oscuro y apagado
                    votos[np.abs(PAL_S - cc).sum(1).argmin()] += 0.35 if cc.sum() < 0.45 else 1
                if votos.sum():
                    idx[f.index] = votos.argmax(); fc[f.index, :3] = PAL_L[idx[f.index]]; frentes.append(f.index)
        kd = KDTree(max(1, len(frentes)))
        for fi in frentes:
            c = o.matrix_world @ me.polygons[fi].center; kd.insert((c.x, c.y * 0.35, c.z), fi)
        kd.balance()
        for f in me.polygons:
            if idx[f.index] >= 0 or not frentes: continue
            c = o.matrix_world @ f.center
            _, fi, _ = kd.find((c.x, c.y * 0.35, c.z))
            idx[f.index] = idx[fi]; fc[f.index, :3] = PAL_L[idx[fi]] * (0.86 if f.normal.y > 0.45 else 0.95)
        # Suavizado: una cara cuyo color no tiene ninguna vecina igual (mota suelta) toma el color mas comun
        # entre sus vecinas (2 pasadas). Los brillos (ojos, llamas) no se tocan: suelen ser pocas caras.
        vec = [[] for _ in me.polygons]; arista = {}
        clave = [tuple(np.round(np.array(v.co) * 2000).astype(int)) for v in me.vertices]   # caras separadas: por posicion
        for f in me.polygons:
            for a_, b_ in f.edge_keys:
                ka, kb = clave[a_], clave[b_]
                arista.setdefault((ka, kb) if ka < kb else (kb, ka), []).append(f.index)
        for fs in arista.values():
            for i in fs:
                for j in fs:
                    if i != j: vec[i].append(j)
        for _ in range(2):
            nuevo = idx.copy()
            for i, vs in enumerate(vec):
                if idx[i] < 0 or idx[i] in glow_i or len(vs) < 2: continue
                ls = [idx[j] for j in vs if idx[j] >= 0]
                if not ls or idx[i] in ls: continue
                v, k = np.unique(ls, return_counts=True)
                if k.max() >= 2: nuevo[i] = v[k.argmax()]
            idx = nuevo
        for f in me.polygons:
            if idx[f.index] >= 0:
                fc[f.index, :3] = PAL_L[idx[f.index]] * (1 if f.normal.y < -0.35 else 0.86 if f.normal.y > 0.45 else 0.95)
        fa.data.foreach_set('color', fc.astype(np.float32).ravel())
        print('VECINAS', parte, sum(len(v) for v in vec) / max(1, len(vec)))
        brilla = [i for i in range(len(idx)) if idx[i] in glow_i]
        if brilla: EMIS[parte] = set(brilla)
        cambios[parte] = (len(frentes), len(me.polygons))
else:
 cambios = {}
for o in (objs if HOJA_P in FRENTE else []):
    parte = o.name.split('_', 1)[1]; me = o.data; CUR['o'] = o
    fa = me.attributes['fcol']; fc = np.zeros(len(me.polygons) * 4); fa.data.foreach_get('color', fc); fc = fc.reshape(-1, 4)
    n_ojo = n_reg = 0
    for f in me.polygons:
        c = o.matrix_world @ f.center; n = f.normal; CUR['f'] = f.index
        x, y, z = c
        frente = n.y < -0.45
        if frente:
            if parte == 'cabeza' and 0.6 < z < 0.78 and HOJA_P == 'goblin_normal' and not OJOS_PLACA:
                # ojos: muestras en el centro y en los vertices
                pts = [c] + [o.matrix_world @ me.vertices[v].co for v in f.vertices]
                am = ne = 0; centro = False
                for k_, p in enumerate(pts):
                    i, j = al_dibujo(p)
                    if not (ojo_caja[0] <= i <= ojo_caja[1] and ojo_caja[2] <= j <= ojo_caja[3]): continue
                    if amarillo[j, i]: am += 1; centro = centro or k_ == 0
                    elif px[j, i, :3].sum() < 0.35: ne += 1
                if am >= 2 and (centro or HOJA_P == 'goblin_normal'): fc[f.index, :3] = OJO; n_ojo += 1
                elif ne >= 3 and am == 0 and z > 0.64: fc[f.index, :3] = NEGRO; n_ojo += 1
            n_reg += FRENTE[HOJA_P](parte, fc, f, x, y, z, n)
            continue
        n_reg += 1
        col = ZONA[HOJA_P](parte, x, y, z, n)
        fc[f.index, :3] = col
    fa.data.foreach_set('color', fc.astype(np.float32).ravel())
    cambios[parte] = (n_ojo, n_reg)
# Ojos con placas propias (goblin_guard): la malla tiene pocos triangulos ahi y pintar caras dejaba astillas.
# Cada ojo = la caja amarilla del dibujo, pegada a la cara (rayo desde el frente) y una pupila negra encima.
def placa(bm, fcol_l, centro, nrm, ancho, alto, col, sep):
    import bmesh as _b
    from mathutils import Vector
    n = Vector(nrm).normalized(); up = Vector((0, 0, 1)); der = up.cross(n).normalized(); up = n.cross(der).normalized()
    c = Vector(centro) + n * sep
    vs = [bm.verts.new(c + der * dx * ancho / 2 + up * dz * alto / 2) for dx, dz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    f = bm.faces.new(vs); f[fcol_l] = (*col, 1.0)
    return f

if OJOS_PLACA:
    import bmesh
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    cab = [o for o in objs if o.name.endswith('_cabeza')][0]
    bvh = BVHTree.FromPolygons([tuple(cab.matrix_world @ v.co) for v in cab.data.vertices], [tuple(p.vertices) for p in cab.data.polygons])
    def a_modelo(i, j):
        return mn[0] + (i - ix0) / (ix1 - ix0) * (mx[0] - mn[0]), mn[2] + (j - iy0) / (iy1 - iy0) * (mx[2] - mn[2])
    mid = (ox.min() + ox.max()) / 2
    n0 = len(cab.data.polygons)   # las placas van al final: sus caras brillan (ojos amarillos que se leen de noche)
    bm = bmesh.new(); bm.from_mesh(cab.data); fl = bm.faces.layers.float_color.get('fcol')
    loc = cab.matrix_world.translation
    for lado in (ox < mid, ox >= mid):
        X, Y = ox[lado], oy[lado]
        (x0, z0), (x1, z1) = a_modelo(X.min(), Y.min()), a_modelo(X.max() + 1, Y.max() + 1)
        cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
        hit = bvh.ray_cast(Vector((cx, -2, cz)), Vector((0, 1, 0)))
        if hit[0] is None: print('OJO sin cara en', cx, cz); continue
        pos, nrm = hit[0], hit[1]
        if nrm.y > 0: nrm = -nrm
        nrm = (nrm + Vector((0, -1, 0))).normalized()
        placa(bm, fl, pos - loc, nrm, (x1 - x0) * 1.05, (z1 - z0) * 1.1, OJO, 0.006)
        # pupila: lo negro dentro de la caja del ojo
        caja = px[Y.min():Y.max() + 1, X.min():X.max() + 1, :3]; ny, nx = np.where(caja.sum(2) < 0.35)
        if len(nx):
            (px0, pz0) = a_modelo(X.min() + nx.mean(), Y.min() + ny.mean())
            placa(bm, fl, pos - loc + Vector((px0 - cx, 0, pz0 - cz)), nrm, (x1 - x0) * 0.42, (z1 - z0) * 0.7, NEGRO, 0.012)
        print('OJO', len(nx), round(cx, 3), round(cz, 3), 'en', tuple(round(v, 3) for v in pos))
    bm.to_mesh(cab.data); bm.free(); cab.data.update()
    fcp = np.zeros(len(cab.data.polygons) * 4); cab.data.attributes['fcol'].data.foreach_get('color', fcp); fcp = fcp.reshape(-1, 4)
    EMIS.setdefault('cabeza', set()).update(i for i in range(n0, len(cab.data.polygons)) if fcp[i, :3].sum() > 0.3)   # la pupila negra no

# Caras que brillan: atributo de cara 'emis' (personajes.py les pone la marca 'emisivo').
for o in objs:
    parte = o.name.split('_', 1)[1]; me = o.data
    if 'emis' in me.attributes: me.attributes.remove(me.attributes['emis'])
    if EMIS.get(parte):
        ea = me.attributes.new('emis', 'INT', 'FACE'); v = np.zeros(len(me.polygons), dtype=np.int32); v[list(EMIS[parte])] = 1; ea.data.foreach_set('value', v)
print('RETOQUE', cambios, 'brillan', {k: len(v) for k, v in EMIS.items()})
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
