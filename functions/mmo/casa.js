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
import { MAPAS, limpiarNombre } from '../../mmo/js/data.js';
import { CASA, CASA_NIVELES, CASA_NV_MAX, MUEBLES, confortCasa, bendicionDe, BENDICION } from '../../mmo/js/casa.js';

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

  entrarCasa(s, uid) {
    if (!s.c || s.m3 || s.muerto) return;
    const mp = MAPAS[s.c.mapa];
    if (mp && (mp.instancia || PROHIBIDO.has(s.c.mapa) || mp.torre) && !mp.casa) return this.no(s, 'Sal primero de la mazmorra para ir a una casa.');
    const dueS = uid === s.c.uid ? s : this.sesionDeUid(uid), dueC = dueS && dueS.c;
    if (!dueC) return this.no(s, 'Ese duende no está en línea: solo se visitan casas de quien está jugando.');
    this.entrarMapa(s, 'casa', CASA.puerta + 70, false, 'casa#' + uid);
    this.enviar(s, this.infoCasa(dueC, s));
    if (dueS === s) this.bendicionCasa(s);
    else {
      this.enviar(s, { t: 'toast', m: '🏠 Estás en la casa de ' + dueC.nombre + '. Si te gusta, dale un corazón.' });
      if (dueS.k !== s.k) this.enviar(dueS, { t: 'toast', m: '🏠 ' + s.c.nombre + ' está visitando tu casa.' });
    }
    this.guardarSuave && this.guardarSuave(s);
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

  casa(s, m) {
    const c = s.c;
    if (!c || !m || s.m3) return;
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
    if (this.casaDondeEsta(s) !== c.uid) return this.no(s, 'Eso se hace dentro de tu casa.');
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
      const x = this.huecoCasa(k, M, s.x);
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
    const hoy = hoyLima();
    if (!c.casaLk || c.casaLk.d !== hoy) c.casaLk = { d: hoy, l: [] };
    if (c.casaLk.l.includes(uid)) return this.no(s, 'Ya le diste un corazón hoy a esta casa.');
    if (c.casaLk.l.length >= 10) return this.no(s, 'Ya diste 10 corazones hoy.');
    c.casaLk.l.push(uid);
    const k = this.casaDe(dueS.c);
    k.lk++;
    s.sucio = true; dueS.sucio = true;
    this.enviar(s, { t: 'toast', ok: true, m: '❤ Le diste un corazón a la casa de ' + dueS.c.nombre + '.' });
    this.enviar(dueS, { t: 'toast', ok: true, m: '❤ A ' + c.nombre + ' le encantó tu casa (' + k.lk + ' corazones).' });
    this.difundirCasa(dueS.c);
    this.revisarLogros(dueS, true);
  },
};
