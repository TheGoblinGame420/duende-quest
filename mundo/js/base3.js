// ═══════════════════════════════════════════════════════
// LA BASE DEL DUENDE EN ORIGINS (v488)
//
// El mismo patio de CLASSIC (functions/mmo/casa.js: c.casa.p) como un terreno a las afueras del
// pueblo; desde v495, donde el jugador la funde, siempre fuera de la aldea (b3 y pd en mmo/js/casa.js).
// Cada jugador ve SU base: es solo cliente y se dibuja con los datos del mensaje { t: 'patio' }.
// Construir, recoger, entrenar y mover mandan { t: 'patio', a, id } y el servidor mira que estés a menos de BASE3D.r m.
// Estilo del arte de la base (assets/casa/*.webp): techo de paja ichu, adobe, piedra inca con musgo,
// madera, tejidos andinos y brillos esmeralda/dorados. Piezas de cajas y prismas fundidas con el kit
// (KIT.fundir + KIT.material: mismo acabado, niebla y luz de noche que el pueblo). Marcas de obra:
// 3 piedra con juntas, 7 brasa (brilla de noche), 0 color liso.
// ═══════════════════════════════════════════════════════
import * as THREE from 'three';
import { triangulos } from './kenney.js?v=531';
import { OBRA_FX } from './arquitectura.js?v=531';
import { BASE3D, BASE_DEF, BASE_IDS, baseRy, baseAMundo, mundoABase, CASA_TAM, PUAS, sitiosPuas, PIEZAS } from '/mmo/js/casa.js?v=531';

const C = {
  ichu: '#d9b45a', ichuO: '#a9853a', adobe: '#d8b48a', adobeO: '#b98f63', piedra: '#9a958a', musgo: '#6f8f3a',
  madera: '#8a5a2e', maderaO: '#5e3b1c', tierra: '#6b4526', tierraC: '#8a5a33', hoja: '#3f9a3a', hojaC: '#72c84a',
  agua: '#2fb6c9', aguaO: '#1d7f9a', rojo: '#b8322a', oro: '#e3b25b', esmeralda: '#34d399', fuego: '#ff8a2a', hierro: '#4b5563',
  paja: '#e5c46a', blanco: '#f1ece0',
};
const rnd = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
// v518: ¿es un color de madera? (marrón: rojo > verde > azul, sin llegar a dorado, naranja ni rojo de tela)
const esMadera = col => { if (typeof col !== 'string' || col[0] !== '#' || col.length !== 7) return false; const r = parseInt(col.slice(1, 3), 16) / 255, g = parseInt(col.slice(3, 5), 16) / 255, b = parseInt(col.slice(5, 7), 16) / 255; return r > g && g > b && r < .8 && r > .2 && g / r > .5 && g / r < .78 && b / r < .5; };

// Junta triángulos por marca de obra. Cada cara se orienta hacia fuera (según `fuera`).
function Lienzo() {
  const por = new Map();
  // Marca + 0,5 = «edificio modelado» en el shader de obra (arquitectura.js): respeta el color y solo pone grano
  // (2,5 paja, 3,5 piedra). La 7 (brasa) va sin el medio: brilla de noche.
  // v518: con ao activo (muebles de la casa 3D) la madera lleva la veta pintada de obra_hd (marca 4) y cada vértice se
  // oscurece cerca del suelo (oclusión): los muebles quedan apoyados y con volumen. Las caras que miran arriba casi no.
  let aoOn = false, caja0 = null;   // caja0: [x0, z0, x1, z1] de lo dibujado desde marcarCaja() (sombra de contacto)
  const tri = (a, b, c, col, t) => {
    let ao = null;
    if (caja0) for (const p of [a, b, c]) { if (p[0] < caja0[0]) caja0[0] = p[0]; if (p[2] < caja0[1]) caja0[1] = p[2]; if (p[0] > caja0[2]) caja0[2] = p[0]; if (p[2] > caja0[3]) caja0[3] = p[2]; }
    if (aoOn) {
      if (!t && esMadera(col)) t = 4;
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const ny = u[2] * v[0] - u[0] * v[2], nl = Math.hypot(u[1] * v[2] - u[2] * v[1], ny, u[0] * v[1] - u[1] * v[0]) || 1, arriba = ny / nl > .7;
      ao = [a, b, c].map(p => { const k = .62 + .38 * Math.min(1, Math.max(0, (p[1] - .1) / .75)); return arriba ? Math.max(k, .93) : k; });
    }
    t = t === 7 ? 7 : (t || 0) + .5; let l = por.get(t); if (!l) por.set(t, l = []); l.push(ao ? [a, b, c, col, ao] : [a, b, c, col]);
  };
  const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
  const cruz = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  function cara(a, b, c, d, col, t, fuera) {
    const n = cruz(sub(b, a), sub(c, a)), ok = n[0] * fuera[0] + n[1] * fuera[1] + n[2] * fuera[2] >= 0;
    if (ok) { tri(a, b, c, col, t); if (d) tri(a, c, d, col, t); }
    else { tri(a, c, b, col, t); if (d) tri(a, d, c, col, t); }
  }
  // Caja con base en y0; ry gira en torno a su centro.
  function caja(x, y0, z, w, h, d, col, t, ry, colTapa) {
    const cs = Math.cos(ry || 0), sn = Math.sin(ry || 0);
    const P = (i, j, k) => { const lx = i * w / 2, lz = k * d / 2; return [x + lx * cs + lz * sn, y0 + j * h, z - lx * sn + lz * cs]; };
    const R = (v) => [v[0] * cs + v[2] * sn, v[1], -v[0] * sn + v[2] * cs];
    cara(P(1, 0, -1), P(1, 1, -1), P(1, 1, 1), P(1, 0, 1), col, t, R([1, 0, 0]));
    cara(P(-1, 0, -1), P(-1, 0, 1), P(-1, 1, 1), P(-1, 1, -1), col, t, R([-1, 0, 0]));
    cara(P(-1, 0, 1), P(1, 0, 1), P(1, 1, 1), P(-1, 1, 1), col, t, R([0, 0, 1]));
    cara(P(-1, 0, -1), P(-1, 1, -1), P(1, 1, -1), P(1, 0, -1), col, t, R([0, 0, -1]));
    cara(P(-1, 1, -1), P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), colTapa || col, t, [0, 1, 0]);
  }
  // Prisma de n lados (troncos, estanques, pilares); eje 'y' de pie o 'x' tumbado.
  function prisma(x, y, z, r, h, n, col, t, eje, colTapa, ry) {
    const cs = Math.cos(ry || 0), sn = Math.sin(ry || 0);
    const pt = (a, l) => { let p = eje === 'x' ? [l - h / 2, Math.sin(a) * r, Math.cos(a) * r] : [Math.cos(a) * r, l, Math.sin(a) * r]; return [x + p[0] * cs + p[2] * sn, y + p[1], z - p[0] * sn + p[2] * cs]; };
    for (let i = 0; i < n; i++) {
      const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, am = (a0 + a1) / 2;
      const f = eje === 'x' ? [0, Math.sin(am), Math.cos(am)] : [Math.cos(am), 0, Math.sin(am)];
      const fr = [f[0] * cs + f[2] * sn, f[1], -f[0] * sn + f[2] * cs];
      cara(pt(a0, 0), pt(a1, 0), pt(a1, h), pt(a0, h), col, t, fr);
      const c0 = eje === 'x' ? [x + (-h / 2) * cs, y, z - (-h / 2) * sn] : [x, y, z], c1 = eje === 'x' ? [x + (h / 2) * cs, y, z - (h / 2) * sn] : [x, y + h, z];
      const ax = eje === 'x' ? [cs, 0, -sn] : [0, 1, 0];
      cara(c1, pt(a0, h), pt(a1, h), null, colTapa || col, t, ax);
      cara(c0, pt(a1, 0), pt(a0, 0), null, colTapa || col, t, ax.map(v => -v));
    }
  }
  // Pirámide/cono de n lados (techos de ichu, plantas, montones de paja).
  function cono(x, y, z, r, h, n, col, t, rot) {
    const pt = a => [x + Math.cos(a + (rot || 0)) * r, y, z + Math.sin(a + (rot || 0)) * r], cima = [x, y + h, z];
    for (let i = 0; i < n; i++) {
      const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, am = (a0 + a1) / 2 + (rot || 0);
      cara(pt(a0), pt(a1), cima, null, col, t, [Math.cos(am), r / Math.max(h, .01), Math.sin(am)]);
    }
  }
  // Tejado a dos aguas (alero incluido), cumbrera a lo largo de x.
  function tejado(x, y, z, L, S, alto, col, colG) {
    const a0 = [x - L, y, z + S], a1 = [x + L, y, z + S], b0 = [x - L, y, z - S], b1 = [x + L, y, z - S], c0 = [x - L, y + alto, z], c1 = [x + L, y + alto, z];
    cara(a0, a1, c1, c0, col, 2, [0, 1, 1]); cara(b1, b0, c0, c1, col, 2, [0, 1, -1]);
    cara(a0, c0, b0, null, colG || col, 0, [-1, 0, 0]); cara(a1, b1, c1, null, colG || col, 0, [1, 0, 0]);
    // Flecos de paja bajo el alero.
    cara([x - L, y, z + S], [x + L, y, z + S], [x + L, y - .12, z + S + .05], [x - L, y - .12, z + S + .05], C.ichuO, 0, [0, -1, 1]);
    cara([x + L, y, z - S], [x - L, y, z - S], [x - L, y - .12, z - S - .05], [x + L, y - .12, z - S - .05], C.ichuO, 0, [0, -1, -1]);
  }
  const piezas = () => [...por.entries()].map(([t, l]) => ({ geo: triangulos(l, t) }));
  return { mods: [], caja, prisma, cono, tejado, piezas, vacio: () => !por.size, ao: v => { aoOn = !!v; }, marcarCaja: () => { caja0 = [1e9, 1e9, -1e9, -1e9]; }, soltarCaja: () => { const c = caja0; caja0 = null; return c && c[0] < c[2] ? c : null; } };
}

// ── Una pieza por estructura y nivel (origen: centro del suelo; frente hacia z+) ──
function poste(L, x, z, h, col) { L.caja(x, 0, z, .18, h, .18, col || C.madera); }
function cerco(L, w, d, h, sem, piedra) {
  if (piedra) {   // murete de piedra inca con musgo
    for (const [x, z, a, b] of [[0, d / 2, w, .5], [0, -d / 2, w, .5], [w / 2, 0, .5, d], [-w / 2, 0, .5, d]]) {
      L.caja(x, 0, z, a, h, b, C.piedra, 3, 0, C.musgo);
    }
    return;
  }
  const n = Math.max(2, Math.round(w / 1.1)), m = Math.max(2, Math.round(d / 1.1));
  for (let i = 0; i <= n; i++) { poste(L, -w / 2 + i * w / n, d / 2, h + rnd(i, sem) * .15); poste(L, -w / 2 + i * w / n, -d / 2, h + rnd(sem, i) * .15); }
  for (let j = 1; j < m; j++) { poste(L, w / 2, -d / 2 + j * d / m, h); poste(L, -w / 2, -d / 2 + j * d / m, h); }
  for (const y of [h * .4, h * .8]) {
    L.caja(0, y, d / 2, w, .1, .08, C.maderaO); L.caja(0, y, -d / 2, w, .1, .08, C.maderaO);
    L.caja(w / 2, y, 0, .08, .1, d, C.maderaO); L.caja(-w / 2, y, 0, .08, .1, d, C.maderaO);
  }
}
function farol(L, x, z, h) { poste(L, x, z, h, C.maderaO); L.caja(x, h, z, .34, .4, .34, C.hierro); L.caja(x, h + .06, z, .24, .28, .24, C.fuego, 7); L.cono(x, h + .4, z, .28, .22, 4, C.hierro, 0, Math.PI / 4); }
function tejido(L, x, y, z, w, h, ry) {   // manta andina colgada: rojo con franjas de colores
  L.caja(x, y, z, w, h, .05, C.rojo, 0, ry);
  const cols = ['#f2c14e', '#2f855a', '#2563eb', '#f2c14e'];
  cols.forEach((c, i) => L.caja(x, y + h * (.15 + i * .22), z, w * 1.01, h * .07, .07, c, 0, ry));
}

