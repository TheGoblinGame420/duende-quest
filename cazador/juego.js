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
    try { return localStorage.getItem('dq_mmo_sonido') !== '0'; } catch (e) { return true; }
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
const ORDEN_TIPOS = Object.keys(TIPOS);   // primero los normales, al final las misticas
const ESCENAS = ['selva', 'desierto', 'cavernas', 'noche', 'cumbres'];

// ── Imagenes ──
const IMG = {};
const ANIM = { cw: 172, ch: 140, pie: 0.6857, reposo: [1, 2, 3], camina: [4, 5, 6, 7, 8, 9], ataca: [10, 11, 12, 13, 14], herido: [15, 16, 17], muere: [19, 20, 21] };
function cargar(k, src) {
  return new Promise(res => { const i = new Image(); i.onload = () => { IMG[k] = i; res(); }; i.onerror = () => res(); i.src = src; });
}
const cargas = [cargar('duende', A + 'skins/duende_anim.png')];
for (const k in HOJAS) if (!HOJAS[k].de) cargas.push(cargar('sh_' + k, A + 'enemigos/sheets/' + k + '.png'));
for (const k in MISTICAS) cargas.push(cargar('ms_' + k, A + 'mascotas/' + k + '_s.webp'));
// Hojas translucidas (fantasma/espectro que se desvanecen): copia de la original con menos alfa.
cargas.push(Promise.all(cargas.slice()).then(() => {
  for (const k in HOJAS) {
    const h = HOJAS[k], img = h.de && IMG['sh_' + h.de];
    if (!img) continue;
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d'); x.globalAlpha = h.alfa; x.drawImage(img, 0, 0); IMG['sh_' + k] = c;
  }
}));
for (const e of ESCENAS) { cargas.push(cargar('f_' + e, A + 'fondos/' + e + '_lejos.png')); cargas.push(cargar('c_' + e, A + 'fondos/' + e + '_cerca.png')); }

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
  const vw = window.innerWidth || 640, vh = window.innerHeight || 360, dpr = Math.min(2, window.devicePixelRatio || 1);
  vertical = vw < vh;
  if (!vertical) { H = 360; W = Math.round(Math.min(800, Math.max(480, 360 * vw / vh))); CTRL = 0; }
  else { W = 360; H = Math.round(Math.min(820, Math.max(560, 360 * vh / vw))); CTRL = 150; }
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
function construirNivel() {
  const G = AH - 26;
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
let ac = null, sonido = true, musicaT = null, paso = 0;
function audio() {
  if (!sonido) return null;
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
  if (ac.state === 'suspended' && !pausado) ac.resume().catch(() => {});
  return ac;
}
function tono(f, dur, tipo, vol, f2) {
  const a = audio(); if (!a || pausado) return;
  const o = a.createOscillator(), v = a.createGain(), t = a.currentTime;
  o.type = tipo || 'square'; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  v.gain.setValueAtTime(vol || 0.06, t); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(v); v.connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
const SFX = {
  salto: () => tono(330, 0.12, 'square', 0.04, 660),
  golpe: () => tono(180, 0.08, 'sawtooth', 0.05, 90),
  mareo: () => { tono(880, 0.08, 'triangle', 0.05); setTimeout(() => tono(1100, 0.1, 'triangle', 0.05), 70); },
  red: () => tono(500, 0.15, 'triangle', 0.04, 260),
  captura: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tono(f, 0.12, 'square', 0.05), i * 60)),
  rebota: () => tono(200, 0.1, 'triangle', 0.04, 150),
  dano: () => tono(140, 0.25, 'sawtooth', 0.07, 60),
  muere: () => tono(400, 0.5, 'square', 0.05, 80),
  furia: () => tono(120, 0.3, 'sawtooth', 0.05, 220),
  oleada: () => [392, 523, 659].forEach((f, i) => setTimeout(() => tono(f, 0.15, 'square', 0.045), i * 90)),
  jefe: () => [196, 185, 175, 165].forEach((f, i) => setTimeout(() => tono(f, 0.2, 'sawtooth', 0.05), i * 150)),
  vida: () => tono(660, 0.2, 'triangle', 0.05, 990),
};
// Musica: arpegio corto en bucle, muy bajito.
const MELODIA = [262, 330, 392, 330, 294, 349, 440, 349, 262, 330, 392, 523, 494, 392, 330, 294];
function musica(on) {
  clearInterval(musicaT); musicaT = null;
  if (!on || !sonido) return;
  musicaT = setInterval(() => {
    if (pausado || pantalla !== 'juego') return;
    const f = MELODIA[paso++ % MELODIA.length];
    tono(f, 0.16, 'triangle', 0.018);
    if (paso % 4 === 1) tono(f / 2, 0.3, 'sine', 0.025);
  }, 170);
}

// ── Guardado (en YouTube: nube de YouTube; en la web: este navegador) ──
let datos = { v: 1, mejor: 0, cap: {}, partidas: 0 };
function guardarDatos() { SDK.guardar(JSON.stringify(datos)); }

// ── Estado ──
let pantalla = 'carga', pausado = false;
let P = null, mons = [], balas = [], redes = [], parts = [], textos = [];
let puntos = 0, oleada = 0, cola = [], esperaSpawn = 0, entreOleadas = 0, cadena = 0, cadenaT = 0, danoOleada = false;
let sacudida = 0, congelar = 0, nuevasCap = {}, recordNuevo = false, tiempo = 0, idM = 0;

