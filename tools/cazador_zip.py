"""Empaqueta Duende Cazador para YouTube Playables.

    python tools/cazador_zip.py

Sale promo/youtube/duende-cazador.zip (index.html en la raiz + juego.js + assets/
con solo las imagenes que usa el juego). /promo no se publica ni se sube a git.

Diferencias con la version web (cazador/):
- index.html carga el SDK oficial (https://www.youtube.com/game_api/v1) antes del juego.
- Sin favicon ni ?v= (YouTube sirve sus propios archivos).
- El juego detecta ytgame.IN_PLAYABLES_ENV y usa la nube de YouTube, su idioma,
  su silencio y su pausa; quita el boton de sonido propio y el enlace al MMO.
"""
import os
import re
import zipfile

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SALIDA = os.path.join(RAIZ, 'promo', 'youtube', 'duende-cazador.zip')

HOJAS = ['goblin_normal', 'hongo', 'rana', 'pajaro', 'conejo', 'baba', 'zarigueya', 'aguila', 'serpiente', 'goblin_lord',
         'esqueleto', 'goblin_assassin', 'lagarto', 'goblin_samurai', 'arana', 'fantasma', 'goblin_mage', 'cosa',
         'murcielago', 'espectro', 'goblin_knight', 'hellhound', 'hellgato']
# Mascotas misticas del MMO, version pequeña (96x96, ~6 KB cada una).
MISTICAS = ['gato_duende', 'hongo_brillante', 'zorro_mistico', 'escarabajo_aureo', 'sapo_rey', 'buho_runas',
            'golem_cristal', 'dragon_jade', 'lobo_sombrio', 'fenix_esmeralda']
ESCENAS = ['selva', 'desierto', 'cavernas', 'noche', 'cumbres']
ASSETS = ['skins/duende_anim.png', 'cazador/heroe.webp'] + [f'enemigos/sheets/{h}.png' for h in HOJAS] \
    + [f'fondos/{e}_{k}.png' for e in ESCENAS for k in ('lejos', 'cerca')]     + [f'mascotas/{m}_s.webp' for m in MISTICAS]
# Arte nuevo (v419): monstruos, poses del duende, insignias, logo y fondo de la tarjeta (lo que exista en disco).
for _d in ('cazador/mon', 'cazador/heroe', 'insignias'):
    _p = os.path.join(RAIZ, 'assets', _d)
    if os.path.isdir(_p): ASSETS += sorted(f'{_d}/{f}' for f in os.listdir(_p) if f.endswith('.webp'))
ASSETS += [a for a in ('cazador/logo.webp', 'cazador/tarjeta.webp') if os.path.exists(os.path.join(RAIZ, 'assets', a))]


def main():
    html = open(os.path.join(RAIZ, 'cazador', 'index.html'), encoding='utf-8').read()
    # Sin cuenta, ranking ni Telegram en YouTube (no se permiten llamadas fuera ni inicio de sesion).
    html = re.sub(r'<!--WEB:.*?<!--/WEB-->\n?', '', html, flags=re.S)
    assert 'nube.js' not in html and 'supabase' not in html, 'quedo el bloque web en el paquete'
    html = html.replace('<!--YT_SDK-->', '<script src="https://www.youtube.com/game_api/v1"></script>')
    html = re.sub(r'\s*<link rel="(?:icon|apple-touch-icon)"[^>]*>', '', html)
    html = re.sub(r'juego\.js\?v=\d+', 'juego.js', html).replace('<html lang="es">', '<html lang="en">')
    html = html.replace('<title>Duende Cazador · Duende Quest</title>', '<title>Duende Catcher</title>')
    juego = open(os.path.join(RAIZ, 'cazador', 'juego.js'), encoding='utf-8').read()
    # Fuera de localhost el gancho de pruebas no existe, pero en el paquete ni se envia.
    juego = re.sub(r"\n  if \(location\.hostname === 'localhost'.*?\n  \}\n", '\n', juego, flags=re.S)
    assert 'window.__caz = ' not in juego, 'no se pudo quitar el gancho de pruebas'
    os.makedirs(os.path.dirname(SALIDA), exist_ok=True)
    total = 0
    with zipfile.ZipFile(SALIDA, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('index.html', html)
        z.writestr('juego.js', juego)
        total += len(html) + len(juego)
        for a in ASSETS:
            ruta = os.path.join(RAIZ, 'assets', a)
            z.write(ruta, 'assets/' + a)
            total += os.path.getsize(ruta)
    print(f'OK {SALIDA}  ({len(ASSETS) + 2} archivos, {total / 1024:.0f} KB sin comprimir, '
          f'{os.path.getsize(SALIDA) / 1024:.0f} KB el zip)')


if __name__ == '__main__':
    main()
