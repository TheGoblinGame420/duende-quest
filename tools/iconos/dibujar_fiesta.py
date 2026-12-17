# v498: iconos de las fiestas (moneda de cada evento y objetos de su tienda), dibujados por código
# con el mismo marco verde de los iconos pintados (assets/items/iconos/*.png, 64 px).
# Uso: python tools/iconos/dibujar_fiesta.py [nombre ...]   (sin nombres: todos)
import math, sys, os
from PIL import Image, ImageDraw, ImageFilter

T = 256          # se dibuja grande y se reduce a 64 (bordes suaves)
SAL = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'items', 'iconos')


def marco():
    im = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((6, 6, T - 7, T - 7), 34, fill=(20, 46, 30, 255), outline=(12, 26, 18, 255), width=8)
    # fondo con degradado radial suave
    fondo = Image.new('RGBA', (T, T), (26, 58, 36, 255))
    fd = ImageDraw.Draw(fondo)
    for r in range(110, 0, -4):
        k = r / 110
        fd.ellipse((T / 2 - r, T / 2 - r - 8, T / 2 + r, T / 2 + r - 8), fill=(int(28 + 40 * (1 - k)), int(62 + 50 * (1 - k)), int(40 + 24 * (1 - k)), 255))
    mask = Image.new('L', (T, T), 0)
    ImageDraw.Draw(mask).rounded_rectangle((16, 16, T - 17, T - 17), 26, fill=255)
    im.paste(fondo, (0, 0), mask)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((14, 14, T - 15, T - 15), 28, outline=(96, 140, 66, 255), width=6)
    d.rounded_rectangle((22, 22, T - 23, T - 23), 22, outline=(56, 96, 50, 255), width=3)
    return im


def sombra(capa):
    a = capa.split()[3].point(lambda v: 150 if v > 0 else 0)
    s = Image.new('RGBA', capa.size, (0, 0, 0, 0)); s.putalpha(a)
    s = s.filter(ImageFilter.GaussianBlur(7))
    o = Image.new('RGBA', capa.size, (0, 0, 0, 0)); o.paste(s, (5, 9), s)
    return o


def brillo(d, x, y, r=10):
    d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 255, 255, 200))


def esfera(d, cx, cy, r, base, osc, cla):
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=osc)
    d.ellipse((cx - r + 3, cy - r + 1, cx + r - 6, cy + r - 8), fill=base)
    d.ellipse((cx - r * .55, cy - r * .6, cx - r * .05, cy - r * .15), fill=cla)


def linea(d, pts, col, w):
    d.line(pts, fill=col, width=w, joint='curve')
    for x, y in (pts[0], pts[-1]):
        d.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill=col)


# ── objetos ──
def regalos(d):
    d.rectangle((62, 112, 194, 206), fill=(170, 30, 40)); d.rectangle((62, 112, 128, 206), fill=(204, 46, 52))
    d.rectangle((54, 90, 202, 120), fill=(220, 50, 58)); d.rectangle((54, 112, 202, 120), fill=(150, 24, 34))
    d.rectangle((116, 90, 140, 206), fill=(250, 210, 90)); d.rectangle((116, 90, 124, 206), fill=(255, 236, 150))
    d.ellipse((76, 50, 128, 96), outline=(250, 210, 90), width=12); d.ellipse((128, 50, 180, 96), outline=(250, 210, 90), width=12)
    d.ellipse((116, 78, 140, 100), fill=(255, 226, 120)); brillo(d, 78, 132, 7)


def calabazas(d):
    for cx, r, c in ((86, 52, (214, 104, 24)), (170, 52, (214, 104, 24)), (128, 58, (240, 128, 34))):
        d.ellipse((cx - r, 150 - r * 1.05, cx + r, 150 + r * .95), fill=(170, 74, 14)); d.ellipse((cx - r + 5, 150 - r, cx + r - 6, 150 + r * .85), fill=c)
    d.rounded_rectangle((120, 70, 136, 100), 4, fill=(84, 120, 40)); d.polygon([(136, 80), (170, 66), (150, 92)], fill=(110, 170, 60))
    d.polygon([(100, 132), (116, 132), (108, 118)], fill=(60, 20, 0)); d.polygon([(140, 132), (156, 132), (148, 118)], fill=(60, 20, 0))
    d.chord((98, 146, 158, 186), 0, 180, fill=(60, 20, 0)); brillo(d, 96, 120, 8)


