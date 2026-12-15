// ═══════════════════════════════════════════════════════
// DUENDE QUEST ONLINE — LEYENDAS, DIARIO, CAPÍTULOS Y META (v484, 15-dic-2026)
//
// Dueño: «más easter eggs y contenido: haz todo de una vez». Se mezcla en MmoWorld (Object.assign).
//  - Leyendas del Perú (2D y 3D): aparecen solas en su zona y con su condición (noche, lluvia, nieve).
//    Quien ayuda a vencerla: XP, oro y objeto; la primera vez además su criatura (con apodo) y su título.
//    Guardado en c.ley (bits en el orden de LEYENDA_IDS) y c.leyN (cuántas veces).
//  - Diario del explorador: { t: 'diario' } → { t: 'diario', ... } (secretos, runas, leyendas, capítulo y meta).
//  - Capítulo semanal del Cántaro: c.capi = { sem, p (paso), n, fin }; c.capN capítulos hechos.
//  - Meta de la comunidad: this.metaG = { sem, n, hecha } en el storage ('metaG'); aporte propio en c.metaA = { sem, n, cob }.
//    { t: 'diario', a: 'meta' } cobra el cofre. Al llegar despierta un jefe mundial en ORIGINS.
//  - Charlas con el Duende de Chancay (gesto secreto «huayno») y baile de 4 (secreto «baile»).
// Todo lo decide el servidor; nada paga mTON ni $DUENDE.
// ═══════════════════════════════════════════════════════
import { MAPAS, MONSTRUOS, RAREZAS, MUNDIALES, statsMonstruo, nombreItem, climaDe, premioTarea } from '../../mmo/js/data.js';
import { esNoche, climaEn, zonaEn } from '../../mmo/js/mundo3d.js';
import { LEYENDAS, LEYENDA_IDS, LEYENDA, capituloDe, semanaLima, finSemanaLima, CAPITULO_PREMIO, META, BAILE, CHARLAS_HUAYNO } from '../../mmo/js/leyendas.js';

const K3 = '~3d';
const azar = l => l[Math.floor(Math.random() * l.length)];
const nocheLima = t => { const h = new Date(t - 5 * 3600e3).getUTCHours(); return h >= 19 || h < 6; };
// ¿Se cumple la condición de la leyenda ahora? (cada modo con su propio cielo)
export function leyendaDespierta(id, en3, t = Date.now()) {
  const L = LEYENDAS[id];
  if (!L) return false;
  if (L.cuando === 'noche') return en3 ? esNoche(t) : nocheLima(t);
  if (en3) { const c = climaEn(L.zona, t); return L.cuando === 'lluvia' ? c === 'lluvia' || c === 'tormenta' : c === L.cuando; }
  return climaDe(L.zona, t) === L.cuando;
}
const leyendaDeZona = z => LEYENDA_IDS.find(id => LEYENDAS[id].zona === z);

const CHISTES = [
  '¿Sabes por qué el pescador de Chancay no juega cartas? Porque le tienen miedo a sus «redes».',
  '—Causa, ¿y tu chicha? —Se fue de viaje. —¿A dónde? —Al estómago, pe.',
  'Un goblin entra a una cevichería: «¿Tienen ceviche de goblin?». «No, pero tenemos limón». Salió corriendo.',
  'Mi abuelo decía que el Muki le debía plata. Por eso nunca entraba a la mina: para no cobrarle.',
  '¿Qué le dijo el Ukuku a la nieve? «Contigo me congelo y sin ti me derrito».',
  'En Huaral hay mandarinas tan dulces que los goblins las roban… y luego las devuelven porque les dio vergüenza.',
  'El Chullachaqui fue a comprarse zapatos. Le vendieron uno de 38 y otro de 42. Quedó feliz.',
  'Dicen que la Sirena canta en las noches de lluvia. Yo también canto, pero a mí me tiran zapatos.',
];

