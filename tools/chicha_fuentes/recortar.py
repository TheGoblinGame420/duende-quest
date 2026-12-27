"""Recorta personajes u objetos en fila sobre fondo verde puro: python recortar.py hoja.jpg alto nombre1 nombre2 ...
Salida: assets/chicha-wars/<nombre>.webp (alto fijo, fondo transparente, sin halo).
FONDO=magenta para hojas sobre magenta; DESTINO=carpeta (relativa a la raiz) y EXT=png|webp; PIXEL=1 escala sin suavizar."""
import sys, os
import numpy as np
from PIL import Image
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
hoja, alto, nombres = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
a = np.asarray(Image.open(hoja).convert('RGB')).astype(np.float32)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
MAG = os.environ.get('FONDO') == 'magenta'
v = (np.minimum(r, b) - g) if MAG else (g - np.maximum(r, b))   # cuánto color de fondo hay
alfa = np.clip(1 - (v - 40) / 80, 0, 1)        # >120 transparente, <40 opaco
if MAG:   # quita el halo magenta: baja r y b hasta g
    a[..., 0] = np.where(v > 0, np.minimum(r, g * 1.05 + 10), r); a[..., 2] = np.where(v > 0, np.minimum(b, g * 1.05 + 10), b)
else:
    a[..., 1] = np.where(v > 0, np.minimum(g, np.maximum(r, b) * 1.05), g)
cols = (alfa > .5).sum(0) > 3
# cortes: la columna más vacía cerca de cada k*W/N; luego se recorta cada tramo a su figura
cnt = (alfa > .5).sum(0); W = len(cnt); N = len(nombres); cortes = [0]
for k in range(1, N):
    c = k * W // N; w = W // (3 * N)
    cortes.append(c - w + int(np.argmin(cnt[c - w:c + w])))
cortes.append(W)
# cada pieza suelta (mano, brillo) va con la figura donde cae su centro
from scipy import ndimage
lab, n = ndimage.label(alfa > .08)
cx = ndimage.center_of_mass(np.ones_like(alfa), lab, range(1, n + 1))
duenio = np.zeros(n + 1, int) - 1
for k, (yy, xx) in enumerate(cx, 1):
    duenio[k] = max(0, min(N - 1, int(np.searchsorted(cortes, xx, side='right')) - 1))
rgba = np.dstack([a, alfa * 255]).clip(0, 255).astype(np.uint8)
for q, n in enumerate(nombres):
    m = duenio[lab] == q
    xs = np.where(m.any(0))[0]; x0, x1 = xs[0], xs[-1] + 1
    sub = rgba[:, x0:x1].copy(); sub[..., 3] = np.where(m[:, x0:x1], sub[..., 3], 0)
    # fuera del tramo propio no debe quedar nada del vecino
    filas = np.where((sub[..., 3] > 127).sum(1) > 2)[0]
    im = Image.fromarray(sub[filas[0]:filas[-1] + 1])
    im = im.resize((round(im.width * alto / im.height), alto), Image.NEAREST if os.environ.get('PIXEL') else Image.LANCZOS)
    dest = os.path.join(RAIZ, *(os.environ.get('DESTINO', 'assets/chicha-wars').split('/')))
    ext = os.environ.get('EXT', 'webp')
    im.save(os.path.join(dest, n + '.' + ext), **({'quality': 92} if ext == 'webp' else {}))
    print('ok', n, im.size)
