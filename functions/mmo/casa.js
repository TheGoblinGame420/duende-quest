// ═══════════════════════════════════════════════════════
// DUENDE QUEST ONLINE — LA CASA DEL DUENDE (v485, 15-dic-2026)
//
// Dueño: «haz la casa del duende… que sea sostenible en el juego». Se mezcla en MmoWorld (Object.assign).
// Cada duende tiene su casa en CLASSIC: mapa 'casa', clave 'casa#<uid>' (cada casa es su propio mundo).
// Mensaje { t: 'casa', a }:
//   'ir'                 → a tu casa (desde cualquier sitio del 2D que no sea mazmorra/torre/coliseo)
//   'visitar', n         → a la casa de un duende EN LÍNEA (por nombre)
//   'comprar', id        → paga oro + materiales y lo coloca donde estás (en tu casa)
//   'poner', id          → coloca uno guardado donde estás · 'quitar', i → lo guarda
//   'vender', id         → vende uno guardado por el 40 % del oro (los materiales no vuelven)
//   'ampliar'            → sube la casa de nivel · 'like' → ❤ a la casa que visitas (1 por casa y día)
// Datos y precios: mmo/js/casa.js. Nada de dinero real, mTON ni $DUENDE.
// ═══════════════════════════════════════════════════════
import { NOVATO_NV, MAPAS, limpiarNombre, RANURAS, nombreItem } from '../../mmo/js/data.js';
import { dentroCasa, casaGeo, muroVida, muroMax, CASA, CASA_NIVELES, CASA_NV_MAX, MUEBLES, confortCasa, bendicionDe, BENDICION, PATIO, ESTRUCTURAS, depositoDe, costoEstructura, BASE3D, BASE_LEJOS, BASE_MOVER_MS, BASE_IDS, baseCentro, BASE_DEF, PARCELA, ARMERO, armeroMax, BANCO, parcelaChoca, posEstr, baseAMundo, huecoEstr, sitioBase, OBRA_MAT, OBRA_IDS, TALLER_MAX, PARTES, PARTE_IDS, BONO_CASA, confortBase, VISITA_LISTA, CAMA_REV, camaRevivir, SUPERV, HERR, HERR_NV, herrNv, piezasDe, BOLSA, COFRE_MATS } from '../../mmo/js/casa.js';
import { MUNDO, alturaEn, pendienteEn, zonaEn, esNoche } from '../../mmo/js/mundo3d.js';
import { NIVEL_MAX, nombreCriatura, xpParaSubir, DESCANSO_MAX, MATERIALES } from '../../mmo/js/data.js';

const hoyLima = () => new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10);
const clampX = x => Math.max(CASA.minX, Math.min(CASA.maxX, Math.round(x)));
const PROHIBIDO = new Set(['coliseo']);

