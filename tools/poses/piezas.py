"""Hoja de piezas de Gemini (magenta, 4x2) -> atlas del esqueleto 2D (mmo/js/rig2d.js).
    python tools/poses/piezas.py            # todos los de rigs.json
    python tools/poses/piezas.py arana pulpo  # solo esos se recortan; del resto se conserva su atlas (rapido)
Lee tools/poses/rigs.json { arte: { celdas: [...8 nombres o null], h: { pieza: alto (fraccion de la figura) }, ... } }
y escribe assets/cazador/rig/<arte>.webp y mmo/js/rigs2d.js (generado: no editar a mano)."""
import os, sys, json
import numpy as np, cv2
from PIL import Image
AQ = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(os.path.dirname(AQ))
SAL = os.path.join(RAIZ, 'assets', 'cazador', 'rig'); os.makedirs(SAL, exist_ok=True)
# Las extremidades de Gemini salen realistas: en un monstruo chico y cabezon se ven flacas.
ANC = {'torso': 1.22, 'brazo': 1.3, 'ante': 1.3, 'muslo': 1.35, 'pierna': 1.25}
ALTO = 200   # alto de la figura entera en el atlas

def sin_fondo(ruta):
    if Image.open(ruta).mode == 'RGBA' and Image.open(ruta).getextrema()[3][0] < 10: return np.asarray(Image.open(ruta))   # hoja que ya trae transparencia (peces.py)
    im = np.asarray(Image.open(ruta).convert('RGB')).astype(np.float32)
    r, gr, b = im[..., 0], im[..., 1], im[..., 2]
    if gr[2, 2] > 150 and r[2, 2] < 120:              # hoja con fondo VERDE (monstruos morados)
        ver = gr - np.maximum(r, b); a = np.clip(1 - (ver - 60) / 110, 0, 1)
        im[..., 1] -= np.clip(ver, 0, None) * (cv2.dilate((a < .5).astype(np.uint8), np.ones((5, 5))) > 0)
        return np.dstack([np.clip(im, 0, 255), a * 255]).astype(np.uint8)
    mag = np.minimum(r, b) - gr                       # cuanto tiene de magenta
    a = np.clip(1 - (mag - 60) / 110, 0, 1)
    # Quita el tinte rosado del borde: R y B no pasan de G + un margen donde hay mezcla.
    borde = cv2.dilate((a < .5).astype(np.uint8), np.ones((5, 5))) > 0
    exc = np.clip(mag, 0, None) * borde
    im[..., 0] -= exc; im[..., 2] -= exc
    return np.dstack([np.clip(im, 0, 255), a * 255]).astype(np.uint8)

def cortar(rgba, celdas, cols=4, filas=2):
    H, W = rgba.shape[:2]; m = (rgba[..., 3] > 120).astype(np.uint8)
    n, lab, st, cen = cv2.connectedComponentsWithStats(m, connectivity=8)
    grupo = {}
    for i in range(1, n):
        if st[i, 4] < 60: continue
        c = min(cols - 1, int(cen[i][0] / W * cols)) + cols * min(filas - 1, int(cen[i][1] / H * filas))
        grupo.setdefault(c, []).append(i)
    out = {}
    for c, ids in grupo.items():
        nom = celdas[c] if c < len(celdas) else None
        if not nom: continue
        may = max(ids, key=lambda i: st[i, 4]); ids = [i for i in ids if st[i, 4] > st[may, 4] * .02]
        mk = cv2.dilate(np.isin(lab, ids).astype(np.uint8), np.ones((3, 3)))
        ys, xs = np.where(mk); p = rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1].copy()
        p[..., 3] = p[..., 3] * mk[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        out[nom] = Image.fromarray(p)
    return out

def premul(im, tam):
    a = np.asarray(im).astype(np.float32); a[..., :3] *= a[..., 3:] / 255
    b = cv2.resize(a, tam, interpolation=cv2.INTER_AREA); al = np.maximum(b[..., 3:], 1)
    b[..., :3] = np.where(b[..., 3:] > 1, b[..., :3] * 255 / al, 0)
    return Image.fromarray(np.clip(b, 0, 255).astype(np.uint8))

cfg = json.load(open(os.path.join(AQ, 'rigs.json'), encoding='utf-8')); js = {}
solo = sys.argv[1:]; viejo = {}
if solo:
    for l in open(os.path.join(RAIZ, 'mmo', 'js', 'rigs2d.js'), encoding='utf-8'):
        if l.startswith('  ') and ': {' in l: k, v = l.strip().split(': ', 1); viejo[k] = json.loads(v.rstrip(','))['p']
for arte, c in cfg.items():
    if solo and arte not in solo and arte in viejo:
        js[arte] = {'p': viejo[arte], **{k: v for k, v in c.items() if k not in ('celdas', 'h', 'anc', 'espejo')}}; continue
    pz = cortar(sin_fondo(os.path.join(AQ, 'fuentes', arte + '.png')), c['celdas'])
    falta = [x for x in c['celdas'] if x and x not in pz]
    if falta: raise SystemExit(f'{arte}: faltan piezas {falta}')
    esp = c.get('espejo')   # true = toda la hoja mira a la izquierda; o lista de piezas
    for n in pz:
        if esp is True or (esp and n in esp): pz[n] = pz[n].transpose(Image.FLIP_LEFT_RIGHT)
    ims = {}
    for n, im in pz.items():
        h = max(4, round(c['h'][n] * ALTO)); ims[n] = premul(im, (max(3, round(im.width * h / im.height * c.get('anc', {}).get(n, ANC.get(n, 1)))), h))
    W = sum(i.width + 2 for i in ims.values()); Hh = max(i.height for i in ims.values())
    at = Image.new('RGBA', (W, Hh)); x = 0; rect = {}
    for n, i in ims.items(): at.paste(i, (x, 0)); rect[n] = [x, 0, i.width, i.height]; x += i.width + 2
    at.save(os.path.join(SAL, arte + '.webp'), quality=92, method=6)
    js[arte] = {'p': rect, **{k: v for k, v in c.items() if k not in ('celdas', 'h', 'anc', 'espejo')}}
    print(arte, at.size, os.path.getsize(os.path.join(SAL, arte + '.webp')) // 1024, 'KB')
s = '// GENERADO por tools/poses/piezas.py desde tools/poses/rigs.json: no editar a mano.\nexport const RIG_ALTO = %d;\nexport const RIGS = {\n' % ALTO
s += ''.join(f'  {k}: {json.dumps(v, ensure_ascii=False)},\n' for k, v in js.items()) + '};\n'
open(os.path.join(RAIZ, 'mmo', 'js', 'rigs2d.js'), 'w', encoding='utf-8', newline='\n').write(s)
