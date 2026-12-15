// ═══════════════════════════════════════════════════════
// DUENDE QUEST ORIGINS — sorpresas del mundo abierto 3D
//
// Se mezcla en MmoWorld (Object.assign sobre su prototipo), como eventos.js
// lo hace para el 2D. Tres cosas:
//  1. ELITES RAROS: en una zona con gente, de vez en cuando aparece un
//     monstruo con nombre propio y tinte dorado o plateado (x6 de vida). A
//     cada uno que lo peleo: objeto raro seguro, mucha XP y oro.
//  2. INVASIONES: cada 14-18 min, en la zona donde hay mas gente, llegan
//     oleadas agresivas cerca de los jugadores. Meta compartida que escala con
//     los presentes; al cumplirla llega un Capitan. Si cae a tiempo, todos los
//     que pelearon cobran (XP, oro y un objeto).
//  3. COFRES: 3 por zona (mmo/js/mundo3d.js cofres3d); cada jugador abre
//     cada uno una vez cada 30 min.
// Lo decide el servidor; nada de esto da mTON.
// ═══════════════════════════════════════════════════════
import { MAPAS, MONSTRUOS, RAREZAS, statsMonstruo, xpParaSubir, nombreItem, MISIONES, AFIJOS } from '../../mmo/js/data.js';
import { zonaEn, cofres3d, COFRE3D_DIST, alturaEn, MUNDO, ARENA3D } from '../../mmo/js/mundo3d.js';
import { COFRE_TIPOS, COFRE_CADA_MS, cuentaCofreDia, AVISO_COFRES_DIA } from './eventos.js';
// Los cofres del 3D estan escondidos (hay que explorar y, el legendario, volar
// hasta lo alto): pagan mas que los del 2D y el legendario siempre trae equipo.
const COFRE3D_X = { comun: { oro: 3, equipo: 0.15 }, epico: { oro: 4, equipo: 0.4 }, legendario: { oro: 5, equipo: 1 } };

const K3 = '~3d';
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const azar = l => l[Math.floor(Math.random() * l.length)];
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export const RARO3D_TIRADA_MS = 60 * 1000, RARO3D_PROB = 0.15, RARO3D_REAPARECE_MS = 15 * 60 * 1000, RARO3D_VIDA_MS = 15 * 60 * 1000;
// Duende Ladron: tirada propia por minuto y zona, 20 min de enfriamiento por zona, vive 60 s huyendo.
export const LADRON_PROB = 0.06, LADRON_ENFRIA_MS = 20 * 60 * 1000, LADRON_VIDA_MS = 60 * 1000, LADRON_GOLPES = 15, LADRON_TINTE = '#b5d334';
export const INV3D_CADA_MIN = [14, 18], INV3D_DURA_MS = 5 * 60 * 1000, INV3D_AVISO_MS = 90 * 1000, BENDITA_MS = 15 * 60 * 1000;
const NOMBRES = ['Ojoplata', 'Zarpadorada', 'Grishnak el Viejo', 'Morgra', 'Colmillo de Oro', 'Vorgath', 'Lunargenta',
  'Skarn el Errante', 'Brasaviva', 'Ulmo Sombrío', 'Kragga', 'Nébula', 'Torvo Dientefrío', 'Rengo el Codicioso'];
const TINTES = ['#ffd84a', '#e5e7eb'];
const INVASION = {
  noche: 'Invasión de no muertos', amanecer: 'Invasión goblin', selva: 'Invasión de la selva', tormenta: 'Invasión arcana',
  desierto: 'Invasión del desierto', castillo: 'Asalto de la corte', cumbres: 'Invasión del ocaso', cavernas: 'Invasión abisal',
  abismo: 'Marea abisal', acantilados: 'Tormenta mágica',
};
const zonaAbierta = z => !!(MAPAS[z] && MAPAS[z].zona && MAPAS[z].monstruos && MAPAS[z].monstruos.length);