const ESTR = {
  vacio(L) {   // terreno marcado con estacas y cuerda
    for (const [x, z] of [[-1.8, -1.3], [1.8, -1.3], [1.8, 1.3], [-1.8, 1.3]]) poste(L, x, z, .7);
    L.caja(0, .6, 1.3, 3.6, .04, .04, C.blanco); L.caja(0, .6, -1.3, 3.6, .04, .04, C.blanco);
    L.caja(1.8, .6, 0, .04, .04, 2.6, C.blanco); L.caja(-1.8, .6, 0, .04, .04, 2.6, C.blanco);
    poste(L, 0, 1.6, 1.1); L.caja(0, .8, 1.62, .9, .5, .08, C.madera);
  },
  huerto(L, nv) {
    const w = 3.6 + nv * .6, d = 2.6 + nv * .3, sur = nv + 1;
    L.caja(0, 0, 0, w, .18, d, C.tierra);
    for (let i = 0; i < sur; i++) {
      const z = -d / 2 + (i + .5) * d / sur;
      L.caja(0, .18, z, w - .4, .16, d / sur * .55, C.tierraC);
      for (let k = 0; k < 4 + nv; k++) {
        const x = -w / 2 + .5 + k * (w - 1) / (3 + nv), alto = .3 + nv * .12 + rnd(i, k) * .15;
        L.cono(x, .32, z, .16 + nv * .03, alto, 5, rnd(k, i) > .5 ? C.hoja : C.hojaC);
        if (nv >= 2 && rnd(i * 3, k) > .55) L.caja(x, .32 + alto, z, .1, .1, .1, rnd(i, k * 7) > .5 ? C.esmeralda : C.oro, 7);   // hierbas mágicas que brillan
        if (nv >= 3 && rnd(i, k * 5) > .7) { L.caja(x + .2, .32, z + .1, .06, .2, .06, C.blanco); L.cono(x + .2, .5, z + .1, .16, .12, 6, C.rojo); }   // hongos
      }
    }
    if (nv === 1) cerco(L, w + .3, d + .3, .6, 1);
    else cerco(L, w + .5, d + .5, .35, 1, true);
    if (nv >= 3) {   // espantapájaros con chullo y poncho
      const x = w / 2 - .2, z = -d / 2 - .1;
      poste(L, x, z, 2.1); L.caja(x, 1.45, z, 1.2, .12, .12, C.maderaO);
      L.caja(x, 1.0, z, .7, .6, .3, C.rojo); L.caja(x, 1.15, z, .72, .08, .32, C.oro);
      L.caja(x, 1.62, z, .36, .36, .32, C.paja); L.cono(x, 1.98, z, .22, .34, 6, C.rojo); L.caja(x, 2.3, z, .1, .1, .1, C.blanco);
    }
  },
  lenera(L, nv) {
    const pila = (x, z, filas, largo, ry) => {
      for (let f = 0; f < filas; f++) for (let i = 0; i < filas - f + 1; i++) {
        const off = (i - (filas - f) / 2) * .36;
        L.prisma(x + off * Math.cos(ry || 0), .18 + f * .32, z - off * Math.sin(ry || 0), .17, largo, 6, C.madera, 0, 'x', C.tierraC, (ry || 0) + Math.PI / 2);
      }
    };
    if (nv === 1) {
      pila(-.6, 0, 3, 1.4);
      L.prisma(1.1, 0, .3, .38, .55, 8, C.madera, 0, 'y', C.tierraC);   // tocón
      L.caja(1.1, .55, .3, .08, .7, .08, C.maderaO, 0, .3); L.caja(1.1, 1.15, .3, .1, .26, .4, C.hierro, 0, .3);   // hacha clavada
      return;
    }
    const w = nv === 2 ? 3.4 : 4.4, d = 2.4, h = nv === 2 ? 2.2 : 2.5;
    for (const [x, z] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) {
      if (nv >= 3) L.caja(x, 0, z, .45, h, .45, C.piedra, 3); else poste(L, x, z, h);
    }
    L.caja(0, h - .15, d / 2, w + .2, .2, .2, C.maderaO); L.caja(0, h - .15, -d / 2, w + .2, .2, .2, C.maderaO);
    L.tejado(0, h, 0, w / 2 + .5, d / 2 + .6, 1.1, C.ichu, C.ichuO);
    pila(-w / 4, -.2, 4, 1.6); pila(w / 4, -.2, nv >= 3 ? 4 : 3, 1.6);
    L.caja(0, 0, -d / 2 + .1, w, .9, .1, C.maderaO);   // pared trasera baja
    if (nv >= 3) {
      farol(L, -w / 2 - .5, d / 2 + .2, 1.6); farol(L, w / 2 + .5, d / 2 + .2, 1.6);
      L.caja(1.2, .3, 1.8, .9, .3, .6, C.madera); L.prisma(.7, .25, 1.8, .25, .1, 8, C.hierro, 0, 'x');   // carretilla
      L.caja(1.7, .35, 1.8, .7, .06, .06, C.maderaO);
    }
  },
  herreria(L, nv) {
    const yunque = (x, z, oro) => {
      L.prisma(x, 0, z, .32, .5, 8, C.madera, 0, 'y', C.tierraC);
      L.caja(x, .5, z, .5, .18, .26, oro ? C.oro : C.hierro); L.caja(x, .68, z, .8, .14, .3, oro ? C.oro : C.hierro); L.cono(x + .45, .68, z, .12, .01, 4, C.hierro);
    };
    const horno = (x, z, s) => {
      L.caja(x, 0, z, 1.4 * s, 1.1 * s, 1.2 * s, C.piedra, 3, 0, C.musgo);
      L.cono(x, 1.1 * s, z, .85 * s, .7 * s, 6, C.piedra, 3);
      L.caja(x, .15 * s, z + .58 * s, .6 * s, .55 * s, .06, C.fuego, 7);   // boca con fuego
      L.caja(x, .15 * s, z + .6 * s, .4 * s, .3 * s, .06, '#ffd27a', 7);
    };
    if (nv === 1) { horno(-.7, 0, 1); yunque(1.1, .4); return; }
    if (nv === 2) {
      L.caja(0, 0, -.4, 2.6, 1.3, 1.4, C.piedra, 3, 0, C.musgo);   // fragua
      L.caja(0, 1.3, -.6, .7, 1.8, .7, C.piedra, 3); L.caja(0, 3.1, -.6, .8, .12, .8, C.piedra, 3);   // chimenea
      L.caja(0, .5, .32, 1, .5, .08, C.fuego, 7); L.caja(0, .55, .34, .6, .3, .06, '#ffd27a', 7);
      L.caja(-1.6, .6, .1, .5, .35, .7, '#7a4a28', 0, .4);   // fuelle de cuero
      yunque(1.4, .9); L.prisma(-1.3, 0, 1.1, .3, .7, 8, C.madera, 0, 'y', C.maderaO);   // barril
      return;
    }
    // Nivel 3: taller de piedra inca con techo de ichu, fragua al frente, armas colgadas con brillo esmeralda.
    const w = 4.2, d = 3;
    L.caja(0, 0, -.3, w, 2.4, d - .6, C.piedra, 3, 0, C.musgo);
    L.tejado(0, 2.4, -.3, w / 2 + .5, d / 2 + .3, 1.3, C.ichu, C.ichuO);
    L.caja(1.2, 2.4, -.9, .6, 1.8, .6, C.piedra, 3);
    L.caja(-.6, .2, d / 2 - .55, 1.3, 1.1, .1, C.fuego, 7); L.caja(-.6, .3, d / 2 - .5, .8, .6, .08, '#ffd27a', 7);
    L.caja(1.2, 1.1, d / 2 - .56, .5, .7, .08, C.hierro); L.caja(1.2, 1.25, d / 2 - .5, .22, .4, .06, C.esmeralda, 7);   // escudo con brillo
    L.caja(1.75, .9, d / 2 - .56, .08, 1.1, .06, '#cbd5e1'); L.caja(1.75, 1.5, d / 2 - .52, .1, .1, .06, C.esmeralda, 7);   // espada
    L.caja(-1.9, 1.5, d / 2 - .56, .5, .5, .06, C.oro, 0);   // chakana dorada
    yunque(.6, 2.2, true); farol(L, -2.6, 1.6, 1.7);
  },
  estanque(L, nv) {
    const r = 1.4 + nv * .4;
    if (nv === 1) {
      L.prisma(0, -.02, 0, r, .1, 10, C.aguaO, 0, 'y', C.agua);
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, rr = r + .1; L.caja(Math.cos(a) * rr, 0, Math.sin(a) * rr, .45, .3 + rnd(i, 2) * .2, .4, C.piedra, 3, a, C.musgo); }
      for (let i = 0; i < 3; i++) L.cono(Math.cos(i * 2) * (r + .4), 0, Math.sin(i * 2) * (r + .4), .14, 1.1, 4, C.hoja);   // juncos
      return;
    }
    const n = 10 + nv * 3;   // brocal de piedras incas alrededor del agua
    for (let i = 0; i < n; i++) { const a = i / n * 6.28; L.caja(Math.cos(a) * (r + .2), 0, Math.sin(a) * (r + .2), 2 * Math.PI * (r + .2) / n * 1.04, .6, .5, C.piedra, 3, -a - Math.PI / 2, C.musgo); }
    L.prisma(0, .02, 0, r, .42, 14, C.aguaO, 0, 'y', C.agua);
    for (let i = 0; i < 4 + nv; i++) { const a = rnd(i, 9) * 6.28, rr = rnd(9, i) * r * .7; L.prisma(Math.cos(a) * rr, .45, Math.sin(a) * rr, .22, .02, 7, '#3f9a3a', 0, 'y'); }   // nenúfares
    L.caja(.4, .56, .3, .4, .14, .16, '#f59e0b', 7, .6);   // pez que salta
    for (let i = 0; i < 3; i++) L.cono(-r - .2 + i * .25, .55, -r * .6, .12, 1.2, 4, C.hoja);
    if (nv >= 3) {   // cabeza de piedra inca que echa agua
      L.caja(0, 0, -r - .3, 1.2, 1.9, .8, C.piedra, 3, 0, C.musgo);
      L.caja(0, 1.2, -r + .12, .8, .2, .1, '#6b6459'); L.caja(-.25, 1.45, -r + .12, .18, .12, .1, '#3a352e'); L.caja(.25, 1.45, -r + .12, .18, .12, .1, '#3a352e');
      L.caja(0, .5, -r + .25, .3, .75, .22, '#9be7f0', 7);   // chorro
      L.caja(-.5, .57, .6, .34, .12, .14, C.oro, 7, -.4); L.caja(.9, .57, -.2, .3, .1, .12, C.oro, 7, 1.2);   // peces dorados
    }
  },
  corral(L, nv) {
    const w = 4.4 + nv * .4, d = 3.4 + nv * .3;
    if (nv >= 3) cerco(L, w, d, .55, 3, true); else cerco(L, w, d, 1.1, 3);
    L.cono(-w / 4, 0, d / 6, .8, .7, 7, C.paja, 2);   // montón de paja
    L.caja(w / 5, 0, d / 5, 1.3, .35, .4, C.madera); L.caja(w / 5, .3, d / 5, 1.1, .08, .3, C.paja);   // comedero
    if (nv >= 2) {   // cobertizo de ichu + bebedero de piedra
      const x = w / 4, z = -d / 4;
      for (const [a, b] of [[-1, -.8], [1, -.8], [-1, .8], [1, .8]]) poste(L, x + a, z + b, 1.9);
      L.tejado(x, 1.9, z, 1.4, 1.2, .8, C.ichu, C.ichuO);
      L.caja(-w / 4, 0, -d / 4, .9, .45, .5, C.piedra, 3); L.caja(-w / 4, .42, -d / 4, .7, .04, .3, C.agua);
    }
    if (nv >= 3) {   // establo de adobe, manta andina y cristales mágicos
      L.caja(-w / 4, 0, -d / 2 - 1.1, 2.4, 2, 1.8, C.adobe, 0, 0, C.adobeO);
      L.tejado(-w / 4, 2, -d / 2 - 1.1, 1.5, 1.2, .9, C.ichu, C.ichuO);
      L.caja(-w / 4, 0, -d / 2 - .19, .8, 1.3, .04, '#3a2414');
      tejido(L, -w / 4 + 1.6, .6, -d / 2 - .1, .7, 1.1);
      for (let i = 0; i < 3; i++) L.cono(w / 5 - .3 + i * .3, .38, d / 5, .08, .3, 4, C.esmeralda, 7);
    }
  },
};

