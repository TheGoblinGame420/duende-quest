# Recorta la hoja 5x5 de Gemini (fondo verde) en assets/items/equipo/eq_<ranura>_<tier>.png (64x64).
# Uso: python tools/iconos/equipo_hoja.py tools/iconos/fuentes/equipo_hoja.jpg
import sys
from PIL import Image, ImageFilter
RAN = ['casco', 'armadura', 'botas', 'anillo', 'amuleto']
im = Image.open(sys.argv[1]).convert('RGB'); W, H = im.size
px = im.load(); a = Image.new('L', im.size, 0); pa = a.load()
for y in range(H):
    for x in range(W):
        r, g, b = px[x, y]
        v = g - max(r, b)                     # cuanto "verde de fondo" tiene
        pa[x, y] = 0 if v > 90 else 255 if v < 35 else int(255 * (90 - v) / 55)
        if v > 0:                             # quita el halo verde del borde
            px[x, y] = (r, max(r, b) + min(v, 20) // 4, b)
a = a.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.6))
rgba = im.copy(); rgba.putalpha(a)
for f, ran in enumerate(RAN):
    for c in range(5):
        cel = rgba.crop((c * W // 5, f * H // 5, (c + 1) * W // 5, (f + 1) * H // 5))
        bb = cel.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
        cel = cel.crop(bb); w, h = cel.size; k = 58 / max(w, h)
        cel = cel.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)
        out = Image.new('RGBA', (64, 64), (0, 0, 0, 0))
        out.alpha_composite(cel, ((64 - cel.width) // 2, (64 - cel.height) // 2))
        out.save(f'assets/items/equipo/eq_{ran}_{c}.png', optimize=True)
print('ok')
