# Separa objetos por manchas conectadas (alfa > 0) de una hoja ya sin fondo. Uso: hoja.png prefijo n
import sys
from PIL import Image
from collections import deque
im = Image.open(sys.argv[1]).convert('RGBA'); n = int(sys.argv[3])
W, H = im.size; a = im.getchannel('A').load()
vis = bytearray(W * H); comps = []
for y in range(H):
    for x in range(W):
        if a[x, y] > 20 and not vis[y * W + x]:
            q = deque([(x, y)]); vis[y * W + x] = 1; pts = []
            while q:
                cx, cy = q.popleft(); pts.append((cx, cy))
                for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
                    nx, ny = cx + dx, cy + dy
                    if 0 <= nx < W and 0 <= ny < H and not vis[ny * W + nx] and a[nx, ny] > 20:
                        vis[ny * W + nx] = 1; q.append((nx, ny))
            comps.append(pts)
comps.sort(key=len, reverse=True); big = comps[:n]
small = comps[n:]
# las manchas chicas (chispas, flecos) se juntan a la grande más cercana
def caja(p): xs = [q[0] for q in p]; ys = [q[1] for q in p]; return min(xs), min(ys), max(xs), max(ys)
cajas = [caja(p) for p in big]
grupos = [list(p) for p in big]
for p in small:
    if len(p) < 6: continue
    cx = sum(q[0] for q in p) / len(p); cy = sum(q[1] for q in p) / len(p)
    i = min(range(len(cajas)), key=lambda i: max(0, cajas[i][0] - cx, cx - cajas[i][2]) + max(0, cajas[i][1] - cy, cy - cajas[i][3]))
    if max(0, cajas[i][0] - cx, cx - cajas[i][2]) < 25: grupos[i] += p
orden = sorted(range(len(grupos)), key=lambda i: cajas[i][0])
src = im.load()
for k, i in enumerate(orden, 1):
    x0, y0, x1, y1 = caja(grupos[i])
    out = Image.new('RGBA', (x1 - x0 + 1, y1 - y0 + 1), (0, 0, 0, 0)); o = out.load()
    for x, y in grupos[i]: o[x - x0, y - y0] = src[x, y]
    out.save(f'{sys.argv[2]}_{k}.webp'); print(k, out.size)