// ── v498: LA CASA POR DENTRO ──
// El dueño: «el duende no puede entrar a su casa, solo es de adorno». Ahora es una casa de verdad, a escala del
// duende: zócalo de piedra inca, paredes de adobe con vigas, puerta abierta al frente (+z), piso de tablas y los
// muebles de la casa (c.casa.m, los mismos de CLASSIC) repartidos dentro. Dos mallas: «bajo» (piso, zócalo,
// paredes hasta CORTE y muebles) y «alto» (paredes de arriba, vigas y techo), que se esconde cuando entras para
// ver dentro (como una maqueta). Choques: una cadena de círculos por las paredes, con el hueco de la puerta.
const ALTO = 2.7, CORTE = 1.15, GRUESO = .32, PUERTA = 2.1, PUERTA_ABIERTA = 1.75;   // abierta: hacia dentro, contra la pared
function casaDentro(nv, pt, mb) {
  pt = pt || {}; mb = mb || [];
  const [W, D] = CASA_TAM[Math.min(3, Math.max(1, nv || 1))], w = W / 2, d = D / 2;
  const B = Lienzo(), A = Lienzo(), choques = [];
  const TEJA = '#b4532a', TEJAO = '#8a3a1c', techoCol = pt.techo ? TEJA : C.ichu, techoO = pt.techo ? TEJAO : C.ichuO;
  // Zócalo de piedra (baja hasta -0,7 para tapar la ladera) y piso de tablas.
  B.caja(0, -1.2, 0, W + .5, 1.28, D + .5, C.piedra, 3, 0, C.musgo);
  for (let i = 0; i < Math.round(W / .55); i++) B.caja(-w + .3 + i * .55, .08, 0, .5, .04, D - .2, i % 2 ? '#9a6a3a' : '#a87444', 4);   /* v518: con veta */
  B.caja(0, -.7, d + .75, PUERTA + .8, .62, 1, C.piedra, 3, 0, C.musgo);   // escalón de la puerta
  // Paredes: lados [x0, z0, x1, z1, hueco de puerta?]
  const lados = [[-w, d, w, d, true], [w, d, w, -d], [w, -d, -w, -d], [-w, -d, -w, d]];
  const ventanas = [];
  for (const [x0, z0, x1, z1, puerta] of lados) {
    const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, ry = Math.atan2(-uz, ux);
    const tramos = puerta ? [[0, L / 2 - PUERTA / 2], [L / 2 + PUERTA / 2, L]] : [[0, L]];
    for (const [a, b] of tramos) {
      const m = (a + b) / 2, cx = x0 + ux * m, cz = z0 + uz * m, lg = b - a + GRUESO;
      B.caja(cx, .1, cz, lg, CORTE - .1, GRUESO, C.adobe, 0, ry, C.adobeO);
      A.caja(cx, CORTE, cz, lg, ALTO - CORTE, GRUESO, C.adobe, 0, ry, C.adobeO);
      A.caja(cx, ALTO - .18, cz, lg + .1, .2, GRUESO + .12, C.maderaO, 0, ry);   // viga de remate
      for (let t = a + .2; t <= b - .2; t += .45) choques.push([x0 + ux * t, z0 + uz * t, .25]);
    }
    if (puerta) {   // marco de la puerta
      for (const sg of [-1, 1]) A.caja(sg * (PUERTA / 2 + .08), CORTE, d, .2, ALTO - CORTE - .2, GRUESO + .1, C.maderaO);
      for (const sg of [-1, 1]) B.caja(sg * (PUERTA / 2 + .08), .1, d, .2, CORTE - .1, GRUESO + .1, C.maderaO);
      A.caja(0, 2.05, d, PUERTA + .4, .22, GRUESO + .14, C.maderaO);
      A.caja(0, 2.27, d, PUERTA, ALTO - 2.45, GRUESO, C.adobe, 0, 0, C.adobeO);
    } else if (L > 5) for (const f of [.3, .7]) ventanas.push([x0 + ux * L * f, z0 + uz * L * f, ry]);
    // v518: por dentro, friso de tablas con veta, listón y una franja andina (se ve con el techo cortado).
    { const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, sg = (-uz * -mx + ux * -mz) > 0 ? 1 : -1, nx = -uz * sg, nz = ux * sg, off = GRUESO / 2 + .025;
      for (const [a, b] of tramos) {
        const a2 = a + .3, b2 = b - .3; if (b2 - a2 < .3) continue;
        const m = (a2 + b2) / 2, cx = x0 + ux * m + nx * off, cz = z0 + uz * m + nz * off, lg = b2 - a2;
        B.caja(cx, .12, cz, lg, .66, .05, MADC, 4, ry);
        B.caja(cx + nx * .02, .78, cz + nz * .02, lg, .07, .09, MADO, 4, ry);
        const n = Math.max(1, Math.floor(lg / .34));
        for (let i = 0; i < n; i++) { const t2 = a2 + (i + .5) * lg / n; B.caja(x0 + ux * t2 + nx * off, .92, z0 + uz * t2 + nz * off, lg / n * .8, .1, .05, ['#b8322a', '#f2c14e', '#1f8a5b', '#f2c14e'][i % 4], 0, ry); }
      }
    }
  }
  // Ventanas: con vidrio si ya las construiste; si no, postigos de madera.
  for (const [x, z, ry] of ventanas) {
    A.caja(x, 1.35, z, .95, .75, GRUESO + .04, pt.ventanas ? '#bfe7ff' : '#3a2414', pt.ventanas ? 7 : 0, ry);
    A.caja(x, 1.3, z, 1.1, .08, GRUESO + .16, C.madera, 0, ry); A.caja(x, 2.12, z, 1.1, .08, GRUESO + .16, C.madera, 0, ry);
    if (pt.ventanas) A.caja(x, 1.35, z, .06, .75, GRUESO + .08, C.madera, 0, ry);
  }
  // Pilares de piedra en las esquinas.
  for (const [x, z] of [[-w, -d], [w, -d], [-w, d], [w, d]]) { B.caja(x, .1, z, .55, CORTE - .1, .55, C.piedra, 3, 0, C.musgo); A.caja(x, CORTE, z, .55, ALTO - CORTE, .55, C.piedra, 3, 0, C.musgo); }
  // Vigas a la vista y techo a dos aguas (ichu o tejas).
  for (let i = -1; i <= 1; i++) A.caja(i * w * .6, ALTO - .05, 0, .18, .18, D + .3, C.maderaO);
  A.tejado(0, ALTO, 0, w + .55, d + .7, Math.max(1.6, D * .28), techoCol, techoO);
  if (pt.techo) for (let k = 0; k < 4; k++) A.caja(0, ALTO + .25 + k * .33, d + .45 - k * (d + .7) / 4.6, W + .9, .06, .08, TEJAO);   // hileras de tejas
  A.caja(w * .55, ALTO + .4, -d * .4, .5, 1.6, .5, C.piedra, 3);   // chimenea
  // Puerta: abierta hacia dentro, pegada a la pared (con sol inca si es la tallada).
  const px = -PUERTA / 2 + .05, pz = d - .6;
  B.caja(px, .1, pz, .1, 1.9, 1.1, pt.puerta ? '#7a4a20' : '#5e3b1c', 0, 0);
  if (pt.puerta) { B.caja(px + .06, 1.1, pz, .04, .36, .36, C.oro, 7); B.caja(px + .06, .75, pz - .38, .05, .1, .08, C.oro); }
  // Faroles a los lados de la entrada y alero de manta.
  farol(B, -PUERTA / 2 - .7, d + .55, 1.8); farol(B, PUERTA / 2 + .7, d + .55, 1.8);
  tejido(A, w - .9, CORTE + .25, d + .19, .8, .9, 0);
  // ── Muebles dentro ──
  const huecos = {
    pared: [[0, -d + .25, 0], [-w * .55, -d + .25, 0], [w * .55, -d + .25, 0], [-w + .25, -d * .2, Math.PI / 2], [w - .25, -d * .2, -Math.PI / 2], [-w + .25, d * .45, Math.PI / 2]],
    fondo: [[-w * .3, -d + .55, 0], [w * .3, -d + .55, 0], [-w * .75, -d + .55, 0], [w * .75, -d + .55, 0]],
    lado: [[-w + .6, -d * .05, Math.PI / 2], [w - .6, -d * .05, -Math.PI / 2], [-w + .6, d * .4, Math.PI / 2], [w - .6, d * .4, -Math.PI / 2], [-w + .6, -d * .5, Math.PI / 2], [w - .6, -d * .5, -Math.PI / 2]],
    rinc: [[-w + .55, -d + .55, 0], [w - .55, -d + .55, 0], [-w + .55, d - .6, 0], [w - .55, d - .6, 0]],
  };
  huecos.camas = [[-w + .8, -d + 1.25, 0], [w - .8, -d + 1.25, 0]];
  const usar = (pool) => huecos[pool].shift() || (pool === 'camas' ? null : huecos.lado.shift() || huecos.rinc.shift()) || null;
  const ids = mb.map(x => Array.isArray(x) ? x[1] : x);
  if (pt.cama && !ids.includes('cama')) ids.unshift('cama3');
  if (pt.altar) ids.push('altar3');
  B.ao(true);   // v518: veta y oclusión en los muebles
  if (ids.includes('alfombra')) MUEBLE3D.alfombra(B, 0, .3, 0, W, D);
  if (ids.includes('mesa')) { B.marcarCaja(); MUEBLE3D.mesa(B, 0, .3, 0, ids.filter(x => x === 'silla').length); const cj = B.soltarCaja(); if (cj) { B.ao(false); B.caja((cj[0] + cj[2]) / 2, .121, (cj[1] + cj[3]) / 2, (cj[2] - cj[0]) * .8, .006, (cj[3] - cj[1]) * .8, '#4a3018', 4); B.ao(true); } }
  for (const id of ids) {
    if (id === 'alfombra' || id === 'mesa' || id === 'silla') continue;
    const f = MUEBLE3D[id]; if (!f) continue;
    const h = usar(f.pool); if (!h) continue;
    const pared = f.pool === 'pared';
    if (!pared) B.marcarCaja();
    f(B, h[0], h[1], h[2], W, D);
    const cj = !pared && B.soltarCaja();
    if (cj) { B.ao(false); B.caja((cj[0] + cj[2]) / 2, .121, (cj[1] + cj[3]) / 2, cj[2] - cj[0] + .16, .006, cj[3] - cj[1] + .16, '#4a3018', 4); B.ao(true); }   // v518: sombra de contacto
  }
  // v519: lo que queda libre en las esquinas se llena de vida (barril y cajón, cántaro y velas, cubo y leña).
  if (modOk('barril')) {
    const deco = [[['barril', -.12, -.05, .75], ['cajon', .3, .25, 1.1]], [['cantaro', 0, 0, 1.1], ['velas', .32, .2, 1]], [['cubo', 0, 0, .8], ['lena', .2, .35, .9]], [['barril', 0, 0, .75], ['velas', .3, .2, 1]]];
    huecos.rinc.forEach(([x, z], i) => {
      const sx = x < 0 ? 1 : -1, sz = z < 0 ? 1 : -1, m = Mx(B, x, z, 0);
      for (const [n, lx, lz, sc] of deco[i % deco.length]) m.mod(n, lx * sx, .1, lz * sz, sc, i * 1.3);
      choques.push([x, z, .45]);
    });
  }
  B.ao(false);
  return { B, A, choques, W, D };
}
// Muebles en 3D (ids de MUEBLES de mmo/js/casa.js + cama3/altar3 de las partes). f(L, x, z, ry) y f.pool = dónde va.
// v499: muebles con más detalle. Todo se dibuja en coordenadas del mueble (+z = su frente) y se gira con él.
const Mx = (L, x, z, ry) => {
  const c = Math.cos(ry || 0), s = Math.sin(ry || 0), X = (lx, lz) => x + lx * c + lz * s, Z = (lx, lz) => z - lx * s + lz * c;
  return {
    b: (lx, y, lz, w, h, d, col, t, tapa) => L.caja(X(lx, lz), y, Z(lx, lz), w, h, d, col, t || 0, ry || 0, tapa),
    p: (lx, y, lz, r, h, n, col, t, tapa) => L.prisma(X(lx, lz), y, Z(lx, lz), r, h, n, col, t || 0, 'y', tapa),
    px: (lx, y, lz, r, h, n, col, t) => L.prisma(X(lx, lz), y, Z(lx, lz), r, h, n, col, t || 0, 'x', null, ry || 0),
    k: (lx, y, lz, r, h, n, col, t) => L.cono(X(lx, lz), y, Z(lx, lz), r, h, n, col, t || 0),
    // v519: pieza modelada en Blender (paquetes dq_*), apoyada en y; false si el paquete no está (se dibuja la de primitivas).
    mod: (n, lx, y, lz, sc, dry) => { if (!L.mods || !modOk(n)) return false; L.mods.push([n, X(lx, lz), y, Z(lx, lz), (ry || 0) + (dry || 0), sc || 1]); return true; },
  };
};
// v519: los modelos propios (modelado.js) que mundo.js pasa a crearBase3({ paq }). Sin ellos, todo sale de primitivas.
let PAQ3 = null;
// v523: material de los muebles modelados dentro de la casa. El de los paquetes no recibe la luz de noche del kit
// (de noche barriles y cajones quedaban negros): este es un Lambert con su color por vértice y, de noche, un brillo
// cálido de hogar (uObraNoche) más el emisivo de la marca 7 (velas, brasas).
let MAT_MUEBLE = null;
function matMueble() {
  if (MAT_MUEBLE) return MAT_MUEBLE;
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = sh => {
    sh.uniforms.uNoche = OBRA_FX.uObraNoche;
    sh.vertexShader = 'attribute float tinte;\nvarying float vTin;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vTin = tinte;');
    sh.fragmentShader = 'uniform float uNoche;\nvarying float vTin;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.78, 0.52) * 0.32 * uNoche + diffuseColor.rgb * step(6.5, vTin) * (0.9 + 1.4 * uNoche);');
  };
  m.customProgramCacheKey = () => 'dq-mueble';
  return (MAT_MUEBLE = m);
}
const modOk = n => !!(PAQ3 && PAQ3.modelos && PAQ3.modelos[n]);
const MAD = '#9a6634', MADC = '#b98149', MADO = '#5e3b1c', TELA = ['#c0392b', '#f2c14e', '#1f8a5b', '#2563eb', '#f2c14e', '#c0392b'];
const MUEBLE3D = {
  alfombra(L, x, z, ry, W, D) {   // manta andina con borde, rombos y flecos
    const a = Math.min(3.4, W * .46), b = Math.min(2.3, D * .44), m = Mx(L, x, z, 0);
    m.b(0, .1, 0, a + .14, .025, b + .14, '#7a1f1f'); m.b(0, .11, 0, a, .03, b, '#b83228');
    for (let i = 0; i < 2; i++) { const e = (i ? 1 : -1) * (b / 2 - .16); m.b(0, .125, e, a * .94, .03, .1, '#f2c14e'); m.b(0, .125, e * .78, a * .94, .03, .05, '#1f8a5b'); }
    for (let i = -2; i <= 2; i++) { m.b(i * a * .17, .13, 0, .26, .03, .26, '#f2c14e', 0); m.b(i * a * .17, .135, 0, .13, .03, .13, i % 2 ? '#2563eb' : '#1f8a5b'); }
    for (let i = 0; i < 12; i++) for (const sx of [-1, 1]) m.b(sx * (a / 2 + .1), .105, -b / 2 + .1 + i * (b - .2) / 11, .1, .02, .035, '#f1ece0');
  },
  mesa(L, x, z, ry, sillas) {   // mesa con patas, mantel, frutero, olla, tazas y vela
    const m = Mx(L, x, z, 0);
    if (!m.mod('mesa', 0, .1, 0, .76)) {
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) m.b(sx * .68, .1, sz * .38, .1, .72, .1, MADO);
      m.b(0, .64, 0, 1.4, .08, .8, MAD); m.b(0, .82, 0, 1.7, .08, 1.02, MADC);
    }
    m.b(0, .9, 0, .5, .015, 1.04, '#b83228'); m.b(0, .905, 0, .5, .015, .1, '#f2c14e');
    m.p(-.45, .9, .05, .2, .08, 10, '#d97706'); for (const [fx, fz, fc] of [[-.5, 0, '#ef4444'], [-.4, .1, '#fde047'], [-.42, -.04, '#84cc16']]) m.b(fx, .97, fz, .1, .1, .1, fc);
    m.p(.42, .9, -.12, .17, .2, 10, '#7c2d12', 0, '#3f1d0b'); m.b(.42, 1.1, -.12, .3, .03, .03, '#3f1d0b');
    m.p(.1, .9, .3, .06, .12, 8, '#f1ece0'); m.p(-.1, .9, -.3, .06, .12, 8, '#f1ece0');
    m.p(.6, .9, .3, .05, .14, 6, '#fff7e6'); m.b(.6, 1.05, .3, .05, .08, .05, '#ffcf6b', 7);
    const n = Math.max(2, Math.min(4, sillas || 0));
    const SIL = n > 2 ? [[-.42, .95, 0], [.42, -.95, Math.PI], [.42, .95, 0], [-.42, -.95, Math.PI]] : [[0, .95, 0], [0, -.95, Math.PI]];
    for (let i = 0; i < n; i++) {   // sillas con respaldo, mirando a la mesa
      const [lx, lz, r] = SIL[i], s = Mx(L, x + lx, z + lz, r);
      if (s.mod('m_silla', 0, .1, 0, 1)) continue;   // v524: silla modelada (familia muebles)
      if (s.mod('taburete', 0, .1, 0, .95)) { s.b(0, .82, 0, .34, .03, .34, '#b83228'); continue; }
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) s.b(a * .17, .1, b * .15, .06, .38, .06, MADO);
      s.b(0, .48, 0, .44, .06, .4, MADC); s.b(0, .54, 0, .34, .02, .3, '#b83228');
      s.b(-.19, .54, .17, .05, .5, .05, MADO); s.b(.19, .54, .17, .05, .5, .05, MADO); s.b(0, .85, .17, .44, .14, .05, MAD); s.b(0, .68, .17, .38, .05, .04, MAD);
    }
  },
  cama(L, x, z, ry, W, D, rica) {   // cama con patas, cabecera tallada, colchón, almohada y frazada andina
    const m = Mx(L, x, z, ry), mad = rica ? '#7a3e1c' : MAD;
    if (m.mod(rica ? 'm_cama_rica' : 'm_cama', 0, .1, 0, 1)) return;   // v524: cama modelada (familia muebles)
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) m.b(a * .55, .1, b * .95, .12, .38, .12, MADO);
    m.b(0, .3, 0, 1.2, .16, 2.05, mad); m.b(0, .46, 0, 1.1, .16, 1.95, '#f1e3c4');
    m.b(0, .62, .25, 1.14, .08, 1.4, rica ? '#7c3aed' : '#b83228'); for (let i = 0; i < 4; i++) m.b(0, .66, -.3 + i * .32 + .25, 1.16, .03, .07, TELA[i + 1]);
    m.b(0, .62, -.72, .82, .16, .38, '#fff7e6'); m.b(0, .7, -.72, .7, .06, .3, '#ffffff');
    m.b(0, .1, -1.05, 1.26, 1.25, .14, MADO); m.b(0, 1.05, -1.05, 1.36, .14, .2, mad); for (const a of [-1, 1]) { m.b(a * .63, .1, -1.05, .14, 1.45, .2, mad); m.b(a * .63, 1.55, -1.05, .2, .1, .22, rica ? C.oro : MADC); }
    m.b(0, .7, -1.13, .5, .3, .04, rica ? C.oro : MADC, rica ? 7 : 0);
    m.b(0, .1, 1.02, 1.26, .62, .12, MADO); m.b(0, .72, 1.02, 1.3, .08, .16, mad);
  },
  cama3(L, x, z, ry, W, D) { MUEBLE3D.cama(L, x, z, ry, W, D, true); if (modOk('m_cama_rica')) return; const m = Mx(L, x, z, ry); for (const a of [-1, 1]) m.b(a * .63, .82, 1.02, .1, .1, .1, C.oro, 7); },
  baul(L, x, z, ry) {   // cofre con tapa curva, flejes, esquinas y candado que brilla
    const m = Mx(L, x, z, ry);
    if (m.mod('cofre_madera_base', 0, .1, 0, .85)) { m.mod('cofre_madera_tapa', 0, .1, 0, .85); return; }
    for (const a of [-1, 1]) for (const b of [-1, 1]) m.b(a * .42, .1, b * .24, .1, .06, .1, MADO);
    m.b(0, .16, 0, 1, .46, .62, '#7a4a20'); m.px(0, .62, 0, .31, 1, 10, '#8a5428');
    for (const a of [-.33, 0, .33]) { m.b(a, .16, 0, .08, .48, .66, '#c9a24a'); m.px(a, .62, 0, .335, .08, 10, '#c9a24a'); }
    m.b(0, .3, .325, .22, .26, .04, C.hierro); m.b(0, .36, .35, .1, .12, .03, C.oro, 7);
    for (const a of [-1, 1]) m.b(a * .48, .16, .3, .06, .46, .06, C.hierro);
  },
  planta(L, x, z) {   // maceta de barro con borde y una mata con flores
    const m = Mx(L, x, z, 0);
    if (m.mod('m_planta', 0, .1, 0, 1)) return;   // v525: modelo de Blender (familia muebles)
    m.p(0, .1, 0, .24, .42, 10, '#b45309'); m.p(0, .46, 0, .29, .09, 10, '#c2620f', 0, '#4a2c12'); m.b(0, .2, 0, .5, .05, .5, '#e3b25b');
    for (let i = 0; i < 7; i++) { const a = i * .9; m.k(Math.cos(a) * .14, .52, Math.sin(a) * .14, .13, .5 + (i % 3) * .14, 5, i % 2 ? '#3f9a3a' : '#5cb84a'); }
    for (const [fx, fy, fz, fc] of [[.12, 1.0, 0, '#f472b6'], [-.14, 1.08, .05, '#fde047'], [0, 1.14, -.12, '#f87171'], [-.05, .92, .16, '#c084fc']]) { m.b(fx, fy, fz, .13, .05, .13, fc); m.b(fx, fy + .03, fz, .05, .05, .05, '#fde68a'); }
  },
  farol(L, x, z) {   // farol de pie con base de piedra
    const m = Mx(L, x, z, 0);
    if (m.mod('m_farol', 0, .1, 0, 1)) return;   // v525: modelo de Blender (familia muebles)
    m.p(0, .1, 0, .22, .1, 8, C.piedra, 3); m.p(0, .2, 0, .05, 1.3, 6, '#3f3f46');
    m.b(0, 1.45, 0, .36, .05, .36, '#27272a'); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) m.b(a * .15, 1.5, b * .15, .04, .42, .04, '#27272a');
    m.b(0, 1.52, 0, .26, .36, .26, '#ffd27a', 7); m.b(0, 1.6, 0, .1, .16, .1, '#fff3c4', 7);
    m.k(0, 1.92, 0, .27, .2, 4, '#27272a'); m.b(0, 2.1, 0, .06, .08, .06, '#27272a');
  },
  estante(L, x, z, ry) {   // librero con costados, cornisa, libros, jarrón y vela
    const m = Mx(L, x, z, ry);
    if (m.mod('m_estante', 0, .1, -.02, 1)) return;   // v524: librero modelado
    m.b(0, .1, -.16, 1.5, 2, .06, MADO); for (const a of [-1, 1]) m.b(a * .72, .1, 0, .08, 2.05, .4, MAD); m.b(0, 2.1, 0, 1.62, .1, .46, MADC); m.b(0, .1, .02, 1.4, .12, .38, MAD);
    for (let k = 0; k < 4; k++) {
      const y = .22 + k * .47; m.b(0, y, 0, 1.38, .05, .38, MADC);
      let bx = -.6;
      for (let b = 0; b < 7; b++) { const w = .1 + rnd(k, b) * .07, h = .26 + rnd(b, k) * .12; if (k === 2 && b === 4) { m.p(bx + .08, y + .05, 0, .09, .26, 8, '#0e7490'); bx += .2; continue; } m.b(bx + w / 2, y + .05, .02, w, h, .28, ['#9f1239', '#1d4ed8', '#15803d', '#a16207', '#7c3aed', '#c2410c'][(b + k * 2) % 6]); m.b(bx + w / 2, y + .05 + h * .7, .165, w * 1.02, .03, .01, '#f2c14e'); bx += w + .015; if (bx > .55) break; }
    }
    m.p(.5, 2.2, 0, .05, .12, 6, '#fff7e6'); m.b(.5, 2.34, 0, .05, .07, .05, '#ffcf6b', 7);
  },
  armario(L, x, z, ry) {   // v528: ropero tallado de dos puertas (modelo de Blender; si no carga, cajas)
    const m = Mx(L, x, z, ry);
    if (m.mod('m_armario', 0, .1, -.02, 1)) return;
    m.b(0, .22, -.02, 1.3, 1.88, .58, MAD); m.b(0, 2.1, -.02, 1.42, .1, .66, MADC); m.b(0, .1, -.02, 1.36, .12, .62, MADO);
    for (const a of [-1, 1]) { m.b(a * .32, .3, .28, .6, 1.72, .03, MADC); m.b(a * .32, 1.2, .3, .44, .6, .02, MAD); m.b(a * .32, .55, .3, .44, .45, .02, MAD); m.b(a * .06, 1.1, .32, .04, .12, .03, '#f2c14e'); }
  },
  fogon(L, x, z, ry) {   // cocina de barro con boca de fuego, leña, olla y vapor
    const m = Mx(L, x, z, ry);
    if (m.mod('horno', 0, .1, 0, .55)) { m.mod('lena', .1, .1, .85, .9); return; }
    m.b(0, .1, 0, 1.25, .72, .82, C.adobeO, 0, C.adobe); m.b(0, .8, 0, 1.3, .06, .86, '#a0703f');
    m.b(0, .22, .42, .56, .34, .04, '#1c1007'); m.b(0, .24, .43, .44, .22, .04, C.fuego, 7); m.b(0, .32, .44, .24, .12, .04, '#ffe08a', 7);
    for (const a of [-.12, .12]) m.b(a, .18, .55, .1, .1, .32, MADO);
    m.p(-.22, .86, 0, .24, .3, 10, '#334155', 0, '#1e293b'); m.b(-.22, 1.18, 0, .34, .03, .03, '#1e293b');
    for (let i = 0; i < 3; i++) m.b(-.22 + (i - 1) * .06, 1.25 + i * .16, (i % 2) * .05, .1 - i * .02, .1, .1 - i * .02, '#e2e8f0', 7);
    m.p(.34, .86, .1, .12, .1, 8, '#b45309'); m.b(.4, .86, -.2, .3, .04, .18, MADC);
  },
  cantaro(L, x, z) {   // gran cántaro de chicha con dibujos sobre pedestal
    const m = Mx(L, x, z, 0);
    m.b(0, .1, 0, .7, .4, .7, C.piedra, 3, C.musgo); m.b(0, .5, 0, .78, .06, .78, '#8a8377');
    m.p(0, .56, 0, .22, .12, 12, '#6d28d9'); m.p(0, .68, 0, .32, .34, 12, '#7c3aed'); m.p(0, .74, 0, .325, .06, 12, '#f2c14e'); m.p(0, .9, 0, .328, .04, 12, '#dc2626');
    m.p(0, 1.02, 0, .2, .14, 12, '#7c3aed'); m.p(0, 1.16, 0, .14, .12, 12, '#6d28d9'); m.p(0, 1.28, 0, .17, .04, 12, '#5b21b6', 0, '#2e1065');
    m.b(0, 1.32, 0, .16, .02, .16, '#c084fc', 7);
    for (const a of [-1, 1]) m.b(a * .32, .95, 0, .06, .16, .06, '#6d28d9');
  },
  muneco(L, x, z) {   // muñeco de práctica: poste, cuerpo de paja atado, cabeza con cara, diana y brazos
    const m = Mx(L, x, z, 0);
    if (m.mod('m_muneco', 0, .1, 0, 1)) return;   // v525: modelo de Blender (familia muebles)
    m.b(0, .1, 0, .5, .1, .5, MADO); m.b(0, .2, 0, .14, 1.55, .14, MAD);
    m.p(0, .75, 0, .28, .7, 8, C.paja, 0, '#c9a24a'); for (const y of [.85, 1.25]) m.p(0, y, 0, .29, .05, 8, '#8a5a2e');
    m.b(0, 1.15, 0, 1, .1, .1, MAD); for (const a of [-1, 1]) m.p(a * .52, 1.05, 0, .1, .25, 6, C.paja);
    m.p(0, 1.48, 0, .2, .34, 8, '#e5c46a'); m.b(-.07, 1.64, .19, .05, .05, .02, '#1c1007'); m.b(.07, 1.64, .19, .05, .05, .02, '#1c1007'); m.b(0, 1.55, .19, .12, .03, .02, '#7f1d1d');
    m.p(0, 1.8, 0, .22, .05, 8, '#7a1f1f'); m.k(0, 1.84, 0, .14, .14, 8, '#b83228');
    m.b(0, .95, .29, .34, .34, .02, '#f1ece0'); m.b(0, .99, .3, .24, .24, .02, '#dc2626'); m.b(0, 1.05, .31, .1, .1, .02, '#f1ece0');
  },
  yunque(L, x, z, ry) {   // yunque sobre tocón, con martillo y tenazas
    const m = Mx(L, x, z, ry);
    if (m.mod('yunque', 0, .1, 0, .75)) return;
    m.p(0, .1, 0, .34, .5, 10, '#6b4526', 0, '#c79a5e'); for (let i = 0; i < 4; i++) m.b(Math.cos(i * 1.6) * .32, .1, Math.sin(i * 1.6) * .32, .12, .08, .12, '#4a2c12');
    m.b(0, .6, 0, .5, .1, .34, '#3f3f46'); m.b(0, .7, 0, .26, .14, .22, '#52525b'); m.b(0, .84, 0, .66, .14, .3, '#71717a', 0, '#a1a1aa'); m.k(.33, .86, 0, .1, .3, 6, '#71717a'); 
    m.b(-.14, .98, .04, .3, .05, .05, MAD); m.b(-.02, .96, .04, .08, .1, .14, '#3f3f46');
    m.b(.1, .1, .4, .5, .04, .06, '#52525b');
  },
  trofeos(L, x, z, ry) {   // vitrina de trofeos: copa, gema, escudo y medalla
    const m = Mx(L, x, z, ry);
    if (m.mod('m_trofeos', 0, .1, -.02, .95)) return;   // v525: modelo de Blender (familia muebles)
    m.b(0, .1, 0, 1.45, .85, .48, MADO); m.b(0, .95, 0, 1.55, .07, .54, MADC); for (const a of [-.36, .36]) m.b(a, .3, .245, .66, .5, .02, MAD); for (const a of [-.06, .06]) m.b(a, .5, .26, .04, .08, .02, C.oro);
    m.p(-.5, 1.02, 0, .12, .06, 8, C.oro); m.p(-.5, 1.08, 0, .04, .12, 6, C.oro); m.p(-.5, 1.2, 0, .14, .16, 8, '#f6c453', 7); for (const a of [-1, 1]) m.b(-.5 + a * .17, 1.24, 0, .05, .1, .03, C.oro);
    m.b(-.12, 1.02, 0, .2, .08, .2, '#3f3f46'); m.k(-.12, 1.1, 0, .13, .2, 6, C.esmeralda, 7); m.b(-.12, 1.06, 0, .2, .04, .2, '#34d399', 7);
    m.b(.25, 1.02, -.05, .3, .38, .05, '#94a3b8'); m.b(.25, 1.08, -.02, .22, .28, .04, '#1d4ed8'); m.b(.25, 1.18, 0, .08, .08, .03, C.oro, 7);
    m.b(.55, 1.02, 0, .06, .26, .06, '#b83228'); m.p(.55, 1.28, 0, .09, .03, 10, C.oro, 7);
  },
  cuadro(L, x, z, ry) {   // caballete con un paisaje andino: cielo, nevado, sol y lago
    const m = Mx(L, x, z, ry);
    for (const a of [-1, 1]) m.b(a * .38, .1, .1, .06, 1.25, .06, MAD); m.b(0, .1, -.25, .06, 1.2, .06, MAD); m.b(0, .45, .12, .9, .06, .08, MAD);
    m.b(0, .5, .14, 1, .78, .05, '#5e3b1c'); m.b(0, .56, .17, .88, .66, .02, '#7dd3fc');
    m.b(0, .56, .18, .88, .18, .02, '#1d7f9a'); m.b(-.15, .72, .185, .5, .2, .02, '#64748b'); m.b(-.15, .9, .19, .22, .1, .02, '#f8fafc'); m.b(.22, .74, .185, .4, .12, .02, '#475569');
    m.b(.3, 1.02, .19, .12, .12, .02, '#fde047', 7); m.b(.2, .62, .19, .3, .04, .02, '#22c55e');
    m.b(0, 1.24, .14, 1.04, .06, .07, C.oro);
  },
  bandera(L, x, z, ry) {   // bandera del Perú ondeando en su asta
    const m = Mx(L, x, z, ry);
    m.p(-.55, .1, .1, .16, .1, 8, C.piedra, 3); m.p(-.55, .2, .1, .035, 1.6, 6, MAD); m.p(-.55, 1.8, .1, .06, .07, 8, C.oro, 7);
    for (let i = 0; i < 9; i++) { const u = i / 8, col = u < .34 || u > .66 ? '#d91023' : '#ffffff'; m.b(-.48 + i * .12, 1.05 + Math.sin(i * .9) * .04, .1 + Math.sin(i * .9 + 1) * .05, .125, .65, .035, col); }
    m.b(-.48 + 4 * .12, 1.3, .14 + Math.sin(4 * .9 + 1) * .05, .12, .14, .02, '#16a34a');
  },
  ventana(L, x, z, ry) {   // ventanita con marco, alféizar, contraventanas y jardinera
    const m = Mx(L, x, z, ry);
    m.b(0, .42, 0, 1.06, .7, .08, MADO); m.b(0, .47, .02, .9, .6, .06, '#9be7ff', 7); m.b(0, .47, .05, .05, .6, .06, MAD); m.b(0, .75, .05, .9, .05, .06, MAD);
    m.b(0, .36, .1, 1.2, .06, .22, MADC); for (const a of [-1, 1]) m.b(a * .68, .42, .08, .26, .7, .04, '#1f8a5b');
    m.b(0, .2, .2, .9, .16, .18, '#a0522d'); for (let i = 0; i < 6; i++) { m.b(-.35 + i * .14, .36, .2, .1, .1, .1, '#3f9a3a'); m.b(-.35 + i * .14, .44, .2, .07, .07, .07, ['#f472b6', '#fde047', '#f87171'][i % 3]); }
  },
  chimenea(L, x, z, ry) {   // chimenea de piedra con arco, leños ardiendo, repisa con velas y cántaros
    const m = Mx(L, x, z, ry);
    if (m.mod('m_chimenea', 0, .1, -.02, 1)) return;   // v525: modelo de Blender (familia muebles)
    m.b(0, .1, -.27, 1.6, 1.2, .18, C.piedra, 3, C.musgo); for (const a of [-1, 1]) m.b(a * .62, .1, .04, .36, 1.2, .5, C.piedra, 3, C.musgo);
    m.b(0, .8, .04, .9, .4, .5, C.piedra, 3, C.musgo); m.b(0, .78, .3, 1, .1, .06, '#7c7468'); m.b(0, .1, .38, 1.8, .08, .3, '#7c7468');
    m.b(0, .1, -.15, .88, .7, .06, '#1c1007'); m.b(0, .1, .02, .88, .03, .4, '#2a1a0c');
    for (const a of [-1, 1]) m.b(a * .14, .13, .05, .5, .1, .12, MADO); m.b(0, .2, .05, .12, .1, .45, MADO);
    m.k(0, .22, .05, .24, .48, 6, C.fuego, 7); m.k(.1, .24, .08, .12, .3, 5, '#ffb347', 7); m.k(-.05, .26, .04, .1, .32, 5, '#ffe08a', 7);
    m.b(0, 1.3, .02, 1.8, .1, .82, MAD); for (const a of [-.6, -.45, .55]) { m.p(a, 1.4, .1, .04, .14, 6, '#fff7e6'); m.b(a, 1.56, .1, .04, .06, .04, '#ffcf6b', 7); }
    m.p(.1, 1.4, .1, .1, .2, 8, '#b45309'); m.p(-.15, 1.4, .1, .08, .16, 8, '#7c3aed');
    m.b(0, 1.4, -.12, .6, 1.4, .46, C.piedra, 3);
  },
  arbolito(L, x, z) {   // árbol de Navidad en maceta, con estrella, bolas, guirnalda y regalos
    const m = Mx(L, x, z, 0);
    m.p(0, .1, 0, .22, .28, 8, '#b91c1c'); m.p(0, .38, 0, .25, .04, 8, '#f2c14e'); m.p(0, .4, 0, .07, .2, 6, MADO);
    for (let k = 0; k < 4; k++) m.k(0, .5 + k * .32, 0, .62 - k * .13, .6, 9, k % 2 ? '#15803d' : '#166534');
    m.k(0, 1.82, 0, .1, .16, 5, '#fde047', 7); m.b(0, 1.98, 0, .16, .16, .05, '#fde047', 7);
    for (let i = 0; i < 12; i++) { const a = i * 2.4, r = .46 - i * .03; m.b(Math.cos(a) * r, .62 + i * .095, Math.sin(a) * r, .08, .08, .08, ['#ef4444', '#fde047', '#38bdf8', '#e879f9'][i % 4], 7); }
    for (const [gx, gz, w, gc] of [[.38, .3, .3, '#2563eb'], [-.36, .32, .26, '#dc2626'], [.05, .45, .22, '#16a34a']]) { m.b(gx, .1, gz, w, w * .8, w, gc); m.b(gx, .1, gz, .05, w * .82, w * 1.02, '#fde047'); }
  },
  altar3(L, x, z, ry) {   // altar del Cántaro: gradas de adobe, cántaro de luz, velas y flores
    const m = Mx(L, x, z, ry);
    m.b(0, .1, 0, 1.3, .25, .95, C.adobeO, 0, C.adobe); m.b(0, .35, -.05, 1.1, .5, .8, C.adobe, 0, '#e8c9a0'); m.b(0, .85, -.05, 1.2, .08, .9, C.piedra, 3);
    for (let i = 0; i < 5; i++) m.b(-.4 + i * .2, .5, .36, .12, .12, .02, i % 2 ? '#1f8a5b' : '#f2c14e');
    m.p(0, .93, -.05, .2, .1, 10, '#0f766e'); m.p(0, 1.03, -.05, .26, .3, 10, '#14b8a6', 7, '#99f6e4'); m.p(0, 1.33, -.05, .14, .16, 10, '#2dd4bf', 7); m.b(0, 1.5, -.05, .1, .1, .1, '#ccfbf1', 7);
    for (const a of [-1, 1]) { m.p(a * .45, .93, .15, .05, .2, 6, '#fff7e6'); m.b(a * .45, 1.15, .15, .05, .07, .05, '#ffcf6b', 7); m.b(a * .45, .93, -.3, .12, .1, .12, '#b45309'); m.b(a * .45, 1.03, -.3, .14, .08, .14, a > 0 ? '#f472b6' : '#fde047'); }
  },
};
for (const [k, pool] of Object.entries({ cama: 'camas', cama3: 'camas', baul: 'lado', planta: 'rinc', farol: 'rinc', estante: 'fondo', armario: 'fondo', fogon: 'lado', cantaro: 'fondo', muneco: 'lado', yunque: 'lado', trofeos: 'fondo', cuadro: 'pared', bandera: 'pared', ventana: 'pared', chimenea: 'fondo', arbolito: 'rinc', altar3: 'fondo' })) MUEBLE3D[k].pool = pool;
// Lo que se ve FUERA de la casa: muro del patio, cocina de barro y un camino de lajas hasta el cartel.
function casaFuera(L, nv, pt) {
  pt = pt || {};
  const [W, D] = CASA_TAM[Math.min(3, Math.max(1, nv || 1))], w = W / 2, d = D / 2;
  for (let i = 0; i < 8; i++) L.caja((rnd(i, 3) - .5) * .5, -.04, d + 1.5 + i * 1.15, 1.1 + rnd(3, i) * .3, .12, .8, C.piedra, 3, rnd(i, 7) - .5);
  for (const sg of [-1, 1]) for (let i = 0; i < 3; i++) MUEBLE3D.planta(L, sg * (PUERTA / 2 + 1.6 + i * .9), d + .9);
  const RM = Math.max(w, d) + 2.6;
  if (pt.muro) {
    const n = 22;
    for (let i = 0; i < n; i++) {
      const a = (i + .5) / n * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .3) continue;
      L.caja(Math.sin(a) * RM, -.1, Math.cos(a) * RM, RM * 2 * Math.PI / n + .05, .95, .4, C.adobe, 0, a, C.adobeO);
    }
    for (const sg of [-1, 1]) { const a = sg * .36; L.caja(Math.sin(a) * RM, -.1, Math.cos(a) * RM, .6, 1.4, .6, C.adobeO, 3, a, C.piedra); farol(L, Math.sin(a) * RM, Math.cos(a) * RM, 1.9); }
  }
  if (pt.fogata) {   // v507: fogata de piedra junto al camino, fuera del muro (de noche cura y frena la noche)
    const fx = 3.2, fz = d + 6;
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; L.caja(fx + Math.cos(a) * .85, -.05, fz + Math.sin(a) * .85, .42, .32, .36, C.piedra, 3, a); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI + .4; L.caja(fx, .12, fz, 1.2, .16, .16, C.maderaO, 0, a); }
    L.cono(fx, .2, fz, .42, .85, 7, C.fuego, 7); L.cono(fx + .12, .2, fz - .1, .26, .6, 6, '#ffd27a', 7);
    for (const [bx, bz, ry] of [[-1.6, 0, Math.PI / 2], [1.6, 0, Math.PI / 2], [0, 1.6, 0]]) L.caja(fx + bx, .05, fz + bz, 1.3, .32, .34, C.madera, 0, ry);   // troncos para sentarse
  }
  if (pt.cocina) {   // horno de barro detrás, con su fuego y la leña
    const z = -(d + 1.6);
    L.prisma(0, 0, z, .85, .75, 10, C.adobeO, 0, 'y', C.adobe); L.cono(0, .75, z, .87, .65, 10, C.adobe, 0);
    L.caja(0, .15, z - .76, .5, .38, .1, '#2a1208'); L.caja(0, .2, z - .74, .32, .22, .06, C.fuego, 7);
    for (let k = 0; k < 3; k++) L.prisma(1.2, .15 + k * .25, z, .12, 1, 6, C.madera, 0, 'x', C.tierraC, Math.PI / 2);
  }
}

