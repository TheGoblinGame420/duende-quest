// ═══════════════════════════════════════════════════════
// DUENDE QUEST 3D — monstruos modelados en Blender (familia «monstruos»)
//
// Los bichos que seguían con el modelo viejo de primitivas (araña, lagarto, serpiente...)
// ahora usan piezas modeladas en tools/blender/modelos/monstruos.py (assets/3d/dq_monstruos.*).
// Cada rig de aquí repite los MISMOS pivotes (posiciones, nombres y parámetros: paso, caer,
// hundir, H, topeCabeza, largoMax) que su arquetipo de modelos.js, así que animarRig los mueve
// igual; solo cambia lo que cuelga de cada pivote: una pieza del paquete en vez de primitivas.
//
// La piel teñible (marca 1 'hoja') toma el tinte del monstruo (MONSTRUOS[k].tinte o el color de
// siempre): el color pintado en Blender es un multiplicador; hasta 1 oscurece el tinte y lo que
// pasa de 1 aclara hacia ese color (vientres, gargantas). Los ojos y brasas (marca 7) brillan.
// Un material por tinte, compartido.
// Si el paquete no llegó (o con ?sinBestias), crearMonstruo sigue con el modelo viejo.
// Monstruos y las monturas con esas mismas hojas (lagarto, conejo, hellgato, murciélago: c.montura pone la silla);
// las NPC no pasan por aquí, y las mascotas son hojas 2D (sprites), no modelos.
// ═══════════════════════════════════════════════════════
import * as THREE from 'three';

const PI = Math.PI;
const SIN = typeof location !== 'undefined' && /[?&]sinBestias(=|&|$)/.test(location.search);

