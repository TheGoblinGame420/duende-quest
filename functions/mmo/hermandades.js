// ═══════════════════════════════════════════════════════
// DUENDE QUEST ONLINE — hermandades (las "guilds" de WoW)
//
// Se mezcla en MmoWorld (Object.assign sobre su prototipo).
//
// Se guardan en el almacenamiento del Durable Object:
//   h:<id>    → { id, nombre, motd, creada, miembros: { uid: { n, lv, cl, r, desde } } }
//   hn:<min>  → id   (para que no haya dos con el mismo nombre)
// El personaje lleva su hermandad en c.herm. Rangos: 'lider', 'oficial',
// 'miembro'. Crear una cuesta oro (sale del juego, no de dinero real).
// ═══════════════════════════════════════════════════════
import { HERM_COSTO, HERM_NIVEL, HERM_MAX, HERM_COLORES, GESTA_UMBRALES, GESTA_NOMBRES, GESTA_PUNTOS, GESTA_MIN, GESTA_ANTIG_MS, premioGesta, semanaUTC } from '../../mmo/js/data.js';
import { pub, riesgoEstafa, riesgoContacto, meIgnora } from './social.js';
import { esqueleto } from './dios.js';
import { SEDE, COFRE_MATS, BASE3D, baseCentro } from '../../mmo/js/casa.js';
import { MATERIALES } from '../../mmo/js/data.js';
const hoyLimaH = () => new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10);

