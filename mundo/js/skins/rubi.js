// Traje 3D de la skin «rubi» (Duende Rubí). Guía y contrato: LEEME.md (en esta carpeta).
// Sin imports: todo llega por parámetro. K = caja de herramientas, ctx = datos de este duende.
// Imagen del dueño (2-dic-2026): assets/skins/skin_rubi.png
// Qué se ve en la imagen: casco de cuernos retorcidos con cresta de cristales rojos, hombreras de racimos de rubí,
// armadura roja con filetes de oro, escudo de caballero con un dragón y espada roja en llamas.

const base = { ropa: '#8f1420', mangas: '#5e0d16', pantalon: '#5a0c15', botas: '#3d0910', acento: '#ffc04a', cinto: '#d9941e', hojaNeon: '#ff3b30' };
const OSC = '#4a0a12', ROJO = '#b3162a', ROJO2 = '#d9283c', RUBI = '#ff3048', ROSA = '#ff9aa0', ORO = '#ffc844', CUERNO = '#7c3a1e', CUERNO2 = '#b5693a', FUEGO = '#ff8a2a';

/* Escudo de caballero: caja arriba y rombo abajo. La normal mira a +x. */
function heater(b, c, k = 1) {
  return [['caja', b, [0, 0.1, 0], [0.04, 0.3 * k + 0.02, 0.41]], ['caja', b, [0, -0.055, 0], [0.04, 0.29, 0.29], [Math.PI / 4, 0, 0]],
    ['caja', c, [0.012, 0.1, 0], [0.045, 0.26 * k, 0.355]], ['caja', c, [0.012, -0.045, 0], [0.045, 0.25, 0.25], [Math.PI / 4, 0, 0]]];
}

