// ═══════════════════════════════════════════════════════
// ESQUELETO 2D (v549): monstruos armados con piezas sueltas (cabeza, torso,
// brazos, piernas, arma) que se mueven por articulaciones. Lo usan CLASSIC
// (figura2d.js) y el Duende Cazador (cazador/juego.js).
// · Piernas con cinemática inversa: el pie sigue su camino (apoyado va recto
//   hacia atrás, en el aire sube y adelanta) y la rodilla se dobla sola.
// · El pie apoyado retrocede justo lo que el monstruo avanza (cicloRig): no patina.
// · Cada animación se hornea una vez en lienzos chicos, igual que la malla.
// Piezas: tools/poses (hojas de Gemini) → assets/cazador/rig/*.webp + rigs2d.js.
// ═══════════════════════════════════════════════════════
import { RIGS, RIG_ALTO } from './rigs2d.js?v=550';

// Medidas por defecto en fracción del alto de la figura (origen: suelo, centro; y hacia arriba negativa).
// Los ángulos son en radianes: 0 = la pieza cuelga recta; positivo = hacia delante (derecha).
const BASE = {
  cadera: 0.255,          // altura de la cadera de pie
  sepC: 0.10,             // separación de las dos caderas
  hombro: 0.30,           // altura del hombro sobre la cadera
  sepH: 0.115,            // separación de los hombros
  cuello: 0.295,          // altura de la base de la cabeza sobre la cadera
  cabX: 0.01, torX: 0, torB: 0.075,   // torB: cuánto baja la falda bajo la cadera
  cabP: [0.55, 0.93],     // punto de giro de la cabeza (fracción de su pieza)
  mL: 0.115, pL: 0.105,   // largo útil del muslo y de la pierna (cadera-rodilla y rodilla-tobillo)
  tob: 0.76,              // a qué altura de la pieza de la pierna está el tobillo: debajo va el pie, que gira aparte
  punta: 0.075, talon: 0.02,
  bL: 0.12, aL: 0.13,     // brazo y antebrazo
  aniP: 0.36,             // dónde está el tobillo a lo ancho de la pieza de la pierna
  armaP: [0.5, 0.86],     // por dónde se agarra el arma
  armaA: 0.45,            // inclinación del arma en reposo (0 = hacia arriba)
  brF: [0.35, 1.25],      // brazo del arma en reposo: hombro y codo
  brC: [-0.12, 0.45],     // brazo cercano
  arma2A: 0.6,            // inclinación de la segunda arma (mano cercana)
  golpe: '',              // '' tajo por arriba · 'lanza' embestida · 'baculo' lo inclina · 'punos' los dos brazos
  zanc: 1, oscuro: 0.7,
};
const _d = {}, _img = {}, _hor = new Map();
export function tieneRig(a) { return !!RIGS[a]; }
export const CON_RIG = Object.keys(RIGS);
function datos(a) { return _d[a] || (_d[a] = { ...BASE, ...RIGS[a] }); }
// Imagen con las piezas (se pide sola la primera vez) y su copia oscurecida para las extremidades de atrás.
export function rigListo(a, url) {
  if (!RIGS[a]) return false;
  let o = _img[a];
  if (!o) {
    o = _img[a] = { ok: false }; const im = new Image(); im.decoding = 'async';
    im.onload = () => {
      const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
      const x = c.getContext('2d'); x.drawImage(im, 0, 0);
      x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 1 - datos(a).oscuro; x.fillStyle = '#0a0a18'; x.fillRect(0, 0, c.width, c.height);
      o.n = im; o.o = c; o.ok = true;
    };
    im.src = url;
  }
  return o.ok;
}
const sen = Math.sin, cos = Math.cos, TAU = Math.PI * 2;
const mez = (a, b, k) => a + (b - a) * k, suave = k => k * k * (3 - 2 * k), lim = (v, a, b) => Math.max(a, Math.min(b, v));

