"""Monta los dos traileres verticales SIN voz (promo/trailer_2d_9x16.mp4 y promo/trailer_3d_9x16.mp4).

    python tools/promo/montar_t916.py        (las tomas salen de tools/promo/trailers916.mjs)

Reutiliza montar.py (rotulos, cortes con destello, tarjeta final, color BT.709, -14 LUFS);
aqui solo cambia el guion. Tiempos en multiplos de 0,4 s (un tiempo a 150 BPM de musica.py),
asi cada corte y cada cambio de skin cae en el beat. Guion completo, prompts para IA de video
y capa de sonido: promo-trailers-9x16.md (raiz del repo).
"""
import os
import sys
import wave

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import montar as M  # noqa: E402

T916 = os.path.join(M.PROMO, '_t916')
M.TRAB = T916
M.TOMAS = os.path.join(T916, 'tomas')
M.PIEZAS = os.path.join(T916, 'piezas')
M.ROT = os.path.join(T916, 'rotulos')

ROJO = (255, 90, 74)
VERDE = (52, 211, 153)
VIOLETA = (167, 139, 250)

# (toma, segundo de inicio, duracion, chip) · sfx: (segundo dentro de la escena, archivo de audio/sfx, volumen)
GUION = {
    '2d': dict(salida='trailer_2d_9x16.mp4', cta=('2d_jefe', 2.4), escenas=[
        dict(id='gancho', antetitulo='DUENDE QUEST · 2D', titulo=['¿AGUANTAS', 'AL REY GOBLIN?'], sub=None,
             partes=[('2d_gancho', 1.2, 2.0, None)], sfx=[(0.0, 'explosion', 0.9), (0.4, 'golpe', 0.6), (1.2, 'golpe', 0.6), (1.6, 'corte', 0.5)]),
        dict(id='skins', titulo=['ELIGE TU DUENDE'], sub=None,
             partes=[('2d_skins', 0.4, 3.2, ('Esmeralda · Rubí · Solar · Sombrío · Cósmico', ROJO))],
             sfx=[(0.0, 'corte2', 0.6)] + [(0.4 * i, 'boton', 0.45) for i in range(1, 8)]),
        dict(id='mov', titulo=['SALTA, ESQUIVA', 'Y CORRE'], sub='Doble salto y dash con esquiva',
             partes=[('2d_mov', 0.8, 2.8, None)], sfx=[(0.0, 'corte', 0.6), (0.4, 'salto', 0.6), (0.8, 'salto', 0.5), (1.6, 'corte2', 0.6), (2.4, 'salto', 0.5)]),
        dict(id='enemigos', titulo=['ENEMIGOS', 'CON TRUCOS'], sub='Escudos, curas, bombas y furia',
             partes=[('2d_enemigos', 1.0, 3.2, None)], sfx=[(0.0, 'explosion', 0.6), (0.8, 'golpe', 0.55), (1.6, 'golpe', 0.55), (2.4, 'muerte', 0.5), (2.8, 'moneda', 0.5)]),
        dict(id='mundos', titulo=['10 ZONAS'], sub=None,
             partes=[('2d_mundo1', 0.6, 1.2, ('🌴 Selva', VERDE)), ('2d_mundo2', 0.6, 1.2, ('💎 Cavernas', VIOLETA)), ('2d_mundo3', 0.6, 1.2, ('🦅 Acantilados', (96, 165, 250)))],
             sfx=[(0.0, 'corte', 0.6), (1.2, 'corte2', 0.55), (2.4, 'corte', 0.55)]),
        dict(id='jefe', titulo=['DERRIBA AL JEFE'], sub='y llévate su botín',
             partes=[('2d_jefe', 2.0, 3.6, None)], sfx=[(0.0, 'explosion', 0.8), (0.8, 'golpe', 0.6), (1.6, 'golpe', 0.6), (2.6, 'muerte', 0.8), (2.9, 'moneda', 0.7), (3.2, 'moneda', 0.6)]),
    ]),
    '3d': dict(salida='trailer_3d_9x16.mp4', cta=('3d_vuelo', 2.0), escenas=[
        dict(id='gancho', antetitulo='DUENDE QUEST · 3D', titulo=['RODEADO.', '¿Y AHORA?'], sub=None,
             partes=[('3d_gancho', 1.0, 2.0, None)], sfx=[(0.0, 'explosion', 0.9), (0.4, 'golpe', 0.6), (1.2, 'golpe', 0.6), (1.6, 'corte', 0.5)]),
        dict(id='skins', titulo=['TU ESTILO'], sub=None,
             partes=[('3d_skins', 0.4, 3.2, ('Armaduras animadas en 3D', ROJO))],
             sfx=[(0.0, 'corte2', 0.6)] + [(0.4 * i, 'boton', 0.45) for i in range(1, 8)]),
        dict(id='combate', titulo=['COMBOS Y', 'HABILIDADES'], sub=None,
             partes=[('3d_enemigos', 1.0, 3.2, None)], sfx=[(0.0, 'corte', 0.6), (0.4, 'golpe', 0.6), (1.2, 'golpe', 0.6), (2.0, 'explosion', 0.5), (2.8, 'golpe', 0.6)]),
        dict(id='vuelo', titulo=['VUELA SOBRE', 'EL MUNDO'], sub='Bosques, montañas y ruinas',
             partes=[('3d_vuelo', 0.4, 3.6, None)], sfx=[(0.0, 'corte2', 0.6), (0.4, 'salto', 0.5), (2.0, 'corte', 0.4)]),
        dict(id='jefe', titulo=['JEFE MUNDIAL'], sub='Únete a todos los que estén en línea',
             partes=[('3d_jefe', 1.2, 4.0, None)], sfx=[(0.0, 'explosion', 0.9), (0.8, 'golpe', 0.6), (1.6, 'golpe', 0.6), (2.4, 'explosion', 0.6), (3.2, 'golpe', 0.6)]),
    ]),
}