export default {
  id: 'rubi',
  base,
  escudoClase: false,
  espada: {
    largo: 0.98, ancho: 0.1, guarda: ORO, mango: OSC,
    adorno(g, K, ctx) {
      K.MF(g, [
        ['caja', ORO, [0, 0.1, 0.06], [0.045, 0.1, 0.04], [-0.5, 0, 0]], ['caja', ORO, [0, -0.1, 0.06], [0.045, 0.1, 0.04], [0.5, 0, 0]],
        ['caja', RUBI, [0, 0, 0.075], [0.06, 0.05, 0.05], [K.PI / 4, 0, 0]], ['caja', ORO, [0, 0, -0.16], [0.055, 0.055, 0.055], [K.PI / 4, 0, 0]],
      ]);
      const F = [['cono4', null, [0, 0, 1.06], [0.04, 0.14, 0.05], [K.PI / 2, 0, 0]]];
      for (const z of ctx.ligero ? [0.4, 0.75] : [0.22, 0.42, 0.62, 0.82]) F.push(['cono4', null, [0, 0.04, z], [0.03, 0.16, 0.05], [0.7, 0, 0]], ['cono4', null, [0, -0.04, z + 0.08], [0.03, 0.14, 0.05], [2.4, 0, 0]]);   /* llamas a los dos lados del filo */
      K.MF(g, F, FUEGO, { e: 0.95 });
    },
  },
  cabeza(r, K, ctx) {
    const g = K.fuera(K.G(r.cabeza)), sac = ctx.clase === 'sacerdote';
    const P = [
      ['caja', ROJO, [0, 0.575, 0], [0.61, 0.12, 0.57]], ['caja', OSC, [0, 0.655, -0.02], [0.42, 0.05, 0.42]],
      ['caja', ORO, [0, 0.505, 0.005], [0.63, 0.035, 0.585]],
      ['caja', ROJO, [0, 0.53, 0.305], [0.13, 0.2, 0.035]],                               /* pico del casco en la frente */
      ['caja', ROJO, [0, 0.3, -0.27], [0.55, 0.42, 0.05]], ['caja', OSC, [0, 0.3, -0.298], [0.36, 0.28, 0.02]], ['caja', ORO, [0, 0.085, -0.272], [0.57, 0.04, 0.06]],
      ['caja', ORO, [0, 0.3, -0.302], [0.2, 0.2, 0.02], [0, 0, K.PI / 4]],
    ];
    for (const s of [1, -1]) P.push(
      ['caja', ROJO, [s * 0.295, 0.33, 0.15], [0.035, 0.34, 0.18]], ['caja', ORO, [s * 0.297, 0.16, 0.15], [0.045, 0.035, 0.19]],
      /* cuernos de carnero: fuera, arriba y la punta hacia dentro */
      ['caja', CUERNO, [s * 0.37, 0.6, 0.05], [0.16, 0.15, 0.16]], ['caja', CUERNO2, [s * 0.47, 0.67, 0.05], [0.12, 0.17, 0.135], [0, 0, -s * 0.5]],
      ['caja', CUERNO, [s * 0.51, 0.81, 0.05], [0.1, 0.17, 0.11]], ['caja', CUERNO2, [s * 0.48, 0.94, 0.05], [0.08, 0.14, 0.09], [0, 0, s * 0.45]],
      ['cono4', '#f0c890', [s * 0.455, 0.98, 0.05], [0.05, 0.15, 0.05], [0, 0, s * 0.8]]);
    K.MF(g, P, null, null, null, ctx.H);
    /* cresta de cristales */
    const k = sac ? 0.3 : 1, C = [
      ['cono4', null, [0, 0.64, 0.1], [0.1, 0.34 * k, 0.1], [0.12, K.PI / 4, 0]], ['cono4', null, [0, 0.64, -0.12], [0.1, 0.28 * k, 0.1], [-0.25, K.PI / 4, 0]],
      ['cono4', null, [0.13, 0.63, 0.04], [0.08, 0.24 * k, 0.08], [0, 0, -0.3]], ['cono4', null, [-0.13, 0.63, 0.04], [0.08, 0.24 * k, 0.08], [0, 0, 0.3]],
      ['caja', null, [0, 0.3, -0.312], [0.13, 0.13, 0.03], [0, 0, K.PI / 4]], ['caja', null, [0, 0.58, 0.32], [0.08, 0.08, 0.03], [0, 0, K.PI / 4]],
    ];
    K.MF(g, C, RUBI, { e: 0.55 }, null, ctx.H);
    return 'peluca';
  },
  vestir(r, K, ctx) {
    const { T, A, L } = ctx, W = ctx.cpo.ancho, P = ctx.cpo.panza, WP = W * P, lig = ctx.ligero;
    const zP = 0.2 * P + 0.025, zE = -(0.2 * P + 0.035);
    const B = [
      ['caja', ROJO, [0, T * 0.66, zP], [0.39 * WP, 0.22, 0.055]], ['caja', ROJO2, [0.09 * WP, T * 0.7, zP + 0.02], [0.15 * WP, 0.12, 0.03]], ['caja', ROJO2, [-0.09 * WP, T * 0.7, zP + 0.02], [0.15 * WP, 0.12, 0.03]],
      ['caja', OSC, [0, T * 0.36, zP - 0.004], [0.3 * WP, 0.09, 0.045]],
      ['caja', ORO, [0, T * 0.91, zP - 0.02], [0.41 * WP, 0.035, 0.07]], ['caja', ORO, [0, T * 0.45, zP + 0.004], [0.37 * WP, 0.025, 0.055]],
      ['caja', ROJO, [0, T * 0.56, zE], [0.43 * WP, 0.33, 0.05]], ['caja', ORO, [0, T * 0.92, zE], [0.45 * WP, 0.035, 0.06]], ['caja', ORO, [0, T * 0.19, zE], [0.43 * WP, 0.035, 0.06]],
      ['caja', ORO, [0, T * 0.15, 0], [0.5 * WP, 0.06, 0.42 * P]],
      ['caja', ROJO2, [0, -0.1, zP - 0.03], [0.16, 0.27, 0.03]], ['caja', ORO, [0, -0.24, zP - 0.028], [0.1, 0.035, 0.035]],
      ['caja', ROJO2, [0, -0.1, zE + 0.02], [0.24, 0.26, 0.03]], ['caja', ORO, [0, -0.235, zE + 0.02], [0.25, 0.03, 0.035]],
      /* dragón de oro en la espalda: cuerpo, cabeza y alas */
      ['caja', ORO, [0, T * 0.54, zE - 0.03], [0.04, 0.24, 0.02]], ['caja', ORO, [0, T * 0.8, zE - 0.032], [0.075, 0.06, 0.025], [0, 0, K.PI / 4]],
    ];
    for (const s of [1, -1]) {
      B.push(['caja', ORO, [s * 0.09 * WP, T * 0.68, zE - 0.028], [0.19 * WP, 0.03, 0.018], [0, 0, s * 0.45]], ['caja', ORO, [s * 0.08 * WP, T * 0.52, zE - 0.028], [0.16 * WP, 0.025, 0.018], [0, 0, s * 0.1]], ['caja', ORO, [s * 0.16 * WP, T * 0.62, zE - 0.028], [0.025, 0.16, 0.018]],
        ['caja', ROJO, [s * 0.22 * WP, -0.02, 0], [0.05, 0.2, 0.25]], ['caja', ORO, [s * 0.223 * WP, -0.125, 0], [0.055, 0.03, 0.26]]);
    }
    K.MF(r.cuerpo, B);
    K.MF(r.cuerpo, [['caja', null, [0, T * 0.66, zP + 0.035], [0.08, 0.08, 0.03], [0, 0, K.PI / 4]], ['caja', null, [0, T * 0.15, 0.21 * P + 0.015], [0.07, 0.07, 0.03], [0, 0, K.PI / 4]], ['caja', null, [0, T * 0.36, zE - 0.035], [0.07, 0.07, 0.02], [0, 0, K.PI / 4]]], RUBI, { e: 0.65 });
    for (const [b, s] of [[r.bI, 1], [r.bD, -1]]) {
      K.MF(b, [
        ['caja', ROJO, [s * 0.05, 0.015, 0], [0.22, 0.12, 0.28]], ['caja', ORO, [s * 0.05, -0.055, 0], [0.235, 0.03, 0.295]],
        ['caja', ROJO, [0, -A + 0.13, 0], [0.175, 0.17, 0.175]], ['caja', ORO, [0, -A + 0.05, 0], [0.19, 0.03, 0.19]], ['caja', ORO, [0, -A + 0.215, 0], [0.185, 0.03, 0.185]],
      ]);
      /* racimo de cristales de la hombrera */
      const C = [
        ['cono4', null, [s * 0.05, 0.06, 0], [0.075, 0.25, 0.075], [0, K.PI / 4, -s * 0.2]], ['cono4', null, [s * 0.12, 0.05, 0.06], [0.06, 0.2, 0.06], [0.3, 0, -s * 0.65]],
        ['cono4', null, [s * 0.12, 0.05, -0.06], [0.06, 0.2, 0.06], [-0.3, 0, -s * 0.65]],
      ];
      if (!lig) C.push(['cono4', null, [s * 0.14, 0, 0], [0.05, 0.16, 0.05], [0, 0, -s * 1.2]], ['cono4', null, [s * 0.04, 0.05, -0.1], [0.05, 0.17, 0.05], [-0.5, 0, -s * 0.1]]);
      K.MF(b, C, RUBI, { e: 0.5 });
      if (!lig) K.M(b, 'caja', ROSA, [s * 0.085, -A + 0.13, 0], [0.02, 0.07, 0.07], [K.PI / 4, 0, 0]);
    }
    for (const p of [r.pI, r.pD]) {
      K.MF(p, [['caja', ROJO, [0, -L + 0.21, 0.015], [0.185, 0.16, 0.2]], ['caja', ORO, [0, -L + 0.125, 0.03], [0.195, 0.03, 0.27]], ['caja', ORO, [0, -L + 0.295, 0.02], [0.195, 0.03, 0.21]], ['cono4', ROJO2, [0, -L + 0.29, 0.1], [0.05, 0.12, 0.05], [0.5, 0, 0]]]);
    }
    if (ctx.clase === 'guerrero' || (!ctx.clase && ctx.arma !== 'dagas')) {
      const g = K.fuera(K.G(r.manoI, [0.1, 0.05, 0.04])); r.manoI.userData.escudo = true;
      const E = heater(ORO, ROJO);
      E.push(['caja', ORO, [0.04, 0.03, 0], [0.02, 0.24, 0.04]], ['caja', ORO, [0.042, 0.165, 0.02], [0.025, 0.06, 0.08]]);
      for (const s of [1, -1]) E.push(['caja', ORO, [0.04, 0.1, s * 0.08], [0.018, 0.035, 0.15], [-s * 0.6, 0, 0]], ['caja', ORO, [0.04, 0.02, s * 0.065], [0.018, 0.03, 0.12], [-s * 0.2, 0, 0]]);
      K.MF(g, E);
      K.MF(g, [['caja', null, [0.045, -0.12, 0], [0.03, 0.07, 0.07], [K.PI / 4, 0, 0]], ['caja', null, [0.03, 0.22, 0.17], [0.03, 0.05, 0.05], [K.PI / 4, 0, 0]], ['caja', null, [0.03, 0.22, -0.17], [0.03, 0.05, 0.05], [K.PI / 4, 0, 0]]], RUBI, { e: 0.75 });
    }
  },
};
