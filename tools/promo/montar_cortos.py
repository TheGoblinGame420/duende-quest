"""Monta los 5 cortos verticales de dic-2026 (promo/corto_*.mp4) con las tomas de tools/promo/cortos.mjs.

    python tools/promo/montar_cortos.py               (los cinco)
    python tools/promo/montar_cortos.py peru jefes    (solo esos)

Cada corto usa tomas PROPIAS (ninguna se repite entre cortos) y su propia música (DQ_MUSICA de musica.py).
Reutiliza montar.py (rotulos, cortes con destello, tarjeta final, color BT.709, -14 LUFS).
Tiempos en multiplos de 0,4 s (un tiempo de la musica a 150 BPM).
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import montar as M  # noqa: E402
from montar_t916 import con_fade, CTA  # noqa: E402

BASE = os.path.join(M.PROMO, '_cortos')
M.TRAB = BASE
M.TOMAS = os.path.join(BASE, 'tomas')
M.PIEZAS = os.path.join(BASE, 'piezas')
M.ROT = os.path.join(BASE, 'rotulos')

# 2D en vertical: el juego ocupa una franja; se acerca 1,35x sobre la accion (pixel nitido).
# 3D: ya viene encuadrado.
# CROP_X: tomas donde la camara topa con el borde del mapa y la accion queda a la derecha.
CROP_X = {'c2_captura': 280}
M.filtro_toma = lambda toma, formato: (f'crop=800:1422:{CROP_X.get(toma, 140)}:441,scale=1080:1920:flags=neighbor'
                                       if toma.startswith('c2_') else 'scale=1080:1920:flags=lanczos')

G, C, C2, S, MU, MO, B, E = 'golpe', 'corte', 'corte2', 'salto', 'muerte', 'moneda', 'boton', 'explosion'

GUION = {
    # (a) Tour: hecho en Perú, 3D y 2D, cinco lugares distintos.
    'peru': dict(salida='corto_peru.mp4', musica=0, cta=('c3_vuelo_acantilados', 3.0), escenas=[
        dict(id='gancho', antetitulo='HECHO EN PERÚ', titulo=['LO HICE SOLO:', 'UN MMORPG'], sub='Gratis, en el navegador',
             partes=[('c3_pueblo', 1.2, 3.2, None)], sfx=[(0.0, E, 0.8), (1.6, C, 0.5)]),
        dict(id='3d', titulo=['MUNDO ABIERTO', 'EN 3D'], sub='Cumbres del Ocaso',
             partes=[('c3_vuelo_cumbres', 1.6, 2.8, None)], sfx=[(0.0, C2, 0.6), (0.4, S, 0.5)]),
        dict(id='2d', titulo=['Y TAMBIÉN', 'EN 2D'], sub='Desierto Dorado',
             partes=[('c2_desierto', 1.2, 2.8, None)], sfx=[(0.0, C, 0.6), (0.8, G, 0.6), (1.6, G, 0.6), (2.4, MO, 0.5)]),
        dict(id='zonas', titulo=['10 ZONAS'], sub='Abismo Marino',
             partes=[('c2_abismo', 1.2, 2.8, None)], sfx=[(0.0, C2, 0.6), (1.2, G, 0.55)]),
        dict(id='fin', titulo=['¿TE UNES?'], sub='Acantilados Mágicos',
             partes=[('c3_vuelo_acantilados', 0.4, 2.4, None)], sfx=[(0.0, C, 0.6), (0.4, S, 0.5)]),
    ]),
    # (b) 2D: gratis, clases, castillo y mazmorra.
    'gratis': dict(salida='corto_gratis.mp4', musica=1, cta=('c2_mazmorra', 3.6), escenas=[
        dict(id='gancho', antetitulo='DUENDE QUEST · 2D', titulo=['MMORPG GRATIS', 'SIN DESCARGAR'], sub='En el celular o la PC',
             partes=[('c2_pueblo', 0.8, 3.2, None)], sfx=[(0.0, E, 0.8), (1.2, S, 0.5)]),
        dict(id='mago', titulo=['SÉ MAGO...'], sub='Bosque Nocturno',
             partes=[('c2_noche', 1.2, 2.8, None)], sfx=[(0.0, C, 0.6), (0.8, G, 0.6), (1.6, G, 0.6)]),
        dict(id='guerrero', titulo=['...O GUERRERO'], sub='Colinas Rojas',
             partes=[('c2_amanecer', 1.2, 2.8, None)], sfx=[(0.0, C2, 0.6), (0.4, G, 0.6), (1.2, G, 0.6), (2.0, MU, 0.5)]),
        dict(id='castillo', titulo=['CASTILLO DEL', 'REY GOBLIN'], sub=None,
             partes=[('c2_castillo', 1.2, 2.8, None)], sfx=[(0.0, C, 0.6), (0.8, G, 0.6), (2.0, MO, 0.5)]),
        dict(id='mazmorra', titulo=['MAZMORRAS'], sub='Nido de la Reina Araña',
             partes=[('c2_mazmorra', 0.8, 2.8, None)], sfx=[(0.0, E, 0.7), (0.8, G, 0.6), (1.6, G, 0.6), (2.4, MU, 0.6)]),
    ]),
    # (c) Criaturas: captura, compañero, vecinos.
    'criaturas': dict(salida='corto_criaturas.mp4', musica=2, cta=('c2_companero', 3.0), escenas=[
        dict(id='gancho', antetitulo='DUENDE QUEST', titulo=['DEBILÍTALA', 'Y CAPTÚRALA'], sub='Tecla C o el botón de la red',
             partes=[('c2_captura', 0.0, 3.6, None)], sfx=[(0.0, G, 0.7), (1.2, B, 0.6), (1.6, MO, 0.7), (2.0, MO, 0.6)]),
        dict(id='sigue', titulo=['TE SIGUE', 'A TODAS PARTES'], sub='Y los demás la ven',
             partes=[('c2_companero', 0.4, 2.8, None)], sfx=[(0.0, C2, 0.6), (0.8, S, 0.5), (2.0, S, 0.5)]),
        dict(id='zonas', titulo=['CRIATURAS', 'EN CADA ZONA'], sub='Selva Esmeralda',
             partes=[('c2_selva', 1.2, 2.8, None)], sfx=[(0.0, C, 0.6), (0.8, G, 0.6), (1.6, G, 0.6)]),
        dict(id='equipo', titulo=['ARMA TU EQUIPO'], sub='Hasta 3 criaturas',
             partes=[('c2_cavernas', 1.2, 2.4, None)], sfx=[(0.0, C2, 0.6), (0.8, G, 0.55), (1.6, MU, 0.5)]),
        dict(id='vecinos', titulo=['AYUDA A', 'LOS VECINOS'], sub='Encargos con premio',
             partes=[('c2_vecino', 0.8, 2.8, None)], sfx=[(0.0, C, 0.6), (1.2, MO, 0.5)]),
    ]),
    # (d) Combate: jefe mundial, rodeado, jefa de mazmorra.
    'jefes': dict(salida='corto_jefes.mp4', musica=3, cta=('c3_jefe', 4.0), escenas=[
        dict(id='gancho', antetitulo='JEFE MUNDIAL', titulo=['CADA 30 MINUTOS', 'SALE ESTE JEFE'], sub='Todos los conectados pelean juntos',
             partes=[('c3_jefe', 0.8, 3.2, None)], sfx=[(0.0, E, 0.9), (0.8, G, 0.6), (2.0, G, 0.6)]),
        dict(id='rodeado', titulo=['RODEADO'], sub='Picos Tormenta',
             partes=[('c3_pelea_tormenta', 1.2, 2.8, None)], sfx=[(0.0, C, 0.6), (0.4, G, 0.6), (1.2, G, 0.6), (2.0, E, 0.5)]),
        dict(id='castillo', titulo=['¿CUÁNTOS', 'AGUANTAS?'], sub='Castillo del Rey Goblin',
             partes=[('c3_pelea_castillo', 1.2, 2.8, None)], sfx=[(0.0, C2, 0.6), (0.8, G, 0.6), (1.6, G, 0.6), (2.4, E, 0.5)]),
        dict(id='reina', titulo=['LA REINA ARAÑA'], sub='Jefa de mazmorra',
             partes=[('c2_jefa', 1.6, 3.2, None)], sfx=[(0.0, E, 0.8), (0.8, G, 0.6), (1.6, G, 0.6), (2.4, MU, 0.7)]),
        dict(id='cumbres', titulo=['¿TE ATREVES?'], sub='Cumbres del Ocaso',
             partes=[('c2_cumbres', 1.2, 2.4, None)], sfx=[(0.0, C, 0.6), (0.8, G, 0.6), (1.6, MO, 0.5)]),
    ]),
    # (e) Vuelo: tres zonas desde el aire y una pelea abajo.
    'vuela': dict(salida='corto_vuela.mp4', musica=4, cta=('c3_vuelo_selva', 3.6), escenas=[
        dict(id='gancho', antetitulo='DUENDE QUEST · 3D', titulo=['¿UN MMORPG', 'DONDE VUELAS?'], sub=None,
             partes=[('c3_vuelo_desierto', 1.2, 3.2, None)], sfx=[(0.0, E, 0.8), (0.8, S, 0.5), (2.4, C, 0.4)]),
        dict(id='mar', titulo=['SOBRE EL MAR'], sub='Abismo Marino',
             partes=[('c3_vuelo_abismo', 1.6, 2.8, None)], sfx=[(0.0, C2, 0.6), (0.4, S, 0.5)]),
        dict(id='selva', titulo=['SOBRE LA SELVA'], sub='Selva Esmeralda',
             partes=[('c3_vuelo_selva', 1.2, 2.4, None)], sfx=[(0.0, C, 0.6), (0.8, S, 0.5)]),
        dict(id='baja', titulo=['BAJA Y PELEA'], sub='Cavernas Abisales',
             partes=[('c3_pelea_cavernas', 1.2, 2.8, None)], sfx=[(0.0, E, 0.7), (0.4, G, 0.6), (1.2, G, 0.6), (2.0, G, 0.6)]),
        dict(id='2d', titulo=['TAMBIÉN EN 2D'], sub='Acantilados Mágicos',
             partes=[('c2_acantilados', 1.2, 2.4, None)], sfx=[(0.0, C2, 0.6), (0.8, G, 0.6), (1.6, MO, 0.5)]),
    ]),
}


def main():
    cual = [a for a in sys.argv[1:] if a in GUION] or list(GUION)
    usadas = {}
    for k, g in GUION.items():   # ninguna toma se repite entre cortos
        for e in g['escenas']:
            for p in e['partes']:
                assert usadas.setdefault(p[0], k) == k, f'{p[0]} se repite en {k} y {usadas[p[0]]}'
    for k in cual:
        g = GUION[k]
        faltan = sorted({p[0] for e in g['escenas'] for p in e['partes'] if not os.path.exists(os.path.join(M.TOMAS, p[0] + '.mp4'))})
        if faltan:
            print(k, 'faltan tomas:', ', '.join(faltan), '(graba con node tools/promo/cortos.mjs)')
            continue
        M.ESCENAS, M.CTA_FONDO, M.CTA_DUR = g['escenas'], g['cta'], CTA
        M.DURACION = sum(p[2] for e in g['escenas'] for p in e['partes']) + CTA
        mudo, golpes, t = M.montar('v')
        os.environ['DQ_MUSICA'] = str(g['musica'])
        audio = os.path.join(BASE, f'audio_{k}.wav')
        M.mezclar_audio(golpes, audio)
        con_fade(audio, M.DURACION)
        salida = os.path.join(M.PROMO, g['salida'])
        M.exportar(mudo, audio, salida, False)
        print(g['salida'], f'{M.duracion(salida):.2f} s', f'{os.path.getsize(salida) / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
