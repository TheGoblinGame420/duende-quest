// Traje 3D de la skin «cosmico» (Duende Cósmico). Guía y contrato: LEEME.md (en esta carpeta).
// Sin imports: todo llega por parámetro. K = caja de herramientas, ctx = datos de este duende.
// Imagen del dueño (2-dic-2026): assets/skins/skin_cosmico.png
// Qué se ve en la imagen: casco azul violeta con muchos cuernos hacia atrás y una estrella flotando encima,
// hombreras de cristales, armadura azul noche con filos celestes, escudo con una galaxia y espada de cristal celeste.

const base = { ropa: '#26308f', mangas: '#1b1f5e', pantalon: '#1a1d5a', botas: '#232a7a', acento: '#6fd3ff', cinto: '#3f55c9', hojaNeon: '#63dcff' };
const NOCHE = '#12143f', PLACA = '#2c3aa6', PLACA2 = '#4a63dd', VIOL = '#6a35c9', CEL = '#58cfff', HIELO = '#d8f6ff', LILA = '#b07bff';

/* Espiral de galaxia plana en el plano (u, v): dos brazos de cajas. f(u, v, giro) arma cada pieza. */
function galaxia(f, R, n) {
  const P = [];
  for (const b of [0, Math.PI]) for (let i = 1; i <= n; i++) {
    const a = b + i * 0.62, d = R * i / n;
    P.push(f(Math.cos(a) * d, Math.sin(a) * d, a + Math.PI / 2, 1.25 - i / n * 0.6));
  }
  return P;
}

