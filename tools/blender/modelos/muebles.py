# ═══════════════════════════════════════════════════════
# DUENDE QUEST — familia MUEBLES (v524): muebles de la casa de la base 3D (mundo/js/base3.js, MUEBLE3D).
# Diseños propios por guion. Madera cálida de interior, mantas andinas (rojo, oro, verde, azul) y libros.
# Convenciones (GUIA.md): metros, Z arriba, FRENTE hacia -Y (en el juego, +Z: hacia la sala), origen en el
# suelo y en el centro. Son piezas de interior: apoyan en z = 0 (el piso de la casa es plano).
# Los coloca base3.js por nombre con m.mod('m_cama', ...): no declaran `sustituye`.
# ═══════════════════════════════════════════════════════
import math
import numpy as np
from dq_lib import *

MADERA = '#6a4a2e'; MADERA_OSC = '#4a3220'; MADERA_CLARA = '#8a6240'
HIERRO = '#302f31'; ORO = '#c79a34'
ROJO = '#8e2a22'; ROJO_OSC = '#6a1f1a'; ORO_T = '#c9962e'; VERDE = '#2f6b4a'; AZUL = '#2d4a8a'; CREMA = '#d9c9a6'; BLANCO = '#e8e0cc'

_L = [0]


def N(a, b, c):
    return (a, b, c)[_L[0]]


def objeto(nombre, tris, **k):
    def deco(fn):
        def f(lod):
            _L[0] = lod
            return fn()
        return modelo(nombre, tris=tris, **k)(f)
    return deco


def caja(dx, dy, dz, loc=(0, 0, 0), rot=(0, 0, 0), marca='madera', color=MADERA, bisel=0.0, tono=0.0, semilla=0):
    o = primitiva('cubo', marca=marca, color=color, lado=1.0)
    mover(o, esc=(dx, dy, dz))
    if bisel and _L[0] == 0: biselar(o, min(bisel, min(dx, dy, dz) * 0.3), 1)
    mover(o, loc, rot)
    if tono: variar(o, tono, 1.7, semilla)
    return o


def barra(a, b, r=0.03, lados=4, marca='madera', color=MADERA_OSC):
    return tubo([a, b], r, lados, 'barra', marca, color)


def _acabar(p, nombre, guardar=('liso', 'emisivo'), base=0.22, ang=40):
    """Une, ensucia un poco hacia el suelo y gasta los cantos; las telas y los libros (marca liso) guardan su color."""
    o = unir(p, nombre)
    me = o.data; nombres = [m_.name for m_ in me.materials]; m = np.zeros(len(me.vertices), dtype=bool)
    for g in guardar:
        if 'dq_' + g in nombres:
            idx = nombres.index('dq_' + g)
            for pol in me.polygons:
                if pol.material_index == idx:
                    for v in pol.vertices: m[v] = True
    C0 = color_de(o)
    pintar_fn(o, lambda P, Nn, C: C * (1 - base * np.clip(1 - P[:, 2] / 0.45, 0, 1) ** 1.5)[:, None])
    desgastar(o, 0.3, 0.28)
    C = color_de(o); C[m] = C0[m] * 0.92 + C[m] * 0.08; poner_color(o, C)
    return suavizar(o, ang)


def _manta(ancho, largo, z, y0, semilla=0, rica=False):
    """Frazada andina doblada sobre la cama: base roja con franjas de colores y caída por los lados."""
    p = []
    base = '#4a2a6a' if rica else ROJO
    p.append(caja(ancho + 0.08, largo, 0.07, (0, y0, z), marca='liso', color=base, bisel=0.02))
    for s in (-1, 1):   # caída por los lados
        p.append(caja(0.03, largo, 0.26, (s * (ancho / 2 + 0.045), y0, z - 0.12), marca='liso', color=hexlin(base) * 0.8))
    if _L[0] < 2:
        cols = [ORO_T, VERDE, AZUL, ORO_T, VERDE] if not rica else [ORO, '#8a5cf0', ORO, '#3fd6b4', ORO]
        n = N(5, 3, 0)
        for i in range(n):
            yy = y0 - largo / 2 + (i + 0.5) * largo / n
            p.append(caja(ancho + 0.1, 0.07, 0.075, (0, yy, z + 0.004), marca='liso', color=cols[i % len(cols)]))
            if _L[0] == 0:
                for s in (-1, 1): p.append(caja(0.034, 0.07, 0.27, (s * (ancho / 2 + 0.046), yy, z - 0.12), marca='liso', color=hexlin(cols[i % len(cols)]) * 0.85))
    return p


