# ═══════════════════════════════════════════════════════
# Skins de armadura en CLASSIC (2D): hornea las hojas animadas a partir de las
# laminas del dueño (2-dic-2026), ya recortadas en tools/skins2d/piezas/*.png.
#
#   python tools/skins2d/hornear.py [id...]        (necesita Pillow y numpy)
#
# Salida, por skin:
#   assets/skins/anim_<id>.png   28 cuadros de 172×140, los MISMOS indices que
#                                duende_anim.png (ANIM_IDX en mmo/js/client.js)
#   assets/skins/skin_<id>.png   retrato de 210 px de alto (tienda y ventanas)
#
# Cada duende es una marioneta: cuerpo, dos piernas, brazo con espada y escudo.
# Todo mira a la derecha. Angulos en grados: positivo = hacia delante (derecha)
# para lo que cuelga; en la espada 0 es vertical y positivo la inclina adelante.
# ═══════════════════════════════════════════════════════
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

RAIZ = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
PZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'piezas')
SK = os.path.join(RAIZ, 'assets', 'skins')
CW, CH, N, Z = 172, 140, 28, 4          # celda, cuadros y sobremuestreo
X0, SUELO = CW * Z // 2, CH * Z - 4

def lam(n, caja=None, gira=False):
    im = Image.open(f'{PZ}/{n}.png').convert('RGBA')
    if caja: im = im.crop(caja)
    return im.transpose(Image.FLIP_LEFT_RIGHT) if gira else im

def poli(im, p, dentro=True):
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).polygon([tuple(q) for q in p], fill=255)
    a = np.array(im); mm = np.array(m) > 0
    a[..., 3] = np.where(mm if dentro else ~mm, a[..., 3], 0)
    return Image.fromarray(a)

def limpiar_gris(im):
    """restos del fondo gris claro que quedaron encerrados"""
    a = np.array(im).astype(int); rgb = a[..., :3]; s = rgb.max(2) - rgb.min(2); l = rgb.mean(2)
    from scipy import ndimage as nd
    g = (s < 16) & (l > 128) & (l < 190) & (a[..., 3] > 0); lab, k = nd.label(g)
    if k:
        t = nd.sum(g, lab, range(k + 1)); g = (t > 45)[lab] & g
        a[..., 3] = np.where(nd.binary_dilation(g, iterations=1), 0, a[..., 3])
    return Image.fromarray(a.astype(np.uint8))

def poner(lienzo, im, piv, pos, ang=0, esc=1.0):
    """pega im con su punto piv en pos, girado ang grados (antihorario) y escalado"""
    if im is None: return
    c, s = math.cos(math.radians(ang)), math.sin(math.radians(ang))
    # destino -> origen
    a, b = c / esc, -s / esc; d, e = s / esc, c / esc
    cc = piv[0] - a * pos[0] - b * pos[1]; ff = piv[1] - d * pos[0] - e * pos[1]
    t = im.convert('RGBa').transform(lienzo.size, Image.AFFINE, (a, b, cc, d, e, ff), Image.BILINEAR).convert('RGBA')
    lienzo.alpha_composite(t)

def tono(im, f):
    a = np.array(im).astype(float); a[..., :3] = np.clip(f(a[..., :3]), 0, 255); return Image.fromarray(a.astype(np.uint8))

# ── Cara del Duende Esmeralda: su lamina solo trae piezas (casco sin cara) ──
def cara_goblin():
    T = """
..........kkkkkkkkkkkkk..........
.......kkkggggggggggggggkk.......
.....kkgggggggggggggggggggkk.....
....kdggggggggggggggggggggggk....
...kddgggggggggggggggggggggggk...
...kdggggggggggggggggggggggggk...
..kddggkkkkkkgggggggkkkkkkggggk..
..kdggggddddkkkgggkkkddddggggggk.
..kdgggkkkkkddkgggkddkkkkkgggggk.
..kdggkyyyrykdgggggdkyyyrykggggk.
..kdggkyyyrykdgglgggkyyyrykggggk.
..kdgggkkkkkddglllggdkkkkkgggggk.
..kddggddddddggllllggddddddggggk.
..kddgggggggggglllllggggggggggk..
...kddggggggggdlllllkgggggggggk..
...kddgggggggddgllllkdggggggggk..
...kdddggggggkddgglkkdgggggggk...
....kddggggggdkkkkkddggggggggk...
....kdddgggggggggggggggggggggk...
.....kdddkkkkkkkkkkkkkkkkkggk....
.....kdddgkwkrrrrrrrrrkwkgggk....
......kdddgkwkkkkkkkkkwkgggk.....
.......kdddggkkkkkkkkkgggkk......
........kkddddggggggggggk........
..........kkdddddggggkk..........
............kkkkkkkkk............
""".strip('\n').split('\n')
    T = [T[0]] * 4 + T[1:13] + T[17:]                # ojos mas abajo: la corona tapa la frente
    C = {'k': (12, 20, 12), 'd': (38, 92, 40), 'g': (66, 142, 52), 'l': (116, 190, 78), 'y': (250, 226, 90), 'r': (150, 24, 30), 'w': (245, 240, 214)}
    im = Image.new('RGBA', (len(T[0]), len(T)), (0, 0, 0, 0))
    for y, f in enumerate(T):
        for x, c in enumerate(f):
            if c in C: im.putpixel((x, y), C[c] + (255,))
    return im.resize((im.width * 7, im.height * 7), Image.NEAREST)