export const Eventos3D = {
  // Un monstruo especial (sin campamento): raro, invasor o capitan.
  crearEspecial3d(k, x, z, o2) {
    const W = this.iniciar3d(), def = MONSTRUOS[k], nv = o2.nv || def.nivel, st = statsMonstruo(k, nv);
    const hp = Math.round(st.hp * (o2.hpX || 1));
    const o = {
      id: W.sig++, k, nv, campo: -1, mapa: o2.zona, jefe: !!o2.jefe, dispara: !!def.dispara, persiste: true, agresivo: !!o2.agresivo,
      x, z, hx: x, hz: z, ry: 0, hp, max: hp, atk: Math.round(st.atk * (o2.atkX || 1)), vel: st.vel, y: 0, h: 0,
      dano: new Map(), amen: new Map(), au: {}, cl: K3, obj: 0, atkEn: 0, golpeT: 0, st: 0, paseo: 0, destino: null,
      ex3: o2.ex || null, expira: o2.expira || 0,
    };
    W.mons.set(o.id, o);
    return o;
  },
  // Donde aparece algo cerca de un jugador: a 18-30 m, en tierra y en la misma zona.
  puntoCerca3d(s, zona) {
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2, d = rnd(18, 30), x = s.p.x + Math.cos(a) * d, z = s.p.z + Math.sin(a) * d;
      if (Math.hypot(x - ARENA3D.x, z - ARENA3D.z) < ARENA3D.r + 15) continue;   // nunca junto a la arena del jefe mundial (novatos)
      if (zonaEn(x, z) === zona && alturaEn(x, z) > MUNDO.agua + 0.5) return { x, z };
    }
    const x = s.p.x + 10, z = s.p.z;
    if (Math.hypot(x - ARENA3D.x, z - ARENA3D.z) < ARENA3D.r + 15) return null;   // quien llama decide (el raro no sale)
    return { x, z };
  },

  tickEventos3d(ahora, jugadores) {
    const W = this.iniciar3d();
    const porZona = {};
    for (const s of jugadores) {
      if (s.i3 || s.muerto) continue;
      const z = zonaEn(s.p.x, s.p.z);
      if (zonaAbierta(z)) (porZona[z] = porZona[z] || []).push(s);
    }
    // Duende Ladron (antes de las caducidades: el suyo vence aunque le esten pegando).
    this.tickLadron3d(W, ahora, porZona);
    this.tickCuy3d(W, ahora, porZona);   // secretos.js: el Cuy Dorado (usa la huida del ladrón)
    if (this.tickLeyendas3d) this.tickLeyendas3d(ahora, porZona);   // leyendas.js (v484)
    // Monstruos especiales que caducan sin pelear (un raro que nadie encontro).
    // Si el raro huye con daño encima: consuelo de bronce a quien hizo al menos el 5 %.
    for (const o of W.mons.values()) if (o.expira && ahora > o.expira && !o.muere && !o.obj) { W.mons.delete(o.id); this.aClave(K3, { t: 'md3', id: o.id, huye: 1 }); if (o.ex3 && o.ex3.raro) { (W.raros || (W.raros = {}))[o.mapa] = { id: 0, prox: ahora + RARO3D_REAPARECE_MS }; if (o.dano && o.dano.size) this.bronceRaro3d(o); } }
    // Raros: una tirada por minuto en cada zona con gente.
    W.raros = W.raros || {};
    for (const z in porZona) {
      const R = W.raros[z] || (W.raros[z] = { id: 0, prox: ahora + rnd(2, 5) * 60000 });
      if (ahora < R.prox) continue;
      R.prox = ahora + RARO3D_TIRADA_MS;
      const vivo = R.id && W.mons.get(R.id);
      if (vivo && !vivo.muere) continue;
      if (Math.random() < RARO3D_PROB) this.crearRaro3d(z, azar(porZona[z]));
    }
    // Invasiones.
    if (!W.inv3prox) W.inv3prox = ahora + rnd(INV3D_CADA_MIN[0], INV3D_CADA_MIN[1]) * 60000;
    const ev = W.inv3;
    // Gran Invasion diaria a las 21:00 de Lima (UTC-5): cita fija de la comunidad, meta x1,5.
    const lima = new Date(ahora - 5 * 3600e3), lh = lima.getUTCHours(), lm = lima.getUTCMinutes(), hoyL = lima.toISOString().slice(0, 10);
    const m21 = Date.UTC(lima.getUTCFullYear(), lima.getUTCMonth(), lima.getUTCDate(), 21) + 5 * 3600e3;   // 21:00 Lima en ms reales
    if (!ev && (lh === 20 && lm >= 57 || lh === 21 && lm < 30) && W.granHoy !== hoyL) {   // hasta 21:29 por si otra invasion seguia en pie a las 20:57
      W.granHoy = hoyL; W.granProx = 1; W.inv3prox = Math.max(m21, ahora + 60000);
      if (W.inv3pre) { W.inv3pre = null; this.aClave(K3, { t: 'inv3', on: false, pre: 0 }); }   // unos tambores sueltos ceden su sitio a la Gran Invasion
    } else if (W.granProx && !ev && !W.inv3pre) {
      if (lh === 21 || (lh === 20 && lm >= 57)) W.inv3prox = Math.min(W.inv3prox, Math.max(m21, ahora + 60000));   // si la reiniciaron, vuelve a su hora
      else W.granProx = 0;   // paso la hora sin nadie: mañana sera
    } else if (!ev && !W.inv3pre && !W.granProx && W.inv3prox > m21 - 15 * 60000 && W.inv3prox < m21 + 15 * 60000) {
      W.inv3prox = m21 + 15 * 60000 + rnd(0, 3) * 60000;   // las aleatorias no caen entre 20:45 y 21:15
    }
    if (ev) this.tickInvasion3d(ev, ahora, porZona[ev.zona] || []);
    else if (!W.inv3pre && W.inv3prox - ahora <= INV3D_AVISO_MS) {
      // Aviso previo: 1:30 antes ya se sabe donde sera (tambores), para que la gente llegue.
      let zona = this.zonaInvasion3d(porZona);
      // La Gran de las 21:00 no se pierde si todos esperan en el pueblo: va al Bosque Nocturno (Nv 1-6).
      if (!zona && W.granProx && jugadores.some(s => !s.i3 && !s.muerto)) zona = 'noche';
      if (zona) this.avisarInvasion3d(zona, ahora);
      else W.inv3prox = Math.max(W.inv3prox, ahora + 60000);
    } else if (W.inv3pre && ahora >= W.inv3prox) {
      let zona = W.inv3pre.zona;
      if (!(porZona[zona] || []).length) {
        // Nadie fue a la zona anunciada: los tambores se mueven a donde hay gente (o se aplaza).
        const otra = this.zonaInvasion3d(porZona);
        if (otra && otra !== zona) { zona = otra; this.aClave(K3, { t: 'aviso', m: `🥁 Los tambores se movieron a ${(MAPAS[zona] || {}).nombre || zona}` }); }
        else if (!W.inv3pre.gran) zona = null;   // la Gran empieza igual en la zona anunciada: la gente llega en camino
      }
      if (zona) this.empezarInvasion3d(zona, porZona, ahora);
      else if ((W.inv3pre.apl = (W.inv3pre.apl || 0) + 1) <= 4) {
        // Sin nadie en ningun lado: se aplaza 30 s (hasta 4 veces) y el contador del cliente se actualiza.
        W.inv3prox = ahora + 30000; W.inv3pre.en = W.inv3prox; this.aClave(K3, this.estadoInvasion3d());
      } else { W.inv3pre = null; W.inv3prox = ahora + 60000; this.aClave(K3, { t: 'inv3', on: false, pre: 0 }); }
    }
  },
  // La zona con mas gente (abierta y con monstruos).
  zonaInvasion3d(porZona) {
    const zonas = Object.keys(porZona);
    return zonas.length ? zonas.sort((a, b) => porZona[b].length - porZona[a].length)[0] : null;
  },
  avisarInvasion3d(zona, ahora) {
    const W = this.iniciar3d(), mp = MAPAS[zona];
    W.inv3prox = Math.max(W.inv3prox, ahora + INV3D_AVISO_MS);   // siempre 1:30 de aviso real
    W.inv3pre = { zona, en: W.inv3prox, gran: W.granProx ? 1 : 0 };
    this.aClave(K3, { t: 'aviso', m: W.granProx ? '🥁 ¡GRAN INVASIÓN de las 21:00! Todos a defender ' + mp.nombre : `🥁 Se oyen tambores en ${mp.nombre}: invasión en 1:30` });
    this.aClave(K3, this.estadoInvasion3d());
  },
  // Zona Bendecida tras ganar una invasion: +10 % de XP de caza un rato.
  zonaBendita3d(zona) {
    const e = (this.iniciar3d().zonaEstado || {})[zona];
    return !!(e && e.tipo === 'bendita' && Date.now() < e.hasta);
  },
  benditas3d() {
    const r = {}, ze = this.iniciar3d().zonaEstado || {}, ahora = Date.now();
    for (const z in ze) if (ze[z].tipo === 'bendita' && ze[z].hasta > ahora) r[z] = ze[z].hasta - ahora;
    return r;
  },

  // ── ELITES RAROS ──
  crearRaro3d(zona, cerca) {
    const W = this.iniciar3d(), mp = MAPAS[zona];
    const fi = this.fiestaTema();   // en fiestas, el elite tematico (calendario.js)
    const k = azar(mp.monstruos), nom = fi ? fi.jefe : azar(NOMBRES), ti = fi ? fi.color : azar(TINTES);
    const p = cerca ? this.puntoCerca3d(cerca, zona) : { x: 0, z: 0 };
    if (!p) return null;   // junto al Claro del Titán: este minuto no hay raro
    // Nivel a la medida de quien lo encuentra (su nivel +2, dentro del rango de la zona): el novato no muere por el "raro seguro".
    const nvR = Math.max(mp.nv[0], Math.min(mp.nv[1], ((cerca && cerca.c && cerca.c.nivel) || mp.nv[0]) + 2));
    // Afijo visible: furioso (pega +50 % bajo el 30 % de vida) o sanguinario (se cura al caer sus esbirros).
    const af = azar(['furioso', 'sanguinario']), expira = Date.now() + RARO3D_VIDA_MS;
    const o = this.crearEspecial3d(k, p.x, p.z, { zona, nv: nvR, hpX: 6, atkX: 1.3, ex: { raro: 1, nom, ti, af, fi: fi ? fi.id : undefined }, expira });
    // Dos esbirros normales de su misma especie a su lado (caducan con el); pelean de verdad.
    for (const lado of [-1, 1]) this.crearEspecial3d(k, p.x + lado * 3, p.z + lado * 1.5, { zona, nv: nvR, agresivo: true, ex: { esb: o.id }, expira });
    (W.raros || (W.raros = {}))[zona] = { id: o.id, prox: Date.now() + RARO3D_TIRADA_MS };
    const PISTA_AF = { furioso: 'pega +50% cuando le queda poca vida: guarda tu esquiva', sanguinario: 'se cura si caen sus esbirros: ve primero por él' };
    for (const s of this.sesiones3d()) if (zonaEn(s.p.x, s.p.z) === zona) this.enviar(s, { t: 'aviso', m: `★ ¡${nom}, élite de ${MONSTRUOS[k].nombre}, ronda ${mp.nombre} con dos esbirros! ${AFIJOS[af].emoji} ${AFIJOS[af].nombre}: ${PISTA_AF[af]}. Objeto raro seguro para quien lo venza.` });
    return o;
  },
  premioRaro3d(o) {
    const W = this.iniciar3d();
    (W.raros || (W.raros = {}))[o.mapa] = { id: 0, prox: Date.now() + RARO3D_REAPARECE_MS };
    const base = statsMonstruo(o.k, o.nv), nombres = [];
    // Quien pego o curo a quien lo peleaba (como en el 2D): el sanador del grupo tambien cobra.
    // Solo quien ayudo de verdad (10 % del daño, menos si eran muchos: 0,5 / pegadores, o una cura que se note) y sigue cerca: un golpe suelto no cobra.
    const total = [...o.dano.values()].reduce((a, b) => a + b, 0) || 1;
    const pegadores = Math.max(1, [...o.dano.values()].filter(v => v > 0).length), umbral = total * Math.min(0.1, 0.5 / pegadores);
    const quienes = new Set([...o.dano.keys(), ...(o.cura ? o.cura.keys() : [])]);
    for (const sid of quienes) {
      const s = this.sesiones.get(sid);
      if (!s || !s.c || !s.m3) continue;
      if ((o.dano.get(sid) || 0) < umbral && !((o.cura && o.cura.get(sid)) >= (o.max || 1) * 0.05)) continue;
      if (dist(s.p, o) > 80) continue;
      // Tambien cuenta para la mision de la cadena si es el monstruo que pide.
      const q = MISIONES[s.c.mis.i];
      if (q && o.k === q.tipo && s.c.mis.p < q.n) { s.c.mis.p++; if (s.c.mis.p === q.n) this.mision(s, null, true); }
      const xp = base.xp * 4, oro = base.oro * 5;
      s.c.oro += oro;
      s.c.raros = (s.c.raros || 0) + 1;
      this.dropFiesta(s, o, true);
      const it = this.darItem(s, this.generarItem(Math.min(o.nv, s.c.nivel), 1));   // nunca por encima de tu nivel: que se pueda equipar ya
      this.sumarXp(s, xp);
      this.progresoTarea && this.progresoTarea(s, 'raro');
      s.sucio = true;
      this.enviar(s, { t: 'gana', xp, oro, drops: [], item: it });
      this.enviar(s, { t: 'toast', ok: true, m: `★ ¡Venciste a ${o.ex3.nom}! +${xp} XP · +${oro} oro · ${RAREZAS[it.r].nombre}: ${nombreItem(it)}` });
      this.revisarLogros(s);
      this.yoLuego(s, true);
      nombres.push(s.c.nombre);
    }
    this.aClave(K3, { t: 'aviso', m: `★ ${o.ex3.nom} cayó${nombres.length ? ' ante ' + nombres.slice(0, 4).join(', ') : ''}.` });
  },
  // Raro que se va (caduca o huye) con daño encima: quien hizo al menos el 5 % se lleva el 25 % de XP y oro, sin objeto.
  bronceRaro3d(o) {
    const base = statsMonstruo(o.k, o.nv), total = [...o.dano.values()].reduce((a, b) => a + b, 0) || 1;
    for (const [sid, v] of o.dano) {
      const s = this.sesiones.get(sid);
      if (!s || !s.c || !s.m3 || v < total * 0.05 || dist(s.p, o) > 120) continue;
      const xp = Math.max(1, Math.round(base.xp * 4 * 0.25)), oro = Math.max(1, Math.round(base.oro * 5 * 0.25));
      s.c.oro += oro; this.sumarXp(s, xp); s.sucio = true;
      this.enviar(s, { t: 'gana', xp, oro, drops: [] });
      this.enviar(s, { t: 'toast', ok: true, m: `🥉 Huyó, pero te llevas algo: +${xp} XP · +${oro} oro` });
      this.yoLuego(s, true);
    }
  },

  // ── DUENDE LADRÓN ── Huye del jugador más cercano soltando oro con cada golpe; vence a los 60 s.
  tickLadron3d(W, ahora, porZona) {
    this.ladronT = this.ladronT || {}; this.ladronTir = this.ladronTir || {};
    for (const o of [...W.mons.values()]) {
      if (!o.ex3 || !o.ex3.ladron) continue;
      if (o.muere) { if (!o.ex3.pagado) { o.ex3.pagado = 1; this.premioLadron3d(o); } continue; }
      if (ahora > o.expira) {
        W.mons.delete(o.id); this.aClave(K3, { t: 'md3', id: o.id, huye: 1 });
        this.avisoZona3d(o.mapa, { t: 'aviso', m: o.ex3.cuy ? '💨 El Cuy Dorado se escapó…' : `💨 El Duende Ladrón escapó… se fue con su oro de ${(MAPAS[o.mapa] || {}).nombre || o.mapa}.` });
        continue;
      }
      this.huirLadron3d(o, porZona[o.mapa] || []);
    }
    // Nunca entre 20:45 y 21:15 de Lima (la Gran Invasion de las 21:00 es la cita de todos).
    const lima = new Date(ahora - 5 * 3600e3), lh = lima.getUTCHours(), lm = lima.getUTCMinutes();
    if ((lh === 20 && lm >= 45) || (lh === 21 && lm < 15)) return;
    for (const z in porZona) {
      if (z === 'pueblo' || (MAPAS[z] && MAPAS[z].pueblo)) continue;
      if (!this.ladronTir[z]) { this.ladronTir[z] = ahora + rnd(1, 3) * 60000; continue; }
      if (ahora < this.ladronTir[z] || ahora < (this.ladronT[z] || 0)) continue;
      this.ladronTir[z] = ahora + 60000;
      if (Math.random() >= LADRON_PROB) continue;
      this.ladronT[z] = ahora + LADRON_ENFRIA_MS;
      this.crearLadron3d(z, azar(porZona[z]), ahora);
    }
  },
  avisoZona3d(zona, msg) {
    for (const s of this.sesiones3d()) if (!s.i3 && zonaEn(s.p.x, s.p.z) === zona) this.enviar(s, msg);
  },
  crearLadron3d(zona, cerca, ahora) {
    const mp = MAPAS[zona], k = azar(mp.monstruos), p = this.puntoCerca3d(cerca, zona);
    if (!p) return null;
    const nv = clamp((cerca.c && cerca.c.nivel) || mp.nv[0], mp.nv[0], mp.nv[1]);
    const o = this.crearEspecial3d(k, p.x, p.z, { zona, nv, hpX: 2, atkX: 0, ex: { ladron: 1, nom: 'Duende Ladrón', ti: LADRON_TINTE, pagos: {} }, expira: ahora + LADRON_VIDA_MS });
    o.dormido = true; o.dispara = false; o.atk = 0;   // ia3d no lo mueve ni pega: solo huye (huirLadron3d)
    this.avisoZona3d(zona, { t: 'aviso', m: `💰 ¡Un Duende Ladrón huye con oro en ${mp.nombre}! Cada golpe suelta monedas: atrápalo en 60 s.`, x: Math.round(p.x), z: Math.round(p.z) });
    return o;
  },
  // Se aleja del jugador mas cercano (a menos de 25 m) a 1,2 x su paso normal, sin salir de su zona ni meterse al agua.
  huirLadron3d(o, jug) {
    if (this.auraMon(o, 'aturdido') || this.auraMon(o, 'oveja') || this.auraMon(o, 'raiz')) { o.st = 0; return; }
    if (Date.now() < (o.tropiezo || 0)) { o.st = 0; return; }   // tropieza 0,4 s tras cada golpe
    let cerca = null, dm = 25;
    for (const s of jug) { const d = dist(s.p, o); if (d < dm) { dm = d; cerca = s; } }
    if (!cerca) { o.st = 0; return; }
    const paso = Math.min(4.2 * (o.vel || 1) * 1.2, 5.6) * 0.1;   // paso de ia3d (4,2 x vel por s, tick de 100 ms) x 1,2, tope 5,6 m/s
    const base = Math.atan2(o.z - cerca.p.z, o.x - cerca.p.x);
    for (const giro of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) {
      const a = base + giro, nx = clamp(o.x + Math.cos(a) * paso, -MUNDO.limite, MUNDO.limite), nz = clamp(o.z + Math.sin(a) * paso, -MUNDO.limite, MUNDO.limite);
      if (zonaEn(nx, nz) !== o.mapa || alturaEn(nx, nz) <= MUNDO.agua + 0.5) continue;
      o.ry = Math.atan2(nx - o.x, nz - o.z); o.x = nx; o.z = nz; o.st = 1;
      return;
    }
    o.st = 0;   // acorralado contra el borde: ¡a por el!
  },
  // Cada golpe suelta oro (2 x su nivel), hasta 15 golpes pagados por jugador.
  golpeLadron3d(o, s) {
    if (!s || !s.c || !o.ex3 || !o.ex3.ladron) return;
    o.tropiezo = Date.now() + 400;
    if (o.ex3.cuy) return;   // el Cuy Dorado no suelta oro (secretos.js)
    // Muy por encima de la zona (mas de 8 niveles sobre su tope): el golpe frena al ladron pero no suelta oro.
    const mp = MAPAS[o.mapa];
    if (mp && mp.nv && (s.c.nivel || 1) > mp.nv[1] + 8) return;
    // Tope por cuenta (uid), no por conexion: recargar la pagina no reinicia los 15 golpes.
    const p = o.ex3.pagos || (o.ex3.pagos = {}), n = p[s.c.uid] || 0;
    if (n >= LADRON_GOLPES) return;
    p[s.c.uid] = n + 1;
    const oro = 2 * o.nv;
    s.c.oro += oro; s.sucio = true;
    this.enviar(s, { t: 'gana', xp: 0, oro, drops: [], lad: 1 });   // lad: solo monedas (el cliente no lo cuenta como una baja)
    this.yoLuego(s);
  },
  // Al caer: a quien hizo al menos el 10 % del daño, oro (nivel x 20), 2 pociones y una tirada de objeto raro.
  premioLadron3d(o) {
    if (o.ex3 && o.ex3.cuy) return this.premioCuy(o, true);   // secretos.js: solo el secreto, sin oro
    const total = [...o.dano.values()].reduce((a, b) => a + b, 0) || 1, nombres = [];
    for (const [sid, v] of o.dano) {
      const s = this.sesiones.get(sid);
      if (!s || !s.c || !s.m3 || v < total * 0.1 || dist(s.p, o) > 80) continue;
      const mp = MAPAS[o.mapa], alto = !!(mp && mp.nv && (s.c.nivel || 1) > mp.nv[1] + 8);
      const oro = alto ? 0 : o.nv * 20;   // un veterano muy por encima de la zona no se lleva el oro del ladron
      s.c.oro += oro;
      s.c.pw = s.c.pw || {}; s.c.pw.pocion = Math.min(99, (s.c.pw.pocion || 0) + 2);
      const it = Math.random() < 0.35 ? this.darItem(s, this.generarItem(Math.min(o.nv, s.c.nivel), 1)) : null;
      s.sucio = true;
      this.enviar(s, { t: 'gana', xp: 0, oro, drops: [], item: it || undefined });
      this.enviar(s, { t: 'toast', ok: true, m: `💰 ¡Atrapaste al Duende Ladrón! ${oro ? '+' + oro + ' oro' : 'Sin oro (zona muy baja para tu nivel)'} · +2 pociones${it ? ' · ' + RAREZAS[it.r].nombre + ': ' + nombreItem(it) : ''}` });
      this.yoLuego(s, true);
      nombres.push(s.c.nombre);
    }
    this.avisoZona3d(o.mapa, { t: 'aviso', m: `💰 El Duende Ladrón cayó${nombres.length ? ' ante ' + nombres.slice(0, 4).join(', ') : ''}.` });
  },

  // ── INVASIONES ──
  empezarInvasion3d(zona, porZona, ahora) {
    const W = this.iniciar3d(), mp = MAPAS[zona], n = Math.max(1, (porZona[zona] || []).length);
    W.inv3pre = null;
    const gran = W.granProx ? 1 : 0;   // Gran Invasion de las 21:00: mas invasores (x1,5) y el Capitan al final, mismos premios base
    W.granProx = 0;
    W.inv3 = { id: (W.inv3n = (W.inv3n || 0) + 1), zona, nombre: (gran ? 'GRAN ' : '') + (INVASION[zona] || 'Invasión'), inicio: ahora, fin: ahora + INV3D_DURA_MS,
      meta: Math.round(clamp(10 + 6 * n, 12, 40) * (gran ? 1.5 : 1)), hechos: 0, fase: 'oleadas', oleadaEn: ahora, capitan: 0, part: new Map(), gran };
    this.aClave(K3, { t: 'aviso', m: `⚔️ ${W.inv3.nombre} en ${mp.nombre}: derroten a ${W.inv3.meta} invasores en 5 minutos.` });
    this.aClave(K3, this.estadoInvasion3d());
    return W.inv3;
  },
  estadoInvasion3d() {
    const W = this.iniciar3d(), ev = W.inv3;
    if (!ev && W.inv3pre) return { t: 'inv3', on: false, pre: 1, zona: W.inv3pre.zona, gran: W.inv3pre.gran || 0, ms: Math.max(0, W.inv3pre.en - Date.now()), bend: this.benditas3d() };
    if (!ev) return { t: 'inv3', on: false, bend: this.benditas3d() };
    return { t: 'inv3', on: true, nombre: ev.nombre, zona: ev.zona, hechos: ev.hechos, meta: ev.meta, fase: ev.fase, ms: Math.max(0, ev.fin - Date.now()) };
  },
  tickInvasion3d(ev, ahora, jug) {
    if (ahora >= ev.fin) return this.terminarInvasion3d(false);
    if (ev.fase !== 'oleadas' || ahora < ev.oleadaEn) return;
    ev.oleadaEn = ahora + 6000;
    if (!jug.length) return;
    const W = this.iniciar3d(), mp = MAPAS[ev.zona];
    let vivos = 0;
    for (const o of W.mons.values()) if (o.ex3 && o.ex3.ev === ev.id && !o.muere) vivos++;
    const tope = Math.min(10, 3 + 2 * jug.length);
    const nv = clamp(Math.round(jug.reduce((a, s) => a + s.c.nivel, 0) / jug.length), mp.nv[0], mp.nv[1]);
    for (let i = Math.min(tope - vivos, 2 + Math.floor(Math.random() * 2)); i > 0; i--) {
      const p = this.puntoCerca3d(azar(jug), ev.zona);
      if (!p) continue;
      this.crearEspecial3d(azar(mp.monstruos), p.x, p.z, { zona: ev.zona, nv, hpX: 1.4, agresivo: true, ex: { ev: ev.id } });
    }
  },
  llegaCapitan3d(ev) {
    const mp = MAPAS[ev.zona], jug = this.sesiones3d().filter(s => !s.muerto && zonaEn(s.p.x, s.p.z) === ev.zona);
    const k = mp.monstruos[mp.monstruos.length - 1], n = Math.max(1, jug.length);
    // Sin nadie vivo en la zona (el ultimo invasor cayo al otro lado del borde,
    // o por un Dolor tras morir): en el campamento de la zona mas cercano al
    // pueblo (no en el del jefe). Antes salia en (0, 0), en medio del pueblo.
    const cp = jug.length ? null : this.iniciar3d().campos.find(c => c.zona === ev.zona && !c.jefe);
    const p = (jug.length && this.puntoCerca3d(azar(jug), ev.zona)) || (cp ? { x: cp.x, z: cp.z } : { x: 0, z: 0 });
    // Defensa HEROICA (oculta): meta cumplida con mas de 2:30 restantes en una invasion normal.
    // El Capitan llega furioso (+30 % de vida) y la plata/oro sube un grado de rareza.
    const heroica = !ev.gran && ev.fin - Date.now() > 150000;
    if (heroica) ev.heroica = 1;
    const hpCap = 9 * (1 + 0.5 * (n - 1)) * (heroica ? 1.3 : 1);
    const o = this.crearEspecial3d(k, p.x, p.z, { zona: ev.zona, nv: mp.nv[1], hpX: hpCap, atkX: 1.25, agresivo: true, jefe: true, ex: { ev: ev.id, cap: 1, nom: (heroica ? 'Capitán Furioso ' : 'Capitán ') + MONSTRUOS[k].nombre, ti: heroica ? '#ff3b2f' : '#ff5a1f' } });
    ev.fase = 'capitan'; ev.capitan = o.id;
    ev.fin = Math.max(ev.fin, Date.now() + 3 * 60000);   // al menos 3 minutos para el Capitan
    this.aClave(K3, { t: 'aviso', m: heroica ? `🔥 ¡Defensa HEROICA! El Capitán llega furioso a ${mp.nombre}` : `⚔️ ¡${o.ex3.nom} llega a ${mp.nombre}! Derrótalo para ganar la invasión.` });
    this.aClave(K3, this.estadoInvasion3d());
  },
  muereInvasor3d(o) {
    const ev = this.iniciar3d().inv3;
    if (!ev || o.ex3.ev !== ev.id) return;
    // Pegar o curar a quien pelea cuenta (como en el 2D): el sanador del grupo tambien cobra.
    // Se cuenta en cuantos invasores ayudo cada uno (el capitan vale 3): un golpe suelto no cobra.
    // Con el Capitan solo cuenta quien le hizo el 10 % del daño o curo de verdad (un golpe suelto no).
    // Umbral escalado: con muchos pegando al Capitan el 10 % es imposible; baja a 50 % / pegadores (tope 10 %).
    const ayudo = new Set(), totalD = [...o.dano.values()].reduce((a, b) => a + b, 0) || 1;
    const nPel = [...o.dano.values()].filter(v => v > 0).length, umbCap = totalD * Math.min(0.1, 0.5 / Math.max(1, nPel));
    for (const m of [o.dano, o.cura]) if (m) for (const [sid, v] of m) {
      const s = this.sesiones.get(sid);
      if (!s || !s.c) continue;
      if (o.ex3.cap && !(m === o.dano ? v >= umbCap : v >= o.max * 0.03)) continue;
      // En los normales tambien hace falta ayudar de verdad (Dolor sumaba 1 sin daño real).
      if (!o.ex3.cap && !(m === o.dano ? v >= Math.min(totalD * 0.1, (o.max || 1) * 0.03) : v >= (o.max || 1) * 0.03)) continue;
      ayudo.add(s.c.uid);
    }
    for (const uid of ayudo) ev.part.set(uid, (ev.part.get(uid) || 0) + (o.ex3.cap ? 3 : 1));
    // Medalla en vivo: cada uno ve cuantos aportes lleva (el HUD dice cuanto falta para plata/oro).
    // (el Capitan cierra la invasion: su toast final ya trae la medalla, no hace falta un aviso doble)
    if (!o.ex3.cap) for (const uid of ayudo) {
      const s = this.porUid.get(uid);
      if (s && s.m3 && !s.cerrado) this.enviar(s, { t: 'inv3yo', id: ev.id, n: ev.part.get(uid) });
    }
    if (o.ex3.cap) return this.terminarInvasion3d(true);
    if (ev.fase !== 'oleadas') return;
    ev.hechos++;
    if (ev.hechos >= ev.meta) this.llegaCapitan3d(ev);
    else this.aClave(K3, this.estadoInvasion3d());
  },
  // Premio base de una invasion con tu nivel (tope el de la zona).
  premioBaseInv3d(c, mp) {
    const nv = Math.min(c.nivel, mp.nv[1]);
    return { xp0: Math.round(xpParaSubir(nv) * 0.35), oro0: Math.round(40 * nv * rnd(0.9, 1.1)) };
  },
  terminarInvasion3d(ganada) {
    const W = this.iniciar3d(), ev = W.inv3;
    if (!ev) return;
    W.inv3 = null;
    W.inv3prox = Date.now() + rnd(INV3D_CADA_MIN[0], INV3D_CADA_MIN[1]) * 60000;
    const mp = MAPAS[ev.zona];
    for (const o of [...W.mons.values()]) if (o.ex3 && o.ex3.ev === ev.id) { W.mons.delete(o.id); if (!o.muere) this.aClave(K3, { t: 'md3', id: o.id, huye: 1 }); }
    if (!ganada) {
      // Gran Invasion perdida: premio consuelo (25 % de XP y oro, sin objeto) a quien ayudo y sigue en ORIGINS en la zona.
      if (ev.gran) for (const [uid, n] of ev.part) {
        if (!(n >= 1)) continue;
        const s = this.porUid.get(uid);
        if (!s || !s.c || s.cerrado || !s.m3 || zonaEn(s.p.x, s.p.z) !== ev.zona) continue;
        const b = this.premioBaseInv3d(s.c, mp), xp = Math.round(b.xp0 * 0.25), oro = Math.round(b.oro0 * 0.25);
        s.c.oro += oro;
        this.sumarXp(s, xp);
        s.sucio = true;
        this.enviar(s, { t: 'gana', xp, oro, drops: [], item: null, med: 'b' });
        this.enviar(s, { t: 'toast', ok: true, m: `🥉 Resististe la Gran Invasión: +${xp} XP +${oro} oro · mañana a las 21:00 otra vez` });
        this.revisarLogros(s);
        this.yoLuego(s, true);
      }
      this.aClave(K3, { t: 'aviso', m: ev.gran ? `⌛ La Gran Invasión se retiró de ${mp.nombre} sin caer su Capitán: quien ayudó se lleva un premio consuelo · mañana a las 21:00 otra vez.` : `⌛ Los invasores se retiraron de ${mp.nombre}: la invasión terminó sin premio.` });
      this.aClave(K3, { t: 'inv3', on: false, fin: 'perdida' });
      return;
    }
    // Medallas por aporte (ya no es todo o nada): bronce 1-2 = mitad de XP y oro sin objeto; plata 3-5 = premio
    // de siempre; oro 6+ (o top 3 con al menos plata) = premio + 25 % de oro. 0 aportes: sin premio.
    const orden = [...ev.part].filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
    const top3 = new Set(orden.slice(0, 3).map(([uid]) => uid)), nDef = orden.length;
    // Si antes toca la Gran Invasion de las 21:00 (Lima), esa es la proxima de verdad (las aleatorias no caen entre 20:45 y 21:15).
    const lim = new Date(Date.now() - 5 * 3600e3), m21f = Date.UTC(lim.getUTCFullYear(), lim.getUTCMonth(), lim.getUTCDate(), 21) + 5 * 3600e3;
    const proxT = W.granHoy !== lim.toISOString().slice(0, 10) && Date.now() < m21f && W.inv3prox > m21f - 15 * 60000 ? m21f : W.inv3prox;
    const prox = proxT ? Math.max(1, Math.ceil((proxT - Date.now()) / 60000)) : 0;
    for (const [uid, n] of orden) {
      const s = this.porUid.get(uid);
      if (!s || !s.c || s.cerrado) continue;
      // Solo cobra quien sigue en ORIGINS y en la zona de la invasion.
      if (!s.m3 || zonaEn(s.p.x, s.p.z) !== ev.zona) continue;
      const med = n >= 6 || (n >= 3 && top3.has(uid)) ? 'o' : n >= 3 ? 'p' : 'b';
      // Con tu nivel (tope el de la zona): uno de nivel 1 no cobra la XP de una zona de nivel 40.
      const c = s.c, nv = Math.min(c.nivel, mp.nv[1]);
      const { xp0, oro0 } = this.premioBaseInv3d(c, mp);
      const xp = med === 'b' ? Math.round(xp0 * 0.5) : xp0, oro = med === 'b' ? Math.round(oro0 * 0.5) : med === 'o' ? Math.round(oro0 * 1.25) : oro0;
      c.oro += oro;
      let it = null;
      if (med !== 'b') {
        c.invasiones = (c.invasiones || 0) + 1;
        it = this.darItem(s, this.generarItem(nv, ev.heroica ? Math.min(2, RAREZAS.length - 1) : 1));
        this.progresoTarea && this.progresoTarea(s, 'invasion');
      }
      this.sumarXp(s, xp);
      s.sucio = true;
      const ico = { b: '🥉', p: '🥈', o: '🥇' }[med], nomM = { b: 'bronce', p: 'plata', o: 'oro' }[med];
      this.enviar(s, { t: 'gana', xp, oro, drops: [], item: it, med });
      this.enviar(s, { t: 'toast', ok: true, med, inv: { n: nDef, med, prox }, m: `${ev.heroica ? 'HEROICA · ' : ''}${ico} Aporte ${nomM}: +${xp} XP +${oro} oro${it ? ` · ${RAREZAS[it.r].nombre}: ${nombreItem(it)}` : ' · Ayuda contra 3 invasores para la plata'}` });
      this.revisarLogros(s);
      this.yoLuego(s, true);
    }
    const topTxt = orden.slice(0, 3).map(([uid, n]) => { const s = this.porUid.get(uid); return s && s.c ? `${s.c.nombre} (${n})` : null; }).filter(Boolean).join(' · ');
    (W.zonaEstado || (W.zonaEstado = {}))[ev.zona] = { tipo: 'bendita', hasta: Date.now() + BENDITA_MS };
    this.aClave(K3, { t: 'aviso', prox, m: `${ev.heroica ? 'HEROICA · ' : ''}${ev.nombre} rechazada. 🏆 Top: ${topTxt || '—'} · ${nDef} duende${nDef === 1 ? '' : 's'} defendieron ${mp.nombre}. La zona queda Bendecida 15 min: +10% XP al cazar${prox ? ` · Próxima invasión en ~${prox} min` : ''}` });
    this.aClave(K3, { t: 'inv3', on: false, fin: 'ganada', zona: ev.zona, bend: this.benditas3d(), n: nDef, prox });
  },

  // ── COFRES ──
  infoCofres3d(c) {
    const ahora = Date.now(), m = c.cofres3 || {};
    return cofres3d(MAPAS, MONSTRUOS).map(x => Math.max(0, (m[x.i] || 0) + COFRE_CADA_MS - ahora));
  },
  abrirCofre3d(s, m) {
    if (s.muerto || s.i3) return;
    const cf = cofres3d(MAPAS, MONSTRUOS)[m.id | 0];
    if (!cf || typeof m.id !== 'number') return;
    if (dist(s.p, cf) > COFRE3D_DIST + 1) return this.no(s, 'Acércate más al cofre.');
    const c = s.c, ahora = Date.now();
    c.cofres3 = c.cofres3 || {};
    const t = c.cofres3[cf.i] || 0;
    if (ahora - t < COFRE_CADA_MS) return this.no(s, `Ya abriste este cofre. Vuelve a tener tesoro en ${Math.ceil((t + COFRE_CADA_MS - ahora) / 60000)} min.`);
    for (const k in c.cofres3) if (ahora - c.cofres3[k] >= COFRE_CADA_MS) delete c.cofres3[k];
    c.cofres3[cf.i] = ahora;
    const T = COFRE_TIPOS[cf.tipo], nvZ = (MAPAS[cf.zona].nv[0] + MAPAS[cf.zona].nv[1]) / 2;
    const X = COFRE3D_X[cf.tipo];
    // Paga segun TU nivel (tope el de la zona): un Nv 1 con alas no saca el tesoro de una zona Nv 55.
    const nvJ = c.nivel || 1, nvP = Math.min(nvZ, nvJ + 3), nvMin = MAPAS[cf.zona].nv[0];
    const bajo = nvJ < nvMin - 5;
    const lleno = cuentaCofreDia(c);
    const oro = Math.max(1, Math.round(nvP * T.oro * X.oro * rnd(0.85, 1.15) * (bajo ? 0.3 : 1) * (lleno ? 1 : 0.2)));
    c.oro += oro;
    let pociones = 0;
    if (lleno && Math.random() < T.pocion) { pociones = T.pociones; c.pw.pocion = Math.min(99, (c.pw.pocion || 0) + pociones); }
    let item = null;
    // Rareza minima segun el cofre 3D: el epico suelta Raro o mas y el legendario Epico o mas (muy bajo para la zona: la de siempre).
    const rMin3 = bajo ? T.r : ({ comun: 0, epico: 1, legendario: 2 }[cf.tipo] ?? T.r);
    if (lleno && Math.random() < X.equipo * (1 + this.bonoMascota(c, 'suerte'))) { const nv = MAPAS[cf.zona].nv; item = this.darItem(s, this.generarItem(Math.min(nvJ, nv[1]), rMin3)); }
    c.cofresAbiertos = (c.cofresAbiertos || 0) + 1;
    this.progresoTarea && this.progresoTarea(s, 'cofre');
    this.enviar(s, { t: 'cofre3A', id: cf.i, ms: COFRE_CADA_MS, oro, pociones, item: item ? { r: item.r, nombre: nombreItem(item), id: item.id, s: item.s, nv: item.nv, b: item.b, cj: item.cj, vendido: item.vendido } : null, tipo: cf.tipo });
    if (bajo) this.enviar(s, { t: 'toast', m: `🧰 Este cofre es de una zona de nivel ${nvMin}: vuelve cuando seas más fuerte para el tesoro completo.` });
    if (!lleno && !c.cofresDia.avisado) { c.cofresDia.avisado = 1; this.enviar(s, { t: 'toast', m: AVISO_COFRES_DIA }); }
    this.revisarLogros(s);
    this.yoLuego(s, true);
    return this.guardar(s);
  },
};
