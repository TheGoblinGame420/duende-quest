// ═══════════════════════════════════════════════════════
// DUENDE QUEST — v513: DURABILIDAD del equipo y las armas (se mezcla en MmoWorld).
//
// Reglas y números en mmo/js/data.js (DUR, durMax, durArma...). Solo se gasta en ORIGINS (3D):
//   · el arma, 1 punto por monstruo vencido (gastarArma, desde dar);
//   · una pieza puesta al azar, a veces al recibir un golpe (gastarPieza, desde herir);
//   · al caer (no en PvP), todo pierde DUR.muerte de su máximo (gastarMuerte, desde morir).
// A 0 nada se pierde: queda rota hasta repararla ({ t: 'durRep', a: 'todo' | 'uno', s }).
// Reparar en tu base cuesta oro + mineral; en el pueblo, el doble de oro y sin mineral; en otro sitio, no se puede.
// ═══════════════════════════════════════════════════════
import { DUR, durMax, durDe, durArma, durMaxArma, oroRepItem, oroRepArma, nombreItem, ARMAS } from '../../mmo/js/data.js';
import { zonaEn } from '../../mmo/js/mundo3d.js';

const nomArma = id => (ARMAS[id] || {}).nombre || 'tu arma';

export const Durabilidad = {
  // Aviso al cruzar el 20 % y al romperse (una vez cada cosa).
  avisoDur(s, nombre, antes, ahora, max) {
    if (ahora <= 0 && antes > 0) this.enviar(s, { t: 'aviso', m: `🔨 ¡${nombre} se rompió! Ya no rinde: repárala en tu base (oro y mineral) o en el pueblo (el doble de oro). Inventario → Equipo → Reparar.` });
    else if (antes > max * DUR.aviso && ahora <= max * DUR.aviso) this.enviar(s, { t: 'toast', m: `🔨 ${nombre} está muy gastada (${ahora}/${max}). Repárala pronto.` });
  },
  gastarArma(s, n = 1) {
    const c = s.c; if (!c || !s.m3) return;
    const id = c.arma || 'katana', max = durMaxArma(id, (c.forja || {})[id]), antes = durArma(c);
    if (antes <= 0) return;
    const ahora = Math.max(0, antes - n);
    c.armaD = { ...(c.armaD || {}), [id]: ahora }; s.sucio = true;
    this.avisoDur(s, nomArma(id), antes, ahora, max);
    if (ahora <= 0) this.actualizarYo(s);
  },
  gastarPieza(s) {
    const c = s.c; if (!c || !s.m3 || !c.eq || Math.random() >= DUR.golpeProb) return;
    const l = Object.keys(c.eq).filter(k => c.eq[k] && durDe(c.eq[k]) > 0);
    if (!l.length) return;
    const it = c.eq[l[(Math.random() * l.length) | 0]], max = durMax(it), antes = durDe(it);
    it.d = antes - 1; s.sucio = true;
    this.avisoDur(s, nombreItem(it), antes, it.d, max);
    if (it.d <= 0) this.recalcular(s);
  },
  gastarMuerte(s) {
    const c = s.c; if (!c || !s.m3) return;
    let rota = false;
    for (const k in c.eq || {}) {
      const it = c.eq[k]; if (!it) continue;
      const max = durMax(it), antes = durDe(it);
      it.d = Math.max(0, antes - Math.ceil(max * DUR.muerte));
      if (it.d <= 0 && antes > 0) rota = true;
    }
    const id = c.arma || 'katana', am = durMaxArma(id, (c.forja || {})[id]);
    c.armaD = { ...(c.armaD || {}), [id]: Math.max(0, durArma(c) - Math.ceil(am * DUR.muerte)) };
    s.sucio = true;
    if (rota) this.recalcular(s);
  },
  // Lo que falta reparar: [{ k: ranura | 'arma', pts, oro }].
  faltaReparar(c) {
    const l = [];
    for (const k in c.eq || {}) { const it = c.eq[k]; if (!it) continue; const pts = durMax(it) - durDe(it); if (pts > 0) l.push({ k, pts, oro: oroRepItem(it, pts) }); }
    const id = c.arma || 'katana', pa = durMaxArma(id, (c.forja || {})[id]) - durArma(c);
    if (pa > 0) l.push({ k: 'arma', pts: pa, oro: oroRepArma(id, pa) });
    return l;
  },
  // ¿Dónde estás? 'base' (tu base 3D), 'pueblo' o '' (no se puede reparar).
  sitioReparar(s) {
    if (s.muerto || s.i3) return '';
    if (s.m3 && this.enBase3d && s.c.casa && this.enBase3d(s)) return 'base';
    if (s.m3 ? zonaEn(s.p.x, s.p.z) === 'pueblo' : s.k === 'pueblo') return 'pueblo';
    return '';
  },
  durRep(s, m) {
    const c = s.c; if (!c) return;
    const sitio = this.sitioReparar(s);
    if (!sitio) return this.no(s, 'Repara en tu base (oro y mineral) o en el pueblo (el doble de oro).');
    let l = this.faltaReparar(c);
    if (m.a === 'uno') l = l.filter(x => x.k === String(m.s || ''));
    if (!l.length) return this.no(s, 'No hay nada que reparar.');
    const oro = l.reduce((a, x) => a + x.oro, 0) * (sitio === 'pueblo' ? DUR.puebloX : 1);
    const pts = l.reduce((a, x) => a + x.pts, 0), mineral = sitio === 'base' ? Math.max(1, Math.ceil(pts / DUR.matPt)) : 0;
    c.mat = c.mat || {};
    if ((c.oro || 0) < oro || (c.mat.mineral | 0) < mineral) return this.no(s, `Para reparar necesitas ${oro.toLocaleString('es')} de oro${mineral ? ' y ' + mineral + ' de mineral de hierro' : ''}.`);
    c.oro -= oro; if (mineral) c.mat.mineral -= mineral;
    for (const x of l) {
      if (x.k === 'arma') { const id = c.arma || 'katana'; c.armaD = { ...(c.armaD || {}) }; delete c.armaD[id]; }
      else if (c.eq[x.k]) delete c.eq[x.k].d;
    }
    s.sucio = true;
    this.recalcular(s);
    this.enviar(s, { t: 'toast', ok: true, m: `🔨 ¡Reparado${l.length > 1 ? ' todo' : ''}! −${oro.toLocaleString('es')} oro${mineral ? ' · −' + mineral + ' mineral' : ''}.` });
    this.enviar(s, { t: 'durOk' });
  },
  // Para el cliente: durabilidad del arma puesta.
  infoDurArma(c) { const id = c.arma || 'katana'; return [durArma(c), durMaxArma(id, (c.forja || {})[id])]; },
};