export const Casa = {
  casaDe(c) {
    let k = c.casa;
    if (!k || typeof k !== 'object') k = c.casa = {};
    if (!(k.nv >= 1 && k.nv <= CASA_NV_MAX)) k.nv = 1;
    if (!Array.isArray(k.m)) k.m = [];
    k.m = k.m.filter(p => p && MUEBLES[p.id] && Number.isFinite(p.x)).slice(0, CASA_NIVELES[CASA_NV_MAX].huecos);
    if (!k.g || typeof k.g !== 'object') k.g = {};
    for (const id in k.g) if (!MUEBLES[id] || !(k.g[id] > 0)) delete k.g[id];
    k.sig = Math.max(k.sig | 0, 1 + Math.max(0, ...k.m.map(p => p.i | 0)));
    k.lk = k.lk | 0;
    if (!k.p || typeof k.p !== 'object') k.p = {};   // v487: patio { id: { nv, t } }
    for (const id in k.p) { const e = k.p[id]; if (!ESTRUCTURAS[id] || !e || !(e.nv >= 1)) delete k.p[id]; else { e.nv = Math.min(e.nv | 0, 3); e.t = Number(e.t) || Date.now(); } }
    // v495: sitio de la base (b3) y de cada pieza (pd). Lo roto se olvida (vuelve al de fábrica).
    if (k.b3 && !(k.b3 && Number.isFinite(k.b3.x) && Number.isFinite(k.b3.z))) delete k.b3;
    if (k.pd && typeof k.pd === 'object') { for (const id in k.pd) { const p = k.pd[id]; if (!BASE_IDS.includes(id) || !Array.isArray(p) || p.length !== 3 || !p.every(Number.isFinite)) delete k.pd[id]; } }
    else delete k.pd;
    // v497: materiales de obra (mt) y partes de la casa (pt).
    const mt = {}; for (const id of OBRA_IDS) { const n = Math.floor(Number(k.mt && k.mt[id])); if (n > 0) mt[id] = Math.min(n, 99999); } k.mt = mt;
    const pt = {}; for (const id of PARTE_IDS) if (k.pt && k.pt[id]) pt[id] = 1; k.pt = pt;
    return k;
  },
  infoCasa(dueC, paraS) {
    const k = this.casaDe(dueC);
    return { t: 'casa', u: dueC.uid, n: dueC.nombre, nv: k.nv, m: k.m, g: paraS && paraS.c === dueC ? k.g : undefined, lk: k.lk, conf: confortCasa(k), ley: dueC.ley | 0, mia: paraS && paraS.c === dueC ? 1 : 0 };
  },
  // A quién pertenece la casa en la que está s (o null).
  casaDondeEsta(s) { return s && !s.m3 && typeof s.k === 'string' && s.k.startsWith('casa#') ? s.k.slice(5) : null; },
  sesionDeUid(uid) { for (const o of this.sesiones.values()) if (o.c && !o.cerrado && o.c.uid === uid) return o; return null; },
  // Manda el estado a todos los que están dentro (cada uno con su «mia»).
  difundirCasa(dueC) {
    const k = 'casa#' + dueC.uid;
    for (const o of this.sesiones.values()) if (o.c && o.k === k && !o.m3) this.enviar(o, this.infoCasa(dueC, o));
  },

  entrarCasa(s, uid, x) {
    if (!s.c || s.m3 || s.muerto) return;
    const mp = MAPAS[s.c.mapa];
    if (mp && (mp.instancia || PROHIBIDO.has(s.c.mapa) || mp.torre) && !mp.casa) return this.no(s, 'Sal primero de la mazmorra para ir a una casa.');
    const dueS = uid === s.c.uid ? s : this.sesionDeUid(uid), dueC = dueS && dueS.c;
    if (!dueC) return this.no(s, 'Ese duende no está en línea: solo se visitan casas de quien está jugando.');
    this.entrarMapa(s, 'casa', Number.isFinite(x) ? x : CASA.puerta + 70, false, 'casa#' + uid);
    this.enviar(s, this.infoCasa(dueC, s));
    if (dueS === s) this.bendicionCasa(s);
    else {
      this.enviar(s, { t: 'toast', m: '🏠 Estás en la casa de ' + dueC.nombre + '. Si te gusta, dale un corazón.' });
      if (dueS.k !== s.k) this.enviar(dueS, { t: 'toast', m: '🏠 ' + s.c.nombre + ' está visitando tu casa.' });
    }
    this.guardarSuave && this.guardarSuave(s);
  },
  // ── EL PATIO (v487) ── Mensaje { t: 'patio', a: 'construir' | 'cosechar' | 'entrenar', id }
  patioDondeEsta(s) { return s && !s.m3 && typeof s.k === 'string' && s.k.startsWith('patio#') ? s.k.slice(6) : null; },
  infoPatio(dueC, paraS) {
    const k = this.casaDe(dueC), ahora = Date.now(), e = {};
    for (const id in k.p) e[id] = { nv: k.p[id].nv, d: depositoDe(id, k.p[id], ahora) };
    const b = baseCentro(k), pd = {};
    for (const id of BASE_IDS) pd[id] = posEstr(k, id);
    return { t: 'patio', u: dueC.uid, n: dueC.nombre, cnv: k.nv, e, ent: k.ce === hoyLima() ? 1 : 0, mia: paraS && paraS.c === dueC ? 1 : 0,
      b3: [b.x, b.z], pd, b3t: Math.max(0, (k.b3T || 0) + BASE_MOVER_MS - ahora),
      pt: Object.keys(k.pt), lk: k.lk | 0, pz: piezasDe(k).map(p => [p[0], p[1], p[2], p[3], Math.ceil(p[4])]), conf: confortBase(k) + confortCasa(k), mb: k.m.map(p => [p.i, p.id]),
      ...(paraS && paraS.c === dueC ? { ar: Array.isArray(k.ar) ? k.ar : [], arM: armeroMax(k), bf: k.bf && k.bf.d === hoyLima() ? k.bf.n : 0, g: k.g, mu: Math.ceil(muroVida(k)), mx: muroMax(k), as: paraS.asalto ? 1 : 0, pu: this.puasDe(k).slice(), cr: Math.max(0, (k.crT || 0) + CAMA_REV.ms - ahora), crNo: camaRevivir(k) } : {}), ...(paraS && paraS.c === dueC ? { mt: k.mt, bd: this.bonosHoy(k), hr: dueC.herr || {}, pl: Object.keys(dueC.planos || {}), cf: k.cf || {} } : {}) };
  },
  // v497: lo que ya se usó hoy (Lima) de la cama, el altar y la cocina.
  bonosHoy(k) { const hoy = hoyLima(); if (!k.bd || k.bd.d !== hoy) k.bd = { d: hoy }; return k.bd; },
  difundirPatio(dueC) {
    const k = 'patio#' + dueC.uid;
    for (const o of this.sesiones.values()) if (o.c && o.k === k && !o.m3) this.enviar(o, this.infoPatio(dueC, o));
  },
  entrarPatio(s, uid) {
    if (!s.c || s.m3 || s.muerto) return;
    const dueS = uid === s.c.uid ? s : this.sesionDeUid(uid), dueC = dueS && dueS.c;
    if (!dueC) return this.no(s, 'Ese duende ya no está en línea.');
    this.entrarMapa(s, 'patio', PATIO.puerta + 70, false, 'patio#' + uid);
    this.enviar(s, this.infoPatio(dueC, s));
  },
  // En ORIGINS (v488) la base es tu terreno a las afueras del pueblo: solo cuenta estar cerca.
  // v494: botón «Mi base» del 3D: te lleva a la entrada de tu base (no en combate, ni en la cueva, ni en el Abismo).
  irBase3d(s) {
    if (s.muerto || s.i3 || s.p.x > 2000) return this.no(s, 'Desde aquí no puedes ir a tu base: vuelve al mundo abierto.');
    if (Date.now() - (s.combateT || 0) < 5000) return this.no(s, 'No puedes ir a tu base en pleno combate.');
    this.parcelaPropia(s);   // v515: si aún no tiene parcela, se le asigna una libre
    if (this.enBase3d(s)) return this.enviar(s, this.infoPatio(s.c, s));
    if (this.desmontar) this.desmontar(s);
    const e = baseAMundo(baseCentro(this.casaDe(s.c)), BASE3D.cartel[0], BASE3D.cartel[1] + 2.5);
    s.p = { x: Math.round(e.x * 10) / 10, z: Math.round(e.z * 10) / 10 }; s.movBud = undefined; s.cast = null;
    this.enviar(s, { t: 'tp3', x: s.p.x, z: s.p.z });
    this.enviar(s, this.infoPatio(s.c, s));
    if (this.aClave && this.info3d) this.aClave('~3d', { t: 'pj3', p: this.info3d(s) }, s);
  },
  // v515: PARCELAS. En memoria: this._parc = Map uid → [x, z, nombre]; en el storage, una clave 'pc:<uid>' por dueño.
  cargarParcelas() {
    if (this._parc) return Promise.resolve(this._parc);
    if (!this._parcP) this._parcP = this.state.storage.list({ prefix: 'pc:' }).then(r => {
      const l = new Map();
      for (const [kk, v] of r) if (Array.isArray(v) && Number.isFinite(v[0]) && Number.isFinite(v[1])) l.set(kk.slice(3), v);
      return (this._parc = l);
    }).catch(() => { this._parcP = null; return null; });
    return this._parcP;
  },
  ponerParcela(c, x, z) {
    if (!this._parc) return;
    const v = [Math.round(x * 10) / 10, Math.round(z * 10) / 10, String(c.nombre || '').slice(0, 24)], ant = this._parc.get(c.uid);
    if (ant && ant[0] === v[0] && ant[1] === v[1] && ant[2] === v[2]) return;
    this._parc.set(c.uid, v);
    this.state.storage.put('pc:' + c.uid, v).catch(() => {});
  },
  // Sitio libre más cerca de BASE_DEF: anillos alrededor de la aldea que cumplen sitioBase y no chocan con nadie.
  parcelaLibre(uid) {
    const l = this._parc, a0 = Math.atan2(BASE_DEF.z, BASE_DEF.x), r0 = Math.hypot(BASE_DEF.x, BASE_DEF.z);
    if (!parcelaChoca(BASE_DEF.x, BASE_DEF.z, l, uid) && !this.sitioBase3d(BASE_DEF.x, BASE_DEF.z)) return { x: BASE_DEF.x, z: BASE_DEF.z };
    for (let r = r0; r <= r0 + PARCELA.buscaMax; r += 14) {
      const n = Math.max(12, Math.round(2 * Math.PI * r / 16));
      for (let i = 0; i <= n; i++) {
        for (const sg of i ? [1, -1] : [1]) {
          const a = a0 + sg * i * 2 * Math.PI / n, x = Math.round(Math.cos(a) * r * 10) / 10, z = Math.round(Math.sin(a) * r * 10) / 10;
          if (!this.sitioBase3d(x, z) && !parcelaChoca(x, z, l, uid)) return { x, z };
        }
      }
    }
    return null;
  },
  // ¿Ya tiene base de verdad? (eligió sitio o construyó algo)
  conBase(c) { const k = c && c.casa; return !!k && ((k.b3 && Number.isFinite(k.b3.x)) || (k.nv | 0) > 1 || Object.keys(k.p || {}).length > 0 || (k.pz || []).length > 0 || Object.keys(k.pt || {}).length > 0 || (k.m || []).length > 0); },
  // Al entrar al 3D o al ir a la base: registra la parcela de quien ya eligió sitio y da una libre a quien no tiene.
  parcelaPropia(s) {
    const c = s && s.c;
    if (!c || !this._parc) { if (c) this.cargarParcelas().then(() => s.cerrado || this.parcelaPropia(s)); return; }
    const k = c.casa;
    if (k && k.b3 && Number.isFinite(k.b3.x)) return this.ponerParcela(c, k.b3.x, k.b3.z);
    const p = this.parcelaLibre(c.uid);
    if (!p) return;
    const kk = this.casaDe(c);
    kk.b3 = p; s.sucio = true;
    this.ponerParcela(c, p.x, p.z);
    if (s.m3) { this.enviar(s, this.infoPatio(c, s)); this.enviar(s, { t: 'toast', m: '🏡 Tu base ya tiene su parcela propia fuera de la aldea (sale en el mapa). Puedes mudarla cuando quieras.' }); this.enviarParcelas(s); }
  },
  // Lista para el mapa: las más cercanas a ti (como mucho PARCELA.lista). [x, z, nombre, 1 si es tuya].
  enviarParcelas(s) {
    if (!this._parc) return this.cargarParcelas().then(() => s.cerrado || !this._parc || this.enviarParcelas(s));
    const ahora = Date.now();
    if (ahora - (s.parcT || 0) < 3000) return;
    s.parcT = ahora;
    const px = s.p ? s.p.x : 0, pz = s.p ? s.p.z : 0;
    const l = [...this._parc].map(([u, p]) => [p[0], p[1], p[2], u === s.c.uid ? 1 : 0, Math.hypot(p[0] - px, p[1] - pz)]).sort((a, b) => a[4] - b[4]).slice(0, PARCELA.lista).map(p => p.slice(0, 4));
    this.enviar(s, { t: 'parcelas', l });
  },
  // v511: BOLSA al morir (mundo abierto del 3D). Devuelve lo soltado o null.
  soltarBolsa(s) {
    const c = s.c; if (!c || (c.nivel | 0) < BOLSA.nvMin || s.i3 || s.p.x > 2000 || zonaEn(s.p.x, s.p.z) === 'pueblo' || (c.casa && this.enBase3d(s))) return null;
    const ahora = Date.now(), mat = c.bolsaM && ahora < c.bolsaM.h ? { ...c.bolsaM.mat } : {};
    let n = 0; c.mat = c.mat || {};
    for (const id of BOLSA.mats) { const q = Math.floor((c.mat[id] || 0) * BOLSA.pct); if (q > 0) { c.mat[id] -= q; mat[id] = (mat[id] || 0) + q; n += q; } }
    const tot = Object.values(mat).reduce((a, b) => a + b, 0);
    if (!tot) { delete c.bolsaM; return null; }
    c.bolsaM = { x: Math.round(s.p.x * 10) / 10, z: Math.round(s.p.z * 10) / 10, h: ahora + BOLSA.ms, mat }; s.sucio = true;
    this.enviar(s, { t: 'bolsa', x: c.bolsaM.x, z: c.bolsaM.z, ms: BOLSA.ms, n: tot, mat });
    return c.bolsaM;
  },
  // Recoger tu bolsa: a BOLSA.dist m y antes de que caduque. Nadie más puede.
  recogerBolsa(s) {
    const c = s.c, b = c && c.bolsaM; if (!b || s.muerto) return;
    if (Date.now() >= b.h) { delete c.bolsaM; s.sucio = true; this.enviar(s, { t: 'bolsa', fin: 1 }); return this.no(s, 'Tu bolsa se perdió: pasaron 15 minutos.'); }
    if (Math.hypot(s.p.x - b.x, s.p.z - b.z) > BOLSA.dist + 1) return this.no(s, 'Acércate más a tu bolsa.');
    c.mat = c.mat || {};
    const txt = [];
    for (const id in b.mat) { c.mat[id] = Math.min(999, (c.mat[id] || 0) + b.mat[id]); txt.push(b.mat[id] + ' ' + ((MATERIALES[id] || {}).nombre || id).toLowerCase()); }
    delete c.bolsaM; s.sucio = true;
    this.enviar(s, { t: 'bolsa', fin: 1, ok: 1 });
    this.enviar(s, { t: 'toast', ok: true, m: '💼 Recuperaste tu bolsa: ' + txt.join(', ') + '.' });
    this.actualizarYo(s);
  },
  // COFRE de tu casa: guardar o sacar materiales (a salvo de la bolsa). m.b = 'guardar' | 'sacar', m.id (o todo).
  cofre(s, m) {
    const c = s.c, k = this.casaDe(c), b = String(m.b || ''), ids = m.id && COFRE_MATS.includes(String(m.id)) ? [String(m.id)] : COFRE_MATS;
    if (!this.enBase3d(s)) return this.no(s, 'El cofre está en tu casa: ve a tu base.');
    k.cf = k.cf || {}; c.mat = c.mat || {};
    let n = 0;
    for (const id of ids) {
      if (b === 'guardar') { const q = c.mat[id] | 0; if (q > 0) { k.cf[id] = Math.min(9999, (k.cf[id] || 0) + q); c.mat[id] = 0; n += q; } }
      else if (b === 'sacar') { const q = Math.min(k.cf[id] | 0, 999 - (c.mat[id] | 0)); if (q > 0) { c.mat[id] = (c.mat[id] || 0) + q; k.cf[id] -= q; n += q; } }
    }
    if (!n) return this.no(s, b === 'guardar' ? 'No llevas nada que guardar.' : 'El cofre está vacío (o tu bolsa, llena).');
    this.actualizarYo(s);
    return this.patioCambio(s, b === 'guardar' ? '📦 Guardaste ' + n + ' materiales en el cofre: aquí no se pierden.' : '📦 Sacaste ' + n + ' materiales del cofre.');
  },
  // v516: ARMERO. b: 'guardar' (id de la bolsa) | 'sacar' (id del armero). k.ar = [items].
  armero(s, m) {
    const c = s.c, k = this.casaDe(c), b = String(m.b || ''), id = String(m.id || '');
    if (!Array.isArray(k.ar)) k.ar = [];
    if (b === 'guardar') {
      const i = (c.bolsa || []).findIndex(x => x && String(x.id) === id);
      if (i < 0) return this.no(s, 'Esa pieza ya no está en tu bolsa.');
      if (k.ar.length >= armeroMax(k)) return this.no(s, 'Tu armero está lleno (' + armeroMax(k) + '). Amplía la casa para que quepan más.');
      const [it] = c.bolsa.splice(i, 1); k.ar.push(it);
      this.actualizarYo(s);
      return this.patioCambio(s, '🛡 Guardaste ' + nombreItem(it) + ' en el armero.');
    }
    if (b === 'sacar') {
      const i = k.ar.findIndex(x => x && String(x.id) === id);
      if (i < 0) return this.no(s, 'Esa pieza no está en el armero.');
      if ((c.bolsa || []).length >= this.bolsaMax(c)) return this.no(s, 'Tu bolsa está llena.');
      const [it] = k.ar.splice(i, 1); c.bolsa.push(it);
      this.actualizarYo(s);
      return this.patioCambio(s, '🎒 Sacaste ' + nombreItem(it) + ' del armero.');
    }
  },
  // v516: BANCO DE FORJA. m.s = ranura. Pide la herrería construida; cobra antes de tirar el dado (el dado lo tira el servidor).
  bancoForja(s, m) {
    const c = s.c, k = this.casaDe(c), sl = String(m.s || ''), nvH = ((k.p || {}).herreria || {}).nv | 0;
    if (!RANURAS[sl]) return;
    if (!nvH) return this.no(s, 'El banco de forja va en tu herrería: constrúyela primero.');
    const hoy = hoyLima(); if (!k.bf || k.bf.d !== hoy) k.bf = { d: hoy, n: 0 };
    if (k.bf.n >= BANCO.dia[nvH]) return this.no(s, 'Hoy ya forjaste ' + k.bf.n + ' piezas: el fuego descansa hasta mañana.');
    if ((c.bolsa || []).length >= this.bolsaMax(c)) return this.no(s, 'Tu bolsa está llena: haz sitio para la pieza nueva.');
    const q = BANCO.costo(c.nivel), mt = k.mt || (k.mt = {}); c.mat = c.mat || {};
    if ((mt.lingote | 0) < q.lingote) return this.no(s, 'Te faltan lingotes (' + (mt.lingote | 0) + '/' + q.lingote + '): fúndelos en el taller.');
    if ((c.mat.cristal | 0) < q.cristal) return this.no(s, 'Te falta cristal (' + (c.mat.cristal | 0) + '/' + q.cristal + ').');
    if ((c.oro | 0) < q.oro) return this.no(s, 'Te falta oro (' + q.oro + ').');
    mt.lingote -= q.lingote; c.mat.cristal = (c.mat.cristal | 0) - q.cristal; c.oro -= q.oro; k.bf.n++;
    const it = this.generarItem(c.nivel, 0, sl, BANCO.pesos[nvH]);
    this.darItem(s, it);
    this.actualizarYo(s);
    this.enviar(s, { t: 'banco', it });
    return this.patioCambio(s, '🔨 Forjaste ' + nombreItem(it) + '.');
  },
  // v507: ¿está en su base con la fogata? (de noche ahí los monstruos no se crecen y se cura más rápido)
  fogata3(s) { return !!(s && s.c && s.c.casa && s.c.casa.pt && s.c.casa.pt.fogata && !s.i3 && this.enBase3d(s)); },
  // Multiplicador del golpe de un monstruo de noche (1 si no toca).
  nocheMon3(o, s) {
    if (!esNoche(Date.now()) || !o || o.jefe || o.mundial3 || o.guardian || o.i3 || !s || s.i3 || s.p.x > 2000 || (s.c.nivel || 1) < NOVATO_NV) return 1;   // v556: a los nuevos la noche no los castiga
    if (zonaEn(s.p.x, s.p.z) === 'pueblo' || this.fogata3(s)) return 1;
    return SUPERV.noche;
  },
  comidaX(c) { return c && c.comida && Date.now() < c.comida.h ? c.comida.x || 0 : 0; },
  // v506: ¿puede revivir en su casa? ('' = sí, si no el motivo) y dónde (dentro, junto a la cama).
  camaRev3d(s) {
    const k = this.casaDe(s.c), no = camaRevivir(k); if (no) return no;
    const falta = (k.crT || 0) + CAMA_REV.ms - Date.now();
    return falta > 0 ? 'Tu cama aún no está lista: faltan ' + Math.ceil(falta / 1000) + ' s.' : '';
  },
  puntoCama3d(s) { const k = this.casaDe(s.c), g = casaGeo(k), p = g.mundo(0, -g.D / 4 + .3); k.crT = Date.now(); return { x: Math.round(p.x * 10) / 10, z: Math.round(p.z * 10) / 10 }; },
  // v499: ¿está dentro de SU casa de la base 3D? (refugio: los monstruos no lo atacan ni le hacen daño). Fuera de la cueva y del Abismo.
  // v500: solo mientras el muro aguante (los asaltos lo pueden romper: asaltos.js).
  refugio3(s) { if (!(s && s.m3 && s.p && s.c && s.c.casa && !s.i3)) return false; const k = this.casaDe(s.c); return muroVida(k) > 0 && !(s.asalto && s.asalto.pAb) && dentroCasa(k, s.p.x, s.p.z, -.15); },   // v502: puerta abierta en un asalto = no es refugio
  enBase3d(s) { if (!s.m3 || !s.p || !s.c) return false; const b = baseCentro(this.casaDe(s.c)); return Math.hypot(s.p.x - b.x, s.p.z - b.z) <= BASE3D.r; },
  // v495: ¿se puede fundar aquí la base? ('' = sí). Siempre fuera de la aldea, en tierra firme y dentro del mundo.
  sitioBase3d(x, z) { return sitioBase(x, z, { MUNDO, alturaEn, pendienteEn, zonaEn }); },
  patio(s, m) {
    const c = s.c;
    if (!c || !m) return;
    const ahora = Date.now();
    if (ahora - (s.casaT || 0) < 250) return;
    s.casaT = ahora;
    if (s.m3) {
      if (m.a === 'ver') return this.enviar(s, this.infoPatio(c, s));
      if (m.a === 'ir') return this.irBase3d(s);
      if (m.a === 'parcelas') return this.enviarParcelas(s);   // v515
      if (m.a === 'sitio') {   // v495: fundar (o mudar) la base donde estás
        const k = this.casaDe(c), ahora = Date.now();
        if (s.muerto || s.i3) return;
        if (ahora - (s.combateT || 0) < 5000) return this.no(s, 'No puedes mudar tu base en pleno combate.');
        const falta = (k.b3T || 0) + BASE_MOVER_MS - ahora;
        if (falta > 0) return this.no(s, 'Acabas de mudar tu base: espera ' + Math.ceil(falta / 60000) + ' min.');
        const x = Math.round(s.p.x * 10) / 10, z = Math.round(s.p.z * 10) / 10, mal = this.sitioBase3d(x, z);
        if (mal) return this.no(s, mal);
        if (!this._parc) return this.cargarParcelas().then(l => l ? (s.casaT = 0, this.patio(s, m)) : this.no(s, 'No se pudo revisar el mapa: inténtalo otra vez.'));   // v515
        const otro = parcelaChoca(x, z, this._parc, c.uid);   // v515: cada parcela es de un solo dueño
        if (otro) return this.no(s, 'Aquí está la parcela de ' + otro + ': aléjate unos ' + PARCELA.sep + ' m de su base.');
        k.b3 = { x, z }; k.b3T = ahora;
        this.ponerParcela(c, x, z);
        s.sucio = true;
        this.enviar(s, this.infoPatio(c, s));
        this.enviarParcelas(s);
        return this.enviar(s, { t: 'toast', m: '🏡 Tu base ahora está aquí. Todo lo que construiste se vino contigo.' });
      }
      if (m.a === 'visitas' || m.a === 'visitar' || m.a === 'like') return this.visita3d(s, m);
      if (!this.enBase3d(s)) return this.no(s, 'Eso se hace en tu base, a las afueras del pueblo.');
      if (['taller', 'parte', 'dormir', 'orar', 'cocinar', 'asado', 'herr'].includes(m.a)) return this.obra3d(s, m);
      if (m.a === 'reparar') return this.repararMuro(s);   // v500: asaltos.js
      if (m.a === 'asalto') return this.pedirAsalto(s);
      if (m.a === 'puerta') return this.puertaCasa(s, m);
      if (m.a === 'pua') return this.ponerPua(s, m);   // v503 (v505: m.i = sitio)
      if (m.a === 'pieza') return this.pieza(s, m);   // v509: construir pieza por pieza
      if (m.a === 'cofre') return this.cofre(s, m);   // v511: cofre de tu casa
      if (m.a === 'armero') return this.armero(s, m);   // v516
      if (m.a === 'banco') return this.bancoForja(s, m);   // v516
      if (m.a === 'mueble') { s.casaT = 0; return this.casa(s, { a: String(m.b || ''), id: m.id, i: m.i }, true); }   // v498: muebles desde la casa 3D
    } else {
      if (m.a === 'ver') { const u = this.patioDondeEsta(s), d = u && (u === c.uid ? s : this.sesionDeUid(u)); return d && this.enviar(s, this.infoPatio(d.c, s)); }
      if (this.patioDondeEsta(s) !== c.uid) return this.no(s, 'Eso se hace en tu patio.');
    }
    const a = String(m.a || ''), id = String(m.id || ''), E = ESTRUCTURAS[id], k = this.casaDe(c);
    if (s.m3 && a === 'mover') {   // v495: colocar y girar una pieza dentro del terreno
      const dx = Math.round(Number(m.dx) * 10) / 10, dz = Math.round(Number(m.dz) * 10) / 10, ry = Math.round(((Number(m.ry) % 6.2832) + 6.2832) % 6.2832 * 100) / 100;
      if (![dx, dz, ry].every(Number.isFinite)) return;
      if (id !== 'casa' && !k.p[id]) return this.no(s, 'Primero constrúyelo.');
      const mal = huecoEstr(id, dx, dz, k);
      if (mal) return this.no(s, mal);
      if (!k.pd) k.pd = {};
      k.pd[id] = [dx, dz, ry];
      return this.patioCambio(s, '📐 Colocado.');
    }
    if (!E) return;
    const e = k.p[id];
    if (a === 'construir') {
      const nv = ((e && e.nv) | 0) + 1;
      if (nv > 3) return this.no(s, E.nombre + ' ya está al máximo.');
      if (nv > k.nv) return this.no(s, 'Para subir ' + E.nombre + ' al nivel ' + nv + ' primero amplía tu casa (' + CASA_NIVELES[nv].nombre + ').');
      const K = costoEstructura(id, nv), falta = this.faltaPagar(c, K.oro, K.mat);
      if (falta) return this.no(s, 'Para ' + E.nombre + ' (nivel ' + nv + ') te falta: ' + falta + '.');
      this.cobrar(c, K.oro, K.mat);
      if (e && E.prod) this.cosecharEn(c, id, e, ahora);   // lo que tenía no se pierde
      k.p[id] = { nv, t: e && E.prod ? e.t : ahora };
      return this.patioCambio(s, (nv === 1 ? '🛠 Construiste ' : '⬆ Mejoraste ') + E.nombre + (nv > 1 ? ' a nivel ' + nv : '') + '.');
    }
    if (!e) return this.no(s, 'Primero construye ' + E.nombre + '.');
    if (a === 'cosechar') {
      if (!E.prod) return;
      const n = this.cosecharEn(c, id, e, ahora);
      if (!n) return this.no(s, 'Aún no hay nada que recoger: vuelve en un rato.');
      return this.patioCambio(s, '🧺 Recogiste ' + n + ' de ' + E.mat + ' de tu ' + E.nombre.toLowerCase() + '.');
    }
    if (a === 'entrenar') {
      if (!E.entrena) return;
      const hoy = hoyLima();
      if (k.ce === hoy) return this.no(s, 'Tus criaturas ya entrenaron hoy. Vuelve mañana.');
      const cri = this.criaturasDe(c), tope = Math.min(NIVEL_MAX, c.nivel || 1);
      const orden = cri.l.filter(cr => cr.nv < tope).sort((x, y) => (cri.eq.includes(y.i) - cri.eq.includes(x.i)) || x.nv - y.nv);
      const sube = orden.slice(0, E.entrena[e.nv] || 0);
      if (!sube.length) return this.no(s, cri.l.length ? 'Tus criaturas ya están a tu nivel: sube tú primero.' : 'Aún no tienes criaturas: captúralas con la red (tecla C).');
      for (const cr of sube) cr.nv++;
      k.ce = hoy;
      this.enviar(s, this.infoCriaturas(c));
      return this.patioCambio(s, '🐾 Entrenaron: ' + sube.map(cr => nombreCriatura(cr) + ' (Nv ' + cr.nv + ')').join(', ') + '.');
    }
  },
  // ── v497: taller, partes de la casa y bonos del día (en tu base del 3D) ──
  obra3d(s, m) {
    const c = s.c, k = this.casaDe(c), a = m.a, id = String(m.id || '');
    if (a === 'taller') {
      const R = OBRA_MAT[id]; if (!R) return;
      const n = Math.max(1, Math.min(TALLER_MAX, Math.floor(Number(m.n)) || 1)), pide = {};
      for (const x in R.pide) pide[x] = R.pide[x] * n;
      const falta = this.faltaPagar(c, 0, pide);
      if (falta) return this.no(s, 'Para ' + n + ' de ' + R.nombre.toLowerCase() + ' te falta: ' + falta + '.');
      this.cobrar(c, 0, pide);
      k.mt[id] = (k.mt[id] || 0) + n;
      return this.patioCambio(s, '🪚 Hiciste ' + n + ' ' + R.nombre.toLowerCase() + ' en tu taller.');
    }
    if (a === 'herr') {   // v508: mejorar una herramienta al siguiente nivel
      const H = HERR[id]; if (!H) return;
      const nv = herrNv(c, id) + 1, N = HERR_NV[nv];
      if (!N) return this.no(s, 'Tu ' + H.nombre.toLowerCase() + ' ya es la mejor.');
      const falta = this.faltaPagar(c, 0, N.pide);
      if (falta) return this.no(s, 'Para ' + H.nombre.toLowerCase() + ' ' + N.nombre + ' te falta: ' + falta + '.');
      this.cobrar(c, 0, N.pide);
      c.herr = { ...(c.herr || {}), [id]: nv };
      return this.patioCambio(s, H.ico + ' Forjaste ' + H.nombre.toLowerCase() + ' ' + N.nombre + ': +' + N.extra + ' por golpe y recoges más rápido.');
    }
    if (a === 'parte') {
      const P = PARTES[id]; if (!P) return;
      if (k.pt[id]) return this.no(s, 'Tu casa ya tiene ' + P.nombre.toLowerCase() + '.');
      const f = Object.keys(P.pide).filter(x => (k.mt[x] || 0) < P.pide[x]).map(x => (P.pide[x] - (k.mt[x] || 0)) + ' ' + OBRA_MAT[x].nombre.toLowerCase());
      if (f.length) return this.no(s, 'Para ' + P.nombre.toLowerCase() + ' te falta: ' + f.join(', ') + ' (hazlas en el taller).');
      for (const x in P.pide) k.mt[x] -= P.pide[x];
      k.pt[id] = 1;
      return this.patioCambio(s, '🏠 Tu casa ya tiene ' + P.nombre.toLowerCase() + '.' + (P.bono ? ' Úsala desde «Mi base».' : ''));
    }
    const hoy = this.bonosHoy(k);
    if (a === 'dormir') {
      if (!k.pt.cama) return this.no(s, 'Primero construye la cama de descanso.');
      if (hoy.dormir) return this.no(s, 'Ya dormiste hoy. Vuelve mañana.');
      const tope = Math.round(xpParaSubir(c.nivel || 1) * DESCANSO_MAX), antes = c.descanso || 0;
      if (antes >= tope) return this.no(s, 'Ya estás descansado del todo: caza un poco y vuelve.');
      c.descanso = Math.min(tope, antes + Math.round(xpParaSubir(c.nivel || 1) * BONO_CASA.dormir));
      hoy.dormir = 1;
      return this.patioCambio(s, '🛏 Dormiste en tu casa: +' + (c.descanso - antes).toLocaleString('es') + ' XP de descanso para tus próximas cazas.');
    }
    if (a === 'orar') {
      if (!k.pt.altar) return this.no(s, 'Primero construye el altar del Cántaro.');
      if (hoy.orar) return this.no(s, 'Ya oraste hoy en tu altar. Vuelve mañana.');
      const O = BONO_CASA.orar, ah = Date.now(), act = c.hogar && ah < c.hogar.h ? c.hogar.x || 0 : 0;
      c.hogar = { h: ah + O.ms, x: Math.max(act, O.x) };
      hoy.orar = 1;
      this.enviar(s, { t: 'hogar', h: O.ms, x: c.hogar.x });
      return this.patioCambio(s, '🏺 El Cántaro te bendice: +' + Math.round(c.hogar.x * 100) + '% de experiencia durante 60 min.');
    }
    if (a === 'asado') {   // v507: comida que da fuerza (como en los juegos de supervivencia)
      const A = SUPERV.asado;
      if (!k.pt.cocina) return this.no(s, 'Primero construye la cocina de barro.');
      if ((hoy.asado | 0) >= A.dia) return this.no(s, 'Ya asaste ' + A.dia + ' veces hoy. Vuelve mañana.');
      const falta = this.faltaPagar(c, 0, A.pide);
      if (falta) return this.no(s, 'Para el asado te falta: ' + falta + '.');
      this.cobrar(c, 0, A.pide);
      c.comida = { h: Date.now() + A.ms, x: A.x };
      hoy.asado = (hoy.asado | 0) + 1;
      this.enviar(s, { t: 'comida', ms: A.ms, x: A.x });
      return this.patioCambio(s, '🍖 Asado del duende: +' + Math.round(A.x * 100) + ' % de daño durante 30 min.');
    }
    if (a === 'cocinar') {
      const S = BONO_CASA.sopa;
      if (!k.pt.cocina) return this.no(s, 'Primero construye la cocina de barro.');
      if ((hoy.sopa | 0) >= S.dia) return this.no(s, 'Ya cocinaste ' + S.dia + ' veces hoy. Vuelve mañana.');
      const falta = this.faltaPagar(c, 0, S.pide);
      if (falta) return this.no(s, 'Para la sopa te falta: ' + falta + '.');
      this.cobrar(c, 0, S.pide);
      c.pw = c.pw || {}; c.pw.pocion = Math.min(99, (c.pw.pocion || 0) + S.pociones);
      hoy.sopa = (hoy.sopa | 0) + 1;
      return this.patioCambio(s, '🍲 Sopa del duende: +' + S.pociones + ' pociones.');
    }
  },
  // Visitas a bases ajenas (solo de duendes en línea) y corazones (1 por base y día, 10 al día).
  visita3d(s, m) {
    const c = s.c;
    if (m.a === 'visitas') {
      const l = [];
      for (const o of this.sesiones.values()) {
        if (!o.c || o.cerrado || o.c === c || l.some(x => x.n === o.c.nombre)) continue;
        const k = this.casaDe(o.c);
        l.push({ n: o.c.nombre, lk: k.lk | 0, conf: confortBase(k), e: Object.keys(k.p).length + Object.keys(k.pt).length, nv: o.c.nivel || 1 });
      }
      l.sort((x, y) => y.lk - x.lk || y.conf - x.conf || y.e - x.e);
      return this.enviar(s, { t: 'visitas', l: l.slice(0, VISITA_LISTA), lk: this.casaDe(c).lk | 0 });
    }
    if (m.a === 'visitar') {
      const n = limpiarNombre(String(m.n || '')).toLowerCase();
      const o = n && [...this.sesiones.values()].find(x => x.c && !x.cerrado && String(x.c.nombre).toLowerCase() === n);
      if (!o) return this.no(s, 'Ese duende ya no está en línea.');
      if (o.c === c) return this.irBase3d(s);
      if (s.muerto || s.i3 || s.p.x > 2000) return this.no(s, 'Desde aquí no puedes viajar: vuelve al mundo abierto.');
      if (Date.now() - (s.combateT || 0) < 5000) return this.no(s, 'No puedes viajar en pleno combate.');
      if (this.desmontar) this.desmontar(s);
      const e = baseAMundo(baseCentro(this.casaDe(o.c)), BASE3D.cartel[0], BASE3D.cartel[1] + 2.5);
      s.p = { x: Math.round(e.x * 10) / 10, z: Math.round(e.z * 10) / 10 }; s.movBud = undefined; s.cast = null; s.visB = o.c.uid;
      this.enviar(s, { t: 'tp3', x: s.p.x, z: s.p.z });
      this.enviar(s, this.infoPatio(o.c, s));
      this.enviar(s, { t: 'toast', m: '🏡 Estás en la base de ' + o.c.nombre + '. Si te gusta, dale un corazón.' });
      if (o.m3 || o.k) this.enviar(o, { t: 'toast', m: '🏡 ' + c.nombre + ' está visitando tu base.' });
      if (this.aClave && this.info3d) this.aClave('~3d', { t: 'pj3', p: this.info3d(s) }, s);
      return;
    }
    // like
    const dueS = s.visB && this.sesionDeUid(s.visB);
    if (!dueS) return this.no(s, 'El dueño de esa base ya no está en línea.');
    const b = baseCentro(this.casaDe(dueS.c));
    if (Math.hypot(s.p.x - b.x, s.p.z - b.z) > BASE3D.r + 6) return this.no(s, 'Acércate a su base para darle un corazón.');
    return this.darCorazon(s, dueS, 'base');
  },
  darCorazon(s, dueS, que) {
    const c = s.c, uid = dueS.c.uid, hoy = hoyLima();
    if (uid === c.uid) return this.no(s, 'Los corazones se dan a otros duendes.');
    if (!c.casaLk || c.casaLk.d !== hoy) c.casaLk = { d: hoy, l: [] };
    if (c.casaLk.l.includes(uid)) return this.no(s, 'Ya le diste un corazón hoy a ' + dueS.c.nombre + '.');
    if (c.casaLk.l.length >= 10) return this.no(s, 'Ya diste 10 corazones hoy.');
    c.casaLk.l.push(uid);
    const k = this.casaDe(dueS.c);
    k.lk++;
    s.sucio = true; dueS.sucio = true;
    this.enviar(s, { t: 'toast', ok: true, m: '❤ Le diste un corazón a la ' + que + ' de ' + dueS.c.nombre + '.' });
    this.enviar(dueS, { t: 'toast', ok: true, m: '❤ A ' + c.nombre + ' le encantó tu ' + que + ' (' + k.lk + ' corazones).' });
    if (que === 'base') this.enviar(s, this.infoPatio(dueS.c, s));
    else this.difundirCasa(dueS.c);
    this.revisarLogros(dueS, true);
  },
  // Pasa el depósito al bolso y guarda el resto de tiempo (no se pierde la fracción).
  cosecharEn(c, id, e, ahora) {
    const E = ESTRUCTURAS[id], r = E.prod[e.nv] || 0, n = depositoDe(id, e, ahora);
    if (!n) return 0;
    const lleno = n >= Math.floor(r * PATIO.horasTope);
    e.t = lleno ? ahora : e.t + n / r * 3600e3;
    c.mat = c.mat || {};
    c.mat[E.mat] = (c.mat[E.mat] || 0) + n;
    c.patioN = (c.patioN || 0) + n;
    return n;
  },
  patioCambio(s, txt) {
    s.sucio = true;
    this.enviar(s, { t: 'toast', ok: true, m: txt });
    this.revisarLogros(s, true);
    this.actualizarYo(s);   // antes que el patio: la ventana repinta con el bolso ya al día
    this.difundirPatio(s.c);
    if (s.m3) this.enviar(s, this.infoPatio(s.c, s));   // v488: la base de ORIGINS
  },

  // Una vez al día (Lima): +XP durante 60 min según el confort.
  bendicionCasa(s) {
    const c = s.c, k = this.casaDe(c), hoy = hoyLima(), conf = confortCasa(k), x = bendicionDe(conf);
    if (k.hd === hoy || x <= 0) return;
    k.hd = hoy;
    c.hogar = { h: Date.now() + BENDICION.ms, x };
    s.sucio = true;
    this.enviar(s, { t: 'toast', ok: true, m: '🏠 Bendición del hogar: +' + Math.round(x * 100) + '% de experiencia durante 60 min (confort ' + conf + ').' });
    this.enviar(s, { t: 'hogar', h: BENDICION.ms, x });
  },
  // sumarXp: multiplicador de la bendición (world.js).
  xpHogar(c, xp) { return c.hogar && Date.now() < c.hogar.h && xp > 0 ? Math.round(xp * (1 + Math.min(BENDICION.max, c.hogar.x || 0))) : xp; },

  casa(s, m, en3) {   // en3 (v498): desde la casa de tu base en ORIGINS (patio a: 'mueble'); ya se miró enBase3d
    const c = s.c;
    if (!c || !m || (s.m3 && !en3)) return;
    const ahora = Date.now();
    if (ahora - (s.casaT || 0) < 250) return;
    s.casaT = ahora;
    const a = String(m.a || '');
    if (a === 'ir') return this.entrarCasa(s, c.uid);
    if (a === 'visitar') {
      const n = limpiarNombre(String(m.n || '')).toLowerCase();
      if (!n) return;
      const o = [...this.sesiones.values()].find(x => x.c && !x.cerrado && String(x.c.nombre).toLowerCase() === n);
      if (!o) return this.no(s, 'Ese duende no está en línea: solo se visitan casas de quien está jugando.');
      return this.entrarCasa(s, o.c.uid);
    }
    if (a === 'like') return this.likeCasa(s);
    // Lo demás: solo dentro de TU casa.
    if (!en3 && this.casaDondeEsta(s) !== c.uid) return this.no(s, 'Eso se hace dentro de tu casa.');
    const k = this.casaDe(c), N = CASA_NIVELES[k.nv];
    if (a === 'ampliar') {
      if (k.nv >= CASA_NV_MAX) return this.no(s, 'Tu casa ya es la más grande.');
      const S = CASA_NIVELES[k.nv + 1];
      const falta = this.faltaPagar(c, S.oro, S.mat);
      if (falta) return this.no(s, 'Para la ' + S.nombre + ' te falta: ' + falta + '.');
      this.cobrar(c, S.oro, S.mat);
      k.nv++;
      return this.casaCambio(s, '🏠 ¡Ahora tienes una ' + S.nombre + '! Caben ' + S.huecos + ' muebles.');
    }
    const id = String(m.id || '');
    if (a === 'comprar' || a === 'poner') {
      const M = MUEBLES[id];
      if (!M) return;
      if ((M.nv || 1) > k.nv) return this.no(s, M.nombre + ' necesita la ' + CASA_NIVELES[M.nv].nombre + '.');
      if (k.m.length >= N.huecos) return this.no(s, 'Tu casa está llena (' + N.huecos + ' muebles). Amplíala o guarda alguno.');
      if (k.m.filter(p => p.id === id).length >= CASA.maxPorTipo) return this.no(s, 'Máximo ' + CASA.maxPorTipo + ' de cada mueble.');
      if (a === 'poner' && !(k.g[id] > 0)) return this.no(s, 'No tienes ' + M.nombre + ' guardado.');
      const x = this.huecoCasa(k, M, en3 ? (CASA.minX + CASA.maxX) / 2 : s.x);
      if (x === null) return this.no(s, 'Aquí no cabe: muévete a un espacio libre.');
      if (a === 'comprar') {
        const falta = this.faltaPagar(c, M.oro, M.mat);
        if (falta) return this.no(s, 'Para ' + M.nombre + ' te falta: ' + falta + '.');
        this.cobrar(c, M.oro, M.mat);
      } else if (--k.g[id] <= 0) delete k.g[id];
      k.m.push({ i: k.sig++, id, x });
      return this.casaCambio(s, (a === 'comprar' ? '🛠 Construiste ' : '🏠 Pusiste ') + M.nombre + '.');
    }
    if (a === 'quitar') {
      const j = k.m.findIndex(p => p.i === (m.i | 0));
      if (j < 0) return;
      const p = k.m.splice(j, 1)[0];
      k.g[p.id] = (k.g[p.id] || 0) + 1;
      return this.casaCambio(s, '📦 Guardaste ' + MUEBLES[p.id].nombre + '.');
    }
    if (a === 'vender') {
      const M = MUEBLES[id];
      if (!M || !(k.g[id] > 0)) return;
      if (--k.g[id] <= 0) delete k.g[id];
      const oro = Math.floor(M.oro * CASA.venta);
      c.oro += oro;
      return this.casaCambio(s, '💰 Vendiste ' + M.nombre + ' por ' + oro + ' oro.');
    }
  },
  // x libre más cercano a donde está el jugador (los de pared solo chocan con los de pared).
  huecoCasa(k, M, x0) {
    const capa = X => X.pared ? 'p' : X.bajo ? 'b' : 's';
    const libre = x => k.m.every(p => { const P = MUEBLES[p.id]; if (capa(P) !== capa(M)) return true; return Math.abs(p.x - x) >= (P.ancho + M.ancho) / 2 + CASA.sep; });
    const base = clampX(x0);
    for (let d = 0; d <= CASA.maxX - CASA.minX; d += 4) for (const x of [base - d, base + d]) if (x >= CASA.minX + M.ancho / 2 && x <= CASA.maxX - M.ancho / 2 && libre(x)) return x;
    return null;
  },
  faltaPagar(c, oro, mat) {
    const f = [];
    if ((c.oro || 0) < oro) f.push((oro - (c.oro || 0)).toLocaleString('es') + ' oro');
    for (const k in mat || {}) { const t = (c.mat && c.mat[k]) || 0; if (t < mat[k]) f.push((mat[k] - t) + ' de ' + k); }
    return f.join(', ');
  },
  cobrar(c, oro, mat) {
    c.oro -= oro;
    c.mat = c.mat || {};
    for (const k in mat || {}) c.mat[k] = (c.mat[k] || 0) - mat[k];
  },
  casaCambio(s, txt) {
    if (s.m3) { this.difundirCasa(s.c); this.revisarLogros(s, true); return this.patioCambio(s, txt); }
    s.sucio = true;
    this.enviar(s, { t: 'toast', ok: true, m: txt });
    this.difundirCasa(s.c);
    this.revisarLogros(s, true);
    this.actualizarYo(s);
  },
  likeCasa(s) {
    const uid = this.casaDondeEsta(s), c = s.c;
    if (!uid || uid === c.uid) return this.no(s, 'Los corazones se dan en casas ajenas.');
    const dueS = this.sesionDeUid(uid);
    if (!dueS) return this.no(s, 'El dueño ya no está en línea.');
    return this.darCorazon(s, dueS, 'casa');
  },
};