def tantas(d):
    d.ellipse((74, 60, 182, 214), fill=(170, 104, 50)); d.ellipse((80, 64, 176, 206), fill=(226, 166, 96))
    d.ellipse((96, 70, 160, 130), fill=(244, 214, 170)); d.ellipse((102, 74, 154, 124), fill=(250, 226, 190))
    d.ellipse((112, 92, 122, 102), fill=(50, 30, 20)); d.ellipse((134, 92, 144, 102), fill=(50, 30, 20)); d.arc((114, 98, 142, 116), 20, 160, fill=(200, 60, 60), width=4)
    for i, c in enumerate([(220, 40, 60), (250, 200, 60), (60, 160, 230), (230, 90, 200)]):
        y = 140 + i * 15; d.rounded_rectangle((90, y, 166, y + 10), 5, fill=c)
    brillo(d, 104, 160, 7)


def mazorcas(d):
    d.polygon([(128, 214), (70, 120), (96, 116), (128, 190)], fill=(104, 160, 60)); d.polygon([(128, 214), (186, 120), (160, 116), (128, 190)], fill=(80, 140, 50))
    d.ellipse((96, 48, 160, 200), fill=(70, 20, 110))
    for y in range(60, 196, 13):
        w = 28 * math.sin(math.pi * (y - 48) / 152) + 2
        for k in range(-2, 3):
            x = 128 + k * w / 2.5
            d.ellipse((x - 7, y - 6, x + 7, y + 6), fill=(150, 70, 200) if (k + y // 13) % 2 else (122, 48, 176))
    brillo(d, 112, 84, 7)


def conchas(d):
    pts = [(128, 206)]
    for i in range(0, 181, 6):
        a = math.radians(180 + i); pts.append((128 + 92 * math.cos(a), 140 + 88 * math.sin(a)))
    d.polygon(pts, fill=(250, 170, 150));
    for i in range(1, 9):
        a = math.radians(180 + i * 20); d.line([(128, 200), (128 + 88 * math.cos(a), 140 + 84 * math.sin(a))], fill=(220, 120, 110), width=5)
    d.polygon([(102, 206), (154, 206), (140, 186), (116, 186)], fill=(240, 150, 130)); brillo(d, 100, 90, 8)


def mascaras(d):
    d.chord((44, 62, 212, 212), 180, 360, fill=(230, 60, 140)); d.pieslice((44, 72, 212, 196), 0, 180, fill=(210, 40, 120))
    d.ellipse((74, 108, 118, 138), fill=(30, 10, 40)); d.ellipse((138, 108, 182, 138), fill=(30, 10, 40))
    for x, c in ((60, (250, 210, 80)), (128, (80, 200, 240)), (196, (250, 210, 80))): d.ellipse((x - 9, 80, x + 9, 98), fill=c)
    d.polygon([(186, 70), (226, 30), (214, 74)], fill=(120, 220, 120)); d.polygon([(196, 76), (240, 52), (218, 88)], fill=(250, 200, 60))
    brillo(d, 80, 90, 7)


def uvas(d):
    d.line([(128, 44), (128, 76)], fill=(110, 70, 30), width=8)
    d.polygon([(132, 60), (186, 44), (170, 84)], fill=(90, 170, 60))
    for (x, y) in [(96, 92), (128, 88), (160, 92), (80, 122), (112, 122), (144, 122), (176, 122), (96, 152), (128, 152), (160, 152), (112, 182), (144, 182), (128, 208)]:
        esfera(d, x, y, 20, (140, 90, 220), (80, 40, 140), (200, 170, 250))


def palmas(d):
    linea(d, [(128, 216), (124, 150), (128, 50)], (140, 110, 50), 8)
    for k in range(9):
        y = 70 + k * 15; L = 60 - k * 3
        d.polygon([(127, y), (127 - L, y - 18), (127 - L * .7, y + 4)], fill=(150, 196, 90) if k % 2 else (120, 170, 70))
        d.polygon([(129, y), (129 + L, y - 18), (129 + L * .7, y + 4)], fill=(120, 170, 70) if k % 2 else (150, 196, 90))
    d.rounded_rectangle((102, 196, 154, 210), 6, fill=(200, 60, 60))


def estrella(d, cx, cy, R, r, col, osc=None):
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5; q = R if i % 2 == 0 else r
        pts.append((cx + q * math.cos(a), cy + q * math.sin(a)))
    if osc: d.polygon([(x + 3, y + 4) for x, y in pts], fill=osc)
    d.polygon(pts, fill=col)


def estrellas(d):
    d.polygon([(150, 104), (40, 210), (60, 220), (164, 130)], fill=(120, 200, 250, 160))
    d.polygon([(150, 110), (60, 196), (70, 202), (160, 124)], fill=(220, 240, 255, 220))
    estrella(d, 160, 96, 56, 24, (255, 220, 70), (200, 150, 20)); estrella(d, 156, 92, 30, 13, (255, 244, 170))
    for x, y in ((60, 70), (206, 176), (84, 120)): estrella(d, x, y, 10, 4, (255, 255, 220))


def cometas(d):
    q = [(128, 40), (198, 110), (128, 190), (58, 110)]
    d.polygon(q, fill=(34, 180, 220)); d.polygon([q[0], q[1], (128, 110)], fill=(240, 80, 90)); d.polygon([q[2], q[3], (128, 110)], fill=(250, 210, 70))
    d.line([q[0], q[2]], fill=(90, 50, 20), width=5); d.line([q[1], q[3]], fill=(90, 50, 20), width=5)
    pts = [(128 + 14 * math.sin(t / 6) + t * .3, 190 + t) for t in range(0, 50, 2)]
    d.line(pts, fill=(250, 240, 220), width=4)
    for i, (x, y) in enumerate(pts[3::6]): d.polygon([(x, y), (x - 12, y - 8), (x - 12, y + 8)], fill=[(240, 80, 90), (250, 210, 70), (34, 180, 220), (120, 220, 120)][i % 4])


def soles(d):
    for i in range(16):
        a = i * math.pi / 8; R = 96 if i % 2 == 0 else 78
        d.polygon([(128 + 46 * math.cos(a - .2), 128 + 46 * math.sin(a - .2)), (128 + R * math.cos(a), 128 + R * math.sin(a)), (128 + 46 * math.cos(a + .2), 128 + 46 * math.sin(a + .2))], fill=(240, 160, 30))
    esfera(d, 128, 128, 56, (255, 200, 50), (210, 130, 20), (255, 236, 150))
    d.ellipse((106, 112, 118, 126), fill=(120, 60, 10)); d.ellipse((138, 112, 150, 126), fill=(120, 60, 10)); d.arc((104, 120, 152, 158), 20, 160, fill=(120, 60, 10), width=5)


def fuegos(d):
    for cx, cy, R, c in ((110, 104, 70, (255, 80, 80)), (170, 150, 46, (255, 220, 80)), (80, 170, 36, (120, 220, 255))):
        for i in range(16):
            a = i * math.pi / 8
            d.line([(cx + R * .25 * math.cos(a), cy + R * .25 * math.sin(a)), (cx + R * math.cos(a), cy + R * math.sin(a))], fill=c, width=6)
            d.ellipse((cx + R * math.cos(a) - 5, cy + R * math.sin(a) - 5, cx + R * math.cos(a) + 5, cy + R * math.sin(a) + 5), fill=(255, 255, 230))
        d.ellipse((cx - 8, cy - 8, cx + 8, cy + 8), fill=(255, 255, 255))


def semillas(d):
    d.chord((60, 150, 196, 230), 180, 360, fill=(110, 70, 36)); d.rectangle((60, 188, 196, 214), fill=(110, 70, 36)); d.chord((66, 156, 190, 214), 180, 360, fill=(140, 92, 50))
    linea(d, [(128, 176), (126, 130), (130, 92)], (90, 160, 50), 9)
    d.ellipse((70, 78, 130, 120), fill=(110, 190, 60)); d.ellipse((128, 62, 194, 106), fill=(130, 210, 70))
    d.line([(80, 98), (126, 96)], fill=(80, 140, 40), width=3); d.line([(134, 86), (184, 82)], fill=(90, 160, 50), width=3)
    for x in (96, 128, 160): d.ellipse((x - 9, 190, x + 9, 204), fill=(230, 190, 110))


def flores(d):
    linea(d, [(128, 220), (128, 140)], (80, 150, 50), 9); d.ellipse((132, 160, 180, 186), fill=(100, 180, 60))
    for i in range(6):
        a = i * math.pi / 3; x, y = 128 + 40 * math.cos(a), 104 + 40 * math.sin(a)
        d.ellipse((x - 28, y - 28, x + 28, y + 28), fill=(236, 110, 170)); d.ellipse((x - 22, y - 24, x + 18, y + 14), fill=(250, 160, 200))
    esfera(d, 128, 104, 22, (255, 210, 60), (220, 150, 20), (255, 240, 160))


def titulo(d):
    # medallón dorado con cinta: el título exclusivo de la fiesta
    d.polygon([(92, 140), (70, 226), (102, 208), (118, 232), (126, 150)], fill=(200, 40, 60)); d.polygon([(164, 140), (186, 226), (154, 208), (138, 232), (130, 150)], fill=(170, 30, 50))
    esfera(d, 128, 112, 66, (240, 190, 60), (170, 110, 20), (255, 236, 150))
    d.ellipse((80, 64, 176, 160), outline=(190, 130, 30), width=6)
    estrella(d, 128, 114, 38, 16, (255, 246, 200), (190, 130, 30))


def farol(d):
    d.arc((100, 30, 156, 86), 180, 360, fill=(70, 60, 60), width=8)
    d.rounded_rectangle((84, 66, 172, 86), 6, fill=(200, 40, 40)); d.rounded_rectangle((84, 190, 172, 210), 6, fill=(200, 40, 40))
    luz = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    ImageDraw.Draw(luz).ellipse((40, 60, 216, 220), fill=(255, 190, 80, 120))
    d._image.alpha_composite(luz.filter(ImageFilter.GaussianBlur(18)))
    d.ellipse((70, 78, 186, 202), fill=(230, 60, 40)); d.ellipse((80, 84, 176, 196), fill=(255, 110, 60)); d.ellipse((100, 96, 156, 180), fill=(255, 200, 110))
    for x in (100, 128, 156): d.line([(x, 82), (x, 198)], fill=(190, 40, 30), width=3)
    d.line([(128, 210), (128, 236)], fill=(250, 210, 80), width=5); d.ellipse((120, 230, 136, 244), fill=(250, 210, 80))


def pergamino(d):
    d.rounded_rectangle((70, 66, 186, 194), 10, fill=(236, 210, 160)); d.rectangle((70, 66, 186, 80), fill=(214, 182, 128))
    for y in range(98, 180, 16): d.line([(88, y), (168 - (y % 3) * 8, y)], fill=(150, 110, 70), width=5)
    for y in (58, 190):
        d.rounded_rectangle((54, y, 202, y + 22), 11, fill=(180, 130, 70)); d.rounded_rectangle((58, y + 3, 198, y + 10), 5, fill=(214, 170, 100))
        d.ellipse((44, y - 2, 70, y + 24), fill=(130, 80, 40)); d.ellipse((186, y - 2, 212, y + 24), fill=(130, 80, 40))
    d.ellipse((140, 150, 184, 194), fill=(190, 30, 40)); d.ellipse((148, 158, 176, 186), fill=(220, 60, 60))
    brillo(d, 90, 92, 6)


DIB = {'fi_' + k: v for k, v in dict(regalos=regalos, calabazas=calabazas, tantas=tantas, mazorcas=mazorcas, conchas=conchas, mascaras=mascaras, uvas=uvas,
       palmas=palmas, estrellas=estrellas, cometas=cometas, soles=soles, fuegos=fuegos, semillas=semillas, flores=flores, titulo=titulo, farol=farol, pergamino=pergamino).items()}


def hacer(n):
    capa = Image.new('RGBA', (T, T), (0, 0, 0, 0)); d = ImageDraw.Draw(capa); DIB[n](d)
    # contorno oscuro para que se lea sobre el fondo
    a = capa.split()[3].filter(ImageFilter.MaxFilter(9)); borde = Image.new('RGBA', (T, T), (14, 22, 14, 255)); borde.putalpha(a)
    im = marco(); im.alpha_composite(sombra(capa)); im.alpha_composite(borde); im.alpha_composite(capa)
    im = im.resize((64, 64), Image.LANCZOS)
    im.save(os.path.join(SAL, n + '.png'), optimize=True)
    return n


if __name__ == '__main__':
    for n in (sys.argv[1:] or DIB): print(hacer(n))