def _cama(rica=False):
    W, L = 1.2, 2.05
    mad = '#5a2f18' if rica else MADERA
    p = []
    # patas torneadas y largueros
    for sx in (-1, 1):
        for sy in (-1, 1):
            p.append(caja(0.11, 0.11, 0.42, (sx * (W / 2 - 0.02), sy * (L / 2 - 0.02), 0.21), color=MADERA_OSC, bisel=0.02, tono=0.15))
        p.append(caja(0.07, L, 0.16, (sx * (W / 2 - 0.02), 0, 0.3), color=mad, bisel=0.015, tono=0.15, semilla=sx))
    p.append(caja(W, 0.07, 0.16, (0, -(L / 2 - 0.02), 0.3), color=mad, bisel=0.015))
    # somier de tablas y colchón de lana
    p.append(caja(W - 0.06, L - 0.06, 0.05, (0, 0, 0.33), color=MADERA_OSC))
    col = caja(W - 0.1, L - 0.12, 0.17, (0, 0, 0.44), marca='liso', color=CREMA, bisel=0.05)
    if _L[0] == 0: subdividir(col, 1, simple=True); desplazar(col, 0.012, 4.0, 3)
    p.append(col)
    # almohada
    alm = caja(0.78, 0.36, 0.13, (0, L / 2 - 0.3, 0.58), marca='liso', color=BLANCO, bisel=0.05)
    if _L[0] == 0: subdividir(alm, 1, simple=True); desplazar(alm, 0.015, 5.0, 4)
    p.append(alm)
    p += _manta(W - 0.06, 1.25, 0.56, -0.32, rica=rica)
    # cabecera alta con tablas y remate tallado
    yC = L / 2 + 0.02
    for sx in (-1, 1): p.append(caja(0.13, 0.13, 1.35, (sx * (W / 2 + 0.01), yC, 0.67), color=mad, bisel=0.02, tono=0.15))
    n = N(5, 3, 1)
    for i in range(n):
        x = -W / 2 + 0.08 + (i + 0.5) * (W - 0.16) / n
        p.append(caja((W - 0.16) / n - 0.02, 0.06, 0.62, (x, yC, 0.68), color=hexlin(mad) * (0.9 + 0.2 * ((i * 7) % 3) / 2), tono=0.12, semilla=i))
    p.append(caja(W + 0.16, 0.12, 0.1, (0, yC, 1.04), color=mad, bisel=0.02))
    if _L[0] < 2:
        arco = tubo(arco_pts((0, yC, 1.06), 0.42, 0.25, math.pi - 0.25, N(9, 5, 3)), 0.04, N(5, 4, 3), 'arco', 'madera', MADERA_CLARA if not rica else ORO)
        p.append(arco)
        for sx in (-1, 1): p.append(esfera((sx * (W / 2 + 0.01), yC, 1.38), 0.075, N(2, 1, 1), (1, 1, 1), marca='madera' if not rica else 'liso', color=MADERA_CLARA if not rica else ORO))
    # piecera baja
    yP = -(L / 2 + 0.01)
    for sx in (-1, 1): p.append(caja(0.12, 0.12, 0.72, (sx * (W / 2 + 0.01), yP, 0.36), color=mad, bisel=0.02))
    p.append(caja(W + 0.1, 0.09, 0.09, (0, yP, 0.68), color=mad, bisel=0.02))
    p.append(caja(W - 0.1, 0.05, 0.3, (0, yP, 0.47), color=hexlin(mad) * 0.9))
    return p


