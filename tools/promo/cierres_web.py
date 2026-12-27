"""Placas de cierre 1080x1920 para los videos de registro (dic-2026): una por juego.
    python tools/promo/cierres_web.py   -> promo/_web/cierre_<juego>.png
"""
import os, subprocess
from PIL import Image, ImageDraw, ImageFilter, ImageFont

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
WEB = os.path.join(RAIZ, 'promo', '_web')
F = 'C:/Windows/Fonts/'
NEGRA, NEGRITA = F + 'seguibl.ttf', F + 'segoeuib.ttf'
W, H = 1080, 1920
JUEGOS = {
    'mundo':   dict(nombre=['DUENDE QUEST', 'ORIGINS 3D'], toma='c3_vuelo_cumbres', ss=2, ruta='duendequest.com/mundo', c=(167, 139, 250), arte=['assets/skins/skin_cosmico.png']),
    'mmo':     dict(nombre=['DUENDE QUEST', 'CLASSIC 2D'], toma='c2_castillo', ss=2, ruta='duendequest.com/mmo', c=(52, 211, 153), arte=['assets/skins/skin_esmeralda.png']),
    'cazador': dict(nombre=['DUENDE', 'CAZADOR'], toma='caz_jefe', ss=3, ruta='duendequest.com/cazador', c=(250, 204, 21), arte=['assets/cazador/heroe.webp']),
    'chicha':  dict(nombre=['CHICHA', 'WARS'], toma='cw_portada', ss=1, ruta='duendequest.com/chicha-wars', c=(232, 121, 249), arte=['assets/chicha-wars/chichera_maestra.webp', 'assets/chicha-wars/agricultor.webp']),
}

def centrado(d, y, txt, f, color, borde=0):
    w = d.textlength(txt, font=f)
    d.text(((W - w) / 2, y), txt, font=f, fill=color, stroke_width=borde, stroke_fill=(10, 8, 20))

for k, j in JUEGOS.items():
    foto = os.path.join(WEB, '_f.png')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(j['ss']), '-i', os.path.join(WEB, 'tomas', j['toma'] + '.mp4'), '-frames:v', '1', foto], check=True)
    fondo = Image.open(foto).convert('RGB').resize((W, H)).filter(ImageFilter.GaussianBlur(14))
    capa = Image.new('RGBA', (W, H), (8, 10, 18, 150))
    img = Image.alpha_composite(fondo.convert('RGBA'), capa)
    d = ImageDraw.Draw(img)
    y = 300
    for i, t in enumerate(j['nombre']):
        centrado(d, y, t, ImageFont.truetype(NEGRA, 120 if i == 0 else 104), (255, 255, 255) if i == 0 else j['c'], 6); y += 140
    centrado(d, y + 40, 'Gratis · en el navegador · sin descargar', ImageFont.truetype(NEGRITA, 44), (230, 232, 240), 3)
    arts = [Image.open(os.path.join(RAIZ, a)).convert('RGBA') for a in j['arte']]
    n = len(arts)
    for i, a in enumerate(arts):
        esc = 340 / a.height; pix = a.width < 260
        a = a.resize((int(a.width * esc), 340), Image.NEAREST if pix else Image.LANCZOS)
        cx = W / 2 if n == 1 else W / 2 + (i - .5) * 360
        img.alpha_composite(a, (int(cx - a.width / 2), 700))
    d = ImageDraw.Draw(img)
    # botón
    by, bw, bh = 1080, 900, 170
    sombra = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(sombra).rounded_rectangle(((W - bw) / 2, by + 14, (W + bw) / 2, by + bh + 14), 48, fill=(0, 0, 0, 140))
    img = Image.alpha_composite(img, sombra.filter(ImageFilter.GaussianBlur(10))); d = ImageDraw.Draw(img)
    d.rounded_rectangle(((W - bw) / 2, by, (W + bw) / 2, by + bh), 48, fill=(250, 190, 40), outline=(255, 236, 170), width=5)
    centrado(d, by + 42, 'CREA TU CUENTA GRATIS', ImageFont.truetype(NEGRA, 64), (40, 22, 6))
    centrado(d, by + bh + 70, j['ruta'], ImageFont.truetype(NEGRA, 66), (255, 255, 255), 4)
    centrado(d, by + bh + 170, 'Tu progreso queda guardado en tu cuenta', ImageFont.truetype(NEGRITA, 42), (220, 224, 235), 3)
    centrado(d, by + bh + 230, 'Link en el perfil', ImageFont.truetype(NEGRITA, 46), j['c'], 3)
    img.convert('RGB').save(os.path.join(WEB, f'cierre_{k}.png'))
    print('ok', k)
os.remove(os.path.join(WEB, '_f.png'))
