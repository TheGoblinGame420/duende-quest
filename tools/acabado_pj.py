# Arma la textura de acabado de los personajes 3D (assets/3d/acabado_pj.webp) a partir de las
# imagenes de Venice (prompts afinados con Gemini). Cada fuente pasa a gris, se recorta lejos de la
# marca de agua, se le quita la luz de fondo (paso alto), se normaliza (media 0,5) y se hace
# repetible (mezcla con su copia desplazada media vuelta). Canales: R pinceladas (oleo),
# G tela, B metal, A piel/cuero. Lo usa DET_GLSL en mundo/js/modelos.js.
#   python tools/acabado_pj.py <carpeta con oleo.png tela.png metal.png cuero.png> [--lado 256]
import sys, os
import numpy as np
from PIL import Image, ImageFilter

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SALIDA = os.path.join(RAIZ, 'assets', '3d', 'acabado_pj.webp')
# recorte (x0, y0, x1, y1) en fraccion de la imagen; contraste (desviacion objetivo)
FUENTES = {
    'oleo': ((0.08, 0.06, 0.92, 0.86), 0.17),
    'tela': ((0.06, 0.04, 0.94, 0.86), 0.16),
    'metal': ((0.08, 0.45, 0.92, 0.97), 0.15),
    'cuero': ((0.06, 0.06, 0.80, 0.86), 0.18),
}


def canal(ruta, recorte, sd, lado):
    im = Image.open(ruta).convert('L')
    w, h = im.size
    x0, y0, x1, y1 = recorte
    im = im.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h))).resize((lado * 2, lado * 2), Image.LANCZOS)
    a = np.asarray(im, dtype=np.float32) / 255.0
    fondo = np.asarray(im.filter(ImageFilter.GaussianBlur(lado * 2 / 10)), dtype=np.float32) / 255.0
    a = a - fondo                                    # paso alto: fuera degradados y sombras grandes
    a = (a - a.mean()) / (a.std() + 1e-6) * sd + 0.5
    # repetible: mezcla con la copia desplazada media vuelta, con un peso que vale 0 en los bordes
    n = a.shape[0]
    t = np.abs(np.linspace(-1, 1, n))
    m1 = np.minimum(1 - t, 0.5) * 2                  # 0 en el borde, 1 lejos de el
    m = np.minimum.outer(m1, m1)
    b = np.roll(np.roll(a, n // 2, 0), n // 2, 1)
    a = a * m + b * (1 - m)
    a = (a - a.mean()) / (a.std() + 1e-6) * sd + 0.5
    im = Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8)).resize((lado, lado), Image.LANCZOS)
    return im


def main():
    args = sys.argv[1:]
    lado = 256
    if '--lado' in args:
        i = args.index('--lado'); lado = int(args[i + 1]); del args[i:i + 2]
    src = args[0]
    ch = [canal(os.path.join(src, k + '.png'), r, sd, lado) for k, (r, sd) in FUENTES.items()]
    Image.merge('RGBA', ch).save(SALIDA, 'WEBP', quality=86, alpha_quality=86, method=6)
    vista = Image.new('L', (lado * 4, lado))
    for i, c in enumerate(ch):
        vista.paste(c, (i * lado, 0))
    vista.save(os.path.join(src, 'vista_canales.png'))
    print('ok', SALIDA, os.path.getsize(SALIDA), 'bytes')


if __name__ == '__main__':
    main()
