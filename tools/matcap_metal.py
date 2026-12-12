# Matcap del metal de los personajes 3D (assets/3d/matcap_metal.webp) a partir de una foto de Venice
# de una esfera pulida sobre fondo negro. Busca la esfera (lo que no es fondo), recorta su cuadrado,
# la pasa a gris, pone negro fuera del circulo y deja 128 px. Lo usa DET_GLSL (uMatcap) en modelos.js.
#   python tools/matcap_metal.py <foto.png>
import sys, os
import numpy as np
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SALIDA = os.path.join(RAIZ, 'assets', '3d', 'matcap_metal.webp')

im = Image.open(sys.argv[1]).convert('L')
a = np.asarray(im, dtype=np.float32)
ys, xs = np.where(a > 28)
# la esfera es el bloque grande: percentiles para no coger reflejos sueltos en el suelo
x0, x1 = np.percentile(xs, 1), np.percentile(xs, 99)
y0 = np.percentile(ys, 1)
lado = x1 - x0
cx, cy = (x0 + x1) / 2, y0 + lado / 2
r = lado / 2 * 0.97
caja = (int(cx - r), int(cy - r), int(cx + r), int(cy + r))
m = im.crop(caja).resize((128, 128), Image.LANCZOS)
b = np.asarray(m, dtype=np.float32) / 255.0
yy, xx = np.mgrid[0:128, 0:128]
d = np.hypot(xx - 63.5, yy - 63.5) / 64
b = np.where(d < 1, b, b[64, 64] * 0.3)
b = (b - b.min()) / (b.max() - b.min() + 1e-6)
Image.fromarray((b * 255).astype(np.uint8)).save(SALIDA, 'WEBP', quality=90, method=6)
Image.fromarray((b * 255).astype(np.uint8)).resize((256, 256)).save(os.path.splitext(sys.argv[1])[0] + '_vista.png')
print('ok', SALIDA, os.path.getsize(SALIDA), 'bytes', caja)
