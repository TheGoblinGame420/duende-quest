"""Pasa los personajes hechos con Venice (promo/venice) a sprites de Duende Cazador.

    python tools/cazador_venice.py            → assets/cazador/mon/<id>.webp y assets/cazador/heroe/<pose>.webp
    python tools/cazador_venice.py --hoja X   → ademas una hoja de control X.png (sobre fondo oscuro)

Que hace con cada imagen:
 1. Borra el fondo magenta/morado (con su degradado y la sombra bajo los pies), partiendo de los bordes.
 2. Borra lo que quede suelto en la franja de arriba (el texto «the Duente» que metio Venice).
 3. Recorta al dibujo y lo escala (los monstruos a 192 px de lado mayor; las poses del heroe con la
    misma escala todas, para que no cambie de tamaño al animarlo).
"""
import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORIGEN = os.path.join(RAIZ, 'promo', 'venice')
MON = os.path.join(RAIZ, 'assets', 'cazador', 'mon')
HEROE = os.path.join(RAIZ, 'assets', 'cazador', 'heroe')

# archivo (sin extension, en minusculas) → id del monstruo en cazador/juego.js
MONSTRUOS = {
    'enemigo_goblin': 'goblin', 'enemigo_hongo': 'hongo', 'enemigo_rana': 'rana', 'enemigo_pajaro': 'pajaro',
    'enemigo serpiente': 'serpiente', 'enemigo_serpiente': 'serpiente', 'enemigo_conejo': 'conejo',
    'enemigo_babosa': 'baba', 'enemigo_baba': 'baba', 'enemigo_zarigueya': 'zarigueya', 'enemigo_aguila': 'aguila',
    'enemigo_esqueleto': 'esqueleto', 'enemigo_asesino': 'asesino', 'enemigo_lagartija': 'lagarto', 'enemigo_lagarto': 'lagarto',
    'enemigo_samurai': 'samurai', 'enemigo_araña': 'arana', 'enemigo_arana': 'arana', 'enemigo_fantasma': 'fantasma',
    'enemigo_mago': 'mago', 'enemigo_cosa': 'cosa', 'enemigo_murcielago': 'murcielago', 'enemigo_espectro': 'espectro',
    'enemigo_caballero': 'caballero', 'enemigo_sabueso': 'sabueso', 'enemigo_gato': 'gato',
    'caz_campesino': 'campesino', 'caz_guardia': 'guardia', 'caz_escudero': 'escudero', 'caz_chaman': 'chaman',
    'caz_bomba': 'bomba', 'caz_cangrejo': 'cangrejo', 'caz_cangrejo_cristal': 'cristal', 'caz_pulpo': 'pulpo',
    'caz_piraha': 'piranha', 'caz_piranha': 'piranha', 'caz_pez_dardo': 'dardo', 'caz_saltarin': 'saltarin',
    'caz_ghoul': 'ghoul', 'caz_nigromante': 'nigromante', 'caz_alma': 'alma', 'caz_acechador': 'acechador',
    'jefe_rey_goblin.png': 'jefe', 'jefe_rey_goblin': 'jefe',
    # v451: los que faltaban en CLASSIC (Z-Image Turbo, 8-dic-2026)
    'caz_centurion': 'centurion', 'caz_espectro_marino': 'espectro', 'caz_pez_ogro': 'pez_ogro', 'caz_esqueleto_errante': 'errante',
    'caz_coloso': 'coloso', 'caz_angel': 'angel', 'caz_dragon': 'dragon', 'caz_senor': 'senor',
}
POSES = {'heroe_quieto': 'quieto', 'heroe_corre': 'corre', 'heroe_ataca': 'ataca', 'heroe_red': 'red', 'heroe_herido': 'herido'}
LADO_MON = 192
ALTO_HEROE = 200   # alto en px de la pose mas alta