// v495: la base va donde el jugador la funde (pat.b3, siempre fuera de la aldea) y cada pieza en su sitio y
// giro (pat.pd). Cada pieza se asienta en el suelo de su propio sitio. Choques en `solidosExtra` de mundo.js
// (ponerChoque/quitarChoque) para poder moverlos. fantasma(id) muestra la pieza transparente al colocarla.
export function crearBase3({ escena, KIT, alturaEn, ponerChoque, quitarChoque, sombras, ajena, paq, explanada }) {   // ajena: la base que visitas (v497)
  const pedirPaq = () => { if (paq && !PAQ3) try { PAQ3 = paq(); } catch (e) { /* aún no */ } };   // v519: modelos propios (cuando lleguen)
  const raiz = new THREE.Group();
  escena.add(raiz);
  let B = { ...BASE_DEF }, ultPat = null;
  const partes = {}, hechos = {};
  const aMundo = (dx, dz) => baseAMundo(B, dx, dz);
  function situar() {
    raiz.position.set(B.x, alturaEn(B.x, B.z), B.z); raiz.rotation.y = baseRy(B);
    // Linderos: piedras incas con musgo alrededor del terreno, cada una sobre su suelo.
    const L = Lienzo();
    // v498: cerco rústico de troncos con baranda, mojones de piedra con flores y una entrada libre junto al cartel.
    const N = 28, pts = [];
    for (let i = 0; i < N; i++) { const a = i / N * 6.2832, lx = Math.cos(a) * 19.4, lz = Math.sin(a) * 19.4 * .72, w = aMundo(lx, lz); pts.push([lx, alturaEn(w.x, w.z) - raiz.position.y, lz]); }
    const [ex, ez] = BASE3D.cartel, ent = pts.map((p, i) => [Math.hypot(p[0] - ex, p[2] - ez), i]).sort((u, v) => u[0] - v[0])[0][1];
    for (let i = 0; i < N; i++) {
      const [x, y, z] = pts[i], [x2, y2, z2] = pts[(i + 1) % N];
      if (i % 7 === 0) {   // mojón de piedra con flores
        L.caja(x, y - .15, z, .8, .8, .8, C.piedra, 3, -i, C.musgo);
        L.caja(x, y + .65, z, .5, .12, .5, C.hoja, 0, 0, C.hojaC);
        L.caja(x - .1, y + .77, z, .12, .12, .12, ['#f472b6', '#fde047', '#f87171', '#c084fc'][i % 4]);
      } else L.caja(x, y - .2, z, .22, 1.25, .22, C.maderaO);
      if (i === ent || (i + 1) % N === ent) continue;   // entrada
      const dx = x2 - x, dz = z2 - z, lg = Math.hypot(dx, dz), ry = -Math.atan2(dz, dx), ym = (y + y2) / 2;
      L.caja((x + x2) / 2, ym + .75, (z + z2) / 2, lg, .1, .1, C.madera, 0, ry);
      L.caja((x + x2) / 2, ym + .35, (z + z2) / 2, lg, .08, .08, C.madera, 0, ry);
    }
    malla('lindes', L, null, 0, 0, 0, true);
    // v498: portada de madera con techito de tejas, faroles y macetas (antes: dos palos y un banderín verde).
    const L2 = Lienzo();
    for (const sx of [-1.25, 1.25]) {
      L2.caja(sx, -.4, 0, .6, .75, .6, C.piedra, 3, 0, C.musgo);          // zócalo de piedra
      L2.caja(sx, .3, 0, .28, 2.35, .28, C.maderaO);                      // pilar
      L2.caja(sx, 2.2, 0, .4, .12, .4, C.madera);
      L2.caja(sx * 1.22, 1.55, .22, .14, .2, .14, C.hierro);             // farol
      L2.caja(sx * 1.22, 1.2, .22, .2, .32, .2, '#ffd27a', 7);
      L2.caja(sx * 1.22, 1.15, .22, .26, .06, .26, C.hierro);
      L2.caja(sx * 1.22, 1.52, .22, .26, .06, .26, C.hierro);
      L2.caja(sx * 1.5, 0, .55, .5, .4, .4, '#a0522d');                   // maceta con flores
      L2.caja(sx * 1.5, .4, .55, .44, .18, .34, C.hoja, 0, 0, C.hojaC);
      for (const [fx, fc] of [[-.13, '#f472b6'], [.02, '#fde047'], [.15, '#f87171']]) L2.caja(sx * 1.5 + fx, .58, .55, .1, .1, .1, fc);
    }
    L2.caja(0, 2.32, 0, 3.1, .22, .34, C.madera);                         // viga
    L2.caja(0, 2.54, 0, 2.5, .08, .2, C.oro);
    L2.tejado(0, 2.6, 0, 1.75, .55, .42, C.rojo, '#7a2a1c');              // techito de tejas
    L2.caja(0, .95, -.02, 2.1, .95, .16, C.maderaO);                     // tablero (el rótulo va encima)
    L2.caja(0, 1.88, 0, .06, .45, .06, C.hierro); L2.caja(-.8, 1.88, 0, .06, .45, .06, C.hierro); L2.caja(.8, 1.88, 0, .06, .45, .06, C.hierro);
    L2.caja(0, .82, .02, 2.2, .1, .2, C.oro); L2.caja(0, 1.88, .02, 2.2, .1, .2, C.oro);
    malla('cartel', L2, null, BASE3D.cartel[0], BASE3D.cartel[1], 0);
  }
  function malla(id, L, extra, dx, dz, ry, plano) {
    if (partes[id]) { raiz.remove(partes[id]); partes[id].traverse(o => o.geometry && o.name !== 'mueble' && o.geometry.dispose()); }
    const g = new THREE.Group();
    const w = aMundo(dx, dz);
    g.position.set(dx, plano ? 0 : alturaEn(w.x, w.z) - raiz.position.y, dz); g.rotation.y = ry || 0;
    if (!L.vacio()) { const m = new THREE.Mesh(KIT.fundir(L.piezas()), KIT.material); if (sombras) m.castShadow = true; g.add(m); }
    if (extra) g.add(extra);
    raiz.add(g); partes[id] = g;
  }
  // v498: la casa son dos mallas (bajo + alto, que se esconde al entrar) y una cadena de choques.
  let casaInfo = null;
  function lienzoDe(id, nv, cnv, pt, mb) {
    const L = Lienzo();
    let extra = null;
    if (id === 'casa') {
      pedirPaq();
      const K = casaDentro(cnv, pt, mb);
      casaFuera(K.B, cnv, pt);
      extra = new THREE.Group();
      // v519: los muebles modelados (una malla por pieza con la geometría compartida del paquete).
      for (const [n, x, y, z, r, sc] of K.B.mods) {
        try {
          const cj = PAQ3.caja(n), me = new THREE.Mesh(PAQ3.geo(n, 0), matMueble());
          me.position.set(x, y - cj.min[1] * sc, z); me.rotation.y = r; me.scale.setScalar(sc);
          if (sombras) me.castShadow = true; me.receiveShadow = true; me.name = 'mueble'; extra.add(me);
        } catch (e) { /* esa pieza no está: se queda sin dibujar */ }
      }
      if (!K.A.vacio()) { const m = new THREE.Mesh(KIT.fundir(K.A.piezas()), KIT.material); if (sombras) m.castShadow = true; m.name = 'alto'; extra.add(m); }
      // v502: puerta de verdad (hoja de tablas con bandas de hierro), con bisagra a la izquierda: se cierra en los asaltos.
      const P = Lienzo(), w = PUERTA - .1;
      for (let i = 0; i < 4; i++) P.caja(.05 + w / 8 + i * w / 4, 0, 0, w / 4 - .03, 2.0, .09, i % 2 ? '#7a4f27' : '#8a5a2e');
      for (const y of [.35, 1.0, 1.65]) P.caja(.05 + w / 2, y, .055, w, .1, .03, '#3b3b42', 3);
      P.caja(.05 + w / 2, .2, -.055, w * .9, .12, .03, '#6b4526'); P.caja(.05 + w / 2, 1.75, -.055, w * .9, .12, .03, '#6b4526');
      for (const zz of [.07, -.07]) P.caja(w - .14, .9, zz, .09, .12, .06, '#e3b25b', 7);   // tiradores
      for (const y of [.35, 1.65]) P.caja(.12, y, .06, .26, .12, .04, '#22222a', 3);   // bisagras
      const hoja = new THREE.Mesh(KIT.fundir(P.piezas()), KIT.material); if (sombras) hoja.castShadow = true;
      const pv = new THREE.Group(); pv.name = 'puerta'; pv.position.set(-PUERTA / 2 + .03, .12, K.D / 2); pv.add(hoja);
      pv.rotation.y = puertaCerrada ? 0 : PUERTA_ABIERTA; extra.add(pv);
      return { L: K.B, extra, K };
    }
    (nv ? ESTR[id] : ESTR.vacio)(L, nv);
    return { L, extra };
  }
  let nChoqCasa = 0;
  // v503/v505: trampas de púas por fuera del muro (pu[i] = usos que le quedan). Cada sitio es su propio grupo: base (troncos,
  // tierra y cuerda) + estacas aparte, que «saltan» al herir (golpePua). Las gastadas pierden estacas (quedan muñones) y
  // sus puntas se oscurecen. Los sitios vacíos muestran un aro dorado si tienes trampas para poner (pulsa E junto a él).
  let ultPu = [], ultMtPua = 0, puClave = '';
  const puaGr = [], anilloMat = new THREE.MeshBasicMaterial({ color: 0xf5c451, transparent: true, opacity: .55, depthWrite: false });
  function mallaPua(u) {
    const B = Lienzo(), E = Lienzo(), n = Math.max(1, Math.ceil(6 * u / PUAS.usos)), viejo = u <= PUAS.usos / 2;
    B.caja(0, 0, 0, 1.9, .06, 1.25, '#4a3524', 0);                                   // tierra removida
    B.caja(0, .04, -.42, 1.8, .2, .24, '#6b4526', 0); B.caja(0, .04, .42, 1.8, .2, .24, '#5e3b1c', 0);   // dos troncos a lo largo
    B.caja(-.78, .04, 0, .22, .18, 1.1, '#6b4526', 0); B.caja(.78, .04, 0, .22, .18, 1.1, '#5e3b1c', 0); // y dos de lado
    const est = [[-.5, -.2, .95], [-.18, .22, .8], [.14, -.18, 1], [.46, .2, .85], [-.5, .24, .7], [.5, -.22, .75]];
    est.forEach(([x, z, h], j) => {
      if (j < n) {
        E.cono(x, .1, z, .11, h * .78, 6, '#8a5a2e', 0); E.cono(x, .1 + h * .72, z, .065, h * .32, 6, viejo ? '#7a4b3a' : '#c3ccd5', 3);
        E.caja(x, .2, z, .26, .07, .26, '#c8a46a', 0, .7);                             // atadura de cuerda
      } else B.cono(x, .1, z, .1, .18, 5, '#4b3220', 0);                               // muñón roto
    });
    const g = new THREE.Group(), mb = new THREE.Mesh(KIT.fundir(B.piezas()), KIT.material), me = new THREE.Mesh(KIT.fundir(E.piezas()), KIT.material);
    me.name = 'estacas'; g.add(mb, me); if (sombras) me.castShadow = true;
    return g;
  }
  function puas(pu, mt, forzar) {
    ultPu = Array.isArray(pu) ? pu.slice() : ultPu; if (mt) ultMtPua = mt.pua | 0;
    const g = partes.casa; if (!g || !casaInfo) return;
    const clave = ultPu.map(u => Math.ceil(6 * u / PUAS.usos)).join(',') + ':' + casaInfo.W + ':' + (ultMtPua > 0);
    let v = g.getObjectByName('puas'); if (v && clave === puClave && !forzar) return;
    puClave = clave;
    if (v) { g.remove(v); v.traverse(o => o.geometry && o.name !== 'mueble' && o.geometry.dispose()); }
    v = new THREE.Group(); v.name = 'puas'; puaGr.length = 0;
    sitiosPuas(casaInfo.W, casaInfo.D).forEach(([x, z], i) => {
      const u = ultPu[i] | 0; let t;
      if (u > 0) t = mallaPua(u);
      else if (ultMtPua > 0) { t = new THREE.Mesh(new THREE.RingGeometry(.55, .75, 24), anilloMat); t.rotation.x = -Math.PI / 2; t.position.y = .06; const q = new THREE.Group(); q.add(t); q.userData.aro = t; t = q; }
      else return;
      t.position.set(x, 0, z); t.rotation.y = Math.atan2(x, z); v.add(t); puaGr[i] = t;
    });
    g.add(v);
  }
  // Las estacas salen disparadas hacia arriba y tiemblan (350 ms).
  function golpePua(i) {
    const t = puaGr[i], e = t && t.getObjectByName('estacas'); if (!e) return;
    const t0 = performance.now(), paso = () => { const k = Math.min(1, (performance.now() - t0) / 350); e.scale.y = k < .3 ? .35 + k / .3 * .95 : 1.3 - (k - .3) / .7 * .3; e.position.x = (1 - k) * .05 * Math.sin(k * 40); if (k < 1) requestAnimationFrame(paso); else { e.scale.y = 1; e.position.x = 0; } };
    requestAnimationFrame(paso);
  }
  // Sitio de trampa más cercano a (x, z) del mundo, a menos de PUAS.dist: { i, u, x, z } (para la tecla E).
  const _v3 = new THREE.Vector3();
  function puaCerca(x, z) {
    const g = partes.casa; if (!g || !casaInfo || !raiz.visible) return null;
    g.updateMatrixWorld(true); let mej = null, dm = PUAS.dist;
    sitiosPuas(casaInfo.W, casaInfo.D).forEach(([lx, lz], i) => { _v3.set(lx, 0, lz); g.localToWorld(_v3); const d = Math.hypot(_v3.x - x, _v3.z - z); if (d < dm) { dm = d; mej = { i, u: ultPu[i] | 0, x: _v3.x, z: _v3.z }; } });
    return mej;
  }
  function puasLatir(t) { anilloMat.opacity = .35 + .3 * (.5 + .5 * Math.sin(t / 260)); }

  // v509: PIEZAS sueltas (empalizada, muro de piedra, torre de flechas). Origen: centro del suelo; a lo largo de x.
  // Dañadas (bajo la mitad) se ven quemadas y torcidas. Cada una es su grupo (para el temblor del golpe) y tiene choques.
  function lienzoPieza(tipo, roto) {
    const L = Lienzo(), oscuro = c => roto ? '#4a3a2c' : c;
    if (tipo === 'empalizada') {
      for (let i = 0; i < 7; i++) { const x = -1.35 + i * .45, h = 2 + rnd(i, 3) * .35 - (roto && i % 3 === 1 ? .9 : 0); L.prisma(x, -.2, (rnd(i, 9) - .5) * .08, .2, h, 6, oscuro(i % 2 ? C.madera : C.maderaO), 0, 'y', C.tierraC); L.cono(x, h - .2, 0, .2, .45, 6, oscuro(C.madera), 0); }
      for (const y of [.55, 1.35]) L.caja(0, y, -.24, 3.1, .16, .1, C.maderaO, 0, 0);
      L.caja(0, 1.0, -.25, .2, .14, .12, '#c8a46a', 0, .8);
    } else if (tipo === 'piedra') {
      for (let f = 0; f < 4; f++) for (let i = 0; i < 4; i++) { const x = -1.12 + i * .75 + (f % 2 ? .37 : 0); if (x > 1.3) continue; L.caja(x, f * .5, 0, .72, .48, .85, oscuro(rnd(i, f) < .5 ? C.piedra : '#8a857a'), 3, 0, f === 3 ? C.musgo : null); }
      L.caja(0, 2, 0, 3.05, .14, .95, oscuro('#7d786d'), 3, 0);
    } else if (tipo === 'hierro') {   // v510: placas de hierro remachadas sobre zócalo de piedra
      L.caja(0, -.1, 0, 3.1, .5, .95, C.piedra, 3);
      for (let i = 0; i < 3; i++) { L.caja(-1 + i, .4, 0, .96, 1.9, .55, oscuro(i % 2 ? '#5b6470' : '#4b5563'), 3); for (const y of [.6, 1.3, 2.0]) for (const sz of [-1, 1]) L.caja(-1 + i - .3, y, sz * .29, .1, .1, .04, '#cbd5e1', 3); }
      for (let i = 0; i < 7; i++) L.cono(-1.35 + i * .45, 2.3, 0, .09, .4, 4, '#9ca3af', 3);
    } else if (tipo === 'fuego') {   // v510: torre de piedra con brasero encendido arriba
      for (let f = 0; f < 6; f++) L.prisma(0, f * .55, 0, .95 - f * .04, .55, 8, oscuro(f % 2 ? C.piedra : '#8a857a'), 3, 'y', C.musgo);
      L.prisma(0, 3.3, 0, 1.15, .25, 8, C.hierro, 3);
      L.prisma(0, 3.55, 0, .7, .35, 8, '#2a1208', 0);
      if (!roto) { L.cono(0, 3.85, 0, .55, .9, 7, C.fuego, 7); L.cono(.1, 3.85, -.1, .32, .6, 6, '#ffd27a', 7); }
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; L.caja(Math.cos(a) * 1.05, 3.55, Math.sin(a) * 1.05, .22, .4, .22, C.hierro, 3, a); }
    } else if (tipo === 'torre') {
      for (const [x, z] of [[-.8, -.8], [.8, -.8], [.8, .8], [-.8, .8]]) L.caja(x, -.2, z, .26, 3.6, .26, oscuro(C.maderaO));
      for (const y of [1.1, 2.3]) { L.caja(0, y, -.8, 1.8, .12, .12, C.madera); L.caja(0, y, .8, 1.8, .12, .12, C.madera); L.caja(-.8, y, 0, .12, .12, 1.8, C.madera); L.caja(.8, y, 0, .12, .12, 1.8, C.madera); }
      L.caja(0, 3.3, 0, 2.3, .16, 2.3, oscuro(C.madera), 0, 0, C.tierraC);              // plataforma
      for (const [x, z, w, d] of [[0, -1.1, 2.3, .1], [0, 1.1, 2.3, .1], [-1.1, 0, .1, 2.3], [1.1, 0, .1, 2.3]]) L.caja(x, 3.45, z, w, .5, d, C.maderaO);
      if (!roto) L.cono(0, 4.3, 0, 1.6, 1.1, 4, C.rojo, 0, Math.PI / 4);                  // techito
      for (const [x, z] of [[-.9, -.9], [.9, -.9], [.9, .9], [-.9, .9]]) L.caja(x, 3.45, z, .14, .9, .14, C.maderaO);
      for (let i = 0; i < 6; i++) L.caja(0, .2 + i * .5, 1.0, .6, .06, .08, C.madera);    // escalera
      L.caja(.5, 3.5, .5, .12, .5, .12, C.oro);                                            // carcaj
    }
    return L;
  }
  let ultPz = [], pzClave = '';
  const pzGr = [];
  function piezas(pz, forzar) {
    ultPz = Array.isArray(pz) ? pz : ultPz;
    const clave = JSON.stringify(ultPz.map(p => [p[0], p[1], p[2], p[3], p[4] < PIEZAS[p[0]].vida / 2 ? 1 : 0]));
    if (clave === pzClave && !forzar) return;
    pzClave = clave;
    let v = raiz.getObjectByName('piezas'); if (v) { raiz.remove(v); v.traverse(o => o.geometry && o.name !== 'mueble' && o.geometry.dispose()); }
    for (let i = 0; i < 64; i++) if (quitarChoque) quitarChoque(pre + 'pz' + i);
    v = new THREE.Group(); v.name = 'piezas'; pzGr.length = 0;
    let nc = 0;
    ultPz.forEach((p, i) => {
      const P = PIEZAS[p[0]]; if (!P) return;
      const roto = p[4] < P.vida / 2, L = lienzoPieza(p[0], roto), g = new THREE.Group();
      const m = new THREE.Mesh(KIT.fundir(L.piezas()), KIT.material); if (sombras) m.castShadow = true; g.add(m);
      const w = aMundo(p[1], p[2]);
      g.position.set(p[1], alturaEn(w.x, w.z) - raiz.position.y, p[2]); g.rotation.y = p[3];
      if (roto) g.rotation.z = .05;
      v.add(g); pzGr[i] = g;
      // Choques: círculos a lo largo de la pieza.
      const n = Math.max(1, Math.round(P.w / .9)), c = Math.cos(p[3]), s = Math.sin(p[3]);
      for (let j = 0; j < n; j++) { const lx = -P.w / 2 + P.w * (j + .5) / n, wx = aMundo(p[1] + lx * c, p[2] - lx * s); if (ponerChoque) ponerChoque(pre + 'pz' + (nc++), wx.x, wx.z, Math.max(.45, P.d / 2 + .1)); }
    });
    raiz.add(v);
  }
  function golpePieza(i) {
    const g = pzGr[i]; if (!g) return;
    const t0 = performance.now(), r0 = g.rotation.z, paso = () => { const k = Math.min(1, (performance.now() - t0) / 300); g.rotation.z = r0 + (1 - k) * .06 * Math.sin(k * 30); if (k < 1) requestAnimationFrame(paso); else g.rotation.z = r0; };
    requestAnimationFrame(paso);
  }
  // Fantasma de una pieza para colocarla (verde cabe, roja no).
  let fantPz = null;
  function fantasmaPieza(tipo) {
    if (fantPz) { raiz.remove(fantPz); fantPz.traverse(o => o.geometry && o.name !== 'mueble' && o.geometry.dispose()); fantPz = null; }
    if (!tipo) return;
    fantPz = new THREE.Mesh(KIT.fundir(lienzoPieza(tipo, false).piezas()), matF); fantPz.renderOrder = 5; raiz.add(fantPz);
  }
  function moverFantasmaPieza(dx, dz, ry, ok) {
    if (!fantPz) return;
    const w = aMundo(dx, dz); fantPz.position.set(dx, alturaEn(w.x, w.z) - raiz.position.y + .05, dz); fantPz.rotation.y = ry; matF.color.set(ok ? '#4ade80' : '#ef4444');
  }
  // Pieza más cercana a (x, z) del mundo, a menos de d m: { i, p }.
  function piezaCerca(x, z, d) {
    if (!raiz.visible) return null; let mej = null, dm = d || 2.6;
    ultPz.forEach((p, i) => { const w = aMundo(p[1], p[2]), dd = Math.hypot(w.x - x, w.z - z); if (dd < dm) { dm = dd; mej = { i, p, x: w.x, z: w.z }; } });
    return mej;
  }
  function flecha(i) { const g = pzGr[i]; if (!g) return null; g.updateMatrixWorld(true); const v = new THREE.Vector3(0, 3.9, 0); g.localToWorld(v); return v; }

  // v502: la puerta. Cerrada, tapa el hueco (choques) y se anima girando sobre su bisagra.
  let puertaCerrada = false, puertaAnim = 0;
  function choquesPuerta() {
    for (let i = 0; i < 4; i++) if (quitarChoque) quitarChoque(pre + 'puerta' + i);
    if (!puertaCerrada || !casaInfo || !raiz.visible) return;
    const { dx, dz, ry, D } = casaInfo, c = Math.cos(ry || 0), s = Math.sin(ry || 0);
    for (let i = 0; i < 4; i++) { const x = -PUERTA / 2 + .3 + i * (PUERTA - .6) / 3, z = D / 2; const w = aMundo(dx + x * c + z * s, dz - x * s + z * c); if (ponerChoque) ponerChoque(pre + 'puerta' + i, w.x, w.z, .3); }
  }
  function puerta(cerrar) {
    cerrar = !!cerrar; if (cerrar === puertaCerrada) return false;
    puertaCerrada = cerrar; choquesPuerta();
    const pv = partes.casa && partes.casa.getObjectByName('puerta'); if (!pv) return true;
    const de = pv.rotation.y, a = cerrar ? 0 : PUERTA_ABIERTA, t0 = performance.now(), n = ++puertaAnim;
    const paso = () => { if (n !== puertaAnim) return; const k = Math.min(1, (performance.now() - t0) / 450), e = 1 - Math.pow(1 - k, 3); pv.rotation.y = de + (a - de) * e; if (k < 1) requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
    return true;
  }
  function choquesCasa(K, dx, dz, ry) {
    for (let i = 0; i < nChoqCasa; i++) if (quitarChoque) quitarChoque(pre + 'casa' + i);
    nChoqCasa = 0;
    const c = Math.cos(ry || 0), s = Math.sin(ry || 0);
    for (const [x, z, r] of K.choques) { const w = aMundo(dx + x * c + z * s, dz - x * s + z * c); if (ponerChoque) ponerChoque(pre + 'casa' + nChoqCasa, w.x, w.z, r); nChoqCasa++; }
  }
  const pre = ajena ? 'b3v:' : 'b3:';
  function choque(id, dx, dz, r) { const w = aMundo(dx, dz); if (quitarChoque) quitarChoque(pre + id); if (ponerChoque) ponerChoque(pre + id, w.x, w.z, r); }
  // Cartel con el nombre del dueño y sus corazones (v497).
  let cartelTxt = '';
  function rotular(n, lk) {
    const t = (n || '') + '|' + (lk | 0); if (t === cartelTxt) return; cartelTxt = t;
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const x = cv.getContext('2d');
    const gr = x.createLinearGradient(0, 0, 0, 96); gr.addColorStop(0, '#8a5a2e'); gr.addColorStop(1, '#5e3b1c'); x.fillStyle = gr; x.fillRect(0, 0, 256, 96);
    x.globalAlpha = .18; x.fillStyle = '#2a1608'; for (let i = 0; i < 7; i++) x.fillRect(0, 8 + i * 13 + (i * 5 % 4), 256, 2); x.globalAlpha = 1;   // vetas
    x.strokeStyle = '#e3b25b'; x.lineWidth = 5; x.strokeRect(4, 4, 248, 88); x.fillStyle = '#e3b25b'; for (const [cx, cy] of [[12, 12], [244, 12], [12, 84], [244, 84]]) { x.beginPath(); x.arc(cx, cy, 4, 0, 7); x.fill(); }
    x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowOffsetY = 2; x.shadowBlur = 3;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff3d6'; x.font = '900 30px system-ui,sans-serif';
    let nom = String(n || 'Duende'); while (x.measureText(nom).width > 230 && nom.length > 3) nom = nom.slice(0, -1);
    x.fillText(nom, 128, 36); x.fillStyle = '#fca5a5'; x.font = '800 24px system-ui,sans-serif'; x.fillText('❤ ' + (lk | 0), 128, 72);
    const g = partes.cartel; if (!g) return;
    let pl = g.getObjectByName('rotulo');
    if (!pl) { pl = new THREE.Mesh(new THREE.PlaneGeometry(1.9, .72), new THREE.MeshBasicMaterial({ transparent: true })); pl.name = 'rotulo'; pl.position.set(0, 1.42, .1); g.add(pl); }
    if (pl.material.map) pl.material.map.dispose();
    pl.material.map = new THREE.CanvasTexture(cv); pl.material.needsUpdate = true;
  }
  function poner(pat) {
    if (!pat || (ajena ? pat.mia : !pat.mia)) return;
    ultPat = pat;
    const nb = pat.b3 ? { x: pat.b3[0], z: pat.b3[1] } : BASE_DEF;
    const movida = nb.x !== B.x || nb.z !== B.z || !hechos._ok;
    if (movida) { B = nb; for (const k in hechos) delete hechos[k]; hechos._ok = 1; situar(); cartelTxt = ''; }
    raiz.visible = true;
    const pt = {}; for (const id of pat.pt || []) pt[id] = 1;
    const cnv = pat.cnv || 1, pd = pat.pd || {};
    for (const id of BASE_IDS) {
      const nv = id === 'casa' ? cnv : pat.e && pat.e[id] ? pat.e[id].nv : 0;
      const [dx, dz, ry] = pd[id] || [...BASE3D.pos[id], 0];
      const clave = nv + ':' + dx + ':' + dz + ':' + ry + (id === 'casa' ? ':' + Object.keys(pt).join(',') + ':' + JSON.stringify(pat.mb || []) : '');
      if (hechos[id] === clave) continue;
      const { L, extra, K } = lienzoDe(id, nv, cnv, pt, pat.mb);
      if (id === 'casa' && explanada) explanada(null);   // v519: mide la altura sobre el suelo original
      malla(id, L, extra, dx, dz, ry); hechos[id] = clave;
      if (id === 'casa') {
        // v519: explanada a la altura del piso bajo la casa (el suelo en ladera ya no atraviesa el piso).
        if (explanada) { const w = aMundo(dx, dz), g = partes.casa; explanada({ x: w.x, z: w.z, ry: raiz.rotation.y + ry, W: K.W + .6, D: K.D + .6, y: raiz.position.y + g.position.y + .1 }); }
        choquesCasa(K, dx, dz, ry); casaInfo = { dx, dz, ry, W: K.W, D: K.D }; cortar(cortado, true); choquesPuerta(); puClave = ''; }
      else if (nv) choque(id, dx, dz, 1.6);
    }
    rotular(pat.n, pat.lk);
    puas(pat.pu || ultPu, pat.mt);
    piezas(pat.pz || [], movida);   // v509
  }
  // La base visitada se esconde al irte (sus choques también).
  function ocultar() { if (explanada) explanada(null); raiz.visible = false; for (const id of BASE_IDS) if (quitarChoque) quitarChoque(pre + id); for (let i = 0; i < nChoqCasa; i++) if (quitarChoque) quitarChoque(pre + 'casa' + i); for (let i = 0; i < 4; i++) if (quitarChoque) quitarChoque(pre + 'puerta' + i); nChoqCasa = 0; casaInfo = null; for (const k in hechos) delete hechos[k]; for (let i = 0; i < 64; i++) if (quitarChoque) quitarChoque(pre + 'pz' + i); pzClave = ''; }
  // ¿Estás dentro de la casa? (con un margen para que el techo no parpadee en la puerta)
  function dentro(x, z, m) {
    if (!casaInfo || !raiz.visible) return false;
    const { dx, dz, ry, W, D } = casaInfo, b = baseLocal(x, z), c = Math.cos(ry), s = Math.sin(ry), X = b.dx - dx, Z = b.dz - dz;
    const lx = X * c - Z * s, lz = X * s + Z * c;
    return Math.abs(lx) < W / 2 + (m || 0) && Math.abs(lz) < D / 2 + (m || 0);
  }
  let cortado = false;
  function cortar(si, forzar) {
    if (si === cortado && !forzar) return; cortado = si;
    const g = partes.casa, a = g && g.getObjectByName('alto'); if (a) a.visible = !si;
  }
  // Pieza transparente para colocar: verde si cabe, roja si no.
  let fant = null, fantId = '';
  const matF = new THREE.MeshBasicMaterial({ color: '#4ade80', transparent: true, opacity: 0.5, depthWrite: false });
  function fantasma(id) {
    if (fant) { raiz.remove(fant); fant.traverse(o => o.geometry && o.name !== 'mueble' && o.geometry.dispose()); fant = null; }
    fantId = id || '';
    if (!id) return;
    const nv = id === 'casa' ? (ultPat && ultPat.cnv) || 1 : Math.max(1, ultPat && ultPat.e && ultPat.e[id] ? ultPat.e[id].nv : 1);
    const pt = {}; for (const x of (ultPat && ultPat.pt) || []) pt[x] = 1;
    const { L, extra } = lienzoDe(id, nv, nv, pt, []);
    fant = new THREE.Group();
    if (!L.vacio()) fant.add(new THREE.Mesh(KIT.fundir(L.piezas()), matF));
    if (extra) extra.traverse(o => { if (o.isMesh) { const e = new THREE.Mesh(o.geometry, matF); e.scale.copy(o.scale); fant.add(e); } });
    fant.renderOrder = 5; raiz.add(fant);
    if (partes[id]) partes[id].visible = false;
  }
  function moverFantasma(dx, dz, ry, ok) {
    if (!fant) return;
    const w = aMundo(dx, dz);
    fant.position.set(dx, alturaEn(w.x, w.z) - raiz.position.y + .05, dz); fant.rotation.y = ry;
    matF.color.set(ok ? '#4ade80' : '#ef4444');
  }
  function quitarFantasma() { if (fantId && partes[fantId]) partes[fantId].visible = true; fantasma(''); }
  const baseLocal = (x, z) => mundoABase(B, x, z);
  situar(); hechos._ok = 1;
  return {
    poner, fantasma, moverFantasma, quitarFantasma, ocultar, dentro, cortar, puerta, puas, golpePua, puaCerca, puasLatir, puertaCerrada: () => puertaCerrada,
    piezas, golpePieza, fantasmaPieza, moverFantasmaPieza, piezaCerca, flecha,   // v509
    centro: () => B,
    cerca: (x, z, r) => Math.hypot(x - B.x, z - B.z) <= (r || BASE3D.r),
    raiz,
  };
}
