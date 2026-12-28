"""Pez Dardo y Pirana: sus piezas salen del dibujo que ya tiene el juego (assets/cazador/mon), sin pedir nada nuevo.
    python tools/poses/peces.py   -> tools/poses/fuentes/piranha.png y dardo.png (hojas 4x2 con transparencia)"""
import os, numpy as np, cv2
from PIL import Image
AQ = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(os.path.dirname(AQ))
# Poligonos en pixeles del dibujo x4 (mira a la izquierda). bisagra: hasta donde la mandibula sigue tambien en el cuerpo.
DEF = {
    'piranha': dict(mand=[(0, 812), (50, 838), (110, 838), (165, 838), (205, 834), (240, 850), (236, 905), (200, 1000), (0, 1000)], y0=425, x0=0, bis=196,
                    aleta=[(340, 780), (495, 758), (500, 800), (440, 885), (340, 870)]),
    'dardo': dict(mand=[(920, 676), (965, 690), (1015, 690), (1058, 676), (1066, 700), (1010, 722), (965, 716), (925, 706)], y0=425, x0=780, bis=1036,
                  aleta=[(1122, 700), (1150, 690), (1200, 700), (1235, 775), (1200, 775), (1140, 730)]),
}
for a, d in DEF.items():
    im = np.array(Image.open(os.path.join(RAIZ, 'assets', 'cazador', 'mon', a + '.webp')).convert('RGBA')); H, W = im.shape[:2]
    n, lab, st, _ = cv2.connectedComponentsWithStats((im[..., 3] > 40).astype('uint8'), connectivity=8)
    im[lab != 1 + np.argmax(st[1:, 4]), 3] = 0          # fuera las rayitas de velocidad sueltas
    masc = lambda p: cv2.fillPoly(np.zeros((H, W), 'uint8'), [np.array([((x - d['x0']) / 4, (y - d['y0']) / 4) for x, y in p]).round().astype('int32')], 1) > 0
    mj, ma = masc(d['mand']), masc(d['aleta'])
    X = np.arange(W)[None].repeat(H, 0)
    mand, aleta, cuerpo = im.copy(), im.copy(), im.copy()
    mand[~(cv2.dilate(mj.astype('uint8'), np.ones((7, 1), 'uint8')) > 0), 3] = 0; aleta[~ma, 3] = 0
    dentro = ma & (cv2.erode((im[..., 3] > 200).astype('uint8'), np.ones((5, 5))) > 0)
    cuerpo[..., :3] = cv2.inpaint(im[..., :3], dentro.astype('uint8'), 4, cv2.INPAINT_TELEA)
    cuerpo[mj & (X < (d['bis'] - d['x0']) / 4), 3] = 0
    hoja = np.zeros((2 * (H + 8), 4 * (W + 8), 4), 'uint8')
    for i, p in enumerate((cuerpo, mand, aleta)): hoja[4:4 + H, i * (W + 8) + 4:i * (W + 8) + 4 + W] = p
    Image.fromarray(hoja).save(os.path.join(AQ, 'fuentes', a + '.png'))
    bb = lambda p: (np.where(p[..., 3] > 120)[1].min(), np.where(p[..., 3] > 120)[0].min(), np.where(p[..., 3] > 120)[1].max() + 1, np.where(p[..., 3] > 120)[0].max() + 1)
    print(a, (W, H), 'cuerpo', *map(int, bb(cuerpo)), '| mandibula', *map(int, bb(mand)), '| aleta', *map(int, bb(aleta)))
# Baba: una sola pieza (su dibujo sin las gotas sueltas); el motor la deforma entera.
im = np.array(Image.open(os.path.join(RAIZ, 'assets', 'cazador', 'mon', 'baba.webp')).convert('RGBA')); H, W = im.shape[:2]
n, lab, st, _ = cv2.connectedComponentsWithStats((im[..., 3] > 40).astype('uint8'), connectivity=8); im[lab != 1 + np.argmax(st[1:, 4]), 3] = 0
hoja = np.zeros((2 * (H + 8), 4 * (W + 8), 4), 'uint8'); hoja[4:4 + H, 4:4 + W] = im; Image.fromarray(hoja).save(os.path.join(AQ, 'fuentes', 'baba.png'))