# Dic-2026: cinco cortos más para publicar uno al día (mismas tomas reales, otro gancho).
# python tools/promo/montar_t916.py peru gratis jefe dos vuela  ->  promo/corto_<id>.mp4
GUION.update({
    'peru': dict(salida='corto_peru.mp4', cta=('3d_vuelo', 2.0), escenas=[
        dict(id='gancho', antetitulo='HECHO EN PERÚ', titulo=['LO HICE SOLO:', 'UN MMORPG'], sub='3D y 2D, gratis',
             partes=[('3d_vuelo', 0.4, 2.8, None)], sfx=[(0.0, 'explosion', 0.8), (1.2, 'corte', 0.5)]),
        dict(id='jefe', titulo=['JEFES'], sub='Solo o con otros jugadores',
             partes=[('2d_jefe', 2.0, 2.8, None)], sfx=[(0.0, 'golpe', 0.6), (1.2, 'golpe', 0.6), (2.0, 'muerte', 0.6)]),
        dict(id='3d', titulo=['MUNDO ABIERTO 3D'], sub=None,
             partes=[('3d_jefe', 1.2, 2.8, None)], sfx=[(0.0, 'explosion', 0.7), (1.2, 'golpe', 0.6)]),
        dict(id='2d', titulo=['Y TAMBIÉN EN 2D'], sub='El mismo duende en los dos',
             partes=[('2d_mundo1', 0.6, 1.2, None), ('2d_mundo3', 0.6, 1.2, None)], sfx=[(0.0, 'corte', 0.6), (1.2, 'corte2', 0.55)]),
    ]),
    'gratis': dict(salida='corto_gratis.mp4', cta=('2d_jefe', 2.4), escenas=[
        dict(id='gancho', antetitulo='DUENDE QUEST', titulo=['MMORPG GRATIS', 'SIN DESCARGAR'], sub='Celular, PC o Telegram',
             partes=[('2d_gancho', 1.2, 2.8, None)], sfx=[(0.0, 'explosion', 0.9), (0.8, 'golpe', 0.6), (1.6, 'golpe', 0.6)]),
        dict(id='mov', titulo=['SALTA Y ESQUIVA'], sub=None,
             partes=[('2d_mov', 0.8, 2.4, None)], sfx=[(0.0, 'corte', 0.6), (0.4, 'salto', 0.6), (1.2, 'salto', 0.5)]),
        dict(id='enemigos', titulo=['10 ZONAS', 'HASTA EL NIVEL 60'], sub=None,
             partes=[('2d_enemigos', 1.0, 2.8, None)], sfx=[(0.0, 'explosion', 0.6), (0.8, 'golpe', 0.55), (2.0, 'moneda', 0.5)]),
        dict(id='3d', titulo=['¿PREFIERES 3D?'], sub='También está',
             partes=[('3d_enemigos', 1.0, 2.8, None)], sfx=[(0.0, 'corte2', 0.6), (0.8, 'golpe', 0.6), (2.0, 'explosion', 0.5)]),
    ]),
    'jefe': dict(salida='corto_jefe.mp4', cta=('3d_jefe', 4.0), escenas=[
        dict(id='gancho', antetitulo='JEFE MUNDIAL', titulo=['CADA 30 MINUTOS', 'APARECE ESTO'], sub=None,
             partes=[('3d_jefe', 0.4, 3.2, None)], sfx=[(0.0, 'explosion', 0.9), (0.8, 'golpe', 0.6), (2.0, 'golpe', 0.6)]),
        dict(id='todos', titulo=['TODOS PELEAN', 'JUNTOS'], sub='Y todos se llevan premio',
             partes=[('3d_enemigos', 1.0, 3.2, None)], sfx=[(0.0, 'corte', 0.6), (0.8, 'golpe', 0.6), (2.0, 'explosion', 0.6)]),
        dict(id='2d', titulo=['EN 2D TAMBIÉN', 'HAY JEFES'], sub=None,
             partes=[('2d_jefe', 2.0, 3.6, None)], sfx=[(0.0, 'explosion', 0.8), (1.2, 'golpe', 0.6), (2.6, 'muerte', 0.8), (2.9, 'moneda', 0.7)]),
    ]),
    'dos': dict(salida='corto_dos_mundos.mp4', cta=('3d_vuelo', 2.0), escenas=[
        dict(id='gancho', antetitulo='DUENDE QUEST', titulo=['UN MISMO DUENDE', 'DOS MUNDOS'], sub=None,
             partes=[('3d_skins', 0.4, 2.8, None)], sfx=[(0.0, 'explosion', 0.8), (1.2, 'corte', 0.5)]),
        dict(id='3d', titulo=['3D: VUELA'], sub='Mundo abierto',
             partes=[('3d_vuelo', 0.4, 2.8, None)], sfx=[(0.0, 'corte2', 0.6), (0.4, 'salto', 0.5)]),
        dict(id='2d', titulo=['2D: PIXEL ART'], sub='Plataformas y combos',
             partes=[('2d_skins', 0.4, 2.8, None)], sfx=[(0.0, 'corte', 0.6)] + [(0.4 * i, 'boton', 0.4) for i in range(1, 7)]),
        dict(id='prog', titulo=['LO QUE SUBES EN UNO', 'LO TIENES EN EL OTRO'], sub=None,
             partes=[('2d_mundo2', 0.6, 1.2, None), ('3d_enemigos', 1.0, 1.6, None)], sfx=[(0.0, 'corte', 0.6), (1.2, 'golpe', 0.6)]),
    ]),
    'vuela': dict(salida='corto_vuela.mp4', cta=('3d_vuelo', 2.0), escenas=[
        dict(id='gancho', antetitulo='DUENDE QUEST · 3D', titulo=['¿UN MMORPG', 'DONDE VUELAS?'], sub=None,
             partes=[('3d_vuelo', 0.4, 3.6, None)], sfx=[(0.0, 'explosion', 0.8), (0.8, 'salto', 0.5), (2.4, 'corte', 0.4)]),
        dict(id='combate', titulo=['BAJA Y PELEA'], sub=None,
             partes=[('3d_gancho', 1.0, 2.8, None)], sfx=[(0.0, 'golpe', 0.6), (0.8, 'golpe', 0.6), (1.6, 'explosion', 0.6)]),
        dict(id='jefe', titulo=['JEFES MUNDIALES'], sub='Con todos los que estén en línea',
             partes=[('3d_jefe', 1.2, 3.2, None)], sfx=[(0.0, 'explosion', 0.9), (1.2, 'golpe', 0.6), (2.4, 'golpe', 0.6)]),
    ]),
})
CTA = 3.2

