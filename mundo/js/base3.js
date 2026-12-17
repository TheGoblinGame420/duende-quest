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
import { triangulos, piezasCasa } from './kenney.js?v=497';
import { BASE3D, BASE_DEF, BASE_IDS, baseRy, baseAMundo } from '/mmo/js/casa.js?v=497';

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

// La casa vista desde fuera, según el nivel de la casa (CASA_NIVELES).
function casaFuera(L, nv, KIT, pt) {
  pt = pt || {};
  const TEJA = '#b4532a', choza = nv <= 1;
  let out = null, W, D;
  if (choza) {   // choza redonda de adobe con techo cónico de ichu (o de tejas, v497)
    L.prisma(0, 0, 0, 2, 2, 10, C.adobe, 0, 'y', C.adobeO);
    L.cono(0, 2, 0, 2.7, 2.2, 10, pt.techo ? TEJA : C.ichu, 2);
    if (!pt.puerta) L.caja(0, 0, 1.95, .9, 1.5, .12, '#5e3b1c');
    L.caja(0, 1.55, 1.98, 1.2, .15, .1, C.piedra, 3);
    tejido(L, 1.2, .9, 1.7, .6, .7, -.55); farol(L, -1.1, 2.4, 1.5);
    W = 2; D = 2;
  } else {
    // Casa de Adobe / Casona de Chancay: la casa del kit (como las del pueblo) con techo de ichu (o de tejas).
    const nx = nv === 2 ? 3 : 4, nz = nv === 2 ? 2 : 3;
    const g = KIT.fundir(piezasCasa(nx, nz, 77 + nv, pt.techo ? TEJA : C.ichu, nv === 2 ? 1 : 2));
    tejido(L, nx * .625 + .03, .5, .4, .8, .9, Math.PI / 2);
    farol(L, -.9, nz / 2 + .9, 1.6);
    out = { g, nx, nz }; W = nx * .625; D = nz * .625;
  }
  // v497: partes de la casa (mmo/js/casa.js PARTES). El frente es +z.
  const fz = choza ? 1.97 : D + .03;
  if (pt.puerta) {   // puerta tallada con sol inca y aldaba
    L.caja(0, 0, fz, 1, 1.7, .12, '#7a4a20'); L.caja(0, 1.7, fz, 1.15, .14, .16, C.maderaO);
    L.caja(0, 1.15, fz + .07, .36, .36, .04, C.oro, 7); L.caja(.32, .8, fz + .07, .08, .12, .05, C.oro);
    for (const y of [.35, .75]) L.caja(0, y, fz + .07, .9, .05, .03, C.maderaO);
  }
  if (pt.ventanas) {
    if (choza) for (const a of [-1.05, 1.05]) { L.caja(Math.sin(a) * 2.02, .85, Math.cos(a) * 2.02, .55, .5, .06, '#bfe7ff', 7, a); L.caja(Math.sin(a) * 2.05, .83, Math.cos(a) * 2.05, .65, .06, .08, C.madera, 0, a); }
    else for (const x of [-W * .58, W * .58]) { L.caja(x, 1.1, fz + .02, .65, .6, .05, '#bfe7ff', 7); L.caja(x, 1.05, fz + .05, .75, .07, .08, C.madera); L.caja(x, 1.1, fz + .06, .05, .6, .04, C.madera); }
  }
  const RM = Math.max(W, D) + 2.8;
  if (pt.muro) {   // muro bajo de adobe con la entrada al frente
    const n = 18;
    for (let i = 0; i < n; i++) {
      const a = (i + .5) / n * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .38) continue;
      L.caja(Math.sin(a) * RM, 0, Math.cos(a) * RM, RM * 2 * Math.PI / n + .05, .85, .4, C.adobe, 0, a, C.adobeO);
    }
    for (const s of [-1, 1]) { const a = s * .45; L.caja(Math.sin(a) * RM, 0, Math.cos(a) * RM, .55, 1.25, .55, C.adobeO, 3, a, C.piedra); }
  }
  const lado = W + 1.35;
  if (pt.cama) {   // cama de madera con manta andina, a la izquierda
    L.caja(-lado, 0, 0, 1.05, .38, 2, C.madera); L.caja(-lado, .38, .1, .95, .16, 1.75, '#efe6d2');
    L.caja(-lado, .52, .35, .97, .06, 1.2, C.rojo); L.caja(-lado, .52, -.72, .7, .14, .36, '#fff7e6'); L.caja(-lado, 0, -1, 1.05, .9, .12, C.maderaO);
  }
  if (pt.altar) {   // altar de adobe con el Cántaro que brilla, a la derecha
    L.caja(lado, 0, -.2, .95, .75, .95, C.adobe, 0, 0, C.adobeO); L.caja(lado, .75, -.2, 1.1, .1, 1.1, C.piedra, 3);
    L.prisma(lado, .85, -.2, .26, .5, 8, '#5eead4', 7, 'y', '#99f6e4'); L.cono(lado, 1.35, -.2, .16, .2, 8, '#5eead4', 7);
    L.caja(lado - .38, .85, .2, .1, .2, .1, C.fuego, 7); L.caja(lado + .38, .85, .2, .1, .2, .1, C.fuego, 7);
  }
  if (pt.cocina) {   // horno de barro detrás, con su fuego
    const z = -(D + 1.45);
    L.prisma(0, 0, z, .8, .7, 10, C.adobeO, 0, 'y', C.adobe); L.cono(0, .7, z, .82, .6, 10, C.adobe, 0);
    L.caja(0, .15, z + .72, .45, .35, .1, '#2a1208'); L.caja(0, .2, z + .7, .3, .2, .06, C.fuego, 7);
    L.caja(.95, 0, z, .5, .55, .5, C.madera); L.caja(.95, .55, z, .4, .2, .4, '#6b7280');
  }
  return out;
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
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * 6.28, lx = Math.cos(a) * 19.4, lz = Math.sin(a) * 19.4 * .72, w = aMundo(lx, lz);
      L.caja(lx, alturaEn(w.x, w.z) - raiz.position.y - .1, lz, 1.3, .45 + rnd(i, 4) * .2, .8, C.piedra, 3, -a, C.musgo);
    }
    malla('lindes', L, null, 0, 0, 0, true);
    const L2 = Lienzo(); poste(L2, -.7, 0, 1.6); poste(L2, .7, 0, 1.6); L2.caja(0, 1.1, .02, 1.8, .6, .1, C.madera); L2.caja(0, 1.25, .09, 1.2, .14, .04, C.oro);
    L2.caja(1.6, 0, 0, .16, 5.2, .16, C.maderaO); L2.caja(2.15, 3.6, 0, 1, 1.5, .05, '#15803d'); L2.caja(2.15, 4.3, 0, 1.02, .16, .07, C.oro, 7); L2.caja(2.15, 3.75, 0, .3, .3, .07, C.oro, 7);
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
  function lienzoDe(id, nv, cnv, pt) {
    const L = Lienzo();
    let extra = null;
    if (id === 'casa') {
      const K = casaFuera(L, cnv, KIT, pt);
      if (K) { extra = new THREE.Mesh(K.g, KIT.material); extra.scale.set(1.25, 2.3, 1.25); if (sombras) extra.castShadow = true; }
    } else (nv ? ESTR[id] : ESTR.vacio)(L, nv);
    return { L, extra };
  }
  const pre = ajena ? 'b3v:' : 'b3:';
  function choque(id, dx, dz, r) { const w = aMundo(dx, dz); if (quitarChoque) quitarChoque(pre + id); if (ponerChoque) ponerChoque(pre + id, w.x, w.z, r); }
  // Cartel con el nombre del dueño y sus corazones (v497).
  let cartelTxt = '';
  function rotular(n, lk) {
    const t = (n || '') + '|' + (lk | 0); if (t === cartelTxt) return; cartelTxt = t;
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const x = cv.getContext('2d');
    x.fillStyle = '#6b4423'; x.fillRect(0, 0, 256, 96); x.strokeStyle = '#e3b25b'; x.lineWidth = 6; x.strokeRect(3, 3, 250, 90);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff3d6'; x.font = '900 30px system-ui,sans-serif';
    let nom = String(n || 'Duende'); while (x.measureText(nom).width > 230 && nom.length > 3) nom = nom.slice(0, -1);
    x.fillText(nom, 128, 36); x.fillStyle = '#fca5a5'; x.font = '800 24px system-ui,sans-serif'; x.fillText('❤ ' + (lk | 0), 128, 72);
    const g = partes.cartel; if (!g) return;
    let pl = g.getObjectByName('rotulo');
    if (!pl) { pl = new THREE.Mesh(new THREE.PlaneGeometry(1.7, .62), new THREE.MeshBasicMaterial({ transparent: true })); pl.name = 'rotulo'; pl.position.set(0, 1.4, .135); g.add(pl); }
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
      const clave = nv + ':' + dx + ':' + dz + ':' + ry + (id === 'casa' ? ':' + Object.keys(pt).join(',') : '');
      if (hechos[id] === clave) continue;
      const { L, extra } = lienzoDe(id, nv, cnv, pt);
      malla(id, L, extra, dx, dz, ry); hechos[id] = clave;
      if (id === 'casa') choque(id, dx, dz, cnv <= 1 ? 2.2 : 3);
      else if (nv) choque(id, dx, dz, 1.6);
    }
    rotular(pat.n, pat.lk);
  }
  // La base visitada se esconde al irte (sus choques también).
  function ocultar() { raiz.visible = false; for (const id of BASE_IDS) if (quitarChoque) quitarChoque(pre + id); for (const k in hechos) delete hechos[k]; }
  // Pieza transparente para colocar: verde si cabe, roja si no.
  let fant = null, fantId = '';
  const matF = new THREE.MeshBasicMaterial({ color: '#4ade80', transparent: true, opacity: 0.5, depthWrite: false });
  function fantasma(id) {
    if (fant) { raiz.remove(fant); fant.traverse(o => o.geometry && o.geometry.dispose()); fant = null; }
    fantId = id || '';
    if (!id) return;
    const nv = id === 'casa' ? (ultPat && ultPat.cnv) || 1 : Math.max(1, ultPat && ultPat.e && ultPat.e[id] ? ultPat.e[id].nv : 1);
    const { L, extra } = lienzoDe(id, nv, nv);
    fant = new THREE.Group();
    if (!L.vacio()) fant.add(new THREE.Mesh(KIT.fundir(L.piezas()), matF));
    if (extra) { const e = new THREE.Mesh(extra.geometry, matF); e.scale.copy(extra.scale); fant.add(e); }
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
  situar(); hechos._ok = 1;
  return {
    poner, fantasma, moverFantasma, quitarFantasma, ocultar,
    centro: () => B,
    cerca: (x, z, r) => Math.hypot(x - B.x, z - B.z) <= (r || BASE3D.r),
    raiz,
  };
}
