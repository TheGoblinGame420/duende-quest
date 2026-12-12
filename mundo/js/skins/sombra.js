// Traje 3D de la skin «sombra» (Duende Sombrío). Guía y contrato: LEEME.md (en esta carpeta).
// Sin imports: todo llega por parámetro. K = caja de herramientas, ctx = datos de este duende.
// Imagen del dueño (2-dic-2026): assets/skins/skin_sombra.png
// Qué se ve en la imagen: armadura gris casi negra llena de púas, casco de púas hacia atrás, brasas rojas
// en los hombros, capa morada rasgada y espada violeta con runas.

const base = { ropa: '#2b2833', mangas: '#1f1c27', pantalon: '#1d1a25', botas: '#15121c', acento: '#8b7fa8', cinto: '#4a4456', hojaNeon: '#c43bff' };
const NEGRO = '#17151d', GRIS = '#35323f', GRIS2 = '#524d60', CLARO = '#7a7489', MORADO = '#4b2391', MORADO2 = '#31165f', BRASA = '#ff3b2e', VIOLETA = '#b66bff';

export default {
  id: 'sombra',
  base,
  escudoClase: false,
  espada: {
    largo: 1.0, ancho: 0.09, guarda: GRIS2, mango: NEGRO,
    adorno(g, K, ctx) {
      K.MF(g, [
        ['cono4', GRIS2, [0, 0.06, 0.07], [0.035, 0.14, 0.04], [0.5, 0, 0]], ['cono4', GRIS2, [0, -0.06, 0.07], [0.035, 0.14, 0.04], [K.PI - 0.5, 0, 0]],
        ['caja', BRASA, [0, 0, 0.075], [0.06, 0.045, 0.045], [K.PI / 4, 0, 0]], ['cono4', GRIS2, [0, 0, -0.15], [0.035, 0.08, 0.035], [-K.PI / 2, 0, 0]],
      ]);
      const R = [];
      for (const z of ctx.ligero ? [0.5] : [0.25, 0.4, 0.55, 0.7, 0.85]) R.push(['caja', '#2a0b45', [0, 0, z], [0.034, 0.035, 0.07], [z * 9, 0, 0]]);   /* runas oscuras en la hoja */
      K.MF(g, R);
      K.M(g, 'cono4', K.mat('#c43bff', { e: 0.9 }), [0, 0, 1.08], [0.03, 0.13, 0.045], [K.PI / 2, 0, 0]);
    },
  },
  cabeza(r, K, ctx) {
    const g = K.fuera(K.G(r.cabeza)), sac = ctx.clase === 'sacerdote', k = sac ? 0.35 : 1;
    const P = [
      ['caja', GRIS, [0, 0.575, 0], [0.61, 0.12, 0.57]], ['caja', NEGRO, [0, 0.655, -0.02], [0.44, 0.05, 0.42]], ['caja', GRIS2, [0, 0.505, 0.005], [0.63, 0.035, 0.585]],
      ['caja', GRIS2, [0, 0.52, 0.305], [0.09, 0.17, 0.035]],
      ['caja', GRIS, [0, 0.3, -0.27], [0.55, 0.42, 0.05]], ['caja', NEGRO, [0, 0.3, -0.298], [0.36, 0.3, 0.02]], ['caja', GRIS2, [0, 0.085, -0.272], [0.57, 0.04, 0.06]],
      /* cresta de púas hacia atrás */
      ['cono4', CLARO, [0, 0.64, 0.17], [0.07, 0.24 * k, 0.07], [-0.35, 0, 0]], ['cono4', GRIS2, [0, 0.64, 0.02], [0.08, 0.32 * k, 0.08], [-0.5, 0, 0]], ['cono4', GRIS2, [0, 0.62, -0.14], [0.08, 0.3 * k, 0.08], [-0.8, 0, 0]],
    ];
    for (const s of [1, -1]) P.push(
      ['caja', GRIS, [s * 0.295, 0.33, 0.15], [0.035, 0.36, 0.18]], ['caja', GRIS2, [s * 0.298, 0.19, 0.19], [0.045, 0.1, 0.12]],
      ['cono4', GRIS2, [s * 0.16, 0.62, 0.1], [0.065, 0.27 * k, 0.065], [-0.4, 0, -s * 0.35]], ['cono4', GRIS, [s * 0.2, 0.6, -0.08], [0.065, 0.28 * k, 0.065], [-0.7, 0, -s * 0.55]],
      ['cono4', CLARO, [s * 0.3, 0.57, 0.12], [0.05, 0.2, 0.05], [-0.4, 0, -s * 0.95]], ['cono4', GRIS2, [s * 0.16, 0.28, -0.28], [0.05, 0.14, 0.05], [-1.3, 0, 0]]);
    K.MF(g, P, null, null, null, ctx.H);
    K.MF(g, [['caja', null, [0, 0.56, 0.325], [0.06, 0.06, 0.02], [0, 0, K.PI / 4]], ['caja', null, [0.09, 0.35, -0.311], [0.11, 0.035, 0.015], [0, 0, 0.35]], ['caja', null, [-0.09, 0.35, -0.311], [0.11, 0.035, 0.015], [0, 0, -0.35]]], BRASA, { e: 0.95 }, null, ctx.H);   /* brasa de la frente y ojos en la nuca */
    return 'peluca';
  },
  vestir(r, K, ctx) {
    const { T, A, L } = ctx, W = ctx.cpo.ancho, P = ctx.cpo.panza, WP = W * P, lig = ctx.ligero;
    const zP = 0.2 * P + 0.025, zE = -(0.2 * P + 0.05);
    const B = [
      ['caja', GRIS, [0, T * 0.68, zP], [0.39 * WP, 0.2, 0.055]], ['caja', GRIS2, [0, T * 0.84, zP - 0.002], [0.36 * WP, 0.05, 0.06]], ['caja', GRIS2, [0, T * 0.5, zP + 0.004], [0.3 * WP, 0.03, 0.055]],
      ['caja', NEGRO, [0, T * 0.37, zP - 0.004], [0.28 * WP, 0.06, 0.045]], ['caja', GRIS, [0, T * 0.25, zP - 0.004], [0.26 * WP, 0.05, 0.05]],
      ['caja', GRIS2, [0, T * 0.13, 0], [0.49 * WP, 0.05, 0.42 * P]], ['caja', GRIS, [0, T * 0.93, 0], [0.36 * W, 0.07, 0.32]],
      ['caja', GRIS, [0, -0.08, zP - 0.03], [0.15, 0.2, 0.03]], ['cono4', GRIS2, [0, -0.17, zP - 0.03], [0.07, 0.11, 0.025], [K.PI, 0, 0]],
    ];
    for (const s of [1, -1]) B.push(['caja', GRIS, [s * 0.22 * WP, -0.02, 0], [0.05, 0.19, 0.25]], ['cono4', GRIS2, [s * 0.23 * WP, -0.02, 0.05], [0.04, 0.13, 0.04], [0, 0, -s * 1.9]], ['cono4', GRIS2, [s * 0.23 * WP, 0.03, -0.05], [0.04, 0.13, 0.04], [0, 0, -s * 1.7]]);
    if (!lig) for (const s of [1, -1]) B.push(['cono4', CLARO, [s * 0.11 * WP, T * 0.72, zP + 0.02], [0.035, 0.09, 0.035], [1.35, 0, 0]]);
    K.MF(r.cuerpo, B);
    K.MF(r.cuerpo, [['caja', null, [0, T * 0.66, zP + 0.028], [0.06, 0.1, 0.02], [0, 0, K.PI / 4]], ['caja', null, [0.07 * WP, T * 0.59, zP + 0.028], [0.1, 0.018, 0.015], [0, 0, 0.6]], ['caja', null, [-0.07 * WP, T * 0.59, zP + 0.028], [0.1, 0.018, 0.015], [0, 0, -0.6]]], BRASA, { e: 0.9 });
    /* CAPA morada rasgada: tiras de largo distinto */
    const c = K.colgar(r, K.fuera(K.G(r.cuerpo, [0, T * 0.9, zE], [0.16, 0, 0]))), an = 0.54 * W, alto = T * 0.8 + L * 0.5;
    const C = [['caja', MORADO, [0, -alto * 0.3, 0], [an, alto * 0.6, 0.03]], ['caja', GRIS, [0, -0.01, 0], [an + 0.04, 0.06, 0.06]]];
    [0.86, 1.08, 0.78, 1.14, 0.9].forEach((k, i) => {
      const x = (i - 2) * an / 5, l = alto * (k - 0.58);
      C.push(['caja', i % 2 ? MORADO : MORADO2, [x, -alto * 0.58 - l / 2, -0.002 * (i % 2)], [an / 5 + 0.004, l, 0.028]], ['cono4', i % 2 ? MORADO : MORADO2, [x, -alto * k, 0], [an / 9, 0.1, 0.02], [K.PI, 0, 0]]);
    });
    if (!lig) for (const x of [-0.3, 0.02, 0.28]) C.push(['caja', MORADO2, [x * an, -alto * 0.32, -0.012], [0.03, alto * 0.5, 0.02]]);   /* pliegues */
    K.MF(c, C);
    K.MF(c, [['caja', null, [0, -alto * 0.26, -0.024], [0.11, 0.11, 0.015], [0, 0, K.PI / 4]], ['caja', null, [0.1, -alto * 0.2, -0.022], [0.15, 0.022, 0.012], [0, 0, 0.5]], ['caja', null, [-0.1, -alto * 0.2, -0.022], [0.15, 0.022, 0.012], [0, 0, -0.5]]], VIOLETA, { e: 0.8 });   /* emblema: rombo con cuernos */
    for (const [b, s] of [[r.bI, 1], [r.bD, -1]]) {
      K.MF(b, [
        ['caja', GRIS, [s * 0.05, 0.02, 0], [0.23, 0.13, 0.28]], ['caja', GRIS2, [s * 0.05, -0.05, 0], [0.24, 0.03, 0.29]], ['caja', NEGRO, [s * 0.05, 0.1, 0], [0.16, 0.04, 0.2]],
        ['cono4', CLARO, [s * 0.08, 0.08, 0], [0.055, 0.28, 0.055], [0, 0, -s * 0.35]], ['cono4', GRIS2, [s * 0.14, 0.06, 0.08], [0.05, 0.21, 0.05], [0.3, 0, -s * 0.8]], ['cono4', GRIS2, [s * 0.14, 0.06, -0.08], [0.05, 0.21, 0.05], [-0.3, 0, -s * 0.8]],
        ['caja', GRIS, [0, -A + 0.13, 0], [0.165, 0.17, 0.165]], ['caja', GRIS2, [0, -A + 0.05, 0], [0.18, 0.03, 0.18]], ['cono4', GRIS2, [s * 0.07, -A + 0.15, 0], [0.04, 0.13, 0.04], [0, 0, -s * 1.1]],
      ]);
      K.MF(b, [['caja', null, [s * 0.06, 0.03, 0.143], [0.1, 0.03, 0.012], [0, 0, 0.5]], ['caja', null, [s * 0.06, 0.03, -0.143], [0.1, 0.03, 0.012], [0, 0, 0.5]], ['caja', null, [s * 0.168, 0.03, 0], [0.012, 0.03, 0.12], [0.4, 0, 0]]], BRASA, { e: 0.95 });   /* grietas de brasa */
    }
    for (const p of [r.pI, r.pD]) K.MF(p, [['caja', GRIS, [0, -L + 0.21, 0.015], [0.185, 0.17, 0.2]], ['caja', GRIS2, [0, -L + 0.125, 0.03], [0.195, 0.03, 0.27]], ['cono4', CLARO, [0, -L + 0.28, 0.09], [0.05, 0.15, 0.05], [0.7, 0, 0]], ['cono4', GRIS2, [0, -L + 0.05, 0.17], [0.07, 0.11, 0.04], [K.PI / 2, 0, 0]]]);
    /* ESCUDO (solo guerrero: en la imagen no lleva): rombo de púas con brasa */
    if (ctx.clase === 'guerrero') {
      const g = K.fuera(K.G(r.manoI, [0.1, 0.05, 0.04])); r.manoI.userData.escudo = true;
      const E = [['caja', GRIS2, [0, 0, 0], [0.04, 0.36, 0.36], [K.PI / 4, 0, 0]], ['caja', NEGRO, [0.012, 0, 0], [0.045, 0.29, 0.29], [K.PI / 4, 0, 0]]];
      for (const a of [0, 1, 2, 3]) E.push(['cono4', CLARO, [0, Math.cos(a * K.PI / 2) * 0.22, Math.sin(a * K.PI / 2) * 0.22], [0.035, 0.14, 0.05], [a * K.PI / 2, 0, 0]]);
      K.MF(g, E);
      K.MF(g, [['caja', null, [0.04, 0.02, 0.06], [0.02, 0.035, 0.11], [-0.4, 0, 0]], ['caja', null, [0.04, 0.02, -0.06], [0.02, 0.035, 0.11], [0.4, 0, 0]], ['caja', null, [0.04, -0.08, 0], [0.02, 0.07, 0.03]]], BRASA, { e: 0.95 });
    }
  },
};
