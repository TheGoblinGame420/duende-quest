// ═══════════════════════════════════════════════════════
// FIGURAS 2D (v450): los monstruos de CLASSIC con el arte del duende
// (assets/cazador/mon/*.webp, el mismo del Duende Cazador) en vez de las
// hojas genéricas. La imagen es fija y se anima por MALLA: se corta en
// triángulos que se doblan (patas que dan pasos, alas que aletean, colas
// que ondulan, gelatina) y cada animación se hornea UNA vez en 8 lienzos
// pequeños, pocos por fotograma para no trabar.
// Port de cazador/juego.js (deformar, triMalla, hornearMalla).
// Sin imports: lo usa solo el cliente.
// ═══════════════════════════════════════════════════════

// Hoja vieja → arte nuevo. Los monstruos que comparten hoja (variantes con
// tinte) comparten arte y conservan su tinte.
export const ARTE_HOJA = {
  goblin_normal: 'goblin', esqueleto: 'esqueleto', goblin_assassin: 'asesino', fantasma: 'fantasma',
  hechicero: 'nigromante', goblin_peasant: 'campesino', goblin_guard: 'guardia', goblin_mage: 'mago',
  cangrejo: 'cangrejo', pajaro: 'pajaro', goblin_knight: 'caballero', hongo: 'hongo', rana: 'rana',
  goblin_battlelord: 'senor', goblin_lord: 'jefe', ghoul_ardiente: 'ghoul', goblin_samurai: 'samurai', lagarto: 'lagarto',
  serpiente: 'serpiente', conejo: 'conejo', murcielago: 'murcielago', arana: 'arana', hellgato: 'gato',
  saltador: 'saltarin', pulpo: 'pulpo', cosa: 'cosa', pez: 'piranha', pez_dardo: 'dardo', baba: 'baba',
  zarigueya: 'zarigueya', aguila: 'aguila', fantasma_halo: 'alma', hellhound: 'sabueso',
  // v451: los que faltaban (Z-Image Turbo)
  goblin_centurion: 'centurion', espectro: 'espectro', pez_grande: 'pez_ogro', esqueleto_capa: 'errante',
  coloso: 'coloso', angel: 'angel', dragon: 'dragon',
};
// Monstruos con arte propio (no el de su hoja): el arte ya trae sus colores,
// así que NO se tiñen.
export const ARTE_PROPIO = {
  escudero: 'escudero', chaman_goblin: 'chaman', goblin_bomba: 'bomba', cangrejo: 'cristal', acechador: 'acechador',
};
// Arte que mira a la izquierda (el resto mira a la derecha).
const MIRA = { acechador: -1, gato: -1, sabueso: -1, dardo: -1, piranha: -1, zarigueya: -1 };
// Cómo se dobla cada arte (por defecto: camina, o alas si vuela).
const ESTILO = {
  serpiente: 'cuello', lagarto: 'repta', piranha: 'nada', dardo: 'nada', arana: 'patitas', cangrejo: 'patitas',
  cristal: 'patitas', pulpo: 'cola', saltarin: 'gelatina', baba: 'gelatina', hongo: 'gelatina', alma: 'cola',
  fantasma: 'cola', espectro: 'cola', pez_ogro: 'nada', conejo: 'corre', gato: 'corre', sabueso: 'corre', zarigueya: 'corre', asesino: 'corre',
};

export function arteDe(k, def) {
  if (!def) return null;
  return ARTE_PROPIO[k] || ARTE_HOJA[def.hoja] || null;
}
export function tiñeArte(k) { return !ARTE_PROPIO[k]; }
export function miraArte(a) { return MIRA[a] || 1; }
export function estiloArte(a, def) {
  if (def && def.jefe && !ESTILO[a]) return 'jefe';
  return ESTILO[a] || (def && def.vuela ? 'alas' : 'camina');
}
export const ARTES = [...new Set([...Object.values(ARTE_HOJA), ...Object.values(ARTE_PROPIO)])];

// Ciclos por segundo de cada estilo: los que andan, según la velocidad
// (las patas no patinan); los que vuelan o flotan, siempre.
export function ritmo(est, vel, alto) {
  switch (est) {
    case 'alas': return Math.max(1.6, 3.4 - alto / 30);
    case 'cola': case 'cuello': return 0.8;
    case 'gelatina': return 1.5;
    case 'nada': return 2.4;
    case 'patitas': return vel > 10 ? 0.5 + vel / (alto * 0.7) : 0;
    case 'repta': return vel > 10 ? 0.4 + vel / (alto * 1.4) : 0.3;
    default: return vel > 12 ? vel / (alto * (est === 'jefe' ? 1.2 : 0.9)) : 0;
  }
}