def arco_pts(c, r, a0, a1, n):
    return [(c[0] + math.cos(t) * r, c[1], c[2] + math.sin(t) * r * 0.45) for t in np.linspace(a0, a1, n)]


@objeto('m_cama', (1800, 620, 320), ao_dist=0.9)
def m_cama(): return _acabar(_cama(), 'm_cama')


@objeto('m_cama_rica', (1900, 660, 340), ao_dist=0.9)
def m_cama_rica(): return _acabar(_cama(True), 'm_cama_rica')


@objeto('m_silla', (520, 220, 120), ao_dist=0.6)
def m_silla():
    p = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            h = 0.46 if sy < 0 or True else 0.46
            p.append(caja(0.055, 0.055, 0.46, (sx * 0.19, sy * 0.17, 0.23), color=MADERA_OSC, bisel=0.01, tono=0.15))
    p.append(caja(0.46, 0.42, 0.05, (0, 0, 0.47), color=MADERA, bisel=0.015, tono=0.2))
    if _L[0] < 2:
        p.append(caja(0.36, 0.34, 0.03, (0, 0.01, 0.505), marca='liso', color=ROJO, bisel=0.012))   # cojín
        for sx in (-1, 1): p.append(caja(0.04, 0.36, 0.035, (sx * 0.19, 0, 0.12), color=MADERA_OSC))   # travesaños
    # respaldo hacia -Y (en el juego +Z): en la mesa, la silla mira a la mesa (base3.js la gira)
    for sx in (-1, 1): p.append(caja(0.05, 0.05, 0.56, (sx * 0.19, -0.19, 0.77), color=MADERA_OSC, bisel=0.01))
    p.append(caja(0.46, 0.05, 0.13, (0, -0.19, 1.0), color=MADERA, bisel=0.015))
    if _L[0] < 2:
        for k in range(N(3, 2, 0)): p.append(caja(0.05, 0.035, 0.3, (-0.1 + k * 0.1, -0.19, 0.74), color=MADERA_CLARA))
    return _acabar(p, 'm_silla')


@objeto('m_estante', (1800, 640, 220), ao_dist=0.8)
def m_estante():
    W, D, H = 1.5, 0.4, 2.1
    rng = azar(11); p = []
    p.append(caja(W - 0.06, 0.04, H - 0.05, (0, D / 2 - 0.02, H / 2), color=MADERA_OSC))   # fondo
    for sx in (-1, 1): p.append(caja(0.07, D, H, (sx * (W / 2 - 0.035), 0, H / 2), color=MADERA, bisel=0.015, tono=0.15, semilla=sx))
    p.append(caja(W + 0.1, D + 0.06, 0.08, (0, -0.01, H + 0.04), color=MADERA_CLARA, bisel=0.02))   # cornisa
    p.append(caja(W, D, 0.12, (0, 0, 0.06), color=MADERA, bisel=0.015))                              # zócalo
    baldas = [0.12, 0.6, 1.08, 1.56]
    COLS = ['#7a2a22', '#2d4a6a', '#3a5a2a', '#6a4a1a', '#4a2a4a', '#8a6a2a', '#2a3a3a', '#5a1a1a']
    for k, z in enumerate(baldas):
        if k: p.append(caja(W - 0.12, D - 0.04, 0.035, (0, 0.0, z), color=MADERA_CLARA, bisel=0.008))
        if _L[0] == 2:
            p.append(caja(W - 0.2, 0.22, 0.3, (0, 0.02, z + 0.16), marca='liso', color='#5a3a2a')); continue
        x = -W / 2 + 0.1
        while x < W / 2 - 0.16:
            if k == 2 and abs(x) < 0.12 and _L[0] == 0:   # un jarrón en medio
                v = esfera((x + 0.09, 0.02, z + 0.13), 0.1, 1, (1, 1, 1.25), marca='liso', color='#2f6a7a'); p.append(v); x += 0.22; continue
            w = rng.uniform(0.045, 0.085) if _L[0] == 0 else 0.12; h = rng.uniform(0.25, 0.38)
            ang = 0.0 if rng.uniform() > 0.12 else 0.22
            c = hexlin(COLS[int(rng.integers(len(COLS)))]) * rng.uniform(0.8, 1.15)
            p.append(caja(w - 0.006, 0.26, h, (x + w / 2, 0.02, z + 0.02 + h / 2), (0, ang, 0), marca='liso', color=c))
            if _L[0] == 0 and rng.uniform() > 0.5: p.append(caja(w - 0.004, 0.005, 0.03, (x + w / 2, -0.112, z + 0.02 + h * 0.7), marca='liso', color=ORO_T))
            x += w + (0.12 if ang else 0.0)
    if _L[0] < 2:   # vela encima
        p.append(tubo([(0.5, -0.02, H + 0.08), (0.5, -0.02, H + 0.22)], 0.035, 6, 'vela', 'liso', '#efe6cc'))
        p.append(esfera((0.5, -0.02, H + 0.26), 0.03, 1, (1, 1, 1.6), marca='emisivo', color='#ffb45a'))
    return _acabar(p, 'm_estante')


