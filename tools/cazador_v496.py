# Arte del dueño para el Duende Cazador (v496): héroes, armas, monstruos y el trébol.
# Fuentes: promo/cazador_v496/ (h_*.jpg héroes, a_* armas, m_* monstruos, p_trebol). Uso: python tools/cazador_v496.py [prefijo...]
# Salida:
#   assets/cazador/skins/<id>.webp     héroe recortado, 200 px de alto (mismo formato que las skins de conjunto)
#   assets/cazador/armas/<id>.webp     arma o poder sin fondo, 96x96
#   assets/cazador/mon/<id>.webp       monstruo sin fondo, ~192 px el lado mayor
# «Mejorar»: fuera el fondo (rembg u2net, ~/.u2net/u2net.onnx) sin halo, fuera motas sueltas, un poco más de color
# y nitidez, y todo centrado al mismo tamaño que el arte que ya tenía el juego.
import sys, os
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter
from scipy import ndimage

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORIG = os.path.join(RAIZ, 'promo', 'cazador_v496')
SK = os.path.join(RAIZ, 'assets', 'cazador', 'skins')
AR = os.path.join(RAIZ, 'assets', 'cazador', 'armas')
MO = os.path.join(RAIZ, 'assets', 'cazador', 'mon')
for d in (SK, AR, MO): os.makedirs(d, exist_ok=True)
_ses = None
def rembg_mask(im):
    global _ses
    from rembg import remove, new_session
    if _ses is None: _ses = new_session('u2net')
    return np.array(remove(im, session=_ses, only_mask=True, post_process_mask=True)) > 130

def limpiar(A, minimo=0.03):
    """Solo las manchas grandes (fuera chispas y briznas sueltas) y sin agujeros pequeños."""
    et, n = ndimage.label(A)
    if n > 1:
        tam = ndimage.sum(A, et, range(1, n + 1))
        A = np.isin(et, [j + 1 for j, t in enumerate(tam) if t > tam.max() * minimo])
    hue = ndimage.binary_fill_holes(A) & ~A
    et, n = ndimage.label(hue)
    for k in range(1, n + 1):
        if (et == k).sum() < 60: A |= (et == k)
    return A

def mejorar(rgb):
    rgb = ImageEnhance.Color(rgb).enhance(1.12)
    rgb = ImageEnhance.Contrast(rgb).enhance(1.05)
    return rgb.filter(ImageFilter.UnsharpMask(radius=1.2, percent=60, threshold=2))

def recortar(rgb, A):
    im = mejorar(rgb).convert('RGBA'); im.putalpha(Image.fromarray((A * 255).astype('uint8')))
    # Borde sin halo: el alfa se come 1 px por dentro (el fondo sangra en el borde de los jpg).
    a = ndimage.binary_erosion(A, iterations=1)
    im.putalpha(Image.fromarray((a * 255).astype('uint8')))
    return im.crop(im.getbbox())

def fondo_claro(rgb):
    """Fondo blanco o casi blanco conectado al borde (dibujos sueltos de armas)."""
    R = np.asarray(rgb).astype(int); lum = R.mean(axis=2); sat = R.max(axis=2) - R.min(axis=2)
    claro = (lum > 222) & (sat < 34)
    et, n = ndimage.label(claro)
    borde = set(np.unique(np.concatenate([et[0], et[-1], et[:, 0], et[:, -1]]))) - {0}
    fondo = np.isin(et, list(borde))
    for k in range(1, n + 1):
        if k not in borde and (et == k).sum() > 900: fondo |= (et == k)   # el hueco del shuriken, del asa…
    return ~fondo

def cuadrado(im, lado, margen=6):
    m = lado - margen * 2; k = m / max(im.size)
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    out = Image.new('RGBA', (lado, lado), (0, 0, 0, 0)); out.paste(im, ((lado - im.width) // 2, (lado - im.height) // 2), im)
    return out

def heroe(f, idn):
    rgb = Image.open(f).convert('RGB')
    R = np.asarray(rgb).astype(int); r, g, b = R[..., 0], R[..., 1], R[..., 2]
    if idn == 'noel':
        A = rembg_mask(rgb)   # fondo azul con nieve: rembg lo hace bien
    else:
        # Selva verde oscura y pasto: rembg confunde la piel verde del duende con el fondo, así que el fondo
        # se busca por color desde los bordes (verde apagado y oscuro, o el pasto claro de abajo).
        lum = (r * 3 + g * 6 + b) / 10
        selva = (g - r >= 6) & (g - b >= 2) & (lum < 112) & (r < 90)
        pasto = (g > 105) & (g - r > 38) & (g - b > 38) & (np.arange(R.shape[0])[:, None] > R.shape[0] * 0.8)
        cand = selva | pasto
        et, n = ndimage.label(cand)
        borde = set(np.unique(np.concatenate([et[0], et[-1], et[:, 0], et[:, -1]]))) - {0}
        A = ~np.isin(et, list(borde))
    A = limpiar(ndimage.binary_opening(A, iterations=1), 0.05)
    im = recortar(rgb, A); k = 200 / im.height
    im.resize((round(im.width * k), 200), Image.LANCZOS).save(os.path.join(SK, idn + '.webp'), quality=92, method=6)
    print('heroe', idn, im.size)

def arma(f, idn):
    rgb = Image.open(f).convert('RGB')
    A = limpiar(ndimage.binary_opening(fondo_claro(rgb), iterations=1), 0.02)
    cuadrado(recortar(rgb, A), 96, 4).save(os.path.join(AR, idn + '.webp'), quality=92, method=6)
    print('arma', idn)

def monstruo(f, idn):
    rgb = Image.open(f).convert('RGB')
    A = limpiar(ndimage.binary_opening(rembg_mask(rgb), iterations=1), 0.04)
    im = recortar(rgb, A); k = 192 / max(im.size)
    im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).save(os.path.join(MO, idn + '.webp'), quality=92, method=6)
    print('mon', idn, im.size)

def trebol(f):
    im = Image.open(f).convert('RGB'); w, h = im.size; c = min(w, h)
    im = im.crop(((w - c) // 2, (h - c) // 2, (w + c) // 2, (h + c) // 2)).resize((96, 96), Image.LANCZOS)
    mejorar(im).save(os.path.join(AR, 'trebol.webp'), quality=92, method=6); print('trebol')

pref = sys.argv[1:] or ['h_', 'a_', 'm_', 'p_']
for nom in sorted(os.listdir(ORIG)):
    base, _ = os.path.splitext(nom); f = os.path.join(ORIG, nom)
    if not any(base.startswith(p) for p in pref): continue
    if base.startswith('h_'): heroe(f, base[2:])
    elif base.startswith('a_'): arma(f, base[2:])
    elif base.startswith('m_'): monstruo(f, base[2:])
    elif base == 'p_trebol': trebol(f)
