// ═══════════════════════════════════════════════════════════════════
// DUENDE CAZADOR (Duende Catcher) — minijuego arcade de Duende Quest
//
// Un solo archivo, sin servidor y sin librerias: sirve igual en
// duendequest.com/cazador/ y empaquetado para YouTube Playables
// (tools/cazador_zip.mjs). Todo lo que habla con YouTube pasa por SDK.
//
// Mecanica: pegas al monstruo hasta que queda mareado (estrellitas) y le
// lanzas la red. Si lo rematas a golpes ganas poco; si lo capturas ganas
// mas y encadenas multiplicador. Si lo dejas mareado mucho rato se
// recupera FURIOSO. Cada 5 oleadas, un jefe que no se puede capturar.
// ═══════════════════════════════════════════════════════════════════
'use strict';
(() => {
const A = /\/cazador(\/|$)/.test(location.pathname) ? '../assets/' : 'assets/';

// ── Capa YouTube Playables (si no esta el SDK, version web normal) ──
const yt = window.ytgame && window.ytgame.IN_PLAYABLES_ENV ? window.ytgame : null;
const CLAVE = 'dq_cazador';
const SDK = {
  yt: !!yt,
  primerCuadro() { try { yt && yt.game.firstFrameReady(); } catch (e) {} },
  listo() { try { yt && yt.game.gameReady(); } catch (e) {} },
  async cargar() {
    if (yt) { try { return (await yt.game.loadData()) || ''; } catch (e) { return ''; } }
    try { return localStorage.getItem(CLAVE) || ''; } catch (e) { return ''; }
  },
  guardar(txt) {
    if (yt) { try { const p = yt.game.saveData(txt); p && p.catch && p.catch(() => {}); } catch (e) {} return; }
    try { localStorage.setItem(CLAVE, txt); } catch (e) {}
  },
  puntaje(v) { if (yt) { try { const p = yt.engagement.sendScore({ value: Math.floor(v) }); p && p.catch && p.catch(() => {}); } catch (e) {} } },
  async idioma() {
    if (yt) { try { return await yt.system.getLanguage(); } catch (e) { return 'en'; } }
    return new URLSearchParams(location.search).get('lang') || navigator.language || 'en';
  },
  sonidoActivo() {
    if (yt) { try { return yt.system.isAudioEnabled(); } catch (e) { return true; } }
    try { return localStorage.getItem('dq_caz_son') !== '0'; } catch (e) { return true; }
  },
};

// ── Textos (ingles obligatorio en YouTube; español si el usuario lo usa) ──
const T = {
  en: { titulo: 'DUENDE CATCHER', sub: 'Weaken monsters, then throw your net!', jugar: 'PLAY', coleccion: 'COLLECTION',
    oleada: 'WAVE', jefe: 'BOSS WAVE!', capturado: 'CAUGHT!', furioso: 'ENRAGED!', escapo: 'Not weak yet!',
    grande: 'Too big to catch!', limpia: 'WAVE CLEAR', perfecta: 'PERFECT +500', fin: 'GAME OVER', puntos: 'SCORE',
    mejor: 'BEST', nuevoRecord: 'NEW RECORD!', otra: 'PLAY AGAIN', menu: 'MENU', volver: 'BACK', pausa: 'PAUSED',
    seguir: 'RESUME', atrapados: 'caught', ayuda1: 'Hit monsters until they get dizzy ★', ayuda2: 'Then throw the NET to catch them',
    ayuda3: 'Catch in a row for a bigger combo', nuevas: 'New in your collection:', vida: '+1 LIFE', mmo: 'Play the full MMO',
    sonido: 'SOUND', si: 'ON', no: 'OFF', red: 'NET', golpe: 'HIT', salto: 'JUMP', teclas: 'Keys: Arrows/A-D move · W/Space jump · Z hit · X net' },
  es: { titulo: 'DUENDE CAZADOR', sub: '¡Debilita a los monstruos y lánzales la red!', jugar: 'JUGAR', coleccion: 'COLECCIÓN',
    oleada: 'OLEADA', jefe: '¡LLEGA EL JEFE!', capturado: '¡CAPTURADO!', furioso: '¡FURIOSO!', escapo: '¡Aún no está débil!',
    grande: '¡Muy grande para la red!', limpia: 'OLEADA SUPERADA', perfecta: 'SIN DAÑO +500', fin: 'FIN DEL JUEGO', puntos: 'PUNTOS',
    mejor: 'RÉCORD', nuevoRecord: '¡NUEVO RÉCORD!', otra: 'OTRA VEZ', menu: 'MENÚ', volver: 'VOLVER', pausa: 'PAUSA',
    seguir: 'SEGUIR', atrapados: 'capturados', ayuda1: 'Pégale al monstruo hasta que se maree ★', ayuda2: 'Luego lánzale la RED para capturarlo',
    ayuda3: 'Captura seguido para subir el combo', nuevas: 'Nuevos en tu colección:', vida: '+1 VIDA', mmo: 'Juega el MMO completo',
    sonido: 'SONIDO', si: 'SÍ', no: 'NO', red: 'RED', golpe: 'GOLPE', salto: 'SALTO', teclas: 'Teclas: flechas/A-D moverse · W/Espacio saltar · Z golpe · X red' },
};
let L = T.en;

// ── Monstruos (hojas del 2D de Duende Quest: assets/enemigos/sheets) ──
const HOJAS = {
  goblin_normal: { fw: 32, fh: 64, ideal: 33, mov: [0, 1, 6] },
  hongo:         { fw: 29, fh: 28, ideal: 24, mov: [0, 0, 6] },
  rana:          { fw: 53, fh: 42, ideal: 34, mov: [0, 0, 10] },
  pajaro:        { fw: 32, fh: 32, ideal: 25, mov: [0, 0, 7] },
  conejo:        { fw: 34, fh: 44, ideal: 38, mov: [0, 0, 6] },
  baba:          { fw: 64, fh: 76, ideal: 76, mov: [0, 0, 4], izq: 1 },
  zarigueya:     { fw: 35, fh: 26, ideal: 26, mov: [0, 0, 6], izq: 1 },
  aguila:        { fw: 36, fh: 39, ideal: 39, mov: [0, 0, 4], izq: 1 },
  serpiente:     { fw: 27, fh: 20, ideal: 18, mov: [0, 0, 4] },
  goblin_lord:   { fw: 32, fh: 64, ideal: 35, mov: [0, 1, 6] },
  // Tanda 2 (todas CC0 y acreditadas en CREDITOS.md). `ideal` = alto real del dibujo (bbox medido con PIL).
  esqueleto:       { fw: 32, fh: 64, ideal: 45, mov: [0, 0, 6] },
  goblin_assassin: { fw: 32, fh: 64, ideal: 33, mov: [0, 1, 6] },
  lagarto:         { fw: 64, fh: 32, ideal: 12, mov: [0, 0, 6] },
  goblin_samurai:  { fw: 32, fh: 64, ideal: 34, mov: [0, 1, 6] },
  arana:           { fw: 29, fh: 19, ideal: 19, mov: [0, 0, 4] },
  fantasma:        { fw: 64, fh: 64, ideal: 36, mov: [0, 0, 6] },
  goblin_mage:     { fw: 32, fh: 64, ideal: 36, mov: [0, 1, 6] },
  cosa:            { fw: 24, fh: 38, ideal: 38, mov: [0, 0, 4], izq: 1 },
  murcielago:      { fw: 117, fh: 128, ideal: 128, mov: [0, 0, 3], izq: 1 },
  espectro:        { fw: 27, fh: 44, ideal: 44, mov: [0, 0, 4], izq: 1 },
  goblin_knight:   { fw: 32, fh: 64, ideal: 38, mov: [0, 1, 6] },
  hellhound:       { fw: 67, fh: 39, ideal: 29, mov: [0, 0, 5], izq: 1 },
  hellgato:        { fw: 85, fh: 36, ideal: 35, mov: [0, 0, 4], izq: 1 },
  // Copias translucidas (se generan al cargar; las usan los que se desvanecen).
  fantasma_t:      { fw: 64, fh: 64, ideal: 36, mov: [0, 0, 6], de: 'fantasma', alfa: 0.35 },
  espectro_t:      { fw: 27, fh: 44, ideal: 44, mov: [0, 0, 4], izq: 1, de: 'espectro', alfa: 0.35 },
};
// desde = oleada en que aparece; pts = premio por captura.
// rar: 'rara' (sale menos y brilla) o 'mistica' (mascotas del MMO, ver MISTICAS). an: ancho extra de la caja.
// desv: se vuelve semitransparente a ratos (solo se ve; se le puede pegar igual).
const TIPOS = {
  goblin:    { hoja: 'goblin_normal', alto: 44, hp: 3, vel: 52, desde: 1, pts: 150, en: 'Goblin', es: 'Goblin' },
  hongo:     { hoja: 'hongo', alto: 34, hp: 3, vel: 34, desde: 1, pts: 150, en: 'Mushroom', es: 'Hongo' },
  rana:      { hoja: 'rana', alto: 34, hp: 3, vel: 58, desde: 2, pts: 200, salta: 1, en: 'Pond Frog', es: 'Rana' },
  pajaro:    { hoja: 'pajaro', alto: 30, hp: 2, vel: 70, desde: 3, pts: 250, vuela: 1, en: 'Bone Bird', es: 'Pájaro Hueso' },
  serpiente: { hoja: 'serpiente', alto: 24, hp: 2, vel: 95, desde: 4, pts: 250, en: 'Snake', es: 'Serpiente' },
  conejo:    { hoja: 'conejo', alto: 40, hp: 3, vel: 110, desde: 5, pts: 300, salta: 1, en: 'Wild Rabbit', es: 'Conejo Salvaje' },
  baba:      { hoja: 'baba', alto: 46, hp: 5, vel: 32, desde: 6, pts: 350, en: 'Slime', es: 'Babosa' },
  zarigueya: { hoja: 'zarigueya', alto: 34, hp: 3, vel: 125, desde: 7, pts: 400, en: 'Opossum', es: 'Zarigüeya' },
  aguila:    { hoja: 'aguila', alto: 40, hp: 3, vel: 95, desde: 8, pts: 450, vuela: 1, rar: 'rara', en: 'Storm Eagle', es: 'Águila' },
  esqueleto: { hoja: 'esqueleto', alto: 46, hp: 3, vel: 46, desde: 2, pts: 200, en: 'Skeleton', es: 'Esqueleto' },
  asesino:   { hoja: 'goblin_assassin', alto: 44, hp: 2, vel: 120, desde: 3, pts: 250, en: 'Goblin Assassin', es: 'Goblin Asesino' },
  lagarto:   { hoja: 'lagarto', alto: 22, hp: 2, vel: 105, desde: 4, pts: 250, an: 1.7, en: 'Canyon Lizard', es: 'Lagartija' },
  samurai:   { hoja: 'goblin_samurai', alto: 45, hp: 4, vel: 60, desde: 6, pts: 350, en: 'Goblin Samurai', es: 'Goblin Samurái' },
  arana:     { hoja: 'arana', alto: 26, hp: 3, vel: 80, desde: 7, pts: 350, salta: 1, an: 1.3, en: 'Cave Spider', es: 'Araña' },
  fantasma:  { hoja: 'fantasma', alto: 38, hp: 3, vel: 75, desde: 9, pts: 500, vuela: 1, desv: 1, rar: 'rara', en: 'Ghost', es: 'Fantasma' },
  mago:      { hoja: 'goblin_mage', alto: 46, hp: 4, vel: 55, desde: 10, pts: 450, salta: 1, en: 'Goblin Mage', es: 'Goblin Mago' },
  cosa:      { hoja: 'cosa', alto: 46, hp: 6, vel: 30, desde: 11, pts: 500, en: 'Swamp Thing', es: 'Cosa del Pantano' },
  murcielago:{ hoja: 'murcielago', alto: 40, hp: 3, vel: 105, desde: 12, pts: 550, vuela: 1, rar: 'rara', en: 'Giant Bat', es: 'Murciélago Gigante' },
  espectro:  { hoja: 'espectro', alto: 46, hp: 4, vel: 70, desde: 13, pts: 600, vuela: 1, desv: 1, rar: 'rara', en: 'Wraith', es: 'Espectro' },
  caballero: { hoja: 'goblin_knight', alto: 48, hp: 7, vel: 50, desde: 14, pts: 650, en: 'Goblin Knight', es: 'Goblin Caballero' },
  sabueso:   { hoja: 'hellhound', alto: 34, hp: 4, vel: 135, desde: 16, pts: 750, salta: 1, an: 1.5, rar: 'rara', en: 'Hellhound', es: 'Sabueso Infernal' },
  gato:      { hoja: 'hellgato', alto: 36, hp: 5, vel: 125, desde: 18, pts: 850, an: 1.5, rar: 'rara', en: 'Hell Cat', es: 'Gato Infernal' },
  // Nuevas (6-dic-2026): solo imagen fija (assets/cazador/mon/<id>.webp) animada por codigo.
  campesino: { alto: 42, hp: 3, vel: 48, desde: 1, pts: 150, en: 'Goblin Farmer', es: 'Goblin Campesino' },
  cangrejo:  { alto: 30, hp: 5, vel: 60, desde: 3, pts: 250, an: 1.5, en: 'Rock Crab', es: 'Cangrejo de Roca' },
  escudero:  { alto: 44, hp: 4, vel: 55, desde: 4, pts: 250, en: 'Goblin Squire', es: 'Goblin Escudero' },
  guardia:   { alto: 46, hp: 5, vel: 45, desde: 5, pts: 300, en: 'Goblin Guard', es: 'Goblin Guardia' },
  saltarin:  { alto: 34, hp: 3, vel: 70, desde: 5, pts: 300, salta: 1, en: 'Eye Hopper', es: 'Ojo Saltarín' },
  piranha:   { alto: 30, hp: 2, vel: 115, desde: 6, pts: 350, vuela: 1, an: 1.3, en: 'Flying Piranha', es: 'Piraña Voladora' },
  bomba:     { alto: 44, hp: 2, vel: 100, desde: 8, pts: 400, en: 'Goblin Bomber', es: 'Goblin Bombero' },
  chaman:    { alto: 46, hp: 4, vel: 50, desde: 9, pts: 450, salta: 1, en: 'Goblin Shaman', es: 'Goblin Chamán' },
  pulpo:     { alto: 38, hp: 4, vel: 55, desde: 10, pts: 450, salta: 1, en: 'Wizard Octopus', es: 'Pulpo Hechicero' },
  alma:      { alto: 34, hp: 3, vel: 80, desde: 10, pts: 500, vuela: 1, desv: 1, en: 'Lost Soul', es: 'Alma en Pena' },
  dardo:     { alto: 24, hp: 2, vel: 150, desde: 11, pts: 500, vuela: 1, an: 1.6, en: 'Dart Fish', es: 'Pez Dardo' },
  cristal:   { alto: 32, hp: 6, vel: 65, desde: 12, pts: 550, an: 1.5, rar: 'rara', en: 'Crystal Crab', es: 'Cangrejo de Cristal' },
  ghoul:     { alto: 44, hp: 5, vel: 60, desde: 13, pts: 600, en: 'Ghoul Wizard', es: 'Ghoul Hechicero' },
  nigromante:{ alto: 48, hp: 6, vel: 50, desde: 15, pts: 700, rar: 'rara', en: 'Necromancer', es: 'Nigromante' },
  acechador: { alto: 48, hp: 6, vel: 110, desde: 17, pts: 800, desv: 1, rar: 'rara', en: 'Shadow Stalker', es: 'Acechador Sombrío' },
  // Arte del dueño (v496). sapo: al caer de un salto suelta una onda por el suelo (sáltala).
  reno:      { alto: 46, hp: 3, vel: 112, desde: 3, pts: 250, salta: 1, an: 1.1, en: 'Christmas Reindeer', es: 'Reno Navideño' },
  chinchilla:{ alto: 32, hp: 3, vel: 118, desde: 5, pts: 300, salta: 1, an: 1.4, en: 'Fire Chinchilla', es: 'Chinchilla de Fuego' },
  halcon:    { alto: 40, hp: 3, vel: 100, desde: 6, pts: 350, vuela: 1, an: 1.4, en: 'Rock Hawk', es: 'Halcón de Roca' },
  amatista:  { alto: 30, hp: 3, vel: 150, desde: 8, pts: 450, an: 1.4, rar: 'rara', en: 'Amethyst Spider', es: 'Araña de Amatista' },
  sapo:      { alto: 46, hp: 4, vel: 40, desde: 9, pts: 500, salta: 1, an: 1.45, onda: 1, en: 'Giant Toad', es: 'Sapo Gigante' },
  dragonm:   { alto: 52, hp: 6, vel: 78, desde: 14, pts: 700, vuela: 1, an: 1.1, rar: 'rara', en: 'Mystic Dragon', es: 'Dragón Místico' },
};
// Las mascotas misticas del MMO (mismos nombres que mmo/js/data.js MASCOTAS) como criaturas
// RARAS: imagen fija (assets/mascotas/<id>_s.webp, 96x96) animada por codigo en dibujarMistica.
// r = rareza de la mascota en el MMO (color del aura, puntos y lo seguido que sale).
const RAREZA_M = {
  comun:      { color: '#a9bdb3', pts: 1000, peso: 3 },
  rara:       { color: '#60a5fa', pts: 1200, peso: 2.5 },
  epica:      { color: '#c084fc', pts: 1500, peso: 2 },
  legendaria: { color: '#f5c84c', pts: 2000, peso: 1.2 },
  mitica:     { color: '#ff7ab6', pts: 3000, peso: 0.6 },
};
const MISTICAS = {
  gato_duende:      { r: 'comun', alto: 34, hp: 4, vel: 70, anda: 'camina', en: 'Mischief Duende Cat', es: 'Gato Duende Travieso' },
  hongo_brillante:  { r: 'comun', alto: 34, hp: 4, vel: 45, anda: 'rebota', salta: 1, en: 'Glowing Mushroom Spirit', es: 'Espíritu Hongo Brillante' },
  zorro_mistico:    { r: 'rara', alto: 36, hp: 4, vel: 125, anda: 'corre', en: 'Mystic Forest Fox', es: 'Zorro Místico del Bosque' },
  escarabajo_aureo: { r: 'rara', alto: 30, hp: 5, vel: 60, anda: 'flota', mira: -1, en: 'Golden Scarab', es: 'Escarabajo Áureo' },
  sapo_rey:         { r: 'epica', alto: 36, hp: 5, vel: 60, anda: 'salta', salta: 1, en: 'Emerald Frog King', es: 'Sapo Rey Esmeralda' },
  buho_runas:       { r: 'epica', alto: 36, hp: 4, vel: 85, anda: 'vuela', vuela: 1, en: 'Wise Rune Owl', es: 'Búho Sabio de Runas' },
  golem_cristal:    { r: 'epica', alto: 40, hp: 6, vel: 50, anda: 'vuela', vuela: 1, en: 'Crystal & Gold Golem', es: 'Gólem de Cristal y Oro' },
  dragon_jade:      { r: 'legendaria', alto: 40, hp: 5, vel: 95, anda: 'vuela', vuela: 1, en: 'Baby Jade Dragon', es: 'Dragón Bebé de Jade' },
  lobo_sombrio:     { r: 'legendaria', alto: 38, hp: 5, vel: 140, anda: 'corre', mira: -1, en: 'Shadow Wolf Pup', es: 'Cachorro Lobo Sombrío' },
  fenix_esmeralda:  { r: 'mitica', alto: 42, hp: 6, vel: 115, anda: 'vuela', vuela: 1, mira: -1, en: 'Emerald & Gold Phoenix', es: 'Fénix Esmeralda y Oro' },
};
for (const k in MISTICAS) {
  const d = MISTICAS[k];
  TIPOS[k] = Object.assign({ mascota: k, rar: 'mistica', desde: 3, pts: RAREZA_M[d.r].pts }, d);
}
const MISTICA_VIDA = 12, MISTICA_MAREO = 3.2;   // segundos antes de irse / que dura mareada
const COLOR_RAR = { comun: '#ffffff', rara: '#7cc4ff', mistica: '#ffd86b' };
// Textos propios de las criaturas (aparte de T para no pisar otros cambios).
const TC = {
  en: { mistica: 'A mystic creature appeared!', sefue: 'It got away!', misticas: 'Mystic', pag: 'Page', rara: 'Rare', comun: 'Common' },
  es: { mistica: '¡Apareció una criatura mística!', sefue: '¡Se fue!', misticas: 'Místicas', pag: 'Página', rara: 'Rara', comun: 'Común' },
};
const tc = k => (L === T.es ? TC.es : TC.en)[k];
const TZ = {
  en: { elige: 'CHOOSE A ZONE', cerrada: 'Locked', vence: 'Beat', mejor: 'Best', ola: 'wave', best: 'Bestiary', compa: 'Partner', ninguno: 'None', jugar: 'HUNT HERE',
    aturde: 'Stuns', pisa: 'Stomps', muerde: 'Bites', escudo: 'Shields you', nv: 'Lv', bestPremio: 'Bestiary complete', monedas: 'coins', aMmo: 'New in your CLASSIC Creatures', bloqueo: 'Blocked!', zona: 'Zone',
    compaAyuda: 'Catch more of its species to level it up', jefeDe: 'Boss' },
  es: { elige: 'ELIGE ZONA', cerrada: 'Cerrada', vence: 'Vence a', mejor: 'Mejor', ola: 'oleada', best: 'Bestiario', compa: 'Compañero', ninguno: 'Ninguno', jugar: 'CAZAR AQUÍ',
    aturde: 'Aturde', pisa: 'Pisotea', muerde: 'Muerde', escudo: 'Te protege', nv: 'Nv', bestPremio: 'Bestiario completo', monedas: 'monedas', aMmo: 'Nuevas en tus Criaturas de CLASSIC', bloqueo: '¡Bloqueado!', zona: 'Zona',
    compaAyuda: 'Captura más de su especie para subirlo de nivel', jefeDe: 'Jefe' },
};
const tz = k => (L === T.es ? TZ.es : TZ.en)[k];
const nombreZona = id => ZONAS[id][L === T.es ? 'es' : 'en'];
// Textos de la cuenta, el ranking, las insignias y compartir (solo en la web: en YouTube no hay cuenta).
const TN = {
  en: { ranking: 'RANKING', insignias: 'BADGES', semana: 'THIS WEEK', siempre: 'ALL TIME', cargando: 'Loading…', vacio: 'No scores yet. Be the first!',
    sinRed: 'Offline: saved on this device only', guardado: 'Saved to your account', noConf: 'Not confirmed: saved on this device only',
    puesto: 'Weekly rank', guardar: 'SAVE PROGRESS', compartir: 'SHARE', mmoC: 'MMO →', nuevaIns: 'NEW BADGE!', tuyo: 'you',
    insSub: 'Badges are earned by playing. They are not sold.', bloq: 'Locked', invNota: 'Guest: create a free account to keep them',
    olaC: 'wave', copiado: 'Image saved', comparteTxt: (p, o) => 'I scored ' + p + ' points (wave ' + o + ') in Duende Catcher. Can you beat me?' },
  es: { ranking: 'RANKING', insignias: 'INSIGNIAS', semana: 'ESTA SEMANA', siempre: 'DE SIEMPRE', cargando: 'Cargando…', vacio: 'Aún no hay puntajes. ¡Sé el primero!',
    sinRed: 'Sin conexión: guardado solo en este aparato', guardado: 'Guardado en tu cuenta', noConf: 'No se pudo confirmar: guardado solo aquí',
    puesto: 'Puesto semanal', guardar: 'GUARDAR PROGRESO', compartir: 'COMPARTIR', mmoC: 'MMO →', nuevaIns: '¡NUEVA INSIGNIA!', tuyo: 'tú',
    insSub: 'Las insignias se ganan jugando. No se venden.', bloq: 'Bloqueada', invNota: 'Invitado: crea tu cuenta gratis para no perderlas',
    olaC: 'oleada', copiado: 'Imagen guardada', comparteTxt: (p, o) => 'Hice ' + p + ' puntos (oleada ' + o + ') en Duende Cazador. ¿Me ganas?' },
};
const tn = k => (L === T.es ? TN.es : TN.en)[k];
// Insignias: mismas ids y condiciones que CZ_INSIGNIAS en functions/mmo/cazador.js (alli se deciden).
// c = color del medallon, s = simbolo dibujado. Con imagen propia: poner la id en INS_CON_IMAGEN
// (assets/insignias/<id>.webp, 256x256).
const INSIGNIAS = [
  { id: 'primera', c: '#7dffa8', s: 'red', es: ['Primera captura', 'Captura tu primer monstruo'], en: ['First Catch', 'Catch your first monster'] },
  { id: 'cazador10', c: '#7dd3fc', s: '10', es: ['Cazador', 'Captura 10 especies distintas'], en: ['Hunter', 'Catch 10 different species'] },
  { id: 'coleccion', c: '#ffd86b', s: 'libro', es: ['Colección completa', 'Todas las especies normales'], en: ['Full Collection', 'Every normal species'] },
  { id: 'mistica', c: '#c084fc', s: 'estrella', es: ['Primera mística', 'Captura una criatura mística'], en: ['First Mystic', 'Catch a mystic creature'] },
  { id: 'misticas5', c: '#f472b6', s: '5', es: ['5 místicas', 'Captura 5 místicas distintas'], en: ['5 Mystics', 'Catch 5 different mystics'] },
  { id: 'misticas10', c: '#ff7ab6', s: 'corona', es: ['Maestro místico', 'Captura las 10 místicas'], en: ['Mystic Master', 'Catch all 10 mystics'] },
  { id: 'jefe', c: '#ff6b6b', s: 'corona', es: ['Rey Goblin', 'Vence al jefe de la oleada 5'], en: ['Goblin King', 'Beat the wave 5 boss'] },
  { id: 'ola10', c: '#60a5fa', s: '10', es: ['Oleada 10', 'Llega a la oleada 10'], en: ['Wave 10', 'Reach wave 10'] },
  { id: 'ola20', c: '#a78bfa', s: '20', es: ['Oleada 20', 'Llega a la oleada 20'], en: ['Wave 20', 'Reach wave 20'] },
  { id: 'combo5', c: '#fb923c', s: 'x5', es: ['Combo x5', 'Captura 5 seguidos sin rematar'], en: ['Combo x5', 'Catch 5 in a row'] },
  { id: 'puntos50k', c: '#facc15', s: '50K', es: ['50 000 puntos', '50 000 en una partida'], en: ['50,000 points', '50,000 in one run'] },
  { id: 'pionero', c: '#34d399', s: 'estrella', es: ['Pionero', 'Juega antes de feb. 2027'], en: ['Pioneer', 'Play before Feb 2027'] },
  { id: 'best_selva', c: '#5cc35a', s: 'libro', es: ['Bestiario: Selva', 'Todas las especies de la Selva'], en: ['Jungle Bestiary', 'Every Jungle species'] },
  { id: 'best_desierto', c: '#ecc67e', s: 'libro', es: ['Bestiario: Desierto', 'Todas las especies del Desierto'], en: ['Desert Bestiary', 'Every Desert species'] },
  { id: 'best_cavernas', c: '#c084fc', s: 'libro', es: ['Bestiario: Cavernas', 'Todas las especies de las Cavernas'], en: ['Caverns Bestiary', 'Every Caverns species'] },
  { id: 'best_noche', c: '#9db4ff', s: 'libro', es: ['Bestiario: Valle', 'Todas las especies del Valle de la Luna'], en: ['Moon Valley Bestiary', 'Every Moon Valley species'] },
  { id: 'best_cumbres', c: '#f4f6ff', s: 'libro', es: ['Bestiario: Cumbres', 'Todas las especies de las Cumbres'], en: ['Peaks Bestiary', 'Every Peaks species'] },
  { id: 'best_costa', c: '#7dd3fc', s: 'libro', es: ['Bestiario: Costa', 'Todas las especies de la Costa de Chancay'], en: ['Coast Bestiary', 'Every Chancay Coast species'] },
];
const INS_CON_IMAGEN = ['primera', 'cazador10', 'coleccion', 'mistica', 'misticas5', 'misticas10', 'jefe', 'ola10', 'ola20', 'combo5', 'puntos50k', 'pionero'];
const ORDEN_TIPOS = Object.keys(TIPOS);
// Zonas (v459, pedido del dueño): cada escena tiene sus propios enemigos. Cada 5 oleadas cambia la zona.
// Respeta el «desde» de cada especie (el servidor lo valida); todas las especies salen en alguna zona.
const ZONAS = {
  selva:    { es: 'Selva Esmeralda', en: 'Emerald Jungle', t: ['goblin', 'hongo', 'campesino', 'rana', 'pajaro', 'serpiente', 'conejo', 'saltarin', 'sapo'] },
  desierto: { es: 'Desierto de las Huacas', en: 'Huaca Desert', t: ['lagarto', 'cangrejo', 'escudero', 'guardia', 'asesino', 'samurai', 'zarigueya', 'bomba', 'aguila', 'chaman', 'esqueleto', 'chinchilla', 'halcon'] },
  cavernas: { es: 'Cavernas de Cristal', en: 'Crystal Caverns', t: ['arana', 'baba', 'cosa', 'mago', 'pulpo', 'dardo', 'piranha', 'murcielago', 'cristal', 'ghoul', 'caballero', 'amatista', 'sapo'] },
  noche:    { es: 'Valle de la Luna', en: 'Moon Valley', t: ['esqueleto', 'pajaro', 'fantasma', 'alma', 'espectro', 'murcielago', 'nigromante', 'sabueso', 'acechador', 'dragonm'] },
  cumbres:  { es: 'Cumbres del Apu', en: 'Apu Peaks', t: ['aguila', 'guardia', 'samurai', 'caballero', 'murcielago', 'espectro', 'sabueso', 'gato', 'halcon', 'reno', 'dragonm'] },
  costa:    { es: 'Costa de Chancay', en: 'Chancay Coast', t: ['cangrejo', 'pulpo', 'piranha', 'dardo', 'sapo', 'rana', 'serpiente', 'halcon', 'aguila', 'lagarto', 'baba'] },
};
const zonaDe = ol => ESCENAS[Math.floor(Math.max(0, ol - 1) / 5) % ESCENAS.length];
// v461: la zona se ELIGE antes de jugar (pantalla «zonas») y se queda fija toda la partida. Empieza en la
// oleada 5·i + 1 (el servidor valida desde ahi: CZ_ZONAS en functions/mmo/cazador.js). Cada zona tiene su jefe.
const ZONA_JEFE = {
  selva:    { arte: 'jefe', alto: 116, es: 'Rey Goblin', en: 'Goblin King' },
  desierto: { arte: 'lagarto', alto: 66, an: 1.7, es: 'Rey Lagarto', en: 'Lizard King' },
  cavernas: { arte: 'arana', alto: 80, an: 1.3, es: 'Reina Araña', en: 'Spider Queen' },
  noche:    { arte: 'nigromante', alto: 116, es: 'Gran Nigromante', en: 'Grand Necromancer' },
  cumbres:  { arte: 'sabueso', alto: 86, an: 1.5, es: 'Gran Sabueso del Apu', en: 'Apu Hellhound' },
  costa:    { arte: 'pulpo', alto: 100, an: 1.4, es: 'Gran Pulpo de Chancay', en: 'Great Chancay Octopus' },
};
let zonaSel = 0, zonaRun = null, zonaZ0 = 1;
const zonaIdx = id => Object.keys(ZONAS).indexOf(id);
// Mejor oleada DENTRO de la zona (1 = la primera de la zona). 6 = venciste a su jefe.
function mejorZona(i) { return Math.max((datos.zon && datos.zon[i]) || 0, (cuenta && cuenta.zon && cuenta.zon[i]) || 0); }
function estrellasZona(i) { const b = mejorZona(i); return b >= 16 ? 3 : b >= 11 ? 2 : b >= 6 ? 1 : 0; }
function zonaAbierta(i) {
  if (i === 0) return true;
  if (nube() && cuenta && Array.isArray(cuenta.abiertas)) return !!cuenta.abiertas[i];
  return mejorZona(i - 1) >= 6 || (+datos.mejorOla || 0) >= 5 * i + 1;
}
function bestiarioZona(i) { const t = ZONAS[ESCENAS[i]].t; return [t.filter(k => capCuenta(k) > 0).length, t.length]; }
// Compañero de caza: una especie capturada te acompaña. Sube de nivel con cada captura de su especie.
const COMPA_NV = [1, 2, 5, 10, 20];
const nivelCompa = k => { const c = capCuenta(k); let n = 0; for (const u of COMPA_NV) if (c >= u) n++; return Math.max(1, n); };
const ESCUDOS = ['baba', 'cosa', 'caballero', 'cangrejo', 'cristal', 'guardia', 'nigromante', 'acechador', 'samurai', 'escudero'];
function poderCompa(k) {
  const d = TIPOS[k] || {};
  return d.vuela ? 'aturde' : ESCUDOS.includes(k) ? 'escudo' : d.salta ? 'pisa' : 'muerde';
}
const COMPA_CD = { aturde: 13, pisa: 8, muerde: 9, escudo: 16 };
function compasDisponibles() { return ['', ...ORDEN_TIPOS.filter(k => !TIPOS[k].mascota && capCuenta(k) > 0)]; }
let compa = null;   // { k, nv, poder, cd, x, y, ... } durante la partida   // primero los normales, al final las misticas
const ESCENAS = ['selva', 'desierto', 'cavernas', 'noche', 'cumbres', 'costa'];

// ── Imagenes ──
const IMG = {};
const ANIM = { cw: 172, ch: 140, pie: 0.6857, reposo: [1, 2, 3], camina: [4, 5, 6, 7, 8, 9], ataca: [10, 11, 12, 13, 14], herido: [15, 16, 17], muere: [19, 20, 21] };
function cargar(k, src) {
  return new Promise(res => { const i = new Image(); i.onload = () => { const ok = () => { IMG[k] = i; res(); }; i.decode ? i.decode().then(ok, ok) : ok(); }; i.onerror = () => res(); i.src = src; });
}
const cargas = [cargar('duende', A + 'skins/duende_anim.png'), cargar('heroe', A + 'cazador/heroe.webp')];   // heroe: retrato de la portada (Venice, 6-dic-2026)
for (const k in HOJAS) if (!HOJAS[k].de) cargas.push(cargar('sh_' + k, A + 'enemigos/sheets/' + k + '.png'));
for (const k in MISTICAS) cargas.push(cargar('ms_' + k, A + 'mascotas/' + k + '_s.webp'));
// Arte nuevo (Venice, 6-dic-2026): una imagen fija por monstruo y 5 poses del duende. Si falta, se usa la hoja vieja.
const CON_IMAGEN = ['goblin', 'hongo', 'rana', 'pajaro', 'serpiente', 'conejo', 'baba', 'zarigueya', 'aguila', 'esqueleto', 'asesino', 'lagarto',
  'samurai', 'arana', 'fantasma', 'mago', 'cosa', 'murcielago', 'caballero', 'sabueso', 'gato', 'campesino', 'cangrejo', 'escudero', 'guardia',
  'saltarin', 'piranha', 'bomba', 'chaman', 'pulpo', 'alma', 'dardo', 'cristal', 'ghoul', 'nigromante', 'acechador', 'jefe',
  'reno', 'chinchilla', 'halcon', 'amatista', 'sapo', 'dragonm'];
for (const k of CON_IMAGEN) cargas.push(cargar('mn_' + k, A + 'cazador/mon/' + k + '.webp'));
for (const k of ['arco', 'kunai', 'shuriken', 'lanza', 'caramelo', 'bomba', 'trebol']) cargas.push(cargar('ar_' + k, A + 'cazador/armas/' + k + '.webp'));
const POSES = ['quieto', 'corre', 'ataca', 'red', 'herido'];
for (const k of POSES) cargas.push(cargar('po_' + k, A + 'cazador/heroe/' + k + '.webp'));
cargas.push(cargar('logo', A + 'cazador/logo.webp'), cargar('tarjeta', A + 'cazador/tarjeta.webp'));   // logo solo en español (dice «DUENDE CAZADOR»)
// Hacia donde mira cada dibujo (1 = derecha; los de frente cuentan como derecha). Las poses del duende miran a la izquierda.
const MIRA_MON = { acechador: -1, gato: -1, sabueso: -1, dardo: -1, piranha: -1, zarigueya: -1, halcon: -1, dragonm: -1, sapo: -1, reno: -1 };
const ANDA_MON = { baba: 'rebota', hongo: 'rebota', saltarin: 'rebota', cosa: 'camina', alma: 'flota', fantasma: 'flota', sapo: 'rebota', dragonm: 'flota' };
// Hojas translucidas (fantasma/espectro que se desvanecen): copia de la original con menos alfa.
cargas.push(Promise.all(cargas.slice()).then(() => {
  for (const k in HOJAS) {
    const h = HOJAS[k], img = h.de && IMG['sh_' + h.de];
    if (!img) continue;
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d'); x.globalAlpha = h.alfa; x.drawImage(img, 0, 0); IMG['sh_' + k] = c;
  }
}));
for (const k of INS_CON_IMAGEN) cargas.push(cargar('in_' + k, A + 'insignias/' + k + '.webp'));
// Lejos: paisaje pintado (v458, Venice con ideas de Gemini), sin costuras; si no carga, el pixel art de antes.
for (const e of ESCENAS) { cargas.push(cargar('f_' + e, A + 'fondos/hd/' + e + '.webp?v=567').then(() => { if (!IMG['f_' + e]) return cargar('f_' + e, A + 'fondos/' + e + '_lejos.png'); })); cargas.push(cargar('c_' + e, A + 'fondos/' + e + '_cerca.png')); }

// Copia teñida (destello blanco, furia roja, jefe dorado), en cache.
const _tinte = new Map();
function tenida(k, color, fuerza) {
  const key = k + color + fuerza, img = IMG[k];
  if (!img) return null;
  if (_tinte.has(key)) return _tinte.get(key);
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0);
  x.globalCompositeOperation = 'source-atop'; x.globalAlpha = fuerza; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
  _tinte.set(key, c); return c;
}

// ── Lienzo y medidas (no se bloquea la orientacion: se adapta) ──
const cv = document.getElementById('cv');
const g = cv.getContext('2d', { alpha: false });
let W = 640, H = 360, AH = 360, CTRL = 0, escala = 1, vertical = false;
let plataformas = [];
function medir() {
  const vw = window.innerWidth || 640, vh = window.innerHeight || 360, dpr = ligero ? 1 : Math.min(2, window.devicePixelRatio || 1);
  vertical = vw < vh;
  if (!vertical) { H = 360; W = Math.round(Math.min(800, Math.max(480, 360 * vw / vh))); CTRL = 0; }
  else { W = 360; H = Math.round(Math.min(820, Math.max(560, 360 * vh / vw))); CTRL = 132; }
  AH = H - CTRL;
  escala = Math.min(vw / W, vh / H);
  cv.width = Math.round(W * escala * dpr); cv.height = Math.round(H * escala * dpr);
  cv.style.width = W * escala + 'px'; cv.style.height = H * escala + 'px';
  cv.style.left = (vw - W * escala) / 2 + 'px'; cv.style.top = (vh - H * escala) / 2 + 'px';
  g.setTransform(escala * dpr, 0, 0, escala * dpr, 0, 0);
  g.imageSmoothingEnabled = false;
  construirNivel();
  botonesJuego();
}
// Modo ligero: el lienzo pasa a 1x sin rehacer el nivel (las plataformas y los monstruos siguen igual).
function bajarResolucion() {
  const vw = window.innerWidth || 640, vh = window.innerHeight || 360;
  if ((window.devicePixelRatio || 1) <= 1) return;
  escala = Math.min(vw / W, vh / H);
  cv.width = Math.round(W * escala); cv.height = Math.round(H * escala);
  g.setTransform(escala, 0, 0, escala, 0, 0); g.imageSmoothingEnabled = false;
}
function construirNivel() {
  const G = AH - 26;
  nivelVer++;
  plataformas = [{ x: -40, y: G, w: W + 80, suelo: 1 }];
  const pisos = AH >= 600 ? 4 : AH >= 470 ? 3 : 2;
  const dy = Math.min(95, (G - 80) / (pisos + 0.3));
  for (let i = 1; i <= pisos; i++) {
    const y = Math.round(G - dy * i);
    if (i % 2) { plataformas.push({ x: Math.round(W * 0.05), y, w: Math.round(W * 0.3) }, { x: Math.round(W * 0.65), y, w: Math.round(W * 0.3) }); }
    else plataformas.push({ x: Math.round(W * 0.3), y, w: Math.round(W * 0.4) });
  }
  // Lo que quedo fuera (giro del celular a media partida) vuelve adentro.
  if (P) { P.x = Math.max(12, Math.min(W - 12, P.x)); if (P.y > G) P.y = G; }
  for (const m of mons) { m.x = Math.max(10, Math.min(W - 10, m.x)); if (m.y > G) m.y = G; }
}
const SUELO = () => AH - 26;

// ── Audio (Web Audio sintetizado, sin archivos) ──
// Motor propio: bus de efectos + bus de musica -> compresor (suena fuerte y limpio
// en el celular) y un eco corto para el brillo. Las capturas suben de tono con el
// combo (como una tragamonedas) y la musica se anima sola: con combo entra la
// melodia, con combo alto se abre el filtro y los platillos corren al doble.
let ac = null, sonido = true, master = null, busSfx = null, busMus = null, ecoIn = null, ruidoBuf = null, voces = 0;
const MUDO_PRUEBA = /[?&]mudo=1/.test(location.search);   // pruebas: todo suena "por dentro" con volumen 0
function audio() {
  if (!sonido) return null;
  if (!ac) {
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
    montarAudio();
  }
  if (ac.state === 'suspended' && !pausado) ac.resume().catch(() => {});
  desbloquearIOS();
  return ac;
}
function montarAudio() {
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 5; comp.attack.value = 0.002; comp.release.value = 0.18;
  master = ac.createGain(); master.gain.value = MUDO_PRUEBA ? 0 : 0.95;
  master.connect(comp); comp.connect(ac.destination);
  busSfx = ac.createGain(); busSfx.gain.value = 1; busSfx.connect(master);
  busMus = ac.createGain(); busMus.gain.value = 0.42; busMus.connect(master);
  const eco = ac.createDelay(1), fb = ac.createGain(), ef = ac.createBiquadFilter(), sal = ac.createGain();
  eco.delayTime.value = 0.15; fb.gain.value = 0.33; ef.type = 'lowpass'; ef.frequency.value = 3500; sal.gain.value = 0.55;
  eco.connect(ef); ef.connect(fb); fb.connect(eco); ef.connect(sal); sal.connect(master);
  ecoIn = eco;
  ruidoBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = ruidoBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
// iPhone con el boton de silencio: Safari calla el Web Audio salvo que la pagina
// diga que reproduce "como musica" (audioSession) o tenga un <audio> sonando.
let iosListo = false;
function desbloquearIOS() {
  if (iosListo || SDK.yt) return;
  iosListo = true;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  try {
    const n = 4410, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), s = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
    s(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 44100, true); v.setUint32(28, 88200, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 2, true);
    const el = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' })));
    el.loop = true; el.volume = 0.01; el.setAttribute('playsinline', ''); const p = el.play(); p && p.catch && p.catch(() => {});
  } catch (e) {}
}
const listo = () => !!audio() && !pausado;
// Una voz: oscilador con envolvente (ataque rapido, caida exponencial).
function voz(o) {
  const a = ac, t0 = a.currentTime + (o.t || 0), dur = o.dur || 0.12;
  const os = a.createOscillator(), g = a.createGain();
  os.type = o.tipo || 'square'; os.frequency.setValueAtTime(o.f, t0);
  if (o.f2) os.frequency.exponentialRampToValueAtTime(o.f2, t0 + (o.glis || dur));
  if (o.det) os.detune.value = o.det;
  const vol = o.vol || 0.15, at = o.at || 0.004;
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + at);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  let n = os;
  if (o.lp) { const fl = a.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = o.lp; fl.Q.value = o.q || 0.8; os.connect(fl); n = fl; }
  n.connect(g); g.connect(o.bus || busSfx);
  if (o.eco) { const e = a.createGain(); e.gain.value = o.eco; g.connect(e); e.connect(ecoIn); }
  os.start(t0); os.stop(t0 + dur + 0.05); voces++;
}
// Ruido filtrado: golpes, soplidos de la red, platillos.
function ruido(o) {
  const a = ac, t0 = a.currentTime + (o.t || 0), dur = o.dur || 0.1;
  const src = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
  src.buffer = ruidoBuf; src.playbackRate.value = o.vel || 1;
  fl.type = o.filtro || 'bandpass'; fl.frequency.setValueAtTime(o.f || 2000, t0); fl.Q.value = o.q || 1;
  if (o.f2) fl.frequency.exponentialRampToValueAtTime(o.f2, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(o.vol || 0.2, t0 + (o.at || 0.003));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(fl); fl.connect(g); g.connect(o.bus || busSfx);
  if (o.eco) { const e = a.createGain(); e.gain.value = o.eco; g.connect(e); e.connect(ecoIn); }
  src.start(t0, Math.random() * 0.5); src.stop(t0 + dur + 0.05); voces++;
}
// Compatibilidad: el codigo viejo llama tono(f, dur, tipo, vol, f2).
function tono(f, dur, tipo, vol, f2) { if (listo()) voz({ f, dur, tipo, vol: (vol || 0.06) * 2.2, f2 }); }
// Escala pentatonica mayor (nunca desafina: todo suena "bien" encima de todo).
const PENTA = [0, 2, 4, 7, 9];
const nota = (i, base) => (base || 523.25) * Math.pow(2, (12 * Math.floor(i / 5) + PENTA[((i % 5) + 5) % 5]) / 12);
const azar = (a, b) => a + Math.random() * (b - a);
const SFX = {
  click: () => listo() && voz({ f: 1320, f2: 1760, dur: 0.05, tipo: 'square', vol: 0.08, lp: 4000 }),
  salto: () => listo() && voz({ f: 290, f2: 640, dur: 0.11, tipo: 'square', vol: 0.11, lp: 2600 }),
  salto2: () => { if (!listo()) return; voz({ f: 520, f2: 1100, dur: 0.12, tipo: 'triangle', vol: 0.16 }); voz({ f: 1568, dur: 0.09, t: 0.05, tipo: 'sine', vol: 0.08, eco: 0.35 }); },
  bajar: () => listo() && voz({ f: 330, f2: 170, dur: 0.09, tipo: 'triangle', vol: 0.12 }),
  dash: () => { if (!listo()) return; ruido({ filtro: 'highpass', f: 1500, f2: 6000, dur: 0.13, vol: 0.22 }); voz({ f: 500, f2: 1300, dur: 0.09, tipo: 'sine', vol: 0.1 }); },
  golpe: () => {
    if (!listo()) return; const p = azar(0.9, 1.12);
    ruido({ f: 2200 * p, f2: 500, dur: 0.07, vol: 0.45, q: 0.9 });
    voz({ f: 170 * p, f2: 55, dur: 0.12, tipo: 'sine', vol: 0.5 });
    voz({ f: 900 * p, f2: 300, dur: 0.04, tipo: 'square', vol: 0.06 });
  },
  fallo: () => listo() && ruido({ filtro: 'highpass', f: 2800, f2: 900, dur: 0.09, vol: 0.12 }),
  mareo: () => {
    if (!listo()) return;
    voz({ f: 280, f2: 980, glis: 0.1, dur: 0.12, tipo: 'triangle', vol: 0.2 });
    voz({ f: 980, f2: 460, t: 0.09, dur: 0.16, tipo: 'triangle', vol: 0.16 });
    [1760, 2349, 2093].forEach((f, i) => voz({ f, dur: 0.09, t: 0.06 + i * 0.06, tipo: 'sine', vol: 0.09, eco: 0.45 }));
  },
  red: () => { if (!listo()) return; ruido({ f: 500, f2: 2600, dur: 0.18, vol: 0.22, q: 1.4 }); voz({ f: 380, f2: 820, dur: 0.14, tipo: 'triangle', vol: 0.06 }); },
  // La estrella del show: arpegio que sube con el combo, campana final, "ding-ding" de moneda y golpe de bajo.
  captura: () => {
    if (!listo()) return;
    const c = Math.max(1, Math.min(5, cadena || 1)), sube = (c - 1) * 2, n = 3 + c;
    for (let i = 0; i < n; i++) {
      const f = nota(sube + i);
      voz({ f, dur: 0.12, t: i * 0.045, tipo: 'square', vol: 0.09, lp: 5000, eco: 0.25 });
      voz({ f: f * 2, dur: 0.1, t: i * 0.045, tipo: 'sine', vol: 0.05 });
    }
    const fin = n * 0.045, top = nota(sube + n + 2);
    voz({ f: top, dur: 0.5, t: fin, tipo: 'sine', vol: 0.18, eco: 0.5 });
    voz({ f: top * 1.5, dur: 0.4, t: fin, tipo: 'triangle', vol: 0.07, eco: 0.4 });
    voz({ f: 987.77, dur: 0.07, t: fin + 0.02, tipo: 'square', vol: 0.09, lp: 6000 });
    voz({ f: 1318.5, dur: 0.32, t: fin + 0.09, tipo: 'square', vol: 0.09, lp: 6000, eco: 0.3 });
    voz({ f: 120, f2: 48, dur: 0.22, tipo: 'sine', vol: 0.45 });
    ruido({ filtro: 'highpass', f: 6500, dur: 0.35, t: fin, vol: 0.08 + c * 0.015, eco: 0.4 });
  },
  rebota: () => { if (!listo()) return; voz({ f: 320, f2: 180, dur: 0.12, tipo: 'sine', vol: 0.25 }); voz({ f: 160, f2: 120, dur: 0.1, tipo: 'square', vol: 0.06, lp: 1200 }); },
  dano: () => {
    if (!listo()) return;
    voz({ f: 240, f2: 70, dur: 0.32, tipo: 'sawtooth', vol: 0.22, lp: 1500 });
    ruido({ filtro: 'lowpass', f: 900, dur: 0.22, vol: 0.35 });
  },
  muere: () => { if (!listo()) return; [392, 330, 262, 196].forEach((f, i) => voz({ f, f2: f * 0.94, dur: 0.18, t: i * 0.15, tipo: 'sawtooth', vol: 0.14, lp: 1400 })); },
  furia: () => { if (!listo()) return; voz({ f: 85, f2: 170, dur: 0.35, tipo: 'sawtooth', vol: 0.22, lp: 700 }); ruido({ filtro: 'lowpass', f: 500, dur: 0.3, vol: 0.2 }); },
  oleada: () => {
    if (!listo()) return;
    [523.25, 659.25, 783.99].forEach((f, i) => voz({ f, dur: 0.14, t: i * 0.08, tipo: 'square', vol: 0.11, lp: 4500, eco: 0.2 }));
    [1046.5, 1318.5, 1568].forEach(f => voz({ f, dur: 0.6, t: 0.26, tipo: 'triangle', vol: 0.09, eco: 0.45 }));
    ruido({ filtro: 'highpass', f: 7000, dur: 0.5, t: 0.26, vol: 0.06 });
  },
  jefe: () => {
    if (!listo()) return;
    for (let i = 0; i < 3; i++) {
      voz({ f: 98, dur: 0.45, t: i * 0.42, tipo: 'sawtooth', vol: 0.18, lp: 800 });
      voz({ f: 103.8, dur: 0.45, t: i * 0.42, tipo: 'sawtooth', vol: 0.14, lp: 800 });
      voz({ f: 140, f2: 45, dur: 0.25, t: i * 0.42, tipo: 'sine', vol: 0.5 });
    }
  },
  vida: () => { if (!listo()) return; voz({ f: 523, f2: 1046, dur: 0.22, tipo: 'triangle', vol: 0.16 }); [1568, 2093].forEach((f, i) => voz({ f, dur: 0.25, t: 0.15 + i * 0.07, tipo: 'sine', vol: 0.09, eco: 0.5 })); },
  poder: () => { if (!listo()) return; for (let i = 0; i < 6; i++) voz({ f: nota(4 + i), dur: 0.09, t: i * 0.035, tipo: 'square', vol: 0.08, lp: 5000, eco: 0.35 }); voz({ f: 2093, dur: 0.4, t: 0.22, tipo: 'sine', vol: 0.1, eco: 0.5 }); },
  escudo: () => { if (!listo()) return; voz({ f: 1600, f2: 450, dur: 0.28, tipo: 'sine', vol: 0.2, eco: 0.3 }); ruido({ filtro: 'highpass', f: 4000, dur: 0.2, vol: 0.12 }); },
  reto: () => {
    if (!listo()) return;
    for (let i = 0; i < 8; i++) voz({ f: nota(i), dur: 0.11, t: i * 0.055, tipo: 'square', vol: 0.09, lp: 5000, eco: 0.3 });
    [1046.5, 1318.5, 1568, 2093].forEach(f => voz({ f, dur: 0.8, t: 0.47, tipo: 'triangle', vol: 0.07, eco: 0.5 }));
    voz({ f: 130.8, dur: 0.6, t: 0.47, tipo: 'sine', vol: 0.3 });
  },
  estrella: n => listo() && voz({ f: nota(5 + Math.min(10, n)), dur: 0.07, tipo: 'square', vol: 0.07, lp: 6000, eco: 0.15 }),
  roca: () => listo() && voz({ f: 170, f2: 100, dur: 0.12, tipo: 'square', vol: 0.1, lp: 900 }),
  mistica: () => { if (!listo()) return; for (let i = 0; i < 10; i++) voz({ f: nota(i, 659.25), dur: 0.22, t: i * 0.04, tipo: i % 2 ? 'sine' : 'triangle', vol: 0.09, eco: 0.55 }); },
  sefue: () => { if (!listo()) return; voz({ f: 1175, f2: 420, dur: 0.35, tipo: 'triangle', vol: 0.14, eco: 0.4 }); },
  jefeCae: () => {
    if (!listo()) return;
    ruido({ filtro: 'lowpass', f: 1800, f2: 120, dur: 0.8, vol: 0.5 });
    voz({ f: 110, f2: 35, dur: 0.6, tipo: 'sine', vol: 0.6 });
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568].forEach((f, i) => voz({ f, dur: 0.5, t: 0.35 + i * 0.07, tipo: 'square', vol: 0.08, lp: 5000, eco: 0.4 }));
  },
  record: () => {
    if (!listo()) return;
    [0, 2, 4, 5, 7, 9, 10].forEach((i, k) => voz({ f: nota(i), dur: 0.14, t: k * 0.09, tipo: 'square', vol: 0.1, lp: 5000, eco: 0.3 }));
    [1046.5, 1318.5, 1568, 2093].forEach(f => voz({ f, dur: 1.1, t: 0.7, tipo: 'triangle', vol: 0.07, eco: 0.55 }));
  },
};

// Musica: secuenciador con reloj del audio (no se atrasa). Progresion I-V-vi-IV
// en Do, bombo en negras, caja en 2 y 4, platillo en contratiempo, bajo saltarin
// y arpegio. Con combo >= 2 entra la melodia; con combo >= 4 o jefe, todo mas brillante.
let musOn = false, musProx = 0, musPaso = 0, musTimer = null;
const ACORDES = [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']];
const ACORDES_JEFE = [[9, 'm'], [5, 'M'], [0, 'M'], [4, 'M']];
const TRIADA = { M: [0, 4, 7], m: [0, 3, 7] };
const LEAD = [0, -1, 1, -1, 2, -1, 1, 2, 3, -1, 2, -1, 1, -1, 0, -1];
const LEAD2 = [2, -1, 3, 2, 1, -1, 0, -1, 1, 2, -1, 3, 4, -1, 3, -1];
function musica(on) {
  musOn = !!on && sonido;
  clearInterval(musTimer); musTimer = null;
  if (!musOn || !audio()) return;
  musProx = ac.currentTime + 0.08; musPaso = 0;
  musTimer = setInterval(programarMusica, 25);
}
function programarMusica() {
  if (!ac || !sonido) return;
  if (pausado || pantalla !== 'juego') { musProx = ac.currentTime + 0.05; return; }
  const jefeVivo = mons.some(m => m.jefe && !m.muere);
  const bpm = jefeVivo ? 140 : 124 + Math.min(10, Math.floor((oleada || 1) / 3) * 2), d16 = 60 / bpm / 4;
  if (musProx < ac.currentTime) musProx = ac.currentTime + 0.02;
  while (musProx < ac.currentTime + 0.12) { pasoMusica(musPaso, musProx - ac.currentTime, d16, jefeVivo); musPaso++; musProx += d16; }
}
function pasoMusica(p, t, d16, jefeVivo) {
  const s = p % 16, compas = Math.floor(p / 16) % 4, prog = jefeVivo ? ACORDES_JEFE : ACORDES;
  const [raiz, tipo] = prog[compas], tri = TRIADA[tipo];
  const fuerte = jefeVivo || (cadena || 0) >= 4, melodia = (cadena || 0) >= 2 || jefeVivo;
  const B = { bus: busMus };
  // Bateria
  if (s % 4 === 0) voz({ ...B, f: 150, f2: 45, glis: 0.09, dur: 0.16, t, tipo: 'sine', vol: 0.7 });
  if (s === 4 || s === 12) ruido({ ...B, f: 1900, dur: 0.12, t, vol: 0.32, q: 0.8 });
  if (s % 4 === 2 || (fuerte && s % 2 === 1)) ruido({ ...B, filtro: 'highpass', f: 8000, dur: s % 4 === 2 ? 0.06 : 0.03, t, vol: s % 4 === 2 ? 0.14 : 0.07 });
  // Bajo (octava que salta)
  if (s % 2 === 0) voz({ ...B, f: 65.41 * Math.pow(2, (raiz + (s % 4 === 2 ? 12 : 0)) / 12), dur: d16 * 1.7, t, tipo: 'square', vol: 0.2, lp: fuerte ? 900 : 550 });
  // Arpegio
  const ta = tri[s % 3] + 12 * (Math.floor(s / 3) % 2);
  voz({ ...B, f: 261.63 * Math.pow(2, (raiz + ta) / 12), dur: d16 * 0.9, t, tipo: 'triangle', vol: fuerte ? 0.09 : 0.065, eco: 0.12 });
  // Melodia
  const pat = compas % 2 ? LEAD2 : LEAD, k = pat[s];
  if (melodia && k >= 0) {
    const semi = k < 3 ? tri[k] : 12 + tri[k - 3];
    voz({ ...B, f: 523.25 * Math.pow(2, (raiz + semi) / 12), dur: d16 * 1.8, t, tipo: 'square', vol: 0.075, lp: fuerte ? 5200 : 2600, eco: 0.3 });
  }
  if (s === 0 && compas === 0 && fuerte) ruido({ ...B, filtro: 'highpass', f: 5000, dur: 0.6, t, vol: 0.12 });
}

// ── Guardado (en YouTube: nube de YouTube; en la web: este navegador) ──
let datos = { v: 1, mejor: 0, cap: {}, partidas: 0, zon: {}, compa: '' };
function guardarDatos() { SDK.guardar(JSON.stringify(datos)); }

// ── Cuenta (solo web; cazador/nube.js). El servidor reparte la partida y decide las misticas;
// al terminar confirma lo jugado y devuelve coleccion, insignias y puesto. Sin conexion, todo sigue local. ──
const nube = () => (SDK.yt ? null : window.__cazNube || null);
let cuenta = null;            // lo que dice el servidor: { cap, mejor, mejorOla, ins, nombre } o null
let partida = null;           // { id, plan } de la partida en curso, 'pidiendo' o null (sin conexion)
let misRun = [], resFin = null, rk = null, rkTab = 'sem', insNuevas = [], aviso = null;
function cargarCuenta() {
  const n = nube(); if (!n) return;
  n.pedir('cargar').then(j => { if (j && j.ok) { cuenta = j.yo; cargarSkins(); if (pantalla === 'titulo') armarBotones(); n.pedir('pase').then(t => { if (t && t.ok) { paseC = t.pase; cargarIconosPase(); if (pantalla === 'titulo') armarBotones(); } }); } });
}
window.addEventListener('caz-nube', () => { if (pantalla !== 'carga') cargarCuenta(); });
function capCuenta(k) { return Math.max(datos.cap[k] || 0, (cuenta && cuenta.cap[k]) || 0); }
function vibrar(t) { const n = nube(); return !!(n && n.vibrar(t)); }
function abrirCuenta() { const n = nube(); if (n) n.abrirCuenta(() => { cuenta = null; cargarCuenta(); }); }
function abrirRanking() {
  pantalla = 'ranking'; rk = null; armarBotones();
  const n = nube(); if (!n) return;
  n.pedir('ranking').then(j => { rk = j && j.ok ? j : { error: 1 }; });
}
function avisar(txt) { aviso = { txt, t: 2.2 }; }

// ── Estado ──
let pantalla = 'carga', pausado = false;
let P = null, mons = [], balas = [], redes = [], parts = [], textos = [];
let puntos = 0, oleada = 0, cola = [], esperaSpawn = 0, entreOleadas = 0, cadena = 0, cadenaT = 0, danoOleada = false;
let finJefe = 0, sacudida = 0, congelar = 0, nuevasCap = {}, recordNuevo = false, tiempo = 0, idM = 0;
// Potenciadores, estrellas, efectos, retos y tutorial (ver «Mejoras» mas abajo).
let tiros = [], items = [], estrellas = [], poder = {}, vuelos = [], envolturas = [], fantasmas = [], ondas = [], desfile = [], peligros = [], choques = [];
let stats = null, tuto = null, poderT = 0, destello = 0, avisoJefe = 0, ligero = false, finT = 0, fundido = 0, vista = '';
const bump = { pts: 0, cap: 0 };

// Equipo de la tienda (v454): lo que dice el servidor que llevas puesto (czBonos). Sin cuenta o en YouTube, nada.
const BON0 = { doble: 0, bloqueo: 0, mareo: 0, vida: 0, inv: 0, vel: 0, salto: 0, dash: 0, monedas: 0, lento: 0, esquiva: 0, iman: 0, skin: '', h: null };
// Héroe puesto (v496): corazones al empezar, daño de cada golpe y su poder (los manda el servidor en bonos.h).
const corBase = () => (bon.h && bon.h.cor) || 3;
const vidaMax = () => Math.max(5, corBase()) + bon.vida;
let bon = BON0;
const bonosCuenta = () => (nube() && cuenta && cuenta.bonos) ? Object.assign({}, BON0, cuenta.bonos) : BON0;
function nuevoJugador() {
  return { x: W / 2, y: SUELO(), vx: 0, vy: 0, f: 1, suelo: true, saltos: 0, vidas: corBase() + bon.vida, arma: null, habT: (bon.h && bon.h.cada) || 0, inv: 0, atk: 0, atkCd: 0, redCd: 0, herido: 0, muerto: 0, coyote: 0, buffer: 0,
    dash: 0, dashDir: 1, dashCd: 0, dashAire: false, esquiva: 0, cae: 0, esc: 0, polvoT: 0, estelaT: 0, fantT: 0 };
}
function abrirZonas() {
  datos.zon = datos.zon || {};
  if (!zonaAbierta(zonaSel)) zonaSel = 0;
  if (datos.compa && !capCuenta(datos.compa)) datos.compa = '';
  pantalla = 'zonas'; armarBotones();
}
function empezar() {
  bon = bonosCuenta();
  if (!zonaAbierta(zonaSel)) zonaSel = 0;
  zonaRun = ESCENAS[zonaSel]; zonaZ0 = 5 * zonaSel + 1;
  P = nuevoJugador(); mons = []; balas = []; redes = []; parts = []; textos = [];
  puntos = 0; oleada = 0; cola = []; cadena = 0; cadenaT = 0; nuevasCap = {}; recordNuevo = false;
  items = []; estrellas = []; poder = {}; vuelos = []; envolturas = []; fantasmas = []; ondas = []; peligros = []; choques = []; tiros = [];
  stats = { tre: 0, cap: 0, combo: 0, est: 0, fur: 0, poder: 0, jefe: 0, dash: 0, racha: 0, sinDano: 0, retos: 0, t: 0 };
  poderT = 16; destello = 0; avisoJefe = 0; finT = 0; entreOleadas = 0; esperaSpawn = 0;
  tuto = datos.tuto || zonaSel > 0 ? null : { paso: 1, t: 0 };
  compa = datos.compa && TIPOS[datos.compa] && capCuenta(datos.compa) ? (() => {
    const k = datos.compa, d = TIPOS[k], nv = nivelCompa(k), poder = poderCompa(k);
    return { k, hoja: d.hoja, nv, poder, cd: 3, cdMax: Math.max(4, COMPA_CD[poder] - (nv - 1) * 1.2), alto: Math.round(d.alto * 0.72), w: Math.round(d.alto * 0.5 * (d.an || 1)), h: Math.round(d.alto * 0.6),
      x: W / 2 - 50, y: SUELO(), vx: 0, vy: 0, f: 1, t: 0, fase: 0, id: -7, hp: 1, hpMax: 1, mareo: 0, flash: 0, vuela: !!d.vuela, suelo: true, va: null };
  })() : null;
  retosDelDia();
  pantalla = 'juego'; pausado = false; botones = []; datos.partidas++;
  // La partida se pide al servidor: decide las misticas (sin respuesta aun, no sale ninguna).
  misRun = []; resFin = null; insNuevas = []; partida = null;
  const n = nube();
  if (n) {
    const p = partida = 'pidiendo';
    n.pedir('empezar', { z: zonaSel }).then(j => { if (partida !== p) return; partida = j && j.ok && Array.isArray(j.plan) ? { id: j.id, plan: j.plan } : null; });
  }
  oleada = zonaZ0 - 1;
  nuevaOleada();
  musica(true);
}
// Envuelve a siguienteOleada (que elige los monstruos) con la curva de
// dificultad: las 3 primeras oleadas son cortas para aprender.
function nuevaOleada() {
  siguienteOleada();
  if (oleada <= 3 && cola[0] !== 'JEFE') cola = cola.slice(0, oleada + 2);
  if (tuto && oleada === 1) cola = cola.slice(0, 3);
  // El aviso del jefe va dentro de su franja (quito el texto suelto que sube).
  if (oleada % 5 === 0) { avisoJefe = 2.6; textos = textos.filter(t => t.txt !== L.jefe); }
  revisarRetos();
}
function siguienteOleada() {
  oleada++; danoOleada = false;
  const jefe = oleada % 5 === 0;
  const todos = ORDEN_TIPOS.filter(k => TIPOS[k].desde <= oleada && TIPOS[k].rar !== 'mistica');
  const zona = ZONAS[zonaRun || zonaDe(oleada)], dz = zona ? todos.filter(k => zona.t.includes(k)) : [];
  const disp = dz.length >= 2 ? dz : todos;   // la zona manda; si aún tiene muy pocos, se completa con los de siempre
  const n = jefe ? 2 + Math.floor(oleada / 5) : Math.min(14, 3 + oleada);
  cola = [];
  // Las raras salen menos (peso 0,4 frente a 1).
  const pesoT = k => TIPOS[k].rar === 'rara' ? 0.4 : 1;
  const alAzar = lista => { let s = 0; for (const k of lista) s += pesoT(k); let r = Math.random() * s; for (const k of lista) { r -= pesoT(k); if (r <= 0) return k; } return lista[lista.length - 1]; };
  for (let i = 0; i < n; i++) {
    // Los recien desbloqueados salen mas seguido para que se conozcan.
    const nuevo = disp.filter(k => TIPOS[k].desde >= oleada - 1);
    cola.push(nuevo.length && Math.random() < 0.4 ? nuevo[Math.floor(Math.random() * nuevo.length)] : alAzar(disp));
  }
  // Criatura mistica: desde la oleada 3, en ~2 de cada 5 oleadas normales; prefiere las que no tienes.
  if (partida && partida !== 'pidiendo') {
    // Con cuenta: la mistica de esta oleada la eligio el servidor.
    const k = !jefe && oleada >= 3 ? partida.plan[oleada - 1] : 0;
    if (k && MISTICAS[k]) cola.splice(1 + Math.floor(Math.random() * Math.max(1, cola.length - 1)), 0, k);
  } else if (!partida && !jefe && oleada >= 3 && Math.random() < 0.42) {
    const ms = Object.keys(MISTICAS), faltan = ms.filter(k => !datos.cap[k]);
    const lista = faltan.length && Math.random() < 0.6 ? faltan : ms;
    let s = 0; for (const k of lista) s += RAREZA_M[MISTICAS[k].r].peso;
    let r = Math.random() * s, elegida = lista[0];
    for (const k of lista) { r -= RAREZA_M[MISTICAS[k].r].peso; if (r <= 0) { elegida = k; break; } }
    cola.splice(1 + Math.floor(Math.random() * Math.max(1, cola.length - 1)), 0, elegida);
  }
  if (jefe) cola.unshift('JEFE');
  esperaSpawn = 1.2;
  texto(W / 2, AH * 0.38, jefe ? L.jefe : L.oleada + ' ' + oleada, jefe ? '#ff5577' : '#ffe27a', 26, 1.8);
  if (oleada === zonaZ0 && zona) texto(W / 2, AH * 0.38 + 30, tz('zona') + ': ' + zona[L === T.es ? 'es' : 'en'], '#8ff0c4', 15, 2.4);
  (jefe ? SFX.jefe : SFX.oleada)();
}
function crearMonstruo(k) {
  if (k === 'JEFE') {
    const nivel = oleada / 5, zj = ZONA_JEFE[zonaRun] || ZONA_JEFE.selva, alto = zj.alto;
    return { id: ++idM, k, arte: zj.arte, nombre: zj[L === T.es ? 'es' : 'en'], hoja: 'goblin_lord', alto, w: Math.round(alto === 116 ? 64 : alto * 0.62 * (zj.an || 1)), h: Math.round(alto === 116 ? 104 : alto * 0.88), x: Math.random() < 0.5 ? 70 : W - 70, y: -10, vx: 0, vy: 0,
      f: 1, hp: 18 + nivel * 8, hpMax: 18 + nivel * 8, vel: 38 + nivel * 4, jefe: true, tiro: 2.2, flash: 0, mareo: 0, furioso: false, t: 0 };
  }
  const d = TIPOS[k];
  const lado = Math.random() < 0.5;
  const m = { id: ++idM, k, hoja: d.hoja, alto: d.alto, w: Math.round(d.alto * 0.7 * (d.an || 1)), h: Math.round(Math.max(30, d.alto * 0.85)), vx: 0, vy: 0,
    f: lado ? 1 : -1, hp: d.hp, hpMax: d.hp, vel: d.vel * (1 + Math.min(0.5, oleada * 0.03)), flash: 0, mareo: 0, furioso: false, t: Math.random() * 10, saltoT: 1 + Math.random() };
  if (d.vuela) { m.vuela = true; m.x = lado ? -20 : W + 20; m.y = AH * (0.25 + Math.random() * 0.25); }
  else { m.x = W * (0.15 + Math.random() * 0.7); m.y = -20; }
  if (d.rar) m.rar = d.rar;
  if (d.mascota) {
    // Mistica: se va sola a los MISTICA_VIDA s; aviso con destello al salir.
    m.mistica = true; m.queda = MISTICA_VIDA;
    if (d.vuela) m.x = W * (0.2 + Math.random() * 0.6);
    texto(W / 2, AH * 0.3, tc('mistica'), RAREZA_M[d.r].color, vertical ? 15 : 18, 2.2);
    const cy = d.vuela ? m.y : AH * 0.4;
    for (let i = 0; i < 26; i++) chispas(m.x, cy, i % 2 ? RAREZA_M[d.r].color : '#ffffff', 1);
    destello = 0.35;
    SFX.mistica();
  }
  return m;
}

// ── Entrada: teclado + puntero (dedo y raton hacen todo) ──
const tecla = {};
const boton = { izq: false, der: false, salto: false, golpe: false, red: false, baja: false, dash: false };
let botones = [];   // { id, x, y, w, h, txt, accion?, mantener? }
// Controles tactiles: a la izquierda un joystick que aparece donde pones el dedo;
// a la derecha cuatro botones chicos pegados a la esquina. En horizontal son casi
// transparentes y se apagan mas si el duende o un monstruo pasa por detras.
const JOY_R = 34;                           // radio de la base del joystick
const joy = { id: null, bx: 0, by: 0, kx: 0, ky: 0, rx: 0, ry: 0, abajo: false };
function botonesJuego() {
  const B = [];
  if (vertical) {
    const y = AH + CTRL / 2;
    B.push({ id: 'golpe', x: W - 132, y: y + 20, r: 31, txt: L.golpe }, { id: 'salto', x: W - 50, y: y + 20, r: 31, txt: L.salto },
      { id: 'red', x: W - 91, y: y - 36, r: 27, txt: L.red }, { id: 'dash', x: W - 172, y: y - 30, r: 20, txt: '»' });
    joy.rx = 76; joy.ry = y + 4;
  } else {
    B.push({ id: 'golpe', x: W - 104, y: AH - 34, r: 27, txt: L.golpe }, { id: 'salto', x: W - 40, y: AH - 42, r: 27, txt: L.salto },
      { id: 'red', x: W - 66, y: AH - 102, r: 24, txt: L.red }, { id: 'dash', x: W - 130, y: AH - 92, r: 18, txt: '»' });
    joy.rx = 66; joy.ry = AH - 58;
  }
  B.push({ id: 'pausa', x: W - 22, y: 22, r: 16, txt: 'II' });
  for (const b of B) { b.pulso = 0; b.pop = 0; b.listo = true; }
  botonesTactiles = B;
  if (joy.id === null) { joy.bx = joy.kx = joy.rx; joy.by = joy.ky = joy.ry; }
}
// Con raton y teclado (PC) empiezan escondidos; un toque, o un clic de raton dentro de la partida, los muestra.
let botonesTactiles = [], verTactil = !(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches);   // se esconden si juegas con teclado
const punteros = new Map();
const JOY = { id: 'joy' };
function aLogico(e) {
  const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) / escala, y: (e.clientY - r.top) / escala };
}
// Zona del joystick: la mitad izquierda, debajo del marcador (en vertical, la franja de abajo
// y un poco del suelo). Los botones de accion tienen prioridad: las zonas no se pisan.
function zonaJoy(p) { return p.x < W * 0.46 && (vertical ? p.y > AH - 50 : p.y > 70); }
function botonEn(p) {
  if (pantalla === 'juego' && !pausado) {
    // El mas cercano de los que estan al alcance del dedo.
    let mejor = null, dm = 1e9;
    for (const b of botonesTactiles) { const d = Math.hypot(p.x - b.x, p.y - b.y); if (d < b.r + 10 && d - b.r < dm) { dm = d - b.r; mejor = b; } }
    if (!mejor && joy.id === null && zonaJoy(p)) return JOY;
    return mejor;
  }
  for (const b of botones) if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return b;
  return null;
}
function moverJoy(p) {
  let dx = p.x - joy.bx, dy = p.y - joy.by;
  const d = Math.hypot(dx, dy), lim = JOY_R * 1.35;
  // Si el dedo se aleja mucho, la base lo sigue (cambiar de lado es inmediato).
  if (d > lim) { joy.bx += dx * (1 - lim / d); joy.by += dy * (1 - lim / d); dx = p.x - joy.bx; dy = p.y - joy.by; }
  const k = Math.min(1, JOY_R / Math.max(1, Math.hypot(dx, dy)));
  joy.kx = joy.bx + dx * k; joy.ky = joy.by + dy * k;
  const abajo = dy > 22 && dy > Math.abs(dx) * 0.9;
  if (abajo && !joy.abajo && pantalla === 'juego' && !pausado && bajar()) tactil();
  joy.abajo = abajo;
}
function soltarJoy() { joy.id = null; joy.abajo = false; joy.bx = joy.kx = joy.rx; joy.by = joy.ky = joy.ry; }
function recalcularBotones() {
  for (const k in boton) boton[k] = false;
  for (const b of punteros.values()) if (b && b.id in boton) boton[b.id] = true;
  if (joy.id !== null) {
    const dx = joy.kx - joy.bx;
    if (joy.abajo) boton.baja = true;
    else if (dx < -10) boton.izq = true;
    else if (dx > 10) boton.der = true;
  }
}
// Vibracion corta al tocar: la de Telegram si estamos ahi, si no la del navegador (Android).
let tactilT = 0;
function tactil(fuerte) {
  const ahora = performance.now();
  if (ahora - tactilT < 40) return; tactilT = ahora;
  if (!vibrar(fuerte ? 'fuerte' : 'ligero') && navigator.vibrate && !SDK.yt) { try { navigator.vibrate(fuerte ? 16 : 7); } catch (e) {} }
}
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); audio(); cv.focus(); if (e.pointerType !== 'mouse' || pantalla === 'juego') verTactil = true;
  const p = aLogico(e), b = botonEn(p);
  punteros.set(e.pointerId, b);
  if (!b) return;
  if (pantalla === 'juego' && !pausado) {
    if (b === JOY) {
      joy.id = e.pointerId;
      // La base aparece debajo del dedo (sin salirse de la pantalla).
      joy.bx = Math.max(JOY_R + 4, Math.min(W * 0.46, p.x)); joy.by = Math.max(vertical ? AH + JOY_R : 70, Math.min(H - JOY_R - 4, p.y));
      joy.kx = joy.bx; joy.ky = joy.by; joy.abajo = false;
      moverJoy(p); recalcularBotones(); return;
    }
    b.pulso = 1; tactil();
    if (b.id === 'pausa') return ponerPausa(true);
    if (b.id === 'salto') saltar();
    if (b.id === 'golpe') atacar();
    if (b.id === 'red') lanzarRed();
    if (b.id === 'dash') dash();
    recalcularBotones();
  } else if (b.accion) {
    // Sin toques fantasma: los botones del final no se activan mientras aparecen.
    if (pantalla === 'fin' && finT < 0.6) { punteros.delete(e.pointerId); return; }
    SFX.click(); b.accion();
  }
});
cv.addEventListener('pointermove', e => {
  if (e.pointerId !== joy.id) return;
  moverJoy(aLogico(e)); recalcularBotones();
});
const soltar = e => { if (e.pointerId === joy.id) soltarJoy(); punteros.delete(e.pointerId); recalcularBotones(); };
cv.addEventListener('pointerup', soltar); cv.addEventListener('pointercancel', soltar); cv.addEventListener('pointerleave', soltar);
cv.addEventListener('contextmenu', e => e.preventDefault());
// iPhone: sin zoom por doble toque ni pellizco, sin lupa y sin arrastrar la pagina.
for (const t of ['touchstart', 'touchmove', 'touchend']) cv.addEventListener(t, e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
for (const t of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(t, e => e.preventDefault(), { passive: false });
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k)) e.preventDefault();
  if (tecla[k]) return;
  tecla[k] = true; audio();
  if (pantalla === 'juego' && !vertical) verTactil = false;
  if (pantalla === 'juego' && !pausado) {
    if (k === 'arrowup' || k === 'w' || k === ' ') saltar();
    if (k === 'z' || k === 'j') atacar();
    if (k === 'x' || k === 'k') lanzarRed();
    if (k === 'shift' || k === 'c' || k === 'l') dash();
    // Doble toque de direccion = dash.
    if (k === 'arrowleft' || k === 'a' || k === 'arrowright' || k === 'd') {
      const d = k === 'arrowleft' || k === 'a' ? -1 : 1;
      if (dobleToque.d === d && tiempo - dobleToque.t < 0.28) { dash(d); dobleToque.d = 0; } else { dobleToque.d = d; dobleToque.t = tiempo; }
    }
    if (k === 'escape' || k === 'p') ponerPausa(true);
  } else if (k === 'enter' || k === ' ') {
    const b = botones.find(b => b.principal); if (b) b.accion();
  } else if (k === 'escape' && pausado) ponerPausa(false);
});
window.addEventListener('keyup', e => { tecla[e.key.toLowerCase()] = false; });
const dobleToque = { d: 0, t: 0 };
window.addEventListener('blur', () => { for (const k in tecla) tecla[k] = false; punteros.clear(); soltarJoy(); recalcularBotones(); });
window.addEventListener('resize', medir);

function ponerPausa(si) {
  if (pantalla !== 'juego') return;
  pausado = si;
  botones = []; if (si) armarBotones();
  if (si && ac && ac.state === 'running') ac.suspend().catch(() => {});
  if (!si) audio();
}

// ── Acciones ──
function saltar() {
  if (!P || P.muerto) return;
  // Abajo + salto sobre una plataforma: la atraviesa.
  if ((tecla.arrowdown || tecla.s || boton.baja) && P.suelo && bajar()) return;
  if (P.suelo || P.coyote > 0) { P.vy = -560 * (1 + bon.salto / 200); P.suelo = false; P.coyote = 0; P.saltos = 1; P.esc = 0.9; SFX.salto(); polvo(P.x, P.y, 5); }
  else if (P.saltos < 2) {
    P.vy = -500 * (1 + bon.salto / 200); P.saltos = 2; P.esc = 0.8; P.estelaT = 0.26; SFX.salto2();
    polvo(P.x, P.y, 7, '#cdeccf'); ondas.push({ x: P.x, y: P.y - 4, t: 0, vida: 0.3, r: 22, c: '#cdeccf', plana: 1 });
  }
  else P.buffer = 0.14;
}
// Bajar de una plataforma (abajo + salto, o el boton ▼).
function bajar() {
  if (!P || P.muerto || !P.suelo) return false;
  const pl = plataformaBajo(P.x, P.y);
  if (!pl || pl.suelo) return false;
  P.cae = 0.2; P.suelo = false; P.saltos = 1; P.vy = 80; P.y += 2; P.coyote = 0;
  polvo(P.x, P.y, 4); SFX.bajar();
  return true;
}
// Impulso corto: atraviesa monstruos sin recibir dano. Uno por salto en el aire.
function dash(dir) {
  if (!P || P.muerto || P.dashCd > 0 || (!P.suelo && P.dashAire)) return;
  const d = dir || ((tecla.arrowleft || tecla.a || boton.izq) ? -1 : (tecla.arrowright || tecla.d || boton.der) ? 1 : P.f);
  P.dash = 0.16; P.dashDir = d; P.f = d; P.dashCd = 0.55 * (1 - bon.dash / 100); P.esquiva = 0.26 * (1 + bon.esquiva / 100); P.fantT = 0;
  if (!P.suelo) P.dashAire = true;
  SFX.dash(); polvo(P.x, P.y, 6);
  if (stats) { stats.dash++; revisarRetos(); }
  if (tuto && tuto.paso === 4) tuto.dashOk = 1;
}
function atacar() {
  if (!P || P.muerto || P.atkCd > 0) return;
  if (P.arma && P.arma.n > 0) { lanzarArma(); return; }
  P.atk = 0.24; P.atkCd = 0.3;
  const x1 = P.f > 0 ? P.x : P.x - 52, x2 = P.f > 0 ? P.x + 52 : P.x;
  let dio = false;
  for (const m of mons) {
    if (m.muere || m.capt || m.nace > 0) continue;
    if (m.x + m.w / 2 > x1 && m.x - m.w / 2 < x2 && m.y > P.y - 52 && m.y - m.h < P.y + 4) {
      herirMonstruo(m, danoGolpe(m)); dio = true;
      // Golpe doble del arma: un segundo golpe, pero nunca remata a uno ya mareado (eso le quitaria la captura).
      if (bon.doble && Math.random() * 100 < bon.doble && !m.muere && !m.capt && !(m.mareo > 0)) { herirMonstruo(m); texto(m.x, m.y - m.h - 12, 'x2', '#ffd84a', 12, 0.6); }
    }
  }
  if (dio) { SFX.golpe(); congelar = 0.045; if (!P.suelo) P.vy = Math.min(P.vy, 60); }
  else SFX.fallo();
}
function lanzarRed() {
  if (!P || P.muerto || P.redCd > 0) return;
  P.redCd = 0.65; SFX.red();
  const ancha = poder.redx > 0 ? 1.7 : 1;
  // Sale a la altura del pecho y casi recta: asi tambien atrapa a los bajitos de cerca.
  const base = { x: P.x + P.f * 14, y: P.y - 24, vida: 0.5, gira: 0, t: 0, ancho: ancha, f: P.f };
  redes.push(Object.assign({}, base, { vx: P.f * 430 + P.vx * 0.3, vy: -90 }));
  if (ancha > 1) redes.push(Object.assign({}, base, { vx: P.f * 390 + P.vx * 0.3, vy: -330 }));
}
function duracionMareo() { return (tuto && oleada === 1 ? 7 : oleada <= 3 ? 6 : oleada >= 10 ? 4 : 4.5) * (1 + bon.mareo / 100); }
// Daño de un golpe de espada: 1, o el del héroe; con crítico (Dragón, Vacío) a veces 3.
function danoGolpe(m) {
  const h = bon.h; let d = (h && h.dano) || 1;
  if (h && h.crit && Math.random() * 100 < h.crit && !(m.mareo > 0)) { d = 3; texto(m.x, m.y - m.h - 22, L === T.es ? '¡CRÍTICO!' : 'CRITICAL!', '#ff9f43', 13, 0.8); }
  return d;
}
function herirMonstruo(m, d) {
  d = d || 1;
  m.flash = 0.12; m.vx += (m.x < P.x ? -1 : 1) * 120;
  sacudida = Math.max(sacudida, m.jefe ? 4 : 2.5);
  chispas(m.x, m.y - m.h / 2, m.jefe ? '#ffd84a' : '#ffffff', 6);
  ondas.push({ x: m.x, y: m.y - m.h / 2, t: 0, vida: 0.18, r: 18 + m.w * 0.3, c: '#ffffff' });
  if (m.jefe) {
    m.hp -= d;
    if (m.hp <= 0) matarJefe(m);
    return;
  }
  if (m.mareo > 0) {
    // Rematarlo: pocos puntos y se corta la cadena de capturas.
    m.muere = 0.5; ganar(poder.trebol > 0 ? 100 : 50, m.x, m.y - m.h);
    if (TIPOS[m.k] && TIPOS[m.k].rar === 'rara' && Math.random() < 0.35) soltarArma(m.x, m.y - m.h);
    if (cadena > 1) texto(m.x, m.y - m.h - 18, 'x' + cadena + ' ✗', '#aab', 12, 0.9);
    cadena = 0;
    chispas(m.x, m.y - m.h / 2, '#c084fc', 12);
    soltarEstrellas(m.x, m.y - m.h / 2, 2);
    if (Math.random() < 0.05) soltarPoder(m.x, m.y - m.h);
    return;
  }
  // Nunca baja de 1: el que queda en 1 se marea (así siempre se puede capturar).
  m.hp = Math.max(1, m.hp - d);
  if (m.hp <= 1) {
    m.mareo = m.mareoMax = duracionMareo(); m.vx = 0; SFX.mareo(); texto(m.x, m.y - m.h - 8, '★', '#ffe27a', 16, 0.6);
    if (tuto && tuto.paso === 1) { tuto.paso = 2; tuto.t = 0; }
  }
}
function matarJefe(m) {
  m.muere = 1.2; ganar(2000, m.x, m.y - m.h);
  sacudida = 10; congelar = 0.12; destello = 0.5;
  finJefe = 1.1; texto(m.x, m.y - m.h - 30, L.jefeFin, '#ffd84a', 26, 1.8);   // v528: remate en camara lenta (solo se ve: el tiempo de la partida sigue siendo el real)
  for (let i = 0; i < 24; i++) chispas(m.x, m.y - m.h / 2, ['#ff7a9a', '#67e8f9', '#a3e635', '#ffd84a'][i % 4], 1);
  for (let i = 0; i < 40; i++) chispas(m.x + (Math.random() - 0.5) * 60, m.y - Math.random() * m.h, i % 2 ? '#ffd84a' : '#ffffff', 1);
  if (P.vidas < vidaMax()) { P.vidas++; texto(P.x, P.y - 70, L.vida, '#ff7a9a', 16, 1.2); SFX.vida(); }
  soltarEstrellas(m.x, m.y - m.h / 2, 12);
  soltarPoder(m.x, m.y - m.h);
  soltarArma(m.x - 30, m.y - m.h, 'bomba');
  if (Math.random() < 0.5) soltarArma(m.x + 30, m.y - m.h);
  if (stats) { stats.jefe++; revisarRetos(); }
  SFX.jefeCae();
}
function capturar(m) {
  m.capt = 0.45; m.mareo = 0;
  cadena = Math.min(5, cadena + 1); cadenaT = 6;
  const base = TIPOS[m.k].pts * (m.furioso ? 2 : 1), tre = poder.trebol > 0 && !TIPOS[m.k].mascota;
  ganar(base * cadena * (tre ? 2 : 1), m.x, m.y - m.h);
  if (tre && stats) { stats.tre++; texto(m.x, m.y - m.h - 40, '☘ x2', '#4ade80', 13, 0.9); }
  if (TIPOS[m.k].rar === 'rara' && Math.random() < 0.3) soltarArma(m.x, m.y - m.h);
  texto(m.x, m.y - m.h - 26, L.capturado + (cadena > 1 ? ' x' + cadena : ''), '#7dffa8', cadena > 2 ? 18 : 15, 1.1);
  datos.cap[m.k] = (datos.cap[m.k] || 0) + 1;
  nuevasCap[m.k] = (nuevasCap[m.k] || 0) + 1;
  if (TIPOS[m.k].mascota) misRun.push(m.k);
  vibrar(TIPOS[m.k].mascota || cadena >= 3 ? 'exito' : 'ligero');
  SFX.captura(); congelar = 0.07; sacudida = Math.max(sacudida, 3);
  for (let i = 0; i < 18; i++) chispas(m.x, m.y - m.h / 2, i % 3 ? '#ffe27a' : '#7dffa8', 1);
  // La red lo envuelve y una chispa vuela al contador de capturas.
  envolturas.push({ m, t: 0 });
  const hc = hudCap();
  vuelos.push({ x0: m.x, y0: m.y - m.h / 2, x1: hc.x, y1: hc.y, t: -0.32, dur: 0.55, c: m.furioso ? '#ff8a9a' : '#7dffa8' });
  if (cadena >= 3 || m.furioso) destello = Math.max(destello, cadena >= 4 ? 0.4 : 0.28);
  soltarEstrellas(m.x, m.y - m.h / 2, 2 + cadena);
  if (Math.random() < 0.08 + cadena * 0.025) soltarPoder(m.x, m.y - m.h);
  if (stats) {
    stats.cap++; stats.racha++; stats.sinDano = Math.max(stats.sinDano, stats.racha);
    stats.combo = Math.max(stats.combo, cadena); if (m.furioso) stats.fur++;
    revisarRetos();
  }
  if (tuto && tuto.paso <= 2) { tuto.paso = 3; tuto.t = 0; }
}
function ganar(n, x, y) { puntos += n; bump.pts = 1; texto(x, y, '+' + n, '#ffffff', 12, 0.9, true); }
function danarJugador(desdeX) {
  if (P.inv > 0 || P.esquiva > 0 || P.muerto) return;
  if (P.escC) { P.escC = 0; P.inv = 0.9; texto(P.x, P.y - 70, tz('bloqueo'), '#9fe8ff', 14, 1); SFX.rebota && SFX.rebota(); for (let i = 0; i < 14; i++) chispas(P.x, P.y - 30, '#9fe8ff', 1); return; }
  if (poder.escudo > 0) {
    // El escudo aguanta un golpe.
    poder.escudo = 0; P.inv = 1; sacudida = 5; congelar = 0.05;
    P.vx = (P.x < desdeX ? -1 : 1) * 200; P.vy = -200; P.suelo = false;
    chispas(P.x, P.y - 20, '#a5f3fc', 14); ondas.push({ x: P.x, y: P.y - 20, t: 0, vida: 0.35, r: 40, c: '#a5f3fc' });
    texto(P.x, P.y - 60, L.escudoRoto, '#a5f3fc', 14, 1); SFX.escudo();
    return;
  }
  if (bon.bloqueo && Math.random() * 100 < bon.bloqueo) {
    // El escudo del equipo para el golpe: sin perder vida, un empujon corto.
    P.inv = 0.8; P.vx = (P.x < desdeX ? -1 : 1) * 180; sacudida = 3; congelar = 0.04;
    chispas(P.x + P.f * 10, P.y - 22, '#e8f4ff', 10); texto(P.x, P.y - 60, L === T.es ? '¡BLOQUEO!' : 'BLOCKED!', '#e8f4ff', 13, 0.8); SFX.escudo();
    return;
  }
  P.vidas--; P.inv = (oleada <= 3 ? 2 : 1.4) + bon.inv; P.herido = 0.35; danoOleada = true;
  P.vx = (P.x < desdeX ? -1 : 1) * 260; P.vy = -280; P.suelo = false;
  sacudida = 7; congelar = 0.08; SFX.dano();
  if (stats) stats.racha = 0;
  if (!vibrar('error') && navigator.vibrate && !SDK.yt) { try { navigator.vibrate(60); } catch (e) {} }
  if (P.vidas <= 0) { P.muerto = 1.4; SFX.muere(); musica(false); }
}

// ── Particulas y textos ──
function chispas(x, y, color, n) {
  if (ligero) n = Math.ceil(n / 2);
  if (parts.length > (ligero ? 120 : 320)) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 180;
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, vida: 0.4 + Math.random() * 0.4, t: 0, color, tam: 2 + Math.random() * 2 });
  }
}
function polvo(x, y, n, color) {
  if (ligero) n = Math.ceil(n / 2);
  if (parts.length > (ligero ? 120 : 320)) return;
  for (let i = 0; i < n; i++) parts.push({ x: x + (Math.random() - 0.5) * 16, y: y - 2, vx: (Math.random() - 0.5) * 80, vy: -20 - Math.random() * 40, vida: 0.35, t: 0, color: color || '#d8c7a0', tam: 2 });
}
// num = numero de puntos: sale de un salto y rebota.
function texto(x, y, txt, color, tam, vida, num) {
  textos.push({ x, y, y0: y, txt, color, tam, vida: vida || 1, t: 0, vy: num ? -150 : 0, num: !!num, reb: 0 });
}

// ═══════════════════════ Mejoras ═══════════════════════
// Textos nuevos aparte de T (asi no se cruzan con otras ediciones de T).
Object.assign(T.en, {
  teclas2: 'Arrows/A-D move · W/Space jump · Z hit · X net · Shift dash · ↓+jump drop down',
  tGolpeT: 'Tap HIT next to a monster', tGolpeK: 'Press Z next to a monster',
  tRedT: 'Dizzy! Tap NET to catch it', tRedK: 'Dizzy! Press X to throw the net',
  tBien: 'Caught! Catch in a row for a COMBO', tDashT: 'Tip: » dodges through monsters · slide down to drop',
  tDashK: 'Tip: Shift dodges through monsters · ↓ + jump drops down',
  redx: 'WIDE NET', iman: 'STAR MAGNET', escudo: 'SHIELD', lento: 'SLOW-MO', jefeFin: 'BOSS DEFEATED!', escudoRoto: 'SHIELD!', trebol: 'LUCKY CLOVER x2', prisa: 'SPEED!',
  retos: "TODAY'S CHALLENGES", reto: 'CHALLENGE DONE!', capturas: 'Caught', mejorCombo: 'Best combo',
  estrellas: 'Stars', aviso: 'WARNING', jefeNombre: 'GOBLIN LORD', listo: 'done',
});
Object.assign(T.es, {
  teclas2: 'Flechas/A-D moverse · W/Espacio saltar · Z golpe · X red · Shift impulso · ↓+salto bajar',
  tGolpeT: 'Toca GOLPE junto a un monstruo', tGolpeK: 'Pulsa Z junto a un monstruo',
  tRedT: '¡Mareado! Toca RED para atraparlo', tRedK: '¡Mareado! Pulsa X para lanzar la red',
  tBien: '¡Capturado! Captura seguido para hacer COMBO', tDashT: 'Truco: » esquiva monstruos · desliza abajo para bajar',
  tDashK: 'Truco: Shift esquiva monstruos · ↓ + salto baja de la plataforma',
  redx: 'RED ANCHA', iman: 'IMÁN DE ESTRELLAS', escudo: 'ESCUDO', lento: 'CÁMARA LENTA', jefeFin: '¡JEFE VENCIDO!', escudoRoto: '¡ESCUDO!', trebol: 'TRÉBOL x2', prisa: '¡VELOCIDAD!',
  retos: 'RETOS DE HOY', reto: '¡RETO CUMPLIDO!', capturas: 'Capturas', mejorCombo: 'Mejor combo',
  estrellas: 'Estrellas', aviso: 'PELIGRO', jefeNombre: 'SEÑOR GOBLIN', listo: 'hecho',
});
let _estrellaSon = 0, _estrellaTono = 0;
function sonEstrella() {
  if (tiempo - _estrellaSon < 0.04) return;
  _estrellaTono = tiempo - _estrellaSon < 0.4 ? Math.min(10, _estrellaTono + 1) : 0;
  _estrellaSon = tiempo; SFX.estrella(_estrellaTono);
}

// Retos del dia: los mismos 3 para todos ese dia, se cumplen en una sola partida.
const RETOS = {
  sinDano: { meta: 5, en: 'Catch 5 in a row without getting hit', es: 'Captura 5 seguidos sin recibir daño' },
  combo: { meta: 4, en: 'Reach COMBO x4', es: 'Llega a COMBO x4' },
  ola: { meta: 8, en: 'Reach wave 8', es: 'Llega a la oleada 8' },
  cap: { meta: 15, en: 'Catch 15 monsters in one game', es: 'Captura 15 monstruos en una partida' },
  est: { meta: 60, en: 'Collect 60 stars', es: 'Junta 60 estrellas' },
  fur: { meta: 2, en: 'Catch 2 ENRAGED monsters', es: 'Captura 2 monstruos FURIOSOS' },
  poder: { meta: 3, en: 'Grab 3 power-ups', es: 'Recoge 3 potenciadores' },
  jefe: { meta: 1, en: 'Defeat a boss', es: 'Derrota a un jefe' },
  dash: { meta: 12, en: 'Dash 12 times', es: 'Usa el impulso 12 veces' },
};
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function hashTxt(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
function hoy() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function retosDelDia() {
  const d = hoy(), dia = datos.dia;
  if (!dia || dia.d !== d || !Array.isArray(dia.r) || dia.r.length !== 3 || dia.r.some(k => !RETOS[k]) || !Array.isArray(dia.ok)) {
    const r = rng(hashTxt('dq-cazador-' + d)), claves = Object.keys(RETOS), sel = [];
    while (sel.length < 3) { const k = claves[Math.floor(r() * claves.length)]; if (!sel.includes(k)) sel.push(k); }
    datos.dia = { d, r: sel, ok: [0, 0, 0] };
  }
  return datos.dia;
}
function valorReto(k) { if (!stats) return 0; return k === 'ola' ? oleada : k === 'sinDano' ? stats.sinDano : stats[k] || 0; }
function revisarRetos() {
  if (!stats || pantalla !== 'juego') return;
  const dia = retosDelDia();
  dia.r.forEach((k, i) => {
    if (dia.ok[i] || valorReto(k) < RETOS[k].meta) return;
    dia.ok[i] = 1; datos.retos = (+datos.retos || 0) + 1; stats.retos++;
    puntos += 1000; bump.pts = 1;
    texto(W / 2, AH * 0.28, L.reto + ' +1000', '#7dd3fc', 16, 2.2);
    texto(W / 2, AH * 0.28 + 20, RETOS[k][L === T.es ? 'es' : 'en'], '#d8f6ff', 11, 2.2);
    SFX.reto(); destello = Math.max(destello, 0.22);
    guardarDatos();
  });
}

// Potenciadores: caen al azar (nunca se compran). dur en segundos.
const PODERES = { redx: { dur: 12, c: '#7dd3fc' }, iman: { dur: 12, c: '#ffd84a' }, escudo: { dur: 30, c: '#a5f3fc' }, lento: { dur: 7, c: '#c4b5fd' },
  trebol: { dur: 30, c: '#4ade80' }, prisa: { dur: 8, c: '#fb923c', solo: 1 } };
const LISTA_PODERES = Object.keys(PODERES).filter(k => !PODERES[k].solo);   // prisa: solo la da el Rey Calavera
const HUD_PODERES = Object.keys(PODERES);
function soltarPoder(x, y, tipo) {
  if (items.length >= 2 || (P && P.muerto)) return;
  // No repite uno que ya tienes puesto si hay otro para dar.
  const libres = LISTA_PODERES.filter(k => !(poder[k] > 0));
  const lista = libres.length ? libres : LISTA_PODERES;
  tipo = tipo || lista[Math.floor(Math.random() * lista.length)];
  items.push({ tipo, x: Math.max(20, Math.min(W - 20, x)), y: Math.min(y, SUELO() - 10), vy: -200, vida: 10, t: 0, quieto: false });
}
function tomarPoder(it) {
  if (it.arma) { tomarArma(it); return; }
  poder[it.tipo] = PODERES[it.tipo].dur;
  texto(P.x, P.y - 62, L[it.tipo], PODERES[it.tipo].c, 14, 1.4);
  SFX.poder(); ondas.push({ x: it.x, y: it.y, t: 0, vida: 0.35, r: 34, c: PODERES[it.tipo].c });
  if (stats) { stats.poder++; revisarRetos(); }
}
// ── Armas arrojadizas (v496, arte del dueño) ──
// Caen de los monstruos raros (al capturarlos o rematarlos) y de los jefes (la bomba, siempre). Mientras tengas
// munición, GOLPE lanza el arma. A un monstruo normal nunca lo bajan de 1 de vida (se marea y se puede capturar).
const ARMAS = {
  arco:     { n: 5, dano: 4, v: 640, g: 90, c: '#f59e0b', es: 'ARCO', en: 'BOW' },
  kunai:    { n: 8, dano: 2, v: 580, g: 0, c: '#cbd5e1', es: 'KUNAI', en: 'KUNAI' },
  shuriken: { n: 10, dano: 1, v: 520, g: 0, c: '#94a3b8', perfora: 1, gira: 1, es: 'SHURIKEN', en: 'SHURIKEN' },
  lanza:    { n: 4, dano: 3, v: 500, g: 240, c: '#d6a26a', perfora: 1, es: 'LANZA', en: 'SPEAR' },
  caramelo: { n: 6, dano: 2, v: 430, g: 0, c: '#f87171', vuelve: 1, gira: 1, es: 'BASTÓN DE CARAMELO', en: 'CANDY CANE' },
  bomba:    { n: 3, dano: 3, v: 190, g: 760, sube: 260, c: '#c084fc', area: 80, gira: 1, es: 'BOMBA', en: 'BOMB' },
};
const LISTA_ARMAS = ['arco', 'kunai', 'shuriken', 'lanza', 'caramelo'];
function soltarArma(x, y, k) {
  if (!P || P.muerto) return;
  k = k || LISTA_ARMAS[Math.floor(Math.random() * LISTA_ARMAS.length)];
  items.push({ tipo: 'arma', arma: k, x: Math.max(20, Math.min(W - 20, x)), y: Math.min(y, SUELO() - 10), vy: -220, vida: 12, t: 0, quieto: false });
}
function tomarArma(it) {
  const a = ARMAS[it.arma];
  P.arma = { k: it.arma, n: P.arma && P.arma.k === it.arma ? P.arma.n + a.n : a.n };
  texto(P.x, P.y - 62, a[L === T.es ? 'es' : 'en'] + ' x' + P.arma.n, a.c, 14, 1.4);
  SFX.poder(); ondas.push({ x: it.x, y: it.y, t: 0, vida: 0.35, r: 34, c: a.c });
}
function lanzarArma() {
  const a = ARMAS[P.arma.k];
  P.atk = 0.2; P.atkCd = 0.32; P.arma.n--;
  const t = { k: P.arma.k, x: P.x + P.f * 16, y: P.y - 26, vx: P.f * a.v + P.vx * 0.2, vy: a.sube ? -a.sube : a.g ? -a.g * 0.55 : 0, f: P.f, t: 0, vida: a.vuelve ? 1.6 : 1.4, giro: 0, dados: new Set() };
  tiros.push(t); SFX.red();
  if (P.arma.n <= 0) P.arma = null;
}
function moverTiros(dt) {
  for (const t of tiros) {
    const a = ARMAS[t.k];
    t.t += dt; t.vida -= dt; t.giro += dt * 16;
    if (a.vuelve && t.t > 0.45) { const dx = P.x - t.x, dy = P.y - 26 - t.y, d = Math.hypot(dx, dy) || 1; t.vx += (dx / d * 560 - t.vx) * Math.min(1, dt * 4); t.vy += (dy / d * 560 - t.vy) * Math.min(1, dt * 4); if (d < 22) t.vida = 0; }
    else t.vy += a.g * dt;
    t.x += t.vx * dt; t.y += t.vy * dt;
    if (a.area && t.y > SUELO() - 6) { explotar(t); continue; }
    if (t.y > SUELO() + 10) t.vida = 0;
    for (const m of mons) {
      if (t.vida <= 0) break;
      if (m.muere || m.capt || m.nace > 0 || m.mareo > 0 || t.dados.has(m.id)) continue;
      if (Math.abs(m.x - t.x) < m.w / 2 + 8 && t.y > m.y - m.h - 6 && t.y < m.y + 6) {
        if (a.area) { explotar(t); break; }
        t.dados.add(m.id); herirMonstruo(m, a.dano); SFX.golpe();
        texto(m.x, m.y - m.h - 10, '-' + a.dano, a.c, 12, 0.6);
        if (!a.perfora && !a.vuelve) t.vida = 0;
      }
    }
  }
  for (const t of tiros) if (ARMAS[t.k].area && t.vida > 0 && (t.x < 4 || t.x > W - 4)) explotar(t);   // la bomba explota al tocar el borde
  tiros = tiros.filter(t => t.vida > 0 && t.x > -40 && t.x < W + 40);
}
function explotar(t) {
  const a = ARMAS.bomba; t.vida = 0;
  sacudida = Math.max(sacudida, 8); congelar = Math.max(congelar, 0.06);
  ondas.push({ x: t.x, y: t.y, t: 0, vida: 0.45, r: a.area, c: '#e9d5ff' }, { x: t.x, y: t.y, t: 0, vida: 0.3, r: a.area * 0.6, c: '#c084fc' });
  for (let i = 0; i < 26; i++) chispas(t.x, t.y, i % 2 ? '#c084fc' : '#ffd84a', 1);
  SFX.jefeCae();
  for (const m of mons) if (!m.muere && !m.capt && !(m.mareo > 0) && Math.hypot(m.x - t.x, m.y - m.h / 2 - t.y) < a.area + m.w / 2) herirMonstruo(m, a.dano);
}
function dibujarTiros() {
  for (const t of tiros) {
    const a = ARMAS[t.k];
    g.save(); g.translate(t.x, t.y);
    if (a.gira) { g.rotate(t.giro); const im = IMG['ar_' + t.k]; if (im) { g.imageSmoothingEnabled = true; g.drawImage(im, -12, -12, 24, 24); g.imageSmoothingEnabled = false; } }
    else {
      g.rotate(Math.atan2(t.vy, t.vx));
      const largo = t.k === 'lanza' ? 34 : t.k === 'arco' ? 24 : 16;
      g.strokeStyle = t.k === 'lanza' ? '#8a5a2a' : t.k === 'arco' ? '#b45309' : '#64748b'; g.lineWidth = t.k === 'kunai' ? 3 : 2;
      g.beginPath(); g.moveTo(-largo, 0); g.lineTo(0, 0); g.stroke();
      g.fillStyle = '#e5e7eb'; g.beginPath(); g.moveTo(6, 0); g.lineTo(-3, -3.5); g.lineTo(-3, 3.5); g.closePath(); g.fill();
      if (t.k === 'arco') { g.fillStyle = '#fbbf24'; g.fillRect(-largo, -3, 5, 2); g.fillRect(-largo, 1, 5, 2); }
    }
    g.restore();
  }
}
// Sapo Gigante: al caer de un salto, dos ondas por el suelo hacia los lados (aviso: un salto alto antes; se saltan).
function ondaSapo(m, p) {
  if (!p.suelo) return;
  polvo(m.x, m.y, 10, '#6b8e4e'); sacudida = Math.max(sacudida, 3);
  ondas.push({ x: m.x, y: m.y, t: 0, vida: 0.4, r: 60, c: '#a3e635', plana: 1 });
  for (const dir of [-1, 1]) choques.push({ x: m.x + dir * 20, dir, v: 230, h: 18, vida: 1.1 });
}
// Poder del héroe: cada «cada» segundos (ultima: solo cuando te queda un corazón).
function tickHeroe(dt) {
  const h = bon.h;
  if (!h || !h.hab || !P || P.muerto || entreOleadas > 0) return;
  P.habT -= dt; if (P.habT > 0) return;
  const es = L === T.es;
  if (h.hab === 'tajo') {
    const vivos = mons.filter(m => !m.muere && !m.capt && !(m.nace > 0) && !(m.mareo > 0));
    if (!vivos.length) { P.habT = 1; return; }
    const m = vivos[Math.floor(Math.random() * vivos.length)];
    herirMonstruo(m, 2); SFX.golpe(); sacudida = Math.max(sacudida, 4);
    for (let i = 0; i < 3; i++) ondas.push({ x: m.x, y: m.y - m.h / 2, t: -i * 0.06, vida: 0.3, r: 26 + i * 10, c: '#fb923c' });
    texto(m.x, m.y - m.h - 24, es ? '¡TAJO!' : 'SLASH!', '#fb923c', 14, 0.9);
  } else if (h.hab === 'ultima') {
    if (P.vidas !== 1) { P.habT = 0.5; return; }
    P.vidas++; texto(P.x, P.y - 70, L.vida, '#a78bfa', 16, 1.2); SFX.vida();
    for (let i = 0; i < 16; i++) chispas(P.x, P.y - 30, '#a78bfa', 1);
  } else if (h.hab === 'escudo') {
    if (poder.escudo > 0) { P.habT = 1; return; }
    poder.escudo = 30; texto(P.x, P.y - 66, L.escudo, '#fcd34d', 13, 1); SFX.poder();
  } else if (h.hab === 'lento') { poder.lento = h.dur || 6; texto(P.x, P.y - 66, L.lento, '#67e8f9', 13, 1); SFX.poder(); }
  else if (h.hab === 'prisa') { poder.prisa = h.dur || 8; texto(P.x, P.y - 66, L.prisa, '#fb923c', 13, 1); SFX.poder(); }
  else if (h.hab === 'regalo') soltarPoder(40 + Math.random() * (W - 80), -10);
  P.habT = h.cada || 60;
}
function soltarEstrellas(x, y, n) {
  if (ligero) n = Math.ceil(n / 2);
  for (let i = 0; i < n && estrellas.length < 50; i++) {
    estrellas.push({ x, y, vx: (Math.random() - 0.5) * 240, vy: -180 - Math.random() * 200, t: 0, vida: 7 });
  }
}
function hudCap() { return { x: 22, y: 70 }; }

function actualizarMejoras(dt) {
  // Potenciadores activos
  for (const k in poder) { poder[k] -= dt; if (poder[k] <= 0) delete poder[k]; }
  // Cae uno del cielo de vez en cuando (desde la oleada 3).
  if (oleada >= 3 && !P.muerto && !(tuto)) {
    poderT -= dt;
    if (poderT <= 0) { poderT = 22 + Math.random() * 12; soltarPoder(40 + Math.random() * (W - 80), -10); }
  }
  for (const it of items) {
    it.t += dt; it.vida -= dt;
    if (!it.quieto) {
      const yA = it.y; it.vy = Math.min(220, it.vy + 500 * dt); it.y += it.vy * dt;
      const p = it.vy > 0 ? sobrePlataforma(it.x, yA + 12, it.y + 12, 4) : null;
      if (p) { it.y = p.y - 12; it.quieto = true; }
      if (it.y > SUELO() - 12) { it.y = SUELO() - 12; it.quieto = true; }
    }
    if (!P.muerto && Math.hypot(it.x - P.x, it.y - (P.y - 18)) < 26) { tomarPoder(it); it.vida = 0; }
  }
  items = items.filter(it => it.vida > 0);
  // Estrellas: rebotan, se desvanecen y el iman las atrae.
  for (const s of estrellas) {
    s.t += dt;
    const dx = P.x - s.x, dy = P.y - 18 - s.y, d = Math.hypot(dx, dy) || 1;
    if ((poder.iman > 0 || bon.iman) && d < 260 && s.t > 0.25 && !P.muerto) {
      const v = 420 + (260 - d) * 2;
      s.vx = dx / d * v; s.vy = dy / d * v; s.x += s.vx * dt; s.y += s.vy * dt;
    } else {
      const yA = s.y; s.vy = Math.min(600, s.vy + 900 * dt); s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.x < 6) { s.x = 6; s.vx = Math.abs(s.vx); } if (s.x > W - 6) { s.x = W - 6; s.vx = -Math.abs(s.vx); }
      const p = s.vy > 0 ? sobrePlataforma(s.x, yA, s.y, 4) : null;
      if (p) { s.y = p.y - 0.5; s.vy = s.vy > 120 ? -s.vy * 0.45 : 0; s.vx *= 0.7; }
    }
    if (!P.muerto && s.t > 0.2 && d < (poder.iman > 0 || bon.iman ? 24 : 20)) {
      s.t = s.vida; puntos += 10; bump.pts = 0.5; sonEstrella();
      if (stats) { stats.est++; if (stats.est % 10 === 0) revisarRetos(); }
      if (!ligero) parts.push({ x: s.x, y: s.y, vx: 0, vy: -40, vida: 0.25, t: 0, color: '#fff6b0', tam: 3 });
    }
  }
  estrellas = estrellas.filter(s => s.t < s.vida);
  // Efectos
  for (const v of vuelos) {
    v.t += dt;
    if (v.t >= v.dur && !v.fin) { v.fin = 1; bump.cap = 1; if (!ligero) for (let i = 0; i < 6; i++) parts.push({ x: v.x1, y: v.y1, vx: (Math.random() - 0.5) * 160, vy: (Math.random() - 0.5) * 160, vida: 0.3, t: 0, color: v.c, tam: 2 }); }
  }
  vuelos = vuelos.filter(v => !v.fin);
  for (const e of envolturas) e.t += dt;
  envolturas = envolturas.filter(e => e.t < 0.5);
  for (const o of ondas) o.t += dt;
  ondas = ondas.filter(o => o.t < o.vida);
  for (const f of fantasmas) f.t += dt;
  fantasmas = fantasmas.filter(f => f.t < f.vida);
  // Estela del dash y del doble salto
  P.estelaT = Math.max(0, P.estelaT - dt);
  if ((P.dash > 0 || P.estelaT > 0) && !ligero) {
    P.fantT -= dt;
    if (P.fantT <= 0) { P.fantT = 0.03; fantasmas.push({ x: P.x, y: P.y, idx: frameDuende(), po: poseDuende(), f: P.f, t: 0, vida: 0.2, c: P.dash > 0 ? '#7dd3fc' : '#b9ffd5' }); }
  }
  // Polvo al correr
  P.polvoT -= dt;
  if (P.suelo && Math.abs(P.vx) > 140 && P.polvoT <= 0 && !P.muerto) { P.polvoT = 0.12; polvo(P.x - P.f * 6, P.y, 1); }
  // Squash & stretch vuelve a la forma normal
  P.esc += (0 - P.esc) * Math.min(1, dt * 10);
  if (stats) stats.t += dt;
  // Tutorial
  if (tuto) {
    tuto.t += dt;
    if (tuto.paso === 2 && !mons.some(m => m.mareo > 0 && !m.capt && !m.muere)) { tuto.paso = 1; tuto.t = 0; }
    if (tuto.paso === 3 && tuto.t > 3) { tuto.paso = 4; tuto.t = 0; }
    if (tuto.paso === 4 && (tuto.t > 5 || (tuto.dashOk && tuto.t > 1.5))) { tuto = null; datos.tuto = 1; guardarDatos(); }
  }
}

// ── Fisica ──
function sobrePlataforma(x, yAntes, yAhora, ancho) {
  for (const p of plataformas) {
    if (x + ancho / 2 < p.x || x - ancho / 2 > p.x + p.w) continue;
    if (yAntes <= p.y + 1 && yAhora >= p.y) return p;
  }
  return null;
}
function plataformaBajo(x, y) {
  for (const p of plataformas) if (Math.abs(y - p.y) < 2 && x >= p.x && x <= p.x + p.w) return p;
  return null;
}
const PASO = 1 / 60;
function actualizar(dt) {
  tiempo += dt;
  if (escT > 0) escT = Math.max(0, escT - dt / 1.4);
  if (fundido > 0) fundido = Math.max(0, fundido - dt / 0.35);
  destello = Math.max(0, destello - dt * 2.2);
  bump.pts = Math.max(0, bump.pts - dt * 5); bump.cap = Math.max(0, bump.cap - dt * 4);
  if (congelar > 0) { congelar -= dt; return; }
  if (finJefe > 0) { finJefe = Math.max(0, finJefe - dt); dt *= 0.3 + 0.7 * (1 - finJefe / 1.1); }   // v528: del 30 % a la velocidad normal en 1,1 s
  sacudida = Math.max(0, sacudida - dt * 30);
  for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; }
  parts = parts.filter(p => p.t < p.vida);
  for (const t of textos) {
    t.t += dt;
    if (t.num) {
      // Salta, cae y rebota una vez sobre donde nacio.
      t.vy += 520 * dt; t.y += t.vy * dt;
      if (t.y > t.y0 && t.vy > 0) { t.y = t.y0; t.vy = t.reb ? 0 : -t.vy * 0.4; t.reb = 1; }
    } else t.y -= 26 * dt;
  }
  textos = textos.filter(t => t.t < t.vida);
  if (pantalla === 'titulo') actualizarDesfile(dt);
  if (pantalla === 'fin') finT += dt;
  if (pantalla !== 'juego') return;
  avisoJefe = Math.max(0, avisoJefe - dt);

  // Jugador
  const izq = tecla.arrowleft || tecla.a || boton.izq, der = tecla.arrowright || tecla.d || boton.der;
  const abajo = tecla.arrowdown || tecla.s || boton.baja;
  if (P.muerto) {
    P.muerto -= dt;
    if (P.muerto <= 0) terminar();
  } else if (P.dash > 0) {
    P.vx = P.dashDir * 560; P.vy = 0;
  } else {
    const quiere = (der ? 1 : 0) - (izq ? 1 : 0);
    if (quiere) P.f = quiere;
    const obj = quiere * 210 * (1 + bon.vel / 100) * (poder.prisa > 0 ? 1.35 : 1);
    // Arranca rapido, frena seco y gira mas rapido todavia; en el aire, algo menos.
    let acel;
    if (P.suelo) acel = !quiere ? 2600 : P.vx * quiere < 0 ? 3400 : 2200;
    else acel = !quiere ? 700 : P.vx * quiere < 0 ? 2000 : 1400;
    if (P.herido <= 0) P.vx += Math.max(-acel * dt, Math.min(acel * dt, obj - P.vx));
    if (P.suelo && quiere && P.vx * quiere < -60 && Math.random() < 0.3) polvo(P.x, P.y, 1);
  }
  P.inv = Math.max(0, P.inv - dt); P.atk = Math.max(0, P.atk - dt); P.atkCd = Math.max(0, P.atkCd - dt);
  P.redCd = Math.max(0, P.redCd - dt); P.herido = Math.max(0, P.herido - dt); P.coyote = Math.max(0, P.coyote - dt);
  P.buffer = Math.max(0, P.buffer - dt); P.esquiva = Math.max(0, P.esquiva - dt); P.cae = Math.max(0, P.cae - dt);
  P.dashCd = Math.max(0, P.dashCd - dt);
  if (P.dash > 0) { P.dash -= dt; if (P.dash <= 0) { P.dash = 0; P.vx *= 0.45; } }
  const yAntes = P.y;
  if (!(P.dash > 0)) P.vy = Math.min(900, P.vy + 1500 * dt);
  P.x += P.vx * dt; P.y += P.vy * dt;
  P.x = Math.max(12, Math.min(W - 12, P.x));
  // Se atraviesan las plataformas al bajar (▼ o abajo+salto) o manteniendo abajo en el aire.
  const atraviesa = P.cae > 0 || (abajo && !P.suelo);
  const vyAntes = P.vy;
  const pl = P.vy >= 0 ? sobrePlataforma(P.x, yAntes, P.y, 16) : null;
  if (pl && !(atraviesa && !pl.suelo)) {
    if (!P.suelo) { polvo(P.x, pl.y, vyAntes > 500 ? 6 : 3); P.esc = -Math.min(1, vyAntes / 750); }
    P.y = pl.y; P.vy = 0; P.suelo = true; P.saltos = 0; P.dashAire = false;
    if (P.buffer > 0) { P.buffer = 0; saltar(); }
  } else if (P.suelo) { P.suelo = false; P.coyote = 0.1; P.saltos = 1; }

  // Oleadas
  if (cadenaT > 0) { cadenaT -= dt; if (cadenaT <= 0) cadena = 0; }
  if (entreOleadas > 0) { entreOleadas -= dt; if (entreOleadas <= 0) nuevaOleada(); }
  else if (cola.length) {
    esperaSpawn -= dt;
    // Pocos a la vez al principio; luego mas presion.
    const tope = tuto && oleada === 1 ? 1 : oleada <= 2 ? 2 : oleada === 3 ? 3 : Math.min(9, 2 + Math.floor(oleada / 2) + (oleada >= 10 ? 1 : 0));
    const vivos = mons.filter(m => !m.muere && !m.capt).length;
    if (esperaSpawn <= 0 && vivos < tope) {
      const m = crearMonstruo(cola.shift()); m.nace = 0.35;
      if (!m.jefe && oleada <= 3) m.vel *= oleada <= 2 ? 0.78 : 0.9;
      // Las 2 primeras oleadas aparecen en el suelo, lejos del duende: se aprende sin plataformas.
      if (!m.jefe && !m.vuela && oleada <= 2) {
        m.y = SUELO(); m.x = P.x < W / 2 ? W * (0.6 + Math.random() * 0.32) : W * (0.08 + Math.random() * 0.32);
        m.f = m.x > P.x ? -1 : 1;
        polvo(m.x, m.y, 6, '#e8ddc0'); ondas.push({ x: m.x, y: m.y - 4, t: 0, vida: 0.35, r: 30, c: '#e8ddc0', plana: 1 });
      }
      mons.push(m);
      esperaSpawn = oleada <= 3 ? 1.6 : Math.max(0.45, 1.3 - oleada * 0.05);
    }
  } else if (!mons.length && !P.muerto) {
    ganar(300 + oleada * 50, W / 2, AH * 0.45);
    texto(W / 2, AH * 0.38, L.limpia, '#7dffa8', 22, 1.6);
    if (!danoOleada) { puntos += 500; texto(W / 2, AH * 0.46, L.perfecta, '#ffe27a', 16, 1.6); }
    if (oleada % 3 === 0 && P.vidas < Math.max(5, corBase())) { P.vidas++; texto(P.x, P.y - 70, L.vida, '#ff7a9a', 16, 1.2); SFX.vida(); }
    entreOleadas = 2.2;
    guardarDatos();
  }

  // Con CAMARA LENTA los monstruos y las rocas van a menos de la mitad.
  const dtM = poder.lento > 0 ? dt * 0.45 : dt;
  moverMonstruos(dtM * (1 - bon.lento / 100));
  moverRedes(dt);
  moverTiros(dt);
  moverRocas(dtM);
  actualizarMejoras(dt);
  tickHeroe(dt);
}
function moverMonstruos(dt) {
  // Monstruos
  for (const m of mons) {
    m.t += dt; m.flash = Math.max(0, m.flash - dt);
    if (m.nace > 0) m.nace -= dt; else m.nace = 0;
    if (m.muere) { m.muere -= dt; continue; }
    if (m.capt) { m.capt -= dt; continue; }
    if (m.mareo > 0) {
      m.mareo -= dt;
      if (m.mareo <= 0 && !m.jefe) {
        // Se recupero: vida llena y furioso.
        m.hp = m.hpMax; m.furioso = true; m.vel *= 1.4;
        texto(m.x, m.y - m.h - 10, L.furioso, '#ff5566', 13, 1); SFX.furia();
        chispas(m.x, m.y - m.h / 2, '#ff5566', 10);
      }
    }
    const quieto = m.mareo > 0;
    if (m.vuela) {
      const tx = P.x + Math.sin(m.t * 0.9 + m.id) * 90, ty = Math.min(AH - 90, P.y - 70 + Math.sin(m.t * 2 + m.id) * 25);
      if (quieto) { m.vx *= 0.9; m.vy = Math.min(140, m.vy + 200 * dt); m.y = Math.min(SUELO() - 4, m.y + m.vy * dt); }
      else {
        const dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy) || 1;
        m.vx += (dx / d * m.vel - m.vx) * Math.min(1, dt * 2); m.vy += (dy / d * m.vel - m.vy) * Math.min(1, dt * 2);
        m.y += m.vy * dt;
      }
      m.x += m.vx * dt; if (Math.abs(m.vx) > 5) m.f = m.vx > 0 ? 1 : -1;
    } else {
      const yA = m.y;
      m.vy = Math.min(900, m.vy + 1400 * dt);
      if (!quieto) {
        if (m.jefe && m.hab) { if (m.hab.k !== 'embestida' || m.hab.fase !== 1) m.vx *= 0.8; }
        else {
          if (m.jefe && Math.abs(P.x - m.x) > 24) { m.f = P.x > m.x ? 1 : -1; }
          const obj = quieto ? 0 : m.f * m.vel;
          m.vx += (obj - m.vx) * Math.min(1, dt * 6);
        }
      } else m.vx *= 0.85;
      m.x += m.vx * dt; m.y += m.vy * dt;
      if (m.x < 14) { m.x = 14; m.f = 1; } if (m.x > W - 14) { m.x = W - 14; m.f = -1; }
      const p = m.vy >= 0 ? sobrePlataforma(m.x, yA, m.y, 8) : null;
      if (p) {
        if (TIPOS[m.k] && TIPOS[m.k].onda && !m.suelo && m.vy > 300 && !quieto && !(m.nace > 0)) ondaSapo(m, p);
        m.y = p.y; m.vy = 0; m.suelo = p;
        // Al borde de su plataforma: a veces se da vuelta, a veces se tira.
        if (!quieto && !p.suelo && (m.x + m.f * 10 < p.x || m.x + m.f * 10 > p.x + p.w)) {
          if (m.decide !== p) { m.decide = p; m.tira = Math.random() < 0.45; }
          if (!m.tira) m.f = -m.f;
        }
        if (m.decide && m.decide !== p) m.decide = null;
        if (TIPOS[m.k] && TIPOS[m.k].salta && !quieto) {
          m.saltoT -= dt;
          if (m.saltoT <= 0) { m.vy = -470 - Math.random() * 120; m.saltoT = 1.2 + Math.random() * 1.4; if (Math.random() < 0.5) m.f = P.x > m.x ? 1 : -1; }
        }
      } else m.suelo = null;
      // De vez en cuando se gira hacia el duende para que no sea solo patrullar.
      if (!m.jefe && !quieto && m.suelo && Math.random() < dt * (oleada <= 3 ? 0.15 : 0.4)) m.f = P.x > m.x ? 1 : -1;
    }
    if (m.jefe && !m.muere) habilidadJefe(m, dt, quieto);
    // Toca al duende
    if (!quieto && !(m.nace > 0) && !P.muerto && !(tuto && tuto.paso <= 2 && oleada === 1) && Math.abs(m.x - P.x) < m.w / 2 + (oleada <= 3 ? 5 : 9) && m.y - m.h < P.y - 6 && m.y > P.y - 46) danarJugador(m.x);
  }
  for (const m of mons) animarFigura(m, dt);
  if (compa) actualizarCompa(dt);
  tickCriaturas(dt);
  mons = mons.filter(m => !(m.muere !== undefined && m.muere <= 0) && !(m.capt !== undefined && m.capt <= 0));
}
function moverRedes(dt) {
  for (const r of redes) {
    r.vida -= dt; r.t += dt; r.gira += dt * 9; r.x += r.vx * dt; r.y += r.vy * dt; r.vy += 600 * dt;
    for (const m of mons) {
      if (m.muere || m.capt || r.vida <= 0) continue;
      // Circulo de la red contra la caja del monstruo.
      const an = r.ancho || 1, ex = Math.max(0, Math.abs(m.x - r.x) - m.w / 2), ey = r.y < m.y - m.h ? m.y - m.h - r.y : r.y > m.y ? r.y - m.y : 0;
      if (Math.hypot(ex, ey) < 13 * an) {
        r.vida = 0;
        if (m.jefe) { texto(m.x, m.y - m.h - 10, L.grande, '#ffb4b4', 12, 1); SFX.rebota(); }
        else if (m.mareo > 0) capturar(m);
        else { texto(m.x, m.y - m.h - 10, L.escapo, '#ffd0a0', 11, 0.9); SFX.rebota(); chispas(r.x, r.y, '#bbbbbb', 5); }
      }
    }
  }
  redes = redes.filter(r => r.vida > 0 && r.x > -30 && r.x < W + 30);
}
function moverRocas(dt) {
  for (const b of balas) {
    b.vida -= dt; b.x += b.vx * dt; b.y += b.vy * dt; if (!b.recta) b.vy += (b.g || 900) * dt;
    if (b.y > SUELO()) { b.vida = 0; polvo(b.x, SUELO(), 6, b.c || '#a08060'); }
    if (!P.muerto && Math.hypot(b.x - P.x, b.y - (P.y - 20)) < (b.r || 18)) { b.vida = 0; danarJugador(b.x); }
  }
  balas = balas.filter(b => b.vida > 0 && b.x > -40 && b.x < W + 40 && b.y > -200);
  moverPeligros(dt);
}

// ── HABILIDADES DE LOS JEFES (v494) ──
// Dueño: «los jefes solo lanzan cocos… que lancen habilidades difíciles para el jugador pero no imposibles».
// Cada zona tiene su juego de ataques. Todos se AVISAN antes (marca en el suelo, flecha o carga) y todos
// tienen salida: hueco en la lluvia, saltar la onda, doble salto o impulso contra la embestida, pasar
// entre los rayos del abanico. Bajo el 50 % de vida el jefe se enfurece: más seguido y con variantes.
const HAB_JEFE = {
  selva:    { set: ['coco', 'lluvia', 'embestida', 'onda'], cae: 'coco', rayo: '#9be15d' },
  desierto: { set: ['embestida', 'abanico', 'onda', 'coco'], cae: 'roca', rayo: '#f6c453' },
  cavernas: { set: ['lluvia', 'abanico', 'onda', 'coco'], cae: 'hielo', rayo: '#7ee08a' },
  noche:    { set: ['abanico', 'lluvia', 'coco', 'abanico'], cae: 'alma', rayo: '#c084fc' },
  cumbres:  { set: ['embestida', 'onda', 'lluvia', 'abanico'], cae: 'roca', rayo: '#7dd3fc' },
  costa:    { set: ['lluvia', 'abanico', 'onda', 'embestida'], cae: 'roca', rayo: '#38bdf8' },
};
const NOM_HAB = {
  es: { lluvia: '¡LLUVIA!', embestida: '¡EMBESTIDA!', onda: '¡TERREMOTO!', abanico: '¡ABANICO!', furia: '¡EL JEFE SE ENFURECE!' },
  en: { lluvia: 'RAIN!', embestida: 'CHARGE!', onda: 'QUAKE!', abanico: 'FAN!', furia: 'THE BOSS IS ENRAGED!' },
};
const nomHab = k => NOM_HAB[L === T.es ? 'es' : 'en'][k];
function habilidadJefe(m, dt, quieto) {
  const z = HAB_JEFE[zonaRun] || HAB_JEFE.selva, nivel = Math.max(1, oleada / 5);
  const furia = m.hp <= m.hpMax * 0.5;
  if (furia && !m.enfurecido) {
    m.enfurecido = true; m.vel *= 1.15; texto(W / 2, AH * 0.3, nomHab('furia'), '#ff5566', 15, 1.6); SFX.furia();
    chispas(m.x, m.y - m.h / 2, '#ff5566', 18); sacudida = Math.max(sacudida, 5);
  }
  if (quieto || P.muerto) { m.hab = null; return; }
  if (!m.hab) {
    if (m.tiro === undefined) m.tiro = 2.2;
    m.tiro -= dt;
    if (m.tiro > 0 || (m.nace > 0)) return;
    // Nunca la misma dos veces seguidas.
    let k = z.set[Math.floor(Math.random() * z.set.length)];
    if (k === m.ultHab) k = z.set[(z.set.indexOf(k) + 1) % z.set.length];
    m.ultHab = k;
    m.hab = { k, t: 0, fase: 0, n: 0 };
    iniciarHab(m, z, furia);
    return;
  }
  const h = m.hab; h.t += dt;
  if (h.k === 'coco') {
    const T = 0.9, sx = m.x + m.f * 20, sy = m.y - m.h * 0.7;
    const tiro = (dx) => balas.push({ x: sx, y: sy, vx: (P.x + dx - sx) / T, vy: (P.y - 20 - sy - 0.5 * 900 * T * T) / T, vida: 2.5 });
    tiro(0); if (furia) { tiro(-70); tiro(70); }
    SFX.roca(); acabarHab(m, nivel, furia, 0.6);
  } else if (h.k === 'lluvia') {
    if (h.fase === 0 && h.t >= h.aviso) {
      h.fase = 1;
      for (const x of h.xs) balas.push({ x, y: -20 - Math.random() * 30, vx: 0, vy: 320, g: 700, vida: 3, r: 17, cae: z.cae, c: colorCae(z.cae) });
      SFX.roca();
      if (furia && !h.otra) { h.otra = true; h.fase = 0; h.t = -0.35; h.xs = columnasLluvia(furia); marcarLluvia(h); }
    } else if (h.fase === 1 && h.t > 0.5) acabarHab(m, nivel, furia, 0.4);
  } else if (h.k === 'embestida') {
    if (h.fase === 0) {
      m.flash = Math.sin(h.t * 30) > 0 ? 0.05 : 0;
      if (h.t >= h.aviso) { h.fase = 1; h.t = 0; SFX.dash(); sacudida = Math.max(sacudida, 4); }
    } else if (h.fase === 1) {
      m.vx = h.dir * (430 + nivel * 25); m.f = h.dir;
      if (Math.random() < dt * 30) polvo(m.x - h.dir * m.w * 0.4, m.y, 2, '#d8c8a8');
      if ((h.dir > 0 && m.x >= W - 30) || (h.dir < 0 && m.x <= 30) || h.t > 2.2) {
        m.vx = 0; sacudida = Math.max(sacudida, 7); polvo(m.x, m.y, 10, '#d8c8a8'); SFX.roca();
        if (furia && !h.vuelta) { h.vuelta = true; h.dir = -h.dir; h.fase = 0; h.t = 0; h.aviso = 0.55; peligros.push({ tipo: 'franja', y: m.y - m.h * 0.5, h: m.h * 0.9, dir: h.dir, t: 0, vida: 0.55 }); }
        else { h.fase = 2; h.t = 0; texto(m.x, m.y - m.h - 10, L === T.es ? '¡ATURDIDO!' : 'STUNNED!', '#ffe27a', 12, 0.9); }
      }
    } else if (h.t > 1.1) acabarHab(m, nivel, furia, 0);   // se queda mareado contra la pared: tu ocasión
  } else if (h.k === 'onda') {
    if (h.fase === 0 && h.t >= h.aviso) { h.fase = 1; m.vy = -620; m.suelo = null; h.t = 0; }
    else if (h.fase === 1 && h.t > 0.15 && m.suelo) {
      h.fase = 2; h.t = 0; sacudida = Math.max(sacudida, 9); congelar = Math.max(congelar, 0.05); SFX.roca();
      polvo(m.x, m.y, 14, '#d8c8a8');
      ondas.push({ x: m.x, y: SUELO() - 4, t: 0, vida: 0.45, r: 70, c: '#ffd0a0', plana: 1 });
      const v = 250 + nivel * 15;
      for (const d of [-1, 1]) choques.push({ x: m.x, dir: d, v, h: furia ? 30 : 24, vida: 3 });
      if (furia) setTimeout(() => { if (pantalla === 'juego' && !m.muere) for (const d of [-1, 1]) choques.push({ x: m.x, dir: d, v: v * 0.8, h: 24, vida: 3 }); }, 550);
    } else if (h.fase === 2 && h.t > 0.5) acabarHab(m, nivel, furia, 0.3);
    else if (h.fase === 1 && h.t > 2) acabarHab(m, nivel, furia, 0);
  } else if (h.k === 'abanico') {
    if (h.fase === 0 && h.t >= h.aviso) {
      h.fase = 1; h.t = 0;
      const sx = m.x + m.f * 18, sy = m.y - m.h * 0.6, v = 210 + nivel * 12;
      for (const a of h.angs) balas.push({ x: sx, y: sy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 4, recta: true, r: 14, rayo: z.rayo, c: z.rayo });
      SFX.roca();
    } else if (h.fase === 1 && h.t > 0.4) acabarHab(m, nivel, furia, 0.3);
  }
}
function iniciarHab(m, z, furia) {
  const h = m.hab;
  if (h.k === 'lluvia') {
    h.aviso = 1.0; h.xs = columnasLluvia(furia); marcarLluvia(h);
    texto(m.x, m.y - m.h - 12, nomHab('lluvia'), '#ffb86b', 12, 1);
  } else if (h.k === 'embestida') {
    h.aviso = 0.85; h.dir = P.x > m.x ? 1 : -1; m.f = h.dir;
    peligros.push({ tipo: 'franja', y: m.y - m.h * 0.5, h: m.h * 0.9, dir: h.dir, t: 0, vida: h.aviso });
    texto(m.x, m.y - m.h - 12, nomHab('embestida'), '#ff7a7a', 12, 1); SFX.furia();
  } else if (h.k === 'onda') {
    h.aviso = 0.6; m.vx = 0;
    peligros.push({ tipo: 'suelo', x: W / 2, w: W, t: 0, vida: 0.95 });
    texto(m.x, m.y - m.h - 12, nomHab('onda'), '#ffd0a0', 12, 1);
  } else if (h.k === 'abanico') {
    h.aviso = 0.7; m.f = P.x > m.x ? 1 : -1;
    const sx = m.x + m.f * 18, sy = m.y - m.h * 0.6, base = Math.atan2(P.y - 20 - sy, P.x - sx);
    const n = furia ? 5 : 3, paso = 0.36;
    h.angs = []; for (let i = 0; i < n; i++) h.angs.push(base + (i - (n - 1) / 2) * paso);
    for (const a of h.angs) peligros.push({ tipo: 'rayo', x: sx, y: sy, a, t: 0, vida: h.aviso, c: z.rayo });
    texto(m.x, m.y - m.h - 12, nomHab('abanico'), z.rayo, 12, 1);
  }
}
function acabarHab(m, nivel, furia, extra) {
  m.hab = null;
  m.tiro = Math.max(1.0, 2.3 - nivel * 0.12) * (furia ? 0.7 : 1) + extra + Math.random() * 0.5;
}
// Columnas de la lluvia: ~55 % de las franjas caen, y siempre queda un hueco cerca del duende.
function columnasLluvia(furia) {
  const anchoF = 52, n = Math.floor(W / anchoF), libres = new Set();
  const cerca = Math.max(0, Math.min(n - 1, Math.floor(P.x / anchoF) + (Math.random() < 0.5 ? -1 : 1) * (Math.random() < 0.5 ? 1 : 2)));
  libres.add(cerca);
  const pLibre = furia ? 0.32 : 0.45;
  for (let i = 0; i < n; i++) if (Math.random() < pLibre) libres.add(i);
  const xs = [];
  for (let i = 0; i < n; i++) if (!libres.has(i)) xs.push(i * anchoF + anchoF / 2 + (W - n * anchoF) / 2);
  return xs;
}
function marcarLluvia(h) { for (const x of h.xs) peligros.push({ tipo: 'marca', x, w: 40, t: 0, vida: h.aviso + 0.6, cae: h.aviso }); }
function colorCae(k) { return k === 'hielo' ? '#a5d8ff' : k === 'alma' ? '#c084fc' : k === 'coco' ? '#8a5a2a' : '#a08060'; }
function moverPeligros(dt) {
  for (const p of peligros) p.t += dt;
  peligros = peligros.filter(p => p.t < p.vida);
  for (const c of choques) {
    c.vida -= dt; c.x += c.dir * c.v * dt;
    if (Math.random() < dt * 25) polvo(c.x, SUELO(), 1, '#d8c8a8');
    // Solo hiere al que está en el suelo de abajo (saltarla o estar en una plataforma te salva).
    if (!P.muerto && Math.abs(c.x - P.x) < 14 && P.y > SUELO() - c.h) { danarJugador(c.x); c.vida = 0; }
  }
  choques = choques.filter(c => c.vida > 0 && c.x > -20 && c.x < W + 20);
}
function dibujarPeligros() {
  const S = SUELO();
  for (const p of peligros) {
    const k = p.t / p.vida, pulso = 0.5 + 0.5 * Math.sin(p.t * 22);
    if (p.tipo === 'marca') {
      if (p.t > p.cae) continue;
      const kk = p.t / p.cae;
      const gr = g.createLinearGradient(0, 0, 0, S);
      gr.addColorStop(0, 'rgba(255,60,60,0)'); gr.addColorStop(1, 'rgba(255,60,60,' + (0.22 + 0.2 * kk).toFixed(2) + ')');
      g.fillStyle = gr; g.fillRect(p.x - p.w / 2, 0, p.w, S);
      g.globalAlpha = 0.55 + 0.45 * pulso; g.fillStyle = '#ff3b3b'; g.fillRect(p.x - p.w / 2, S - 4, p.w, 6);
      g.beginPath(); g.moveTo(p.x - 9, 6); g.lineTo(p.x + 9, 6); g.lineTo(p.x, 18); g.closePath(); g.fill();
      g.globalAlpha = 0.5 * kk; g.fillStyle = '#000'; g.beginPath(); g.ellipse(p.x, S + 1, p.w * 0.45 * kk, 4, 0, 0, Math.PI * 2); g.fill();
    } else if (p.tipo === 'franja') {
      g.globalAlpha = 0.14 + 0.18 * pulso; g.fillStyle = '#ff3b3b'; g.fillRect(0, p.y - p.h / 2, W, p.h);
      g.globalAlpha = 0.7; g.fillStyle = '#ffd0d0';
      for (let i = 0; i < 5; i++) {
        const x = ((p.t * 260 * p.dir + i * W / 5) % W + W) % W, y = p.y;
        g.beginPath(); g.moveTo(x + p.dir * 12, y); g.lineTo(x - p.dir * 6, y - 10); g.lineTo(x - p.dir * 6, y + 10); g.closePath(); g.fill();
      }
    } else if (p.tipo === 'suelo') {
      g.globalAlpha = (0.2 + 0.3 * pulso) * (1 - k * 0.5); g.fillStyle = '#ff7a3b'; g.fillRect(0, S - 26, W, 26);
    } else if (p.tipo === 'rayo') {
      g.globalAlpha = 0.25 + 0.45 * k; g.strokeStyle = p.c; g.lineWidth = 1 + 3 * k; g.setLineDash([8, 6]);
      g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + Math.cos(p.a) * 900, p.y + Math.sin(p.a) * 900); g.stroke(); g.setLineDash([]);
    }
  }
  g.globalAlpha = 1;
  for (const c of choques) {
    const x = c.x;
    g.fillStyle = 'rgba(255,190,120,.35)'; g.fillRect(x - 16, S - c.h, 32, c.h);
    g.fillStyle = '#e8c79a'; g.beginPath(); g.moveTo(x - 14, S); g.lineTo(x - 6, S - c.h); g.lineTo(x + 2, S - c.h * 0.55); g.lineTo(x + 9, S - c.h * 0.9); g.lineTo(x + 15, S); g.closePath(); g.fill();
    g.fillStyle = '#7a5a3a'; g.fillRect(x - 15, S - 3, 30, 3);
  }
}

// Comportamientos propios de las criaturas (desvanecerse, misticas que se van solas).
function tickCriaturas(dt) {
  for (const m of mons) {
    if (m.muere || m.capt || m.jefe) continue;
    const d = TIPOS[m.k];
    if (d.desv) { m.trans = m.mareo <= 0 && Math.sin(m.t * 1.4 + m.id) > 0.3; if (d.hoja) m.hoja = m.trans ? d.hoja + '_t' : d.hoja; }
    if (!m.mistica) continue;
    // Mas dificil: el mareo le dura menos.
    if (m.mareo > 0) { if (!m.mareoCorto) { m.mareoCorto = true; m.mareo = Math.min(m.mareo, MISTICA_MAREO); } }
    else m.mareoCorto = false;
    if (Math.random() < dt * 6) parts.push({ x: m.x + (Math.random() - 0.5) * m.w, y: m.y - Math.random() * m.h, vx: 0, vy: -30, vida: 0.6, t: 0, color: RAREZA_M[d.r].color, tam: 2 });
    if (m.nace > 0 || m.mareo > 0) continue;   // mareada no se escapa: es tu oportunidad
    m.queda -= dt;
    if (m.queda <= 0) {
      m.muere = 0.5; m.huyo = true;
      texto(m.x, m.y - m.h - 10, tc('sefue'), RAREZA_M[d.r].color, 13, 1.2);
      for (let i = 0; i < 20; i++) chispas(m.x, m.y - m.h / 2, i % 2 ? RAREZA_M[d.r].color : '#ffffff', 1);
      SFX.sefue();
    }
  }
}

function terminar() {
  pantalla = 'fin'; finT = 0;
  if (puntos > datos.mejor) { datos.mejor = puntos; recordNuevo = true; setTimeout(() => SFX.record(), 500); }
  datos.mejorOla = Math.max(+datos.mejorOla || 0, oleada);
  if (zonaRun) { datos.zon = datos.zon || {}; const i = zonaIdx(zonaRun); datos.zon[i] = Math.max(datos.zon[i] || 0, oleada - zonaZ0 + 1); }
  if (stats) datos.mejorCombo = Math.max(+datos.mejorCombo || 0, stats.combo);
  guardarDatos();
  SDK.puntaje(puntos);
  confirmarPartida();
  armarBotones();
}
// Manda la partida al servidor. Lo que vuelve (guardado, puesto, insignias nuevas) sale en la pantalla final.
function confirmarPartida() {
  const n = nube();
  if (!n) return;
  if (!partida || partida === 'pidiendo') { resFin = { ok: false, red: true }; return; }
  const p = partida; partida = null; resFin = 'enviando';
  n.pedir('fin', { id: p.id, ola: oleada, puntos, cap: nuevasCap, mis: misRun, combo: stats ? stats.combo : 0, tre: stats ? stats.tre : 0 }).then(j => {
    resFin = j || { ok: false, red: true };
    if (j && j.ok) {
      cuenta = j.yo;
      if (!tienda) n.pedir('tienda').then(t => { if (t && t.ok && !tienda) { tienda = t.tienda; cargarSkins(true); } });
      insNuevas = (j.nuevas || []).filter(id => INSIGNIAS.some(x => x.id === id));
      if (insNuevas.length) { setTimeout(() => { SFX.reto(); vibrar('exito'); }, 700); }
      // Pase: retos cumplidos con esta partida y el estado nuevo (para el globito del boton).
      if (j.bestMon) setTimeout(() => { avisar(tz('bestPremio') + ': +' + j.bestMon + ' ' + tz('monedas')); SFX.reto(); }, 1800);
      if (j.mmo && j.mmo.length) setTimeout(() => avisar(tz('aMmo') + ': ' + j.mmo.join(', ')), j.bestMon ? 4200 : 1800);
      if (j.pase && j.pase.retos && j.pase.retos.length) setTimeout(() => { avisar(tp('retoOk') + ': ' + j.pase.retos.join(' · ')); SFX.reto(); }, insNuevas.length ? 2600 : 900);
      if (j.pase) n.pedir('pase').then(t => { if (t && t.ok) paseC = t.pase; });
    }
    if (pantalla === 'fin') armarBotones();
  });
}

// ── Dibujo ──
// Paleta por escena: cielo, luz, niebla, la silueta del medio y el suelo.
const PAL = {
  selva: { cielo: '#0c1d16', luz: 'rgba(170,255,190,', niebla: 'rgba(110,200,150,', medio: 'rgba(20,52,38,.8)', forma: 'colinas', amb: 'luciernaga', rayos: 1,
    top: '#5cc35a', top2: '#3a9446', brillo: '#a6f08a', mech: '#7fd86a', tierra: '#6b4a2e', tierra2: '#533720', borde: '#24160c', piedra: '#8c6a48', cuelga: 'raiz', flor: ['#ff6b81', '#ffe27a', '#ffffff'] },
  desierto: { cielo: '#3b2220', luz: 'rgba(255,200,140,', niebla: 'rgba(255,190,140,', medio: 'rgba(104,54,44,.75)', forma: 'dunas', amb: 'arena', sol: 1,
    top: '#ecc67e', top2: '#c99a56', brillo: '#fff0c0', mech: '#d9b066', tierra: '#b07a48', tierra2: '#8c5c34', borde: '#3e2414', piedra: '#d6a066', cuelga: 'arena', flor: ['#7fbf5a', '#e07a5f'] },
  cavernas: { cielo: '#1b0f2c', luz: 'rgba(210,160,255,', niebla: 'rgba(190,140,255,', medio: 'rgba(52,28,88,.8)', forma: 'cueva', amb: 'cristal', oscuro: 'rgba(22,8,44,.3)', oscuroLejos: 'rgba(30,10,60,.55)',
    top: '#7fd0bf', top2: '#4f8f8c', brillo: '#c8fff2', mech: '#9ff0dc', tierra: '#584870', tierra2: '#41345a', borde: '#1a1328', piedra: '#7c6c9c', cuelga: 'cristal', flor: ['#7df9ff', '#c084fc'] },
  noche: { cielo: '#03040c', luz: 'rgba(150,170,255,', niebla: 'rgba(110,130,230,', medio: 'rgba(10,14,36,.85)', forma: 'pinos', amb: 'noche', luna: 1,
    top: '#3f7f5f', top2: '#2a5a45', brillo: '#7fc29c', mech: '#5aa07a', tierra: '#2f2a3c', tierra2: '#221e2d', borde: '#0b0910', piedra: '#4a4462', cuelga: 'raiz', flor: ['#9db4ff', '#e0e7ff'] },
  cumbres: { cielo: '#3a2a48', luz: 'rgba(255,215,230,', niebla: 'rgba(255,225,240,', medio: 'rgba(80,54,92,.7)', forma: 'picos', amb: 'nieve', rayos: 1,
    top: '#f4f6ff', top2: '#c4c9e6', brillo: '#ffffff', mech: '#e6ebff', tierra: '#5a5270', tierra2: '#454060', borde: '#1e1a2c', piedra: '#7a7296', cuelga: 'hielo', flor: [] },
  costa: { cielo: '#2a1830', luz: 'rgba(255,196,150,', niebla: 'rgba(255,205,175,', medio: 'rgba(70,40,74,.7)', forma: 'dunas', amb: 'arena', sol: 1,
    top: '#e9cf8f', top2: '#c9a86a', brillo: '#fff4cc', mech: '#d8bd7a', tierra: '#9c7a52', tierra2: '#7a5c3c', borde: '#2e1e12', piedra: '#b8a07a', cuelga: 'arena', flor: ['#ff8fa3', '#7dd3fc'] },
};
function modulo(a, b) { return ((a % b) + b) % b; }
let escVista = null, escAnt = null, escT = 0, nivelVer = 0, vin = null;
const capas = new Map(), _grad = new Map(), _spr = new Map();
function escenaActual() {
  if (pantalla === 'titulo' || pantalla === 'coleccion' || pantalla === 'carga') return ESCENAS[Math.floor(tiempo / 8) % ESCENAS.length];
  if (pantalla === 'zonas') return ESCENAS[zonaSel];
  return zonaRun || zonaDe(oleada);
}
function gradiente(clave, crear) { let gr = _grad.get(clave); if (!gr) { gr = crear(); _grad.set(clave, gr); } return gr; }
// Al cambiar de escena (cada 5 oleadas, o en la portada) se funde una con otra.
function dibujarFondo() {
  const e = escenaActual();
  if (e !== escVista) { escAnt = escVista; escVista = e; escT = escAnt ? 1 : 0; }
  // En la portada y la coleccion el paisaje ocupa toda la pantalla (tambien la franja de botones).
  const ahJuego = AH;
  if (pantalla === 'titulo' || pantalla === 'coleccion' || pantalla === 'zonas') AH = H;
  if (escT > 0 && escAnt) { dibujarEscena(escAnt); g.globalAlpha = 1 - escT; dibujarEscena(e); g.globalAlpha = 1; }
  else dibujarEscena(e);
  AH = ahJuego;
}
function dibujarPlataformas() {
  const e = escVista || escenaActual();
  if (escT > 0 && escAnt) { g.drawImage(capaPlat(escAnt), 0, 0, W, AH); g.globalAlpha = 1 - escT; g.drawImage(capaPlat(e), 0, 0, W, AH); g.globalAlpha = 1; }
  else g.drawImage(capaPlat(e), 0, 0, W, AH);
}
// Capas: cielo + lejos (imagen) + silueta del medio + cerca (imagen) + niebla + ambiente.
// Todo lo de aqui respeta el globalAlpha de fuera (para el fundido entre escenas).
function dibujarEscena(e) {
  const pal = PAL[e] || PAL.selva, f = IMG['f_' + e], c = cercaSuave(e);
  const px = P && pantalla !== 'titulo' ? P.x - W / 2 : Math.sin(tiempo * 0.12) * 80;
  g.fillStyle = pal.cielo; g.fillRect(0, 0, W, AH);
  if (f) {
    const fw = Math.ceil(f.width * AH / f.height), suave = g.imageSmoothingEnabled;
    if (f.width > 900) g.imageSmoothingEnabled = true;   // el pintado se escala suave; el pixel art viejo, no
    for (let x = -Math.round(modulo(tiempo * 2 + px * 0.04, fw)); x < W; x += fw) g.drawImage(f, x, 0, fw, AH);
    g.imageSmoothingEnabled = suave;
  }
  // Oscurecer lo lejano + la luz de arriba: un solo lienzo ya pintado (antes, dos pasadas a pantalla completa).
  g.drawImage(veloFondo(e, pal, 'a', null), 0, 0, W, AH);
  astros(pal, f && f.width > 900);   // con el paisaje pintado, su luna/sol ya viene en la imagen
  silueta(pal.forma, px * 0.1 + tiempo * 4, AH * 0.74, AH * 0.3, pal.medio);
  if (c) {
    const s = (AH * 0.45) / c.height, cw = Math.ceil(c.width * s);
    const yc = AH - c.height * s - 20;
    for (let x = -Math.round(modulo(tiempo * 6 + px * 0.16, cw)); x < W; x += cw) g.drawImage(c, x, yc, cw, c.height * s);
  }
  // Oscuro + franja de niebla sobre la capa cercana + niebla de abajo + el tono final: un solo lienzo
  // (antes eran 4 o 5 pasadas a pantalla completa en cada cuadro, lo que mas cuesta en un celular).
  g.drawImage(veloFondo(e, pal, 'b', c ? AH - c.height * (AH * 0.45) / c.height - 20 : null), 0, 0, W, AH);
  if (!ligero) {
    g.fillStyle = pal.niebla + '.07)';
    for (let i = 0; i < 3; i++) {
      const w = 260 + i * 90, x = modulo(tiempo * (7 + i * 5) + i * 330 - px * 0.05 * (i + 1), W + w) - w;
      g.beginPath(); g.ellipse(x + w / 2, AH * (0.62 + i * 0.1), w / 2, 9 + i * 4, 0, 0, Math.PI * 2); g.fill();
    }
  }
  if (!ligero) ambiente(pal.amb);
}
// Velos fijos del fondo pintados una vez por escena y tamaño (a media resolucion: son degradados suaves).
const _velo = new Map();
function veloFondo(e, pal, cual, yc) {
  const k = e + cual + W + 'x' + AH + (yc == null ? '' : '|' + Math.round(yc));
  let c = _velo.get(k); if (c) return c;
  if (_velo.size > 24) _velo.clear();
  c = document.createElement('canvas'); c.width = Math.ceil(W / 2); c.height = Math.ceil(AH / 2);
  const x = c.getContext('2d'); x.scale(0.5, 0.5);
  const lin = (y0, y1, paradas) => { const gr = x.createLinearGradient(0, y0, 0, y1); for (const [o, col] of paradas) gr.addColorStop(o, col); return gr; };
  if (cual === 'a') {
    if (pal.oscuroLejos) { x.fillStyle = pal.oscuroLejos; x.fillRect(0, 0, W, AH); }
    x.fillStyle = lin(0, AH * 0.7, [[0, pal.luz + '.24)'], [1, pal.luz + '0)']]); x.fillRect(0, 0, W, AH * 0.7);
  } else {
    if (pal.oscuro) { x.fillStyle = pal.oscuro; x.fillRect(0, 0, W, AH); }
    if (yc != null) { x.fillStyle = lin(yc - 14, yc + 34, [[0, pal.niebla + '0)'], [0.45, pal.niebla + '.16)'], [1, pal.niebla + '0)']]); x.fillRect(0, yc - 14, W, 48); }
    x.fillStyle = lin(AH * 0.5, AH, [[0, pal.niebla + '0)'], [1, pal.niebla + '.3)']]); x.fillRect(0, AH * 0.5, W, AH * 0.5);
    x.fillStyle = 'rgba(4,10,8,.14)'; x.fillRect(0, 0, W, AH);
  }
  _velo.set(k, c); return c;
}
// La capa cercana con el borde de arriba difuminado (se hace una vez por escena).
const _cerca = {};
function cercaSuave(e) {
  if (_cerca[e]) return _cerca[e];
  const img = IMG['c_' + e]; if (!img) return null;
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0);
  x.globalCompositeOperation = 'destination-in';
  const gr = x.createLinearGradient(0, 0, 0, img.height * 0.3); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
  x.fillStyle = gr; x.fillRect(0, 0, c.width, c.height);
  return (_cerca[e] = c);
}
function astros(pal, pintado) {
  if (pal.rayos) {
    // Haces de luz entre las hojas / del atardecer.
    for (let i = 0; i < 4; i++) {
      const x = W * (0.12 + i * 0.25) + Math.sin(tiempo * 0.3 + i) * 12, a = 0.045 + 0.03 * Math.sin(tiempo * 0.7 + i * 1.9);
      g.fillStyle = pal.luz + a.toFixed(3) + ')';
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 22, 0); g.lineTo(x + 22 + AH * 0.32, AH * 0.8); g.lineTo(x - 40 + AH * 0.32, AH * 0.8); g.closePath(); g.fill();
    }
  }
  if ((pal.luna || pal.sol) && !pintado) {
    const x = pal.luna ? W * 0.8 : W * 0.2, y = pal.luna ? AH * 0.15 : AH * 0.3, r = pal.luna ? 15 : 22;
    g.fillStyle = gradiente('astro' + (pal.luna ? 1 : 0) + W + AH, () => {
      const gr = g.createRadialGradient(x, y, r * 0.6, x, y, r * 4);
      gr.addColorStop(0, pal.luna ? 'rgba(220,230,255,.35)' : 'rgba(255,200,120,.4)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); return gr;
    });
    g.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
    g.fillStyle = pal.luna ? '#f1efe0' : '#ffd27a'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    g.fillStyle = pal.luna ? '#d6d2bb' : '#ffb85c';
    if (pal.luna) { g.fillRect(x - 6, y - 4, 4, 4); g.fillRect(x + 3, y + 3, 5, 4); g.fillRect(x - 2, y + 7, 3, 3); }
    else for (let i = 0; i < 3; i++) { const dy = 6 + i * 5, hw = Math.sqrt(Math.max(0, r * r - (dy + 2) * (dy + 2))); g.fillRect(x - hw, y + dy, hw * 2, 2); }
  }
}
// Siluetas escalonadas (pixel) de colinas, dunas, cueva, pinos o picos.
function silueta(forma, off, base, amp, color) {
  const o = off + 10000;
  g.fillStyle = color; g.beginPath(); g.moveTo(0, AH);
  for (let x = 0; x <= W + 6; x += 6) {
    const u = x + o; let h;
    if (forma === 'dunas') h = 0.45 + 0.35 * Math.sin(u * 0.006) + 0.15 * Math.sin(u * 0.017 + 2);
    else if (forma === 'picos') { const t1 = Math.abs(modulo(u * 0.004, 2) - 1), t2 = Math.abs(modulo(u * 0.011 + 0.3, 2) - 1); h = 1 - 0.75 * t1 - 0.3 * t2; }
    else if (forma === 'cueva') { const t = Math.abs(modulo(u * 0.018, 2) - 1); h = 0.2 + 0.6 * Math.max(0, 1 - t * 2.2) * (0.6 + 0.4 * Math.sin(u * 0.05)); }
    else {
      h = 0.4 + 0.3 * Math.sin(u * 0.0055) + 0.16 * Math.sin(u * 0.017 + 1);
      const t = Math.abs(modulo(u * 0.045, 2) - 1), pino = forma === 'pinos';
      h += (pino ? 0.3 : 0.12) * Math.max(0, 1 - t * (pino ? 2.4 : 1.4));
    }
    g.lineTo(x, Math.round((base - h * amp) / 2) * 2);
  }
  g.lineTo(W + 6, AH); g.closePath(); g.fill();
  if (forma === 'cueva') {
    g.beginPath(); g.moveTo(0, 0);
    for (let x = 0; x <= W + 6; x += 6) {
      const u = x + o * 0.8, t = Math.abs(modulo(u * 0.022, 2) - 1);
      g.lineTo(x, Math.round((AH * 0.04 + AH * 0.18 * Math.max(0, 1 - t * 2.6) * (0.5 + 0.5 * Math.sin(u * 0.07))) / 2) * 2);
    }
    g.lineTo(W + 6, 0); g.closePath(); g.fill();
  }
}
// Vida del ambiente, sin estado: todo sale del tiempo.
function ambiente(tipo) {
  if (tipo === 'luciernaga' || tipo === 'noche') {
    if (tipo === 'noche') for (let i = 0; i < 40; i++) {
      const x = (i * 97.3) % W, y = (i * 53.7) % (AH * 0.5), t = i % 7 ? 1.5 : 2.5;
      g.fillStyle = 'rgba(230,235,255,' + (0.3 + 0.3 * Math.sin(tiempo * 2 + i * 1.7)).toFixed(2) + ')'; g.fillRect(x, y, t, t);
    }
    for (let i = 0; i < 14; i++) {
      const x = modulo(i * 137.5 + Math.sin(tiempo * 0.5 + i) * 40 + tiempo * 6, W), y = AH * 0.3 + (i * 53) % (AH * 0.55) + Math.sin(tiempo * 1.3 + i * 2) * 14;
      const a = 0.35 + 0.35 * Math.sin(tiempo * 3 + i * 1.3);
      g.fillStyle = 'rgba(217,255,138,' + (a * 0.25).toFixed(2) + ')'; g.fillRect(x - 2, y - 2, 5, 5);
      g.fillStyle = 'rgba(235,255,170,' + a.toFixed(2) + ')'; g.fillRect(x - 0.5, y - 0.5, 2, 2);
    }
  } else if (tipo === 'arena') {
    g.fillStyle = 'rgba(243,217,160,.35)';
    for (let i = 0; i < 26; i++) { const x = modulo(i * 91 + tiempo * (70 + (i % 5) * 25), W + 40) - 20, y = modulo(i * 37.7 + Math.sin(tiempo + i) * 6, AH); g.fillRect(x, y, 4, 1); }
  } else if (tipo === 'cristal') {
    for (let i = 0; i < 18; i++) {
      const x = (i * 71.3) % W, y = AH * 0.15 + (i * 41.9) % (AH * 0.6), a = Math.sin(tiempo * 1.7 + i * 2.3);
      if (a < 0.2) continue;
      g.fillStyle = 'rgba(184,240,255,' + (a * 0.9).toFixed(2) + ')'; g.fillRect(x - 0.5, y - 2.5, 1.5, 6); g.fillRect(x - 2.5, y - 0.5, 6, 1.5);
    }
    g.fillStyle = 'rgba(190,160,255,.5)';
    for (let i = 0; i < 6; i++) g.fillRect((i * 131 + 40) % W, modulo(tiempo * 90 + i * 77, AH), 1.5, 4);
  } else if (tipo === 'nieve') {
    for (let i = 0; i < 34; i++) {
      const v = 18 + (i % 4) * 9, x = modulo(i * 83 + Math.sin(tiempo * 0.8 + i) * 14 - tiempo * 8, W), y = modulo(i * 47 + tiempo * v, AH), t = i % 3 ? 2 : 3;
      g.fillStyle = i % 3 ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.45)'; g.fillRect(x, y, t, t);
    }
  }
}
// Plataformas y suelo: se pintan una vez por escena en un lienzo aparte.
function capaPlat(e) {
  const f = Math.max(1, Math.min(3, Math.ceil(escala * Math.min(2, window.devicePixelRatio || 1))));
  const key = W + 'x' + AH + 'f' + f + 'v' + nivelVer;
  const c0 = capas.get(e);
  if (c0 && c0.key === key) return c0.cv;
  const cvp = document.createElement('canvas'); cvp.width = W * f; cvp.height = AH * f;
  const x = cvp.getContext('2d'); x.scale(f, f);
  const pal = PAL[e] || PAL.selva, r = rng(hashTxt(e) ^ 0x5eed);
  for (const p of plataformas) (p.suelo ? pintarSuelo : pintarLosa)(x, p, pal, r);
  for (const k of capas.keys()) if (k !== escVista && k !== escAnt) capas.delete(k);
  capas.set(e, { key, cv: cvp });
  return cvp;
}
function pintarLosa(x, p, pal, r) {
  const X = p.x, Y = p.y, w = p.w, h = 14;
  x.fillStyle = 'rgba(0,0,0,.24)'; x.fillRect(X + 4, Y + h, w - 6, 4);
  x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(X + 7, Y + h + 4, w - 12, 3);
  x.fillStyle = pal.borde; x.fillRect(X + 1, Y + 1, w - 2, h - 1); x.fillRect(X + 3, Y + h - 1, w - 6, 2);
  x.fillStyle = pal.tierra; x.fillRect(X + 2, Y + 2, w - 4, h - 4);
  x.fillStyle = pal.tierra2; x.fillRect(X + 3, Y + h - 5, w - 6, 3);
  for (let i = X + 5; i < X + w - 8; i += 6 + r() * 9) {
    x.fillStyle = r() < 0.5 ? pal.piedra : pal.tierra2;
    x.fillRect(Math.round(i), Y + 6 + Math.round(r() * 4), 3 + Math.round(r() * 3), 2);
  }
  x.fillStyle = pal.top2; x.fillRect(X, Y, w, 5);
  x.fillStyle = pal.top; x.fillRect(X, Y, w, 3);
  x.fillStyle = pal.brillo; x.fillRect(X + 2, Y, w - 4, 1);
  x.fillStyle = pal.top2; for (let i = X + 2; i < X + w - 3; i += 3) if (r() < 0.45) x.fillRect(i, Y + 5, 2, 1 + Math.round(r() * 2));
  x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(X, Y + 3, 2, h - 5); x.fillRect(X + w - 2, Y + 3, 2, h - 5);
  mechones(x, X + 3, X + w - 3, Y, pal, r, 3);
  colgantes(x, X + 4, X + w - 4, Y + h, pal, r);
}
function pintarSuelo(x, p, pal, r) {
  const Y = p.y, alto = AH - Y;
  x.fillStyle = pal.tierra; x.fillRect(0, Y, W, alto);
  x.fillStyle = pal.tierra2; x.fillRect(0, Y + 14, W, alto - 14);
  for (let i = 0; i < W / 9; i++) {
    const sx = Math.round(r() * W), sy = Y + 9 + Math.round(r() * (alto - 11)), sw = 2 + Math.round(r() * 4);
    x.fillStyle = r() < 0.6 ? pal.piedra : pal.borde; x.fillRect(sx, sy, sw, 2);
    if (sw > 4) { x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(sx, sy, sw - 1, 1); }
  }
  x.fillStyle = pal.top2; x.fillRect(0, Y, W, 7);
  x.fillStyle = pal.top; x.fillRect(0, Y, W, 4);
  x.fillStyle = pal.brillo; x.fillRect(0, Y, W, 1);
  x.fillStyle = pal.top2; for (let i = 0; i < W; i += 3) if (r() < 0.5) x.fillRect(i, Y + 7, 2, 1 + Math.round(r() * 2));
  mechones(x, 0, W, Y, pal, r, 4);
  // Florecitas, piedritas o cristales segun la escena.
  for (let i = 0; i < pal.flor.length * 6; i++) {
    const fx = Math.round(r() * W), c = pal.flor[i % pal.flor.length];
    x.fillStyle = pal.top2; x.fillRect(fx, Y - 3, 1, 3);
    x.fillStyle = c; x.fillRect(fx - 1, Y - 5, 3, 2); x.fillRect(fx, Y - 6, 1, 1);
  }
}
function mechones(x, x0, x1, Y, pal, r, alto) {
  for (let i = x0; i < x1; i += 3 + r() * 7) {
    const hh = 1 + Math.round(r() * alto), xi = Math.round(i);
    x.fillStyle = r() < 0.5 ? pal.mech : pal.top; x.fillRect(xi, Y - hh, 1, hh);
    if (r() < 0.5) x.fillRect(xi + 1, Y - hh + 1, 1, hh - 1);
  }
}
function colgantes(x, x0, x1, Y, pal, r) {
  for (let i = x0; i < x1; i += 6 + r() * 12) {
    const xi = Math.round(i), largo = 3 + Math.round(r() * 10);
    if (pal.cuelga === 'raiz') {
      x.fillStyle = r() < 0.5 ? pal.top2 : pal.tierra2; x.fillRect(xi, Y, 1, largo);
      if (largo > 7) { x.fillStyle = pal.top; x.fillRect(xi + 1, Y + largo - 3, 2, 1); x.fillRect(xi - 1, Y + largo - 6, 1, 1); }
    } else if (pal.cuelga === 'hielo') {
      x.fillStyle = '#dfe8ff'; x.fillRect(xi, Y, 3, 2); x.fillRect(xi + 1, Y + 2, 1, Math.round(largo * 0.6));
      x.fillStyle = '#ffffff'; x.fillRect(xi, Y, 1, 2);
    } else if (pal.cuelga === 'cristal') {
      if (r() < 0.5) continue;
      x.fillStyle = '#7df9ff'; x.fillRect(xi, Y, 2, 3); x.fillRect(xi, Y + 3, 1, 2);
      x.fillStyle = '#d8fdff'; x.fillRect(xi, Y, 1, 1);
    } else {
      x.fillStyle = pal.top2; x.fillRect(xi, Y, 1, 1); if (r() < 0.4) x.fillRect(xi, Y + 3, 1, 1);
    }
  }
}
// Vineta suave alrededor (un solo drawImage).
function vineta(alto) {
  const k = W + 'x' + AH;
  if (!vin || vin.k !== k) {
    const c = document.createElement('canvas'); c.width = 160; c.height = Math.max(40, Math.round(160 * AH / W));
    const x = c.getContext('2d');
    const gr = x.createRadialGradient(c.width / 2, c.height / 2, Math.min(c.width, c.height) * 0.38, c.width / 2, c.height / 2, Math.hypot(c.width, c.height) / 2);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.42)');
    x.fillStyle = gr; x.fillRect(0, 0, c.width, c.height);
    vin = { k, c };
  }
  g.imageSmoothingEnabled = true; g.drawImage(vin.c, 0, 0, W, alto || AH); g.imageSmoothingEnabled = false;
}
// Iconos (potenciadores, red del HUD, corazones) pintados una vez en un lienzo chico.
function sprite(clave, tam, pintar) {
  let c = _spr.get(clave);
  if (!c) { c = document.createElement('canvas'); c.width = c.height = tam * 4; const x = c.getContext('2d'); x.scale(4, 4); x.translate(tam / 2, tam / 2); pintar(x); _spr.set(clave, c); }
  return c;
}
function mallaRed(x, r, color) {
  x.strokeStyle = color; x.lineWidth = 1.2;
  x.beginPath(); x.arc(0, 0, r, 0, Math.PI * 2); x.stroke();
  x.save(); x.beginPath(); x.arc(0, 0, r, 0, Math.PI * 2); x.clip();
  x.beginPath(); for (let i = -r; i <= r; i += r / 2) { x.moveTo(i, -r); x.lineTo(i, r); x.moveTo(-r, i); x.lineTo(r, i); } x.stroke(); x.restore();
}
const ICONOS = {
  red: x => { mallaRed(x, 6, '#f5e6c8'); x.fillStyle = '#8a6a48'; x.fillRect(-1, -8, 2, 2); },
  redx: x => { mallaRed(x, 6.5, '#d8f3ff'); x.fillStyle = '#7dd3fc'; x.fillRect(-7.5, -1, 2, 2); x.fillRect(5.5, -1, 2, 2); },
  iman: x => {
    x.lineWidth = 3.4; x.strokeStyle = '#ef4444'; x.beginPath(); x.arc(0, -1, 4.5, Math.PI, 0, true); x.stroke();
    x.fillStyle = '#ef4444'; x.fillRect(-6.2, -2, 3.4, 3); x.fillRect(2.8, -2, 3.4, 3);
    x.fillStyle = '#e5e7eb'; x.fillRect(-6.2, -5, 3.4, 3); x.fillRect(2.8, -5, 3.4, 3);
  },
  escudo: x => {
    x.fillStyle = '#7dd3fc'; x.strokeStyle = '#ffffff'; x.lineWidth = 1;
    x.beginPath(); x.moveTo(0, -6.5); x.lineTo(5.5, -4.5); x.lineTo(5, 1); x.quadraticCurveTo(3.5, 5, 0, 7); x.quadraticCurveTo(-3.5, 5, -5, 1); x.lineTo(-5.5, -4.5); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#e0f7ff'; x.fillRect(-0.8, -4.5, 1.6, 9); x.fillRect(-3.5, -1.5, 7, 1.6);
  },
  lento: x => {
    x.fillStyle = '#c4b5fd'; x.fillRect(-5, -7, 10, 1.6); x.fillRect(-5, 5.4, 10, 1.6);
    x.strokeStyle = '#e9e4ff'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(-4, -5.4); x.lineTo(4, -5.4); x.lineTo(0, 0); x.lineTo(4, 5.4); x.lineTo(-4, 5.4); x.lineTo(0, 0); x.closePath(); x.stroke();
    x.fillStyle = '#ffd27a'; x.beginPath(); x.moveTo(-2.6, -4.4); x.lineTo(2.6, -4.4); x.lineTo(0, -1.2); x.closePath(); x.fill(); x.fillRect(-2.5, 3.4, 5, 1.8);
  },
};
ICONOS.prisa = x => { x.fillStyle = '#fb923c'; x.beginPath(); x.moveTo(1.5, -7); x.lineTo(-4.5, 1); x.lineTo(-0.5, 1); x.lineTo(-1.5, 7); x.lineTo(4.5, -1.5); x.lineTo(0.5, -1.5); x.closePath(); x.fill(); };
const CORAZON = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
function corazonSpr(lleno) {
  return sprite('cor' + (lleno ? 1 : 0), 9, x => {
    CORAZON.forEach((fila, j) => { for (let i = 0; i < 7; i++) if (fila[i] === '#') { x.fillStyle = '#2a0a12'; x.fillRect(i - 4, j - 4, 1.5, 1.5); } });
    CORAZON.forEach((fila, j) => { for (let i = 0; i < 7; i++) if (fila[i] === '#') { x.fillStyle = lleno ? (j >= 3 ? '#d93a5a' : '#ff4d6d') : '#4a3440'; x.fillRect(i - 3.75, j - 3.75, 1, 1); } });
    if (lleno) { x.fillStyle = '#ffc2cf'; x.fillRect(-2.75, -2.75, 1, 1); }
  });
}
function icono(tipo, x, y, tam) {
  if (!ICONOS[tipo]) { const im = IMG['ar_' + tipo]; if (im) { g.imageSmoothingEnabled = true; g.drawImage(im, x - tam * 0.6, y - tam * 0.6, tam * 1.2, tam * 1.2); g.imageSmoothingEnabled = false; } return; }
  g.imageSmoothingEnabled = true; g.drawImage(sprite('ic_' + tipo, 16, ICONOS[tipo]), x - tam / 2, y - tam / 2, tam, tam); g.imageSmoothingEnabled = false;
}
function dibujarItems() {
  for (const s of estrellas) {
    if (s.vida - s.t < 1.5 && Math.floor(s.t * 12) % 2) continue;
    const giro = Math.abs(Math.cos(s.t * 5)) * 0.7 + 0.3;
    g.save(); g.translate(s.x, s.y - 5); g.scale(giro, 1);
    estrella(0, 0, 6.5, '#7a4a00'); estrella(0, 0, 5, '#ffc93c'); estrella(0, -0.5, 2.5, '#fff6c0');
    g.restore();
  }
  for (const it of items) {
    if (it.vida < 2.5 && Math.floor(it.t * 10) % 2) continue;
    const y = it.y + (it.quieto ? Math.sin(it.t * 4) * 3 : 0), c = it.arma ? ARMAS[it.arma].c : PODERES[it.tipo].c;
    g.fillStyle = 'rgba(8,16,24,.6)'; g.beginPath(); g.arc(it.x, y, 12, 0, Math.PI * 2); g.fill();
    g.strokeStyle = c; g.lineWidth = 2; g.stroke();
    g.globalAlpha = 0.3 + 0.25 * Math.sin(it.t * 6); g.beginPath(); g.arc(it.x, y, 15 + Math.sin(it.t * 6) * 1.5, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
    if (it.arma) { const im = IMG['ar_' + it.arma]; if (im) { g.imageSmoothingEnabled = true; g.drawImage(im, it.x - 11, y - 11, 22, 22); g.imageSmoothingEnabled = false; } }
    else icono(it.tipo, it.x, y, 16);
  }
}
function dibujarOndas() {
  for (const o of ondas) {
    const k = o.t / o.vida;
    g.globalAlpha = 1 - k; g.strokeStyle = o.c; g.lineWidth = 2.5 * (1 - k) + 0.5;
    g.beginPath(); g.ellipse(o.x, o.y, o.r * (0.3 + k), o.r * (0.3 + k) * (o.plana ? 0.35 : 1), 0, 0, Math.PI * 2); g.stroke();
  }
  g.globalAlpha = 1;
}
// La red cae sobre la criatura, la envuelve, se cierra y destella.
function dibujarEnvoltura(e) {
  const m = e.m, k = Math.min(1, e.t / 0.45);
  const cierra = k < 0.3 ? 0 : Math.min(1, (k - 0.3) / 0.4);
  const cx = m.x, cy = m.y - m.h / 2;
  const rx = (m.w * 0.7 + 6) * (1 - cierra * 0.65), ry = (m.h * 0.6 + 6) * (1 - cierra * 0.5) * Math.min(1, 0.35 + k * 3);
  if (k < 0.82) {
    g.globalAlpha = k < 0.7 ? 1 : (0.82 - k) / 0.12;
    g.fillStyle = 'rgba(245,230,200,.14)'; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    for (const fr of [0.33, 0.68]) { g.moveTo(cx + rx * fr, cy); g.ellipse(cx, cy, rx * fr, ry, 0, 0, Math.PI * 2); }
    for (const fy of [-0.5, 0, 0.5]) { const hw = rx * Math.sqrt(1 - fy * fy); g.moveTo(cx - hw, cy + ry * fy); g.lineTo(cx + hw, cy + ry * fy); }
    g.strokeStyle = 'rgba(40,24,10,.7)'; g.lineWidth = 3; g.stroke();
    g.strokeStyle = '#f5e6c8'; g.lineWidth = 1.5; g.stroke();
    if (cierra > 0) { g.fillStyle = '#8a6a48'; g.fillRect(cx - 2, cy - ry - 3, 4, 4); }
    g.globalAlpha = 1;
  }
  if (k > 0.6 && k < 1) {
    const f = (k - 0.6) / 0.4;
    g.globalAlpha = 1 - f;
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx, cy, 4 + f * 16, 0, Math.PI * 2); g.fill();
    estrella(cx, cy, 8 + f * 14, '#fff6b0');
    g.globalAlpha = 1;
  }
}
// Chispa que vuela desde la captura hasta el contador de capturas del HUD.
function dibujarVuelos() {
  for (const v of vuelos) {
    if (v.t < 0) continue;
    const cx = (v.x0 + v.x1) / 2 + 40, cy = Math.min(v.y0, v.y1) - 50;
    for (let j = 4; j >= 0; j--) {
      let t = Math.max(0, Math.min(1, (v.t - j * 0.03) / v.dur)); t = t * t;
      const x = (1 - t) * (1 - t) * v.x0 + 2 * (1 - t) * t * cx + t * t * v.x1, y = (1 - t) * (1 - t) * v.y0 + 2 * (1 - t) * t * cy + t * t * v.y1;
      if (j) { g.globalAlpha = 0.5 - j * 0.09; g.fillStyle = v.c; g.fillRect(x - (5 - j) / 2, y - (5 - j) / 2, 5 - j, 5 - j); }
      else { g.globalAlpha = 1; estrella(x, y, 6, '#ffffff'); estrella(x, y, 4, v.c); }
    }
  }
  g.globalAlpha = 1;
}
function dibujarRoca(b) {
  if (b.recta) {
    g.globalAlpha = 0.35; g.fillStyle = b.c; g.beginPath(); g.arc(b.x - b.vx * 0.04, b.y - b.vy * 0.04, 9, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 1; g.beginPath(); g.arc(b.x, b.y, 8, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(b.x, b.y, 3.5, 0, Math.PI * 2); g.fill();
    return;
  }
  if (b.cae === 'hielo') {
    g.fillStyle = '#5b7fa6'; g.beginPath(); g.moveTo(b.x - 9, b.y - 14); g.lineTo(b.x + 9, b.y - 14); g.lineTo(b.x, b.y + 12); g.closePath(); g.fill();
    g.fillStyle = '#cfe8ff'; g.beginPath(); g.moveTo(b.x - 4, b.y - 12); g.lineTo(b.x + 1, b.y - 12); g.lineTo(b.x - 1, b.y + 4); g.closePath(); g.fill();
    return;
  }
  if (b.cae === 'alma') {
    g.globalAlpha = 0.4; g.fillStyle = '#c084fc'; g.beginPath(); g.ellipse(b.x, b.y - 10, 7, 14, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
    g.fillStyle = '#efe3ff'; g.beginPath(); g.arc(b.x, b.y, 8, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#3b0764'; g.fillRect(b.x - 4, b.y - 2, 3, 3); g.fillRect(b.x + 1, b.y - 2, 3, 3); g.fillRect(b.x - 2, b.y + 3, 4, 2);
    return;
  }
  const r = b.cae ? 1.35 : 1;
  if (r !== 1) { g.save(); g.translate(b.x, b.y); g.scale(r, r); g.translate(-b.x, -b.y); }
  if (b.cae === 'coco') {
    g.fillStyle = '#3a2412'; g.beginPath(); g.arc(b.x, b.y, 8, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#6b4423'; g.beginPath(); g.arc(b.x, b.y, 6.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#2a1608'; g.fillRect(b.x - 3, b.y - 3, 2, 2); g.fillRect(b.x + 1, b.y - 3, 2, 2); g.fillRect(b.x - 1, b.y + 1, 2, 2);
    g.restore(); return;
  }
  dibujarRocaBase(b);
  if (r !== 1) g.restore();
}
function dibujarRocaBase(b) {
  g.fillStyle = '#2a1a10'; g.beginPath(); g.arc(b.x, b.y, 8, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#7a5a3a'; g.beginPath(); g.arc(b.x, b.y, 6.5, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#a07a50'; g.fillRect(b.x - 3, b.y - 4, 3, 3);
  g.fillStyle = '#5a4028'; g.fillRect(b.x + 1, b.y + 1, 3, 2);
}
// v549: monstruos con esqueleto (piernas, brazos y arma articulados). Mismo motor que CLASSIC; si no carga, sigue la malla.
let RIG = null;
import('/mmo/js/rig2d.js?v=567').then(m => { RIG = m; for (const a of m.CON_RIG) m.rigListo(a, '/assets/cazador/rig/' + a + '.webp?v=567'); }).catch(() => {});
const artRig = m => m.mistica ? null : claveFigura(m).slice(3);
function rigDe(m) { const a = RIG && artRig(m); return a && RIG.rigListo(a, '/assets/cazador/rig/' + a + '.webp?v=567') ? a : null; }
const altoFigura = m => m.alto * (m.jefe ? 1.0 : 1.15);
function claveFigura(m) { return m.mistica ? 'ms_' + m.k : 'mn_' + (m.jefe ? (m.arte && IMG['mn_' + m.arte] ? m.arte : 'jefe') : m.k); }
function dibujarMonstruo(m) {
  if (dibujarCriatura(m)) return;
  if (IMG[claveFigura(m)]) { dibujarFigura(m); return; }
  const hoja = HOJAS[m.hoja], img0 = IMG['sh_' + m.hoja];
  if (!img0) return;
  let img = img0;
  if (m.flash > 0) img = tenida('sh_' + m.hoja, '#ffffff', 1);
  else if (m.jefe) img = tenida('sh_' + m.hoja, '#ff9d00', 0.22);
  else if (m.furioso) img = tenida('sh_' + m.hoja, '#ff1133', 0.3);
  const e = m.alto / hoja.ideal, dw = hoja.fw * e, dh = hoja.fh * e;
  const quieto = m.mareo > 0;
  const col = hoja.mov[1] + (quieto ? 0 : Math.floor(m.t * 10) % hoja.mov[2]);
  let sx = 1, sy = 1, alpha = 1, yOff = 0;
  if (m.nace > 0) { const k = 1 - m.nace / 0.35; sx = sy = k; alpha = k; }
  if (m.capt) { const k = m.capt / 0.45; sx = sy = k; yOff = (1 - k) * 18; alpha = k; }
  if (m.muere) { alpha = Math.max(0, m.muere / (m.jefe ? 1.2 : 0.5)); sy = 0.6 + alpha * 0.4; }
  const tiembla = quieto && m.mareo < 1.2 ? (Math.random() - 0.5) * 3 : 0;
  // Sombra
  g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath();
  const ys = m.vuela ? (plataformaDebajo(m.x, m.y) || SUELO()) : m.y;
  g.ellipse(m.x, ys, m.w * 0.5 * sx, 4, 0, 0, Math.PI * 2); g.fill();
  if (m.jefe && !m.muere) {
    const rg = g.createRadialGradient(m.x, m.y - m.h / 2, 5, m.x, m.y - m.h / 2, m.alto * 0.8);
    rg.addColorStop(0, 'rgba(255,216,74,.25)'); rg.addColorStop(1, 'rgba(255,216,74,0)');
    g.fillStyle = rg; g.fillRect(m.x - m.alto, m.y - m.alto * 1.4, m.alto * 2, m.alto * 1.6);
  }
  g.save(); g.globalAlpha = alpha;
  g.translate(m.x + tiembla, m.y + yOff);
  g.scale(((m.f > 0) !== !!hoja.izq ? 1 : -1) * sx, sy);
  if (quieto) g.rotate(Math.sin(m.t * 6) * 0.08);
  g.drawImage(img, col * hoja.fw, hoja.mov[0] * hoja.fh, hoja.fw, hoja.fh, -dw / 2, -dh, dw, dh);
  g.restore();
  // Estrellitas del mareo + anillo de tiempo que le queda.
  if (quieto && !m.capt && !m.muere) {
    const cy = m.y - m.h - 10;
    for (let i = 0; i < 3; i++) {
      const a = m.t * 5 + i * 2.1;
      estrella(m.x + Math.cos(a) * 14, cy + Math.sin(a) * 4, 4, m.mareo < 1.2 && Math.floor(m.t * 8) % 2 ? '#ff8866' : '#ffe27a');
    }
    g.strokeStyle = 'rgba(125,255,168,.8)'; g.lineWidth = 2; g.beginPath();
    g.arc(m.x, m.y - m.h / 2, m.w * 0.55 + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, m.mareo / (m.mareoMax || 4.5))); g.stroke();
  }
  // Barra de vida (jefe arriba de la pantalla; los demas, puntitos).
  if (!m.jefe && !m.muere && !m.capt && !quieto && m.hp < m.hpMax) {
    for (let i = 0; i < m.hpMax - 1; i++) { g.fillStyle = i < m.hp - 1 ? '#ff5566' : 'rgba(0,0,0,.4)'; g.fillRect(m.x - (m.hpMax - 1) * 4 + i * 8, m.y - m.h - 8, 6, 3); }
  }
}
// Extras de las criaturas antes del dibujo normal. Devuelve true si ya la dibujo entera (misticas).
function dibujarCriatura(m) {
  if (m.mistica) { dibujarFigura(m); return true; }
  if (m.rar === 'rara' && !m.muere && !m.capt && !(m.nace > 0)) {
    // Brillo suave detras de las raras, que late.
    const cy = m.y - m.h / 2, r = m.alto * (0.75 + 0.08 * Math.sin(m.t * 4));
    const rg = g.createRadialGradient(m.x, cy, 2, m.x, cy, r);
    rg.addColorStop(0, 'rgba(124,196,255,.32)'); rg.addColorStop(1, 'rgba(124,196,255,0)');
    g.fillStyle = rg; g.fillRect(m.x - r, cy - r, r * 2, r * 2);
    if (Math.floor(m.t * 3 + m.id) % 4 === 0) estrella(m.x + Math.sin(m.t * 2.3 + m.id) * m.w * 0.6, cy - m.h * 0.4 + Math.cos(m.t * 1.7) * 6, 2.5, 'rgba(200,235,255,.9)');
  }
  return false;
}
// ── Animacion por malla: la imagen fija se corta en triangulos que se doblan (patas que dan pasos,
// alas que aletean, colas que ondulan, gelatina). Cada animacion se hornea UNA vez en ANIM_CUADROS
// lienzos pequeños la primera vez que sale ese monstruo (pocos por cuadro, para no trabar).
const ANIM_CUADROS = 8, MALLA_C = 6, MALLA_F = 8, ANIM_MAX = 150;
const MALLA_MON = { serpiente: 'cuello', lagarto: 'repta', piranha: 'nada', dardo: 'nada', arana: 'patitas', cangrejo: 'patitas',
  cristal: 'patitas', pulpo: 'cola', saltarin: 'gelatina', baba: 'gelatina', hongo: 'gelatina', alma: 'cola', fantasma: 'cola' };
const _malla = new Map(); let _mallaCupo = 0, _mallaHasta = 0;
function andaDe(m) {
  const d = TIPOS[m.k] || {};
  return m.mistica ? d.anda : m.jefe ? 'camina' : ANDA_MON[m.k] || (m.vuela ? 'vuela' : d.salta ? 'salta' : d.vel >= 100 ? 'corre' : 'camina');
}
function estiloMalla(m) {
  if (m.jefe) return 'jefe';
  const a = andaDe(m);
  if (!m.mistica && MALLA_MON[m.k]) return MALLA_MON[m.k];
  return a === 'vuela' ? 'alas' : a === 'flota' ? 'cola' : a === 'rebota' ? 'gelatina' : a === 'corre' ? 'corre' : 'camina';
}
// Cuanto se mueve cada punto (u, v de 0 a 1; v=0 arriba) en la fase a (radianes). Devuelve [dx, dy] en fraccion del tamaño.
function deformar(est, u, v, a) {
  const lado = u < 0.5 ? 1 : -1, cl = x => Math.max(0, Math.min(1, x));
  switch (est) {
    case 'camina': case 'corre': case 'jefe': {
      const A = est === 'corre' ? 1.4 : est === 'jefe' ? 0.55 : 1, t = cl((v - 0.6) / 0.4), s = Math.sin(a) * lado, arr = 1 - v;
      return [s * 0.05 * t * A + Math.sin(a - 0.7) * 0.018 * A * arr * arr, -Math.max(0, s) * 0.08 * t * A + (1 - Math.cos(2 * a)) * 0.012 * A * arr];
    }
    // v479: el duende (poses y skins). Piernas que se alternan y levantan el pie, brazos (espada y escudo)
    // que balancean al reves que las piernas, y la cabeza que cabecea con el paso.
    case 'duende': {
      const t = cl((v - 0.74) / 0.26), s = Math.sin(a) * lado, k = cl((0.45 - v) / 0.45);
      const brazo = cl(1 - Math.abs(v - 0.56) / 0.26) * cl((Math.abs(u - 0.5) - 0.12) / 0.28);
      return [s * 0.075 * t - s * 0.025 * brazo + Math.sin(2 * a) * 0.012 * k,
        -Math.max(0, s) * 0.08 * t + s * 0.045 * brazo + (1 - Math.cos(2 * a)) * 0.012 * k];
    }
    // Quieto: respira (el pecho sube), las orejas se mecen y el arma sube y baja un poco.
    case 'respira': {
      const k = cl((0.62 - v) / 0.62), ore = cl((0.55 - v) / 0.3) * cl((Math.abs(u - 0.5) - 0.28) / 0.2);
      const brazo = cl(1 - Math.abs(v - 0.55) / 0.25) * cl((Math.abs(u - 0.5) - 0.15) / 0.25);
      return [ore * Math.sin(a * 2 + lado) * 0.018 * lado, -(0.5 + 0.5 * Math.sin(a)) * 0.022 * k - ore * (0.5 + 0.5 * Math.sin(a * 2 + lado)) * 0.025 - brazo * Math.sin(a - 0.8) * 0.012];
    }
    case 'patitas': { const t = cl((v - 0.45) / 0.55), w = Math.sin(2 * a + u * 14); return [w * 0.025 * t, -Math.max(0, w) * 0.06 * t - Math.sin(2 * a) * 0.01 * (1 - v)]; }
    case 'alas': {
      const w = Math.abs(u - 0.5) * 2, ww = Math.pow(w, 1.6) * cl(1.2 - Math.abs(v - 0.4) * 1.4);
      return [-(u - 0.5) * 0.05 * (1 + Math.cos(a)) * ww, -Math.sin(a) * 0.17 * ww + Math.sin(a) * 0.02 * (1 - w)];
    }
    case 'cola': return [Math.sin(a + v * 5.5) * 0.07 * v * v, -Math.sin(a) * 0.012];
    case 'cuello': { const k = (1 - v) * (1 - v); return [Math.sin(a + (1 - v) * 3.5) * 0.07 * k, Math.cos(a) * 0.015 * k]; }
    case 'gelatina': return [(u - 0.5) * 0.12 * Math.sin(a) + Math.sin(a - 1.2) * 0.035 * (1 - v) * (1 - v), (1 - v) * 0.07 * Math.sin(a)];
    case 'repta': { const t = cl((v - 0.55) / 0.45), w = Math.sin(2 * a + u * 10); return [w * 0.02 * t, Math.sin(a - u * 7) * 0.035 - Math.max(0, w) * 0.05 * t]; }
    case 'nada': { const tw = Math.pow(cl((u - 0.45) / 0.55), 1.5); return [-Math.abs(Math.sin(a)) * 0.025 * tw, Math.sin(a) * 0.11 * tw + Math.sin(a + 1.5) * 0.01]; }
  }
  return [0, 0];
}
// Dibuja el triangulo de la imagen (s0,s1,s2) en (d0,d1,d2): recorte un poco agrandado (sin rendijas) + transformacion afin.
function triMalla(x, img, p0, p1, p2) {
  const den = p0.sx * (p1.sy - p2.sy) + p1.sx * (p2.sy - p0.sy) + p2.sx * (p0.sy - p1.sy);
  if (!den) return;
  const cx = (p0.dx + p1.dx + p2.dx) / 3, cy = (p0.dy + p1.dy + p2.dy) / 3;
  x.save(); x.beginPath();
  for (const p of [p0, p1, p2]) { const vx = p.dx - cx, vy = p.dy - cy, l = Math.hypot(vx, vy) || 1; x.lineTo(p.dx + vx / l * 0.8, p.dy + vy / l * 0.8); }
  x.closePath(); x.clip();
  x.transform(
    (p0.dx * (p1.sy - p2.sy) + p1.dx * (p2.sy - p0.sy) + p2.dx * (p0.sy - p1.sy)) / den,
    (p0.dy * (p1.sy - p2.sy) + p1.dy * (p2.sy - p0.sy) + p2.dy * (p0.sy - p1.sy)) / den,
    (p0.dx * (p2.sx - p1.sx) + p1.dx * (p0.sx - p2.sx) + p2.dx * (p1.sx - p0.sx)) / den,
    (p0.dy * (p2.sx - p1.sx) + p1.dy * (p0.sx - p2.sx) + p2.dy * (p1.sx - p0.sx)) / den,
    (p0.dx * (p1.sx * p2.sy - p2.sx * p1.sy) + p1.dx * (p2.sx * p0.sy - p0.sx * p2.sy) + p2.dx * (p0.sx * p1.sy - p1.sx * p0.sy)) / den,
    (p0.dy * (p1.sx * p2.sy - p2.sx * p1.sy) + p1.dy * (p2.sx * p0.sy - p0.sx * p2.sy) + p2.dy * (p0.sx * p1.sy - p1.sx * p0.sy)) / den);
  x.drawImage(img, 0, 0); x.restore();
}
function hornearMalla(img, est, fase) {
  const e = Math.min(1, ANIM_MAX / Math.max(img.width, img.height)), w = Math.round(img.width * e), h = Math.round(img.height * e);
  const px = Math.round(w * 0.22), py = Math.round(h * 0.18), a = fase * Math.PI * 2;
  const c = document.createElement('canvas'); c.width = w + px * 2; c.height = h + py * 2;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = true;
  const pts = [];
  for (let r = 0; r <= MALLA_F; r++) {
    const fila = [];
    for (let q = 0; q <= MALLA_C; q++) {
      const u = q / MALLA_C, v = r / MALLA_F, d = deformar(est, u, v, a);
      fila.push({ sx: u * img.width, sy: v * img.height, dx: px + (u + d[0]) * w, dy: py + (v + d[1]) * h });
    }
    pts.push(fila);
  }
  for (let r = 0; r < MALLA_F; r++) for (let q = 0; q < MALLA_C; q++) {
    const a0 = pts[r][q], b0 = pts[r][q + 1], c0 = pts[r + 1][q + 1], d0 = pts[r + 1][q];
    triMalla(x, img, a0, b0, c0); triMalla(x, img, a0, c0, d0);
  }
  c.mw = w; c.mh = h; c.px = px; c.py = py;
  return c;
}
// Cuadro i de la animacion (null si aun no esta horneado y este cuadro ya no hay cupo).
function cuadroMalla(img, clave, est, i) {
  const k = clave + '|' + est; let arr = _malla.get(k);
  if (!arr) { arr = new Array(ANIM_CUADROS); _malla.set(k, arr); }
  if (arr[i]) return arr[i];
  // Tope por TIEMPO (no por cantidad): en un celular lento un horneado cuesta varios ms.
  if (_mallaCupo <= 0 || performance.now() > _mallaHasta) return null;
  _mallaCupo--; arr[i] = hornearMalla(img, est, i / ANIM_CUADROS); return arr[i];
}
// Horneado previo en ratos libres (portada, entre oleadas, pausa): los monstruos de las proximas oleadas,
// de los que salen antes a los que salen despues, ya llegan con su animacion lista.
let _previa = null;
function hornearPrevio() {
  if (!_previa) {
    _previa = [];
    const tipos = CON_IMAGEN.filter(k => TIPOS[k] || k === 'jefe').sort((a, b) => ((TIPOS[a] || {}).desde || 99) - ((TIPOS[b] || {}).desde || 99));
    for (const k of tipos) { const m = k === 'jefe' ? { k: 'goblin', jefe: 1 } : { k, vuela: (TIPOS[k] || {}).vuela }; for (let i = 0; i < ANIM_CUADROS; i++) _previa.push([m, i]); }
  }
  while (_previa.length && performance.now() < _mallaHasta) {
    const [m, i] = _previa[0], img = IMG[claveFigura(m)];
    if (img) { _mallaCupo = 1; cuadroMalla(img, claveFigura(m), estiloMalla(m), i); }
    _previa.shift();
  }
}
// Copia teñida de un cuadro ya horneado (chico: un drawImage y un fillRect), en cache por cuadro.
const _tinteCuadro = new WeakMap();
function tenirCuadro(c, color, fuerza) {
  let m = _tinteCuadro.get(c); if (!m) { m = {}; _tinteCuadro.set(c, m); }
  const k = color + fuerza; if (m[k]) return m[k];
  const t = document.createElement('canvas'); t.width = c.width; t.height = c.height;
  const x = t.getContext('2d'); x.drawImage(c, 0, 0);
  x.globalCompositeOperation = 'source-atop'; x.globalAlpha = fuerza; x.fillStyle = color; x.fillRect(0, 0, t.width, t.height);
  t.mw = c.mw; t.mh = c.mh; t.px = c.px; t.py = c.py;
  return (m[k] = t);
}
// Fase de la animacion (va con la distancia recorrida: las patas no patinan) y reacciones con tiempo.
function animarFigura(m, dt) {
  const est = estiloMalla(m), vel = Math.abs(m.vx), alto = m.alto || 40, quieto = m.mareo > 0;
  let r;
  switch (est) {
    case 'alas': r = Math.max(1.6, 3.4 - alto / 30); break;
    case 'cola': case 'cuello': r = 0.8; break;
    case 'gelatina': r = 1.5; break;
    case 'nada': r = 2.4; break;
    case 'patitas': r = vel > 10 ? 0.5 + vel / (alto * 0.7) : 0; break;
    case 'repta': r = vel > 10 ? 0.4 + vel / (alto * 1.4) : 0.3; break;
    default: r = vel > 15 ? vel / (alto * (est === 'jefe' ? 1.2 : 0.9)) : 0;
  }
  if (quieto || m.muere || m.capt) r *= est === 'alas' || est === 'cola' ? 0.25 : 0;
  m.fase = (m.fase || 0) + r * dt;
  // Quieto: termina el paso hasta la posicion neutra (fase 0 o 0,5) en vez de congelarse con una pata arriba.
  if (!r) { const f = m.fase % 0.5; if (f > 0.01) m.fase += Math.min(0.5 - f, dt * 2); }
  if (m.fx === undefined) m.fx = m.f;
  m.fx += (m.f - m.fx) * Math.min(1, dt * 22);          // al darse vuelta gira en vez de voltearse de golpe
  const aire = !m.vuela && m.suelo === null;
  const ar = rigDe(m);
  if (ar) {
    // Lanza el golpe cuando tiene al duende delante y cerca (solo se ve: el daño sigue siendo por contacto).
    m.atkR = m.atkR === undefined ? -1 : m.atkR >= 0 ? m.atkR + dt / 0.5 : -1;
    m.atkE = Math.max(0, (m.atkE || 0) - dt);
    if (m.atkR >= 1) { m.atkR = -1; m.atkE = 0.9; }
    const dx = P ? P.x - m.x : 0;   // en el desfile del título no hay duende
    if (P && m.atkR < 0 && !m.atkE && !quieto && !aire && !P.muerto && dx * m.f > 0 && Math.abs(dx) < alto * 1.25 + 14 && Math.abs(P.y - m.y) < alto) m.atkR = 0;
    m._cmr = RIG.moverRig(m._rg || (m._rg = {}), ar, { vel: m.vx, alto: altoFigura(m), dt, t: m.t || 0, parado: quieto || m.muere || m.capt, aire, atk: m.atkR, id: m.id || 0 });
  } else m._cmr = null;
  if (m.enAire && !aire && m.vyA > 200) m.aterr = 0.2;   // aterrizaje: se aplasta
  m.enAire = aire; m.vyA = m.vy; m.aterr = Math.max(0, (m.aterr || 0) - dt);
}
// Imagen fija animada por codigo (malla + rebote, respiracion, inclinacion, flotar): misticas (con aura) y monstruos con arte nuevo.
function dibujarFigura(m) {
  const d = TIPOS[m.k] || {}, clave = claveFigura(m), img0 = IMG[clave], mist = !!m.mistica;
  if (!img0) return;
  const col = mist ? RAREZA_M[d.r].color : null;
  let img = img0;
  if (m.flash > 0) img = tenida(clave, '#ffffff', 0.85) || img0;
  else if (m.furioso) img = tenida(clave, '#ff1133', 0.3) || img0;
  else if (m.jefe) img = tenida(clave, '#ff9d00', 0.12) || img0;
  const quieto = m.mareo > 0, movil = !quieto && !m.muere && !m.capt;
  let sx = 1, sy = 1, alpha = 1, yOff = 0, rot = 0;
  if (m.nace > 0) { const k = 1 - m.nace / 0.35; sx = sy = k; alpha = k; }
  if (m.capt) { const k = m.capt / 0.45; sx = sy = k; yOff = (1 - k) * 18; alpha = k; }
  if (m.muere) { const k = Math.max(0, m.muere / (m.jefe ? 1.2 : 0.5)); alpha = k; if (m.huyo) { yOff = -(1 - k) * 30; sx = sy = 1 + (1 - k) * 0.3; } else sy = 0.6 + k * 0.4; }
  if (m.trans) alpha *= 0.35;
  // A punto de irse: parpadea.
  if (mist && movil && m.queda < 3 && Math.floor(m.t * 8) % 2) alpha *= 0.55;
  const cr = m._cmr;   // cuadro del esqueleto: ya trae pasos, respiracion y golpe
  const resp = cr ? 1 : 1 + Math.sin(m.t * 3.2 + (m.id || 0)) * 0.035;   // respiracion
  sx *= 2 - resp; sy *= resp;
  const anda = andaDe(m), est = estiloMalla(m), fa = (m.fase || 0) * Math.PI * 2;
  const mueve = Math.abs(m.vx) > 15;
  if (movil) {
    if (m.vuela || anda === 'flota') {
      // Vuela: sube con cada aletazo y se inclina hacia donde va.
      yOff += cr ? 0 : (est === 'alas' ? Math.sin(fa) * 3 : Math.sin(m.t * 3 + (m.id || 0)) * 4) - (anda === 'flota' && !m.vuela ? 6 : 0);
      rot = Math.max(-0.25, Math.min(0.25, m.vx / 500)) * (cr ? 0.4 : 1);   // con esqueleto ya se inclina solo
    } else if (!cr && mueve && (anda === 'corre' || anda === 'camina' || anda === 'salta')) {
      yOff -= Math.abs(Math.sin(fa)) * (anda === 'corre' ? 4 : 2.5);   // el cuerpo sube en cada paso
      rot = Math.sin(fa) * 0.025 + Math.sign(m.vx) * Math.min(0.1, Math.abs(m.vx) / 1200);   // se inclina hacia donde va
    } else if (!cr && anda === 'rebota' && m.suelo !== null) { const s2 = Math.abs(Math.sin(fa)); yOff -= s2 * 4; }
    if (!m.vuela && m.suelo === null) { const k = Math.min(1, Math.abs(m.vy) / 500); if (m.vy < 0) { sy *= 1 + 0.12 * k; sx *= 1 - 0.08 * k; } else { sy *= 1 + 0.05 * k; sx *= 1 - 0.03 * k; } }
    // Se agacha justo antes de saltar
    if (d.salta && m.suelo && m.saltoT < 0.18) { const k = 1 - m.saltoT / 0.18; sy *= 1 - 0.16 * k; sx *= 1 + 0.12 * k; }
  }
  if (m.aterr > 0) { const k = m.aterr / 0.2; sy *= 1 - 0.22 * k; sx *= 1 + 0.18 * k; }
  // Golpe: se echa para atras y se aplasta un instante.
  if (m.flash > 0 && !m.muere) { const k = m.flash / 0.12; rot -= (m.f > 0 ? 1 : -1) * 0.28 * k; sx *= 1 + 0.12 * k; sy *= 1 - 0.1 * k; }
  // Medidas: las misticas son cuadradas (96x96 con margen); el arte nuevo viene recortado al ras.
  let dw, dh;
  if (mist) dw = dh = m.alto * 1.12;
  else {
    dh = m.alto * (m.jefe ? 1.0 : 1.15); dw = dh * img0.width / img0.height;
    const tope = m.w * 2.4; if (dw > tope) { dh *= tope / dw; dw = tope; }
  }
  // Sombra
  g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath();
  const ys = m.vuela ? (plataformaDebajo(m.x, m.y) || SUELO()) : m.y;
  g.ellipse(m.x, ys, m.w * 0.5 * Math.abs(sx), 4, 0, 0, Math.PI * 2); g.fill();
  if (m.jefe && !m.muere) {
    const rg = g.createRadialGradient(m.x, m.y - m.h / 2, 5, m.x, m.y - m.h / 2, m.alto * 0.8);
    rg.addColorStop(0, 'rgba(255,216,74,.25)'); rg.addColorStop(1, 'rgba(255,216,74,0)');
    g.fillStyle = rg; g.fillRect(m.x - m.alto, m.y - m.alto * 1.4, m.alto * 2, m.alto * 1.6);
  }
  g.save(); g.globalAlpha = alpha;
  if (mist) {
    // Aura del color de su rareza + anillo de runas girando
    const cy = m.y + yOff - dh * 0.45, ra = dh * (0.85 + 0.1 * Math.sin(m.t * 4));
    const rg = g.createRadialGradient(m.x, cy, 3, m.x, cy, ra);
    rg.addColorStop(0, col + '88'); rg.addColorStop(0.55, col + '30'); rg.addColorStop(1, col + '00');
    g.fillStyle = rg; g.fillRect(m.x - ra, cy - ra, ra * 2, ra * 2);
    g.strokeStyle = col + 'aa'; g.lineWidth = 1.5; g.setLineDash([3, 5]); g.lineDashOffset = -m.t * 20;
    g.beginPath(); g.ellipse(m.x, m.y - 2, m.w * 0.75, 5, 0, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
  }
  const tiembla = quieto && m.mareo < 1.2 ? (Math.random() - 0.5) * 3 : 0;
  g.translate(m.x + tiembla, m.y + yOff);
  const fx = m.fx === undefined ? (m.f > 0 ? 1 : -1) : m.fx, giro = Math.sign(fx || 1) * (0.4 + 0.6 * Math.abs(fx));
  const mira = (cr ? 1 : mist ? d.mira || 1 : MIRA_MON[m.jefe ? m.arte : m.k] || 1) * giro;
  g.rotate(rot + (quieto ? Math.sin(m.t * 6) * 0.1 : 0));
  g.scale(mira * sx, sy);
  g.imageSmoothingEnabled = true;
  // Cuadro de la malla (con el mismo tinte que la imagen); si aun no esta horneado, la imagen tal cual.
  const ci = Math.floor((((m.fase || 0) % 1) + 1) % 1 * ANIM_CUADROS) % ANIM_CUADROS;
  // Con tinte (golpe, furia, jefe) se tiñe el cuadro ya horneado de la imagen normal: antes se horneaban
  // otros 8 cuadros por tinte (96 triangulos cada uno) justo al pegarle a un monstruo nuevo y el juego se trababa.
  if (cr) {
    const k = altoFigura(m) / cr.mh;
    const c = m.flash > 0 ? RIG.tintarRig(cr, '#ffffff', 0.85) : m.furioso ? RIG.tintarRig(cr, '#ff1133', 0.3) : m.jefe ? RIG.tintarRig(cr, '#ff9d00', 0.12) : cr;
    if (movil && !ligero && Math.abs(m.vx) > 240) {
      const a0 = g.globalAlpha;
      for (let j = 2; j >= 1; j--) { g.globalAlpha = a0 * (j === 1 ? 0.22 : 0.1); g.drawImage(c, -cr.ox * k - (m.vx * 0.022 * j) / (mira * sx || 1), -cr.oy * k, cr.width * k, cr.height * k); }
      g.globalAlpha = a0;
    }
    g.drawImage(c, -cr.ox * k, -cr.oy * k, cr.width * k, cr.height * k);
  }
  const base = cr ? null : cuadroMalla(img0, clave, est, ci);
  const cm = base && img !== img0 ? tenirCuadro(base, m.flash > 0 ? '#ffffff' : m.furioso ? '#ff1133' : '#ff9d00', m.flash > 0 ? 0.85 : m.furioso ? 0.3 : 0.12) : base;
  if (cm) {
    const k = dw / cm.mw;
    // v466: los rapidos (embestidas, dardos, asesinos) dejan dos siluetas detras: se lee la velocidad.
    if (movil && !ligero && Math.abs(m.vx) > 240) {
      const a0 = g.globalAlpha, esc = mira * sx || 1;
      for (let j = 2; j >= 1; j--) { g.globalAlpha = a0 * (j === 1 ? 0.22 : 0.1); g.drawImage(cm, -dw / 2 - cm.px * k - (m.vx * 0.022 * j) / esc, -dh - cm.py * k, cm.width * k, cm.height * k); }
      g.globalAlpha = a0;
    }
    g.drawImage(cm, -dw / 2 - cm.px * k, -dh - cm.py * k, cm.width * k, cm.height * k);
    // v466: mezcla con el cuadro siguiente segun lo que falta para llegar a el: las patas y alas se mueven
    // continuas en vez de a 8 saltos por ciclo. Solo si ese cuadro ya esta horneado (no hornea por esto).
    const fr = ((((m.fase || 0) % 1) + 1) % 1) * ANIM_CUADROS % 1;
    if (!ligero && img === img0 && fr > 0.08 && movil) {
      const arr = _malla.get(clave + '|' + est), sig = arr && arr[(ci + 1) % ANIM_CUADROS];
      if (sig) { const k2 = dw / sig.mw; const a0 = g.globalAlpha; g.globalAlpha = a0 * fr; g.drawImage(sig, -dw / 2 - sig.px * k2, -dh - sig.py * k2, sig.width * k2, sig.height * k2); g.globalAlpha = a0; }
    }
  }
  else if (!cr) g.drawImage(img, -dw / 2, -dh, dw, dh);
  g.imageSmoothingEnabled = false;
  g.restore();
  // Estrellitas de mareo + anillo del tiempo que le queda.
  if (quieto && !m.capt && !m.muere) {
    const ey = m.y - m.h - 12;
    for (let i = 0; i < 3; i++) { const a = m.t * 5 + i * 2.1; estrella(m.x + Math.cos(a) * 15, ey + Math.sin(a) * 4, 4, m.mareo < 1.2 && Math.floor(m.t * 8) % 2 ? '#ff8866' : '#ffe27a'); }
    g.strokeStyle = 'rgba(125,255,168,.85)'; g.lineWidth = 2; g.beginPath();
    g.arc(m.x, m.y - m.h / 2, m.w * 0.55 + 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, m.mareo / (mist ? MISTICA_MAREO : m.mareoMax || 4.5))); g.stroke();
  }
  if (!m.jefe && movil && m.hp < m.hpMax) {
    for (let i = 0; i < m.hpMax - 1; i++) { g.fillStyle = i < m.hp - 1 ? col || '#ff5566' : 'rgba(0,0,0,.4)'; g.fillRect(m.x - (m.hpMax - 1) * 4 + i * 8, m.y - m.h - 10, 6, 3); }
  }
}
function plataformaDebajo(x, y) {
  let mejor = null;
  for (const p of plataformas) if (x >= p.x && x <= p.x + p.w && p.y >= y && (mejor === null || p.y < mejor)) mejor = p.y;
  return mejor;
}
function estrella(x, y, r, color) {
  g.fillStyle = color; g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  g.closePath(); g.fill();
}
function frameDuende() {
  if (P.muerto) return ANIM.muere[Math.min(2, Math.max(0, Math.floor((1.4 - P.muerto) / 0.2)))];
  if (P.atk > 0) return ANIM.ataca[Math.min(4, Math.floor((1 - P.atk / 0.24) * 5))];
  if (P.herido > 0) return ANIM.herido[Math.floor(tiempo * 12) % 3];
  if (P.dash > 0) return ANIM.camina[2];
  const corre = Math.abs(P.vx) > 20 || !P.suelo, lista = corre ? ANIM.camina : ANIM.reposo;
  return lista[Math.floor(tiempo * (corre ? 12 : 7)) % lista.length];
}
// Poses del arte nuevo: { k: pose, rot, dy }. null si no cargaron (se usa la hoja vieja).
function poseDuende() {
  if (!IMG.po_quieto) return null;
  if (P.muerto) { const k = Math.min(1, (1.4 - P.muerto) / 0.5); return { k: 'herido', rot: -k * 1.35, dy: 0, al: Math.min(1, P.muerto / 0.6) }; }
  if (P.atk > 0) { const k = 1 - P.atk / 0.24; return { k: 'ataca', rot: (k - 0.5) * 0.25, dy: 0 }; }
  if (P.redCd > 0.47) return { k: 'red', rot: 0.06, dy: 0 };
  if (P.herido > 0) return { k: 'herido', rot: Math.sin(tiempo * 40) * 0.06, dy: 0 };
  if (P.dash > 0) return { k: 'corre', rot: 0.22, dy: 0 };
  if (!P.suelo) return { k: 'corre', rot: P.vy < 0 ? 0.08 : -0.05, dy: 0 };
  if (Math.abs(P.vx) > 20) { const fa = tiempo * 15; return { k: 'corre', rot: 0.08 + Math.sin(fa) * 0.06, dy: -Math.abs(Math.sin(fa)) * 3 }; }
  return { k: 'quieto', rot: Math.sin(tiempo * 2.2) * 0.02, dy: 0, resp: 1 + Math.sin(tiempo * 3) * 0.025 };
}
const POSE_ALTO = 50 / 182;   // quieto.webp mide 182 px: el duende queda de ~50 px; todas las poses con la misma escala
// v479: cuadro de malla del duende (piernas y brazos articulados) para correr y respirar. null = dibujo fijo.
function cuadroDuende(img, clave, k) {
  if (!clave || (k !== 'corre' && k !== 'quieto') || (ligero && k !== 'corre')) return null;
  const a = k === 'corre' ? tiempo * 15 : tiempo * 2.4, n = ANIM_CUADROS;
  const i = ((Math.floor(a / (Math.PI * 2) * n) % n) + n) % n;
  return cuadroMalla(img, clave, k === 'corre' ? 'duende' : 'respira', i);
}
function dibujaCuadro(img, fr, dw, dh) {
  if (fr) { const k = dw / fr.mw; g.drawImage(fr, -dw / 2 - fr.px * k, -dh - fr.py * k, fr.width * k, fr.height * k); }
  else g.drawImage(img, -dw / 2, -dh, dw, dh);
}
function pintaPose(img, po, x, y, f, sx, sy, clave) {
  const r = po.resp || 1, dw = img.width * POSE_ALTO, dh = img.height * POSE_ALTO;
  const fr = cuadroDuende(img, clave, po.k);
  g.save(); g.translate(x, y + 2 + po.dy);
  // El dibujo mira a la izquierda: se voltea al ir a la derecha. La inclinacion va hacia donde corre.
  g.rotate(po.rot * f); g.scale((f > 0 ? -1 : 1) * sx * (fr ? 1 : 2 - r), sy * (fr ? 1 : r));
  g.imageSmoothingEnabled = true; dibujaCuadro(img, fr, dw, dh); g.imageSmoothingEnabled = false;
  g.restore();
}
function pintaDuende(img, idx, x, y, f, sx, sy) {
  const alto = 40 / ANIM.pie, ancho = alto * ANIM.cw / ANIM.ch;
  g.save(); g.translate(x, y + 1); g.scale(f < 0 ? -sx : sx, sy);
  g.drawImage(img, idx * ANIM.cw, 0, ANIM.cw, ANIM.ch, -ancho / 2, -alto, ancho, alto);
  g.restore();
}
// Skin de la tienda: un dibujo de frente (mira a la derecha) que se mueve con las mismas poses (inclinacion,
// rebote, respiracion). Algo mas alto que el duende normal por los cuernos del casco.
const SKIN_ALTO = 58 / 200;
function pintaSkin(img, po, x, y, f, sx, sy, clave) {
  const r = po.resp || 1, dw = img.width * SKIN_ALTO, dh = img.height * SKIN_ALTO;
  const extra = po.k === 'ataca' ? 0.12 : po.k === 'red' ? -0.1 : po.k === 'herido' ? -0.08 : 0;
  const fr = cuadroDuende(img, clave, po.k);
  g.save(); g.translate(x, y + 2 + po.dy);
  g.rotate((po.rot + extra) * f); g.scale((f > 0 ? 1 : -1) * sx * (fr ? 1 : 2 - r), sy * (fr ? 1 : r));
  g.imageSmoothingEnabled = true; dibujaCuadro(img, fr, dw, dh); g.imageSmoothingEnabled = false;
  g.restore();
}
function dibujarDuende() {
  const img = IMG.duende; if (!img || !P) return;
  const sk = bon.skin && IMG['sk_' + bon.skin] ? 'sk_' + bon.skin : '';
  // Estela del dash / doble salto
  for (const fa of fantasmas) {
    const ti = sk && fa.po ? tenida(sk, fa.c, 1) : fa.po ? tenida('po_' + fa.po.k, fa.c, 1) : tenida('duende', fa.c, 1); if (!ti) break;
    g.globalAlpha = 0.45 * (1 - fa.t / fa.vida);
    if (sk && fa.po) pintaSkin(ti, fa.po, fa.x, fa.y, fa.f, 1, 1); else if (fa.po) pintaPose(ti, fa.po, fa.x, fa.y, fa.f, 1, 1); else pintaDuende(ti, fa.idx, fa.x, fa.y, fa.f, 1, 1);
  }
  g.globalAlpha = 1;
  const idx = frameDuende(), po = poseDuende();
  // v466: la inclinacion y el rebote siguen a la pose con suavidad (antes saltaban de golpe al pasar de quieto
  // a correr o a golpear) y al cambiar de pose la anterior se funde unos 90 ms en vez de cortar.
  const tD = performance.now(), dtD = Math.min(0.05, (tD - (P._tD || tD)) / 1000); P._tD = tD;
  if (po && !P.muerto) {
    const kk = 1 - Math.exp(-dtD * (po.k === 'ataca' ? 45 : 20));
    P._rot = P._rot === undefined ? po.rot : P._rot + (po.rot - P._rot) * kk;
    P._dy = P._dy === undefined ? po.dy : P._dy + (po.dy - P._dy) * Math.min(1, kk * 1.6);
    po.rot = P._rot; po.dy = P._dy;
  }
  if (po) { if (P._k !== po.k) { P._kAnt = P._k; P._k = po.k; P._kT = 0; } else P._kT = (P._kT || 0) + dtD; }
  // Sombra: se achica y aclara cuanto mas alto salta.
  const ys = plataformaDebajo(P.x, P.y - 1) || P.y, alt = Math.min(1, Math.max(0, ys - P.y) / 160);
  g.fillStyle = 'rgba(0,0,0,' + (0.32 * (1 - alt * 0.6)).toFixed(2) + ')';
  g.beginPath(); g.ellipse(P.x, ys, 11 * (1 - alt * 0.4), 3.5, 0, 0, Math.PI * 2); g.fill();
  // Squash & stretch
  let sx = 1, sy = 1;
  if (P.esc > 0) { sx = 1 - 0.16 * P.esc; sy = 1 + 0.2 * P.esc; } else if (P.esc < 0) { sx = 1 - 0.3 * P.esc; sy = 1 + 0.24 * P.esc; }
  if (P.dash > 0) { sx *= 1.12; sy *= 0.92; }
  if (po && sk) { g.globalAlpha = po.al == null ? 1 : po.al; pintaSkin(IMG[sk], po, P.x, P.y, P.f, sx, sy, sk); g.globalAlpha = 1; }
  else if (po) {
    const al = po.al == null ? 1 : po.al;
    g.globalAlpha = al; pintaPose(IMG['po_' + po.k], po, P.x, P.y, P.f, sx, sy, 'po_' + po.k);
    const viejo = P._kAnt && IMG['po_' + P._kAnt];
    if (viejo && P._kT < 0.09 && !ligero) { g.globalAlpha = al * (1 - P._kT / 0.09) * 0.85; pintaPose(viejo, po, P.x, P.y, P.f, sx, sy); }
    g.globalAlpha = 1;
  }
  else pintaDuende(img, idx, P.x, P.y, P.f, sx, sy);
  // Invulnerable: brillo que late en vez de desaparecer.
  if ((P.inv > 0 || P.esquiva > 0) && !P.muerto) {
    const col = P.esquiva > 0 ? '#bdf3ff' : '#ffffff', ti = po && sk ? tenida(sk, col, 1) : po ? tenida('po_' + po.k, col, 1) : tenida('duende', col, 1);
    if (ti) { g.globalAlpha = 0.1 + 0.25 * (0.5 + 0.5 * Math.sin(tiempo * 26)); if (po && sk) pintaSkin(ti, po, P.x, P.y, P.f, sx, sy); else if (po) pintaPose(ti, po, P.x, P.y, P.f, sx, sy); else pintaDuende(ti, idx, P.x, P.y, P.f, sx, sy); g.globalAlpha = 1; }
  }
  // Burbuja del escudo
  if (poder.escudo > 0 && !P.muerto && !(poder.escudo < 3 && Math.floor(tiempo * 8) % 2)) {
    const r = 25 + Math.sin(tiempo * 5) * 1.5;
    g.fillStyle = 'rgba(165,243,252,.09)'; g.beginPath(); g.arc(P.x, P.y - 20, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(165,243,252,.75)'; g.lineWidth = 1.5; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(P.x, P.y - 20, r - 4, -2.4, -1.6); g.stroke();
  }
  // Tajo del golpe: media luna blanca con filo dorado que barre de arriba abajo.
  if (P.atk > 0.03 && !P.muerto) {
    const k = 1 - (P.atk - 0.03) / 0.21, al = Math.max(0, 1 - k * 0.85);
    const a0 = -1.7 + k * 1.1, a1 = a0 + 2.0;
    g.save(); g.translate(P.x + P.f * 12, P.y - 22); g.scale(P.f, 1);
    g.fillStyle = 'rgba(255,255,255,' + (0.85 * al).toFixed(2) + ')';
    g.beginPath(); g.arc(0, 0, 34, a0, a1); g.arc(8, 0, 24, a1, a0, true); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,226,122,' + (0.8 * al).toFixed(2) + ')';
    g.beginPath(); g.arc(0, 0, 34, a0 + 0.25, a1 - 0.15); g.arc(3, 0, 31, a1 - 0.15, a0 + 0.25, true); g.closePath(); g.fill();
    g.restore();
  }
}
// La red sale plegada y se abre en el aire; una cuerda la une a la mano.
function dibujarRed(r) {
  const k = Math.min(1, r.t / 0.12), an = r.ancho || 1, rad = (4 + 9 * k) * an;
  if (P && r.t < 0.28) {
    g.strokeStyle = 'rgba(245,230,200,' + (0.55 * (1 - r.t / 0.28)).toFixed(2) + ')'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(P.x + P.f * 10, P.y - 26); g.quadraticCurveTo((P.x + r.x) / 2, Math.max(P.y - 26, r.y) + 12, r.x, r.y); g.stroke();
  }
  g.save(); g.translate(r.x, r.y); g.rotate(r.gira * 0.35); g.scale(1, 0.5 + 0.5 * k);
  g.fillStyle = an > 1 ? 'rgba(125,211,252,.16)' : 'rgba(245,230,200,.12)'; g.beginPath(); g.arc(0, 0, rad, 0, Math.PI * 2); g.fill();
  g.strokeStyle = an > 1 ? '#d8f3ff' : '#f5e6c8'; g.lineWidth = 1.4;
  g.beginPath();
  for (let i = 0; i <= 8; i++) { const a = i * Math.PI / 4; i ? g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad) : g.moveTo(rad, 0); }
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; g.moveTo(Math.cos(a) * rad, Math.sin(a) * rad); g.lineTo(-Math.cos(a) * rad, -Math.sin(a) * rad); }
  g.moveTo(rad * 0.5, 0); g.arc(0, 0, rad * 0.5, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = '#8a6a48';
  for (let i = 0; i < 8; i += 2) { const a = i * Math.PI / 4; g.fillRect(Math.cos(a) * rad - 1.5, Math.sin(a) * rad - 1.5, 3, 3); }
  g.restore();
}
function letra(txt, x, y, tam, color, alin, borde) {
  g.font = '900 ' + tam + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  g.textAlign = alin || 'center'; g.textBaseline = 'middle';
  g.lineJoin = 'round'; g.lineWidth = Math.max(3, tam / 5); g.strokeStyle = borde || '#0b130e';
  g.strokeText(txt, x, y); g.fillStyle = color; g.fillText(txt, x, y);
}
function corazon(x, y, lleno, late) {
  const t = 19 * (late || 1);
  g.drawImage(corazonSpr(lleno), x - t / 2, y - t / 2, t, t);
}
// Texto que se achica si no cabe en el ancho dado.
function letraAjustada(txt, x, y, tam, color, maxW, alin) {
  g.font = '900 ' + tam + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const w = g.measureText(txt).width;
  letra(txt, x, y, w > maxW ? Math.max(7, Math.floor(tam * maxW / w)) : tam, color, alin);
}
function dibujarHUD() {
  const s = 1 + bump.pts * 0.15;
  g.save(); g.translate(12, 20); g.scale(s, s); letra(String(puntos), 0, 0, 18, '#ffffff', 'left'); g.restore();
  for (let i = 0; i < Math.max(3, P.vidas); i++) {
    const late = i === P.vidas - 1 && P.vidas === 1 ? 1 + 0.14 * Math.max(0, Math.sin(tiempo * 9)) : 1;
    corazon(21 + i * 21, 44, i < P.vidas, late);
  }
  // Arma en la mano (munición) y el poder del héroe cargándose.
  let hx = 21 + Math.max(3, P.vidas) * 21 + 6;
  if (P.arma) {
    const im = IMG['ar_' + P.arma.k];
    g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.arc(hx, 44, 11, 0, Math.PI * 2); g.fill();
    if (im) { g.imageSmoothingEnabled = true; g.drawImage(im, hx - 10, 34, 20, 20); g.imageSmoothingEnabled = false; }
    letra('x' + P.arma.n, hx + 13, 45, 11, ARMAS[P.arma.k].c, 'left'); hx += 42;
  }
  if (bon.h && bon.h.hab && bon.h.cada) {
    const fr = 1 - Math.max(0, P.habT) / bon.h.cada, set = cuenta && tienda && tienda.sets ? tienda.sets.find(x => x.id === bon.skin) : null, c = (set && set.c) || '#ffe27a';
    g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.arc(hx, 44, 9, 0, Math.PI * 2); g.fill();
    g.strokeStyle = c; g.lineWidth = 2.5; g.beginPath(); g.arc(hx, 44, 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, fr)); g.stroke();
    if (fr >= 1 || P.habT <= 0.5) { g.fillStyle = c; g.beginPath(); g.arc(hx, 44, 3, 0, Math.PI * 2); g.fill(); }
  }
  // Capturas de esta partida (ahi llegan las chispas).
  const hc = hudCap(), sc = 1 + bump.cap * 0.4;
  g.save(); g.translate(hc.x, hc.y); g.scale(sc, sc); icono('red', 0, 0, 17); g.restore();
  letra('x' + (stats ? stats.cap : 0), hc.x + 12, hc.y + 1, 12, bump.cap > 0 ? '#7dffa8' : '#d8ffe6', 'left');
  letra(L.oleada + ' ' + oleada, W / 2, 18, 13, '#ffe27a');
  if (cadena > 1) {
    const cs = 14 + cadena * 1.5 + (cadenaT > 5.7 ? (cadenaT - 5.7) * 14 : 0), bw = 74;
    letra('COMBO x' + cadena, W / 2, 39, cs, cadena >= 4 ? '#ffe27a' : '#7dffa8');
    g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(W / 2 - bw / 2 - 1, 51, bw + 2, 5);
    g.fillStyle = cadenaT < 1.5 && Math.floor(tiempo * 8) % 2 ? '#ff8a6a' : cadena >= 4 ? '#ffe27a' : '#7dffa8';
    g.fillRect(W / 2 - bw / 2, 52, bw * Math.max(0, cadenaT / 6), 3);
  }
  const jefe = mons.find(m => m.jefe && !m.muere);
  if (jefe) {
    const bw = Math.min(260, W * 0.6), y = cadena > 1 ? 66 : 48, k = Math.max(0, jefe.hp / jefe.hpMax);
    letra(jefe.nombre ? jefe.nombre.toUpperCase() : L.jefeNombre, W / 2, y, 10, '#ffd0a0');
    g.fillStyle = '#1a0d08'; g.fillRect(W / 2 - bw / 2 - 2, y + 7, bw + 4, 10);
    g.fillStyle = '#5a1a12'; g.fillRect(W / 2 - bw / 2, y + 9, bw, 6);
    g.fillStyle = jefe.flash > 0 ? '#ffffff' : '#ffd84a'; g.fillRect(W / 2 - bw / 2, y + 9, bw * k, 6);
    g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(W / 2 - bw / 2, y + 9, bw * k, 2);
  }
  // Potenciadores activos, con anillo del tiempo que queda.
  let x = W - 56;
  for (const k of HUD_PODERES) {
    if (!(poder[k] > 0)) continue;
    const fr = Math.min(1, poder[k] / PODERES[k].dur);
    g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.arc(x, 22, 13, 0, Math.PI * 2); g.fill();
    g.strokeStyle = PODERES[k].c; g.lineWidth = 2.5; g.beginPath(); g.arc(x, 22, 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fr); g.stroke();
    if (!(poder[k] < 2.5 && Math.floor(tiempo * 8) % 2)) icono(k, x, 22, 16);
    x -= 32;
  }
}
function dibujarControles() {
  if (vertical) {
    g.fillStyle = '#0d1f16'; g.fillRect(0, AH, W, CTRL);
    g.fillStyle = '#1f3d2b'; g.fillRect(0, AH, W, 2); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, AH + 2, W, 3);
  }
  if (verTactil) dibujarJoy();
  const CD = { red: 0.65, golpe: 0.3, dash: 0.55 };
  for (const b of botonesTactiles) {
    if (!verTactil && b.id !== 'pausa') continue;
    const activo = boton[b.id];
    const listo = b.id === 'red' ? P.redCd <= 0 : b.id === 'golpe' ? P.atkCd <= 0 : b.id === 'dash' ? P.dashCd <= 0 && !(P.dashAire && !P.suelo) : true;
    const resta = b.id === 'red' ? P.redCd / CD.red : b.id === 'golpe' ? P.atkCd / CD.golpe : b.id === 'dash' ? P.dashCd / CD.dash : 0;
    if (listo && !b.listo) b.pop = 1;          // se recargo: destello
    b.listo = listo;
    b.pulso = Math.max(0, b.pulso - 0.12); b.pop = Math.max(0, b.pop - 0.06);
    // Transparencia: en horizontal casi invisibles; aun mas si algo del juego pasa por detras.
    let a = vertical ? 0.85 : 0.34;
    if (!vertical && b.id !== 'pausa') {
      const tapa = o => o && Math.abs(o.x - b.x) < b.r + 18 && o.y > b.y - b.r - 40 && o.y - 40 < b.y + b.r;
      if (tapa(P) || mons.some(m => !m.muere && tapa(m))) a = 0.16;
    }
    if (b.id === 'pausa') a = 0.6;
    if (activo || b.pulso > 0) a = Math.max(a, 0.9);
    const s = activo ? 0.88 : 1 + 0.12 * b.pop;      // se encoge al apretar
    const r = b.r * s;
    g.globalAlpha = a;
    if (activo) { g.fillStyle = 'rgba(125,255,168,.28)'; g.beginPath(); g.arc(b.x, b.y, r + 7, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.arc(b.x, b.y + 2, r, 0, Math.PI * 2); g.fill();
    g.fillStyle = activo ? 'rgba(125,255,168,.55)' : b.id === 'red' ? 'rgba(255,226,122,.2)' : b.id === 'dash' ? 'rgba(125,211,252,.18)' : 'rgba(255,255,255,.12)';
    g.beginPath(); g.arc(b.x, b.y, r, 0, Math.PI * 2); g.fill();
    const borde = b.id === 'red' ? '255,226,122' : b.id === 'dash' ? '125,211,252' : '255,255,255';
    g.strokeStyle = 'rgba(' + borde + ',' + (activo ? 1 : 0.6) + ')'; g.lineWidth = 2; g.stroke();
    // Recarga: la parte que falta se ve oscura y gira como un reloj.
    if (!listo && resta > 0) {
      const a0 = -Math.PI / 2, a1 = a0 + Math.PI * 2 * Math.min(1, resta);
      g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.moveTo(b.x, b.y); g.arc(b.x, b.y, r, a0, a1); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(' + borde + ',.95)'; g.lineWidth = 3; g.beginPath(); g.arc(b.x, b.y, r - 1.5, a1, a0 + Math.PI * 2); g.stroke();
    } else if (!listo) { g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(b.x, b.y, r, 0, Math.PI * 2); g.fill(); }
    if (b.pop > 0) { g.strokeStyle = 'rgba(' + borde + ',' + b.pop.toFixed(2) + ')'; g.lineWidth = 2; g.beginPath(); g.arc(b.x, b.y, r + 4 + (1 - b.pop) * 10, 0, Math.PI * 2); g.stroke(); }
    if (b.id === 'red' && poder.redx > 0) { g.strokeStyle = '#7dd3fc'; g.lineWidth = 2; g.beginPath(); g.arc(b.x, b.y, r + 4, 0, Math.PI * 2); g.stroke(); }
    const tam = (b.id === 'dash' ? 18 : b.id === 'pausa' ? 11 : 10) * s;
    letra(b.txt, b.x, b.y + 1, tam, '#ffffff');
    g.globalAlpha = 1;
  }
}
// Joystick: en reposo es un circulo tenue con ◀ ▶; con el dedo aparece debajo y la perilla lo sigue.
function dibujarJoy() {
  const usa = joy.id !== null;
  let a = usa ? 0.75 : vertical ? 0.55 : 0.22;
  if (!usa && !vertical && P && Math.abs(P.x - joy.bx) < JOY_R + 20 && P.y > joy.by - JOY_R - 40) a = 0.1;
  g.globalAlpha = a;
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(joy.bx, joy.by, JOY_R, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.stroke();
  const dir = boton.izq ? -1 : boton.der ? 1 : 0;
  letra('◀', joy.bx - JOY_R + 11, joy.by + 1, 12, dir < 0 ? '#7dffa8' : '#ffffff');
  letra('▶', joy.bx + JOY_R - 11, joy.by + 1, 12, dir > 0 ? '#7dffa8' : '#ffffff');
  letra('▼', joy.bx, joy.by + JOY_R - 9, 9, boton.baja ? '#7dffa8' : 'rgba(255,255,255,.7)');
  g.fillStyle = usa ? 'rgba(125,255,168,.6)' : 'rgba(255,255,255,.28)';
  g.beginPath(); g.arc(joy.kx, joy.ky, 15, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; g.stroke();
  g.globalAlpha = 1;
}
function cercano(filtro) {
  let mejor = null, dm = 1e9;
  for (const m of mons) if (filtro(m)) { const d = Math.abs(m.x - P.x) + Math.abs(m.y - P.y); if (d < dm) { dm = d; mejor = m; } }
  return mejor;
}
// Tutorial dentro de la partida: un mensaje corto, una flecha y el boton que toca.
function dibujarTuto() {
  if (!tuto || !P || P.muerto) return;
  let txt = '', obj = null, bot = null;
  if (tuto.paso === 1) { txt = verTactil ? L.tGolpeT : L.tGolpeK; bot = 'golpe'; obj = cercano(m => !m.muere && !m.capt && !(m.nace > 0) && !m.jefe); }
  else if (tuto.paso === 2) { txt = verTactil ? L.tRedT : L.tRedK; bot = 'red'; obj = cercano(m => m.mareo > 0 && !m.capt && !m.muere); }
  else if (tuto.paso === 3) txt = L.tBien;
  else { txt = verTactil ? L.tDashT : L.tDashK; bot = 'dash'; }
  const y = AH * (vertical ? 0.15 : 0.22);
  g.font = '900 12px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const w = Math.min(W - 16, g.measureText(txt).width + 26);
  g.fillStyle = 'rgba(8,20,14,.8)'; g.beginPath(); g.roundRect ? g.roundRect(W / 2 - w / 2, y - 14, w, 28, 14) : g.rect(W / 2 - w / 2, y - 14, w, 28); g.fill();
  g.strokeStyle = 'rgba(125,255,168,' + (0.5 + 0.4 * Math.sin(tiempo * 5)).toFixed(2) + ')'; g.lineWidth = 2; g.stroke();
  letraAjustada(txt, W / 2, y + 1, 12, '#ffffff', w - 18);
  if (obj) {
    const ax = obj.x, ay = obj.y - obj.h - 26 + Math.sin(tiempo * 8) * 4;
    g.fillStyle = '#ffe27a'; g.strokeStyle = '#3a1d00'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(ax - 8, ay - 9); g.lineTo(ax + 8, ay - 9); g.lineTo(ax, ay); g.closePath(); g.stroke(); g.fill();
  }
  if (bot && verTactil) {
    const b = botonesTactiles.find(b => b.id === bot);
    if (b) { const k = (tiempo * 1.4) % 1; g.strokeStyle = 'rgba(255,226,122,' + (1 - k).toFixed(2) + ')'; g.lineWidth = 3; g.beginPath(); g.arc(b.x, b.y, b.r + 4 + k * 14, 0, Math.PI * 2); g.stroke(); }
  }
}
// Franja de peligro cuando llega el jefe.
function dibujarAvisoJefe() {
  if (avisoJefe <= 0) return;
  const k = Math.max(0, Math.min(1, avisoJefe / 0.3, (2.6 - avisoJefe) / 0.3)), y = AH * 0.38, h = 46 * k;
  g.fillStyle = 'rgba(70,0,12,.62)'; g.fillRect(0, y - h / 2, W, h);
  for (const yb of [y - h / 2 - 6, y + h / 2]) {
    g.fillStyle = '#ffcc33'; g.fillRect(0, yb, W, 6 * k);
    g.fillStyle = '#1a0a0a';
    const off = (tiempo * 50) % 20;
    for (let x = -20 + off; x < W + 20; x += 20) { g.beginPath(); g.moveTo(x, yb); g.lineTo(x + 8, yb); g.lineTo(x + 2, yb + 6 * k); g.lineTo(x - 6, yb + 6 * k); g.closePath(); g.fill(); }
  }
  g.globalAlpha = k;
  const s = 1 + 0.06 * Math.sin(tiempo * 10);
  g.save(); g.translate(W / 2, y + 1); g.scale(s * k, s * k); letra(L.jefe, 0, 0, 26, '#ffe27a', 'center', '#3a0008'); g.restore();
  const zj = ZONA_JEFE[zonaRun];
  letra('⚠ ' + (zj ? zj[L === T.es ? 'es' : 'en'].toUpperCase() : L.aviso) + ' ⚠', W / 2, y + h / 2 + 20, 12, Math.floor(tiempo * 6) % 2 ? '#ff5577' : '#ffd0d8');
  g.globalAlpha = 1;
  // Bordes rojos que laten
  g.fillStyle = 'rgba(255,20,60,' + (0.16 * k * (0.5 + 0.5 * Math.sin(tiempo * 12))).toFixed(3) + ')';
  g.fillRect(0, 0, W, 6); g.fillRect(0, AH - 6, W, 6); g.fillRect(0, 0, 6, AH); g.fillRect(W - 6, 0, 6, AH);
}
function capaTitulo() {
  return vertical ? { t: H * 0.11, base: H * 0.33, spr: 64, ayuda: H * 0.33 + 50, jugar: H * 0.56, col: H * 0.56 + 58 }
    : { t: 50, base: 142, spr: 48, ayuda: 184, jugar: 240, col: 292 };
}
function botonUI(id, txt, cx, y, w, h, accion, principal, chico) {
  const b = { id, txt, x: cx - w / 2, y, w, h, accion, principal, chico };
  botones.push(b);
  return b;
}
// Iconos pintados de los botones (los mismos del 2D y el 3D, assets/items/iconos/). Sin la imagen, solo texto.
const ICONO_BT = { col: 'hud_criaturas', rk: 'ic_trofeo', ins: 'ic_medalla', tienda: 'ic_cofre', pase: 'hud3_pase', cuenta: 'hud_cuenta', menu: 'hud_inicio', zon: 'ic_mapa' };
for (const k of new Set(Object.values(ICONO_BT))) cargar('bt_' + k, A + 'items/iconos/' + k + '.png');
function pintarBotones() {
  for (const b of botones) {
    if (b.oculto) continue;
    const r = Math.min(10, b.h / 2), caja = (x, y, w, h) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
    if (b.principal) { g.fillStyle = 'rgba(125,255,168,' + (0.12 + 0.1 * Math.sin(tiempo * 4)).toFixed(2) + ')'; caja(b.x - 4, b.y - 4, b.w + 8, b.h + 8); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,.35)'; caja(b.x, b.y + 3, b.w, b.h); g.fill();
    g.fillStyle = b.oro ? '#c9921a' : b.principal ? '#2fbf71' : 'rgba(24,44,34,.88)'; caja(b.x, b.y, b.w, b.h); g.fill();
    g.fillStyle = b.principal ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.06)'; caja(b.x + 2, b.y + 2, b.w - 4, b.h * 0.42); g.fill();
    g.strokeStyle = b.principal ? '#b9ffd5' : 'rgba(255,255,255,.35)'; g.lineWidth = 2; caja(b.x, b.y, b.w, b.h); g.stroke();
    const tam = b.chico ? 11 : b.principal ? 18 : 14, ic = IMG['bt_' + (ICONO_BT[b.id] || '')];
    if (ic && b.h >= 24) {   // icono pintado a la izquierda del texto, el conjunto centrado
      g.font = '900 ' + tam + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
      const s = Math.round(b.h * (b.principal ? .62 : .7)), tw = g.measureText(b.txt).width, x0 = b.x + (b.w - (s + 5 + tw)) / 2;
      g.drawImage(ic, Math.round(x0), Math.round(b.y + (b.h - s) / 2), s, s);
      letra(b.txt, x0 + s + 5, b.y + b.h / 2 + 1, tam, '#ffffff', 'left');
    } else letra(b.txt, b.x + b.w / 2, b.y + b.h / 2 + 1, tam, '#ffffff');
  }
}
function armarBotones() {
  botones = [];
  const cx = W / 2, bw = Math.min(220, W - 60);
  if (pantalla === 'titulo') {
    const c = capaTitulo();
    botonUI('jugar', L.jugar, cx, c.jugar, bw, 46, abrirZonas, true);
    const irCol = () => { pantalla = 'coleccion'; armarBotones(); };
    if (nube()) {
      // Coleccion, ranking e insignias en una fila.
      const w3 = Math.min(128, (W - 24) / 3 - 6);
      botonUI('col', L.coleccion, cx - w3 - 6, c.col, w3, 36, irCol, false, true);
      botonUI('rk', tn('ranking'), cx, c.col, w3, 36, abrirRanking, false, true);
      botonUI('ins', tn('insignias'), cx + w3 + 6, c.col, w3, 36, () => { pantalla = 'insignias'; armarBotones(); }, false, true);
      // Debajo del boton de sonido (a su izquierda tapaba el logo en pantallas 4:3 y en vertical).
      // Tienda: arriba a la izquierda en horizontal; en vertical, bajo la fila (arriba tapaba el logo).
      const bt = vertical ? botonUI('tienda', tt('tienda'), cx, c.col + (nube().invitado ? 84 : 46), Math.min(bw, W - 40), 30, abrirTienda, false, true)
        : botonUI('tienda', tt('tienda'), 8 + 62, SDK.yt ? 6 : 36, 124, 24, abrirTienda, false, true);
      bt.oro = true;
      // Pase de temporada: al lado de la tienda (en vertical, la tienda y el pase comparten la fila).
      if (vertical) { bt.w = (bt.w - 6) / 2; const bp = botonUI('pase', tp('pase') + (paseListos(paseC) ? ' (' + paseListos(paseC) + ')' : ''), 0, bt.y, bt.w, bt.h, abrirPase, false, true); bp.x = bt.x + bt.w + 6; bp.oro = true; }
      else { const bp = botonUI('pase', tp('pase') + (paseListos(paseC) ? ' (' + paseListos(paseC) + ')' : ''), 8 + 62, (SDK.yt ? 6 : 36) + 30, 124, 24, abrirPase, false, true); bp.oro = true; }
      if (nube().invitado) { if (vertical) botonUI('cuenta', tn('guardar'), cx, c.col + 46, Math.min(bw, W - 40), 30, abrirCuenta, false, true); else botonUI('cuenta', tn('guardar'), W - 8 - 62, SDK.yt ? 6 : 36, 124, 24, abrirCuenta, false, true); }
    } else botonUI('col', L.coleccion, cx, c.col, bw, 38, irCol);
    if (!SDK.yt) botonUI('son', L.sonido + ': ' + (sonido ? L.si : L.no), W - 56, 6, 96, 24, () => {
      sonido = !sonido; try { localStorage.setItem('dq_caz_son', sonido ? '1' : '0'); } catch (e) {}
      if (!sonido && ac) ac.suspend().catch(() => {}); armarBotones();
    }, false, true);
  } else if (pantalla === 'fin') {
    const y0 = H * (vertical ? 0.66 : 0.6);
    botonUI('otra', L.otra, cx, y0, bw, 44, empezar, true);
    { const w2 = bw / 2 - 4; botonUI('menu', L.menu, cx - w2 / 2 - 4, y0 + 54, w2, 36, irTitulo); botonUI('zon', tz('zona'), cx + w2 / 2 + 4, y0 + 54, w2, 36, abrirZonas); }
    if (nube()) {
      const w2 = bw / 2 - 4;
      botonUI('comp', tn('compartir'), cx - w2 / 2 - 4, y0 + 98, w2, 32, compartirRecord, false, true);
      if (nube().invitado) botonUI('cuenta', tn('guardar'), cx + w2 / 2 + 4, y0 + 98, w2, 32, abrirCuenta, false, true);
      else botonUI('mmo', tn('mmoC'), cx + w2 / 2 + 4, y0 + 98, w2, 32, () => { location.href = '/?utm_source=cazador'; }, false, true);
    } else if (!SDK.yt) botonUI('mmo', L.mmo + ' →', cx, y0 + 98, bw, 32, () => { location.href = '/?utm_source=cazador'; });
  } else if (pantalla === 'coleccion') {
    const c = capaColeccion();
    colPag = Math.min(colPag, c.pags - 1);
    botonUI('volver', L.volver, cx, H - 60, Math.min(bw, W - 150), 40, irTitulo, true);
    if (c.pags > 1) {
      botonUI('ant', '◀', 38, H - 60, 56, 40, () => { colPag = (colPag + c.pags - 1) % c.pags; armarBotones(); });
      botonUI('sig', '▶', W - 38, H - 60, 56, 40, () => { colPag = (colPag + 1) % c.pags; armarBotones(); });
    }
    botones.w0 = W; botones.h0 = H;
  } else if (pantalla === 'zonas') {
    botonesZonas();
  } else if (pantalla === 'tienda') {
    botonesTienda();
  } else if (pantalla === 'pase') {
    botonesPase();
  } else if (pantalla === 'ranking') {
    botonUI('volver', L.volver, cx, H - 60, Math.min(bw, W - 40), 40, irTitulo, true);
    const w2 = Math.min(150, W / 2 - 20);
    botonUI('sem', tn('semana'), cx - w2 / 2 - 4, 56, w2, 28, () => { rkTab = 'sem'; armarBotones(); }, rkTab === 'sem', true);
    botonUI('his', tn('siempre'), cx + w2 / 2 + 4, 56, w2, 28, () => { rkTab = 'his'; armarBotones(); }, rkTab === 'his', true);
    botones.w0 = W; botones.h0 = H;
  } else if (pantalla === 'insignias') {
    botonUI('volver', L.volver, cx, H - 60, Math.min(bw, W - 40), 40, irTitulo, true);
    if (nube() && nube().invitado) botonUI('cuenta', tn('guardar'), cx, H - 108, Math.min(bw, W - 40), 32, abrirCuenta, false, true);
    botones.w0 = W; botones.h0 = H;
  } else if (pausado) {
    botonUI('seguir', L.seguir, cx, H * 0.48, bw, 44, () => { ponerPausa(false); botones = []; }, true);
    botonUI('menu', L.menu, cx, H * 0.48 + 54, bw, 36, () => { pausado = false; irTitulo(); });
  }
}
// ── Compañero de caza (v461) ──
function objetivoCompa(filtro) {
  let mejor = null, dm = 1e9;
  for (const m of mons) { if (m.muere || m.capt || m.nace > 0 || !filtro(m)) continue; const d = Math.abs(m.x - compa.x) + Math.abs(m.y - compa.y) * 0.5; if (d < dm && d < 420) { dm = d; mejor = m; } }
  return mejor;
}
function actualizarCompa(dt) {
  const c = compa; c.t += dt; c.flash = Math.max(0, c.flash - dt);
  if (P.muerto) return;
  if (c.va) {
    // Va hacia su objetivo y, al llegar, usa su poder.
    const m = c.va.m; c.va.t += dt;
    const tx = m.x, ty = m.y - (c.vuela ? m.h * 0.6 : 0), k = Math.min(1, dt * 9);
    c.x += (tx - c.x) * k; c.y += (ty - c.y) * k; c.f = tx > c.x ? 1 : -1; c.vx = (tx - c.x) * 6;
    if ((Math.abs(tx - c.x) < 18 && Math.abs(ty - c.y) < 30) || c.va.t > 0.9 || m.muere || m.capt) {
      if (!m.muere && !m.capt) {
        if (c.poder === 'aturde' && !m.jefe && !(m.mareo > 0)) {
          m.mareo = m.mareoMax = duracionMareo() * (0.8 + c.nv * 0.08); m.vx = 0; SFX.mareo();
          texto(m.x, m.y - m.h - 8, '★', '#ffe27a', 16, 0.6); for (let i = 0; i < 10; i++) chispas(m.x, m.y - m.h / 2, '#c4b5fd', 1);
        } else if (c.poder !== 'aturde' && !(m.mareo > 0)) {
          herirMonstruo(m); if (c.nv >= 4 && !m.jefe && m.hp > 1 && !(m.mareo > 0)) herirMonstruo(m);
        }
      }
      c.va = null; c.cd = c.cdMax;
    }
    animarFigura(c, dt);
    return;
  }
  // Sigue al duende: un poco detras, volando a su hombro o andando por el suelo.
  const tx = P.x - P.f * 42, ty = c.vuela ? P.y - 62 + Math.sin(c.t * 3) * 6 : P.y;
  const k = Math.min(1, dt * (c.vuela ? 5 : 7));
  const ax = c.x; c.x += (tx - c.x) * k; c.vx = (c.x - ax) / Math.max(dt, 1e-3);
  c.y += (ty - c.y) * Math.min(1, dt * (c.vuela ? 5 : 10));
  if (Math.abs(c.vx) > 10) c.f = c.vx > 0 ? 1 : -1; else c.f = P.f;
  animarFigura(c, dt);
  c.cd -= dt;
  if (c.cd > 0) return;
  if (c.poder === 'escudo') {
    if (!P.escC) { P.escC = 1; texto(c.x, c.y - c.alto - 6, tz('escudo'), '#9fe8ff', 11, 1); for (let i = 0; i < 12; i++) chispas(P.x, P.y - 30, '#9fe8ff', 1); }
    c.cd = c.cdMax; return;
  }
  const m = objetivoCompa(m => c.poder === 'aturde' ? !m.jefe && !(m.mareo > 0) : !(m.mareo > 0));
  if (m) { c.va = { m, t: 0 }; c.flash = 0.15; } else c.cd = 0.6;
}
function dibujarCompa() {
  const c = compa;
  dibujarMonstruo(c);
  // Nivel y anillo de carga del poder.
  const y = c.y - c.alto * 1.1 - 6, lleno = 1 - Math.max(0, c.cd) / c.cdMax;
  g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 3; g.beginPath(); g.arc(c.x, y, 7, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = lleno >= 1 ? '#7dffa8' : '#8ff0c4'; g.lineWidth = 2; g.beginPath(); g.arc(c.x, y, 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, lleno)); g.stroke();
  letra(String(c.nv), c.x, y + 1, 8, '#ffffff');
  if (P.escC) { g.strokeStyle = 'rgba(159,232,255,' + (0.45 + 0.25 * Math.sin(tiempo * 6)).toFixed(2) + ')'; g.lineWidth = 2; g.beginPath(); g.arc(P.x, P.y - 26, 30, 0, Math.PI * 2); g.stroke(); }
}

// ── Pantalla «Elige zona» (v461) ──
function capaZonas() {
  const n = ESCENAS.length, top = 50;
  if (vertical) {
    const ch = Math.max(56, Math.min(96, (H - 250) / n - 6)), cw = W - 24;
    const cartas = ESCENAS.map((e, i) => ({ x: 12, y: top + i * (ch + 6), w: cw, h: ch }));
    const yC = top + n * (ch + 6) + 4;
    return { cartas, yC, yJ: Math.min(H - 58, yC + 74) };
  }
  const gap = 8, cw = Math.min(160, (W - 24 - gap * (n - 1)) / n), ch = Math.max(150, Math.min(250, H - 200));
  const x0 = W / 2 - (n * cw + (n - 1) * gap) / 2;
  const cartas = ESCENAS.map((e, i) => ({ x: x0 + i * (cw + gap), y: top, w: cw, h: ch }));
  const yC = top + ch + 12;
  return { cartas, yC, yJ: Math.min(H - 56, yC + 70) };
}
function cambiarCompa(d) {
  const l = compasDisponibles(); let i = l.indexOf(datos.compa || ''); if (i < 0) i = 0;
  datos.compa = l[(i + d + l.length) % l.length]; guardarDatos(); armarBotones();
}
function botonesZonas() {
  const c = capaZonas(), cx = W / 2;
  c.cartas.forEach((r, i) => {
    const b = botonUI('z' + i, '', 0, r.y, r.w, r.h, () => {
      if (zonaAbierta(i)) { zonaSel = i; SFX.oleada && SFX.oleada(); armarBotones(); }
      else avisar(tz('cerrada') + ': ' + tz('vence') + ' ' + ZONA_JEFE[ESCENAS[i - 1]][L === T.es ? 'es' : 'en']);
    });
    b.x = r.x; b.oculto = true;
  });
  const wc = Math.min(340, W - 24);
  botonUI('cant', '◀', cx - wc / 2 + 22, c.yC + 6, 40, 40, () => cambiarCompa(-1));
  botonUI('csig', '▶', cx + wc / 2 - 22, c.yC + 6, 40, 40, () => cambiarCompa(1));
  botonUI('jugar', tz('jugar'), cx, c.yJ, Math.min(240, W - 120), 46, empezar, true);
  botonUI('volver', L.volver, 8 + 44, 6, 88, 26, irTitulo, false, true);
  botones.w0 = W; botones.h0 = H;
}
function dibujarZonas() {
  dibujarFondo();
  g.fillStyle = 'rgba(5,12,8,.62)'; g.fillRect(0, 0, W, H);
  if (botones.w0 !== W || botones.h0 !== H) armarBotones();
  letra(tz('elige'), W / 2, 26, vertical ? 18 : 20, '#ffe27a');
  const c = capaZonas();
  c.cartas.forEach((r, i) => {
    const e = ESCENAS[i], abierta = zonaAbierta(i), sel = i === zonaSel, img = IMG['f_' + e], st = estrellasZona(i);
    const z = ZONAS[e], pal = PAL[e] || PAL.selva, lev = sel ? Math.sin(tiempo * 4) * 1.5 - 2 : 0, y = r.y + lev;
    g.save();
    g.beginPath(); g.roundRect ? g.roundRect(r.x, y, r.w, r.h, 10) : g.rect(r.x, y, r.w, r.h); g.clip();
    g.fillStyle = pal.cielo; g.fillRect(r.x, y, r.w, r.h);
    // Miniatura: un trozo del fondo pintado de la zona.
    const fw = vertical ? Math.min(r.w * 0.42, r.h * 1.9) : r.w, fh = vertical ? r.h : r.h - 82;
    if (img) {
      const sh = img.height, sw = Math.min(img.width, sh * fw / fh), sx = (img.width * (0.25 + i * 0.1)) % Math.max(1, img.width - sw);
      g.imageSmoothingEnabled = true; g.drawImage(img, sx, 0, sw, sh, r.x, y, fw, fh); g.imageSmoothingEnabled = false;
    }
    // Jefe asomando en la miniatura.
    const zj = ZONA_JEFE[e], ij = IMG['mn_' + zj.arte];
    if (ij && abierta) { const ah = fh * 0.62, aw = Math.min(fw * 0.6, ah * ij.width / ij.height); g.imageSmoothingEnabled = true; g.drawImage(ij, r.x + fw - aw - 4, y + fh - ah - 2, aw, ah * (aw / (ah * ij.width / ij.height))); g.imageSmoothingEnabled = false; }
    const tx = vertical ? r.x + fw + 10 : r.x + 8, ty = vertical ? y + 18 : y + fh + 16, tw = vertical ? r.w - fw - 16 : r.w - 16, al = 'left';
    g.fillStyle = 'rgba(6,14,10,.86)'; if (vertical) g.fillRect(r.x + fw, y, r.w - fw, r.h); else g.fillRect(r.x, y + fh, r.w, r.h - fh);
    letraAjustada(z[L === T.es ? 'es' : 'en'], tx + tw / 2, ty, vertical ? 13 : 12, abierta ? '#ffffff' : '#8a9a90', tw);
    if (abierta) {
      for (let k = 0; k < 3; k++) estrella(tx + tw / 2 - 18 + k * 18, ty + 18, 6, k < st ? '#ffd84a' : 'rgba(255,255,255,.22)');
      const b = mejorZona(i), [bv, bt] = bestiarioZona(i);
      letraAjustada((b ? tz('mejor') + ': ' + tz('ola') + ' ' + b : tz('jefeDe') + ': ' + zj[L === T.es ? 'es' : 'en']), tx + tw / 2, ty + 36, 9, '#9fe8bb', tw);
      if (!vertical || r.h > 64) letraAjustada(tz('best') + ' ' + bv + '/' + bt + (bv >= bt ? ' ✓' : ''), tx + tw / 2, ty + 50, 9, bv >= bt ? '#ffd84a' : '#c9d8cf', tw);
    } else {
      g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(r.x, y, fw, fh);
      // Candado
      const lx = r.x + fw / 2, ly = y + fh / 2;
      g.strokeStyle = '#c9d8cf'; g.lineWidth = 3; g.beginPath(); g.arc(lx, ly - 6, 8, Math.PI, 0); g.stroke();
      g.fillStyle = '#c9d8cf'; g.fillRect(lx - 11, ly - 6, 22, 16);
      letraAjustada(tz('vence') + ' ' + ZONA_JEFE[ESCENAS[i - 1]][L === T.es ? 'es' : 'en'], tx + tw / 2, ty + 20, 9, '#ffb4b4', tw);
    }
    g.restore();
    g.strokeStyle = sel ? '#ffd84a' : abierta ? 'rgba(143,240,196,.45)' : 'rgba(255,255,255,.15)'; g.lineWidth = sel ? 3 : 1.5;
    g.beginPath(); g.roundRect ? g.roundRect(r.x, y, r.w, r.h, 10) : g.rect(r.x, y, r.w, r.h); g.stroke();
  });
  // Compañero
  const wc = Math.min(340, W - 24), cx = W / 2, y = c.yC;
  g.fillStyle = 'rgba(6,14,10,.8)'; g.beginPath(); g.roundRect ? g.roundRect(cx - wc / 2, y, wc, 52, 10) : g.rect(cx - wc / 2, y, wc, 52); g.fill();
  g.strokeStyle = 'rgba(143,240,196,.4)'; g.lineWidth = 1.5; g.stroke();
  const k = datos.compa;
  letra(tz('compa'), cx, y + 10, 9, '#8ff0c4');
  if (k && TIPOS[k]) {
    retrato(k, cx - 70, y + 48, 30, true);
    const d = TIPOS[k], nv = nivelCompa(k);
    letraAjustada(d[L === T.es ? 'es' : 'en'] + '  ' + tz('nv') + ' ' + nv, cx + 14, y + 26, 12, '#ffffff', wc - 170);
    letraAjustada(tz(poderCompa(k)) + ' · ' + (nv < 5 ? tz('compaAyuda') : '★ MAX'), cx + 14, y + 41, 8, '#c9d8cf', wc - 170);
  } else letraAjustada(compasDisponibles().length > 1 ? tz('ninguno') : tz('compaAyuda'), cx, y + 32, 11, '#c9d8cf', wc - 100);
  pintarBotones();
}
function irTitulo() { finJefe = 0; pantalla = 'titulo'; pausado = false; musica(false); P = null; mons = []; balas = []; redes = []; oleada = 0; items = []; estrellas = []; poder = {}; armarDesfile(); armarBotones(); }

function retrato(k, cx, cy, alto, visto, c = g) {
  if (TIPOS[k].mascota) {
    const im = visto ? IMG['ms_' + k] : tenida('ms_' + k, '#1b2a22', 1), tam = alto * 1.15;
    if (!im) return;
    c.save(); c.imageSmoothingEnabled = true; c.drawImage(im, cx - tam / 2, cy - tam, tam, tam); c.restore();
    c.imageSmoothingEnabled = false;
    return;
  }
  if (IMG['mn_' + k]) {
    const im0 = IMG['mn_' + k], im = visto ? im0 : tenida('mn_' + k, '#1b2a22', 1);
    let dh = alto * 1.1, dw = dh * im0.width / im0.height; if (dw > alto * 1.8) { dh *= alto * 1.8 / dw; dw = alto * 1.8; }
    c.save(); c.imageSmoothingEnabled = true; c.drawImage(im, cx - dw / 2, cy - dh, dw, dh); c.restore();
    c.imageSmoothingEnabled = false;
    return;
  }
  const d = TIPOS[k], hoja = HOJAS[d.hoja], img = visto ? IMG['sh_' + d.hoja] : tenida('sh_' + d.hoja, '#1b2a22', 1);
  if (!img) return;
  const e = alto / hoja.ideal, dw = hoja.fw * e, dh = hoja.fh * e;
  c.save(); c.translate(cx, cy); if (hoja.izq) c.scale(-1, 1);
  c.drawImage(img, hoja.mov[1] * hoja.fw, hoja.mov[0] * hoja.fh, hoja.fw, hoja.fh, -dw / 2, -dh, dw, dh); c.restore();
}
// Monstruos que pasean por la portada.
function armarDesfile() {
  desfile = [];
  const ks = ORDEN_TIPOS.filter(k => TIPOS[k] && (IMG['mn_' + k] || HOJAS[TIPOS[k].hoja]) && !TIPOS[k].vuela && !TIPOS[k].mascota);
  if (!ks.length) return;
  for (let i = 0; i < 4; i++) {
    const k = ks[Math.floor(Math.random() * ks.length)], d = TIPOS[k], vuela = false;
    desfile.push({ id: 900 + i, k, hoja: d.hoja, alto: d.alto, w: Math.round(d.alto * 0.7), h: Math.round(d.alto * 0.85), x: -40 - i * (W / 4 + 30),
      y: vuela ? SUELO() - 80 : SUELO(), f: 1, t: Math.random() * 10, mareo: 0, flash: 0, vel: 36 + Math.random() * 30, vuela, hp: 1, hpMax: 1, furioso: false });
  }
}
function actualizarDesfile(dt) {
  for (const m of desfile) {
    m.t += dt; m.x += m.vel * dt; m.vx = m.vel; animarFigura(m, dt);
    m.y = m.vuela ? SUELO() - 80 + Math.sin(m.t * 2) * 12 : SUELO();
    if (m.x > W + 60) m.x = -60 - Math.random() * 140;
  }
}
// Titulo con halo que respira y letras que ondulan.
function tituloBrillante(txt, x, y, tam) {
  const fuente = '900 ' + tam + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  g.font = fuente; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const letras = [...txt], anchos = letras.map(ch => g.measureText(ch).width), total = anchos.reduce((a, b) => a + b, 0);
  g.globalAlpha = 0.16 + 0.08 * Math.sin(tiempo * 2);
  g.strokeStyle = '#ffb020'; g.lineWidth = tam * 0.6; g.strokeText(txt, x, y);
  g.globalAlpha = 1;
  const pos = []; let cx = x - total / 2;
  letras.forEach((ch, i) => { pos.push([cx + anchos[i] / 2, y + Math.sin(tiempo * 3 - i * 0.45) * 2.5]); cx += anchos[i]; });
  g.strokeStyle = '#3a1d00'; g.lineWidth = Math.max(3, tam / 5);
  letras.forEach((ch, i) => g.strokeText(ch, pos[i][0], pos[i][1]));
  // Brillo que recorre las letras de izquierda a derecha.
  const brillo = modulo(tiempo * 0.6, 2) * (letras.length + 6) - 3;
  letras.forEach((ch, i) => {
    const b = Math.max(0, 1 - Math.abs(i - brillo) / 2);
    g.fillStyle = b > 0.05 ? 'rgb(255,' + Math.round(226 + 29 * b) + ',' + Math.round(122 + 120 * b) + ')' : '#ffe27a';
    g.fillText(ch, pos[i][0], pos[i][1]);
  });
}
function panelRetos(cx, y, ancho, progreso) {
  const dia = retosDelDia(), es = L === T.es;
  letra(L.retos, cx, y, 10, '#ffe27a');
  dia.r.forEach((k, i) => {
    const ok = dia.ok[i];
    let txt = (ok ? '✓ ' : '○ ') + RETOS[k][es ? 'es' : 'en'];
    if (progreso && !ok && stats) txt += '  ' + Math.min(valorReto(k), RETOS[k].meta) + '/' + RETOS[k].meta;
    letraAjustada(txt, cx, y + 15 + i * 15, 11, ok ? '#7dffa8' : '#ffffff', ancho);
  });
}
function dibujarTitulo() {
  if (!desfile.length) armarDesfile();
  dibujarFondo();
  g.save(); g.translate(0, H - AH);
  g.save(); g.beginPath(); g.rect(0, SUELO() - 10, W, 40); g.clip(); dibujarPlataformas(); g.restore();
  for (const m of desfile) dibujarMonstruo(m);
  g.restore();
  g.fillStyle = 'rgba(5,12,8,.4)'; g.fillRect(0, 0, W, H);
  if (!ligero) vineta(H);
  const c = capaTitulo(), y = c.t;
  // Islita donde estan el duende y el goblin.
  pintarLosa(g, { x: Math.round(W / 2 - 104), y: Math.round(c.base + 6), w: 208 }, PAL[escVista] || PAL.selva, rng(7));
  let subY = y + 32;
  if (IMG.logo && L === T.es) {
    const lh = vertical ? Math.min(118, H * 0.15) : Math.min(58, (W - 290) * IMG.logo.height / IMG.logo.width), lw = lh * IMG.logo.width / IMG.logo.height,   // en horizontal cabe entre TIENDA/PASE y SONIDO/GUARDAR
    p = 1 + Math.sin(tiempo * 2) * 0.015;
    const ly = vertical ? y + 6 : y - 9;
    g.save(); g.translate(W / 2, ly); g.scale(p, p); g.imageSmoothingEnabled = true;
    g.drawImage(IMG.logo, -lw / 2, -lh / 2, lw, lh); g.imageSmoothingEnabled = false; g.restore();
    subY = ly + lh / 2 + 10;
  } else tituloBrillante(L.titulo, W / 2, y, vertical ? 30 : Math.max(20, Math.min(38, (W - 290) / (L.titulo.length * 0.62))));
  letraAjustada(L.sub, W / 2, subY, 13, '#d8ffe6', vertical ? W - 20 : W - 290);
  // El duende golpea de vez en cuando al goblin mareado.
  // El duende (retrato) se balancea y cada 2,6 s se inclina a lanzar la red al goblin mareado.
  const skT = cuenta && cuenta.eq && cuenta.eq.skin && nube() ? IMG['sk_' + cuenta.eq.skin] : null;
  const heroe = skT || IMG.heroe, img = IMG.duende;
  if (heroe) {
    const ciclo = tiempo % 2.6, ataca = ciclo > 2.1, k = ataca ? Math.sin((ciclo - 2.1) / 0.5 * Math.PI) : 0;
    const alto = Math.max(c.spr, Math.min(c.spr * (vertical ? 1.45 : 1.15), c.base + 6 - subY - 14)), bob = ataca ? 0 : Math.sin(tiempo * 3) * 1.5, hx = W / 2 - 58 + k * 8, pie = c.base + 6;
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(hx, pie, c.spr * 0.32, 4, 0, 0, Math.PI * 2); g.fill();
    g.save(); g.translate(hx, pie); g.rotate(k * 0.14); g.scale(1 - k * 0.04, 1 + k * 0.04 + Math.sin(tiempo * 3) * 0.012);
    const aw = alto * heroe.width / heroe.height; g.imageSmoothingEnabled = true; g.drawImage(heroe, -aw / 2, -alto + bob, aw, alto); g.imageSmoothingEnabled = false; g.restore();
    if (ataca && ciclo < 2.4) { g.globalAlpha = 0.8; estrella(W / 2 + 40, c.base - c.spr * 0.5, 7, '#ffffff'); g.globalAlpha = 1; }
  } else if (img) {
    const ciclo = tiempo % 2.6, ataca = ciclo > 2.1;
    const idx = ataca ? ANIM.ataca[Math.min(4, Math.floor((ciclo - 2.1) / 0.1))] : ANIM.reposo[Math.floor(tiempo * 6) % 3];
    const alto = c.spr / ANIM.pie, ancho = alto * ANIM.cw / ANIM.ch, bob = ataca ? 0 : Math.round(Math.sin(tiempo * 3) * 1.5);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(W / 2 - 56, c.base + 6, c.spr * 0.28, 4, 0, 0, Math.PI * 2); g.fill();
    g.drawImage(img, idx * ANIM.cw, 0, ANIM.cw, ANIM.ch, W / 2 - 56 - ancho / 2, c.base + 6 - alto + bob, ancho, alto);
    if (ataca && ciclo < 2.35) { g.globalAlpha = 0.8; estrella(W / 2 + 40, c.base - c.spr * 0.5, 7, '#ffffff'); g.globalAlpha = 1; }
  }
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(W / 2 + 56, c.base, c.spr * 0.3, 4, 0, 0, Math.PI * 2); g.fill();
  retrato('goblin', W / 2 + 56, c.base, c.spr * 0.9, true);
  for (let i = 0; i < 3; i++) { const a = tiempo * 5 + i * 2.1; estrella(W / 2 + 56 + Math.cos(a) * 14, c.base - c.spr * 0.95 + Math.sin(a) * 4, 4, '#ffe27a'); }
  panelRetos(W / 2, c.ayuda, Math.min(W - 24, 420), false);
  const mejor = Math.max(datos.mejor, cuenta ? cuenta.mejor : 0);
  if (mejor) letra(L.mejor + ': ' + mejor, 12, 20, 13, '#ffe27a', 'left');
  if (cuenta && nube() && !nube().invitado) letraAjustada(cuenta.nombre, W - 170, 18, 11, '#9fe8bb', 120);
  if (!vertical) letraAjustada(L.teclas2, W / 2, H - 14, 10, 'rgba(255,255,255,.75)', W - 20);
  pintarBotones();
}
function dibujarColeccion() {
  dibujarFondo();
  g.fillStyle = 'rgba(5,12,8,.7)'; g.fillRect(0, 0, W, H);
  // Si giraron la pantalla, los botones se rehacen con las medidas nuevas.
  if (botones.w0 !== W || botones.h0 !== H) armarBotones();
  letra(L.coleccion, W / 2, 24, 22, '#ffe27a');
  const total = ORDEN_TIPOS.reduce((s, k) => s + capCuenta(k), 0);
  const vistos = ORDEN_TIPOS.filter(k => capCuenta(k)).length;
  const ms = ORDEN_TIPOS.filter(k => TIPOS[k].mascota), msV = ms.filter(k => capCuenta(k)).length;
  letra(vistos + '/' + ORDEN_TIPOS.length + ' · ' + total + ' ' + L.atrapados + ' · ' + tc('misticas') + ' ' + msV + '/' + ms.length, W / 2, 46, 11, '#d8ffe6');
  const c = capaColeccion(), x0 = W / 2 - c.cols * c.cw / 2;
  ORDEN_TIPOS.slice(colPag * c.porPag, (colPag + 1) * c.porPag).forEach((k, i) => {
    const d = TIPOS[k], cx = x0 + (i % c.cols) * c.cw + c.cw / 2, cy = c.y0 + Math.floor(i / c.cols) * c.ch;
    const n = capCuenta(k), x = cx - c.cw / 2 + 3, w = c.cw - 6, h = c.ch - 6;
    if (d.mascota) {
      // Misticas: marco dorado y fondo del color de su rareza.
      const rc = RAREZA_M[d.r].color;
      const fg = g.createLinearGradient(0, cy, 0, cy + h); fg.addColorStop(0, rc + '40'); fg.addColorStop(1, 'rgba(255,216,107,.08)');
      g.fillStyle = fg; g.fillRect(x, cy, w, h);
      g.strokeStyle = n ? '#ffd86b' : 'rgba(255,216,107,.5)'; g.lineWidth = 2; g.strokeRect(x + 1, cy + 1, w - 2, h - 2);
      estrella(x + 9, cy + 9, 4, n ? '#ffd86b' : 'rgba(255,216,107,.5)');
    } else {
      g.fillStyle = d.rar === 'rara' ? 'rgba(124,196,255,.13)' : 'rgba(255,255,255,.07)'; g.fillRect(x, cy, w, h);
      if (d.rar === 'rara') { g.strokeStyle = 'rgba(124,196,255,.55)'; g.lineWidth = 1; g.strokeRect(x + 0.5, cy + 0.5, w - 1, h - 1); }
    }
    retrato(k, cx, cy + h - 18, Math.min(vertical ? 46 : 36, d.alto), n > 0);
    nombreAjustado(n ? d[L === T.es ? 'es' : 'en'] : '???', cx, cy + h - 9, w - 4, n ? COLOR_RAR[d.rar || 'comun'] : '#7a8a80');
    if (n) letra('x' + n, cx + c.cw / 2 - 16, cy + 10, 10, '#7dffa8');
  });
  // Leyenda de rarezas + pagina.
  const ly = H - 74;
  letra('● ' + tc('comun'), W / 2 - 80, ly, 9, COLOR_RAR.comun);
  letra('● ' + tc('rara'), W / 2, ly, 9, COLOR_RAR.rara);
  letra('★ ' + tc('misticas'), W / 2 + 80, ly, 9, COLOR_RAR.mistica);
  if (c.pags > 1) letra((colPag + 1) + '/' + c.pags, W / 2, H - 14, 10, 'rgba(255,255,255,.75)');
  pintarBotones();
}
let colPag = 0;
function capaColeccion() {
  const cols = vertical ? 3 : Math.max(4, Math.min(7, Math.floor((W - 16) / 96)));
  const cw = Math.min(vertical ? 114 : 104, (W - 12) / cols), ch = vertical ? 92 : 72;
  const y0 = 58, filas = Math.max(1, Math.floor((H - 82 - y0) / ch)), porPag = cols * filas;
  return { cols, cw, ch, y0, filas, porPag, pags: Math.ceil(ORDEN_TIPOS.length / porPag) };
}
// Nombre que cabe en la casilla: achica la letra y, si hace falta, lo parte en dos lineas.
function nombreAjustado(txt, x, y, maxW, color) {
  const ancho = (t, s) => { g.font = '900 ' + s + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'; return g.measureText(t).width + s / 2.5; };
  for (let s = 10; s >= 9; s--) if (ancho(txt, s) <= maxW) return letra(txt, x, y, s, color);
  const p = txt.split(' ');
  let mejor = null;
  for (let i = 1; i < p.length; i++) {
    const a = p.slice(0, i).join(' '), b = p.slice(i).join(' '), m = Math.max(ancho(a, 9), ancho(b, 9));
    if (!mejor || m < mejor.m) mejor = { a, b, m };
  }
  if (!mejor || mejor.m > maxW * 1.12) return letra(txt, x, y, 8, color);
  const s = mejor.m <= maxW ? 9 : 8;
  letra(mejor.a, x, y - s + 1, s, color); letra(mejor.b, x, y + 1, s, color);
}
function dibujarFin() {
  const k = Math.min(1, finT / 0.4);
  g.fillStyle = 'rgba(5,12,8,' + (0.78 * k).toFixed(2) + ')'; g.fillRect(0, 0, W, H);
  g.globalAlpha = k;
  const v = vertical, y = v ? H * 0.11 : 34;
  letra(L.fin, W / 2, y, 30, '#ff6b81');
  if (zonaRun) { const i = zonaIdx(zonaRun), st = estrellasZona(i); letraAjustada(nombreZona(zonaRun) + '  ' + '★'.repeat(st) + '☆'.repeat(3 - st), W / 2, y - (v ? 26 : 22), 11, '#8ff0c4', W - 20); }
  const mostrado = Math.floor(puntos * Math.min(1, finT / 0.9));
  letra(L.puntos + ': ' + mostrado, W / 2, y + 36, 22, '#ffffff');
  if (finT > 0.9) {
    const s = recordNuevo ? 1 + 0.08 * Math.sin(tiempo * 8) : 1;
    g.save(); g.translate(W / 2, y + 62); g.scale(s, s);
    letra(recordNuevo ? L.nuevoRecord : L.mejor + ': ' + datos.mejor, 0, 0, 14, '#ffe27a'); g.restore();
  }
  // Resumen de la partida
  const st = stats || { cap: 0, combo: 0, est: 0 };
  const filas = [[L.oleada, oleada], [L.capturas, st.cap], [L.mejorCombo, 'x' + Math.max(1, st.combo)], [L.estrellas, st.est]];
  const cols = v ? 2 : 4, cw = Math.min(112, (W - 24) / cols), y0 = y + (v ? 96 : 88);
  filas.forEach((f, i) => {
    const cx = W / 2 + ((i % cols) - (cols - 1) / 2) * cw, cy = y0 + Math.floor(i / cols) * 40;
    g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(cx - cw / 2 + 4, cy - 14, cw - 8, 34);
    letraAjustada(f[0], cx, cy - 4, 9, '#9fc7b0', cw - 12);
    letra(String(f[1]), cx, cy + 10, 14, '#ffffff');
  });
  let yy = y0 + (v ? 96 : 50);
  const dia = retosDelDia(), hechos = dia.ok.filter(Boolean).length;
  if (v) { panelRetos(W / 2, yy, W - 24, true); yy += 64; }
  else { letra(L.retos + ': ' + hechos + '/3' + (st.retos ? '  (+' + st.retos + ')' : ''), W / 2, yy, 11, hechos === 3 ? '#7dffa8' : '#d8ffe6'); yy += 14; }
  const nuevas = Object.keys(nuevasCap);
  if (nuevas.length) {
    if (v) { letra(L.nuevas, W / 2, yy, 11, '#7dffa8'); yy += 10; }
    const n = Math.min(nuevas.length, v ? 5 : 7), cw2 = 50;
    nuevas.slice(0, n).forEach((kk, i) => {
      const cx = W / 2 - (n - 1) * cw2 / 2 + i * cw2;
      retrato(kk, cx, yy + 34, 28, true);
      letra('x' + nuevasCap[kk], cx + 14, yy + 10, 10, '#ffffff');
    });
  }
  g.globalAlpha = 1;
  if (finT > 0.5) pintarBotones();
  dibujarEstadoCuenta();
}
// ── Ranking (de la cuenta, en el servidor) ──
function dibujarRanking() {
  dibujarFondo();
  g.fillStyle = 'rgba(5,12,8,.78)'; g.fillRect(0, 0, W, H);
  if (botones.w0 !== W || botones.h0 !== H) armarBotones();
  letra(tn('ranking'), W / 2, 26, 22, '#ffe27a');
  const y0 = 100, alto = 22, ancho = Math.min(W - 24, 440), x0 = W / 2 - ancho / 2;
  const filasMax = Math.max(3, Math.floor((H - 80 - y0) / alto));
  if (!rk) letra(tn('cargando'), W / 2, y0 + 30, 13, '#d8ffe6');
  else if (rk.error) letra(tn('sinRed'), W / 2, y0 + 30, 12, '#ffb4b4');
  else {
    const l = rk[rkTab] || [], mio = rkTab === 'sem' ? rk.mioSem : rk.mioHis;
    if (!l.length) letra(tn('vacio'), W / 2, y0 + 30, 12, '#d8ffe6');
    l.slice(0, filasMax).forEach((f, i) => {
      const y = y0 + i * alto;
      g.fillStyle = f.yo ? 'rgba(125,255,168,.22)' : i % 2 ? 'rgba(255,255,255,.04)' : 'rgba(255,255,255,.08)';
      g.fillRect(x0, y - alto / 2 + 1, ancho, alto - 2);
      const col = f.p === 1 ? '#ffd86b' : f.p === 2 ? '#e2e8f0' : f.p === 3 ? '#f0a46b' : '#ffffff';
      letra('#' + f.p, x0 + 8, y, 12, col, 'left');
      letraAjustada(f.n + (f.yo ? ' (' + tn('tuyo') + ')' : ''), x0 + 46, y, 12, f.yo ? '#7dffa8' : '#ffffff', ancho - 170, 'left');
      letra(f.pts.toLocaleString(L === T.es ? 'es' : 'en'), x0 + ancho - 64, y, 12, '#ffe27a', 'right');
      letra(tn('olaC') + ' ' + f.o, x0 + ancho - 8, y, 9, '#9fc7b0', 'right');
    });
    if (mio > filasMax) letra('#' + mio + ' · ' + tn('tuyo'), W / 2, y0 + filasMax * alto + 4, 11, '#7dffa8');
  }
  pintarBotones();
}

// ── Insignias ──
function medalla(x, y, r, ins, ganada) {
  const c = ganada ? ins.c : '#3a4a42';
  g.save(); g.translate(x, y);
  // Cintas
  g.fillStyle = ganada ? '#1f6f4a' : '#26322c';
  g.beginPath(); g.moveTo(-r * 0.55, r * 0.5); g.lineTo(-r * 0.8, r * 1.5); g.lineTo(-r * 0.35, r * 1.25); g.lineTo(-r * 0.1, r * 1.55); g.lineTo(0, r * 0.6); g.fill();
  g.beginPath(); g.moveTo(r * 0.55, r * 0.5); g.lineTo(r * 0.8, r * 1.5); g.lineTo(r * 0.35, r * 1.25); g.lineTo(r * 0.1, r * 1.55); g.lineTo(0, r * 0.6); g.fill();
  const im = ganada && IMG['in_' + ins.id];
  if (im) { g.imageSmoothingEnabled = true; g.drawImage(im, -r * 1.1, -r * 1.1, r * 2.2, r * 2.2); g.imageSmoothingEnabled = false; g.restore(); return; }
  if (ganada) { g.globalAlpha = 0.25 + 0.15 * Math.sin(tiempo * 3); g.fillStyle = c; g.beginPath(); g.arc(0, 0, r * 1.25, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; }
  const gr = g.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
  gr.addColorStop(0, ganada ? '#ffffff' : '#56645d'); gr.addColorStop(0.35, c); gr.addColorStop(1, ganada ? '#1b2a22' : '#1b2420');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
  g.strokeStyle = ganada ? '#ffe9a8' : '#56645d'; g.lineWidth = 2.5; g.stroke();
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, r * 0.78, 0, Math.PI * 2); g.stroke();
  const tinta = ganada ? '#ffffff' : '#7a8a80';
  if (!ganada) letra('?', 0, 1, r * 0.9, tinta);
  else if (ins.s === 'estrella') estrella(0, 0, r * 0.55, tinta);
  else if (ins.s === 'corona') {
    g.fillStyle = '#ffd86b'; g.strokeStyle = '#3a1d00'; g.lineWidth = 2; const k = r * 0.5;
    g.beginPath(); g.moveTo(-k, k * 0.6); g.lineTo(-k, -k * 0.4); g.lineTo(-k * 0.5, k * 0.05); g.lineTo(0, -k * 0.75); g.lineTo(k * 0.5, k * 0.05); g.lineTo(k, -k * 0.4); g.lineTo(k, k * 0.6); g.closePath(); g.stroke(); g.fill();
  } else if (ins.s === 'red') {
    g.strokeStyle = tinta; g.lineWidth = 1.6; const k = r * 0.48;
    g.beginPath(); g.arc(0, 0, k, 0, Math.PI * 2); g.stroke();
    for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * k * 0.5 - k * 0.6, -k); g.lineTo(i * k * 0.5 + k * 0.6, k); g.stroke(); g.beginPath(); g.moveTo(i * k * 0.5 + k * 0.6, -k); g.lineTo(i * k * 0.5 - k * 0.6, k); g.stroke(); }
  } else if (ins.s === 'libro') {
    const k = r * 0.5; g.fillStyle = tinta; g.fillRect(-k, -k * 0.7, k * 0.92, k * 1.4); g.fillRect(k * 0.08, -k * 0.7, k * 0.92, k * 1.4);
    g.fillStyle = c; g.fillRect(-k * 0.8, -k * 0.4, k * 0.6, 2); g.fillRect(-k * 0.8, 0, k * 0.6, 2); g.fillRect(k * 0.25, -k * 0.4, k * 0.6, 2); g.fillRect(k * 0.25, 0, k * 0.6, 2);
  } else letra(ins.s, 0, 1, ins.s.length > 2 ? r * 0.52 : r * 0.7, tinta, 'center', '#1b2a22');
  g.restore();
}
function insGanada(id) { return !!(cuenta && cuenta.ins && cuenta.ins[id]); }
function dibujarInsignias() {
  dibujarFondo();
  g.fillStyle = 'rgba(5,12,8,.78)'; g.fillRect(0, 0, W, H);
  if (botones.w0 !== W || botones.h0 !== H) armarBotones();
  const n = INSIGNIAS.filter(x => insGanada(x.id)).length;
  letra(tn('insignias') + '  ' + n + '/' + INSIGNIAS.length, W / 2, 24, 20, '#ffe27a');
  letraAjustada(tn('insSub'), W / 2, 44, 10, '#d8ffe6', W - 20);
  const cols = vertical ? 3 : Math.min(6, Math.floor((W - 16) / 110)), cw = Math.min(120, (W - 12) / cols);
  const pie = nube() && nube().invitado ? 118 : 74;
  const ch = Math.min(vertical ? 104 : 72, (H - 58 - pie) / Math.ceil(INSIGNIAS.length / cols));
  const x0 = W / 2 - cols * cw / 2, r = Math.min(18, ch * 0.26);
  INSIGNIAS.forEach((ins, i) => {
    const cx = x0 + (i % cols) * cw + cw / 2, y = 58 + Math.floor(i / cols) * ch, ok = insGanada(ins.id), t = ins[L === T.es ? 'es' : 'en'];
    medalla(cx, y + r + 4, r, ins, ok);
    letraAjustada(t[0], cx, y + r * 2 + 18, 10, ok ? '#ffffff' : '#8a9a90', cw - 6);
    if (ch > 60) letraAjustada(t[1], cx, y + r * 2 + 31, 8, ok ? '#9fe8bb' : '#6f7f76', cw - 6);
  });
  if (nube() && nube().invitado) letraAjustada(tn('invNota'), W / 2, H - 124, 10, '#ffe27a', W - 20);
  pintarBotones();
}


// ── Tienda de equipo (v454) ──
// El catalogo, los precios y lo que tienes los manda el servidor (functions/mmo/cazador.js, CZ_TIENDA): aqui solo se
// muestran. Las monedas salen de partidas confirmadas; comprar pide cuenta registrada (Telegram o correo confirmado).
const HUECOS_T = ['skin', 'arma', 'escudo', 'casco', 'camisa', 'pantalon', 'botas'];
const TT = {
  es: { tienda: 'TIENDA', monedas: 'monedas', hoy: 'Hoy', skin: 'Skin', arma: 'Espada', escudo: 'Escudo', casco: 'Casco', camisa: 'Camisa', pantalon: 'Pantalón', botas: 'Botas',
    comprar: 'COMPRAR', seguro: '¿SEGURO?', equipar: 'EQUIPAR', quitar: 'QUITAR', puesto: 'PUESTO', faltan: 'Te faltan', registro: 'CREA TU CUENTA PARA COMPRAR',
    regNota: 'Para comprar necesitas cuenta registrada: Telegram o correo confirmado.', conjunto: 'Conjunto completo', comoGanar: 'Las monedas se ganan jugando: oleadas, capturas y místicas.',
    ganaste: 'monedas', yaPuedes: 'Ya puedes comprar', conCuenta: 'con cuenta', teFaltan: 'te faltan', cargando: 'Cargando tienda…', sinRed: 'La tienda necesita conexión', comprado: '¡Es tuyo! Ya lo llevas puesto', siempre: 'Imán de estrellas siempre',
    st: { doble: '% golpe doble', bloqueo: '% bloquear golpes', mareo: '% más tiempo mareados', vida: ' vida al empezar', inv: ' s invencible tras un golpe', vel: '% velocidad', salto: '% salto', dash: '% menos espera del dash', monedas: '% más monedas', lento: '% monstruos más lentos', esquiva: '% más esquiva en el dash' } },
  en: { tienda: 'SHOP', monedas: 'coins', hoy: 'Today', skin: 'Skin', arma: 'Sword', escudo: 'Shield', casco: 'Helmet', camisa: 'Shirt', pantalon: 'Pants', botas: 'Boots',
    comprar: 'BUY', seguro: 'SURE?', equipar: 'EQUIP', quitar: 'REMOVE', puesto: 'EQUIPPED', faltan: 'You need', registro: 'CREATE AN ACCOUNT TO BUY',
    regNota: 'Buying needs a registered account: Telegram or confirmed email.', conjunto: 'Full set', comoGanar: 'Coins are earned by playing: waves, catches and mystics.',
    ganaste: 'coins', yaPuedes: 'You can now buy', conCuenta: 'with an account', teFaltan: 'you need', cargando: 'Loading shop…', sinRed: 'The shop needs a connection', comprado: "It's yours! Already equipped", siempre: 'Star magnet always on',
    st: { doble: '% double hit', bloqueo: '% block hits', mareo: '% longer dizzy', vida: ' life at start', inv: ' s invincible after a hit', vel: '% speed', salto: '% jump', dash: '% faster dash', monedas: '% more coins', lento: '% slower monsters', esquiva: '% longer dash dodge' } },
};
const tt = k => (L === T.es ? TT.es : TT.en)[k];
let tienda = null, tiSet = 0, tiSel = 'skin', tiConf = '', tiPide = false;
// La version en la direccion: si se rehace una imagen, el celular no se queda con la vieja (cache de 1 dia + sw.js).
const VSK = '?v=567';
function cargarSkins(todas) {
  const lista = todas && tienda ? tienda.sets.map(x => x.id) : cuenta && cuenta.eq && cuenta.eq.skin ? [cuenta.eq.skin] : [];
  for (const id of lista) {
    if (!IMG['sk_' + id]) cargar('sk_' + id, A + 'cazador/skins/' + id + '.webp' + VSK);
    if (todas && !(tienda.sets.find(x => x.id === id) || {}).solo) for (const h of HUECOS_T) if (h !== 'skin' && !IMG['ti_' + id + '_' + h]) cargar('ti_' + id + '_' + h, A + 'cazador/skins/' + id + '_' + h + '.webp' + VSK);
  }
}
function abrirTienda() {
  pantalla = 'tienda'; tiConf = ''; armarBotones();
  const n = nube(); if (!n) return;
  n.pedir('tienda').then(j => {
    if (j && j.ok) { tienda = j.tienda; cuenta = j.yo; cargarSkins(true); const i = tienda.sets.findIndex(x => x.id === (cuenta.eq && cuenta.eq.skin)); if (i >= 0 && !tienda.vista) tiSet = i; tienda.vista = 1; }
    else if (!tienda) tienda = { error: 1 };
    if (pantalla === 'tienda') armarBotones();
  });
}
function nombrePieza(set, h) { const n = set[L === T.es ? 'es' : 'en']; return h === 'skin' ? tt('skin') + ' ' + n : tt(h) + ' ' + n; }
function textosStats(set, h) {
  const st = tienda.stats[h] || {}, out = [];
  for (const [k, v] of Object.entries(st)) { const x = v[set.t]; if (!x) continue; out.push('+' + x + tt('st')[k]); }
  return out;
}
// Héroes (v496): una pestaña con todos; cada uno es solo skin, con corazones, daño y poder propios.
const heroes = () => tienda && tienda.sets ? tienda.sets.filter(x => x.solo) : [];
function textosHeroe(set) {
  const h = set.h || {}, es = L === T.es, out = [];
  out.push((es ? '♥ ' + h.cor + ' corazones al empezar' : '♥ ' + h.cor + ' hearts at start') + ' · ' + (es ? 'golpe de ' + h.dano : h.dano + ' damage per hit'));
  if (h.crit) out.push(es ? h.crit + '% de golpe crítico de 3' : h.crit + '% critical hit of 3');
  if (h.bloqueo) out.push(es ? '+' + h.bloqueo + '% bloquear golpes' : '+' + h.bloqueo + '% block hits');
  const hab = { tajo: es ? 'golpe a un monstruo al azar' : 'strikes a random monster', ultima: es ? '+1 corazón si te queda uno' : '+1 heart when you have one left',
    escudo: es ? 'un escudo' : 'a shield', lento: es ? 'cámara lenta ' + h.dur + ' s' : h.dur + ' s slow-mo', prisa: es ? 'más rápido ' + h.dur + ' s' : 'faster for ' + h.dur + ' s', regalo: es ? 'cae un regalo (un poder)' : 'a gift falls (a power-up)' }[h.hab];
  if (hab) out.push((es ? 'Cada ' + h.cada + ' s: ' : 'Every ' + h.cada + ' s: ') + hab);
  return out;
}
function textosConjunto(set) {
  return Object.entries(tienda.conjunto[set.id] || {}).map(([k, v]) => k === 'iman' ? tt('siempre') : '+' + v + tt('st')[k]);
}
function metaTienda() {
  if (!tienda || !cuenta || !tienda.sets) return null;
  let m = null;
  for (const set of tienda.sets) if (!set.pase) for (const h of (set.solo ? ['skin'] : HUECOS_T)) if (!tiene(set, h)) { const p = precioDe(set, h); if (p && (!m || p < m.p)) m = { set, h, p }; }
  return m;
}
const tiene = (set, h) => !!(cuenta && cuenta.inv && cuenta.inv.includes(set.id + ':' + h));
const puesto = (set, h) => !!(cuenta && cuenta.eq && cuenta.eq[h] === set.id);
function precioDe(set, h) { return tienda.precio[h === 'skin' ? 'skin' : 'pieza'][set.t]; }
const miles = n => Math.floor(n).toLocaleString(L === T.es ? 'es' : 'en').replace(/,/g, L === T.es ? ' ' : ',');
function accionTienda() {
  const n = nube(); if (!n || !tienda || !tienda.sets || tiPide) return;
  const set = tienda.sets[tiSet], h = tiSel, item = set.id + ':' + h;
  if (set.pase && !tiene(set, h)) { abrirPase(); return; }   // no se vende: se gana en la pista Dorada del pase
  if (tiene(set, h)) {
    tiPide = true;
    n.pedir('equipar', { hueco: h, set: puesto(set, h) ? null : set.id }).then(j => { tiPide = false; if (j && j.ok) { cuenta = j.yo; cargarSkins(); SFX.click(); } else avisar((j && j.m) || tt('sinRed')); armarBotones(); });
    return;
  }
  if (!cuenta || !cuenta.reg) { if (n.invitado) abrirCuenta(); else avisar(tt('regNota')); return; }
  const pr = precioDe(set, h);
  if ((cuenta.mon || 0) < pr) { avisar(tt('faltan') + ' ' + miles(pr - cuenta.mon) + ' ' + tt('monedas')); tiConf = ''; armarBotones(); return; }
  if (tiConf !== item) { tiConf = item; armarBotones(); return; }   // doble toque: nada se compra sin querer
  tiPide = true; tiConf = '';
  n.pedir('comprar', { item }).then(j => {
    tiPide = false;
    if (j && j.ok) { cuenta = j.yo; cargarSkins(); SFX.record(); vibrar('exito'); avisar(tt('comprado')); for (let i = 0; i < 30; i++) parts.push({ x: W / 2 + (Math.random() - 0.5) * 120, y: H * 0.4, vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 300, vida: 0.9, t: 0, color: set.c, tam: 3 }); }
    else avisar((j && j.m) || tt('sinRed'));
    armarBotones();
  });
}
// Medidas de la tienda (horizontal: vista a la izquierda y piezas a la derecha; vertical: todo en columna).
function capaTienda() {
  if (vertical) {
    const cw = Math.min(80, (W - 16) / 4 - 4), ch = cw + 16;
    const vh = Math.min(150, H * 0.2), gy = 108 + vh + 18;
    return { vx: W / 2, vy: 104, vh, gx: W / 2 - (cw + 4) * 2, gy, cw, ch, cols: 4, dy: gy + (ch + 6) * 2 + 6 };
  }
  const cw = Math.min(64, (W - 200) / 7 - 4), ch = cw + 16;
  return { vx: 92, vy: 96, vh: 150, gx: 184, gy: 96, cw, ch, cols: 7, dy: 96 + ch + 10 };
}
function cajaTienda(x, y, w, h, r, fondo, borde) {
  g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h);
  if (fondo) { g.fillStyle = fondo; g.fill(); } if (borde) { g.strokeStyle = borde; g.lineWidth = 2; g.stroke(); }
}
function moneda(x, y, r) {
  g.fillStyle = '#b8860b'; g.beginPath(); g.arc(x, y + 1, r, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffd84a'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff3b0'; g.fillRect(x - r * 0.25, y - r * 0.55, r * 0.5, r * 1.1);
}
function dibujarTienda() {
  dibujarFondo();
  g.fillStyle = 'rgba(5,12,8,.82)'; g.fillRect(0, 0, W, H);
  if (botones.w0 !== W || botones.h0 !== H) armarBotones();
  letra(tt('tienda'), vertical ? W / 2 : 16, 22, 20, '#ffe27a', vertical ? 'center' : 'left');
  if (cuenta) {
    const t = miles(cuenta.mon || 0), xm = vertical ? W / 2 : W - 14;
    g.font = '900 16px system-ui, sans-serif'; const tw = g.measureText(t).width;
    if (vertical) { moneda(W / 2 - tw / 2 - 12, 46, 7); letra(t, W / 2 + 4, 46, 16, '#ffd84a'); }
    else { letra(t, xm, 20, 16, '#ffd84a', 'right'); moneda(xm - tw - 12, 20, 7); }
    letra(tt('hoy') + ': +' + miles(cuenta.monHoy || 0) + ' / ' + miles(cuenta.monDia || 0), vertical ? W / 2 : W - 14, vertical ? 64 : 38, 9, '#9fc7b0', vertical ? 'center' : 'right');
  }
  if (!tienda || tienda.error || !tienda.sets) {
    letra(tienda && tienda.error ? tt('sinRed') : tt('cargando'), W / 2, H / 2, 14, '#d8ffe6');
    pintarBotones(); return;
  }
  const c = capaTienda(), set = tienda.sets[tiSet];
  // Vista de la skin del conjunto, con su brillo y rebote.
  const sk = IMG['sk_' + set.id];
  g.save(); g.globalAlpha = 0.25 + 0.1 * Math.sin(tiempo * 2); g.fillStyle = set.c;
  g.beginPath(); g.ellipse(c.vx, c.vy + c.vh * 0.55, c.vh * 0.42, c.vh * 0.5, 0, 0, Math.PI * 2); g.fill(); g.restore();
  if (sk) {
    const h = c.vh, w = h * sk.width / sk.height, bob = Math.sin(tiempo * 2.4) * 2;
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(c.vx, c.vy + h + 2, w * 0.32, 5, 0, 0, Math.PI * 2); g.fill();
    g.save(); g.imageSmoothingEnabled = true; g.drawImage(sk, c.vx - w / 2, c.vy + bob, w, h); g.restore(); g.imageSmoothingEnabled = false;
  }
  const n7 = HUECOS_T.filter(h => tiene(set, h)).length;
  if (set.solo) { dibujarHeroes(c, set); return; }
  if (!vertical) {
    letraAjustada(tt('conjunto') + ' ' + n7 + '/7', c.vx, c.vy + c.vh + 18, 10, n7 === 7 ? '#7dffa8' : '#d8ffe6', 170);
    textosConjunto(set).forEach((t, i) => letraAjustada(t, c.vx, c.vy + c.vh + 32 + i * 12, 9, set.c, 170));
  }
  // Piezas
  HUECOS_T.forEach((h, i) => {
    const x = c.gx + (i % c.cols) * (c.cw + 4), y = c.gy + Math.floor(i / c.cols) * (c.ch + 6), sel = tiSel === h, mio = tiene(set, h), on = puesto(set, h);
    cajaTienda(x, y, c.cw, c.ch, 8, sel ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.05)', sel ? set.c : on ? '#7dffa8' : 'rgba(255,255,255,.18)');
    const ic = h === 'skin' ? IMG['sk_' + set.id] : IMG['ti_' + set.id + '_' + h], m = c.cw - 10;
    if (ic) { g.save(); g.imageSmoothingEnabled = true; const k = Math.min(m / ic.width, m / ic.height); g.drawImage(ic, x + c.cw / 2 - ic.width * k / 2, y + 5 + m / 2 - ic.height * k / 2, ic.width * k, ic.height * k); g.restore(); g.imageSmoothingEnabled = false; }
    if (!mio) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x + 5, y + 5, m, m); }
    if (on) letra('✓', x + c.cw - 10, y + 12, 12, '#7dffa8');
    letraAjustada(mio ? (on ? tt('puesto') : tt(h).toUpperCase()) : set.pase ? tp('pase') : miles(precioDe(set, h)), x + c.cw / 2, y + c.ch - 8, 9, mio ? (on ? '#7dffa8' : '#d8ffe6') : '#ffd84a', c.cw - 4);
  });
  // Detalle de la pieza elegida
  const dx = vertical ? 14 : c.gx, dw = vertical ? W - 28 : W - c.gx - 14;
  letraAjustada(nombrePieza(set, tiSel), dx, c.dy + 8, 15, set.c, dw, 'left');
  const lin = textosStats(set, tiSel);
  if (tiSel === 'skin') lin.push(tt('conjunto') + ': ' + textosConjunto(set).join(' · '));
  lin.forEach((t, i) => letraAjustada(t, dx, c.dy + 28 + i * 15, 11, '#ffffff', dw, 'left'));
  if (vertical) letraAjustada(tt('conjunto') + ' ' + n7 + '/7', dx, c.dy + 28 + lin.length * 15 + 4, 10, n7 === 7 ? '#7dffa8' : '#9fc7b0', dw, 'left');
  if (cuenta && !cuenta.reg) letraAjustada(tt('regNota'), W / 2, H - 64, 9, '#ffe27a', W - 20);
  else letraAjustada(tt('comoGanar'), W / 2, H - 64, 9, '#9fc7b0', W - 20);
  for (const p of parts) { g.globalAlpha = 1 - p.t / p.vida; g.fillStyle = p.color; g.fillRect(p.x - p.tam / 2, p.y - p.tam / 2, p.tam, p.tam); }
  g.globalAlpha = 1;
  pintarBotones();
}
function dibujarHeroes(c, set) {
  const hs = heroes();
  hs.forEach((hr, i) => {
    const x = c.gx + (i % c.cols) * (c.cw + 4), y = c.gy + Math.floor(i / c.cols) * (c.ch + 6), sel = hr === set, mio = tiene(hr, 'skin'), on = puesto(hr, 'skin');
    cajaTienda(x, y, c.cw, c.ch, 8, sel ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.05)', sel ? hr.c : on ? '#7dffa8' : 'rgba(255,255,255,.18)');
    const ic = IMG['sk_' + hr.id], m = c.cw - 10;
    if (ic) { g.save(); g.imageSmoothingEnabled = true; const k = Math.min(m / ic.width, m / ic.height); g.drawImage(ic, x + c.cw / 2 - ic.width * k / 2, y + 5 + m / 2 - ic.height * k / 2, ic.width * k, ic.height * k); g.restore(); g.imageSmoothingEnabled = false; }
    if (!mio) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x + 5, y + 5, m, m); }
    if (on) letra('✓', x + c.cw - 10, y + 12, 12, '#7dffa8');
    letraAjustada(mio ? (on ? tt('puesto') : '♥' + hr.h.cor) : miles(precioDe(hr, 'skin')), x + c.cw / 2, y + c.ch - 8, 9, mio ? (on ? '#7dffa8' : '#d8ffe6') : '#ffd84a', c.cw - 4);
  });
  const filas = Math.ceil(hs.length / c.cols), dy = Math.max(c.dy, c.gy + filas * (c.ch + 6) + 4);
  const dx = vertical ? 14 : c.gx, dw = vertical ? W - 28 : W - c.gx - 14;
  letraAjustada(set[L === T.es ? 'es' : 'en'], dx, dy + 8, 15, set.c, dw, 'left');
  textosHeroe(set).forEach((t, i) => letraAjustada(t, dx, dy + 26 + i * 14, 11, '#ffffff', dw, 'left'));
  if (cuenta && !cuenta.reg) letraAjustada(tt('regNota'), W / 2, H - 64, 9, '#ffe27a', W - 20);
  else letraAjustada(tt('comoGanar'), W / 2, H - 64, 9, '#9fc7b0', W - 20);
  for (const p of parts) { g.globalAlpha = 1 - p.t / p.vida; g.fillStyle = p.color; g.fillRect(p.x - p.tam / 2, p.y - p.tam / 2, p.tam, p.tam); }
  g.globalAlpha = 1;
  pintarBotones();
}
function botonesTienda() {
  const cx = W / 2, bw = Math.min(220, W - 60);
  botonUI('volver', L.volver, vertical ? 14 + 52 : 76, H - 52, vertical ? 104 : 130, 38, () => { tiConf = ''; irTitulo(); });
  if (!tienda || !tienda.sets) { botones.w0 = W; botones.h0 = H; return; }
  // Pestañas de los conjuntos
  // Pestañas: un conjunto cada una y al final HÉROES (todos los de solo skin juntos).
  const pest = tienda.sets.map((st, i) => [st, i]).filter(([st]) => !st.solo), hi = tienda.sets.findIndex(x => x.solo);
  if (hi >= 0) pest.push([{ es: 'Héroes', en: 'Heroes', heroes: 1 }, hi]);
  const ns = pest.length, tw = Math.min(110, (W - 16) / ns - 4), enHeroes = !!tienda.sets[tiSet].solo;
  pest.forEach(([st, i], j) => { const act = st.heroes ? enHeroes : i === tiSet; const b = botonUI('set' + j, st[L === T.es ? 'es' : 'en'].toUpperCase(), W / 2 + (j - (ns - 1) / 2) * (tw + 4), vertical ? 74 : 52, tw, 24, () => { tiSet = st.heroes && enHeroes ? tiSet : i; tiSel = 'skin'; tiConf = ''; armarBotones(); }, act, true); if ((st.pase || st.heroes) && !act) b.oro = true; });
  // Las piezas: zonas de toque (se dibujan en dibujarTienda)
  const c = capaTienda();
  if (tienda.sets[tiSet].solo) heroes().forEach((hr, i) => { const b = botonUI('h' + hr.id, '', 0, c.gy + Math.floor(i / c.cols) * (c.ch + 6), c.cw, c.ch, () => { tiSet = tienda.sets.indexOf(hr); tiSel = 'skin'; tiConf = ''; armarBotones(); }); b.x = c.gx + (i % c.cols) * (c.cw + 4); b.oculto = true; });
  else HUECOS_T.forEach((h, i) => { const b = botonUI('p' + h, '', 0, c.gy + Math.floor(i / c.cols) * (c.ch + 6), c.cw, c.ch, () => { tiSel = h; tiConf = ''; armarBotones(); }); b.x = c.gx + (i % c.cols) * (c.cw + 4); b.oculto = true; });
  const set = tienda.sets[tiSet], h = tiSel, item = set.id + ':' + h;
  let txt, oro = false;
  if (tiene(set, h)) txt = puesto(set, h) ? tt('quitar') : tt('equipar');
  else if (set.pase) txt = tp('titulo');
  else if (!cuenta || !cuenta.reg) txt = tt('registro');
  else { txt = (tiConf === item ? tt('seguro') : tt('comprar')) + '  ' + miles(precioDe(set, h)); oro = true; }
  const b = botonUI('accion', txt, vertical ? 126 + (W - 140) / 2 : W - 14 - Math.min(250, W - 180) / 2, H - 52, vertical ? W - 140 : Math.min(250, W - 180), 38, accionTienda, !oro, txt.length > 16);
  b.oro = (oro && (cuenta.mon || 0) >= precioDe(set, h)) || (set.pase && !tiene(set, h));
  botones.w0 = W; botones.h0 = H;
}

// ── Pase de temporada (v458) ──
// Es el mismo pase del MMO (functions/mmo/pase.js): el servidor manda el estado, los premios y los retos
// (a:'pase') y cobra (a:'paseCobrar'). Aqui solo se dibuja. Las partidas confirmadas suman puntos y retos.
const TP = {
  es: { pase: 'PASE', titulo: 'PASE DE TEMPORADA', nivel: 'Nivel', quedan: 'Quedan', dias: 'días', gratis: 'GRATIS', dorada: 'DORADA', cerrada: 'cerrada',
    premios: 'PREMIOS', retos: 'RETOS', todo: 'COBRAR TODO', cobrar: 'COBRAR', ptsPara: 'pts para el nivel', completo: '¡Pase completo!',
    abreDor: () => 'La Dorada es de pago: toca COMPRAR y pídela por WhatsApp', comprar: 'COMPRAR DORADA',
    sinDuende: 'Tus puntos se guardan. Para cobrar, entra una vez a Duende Quest y crea tu duende.', cumplido: 'Cumplido', unaPartida: 'en una partida',
    cargando: 'Cargando pase…', sinRed: 'El pase necesita conexión', retoMas: 'Cada reto: +', sumaPase: 'al pase', retoOk: 'Reto cumplido', mmo: 'MMO', caz: 'CAZADOR',
    comoPts: 'Cada partida suma de 2 a 20 puntos (hasta 90 al día). Los retos del MMO se hacen en duendequest.com.' },
  en: { pase: 'PASS', titulo: 'SEASON PASS', nivel: 'Level', quedan: '', dias: 'days left', gratis: 'FREE', dorada: 'GOLDEN', cerrada: 'locked',
    premios: 'REWARDS', retos: 'CHALLENGES', todo: 'CLAIM ALL', cobrar: 'CLAIM', ptsPara: 'pts to level', completo: 'Pass complete!',
    abreDor: () => 'The Golden track is paid: tap BUY to ask on WhatsApp', comprar: 'BUY GOLDEN',
    sinDuende: 'Your points are saved. To claim, enter Duende Quest once and create your goblin.', cumplido: 'Done', unaPartida: 'in one run',
    cargando: 'Loading pass…', sinRed: 'The pass needs a connection', retoMas: 'Each challenge: +', sumaPase: 'to the pass', retoOk: 'Challenge done', mmo: 'MMO', caz: 'CATCHER',
    comoPts: 'Each run gives 2 to 20 points (up to 90 a day). MMO challenges are played at duendequest.com.' },
};
const tp = k => (L === T.es ? TP.es : TP.en)[k];
let paseC = null, paseTab = 'premios', pasePag = -1, retoPag = 0, pasePide = false;
const ICO_PASE = { monedas: 'pase/monedas.webp', pociones: 'pase/pociones.webp', titulo: 'pase/titulo.webp', mascota: 'pase/mascota.webp', banner: 'pase/banner.webp',
  item1: 'cofres/cofre_comun.png', item2: 'cofres/cofre_epico.png', item3: 'cofres/cofrelegendario.png', oro: 'items/equipo/I_GoldCoin.png' };
function cargarIconosPase() {
  for (const [k, r] of Object.entries(ICO_PASE)) if (!IMG['pa_' + k]) cargar('pa_' + k, A + r + VSK);
  for (const h of HUECOS_T) { const k = h === 'skin' ? 'sk_inti' : 'ti_inti_' + h; if (!IMG[k]) cargar(k, A + 'cazador/skins/' + (h === 'skin' ? 'inti' : 'inti_' + h) + '.webp' + VSK); }
}
const paseNv = pa => Math.min(pa.niveles, Math.floor(pa.p / pa.porNivel));
function paseListos(pa) {
  if (!pa || !pa.premios) return 0;
  const nv = paseNv(pa); let k = 0;
  for (let i = 1; i <= nv; i++) { if (!pa.cob.includes(i)) k++; if (pa.dor && !pa.cobD.includes(i)) k++; }
  return k;
}
function abrirPase() {
  pantalla = 'pase'; armarBotones();
  const n = nube(); if (!n) return;
  cargarIconosPase();
  n.pedir('pase').then(j => {
    if (j && j.ok) { paseC = j.pase; if (pasePag < 0) pasePag = Math.floor(Math.max(0, paseNv(paseC) - 1) / porPagPase()); }
    else if (!paseC) paseC = { error: 1 };
    if (pantalla === 'pase') armarBotones();
  });
}
const porPagPase = () => vertical ? 3 : Math.max(4, Math.min(8, Math.floor((W - 100) / 100)));
function cobrarPase(o) {
  const n = nube(); if (!n || pasePide) return;
  pasePide = true;
  n.pedir('paseCobrar', o).then(j => {
    pasePide = false;
    if (j && j.ok) { paseC = j.pase; if (j.yo) { cuenta = j.yo; cargarSkins(); } SFX.record(); vibrar('exito'); avisar(j.m || '');
      for (let i = 0; i < 26; i++) parts.push({ x: W / 2 + (Math.random() - 0.5) * 160, y: H * 0.45, vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 300, vida: 0.9, t: 0, color: '#f5b82e', tam: 3 }); }
    else avisar((j && j.m) || tp('sinRed'));
    armarBotones();
  });
}
// Medidas: cabecera, pista (2 filas: gratis y dorada) y pie.
function capaPase() {
  const bh = vertical ? 92 : 70, top = bh + 78, k = porPagPase(), gap = 6;
  const cw = Math.min(104, (W - 96 - (k - 1) * gap) / k), ch = Math.min(vertical ? 130 : 112, (H - top - 110) / 2 - 18);
  const x0 = W / 2 - (k * cw + (k - 1) * gap) / 2;
  return { top, k, gap, cw, ch, x0, yG: top + 14, yD: top + 14 + ch + 24 };
}
function dibujoPremio(pr, x, y, t, apagado) {
  const ico = pr.ico || 'oro';
  let im = null;
  if (ico.startsWith('pz:')) { const h = ico.split(':')[2]; im = h === 'skin' ? IMG.sk_inti : IMG['ti_inti_' + h]; }
  else if (ico === 'tinte') { g.fillStyle = apagado ? '#6b6250' : '#f5b82e'; g.beginPath(); g.arc(x, y, t * 0.36, 0, Math.PI * 2); g.fill(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3; g.stroke(); return; }
  else im = IMG['pa_' + ico];
  if (!im) { moneda(x, y, t * 0.3); return; }
  const k = t / Math.max(im.width, im.height);
  g.save(); g.imageSmoothingEnabled = true; if (apagado) g.globalAlpha *= 0.45;
  g.drawImage(im, x - im.width * k / 2, y - im.height * k / 2, im.width * k, im.height * k); g.restore(); g.imageSmoothingEnabled = false;
}
function celdaPase(pa, n, d, x, y, w, h) {
  const pr = pa.premios[n - 1][d ? 1 : 0], nv = paseNv(pa), abierto = !d || pa.dor;
  const cob = (d ? pa.cobD : pa.cob).includes(n), listo = abierto && n <= nv && !cob, lejos = !abierto || n > nv;
  const late = listo ? 0.5 + 0.5 * Math.sin(tiempo * 5) : 0;
  if (listo) { g.save(); g.globalAlpha = 0.25 + 0.25 * late; cajaTienda(x - 3, y - 3, w + 6, h + 6, 12, '#f5c84c'); g.restore(); }
  cajaTienda(x, y, w, h, 10, d ? 'rgba(60,40,8,.92)' : 'rgba(18,34,27,.92)', listo ? '#f5c84c' : n === nv + 1 ? 'rgba(255,224,138,.7)' : d ? 'rgba(245,184,46,.35)' : 'rgba(255,255,255,.16)');
  letra(String(n), x + 12, y + 11, 10, n <= nv ? '#ffe08a' : '#9fc7b0');
  dibujoPremio(pr, x + w / 2, y + h * 0.42, Math.min(w, h) * 0.5, lejos || cob);
  pr.t = pr.t || '';
  letraAjustada(pr.t.length > 26 ? pr.t.slice(0, 25) + '…' : pr.t, x + w / 2, y + h - (listo ? 24 : 11), 8, cob ? '#7f958a' : '#e8f5ee', w - 6);
  if (cob) letra('✓', x + w - 11, y + 11, 13, '#7dffa8');
  if (listo) { cajaTienda(x + 3, y + h - 17, w - 6, 14, 6, '#f5c84c'); letra(tp('cobrar'), x + w / 2, y + h - 10, 9, '#1b1305', 'center', '#f5c84c'); }
  if (pr.cz && d && !cob) { g.fillStyle = '#7dffa8'; g.fillRect(x + w - 9, y + h - (listo ? 23 : 8), 4, 4); }
}
function dibujarPase() {
  dibujarFondo();
  g.fillStyle = 'rgba(8,8,4,.84)'; g.fillRect(0, 0, W, H);
  if (botones.w0 !== W || botones.h0 !== H) armarBotones();
  const pa = paseC;
  // Cabecera con el estandarte de la temporada.
  const bh = vertical ? 92 : 70, bn = IMG.pa_banner;
  g.save();
  if (bn) { g.imageSmoothingEnabled = true; const k = Math.max(W / bn.width, bh / bn.height); g.drawImage(bn, W / 2 - bn.width * k / 2, bh / 2 - bn.height * k / 2, bn.width * k, bn.height * k); }
  else { g.fillStyle = '#3a2608'; g.fillRect(0, 0, W, bh); }
  const gr = g.createLinearGradient(0, 0, 0, bh); gr.addColorStop(0, 'rgba(0,0,0,.25)'); gr.addColorStop(1, 'rgba(0,0,0,.8)'); g.fillStyle = gr; g.fillRect(0, 0, W, bh);
  g.restore(); g.imageSmoothingEnabled = false;
  g.fillStyle = '#f5b82e'; g.fillRect(0, bh - 2, W, 2);
  if (!pa || pa.error || !pa.premios) {
    letra(tp('titulo'), W / 2, bh / 2, 18, '#ffe08a');
    letra(pa && pa.error ? tp('sinRed') : tp('cargando'), W / 2, H / 2, 14, '#d8ffe6');
    pintarBotones(); return;
  }
  const dias = Math.max(0, Math.ceil((pa.fin - Date.now()) / 86400000));
  letraAjustada(pa.temp.nombre.toUpperCase(), vertical ? W / 2 : 16, vertical ? 26 : 22, vertical ? 17 : 18, '#ffe08a', W - 130, vertical ? 'center' : 'left');
  letraAjustada(pa.temp.lema, vertical ? W / 2 : 16, vertical ? 48 : 44, 9, '#f3e7c8', W - 30, vertical ? 'center' : 'left');
  letra((tp('quedan') ? tp('quedan') + ' ' : '') + dias + ' ' + tp('dias'), W - 12, vertical ? 72 : 16, 9, '#fca5a5', 'right');
  // Nivel y barra.
  const nv = paseNv(pa), resto = pa.p % pa.porNivel, yb = bh + 18;
  g.fillStyle = '#9a6512'; g.beginPath(); g.arc(30, yb + 2, 18, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#f5b82e'; g.beginPath(); g.arc(30, yb, 18, 0, Math.PI * 2); g.fill();
  letra(String(nv), 30, yb + 1, 15, '#2a1702', 'center', '#ffe08a');
  const bx = 56, bw2 = W - bx - 14;
  cajaTienda(bx, yb - 6, bw2, 10, 5, 'rgba(0,0,0,.5)');
  const fr = nv >= pa.niveles ? 1 : resto / pa.porNivel;
  if (fr > 0) cajaTienda(bx, yb - 6, Math.max(10, bw2 * fr), 10, 5, '#f5b82e');
  letraAjustada(nv >= pa.niveles ? tp('completo') : resto + ' / ' + pa.porNivel + ' ' + tp('ptsPara') + ' ' + (nv + 1) + ' · ' + pa.ro.length + ' ' + tp('retos').toLowerCase(), bx, yb + 13, 9, '#d8ffe6', bw2, 'left');
  if (paseTab === 'premios') {
    const c = capaPase();
    letra(tp('gratis'), c.x0, c.yG - 8, 10, '#9ff0c9', 'left');
    letra(tp('dorada') + (pa.dor ? '' : ' (' + tp('cerrada') + ')'), c.x0, c.yD - 8, 10, '#ffd77a', 'left');
    for (let i = 0; i < c.k; i++) {
      const n = pasePag * c.k + i + 1; if (n > pa.niveles) break;
      const x = c.x0 + i * (c.cw + c.gap);
      celdaPase(pa, n, false, x, c.yG, c.cw, c.ch);
      celdaPase(pa, n, true, x, c.yD, c.cw, c.ch);
    }
    const yn = c.yD + c.ch + 14;
    if (pa.sin) letraAjustada(tp('sinDuende'), W / 2, yn, 9, '#ffe27a', W - 20);
    else if (!pa.dor) letraAjustada(tp('abreDor')([pa.oroNv, pa.oroRetos, pa.ro.length]), W / 2, yn, 9, '#ffd77a', W - 20);
    else letraAjustada(tp('comoPts'), W / 2, yn, 9, '#9fc7b0', W - 20);
  } else {
    // Retos: primero los del Cazador sin cumplir.
    const lista = retosOrden(pa), alto = vertical ? 54 : 44, y0 = bh + 62, porP = Math.max(1, Math.floor((H - y0 - 64) / (alto + 6)));
    retoPag = Math.min(retoPag, Math.max(0, Math.ceil(lista.length / porP) - 1));
    lista.slice(retoPag * porP, retoPag * porP + porP).forEach((r, i) => {
      const y = y0 + i * (alto + 6), ok = pa.ro.includes(r.id), v = ok ? r.n : Math.min(r.n, pa.r[r.id] || 0), x = 12, w = W - 24;
      cajaTienda(x, y, w, alto, 10, ok ? 'rgba(16,80,56,.55)' : 'rgba(18,34,27,.9)', ok ? 'rgba(125,255,168,.6)' : r.modo === 'cazador' ? 'rgba(245,184,46,.45)' : 'rgba(255,255,255,.16)');
      letraAjustada(r.titulo, x + 10, y + 12, 12, '#ffffff', w - 110, 'left');
      letra(r.modo === 'cazador' ? tp('caz') : tp('mmo'), x + w - 10, y + 12, 9, r.modo === 'cazador' ? '#ffd77a' : '#8ff0c4', 'right');
      letraAjustada(r.desc, x + 10, y + (vertical ? 29 : 27), 9, '#c9dccf', w - 20, 'left');
      const pw = w - 120, py = y + alto - 10;
      cajaTienda(x + 10, py - 3, pw, 6, 3, 'rgba(0,0,0,.5)');
      if (v > 0) cajaTienda(x + 10, py - 3, Math.max(6, pw * v / r.n), 6, 3, ok ? '#7dffa8' : '#f5b82e');
      letra(ok ? tp('cumplido') : miles(v) + ' / ' + miles(r.n), x + w - 10, py, 9, ok ? '#7dffa8' : '#d8ffe6', 'right');
    });
    letraAjustada(tp('retoMas') + pa.reto + ' ' + tp('sumaPase') + ' · ' + tp('comoPts'), W / 2, H - 62, 8, '#9fc7b0', W - 20);
  }
  for (const p of parts) { g.globalAlpha = 1 - p.t / p.vida; g.fillStyle = p.color; g.fillRect(p.x - p.tam / 2, p.y - p.tam / 2, p.tam, p.tam); }
  g.globalAlpha = 1;
  pintarBotones();
}
function retosOrden(pa) {
  const val = r => (pa.ro.includes(r.id) ? 2 : 0) + (r.modo === 'cazador' ? 0 : 1);
  return pa.retos.slice().sort((a, b) => val(a) - val(b) || b.sem - a.sem);
}
function botonesPase() {
  const cx = W / 2;
  botonUI('volver', L.volver, vertical ? 14 + 52 : 76, H - 52, vertical ? 104 : 130, 38, irTitulo);
  const pa = paseC;
  if (!pa || !pa.premios) { botones.w0 = W; botones.h0 = H; return; }
  const bh = vertical ? 92 : 70, tw = Math.min(130, W / 2 - 20);
  botonUI('tpr', tp('premios'), cx - tw / 2 - 4, bh + 42, tw, 24, () => { paseTab = 'premios'; armarBotones(); }, paseTab === 'premios', true);
  botonUI('tre', tp('retos'), cx + tw / 2 + 4, bh + 42, tw, 24, () => { paseTab = 'retos'; armarBotones(); }, paseTab === 'retos', true);
  // (la fila de pestañas va bajo la barra: se corre la barra si choca)
  if (paseTab === 'premios') {
    const c = capaPase(), pags = Math.ceil(pa.niveles / c.k);
    pasePag = Math.max(0, Math.min(pags - 1, pasePag));
    botonUI('pant', '◀', c.x0 / 2, c.yD - 32, 32, 40, () => { pasePag = (pasePag + pags - 1) % pags; armarBotones(); });
    botonUI('psig', '▶', W - c.x0 / 2, c.yD - 32, 32, 40, () => { pasePag = (pasePag + 1) % pags; armarBotones(); });
    for (let i = 0; i < c.k; i++) {
      const n = pasePag * c.k + i + 1; if (n > pa.niveles) break;
      const x = c.x0 + i * (c.cw + c.gap);
      for (const d of [false, true]) {
        const b = botonUI('pc' + n + (d ? 'd' : ''), '', 0, d ? c.yD : c.yG, c.cw, c.ch, () => {
          const nv = paseNv(pa), cob = (d ? pa.cobD : pa.cob).includes(n);
          if (n <= nv && !cob && (!d || pa.dor)) cobrarPase({ n, d: d ? 1 : 0 });
          else avisar('Nv ' + n + (d ? ' · ' + tp('dorada') : '') + ': ' + pa.premios[n - 1][d ? 1 : 0].t);
        });
        b.x = x; b.oculto = true;
      }
    }
  } else {
    const alto = vertical ? 54 : 44, y0 = bh + 62, porP = Math.max(1, Math.floor((H - y0 - 64) / (alto + 6))), pags = Math.max(1, Math.ceil(pa.retos.length / porP));
    if (pags > 1) {
      botonUI('rant', '◀', W - 120, H - 52, 44, 38, () => { retoPag = (retoPag + pags - 1) % pags; armarBotones(); });
      botonUI('rsig', '▶', W - 70, H - 52, 44, 38, () => { retoPag = (retoPag + 1) % pags; armarBotones(); });
    }
  }
  const k = paseListos(pa);
  if (!k && paseTab === 'premios' && !pa.dor && !pa.sin) { const b = botonUI('pcomp', tp('comprar'), vertical ? 126 + (W - 140) / 2 : W - 14 - Math.min(250, W - 180) / 2, H - 52, vertical ? W - 140 : Math.min(250, W - 180), 38, () => { const u = 'https://wa.me/51900877863?text=' + encodeURIComponent('Hola, quiero comprar el Pase Dorado de Duende Quest' + (pa.nom ? '. Mi duende: ' + pa.nom : '') + '.'); try { window.open(u, '_blank', 'noopener'); } catch (e) { location.href = u; } }, false, true); b.oro = true; }
  if (k && paseTab === 'premios') { const b = botonUI('ptodo', tp('todo') + ' (' + k + ')', vertical ? 126 + (W - 140) / 2 : W - 14 - Math.min(250, W - 180) / 2, H - 52, vertical ? W - 140 : Math.min(250, W - 180), 38, () => cobrarPase({ todo: 1 }), false, true); b.oro = true; }
  botones.w0 = W; botones.h0 = H;
}

// ── Compartir el resultado: tarjeta cuadrada (1080x1080) hecha en un lienzo aparte ──
function tarjetaRecord() {
  const S = 1080, c = document.createElement('canvas'); c.width = S; c.height = S;
  const x = c.getContext('2d');
  const fondo = x.createLinearGradient(0, 0, 0, S); fondo.addColorStop(0, '#0c2a1c'); fondo.addColorStop(1, '#04100a');
  x.fillStyle = fondo; x.fillRect(0, 0, S, S);
  const esc = IMG['f_' + (escVista || 'selva')];
  if (IMG.tarjeta) { x.drawImage(IMG.tarjeta, 0, 0, S, S); x.fillStyle = 'rgba(4,16,10,.45)'; x.fillRect(0, 0, S, 620); }
  else if (esc) { x.globalAlpha = 0.35; x.imageSmoothingEnabled = false; x.drawImage(esc, 0, S - 560, S, 560); x.globalAlpha = 1; }
  const txt = (t, px, py, tam, col, alin) => {
    x.font = '900 ' + tam + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'; x.textAlign = alin || 'center'; x.textBaseline = 'middle';
    x.lineJoin = 'round'; x.lineWidth = Math.max(6, tam / 5); x.strokeStyle = '#06110b'; x.strokeText(t, px, py); x.fillStyle = col; x.fillText(t, px, py);
  };
  if (IMG.logo && L === T.es) { x.imageSmoothingEnabled = true; x.drawImage(IMG.logo, S / 2 - 230, 20, 460, 460 * IMG.logo.height / IMG.logo.width); }
  else txt(L.titulo, S / 2, 120, 96, '#ffe27a');
  txt(L.puntos, S / 2, 270, 52, '#9fe8bb');
  txt(puntos.toLocaleString(L === T.es ? 'es' : 'en'), S / 2, 370, 150, '#ffffff');
  txt(L.oleada + ' ' + oleada + '   ·   ' + L.capturas + ' ' + (stats ? stats.cap : 0) + '   ·   x' + Math.max(1, stats ? stats.combo : 1), S / 2, 490, 44, '#d8ffe6');
  if (recordNuevo) txt(L.nuevoRecord, S / 2, 570, 56, '#ffd86b');
  // Duende y lo capturado en esta partida.
  x.imageSmoothingEnabled = false;
  if (IMG.heroe) { x.imageSmoothingEnabled = true; x.drawImage(IMG.heroe, 40, 600, 400, 400); x.imageSmoothingEnabled = false; }
  else if (IMG.duende) x.drawImage(IMG.duende, ANIM.ataca[2] * ANIM.cw, 0, ANIM.cw, ANIM.ch, 70, 640, ANIM.cw * 2.2, ANIM.ch * 2.2);
  const ks = Object.keys(nuevasCap).sort((a, b) => (TIPOS[b].mascota ? 1 : 0) - (TIPOS[a].mascota ? 1 : 0)).slice(0, 5);
  ks.forEach((k, i) => retrato(k, 520 + i * 120, 900, TIPOS[k].mascota ? 90 : 100, true, x));
  txt('duendequest.com/cazador', S / 2, 1020, 44, '#7dffa8');
  return c;
}
function compartirRecord() {
  const n = nube(); if (!n) return;
  const texto = tn('comparteTxt')(puntos.toLocaleString(L === T.es ? 'es' : 'en'), oleada);
  let c; try { c = tarjetaRecord(); } catch (e) { c = null; }
  const seguir = blob => n.compartir(blob, texto).then(r => { if (r === 'descarga') avisar(tn('copiado')); });
  if (c && c.toBlob) c.toBlob(seguir, 'image/png'); else seguir(null);
}
function dibujarEstadoCuenta() {
  if (!nube()) return;
  const y = H - 9;
  let t = '', col = '#9fc7b0';
  if (resFin === 'enviando') t = tn('cargando');
  else if (resFin && resFin.ok) { t = tn('guardado') + (resFin.puesto ? '  ·  ' + tn('puesto') + ' #' + resFin.puesto : '') + (resFin.monedas ? '  ·  +' + miles(resFin.monedas) + ' ' + tt('ganaste') : '') + (resFin.pase && resFin.pase.p ? '  ·  +' + resFin.pase.p + ' ' + tp('sumaPase') : ''); col = '#7dffa8'; }
  else if (resFin && resFin.red) t = tn('sinRed');
  else if (resFin) { t = tn('noConf'); col = '#ffb4b4'; }
  if (t) letraAjustada(t, W / 2, y, 9, col, W - 16);
  // Proxima meta de la tienda: lo mas barato que aun no tiene.
  const meta = resFin && resFin.ok ? metaTienda() : null;
  if (meta) {
    const falta = meta.p - (cuenta.mon || 0), ic = meta.h === 'skin' ? IMG['sk_' + meta.set.id] : IMG['ti_' + meta.set.id + '_' + meta.h];
    const txt = falta <= 0 ? tt('yaPuedes') + ' ' + nombrePieza(meta.set, meta.h) + (cuenta.reg ? '' : ' (' + tt('conCuenta') + ')') : nombrePieza(meta.set, meta.h) + ': ' + tt('teFaltan') + ' ' + miles(falta) + ' ' + tt('monedas');
    letraAjustada(txt, W / 2 + 9, y - 13, 9, falta <= 0 ? '#ffd84a' : meta.set.c, W - 40);
    if (ic) { g.font = '900 9px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'; const tw = Math.min(W - 40, g.measureText(txt).width), k = 14 / Math.max(ic.width, ic.height); g.save(); g.imageSmoothingEnabled = true; g.drawImage(ic, W / 2 + 9 - tw / 2 - 18, y - 13 - 7, ic.width * k, ic.height * k); g.restore(); g.imageSmoothingEnabled = false; }
  }
  // Insignias nuevas: franja arriba.
  if (insNuevas.length && finT > 0.8) {
    const k = Math.min(1, (finT - 0.8) / 0.3), alto = 46;
    g.save(); g.globalAlpha = k;
    g.fillStyle = 'rgba(8,20,14,.94)'; g.fillRect(0, 0, W, alto); g.fillStyle = '#ffd86b'; g.fillRect(0, alto - 2, W, 2);
    const ins = INSIGNIAS.find(i => i.id === insNuevas[0]);
    medalla(28, 21, 14, ins, true);
    letra(tn('nuevaIns'), 52, 14, 11, '#ffd86b', 'left');
    letraAjustada(insNuevas.map(id => INSIGNIAS.find(i => i.id === id)[L === T.es ? 'es' : 'en'][0]).join(' · '), 52, 31, 12, '#ffffff', W - 64, 'left');
    g.restore();
  }
}
function dibujarPausa() {
  g.fillStyle = 'rgba(5,12,8,.7)'; g.fillRect(0, 0, W, H);
  letra(L.pausa, W / 2, H * 0.32, 30, '#ffffff');
  if (!botones.length) armarBotones();
  pintarBotones();
  if (stats) panelRetos(W / 2, H * 0.48 + 112, Math.min(W - 24, 420), true);
}
function dibujar() {
  _mallaCupo = ligero ? 1 : 4;   // cuadros de animacion nuevos que se hornean en este cuadro
  _mallaHasta = performance.now() + (ligero ? 2 : 4);   // y sin pasar de unos ms
  if (pantalla !== vista) { if (vista && vista !== 'carga' && pantalla !== 'fin') fundido = 1; vista = pantalla; }
  g.fillStyle = '#0b1a12'; g.fillRect(0, 0, W, H);
  if (pantalla === 'carga') {
    letra('DUENDE QUEST', W / 2, H / 2 - 10, 22, '#ffe27a');
    for (let i = 0; i < 3; i++) { g.fillStyle = Math.floor(tiempo * 4) % 3 === i ? '#d8ffe6' : '#335544'; g.fillRect(W / 2 - 14 + i * 10, H / 2 + 16, 6, 6); }
  } else if (pantalla === 'titulo') dibujarTitulo();
  else if (pantalla === 'coleccion') dibujarColeccion();
  else if (pantalla === 'ranking') dibujarRanking();
  else if (pantalla === 'insignias') dibujarInsignias();
  else if (pantalla === 'tienda') dibujarTienda();
  else if (pantalla === 'pase') dibujarPase();
  else if (pantalla === 'zonas') dibujarZonas();
  else {
    g.save();
    if (sacudida > 0) g.translate(Math.round((Math.random() - 0.5) * sacudida), Math.round((Math.random() - 0.5) * sacudida));
    dibujarFondo(); dibujarPlataformas(); dibujarItems();
    for (const m of mons) dibujarMonstruo(m);
    if (compa && P && pantalla === 'juego') dibujarCompa();
    for (const e of envolturas) dibujarEnvoltura(e);
    dibujarPeligros();
    for (const b of balas) dibujarRoca(b);
    if (P) dibujarDuende();
    for (const r of redes) dibujarRed(r);
    dibujarTiros();
    dibujarOndas();
    for (const p of parts) { g.globalAlpha = 1 - p.t / p.vida; g.fillStyle = p.color; g.fillRect(p.x - p.tam / 2, p.y - p.tam / 2, p.tam, p.tam); }
    g.globalAlpha = 1;
    g.restore();
    if (!ligero) vineta();
    dibujarAvisoJefe();
    for (const t of textos) {
      g.globalAlpha = Math.max(0, Math.min(1, 2 * (1 - t.t / t.vida)));
      const pop = t.t < 0.14 ? 1 + 0.45 * Math.sin(t.t / 0.14 * Math.PI) : 1;
      if (pop !== 1) { g.save(); g.translate(t.x, t.y); g.scale(pop, pop); letra(t.txt, 0, 0, t.tam, t.color); g.restore(); }
      else letra(t.txt, t.x, t.y, t.tam, t.color);
    }
    g.globalAlpha = 1;
    dibujarVuelos();
    if (destello > 0) { g.fillStyle = 'rgba(255,255,240,' + Math.min(0.6, destello).toFixed(2) + ')'; g.fillRect(0, 0, W, AH); }
    if (P) { dibujarHUD(); if (pantalla === 'juego') { dibujarControles(); if (!pausado) dibujarTuto(); } }
    if (pantalla === 'fin') dibujarFin();
    else if (pausado) dibujarPausa();
  }
  if (fundido > 0) { g.fillStyle = 'rgba(5,10,8,' + fundido.toFixed(2) + ')'; g.fillRect(0, 0, W, H); }
  if (aviso) {
    aviso.t -= 1 / 60;
    if (aviso.t <= 0) aviso = null;
    else { g.globalAlpha = Math.min(1, aviso.t * 2); g.fillStyle = 'rgba(0,0,0,.75)'; g.fillRect(W / 2 - 130, H - 120, 260, 28); letraAjustada(aviso.txt, W / 2, H - 106, 12, '#ffffff', 250); g.globalAlpha = 1; }
  }
}

// ── Interpolacion de dibujo (v466) ──
function entidadesMovil() {
  const l = pantalla === 'titulo' ? desfile.slice() : mons.slice();
  if (P) l.push(P);
  if (compa) l.push(compa);
  for (const b of balas) l.push(b);
  for (const r of redes) l.push(r);
  return l;
}
function guardarPrevias() { for (const e of entidadesMovil()) { e._px = e.x; e._py = e.y; } }
function interpolarDibujo(a) {
  a = Math.max(0, Math.min(1, a));
  const guard = [];
  for (const e of entidadesMovil()) {
    if (e._px === undefined) continue;
    const dx = e.x - e._px, dy = e.y - e._py;
    if (dx * dx + dy * dy > 90 * 90) continue;   // teletransporte (reaparece, cambia de lado): sin estirar
    guard.push(e, e.x, e.y);
    e.x = e._px + dx * a; e.y = e._py + dy * a;
  }
  return guard;
}
function restaurarDibujo(gd) { for (let i = 0; i < gd.length; i += 3) { gd[i].x = gd[i + 1]; gd[i].y = gd[i + 2]; } }

// ── Bucle con paso fijo de 60 Hz ──
let ultimo = 0, acum = 0, primer = false, rafId = 0;
// Modo ligero automatico: si en partida va por debajo de ~40 FPS dos tandas seguidas.
// Tambien si va a tirones: mas del 12 % de los cuadros tardan el doble (en celulares lentos la media engaña).
const fps = { n: 0, t: 0, malas: 0, lentos: 0 };
function medirFps(dt) {
  if (pantalla !== 'juego' || pausado || ligero || dt > 0.1) return;
  fps.n++; fps.t += dt; if (dt > 0.026) fps.lentos++;
  if (fps.t >= 3) { const tirones = fps.lentos / fps.n > 0.12; fps.lentos = 0; if (fps.n / fps.t < 40 || tirones) { if (++fps.malas >= 2) { ligero = true; bajarResolucion(); } } else fps.malas = 0; fps.n = 0; fps.t = 0; }
}
function bucle(t) {
  rafId = requestAnimationFrame(bucle);
  const dt = Math.min(0.2, (t - (ultimo || t)) / 1000); ultimo = t;
  medirFps(dt);
  if (!pausado) {
    acum += dt;
    while (acum >= PASO) { guardarPrevias(); actualizar(PASO); acum -= PASO; }
  }
  // v466: se dibuja ENTRE los dos ultimos pasos de fisica (acum / PASO). Con el paso fijo de 60 Hz, en pantallas
  // de 90/120/144 Hz o con un cuadro lento, todo avanzaba a saltitos; asi se ve continuo.
  const interp = !pausado && pantalla !== 'carga' ? interpolarDibujo(acum / PASO) : null;
  dibujar();
  if (interp) restaurarDibujo(interp);
  if (pantalla !== 'carga' && (pantalla !== 'juego' || pausado || entreOleadas > 0)) { _mallaHasta = performance.now() + (ligero ? 3 : 6); hornearPrevio(); }
  if (!primer) { primer = true; SDK.primerCuadro(); }
}

// YouTube pausa/reanuda; en la web, al cambiar de pestaña.
if (yt) {
  try { yt.system.onPause(() => { if (pantalla === 'juego') ponerPausa(true); else if (ac) ac.suspend().catch(() => {}); musica(false); cancelAnimationFrame(rafId); rafId = 0; }); } catch (e) {}
  try { yt.system.onResume(() => { ultimo = 0; if (!rafId) rafId = requestAnimationFrame(bucle); if (pantalla === 'juego') { botones = []; armarBotones(); } if (pantalla === 'juego' && sonido) { audio(); musica(true); }}); } catch (e) {}
  try { yt.system.onAudioEnabledChange(on => { sonido = !!on; if (!on && ac) ac.suspend().catch(() => {}); else audio(); musica(pantalla === 'juego' && sonido); }); } catch (e) {}
} else {
  document.addEventListener('visibilitychange', () => { if (document.hidden && pantalla === 'juego') ponerPausa(true); });
}

async function iniciar() {
  medir();
  rafId = requestAnimationFrame(bucle);
  let [idioma, guardado] = await Promise.all([SDK.idioma(), SDK.cargar()]);
  // Dentro de Telegram: el idioma de la cuenta de Telegram.
  if (nube() && nube().idioma() && !new URLSearchParams(location.search).get('lang')) idioma = nube().idioma();
  L = String(idioma || 'en').toLowerCase().startsWith('es') ? T.es : T.en;
  document.documentElement.lang = L === T.es ? 'es' : 'en';
  try { const d = JSON.parse(guardado || '{}'); if (d && d.v === 1) datos = { v: 1, mejor: +d.mejor || 0, cap: d.cap && typeof d.cap === 'object' ? d.cap : {}, partidas: +d.partidas || 0 }; } catch (e) {}
  // Campos nuevos (opcionales): lo guardado antes sigue valiendo igual.
  try {
    const d = JSON.parse(guardado || '{}');
    if (d && d.v === 1) {
      if (d.tuto || datos.partidas >= 3) datos.tuto = 1;
      if (d.dia && typeof d.dia === 'object' && Array.isArray(d.dia.r) && Array.isArray(d.dia.ok) && d.dia.ok.length === 3) datos.dia = { d: String(d.dia.d), r: d.dia.r.map(String), ok: d.dia.ok.map(x => x ? 1 : 0) };
      if (+d.retos) datos.retos = +d.retos;
      if (+d.mejorOla) datos.mejorOla = +d.mejorOla;
      if (+d.mejorCombo) datos.mejorCombo = +d.mejorCombo;
    }
  } catch (e) {}
  await Promise.all(cargas);
  sonido = SDK.sonidoActivo();
  botonesJuego();
  pantalla = 'titulo'; armarDesfile(); armarBotones();
  cargarCuenta();
  SDK.listo();
  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
    window.__caz = { get P() { return P; }, get mons() { return mons; }, get pantalla() { return pantalla; }, get puntos() { return puntos; },
      get oleada() { return oleada; }, get datos() { return datos; }, empezar, atacar, lanzarRed, saltar, siguienteOleada, crearMonstruo,
      ponerMons(a) { mons = a; }, get voces() { return voces; }, get audioEstado() { return ac ? ac.state : 'sin'; }, paso(n) { for (let i = 0; i < n; i++) actualizar(PASO); dibujar(); }, get balas() { return balas; }, ponerOleada(n) { oleada = n; }, get datos() { return datos; }, get compa() { return compa; }, get zonaRun() { return zonaRun; }, vaciarCola() { cola = []; } };
    Object.assign(window.__caz, { forzarHab(k) { const j = mons.find(m => m.jefe && !m.muere); if (j) { j.hab = { k, t: 0, fase: 0, n: 0 }; iniciarHab(j, HAB_JEFE[zonaRun] || HAB_JEFE.selva, j.hp <= j.hpMax * 0.5); } }, ponerZona(z) { zonaRun = z; } });
    Object.assign(window.__caz, { siguienteOleada: nuevaOleada, dash, bajar, soltarPoder, soltarEstrellas, irTitulo, terminar, ponerPausa,
      ponerPoder(k, s) { poder[k] = s || PODERES[k].dur; }, soltarArma(x, y, k) { soltarArma(x, y, k); }, ponerArma(k, n) { P.arma = { k, n: n || ARMAS[k].n }; }, ponerHeroe(h, sk) { bon = Object.assign({}, BON0, { h, skin: sk || '' }); if (sk) cargar('sk_' + sk, A + 'cazador/skins/' + sk + '.webp'); }, tiros() { return tiros; }, items() { return items; }, stats() { return stats; }, saltarTuto() { tuto = null; datos.tuto = 1; }, ponerTuto(n) { tuto = { paso: n || 1, t: 0 }; },
      ponerLigero(v) { ligero = !!v; }, hornearMalla, estiloMalla, img(k) { return IMG[k]; }, abrirRanking, tarjetaRecord, ir(p) { pantalla = p; armarBotones(); }, ponerEntre(n) { entreOleadas = n; }, tecla(k, v) { tecla[k] = !!v; }, boton(k, v) { boton[k] = !!v; }, abrirTienda, abrirPase, ponerPase(o) { paseC = o; armarBotones(); }, ponerCuenta(o) { cuenta = Object.assign({}, cuenta, o); cargarSkins(); armarBotones(); }, elegir(set, h) { tiSet = set; tiSel = h; armarBotones(); } });
    const ver = { peligros: () => peligros, choques: () => choques, poder: () => poder, items: () => items, estrellas: () => estrellas, stats: () => stats, tuto: () => tuto, ligero: () => ligero,
      plataformas: () => plataformas, partida: () => partida, cuenta: () => cuenta, resFin: () => resFin, misRun: () => misRun, insNuevas: () => insNuevas, cadena: () => cadena, cola: () => cola, escVista: () => escVista, W: () => W, AH: () => AH, parts: () => parts, tactiles: () => botonesTactiles, joy: () => joy, escala: () => escala, boton: () => boton, bon: () => bon, tienda: () => tienda, pase: () => paseC };
    for (const k in ver) Object.defineProperty(window.__caz, k, { get: ver[k] });
  }
}
iniciar();
})();