@objeto('m_armario', (1100, 400, 160), ao_dist=0.9)
def m_armario():
    W, D, H = 1.3, 0.6, 2.0
    p = [caja(W, D, H - 0.12, (0, 0, (H - 0.12) / 2 + 0.12), color=MADERA, bisel=0.02, tono=0.12)]
    for sx in (-1, 1):
        for sy in (-1, 1): p.append(caja(0.1, 0.1, 0.14, (sx * (W / 2 - 0.07), sy * (D / 2 - 0.07), 0.07), color=MADERA_OSC))
    p.append(caja(W + 0.12, D + 0.1, 0.09, (0, 0, H + 0.03), color=MADERA_CLARA, bisel=0.02))
    for sx in (-1, 1):   # dos puertas con cuarterones
        x = sx * (W / 4)
        p.append(caja(W / 2 - 0.06, 0.03, H - 0.32, (x, -D / 2 - 0.012, H / 2 + 0.06), color=hexlin(MADERA) * 1.08, bisel=0.01))
        if _L[0] < 2:
            for z in (0.62, 1.42): p.append(caja(W / 2 - 0.2, 0.02, 0.6, (x, -D / 2 - 0.03, z), color=hexlin(MADERA) * 0.88, bisel=0.008))
            p.append(caja(0.03, 0.03, 0.14, (sx * 0.06, -D / 2 - 0.045, 1.05), marca='liso', color=ORO))   # tiradores
    if _L[0] == 0:
        for z in (0.45, 1.75):
            for sx in (-1, 1): p.append(caja(0.12, 0.012, 0.05, (sx * (W / 2 - 0.08), -D / 2 - 0.03, z), marca='liso', color=HIERRO))   # bisagras
    return _acabar(p, 'm_armario')


# ═══════════════ v525: chimenea, maceta, farol de pie, muñeco de práctica y vitrina de trofeos ═══════════════
PIEDRA = '#8a857a'; PIEDRA_OSC = '#5e5a52'; BARRO = '#9a5a32'; PAJA = '#c9a24a'; PAJA_OSC = '#8a6a2a'


def _piedra_bloque(dx, dy, dz, loc, semilla, color=PIEDRA):
    o = caja(dx, dy, dz, loc, marca='piedra', color=hexlin(color) * azar(semilla).uniform(0.82, 1.12), bisel=0.03)
    if _L[0] == 0: subdividir(o, 1, simple=True); desplazar(o, 0.012, 6.0, semilla)
    variar(o, 0.18, 2.5, semilla)
    return o


