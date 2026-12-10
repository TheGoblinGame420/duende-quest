// ═══════════════════════════════════════════════════════
// CARAVANA DEL MERCADER Y HORDA (v464): evento cooperativo del 2D.
//
// Cada 18-26 min, en una zona abierta con gente (sin invasion ni lluvia
// alli), una caravana con su llama cruza la zona de izquierda a derecha.
// Una horda de asaltantes sale a su paso: si alguno llega a la carreta, la
// carreta se detiene y pierde vida. Al pasar el 65 % del camino llega el
// Cabecilla de la horda. Si la caravana llega al otro lado, quienes la
// defendieron (ayudaron contra 2+ asaltantes, el Cabecilla vale 3) cobran
// oro y XP; con 4+ ayudas, ademas un objeto. Si la carreta cae o se acaba
// el tiempo, no hay premio.
//
// Lo decide SIEMPRE el servidor (posicion, vida, quien ayudo, premio).
// Nada de mTON ni token. Se mezcla en MmoWorld y cuelga de tickEventos.
// ═══════════════════════════════════════════════════════
import { MAPAS, MONSTRUOS, RAREZAS, xpParaSubir, nombreItem } from '../../mmo/js/data.js';
import { esZonaAbierta } from './eventos.js';

export const CARAVANA = {
  cadaMin: [18, 26],     // minutos entre caravanas
  primeraMin: [6, 10],   // la primera tras llegar gente
  maxMs: 4 * 60 * 1000,  // tope de duracion
  vel: 22,               // px/s de la carreta (sin asaltantes cerca)
  hpBase: 120, hpJug: 40,
  oleadaMs: 8000,        // cada cuanto sale un grupo de asaltantes
  topeVivos: 7,
  frena: 150,            // con un asaltante a esta distancia la carreta para
  muerde: 70,            // y a esta le hace dano
  danoSeg: 3,            // por asaltante y segundo
  jefeEn: 0.65,          // fraccion del camino en que llega el Cabecilla
  ayudaMin: 2, ayudaItem: 4,
  envioMs: 500,          // cada cuanto se manda el estado a la zona
};
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const azar = l => l[Math.floor(Math.random() * l.length)];

