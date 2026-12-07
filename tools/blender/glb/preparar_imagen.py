"""Imagen de Venice (fondo morado, texto «the Duente») → personaje sobre fondo blanco, 1024², para Hunyuan3D,
y su «paleta» (sin contorno negro, mediana y pocos colores) para pintar la forma en preparar_glb.py.

    python tools/blender/glb/preparar_imagen.py promo/venice/enemigo_x.png promo/3d/x
    → promo/3d/x_para_3d.png y promo/3d/x_paleta.png
"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
from cazador_venice import limpiar, pulir

ent, sal = sys.argv[1], sys.argv[2]
im = limpiar(ent, sombra=True)
a = np.array(im); r, g, b = [a[:, :, i].astype(int) for i in range(3)]
mor = (r > g * 1.4) & (b > g * 1.4) & (r - g > 40) & (b - g > 40)     # huecos de fondo encerrados (entre brazo y cuerpo)
lab, n = ndimage.label(mor)
if n:
    tam = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
    for k in range(n):
        if tam[k] > 300: a[lab == k + 1, 3] = 0
im = pulir(Image.fromarray(a))
w, h = im.size; L = int(max(w, h) * 1.12)
bg = Image.new('RGB', (L, L), (255, 255, 255)); bg.paste(im, ((L - w) // 2, (L - h) // 2), im)
bg = bg.resize((1024, 1024), Image.LANCZOS); bg.save(sal + '_para_3d.png')
a = np.asarray(bg).astype(int)
blanco = a.min(2) > 235; oscuro = (a.sum(2) < 150) & ~blanco
idx = ndimage.distance_transform_edt(oscuro | blanco, return_distances=False, return_indices=True)
b2 = a.copy(); b2[oscuro] = a[idx[0][oscuro], idx[1][oscuro]]
p = Image.fromarray(b2.astype(np.uint8)).filter(ImageFilter.MedianFilter(9)).quantize(12, method=Image.Quantize.MEDIANCUT).convert('RGB')
c = np.array(p); c[blanco] = 255; Image.fromarray(c).save(sal + '_paleta.png')
print('IMAGEN', sal + '_para_3d.png', im.size)