def limpiar(ruta, oscuro=False, sombra=False):
    a = np.asarray(Image.open(ruta).convert('RGBA')).copy()
    rgb = a[:, :, :3].astype(int)
    # 1. Marco oscuro que pone Venice: se recorta (filas/columnas del borde casi negras).
    luz = rgb.sum(axis=2)
    filas = np.where(luz.mean(axis=1) > 60)[0]; cols = np.where(luz.mean(axis=0) > 60)[0]
    a = a[filas[0]:filas[-1] + 1, cols[0]:cols[-1] + 1]
    rgb = a[:, :, :3].astype(int); r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    H, W = r.shape
    # 2. Fondo magenta/morado (degradado, viñeta y sombra): lo que se le parece y toca el borde.
    morado = (r > g * 1.4) & (b > g * 1.4) & (r + b > 60) & (r - g > 18) & (b - g > 18)
    if oscuro:   # criatura morada oscura (acechador): el fondo es el magenta claro (y la viñeta del borde)
        orilla = np.zeros_like(morado); m = int(min(H, W) * 0.07)
        orilla[:m] = orilla[-m:] = True; orilla[:, :m] = orilla[:, -m:] = True
        morado &= (r + b > 300) | orilla
        morado[:int(H * 0.165)] = True   # el texto pegado a la cabeza: fuera la franja entera
    # Texto blanco de Venice en la franja de arriba.
    arriba = np.zeros_like(morado); arriba[:int(H * 0.18)] = True
    morado |= arriba & (np.minimum(np.minimum(r, g), b) > 225)
    if sombra:   # sombra clara bajo los pies
        abajo = np.zeros_like(morado); abajo[int(H * 0.86):] = True
        morado |= abajo & (r > 200) & (g > 130) & (b > 140)
    lab, n = ndimage.label(morado)
    borde = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    fondo = np.isin(lab, borde[borde > 0])
    # Borde teñido pegado al fondo (dos pasadas).
    for _ in range(2):
        cerca = ndimage.binary_dilation(fondo)
        fondo |= cerca & (r - g > 30) & (b - g > 30)
    # 3. Trozos sueltos: el texto de arriba y las motas.
    lab, n = ndimage.label(~fondo)
    if n:
        tam = ndimage.sum(np.ones_like(lab), lab, index=np.arange(1, n + 1))
        cajas = ndimage.find_objects(lab)
        grande = tam.max()
        for k in range(n):
            y1 = cajas[k][0].stop
            if (y1 < H * 0.17 and tam[k] < grande * 0.5) or tam[k] < 40:
                fondo[lab == k + 1] = True
    a[fondo, 3] = 0
    im = Image.fromarray(a, 'RGBA')
    return im.crop(im.getbbox())


def pulir(im):
    """Tras achicar: quita la bruma casi transparente y las motas sueltas (la animacion por malla las
    dejaba ver como rayitas) y guarda sin perdida para que el borde no vuelva a ensuciarse."""
    a = np.array(im.convert('RGBA'))
    al = a[:, :, 3]
    al[al < 40] = 0
    lab, n = ndimage.label(al > 0)
    if n > 1:
        tam = ndimage.sum(np.ones_like(lab), lab, index=np.arange(1, n + 1))
        for k in range(n):
            if tam[k] < max(30, tam.max() * 0.004):
                al[lab == k + 1] = 0
    # Rayas de 1-2 px que quedan del marco de Venice pegadas al dibujo: son lo fino que la apertura
    # morfologica borra y que llega a 3 px de un borde de la imagen.
    for _ in range(3):
        m = al > 0
        ys, xs = np.where(m)
        if not len(ys):
            break
        y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
        fino = m & ~ndimage.binary_opening(m, structure=np.ones((3, 3)))
        lab, n = ndimage.label(fino, structure=np.ones((3, 3)))
        quito = False
        for k, caja in enumerate(ndimage.find_objects(lab)):
            alto, ancho = caja[0].stop - caja[0].start, caja[1].stop - caja[1].start
            toca = caja[0].start <= y0 + 2 or caja[0].stop >= y1 - 1 or caja[1].start <= x0 + 2 or caja[1].stop >= x1 - 1
            area = int((lab[caja] == k + 1).sum())
            if toca and max(alto, ancho) >= 12 and area <= 3 * (alto + ancho):   # fina aunque haga esquina (L)
                al[lab == k + 1] = 0; quito = True
        if not quito:
            break
    a[:, :, 3] = al
    im = Image.fromarray(a, 'RGBA')
    return im.crop(im.getbbox())


def main():
    hoja = sys.argv[sys.argv.index('--hoja') + 1] if '--hoja' in sys.argv else None
    os.makedirs(MON, exist_ok=True); os.makedirs(HEROE, exist_ok=True)
    hechos, poses = [], {}
    for f in sorted(os.listdir(ORIGEN)):
        base = os.path.splitext(f)[0].lower()
        if not f.lower().endswith(('.png', '.jpg', '.jpeg')):
            continue
        if base in MONSTRUOS:
            im = limpiar(os.path.join(ORIGEN, f), oscuro=MONSTRUOS[base] == 'acechador')
            k = LADO_MON / max(im.size)
            im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
            im = pulir(im)
            dest = os.path.join(MON, MONSTRUOS[base] + '.webp')
            im.save(dest, 'WEBP', lossless=True, method=6)
            hechos.append((MONSTRUOS[base], dest))
        elif base in POSES:
            poses[POSES[base]] = limpiar(os.path.join(ORIGEN, f), sombra=True)
    if poses:
        k = ALTO_HEROE / max(p.height for p in poses.values())
        for nombre, im in poses.items():
            im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
            im = pulir(im)
            dest = os.path.join(HEROE, nombre + '.webp')
            im.save(dest, 'WEBP', lossless=True, method=6)
            hechos.append(('heroe_' + nombre, dest))
    for k, d in hechos:
        print('OK', k, os.path.relpath(d, RAIZ), Image.open(d).size)
    if hoja:
        t, cols = 200, 8
        filas = (len(hechos) + cols - 1) // cols
        c = Image.new('RGBA', (cols * t, filas * t), (11, 26, 18, 255))
        for i, (k, d) in enumerate(hechos):
            im = Image.open(d).convert('RGBA')
            c.alpha_composite(im, ((i % cols) * t + (t - im.width) // 2, (i // cols) * t + (t - im.height) // 2))
        c.save(hoja)


if __name__ == '__main__':
    main()
