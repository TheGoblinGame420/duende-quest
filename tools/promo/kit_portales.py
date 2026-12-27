"""Portadas para portales de juegos (CrazyGames, Poki, itch.io) del Duende Cazador y Chicha Wars (dic-2026).
    python tools/promo/kit_portales.py <foto_cazador_horizontal> <foto_chicha>
Salida: promo/portales/<juego>_<ancho>x<alto>.jpg  (1920x1080, 800x450, 800x1200, 800x800, 630x500)
"""
import os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SAL = os.path.join(RAIZ, 'promo', 'portales'); os.makedirs(SAL, exist_ok=True)
F = 'C:/Windows/Fonts/'; NEGRA = F + 'seguibl.ttf'
TAMS = [(1920, 1080), (800, 450), (800, 1200), (800, 800), (630, 500)]
JUEGOS = {
    'cazador': dict(nombre=['DUENDE', 'CAZADOR'], c=(250, 204, 21), arte=['assets/cazador/heroe.webp', 'assets/cazador/mon/pulpo.webp', 'assets/cazador/mon/hongo.webp'], borroso=2),
    'chicha-wars': dict(nombre=['CHICHA', 'WARS'], c=(232, 121, 249), arte=['assets/chicha-wars/sk_carnaval.webp', 'assets/chicha-wars/duende_pirata.webp', 'assets/chicha-wars/chichera_maestra.webp'], borroso=8),
}

def cubrir(im, w, h):
    caja = im.convert('L').point(lambda v: 255 if v > 14 else 0).getbbox()
    if caja: im = im.crop(caja)
    k = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))

def pegar(img, a, alto, cx, pie):
    a = a.resize((round(a.width * alto / a.height), alto), Image.NEAREST if a.width < 260 else Image.LANCZOS)
    m = Image.new('RGBA', img.size, (0, 0, 0, 0)); m.alpha_composite(a, (int(cx - a.width / 2), int(pie - alto)))
    s = Image.new('RGBA', img.size, (0, 0, 0, 0)); s.putalpha(m.getchannel('A').point(lambda v: v * .55).filter(ImageFilter.GaussianBlur(max(4, alto // 40))))
    return Image.alpha_composite(Image.alpha_composite(img, s), m)

fotos = dict(zip(JUEGOS, sys.argv[1:3]))
for k, j in JUEGOS.items():
    base = Image.open(fotos[k]).convert('RGB')
    arts = [Image.open(os.path.join(RAIZ, a)).convert('RGBA') for a in j['arte']]
    for W, H in TAMS:
        img = cubrir(base, W, H)
        if j['borroso']: img = img.filter(ImageFilter.GaussianBlur(j['borroso'] * W / 1000))
        img = img.convert('RGBA')
        # Viñeta arriba (titulo) y abajo (personajes).
        v = Image.new('L', (1, H))
        for y in range(H): v.putpixel((0, y), int(200 * max(0, 1 - y / (H * .42)) + 120 * max(0, (y - H * .7) / (H * .3))))
        img = Image.alpha_composite(img, Image.merge('RGBA', [Image.new('L', (W, H), 8)] * 3 + [v.resize((W, H))]))
        u = min(W, H)
        pie = H - u * .04
        img = pegar(img, arts[1], int(u * .40), W * .2, pie)
        img = pegar(img, arts[2], int(u * .30), W * .82, pie)
        img = pegar(img, arts[0], int(u * .58), W * .5, pie)
        d = ImageDraw.Draw(img)
        t1 = ImageFont.truetype(NEGRA, int(u * .17)); t2 = ImageFont.truetype(NEGRA, int(u * .15))
        y = u * .05
        for i, (t, f) in enumerate(zip(j['nombre'], (t1, t2))):
            w = d.textlength(t, font=f)
            d.text(((W - w) / 2, y), t, font=f, fill=(255, 255, 255) if i == 0 else j['c'], stroke_width=max(3, int(u * .012)), stroke_fill=(10, 8, 18))
            y += f.size * 1.02
        ruta = os.path.join(SAL, f'{k}_{W}x{H}.jpg')
        img.convert('RGB').save(ruta, quality=90, optimize=True)
        print('ok', ruta)
