# Recorta sprites generados (Gemini/Venice) sobre fondo magenta #FF00FF.
# Uso: python tools/recortar_sprites.py <archivo .txt del navegador o .png> <salida/prefijo> <n objetos> [alto_max=220] [x1,x2,... cortes a mano]
# El .txt es el resultado de javascript_tool con 'IMG:data:image/png;base64,...'. Guarda <prefijo>_1.webp … _n.webp
# (sin fondo, recortados a su caja) y <prefijo>_hoja.png para revisar.
import sys, re, io, base64, json
from PIL import Image
src, pref, n = sys.argv[1], sys.argv[2], int(sys.argv[3])
amax = int(sys.argv[4]) if len(sys.argv) > 4 else 220
cortes = [int(v) for v in sys.argv[5].split(',')] if len(sys.argv) > 5 else None   # x de corte a mano (cuando los brillos unen objetos)
if src.endswith('.txt'):
    t = open(src, encoding='utf-8').read()
    m = re.search(r'data:image/\w+;base64,([A-Za-z0-9+/=]+)', t)
    im = Image.open(io.BytesIO(base64.b64decode(m.group(1)))).convert('RGBA')
else:
    im = Image.open(src).convert('RGBA')
W, H = im.size
px = im.load()
def fondo(r, g, b):   # magenta y sus bordes suavizados
    return r > 150 and b > 150 and g < 110 and abs(r - b) < 90
for y in range(H):
    for x in range(W):
        r, g, b, a = px[x, y]
        if fondo(r, g, b): px[x, y] = (0, 0, 0, 0)
        elif r > 120 and b > 120 and g < 140 and abs(r - b) < 60 and g < min(r, b) - 50:   # halo rosado: se oscurece hacia el contorno
            px[x, y] = (r // 3, g // 2, b // 3, a)
# Columnas con algo, agrupadas en objetos (huecos de 12+ px los separan).
col = [any(px[x, y][3] for y in range(0, H, 2)) for x in range(W)]
grupos, ini, vacio = [], None, 0
for x, c in enumerate(col + [False] * 13):
    if c:
        if ini is None: ini = x
        vacio = 0; fin = x
    elif ini is not None:
        vacio += 1
        if vacio >= 12: grupos.append((ini, fin)); ini = None
if cortes:
    lim = [0] + cortes + [W]; grupos = [(lim[i], lim[i + 1] - 1) for i in range(len(lim) - 1)]
grupos = sorted(grupos, key=lambda g: g[1] - g[0], reverse=True)[:n]
grupos.sort()
if len(grupos) != n: print('AVISO: encontré', len(grupos), 'objetos, no', n)
for i, (a, b) in enumerate(grupos, 1):
    pieza = im.crop((a, 0, b + 1, H)); caja = pieza.getbbox(); pieza = pieza.crop(caja)
    if pieza.height > amax: pieza = pieza.resize((round(pieza.width * amax / pieza.height), amax), Image.LANCZOS)
    pieza.save(f'{pref}_{i}.webp', 'WEBP', quality=90, method=6)
    print(f'{pref}_{i}.webp', pieza.size)
im.save(f'{pref}_hoja.png')
