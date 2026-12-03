# Dibuja en pixel art las 4 armas que faltaban: W-101 Hachazo Doble, W-201 Baculo
# de Cristal, W-202 Grimorio Encadenado y W-203 Varita Runica.
#   python tools/armas/dibujar.py [hoja.png]
# Se pinta por distancias a 96x96 (luz arriba a la izquierda), borde negro y x2 sin suavizar.
import os, sys, math
import numpy as np
from PIL import Image, ImageDraw
SAL = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'armas')
N = 96
Y, X = np.mgrid[0:N, 0:N].astype(float)
rng = np.random.default_rng(7)
RUI = rng.random((N, N))
def rampa(cols, v):   # v 0..1 -> color por escalones (pixel art)
    c = np.array([[int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in cols])
    return c[np.clip((v * len(cols)).astype(int), 0, len(cols) - 1)]
class L:
    def __init__(s): s.a = np.zeros((N, N, 4), np.uint8)
    def pon(s, m, cols, v):
        col = rampa(cols, np.clip(v, 0, .999)); s.a[m, :3] = col[m]; s.a[m, 3] = 255
        return s
    def barra(s, x1, y1, x2, y2, r, cols, vetas=0):   # cilindro: luz en el lado de arriba
        d = math.hypot(x2 - x1, y2 - y1); ux, uy = (x2 - x1) / d, (y2 - y1) / d
        t = (X - x1) * ux + (Y - y1) * uy; n = (X - x1) * -uy + (Y - y1) * ux
        if uy * 1 + ux * -1 > 0 and False: n = -n
        sg = 1 if (-uy * -1 + ux * -1) > 0 else -1   # normal hacia arriba-izquierda
        m = (t >= 0) & (t <= d) & (abs(n) <= r)
        v = .5 + sg * n / r * .42
        if vetas: v = v + .12 * np.sin(t * vetas) - .06
        return s.pon(m, cols, v)
    def bola(s, x, y, r, cols):
        q = np.hypot(X - x, Y - y); m = q <= r
        return s.pon(m, cols, 1 - np.hypot(X - x + r * .4, Y - y + r * .4) / (r * 1.5))
    def poli(s, pts, cols, f):
        im = Image.new('1', (N, N)); ImageDraw.Draw(im).polygon(pts, fill=1)
        return s.pon(np.array(im), cols, f(X, Y))
    def cinta(s, x1, y1, x2, y2, r, cols, n):   # cuero enrollado en diagonal
        d = math.hypot(x2 - x1, y2 - y1); ux, uy = (x2 - x1) / d, (y2 - y1) / d
        t = (X - x1) * ux + (Y - y1) * uy; k = (X - x1) * -uy + (Y - y1) * ux
        m = (t >= 0) & (t <= d) & (abs(k) <= r)
        return s.pon(m, cols, .5 - k / r * -.2 * 1 + .38 * np.sin((t + k * .7) * n))
    def fin(s, brillo=None):
        al = s.a[:, :, 3] > 0; o = al.copy()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): o |= np.roll(np.roll(al, dx, 1), dy, 0)
        b = o & ~al; s.a[b] = (14, 12, 20, 255)
        im = Image.fromarray(s.a)
        if brillo:
            x, y, r, c = brillo; g = np.zeros((N, N, 4), np.uint8); q = np.hypot(X - x, Y - y)
            g[:, :, :3] = [int(c[i:i + 2], 16) for i in (1, 3, 5)]
            g[:, :, 3] = (np.clip(1 - q / r, 0, 1) * 5).astype(int) * 26
            base = Image.fromarray(g); base.alpha_composite(im); im = base
        return im
ACERO = ['#2f3440', '#4b5263', '#6d7688', '#98a2b3', '#c6cfdb', '#eef3f8']
HIERRO = ['#17191f', '#262a33', '#3a404c', '#555d6c', '#7b8494']
ROJO = ['#4c0d12', '#7f1219', '#b01e26', '#dc3a3f']
MADERA = ['#2b170c', '#4a2a15', '#6d4120', '#91602f']
NEGRA = ['#0d0b14', '#1a1626', '#2a2440', '#41385f']
INDIGO = ['#1e1b5e', '#3730a3', '#4f46e5', '#818cf8', '#c7d2fe', '#ffffff']
ORO = ['#6b4410', '#a16d1c', '#d9a032', '#fde08a']

def w101():
    s = L()
    s.barra(20, 84, 72, 18, 2.6, MADERA, .9); s.cinta(24, 79, 42, 56, 3.2, ROJO, .95)
    s.bola(19, 85, 4, ACERO)
    ux, uy = 52 / 84, -66 / 84; nx, ny = -uy, ux; cx, cy = 62, 31   # cabeza: dos medias lunas
    for sg in (1, -1):
        t = (X - cx) * ux + (Y - cy) * uy; n = ((X - cx) * nx + (Y - cy) * ny) * sg
        filo = 25 - (t / 21) ** 2 * 5
        ancho = 5 + (np.clip(n, 0, 30) / 24) ** 1.5 * 17
        m = (n > 0) & (n < filo) & (abs(t) < ancho)
        v = .55 - sg * .16 - t * .006 + .07 * RUI
        v = np.where(n > filo - 4.5, .93, np.where(n > filo - 6, .3, v))
        s.pon(m, ACERO, v)
        s.pon(m & (abs(np.hypot(t, n - 11) - 4) < 1), HIERRO, v * 0 + .2)
    s.barra(58, 37, 67, 25, 5, HIERRO); s.poli([(70, 22), (75, 18), (79, 8), (70, 13)], ACERO, lambda x, y: .9 - (x - 68) * .05)
    s.bola(62, 31, 2.6, ROJO)
    return s.fin()

