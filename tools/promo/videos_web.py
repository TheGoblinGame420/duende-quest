"""20 videos 9:16 (5 por juego) para TikTok, Reels y Facebook: llevan a crear la cuenta en la WEB.
    python tools/promo/videos_web.py [id ...]    -> promo/videos_web/<id>.mp4
Usa el kit de videos del dueño (voz es-PE, subtítulos por palabra, beat original, -14 LUFS),
las tomas de promo/_web/tomas (tools/promo/tomas_web.mjs + cortos de dic) y las placas de cierres_web.py.
Publicidad honesta: nada de token, nada de premios en dinero, nada de escasez.
"""
import json, os, subprocess, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
WEB = os.path.join(RAIZ, 'promo', '_web')
SAL = os.path.join(RAIZ, 'promo', 'videos_web')
KIT = os.path.join(os.path.dirname(os.path.dirname(RAIZ)), 'DE CERO A 100 CON CLAUDE', 'WEBS PARA ACADEMIAS', 'redes', 'videos', 'kit')
os.makedirs(os.path.join(WEB, 'guiones'), exist_ok=True); os.makedirs(SAL, exist_ok=True)

CTA = {
    'mundo': 'Crea tu cuenta gratis en duendequest punto com. Link en mi perfil.',
    'mmo': 'Crea tu cuenta gratis en duendequest punto com. Link en mi perfil.',
    'cazador': 'Crea tu cuenta gratis en duendequest punto com. Link en mi perfil.',
    'chicha': 'Crea tu cuenta gratis y juega Chicha Wars en duendequest punto com. Link en mi perfil.',
}
CTA_CLIP = {'mundo': ('c3_vuelo_acantilados', 0.6), 'mmo': ('c2_selva', 0.6), 'cazador': ('caz_pelea', 4.0), 'chicha': ('cw_juego', 4.0)}
F = lambda texto, clip, ss=0.4, rojo=(), **k: dict(texto=texto, clip=clip + '.mp4', ss=ss, rojo=list(rojo), **k)
V = {
  # ── ORIGINS 3D
  'mundo1': ('mundo', 'Un mundo 3D\nsin descargar nada', [
    F('Este mundo en 3D se juega desde el navegador.', 'c3_pueblo', 0.5, ['3D', 'navegador']),
    F('Sales de la aldea,', 'c3_vuelo_selva', 0.6, ['aldea']),
    F('vuelas sobre las cumbres', 'c3_vuelo_cumbres', 0.4, ['cumbres']),
    F('y peleas contra jefes gigantes.', 'c3_jefe', 0.5, ['jefes', 'gigantes']),
    F('Con tu cuenta, tu progreso queda guardado.', 'c3_vuelo_acantilados', 0.4, ['cuenta', 'guardado'])]),
  'mundo2': ('mundo', 'Tu mismo duende\nen 2D y en 3D', [
    F('Tengo un juego con dos mundos.', '3d_gancho', 0.3, ['dos', 'mundos']),
    F('Uno en 3D,', 'c3_vuelo_desierto', 0.5, ['3D']),
    F('otro en pixel art 2D,', 'c2_desierto', 0.5, ['pixel', 'art']),
    F('y tu personaje es el mismo en los dos.', '3d_skins', 0.4, ['mismo']),
    F('Creas una sola cuenta y juegas en los dos.', 'c3_pueblo', 1.5, ['sola', 'cuenta'])]),
  'mundo3': ('mundo', '¿Te animas\ncon este jefe?', [
    F('Este es uno de los jefes del mundo 3D.', '3d_jefe', 0.4, ['jefes']),
    F('Esquiva,', 'c3_pelea_castillo', 0.4, ['Esquiva']),
    F('usa tus habilidades', 'c3_pelea_tormenta', 0.4, ['habilidades']),
    F('y llévate su botín.', 'c3_jefe', 1.6, ['botín']),
    F('Se juega gratis desde el celular o la compu.', 'c3_pelea_cavernas', 0.4, ['gratis', 'celular'])]),
  'mundo4': ('mundo', 'Armaduras que\nse ganan jugando', [
    F('Mira estas armaduras.', '3d_skins', 0.3, ['armaduras']),
    F('Cada clase pelea distinto:', '3d_enemigos', 0.4, ['clase']),
    F('guerrero, mago, arquero o asesino.', 'c3_pelea_castillo', 1.2, ['guerrero', 'mago', 'arquero', 'asesino']),
    F('Subes hasta el nivel cien.', 'c3_vuelo_abismo', 0.4, ['cien']),
    F('Tu duende se guarda en tu cuenta.', '3d_vuelo', 0.4, ['cuenta'])]),
  'mundo5': ('mundo', 'Cinco regiones\npara explorar', [
    F('Selva,', 'c3_vuelo_selva', 1.0, ['Selva']),
    F('desierto,', 'c3_vuelo_desierto', 1.0, ['desierto']),
    F('acantilados,', 'c3_vuelo_acantilados', 1.0, ['acantilados']),
    F('cumbres nevadas', 'c3_vuelo_cumbres', 1.0, ['cumbres']),
    F('y el abismo.', 'c3_vuelo_abismo', 1.0, ['abismo']),
    F('Todo en un juego hecho en Perú, gratis en la web.', 'c3_pueblo', 0.8, ['Perú', 'gratis'])]),
  # ── CLASSIC 2D
  'mmo1': ('mmo', 'Un MMORPG\npixel art gratis', [
    F('Este es un MMORPG en pixel art.', 'c2_pueblo', 0.4, ['MMORPG', 'pixel']),
    F('Juegas con gente real en línea,', 'c2_selva', 0.4, ['gente', 'real']),
    F('recorres zonas distintas', 'c2_castillo', 0.4, ['zonas']),
    F('y subes de nivel peleando.', 'c2_desierto', 0.8, ['nivel']),
    F('No se descarga: se abre en el navegador.', 'c2_acantilados', 0.4, ['navegador'])]),
  'mmo2': ('mmo', 'Atrapa monstruos\ncon una red', [
    F('Debilitas al monstruo', 'c2_captura', 0.2, ['Debilitas']),
    F('y le lanzas la red.', 'c2_captura', 1.6, ['red']),
    F('Si lo atrapas, se queda contigo', 'c2_companero', 0.4, ['atrapas']),
    F('y te sigue por el mapa.', 'c2_companero', 1.8, ['sigue']),
    F('Tus criaturas se guardan en tu cuenta.', 'c2_vecino', 0.4, ['criaturas', 'cuenta'])]),
  'mmo3': ('mmo', 'Mazmorras\ny jefes en 2D', [
    F('Entras a la mazmorra,', 'c2_mazmorra', 0.4, ['mazmorra']),
    F('solo o con amigos,', 'c2_castillo', 1.5, ['amigos']),
    F('y al final te espera el jefe.', 'c2_jefa', 0.4, ['jefe']),
    F('Gánale y te llevas su botín.', '2d_jefe', 0.4, ['botín']),
    F('Gratis desde el celular o la compu.', 'c2_cavernas', 0.4, ['Gratis'])]),
  'mmo4': ('mmo', 'El mundo cambia\nde día y de noche', [
    F('Amanece en el pueblo,', 'c2_amanecer', 0.4, ['Amanece']),
    F('llega la tormenta,', 'c2_tormenta', 0.4, ['tormenta']),
    F('y de noche salen otros monstruos.', 'c2_noche', 0.4, ['noche']),
    F('Hay cuevas, cumbres y desiertos.', 'c2_cumbres', 0.4, ['cuevas', 'cumbres', 'desiertos']),
    F('Con tu cuenta no pierdes nada de lo que ganas.', 'c2_selva', 1.5, ['cuenta'])]),
  'mmo5': ('mmo', 'Hice un MMORPG\nyo solo', [
    F('Estudio Derecho y en mis ratos hice este juego.', '2d_mov', 0.4, ['Derecho', 'juego']),
    F('Es un MMORPG en 2D,', '2d_mundo2', 0.4, ['MMORPG']),
    F('con skins,', '2d_skins', 0.4, ['skins']),
    F('monstruos y jefes.', '2d_enemigos', 0.4, ['jefes']),
    F('Pruébalo y dime qué le falta.', '2d_mundo3', 0.4, ['Pruébalo'])]),
  # ── DUENDE CAZADOR
  'cazador1': ('cazador', 'Debilita al monstruo\ny lánzale la red', [
    F('En Duende Cazador', 'caz_portada', 0.3, ['Cazador']),
    F('le pegas al monstruo hasta debilitarlo', 'caz_pelea', 0.5, ['debilitarlo']),
    F('y luego le lanzas tu red.', 'caz_pelea', 3.5, ['red']),
    F('Cada monstruo que atrapas va a tu colección.', 'caz_coleccion', 0.3, ['colección']),
    F('Se juega en el celular, sin descargar.', 'caz_desierto', 0.4, ['celular'])]),
  'cazador2': ('cazador', '¿Pasas la\noleada cinco?', [
    F('En la oleada cinco aparece el Rey Goblin.', 'caz_jefe', 0.3, ['Rey', 'Goblin']),
    F('Te lanza calaveras,', 'caz_jefe', 2.4, ['calaveras']),
    F('te aturde', 'caz_jefe', 4.2, ['aturde']),
    F('y tienes que esquivar todo.', 'caz_jefe', 5.6, ['esquivar']),
    F('¿Cuántas oleadas aguantas tú?', 'caz_pelea', 1.0, ['aguantas'])]),
  'cazador3': ('cazador', 'Cinco zonas\ny un jefe en cada una', [
    F('Empiezas en la selva,', 'caz_pelea', 0.4, ['selva']),
    F('cruzas el desierto de las huacas', 'caz_desierto', 0.4, ['desierto', 'huacas']),
    F('y bajas a las cavernas de cristal.', 'caz_cavernas', 0.4, ['cavernas']),
    F('Cada zona tiene sus propios monstruos.', 'caz_zonas', 0.3, ['monstruos']),
    F('Tu récord se guarda en tu cuenta.', 'caz_cavernas', 3.0, ['récord', 'cuenta'])]),
  'cazador4': ('cazador', 'Atrápalos\na todos', [
    F('Esta es mi colección de monstruos.', 'caz_coleccion', 0.3, ['colección']),
    F('Cada uno se atrapa con la red,', 'caz_pelea', 2.0, ['red']),
    F('y los que atrapas también aparecen', 'caz_desierto', 2.0, ['atrapas']),
    F('en el juego grande de Duende Quest.', 'c2_companero', 0.4, ['Duende', 'Quest']),
    F('Crea tu cuenta para no perder ninguno.', 'caz_coleccion', 1.5, ['cuenta'])]),
  'cazador5': ('cazador', 'Elige tu\nhéroe', [
    F('Puedes jugar con distintos héroes', 'caz_tienda', 0.3, ['héroes']),
    F('y armaduras que cambian tu estilo.', 'caz_tienda', 1.8, ['armaduras']),
    F('Las monedas se ganan jugando,', 'caz_pelea', 1.0, ['jugando']),
    F('oleada tras oleada.', 'caz_cavernas', 1.0, ['oleada']),
    F('Para usar la tienda necesitas tu cuenta.', 'caz_tienda', 1.2, ['tienda', 'cuenta'])]),
  # ── CHICHA WARS
  'chicha1': ('chicha', 'Un juego de\nchicha morada', [
    F('Hice un juego sobre la chicha morada.', 'cw_portada', 0.3, ['chicha', 'morada']),
    F('Atiendes tu puesto en la plaza,', 'cw_juego', 0.4, ['puesto', 'plaza']),
    F('preparas la chicha en tu olla', 'cw_juego', 3.0, ['olla']),
    F('y la vendes a tus clientes.', 'cw_oleada', 0.6, ['vendes']),
    F('Es gratis y se juega en el celular.', 'cw_portada', 2.0, ['gratis', 'celular'])]),
  'chicha2': ('chicha', '¡Los duendes\nse roban la chicha!', [
    F('Cuidado: los duendes vienen a robarte.', 'cw_oleada', 0.4, ['duendes', 'robarte']),
    F('Tócalos para espantarlos', 'cw_oleada', 2.0, ['espantarlos']),
    F('antes de que se lleven tu chicha.', 'cw_juego', 1.0, ['chicha']),
    F('Cada oleada viene con más.', 'cw_oleada', 4.0, ['oleada']),
    F('¿Hasta qué oleada llegas?', 'cw_juego', 5.0, ['oleada'])]),
  'chicha3': ('chicha', 'Siembra tu\npropia chacra', [
    F('En tu granja siembras maíz morado,', 'cw_chacra', 0.3, ['maíz', 'morado']),
    F('piña, canela y limón.', 'cw_chacra', 2.0, ['piña', 'canela', 'limón']),
    F('Con tu cosecha preparas la chicha', 'cw_cocina', 0.4, ['cosecha']),
    F('y con lo que vendes mejoras tu puesto.', 'cw_mejoras', 0.4, ['mejoras']),
    F('Tu granja queda guardada en tu cuenta.', 'cw_chacra', 2.4, ['cuenta'])]),
  'chicha4': ('chicha', 'Del cucharón de madera\nal de oro', [
    F('Tus herramientas tienen cinco rarezas.', 'cw_mejoras', 0.3, ['cinco', 'rarezas']),
    F('El cucharón cocina más rápido,', 'cw_mejoras', 1.2, ['cucharón']),
    F('el exprimidor da tandas críticas', 'cw_mejoras', 1.4, ['críticas']),
    F('y en el taller fabricas armas para tu puesto.', 'cw_taller', 0.3, ['taller']),
    F('Todo se gana jugando.', 'cw_juego', 2.0, ['jugando'])]),
  'chicha5': ('chicha', 'Recetas de\nla abuela', [
    F('Hay chicha de la casa,', 'cw_cocina', 0.3, ['casa']),
    F('con piña, frutada y la de la abuela.', 'cw_cocina', 1.2, ['abuela']),
    F('Elige quién atiende: chichera o chichero,', 'cw_skins', 0.3, ['chichera', 'chichero']),
    F('cada uno con sus trajes de fiesta.', 'cw_skins', 1.2, ['fiesta']),
    F('Un juego peruano, gratis en la web.', 'cw_portada', 1.0, ['peruano', 'gratis'])]),
}

