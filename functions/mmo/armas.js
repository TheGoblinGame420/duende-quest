// ═══════════════════════════════════════════════════════
// DUENDE QUEST ONLINE — arsenal de clase y defensa de los monstruos
//
// Se mezcla en MmoWorld (Object.assign sobre su prototipo). Las fichas de las
// 16 armas y los numeros de sus pasivas estan en mmo/js/data.js (ARMAS,
// PASIVAS); aqui se APLICAN. El cliente nunca manda daño, criticos, tiempos
// ni «estoy a su espalda»: todo sale de la posicion y los relojes del servidor.
// ═══════════════════════════════════════════════════════
import { MONSTRUOS, SKINS, CLASES, PASIVAS, ARMAS, RZ_ARMA, armaDe, armaPara, mitigaMon, topeGolpeMon } from '../../mmo/js/data.js';
const MOD_NOMBRE = 'Josemiguel ACHE', MOD_NV = 37;   // regalo y rol de moderador (regaloMod)

export const Armas = {
  pasiva(s) { return armaDe(s.c).pas || ''; },

  // Daño que de verdad entra en un monstruo: defensa, diferencia de nivel y tope
  // por golpe. Fuera el jefe mundial y el asedio (su vida la pone el evento).
  mitigar(s, o, dmg) {
    const def = MONSTRUOS[o.k];
    if (!s || !s.c || !def || def.mundial || def.asedio || o.mundial3 || o.asedio || o.guardian) return dmg;
    const nv = o.nv || def.nivel, nj = s.c.nivel || 1;
    let d = dmg * mitigaMon(nv, nj, this.pasiva(s) === 'muerto' ? PASIVAS.muerto.k : 0);
    if (!o.jefe) d = Math.min(d, o.max * topeGolpeMon(nv, nj));
    if (o.ex && o.ex.cuy) d = Math.min(d, Math.ceil(o.max / 6));   // Cuy Dorado (secretos.js): nadie lo tumba de un golpe
    return Math.max(1, Math.round(d));
  },

  // ¿s esta a la espalda de t? t puede ser monstruo u otro jugador. En el 3D, producto
  // escalar entre hacia donde mira t y la direccion a s; en el 2D, el lado al que mira.
  porEspalda(s, t) {
    if (s.m3) {
      const p = t.p || t, dx = s.p.x - p.x, dz = s.p.z - p.z, d = Math.hypot(dx, dz);
      return d > 0.3 && (Math.sin(t.ry || 0) * dx + Math.cos(t.ry || 0) * dz) / d < -0.35;
    }
    return Math.abs(s.x - t.x) > 4 && Math.sign(s.x - t.x) === -Math.sign(t.f || 1);
  },

  // Multiplicador de la pasiva ANTES del golpe. t: monstruo, o jugador si esJug.
  armaMult(s, t, basico, esJug) {
    const a = armaDe(s.c), P = PASIVAS[a.pas];
    let k = basico ? 1 : a.hab || 1;
    if (!P) return k;
    const ahora = Date.now();
    if (a.pas === 'partir') { if (esJug ? this.aura(t, 'escudoPoder') : this.auraMon(t, 'caparazon')) k *= 1 + P.k; }
    else if (a.pas === 'concentra') { if (ahora - (s.quietoT || 0) >= P.ms) k *= 1 + P.k; }
    else if (a.pas === 'punzar') { if (this.porEspalda(s, t)) k *= 1 + P.k; }
    return k;
  },

  // DESPUES de un golpe a un monstruo (real: daño que entro).
  armaTras(s, o, real, basico) {
    const pas = this.pasiva(s), P = PASIVAS[pas];
    if (!P || !basico || o.muere || !(real > 0)) return;
    const ahora = Date.now();
    if (pas === 'conmocion' && !o.jefe && ahora >= (o.inmuneAtur || 0) && Math.random() < P.p) {
      o.inmuneAtur = ahora + P.ms + P.inmune;
      this.ponerAuraMon(o, 'aturdido', P.ms, { de: s.id });
    } else if (pas === 'toxina') {
      const prev = o.au.toxina && o.au.toxina.hasta > ahora ? o.au.toxina.prox : 0;   // relanzarlo no atrasa el tick
      this.ponerAuraMon(o, 'toxina', P.ms, { de: s.id, tick: Math.max(1, Math.round(s.st.atk * P.k * (s.m3 ? 3 : 1))), prox: prev || ahora + P.cada });
    }
  },
  // Lo mismo contra un jugador (solo si puedeHerirJugador ya dijo que si).
  armaTrasJug(s, t, basico) {
    const pas = this.pasiva(s), P = PASIVAS[pas];
    if (!P || !basico || t.muerto) return;
    const ahora = Date.now();
    if (pas === 'conmocion' && ahora >= (t.inmuneAtur || 0) && Math.random() < P.p) {
      t.inmuneAtur = ahora + P.ms + P.inmune;
      this.ponerAura(t, 'aturdido', P.ms);
    } else if (pas === 'toxina') {
      const prev = t.au && t.au.toxina && t.au.toxina.hasta > ahora ? t.au.toxina.prox : 0;
      this.ponerAura(t, 'toxina', P.ms, { de: s.id, prox: prev || ahora + P.cada });
    }
  },

  // ¿Este golpe basico es el tercero de las Dagas Cruzadas? (lo cuenta el servidor)
  golpeDoble(s) {
    if (this.pasiva(s) !== 'doble') return false;
    s.nGolpe = ((s.nGolpe || 0) + 1) % PASIVAS.doble.cada;
    return s.nGolpe === 0;
  },
  // Varita Runica: a quien rebota el proyectil (el enemigo mas cercano al primero).
  rebote(s, o) {
    if (this.pasiva(s) !== 'trazado' || !o) return null;
    const w = s.m3 ? this.iniciar3d() : this.mundoDe(s), px = PASIVAS.trazado.px;
    let otro = null, md = s.m3 ? px / 17 : px;
    for (const x of w.mons.values()) {
      if (x === o || x.muere || x.vuelve || (x.i3 || 0) !== (o.i3 || 0)) continue;
      const d = s.m3 ? Math.hypot(x.x - o.x, x.z - o.z) : Math.hypot(x.x - o.x, x.y - o.y);
      if (d < md) { md = d; otro = x; }
    }
    return otro;
  },
  // Arco Corto: velocidad tras disparar. Con 400 ms de gracia por la red.
  trasDisparo(s) { if (this.pasiva(s) === 'reposicion') this.ponerAura(s, 'reposicion', PASIVAS.reposicion.ms); },
  velArma(s, ahora) { const x = s.au && s.au.reposicion; return x && x.hasta + 400 > ahora ? 1 + PASIVAS.reposicion.k : ahora < (s.repoT || 0) ? 1 + PASIVAS.reposicion.k : 1; },

  // Orbe Flotante: ¿se come este proyectil?
  orbitaBloquea(s, fuente) {
    if (!fuente || !(fuente.bala || fuente.proy) || fuente.pct || fuente.zona || this.pasiva(s) !== 'orbita') return false;
    if ((fuente.duelo || fuente.pvp) && !fuente.proy) return false;
    const ahora = Date.now();
    if (ahora < (s.orbT || 0)) return false;
    s.orbT = ahora + PASIVAS.orbita.cd;
    this.aDe(s, { t: 'ph', p: s.id, d: 0, esq: 1, from: fuente.id || 0 });
    this.enviar(s, { t: 'mec', k: 'orbita', p: s.id });
    return true;
  },

  // ── CURACION ──
  curaMult(s, a) {
    let k = s && s.c ? armaDe(s.c).cura || 1 : 1;
    // Cetro Bendito: lo lleva quien recibe la cura o alguien vivo de su grupo, cerca.
    const g = this.grupoDe ? this.grupoDe(a) : null;
    const lista = g ? this.sesionesGrupo(g) : [a];
    if (lista.some(x => x.c && !x.muerto && x.k === a.k && (x.i3 || 0) === (a.i3 || 0) && this.pasiva(x) === 'bendicion')) k *= 1 + PASIVAS.bendicion.k;
    return k;
  },
  // Baculo de la Mano: el 20% de la cura, repartido en los 2 s siguientes.
  tras_cura(s, a, n) {
    if (!s || !s.c || this.pasiva(s) !== 'sostener' || a.muerto) return;
    const ahora = Date.now();
    a.sost = { hasta: ahora + PASIVAS.sostener.ms, prox: ahora + 1000, n: Math.max(1, Math.round(n * PASIVAS.sostener.k / 2)) };
    this.ponerAura(a, 'sostener', PASIVAS.sostener.ms);
  },
  sanarPlano(a, n) {   // cura fija: sin critico, sin amenaza y sin volver a disparar pasivas
    const real = Math.min(Math.round(n), Math.max(0, Math.ceil(a.st.maxHp - a.hp)));
    if (real <= 0 || a.muerto) return 0;
    a.hp = Math.min(a.st.maxHp, a.hp + real);
    this.aDe(a, { t: 'cu', p: a.id, n: real, c: 0 });
    return real;
  },

  // ── CADA TICK ── (desde tickJugador, 2D y 3D)
  armaTickJug(s, ahora) {
    if (s.sost && ahora >= s.sost.prox) {
      this.sanarPlano(s, s.sost.n); s.sost.prox += 1000;
      if (ahora >= s.sost.hasta - 50) s.sost = null;
    }
    const tx = s.au && s.au.toxina;
    if (tx && ahora >= tx.prox && ahora <= tx.hasta + 150) {
      tx.prox += PASIVAS.toxina.cada;
      const de = this.sesiones.get(tx.de);
      if (de && de.c && this.puedeHerirJugador(de, s)) {
        const duelo = this.rivalDuelo(s) === de;
        this.herir(s, Math.max(1, Math.round(s.st.maxHp * 0.01)), duelo ? { id: 0, duelo: de.id, zona: true } : { id: 0, pvp: de.id, zona: true });
        if (duelo && s.hp <= 1 && s.duelo) this.terminarDuelo(de, de, '');
        if (s.muerto) return;
      }
    }
    if (this.pasiva(s) === 'humo' && ahora >= (s.humoEn || 0)) {
      s.humoEn = ahora + 1000;
      const P = PASIVAS.humo;
      const cerca = s.m3 ? this.aliadosCerca3d(s, P.m) : this.aliadosCerca(s, P.m * 34);
      // Dos incensarios no se suman sobre la misma persona.
      for (const a of cerca) if (a.hp < a.st.maxHp && ahora >= (a.humoT || 0)) { a.humoT = ahora + 950; a.hp = Math.min(a.st.maxHp, a.hp + a.st.maxHp * P.k); }
    }
  },
  // v490: Nube de Veneno (pícaro). Usa la misma aura que la Cerbatana; si ya tenía una más fuerte, se queda la fuerte.
  envenenarHab(s, o, h, mh) {
    const ahora = Date.now(), cada = PASIVAS.toxina.cada, n = Math.max(1, Math.round(h.venenoMs / cada));
    const tick = Math.max(1, Math.round(s.st.atk * h.veneno * (mh || 1) / n));
    const ya = o.au.toxina && o.au.toxina.hasta > ahora ? o.au.toxina : null;
    if (ya && ya.tick >= tick && ya.hasta >= ahora + h.venenoMs) return;
    this.ponerAuraMon(o, 'toxina', h.venenoMs, { de: s.id, tick: Math.max(tick, ya ? ya.tick : 0), prox: ya ? ya.prox : ahora + cada });
  },
  // Veneno de la Cerbatana sobre un monstruo. true: murio.
  armaTickMon(o, ahora) {
    const tx = o.au.toxina;
    if (!tx || o.muere || o.vuelve || ahora < tx.prox || ahora > tx.hasta + 150) return false;
    tx.prox += PASIVAS.toxina.cada;
    const s = this.sesiones.get(tx.de), es3 = o.cl === '~3d' || o.z !== undefined;
    const quien = s && s.c && s.k === o.cl ? s : null;
    const d = quien ? this.mitigar(quien, o, tx.tick) : tx.tick;
    if (es3) { const r = this.danar3d(o, d, quien); this.aCerca3d(o, { t: 'at3', p: tx.de, tg: o.id, d: r, c: 0, dot: 1 }); }
    else { this.aClave(o.cl, { t: 'at', p: tx.de, s: -3, f: 1, h: [[o.id, d, 5]] }); this.danar(o, d, quien, 1); }
    return !!o.muere;
  },

  // ── FRASCO DE HIERBAS ── { t: 'infusion' }
  cargasInfusion(c, ahora = Date.now()) {
    const P = PASIVAS.infusion, v = c.inf && typeof c.inf.t === 'number' ? c.inf : (c.inf = { n: P.cargas, t: ahora });
    const ganadas = Math.floor((ahora - v.t) / P.recarga);
    if (v.n >= P.cargas) v.t = ahora;
    else if (ganadas > 0) { v.n = Math.min(P.cargas, v.n + ganadas); v.t = v.n >= P.cargas ? ahora : v.t + ganadas * P.recarga; }
    return v;
  },
  infusion(s) {
    if (s.muerto || this.pasiva(s) !== 'infusion' || this.aura(s, 'aturdido') || this.aura(s, 'bloque')) return;
    const ahora = Date.now(), P = PASIVAS.infusion;
    if (ahora < (s.infT || 0)) return;
    const v = this.cargasInfusion(s.c, ahora);
    if (v.n <= 0) return this.no(s, `La infusión se recarga: falta ${Math.ceil((v.t + P.recarga - ahora) / 1000)} s.`);
    if (s.hp >= s.st.maxHp) return this.no(s, 'Ya tienes la vida al máximo.');
    s.infT = ahora + 1000;
    v.n--; s.sucio = true;
    this.sanarPlano(s, s.st.maxHp * P.k);
    this.enviar(s, { t: 'infusion', n: v.n, en: v.n < P.cargas ? v.t + P.recarga - ahora : 0 });
  },

  // Un jefe a veces suelta un arma de tu clase que no tengas.
  armaDeClase(c, rzMax, exacta) {
    const ids = Object.keys(ARMAS).filter(id => ARMAS[id].clase && armaPara(id, c.clase) && !c.armas.includes(id) && (exacta ? ARMAS[id].rz === rzMax : ARMAS[id].rz <= rzMax));
    return ids.length ? ids[Math.floor(Math.random() * ids.length)] : null;
  },
  dropArma(s, o, n) {
    const c = s.c;
    if (!c.clase || !o || !o.jefe || Math.random() >= 0.04 / Math.max(1, n || 1)) return;
    const id = this.armaDeClase(c, RZ_ARMA.reduce((m, r, i) => c.nivel >= r.nv ? i : m, -1));
    if (!id) return;
    c.armas.push(id); s.sucio = true;
    this.enviar(s, { t: 'toast', ok: true, imp: 1, m: `⚔️ ¡El jefe soltó un arma! ${ARMAS[id].nombre} (${RZ_ARMA[ARMAS[id].rz].nombre}). Equípala en tu inventario.` });
    this.yoLuego(s, true);
  },
  // Al cambiar de clase o entrar: un arma de otra clase se guarda y vuelve la katana.
  revisarArma(c) {
    if (armaPara(c.arma || '', c.clase)) return false;
    c.arma = 'katana';
    return true;
  },

  // ── REGALO AL MODERADOR ── (dueño, 2-dic-2026) Los cinco duendes, para siempre, a Josemiguel ACHE.
  // Se concede a su CUENTA, no a su nombre: la primera vez se busca en el indice del ranking la unica cuenta
  // registrada con ese nombre exacto y Nv 37+ (el que tenia ese dia) y se guarda su uid. Despues solo cuenta el uid.
  // v410 (3-dic-2026): no le llegaba nada. Antes se buscaba en el ranking UNA sola fila con ese nombre y, si habia
  // 0 o 2 (cuentas unidas, filas viejas), se rendia en silencio. Ahora decide la cuenta con la que entra: los nombres
  // son unicos, asi que la cuenta registrada que se llama asi (Nv 37+) es la suya. El uid guardado solo cambia de
  // cuenta si la anterior ya no lleva ese nombre. Ademas recibe el rol de moderador (dueño: «que tenga el Modo Dios»):
  // 'mod' nunca mueve oro, skins, copias ni pedidos (SOLO_DUENO en dios.js).
  async regaloMod(s) {
    const c = s.c;
    if (!c || s.cerrado) return;
    if (this.modUid === undefined) this.modUid = (await this.state.storage.get('regalo:mod408')) || null;
    if (c.uid !== this.modUid) {
      if (c.nombre !== MOD_NOMBRE || (c.nivel | 0) < MOD_NV || !/^(tg|web):/.test(c.uid)) return;
      if (this.modUid) {
        const f = (await this.rkCargar()).get(this.modUid);
        if (f && f[0] === MOD_NOMBRE) { console.warn('[MMO regalo] otra cuenta con el nombre del moderador:', c.uid, 'guardada:', this.modUid); return; }
      }
      this.modUid = c.uid;
      await this.state.storage.put('regalo:mod408', c.uid);
      console.log('[MMO regalo] moderador ->', c.uid);
    }
    if (s.cerrado || s.c !== c) return;
    let cambio = false;
    if (!s.dios) { s.dios = 'mod'; cambio = true; this.enviar(s, { t: 'toast', ok: true, imp: 1, m: '🛡️ Eres moderador de Duende Quest: pulsa F2 (o Ajustes → Modo Dios) para abrir tu panel.' }); }
    const faltan = ['esmeralda', 'rubi', 'sombra', 'solar', 'cosmico'].filter(id => Object.hasOwn(SKINS, id) && !c.skins.includes(id));
    if (faltan.length) {
      c.skins.push(...faltan); cambio = true;
      await this.guardar(s);
      this.enviar(s, { t: 'toast', ok: true, imp: 1, m: `🎁 El Duende te regala ${faltan.map(id => SKINS[id].nombre).join(', ')}: son tuyos para siempre. ¡Gracias por cuidar el juego!` });
    }
    if (cambio && !s.cerrado) this.actualizarYo(s);
  },
  esVara(s) { const cl = CLASES[s.c.clase]; return !!(cl && cl.basico === 'vara'); },
};
