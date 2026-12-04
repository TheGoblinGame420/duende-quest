# Tarjetas 1080x1350 para el post diario del canal (functions/mmo/grupo.js, CANAL_TEMAS).
# Sale de los tráileres 9:16 (promo/trailer_*_9x16.mp4, tools/promo/trailers916.mjs).
# Uso: python tools/canal/tarjetas.py   → assets/canal/<tema>.jpg
import subprocess, tempfile, os
from PIL import Image, ImageDraw, ImageFont
F = 'C:/Windows/Fonts/'
def fuente(n, t): return ImageFont.truetype(F + n, t)
ESCENAS = {   # tema: (video, segundo, titular propio o None)
  'rey':      ('promo/trailer_2d_9x16.mp4', 0.5, None),
  'estilo':   ('promo/trailer_3d_9x16.mp4', 3, None),
  'trucos':   ('promo/trailer_2d_9x16.mp4', 9, None),
  'navidad':  ('promo/trailer_2d_9x16.mp4', 13, None),
  'vuela':    ('promo/trailer_3d_9x16.mp4', 9, None),
  'jefe':     ('promo/trailer_3d_9x16.mp4', 14.5, None),
  'secretos': ('promo/trailer_2d_9x16.mp4', 6.5, ('4 SECRETOS', '10 RUNAS ESCONDIDAS', '¿Cuántos encontrarás tú?')),
}
def centrado(d, y, txt, f, color, borde=8):
    w = d.textlength(txt, font=f)
    d.text(((1080 - w) / 2, y), txt, font=f, fill=color, stroke_width=borde, stroke_fill='#000')
def tarjeta(tema, video, seg, tit):
    tmp = os.path.join(tempfile.gettempdir(), 'dq_canal_' + tema + '.png')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(seg), '-i', video, '-frames:v', '1', tmp], check=True)
    im = Image.open(tmp).convert('RGB').crop((0, 250, 1080, 1600))
    d = ImageDraw.Draw(im, 'RGBA')
    if tit:   # tapa el titulo del trailer con uno propio
        for y in range(0, 560):
            a = 252 if y < 440 else int(252 * (560 - y) / 120)
            d.line([(0, y), (1080, y)], fill=(8, 14, 24, a))
        centrado(d, 70, tit[0], fuente('ariblk.ttf', 128), '#ffd54a', 10)
        centrado(d, 235, tit[1], fuente('ariblk.ttf', 66), '#ffffff', 8)
        f = fuente('segoeuib.ttf', 46); w = d.textlength(tit[2], font=f)
        d.rounded_rectangle(((1080 - w) / 2 - 30, 345, (1080 + w) / 2 + 30, 420), 38, fill=(180, 83, 42, 255))
        d.text(((1080 - w) / 2, 352), tit[2], font=f, fill='#fff')
    # Franja de abajo: siempre lo mismo, para que se reconozca el canal.
    d.rectangle((0, 1350 - 150, 1080, 1350), fill=(7, 33, 22, 240))
    d.line([(0, 1200), (1080, 1200)], fill=(227, 178, 91, 255), width=4)
    centrado(d, 1218, 'JUEGA GRATIS', fuente('ariblk.ttf', 54), '#ffd54a', 0)
    centrado(d, 1290, 'En Telegram y en el navegador · @duendequest_bot', fuente('segoeuib.ttf', 34), '#e5e7eb', 0)
    im.save('assets/canal/' + tema + '.jpg', quality=84, optimize=True, progressive=True)
for k, (v, s, t) in ESCENAS.items(): tarjeta(k, v, s, t)
print('listo:', ', '.join(ESCENAS))
