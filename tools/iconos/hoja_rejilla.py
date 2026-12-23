# Recorta una hoja en rejilla de Gemini (fondo verde puro) en iconos de 64x64 con transparencia.
# Fondo magenta (para iconos verdes): variable de entorno FONDO=magenta.
# Uso: python tools/iconos/hoja_rejilla.py <hoja.jpg> <columnas> <filas> <carpeta> nombre1 nombre2 ...  ('-' salta una celda)
import sys, os
MAG = os.environ.get("FONDO") == "magenta"
from PIL import Image, ImageFilter
hoja, C, F, dest, nombres = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4], sys.argv[5:]
im = Image.open(hoja).convert('RGB'); W, H = im.size
px = im.load(); a = Image.new('L', im.size, 0); pa = a.load()
for y in range(H):
    for x in range(W):
        r, g, b = px[x, y]; v = (min(r, b) - g) if MAG else (g - max(r, b))
        pa[x, y] = 0 if v > 90 else 255 if v < 35 else int(255 * (90 - v) / 55)
        if v > 0 and not MAG: px[x, y] = (r, max(r, b) + min(v, 20) // 4, b)
        if v > 0 and MAG: px[x, y] = (min(r, g + 20), g, min(b, g + 20))
a = a.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.6))
rgba = im.copy(); rgba.putalpha(a)
for i, n in enumerate(nombres):
    if n == '-': continue
    f, c = divmod(i, C)
    cel = rgba.crop((c * W // C, f * H // F, (c + 1) * W // C, (f + 1) * H // F))
    cel = cel.crop(cel.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
    w, h = cel.size; k = 58 / max(w, h)
    cel = cel.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)
    out = Image.new('RGBA', (64, 64), (0, 0, 0, 0)); out.alpha_composite(cel, ((64 - cel.width) // 2, (64 - cel.height) // 2))
    out.save(f'{dest}/{n}.png', optimize=True)
print('ok', len([n for n in nombres if n != '-']))
