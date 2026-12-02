// Traje 3D de la skin «solar» (Duende Solar). Guía y contrato: LEEME.md (en esta carpeta).
// Sin imports: todo llega por parámetro. K = caja de herramientas, ctx = datos de este duende.
// Imagen del dueño (2-dic-2026): assets/skins/skin_solar.png
// Qué se ve en la imagen: casco romano de oro con cresta, alas doradas en la espalda, hombreras de león,
// faldellín de tiras de cuero y oro, escudo azul y oro con un sol en llamas y espada de fuego.
// El oro es opaco con brillo propio: bajo la luz del juego el dorado plano se ve marrón.

const base = { ropa: '#b8741a', mangas: '#8fd14f', pantalon: '#5a3414', botas: '#8a5a1c', acento: '#fbbf24', cinto: '#7a4a1e', hojaNeon: '#ffb429' };
const ORO = '#f5a81f', ORO2 = '#ffdc5a', BRONCE = '#b8741a', CUERO = '#6b3f1c', AZUL = '#1d3f8f', FUEGO = '#ff7a1a', CREMA = '#fff1c9';

export default {
  id: 'solar',
  base,
  escudoClase: false,
  espada: {
    largo: 0.96, ancho: 0.085, guarda: ORO, mango: CUERO,
    adorno(g, K, ctx) {
      K.MF(g, [['cil', ORO2, [0, 0, 0.085], [0.06, 0.07, 0.06], [0, 0, K.PI / 2]], ['caja', ORO, [0, 0, 0.085], [0.05, 0.2, 0.03]], ['caja', ORO, [0, 0, -0.16], [0.055, 0.055, 0.055], [K.PI / 4, 0, 0]]]);
      const F = [['cono4', null, [0, 0, 1.04], [0.035, 0.16, 0.045], [K.PI / 2, 0, 0]]];
      for (const z of ctx.ligero ? [0.4, 0.75] : [0.2, 0.38, 0.56, 0.74, 0.9]) F.push(['cono4', null, [0, 0.03, z], [0.028, 0.16, 0.05], [0.65, 0, 0]], ['cono4', null, [0, -0.03, z + 0.06], [0.028, 0.15, 0.05], [2.45, 0, 0]]);
      K.MF(g, F, FUEGO, { e: 1 });
    },
  },
  cabeza(r, K, ctx) {
    const g = K.fuera(K.G(r.cabeza)), lig = ctx.ligero, sac = ctx.clase === 'sacerdote';
    const mO = K.mat(ORO, { e: 0.35 }), mO2 = K.mat(ORO2, { e: 0.5 });
    const O = [
      ['caja', null, [0, 0.575, 0], [0.61, 0.12, 0.57]], ['caja', null, [0, 0.65, -0.01], [0.46, 0.05, 0.44]],
      ['caja', null, [0, 0.31, -0.27], [0.55, 0.44, 0.05]], ['caja', null, [0, 0.085, -0.3], [0.58, 0.04, 0.12]],
    ];
    const O2 = [['caja', null, [0, 0.5, 0.005], [0.64, 0.04, 0.59]], ['caja', null, [0, 0.55, 0.305], [0.09, 0.15, 0.03]], ['caja', null, [0, 0.34, -0.3], [0.16, 0.16, 0.02], [0, 0, K.PI / 4]]];
    for (const s of [1, -1]) O.push(['caja', null, [s * 0.297, 0.31, 0.16], [0.035, 0.4, 0.18]], ['caja', null, [s * 0.297, 0.12, 0.2], [0.036, 0.1, 0.12]]);
    /* cresta en abanico, de la frente a la nuca */
    const C = [], n = 7;
    for (let i = 0; i < n; i++) {
      const a = -1.15 + i * 2.15 / (n - 1), al = sac ? 0.08 : 0.2;                 /* a: ángulo desde arriba hacia atrás */
      const R = 0.31 + al / 2, y = 0.36 + Math.cos(a) * (R + 0.04), z = -0.02 - Math.sin(a) * (R + 0.03);
      (i % 2 ? O2 : C).push(['caja', null, [0, y, z], [0.1, al, 0.13], [-a, 0, 0]]);
    }
    K.MF(g, O, mO, null, null, ctx.H);
    K.MF(g, O2, mO2, null, null, ctx.H);
    K.MF(g, C, K.mat('#e0861a', { e: 0.35 }), null, null, ctx.H);
    return 'peluca';
  },
  vestir(r, K, ctx) {
    const { T, A, L } = ctx, W = ctx.cpo.ancho, P = ctx.cpo.panza, WP = W * P, lig = ctx.ligero;
    const mO = K.mat(ORO, { e: 0.35 }), mO2 = K.mat(ORO2, { e: 0.5 }), mF = K.mat(FUEGO, { e: 0.7 });
    const zP = 0.2 * P + 0.025, zE = -(0.2 * P + 0.035);
    const O = [
      ['caja', null, [0, T * 0.64, zP], [0.39 * WP, 0.26, 0.055]], ['caja', null, [0, T * 0.3, zP - 0.005], [0.31 * WP, 0.08, 0.05]],
      ['caja', null, [0, T * 0.56, zE], [0.42 * WP, 0.33, 0.05]], ['caja', null, [0, T * 0.14, 0], [0.5 * WP, 0.06, 0.42 * P]], ['caja', null, [0, T * 0.94, 0], [0.38 * W, 0.06, 0.33]],
    ];
    const O2 = [['cil', null, [0, T * 0.66, zP + 0.03], [0.065, 0.03, 0.065], [K.PI / 2, 0, 0]], ['caja', null, [0, T * 0.14, 0.21 * P + 0.012], [0.09, 0.09, 0.02]], ['cil', null, [0, T * 0.5, zE - 0.03], [0.09, 0.03, 0.09], [K.PI / 2, 0, 0]]];
    for (let i = 0; i < 4; i++) O2.push(['caja', null, [0, T * 0.66, zP + 0.026], [0.23, 0.025, 0.012], [0, 0, i * K.PI / 4]], ['caja', null, [0, T * 0.5, zE - 0.026], [0.3, 0.035, 0.012], [0, 0, i * K.PI / 4]]);
    /* faldellín de tiras (pteruges): cuero con remate de oro */
    const F = [['caja', CUERO, [0, 0.0, 0], [0.45 * WP, 0.14, 0.39 * P]]];
    for (const [z, g] of [[0.2 * P + 0.01, 1], [-(0.2 * P + 0.01), -1]]) for (const x of [-2, -1, 0, 1, 2]) {
      F.push(['caja', x % 2 ? CUERO : BRONCE, [x * 0.09 * WP, -0.08, z], [0.08 * WP, 0.2, 0.028]]);
      O.push(['caja', null, [x * 0.09 * WP, -0.175, z + g * 0.004], [0.083 * WP, 0.04, 0.032]]);
    }
    for (const s of [1, -1]) { F.push(['caja', BRONCE, [s * 0.235 * WP, -0.06, 0], [0.028, 0.18, 0.22]]); O.push(['caja', null, [s * 0.238 * WP, -0.15, 0], [0.032, 0.035, 0.23]]); }
    K.MF(r.cuerpo, F); K.MF(r.cuerpo, O, mO); K.MF(r.cuerpo, O2, mO2);
    K.MF(r.cuerpo, [['cil', null, [0, T * 0.66, zP + 0.04], [0.035, 0.03, 0.035], [K.PI / 2, 0, 0]], ['cil', null, [0, T * 0.5, zE - 0.04], [0.05, 0.03, 0.05], [K.PI / 2, 0, 0]]], mF);
    /* ALAS doradas: abanico de plumas a la espalda */
    for (const s of [1, -1]) {
      const g = K.fuera(K.G(r.cuerpo, [s * 0.12 * W, T * 0.78, zE - 0.05], [0, s * 0.45, 0])), A1 = [], A2 = [];
      const n = lig ? 4 : 6;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1), a = -s * (0.42 + t * 1.25), l = 0.76 - t * 0.34;
        (i % 2 ? A2 : A1).push(['caja', null, [-Math.sin(a) * (0.1 + l / 2), Math.cos(a) * (0.1 + l / 2), -0.012 * i], [0.12, l, 0.025], [0, 0, a]]);
      }
      K.MF(g, A1, mO); K.MF(g, A2, mO2);
    }
    /* Brazos: hombrera con cara de león y brazalete */
    for (const [b, s] of [[r.bI, 1], [r.bD, -1]]) {
      K.MF(b, [
        ['caja', null, [s * 0.05, 0.02, 0], [0.22, 0.13, 0.27]], ['caja', null, [0, -A + 0.13, 0], [0.165, 0.16, 0.165]],
        ['caja', null, [s * 0.17, 0.02, 0], [0.05, 0.09, 0.12]],                       /* hocico */
      ], mO);
      const M = [['caja', null, [s * 0.05, -0.05, 0], [0.235, 0.03, 0.285]], ['caja', null, [0, -A + 0.05, 0], [0.18, 0.03, 0.18]], ['caja', null, [s * 0.05, 0.1, 0], [0.15, 0.04, 0.19]]];
      if (!lig) for (const z of [0.1, -0.1]) M.push(['cono4', null, [s * 0.1, 0.07, z], [0.05, 0.1, 0.05], [0, 0, -s * 0.3]]);   /* orejas y melena */
      K.MF(b, M, mO2);
      K.MF(b, [['caja', CUERO, [s * 0.162, 0.055, 0.045], [0.012, 0.025, 0.025]], ['caja', CUERO, [s * 0.162, 0.055, -0.045], [0.012, 0.025, 0.025]], ['caja', CUERO, [s * 0.197, 0.03, 0], [0.012, 0.03, 0.05]]]);
    }
    for (const p of [r.pI, r.pD]) {
      K.MF(p, [['caja', null, [0, -L + 0.21, 0.015], [0.185, 0.17, 0.2]]], mO);
      K.MF(p, [['caja', null, [0, -L + 0.125, 0.03], [0.195, 0.03, 0.27]], ['caja', null, [0, -L + 0.29, 0.11], [0.08, 0.08, 0.03], [0, 0, K.PI / 4]]], mO2);
    }
    /* ESCUDO: azul y oro, con un sol y llamas alrededor */
    if (ctx.clase === 'guerrero' || (!ctx.clase && ctx.arma !== 'dagas')) {
      const g = K.fuera(K.G(r.manoI, [0.1, 0.04, 0.04])), q = [0, 0, K.PI / 2]; r.manoI.userData.escudo = true;
      K.MF(g, [['cil', AZUL, [0.012, 0, 0], [0.31, 0.045, 0.225], q], ['caja', CREMA, [0.037, -0.2, 0], [0.012, 0.035, 0.035]]]);
      K.MF(g, [['cil', null, [0, 0, 0], [0.35, 0.04, 0.265], q]], mO);
      const S = [['cil', null, [0.04, 0, 0], [0.085, 0.03, 0.085], q]];
      for (let i = 0; i < 4; i++) S.push(['caja', null, [0.037, 0, 0], [0.012, 0.31, 0.035], [i * K.PI / 4, 0, 0]]);
      K.MF(g, S, mO2);
      const L2 = [['cil', null, [0.052, 0, 0], [0.045, 0.02, 0.045], q]];
      for (let i = 0; i < (lig ? 6 : 10); i++) { const a = i * 2 * K.PI / (lig ? 6 : 10); L2.push(['cono4', null, [0, Math.cos(a) * 0.33, Math.sin(a) * 0.25], [0.025, 0.12, 0.05], [a + 0.35, 0, 0]]); }
      K.MF(g, L2, K.mat(FUEGO, { e: 0.95 }));
    }
  },
};
