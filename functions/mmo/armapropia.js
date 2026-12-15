// ═══════════════════════════════════════════════════════
// DUENDE QUEST ONLINE — ARMA PROPIA (v486, 15-dic-2026)
//
// Dueño: «que el juego deje construir… tus propias armas… sostenible». Se mezcla en MmoWorld.
// Mensaje { t: 'ap', a }:
//   'forjar', n, f, h, g, m → paga ARMA_PROPIA + el material y guarda el diseño (y lo pone)
//   'poner' | 'quitar'      → lleva el diseño o vuelve al aspecto normal del arma (gratis)
// Es SOLO aspecto: el daño sigue siendo el del arma equipada y su forja. Datos: mmo/js/armapropia.js.
// Nada de dinero real, mTON ni $DUENDE.
// ═══════════════════════════════════════════════════════
import { limpiarNombre } from '../../mmo/js/data.js';
import { FORMAS_AP, COLORES_AP, MATERIALES_AP, ARMA_PROPIA, costoArmaPropia, materialAbierto } from '../../mmo/js/armapropia.js';
import { RE_GROSERIA, groseriaDisfrazada } from './social.js';

export const ArmaPropia = {
  // Lo que viaja en la apariencia (los demás lo ven): [n, f, h, g, m] o undefined.
  apDe(c) {
    const ap = c && c.ap;
    if (!ap || !ap.on || !FORMAS_AP[ap.f]) return undefined;
    return [ap.n || '', ap.f, ap.h | 0, ap.g | 0, MATERIALES_AP[ap.m] ? ap.m : 'acero'];
  },
  armaPropia(s, m) {
    const c = s.c, a = String(m.a || '');
    if (a === 'poner' || a === 'quitar') {
      if (!c.ap || !FORMAS_AP[c.ap.f]) return this.no(s, 'Aún no has forjado tu arma propia.');
      c.ap.on = a === 'poner' ? 1 : 0;
      return this.apCambio(s, a === 'poner' ? '⚔ Llevas ' + (c.ap.n || 'tu arma propia') + '.' : 'Tu arma vuelve a su aspecto normal.');
    }
    if (a !== 'forjar') return;
    if ((c.nivel || 1) < ARMA_PROPIA.nv) return this.no(s, 'El Taller del Herrero se abre en el nivel ' + ARMA_PROPIA.nv + '.');
    const f = String(m.f || ''), F = FORMAS_AP[f];
    if (!F) return this.no(s, 'Esa forma no existe.');
    if ((c.nivel || 1) < F.nv) return this.no(s, F.nombre + ' se desbloquea en el nivel ' + F.nv + '.');
    const h = m.h | 0, g = m.g | 0;
    if (h < 0 || h >= COLORES_AP.length || g < 0 || g >= COLORES_AP.length) return this.no(s, 'Ese color no existe.');
    const mt = String(m.m || 'acero');
    if (!MATERIALES_AP[mt]) return this.no(s, 'Ese material no existe.');
    if (!materialAbierto(mt, c.ley)) return this.no(s, MATERIALES_AP[mt].nombre + ': primero caza esa leyenda (mira el Diario, F7).');
    const pedido = typeof m.n === 'string' ? m.n.slice(0, 40) : '';
    const n = limpiarNombre(pedido);
    if (!n) return this.no(s, 'El nombre del arma debe tener de 3 a 16 letras o números.');
    if (new RegExp(RE_GROSERIA.source, 'i').test(n) || groseriaDisfrazada(n)) return this.no(s, 'Ese nombre tiene palabras no permitidas.');
    const ahora = Date.now();
    if (s.apT && ahora - s.apT < 1500) return;
    s.apT = ahora;
    const k = costoArmaPropia(mt), falta = this.faltaPagar(c, k.oro, k.mat);
    if (falta) return this.no(s, 'Para forjarla te falta: ' + falta + '.');
    this.cobrar(c, k.oro, k.mat);
    c.ap = { n, f, h, g, m: mt, on: 1, v: ((c.ap && c.ap.v) | 0) + 1 };
    return this.apCambio(s, '⚒ ¡Forjaste «' + n + '»! ' + F.nombre + ' de ' + MATERIALES_AP[mt].nombre.toLowerCase() + '.', true);
  },
  apCambio(s, txt, nueva) {
    s.sucio = true;
    this.enviar(s, { t: 'toast', ok: true, m: txt });
    if (nueva) this.enviar(s, { t: 'apOk', ap: this.apDe(s.c) });
    this.aClave(s.k, { t: 'pa', ...this.infoApariencia(s) });
    this.revisarLogros(s, true);
    this.actualizarYo(s);
  },
};
