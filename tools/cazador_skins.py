# Skins del Duende Cazador (v454): recorta al duende de cada imagen del dueño (promo/skins_cazador/<id>.webp)
# y saca de la misma imagen los iconos de sus 6 piezas para la tienda.
# Uso: python tools/cazador_skins.py [ids...]   (necesita rembg con ~/.u2net/u2net.onnx)
# Salida: assets/cazador/skins/<id>.webp (duende, ~200 px de alto) y assets/cazador/skins/<id>_<pieza>.webp (96 px).
import sys, os
from PIL import Image
from rembg import remove, new_session

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORIG = os.path.join(RAIZ, 'promo', 'skins_cazador')
SAL = os.path.join(RAIZ, 'assets', 'cazador', 'skins')
IDS = sys.argv[1:] or ['escarcha', 'volcan', 'sombra', 'solar']
# Las 4 imagenes salen de la misma plantilla (1208x864): las piezas estan en el mismo sitio.
PIEZAS = {
    'casco':    (420, 10, 960, 330),
    'camisa':   (520, 430, 850, 640),
    'pantalon': (560, 630, 840, 790),
    'botas':    (590, 700, 830, 864),
    'arma':     (820, 300, 1060, 760),
    'escudo':   (330, 420, 610, 760),
}
os.makedirs(SAL, exist_ok=True)
ses = new_session('u2net')

def ajustar(im, lado):
    bb = im.getbbox()
    if bb: im = im.crop(bb)
    w, h = im.size; k = lado / max(w, h)
    im = im.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)
    lienzo = Image.new('RGBA', (lado, lado), (0, 0, 0, 0))
    lienzo.paste(im, ((lado - im.width) // 2, (lado - im.height) // 2), im)
    return lienzo

for i in IDS:
    src = Image.open(os.path.join(ORIG, i + '.webp')).convert('RGB')
    rec = remove(src, session=ses, post_process_mask=True).convert('RGBA')
    # Alfa limpio: pixel art, sin bordes medio transparentes que se ven grises.
    a = rec.getchannel('A').point(lambda v: 255 if v > 140 else 0)
    # rembg se come las hojas blancas o finas de la espada y parte de las botas (tocan el borde de abajo).
    # En esas cajas se suma todo lo que no sea el fondo de selva (verde oscuro) ni el suelo (hielo o pasto claro).
    import numpy as np
    A = np.array(a); R = np.asarray(src).astype(int); r, g_, b = R[..., 0], R[..., 1], R[..., 2]
    lum = (r * 3 + g_ * 6 + b) / 10
    fondo = ((g_ >= r) & (g_ + 4 >= b) & (lum < 125)) | ((g_ > 150) & (r < 150) & (b < 140) & (g_ - r > 40))
    for (x0, y0, x1, y1, suelo) in ((830, 300, 1070, 700, False), (470, 760, 900, 864, True)):
        caja = ~fondo[y0:y1, x0:x1]
        if suelo: caja &= ~(lum[y0:y1, x0:x1] > 205) & ~((b[y0:y1, x0:x1] > 170) & (lum[y0:y1, x0:x1] > 150))
        A[y0:y1, x0:x1] = np.where(caja, 255, A[y0:y1, x0:x1])
    # Islas sueltas (chispas, briznas) fuera: solo se queda la mancha grande conectada.
    from scipy import ndimage
    et, n = ndimage.label(A > 0)
    if n > 1:
        tam = ndimage.sum(A > 0, et, range(1, n + 1)); grande = 1 + int(np.argmax(tam))
        A = np.where(et == grande, 255, 0).astype('uint8')
    a = Image.fromarray(A.astype('uint8'))
    rec = src.convert('RGBA'); rec.putalpha(a)   # el color siempre de la original (rembg deja negro lo que descarta)
    rec.save(os.path.join(ORIG, i + '_recorte.png'))
    cuerpo = rec.crop(rec.getbbox())
    alto = 200; k = alto / cuerpo.height
    cuerpo.resize((round(cuerpo.width * k), alto), Image.LANCZOS).save(os.path.join(SAL, i + '.webp'), quality=92, method=6)
    # Iconos de la tienda: la caja exacta de la pieza en la imagen original (con su fondo), centrada en un
    # cuadrado de 96 px sobre verde oscuro: ninguna pieza sale mordida ni se confunde con la de al lado.
    for p, (x0, y0, x1, y1) in PIEZAS.items():
        t = src.crop((x0, y0, x1, y1)); k = 96 / max(t.width, t.height)
        t = t.resize((max(1, round(t.width * k)), max(1, round(t.height * k))), Image.LANCZOS)
        ic = Image.new('RGB', (96, 96), (22, 44, 32)); ic.paste(t, ((96 - t.width) // 2, (96 - t.height) // 2))
        ic.save(os.path.join(SAL, i + '_' + p + '.webp'), quality=90, method=6)
    print(i, cuerpo.size)
