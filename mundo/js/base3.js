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
import { triangulos } from './kenney.js?v=498';
import { BASE3D, BASE_DEF, BASE_IDS, baseRy, baseAMundo, mundoABase } from '/mmo/js/casa.js?v=498';

const C = {
  ichu: '#d9b45a', ichuO: '#a9853a', adobe: '#d8b48a', adobeO: '#b98f63', piedra: '#9a958a', musgo: '#6f8f3a',
  madera: '#8a5a2e', maderaO: '#5e3b1c', tierra: '#6b4526', tierraC: '#8a5a33', hoja: '#3f9a3a', hojaC: '#72c84a',
  agua: '#2fb6c9', aguaO: '#1d7f9a', rojo: '#b8322a', oro: '#e3b25b', esmeralda: '#34d399', fuego: '#ff8a2a', hierro: '#4b5563',
  paja: '#e5c46a', blanco: '#f1ece0',
};
const rnd = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// Junta triángulos por marca de obra. Cada cara se orienta hacia fuera (según `fuera`).
function Lienzo() {
  const por = new Map();
  // Marca + 0,5 = «edificio modelado» en el shader de obra (arquitectura.js): respeta el color y solo pone grano
  // (2,5 paja, 3,5 piedra). La 7 (brasa) va sin el medio: brilla de noche.
  const tri = (a, b, c, col, t) => { t = t === 7 ? 7 : (t || 0) + .5; let l = por.get(t); if (!l) por.set(t, l = []); l.push([a, b, c, col]); };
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
  return { caja, prisma, cono, tejado, piezas, vacio: () => !por.size };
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
export const CASA_TAM = { 1: [7, 6], 2: [9, 7], 3: [11, 8] };   // ancho (x) y fondo (z), en metros
const ALTO = 2.7, CORTE = 1.15, GRUESO = .32, PUERTA = 2.1;
function casaDentro(nv, pt, mb) {
  pt = pt || {}; mb = mb || [];
  const [W, D] = CASA_TAM[Math.min(3, Math.max(1, nv || 1))], w = W / 2, d = D / 2;
  const B = Lienzo(), A = Lienzo(), choques = [];
  const TEJA = '#b4532a', TEJAO = '#8a3a1c', techoCol = pt.techo ? TEJA : C.ichu, techoO = pt.techo ? TEJAO : C.ichuO;
  // Zócalo de piedra (baja hasta -0,7 para tapar la ladera) y piso de tablas.
  B.caja(0, -.7, 0, W + .5, .78, D + .5, C.piedra, 3, 0, C.musgo);
  for (let i = 0; i < Math.round(W / .55); i++) B.caja(-w + .3 + i * .55, .08, 0, .5, .04, D - .2, i % 2 ? '#9a6a3a' : '#a87444');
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
  if (ids.includes('alfombra')) MUEBLE3D.alfombra(B, 0, .3, 0, W, D);
  if (ids.includes('mesa')) MUEBLE3D.mesa(B, 0, .3, 0, ids.filter(x => x === 'silla').length);
  for (const id of ids) {
    if (id === 'alfombra' || id === 'mesa' || id === 'silla') continue;
    const f = MUEBLE3D[id]; if (!f) continue;
    const h = usar(f.pool); if (!h) continue;
    f(B, h[0], h[1], h[2], W, D);
  }
  return { B, A, choques, W, D };
}
// Muebles en 3D (ids de MUEBLES de mmo/js/casa.js + cama3/altar3 de las partes). f(L, x, z, ry) y f.pool = dónde va.
const MUEBLE3D = {
  alfombra(L, x, z, ry, W, D) { const a = Math.min(3.2, W * .45), b = Math.min(2.2, D * .42); L.caja(x, .1, z, a, .03, b, C.rojo); for (let i = 0; i < 4; i++) L.caja(x, .11, z - b / 2 + .25 + i * (b - .5) / 3, a * .96, .03, .12, ['#f2c14e', '#2f855a', '#2563eb', '#f2c14e'][i]); },
  mesa(L, x, z, ry, sillas) {
    L.caja(x, .1, z, 1.5, .72, .9, C.madera, 0, 0, '#a87444'); L.caja(x, .82, z, 1.65, .07, 1.0, '#a87444');
    L.prisma(x - .3, .89, z, .14, .12, 8, '#c2410c', 0, 'y'); L.caja(x + .35, .89, z + .1, .3, .04, .3, '#f1ece0'); L.prisma(x + .35, .93, z + .1, .08, .1, 6, C.fuego, 7);   // olla, plato y vela
    const n = Math.max(2, Math.min(4, sillas || 0));
    for (let i = 0; i < n; i++) { const sx = i < 2 ? (i ? .45 : -.45) : (i === 2 ? -.45 : .45), sz = i < 2 ? .85 : -.85; L.caja(x + sx, .1, z + sz, .45, .42, .42, C.maderaO); }
  },
  cama(L, x, z, ry) { L.caja(x, .1, z, 1.2, .42, 2.1, C.madera, 0, ry); L.caja(x, .52, z, 1.1, .14, 1.9, C.paja, 0, ry); L.caja(x, .66, z + .2, 1.12, .07, 1.3, C.rojo, 0, ry); L.caja(x, .66, z - .7, .8, .14, .35, '#fff7e6', 0, ry); L.caja(x, .1, z - 1.05, 1.2, 1.05, .14, C.maderaO, 0, ry); },
  cama3(L, x, z, ry) { MUEBLE3D.cama(L, x, z, ry); L.caja(x, .74, z + .2, 1.14, .04, .3, C.oro, 0, ry); },
  baul(L, x, z, ry) { L.caja(x, .1, z, .95, .5, .6, '#7a4a20', 0, ry); L.prisma(x, .6, z, .3, .95, 8, '#7a4a20', 0, 'x', null, ry); L.caja(x, .2, z, 1, .08, .64, C.oro, 0, ry); L.caja(x, .5, z + .31, .16, .16, .04, C.oro, 7, ry); },
  planta(L, x, z) { L.prisma(x, .1, z, .26, .45, 8, '#b45309', 0, 'y', '#5b3a1a'); for (let i = 0; i < 5; i++) L.cono(x + Math.cos(i * 1.3) * .12, .55, z + Math.sin(i * 1.3) * .12, .14, .55, 5, i % 2 ? C.hoja : C.hojaC); L.caja(x + .1, .95, z, .1, .1, .1, '#f472b6', 7); L.caja(x - .12, 1, z + .05, .1, .1, .1, '#fde047', 7); },
  farol(L, x, z) { farol(L, x, z, 1.5); },
  estante(L, x, z, ry) { L.caja(x, .1, z, 1.5, 2, .4, C.maderaO, 0, ry); for (let k = 0; k < 4; k++) { L.caja(x, .3 + k * .45, z + .05, 1.4, .05, .38, C.madera, 0, ry); for (let b = 0; b < 6; b++) L.caja(x - .55 + b * .22 + rnd(k, b) * .05, .35 + k * .45, z + .06, .14, .28 + rnd(b, k) * .1, .26, ['#b91c1c', '#1d4ed8', '#15803d', '#a16207', '#7c3aed'][(b + k) % 5], 0, ry); } },
  fogon(L, x, z, ry) { L.caja(x, .1, z, 1.2, .7, .8, C.adobeO, 0, ry, C.adobe); L.caja(x, .3, z + .41, .5, .3, .04, C.fuego, 7, ry); L.prisma(x, .8, z, .28, .35, 8, '#334155', 0, 'y'); L.caja(x, 1.15, z, .3, .2, .3, '#e2e8f0', 7); },
  cantaro(L, x, z) { L.caja(x, .1, z, .6, .6, .6, C.piedra, 3, 0, C.musgo); L.prisma(x, .7, z, .25, .45, 10, '#7c3aed', 0, 'y'); L.cono(x, 1.15, z, .16, .2, 10, '#a855f7', 7); },
  muneco(L, x, z) { poste(L, x, z, 1.6); L.caja(x, .8, z, .6, .65, .35, C.paja); L.caja(x, 1.5, z, .36, .36, .32, C.paja); L.caja(x, 1.05, z, .9, .1, .1, C.maderaO); L.caja(x, .95, z + .18, .3, .3, .02, C.rojo); },
  yunque(L, x, z) { L.prisma(x, .1, z, .32, .5, 8, C.madera, 0, 'y', C.tierraC); L.caja(x, .6, z, .55, .18, .28, C.hierro); L.caja(x, .78, z, .85, .14, .32, C.hierro); },
  trofeos(L, x, z, ry) { L.caja(x, .1, z, 1.4, .9, .45, C.maderaO, 0, ry); L.caja(x, 1, z, 1.5, .06, .5, C.madera, 0, ry); L.prisma(x - .45, 1.06, z, .12, .3, 8, C.oro, 7, 'y'); L.cono(x, 1.06, z, .18, .45, 4, C.esmeralda, 7); L.caja(x + .45, 1.06, z, .26, .32, .08, '#cbd5e1', 0, ry); },
  cuadro(L, x, z, ry) { L.caja(x, .3, z, 1.1, .8, .06, '#5e3b1c', 0, ry); L.caja(x, .36, z, .95, .66, .08, '#38bdf8', 0, ry); L.caja(x, .36, z, .95, .2, .09, '#1d7f9a', 0, ry); L.caja(x + .2, .55, z, .3, .2, .1, '#f1ece0', 0, ry); },
  bandera(L, x, z, ry) { for (const [k, c] of [[-1, '#d91023'], [0, '#ffffff'], [1, '#d91023']]) L.caja(x + Math.cos(ry || 0) * k * .32, .38, z - Math.sin(ry || 0) * k * .32, .32, .7, .05, c, 0, ry); },
  ventana(L, x, z, ry) { L.caja(x, .3, z, 1, .8, .06, C.madera, 0, ry); L.caja(x, .35, z, .85, .65, .08, '#7dd3fc', 7, ry); L.caja(x, .35, z, .05, .65, .1, C.madera, 0, ry); },
  chimenea(L, x, z, ry) { L.caja(x, .1, z, 1.5, 1.2, .7, C.piedra, 3, ry, C.musgo); L.caja(x, .2, z, .8, .6, .74, '#1c1007', 0, ry); L.caja(x, .22, z, .6, .4, .76, C.fuego, 7, ry); L.caja(x, 1.3, z, 1.7, .12, .8, C.madera, 0, ry); L.caja(x, 1.42, z, .5, 1.3, .5, C.piedra, 3, ry); },
  arbolito(L, x, z) { L.prisma(x, .1, z, .1, .3, 6, C.maderaO, 0, 'y'); for (let k = 0; k < 3; k++) L.cono(x, .35 + k * .4, z, .6 - k * .15, .7, 8, '#166534'); L.cono(x, 1.6, z, .12, .2, 5, '#fde047', 7); for (let i = 0; i < 7; i++) L.caja(x + Math.cos(i * 2.1) * (.4 - i * .04), .5 + i * .16, z + Math.sin(i * 2.1) * (.4 - i * .04), .08, .08, .08, ['#ef4444', '#fde047', '#38bdf8'][i % 3], 7); },
  altar3(L, x, z, ry) { L.caja(x, .1, z, 1, .8, .8, C.adobe, 0, ry, C.adobeO); L.caja(x, .9, z, 1.15, .1, .9, C.piedra, 3, ry); L.prisma(x, 1, z, .26, .5, 8, '#5eead4', 7, 'y', '#99f6e4'); L.cono(x, 1.5, z, .16, .2, 8, '#5eead4', 7); L.caja(x - .4, 1, z + .2, .1, .2, .1, C.fuego, 7); L.caja(x + .4, 1, z + .2, .1, .2, .1, C.fuego, 7); },
};
for (const [k, pool] of Object.entries({ cama: 'camas', cama3: 'camas', baul: 'lado', planta: 'rinc', farol: 'rinc', estante: 'fondo', fogon: 'lado', cantaro: 'fondo', muneco: 'lado', yunque: 'lado', trofeos: 'fondo', cuadro: 'pared', bandera: 'pared', ventana: 'pared', chimenea: 'fondo', arbolito: 'rinc', altar3: 'fondo' })) MUEBLE3D[k].pool = pool;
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
export function crearBase3({ escena, KIT, alturaEn, ponerChoque, quitarChoque, sombras, ajena }) {   // ajena: la base que visitas (v497)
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
    if (partes[id]) { raiz.remove(partes[id]); partes[id].traverse(o => o.geometry && o.geometry.dispose()); }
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
      const K = casaDentro(cnv, pt, mb);
      casaFuera(K.B, cnv, pt);
      extra = new THREE.Group();
      if (!K.A.vacio()) { const m = new THREE.Mesh(KIT.fundir(K.A.piezas()), KIT.material); if (sombras) m.castShadow = true; m.name = 'alto'; extra.add(m); }
      return { L: K.B, extra, K };
    }
    (nv ? ESTR[id] : ESTR.vacio)(L, nv);
    return { L, extra };
  }
  let nChoqCasa = 0;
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
      malla(id, L, extra, dx, dz, ry); hechos[id] = clave;
      if (id === 'casa') { choquesCasa(K, dx, dz, ry); casaInfo = { dx, dz, ry, W: K.W, D: K.D }; cortar(cortado, true); }
      else if (nv) choque(id, dx, dz, 1.6);
    }
    rotular(pat.n, pat.lk);
  }
  // La base visitada se esconde al irte (sus choques también).
  function ocultar() { raiz.visible = false; for (const id of BASE_IDS) if (quitarChoque) quitarChoque(pre + id); for (let i = 0; i < nChoqCasa; i++) if (quitarChoque) quitarChoque(pre + 'casa' + i); nChoqCasa = 0; casaInfo = null; for (const k in hechos) delete hechos[k]; }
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
    if (fant) { raiz.remove(fant); fant.traverse(o => o.geometry && o.geometry.dispose()); fant = null; }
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
    poner, fantasma, moverFantasma, quitarFantasma, ocultar, dentro, cortar,
    centro: () => B,
    cerca: (x, z, r) => Math.hypot(x - B.x, z - B.z) <= (r || BASE3D.r),
    raiz,
  };
}
