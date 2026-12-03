// ═══════════════════════════════════════════════════════
// DUENDE QUEST ONLINE — Bloques de la Suerte
//
// Se mezcla en MmoWorld. Tablas y precios en data.js (BLOQUES). Cuestan
// Fragmentos (solo los sueltan los monstruos) y oro, que desaparece. El azar
// es crypto.getRandomValues en el servidor; el cliente solo dice que bloque abre.
// Tope de BLOQUES_DIA al dia. Sin dinero real, $DUENDE, Stars ni mTON.
// ═══════════════════════════════════════════════════════
import { BLOQUES, BLOQUES_DIA, FRAG, ARMAS, RZ_ARMA, SKINS, MONSTRUOS, hoyUTC, nombreItem } from '../../mmo/js/data.js';

// Entero uniforme en [0, n) sin sesgo (se descartan los valores del final).
export function azarSeguro(n) {
  const b = new Uint32Array(1), tope = Math.floor(0x100000000 / n) * n;
  do crypto.getRandomValues(b); while (b[0] >= tope);
  return b[0] % n;
}
export function tirarBloque(tabla, r = azarSeguro(10000)) {
  for (const f of tabla) { if (r < f[0]) return f; r -= f[0]; }
  return tabla[0];
}

export const Suerte = {
  suerteDia(c) { const d = hoyUTC(); if (!c.sue || c.sue.d !== d) c.sue = { d, n: 0 }; return c.sue; },
  infoSuerte(s) { this.enviar(s, { t: 'suerte', frag: s.c.frag || 0, n: this.suerteDia(s.c).n }); },

  // Al cazar (desde dar): solo quien peleo y con presas de su nivel.
  dropFrag(s, o) {
    const c = s.c;
    if (!o || o.esbirro) return 0;
    const nv = o.nv || (MONSTRUOS[o.k] || {}).nivel || 1;
    if (nv < c.nivel - FRAG.difMax) return 0;
    const n = o.jefe ? FRAG.jefe : azarSeguro(10000) < FRAG.prob * 10000 ? 1 : 0;
    if (n) { c.frag = Math.min(FRAG.max, (c.frag || 0) + n); this.enviar(s, { t: 'frag', n, frag: c.frag }); }
    return n;
  },

  suerte(s, m) {
    const c = s.c;
    if (m.a !== 'abrir') return this.infoSuerte(s);
    if (typeof m.b !== 'string' || !Object.hasOwn(BLOQUES, m.b) || s.muerto || s.trato) return;
    const B = BLOQUES[m.b], d = this.suerteDia(c), ahora = Date.now();
    if (ahora < (s.sueT || 0)) return;
    if (c.nivel < B.nv) return this.no(s, `Ese bloque se abre desde nivel ${B.nv}.`);
    if (d.n >= BLOQUES_DIA) return this.no(s, `Ya abriste ${BLOQUES_DIA} bloques hoy. Vuelve mañana.`);
    if ((c.frag || 0) < B.frag) return this.no(s, `Te faltan ${B.frag - (c.frag || 0)} Fragmentos de la Suerte. Los sueltan los monstruos de tu nivel.`);
    if (c.oro < B.oro) return this.no(s, `Te faltan ${(B.oro - c.oro).toLocaleString('es', { useGrouping: 'always' })} de oro.`);
    s.sueT = ahora + 1200;
    c.frag -= B.frag; c.oro -= B.oro; d.n++;   // se cobra antes de tirar, todo en el mismo turno
    const f = tirarBloque(B.tabla), p = f[1];
    let txt = f[2];
    if (p.oro) c.oro += p.oro;
    else if (p.pw) { const [id, n] = p.pw; const ya = c.pw[id] || 0; c.pw[id] = Math.max(ya, Math.min(99, ya + n)); }
    else if (p.item) txt = nombreItem(this.darItem(s, this.generarItem(c.nivel, p.item)));
    else if (p.arma !== undefined) {
      const id = this.armaDeClase(c, p.arma, true);
      if (id) { c.armas.push(id); txt = ARMAS[id].nombre; }
      else { const v = Math.round(RZ_ARMA[p.arma].precio * 0.1); c.oro += v; txt = `Ya tienes todas las armas de ese tipo: ${v} de oro`; }
    } else if (p.skin) {
      if (!c.skins.includes(p.skin)) { c.skins.push(p.skin); txt = 'Skin ' + SKINS[p.skin].nombre; this.aTodos({ t: 'aviso', m: `🎁 ¡${c.nombre} sacó la skin ${SKINS[p.skin].nombre} de un ${B.nombre}!` }); }
      else { c.oro += 60000; txt = '60.000 de oro (ya tenías la skin)'; }
    }
    this.revisarLogros(s);
    this.enviar(s, { t: 'suerte', abre: m.b, premio: txt, p: f[0], frag: c.frag, n: d.n });
    this.actualizarYo(s);
    this.guardar(s);   // que nadie «reintente» cerrando el juego
  },
};