function nuevoJugador() {
  return { x: W / 2, y: SUELO(), vx: 0, vy: 0, f: 1, suelo: true, saltos: 0, vidas: 3, inv: 0, atk: 0, atkCd: 0, redCd: 0, herido: 0, muerto: 0, coyote: 0, buffer: 0 };
}
function empezar() {
  P = nuevoJugador(); mons = []; balas = []; redes = []; parts = []; textos = [];
  puntos = 0; oleada = 0; cola = []; cadena = 0; cadenaT = 0; nuevasCap = {}; recordNuevo = false;
  pantalla = 'juego'; pausado = false; botones = []; datos.partidas++;
  siguienteOleada();
  musica(true);
}
function siguienteOleada() {
  oleada++; danoOleada = false;
  const jefe = oleada % 5 === 0;
  const disp = ORDEN_TIPOS.filter(k => TIPOS[k].desde <= oleada && TIPOS[k].rar !== 'mistica');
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
  if (!jefe && oleada >= 3 && Math.random() < 0.42) {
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
  (jefe ? SFX.jefe : SFX.oleada)();
}
function crearMonstruo(k) {
  if (k === 'JEFE') {
    const nivel = oleada / 5;
    return { id: ++idM, k, hoja: 'goblin_lord', alto: 116, w: 64, h: 104, x: Math.random() < 0.5 ? 70 : W - 70, y: -10, vx: 0, vy: 0,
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
    [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => tono(f, 0.18, 'triangle', 0.045), i * 80));
  }
  return m;
}

// ── Entrada: teclado + puntero (dedo y raton hacen todo) ──
const tecla = {};
const boton = { izq: false, der: false, salto: false, golpe: false, red: false };
let botones = [];   // { id, x, y, w, h, txt, accion?, mantener? }
function botonesJuego() {
  const r = vertical ? 44 : 34, B = [];
  if (vertical) {
    const y = AH + CTRL / 2;
    B.push({ id: 'izq', x: 44, y, r, txt: '◀' }, { id: 'der', x: 128, y, r, txt: '▶' },
      { id: 'golpe', x: W - 150, y: y + 22, r: r - 6, txt: L.golpe }, { id: 'red', x: W - 92, y: y - 38, r: r - 6, txt: L.red },
      { id: 'salto', x: W - 46, y: y + 22, r: r - 6, txt: L.salto });
  } else {
    const y = AH - 40, r2 = 30;
    B.push({ id: 'izq', x: 38, y, r: r2, txt: '◀' }, { id: 'der', x: 106, y, r: r2, txt: '▶' },
      { id: 'golpe', x: W - 150, y, r: r2, txt: L.golpe }, { id: 'red', x: W - 94, y: y - 52, r: r2, txt: L.red },
      { id: 'salto', x: W - 38, y, r: r2, txt: L.salto });
  }
  B.push({ id: 'pausa', x: W - 22, y: 22, r: 16, txt: 'II' });
  botonesTactiles = B;
}
let botonesTactiles = [], verTactil = true;   // se esconden si juegas con teclado
const punteros = new Map();
function aLogico(e) {
  const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) / escala, y: (e.clientY - r.top) / escala };
}
function botonEn(p) {
  if (pantalla === 'juego' && !pausado) {
    for (const b of botonesTactiles) if (Math.hypot(p.x - b.x, p.y - b.y) < b.r + 10) return b;
    return null;
  }
  for (const b of botones) if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return b;
  return null;
}
function recalcularBotones() {
  for (const k in boton) boton[k] = false;
  for (const b of punteros.values()) if (b && b.id in boton) boton[b.id] = true;
}
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); audio(); cv.focus(); verTactil = true;
  const b = botonEn(aLogico(e));
  punteros.set(e.pointerId, b);
  if (!b) return;
  if (pantalla === 'juego' && !pausado) {
    if (b.id === 'pausa') return ponerPausa(true);
    if (b.id === 'salto') saltar();
    if (b.id === 'golpe') atacar();
    if (b.id === 'red') lanzarRed();
    recalcularBotones();
  } else if (b.accion) { tono(600, 0.06, 'square', 0.03); b.accion(); }
});
cv.addEventListener('pointermove', e => {
  if (!punteros.has(e.pointerId) || pantalla !== 'juego') return;
  // Deslizar el dedo de ◀ a ▶ sin levantarlo.
  const b = botonEn(aLogico(e)), antes = punteros.get(e.pointerId);
  if (antes && (antes.id === 'izq' || antes.id === 'der') && b && (b.id === 'izq' || b.id === 'der')) { punteros.set(e.pointerId, b); recalcularBotones(); }
});
const soltar = e => { punteros.delete(e.pointerId); recalcularBotones(); };
cv.addEventListener('pointerup', soltar); cv.addEventListener('pointercancel', soltar); cv.addEventListener('pointerleave', soltar);
cv.addEventListener('contextmenu', e => e.preventDefault());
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
    if (k === 'escape' || k === 'p') ponerPausa(true);
  } else if (k === 'enter' || k === ' ') {
    const b = botones.find(b => b.principal); if (b) b.accion();
  } else if (k === 'escape' && pausado) ponerPausa(false);
});
window.addEventListener('keyup', e => { tecla[e.key.toLowerCase()] = false; });
window.addEventListener('blur', () => { for (const k in tecla) tecla[k] = false; punteros.clear(); recalcularBotones(); });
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
  if (P.suelo || P.coyote > 0) { P.vy = -560; P.suelo = false; P.coyote = 0; P.saltos = 1; SFX.salto(); polvo(P.x, P.y, 5); }
  else if (P.saltos < 2) { P.vy = -500; P.saltos = 2; SFX.salto(); polvo(P.x, P.y, 7, '#cdeccf'); }
  else P.buffer = 0.12;
}
function atacar() {
  if (!P || P.muerto || P.atkCd > 0) return;
  P.atk = 0.24; P.atkCd = 0.3;
  const x1 = P.f > 0 ? P.x : P.x - 52, x2 = P.f > 0 ? P.x + 52 : P.x;
  let dio = false;
  for (const m of mons) {
    if (m.muere || m.capt || m.nace > 0) continue;
    if (m.x + m.w / 2 > x1 && m.x - m.w / 2 < x2 && m.y > P.y - 52 && m.y - m.h < P.y + 4) { herirMonstruo(m); dio = true; }
  }
  if (dio) { SFX.golpe(); congelar = 0.045; } else tono(260, 0.05, 'triangle', 0.025, 200);
}
function lanzarRed() {
  if (!P || P.muerto || P.redCd > 0) return;
  P.redCd = 0.65; SFX.red();
  redes.push({ x: P.x + P.f * 16, y: P.y - 30, vx: P.f * 430 + P.vx * 0.3, vy: -130, vida: 0.5, gira: 0 });
}
function herirMonstruo(m) {
  m.flash = 0.12; m.vx += (m.x < P.x ? -1 : 1) * 120;
  sacudida = Math.max(sacudida, m.jefe ? 4 : 2.5);
  chispas(m.x, m.y - m.h / 2, m.jefe ? '#ffd84a' : '#ffffff', 6);
  if (m.jefe) {
    m.hp--;
    if (m.hp <= 0) matarJefe(m);
    return;
  }
  if (m.mareo > 0) {
    // Rematarlo: pocos puntos y se corta la cadena de capturas.
    m.muere = 0.5; ganar(50, m.x, m.y - m.h);
    if (cadena > 1) texto(m.x, m.y - m.h - 18, 'x' + cadena + ' ✗', '#aab', 12, 0.9);
    cadena = 0;
    chispas(m.x, m.y - m.h / 2, '#c084fc', 12);
    return;
  }
  m.hp--;
  if (m.hp <= 1) { m.mareo = 4.5; m.vx = 0; SFX.mareo(); texto(m.x, m.y - m.h - 8, '★', '#ffe27a', 16, 0.6); }
}
function matarJefe(m) {
  m.muere = 1.2; ganar(2000, m.x, m.y - m.h);
  sacudida = 10; congelar = 0.12;
  for (let i = 0; i < 40; i++) chispas(m.x + (Math.random() - 0.5) * 60, m.y - Math.random() * m.h, i % 2 ? '#ffd84a' : '#ffffff', 1);
  if (P.vidas < 5) { P.vidas++; texto(P.x, P.y - 70, L.vida, '#ff7a9a', 16, 1.2); SFX.vida(); }
  SFX.captura();
}
function capturar(m) {
  m.capt = 0.45; m.mareo = 0;
  cadena = Math.min(5, cadena + 1); cadenaT = 6;
  const base = TIPOS[m.k].pts * (m.furioso ? 2 : 1);
  ganar(base * cadena, m.x, m.y - m.h);
  texto(m.x, m.y - m.h - 26, L.capturado + (cadena > 1 ? ' x' + cadena : ''), '#7dffa8', cadena > 2 ? 18 : 15, 1.1);
  datos.cap[m.k] = (datos.cap[m.k] || 0) + 1;
  nuevasCap[m.k] = (nuevasCap[m.k] || 0) + 1;
  SFX.captura(); congelar = 0.07; sacudida = Math.max(sacudida, 3);
  for (let i = 0; i < 18; i++) chispas(m.x, m.y - m.h / 2, i % 3 ? '#ffe27a' : '#7dffa8', 1);
}
function ganar(n, x, y) { puntos += n; texto(x, y, '+' + n, '#ffffff', 12, 0.8); }
function danarJugador(desdeX) {
  if (P.inv > 0 || P.muerto) return;
  P.vidas--; P.inv = 1.4; P.herido = 0.35; danoOleada = true;
  P.vx = (P.x < desdeX ? -1 : 1) * 260; P.vy = -280; P.suelo = false;
  sacudida = 7; congelar = 0.08; SFX.dano();
  if (navigator.vibrate && !SDK.yt) { try { navigator.vibrate(60); } catch (e) {} }
  if (P.vidas <= 0) { P.muerto = 1.4; SFX.muere(); musica(false); }
}