// K: utilidades internas de modelos.js (nuevoRig, G, piv, M, mat, fuera, conBorde, ponBorde, silla).
export function crearBestias(PAQ, K) {
  if (SIN || !PAQ || !PAQ.modelos) return null;
  const tiene = n => !!PAQ.modelos['bes_' + n];

  // ── material: Lambert suave con color por vértice, tinte por uniforme y borde de modelos.js ──
  const MATS = new Map();
  // mul (opcional): color que multiplica TODO el modelo (personajes sin piel teñible: sus variantes de color).
  // auto (personajes): un poco de luz propia (12 % de su color) para que de noche se lean y no queden como manchas.
  function material(tinte, e, mul, auto) {
    const c = new THREE.Color(tinte);
    const k = c.getHexString() + '|' + (e || 0) + (mul ? '|' + mul : '') + (auto ? '|a' : '');
    let m = MATS.get(k);
    if (m) return m;
    m = new THREE.MeshLambertMaterial({ vertexColors: true });
    if (mul) m.color.set(mul);
    const uTin = { value: c }, uTinE = { value: e || 0 };
    m.onBeforeCompile = s => {
      K.ponBorde(s);
      s.uniforms.uTin = uTin; s.uniforms.uTinE = uTinE;
      s.vertexShader = 'attribute float tinte;\nuniform vec3 uTin;\nuniform float uTinE;\nvarying float vBesE;\n' + s.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
        float besH = step(0.5, tinte) * step(tinte, 1.5);
        vec3 besM = vColor.xyz / vec3(0.12, 0.36, 0.08);
        vColor.xyz = mix(vColor.xyz, uTin * min(besM, vec3(1.0)) + max(besM - 1.0, vec3(0.0)) * 0.45, besH);
        vBesE = step(6.5, tinte) * step(tinte, 7.5) + besH * uTinE;`);
      s.fragmentShader = 'varying float vBesE;\n' + K.conBorde(s.fragmentShader, '\n\ttotalEmissiveRadiance += diffuseColor.rgb * ' + (auto ? '(vBesE + 0.12)' : 'vBesE') + ';');
    };
    m.customProgramCacheKey = () => auto ? 'bestia-borde-p' : 'bestia-borde';
    m.userData.compartido = true;
    MATS.set(k, m);
    return m;
  }
  // Geometría de una pieza (nivel 0, o 1 en calidad baja). Modelo mide con boundingBox.
  function geo(n, lig) {
    const g = PAQ.geo('bes_' + n, lig ? 1 : 0);
    if (!g.boundingBox) g.computeBoundingBox();
    return g;
  }
  // Piezas del rig que se está armando (malla, nombre, malla, nombre...): las usa el nivel de detalle.
  let PZ = null;
  // Pieza colgada de un pivote (estática respecto a él: lo que se anima es el pivote).
  function P(padre, n, ctx, pos, rot, esc) {
    const me = new THREE.Mesh(geo(n, ctx.lig), ctx.m);
    if (PZ) PZ.push(me, n);
    if (pos) me.position.set(pos[0], pos[1], pos[2]);
    if (rot) me.rotation.set(rot[0], rot[1], rot[2]);
    if (esc != null) typeof esc === 'number' ? me.scale.setScalar(esc) : me.scale.set(esc[0], esc[1], esc[2]);
    me.matrixAutoUpdate = false;
    me.updateMatrix();
    padre.add(me);
    return me;
  }
  // c: { k, color (tinte del monstruo o null), jefe, e, ligero }
  // def: el color de siempre de cada bicho, algo más apagado (paleta «medieval místico»); los jefes traen su tinte.
  const ctxDe = (c, def, e0) => ({ lig: !!c.ligero, m: material(c.color || def, (e0 || 0) + (c.e || 0)) });
  const { nuevoRig, G, piv } = K;

  const R = {};

  // ── ARAÑA DE CENIZA (misma armadura que arana() de modelos.js) ──
  if (tiene('arana_cuerpo')) R.arana = c => {
    const r = nuevoRig('cuadrupedo'), Rz = r.raiz, x = ctxDe(c, '#a08a3a');
    r.paso = 13; r.ampPatas = 0.6; r.caer = 'panza'; r.hundir = 0.5;
    const cu = r.cuerpo = piv(r, G(Rz, [0, 0, 0]));
    P(cu, 'arana_cuerpo', x);
    const cb = r.cabeza = piv(r, G(cu, [0, 0.34, 0.3]));
    P(cb, 'arana_cabeza', x);
    for (const s of [-1, 1]) {
      const f = piv(r, G(cb, [s * 0.05, -0.08, 0.08]));
      P(f, 'arana_colmillo', x);
      r.pinzas.push(f);
    }
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) {
      const a = -0.75 + i * 0.5, giro = s > 0 ? a : PI - a;
      const p = piv(r, G(Rz, [s * 0.16, 0.32, 0.22 - i * 0.1], [0, giro, 0]));
      P(p, 'arana_pata', x, null, null, [1, 1 - Math.abs(i - 1.5) * 0.04, 1]);
      r.patas.push([p, (i % 2 ? PI : 0) + (s > 0 ? 0 : PI), 'y', i < 2]);
    }
    r.lomo = cu; r.H = 0.6; r.topeCabeza = 0.18;
    return r;
  };

  // Cuatro patas al trote (como cuatroPatas de modelos.js): pivote en la raíz, abiertas `abre` en Z.
  function patas4(r, n, x, y, zD, zT, ctx, abre = 0, esc = null) {
    for (const [px, pz, ph, del] of [[x, zD, 0, true], [-x, zD, PI, true], [x, zT, PI, false], [-x, zT, 0, false]]) {
      const p = piv(r, G(r.raiz, [px, y, pz], [0, 0, px > 0 ? abre : -abre]));
      P(p, n, ctx, null, null, esc);
      r.patas.push([p, ph, 'x', del]);
    }
  }

  // ── LAGARTO (lagarto · montura «lagarto» y «torre»): de montura va alzado 0,3 sobre patas más largas, con la cola
  // más corta y la silla, como lagarto() de modelos.js ──
  if (tiene('lagarto_cuerpo')) R.lagarto = c => {
    const r = nuevoRig('cuadrupedo'), Rz = r.raiz, x = ctxDe(c, '#8c2f74'), alza = c.montura ? 0.3 : 0;
    r.paso = 11; r.caer = 'lado'; r.hundir = 0.5; r.colaAmp = 0.35;
    const cu = r.cuerpo = piv(r, G(Rz, [0, 0.32 + alza, 0]));
    P(cu, 'lagarto_cuerpo', x);
    const cb = r.cabeza = piv(r, G(cu, [0, 0.06, 0.55]));
    P(cb, 'lagarto_cabeza', x);
    const mj = r.mandibula = piv(r, G(cb, [0, -0.06, 0.05]));
    P(mj, 'lagarto_mandibula', x);
    const cola = r.cola = piv(r, G(cu, [0, 0, -0.55]));
    P(cola, 'lagarto_cola', x, null, null, alza ? [1, 1, 0.6] : null);
    patas4(r, 'lagarto_pata', 0.24, 0.32 + alza, 0.3, -0.3, x, alza ? 0.15 : 0.5, alza ? [1.25, 1.75, 1.25] : null);
    if (c.montura) K.silla(r, cu, [0, 0.17, -0.02], 0.26);
    /* De montura, algo más de largo permitido: con la cola recortada, así mide de alto lo mismo que antes (~1,26 m). */
    r.lomo = cu; r.H = 0.6; r.largoMax = alza ? 2.07 : 2.0;
    return r;
  };

  // ── SERPIENTE (serpiente): segmentos que ondulan (r.segs), cuello con capucha, cabeza y mandíbula ──
  if (tiene('serp_seg')) R.serpiente = c => {
    const r = nuevoRig('serpiente'), Rz = r.raiz, x = ctxDe(c, '#2f6a4e');
    r.caer = 'lado'; r.hundir = 0.3;
    const n = 7;
    for (let i = 0; i < n; i++) {
      const ra = 0.15 * (1 - i * 0.09);
      r.segs.push(piv(r, P(Rz, 'serp_seg', x, [0, ra * 0.85, 0.1 - i * 0.22], null, [ra, ra * 0.85, ra * 1.3])));
    }
    r.segs.push(piv(r, P(Rz, 'serp_cola', x, [0, 0.05, 0.14 - n * 0.22])));
    const cb = r.cabeza = piv(r, G(Rz, [0, 0.12, 0.2]));
    P(cb, 'serp_cuello', x);
    const h = G(cb, [0, 0.5, 0.1]);
    P(h, 'serp_cabeza', x);
    const mj = r.mandibula = piv(r, G(h, [0, -0.06, 0.02]));
    P(mj, 'serp_mandibula', x);
    const lg = r.lengua = piv(r, G(h, [0, -0.03, 0.26]));
    K.M(lg, 'cilT', '#e0245e', [0, 0, 0], [0.012, 0.12, 0.006], [-PI / 2, 0, 0]);
    r.H = 0.6; r.topeCabeza = 0.6; r.largoMax = 2.0;
    return r;
  };

  // ── ZARIGÜEYA (zarigueya): ahora con mandíbula que se abre al bufar ──
  if (tiene('zari_cuerpo')) R.zarigueya = c => {
    const r = nuevoRig('cuadrupedo'), Rz = r.raiz, x = ctxDe(c, '#4a5670');
    r.paso = 12; r.caer = 'lado'; r.hundir = 0.5; r.colaAmp = 0.4;
    const cu = r.cuerpo = piv(r, G(Rz, [0, 0.38, 0]));
    P(cu, 'zari_cuerpo', x);
    const cb = r.cabeza = piv(r, G(cu, [0, 0.08, 0.42]));
    P(cb, 'zari_cabeza', x);
    const mj = r.mandibula = piv(r, G(cb, [0, -0.06, 0.12]));
    P(mj, 'zari_mandibula', x, [0, 0.03, -0.02]);
    const cola = r.cola = piv(r, G(cu, [0, 0, -0.42]));
    P(cola, 'zari_cola', x);
    patas4(r, 'zari_pata', 0.17, 0.32, 0.25, -0.25, x);
    r.lomo = cu; r.H = 0.6; r.largoMax = 2.0;
    return r;
  };

  // ── GATO INFERNAL (hellgato): runas que arden en el lomo y llama violeta en la cola ──
  if (tiene('gato_cuerpo')) R.hellgato = c => {
    const r = nuevoRig('cuadrupedo'), Rz = r.raiz, x = ctxDe(c, '#3a1c66');
    r.paso = 11; r.caer = 'lado'; r.hundir = 0.5; r.colaAmp = 0.35;
    const cu = r.cuerpo = piv(r, G(Rz, [0, 0.62, 0]));
    P(cu, 'gato_cuerpo', x);
    const cb = r.cabeza = piv(r, G(cu, [0, 0.22, 0.62]));
    P(cb, 'gato_cabeza', x);
    const mj = r.mandibula = piv(r, G(cb, [0, -0.09, 0.06]));
    P(mj, 'gato_mandibula', x);
    const cola = r.cola = piv(r, G(cu, [0, 0.08, -0.58]));
    P(cola, 'gato_cola', x);
    K.fuera(cola);                                   // la cola alzada no cuenta en el alto
    const fl = piv(r, G(cola, [0, 0.57, -0.4], [-0.6, 0, 0]));
    K.M(fl, 'cono', K.mat('#c084fc', { e: 1 }), [0, 0, 0], [0.07, 0.22, 0.07]).userData.sinFlash = true;
    r.flamas.push(fl);
    patas4(r, 'gato_pata', 0.15, 0.52, 0.4, -0.38, x);
    if (c.montura) K.silla(r, cu, [0, 0.21, -0.05], 0.24);     // montura «hellgato»
    r.lomo = cu; r.H = 0.8; r.largoMax = 2.2;
    return r;
  };

  // ── CONEJO SALVAJE (conejo): bípedo con cuchillo oxidado, bandolera y oreja rota ──
  if (tiene('conejo_cuerpo')) R.conejo = c => {
    if (c.montura) return conejoMontura(c);
    const r = nuevoRig('bipedo'), Rz = r.raiz, x = ctxDe(c, '#8a4a2c');
    r.paso = 11;
    for (const s of [1, -1]) {
      const p = piv(r, G(Rz, [0.12 * s, 0.38, 0]));
      P(p, 'conejo_pierna', x);
      if (s > 0) r.pI = p; else r.pD = p;
    }
    const cu = r.cuerpo = piv(r, G(Rz, [0, 0.38, 0]));
    P(cu, 'conejo_cuerpo', x);
    for (const s of [1, -1]) {
      const b = piv(r, G(cu, [0.25 * s, 0.42, 0], [0, 0, 0.15 * s]));
      P(b, 'conejo_brazo', x);
      const mano = G(b, [0, -0.3, 0]);
      if (s > 0) { r.bI = b; r.manoI = mano; } else { r.bD = b; r.manoD = mano; }
    }
    const arma = K.fuera(G(r.manoD, [0, 0, 0.02], [-0.55, 0, 0]));
    P(arma, 'conejo_cuchillo', x);
    const cb = r.cabeza = piv(r, G(cu, [0, 0.56, 0]));
    P(cb, 'conejo_cabeza', x);
    r.H = 1; r.topeCabeza = 0.34;
    return r;
  };

  // Montura «conejo» (Conejo Saltarín): el mismo conejo a cuatro patas, sin cuchillo. Los pivotes y la silla son los de
  // conejoMontura() de modelos.js (rig 'salto'); el torso va tumbado hacia delante (lomo arriba, panza abajo), los
  // brazos hacen de patas delanteras y las piernas de patas traseras.
  function conejoMontura(c) {
    const r = nuevoRig('salto'), Rz = r.raiz, x = ctxDe(c, '#8a5a3c');
    r.paso = 10; r.caer = 'lado'; r.hundir = 0.5;
    const cu = r.cuerpo = piv(r, G(Rz, [0, 0, 0]));
    P(G(cu, [0, 0.3, -0.36], [1.25, 0, 0]), 'conejo_cuerpo', x, null, null, [1.15, 1.3, 1.1]);
    const cb = r.cabeza = piv(r, G(cu, [0, 0.5, 0.3]));
    P(cb, 'conejo_cabeza', x, null, [-0.15, 0, 0]);
    for (const s of [1, -1]) {
      const p = piv(r, G(Rz, [0.2 * s, 0.36, -0.2]));
      P(p, 'conejo_pierna', x);
      const b = piv(r, G(Rz, [0.13 * s, 0.36, 0.2]));
      P(b, 'conejo_brazo', x, null, null, [1.2, 0.95, 1.2]);
      if (s > 0) { r.pI = p; r.bI = b; } else { r.pD = p; r.bD = b; }
    }
    r.H = 1; r.topeCabeza = 0.6;
    K.silla(r, cu, [0, 0.62, -0.12], 0.24);
    return r;
  }

  // ── BABOSA ABISAL (baba): un solo cuerpo que se aplasta; brilla un poco, como antes ──
  if (tiene('baba_cuerpo')) R.baba = c => {
    const r = nuevoRig('baba'), Rz = r.raiz, x = ctxDe(c, '#c97a92', 0.12);
    r.caer = 'nada'; r.hundir = 0.05;
    const cu = r.cuerpo = piv(r, G(Rz, [0, 0, 0]));
    P(cu, 'baba_cuerpo', x);
    r.cabeza = cu; r.H = 1; r.topeCabeza = 0.66;
    return r;
  };

  // ── PULPO BRUJO (pulpo · Kraken): el brujo lleva sombrero y anteojos; el Kraken, no ──
  if (tiene('pulpo_cuerpo')) R.pulpo = c => {
    const r = nuevoRig('pulpo'), Rz = r.raiz, x = ctxDe(c, '#5b7a3a');
    r.caer = 'encoge';
    const cu = r.cuerpo = piv(r, G(Rz, [0, 0, 0]));
    P(cu, 'pulpo_cuerpo', x);
    if (c.k === 'pulpo') K.fuera(P(cu, 'pulpo_sombrero', x));          // el sombrero no cuenta en el alto
    for (let i = 0; i < 8; i++) {
      const g = G(cu, [0, 0.5, 0], [0, (i * PI) / 4, 0]);
      const p = piv(r, G(g, [0, 0, 0.18]));
      P(p, 'pulpo_tent', x);
      r.tent.push(p);
    }
    r.cabeza = cu; r.H = 0.9; r.topeCabeza = 1.18;
    return r;
  };

  // ── SALTARÍN ABISAL (saltador): ahora abre la boca de agujas al atacar ──
  if (tiene('salt_cuerpo')) R.saltador = c => {
    const r = nuevoRig('salto'), Rz = r.raiz, x = ctxDe(c, '#9a6a30');
    r.paso = 9; r.caer = 'panza'; r.hundir = 0.5; r.aleteo = 9; r.amplAla = 0.3;
    const cu = r.cuerpo = piv(r, G(Rz, [0, 0, 0]));
    P(cu, 'salt_cuerpo', x);
    const mj = r.mandibula = piv(r, G(cu, [0, 0.36, 0.3]));
    P(mj, 'salt_mandibula', x);
    const gema = piv(r, G(cu, [0, 0.56, 0.47]));
    K.M(gema, 'icos', K.mat('#3a8bff', { e: 0.9 }), [0, 0, 0], 0.07).userData.sinFlash = true;
    r.brillo.push(gema);
    for (const s of [1, -1]) {
      const p = piv(r, G(cu, [0.3 * s, 0.4, -0.02], [0, 0, -0.25 * s]));
      P(p, 'salt_aleta', x);
      if (s > 0) r.alaP = p; else r.alaN = p;
    }
    for (const s of [1, -1]) {
      const pa = piv(r, G(Rz, [0.22 * s, 0.25, -0.1]));
      P(pa, 'salt_pata', x);
      if (s > 0) r.pI = pa; else r.pD = pa;
    }
    r.cabeza = cu; r.H = 1; r.topeCabeza = 0.78;
    return r;
  };

  // ── MURCIÉLAGO VAMPIRO (murcielago): alas de membrana con dedos (dos piezas espejadas) ──
  if (tiene('murc_cuerpo')) R.murcielago = c => {
    const r = nuevoRig('volador'), Rz = r.raiz, x = ctxDe(c, '#303048');
    r.vuela = true; r.aleteo = 15; r.amplAla = 0.8; r.caer = 'lado'; r.hundir = 0.5;
    const cu = r.cuerpo = piv(r, G(Rz, [0, 0.35, 0]));
    P(cu, 'murc_cuerpo', x);
    const cb = r.cabeza = piv(r, G(cu, [0, 0.08, 0]));
    P(cb, 'murc_cabeza', x);
    for (const s of [1, -1]) {
      const p = piv(r, G(cu, [0.16 * s, 0.1, 0.02], [0, 0, 0.15 * s]));
      P(p, s > 0 ? 'murc_ala_d' : 'murc_ala_i', x);
      if (s > 0) r.alaP = p; else r.alaN = p;
    }
    for (const s of [-1, 1]) {
      const p = piv(r, G(cu, [0.07 * s, -0.15, 0]));
      P(p, 'murc_pie', x);
      r.patas.push([p, 0, 'x', false]);
    }
    if (c.montura) K.silla(r, cu, [0, 0.32, -0.04], 0.16);     // montura «abismo» (Murciélago del Abismo)
    r.lomo = cu; r.H = 0.5; r.topeCabeza = 0.15;
    return r;
  };

  // ── PECES (pez · pez_dardo): escamas, aletas con radios, cola ahorquillada ──
  const pezB = (c, v) => {
    const r = nuevoRig('pez'), Rz = r.raiz;
    const D = v === 'pez' ? { piel: '#7a2440', cu: [0.2, 0.28, 0.4], n: 'pez' } : { piel: '#8e5a2e', cu: [0.09, 0.11, 0.45], n: 'dardo' };
    const x = ctxDe(c, D.piel), [sx, sy, sz] = D.cu;
    r.caer = 'panza'; r.hundir = 0.3; r.colaAmp = 0; r.vuela = true;
    const cu = r.cuerpo = piv(r, G(Rz, [0, sy + 0.05, 0]));
    P(cu, D.n + '_cuerpo', x);
    const cola = r.cola = piv(r, G(cu, [0, 0, -sz * 0.92]));
    P(cola, D.n + '_cola', x);
    r.aletas = [];
    for (const s of [1, -1]) {
      const p = piv(r, G(cu, [sx * 0.9 * s, -sy * 0.2, sz * 0.2]));
      P(p, 'pez_aleta', x, null, s > 0 ? null : [0, PI, 0], v === 'pez' ? 1 : 0.6);
      r.aletas.push(p);
    }
    if (v === 'pez') {
      const mj = r.mandibula = piv(r, G(cu, [0, -sy * 0.3, sz * 0.7]));
      P(mj, 'pez_mandibula', x);
    }
    r.cabeza = cu; r.H = 0.6; r.topeCabeza = sy;
    if (v === 'pez_dardo') r.largoMax = 3.2;
    return r;
  };
  if (tiene('pez_cuerpo')) R.pez = c => pezB(c, 'pez');
  if (tiene('dardo_cuerpo')) R.pez_dardo = c => pezB(c, 'pez_dardo');

  // ── COSA DEL PANTANO (cosa): los pivotes de humano() con L 0.45, T 0.55, A 0.6, ancho 1.3, encorvado 0.35 ──
  if (tiene('cosa_cuerpo')) R.cosa = c => {
    const r = nuevoRig('bipedo'), Rz = r.raiz, x = ctxDe(c, '#4f7a2a', 0.06);
    for (const s of [1, -1]) {
      const p = piv(r, G(Rz, [0.156 * s, 0.45, 0]));
      P(p, 'cosa_pierna', x);
      if (s > 0) r.pI = p; else r.pD = p;
    }
    const cu = r.cuerpo = piv(r, G(Rz, [0, 0.45, 0], [0.35, 0, 0]));
    P(cu, 'cosa_cuerpo', x);
    for (const s of [1, -1]) {
      const b = piv(r, G(cu, [0.371 * s, 0.462, 0], [0, 0, 0.12 * s]));
      P(b, 'cosa_brazo', x);
      const mano = G(b, [0, -0.62, 0]);
      if (s > 0) { r.bI = b; r.manoI = mano; } else { r.bD = b; r.manoD = mano; }
    }
    const cb = r.cabeza = piv(r, G(cu, [0, 0.56, 0], [-0.28, 0, 0]));
    P(cb, 'cosa_cabeza', x);
    r.paso = 6; r.H = 0.95; r.topeCabeza = 0.46;
    return r;
  };

  // Personajes (familia «personajes»): un color plano por cara y sin piel teñible; las variantes con tinte
  // (Escudero, Guardia Real, jefes) se tiñen enteras a medias (mezcla del 55 % hacia el tinte).
  const ctxP = c => {
    if (!c.color) return { lig: !!c.ligero, m: material('#ffffff', c.e || 0, null, true) };
    const t = new THREE.Color(c.color), b = new THREE.Color('#ffffff').lerp(t, 0.45);   // 45 %: el dibujo se sigue leyendo; lo distinto lo ponen los adornos (modelos.js VARIANTE)
    return { lig: !!c.ligero, m: material('#ffffff', c.e || 0, '#' + b.getHexString(), true) };
  };
  // Bípedo cortado por tools/blender/glb/cortar_bipedo.py (pivotes en coordenadas del juego).
  // p.piv (opcional): pivotes de cortar_bipedo.py en Blender (x, y, z) ya centrados → pieza a pieza, sin simetría
  // (para poses agachadas o torcidas, como el Esqueleto). Sin p.piv: pierna/brazo simétricos como antes.
  function bipedoP(c, pref, p) {
    const r = nuevoRig('bipedo'), Rz = r.raiz, x = ctxP(c);
    r.paso = 10;
    const J = k => { const v = p.piv[k]; return [v[0], v[2], -v[1]]; };
    const rel = (a, b) => { const A = J(a), B = J(b); return [A[0] - B[0], A[1] - B[1], A[2] - B[2]]; };
    for (const s of [1, -1]) {
      const k = s > 0 ? 'piernaI' : 'piernaD';
      const pp = piv(r, G(Rz, p.piv ? J(k) : [p.pierna[0] * s, p.pierna[1], 0]));
      P(pp, pref + '_' + k, x);
      if (s > 0) r.pI = pp; else r.pD = pp;
    }
    const cu = r.cuerpo = piv(r, G(Rz, p.piv ? J('cuerpo') : [0, p.cuerpo, 0]));
    P(cu, pref + '_cuerpo', x);
    for (const s of [1, -1]) {
      const k = s > 0 ? 'brazoI' : 'brazoD';
      const b = piv(r, G(cu, p.piv ? rel(k, 'cuerpo') : [p.brazo[0] * s, p.brazo[1], 0]));
      P(b, pref + '_' + k, x);
      const m = s > 0 ? p.manoI : p.manoD, mano = G(b, m);
      if (s > 0) { r.bI = b; r.manoI = mano; } else { r.bD = b; r.manoD = mano; }
    }
    const cb = r.cabeza = piv(r, G(cu, p.piv ? rel('cabeza', 'cuerpo') : [0, p.cabeza, 0]));
    P(cb, pref + '_cabeza', x);
    r.H = 1; r.topeCabeza = 1 - (p.piv ? J('cabeza')[1] : p.cuerpo + p.cabeza);
    return r;
  }

  // ── GOBLIN GUARDIA (goblin_guard): caz_guardia de Venice → Hunyuan3D → piezas. Lanza en la derecha, escudo en la izquierda ──
  if (tiene('gobg_cuerpo')) R.goblin_guard = c => bipedoP(c, 'gobg', { pierna: [0.11, 0.2], cuerpo: 0.2, brazo: [0.2, 0.3], cabeza: 0.35, manoD: [-0.07, -0.18, 0.06], manoI: [0.09, -0.2, 0.03] });

  // ── GOBLIN MAGO (goblin_mage): enemigo_mago de Venice. Túnica hasta el suelo (las piernas son solo los pies),
  //    bastón con orbe que brilla (marca emisivo) en la derecha y escudo en la izquierda ──
  if (tiene('gobm_cuerpo')) R.goblin_mage = c => {
    const r = bipedoP(c, 'gobm', { pierna: [0.1, 0.15], cuerpo: 0.15, brazo: [0.18, 0.35], cabeza: 0.4, manoD: [-0.09, -0.13, 0.15], manoI: [0.08, -0.17, 0.03] });
    r.paso = 7;
    return r;
  };

  // ── TANDA 2 (7-dic-2026): siete personajes con el arte del Duende (pintado automático). Pivotes = cortar_bipedo.py
  //    (Blender, ya centrados en y); poses agachadas o torcidas, por eso van pieza a pieza (p.piv) ──
  const T2 = {
    esqueleto:       ['esq',  10, { cuerpo: [-0.03, 0, 0.33], cabeza: [-0.08, 0, 0.63], brazoD: [-0.14, -0.02, 0.6], brazoI: [0.1, 0, 0.6], piernaD: [-0.08, 0, 0.32], piernaI: [0.05, 0, 0.32] }, [-0.19, -0.18, 0.03], [0.1, -0.15, 0.1]],
    goblin_samurai:  ['gobs', 10, { cuerpo: [0, 0, 0.3], cabeza: [0, 0, 0.6], brazoD: [-0.15, 0, 0.6], brazoI: [0.14, 0, 0.6], piernaD: [-0.07, 0, 0.3], piernaI: [0.07, 0, 0.3] }, [0.05, -0.18, 0.08], [-0.09, -0.18, 0.08]],
    goblin_assassin: ['goba', 11, { cuerpo: [0, 0, 0.42], cabeza: [0, 0, 0.73], brazoD: [-0.15, 0, 0.68], brazoI: [0.15, 0, 0.68], piernaD: [-0.08, 0, 0.4], piernaI: [0.08, 0, 0.4] }, [-0.13, -0.2, 0.05], [0.05, -0.23, 0.05]],
    goblin_knight:   ['gobk',  8, { cuerpo: [0, 0, 0.38], cabeza: [0, 0, 0.8], brazoD: [-0.2, 0, 0.75], brazoI: [0.2, 0, 0.75], piernaD: [-0.12, 0, 0.38], piernaI: [0.12, 0, 0.38] }, [-0.1, -0.3, 0.05], [0.1, -0.25, 0.15]],
    goblin_peasant:  ['gobp', 10, { cuerpo: [0, 0, 0.22], cabeza: [0, 0, 0.6], brazoD: [-0.13, 0, 0.5], brazoI: [0.13, 0, 0.5], piernaD: [-0.07, 0, 0.22], piernaI: [0.07, 0, 0.22] }, [-0.11, -0.17, 0.05], [0.12, -0.2, 0.03]],
    hechicero:       ['hech',  7, { cuerpo: [0.02, 0, 0.12], cabeza: [0.03, 0, 0.6], brazoD: [-0.12, 0, 0.6], brazoI: [0.15, 0, 0.6], piernaD: [-0.08, 0, 0.12], piernaI: [0.08, 0, 0.12] }, [-0.15, -0.13, 0.15], [0.07, -0.28, 0.05]],
    goblin_lord:     ['gobl',  7, { cuerpo: [0, 0, 0.3], cabeza: [0, 0, 0.7], brazoD: [-0.18, 0, 0.68], brazoI: [0.18, 0, 0.68], piernaD: [-0.08, 0, 0.3], piernaI: [0.08, 0, 0.3] }, [-0.1, -0.18, 0.1], [0.09, -0.23, 0.05]],
  };
  for (const [hoja, [pref, paso, pv, manoD, manoI]] of Object.entries(T2)) {
    if (!tiene(pref + '_cuerpo')) continue;
    R[hoja] = c => { const r = bipedoP(c, pref, { piv: pv, manoD, manoI }); r.paso = paso; if (hoja === 'goblin_lord') r.conCorona = true; return r; };   // ya trae corona: el jefe no le pone otra
  }

  // ── GOBLIN (goblin_normal): arte del dueño pasado a 3D (familia «personajes», tools/blender/modelos/personajes.py) ──
  // Low-poly con un color plano por cara y sin tinte. Mide 1 de alto con los pies en 0; Modelo lo escala a su alto.
  // Pivotes = los de cortar_bipedo.py (Blender (x, y, z) → juego (x, z, −y)). El brazo derecho (x−) lleva la espada.
  if (tiene('gobn_cuerpo')) R.goblin_normal = c => {
    const r = nuevoRig('bipedo'), Rz = r.raiz, x = ctxP(c);
    r.paso = 10;
    for (const s of [1, -1]) {
      const p = piv(r, G(Rz, [0.12 * s, 0.2, 0]));
      P(p, s > 0 ? 'gobn_piernaI' : 'gobn_piernaD', x);
      if (s > 0) r.pI = p; else r.pD = p;
    }
    const cu = r.cuerpo = piv(r, G(Rz, [0, 0.2, 0]));
    P(cu, 'gobn_cuerpo', x);
    for (const s of [1, -1]) {
      const b = piv(r, G(cu, [0.2 * s, 0.26, 0]));
      P(b, s > 0 ? 'gobn_brazoI' : 'gobn_brazoD', x);
      const mano = G(b, [0.09 * s, -0.2, s > 0 ? 0 : 0.04]);
      if (s > 0) { r.bI = b; r.manoI = mano; } else { r.bD = b; r.manoD = mano; }
    }
    const cb = r.cabeza = piv(r, G(cu, [0, 0.3, 0]));
    P(cb, 'gobn_cabeza', x);
    r.H = 1; r.topeCabeza = 0.5;
    return r;
  };

  // ── Nivel de detalle por distancia ──
  // Cada rig sale con r.detalle(k), k = distancia a la cámara / alto del bicho (mundo.js lo llama en cada cuadro en
  // que la figura se ve): a más de LEJOS[0] altos pasa al nivel 1 y a más de LEJOS[1] al 2 (el más simple del
  // paquete). Para volver a acercar el nivel hay que bajar de un 12 % menos (histéresis): un bicho que ronda el
  // umbral no parpadea. Solo cambia la geometría de cada malla (misma pose, material y sombra), y las geometrías
  // salen de la caché del paquete: cambiar de nivel no crea nada nuevo tras la primera vez.
  // En calidad baja (c.ligero) el nivel más cercano ya es el 1. r.detalleNivel(n) fija el nivel (galería, pruebas).
  const LEJOS = [10, 20];
  for (const k of Object.keys(R)) {
    const f = R[k];
    R[k] = c => {
      const pz = PZ = [];
      let r;
      try { r = f(c); } finally { PZ = null; }
      const base = c.ligero ? 1 : 0;
      let nv = base;
      const poner = n => {
        n = Math.max(base, Math.min(2, n | 0));
        if (n === nv) return;
        nv = n;
        for (let i = 0; i < pz.length; i += 2) pz[i].geometry = PAQ.geo('bes_' + pz[i + 1], n);
      };
      r.detalleNivel = poner;
      r.detalle = d => {
        const n = Math.max(base, d > LEJOS[1] * (nv >= 2 ? 0.88 : 1) ? 2 : d > LEJOS[0] * (nv >= 1 ? 0.88 : 1) ? 1 : 0);
        if (n !== nv) poner(n);
      };
      r.nivelDetalle = () => nv;
      return r;
    };
  }

  return Object.keys(R).length ? R : null;
}
