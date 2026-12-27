"""Vistas previas al compartir (og:image, 1200x630) de CLASSIC 2D, Duende Cazador y Chicha Wars (dic-2026).
    python tools/promo/og_juegos.py <foto_2d> <foto_cazador> <foto_chicha>
Las fotos son capturas del juego en horizontal (cualquier tamaño; se recortan a 1200x630).
Salida: assets/og/classic.jpg, assets/og/cazador.jpg, assets/og/chicha-wars.jpg
"""
import os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
F = 'C:/Windows/Fonts/'
NEGRA, NEGRITA = F + 'seguibl.ttf', F + 'segoeuib.ttf'
W, H = 1200, 630
JUEGOS = [
    ('classic', dict(arriba='CLASSIC · MMORPG 2D', nombre=['DUENDE', 'QUEST'], lema=['MMORPG pixel art gratis', 'desde tu celular'],
                     chips='Captura criaturas · Mazmorras · Amigos', c=(52, 211, 153), arte=['assets/skins/skin_esmeralda.png'], borroso=0)),
    ('cazador', dict(arriba='ARCADE · PIXEL ART', nombre=['DUENDE', 'CAZADOR'], lema=['Debilita monstruos', 'y atrápalos con tu red'],
                     chips='5 zonas · Jefes · Colección', c=(250, 204, 21), arte=['assets/cazador/heroe.webp'], borroso=3)),
    ('chicha-wars', dict(arriba='JUEGO DE COCINA Y DEFENSA', nombre=['CHICHA', 'WARS'], lema=['Prepara chicha morada', 'y espanta a los duendes'],
                         chips='Tu puesto · Tu chacra · Pase de temporada', c=(232, 121, 249),
                         arte=['assets/chicha-wars/sk_carnaval.webp', 'assets/chicha-wars/chichera_maestra.webp'], borroso=10)),
]

def cubrir(im, w, h):
    # Fuera los bordes negros (el lienzo del 2D no llena la ventana).
    caja = im.convert('L').point(lambda v: 255 if v > 14 else 0).getbbox()
    if caja: im = im.crop(caja)
    k = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))

fotos = sys.argv[1:4]
for (k, j), foto in zip(JUEGOS, fotos):
    fondo = cubrir(Image.open(foto).convert('RGB'), W, H)
    if j['borroso']: fondo = fondo.filter(ImageFilter.GaussianBlur(j['borroso']))
    img = fondo.convert('RGBA')
    # Degradado oscuro de izquierda a derecha para que el texto se lea.
    deg = Image.new('L', (W, 1))
    for x in range(W): deg.putpixel((x, 0), int(235 * max(0, min(1, 1.25 - x / 620))))
    capa = Image.new('RGBA', (W, H), (8, 10, 18, 255)); capa.putalpha(deg.resize((W, H)))
    img = Image.alpha_composite(img, capa)
    # Personajes a la derecha, con sombra suave.
    arts = [Image.open(os.path.join(RAIZ, a)).convert('RGBA') for a in j['arte']]
    for i, a in enumerate(arts):
        alto = 470 if i == 0 else 400
        a = a.resize((round(a.width * alto / a.height), alto), Image.NEAREST if a.width < 260 else Image.LANCZOS)
        cx = 960 if len(arts) == 1 else (1030 - i * 230)
        m = Image.new('RGBA', (W, H), (0, 0, 0, 0)); m.alpha_composite(a, (int(cx - a.width / 2), H - 40 - alto))
        sombra = Image.new('RGBA', (W, H), (0, 0, 0, 0)); sombra.putalpha(m.getchannel('A').point(lambda v: v * .6).filter(ImageFilter.GaussianBlur(12)))
        img = Image.alpha_composite(Image.alpha_composite(img, sombra), m)
    d = ImageDraw.Draw(img)
    x0 = 64
    d.text((x0, 58), j['arriba'], font=ImageFont.truetype(NEGRITA, 26), fill=j['c'])
    y = 96
    for i, t in enumerate(j['nombre']):
        d.text((x0, y), t, font=ImageFont.truetype(NEGRA, 104), fill=(255, 255, 255) if i == 0 else j['c'], stroke_width=4, stroke_fill=(8, 8, 16)); y += 108
    y += 16
    for t in j['lema']:
        d.text((x0, y), t, font=ImageFont.truetype(NEGRITA, 40), fill=(240, 242, 248), stroke_width=2, stroke_fill=(8, 8, 16)); y += 50
    y += 22
    fb = ImageFont.truetype(NEGRA, 30); txt = 'JUEGA GRATIS · CREA TU CUENTA'
    bw = d.textlength(txt, font=fb) + 60
    d.rounded_rectangle((x0, y, x0 + bw, y + 64), 32, fill=(250, 190, 40), outline=(255, 236, 170), width=3)
    d.text((x0 + 30, y + 13), txt, font=fb, fill=(40, 22, 6))
    d.text((x0, y + 86), j['chips'] + '  ·  Sin descargas', font=ImageFont.truetype(NEGRITA, 24), fill=(210, 214, 226))
    sal = os.path.join(RAIZ, 'assets', 'og', k + '.jpg')
    img.convert('RGB').save(sal, quality=88, optimize=True, progressive=True)
    print('ok', sal, os.path.getsize(sal) // 1024, 'kB')