// ── Particulas y textos ──
function chispas(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 180;
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, vida: 0.4 + Math.random() * 0.4, t: 0, color, tam: 2 + Math.random() * 2 });
  }
}
function polvo(x, y, n, color) {
  for (let i = 0; i < n; i++) parts.push({ x: x + (Math.random() - 0.5) * 16, y: y - 2, vx: (Math.random() - 0.5) * 80, vy: -20 - Math.random() * 40, vida: 0.35, t: 0, color: color || '#d8c7a0', tam: 2 });
}
function texto(x, y, txt, color, tam, vida) { textos.push({ x, y, txt, color, tam, vida: vida || 1, t: 0 }); }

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
  if (congelar > 0) { congelar -= dt; return; }
  sacudida = Math.max(0, sacudida - dt * 30);
  for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; }
  parts = parts.filter(p => p.t < p.vida);
  for (const t of textos) { t.t += dt; t.y -= 26 * dt; }
  textos = textos.filter(t => t.t < t.vida);
  if (pantalla !== 'juego') return;

  // Jugador
  const izq = tecla.arrowleft || tecla.a || boton.izq, der = tecla.arrowright || tecla.d || boton.der;
  if (P.muerto) {
    P.muerto -= dt;
    if (P.muerto <= 0) terminar();
  } else {
    const quiere = (der ? 1 : 0) - (izq ? 1 : 0);
    if (quiere) P.f = quiere;
    const obj = quiere * 200;
    const acel = P.suelo ? 1800 : 1100;
    if (P.herido <= 0) P.vx += Math.max(-acel * dt, Math.min(acel * dt, obj - P.vx));
  }
  P.inv = Math.max(0, P.inv - dt); P.atk = Math.max(0, P.atk - dt); P.atkCd = Math.max(0, P.atkCd - dt);
  P.redCd = Math.max(0, P.redCd - dt); P.herido = Math.max(0, P.herido - dt); P.coyote = Math.max(0, P.coyote - dt);
  P.buffer = Math.max(0, P.buffer - dt);
  const yAntes = P.y;
  P.vy = Math.min(900, P.vy + 1500 * dt);
  P.x += P.vx * dt; P.y += P.vy * dt;
  P.x = Math.max(12, Math.min(W - 12, P.x));
  const bajando = tecla.arrowdown || tecla.s;
  const pl = P.vy >= 0 ? sobrePlataforma(P.x, yAntes, P.y, 16) : null;
  if (pl && !(bajando && !pl.suelo)) {
    if (!P.suelo) polvo(P.x, pl.y, 3);
    P.y = pl.y; P.vy = 0; P.suelo = true; P.saltos = 0;
    if (P.buffer > 0) { P.buffer = 0; saltar(); }
  } else if (P.suelo) { P.suelo = false; P.coyote = 0.09; P.saltos = 1; }

  // Oleadas
  if (cadenaT > 0) { cadenaT -= dt; if (cadenaT <= 0) cadena = 0; }
  if (entreOleadas > 0) { entreOleadas -= dt; if (entreOleadas <= 0) siguienteOleada(); }
  else if (cola.length) {
    esperaSpawn -= dt;
    const tope = Math.min(9, 3 + Math.floor(oleada / 2));
    const vivos = mons.filter(m => !m.muere && !m.capt).length;
    if (esperaSpawn <= 0 && vivos < tope) {
      const m = crearMonstruo(cola.shift()); m.nace = 0.35; mons.push(m);
      esperaSpawn = Math.max(0.5, 1.3 - oleada * 0.05);
    }
  } else if (!mons.length && !P.muerto) {
    ganar(300 + oleada * 50, W / 2, AH * 0.45);
    texto(W / 2, AH * 0.38, L.limpia, '#7dffa8', 22, 1.6);
    if (!danoOleada) { puntos += 500; texto(W / 2, AH * 0.46, L.perfecta, '#ffe27a', 16, 1.6); }
    if (oleada % 3 === 0 && P.vidas < 5) { P.vidas++; texto(P.x, P.y - 70, L.vida, '#ff7a9a', 16, 1.2); SFX.vida(); }
    entreOleadas = 2.2;
    guardarDatos();
  }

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
        if (m.jefe) { m.f = P.x > m.x ? 1 : -1; }
        const obj = quieto ? 0 : m.f * m.vel;
        m.vx += (obj - m.vx) * Math.min(1, dt * 6);
      } else m.vx *= 0.85;
      m.x += m.vx * dt; m.y += m.vy * dt;
      if (m.x < 14) { m.x = 14; m.f = 1; } if (m.x > W - 14) { m.x = W - 14; m.f = -1; }
      const p = m.vy >= 0 ? sobrePlataforma(m.x, yA, m.y, 8) : null;
      if (p) {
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
      if (!m.jefe && !quieto && m.suelo && Math.random() < dt * 0.4) m.f = P.x > m.x ? 1 : -1;
    }
    if (m.jefe) {
      m.tiro -= dt;
      if (m.tiro <= 0 && !P.muerto) {
        m.tiro = Math.max(1.1, 2.4 - oleada * 0.03);
        const T = 0.9, sx = m.x + m.f * 20, sy = m.y - m.h * 0.7;
        balas.push({ x: sx, y: sy, vx: (P.x - sx) / T, vy: (P.y - 20 - sy - 0.5 * 900 * T * T) / T, vida: 2.5 });
        tono(160, 0.12, 'square', 0.04, 110);
      }
    }
    // Toca al duende
    if (!quieto && !(m.nace > 0) && !P.muerto && Math.abs(m.x - P.x) < m.w / 2 + 9 && m.y - m.h < P.y - 6 && m.y > P.y - 46) danarJugador(m.x);
  }
  tickCriaturas(dt);
  mons = mons.filter(m => !(m.muere !== undefined && m.muere <= 0) && !(m.capt !== undefined && m.capt <= 0));

  // Redes
  for (const r of redes) {
    r.vida -= dt; r.gira += dt * 14; r.x += r.vx * dt; r.y += r.vy * dt; r.vy += 600 * dt;
    for (const m of mons) {
      if (m.muere || m.capt || r.vida <= 0) continue;
      if (Math.abs(m.x - r.x) < m.w / 2 + 12 && r.y > m.y - m.h - 10 && r.y < m.y + 8) {
        r.vida = 0;
        if (m.jefe) { texto(m.x, m.y - m.h - 10, L.grande, '#ffb4b4', 12, 1); SFX.rebota(); }
        else if (m.mareo > 0) capturar(m);
        else { texto(m.x, m.y - m.h - 10, L.escapo, '#ffd0a0', 11, 0.9); SFX.rebota(); chispas(r.x, r.y, '#bbbbbb', 5); }
      }
    }
  }
  redes = redes.filter(r => r.vida > 0 && r.x > -30 && r.x < W + 30);

  // Rocas del jefe
  for (const b of balas) {
    b.vida -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 900 * dt;
    if (b.y > SUELO()) { b.vida = 0; polvo(b.x, SUELO(), 6, '#a08060'); }
    if (!P.muerto && Math.hypot(b.x - P.x, b.y - (P.y - 20)) < 18) { b.vida = 0; danarJugador(b.x); }
  }
  balas = balas.filter(b => b.vida > 0);
}