export const Leyendas = {
  // ── LEYENDAS: una tirada por zona y minuto (2D: desde tickEventos; 3D: desde tickEventos3d) ──
  tickLeyendas2d(ahora, porClave) {
    this.ley2 = this.ley2 || {};
    for (const clave in porClave) {
      const id = leyendaDeZona(clave);
      if (!id || !porClave[clave].length) continue;
      const e = this.ley2[clave] || (this.ley2[clave] = { tir: ahora + 60000, enfria: 0, oid: 0 });
      const w = this.mundoK(clave);
      if (e.oid) {
        const o = w.mons.get(e.oid);
        if (o && !o.muere) {
          // Se va si nadie la pelea: «se pierde entre la niebla».
          if (ahora > o.ex.hasta && !o.obj) { w.mons.delete(o.id); this.aClave(clave, { t: 'md', id: o.id, fuera: 1 }); this.aClave(clave, { t: 'emote', m: '🌫 ' + LEYENDAS[id].nombre + ' se perdió entre la niebla…' }); e.oid = 0; }
          continue;
        }
        e.oid = 0;
      }
      if (ahora < e.tir) continue;
      e.tir = ahora + 60000;
      if (ahora < e.enfria || !leyendaDespierta(id, false, ahora) || Math.random() >= LEYENDA.prob) continue;
      this.aparecerLeyenda2d(clave, id, ahora);
    }
  },
  aparecerLeyenda2d(clave, id, ahora = Date.now()) {
    const L = LEYENDAS[id], mp = MAPAS[clave], w = this.mundoK(clave), e = (this.ley2 = this.ley2 || {})[clave] || (this.ley2[clave] = { tir: ahora + 60000, enfria: 0, oid: 0 });
    e.enfria = ahora + LEYENDA.enfriaMs;
    const o = this.crearMonstruo(clave, L.k, Math.round(300 + Math.random() * (mp.ancho - 600)), { nv: Math.min(60, mp.nv[1] + 2), hpX: LEYENDA.hpX, atkX: LEYENDA.atkX, ex: { ley: id, nom: L.nombre, ti: L.ti, hasta: ahora + LEYENDA.vidaMs } });
    e.oid = o.id;
    this.aClave(clave, { t: 'emote', m: '🌟 ¡Una leyenda despierta! ' + L.nombre + ' anda por ' + mp.nombre + '. Véncela antes de que se vaya (4 min).' });
    return o;
  },
  tickLeyendas3d(ahora, porZona) {
    this.ley3 = this.ley3 || {};
    const W = this.iniciar3d();
    for (const z in porZona) {
      const id = leyendaDeZona(z);
      if (!id) continue;
      const e = this.ley3[z] || (this.ley3[z] = { tir: ahora + 60000, enfria: 0, oid: 0 });
      if (e.oid) { const o = W.mons.get(e.oid); if (o && !o.muere) continue; e.oid = 0; }
      if (ahora < e.tir) continue;
      e.tir = ahora + 60000;
      if (ahora < e.enfria || !leyendaDespierta(id, true, ahora) || Math.random() >= LEYENDA.prob) continue;
      this.aparecerLeyenda3d(z, id, azar(porZona[z]), ahora);
    }
  },
  aparecerLeyenda3d(z, id, cerca, ahora = Date.now()) {
    const L = LEYENDAS[id], mp = MAPAS[z], p = cerca && this.puntoCerca3d(cerca, z);
    if (!p) return null;
    const e = (this.ley3 = this.ley3 || {})[z] || (this.ley3[z] = { tir: ahora + 60000, enfria: 0, oid: 0 });
    e.enfria = ahora + LEYENDA.enfriaMs;
    const o = this.crearEspecial3d(L.k, p.x, p.z, { zona: z, nv: Math.min(60, mp.nv[1] + 2), hpX: LEYENDA.hpX, atkX: LEYENDA.atkX, agresivo: true, ex: { ley: id, nom: L.nombre, ti: L.ti }, expira: ahora + LEYENDA.vidaMs });
    e.oid = o.id;
    for (const s of this.sesiones3d()) if (!s.i3 && zonaEn(s.p.x, s.p.z) === z) this.enviar(s, { t: 'aviso', m: '🌟 ¡Una leyenda despierta! ' + L.nombre + ' anda por ' + mp.nombre + '. Véncela antes de que se vaya (4 min).', x: Math.round(p.x), z: Math.round(p.z) });
    return o;
  },
  // Al caer (2D: alMorirEspecial; 3D: matar3d). Cobra quien hizo el 10 % del daño (menos si eran muchos) o curó y sigue cerca.
  premioLeyenda(o, en3) {
    const id = (en3 ? o.ex3 : o.ex).ley, L = LEYENDAS[id], bit = 1 << LEYENDA_IDS.indexOf(id);
    if (!L) return;
    const tabla = en3 ? this.ley3 : this.ley2, e = tabla && tabla[en3 ? o.mapa : o.cl];
    if (e && e.oid === o.id) e.oid = 0;
    const base = statsMonstruo(o.k, o.nv), total = [...o.dano.values()].reduce((a, b) => a + b, 0) || 1;
    const pegadores = Math.max(1, [...o.dano.values()].filter(v => v > 0).length), umbral = total * Math.min(0.1, 0.5 / pegadores);
    const nombres = [];
    for (const sid of new Set([...o.dano.keys(), ...(o.cura ? o.cura.keys() : [])])) {
      const s = this.sesiones.get(sid);
      if (!s || !s.c || s.cerrado || !!s.m3 !== !!en3) continue;
      if ((o.dano.get(sid) || 0) < umbral && !((o.cura && o.cura.get(sid)) >= (o.max || 1) * 0.05)) continue;
      if (en3 ? Math.hypot(s.p.x - o.x, s.p.z - o.z) > 80 : (s.k !== o.cl || Math.abs(s.x - o.x) > 900)) continue;
      const c = s.c, nueva = !((c.ley | 0) & bit);
      const xp = base.xp * LEYENDA.xpX, oro = base.oro * LEYENDA.oroX;
      c.oro += oro;
      c.ley = (c.ley | 0) | bit;
      c.leyN = (c.leyN || 0) + 1;
      const it = this.darItem(s, this.generarItem(Math.min(o.nv, c.nivel), 1));
      this.sumarXp(s, xp);
      let cri = null;
      if (nueva && this.darCriatura) { cri = this.darCriatura(s, L.k, Math.min(o.nv, c.nivel)); if (cri) { cri.a = L.apodo; this.enviar(s, this.infoCriaturas(c)); this.refrescarCompanero && this.refrescarCompanero(s); } }
      this.progresoTarea && this.progresoTarea(s, 'raro');
      s.sucio = true;
      this.enviar(s, en3 ? { t: 'gana', xp, oro, drops: [], item: it } : { t: 'gana', xp, oro, drops: [], item: it, x: Math.round(o.x), y: Math.round(o.y - o.h - 20) });
      this.enviar(s, { t: 'leyOk', id, nueva: nueva ? 1 : 0, cri: cri ? 1 : 0, n: LEYENDA_IDS.filter((k, i) => (c.ley | 0) & (1 << i)).length, tot: LEYENDA_IDS.length, item: it ? RAREZAS[it.r].nombre + ': ' + nombreItem(it) : '' });
      this.revisarLogros(s, true);
      en3 ? this.yoLuego(s, true) : this.actualizarYo(s);
      this.guardar(s).catch(() => {});
      nombres.push(c.nombre);
    }
    // Se cuenta en todo el servidor: es de lo poco que merece un aviso general.
    if (nombres.length) this.aTodos({ t: 'aviso', m: '🌟 ' + nombres.slice(0, 4).join(', ') + ' venció a ' + L.nombre + ' en ' + ((MAPAS[L.zona] || {}).nombre || L.zona) + '.' });
  },

  // ── PROGRESO (desde progresoTarea): capítulo semanal y meta de la comunidad ──
  progresoLeyendas(s, tipo, o, n) {
    const c = s.c;
    if (!c) return;
    if (tipo === 'caza') this.metaSumar(s, n || 1);
    const ci = this.capituloDe(c), cap = capituloDe(ci.sem), paso = cap.pasos[ci.p];
    if (ci.fin || !paso || paso.t !== tipo) return;
    if (tipo === 'caza' && o && (o.nv || (MONSTRUOS[o.k] || {}).nivel || 1) < (c.nivel || 1) - 5) return;   // como las tareas: de tu nivel o hasta 5 por debajo
    ci.n += tipo === 'caza' ? Math.max(1, n || 1) : 1;
    s.sucio = true;
    if (ci.n < paso.n) { if (tipo !== 'caza' || ci.n % 10 === 0) this.enviar(s, { t: 'toast', m: '📜 ' + cap.titulo + ': ' + paso.txt.toLowerCase() + ' (' + ci.n + '/' + paso.n + ')' }); return; }
    ci.p++; ci.n = 0;
    if (ci.p < cap.pasos.length) { this.enviar(s, { t: 'toast', ok: true, m: '📜 ¡Paso listo! Siguiente: ' + cap.pasos[ci.p].txt + ' (F7: diario)' }); return; }
    ci.fin = 1;
    c.capN = (c.capN || 0) + 1;
    const pr = premioTarea(c.nivel || 1, true), oro = CAPITULO_PREMIO.oroNv * (c.nivel || 1);
    c.oro += oro;
    const it = this.darItem(s, this.generarItem(c.nivel || 1, 1));
    this.sumarXp(s, pr.xp);
    this.enviar(s, { t: 'gana', xp: pr.xp, oro, drops: [], item: it });
    this.enviar(s, { t: 'capFin', titulo: cap.titulo, fin: cap.fin, n: c.capN, xp: pr.xp, oro, item: it ? RAREZAS[it.r].nombre + ': ' + nombreItem(it) : '' });
    this.revisarLogros(s, true);
    s.m3 ? this.yoLuego(s, true) : this.actualizarYo(s);
  },
  capituloDe(c) {
    const sem = semanaLima();
    if (!c.capi || typeof c.capi !== 'object' || c.capi.sem !== sem) c.capi = { sem, p: 0, n: 0, fin: 0 };
    return c.capi;
  },

  // ── META DE LA COMUNIDAD ──
  metaCargar() {
    if (this.metaG || this._metaP) return;
    const sem = semanaLima();
    this._metaP = Promise.resolve(this.state.storage.get('metaG')).then(v => {
      const pend = (this.metaG && this.metaG.n) || 0;
      this.metaG = v && v.sem === sem ? v : { sem, n: 0, hecha: 0 };
      this.metaG.n += pend;
    }).catch(() => { if (this.metaG) delete this.metaG.prov; else this.metaG = { sem, n: 0, hecha: 0 }; }).finally(() => { this._metaP = null; });
  },
  metaHoy() {
    const sem = semanaLima();
    if (!this.metaG) { this.metaCargar(); this.metaG = { sem, n: 0, hecha: 0, prov: 1 }; }
    if (this.metaG.sem !== sem) { this.metaG = { sem, n: 0, hecha: 0 }; this.metaSucio = true; }
    return this.metaG;
  },
  metaSumar(s, n) {
    const M = this.metaHoy(), c = s.c;
    if (!c.metaA || c.metaA.sem !== M.sem) c.metaA = { sem: M.sem, n: 0, cob: 0 };
    c.metaA.n += n;
    M.n += n;
    this.metaSucio = true;
    if (!M.hecha && M.n >= META.n && !M.prov) this.metaCumplida(M);
  },
  metaCumplida(M) {
    M.hecha = 1;
    this.metaSucio = true;
    this.aTodos({ t: 'aviso', m: '🏆 ¡La comunidad cumplió la meta de la semana: ' + META.n.toLocaleString('es') + ' monstruos! Quien cazó ' + META.aporte + ' o más ya puede abrir su cofre en el Diario (F7). En ORIGINS despierta un jefe mundial.' });
    try {
      const W = this.iniciar3d();
      if (!(W.mundial && W.mundial.o && !W.mundial.o.muere) && this.aparecerMundial3) this.aparecerMundial3(azar(MUNDIALES), this.sesiones3d().length);
    } catch (e) { console.error('[meta] mundial', e); }
  },
  // Guarda cada minuto si cambió (desde el tick del 2D, que siempre corre).
  tickMeta(ahora) {
    const M = this.metaHoy();
    if (M.prov) return;   // aún se lee del storage
    if (!M.hecha && M.n >= META.n) this.metaCumplida(M);
    if (!this.metaSucio || ahora - (this.metaGuardT || 0) < 60000) return;
    this.metaGuardT = ahora; this.metaSucio = false;
    this.state.storage.put('metaG', { sem: M.sem, n: M.n, hecha: M.hecha | 0 }).catch(() => { this.metaSucio = true; });
  },
  metaCobrar(s) {
    const c = s.c, M = this.metaHoy();
    if (!M.hecha) return this.no(s, 'La meta de la comunidad todavía no se cumple.');
    if (!c.metaA || c.metaA.sem !== M.sem || c.metaA.n < META.aporte) return this.no(s, 'Para el cofre tienes que cazar al menos ' + META.aporte + ' monstruos esta semana.');
    if (c.metaA.cob) return this.no(s, 'Ya abriste el cofre de esta semana.');
    c.metaA.cob = 1;
    c.metaCob = (c.metaCob || 0) + 1;
    const oro = META.oroNv * (c.nivel || 1), xp = premioTarea(c.nivel || 1, false).xp;
    c.oro += oro;
    const it = this.darItem(s, this.generarItem(c.nivel || 1, 1));
    this.sumarXp(s, xp);
    s.sucio = true;
    this.enviar(s, { t: 'gana', xp, oro, drops: [], item: it });
    this.enviar(s, { t: 'toast', ok: true, m: '🏆 ¡Cofre de la comunidad! +' + xp + ' XP · +' + oro + ' oro' + (it ? ' · ' + RAREZAS[it.r].nombre + ': ' + nombreItem(it) : '') });
    this.revisarLogros(s, true);
    s.m3 ? this.yoLuego(s, true) : this.actualizarYo(s);
    this.diario(s, {});
  },

  // ── DIARIO DEL EXPLORADOR ──
  diario(s, m) {
    const c = s.c;
    if (!c) return;
    if (m && m.a === 'meta') return this.metaCobrar(s);
    const ahora = Date.now();
    if (m && m.a !== 'meta' && ahora - (s.diarioT || 0) < 700) return;
    s.diarioT = ahora;
    const sec = this.secretosDe(c), ci = this.capituloDe(c), cap = capituloDe(ci.sem), M = this.metaHoy();
    this.enviar(s, {
      t: 'diario',
      sec: Object.keys(sec).filter(k => sec[k] && k !== 'r' && k !== 'ch' && k !== 'chT'), r: sec.r | 0, ch: sec.ch | 0,
      ley: c.ley | 0, leyN: c.leyN || 0,
      ahora: LEYENDA_IDS.filter(id => leyendaDespierta(id, !!s.m3, ahora)),
      cap: { i: cap.i, p: ci.p, n: ci.n, fin: ci.fin | 0, hechos: c.capN || 0, acaba: finSemanaLima(ahora) - ahora },
      meta: { n: M.n, hecha: M.hecha | 0, mio: c.metaA && c.metaA.sem === M.sem ? c.metaA.n : 0, cob: c.metaA && c.metaA.sem === M.sem ? c.metaA.cob | 0 : 0 },
    });
  },

  // ── EL DUENDE DE CHANCAY: charlas (ya descubierto) → chistes y, a la 10.ª, el gesto secreto ──
  charlaChancay(s) {
    const c = s.c, sec = this.secretosDe(c), ahora = Date.now();
    if (ahora - (s.charlaT || 0) < 10000) return;
    s.charlaT = ahora;
    // Cuenta una charla cada 2 min (volver a visitarlo); los chistes salen cada 10 s.
    if (ahora - (sec.chT || 0) > 120000) { sec.chT = ahora; sec.ch = Math.min(99, (sec.ch | 0) + 1); }
    s.sucio = true;
    if (sec.ch >= CHARLAS_HUAYNO && !sec.huayno) {
      this.enviar(s, { t: 'chancay', m: '¡Ya eres de la casa, causa! Te enseño el huayno de Chancay: búscalo en tus gestos. ¡Zapatea fuerte!' });
      return this.darSecreto(s, 'huayno');
    }
    this.enviar(s, { t: 'chancay', m: azar(CHISTES) + (sec.huayno ? '' : sec.ch >= CHARLAS_HUAYNO - 3 ? ' …Vuelve pronto, que te quiero enseñar algo.' : '') });
  },

  // ── BAILE DE CUATRO: 4 duendes bailando juntos (en 6 s) hacen sonar el huayno secreto ──
  baileGrupal(s) {
    const ahora = Date.now();
    s.bailaT = ahora;
    const junto = o => o.c && !o.cerrado && !o.muerto && ahora - (o.bailaT || 0) < BAILE.ventanaMs && (s.m3 ? (o.m3 && !o.i3 && !s.i3 && Math.hypot(o.p.x - s.p.x, o.p.z - s.p.z) < 15) : (!o.m3 && o.k === s.k && Math.abs(o.x - s.x) < 350));
    const grupo = [...this.sesiones.values()].filter(junto);
    if (grupo.length < BAILE.n) return;
    const clave = s.m3 ? '3d:' + zonaEn(s.p.x, s.p.z) : s.k;
    this.baileT = this.baileT || {};
    if (ahora - (this.baileT[clave] || 0) < BAILE.enfriaMs) return;
    this.baileT[clave] = ahora;
    for (const o of grupo) {
      o.bailaT = 0;
      this.enviar(o, { t: 'baile4', n: grupo.length, quien: grupo.slice(0, 6).map(x => x.c.nombre) });
      if (!this.secretosDe(o.c).baile) this.darSecreto(o, 'baile');
    }
  },
};
