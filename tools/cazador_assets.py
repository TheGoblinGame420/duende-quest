"""Pasa las imagenes hechas con Gemini a los formatos del juego.

    python tools/cazador_assets.py [carpeta]      (por defecto promo/gemini)

Nombres de archivo que entiende (png o jpg; ver promo/cazador-assets-gemini.md):
  insignia_<id>.png   → assets/insignias/<id>.webp (256x256, fondo magenta quitado) y la id
                        entra en INS_CON_IMAGEN de cazador/juego.js
  fondo_tarjeta.png   → assets/cazador/tarjeta.webp (1080x1080, fondo de la tarjeta para compartir)
  icono.png           → assets/cazador/icono-512.png (512x512)
  portada.png         → assets/cazador/portada-640x360.png (foto de la Mini App de Telegram) y portada-1280x720.png
  logo.png            → assets/cazador/logo.webp (fondo magenta quitado, 900 px de ancho)
  nft_<mistica>.png   → promo/nft/<mistica>.png (1024x1024; NO se publica: es para el paso del NFT)
"""
import os
import re
import sys

from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORIGEN = sys.argv[1] if len(sys.argv) > 1 else os.path.join(RAIZ, 'promo', 'gemini')
INSIGNIAS = ['primera', 'cazador10', 'coleccion', 'mistica', 'misticas5', 'misticas10', 'jefe', 'ola10', 'ola20',
             'combo5', 'puntos50k', 'pionero']
MISTICAS = ['gato_duende', 'hongo_brillante', 'zorro_mistico', 'escarabajo_aureo', 'sapo_rey', 'buho_runas',
            'golem_cristal', 'dragon_jade', 'lobo_sombrio', 'fenix_esmeralda']


def sin_magenta(im):
    """Quita el fondo magenta (#FF00FF) que se le pide a Gemini, con borde suave."""
    im = im.convert('RGBA')
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            # Cuanto se parece a magenta: rojo y azul altos, verde bajo.
            m = min(r, b) - g
            if m > 120:
                px[x, y] = (r, g, b, 0)
            elif m > 60:
                k = (m - 60) / 60
                px[x, y] = (int(r * (1 - k) + g * k), g, int(b * (1 - k) + g * k), int(a * (1 - k)))
    return im.crop(im.getbbox()) if im.getbbox() else im


def cuadrado(im, lado):
    """Centra en un cuadrado transparente y escala."""
    l = max(im.width, im.height)
    lienzo = Image.new('RGBA', (l, l), (0, 0, 0, 0))
    lienzo.paste(im, ((l - im.width) // 2, (l - im.height) // 2), im)
    return lienzo.resize((lado, lado), Image.LANCZOS)


def recorte(im, w, h):
    """Recorta al centro con la proporcion pedida y escala."""
    im = im.convert('RGB')
    if im.width / im.height > w / h:
        nw = int(im.height * w / h); x = (im.width - nw) // 2; im = im.crop((x, 0, x + nw, im.height))
    else:
        nh = int(im.width * h / w); y = (im.height - nh) // 2; im = im.crop((0, y, im.width, y + nh))
    return im.resize((w, h), Image.LANCZOS)


def main():
    if not os.path.isdir(ORIGEN):
        print('No existe', ORIGEN); return
    hechos, con_imagen = [], []
    os.makedirs(os.path.join(RAIZ, 'assets', 'insignias'), exist_ok=True)
    os.makedirs(os.path.join(RAIZ, 'assets', 'cazador'), exist_ok=True)
    for f in sorted(os.listdir(ORIGEN)):
        base, ext = os.path.splitext(f.lower())
        if ext not in ('.png', '.jpg', '.jpeg', '.webp'):
            continue
        im = Image.open(os.path.join(ORIGEN, f))
        dest = None
        if base.startswith('insignia_') and base[9:] in INSIGNIAS:
            dest = os.path.join(RAIZ, 'assets', 'insignias', base[9:] + '.webp')
            cuadrado(sin_magenta(im), 256).save(dest, 'WEBP', quality=88)
            con_imagen.append(base[9:])
        elif base == 'fondo_tarjeta':
            dest = os.path.join(RAIZ, 'assets', 'cazador', 'tarjeta.webp')
            recorte(im, 1080, 1080).save(dest, 'WEBP', quality=82)
        elif base == 'icono':
            dest = os.path.join(RAIZ, 'assets', 'cazador', 'icono-512.png')
            recorte(im, 512, 512).save(dest, optimize=True)
        elif base == 'portada':
            dest = os.path.join(RAIZ, 'assets', 'cazador', 'portada-640x360.png')
            recorte(im, 640, 360).save(dest, optimize=True)
            recorte(im, 1280, 720).save(os.path.join(RAIZ, 'assets', 'cazador', 'portada-1280x720.png'), optimize=True)
        elif base == 'logo':
            dest = os.path.join(RAIZ, 'assets', 'cazador', 'logo.webp')
            lg = sin_magenta(im); lg = lg.resize((900, round(lg.height * 900 / lg.width)), Image.LANCZOS)
            lg.save(dest, 'WEBP', quality=90)
        elif base.startswith('nft_') and base[4:] in MISTICAS:
            os.makedirs(os.path.join(RAIZ, 'promo', 'nft'), exist_ok=True)
            dest = os.path.join(RAIZ, 'promo', 'nft', base[4:] + '.png')
            recorte(im, 1024, 1024).save(dest, optimize=True)
        if dest:
            hechos.append(os.path.relpath(dest, RAIZ))
        else:
            print('  (no reconozco el nombre, lo salto)', f)
    if con_imagen:
        ruta = os.path.join(RAIZ, 'cazador', 'juego.js')
        js = open(ruta, encoding='utf-8').read()
        m = re.search(r"const INS_CON_IMAGEN = \[(.*?)\];", js)
        ya = re.findall(r"'(\w+)'", m.group(1)) if m else []
        todas = [i for i in INSIGNIAS if i in set(ya) | set(con_imagen)]
        js = re.sub(r"const INS_CON_IMAGEN = \[.*?\];", 'const INS_CON_IMAGEN = [' + ', '.join(f"'{i}'" for i in todas) + '];', js)
        open(ruta, 'w', encoding='utf-8', newline='').write(js)
    for h in hechos:
        print('OK', h)
    print(f'{len(hechos)} imagenes listas.' + (' Insignias con imagen: ' + ', '.join(con_imagen) if con_imagen else ''))


if __name__ == '__main__':
    main()