def torno(perfil, lados=12, marca='liso', color='#888888', loc=(0, 0, 0)):
    verts = []; caras = []; anillos = []
    for r, z in perfil:
        if r <= 1e-6: anillos.append([len(verts)]); verts.append((0, 0, z))
        else:
            anillos.append(list(range(len(verts), len(verts) + lados)))
            for k in range(lados):
                a = 2 * math.pi * k / lados
                verts.append((math.cos(a) * r, math.sin(a) * r, z))
    for i in range(len(anillos) - 1):
        A, B = anillos[i], anillos[i + 1]
        for k in range(lados):
            k2 = (k + 1) % lados
            if len(A) == 1: caras.append((A[0], B[k2], B[k]))
            elif len(B) == 1: caras.append((A[k], A[k2], B[0]))
            else: caras.append((A[k], A[k2], B[k2], B[k]))
    return mover(malla('torno', verts, caras, marca, color), loc)


@objeto('m_chimenea', (3500, 1200, 500), ao_dist=1.0)
def m_chimenea():
    W, D = 1.7, 0.7
    p = []
    # jambas de piedra en hiladas
    hil = N(6, 3, 1)
    for sx in (-1, 1):
        for i in range(hil):
            h = 1.15 / hil
            p.append(_piedra_bloque(0.42, D, h - 0.02, (sx * (W / 2 - 0.21), 0, i * h + h / 2), 10 + i * 2 + (sx > 0)))
    # dintel en arco rebajado y campana
    p.append(_piedra_bloque(W, D + 0.04, 0.28, (0, 0, 1.29), 31, PIEDRA_OSC))
    p.append(caja(W + 0.2, D + 0.16, 0.1, (0, -0.04, 1.47), color=MADERA, bisel=0.02, tono=0.12))   # repisa de madera
    p.append(_piedra_bloque(W * 0.5, D * 0.5, 0.9, (0, 0.18, 1.97), 33))                          # campana hacia el techo
    # hogar: fondo tiznado, suelo de lajas y leños con brasa
    p.append(caja(W - 0.84, 0.06, 1.1, (0, D / 2 - 0.05, 0.57), marca='liso', color='#1c140e'))
    p.append(caja(W + 0.3, D + 0.4, 0.06, (0, -0.15, 0.03), marca='piedra', color=PIEDRA_OSC, bisel=0.02))
    for k, (a, z) in enumerate([(0.35, 0.12), (-0.35, 0.12), (0.0, 0.22)]):
        p.append(tubo([(-0.32, 0.05, z), (0.32, 0.05 + a * 0.2, z + 0.02)], 0.065, N(6, 5, 4), 'leno', 'madera', MADERA_OSC))
    p.append(esfera((0, 0.02, 0.14), 0.24, N(2, 1, 1), (1.3, 0.7, 0.35), marca='emisivo', color='#ff7a2a'))
    if _L[0] < 2:
        for k, (x, h) in enumerate([(-0.12, 0.42), (0.1, 0.36), (0.0, 0.55)]):
            p.append(primitiva('cono', marca='emisivo', color='#ffb45a' if k < 2 else '#ffe08a', radio=0.11 - k * 0.015, alto=h))
            mover(p[-1], (x, 0.02, 0.2 + h / 2))
    # sobre la repisa: velas y dos cántaros
    if _L[0] < 2:
        for x in (-0.65, -0.5, 0.62):
            p.append(tubo([(x, -0.2, 1.52), (x, -0.2, 1.66)], 0.03, 6, 'vela', 'liso', '#efe6cc'))
            p.append(esfera((x, -0.2, 1.7), 0.026, 1, (1, 1, 1.6), marca='emisivo', color='#ffb45a'))
        p.append(torno([(0, 1.52), (0.07, 1.52), (0.1, 1.62), (0.06, 1.72), (0.07, 1.76), (0, 1.75)], N(8, 6, 4), 'liso', BARRO, loc=(0.42, -0.2, 0)))
        p.append(torno([(0, 1.52), (0.06, 1.52), (0.08, 1.6), (0.05, 1.68), (0, 1.67)], N(8, 6, 4), 'liso', '#5a3a7a', loc=(-0.3, -0.2, 0)))
    return _acabar(p, 'm_chimenea', guardar=('liso', 'emisivo'))


