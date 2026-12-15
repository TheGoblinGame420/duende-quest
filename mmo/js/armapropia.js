// ═══════════════════════════════════════════════════════
// ARMA PROPIA (v486) — datos compartidos por el cliente y el servidor (sin imports).
//
// El jugador diseña el ASPECTO de su arma en el Taller del Herrero: nombre, forma,
// color de la hoja, color de la empuñadura y material. Las estadísticas siguen siendo
// las del arma equipada y su forja (+0…+10): es un diseño, no un arma más fuerte. Así no
// rompe el equilibrio y todo lo que cuesta (oro y materiales) sale del juego.
// Los materiales de leyenda se desbloquean cazando esa leyenda (c.ley, v484).
//
// c.ap = { n: nombre, f: forma, h: color hoja (índice), g: color empuñadura (índice), m: material, on: 1|0, v: veces forjada }
// En la apariencia viaja como ap: [n, f, h, g, m] (solo si está puesta).
// ═══════════════════════════════════════════════════════

export const FORMAS_AP = {
  recta:  { nombre: 'Espada recta',     nv: 1 },
  curva:  { nombre: 'Sable curvo',      nv: 5 },
  maza:   { nombre: 'Maza',             nv: 8 },
  ancha:  { nombre: 'Mandoble ancho',   nv: 10 },
  hacha:  { nombre: 'Hacha de guerra',  nv: 12 },
  sierra: { nombre: 'Hoja de sierra',   nv: 15 },
  lanza:  { nombre: 'Lanza',            nv: 18 },
  baston: { nombre: 'Bastón',           nv: 1 },
  tumi:   { nombre: 'Tumi ceremonial',  nv: 25 },
};
export const FORMA_IDS = Object.keys(FORMAS_AP);

export const COLORES_AP = ['#d7dde4', '#9ca3af', '#fde047', '#f59e0b', '#ef4444', '#ec4899', '#a855f7', '#6366f1', '#38bdf8', '#22d3ee', '#22c55e', '#84cc16', '#ffffff', '#1f2937', '#7c2d12', '#b45309'];

// brillo: 0 = mate · hasta 1 = la hoja se enciende (y en el 2D deja estela al golpear).
// ley: índice de la leyenda que hay que haber cazado (bit de c.ley).
export const MATERIALES_AP = {
  acero:     { nombre: 'Acero',              oro: 0,     mat: {},                         brillo: 0 },
  bronce:    { nombre: 'Bronce',             oro: 1500,  mat: { mineral: 15 },            brillo: 0.1 },
  obsidiana: { nombre: 'Obsidiana',          oro: 4000,  mat: { mineral: 40 },            brillo: 0.25 },
  oro:       { nombre: 'Oro del Inca',       oro: 25000, mat: { mineral: 30 },            brillo: 0.45 },
  cristal:   { nombre: 'Cristal arcano',     oro: 8000,  mat: { cristal: 8 },             brillo: 0.8 },
  muki:      { nombre: 'Veta del Muki',      oro: 10000, mat: { mineral: 20 },            brillo: 0.9, ley: 0, aura: '#facc15' },
  pishtaco:  { nombre: 'Sombra del Pishtaco', oro: 10000, mat: { mineral: 20 },           brillo: 0.9, ley: 1, aura: '#a855f7' },
  sirena:    { nombre: 'Escama de Sirena',   oro: 10000, mat: { pescado: 20 },            brillo: 0.9, ley: 2, aura: '#22d3ee' },
  ukuku:     { nombre: 'Hielo del Ukuku',    oro: 10000, mat: { cristal: 4 },             brillo: 0.9, ley: 3, aura: '#e0f2fe' },
  chulla:    { nombre: 'Raíz del Chullachaqui', oro: 10000, mat: { madera: 30 },          brillo: 0.9, ley: 4, aura: '#4ade80' },
};
export const MATERIAL_AP_IDS = Object.keys(MATERIALES_AP);

// Cada vez que se forja (diseño nuevo o cambios) se paga la base más el material elegido.
export const ARMA_PROPIA = { nv: 5, oro: 3000, mat: { madera: 10, mineral: 10 }, nombreMin: 3, nombreMax: 16 };

export const costoArmaPropia = m => {
  const M = MATERIALES_AP[m] || MATERIALES_AP.acero, mat = { ...ARMA_PROPIA.mat };
  for (const k in M.mat) mat[k] = (mat[k] || 0) + M.mat[k];
  return { oro: ARMA_PROPIA.oro + M.oro, mat };
};
// ¿Tiene ese material desbloqueado? (los de leyenda piden haberla cazado)
export const materialAbierto = (m, ley) => { const M = MATERIALES_AP[m]; return !!M && (M.ley == null || !!((ley | 0) & (1 << M.ley))); };
// El arma propia que se ve: [n, f, h, g, m] → objeto con colores ya resueltos (o null).
export function verArmaPropia(ap) {
  if (!Array.isArray(ap) || !FORMAS_AP[ap[1]]) return null;
  const M = MATERIALES_AP[ap[4]] || MATERIALES_AP.acero;
  return { n: String(ap[0] || ''), f: ap[1], hoja: COLORES_AP[ap[2] | 0] || COLORES_AP[0], guarda: COLORES_AP[ap[3] | 0] || COLORES_AP[3], m: ap[4], brillo: M.brillo, aura: M.aura || null };
}