export default {
  id: 'cosmico',
  base,
  escudoClase: false,
  espada: {
    largo: 0.98, ancho: 0.085, guarda: PLACA2, mango: NOCHE,
    adorno(g, K, ctx) {
      K.MF(g, [['cono4', PLACA2, [0, 0.05, 0.06], [0.04, 0.15, 0.045], [0.7, 0, 0]], ['cono4', PLACA2, [0, -0.05, 0.06], [0.04, 0.15, 0.045], [K.PI - 0.7, 0, 0]], ['caja', VIOL, [0, 0, -0.16], [0.055, 0.055, 0.055], [K.PI / 4, 0, 0]]]);
      const C = [['cono4', null, [0, 0, 1.05], [0.035, 0.17, 0.05], [K.PI / 2, 0, 0]], ['caja', null, [0, 0, 0.08], [0.06, 0.05, 0.05], [K.PI / 4, 0, 0]]];
      for (const z of ctx.ligero ? [0.75] : [0.3, 0.55, 0.8]) C.push(['cono4', null, [0, 0.03, z], [0.03, 0.17, 0.045], [0.75, 0, 0]], ['cono4', null, [0, -0.03, z], [0.03, 0.17, 0.045], [K.PI - 0.75, 0, 0]]);   /* ramas de cristal */
      K.MF(g, C, HIELO, { e: 0.75 });
    },
  },
  cabeza(r, K, ctx) {
    const g = K.fuera(K.G(r.cabeza)), lig = ctx.ligero, sac = ctx.clase === 'sacerdote', k = sac ? 0.35 : 1;
    const P = [
      ['caja', PLACA, [0, 0.575, 0], [0.61, 0.12, 0.57]], ['caja', PLACA2, [0, 0.655, -0.01], [0.42, 0.05, 0.42]],
      ['caja', PLACA, [0, 0.3, -0.27], [0.55, 0.42, 0.05]], ['caja', NOCHE, [0, 0.31, -0.298], [0.38, 0.32, 0.02]], ['caja', PLACA2, [0, 0.54, 0.305], [0.11, 0.18, 0.035]],
      ['cono4', PLACA2, [0, 0.65, -0.14], [0.08, 0.28 * k, 0.08], [-0.75, 0, 0]],
    ];
    for (const s of [1, -1]) P.push(
      ['caja', PLACA, [s * 0.295, 0.33, 0.15], [0.035, 0.36, 0.18]],
      /* cuernos grandes en tres tramos, hacia fuera y atrás */
      ['caja', VIOL, [s * 0.34, 0.62, 0.02], [0.13, 0.12, 0.12]], ['caja', PLACA2, [s * 0.42, 0.71, -0.01], [0.1, 0.15, 0.1], [0, 0, -s * 0.35]], ['cono4', HIELO, [s * 0.44, 0.77, -0.02], [0.06, 0.24, 0.06], [-0.15, 0, s * 0.2]],
      /* cuernos menores */
      ['cono4', PLACA2, [s * 0.17, 0.64, 0.12], [0.06, 0.22 * k, 0.06], [-0.3, 0, -s * 0.3]], ['cono4', VIOL, [s * 0.19, 0.63, -0.1], [0.065, 0.27 * k, 0.065], [-0.7, 0, -s * 0.4]],
      ['cono4', PLACA2, [s * 0.3, 0.5, -0.16], [0.05, 0.18, 0.05], [-0.9, 0, -s * 0.9]]);
    K.MF(g, P, null, null, null, ctx.H);
    const N = [['caja', null, [0, 0.505, 0.003], [0.63, 0.03, 0.585]], ['caja', null, [0, 0.085, -0.272], [0.57, 0.035, 0.06]], ['caja', null, [0.298, 0.16, 0.15], [0.042, 0.03, 0.19]], ['caja', null, [-0.298, 0.16, 0.15], [0.042, 0.03, 0.19]]];
    K.MF(g, N, CEL, { e: 0.7 }, null, ctx.H);
    /* estrella en la nuca y en la frente */
    K.MF(g, [['caja', null, [0, 0.31, -0.312], [0.1, 0.1, 0.02], [0, 0, K.PI / 4]], ['caja', null, [0, 0.31, -0.31], [0.03, 0.28, 0.015]], ['caja', null, [0, 0.31, -0.31], [0.28, 0.03, 0.015]], ['caja', null, [0, 0.57, 0.325], [0.07, 0.07, 0.02], [0, 0, K.PI / 4]]], HIELO, { e: 0.9 }, null, ctx.H);
    /* estrella que flota y gira sobre el casco (calidad normal; el sacerdote lleva ahí su halo) */
    if (!lig && !sac) {
      const o = K.piv(r, K.fuera(K.G(r.cabeza, [0, 1.02 * ctx.H, 0])));
      K.MF(o, [['icos', null, [0, 0, 0], 0.055], ['cono4', null, [0, 0.03, 0], [0.04, 0.12, 0.04]], ['cono4', null, [0, -0.03, 0], [0.04, 0.12, 0.04], [K.PI, 0, 0]],
        ['cono4', null, [0.03, 0, 0], [0.04, 0.12, 0.04], [0, 0, -K.PI / 2]], ['cono4', null, [-0.03, 0, 0], [0.04, 0.12, 0.04], [0, 0, K.PI / 2]], ['cono4', null, [0, 0, 0.03], [0.04, 0.12, 0.04], [K.PI / 2, 0, 0]], ['cono4', null, [0, 0, -0.03], [0.04, 0.12, 0.04], [-K.PI / 2, 0, 0]]], HIELO, { e: 1 }, null, ctx.H);
      r.giran.push([o, 1.3]);
    }
    return 'peluca';
  },
  vestir(r, K, ctx) {
    const { T, A, L } = ctx, W = ctx.cpo.ancho, P = ctx.cpo.panza, WP = W * P, lig = ctx.ligero;
    const zP = 0.2 * P + 0.025, zE = -(0.2 * P + 0.04);
    const B = [
      ['caja', PLACA, [0, T * 0.66, zP], [0.39 * WP, 0.22, 0.055]], ['caja', PLACA2, [0, T * 0.84, zP + 0.003], [0.33 * WP, 0.06, 0.055]], ['caja', NOCHE, [0, T * 0.37, zP - 0.004], [0.3 * WP, 0.08, 0.045]],
      ['caja', PLACA, [0, T * 0.54, zE], [0.46 * WP, 0.38, 0.05]], ['caja', NOCHE, [0, T * 0.54, zE - 0.022], [0.39 * WP, 0.32, 0.02]],
      ['caja', PLACA, [0, -0.1, zP - 0.03], [0.16, 0.26, 0.03]], ['caja', PLACA, [0, -0.1, zE + 0.02], [0.26, 0.24, 0.03]],
    ];
    const N = [
      ['caja', null, [0, T * 0.47, zP + 0.004], [0.37 * WP, 0.022, 0.055]], ['caja', null, [0, T * 0.95, 0], [0.33 * W, 0.045, 0.3]], ['caja', null, [0, -0.235, zP - 0.028], [0.165, 0.028, 0.034]], ['caja', null, [0, -0.225, zE + 0.02], [0.265, 0.028, 0.034]],
      ['caja', null, [0, T * 0.97, zE - 0.002], [0.47 * WP, 0.025, 0.056]], ['caja', null, [0, T * 0.12, zE - 0.002], [0.47 * WP, 0.025, 0.056]],
    ];
    for (const s of [1, -1]) { B.push(['caja', PLACA, [s * 0.22 * WP, -0.02, 0], [0.05, 0.2, 0.25]]); N.push(['caja', null, [s * 0.222 * WP, -0.125, 0], [0.055, 0.028, 0.26]]); }
    K.MF(r.cuerpo, B); K.MF(r.cuerpo, N, CEL, { e: 0.7 });
    /* galaxia en la espalda: es lo que más se ve en el juego */
    K.MF(r.cuerpo, galaxia((u, v, a, e) => ['caja', null, [u * W, T * 0.54 + v, zE - 0.036], [0.085 * e, 0.042 * e, 0.012], [0, 0, a]], 0.145, lig ? 4 : 6), LILA, { e: 0.85 });
    const E = [['caja', null, [0, T * 0.54, zE - 0.04], [0.07, 0.07, 0.02], [0, 0, K.PI / 4]], ['caja', null, [0, T * 0.68, zP + 0.034], [0.07, 0.07, 0.025], [0, 0, K.PI / 4]], ['caja', null, [0, T * 0.68, zP + 0.03], [0.02, 0.18, 0.012]], ['caja', null, [0, T * 0.68, zP + 0.03], [0.18, 0.02, 0.012]]];
    if (!lig) for (const [x, y] of [[0.14, 0.82], [-0.15, 0.3], [0.15, 0.32], [-0.12, 0.8]]) E.push(['caja', null, [x * WP, T * y, zE - 0.034], [0.025, 0.025, 0.012], [0, 0, K.PI / 4]]);
    K.MF(r.cuerpo, E, HIELO, { e: 0.95 });
    for (const [b, s] of [[r.bI, 1], [r.bD, -1]]) {
      K.MF(b, [['caja', PLACA, [s * 0.05, 0.02, 0], [0.22, 0.12, 0.27]], ['caja', VIOL, [s * 0.05, 0.09, 0], [0.15, 0.04, 0.19]], ['caja', PLACA, [0, -A + 0.13, 0], [0.17, 0.17, 0.17]]]);
      K.MF(b, [['caja', null, [s * 0.05, -0.05, 0], [0.232, 0.028, 0.282]], ['caja', null, [0, -A + 0.05, 0], [0.182, 0.028, 0.182]], ['caja', null, [0, -A + 0.212, 0], [0.18, 0.02, 0.18]]], CEL, { e: 0.7 });
      const C = [['cono4', null, [s * 0.07, 0.08, 0], [0.065, 0.25, 0.065], [0, K.PI / 4, -s * 0.3]], ['cono4', null, [s * 0.13, 0.05, 0.07], [0.05, 0.19, 0.05], [0.3, 0, -s * 0.8]], ['cono4', null, [s * 0.13, 0.05, -0.07], [0.05, 0.19, 0.05], [-0.3, 0, -s * 0.8]]];
      if (!lig) C.push(['cono4', null, [s * 0.07, -A + 0.15, 0], [0.04, 0.14, 0.04], [0, 0, -s * 0.9]]);
      K.MF(b, C, '#8fb4ff', { e: 0.45 });
    }
    for (const p of [r.pI, r.pD]) {
      K.MF(p, [['caja', PLACA, [0, -L + 0.21, 0.015], [0.185, 0.17, 0.2]], ['cono4', PLACA2, [0, -L + 0.28, 0.09], [0.05, 0.13, 0.05], [0.6, 0, 0]]]);
      K.M(p, 'caja', K.mat(CEL, { e: 0.7 }), [0, -L + 0.125, 0.03], [0.195, 0.028, 0.27]);
    }
    /* ESCUDO de caballero con galaxia */
    if (ctx.clase === 'guerrero' || (!ctx.clase && ctx.arma !== 'dagas')) {
      const g = K.fuera(K.G(r.manoI, [0.1, 0.05, 0.04])); r.manoI.userData.escudo = true;
      K.MF(g, [['caja', PLACA2, [0, 0.1, 0], [0.04, 0.32, 0.41]], ['caja', PLACA2, [0, -0.055, 0], [0.04, 0.29, 0.29], [K.PI / 4, 0, 0]], ['caja', NOCHE, [0.012, 0.1, 0], [0.045, 0.26, 0.345]], ['caja', NOCHE, [0.012, -0.045, 0], [0.045, 0.244, 0.244], [K.PI / 4, 0, 0]]]);
      K.MF(g, galaxia((u, v, a, e) => ['caja', null, [0.04, 0.04 + v, -u], [0.012, 0.042 * e, 0.085 * e], [a, 0, 0]], 0.14, lig ? 4 : 6), LILA, { e: 0.9 });
      K.MF(g, [['caja', null, [0.045, 0.04, 0], [0.02, 0.07, 0.07], [K.PI / 4, 0, 0]], ['caja', null, [0.04, 0.04, 0], [0.012, 0.018, 0.22]], ['caja', null, [0.04, 0.04, 0], [0.012, 0.22, 0.018]], ['caja', null, [0.02, 0.265, 0], [0.04, 0.07, 0.07], [K.PI / 4, 0, 0]]], HIELO, { e: 1 });
    }
  },
};
