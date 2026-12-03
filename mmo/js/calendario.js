// ═══════════════════════════════════════════════════════
// DUENDE QUEST — calendario oficial de festividades del Peru
//
// Datos puros, sin imports: los leen el servidor (functions/mmo/calendario.js),
// el 2D y el 3D. QUE fiesta hay lo decide el SERVIDOR con su reloj, en dias de
// America/Lima (UTC-5 todo el año: Peru no cambia la hora); el cliente solo
// pinta los ids que le llegan en { t: 'fiesta' }.
//
// Para añadir una fiesta basta una fila:
//   ini / fin   [mes, dia] incluidos (puede cruzar el año: diciembre -> enero)
//   pascua      [de, a] en dias contados desde el Domingo de Pascua (Semana Santa)
//   amb         ambiente que se enciende: nieve, luces, arbol, banderas, incas
//               (arcoiris), fuegos (solo de noche), papel (confeti), velas, sol, hojas
//   npc         traje de los vecinos: papanoel | andino | inca | bruja | criollo | carnaval | morado
//   jefe        nombre del elite tematico; fi: como se llaman los enemigos de fiesta
//   recuerdo    titulo que solo sueltan ellos (2,5 % el elite, 0,4 % los demas)
// Si hay varias a la vez se suman los ambientes; manda (nombre, traje, jefe) la primera de la lista.
// Las monedas, misiones diarias y tienda de cada temporada siguen en data.js (TEMPORADAS).
// ═══════════════════════════════════════════════════════
export const LIMA_MS = 5 * 3600000;
export const FIESTA_DROP = { jefe: 250, normal: 40, base: 10000 };   // por 10.000
export const FIESTA_ENEMIGO = 0.1;   // 1 de cada 10 enemigos de zona abierta sale «de fiesta»

export const FIESTAS = [
  // ── De un dia o pocos (van primero: mandan sobre la temporada larga) ──
  { id: 'anonuevo', nombre: 'Año Nuevo', emoji: '🎆', ini: [12, 31], fin: [1, 1], color: '#fde047', amb: { fuegos: 1, papel: 1, luces: 1 }, npc: 'papanoel' },
  { id: 'criolla', nombre: 'Día de la Canción Criolla', emoji: '🎸', ini: [10, 31], fin: [10, 31], color: '#ef4444', amb: { banderas: 1, luces: 1, papel: 1 }, npc: 'criollo',
    jefe: 'El Cajonero Fantasma', fi: 'jaranero', recuerdo: 'Alma Criolla' },
  { id: 'semanasanta', nombre: 'Semana Santa', emoji: '🌿', pascua: [-7, 0], color: '#a78bfa', amb: { velas: 1, hojas: 1 }, npc: 'morado',
    jefe: 'La Sombra del Volcán', fi: 'errante', recuerdo: 'Peregrino de Ayacucho' },
  { id: 'trabajo', nombre: 'Día del Trabajo', emoji: '🛠️', ini: [5, 1], fin: [5, 1], color: '#f59e0b', amb: { banderas: 1 } },
  { id: 'bandera', nombre: 'Día de la Bandera', emoji: '🇵🇪', ini: [6, 7], fin: [6, 7], color: '#ef4444', amb: { banderas: 1 } },
  { id: 'sanpedro', nombre: 'San Pedro y San Pablo', emoji: '⛵', ini: [6, 29], fin: [6, 29], color: '#38bdf8', amb: { banderas: 1, fuegos: 1 } },
  { id: 'fap', nombre: 'Día de la Fuerza Aérea', emoji: '✈️', ini: [7, 23], fin: [7, 23], color: '#ef4444', amb: { banderas: 1 } },
  { id: 'junin', nombre: 'Batalla de Junín', emoji: '🐎', ini: [8, 6], fin: [8, 6], color: '#ef4444', amb: { banderas: 1 } },
  { id: 'santarosa', nombre: 'Santa Rosa de Lima', emoji: '🌹', ini: [8, 30], fin: [8, 30], color: '#fb7185', amb: { papel: 1, velas: 1 } },
  { id: 'angamos', nombre: 'Combate de Angamos', emoji: '⚓', ini: [10, 8], fin: [10, 8], color: '#38bdf8', amb: { banderas: 1 } },
  { id: 'santos', nombre: 'Todos los Santos', emoji: '🕯️', ini: [11, 1], fin: [11, 1], color: '#fbbf24', amb: { velas: 1 } },
  { id: 'inmaculada', nombre: 'Inmaculada Concepción', emoji: '🕯️', ini: [12, 8], fin: [12, 8], color: '#93c5fd', amb: { velas: 1, fuegos: 1 } },
  { id: 'ayacucho', nombre: 'Batalla de Ayacucho', emoji: '🇵🇪', ini: [12, 9], fin: [12, 9], color: '#ef4444', amb: { banderas: 1 } },
  // ── Temporadas ──
  { id: 'navidad', nombre: 'Navidad', emoji: '🎄', ini: [12, 1], fin: [1, 6], color: '#4ade80', amb: { nieve: 1, luces: 1, arbol: 1 }, npc: 'papanoel',
    jefe: 'Krampus de los Andes', fi: 'navideño', recuerdo: 'Salvador de la Navidad' },
  { id: 'carnaval', nombre: 'Carnavales', emoji: '🎭', ini: [2, 4], fin: [2, 14], color: '#f472b6', amb: { papel: 1, luces: 1 }, npc: 'carnaval',
    jefe: 'Ño Carnavalón', fi: 'carnavalero', recuerdo: 'Rey de la Yunza' },
  { id: 'inti', nombre: 'Inti Raymi', emoji: '☀️', ini: [6, 12], fin: [6, 27], color: '#f59e0b', amb: { sol: 1, incas: 1 }, npc: 'inca',
    jefe: 'El Sol Caído', fi: 'solar', recuerdo: 'Elegido del Inti' },
  { id: 'patrias', nombre: 'Fiestas Patrias', emoji: '🇵🇪', ini: [7, 15], fin: [7, 31], color: '#ef4444', amb: { banderas: 1, fuegos: 1 }, npc: 'andino',
    jefe: 'El Virrey Espectral', fi: 'realista', recuerdo: 'Libertador del Duende' },
  { id: 'halloween', nombre: 'Noche de Duendes', emoji: '🎃', ini: [10, 25], fin: [11, 2], color: '#ff9a3c', amb: { velas: 1 }, npc: 'bruja',
    jefe: 'Jarjacha', fi: 'embrujado', recuerdo: 'Cazador de la Jarjacha' },
];

