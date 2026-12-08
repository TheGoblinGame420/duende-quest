// ═══════════════════════════════════════════════════════
// DUENDE QUEST ONLINE — VASIJAS ROMPIBLES DEL 2D (v438, 7-dic-2026)
//
// Se mezcla en MmoWorld (Object.assign). No hay mensaje nuevo del cliente:
// el golpe de siempre (atacar en combate.js) llama a romperVasijas con SU
// caja de golpe, calculada en el servidor. Las vasijas son del mapa (las
// rompe el primero) y vuelven solas a los VASIJA.vuelveMs.
// Premio pequeño: oro según tu nivel (tope el de la zona) y, a veces, una
// poción. Con tope diario (c.vasDia, día de Lima) para que no sea una ruta
// de farmeo: después siguen rompiéndose, pero sin premio.
// Mensajes: { t: 'vas', mapa, l: [[i, msHastaVolver]] } al entrar a un mapa,
// { t: 'vasR', l: [i...], p: idJugador, ms } a todo el mapa al romper, y
// { t: 'vasO', oro, poc, x, y } solo a quien las rompió.
// ═══════════════════════════════════════════════════════
import { MAPAS, SUELO, nodosDe, pesqueroDe } from '../../mmo/js/data.js';
import { vecinosDe, diaLima } from '../../mmo/js/vecinos2d.js';
import { VASIJA, vasijasDe } from '../../mmo/js/vasijas2d.js';

const D = { MAPAS, SUELO, nodosDe, pesqueroDe, vecinosDe };
export const vasijasMapa = id => vasijasDe(id, D);

export const Vasijas = {
  // Estado por mapa: { i: momento en que vuelve a estar entera }.
  vasRotas(k) {
    if (!this.vasEstado) this.vasEstado = {};
    return this.vasEstado[k] || (this.vasEstado[k] = {});
  },

  infoVasijas(s, mapaId) {
    const ahora = Date.now(), l = [];
    if (s.k === mapaId && vasijasMapa(mapaId).length) {
      const r = this.vasRotas(mapaId);
      for (const i in r) if (r[i] > ahora) l.push([+i, r[i] - ahora]); else delete r[i];
    }
    return { t: 'vas', mapa: mapaId, l };
  },

  // Caja del golpe (x0..x1 horizontal, y0..y1 vertical; y crece hacia abajo).
  romperVasijas(s, x0, x1, y0, y1) {
    const k = s.k, lista = vasijasMapa(k);
    if (!lista.length || s.muerto || !s.c) return;
    const ahora = Date.now(), r = this.vasRotas(k), rotas = [];
    for (const v of lista) {
      if (rotas.length >= VASIJA.porGolpe) break;
      if ((r[v.i] || 0) > ahora) continue;
      if (v.x + VASIJA.w < x0 || v.x - VASIJA.w > x1 || v.y < y0 || v.y - VASIJA.h > y1) continue;
      r[v.i] = ahora + VASIJA.vuelveMs;
      rotas.push(v);
    }
    if (!rotas.length) return;
    const c = s.c, hoy = diaLima(ahora);
    if (!c.vasDia || c.vasDia.d !== hoy) c.vasDia = { d: hoy, n: 0 };
    const nvZ = MAPAS[k].nv, nvP = Math.min(Math.round((nvZ[0] + nvZ[1]) / 2), (c.nivel || 1) + 3);
    let oro = 0, poc = 0;
    for (let n = 0; n < rotas.length; n++) {
      if (c.vasDia.n >= VASIJA.dia) break;
      c.vasDia.n++;
      oro += Math.max(1, Math.round(nvP * VASIJA.oro * (0.7 + Math.random() * 0.6)));
      if (Math.random() < VASIJA.pocion) poc++;
    }
    this.aClave(k, { t: 'vasR', l: rotas.map(v => v.i), p: s.id, ms: VASIJA.vuelveMs });
    if (oro || poc) {
      c.oro += oro;
      if (poc) { c.pw = c.pw || {}; c.pw.pocion = Math.min(99, (c.pw.pocion || 0) + poc); }
      s.sucio = true;
      this.actualizarYo(s);
    }
    const v0 = rotas[0];
    this.enviar(s, { t: 'vasO', oro, poc, x: v0.x, y: v0.y, fin: c.vasDia.n >= VASIJA.dia && !c.vasDia.av ? 1 : 0 });
    if (c.vasDia.n >= VASIJA.dia) c.vasDia.av = 1;
  },
};