// Media zancada que las piernas alcanzan sin despegar el pie, y lo que avanza el monstruo en un ciclo (en altos).
const APOYO = { anda: 0.58, corre: 0.36 };
function altoPie(d) { return d.p.pierna[3] / RIG_ALTO * (1 - d.tob); }
function zancada(d, corre) {
  const L = (d.mL + d.pL) * 0.985, h = d.cadera - altoPie(d) - (corre ? 0.045 : 0.03);
  return Math.sqrt(Math.max(0.0025, L * L - h * h)) * d.zanc;
}
export function cicloRig(a, corre) { const d = datos(a); return 2 * zancada(d, corre) / APOYO[corre ? 'corre' : 'anda']; }

// Camino del pie en su ciclo: [x, altura del tobillo sobre su sitio apoyado, giro del pie (+ = punta arriba)].
// Entra con el talón, apoya plano, levanta el talón al final y empuja con la punta.
function pie(d, p, S, ap, alza) {
  p -= Math.floor(p);
  const EMP = -0.75, ENT = 0.32, alt = g => g < 0 ? d.punta * sen(-g) : d.talon * sen(g);
  if (p < ap) {
    const k = p / ap, g = k < 0.18 ? ENT * (1 - suave(k / 0.18)) : k > 0.62 ? EMP * suave((k - 0.62) / 0.38) : 0;
    return [mez(S, -S, k), alt(g), g];
  }
  const k = (p - ap) / (1 - ap), g = mez(EMP, ENT, suave(Math.min(1, k * 1.25)));
  return [mez(-S, S, suave(k)), alza * Math.pow(sen(Math.PI * Math.pow(k, 0.85)), 1.1) + mez(alt(EMP), alt(ENT), suave(k)), g];
}
// Pose completa: ángulos y posiciones del esqueleto para la animación y la fase (0..1).
function pose(d, an, p) {
  const o = { hx: 0, hy: -d.cadera, inc: 0, cab: 0, cabY: 0, pf: null, pc: null, bf: [...d.brF], bc: [...d.brC], ar: d.armaA, res: 0 };
  const w = p * TAU;
  if (an === 'anda' || an === 'corre') {
    const co = an === 'corre', S = zancada(d, co), ap = APOYO[an], alza = co ? 0.085 : 0.05;
    o.pc = pie(d, p, S, ap, alza); o.pf = pie(d, p + 0.5, S, ap, alza);
    // La cadera baja al apoyar y sube al pasar la pierna: dos veces por ciclo.
    o.hy += (co ? 0.045 : 0.03) - (co ? 0.02 : 0.012) * cos(2 * w - (co ? 0.2 : 2.2) - ap * TAU / 2);
    o.inc = (co ? 0.17 : 0.06) + 0.02 * sen(2 * w);
    const b = cos(w - 0.25);        // los brazos van al revés que la pierna de su lado
    if (d.p.escudo) { o.bc[0] -= b * 0.14; o.bc[1] -= b * 0.08; }   // con escudo casi no lo mueve
    else { o.bc[0] = (co ? -0.1 : -0.02) - b * (co ? 0.95 : 0.55); o.bc[1] = (co ? 1.3 : Math.max(0.5, d.brC[1])) - b * 0.25; }
    o.bf[0] += b * (co ? 0.35 : 0.2); o.bf[1] += b * 0.12; o.ar += 0.08 * sen(w - 0.9) - (co ? 0.15 : 0);
    o.cab = -o.inc * 0.75 + 0.035 * sen(2 * w - 1.1); o.cabY = 0.006 * sen(2 * w - 1.6);
  } else {
    const r = sen(w), S = 0.03;
    o.pc = [-S, 0, 0]; o.pf = [S, 0, 0];
    o.hy += 0.005 - 0.004 * r; o.res = 0.5 + 0.5 * r;
    o.bc[0] += 0.05 * sen(w - 0.6); o.bc[1] += 0.05 * sen(w - 1); o.bf[0] += 0.05 * sen(w - 0.4); o.bf[1] -= 0.05 * sen(w - 0.8); o.ar += 0.05 * sen(w - 1.2);
    o.cab = 0.025 * sen(w - 0.9);
    if (an === 'ataca') {
      // 0-0,35 carga (se echa atrás y levanta el arma) · 0,35-0,55 golpe · resto vuelve.
      const g = p < 0.35 ? -suave(p / 0.35) : p < 0.55 ? mez(-1, 1, suave((p - 0.35) / 0.2)) : 1 - suave((p - 0.55) / 0.45);
      const at = Math.max(0, -g), ad = Math.max(0, g);
      o.res = 0; o.inc = -0.16 * at + 0.24 * ad; o.hx = -0.03 * at + 0.07 * ad; o.hy = -d.cadera + 0.012 + 0.022 * Math.abs(g);
      o.pf = [S + 0.09 * ad, 0.025 * at, 0.3 * at]; o.pc = [-S - 0.02 * ad, d.punta * sen(0.5 * ad), -0.5 * ad];
      o.bf = [d.brF[0] + 1.75 * at + 0.85 * ad, d.brF[1] - 0.35 * at - 1.0 * ad]; o.ar = d.armaA - 1.0 * at + 1.0 * ad;
      if (d.p.escudo) o.bc = [d.brC[0] + 0.2 * at - 0.35 * ad, d.brC[1]]; else o.bc = [d.brC[0] + 0.5 * at - 0.7 * ad, d.brC[1] + 0.5 * at + 0.3 * ad]; o.cab = -o.inc * 0.7;
      if (d.golpe === 'lanza') {          // recoge el brazo con la punta ya al frente y estira: embestida
        const niv = p < 0.25 ? suave(p / 0.25) : p < 0.65 ? 1 : 1 - suave((p - 0.65) / 0.35);
        o.bf = [d.brF[0] - 0.95 * at + 0.8 * ad, d.brF[1] + 0.55 * at - 1.05 * ad]; o.ar = mez(d.armaA, 1.5 - o.inc, niv);
      } else if (d.golpe === 'baculo') {  // lo alza derecho y lo inclina hacia delante
        o.bf = [d.brF[0] + 1.1 * at + 0.6 * ad, d.brF[1] + 0.1 * at - 0.75 * ad]; o.ar = d.armaA - 0.2 * at + 0.65 * ad;
      } else if (d.golpe === 'punos') {   // levanta los dos puños y los descarga al frente
        o.bf = [d.brF[0] + 2.35 * at + 0.75 * ad, d.brF[1] + 0.15 * at - 0.2 * ad]; o.bc = [d.brC[0] + 2.55 * at + 0.95 * ad, d.brC[1] + 0.25 * at - 0.1 * ad];
        o.inc = -0.12 * at + 0.34 * ad; o.cab = -o.inc * 0.7;
      }
    }
  }
  return o;
}
// Dibuja la figura con el origen en el suelo; E = píxeles por alto de figura.
function armar(x, a, an, fase, E) {
  const d = datos(a), I = _img[a], P = d.p, q = pose(d, an, fase), u = E / RIG_ALTO;
  // Pieza con su punto de giro (gx, gy en píxeles del atlas) puesta en (X, Y) con el ángulo t.
  const pon = (n, X, Y, t, gx, gy, os, ex = 1, ey = 1, y0 = 0, y1 = 0) => {
    const r = P[n]; if (!r) return;
    x.save(); x.translate(X * E, Y * E); x.rotate(-t); x.scale(u * ex, u * ey);
    const hh = (y1 || r[3]) - y0;
    x.drawImage(os ? I.o : I.n, r[0], r[1] + y0, r[2], hh, -gx, y0 - gy, r[2], hh); x.restore();
  };
  const Hx = q.hx, Hy = q.hy, ci = cos(q.inc), si = sen(q.inc);
  const enTorso = (tx, ty) => [Hx + tx * ci + ty * si, Hy + tx * si - ty * ci];   // tx delante, ty arriba, girado con el torso
  const pierna = (pp, sx, os) => {
    const X0 = Hx + sx, Y0 = Hy, dx = pp[0] + sx - X0, dy = -pp[1] - altoPie(d) - Y0;
    const D = lim(Math.hypot(dx, dy), Math.abs(d.mL - d.pL) + 0.002, (d.mL + d.pL) * 0.998), dir = Math.atan2(dx, dy);
    const am = Math.acos(lim((d.mL * d.mL + D * D - d.pL * d.pL) / (2 * d.mL * D), -1, 1));
    const ak = Math.acos(lim((d.mL * d.mL + d.pL * d.pL - D * D) / (2 * d.mL * d.pL), -1, 1));
    const tm = dir + am, tp = tm - (Math.PI - ak);    // la rodilla dobla hacia delante
    const rm = P.muslo, rp = P.pierna;
    const kx = X0 + sen(tm) * d.mL, ky = Y0 + cos(tm) * d.mL;
    const hm = (rm[3] - d.mL * RIG_ALTO) / 2, yT = rp[3] * d.tob, hp = yT - d.pL * RIG_ALTO, ex = rp[2] * d.aniP;
    // El pie va en su propio giro; la pantorrilla lo tapa un poco para que no se vea la unión.
    const tx = kx + sen(tp) * d.pL, ty = ky + cos(tp) * d.pL, c0 = Math.round(yT - rp[3] * 0.09), c1 = Math.round(yT + rp[3] * 0.05);
    pon('pierna', tx, ty, pp[2] || 0, ex, yT, os, 1, 1, c0, rp[3]);
    pon('pierna', kx, ky, tp, ex, hp, os, 1, 1, 0, c1);
    pon('muslo', X0, Y0, tm, rm[2] / 2, hm, os);
  };
  const brazo = (hx, an2, os, arma) => {
    const [X0, Y0] = enTorso(hx, d.hombro + 0.012 * q.res), t1 = an2[0] + q.inc, t2 = t1 + an2[1];
    const rb = P.brazo, ra = P.ante, ex = X0 + sen(t1) * d.bL, ey = Y0 + cos(t1) * d.bL;
    const mx = ex + sen(t2) * d.aL, my = ey + cos(t2) * d.aL;
    pon('brazo', X0, Y0, t1, rb[2] / 2, (rb[3] - d.bL * RIG_ALTO) / 2, os);
    const cer = !os;
    if (cer && P.arma2) pon('arma2', mx, my, -(d.arma2A - an2[0] * 0.5 + q.inc), P.arma2[2] * 0.5, P.arma2[3] * d.armaP[1], false);
    if (arma && P.arma) pon('arma', mx, my, -(q.ar + q.inc), P.arma[2] * d.armaP[0], P.arma[3] * d.armaP[1], false);
    pon('ante', ex, ey, t2, ra[2] / 2, (ra[3] - d.aL * RIG_ALTO) * 0.45, os);
    if (cer && P.escudo) pon('escudo', mx + 0.02, my - 0.01, -(q.inc + (t2 - q.inc - d.brC[0] - d.brC[1]) * 0.4), P.escudo[2] / 2, P.escudo[3] / 2, false);
  };
  brazo(d.sepH, q.bf, true, !d.armaCerca);
  pierna(q.pf, d.sepC / 2, true);
  pierna(q.pc, -d.sepC / 2, false);
  const [tx, ty] = enTorso(d.torX, -d.torB);
  pon('torso', tx, ty, -q.inc, P.torso[2] / 2, P.torso[3], false, 1 + 0.012 * q.res, 1 + 0.022 * q.res);
  brazo(-d.sepH, q.bc, false, d.armaCerca);
  const [cx, cy] = enTorso(d.cabX, d.cuello + 0.016 * q.res + q.cabY);
  pon('cabeza', cx, cy, -(q.inc + q.cab), P.cabeza[2] * d.cabP[0], P.cabeza[3] * d.cabP[1], false);
}
const CUADROS = { anda: 16, corre: 14, quieto: 12, ataca: 14 }, ALTO_H = 150;
// Cuadro horneado (una vez) de una animación: lienzo con el origen (suelo, centro) en (ox, oy) y mh = alto de la figura.
export function cuadroRig(a, an, fase) {
  const N = CUADROS[an], i = Math.floor((((fase % 1) + 1) % 1) * N) % N, k = a + '|' + an;
  let arr = _hor.get(k); if (!arr) _hor.set(k, arr = new Array(N));
  if (arr[i]) return arr[i];
  const h = ALTO_H, c = document.createElement('canvas');
  c.width = Math.round(h * (an === 'ataca' ? 2.1 : 1.8)); c.height = Math.round(h * 1.5);
  c.ox = Math.round(h * 0.85); c.oy = Math.round(h * 1.43); c.mh = h;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  x.translate(c.ox, c.oy); armar(x, a, an, i / N, h);
  return (arr[i] = c);
}
// Copia teñida de un cuadro, en caché en el propio cuadro. modo 'color' cambia el tono y respeta luces y sombras.
export function tintarRig(cm, hex, fuerza, modo = 'source-atop') {
  const s = cm._t || (cm._t = {}), k = hex + fuerza + modo;
  if (s[k]) return s[k];
  const c = document.createElement('canvas'); c.width = cm.width; c.height = cm.height;
  const x = c.getContext('2d'); x.drawImage(cm, 0, 0);
  x.globalCompositeOperation = modo; x.globalAlpha = fuerza; x.fillStyle = hex; x.fillRect(0, 0, c.width, c.height);
  if (modo !== 'source-atop') { x.globalCompositeOperation = 'destination-in'; x.globalAlpha = 1; x.drawImage(cm, 0, 0); }
  c.ox = cm.ox; c.oy = cm.oy; c.mh = cm.mh;
  return (s[k] = c);
}
// Elige animación y fase de un monstruo y devuelve su cuadro. st = estado propio del monstruo (un objeto vacío la primera vez).
// q: { vel (px/s), alto (px que mide dibujado), dt (s), t (s), parado (aturdido o muerto), aire, atk (0..1 o -1), id }
export function moverRig(st, a, q) {
  const vel = Math.abs(q.vel);
  if (st.f === undefined) { st.f = 0.29; st.an = 'quieto'; }
  if (q.atk >= 0 && q.atk < 1 && !q.parado) { st.an = 'quieto'; st.f = 0.29; return cuadroRig(a, 'ataca', q.atk); }
  if (q.parado) return cuadroRig(a, 'quieto', 0);
  if (q.aire) return cuadroRig(a, 'corre', 0.02);
  // Andar y correr con margen, para que no salte de una a otra en el límite.
  const r = vel / q.alto / cicloRig(a, false);
  if (vel > (st.an === 'quieto' ? 10 : 6)) {
    st.an = r > (st.an === 'corre' ? 2.1 : 2.6) ? 'corre' : 'anda';
    st.f += Math.min(3.6, vel / q.alto / cicloRig(a, st.an === 'corre')) * q.dt;
    st.f -= Math.floor(st.f);
  } else if (st.an !== 'quieto') {
    // Al parar termina el paso hasta que los pies se juntan (fase 0,29 o 0,79) y recién ahí se queda quieto.
    const m = st.f % 0.5, falta = (0.29 - m + 0.5) % 0.5, d = q.dt * 1.8;
    if (falta <= d || falta > 0.47) { st.an = 'quieto'; st.f = 0.29; } else st.f = (st.f + d) % 1;
  }
  return st.an === 'quieto' ? cuadroRig(a, 'quieto', q.t / 2.4 + (q.id % 5) / 5) : cuadroRig(a, st.an, st.f);
}
// Para tools/poses/ver.html
export const _prueba = { armar, datos, RIGS };
