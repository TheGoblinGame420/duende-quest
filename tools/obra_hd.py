# Empaqueta 4 texturas pintadas (Gemini) en la textura de obra del 3D (mundo/js/arquitectura.js, vestirKit).
#   R sillares de piedra · G tablas de madera · B tejas / paja · A manchas y musgo
# Cada imagen se pasa a gris, se recorta cuadrada, se hace mosaico (sin costuras) y se lleva
# al rango que espera el shader: en RGB el shader multiplica por 1,6 (0,625 = neutro); en A usa el valor crudo.
# Uso: python tools/obra_hd.py piedra.png madera.png tejas.png manchas.png
# Salida: assets/3d/obra_hd.webp (1024) y assets/3d/obra_hd_512.webp
import sys, os
import numpy as np
from PIL import Image

N = 1024

def gris(ruta):
    im = Image.open(ruta).convert('RGB')
    w, h = im.size
    m = min(w, h)
    im = im.crop(((w - m) // 2, (h - m) // 2, (w - m) // 2 + m, (h - m) // 2 + m)).resize((N, N), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32) / 255.0
    return a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722

def mosaico(a, banda=0.10):
    # Se rueda media baldosa (los bordes pasan a ser el centro, continuo) y la costura que queda
    # en el centro se tapa con la imagen original en una franja estrecha con fundido.
    r = np.roll(np.roll(a, N // 2, 0), N // 2, 1)
    t = np.abs(np.arange(N) - N / 2) / (N * banda)
    w1 = np.clip(1 - t, 0, 1); w1 = w1 * w1 * (3 - 2 * w1)
    m = np.maximum(w1[:, None], w1[None, :])
    return r * (1 - m) + a * m

def rango(a, lo, hi):
    p2, p98 = np.percentile(a, 2), np.percentile(a, 98)
    return np.clip((a - p2) / max(1e-4, p98 - p2), 0, 1) * (hi - lo) + lo

def main():
    if len(sys.argv) < 5:
        print(__doc__ or 'uso: obra_hd.py piedra madera tejas manchas'); sys.exit(1)
    piedra, madera, tejas, manchas = [mosaico(gris(r)) for r in sys.argv[1:5]]
    R = rango(piedra, 0.30, 1.02) / 1.6
    G = rango(madera, 0.34, 1.00) / 1.6
    B = rango(tejas, 0.30, 1.00) / 1.6
    A = rango(manchas, 0.22, 0.92)
    img = np.stack([R, G, B, A], -1)
    out = Image.fromarray((np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA')
    os.makedirs('assets/3d', exist_ok=True)
    out.save('assets/3d/obra_hd.webp', 'WEBP', quality=80, method=6)
    out.resize((512, 512), Image.LANCZOS).save('assets/3d/obra_hd_512.webp', 'WEBP', quality=80, method=6)
    for k, c in zip('RGBA', img.transpose(2, 0, 1)): print(k, 'media %.3f' % c.mean())
    print('listo: assets/3d/obra_hd.webp y obra_hd_512.webp')

if __name__ == '__main__':
    main()
