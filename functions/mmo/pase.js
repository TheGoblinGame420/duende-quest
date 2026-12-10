// ═══════════════════════════════════════════════════════
// DUENDE QUEST ONLINE — pase de temporada (gratis, mensual)
//
// Se mezcla en MmoWorld (Object.assign al final de world.js).
// c.pase = { mes: 'AAAA-MM', p: puntos, cob: [niveles cobrados de la pista
//   gratis], cobD: [de la Dorada], r: { idReto: progreso }, ro: [retos
//   cumplidos], cz: { d: dia, n: puntos del Cazador hoy } }; al cambiar el mes
// empieza de cero. c.paseMax / c.paseDMax = nivel mas alto cobrado alguna vez
// en cada pista (logros). c.retosTot = retos cumplidos en total.
// Los puntos los dan: tareas.js (cobrarTarea y bonoTareas), mazmorras.js,
// world.js (jefe mundial, entrar cada dia), los retos (aqui) y las partidas
// confirmadas del Duende Cazador (cazador.js → paseCazador).
// Premios 'cz' (monedas y piezas del Cazador) se guardan en 'cz:<uid>'.
// Nada de esto da mTON ni se compra.
// ═══════════════════════════════════════════════════════
import { PASE, paseMes, premioPase, premioPaseD, paseDorado, retosAbiertos, RETOS, MASCOTAS, TINTES, MONSTRUOS, diaJuego } from '../../mmo/js/data.js';

const RETO = Object.fromEntries(RETOS.map(r => [r.id, r]));
const nivelDe = pa => Math.min(PASE.niveles, Math.floor((pa.p || 0) / PASE.porNivel));

// Lo que hace el pase sobre el personaje, sin sesion (sirve tambien con el duende desconectado).
export function paseDeC(c) {
  const mes = paseMes();
  if (!c.pase || c.pase.mes !== mes) {
    // Lo alcanzado y sin cobrar del mes que termina no se pierde: se cobra solo al entrar.
    if (c.pase && c.pase.mes) {
      const nv = nivelDe(c.pase), l = [], ld = [];
      for (let i = 1; i <= nv; i++) if (!(c.pase.cob || []).includes(i)) l.push(i);
      if (paseDorado(c.pase)) for (let i = 1; i <= nv; i++) if (!(c.pase.cobD || []).includes(i)) ld.push(i);
      if (l.length || ld.length) c.pasePend = { mes: c.pase.mes, l, ld };
    }
    c.pase = { mes, p: 0, cob: [], cobD: [], r: {}, ro: [] };
  }
  const pa = c.pase;
  if (!pa.cobD) pa.cobD = [];
  if (!pa.r) pa.r = {};
  if (!pa.ro) pa.ro = [];
  return pa;
}
// Suma puntos (con el empujon a quien va por detras del ritmo). Devuelve [nivel antes, nivel ahora].
export function sumarPaseC(c, n, sinEmpujon) {
  const pa = paseDeC(c), tope = PASE.niveles * PASE.porNivel;
  const antes = nivelDe(pa);
  if (!(n > 0) || pa.p >= tope) return [antes, antes];
  // Quien va por detras del ritmo del mes gana el doble hasta alcanzarlo.
  if (!sinEmpujon && pa.p < +diaJuego().slice(8, 10) * PASE.ritmo) n *= 2;   // dia del mes en Lima
  pa.p = Math.min(tope, pa.p + n);
  return [antes, nivelDe(pa)];
}
// Avanza los retos abiertos de ese tipo. v = cuanto suma (o el valor de la partida si el reto es 'max').
// Devuelve la lista de retos cumplidos ahora (ya con sus puntos sumados).
export function avanzarRetosC(c, tipo, v = 1) {
  if (!(v > 0)) return [];
  const pa = paseDeC(c), hechos = [];
  for (const r of retosAbiertos()) {
    if (r.tipo !== tipo || pa.ro.includes(r.id)) continue;
    const antes = pa.r[r.id] || 0;
    const ahora = r.max ? Math.max(antes, v) : antes + v;
    pa.r[r.id] = Math.min(r.n, ahora);
    if (pa.r[r.id] >= r.n) {
      pa.ro.push(r.id); delete pa.r[r.id];
      c.retosTot = (c.retosTot || 0) + 1;
      sumarPaseC(c, PASE.puntos.reto, true);
      hechos.push(r);
    }
  }
  return hechos;
}
export const infoPaseC = c => { const pa = paseDeC(c); return { mes: pa.mes, p: pa.p, cob: pa.cob, cobD: pa.cobD, r: pa.r, ro: pa.ro, dor: paseDorado(pa) }; };
// Premio sin sesion: lo que va al personaje (oro, poderes, color, mascota, titulo) y lo del Cazador aparte.
// Los objetos (item) necesitan la sesion (bolsa llena, avisos): sin ella no se cobran (lo dice puedeSinSesion).
export function premioSinSesion(pr) { return !pr.item; }

