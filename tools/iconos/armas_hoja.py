# Recorta la fila de 4 armas de Gemini (fondo verde) en assets/armas/<id>.webp (192x192).
# Uso: python tools/iconos/armas_hoja.py tools/iconos/fuentes/armas_hoja.jpg
import sys
from PIL import Image, ImageFilter
IDS = ['katana', 'dagas', 'odachi', 'chispa']
im = Image.open(sys.argv[1]).convert('RGB'); W, H = im.size
px = im.load(); a = Image.new('L', im.size, 0); pa = a.load()
for y in range(H):
    for x in range(W):
        r, g, b = px[x, y]; v = g - max(r, b)
        pa[x, y] = 0 if v > 90 else 255 if v < 35 else int(255 * (90 - v) / 55)
        if v > 0: px[x, y] = (r, max(r, b) + min(v, 20) // 4, b)
a = a.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.6))
rgba = im.copy(); rgba.putalpha(a)
for c, id in enumerate(IDS):
    cel = rgba.crop((c * W // 4, 0, (c + 1) * W // 4, H))
    cel = cel.crop(cel.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
    w, h = cel.size; k = 180 / max(w, h)
    cel = cel.resize((round(w * k), round(h * k)), Image.LANCZOS)
    out = Image.new('RGBA', (192, 192), (0, 0, 0, 0)); out.alpha_composite(cel, ((192 - cel.width) // 2, (192 - cel.height) // 2))
    out.save(f'assets/armas/{id}.webp', quality=90, method=6)
print('ok')