// Domingo de Pascua (calendario gregoriano), a medianoche UTC de ese dia.
export function pascua(a) {
  const b = a % 19, c = Math.floor(a / 100), d = a % 100, e = Math.floor(c / 4), f = c % 4, g = Math.floor((c + 8) / 25);
  const h = Math.floor((c - g + 1) / 3), i = (19 * b + c - e - h + 15) % 30, k = Math.floor(d / 4), l = d % 4;
  const m = (32 + 2 * f + 2 * k - i - l) % 7, n = Math.floor((b + 11 * i + 22 * m) / 451), p = i + m - 7 * n + 114;
  return Date.UTC(a, Math.floor(p / 31) - 1, (p % 31) + 1);
}
// Fiestas activas en ese instante (ms UTC), segun la fecha de Lima.
export function fiestasEn(t) {
  const L = new Date(t - LIMA_MS), md = (L.getUTCMonth() + 1) * 100 + L.getUTCDate(), a = L.getUTCFullYear();
  const hoy = Date.UTC(a, L.getUTCMonth(), L.getUTCDate());
  return FIESTAS.filter(f => {
    if (f.pascua) { const d = Math.round((hoy - pascua(a)) / 86400000); return d >= f.pascua[0] && d <= f.pascua[1]; }
    const i = f.ini[0] * 100 + f.ini[1], z = f.fin[0] * 100 + f.fin[1];
    return i <= z ? md >= i && md <= z : md >= i || md <= z;
  });
}
// Noche en Peru (los fuegos artificiales): 18:30 - 5:00.
export function nocheLima(t) { const L = new Date(t - LIMA_MS), m = L.getUTCHours() * 60 + L.getUTCMinutes(); return m >= 1110 || m < 300; }
export const fiestaDeId = id => FIESTAS.find(f => f.id === id) || null;
// Lo que pinta el cliente a partir de los ids del servidor.
export function ambienteDe(ids) {
  const l = (ids || []).map(fiestaDeId).filter(Boolean), amb = Object.assign({}, ...l.map(f => f.amb));
  return { lista: l, pri: l[0] || null, tema: l.find(f => f.jefe) || null, npc: (l.find(f => f.npc) || {}).npc || '', amb };
}