export const Caravana2d = {
  tickCaravana(ahora, porClave) {
    if (!this.proxCaravana) this.proxCaravana = ahora + rnd(CARAVANA.primeraMin[0], CARAVANA.primeraMin[1]) * 60000;
    const cv = this.caravana;
    if (cv) return this.moverCaravana(cv, ahora, porClave);
    if (ahora < this.proxCaravana) return;
    const ocupadas = new Set([this.evento && this.evento.mapa, this.lluvia && this.lluvia.mapa]);
    const zonas = Object.keys(porClave).filter(k => esZonaAbierta(k) && !ocupadas.has(k) && porClave[k].some(s => s.c && !s.m3));
    if (!zonas.length) { this.proxCaravana = ahora + 60000; return; }
    this.empezarCaravana(azar(zonas), ahora);
  },

  empezarCaravana(mapaId, ahora = Date.now()) {
    const mp = MAPAS[mapaId];
    if (!mp || this.caravana || !esZonaAbierta(mapaId)) return null;
    const n = Math.max(1, this.presentesEn(mapaId).length);
    const hp = CARAVANA.hpBase + CARAVANA.hpJug * (n - 1);
    this.sigCaravana = (this.sigCaravana || 0) + 1;
    const ancho = mp.ancho || 2000;
    const cv = this.caravana = {
      id: this.sigCaravana, mapa: mapaId, x: 160, x0: 160, x1: ancho - 160, hp, max: hp,
      inicio: ahora, fin: ahora + CARAVANA.maxMs, ult: ahora, oleadaEn: ahora + 4000, envio: 0,
      jefe: 0, para: false, part: new Set(), ayuda: new Map(),
    };
    this.proxCaravana = ahora + CARAVANA.maxMs + rnd(CARAVANA.cadaMin[0], CARAVANA.cadaMin[1]) * 60000;
    this.a2d({ t: 'aviso', m: `🦙 Una caravana de mercaderes cruza ${mp.nombre} y una horda quiere asaltarla. ¡Protégela hasta el otro lado!` });
    this.enviarCaravana(true);
    return cv;
  },

  asaltantesVivos(cv) {
    const r = [];
    for (const o of this.mundoK(cv.mapa).mons.values()) if (o.ex && o.ex.car === cv.id && !o.muere) r.push(o);
    return r;
  },

  moverCaravana(cv, ahora, porClave) {
    if (ahora >= cv.fin) return this.terminarCaravana(false, 'tiempo');
    const dt = Math.min(1, (ahora - cv.ult) / 1000);
    cv.ult = ahora;
    const vivos = this.asaltantesVivos(cv);
    let cerca = 0, muerden = 0;
    for (const o of vivos) {
      const d = Math.abs(o.x - cv.x);
      if (d < CARAVANA.frena) cerca++;
      if (d < CARAVANA.muerde) muerden++;
    }
    cv.para = cerca > 0;
    if (muerden) {
      cv.hp = Math.max(0, cv.hp - muerden * CARAVANA.danoSeg * dt);
      if (cv.hp <= 0) return this.terminarCaravana(false, 'cayo');
    }
    if (!cv.para) cv.x = Math.min(cv.x1, cv.x + CARAVANA.vel * dt);
    if (cv.x >= cv.x1 && !vivos.length) return this.terminarCaravana(true);
    const jug = (porClave[cv.mapa] || []).filter(s => s.c && !s.muerto && !s.m3);
    const mp = MAPAS[cv.mapa];
    const avance = (cv.x - cv.x0) / (cv.x1 - cv.x0);
    // El Cabecilla, una vez.
    if (!cv.jefe && avance >= CARAVANA.jefeEn && jug.length) {
      const k = mp.monstruos[mp.monstruos.length - 1];
      const o = this.crearMonstruo(cv.mapa, k, clamp(cv.x + 420, 200, mp.ancho - 120), {
        nv: mp.nv[1], hpX: 6 * (1 + 0.5 * (jug.length - 1)), atkX: 1.2, agresivo: true, radioAgro: 300,
        ex: { car: cv.id, cap: 1, nom: 'Cabecilla de la horda', ti: '#a3e635' },
      });
      cv.jefe = o.id;
      this.aClave(cv.mapa, { t: 'emote', m: '⚔️ ¡El Cabecilla de la horda se lanza sobre la caravana!' });
    }
    // Oleadas: salen por delante de la carreta (o por detras, a veces).
    if (ahora >= cv.oleadaEn && jug.length && cv.x < cv.x1 - 100) {
      cv.oleadaEn = ahora + CARAVANA.oleadaMs;
      const nv = clamp(Math.round(jug.reduce((a, s) => a + s.c.nivel, 0) / jug.length), mp.nv[0], mp.nv[1]);
      const hpX = 1.2 * (1 + 0.1 * (jug.length - 1));
      const cuantos = Math.min(CARAVANA.topeVivos - vivos.length, 2 + Math.floor(Math.random() * 2) + (jug.length > 2 ? 1 : 0));
      for (let i = 0; i < cuantos; i++) {
        const lado = Math.random() < 0.8 ? 1 : -1;
        const k = azar(mp.monstruos);
        this.crearMonstruo(cv.mapa, k, clamp(cv.x + lado * rnd(330, 480), 120, mp.ancho - 120), {
          nv, hpX, agresivo: true, radioAgro: 200,
          ex: { car: cv.id, nom: 'Asaltante ' + MONSTRUOS[k].nombre, ti: '#a3e635' },
        });
      }
    }
    if (ahora >= cv.envio) this.enviarCaravana();
  },

  // Los asaltantes sin nadie con quien pelear van a por la carreta (pensar() de world.js).
  // Devuelve la x a la que caminar, o null.
  metaAsaltante(o) {
    const cv = this.caravana;
    if (!cv || !o.ex || o.ex.car !== cv.id || cv.mapa !== o.cl) return null;
    return Math.abs(cv.x - o.x) > 40 ? cv.x : null;
  },

  infoCaravana() {
    const cv = this.caravana;
    if (!cv) return { t: 'car', on: false };
    return { t: 'car', on: true, id: cv.id, mapa: cv.mapa, x: Math.round(cv.x), x0: cv.x0, x1: cv.x1, hp: Math.ceil(cv.hp), max: cv.max, para: cv.para ? 1 : 0, ms: Math.max(0, cv.fin - Date.now()) };
  },

  enviarCaravana(todos) {
    const cv = this.caravana;
    if (!cv) return;
    cv.envio = Date.now() + CARAVANA.envioMs;
    const t = JSON.stringify(this.infoCaravana());
    for (const s of this.sesiones.values()) if (s.c && !s.m3 && (todos ? true : s.k === cv.mapa)) this.enviar(s, t);
  },

  // Desde alMorirEspecial (eventos.js).
  alMorirAsaltante(o) {
    const cv = this.caravana;
    if (!cv || o.ex.car !== cv.id) return;
    this.anotarParticipantes(cv, o);   // mismo criterio que las invasiones (cv.ayuda / cv.part)
    if (o.ex.cap) this.aClave(cv.mapa, { t: 'emote', m: '🦙 ¡Cayó el Cabecilla! La horda pierde fuerza.' });
  },

  terminarCaravana(ok, por) {
    const cv = this.caravana;
    if (!cv) return;
    this.caravana = null;
    const mp = MAPAS[cv.mapa];
    const w = this.mundoK(cv.mapa);
    for (const o of [...w.mons.values()]) {
      if (!o.ex || o.ex.car !== cv.id) continue;
      w.mons.delete(o.id);
      if (!o.muere) this.aClave(cv.mapa, { t: 'md', id: o.id, pr: [], fuera: 1 });
    }
    const fin = { t: 'car', on: false, fin: ok ? 'llego' : por, mapa: cv.mapa };
    if (!ok) {
      this.a2d({ t: 'aviso', m: por === 'cayo' ? `💥 La horda asaltó la caravana en ${mp.nombre}. Esta vez no hubo premio.` : `⌛ La caravana se retiró de ${mp.nombre} sin llegar a destino.` });
      this.a2d(fin);
      return;
    }
    const nombres = [];
    for (const [uid, n] of cv.ayuda) {
      if (n < CARAVANA.ayudaMin) continue;
      const s = this.porUid.get(uid);
      if (!s || !s.c || s.cerrado) continue;
      const c = s.c;
      const nv = clamp(c.nivel, mp.nv[0], mp.nv[1]);
      const sano = cv.hp / cv.max;   // mejor estado, mejor propina
      const xp = Math.round(xpParaSubir(nv) * 0.22);
      const oro = Math.round(30 * nv * (0.8 + 0.4 * sano) * rnd(0.9, 1.1));
      c.oro += oro;
      c.caravanas = (c.caravanas || 0) + 1;
      let it = null;
      if (n >= CARAVANA.ayudaItem) it = this.darItem(s, this.generarItem(nv, 1));
      this.sumarXp(s, xp);
      s.sucio = true;
      this.enviar(s, { t: 'gana', xp, oro, drops: [], item: it, x: Math.round(s.x), y: Math.round(s.y - 80) });
      this.enviar(s, { t: 'toast', m: `🦙 ¡Caravana a salvo! El mercader te paga: +${xp} XP · +${oro} oro${it ? ' · ' + RAREZAS[it.r].nombre + ': ' + nombreItem(it) : ''}`, ok: true });
      this.revisarLogros && this.revisarLogros(s);
      this.actualizarYo(s);
      nombres.push(c.nombre);
    }
    this.a2d({ t: 'aviso', m: `🦙 La caravana llegó a salvo al otro lado de ${mp.nombre}. Defensores: ${nombres.slice(0, 6).join(', ') || '—'}${nombres.length > 6 ? ' y ' + (nombres.length - 6) + ' más' : ''}` });
    this.a2d(fin);
  },
};