pedidos = sys.argv[1:] or list(V)
for vid in pedidos:
    juego, gancho, frases = V[vid]
    # El llamado se dice todavía sobre el juego (con subtítulos); la placa final queda corta (~2 s).
    ult = frases[-1]
    cta = dict(texto='Crea tu cuenta gratis en duendequest punto com.', clip=CTA_CLIP[juego][0] + '.mp4', ss=CTA_CLIP[juego][1], rojo=['gratis', 'duendequest'])
    frases = frases + [cta, dict(texto='Link en mi perfil.', clip='fin', sin_subtitulos=True, extra=0.9)]
    g = dict(alto=1920, carpeta_clips=os.path.join(WEB, 'tomas').replace('\\', '/'), cierre_png=os.path.join(WEB, f'cierre_{juego}.png').replace('\\', '/'),
             volumen_musica=0.9, salida=os.path.join(SAL, vid + '.mp4').replace('\\', '/'), gancho=gancho, gancho_dur=2.4, frases=frases)
    ruta = os.path.join(WEB, 'guiones', vid + '.json')
    json.dump(g, open(ruta, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    r = subprocess.run([sys.executable, os.path.join(KIT, 'hacer_video.py'), ruta], cwd=KIT)
    print(('ok ' if r.returncode == 0 else 'FALLO ') + vid, flush=True)
