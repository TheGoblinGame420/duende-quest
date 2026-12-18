// v500: ASALTOS a la base 3D. Oleadas de monstruos que golpean el muro de tu casa (la casa es refugio
// mientras el muro aguante: refugio3 en casa.js). Reglas y números en mmo/js/casa.js (ASALTO).
// Todo lo decide el servidor: cuándo llegan, dónde, la vida del muro (c.casa.mu), el premio y la reparación.
// Premio: oro y materiales de obra. Nunca mTON ni nada de dinero.
import { MAPAS, MONSTRUOS } from '../../mmo/js/data.js';
import { ASALTO, BASE3D, baseCentro, casaGeo, muroMax, muroVida, asaltantesPorOla, PUAS, sitiosPuas, PIEZAS, PIEZAS_MAX, piezasDe, huecoPieza, dentroPieza, mundoABase, baseAMundo, PLANOS, PLANO_PROB } from '../../mmo/js/casa.js';
import { MUNDO, alturaEn, zonaEn } from '../../mmo/js/mundo3d.js';

const K3 = 'mundo3d';
const r1 = v => Math.round(v * 10) / 10;

export const Asaltos = {
  infoMuro(k) { return { mu: Math.ceil(muroVida(k)), mx: muroMax(k), pu: this.puasDe(k).slice(), pz: piezasDe(k).map(p => [p[0], p[1], p[2], p[3], Math.ceil(p[4])]) }; },
  // Cada tick del 3D: tiradas para que empiece uno y avance de los que están en curso.
  tickAsaltos3d(ahora, jugadores) {
    for (const s of jugadores) {
      if (!s.c) continue;
      if (s.asalto) { this.pasoAsalto(s, ahora); if (s.asalto) { this.puasTick(s, ahora); this.torresTick(s, ahora); } continue; }
      if (s.c.casa && (s.c.casa.pu || s.c.casa.pz) && s.m3 && !s.i3 && ahora >= (s.puaT || 0)) { s.puaT = ahora + 250; if (this.enBase3d(s)) { this.puasTick(s, ahora); this.torresTick(s, ahora); } }   // v505: también fuera de los asaltos (v509: y las torres)
      if (s.muerto || s.i3 || (s.c.nivel | 0) < ASALTO.nv || ahora < (s.asTir || 0)) continue;
      s.asTir = ahora + ASALTO.tiradaMs;
      if (!s.c.casa || !this.enBase3d(s)) continue;
      const k = this.casaDe(s.c);
      if (ahora < (k.asT || 0) + ASALTO.cadaMs) continue;
      if (Math.random() < ASALTO.prob) this.iniciarAsalto(s, ahora);
    }
  },
  // Empieza un asalto (solo, o pedido con el botón «¡Que vengan!»).
  iniciarAsalto(s, ahora) {
    const k = this.casaDe(s.c);
    if (!Number.isFinite(k.mu)) k.mu = muroMax(k);
    k.asT = ahora; s.sucio = true;
    s.asalto = { pAb: false, ola: 0, ids: [], prox: ahora + ASALTO.avisoMs, fin: ahora + ASALTO.avisoMs + ASALTO.duraMs, roto: muroVida(k) <= 0 };
    this.enviar(s, { t: 'asalto', a: 'aviso', ms: ASALTO.avisoMs, ...this.infoMuro(k) });
    if (this.avisoAsaltoHerm) this.avisoAsaltoHerm(s);   // v512: la hermandad se entera
    this.enviar(s, { t: 'aviso', m: `⚠️ ¡Se acerca un asalto a tu base! ${ASALTO.oleadas} oleadas de monstruos van a golpear tu casa. Entra: las paredes los paran y desde dentro les pegas a través del muro. Si lo rompen, entran.` });
  },
  // Dónde aparecen: a 26-34 m del centro de la base, en tierra firme y fuera del pueblo.
  puntoAsalto(k) {
    const b = baseCentro(k);
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * Math.PI * 2, d = 26 + Math.random() * 8, x = b.x + Math.cos(a) * d, z = b.z + Math.sin(a) * d;
      if (Math.abs(x) > MUNDO.borde - 5 || Math.abs(z) > MUNDO.borde - 5) continue;
      if (alturaEn(x, z) > MUNDO.agua + 0.5 && zonaEn(x, z) !== 'pueblo') return { x, z };
    }
    return { x: b.x + 28, z: b.z };
  },
  tiposAsalto(k) {
    const b = baseCentro(k), z = zonaEn(b.x, b.z), M = MAPAS[z];
    const l = (M && M.monstruos || []).filter(id => MONSTRUOS[id] && !MONSTRUOS[id].jefe);
    return l.length ? l : ['goblin_normal'];
  },
  pasoAsalto(s, ahora) {
    const A = s.asalto, k = this.casaDe(s.c), b = baseCentro(k), W = this.iniciar3d();
    if (!s.m3 || s.i3 || Math.hypot(s.p.x - b.x, s.p.z - b.z) > ASALTO.lejos) return this.finAsalto(s, false, 'Te alejaste de tu base: los asaltantes se retiran.');
    if (ahora > A.fin) return this.finAsalto(s, false, 'Los asaltantes se retiran con el día. ¡La próxima vez ve por ellos!');
    A.ids = A.ids.filter(id => { const o = W.mons.get(id); return o && !o.muere; });
    if (A.ids.length) return;
    if (A.ola >= ASALTO.oleadas) return this.finAsalto(s, true);
    if (!A.prox) { A.prox = ahora + ASALTO.entreMs; this.enviar(s, { t: 'asalto', a: 'pausa', ms: ASALTO.entreMs, ola: A.ola }); return; }
    if (ahora < A.prox) return;
    A.ola++; A.prox = 0;
    const tipos = this.tiposAsalto(k), n = asaltantesPorOla(s.c.nivel) + (A.ola === ASALTO.oleadas ? 1 : 0), nv = Math.max(1, s.c.nivel | 0);
    for (let i = 0; i < n; i++) {
      const p = this.puntoAsalto(k), tipo = tipos[(Math.random() * tipos.length) | 0];
      const o = this.crearEspecial3d(tipo, r1(p.x), r1(p.z), { zona: zonaEn(p.x, p.z), nv, hpX: 0.9, agresivo: true, ex: { asalto: s.c.uid }, expira: A.fin + 30e3 });
      A.ids.push(o.id);
    }
    this.enviar(s, { t: 'asalto', a: 'ola', ola: A.ola, de: ASALTO.oleadas, n, ...this.infoMuro(k) });
    this.enviar(s, { t: 'aviso', m: `⚔️ Oleada ${A.ola} de ${ASALTO.oleadas}: ${n} monstruos van por tu casa.` });
  },
  finAsalto(s, ok, txt) {
    const A = s.asalto; s.asalto = null;
    const W = this.iniciar3d(), k = this.casaDe(s.c);
    if (A) for (const id of A.ids) { const o = W.mons.get(id); if (o && !o.muere) { W.mons.delete(id); this.aClave(K3, { t: 'md3', id, huye: 1 }); } }
    let oro = 0;
    if (ok) {
      oro = ASALTO.premio.oroNv * Math.max(1, s.c.nivel | 0);
      s.c.oro = (s.c.oro || 0) + oro;
      for (const [id, n] of Object.entries(ASALTO.premio.mt)) k.mt[id] = Math.min(99999, (k.mt[id] || 0) + n);
      s.c.asaltosOk = (s.c.asaltosOk | 0) + 1;
      if (this.premioAyudaHerm) this.premioAyudaHerm(s, oro, baseCentro(k), ASALTO.lejos);   // v512
    }
    s.sucio = true;
    const pm = Object.entries(ASALTO.premio.mt).map(([id, n]) => n + ' ' + id + (n > 1 ? 's' : '')).join(', ');
    this.enviar(s, { t: 'asalto', a: 'fin', ok: ok ? 1 : 0, oro, ...this.infoMuro(k) });
    this.patioCambio(s, ok ? `🏆 ¡Defendiste tu base! +${oro} oro y ${pm} para el taller.` : (txt || 'El asalto terminó.'));
  },
  // Golpe de un asaltante al muro (lo llama ia3d cuando no tiene a quién morder fuera).
  golpeMuro(o, ahora) {
    const s = this.porUid.get(o.ex3.asalto);
    if (!s || !s.c || !s.asalto) { o.expira = ahora; return; }
    const k = this.casaDe(s.c);
    const antes = muroVida(k);
    if (antes <= 0) return;
    k.mu = Math.max(0, antes - ASALTO.golpe); s.sucio = true;
    this.enviar(s, { t: 'asalto', a: 'golpe', id: o.id, ...this.infoMuro(k) });
    if (k.mu <= 0) {
      this.enviar(s, { t: 'aviso', m: '💥 ¡Rompieron el muro de tu casa! Ya no estás a salvo dentro: sal a pelear o repáralo (adobe y tablas).' });
      this.enviar(s, this.infoPatio(s.c, s));
    }
  },
  // A dónde va un asaltante: al punto del muro de la casa más cercano (por fuera).
  metaAsalto(o) {
    const s = this.porUid.get(o.ex3.asalto);
    if (!s || !s.c) return null;
    const g = casaGeo(this.casaDe(s.c)), l = g.local(o.x, o.z), w = g.W / 2 + 0.55, d = g.D / 2 + 0.55;
    let lx = Math.max(-w, Math.min(w, l.lx)), lz = Math.max(-d, Math.min(d, l.lz));
    if (Math.abs(lx) < w && Math.abs(lz) < d) { if (w - Math.abs(lx) < d - Math.abs(lz)) lx = Math.sign(lx || 1) * w; else lz = Math.sign(lz || 1) * d; }
    return g.mundo(lx, lz);
  },
  // v501: función (x, z) → ¿choca con la casa? para el monstruo o (asaltante, o el que persigue a su dueño). null si no hay casa que mirar.
  muroBloqueo(o, presa) {
    const uid = (o.ex3 && o.ex3.asalto) || (presa && presa.c && presa.c.casa && presa.c.uid);
    if (!uid) return null;
    const s = (presa && presa.c && presa.c.uid === uid) ? presa : this.porUid.get(uid);
    if (!s || !s.c || !s.c.casa) return null;
    const k = this.casaDe(s.c), b = baseCentro(k);
    if (Math.hypot(o.x - b.x, o.z - b.z) > 40) return null;
    const pz = piezasDe(k).filter(p => p[4] > 0), muro = muroVida(k) > 0;   // v509: las piezas paran aunque el muro esté roto
    if (!muro && !pz.length) return null;   // muro roto y sin piezas: se entra
    const g = casaGeo(k), w = g.W / 2 + 0.35, d = g.D / 2 + 0.35, abierta = !!(s.asalto && s.asalto.pAb);
    // v502: con la puerta abierta en un asalto, por el hueco de la puerta (al frente, +z) se pasa.
    const f = (x, z) => {
      if (muro) { const l = g.local(x, z); if (Math.abs(l.lx) < w && Math.abs(l.lz) < d && !(abierta && Math.abs(l.lx) < ASALTO.puertaAncho / 2 && l.lz > 0)) return true; }
      if (pz.length) { const l = mundoABase(b, x, z); for (const p of pz) if (dentroPieza(p, l.dx, l.dz, .35)) { f.pz = k.pz.indexOf(p); return true; } }
      return false;
    };
    f.pz = -1;
    return f;
  },
  // v502: la puerta de la casa. Se cierra sola al empezar el asalto; abierta, deja pasar a los monstruos y ya no estás a salvo dentro.
  puertaCasa(s, m) {
    if (!s.asalto) return;
    s.asalto.pAb = !m.c;
    this.enviar(s, { t: 'asalto', a: 'puerta', ab: s.asalto.pAb ? 1 : 0, ...this.infoMuro(this.casaDe(s.c)) });
  },
  metaAsaltoCentro(o) { const s = this.porUid.get(o.ex3.asalto); return s && s.c ? casaGeo(this.casaDe(s.c)).centro : null; },
  // «¡Que vengan!»: pedir el asalto tú mismo (en tu base, Nv 5+, 5 min después del último).
  pedirAsalto(s) {
    const k = this.casaDe(s.c), ahora = Date.now();
    if ((s.c.nivel | 0) < ASALTO.nv) return this.no(s, `Los asaltos empiezan en el Nv ${ASALTO.nv}.`);
    if (s.asalto) return this.no(s, 'Ya hay un asalto en marcha.');
    const falta = (k.asT || 0) + ASALTO.pedirMs - ahora;
    if (falta > 0) return this.no(s, `Tus defensas aún se recuperan: espera ${Math.ceil(falta / 60000)} min.`);
    this.iniciarAsalto(s, ahora);
  },
  // v503: trampas de púas. pu[i] = usos que le quedan al sitio i (0 = vacío).
  puasDe(k) { if (!Array.isArray(k.pu)) k.pu = []; k.pu = Array.from({ length: PUAS.sitios }, (_, i) => Math.max(0, Math.min(PUAS.usos, Math.floor(Number(k.pu[i])) || 0))); return k.pu; },
  // m.i (opcional, v505): el sitio exacto (lo manda el 3D al pulsar E junto a él). Una gastada se «afila»: vuelve a 12 usos.
  ponerPua(s, m) {
    const k = this.casaDe(s.c), pu = this.puasDe(k);
    if ((k.mt.pua || 0) < 1) return this.no(s, 'No tienes trampas de púas: hazlas en el Taller (4 madera y 3 mineral cada una).');
    let i = m && Number.isInteger(m.i) && m.i >= 0 && m.i < PUAS.sitios ? m.i : -1;
    if (i >= 0) { if (pu[i] >= PUAS.usos) return this.no(s, 'Esa trampa está entera.'); }
    else {
      i = pu.findIndex(u => u <= 0);
      if (i < 0) { const mn = Math.min(...pu); if (mn >= PUAS.usos) return this.no(s, 'Ya tienes las ' + PUAS.sitios + ' trampas puestas y enteras.'); i = pu.indexOf(mn); }
    }
    const afilar = pu[i] > 0;
    k.mt.pua -= 1; pu[i] = PUAS.usos;
    this.enviar(s, { t: 'asalto', a: 'puaPuesta', i, ...this.infoMuro(k) });
    this.patioCambio(s, afilar ? '🪤 Afilaste la trampa de púas: vuelve a estar entera.' : '🪤 Pusiste una trampa de púas junto al muro (' + pu.filter(u => u > 0).length + '/' + PUAS.sitios + ').');
  },
  puasTick(s, ahora) {
    const k = this.casaDe(s.c), pu = this.puasDe(k);
    if (!pu.some(u => u > 0)) return;
    const W = this.iniciar3d(), g = casaGeo(k), sit = sitiosPuas(g.W, g.D), A = s.asalto, c0 = g.centro;
    // En un asalto, sus asaltantes; fuera de él, los monstruos que persiguen al dueño cerca de su casa.
    const lista = A ? A.ids.map(id => W.mons.get(id)) : [...W.mons.values()].filter(o => o.obj === s.id && Math.abs(o.x - c0.x) < 12 && Math.abs(o.z - c0.z) < 12);
    let cambio = false;
    for (const o of lista) {
      if (!o || o.muere) continue;
      if (ahora < (o.puaT || 0)) continue;
      const l = g.local(o.x, o.z);
      const i = sit.findIndex(([x, z], j) => pu[j] > 0 && Math.hypot(l.lx - x, l.lz - z) < PUAS.radio);
      if (i < 0) continue;
      o.puaT = ahora + PUAS.cadaMs; o.puaLento = ahora + PUAS.lentoMs;
      const d = this.danar3d(o, Math.max(PUAS.min, Math.round(o.max * PUAS.pct)), s);
      pu[i]--; cambio = true;
      this.aCerca3d(o, { t: 'at3', p: s.id, tg: o.id, d, c: 0, dot: 1 });
      if (o.muere) this.enviar(s, { t: 'toast', ok: true, m: '🪤 ¡Tu trampa acabó con ' + ((MONSTRUOS[o.k] || {}).nombre || 'un monstruo') + '!' });
      this.enviar(s, { t: 'asalto', a: 'pua', i, u: pu[i], id: o.id, ...this.infoMuro(k) });
    }
    if (cambio) s.sucio = true;
  },
  // v509: PIEZAS. { t: 'patio', a: 'pieza', b: 'poner' | 'quitar' | 'reparar', tipo, dx, dz, ry, i }
  pieza(s, m) {
    const k = this.casaDe(s.c), b = String(m.b || ''), pz = k.pz = piezasDe(k);
    if (b === 'poner') {
      const tipo = String(m.tipo || ''), P = PIEZAS[tipo]; if (!P) return;
      if (P.plano && !(s.c.planos && s.c.planos[tipo])) return this.no(s, 'Necesitas el plano de ' + P.nombre.toLowerCase() + ': lo sueltan los jefes.');   // v510
      const dx = Math.round(+m.dx * 10) / 10, dz = Math.round(+m.dz * 10) / 10, ry = Math.round(+m.ry * 100) / 100;
      if (![dx, dz, ry].every(Number.isFinite)) return;
      if (pz.length >= PIEZAS_MAX) return this.no(s, 'Ya tienes ' + PIEZAS_MAX + ' piezas: quita alguna primero.');
      const mal = huecoPieza(tipo, dx, dz, k); if (mal) return this.no(s, mal);
      const f = Object.keys(P.pide).filter(x => (k.mt[x] || 0) < P.pide[x]);
      if (f.length) return this.no(s, 'Para ' + P.nombre.toLowerCase() + ' te falta material de obra (hazlo en el Taller).');
      for (const x in P.pide) k.mt[x] -= P.pide[x];
      pz.push([tipo, dx, dz, ry, P.vida]);
      return this.patioCambio(s, '🧱 ' + P.nombre + ' colocada (' + pz.length + '/' + PIEZAS_MAX + ').');
    }
    const i = m.i | 0, p = pz[i]; if (!p) return;
    const P = PIEZAS[p[0]];
    if (b === 'quitar') {
      if (s.asalto) return this.no(s, 'No en pleno asalto.');
      pz.splice(i, 1);
      for (const x in P.pide) k.mt[x] = (k.mt[x] || 0) + Math.floor(P.pide[x] / 2);
      return this.patioCambio(s, '↩ Quitaste ' + P.nombre.toLowerCase() + ' (te devuelve la mitad del material).');
    }
    if (b === 'reparar') {
      if (p[4] >= P.vida) return this.no(s, 'Esa pieza está entera.');
      const cuesta = {}; for (const x in P.pide) cuesta[x] = Math.ceil(P.pide[x] / 2);
      if (Object.keys(cuesta).some(x => (k.mt[x] || 0) < cuesta[x])) return this.no(s, 'Para reparar ' + P.nombre.toLowerCase() + ' necesitas ' + Object.entries(cuesta).map(([x, n]) => n + ' ' + x).join(' y ') + '.');
      for (const x in cuesta) k.mt[x] -= cuesta[x];
      p[4] = P.vida;
      return this.patioCambio(s, '🔨 ' + P.nombre + ' reparada.');
    }
  },
  // Un asaltante bloqueado por una pieza la golpea (mismo golpe que al muro). A 0 de vida cae.
  golpePieza(o, i, ahora) {
    const s = this.porUid.get(o.ex3 && o.ex3.asalto); if (!s || !s.c) return;
    const k = this.casaDe(s.c), p = k.pz && k.pz[i]; if (!p || p[4] <= 0) return;
    p[4] = Math.max(0, p[4] - ASALTO.golpe); s.sucio = true;
    if (p[4] <= 0) {
      k.pz.splice(i, 1);
      this.enviar(s, { t: 'aviso', m: '💥 ¡Derribaron tu ' + PIEZAS[p[0]].nombre.toLowerCase() + '!' });
      return this.enviar(s, this.infoPatio(s.c, s));
    }
    this.enviar(s, { t: 'asalto', a: 'pzGolpe', i, v: Math.ceil(p[4]), id: o.id, ...this.infoMuro(k) });
  },
  // Torres de flechas: cada una dispara al enemigo más cercano a su alcance (asaltantes, o quien persiga al dueño).
  torresTick(s, ahora) {
    const k = this.casaDe(s.c), pz = piezasDe(k), tor = pz.filter(p => PIEZAS[p[0]].tiro && p[4] > 0);
    if (!tor.length) return;
    const W = this.iniciar3d(), b = baseCentro(k), A = s.asalto;
    const lista = (A ? A.ids.map(id => W.mons.get(id)) : [...W.mons.values()].filter(o => o.obj === s.id && Math.hypot(o.x - b.x, o.z - b.z) < BASE3D.r + 6)).filter(o => o && !o.muere);
    if (!lista.length) return;
    s.torT = s.torT || {};
    for (const p of tor) {
      const i = k.pz.indexOf(p), T = PIEZAS[p[0]].tiro; if (ahora < (s.torT[i] || 0)) continue;
      const w = baseAMundo(b, p[1], p[2]);
      let mej = null, dm = T.r; for (const o of lista) { const d = Math.hypot(o.x - w.x, o.z - w.z); if (d < dm) { dm = d; mej = o; } }
      if (!mej) continue;
      s.torT[i] = ahora + T.cadaMs;
      // v510: la torre de fuego quema a todos los que estén cerca del blanco (area).
      const blancos = T.area ? lista.filter(o => !o.muere && Math.hypot(o.x - mej.x, o.z - mej.z) <= T.area) : [mej];
      for (const o of blancos) { const d = this.danar3d(o, Math.max(T.min, Math.round(o.max * T.pct)), s); this.aCerca3d(o, { t: 'at3', p: s.id, tg: o.id, d, c: 0, dot: 1 }); }
      this.enviar(s, { t: 'asalto', a: 'flecha', i, id: mej.id, x: r1(w.x), z: r1(w.z), f: T.area ? 1 : 0 });
      if (mej.muere) this.enviar(s, { t: 'toast', ok: true, m: '🏹 ¡Tu torre abatió a ' + ((MONSTRUOS[mej.k] || {}).nombre || 'un monstruo') + '!' });
    }
  },
  // v510: plano de un jefe. Al vencerlo (con el 10 % del daño o más) hay una probabilidad de llevarte uno que no tengas.
  darPlano(s, o) {
    const c = s.c, falta = Object.keys(PLANOS).filter(id => !(c.planos && c.planos[id]));
    if (!falta.length) return;
    const p = o.mundial3 || o.guardian ? PLANO_PROB.mundial : o.cueva ? PLANO_PROB.cueva : PLANO_PROB.comun;
    if (Math.random() >= p) return;
    const id = falta[Math.floor(Math.random() * falta.length)];
    c.planos = { ...(c.planos || {}), [id]: 1 }; s.sucio = true;
    this.enviar(s, { t: 'aviso', m: '📜 ¡Plano conseguido: ' + PLANOS[id] + '! Constrúyelo en tu base (Mi base → Construir pieza por pieza).' });
    this.enviar(s, { t: 'plano', id, n: PLANOS[id] });
  },
  // Reparar el muro: adobe y tablas del taller (25 % de la vida por vez).
  repararMuro(s) {
    const k = this.casaDe(s.c), mx = muroMax(k), v = muroVida(k), R = ASALTO.reparar;
    if (v >= mx) return this.no(s, 'Tu muro está entero.');
    if ((k.mt.adobe || 0) < R.adobe || (k.mt.tabla || 0) < R.tabla) return this.no(s, `Para reparar necesitas ${R.adobe} adobe y ${R.tabla} tabla (hazlos en el Taller).`);
    k.mt.adobe -= R.adobe; k.mt.tabla -= R.tabla;
    k.mu = Math.min(mx, v + Math.round(mx * R.pct));
    if (s.asalto) this.enviar(s, { t: 'asalto', a: 'golpe', ...this.infoMuro(k) });
    this.patioCambio(s, `🧱 Muro reparado: ${Math.ceil(k.mu)}/${mx}.`);
  },
};
