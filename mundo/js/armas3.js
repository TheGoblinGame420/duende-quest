// ═══════════════════════════════════════════════════════
// ORIGINS — las 16 armas de clase en low-poly (2-dic-2026)
//
// Sin imports: K es la caja de herramientas de modelos.js (la misma de los trajes).
// Cada funcion devuelve el grupo del arma. Pieza: [geometria, color, posicion, escala, giro].
// Las de filo crecen hacia +z desde la mano (g = h(mano)); las varas, hacia +y (v = largo(mano)).
// Guerrero: acero, hierro y cuero rojo · Mago: madera negra, cristal indigo, hierro
// Picaro: acero ennegrecido y cuero verde · Curandero: marfil, laton y vidrio verde
// ═══════════════════════════════════════════════════════
const ACERO = '#c2cbd6', ACERO2 = '#8e99a8', HIERRO = '#4a505c', ROJO = '#a81c26', MADERA = '#6d4326', NEGRA = '#1d1830', INDIGO = '#6366f1', CLARO = '#a5b4fc';
const NEGRO = '#3a3e48', VERDE = '#1f6b38', MARFIL = '#f0e6cf', LATON = '#d1a03c', VIDRIO = '#34d36a';

export function armaClase(id, r, K) {
  const { G, M, MF, mat, piv, fuera, PI } = K, H = PI / 2;
  const h = (mano, inc = -0.55) => fuera(G(mano, [0, 0, 0.02], [inc, 0, 0]));
  const largo = mano => fuera(G(mano, [0, 0, 0.02], [0.12, 0, 0]));
  const brillo = (g, geo, c, pos, esc, rot, e = 0.9) => { const x = M(g, geo, mat(c, { e }), pos, esc, rot); x.userData.sinFlash = true; return x; };
  const palo = (c, z, l, rad = 0.022) => ['cil', c, [0, 0, z], [rad, l, rad], [H, 0, 0]];
  const A = {
    w101(g = h(r.manoD)) {   // Hachazo Doble
      const P = [palo(MADERA, 0.28, 0.9), palo(ROJO, -0.02, 0.26, 0.029), ['esferaB', ACERO2, [0, 0, -0.18], 0.035], ['caja', HIERRO, [0, 0, 0.66], [0.06, 0.1, 0.13]], ['cono4', ACERO, [0, 0, 0.72], [0.03, 0.16, 0.03], [H, 0, 0]]];
      for (const s of [1, -1]) P.push(['caja', ACERO2, [0, s * 0.1, 0.66], [0.03, 0.12, 0.15]], ['caja', ACERO, [0, s * 0.19, 0.66], [0.024, 0.09, 0.3]], ['caja', '#eef3f8', [0, s * 0.24, 0.66], [0.014, 0.035, 0.36]]);
      MF(g, P); return g;
    },
    w102(g = h(r.manoD)) {   // Espadon de Trono
      MF(g, [palo('#4a2a15', -0.06, 0.3, 0.026), ['esferaB', ACERO2, [0, 0, -0.24], 0.05], ['caja', ACERO2, [0, 0, 0.11], [0.06, 0.36, 0.07]], ['caja', ACERO, [0, 0, 0.66], [0.035, 0.17, 1.05]], ['caja', ACERO2, [0, 0, 0.62], [0.045, 0.05, 0.9]],
        ['cono4', ACERO, [0, 0, 1.17], [0.03, 0.2, 0.12], [H, 0, 0]], ['caja', HIERRO, [0, 0.085, 0.45], [0.04, 0.03, 0.05]], ['caja', HIERRO, [0, -0.085, 0.85], [0.04, 0.03, 0.05]]]);
      return g;
    },
    w103(g = h(r.manoD)) {   // Maza de Puas
      const P = [palo(MADERA, 0.2, 0.7, 0.026), palo(ROJO, 0.02, 0.3, 0.032), ['esferaB', ACERO2, [0, 0, -0.16], 0.045], ['icos', HIERRO, [0, 0, 0.66], 0.16]];
      for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]]) P.push(['cono', ACERO, [x * 0.13, y * 0.13, 0.66], [0.04, 0.12, 0.04], [0, 0, x ? -x * H : y < 0 ? PI : 0]]);
      P.push(['cono', ACERO, [0, 0, 0.79], [0.04, 0.12, 0.04], [H, 0, 0]], ['cono', ACERO, [0, 0.13, 0.78], [0.035, 0.1, 0.035], [0.75, 0, 0]], ['cono', ACERO, [0, -0.13, 0.78], [0.035, 0.1, 0.035], [2.35, 0, 0]]);
      MF(g, P); return g;
    },
    w104(g = h(r.manoD, -0.35)) {   // Justa (lanza)
      MF(g, [palo('#c08a52', 0.3, 1.5, 0.024), palo(ROJO, -0.05, 0.2, 0.03), ['cono', ACERO, [0, 0, -0.5], [0.03, 0.12, 0.03], [-H, 0, 0]], ['caja', ACERO2, [0, 0, 1.04], [0.04, 0.22, 0.04]], ['cono4', ACERO, [0, 0, 1.05], [0.035, 0.38, 0.05], [H, 0, 0]],
        ['caja', '#d4232e', [0, -0.12, 0.9], [0.012, 0.2, 0.13], [0.25, 0, 0]], ['caja', '#b01822', [0, -0.25, 0.86], [0.012, 0.12, 0.08], [0.45, 0, 0]]]);
      return g;
    },
    w201(g = largo(r.manoD)) {   // Baculo de Cristal
      MF(g, [['cil', NEGRA, [0, 0.28, 0], [0.03, 1.35, 0.03]], ['cil', HIERRO, [0, 0.7, 0], [0.04, 0.05, 0.04]], ['cil', HIERRO, [0, 0.95, 0], [0.05, 0.08, 0.05]], ['caja', HIERRO, [0.09, 1.04, 0], [0.025, 0.2, 0.025], [0, 0, -0.35]], ['caja', HIERRO, [-0.09, 1.04, 0], [0.025, 0.2, 0.025], [0, 0, 0.35]]]);
      const p = piv(r, G(g, [0, 1.18, 0])); brillo(p, 'octa', INDIGO, [0, 0, 0], [0.085, 0.2, 0.085]); brillo(p, 'octa', CLARO, [0.11, -0.04, 0], [0.04, 0.1, 0.04], [0, 0, -0.5]); brillo(p, 'octa', CLARO, [-0.11, -0.04, 0], [0.04, 0.1, 0.04], [0, 0, 0.5]);
      r.brillo.push(p); return g;
    },
    w202(g = fuera(G(r.manoD, [0, 0.06, 0.12], [-0.9, 0, 0]))) {   // Grimorio Encadenado
      MF(g, [['caja', NEGRA, [0, 0, 0.1], [0.26, 0.05, 0.34]], ['caja', '#e7d9b4', [0.01, 0.045, 0.1], [0.23, 0.05, 0.31]], ['caja', NEGRA, [0, 0.09, 0.1], [0.26, 0.04, 0.34]], ['caja', HIERRO, [-0.13, 0.045, 0.1], [0.04, 0.14, 0.35]],
        ['caja', ACERO2, [0, 0.115, 0.02], [0.29, 0.02, 0.025], [0, 0.2, 0]], ['caja', ACERO2, [0, 0.115, 0.19], [0.29, 0.02, 0.025], [0, 0.2, 0]], ['caja', LATON, [0.12, 0.05, 0.1], [0.05, 0.1, 0.07]]]);
      const p = piv(r, G(g, [0, 0.14, 0.1])); brillo(p, 'octa', INDIGO, [0, 0, 0], [0.04, 0.04, 0.07]); r.brillo.push(p);
      return g;
    },
    w203(g = h(r.manoD, -0.8)) {   // Varita Runica
      MF(g, [palo(NEGRA, 0.16, 0.56, 0.02), palo('#3730a3', -0.04, 0.18, 0.028), ['esferaB', HIERRO, [0, 0, -0.14], 0.035], palo(HIERRO, 0.4, 0.04, 0.032)]);
      for (const z of [0.14, 0.22, 0.3]) brillo(g, 'caja', CLARO, [0, 0, z], [0.048, 0.018, 0.02]);
      const p = piv(r, G(g, [0, 0, 0.5])); brillo(p, 'octa', INDIGO, [0, 0, 0], [0.045, 0.045, 0.1]); r.brillo.push(p);
      return g;
    },
    w204(g = largo(r.manoD)) {   // Orbe Flotante
      MF(g, [['cil', '#4a3026', [0, 0.12, 0], [0.026, 0.42, 0.026]], ['esferaB', HIERRO, [0, -0.11, 0], 0.04], ['cono', HIERRO, [0, 0.38, 0], [0.07, 0.12, 0.07], [PI, 0, 0]]]);
      const p = piv(r, G(g, [0, 0.68, 0])); MF(p, [['icos', '#2c2f3a', [0, 0, 0], 0.17], ['cil', HIERRO, [0, 0, 0], [0.18, 0.03, 0.18]]]);
      brillo(p, 'caja', '#38bdf8', [0, 0.05, 0.14], [0.1, 0.05, 0.05]); brillo(p, 'caja', '#38bdf8', [0.13, -0.04, 0.03], [0.05, 0.09, 0.08]); brillo(p, 'caja', '#38bdf8', [-0.13, 0.04, 0.03], [0.05, 0.07, 0.08]);
      r.giran.push([p, 1.1]); return g;
    },
    w301(g = h(r.manoD)) {   // Estilete
      MF(g, [palo(VERDE, -0.03, 0.2, 0.026), ['esferaB', MARFIL, [0, 0, -0.16], 0.04], ['caja', NEGRO, [0, 0, 0.09], [0.04, 0.2, 0.035]], ['cono4', NEGRO, [0, 0, 0.1], [0.026, 0.56, 0.045], [H, 0, 0]], ['caja', '#70798a', [0.012, 0, 0.26], [0.012, 0.012, 0.3]]]);
      return g;
    },
    w302() {   // Arco Corto Recurvo (mano izquierda) y flecha en la derecha
      const g = fuera(G(r.manoI, [0, 0, 0.04])), P = [['cil', '#5a3418', [0, 0, 0], [0.028, 0.2, 0.028]]];
      for (const s of [1, -1]) P.push(['caja', '#7c4a24', [0, s * 0.19, -0.02], [0.035, 0.22, 0.04], [-s * 0.25, 0, 0]], ['caja', '#7c4a24', [0, s * 0.36, -0.09], [0.03, 0.18, 0.035], [-s * 0.65, 0, 0]], ['caja', VERDE, [0, s * 0.45, -0.1], [0.028, 0.1, 0.03], [s * 0.6, 0, 0]]);
      P.push(['caja', '#d9d4c4', [0, 0, -0.13], [0.008, 0.86, 0.008]]); MF(g, P);
      const f = h(r.manoD); MF(f, [palo('#b98a55', 0.18, 0.6, 0.009), ['cono', ACERO2, [0, 0, 0.5], [0.02, 0.07, 0.02], [H, 0, 0]], ['caja', VERDE, [0, 0, -0.08], [0.008, 0.06, 0.09]]]);
      return g;
    },
    w303(g = h(r.manoD, -0.7)) {   // Cerbatana
      MF(g, [palo('#8a5426', 0.02, 0.34, 0.03), palo('#2a2a30', 0.34, 0.34, 0.026), palo('#3f3f48', 0.62, 0.28, 0.022), palo(LATON, 0.19, 0.03, 0.036), palo(LATON, 0.51, 0.03, 0.032), ['cono', '#d9b44a', [0, 0, 0.82], [0.045, 0.1, 0.045], [-H, 0, 0]]]);
      return g;
    },
    w304() {   // Dagas Cruzadas
      let g = null;
      for (const m of [r.manoI, r.manoD]) { g = h(m); MF(g, [palo(VERDE, -0.03, 0.18, 0.028), ['cil', NEGRO, [0, 0, -0.14], [0.045, 0.02, 0.045], [H, 0, 0]], ['caja', NEGRO, [0, 0, 0.08], [0.05, 0.16, 0.04]], ['caja', '#4d525e', [0, 0.01, 0.27], [0.025, 0.09, 0.34]], ['cono4', '#4d525e', [0, 0, 0.43], [0.02, 0.14, 0.062], [H, 0, 0]], ['caja', '#8b94a3', [0, -0.04, 0.27], [0.03, 0.014, 0.34]]]); }
      r.dosArmas = true; return g;
    },
    w401(g = largo(r.manoD)) {   // Baculo de la Mano
      MF(g, [['cil', '#b98a66', [0, 0.28, 0], [0.028, 1.3, 0.028]], ['cono', LATON, [0, -0.42, 0], [0.04, 0.14, 0.04], [PI, 0, 0]], ['cono', LATON, [0, 0.95, 0], [0.07, 0.12, 0.07], [PI, 0, 0]], ['caja', '#f0bd95', [0, 1.05, 0], [0.11, 0.07, 0.07]],
        ['caja', '#f0bd95', [0.075, 1.13, 0], [0.03, 0.13, 0.05], [0, 0, -0.25]], ['caja', '#f0bd95', [-0.075, 1.13, 0], [0.03, 0.13, 0.05], [0, 0, 0.25]]]);
      const p = piv(r, G(g, [0, 1.19, 0])); brillo(p, 'icos', '#fff3cf', [0, 0, 0], 0.1, null, 0.8); r.brillo.push(p);
      return g;
    },
    w402(g = largo(r.manoD)) {   // Cetro Bendito
      const P = [['cil', MARFIL, [0, 0.12, 0], [0.03, 0.75, 0.03]], ['cono', LATON, [0, -0.32, 0], [0.04, 0.12, 0.04], [PI, 0, 0]], ['cil', LATON, [0, 0.52, 0], [0.045, 0.1, 0.045]], ['caja', LATON, [0, 0.72, 0], [0.05, 0.36, 0.05]], ['caja', LATON, [0, 0.72, 0], [0.36, 0.05, 0.05]]];
      for (const [x, y, a] of [[1, 1, 1], [-1, 1, -1], [1, -1, -1], [-1, -1, 1]]) P.push(['caja', '#e8b94e', [x * 0.12, 0.72 + y * 0.12, 0], [0.035, 0.15, 0.035], [0, 0, a * 0.78]]);
      MF(g, P); const p = piv(r, G(g, [0, 0.72, 0])); brillo(p, 'octa', '#ffffff', [0, 0, 0], 0.055, null, 0.8); r.brillo.push(p);
      return g;
    },
    w403(g = largo(r.manoD)) {   // Incensario
      MF(g, [['cil', '#7a5226', [0, 0.22, 0], [0.022, 0.85, 0.022]], ['caja', LATON, [0, 0.64, 0.1], [0.03, 0.03, 0.24]]]);
      const p = piv(r, G(g, [0, 0.62, 0.22]));
      MF(p, [['caja', LATON, [0, -0.12, 0], [0.012, 0.24, 0.012]], ['esferaB', LATON, [0, -0.33, 0], 0.1], ['cono', '#e8bd5a', [0, -0.2, 0], [0.075, 0.1, 0.075]], ['cil', '#a87b22', [0, -0.28, 0], [0.105, 0.02, 0.105]], ['cono', LATON, [0, -0.45, 0], [0.06, 0.08, 0.06]]]);
      brillo(p, 'icos', '#bef264', [0, -0.24, 0.06], 0.035); return g;
    },
    w404(g = h(r.manoD, -1.1)) {   // Frasco de Hierbas
      MF(g, [['caja', '#7a3f22', [0, -0.01, 0.12], [0.2, 0.1, 0.16]], ['caja', LATON, [0, 0.045, 0.12], [0.05, 0.02, 0.05]], ['cil', LATON, [0, 0, 0.27], [0.045, 0.03, 0.045], [H, 0, 0]], ['cil', '#b98148', [0, 0, 0.32], [0.04, 0.06, 0.04], [H, 0, 0]], ['cono', '#2f9e44', [0.07, 0.02, 0.28], [0.03, 0.14, 0.015], [0.9, 0, -0.5]]]);
      brillo(g, 'icos', VIDRIO, [0, 0, 0.08], 0.11, null, 0.5); return g;
    },
  };
  return A[id] ? A[id]() : null;
}