# ── Definicion de las cinco marionetas ──
def definir(i):
    if i == 'rubi':
        f = lam('17', (815, 310, 1015, 690), True); w = f.width; M = lambda p: [(w - x, y) for x, y in p]
        del_ = M([(0, 355), (0, 318), (40, 318), (40, 298), (22, 292), (22, 268), (48, 232), (68, 226), (74, 250), (74, 355)])
        tra = M([(103, 250), (150, 216), (165, 250), (199, 300), (199, 356), (140, 356), (150, 322), (118, 292), (106, 268)])
        cu = poli(poli(f, M([(0, 355), (0, 318), (40, 318), (40, 298), (22, 292), (22, 268), (46, 240), (70, 240), (74, 258), (74, 355)]), False), M([(106, 258), (152, 238), (165, 250), (199, 300), (199, 356), (140, 356), (118, 292)]), False)
        cu = poli(cu, M([(40, 168), (60, 168), (60, 180), (40, 180)]), False)
        b = lam('24', (560, 595, 975, 990))
        return dict(alto=342, base=[(w - 100), 345], cuerpo=cu, pA=(poli(f, del_), (w - 66, 246)), pB=(poli(f, tra), (w - 126, 246)),
                    brazo=(poli(b, [(283, 152), (330, 148), (372, 158), (372, 290), (310, 290), (296, 250), (300, 195)]), (312, 168), (335, 268), 1.0), hombro=(116, 168),
                    espada=(lam('24', (170, 530, 345, 1010)), (87, 400), .52), escudo=(lam('24', (610, 34, 927, 490)), (158, 228), .44), pesc=(72, 208), col=(255, 92, 60), col2=(255, 214, 110),
                    especial=dict(im=limpiar_gris(poli(lam('17', (0, 240, 300, 690)), [(224, 250), (300, 100), (300, 450), (224, 450)], False)), base=(140, 418), esc=342 / 328, cuadro=10))
    if i == 'cosmico':
        f = limpiar_gris(lam('18', (0, 300, 262, 670)))
        f = poli(f, [(178, 96), (262, 96), (262, 218), (160, 218), (160, 172), (178, 168)], False)
        del_ = [(128, 262), (150, 240), (176, 262), (176, 300), (196, 325), (196, 345), (124, 345), (124, 318), (130, 300)]
        tra = [(70, 250), (112, 262), (112, 300), (96, 318), (92, 362), (34, 362), (40, 320), (62, 284)]
        cu = poli(poli(f, [(134, 274), (176, 262), (200, 345), (124, 345), (130, 300)], False), [(60, 276), (108, 276), (104, 310), (92, 362), (34, 362), (40, 300)], False)
        b = lam('25', (575, 535, 945, 1000))
        c1 = lam('18', (250, 300, 680, 670)); a = np.array(c1); a[:, 385:] = 0; a[:150, 345:] = 0
        return dict(alto=322, base=[112, 350], cuerpo=cu, pA=(poli(f, del_), (146, 262)), pB=(poli(f, tra), (92, 268)),
                    brazo=(poli(b, [(268, 195), (320, 195), (358, 215), (358, 345), (290, 345), (290, 260), (268, 235)]), (288, 215), (316, 308), .72), hombro=(150, 190),
                    espada=(lam('25', (185, 535, 348, 1010)), (80, 392), .5), escudo=(lam('25', (612, 24, 918, 484)), (153, 230), .42), pesc=(58, 214), col=(96, 226, 255), col2=(232, 252, 255),
                    especial=dict(im=limpiar_gris(Image.fromarray(a)), base=(120, 350), esc=322 / 335, cuadro=12))
    if i == 'sombra':
        f = lam('20', (865, 325, 1015, 670))
        g = np.array(f); rgb = g[..., :3].astype(int); cl = (rgb.mean(2) > 150) & (rgb.max(2) - rgb.min(2) < 40); cl[:255] = False; g[..., 3] = np.where(cl, 0, g[..., 3]); f = Image.fromarray(g)
        del_ = [(78, 250), (118, 244), (122, 262), (132, 290), (134, 322), (74, 322), (74, 285)]
        tra = [(36, 256), (80, 250), (78, 290), (86, 336), (28, 336), (28, 290)]
        cu = poli(f, [(20, 262), (140, 262), (140, 340), (20, 340)], False)
        esp = tono(lam('24', (170, 530, 345, 1010)), lambda c: np.stack([c.mean(2) * .62 + (c[..., 0] > 225) * 120, c.mean(2) * .42, c.mean(2) * .85 + 12], 2))
        return dict(alto=322, base=[78, 330], cuerpo=cu, pA=(poli(f, del_), (98, 250)), pB=(poli(f, tra), (60, 254)),
                    brazo=(poli(f, [(112, 150), (140, 160), (146, 236), (118, 236)]), (122, 158), (132, 222), 1.0), hombro=(116, 158),
                    quita=[(124, 180), (148, 180), (148, 240), (122, 240)], espada=(esp, (87, 400), .5), escudo=None, pesc=None, col=(167, 108, 255), col2=(255, 110, 90), capa=True)
    if i == 'solar':
        xs = [(6, 172), (174, 340), (344, 508), (514, 680), (684, 851), (853, 1020)]
        cs = [limpiar_gris(lam('19', (a, 375, b, 622))) for a, b in xs]
        b = lam('26', (565, 555, 975, 1005))
        return dict(alto=234, base=[88, 240], cuadros=cs, brazo=(poli(b, [(292, 138), (350, 138), (398, 200), (398, 305), (318, 305), (318, 235), (300, 190)]), (322, 160), (355, 262), .44), hombro=(108, 124),
                    espada=(lam('26', (175, 512, 345, 1012)), (84, 418), .36), escudo=None, pesc=None, col=(255, 176, 40), col2=(255, 244, 170))
    if i == 'esmeralda':
        b = lam('21', (575, 600, 965, 1010)); cas = lam('21', (50, 75, 470, 410)); cara = cara_goblin()
        g = np.array(b); rgb = g[..., :3].astype(int); cl = (rgb.mean(2) > 140) & (rgb.max(2) - rgb.min(2) < 24); cl[:225] = False
        from scipy import ndimage as nd
        lab, k = nd.label(cl); t = nd.sum(cl, lab, range(k + 1)); gr = (t > 70)[lab] & cl      # fondo encerrado: fuera; brillos sueltos: verde oscuro
        g[cl] = (30, 60, 36, 255); g[..., 3] = np.where(nd.binary_dilation(gr, iterations=2), 0, g[..., 3]); b = Image.fromarray(g)
        f = Image.new('RGBA', (480, 700), (0, 0, 0, 0)); ox, oy = 45, 280
        izq = [(70, 252), (150, 282), (146, 300), (140, 380), (120, 410), (25, 410), (30, 350), (70, 320)]
        der = [(320, 252), (236, 282), (236, 300), (246, 380), (270, 410), (360, 410), (356, 350), (318, 320)]
        bD = [(262, 124), (300, 124), (345, 140), (388, 230), (388, 290), (306, 290), (286, 190), (266, 172)]
        bI = [(390 - x, y) for x, y in bD]
        cu = b
        for p in (izq, der, bD, bI): cu = poli(cu, p, False)
        ex = .86                                   # algo mas estrecho: de tres cuartos, no de frente
        F = lambda im: im.resize((int(im.width * ex), im.height), Image.BILINEAR)
        f.alpha_composite(F(cu), (ox, oy))
        f.alpha_composite(cara, (ox + 168 - cara.width // 2 + 8, oy + 100 - cara.height + 18))
        k = cas.resize((int(cas.width * .86), int(cas.height * .86)), Image.BILINEAR)
        f.alpha_composite(k, (ox + 168 - int(209 * .86) + 2, oy + 100 - int(320 * .86) + 22))
        return dict(alto=585, base=[ox + 168, oy + 402], cuerpo=f, pA=(F(poli(b, der)), (262 * ex, 262), (ox + 262 * ex, oy + 262)), pB=(F(poli(b, izq)), (124 * ex, 262), (ox + 124 * ex, oy + 262)),
                    brazo=(poli(b, bD), (290, 142), (336, 262), 1.0), hombro=(ox + 286 * ex, oy + 142), brazoI=(poli(b, bI), (100, 142), (ox + 104 * ex, oy + 142)),
                    espada=(lam('21', (140, 505, 365, 1005)), (121, 440), .8), escudo=(lam('21', (575, 55, 962, 452)), (193, 198), .62), pesc=(ox + 34, oy + 215), col=(60, 240, 130), col2=(220, 255, 190))
    raise SystemExit('no conozco ' + i)

IDLE = dict(pa=0, pb=0, dy=0, lean=0, br=38, es=32, sh=0, arco=0, q=3)
def poses():
    P = [dict(IDLE) for _ in range(N)]
    for k, n in enumerate((1, 2, 3)): P[n].update(dy=[0, 2, 1][k], br=38 + [0, 3, 1][k], es=32 + [0, 2, 1][k], sh=[0, 2, 1][k])
    for k in range(6):
        t = k / 6 * 2 * math.pi
        P[4 + k].update(pa=24 * math.cos(t), pb=-24 * math.cos(t), dy=-5 * abs(math.sin(t)), lean=4, br=34 + 12 * math.cos(t + math.pi), es=38, sh=3 * math.sin(t), q=k)
    P[10].update(br=140, es=-30, lean=-6, pa=8, pb=-8, q=0)
    P[11].update(br=112, es=34, lean=3, pa=16, pb=-12, q=0)
    P[12].update(br=78, es=78, lean=9, pa=24, pb=-16, arco=1, q=1, dx=-17)
    P[13].update(br=48, es=104, lean=8, pa=22, pb=-14, arco=.45, q=1, dx=-17)
    P[14].update(br=40, es=60, lean=3, pa=10, pb=-6, q=0)
    for k, n in enumerate((15, 16, 17)): P[n].update(lean=[-8, -13, -6][k], br=20, es=62, pa=6, pb=-4, sh=-4)
    P[18].update(lean=-8, dy=-10, br=60)
    for n, l in ((19, -28), (20, -62), (21, -86)): P[n].update(lean=l, br=10, es=70 - l * 1.2, pa=14, pb=-10)
    for n in (22, 23): P[n] = dict(P[21])
    for n in (24, 25, 26): P[n].update(dy=4, br=12, es=96, lean=8)
    return P

def arco(l, cx, cy, r, d, fuerza):
    """estela del tajo: media luna del color de la skin"""
    c = Image.new('RGBA', l.size, (0, 0, 0, 0)); g = ImageDraw.Draw(c)
    n = 26
    for capa, (ra, ri, co, al) in enumerate(((1.0, .62, d['col'], 150), (.97, .74, d['col2'], 225), (.93, .84, (255, 255, 255), 235))):
        fuera, dentro = [], []
        for k in range(n + 1):
            t = k / n; an = math.radians(-82 + 128 * t); gr = math.sin(math.pi * t) ** .7
            fuera.append((cx + r * ra * math.cos(an), cy + r * ra * math.sin(an)))
            rr = r * (ra - (ra - ri) * gr); dentro.append((cx + rr * math.cos(an), cy + rr * math.sin(an)))
        g.polygon(fuera + dentro[::-1], fill=co + (int(al * fuerza),))
    l.alpha_composite(c)

def cuadro(d, p, n, altoPx, zona=None):
    if zona: return _cuadro(d, p, n, altoPx, zona, 0)
    m = 50 * Z; l = _cuadro(d, p, n, altoPx, (CW * Z + 2 * m, CH * Z + 2 * m), m); dy = 0
    if p['lean'] < -20:                            # caido: que descanse sobre el suelo, sin hundirse
        b = np.array(l)[..., 3].max(1) > 60; dy = min(26 * Z, max(0, int(np.nonzero(b)[0].max()) - (m + SUELO)))
    return l.crop((m, m + dy, m + CW * Z, m + dy + CH * Z))

def _cuadro(d, p, n, altoPx, zona, M):
    S = altoPx * Z / d['alto']
    l = Image.new('RGBA', zona, (0, 0, 0, 0)); x0 = l.width // 2 if M else int(l.width * .46); suelo = l.height - 4 - M
    e = d.get('especial')
    if e and e['cuadro'] == n and M:
        poner(l, e['im'], e['base'], (x0 - 8 * Z, suelo), 0, S * e['esc']); return l
    bx, by = d['base']; dx = p.get('dx', 0) * Z
    T = lambda q, dy=p['dy']: (x0 + (q[0] - bx) * S + dx, suelo + (q[1] - by) * S + dy * Z * .5)
    tmp = Image.new('RGBA', l.size, (0, 0, 0, 0))
    if d.get('capa'):                              # capa rasgada del Sombrio, detras
        g = ImageDraw.Draw(tmp); k = p['pa'] * .5 + p['lean']
        q = [(58, 108), (96, 112), (78, 200), (64 - k, 296), (50 - k, 276), (38 - k, 300), (26 - k, 268), (12 - k, 284), (30, 190)]
        g.polygon([T(v) for v in q], fill=(58, 26, 104, 255), outline=(14, 8, 26, 255)); g.line([T((52, 130)), T((34 - k, 262))], fill=(98, 52, 160, 255), width=6); g.line([T((68, 140)), T((58 - k, 270))], fill=(36, 14, 70, 255), width=7)
    if 'cuadros' in d: poner(tmp, d['cuadros'][p['q']], (bx, by), T((bx, by)), 0, S)
    else:
        for c, a in (('pB', p['pb']), ('pA', p['pa'])):
            t = d[c]; im, pv = t[0], t[1]; lug = t[2] if len(t) > 2 else pv
            poner(tmp, im, pv, T(lug), a, S)
        if 'brazoI' in d: poner(tmp, d['brazoI'][0], d['brazoI'][1], T(d['brazoI'][2]), 0, S)
        cu = d['cuerpo']
        if d.get('quita'): cu = poli(cu, d['quita'], False)
        poner(tmp, cu, (bx, by), T((bx, by)), 0, S)
    im, pv, mano, eb = d['brazo']; h = T(d['hombro']); a = p['br']
    v = ((mano[0] - pv[0]) * S * eb, (mano[1] - pv[1]) * S * eb); r = math.radians(a)
    m = (h[0] + v[0] * math.cos(r) + v[1] * math.sin(r), h[1] - v[0] * math.sin(r) + v[1] * math.cos(r))
    ei, ep, ee = d['espada']
    if p['arco']: arco(tmp, h[0] - 4 * Z, h[1] + 6 * Z, 62 * Z * altoPx / 100, d, p['arco'])
    poner(tmp, ei, ep, m, -p['es'], S * ee)
    poner(tmp, im, pv, h, a, S * eb)
    if d['escudo']:
        si, sp, se = d['escudo']; poner(tmp, si, sp, (T(d['pesc'])[0] + p['sh'] * Z * .4, T(d['pesc'])[1]), -p['lean'] * .4, S * se)
    if p['lean']:
        big = p['lean'] < -20
        lug = (x0 + (26 * Z * min(1, -p['lean'] / 60) if big else 0), suelo - (10 * Z * min(1, -p['lean'] / 86) if big else 0))
        poner(l, tmp, (x0, suelo), lug, -p['lean'], 1)
    else: l.alpha_composite(tmp)
    return l

def reducir(im, w, h):
    t = im.convert('RGBa').resize((w, h), Image.BOX).convert('RGBA'); a = np.array(t).astype(float)
    a[..., 3] = np.clip((a[..., 3] - 40) * 1.45, 0, 255)
    from scipy import ndimage as nd
    lab, k = nd.label(a[..., 3] > 0, np.ones((3, 3)))      # motas sueltas de las laminas
    if k: t = nd.sum(a[..., 3] > 0, lab, range(k + 1)); a[..., 3] = np.where((t < 9)[lab], 0, a[..., 3])
    return Image.fromarray(a.astype(np.uint8)).filter(ImageFilter.UnsharpMask(.7, 55, 2))

ALTO = dict(rubi=100, cosmico=102, sombra=97, solar=98, esmeralda=104)
def hornear(i):
    d = definir(i); P = poses(); H = Image.new('RGBA', (CW * N, CH), (0, 0, 0, 0))
    for n in range(N): H.paste(reducir(cuadro(d, P[n], n, ALTO[i]), CW, CH), (n * CW, 0))
    H.quantize(255, Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(f'{SK}/anim_{i}.png', optimize=True)
    # retrato: la misma pose de reposo, grande
    g = cuadro(d, P[1], 1, 172, (320 * Z, 260 * Z)); g = reducir(g, 320, 260); g = g.crop(g.getbbox())
    g = g.resize((round(g.width * 210 / g.height), 210), Image.LANCZOS); g.quantize(255, Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(f'{SK}/skin_{i}.png', optimize=True)
    print(i, os.path.getsize(f'{SK}/anim_{i}.png') // 1024, 'KB', g.size)

if __name__ == '__main__':
    for i in sys.argv[1:] or ('esmeralda', 'rubi', 'sombra', 'solar', 'cosmico'): hornear(i)
