// Traje 3D de la skin «esmeralda» (Duende Esmeralda). Guía y contrato: LEEME.md (en esta carpeta).
// Sin imports: todo llega por parámetro. K = caja de herramientas, ctx = datos de este duende.
// Imagen del dueño (2-dic-2026): assets/skins/skin_esmeralda.png
// Qué se ve en la imagen: corona-casco verde y oro con astas de ciervo y gema, hombreras con ojo y púas,
// peto de escamas con filetes de oro, garras, escudo redondo verde con aro de oro y espada ancha de luz verde.
// El verde del traje es azulado y oscuro a propósito: así no se confunde con la piel lima de la mascota.

/* Colores del cuerpo que arma humano(). */
const base = { ropa: '#0c5a3c', mangas: '#0a4735', pantalon: '#0a3b2c', botas: '#0c4a33', acento: '#ffcf4a', cinto: '#d99a1e', hojaNeon: '#3dff8c' };
const OSC = '#083a2a', JADE = '#0f7d55', CLARO = '#25b87e', GEMA = '#2bff9a', ORO = '#ffd04a', GARRA = '#b9f5d0';

export default {
  id: 'esmeralda',
  base,
  escudoClase: false,
  espada: {
    largo: 0.92, ancho: 0.13, guarda: '#f5bb35', mango: '#083a2a',
    adorno(g, K, ctx) {
      K.MF(g, [
        ['caja', ORO, [0, 0.1, 0.1], [0.05, 0.11, 0.045], [0.5, 0, 0]], ['caja', ORO, [0, -0.1, 0.1], [0.05, 0.11, 0.045], [-0.5, 0, 0]],   /* guarda en V */
        ['caja', GEMA, [0, 0, 0.075], [0.06, 0.05, 0.05], [K.PI / 4, 0, 0]],
        ['cono4', ORO, [0, 0, -0.15], [0.04, 0.07, 0.04], [-K.PI / 2, 0, 0]],
      ]);
      const F = [['cono4', null, [0, 0, 1.0], [0.05, 0.14, 0.065], [K.PI / 2, 0, 0]]];   /* punta */
      if (!ctx.ligero) for (const z of [0.28, 0.5, 0.72]) F.push(['cono4', null, [0, 0.05, z], [0.025, 0.12, 0.04], [0.8, 0, 0]], ['cono4', null, [0, -0.05, z + 0.1], [0.025, 0.12, 0.04], [2.3, 0, 0]]);
      K.MF(g, F, '#8dffbd', { e: 0.8 });
    },
  },
  /* CABEZA: corona-casco con astas (cara, orejas y espadas de píxeles libres). Unidades de cabeza: la escala final es H. */
  cabeza(r, K, ctx) {
    const g = K.fuera(K.G(r.cabeza)), lig = ctx.ligero, sac = ctx.clase === 'sacerdote';
    const P = [
      ['caja', JADE, [0, 0.565, 0], [0.6, 0.1, 0.56]],
      ['caja', OSC, [0, 0.635, -0.02], [0.42, 0.06, 0.4]],
      ['caja', ORO, [0, 0.505, 0.005], [0.63, 0.045, 0.58]],            /* aro de la corona */
      ['caja', JADE, [0, 0.29, -0.27], [0.54, 0.4, 0.05]],              /* cubrenuca */
      ['caja', OSC, [0, 0.29, -0.298], [0.34, 0.26, 0.02]],
      ['caja', ORO, [0, 0.085, -0.272], [0.56, 0.04, 0.06]],
      ['caja', ORO, [0, 0.29, -0.302], [0.2, 0.2, 0.02], [0, 0, K.PI / 4]],
    ];
    for (const s of [1, -1]) {
      P.push(['caja', JADE, [s * 0.295, 0.33, 0.15], [0.035, 0.36, 0.17]],          /* carrillera, delante de la oreja */
        ['caja', ORO, [s * 0.297, 0.16, 0.15], [0.045, 0.04, 0.19]],
        ['cono4', ORO, [s * 0.1, 0.52, 0.28], [0.05, 0.14, 0.04], [0, K.PI / 4, -s * 0.15]],   /* puntas de oro de la frente */
        ['cono4', ORO, [s * 0.2, 0.52, 0.27], [0.05, 0.19, 0.04], [0, K.PI / 4, -s * 0.35]]);
      /* astas: salen hacia fuera y se curvan hacia dentro */
      if (!sac) P.push(
        ['caja', CLARO, [s * 0.36, 0.64, 0.02], [0.16, 0.09, 0.1], [0, 0, s * 0.5]],
        ['caja', CLARO, [s * 0.45, 0.76, 0.02], [0.085, 0.18, 0.09], [0, 0, -s * 0.15]],
        ['caja', CLARO, [s * 0.445, 0.93, 0.02], [0.07, 0.18, 0.075], [0, 0, s * 0.25]],
        ['cono4', GARRA, [s * 0.42, 1.0, 0.02], [0.045, 0.17, 0.045], [0, 0, s * 0.75]],
        ['cono4', GARRA, [s * 0.48, 0.74, 0.02], [0.04, 0.17, 0.04], [0, 0, -s * 0.95]],
        ['cono4', GARRA, [s * 0.4, 0.8, 0.02], [0.035, 0.13, 0.035], [0, 0, s * 0.8]]);
    }
    K.MF(g, P, null, null, null, ctx.H);
    const C = [
      ['caja', null, [0, 0.555, 0.295], [0.12, 0.12, 0.05], [0, 0, K.PI / 4]],      /* gema de la frente */
      ['caja', null, [0, 0.29, -0.312], [0.13, 0.13, 0.03], [0, 0, K.PI / 4]],
      ['cono4', null, [0, 0.62, 0.12], [0.07, sac ? 0.07 : 0.25, 0.07], [0, K.PI / 4, 0]],
    ];
    if (!lig && !sac) C.push(['cono4', null, [0, 0.64, -0.1], [0.06, 0.18, 0.06], [-0.25, K.PI / 4, 0]]);
    K.MF(g, C, GEMA, { e: 0.6 }, null, ctx.H);
    return 'peluca';
  },
  vestir(r, K, ctx) {
    const { T, A, L } = ctx, W = ctx.cpo.ancho, P = ctx.cpo.panza, WP = W * P, lig = ctx.ligero;
    const zP = 0.2 * P + 0.025, zE = -(0.2 * P + 0.035);
    const B = [
      ['caja', JADE, [0, T * 0.66, zP], [0.38 * WP, 0.2, 0.05]],                       /* peto */
      ['caja', JADE, [0, T * 0.38, zP - 0.004], [0.28 * WP, 0.09, 0.045]],             /* abdomen */
      ['caja', ORO, [0, T * 0.88, zP - 0.02], [0.4 * WP, 0.04, 0.07]],
      ['caja', ORO, [0, T * 0.49, zP + 0.004], [0.35 * WP, 0.025, 0.05]],
      ['caja', JADE, [0, T * 0.56, zE], [0.42 * WP, 0.32, 0.05]],                      /* espaldar */
      ['caja', ORO, [0, T * 0.91, zE], [0.44 * WP, 0.035, 0.06]], ['caja', ORO, [0, T * 0.2, zE], [0.42 * WP, 0.035, 0.06]],
      ['caja', ORO, [0, T * 0.56, zE - 0.022], [0.21, 0.21, 0.02], [0, 0, K.PI / 4]],
      ['caja', ORO, [0, T * 0.16, 0], [0.5 * WP, 0.06, 0.42 * P]],                     /* cinturón */
      ['caja', JADE, [0, -0.1, zP - 0.03], [0.17, 0.26, 0.03]],                        /* paño delantero */
      ['caja', ORO, [0, -0.235, zP - 0.028], [0.11, 0.035, 0.035]], ['caja', ORO, [0, -0.1, zP - 0.012], [0.03, 0.2, 0.012]],
      ['caja', JADE, [0, -0.07, zE + 0.02], [0.2, 0.2, 0.03]], ['caja', ORO, [0, -0.175, zE + 0.02], [0.21, 0.03, 0.035]],
    ];
    for (const s of [1, -1]) B.push(['caja', JADE, [s * 0.22 * WP, -0.02, 0], [0.05, 0.18, 0.24]], ['caja', ORO, [s * 0.223 * WP, -0.115, 0], [0.055, 0.03, 0.25]]);
    if (!lig) for (const x of [-1, 0, 1]) for (const y of [0.6, 0.72]) B.push(['caja', CLARO, [(x + (y > 0.65 ? 0.5 : 0)) * 0.09 * WP, T * y, zP + 0.024], [0.055, 0.055, 0.015], [0, 0, K.PI / 4]]);   /* escamas */
    K.MF(r.cuerpo, B);
    const G = [
      ['caja', null, [0, T * 0.82, zP + 0.02], [0.075, 0.075, 0.03], [0, 0, K.PI / 4]],
      ['caja', null, [0, T * 0.56, zE - 0.035], [0.13, 0.13, 0.025], [0, 0, K.PI / 4]],
      ['caja', null, [0, T * 0.16, 0.21 * P + 0.015], [0.07, 0.07, 0.03], [0, 0, K.PI / 4]],
    ];
    if (!lig) for (const y of [0.78, 0.3]) G.push(['cono4', null, [0, T * y, zE - 0.01], [0.04, 0.12, 0.04], [-1.2, 0, 0]]);   /* púas del espinazo */
    K.MF(r.cuerpo, G, GEMA, { e: 0.6 });
    for (const [b, s] of [[r.bI, 1], [r.bD, -1]]) {
      const Q = [
        ['caja', JADE, [s * 0.05, 0.02, 0], [0.22, 0.12, 0.27]],                       /* hombrera en dos pisos */
        ['caja', OSC, [s * 0.06, 0.09, 0], [0.16, 0.06, 0.2]],
        ['caja', ORO, [s * 0.05, -0.05, 0], [0.235, 0.03, 0.285]],
        ['caja', JADE, [0, -A + 0.13, 0], [0.17, 0.16, 0.17]], ['caja', ORO, [0, -A + 0.055, 0], [0.185, 0.03, 0.185]], ['caja', ORO, [0, -A + 0.215, 0], [0.18, 0.025, 0.18]],
        ['cono4', CLARO, [s * 0.11, 0.08, 0], [0.05, 0.2, 0.05], [0, 0, -s * 0.55]],
        ['cono4', CLARO, [s * 0.13, 0.04, 0.08], [0.04, 0.15, 0.04], [0.35, 0, -s * 0.95]],
        ['cono4', CLARO, [s * 0.13, 0.04, -0.08], [0.04, 0.15, 0.04], [-0.35, 0, -s * 0.95]],
      ];
      if (!lig) Q.push(['cono4', CLARO, [s * 0.07, -A + 0.13, -0.06], [0.03, 0.11, 0.03], [-0.5, 0, -s * 1.3]]);
      K.MF(b, Q);
      K.MF(b, [['caja', null, [s * 0.05, 0.03, 0.14], [0.06, 0.06, 0.02], [0, 0, K.PI / 4]], ['caja', null, [s * 0.05, 0.03, -0.14], [0.06, 0.06, 0.02], [0, 0, K.PI / 4]]], GEMA, { e: 0.7 });   /* ojos de la hombrera */
    }
    for (const p of [r.pI, r.pD]) {
      const Q = [
        ['caja', JADE, [0, -L + 0.21, 0.015], [0.185, 0.16, 0.2]], ['caja', ORO, [0, -L + 0.125, 0.03], [0.195, 0.03, 0.27]], ['caja', ORO, [0, -L + 0.295, 0.02], [0.195, 0.03, 0.21]],
      ];
      for (const x of [-0.055, 0, 0.055]) Q.push(['cono4', GARRA, [x, -L + 0.035, 0.18], [0.026, 0.1, 0.03], [K.PI / 2 + 0.15, 0, 0]]);   /* garras del pie */
      K.MF(p, Q);
      if (!lig) K.M(p, 'caja', K.mat(GEMA, { e: 0.6 }), [0, -L + 0.295, 0.13], [0.055, 0.055, 0.03], [0, 0, K.PI / 4]);
    }
    /* ESCUDO redondo verde con aro de oro y gema */
    if (ctx.clase === 'guerrero' || (!ctx.clase && ctx.arma !== 'dagas')) {
      const g = K.fuera(K.G(r.manoI, [0.1, 0.05, 0.04])), q = [0, 0, K.PI / 2]; r.manoI.userData.escudo = true;
      const E = [['cil', ORO, [0, 0, 0], [0.31, 0.045, 0.31], q], ['cil', JADE, [0.012, 0, 0], [0.265, 0.045, 0.265], q]];
      for (const s of [1, -1]) E.push(['caja', CLARO, [0.04, 0.02, s * 0.1], [0.02, 0.2, 0.045], [s * 0.5, 0, 0]], ['caja', CLARO, [0.04, -0.1, s * 0.07], [0.02, 0.16, 0.04], [-s * 0.7, 0, 0]]);
      E.push(['caja', ORO, [0.02, 0.29, 0], [0.05, 0.07, 0.07], [K.PI / 4, 0, 0]], ['caja', ORO, [0.02, -0.29, 0], [0.05, 0.07, 0.07], [K.PI / 4, 0, 0]]);
      K.MF(g, E);
      K.MF(g, [['caja', null, [0.045, 0.03, 0], [0.04, 0.12, 0.12], [K.PI / 4, 0, 0]]], GEMA, { e: 0.8 });
    }
  },
};
