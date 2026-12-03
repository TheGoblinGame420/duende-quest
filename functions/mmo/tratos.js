// ═══════════════════════════════════════════════════════
// DUENDE QUEST ONLINE — tratos entre jugadores (objetos, armas y oro)
//
// Se mezcla en MmoWorld. Doble confirmacion y escritura atomica:
//  1. Uno pide y el otro acepta (cerca, fuera de combate, los dos con cuenta y Nv 10+).
//  2. Cada uno pone su oferta. CUALQUIER cambio sube la version `v`, borra
//     las aceptaciones de los dos y obliga a esperar 3 s (nada de cambiar a ultimo momento).
//  3. Los dos BLOQUEAN ({a:'ok', v}) y despues los dos CONFIRMAN ({a:'conf', v}).
//     Aceptar una version que ya no es la actual no vale.
//  4. ejecutar(): sin ningun `await` en medio se comprueba TODO otra vez contra los
//     personajes (no contra lo que dijo el cliente), se mueven las cosas y los dos
//     personajes se escriben en UN solo put de varias claves: o quedan los dos o ninguno.
// No se cambian: mTON, $DUENDE, skins, mascotas, alas, fragmentos ni consumibles.
// ═══════════════════════════════════════════════════════
import { ARMAS, TRATO, nombreItem } from '../../mmo/js/data.js';

const VIVE_MS = 180000, PIDE_MS = 30000, CALMA_MS = 5000, LOG_MAX = 150;
const fmt = n => Number(n || 0).toLocaleString('es', { useGrouping: 'always' });