// ── Malla ──
const CUADROS = 8, MC = 6, MF = 8, TAM_MAX = 180;
const _malla = new Map();
let _cupo = 0;
// El cliente lo llama una vez por fotograma: cuántos cuadros nuevos se hornean.
export function cupoMalla(n) { _cupo = n; }

function deformar(est, u, v, a) {
  const lado = u < 0.5 ? 1 : -1, cl = x => Math.max(0, Math.min(1, x));
  switch (est) {
    // v481: articulado como el duende del Cazador. Piernas (abajo) alternas que dan el paso y levantan el pie,
    // brazos (a media altura, por fuera) que se balancean al revés que las piernas, y la cabeza que cabecea.
    case 'camina': case 'corre': case 'jefe': {
      const A = est === 'corre' ? 1.35 : est === 'jefe' ? 0.6 : 1, s = Math.sin(a) * lado;
      const t = cl((v - 0.66) / 0.34), k = cl((0.42 - v) / 0.42);
      const brazo = cl(1 - Math.abs(v - 0.52) / 0.24) * cl((Math.abs(u - 0.5) - 0.14) / 0.26);
      return [s * 0.08 * t * A - s * 0.035 * brazo * A + Math.sin(2 * a + 0.6) * 0.014 * A * k,
        -Math.max(0, s) * 0.085 * t * A + s * 0.04 * brazo * A + (1 - Math.cos(2 * a)) * 0.014 * A * k];
    }
    // v481, quieto: respira (el pecho sube), los brazos se mecen y la cabeza se ladea un poco.
    case 'respira': {
      const k = cl((0.62 - v) / 0.62), arr = cl((0.3 - v) / 0.3);
      const brazo = cl(1 - Math.abs(v - 0.52) / 0.24) * cl((Math.abs(u - 0.5) - 0.15) / 0.25);
      return [Math.sin(a * 0.5) * 0.012 * arr + brazo * Math.sin(a + lado) * 0.008 * lado,
        -(0.5 + 0.5 * Math.sin(a)) * 0.025 * k - brazo * Math.sin(a - 0.8) * 0.014];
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
// Triángulo de la imagen (sx,sy) dibujado en (dx,dy): recorte algo agrandado (sin rendijas) + afín.
function tri(x, img, p0, p1, p2) {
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
function hornear(img, est, fase) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const e = Math.min(1, TAM_MAX / Math.max(iw, ih)), w = Math.round(iw * e), h = Math.round(ih * e);
  const px = Math.round(w * 0.22), py = Math.round(h * 0.18), a = fase * Math.PI * 2;
  const c = document.createElement('canvas'); c.width = w + px * 2; c.height = h + py * 2;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = true;
  const pts = [];
  for (let r = 0; r <= MF; r++) {
    const fila = [];
    for (let q = 0; q <= MC; q++) {
      const u = q / MC, v = r / MF, d = deformar(est, u, v, a);
      fila.push({ sx: u * iw, sy: v * ih, dx: px + (u + d[0]) * w, dy: py + (v + d[1]) * h });
    }
    pts.push(fila);
  }
  for (let r = 0; r < MF; r++) for (let q = 0; q < MC; q++) {
    const a0 = pts[r][q], b0 = pts[r][q + 1], c0 = pts[r + 1][q + 1], d0 = pts[r + 1][q];
    tri(x, img, a0, b0, c0); tri(x, img, a0, c0, d0);
  }
  c.mw = w; c.mh = h; c.px = px; c.py = py;
  return c;
}
// Cuadro de la animación para la fase (0..1). null = aún no horneado y sin cupo en este fotograma.
export function cuadroMalla(img, clave, est, fase) {
  const i = Math.floor(((fase % 1) + 1) % 1 * CUADROS) % CUADROS;
  const k = clave + '|' + est; let arr = _malla.get(k);
  if (!arr) { arr = new Array(CUADROS); _malla.set(k, arr); }
  if (arr[i]) return arr[i];
  if (_cupo <= 0) return null;
  _cupo--; arr[i] = hornear(img, est, i / CUADROS); return arr[i];
}
// Silueta maciza de un cuadro (contorno de jefes y élites), en caché en el propio cuadro.
export function siluetaCuadro(cm, hex) {
  const s = cm._sil || (cm._sil = {});
  if (s[hex]) return s[hex];
  const c = document.createElement('canvas'); c.width = cm.width; c.height = cm.height;
  const x = c.getContext('2d'); x.drawImage(cm, 0, 0);
  x.globalCompositeOperation = 'source-in'; x.fillStyle = hex; x.fillRect(0, 0, c.width, c.height);
  return (s[hex] = c);
}