@objeto('m_planta', (1000, 450, 240), ao_dist=0.5)
def m_planta():
    p = [torno([(0, 0), (0.17, 0), (0.24, 0.36), (0.28, 0.4), (0.27, 0.45), (0.22, 0.44), (0, 0.4)], N(12, 8, 6), 'liso', BARRO)]
    if _L[0] < 2: p.append(torno([(0.245, 0.18), (0.255, 0.18), (0.26, 0.24), (0.25, 0.24)], N(12, 8, 6), 'liso', '#e3b25b'))   # franja pintada
    rng = azar(5)
    for i in range(N(9, 6, 3)):
        a = i * 2.4; r = 0.06 + rng.uniform(0, 0.1); h = 0.45 + rng.uniform(0.25, 0.55)
        tip = (math.cos(a) * (r + 0.16), math.sin(a) * (r + 0.16), h)
        p.append(tubo([(math.cos(a) * r * 0.4, math.sin(a) * r * 0.4, 0.4), (math.cos(a) * r, math.sin(a) * r, h * 0.7), tip], [0.045, 0.035, 0.008], N(4, 3, 3), 'hoja', 'liso', '#3f8a3a' if i % 2 else '#5cae4a'))
        if _L[0] < 2 and i % 2 == 0:
            p.append(esfera(tip, 0.055, 1, (1, 1, 0.6), marca='liso', color=['#f472b6', '#fde047', '#f87171', '#c084fc'][i % 4]))
    return _acabar(p, 'm_planta', base=0.1)


@objeto('m_farol', (700, 340, 200), ao_dist=0.5)
def m_farol():
    p = [torno([(0, 0), (0.22, 0), (0.2, 0.1), (0.08, 0.14), (0, 0.14)], N(8, 6, 4), 'piedra', PIEDRA)]
    p.append(tubo([(0, 0, 0.12), (0, 0, 1.45)], 0.04, N(6, 5, 4), 'poste', 'liso', HIERRO))
    p.append(caja(0.36, 0.36, 0.04, (0, 0, 1.45), marca='liso', color=HIERRO))
    for sx in (-1, 1):
        for sy in (-1, 1): p.append(caja(0.03, 0.03, 0.42, (sx * 0.15, sy * 0.15, 1.68), marca='liso', color=HIERRO))
    p.append(caja(0.25, 0.25, 0.34, (0, 0, 1.66), marca='emisivo', color='#ffc86a'))
    p.append(caja(0.1, 0.1, 0.16, (0, 0, 1.66), marca='emisivo', color='#fff3c4'))
    c = primitiva('cono', marca='liso', color=HIERRO, radio=0.28, alto=0.22); mover(c, (0, 0, 2.0)); p.append(c)
    p.append(tubo([(0, 0, 2.1), (0, 0, 2.2)], 0.03, 5, 'asa', 'liso', HIERRO))
    return _acabar(p, 'm_farol', base=0.1)