// Comportamientos propios de las criaturas (desvanecerse, misticas que se van solas).
let destello = 0;
function tickCriaturas(dt) {
  destello = Math.max(0, destello - dt);
  for (const m of mons) {
    if (m.muere || m.capt || m.jefe) continue;
    const d = TIPOS[m.k];
    if (d.desv) m.hoja = m.mareo <= 0 && Math.sin(m.t * 1.4 + m.id) > 0.3 ? d.hoja + '_t' : d.hoja;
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
      tono(1175, 0.25, 'triangle', 0.04, 600);
    }
  }
}

function terminar() {
  pantalla = 'fin';
  if (puntos > datos.mejor) { datos.mejor = puntos; recordNuevo = true; }
  guardarDatos();
  SDK.puntaje(puntos);
  armarBotones();
}

// ── Dibujo ──
function dibujarFondo() {
  const e = ESCENAS[Math.floor(Math.max(0, oleada - 1) / 5) % ESCENAS.length];
  const f = IMG['f_' + e], c = IMG['c_' + e];
  g.fillStyle = '#0b1a12'; g.fillRect(0, 0, W, H);
  if (f) { const s = Math.max(W / f.width, AH / f.height); g.drawImage(f, (W - f.width * s) / 2, AH - f.height * s, f.width * s, f.height * s); }
  if (c) { const s = (AH * 0.45) / c.height; const cw = c.width * s; for (let x = -((tiempo * 6) % cw); x < W; x += cw) g.drawImage(c, x, AH - c.height * s - 20, cw, c.height * s); }
  g.fillStyle = 'rgba(5,15,10,.25)'; g.fillRect(0, 0, W, AH);
  // Cielo con un poco de luz arriba (en vertical sobra mucho fondo oscuro).
  const cielo = g.createLinearGradient(0, 0, 0, AH * 0.6);
  cielo.addColorStop(0, 'rgba(70,140,120,.35)'); cielo.addColorStop(1, 'rgba(70,140,120,0)');
  g.fillStyle = cielo; g.fillRect(0, 0, W, AH * 0.6);
  for (let i = 0; i < 24; i++) { const x = (i * 97.3) % W, y = (i * 53.7) % (AH * 0.45); g.fillStyle = 'rgba(220,255,235,' + (0.25 + 0.25 * Math.sin(tiempo * 2 + i)) + ')'; g.fillRect(x, y, 1.5, 1.5); }
}
function dibujarPlataformas() {
  for (const p of plataformas) {
    if (p.suelo) {
      g.fillStyle = '#3b2a1a'; g.fillRect(0, p.y, W, AH - p.y);
      g.fillStyle = '#4caf50'; g.fillRect(0, p.y, W, 5); g.fillStyle = '#2e7d32'; g.fillRect(0, p.y + 5, W, 3);
      g.fillStyle = 'rgba(0,0,0,.18)'; for (let x = 0; x < W; x += 22) g.fillRect(x + ((x / 22) % 2) * 8, p.y + 13, 8, 4);
      continue;
    }
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(p.x + 4, p.y + 4, p.w, 14);
    g.fillStyle = '#6d4c2f'; g.fillRect(p.x, p.y, p.w, 14);
    g.fillStyle = '#56c25b'; g.fillRect(p.x, p.y, p.w, 4);
    g.fillStyle = '#8a6440'; for (let x = p.x + 6; x < p.x + p.w - 6; x += 18) g.fillRect(x, p.y + 7, 8, 3);
  }
}
function dibujarMonstruo(m) {
  if (dibujarCriatura(m)) return;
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
    g.arc(m.x, m.y - m.h / 2, m.w * 0.55 + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (m.mareo / 4.5)); g.stroke();
  }
  // Barra de vida (jefe arriba de la pantalla; los demas, puntitos).
  if (!m.jefe && !m.muere && !m.capt && !quieto && m.hp < m.hpMax) {
    for (let i = 0; i < m.hpMax - 1; i++) { g.fillStyle = i < m.hp - 1 ? '#ff5566' : 'rgba(0,0,0,.4)'; g.fillRect(m.x - (m.hpMax - 1) * 4 + i * 8, m.y - m.h - 8, 6, 3); }
  }
}
// Extras de las criaturas antes del dibujo normal. Devuelve true si ya la dibujo entera (misticas).
function dibujarCriatura(m) {
  if (destello > 0 && m.mistica) { g.fillStyle = 'rgba(255,250,220,' + (destello * 1.6).toFixed(3) + ')'; g.fillRect(-10, -10, W + 20, AH + 20); }
  if (m.mistica) { dibujarMistica(m); return true; }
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
// Mistica: imagen fija animada por codigo (rebote, respiracion, inclinacion, flotar) con aura.
function dibujarMistica(m) {
  const d = TIPOS[m.k], img0 = IMG['ms_' + m.k], col = RAREZA_M[d.r].color;
  if (!img0) return;
  let img = img0;
  if (m.flash > 0) img = tenida('ms_' + m.k, '#ffffff', 0.85) || img0;
  else if (m.furioso) img = tenida('ms_' + m.k, '#ff1133', 0.3) || img0;
  const quieto = m.mareo > 0, movil = !quieto && !m.muere && !m.capt;
  let sx = 1, sy = 1, alpha = 1, yOff = 0, rot = 0;
  if (m.nace > 0) { const k = 1 - m.nace / 0.35; sx = sy = k; alpha = k; }
  if (m.capt) { const k = m.capt / 0.45; sx = sy = k; yOff = (1 - k) * 18; alpha = k; }
  if (m.muere) { const k = Math.max(0, m.muere / 0.5); alpha = k; if (m.huyo) { yOff = -(1 - k) * 30; sx = sy = 1 + (1 - k) * 0.3; } else sy = 0.6 + k * 0.4; }
  // A punto de irse: parpadea.
  if (movil && m.queda < 3 && Math.floor(m.t * 8) % 2) alpha *= 0.55;
  const resp = 1 + Math.sin(m.t * 3.2) * 0.035;            // respiracion
  sx *= 2 - resp; sy *= resp;
  const anda = Math.abs(m.vx) > 15;
  if (movil) {
    if (m.vuela || d.anda === 'flota') { yOff += Math.sin(m.t * 3 + m.id) * 4 - (d.anda === 'flota' ? 6 : 0); rot = Math.max(-0.25, Math.min(0.25, m.vx / 500)); }
    else if (anda && (d.anda === 'corre' || d.anda === 'camina')) {
      const fase = m.t * (d.anda === 'corre' ? 16 : 11);
      yOff -= Math.abs(Math.sin(fase)) * (d.anda === 'corre' ? 5 : 3);  // rebote al andar
      rot = Math.sin(fase) * 0.07 + Math.sign(m.vx) * 0.05;
    } else if (d.anda === 'rebota' && m.suelo) { const s = Math.abs(Math.sin(m.t * 6)); yOff -= s * 5; sy *= 0.92 + s * 0.12; sx *= 1.06 - s * 0.1; }
    if (!m.vuela && !m.suelo) { sy *= 1.08; sx *= 0.94; }   // estirado en el aire
  }
  const tam = m.alto * 1.12;
  // Sombra
  g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath();
  const ys = m.vuela ? (plataformaDebajo(m.x, m.y) || SUELO()) : m.y;
  g.ellipse(m.x, ys, m.w * 0.5 * Math.abs(sx), 4, 0, 0, Math.PI * 2); g.fill();
  // Aura del color de su rareza
  const cy = m.y + yOff - tam * 0.45, ra = tam * (0.85 + 0.1 * Math.sin(m.t * 4));
  g.save(); g.globalAlpha = alpha;
  const rg = g.createRadialGradient(m.x, cy, 3, m.x, cy, ra);
  rg.addColorStop(0, col + '88'); rg.addColorStop(0.55, col + '30'); rg.addColorStop(1, col + '00');
  g.fillStyle = rg; g.fillRect(m.x - ra, cy - ra, ra * 2, ra * 2);
  // Anillo de runas girando
  g.strokeStyle = col + 'aa'; g.lineWidth = 1.5; g.setLineDash([3, 5]); g.lineDashOffset = -m.t * 20;
  g.beginPath(); g.ellipse(m.x, m.y - 2, m.w * 0.75, 5, 0, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
  const tiembla = quieto && m.mareo < 1 ? (Math.random() - 0.5) * 3 : 0;
  g.translate(m.x + tiembla, m.y + yOff);
  const mira = (d.mira || 1) * (m.f > 0 ? 1 : -1);
  g.rotate(rot + (quieto ? Math.sin(m.t * 6) * 0.1 : 0));
  g.scale(mira * sx, sy);
  g.imageSmoothingEnabled = true;
  g.drawImage(img, -tam / 2, -tam, tam, tam);
  g.imageSmoothingEnabled = false;
  g.restore();
  // Estrellitas de mareo + anillo del tiempo que le queda (mareo corto).
  if (quieto && !m.capt && !m.muere) {
    const ey = m.y - m.h - 12;
    for (let i = 0; i < 3; i++) { const a = m.t * 5 + i * 2.1; estrella(m.x + Math.cos(a) * 15, ey + Math.sin(a) * 4, 4, m.mareo < 1 && Math.floor(m.t * 8) % 2 ? '#ff8866' : '#ffe27a'); }
    g.strokeStyle = 'rgba(125,255,168,.85)'; g.lineWidth = 2; g.beginPath();
    g.arc(m.x, m.y - m.h / 2, m.w * 0.55 + 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (m.mareo / MISTICA_MAREO)); g.stroke();
  }
  if (movil && m.hp < m.hpMax) {
    for (let i = 0; i < m.hpMax - 1; i++) { g.fillStyle = i < m.hp - 1 ? col : 'rgba(0,0,0,.4)'; g.fillRect(m.x - (m.hpMax - 1) * 4 + i * 8, m.y - m.h - 10, 6, 3); }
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
function dibujarDuende() {
  const img = IMG.duende; if (!img || !P) return;
  let lista = ANIM.reposo, vel = 7, idx;
  if (P.muerto) idx = ANIM.muere[Math.min(2, Math.floor((1.4 - P.muerto) / 0.2))];
  else if (P.atk > 0) idx = ANIM.ataca[Math.min(4, Math.floor((1 - P.atk / 0.24) * 5))];
  else if (P.herido > 0) idx = ANIM.herido[Math.floor(tiempo * 12) % 3];
  else { if (Math.abs(P.vx) > 20 || !P.suelo) { lista = ANIM.camina; vel = 12; } idx = lista[Math.floor(tiempo * vel) % lista.length]; }
  if (P.inv > 0 && !P.muerto && Math.floor(tiempo * 20) % 2) return;
  const alto = 40 / ANIM.pie, ancho = alto * ANIM.cw / ANIM.ch;
  g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(P.x, plataformaDebajo(P.x, P.y - 1) || P.y, 11, 3.5, 0, 0, Math.PI * 2); g.fill();
  g.save(); g.translate(P.x, P.y + 1); if (P.f < 0) g.scale(-1, 1);
  if (!P.suelo) g.scale(0.94, 1.06);
  g.drawImage(img, idx * ANIM.cw, 0, ANIM.cw, ANIM.ch, -ancho / 2, -alto, ancho, alto);
  g.restore();
  // Tajo del golpe
  if (P.atk > 0.08 && !P.muerto) {
    const k = 1 - (P.atk - 0.08) / 0.16;
    g.save(); g.translate(P.x + P.f * 22, P.y - 24); g.scale(P.f, 1);
    g.strokeStyle = 'rgba(255,255,255,' + (0.9 - k * 0.6) + ')'; g.lineWidth = 4;
    g.beginPath(); g.arc(0, 0, 26, -1.2 + k * 0.6, 0.9 + k * 0.6); g.stroke(); g.restore();
  }
}
function dibujarRed(r) {
  g.save(); g.translate(r.x, r.y); g.rotate(r.gira);
  g.strokeStyle = '#f5e6c8'; g.lineWidth = 1.5;
  g.beginPath(); g.arc(0, 0, 11, 0, Math.PI * 2); g.stroke();
  g.beginPath(); for (let i = -1; i <= 1; i++) { g.moveTo(i * 6, -10); g.lineTo(i * 6, 10); g.moveTo(-10, i * 6); g.lineTo(10, i * 6); } g.stroke();
  g.restore();
}
function letra(txt, x, y, tam, color, alin, borde) {
  g.font = '900 ' + tam + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  g.textAlign = alin || 'center'; g.textBaseline = 'middle';
  g.lineJoin = 'round'; g.lineWidth = Math.max(3, tam / 5); g.strokeStyle = borde || '#0b130e';
  g.strokeText(txt, x, y); g.fillStyle = color; g.fillText(txt, x, y);
}
function corazon(x, y, lleno) {
  g.fillStyle = lleno ? '#ff4d6d' : 'rgba(255,255,255,.18)';
  g.beginPath(); g.moveTo(x, y + 6); g.bezierCurveTo(x - 10, y - 1, x - 5, y - 9, x, y - 4); g.bezierCurveTo(x + 5, y - 9, x + 10, y - 1, x, y + 6); g.fill();
}
function dibujarHUD() {
  letra(String(puntos), 12, 20, 18, '#ffffff', 'left');
  for (let i = 0; i < Math.max(3, P.vidas); i++) corazon(20 + i * 20, 44, i < P.vidas);
  letra(L.oleada + ' ' + oleada, W / 2, 18, 13, '#ffe27a');
  if (cadena > 1) {
    letra('COMBO x' + cadena, W / 2, 38, 14 + cadena, '#7dffa8');
    g.fillStyle = 'rgba(125,255,168,.6)'; g.fillRect(W / 2 - 30, 50, 60 * Math.max(0, cadenaT / 6), 3);
  }
  const jefe = mons.find(m => m.jefe && !m.muere);
  if (jefe) {
    const bw = Math.min(260, W * 0.6);
    g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(W / 2 - bw / 2, 60, bw, 8);
    g.fillStyle = '#ffd84a'; g.fillRect(W / 2 - bw / 2, 60, bw * jefe.hp / jefe.hpMax, 8);
  }
}
function dibujarControles() {
  if (vertical) { g.fillStyle = '#0d1f16'; g.fillRect(0, AH, W, CTRL); g.fillStyle = '#1f3d2b'; g.fillRect(0, AH, W, 2); }
  for (const b of botonesTactiles) {
    if (!verTactil && b.id !== 'pausa') continue;
    const activo = boton[b.id];
    const listo = b.id === 'red' ? P.redCd <= 0 : b.id === 'golpe' ? P.atkCd <= 0 : true;
    g.globalAlpha = vertical ? 1 : 0.45;
    g.fillStyle = activo ? 'rgba(125,255,168,.45)' : b.id === 'red' ? 'rgba(255,226,122,.22)' : 'rgba(255,255,255,.14)';
    g.beginPath(); g.arc(b.x, b.y, b.r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = b.id === 'red' ? 'rgba(255,226,122,.8)' : 'rgba(255,255,255,.45)'; g.lineWidth = 2; g.stroke();
    if (!listo) { g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(b.x, b.y, b.r, 0, Math.PI * 2); g.fill(); }
    letra(b.txt, b.x, b.y + 1, b.id === 'izq' || b.id === 'der' ? 20 : b.id === 'pausa' ? 11 : 11, '#ffffff');
    g.globalAlpha = 1;
  }
}
function capaTitulo() {
  return vertical ? { t: H * 0.12, base: H * 0.36, spr: 64, ayuda: H * 0.41, jugar: H * 0.56, col: H * 0.56 + 58 }
    : { t: 54, base: 150, spr: 48, ayuda: 168, jugar: 222, col: 274 };
}
function botonUI(id, txt, cx, y, w, h, accion, principal, chico) {
  const b = { id, txt, x: cx - w / 2, y, w, h, accion, principal, chico };
  botones.push(b);
  return b;
}
function pintarBotones() {
  for (const b of botones) {
    g.fillStyle = b.principal ? '#2fbf71' : 'rgba(255,255,255,.12)';
    g.beginPath(); g.roundRect ? g.roundRect(b.x, b.y, b.w, b.h, 10) : g.rect(b.x, b.y, b.w, b.h); g.fill();
    g.strokeStyle = b.principal ? '#b9ffd5' : 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.stroke();
    letra(b.txt, b.x + b.w / 2, b.y + b.h / 2 + 1, b.principal ? 18 : b.chico ? 11 : 14, '#ffffff');
  }
}
function armarBotones() {
  botones = [];
  const cx = W / 2, bw = Math.min(220, W - 60);
  if (pantalla === 'titulo') {
    const c = capaTitulo();
    botonUI('jugar', L.jugar, cx, c.jugar, bw, 46, empezar, true);
    botonUI('col', L.coleccion, cx, c.col, bw, 38, () => { pantalla = 'coleccion'; armarBotones(); });
    if (!SDK.yt) botonUI('son', L.sonido + ': ' + (sonido ? L.si : L.no), W - 56, 6, 96, 24, () => {
      sonido = !sonido; try { localStorage.setItem('dq_mmo_sonido', sonido ? '1' : '0'); } catch (e) {}
      if (!sonido && ac) ac.suspend().catch(() => {}); armarBotones();
    }, false, true);
  } else if (pantalla === 'fin') {
    const y0 = H * (vertical ? 0.66 : 0.6);
    botonUI('otra', L.otra, cx, y0, bw, 44, empezar, true);
    botonUI('menu', L.menu, cx, y0 + 54, bw, 36, irTitulo);
    if (!SDK.yt) botonUI('mmo', L.mmo + ' →', cx, y0 + 98, bw, 32, () => { location.href = '/?utm_source=cazador'; });
  } else if (pantalla === 'coleccion') {
    const c = capaColeccion();
    colPag = Math.min(colPag, c.pags - 1);
    botonUI('volver', L.volver, cx, H - 60, Math.min(bw, W - 150), 40, irTitulo, true);
    if (c.pags > 1) {
      botonUI('ant', '◀', 38, H - 60, 56, 40, () => { colPag = (colPag + c.pags - 1) % c.pags; armarBotones(); });
      botonUI('sig', '▶', W - 38, H - 60, 56, 40, () => { colPag = (colPag + 1) % c.pags; armarBotones(); });
    }
    botones.w0 = W; botones.h0 = H;
  } else if (pausado) {
    botonUI('seguir', L.seguir, cx, H * 0.48, bw, 44, () => { ponerPausa(false); botones = []; }, true);
    botonUI('menu', L.menu, cx, H * 0.48 + 54, bw, 36, () => { pausado = false; irTitulo(); });
  }
}
function irTitulo() { pantalla = 'titulo'; pausado = false; musica(false); P = null; mons = []; balas = []; redes = []; oleada = 0; armarBotones(); }

function retrato(k, cx, cy, alto, visto) {
  if (TIPOS[k].mascota) {
    const im = visto ? IMG['ms_' + k] : tenida('ms_' + k, '#1b2a22', 1), tam = alto * 1.15;
    if (!im) return;
    g.save(); g.imageSmoothingEnabled = true; g.drawImage(im, cx - tam / 2, cy - tam, tam, tam); g.restore();
    g.imageSmoothingEnabled = false;
    return;
  }
  const d = TIPOS[k], hoja = HOJAS[d.hoja], img = visto ? IMG['sh_' + d.hoja] : tenida('sh_' + d.hoja, '#1b2a22', 1);
  if (!img) return;
  const e = alto / hoja.ideal, dw = hoja.fw * e, dh = hoja.fh * e;
  g.save(); g.translate(cx, cy); if (hoja.izq) g.scale(-1, 1);
  g.drawImage(img, hoja.mov[1] * hoja.fw, hoja.mov[0] * hoja.fh, hoja.fw, hoja.fh, -dw / 2, -dh, dw, dh); g.restore();
}
function dibujarTitulo() {
  dibujarFondo();
  g.fillStyle = 'rgba(5,12,8,.45)'; g.fillRect(0, 0, W, H);
  const c = capaTitulo(), y = c.t;
  letra(L.titulo, W / 2, y, vertical ? 30 : 36, '#ffe27a', 'center', '#3a1d00');
  letra(L.sub, W / 2, y + 32, 13, '#d8ffe6');
  // Duende y un monstruo mareado de muestra
  const img = IMG.duende;
  if (img) {
    const alto = c.spr / ANIM.pie, ancho = alto * ANIM.cw / ANIM.ch, idx = ANIM.reposo[Math.floor(tiempo * 6) % 3];
    g.drawImage(img, idx * ANIM.cw, 0, ANIM.cw, ANIM.ch, W / 2 - 56 - ancho / 2, c.base + 6 - alto, ancho, alto);
  }
  retrato('goblin', W / 2 + 56, c.base, c.spr * 0.9, true);
  for (let i = 0; i < 3; i++) { const a = tiempo * 5 + i * 2.1; estrella(W / 2 + 56 + Math.cos(a) * 14, c.base - c.spr * 0.95 + Math.sin(a) * 4, 4, '#ffe27a'); }
  const ay = c.ayuda;
  letra('1. ' + L.ayuda1, W / 2, ay, 11, '#ffffff');
  letra('2. ' + L.ayuda2, W / 2, ay + 16, 11, '#ffffff');
  letra('3. ' + L.ayuda3, W / 2, ay + 32, 11, '#ffffff');
  if (datos.mejor) letra(L.mejor + ': ' + datos.mejor, 12, 20, 13, '#ffe27a', 'left');
  if (!vertical) letra(L.teclas, W / 2, H - 14, 10, 'rgba(255,255,255,.7)');
  pintarBotones();
}
function dibujarColeccion() {
  dibujarFondo();
  g.fillStyle = 'rgba(5,12,8,.7)'; g.fillRect(0, 0, W, H);
  // Si giraron la pantalla, los botones se rehacen con las medidas nuevas.
  if (botones.w0 !== W || botones.h0 !== H) armarBotones();
  letra(L.coleccion, W / 2, 24, 22, '#ffe27a');
  const total = ORDEN_TIPOS.reduce((s, k) => s + (datos.cap[k] || 0), 0);
  const vistos = ORDEN_TIPOS.filter(k => datos.cap[k]).length;
  const ms = ORDEN_TIPOS.filter(k => TIPOS[k].mascota), msV = ms.filter(k => datos.cap[k]).length;
  letra(vistos + '/' + ORDEN_TIPOS.length + ' · ' + total + ' ' + L.atrapados + ' · ' + tc('misticas') + ' ' + msV + '/' + ms.length, W / 2, 46, 11, '#d8ffe6');
  const c = capaColeccion(), x0 = W / 2 - c.cols * c.cw / 2;
  ORDEN_TIPOS.slice(colPag * c.porPag, (colPag + 1) * c.porPag).forEach((k, i) => {
    const d = TIPOS[k], cx = x0 + (i % c.cols) * c.cw + c.cw / 2, cy = c.y0 + Math.floor(i / c.cols) * c.ch;
    const n = datos.cap[k] || 0, x = cx - c.cw / 2 + 3, w = c.cw - 6, h = c.ch - 6;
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
  g.fillStyle = 'rgba(5,12,8,.72)'; g.fillRect(0, 0, W, H);
  const y = H * 0.18;
  letra(L.fin, W / 2, y, 30, '#ff6b81');
  letra(L.puntos + ': ' + puntos, W / 2, y + 42, 22, '#ffffff');
  letra(recordNuevo ? L.nuevoRecord : L.mejor + ': ' + datos.mejor, W / 2, y + 70, 14, '#ffe27a');
  letra(L.oleada + ' ' + oleada, W / 2, y + 92, 12, '#d8ffe6');
  const nuevas = Object.keys(nuevasCap);
  if (nuevas.length) {
    letra(L.nuevas, W / 2, y + 118, 11, '#7dffa8');
    const n = Math.min(nuevas.length, vertical ? 4 : 6), cw = 52;
    nuevas.slice(0, n).forEach((k, i) => {
      const cx = W / 2 - (n - 1) * cw / 2 + i * cw;
      retrato(k, cx, y + 170, 34, true);
      letra('x' + nuevasCap[k], cx + 14, y + 140, 10, '#ffffff');
    });
  }
  pintarBotones();
}
function dibujarPausa() {
  g.fillStyle = 'rgba(5,12,8,.65)'; g.fillRect(0, 0, W, H);
  letra(L.pausa, W / 2, H * 0.32, 30, '#ffffff');
  if (!botones.length) armarBotones();
  pintarBotones();
}
function dibujar() {
  g.save();
  if (sacudida > 0) g.translate((Math.random() - 0.5) * sacudida, (Math.random() - 0.5) * sacudida);
  if (pantalla === 'carga') {
    g.fillStyle = '#0b1a12'; g.fillRect(-10, -10, W + 20, H + 20);
    letra('DUENDE QUEST', W / 2, H / 2 - 10, 22, '#ffe27a'); letra('...', W / 2, H / 2 + 20, 16, '#d8ffe6');
  } else if (pantalla === 'titulo') dibujarTitulo();
  else if (pantalla === 'coleccion') dibujarColeccion();
  else {
    dibujarFondo(); dibujarPlataformas();
    for (const m of mons) dibujarMonstruo(m);
    for (const b of balas) { g.fillStyle = '#7a5a3a'; g.beginPath(); g.arc(b.x, b.y, 7, 0, Math.PI * 2); g.fill(); g.fillStyle = '#a07a50'; g.fillRect(b.x - 3, b.y - 4, 3, 3); }
    if (P) dibujarDuende();
    for (const r of redes) dibujarRed(r);
    for (const p of parts) { g.globalAlpha = 1 - p.t / p.vida; g.fillStyle = p.color; g.fillRect(p.x - p.tam / 2, p.y - p.tam / 2, p.tam, p.tam); }
    g.globalAlpha = 1;
    for (const t of textos) { g.globalAlpha = Math.min(1, 2 * (1 - t.t / t.vida)); letra(t.txt, t.x, t.y, t.tam, t.color); }
    g.globalAlpha = 1;
    if (P) { dibujarHUD(); if (pantalla === 'juego') dibujarControles(); }
    if (pantalla === 'fin') dibujarFin();
    else if (pausado) dibujarPausa();
  }
  g.restore();
}

// ── Bucle con paso fijo de 60 Hz ──
let ultimo = 0, acum = 0, primer = false, rafId = 0;
function bucle(t) {
  rafId = requestAnimationFrame(bucle);
  const dt = Math.min(0.2, (t - (ultimo || t)) / 1000); ultimo = t;
  if (!pausado) {
    acum += dt;
    while (acum >= PASO) { actualizar(PASO); acum -= PASO; }
  }
  dibujar();
  if (!primer) { primer = true; SDK.primerCuadro(); }
}

// YouTube pausa/reanuda; en la web, al cambiar de pestaña.
if (yt) {
  try { yt.system.onPause(() => { if (pantalla === 'juego') ponerPausa(true); else if (ac) ac.suspend().catch(() => {}); musica(false); cancelAnimationFrame(rafId); rafId = 0; }); } catch (e) {}
  try { yt.system.onResume(() => { ultimo = 0; if (!rafId) rafId = requestAnimationFrame(bucle); if (pantalla === 'juego') { botones = []; armarBotones(); } }); } catch (e) {}
  try { yt.system.onAudioEnabledChange(on => { sonido = !!on; if (!on && ac) ac.suspend().catch(() => {}); else audio(); musica(pantalla === 'juego' && sonido); }); } catch (e) {}
} else {
  document.addEventListener('visibilitychange', () => { if (document.hidden && pantalla === 'juego') ponerPausa(true); });
}

async function iniciar() {
  medir();
  rafId = requestAnimationFrame(bucle);
  const [idioma, guardado] = await Promise.all([SDK.idioma(), SDK.cargar()]);
  L = String(idioma || 'en').toLowerCase().startsWith('es') ? T.es : T.en;
  document.documentElement.lang = L === T.es ? 'es' : 'en';
  try { const d = JSON.parse(guardado || '{}'); if (d && d.v === 1) datos = { v: 1, mejor: +d.mejor || 0, cap: d.cap && typeof d.cap === 'object' ? d.cap : {}, partidas: +d.partidas || 0 }; } catch (e) {}
  await Promise.all(cargas);
  sonido = SDK.sonidoActivo();
  botonesJuego();
  pantalla = 'titulo'; armarBotones();
  SDK.listo();
  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
    window.__caz = { get P() { return P; }, get mons() { return mons; }, get pantalla() { return pantalla; }, get puntos() { return puntos; },
      get oleada() { return oleada; }, get datos() { return datos; }, empezar, atacar, lanzarRed, saltar, siguienteOleada, crearMonstruo,
      ponerMons(a) { mons = a; }, paso(n) { for (let i = 0; i < n; i++) actualizar(PASO); dibujar(); }, get balas() { return balas; }, ponerOleada(n) { oleada = n; }, vaciarCola() { cola = []; } };
  }
}
iniciar();
})();