# Las tomas ya vienen encuadradas: el 2D con el zoom del modo trailer (?trailer=1, sin HUD) y el 3D con
# la camara del juego. Sin el zoom de suelo de montar.py (era para tomas con HUD).
M.filtro_toma = lambda toma, formato: 'scale=1080:1920:flags=neighbor' if toma.startswith('2d_') else 'scale=1080:1920:flags=lanczos'


def con_fade(ruta, dur, fin=1.2):
    with wave.open(ruta, 'rb') as w:
        p = w.getparams()
        a = np.frombuffer(w.readframes(p.nframes), dtype='<i2').reshape(-1, 2).astype(np.float32)
    n = int(dur * p.framerate)
    a = a[:n]
    k = int(fin * p.framerate)
    a[-k:] *= np.linspace(1, 0, k)[:, None]
    with wave.open(ruta, 'wb') as w:
        w.setparams(p)
        w.writeframes(a.astype('<i2').tobytes())


def main():
    cual = [a for a in sys.argv[1:] if a in GUION] or list(GUION)
    for k in cual:
        g = GUION[k]
        faltan = [p[0] for e in g['escenas'] for p in e['partes'] if not os.path.exists(os.path.join(M.TOMAS, p[0] + '.mp4'))]
        if faltan:
            print(k, 'faltan tomas:', ', '.join(sorted(set(faltan))), '(graba con node tools/promo/trailers916.mjs)')
            continue
        cta = g['cta']
        if not os.path.exists(os.path.join(M.TOMAS, cta[0] + '.mp4')):
            cta = (g['escenas'][-1]['partes'][0][0], 1.0)
        M.ESCENAS, M.CTA_FONDO, M.CTA_DUR = g['escenas'], cta, CTA
        M.DURACION = sum(p[2] for e in g['escenas'] for p in e['partes']) + CTA
        mudo, golpes, t = M.montar('v')
        audio = os.path.join(T916, f'audio_{k}.wav')
        M.mezclar_audio(golpes, audio)
        con_fade(audio, M.DURACION)
        salida = os.path.join(M.PROMO, g['salida'])
        M.exportar(mudo, audio, salida, False)
        print(g['salida'], f'{M.duracion(salida):.2f} s', f'{os.path.getsize(salida) / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