def cristal(s, cx, cy, l, w, ang):
    ux, uy = math.cos(ang), math.sin(ang); nx, ny = -uy, ux
    t = (X - cx) * ux + (Y - cy) * uy; n = (X - cx) * nx + (Y - cy) * ny
    anc = np.where(t > l * .45, (l - t) / (l * .55) * w, np.where(t < -l * .3, (t + l) / (l * .7) * w, w))
    m = (abs(n) <= anc) & (t > -l) & (t < l)
    v = np.where(n < -w * .3, .85, np.where(n < w * .25, .55, .22)) + np.where(t > l * .45, .12, 0)
    s.pon(m, INDIGO, v); s.pon(m & (abs(n + w * .3) < .8), INDIGO, v * 0 + .99)

def w201():
    s = L()
    s.barra(16, 88, 62, 34, 2.8, NEGRA, .55); s.bola(15, 89, 3.6, HIERRO)
    for a, b in ((.28, .34), (.62, .67)): s.barra(16 + 46 * a, 88 - 54 * a, 16 + 46 * b, 88 - 54 * b, 4, HIERRO)
    for q, r in ((.2, 1), (.95, 1), (-1.2, 1)): pass
    cristal(s, 70, 24, 19, 7.5, -.86); cristal(s, 60, 17, 10, 4, -1.5); cristal(s, 79, 35, 10, 4, -.2)
    s.barra(54, 43, 63, 33, 5, HIERRO)   # garra de hierro que lo sujeta
    for x1, y1, x2, y2 in ((56, 38, 55, 25), (55, 25, 61, 18), (62, 40, 76, 40), (76, 40, 81, 31)): s.barra(x1, y1, x2, y2, 1.7, HIERRO)
    return s.fin((70, 24, 34, '#6366f1'))

def w202():
    s = L()
    s.poli([(22, 20), (68, 12), (82, 70), (36, 82)], NEGRA, lambda x, y: .75 - (x + y) / 260 + .08 * RUI)           # tapa
    s.poli([(36, 82), (82, 70), (83, 76), (39, 89)], ['#8d7b57', '#c9b68a', '#efe2bd'], lambda x, y: (np.sin((y + x * .22) * 2.2) + 1) / 2)   # hojas
    s.poli([(39, 89), (83, 76), (83, 79), (39, 92)], NEGRA, lambda x, y: x * 0 + .4)
    s.poli([(16, 23), (24, 19), (39, 91), (31, 89)], HIERRO, lambda x, y: .75 - (x - 16) * .03)                      # lomo
    for pts in ([(58, 13.5), (68, 12), (70, 22), (61, 21)], [(80, 60), (82, 70), (71, 73), (72, 65)], [(26, 20), (36, 17.5), (34, 26), (28, 28)], [(37, 73), (44, 72), (46, 80), (39, 81)]): s.poli(pts, ORO, lambda x, y: .9 - (x + y) / 260)
    cristal(s, 53, 46, 13, 6.5, -1.75)
    q = np.hypot((X - 53), (Y - 46)); s.pon(abs(q - 17) < 1.1, INDIGO, X * 0 + .6)
    def cadena(x1, y1, x2, y2):
        d = math.hypot(x2 - x1, y2 - y1); ux, uy = (x2 - x1) / d, (y2 - y1) / d; k = int(d / 5)
        for i in range(k + 1):
            x, y = x1 + ux * i * d / k, y1 + uy * i * d / k
            t = (X - x) * ux + (Y - y) * uy; n = (X - x) * -uy + (Y - y) * ux
            e = np.hypot(t / 3.6, n / (2.6 if i % 2 else 1.4)); s.pon((e < 1) & ((e > .42) | (i % 2 == 0)), ACERO, .75 - n * .12)
    cadena(17, 46, 78, 30); cadena(28, 74, 76, 56)
    s.poli([(74, 36), (88, 33), (91, 48), (77, 51)], ACERO, lambda x, y: .9 - (x - 74) * .035); s.bola(82.5, 41, 2.2, HIERRO)   # candado
    return s.fin((53, 46, 26, '#4f46e5'))

def w203():
    s = L()
    s.barra(20, 80, 74, 22, 3, NEGRA, .4); s.cinta(22, 78, 38, 61, 4, ['#1e1b4b', '#312e81', '#4338ca'], .8)
    s.bola(19, 81, 4.6, HIERRO); s.barra(38, 61, 41, 57.5, 5.4, HIERRO); s.barra(66, 31, 70, 26.5, 4.6, HIERRO)
    for i in range(4):   # runas encendidas
        x, y = 45 + i * 5.4, 53 - i * 5.8
        for dx, dy in ((0, 0), (1, -1), (-1, -1), (0, -2)) if i % 2 else ((0, 0), (0, -1), (1, 0), (1, -2)): s.a[int(y + dy), int(x + dx)] = (199, 210, 254, 255)
    cristal(s, 78, 17, 11, 5, -.82)
    for x, y in ((62, 10), (88, 33), (90, 12), (70, 6)):
        for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)): s.a[y + dy, x + dx] = (165, 180, 252, 255)
    return s.fin((78, 17, 24, '#818cf8'))

H = Image.new('RGB', (4 * 320, 320), (70, 110, 80))
for i, f in enumerate((w101, w201, w202, w203)):
    c = f().resize((192, 192), Image.NEAREST); c.save(os.path.join(SAL, f.__name__ + '.webp'), lossless=True)
    g = c.resize((310, 310), Image.NEAREST); H.paste(g, (i * 320, 0), g)
if len(sys.argv) > 1: H.save(sys.argv[1])