export const Pase = {
  paseDe(c) { return paseDeC(c); },
  infoPase(c) { return infoPaseC(c); },
  // Lo del Cazador va a su cuenta ('cz:<uid>'): monedas de caza o una pieza de la temporada.
  async czDarPremio(uid, pr) {
    if (!pr.czmon && !pr.czitem) return;
    const clave = 'cz:' + uid;
    const r = (await this.state.storage.get(clave)) || { cap: {}, mejor: 0, mejorOla: 0, mejorCombo: 0, partidas: 0, ins: {}, run: null, dia: { d: '', n: 0 }, mon: 0, mdia: { d: '', n: 0 }, inv: [], eq: {} };
    r.inv = r.inv || []; r.eq = r.eq || {};
    if (pr.czmon) r.mon = (r.mon || 0) + pr.czmon;
    if (pr.czitem && !r.inv.includes(pr.czitem)) {
      r.inv.push(pr.czitem);
      const [set, hueco] = pr.czitem.split(':'); r.eq[hueco] = set;   // se pone sola, como al comprar
    }
    await this.state.storage.put(clave, r);
  },
  // Aplica un premio al personaje. Con sesion (s) da tambien objetos; sin ella, solo lo que no los lleva.
  darPremioC(c, pr, s) {
    if (pr.oro) c.oro += pr.oro;
    if (pr.pw) { c.pw = c.pw || {}; for (const k in pr.pw) c.pw[k] = Math.min(99, (c.pw[k] || 0) + pr.pw[k]); }
    if (pr.mascota && MASCOTAS[pr.mascota]) { c.mascotas = c.mascotas || []; if (!c.mascotas.includes(pr.mascota)) c.mascotas.push(pr.mascota); }
    if (pr.tinte && TINTES[pr.tinte]) { c.tintes = c.tintes || []; if (!c.tintes.includes(pr.tinte)) c.tintes.push(pr.tinte); }
    if (pr.item && s) this.darItem(s, this.generarItem(c.nivel, pr.item));
  },
  async darPremioPase(s, n, dorada) {
    const c = s.c, pr = dorada ? premioPaseD(n, c.nivel) : premioPase(n, c.nivel);
    this.darPremioC(c, pr, s);
    if (dorada) c.paseDMax = Math.max(c.paseDMax || 0, n); else c.paseMax = Math.max(c.paseMax || 0, n);
    if (pr.cz) await this.czDarPremio(c.uid, pr).catch(e => console.error('[MMO pase cz]', e));
    return pr;
  },
  async cobrarPasePendiente(s) {
    const c = s.c;
    this.paseDe(c);
    const pp = c.pasePend;
    if (!pp || (!(pp.l || []).length && !(pp.ld || []).length)) return;
    c.pasePend = null;
    for (const n of pp.l || []) await this.darPremioPase(s, n, false);
    for (const n of pp.ld || []) await this.darPremioPase(s, n, true);
    const k = (pp.l || []).length + (pp.ld || []).length;
    s.sucio = true;
    this.revisarLogros(s);
    this.enviar(s, { t: 'toast', ok: true, m: `🎟️ Cobramos por ti ${k} premio${k > 1 ? 's' : ''} del pase de ${pp.mes} que dejaste sin cobrar.` });
    this.actualizarYo(s);
  },
  avisarNivelPase(s, antes, ahora) {
    if (ahora > antes) this.enviar(s, { t: 'toast', ok: true, m: `🎟️ Pase de temporada: nivel ${ahora}.${ahora >= PASE.oroNv && antes < PASE.oroNv ? ' ¡Se abrió la pista Dorada!' : ''} Cobra en ${s.m3 ? 'el botón 🎟' : 'el botón 🎟 o el registro de misiones (L)'}.` });
  },
  puntoPase(s, n) {
    const c = s && s.c;
    if (!c || !(n > 0)) return;
    const [antes, ahora] = sumarPaseC(c, n);
    s.sucio = true;
    this.avisarNivelPase(s, antes, ahora);
    this.enviar(s, { t: 'pase', pase: this.infoPase(c) });
  },
  // Algo que cuenta para los retos de temporada (lo llama progresoTarea y criaturas/cazador).
  progresoReto(s, tipo, o, v) {
    const c = s && s.c;
    if (!c) return;
    if (tipo === 'caza' && o && MONSTRUOS[o.k] && (o.nv || MONSTRUOS[o.k].nivel) < c.nivel - 5) return;   // igual que las tareas: de tu nivel
    const antes = nivelDe(this.paseDe(c));
    const hechos = avanzarRetosC(c, tipo, v || 1);
    if (!hechos.length) {
      // Progreso sin cumplir: se manda como mucho cada 3 s.
      if (retosAbiertos().some(r => r.tipo === tipo)) { s.sucio = true; const t = Date.now(); if (t - (s.retoT || 0) > 3000) { s.retoT = t; this.enviar(s, { t: 'pase', pase: this.infoPase(c) }); } }
      return;
    }
    s.sucio = true;
    for (const r of hechos) this.enviar(s, { t: 'toast', ok: true, imp: 1, m: `🏆 Reto cumplido: «${r.titulo}» (+${PASE.puntos.reto} al pase).` });
    this.avisarNivelPase(s, antes, nivelDe(this.paseDe(c)));
    this.revisarLogros(s);
    this.enviar(s, { t: 'pase', pase: this.infoPase(c) });
  },
  // m = { n, d: 1 si es de la Dorada } o { todo: 1 } para cobrar todo lo que se pueda.
  async cobrarPase(s, m) {
    const c = s.c;
    const pa = this.paseDe(c), nv = nivelDe(pa), dor = paseDorado(pa);
    const lista = [];
    if (m.todo) {
      for (let i = 1; i <= nv; i++) { if (!pa.cob.includes(i)) lista.push([i, false]); if (dor && !pa.cobD.includes(i)) lista.push([i, true]); }
      if (!lista.length) return this.no(s, 'No tienes premios del pase por cobrar.');
    } else {
      const n = m.n | 0, d = !!m.d;
      if (n < 1 || n > PASE.niveles) return;
      if (d && !dor) return this.no(s, `La pista Dorada se abre al nivel ${PASE.oroNv} del pase o con ${PASE.oroRetos} retos cumplidos.`);
      if ((d ? pa.cobD : pa.cob).includes(n)) return this.no(s, 'Ya cobraste ese nivel del pase.');
      if (nv < n) return this.no(s, 'Aún no llegas a ese nivel del pase.');
      lista.push([n, d]);
    }
    // Se marca antes de esperar a la cuenta del Cazador: un segundo clic no cobra dos veces.
    for (const [n, d] of lista) (d ? pa.cobD : pa.cob).push(n);
    const txts = [];
    for (const [n, d] of lista) { const pr = await this.darPremioPase(s, n, d); txts.push(pr.txt); }
    s.sucio = true;
    this.revisarLogros(s);
    this.enviar(s, { t: 'toast', ok: true, m: lista.length === 1 ? `🎟️ Premio del nivel ${lista[0][0]}${lista[0][1] ? ' (Dorada)' : ''}: ${txts[0]}.` : `🎟️ Cobraste ${lista.length} premios del pase.` });
    this.enviar(s, { t: 'pase', pase: this.infoPase(c) });
    this.actualizarYo(s);
    this.guardar(s);
  },
};
