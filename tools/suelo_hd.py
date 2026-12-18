# Empaqueta 3 texturas pintadas (Gemini) en la textura de detalle del suelo 3D (mundo/js/terreno.js, vestirSuelo).
#   R hierba y tierra · G roca (vetas y grietas) · B empedrado (juntas oscuras)
# Cada imagen pasa a gris, se recorta cuadrada, se hace mosaico (sin costuras) y se lleva al rango del shader
# (el suelo multiplica por 0,42 + 1,16 · detalle: 0,5 = neutro).
# Uso: python tools/suelo_hd.py hierba.png roca.png empedrado.png [sendero.png]
# (con sendero: assets/3d/camino_col.webp, color sRGB del sendero de tierra, v521)
# Salida: assets/3d/suelo_hd.webp (1024) y assets/3d/suelo_hd_512.webp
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
    r = np.roll(np.roll(a, N // 2, 0), N // 2, 1)
    t = np.abs(np.arange(N) - N / 2) / (N * banda)
    w1 = np.clip(1 - t, 0, 1); w1 = w1 * w1 * (3 - 2 * w1)
    m = np.maximum(w1[:, None], w1[None, :])
    return r * (1 - m) + a * m

def rango(a, lo, hi, p=(2, 98)):
    p2, p98 = np.percentile(a, p[0]), np.percentile(a, p[1])
    return np.clip((a - p2) / max(1e-4, p98 - p2), 0, 1) * (hi - lo) + lo

def main():
    if len(sys.argv) < 4:
        print('uso: suelo_hd.py hierba roca empedrado'); sys.exit(1)
    hierba, roca, emp = [mosaico(gris(r)) for r in sys.argv[1:4]]
    R = rango(hierba, 0.2, 0.9)
    G = rango(roca, 0.14, 0.88)
    B = rango(emp, 0.0, 1.0, (4, 96))
    img = np.stack([R, G, B], -1)
    out = Image.fromarray((np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGB')
    os.makedirs('assets/3d', exist_ok=True)
    out.save('assets/3d/suelo_hd.webp', 'WEBP', quality=82, method=6)
    out.resize((512, 512), Image.LANCZOS).save('assets/3d/suelo_hd_512.webp', 'WEBP', quality=82, method=6)
    # Color de la hierba: el tono relativo a su media (0,5 = neutro, cada canal), para teñir las zonas verdes.
    im = Image.open(sys.argv[1]).convert('RGB'); w, h = im.size; m = min(w, h)
    a = np.asarray(im.crop(((w - m) // 2, (h - m) // 2, (w - m) // 2 + m, (h - m) // 2 + m)).resize((N, N), Image.LANCZOS)).astype(np.float32) / 255.0
    a = np.stack([mosaico(a[..., k]) for k in range(3)], -1)
    lum = (a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722)[..., None]
    rel = a / np.maximum(lum, 1e-3)                    # solo el tono (la luz ya va en R)
    rel = rel / rel.reshape(-1, 3).mean(0)             # media 1 por canal
    rel = 1 + (rel - 1) * 2.2                          # más contraste de tono (de lejos se notaba poco)
    col = Image.fromarray((np.clip(rel * 0.5, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGB')
    col.resize((512, 512), Image.LANCZOS).save('assets/3d/suelo_col.webp', 'WEBP', quality=84, method=6)
    # v522: lo mismo para la roca (liquen, vetas cálidas): tono relativo en roca_col.webp (lo usan las laderas).
    im = Image.open(sys.argv[2]).convert('RGB'); w, h = im.size; m = min(w, h)
    a = np.asarray(im.crop(((w - m) // 2, (h - m) // 2, (w - m) // 2 + m, (h - m) // 2 + m)).resize((N, N), Image.LANCZOS)).astype(np.float32) / 255.0
    a = np.stack([mosaico(a[..., k]) for k in range(3)], -1)
    lum = (a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722)[..., None]
    rel = a / np.maximum(lum, 1e-3); rel = rel / rel.reshape(-1, 3).mean(0); rel = 1 + (rel - 1) * 1.8
    Image.fromarray((np.clip(rel * 0.5, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGB').resize((512, 512), Image.LANCZOS).save('assets/3d/roca_col.webp', 'WEBP', quality=84, method=6)
    if len(sys.argv) > 4:
        im = Image.open(sys.argv[4]).convert('RGB').resize((N, N), Image.LANCZOS)
        a = np.asarray(im).astype(np.float32) / 255.0
        a = np.stack([mosaico(a[..., k]) for k in range(3)], -1)
        Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGB').resize((512, 512), Image.LANCZOS).save('assets/3d/camino_col.webp', 'WEBP', quality=84, method=6)
        im = Image.open(sys.argv[3]).convert('RGB').resize((N, N), Image.LANCZOS)   # color del empedrado
        a = np.asarray(im).astype(np.float32) / 255.0
        a = np.stack([mosaico(a[..., k]) for k in range(3)], -1)
        Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGB').resize((512, 512), Image.LANCZOS).save('assets/3d/emp_col.webp', 'WEBP', quality=84, method=6)
    for k, c in zip('RGB', img.transpose(2, 0, 1)): print(k, 'media %.3f' % c.mean())
    print('listo: assets/3d/suelo_hd.webp y suelo_hd_512.webp')

if __name__ == '__main__':
    main()