export const Tratos = {
  // Lo que impide tratar ahora mismo (texto) o ''.
  tratoNo(s, t) {
    if (!s || !t || s === t || !s.c || !t.c || s.cerrado || t.cerrado) return 'Ese jugador ya no está.';
    if (s.c.uid === t.c.uid) return 'No puedes tratar contigo mismo.';
    for (const x of [s, t]) {
      if (x.c.uid.startsWith('inv:')) return x === s ? 'Crea tu cuenta para hacer tratos: así nadie pierde sus cosas.' : `${t.c.nombre} juega como invitado: necesita una cuenta para hacer tratos.`;
      if (x.c.nivel < TRATO.nv) return `Los tratos son desde nivel ${TRATO.nv}.`;
      if (x.muerto || x.noGuardar || x.duelo || Date.now() - (x.combateT || 0) < CALMA_MS) return 'Los dos tienen que estar vivos y fuera de combate.';
    }
    if (s.k !== t.k || (s.i3 || 0) !== (t.i3 || 0)) return 'Tienen que estar en el mismo sitio.';
    const lejos = s.m3 ? Math.hypot(s.p.x - t.p.x, s.p.z - t.p.z) > TRATO.m : Math.abs(s.x - t.x) > TRATO.px;
    return lejos ? 'Acércate más para hacer el trato.' : '';
  },

  trato(s, m) {
    const ahora = Date.now();
    if (m.a === 'pedir') return this.tratoPedir(s, m, ahora);
    if (m.a === 'resp') return this.tratoResp(s, m, ahora);
    const T = s.trato;
    if (!T) return;
    if (m.a === 'no') return this.tratoFin(T, `${s.c.nombre} canceló el trato.`);
    const otro = this.sesiones.get(T.a === s.id ? T.b : T.a);
    const mal = this.tratoNo(s, otro);
    if (mal) return this.tratoFin(T, 'Trato cancelado: ' + mal);
    if (m.a === 'of') {
      const of = this.tratoLeer(s, m);
      if (typeof of === 'string') return this.no(s, of);
      const antes = T.of[s.id];
      if (JSON.stringify(antes) === JSON.stringify(of)) return;
      T.of[s.id] = of; T.ok = {}; T.conf = {}; T.v++; T.cambio = ahora;
      return this.tratoEnviar(T);
    }
    if (m.a === 'ok' || m.a === 'conf') {
      if (m.v !== T.v) return this.tratoEnviar(T);   // acepto algo que ya cambio
      if (ahora - T.cambio < TRATO.esperaMs) return this.no(s, 'Espera unos segundos: revisa bien la oferta antes de aceptar.');
      if (m.a === 'ok') { T.ok[s.id] = 1; return this.tratoEnviar(T); }
      if (!T.ok[T.a] || !T.ok[T.b]) return;
      T.conf[s.id] = 1;
      if (T.conf[T.a] && T.conf[T.b]) return this.tratoEjecutar(T);
      return this.tratoEnviar(T);
    }
  },

  tratoPedir(s, m, ahora) {
    const t = this.sesiones.get(m.p | 0);
    if (s.trato || (t && t.trato)) return this.no(s, 'Uno de los dos ya está en un trato.');
    const mal = this.tratoNo(s, t);
    if (mal) return this.no(s, mal);
    if (t.ignorados && t.ignorados.has && t.ignorados.has(s.c.uid)) return;
    if (ahora < (s.tratoT || 0)) return this.no(s, 'Espera un momento antes de pedir otro trato.');
    s.tratoT = ahora + 5000;
    t.tratoDe = { de: s.id, hasta: ahora + PIDE_MS };
    this.enviar(t, { t: 'trato', e: 'pide', de: s.c.nombre, nv: s.c.nivel, ms: PIDE_MS });
    this.enviar(s, { t: 'toast', m: `🤝 Le propusiste un trato a ${t.c.nombre}.`, ok: true });
  },
  tratoResp(s, m, ahora) {
    const q = s.tratoDe; s.tratoDe = null;
    if (!q || ahora > q.hasta) return;
    const t = this.sesiones.get(q.de);
    if (!t || !t.c) return;
    if (!m.si) return this.enviar(t, { t: 'toast', m: `${s.c.nombre} no quiere hacer un trato ahora.` });
    if (s.trato || t.trato) return this.no(s, 'Uno de los dos ya está en un trato.');
    const mal = this.tratoNo(s, t);
    if (mal) return this.no(s, mal);
    const vacia = () => ({ oro: 0, it: [], ar: [] });
    const T = { a: t.id, b: s.id, of: { [t.id]: vacia(), [s.id]: vacia() }, ok: {}, conf: {}, v: 1, cambio: ahora, hasta: ahora + VIVE_MS };
    s.trato = T; t.trato = T;
    (this.tratosV = this.tratosV || new Set()).add(T);
    this.tratoEnviar(T);
  },

  // Oferta del cliente -> solo ids que de verdad tiene. Guarda una foto de cada objeto.
  tratoLeer(s, m) {
    const c = s.c;
    const oro = Number.isSafeInteger(m.oro) ? m.oro : 0;
    if (oro < 0 || oro > TRATO.oroMax) return 'Esa cantidad de oro no vale.';
    if (oro > c.oro) return 'No tienes tanto oro.';
    const ids = l => Array.isArray(l) ? [...new Set(l.filter(x => typeof x === 'string'))] : [];
    const it = ids(m.it), ar = ids(m.ar);
    if (it.length > TRATO.items || ar.length > TRATO.armas) return `Como mucho ${TRATO.items} objetos y ${TRATO.armas} armas por trato.`;
    const fotos = [];
    for (const id of it) { const x = c.bolsa.find(b => b && b.id === id); if (!x) return 'Ese objeto no está en tu bolsa.'; fotos.push([id, JSON.stringify(x)]); }
    for (const id of ar) if (!Object.hasOwn(ARMAS, id) || id === 'katana' || !c.armas.includes(id) || c.arma === id) return 'Esa arma no se puede cambiar (desequípala antes).';
    return { oro, it: fotos, ar };
  },

  // ¿La oferta de s sigue siendo verdad y cabe en t? Texto del problema o ''.
  tratoValida(s, t, of, recibe) {
    const c = s.c;
    if (!(c.oro >= of.oro)) return `${c.nombre} ya no tiene ese oro.`;
    for (const [id, foto] of of.it) { const x = c.bolsa.find(b => b && b.id === id); if (!x || JSON.stringify(x) !== foto) return `Un objeto de ${c.nombre} cambió.`; }
    for (const id of of.ar) {
      if (!c.armas.includes(id) || c.arma === id) return `Un arma de ${c.nombre} ya no está libre.`;
      if (t.c.armas.includes(id)) return `${t.c.nombre} ya tiene ${ARMAS[id].nombre}.`;
    }
    if (c.bolsa.length - of.it.length + recibe.it.length > this.bolsaMax(c)) return `A ${c.nombre} no le cabe todo en la bolsa.`;
    return '';
  },

  async tratoEjecutar(T) {
    const A = this.sesiones.get(T.a), B = this.sesiones.get(T.b);
    const mal = this.tratoNo(A, B);
    if (mal || A.trato !== T || B.trato !== T) return this.tratoFin(T, 'Trato cancelado: ' + (mal || 'ya no es válido.'));
    const oa = T.of[A.id], ob = T.of[B.id];
    const p = this.tratoValida(A, B, oa, ob) || this.tratoValida(B, A, ob, oa);
    if (p) return this.tratoFin(T, 'Trato cancelado: ' + p);
    if (!oa.oro && !ob.oro && !oa.it.length && !ob.it.length && !oa.ar.length && !ob.ar.length) return this.tratoFin(T, 'El trato estaba vacío.');
    // Desde aqui hasta el put no hay ningun await: nada puede colarse en medio.
    this.tratoSoltar(T);
    const saca = (s, of) => {
      const its = of.it.map(([id]) => s.c.bolsa.splice(s.c.bolsa.findIndex(b => b && b.id === id), 1)[0]);
      for (const id of of.ar) { s.c.armas.splice(s.c.armas.indexOf(id), 1); if (s.c.forja) delete s.c.forja[id]; }   // la forja no viaja
      s.c.oro -= of.oro;
      return its;
    };
    const ia = saca(A, oa), ib = saca(B, ob);
    const mete = (s, its, of) => {
      for (const x of its) { if (s.c.bolsa.some(b => b && b.id === x.id) || Object.values(s.c.eq || {}).some(b => b && b.id === x.id)) x.id = crypto.randomUUID().slice(0, 13); s.c.bolsa.push(x); }
      s.c.armas.push(...of.ar); s.c.oro += of.oro;
    };
    mete(B, ia, oa); mete(A, ib, ob);
    const linea = (s, its, of) => `${s.c.nombre}: ${[of.oro ? fmt(of.oro) + ' oro' : '', ...its.map(nombreItem), ...of.ar.map(id => ARMAS[id].nombre)].filter(Boolean).join(', ') || 'nada'}`;
    const log = this.tratosLog = (this.tratosLog || []).concat({ t: Date.now(), a: A.c.uid, b: B.c.uid, m: linea(A, ia, oa) + ' ⇄ ' + linea(B, ib, ob) }).slice(-LOG_MAX);
    A.sucio = B.sucio = true;
    try {
      await this.state.storage.put({ ['c:' + A.c.uid]: A.c, ['c:' + B.c.uid]: B.c, tratosLog: log });
    } catch (e) {
      // El put de varias claves es todo o nada: si falla, los dos siguen «sucios» en memoria
      // con el trato hecho y el guardado periodico los vuelve a intentar.
      console.error('[MMO trato]', e);
    }
    for (const x of [A, B]) {
      if (!x.c || x.cerrado) continue;
      this.revisarLogros(x);
      this.enviar(x, { t: 'trato', e: 'fin', ok: 1, m: '✅ Trato hecho.' });
      this.actualizarYo(x);
    }
  },

  tratoVista(s, T) {
    const of = T.of[s.id];
    return { n: s.c.nombre, nv: s.c.nivel, oro: of.oro, it: of.it.map(([, f]) => JSON.parse(f)), ar: of.ar, ok: T.ok[s.id] ? 1 : 0, conf: T.conf[s.id] ? 1 : 0 };
  },
  tratoEnviar(T) {
    const A = this.sesiones.get(T.a), B = this.sesiones.get(T.b);
    if (!A || !B || !A.c || !B.c) return this.tratoFin(T, 'El otro jugador se fue.');
    const espera = Math.max(0, TRATO.esperaMs - (Date.now() - T.cambio));
    this.enviar(A, { t: 'trato', e: 'est', v: T.v, espera, yo: this.tratoVista(A, T), el: this.tratoVista(B, T) });
    this.enviar(B, { t: 'trato', e: 'est', v: T.v, espera, yo: this.tratoVista(B, T), el: this.tratoVista(A, T) });
  },
  tratoSoltar(T) {
    for (const id of [T.a, T.b]) { const s = this.sesiones.get(id); if (s && s.trato === T) s.trato = null; }
    if (this.tratosV) this.tratosV.delete(T);
  },
  tratoFin(T, m) {
    const l = [T.a, T.b].map(id => this.sesiones.get(id)).filter(s => s && s.trato === T);
    this.tratoSoltar(T);
    for (const s of l) this.enviar(s, { t: 'trato', e: 'fin', m });
  },
  // Cada segundo: se alejaron, entraron en combate, se fueron o paso el tiempo.
  tickTratos(ahora) {
    if (!this.tratosV || !this.tratosV.size || ahora - (this.tratosT || 0) < 1000) return;
    this.tratosT = ahora;
    for (const T of [...this.tratosV]) {
      if (ahora > T.hasta) { this.tratoFin(T, 'Se acabó el tiempo del trato.'); continue; }
      const mal = this.tratoNo(this.sesiones.get(T.a), this.sesiones.get(T.b));
      if (mal) this.tratoFin(T, 'Trato cancelado: ' + mal);
    }
  },
};