@objeto('m_muneco', (1000, 450, 240), ao_dist=0.6)
def m_muneco():
    p = [tubo([(0, 0, 0), (0, 0, 1.4)], 0.06, N(6, 5, 4), 'poste', 'madera', MADERA_OSC)]
    p.append(caja(0.5, 0.5, 0.06, (0, 0, 0.03), color=MADERA, bisel=0.015))
    cu = torno([(0, 0.6), (0.2, 0.62), (0.26, 0.85), (0.24, 1.15), (0.2, 1.3), (0, 1.32)], N(10, 7, 5), 'liso', PAJA)
    if _L[0] == 0: desplazar(cu, 0.02, 9.0, 4)
    variar(cu, 0.2, 6.0, 7); p.append(cu)
    for z in (0.75, 1.05, 1.22): p.append(torno([(0.245, z), (0.26, z), (0.26, z + 0.04), (0.245, z + 0.04)], N(10, 7, 5), 'liso', '#7a3a22'))   # cuerdas
    p.append(esfera((0, 0, 1.47), 0.17, N(2, 1, 1), (1, 1, 1.05), marca='liso', color='#d8c08a'))   # cabeza de saco
    if _L[0] < 2:
        for sx in (-1, 1): p.append(esfera((sx * 0.06, -0.15, 1.5), 0.025, 1, (1, 1, 1), marca='liso', color='#1c140e'))
        p.append(caja(0.1, 0.01, 0.015, (0, -0.165, 1.41), marca='liso', color='#1c140e'))
        p.append(esfera((0, -0.24, 0.98), 0.11, 1, (1, 0.25, 1), marca='liso', color='#b83228'))   # diana en el pecho
        p.append(esfera((0, -0.262, 0.98), 0.05, 1, (1, 0.25, 1), marca='liso', color='#f3e6c0'))
    p.append(tubo([(-0.55, 0, 1.12), (0.55, 0, 1.12)], 0.045, N(6, 5, 4), 'brazo', 'madera', MADERA))   # brazos
    return _acabar(p, 'm_muneco', base=0.15)


@objeto('m_trofeos', (1600, 700, 320), ao_dist=0.8)
def m_trofeos():
    W, D, H = 1.3, 0.45, 1.75
    p = [caja(W, D, 0.5, (0, 0, 0.25), color=MADERA_OSC, bisel=0.02, tono=0.12)]
    p.append(caja(W, 0.04, H - 0.5, (0, D / 2 - 0.02, 0.5 + (H - 0.5) / 2), color=MADERA_OSC))
    for sx in (-1, 1): p.append(caja(0.06, D, H - 0.5, (sx * (W / 2 - 0.03), 0, 0.5 + (H - 0.5) / 2), color=MADERA))
    p.append(caja(W + 0.1, D + 0.06, 0.08, (0, 0, H + 0.04), color=MADERA_CLARA, bisel=0.02))
    p.append(caja(W - 0.1, D - 0.06, 0.03, (0, 0, 1.12), color=MADERA_CLARA))
    p.append(caja(W - 0.1, 0.05, 0.35, (0, D / 2 - 0.06, 1.0), marca='liso', color='#3a1a3a'))   # terciopelo
    # copa dorada, gema, escudo y medalla
    p.append(torno([(0, 0.5), (0.09, 0.5), (0.03, 0.56), (0.03, 0.66), (0.12, 0.72), (0.13, 0.86), (0.11, 0.86), (0.0, 0.76)], N(10, 7, 5), 'liso', '#e3b25b', loc=(-0.38, 0, 0.0)))
    p.append(esfera((0.0, 0, 0.62), 0.09, 1, (1, 1, 1.3), marca='emisivo', color='#3fd6b4'))
    p.append(caja(0.08, 0.08, 0.1, (0, 0, 0.53), marca='liso', color='#e3b25b'))
    esc = esfera((0.38, 0.12, 0.75), 0.2, N(2, 1, 1), (1, 0.25, 1.15), marca='liso', color='#2d4a8a'); p.append(esc)
    p.append(caja(0.05, 0.02, 0.3, (0.38, 0.06, 0.75), marca='liso', color='#e3b25b'))
    p.append(esfera((-0.3, 0.12, 1.32), 0.08, 1, (1, 0.25, 1), marca='emisivo', color='#ffd27a'))
    p.append(esfera((0.25, 0.12, 1.32), 0.08, 1, (1, 0.25, 1), marca='liso', color='#c0c0c8'))
    return _acabar(p, 'm_trofeos')
