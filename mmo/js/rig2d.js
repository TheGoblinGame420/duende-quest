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
import { RIGS, RIG_ALTO } from './rigs2d.js?v=559';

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
  escP: [0.5, 0.5], escC: 0,   // por dónde se sujeta el escudo; escC: 1 = cuelga (farol)
  rab: [-0.14, 0.02], colP: 0.5, colA: -1.2, colC: -0.05, colO: 0.12,   // cola, si tiene: base respecto a la cadera, ángulo, curva y onda
  alaH: [-0.03, 0.24], alaP: [0.95, 0.88], alaA: 0.2, alaS: 0.95, alaF: 0.8, alaT: 0.15, cam: 0.3, halo: '',   // alas y aureola, si tiene
  zanc: 1, oscuro: 0.7,
};
const _d = {}, _img = {}, _hor = new Map();
export function tieneRig(a) { return !!RIGS[a]; }
export const CON_RIG = Object.keys(RIGS);
// Cuatro patas (tipo 'cuatro'): puntos del cuerpo medidos desde su centro (x delante, y arriba). Cada pieza de pata
// lleva sus dos puntos de giro [x, y] en fracción de la pieza (arriba y abajo): el largo del hueso sale solo.
const BASE4 = {
  cy: 0.45, inc0: 0,                       // altura del centro del cuerpo e inclinación en reposo
  cad: [-0.27, 0.02], hom: [0.22, -0.04], cue: [0.3, 0.06], rab: [-0.33, 0.08],   // cadera, hombro, cuello, rabo
  mT: [[0.5, 0.25], [0.55, 0.86]], pT: [[0.4, 0.12], [0.55, 0.9]], mD: [[0.5, 0.25], [0.5, 0.86]], pD: [[0.45, 0.12], [0.5, 0.9]],
  pieT: -0.04, pieD: 0.02, sepL: 0.05,     // dónde pisa cada pata respecto a su articulación, y cuánto se separa la del otro lado
  cabP: [0.25, 0.75], cab0: 0, colP: 0.5, colA: -1.9, colC: 0.09, colO: 0.16,      // cabeza y cola: ángulo, curva y onda
  paso: 0.13, salto: 0.24, punta: 0.03, talon: 0.01, oscuro: 0.62, trote: 0, cule: 0, sube: 0, brinco: 0,             // brinco: alto del salto si avanza a saltos
  alaH: [0, 0.13], alaP: [0.97, 0.9], alaA: 0.4, alaS: 0.85, alaF: 0.9, alaT: 0.1, cam: 0.2,       // alas, si tiene
};
// Voladores (tipo 'vuela'): el ala es una sola pieza vertical (hombro abajo) que se dobla en franjas.
const BASEV = {
  cy: 0.45, inc0: -0.2, hom: [0.05, 0.1], cue: [0.2, 0.1], rab: [-0.2, 0], cadP: [-0.05, -0.1],
  alaP: [0.2, 0.93], alaA: 1.05, alaS: 0.2, alaF: 1.0, alaT: 0.25, cam: 0.28,       // amplitud, sesgo hacia arriba, retraso de la punta, barrido atrás, cámara
  cabP: [0.25, 0.6], cab0: 0, colP: 0.5, colA: -1.35, colC: 0, colO: 0.08, patA: 0.5, patP: [0.5, 0.12],
  oscuro: 0.62, ritmo: 1, lz: [2.4, 1.2, 2.1, 1.5],
};
function datos(a) { const r = RIGS[a]; return _d[a] || (_d[a] = { ...({ cuatro: BASE4, vuela: BASEV, patas: BASEP, repta: BASES, tentaculos: BASET, nada: BASEN, flota: BASEF, gelatina: BASEG }[r.tipo] || BASE), ...r }); }
export function tipoRig(a) { return (RIGS[a] && RIGS[a].tipo) || ''; }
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
const APOYO4 = { anda: 0.64, corre: 0.32 };
const apoyo4 = (d, an) => d.brinco ? 0.5 : APOYO4[an];   // los que van a saltos pasan medio ciclo en el aire
export function cicloRig(a, corre) { const d = datos(a); if (d.tipo === 'repta') return (d.esc || 1) * (corre ? d.lonC : d.lon); if (d.tipo === 'gelatina') return d.ciclo * (corre ? 1.5 : 1); if (d.tipo) return (d.esc || 1) * 2 * (corre ? d.salto : d.paso) / apoyo4(d, corre ? 'corre' : 'anda'); return 2 * zancada(d, corre) / APOYO[corre ? 'corre' : 'anda']; }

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
// ── Cuatro patas ──
// Orden de las patas: trasera cercana, delantera cercana, trasera lejana, delantera lejana.
const MARCHA = { anda: [0, 0.25, 0.5, 0.75], trote: [0, 0.5, 0.5, 0], corre: [0, 0.5, 0.12, 0.62] };
function pose4(d, an, p) {
  const w = p * TAU, o = { x: 0, y: 0, inc: d.inc0, cab: d.cab0, cx: 0, cy: 0, col: d.colA, onda: w, pies: null, res: 0 };
  if (an === 'anda' || an === 'corre') {
    const co = an === 'corre', S = co ? d.salto : d.paso, ap = apoyo4(d, an), m = co ? MARCHA.corre : d.trote ? MARCHA.trote : MARCHA.anda;
    o.pies = m.map((f, i) => pie(d, p + f, S * (i % 2 ? 1 : 0.95), ap, (co ? 0.1 : 0.055) + d.sube));
    if (d.brinco) {
      // Salto de rana: se agacha, empuja con las de atrás, vuela estirada y cae con las manos primero.
      const q = p - Math.floor(p), k = Math.max(0, (q - 0.5) * 2), h = d.brinco * (co ? 1.25 : 1) * 4 * k * (1 - k), v = sen(Math.PI * k);
      o.pies = [0, 0.1, 0.02, 0.12].map((f, i) => { const r = pie(d, p + f, S, 0.5, 0.03); return [r[0] + (i % 2 ? 0.06 : -0.16) * v, r[1] + h * (i % 2 ? 0.95 : 0.8), r[2] - (i % 2 ? 0.2 : 0.7) * v]; });
      o.y = h - (k ? 0 : 0.055 * sen(Math.PI * q * 2)); o.inc += (k ? -cos(Math.PI * k) : cos(Math.PI * q * 2)) * (co ? 0.3 : 0.22) * (d.incB || 1); o.cab += -o.inc * 0.5; o.apl = k ? 0.6 * Math.abs(cos(Math.PI * k)) : -Math.max(0, sen(Math.PI * q * 2));
    } else if (co) {
      // Galope: el pecho sube al empujar con las de atrás y baja al caer sobre las de delante; vuela dos veces por ciclo.
      o.inc += -0.1 * cos(w - 1.25); o.y = 0.03 * cos(2 * w - TAU * 0.9) + 0.012; o.cab += 0.1 * cos(w - 1.0); o.cy = 0.012 * sen(w - 0.6); o.col += -0.12 + 0.12 * cos(w - 0.4);
    } else {
      o.y = 0.008 * cos(2 * w - 1); o.inc += 0.02 * sen(2 * w) + d.cule * sen(w); o.cab += 0.045 * sen(2 * w - 0.8); o.cy = 0.012 * sen(2 * w - 1.2);
    }
  } else {
    const r = sen(w); o.res = 0.5 + 0.5 * r; o.y = 0.004 * r; o.cab += 0.03 * sen(w - 0.8); o.cy = 0.006 * sen(w - 0.6);
    o.pies = [[0, 0, 0], [0, 0, 0], [0.03, 0, 0], [0.03, 0, 0]];
    if (an === 'ataca') {
      // Se agacha hacia atrás, salta con el pecho arriba y la zarpa al frente, y vuelve.
      const g = p < 0.35 ? -suave(p / 0.35) : p < 0.52 ? mez(-1, 1, suave((p - 0.35) / 0.17)) : 1 - suave((p - 0.52) / 0.48), at = Math.max(0, -g), ad = Math.max(0, g);
      o.res = 0; o.x = -0.07 * at + 0.15 * ad; o.y = -0.05 * at + 0.05 * ad; o.inc += 0.1 * at - 0.24 * ad; o.cab += -0.16 * at + 0.32 * ad; o.cx = 0.05 * ad; o.col += -0.35 * at + 0.3 * ad;
      o.pies = [[0, 0.03 * ad, -0.5 * ad], [0.3 * ad, 0.2 * ad, 0.35 * ad], [0.03 - 0.03 * ad, 0.02 * ad, -0.4 * ad], [0.03 + 0.2 * ad, 0.1 * ad, 0.2 * ad]];
    }
  }
  return o;
}
// Pieza cortada en tiras a lo largo que giran una tras otra (cola, tentáculo): cuelga de (X, Y); ang(i) = ángulo de la tira.
function cadena(x, im, r, X, Y, gx, E, N, ang) {
  const u = E / RIG_ALTO, h = r[3] / N;
  for (let i = 0; i < N; i++) {
    const t = ang(i), y0 = Math.max(0, i * h - 1.5), y1 = Math.min(r[3], (i + 1) * h + 1.5);
    x.save(); x.translate(X, Y); x.rotate(-t); x.scale(u, u); x.drawImage(im, r[0], r[1] + y0, r[2], y1 - y0, -gx, y0 - i * h, r[2], y1 - y0); x.restore();
    X += sen(t) * h * u; Y += cos(t) * h * u;
  }
}
// Ala: una sola pieza vertical (hombro abajo) que se dobla en franjas.
function pintaAla(x, d, I, P, E, X0, Y0, inc, w, ab, lejos) {
    const u = E / RIG_ALTO, r = P.ala, im = lejos ? I.o : I.n, N = 14, yb = r[3] * d.alaP[1], h = yb / N, cam = lejos ? d.cam : -d.cam;
    let X = 0, Y = 0;
    x.save(); x.translate(X0 * E, Y0 * E); x.rotate(inc * 0.8); x.scale(u, u);
    for (let i = 0; i < N; i++) {
      const uu = (i + 0.5) / N, fi = ab === null ? d.alaS + d.alaA * sen(w - d.alaF * uu - (lejos ? 0.15 : 0)) : ab + 0.25 * uu;
      const k = sen(fi) + cam * cos(fi), sh = -d.alaT * (0.4 + uu) - 0.25 * Math.abs(cos(fi)) * uu, s0 = Math.max(0, yb - (i + 1) * h - 1), s1 = i ? yb - i * h + 1 : r[3];
      // Fila s de la pieza → (px + avance, altura): x' = px + X + sh·(yb-i·h-s), y' = Y - k·(yb-i·h-s)
      x.save(); x.transform(1, 0, -sh, k, X + sh * (yb - i * h), Y - k * (yb - i * h));
      x.drawImage(im, r[0], r[1] + s0, r[2], s1 - s0, -r[2] * d.alaP[0], s0, r[2], s1 - s0); x.restore();
      X += sh * h; Y -= k * h;
    }
    x.restore();
}
function armar4(x, a, an, fase, E) {
  const d = datos(a), I = _img[a], P = d.p, q = pose4(d, an, fase), A = RIG_ALTO, u = E / A, ci = cos(q.inc), si = sen(q.inc);
  const en = ([tx, ty]) => [q.x + tx * ci + ty * si, -d.cy - q.y + tx * si - ty * ci];     // punto del cuerpo → figura
  const pon = (im, r, X, Y, t, gx, gy, y0 = 0, y1 = r[3], ey = 1) => {
    x.save(); x.translate(X * E, Y * E); x.rotate(-t); x.scale(u, u * ey); x.drawImage(im, r[0], r[1] + y0, r[2], y1 - y0, -gx, y0 - gy, r[2], y1 - y0); x.restore();
  };
  const pata = (sup, inf, sP, iP, art, pp, x0, dobla, os) => {
    const im = os ? I.o : I.n, rs = P[sup] || P.muslo, ri = P[inf] || P.pata, [X0, Y0] = en(art);
    const v = (r, q2) => { const dx = (q2[1][0] - q2[0][0]) * r[2], dy = (q2[1][1] - q2[0][1]) * r[3]; return [Math.hypot(dx, dy) / A, Math.atan2(dx, dy)]; };
    const [L1, d1] = v(rs, sP), [L2, d2] = v(ri, iP), alto = ri[3] * (1 - iP[1][1]) / A;
    const tp = pp[2] || 0, hun = Math.max(0, alto * (cos(tp) - 1) + (1 - iP[1][0]) * ri[2] / A * sen(-tp) - pp[1]);   // las puntas no se hunden en el suelo
    const Tx = art[0] + x0 + pp[0], Ty = -pp[1] - alto - (tp < 0 ? hun : 0), dx = Tx - X0, dy = Ty - Y0;
    const D = lim(Math.hypot(dx, dy), Math.abs(L1 - L2) + 0.002, (L1 + L2) * 0.998), dir = Math.atan2(dx, dy);
    const am = Math.acos(lim((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1)), ak = Math.acos(lim((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2), -1, 1));
    const t1 = dir + am * dobla, t2 = t1 - (Math.PI - ak) * dobla, kx = X0 + sen(t1) * L1, ky = Y0 + cos(t1) * L1, fx = kx + sen(t2) * L2, fy = ky + cos(t2) * L2;
    const yT = ri[3] * iP[1][1], c0 = Math.round(yT - ri[3] * 0.05), c1 = Math.round(yT + ri[3] * 0.03);
    pon(im, ri, fx, fy, pp[2] || 0, iP[1][0] * ri[2], yT, c0, ri[3]);
    if (d.tobW) {   // manos anchas: cerca del tobillo la canilla se recorta al ancho del hueso, para que no asomen los dedos
      const ym = Math.round(c1 - ri[3] * 0.22), w0 = Math.max(0, Math.round((iP[1][0] - d.tobW) * ri[2])), w1 = Math.min(ri[2], Math.round((iP[1][0] + d.tobW) * ri[2]));
      pon(im, ri, kx, ky, t2 - d2, iP[0][0] * ri[2], iP[0][1] * ri[3], 0, ym);
      pon(im, [ri[0] + w0, ri[1], w1 - w0, ri[3]], kx, ky, t2 - d2, iP[0][0] * ri[2] - w0, iP[0][1] * ri[3], ym - 1, c1);
    } else pon(im, ri, kx, ky, t2 - d2, iP[0][0] * ri[2], iP[0][1] * ri[3], 0, c1);
    pon(im, rs, X0, Y0, t1 - d1, sP[0][0] * rs[2], sP[0][1] * rs[3]);
  };
  const s = d.sepL, f = q.pies, [aAt, aAd] = an === 'ataca' ? golpeAt(fase) : [0, 0];
  const ala = lejos => { if (P.ala) pintaAla(x, d, I, P, E, ...en([d.alaH[0] + (lejos ? 0.05 : 0), d.alaH[1]]), q.inc, q.onda, an === 'ataca' ? d.alaS + 0.45 * aAt - 0.55 * aAd : null, lejos); };
  ala(true);
  pata('musloD', 'pataD', d.mD, d.pD, [d.hom[0] + s, d.hom[1]], f[3], d.pieD, -1, true);
  pata('musloT', 'pataT', d.mT, d.pT, [d.cad[0] + s, d.cad[1]], f[2], d.pieT, 1, true);
  if (P.cola) { const [X, Y] = en(d.rab); cadena(x, I.n, P.cola, X * E, Y * E, P.cola[2] * d.colP, E, 9, i => q.col - q.inc + i * d.colC + d.colO * (0.3 + i / 9) * sen(q.onda - i * 0.55)); }
  const [bx, by] = en([0, 0]); 
  if (d.gel) {   // bola de gelatina: se aplasta al caer y se estira al volar, sin cambiar de volumen
    const ey = 1 + 0.04 * q.res + d.gel * ((q.apl || 0) - 0.8 * aAt + 0.6 * aAd), r = P.cuerpo; x.save(); x.translate(bx * E, by * E); x.rotate(q.inc); x.scale(u / Math.sqrt(ey), u * ey); x.drawImage(I.n, r[0], r[1], r[2], r[3], -r[2] / 2, -r[3] / 2, r[2], r[3]); x.restore();
  } else pon(I.n, P.cuerpo, bx, by, -q.inc, P.cuerpo[2] / 2, P.cuerpo[3] / 2, 0, P.cuerpo[3], 1 + 0.03 * q.res);
  pata('musloT', 'pataT', d.mT, d.pT, d.cad, f[0], d.pieT, 1, false);
  pata('musloD', 'pataD', d.mD, d.pD, d.hom, f[1], d.pieD, -1, false);
  ala(false);
  if (P.cabeza) { const [hx, hy] = en(d.cue); pon(I.n, P.cabeza, hx + q.cx, hy - q.cy, -(q.inc * 0.4 + q.cab), P.cabeza[2] * d.cabP[0], P.cabeza[3] * d.cabP[1]); }
}
// ── Voladores ──
function armarV(x, a, an, fase, E) {
  const d = datos(a), I = _img[a], P = d.p, A = RIG_ALTO, u = E / A, w0 = fase * TAU, w = w0 + 0.35 * sen(w0);   // baja más rápido de lo que sube
  let inc = d.inc0 + (an === 'corre' ? 0.22 : an === 'anda' ? 0.1 : 0), bx = 0, by = -d.cy + 0.035 * sen(w), ab = null, pat = d.patA, cab = d.cab0 + 0.05 * sen(w - 0.7);
  if (an === 'ataca') {
    // Recoge las alas arriba, se lanza con las garras por delante y remonta.
    const p = fase, g = p < 0.35 ? -suave(p / 0.35) : p < 0.52 ? mez(-1, 1, suave((p - 0.35) / 0.17)) : 1 - suave((p - 0.52) / 0.48), at = Math.max(0, -g), ad = Math.max(0, g);
    inc = d.inc0 - 0.25 * at - 0.1 * ad; bx = -0.06 * at + 0.16 * ad; by = -d.cy - 0.07 * at + 0.09 * ad; pat = d.patA + 0.2 * at + 0.9 * ad; cab = d.cab0 + 0.25 * at - 0.05 * ad; ab = 0.15 + 0.95 * at - 0.75 * ad;
  }
  const ci = cos(inc), si = sen(inc), en = ([tx, ty]) => [bx + tx * ci + ty * si, by + tx * si - ty * ci];
  const pon = (im, r, X, Y, t, gx, gy, ex = 1) => { x.save(); x.translate(X * E, Y * E); x.rotate(-t); x.scale(u * ex, u); x.drawImage(im, r[0], r[1], r[2], r[3], -gx, -gy, r[2], r[3]); x.restore(); };
  const ala = lejos => pintaAla(x, d, I, P, E, ...en([d.hom[0] + (lejos ? 0.04 : 0), d.hom[1]]), inc, w, ab, lejos);
  ala(true);
  if (P.pata) { const [X, Y] = en([d.cadP[0] + 0.05, d.cadP[1]]); pon(I.o, P.pata, X, Y, pat - 0.15 - inc + 0.06 * sen(w - 1), P.pata[2] * d.patP[0], P.pata[3] * d.patP[1]); }
  if (P.cola) { const [X, Y] = en(d.rab); cadena(x, I.n, P.cola, X * E, Y * E, P.cola[2] * d.colP, E, 6, i => d.colA - inc + i * d.colC + d.colO * sen(w - 0.8 - i * 0.4)); }
  const [cx, cy] = en([0, 0]); pon(I.n, P.cuerpo, cx, cy, -inc, P.cuerpo[2] / 2, P.cuerpo[3] / 2);
  if (P.pata) { const [X, Y] = en(d.cadP); pon(I.n, P.pata, X, Y, pat - inc + 0.06 * sen(w - 0.7), P.pata[2] * d.patP[0], P.pata[3] * d.patP[1]); }
  if (P.cabeza) { const [X, Y] = en(d.cue); pon(I.n, P.cabeza, X, Y, -(inc * 0.35 + cab), P.cabeza[2] * d.cabP[0], P.cabeza[3] * d.cabP[1]); }
  ala(false);
}
// Dibuja la figura con el origen en el suelo; E = píxeles por alto de figura.
// ── Muchas patas (araña, cangrejo): cada pata es muslo + pata con la rodilla siempre hacia arriba ──
const BASEP = {
  cy: 0.42, tor: [0, 0], abd: [-0.4, 0.13], cabP: [0.5, 0.5], abdP: [0.95, 0.65],   // centro del cuerpo; abdomen respecto a él
  pt: [],                                     // patas cercanas [x, y de la articulación, x del pie], de delante hacia atrás
  lej: [0.05, 0.03, 0.05, 0.035],             // las del otro lado: corrimiento de la articulación (x, y) y del pie (x, y)
  mP: [[0.5, 0.08], [0.5, 0.92]], pP: [[0.5, 0.08], [0.5, 0.97]],
  hom: [0.2, 0.05], homI: [-0.2, 0.05], brA: 1.9, piA: 0.15, pinP: [0.2, 0.93], maA: -0.35, manP: [0.35, 0.1], punP: [0.4, 0.85], triP: [0.5, 0.6], triA: -0.08,
  paso: 0.1, salto: 0.15, alza: 0.09, oscuro: 0.6, lz: [2.6, 1.3, 1.6, 1.45],
};
// Golpe común: 0-0,35 carga · golpe seco · vuelve. Devuelve [cuánto carga, cuánto pega].
function golpeAt(p) { const g = p < 0.35 ? -suave(p / 0.35) : p < 0.5 ? mez(-1, 1, suave((p - 0.35) / 0.15)) : 1 - suave((p - 0.5) / 0.5); return [Math.max(0, -g), Math.max(0, g)]; }
// Pisada: [x, altura]. Apoyado retrocede a la velocidad del suelo; en el aire adelanta levantando la punta.
function pisa(p, S, ap, alza) { p -= Math.floor(p); if (p < ap) return [mez(S, -S, p / ap), 0]; const k = (p - ap) / (1 - ap); return [mez(-S, S, suave(k)), alza * sen(Math.PI * k)]; }
function armarP(x, a, an, fase, E) {
  const d = datos(a), I = _img[a], P = d.p, A = RIG_ALTO, u = E / A, w = fase * TAU, anda = an === 'anda' || an === 'corre', co = an === 'corre';
  const [at, ad] = an === 'ataca' ? golpeAt(fase) : [0, 0], r = anda || an === 'ataca' ? 0 : sen(w);
  const bx = -0.07 * at + 0.12 * ad, by = -d.cy - (anda ? 0.012 * cos(2 * w) : 0.012 * r) + 0.04 * at - 0.02 * ad, inc = (anda ? 0.025 * sen(2 * w + 0.6) : 0) - 0.13 * at + 0.1 * ad, ci = cos(inc), si = sen(inc);
  const en = (tx, ty) => [bx + tx * ci + ty * si, by + tx * si - ty * ci];
  const pon = (im, r2, X, Y, t, gx, gy, ey = 1) => { x.save(); x.translate(X * E, Y * E); x.rotate(-t); x.scale(u, u * ey); x.drawImage(im, r2[0], r2[1], r2[2], r2[3], -gx * r2[2], -gy * r2[3], r2[2], r2[3]); x.restore(); };
  const hueso = (r2, q2) => { const dx = (q2[1][0] - q2[0][0]) * r2[2], dy = (q2[1][1] - q2[0][1]) * r2[3]; return [Math.hypot(dx, dy) / A, Math.atan2(dx, dy)]; };
  const [L1, d1] = hueso(P.muslo, d.mP), [L2, d2] = hueso(P.pata, d.pP), ap = APOYO4[co ? 'corre' : 'anda'];
  const pata = (i, lejos) => {
    const [ax, ay, px] = d.pt[i], im = lejos ? I.o : I.n, [X0, Y0] = en(ax + (lejos ? d.lej[0] : 0), ay + (lejos ? d.lej[1] : 0));
    let [fx, fy] = anda ? pisa(fase + ((i + (lejos ? 1 : 0)) % 2) * 0.5 + i * 0.06, co ? d.salto : d.paso, ap, d.alza * (co ? 1.3 : 1)) : [0, 0];
    if (!anda && r) fx = 0;
    if (i === 0 && d.zarpa) { fx += -0.1 * at + 0.16 * ad; fy += 0.42 * at + 0.1 * ad; }      // la araña alza las patas de delante y las descarga
    const Tx = px + (lejos ? d.lej[2] : 0) + fx, Ty = -fy - (lejos ? d.lej[3] : 0), dx = Tx - X0, dy = Ty - Y0;
    const D = lim(Math.hypot(dx, dy), Math.abs(L1 - L2) + 0.002, (L1 + L2) * 0.998), dir = Math.atan2(dx, dy), am = Math.acos(lim((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1));
    const t1 = dir + am * (px >= ax ? 1 : -1), kx = X0 + sen(t1) * L1, ky = Y0 + cos(t1) * L1, t2 = Math.atan2(X0 + sen(dir) * D - kx, Y0 + cos(dir) * D - ky);
    pon(im, P.pata, kx, ky, t2 - d2, d.pP[0][0], d.pP[0][1]);
    pon(im, P.muslo, X0, Y0, t1 - d1, d.mP[0][0], d.mP[0][1]);
  };
  for (let i = d.pt.length; i--;) pata(i, true);
  if (P.abdomen) { const [X, Y] = en(d.tor[0] + d.abd[0], d.tor[1] + d.abd[1]); pon(I.n, P.abdomen, X, Y, -inc * 0.5 + 0.05 * sen(anda ? 2 * w - 1 : w - 0.8) + 0.25 * at - 0.12 * ad, d.abdP[0], d.abdP[1], 1 + 0.02 * r); }
  if (P.mano) {   // brazo del tridente
    const [X, Y] = en(...d.homI), t = d.maA + 0.1 * sen(w - 0.5) - 0.3 * at + 0.35 * ad, r2 = P.mano, [Lm, dm] = hueso(r2, [d.manP, d.punP]), mx = X + sen(t) * Lm, my = Y + cos(t) * Lm;
    if (P.tridente) pon(I.n, P.tridente, mx, my, -(d.triA + inc + 0.06 * sen(w - 1) - 0.1 * at + 0.15 * ad), d.triP[0], d.triP[1]);
    pon(I.n, r2, X, Y, t - dm, d.manP[0], d.manP[1]);
  }
  const brazoP = () => {
    const [X, Y] = en(...d.hom), t1 = d.brA + 0.07 * sen(w - 0.4) + 0.5 * at - 0.45 * ad, Lb = P.brazo[3] * 0.8 / A, ex = X + sen(t1) * Lb, ey = Y + cos(t1) * Lb;
    pon(I.n, P.brazo, X, Y, t1, 0.5, 0.1);
    pon(I.n, P.pinza, ex, ey, -(d.piA + 0.08 * sen(w - 1) - 0.35 * at + 1.25 * ad), d.pinP[0], d.pinP[1]);
  };
  const [cx, cy] = en(...d.tor); pon(I.n, P.cuerpo, cx, cy, -inc, d.cabP[0], d.cabP[1], 1 + 0.02 * r);
  for (let i = d.pt.length; i--;) pata(i, false);
  if (P.pinza) brazoP();
}
// ── Cinta: una pieza vertical que se dobla siguiendo una curva (cuerpo de serpiente, tentáculos) ──
function bez(p, n = 14) { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, m = 1 - t; o.push([0, 1].map(j => m * m * m * p[0][j] + 3 * m * m * t * p[1][j] + 3 * m * t * t * p[2][j] + t * t * t * p[3][j])); } return o; }
// pts: curva en altos de figura (y hacia arriba) · L: largo a dibujar · tex(s) → [pieza, fila] · k: grosor · volteo: refleja la pieza
function cinta(x, im, pts, L, tex, k, E, volteo) {
  const u = E / RIG_ALTO, ds = 0.018, ac = [0]; for (let i = 1; i < pts.length; i++) ac.push(ac[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  L = Math.min(L, ac[ac.length - 1]);
  const en = s => { s = lim(s, 0, L); let i = 1; while (i < ac.length - 1 && ac[i] < s) i++; const t = (s - ac[i - 1]) / (ac[i] - ac[i - 1] || 1); return [mez(pts[i - 1][0], pts[i][0], t), mez(pts[i - 1][1], pts[i][1], t)]; };
  for (let n = Math.ceil(L / ds); n--;) {
    const s = n * ds, [X, Y] = en(s), p0 = en(s - 0.03), p1 = en(s + 0.03), an = Math.atan2(p1[0] - p0[0], -(p1[1] - p0[1])), [r, v, vv] = tex(s, L), hs = Math.min(vv * 2.6, r[3] - v);
    if (hs <= 0.3) continue;
    x.save(); x.translate(X * E, -Y * E); x.rotate(-an); x.scale(u * k * (volteo ? -1 : 1), u); x.drawImage(im, r[0], r[1] + v, r[2], hs, -r[2] / 2, 0, r[2], hs * (ds * RIG_ALTO / vv)); x.restore();
  }
}
// ── Reptil sin patas (serpiente): cuello alzado y cuerpo que ondula; la onda se queda quieta en el suelo mientras avanza ──
const BASES = { r: 0.085, cab: [0.12, 0.62], cabP: [0.2, 0.96], cx: 0.12, amp: 0.13, lon: 0.5, lonC: 0.72, largo: 1.75, colaL: 0.6, oscuro: 0.6, lz: [2.7, 1.55, 1.5, 1.35] };
function armarS(x, a, an, fase, E) {
  const d = datos(a), I = _img[a], P = d.p, u = E / RIG_ALTO, w = fase * TAU, anda = an === 'anda' || an === 'corre', co = an === 'corre', [at, ad] = an === 'ataca' ? golpeAt(fase) : [0, 0];
  const lon = co ? d.lonC : d.lon, hx = d.cx + d.cab[0] + (anda ? 0.02 * sen(w) + (co ? 0.08 : 0.03) : 0.012 * sen(w)) - 0.16 * at + 0.42 * ad, hy = d.cab[1] + (anda ? 0.018 * sen(w + 1) - (co ? 0.06 : 0) : 0.014 * sen(w)) + 0.05 * at - 0.2 * ad;
  const gx = d.cx - 0.1 + 0.1 * ad, pts = bez([[hx, hy], [hx - 0.06 - 0.1 * ad, hy - 0.26 + 0.1 * ad], [d.cx + 0.34 - 0.1 * at + 0.05 * ad, d.r], [gx, d.r]], 18);
  const f = anda ? w : 0.25 * sen(w);
  if (d.aire) {
    pts.length = 0; const gy = d.aire + 0.035 * sen(w + 0.8);
    pts.push([hx + 0.012, hy + 0.05], ...bez([[hx, hy], [hx - 0.05, hy - 0.22], [gx + 0.24, gy - 0.02], [gx, gy]], 18));
    for (let i = 1; i <= 64; i++) { const q = i * 0.03, e = Math.min(1, q / 0.35); pts.push([gx - q * 0.8, gy + d.amp * e * (1 + q * 0.25) * sen(q / d.lon * TAU - w)]); }
  } else for (let i = 1; i <= 60; i++) { const q = i * 0.03, e = Math.min(1, q / 0.25); pts.push([gx - q, d.r + d.amp * e * (0.5 - 0.5 * cos(q / lon * TAU - f)) * (anda ? 1 : 0.85)]); }
  const Lc = d.largo - d.colaL, c = P.cuerpo, q = P.cola, hc = c[3] - 8;
  cinta(x, I.n, pts, d.largo, s => s < Lc ? [c, 4 + (s * RIG_ALTO) % hc, 3.6] : [q, 2 + (s - Lc) / d.colaL * (q[3] - 3), 0.018 / d.colaL * (q[3] - 3)], 1, E);
  const h = P.cabeza, t = -0.05 * sen(w - 0.6) + 0.22 * at - 0.12 * ad;
  x.save(); x.translate(hx * E, -hy * E); x.rotate(-t); x.scale(u, u); x.drawImage(I.n, h[0], h[1], h[2], h[3], -h[2] * d.cabP[0], -h[3] * d.cabP[1], h[2], h[3]); x.restore();
}
// ── Peces que nadan en el aire (tipo 'nada'): el cuerpo se dobla de la cabeza a la cola, la aleta rema y la mandíbula muerde ──
const BASEN = { cy: 0.5, ancla: 0.36, giro: 1.05, onda: 2.3, sube: 0.05, manX: 0, manY: 0, manP: [0.1, 0.2], aleX: 0, aleY: 0, aleP: [0.85, 0.2], boca: 0.1, ritmo: 1.25, oscuro: 0.6, lz: [2.6, 1.3, 1.6, 1.3] };
function armarN(x, a, an, fase, E) {
  const d = datos(a), I = _img[a], P = d.p, u = E / RIG_ALTO, w = fase * TAU, [at, ad] = an === 'ataca' ? golpeAt(fase) : [0, 0], fz = an === 'corre' ? 1.2 : an === 'anda' ? 1 : 0.7;
  const c = P.cuerpo, N = 40, dx = c[2] / N, xa = d.ancla * c[2], [fr, br] = [c[2] - xa, xa];   // la cabeza va a la derecha
  x.save(); x.translate((-0.1 * at + 0.24 * ad) * E, -(d.cy + 0.03 * sen(w - 1) + 0.03 * at) * E); x.rotate(-0.04 * cos(w - 1) * fz - 0.16 * at + 0.12 * ad); x.scale(u, u);
  // Cada columna gira un poco más que la anterior: de lado se ve más angosta y corrida en vertical.
  const th = v => d.giro * fz * Math.pow(Math.max(0, v), 1.35) * cos(w - d.onda * v), col = (i, X) => {
    const v = 1 - (i + 0.5) / N, t = th(v), k = Math.max(0.22, cos(t)), y = d.sube * RIG_ALTO * v * v * sen(w - d.onda * v);
    return [k, y, X];
  };
  const i0 = Math.round((1 - d.ancla) * N); let X = 0; const xs = [];
  for (let i = i0; i < N; i++) { const q = col(i, X); xs.push([i, ...q]); X += dx * q[0]; } const frente = X;
  X = 0; for (let i = i0 - 1; i >= 0; i--) { const q = col(i, 0); X -= dx * q[0]; q[2] = X; xs.push([i, ...q]); }
  const cx = c[2] / 2 - (1 - i0 / N) * c[2];   // deja el centro del dibujo en el origen
  xs.sort((p, q) => p[0] - q[0]);
  if (P.mand) {   // detrás del cuerpo: así la bisagra queda tapada
    const m = P.mand, ab = d.boca * (0.5 + 0.5 * sen(w)) * (1 - ad) + 0.42 * at;
    x.drawImage(I.o, m[0], m[1], m[2], m[3], cx + frente + d.manX - m[2] * d.manP[0], d.manY - m[3] * d.manP[1], m[2], m[3]);   // fondo oscuro de la boca
    x.save(); x.translate(cx + frente + d.manX, d.manY); x.rotate(ab); x.drawImage(I.n, m[0], m[1], m[2], m[3], -m[2] * d.manP[0], -m[3] * d.manP[1], m[2], m[3]); x.restore();
  }
  for (const [i, k, y, Xi] of xs) x.drawImage(I.n, c[0] + i * dx, c[1], Math.min(dx + 0.8, c[2] - i * dx), c[3], cx + Xi, y - c[3] / 2, dx * k + 0.8, c[3]);
  if (P.aleta) { const m = P.aleta; x.save(); x.translate(cx + d.aleX, d.aleY); x.rotate(0.35 * sen(w * 1 - 0.5) + 0.3 * at); x.scale(1, 0.8 + 0.25 * cos(w)); x.drawImage(I.n, m[0], m[1], m[2], m[3], -m[2] * d.aleP[0], -m[3] * d.aleP[1], m[2], m[3]); x.restore(); }
  x.restore();
}
// ── Fantasmas (tipo 'flota'): la túnica ondea de los hombros a la punta y las mangas van con retraso ──
const BASEF = { alto: 0.62, hom: 0.02, tel: 0.05, onda: 4.2, cola: 0.14, cabO: [0.02, 0.03], cabP: [0.55, 0.9], brX: [0.1, -0.09], brY: -0.06, brA: 1.15, brC: 0.06, brP: 0.45, aurO: [0, 0.5], ritmo: 0.5, oscuro: 0.72, lz: [2.6, 1.3, 1.8, 1.55] };
function armarF(x, a, an, fase, E) {
  const d = datos(a), I = _img[a], P = d.p, A = RIG_ALTO, u = E / A, w = fase * TAU, [at, ad] = an === 'ataca' ? golpeAt(fase) : [0, 0], v = an === 'corre' ? 1.5 : an === 'anda' ? 1 : 0.35;
  const inc = 0.05 * v + 0.02 * sen(w - 0.6) - 0.14 * at + 0.2 * ad, X0 = -0.08 * at + 0.2 * ad, Y0 = -(d.alto + 0.025 * sen(w) + 0.05 * at - 0.02 * ad), ci = cos(inc), si = sen(inc);
  const en = (tx, ty) => [X0 + tx * ci + ty * si, Y0 + tx * si - ty * ci];
  const brazo = lejos => {
    const [X, Y] = en(d.brX[lejos ? 0 : 1], d.brY), f = lejos ? 0.7 : 0, r = P.brazo;
    cadena(x, lejos ? I.o : I.n, r, X * E, Y * E, r[2] * d.brP, E, 9, i => d.brA + (lejos ? 0.15 : 0) + i * d.brC * (1 - 0.6 * at) + 0.09 * (0.5 + i / 6) * sen(w - f - i * 0.4) + 1.0 * at - 0.75 * ad);
  };
  if (P.aureola) { const [X, Y] = en(d.cabO[0] + d.aurO[0], d.cabO[1] + d.aurO[1] + 0.015 * sen(w - 1.2)), r = P.aureola; x.save(); x.translate(X * E, Y * E); x.rotate(inc * 0.4 + 0.06 * sen(w - 1.5)); x.scale(u, u); x.drawImage(I.n, r[0], r[1], r[2], r[3], -r[2] / 2, -r[3] / 2, r[2], r[3]); x.restore(); }
  brazo(true);
  // Túnica: franjas de 3 filas corridas de lado; abajo se mueve más y, al avanzar, queda atrás.
  const r = P.cuerpo, [bx, by] = en(0, 0), h = 3, cor = s => A * (d.tel * Math.pow(s, 1.3) * sen(w - d.onda * s) - d.cola * v * s * s - 0.12 * (ad - at) * s * s);
  x.save(); x.translate(bx * E, by * E); x.rotate(inc * 0.5); x.scale(u, u);
  for (let y = 0; y < r[3]; y += h) { const hh = Math.min(h + 0.8, r[3] - y), c0 = cor(y / r[3]), c1 = cor(Math.min(1, (y + h) / r[3])), k = (c1 - c0) / h; x.save(); x.transform(1, 0, k, 1, c0 - k * y, 0); x.drawImage(I.n, r[0], r[1] + y, r[2], hh, -r[2] / 2, y - d.hom * A, r[2], hh); x.restore(); }
  x.restore();
  const c = P.cabeza, [hx, hy] = en(...d.cabO); x.save(); x.translate(hx * E, hy * E); x.rotate(inc * 0.4 + 0.05 * sen(w - 0.9) - 0.12 * at + 0.14 * ad); x.scale(u, u); x.drawImage(I.n, c[0], c[1], c[2], c[3], -c[2] * d.cabP[0], -c[3] * d.cabP[1], c[2], c[3]); x.restore();
  brazo(false);
}
// ── Baba (tipo 'gelatina'): se arrastra con una onda que recorre la base de atrás hacia delante; los ojos se bambolean ──
const BASEG = { onda: 5.2, amp: 0.13, alt: 0.07, vai: 0.05, ciclo: 0.42, lz: [2.6, 1.3, 1.7, 1.55] };
let _tmpG = null;
function armarG(x, a, an, fase, E) {
  const d = datos(a), I = _img[a], r = d.p.cuerpo, u = E / RIG_ALTO, w = fase * TAU, [at, ad] = an === 'ataca' ? golpeAt(fase) : [0, 0], m = an === 'corre' ? 1.25 : an === 'anda' ? 1 : 0.3;
  const c = _tmpG || (_tmpG = document.createElement('canvas')), M = 60; c.width = r[2] + M * 2; c.height = Math.ceil(r[3] * 1.4); const g = c.getContext('2d'), H = c.height;
  const N = 48, dx = r[2] / N, an2 = []; let tot = 0;
  for (let i = 0; i < N; i++) { const k = 1 + 2.2 * d.amp * m * cos(w + d.onda * (1 - i / N)); an2.push(k); tot += k * dx; }
  let X = M + (r[2] - tot) / 2;
  for (let i = 0; i < N; i++) { const ey = (1 + d.alt * m * -cos(w + d.onda * (1 - i / N))) * (1 + 0.12 * at - 0.1 * ad); g.drawImage(I.n, r[0] + i * dx, r[1], Math.min(dx + 0.8, r[2] - i * dx), r[3], X, H - r[3] * ey, dx * an2[i] + 0.8, r[3] * ey); X += dx * an2[i]; }
  const cor = s => RIG_ALTO * (d.vai * s * s * sen(w - 2.4 * s) + s * s * (0.05 * (m - 0.3) - 0.16 * at + 0.3 * ad)), h = 3;   // s: 0 suelo, 1 ojos
  x.save(); x.translate((-0.03 * at + 0.08 * ad) * E, 0); x.scale(u, u);
  for (let y = 0; y < H; y += h) { const s0 = (H - y) / r[3], s1 = (H - y - h) / r[3], k = (cor(s1) - cor(s0)) / h; x.save(); x.transform(1, 0, k, 1, cor(s0) - k * (y - H), 0); x.drawImage(c, 0, y, c.width, Math.min(h + 0.8, H - y), -c.width / 2, y - H, c.width, Math.min(h + 0.8, H - y)); x.restore(); }
  x.restore();
}
// ── Pulpo: cada tentáculo es una cinta que pisa, empuja y enrosca la punta ──
const BASET = { cy: 0.36, cabP: [0.6, 0.9], pt: [[-0.12, -0.42], [-0.05, -0.2], [0.03, 0.05], [0.11, 0.3]], ptL: [[-0.08, -0.3], [0.0, -0.06], [0.1, 0.2]], ancho: 1, mano: [0.42, 0.62], paso: 0.1, salto: 0.15, alza: 0.08, oscuro: 0.62, lz: [2.4, 1.2, 1.6, 1.4] };
function armarT(x, a, an, fase, E) {
  const d = datos(a), I = _img[a], P = d.p, u = E / RIG_ALTO, w = fase * TAU, anda = an === 'anda' || an === 'corre', co = an === 'corre', [at, ad] = an === 'ataca' ? golpeAt(fase) : [0, 0];
  const bx = -0.06 * at + 0.08 * ad + (co ? 0.04 : 0), by = d.cy + (anda ? 0.022 * sen(2 * w) : 0.014 * sen(w)) - 0.05 * at + 0.03 * ad, inc = (co ? 0.12 : anda ? 0.04 : 0) - 0.1 * at + 0.14 * ad, ap = APOYO4[co ? 'corre' : 'anda'];
  const tex = r => (s, L) => [r, s / L * (r[3] - 1), 0.018 / L * r[3]];
  const rizo = (pts, dir, R, vueltas, a0) => { const [X, Y] = pts[pts.length - 1]; for (let i = 1; i <= 12; i++) { const t = i / 12 * vueltas, q = R * (1 - 0.45 * i / 12); pts.push([X + dir * q * sen(t + a0) - dir * R * sen(a0), Y + R * cos(a0) - q * cos(t + a0)]); } };
  const tent = (i, [ax, px], lejos) => {
    const dir = px >= ax ? 1 : -1, [fx, fy] = anda ? pisa(fase + ((i * 2 + (lejos ? 1 : 0)) % 5) / 5, co ? d.salto : d.paso, ap, d.alza) : [0.012 * sen(w + i), 0], X = px + fx, Y = 0.03 + fy + (lejos ? 0.03 : 0), Ax = bx + ax, Ay = by + 0.05;
    const pts = bez([[Ax, Ay], [Ax + dir * 0.05, Ay - 0.16], [mez(Ax, X, 0.55) - dir * 0.02, Y - 0.01], [X, Y]], 14);
    rizo(pts, dir, 0.055 + 0.008 * sen(w + i * 1.3), 3.3 + 0.5 * sen(w + i * 1.7), 0);
    cinta(x, lejos ? I.o : I.n, pts, 9, tex(i % 2 ? P.vent : P.tent), d.ancho, E, dir < 0);
  };
  d.ptL.forEach((q, i) => tent(i, q, true));
  if (P.orbe) {   // el tentáculo que sostiene el orbe
    const mx = d.mano[0] + bx - 0.14 * at + 0.2 * ad + 0.015 * sen(w - 0.7), my = d.mano[1] + 0.03 * sen(w - 1) + 0.14 * at - 0.12 * ad, r = P.orbe, k = 1 + 0.15 * at + 0.35 * ad + 0.04 * sen(w * 2);
    const pts = bez([[bx + 0.12, by + 0.06], [bx + 0.3, by - 0.1], [mx + 0.14, my - 0.2], [mx + 0.03, my - 0.06]], 14); rizo(pts, -1, 0.05, 2.6, 0);
    cinta(x, I.n, pts, 9, tex(P.vent), d.ancho * 0.85, E, false);
    x.save(); x.translate(mx * E, -(my + 0.05) * E); x.scale(u * k, u * k); x.drawImage(I.n, r[0], r[1], r[2], r[3], -r[2] / 2, -r[3] / 2, r[2], r[3]); x.restore();
  }
  [0, 3, 1, 2].forEach(i => d.pt[i] && tent(i + 1, d.pt[i], false));
  const h = P.cabeza, ey = 1 + (anda ? 0.03 * sen(2 * w - 0.8) : 0.02 * sen(w - 0.5)) - 0.05 * at + 0.04 * ad;
  x.save(); x.translate(bx * E, -(by - 0.03) * E); x.rotate(inc); x.scale(u / Math.sqrt(ey), u * ey); x.drawImage(I.n, h[0], h[1], h[2], h[3], -h[2] * d.cabP[0], -h[3] * d.cabP[1], h[2], h[3]); x.restore();
}
function armar(x, a, an, fase, E) {
  E *= RIGS[a].esc || 1;   // escala propia, para que mida lo mismo que su arte
  if (RIGS[a].tipo === 'cuatro') return armar4(x, a, an, fase, E);
  if (RIGS[a].tipo === 'vuela') return armarV(x, a, an, fase, E);
  if (RIGS[a].tipo === 'patas') return armarP(x, a, an, fase, E);
  if (RIGS[a].tipo === 'repta') return armarS(x, a, an, fase, E);
  if (RIGS[a].tipo === 'flota') return armarF(x, a, an, fase, E);
  if (RIGS[a].tipo === 'gelatina') return armarG(x, a, an, fase, E);
  if (RIGS[a].tipo === 'nada') return armarN(x, a, an, fase, E);
  if (RIGS[a].tipo === 'tentaculos') return armarT(x, a, an, fase, E);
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
    if (cer && P.escudo) pon('escudo', mx + (d.escC ? 0 : 0.02), my - 0.01, d.escC ? 0.12 * sen(fase * TAU - 0.8) - q.inc * 0.5 : -(q.inc + (t2 - q.inc - d.brC[0] - d.brC[1]) * 0.4), P.escudo[2] * d.escP[0], P.escudo[3] * d.escP[1], false);
  };
  if (P.ala) {
    const wa = fase * TAU, [aAt, aAd] = an === 'ataca' ? golpeAt(fase) : [0, 0], ab = an === 'ataca' ? d.alaS + 0.4 * aAt - 0.6 * aAd : null;
    for (const l of [true, false]) pintaAla(x, d, I, P, E, ...enTorso(d.alaH[0] + (l ? 0.07 : 0), d.alaH[1]), q.inc, wa, ab, l);
  }
  if (d.cola2) { const [X, Y] = enTorso(d.cola2[0], d.cola2[1]); cadena(x, I.o, P.cola, X * E, Y * E, P.cola[2] * d.colP, E, 9, i => d.cola2[2] - q.inc + i * d.cola2[3] + 1.2 * d.colO * (0.3 + i / 9) * sen(fase * TAU + 1.7 - i * 0.5)); }
  brazo(d.sepH, q.bf, true, !d.armaCerca);
  if (P.cola) { const [X, Y] = enTorso(d.rab[0], d.rab[1]); cadena(x, I.n, P.cola, X * E, Y * E, P.cola[2] * d.colP, E, 8, i => d.colA - q.inc + i * d.colC + d.colO * (0.3 + i / 8) * sen(fase * TAU - i * 0.5)); }
  pierna(q.pf, d.sepC / 2, true);
  pierna(q.pc, -d.sepC / 2, false);
  const [tx, ty] = enTorso(d.torX, -d.torB);
  pon('torso', tx, ty, -q.inc, P.torso[2] / 2, P.torso[3], false, 1 + 0.012 * q.res, 1 + 0.022 * q.res);
  brazo(-d.sepH, q.bc, false, d.armaCerca);
  const [cx, cy] = enTorso(d.cabX, d.cuello + 0.016 * q.res + q.cabY);
  if (d.halo) {
    x.save(); x.translate((cx + 0.03) * E, (cy - P.cabeza[3] / RIG_ALTO * d.cabP[1] - 0.045 - 0.008 * sen(fase * TAU)) * E); x.lineWidth = 0.034 * E; x.strokeStyle = '#7a5a12'; x.beginPath(); x.ellipse(0, 0, 0.075 * E, 0.02 * E, 0, 0, TAU); x.stroke();
    x.lineWidth = 0.02 * E; x.strokeStyle = d.halo; x.stroke(); x.restore();
  }
  pon('cabeza', cx, cy, -(q.inc + q.cab), P.cabeza[2] * d.cabP[0], P.cabeza[3] * d.cabP[1], false);
}
// Memoria: con muchos cuadros horneados suelta las animaciones que nadie usa desde hace rato (celulares).
const MAX_CUADROS = 360; let _nCuadros = 0;
function soltar(ahora) {
  for (const [k, arr] of [..._hor].sort((a, b) => (a[1].t || 0) - (b[1].t || 0))) {
    if (_nCuadros <= MAX_CUADROS * 0.7 || ahora - (arr.t || 0) < 6000) break;
    for (const c of arr) if (c) { _nCuadros--; for (const n in c._t || {}) c._t[n].width = 0; c.width = 0; }
    _hor.delete(k);
  }
}
const CUADROS = { anda: 16, corre: 14, quieto: 12, ataca: 14 }, ALTO_H = 150;
// Cuadro horneado (una vez) de una animación: lienzo con el origen (suelo, centro) en (ox, oy) y mh = alto de la figura.
export function cuadroRig(a, an, fase) {
  const N = CUADROS[an], i = Math.floor((((fase % 1) + 1) % 1) * N) % N, k = a + '|' + an;
  let arr = _hor.get(k); if (!arr) _hor.set(k, arr = new Array(N));
  arr.t = performance.now();
  if (arr[i]) return arr[i];
  if (++_nCuadros > MAX_CUADROS) soltar(arr.t);
  const h = ALTO_H, c = document.createElement('canvas'), lz = datos(a).lz || (tipoRig(a) ? [2.4, 1.2, 1.5, 1.4] : [an === 'ataca' ? 2.1 : 1.8, 0.85, 1.5, 1.43]);
  c.width = Math.round(h * lz[0]); c.height = Math.round(h * lz[2]);
  c.ox = Math.round(h * lz[1]); c.oy = Math.round(h * lz[3]); c.mh = h;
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
  if (tipoRig(a) === 'vuela' || tipoRig(a) === 'nada' || tipoRig(a) === 'flota' || datos(a).aire) {
    // Aletea (o nada) siempre, más rápido si avanza; los chicos baten más seguido.
    st.f += q.dt * datos(a).ritmo * (1.5 + Math.min(1.2, vel / q.alto * 0.35)); st.f -= Math.floor(st.f);
    st.an = vel > (st.an === 'corre' ? 90 : 120) ? 'corre' : vel > (st.an === 'quieto' ? 14 : 8) ? 'anda' : 'quieto';
    return cuadroRig(a, st.an, st.f);
  }
  if (q.aire) return cuadroRig(a, 'corre', datos(a).brinco ? 0.7 : 0.02);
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
