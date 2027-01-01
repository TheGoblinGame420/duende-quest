// ═══════════════════════════════════════════════════════
// DUENDE QUEST ONLINE — datos compartidos cliente/servidor
// Lo importan mmo/js/client.js (navegador) y functions/mmo/world.js
// (Durable Object): un solo lugar para mapas, monstruos, precios y
// formulas, asi el servidor valida exactamente lo que el cliente muestra.
// ═══════════════════════════════════════════════════════

import { FIESTAS } from './calendario.js?v=568';
export const VW = 800;          // ancho logico de la vista
export const VH = 450;          // alto logico de la vista
export const SUELO = 400;       // y de los pies sobre el suelo, en todos los mapas
// v514 (dueño: «subo muy rápido… sube el nivel máximo a 100 y haz más largo el juego»): tope 100. Lo de fin de juego
// (Desafíos, banda, reforjar) sigue abriendo a NIVEL_FIN = 60; el premio de chicha sigue en CHICHA.nv60.
export const NIVEL_MAX = 100;
export const NIVEL_FIN = 60;
// v514: MONSTRUOS ANCESTRALES (contenido del 61 al 100 en ORIGINS). En las 4 zonas más altas, si hay un duende de nivel
// > NIVEL_FIN cerca de un campamento, parte de sus monstruos nacen a su nivel (hasta 100), dorados, más duros y con más premio.
export const ANCESTRAL = { zonas: ['cumbres', 'cavernas', 'abismo', 'acantilados'], prob: .55, radio: 140, vida: 1.25, premio: 1.6, vida2: 2, premio2: 2 };   // v567: vida2/premio2 = CLASSIC (2D)
// v568: JEFES SUPREMOS. Si todos los que están cerca son de Nv 70 o más, los 4 jefes altos salen al nivel del más bajo de ellos.
// Con alguien de menos nivel sale el de siempre (su misión lo pide). Mismo mTON y misma espera que el normal: aquí no se toca.
export const SUPREMO = { jefes: ['jefe_coloso', 'jefe_cangrejo', 'jefe_leviatan', 'jefe_dragon'], nv: 70, vida: 1.25, vida3: 1, xp: 4, oro: 2, epico: .35, r3: 90 };
export const nivelSupremo = (k, niveles) => {
  if (!SUPREMO.jefes.includes(k) || !niveles.length) return 0;
  const lo = Math.min(...niveles);
  return lo >= SUPREMO.nv ? Math.min(NIVEL_MAX, lo) : 0;
};
export const nombreMon = (k, anc) => ((MONSTRUOS[k] || {}).nombre || '') + (anc && (MONSTRUOS[k] || {}).jefe ? ' Supremo' : '');
export const TICK_MS = 100;     // simulacion del servidor a 10 Hz

// Fisica del jugador (por fotograma a 60 fps). El servidor solo la usa para
// validar que nadie se mueva mas rapido de lo posible.
export const FIS = {
  grav: 0.6, salto: -11.5, dobleSalto: -10, vel: 3.6, dashVel: 11, dashT: 10, dashCd: 50,
  jugW: 36, jugH: 58,
};

// ── HOJAS DE ANIMACION (mismas celdas que js/engine.js) ──
// fila 0 = caminar, fila 1 = [golpe..., muerte...]
// izq: 1 = el dibujo original mira a la izquierda (se espeja al reves).
export const HOJAS = {
  goblin_normal:     { fw: 32, fh: 64, ideal: 33, mov: [0, 1, 6], golpe: [1, 1, 2], muerte: [6, 2] },
  esqueleto:         { fw: 32, fh: 64, ideal: 45, mov: [0, 0, 6], golpe: [1, 0, 2], muerte: [2, 3] },
  goblin_samurai:    { fw: 32, fh: 64, ideal: 34, mov: [0, 1, 6], golpe: [1, 1, 2], muerte: [6, 2] },
  goblin_mage:       { fw: 32, fh: 64, ideal: 36, mov: [0, 1, 6], golpe: [1, 1, 2], muerte: [6, 2] },
  hongo:             { fw: 29, fh: 28, ideal: 24, mov: [0, 0, 6], golpe: [1, 0, 1], muerte: [1, 6] },
  goblin_peasant:    { fw: 32, fh: 64, ideal: 35, mov: [0, 1, 6], golpe: [1, 1, 2], muerte: [6, 2] },
  goblin_assassin:   { fw: 32, fh: 64, ideal: 33, mov: [0, 1, 6], golpe: [1, 1, 2], muerte: [6, 2] },
  lagarto:           { fw: 64, fh: 32, ideal: 17, mov: [0, 0, 6], golpe: [1, 0, 3], muerte: [3, 1] },
  goblin_centurion:  { fw: 32, fh: 64, ideal: 38, mov: [0, 1, 6], golpe: [1, 1, 2], muerte: [6, 2] },
  goblin_battlelord: { fw: 32, fh: 64, ideal: 35, mov: [0, 1, 6], golpe: [1, 1, 2], muerte: [6, 2] },
  // Con mecanica propia (`mec`, functions/mmo/mecanicas.js; 2-dic-2026).
  serpiente:         { fw: 27, fh: 20, ideal: 18, mov: [0, 0, 4], golpe: [1, 0, 3], muerte: [3, 1] },
  ghoul_ardiente:    { fw: 57, fh: 60, ideal: 47, mov: [0, 0, 7], golpe: [1, 0, 2], muerte: [2, 1] },
  hechicero:         { fw: 81, fh: 66, ideal: 53, mov: [0, 0, 5], golpe: [1, 0, 3], muerte: [3, 1] },
  angel:             { fw: 122, fh: 117, ideal: 85, mov: [0, 0, 8], golpe: [1, 0, 2], muerte: [2, 1] },
  goblin_guard:      { fw: 32, fh: 64, ideal: 35, mov: [0, 1, 6], golpe: [1, 1, 2], muerte: [6, 2] },
  goblin_knight:     { fw: 32, fh: 64, ideal: 38, mov: [0, 1, 6], golpe: [1, 1, 2], muerte: [6, 2] },
  rana:              { fw: 53, fh: 42, ideal: 34, mov: [0, 0, 10], golpe: [1, 0, 2], muerte: [2, 1] },
  fantasma:          { fw: 64, fh: 64, ideal: 36, mov: [0, 0, 6], golpe: [1, 0, 2], muerte: [2, 1] },
  pajaro:            { fw: 32, fh: 32, ideal: 25, mov: [0, 0, 7], golpe: [1, 0, 2], muerte: [2, 1] },
  conejo:            { fw: 34, fh: 44, ideal: 38, mov: [0, 0, 6], golpe: [1, 0, 2], muerte: [2, 1] },
  hellhound:         { fw: 67, fh: 39, ideal: 39, mov: [0, 0, 5], golpe: [1, 0, 2], muerte: [2, 1], izq: 1 },
  // Solo del MMO: el rey goblin (tools/generar_goblin_lord_cc0.py).
  goblin_lord:       { fw: 32, fh: 64, ideal: 35, mov: [0, 1, 6], golpe: [1, 1, 2], muerte: [6, 2] },
  // Gran expansion Nv 40-60 (tools/generar_mmo_expansion_cc0.py)
  murcielago:        { fw: 117, fh: 128, ideal: 128, mov: [0, 0, 3], golpe: [1, 0, 2], muerte: [2, 1], izq: 1 },
  arana:             { fw: 29, fh: 19, ideal: 19, mov: [0, 0, 4], golpe: [1, 0, 2], muerte: [2, 1] },
  hellgato:          { fw: 85, fh: 36, ideal: 36, mov: [0, 0, 4], golpe: [1, 0, 2], muerte: [2, 1], izq: 1 },
  esqueleto_capa:    { fw: 32, fh: 45, ideal: 45, mov: [0, 0, 8], golpe: [1, 0, 2], muerte: [2, 1], izq: 1 },
  coloso:            { fw: 84, fh: 121, ideal: 121, mov: [0, 0, 4], golpe: [1, 0, 2], muerte: [2, 1], izq: 1 },
  cangrejo:          { fw: 28, fh: 30, ideal: 30, mov: [0, 0, 4], golpe: [1, 0, 2], muerte: [2, 1] },
  saltador:          { fw: 35, fh: 28, ideal: 28, mov: [0, 0, 5], golpe: [1, 0, 2], muerte: [2, 1] },
  pulpo:             { fw: 25, fh: 31, ideal: 31, mov: [0, 0, 4], golpe: [1, 0, 2], muerte: [2, 1] },
  cosa:              { fw: 24, fh: 38, ideal: 38, mov: [0, 0, 4], golpe: [1, 0, 2], muerte: [2, 1], izq: 1 },
  pez:               { fw: 27, fh: 20, ideal: 20, mov: [0, 0, 4], golpe: [1, 0, 2], muerte: [2, 1], izq: 1 },
  pez_dardo:         { fw: 34, fh: 13, ideal: 13, mov: [0, 0, 4], golpe: [1, 0, 2], muerte: [2, 1] },
  pez_grande:        { fw: 47, fh: 40, ideal: 40, mov: [0, 0, 4], golpe: [1, 0, 2], muerte: [2, 1] },
  espectro:          { fw: 27, fh: 44, ideal: 44, mov: [0, 0, 4], golpe: [1, 0, 2], muerte: [2, 1], izq: 1 },
  baba:              { fw: 64, fh: 76, ideal: 76, mov: [0, 0, 4], golpe: [1, 0, 2], muerte: [2, 1], izq: 1 },
  aguila:            { fw: 36, fh: 39, ideal: 39, mov: [0, 0, 4], golpe: [1, 0, 2], muerte: [2, 1], izq: 1 },
  zarigueya:         { fw: 35, fh: 26, ideal: 26, mov: [0, 0, 6], golpe: [1, 0, 2], muerte: [2, 1], izq: 1 },
  fantasma_halo:     { fw: 35, fh: 58, ideal: 58, mov: [0, 0, 4], golpe: [1, 0, 2], muerte: [2, 1] },
  dragon:            { fw: 180, fh: 161, ideal: 161, mov: [0, 0, 9], golpe: [1, 0, 2], muerte: [2, 1], izq: 1 },
};

// ── MONSTRUOS ──
// Las estadisticas salen de stats(nivel) salvo que se indiquen; alto = altura
// en pantalla del dibujo (no de la caja de choque).
// Debilidades por tipo de daño: el golpe del tipo justo hace ×1,3 (solo a monstruos).
export const TIPO_HAB = { bola_fuego: 'fuego', meteoros: 'fuego', estallido: 'luz', nova: 'hielo', castigo: 'luz', dolor: 'sombra', chispa: 'rayo',
  golpe_heroico: 'luz', torbellino: 'fuego', eviscerar: 'sombra', abanico: 'hielo', llamarada: 'fuego', nube_veneno: 'sombra' };   // Guerrero y Pícaro también ven ¡DÉBIL! (solo ORIGINS: CLASSIC no lee TIPO_HAB)
export const DEBIL_EMO = { fuego: '🔥', hielo: '❄️', luz: '✨', sombra: '🌑', rayo: '⚡' };
export const MONSTRUOS = {
  goblin_normal:     { nombre: 'Goblin',            hoja: 'goblin_normal',     nivel: 1 },
  esqueleto:         { nombre: 'Esqueleto',         hoja: 'esqueleto',         nivel: 2, debil: 'luz' },
  goblin_assassin:   { nombre: 'Goblin Asesino',    hoja: 'goblin_assassin',   nivel: 3, vel: 1.3 },
  fantasma:          { nombre: 'Fantasma',          hoja: 'fantasma',          nivel: 4, vuela: true, debil: 'luz' },
  hechicero:         { nombre: 'Hechicero',         hoja: 'hechicero',         nivel: 5, dispara: true },
  goblin_peasant:    { nombre: 'Goblin Campesino',  hoja: 'goblin_peasant',    nivel: 7 },
  goblin_guard:      { nombre: 'Goblin Guardia',    hoja: 'goblin_guard',      nivel: 8 },
  // Enemigos con mecanica propia (functions/mmo/mecanicas.js)
  escudero:          { nombre: 'Goblin Escudero',   hoja: 'goblin_guard',      nivel: 18, tinte: '#38bdf8', mec: 'escudo' },
  chaman_goblin:     { nombre: 'Chamán Goblin',     hoja: 'goblin_mage',       nivel: 23, tinte: '#22c55e', dispara: true, mec: 'cura' },
  goblin_bomba:      { nombre: 'Goblin Bomba',      hoja: 'goblin_peasant',    nivel: 30, tinte: '#f97316', vel: 1.35, mec: 'bomba' },
  nigromante_osario: { nombre: 'Nigromante del Osario', hoja: 'hechicero',     nivel: 45, tinte: '#a855f7', dispara: true, mec: 'invoca' },
  cangrejo_espinas:  { nombre: 'Cangrejo Espinoso', hoja: 'cangrejo',          nivel: 50, tinte: '#84cc16', alto: 60, mec: 'espinas' },
  pajaro:            { nombre: 'Pájaro Hueso',      hoja: 'pajaro',            nivel: 9, vuela: true },
  goblin_knight:     { nombre: 'Goblin Caballero',  hoja: 'goblin_knight',     nivel: 11 },
  hongo:             { nombre: 'Hongo Gigante',     hoja: 'hongo',             nivel: 13, vel: .7, debil: 'fuego' },
  rana:              { nombre: 'Rana de Charca',    hoja: 'rana',              nivel: 14, debil: 'rayo' },
  goblin_centurion:  { nombre: 'Goblin Centurión',  hoja: 'goblin_centurion',  nivel: 15 },
  goblin_battlelord: { nombre: 'Goblin Señor',      hoja: 'goblin_battlelord', nivel: 17 },
  goblin_mage:       { nombre: 'Goblin Mago',       hoja: 'goblin_mage',       nivel: 19, dispara: true },
  esqueleto_arcano:  { nombre: 'Esqueleto Arcano',  hoja: 'esqueleto',         nivel: 20, tinte: '#c084fc', debil: 'luz' },
  ghoul_ardiente:    { nombre: 'Ghoul Ardiente',    hoja: 'ghoul_ardiente',    nivel: 22, vel: 1.2, debil: 'hielo' },
  goblin_samurai:    { nombre: 'Goblin Samurái',    hoja: 'goblin_samurai',    nivel: 25 },
  lagarto:           { nombre: 'Lagarto',           hoja: 'lagarto',           nivel: 26, vel: 1.2 },
  serpiente:         { nombre: 'Serpiente',         hoja: 'serpiente',         nivel: 27 },
  conejo:            { nombre: 'Conejo Salvaje',    hoja: 'conejo',            nivel: 28, vel: 1.4 },
  // Castillo del Rey Goblin (final de juego): el bestiario de siempre con
  // armaduras de la corte (tintes propios).
  guardia_real:      { nombre: 'Guardia Real',      hoja: 'goblin_guard',      nivel: 33, tinte: '#ffd84a' },
  caballero_negro:   { nombre: 'Caballero Negro',   hoja: 'goblin_knight',     nivel: 35, tinte: '#6b21a8', vel: 1.2 },
  esqueleto_real:    { nombre: 'Esqueleto Real',    hoja: 'esqueleto',         nivel: 36, tinte: '#ffd84a' },
  hechicero_corte:   { nombre: 'Hechicero de la Corte', hoja: 'hechicero',     nivel: 38, tinte: '#00eeff', dispara: true },
  berserker_goblin:  { nombre: 'Goblin Frenético',  hoja: 'goblin_battlelord', nivel: 39, tinte: '#ef4444', mec: 'furia' },
  // Cumbres del Ocaso (Nv 40-45)
  murcielago:        { nombre: 'Murciélago Vampiro', hoja: 'murcielago',     nivel: 41, vuela: true, alto: 58, debil: 'luz' },
  arana:             { nombre: 'Araña de Ceniza',    hoja: 'arana',          nivel: 42, vel: 1.25, alto: 40, debil: 'hielo' },
  esqueleto_capa:    { nombre: 'Esqueleto Errante',  hoja: 'esqueleto_capa', nivel: 43 },
  hellgato:          { nombre: 'Gato Infernal',      hoja: 'hellgato',       nivel: 44, vel: 1.45, alto: 50, debil: 'hielo' },
  // Cavernas Abisales (Nv 45-50)
  cangrejo:          { nombre: 'Cangrejo de Cristal', hoja: 'cangrejo',      nivel: 46, alto: 54 },
  saltador:          { nombre: 'Saltarín Abisal',    hoja: 'saltador',       nivel: 47, vel: 1.3, alto: 50 },
  pulpo:             { nombre: 'Pulpo Brujo',        hoja: 'pulpo',          nivel: 48, vuela: true, dispara: true, alto: 56 },
  cosa:              { nombre: 'Cosa del Pantano',   hoja: 'cosa',           nivel: 49, debil: 'fuego' },
  // Abismo Marino (Nv 50-55)
  pez:               { nombre: 'Piraña Abisal',      hoja: 'pez',            nivel: 51, vuela: true, alto: 40, debil: 'rayo' },
  pez_dardo:         { nombre: 'Pez Dardo',          hoja: 'pez_dardo',      nivel: 52, vuela: true, vel: 1.5, alto: 28 },
  baba:              { nombre: 'Babosa Abisal',      hoja: 'baba',           nivel: 53, vel: .8, alto: 58 },
  espectro:          { nombre: 'Espectro Marino',    hoja: 'espectro',       nivel: 54, vuela: true, dispara: true, debil: 'luz' },
  pez_grande:        { nombre: 'Pez Ogro',           hoja: 'pez_grande',     nivel: 55, vuela: true, alto: 60 },
  // Acantilados Magicos (Nv 55-60)
  zarigueya:         { nombre: 'Zarigüeya Salvaje',  hoja: 'zarigueya',      nivel: 56, vel: 1.35, alto: 46 },
  aguila:            { nombre: 'Águila de Tormenta', hoja: 'aguila',         nivel: 57, vuela: true, alto: 56 },
  fantasma_halo:     { nombre: 'Alma Errante',       hoja: 'fantasma_halo',  nivel: 58, vuela: true, dispara: true },
  paladin_goblin:    { nombre: 'Paladín Goblin',     hoja: 'goblin_lord',    nivel: 59, tinte: '#00eeff', debil: 'sombra' },
  acechador:         { nombre: 'Acechador del Éter', hoja: 'goblin_assassin',  nivel: 60, tinte: '#22d3ee', vel: 1.2, mec: 'parpadeo' },
  // Jefes: uno por zona, reaparecen solos cada cierto tiempo.
  jefe_sabueso:  { nombre: 'Sabueso Infernal',       hoja: 'hellhound',         nivel: 8,  jefe: true, alto: 110, hpX: 9, atkX: 1.4, w: 150, h: 70 },
  jefe_caballero:{ nombre: 'Rey Goblin Caballero',   hoja: 'goblin_knight',     nivel: 14, jefe: true, alto: 130, hpX: 16, atkX: 1.4, w: 70, h: 120, tinte: '#ff6444' },
  jefe_senor:    { nombre: 'Señor de la Guerra',     hoja: 'goblin_battlelord', nivel: 20, jefe: true, alto: 135, hpX: 18, atkX: 1.5, w: 70, h: 125, tinte: '#00ffcc' },
  jefe_ghoul:    { nombre: 'Ghoul Infernal',         hoja: 'ghoul_ardiente',    nivel: 26, jefe: true, alto: 130, hpX: 20, atkX: 1.5, w: 110, h: 120, tinte: '#ff9900', dispara: true },
  jefe_angel:    { nombre: 'Ángel Caído',            hoja: 'angel',             nivel: 32, jefe: true, alto: 150, hpX: 24, atkX: 1.6, w: 110, h: 140, vuela: true, dispara: true },
  jefe_rey:      { nombre: 'Rey Goblin',             hoja: 'goblin_lord',       nivel: 42, jefe: true, alto: 150, hpX: 26, atkX: 1.6, w: 70, h: 135, tinte: '#ffd84a', dispara: true },
  jefe_coloso:   { nombre: 'Coloso de Hueso',        hoja: 'coloso',            nivel: 48, jefe: true, alto: 165, hpX: 28, atkX: 1.6, w: 90, h: 150 },
  jefe_cangrejo: { nombre: 'Rey Cangrejo',           hoja: 'cangrejo',          nivel: 53, jefe: true, alto: 140, hpX: 30, atkX: 1.65, w: 130, h: 125, tinte: '#ff3cf0', dispara: true },
  jefe_leviatan: { nombre: 'Leviatán',               hoja: 'pez_grande',        nivel: 58, jefe: true, alto: 150, hpX: 32, atkX: 1.7, w: 170, h: 120, vuela: true, tinte: '#00eeff', dispara: true },
  jefe_dragon:   { nombre: 'Dragón Ancestral',       hoja: 'dragon',            nivel: 64, jefe: true, alto: 175, hpX: 36, atkX: 1.8, w: 170, h: 130, vuela: true, dispara: true },
  // ── Jefes de MAZMORRA (ver MAZMORRAS): su nivel lo pone la instancia y su
  // guion son las mecanicas del combate (zonas en el suelo, hechizos que se
  // pueden interrumpir, esbirros, enfurecer...).
  // Madriguera Goblin (Nv 6-16): la primera, para aprender las mecanicas.
  mz_hongo:      { nombre: 'Hongo Ancestral',       hoja: 'hongo',        nivel: 8, jefe: true, mazmorra: true, alto: 125, w: 100, h: 105, tinte: '#a3e635',
    guion: [
      { tipo: 'zona', nombre: 'Nube de Esporas', cada: 12000, primero: 6000, aviso: 2200, ancho: 260, donde: 'jefe', dano: 0.25, color: '#a3e635' },
      { tipo: 'adds', en: [0.5], k: 'goblin_normal', n: 2 },
    ] },
  mz_rana:       { nombre: 'Reina de la Charca',    hoja: 'rana',         nivel: 9, jefe: true, mazmorra: true, alto: 115, w: 110, h: 90, tinte: '#38bdf8',
    guion: [
      { tipo: 'cast', nombre: 'Croar Ensordecedor', cada: 14000, primero: 7000, dura: 2800, int: true, a: 'todos', aturde: 1500, dano: 0.12 },
      { tipo: 'zona', nombre: 'Charco Pegajoso', cada: 13000, primero: 9000, aviso: 2000, ancho: 190, donde: 'azar', n: 2, dano: 0.2, color: '#38bdf8' },
    ] },
  mz_cabecilla:  { nombre: 'Cabecilla de la Madriguera', hoja: 'goblin_centurion', nivel: 10, jefe: true, mazmorra: true, alto: 155, w: 75, h: 135, tinte: '#f97316',
    guion: [
      { tipo: 'embestida' },
      { tipo: 'zona', nombre: 'Pisotón', cada: 11000, primero: 5000, aviso: 2000, ancho: 240, donde: 'jefe', dano: 0.3, color: '#f97316' },
      { tipo: 'enrage', en: 0.3, atkX: 1.4 },
    ] },
  mz_guardian:   { nombre: 'Guardián Óseo',        hoja: 'esqueleto',    nivel: 20, jefe: true, mazmorra: true, alto: 150, w: 70, h: 135, tinte: '#d6d3d1',
    guion: [
      { tipo: 'zona', nombre: 'Golpe Sísmico', cada: 11000, primero: 6000, aviso: 1800, ancho: 300, donde: 'jefe', dano: 0.35, color: '#ff7a1a' },
      { tipo: 'adds', en: [0.5], k: 'esqueleto', n: 2 },
    ] },
  mz_bruja:      { nombre: 'Bruja de la Cripta',    hoja: 'hechicero',    nivel: 20, jefe: true, mazmorra: true, alto: 140, w: 80, h: 125, tinte: '#4ade80', dispara: true,
    guion: [
      { tipo: 'cast', nombre: 'Rayo de las Sombras', cada: 9000, primero: 5000, dura: 2500, int: true, a: 'objetivo', dano: 0.55 },
      { tipo: 'zona', nombre: 'Charco Venenoso', cada: 13000, primero: 8000, aviso: 1500, ancho: 200, donde: 'azar', n: 2, dano: 0.25, color: '#4ade80' },
      { tipo: 'adds', en: [0.6, 0.3], k: 'fantasma', n: 2 },
    ] },
  mz_senor:      { nombre: 'Señor de los Huesos',   hoja: 'coloso',       nivel: 22, jefe: true, mazmorra: true, alto: 180, w: 100, h: 160, tinte: '#a8a29e',
    guion: [
      { tipo: 'embestida' },
      { tipo: 'cast', nombre: 'Aplastar', cada: 14000, primero: 7000, dura: 2000, int: false, a: 'objetivo', dano: 0.5 },
      { tipo: 'zona', nombre: 'Lluvia de Huesos', cada: 10000, primero: 4000, aviso: 1600, ancho: 170, donde: 'jugadores', dano: 0.3, color: '#e5e7eb' },
      { tipo: 'enrage', en: 0.3, atkX: 1.5 },
    ] },
  mz_cangrejo:   { nombre: 'Cangrejo Acorazado',    hoja: 'cangrejo',     nivel: 38, jefe: true, mazmorra: true, alto: 140, w: 130, h: 125, tinte: '#60a5fa',
    guion: [
      { tipo: 'escudo', nombre: 'Caparazón', cada: 18000, primero: 9000, dura: 5000, reduce: 0.9 },
      { tipo: 'zona', nombre: 'Marea', cada: 12000, primero: 5000, aviso: 1600, ancho: 340, donde: 'jefe', dano: 0.35, color: '#38bdf8' },
    ] },
  mz_sirena:     { nombre: 'Sirena Abisal',         hoja: 'espectro',     nivel: 38, jefe: true, mazmorra: true, alto: 130, w: 70, h: 120, tinte: '#f0abfc', vuela: true, dispara: true,
    guion: [
      { tipo: 'cast', nombre: 'Canto Hipnótico', cada: 13000, primero: 6000, dura: 2500, int: true, a: 'todos', aturde: 2000, dano: 0.15 },
      { tipo: 'adds', en: [0.5], k: 'pez', n: 3 },
    ] },
  mz_kraken:     { nombre: 'Kraken',                hoja: 'pulpo',        nivel: 40, jefe: true, mazmorra: true, alto: 190, w: 150, h: 170, tinte: '#a855f7',
    guion: [
      { tipo: 'zona', nombre: 'Tentáculos', cada: 9000, primero: 4000, aviso: 1500, ancho: 150, donde: 'jugadores', dano: 0.3, color: '#a855f7' },
      { tipo: 'cast', nombre: 'Chorro de Tinta', cada: 13000, primero: 8000, dura: 2200, int: true, a: 'todos', dano: 0.35 },
      { tipo: 'adds', en: [0.7, 0.4], k: 'pulpo', n: 2 },
      { tipo: 'enrage', en: 0.25, atkX: 1.5 },
    ] },
  mz_caballero:  { nombre: 'Caballero Dracónico',   hoja: 'goblin_knight', nivel: 52, jefe: true, mazmorra: true, alto: 150, w: 75, h: 135, tinte: '#ef4444',
    guion: [
      { tipo: 'embestida' },
      { tipo: 'cast', nombre: 'Tajo Brutal', cada: 12000, primero: 6000, dura: 1800, int: false, a: 'objetivo', dano: 0.45 },
      { tipo: 'zona', nombre: 'Estandarte de Fuego', cada: 14000, primero: 9000, aviso: 1600, ancho: 240, donde: 'azar', n: 2, dano: 0.3, color: '#f97316' },
    ] },
  mz_archimago:  { nombre: 'Archimago Traidor',     hoja: 'hechicero',    nivel: 54, jefe: true, mazmorra: true, alto: 140, w: 80, h: 125, tinte: '#8b5cf6', dispara: true,
    guion: [
      { tipo: 'cast', nombre: 'Piroexplosión', cada: 9000, primero: 4000, dura: 2500, int: true, a: 'objetivo', dano: 0.5 },
      { tipo: 'zona', nombre: 'Runas Arcanas', cada: 11000, primero: 7000, aviso: 1500, ancho: 170, donde: 'jugadores', dano: 0.3, color: '#c084fc' },
      { tipo: 'adds', en: [0.5], k: 'hechicero_corte', n: 2 },
    ] },
  // Fortaleza Goblin (Nv 20-40)
  mz_capataz:    { nombre: 'Capataz Gruñido',       hoja: 'goblin_battlelord', nivel: 28, jefe: true, mazmorra: true, alto: 150, w: 75, h: 135, tinte: '#eab308',
    guion: [
      { tipo: 'embestida' },
      { tipo: 'zona', nombre: 'Pisotón', cada: 11000, primero: 6000, aviso: 1700, ancho: 280, donde: 'jefe', dano: 0.35, color: '#eab308' },
      { tipo: 'adds', en: [0.6, 0.3], k: 'goblin_peasant', n: 2 },
    ] },
  mz_chaman:     { nombre: 'Chamán de las Brasas',  hoja: 'goblin_mage',  nivel: 28, jefe: true, mazmorra: true, alto: 140, w: 70, h: 125, tinte: '#f97316', dispara: true,
    guion: [
      { tipo: 'cast', nombre: 'Bola de Fuego Mayor', cada: 8500, primero: 4500, dura: 2300, int: true, a: 'objetivo', dano: 0.5 },
      { tipo: 'zona', nombre: 'Lluvia de Brasas', cada: 12000, primero: 7000, aviso: 1500, ancho: 160, donde: 'jugadores', dano: 0.25, color: '#f97316' },
      { tipo: 'escudo', nombre: 'Escudo de Llamas', cada: 20000, primero: 12000, dura: 4000, reduce: 0.8 },
    ] },
  mz_rey_goblin: { nombre: 'Rey Goblin Barrigón',   hoja: 'goblin_lord',  nivel: 30, jefe: true, mazmorra: true, alto: 185, w: 100, h: 165, tinte: '#facc15',
    guion: [
      { tipo: 'cast', nombre: 'Grito de Guerra', cada: 15000, primero: 8000, dura: 2500, int: true, a: 'todos', aturde: 1800, dano: 0.15 },
      { tipo: 'zona', nombre: 'Martillazo', cada: 10000, primero: 5000, aviso: 1500, ancho: 260, donde: 'frente', dano: 0.4, color: '#facc15' },
      { tipo: 'adds', en: [0.5], k: 'goblin_samurai', n: 2 },
      { tipo: 'enrage', en: 0.25, atkX: 1.5 },
    ] },
  // Nido de la Reina Araña (Nv 40-58)
  mz_reina:      { nombre: 'Reina Araña',           hoja: 'arana',          nivel: 46, jefe: true, mazmorra: true, alto: 72, w: 110, h: 60, tinte: '#a3e635',
    guion: [
      { tipo: 'zona', nombre: 'Lluvia de Veneno', cada: 10000, primero: 5000, aviso: 1500, ancho: 170, donde: 'jugadores', dano: 0.3, color: '#a3e635' },
      { tipo: 'adds', en: [0.7, 0.4], k: 'arana', n: 2 },
      { tipo: 'escudo', nombre: 'Capullo de Seda', cada: 22000, primero: 12000, dura: 4000, reduce: 0.75 },
    ] },
  mz_liche:      { nombre: 'Liche Errante',         hoja: 'esqueleto_capa', nivel: 48, jefe: true, mazmorra: true, alto: 150, w: 70, h: 135, tinte: '#7dd3fc', dispara: true,
    guion: [
      { tipo: 'cast', nombre: 'Descarga de Escarcha', cada: 8000, primero: 4500, dura: 2200, int: true, a: 'objetivo', dano: 0.5 },
      { tipo: 'zona', nombre: 'Ventisca', cada: 13000, primero: 7500, aviso: 1600, ancho: 220, donde: 'azar', n: 3, dano: 0.28, color: '#7dd3fc' },
      { tipo: 'adds', en: [0.5], k: 'murcielago', n: 2 },
    ] },
  mz_cancerbero: { nombre: 'Cancerbero',            hoja: 'hellhound',      nivel: 50, jefe: true, mazmorra: true, alto: 130, w: 160, h: 100, tinte: '#f43f5e',
    guion: [
      { tipo: 'embestida' },
      { tipo: 'zona', nombre: 'Aliento Ígneo', cada: 10000, primero: 5000, aviso: 1500, ancho: 280, donde: 'frente', dano: 0.4, color: '#fb7185' },
      { tipo: 'cast', nombre: 'Aullido Infernal', cada: 15000, primero: 9000, dura: 2400, int: true, a: 'todos', aturde: 1800, dano: 0.15 },
      { tipo: 'enrage', en: 0.25, atkX: 1.5 },
    ] },
  mz_dragon:     { nombre: 'Dragón Carmesí',        hoja: 'dragon',       nivel: 58, jefe: true, mazmorra: true, alto: 200, w: 170, h: 140, tinte: '#dc2626', vuela: true, dispara: true,
    guion: [
      { tipo: 'zona', nombre: 'Aliento de Fuego', cada: 12000, primero: 7000, aviso: 2000, ancho: 560, donde: 'frente', dano: 0.5, color: '#ef4444' },
      { tipo: 'zona', nombre: 'Lluvia de Brasas', cada: 9000, primero: 4000, aviso: 1500, ancho: 160, donde: 'jugadores', dano: 0.25, color: '#f97316' },
      { tipo: 'adds', en: [0.66, 0.33], k: 'aguila', n: 2 },
      { tipo: 'enrage', en: 0.2, atkX: 1.6 },
    ] },
  // Banda: Santuario del Titán (Nv 60, de 1 a 10). 'junta': zona dorada que
  // hay que aguantar JUNTOS: el golpe vale dano x jugadores (hasta `junta`)
  // y se reparte entre los de dentro (bien hecho, cada uno recibe `dano`);
  // si no entra nadie, estalla sobre todos con `dano`. Ver tickMazmorra.
  mz_coloso_ab:  { nombre: 'Coloso Sísmico',        hoja: 'coloso',         nivel: 60, jefe: true, mazmorra: true, alto: 205, w: 110, h: 185, tinte: '#94a3b8',
    guion: [
      { tipo: 'embestida' },
      { tipo: 'zona', nombre: 'Pisotón Sísmico', cada: 11000, primero: 5000, aviso: 1700, ancho: 340, donde: 'jefe', dano: 0.4, color: '#94a3b8' },
      { tipo: 'zona', nombre: 'Roca Gigante', cada: 16000, primero: 9000, aviso: 2600, ancho: 190, donde: 'uno', junta: 3, dano: 0.4, color: '#facc15' },
      { tipo: 'enrage', en: 0.2, atkX: 1.5 },
    ] },
  mz_madre_baba: { nombre: 'Madre Babosa',          hoja: 'baba',           nivel: 60, jefe: true, mazmorra: true, alto: 165, w: 140, h: 145, tinte: '#4ade80',
    guion: [
      { tipo: 'zona', nombre: 'Charcos de Ácido', cada: 10000, primero: 4000, aviso: 1500, ancho: 190, donde: 'azar', n: 4, dano: 0.3, color: '#4ade80' },
      { tipo: 'adds', en: [0.75, 0.5, 0.25], k: 'baba', n: 2 },
      { tipo: 'escudo', nombre: 'Membrana Viscosa', cada: 21000, primero: 12000, dura: 4000, reduce: 0.8 },
    ] },
  mz_serafin:    { nombre: 'Serafín Corrupto',      hoja: 'angel',          nivel: 60, jefe: true, mazmorra: true, alto: 170, w: 120, h: 150, tinte: '#fbbf24', vuela: true, dispara: true,
    guion: [
      { tipo: 'cast', nombre: 'Juicio Final', cada: 14000, primero: 7000, dura: 2600, int: true, a: 'todos', aturde: 1500, dano: 0.4 },
      { tipo: 'zona', nombre: 'Plumas Ardientes', cada: 9000, primero: 4000, aviso: 1500, ancho: 160, donde: 'jugadores', dano: 0.28, color: '#fb923c' },
      { tipo: 'zona', nombre: 'Luz Purificadora', cada: 17000, primero: 11000, aviso: 2600, ancho: 190, donde: 'uno', junta: 3, dano: 0.4, color: '#fde047' },
      { tipo: 'adds', en: [0.5], k: 'fantasma_halo', n: 3 },
    ] },
  mz_titan:      { nombre: 'Titán del Abismo',      hoja: 'goblin_lord',    nivel: 60, jefe: true, mazmorra: true, alto: 250, w: 120, h: 225, tinte: '#4338ca', dispara: true,
    guion: [
      { tipo: 'embestida' },
      { tipo: 'zona', nombre: 'Puño del Abismo', cada: 10000, primero: 5000, aviso: 1500, ancho: 300, donde: 'frente', dano: 0.45, color: '#818cf8' },
      { tipo: 'cast', nombre: 'Ola de Corrupción', cada: 15000, primero: 8000, dura: 2500, int: true, a: 'todos', dano: 0.35 },
      { tipo: 'zona', nombre: 'Meteoro del Vacío', cada: 18000, primero: 12000, aviso: 2600, ancho: 190, donde: 'uno', junta: 3, dano: 0.45, color: '#facc15' },
      { tipo: 'adds', en: [0.66, 0.33], k: 'paladin_goblin', n: 2 },
      { tipo: 'enrage', en: 0.2, atkX: 1.7 },
    ] },
  // Jefe mundial: aparece cada 30 min en el Coliseo para TODOS los niveles.
  // Su daño es un % de la vida de cada jugador (no su ataque), asi un Nv 5 y
  // un Nv 60 pelean juntos; su vida crece con los jugadores conectados.
  jefe_mundial:  { nombre: 'Gran Duende Corrupto',   hoja: 'goblin_lord',       nivel: 30, jefe: true, mundial: true, alto: 230, w: 100, h: 200, tinte: '#5a0f96', dispara: true },
  // Rotan con el Gran Duende cada media hora (MUNDIALES): mismas reglas y premios.
  mundial_tormenta: { nombre: 'Dragón de la Tormenta', hoja: 'dragon',          nivel: 30, jefe: true, mundial: true, alto: 210, w: 170, h: 150, tinte: '#38bdf8', dispara: true },
  mundial_coloso:   { nombre: 'Coloso de Obsidiana',   hoja: 'coloso',          nivel: 30, jefe: true, mundial: true, alto: 240, w: 120, h: 220, tinte: '#7c2d12', dispara: true },
  // Asedio de la Fortaleza del Nucleo (Abismo de Eter, 3D). No van al bestiario
  // ni a la Torre (asedio: true); su vida la pone el asedio.
  puerta_nucleo:    { nombre: 'Puerta del Núcleo',     hoja: 'coloso',          nivel: 50, jefe: true, asedio: true, alto: 165, w: 90, h: 150 },
  guardian_nucleo:  { nombre: 'Guardián del Núcleo',   hoja: 'coloso',          nivel: 50, jefe: true, asedio: true, alto: 165, w: 90, h: 150, tinte: '#a78bfa', atkX: 1.6 },
};

// nivel: para las mazmorras, que se ajustan al nivel del grupo.
export function statsMonstruo(key, nivel) {
  const m = MONSTRUOS[key];
  const L = nivel || m.nivel;
  // 2-dic-2026 (dueño): un Nv 33 mataba de un golpe a un Nv 52. Desde el Nv 5 la vida sube hasta
  // casi el doble en el Nv 25 (jefes, +30%) y la XP baja hasta el 60% en el Nv 20. La defensa y la
  // diferencia de nivel las aplica el servidor (mitigaMon / topeGolpeMon).
  const a = Math.min(1, Math.max(0, (L - 5) / 20)), ax = Math.min(1, Math.max(0, (L - 5) / 15));
  const hp = Math.round((30 + 15 * L) * (m.hpX || 1) * (1 + (m.jefe ? 0.3 : 0.9) * a));
  // 6+4L mataba a un nivel 1 en 6 golpes de un Nv3. Con 4+3L seguia siendo
  // facil morir: el ataque crecia mas rapido que la vida del jugador y desde
  // Nv 20 un monstruo de tu nivel te tumbaba en ~10 golpes. Con 4+2,4L (y la
  // vida a +30/nivel) uno de tu nivel necesita ~20 golpes en todo el juego.
  // 3-dic-2026 (dueño: «no hacen mucho daño, más difícil pero no tanto»): con 4+2,4L un guerrero aguantaba
  // ~27 golpes de uno de su nivel y un mago ~14 (sin equipo). Desde el Nv 5 el ataque sube hasta +30% en
  // el Nv 15 (jefes +15%: ya tienen embestida y mecánicas): ~20 y ~11 golpes. Los novatos (Nv < 5), igual.
  const ad = Math.min(1, Math.max(0, (L - 5) / 10));
  const atk = Math.round((4 + 2.4 * L) * (m.atkX || 1) * (1 + (m.jefe ? 0.15 : 0.3) * ad));
  const xp = Math.round((5 + 4 * L) * (m.jefe ? 12 : 1) * (1 - 0.4 * ax));
  const oro = Math.round((2 + 2 * L) * (m.jefe ? 25 : 1));
  return {
    hp, atk, xp, oro,
    vel: (m.vel || 1) * (m.jefe ? 1.5 : 1.1),
    w: m.w || (m.vuela ? 40 : 38), h: m.h || (m.vuela ? 40 : 56),
    alto: m.alto || 62,
  };
}

// ── DEFENSA DE LOS MONSTRUOS ── (solo la usa el servidor; el cliente puede mostrarla)
// Defensa: hasta un 38% menos de daño en Nv 53+. Nivel: cada nivel que el monstruo te saca por
// encima de 2 resta un 12% (minimo, el 6% de tu daño; v489). ignora: parte de la defensa que se salta el arma.
export function mitigaMon(nvMon, nvJug, ignora) {
  const def = Math.min(0.38, Math.max(0, (nvMon - 5) * 0.008)) * (1 - (ignora || 0));
  const dif = nvMon - nvJug;
  // v489: cada nivel de más resta un 12 % (antes 9 %) y el mínimo baja al 6 % (antes 12 %): uno de Nv 25 ya no se
  // tumba con paciencia siendo Nv 8 (le hacías el 26 % de tu daño; ahora el 13 %).
  return (1 - def) * (dif > 2 ? Math.max(0.06, Math.pow(0.88, dif - 2)) : 1);
}
// Lo maximo que un solo golpe le quita a un monstruo comun (fraccion de su vida). Nunca se borra de un toque
// a uno de tu nivel o mas. Los novatos (monstruos de menos de Nv 10) siguen igual.
export const topeGolpeMon = (nvMon, nvJug) => nvMon < 10 ? 1 : nvMon - nvJug >= 5 ? 0.2 : nvMon - nvJug >= -3 ? 0.4 : 1;
// XP segun la diferencia: uno muy superior no paga mas que uno de tu nivel +5; los muy inferiores, menos.
export function xpPorNivel(nvMon, nvJug) {
  const dif = nvMon - nvJug;
  if (dif > 5) return (5 + 4 * (nvJug + 5)) / (5 + 4 * nvMon);
  return dif < -10 ? Math.max(0.2, 1 - 0.08 * (-dif - 10)) : 1;
}

// ── PROGRESION DEL JUGADOR ──
// Hasta el 10 igual que siempre (aprender a jugar); desde ahi cada nivel pide
// un 6 % mas por nivel pasado el 10: el 60 cuesta 4 veces lo de antes
// (25-oct-2026: el dueño pidio un camino al 60 largo, con premio real).
// v514: XP_RITMO hace todo el camino 1,7× más largo y, pasado el 60, cada nivel pide un 2 % más por nivel.
export const XP_RITMO = 1.7;
export function xpParaSubir(nivel) { return Math.round(XP_RITMO * 40 * Math.pow(nivel, 1.5) * (nivel <= 10 ? 1 : 1 + (nivel - 10) * 0.06) * (nivel > 60 ? 1 + (nivel - 60) * 0.02 : 1)); }
// MAESTRIA (despues del nivel 60): la XP ya no se tira. Cada nivel de
// maestria pide la mitad de la XP de un nivel 60 y da oro; cada 5, un objeto
// epico. No da estadisticas (nada de ventaja en PvP), es progreso y botin.
export const MAESTRIA_XP = Math.round(40 * Math.pow(60, 1.5) * 0.5);
// El oro de cada barra crece hasta la maestria 60 (4.500) y alli se queda:
// sin tope, a maestria 200 una barra pagaba mas que toda la caza que la llena
// y con tan pocos jugadores el oro dejaba de valer algo.
export const premioMaestria = n => ({ oro: 1500 + 50 * Math.min(n, 60), item: n % 5 === 0 ? 2 : 0 });
// XP de descanso (como en WoW): estar fuera del juego acumula experiencia
// extra que duplica la de cada caza hasta gastarse. 8% de tu nivel por hora
// fuera (desde la primera hora), con un tope de 1,5 niveles. Un motivo
// amable para volver al dia siguiente, sin castigar a quien no puede.
export const DESCANSO_POR_HORA = 0.08;
export const DESCANSO_MAX = 1.5;
export function descansoGanado(nivel, msFuera) {
  const horas = msFuera / 3600000;
  return horas < 1 ? 0 : Math.round(xpParaSubir(nivel) * DESCANSO_POR_HORA * horas);
}
export function statsJugador(nivel, skin, eq, clase, espec, tal, runas, arma) {
  const b = (SKINS[skin] && SKINS[skin].buffs) || {};
  const ru = bonoRunas(runas);
  const e = bonoEquipo(eq);
  const cj = bonoConjuntos(eq);
  const cl = CLASES[clase];
  const m = (cl && cl.mod) || { hp: 1, def: 1, atk: 1, crit: 0 };
  const sp = (nivel >= ESPEC_NIVEL && especDe(clase, espec) && especDe(clase, espec).mod) || {};
  const t = { tal };
  return {
    maxHp: Math.round((100 + 30 * (nivel - 1) + (b.bonusHp || 0) * Math.max(1, Math.floor(nivel / 5)) + e.hp) * m.hp * (sp.hp || 1) * (1 + talento(t, 'vida')) * (1 + cj.hp) * (1 + ru.hp)),
    atk: Math.round((10 + 3 * (nivel - 1) + e.atk) * (b.atkMult || 1) * m.atk * (sp.atk || 1) * (1 + talento(t, 'fuerza')) * (1 + cj.atk) * (1 + ru.atk)),
    def: Math.floor((Math.floor(nivel * 1.5) + e.def + armaDe({ arma, clase }).def) * m.def * (sp.def || 1) * (1 + talento(t, 'defensa')) * (1 + cj.def) * (1 + ru.def) * (b.defMult || 1)),
    crit: 0.12 + e.crit + m.crit + (sp.crit || 0) + talento(t, 'critico') + cj.crit + (b.critBonus || 0),
    recMax: recursoMax(clase, nivel),
  };
}

// ── CLASES ──
// Cada clase tiene su recurso, su papel en el grupo y 7-8 habilidades que se
// aprenden al subir de nivel. El ataque basico (Z) sigue siendo el combo de
// siempre para los de cuerpo a cuerpo; los magos y sacerdotes disparan con
// su vara al objetivo. Las habilidades van APARTE del ataque basico: gastan
// recurso y comparten un tiempo global de reutilizacion (GCD) de 1 s.
export const GCD_MS = 1000;
export const RECURSOS = {
  mana:    { nombre: 'Maná',    color: '#3b82f6' },
  ira:     { nombre: 'Ira',     color: '#ef4444' },
  energia: { nombre: 'Energía', color: '#facc15' },
};
export function recursoMax(clase, nivel) {
  const cl = CLASES[clase];
  if (!cl) return 0;
  return cl.recurso === 'mana' ? 100 + 12 * (nivel - 1) : 100;
}
// mod: multiplicadores de vida, defensa, ataque y critico extra.
// amenaza: cuanto odio genera su daño (el guerrero hace de tanque).
export const CLASES = {
  guerrero: {
    nombre: 'Guerrero', rol: 'Tanque', color: '#c79c6e', recurso: 'ira', icono: '../iconos/hab_S_Sword15', basico: 'melee',
    mod: { hp: 1.2, def: 1.25, atk: 1, crit: 0 }, amenaza: 2,
    desc: 'Aguanta los golpes y protege al grupo. Gana Ira al pegar y al recibir daño, y la gasta en golpes brutales.',
  },
  mago: {
    nombre: 'Mago', rol: 'Daño a distancia', color: '#69ccf0', recurso: 'mana', icono: '../iconos/hab_S_Fire03', basico: 'vara',
    mod: { hp: 0.85, def: 0.7, atk: 1.12, crit: 0 }, amenaza: 1,
    desc: 'Fuego, escarcha y arcano desde lejos. Frágil, pero nada pega tan fuerte como una Bola de Fuego.',
  },
  sacerdote: {
    nombre: 'Sacerdote', rol: 'Sanador', color: '#f5f5f5', recurso: 'mana', icono: '../iconos/hab_S_Holy03', basico: 'vara',
    mod: { hp: 0.95, def: 0.9, atk: 1, crit: 0 }, amenaza: 1,
    desc: 'Cura, protege con escudos y devuelve la vida a los caídos. Ningún grupo sobrevive sin uno.',
  },
  picaro: {
    nombre: 'Pícaro', rol: 'Daño cuerpo a cuerpo', color: '#fff569', recurso: 'energia', icono: '../iconos/hab_S_Dagger02', basico: 'melee',
    mod: { hp: 1, def: 1, atk: 1.08, crit: 0.05 }, amenaza: 1,
    desc: 'Sigilo, venenos y puntos de combo. Acumula combos con golpes rápidos y remata con Tajo del Otorongo.',
  },
};
// ── ESPECIALIZACIONES ──
// Desde Nv 10 cada clase elige una de dos (como las "specs" de WoW). Se
// cambia gratis, fuera de combate. mod: multiplicadores de vida/defensa/
// ataque y critico extra; hab: daño extra de habilidades concretas; cura:
// multiplicador de curas y escudos; costo: habilidades mas baratas.
export const ESPEC_NIVEL = 10;
export const ESPECS = {
  guerrero: {
    armas:      { nombre: 'Puño de Piedra', icono: '../iconos/tal_puno', rol: 'Daño',    desc: '+15% de daño y el Golpe del Puma cuesta 10 de Ira.', mod: { atk: 1.15 }, costo: { golpe_heroico: 10 } },
    proteccion: { nombre: 'Muralla',    icono: '../iconos/tal_muralla', rol: 'Tanque',  desc: '+15% de vida, +20% de defensa y +50% de amenaza: el tanque del grupo.', mod: { hp: 1.15, def: 1.2 }, amenaza: 1.5 },
  },
  mago: {
    fuego:    { nombre: 'Fuego',    icono: '../iconos/tal_fuego', rol: 'Daño',    desc: '+8% de crítico; Bola de Fuego y Lluvia de Meteoros hacen +20%.', mod: { crit: 0.08 }, hab: { bola_fuego: 1.2, meteoros: 1.2 } },
    escarcha: { nombre: 'Escarcha', icono: '../iconos/tal_escarcha',  rol: 'Control', desc: 'La Helada de la Puna congela el doble y hace +50%; +10% de vida y +15% de defensa.', mod: { hp: 1.1, def: 1.15 }, hab: { nova: 1.5 }, raiz: 2 },
  },
  sacerdote: {
    sagrado: { nombre: 'Luz del Inti', icono: '../iconos/tal_inti',   rol: 'Sanador', desc: 'Tus curas y escudos son un 25% más fuertes.', cura: 1.25 },
    sombras: { nombre: 'Sombra de la Luna', icono: '../iconos/tal_luna', rol: 'Daño',    desc: '+20% de daño y la Maldición del Supay hace +50%, pero curas un 20% menos.', mod: { atk: 1.2 }, hab: { dolor: 1.5 }, cura: 0.8 },
  },
  picaro: {
    asesinato: { nombre: 'Veneno de Víbora', icono: '../iconos/tal_vibora', rol: 'Daño', desc: '+5% de crítico y el Tajo del Otorongo hace +25%.', mod: { crit: 0.05 }, hab: { eviscerar: 1.25 } },
    combate:   { nombre: 'Navaja',    icono: '../iconos/tal_navaja',  rol: 'Daño', desc: '+10% de daño y la energía vuelve un 25% más rápido.', mod: { atk: 1.1 }, energia: 1.25 },
  },
};
export const especDe = (clase, espec) => (ESPECS[clase] && ESPECS[clase][espec]) || null;

// ── TALENTOS ──
// Desde Nv 10, cada nivel da 1 punto para repartir (51 a Nv 60). Cada
// talento tiene 8 rangos (80 en total): al tope no alcanza para todo, asi
// que hay que elegir. Reiniciarlos cuesta oro.
export const TALENTO_NIVEL = 10;
export const TALENTO_MAX = 8;
export const TALENTOS = [
  { id: 'fuerza',    nombre: 'Fuerza',       icono: '../iconos/tal_fuerza', por: 0.02, txt: '+2% de ataque' },
  { id: 'vida',      nombre: 'Vitalidad',    icono: '../iconos/tal_vida',  por: 0.03, txt: '+3% de vida' },
  { id: 'critico',   nombre: 'Precisión',    icono: '../iconos/tal_precision',   por: 0.01, txt: '+1% de crítico' },
  { id: 'defensa',   nombre: 'Armadura',     icono: '../iconos/tal_armadura', por: 0.03, txt: '+3% de defensa' },
  { id: 'celeridad', nombre: 'Celeridad',    icono: '../iconos/tal_celeridad', por: 0.03, txt: '-3% de recarga de habilidades' },
  { id: 'sabiduria', nombre: 'Sabiduría',    icono: '../iconos/tal_sabiduria', por: 0.08, txt: '+8% de regeneración de maná, ira o energía' },
  { id: 'sanacion',  nombre: 'Sanación',     icono: '../iconos/tal_sanacion',  por: 0.04, txt: '+4% a tus curas y escudos' },
  { id: 'fortuna',   nombre: 'Fortuna',      icono: '../iconos/ic_oro', por: 0.03, txt: '+3% de oro de los monstruos' },
  { id: 'erudicion', nombre: 'Erudición',    icono: '../iconos/ic_libro',    por: 0.02, txt: '+2% de experiencia' },
  { id: 'agilidad',  nombre: 'Agilidad',     icono: '../iconos/tal_agilidad',  por: 0.02, txt: '+2% de velocidad al caminar' },
];
// Tres talentos que encajan con cada rol ('_' = aun sin especializacion).
export const TALENTOS_SUGERIDOS = {
  guerrero:  { _: ['fuerza', 'vida', 'critico'], armas: ['fuerza', 'critico', 'celeridad'], proteccion: ['vida', 'defensa', 'fuerza'] },
  mago:      { _: ['fuerza', 'critico', 'sabiduria'], fuego: ['fuerza', 'critico', 'celeridad'], escarcha: ['vida', 'defensa', 'celeridad'] },
  sacerdote: { _: ['sanacion', 'sabiduria', 'vida'], sagrado: ['sanacion', 'sabiduria', 'celeridad'], sombras: ['fuerza', 'critico', 'celeridad'] },
  picaro:    { _: ['fuerza', 'critico', 'agilidad'], asesinato: ['critico', 'fuerza', 'celeridad'], combate: ['fuerza', 'celeridad', 'critico'] },
};
export const talentosSugeridos = (clase, espec) => { const c = TALENTOS_SUGERIDOS[clase] || {}; return c[espec] || c._ || []; };
export const puntosTalento = nivel => Math.max(0, nivel - TALENTO_NIVEL + 1);
export const talentosLibres = (nivel, tal) => Math.max(0, puntosTalento(nivel) - Object.values(tal || {}).reduce((a, b) => a + b, 0));
// v563: reparte los puntos libres: primero los tres de su rol, por igual; al llenarse, vida, defensa, fuerza y lo demás.
export function repartoTalentos(clase, espec, tal, nivel) {
  const r = { ...(tal || {}) }, rol = talentosSugeridos(clase, nivel >= ESPEC_NIVEL ? espec : null);
  let n = talentosLibres(nivel, r);
  const cabe = id => (r[id] || 0) < TALENTO_MAX;
  while (n > 0) {
    const l = rol.filter(cabe);
    const id = l.length ? l.reduce((a, b) => (r[b] || 0) < (r[a] || 0) ? b : a) : ['vida', 'defensa', 'fuerza', 'critico', 'celeridad', ...TALENTOS.map(t => t.id)].find(cabe);
    if (!id) break;
    r[id] = (r[id] || 0) + 1; n--;
  }
  return r;
}
export const costoReinicioTalentos = nivel => 100 * nivel;
// Bonus de un talento (0 si no tiene rangos).
export function talento(c, id) {
  const t = TALENTOS.find(x => x.id === id);
  return t ? t.por * Math.min(TALENTO_MAX, ((c && c.tal) || {})[id] || 0) : 0;
}

// ── MONTURAS ──
// Se compran con oro al Mercader y se invocan en 1,5 s fuera de combate (no
// en mazmorras ni en el Coliseo). Atacar, usar una habilidad o recibir un
// golpe te baja. dy: cuanto se eleva el jinete sobre la montura.
export const MONTURAS = {
  lagarto:   { nombre: 'Lagarto del Desierto', hoja: 'lagarto',   nv: 20, precio: 8000,   vel: 1.5, alto: 48, dy: 22 },
  conejo:    { nombre: 'Conejo Saltarín',      hoja: 'conejo',    nv: 20, precio: 8000,   vel: 1.5, alto: 40, dy: 24 },
  sapo:      { nombre: 'Sapo Gigante',         hoja: 'rana',      nv: 25, precio: 15000,  vel: 1.55, alto: 74, dy: 30 },
  hellgato:  { nombre: 'Gato Infernal',        hoja: 'hellgato',  nv: 35, precio: 35000,  vel: 1.7, alto: 44, dy: 22 },
  hellhound: { nombre: 'Sabueso de Guerra',    hoja: 'hellhound', nv: 40, precio: 60000,  vel: 1.8, alto: 52, dy: 26 },
  aguila:    { nombre: 'Águila Real',          hoja: 'aguila',    nv: 50, precio: 150000, vel: 1.9, alto: 70, dy: 38, tinte: '#d4a24a' },
  dragon:    { nombre: 'Dragón Ancestral',     hoja: 'dragon',    nv: 60, precio: 300000, vel: 2,   alto: 84, dy: 40 },
  // No se vende: se gana venciendo al Titan de la banda en 3 semanas.
  abismo:    { nombre: 'Murciélago del Abismo', hoja: 'murcielago', nv: 60, precio: 0, banda: true, vel: 2, alto: 76, dy: 30 },
  // No se vende: se gana superando el piso TORRE.montura de la Torre del Duende.
  torre:     { nombre: 'Lagarto de la Torre',   hoja: 'lagarto',   nv: 10, precio: 0, torre: true, vel: 1.8, alto: 52, dy: 23, tinte: '#c084fc' },
};
export const MONTAR_MS = 1500;
// Colores del nombre (solo se ven, no dan nada): metas de oro a largo plazo
// que todos ven sobre tu duende. 'arcoiris' cambia de color.
export const TINTES = {
  oro:       { nombre: 'Oro Duende', color: '#ffd84a', nv: 10, precio: 20000 },
  esmeralda: { nombre: 'Esmeralda',  color: '#34d399', nv: 20, precio: 40000 },
  rubi:      { nombre: 'Rubí',       color: '#fb7185', nv: 30, precio: 60000 },
  amatista:  { nombre: 'Amatista',   color: '#c084fc', nv: 40, precio: 100000 },
  arcoiris:  { nombre: 'Arcoíris',   color: 'arcoiris', nv: 60, precio: 500000 },
};
// Novedades: al entrar, a quien no las vio en este dispositivo se le
// enseñan una vez (lo nuevo para los que vuelven). La mas reciente arriba;
// subir 'n' al añadir una.
// ── APARIENCIA DEL DUENDE (editor del mundo 3D) ──
// Solo cara, cuerpo, altura y pelo (estilo y color): la ropa sale de la skin
// y el casco/sombrero, de la clase. El servidor guarda c.look ya limpio.
export const APARIENCIA = {
  cara: ['Clásica', 'Pecosa', 'Cicatriz', 'Bigotes', 'Barba', 'Ojos grandes'],
  cuerpo: ['Delgado', 'Normal', 'Robusto'],
  altura: { min: 0.9, max: 1.12, paso: 0.01 },
  pelo: ['Calvo', 'Corto', 'Cresta', 'Coleta', 'Melena', 'Moño', 'Rastas', 'Puntas'],
  colorPelo: ['#2b1d14', '#6b3f1f', '#c98a3c', '#e8d27a', '#d9442b', '#f4f4f4', '#3b82f6', '#a855f7'],
  // Disfraces como la mascota $DUENDE en las imagenes del dueño (solo estetica; tapan el tocado de clase).
  disfraz: ['Ninguno', 'Pirata', 'Vampiro', 'Momia', 'Militar', 'Campesino', 'Bruja'],
};
export const DISFRAZ_ID = ['', 'pirata', 'vampiro', 'momia', 'militar', 'campesino', 'bruja'];
export const LOOK_BASE = { cara: 0, cuerpo: 1, altura: 1, pelo: 1, colorPelo: 1, disfraz: 0 };
// Deja solo valores validos (lo que llegue del cliente no se cree tal cual).
export function limpiarLook(l) {
  l = l && typeof l === 'object' ? l : {};
  const ent = (v, n, d) => (Number.isInteger(v) && v >= 0 && v < n ? v : d);
  const alt = typeof l.altura === 'number' && Number.isFinite(l.altura) ? Math.round(Math.min(APARIENCIA.altura.max, Math.max(APARIENCIA.altura.min, l.altura)) * 100) / 100 : 1;
  return {
    cara: ent(l.cara, APARIENCIA.cara.length, LOOK_BASE.cara),
    cuerpo: ent(l.cuerpo, APARIENCIA.cuerpo.length, LOOK_BASE.cuerpo),
    altura: alt,
    pelo: ent(l.pelo, APARIENCIA.pelo.length, LOOK_BASE.pelo),
    colorPelo: ent(l.colorPelo, APARIENCIA.colorPelo.length, LOOK_BASE.colorPelo),
    disfraz: ent(l.disfraz, APARIENCIA.disfraz.length, 0),
  };
}

// Version del juego: la misma N que los ?v= de los HTML/JS y la cache dq-vN de
// sw.js (las sube todas juntas `node tools/version.mjs N`). El servidor la manda
// en 'bienvenido': un cliente con una N menor se recarga solo cuando es seguro.
export const VERSION = 568;

// Tienda de la portada (index.html, js/tienda-portada.js): recuerda en ESTE navegador que skins
// tiene el duende, solo para marcar «Ya la tienes». No es autoridad de nada: la compra la valida
// el servidor. Escribe solo si cambio (el 'yo' llega muchas veces). Lo llaman CLASSIC y ORIGINS.
export function anotarMisSkins(yo) {
  try {
    if (!yo || !Array.isArray(yo.skins) || typeof localStorage === 'undefined') return;
    const v = JSON.stringify({ s: yo.skins.filter(k => typeof k === 'string').slice(0, 60), k: String(yo.skin || ''), n: String(yo.nombre || '').slice(0, 24) });
    if (anotarMisSkins.u === v) return;
    anotarMisSkins.u = v;
    localStorage.setItem('dq_mis_skins', v);
  } catch (e) {}
}

// gancho (opcional): la frase que ve en ORIGINS quien vuelve (tira diaria y aviso tras actualizar);
// sin gancho se usa el primer item. Siempre lo que GANA un jugador que vuelve, nunca un arreglo para novatos ni algo tecnico.
// solo3d: true en los parches que solo cambian ORIGINS (CLASSIC no abre la ventana y el aviso de Telegram solo va a quien juega en 3D).
export const NOVEDADES = [
  { n: 310, fecha: '1 ene 2027', items: [
    'Jefes Supremos: desde el nivel 70, el Coloso de Hueso, el Rey Cangrejo, el Leviatán y el Dragón Ancestral salen a tu nivel, en 2D y en 3D.',
    'Dan cuatro veces la experiencia y el doble de oro de un jefe de su nivel, y sueltan equipo de tu nivel con más opciones de que sea épico.',
    'Salen si todos los que están cerca son de nivel 70 o más. Si hay alguien de menos nivel, aparece el jefe de siempre para que pueda cumplir su misión.',
  ] },
  { n: 309, fecha: '1 ene 2027', items: [
    'CLASSIC (2D): desde el nivel 61 aparecen monstruos ancestrales de tu nivel en Cumbres, Cavernas, Abismo y Acantilados. Llevan borde dorado, aguantan más y dan el doble de experiencia.',
    'Con ellos puedes volver a conseguir equipo de tu nivel y cumplir la caza del día en el 2D, hasta el nivel 100.',
    'Si compartes zona con un duende mucho más alto que tú, sus ancestrales ya no te atacan, salvo que les pegues primero (2D y 3D).',
  ] },
  { n: 308, fecha: '31 dic 2026', items: [
    'Cacerías de leyenda: después del Dragón Ancestral, el Guardia Tito te sigue dando misiones. Son 12, con 4 jefes, y al terminar la última vuelven a empezar.',
    'Si ya habías terminado la historia, tu primera cacería te está esperando.',
    'CLASSIC (2D): a los tres últimos jefes la flecha te manda un nivel más tarde, para que llegues mejor preparado.',
  ] },
  { n: 307, fecha: '31 dic 2026', solo3d: true, items: [
    'ORIGINS (3D): los disparos de los jefes de zona, que no se pueden esquivar caminando, te quitan menos vida. El Leviatán y el Rey Cangrejo ya se pueden ganar al nivel en que te llega su misión.',
    'Cuando limpias un campamento, la flecha y la luz te llevan al siguiente en vez de dejarte esperando.',
  ] },
  { n: 306, fecha: '31 dic 2026', solo3d: true, items: [
    'ORIGINS (3D): si una valla, una mesa o una roca te corta el paso, tu duende la rodea solo. Antes se quedaba pegado empujando.',
    'En el celular, la cuenta de tu misión se lee completa mientras peleas.',
    'Los avisos «Presúmelo» y «Juegas como invitado» esperan a que termine la pelea, y un enemigo que dejaste atrás ya no ocupa la pantalla.',
  ] },
  { n: 305, fecha: '29 dic 2026', items: [
    'Desde el nivel 12, si tienes 3 o más puntos de talento sin usar, el juego te avisa. Toca «Repartir por mí» y tu duende gana ataque, vida y defensa según su clase. También funciona en CLASSIC.',
    'El Libro tiene el mismo botón «Repartir por mí» en ORIGINS (3D) y en CLASSIC (2D). Si prefieres elegir tú, toca «Elegir yo».',
    'ORIGINS (3D): la tarjeta «¡Buen trabajo hoy!» ya no sale con monstruos cerca.',
  ] },
  { n: 304, fecha: '29 dic 2026', solo3d: true, items: [
    'ORIGINS (3D): en el celular, los iconos de arriba ya no tapan la ficha del enemigo. «Más» está siempre en la primera fila.',
    'ORIGINS (3D): el disparo de los jefes que atacan de lejos, como el Ghoul Infernal o el Ángel Caído, pega menos. Esquiva sus golpes rojos y lleva pociones.',
    'ORIGINS (3D): los encargos de cazar o recoger te señalan dónde hacerlo, y la luz de tu duende sigue la forma del suelo de noche.',
  ] },
  { n: 303, fecha: '29 dic 2026', items: [
    'CLASSIC (2D): cuando cumples tu misión lejos de casa, el botón «Al pueblo» te lleva de vuelta en 3 segundos. Úsalo sin enemigos encima: un golpe lo corta.',
    'CLASSIC (2D): si un vecino pide el mismo monstruo que tu misión, la flecha te lleva primero con él y cobras los dos premios con la misma caza.',
    'ORIGINS (3D) en el celular: al llegar a tu misión, ATACAR lleva a tu duende hasta el monstruo que buscas.',
    'ORIGINS (3D): el aviso de una invasión que aún no empieza ya no tapa tu misión.',
  ] },
  { n: 302, fecha: '29 dic 2026', items: [
    'Rondas de entrenamiento: si tu misión pide un enemigo muy fuerte para ti, cada 12 monstruos de tu altura te dan oro, experiencia y una poción. Verás tu cuenta en el recuadro de la misión.',
    'CLASSIC (2D): mientras subes de nivel, la flecha te lleva con los vecinos de la zona: pides su encargo, lo cazas y vuelves a cobrar.',
    'CLASSIC (2D) en el celular: si un pájaro o un fantasma vuela sobre ti, toca la espada y tu duende salta y le pega.',
    'ORIGINS (3D): mientras subes de nivel, la luz amarilla sigue la historia de tu zona en vez de mandarte siempre al mismo campamento.',
  ] },
  { n: 301, fecha: '29 dic 2026', items: [
    'Si tu misión pide un enemigo muy fuerte para ti (como el Sabueso Infernal), el juego te dice hasta qué nivel subir y la flecha te lleva a cazar algo a tu medida.',
    'ORIGINS (3D): en el celular, el recuadro de la misión se lee entero y el aviso de misión nueva sale al momento.',
  ] },
  { n: 300, fecha: '28 dic 2026', solo3d: true, items: [
    'ORIGINS (3D): hasta el nivel 4, los élites raros (en Navidad, el Krampus de los Andes) y sus esbirros no te atacan si tú no empiezas. Si les pegas, se defienden.',
  ] },
  { n: 299, fecha: '28 dic 2026', items: [
    'CLASSIC (2D) en el celular: si tocas la espada y el monstruo está a unos pasos, tu duende va hasta él y le pega. Un toque, un golpe; si mueves el joystick, mandas tú.',
    'CLASSIC (2D): el recuadro del enemigo ya no se queda con uno que dejaste lejos: muestra al que estás golpeando.',
    'CLASSIC (2D): empezar es más claro. La invitación al 3D, las historias y la fiesta esperan a que termines tus dos primeras misiones, y la ventana de Tito es más corta al principio.',
  ] },
  { n: 298, fecha: '28 dic 2026', solo3d: true, gancho: 'En el celular, toca ATACAR y tu duende va solo hasta el monstruo cercano y le pega.', items: [
    'En el celular, si tocas ATACAR y el monstruo está a unos pasos, tu duende va hasta él y le pega. Un toque, un golpe; si mueves el joystick, mandas tú.',
    'Empezar es más fácil: de día hasta el nivel 5, menos botones y avisos en las dos primeras misiones, y primero el premio de la misión y luego las alas.',
    'En el celular, la tarjeta de historia ya no tapa ATACAR en plena pelea: se guarda y vuelve cuando terminas.',
  ] },
  { n: 297, fecha: '28 dic 2026', items: [
    'Los monstruos que faltaban ya se mueven con esqueleto: el Fantasma, el Espectro y el Alma flotan con la tela ondeando y estiran los brazos para atacar; la Babosa se arrastra y se lanza hacia delante.',
    'El Hongo camina con sus raíces, el Ojo Saltarín se aplasta y rebota, el Acechador corre con sus tentáculos y el Cangrejo de Cristal golpea con la pinza. La Araña de Amatista, en DUENDE CAZADOR; el Ángel Caído bate las alas en CLASSIC (2D).',
  ] },
  { n: 296, fecha: '28 dic 2026', items: [
    'La Rana y el Sapo avanzan a saltos: se agachan, empujan con las patas de atrás y caen con las manos. La Piraña y el Pez Dardo nadan doblando el cuerpo y muerden.',
    'En CLASSIC (2D), el Dragón camina con sus cuatro patas y aletea. En DUENDE CAZADOR, el Dragón Místico ondula en el aire de la cabeza a la cola.',
  ] },
  { n: 295, fecha: '28 dic 2026', items: [
    'La Araña camina con sus ocho patas y levanta las de delante para atacar; el Cangrejo pisa con cada pata y golpea con la pinza.',
    'La Serpiente se desliza ondulando y lanza la mordida; el Pulpo avanza con sus tentáculos y ataca con el orbe. En CLASSIC (2D) y en DUENDE CAZADOR.',
  ] },
  { n: 294, fecha: '28 dic 2026', items: [
    'Diez monstruos más caminan, corren y atacan moviendo brazos y piernas. En CLASSIC (2D): Chamán, Goblin Bomba, Errante con su farol, La Cosa, Ghoul, Nigromante, Pez Ogro con su cola y Conejo.',
    'En DUENDE CAZADOR también se mueven así el Reno y la Chinchilla de fuego.',
  ] },
  { n: 293, fecha: '28 dic 2026', items: [
    'Los monstruos de cuatro patas caminan, galopan y saltan al ataque moviendo cada pata: Sabueso, Gato Infernal, Zarigüeya y Lagarto, en CLASSIC (2D) y en DUENDE CAZADOR.',
    'Los voladores baten las alas de verdad y se lanzan en picada con las garras: Águila, Pájaro Hueso y Murciélago; el Halcón de Roca, en DUENDE CAZADOR.',
  ] },
  { n: 292, fecha: '28 dic 2026', items: [
    'Ocho monstruos más se mueven con articulaciones en CLASSIC (2D): Campesino, Guardia, Escudero, Caballero, Samurái, Mago, Coloso y Rey Goblin. Todos menos el Coloso también en DUENDE CAZADOR.',
    'Cada arma pega a su manera: las lanzas y el trinche embisten de punta, los báculos se inclinan y el Coloso descarga los dos puños.',
    'Arreglado: la portada de DUENDE CAZADOR podía trabarse al pasar algunos monstruos.',
  ] },
  { n: 291, fecha: '28 dic 2026', items: [
    'DUENDE CAZADOR y CLASSIC (2D): el Goblin, el Esqueleto y el Asesino ahora se mueven con articulaciones: caminan y corren doblando rodillas y codos, respiran cuando están quietos y levantan el arma para golpear. En CLASSIC también el Centurión y el Señor de la Guerra.',
    'Arte nuevo para el Murciélago (en los dos juegos), el Halcón de Roca (Cazador) y el Centurión y el Esqueleto Errante (CLASSIC).',
  ] },
  { n: 290, fecha: '28 dic 2026', items: [
    'DUENDE CAZADOR y CLASSIC (2D): la Lagartija (y el Rey Lagarto del Desierto), el Espectro, el Coloso y el Señor de la Guerra goblin tienen arte nuevo.',
  ] },
  { n: 289, fecha: '28 dic 2026', items: [
    'CLASSIC (2D): en celulares que van lentos, el minimapa, el tutorial y los avisos del jefe mundial y de los eventos ya no se pueden quedar congelados.',
  ] },
  { n: 288, fecha: '27 dic 2026', items: [
    'CHICHA WARS: la Temporada 2 también viste al chichero. El Chalán de paso sale gratis en el nivel 12 del pase, y el Inti Raymi en el nivel 27 del pase premium.',
  ] },
  { n: 287, fecha: '27 dic 2026', items: [
    'CHICHA WARS: en la última semana de la temporada, el pase te avisa cuántos días quedan para cobrar tus premios y qué trajes trae la siguiente.',
  ] },
  { n: 286, fecha: '27 dic 2026', items: [
    'DUENDE CAZADOR y CLASSIC (2D): el Pulpo Hechicero (que también es el Gran Pulpo de la Costa), el Alma, el Ojo Saltarín y la Piraña tienen arte nuevo.',
  ] },
  { n: 285, fecha: '27 dic 2026', items: [
    'DUENDE CAZADOR: zona nueva, la Costa de Chancay, en la playa al atardecer. Tiene cangrejos, pulpos, pirañas, sapos y halcones, y un jefe nuevo: el Gran Pulpo de Chancay. Se abre al vencer al Gran Sabueso del Apu.',
    'DUENDE CAZADOR: completar el bestiario de la Costa da su insignia y 1500 monedas, como en las demás zonas.',
  ] },
  { n: 284, fecha: '27 dic 2026', items: [
    'DUENDE CAZADOR y CLASSIC (2D): el Hongo, la Rana y la Babosa, los primeros monstruos que encuentras, tienen arte nuevo y más detallado.',
  ] },
  { n: 283, fecha: '27 dic 2026', items: [
    'DUENDE CAZADOR y CLASSIC (2D): el Fantasma y el Pez Ogro tienen arte nuevo, más detallado y más aterrador.',
  ] },
  { n: 282, fecha: '27 dic 2026', items: [
    'CLASSIC (2D): los cuatro personajes del Pueblo Duende están pintados de nuevo: el Mercader Grumo con su mochila, el Guardia Tito con armadura, el Sabio Hechicero con su báculo y la Artesana Lila con su runa. Respiran y te miran al pasar.',
  ] },
  { n: 281, fecha: '27 dic 2026', items: [
    'CHICHA WARS: el 1 de enero empieza la Temporada 2 del pase, «Carnaval de la Chicha». Trae cuatro trajes nuevos: Carnaval de Cajamarca y Marinera norteña (gratis), y Diablada de Puno y Reina del Sol (premium). También tiene 10 desafíos nuevos, que cuentan desde que empieza la temporada.',
    'CHICHA WARS: al empezar la temporada, el pase vuelve a cero y las skins que ya ganaste se quedan. Si el pase te da una skin que ya tienes, recibes 1500 monedas.',
    'DUENDE CAZADOR: los botones del inicio (Colección, Ranking, Insignias, Tienda y Pase) llevan iconos pintados.',
  ] },
  { n: 280, fecha: '27 dic 2026', items: [
    'CLASSIC (2D): las plantas y vetas de cada zona ya no son un icono flotando: ahora son arbustos de hierbas y rocas con mineral pintadas en pixel art. En las zonas de Nv 30 o más se ven como Flor de Luna y Mithril.',
  ] },
  { n: 279, fecha: '27 dic 2026', items: [
    'CHICHA WARS: las 7 skins tienen su propio traje pintado (Fiesta patronal, Invierno de puna, Reina de la chicha, Chichera dorada, Danzante de tijeras, Pescador de Chancay y Pirata del Callao), en la tienda y en el puesto.',
  ] },
  { n: 278, fecha: '27 dic 2026', items: [
    'CLASSIC (2D): los botones Inicio y 3D del menú también tienen su dibujo pintado. Ya no queda ningún botón con dibujo simple.',
  ] },
  { n: 277, fecha: '27 dic 2026', items: [
    'ORIGINS (3D): los botones Base y Diario del explorador ya tienen su dibujo pintado, igual que en CLASSIC.',
  ] },
  { n: 276, fecha: '23 dic 2026', items: [
    'CLASSIC (2D): la barra y el menú tienen botones pintados nuevos y parejos (Hechizos, Social, Piedra de Hogar, Suerte y facción, Guía, Novedades, Mi cuenta, Mi casa, Diario del explorador, Pantalla limpia, mTON y Modo Dios).',
  ] },
  { n: 275, fecha: '23 dic 2026', items: [
    'Habilidades con arte nuevo: Muralla Inca, Estallido del Inti, Pisotón del Apu, Anillo de Fuego y Nube de Veneno.',
    'Mazmorras: el Templo Hundido, el Nido de la Reina Araña, la Ciudadela del Dragón, el Santuario del Titán y la Torre del Duende tienen su propia imagen.',
  ] },
  { n: 274, fecha: '23 dic 2026', items: [
    'Más arte nuevo: las 8 alas, los 10 talentos, las 8 especializaciones, los efectos (Muralla Inca, Caparazón, Bendición, maldiciones), la Flor de Luna, la Esencia Abisal y las runas tienen icono propio.',
    'En el 3D, la tienda de alas ya muestra cada par de alas en vez de un punto de color.',
    'Arreglado: en el 2D, los iconos del libro de hechizos podían quedarse en blanco.',
  ] },
  { n: 273, fecha: '23 dic 2026', items: [
    'Equipo con arte nuevo: los 25 cascos, armaduras, botas, anillos y amuletos están pintados a mano y por fin se parecen a su nombre (chullo, yelmo rúnico, escamas de dragón…).',
    'Armas: Katana, Dagas, Odachi y Chispa con su propio dibujo (antes las Dagas y la Odachi usaban el de la Katana).',
  ] },
  { n: 272, fecha: '22 dic 2026', items: [
    'Chicha Wars más justo: el oro que cambias se desbloquea jugando (25 por minuto, hasta 1000 al día) y el ranking de oleadas ya no acepta récords imposibles.',
    'Duende Cazador: al vencer a un jefe, remate en cámara lenta con «¡JEFE VENCIDO!» y una lluvia de chispas.',
    'Casa: nuevo mueble, el Ropero tallado (2D y 3D).',
  ] },
  { n: 271, fecha: '22 dic 2026', items: [
    'Celular en horizontal (ORIGINS): el menú ⋯ abierto ya no tapa los botones de saltar y volar, y el botón para cerrarlo ya no queda escondido.',
    'Arreglos pequeños: el 2D ya no pide dos imágenes que no existían y la vibración espera a tu primer toque.',
  ] },
  { n: 270, fecha: '22 dic 2026', items: [
    'Chat con historial: al abrirlo (Enter o el botón del chat) ves los últimos 80 mensajes y puedes subir para leer lo que te perdiste. Cerrado se ve igual que antes y no tapa el juego.',
    'Los mensajes que llegan sin que mires el chat salen como un numerito rojo en el botón del chat.',
  ] },
  { n: 269, fecha: '19 dic 2026', items: [
    'Más muebles modelados en 3D para tu casa: chimenea de piedra con fuego y velas en la repisa, maceta con flores, farol de pie, muñeco de práctica y vitrina de trofeos.',
  ] },
  { n: 268, fecha: '19 dic 2026', items: [
    'Muebles nuevos modelados en 3D para tu casa: cama con frazada andina (y la cama real en morado y oro), sillas con cojín y respaldo, y un librero lleno de libros con su vela.',
  ] },
  { n: 267, fecha: '19 dic 2026', items: [
    'De noche los muebles de tu casa 3D ya no se ven negros: tienen luz cálida de hogar y las velas brillan.',
  ] },
  { n: 266, fecha: '19 dic 2026', items: [
    'Laderas y cerros del 3D con roca pintada: vetas cálidas, grietas y manchas de liquen en vez de un gris parejo.',
  ] },
  { n: 265, fecha: '19 dic 2026', items: [
    'Caminos del 3D pintados: el empedrado tiene ahora el color de piedras de verdad y una orilla de tierra apisonada que se mete en la hierba.',
  ] },
  { n: 264, fecha: '19 dic 2026', items: [
    'Suelo del mundo 3D pintado a mano: la hierba, la roca y el empedrado tienen nuevas texturas pintadas, con manchas de tierra, tréboles y hierba amarilla.',
  ] },
  { n: 263, fecha: '19 dic 2026', items: [
    'Casa 3D arreglada: en ladera el suelo ya no atraviesa el piso (antes media casa se veía gris y el duende caminaba sobre la tierra).',
    'Muebles modelados: mesa, taburetes, baúl, yunque y horno de barro son ahora los mismos modelos del pueblo; las esquinas libres llevan barriles, cajones y velas.',
  ] },
  { n: 262, fecha: '18 dic 2026', items: [
    'Casa 3D por dentro más bonita: los muebles de madera tienen veta pintada y sombra junto al suelo, el piso es de tablas con veta.',
    'Las paredes por dentro llevan friso de madera con una franja andina, y cada mueble deja su sombra en el piso.',
  ] },
  { n: 261, fecha: '18 dic 2026', items: [
    '🎨 Arte nuevo en «Mi base»: las defensas (empalizada, muros, torres), las herramientas en sus tres niveles (piedra, hierro, mithril), el lingote, la fogata, el cofre, el armero y el banco de forja.',
  ] },
  { n: 260, fecha: '18 dic 2026', items: [
    '🛡 Armero en tu casa: guarda las armaduras, cascos, botas y joyas que no usas. Ahí no se gastan ni se pierden (12, 24 o 40 según el tamaño de tu casa).',
    '🔨 Banco de forja en tu herrería: eliges qué pieza forjar, sale a tu nivel y con más suerte que el botín (hasta 6 % de legendario con la herrería al máximo).',
    '⚒️ Cada pieza forjada cuesta lingotes del taller, cristal y oro. Puedes forjar de 3 a 5 por día según el nivel de tu herrería.',
  ] },
  { n: 259, fecha: '18 dic 2026', items: [
    '🏡 Parcelas: cada base es una parcela propia fuera de la aldea. Nadie puede construir encima de la tuya (hay que alejarse unos 54 m de otra base).',
    '🗺️ En el mapa grande ves las parcelas de todos con el nombre de su dueño; la tuya, en dorado.',
    '🚩 En el mundo, las parcelas de los demás tienen estacas con banderín y un cartel «Parcela de …».',
    '📍 Si ya tenías base y nunca elegiste sitio, se te dio una parcela libre cerca de la aldea. Puedes mudarla cuando quieras.',
  ] },
  { n: 258, fecha: '18 dic 2026', items: [
    '⬆ ¡Nivel máximo 100! Los Desafíos, la banda y reforjar siguen abriendo a nivel 60. El premio de chicha sigue siendo para quien llega a nivel 60.',
    '⏳ Subir de nivel ahora es más largo, y del 60 al 100 todavía más: cada nivel se gana de verdad.',
    '⚜ Monstruos ancestrales en ORIGINS: en Cumbres, Cavernas, Abismo y Acantilados, si pasas del nivel 60, muchos monstruos nacen a tu nivel (hasta 100), dorados, más duros y con más premio.',
    '🏆 Logros nuevos: Duende Ancestral (nivel 80) y Leyenda Centenaria (nivel 100).',
  ] },
  { n: 257, fecha: '18 dic 2026', items: [
    '🔨 Durabilidad en ORIGINS: tu arma se gasta al vencer monstruos y tu equipo al recibir golpes (al caer, todo pierde un 8 %). Cuanto mejor es la pieza (nivel, rareza, conjunto, forja), más aguanta.',
    '🛠 A 0 no pierdes nada: la pieza queda ROTA (no da sus estadísticas; el arma pega un 40 % menos) hasta que la repares en Inventario → Equipo.',
    '🏡 Repara en tu base con oro y mineral, o en el pueblo por el doble de oro.',
  ] },
  { n: 256, fecha: '18 dic 2026', items: [
    '🏰 Base de la hermandad: la base del líder es la sede. Desde la ventana de la hermandad viajas a ella cuando el líder está en línea.',
    '📦 Cofre común de la hermandad: todos pueden dar materiales desde su base o la sede. Los miembros sacan hasta 40 al día; el líder y los oficiales, sin tope. Se ve quién dio y quién sacó.',
    '🚨 Si asaltan la base de un compañero, te sale un aviso para ir a ayudar. Si la base resiste, quien defendía cerca cobra la mitad del oro del dueño y la gesta de la hermandad suma puntos.',
  ] },
  { n: 255, fecha: '18 dic 2026', items: [
    '💼 Bolsa al morir (Nv 5+): si caes fuera del pueblo y de tu base, sueltas el 20 % de la madera, el mineral, las hierbas y el pescado que llevas. Solo tú puedes recogerla (tecla E) durante 15 minutos; sale en el mapa con una luz blanca.',
    '📦 Cofre de tu casa: guarda tus materiales en Mi base y no los perderás nunca. El equipo, el oro y lo comprado no se sueltan jamás.',
  ] },
  { n: 254, fecha: '18 dic 2026', items: [
    '📜 Planos de los jefes: al vencer a un jefe del mundo 3D puedes llevarte un plano (más seguro en la cueva, y el jefe mundial siempre da uno).',
    '🛡 Plano del Muro de hierro: el muro más duro (2200 de vida). 🔥 Plano de la Torre de fuego: quema a todos los asaltantes de alrededor.',
    '⚙ Lingotes de hierro nuevos en el Taller (5 mineral + 1 madera) para construir las piezas de los planos.',
  ] },
  { n: 253, fecha: '18 dic 2026', items: [
    '🧱 Construye pieza por pieza en tu base: empalizadas, muros de piedra y torres de flechas, donde quieras dentro de tu terreno (Mi base → Construir pieza por pieza). R gira, Enter coloca.',
    '🏹 Las torres disparan a los asaltantes y a quien te persiga hasta tu casa. Los monstruos tienen que tumbar las piezas para pasar.',
    '🔨 Junto a una pieza dañada pulsa E para repararla. Quitarla te devuelve la mitad del material.',
  ] },
  { n: 252, fecha: '18 dic 2026', items: [
    '🪓 Herramientas: hacha (madera), pico (mineral y cristal) y hoz (hierba). Fórjalas en el Taller de tu base: de piedra, de hierro y de mithril.',
    '⛏ Cada nivel da más material por golpe, recoges más rápido y, con hierro y mithril, encuentras más materiales raros.',
  ] },
  { n: 251, fecha: '18 dic 2026', items: [
    '🌙 Noche peligrosa: de noche los monstruos comunes del mundo abierto pegan un 15 % más (en el pueblo no). Un aviso arriba te lo recuerda.',
    '🔥 Fogata de piedra para tu base (Taller: 4 tablas + 3 adobes): de noche, en tu base, la noche no te alcanza y recuperas vida rápido.',
    '🍖 Asado del duende en la cocina (2 pescado + 2 madera): +10 % de daño durante 30 min, hasta 3 al día.',
  ] },
  { n: 250, fecha: '17 dic 2026', items: [
    '🛏 Revive en tu casa: si tu casa tiene la cama de descanso y el muro en pie, al caer puedes elegir «Revivir en mi casa» y despiertas dentro, a salvo. La cama tarda 2 minutos en volver a estar lista.',
    '🏠 Tu casa en el mapa grande: casita dorada con la distancia y si revives allí.',
    '✨ Una columna de luz dorada sobre tu casa: la ves de lejos y se apaga al llegar.',
  ] },
  { n: 249, fecha: '17 dic 2026', items: [
    '🪤 Trampas de púas más bonitas en ORIGINS: troncos, tierra, cuerda y estacas con punta de hierro que saltan al herir. Las gastadas pierden estacas y oscurecen la punta.',
    '⌨️ Ponlas o afílalas en el mundo: acércate al aro dorado (o a una gastada) junto a tu casa y pulsa E. Ya no tapan la puerta ni las macetas.',
    '🐌 Las púas también frenan al monstruo que hieren, y te defienden de cualquiera que te persiga hasta tu casa, no solo en los asaltos.',
  ] },
  { n: 248, fecha: '17 dic 2026', items: [
    '🎨 El Taller de tu base tiene arte nuevo: cada material (tablas, adobes, tejas, vidrio y trampas de púas) y cada parte de la casa (puerta, ventanas, techo, muro, cama, altar y cocina) tiene su retrato pintado.',
  ] },
  { n: 247, fecha: '17 dic 2026', items: [
    '🪤 ¡TRAMPAS DE PÚAS! Hazlas en el Taller de tu base (4 madera y 3 mineral) y ponlas desde «Mi base»: hasta 8 alrededor del muro de tu casa.',
    '⚔️ Hieren a los asaltantes que golpean tu muro (8 % de su vida por segundo) y se gastan con el uso: cuantas menos estacas les quedan, más gastadas están.',
  ] },
  { n: 246, fecha: '17 dic 2026', items: [
    '🚪 Tu casa en ORIGINS ya tiene PUERTA de verdad: tablas con bandas de hierro y tirador dorado. Se cierra sola cuando llega un asalto.',
    '🔓 Puedes abrirla o cerrarla con el botón de la barra del asalto. Ojo: si la dejas abierta, los monstruos entran por ella y dentro ya no estás a salvo.',
  ] },
  { n: 245, fecha: '17 dic 2026', items: [
    '🧱 Asaltos: ahora las paredes de tu casa DEFIENDEN de verdad. Los monstruos no pueden entrar (ni por la puerta) mientras el muro aguante: se quedan afuera golpeándolo.',
    '⚔️ Pelea desde dentro: pégate a la pared y golpéalos a través del muro sin salir de tu casa. Si lo rompen, entran a buscarte.',
  ] },
  { n: 244, fecha: '17 dic 2026', items: [
    '⚔️ ORIGINS: ¡ASALTOS A TU BASE! Desde el Nv 5, a veces llegan 2 oleadas de monstruos que golpean el muro de tu casa. Mientras el muro aguante, dentro estás a salvo; si lo rompen, ya no. Sal a pelear: vencerlos da oro y adobe, tablas y tejas.',
    '🧱 Repara el muro desde «Mi base» con adobe y tablas del Taller. El «Muro de adobe» le da +50 % de vida, y una casa más grande, un muro más fuerte.',
    '🔥 ¿Con ganas de pelea? Toca «¡Que vengan!» en «Mi base» y el asalto llega cuando quieras.',
  ] },
  { n: 243, fecha: '17 dic 2026', items: [
    '🛡️ ORIGINS: tu casa ahora es un REFUGIO. Si entras por la puerta, los monstruos dejan de perseguirte y no te pueden hacer daño. Sal cuando estés listo para pelear.',
    '🪑 ORIGINS: muebles de la casa rehechos con mucho más detalle: cama con cabecera tallada y frazada andina, mesa con mantel, frutero, olla y sillas con respaldo, librero con libros, chimenea con leños ardiendo, cofre con candado que brilla, caballete con un paisaje de los Andes y más.'
  ] },
  { n: 242, fecha: '17 dic 2026', items: [
    '🏠 ORIGINS: ya puedes ENTRAR a tu casa. Tiene puerta, piso de tablas, paredes de adobe y, al cruzar la puerta, el techo se esconde para que veas por dentro.',
    '🪑 Tus muebles aparecen dentro de la casa 3D y se acomodan solos. En «Mi base» → «Muebles de tu casa» los construyes, pones, guardas o amplías la casa (hasta 11 × 8 m).',
    '🪵 Base más bonita: cerco de troncos con mojones de piedra y flores, portada con techito de tejas, faroles y macetas, y camino de piedra a la puerta. Ya no quedan árboles secos dentro.',
    '🎉 Tienda de la fiesta con más cosas: Farol de la fiesta (+10 % de XP 1 hora), Pergamino del sabio (descanso), Cofre de materiales y Pack de pociones. Cada objeto dice cuántos te quedan hoy.',
    '🎨 Iconos nuevos para las monedas de todas las fiestas y para los objetos de la tienda.',
    '🐞 Si el juego falla en tu celular, ahora nos llega el aviso para arreglarlo (también en CLASSIC).'
  ] },
  { n: 241, fecha: '16 dic 2026', items: [
    'ORIGINS: tu base ya tiene Taller. Convierte madera, mineral, hierba y cristal en tablas, adobes, tejas y vidrio.',
    'Casa por partes: puerta tallada, ventanas de vidrio, techo de tejas, muro de adobe, cama, altar del Cántaro y cocina de barro. Se ven por fuera y suben el confort.',
    'Cada día en tu casa: duerme para ganar XP de descanso, ora en el altar para tener +8 % de XP durante 60 min y cocina sopa para conseguir pociones.',
    'El cartel de tu base muestra tu nombre y tus corazones, y tu base sale en el minimapa (de lejos, con la distancia).',
    'Visitas: en «Mi base» → Ver bases puedes ir a las bases de quienes están jugando y darles un corazón.',
  ] },
  { n: 240, fecha: '16 dic 2026', items: [
    'Duende Cazador: 8 héroes nuevos en la tienda (pestaña HÉROES), cada uno con sus corazones, su daño y su poder: Caballero de Hierro, Duende Noel, Dragón Escarlata, Samurái Carmesí, Rey Calavera, Guardián Glaciar, Caballero del Vacío y Paladín del Sol. Se compran con monedas de caza',
    'Duende Cazador: armas arrojadizas que caen de los monstruos raros y de los jefes: arco, kunai, shuriken, lanza, bastón de caramelo y la bomba de los jefes (daño en área). Mientras tengas munición, GOLPE las lanza',
    'Duende Cazador: el Trébol de la suerte (30 s de puntos y monedas dobles por captura) y 6 monstruos nuevos: Reno Navideño, Chinchilla de Fuego, Halcón de Roca, Araña de Amatista, Sapo Gigante (su salto suelta una onda: sáltala) y Dragón Místico',
  ] },
  { n: 239, fecha: '16 dic 2026', items: [
    'ORIGINS: construye donde quieras. Tu base ya no está pegada a la aldea: puedes fundarla en cualquier sitio del mundo abierto, siempre fuera de la aldea (Mi base → Mudar tu base → Elegir sitio). Todo lo que construiste se va contigo',
    'Dentro de tu terreno, cada construcción se coloca y se gira a tu gusto (Colocar): verde si cabe, roja si no. R gira y Enter la deja',
    'El terreno de tu base queda despejado de árboles y matas (los recursos se quedan). La base de fábrica pasa fuera de la aldea',
  ] },
  { n: 238, fecha: '16 dic 2026', items: [
    'Duende Cazador: los jefes ya no solo lanzan cocos. Cada zona tiene sus ataques avisados: lluvia (busca el hueco), embestida (salta o usa el impulso), terremoto (salta la onda) y abanico (pasa entre los rayos). Con media vida se enfurecen',
    'Botón «Mi casa» en el menú de CLASSIC y «Mi base» en ORIGINS: te lleva a tu base y abre la ventana de construir',
  ] },
  { n: 237, fecha: '16 dic 2026', items: [
    'ORIGINS: las casas, torres y puestos del pueblo y de tu base tienen texturas pintadas nuevas: sillares de piedra, tablas de madera, tejas de barro y desgaste con musgo',
  ] },
  { n: 236, fecha: '16 dic 2026', items: [
    'Arreglo: en el Abismo de Éter, al dar el primer paso tras entrar por el portal, el juego te sacaba del sitio. Ya no',
    'Arreglo: en las islas del Abismo había partes que se cruzaban en un sentido y en el otro no. El suelo ya es continuo',
    'La Cueva de los Goblins se repone 20 min después de vencer al Rey (el portal te dice cuánto falta). Abrir otra sin acabarla pide 5 min',
  ] },
  { n: 235, fecha: '16 dic 2026', items: [
    'CLASSIC: los monstruos de Nv 8+ ahora tienen ataques especiales avisados, como en ORIGINS',
    'Embestida (franja roja): corren hacia ti; salta por encima o apártate. Tajo (media luna roja): ponte a su espalda o aléjate',
    'Cántico (anillo verde): curan a los suyos; aturde o silencia al curandero para cortarlo',
    'Los monstruos heridos entran en furia («¡Furioso!») y pegan más rápido también en CLASSIC',
  ] },
  { n: 234, fecha: '16 dic 2026', items: [
    'NUEVOS poderes de área: Pisotón del Apu (Guerrero Nv 15, daña y aturde), Anillo de Fuego (Mago Nv 12) y Nube de Veneno (Pícaro Nv 12, envenena)',
    'ORIGINS: la barra tiene una casilla más (tecla 0). El Sacerdote ya ve su Estallido del Inti, que ahora también cura en el 3D',
    'Enemigos más listos: 17 monstruos más cargan en línea, barren en abanico, disparan o curan a los suyos',
    'Los monstruos heridos entran en furia («¡Furioso!») y atacan más rápido: remátalos pronto',
  ] },
  { n: 233, fecha: '16 dic 2026', items: [
    'Combate más justo en ORIGINS: esquivar ahora se recarga en 2,4 s. Ya no se puede esquivar cada golpe: elige bien cuándo',
    'Los monstruos que te sacan varios niveles atacan más seguido y aguantan más tus golpes. Sube de nivel antes de ir a zonas altas',
    'Contra uno muy superior, la esquiva perfecta te salva del golpe pero ya no da crítico ni recurso',
  ] },
  { n: 232, fecha: '15 dic 2026', items: [
    'Tu casa y tu base, con arte nuevo pintado al estilo del duende: adobe, techos de ichu y piedra inca',
    'Los 18 muebles y las 5 estructuras (en sus 3 niveles) tienen dibujo propio. El patio mira a la sierra con andenes',
    'NUEVO en ORIGINS: tu base a las afueras del pueblo, junto al estandarte esmeralda. Tu casa y tus estructuras crecen igual que en CLASSIC',
    'Acércate y toca «Mi base» para construir, recoger y entrenar desde el 3D',
  ] },
  { n: 231, fecha: '15 dic 2026', items: [
    'NUEVO: tu base. La puerta trasera de tu casa lleva a tu patio',
    'Construye y mejora 5 estructuras: Huerto (hierba), Leñera (madera), Herrería (mineral), Estanque (pescado) y Corral',
    'Producen solas hasta 12 horas: vuelve y toca «Recoger». Suben hasta el nivel de tu casa',
    'El Corral entrena a tus criaturas una vez al día: +1 nivel (hasta tu nivel)',
    'Tus visitas también pueden pasear por tu patio. 3 títulos nuevos',
  ] },
  { n: 230, fecha: '15 dic 2026', items: [
    'NUEVO: Taller del Herrero. Diseña tu arma propia desde Nv 5: nombre, forma, color de hoja y empuñadura, y material',
    '9 formas (espada, sable, mandoble, sierra, hacha, maza, lanza, bastón y tumi ceremonial) y 10 materiales que brillan distinto',
    'Los materiales de leyenda (Muki, Pishtaco, Sirena, Ukuku y Chullachaqui) se abren cazando a esa leyenda',
    'Solo cambia el aspecto: tu daño sigue siendo el de tu arma y su forja. Los demás la ven en el 2D y en el 3D',
    'Ábrelo con /arma, en Tienda → Forja o desde el Diario (F7)',
  ] },
  { n: 229, fecha: '15 dic 2026', items: [
    'NUEVO: la Casa del Duende. En el pueblo hay una puerta «Tu casa» (o escribe /casa)',
    'Construye muebles con oro, madera, mineral y cristal: cama, fogón con chicha, chimenea, árbol de Navidad, ventana, bandera del Perú y más (18 en total)',
    'Amplía de Choza a Casa de Adobe y a Casona de Chancay para tener más sitio',
    'El confort de tu casa te da una bendición diaria: hasta +15% de experiencia por 60 minutos',
    'Visita casas de otros con /casa Nombre y regálales un corazón. La vitrina de trofeos muestra tus leyendas',
  ] },
  { n: 228, fecha: '15 dic 2026', items: [
    'Leyendas del Perú: el Muki, el Pishtaco, la Sirena de Chancay, el Ukuku y el Chullachaqui despiertan pocas veces, cada uno en su zona y solo de noche, con lluvia o con nieve. La primera vez que vences a una, se une a tus criaturas y te da su título.',
    'Diario del explorador (F7 o el botón del libro): tus leyendas, secretos y runas, con pistas en verso para lo que te falta.',
    'Capítulos del Cántaro: cada semana una historia nueva con 3 pasos, en CLASSIC y ORIGINS. Al terminarla: XP, oro y un objeto.',
    'Meta de la comunidad: todos juntos cazan 2.500 monstruos en la semana. Al llegar despierta un jefe mundial y quien aportó abre un cofre.',
    'Secretos nuevos: charla muchas veces con el Duende de Chancay (ahora cuenta chistes) y baila con 3 amigos a la vez… Y si te quedas 5 minutos quieto, tu duende se duerme.',
  ] },
  { n: 227, fecha: '15 dic 2026', items: [
    'Arreglado: en las montañas de ORIGINS el duende, los monstruos y la cámara ya no se meten dentro de la tierra (a veces quedaban hasta 5 m bajo el suelo).',
    'Arreglado: un error del fondo de CLASSIC que podía salir sin parar al girar el celular o volver a la pestaña.',
  ] },
  { n: 226, fecha: '15 dic 2026', items: [
    'Monstruos de ORIGINS (3D) articulados: goblins, esqueletos, caballeros, jefes y demás doblan rodillas y codos al andar, correr y atacar, y los de cuatro patas doblan cada pata al trotar y galopar. El arma ahora cuelga del codo.',
  ] },
  { n: 225, fecha: '13 dic 2026', items: [
    'Monstruos del CLASSIC con movimiento articulado: al andar mueven piernas y brazos por separado, quietos respiran y al pegarte se lanzan con un zarpazo. Son los mismos monstruos del Duende Cazador.',
  ] },
  { n: 224, fecha: '12 dic 2026', items: [
    'Pantalla limpia en el 2D: en el Menú (o con F4) quitas misiones, avisos, letreros y nombres para jugar con la pantalla despejada. Siguen los textos de pelea y el del NPC que tienes delante.',
  ] },
  { n: 223, fecha: '12 dic 2026', items: [
    'Duende Cazador: tu duende y sus skins ya mueven las piernas al correr, levantan el pie, balancean la espada y el escudo, y al estar quietos respiran y mueven las orejas.',
    'Pase de temporada: nueva vitrina «Skins de la temporada», con todas las skins de pago que aún no tienes, su precio y una destacada que cambia cada mes. En ORIGINS (3D) puedes probártelas gratis antes de decidir; «Ver» te lleva directo a la skin en la tienda.',
  ] },
  { n: 222, fecha: '12 dic 2026', items: [
    'Tienda de skins: con oro del juego quedan Vampiro, Esqueleto, Lobo y Pirata. Táctico, Nigromante, Rey, Berserker, Bruja, Momia y Frankenstein se consiguen ahora en la tienda premium, con $DUENDE o SOL, a su precio de siempre en dólares. Si ya tenías alguna, sigue siendo tuya.',
  ] },
  { n: 221, fecha: '12 dic 2026', items: [
    'ORIGINS (3D): tu duende ya tiene rodillas y codos. Al caminar y correr dobla las piernas, lleva los brazos flexionados, estira el brazo en el tajo y recoge las piernas al saltar y al montar. Las botas, grebas y guantes de todas las skins se doblan con él. En calidad baja sigue el movimiento simple.',
  ] },
  { n: 220, fecha: '12 dic 2026', items: [
    'ORIGINS (3D): la Sirena Abisal, jefa de la mazmorra marina, tiene por fin cuerpo de sirena. Antes usaba el del Espectro Marino. Ahora tiene torso, melena morada que ondea, aletas por orejas, conchas, cola de escamas con luces del abismo y un tridente de coral.',
  ] },
  { n: 219, fecha: '12 dic 2026', items: [
    'ORIGINS (3D): el Esqueleto Errante de las cumbres por fin parece lo que es según su historia, un Guardián del Éter que busca su ala. Tiene la calavera de ojos rojos a la vista, las costillas al aire, un cuello y una capa hechos jirones que ondean, y un ala rota con plumas de éter que todavía brillan. El Liche Errante de la mazmorra lo hereda.',
  ] },
  { n: 218, fecha: '12 dic 2026', items: [
    'ORIGINS (3D): los vecinos trabajan en su oficio. La Herrera Coya martilla, la Abuela Sisa pasa el rodillo, Tayta Mallku cava con su azadón, la Minera Ñusta pica, Grumo pesa en su balanza, Mama Asiri sirve chicha y los fareros levantan su farol de vez en cuando.',
  ] },
  { n: 217, fecha: '12 dic 2026', items: [
    'ORIGINS (3D): los personajes y monstruos cercanos tienen siempre una sombra suave bajo los pies, también al mediodía. Ya no parecen flotar sobre el pasto.',
  ] },
  { n: 216, fecha: '12 dic 2026', items: [
    'ORIGINS (3D): de noche los personajes ya no se pierden en la oscuridad. La luna les dibuja un borde de luz y tienen un poco de luz propia, así que ves a los goblins entre los árboles antes de que te ataquen.',
  ] },
  { n: 215, fecha: '12 dic 2026', items: [
    'ORIGINS (3D): el pelo del duende ahora encaja con su cabeza cuadrada. Antes, visto desde atrás (como lo ves al jugar), salía un óvalo oscuro en la nuca que parecía un agujero; ahora el Corto, la Melena, la Coleta y los demás peinados son de bloques, con mechones de pixel.',
  ] },
  { n: 214, fecha: '12 dic 2026', items: [
    'ORIGINS (3D): las capas de las skins ya no son tablas rígidas. La del Vampiro, el Sombrío, el Esqueleto, el Berserker y las demás ondean quietas, vuelan hacia atrás al correr, dan un latigazo al atacar y se sacuden al recibir un golpe.',
  ] },
  { n: 213, fecha: '12 dic 2026', items: [
    'ORIGINS (3D): ojos más vivos en el duende, las skins y los PNJ. El blanco del ojo queda limpio, la pupila nítida y su brillo se enciende, sin el anillo oscuro de antes.',
  ] },
  { n: 212, fecha: '12 dic 2026', items: [
    'ORIGINS (3D): el oro y el acero de las armaduras ahora brillan como metal de verdad, con reflejos que se mueven al girar. La piel de los duendes se ve más cálida y viva.',
    'Lo que brilla en las skins (neón, fuego, gemas) tiene ahora un contorno de luz de su color en vez de tinta oscura: el Cósmico, el Rey o el Solar destacan más en el mapa.',
  ] },
  { n: 211, fecha: '12 dic 2026', items: [
    'ORIGINS (3D) con acabado pintado a mano: el duende, todas sus skins, los PNJ y los monstruos tienen contorno de tinta, textura de pincel (tela, cuero, metal) y luz que se degrada en cada pieza. Se apaga solo en calidad baja.',
    'Cada vecino del 3D lleva lo de su oficio: Tito su linterna, Grumo su balanza y su bolsa de monedas, Mama Asiri su jarra de chicha, la Herrera Coya su martillo y su mandil, la Minera Ñusta su pico y su lámpara, la Farera Quilla su farol y así todos.',
  ] },
  { n: 210, fecha: '10 dic 2026', items: [
    'Duende Cazador más fluido: todo se dibuja entre cuadros, así que el duende y los monstruos se mueven suaves también en pantallas de 90, 120 y 144 Hz. Las patas y alas se animan sin saltos, el duende pasa de una pose a otra con suavidad y los monstruos rápidos dejan una estela.',
  ] },
  { n: 209, fecha: '10 dic 2026', items: [
    'Ataques en área desde el principio: el Torbellino del Guerrero llega al Nv 3 y la Lluvia de Cuchillas del Pícaro al Nv 5. El Sacerdote estrena el Estallido del Inti (Nv 5, tecla 9): daña a todo lo cercano y te cura por cada enemigo alcanzado.',
    'Los ataques en área se ven: una onda de choque marca justo hasta dónde llegan. La Lluvia de Meteoros deja caer meteoros de verdad y el Rayo sacude el suelo.',
    'Tu duende se mueve con más vida: se inclina al correr, se lanza hacia delante al golpear, da una voltereta en el doble salto, levanta polvo al caer de alto y deja una estela en el dash.',
  ] },
  { n: 208, fecha: '10 dic 2026', items: [
    'Nuevo evento en las zonas: la Caravana del mercader. Una carreta con su llama cruza la zona y una horda sale a asaltarla. Si la proteges hasta el otro lado, el mercader te paga oro y XP (y un objeto si defendiste mucho). Cuidado con el Cabecilla de la horda.',
  ] },
  { n: 207, fecha: '10 dic 2026', items: [
    'Pase de temporada: la pista Gratis sigue siendo para todos. La pista Dorada ahora se compra: toca «Comprar Pase Dorado» y pídela por WhatsApp; El Duende la activa en tu duende.',
    'Si ya habías cobrado algo de la pista Dorada este mes, la conservas hasta fin de mes.',
  ] },
  { n: 206, fecha: '10 dic 2026', items: [
    'Pantalla más limpia: arriba solo Mapa, Inventario, Tienda y Menú; el resto está ordenado con su nombre dentro del Menú.',
    'Al entrar ya no se abren ventanas en cadena: las novedades esperan con un punto rojo en el Menú.',
    'El cuadro de misiones es más pequeño y se puede plegar.',
    'Los nombres de los NPC solo salen cuando estás cerca: ya no se tapan entre ellos.',
    '¡Lluvia de estrellas! De vez en cuando caen estrellas en una zona: pasa por encima y ganas oro.',
    'El pueblo está vivo: aldeanos que pasean, conversan y te saludan por tu nombre, y gallinas que picotean.',
    'El día y la noche siguen la hora de Perú, y los monstruos tranquilos se quedan dormidos (Zzz).',
  ] },
  { n: 205, fecha: '10 dic 2026', items: [
    'Duende Cazador: ahora eliges la zona antes de jugar. Empiezas en la Selva y vencer al jefe de una zona abre la siguiente. Cada zona tiene récord y estrellas (★ al vencer a su jefe).',
    'Cada zona tiene su propio jefe: Rey Goblin, Rey Lagarto, Reina Araña, Gran Nigromante y Gran Sabueso del Apu.',
    'Compañero de caza: lleva contigo una criatura que ya capturaste. Según su especie aturde, pisotea, muerde o te protege, y sube de nivel (hasta el 5) con cada captura de su especie.',
    'Bestiario por zona: captura todas las especies de una zona y ganas su insignia y 1.500 monedas del Cazador.',
    'Cada especie nueva que capturas en el Cazador llega también a tu colección de Criaturas de CLASSIC.',
  ] },
  { n: 204, fecha: '10 dic 2026', items: [
    'Menú de juegos nuevo, estilo futurista: el duende hacker te recibe tecleando y una terminal te saluda con tu nombre.',
    'Cada juego tiene su propio panel con su color y una skin distinta (Cósmico, Solar, Esmeralda y Pirata). El Duende Cazador ya aparece en el menú.',
  ] },
  { n: 203, fecha: '10 dic 2026', items: [
    'Duende Cazador por zonas: Selva Esmeralda, Desierto de las Huacas, Cavernas de Cristal, Valle de la Luna y Cumbres del Apu. Cada zona tiene sus propios enemigos.',
    'Al entrar a una zona nueva sale su nombre en pantalla.',
  ] },
  { n: 202, fecha: '9 dic 2026', items: [
    'Pase de temporada «Eco del Cántaro Roto»: 30 niveles, uno solo para CLASSIC, ORIGINS y el Duende Cazador. Botón del pase en la barra.',
    'Dos caminos gratis: el normal y el Dorado, que se abre al nivel 10 del pase o al cumplir 5 retos.',
    '6 retos nuevos cada semana (3 del MMO y 3 del Cazador). Las partidas del Cazador también suben el pase.',
    'Premios cruzados: armadura «Sol de los Andes» y sus 6 piezas para el Cazador, monedas de caza, objetos épicos y legendarios, títulos y el color de nombre Oro de Inti.',
    'Fondos pintados nuevos en las 10 zonas de CLASSIC y en las 5 escenas del Cazador.',
  ] },
  { n: 201, fecha: '9 dic 2026', items: [
    'Duende Cazador más fluido: ya no se traba al pegarle a un monstruo nuevo y el fondo cuesta mucho menos de pintar.',
    'En celulares lentos el juego baja solo la calidad cuando nota tirones.',
  ] },
  { n: 200, fecha: '9 dic 2026', items: [
    'Tienda del Cazador: los dibujos nuevos de las piezas ya se ven en todos los celulares (antes algunos seguían mostrando los recortes viejos).',
  ] },
  { n: 199, fecha: '9 dic 2026', items: [
    'Tienda del Duende Cazador: cada pieza (espada, escudo, casco, camisa, pantalón y botas) tiene ahora su propio dibujo, limpio y sin fondo.',
    'Al terminar una partida ves cuánto te falta para la próxima pieza de la tienda.',
  ] },
  { n: 198, fecha: '9 dic 2026', items: [
    'Duende Cazador tiene tienda: 4 skins (Escarcha, Sombra, Volcán y Solar) y 24 piezas de equipo (espada, escudo, casco, camisa, pantalón y botas), cada una con su poder.',
    'Las monedas de caza se ganan jugando (oleadas, capturas y místicas) y para comprar hace falta una cuenta registrada. Con el conjunto completo, cada skin da un poder propio.',
  ] },
  { n: 197, fecha: '9 dic 2026', items: [
    'Movimiento más fluido en el 2D: los monstruos y los demás jugadores ya no avanzan a empujones cuando la conexión va a saltos.',
    'Los demás jugadores se giran y caminan al mismo ritmo que se mueven (sin patinar ni darse la vuelta antes de tiempo).',
  ] },
  { n: 196, fecha: '9 dic 2026', items: [
    'Pantalla más limpia en el 2D: un solo aviso a la vez en el celular (dos en PC), más chicos y más cortos; el resto espera su turno.',
    'El panel de misiones ocupa menos: una línea de tareas y el jefe mundial solo en sus últimos 5 minutos.',
    'Los monstruos ya no llevan su nivel encima todo el rato: solo al pelear, al elegirlos o si son peligrosos.',
    'En PC, el nombre de la zona se ve al entrar y se esconde, y la barra del jefe ya no queda detrás de los botones.',
  ] },
  { n: 195, fecha: '8 dic 2026', items: [
    '🐉 CLASSIC (2D): ya TODOS los monstruos tienen el arte del duende. Llegan dibujos nuevos para el Goblin Centurión, el Espectro Marino, el Pez Ogro, el Esqueleto Errante y los jefes Coloso de Hueso, Ángel Caído, Dragón Ancestral, Señor de la Guerra y Rey Goblin (también en las mazmorras).',
  ] },
  { n: 194, fecha: '8 dic 2026', items: [
    '🎨 CLASSIC (2D): los monstruos tienen el arte nuevo del duende, el mismo del Duende Cazador. Más de 30 especies dejan las imágenes genéricas: goblins, esqueletos, magos, ghouls, arañas, pirañas, águilas, almas y más.',
    '🦵 Movimientos fluidos: las patas dan pasos al ritmo de lo que avanzan, las alas aletean, las colas y las babosas ondulan, el cuerpo sube en cada paso y se inclina al correr, giran en vez de voltearse de golpe y se desploman al morir.',
    '🐾 Tu criatura compañera y los retratos de la colección también usan el arte nuevo.',
  ] },
  { n: 193, fecha: '8 dic 2026', items: [
    '🏺 Arcade 2D con historia: cada etapa de la campaña abre con un cartel de la leyenda del Cántaro Eterno, cada jefe guarda un pedazo (el Asa, el Borde, la Semilla Madre, la Tapa y la Base) y al vencerlo se cuenta qué recuperaste. En el mapa ves qué pedazos tienes y cuáles faltan.',
  ] },
  { n: 192, fecha: '8 dic 2026', items: [
    '🎯 Arcade 2D: los enemigos comunes ahora avisan su ataque. El Magmar y los que disparan cargan una bola de fuego y marcan la línea de tiro, la embestida pinta flechas en el suelo y el kamikaze late con un anillo rojo antes de explotar.',
    '☄️ Arcade 2D: las balas enemigas dejan una estela de cometa para ver de dónde vienen, y el nombre del arma lleva un fondo para leerse sobre el pasto.',
  ] },
  { n: 191, fecha: '8 dic 2026', items: [
    '🎯 Duende Cazador: el botón «Guardar progreso» ya no tapa el logo del título.',
    '🖱️ Duende Cazador: en PC con ratón ya no salen los botones táctiles encima del juego (en el celular siguen igual).',
  ] },
  { n: 190, fecha: '8 dic 2026', items: [
    '📜 La historia avanza contigo: al entregar cada una de las 40 misiones del Guardia Tito, él cuenta lo que lograste (los pedazos del Cántaro que recuperas, lo que se descubre del Rey Goblin) antes de darte la siguiente.',
    '📖 CLASSIC (2D) ahora también cuenta la leyenda del Cántaro: el capítulo y el relato de cada misión en la ventana de Tito, y la historia de cada zona al entrar.',
  ] },
  { n: 189, fecha: '8 dic 2026', items: [
    '⚡ ORIGINS corre más fluido en Ultra, sobre todo en PC con gráfica integrada: las sombras se dibujan a medio ritmo (no se nota) y, si tu PC no llega, el juego baja primero lo que menos se ve y deja las sombras y el resplandor para el final.',
    '🎯 Avisos de ataque nuevos: los pisotones, tajos y embestidas se marcan en el suelo con un borde nítido, un relleno que avanza hasta el golpe y un pulso que se acelera. Y el golpe normal de cada monstruo ahora también se marca: un abanico naranja cuerpo a cuerpo o la línea del disparo.',
    '✨ Los proyectiles tienen núcleo brillante, cola de cometa, fogonazo al salir y onda al impactar.',
  ], solo3d: true },
  { n: 188, fecha: '8 dic 2026', items: [
    '⚔️ Las habilidades de las 4 clases tienen iconos andinos nuevos: el champi y el puma del Guerrero, la bola de fuego con el Inti del Mago, la mazorca que cura del Sacerdote y las garras de otorongo del Pícaro, entre otros 31 dibujos.',
  ] },
  { n: 187, fecha: '8 dic 2026', items: [
    '🧭 En ORIGINS, toda la barra estrena iconos andinos: Look, Hermandad, Ranking, Pase, Amigos, Chat, Gestos e Invitar.',
  ], solo3d: true },
  { n: 186, fecha: '8 dic 2026', items: [
    '🎨 Más iconos andinos: los materiales (hierba, hierro, cristal, mithril, madera, pescado, pez dorado y la runa), la comida y los elixires (ceviche, sudado, chicha, mazamorra, pescado frito y a la brasa), las tres mazmorras y los paquetes de la tienda tienen dibujo propio.',
    '🧭 En ORIGINS, los botones de Menú, Chicha y Esquivar también estrenan icono.',
  ] },
  { n: 185, fecha: '7 dic 2026', items: [
    '🎨 Iconos propios con estilo andino: la Poción es un puyñu de barro, el Escudo un escudo inca con chakana, el Rayo cae de un Apu y la montura es una llama con su manta. También son nuevos los botones del mapa, la chuspa del inventario, la tienda, las criaturas, el sonido (una quena) y, en el 3D, el libro, la suerte y los logros.',
  ] },
  { n: 184, fecha: '7 dic 2026', items: [
    '🕹️ Joystick en el celular: desliza el círculo de la izquierda para caminar y empújalo hacia arriba para saltar. Además, mucho menos texto encima del mundo: tu nombre ya no tapa a tu duende, el nivel de los monstruos solo sale en el que peleas (o si es peligroso) y los nombres de los vecinos aparecen al acercarte.',
  ] },
  { n: 183, fecha: '7 dic 2026', items: [
    '📱 Interfaz más limpia en el celular: el botón del chat ya no se sale de la pantalla, la Poción y el Escudo tienen iconos nuevos (adiós a la lata y al libro), los consumibles agotados se ven apagados con el número en rojo y los mensajes del chat se apagan solos para no tapar a tu duende.',
  ] },
  { n: 182, fecha: '7 dic 2026', items: [
    '🏺 Vasijas de barro en todas las zonas del 2D: rómpelas a golpes y sueltan oro (y a veces una poción). Vuelven a aparecer al rato, así que siempre hay algo que romper por el camino.',
  ] },
  { n: 181, fecha: '7 dic 2026', items: [
    '🏡 Los vecinos del 2D ya no se quedan sin nada que pedir: cuando terminas sus tres encargos, cada día te dan un pedido nuevo (cazar monstruos de su zona) que paga más oro. Vuelve mañana y tendrás otro.',
  ] },
  { n: 180, fecha: '7 dic 2026', items: [
    '🐉 Los jefes que repetían cuerpo también cambian: el Dragón Carmesí con cuernos y brasas, el Dragón de la Tormenta con cristales de rayo, el Ghoul Infernal con cuernos y llamas, la Sirena Abisal con diadema y perlas, y la Madre Babosa rodeada de sus babitas.',
  ] },
  { n: 179, fecha: '7 dic 2026', items: [
    '🎨 Más variedad en el 3D: los seis Colosos ya no son el mismo con otro color (el Sísmico con rocas que lo rodean, el de Obsidiana con cristales de fuego, los del Núcleo con orbes y aureola, el Señor de los Huesos con capa y huesos que giran), y también el Goblin Frenético, el Señor de la Guerra, el Capataz, el Hongo Ancestral y el Cancerbero llevan algo propio.',
  ] },
  { n: 178, fecha: '7 dic 2026', items: [
    '🐾 Tu criatura también te acompaña en el mundo 3D: la primera de tu equipo (las que capturas en CLASSIC con la tecla C o la red) te sigue en chiquito por el costado, camina contigo y los demás jugadores la ven. Las capas de los enemigos ya cuelgan bien de los hombros.',
  ] },
  { n: 177, fecha: '7 dic 2026', items: [
    '⚡ Mundo 3D más fluido en el celular: en las peleas con muchos enemigos el juego gasta mucho menos (los números de daño y los nombres ya no obligan a recalcular la pantalla en cada golpe). Menos tirones y más batería.',
  ] },
  { n: 176, fecha: '7 dic 2026', items: [
    '🎨 Mundo 3D: los enemigos que compartían cuerpo ahora se distinguen a simple vista. Cada uno lleva algo propio que crece con su rango: el Esqueleto Real con corona y capa, el Arcano con orbes violeta, el Caballero Negro con cuernos y capa, el Dracónico con púas de dragón, el Chamán con plumas, el Goblin Bomba con su bomba encendida en la espalda, la Bruja y el Archimago con sombrero, el Paladín con aureola, el Titán con rocas que lo rodean y el Gran Duende Corrupto con cuernos, orbes y capa. Además los personajes se ven mejor de noche y los ojos del Goblin brillan.',
  ] },
  { n: 175, fecha: '7 dic 2026', items: [
    '🎮 Duende Cazador en el celular: controles nuevos que tapan menos. Te mueves con un joystick que aparece donde pones el dedo (desliza abajo para bajar de la plataforma) y los botones son más chicos, casi transparentes en horizontal, se encienden al tocarlos y muestran cuánto falta para volver a usarlos. Moverte y atacar a la vez con dos dedos funciona mejor.',
  ] },
  { n: 174, fecha: '7 dic 2026', items: [
    '✖️ Mundo 3D: la ficha que sale al tocar a otro jugador ahora tiene un botón ✕ para cerrarla (en el celular no había cómo quitarla).',
  ] },
  { n: 173, fecha: '7 dic 2026', items: [
    '✨ Los enemigos nuevos del mundo 3D se ven más limpios: colores más claros y fieles al dibujo, sin manchitas sueltas ni hilos raros. El juego carga un poco más rápido.',
  ] },
  { n: 172, fecha: '7 dic 2026', items: [
    '💀 Siete enemigos más del mundo 3D estrenan modelo con el arte del Duende: Esqueleto, Goblin Samurái, Goblin Asesino, Goblin Caballero, Goblin Campesino, Hechicero y Rey Goblin. Sus variantes y jefes los usan con su propio color.',
  ] },
  { n: 171, fecha: '7 dic 2026', items: [
    '👀 El Goblin del mundo 3D ahora tiene los ojos amarillos bien marcados, con pupila, igual que en el dibujo.',
  ] },
  { n: 170, fecha: '7 dic 2026', items: [
    '🧙 El Goblin Mago del mundo 3D estrena modelo con el arte del Duende: sombrero con estrellas, barba blanca, escudo y un bastón con orbe que brilla. El Chamán Goblin lo usa en verde.',
  ] },
  { n: 169, fecha: '7 dic 2026', items: [
    '🛡️ El Goblin Guardia del mundo 3D estrena modelo hecho con el arte del Duende: casco, peto, lanza y escudo de madera. El Escudero sale azulado y la Guardia Real dorada.',
  ] },
  { n: 168, fecha: '7 dic 2026', items: [
    '👺 El Goblin del mundo 3D (ORIGINS) estrena modelo: casco, orejas puntiagudas, túnica rota y espada, hecho a partir del arte del Duende.',
    '👀 Y ahora con sus ojos amarillos y la espalda bien pintada: túnica, cinturón, correa y casco.',
  ] },
  { n: 167, fecha: '5 dic 2026', items: [
    '⭐ El Duende, creador del juego, ya está en tu lista de amigos: verás cuándo se conecta. Si prefieres, puedes quitarlo.',
  ] },
  { n: 166, fecha: '5 dic 2026', items: [
    '🐉 Los jefes y los enemigos de más nivel ahora pegan de verdad: la armadura ya no los vuelve inofensivos. Un jefe muy por encima de tu nivel pide grupo (alguien que aguante y alguien que cure) o subir antes.',
    '✨ Los poderes se ven mejor: bolas mágicas con brillo, ondas de área más suaves y chispas del color del poder donde pegas.',
  ] },
  { n: 165, fecha: '5 dic 2026', items: [
    '📍 En ORIGINS (3D) ya puedes ir con tu grupo: pulsa «Ir» junto al nombre de tu compañero y apareces a su lado. Gratis, una vez por minuto y fuera de combate.',
  ] },
  { n: 164, fecha: '3 dic 2026', items: [
    '🔮 Hay 4 secretos y 10 runas escondidas en los dos mundos. Una runa en cada zona (busca en lo alto), un duende muy chancayano mirando el mar, una piedra rajada en las Cavernas que se abre si te quedas quieto… y un Cuy Dorado que aparece de vez en cuando. Cada uno da un título.',
    '🕺 Gestos nuevos: saludo militar, salto con el puño arriba, «¡Me la pelas!» y «¡Ya kche ya!». Y el baile ahora mueve todo el cuerpo.',
    '👁️ Desde el Nv 15 los monstruos son vigías: si te ven (sale un ❗ rojo), te atacan. Por la espalda no te ven.',
    '🐾 Más monstruos en los mapas, sin que haya que hacer cola para cazar.',
    '⚔️ Tu clase queda para siempre desde el Nv 10. Si todavía no la elegiste, busca el botón «Elige tu clase» (es gratis).',
  ] },
  { n: 163, fecha: '3 dic 2026', items: [
    '⚔️ Los monstruos pegan más fuerte desde el Nv 5 (hasta +30 % en el Nv 15; los jefes +15 %): ahora sí hay que cuidarse, usar el dash y las pociones. Los primeros niveles siguen igual.',
  ] },
  { n: 162, fecha: '3 dic 2026', items: [
    '✨ La skin Legendaria en CLASSIC (2D) ya no se ve como un fantasma: su armadura de neón ahora tiene cuerpo sólido.',
    '💨 En CLASSIC (2D) el dash ahora esquiva: durante ese instante los golpes de monstruo y las balas no te tocan (sale «¡Esquivado!»).',
    '🎥 La cámara se adelanta hacia donde corres, para ver antes lo que viene.',
    '🦘 Tu duende se estira al saltar y se aplasta un poco al caer: el salto se siente más vivo.',
    '👻 Si tu duende se ve transparente o no se mueve, ahora lo explica: «SIGILO», «CONGELADO 4 s» o «ATURDIDO». En sigilo ya no se pierde en los fondos oscuros.',
  ] },
  { n: 161, fecha: '2 dic 2026', items: [
    '🗡️ 16 armas nuevas, 4 por clase, cada una con su propia habilidad pasiva. Se ven en la mano en CLASSIC (2D) y en ORIGINS (3D).',
    '⚖️ Combate más justo: todos tienen más vida y defensa, y un nivel bajo ya no tumba de un golpe a uno alto. Subir de nivel cuesta más.',
    '👹 Enemigos nuevos con mecánicas propias: mira sus avisos antes de que golpeen.',
    '🔥 Luz contra Sombra: desde Nv 10 eliges facción. Las aldeas son seguras; fuera, se pelea libre entre facciones distintas. Con los tuyos, solo duelos.',
    '🤝 Tratos entre jugadores (tecla B): los dos confirman y el cambio se hace completo o no se hace.',
    '🍀 Bloques de la Suerte: se abren con Fragmentos que sueltan los monstruos y oro del juego, nunca con dinero. Las probabilidades están a la vista.',
    '🎄 El mundo celebra las fiestas del Perú con su decoración, vecinos con traje, misiones, enemigos y un jefe. Ahora: Navidad.',
    '💎 El Duende Rubí ya está en la tienda (US$15). Cambian los precios de las skins: míralos en la tienda. Las que ya tenías siguen siendo tuyas.',
  ] },
  { n: 160, fecha: '2 dic 2026', items: [
    '⚔️ Duende Esmeralda, Sombrío, Solar y Cósmico estrenan armadura propia, con escudo y espada, en CLASSIC (2D) y en ORIGINS (3D).',
    '🎬 En CLASSIC caminan, atacan y caen con sus propios dibujos: ya no son el duende de siempre de otro color.',
    '✅ Si ya tenías una de estas skins, el cambio es gratis y automático. Sus ventajas son las mismas.',
  ] },
  { n: 159, fecha: '22 nov 2026', items: [
    '🎬 En la portada ya se ve el juego antes de entrar: gameplay real de ORIGINS (3D) y de CLASSIC (2D), cada uno con su botón para jugar.',
    '🧭 La portada sigue ahora el recorrido del jugador: ver el juego, empezar en 3 pasos y conocerlo; el token, la comunidad y la tienda van después.',
    '✉️ Nuevo correo de contacto: contacto@duendequest.com.',
  ] },
  { n: 158, fecha: '22 nov 2026', items: [
    '🎁 Si tu duende ya existía y tienes cuenta (Telegram o correo), tu primera mascota mística nace sola al entrar y ya te acompaña, con su bono. Además te queda otro huevo para incubar.',
    '🐾 La llevas a tu lado en CLASSIC y en ORIGINS, y los demás también la ven. Cámbiala o guárdala en Mascotas (tecla N).',
    '📱 En el celular, la franja «Instalar» ya no tapa los avisos.',
  ] },
  { n: 157, fecha: '22 nov 2026', items: [
    '🔥 Tres usos nuevos de $DUENDE, todos opcionales y desde el navegador: eclosionar tu Huevo Místico al momento (US$1), subir de nivel a tu mascota mística (US$1 por nivel, hasta 5; cada nivel suma un 10 % a su bono) y un protector de racha (US$0,50). Están en la ventana de mascotas (tecla N).',
    '⛓ Se pagan en $DUENDE al precio del momento y se entregan solos en cuanto la red de Solana confirma el pago.',
    '🔥 Lo que se gasta así queda apuntado para quemar. El juego solo cuenta como quemado lo que ya tiene su firma en la cadena, y enlaza cada quema.',
  ] },
  { n: 156, fecha: '22 nov 2026', items: [
    '🥚 Huevo Místico: si tienes cuenta (Telegram o correo) recibes uno gratis. Llévalo contigo mientras cazas y entregas misiones y eclosiona en una de las 10 mascotas místicas. Ábrelo con la tecla N o con el botón del huevo.',
    '🐉 10 mascotas místicas que te siguen en 2D y en 3D y ayudan de verdad: más oro, más experiencia de misiones, más velocidad, mejor botín, más bolsa… Llevas una a la vez.',
    '🌐 ¿Juegas en Telegram? En Ajustes, «Jugar en el navegador o instalar la app»: un enlace de un solo uso abre tu mismo duende en Chrome o Safari, y de ahí a tu pantalla de inicio.',
    '🔗 Si dentro de Telegram entras con tu correo, las dos cuentas quedan unidas a tu duende sin escribir ningún código.',
    '🔒 «Cerrar sesión» ahora cierra de verdad: en el servidor y en el navegador.',
    '🎒 Inventario más vivo: brillo según la rareza, botones que responden al toque y vibración en el celular.',
    '🚪 Portada nueva: entra al instante desde el navegador, sin Telegram y sin registrarte.',
  ] },
  { n: 155, fecha: '22 nov 2026', items: [
    '🎨 Colores nuevos en todo Duende Quest: negro esmeralda, el verde del duende en los botones y el oro de la moneda para premios y tienda. Los dos juegos, la portada y Telegram se ven ahora como un solo mundo.',
    '💎 La ventana para conectar la wallet de TON usa los mismos colores.',
  ] },
  { n: 154, fecha: '22 nov 2026', items: [
    '🏠 Todo el juego vive ya en duendequest.com: si entras por la dirección antigua, te llevamos solo a la nueva con tu duende, tu nombre y tus ajustes.',
    '💎 La conexión de la wallet de TON también es de duendequest.com (si ya la tenías conectada, conéctala una vez más).',
  ] },
  { n: 153, fecha: '21 nov 2026', items: [
    '🛍️ La tienda de la portada muestra todas las skins (17) con vista 3D o 2D, filtros por tipo y rareza, y marca las que ya tienes en este navegador.',
    '👤 Botón «Entrar» en la portada: la misma cuenta de correo de todos los juegos, sin salir de la página.',
    '🔗 duendequest.com es el sitio oficial: sus enlaces ya se pueden compartir en el chat del juego y en el grupo de Telegram.',
  ] },
  { n: 152, fecha: '21 nov 2026', items: [
    '💻 Tu cuenta de Telegram también en Chrome o PC: en Telegram ve a Ajustes → «Jugar en Chrome o PC» y entras con tu mismo duende (nivel, oro y compras).',
  ] },
  { n: 151, fecha: '21 nov 2026', items: [
    '📧 Crear cuenta es igual en todos los juegos: correo y contraseña, en la misma pantalla donde estás (ya no te manda a CLASSIC ni a Telegram).',
    '💾 Si juegas como invitado, te recordamos de vez en cuando que guardes tu duende con una cuenta gratis.',
  ] },
  { n: 150, fecha: '17 nov 2026', items: [
    '🏕 CLASSIC: ahora en cada zona viven 2 vecinos con su campamento y 3 encargos cada uno. Háblales, caza lo que piden y vuelve a cobrar.',
    '🧗 Nuevas cornisas altas en todas las zonas: sube con doble salto (arriba suele haber cofre).',
    '🦋 El mundo se mueve: aves, luciérnagas, mariposas, hojas, brasas, burbujas y animalitos según la zona.',
    '🐾 Tu primera criatura del equipo te sigue por el mapa, con su apodo, y los demás la ven.',
    '🏆 Un solo ranking para CLASSIC y ORIGINS: cada fila dice si juega en 2D, 3D o los dos, y quién está en línea.',
  ] },
  { n: 149, fecha: '17 nov 2026', items: [
    '✉️ Crear cuenta ahora es rápido: solo correo y contraseña, sin salir del juego en el que estés (CLASSIC, ORIGINS o Chicha Wars).',
    '🔗 Es una sola cuenta para todos los juegos del Duende: tu duende de invitado se pasa a la cuenta al entrar.',
  ] },
  { n: 148, fecha: '17 nov 2026', items: [
    '🕸 CLASSIC: ¡captura criaturas! Debilita a un monstruo (menos del 35 % de vida), acércate y pulsa C o el botón de la red. Los jefes no se dejan.',
    '🐾 Nueva ventana Criaturas (tecla U): tu colección de hasta 24, un equipo de 3 y apodos.',
    '✨ La red vuela, estalla en destellos y suena distinto si la atrapas o se escapa.',
    '📶 Menos datos: solo te llegan los monstruos que tienes cerca, y el duende ya no da tirones tras una corrección del servidor.',
  ] },
  { n: 147, fecha: '15 nov 2026', items: [
    '🌌 El Abismo estrena islas flotantes con raíces y cristales, puentes rotos y un Núcleo imponente; la Cueva tiene paredes y estalactitas nuevas.',
    '🌊 Agua con el reflejo del cielo y del atardecer, y en calidad alta, luz de fondo y halos en antorchas y faroles.',
    '🦎 Las monturas y mascotas de lagarto, conejo, hellgato y murciélago usan los modelos nuevos.',
    '⚡ El mundo ya no se congela al cargar en celulares flojos.',
    '🏘 CLASSIC: árboles, rocas, ruinas, fuente, faroles y puestos nuevos.',
  ] },
  { n: 146, fecha: '15 nov 2026', items: [
    '🕷 13 monstruos rehechos con modelos nuevos: arañas, babas, lagartos, serpientes, murciélagos, pulpos, peces y más (y sus jefes de mazmorra).',
    '⛺ Campamentos y lugares de la franja exterior con tiendas, empalizadas, torres de vigía y hogueras propias.',
    '⚔ Golpes con más peso: chispas según el arma, aviso en el suelo del ataque fuerte y brillo del botín. La sacudida de cámara se regula en el menú ⚙.',
    '⛲ La fuente de la plaza tiene agua viva, los banderines son de tela, el cofre de la Cueva es nuevo y la cámara ya no se mete dentro de las casas.',
    '📱 Entras antes al mundo en celulares flojos y cambiar la calidad ya no pide recargar.',
    '🏘 CLASSIC: casas nuevas, sombras suaves y luces cálidas de noche.',
  ] },
  { n: 145, fecha: '13 nov 2026', solo3d: true, items: [
    '🪓 Ahora se puede talar CUALQUIER árbol del mundo abierto (pinos, robles, palmeras, árboles secos y mágicos): acércate y toca «Talar árbol» (tecla E en PC, botón TALAR en el celular).',
    '🌲 Cada árbol vuelve a dar madera a los 5 minutos. Dentro del pueblo no se tala.',
  ] },
  { n: 144, fecha: '13 nov 2026', solo3d: true, items: [
    '🪓 Ya se pueden talar árboles: los marcados con cinta naranja dan Madera. Hay muchos junto al Campamento de los Leñadores y algunos en el Bosque Nocturno, las Colinas Rojas y la Selva.',
    '🌲 Al talarlo queda el tocón y el árbol vuelve a crecer en unos minutos.',
    '🔥 Recetas nuevas con la Artesana Lila: Escudos de tabla, Brea de fuego, Pescado a la brasa y Carbón arcano.',
  ] },
  { n: 143, fecha: '12 nov 2026', solo3d: true, items: [
    '🗺 El mundo de ORIGINS creció: de 1320 a 1800 metros por lado. Cada zona gana tierra nueva hacia el borde, con campamentos de sus monstruos más fuertes.',
    '🏛 10 lugares nuevos por descubrir en el borde del mundo: Panteón de los Ñaupas, Cripta del Rey Olvidado, Caleta del Pirata Cojo, Naufragio del Galeón Negro, Mina Abandonada y más.',
    '? En el mapa salen como signos de interrogación: llega a cada uno para descubrirlo, leer su historia y completar los 10.',
  ] },
  { n: 142, fecha: '12 nov 2026', solo3d: true, items: [
    '🎒 Mochila → Materiales: qué tienes, dónde se consigue cada cosa, para qué sirve y qué puedes fabricar ya con la Artesana Lila (con un botón para marcarla en el mapa).',
    '✓ La primera vez que recoges un material te explicamos para qué sirve, y te avisamos cuando ya te alcanza para una receta.',
    '🖥 Pantalla más limpia en PC: Ajustes, Sonido, Inicio y CLASSIC viven en el ⚙ Menú, y lo ocasional va tras ⋯. Máximo 3 avisos a la vez.',
    '📖 Mochila, tienda y libro más grandes en PC: se ven varios objetos sin bajar tanto.',
    '📲 Una sola app para instalar, con capturas, atajos a ORIGINS, CLASSIC y Arcade, y reconexión sola si se va la señal.',
  ] },
  { n: 141, fecha: '12 nov 2026', solo3d: true, items: [
    '🌳 Árboles nuevos, modelados uno a uno: copas con hojas de verdad, corteza con grietas y viento en ramas y tronco.',
    '🏠 El pueblo estrena casas enteras: taberna, herrería con fragua, casa del sabio con torre, horno y campanario, con ventanas que se encienden de noche.',
    '🪨 Rocas con estratos y musgo, cristales que brillan, setas gigantes, flores andinas y palmeras nuevas en cada zona.',
    '🧰 Cofres de madera, hierro y oro, fuente de la plaza, faroles, puestos de mercado, carros, barriles y la olla morada de la chichera.',
    '🗿 Portal de mazmorras, menhires, arcos de camino, hitos de zona y entradas de la Cueva y el Abismo, en piedra antigua con runas que brillan de noche.',
  ] },
  { n: 140, fecha: '12 nov 2026', items: [
    '🏰 El mundo cambia de piel: plaza empedrada, casas de piedra y madera con ventanas encendidas de noche, arcos, menhires con runas y antorchas.',
    '🌲 Bosque más vivo: caminos de piedra, troncos con musgo, helechos, setas que brillan de noche, niebla baja y luciérnagas.',
    '🔊 Sonido ambiente por zona y hora: viento, grillos, agua, fuego y campanas del pueblo. Lo regulas en el menú ⚙.',
    '📱 Barra de habilidades cómoda en el celular: casillas más grandes y una bandeja para el resto, que puedes ordenar.',
    '🗺 CLASSIC también estrena fondo: suelo, caminos, agua y edificios nuevos, con luces de noche.',
  ] },
  { n: 139, fecha: '11 nov 2026', items: [
    '☀ Buenos días y ritual de la noche: un regalo al amanecer, la olla de Mama Asiri que reposa mientras duermes y una intención para mañana. Nada se pierde si faltas.',
    '🗺 Mapa nuevo: zonas con su nivel, jefes, misiones, leyenda con filtros y cuánto llevas explorado. En el celular, la pantalla va más despejada.',
    '🌙 Cielo nuevo en ORIGINS: amanecer, atardecer, luna con fases, nubes y cordillera a lo lejos. Monstruos y jefes rehechos.',
    '🏆 El ranking ahora muestra a todos los duendes, con búsqueda y tu puesto siempre a la vista.',
    '🧝 En CLASSIC las skins ya se mueven: caminan, atacan y caen.',
  ] },
  { n: 138, fecha: '11 nov 2026', solo3d: true, items: [
    '⚙ Menú del juego nuevo (Esc o el botón ⚙): gráficos de Mínima a Ultra que se aplican al instante, sonido, controles y Salir.',
    '⚔ Enemigos con carácter: embestidores, barredores, tiradores y curanderos avisan su ataque en el suelo. Sal de la zona roja o corta el cántico.',
    '✨ Remates: golpea a un enemigo aturdido, enraizado o silenciado y pegas más fuerte; con un compañero, ¡SINERGIA!',
    '🧝 Tu duende y las 17 skins se rehicieron en 3D a partir del arte original: poncho andino, sombreros, capas y accesorios.',
    '🎯 Iconos nuevos en todo el juego, y los demás jugadores y monstruos se mueven sin tirones.',
  ] },
  { n: 137, fecha: '4 nov 2026', items: [
    '🥤 Premio de chicha más seguro: al reclamar ves una clave de entrega que solo aparece en tu cuenta. Dásela únicamente al +51 916 778 731.',
    '📋 La cola del premio ahora es clara: ves tu puesto y el mes estimado de tu envío.',
    '🕵️ El Caso del Traidor guarda mejor el secreto: la culpable ya no se delata tan pronto y el cuaderno trae lo que las misiones te mandan a mirar.',
    '🛡️ Más protección contra estafas: nombres que imitan a la chicha o llevan un número falso, y frases de cobro en el chat, ya no pasan.',
    '📱 Menos cosas tapando el juego: el rastreador vuelve a mostrar flecha y metros, y las tarjetas de historia ya no se acumulan al entrar.',
  ] },
  { n: 136, fecha: '4 nov 2026', items: [
    '🕵️ Nueva historia en ORIGINS: alguien de adentro abrió la puerta al Rey Goblin. Reúne 12 pistas, marca a tu sospechoso y resuelve El Caso del Traidor.',
    '🌽 La Receta del Cántaro: 10 ingredientes por zona, capítulos con final en suspenso y 30 misiones secundarias nuevas con vecinos que comentan lo que haces.',
    '🥤 Mama Asiri abre su puesto en la plaza: vasos de chicha morada que dan más experiencia y vida durante 20 minutos.',
    '🎯 Mis objetivos: qué hacer ahora, qué hay hoy y tu camino a la chicha de verdad.',
    '⚔️ Más combate: desde Nv 20 las presas aguantan más y pagan más, y esquivar justo a tiempo da un crítico seguro. En PC puedes cambiar las teclas.',
    '📲 Ahora puedes hablar directo con el creador por WhatsApp: +51 900 877 863. La chicha se coordina al +51 916 778 731.',
  ] },
  { n: 135, fecha: '4 nov 2026', items: [
    '🥤 Premio de chicha: los litros por puntos ahora se reclaman con 25.000 y 100.000 puntos (hay 4 al mes). Nivel 60 sigue igual: 2 litros. Lo ya reclamado se respeta, y con cualquier cuenta coordinas el envío por WhatsApp con tu código.',
    '📱 En el celular ahora se ve el juego: marco y misiones más compactos, iconos pequeños y solo mochila, tienda y ⋯ a la vista (lo demás, dentro de ⋯).',
    'Los botones de ATACAR, ESQUIVAR, SALTO y VOLAR son más pequeños y van en arco en la esquina; el joystick es más discreto.',
    'Avisos y diálogos fáciles de leer: franja casi opaca con letra más grande y sin mezclarse con los botones.',
    '🗺 Minimapa redondo y claro: tu flecha, la misión bien marcada y los eventos en el borde. Tócalo para abrir el mapa.',
    'Mapa nuevo a pantalla completa: pellizca para hacer zoom, arrastra, mira zonas y niveles, y toca un punto para poner un destino 📍 con flecha y metros.',
  ] },
  { n: 134, fecha: '2 nov 2026', items: [
    'La música del pueblo arranca bien al tocar la pantalla en el celular y ya no se encima con otra música.',
    'Si tu celular es antiguo para el 3D (iPhone con iOS 15 a 16.3), te avisamos al instante y entras directo a CLASSIC con el mismo duende.',
    'En CLASSIC, la tienda abre en PODERES si juegas sin cuenta, y en el celular los botones de pago no tapan los paquetes.',
    'El tutorial de CLASSIC explica que el Guerrero debe llenar su Ira antes del Golpe del Puma.',
    'En el bot, /yo y /miscompras encuentran tu duende aunque lo hayas vinculado con correo, y /avisos dice la verdad sobre si están activados.',
  ] },
  { n: 133, fecha: '2 nov 2026', items: [
    'El Pueblo Duende siempre tiene música, también en iPhone y en Telegram.',
    'Si el jefe ya te avisó su mordida, primero muerde y después llega el ¡AHORA!; en tu revancha contra el Sabueso ya no sale un «¡FASE 2!» falso.',
    'La píldora del premio de chicha se lee completa en el celular y ya no tapa el nombre de la zona.',
    'En el celular, Atrás cierra la tarjeta de oferta o el aviso de Telegram sin sacarte del juego.',
    'Al pasar de planear a volar las alas vuelven a aletear, y despegar ya no da saltos de volumen.',
    'Con mala señal, el sonido de tu tajo ya no se repite.',
  ] },
  { n: 132, fecha: '2 nov 2026', items: [
    'Tras el pisotón del jefe, el ¡AHORA! es una apertura de verdad: deja de morder unos segundos y tus golpes salen como ¡CONTRA! con más daño.',
    'Si el Sabueso te derriba cuando ya está a media vida, se queda herido 90 s: vuelve y termínalo.',
    'Volar se ve y se siente mágico: destello al despegar, estela del color de tus alas, cámara más abierta y polvo al aterrizar.',
    "🕯️ En la T'anta Wawa hay velas encendidas entre los panes de la plaza; la Abuela te habla y te cuenta su leyenda.",
    'El combate suena más limpio: sin cortes dobles, con voces de monstruo dosificadas y golpes recibidos más graves.',
    'En el celular, los avisos ya no se mezclan con el chat y la chicha no queda encima del joystick.',
  ] },
  { n: 131, fecha: '2 nov 2026', items: [
    'En Telegram, el botón Atrás pide dos toques para salir al menú y también cierra las tarjetas de compra y de avisos.',
    'Si ya activaste los avisos de Telegram, tocar «Ahora no» ya no los apaga (para eso está /avisos off).',
    'En el celular el minimapa ya no queda tapado y el menú ⋯ muestra el nombre de cada botón.',
    'En duelos y contra el jugador que marcaste ves el daño que le haces; se acabaron los monstruos fantasma.',
    'Si pasas de Facebook o Instagram a Chrome, tu partida sigue igual. Con señal muy débil el punto se pone rojo.',
    'La portada desde un anuncio solo habla del juego; el aviso de medición ya no tapa JUGAR GRATIS.',
  ] },
  { n: 130, fecha: '2 nov 2026', solo3d: true, gancho: 'Tus golpes seguidos ahora suman un solo número grande que salta al pegar.', items: [
    'Los golpes seguidos a un monstruo se suman en un solo número que salta, las cifras grandes salen cortas (1,2k) y los críticos tienen prioridad.',
    'Al vencer a un monstruo, XP, oro, chicha y objeto de temporada salen juntos en una línea; ya no ves los números de daño de desconocidos.',
    'Al entrar cada día verás lo nuevo del juego en la tira de tu racha.',
    'Si juegas sin volumen o un monstruo te ataca desde fuera de pantalla, un «!» ámbar en el borde te marca de dónde viene.',
    'La pantalla de carga muestra el porcentaje y se desvanece suave al entrar; al girar el celular el juego se reacomoda.',
    'Los botones del menú ⋯ se ven en todos los celulares y muestran su nombre; las pestañas recuerdan hasta dónde bajaste.',
    'Los hechizos enemigos tienen su icono 🔮 y los avisos se despiden con un desvanecido.',
  ] },
  { n: 129, fecha: '2 nov 2026', gancho: 'Si caes peleando contra el Rey Goblin igual te llevas tu cofre.', items: [
    'Los nuevos jugadores ven menos ventanas al empezar; en el celular la historia te la cuenta el Guardia Tito sin taparte la pantalla.',
    '«¡Buen trabajo hoy!» sale después de vencer al Sabueso, no antes.',
    'El punto de señal muestra tu conexión real y se pone gris si la pierdes.',
    'Si caes peleando contra el Rey Goblin igual te llevas tu cofre; la Cueva se abre a Nv 5.',
    'Al abrir el cofre del día o de la semana ves qué te salió, con el color de su rareza.',
    'Los logros de Ayni se ganan ayudando a novatos distintos, y tus «gracias» cuentan desde Nv 5.',
    'En celulares sencillos el juego va más fluido al farmear de noche. El enlace «Invitar a mi grupo» sigue valiendo aunque actualicemos el juego.',
  ] },
  { n: 128, fecha: '2 nov 2026', items: [
    'Cada arma se siente distinta: las Dagas cortan rápido, la Odachi pega pesado con temblor y choque de metal, y cada una deja su propio tajo. El Mago y el Sacerdote ven volar su bola al instante.',
    '🌙 De noche ganas +10% de experiencia y aparecen monstruos nocturnos morados que dan +25% de oro.',
    'Los cofres del día y de la semana se abren con un toque, con temblor y sonido.',
    'La primera vez que conquistas la Cueva de los Goblins te llevas una pieza Épica de regalo.',
    'Desde Nv 7 eliges tu primer talento. En el Abismo, un veterano te pega como si fuera solo 10 niveles mayor.',
    'Ayudar a otros (Ayni) y dar 🙏 gracias ya dan logros y títulos.',
    'Nuevo punto de señal junto a tu vida (verde, amarillo o rojo), y con señal lenta tu duende ya no se atasca.',
  ] },
  { n: 127, fecha: '2 nov 2026', items: [
    'Tu enlace de «📲 Invitar a mi grupo» es solo tuyo: dura 2 horas, sirve para 6 amigos y cuenta a tu amigo como invitado.',
    'La tarjeta para ponerle nombre a tu duende sale arriba, no tapa ATACAR y se esconde mientras peleas.',
    'Tras la primera misión los avisos salen de uno en uno.',
    'Al pagar con Yape o Plin sale una constancia fija para hacerle captura, y la tienda muestra «📦 Pedido en revisión» hasta la entrega.',
    'Los Términos explican la entrega a mano; si no recibes tu compra en 24 horas puedes pedir la devolución.',
    'Tu arma forjada o legendaria brilla también en el celular. CLASSIC muestra ATQ, DEF y vida ganados al subir de nivel.',
    'El oro de la caza ya no se llena de tics, y los avisos de peligro siempre se escuchan.',
  ] },
  { n: 126, fecha: '2 nov 2026', items: [
    'Tras tu primera misión puedes bautizar a tu duende con un toque: elige un nombre sugerido o escribe el tuyo.',
    'Al subir de nivel ves cuánto ATQ y DEF ganaste, y equipar una pieza mejor da un destello del color de su rareza. Tu equipo brilla en tu duende según su rareza y forja.',
    'Al descubrir una zona suena una frase de quena y la cámara hace una panorámica hacia su lugar emblemático.',
    'Los monstruos gritan antes de atacarte, cojean con poca vida y a veces huyen asustados cuando cae un compañero (¡Remate!).',
    '📲 «Invitar a mi grupo»: tu amigo toca tu enlace y le llega tu invitación de grupo al instante.',
    'Al terminar la caza del día aparece «🌙 ¡Buen trabajo hoy!» con tus motivos para volver mañana.',
    'La tienda dice si El Duende está atendiendo ahora, y hay Libro de Reclamaciones en la página de reembolsos.',
  ] },
  { n: 125, fecha: '2 nov 2026', items: [
    'Guerreros y Pícaros también ven ¡DÉBIL!: Golpe del Puma es de luz, Torbellino de fuego, Tajo del Otorongo de sombra y Lluvia de Cuchillas de hielo. Caza 25 de un monstruo y aprendes su debilidad.',
    '🎬 El modo cine deja a tu duende bailando todo el rato y pone tu enlace abajo, listo para subir el video.',
    'El ranking semanal de la Cueva es solo para quien entra solo, y al vencer al Rey Goblin ves tu puesto al toque.',
    'La revancha es justa: no sale en la Cueva ni contra monstruos muy superiores, y cobras tu parte aunque otro lo remate.',
    'La tira diaria te avisa qué hay esta noche: Hora Feliz a las 20:00 y Gran Invasión a las 21:00.',
    'Nuevo botón «🔔 Avisos por Telegram» en Ajustes de ORIGINS, para pedir avisos cuando tú quieras.',
    'En el tutorial del celular los consejos de atacar y caminar se ven al momento, y la primera caída ya no te manda a la tienda.',
  ] },
  { n: 124, fecha: '2 nov 2026', items: [
    '🔥 Debilidades: algunos monstruos son débiles al fuego, hielo, luz, sombra o rayo; golpéalos con la habilidad justa y verás ¡DÉBIL! (+30%). Descubrirlas da oro y las anota en tu Bestiario.',
    'Durante una invasión ves en vivo tu medalla y cuánto te falta; y si cumplen la meta con tiempo de sobra… pasa algo con el Capitán.',
    'Tu primera caída antes del Nv 10 te revive con la Bendición del Duende, y si un monstruo te derriba casi muerto queda herido 90 s para tu revancha.',
    '🎬 Modo cine en Gestos: sin HUD, tu duende baila y la cámara gira para que grabes y compartas.',
    'La Artesana tiene recetario con recetas ocultas que se descubren juntando ingredientes.',
    'La historia va por capítulos con su tarjeta de título; nuevo ranking semanal de la Cueva por clase desde Nv 30.',
    'En el celular, el joystick te enseña con un dedo fantasma.',
    'En diciembre llega la Navidad como calendario de Adviento (desde el 1 de diciembre) y el Año Nuevo con cuenta regresiva y fuegos.',
  ] },
  { n: 123, fecha: '2 nov 2026', items: [
    'Los talentos llegan a 8 rangos y tu primer reinicio de talentos es GRATIS: Libro → Talentos.',
    'El duende solo te escribe por Telegram si tú lo pediste; cerrar el aviso tocando fuera cuenta como «Ahora no».',
    'Si faltas varios días ya no pierdes las semanas de racha que completaste.',
    'Quien entra desde un anuncio ve un juego más limpio, sin canales externos ni pagos con TON.',
    '«¿Probar otra clase?» espera a que termines de leer y pide dos toques para no cambiar por accidente.',
    'Cuando un monstruo se escapa, desaparece en una nubecita de humo y no cuenta como derrotado.',
    "En el móvil la caja plegada muestra tu día de la T'anta Wawa; el día 4 pide 10 objetos en vez de 30. En CLASSIC llegan la expedición de 15 min y la de noche.",
  ] },
  { n: 122, fecha: '2 nov 2026', items: [
    'Al terminar tu primera misión puedes probar Mago, Sacerdote o Pícaro con un toque, gratis hasta el Nv 9.',
    'Tus habilidades de área brillan en dorado y blanco: el círculo rojo siempre es peligro. Los hechizos dejan estela y estallan por elemento.',
    'El mapa del mundo empieza con niebla y se descubre al caminar; el minimapa muestra la invasión y el jefe mundial en el borde.',
    '👀 Prueba cualquier montura antes de comprarla; al cabalgar suenan los cascos y se levanta polvo.',
    'Los talentos llegan a 8 rangos y te marcan con ⭐ los que van con tu rol.',
    'Racha más amable: protector 🧿 de regalo cada semana y nueva expedición de noche de 12 h.',
    'Al subir de nivel te presentamos tu habilidad nueva; el botón 💨 late hasta tu primera esquiva. Nuevo acceso al canal oficial en Ajustes.',
  ] },
  { n: 121, fecha: '2 nov 2026', items: [
    'En el celular la cámara ya no da vueltas al mover el joystick de lado, y la de combate gira suave hacia tu enemigo.',
    'El primer minuto es más tranquilo: los avisos esperan a que termines el tutorial.',
    'Al compartir tu bestiario, el link lleva tu código de amigo.',
    'CLASSIC ya no recibe avisos de ORIGINS y tiene su propio ajuste de vibración.',
    'El Ayni y el Duende Ladrón son más justos: el oro va a quien ayuda de verdad y el Ladrón aguanta para que todos alcancen a sacarle monedas.',
    'Los diálogos muestran el retrato, Saltar cierra al primer toque y en PC se manejan con Espacio, Enter, E o Escape.',
    'Sonido de fiesta para el Sello de zona, resucitar, el Duende Ladrón y el Ayni.',
  ] },
  { n: 120, fecha: '2 nov 2026', items: [
    '🎥 En combate, la cámara deja al enemigo a la vista cuando estás quieto, y con jefes o peleas grandes se aleja para que veas todo.',
    '🏮 De noche, los faroles del pueblo echan luz cálida en el suelo y tu duende lleva su farolito; nuevo ajuste «Brillo de noche».',
    '📖 Álbum de monstruos en Logros con estrellas, historias y pistas; la primera caza de cada monstruo se celebra y cada zona tiene su Sello de Cazador.',
    '💰 ¡Ojo con el Duende Ladrón! Cada golpe suelta monedas y si lo atrapas en 60 s ganas premio.',
    '🤝 Ayni: ayudar a novatos de tu grupo da puntos y oro, y levantar a otro jugador suma puntos. Nuevo 📍 para marcar adónde ir y «🆘 Pedir ayuda» si caes.',
    'Los monstruos dan un respingo al descubrirte, los personajes se inclinan al correr y giran la cabeza; flechas en el borde avisan de quién te persigue.',
    'Los NPC hablan con su retrato y te dicen «¿Qué hago ahora?»; toca a otro jugador y «👀 Probar su look».',
  ] },
  { n: 119, fecha: '2 nov 2026', items: [
    'El Bosque Nocturno es más justo para los que empiezan: hasta Nv 8 no hay tiradores y los compañeros del monstruo no te caen todos encima.',
    'Los élites ★ salen a tu medida y su aviso explica su afijo; contra los jefes, el aviso rojo llega solo a quien va a recibir el golpe.',
    "La tarea del día de la T'anta Wawa sale en tu caja de misiones y la píldora 🍞 abre el calendario.",
    'En el celular, la caja de misiones plegada muestra tus misiones del día, el cofre semanal y la flecha a la misión que tocaste.',
    'Las ventanas automáticas ya no cierran la tienda ni la mochila mientras compras.',
    'Pescar se siente: chapoteo, salpicón y botón ¡TIRAR! rojo; los jefes rugen al entrar en FASE 2.',
    'En Telegram, quien llega por anuncio no ve precios cripto, y si dices «Ahora no» a los avisos no te escribimos.',
  ] },
  { n: 118, fecha: '2 nov 2026', items: [
    '🍀 Suerte del duende: si pasas muchas cazas sin equipo es cada vez más fácil que salga uno, y tras 25 piezas sin Épico la siguiente es Épica o mejor.',
    '📦 Medidor semanal: cada misión diaria suma 1 punto y a los 4, 8 y 12 se abre un cofre.',
    '📅 La fiesta trae una tarea por día (+10 del objeto de la fiesta) y te puedes poner al día. Si llegaste tarde, tus primeras 80 cuentan doble.',
    'Jefes de zona con ¡FASE 2! y Furia si te comes sus pisotones; élites raros con aura, esbirros y afijo visible; campamentos con tiradores 🏹.',
    'Corrientes de viento en cada zona junto a su cofre legendario: crúzalas volando para recargar las alas.',
    'La tarjeta de botín te dice cuánto ganas o pierdes (+12 ATQ, -3 DEF). Libreta de pesca y ¡Tirón perfecto!',
    'Toca una misión del día y te marca el camino con flecha y metros.',
  ] },
  { n: 117, fecha: '2 nov 2026', items: [
    '🎃 Último día de Halloween: el juego y la tienda de la Abuela te avisan cuántas calabazas te quedan; a medianoche dejan de valer.',
    'Los nombres de los monstruos ya no se enciman, y el ❗ marca solo al de tu misión más cercano.',
    'Esquivar es más justo con datos móviles y tiene sonido propio; el aviso rojo de un monstruo cercano también suena.',
    'En el pueblo estás a salvo de verdad: los monstruos que te persiguen se rinden en el cartel de Zona segura.',
    'La Gran Invasión de las 21:00 llega siempre, y si se pierde quien ayudó se lleva un premio consuelo.',
    'Las skins exclusivas Esmeralda, Sombrío, Solar y Cósmico tienen aspecto propio en 3D.',
    'En Telegram, Atrás pide un segundo toque antes de salir del mundo 3D.',
  ] },
  { n: 116, fecha: '2 nov 2026', items: [
    '💨 Nuevo botón ESQUIVAR en ORIGINS (en PC, X o Mayús): un impulso rápido para salir del golpe rojo, con 1,2 s de recarga.',
    'Si tocas ATACAR un pelín antes de que termine la recarga, el golpe ya no se pierde; el botón brilla en dorado antes del golpe fuerte del combo.',
    '🥁 Gran Invasión todos los días a las 21:00 (hora de Perú), con cuenta atrás desde las 19:00; todos cobran según su medalla y sale el top 3.',
    'Cueva de los Goblins: busca grupo desde el portal, cronómetro por salas y récord personal.',
    'El pueblo es andino: techos de teja y de ichu, banderines de aguayo, campanario y portal inca.',
    'Los gestos mueven a tu duende: si varios bailan juntos se arma el huayno grupal, y con 📸 sale una foto bailando.',
    'Hermandades abiertas para unirse con un toque, barra de XP con el próximo desbloqueo y habilidades en arco junto a ATACAR en el celular.',
  ] },
  { n: 115, fecha: '2 nov 2026', items: [
    'El aviso para activar las notificaciones de Telegram ya no te interrumpe al entrar ni en plena pelea.',
    'Los NPC del pueblo muestran qué hacen sobre su cabeza, y el Mercader explica cada poder y si te alcanza el oro.',
    'A nivel 5 te avisamos de la Cueva de los Goblins; el Rey Goblin ya se puede vencer solo.',
    'La tienda muestra cuántas Stars y soles cuesta cada paquete antes de pagar, y puedes probar en 3D las skins de los paquetes.',
    'Invitar amigos paga siempre lo prometido y el aviso dice cuánto oro ganaste.',
    'Chat más seguro para los más chicos: frena groserías disfrazadas y preguntas de edad, colegio, fotos o celular.',
    'El mundo 3D gasta menos datos móviles, y en CLASSIC tu duende se gira solo hacia el monstruo al golpear.',
  ] },
  { n: 114, fecha: '2 nov 2026', items: [
    'El tercer golpe seguido del combo pega más fuerte de verdad: su número sale grande y naranja con «!».',
    'Toca al monstruo que tienes al lado para pegarle; en PC mantén el clic sobre él. Los botones de habilidad responden al instante aunque te muevas.',
    'Los monstruos brillan en rojo un poco antes de pegarte: aléjate un paso y verás «¡Esquivado!». Los jefes avisan a todo el grupo.',
    'Con 4G inestable tus golpes ya no se pierden en silencio. Sacerdotes: botón ✨ Resucitar cerca de un aliado caído.',
    'Los nuevos aparecen a pocos pasos de su primer goblin; los guerreros novatos saben que primero hay que llenar la Ira.',
    "Desde mañana la recompensa diaria muestra tus T'anta Wawas. Al vencer a un jefe, «Presumir 📣» comparte una foto real del momento.",
  ] },
  { n: 113, fecha: '2 nov 2026', items: [
    '⚔ Cada golpe se ve: si pegas seguido encadenas un combo de tres (tajo, tajo de vuelta y estocada fuerte) con un arco de luz del color de tu clase. Magos y sacerdotes lanzan un destello al atacar al aire.',
    'Un anillo en el suelo te avisa cuándo le llega tu golpe al monstruo: amarillo si estás cerca, verde cuando ya le pegas. En el celular, ATACAR muestra el ritmo de tu arma y el golpe sale hacia donde mueves el joystick.',
    'Los monstruos avisan antes de pegarte: se agachan y brillan en rojo un instante; si retrocedes a tiempo, esquivas.',
    'Primer combate guiado: al salir del pueblo te espera un goblin y la luz amarilla te lleva a él.',
    'En el pueblo y en las zonas normales nadie puede herirte, aunque ataque o use poderes de área a tu lado.',
  ] },
  { n: 112, fecha: '1 nov 2026', items: [
    '⚔ Ahora atacas tú: en ORIGINS cada toque de ATACAR (o la tecla 1/Z) es un golpe que ves en tu duende, aunque sea al aire. Si hay un monstruo a tu alcance, le pega; mantén pulsado para seguir pegando al ritmo de tu arma.',
    'Se quitó el ataque automático en ORIGINS y CLASSIC: tu duende ya no persigue ni cambia de blanco solo.',
    'En las zonas sin PvP nunca le haces daño a otro jugador, aunque ataques a su lado: solo se pelea entre jugadores en un duelo aceptado o en el Abismo contra la otra facción.',
  ] },
  { n: 111, fecha: '1 nov 2026', items: [
    'El primer jefe, el Sabueso Infernal, llega con su cartel y su leyenda, avisa el pisotón con más tiempo y vuelve en 1,5 min como máximo. Si te tumba, te decimos cómo ganarle.',
    'Nueva opción «Texto grande» en Ajustes; tu vida y la de tus aliados se ven en celeste y la del enemigo en rojo.',
    'Ligas semanales por tramo de nivel (1-19, 20-39, 40-60): desde Nv 1 ya puedes ganar Liga Oro.',
    'Las historias de la gente del bosque se cuentan en tarjetas que pasas con un toque, y puedes releerlas en el diario.',
    'Reto de jefe: tu enlace para presumir lleva tu tiempo y tu pana ve «¿Lo haces más rápido?».',
    'Tienda de la fiesta con saldo por edición y Saco de oro con tope de 5 por día. Los premios de la fiesta y la chicha son para quien pelea de verdad.',
    'En celulares sencillos la música, las partículas y el cielo son más ligeros, y el pueblo en fiesta va más fluido.',
  ] },
  { n: 110, fecha: '1 nov 2026', items: [
    '🐾 Tu mascota ahora te sigue también en ORIGINS 3D y los demás la ven. Al entrar recoges su expedición desde la bienvenida y con «Recoger y repetir» la mandas otra vez.',
    '👀 Probador de skins: en la tienda de ORIGINS toca «Probar» y tu duende se pone la skin mientras la cámara le da la vuelta.',
    "🛒 Tienda de la fiesta en el puesto de la Abuela: canjea t'anta wawas o mazorcas por un título exclusivo, color de nombre, pociones u oro.",
    'Los jefes marcan el pisotón con un anillo: esquívalo y pégale en el «¡AHORA!» para hacer 25% más de daño. Al vencerlo ves tu aporte, tu puesto y tu medalla.',
    '🏆 Ves tu puesto en el ranking semanal y ligas Oro, Plata y Bronce con premio el lunes.',
    '🗺 Sube al mirador de cada zona para revelar sus cofres en el mapa; los cofres legendarios lanzan un haz de luz visible desde lejos.',
    'Habilidades con nombres andinos (Escudo del Apu, Muralla Inca, Luz del Inti…), botones que se hunden y destellan al estar listos, y presumir con una foto real de tu duende.',
  ] },
  { n: 109, fecha: '1 nov 2026', items: [
    'Cada golpe en ORIGINS tiene peso: pausa corta al impactar, el monstruo retrocede y al rematarlo sientes que cae. En AUTO solo vibran los críticos.',
    '😀 Nuevo botón de gestos: saluda, baila o aplaude sobre tu duende y manda frases rápidas como «¡Ayuda aquí!» o «Gracias, causa».',
    '🥁 Las invasiones avisan 1:30 antes con tambores y una flecha; si las ganan, la zona queda Bendecida 15 minutos con +10% de XP.',
    "🤝 «Entre todos»: cada t'anta wawa cuenta para una meta del servidor; al llegar a 3.000, 12.000 y 30.000 todos tienen 1 hora de Hora Feliz.",
    'El bono diario sale con 2 de las 3 misiones, entrar cada día suma +8 al pase y el nuevo protector 🧿 salva tu racha si faltas un día.',
    'Si cazas junto a otro duende, el juego te propone hacer grupo; en Amigos ves con quién jugaste y cuánto te falta para la montura por invitar.',
    "En la T'anta Wawa y la Cosecha el pueblo suena a fiesta andina; al vencer a un jefe suena su fanfarria y con poca vida se oye un latido.",
  ] },
  { n: 108, fecha: '1 nov 2026', items: [
    "🎶 La música de ORIGINS ahora es andina: quena, zampoña, charango y bombo, con una melodía propia en cada zona y un paso suave al cambiar de zona. En las peleas se acelera y entra la percusión, y en la T'anta Wawa y la Cosecha suena fiesta.",
    '🔊 Sonidos nuevos: cofres que crujen, botín que brilla según su rareza, fanfarria al subir de nivel, curación, alas y chapuzones. Los golpes y monstruos suenan desde donde están.',
    '🌅 Atardeceres cálidos, luna con halo, estrellas que titilan y agua turquesa con brillos y espuma; en las Cumbres la bruma cubre los valles.',
    '✨ Chispas y destellos al golpear, ondas en los críticos y una columna de luz al subir de nivel. Cada zona tiene su ambiente: luciérnagas, hojas, nieve, ceniza, arena o éter.',
    'Los duendes y la gente del pueblo parpadean, respiran y te saludan, y las armas raras brillan en cada golpe.',
    "📖 Cada monstruo tiene su historia (el Tunche, el Muki, el Amaru…), y Tito, Grumo, el Sabio y Lila hablan con más gracia. Toca el contador del evento para leer la leyenda de la T'anta Wawa.",
  ] },
  { n: 107, fecha: '1 nov 2026', items: [
    "🍞 Desde el 3 de noviembre, en ORIGINS el pueblo se llena de t'anta wawas con carita y la Abuela pone su puesto de panes en la plaza; en la Cosecha llegan las mazorcas de maíz morado. La píldora del evento cuenta los días para el próximo.",
    'Nuevo botón verde 📣 +oro siempre a la vista para invitar a tus amigos, y las invitaciones por WhatsApp y Telegram dicen el premio para los dos.',
    'En el celular las ventanas se ven casi a pantalla completa y el chat ya no tapa la mochila.',
    'El AUTO ya no deja a tu duende solo en plena pelea y no se pausa al volver de WhatsApp. El Pack de bienvenida espera a que termines de luchar.',
    'Los duelos amistosos igualan el nivel siempre. En CLASSIC, si se cae tu internet ves un aviso arriba y el juego se reconecta solo.',
    'Nombres más seguros: sin groserías ni imitaciones del equipo, y si eliges nombre como invitado lo conservas al crear tu cuenta.',
    'Los cofres pagan su tesoro completo en los 12 primeros de cada día, y en CLASSIC pagan según tu nivel.',
  ] },
  { n: 106, fecha: '1 nov 2026', items: [
    '¡Ponle nombre a tu duende! Si todavía te llamas «DuendeNNNN», entra en ? → Ajustes y elige tu nombre gratis (una vez).',
    'Los objetos épicos y legendarios tienen nombre propio, como «Sandalias del Inti», y el cofre legendario del cielo 3D da equipo épico o mejor (los 12 primeros cofres del día pagan completo).',
    'Duelos justos: sin pociones y con el nivel igualado; al recibir un reto ves las reglas.',
    'Puedes cortar el «Sorbo del Cántaro» de los jefes pegándoles fuerte mientras beben.',
    'Invita a un amigo al grupo escribiendo su nombre en Amigos; si juegan juntos, quedan como amigos.',
    'El color de nombre que compraste ya se ve en ORIGINS 3D. CLASSIC gasta mucho menos de tu plan de datos al cazar.',
    'Si te quedas dormido con el AUTO prendido, se pausa solo a los 15 minutos. Desde el arcade puedes saltar al juego online con «🌍 JUGAR ONLINE».',
  ] },
  { n: 105, fecha: '1 nov 2026', items: [
    "🎃 Último día de la Noche de Duendes: disfraces de mascota 25% más baratos hasta la medianoche de Perú. ¡Mañana 3 de noviembre empieza la Semana de la T'anta Wawa!",
    'En ORIGINS, con el AUTO tu duende espera a que salgan más monstruos y sigue solo, y toma una poción cuando su vida baja del 30 %.',
    'En la pantalla de carga de ORIGINS puedes tocar «🔇 Jugar sin sonido», ideal en el bus. En Telegram la carga aparece al instante.',
    'En el celular en vertical, la tienda usa casi toda la pantalla y la ficha del monstruo ya no tapa tu vida.',
    'Si juegas como invitado y luego creas tu cuenta, no pierdes el premio por tus amigos invitados.',
    'En iPhone, desde Facebook o Instagram, «Abrir en el navegador» lleva tu duende a Safari sin escribir códigos.',
  ] },
  { n: 104, fecha: '1 nov 2026', items: [
    'La oferta de bienvenida ya no se abre en medio de una pelea, y los avisos no tapan la ventana para elegir tu clase.',
    'La página /jugar/ ya no baja el juego por adelantado con conexión 3G o más lenta.',
    '/miscompras en el bot muestra bien tus skins activadas y tus compras antiguas, y si una compra con Stars falla la Mini App te explica el motivo.',
    'Con el celular en horizontal, el consejo de la pantalla de carga ya no tapa la barra.',
  ] },
  { n: 103, fecha: '1 nov 2026', items: [
    'Al entrar por primera vez a ORIGINS, la cámara ya mira hacia los goblins de tu primera misión y mientras carga ves consejos y una barra que avanza.',
    'La Caza del día se cobra sola al cazar el monstruo 25, y te dice cuándo sale la próxima.',
    'Con el auto-ataque puesto la pantalla del celular ya no se apaga, y tu duende vuelve a atacar solo tras reconectar.',
    'En el celular, «Equipar lo mejor» sale arriba de la mochila y la 🎒 te avisa con un punto rojo cuando tienes una pieza mejor.',
    'Compra skins con oro desde cualquier lugar del mapa. Los paquetes avisan antes de pagar que El Duende los entrega a mano, en 24 h como máximo.',
    'El cofre épico del día 7 de tu racha se celebra con brillo y sonido. Como invitado, puedes crear tu cuenta desde Ayuda.',
    'Si caes ante un enemigo muy fuerte, el juego te dice dónde subir antes; en CLASSIC te avisa si entras a una zona muy alta.',
  ] },
  { n: 102, fecha: '1 nov 2026', items: [
    'El chat ya no bloquea frases normales como «juego desde el celular», «lo vi en facebook» o un «jajajaja» largo; sigue bloqueado pasar WhatsApp, redes, números y billeteras.',
    'Si juegas ORIGINS o CLASSIC, el bot te manda como mucho un aviso al día (se apaga con /avisos off).',
    'Los cofres de ORIGINS pagan según tu nivel, y ya no sale «¡JEFE DERROTADO!» cuando un jefe se retira.',
    'Como invitado, a nivel 5 ves el Pack de bienvenida con su botón para crear tu cuenta gratis. En la tienda, «Crear cuenta / Entrar» te devuelve al paquete que querías.',
    'Al presumir con imagen, el enlace de invitación se copia solo para que lo pegues.',
    'El Kit Compañero llega a todos tus amigos aunque compartan la red del celular. Si pagas con Stars desde la web tienes 3 horas para completar el pago.',
    'El botón «¿La quieres?» es más grande y la tienda te lleva directo a esa skin.',
  ] },
  { n: 101, fecha: '1 nov 2026', items: [
    'Subir de nivel en ORIGINS ahora se siente: cartel grande, destello dorado, chispas y la cámara que se abre. Vencer a un jefe tiene su propia celebración «¡JEFE DERROTADO!».',
    'Presume tus logros con imagen en tus Estados de WhatsApp o en historias de Instagram y Facebook; cada amigo que entre con tu enlace les da oro a los dos.',
    'En ORIGINS ves cuántos duendes juegan ahora y cuántos jugaron hoy, y la Hora Feliz (20:00–21:00 de Perú) se ve en pantalla con su cuenta atrás.',
    'Toca a otro jugador para ver su skin y un botón «¿La quieres?».',
    'En CLASSIC, el AUTO salta solo al siguiente monstruo y tu golpe final se siente.',
    'El ranking semanal ya no borra la XP de quien está fuera del top 100, y el chat general guarda sus últimos mensajes.',
    'En el móvil, la caja de misiones plegada te muestra arriba la Caza del día lista para cobrar.',
  ] },
  { n: 100, fecha: '1 nov 2026', items: [
    'El mundo de ORIGINS ya no se congela si falla un monstruo o un jugador, y tu progreso se guarda siempre al cerrar, también como invitado.',
    'Si el servidor está lleno o hay un error al entrar, ves un aviso claro en vez de una carga congelada. CLASSIC y ORIGINS vuelven a abrir en iPhones con iOS antiguo.',
    'Con el auto-ataque, tu duende ya no se lanza solo contra jefes ni monstruos mucho más fuertes, y se detiene si te queda poca vida.',
    'En Telegram, los precios en Stars muestran cuánto pagas de verdad en soles. Si un pago con Stars falla, puedes volver a comprar al toque.',
    'El bot ya no promete entrega al instante: tu compra se entrega a mano en máximo 24 h.',
    'Si ya jugaste, la página de entrada te ofrece «Continuar con mi duende». Si invitas desde el 3D tu amigo entra al 3D, y desde el 2D al 2D.',
  ] },
  { n: 99, fecha: '1 nov 2026', items: [
    'Con el auto-ataque, tu duende sigue solo con el monstruo más cercano al matar uno.',
    'Si el jefe de tu misión es demasiado fuerte, la luz amarilla te lleva a un campamento de tu nivel. El Sabueso Infernal tiene menos vida.',
    'Juega en grupo más fácil en ORIGINS: ves a tus compañeros en el minimapa y en el mapa, su distancia en el marco del grupo, y el líder puede formar una banda de 10.',
    'Las skins de oro muestran una barra con cuánto te falta y cómo ganar ese oro jugando.',
    'Juega con una sola mano: Ajustes → Mando → joystick a la derecha. Toca un monstruo 2 veces para ir a atacarlo.',
    'Chat más seguro: las groserías se tapan y no se pueden compartir teléfonos ni datos personales. Los líderes invitan a su hermandad desde Amigos / En línea.',
    'Si abres el juego desde TikTok, te ayudamos a pasar tu duende a Chrome o Safari.',
  ] },
  { n: 98, fecha: '1 nov 2026', items: [
    'Si se va la señal en el mundo 3D, el juego sigue intentando conectar solo y vuelve a la partida sin recargar; hay un botón «Reintentar ahora».',
    'Al morir en ORIGINS te damos un consejo útil, y con poca vida el botón de la poción late en rojo.',
    'Invitar a un amigo abre tus chats de Telegram, y en Amigos hay un botón grande para invitar por Telegram o WhatsApp. Si tu amigo entra mientras no juegas, te queda el aviso en el buzón.',
    'Si llegas al día 7 de tu racha y faltas un día, ya no vuelves al día 1: sigues en la semana 2.',
    'En ORIGINS, si creas tu cuenta desde la tienda, vuelves al 3D con la tienda abierta.',
    'Los eventos empiezan y terminan a la medianoche de Perú y te dicen el oro que ganas; la Cueva del 3D suma puntos al Pase.',
    'Puedes añadir Duende Quest a tu pantalla de inicio para volver en un toque.',
  ] },
  { n: 97, fecha: '1 nov 2026', items: [
    'La recompensa diaria, las misiones del día y la racha ahora se renuevan a la medianoche de Perú, ya no a las 7 de la noche.',
    'Con mucha gente en el pueblo el juego va más fluido, y los recién llegados ya no aparecen todos amontonados.',
    'Conexión más ligera: el juego manda menos datos mientras te mueves, así va mejor con datos móviles.',
    'Al publicar una actualización, el juego guarda tu progreso y te pasa a la versión nueva cuando vuelves al pueblo, nunca en medio de un combate ni de un pago.',
    'Si pagas dos veces el mismo pedido por error, El Duende recibe el aviso para devolverte el cobro repetido.',
    'En el celular los botones del menú se tocan más fácil y CLASSIC de lado usa toda la pantalla.',
  ] },
  { n: 96, fecha: '1 nov 2026', items: [
    'Si entras con el enlace de un amigo recibes un kit de bienvenida (300 de oro, 5 pociones y el título «Compañero») y +25% de experiencia jugando en grupo con él hasta el nivel 10. Nueva lista «Mis invitados» en Amigos.',
    'Ahora puedes llevar tu duende de invitado a Telegram o a otro celular con un código de 6 letras y números: ❓ Ayuda → «📲 Llevar mi duende» (en CLASSIC: 👤 → «Pasar mi duende»).',
    'Si juegas desde el navegador, puedes pedir que te avisemos por Telegram cuando tu racha esté por perderse (+300 de oro al activarlo); se apaga con /avisos off.',
    'El aviso diario de Telegram ahora te habla de lo tuyo: tus amigos, tu hermandad, tu racha y tu próxima skin.',
    'También puedes pagar con Stars desde la web, y si cierras el pago sin terminar sale «Reintentar».',
    'ORIGINS, CLASSIC y el arcade abren más rápido: la carga solo espera lo necesario para empezar.',
  ] },
  { n: 95, fecha: '1 nov 2026', items: [
    '🎁 Nuevo Pack de bienvenida a US$1,99 (150 Stars): 15.000 de oro, 10 pociones y 3 escudos, rayos y fuegos, solo para tu primera compra.',
    '🧭 Las expediciones llegan a ORIGINS desde nivel 2: manda a tu mascota a explorar mientras no juegas. La primera dura solo 15 minutos.',
    'Tu primera caza siempre da un objeto y te sube a nivel 2, con celebración; la primera misión pide 5 goblins en vez de 8.',
    'Los objetos épicos y legendarios caen con un haz de luz y un botón para equiparlos, y puedes presumir tus grandes momentos en tu historia de Telegram.',
    'El botón Atrás del celular cierra la ventana abierta en vez de sacarte del juego.',
    'La tienda muestra el precio aproximado en soles. Nuevo en el bot: /miscompras y /paysupport, y en «Tus compras» un botón «¿Problema?».',
    'El mundo 3D va más fluido en celulares y PCs modestas y gasta menos batería en segundo plano.',
  ] },
  { n: 94, fecha: '1 nov 2026', items: [
    'Tu racha diaria ya no vuelve al día 1 después del día 7: cada semana seguida da más oro (hasta x1,5) y a los 14, 21 y 30 días ganas títulos y un color de nombre exclusivo. En el móvil la ves arriba con lo que te toca mañana.',
    'Al volver al juego verás un buzón con lo que pasó mientras no estabas, y cuando te entregan una compra aparece en grande para ponértela al momento.',
    'Entrar es más rápido: un toque y ya juegas como Guerrero; puedes cambiar de clase gratis hasta el nivel 10.',
    'Si no te alcanza el oro, el botón dice «Te faltan N» y te lleva al paquete justo. En «Tus compras» ves cuánto hace que pagaste y hasta cuándo llega tu entrega.',
    'Si tu amigo entra con tu enlace sin crear cuenta, ya cuenta como invitado tuyo.',
    'La conexión se recupera sola y más rápido, y pueden entrar muchos más jugadores desde la misma red móvil.',
    'Si abres el juego desde Facebook o Instagram, puedes llevar tu duende a Chrome o Safari sin perderlo.',
  ] },
  { n: 93, fecha: '1 nov 2026', items: [
    "🍞 Del 3 al 12 de noviembre llega la Semana de la T'anta Wawa: los monstruos sueltan t'anta wawas y con 50 y 200 ganas los títulos «Panadero Duende» y «Guardián de la T'anta Wawa». En ORIGINS ves tu avance bajo tu marco.",
    'Nuevo botón TIENDA dorado siempre a la vista en 2D y 3D; con el móvil en horizontal el menú ya no tapa VOLAR ni MONTAR.',
    'Invita por WhatsApp con un toque: el mensaje trae tu enlace y el premio para los dos. Si invitas desde el 3D, tu amigo entra directo al 3D.',
    'Al morir en ORIGINS revives cerca, en un claro seguro; tras 3 caídas seguidas no pierdes XP. En el Abismo ya puedes planear entre islas.',
    'Si tu equipo no puede abrir el 3D, te ofrecemos CLASSIC con el mismo duende. El juego carga más rápido: las imágenes pesan casi un tercio.',
    'La Mini App de Telegram muestra exactamente las Stars que se cobran.',
  ] },
  { n: 92, fecha: '31 oct 2026', items: [
    'Al entrar con tu cuenta (Telegram o correo) por primera vez, si jugabas como invitado ahora te preguntamos: «Pasar mi duende a esta cuenta» o «Empezar de cero». Tu duende nunca cambia de cuenta sin que lo elijas.',
    'Rankings limpios: solo cuentan las puntuaciones verificadas por el servidor, también las de la web.',
    'El canje de DQ en la web pide haber jugado de verdad, correo confirmado y una cuenta de al menos 3 días.',
  ] },
  { n: 91, fecha: '31 oct 2026', items: [
    'Seguridad: una auditoría con 50 agentes revisó todo el juego en PC y móvil; se corrigieron más de 60 fallos.',
    'Tu duende está más protegido: un enlace con datos de Telegram ajenos ya no puede hacerte entrar en otra cuenta ni llevarse tu personaje de invitado.',
    'Las compras de skins con SOL se vuelven a comprobar solas durante 2 minutos (y al volver a abrir el juego), así El Duende siempre recibe el aviso de tu pago.',
    'Juego más justo: sin vuelo infinito ni carreras falsas, el combo del 2D lo lleva el servidor, nadie ajeno puede curar en un duelo y los premios de invasiones y élites raros exigen ayudar de verdad.',
    'El chat bloquea mejor los enlaces de estafa disfrazados y /ignorar ya funciona también en grupo, hermandad e invitaciones.',
  ] },
  { n: 90, fecha: '31 oct 2026', items: [
    '🎃 Noche de Duendes en ORIGINS: el pueblo se llenó de calabazas con la cara encendida y de noche vuelan murciélagos sobre la plaza (hasta el 2 de noviembre).',
    'Durante la Noche de Duendes, los 7 disfraces de la mascota (Bruja, Momia, Frankenstein, Vampiro, Esqueleto, Lobo y Pirata) cuestan 25% menos de oro, en 3D y en 2D.',
    'Correr levanta polvo bajo los pies (arena en el desierto, nieve en las cumbres).',
    'Los golpes críticos se sienten más: la cámara da un pequeño empujón hacia el golpe.',
  ] },
  { n: 89, fecha: '30 oct 2026', items: [
    '7 skins nuevas de la mascota $DUENDE en la tienda, solo con oro: Bruja, Momia, Frankenstein, Vampiro, Esqueleto, Lobo y Pirata. Cada una viste a tu duende 3D con su ropa y su sombrero o peinado, y trae sus poderes.',
    'Interfaz de vidrio: botones más pequeños que responden al tocar, el menú ⋯ se abre con un rebote suave y las ventanas aparecen con animación.',
    'Más ambiente: viento en las alturas y el Abismo, pájaros de día, grillos de noche, gotas con eco en las cavernas y un toque suave al pulsar botones.',
    'Física más viva: el vuelo sube y baja con inercia, las cuestas frenan o aceleran un poco y el duende se aplasta al aterrizar y se estira al saltar.',
  ] },
  { n: 88, fecha: '27 oct 2026', items: [
    'Tu duende ahora es la mascota $DUENDE: cabeza cuadrada, ojos azules, cejas en bloque, mejillas, sonrisa con colmillos, orejas con interior naranja y las dos espadas de píxeles a la espalda.',
    'Disfraces en el editor de apariencia (⋯ → 👤): Pirata con parche, Vampiro, Momia, Militar, Campesino y Bruja, como los duendes de $DUENDE. Los ven todos.',
    'En el Pueblo Duende suena el tema oficial de Duende Quest; fuera, la música andina de cada zona.',
    'Movimiento más fluido: los demás jugadores y los monstruos se mueven suaves aunque la red del móvil vaya a saltos.',
  ] },
  { n: 87, fecha: '27 oct 2026', items: [
    'Compras con Stars en el arcade (skins y $DUENDE): el equipo revisa cada pago y te lo acredita en breve; te avisamos por Telegram.',
  ] },
  { n: 86, fecha: '27 oct 2026', items: [
    '20 misiones secundarias en ORIGINS: dos historias por zona contadas por la gente del bosque (la Abuela Sisa, el Chamán Amaru, la Herrera Coya, la Farera Quilla…). Salen solas en tu panel al llegar a cada zona y avanzan con lo que ya haces: cazar, recoger, pescar, abrir cofres y fabricar.',
    'Nuevas recetas con la Artesana Lila: Chicha Morada del Duende (+10% de oro y +5% de experiencia por caza durante 30 min) y Mazamorra Morada (5 pociones y un escudo).',
    'Los aventureros del pueblo llevan atuendos como los duendes de $DUENDE: pirata, militar, vampiro, momia y campesino con sombrero de paja.',
    'La leyenda lleva el diario de las historias que completaste. Las skins de la web, como las compras del juego, las activa el equipo tras revisar el pago.',
  ] },
  { n: 85, fecha: '27 oct 2026', items: [
    'Compras con SOL, $DUENDE o Stars: cuando se confirma tu pago, el equipo te entrega la compra en tu personaje y te avisa aquí y por Telegram.',
  ] },
  { n: 84, fecha: '27 oct 2026', items: [
    'Tu duende 3D se parece más a la mascota de $DUENDE: piel verde lima, orejas largas hacia arriba, ojos grandes y amables con cejas marcadas. Los goblins enemigos siguen con su cara de pícaros.',
  ] },
  { n: 83, fecha: '27 oct 2026', items: [
    'Móvil y Telegram: más juego y menos ventanas. Los avisos salen pequeños arriba (como mucho dos) y ya no tapan a tu duende, el premio del día es un aviso corto en vez de una ventana, la leyenda se abre sola solo la primera vez (la barra morada de la chicha sigue siempre a la vista) y el editor de apariencia ya no se abre solo (está en ⋯ → 👤).',
  ] },
  { n: 82, fecha: '27 oct 2026', items: [
    'Pagos más seguros: cada pago en la cadena vale para un solo pedido, los pedidos en $DUENDE nunca comparten monto, un pago hecho después del plazo lo revisa el equipo a mano y el precio de $DUENDE se comprueba con dos fuentes.',
    'Las librerías de las wallets (TON Connect y Solana) se cargan con versión fija y huella verificada.',
  ] },
  { n: 81, fecha: '26 oct 2026', items: [
    'Nadie puede hacerse pasar por el equipo con letras parecidas (Adm1n, EIDuende, M0derador…): esos nombres quedan reservados.',
    'En el Abismo, cerrar el juego sobre el vacío o justo después de un golpe de la otra facción cuenta como caer (antes era una huida gratis al pueblo).',
  ] },
  { n: 80, fecha: '26 oct 2026', items: [
    'En el móvil (también fuera de Telegram) el juego vibra al pegar, al dar un crítico y cuando pica un pez.',
  ] },
  { n: 79, fecha: '26 oct 2026', items: [
    'Nueva mecánica de jefes en ORIGINS: por debajo del 60 % de vida, los jefes de zona intentan beber el «Sorbo del Cántaro» (3 s, con barra de lanzamiento). Córtalo con Patada, Zurrar, Contrahechizo, Silencio o un aturdimiento; si no, se curan un 12 %.',
  ] },
  { n: 78, fecha: '26 oct 2026', items: [
    'Corrientes de viento en el Abismo (como en AION): 12 columnas de aire celeste entre las islas. Crúzalas volando o planeando y tus alas se recargan al momento.',
    'Móvil más limpio al empezar: el botón MONTAR aparece cuando tienes montura y FIJAR desde nivel 3.',
    'Términos actualizados con el premio de nivel 60 (2 litros de chicha morada por personaje, fuera del límite mensual).',
  ] },
  { n: 77, fecha: '26 oct 2026', items: [
    'Nuevo logro «Duende Valiente» por tu primera caza (+50 oro y título), para que desde el primer minuto se note que avanzas.',
    'La cueva del Rey Goblin en ORIGINS ya suma puntos a la gesta semanal de tu hermandad.',
  ] },
  { n: 76, fecha: '26 oct 2026', items: [
    'La cadena del Guardia Tito ahora cuenta una historia: cada una de las 40 misiones explica por qué importa, desde las linternas del pueblo hasta el Dragón Ancestral que guarda el último pedazo del Cántaro.',
  ] },
  { n: 75, fecha: '26 oct 2026', items: [
    'Los avisos largos (historia de cada zona, reliquias, premios) se quedan en pantalla el tiempo justo para leerlos.',
    'Al elegir clase se abre el editor de tu duende (cara, pelo, altura) cuando ya viste el premio del día.',
    'Al volver de Telegram u otra app el joystick y SUBIR ya no se quedan pegados; en iPhone el sonido vuelve tras una llamada; la cueva y el Abismo tienen su propia música.',
    'Las invitaciones compartidas desde ORIGINS ya cuentan, y al cambiar de mes los premios del pase que alcanzaste se cobran solos sin reconectar.',
  ] },
  { n: 74, fecha: '26 oct 2026', items: [
    'Para jugar en grupo: hasta 30 personajes nuevos por conexión y hora (antes el 7.º amigo de la misma wifi quedaba fuera).',
    'Telegram: si tu sesión caduca, el juego te pide reabrirlo desde el bot en vez de meterte en un duende nuevo de nivel 1; los botones 2D y ⌂ conservan tu sesión de Telegram, y el botón Atrás ya no deja el juego congelado.',
    'El código de rescate de la página de inicio guarda el código de tu duende anterior para que puedas volver a él.',
  ] },
  { n: 73, fecha: '26 oct 2026', items: [
    'Chicha morada en ORIGINS: toca la barra morada 🥤 para ver tus puntos y reclamar los tres premios (nivel 60 = 2 litros; por puntos = 1 litro, hoy con 25.000 y 100.000). Al cazar verás el «+N 🥤».',
    'Las 10 reliquias del Cántaro: al reunirlas todas, la historia te lleva al Núcleo del Abismo y al premio del nivel 60. El jefe cuenta para su zona aunque pelee junto al borde.',
    'Títulos sobre el nombre en ORIGINS (el tuyo y el de los demás), aviso de talentos y especialización al subir de nivel desde el 10, y el talento Agilidad ya acelera de verdad.',
    'Juego en grupo en la misma wifi: ya entran 20+ personas desde la misma conexión sin que el servidor eche a nadie. Tras la desconexión por inactividad, tocar la pantalla te devuelve al juego.',
  ] },
  { n: 72, fecha: '26 oct 2026', items: [
    'Pesca y recolección sin cortes: tocar mientras esperas la picada ya no corta el sedal, la picada vibra en Telegram, y recoger o pescar para el ataque automático para que no se cancele.',
    'Las monturas ganadas (amigos, Torre, Abismo) ya se pueden montar sin ir al Mercader, y dentro de la cueva no se monta.',
    'El aviso de botín dice qué cayó y su rareza; «Vender comunes» ya no vende piezas que serían una mejora; otro elixir igual suma su tiempo.',
    'Morir y cerrar Telegram ya no te revive donde caíste, y el botón Revivir no te deja atascado si se corta la conexión.',
  ] },
  { n: 71, fecha: '26 oct 2026', items: [
    'Vuelo más seguro: cuando se cansan las alas planeas en vez de caer en picado, VOLAR pasa a PLANEAR en el aire y las alas descansan también quieto en el suelo.',
    'Susurros, /reportar e /ignorar funcionan con nombres que llevan espacios (los de Telegram). También vale escribir el nombre entre comillas.',
    'En ORIGINS se compra en cualquier punto del Pueblo Duende, y ponerte una montura, alas, color o mascota que ya tienes vale en cualquier sitio.',
    'Abismo: la facción se confirma antes de elegirla (es para siempre), el ataque automático no te lleva al vacío y el Guardián del Núcleo ya no ataca a la facción que defiende. Si el líder del grupo se desconecta, otro toma el mando.',
  ] },
  { n: 70, fecha: '26 oct 2026', items: [
    'Misiones del día y de la semana a la vista (toca el panel): en ORIGINS ya no salen tareas de CLASSIC (expediciones, Torre) que bloqueaban el bono.',
    'Al cumplir una misión de la cadena se anuncia la siguiente; si caes peleando contra un jefe también cobras, y el primer hito ya cuenta su secreto.',
    'Más justo: el encargo del jefe de zona pide al jefe de verdad, los élites raros y el Capitán de invasión premian a quien ayudó de verdad (con aviso si te faltó), y el Capitán llega con al menos 3 minutos de reloj.',
    'Sacerdote: las curas nunca van al enemigo ni a un aliado lejano; Dolor y Renovar ya no se anulan al repetirlos. Pícaro: Golpe Siniestro pega más que un golpe normal y el Sigilo espera tu habilidad.',
    'El objeto épico del día 7 ya no se vende solo con la bolsa llena, el pase avisa en ⋯ en el móvil y la cueva del Rey Goblin se puede repetir.',
  ] },
  { n: 69, fecha: '26 oct 2026', items: [
    'Los 10 pedazos del Cántaro Eterno: vence al jefe de cada zona en sus encargos 🧭 para recuperar su pedazo. La leyenda lleva la cuenta (✓ recuperados) y cada pedazo cuenta su historia.',
    'Si pulsas ATACAR o FIJAR sin monstruos cerca, el juego te dice adónde ir, y la bienvenida del primer día ya no queda tapada por la elección de clase.',
  ] },
  { n: 68, fecha: '26 oct 2026', items: [
    'Móvil y Telegram más jugables: vista más amplia en vertical, la cámara se pone sola detrás de tu duende al caminar y el botón ATACAR muestra PARAR cuando el ataque automático está puesto.',
    'Tutorial arreglado en el móvil: textos cortos, el paso 4 señala tu habilidad de verdad y el último paso entrega la misión con un toque.',
    'El Guerrero gana Ira al pegar en ORIGINS, la Bola de Fuego ya no se cancela sola, la Polimorfia no se rompe con tu propio ataque y la Carga en el Abismo no te tira al vacío.',
    'Telegram a pantalla completa: los paneles ya no bajan de más ni chocan con el joystick. La leyenda y el premio diario ya no se pisan, y el juego no se recarga mientras escribes o tienes una ventana abierta.',
  ] },
  { n: 67, fecha: '26 oct 2026', items: [
    'Invasiones más justas: para cobrar el premio hay que ayudar de verdad (al menos 3 invasores o el capitán), y la experiencia va según tu nivel.',
    'Más protección: el chat y el mensaje de hermandad bloquean los trucos con caracteres invisibles, y el código para vincular cuentas no se puede adivinar a base de intentos.',
  ] },
  { n: 66, fecha: '26 oct 2026', items: [
    'Arreglada la página de inicio: los botones JUGAR vuelven a funcionar en todos los navegadores.',
    'Más seguridad: nadie puede caminar sobre el vacío del Abismo sin alas, el chat de los invitados nuevos no se puede saltar y los reportes llegan limpios al equipo.',
  ] },
  { n: 65, fecha: '26 oct 2026', items: [
    'Lore en cada rincón de ORIGINS: cada zona te cuenta su historia al entrar, y la leyenda muestra los 10 pedazos del Cántaro Eterno y dónde cayó cada uno.',
    'Los PNJ del pueblo hablan: Tito, Grumo, el Sabio y Lila tienen frases propias sobre el Cántaro, la chicha y el Rey Goblin.',
    'Aventureros del pueblo (PNJ): Quilla, Inti, Killa, Wayra, Sumaq y compañía pasean por la plaza y comentan lo que pasa. Llevan «PNJ» en el nombre: no son jugadores.',
    'Al encontrar el hito de cada zona se revela un secreto, y al llegar a nivel 60 el Cántaro se llena de nuevo.',
  ] },
  { n: 64, fecha: '26 oct 2026', items: [
    'Premio real: quien llegue a nivel 60 se lleva 2 litros de chicha morada a su casa. Siempre a la vista en pantalla con tu progreso (Nv X/60) y se reclama con un toque al llegar.',
    'El camino al 60 es más largo: desde el nivel 10 cada nivel pide más experiencia (el 60 cuesta 4 veces lo de antes). Las misiones, mazmorras y encargos dan más en proporción.',
    'Chat de ORIGINS arreglado en el móvil: botón ➤ para enviar, y los invitados nuevos hablan en el chat de su zona.',
    'Tu duende viste un poncho andino azul con franjas doradas.',
  ] },
  { n: 63, fecha: '25 oct 2026', items: [
    'Todas las ventanas (mochila, libro, tienda, pase, logros, mapa, amigos, hermandad, ranking y ayuda) se adaptan al móvil: casi todo el ancho, títulos y pestañas a escala y nada se sale.',
    'La leyenda del Cántaro te recibe en cada sesión, y la mascota $Duende con su chicha morada aparece en la carga y en la historia.',
  ] },
  { n: 62, fecha: '25 oct 2026', items: [
    'Cielo nuevo en ORIGINS: degradado del horizonte al cenit, halo del sol y nubes que pasan sobre el mundo.',
    'El juego se actualiza solo: si hay una versión nueva, te avisa y se recarga cuando no estás peleando (en Telegram ya no hace falta cerrarlo).',
    'En el móvil desaparece la barra vacía del chat cuando no hay mensajes.',
  ] },
  { n: 61, fecha: '25 oct 2026', items: [
    'ORIGINS se ve mucho mejor en el móvil y en Telegram: paneles más pequeños, objetivo arriba al centro, minimapa reducido, barra de acciones en una sola fila y la cámara un poco más cerca para ver bien a tu duende.',
    'Nueva historia: «La leyenda del Cántaro». El Rey Goblin rompió el Cántaro Eterno de chicha morada y tú debes devolverla al pueblo. Se cuenta al entrar por primera vez y está siempre en la ayuda (?).',
  ] },
  { n: 60, fecha: '24 oct 2026', items: [
    'Un solo precio para cada skin, igual en la web, el arcade, Telegram y los dos juegos: Táctico US$1, Nigromante US$2, Rey US$3, Berserker US$7 y Legendaria US$15. Comprarla directa nunca sale más caro que comprar oro para ella.',
    'Las compras se entregan solas: en cuanto el pago con SOL o $DUENDE se confirma en la red (monto exacto) o Telegram confirma tus Stars, la compra aparece en tu personaje en CLASSIC y ORIGINS.',
    'Fuera de la web la sección de staking que estaba oculta.',
  ] },
  { n: 59, fecha: '24 oct 2026', items: [
    '¡Encargos de zona en ORIGINS! Cada una de las 10 zonas tiene 5 encargos que no son «mata N»: encuentra su hito (un obelisco con un cristal; sigue la columna celeste), recoge plantas o vetas, sobrevuélala a 25 m, abre uno de sus cofres y vence a su jefe.',
    'Cada encargo da XP y oro; completar los 5 de una zona da un premio extra. Nuevos logros con título: Explorador (1 zona), Cartógrafo (5) y Leyenda de ORIGINS (las 10).',
  ] },
  { n: 58, fecha: '24 oct 2026', items: [
    'ORIGINS más limpio en Telegram y pantallas estrechas: a la vista solo mochila, mapa, chat y ⋯ (lo demás dentro), minimapa más pequeño, misiones plegadas (tócalas para verlas) y en la barra solo la próxima habilidad por aprender.',
    'La columna amarilla de misión ya no desaparece sin más: al llegar queda un aro en el suelo, te dice qué hacer y los monstruos de tu misión llevan ❗ encima.',
    'Chat seguro: se bloquean direcciones de cartera, enlaces y frases semilla. Nuevo /ignorar Nombre y /reportar Nombre motivo (también con los botones 🔇 y ⚠️ al tocar a un jugador).',
    'PvP más justo: contra jugadores el Escudo ya no da inmunidad, el Fuego no multiplica y la forja cuenta hasta +5. En el Abismo las alas de pago vuelan como las de Dragón, y el mTON de los jefes no depende de la skin.',
    'Logros con aviso también en ORIGINS, pista del joystick en el móvil y el aviso de «guarda tu duende» desde el nivel 3 (una vez al día).',
  ] },
  { n: 57, fecha: '24 oct 2026', items: [
    'En el Abismo, caer ante la otra facción ya solo cuesta Puntos del Abismo (no pierdes experiencia), y la ventana de muerte dice que revives en tu bastión. En CLASSIC, la invitación a ORIGINS sale al terminar tu primera misión, no encima del selector de clase.',
  ] },
  { n: 56, fecha: '24 oct 2026', items: [
    'ORIGINS ya no suena de fondo: con la app minimizada o en otra pestaña, los golpes y la fanfarria se callan de verdad. Y los élites del Abismo vuelven a poder alcanzarte en la orilla de las islas.',
  ] },
  { n: 55, fecha: '24 oct 2026', items: [
    'Combate con más sensación en ORIGINS: el borde de la pantalla destella en rojo hacia quien te pega (y late con poca vida), los botones muestran los segundos de enfriamiento, quien te ataca pasa a ser tu objetivo y los jefes de zona avisan su pisotón. Los monstruos te rodean en vez de amontonarse y los élites del Abismo ya no se atascan en la orilla.',
    'Hecho para pocos jugadores: el jefe mundial escala con quienes pelean (no con todos los conectados), el sanador cobra en jefes, invasiones y raros, y el Capitán de la invasión ya no aparece en medio del pueblo.',
    'Misiones más claras: avisan si el monstruo es demasiado fuerte y dicen dónde subir, Tito entrega la misión cumplida al hablarle, y las cazas de Nv 17-28 dan algo más de XP. La Torre te devuelve a tu subida si se corta la conexión.',
    'Más pulido: fanfarria al subir de nivel en ORIGINS, música que se calla al salir de la app, paneles de ORIGINS que caben en el móvil sin tapar el joystick, Elo justo entre niveles distintos y tu hermandad celebra cuando subes de nivel.',
  ] },
  { n: 54, fecha: '24 oct 2026', items: [
    'Ajustes finos: los móviles con ahorro de batería (30 fps) ya no pierden distancia de visión en ORIGINS, los botones del grupo de CLASSIC ya no pierden clics, el regalo al invitador ya no se pierde si estaba entrando, y los nombres de hermandad de varias palabras (como «Hijos del Duende») vuelven a valer.',
  ] },
  { n: 53, fecha: '24 oct 2026', items: [
    'ORIGINS va mejor en móviles modestos: empieza en calidad Baja en los Android flojos, acorta la vista sola si hace falta y el bosque lejano pesa menos. Además ya puedes acercar y alejar la cámara pellizcando con dos dedos y tocar cerca de un monstruo basta para elegirlo.',
    'Más fácil empezar: entras como invitado sin escribir nombre, al elegir clase ves para qué sirve cada una, y los avisos ya no te piden pulsar teclas si juegas en el móvil.',
    'CLASSIC: el teclado del móvil ya no tapa el chat, el oro se ve en el HUD del móvil, los cofres dan el doble de oro y más equipo, y nuevo «Reforjar» para gastar oro a nivel 60. En grupo, «Ir con él» te lleva gratis a la zona de un compañero.',
    'Cinco logros nuevos de constancia (14, 30 y 60 días jugados; 10 y 30 días con las diarias completas). La app instalada se actualiza sola al volver si salió una versión nueva.',
  ] },
  { n: 52, fecha: '24 oct 2026', items: [
    'Arreglos tras revisar todo lo de esta noche: la reconexión ya no te echa con «tu cuenta ya está entrando» si el servidor tarda, planear desde el borde de una isla del Abismo ya no te mata, la ventana de Amigos de ORIGINS se ve bien en el móvil y la oferta de primera compra con Stars vuelve a funcionar.',
  ] },
  { n: 51, fecha: '24 oct 2026', items: [
    'ORIGINS para nuevos: tutorial de los primeros minutos, la misión del Guardia Tito se cobra sola al cumplirla y la caza del día se cobra tocando el rastreador (en móvil, el rastreador muestra también el progreso del día).',
    'Rachas y diarias justas para Perú: la recompensa diaria y las misiones nuevas llegan en vivo a las 19:00, y la racha no se pierde por la medianoche UTC si jugaste en las últimas 30 h.',
    'Social: el amigo que entra con tu enlace queda en tu lista de amigos, al entrar ves los últimos mensajes del chat y de tu hermandad, y ORIGINS tiene lista de amigos y conectados.',
    'App instalable también desde CLASSIC y ORIGINS (botón «⬇ Instalar»), la pantalla de inicio te ofrece CONTINUAR en tu último juego y los números pequeños del HUD de CLASSIC se leen mejor en el móvil. El nivel de los monstruos peligrosos lleva «!» o «!!» (no solo color).',
  ] },
  { n: 50, fecha: '24 oct 2026', items: [
    'Seguridad reforzada tras una auditoría completa: se cierran trampas de velocidad, de flotar en el aire y de caminar sobre el vacío del Abismo, y ya no se puede farmear a salvo desde la orilla de las islas.',
    'El servidor resiste mejor los abusos: límites a reconexiones en bucle, a cambios de clase, portales y wallet en ráfaga, y a conexiones que no se identifican. Tu progreso se guarda igual.',
  ] },
  { n: 49, fecha: '24 oct 2026', items: [
    'Todo carga más rápido: ORIGINS baja sus piezas en paralelo, el terreno ya no da tirones en móviles modestos y la pantalla de inicio no descarga el vídeo si tienes ahorro de datos.',
    'Conexión más fuerte: si la red se cae (cambio de wifi a datos, ascensor, Telegram minimizado) el juego lo detecta, avisa con «Reconectando…» y vuelve solo, sin quedarse congelado.',
    'Móvil: en CLASSIC puedes deslizar el pulgar de ◀ a ▶ sin levantarlo, y ORIGINS en horizontal coloca el menú arriba y las acciones a la derecha sin taparse.',
  ] },
  { n: 48, fecha: '24 oct 2026', items: [
    '¡Instala $DUENDE como app! En Chrome, Edge o Android toca «⬇ Instalar app» en la pantalla de inicio; en iPhone: Compartir → «Añadir a pantalla de inicio». Abre al instante, a pantalla completa y con accesos directos a ORIGINS y CLASSIC.',
  ] },
  { n: 47, fecha: '23 oct 2026', items: [
    'Un duende, dos formas de entrar: vincula tu cuenta de Telegram con la de correo (botón 👤 → «Generar código» en una y escríbelo en la otra). Entres por donde entres, juegas con el mismo duende en CLASSIC y ORIGINS, y tus skins compradas valen igual.',
  ] },
  { n: 46, fecha: '23 oct 2026', items: [
    'Tu progreso ahora tiene copia de seguridad diaria fuera del servidor del juego: si algo fallara, tu duende, tu oro y tu equipo se pueden recuperar.',
  ] },
  { n: 45, fecha: '23 oct 2026', items: [
    'Temporada del Abismo: cada mes compiten la Luz y la Sombra. Tus Puntos del Abismo te suben de liga (Bronce, Plata, Oro y Diamante) y al cerrar el mes cobras oro, pociones y equipo; aunque entres semanas después, el premio te espera.',
    'La facción ganadora cobra un 50 % más y el podio se lleva un legendario y el título «Campeón del Éter». Nuevos títulos: «Vencedor del Éter» y «Señor del Éter». Mira el marcador en 🏆 Ranking → Abismo.',
    'Equilibrio de facciones: la facción con menos miembros recibe la Bendición del Éter (PA ×1,5) y quien se une a ella cobra un bono de reclutamiento (oro, objeto épico y 40 PA). Si en el Abismo sois la mitad que el enemigo, PA ×2.',
  ] },
  { n: 44, fecha: '23 oct 2026', items: [
    'ORIGINS tiene 30 cofres del tesoro escondidos (3 por zona): comunes, épicos y uno legendario en lo más alto de cada zona, con equipo seguro. Aparecen en el minimapa y el seguimiento te señala el más cercano.',
    'Élites raros ★ en el mundo 3D: brillan, salen en el minimapa y dan 4× XP, 5× oro y un objeto raro. Y cada 15-20 minutos llega una invasión a una zona: frena a los invasores, derrota a su Capitán y llévate el botín.',
    'Las misiones de ORIGINS se entregan desde cualquier sitio (toca «¡Lista!»), hay misiones del día nuevas (cofres, élites raros, invasiones) y si vuelves tras 3 días o más te espera un regalo de bienvenida.',
  ] },
  { n: 43, fecha: '23 oct 2026', items: [
    'ORIGINS ya no se desconecta para siempre al minimizar Telegram o bloquear el móvil: al volver se reconecta solo, al momento.',
    'Si juegas como invitado, el juego te avisa de cómo no perder tu duende: crear cuenta o guardar tu código de rescate. En la pantalla de inicio puedes usar ese código en otro navegador.',
    'El guardado del servidor reintenta si algo falla: tu progreso no se pierde.',
  ] },
  { n: 42, fecha: '23 oct 2026', items: [
    'Maestría después del nivel 60: tu experiencia ya no se pierde. Llena la barra de Maestría (★) y cada nivel te da oro; cada 5, un objeto épico. No da estadísticas, así que el PvP sigue justo.',
    'En el nivel 60 tu XP vuelve a contar en el ranking semanal, y las misiones diarias siguen dando progreso.',
  ] },
  { n: 41, fecha: '23 oct 2026', items: [
    'PvP justo: en los duelos y en el Abismo las ventajas de combate de las skins no cuentan; todos pelean igual. Contra monstruos las skins siguen dando sus poderes.',
    'Arreglado en ORIGINS: hermandades, cobro del pase y código de amigo ya llegan al servidor (antes no funcionaban en el 3D).',
    'Misiones del día y de la semana visibles en ORIGINS, y un cambio gratis al día (🔄) en los dos juegos. Con poca gente conectada ya no salen misiones de grupo ni del jefe mundial.',
    'Pase: si vas por detrás del ritmo del mes ganas puntos dobles, y lo que quede sin cobrar al cambiar de mes se cobra solo.',
  ] },
  { n: 40, fecha: '23 oct 2026', items: [
    'Nuevo inicio: el botón ⌂ de los dos juegos te lleva a una pantalla ligera para elegir mundo, con tu nombre, el tráiler de ORIGINS, el duende de CLASSIC animado, el jefe mundial en directo y los jugadores conectados.',
    'En la web, «Jugar» y «Jugar gratis ahora» llevan a ese mismo inicio para que elijas ORIGINS o CLASSIC.',
  ] },
  { n: 39, fecha: '23 oct 2026', items: [
    'Los juegos estrenan nombre: el MMO 2D es $DUENDE CLASSIC y el mundo abierto 3D es $DUENDE ORIGINS. Mismo duende, mismo servidor.',
    'Una skin, dos juegos: lo que compras o ganas (skins, alas, oro, equipo y nivel) vale a la vez en CLASSIC y en ORIGINS.',
    'Portada nueva: elige tu juego con su tráiler, que ahora tiene música y sonido (toca «Activar sonido»).',
  ] },
  { n: 38, fecha: '23 oct 2026', items: [
    'Hermandades en el mundo 3D (botón 🛡): fúndala, invita desde el marco del jugador, ascienda oficiales, cambie el color y el mensaje del día, y siga la gesta semanal.',
    'Chat de hermandad: escribe /h y tu mensaje. El nombre de tu hermandad sale bajo el tuyo, en su color.',
    'Ranking en el 3D (botón 🏅): semana, nivel, duelos, hermandades y torre, con la cuenta atrás del cierre semanal.',
  ] },
  { n: 37, fecha: '23 oct 2026', items: [
    'Recompensa diaria en el mundo 3D: al entrar ves tu racha de 7 días, lo que ganas hoy y lo que te espera mañana (si faltas un día, retrocede).',
    'Pase de temporada en el 3D (botón 🎟): 20 niveles de premios gratis que se reinician cada mes, con un aviso rojo cuando tienes premios por cobrar.',
    'La barra de botones de arriba ya no se sale de la pantalla en ventanas estrechas.',
  ] },
  { n: 36, fecha: '23 oct 2026', items: [
    '¡El mundo abierto 3D ya está a un toque! Botón «🌌 3D» destacado en el juego, aviso con vídeo al entrar y acceso directo en la portada y en el menú de Telegram.',
    'En el 3D: tu mismo duende (nivel, oro, equipo y skins), vuelo con alas, el Abismo de Éter con PvP de facciones y el asedio de la Fortaleza del Núcleo.',
  ] },
  { n: 35, fecha: '23 oct 2026', items: [
    'Tu duende 3D se parece por fin al de los dibujos: nariz ganchuda, ojos ámbar con cejas fruncidas, sonrisa con dientes y orejas grandes. Los ojos grandes y tiernos siguen como opción en el editor de aspecto.',
    'Skins rediseñadas como en su imagen: Táctico con capucha, visor y teclado holográfico; Nigromante con capucha, ojos que brillan, orbe y humo; Rey con corona de gemas, traje con neón y móvil con el gráfico.',
    'Berserker con peluca de juez, corona, toga dorada, chorrera, mazo y anillos de runas; Legendaria con ojos de fuego, hombreras con púas, orbe y katana de neón.',
    'Cuerpo más trabajado: hombros redondos, pulgares, punteras en las botas y manos más grandes.',
  ] },
  { n: 34, fecha: '23 oct 2026', items: [
    'Telegram a pantalla completa en el móvil: el mundo 3D ocupa toda la pantalla y el HUD se aparta de los botones de Telegram.',
    'Vibración al golpear, al recibir daño, en los críticos, al subir de nivel y al abatir a un rival (en Telegram).',
    'Nuevo botón 📣 para invitar amigos: en Telegram publica una historia con una imagen del juego y el enlace del bot.',
    'Al subir de nivel: lluvia de luz dorada y, cada 5 niveles, «Presúmelo en tu historia». El botón Atrás de Telegram cierra las ventanas.',
    'Más fluido al empezar: los gráficos se preparan durante la carga y la música se pausa si minimizas Telegram.',
  ] },
  { n: 33, fecha: '23 oct 2026', items: [
    '¡Asedio de la Fortaleza del Núcleo! Cada 2 horas (a las :25 de las horas pares, hora UTC) hay 20 minutos de asedio en el Abismo de Éter, con aviso 2 minutos antes.',
    'La facción que no es dueña rompe la Puerta del Núcleo. Entonces despierta el Guardián del Núcleo: ondas avisadas en el suelo, guardia real al 50% y furia al 30%. Quien más lo daña se queda la fortaleza.',
    'Máquinas de asedio: en tu bastión, acércate a la catapulta, la balista o el trebuchet y pulsa E para disparar a la puerta desde lejos.',
    'Premios del asedio: Puntos del Abismo y oro para quien aporte (2 completos al día). Si se acaba el tiempo, resisten los defensores. La facción dueña gana +1 PA por cada élite.',
    'El Núcleo y las banderas de la fortaleza muestran el color de la facción dueña; el panel del Abismo enseña el tiempo, la vida de la puerta y la del Guardián.',
  ] },
  { n: 32, fecha: '23 oct 2026', items: [
    'Mundo renovado con arte profesional CC0 de Kenney: nuevos árboles, pinos, palmeras, rocas, flores, setas y tocones, teñidos con los colores de cada zona.',
    'El pueblo, reconstruido: casas de piedra y entramado de madera con ventanas, puertas y chimeneas, una fuente en la plaza, puestos de mercado, carros, faroles y un molino de viento.',
    'Los bastiones del Abismo, ahora fortalezas: torres con estandartes, murallas con puertas y catapultas, balistas y trebuchets.',
    'Sonido nuevo: pasos según el suelo, impactos de golpe y de crítico, voces de los monstruos al atacar y al caer, monedas, alas que se despliegan y libros al abrir ventanas.',
    'Arreglado: en el Abismo ya no aparece «Pescar» ni se flota sobre agua invisible al caer al vacío, y su cielo violeta ya no cambia con la hora.',
  ] },
  { n: 31, fecha: '23 oct 2026', items: [
    'Efectos nuevos: chispas al golpear (doradas en los críticos), estallido de luz al vencer a un monstruo y polvo al aterrizar de un salto alto.',
    'Ambiente vivo: luciérnagas de noche, motas de éter en el Abismo y polvo en la cueva.',
    'Calidad alta: resplandor en cristales, magia y portales, con viñeta y color más vivos.',
    'Más fluido: la resolución se ajusta sola si el dispositivo va justo, los números de daño saltan con fuerza y el campo de visión se abre al galopar o volar rápido.',
  ] },
  { n: 30, fecha: '23 oct 2026', items: [
    '¡PvP de facciones en el Abismo! Selecciona a un jugador de la otra facción (nombre en rojo) y atácalo como a un monstruo. Allí sí se muere.',
    'Puntos del Abismo y 8 rangos, de Recluta a Héroe del Éter. Se ganan abatiendo enemigos (con asistencias para tu grupo) y cazando élites; morir cuesta algunos.',
    'Los bastiones son santuario: dentro nadie pelea contra jugadores.',
    'En Telegram: nuevo botón «Mundo abierto 3D» y el comando /mundo.',
  ] },
  { n: 29, fecha: '23 oct 2026', items: [
    '¡Nuevo: el Abismo de Éter! Un archipiélago de islas flotantes sobre el vacío (desde nivel 20). Se entra por el portal del pueblo.',
    'Elige tu facción para siempre: Guardianes de la Luz o Hijos de la Sombra. Cada una tiene su bastión, y la Fortaleza del Núcleo queda en medio.',
    'Entre las islas solo se pasa volando o planeando: caer al vacío mata. Hay campamentos de élite en las islas y se revive en el bastión propio.',
    'En el Abismo, los nombres de la otra facción se ven en rojo.',
  ] },
  { n: 28, fecha: '23 oct 2026', items: [
    'Lo que tapa a tu duende (árboles, casas, rocas de la cueva) se vuelve transparente, como en WoW.',
    'Luz más viva: el sol marca los volúmenes y el cielo de cada zona tiñe la sombra.',
    'Móvil: la barra de habilidades en dos filas (antes se salía de la pantalla), botones más grandes, botón HABLAR/RECOGER/PESCAR y nada tapa los controles.',
  ] },
  { n: 27, fecha: '23 oct 2026', items: [
    'El doble de fluido: los modelos 3D se dibujan con un tercio de las piezas y el combate va a 1-2 ms por cuadro.',
    'Monstruos más listos: siguen al que más amenaza genera (el tanque puede quitarles el foco), rodean al jugador, no atraviesan casas ni las paredes de la cueva y no se reinician mientras el grupo siga peleando.',
    'Mejor física: caes al salir de un borde, puedes saltar justo después (y si pulsas antes de tocar el suelo), salto corto si sueltas pronto, y planeo automático si se cansan las alas.',
    'Cámara: ya no se pega al duende; sube por encima del hombro en los pasillos de la cueva y esquiva las colinas.',
  ] },
  { n: 26, fecha: '23 oct 2026', items: [
    'Combate sin lag: los golpes ya no se pierden por la red, la vida baja al instante, los monstruos se mueven suaves y la recarga de cada habilidad se ve en su botón.',
    'Cola de hechizos como en WoW: si pulsas una habilidad justo antes de que acabe la recarga global, sale sola.',
    'Mucho menos tráfico: el juego ya no reenvía todo tu personaje con cada monstruo que matas.',
  ] },
  { n: 25, fecha: '23 oct 2026', items: [
    'Física nueva en el mundo 3D: ya no se atraviesan casas, troncos, rocas ni personajes; tu duende se desliza por ellos.',
    'Movimiento con inercia ligera (arranca y frena suave, menos agarre en el aire y en el agua) y giro suave hacia donde caminas.',
  ] },
  { n: 24, fecha: '23 oct 2026', items: [
    'Nada en medio de la pantalla: los avisos van a la izquierda sobre el chat y las ventanas (PNJ, inventario, libro, tienda, logros, ayuda) se abren a un lado y puedes seguir caminando.',
    'La cámara ya no se pega al duende al pasar junto a casas y árboles.',
    'La flecha del minimapa apunta hacia donde mira tu duende (y un cono muestra hacia dónde mira la cámara).',
    'Combates más fluidos: los sonidos ya no causan tirones.',
  ] },
  { n: 23, fecha: '23 oct 2026', items: [
    'Alas como en AION: 8 tipos con su forma (luz, plumas, mariposa, membrana de dragón) y más tiempo y velocidad de vuelo. Mercader → ALAS.',
    'Las Alas del Rey Goblin se ganan completando 5 mazmorras; las de $DUENDE y las Solares son premium (SOL o $DUENDE).',
    'Planeo: mantén Espacio al caer y planeas sin gastar energía de alas.',
  ] },
  { n: 22, fecha: '23 oct 2026', items: [
    'Calidad gráfica en el mundo 3D (botón ?): Baja para móviles lentos, Media o Alta con sombras reales del sol.',
    'Más fluido: lo lejano se anima a medias y lo que queda tras la niebla no se dibuja. En el móvil, botones en dos columnas y paneles que ya no tapan los controles.',
  ] },
  { n: 21, fecha: '23 oct 2026', items: [
    'Los modelos 3D ahora copian a su dibujo 2D: cada monstruo y cada skin con sus colores, su forma y sus accesorios, para reconocerlos al momento.',
    'Duelos en el mundo 3D: haz clic en otro jugador y pulsa «Retar a duelo». Ataque automático y habilidades de un objetivo; nadie muere y cuenta para el Elo.',
    'Pesca en cualquier orilla del 3D: pulsa E junto al agua y otra vez cuando se hunda el corcho. Cada zona tiene su especie; con lluvia pican más dorados.',
  ] },
  { n: 20, fecha: '23 oct 2026', items: [
    '¡Primera mazmorra 3D! La Cueva de los Goblins: entra por el portal del pueblo, solo o con tu grupo (cada grupo tiene su propia cueva).',
    'Salas con goblins que atacan en grupo y el Rey Goblin en su trono: esquiva sus pisotones, aguanta a su guardia y llévate un cofre con equipo raro o mejor.',
    'La cueva se adapta al nivel del más alto del grupo y cuenta como mazmorra completada.',
  ] },
  { n: 19, fecha: '23 oct 2026', items: [
    'Editor de personaje en el mundo 3D (botón 👤): elige cara, forma del cuerpo, altura, peinado y color de pelo. Todos lo ven.',
    'Seis caras (pecosa, cicatriz, bigotes, barba…), tres cuerpos y ocho peinados que asoman bajo el casco o la capucha de tu clase.',
  ] },
  { n: 18, fecha: '23 oct 2026', items: [
    'Rastreador de misiones en el 3D: tu misión y la caza del día bajo el minimapa, con flecha y distancia.',
    'Una columna de luz marca el campamento al que tienes que ir y el minimapa muestra ! (o ? cuando toca volver con el Guardia).',
  ] },
  { n: 17, fecha: '23 oct 2026', items: [
    'Recolección en el mundo 3D: 228 hierbas y vetas repartidas por las zonas (salen en el minimapa). Acércate y pulsa E.',
    'La Artesana Lila del pueblo 3D ya fabrica pociones, escudos, elixires y recetas de pescado con lo que recojas.',
  ] },
  { n: 16, fecha: '23 oct 2026', items: [
    'Día y noche en el mundo 3D (un día dura 48 minutos): amaneceres, ocasos, estrellas y faroles en el pueblo. De noche los monstruos dan +10% de experiencia.',
    'Clima por zona: lluvia, tormentas con relámpagos, nieve en las cumbres, niebla y tormentas de arena. La hora y el clima salen bajo el minimapa.',
    'Música propia para cada zona, más tranquila de noche, y sonido de lluvia y truenos. Botón 🔊 para silenciar.',
  ] },
  { n: 15, fecha: '23 oct 2026', items: [
    'Grupos en el mundo 3D: haz clic en otro jugador para invitarlo; marcos de grupo con la vida de cada uno.',
    'Cazar en grupo cuenta para todos: los compañeros cerca cobran la caza para sus misiones y diarias.',
    'Chat de grupo con /g y susurros con /s nombre.',
  ] },
  { n: 14, fecha: '23 oct 2026', items: [
    'Mundo 3D con modelos 3D de verdad: tu duende lleva el casco, la capucha o el sombrero de su clase y su arma; más de 70 monstruos con su propio cuerpo y animaciones.',
    'Monturas con jinete, alas a la espalda y una cámara que ya no se queda detrás de los árboles.',
  ] },
  { n: 13, fecha: '23 oct 2026', items: [
    'Jefe mundial del 3D: a las :15 y :45 aparece en el Claro del Titán. ¡Esquiva sus pisotones saliendo del círculo rojo!',
    'Todos los niveles reciben premio: XP, oro, una pieza de equipo y mTON.',
  ] },
  { n: 12, fecha: '23 oct 2026', items: [
    'Mundo 3D: tus habilidades de clase (teclas 2 a 9) con lanzamientos, combos y efectos.',
    '¡Vuela! Pulsa V o salta dos veces para desplegar las alas: Espacio sube y C baja. En el pueblo no se vuela.',
    'Monturas en el 3D (Y) e inventario (I), talentos (P), logros (L) y tienda completa sin salir del mundo.',
  ] },
  { n: 11, fecha: '23 oct 2026', items: [
    'Duende Quest 3D (beta): un mundo abierto en 3D, sin pantallas de carga, con el pueblo y las 10 zonas en un solo mapa. Botón 3D o duende-quest/mundo.',
    'Es tu mismo personaje: nivel, clase, oro, skins, misiones y diarias avanzan en los dos mundos.',
    'Cámara libre, ataque automático que te lleva a tu objetivo, jefes de zona y otros jugadores en tiempo real. En el móvil, joystick y botones.',
  ] },
  { n: 10, fecha: '23 oct 2026', items: [
    'Mundo abierto: las zonas se cruzan caminando por sus bordes, sin pantalla de carga.',
    'Piedras de viaje en cada zona: viaja al instante a las zonas que ya descubriste.',
    'Marcha de invasores: si ganas una invasión, huyen a la zona vecina y la persecución sigue hasta 3 etapas, con más premio en cada una.',
    'Cuenta con correo y contraseña dentro del juego: crea tu cuenta, recupera la contraseña y guarda tu personaje de invitado.',
    'Salto más preciso: margen al caer de un borde, salto memorizado y salto corto al soltar.',
    '4 skins exclusivas animadas (Esmeralda, Sombrío, Solar y Cósmico).',
  ] },
  { n: 9, fecha: '22 oct 2026', items: [
    'Interfaz renovada: iconos dibujados en el HUD, botones táctiles nuevos y avisos más claros.',
    'Guía del juego por secciones y pantalla de carga con consejos.',
    'Marco del objetivo con acciones a la vista: Grupo, Hermandad, Mensaje, Duelo, Amigo y Ver.',
    'Chat en el móvil: panel de gestos y frases rápidas.',
    'La Tienda premium muestra los precios antes de iniciar sesión.',
  ] },
  { n: 8, fecha: '22 oct 2026', items: [
    '🌧️ Clima: algunas horas llueve o nieva en ciertas zonas; con lluvia el Pez Dorado sale el doble.',
    '🐟 Colección de especies de peces: una por pesquero, oro la primera vez y el logro Ictiólogo.',
    '🧭 Expediciones con destino (Bosque, Mina o Lago) y misión diaria nueva; semanal de la Torre.',
    '🗼 Torre: pisos con modificadores (Veloces, Blindados, Élite) y el Lagarto de la Torre al piso 30.',
    '🏰 En las mazmorras revives junto a la última barrera abierta y los packs vuelven a su sitio.',
    '✨ Vitrina de skins junto al Mercader.',
    '💳 En la web, las skins se pueden pagar escaneando un QR con tu wallet.',
  ] },
  { n: 7, fecha: '22 oct 2026', items: [
    '🏰 Madriguera Goblin: una mazmorra nueva desde Nv 6 para aprender las mecánicas (portal de mazmorras del pueblo).',
    '🧭 Expediciones (Nv 5+): manda a tu mascota 1, 4 u 8 horas y vuelve con oro, experiencia y materiales (registro de misiones, L).',
    '🐟 Pececito Dorado: una mascota que solo se consigue pescando (muy rara).',
    '🦎 Lagarto de la Torre: una montura que solo se gana superando el piso 30 de la Torre.',
    '🛡️ Ranking semanal de hermandades y /topmmo en el bot con los rankings de la semana.',
    '📅 Calendario en Novedades y barras de progreso en los logros.',
  ] },
  { n: 6, fecha: '22 oct 2026', items: [
    '🗼 Torre del Duende (Nv 10+, portal de mazmorras): pisos sin fin cada vez más duros, un jefe cada 5, cofres y ranking semanal.',
    '🎣 Pesca: hay un pesquero en el pueblo y en cada zona. Lanza el sedal y TIRA cuando pique.',
    '🍲 La Artesana cocina Ceviche del Duende (+10% oro) y Sudado Dorado (+5% daño y -5% daño recibido) con lo que pesques.',
    '🏅 Logros Pescador y Maestro Pescador, y una misión diaria nueva.',
  ] },
  { n: 5, fecha: '22 oct 2026', items: [
    '🎟️ Pase de temporada mensual y gratis: misiones, mazmorras y jefe mundial dan puntos; 20 niveles de premios y una mascota exclusiva (registro de misiones, L).',
    '👹 Jefes mundiales que rotan: el Gran Duende, el Dragón de la Tormenta y el Coloso de Obsidiana.',
    '🧳 Mercader ambulante los fines de semana: colores y mascotas que no se venden el resto de la semana.',
    '⚔️ Ranking de duelos con Elo (huir cuenta como derrota).',
  ] },
  { n: 4, fecha: '22 oct 2026', items: [
    '⚡ Hora Feliz cada día de 20:00 a 21:00 (hora de Perú): +50% de experiencia por caza.',
    '🎭 Las skins dan más poderes (crítico, defensa, experiencia...) y se pueden probar 10 s en el Mercader.',
    '💳 Skins también con SOL en la web o con Stars en Telegram; El Duende revisa el pago y te la entrega.',
    '👋 Gestos (/saludar, /bailar...), lista de amigos con aviso al conectarse e Inspeccionar.',
    '📊 Tus estadísticas en el inventario.',
  ] },
  { n: 3, fecha: '21 oct 2026', items: [
    '⚔️ Primera BANDA: el Santuario del Titán (Nv 60, de 1 a 10 jugadores), en el portal de mazmorras del pueblo. Cuatro jefes, botín de nivel 64-66 una vez por semana y el Murciélago del Abismo si vences al Titán en 3 semanas.',
    '👥 El líder puede convertir su grupo en banda (hasta 10) desde Social > Grupo.',
    '🟡 Zonas doradas: hay que aguantarlas juntos, el golpe se reparte entre los que estén dentro.',
    '🐸 Monturas nuevas en el Mercader: Sapo Gigante (Nv 25) y Águila Real (Nv 50). Y cuatro mascotas más: Arañita, Cangrejito, Pulpito y Fantasmita.',
    '📅 Temporadas de 2027: Verano Duende (enero), Vendimia (marzo), Lluvia de Estrellas (abril), Fiesta del Sol (junio) y Fiestas Patrias (julio).',
    '🏆 Gesta semanal de hermandad: entre todos suman puntos cazando, venciendo jefes y completando mazmorras; Bronce, Plata y Oro dan oro a quien aportó.',
    '✨ Runas en la Artesana (desde Nv 40): +2% de ataque, defensa o vida por rango, hasta +10%. Piden Flor de Luna y Mithril (zonas Nv 30+) y Esencia Abisal (jefes de mazmorras de Nv 40+).',
  ] },
  { n: 2, fecha: '21 oct 2026', items: [
    '🏰 Dos mazmorras nuevas: la Fortaleza Goblin (Nv 20-40) y el Nido de la Reina Araña (Nv 40-58).',
    '🗝️ Bóveda semanal: cuantas más mazmorras hagas en la semana, más objetos para elegir el lunes.',
    '📢 Buscador de grupo en el portal de mazmorras: anúnciate y otros se unen con un toque.',
    '⚡ Desafíos con afijos que cambian cada lunes y su propio ranking semanal.',
    '🐾 Mascotas y 🎨 colores de nombre en el Mercader (solo estética).',
    '⭐ Lista de amigos (pestaña En línea): ves cuándo se conectan, les susurras o invitas al grupo.',
    '🔍 Inspecciona a otro jugador desde su marco: su equipo, conjuntos y logros.',
    '👋 Gestos: /saludar, /bailar, /reir, /aplaudir… (en el móvil, en el chat rápido).',
    '⚗️ Elixir de Sabiduría en la Artesana: +10% de experiencia por caza durante 30 min.',
    '🎩 Cada clase se distingue: sombrero de mago, aureola de sacerdote, capucha de pícaro.',
    '🌽 Del 13 al 30 de noviembre: Cosecha del Maíz Morado.',
    '📱 El juego va mucho más fluido en el móvil y la música suena en iPhone.',
  ] },
];
// Mascotas (solo se ven, no dan nada): te siguen a todas partes. Otra meta
// de oro a largo plazo. Usan las hojas de los monstruos, en pequeño.
export const MASCOTAS = {
  hongo:      { nombre: 'Hongo Saltarín',    hoja: 'hongo',      alto: 24, nv: 10, precio: 15000 },
  rana:       { nombre: 'Rana Charquera',    hoja: 'rana',       alto: 24, nv: 15, precio: 25000 },
  zarigueya:  { nombre: 'Zarigüeya Ladrona', hoja: 'zarigueya',  alto: 22, nv: 20, precio: 40000 },
  arana:      { nombre: 'Arañita de Seda',   hoja: 'arana',      alto: 18, nv: 25, precio: 30000 },
  pajaro:     { nombre: 'Pájaro Hueso',      hoja: 'pajaro',     alto: 24, nv: 30, precio: 70000, vuela: true },
  cangrejo:   { nombre: 'Cangrejito',        hoja: 'cangrejo',   alto: 22, nv: 35, precio: 55000 },
  pulpo:      { nombre: 'Pulpito Brujo',     hoja: 'pulpo',      alto: 24, nv: 40, precio: 90000, vuela: true },
  murcielago: { nombre: 'Murciélago Real',   hoja: 'murcielago', alto: 30, nv: 45, precio: 150000, vuela: true },
  fantasma:   { nombre: 'Fantasmita',        hoja: 'fantasma',   alto: 28, nv: 50, precio: 200000, vuela: true },
};
export const velMontura = id => (MONTURAS[id] ? MONTURAS[id].vel : 1);

// Cambiar de clase: gratis hasta Nv 9, luego cuesta oro (asi se puede
// probar sin miedo, pero no se cambia por capricho a nivel alto).
export const costoCambioClase = nivel => (nivel < 10 ? 0 : 200 * nivel);
// v412 (dueño): desde este nivel la clase queda fija para los jugadores; solo un moderador (Modo Dios) la cambia, gratis.
// Quien llega sin haberla elegido nunca (c.claseOk) aún puede hacer su primera elección.
export const CLASE_FIJA_NV = 10;
// ¿Ya eligió su clase? Los de antes de v412 que pasaron el Nv 10 cuentan como que sí (tuvieron su oportunidad).
export const claseElegida = c => (c.claseOk === undefined ? (c.nivel || 1) >= CLASE_FIJA_NV : !!c.claseOk);
// Más monstruos (v412, dueño: «no lo dejes tan vacío»): 2D ×1,35 el tope de cada zona; 3D un monstruo más por campamento.
export const DENSIDAD_2D = 1.35;
// Visión (v412): desde el Nv 15 los monstruos del mundo abierto te atacan si te ven (de frente o muy cerca).
// 2D en px; 3D en metros (cono: coseno mínimo del ángulo con su mirada).
export const VIGIA = { nv: 15, px: 260, espalda: 70, m3: 12, cerca3: 4, cono: 0.35 };
export const claseFija = (y, dios) => !!(y && y.clase && y.claseOk && (y.nivel || 1) >= CLASE_FIJA_NV && !dios);
// Reparar el equipo al revivir en el nivel maximo: alli ya no hay XP que
// perder y morir salia gratis. Un gasto de oro pequeño que se repite (2-3
// presas de Nv 60); nunca deja el oro en negativo.
export const costoReparacion = nivel => (nivel >= NIVEL_MAX ? 5 * nivel : 0);

// Habilidades. costo: puntos de ira/energia, o % del mana maximo.
// rango: px desde el jugador al objetivo ('melee' = 100). obj: 'enemigo',
// 'aliado' (otro jugador o uno mismo), 'yo' o 'area' (alrededor).
// mult: daño = ataque × mult (× forja del arma). cura: ataque × cura.
export const MELEE = 105;
export const HABS = [
  // ── GUERRERO ──
  { id: 'golpe_heroico', clase: 'guerrero', nombre: 'Golpe del Puma', nv: 1, icono: '../iconos/hab_S_Sword15', costo: 15, cd: 0, rango: MELEE, obj: 'enemigo', mult: 3, amenaza: 2.5,
    desc: 'Un golpe brutal (×3) que genera muchísima amenaza.' },
  { id: 'carga', clase: 'guerrero', nombre: 'Carga', nv: 4, icono: '../iconos/hab_S_Dagger03', costo: 0, genera: 20, cd: 12000, rango: 380, min: 60, obj: 'enemigo', aturde: 1500, gcd: false,
    desc: 'Cargas contra el enemigo, lo aturdes 1,5 s y ganas 20 de Ira.' },
  { id: 'provocar', clase: 'guerrero', nombre: 'Provocar', nv: 8, icono: '../iconos/hab_S_Buff14', costo: 0, cd: 8000, rango: 320, obj: 'enemigo', gcd: false,
    desc: 'Obligas al enemigo a atacarte a ti durante 3 s y te pones primero en su lista de odio.' },
  { id: 'zurrar', clase: 'guerrero', nombre: 'Zurrar', nv: 12, icono: '../iconos/hab_S_Sword07', costo: 10, cd: 12000, rango: MELEE, obj: 'enemigo', mult: 0.6, interrumpe: 4000, gcd: false,
    desc: 'Un golpe seco que interrumpe el hechizo que el enemigo esté lanzando (y no puede lanzar otro en 4 s).' },
  { id: 'torbellino', clase: 'guerrero', nombre: 'Torbellino', nv: 3, icono: '../iconos/hab_S_Wind02', costo: 25, cd: 6000, radio: 150, obj: 'area', mult: 2.2, amenaza: 1.5,
    desc: 'Giras con el arma y golpeas a todo lo que te rodea (×2,2).' },
  { id: 'grito', clase: 'guerrero', nombre: 'Grito de Batalla', nv: 20, icono: '../iconos/hab_S_Buff08', costo: 10, cd: 30000, radio: 500, obj: 'yo', dura: 120000,
    desc: '+10% de ataque para ti y los aliados cercanos durante 2 minutos.' },
  { id: 'muro', clase: 'guerrero', nombre: 'Muralla Inca', nv: 28, icono: '../iconos/hab_muro', costo: 0, cd: 45000, obj: 'yo', dura: 8000, reduce: 0.6, gcd: false,
    desc: 'Recibes un 60% menos de daño durante 8 s.' },
  { id: 'ejecutar', clase: 'guerrero', nombre: 'Ejecutar', nv: 36, icono: '../iconos/hab_S_Sword10', costo: 30, cd: 0, rango: MELEE, obj: 'enemigo', mult: 9, bajo: 0.25,
    desc: 'Remata a un enemigo con menos del 25% de vida (×9).' },
  // ── MAGO ──
  { id: 'bola_fuego', clase: 'mago', nombre: 'Bola de Fuego', nv: 1, icono: '../iconos/hab_S_Fire03', costo: 7, cd: 0, cast: 1500, rango: 430, obj: 'enemigo', mult: 5.5,
    desc: 'Lanzas una bola de fuego (×5,5). 1,5 s de lanzamiento.' },
  { id: 'nova', clase: 'mago', nombre: 'Helada de la Puna', nv: 4, icono: '../iconos/hab_S_Ice02', costo: 9, cd: 14000, radio: 160, obj: 'area', mult: 1.5, raiz: 5000,
    desc: 'Congelas en el sitio a todo lo cercano 5 s (×1,5). ' },
  { id: 'misiles', clase: 'mago', nombre: 'Misiles Arcanos', nv: 8, icono: '../iconos/hab_S_Magic02', costo: 10, cd: 6000, rango: 430, obj: 'enemigo', mult: 6, golpes: 3,
    desc: 'Tres misiles al instante (×2 cada uno).' },
  { id: 'polimorfia', clase: 'mago', nombre: 'Hechizo de Llamita', nv: 14, icono: '../iconos/hab_S_Magic01', costo: 6, cd: 0, cast: 1500, rango: 380, obj: 'enemigo', dura: 15000,
    desc: 'Conviertes al enemigo en llamita 15 s (se rompe si recibe daño). No afecta a jefes.' },
  { id: 'contrahechizo', clase: 'mago', nombre: 'Corta Conjuro', nv: 16, icono: '../iconos/hab_S_Magic11', costo: 8, cd: 20000, rango: 410, obj: 'enemigo', mult: 0.3, interrumpe: 5000, gcd: false,
    desc: 'Cortas el hechizo que el enemigo esté lanzando, desde lejos (y no puede lanzar otro en 5 s).' },
  { id: 'evocacion', clase: 'mago', nombre: 'Respiro del Nevado', nv: 20, icono: '../iconos/hab_S_Magic04', costo: 0, cd: 60000, cast: 4000, obj: 'yo', gcd: true,
    desc: 'Te concentras 4 s y recuperas el 60% del maná.' },
  { id: 'bloque', clase: 'mago', nombre: 'Ataúd de Escarcha', nv: 28, icono: '../iconos/hab_S_Ice07', costo: 0, cd: 60000, obj: 'yo', dura: 6000, gcd: false,
    desc: 'Te encierras en hielo: inmune a todo 6 s, pero no puedes actuar.' },
  { id: 'meteoros', clase: 'mago', nombre: 'Lluvia de Meteoros', nv: 36, icono: '../iconos/hab_S_Fire05', costo: 20, cd: 18000, cast: 2000, radio: 430, obj: 'area', mult: 7, multJefe: 4,
    desc: 'Llueven meteoros sobre todo lo que ves (×7; ×4 a jefes).' },
  // ── SACERDOTE ──
  { id: 'castigo', clase: 'sacerdote', nombre: 'Castigo', nv: 1, icono: '../iconos/hab_S_Light01', costo: 6, cd: 0, cast: 1500, rango: 410, obj: 'enemigo', mult: 5.5,
    desc: 'Luz sagrada contra el enemigo (×5,5). 1,5 s de lanzamiento.' },
  { id: 'sanar', clase: 'sacerdote', nombre: 'Sanar', nv: 1, icono: '../iconos/hab_S_Holy03', costo: 10, cd: 0, cast: 1800, rango: 420, obj: 'aliado', cura: 3.2,
    desc: 'Curas a un aliado (o a ti) ataque ×3,2. 1,8 s de lanzamiento.' },
  { id: 'escudo_poder', clase: 'sacerdote', nombre: 'Escudo del Apu', nv: 4, icono: '../iconos/hab_S_Holy09', costo: 12, cd: 4000, rango: 420, obj: 'aliado', absorbe: 4, dura: 15000,
    desc: 'Un escudo que absorbe daño (ataque ×4) durante 15 s. El mismo aliado no puede recibir otro en 12 s.' },
  { id: 'dolor', clase: 'sacerdote', nombre: 'Maldición del Supay', nv: 8, icono: '../iconos/hab_S_Shadow06', costo: 5, cd: 0, rango: 410, obj: 'enemigo', mult: 9, dura: 15000,
    desc: 'Una maldición oscura que hace ataque ×9 en 15 s.' },
  { id: 'renovar', clase: 'sacerdote', nombre: 'Renovar', nv: 14, icono: '../iconos/hab_S_Holy01', costo: 9, cd: 0, rango: 420, obj: 'aliado', cura: 4, dura: 12000,
    desc: 'Curación continua: ataque ×4 repartido en 12 s.' },
  { id: 'silencio', clase: 'sacerdote', nombre: 'Silencio', nv: 18, icono: '../iconos/hab_S_Shadow07', costo: 6, cd: 30000, rango: 400, obj: 'enemigo', mult: 0.3, interrumpe: 5000, gcd: false,
    desc: 'Silencias al enemigo: interrumpe su hechizo y no puede lanzar ni disparar en 5 s.' },
  { id: 'rezo', clase: 'sacerdote', nombre: 'Rezo de la Pachamama', nv: 22, icono: '../iconos/hab_S_Holy06', costo: 22, cd: 0, cast: 2500, radio: 480, obj: 'yo', cura: 2.6,
    desc: 'Curas a todos los aliados cercanos ataque ×2,6. 2,5 s de lanzamiento.' },
  { id: 'supresion', clase: 'sacerdote', nombre: 'Calma del Apu', nv: 32, icono: '../iconos/hab_S_Holy08', costo: 8, cd: 60000, rango: 420, obj: 'aliado', dura: 8000, reduce: 0.4, gcd: false,
    desc: 'El aliado recibe un 40% menos de daño durante 8 s.' },
  // v465: daño en area temprano para el sacerdote (antes no tenia ninguno). Va al final para no mover las teclas.
  { id: 'estallido', clase: 'sacerdote', nombre: 'Estallido del Inti', nv: 5, icono: '../iconos/hab_estallido', costo: 12, cd: 8000, radio: 150, obj: 'area', mult: 2, curaPor: 0.5, curaMax: 3,
    desc: 'Un estallido de luz que daña a todo lo cercano (×2) y te cura un poco por cada enemigo alcanzado (hasta 3).' },
  // Resurreccion: no va en la barra, sale en el boton de accion junto a un
  // aliado caido (como "hablar" o "entrar").
  { id: 'resurreccion', clase: 'sacerdote', nombre: 'Resurrección', nv: 10, icono: '../iconos/hab_S_Holy05', costo: 30, cd: 0, cast: 4000, rango: 160, obj: 'muerto', barra: false,
    desc: 'Devuelves la vida a un aliado caído (con la mitad de su vida). Ponte junto a él y pulsa el botón de acción.' },
  // ── PICARO ──
  { id: 'siniestro', clase: 'picaro', nombre: 'Puñalada Rápida', nv: 1, icono: '../iconos/hab_S_Dagger02', costo: 40, cd: 0, rango: MELEE, obj: 'enemigo', mult: 2.6, combo: 1,
    desc: 'Una puñalada rápida (×2,6) que suma 1 punto de combo.' },
  { id: 'eviscerar', clase: 'picaro', nombre: 'Tajo del Otorongo', nv: 3, icono: '../iconos/hab_S_Dagger05', costo: 35, cd: 0, rango: MELEE, obj: 'enemigo', mult: 1.2, porCombo: 1.6, remate: true,
    desc: 'Remate: gasta los puntos de combo (×1,2 + ×1,6 por punto). Con 5 puntos, ×9,2.' },
  { id: 'sigilo', clase: 'picaro', nombre: 'Sigilo', nv: 6, icono: '../iconos/hab_S_Buff06', costo: 0, cd: 4000, obj: 'yo', gcd: false,
    desc: 'Te vuelves casi invisible: los monstruos no te ven. Tu primer golpe desde el sigilo hace ×2 y da 2 puntos de combo. Solo fuera de combate.' },
  { id: 'patada', clase: 'picaro', nombre: 'Patada', nv: 10, icono: '../iconos/hab_S_Dagger06', costo: 25, cd: 10000, rango: MELEE, obj: 'enemigo', mult: 0.8, interrumpe: 4000, gcd: false,
    desc: 'Interrumpe el hechizo que el enemigo esté lanzando (y no puede volver a lanzarlo en 4 s).' },
  { id: 'abanico', clase: 'picaro', nombre: 'Lluvia de Cuchillas', nv: 5, icono: '../iconos/hab_S_Dagger04', costo: 50, cd: 0, radio: 150, obj: 'area', mult: 2, combo: 1,
    desc: 'Lanzas cuchillas a todos los enemigos cercanos (×2) y sumas 1 punto de combo.' },
  { id: 'evasion', clase: 'picaro', nombre: 'Evasión', nv: 24, icono: '../iconos/hab_S_Wind05', costo: 0, cd: 40000, obj: 'yo', dura: 10000, esquiva: 0.6, gcd: false,
    desc: 'Esquivas el 60% de los golpes durante 10 s.' },
  { id: 'desvanecer', clase: 'picaro', nombre: 'Paso de Neblina', nv: 34, icono: '../iconos/hab_S_Shadow16', costo: 0, cd: 90000, obj: 'yo', gcd: false,
    desc: 'Desapareces: los monstruos se olvidan de ti y entras en Sigilo aunque estés en combate.' },
  // v490 (dueño: «dale también poder de daño en área a las clases»): un segundo golpe de área a media partida.
  // Van al final para no mover las teclas de las demás.
  { id: 'terremoto', clase: 'guerrero', nombre: 'Pisotón del Apu', nv: 15, icono: '../iconos/hab_terremoto', costo: 30, cd: 15000, radio: 170, obj: 'area', mult: 2.6, aturde: 1200, amenaza: 1.5,
    desc: 'Golpeas la tierra: daña a todo lo cercano (×2,6) y aturde 1,2 s a los que no son jefes.' },
  { id: 'llamarada', clase: 'mago', nombre: 'Anillo de Fuego', nv: 12, icono: '../iconos/hab_llamarada', costo: 12, cd: 10000, radio: 170, obj: 'area', mult: 3.2,
    desc: 'Un anillo de llamas sale de ti y quema a todo lo cercano (×3,2). Al instante.' },
  { id: 'nube_veneno', clase: 'picaro', nombre: 'Nube de Veneno', nv: 12, icono: '../iconos/hab_nube', costo: 40, cd: 12000, radio: 160, obj: 'area', mult: 1, veneno: 2.4, venenoMs: 6000, combo: 1,
    desc: 'Rompes un frasco de veneno: daña a todo lo cercano (×1) y los envenena 6 s (×2,4 más). Suma 1 punto de combo.' },
];
export const habsDe = clase => HABS.filter(h => h.clase === clase && h.barra !== false);
export const habPorId = id => HABS.find(h => h.id === id);
// Costo real de una habilidad (el mana va en % del maximo; algunas
// especializaciones abaratan habilidades concretas).
export function costoHab(h, recMax, espec, arma) {
  const cl = CLASES[h.clase];
  const sp = especDe(h.clase, espec);
  const base = sp && sp.costo && sp.costo[h.id] !== undefined ? sp.costo[h.id] : h.costo;
  // Pagina viva (Grimorio Encadenado): -20% de mana.
  const k = cl && cl.recurso === 'mana' && armaDe({ arma, clase: h.clase }).pas === 'pagina' ? 0.8 : 1;
  return cl && cl.recurso === 'mana' ? Math.round(base / 100 * recMax * k) : base;
}
// Ataque basico de vara (magos y sacerdotes): dispara al objetivo.
export const VARA = { rango: 430, cdMs: 700, mult: 1.1 };
// Piedra de hogar: volver al pueblo tras 6 s quieto.
export const HOGAR_MS = 6000;
export const HOGAR_ENTREGA_MS = 3000;   // v561: con la mision principal cumplida, la mitad (vas a entregarla)
export const HOGAR_CD_MS = 60000;
// Estados que viajan en cada foto del servidor (bits).
export const FJ = { escudo: 1, fuego: 2, muerto: 4, escudoPoder: 8, renovar: 16, muro: 32, evasion: 64, bloque: 128, sigilo: 256, lanza: 512, grito: 1024, supresion: 2048, aturdido: 4096 };
export const FM = { raiz: 1, aturdido: 2, oveja: 4, dolor: 8, lanza: 16 };
// Auras que se ven en los marcos (icono y si es buena o mala).
export const AURAS = {
  escudo:      { nombre: 'Escudo (invulnerable)', icono: 'iconos/pw_escudo', dir: 'items/' },
  fuego:       { nombre: 'Golpes de fuego', icono: 'iconos/pw_fuego', dir: 'items/' },
  escudoPoder: { nombre: 'Escudo del Apu', icono: '../iconos/hab_S_Holy09' },
  almaDebil:   { nombre: 'Alma Debilitada', icono: '../iconos/au_maldicion', mala: true },
  renovar:     { nombre: 'Renovar', icono: '../iconos/hab_S_Holy01' },
  muro:        { nombre: 'Muralla Inca', icono: '../iconos/au_muralla' },
  supresion:   { nombre: 'Calma del Apu', icono: '../iconos/hab_S_Holy08' },
  evasion:     { nombre: 'Evasión', icono: '../iconos/hab_S_Wind05' },
  bloque:      { nombre: 'Ataúd de Escarcha', icono: '../iconos/hab_S_Ice07' },
  sigilo:      { nombre: 'Sigilo', icono: '../iconos/hab_S_Buff06' },
  grito:       { nombre: 'Grito de Batalla', icono: '../iconos/hab_S_Buff08' },
  reposicion:  { nombre: 'Reposicionar', icono: '../iconos/hab_S_Wind05' },
  sostener:    { nombre: 'Sostener', icono: '../iconos/hab_S_Holy01' },
  toxina:      { nombre: 'Toxina', icono: '../iconos/au_maldicion', mala: true },
  raiz:        { nombre: 'Congelado', icono: '../iconos/hab_S_Ice02', mala: true },
  aturdido:    { nombre: 'Aturdido', icono: '../iconos/hab_S_Dagger03', mala: true },
  oveja:       { nombre: 'Hechizo de Llamita', icono: '../iconos/hab_S_Magic01', mala: true },
  dolor:       { nombre: 'Maldición del Supay', icono: '../iconos/hab_S_Shadow06', mala: true },
  silencio:    { nombre: 'Interrumpido', icono: '../iconos/hab_S_Dagger06', mala: true },
  provoca:     { nombre: 'Provocado', icono: '../iconos/hab_S_Buff14', mala: true },
  caparazon:   { nombre: 'Caparazón (casi inmune)', icono: '../iconos/au_caparazon' },
  elixirF:     { nombre: 'Elixir de Fuerza (+10% daño)', icono: '../iconos/com_fuerza' },
  elixirP:     { nombre: 'Elixir de Piel de Piedra (-10% daño recibido)', icono: '../iconos/com_piedra' },
  elixirX:     { nombre: 'Elixir de Sabiduría (+10% experiencia de caza)', icono: '../iconos/com_sabiduria' },
  ceviche:     { nombre: 'Ceviche del Duende (+10% oro de caza)', icono: '../iconos/com_ceviche' },
  sudado:      { nombre: 'Sudado Dorado (+5% daño, -5% daño recibido)', icono: '../iconos/com_sudado' },
  bendicion:   { nombre: 'Bendición del Duende (−25% de daño recibido)', icono: '../iconos/au_bendicion' },
  vaso:        { nombre: 'Chicha del Duende (+10% XP de caza y vida poco a poco)', icono: '../iconos/com_chicha' },
};

// ── EQUIPO ──
// Cinco ranuras. Los objetos los sueltan los monstruos (los jefes siempre) y
// los genera el servidor: el cliente solo los muestra. La rareza sale al
// azar al soltarse, pero NUNCA se compra con dinero ni con oro (nada de
// cajas de pago): se consigue jugando.
export const RANURAS = {
  casco:    { nombre: 'Casco',    iconos: ['eq_casco_0', 'eq_casco_1', 'eq_casco_2', 'eq_casco_3', 'eq_casco_4'],
              nombres: ['Gorro de Tela', 'Gorro de Cuero', 'Yelmo de Hierro', 'Yelmo Rúnico', 'Yelmo Dracónico'] },
  armadura: { nombre: 'Armadura', iconos: ['eq_armadura_0', 'eq_armadura_1', 'eq_armadura_2', 'eq_armadura_3', 'eq_armadura_4'],
              nombres: ['Túnica de Duende', 'Coraza de Cuero', 'Cota de Malla', 'Armadura Rúnica', 'Armadura Dracónica'] },
  botas:    { nombre: 'Botas',    iconos: ['eq_botas_0', 'eq_botas_1', 'eq_botas_2', 'eq_botas_3', 'eq_botas_4'],
              nombres: ['Sandalias', 'Botas de Cuero', 'Grebas de Hierro', 'Botas Rúnicas', 'Botas Dracónicas'] },
  anillo:   { nombre: 'Anillo',   iconos: ['eq_anillo_0', 'eq_anillo_1', 'eq_anillo_2', 'eq_anillo_3', 'eq_anillo_4'],
              nombres: ['Anillo de Cobre', 'Anillo de Plata', 'Sello de Oro', 'Sello Rúnico', 'Sello Dracónico'] },
  amuleto:  { nombre: 'Amuleto',  iconos: ['eq_amuleto_0', 'eq_amuleto_1', 'eq_amuleto_2', 'eq_amuleto_3', 'eq_amuleto_4'],
              nombres: ['Colgante de Hueso', 'Amuleto de Jade', 'Amuleto de Rubí', 'Amuleto Rúnico', 'Amuleto Dracónico'] },
};
export const RAREZAS = [
  { nombre: 'Común',      color: '#d0d0d0', mult: 1,    peso: 64 },
  { nombre: 'Raro',       color: '#33aaff', mult: 1.35, peso: 26 },
  { nombre: 'Épico',      color: '#c084fc', mult: 1.8,  peso: 8.5 },
  { nombre: 'Legendario', color: '#ffae00', mult: 2.5,  peso: 1.5 },
];
export const BOLSA_MAX = 40;
export const tierItem = nv => Math.max(0, Math.min(4, Math.floor((nv - 1) / 12)));
// Estadisticas base por ranura (antes de rareza y bonus).
export function baseItem(ranura, nv) {
  switch (ranura) {
    // Medido a Nv 40: un juego completo comun suma ~36 DEF, ~360 VIDA y ~23
    // ATQ (un +25-30%); uno epico casi el doble. Mas que eso volvia al
    // jugador inmune (la defensa resta 0,6x al golpe de los monstruos).
    case 'casco':    return { def: 1 + nv * 0.25, hp: nv * 2 };
    case 'armadura': return { def: 2 + nv * 0.4, hp: nv * 3 };
    case 'botas':    return { def: 1 + nv * 0.15, hp: nv * 1.5 };
    case 'anillo':   return { atk: 1 + nv * 0.35 };
    case 'amuleto':  return { atk: nv * 0.2, hp: nv * 2.5, crit: 0.01 };
  }
  return {};
}
// Epítetos por rareza: un legendario no se anuncia como unas «Sandalias» cualquiera.
export const EPITETOS = [[], ['del Colca','de Ayacucho','de Andahuaylas','del Cóndor'], ['del Inti','de la Pachamama','del Amaru','de Chavín'], ['del Apu Dorado','de Wiracocha','del Último Inca','de la Luna de Paititi']];
function epitetoItem(it) {
  const r = it.r | 0; if (r < 1) return '';
  const lista = EPITETOS[Math.min(r, 3)]; if (!lista || !lista.length) return '';
  const id = String(it.id || ''); let h = 0;
  for (let i = 0; i < id.length; i++) h += id.charCodeAt(i);
  return ' ' + lista[h % lista.length];
}
export function nombreItem(it) { const r = RANURAS[it.s]; return r ? r.nombres[tierItem(it.nv)] + epitetoItem(it) + (it.cj && CONJUNTOS[it.cj] ? ' «' + CONJUNTOS[it.cj].nombre + '»' : '') : '?'; }
// ── CONJUNTOS ──
// Cada mazmorra tiene su conjunto: sus jefes (y sus Desafios) a veces sueltan
// piezas marcadas (it.cj = id de la mazmorra). Con 2 piezas del mismo
// conjunto puestas hay un bono pequeño; con 4, uno mayor. Una meta de
// coleccion a largo plazo que obliga a repetir cada mazmorra.
export const CONJUNTOS = {
  madriguera: { nombre: 'Pieles de la Madriguera', color: '#84cc16', b2: { hp: 0.08 }, b4: { atk: 0.06, def: 0.06 } },
  catacumbas: { nombre: 'Huesos del Guardián', color: '#a3e635', b2: { def: 0.08 }, b4: { atk: 0.08, hp: 0.10 } },
  fortaleza:  { nombre: 'Botín del Rey Goblin', color: '#eab308', b2: { crit: 0.03 }, b4: { atk: 0.10, hp: 0.08 } },
  templo:     { nombre: 'Marea Hundida',       color: '#38bdf8', b2: { hp: 0.10 },  b4: { atk: 0.10, crit: 0.04 } },
  nido:       { nombre: 'Seda de la Reina',    color: '#a3e635', b2: { hp: 0.08 },  b4: { crit: 0.04, def: 0.10 } },
  ciudadela:  { nombre: 'Escamas del Dragón',  color: '#f97316', b2: { atk: 0.08 }, b4: { atk: 0.08, def: 0.10, hp: 0.10 } },
  santuario:  { nombre: 'Corona del Titán',    color: '#818cf8', b2: { atk: 0.06, hp: 0.06 }, b4: { atk: 0.08, def: 0.08, crit: 0.04 } },
};
export const CONJUNTO_PROB = 0.25;
export function piezasConjunto(eq) {
  const n = {};
  for (const k in eq || {}) { const it = eq[k]; if (it && it.cj && CONJUNTOS[it.cj] && !rotoItem(it)) n[it.cj] = (n[it.cj] || 0) + 1; }
  return n;
}
export function bonoConjuntos(eq) {
  const t = { hp: 0, atk: 0, def: 0, crit: 0 };
  const n = piezasConjunto(eq);
  for (const id in n) {
    const cj = CONJUNTOS[id];
    for (const [min, b] of [[2, cj.b2], [4, cj.b4]]) if (n[id] >= min) for (const k in b) t[k] += b[k];
  }
  return t;
}
export function textoConjunto(cj) {
  const pct = b => Object.entries(b).map(([k, v]) => '+' + Math.round(v * 100) + '% ' + { hp: 'vida', atk: 'ataque', def: 'defensa', crit: 'crítico' }[k]).join(', ');
  return '2 piezas: ' + pct(cj.b2) + ' · 4 piezas (además): ' + pct(cj.b4);
}
export function iconoItem(it) { const r = RANURAS[it.s]; return r ? r.iconos[tierItem(it.nv)] : 'I_Chest01'; }
export function precioVenta(it) { return Math.round((20 + it.nv * 6) * Math.pow(RAREZAS[it.r].mult, 2)); }
// Reforjar (Nv 60, junto a la Artesana): 5 ventas de la pieza, +25% por cada
// reforja anterior de esa misma pieza (tope x6). Un gasto de oro que se repite.
export function costoReforja(it) { return Math.round(precioVenta(it) * 5 * (1 + 0.25 * Math.min(20, it.rf || 0))); }
export function bonoEquipo(eq) {
  const t = { hp: 0, atk: 0, def: 0, crit: 0 };
  if (!eq) return t;
  for (const k in eq) {
    const it = eq[k];
    if (!it || !it.b || rotoItem(it)) continue;   // v513: la pieza rota no da estadísticas
    t.hp += it.b.hp || 0; t.atk += it.b.atk || 0; t.def += it.b.def || 0; t.crit += it.b.crit || 0;
  }
  t.crit = Math.min(0.35, t.crit);
  return t;
}
export function textoBonos(b) {
  const l = [];
  if (b.atk) l.push('+' + b.atk + ' ATQ');
  if (b.def) l.push('+' + b.def + ' DEF');
  if (b.hp) l.push('+' + b.hp + ' VIDA');
  if (b.crit) l.push('+' + Math.round(b.crit * 100) + '% CRÍT');
  return l.join(' · ');
}

// ── RECOMPENSA DIARIA (racha de 7 dias; si faltas un dia vuelve al 1) ──
export const LOGIN_PREMIOS = [
  { oro: 300, txt: '300 oro' },
  { pw: { pocion: 5 }, txt: '5 pociones' },
  { oro: 800, txt: '800 oro' },
  { pw: { escudo: 2, rayo: 1 }, txt: '2 escudos y 1 rayo' },
  { oro: 1500, txt: '1.500 oro' },
  { pw: { fuego: 2, rayo: 2 }, txt: '2 fuegos y 2 rayos' },
  { oro: 3000, item: 2, txt: '3.000 oro + objeto ÉPICO' },
];
// El oro de la racha crece con el nivel (a Nv 40 vale x4).
export const multLogin = nivel => Math.max(1, Math.floor(nivel / 10));
// La racha ya no vuelve al dia 1 el dia 8: crece sin tope y va por semanas.
// diaRacha = dia 1..7 de la semana; semanaRacha = 1, 2, 3...; el oro de la
// semana 2 vale x1,25 y desde la 3 x1,5 (tope, para no inflar la economia).
export const diaRacha = r => ((Math.max(1, r || 1) - 1) % 7) + 1;
export const semanaRacha = r => Math.floor((Math.max(1, r || 1) - 1) / 7) + 1;
export const multSemanaRacha = r => 1 + 0.25 * Math.min(2, semanaRacha(r) - 1);
export const premioRacha = r => LOGIN_PREMIOS[diaRacha(r) - 1];
// Hitos cosmeticos de la racha (se entregan una sola vez; c.login.max = la mejor).
// 14 y 21: titulo (son logros, ver LOGROS racha14/racha21); 30: color de nombre.
export const RACHA_HITOS = [
  { dias: 14, tipo: 'titulo', id: 'racha14', txt: 'título «Constante»' },
  { dias: 21, tipo: 'titulo', id: 'racha21', txt: 'título «Llama Eterna»' },
  { dias: 30, tipo: 'tinte', id: 'brasa', txt: 'color de nombre «Brasa Eterna»' },
];

// ── LOGROS Y TITULOS ──
// El titulo elegido se ve sobre el nombre del duende.
export const LOGROS = [
  // Primer logro en el primer minuto (los foros: el novato tiene que sentir que avanza ya).
  { id: 'caza1',     titulo: 'Duende Valiente',    desc: 'Caza tu primer monstruo',        oro: 50,    cond: c => c.kills >= 1 },
  { id: 'caza100',   titulo: 'Cazador',            desc: 'Caza 100 monstruos',             oro: 500,   cond: c => c.kills >= 100 },
  { id: 'caza1000',  titulo: 'Exterminador',       desc: 'Caza 1.000 monstruos',           oro: 3000,  cond: c => c.kills >= 1000 },
  { id: 'caza5000',  titulo: 'Leyenda de la Caza', desc: 'Caza 5.000 monstruos',           oro: 12000, cond: c => c.kills >= 5000 },
  { id: 'jefe1',     titulo: 'Matajefes',          desc: 'Derrota a tu primer jefe',       oro: 500,   cond: c => c.jefes >= 1 },
  { id: 'jefe25',    titulo: 'Azote de Jefes',     desc: 'Derrota 25 jefes',               oro: 6000,  cond: c => c.jefes >= 25 },
  { id: 'nv20',      titulo: 'Aventurero',         desc: 'Llega a nivel 20',               oro: 1500,  cond: c => c.nivel >= 20 },
  { id: 'nv40',      titulo: 'Héroe del Reino',    desc: 'Llega a nivel 40',               oro: 6000,  cond: c => c.nivel >= 40 },
  { id: 'nv60',      titulo: 'Duende Supremo',     desc: 'Llega a nivel 60',   oro: 25000, cond: c => c.nivel >= 60 },
  { id: 'nv80',      titulo: 'Duende Ancestral',   desc: 'Llega a nivel 80',   oro: 50000, cond: c => c.nivel >= 80 },   // v514
  { id: 'nv100',     titulo: 'Leyenda Centenaria', desc: 'Llega a nivel 100 (el máximo)',   oro: 100000, cond: c => c.nivel >= 100 },
  { id: 'forja10',   titulo: 'Herrero Maestro',    desc: 'Forja un arma a +10',            oro: 5000,  cond: c => Object.values(c.forja || {}).some(n => n >= 10) },
  { id: 'skins',     titulo: 'Coleccionista',      desc: 'Consigue las 6 skins',           oro: 10000, cond: c => (c.skins || []).length >= 6 },
  { id: 'misiones',  titulo: 'Leyenda del Pueblo', desc: 'Completa la historia de Tito',   oro: 20000, cond: c => ((c.mis || {}).i || 0) >= HISTORIA_N },
  // Encargos de zona de ORIGINS (mmo/js/encargos3d.js).
  { id: 'explora1',  titulo: 'Explorador',         desc: 'Completa los encargos de una zona de ORIGINS', oro: 1500,  cond: c => (c.encZonas || 0) >= 1 },
  { id: 'explora5',  titulo: 'Cartógrafo',         desc: 'Completa los encargos de 5 zonas de ORIGINS',  oro: 8000,  cond: c => (c.encZonas || 0) >= 5 },
  { id: 'explora10', titulo: 'Leyenda de ORIGINS', desc: 'Completa los encargos de las 10 zonas',        oro: 30000, cond: c => (c.encZonas || 0) >= 10 },
  { id: 'mundial1',  titulo: 'Azote del Coliseo',  desc: 'Vence al jefe mundial',          oro: 2000,  cond: c => (c.mundiales || 0) >= 1 },
  { id: 'torre10',   titulo: 'Escalador',          desc: 'Supera el piso 10 de la Torre',  oro: 3000,  cond: c => (c.torreMax || 0) >= 10 },
  { id: 'torre25',   titulo: 'Señor de la Torre',  desc: 'Supera el piso 25 de la Torre',  oro: 12000, cond: c => (c.torreMax || 0) >= 25 },
  { id: 'reytorre',  titulo: 'Rey de la Torre',    desc: 'Gana el ranking semanal de la Torre (desde el piso 10)', oro: 10000, cond: c => (c.reyTorre || 0) >= 1 },
  { id: 'zonas10',   titulo: 'Trotamundos',        desc: 'Visita las 10 zonas del mundo',  oro: 5000,  cond: c => (c.nVisitadas || 0) >= 10 },
  { id: 'exped25',   titulo: 'Explorador',         desc: 'Completa 25 expediciones',       oro: 3000,  cond: c => (c.expediciones || 0) >= 25 },
  { id: 'especies',  titulo: 'Ictiólogo',          desc: 'Pesca las 11 especies (una por pesquero)', oro: 10000, cond: c => Object.keys(c.especies || {}).length >= 11 },
  { id: 'dorados25', titulo: 'Buscador de Oro',    desc: 'Pesca 25 Peces Dorados',          oro: 5000,  cond: c => (c.dorados || 0) >= 25 },
  { id: 'exped8',    titulo: 'Gran Viajero',       desc: 'Completa 10 expediciones de 8 horas', oro: 6000, cond: c => (c.exped8 || 0) >= 10 },
  { id: 'pesca50',   titulo: 'Pescador',           desc: 'Pesca 50 peces',                 oro: 1500,  cond: c => (c.peces || 0) >= 50 },
  { id: 'pesca500',  titulo: 'Maestro Pescador',   desc: 'Pesca 500 peces',                oro: 8000,  cond: c => (c.peces || 0) >= 500 },
  { id: 'caso',      titulo: 'Lector de Nudos',    desc: 'Resuelve El Caso del Traidor en ORIGINS', oro: 2000,  cond: c => !!(c.caso && c.caso.res) },
  { id: 'mundial10', titulo: 'Titán',              desc: 'Vence 10 veces al jefe mundial', oro: 15000, cond: c => (c.mundiales || 0) >= 10 },
  { id: 'legend',    titulo: 'Bendecido',          desc: 'Consigue un objeto legendario',  oro: 3000,  cond: c => !!c.tuvoLegendario },
  { id: 'racha7',    titulo: 'Fiel al Duende',     desc: 'Entra 7 días seguidos',          oro: 3000,  cond: c => ((c.login || {}).racha || 0) >= 7 },
  // Hitos de la racha larga (RACHA_HITOS): solo titulo, sin oro (cosmetico).
  { id: 'racha14',   titulo: 'Constante',          desc: 'Entra 14 días seguidos',         oro: 0,     cond: c => Math.max((c.login || {}).racha || 0, (c.login || {}).max || 0) >= 14 },
  { id: 'racha21',   titulo: 'Llama Eterna',       desc: 'Entra 21 días seguidos',         oro: 0,     cond: c => Math.max((c.login || {}).racha || 0, (c.login || {}).max || 0) >= 21 },
  { id: 'equipo5',   titulo: 'Bien Equipado',      desc: 'Lleva puestas las 5 piezas de equipo', oro: 2000, cond: c => Object.keys(RANURAS).every(k => c.eq && c.eq[k]) },
  { id: 'campeon',   titulo: 'Campeón Semanal',     desc: 'Gana el ranking semanal de experiencia', oro: 5000, cond: c => (c.campeon || 0) >= 1 },
  { id: 'bestiario20', titulo: 'Naturalista',     desc: 'Completa el primer hito de 20 monstruos del bestiario', oro: 4000, cond: c => Object.values(c.best || {}).filter(n => n >= 25).length >= 20 },
  { id: 'duelista',  titulo: 'Duelista',           desc: 'Gana 10 duelos', oro: 3000, cond: c => (c.duelosG || 0) >= 10 },
  { id: 'amigo1',    titulo: 'Buen Compañero',     desc: 'Un amigo que invitaste llegó a nivel 10', oro: 1000, cond: c => (c.amigos || 0) >= 1 },
  { id: 'amigo5',    titulo: 'Líder de la Manada', desc: '5 amigos invitados llegaron a nivel 10', oro: 8000, cond: c => (c.amigos || 0) >= 5 },
  { id: 'compa',     titulo: 'Compañero',          desc: 'Llega al juego con el enlace de un amigo', oro: 0, cond: c => !!c.kitComp },
  { id: 'gesta',     titulo: 'Gesta Dorada',        desc: 'Ayuda a tu hermandad a llegar al Oro de la gesta semanal', oro: 8000, cond: c => (c.gestaOro || 0) >= 1 },
  { id: 'herm',      titulo: 'Hermano de Armas',    desc: 'Únete a una hermandad (o funda la tuya)', oro: 1000, cond: c => !!c.herm },
  { id: 'mazmorra1', titulo: 'Explorador de Criptas', desc: 'Completa una mazmorra',             oro: 2000,  cond: c => (c.mazmorras || 0) >= 1 },
  { id: 'desafio5',  titulo: 'Desafiante',          desc: 'Vence un Desafío +5',               oro: 8000,  cond: c => (c.desafioMax || 0) >= 5 },
  { id: 'desafio10', titulo: 'Implacable',          desc: 'Vence un Desafío +10',              oro: 20000, cond: c => (c.desafioMax || 0) >= 10 },
  { id: 'desafio20', titulo: 'Leyenda del Duende',  desc: 'Vence un Desafío +20',              oro: 50000, cond: c => (c.desafioMax || 0) >= 20 },
  { id: 'maestrodes', titulo: 'Maestro de Desafíos', desc: 'Gana el ranking semanal de Desafíos (desde el +5)', oro: 10000, cond: c => (c.maestroDes || 0) >= 1 },
  { id: 'calabaza50',  titulo: 'Cazacalabazas',      desc: 'Junta 50 calabazas en la Noche de Duendes',  oro: 3000,  cond: c => (c.calabazas || 0) >= 50 },
  { id: 'calabaza200', titulo: 'Rey de las Calabazas', desc: 'Junta 200 calabazas en la Noche de Duendes', oro: 12000, cond: c => (c.calabazas || 0) >= 200 },
  { id: 'palma50',     titulo: 'Caminante',          desc: 'Junta 50 palmas en Semana Santa',  oro: 3000,  cond: c => (c.palmas || 0) >= 50 },
  { id: 'palma200',    titulo: 'Guardián de las Palmas', desc: 'Junta 200 palmas en Semana Santa', oro: 12000, cond: c => (c.palmas || 0) >= 200 },
  { id: 'tanta50',     titulo: 'Panadero Duende',    desc: "Junta 50 t'anta wawas en la Semana de la T'anta Wawa",  oro: 3000,  cond: c => (c.tantas || 0) >= 50 },
  { id: 'tanta200',    titulo: "Guardián de la T'anta Wawa", desc: "Junta 200 t'anta wawas en la Semana de la T'anta Wawa", oro: 12000, cond: c => (c.tantas || 0) >= 200 },
  { id: 'mazorca50',   titulo: 'Cosechador',         desc: 'Junta 50 mazorcas en la Cosecha del Maíz Morado',  oro: 3000,  cond: c => (c.mazorcas || 0) >= 50 },
  { id: 'mazorca200',  titulo: 'Señor del Maíz Morado', desc: 'Junta 200 mazorcas en la Cosecha del Maíz Morado', oro: 12000, cond: c => (c.mazorcas || 0) >= 200 },
  { id: 'regalo50',    titulo: 'Duende Navideño',    desc: 'Junta 50 regalos en la Navidad Duende',      oro: 3000,  cond: c => (c.regalos || 0) >= 50 },
  { id: 'mascara50',   titulo: 'Carnavalero',        desc: 'Junta 50 máscaras en el Carnaval Duende',    oro: 3000,  cond: c => (c.mascaras || 0) >= 50 },
  { id: 'mascara200',  titulo: 'Rey Momo',           desc: 'Junta 200 máscaras en el Carnaval Duende',   oro: 12000, cond: c => (c.mascaras || 0) >= 200 },
  { id: 'concha50',    titulo: 'Bañista Duende',     desc: 'Junta 50 conchas en el Verano Duende',       oro: 3000,  cond: c => (c.conchas || 0) >= 50 },
  { id: 'concha200',   titulo: 'Rey de la Playa',    desc: 'Junta 200 conchas en el Verano Duende',      oro: 12000, cond: c => (c.conchas || 0) >= 200 },
  { id: 'uva50',       titulo: 'Pisador de Uvas',    desc: 'Junta 50 uvas en la Vendimia Duende',        oro: 3000,  cond: c => (c.uvas || 0) >= 50 },
  { id: 'uva200',      titulo: 'Señor de la Vendimia', desc: 'Junta 200 uvas en la Vendimia Duende',     oro: 12000, cond: c => (c.uvas || 0) >= 200 },
  { id: 'estrella50',  titulo: 'Cazaestrellas',      desc: 'Junta 50 estrellas fugaces en la Lluvia de Estrellas',  oro: 3000,  cond: c => (c.estrellas || 0) >= 50 },
  { id: 'estrella200', titulo: 'Guardián del Cielo', desc: 'Junta 200 estrellas fugaces en la Lluvia de Estrellas', oro: 12000, cond: c => (c.estrellas || 0) >= 200 },
  { id: 'cometa50',    titulo: 'Cometero',           desc: 'Junta 50 cometas en el Festival del Viento',   oro: 3000,  cond: c => (c.cometas || 0) >= 50 },
  { id: 'cometa200',   titulo: 'Señor de los Vientos', desc: 'Junta 200 cometas en el Festival del Viento', oro: 12000, cond: c => (c.cometas || 0) >= 200 },
  { id: 'semilla50',   titulo: 'Sembrador',          desc: 'Junta 50 semillas en la Ofrenda a la Pachamama',  oro: 3000,  cond: c => (c.semillas || 0) >= 50 },
  { id: 'semilla200',  titulo: 'Guardián de la Pachamama', desc: 'Junta 200 semillas en la Ofrenda a la Pachamama', oro: 12000, cond: c => (c.semillas || 0) >= 200 },
  { id: 'flor50',      titulo: 'Jardinero',          desc: 'Junta 50 flores en la Primavera Duende',      oro: 3000,  cond: c => (c.flores || 0) >= 50 },
  { id: 'flor200',     titulo: 'Rey de la Primavera', desc: 'Junta 200 flores en la Primavera Duende',    oro: 12000, cond: c => (c.flores || 0) >= 200 },
  { id: 'sol50',       titulo: 'Hijo del Sol',       desc: 'Junta 50 soles de oro en la Fiesta del Sol',  oro: 3000,  cond: c => (c.soles || 0) >= 50 },
  { id: 'sol200',      titulo: 'Señor del Inti',     desc: 'Junta 200 soles de oro en la Fiesta del Sol', oro: 12000, cond: c => (c.soles || 0) >= 200 },
  { id: 'fuego50',     titulo: 'Patriota Duende',    desc: 'Junta 50 fuegos artificiales en las Fiestas Patrias Duende',  oro: 3000,  cond: c => (c.fuegos || 0) >= 50 },
  { id: 'fuego200',    titulo: 'Gran Mariscal',      desc: 'Junta 200 fuegos artificiales en las Fiestas Patrias Duende', oro: 12000, cond: c => (c.fuegos || 0) >= 200 },
  { id: 'regalo200',   titulo: 'Santa Duende',       desc: 'Junta 200 regalos en la Navidad Duende',     oro: 12000, cond: c => (c.regalos || 0) >= 200 },
  { id: 'mazmorra10', titulo: 'Conquistador',       desc: 'Completa 10 mazmorras',             oro: 10000, cond: c => (c.mazmorras || 0) >= 10 },
  { id: 'kraken',    titulo: 'Azote del Abismo',    desc: 'Vence al Kraken del Templo Hundido', oro: 8000,  cond: c => !!(c.mzJefes && c.mzJefes.mz_kraken) },
  { id: 'runas',     titulo: 'Maestro Rúnico',      desc: 'Graba las tres runas de la Artesana a rango 5', oro: 20000, cond: c => !!c.runas && Object.keys(RUNAS).every(k => (c.runas[k] || 0) >= RUNA_MAX) },
  { id: 'mascotas3', titulo: 'Cuidador de Bichos',  desc: 'Consigue 3 mascotas', oro: 3000, cond: c => (c.mascotas || []).length >= 3 },
  { id: 'mascotas8', titulo: 'Domador de Mascotas', desc: 'Consigue 8 mascotas', oro: 15000, cond: c => (c.mascotas || []).length >= 8 },
  { id: 'reygoblin', titulo: 'Azote Goblin',        desc: 'Vence al Rey Goblin Barrigón de la Fortaleza', oro: 6000, cond: c => !!(c.mzJefes && c.mzJefes.mz_rey_goblin) },
  { id: 'cancerbero', titulo: 'Domador del Infierno', desc: 'Vence al Cancerbero del Nido de la Reina Araña', oro: 12000, cond: c => !!(c.mzJefes && c.mzJefes.mz_cancerbero) },
  { id: 'dragon',    titulo: 'Matadragones',        desc: 'Vence al Dragón Carmesí de la Ciudadela', oro: 15000, cond: c => !!(c.mzJefes && c.mzJefes.mz_dragon) },
  { id: 'titan',     titulo: 'Azote del Titán',     desc: 'Vence al Titán del Abismo en la banda del Santuario', oro: 25000, cond: c => !!(c.mzJefes && c.mzJefes.mz_titan) },
  { id: 'pionero',   titulo: 'Pionero del Abismo',  desc: 'Forma parte de la primera victoria del servidor contra el Titán del Abismo', oro: 30000, cond: c => !!c.pionero },
  { id: 'tempOro',   titulo: 'Señor del Éter',      desc: 'Termina una Temporada del Abismo en la liga Oro o mejor', oro: 8000, cond: c => (c.tempMejor == null ? -1 : c.tempMejor) >= 2 },
  { id: 'tempGana',  titulo: 'Vencedor del Éter',   desc: 'Gana una Temporada del Abismo con tu facción', oro: 5000, cond: c => (c.tempGanadas || 0) >= 1 },
  { id: 'tempTop',   titulo: 'Campeón del Éter',    desc: 'Termina primero en una Temporada del Abismo', oro: 20000, cond: c => (c.tempCampeon || 0) >= 1 },
  { id: 'abismo',    titulo: 'Jinete del Abismo',   desc: 'Gana el Murciélago del Abismo (vence al Titán en 3 semanas distintas)', oro: 20000, cond: c => (c.monturas || []).includes('abismo') },
  // Secretos (v412): solo título, sin oro (dueño: «título y cosmético»). Ver SECRETOS al final de este archivo.
  { id: 'sec_cuy',     titulo: 'Cazador del Cuy Dorado', desc: 'Secreto: atrapa al Cuy Dorado antes de que se escape', oro: 0, cond: c => !!(c.secr && c.secr.cuy) },
  { id: 'sec_chancay', titulo: 'Amigo del Duende',       desc: 'Secreto: encuentra al Duende de Chancay y conversa con él', oro: 0, cond: c => !!(c.secr && c.secr.chancay) },
  { id: 'sec_huaca',   titulo: 'Guardián de la Huaca',   desc: 'Secreto (CLASSIC): encuentra la Huaca Olvidada', oro: 0, cond: c => !!(c.secr && c.secr.huaca) },
  { id: 'sec_mirador', titulo: 'Vigía de la Noche',      desc: 'Secreto (ORIGINS): llega de noche al Mirador del Cántaro', oro: 0, cond: c => !!(c.secr && c.secr.mirador) },
  { id: 'sec_runas',   titulo: 'Explorador del Duende',  desc: 'Encuentra las 10 runas escondidas, una en cada zona (valen las del 2D y las del 3D)', oro: 0, cond: c => (c.nRunas || 0) >= 10 },
  { id: 'sec_todos',   titulo: 'Guardián de los Secretos', desc: 'Descubre los 4 secretos y las 10 runas', oro: 0, cond: c => ['cuy', 'chancay', 'huaca', 'mirador'].every(k => c.secr && c.secr[k]) && (c.nRunas || 0) >= 10 },
  // v484: leyendas del Perú, gesto secreto, baile en grupo, capítulos del Cántaro y meta de la comunidad (leyendas.js)
  { id: 'sec_huayno',  titulo: 'Bailarín de Chancay',    desc: 'Secreto: charla muchas veces con el Duende de Chancay', oro: 0, cond: c => !!(c.secr && c.secr.huayno) },
  { id: 'sec_baile',   titulo: 'Alma de la Fiesta',      desc: 'Secreto: baila junto a otros 3 duendes a la vez', oro: 0, cond: c => !!(c.secr && c.secr.baile) },
  { id: 'ley_muki',    titulo: 'Amigo del Muki',         desc: 'Leyenda: vence al Muki en las Cavernas (sale de noche)', oro: 0, cond: c => !!((c.ley | 0) & 1) },
  { id: 'ley_pishtaco', titulo: 'Cazador del Pishtaco',  desc: 'Leyenda: vence al Pishtaco en el Castillo (sale de noche)', oro: 0, cond: c => !!((c.ley | 0) & 2) },
  { id: 'ley_sirena',  titulo: 'Oído de Sirena',         desc: 'Leyenda: vence a la Sirena de Chancay en los Acantilados (sale con lluvia)', oro: 0, cond: c => !!((c.ley | 0) & 4) },
  { id: 'ley_ukuku',   titulo: 'Hermano del Ukuku',      desc: 'Leyenda: vence al Ukuku en las Cumbres (sale con nieve)', oro: 0, cond: c => !!((c.ley | 0) & 8) },
  { id: 'ley_chulla',  titulo: 'Pies Bien Puestos',      desc: 'Leyenda: vence al Chullachaqui en la Selva (sale con lluvia)', oro: 0, cond: c => !!((c.ley | 0) & 16) },
  { id: 'ley_todas',   titulo: 'Guardián de las Leyendas', desc: 'Vence a las 5 leyendas del Perú', oro: 0, cond: c => ((c.ley | 0) & 31) === 31 },
  { id: 'cap_1',       titulo: 'Cronista del Cántaro',   desc: 'Termina un capítulo semanal del Cántaro', oro: 0, cond: c => (c.capN || 0) >= 1 },
  { id: 'cap_8',       titulo: 'Guardián del Cántaro',   desc: 'Termina 8 capítulos semanales del Cántaro', oro: 0, cond: c => (c.capN || 0) >= 8 },
  { id: 'casa_1',      titulo: 'Hogar, Dulce Hogar',     desc: 'Pon tu primer mueble en tu casa del pueblo', oro: 0, cond: c => !!(c.casa && c.casa.m && c.casa.m.length) },
  { id: 'casa_nv3',    titulo: 'Señor de la Casona',     desc: 'Amplía tu casa hasta la Casona de Chancay', oro: 0, cond: c => !!(c.casa && c.casa.nv >= 3) },
  { id: 'casa_lk10',   titulo: 'Casa Bonita',            desc: 'Recibe 10 corazones de visitas en tu casa', oro: 0, cond: c => !!(c.casa && c.casa.lk >= 10) },
  { id: 'casa_lk50',   titulo: 'La Casa Más Linda de Chancay', desc: 'Recibe 50 corazones de visitas en tu casa', oro: 0, cond: c => !!(c.casa && c.casa.lk >= 50) },
  { id: 'patio_1',     titulo: 'Colono',                 desc: 'Construye tu primera estructura en el patio de tu casa', oro: 0, cond: c => !!(c.casa && c.casa.p && Object.keys(c.casa.p).length) },
  { id: 'patio_todo',  titulo: 'Señor de la Hacienda',   desc: 'Ten las 5 estructuras del patio a nivel 3', oro: 0, cond: c => !!(c.casa && c.casa.p && ['huerto', 'lenera', 'herreria', 'estanque', 'corral'].every(id => c.casa.p[id] && c.casa.p[id].nv >= 3)) },
  { id: 'patio_500',   titulo: 'Buena Cosecha',          desc: 'Recoge 500 materiales en tu patio', oro: 0, cond: c => (c.patioN || 0) >= 500 },
  { id: 'meta_1',      titulo: 'Corazón de la Comunidad', desc: 'Ayuda a cumplir la meta semanal de la comunidad y cobra su cofre', oro: 0, cond: c => (c.metaCob || 0) >= 1 },
];

// ── JEFE MUNDIAL ──
export const MUNDIAL_CADA_MS = 30 * 60 * 1000;   // a las :00 y :30 (UTC)
export const MUNDIAL_DURA_MS = 10 * 60 * 1000;
export const proximoMundial = ahora => Math.ceil(ahora / MUNDIAL_CADA_MS) * MUNDIAL_CADA_MS;

// ── PIEDRAS DE VIAJE (atajos del mundo abierto) ──
// Una en cada zona abierta, cerca de la entrada. Desde cualquiera se viaja a
// las zonas que ya pisaste a pie (c.visitadas), fuera de combate y por un
// poco de oro. Las zonas siguen unidas por sus bordes: se cruza caminando.
export const PIEDRA_X = 230;
export const PIEDRA_DIST = 90;
export const costoViaje = nvZona => 20 * nvZona;
export function tienePiedra(id) {
  const m = MAPAS[id];
  return !!(m && m.zona && !m.instancia && !m.coliseo && !m.torre && m.monstruos && m.monstruos.length);
}

// ── SKINS (las mismas 7 del juego, con sus mismos poderes) ──
// Se compran con oro del MMO. Las que ya se pagaron con dinero real en el
// juego principal se desbloquean solas (ver world.js, skinsPagadas()).
// premium: solo con dinero (SOL, $DUENDE o Stars; precio null = no se vende
// por oro). Las premium (v407) tienen hoja animada propia (`hoja`, 28 cuadros como
// duende_anim.png; la hornea tools/skins2d/hornear.py) y un aura de su color. Sus ventajas
// suben con el precio pero sin pasar a las de oro de final de juego (la
// Berserker sigue con mas ataque y la Legendaria con mas oro): pagar acelera,
// no gana solo. Ninguna skin cambia lo que se gana en mTON.
export const SKINS = {
  comun:      { nombre: 'Duende',      img: 'skin_hero',           precio: 0,      color: '#00eeff', buffs: null, desc: 'El duende de siempre' },
  // usd: tambien se venden con dinero (SOL o $DUENDE en la web, Stars en
  // Telegram); el pago va a la wallet de El Duende y, confirmado el pago
  // exacto, lo entrega el dueño a mano (/entregar o Modo Dios; desde el 27-oct-2026 no hay entrega automática).
  tactico:    { nombre: 'Táctico',     img: 'skin_tactico',        usd: 10,  color: '#00ff88', buffs: { oroMult: 1.1, critBonus: .03 }, desc: '+10% oro · +3% crítico' },
  necro:      { nombre: 'Nigromante', img: 'skin_necromancer',    usd: 15,  color: '#b44cff', buffs: { oroMult: 1.2, robo: .05, xpMult: 1.05 }, desc: '+20% oro · roba 5% de vida · +5% experiencia' },
  king:       { nombre: 'Rey',        img: 'skin_king',           usd: 25,  color: '#ffd84a', buffs: { oroMult: 1.3, bonusHp: 20, defMult: 1.1 }, desc: '+30% oro · +HP extra · +10% defensa' },
  berserker:  { nombre: 'Berserker',   img: 'skin_berserker',      usd: 50, color: '#ff3344', buffs: { oroMult: 1.4, atkMult: 1.3, critBonus: .03 }, desc: '+40% oro · +30% ataque · +3% crítico' },
  legendaria: { nombre: 'Legendaria',  img: 'skin_legendariafull', precio: null, premium: true, usd: 100, color: '#ff3cf0', buffs: { oroMult: 1.5, bonusHp: 50, aura: true, atkMult: 1.1, xpMult: 1.1 }, desc: '+50% oro · +HP · +10% ataque · +10% experiencia · aura que quema' },
  // Disfraces de la mascota $DUENDE (imagenes y videos del dueño, 30-oct-2026): con oro del juego o con dinero.
  bruja:        { nombre: 'Duende Bruja',     img: 'skin_bruja',        usd: 10,  color: '#f07a1a', buffs: { oroMult: 1.12, xpMult: 1.04 }, desc: '+12% oro · +4% experiencia' },
  momia:        { nombre: 'Duende Momia',     img: 'skin_momia',        usd: 10,  color: '#e8e0c8', buffs: { oroMult: 1.1, bonusHp: 12, defMult: 1.06 }, desc: '+10% oro · +HP · +6% defensa' },
  frankenstein: { nombre: 'Duende Frankenstein', img: 'skin_frankenstein', usd: 12, color: '#9aa3ad', buffs: { oroMult: 1.15, bonusHp: 25, defMult: 1.05 }, desc: '+15% oro · +HP extra · +5% defensa' },
  vampiro:      { nombre: 'Duende Vampiro',   img: 'skin_vampiro',      precio: 700000, usd: 12, color: '#c0262d', buffs: { oroMult: 1.15, robo: .05 }, desc: '+15% oro · roba 5% de vida' },
  esqueleto:    { nombre: 'Duende Esqueleto', img: 'skin_esqueleto',    precio: 800000, usd: 15, color: '#efe6cf', buffs: { oroMult: 1.18, critBonus: .04 }, desc: '+18% oro · +4% crítico' },
  lobo:         { nombre: 'Duende Lobo',      img: 'skin_lobo',         precio: 800000, usd: 15, color: '#7a4a26', buffs: { oroMult: 1.18, atkMult: 1.1 }, desc: '+18% oro · +10% ataque' },
  pirata:       { nombre: 'Duende Pirata',    img: 'skin_pirata',       precio: 900000, usd: 18, color: '#c9a227', buffs: { oroMult: 1.3, critBonus: .02 }, desc: '+30% oro · +2% crítico' },
  esmeralda:  { nombre: 'Duende Esmeralda', img: 'skin_esmeralda', hoja: 'anim_esmeralda', anim: true, precio: null, premium: true, usd: 15,  color: '#34d399', buffs: { oroMult: 1.15, atkMult: 1.06, robo: .02 }, desc: '+15% oro · +6% ataque · roba 2% de vida' },
  // Los cinco duendes exclusivos (Esmeralda, Rubi, Sombrio, Solar y Cosmico) cuestan lo mismo: US$ 15 (dueño, 2-dic-2026).
  rubi:       { nombre: 'Duende Rubí',      img: 'skin_rubi', hoja: 'anim_rubi', anim: true, precio: null, premium: true, usd: 15, color: '#ff5a4a', buffs: { oroMult: 1.28, atkMult: 1.12, robo: .03, bonusHp: 15 }, desc: '+28% oro · +12% ataque · roba 3% · +HP' },
  sombra:     { nombre: 'Duende Sombrío',   img: 'skin_sombra', hoja: 'anim_sombra', anim: true, precio: null, premium: true, usd: 15, color: '#a78bfa', buffs: { oroMult: 1.25, atkMult: 1.1, robo: .03, bonusHp: 10 }, desc: '+25% oro · +10% ataque · roba 3% · +HP' },
  solar:      { nombre: 'Duende Solar',     img: 'skin_solar', hoja: 'anim_solar', anim: true, precio: null, premium: true, usd: 15, color: '#fbbf24', buffs: { oroMult: 1.3, atkMult: 1.14, bonusHp: 25, aura: true }, desc: '+30% oro · +14% ataque · +HP · aura que quema' },
  cosmico:    { nombre: 'Duende Cósmico',   img: 'skin_cosmico', hoja: 'anim_cosmico', anim: true, precio: null, premium: true, usd: 15, color: '#38bdf8', buffs: { oroMult: 1.35, atkMult: 1.18, bonusHp: 35, robo: .04, aura: true }, desc: '+35% oro · +18% ataque · +HP · roba 4% · aura' },
};
// Una exclusiva sin precio todavia (sin `usd`) solo la ve quien ya la tiene.
export const skinVisible = (id, mias) => !(SKINS[id].premium && !SKINS[id].usd) || (mias || []).includes(id);
// Noche de Duendes (Halloween): los siete disfraces de la mascota cuestan menos
// oro (el `descuento` de su temporada en TEMPORADAS, 25%). Va por las fechas de
// TEMPORADAS, no por un dia fijo. Cliente y servidor usan esta misma funcion.
export const DISFRACES_SKIN = ['bruja', 'momia', 'frankenstein', 'vampiro', 'esqueleto', 'lobo', 'pirata'];
const descuentoDisfraz = d => { const tp = temporadaDe(d ? d.getTime() : Date.now()); return (tp && tp.descuento) || 0; };
export function esNocheDuendes(d) { return descuentoDisfraz(d) > 0; }
export function precioOro(tab, id, d) {
  const p = tab === 'skin' ? SKINS[id] && SKINS[id].precio : ARMAS[id] && ARMAS[id].precio;
  if (typeof p !== 'number') return p;
  const dto = tab === 'skin' && DISFRACES_SKIN.includes(id) ? descuentoDisfraz(d) : 0;
  return dto ? Math.round(p * (1 - dto)) : p;
}

// ── ARMAS (las 4 del juego, mismos multiplicadores) ──
export const ARMAS = {
  katana: { nombre: 'Katana', precio: 0,    alcance: 1,   cd: 1,   dano: 1,   color: '#ffe600', icono: 'katana_comun', img: '/assets/armas/katana.webp', desc: 'Equilibrada' },
  // dano/cd = daño por segundo relativo: katana 1, dagas .96, odachi 1.21 (pero
  // lenta), chispa 1.05 + 50% al segundo enemigo. Mismo reparto que el arcade.
  dagas:  { nombre: 'Dagas',  precio: 600,  alcance: .8,  cd: .5,  dano: .48, color: '#c084fc', icono: 'katana_comun', img: '/assets/armas/dagas.webp', desc: 'Rapidísimas' },
  odachi: { nombre: 'Odachi', precio: 2000, alcance: 1.5, cd: 1.4, dano: 1.7, color: '#ffffff', icono: 'katana_comun', img: '/assets/armas/odachi.webp', desc: 'Lenta, alcance enorme' },
  chispa: { nombre: 'Chispa', precio: 5000, alcance: 1,   cd: 1,   dano: 1.05, color: '#00eeff', icono: 'katana_spark', img: '/assets/armas/chispa.webp', desc: 'El rayo salta a otro enemigo' },
};
// ── ARSENAL DE CLASE (dueño, 2-dic-2026): 16 armas, data-driven ──
// Cada fila es la ficha del dueño: clase que la puede equipar, tipo, rareza y estadisticas. De ellas
// salen solos los numeros que usa el combate (dano, cd, alcance, hab, cura, def). La pasiva (`pas`) la
// aplica SOLO el servidor en functions/mmo/armas.js con los valores de PASIVAS.
// rz: 0 comun, 1 poco comun, 2 rara. Se compran con oro (nivel `nv`), salen en los Bloques de la Suerte
// y los jefes a veces las sueltan. img: assets/armas/<id>.webp.
export const RZ_ARMA = [{ nombre: 'Común', color: '#cbd5e1', nv: 5, precio: 4000 }, { nombre: 'Poco común', color: '#4ade80', nv: 12, precio: 18000 }, { nombre: 'Rara', color: '#60a5fa', nv: 20, precio: 60000 }];
export const PASIVAS = {
  partir:     { nombre: 'Partir',        k: 0.2,  desc: '+20% de daño contra enemigos con escudo' },
  muerto:     { nombre: 'Peso muerto',   k: 0.1,  desc: 'No se puede esquivar e ignora el 10% de la defensa' },
  conmocion:  { nombre: 'Conmoción',     p: 0.08, ms: 1000, inmune: 5000, desc: '8% de probabilidad de aturdir 1 s' },
  alcance:    { nombre: 'Alcance',       desc: 'Golpea a 2 casillas de distancia' },
  concentra:  { nombre: 'Concentración', k: 0.15, ms: 600, desc: '+15% de daño de hechizos si estás inmóvil' },
  pagina:     { nombre: 'Página viva',   k: 0.2,  desc: '−20% de coste de maná' },
  trazado:    { nombre: 'Trazado',       k: 0.5,  px: 190, desc: 'Tus proyectiles rebotan 1 vez a otro enemigo (50% de daño)' },
  orbita:     { nombre: 'Órbita',        cd: 6000, desc: 'Bloquea 1 proyectil cada 6 s' },
  punzar:     { nombre: 'Punzar',        k: 0.35, desc: '+35% de daño por la espalda' },
  reposicion: { nombre: 'Reposicionar',  k: 0.25, ms: 1500, desc: '+25% de velocidad durante 1,5 s tras disparar' },
  toxina:     { nombre: 'Toxina',        k: 0.12, ms: 4000, cada: 1000, desc: 'Envenena 4 s (daño cada segundo)' },
  doble:      { nombre: 'Doble filo',    cada: 3, desc: 'Cada 3.er ataque golpea dos veces' },
  sostener:   { nombre: 'Sostener',      k: 0.2,  ms: 2000, desc: 'Tu curación sigue curando 2 s más' },
  bendicion:  { nombre: 'Bendición',     k: 0.1,  desc: '+10% de curación recibida para todo tu grupo' },
  humo:       { nombre: 'Humo',          k: 0.01, m: 2, desc: 'Aura de 2 m que cura el 1% de la vida por segundo' },
  infusion:   { nombre: 'Infusión',      k: 0.08, cargas: 3, recarga: 20000, desc: 'Botón: cura al instante el 8% de tu vida (3 cargas, 1 cada 20 s)' },
};
const ARSENAL = [
  // id, nombre, clase, tipo, rareza, { atk | mag | san, vel, def }, pasiva, color, alcance
  ['w101', 'Hachazo Doble',      'guerrero',  'Hacha',           1, { atk: 112, def: 8 },  'partir',     '#dc2626', 1.05],
  ['w102', 'Espadón de Trono',   'guerrero',  'Mandoble',        2, { atk: 138, def: 4 },  'muerto',     '#cbd5e1', 1.35],
  ['w103', 'Maza de Púas',       'guerrero',  'Maza',            0, { atk: 96,  def: 10 }, 'conmocion',  '#94a3b8', 1],
  ['w104', 'Justa',              'guerrero',  'Lanza',           1, { atk: 104, def: 6 },  'alcance',    '#b91c1c', 2],
  ['w201', 'Báculo de Cristal',  'mago',      'Báculo',          2, { mag: 126, vel: 58 }, 'concentra',  '#6366f1', 1],
  ['w202', 'Grimorio Encadenado','mago',      'Foco',            2, { mag: 118, vel: 52 }, 'pagina',     '#4338ca', 1],
  ['w203', 'Varita Rúnica',      'mago',      'Varita',          1, { mag: 88,  vel: 74 }, 'trazado',    '#818cf8', 1],
  ['w204', 'Orbe Flotante',      'mago',      'Orbe',            2, { mag: 121, vel: 66 }, 'orbita',     '#3b82f6', 1],
  ['w301', 'Estilete',           'picaro',    'Daga',            0, { atk: 68,  vel: 124 },'punzar',     '#16a34a', 0.85],
  ['w302', 'Arco Corto Recurvo', 'picaro',    'Arco',            1, { atk: 82,  vel: 108 },'reposicion', '#15803d', 4],
  ['w303', 'Cerbatana',          'picaro',    'Cerbatana',       1, { atk: 61,  vel: 116 },'toxina',     '#65a30d', 3.5],
  ['w304', 'Dagas Cruzadas',     'picaro',    'Dagas gemelas',   2, { atk: 92,  vel: 132 },'doble',      '#22c55e', 0.85],
  ['w401', 'Báculo de la Mano',  'sacerdote', 'Báculo',          2, { san: 134, def: 12 }, 'sostener',   '#fde68a', 1],
  ['w402', 'Cetro Bendito',      'sacerdote', 'Cetro',           2, { san: 121, def: 14 }, 'bendicion',  '#fbbf24', 1],
  ['w403', 'Incensario',         'sacerdote', 'Foco',            1, { san: 98,  def: 18 }, 'humo',       '#a3e635', 1],
  ['w404', 'Frasco de Hierbas',  'sacerdote', 'Consumible-arma', 0, { san: 76,  def: 8 },  'infusion',   '#34d399', 1],
];
for (const [id, nombre, clase, tipo, rz, st, pas, color, alcance] of ARSENAL) {
  const pot = st.atk || st.mag || st.san, red = n => Math.round(n * 1000) / 1000;
  ARMAS[id] = {
    nombre, clase, tipo, rz, st, pas, color, alcance, nv: RZ_ARMA[rz].nv, precio: RZ_ARMA[rz].precio,
    img: '/assets/armas/' + id + '.webp', icono: 'katana_comun', desc: PASIVAS[pas].nombre + ': ' + PASIVAS[pas].desc,
    // Golpe basico: 68 -> 0,92 · 138 -> 1,31. Cadencia: con 100 de velocidad, la de la katana (varas: con 70).
    dano: red(0.55 + 0.55 * pot / 100),
    cd: red(st.vel ? Math.sqrt((st.mag ? 70 : 100) / st.vel) : tipo === 'Mandoble' ? 1.12 : 1),
    hab: red(1 + (st.atk ? (pot - 60) / 500 : st.mag ? (pot - 60) / 400 : 0)),
    cura: red(1 + (st.san ? (pot - 60) / 300 : 0)), def: st.def || 0,
    lejos: tipo === 'Arco' || tipo === 'Cerbatana',
  };
}
for (const id of ['katana', 'dagas', 'odachi', 'chispa']) Object.assign(ARMAS[id], { hab: 1, cura: 1, def: 0 });
// Las estadisticas en texto: «ATQ 112 · DEF 8».
export const textoArma = a => a.st ? [['atk', 'ATQ'], ['mag', 'MAG'], ['san', 'SAN'], ['vel', 'VEL'], ['def', 'DEF']].filter(([k]) => a.st[k]).map(([k, n]) => n + ' ' + a.st[k]).join(' · ') : '';
// ¿La puede llevar esa clase? Las cuatro de siempre, todas; las del arsenal, solo la suya.
export const armaPara = (id, clase) => Object.hasOwn(ARMAS, id) && (!ARMAS[id].clase || ARMAS[id].clase === clase);
// El arma que de verdad cuenta: si no es de tu clase, la katana.
export const armaDe = c => { const id = (c && c.arma) || 'katana'; return armaPara(id, c && c.clase) ? ARMAS[id] : ARMAS.katana; };
// Forja: cada arma sube de +0 a +10 pagando oro, +7% de daño por nivel.
// Siempre sale bien (nada de azar ni de perder el arma): es una meta de oro
// a largo plazo, no una apuesta.
export const FORJA_MAX = 10;
// v513: DURABILIDAD. Cada pieza de equipo y cada arma se gasta al pelear en ORIGINS (3D): el arma, 1 punto por
// monstruo vencido; las piezas, a veces al recibir un golpe; al caer, todo pierde un 8 %. Cuanto mejor es la pieza
// (nivel, rareza, conjunto) o el arma (rareza y forja), más aguanta. A 0 NO se pierde: queda «rota» (la pieza no da
// sus estadísticas; el arma pega un 40 % menos) hasta repararla. it.d = durabilidad actual (sin it.d = entera).
export const DUR = { base: 150, tier: .3, rar: [1, 1.5, 2.2, 3.2], cj: 1.25, arma: 250, armaRz: .5, forja: .12, rotoArma: .6, golpeProb: .3, muerte: .08, aviso: .2, oroPt: .4, matPt: 25, puebloX: 2 };
export function durMax(it) { return it ? Math.round(DUR.base * (1 + tierItem(it.nv) * DUR.tier) * (DUR.rar[it.r | 0] || 1) * (it.cj ? DUR.cj : 1)) : 0; }
export const durDe = it => !it ? 0 : it.d == null ? durMax(it) : Math.max(0, Math.min(durMax(it), it.d));
export const rotoItem = it => !!it && it.d != null && it.d <= 0;
export function durMaxArma(id, f) { const a = ARMAS[id]; return a ? Math.round(DUR.arma * (1 + (a.rz | 0) * DUR.armaRz) * (1 + (f | 0) * DUR.forja)) : 0; }
export function durArma(c) { const id = (c && c.arma) || 'katana', m = durMaxArma(id, ((c && c.forja) || {})[id]), v = ((c && c.armaD) || {})[id]; return v == null ? m : Math.max(0, Math.min(m, v)); }
// Oro por punto a reparar: sube con el nivel de la pieza y su rareza (una legendaria cuesta más).
export const oroRepItem = (it, pts) => Math.ceil(pts * DUR.oroPt * (1 + tierItem(it.nv)) * (1 + (it.r | 0) * .5));
export const oroRepArma = (id, pts) => Math.ceil(pts * DUR.oroPt * (1 + ((ARMAS[id] || {}).rz | 0)) * 1.5);
export const costoForja = n => Math.round(150 * Math.pow(1.7, n));   // de +n a +n+1
export const multForja = n => 1 + 0.07 * (n || 0);
export const multArma = c => multForja(((c && c.forja) || {})[c && c.arma]) * (durArma(c) <= 0 ? DUR.rotoArma : 1);   // v513: el arma rota pega menos
export const ATAQUE_CD_MS = 330;          // x arma.cd
export const ALCANCE_BASE = [55, 65, 85]; // por paso de combo, x arma.alcance
export const COMBO_MULT = [1, 1.15, 1.45];

// ── PODERES (los 4 objetos del juego) ──
export const PODERES = [
  { id: 'pocion', nombre: 'Poción', plural: 'Pociones',  icono: 'iconos/pw_pocion', precio: 30,  cd: 3000,  tecla: 'Q', desc: 'Cura el 50% de la vida y el 30% del maná' },
  { id: 'escudo', nombre: 'Escudo', plural: 'Escudos',  icono: 'iconos/pw_escudo', precio: 120, cd: 20000, tecla: 'F', desc: 'Invulnerable 5 segundos' },
  { id: 'rayo',   nombre: 'Rayo',   plural: 'Rayos',  icono: 'iconos/pw_rayo',  precio: 350, cd: 15000, tecla: 'G', desc: 'Fulmina a todo lo que esté cerca' },
  { id: 'fuego',  nombre: 'Fuego',  plural: 'Fuegos',  icono: 'iconos/pw_fuego',  precio: 200, cd: 20000, tecla: 'T', desc: 'Golpes de fuego (+50%) por 8 s' },
];

// ── BLOQUES DE LA SUERTE ──
// Se abren con Fragmentos de la Suerte (los sueltan los monstruos; no se venden ni se cambian) y oro, que
// se destruye: el oro que devuelven de media es MENOS del que cuestan (economia deflacionaria, lo mide el
// arnes). Nunca con dinero, $DUENDE ni Stars, y sin premios de mTON. El azar lo tira el servidor con
// crypto.getRandomValues (functions/mmo/suerte.js) y las probabilidades (por 10.000) se publican aqui y en la ventana.
export const FRAG = { prob: 0.06, jefe: 4, max: 9999, difMax: 10 };   // difMax: los monstruos muy inferiores no sueltan
export const BLOQUES_DIA = 10;
export const BLOQUES = {
  barro:  { nombre: 'Bloque de Barro',  nv: 5,  frag: 5,  oro: 1500,  color: '#b45309', tabla: [
    [6000, { oro: 400 }, 'Migajas: 400 de oro'], [2500, { pw: ['pocion', 4] }, '4 pociones'], [900, { pw: ['escudo', 2] }, '2 escudos'],
    [450, { item: 1 }, 'Objeto raro'], [120, { item: 2 }, 'Objeto épico'], [28, { arma: 0 }, 'Arma común de tu clase'], [2, { oro: 50000 }, 'Premio gordo: 50.000 de oro']] },
  jade:   { nombre: 'Bloque de Jade',   nv: 15, frag: 12, oro: 8000,  color: '#10b981', tabla: [
    [6200, { oro: 2000 }, '2.000 de oro'], [2200, { pw: ['rayo', 3] }, '3 rayos'], [1100, { item: 1 }, 'Objeto raro'],
    [380, { item: 2 }, 'Objeto épico'], [90, { arma: 1 }, 'Arma poco común de tu clase'], [28, { item: 3 }, 'Objeto legendario'], [2, { oro: 200000 }, 'Premio gordo: 200.000 de oro']] },
  eter:   { nombre: 'Bloque de Éter',   nv: 30, frag: 30, oro: 30000, color: '#a78bfa', tabla: [
    [6300, { oro: 7000 }, '7.000 de oro'], [2000, { item: 1 }, 'Objeto raro'], [1300, { item: 2 }, 'Objeto épico'],
    [250, { arma: 2 }, 'Arma rara de tu clase'], [140, { item: 3 }, 'Objeto legendario'], [9, { oro: 500000 }, 'Premio gordo: 500.000 de oro'], [1, { skin: 'tactico' }, 'Skin Táctico']] },
};
// ── TRATOS ENTRE JUGADORES ── (functions/mmo/tratos.js)
export const TRATO = { nv: 10, items: 6, armas: 2, oroMax: 5000000, px: 220, m: 12, esperaMs: 3000 };
// ── FACCIONES EN EL MUNDO ABIERTO ── Desde este nivel se elige Luz o Sombra; quien no tiene faccion no entra al PvP.
export const FACCION_NV = 10;
// Dash de CLASSIC (2D): los fotogramas de invulnerabilidad los decide el servidor. Solo golpes de monstruo y
// balas (como ESQUIVAR en ORIGINS): ni zonas, ni jugadores. cd = FIS.dashCd en ms, con margen de red.
export const DASH2D = { inv: 220, cd: 830, margen: 120 };
export const PVP_PROTEGE_MS = 10000;   // al revivir o entrar a una zona (se pierde si atacas tu)

// ── MISIONES ──
// Una cadena que recorre el mundo en orden: cada zona pide cazar a sus
// criaturas y cierra con su jefe. Se aceptan y entregan al Guardia Tito del
// pueblo. La recompensa ronda lo que da la propia caza, asi que se nota
// pero no reemplaza a jugar. Entre Nv 10 y 30 (misiones 9-23) la XP de las
// de caza va ×1,8 desde el 22-oct-2026: ahi solo daban ~20% de un nivel y
// es donde mas se estancaban los jugadores (auditoria de retencion).
// Las de caza de Nv 17-28 (11, 15, 17, 18 y 19) suben algo mas (24-oct): con
// el ×1,8 plano caian a ~30-36% de un nivel justo antes del Angel; ahora ~35-43%.
export const MISIONES = [
  { nombre: 'Limpieza nocturna',        tipo: 'goblin_normal',     n: 5,  xp: 60,    oro: 80 },   // corta: el novato cobra en su primer minuto
  { nombre: 'Huesos inquietos',         tipo: 'esqueleto',         n: 10, xp: 130,   oro: 150 },
  { nombre: 'Cazador de sombras',       tipo: 'goblin_assassin',   n: 8,  xp: 170,   oro: 200, pw: { pocion: 3 } },
  { nombre: 'Aullido infernal',         tipo: 'jefe_sabueso',      n: 1,  xp: 500,   oro: 600, pw: { escudo: 2 } },
  { nombre: 'Campesinos rebeldes',      tipo: 'goblin_peasant',    n: 10, xp: 280,   oro: 330 },
  { nombre: 'La guardia roja',          tipo: 'goblin_guard',      n: 10, xp: 330,   oro: 380 },
  { nombre: 'Plumas de hueso',          tipo: 'pajaro',            n: 8,  xp: 340,   oro: 400, pw: { fuego: 1 } },
  { nombre: 'La corona del caballero',  tipo: 'jefe_caballero',    n: 1,  xp: 1200,  oro: 1400, pw: { rayo: 2 } },
  { nombre: 'Esporas gigantes',         tipo: 'hongo',             n: 10, xp: 900,   oro: 560 },
  { nombre: 'Coro de la charca',        tipo: 'rana',              n: 10, xp: 990,   oro: 600 },
  { nombre: 'Tambores de guerra',       tipo: 'goblin_battlelord', n: 8,  xp: 1200,   oro: 650, pw: { pocion: 5 } },
  { nombre: 'El Señor de la Guerra',    tipo: 'jefe_senor',        n: 1,  xp: 2500,  oro: 2800, pw: { escudo: 2, rayo: 1 } },
  { nombre: 'Magia prohibida',          tipo: 'goblin_mage',       n: 10, xp: 1260,   oro: 800 },
  { nombre: 'Huesos arcanos',           tipo: 'esqueleto_arcano',  n: 10, xp: 1370,   oro: 860 },
  { nombre: 'Fuego que camina',         tipo: 'ghoul_ardiente',    n: 8,  xp: 1550,   oro: 900, pw: { fuego: 2 } },
  { nombre: 'El Ghoul Infernal',        tipo: 'jefe_ghoul',        n: 1,  xp: 4000,  oro: 4500, pw: { rayo: 2, escudo: 2 } },
  { nombre: 'Filo del desierto',        tipo: 'goblin_samurai',    n: 10, xp: 1850,   oro: 1100 },
  { nombre: 'Escamas al sol',           tipo: 'lagarto',           n: 10, xp: 1950,   oro: 1150 },
  { nombre: 'Conejos salvajes',         tipo: 'conejo',            n: 10, xp: 2100,  oro: 1200, pw: { pocion: 10 } },
  { nombre: 'La caída del Ángel',       tipo: 'jefe_angel',        n: 1,  xp: 8000,  oro: 10000, pw: { rayo: 3, escudo: 3, fuego: 3 } },
  { nombre: 'Las puertas del castillo', tipo: 'guardia_real',      n: 10, xp: 2340,  oro: 1500 },
  { nombre: 'Armadura negra',           tipo: 'caballero_negro',   n: 10, xp: 2520,  oro: 1600 },
  { nombre: 'Huesos de la corona',      tipo: 'esqueleto_real',    n: 10, xp: 2700,  oro: 1700, pw: { pocion: 10 } },
  { nombre: 'El Rey Goblin',            tipo: 'jefe_rey',          n: 1,  xp: 15000, oro: 20000, pw: { rayo: 5, escudo: 5, fuego: 5 } },
  { nombre: 'Alas en el ocaso',         tipo: 'murcielago',        n: 12, xp: 2600,  oro: 2200 },
  { nombre: 'Telarañas de ceniza',      tipo: 'arana',             n: 12, xp: 2800,  oro: 2300 },
  { nombre: 'Siete vidas infernales',   tipo: 'hellgato',          n: 12, xp: 3000,  oro: 2500, pw: { pocion: 10 } },
  { nombre: 'El Coloso de Hueso',       tipo: 'jefe_coloso',       n: 1,  xp: 20000, oro: 24000, pw: { rayo: 4, escudo: 4 } },
  { nombre: 'Cristales vivientes',      tipo: 'cangrejo',          n: 12, xp: 3600,  oro: 2800 },
  { nombre: 'Tinta maldita',            tipo: 'pulpo',             n: 12, xp: 3900,  oro: 3000 },
  { nombre: 'Lo que vive en el lodo',   tipo: 'cosa',              n: 12, xp: 4200,  oro: 3200, pw: { fuego: 3 } },
  { nombre: 'El Rey Cangrejo',          tipo: 'jefe_cangrejo',     n: 1,  xp: 26000, oro: 30000, pw: { rayo: 5, escudo: 5 } },
  { nombre: 'Dientes en la oscuridad',  tipo: 'pez',               n: 14, xp: 4800,  oro: 3500 },
  { nombre: 'Baba de las profundidades', tipo: 'baba',             n: 14, xp: 5200,  oro: 3800 },
  { nombre: 'Almas del naufragio',      tipo: 'espectro',          n: 14, xp: 5600,  oro: 4000, pw: { pocion: 15 } },
  { nombre: 'El Leviatán',              tipo: 'jefe_leviatan',     n: 1,  xp: 34000, oro: 38000, pw: { rayo: 6, escudo: 6, fuego: 6 } },
  { nombre: 'Garras del acantilado',    tipo: 'zarigueya',         n: 15, xp: 6400,  oro: 4500 },
  { nombre: 'Señoras del viento',       tipo: 'aguila',            n: 15, xp: 6900,  oro: 4800 },
  { nombre: 'La orden del paladín',     tipo: 'paladin_goblin',    n: 15, xp: 7500,  oro: 5200, pw: { pocion: 20 } },
  { nombre: 'El Dragón Ancestral',      tipo: 'jefe_dragon',       n: 1,  xp: 50000, oro: 60000, pw: { rayo: 10, escudo: 10, fuego: 10 } },
];
// ── CACERIAS DE LEYENDA ── (v566) Tras el Dragón la cadena se acababa y del 64 al 100 no quedaba ninguna meta ni luz.
// Van detras de la historia y se repiten: al entregar la ultima se vuelve a la primera (siguienteMision). La XP de una
// vuelta entera es menos de un nivel, para no acortar el camino. HISTORIA_N = misiones de la historia (el logro y el
// lore cuentan hasta ahi: no uses MISIONES.length para saber si la historia termino).
export const HISTORIA_N = MISIONES.length;
MISIONES.push(
  { nombre: 'Cacería: patas de ceniza',    tipo: 'arana',          n: 20, xp: 5000,  oro: 2500 },
  { nombre: 'Cacería: ojos de fuego',      tipo: 'hellgato',       n: 20, xp: 5000,  oro: 2500, pw: { pocion: 10 } },
  { nombre: 'Cacería: el Coloso',          tipo: 'jefe_coloso',    n: 1,  xp: 12000, oro: 9000, pw: { rayo: 3 } },
  { nombre: 'Cacería: pinzas de cristal',  tipo: 'cangrejo',       n: 20, xp: 5000,  oro: 2500 },
  { nombre: 'Cacería: el pantano',         tipo: 'cosa',           n: 20, xp: 5000,  oro: 2500, pw: { pocion: 10 } },
  { nombre: 'Cacería: el Rey Cangrejo',    tipo: 'jefe_cangrejo',  n: 1,  xp: 12000, oro: 9000, pw: { escudo: 3 } },
  { nombre: 'Cacería: dientes abisales',   tipo: 'pez',            n: 20, xp: 5000,  oro: 2500 },
  { nombre: 'Cacería: luces ahogadas',     tipo: 'espectro',       n: 20, xp: 5000,  oro: 2500, pw: { pocion: 10 } },
  { nombre: 'Cacería: el Leviatán',        tipo: 'jefe_leviatan',  n: 1,  xp: 12000, oro: 9000, pw: { fuego: 3 } },
  { nombre: 'Cacería: alas de tormenta',   tipo: 'aguila',         n: 20, xp: 5000,  oro: 2500 },
  { nombre: 'Cacería: la orden rota',      tipo: 'paladin_goblin', n: 20, xp: 5000,  oro: 2500, pw: { pocion: 10 } },
  { nombre: 'Cacería: el Dragón',          tipo: 'jefe_dragon',    n: 1,  xp: 12000, oro: 9000, pw: { rayo: 3, escudo: 3 } },
);
export const siguienteMision = i => (i + 1 >= MISIONES.length ? HISTORIA_N : i + 1);
// Mision diaria repetible (se reinicia cada dia de juego, medianoche de Lima). Solo cuentan monstruos
// de tu nivel o hasta 5 por debajo, para que no se cumpla farmeando la
// primera zona con un personaje alto.
export const DIARIA = { nombre: 'Caza del día', n: 25 };
// ── RONDAS DE ENTRENAMIENTO ── (v560) Cuando la mision principal pide un monstruo muy superior, el camino hasta ese
// nivel eran 100+ presas sin ninguna meta. Cada RONDA.n presas de tu altura pagan un premio chico (lo cuenta el
// servidor en c.ent). La XP va por presa y no por nivel, para no acortar el camino: equivale a 2 presas de cada 12.
export const RONDA = { n: 12, margen: 3 };
// v566: en el 2D, a los jefes desde este nivel tambien se va 2 niveles antes y no 3 (medido: el guerrero perdia todas).
export const JEFE_ALTO = 50;
// Niveles que faltan para la mision en curso si aun no conviene ir (0 = ya esta a tu alcance). En el 3D el jefe se evita antes.
export function nivelesQueFaltan(mis, nivel, es3d) {
  const q = mis && MISIONES[mis.i], m = q && MONSTRUOS[q.tipo];
  if (!m || (mis.p || 0) >= q.n) return 0;
  const min = m.jefe && (es3d || m.nivel >= JEFE_ALTO) ? 3 : 4, d = m.nivel - nivel;
  return d >= min ? d - min + 1 : 0;
}
export const premioRonda = (nivel, xpPresa) => ({ xp: Math.max(1, Math.round(xpPresa * 2)), oro: 5 * nivel, pocion: 1 });
export function premioDiaria(nivel) { return { xp: Math.round(xpParaSubir(nivel) * 0.3), oro: 40 * nivel, pocion: 3 }; }
// Dia de juego: empieza a la medianoche de Lima (UTC-5, Peru no cambia de hora).
// Antes era UTC y el reinicio caia a las 19:00, en plena hora punta. Los nombres
// hoyUTC/semanaUTC se quedan para no tocar a quien los importa. Ojo al publicar
// un cambio de esto: entre las 19:00 y las 24:00 de Lima la fecha UTC ya es la de
// mañana; publicar entre las 05:00 y las 19:00, cuando ambas coinciden.
export const DIA_DESFASE_MS = -5 * 3600000;
export const diaJuego = (t = Date.now()) => new Date(t + DIA_DESFASE_MS).toISOString().slice(0, 10);
export const hoyUTC = () => diaJuego(Date.now());
// Semana (lunes de Lima) como "AAAA-MM-DD" de su lunes.
export function semanaUTC() {
  const d = new Date(Date.now() + DIA_DESFASE_MS);
  const dia = (d.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dia)).toISOString().slice(0, 10);
}

// ── MISIONES DIARIAS Y SEMANALES ──
// Cada dia, 3 tareas al azar segun tu nivel; cada semana, 2 mas grandes. Se
// cobran solas al cumplirse y completar todas da un bono. Solo XP, oro,
// poderes y equipo: NUNCA mTON (eso es solo la Caza del dia del Guardia).
// tipo: lo que cuenta (caza, zona, grupo, jefe, mazmorra, mundial, hab).
export const TAREAS_DIA = [
  { id: 'caza', tipo: 'caza', n: 30, txt: 'Caza 30 monstruos de tu nivel' },
  { id: 'zona', tipo: 'zona', n: 20, txt: 'Caza 20 monstruos en ' },
  { id: 'grupo', tipo: 'grupo', n: 15, txt: 'Caza 15 monstruos en grupo' },
  { id: 'jefe', tipo: 'jefe', n: 1, txt: 'Derrota a un jefe de zona', nv: 6 },
  { id: 'mazmorra', tipo: 'mazmorra', n: 1, txt: 'Completa una mazmorra', nv: 10 },
  { id: 'mundial', tipo: 'mundial', n: 1, txt: 'Vence al jefe mundial del Coliseo', nv: 5 },
  { id: 'hab', tipo: 'hab', n: 50, txt: 'Usa 50 habilidades en combate' },
  { id: 'recoger', tipo: 'recoger', n: 6, txt: 'Recoge 6 plantas o vetas de mineral' },
  { id: 'pescar', tipo: 'pescar', n: 5, txt: 'Pesca 5 peces (pesquero 🎣 del pueblo o de una zona)' },
  { id: 'exped', tipo: 'exped', n: 1, txt: 'Recoge una expedición (🧭 en tus misiones)', nv: 5 },
  { id: 'cofres', tipo: 'cofre', n: 2, txt: 'Abre 2 cofres del tesoro' },
  { id: 'raro', tipo: 'raro', n: 1, txt: 'Derrota a un élite raro (★)', nv: 5 },
  { id: 'invasion', tipo: 'invasion', n: 1, txt: 'Ayuda a rechazar una invasión', nv: 5 },
];
export const TAREAS_SEMANA = [
  { id: 'caza300', tipo: 'caza', n: 300, txt: 'Caza 300 monstruos de tu nivel' },
  { id: 'maz3', tipo: 'mazmorra', n: 3, txt: 'Completa 3 mazmorras', nv: 10 },
  { id: 'jefes5', tipo: 'jefe', n: 5, txt: 'Derrota a 5 jefes de zona', nv: 6 },
  { id: 'mundial3', tipo: 'mundial', n: 3, txt: 'Vence 3 veces al jefe mundial', nv: 5 },
  { id: 'recoger30', tipo: 'recoger', n: 30, txt: 'Recoge 30 plantas o vetas de mineral' },
  { id: 'pescar25', tipo: 'pescar', n: 25, txt: 'Pesca 25 peces' },
  { id: 'torre10', tipo: 'torre', n: 10, txt: 'Supera 10 pisos de la Torre del Duende (en total)', nv: 10 },
];
export const premioTarea = (nivel, semanal) => ({ xp: Math.round(xpParaSubir(nivel) * (semanal ? 0.8 : 0.25)), oro: (semanal ? 300 : 40) * nivel });
// La zona "de tu nivel" (para la tarea de zona).
export function zonaDeNivel(nivel) {
  let mejor = 'noche';
  for (const id in MAPAS) {
    const m = MAPAS[id];
    if (!m.zona || m.instancia || m.coliseo || !m.nv) continue;
    if (m.nv[0] <= nivel && m.nv[0] >= MAPAS[mejor].nv[0]) mejor = id;
  }
  return mejor;
}

// ── RECOLECCION Y ARTESANIA ──
// En cada zona hay plantas y vetas para recoger (1,5 s quieto; cada jugador
// puede recoger cada una cada 5 min). Con los materiales, la Artesana Lila
// del pueblo fabrica consumibles y elixires. Otro motivo para recorrer el
// mundo, que no depende de matar.
export const MATERIALES = {
  hierba:  { nombre: 'Hierba Duende',     icono: '../iconos/mat_hierba', donde: 'Plantas verdes de cualquier zona fuera del pueblo', uso: 'Pociones de vida, elixires y la chicha' },
  mineral: { nombre: 'Mineral de Hierro', icono: '../iconos/mat_hierro', donde: 'Vetas de roca de cualquier zona fuera del pueblo', uso: 'Escudos, Elixir de Piel de Piedra y Cristal Arcano (8 minerales = 1 cristal)' },
  cristal: { nombre: 'Cristal Arcano',    icono: '../iconos/mat_cristal', donde: 'Se refina con la Artesana: 8 Mineral de Hierro', uso: 'Los elixires de 30 minutos (fuerza, piedra y sabiduría)' },
  // De nivel alto: en las zonas Nv 30+ las plantas dan Flor de Luna y las
  // vetas Mithril; la Esencia la sueltan los jefes de mazmorra y de banda.
  flor:    { nombre: 'Flor de Luna',      icono: '../iconos/mat_flor', donde: 'Plantas de las zonas de Nv 30 o más (o destilando hierbas)', uso: 'La Chicha Morada del Duende y las runas permanentes' },
  mithril: { nombre: 'Mithril',           icono: '../iconos/mat_mithril', donde: 'Vetas de las zonas de Nv 30 o más', uso: 'Runas permanentes (desde Nv 40)' },
  esencia: { nombre: 'Esencia Abisal',    icono: '../iconos/mat_esencia', donde: 'Jefes de mazmorra y de banda de Nv 40 o más (en CLASSIC)', uso: 'Runas permanentes (desde Nv 40)' },
  // De la pesca (PESCA): el pescado en cualquier pesquero, el dorado a veces.
  pescado:    { nombre: 'Pescado',    icono: '../iconos/mat_pescado', donde: 'Pescando en el muelle del pueblo o en el pesquero de cada zona', uso: 'Pescado frito (pociones), ceviche (+oro) y la olla de chicha' },
  // Talando arboles en ORIGINS (v378): los del Campamento de los Leñadores y algunos de las primeras zonas.
  madera:     { nombre: 'Madera',     icono: '../iconos/mat_madera', donde: 'Talando cualquier árbol fuera del pueblo en ORIGINS (tecla E o botón TALAR junto al tronco)', uso: 'Escudos de tabla, brea de fuego, fogata con pescado y carbón para cristales' },
  pez_dorado: { nombre: 'Pez Dorado', icono: '../iconos/mat_pezdorado', donde: 'A veces, al pescar (5 %)', uso: 'Sudado Dorado: más daño y menos daño recibido' },
};
// Material raro de las zonas altas: [nivel minimo de la zona, probabilidad]
// de uno extra por recogida (se tiran los dos).
export const RARO_ZONA = [[30, 0.6], [45, 0.4]];
export const raroDe = tipo => (tipo === 'hierba' ? 'flor' : 'mithril');
// Esencia Abisal por jefe: mazmorra 1 (+1 en Desafio), banda 2. Solo en
// mazmorras de nivel ESENCIA_NV o mas (a Nv 60 las Catacumbas eran una
// fuente sin freno) y para quien pego o curo a ese jefe.
export const ESENCIA_NV = 40;
export const esenciaJefe = (banda, k) => (banda ? 2 : 1 + (k ? 1 : 0));
export const NODO_CADA_MS = 5 * 60000;
// Talar cualquier arbol del mundo abierto de ORIGINS (v379): el mismo arbol (celda de TALA.celda m) vuelve a dar
// madera a los NODO_CADA_MS; como mucho TALA.porDia talas al dia por personaje. TALA.dist: metros al tronco.
export const TALA = { celda: 4, porDia: 120, dist: 4.5 };
export const RECOLECTAR_MS = 1500;
export const ELIXIR_MS = 30 * 60000;
// Vaso de Chicha Morada del Duende (functions/mmo/vasos.js): bendicion que se gana
// jugando. Una sola activa y sin sumar tiempo. Mama Asiri vende pocos al dia por
// oro (15 presas de tu nivel, mas o menos): gasta oro sin ser obligatorio.
// La vida base es 4 %/s fuera de pelea; regen es lo que se nota dentro de ella.
export const VASO = { nombre: 'Vaso de Chicha Morada del Duende', ms: 20 * 60000, xp: 1.1, regen: 0.003, max: 20, compraDia: 3, cazaDia: 2, probCaza: 0.012, probJefe: 0.25 };
export const precioVaso = nv => 30 + 30 * Math.max(1, Math.min(60, nv | 0));
// Vetas y plantas de una zona: posiciones fijas segun su ancho.
export function nodosDe(mapaId) {
  const m = MAPAS[mapaId];
  if (!m || !m.zona || m.instancia || m.coliseo) return [];
  return [0.16, 0.36, 0.57, 0.8].map((k, i) => ({ i, x: Math.round(m.ancho * k + (i % 2 ? 40 : -40)), tipo: i % 2 ? 'mineral' : 'hierba' }));
}
export const RECETAS = [
  { id: 'pociones', nombre: 'Pociones ×3', icono: 'iconos/pw_pocion', dir: 'items/', pide: { hierba: 3 }, da: { pw: { pocion: 3 } }, desc: 'Tres pociones de vida' },
  { id: 'escudos', nombre: 'Escudos ×2', icono: 'iconos/pw_escudo', dir: 'items/', pide: { mineral: 4 }, da: { pw: { escudo: 2 } }, desc: 'Dos escudos de invulnerabilidad' },
  { id: 'fuego', nombre: 'Pólvora de fuego ×2', icono: 'iconos/pw_fuego', dir: 'items/', pide: { hierba: 2, mineral: 2 }, da: { pw: { fuego: 2 } }, desc: 'Dos golpes de fuego' },
  { id: 'refinar', nombre: 'Refinar cristal', icono: '../iconos/mat_cristal', pide: { mineral: 8 }, da: { mat: { cristal: 1 } }, desc: '8 minerales se funden en 1 Cristal Arcano' },
  { id: 'elixirF', nombre: 'Elixir de Fuerza', icono: '../iconos/com_fuerza', pide: { hierba: 6, cristal: 1 }, da: { elixir: 'elixirF' }, desc: '+10% de daño durante 30 min (persiste al morir)' },
  { id: 'elixirP', nombre: 'Elixir de Piel de Piedra', icono: '../iconos/com_piedra', pide: { mineral: 6, cristal: 1 }, da: { elixir: 'elixirP' }, desc: 'Recibes un 10% menos de daño durante 30 min' },
  { id: 'destilar', nombre: 'Destilar Flor de Luna', icono: '../iconos/mat_flor', pide: { hierba: 10, cristal: 1 }, da: { mat: { flor: 1 } }, desc: '10 hierbas y un cristal se destilan en 1 Flor de Luna', oculta: 1, pista: 'Muchas hierbas y un cristal, a la luz de la luna…' },
  { id: 'elixirX', nombre: 'Elixir de Sabiduría', icono: '../iconos/com_sabiduria', pide: { hierba: 4, mineral: 2, cristal: 1 }, da: { elixir: 'elixirX' }, desc: '+10% de experiencia por caza durante 30 min (persiste al morir)' },
  // Con lo que se pesca (PESCA).
  { id: 'frito', nombre: 'Pescado frito ×3', icono: '../iconos/com_frito', pide: { pescado: 3 }, da: { pw: { pocion: 3 } }, desc: 'Tres pociones de vida (como las de hierba)' },
  { id: 'ceviche', nombre: 'Ceviche del Duende', icono: '../iconos/com_ceviche', pide: { pescado: 5, hierba: 2 }, da: { elixir: 'ceviche' }, desc: '+10% de oro por caza durante 30 min (persiste al morir)' },
  // Recetas andinas (27-oct-2026): la chicha del lore tambien se prepara.
  { id: 'chichaE', nombre: 'Chicha Morada del Duende', icono: '../iconos/com_chicha', pide: { hierba: 5, flor: 1 }, da: { elixir: 'chichaE' }, desc: 'La bebida del Cántaro: +10% de oro y +5% de experiencia por caza durante 30 min (persiste al morir)', oculta: 1, pista: 'Hierbas con una flor que solo sale de noche…' },
  { id: 'vasoOlla', nombre: 'Olla de la casa', icono: '../iconos/com_chicha', pide: { hierba: 4, pescado: 2 }, da: { vasos: 1 }, desc: 'La receta de Mama Asiri: un vaso de chicha para tomar cuando quieras (+10% XP de caza y vida poco a poco, 20 min)', solo3d: 1 },
  { id: 'mazamorra', nombre: 'Mazamorra Morada', icono: '../iconos/com_mazamorra', pide: { hierba: 4, mineral: 2, pescado: 1 }, da: { pw: { pocion: 5, escudo: 1 } }, desc: 'Postre de maíz morado: 5 pociones y un escudo', oculta: 1, pista: 'Hierbas, piedra y un pescadito para el postre…' },
  // Con madera (v378, solo en ORIGINS: ahi se tala).
  { id: 'tablas', nombre: 'Escudos de tabla ×2', icono: 'iconos/pw_escudo', dir: 'items/', pide: { madera: 4 }, da: { pw: { escudo: 2 } }, desc: 'Dos escudos de invulnerabilidad, de tabla dura', solo3d: 1 },
  { id: 'brea', nombre: 'Brea de fuego ×3', icono: 'iconos/pw_fuego', dir: 'items/', pide: { madera: 3, mineral: 2 }, da: { pw: { fuego: 3 } }, desc: 'Tres golpes de fuego', solo3d: 1 },
  { id: 'fogata', nombre: 'Pescado a la brasa ×4', icono: '../iconos/com_fuego', pide: { madera: 2, pescado: 2 }, da: { pw: { pocion: 4 } }, desc: 'Cuatro pociones de vida, asadas en la fogata', solo3d: 1 },
  { id: 'carbon', nombre: 'Carbón arcano', icono: '../iconos/mat_cristal', pide: { madera: 6, mineral: 2 }, da: { mat: { cristal: 1 } }, desc: '6 maderas y 2 minerales se queman lento en 1 Cristal Arcano', solo3d: 1 },
  { id: 'sudado', nombre: 'Sudado Dorado', icono: '../iconos/com_sudado', pide: { pescado: 3, pez_dorado: 1 }, da: { elixir: 'sudado' }, desc: '+5% de daño y -5% de daño recibido durante 30 min (persiste al morir)', oculta: 1, pista: 'Algo con pescado y un pez que brilla…' },
];

// ── PESCA ──
// Un pesquero en el pueblo y uno en cada zona abierta. Lanzas el sedal y, a
// los pocos segundos (al azar), pica: hay que TIRAR a tiempo (2 s). Tirar
// antes de que pique lo asusta; moverse o recibir un golpe corta el sedal.
// Da Pescado (y a veces Pez Dorado o un cofre hundido con un poco de oro)
// para la Artesana. Hasta porDia capturas al dia. Nunca mTON.
export const PESCA = { min: 3000, max: 9000, ventana: 2000, porDia: 80, dorado: 0.05, cofre: 0.02, radio: 80, mascota: 1 / 250, mascotaSeguro: 300 };
// Una especie por pesquero: la primera captura de cada una da oro (ver la
// coleccion en Inventario > BESTIARIO) y completarlas, un logro.
export const ESPECIES = {
  pueblo: 'Carpa del Pueblo', noche: 'Trucha Nocturna', amanecer: 'Perca Roja', selva: 'Pez Esmeralda', tormenta: 'Anguila Eléctrica',
  desierto: 'Pez Arena', castillo: 'Lucio Real', cumbres: 'Salmón de las Cumbres', cavernas: 'Pez Ciego', abismo: 'Rape Abisal', acantilados: 'Pez Arcoíris',
};
export const premioEspecie = nv => 200 + 40 * nv;
export function pesqueroDe(mapaId) {
  if (mapaId === 'pueblo') return { x: 475, nv: 1 };   // entre el portal de las Colinas y el Guardia
  const m = MAPAS[mapaId];
  if (!m || !m.zona || m.instancia || m.coliseo || !m.nv) return null;
  return { x: Math.round(m.ancho * 0.28), nv: m.nv[0] };   // lejos del jefe de zona (62%)
}

// ── RUNAS (artesania de nivel alto) ──
// Mejoras PERMANENTES que graba la Artesana desde Nv 40: cada rango da +2%
// a su estadistica, hasta 5 rangos (+10%). Piden materiales de zonas altas,
// Esencia Abisal de las mazmorras y oro: una meta de semanas, sin azar y
// sin compra.
export const RUNA_NIVEL = 40, RUNA_MAX = 5, RUNA_PCT = 0.02;
export const RUNAS = {
  fuerza: { nombre: 'Runa de Fuerza', icono: '../iconos/runa_fuerza',  st: 'atk', desc: 'ataque',  pide: r => ({ mithril: 4 * r, esencia: 2 * r, cristal: r }) },
  piedra: { nombre: 'Runa de Piedra', icono: '../iconos/mat_runa', st: 'def', desc: 'defensa', pide: r => ({ mithril: 6 * r, esencia: 2 * r }) },
  vida:   { nombre: 'Runa de Vida',   icono: '../iconos/runa_vida',  st: 'hp',  desc: 'vida máxima', pide: r => ({ flor: 6 * r, esencia: 2 * r }) },
};
// Lo que cuesta subir una runa AL rango r (1..5).
export const costoRuna = (id, r) => ({ mat: RUNAS[id].pide(r), oro: 2500 * r * r });
export const bonoRunas = ru => ({ atk: RUNA_PCT * ((ru && ru.fuerza) || 0), def: RUNA_PCT * ((ru && ru.piedra) || 0), hp: RUNA_PCT * ((ru && ru.vida) || 0) });

// ── TEMPORADAS ──
// Eventos con fecha real: se encienden solos y dan motivo para volver esos
// dias. Premios del juego (oro, titulos) y nada mas. En cada uno los
// monstruos sueltan su objeto (los jefes, varios) y hay dos logros con
// titulo (data LOGROS: `campo` >= 50 y >= 200). Para uno nuevo basta
// añadirlo aqui y sus dos logros.
export const TEMPORADAS = [
  { id: 'noche2026', nombre: 'Noche de Duendes', ini: Date.UTC(2026, 9, 25), fin: Date.UTC(2026, 10, 3), hasta: '2 de noviembre',
    emoji: '🎃', deco: '🎃', cosas: 'calabazas', campo: 'calabazas', color: '#ff9a3c', titulos: ['Cazacalabazas', 'Rey de las Calabazas'], descuento: 0.25 },
  // Puente entre la Noche de Duendes y la Cosecha (semana del lanzamiento): las
  // t'anta wawas, el pan con forma de bebe que se hornea por Todos los Santos.
  // Contador propio (`tantas`) para no mezclarse con calabazas ni mazorcas.
  { id: 'tanta2026', nombre: "Semana de la T'anta Wawa", ini: Date.UTC(2026, 10, 3), fin: Date.UTC(2026, 10, 13), hasta: '12 de noviembre',
    emoji: '🍞', deco: '🍞', cosas: "t'anta wawas", campo: 'tantas', color: '#e0a96d', titulos: ['Panadero Duende', "Guardián de la T'anta Wawa"] },
  // Cosecha del Maiz Morado: el maiz de la chicha morada (el premio fisico).
  { id: 'cosecha2026', nombre: 'Cosecha del Maíz Morado', ini: Date.UTC(2026, 10, 13), fin: Date.UTC(2026, 11, 1), hasta: '30 de noviembre',
    emoji: '🌽', deco: '🌽', cosas: 'mazorcas', campo: 'mazorcas', color: '#a855f7', titulos: ['Cosechador', 'Señor del Maíz Morado'] },
  // Navidad como Adviento: empieza el 1 de diciembre (justo al acabar la Cosecha),
  // con la Nochebuena (dia 24, indice 23) como casilla estrella que paga doble.
  { id: 'navidad2026', nombre: 'Navidad Duende', ini: Date.UTC(2026, 11, 1), fin: Date.UTC(2027, 0, 7), hasta: '6 de enero',
    emoji: '🎁', deco: '🎄', cosas: 'regalos', campo: 'regalos', color: '#4ade80', titulos: ['Duende Navideño', 'Santa Duende'] },
  // Verano en Peru (enero): entre la Navidad y el Carnaval, pegado a la Navidad (sin dias vacios).
  { id: 'verano2027', nombre: 'Verano Duende', ini: Date.UTC(2027, 0, 7), fin: Date.UTC(2027, 0, 30), hasta: '29 de enero',
    emoji: '🐚', deco: '🏖️', cosas: 'conchas', campo: 'conchas', color: '#38bdf8', titulos: ['Bañista Duende', 'Rey de la Playa'] },
  { id: 'carnaval2027', nombre: 'Carnaval Duende', ini: Date.UTC(2027, 1, 4), fin: Date.UTC(2027, 1, 15), hasta: '14 de febrero',
    emoji: '🎭', deco: '🎭', cosas: 'máscaras', campo: 'mascaras', color: '#f472b6', titulos: ['Carnavalero', 'Rey Momo'] },
  // La Vendimia de Ica (marzo).
  { id: 'vendimia2027', nombre: 'Vendimia Duende', ini: Date.UTC(2027, 2, 4), fin: Date.UTC(2027, 2, 22), hasta: '21 de marzo',
    emoji: '🍇', deco: '🍇', cosas: 'uvas', campo: 'uvas', color: '#a78bfa', titulos: ['Pisador de Uvas', 'Señor de la Vendimia'] },
  // Semana Santa (Pascua: 28 de marzo de 2027), pegada a la Vendimia.
  { id: 'santa2027', nombre: 'Semana Santa Duende', ini: Date.UTC(2027, 2, 22), fin: Date.UTC(2027, 2, 29), hasta: '28 de marzo',
    emoji: '🌿', deco: '🕯️', cosas: 'palmas', campo: 'palmas', color: '#c4b5fd', titulos: ['Caminante', 'Guardián de las Palmas'] },
  // Las Liridas (lluvia de estrellas de abril).
  { id: 'estrellas2027', nombre: 'Lluvia de Estrellas', ini: Date.UTC(2027, 3, 15), fin: Date.UTC(2027, 4, 3), hasta: '2 de mayo',
    emoji: '🌠', deco: '✨', cosas: 'estrellas fugaces', campo: 'estrellas', color: '#fde047', titulos: ['Cazaestrellas', 'Guardián del Cielo'] },
  // Mayo: cometas en el viento (Festival del Viento).
  { id: 'viento2027', nombre: 'Festival del Viento', ini: Date.UTC(2027, 4, 14), fin: Date.UTC(2027, 4, 29), hasta: '28 de mayo',
    emoji: '🪁', deco: '🪁', cosas: 'cometas', campo: 'cometas', color: '#22d3ee', titulos: ['Cometero', 'Señor de los Vientos'] },
  // Inti Raymi (24 de junio, Cusco).
  { id: 'inti2027', nombre: 'Fiesta del Sol', ini: Date.UTC(2027, 5, 12), fin: Date.UTC(2027, 5, 28), hasta: '27 de junio',
    emoji: '☀️', deco: '🌞', cosas: 'soles de oro', campo: 'soles', color: '#f59e0b', titulos: ['Hijo del Sol', 'Señor del Inti'] },
  // Fiestas Patrias (28 de julio).
  { id: 'patrias2027', nombre: 'Fiestas Patrias Duende', ini: Date.UTC(2027, 6, 20), fin: Date.UTC(2027, 7, 1), hasta: '31 de julio',
    emoji: '🎆', deco: '🎆', cosas: 'fuegos artificiales', campo: 'fuegos', color: '#ef4444', titulos: ['Patriota Duende', 'Gran Mariscal'] },
  // Agosto, mes de la Pachamama (ofrendas a la tierra).
  { id: 'pachamama2027', nombre: 'Ofrenda a la Pachamama', ini: Date.UTC(2027, 7, 6), fin: Date.UTC(2027, 7, 22), hasta: '21 de agosto',
    emoji: '🌱', deco: '🌾', cosas: 'semillas', campo: 'semillas', color: '#84cc16', titulos: ['Sembrador', 'Guardián de la Pachamama'] },
  // Primavera (23 de septiembre en el sur).
  { id: 'primavera2027', nombre: 'Primavera Duende', ini: Date.UTC(2027, 8, 23), fin: Date.UTC(2027, 9, 8), hasta: '7 de octubre',
    emoji: '🌸', deco: '🌸', cosas: 'flores', campo: 'flores', color: '#f9a8d4', titulos: ['Jardinero', 'Rey de la Primavera'] },
  // Las de cada año vuelven con su mismo contador y sus mismos titulos
  // (como los eventos anuales de WoW): quien no los saco, otra oportunidad.
  { id: 'noche2027', nombre: 'Noche de Duendes', ini: Date.UTC(2027, 9, 25), fin: Date.UTC(2027, 10, 3), hasta: '2 de noviembre',
    emoji: '🎃', deco: '🎃', cosas: 'calabazas', campo: 'calabazas', color: '#ff9a3c', titulos: ['Cazacalabazas', 'Rey de las Calabazas'], descuento: 0.25 },
  { id: 'tanta2027', nombre: "Semana de la T'anta Wawa", ini: Date.UTC(2027, 10, 3), fin: Date.UTC(2027, 10, 13), hasta: '12 de noviembre',
    emoji: '🍞', deco: '🍞', cosas: "t'anta wawas", campo: 'tantas', color: '#e0a96d', titulos: ['Panadero Duende', "Guardián de la T'anta Wawa"] },
  { id: 'cosecha2027', nombre: 'Cosecha del Maíz Morado', ini: Date.UTC(2027, 10, 13), fin: Date.UTC(2027, 11, 1), hasta: '30 de noviembre',
    emoji: '🌽', deco: '🌽', cosas: 'mazorcas', campo: 'mazorcas', color: '#a855f7', titulos: ['Cosechador', 'Señor del Maíz Morado'] },
  { id: 'navidad2027', nombre: 'Navidad Duende', ini: Date.UTC(2027, 11, 1), fin: Date.UTC(2028, 0, 7), hasta: '6 de enero',
    emoji: '🎁', deco: '🎄', cosas: 'regalos', campo: 'regalos', color: '#4ade80', titulos: ['Duende Navideño', 'Santa Duende'] },
];
// Las fechas de arriba son dias de Lima: empiezan y acaban a las 00:00 de Peru (05:00 UTC).
for (const t of TEMPORADAS) { t.ini -= DIA_DESFASE_MS; t.fin -= DIA_DESFASE_MS; }
// ── TIENDA DE LA FIESTA ── (world.js tiendaTemp; puesto de la Abuela en ORIGINS)
// El objeto del evento es su UNICA moneda (nunca oro, Stars ni $DUENDE).
// Gastado = c[campo + 'G']; los logros siguen contando el total c[campo].
// Titulo y color de nombre: una vez (c.tempComprado) y valen para siempre;
// el mismo evento de otro año comparte los suyos. Pociones: sin fin; saco: 5 por día.
const TIENDA_TEMP_NOM = {   // campo: [titulo exclusivo, color de nombre]
  calabazas: ['Señor de la Noche Duende', 'Naranja Calabaza'], tantas: ['Hornero de Todos los Santos', 'Dorado de Horno'],
  mazorcas: ['Guardián de la Chicha', 'Morado Maíz'], regalos: ['Duende de la Chocolatada', 'Verde Navidad'],
  conchas: ['Tablista Duende', 'Azul Mar'], mascaras: ['Alma del Carnaval', 'Rosa Carnaval'], uvas: ['Catador de Ica', 'Vino de Ica'],
  estrellas: ['Viajero de las Estrellas', 'Polvo de Estrella'], cometas: ['Dueño del Viento', 'Celeste Viento'],
  soles: ['Guardián del Inti Raymi', 'Oro del Inti'], fuegos: ['Corazón Rojo y Blanco', 'Rojo Patrio'],
  palmas: ['Alfombra de Flores', 'Violeta Procesión'],
  semillas: ['Hijo de la Pachamama', 'Verde Chacra'], flores: ['Flor de Amancae', 'Rosa Primavera'],
};
for (const t of TEMPORADAS) {
  const [tit, col] = TIENDA_TEMP_NOM[t.campo] || ['Héroe de ' + t.nombre, 'Color de ' + t.nombre];
  const tid = 'tt_' + t.campo, cid = 'tp_' + t.campo;
  if (!LOGROS.some(L => L.id === tid)) LOGROS.push({ id: tid, titulo: tit, desc: `Canjéalo en la tienda de ${t.nombre} (120 ${t.cosas})`, oro: 0, tienda: true, cond: c => (c.tempComprado || []).includes(tid) });
  if (!TINTES[cid]) TINTES[cid] = { nombre: col, color: t.color, nv: 1, precio: 0, temp: true };
  t.tienda = [
    { id: tid, nombre: `Título «${tit}»`, emoji: '🏷️', costo: 120, una: true, premio: { titulo: tid } },
    { id: cid, nombre: `Color de nombre «${col}»`, emoji: '🎨', costo: 80, una: true, premio: { tinte: cid } },
    { id: 'pociones', nombre: '5 pociones y 2 escudos', emoji: '🧪', ico: 'pw_pocion', costo: 15, premio: { pw: { pocion: 5, escudo: 2 } } },
    // v498: más para canjear cada día (topes por día de Lima en c.ttDia; servidor world.js tiendaTemp).
    { id: 'farol', nombre: 'Farol de la fiesta', emoji: '🏮', ico: 'fi_farol', costo: 25, dia: 1, premio: { xpFiesta: 0.10 } },
    { id: 'sabio', nombre: 'Pergamino del sabio', emoji: '📜', ico: 'fi_pergamino', costo: 30, dia: 1, premio: { descanso: 0.30 } },
    { id: 'cofre', nombre: 'Cofre de materiales', emoji: '🧰', ico: 'tienda_cofre', costo: 20, dia: 3, premio: { mat: { madera: 12, mineral: 12, hierba: 8, cristal: 2 } } },
    { id: 'saco', nombre: 'Saco de oro (50 × tu nivel)', emoji: '💰', ico: 'tienda_saco', costo: 10, dia: 5, premio: { oroNivel: 50 } },
  ];
  t.tienda[0].ico = 'fi_titulo';
  t.ico = 'fi_' + t.campo;   // v498: icono pintado de la moneda de la fiesta (assets/items/iconos/fi_<campo>.png)
}
// Recuerdos de las fiestas del Peru (calendario.js): titulo que solo sueltan sus enemigos tematicos.
for (const f of FIESTAS) if (f.recuerdo) LOGROS.push({ id: 'rec_' + f.id, titulo: f.recuerdo, desc: `Recuerdo de ${f.nombre}: lo sueltan muy rara vez sus enemigos de fiesta (0,4 %) y su élite (2,5 %)`, oro: 0, tienda: true, cond: c => !!(c.recu && c.recu[f.id]) });
export const temporadaDe = (t = Date.now()) => TEMPORADAS.find(x => t >= x.ini && t < x.fin) || null;
export const temporadaActiva = (t = Date.now()) => !!temporadaDe(t);
export const TEMP_PROB = 0.2, TEMP_JEFE = 5;
// Meta comunitaria «Entre todos»: objetos de la temporada sumados por todo el
// servidor. Al cruzar cada umbral, una Hora Feliz extra de 1 h para todos.
export const TEMP_META = [3000, 12000, 30000];
// Calendario de la fiesta: una tarea por dia (ciclo de 7, dia d usa TEMP_DIAS[d % 7]).
// Los dias pasados siguen abiertos (puesta al dia); los futuros no se adelantan.
// Cada dia cumplido paga premioDiaFiesta (base TEMP_DIA_PREMIO) del objeto de la fiesta (tareas.js progresoFiesta).
// tipo = el de progresoTarea; 'obj' = objeto de la fiesta conseguido de monstruos.
export const TEMP_DIAS = [
  { tipo: 'caza', n: 15, txt: 'Caza 15 monstruos de tu nivel' },
  { tipo: 'obj', n: 10, txt: 'Consigue 10 objetos de la fiesta' },
  { tipo: 'gesto', n: 2, txt: 'Haz 2 gestos (saluda o baila)' },
  { tipo: 'recoger', n: 6, txt: 'Recoge 6 materiales' },
  { tipo: 'pescar', n: 3, txt: 'Pesca 3 veces' },
  { tipo: 'mazmorra', n: 1, txt: 'Completa una mazmorra o la cueva' },
  { tipo: 'invasion', n: 1, txt: 'Defiende una invasión' },
];
export const TEMP_DIA_PREMIO = 10;
// Premio del dia d (0 = primer dia): +2 por cada semana de fiesta; en Navidad la
// Nochebuena (d 23 con ini 1 dic) paga doble. Solo la moneda del evento.
export function premioDiaFiesta(tp, d) { let p = TEMP_DIA_PREMIO + 2 * Math.floor(d / 7); if (tp && /^navidad/.test(tp.id) && d === 23) p *= 2; return p; }
export const esNochebuena = (tp, d) => !!(tp && /^navidad/.test(tp.id) && d === 23);
export const diaFiesta = (tp, t = Date.now()) => Math.floor((t - tp.ini) / 86400000);
export const diasFiesta = tp => Math.ceil((tp.fin - tp.ini) / 86400000);

// ── PREMIO FISICO: CHICHA MORADA (functions/mmo/chicha.js) ──
// niveles: puntos para cada litro (dos premios por jugador como mucho).
// antes: los niveles de antes del 4-nov-2026; un reclamo viejo de antes[i] vale como niveles[i] (nunca se paga dos veces).
// porDia: tope diario de puntos (25.000 = unas seis semanas de juego, frena bots).
// whatsapp: el número de la chicha para coordinar el envío (wa.me); whatsappVer, el mismo para leerlo.
// mesMax: litros al mes para todo el juego (el dueño lo cambia aqui).
// nv60: al llegar a nivel 60 (una vez por personaje) se reclaman 2 litros (25-oct-2026, decision del dueño).
// mesMax60: premios de Nv 60 al mes (aparte de mesMax); los de más quedan EN COLA para el primer mes con cupo, no se pierden.
// dias60 / min60: días jugados (c.login.total) y minutos de juego activo (c.tjs / 60) para reclamar el de Nv 60 (frena granjas).
export const CHICHA = { niveles: [25000, 100000], antes: [10000, 50000], porDia: 600, nvPuntos: 10, nvReclamo: 15, mesMax: 4, nv60: 60, litros60: 2, mesMax60: 5, dias60: 14, min60: 1800, whatsapp: '51916778731', whatsappVer: '+51 916 778 731' };
// Enlace al WhatsApp de la chicha con el mensaje ya escrito: el código de reclamo y el nombre de duende.
export const waChicha = (id, nombre, litros) => 'https://wa.me/' + CHICHA.whatsapp + '?text=' + encodeURIComponent('Hola, soy ' + nombre + ' en Duende Quest. Reclamé ' + (litros > 1 ? 'mis ' + litros + ' litros' : 'mi litro') + ' de chicha morada. Mi código de reclamo es #' + id + '. ¿Coordinamos el envío?');

// '2026-12' -> 'diciembre de 2026' (mes de entrega de la chicha, para leerlo).
const MESES_ES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const mesChicha = m => { const n = MESES_ES[+String(m || '').slice(5, 7) - 1]; return n ? n + ' de ' + String(m).slice(0, 4) : ''; };

// ── BESTIARIO ──
// Cuantos de cada monstruo has cazado. Cada tipo tiene 3 hitos con premio
// de oro: decenas de colecciones a largo plazo, por todas las zonas.
export const BESTIARIO_HITOS = [25, 100, 300];
export const premioBestiario = (nivelMonstruo, i) => Math.round((60 + nivelMonstruo * 25) * [1, 3, 8][i]);

// ── INVITA A UN AMIGO ──
export const AMIGO_NIVEL = 10;      // el premio llega cuando el amigo llega aqui
export const AMIGOS_MAX = 20;       // amigos con premio por personaje
export const premioAmigo = nivel => ({ oro: 1500 + 150 * nivel });
// Kit «Compañero» (una vez por personaje, al llegar con un enlace): solo oro y
// pociones, nunca mTON ni $DUENDE. Y +25% de XP de caza en grupo con quien te
// invito mientras seas de nivel menor que AMIGO_NIVEL; a AMIGO_HITO, un empujon.
export const KIT_COMP = { oro: 300, pociones: 5 };
export const AMIGO_BONO_XP = 0.25;
export const AMIGO_HITO = 5;
export const INVITADOS_MAX = 20;    // invitados que se ven en «Mis invitados»

// ── HERMANDADES ──
export const HERM_COSTO = 5000;   // oro para fundar una
// Color del nombre de la hermandad bajo cada miembro (lo elige el lider).
export const HERM_COLORES = ['#4ade80', '#60a5fa', '#f472b6', '#facc15', '#f97316', '#a78bfa', '#f87171', '#2dd4bf'];
export const HERM_NIVEL = 10;
export const HERM_MAX = 50;
// Gesta semanal: toda la hermandad suma puntos (1 por monstruo, 10 por
// jefe, 25 por mazmorra completada) y cada nivel alcanzado (Bronce, Plata,
// Oro) da oro a quien aporto al menos GESTA_MIN puntos esa semana. Se
// reinicia el lunes (UTC). Solo oro y un logro.
export const GESTA_UMBRALES = [500, 1500, 4000];
export const GESTA_NOMBRES = ['Bronce', 'Plata', 'Oro'];
export const GESTA_PUNTOS = { caza: 1, jefe: 10, mazmorra: 25, pesca: 1, asalto: 15 };   // v512: defender una base (la tuya o la de un compañero)
export const GESTA_MIN = 20;
export const GESTA_ANTIG_MS = 24 * 3600000;   // un dia en la hermandad para cobrar
export const premioGesta = (i, nivel) => ({ oro: [100, 250, 500][i] * Math.max(1, nivel) });

// ── MAZMORRAS ──
// Instancias privadas: cada grupo (o cada jugador solo) entra a su propia
// copia. El nivel de la mazmorra se ajusta al del grupo dentro de su tramo y
// la vida de los monstruos al numero de jugadores, asi se pueden hacer solo
// o con amigos. Grupos de monstruos ("packs") agresivos y 3 jefes; cada jefe
// abre la barrera que guarda. Dan experiencia, oro y equipo (nunca mTON).
export const MAZMORRAS = {
  madriguera: {
    nombre: 'Madriguera Goblin', mapa: 'madriguera', nv: [6, 16], icono: '../iconos/maz_madriguera', sinDesafio: true,
    desc: 'La primera mazmorra: los goblins del bosque esconden aquí lo que roban. Ideal para aprender a esquivar las zonas del suelo.',
    packs: [
      { x: 520, k: ['goblin_normal', 'goblin_normal'] }, { x: 900, k: ['goblin_peasant', 'goblin_normal'] }, { x: 1250, k: ['goblin_assassin', 'goblin_peasant', 'goblin_normal'] },
      { x: 2050, k: ['goblin_guard', 'hechicero'] }, { x: 2400, k: ['goblin_peasant', 'goblin_assassin', 'goblin_peasant'] },
      { x: 3250, k: ['goblin_guard', 'goblin_guard'] }, { x: 3550, k: ['hechicero', 'goblin_guard', 'goblin_assassin'] },
    ],
    jefes: [{ k: 'mz_hongo', x: 1620, muro: 1820 }, { k: 'mz_rana', x: 2800, muro: 3000 }, { k: 'mz_cabecilla', x: 3950, muro: 4200, final: true }],
  },
  catacumbas: {
    nombre: 'Catacumbas del Duende', mapa: 'catacumbas', nv: [10, 30], icono: '../iconos/maz_catacumbas',
    desc: 'Bajo el pueblo duerme un ejército de huesos. Tres guardianes custodian la cripta.',
    packs: [
      { x: 520, k: ['esqueleto', 'esqueleto'] }, { x: 900, k: ['fantasma', 'esqueleto'] }, { x: 1250, k: ['goblin_assassin', 'esqueleto', 'fantasma'] },
      { x: 2050, k: ['esqueleto', 'hechicero'] }, { x: 2400, k: ['fantasma', 'fantasma', 'esqueleto'] },
      { x: 3250, k: ['goblin_assassin', 'goblin_assassin'] }, { x: 3550, k: ['esqueleto', 'hechicero', 'esqueleto'] },
    ],
    jefes: [{ k: 'mz_guardian', x: 1620, muro: 1820 }, { k: 'mz_bruja', x: 2800, muro: 3000 }, { k: 'mz_senor', x: 3950, muro: 4200, final: true }],
  },
  fortaleza: {
    nombre: 'Fortaleza Goblin', mapa: 'fortaleza', nv: [20, 40], icono: '../iconos/maz_fortaleza',
    desc: 'El Rey Goblin guarda aquí todo lo que robó al pueblo. Sus capitanes no lo sueltan sin pelear.',
    packs: [
      { x: 520, k: ['goblin_guard', 'goblin_guard'] }, { x: 900, k: ['goblin_centurion', 'goblin_mage'] }, { x: 1250, k: ['goblin_knight', 'goblin_guard', 'goblin_mage'] },
      { x: 2050, k: ['goblin_battlelord', 'goblin_centurion'] }, { x: 2400, k: ['ghoul_ardiente', 'goblin_mage', 'ghoul_ardiente'] },
      { x: 3250, k: ['goblin_samurai', 'goblin_samurai'] }, { x: 3550, k: ['goblin_battlelord', 'goblin_mage', 'goblin_knight'] },
    ],
    jefes: [{ k: 'mz_capataz', x: 1620, muro: 1820 }, { k: 'mz_chaman', x: 2800, muro: 3000 }, { k: 'mz_rey_goblin', x: 3950, muro: 4200, final: true }],
  },
  templo: {
    nombre: 'Templo Hundido', mapa: 'templo', nv: [30, 48], icono: '../iconos/maz_templo',
    desc: 'Un templo tragado por el mar. Algo enorme se mueve entre sus columnas.',
    packs: [
      { x: 520, k: ['cangrejo', 'cangrejo'] }, { x: 900, k: ['pez', 'pez_dardo', 'pez'] }, { x: 1250, k: ['pulpo', 'cosa'] },
      { x: 2050, k: ['baba', 'espectro'] }, { x: 2400, k: ['saltador', 'saltador', 'pulpo'] },
      { x: 3250, k: ['pez_grande', 'espectro'] }, { x: 3550, k: ['cosa', 'baba', 'pulpo'] },
    ],
    jefes: [{ k: 'mz_cangrejo', x: 1620, muro: 1820 }, { k: 'mz_sirena', x: 2800, muro: 3000 }, { k: 'mz_kraken', x: 3950, muro: 4200, final: true }],
  },
  nido: {
    nombre: 'Nido de la Reina Araña', mapa: 'nido', nv: [40, 58], icono: '../iconos/maz_nido',
    desc: 'Bajo los picos, una red de túneles de seda. Algo de tres cabezas guarda la salida.',
    packs: [
      { x: 520, k: ['arana', 'arana'] }, { x: 900, k: ['murcielago', 'esqueleto_capa'] }, { x: 1250, k: ['arana', 'hellgato', 'arana'] },
      { x: 2050, k: ['esqueleto_capa', 'esqueleto_capa'] }, { x: 2400, k: ['murcielago', 'arana', 'murcielago'] },
      { x: 3250, k: ['hellgato', 'hellgato'] }, { x: 3550, k: ['esqueleto_capa', 'arana', 'hellgato'] },
    ],
    jefes: [{ k: 'mz_reina', x: 1620, muro: 1820 }, { k: 'mz_liche', x: 2800, muro: 3000 }, { k: 'mz_cancerbero', x: 3950, muro: 4200, final: true }],
  },
  ciudadela: {
    nombre: 'Ciudadela del Dragón', mapa: 'ciudadela', nv: [45, 60], icono: '../iconos/maz_ciudadela',
    desc: 'La fortaleza del Dragón Carmesí. Solo los duendes más fuertes vuelven a contarlo.',
    packs: [
      { x: 520, k: ['guardia_real', 'guardia_real'] }, { x: 900, k: ['caballero_negro', 'hechicero_corte'] }, { x: 1250, k: ['paladin_goblin', 'guardia_real', 'hechicero_corte'] },
      { x: 2050, k: ['aguila', 'aguila'] }, { x: 2400, k: ['caballero_negro', 'paladin_goblin', 'hechicero_corte'] },
      { x: 3250, k: ['hellgato', 'hellgato'] }, { x: 3550, k: ['paladin_goblin', 'caballero_negro', 'aguila'] },
    ],
    jefes: [{ k: 'mz_caballero', x: 1620, muro: 1820 }, { k: 'mz_archimago', x: 2800, muro: 3000 }, { k: 'mz_dragon', x: 3950, muro: 4200, final: true }],
  },
  // BANDA (como las de WoW): Nv 60, de 1 a 10 jugadores (un grupo se
  // convierte en banda para pasar de 5). Cuatro jefes con mecanicas que se
  // hacen en equipo; su botin (nivel 64-66, epico) se cobra UNA vez por
  // semana y jefe; el Titan, vencido en 3 semanas distintas, da su montura.
  // Sin Desafios. Nunca mTON.
  santuario: {
    nombre: 'Santuario del Titán', mapa: 'santuario', nv: [60, 60], banda: true, icono: '../iconos/maz_santuario',
    dif: { vida: 1.5, atk: 1.2 },
    desc: 'BANDA de 1 a 10 jugadores. Bajo el Coliseo despierta el Titán que corrompió al Gran Duende. Su botín se cobra una vez por semana.',
    packs: [
      { x: 520, k: ['caballero_negro', 'caballero_negro'] }, { x: 900, k: ['paladin_goblin', 'hechicero_corte', 'paladin_goblin'] },
      { x: 2050, k: ['baba', 'baba'] }, { x: 2400, k: ['espectro', 'fantasma_halo', 'espectro'] },
      { x: 3450, k: ['fantasma_halo', 'fantasma_halo'] }, { x: 3800, k: ['aguila', 'paladin_goblin', 'aguila'] },
      { x: 4800, k: ['paladin_goblin', 'caballero_negro', 'hechicero_corte'] },
    ],
    jefes: [{ k: 'mz_coloso_ab', x: 1620, muro: 1820 }, { k: 'mz_madre_baba', x: 2900, muro: 3100 }, { k: 'mz_serafin', x: 4250, muro: 4450 }, { k: 'mz_titan', x: 5300, muro: 5560, final: true }],
  },
};
export const BANDA_MAX = 10;     // jugadores en una banda (un grupo normal: 5)
export const BANDA_MONTURA = 3;  // semanas venciendo al Titan para su montura
export const botinBandaNv = final => NIVEL_FIN + (final ? 6 : 4);
// Escala por jugadores dentro (n): la vida crece con cada uno, el daño poco.
// Medido con tools/sim_mazmorra.mjs: solo, cada jefe dura ~30 s; en grupo
// la vida crece mas que el daño del grupo (uno suele curar) y el combate
// dura ~45-50 s, con tiempo para que sus mecanicas importen.
export const escalaMazmorra = n => ({ vidaPack: 2.2 * (1 + 0.8 * (n - 1)), vidaJefe: 26 * (1 + 1.5 * (n - 1)), atkPack: 1, atkJefe: 1.15 + 0.1 * (n - 1) });
// Primera vez de cada dia que completas una mazmorra: premio extra.
export const premioMazmorraDia = nivel => ({ xp: Math.round(xpParaSubir(nivel) * 0.5), oro: 150 * nivel });
// Desafios (final de juego, Nv 60): cualquier mazmorra a Nv 60 con los
// monstruos mas duros en cada paso. Vencer el +k abre el +k+1. Premio: oro y
// un objeto de nivel 60+k (se equipa a Nv 60). Nunca mTON.
export const DESAFIO_MAX = 30;
export const multDesafio = k => ({ vida: 1 + 0.2 * k, atk: 1 + 0.1 * k });
export const premioDesafio = k => ({ oro: 500 * (k + 4), nvItem: 60 + Math.min(k, DESAFIO_MAX), rMin: k >= 10 ? 2 : 1 });
// Afijos semanales de los Desafios (como las M+ de WoW): cambian cada lunes
// UTC y son los mismos para todos. El primario (Fortificado o Tiranico) desde
// el +2 y el secundario desde el +5. Se fijan al abrir la instancia.
export const AFIJOS = {
  fortificado: { nombre: 'Fortificado', emoji: '🛡️', desde: 2, desc: 'Los monstruos que no son jefes tienen +25% de vida y +15% de daño.' },
  tiranico:    { nombre: 'Tiránico',    emoji: '👑', desde: 2, desc: 'Los jefes tienen +25% de vida y +15% de daño.' },
  furioso:     { nombre: 'Furioso',     emoji: '😡', desde: 5, desc: 'Los monstruos que no son jefes se enfurecen bajo el 30% de vida (+50% de daño): remátalos rápido.' },
  volcanico:   { nombre: 'Volcánico',   emoji: '🌋', desde: 5, desc: 'En combate brotan llamas bajo los pies de cada uno cada pocos segundos: sal de la marca o salta.' },
  sanguinario: { nombre: 'Sanguinario', emoji: '🩸', desde: 5, desc: 'Al morir, un monstruo cura un 20% de su vida a los de su pack que sigan vivos: mátenlos a la vez.' },
};
const AF_PRIM = ['fortificado', 'tiranico'], AF_SEC = ['furioso', 'volcanico', 'sanguinario'];
export function afijosSemana(sem = semanaUTC()) {
  const n = Math.round(Date.parse(sem + 'T00:00:00Z') / (7 * 86400000));
  return [AF_PRIM[n % 2], AF_SEC[n % 3]];
}
export const afijosDe = (k, sem) => (k ? afijosSemana(sem).filter(a => k >= AFIJOS[a].desde) : []);
export const multAfijos = (af = []) => {
  const f = af.includes('fortificado'), t = af.includes('tiranico');
  return { vidaPack: f ? 1.25 : 1, atkPack: f ? 1.15 : 1, vidaJefe: t ? 1.25 : 1, atkJefe: t ? 1.15 : 1 };
};
// Ranking semanal de Desafios: el mejor +k vencido en la semana (con sus
// afijos). Premia al top 3 cada lunes, solo desde el +5 para que no se gane
// con un +1. Solo oro y un titulo.
export const DES_SEM_MIN = 5;
// Boveda semanal (como la Gran Camara de WoW): las mazmorras completadas en
// la semana (lunes a domingo UTC) abren 1, 2 o 3 objetos y el lunes eliges
// UNO. Nivel del objeto: el tuyo o, si venciste Desafios, 60 + tu mejor +k
// de la semana (epico desde el +5). Sin compra ni mTON.
export const BOVEDA_UMBRALES = [1, 4, 8];
export const opcionesBoveda = n => BOVEDA_UMBRALES.filter(u => n >= u).length;
export const premioDesSem = i => [20000, 10000, 5000][i] || 0;
export const nivelMazmorra = (mz, nivelGrupo) => Math.max(mz.nv[0], Math.min(mz.nv[1], nivelGrupo));

export function zonaDe(tipoMonstruo) {
  for (const id in MAPAS) if (MAPAS[id].monstruos && (MAPAS[id].monstruos.includes(tipoMonstruo) || MAPAS[id].jefe === tipoMonstruo)) return id;
  return null;
}

// ── MAPAS ──
// plataformas: [x, y, ancho] (y = cara superior). portales: x del centro.
export const MAPAS = {
  pueblo: {
    nombre: 'Pueblo Duende', fondo: 'amanecer2', ancho: 3300, zona: false,
    paleta: { cielo: ['#1a0b2e', '#3a1a3a'], suelo: '#1c1426', linea: '#ffd84a' },
    plataformas: [[420, 300, 160], [1215, 300, 110], [860, 240, 180]],   // la del medio, sin cruzar el portal del Coliseo
    portales: [
      { x: 90,   a: 'noche',     ax: 150,  etiqueta: 'Bosque Nocturno', nv: '1-6' },
      { x: 330,  a: 'amanecer',  ax: 150,  etiqueta: 'Colinas Rojas', nv: '6-12' },
      { x: 1560, a: 'selva',     ax: 150,  etiqueta: 'Selva Esmeralda', nv: '12-18' },
      { x: 1800, a: 'tormenta',  ax: 150,  etiqueta: 'Picos Tormenta', nv: '18-24' },
      { x: 2040, a: 'desierto',  ax: 150,  etiqueta: 'Desierto Dorado', nv: '24-32' },
      { x: 2280, a: 'castillo',  ax: 150,  etiqueta: 'Castillo del Rey', nv: '32-40' },
      { x: 2520, a: 'cumbres',   ax: 150,  etiqueta: 'Cumbres del Ocaso', nv: '40-45' },
      { x: 2760, a: 'cavernas',  ax: 150,  etiqueta: 'Cavernas Abisales', nv: '45-50' },
      { x: 3000, a: 'abismo',    ax: 150,  etiqueta: 'Abismo Marino', nv: '50-55' },
      { x: 3240, a: 'acantilados', ax: 150, etiqueta: 'Acantilados Mágicos', nv: '55-60' },
      { x: 1400, a: 'coliseo',   ax: 300,  etiqueta: 'Coliseo', nv: 'Jefe mundial' },
      { x: 795,  buscador: 1,             etiqueta: 'Mazmorras', nv: 'Solo o en grupo' },
    ],
    npcs: [
      { id: 'mercader', nombre: 'Mercader Grumo', hoja: 'goblin_peasant', x: 950, tipo: 'tienda' },
      { id: 'guia', nombre: 'Guardia Tito', hoja: 'goblin_guard', x: 640, tipo: 'guia' },
      { id: 'sabio', nombre: 'Sabio Hechicero', hoja: 'hechicero', x: 1180, tipo: 'ranking' },
      { id: 'artesana', nombre: 'Artesana Lila', hoja: 'goblin_mage', x: 1680, tipo: 'artesania' },
    ],
    spawn: 720,
  },
  noche: {
    nombre: 'Bosque Nocturno', fondo: 'noche', ancho: 2600, zona: true, nv: [1, 6],
    paleta: { cielo: ['#010015', '#050520'], suelo: '#0a1a0f', linea: '#00ff88' },
    plataformas: [[500, 300, 200], [900, 240, 160], [1400, 290, 220], [1900, 250, 180]],
    portales: [{ x: 60, a: 'pueblo', ax: 150, etiqueta: 'Pueblo Duende' }, { x: 2540, a: 'amanecer', ax: 150, etiqueta: 'Colinas Rojas', nv: '6-12' }],
    monstruos: ['goblin_normal', 'esqueleto', 'goblin_assassin', 'fantasma', 'hechicero'], max: 12,
    // Guarida al fondo, pasados los hechiceros: en el medio (x 1612) cazaba
    // a los novatos de las misiones 2 y 3 (medido: 75-94 muertes en 40 min).
    jefe: 'jefe_sabueso', jefeX: 2330,
  },
  amanecer: {
    nombre: 'Colinas Rojas', fondo: 'amanecer', ancho: 2600, zona: true, nv: [6, 12],
    paleta: { cielo: ['#150005', '#2a0510'], suelo: '#1a0a0a', linea: '#ff6444' },
    plataformas: [[450, 290, 200], [1000, 250, 220], [1600, 300, 200], [2050, 240, 160]],
    portales: [{ x: 60, a: 'noche', ax: 2450, etiqueta: 'Bosque Nocturno', nv: '1-6' }, { x: 2540, a: 'selva', ax: 150, etiqueta: 'Selva Esmeralda', nv: '12-18' }],
    monstruos: ['goblin_peasant', 'goblin_guard', 'pajaro', 'goblin_knight'], max: 12,
    jefe: 'jefe_caballero',
  },
  selva: {
    nombre: 'Selva Esmeralda', fondo: 'selva', ancho: 2600, zona: true, nv: [12, 18],
    paleta: { cielo: ['#001512', '#03251c'], suelo: '#06140f', linea: '#00ffcc' },
    plataformas: [[550, 280, 240], [1150, 230, 200], [1700, 290, 220], [2150, 250, 180]],
    portales: [{ x: 60, a: 'amanecer', ax: 2450, etiqueta: 'Colinas Rojas', nv: '6-12' }, { x: 2540, a: 'tormenta', ax: 150, etiqueta: 'Picos Tormenta', nv: '18-24' }],
    monstruos: ['hongo', 'rana', 'goblin_centurion', 'goblin_battlelord', 'escudero'], max: 12,
    jefe: 'jefe_senor',
  },
  tormenta: {
    nombre: 'Picos Tormenta', fondo: 'tormenta', ancho: 2600, zona: true, nv: [18, 24],
    paleta: { cielo: ['#0a0a18', '#1c1430'], suelo: '#120a1f', linea: '#c084fc' },
    plataformas: [[480, 300, 180], [950, 240, 200], [1500, 280, 240], [2050, 230, 200]],
    portales: [{ x: 60, a: 'selva', ax: 2450, etiqueta: 'Selva Esmeralda', nv: '12-18' }, { x: 2540, a: 'desierto', ax: 150, etiqueta: 'Desierto Dorado', nv: '24-32' }],
    monstruos: ['goblin_mage', 'esqueleto_arcano', 'ghoul_ardiente', 'chaman_goblin'], max: 12,
    jefe: 'jefe_ghoul',
  },
  desierto: {
    nombre: 'Desierto Dorado', fondo: 'desierto', ancho: 2600, zona: true, nv: [24, 32],
    paleta: { cielo: ['#181000', '#2e2004'], suelo: '#1a140a', linea: '#ffe600' },
    plataformas: [[520, 290, 220], [1100, 240, 200], [1650, 300, 200], [2150, 250, 200]],
    portales: [{ x: 60, a: 'tormenta', ax: 2450, etiqueta: 'Picos Tormenta', nv: '18-24' }, { x: 2540, a: 'castillo', ax: 150, etiqueta: 'Castillo del Rey', nv: '32-40' }],
    monstruos: ['goblin_samurai', 'lagarto', 'serpiente', 'conejo', 'goblin_bomba'], max: 12,
    jefe: 'jefe_angel',
  },
  // Final de juego (Nv 32-40, hasta el tope): el rey goblin en su castillo.
  // Fondo del pack de castillo que ya usaba el arcade (tormenta2).
  castillo: {
    nombre: 'Castillo del Rey Goblin', fondo: 'tormenta2', ancho: 2800, zona: true, nv: [32, 40],
    paleta: { cielo: ['#0d0a1a', '#241838'], suelo: '#1a1424', linea: '#ffd84a' },
    plataformas: [[450, 290, 220], [950, 230, 180], [1450, 290, 240], [2000, 240, 200], [2400, 300, 160]],
    portales: [{ x: 60, a: 'desierto', ax: 2450, etiqueta: 'Desierto Dorado', nv: '24-32' }, { x: 2740, a: 'cumbres', ax: 150, etiqueta: 'Cumbres del Ocaso', nv: '40-45' }],
    monstruos: ['guardia_real', 'caballero_negro', 'esqueleto_real', 'hechicero_corte', 'berserker_goblin'], max: 12,
jefe: 'jefe_rey',
  },
  // ── Gran expansion: Nv 40-60 (fondos de ansimuz, ver CREDITOS.md) ──
  cumbres: {
    nombre: 'Cumbres del Ocaso', fondo: 'cumbres', ancho: 2800, zona: true, nv: [40, 45],
    paleta: { cielo: ['#2a1630', '#7a4a6a'], suelo: '#1e1220', linea: '#ff9a7a' },
    plataformas: [[480, 290, 220], [1000, 235, 200], [1500, 290, 220], [2050, 245, 200], [2450, 300, 160]],
    portales: [{ x: 60, a: 'castillo', ax: 2650, etiqueta: 'Castillo del Rey', nv: '32-40' }, { x: 2740, a: 'cavernas', ax: 150, etiqueta: 'Cavernas Abisales', nv: '45-50' }],
    monstruos: ['murcielago', 'arana', 'esqueleto_capa', 'hellgato', 'nigromante_osario'], max: 12,
    jefe: 'jefe_coloso',
  },
  cavernas: {
    nombre: 'Cavernas Abisales', fondo: 'cavernas', ancho: 2800, zona: true, nv: [45, 50],
    paleta: { cielo: ['#12061f', '#3a1450'], suelo: '#1a0a26', linea: '#ff6ad5' },
    plataformas: [[450, 285, 200], [950, 240, 220], [1450, 290, 200], [1950, 235, 220], [2400, 290, 180]],
    portales: [{ x: 60, a: 'cumbres', ax: 2650, etiqueta: 'Cumbres del Ocaso', nv: '40-45' }, { x: 2740, a: 'abismo', ax: 150, etiqueta: 'Abismo Marino', nv: '50-55' }],
    monstruos: ['cangrejo', 'saltador', 'pulpo', 'cosa', 'cangrejo_espinas'], max: 12,
    jefe: 'jefe_cangrejo',
  },
  abismo: {
    nombre: 'Abismo Marino', fondo: 'abismo', ancho: 2800, zona: true, nv: [50, 55],
    paleta: { cielo: ['#04121f', '#0d3550'], suelo: '#06141c', linea: '#00eeff' },
    plataformas: [[500, 290, 220], [1050, 240, 200], [1550, 285, 220], [2100, 240, 200]],
    portales: [{ x: 60, a: 'cavernas', ax: 2650, etiqueta: 'Cavernas Abisales', nv: '45-50' }, { x: 2740, a: 'acantilados', ax: 150, etiqueta: 'Acantilados Mágicos', nv: '55-60' }],
    monstruos: ['pez', 'pez_dardo', 'baba', 'espectro', 'pez_grande'], max: 13,
    jefe: 'jefe_leviatan',
  },
  acantilados: {
    nombre: 'Acantilados Mágicos', fondo: 'acantilados', ancho: 3000, zona: true, nv: [55, 60],
    paleta: { cielo: ['#3aa8c8', '#b8f0e0'], suelo: '#1f2a18', linea: '#9cff5a' },
    plataformas: [[450, 290, 220], [950, 230, 200], [1450, 285, 240], [2000, 235, 200], [2500, 290, 200]],
    portales: [{ x: 60, a: 'abismo', ax: 2650, etiqueta: 'Abismo Marino', nv: '50-55' }, { x: 2940, a: 'pueblo', ax: 950, etiqueta: 'Pueblo Duende' }],
    monstruos: ['zarigueya', 'aguila', 'fantasma_halo', 'paladin_goblin', 'acechador'], max: 13,
    jefe: 'jefe_dragon',
  },
  // ── MAZMORRAS (instancias privadas para tu grupo o para ti solo) ──
  // muros: barreras magicas que se abren al vencer al jefe que las guarda.
  madriguera: {
    nombre: 'Madriguera Goblin', fondo: 'noche', ancho: 4400, zona: true, instancia: true, mazmorra: 'madriguera',
    paleta: { cielo: ['#010015', '#08081f'], suelo: '#0a1a0f', linea: '#84cc16' },
    plataformas: [[700, 290, 200], [1250, 250, 180], [2200, 285, 220], [3300, 260, 200]],
    portales: [{ x: 60, a: 'pueblo', ax: 795, etiqueta: 'Salida' }, { x: 4340, a: 'pueblo', ax: 795, etiqueta: 'Salida', fin: 1 }],
    monstruos: [], max: 0,
  },
  catacumbas: {
    nombre: 'Catacumbas del Duende', fondo: 'cavernas', ancho: 4400, zona: true, instancia: true, mazmorra: 'catacumbas',
    paleta: { cielo: ['#12061f', '#3a1450'], suelo: '#120a1c', linea: '#a8a29e' },
    plataformas: [[700, 290, 200], [1250, 250, 180], [2200, 285, 220], [3300, 260, 200]],
    portales: [{ x: 60, a: 'pueblo', ax: 795, etiqueta: 'Salida' }, { x: 4340, a: 'pueblo', ax: 795, etiqueta: 'Salida', fin: 1 }],
    monstruos: [], max: 0,
  },
  fortaleza: {
    nombre: 'Fortaleza Goblin', fondo: 'cumbres', ancho: 4400, zona: true, instancia: true, mazmorra: 'fortaleza',
    paleta: { cielo: ['#2a1630', '#7a4a6a'], suelo: '#1a1307', linea: '#eab308' },
    plataformas: [[680, 285, 210], [1280, 245, 190], [2230, 280, 210], [3320, 255, 210]],
    portales: [{ x: 60, a: 'pueblo', ax: 795, etiqueta: 'Salida' }, { x: 4340, a: 'pueblo', ax: 795, etiqueta: 'Salida', fin: 1 }],
    monstruos: [], max: 0,
  },
  templo: {
    nombre: 'Templo Hundido', fondo: 'abismo', ancho: 4400, zona: true, instancia: true, mazmorra: 'templo',
    paleta: { cielo: ['#02101c', '#0b3550'], suelo: '#06141c', linea: '#38bdf8' },
    plataformas: [[650, 285, 220], [1300, 245, 180], [2250, 280, 200], [3350, 250, 220]],
    portales: [{ x: 60, a: 'pueblo', ax: 795, etiqueta: 'Salida' }, { x: 4340, a: 'pueblo', ax: 795, etiqueta: 'Salida', fin: 1 }],
    monstruos: [], max: 0,
  },
  nido: {
    nombre: 'Nido de la Reina Araña', fondo: 'tormenta', ancho: 4400, zona: true, instancia: true, mazmorra: 'nido',
    paleta: { cielo: ['#0a0a18', '#1c1430'], suelo: '#10141a', linea: '#a3e635' },
    plataformas: [[690, 285, 210], [1270, 245, 190], [2220, 280, 210], [3330, 250, 210]],
    portales: [{ x: 60, a: 'pueblo', ax: 795, etiqueta: 'Salida' }, { x: 4340, a: 'pueblo', ax: 795, etiqueta: 'Salida', fin: 1 }],
    monstruos: [], max: 0,
  },
  santuario: {
    nombre: 'Santuario del Titán', fondo: 'amanecer2', ancho: 5800, zona: true, instancia: true, mazmorra: 'santuario',
    paleta: { cielo: ['#0b0820', '#2a1d5c'], suelo: '#0d0a1f', linea: '#818cf8' },
    plataformas: [[700, 290, 200], [1250, 245, 200], [2230, 280, 220], [3600, 250, 210], [4900, 285, 200]],
    portales: [{ x: 60, a: 'pueblo', ax: 795, etiqueta: 'Salida' }, { x: 5740, a: 'pueblo', ax: 795, etiqueta: 'Salida', fin: 1 }],
    monstruos: [], max: 0,
  },
  ciudadela: {
    nombre: 'Ciudadela del Dragón', fondo: 'tormenta2', ancho: 4400, zona: true, instancia: true, mazmorra: 'ciudadela',
    paleta: { cielo: ['#1a0505', '#3a0a0a'], suelo: '#1a0a0a', linea: '#f97316' },
    plataformas: [[700, 290, 200], [1250, 240, 200], [2200, 285, 220], [3300, 245, 200]],
    portales: [{ x: 60, a: 'pueblo', ax: 795, etiqueta: 'Salida' }, { x: 4340, a: 'pueblo', ax: 795, etiqueta: 'Salida', fin: 1 }],
    monstruos: [], max: 0,
  },
  // Arena del jefe mundial (para todos los niveles): sin monstruos propios.
  // ── TORRE DEL DUENDE (functions/mmo/torre.js): una sala por piso ──
  torre: {
    nombre: 'Torre del Duende', fondo: 'tormenta2', ancho: 1400, zona: true, instancia: true, torre: true,
    paleta: { cielo: ['#0d0a1a', '#2a1440'], suelo: '#160f22', linea: '#c084fc' },
    plataformas: [[350, 285, 200], [1050, 285, 200], [700, 225, 180]],
    portales: [{ x: 60, a: 'pueblo', ax: 795, etiqueta: 'Salida' }],
    monstruos: [], max: 0,
  },
  coliseo: {
    nombre: 'Coliseo del Duende', fondo: 'tormenta2', ancho: 1600, zona: true, coliseo: true, nv: [1, 60],
    paleta: { cielo: ['#14051f', '#3a0a3a'], suelo: '#1a0a1a', linea: '#ff3cf0' },
    plataformas: [[250, 290, 200], [1150, 290, 200], [700, 230, 200]],
    portales: [{ x: 60, a: 'pueblo', ax: 1400, etiqueta: 'Pueblo Duende' }],
    monstruos: [], max: 0,
  },
};

// Suelo bajo un punto: la plataforma mas alta que tenga debajo (o el suelo).
export function sueloEn(mapa, x, yPies, cayendo) {
  let mejor = SUELO;
  for (const [px, py, pw] of mapa.plataformas) {
    if (x >= px && x <= px + pw && yPies <= py + (cayendo ? 14 : 2) && py < mejor) mejor = py;
  }
  return mejor;
}

// Nombre visible: letras, numeros, espacio y _ ; 3-16 caracteres.
export function limpiarNombre(s) {
  // Solo letras latinas (con tildes y ñ), cifras, espacio y '_': las letras
  // cirilicas o griegas identicas a las latinas servian para suplantar.
  const n = String(s || '').normalize('NFC').replace(/[^A-Za-z0-9À-ÖØ-öø-ÿ _]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
  return n.length >= 3 ? n : '';
}

// ── mTON (play to earn) ──
// 1.000 mTON = 1 TON. Solo salen de jefes, del jefe mundial y de la caza del
// dia, y nunca mas de lo que hay en el FONDO DIARIO (un % de lo que entro la
// semana anterior por Stars y TON, mas lo que el dueño agregue a mano). Los
// retiros los aprueba el dueño desde el bot (/retiros). Nada que se compre
// (skins, Stars) aumenta lo que se gana en mTON.
export const MTON_POR_TON = 1000;
export const RETIRO_MIN_MTON = 5000;          // 5 TON
export const MTON_NIVEL_MIN = 15;
export const MTON_EDAD_MIN_MS = 48 * 3600 * 1000;     // personaje con 2 dias o mas
export const WALLET_ESPERA_MS = 72 * 3600 * 1000;     // wallet fija 3 dias antes de retirar
export const FONDO_PCT_INGRESOS = 0;   // el fondo lo aporta solo el creador (/fondo), no los ingresos (22-oct-2026)                // 30% de los ingresos semanales
export const FONDO_REFERENCIA_MTON = 2000;            // con un fondo de 2 TON/dia, los premios valen su base

// Direccion TON "amigable" (UQ..., no rebotable) a partir de la cruda "0:hex".
export function tonAmigable(cruda) {
  const m = /^(-1|0):([0-9a-f]{64})$/i.exec(String(cruda || ''));
  if (!m) return '';
  const b = new Uint8Array(36);
  b[0] = 0x51; b[1] = m[1] === '-1' ? 0xff : 0;
  for (let i = 0; i < 32; i++) b[2 + i] = parseInt(m[2].substr(i * 2, 2), 16);
  let crc = 0;
  for (let i = 0; i < 34; i++) {
    crc ^= b[i] << 8;
    for (let j = 0; j < 8; j++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  b[34] = crc >> 8; b[35] = crc & 0xff;
  let s = '';
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_');
}

// Limites para que el fondo dure: un retiro cada 7 dias y como mucho 10 TON
// por retiro (lo que sobre se queda en el saldo para el siguiente).
export const RETIRO_MAX_MTON = 10000;
export const RETIRO_CADA_MS = 7 * 86400000;
export const TOPE_DIARIO_PCT = 0.2;    // ningun jugador se lleva mas del 20% del fondo del dia

// ── TIENDA PREMIUM ──
// Con dinero real se compran cosas DEL JUEGO (oro y poderes), NUNCA mTON:
// asi lo que entra sostiene el fondo y nadie paga para "retirar mas". Se paga
// con Stars dentro de Telegram y con SOL en la web (Telegram no permite otras
// cadenas en sus Mini Apps). El dueño revisa cada pago y entrega a mano con
// /entregar en el bot: con pocos jugadores es lo mas transparente.
export const STAR_USD = 0.013;   // lo mismo que usa el bot para las skins
// ── ALAS (el vuelo de AION) ──
// vuelo: segundos de energia; vel: velocidad en el aire (multiplica la de a
// pie). Las de oro se compran al Mercader; las del Rey Goblin se ganan con 5
// mazmorras completadas; las de $DUENDE y Solares son premium (pago con SOL o
// $DUENDE): algo mejores, nada que rompa el juego.
export const ALAS = {
  aprendiz: { nombre: 'Alas de Aprendiz',    forma: 'luz',      color: '#c4b5fd', vuelo: 60,  vel: 1.25, nv: 1,  precio: 0, icono: '../iconos/ala_aprendiz' },
  pluma:    { nombre: 'Alas de Pluma Blanca', forma: 'pluma',   color: '#f5f5f4', vuelo: 80,  vel: 1.3,  nv: 15, precio: 6000, icono: '../iconos/ala_pluma' },
  hada:     { nombre: 'Alas de Hada',         forma: 'mariposa', color: '#f0abfc', vuelo: 95,  vel: 1.33, nv: 25, precio: 20000, icono: '../iconos/ala_hada' },
  fenix:    { nombre: 'Alas de Fénix',        forma: 'pluma',   color: '#fb923c', vuelo: 110, vel: 1.36, nv: 35, precio: 50000, brillo: true, icono: '../iconos/ala_fenix' },
  dragon:   { nombre: 'Alas de Dragón',       forma: 'membrana', color: '#7c3aed', vuelo: 130, vel: 1.4,  nv: 45, precio: 120000, icono: '../iconos/ala_dragon' },
  cueva:    { nombre: 'Alas del Rey Goblin',  forma: 'membrana', color: '#ffd84a', vuelo: 100, vel: 1.35, nv: 1,  precio: 0, mazmorras: 5, icono: '../iconos/ala_cueva' },
  duende:   { nombre: 'Alas del Duende',     forma: 'luz',      color: '#22d3ee', vuelo: 120, vel: 1.4,  nv: 1,  usd: 4, brillo: true, premium: true, icono: '../iconos/ala_duende' },
  solar:    { nombre: 'Alas Solares',         forma: 'pluma',    color: '#facc15', vuelo: 140, vel: 1.42, nv: 1,  usd: 8, brillo: true, premium: true, icono: '../iconos/ala_solar' },
};
// En el Abismo (donde caer es morir) ninguna ala de pago vuela mas ni mas
// rapido que las mejores que se ganan jugando (Dragon): ahi son solo estetica.
export const alaDe = (c, abismo) => {
  const a = ALAS[c && c.ala] || ALAS.aprendiz;
  return abismo && a.premium ? { ...a, vuelo: Math.min(a.vuelo, ALAS.dragon.vuelo), vel: Math.min(a.vel, ALAS.dragon.vel) } : a;
};
export const PAQUETES = [
  { id: 'oro1',  nombre: 'Bolsita de oro',     usd: 1,  oro: 5000,   icono: '../iconos/tienda_bolsita',  desc: '5.000 oro' },
  { id: 'kit',   nombre: 'Kit del aventurero', usd: 3,  pw: { pocion: 20, escudo: 8, rayo: 8, fuego: 8 }, icono: '../iconos/tienda_kit', desc: '20 pociones, 8 escudos, 8 rayos y 8 fuegos' },
  { id: 'oro5',  nombre: 'Saco de oro',        usd: 5,  oro: 30000,  icono: '../iconos/tienda_saco',  desc: '30.000 oro (+20% de regalo)', etiqueta: 'MÁS POPULAR' },
  { id: 'oro20', nombre: 'Cofre de oro',       usd: 20, oro: 140000, icono: '../iconos/tienda_cofre', desc: '140.000 oro (+40% de regalo)', etiqueta: 'MEJOR VALOR' },
  // Pack de bienvenida: SOLO UNA VEZ por cuenta (el servidor rechaza el pedido
  // si ya tienes alguna compra pagada o entregada). Se entrega a mano como todo.
  // Queda fuera de ORO_POR_USD y de «Te faltan N de oro» (unaVez).
  { id: 'bienvenida', nombre: 'Pack de bienvenida', usd: 1.99, oro: 15000, pw: { pocion: 10, escudo: 3, rayo: 3, fuego: 3 }, unaVez: true, icono: '../iconos/tienda_bienvenida', desc: '15.000 oro, 10 pociones, 3 escudos, 3 rayos y 3 fuegos', etiqueta: 'SOLO 1 VEZ' },
];
// UN SOLO CATALOGO (24-oct-2026): este archivo manda en todos los precios
// (web, arcade, Mini App, Stars, SOL y $DUENDE leen o copian de aqui). Las
// skins que tambien se compran con oro cuestan en dolares lo mismo que su oro
// al mejor cambio de los paquetes: comprar oro y luego la skin nunca sale
// mas barato que comprarla directa.
export const ORO_POR_USD = Math.max(...PAQUETES.filter(p => p.oro && !p.unaVez).map(p => p.oro / p.usd));
export const usdDeOro = oro => Math.max(1, Math.ceil(oro / ORO_POR_USD));
// Desde el 2-dic-2026 el precio en dolares de cada skin es el de su ficha (lo fijo el dueño)
// y su precio en oro es el ahorro de todo el camino Nv 1-60 (~640.000 de oro solo cazando):
// comprar oro para comprar la skin siempre sale mas caro que pagarla directa (lo mira el arnes).
// Precio en dolares de las skins que existen tambien en el arcade y la Mini
// App (las 5 de siempre): lo usan las APIs de pago (functions/api/lib.js).
export const PRECIOS_SKIN_USD = Object.fromEntries(['tactico', 'necro', 'king', 'berserker', 'legendaria'].map(k => [k, SKINS[k].usd]));
// Las skins con precio en dolares tambien son paquetes de la tienda premium
// (id 'skin_<id>'); al entregarlas se añaden a tus skins.
for (const [id, sk] of Object.entries(SKINS)) {
  if (sk.usd) PAQUETES.push({ id: 'skin_' + id, nombre: 'Skin ' + sk.nombre, usd: sk.usd, skin: id, img: sk.img, desc: sk.desc + (sk.premium ? ' · exclusiva' : '') });
}
// Alas premium (mundo 3D).
for (const [id, al] of Object.entries(ALAS)) {
  if (al.usd) PAQUETES.push({ id: 'alas_' + id, nombre: al.nombre, usd: al.usd, alas: id, icono: al.icono, desc: `${al.vuelo} s de vuelo y +${Math.round((al.vel - 1) * 100)}% de velocidad en el aire · exclusivas` });
}
// $DUENDE: el token del juego (SPL de pump.fun, 6 decimales). Pagar con el
// token tiene un 10% de descuento sobre el precio en dolares.
export const DUENDE_MINT = 'HtkZy2a4bVKX8v1JNuCB9PHJygbcRjbTpX1FXrFTpump';
export const DUENDE_DECIMALES = 6;
export const DUENDE_DESCUENTO = 0.9;
// Stars por precio en dolares: tabla redonda unica (Mini App, factura del bot
// y tienda del MMO leen esta misma); lo que no esta en la tabla, al cambio.
export const STARS_DE_USD = { 1: 75, 1.99: 150, 2: 150, 3: 250, 4: 300, 5: 350, 7: 500, 8: 600, 10: 750, 12: 900, 15: 1150, 18: 1350, 20: 1500, 25: 1900, 50: 3750, 100: 7500 };
export const estrellasDe = usd => Object.prototype.hasOwnProperty.call(STARS_DE_USD, usd) ? STARS_DE_USD[usd] : Math.ceil(usd / STAR_USD);
// Lo que el jugador paga de verdad por las Stars: Telegram se las vende a
// ~US$0,02 cada una (no a STAR_USD, que es lo que recibe el dueño).
export const STAR_TIENDA_USD = 0.02;
// Soles de REFERENCIA junto al precio en dolares (solo se muestra, no se cobra
// en soles). Tipo de cambio fijo y aproximado: revisalo cada semana.
export const PEN_POR_USD = 3.75;
export const precioLocal = usd => 'S/ ' + (Math.round(usd * PEN_POR_USD * 100) / 100).toFixed(2);
// Soles aproximados de N Stars al precio al que Telegram las vende.
export const solesDeStars = st => 'S/ ' + (Math.round(st * STAR_TIENDA_USD * PEN_POR_USD * 10) / 10).toFixed(2);
// ── PAGO LOCAL: Yape / Plin en soles (solo en la web, 100% MANUAL) ──
// El jugador yapea el monto con céntimos propios del pedido, escribe el código
// en la nota y pega su número de operación; El Duende lo revisa en su app y
// entrega con /entregar. NADA se entrega solo. Mientras numero este vacio, el
// metodo no sale en ningun lado (cliente) y el servidor lo rechaza.
// qr: imagen opcional con el QR de Yape del dueño (p. ej. '/assets/pagos/yape.png').
// Sin numero publicado se cobra como el Pase de Chicha Wars (2-dic-2026): el jugador
// escribe por WhatsApp con su codigo, El Duende le pasa el Yape y entrega a mano.
export const NOVATO_NV = 5;   // v556: por debajo, en el 3D es de día y la noche no endurece a los monstruos
export const PAGO_LOCAL = { nombre: 'Yape / Plin', numero: '', titular: '', qr: '', whatsapp: '51900877863' };
export const pagoLocalActivo = () => !!String(PAGO_LOCAL.numero || PAGO_LOCAL.whatsapp || '').trim();
export const waPedido = (codigo, nombre, monto) => 'https://wa.me/' + PAGO_LOCAL.whatsapp + '?text=' + encodeURIComponent(`Hola, quiero pagar por Yape mi pedido #${codigo} de Duende Quest: ${nombre} (S/ ${monto}). ¿A qué número yapeo?`);
export const YAPE_VIGENCIA_MS = 24 * 3600000;   // 24 h para yapear y mandar la operación
// Precio REDONDO en soles de cada paquete y skin (pq.pen): tabla para los de
// siempre y, si no esta, el entero de arriba menos 10 céntimos (S/ X.90).
export const PEN_DE_USD = { 1: 3.9, 1.99: 6.9, 3: 11.9, 5: 18.9, 10: 37.5, 15: 56, 20: 74.9, 100: 375 };
export const penDe = usd => Object.prototype.hasOwnProperty.call(PEN_DE_USD, usd) ? PEN_DE_USD[usd] : Math.round((Math.ceil(usd * PEN_POR_USD) - 0.1) * 100) / 100;
export const textoSoles = pen => 'S/ ' + Number(pen).toFixed(2);
for (const pq of PAQUETES) pq.pen = penDe(pq.usd);   // cada paquete, skin y alas
// Grupos de la tienda premium (orden y subtitulos en CLASSIC y ORIGINS).
export const GRUPOS_TIENDA = [['oro', 'Oro y objetos'], ['skin', 'Skins'], ['alas', 'Alas']];
export const grupoPaquete = pq => pq.skin ? 'skin' : pq.alas ? 'alas' : 'oro';
export const ordenTienda = (lista, foco) => {
  const rk = pq => pq.id === foco ? -1 : GRUPOS_TIENDA.findIndex(g => g[0] === grupoPaquete(pq));
  return lista.slice().sort((a, b) => rk(a) - rk(b) || !!b.unaVez - !!a.unaVez || a.usd - b.usd);   // el pack de una sola vez, primero
};
export const PEDIDO_VIGENCIA_MS = 30 * 60 * 1000;   // 30 min para pagar
// Paquete de oro mas barato que cubre lo que te falta (los botones «Te faltan
// N de oro» llevan a el). Si ninguno alcanza, el mas grande.
export const paqueteParaFaltante = falta => {
  const oros = PAQUETES.filter(p => p.oro && !p.unaVez).sort((a, b) => a.usd - b.usd);
  return oros.find(p => p.oro >= falta) || oros[oros.length - 1] || null;
};
// Plazo de entrega HONESTO de las compras con dinero: el dueño entrega a mano.
// Ajustalo a su disponibilidad real (plazoMaxH es lo maximo que se promete).
export const ENTREGA = { horario: '9:00 a 23:00 (hora de Perú)', plazo: 'normalmente en unas horas', plazoMaxH: 24 };
export const textoPagoRecibido = () => `La entrega es a mano: El Duende la revisa de ${ENTREGA.horario}, ${ENTREGA.plazo} (máximo ${ENTREGA.plazoMaxH} h).`;
// ¿El Duende atiende ahora? Lee la hora de Lima y usa el horario de ENTREGA
// (horas sacadas del texto 'H:MM a H:MM'; si no hay, 9 y 23). Solo informa:
// la entrega sigue siendo a mano.
export function atencionAhora() {
  try {
    const m = String(ENTREGA.horario || '').match(/(\d{1,2}):\d{2}\D+(\d{1,2}):\d{2}/);
    const ini = m ? Number(m[1]) : 9, fin = m ? Number(m[2]) : 23;
    const h = Number(new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', hour: 'numeric', hourCycle: 'h23' }).format(new Date()).replace(/\D/g, ''));
    if (h >= ini && h < fin) return `🟢 El Duende atiende ahora (hasta las ${fin}:00, hora de Perú)`;
    return `🌙 Fuera de horario: El Duende revisa tu compra desde las ${ini}:00 (hora de Perú)`;
  } catch (e) { return ''; }
}

// ── GESTOS (/saludar, /bailar...): un emoji grande sobre tu duende que ven
// los de tu mapa. Solo social.
export const GESTOS = {
  saludar:  { e: '👋', txt: 'saluda' },
  bailar:   { e: '💃', txt: 'baila' },
  reir:     { e: '😂', txt: 'se ríe' },
  aplaudir: { e: '👏', txt: 'aplaude' },
  gracias:  { e: '🙏', txt: 'da las gracias' },
  si:       { e: '👍', txt: 'dice que sí' },
  enojo:    { e: '😡', txt: 'se enfada' },
  llorar:   { e: '😭', txt: 'llora' },
  // v412: con pose propia en el 2D y el 3D; 'frase' sale en un globo sobre el duende.
  militar:  { e: '🫡', txt: 'saluda como militar' },
  victoria: { e: '✊', txt: 'salta con el puño arriba' },
  pelas:    { e: '😜', txt: 'dice ¡Me la pelas!', frase: '¡Me la pelas!' },
  yakche:   { e: '🙌', txt: 'dice ¡Ya kche ya!', frase: '¡Ya kche ya!' },
  // v484: gesto secreto (sec: lo enseña el Duende de Chancay tras 10 charlas; el servidor lo comprueba).
  huayno:   { e: '🎶', txt: 'baila un huayno', frase: '¡Huayno de Chancay!', sec: 'huayno' },
};

// ── HORA FELIZ ──
// Cada dia de 01:00 a 02:00 UTC (20:00-21:00 en Peru) la experiencia de caza
// sube un 50%. Un motivo para volver cada dia a la misma hora. Sin mTON.
export const HORA_FELIZ = { ini: 1, fin: 2, xp: 1.5 };
export function horaFelizActiva(t = Date.now()) { const h = new Date(t).getUTCHours(); return h >= HORA_FELIZ.ini && h < HORA_FELIZ.fin; }
// ms que faltan para que empiece (0 si esta activa) y para que acabe.
export function horaFelizTiempos(t = Date.now()) {
  const d = new Date(t);
  const hoyIni = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), HORA_FELIZ.ini);
  const hoyFin = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), HORA_FELIZ.fin);
  if (t >= hoyIni && t < hoyFin) return { activa: true, falta: 0, acaba: hoyFin - t };
  const prox = t < hoyIni ? hoyIni : hoyIni + 86400000;
  return { activa: false, falta: prox - t, acaba: 0 };
}

// ── MERCADER AMBULANTE (viernes a domingo UTC) ──
// Cada fin de semana el Mercader trae 2 colores de nombre y 1 mascota que no
// vende el resto de la semana; la oferta rota cada semana. Solo estetica y
// con oro. Lo que compras es tuyo para siempre.
Object.assign(TINTES, {
  coral:  { nombre: 'Coral Marino',     color: '#ff7f6e', nv: 15, precio: 35000, amb: true },
  hielo:  { nombre: 'Hielo Eterno',     color: '#a5f3fc', nv: 15, precio: 35000, amb: true },
  sombra: { nombre: 'Sombra Violeta',   color: '#8b5cf6', nv: 25, precio: 50000, amb: true },
  lima:   { nombre: 'Lima Ácida',       color: '#bef264', nv: 25, precio: 50000, amb: true },
  sangre: { nombre: 'Sangre de Dragón', color: '#dc2626', nv: 40, precio: 80000, amb: true },
  aurora: { nombre: 'Aurora',           color: '#5eead4', nv: 40, precio: 80000, amb: true },
  // No se vende: se gana con 30 dias de racha (RACHA_HITOS).
  brasa:  { nombre: 'Brasa Eterna',     color: '#ff8a3d', nv: 1, precio: 0, racha: 30 },
  // No se vende: nivel 5 de la pista Dorada del pase (v458).
  inti:   { nombre: 'Oro de Inti',      color: '#f5b82e', nv: 1, precio: 0, pase: true },
});
Object.assign(MASCOTAS, {
  hongo_dorado:  { nombre: 'Hongo Dorado',    hoja: 'hongo',    alto: 24, nv: 15, precio: 60000,  tinte: '#facc15', amb: true },
  rana_azul:     { nombre: 'Rana Azul',       hoja: 'rana',     alto: 24, nv: 20, precio: 70000,  tinte: '#38bdf8', amb: true },
  pajaro_fuego:  { nombre: 'Pájaro de Fuego', hoja: 'pajaro',   alto: 24, nv: 30, precio: 110000, tinte: '#f97316', vuela: true, amb: true },
  fantasma_rosa: { nombre: 'Fantasmita Rosa', hoja: 'fantasma', alto: 28, nv: 40, precio: 160000, tinte: '#f472b6', vuela: true, amb: true },
});
export const AMB_TINTES = ['coral', 'hielo', 'sombra', 'lima', 'sangre', 'aurora'];
export const AMB_MASCOTAS = ['hongo_dorado', 'rana_azul', 'pajaro_fuego', 'fantasma_rosa'];
export const ambulanteActivo = (t = Date.now()) => [5, 6, 0].includes(new Date(t + DIA_DESFASE_MS).getUTCDay());   // viernes a domingo de Lima
export function ambulanteOferta(sem = semanaUTC()) {
  const n = Math.round(Date.parse(sem + 'T00:00:00Z') / (7 * 86400000));
  return { tintes: [AMB_TINTES[(2 * n) % 6], AMB_TINTES[(2 * n + 1) % 6]], mascotas: [AMB_MASCOTAS[n % 4]] };
}
export const enOfertaAmbulante = (k, id) => ambulanteActivo() && ambulanteOferta()[k === 'tinte' ? 'tintes' : 'mascotas'].includes(id);

// ── JEFES MUNDIALES QUE ROTAN ──
// Cada media hora sale otro (el que toca en el instante t).
export const MUNDIALES = ['jefe_mundial', 'mundial_tormenta', 'mundial_coloso'];
export const mundialDe = t => MUNDIALES[Math.floor(t / 1800000) % MUNDIALES.length];

// ── PASE DE TEMPORADA (gratis, se renueva cada mes de Lima) ──
// v458: 30 niveles y dos pistas. Desde la v463 la Dorada se compra (paseDorado,
// entrega manual del dueño con el Modo Dios); la gratis sigue igual. Suman puntos el
// MMO 2D, el 3D y el Duende Cazador (misma cuenta). Cada 75 puntos, un nivel.
// Retos de temporada: 6 por semana del mes (3 del MMO y 3 del Cazador); los
// de semanas pasadas siguen abiertos hasta fin de mes. Sin compra y sin mTON.
// Premios de tipo 'cz' (monedas y piezas del Cazador) van a la cuenta del Cazador.
export const PASE = { niveles: 30, porNivel: 75, ritmo: 75, oroNv: 10, oroRetos: 5, czDia: 90,
  puntos: { diaria: 10, semanal: 30, bono: 15, mazmorra: 6, mundial: 10, torre: 4, exped: 3, login: 8, reto: 45 } };
export const paseMes = (t = Date.now()) => new Date(t + DIA_DESFASE_MS).toISOString().slice(0, 7);   // mes de Lima
// Semana del mes de Lima (1 a 5): dias 1-7, 8-14, 15-21, 22-28, 29-31.
export const paseSemana = (t = Date.now()) => Math.min(5, Math.floor((+new Date(t + DIA_DESFASE_MS).toISOString().slice(8, 10) - 1) / 7) + 1);
// Puntos del pase por una partida confirmada del Cazador (tope diario PASE.czDia).
export const pasePuntosCaz = ola => Math.max(2, Math.min(20, 2 + Math.floor(ola)));
const fmtOro = n => n.toLocaleString('es', { useGrouping: 'always' });
export const TEMPORADA = {
  nombre: 'Eco del Cántaro Roto',
  lema: 'Los apus rugen, la red vibra y el cielo exige un héroe.',
  lore: 'El Cántaro sagrado estalló sobre las cumbres andinas y liberó bestias que hoy rondan huacas y valles. Un pequeño duende con red dorada debe unir el ritmo de los apus y el vuelo del cóndor para recomponer su magia.',
  frases: [
    '¡Se partió el Cántaro y hasta las llamas miran arriba buscando un duende valiente!',
    'Si ves una red brillando de oro entre las piedras, no corras: ¡es el pase en marcha!',
    'Ayer tres criaturas saltaron la pirca y el duende las atrapó antes de que tiraran la olla.',
    'Los abuelos dicen que los apus despiertan cuando suena el eco de la temporada.',
    '¡Qué tal puntería con esa red! Ni el cóndor baja tan rápido cuando huele fiesta.',
    'El pueblo anda alborotado: cada oleada que aguantas nos da un respiro en la plaza.',
    'Dicen que la armadura dorada brilla tanto que alumbra el camino de vuelta al valle.',
    'Si juntas suficientes retos, hasta el más tímido del barrio se cree héroe andino.',
  ],
  skin: { id: 'inti', nombre: 'Sol de los Andes', piezas: { arma: 'Red Tejida al Sol', escudo: 'Rodela de Inti', casco: 'Chullo Solar Dorado', camisa: 'Unku de Rayos', pantalon: 'Calzas del Cóndor', botas: 'Ojotas de Cumbre' } },
};
// Retos (textos: Gemini, revisados). tipo = lo que cuenta; 'max' = el mejor de una sola partida.
// Los del MMO valen en CLASSIC y ORIGINS salvo 'captura' (criaturas: solo CLASSIC).
export const RETOS = [
  { id: 'caza_huaca', modo: 'mmo', tipo: 'caza', n: 65, titulo: 'Limpieza en la Huaca', desc: 'Derrota 65 monstruos de tu nivel.' },
  { id: 'jefe_apu', modo: 'mmo', tipo: 'jefe', n: 2, titulo: 'Reto al Guardián del Apu', desc: 'Derrota 2 jefes de zona.' },
  { id: 'mazmorra_eco', modo: 'mmo', tipo: 'mazmorra', n: 2, titulo: 'Túneles del Cántaro', desc: 'Completa 2 mazmorras.' },
  { id: 'mundial_condor', modo: 'mmo', tipo: 'mundial', n: 1, titulo: 'Sombra Sobre el Valle', desc: 'Pelea contra el jefe mundial y cobra su premio.' },
  { id: 'captura_llama', modo: 'mmo', tipo: 'captura', n: 3, titulo: 'Lazo de Llama Traviesa', desc: 'Captura 3 criaturas en CLASSIC (tecla C o la red).' },
  { id: 'pescar_laguna', modo: 'mmo', tipo: 'pescar', n: 12, titulo: 'Calma en la Laguna', desc: 'Pesca 12 peces.' },
  { id: 'cofre_sendero', modo: 'mmo', tipo: 'cofre', n: 4, titulo: 'Tesoros del Sendero', desc: 'Abre 4 cofres del mundo.' },
  { id: 'invasion_niebla', modo: 'mmo', tipo: 'invasion', n: 2, titulo: 'Freno a la Niebla', desc: 'Defiende 2 invasiones.' },
  { id: 'diaria_amanecer', modo: 'mmo', tipo: 'diaria', n: 6, titulo: 'Recados del Amanecer', desc: 'Completa 6 misiones diarias.' },
  { id: 'caza_viento', modo: 'mmo', tipo: 'caza', n: 110, titulo: 'Paso Ligero de Duende', desc: 'Derrota 110 monstruos de tu nivel.' },
  { id: 'jefe_barro', modo: 'mmo', tipo: 'jefe', n: 4, titulo: 'Choque de Titán de Barro', desc: 'Derrota 4 jefes de zona.' },
  { id: 'mazmorra_sol', modo: 'mmo', tipo: 'mazmorra', n: 4, titulo: 'Camino del Sol Oculto', desc: 'Completa 4 mazmorras.' },
  { id: 'captura_brumas', modo: 'mmo', tipo: 'captura', n: 5, titulo: 'Cazador de Brumas', desc: 'Captura 5 criaturas en CLASSIC.' },
  { id: 'cofre_nubes', modo: 'mmo', tipo: 'cofre', n: 6, titulo: 'Botín Sobre las Nubes', desc: 'Abre 6 cofres del mundo.' },
  { id: 'diaria_guardian', modo: 'mmo', tipo: 'diaria', n: 9, titulo: 'Rutina del Guardián', desc: 'Completa 9 misiones diarias.' },
  { id: 'czcap_red', modo: 'cazador', tipo: 'czcap', n: 45, titulo: 'Red en el Aire', desc: 'Captura 45 monstruos en el Duende Cazador.' },
  { id: 'czola_10', modo: 'cazador', tipo: 'czola', n: 10, max: 1, titulo: 'Primera Decena Firme', desc: 'Llega a la oleada 10 en una partida del Cazador.' },
  { id: 'czmis_chispa', modo: 'cazador', tipo: 'czmis', n: 2, titulo: 'Destello en la Red', desc: 'Captura 2 criaturas místicas en el Cazador.' },
  { id: 'czpart_5', modo: 'cazador', tipo: 'czpart', n: 5, titulo: 'Calentando la Red', desc: 'Juega 5 partidas del Duende Cazador.' },
  { id: 'czpts_45k', modo: 'cazador', tipo: 'czpts', n: 45000, max: 1, titulo: 'Lluvia de Puntos', desc: 'Haz 45 000 puntos en una partida del Cazador.' },
  { id: 'czcombo_4', modo: 'cazador', tipo: 'czcombo', n: 4, max: 1, titulo: 'Racha de Chispas', desc: 'Logra un combo x4 en el Cazador.' },
  { id: 'czcap_valle', modo: 'cazador', tipo: 'czcap', n: 95, titulo: 'Cosecha de Bestias', desc: 'Captura 95 monstruos en el Cazador.' },
  { id: 'czola_18', modo: 'cazador', tipo: 'czola', n: 18, max: 1, titulo: 'Muralla Ante la Oleada', desc: 'Llega a la oleada 18 en una partida del Cazador.' },
  { id: 'czmis_reliquia', modo: 'cazador', tipo: 'czmis', n: 4, titulo: 'Caza de lo Insólito', desc: 'Captura 4 criaturas místicas en el Cazador.' },
  { id: 'czpart_9', modo: 'cazador', tipo: 'czpart', n: 9, titulo: 'Turno de Red Abierta', desc: 'Juega 9 partidas del Duende Cazador.' },
  { id: 'czpts_95k', modo: 'cazador', tipo: 'czpts', n: 95000, max: 1, titulo: 'Marca de Cumbre', desc: 'Haz 95 000 puntos en una partida del Cazador.' },
  { id: 'czcombo_5', modo: 'cazador', tipo: 'czcombo', n: 5, max: 1, titulo: 'Combo de Trueno', desc: 'Logra un combo x5 en el Cazador.' },
  { id: 'czcap_tormenta', modo: 'cazador', tipo: 'czcap', n: 120, titulo: 'Maestro de la Red', desc: 'Captura 120 monstruos en el Cazador.' },
  { id: 'czola_24', modo: 'cazador', tipo: 'czola', n: 24, max: 1, titulo: 'Resistencia de Cóndor', desc: 'Llega a la oleada 24 en una partida del Cazador.' },
  { id: 'czmis_leyenda', modo: 'cazador', tipo: 'czmis', n: 5, titulo: 'Eco de Criatura Mítica', desc: 'Captura 5 criaturas místicas en el Cazador.' },
];
const _hashP = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
// Orden de los retos del mes: cada mes se barajan; la semana k abre 3 del MMO y 3 del Cazador.
export function retosDelMes(mes = paseMes()) {
  const barajar = (l, sem) => { const a = l.slice(); let h = _hashP(sem); for (let i = a.length - 1; i > 0; i--) { h = _hashP(String(h)); const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const m = barajar(RETOS.filter(r => r.modo === 'mmo'), mes + 'M'), z = barajar(RETOS.filter(r => r.modo === 'cazador'), mes + 'Z');
  const out = [];
  for (let k = 0; k < 5; k++) out.push(...m.slice(k * 3, k * 3 + 3).map(r => ({ ...r, sem: k + 1 })), ...z.slice(k * 3, k * 3 + 3).map(r => ({ ...r, sem: k + 1 })));
  return out;
}
// Retos abiertos ahora (los de esta semana y los anteriores del mes).
export const retosAbiertos = (t = Date.now()) => retosDelMes(paseMes(t)).filter(r => r.sem <= paseSemana(t));
// ¿Pista Dorada abierta? pa = c.pase.
// v463 (dueño): la pista Dorada se COMPRA. Se pide por WhatsApp (PASE_WSP) y el dueño la activa con el Modo Dios
// (pa.vip). Quien ya había cobrado algo de la Dorada este mes la conserva hasta fin de mes.
export const paseDorado = pa => !!pa && (!!pa.vip || (pa.cobD || []).length > 0);
export const PASE_WSP = '51900877863';
export const paseWspUrl = nombre => 'https://wa.me/' + PASE_WSP + '?text=' + encodeURIComponent('Hola, quiero comprar el Pase Dorado de Duende Quest' + (nombre ? '. Mi duende: ' + nombre : '') + '.');
// Pista gratis. czmon = monedas de caza (van a la cuenta del Cazador).
export function premioPase(n, nivel) {
  const oro = k => Math.round(k * Math.max(1, nivel));
  if (n === PASE.niveles) return { mascota: 'duende_pase', oro: oro(700), txt: 'la mascota Duendecillo Dorado y ' + fmtOro(oro(700)) + ' de oro' };
  if (n === 10 || n === 20) return { item: 2, oro: oro(300), txt: 'un objeto épico y ' + fmtOro(oro(300)) + ' de oro' };
  if (n % 5 === 0) return { item: 1, oro: oro(200), txt: 'un objeto raro y ' + fmtOro(oro(200)) + ' de oro' };
  if (n % 4 === 2) return { czmon: 250 + 25 * n, txt: fmtOro(250 + 25 * n) + ' monedas de caza', cz: 1 };
  if (n % 3 === 0) return { pw: { pocion: 5, escudo: 2 }, txt: '5 pociones y 2 escudos' };
  if (n % 3 === 2) return { pw: { rayo: 2, fuego: 2 }, txt: '2 rayos y 2 fuegos' };
  return { oro: oro(60 + 15 * n), txt: fmtOro(oro(60 + 15 * n)) + ' de oro' };
}
// Pista Dorada: armadura «Sol de los Andes» del Cazador por piezas, color de nombre, títulos y más.
const _PZ = { 3: 'botas', 6: 'pantalon', 9: 'camisa', 12: 'casco', 18: 'escudo', 21: 'arma', 30: 'skin' };
export function premioPaseD(n, nivel) {
  const oro = k => Math.round(k * Math.max(1, nivel)), sk = TEMPORADA.skin;
  if (_PZ[n]) {
    const h = _PZ[n], nom = h === 'skin' ? 'la armadura ' + sk.nombre : sk.piezas[h];
    return n === PASE.niveles ? { czitem: sk.id + ':' + h, titulo: 'paseD30', txt: nom + ' (Cazador) y el título «Guardián del Cántaro»', cz: 1 }
      : { czitem: sk.id + ':' + h, txt: nom + ' (pieza del Cazador)', cz: 1 };
  }
  if (n === 5) return { tinte: 'inti', txt: 'el color de nombre Oro de Inti' };
  if (n === 15) return { item: 2, titulo: 'paseD15', txt: 'un objeto épico y el título «Hijo del Sol»' };
  if (n === 10 || n === 25) return { item: 2, oro: oro(400), txt: 'un objeto épico y ' + fmtOro(oro(400)) + ' de oro' };
  if (n === 20) return { item: 3, txt: 'un objeto legendario' };
  if (n % 4 === 1) return { czmon: 500 + 50 * n, txt: fmtOro(500 + 50 * n) + ' monedas de caza', cz: 1 };
  if (n % 4 === 3) return { pw: { pocion: 8, escudo: 3, rayo: 3 }, txt: '8 pociones, 3 escudos y 3 rayos' };
  if (n % 4 === 2) return { item: 1, oro: oro(150), txt: 'un objeto raro y ' + fmtOro(oro(150)) + ' de oro' };
  return { oro: oro(120 + 20 * n), txt: fmtOro(oro(120 + 20 * n)) + ' de oro' };
}
MASCOTAS.duende_pase = { nombre: 'Duendecillo Dorado', hoja: 'goblin_normal', alto: 26, nv: 1, precio: 0, tinte: '#facc15', pase: true };
// Solo pescando (PESCA.mascota por captura; segura a las mascotaSeguro capturas).
MASCOTAS.pececito = { nombre: 'Pececito Dorado', hoja: 'pez', alto: 22, nv: 1, precio: 0, tinte: '#facc15', vuela: true, pesca: true };
LOGROS.push(
  { id: 'pase10', titulo: 'Aventurero del Pase', desc: 'Llega al nivel 10 del pase de temporada', oro: 2000, cond: c => (c.paseMax || 0) >= 10 },
  { id: 'pase20', titulo: 'Leyenda del Pase',    desc: 'Llega al nivel 20 del pase de temporada', oro: 5000, cond: c => (c.paseMax || 0) >= 20 },
  // Pista Dorada del pase (v458): los dos primeros se dan al cobrar su nivel; el tercero, con 20 retos de temporada.
  { id: 'paseD15', titulo: 'Hijo del Sol',          desc: 'Cobra el nivel 15 de la pista Dorada del pase', oro: 1500, cond: c => (c.paseDMax || 0) >= 15 },
  { id: 'paseD30', titulo: 'Guardián del Cántaro',  desc: 'Cobra el nivel 30 de la pista Dorada del pase', oro: 6000, cond: c => (c.paseDMax || 0) >= 30 },
  { id: 'retos20', titulo: 'Azote de las Huacas',   desc: 'Cumple 20 retos de temporada (en total)', oro: 3000, cond: c => (c.retosTot || 0) >= 20 },
);
// Ayni (ayuda mutua): c.ayni lo suman social.js ayniCaza y combate.js al levantar a otro;
// c.gratitud, los 🙏 «gracias» recibidos (social.js gesto: 1 por par y dia, 10 al dia).
LOGROS.push(
  { id: 'ayni10',      titulo: 'Mano Amiga',         desc: 'Ayuda 10 veces a otros duendes (Ayni)',oro: 1500, cond: c => (c.ayni || 0) >= 10 },
  { id: 'ayni50',      titulo: 'Corazón de Ayni',    desc: 'Ayuda 50 veces a otros duendes',oro: 6000, cond: c => (c.ayni || 0) >= 50 },
  { id: 'ayni200',     titulo: 'Taita del Ayni',     desc: 'Ayuda 200 veces a otros duendes',oro: 0,    cond: c => (c.ayni || 0) >= 200 },
  { id: 'gratitud25',  titulo: 'Querido del Pueblo', desc: 'Recibe 25 «gracias» de otros duendes',  oro: 2000, cond: c => (c.gratitud || 0) >= 25 },
  { id: 'gratitud100', titulo: 'Alma del Pueblo',    desc: 'Recibe 100 «gracias» de otros duendes', oro: 0,    cond: c => (c.gratitud || 0) >= 100 },
);
// Constancia mas alla de la racha de 7: dias distintos jugados (c.login.total,
// procesarLogin) y dias con las 3 diarias hechas (c.diasCompletos, bonoTareas).
LOGROS.push(
  { id: 'dias14',      titulo: 'Vecino del Pueblo',      desc: 'Entra 14 días distintos',        oro: 4000,  cond: c => ((c.login || {}).total || 0) >= 14 },
  { id: 'dias30',      titulo: 'Duende de Toda la Vida', desc: 'Entra 30 días distintos',        oro: 10000, cond: c => ((c.login || {}).total || 0) >= 30 },
  { id: 'dias60',      titulo: 'Duende Eterno',          desc: 'Entra 60 días distintos',        oro: 25000, cond: c => ((c.login || {}).total || 0) >= 60 },
  { id: 'completos10', titulo: 'Cumplidor',              desc: 'Cobra el bono diario 10 días', oro: 3000,  cond: c => (c.diasCompletos || 0) >= 10 },
  { id: 'completos30', titulo: 'Incansable',             desc: 'Cobra el bono diario 30 días', oro: 9000,  cond: c => (c.diasCompletos || 0) >= 30 },
);
// Monstruos nocturnos de ORIGINS (c.noctN, functions/mmo/mundo3d.js morir3d).
LOGROS.push(
  { id: 'noct10', titulo: 'Cazador Nocturno',  desc: 'Derrota 10 monstruos nocturnos en ORIGINS', oro: 2000, cond: c => (c.noctN || 0) >= 10 },
  { id: 'noct50', titulo: 'Señor de la Noche', desc: 'Derrota 50 monstruos nocturnos en ORIGINS', oro: 6000, cond: c => (c.noctN || 0) >= 50 },
);

// ── TORRE DEL DUENDE ── (functions/mmo/torre.js)
// Pisos con oleadas de monstruos de tu nivel, cada uno mas duro; un jefe
// cada jefeCada. tiempo por piso; porHora subidas por jugador; max por grupo.
export const TORRE = { nv: 10, max: 5, jefeCada: 5, pausa: 3500, tiempo: 150000, porHora: 12, instancias: 30, vidaJefe: 0.35, atkJefe: 0.8, semMin: 10, montura: 30, xp: 0.6 };
// Premio del ranking semanal (desde el piso semMin): 1º, 2º y 3º.
export const premioTorreSem = i => [15000, 7500, 3500][i] || 0;
// Atajo: con marca semanal de 10+, se puede empezar 5 pisos por debajo de
// ella (en multiplos de 5). Los cofres siguen siendo por marca nueva.
export const atajoTorre = max => (max >= 10 ? Math.floor(max / 5) * 5 - 5 : 0);
// Modificador de cada piso (no en los de jefe): variedad entre subidas.
export const MODS_TORRE = {
  veloces:   { emoji: '💨', nombre: 'Veloces',   desc: 'se mueven un 30% más rápido' },
  blindados: { emoji: '🛡️', nombre: 'Blindados', desc: '+30% de vida, -10% de daño' },
  elite:     { emoji: '⭐', nombre: 'Élite',     desc: 'uno de ellos tiene el triple de vida y +30% de daño' },
};
export const modTorre = p => (p % 5 === 0 ? null : p % 7 === 0 ? 'elite' : p % 4 === 2 ? 'veloces' : p % 4 === 3 ? 'blindados' : null);
export const pisoTorre = p => ({ n: Math.min(6, 2 + Math.floor((p - 1) / 3)), vida: 1.2 * Math.pow(1.07, p - 1), atk: Math.pow(1.045, p - 1), jefe: p % 5 === 0 });
// Cofre de cada 5 pisos nuevos de la semana: oro (hasta el piso 50) y equipo (epico desde el 15).
export const premioTorre = (p, nivel) => ({ oro: Math.round(40 * nivel * Math.min(10, p / 5)), rMin: p >= 15 ? 2 : 1 });

// ── EXPEDICIONES ── (functions/mmo/expediciones.js)
// Tu mascota (o un duendecillo) sale 1, 4 u 8 horas y vuelve con oro, algo
// de experiencia y materiales. Da menos que jugar esas horas. Nunca mTON.
// primera: la de prueba de 15 min (0,25 h), solo si aun no recogio ninguna (c.expediciones).
// 12 h = expedicion de noche (se manda antes de dormir).
export const EXPEDICION = { nv: 2, horas: [1, 4, 8, 12], primera: 0.25,
  // Cada destino trae el doble de su material.
  destinos: { bosque: { nombre: 'Bosque', a: 'al Bosque', emoji: '🌲', mat: 'hierba' }, mina: { nombre: 'Mina', a: 'a la Mina', emoji: '⛏️', mat: 'mineral' }, lago: { nombre: 'Lago', a: 'al Lago', emoji: '🎣', mat: 'pescado' } } };
export const premioExpedicion = (h, nv, dest) => {
  const k = Math.pow(h, 0.75);
  const mat = { hierba: Math.ceil(h * 1.5), mineral: Math.ceil(h * 1.5), pescado: Math.ceil(h) };   // ceil: la de 15 min
  const d = EXPEDICION.destinos[dest];
  if (d) mat[d.mat] *= d.mat === 'pescado' ? 3 : 2;
  if (h >= 8) mat.cristal = 1;
  return { oro: Math.round(40 * nv * k), xp: Math.round(xpParaSubir(nv) * 0.02 * k), mat };
};

// Progreso de los logros que se cuentan (para la barra de la ventana de
// logros): id -> [campo del personaje, meta]. Los de temporada usan su campo.
const PROG_LOGRO = {
  caza100: ['kills', 100], caza1000: ['kills', 1000], caza5000: ['kills', 5000], jefe1: ['jefes', 1], jefe25: ['jefes', 25],
  nv20: ['nivel', 20], nv40: ['nivel', 40], nv60: ['nivel', 60], mundial1: ['mundiales', 1], mundial10: ['mundiales', 10],
  duelista: ['duelosG', 10], mazmorra1: ['mazmorras', 1], desafio5: ['desafioMax', 5], desafio10: ['desafioMax', 10], desafio20: ['desafioMax', 20],
  pesca50: ['peces', 50], pesca500: ['peces', 500], torre10: ['torreMax', 10], torre25: ['torreMax', 25], exped25: ['expediciones', 25],
  amigo1: ['amigos', 1], amigo5: ['amigos', 5], zonas10: ['nVisitadas', 10], especies: ['nEspecies', 11], dorados25: ['dorados', 25], exped8: ['exped8', 10],
  sec_runas: ['nRunas', 10], cap_8: ['capN', 8],
};
export function progresoLogro(id, c) {
  let p = PROG_LOGRO[id];
  if (!p) {
    // Los de temporada: el primer titulo pide 50 de su objeto y el segundo 200.
    const L = LOGROS.find(x => x.id === id);
    const t = L && TEMPORADAS.find(x => (x.titulos || []).includes(L.titulo));
    if (t) p = [t.campo, t.titulos.indexOf(L.titulo) ? 200 : 50];
  }
  if (!p) return null;
  return [Math.min(c[p[0]] || 0, p[1]), p[1]];
}

// ── CLIMA ── Algunas horas llueve o nieva en ciertas zonas; cambia cada
// hora y es igual para todos. Con lluvia el Pez Dorado sale el doble.
export const CLIMA = { selva: 'lluvia', tormenta: 'lluvia', abismo: 'lluvia', acantilados: 'lluvia', cumbres: 'nieve' };
export function climaDe(id, t = Date.now()) {
  const c = CLIMA[id];
  return c && (Math.floor(t / 3600000) + [...id].reduce((a, ch) => a + ch.charCodeAt(0), 0)) % 3 === 0 ? c : null;
}

// ── CRIATURAS (Fase 2, 17-nov-2026) ──
// Monstruos que el jugador puede llevarse (la captura llega en la Fase 3; aqui
// solo el modelo). Viven en el personaje, en el almacenamiento del Durable
// Object (c.cri), igual que la bolsa o las mascotas: NO en Supabase.
//   c.cri = { v: 1, sig: <proximo id>, l: [{ i, k, nv, xp, a, t }], eq: [ids] }
//   i: id propio del personaje · k: tipo (clave de MONSTRUOS) · nv: nivel
//   xp: experiencia de la criatura · a: apodo ('' = su nombre) · t: cuando se capturo
// Los jefes no se capturan. Sin precios ni nada de pago: solo oro y juego.
export const CRIATURA_VERSION = 1;
export const CRIATURA_MAX = 24;         // criaturas guardadas por personaje
export const CRIATURA_EQUIPO = 3;       // las que te acompañan
export const criaturaCapturable = k => Object.hasOwn(MONSTRUOS, k) && !MONSTRUOS[k].jefe;
// Captura (Fase 3): la decide el servidor (functions/mmo/criaturas.js, capturar).
//   rango: px entre el jugador y el monstruo · hpMax: vida maxima (fraccion) para intentarlo
//   cdMs: espera entre intentos · nvSobre: niveles que puede pasarte · parte: fraccion minima
//   del daño recibido que tiene que ser tuya (no se roban las que debilito otro).
export const CAPTURA = { rango: 150, hpMax: 0.35, cdMs: 6000, nvSobre: 3, parte: 0.5 };
// Probabilidad de exito: 25 % al 35 % de vida, hasta 75 % casi sin vida; -8 % por
// cada nivel que te pase. Entre 5 % y 85 %: nunca segura, nunca imposible.
export function probCaptura(hpFrac, nvMon, nvJug) {
  const debil = 1 - Math.min(1, Math.max(0, hpFrac) / CAPTURA.hpMax);
  const p = 0.25 + 0.5 * debil - 0.08 * Math.max(0, (nvMon || 1) - (nvJug || 1));
  return Math.max(0.05, Math.min(0.85, p));
}
// Nombre que se muestra: el apodo o el del monstruo.
export const nombreCriatura = cr => (cr && cr.a) || (cr && MONSTRUOS[cr.k] ? MONSTRUOS[cr.k].nombre : 'Criatura');
// Deja c.cri valido (personajes viejos sin el campo, datos rotos o de una copia
// de seguridad): tipos que ya no existen fuera, niveles acotados, ids unicos, tope
// de CRIATURA_MAX y un equipo que solo apunta a criaturas propias. Devuelve c.cri.
export function normalizarCriaturas(c) {
  const v = c.cri && typeof c.cri === 'object' ? c.cri : {};
  const l = [], ids = new Set();
  let sig = Number.isSafeInteger(v.sig) && v.sig > 0 ? v.sig : 1;
  for (const cr of Array.isArray(v.l) ? v.l : []) {
    if (!cr || !criaturaCapturable(cr.k) || l.length >= CRIATURA_MAX) continue;
    let i = Number.isSafeInteger(cr.i) && cr.i > 0 && !ids.has(cr.i) ? cr.i : 0;
    if (!i) { while (ids.has(sig)) sig++; i = sig; }
    ids.add(i); if (i >= sig) sig = i + 1;
    l.push({ i, k: cr.k, nv: Math.max(1, Math.min(NIVEL_MAX, Math.floor(Number(cr.nv) || 1))), xp: Math.max(0, Math.floor(Number(cr.xp) || 0)), a: limpiarNombre(cr.a), t: Number.isFinite(cr.t) ? cr.t : 0 });
  }
  const eq = [];
  for (const i of Array.isArray(v.eq) ? v.eq : []) if (ids.has(i) && !eq.includes(i) && eq.length < CRIATURA_EQUIPO) eq.push(i);
  return (c.cri = { v: CRIATURA_VERSION, sig, l, eq });
}

// ── CORNISAS (mundo vivo, Fase 3, 17-nov-2026) ──
// Un piso alto en cada zona abierta, al estilo de los castillos 2D clásicos: sobre
// cada plataforma media (y <= 260) se añade una cornisa ~78 px más arriba,
// corrida a un lado para subir saltando (las plataformas solo frenan al caer).
// Se calcula aquí, una vez, así el cliente y el servidor (sueloEn, techoEn) ven
// las mismas. No toca el pueblo, las mazmorras, la torre ni el coliseo.
export const CORNISA_ALTO = 78;
for (const m of Object.values(MAPAS)) {
  if (!m.zona || m.instancia || m.cornisas) continue;
  const extra = [];
  for (const [px, py, pw] of m.plataformas) {
    if (py > 260) continue;
    const w = Math.max(120, Math.round(pw * .7));
    const x = Math.min(m.ancho - 220 - w, Math.max(220, Math.round(px + pw * .45)));
    if ((m.portales || []).some(p => p.x > x - 80 && p.x < x + w + 80)) continue;
    extra.push([x, py - CORNISA_ALTO, w]);
  }
  m.cornisas = extra.length;
  m.plataformas.push(...extra);
}

// ═══════════════════════════════════════════════════════
// MASCOTAS MÍSTICAS Y HUEVO MÍSTICO
// Las 10 mascotas oficiales (imagenes del dueño en /assets/mascotas/<img>.webp
// de 256 px y <img>_s.webp de 96 px). Nacen de un Huevo Místico; no se venden.
// Aqui solo va lo que se VE (nombre, rareza, arte, texto del bono): los
// numeros que mandan estan en functions/mmo/pets-config.js (solo servidor) y
// el arnes comprueba que el texto y la tabla digan lo mismo.
// anim: como se mueve al seguirte. vuela: va a la altura del hombro. mira: -1 si el dibujo mira a la izquierda.
// ═══════════════════════════════════════════════════════
export const RAREZAS_MASCOTA = {
  comun:      { nombre: 'Común',      color: '#a9bdb3', peso: 45 },
  rara:       { nombre: 'Rara',       color: '#60a5fa', peso: 30 },
  epica:      { nombre: 'Épica',      color: '#c084fc', peso: 18 },
  legendaria: { nombre: 'Legendaria', color: '#f5c84c', peso: 6 },
  mitica:     { nombre: 'Mítica',     color: '#ff7ab6', peso: 1 },
};
Object.assign(MASCOTAS, {
  sapo_rey:         { nombre: 'Sapo Rey Esmeralda',       img: 'sapo_rey',         mistica: true, rareza: 'epica',      alto: 34, nv: 1, precio: 0, anim: 'salta',  bono: '+12% de oro de caza',                       desc: 'Salta detrás de ti dejando chispas verdes; sus cristales laten cuando hay tesoro cerca.' },
  zorro_mistico:    { nombre: 'Zorro Místico del Bosque', img: 'zorro_mistico',    mistica: true, rareza: 'rara',       alto: 34, nv: 1, precio: 0, anim: 'corre',  bono: '+10% de velocidad al moverte',              desc: 'Corre a tu lado con una estela dorada en la cola.' },
  buho_runas:       { nombre: 'Búho Sabio de Runas',      img: 'buho_runas',       mistica: true, rareza: 'epica',      alto: 32, nv: 1, precio: 0, anim: 'vuela',  vuela: true, bono: '+15% de experiencia de misiones',  desc: 'Vuela en círculos sobre tu hombro; sus gafas de runas brillan cuando subes de nivel.' },
  escarabajo_aureo: { nombre: 'Escarabajo Áureo',         img: 'escarabajo_aureo', mira: -1, mistica: true, rareza: 'rara',       alto: 28, nv: 1, precio: 0, anim: 'flota',  bono: '8% de oro doble al cazar',                  desc: 'Flota a ras del suelo y hace girar su moneda cada vez que recoges oro.' },
  dragon_jade:      { nombre: 'Dragón Bebé de Jade',      img: 'dragon_jade',      mistica: true, rareza: 'legendaria', alto: 36, nv: 1, precio: 0, anim: 'flota',  vuela: true, bono: '+20% de oro de caza',              desc: 'Levita soltando llamitas esmeralda.' },
  gato_duende:      { nombre: 'Gato Duende Travieso',     img: 'gato_duende',      mistica: true, rareza: 'comun',      alto: 30, nv: 1, precio: 0, anim: 'camina', bono: '+5% de suerte de botín (equipo y cofres)',  desc: 'Camina sigiloso con los ojos encendidos y da un giro cuando cae algo especial.' },
  hongo_brillante:  { nombre: 'Espíritu Hongo Brillante', img: 'hongo_brillante',  mistica: true, rareza: 'comun',      alto: 30, nv: 1, precio: 0, anim: 'rebota', bono: '+10% de regeneración de vida y recurso',    desc: 'Rebota contento soltando esporas de luz.' },
  lobo_sombrio:     { nombre: 'Cachorro Lobo Sombrío',    img: 'lobo_sombrio',     mira: -1, mistica: true, rareza: 'legendaria', alto: 34, nv: 1, precio: 0, anim: 'trota',  bono: '+18% de oro y experiencia de jefes',        desc: 'Trota con las runas del pelaje encendidas y aúlla ante los jefes.' },
  fenix_esmeralda:  { nombre: 'Fénix Esmeralda y Oro',    img: 'fenix_esmeralda',  mira: -1, mistica: true, rareza: 'mitica',     alto: 36, nv: 1, precio: 0, anim: 'planea', vuela: true, bono: '+25% de oro de caza y escudo de racha diaria', desc: 'Planea dejando plumas de fuego. Si faltas un día, guarda tu racha (se recarga cada 7 días).' },
  golem_cristal:    { nombre: 'Gólem de Cristal y Oro',   img: 'golem_cristal',    mistica: true, rareza: 'epica',      alto: 36, nv: 1, precio: 0, anim: 'flota',  vuela: true, bono: '+15% de bolsa (46 huecos)',        desc: 'Flota con sus piezas girando alrededor y carga con tu botín.' },
  huevo:            { nombre: 'Huevo Místico de Duende',  huevo: true, alto: 22, nv: 1, precio: 0 },
});
export const MISTICAS = Object.keys(MASCOTAS).filter(k => MASCOTAS[k].mistica);
// Incubar: puntos por actividad que valida el servidor, solo con el huevo equipado.
// metas[n]: puntos del huevo n+1 (n = eclosiones ya hechas); despues, +extra cada uno.
export const HUEVO = { caza: 1, jefe: 10, mision: 12, metas: [120, 400, 900], extra: 700 };
// Gastos en $DUENDE (v404): lo unico de la tienda que se paga SOLO con el token, desde el navegador
// (dentro de Telegram la tienda es con Stars). Precio en dolares, cobrado en $DUENDE al precio del
// momento. Se entregan solos al confirmarse en la cadena y su monto queda apuntado para quemar
// (functions/mmo/gastos.js). Precios bajos y fijos a proposito (dueño, 22-nov-2026): que no asusten.
export const GASTOS_DUENDE = [
  { id: 'eclosion',  nombre: 'Eclosión instantánea',        usd: 1,   efecto: 'eclosion',  desc: 'Tu Huevo Místico eclosiona ya, sin esperar a incubarlo.' },
  { id: 'evo',       nombre: 'Subir de nivel a tu mascota', usd: 1,   efecto: 'evo',       desc: 'La mascota mística que llevas sube un nivel: su bono crece un 10 % por nivel.' },
  { id: 'protector', nombre: 'Protector de racha',          usd: 0.5, efecto: 'protector', desc: 'Si un día no entras, tu racha diaria sigue. Se guarda hasta que haga falta.' },
];
export const MASCOTA_NV_MAX = 5;          // niveles que se pueden subir a cada mascota mística
export const PROTECTOR_COMPRA_MAX = 5;    // protectores comprados que se pueden guardar a la vez
export const metaHuevo = n => (n < HUEVO.metas.length ? HUEVO.metas[Math.max(0, n | 0)] : HUEVO.metas[HUEVO.metas.length - 1] + HUEVO.extra * (n - HUEVO.metas.length + 1));
// Solo las mascotas de siempre salen de expedicion: una mistica o el huevo se quedan contigo (va el duendecillo explorador).
export const mascotaViaja = id => !!(id && Object.hasOwn(MASCOTAS, id) && !MASCOTAS[id].mistica && !MASCOTAS[id].huevo);

// ── SECRETOS Y RUNAS (v412, 3-dic-2026) ──
// Dueño: «easter eggs que motiven a explorar todo el mapa». Todo lo valida el servidor
// (functions/mmo/secretos.js): el cliente solo avisa «estoy aquí» y el servidor mira tu posición.
// Se guarda en c.secr = { cuy, chancay, huaca, mirador, r: bits de RUNA_ZONAS } (c.sec ya es el progreso de las misiones); c.nSec y c.nRunas
// son los contadores (logros sec_*). Premio: solo títulos (LOGROS) y un destello.
export const SECRETOS = {
  cuy:     { nombre: 'El Cuy Dorado',          pista: 'Dicen que un cuy de oro corretea por las zonas… y que no se deja atrapar fácil.' },
  chancay: { nombre: 'El Duende de Chancay',    pista: 'Un duende viejo mira el mar desde lo alto de los Acantilados.' },
  huaca:   { nombre: 'La Huaca Olvidada',       pista: 'En las Cavernas hay una piedra rajada que brilla. Quédate quieto encima…', solo: '2d' },
  mirador: { nombre: 'El Mirador del Cántaro',  pista: 'En la cima más alta de las Cumbres, de noche, brilla un cántaro.', solo: '3d' },
  // v484: se ganan con otros (leyendas.js): charlar 10 veces con el Duende de Chancay y bailar 4 juntos.
  huayno:  { nombre: 'El Huayno de Chancay',    pista: 'El Duende de Chancay enseña algo a quien vuelve a charlar con él muchas veces.' },
  baile:   { nombre: 'La Fiesta de Cuatro',     pista: 'Dicen que si cuatro duendes bailan juntos suena una música que nadie ha tocado.' },
};
export const SECRETOS_BASE = ['cuy', 'chancay', 'huaca', 'mirador'];   // los 4 del logro sec_todos
export const RUNA_ZONAS = ['noche', 'amanecer', 'selva', 'tormenta', 'desierto', 'castillo', 'cumbres', 'cavernas', 'abismo', 'acantilados'];
export const contarRunas = r => { let n = 0; for (let i = 0; i < RUNA_ZONAS.length; i++) if ((r | 0) & (1 << i)) n++; return n; };
// 2D: la runa de cada zona va en su última cornisa (doble salto); el Duende de Chancay, en la primera de los Acantilados.
// En el borde de la cornisa (lado -1 izquierdo, 1 derecho): el centro es de los cofres (eventos.js cofresDe).
const _cornisa = (id, i, lado) => { const m = MAPAS[id], c = m && m.cornisas ? m.plataformas.slice(-m.cornisas) : []; const p = c[i < 0 ? c.length + i : i]; return p ? { x: Math.round(lado > 0 ? p[0] + p[2] - 16 : p[0] + 16), y: p[1] } : { x: Math.round(m.ancho * 0.8), y: SUELO }; };
export const RUNAS2D = Object.fromEntries(RUNA_ZONAS.map((id, i) => [id, _cornisa(id, i % 2 ? -1 : 0, -1)]));
export const CHANCAY2D = { mapa: 'acantilados', ..._cornisa('acantilados', 0, 1) };
export const HUACA2D = { mapa: 'cavernas', x: 1700, quieto: 3000 };   // piedra rajada: 3 s quieto encima abre el pasaje
export const SECRETO_DIST = { x: 60, y: 70, m3: 4.5 };   // cercanía que pide el servidor (px en 2D, metros en 3D)
// Cuy Dorado: un conejo dorado que huye, sin daño. Una tirada por zona y minuto con gente.
export const CUY = { prob: 0.025, vidaMs: 60000, enfriaMs: 15 * 60000, tinte: '#ffd54a', nombre: 'Cuy Dorado', k: 'conejo' };
// La Huaca Olvidada: sala escondida del 2D, sin monstruos (se entra por el portal oculto de las Cavernas).
MAPAS.huaca = {
  nombre: 'Huaca Olvidada', fondo: 'cavernas', ancho: 1000, secreto: true, nv: [1, 60],
  paleta: { cielo: ['#1a0f05', '#4a2a0c'], suelo: '#2a1606', linea: '#f5c542' },
  plataformas: [[420, 300, 160]],
  portales: [{ x: 80, a: 'cavernas', ax: HUACA2D.x, etiqueta: 'Volver a las Cavernas', nv: '' }],
  monstruos: [], max: 0,
};
MAPAS.cavernas.portales.push({ x: HUACA2D.x, a: 'huaca', ax: 160, etiqueta: '', oculto: 1 });
// v485: la Casa del Duende (cada uno la suya: clave 'casa#<uid>', functions/mmo/casa.js; datos en casa.js).
MAPAS.casa = {
  nombre: 'Casa del Duende', fondo: 'pueblo', ancho: 1400, secreto: true, casa: true, nv: [1, 60],
  paleta: { cielo: ['#3b2412', '#5a3a1e'], suelo: '#6b4526', linea: '#c08a4f' },
  plataformas: [],
  portales: [{ x: 90, a: 'pueblo', ax: 470, etiqueta: 'Salir al pueblo', nv: '' }, { x: 1345, a: 'patio', ax: 160, etiqueta: 'Patio', nv: 'Tu base' }],
  monstruos: [], max: 0,
};
// v487: el patio (la base), detrás de la casa. Clave 'patio#<uid>'.
MAPAS.patio = {
  nombre: 'Patio del Duende', fondo: 'pueblo', ancho: 1700, secreto: true, casa: true, patio: true, nv: [1, 60],
  paleta: { cielo: ['#7dd3fc', '#bae6fd'], suelo: '#4d7c0f', linea: '#84cc16' },
  plataformas: [],
  portales: [{ x: 90, a: 'casa', ax: 1290, etiqueta: 'Volver a la casa', nv: '' }],
  monstruos: [], max: 0,
};
MAPAS.pueblo.portales.push({ x: 470, a: 'casa', ax: 160, etiqueta: 'Tu casa', nv: 'Construye y decora' });

