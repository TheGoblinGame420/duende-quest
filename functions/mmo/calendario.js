// ═══════════════════════════════════════════════════════
// DUENDE QUEST ONLINE — motor de fiestas del Peru (servidor)
//
// Se mezcla en MmoWorld. Cada 10 s mira la fecha de Lima con el reloj del
// SERVIDOR y, si cambia la fiesta o cae la noche, lo manda a todos; tambien al
// conectarse. El reloj del jugador no decide nada: cambiar la hora del celular
// no da nieve, ni enemigos de fiesta, ni recuerdos.
// ═══════════════════════════════════════════════════════
import { FIESTA_DROP, FIESTA_ENEMIGO, fiestasEn, nocheLima, fiestaDeId } from '../../mmo/js/calendario.js';
import { azarSeguro } from './suerte.js';

export const Calendario = {
  fiestaCalc(t) { const l = fiestasEn(t); return (this.fiestaEst = { ids: l.map(f => f.id), noche: l.some(f => f.amb && f.amb.fuegos) && nocheLima(t) ? 1 : 0, t }); },
  fiestaAhora() { return this.fiestaEst || this.fiestaCalc(Date.now()); },
  fiestaMsg() { const e = this.fiestaAhora(); return { t: 'fiesta', ids: e.ids, noche: e.noche }; },
  fiestaTema() { const id = this.fiestaAhora().ids.find(x => fiestaDeId(x).jefe); return id ? fiestaDeId(id) : null; },

  tickFiesta(ahora) {
    if (ahora < (this.fiestaProx || 0)) return;
    this.fiestaProx = ahora + 10000;
    const a = this.fiestaEst, b = this.fiestaCalc(ahora);
    if (!a || (a.noche === b.noche && a.ids.join() === b.ids.join())) return;
    this.aTodos(this.fiestaMsg());
    const nueva = b.ids.find(id => !a.ids.includes(id));
    if (nueva) { const f = fiestaDeId(nueva); this.aTodos({ t: 'aviso', m: `${f.emoji} ¡Empieza ${f.nombre}!` }); }
  },

  // ¿Este enemigo comun de zona abierta sale «de fiesta»? La ficha de la fiesta o null.
  fiestaEnemigo() { const f = this.fiestaTema(); return f && Math.random() < FIESTA_ENEMIGO ? f : null; },

  // Recuerdo de la fiesta: titulo exclusivo. La marca (ex.fi / o.fi) la puso el servidor al crear el enemigo.
  dropFiesta(s, o, jefe) {
    const ex = o && (o.ex || o.ex3), id = (ex && ex.fi) || (o && o.fi);
    if (!id || (!jefe && ex && ex.raro) || !this.fiestaAhora().ids.includes(id)) return false;   // la fiesta ya acabo
    const f = fiestaDeId(id), c = s.c;
    if (!f || !f.recuerdo || (c.recu && c.recu[id])) return false;
    if ((o.nv || 1) < c.nivel - 10) return false;   // los muy inferiores no sueltan
    if (azarSeguro(FIESTA_DROP.base) >= (jefe ? FIESTA_DROP.jefe : FIESTA_DROP.normal)) return false;
    c.recu = c.recu || {}; c.recu[id] = Date.now(); s.sucio = true;
    this.enviar(s, { t: 'toast', ok: true, imp: 1, m: `${f.emoji} ¡Recuerdo de ${f.nombre}! Título exclusivo «${f.recuerdo}».` });
    this.aTodos({ t: 'aviso', m: `${f.emoji} ¡${c.nombre} consiguió el recuerdo de ${f.nombre}!` });
    this.revisarLogros(s);
    this.guardar(s);
    return true;
  },
};
