// ═══════════════════════════════════════════════════════
// LLUVIA DE ESTRELLAS (v462): evento sorpresa del 2D para que el mundo se
// sienta vivo. Cada 16-22 min, en una zona abierta con gente (y sin invasion
// en curso), caen estrellas durante LLUVIA_MS. Cada jugador puede recoger
// cada estrella una vez (todos ven las mismas: se cooperan, no se roban).
//
// Lo decide el servidor: que estrellas hay, donde estan, si estabas cerca y
// cuanto oro da (segun tu nivel, con tope el de la zona). Nada de mTON ni token.
// Se mezcla en MmoWorld (Object.assign) y cuelga de tickEventos.
// ═══════════════════════════════════════════════════════
import { MAPAS, SUELO } from '../../mmo/js/data.js';
import { esZonaAbierta } from './eventos.js';

export const LLUVIA = {
  cadaMin: [16, 22],     // minutos entre lluvias
  ms: 90 * 1000,         // lo que dura
  base: 12, porJug: 4, max: 30,   // estrellas: 12 + 4 por jugador presente (tope 30)
  dist: 70,              // px para recogerla (el cliente la pide al pasar cerca)
  oroNv: 7,              // oro ≈ nivel × oroNv por estrella
  topeJug: 18,           // estrellas por jugador y lluvia
};
const rnd = (a, b) => a + Math.random() * (b - a);

export const Estrellas2d = {
  tickLluvia(ahora, porClave) {
    if (!this.proxLluvia) this.proxLluvia = ahora + rnd(LLUVIA.cadaMin[0], LLUVIA.cadaMin[1]) * 60000;
    const ll = this.lluvia;
    if (ll) { if (ahora >= ll.fin) this.terminarLluvia(); return; }
    if (ahora < this.proxLluvia) return;
    const ocupada = this.evento && this.evento.mapa, conCar = this.caravana && this.caravana.mapa;
    const zonas = Object.keys(porClave).filter(k => esZonaAbierta(k) && k !== ocupada && k !== conCar && porClave[k].length);
    if (!zonas.length) { this.proxLluvia = ahora + 60000; return; }
    this.empezarLluvia(zonas[Math.floor(Math.random() * zonas.length)], ahora);
  },

  empezarLluvia(mapaId, ahora = Date.now()) {
    const mp = MAPAS[mapaId];
    if (!mp || this.lluvia) return null;
    const n = Math.max(1, this.presentesEn(mapaId).length);
    const cuantas = Math.min(LLUVIA.max, LLUVIA.base + LLUVIA.porJug * n);
    const ancho = mp.ancho || 2000, l = [];
    for (let i = 0; i < cuantas; i++) l.push({ i, x: Math.round(rnd(120, ancho - 120)), y: SUELO });
    this.lluvia = { mapa: mapaId, inicio: ahora, fin: ahora + LLUVIA.ms, l, tom: new Map() };
    this.proxLluvia = ahora + LLUVIA.ms + rnd(LLUVIA.cadaMin[0], LLUVIA.cadaMin[1]) * 60000;
    this.a2d({ t: 'aviso', m: `🌠 ¡Lluvia de estrellas en ${mp.nombre}! Recoge las estrellas caídas antes de 90 segundos.` });
    for (const s of this.presentesEn(mapaId)) this.enviar(s, this.infoLluvia(s));
    return this.lluvia;
  },

  terminarLluvia() {
    const ll = this.lluvia; if (!ll) return;
    this.lluvia = null;
    for (const s of this.presentesEn(ll.mapa)) this.enviar(s, { t: 'lluvia', on: false });
  },

  infoLluvia(s) {
    const ll = this.lluvia;
    if (!ll || !s.c || s.k !== ll.mapa) return { t: 'lluvia', on: false };
    const ya = ll.tom.get(s.c.uid) || new Set();
    return { t: 'lluvia', on: true, mapa: ll.mapa, ms: Math.max(0, ll.fin - Date.now()), l: ll.l.filter(e => !ya.has(e.i)).map(e => [e.i, e.x, e.y]) };
  },

  tomarEstrella(s, m) {
    const ll = this.lluvia;
    if (!ll || !s.c || s.muerto || s.m3 || s.k !== ll.mapa || Date.now() >= ll.fin) return;
    const e = ll.l.find(x => x.i === (m.id | 0));
    if (!e || typeof m.id !== 'number') return;
    if (Math.abs(s.x - e.x) > LLUVIA.dist || Math.abs(s.y - e.y) > LLUVIA.dist + 40) return;
    const uid = s.c.uid;
    let ya = ll.tom.get(uid);
    if (!ya) { ya = new Set(); ll.tom.set(uid, ya); }
    if (ya.has(e.i) || ya.size >= LLUVIA.topeJug) return;
    ya.add(e.i);
    const nv = MAPAS[ll.mapa].nv || [1, 1], nvP = Math.min((nv[0] + nv[1]) / 2, (s.c.nivel || 1) + 3);
    const oro = Math.max(1, Math.round(nvP * LLUVIA.oroNv * rnd(0.85, 1.15)));
    s.c.oro += oro;
    s.c.estrellasCaidas = (s.c.estrellasCaidas || 0) + 1;
    s.sucio = true;
    this.enviar(s, { t: 'estrA', id: e.i, oro, n: ya.size, max: LLUVIA.topeJug });
    this.actualizarYo(s);
  },
};