const INV_MS = 60000;
// Letras latinas (con tildes y ñ), cifras y espacios; 3-20 caracteres. Como
// limpiarNombre: el cirilico o el griego identicos a los latinos servian para
// imitar a otra hermandad (la clave hn: era distinta y no chocaba).
export function limpiarNombreHerm(s) {
  const n = String(s || '').normalize('NFC').replace(/[^A-Za-z0-9À-ÖØ-öø-ÿ ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);
  return n.length >= 3 ? n : '';
}

export const Hermandades = {
  // Cache en memoria; si no esta, se lee del almacenamiento.
  async hermandad(id) {
    if (!id) return null;
    this.herms = this.herms || new Map();
    if (this.herms.has(id)) return this.herms.get(id);
    const h = (await this.state.storage.get('h:' + id)) || null;
    if (h) this.herms.set(id, h);
    return h;
  },
  nombreHermandad(id) { const h = this.herms && this.herms.get(id); return h ? h.nombre : ''; },
  colorHermandad(id) { const h = this.herms && this.herms.get(id); return h ? h.color | 0 : 0; },
  async guardarHerm(h) { await this.state.storage.put('h:' + h.id, h); },
  rangoEn(h, uid) { return h && h.miembros[uid] ? h.miembros[uid].r : null; },
  conectadosHerm(h) { return Object.keys(h.miembros).map(u => this.porUid.get(u)).filter(x => x && x.c && !x.cerrado); },

  // Al entrar: su hermandad se carga y su ficha se actualiza (nivel/clase).
  async cargarHermandadDe(s) {
    const c = s.c;
    if (!c.herm) return;
    const h = await this.hermandad(c.herm);
    if (!h || !h.miembros[c.uid]) { c.herm = null; s.sucio = true; return; }
    const m = h.miembros[c.uid];
    if (m.lv !== c.nivel || m.cl !== (c.clase || '') || m.n !== c.nombre) { m.lv = c.nivel; m.cl = c.clase || ''; m.n = c.nombre; this.guardarHerm(h); }
    this.enviar(s, { t: 'herm', h: this.infoHerm(h) });
    if (h.motd) this.enviar(s, { t: 'chat', canal: 'hermandad', sis: 1, m: `📜 Mensaje del día de <${h.nombre}>: ${h.motd}` });
    this.avisarHerm(h, `🛡️ ${c.nombre} se conectó.`, s);
    this.cobrarGesta(s, h);
  },

  // v512: BASE DE LA HERMANDAD. m.a = 'ir' (sede = base del líder) | 'ayudar' (base de un compañero en asalto, m.p = id público)
  // | 'dar' | 'sacar' (cofre común: m.id material, m.n cantidad).
  liderHerm(h) { return Object.keys(h.miembros).find(u => h.miembros[u].r === 'lider'); },
  enSede3d(s, h) {
    const o = this.porUid.get(this.liderHerm(h));
    if (!o || !o.c || !o.c.casa) return false;
    const b = baseCentro(this.casaDe(o.c));
    return Math.hypot(s.p.x - b.x, s.p.z - b.z) <= BASE3D.r + 6;
  },
  async sedeHerm(s, m) {
    const c = s.c;
    if (!c.herm) return this.no(s, 'No estás en una hermandad.');
    const h = await this.hermandad(c.herm);
    if (!h || !h.miembros[c.uid]) return;
    const a = String(m.a || ''), r = this.rangoEn(h, c.uid);
    if (a === 'ir' || a === 'ayudar') {
      if (!s.m3) return this.no(s, 'La sede está en el mundo 3D (ORIGINS).');
      const uid = a === 'ir' ? this.liderHerm(h) : this.uidDePub(h, String(m.p || ''));
      if (uid === c.uid) return this.irBase3d(s);
      const o = uid && this.porUid.get(uid);
      if (!o || !o.c || o.cerrado) return this.no(s, a === 'ir' ? 'La sede abre cuando el líder está en línea.' : 'Ese compañero ya no está en línea.');
      return this.visita3d(s, { a: 'visitar', n: o.c.nombre });
    }
    if (a !== 'dar' && a !== 'sacar') return;
    if (!s.m3 || s.muerto || !(this.enBase3d(s) || this.enSede3d(s, h))) return this.no(s, 'El cofre de la hermandad se usa desde tu base o desde la sede.');
    const id = String(m.id || '');
    if (!COFRE_MATS.includes(id)) return;
    let q = Math.floor(+m.n || 0);
    if (!(q > 0)) return;
    h.cf = h.cf || {}; c.mat = c.mat || {};
    const nom = ((MATERIALES[id] || {}).nombre || id).toLowerCase();
    if (a === 'dar') {
      q = Math.min(q, c.mat[id] | 0);
      if (!q) return this.no(s, 'No llevas ' + nom + '.');
      c.mat[id] -= q; h.cf[id] = Math.min(99999, (h.cf[id] | 0) + q);
    } else {
      const hoy = hoyLimaH();
      if (!h.cfDia || h.cfDia.d !== hoy) h.cfDia = { d: hoy, u: {} };
      const lim = r === 'miembro' ? SEDE.sacarDia - (h.cfDia.u[c.uid] | 0) : 1e9;
      q = Math.min(q, h.cf[id] | 0, lim, 999 - (c.mat[id] | 0));
      if (q <= 0) return this.no(s, lim <= 0 ? `Hoy ya sacaste ${SEDE.sacarDia}: los miembros sacan hasta ${SEDE.sacarDia} al día (el líder y los oficiales, sin tope).` : 'No queda ' + nom + ' en el cofre.');
      h.cf[id] -= q; c.mat[id] = (c.mat[id] | 0) + q;
      if (r === 'miembro') h.cfDia.u[c.uid] = (h.cfDia.u[c.uid] | 0) + q;
    }
    h.cfLog = [[c.nombre, a === 'dar' ? 1 : -1, id, q, Date.now()], ...(h.cfLog || [])].slice(0, SEDE.log);
    s.sucio = true;
    (this.hermSucias = this.hermSucias || new Set()).add(h);
    this.actualizarYo(s);
    this.enviarHerm(h);
    this.enviar(s, { t: 'toast', ok: true, m: a === 'dar' ? `📦 Diste ${q} ${nom} al cofre de la hermandad.` : `📦 Sacaste ${q} ${nom} del cofre de la hermandad.` });
  },
  // v512: asaltan la base de s → avisa a la hermandad en el 3D.
  avisoAsaltoHerm(s) {
    const h = s.c.herm && this.herms && this.herms.get(s.c.herm);
    if (!h) return;
    for (const x of this.conectadosHerm(h)) if (x !== s && x.m3) this.enviar(x, { t: 'hermAsalto', p: pub(s.c.uid), n: s.c.nombre });
    this.avisarHerm(h, `🚨 ¡Asaltan la base de ${s.c.nombre}! Ve a ayudar desde la ventana de la hermandad.`, s);
  },
  // v512: el asalto terminó bien: los compañeros que defendían cerca cobran su parte.
  premioAyudaHerm(s, oro, b, lejos) {
    const h = s.c.herm && this.herms && this.herms.get(s.c.herm);
    if (!h) return 0;
    let n = 0;
    for (const x of this.conectadosHerm(h)) {
      if (x === s || !x.m3 || x.muerto || x.i3 || Math.hypot(x.p.x - b.x, x.p.z - b.z) > lejos) continue;
      const o = Math.max(1, Math.round(oro * SEDE.ayuda));
      x.c.oro = (x.c.oro || 0) + o; x.sucio = true; n++;
      this.puntoGesta(x, 'asalto');
      this.enviar(x, { t: 'toast', ok: true, m: `🛡 ¡Defendiste la base de ${s.c.nombre}! +${o} oro.` });
      this.actualizarYo(x);
    }
    this.puntoGesta(s, 'asalto');
    if (n) this.avisarHerm(h, `🏆 La base de ${s.c.nombre} resistió con la ayuda de ${n} compañero${n > 1 ? 's' : ''}.`);
    return n;
  },
  infoHerm(h) {
    const G = this.gestaDe(h);
    const gc = {};
    for (const u in G.c) if (h.miembros[u]) gc[pub(u)] = G.c[u];
    return {
      id: h.id, nombre: h.nombre, motd: h.motd || '', color: h.color | 0, creada: h.creada, abierta: h.abierta ? 1 : 0, gesta: { sem: G.sem, p: G.p, c: gc },
      cf: h.cf || {}, cfl: (h.cfLog || []).map(x => [x[0], x[1], x[2], x[3]]),   // v512: cofre común y sus últimos movimientos
      m: Object.entries(h.miembros).map(([uid, m]) => ({ uid: pub(uid), n: m.n, lv: m.lv, cl: m.cl, r: m.r, on: this.porUid.has(uid) ? 1 : 0 }))
        .sort((a, b) => b.on - a.on || ({ lider: 0, oficial: 1, miembro: 2 }[a.r] - { lider: 0, oficial: 1, miembro: 2 }[b.r]) || b.lv - a.lv),
    };
  },
  enviarHerm(h) {
    const txt = JSON.stringify({ t: 'herm', h: this.infoHerm(h) });
    for (const x of this.conectadosHerm(h)) this.enviar(x, txt);
  },
  avisarHerm(h, txt, excepto) {
    for (const x of this.conectadosHerm(h)) if (x !== excepto) this.enviar(x, { t: 'chat', canal: 'hermandad', sis: 1, m: txt });
  },
  // El nombre de la hermandad sale bajo el del personaje: se avisa al mapa.
  refrescarApariencia(s) { this.aClave(s.k, { t: 'pa', ...this.infoApariencia(s) }); },

  async crearHermandad(s, m) {
    const c = s.c;
    if (c.herm) return this.no(s, 'Ya estás en una hermandad.');
    if (c.nivel < HERM_NIVEL) return this.no(s, `Necesitas nivel ${HERM_NIVEL} para fundar una hermandad.`);
    if (c.oro < HERM_COSTO) return this.no(s, `Fundar una hermandad cuesta ${HERM_COSTO.toLocaleString('es', { useGrouping: 'always' })} oro.`);
    const nombre = limpiarNombreHerm(m.nombre);
    if (!nombre) return this.no(s, 'El nombre debe tener de 3 a 20 letras o números.');
    // Los nombres que imitan al equipo quedan reservados, igual que en los personajes.
    // Palabra a palabra: si se juntan, 'del Duende' daba 'delduende' (contiene
    // 'elduende') y bloqueaba nombres normales. 'El Duende' y 'Duende Quest' se
    // buscan con sus espacios.
    const llanoHerm = nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    // La frase tambien con las letras que se confunden ('EI Duende', 'El Ðuende').
    const esqHerm = llanoHerm.replace(/[il1|!]/g, 'l').replace(/ð/g, 'd').replace(/[0ø]/g, 'o').replace(/3/g, 'e');
    const RE_FRASE = /(^| )el ?duende( |$)|duende ?quest/;
    if (!this.esDueno(s) && (nombre.split(' ').some(w => this.nombreReservado(w)) || this.nombrePremio(nombre) || RE_FRASE.test(llanoHerm) || RE_FRASE.test(esqHerm))) return this.no(s, 'Ese nombre está reservado.');
    // Palabra a palabra no se veria un telefono partido («Los 916 778 732»). Solo al fundar: las que ya existen no cambian.
    if (!this.esDueno(s) && (nombre.match(/\d/g) || []).length > 4) return this.no(s, 'Ese nombre lleva muchas cifras y parece un teléfono: usa 4 como máximo.');
    const clave = 'hn:' + nombre.toLowerCase();
    // Cerrojo: un doble toque (o dos peticiones seguidas) no cobra dos veces
    // ni deja una hermandad huerfana; tampoco dos jugadores el mismo nombre.
    this.hnFundando = this.hnFundando || new Set();
    if (s.fundando || this.hnFundando.has(clave)) return;
    s.fundando = true; this.hnFundando.add(clave);
    let h, id;
    try {
      if (await this.state.storage.get(clave)) return this.no(s, 'Ya existe una hermandad con ese nombre.');
      // Ni una que se vea igual ('Los Iobos', 'Los Lobós' junto a 'Los Lobos'): se compara
      // el esqueleto con las que ya hay (no hace falta migrar sus claves hn:).
      const esq = esqueleto(nombre);
      for (const k of (await this.state.storage.list({ prefix: 'hn:' })).keys()) if (esqueleto(k.slice(3)) === esq) return this.no(s, 'Ya existe una hermandad con un nombre igual o casi igual.');
      // Durante la espera pudo cambiar: se repite antes de cobrar.
      if (c.herm || c.oro < HERM_COSTO || s.cerrado) return;
      id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      h = { id, nombre, motd: '', creada: Date.now(), miembros: { [c.uid]: { n: c.nombre, lv: c.nivel, cl: c.clase || '', r: 'lider', desde: Date.now() } } };
      c.oro -= HERM_COSTO;
      c.herm = id;
      this.herms = this.herms || new Map();
      this.herms.set(id, h);
      await this.state.storage.put(clave, id);
      await this.guardarHerm(h);
    } finally { s.fundando = false; this.hnFundando.delete(clave); }
    await this.guardar(s);
    this.enviar(s, { t: 'herm', h: this.infoHerm(h) });
    this.enviar(s, { t: 'toast', m: `Hermandad <${nombre}> fundada. Invita a otros desde su marco o con «🛡 Hermandad» en la lista de conectados (Amigos / En línea).`, ok: true });
    this.refrescarApariencia(s);
    this.actualizarYo(s);
    this.revisarLogros(s);
  },

  async invitarHerm(s, m) {
    const h = await this.hermandad(s.c.herm);
    const r = this.rangoEn(h, s.c.uid);
    if (!h || !r) return this.no(s, 'No estás en una hermandad.');
    if (r === 'miembro') return this.no(s, 'Solo el líder y los oficiales pueden invitar.');
    if (Object.keys(h.miembros).length >= HERM_MAX) return this.no(s, `La hermandad ya tiene ${HERM_MAX} miembros.`);
    const t = this.sesiones.get(m.p | 0);
    if (!t || !t.c || t === s) return;
    if (t.c.herm) return this.no(s, `${t.c.nombre} ya está en una hermandad.`);
    // Quien te ignora no recibe tus invitaciones (respuesta neutra).
    if (meIgnora(t, s.c.uid)) return this.no(s, `${t.c.nombre} no acepta invitaciones tuyas.`);
    // No se pisa la invitacion pendiente de otra hermandad.
    if (t.invHerm && t.invHerm.hasta > Date.now() && t.invHerm.id !== h.id) return this.no(s, `${t.c.nombre} ya tiene una invitación pendiente.`);
    // Una invitacion cada 10 s a la misma persona (si no, se le inundaba de ventanas).
    s.invHT = s.invHT || {};
    if (Date.now() - (s.invHT[t.id] || 0) < 10000) return this.no(s, 'Espera un poco antes de volver a invitarlo.');
    s.invHT[t.id] = Date.now();
    t.invHerm = { id: h.id, de: s.c.nombre, hasta: Date.now() + INV_MS };
    this.enviar(t, { t: 'hermInv', nombre: h.nombre, de: s.c.nombre, ms: INV_MS });
    this.enviar(s, { t: 'toast', m: `📨 Invitaste a ${t.c.nombre} a <${h.nombre}>.` });
  },

  async respuestaHerm(s, m) {
    const inv = s.invHerm;
    s.invHerm = null;
    if (!m.si || !inv || inv.hasta < Date.now()) return;
    if (s.c.herm) return this.no(s, 'Ya estás en una hermandad.');
    const h = await this.hermandad(inv.id);
    if (!h) return this.no(s, 'Esa hermandad ya no existe.');
    await this.altaHerm(s, h);
  },
  // Alta comun (invitacion aceptada o hermandad abierta). 'desde' es ahora:
  // GESTA_ANTIG_MS sigue impidiendo cobrar la gesta recien entrado.
  async altaHerm(s, h) {
    if (Object.keys(h.miembros).length >= HERM_MAX) return this.no(s, 'La hermandad está llena.');
    const c = s.c;
    if (c.herm) return this.no(s, 'Ya estás en una hermandad.');
    h.miembros[c.uid] = { n: c.nombre, lv: c.nivel, cl: c.clase || '', r: 'miembro', desde: Date.now() };
    c.herm = h.id;
    await this.guardarHerm(h);
    await this.guardar(s);
    this.avisarHerm(h, `${c.nombre} se ha unido a la hermandad.`);
    this.enviarHerm(h);
    this.refrescarApariencia(s);
    this.actualizarYo(s);
    this.revisarLogros(s);
  },

  // ── HERMANDADES ABIERTAS ──
  // Los novatos no conocen a nadie: una hermandad abierta acepta a cualquiera
  // con un toque. Indice 'hAb' = { id: 1 } para listarlas sin leer todas.
  async cargarHAb() {
    if (!this.hAb) this.hAb = (await this.state.storage.get('hAb')) || {};
    return this.hAb;
  },
  async hermAbierta(s, m) {
    const h = await this.hermandad(s.c.herm);
    const r = this.rangoEn(h, s.c.uid);
    if (!h || !r) return this.no(s, 'No estás en una hermandad.');
    if (r === 'miembro') return this.no(s, 'Solo el líder y los oficiales pueden abrir la hermandad.');
    const v = !!m.v;
    if (v === !!h.abierta || this.esperaHerm(s)) return;
    h.abierta = v;
    const ab = await this.cargarHAb();
    if (v) ab[h.id] = 1; else delete ab[h.id];
    await this.state.storage.put('hAb', ab);
    await this.guardarHerm(h);
    this.avisarHerm(h, v ? `🔓 ${s.c.nombre} abrió la hermandad: cualquiera puede unirse.` : `🔒 ${s.c.nombre} cerró la hermandad: solo se entra por invitación.`);
    this.enviarHerm(h);
  },
  async hermUnirse(s, m) {
    const ahora = Date.now();
    if (ahora - (s.hermUnT || 0) < 3000) return this.no(s, 'Espera un momento.');
    s.hermUnT = ahora;
    if (s.c.herm) return this.no(s, 'Ya estás en una hermandad.');
    const id = String(m.id || '').slice(0, 20);
    const ab = await this.cargarHAb();
    const h = ab[id] && await this.hermandad(id);
    if (!h || !h.abierta) return this.no(s, 'Esa hermandad ya no acepta gente sin invitación.');
    if (s.cerrado || s.c.herm) return;
    await this.altaHerm(s, h);
    if (s.c.herm === h.id) this.enviar(s, { t: 'toast', ok: true, m: `🛡️ Te uniste a <${h.nombre}>. Escribe /h mensaje para saludar.` });
  },
  async hermAbiertas(s) {
    const ahora = Date.now();
    if (ahora - (s.hermAbT || 0) < 1000) return;
    s.hermAbT = ahora;
    const ab = await this.cargarHAb();
    const rh = await this.cargarRankHerm();
    const ids = Object.keys(ab).sort((a, b) => ((rh.l[b] || {}).p || 0) - ((rh.l[a] || {}).p || 0)).slice(0, 40);
    const l = [];
    for (const id of ids) {
      const h = await this.hermandad(id);
      if (!h) { delete ab[id]; continue; }
      const n = Object.keys(h.miembros).length;
      if (!h.abierta || n >= HERM_MAX) continue;
      l.push({ id, n: h.nombre, c: h.color | 0, m: n, p: this.gestaDe(h).p, on: this.conectadosHerm(h).length ? 1 : 0 });
    }
    l.sort((a, b) => b.p - a.p || b.on - a.on || b.m - a.m);
    this.enviar(s, { t: 'hermAbiertas', l: l.slice(0, 5) });
  },

  // Quitar a un miembro (por irse o por expulsion). Si se va el lider, el
  // mando pasa al oficial (o miembro) mas antiguo; si no queda nadie, se
  // disuelve y el nombre queda libre.
  async quitarDeHerm(h, uid, motivo) {
    const m = h.miembros[uid];
    if (!m) return;
    delete h.miembros[uid];
    const t = this.porUid.get(uid);
    if (t) { t.c.herm = null; t.sucio = true; this.enviar(t, { t: 'herm', h: null }); this.refrescarApariencia(t); this.actualizarYo(t); }
    else {
      const { s: t2, c } = await this.pjDe(uid);
      if (t2) { if (t2.c.herm === h.id) { t2.c.herm = null; t2.sucio = true; this.enviar(t2, { t: 'herm', h: null }); } }
      else if (c && c.herm === h.id) { c.herm = null; await this.state.storage.put('c:' + uid, c); }
    }
    const quedan = Object.entries(h.miembros);
    if (!quedan.length) {
      if (this.hermSucias) this.hermSucias.delete(h);
      await this.state.storage.delete('h:' + h.id);
      await this.state.storage.delete('hn:' + h.nombre.toLowerCase());
      this.herms.delete(h.id);
      if (h.abierta) this.cargarHAb().then(ab => { delete ab[h.id]; return this.state.storage.put('hAb', ab); }).catch(e => console.error('[MMO hAb]', e));
      if (this.chatHistH) this.chatHistH.delete(h.id);
      this.cargarRankHerm().then(rh => { if (!rh.l[h.id]) return; delete rh.l[h.id]; return this.state.storage.put('rankHerm', rh); }).catch(e => console.error('[MMO rankHerm]', e));
      return;
    }
    if (m.r === 'lider') {
      const nuevo = quedan.sort((a, b) => (a[1].r === 'oficial' ? 0 : 1) - (b[1].r === 'oficial' ? 0 : 1) || a[1].desde - b[1].desde)[0];
      nuevo[1].r = 'lider';
      this.avisarHerm(h, `👑 ${nuevo[1].n} es ahora el líder de la hermandad.`);
    }
    await this.guardarHerm(h);
    this.avisarHerm(h, motivo === 'expulsado' ? `🛡️ ${m.n} fue expulsado de la hermandad.` : `🛡️ ${m.n} dejó la hermandad.`);
    this.enviarHerm(h);
  },

  async salirHerm(s) {
    const h = await this.hermandad(s.c.herm);
    if (!h) return;
    await this.quitarDeHerm(h, s.c.uid, 'salio');
    this.enviar(s, { t: 'toast', m: '🛡️ Dejaste la hermandad.' });
  },

  // Los clientes solo conocen el id publico de cada miembro.
  uidDePub(h, p) { return h ? Object.keys(h.miembros).find(u => pub(u) === p) : null; },
  // Enfriamiento comun a color, MOTD y rangos: cada uno guarda la hermandad
  // entera y avisa a todos sus miembros (el color, ademas, a sus mapas).
  esperaHerm(s) {
    const ahora = Date.now();
    if (ahora - (s.hermT || 0) < 1500) { this.no(s, 'Espera un momento.'); return true; }
    s.hermT = ahora;
    return false;
  },

  async expulsarHerm(s, m) {
    const h = await this.hermandad(s.c.herm);
    const r = this.rangoEn(h, s.c.uid);
    const uid = this.uidDePub(h, m.uid);
    if (!h || !uid || uid === s.c.uid) return;
    const rt = h.miembros[uid].r;
    if (r === 'miembro' || rt === 'lider' || (r === 'oficial' && rt === 'oficial')) return this.no(s, 'No tienes rango para expulsar a ese miembro.');
    await this.quitarDeHerm(h, uid, 'expulsado');
  },

  async rangoHerm(s, m) {
    const h = await this.hermandad(s.c.herm);
    const uid = this.uidDePub(h, m.uid);
    if (!h || this.rangoEn(h, s.c.uid) !== 'lider' || !uid || uid === s.c.uid) return;
    if (m.r === h.miembros[uid].r || this.esperaHerm(s)) return;
    if (m.r === 'lider') {
      h.miembros[s.c.uid].r = 'oficial';
      h.miembros[uid].r = 'lider';
      this.avisarHerm(h, `👑 ${h.miembros[uid].n} es ahora el líder de la hermandad.`);
    } else if (m.r === 'oficial' || m.r === 'miembro') {
      h.miembros[uid].r = m.r;
      this.avisarHerm(h, `🛡️ ${h.miembros[uid].n} ahora es ${m.r}.`);
    } else return;
    await this.guardarHerm(h);
    this.enviarHerm(h);
  },

  // Color de la hermandad (solo el lider). Se ve al momento en todos.
  async colorHerm(s, m) {
    const h = await this.hermandad(s.c.herm);
    if (!h || this.rangoEn(h, s.c.uid) !== 'lider') return;
    const i = m.i | 0;
    if (i < 0 || i >= HERM_COLORES.length || i === (h.color | 0)) return;
    if (this.esperaHerm(s)) return;
    h.color = i;
    await this.guardarHerm(h);
    this.enviarHerm(h);
    for (const x of this.conectadosHerm(h)) this.aClave(x.k, { t: 'pa', ...this.infoApariencia(x) });
  },
  async motdHerm(s, m) {
    const h = await this.hermandad(s.c.herm);
    const r = this.rangoEn(h, s.c.uid);
    if (!h || !r || r === 'miembro') return;
    // El MOTD sale en el chat de hermandad: un silenciado tampoco puede usarlo.
    const mudo = this.silenciado ? this.silenciado(s) : 0;
    if (mudo) return this.no(s, `🔇 Estás silenciado por un moderador ${Math.ceil((mudo - Date.now()) / 60000)} min más.`);
    if (this.esperaHerm(s)) return;
    const motd = String(m.m || '').replace(/[\u0000-\u001f\u007f­͏ᅟᅠ᠎​-‏‪-‮⁠-⁯ㅤ﻿]/g, '').trim().slice(0, 140);
    // El mensaje del dia sale a toda la hermandad: el mismo filtro que el chat.
    if (!(this.esDueno && this.esDueno(s)) && (riesgoEstafa(motd) || riesgoContacto(motd))) return this.no(s, '🛡 Por seguridad no se permiten direcciones de cartera, enlaces, cobros, teléfonos ni frases semilla.');
    h.motd = motd;
    await this.guardarHerm(h);
    this.avisarHerm(h, `📜 Nuevo mensaje del día: ${h.motd || '(vacío)'}`);
    this.enviarHerm(h);
  },

  async verHerm(s) {
    const h = await this.hermandad(s.c.herm);
    this.enviar(s, { t: 'herm', h: h ? this.infoHerm(h) : null });
  },

  chatHermandad(s, base) {
    const h = this.herms && this.herms.get(s.c.herm);
    if (!h) return this.no(s, 'No estás en una hermandad.');
    const txt = JSON.stringify({ ...base, canal: 'hermandad' });
    for (const x of this.conectadosHerm(h)) if (!meIgnora(x, s.c.uid)) this.enviar(x, txt);
    // Para los miembros que entren luego (social.js, enviarHistorialChat).
    this.chatHistH = this.chatHistH || new Map();
    if (!this.chatHistH.has(h.id)) this.chatHistH.set(h.id, []);
    this.anotarChat(this.chatHistH.get(h.id), s, base, 'hermandad', 10);
  },

  // ── GESTA SEMANAL ──
  // h.gesta = { sem, p: puntos de todos, c: { uid: puntos propios } }. Vive
  // en memoria y se guarda cada 30 s (guardarHermsSucias) o al pasar un
  // nivel. c.gestaCob = { sem, n }: niveles ya cobrados esa semana.
  gestaDe(h) {
    const sem = semanaUTC();
    if (!h.gesta || h.gesta.sem !== sem) h.gesta = { sem, p: 0, c: {} };
    return h.gesta;
  },
  puntoGesta(s, tipo) {
    const id = s.c.herm;
    const h = id && this.herms && this.herms.get(id);
    if (!h || !h.miembros[s.c.uid]) return;
    const G = this.gestaDe(h);
    const pts = GESTA_PUNTOS[tipo] || 0;
    if (!pts) return;
    const antes = G.p, mioAntes = G.c[s.c.uid] || 0;
    G.p += pts;
    G.c[s.c.uid] = mioAntes + pts;
    (this.hermSucias = this.hermSucias || new Set()).add(h);
    const n0 = GESTA_UMBRALES.filter(u => antes >= u).length, n1 = GESTA_UMBRALES.filter(u => G.p >= u).length;
    if (n1 > n0) {
      this.avisarHerm(h, `Gesta semanal: ${GESTA_NOMBRES[n1 - 1]} conseguido. Quien aportó ${GESTA_MIN}+ puntos cobra su oro.`);
      for (const x of this.conectadosHerm(h)) this.cobrarGesta(x, h);
      this.enviarHerm(h);
      this.guardarHerm(h);
      this.anotarRankHerm([h]);
      this.hermSucias.delete(h);
    } else if (n1 && G.c[s.c.uid] >= GESTA_MIN && (!s.c.gestaCob || s.c.gestaCob.sem !== G.sem || s.c.gestaCob.n < n1)) this.cobrarGesta(s, h);
  },
  // Cobra los niveles de la gesta de esta semana que aun no cobro (si aporto
  // lo minimo). Se mira al pasar un nivel, al llegar al minimo y al entrar.
  cobrarGesta(s, h) {
    const c = s.c;
    if (!h || !h.miembros[c.uid]) return;
    const G = this.gestaDe(h);
    if ((G.c[c.uid] || 0) < GESTA_MIN) return;
    // Hay que llevar un tiempo en la hermandad (si no, entrar a una que ya
    // llego al Oro y aportar 20 puntos cobraba todo). Se cobra mas tarde.
    if (Date.now() - (h.miembros[c.uid].desde || 0) < GESTA_ANTIG_MS) return;
    const n = GESTA_UMBRALES.filter(u => G.p >= u).length;
    if (!c.gestaCob || c.gestaCob.sem !== G.sem) c.gestaCob = { sem: G.sem, n: 0 };
    let oro = 0;
    while (c.gestaCob.n < n) {
      oro += premioGesta(c.gestaCob.n, c.nivel).oro;
      c.gestaCob.n++;
      if (c.gestaCob.n === GESTA_UMBRALES.length) c.gestaOro = (c.gestaOro || 0) + 1;
    }
    if (!oro) return;
    c.oro += oro;
    s.sucio = true;
    this.enviar(s, { t: 'toast', ok: true, m: `🏆 Gesta de <${h.nombre}>: +${oro.toLocaleString('es', { useGrouping: 'always' })} oro.` });
    this.revisarLogros(s);
    this.actualizarYo(s);
  },
  guardarHermsSucias(ahora) {
    if (!this.hermSucias || !this.hermSucias.size || ahora - (this.hermGuardT || 0) < 30000) return;
    // Al vaciarse el mundo llega Infinity (guardar ya): no se guarda como hora,
    // o el resto de la vida del objeto ya no se guardarian las gestas cada 30 s.
    this.hermGuardT = Number.isFinite(ahora) ? ahora : 0;
    const vivas = [...this.hermSucias].filter(h => this.herms && this.herms.get(h.id) === h && Object.keys(h.miembros).length);
    for (const h of vivas) this.guardarHerm(h);
    this.hermSucias.clear();
    this.anotarRankHerm(vivas);
  },

  // Ranking semanal de hermandades por puntos de la gesta: 'rankHerm' =
  // { sem, l: { id: { n, p, m } } }. Se pone al dia al guardar las gestas.
  async cargarRankHerm() {
    if (!this.rh) { this.rhP = this.rhP || this.state.storage.get('rankHerm').catch(e => { this.rhP = null; throw e; }); const r = await this.rhP; if (!this.rh) this.rh = r || { sem: semanaUTC(), l: {} }; }
    if (this.rh.sem !== semanaUTC()) this.rh = { sem: semanaUTC(), l: {} };
    return this.rh;
  },
  anotarRankHerm(hs) {
    if (!hs.length) return;
    this.cargarRankHerm().then(rh => {
      for (const h of hs) { const G = this.gestaDe(h); if (G.p > 0) rh.l[h.id] = { n: h.nombre, p: G.p, m: Object.keys(h.miembros).length }; }
      return this.state.storage.put('rankHerm', rh);
    }).catch(e => console.error('[MMO rankHerm]', e));
  },
  async topHerm() {
    const rh = await this.cargarRankHerm();
    return Object.entries(rh.l).sort((a, b) => b[1].p - a[1].p);
  },

  // Nivel nuevo: su ficha en la hermandad se pone al dia.
  hermSubioNivel(s) {
    const h = this.herms && this.herms.get(s.c.herm);
    if (h && h.miembros[s.c.uid]) {
      h.miembros[s.c.uid].lv = s.c.nivel; this.guardarHerm(h);
      // Lo celebra la hermandad (por debajo del nivel de fundar, cada 5: se sube muy rapido).
      if (s.c.nivel >= HERM_NIVEL || s.c.nivel % 5 === 0) this.avisarHerm(h, `🎉 ${s.c.nombre} subió al nivel ${s.c.nivel}.`, s);
    }
  },
};
