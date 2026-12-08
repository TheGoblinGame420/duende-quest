"""Quita el fondo oscuro de los iconos de iconos-nuevos/, los recorta y los deja en assets/items/iconos/<nombre>.png (64 px)."""
import sys, os
from collections import deque
from PIL import Image
RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
ENT, SAL = os.path.join(RAIZ, 'iconos-nuevos'), os.path.join(RAIZ, 'assets', 'items', 'iconos')
TAM = 64

def sin_fondo(im, tol=34):
    im = im.convert('RGBA'); w, h = im.size; px = im.load()
    esquinas = [px[0, 0], px[w-1, 0], px[0, h-1], px[w-1, h-1]]
    ref = tuple(sorted(c[i] for c in esquinas)[1] for i in range(3))
    def cerca(c): return sum((c[i]-ref[i])**2 for i in range(3)) <= tol*tol
    vis = bytearray(w*h); q = deque()
    for x in range(w):
        for y in (0, h-1): q.append((x, y))
    for y in range(h):
        for x in (0, w-1): q.append((x, y))
    while q:
        x, y = q.popleft(); i = y*w+x
        if vis[i]: continue
        vis[i] = 1
        if not cerca(px[x, y]): continue
        px[x, y] = (0, 0, 0, 0)
        for nx, ny in ((x+1, y), (x-1, y), (x, y+1), (x, y-1)):
            if 0 <= nx < w and 0 <= ny < h and not vis[ny*w+nx]: q.append((nx, ny))
    return im

def procesar(ruta, nombre):
    im = Image.open(ruta)
    im = im.resize((512, 512 * im.height // im.width), Image.LANCZOS)
    im = sin_fondo(im)
    caja = im.getbbox()
    im = im.crop(caja)
    lado = max(im.size); lienzo = Image.new('RGBA', (lado, lado)); lienzo.paste(im, ((lado-im.width)//2, (lado-im.height)//2))
    out = lienzo.resize((TAM, TAM), Image.LANCZOS)
    # bordes limpios: alfa casi transparente fuera, casi opaco dentro
    a = out.getchannel('A').point(lambda v: 0 if v < 40 else (255 if v > 200 else v)); out.putalpha(a)
    out.save(os.path.join(SAL, nombre + '.png'), optimize=True)

os.makedirs(SAL, exist_ok=True)
filtro = sys.argv[1:] 
for f in sorted(os.listdir(ENT)):
    n, ext = os.path.splitext(f)
    if ext.lower() not in ('.png', '.jpg', '.jpeg', '.webp'): continue
    if filtro and not any(n.startswith(p) for p in filtro): continue
    procesar(os.path.join(ENT, f), n); print('ok', n)
