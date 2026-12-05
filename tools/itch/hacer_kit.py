# Kit para la página de itch.io (y IndieDB): portada 630x500, banner y capturas.
# Uso: python tools/itch/hacer_kit.py   -> tools/itch/kit/
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

R = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(R, '..', '..'))
OUT = os.path.join(R, 'kit')
os.makedirs(OUT, exist_ok=True)
F = 'C:/Windows/Fonts/'
def fuente(n, t): return ImageFont.truetype(F + n, t)
def a(p): return os.path.join(RAIZ, p)

def recorte(img, w, h, cy=0.5):
    """Recorta al tamaño w x h llenando todo (como background-size: cover)."""
    s = max(w / img.width, h / img.height)
    im = img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)
    x = (im.width - w) // 2
    y = int((im.height - h) * cy)
    return im.crop((x, y, x + w, y + h))

def degradado(img, desde, alto, alfa=235):
    capa = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(capa)
    for i in range(alto):
        y = desde + i
        d.line([(0, y), (img.width, y)], fill=(8, 18, 14, int(alfa * i / alto)))
    d.rectangle([0, desde + alto, img.width, img.height], fill=(8, 18, 14, alfa))
    return Image.alpha_composite(img.convert('RGBA'), capa)

def texto(d, xy, t, f, color, ancla='mm', borde=4):
    d.text(xy, t, font=f, fill=color, anchor=ancla, stroke_width=borde, stroke_fill=(10, 14, 12))

# 1) Portada 630x500 (la que sale en el listado de itch.io)
base = recorte(Image.open(a('assets/capturas/origins-plaza.jpg')), 630, 500, 0.45)
im = degradado(base, 250, 140)
d = ImageDraw.Draw(im)
texto(d, (315, 352), 'DUENDE QUEST', fuente('georgiab.ttf', 70), '#ffd54a', borde=5)
texto(d, (315, 412), 'MMORPG gratis · 3D y 2D', fuente('segoeuib.ttf', 30), '#ffffff', borde=3)
texto(d, (315, 456), 'Sin descargas · navegador y celular', fuente('segoeuib.ttf', 22), '#a7f3d0', borde=2)
im.convert('RGB').save(os.path.join(OUT, '01-portada-630x500.png'))

# 2) Banner de la página 960x300
base = recorte(Image.open(a('assets/capturas/origins-plaza-noche.jpg')), 960, 300, 0.55)
capa = Image.new('RGBA', base.size, (8, 18, 14, 110))
im = Image.alpha_composite(base.convert('RGBA'), capa)
d = ImageDraw.Draw(im)
texto(d, (480, 125), 'DUENDE QUEST', fuente('georgiab.ttf', 92), '#ffd54a', borde=6)
texto(d, (480, 210), 'El MMORPG de duendes hecho en Perú', fuente('segoeuib.ttf', 36), '#ffffff', borde=3)
im.convert('RGB').save(os.path.join(OUT, '02-banner-960x300.png'))

# 3) Capturas (itch.io las muestra a la derecha; horizontales se ven mejor)
caps = [
    ('assets/capturas/origins-plaza.jpg', '03-captura-3d-plaza'),
    ('assets/capturas/mmo-dragon-acantilados.png', '04-captura-2d-dragon'),
    ('assets/capturas/mmo-pueblo-jugadores.png', '05-captura-2d-pueblo'),
    ('assets/capturas/mmo-jefe-selva.png', '06-captura-2d-jefe'),
    ('assets/capturas/mmo-cavernas-combate.png', '07-captura-2d-cavernas'),
    ('assets/capturas/origins-plaza-noche.jpg', '08-captura-3d-noche'),
]
for src, nom in caps:
    Image.open(a(src)).convert('RGB').save(os.path.join(OUT, nom + '.png'))
# Las tarjetas verticales del canal también sirven (jefe, vuela, rey...)
for n in ['jefe', 'vuela', 'rey', 'secretos']:
    Image.open(a('assets/canal/%s.jpg' % n)).convert('RGB').save(os.path.join(OUT, '09-tarjeta-%s.png' % n))
print('Kit en', OUT)
