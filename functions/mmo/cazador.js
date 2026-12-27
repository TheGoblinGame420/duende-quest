// ═══════════════════════════════════════════════════════
// DUENDE CAZADOR — la cuenta del minijuego en el servidor de Duende Quest
//
// Se mezcla en MmoWorld (Object.assign) y habla por HTTP: POST /mmo/caz
// (worker.js). Igual que Chicha Wars, no entra al mundo ni ocupa plazas.
// Misma identidad que el MMO (cwIdentidad: Telegram, correo o invitado).
//
// El juego corre en el aparato del jugador, asi que el servidor no puede ver
// cada golpe. Lo que si hace, para que la coleccion de la cuenta valga algo:
//  - Al empezar reparte la partida (id) y DECIDE que criaturas misticas
//    saldran en cada oleada (plan). Una mistica que no estaba en el plan no
//    se acepta: no se pueden inventar.
//  - Al terminar revisa que lo contado sea posible: tiempo minimo para llegar
//    a esa oleada, capturas <= monstruos que pudieron salir, especies que ya
//    salen en esa oleada y un tope de puntos. Si no cuadra, la partida no
//    cuenta (el jugador la conserva en su aparato, pero no en la cuenta).
// Con lo confirmado se arman la coleccion de la cuenta ('cz:<uid>'), los
// rankings (semana y de siempre, 'czr') y las insignias (logros que no se
// venden: hoy viven en la cuenta; acuñarlas en TON seria un paso aparte).
// Nada de esto se cambia por dinero ni da token.
// ═══════════════════════════════════════════════════════

// Especies normales: [desde que oleada salen, puntos]. Misma tabla que TIPOS en cazador/juego.js
// (el arnes comprueba que coincidan).
export const CZ_NORMALES = {
  goblin: [1, 150], hongo: [1, 150], rana: [2, 200], pajaro: [3, 250], serpiente: [4, 250], conejo: [5, 300], baba: [6, 350],
  zarigueya: [7, 400], aguila: [8, 450], esqueleto: [2, 200], asesino: [3, 250], lagarto: [4, 250], samurai: [6, 350],
  arana: [7, 350], fantasma: [9, 500], mago: [10, 450], cosa: [11, 500], murcielago: [12, 550], espectro: [13, 600],
  caballero: [14, 650], sabueso: [16, 750], gato: [18, 850],
  // Nuevas (v419, 6-dic-2026)
  campesino: [1, 150], cangrejo: [3, 250], escudero: [4, 250], guardia: [5, 300], saltarin: [5, 300], piranha: [6, 350],
  bomba: [8, 400], chaman: [9, 450], pulpo: [10, 450], alma: [10, 500], dardo: [11, 500], cristal: [12, 550],
  ghoul: [13, 600], nigromante: [15, 700], acechador: [17, 800],
  // Arte del dueño (v496)
  reno: [3, 250], chinchilla: [5, 300], halcon: [6, 350], amatista: [8, 450], sapo: [9, 500], dragonm: [14, 700],
};
// Zonas (v461): se eligen en el juego. Cada una empieza en su oleada (5·i + 1) y solo saca sus especies.
// Misma lista que ZONAS en cazador/juego.js (el arnes lo comprueba). La zona i se abre al vencer
// al jefe de la anterior (llegar a su 6.ª oleada) o si ya se llego antes a esa oleada sin zonas.
export const CZ_ZONAS = [
  { id: 'selva',    es: 'Selva Esmeralda',        t: ['goblin', 'hongo', 'campesino', 'rana', 'pajaro', 'serpiente', 'conejo', 'saltarin', 'sapo'] },
  { id: 'desierto', es: 'Desierto de las Huacas', t: ['lagarto', 'cangrejo', 'escudero', 'guardia', 'asesino', 'samurai', 'zarigueya', 'bomba', 'aguila', 'chaman', 'esqueleto', 'chinchilla', 'halcon'] },
  { id: 'cavernas', es: 'Cavernas de Cristal',    t: ['arana', 'baba', 'cosa', 'mago', 'pulpo', 'dardo', 'piranha', 'murcielago', 'cristal', 'ghoul', 'caballero', 'amatista', 'sapo'] },
  { id: 'noche',    es: 'Valle de la Luna',       t: ['esqueleto', 'pajaro', 'fantasma', 'alma', 'espectro', 'murcielago', 'nigromante', 'sabueso', 'acechador', 'dragonm'] },
  { id: 'cumbres',  es: 'Cumbres del Apu',        t: ['aguila', 'guardia', 'samurai', 'caballero', 'murcielago', 'espectro', 'sabueso', 'gato', 'halcon', 'reno', 'dragonm'] },
  { id: 'costa',    es: 'Costa de Chancay',       t: ['cangrejo', 'pulpo', 'piranha', 'dardo', 'sapo', 'rana', 'serpiente', 'halcon', 'aguila', 'lagarto', 'baba'] },
];
export const czZonaAbierta = (r, z) => z === 0 || ((r.zon && r.zon[z - 1]) || 0) >= 6 || (r.mejorOla || 0) >= 5 * z + 1;
export const CZ_BESTIARIO_MON = 1500;   // monedas al completar el bestiario de una zona (una vez)
// Misticas: rareza (peso para salir y puntos), igual que MISTICAS / RAREZA_M del juego.
export const CZ_RAREZA = { comun: [3, 1000], rara: [2.5, 1200], epica: [2, 1500], legendaria: [1.2, 2000], mitica: [0.6, 3000] };
export const CZ_MISTICAS = {
  gato_duende: 'comun', hongo_brillante: 'comun', zorro_mistico: 'rara', escarabajo_aureo: 'rara', sapo_rey: 'epica',
  buho_runas: 'epica', golem_cristal: 'epica', dragon_jade: 'legendaria', lobo_sombrio: 'legendaria', fenix_esmeralda: 'mitica',
};

export const CZ = {
  olaMax: 120,            // oleadas que cubre el plan de misticas
  probMistica: 0.42,      // en las oleadas normales desde la 3 (como el juego sin conexion)
  partidaMax: 4 * 3600e3, // una partida abierta caduca a las 4 h
  partidasDia: 300,       // por cuenta
  pionerosHasta: Date.UTC(2027, 1, 1, 5),   // insignia «Pionero»: jugar antes del 1-feb-2027 (hora de Lima)
};

// Insignias: logros que no se compran ni se venden. La condicion mira solo lo confirmado.
const total = r => Object.values(r.cap).reduce((s, n) => s + n, 0);
const especies = (r, lista) => lista.filter(k => r.cap[k] > 0).length;
const NORM = Object.keys(CZ_NORMALES), MIST = Object.keys(CZ_MISTICAS);
export const CZ_INSIGNIAS = [
  { id: 'primera',    es: 'Primera captura',      en: 'First Catch',        ok: r => total(r) >= 1 },
  { id: 'cazador10',  es: 'Cazador: 10 especies', en: 'Hunter: 10 species', ok: r => especies(r, NORM) >= 10 },
  { id: 'coleccion',  es: 'Colección completa',   en: 'Full Collection',    ok: r => especies(r, NORM) >= NORM.length },
  { id: 'mistica',    es: 'Primera mística',      en: 'First Mystic',       ok: r => especies(r, MIST) >= 1 },
  { id: 'misticas5',  es: '5 místicas',           en: '5 Mystics',          ok: r => especies(r, MIST) >= 5 },
  { id: 'misticas10', es: 'Maestro místico',      en: 'Mystic Master',      ok: r => especies(r, MIST) >= MIST.length },
  { id: 'jefe',       es: 'Vencer al Rey Goblin', en: 'Goblin King Down',   ok: r => r.mejorOla >= 6 },
  { id: 'ola10',      es: 'Oleada 10',            en: 'Wave 10',            ok: r => r.mejorOla >= 10 },
  { id: 'ola20',      es: 'Oleada 20',            en: 'Wave 20',            ok: r => r.mejorOla >= 20 },
  { id: 'combo5',     es: 'Combo x5',             en: 'Combo x5',           ok: r => r.mejorCombo >= 5 },
  { id: 'puntos50k',  es: '50 000 puntos',        en: '50,000 points',      ok: r => r.mejor >= 50000 },
  { id: 'pionero',    es: 'Pionero',              en: 'Pioneer',            ok: r => r.mejor > 0 && Date.now() < CZ.pionerosHasta },
  // v461: bestiario completo de cada zona (da CZ_BESTIARIO_MON monedas al ganarla)
  ...CZ_ZONAS.map(z => ({ id: 'best_' + z.id, es: 'Bestiario: ' + z.es, en: 'Bestiary: ' + z.id, ok: r => z.t.every(k => r.cap[k] > 0) })),
];

import { MONSTRUOS, criaturaCapturable, CRIATURA_MAX, CRIATURA_EQUIPO } from '../../mmo/js/data.js';
import { ARTE_HOJA, ARTE_PROPIO } from '../../mmo/js/figura2d.js';
// Especie del Cazador → monstruo del 2D con su mismo arte (el de menor nivel).
export const CZ_A_MMO = (() => {
  const m = {};
  for (const k of Object.keys(MONSTRUOS).sort((a, b) => (MONSTRUOS[a].nivel || 0) - (MONSTRUOS[b].nivel || 0))) {
    if (MONSTRUOS[k].jefe || !criaturaCapturable(k)) continue;
    const a = ARTE_PROPIO[k] || ARTE_HOJA[MONSTRUOS[k].hoja];
    if (a && !m[a]) m[a] = k;
  }
  return m;
})();
import { PASE, TEMPORADA, premioPase, premioPaseD, paseDorado, pasePuntosCaz, retosAbiertos, paseMes, paseSemana } from '../../mmo/js/data.js';
import { paseDeC, sumarPaseC, avanzarRetosC, infoPaseC, premioSinSesion } from './pase.js';

const json = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const hoyPeru = () => new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10);
// Lunes de esta semana (hora de Lima): clave del ranking semanal.
function lunesPeru() {
  const d = new Date(Date.now() - 5 * 3600000); const dia = (d.getUTCDay() + 6) % 7;
  return new Date(d.getTime() - dia * 86400000).toISOString().slice(0, 10);
}
async function sha256hex(t) { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join(''); }
const aleatorio = () => { const b = new Uint32Array(1); crypto.getRandomValues(b); return b[0] / 4294967296; };

// Monstruos que salen en la oleada w (lo mismo que siguienteOleada + nuevaOleada del juego, sin la mistica).
export function czMonstruosOla(w) {
  if (w % 5 === 0) return 1 + 2 + Math.floor(w / 5);   // jefe + escoltas
  const n = Math.min(14, 3 + w);
  return w <= 3 ? Math.min(n, w + 2) : n;
}
// Segundos minimos para terminar la oleada w (aparecen de uno en uno; margen del 35 %).
function czSegundosOla(w) {
  const espera = w <= 3 ? 1.6 : Math.max(0.45, 1.3 - w * 0.05);
  return Math.max(0, czMonstruosOla(w) - 1) * espera * 0.65 + 1;
}
// Tope de puntos posible hasta la oleada ol con m misticas capturadas.
function czTopePuntos(ol, m, z0 = 1, tre = 0) {
  let p = 3000 + tre * (850 * 2 * 5 + 120);   // con el trébol una captura vale el doble   // tres retos del dia
  for (let w = z0; w <= ol; w++) p += czMonstruosOla(w) * (850 * 2 * 5 + 120) + 500 + (w % 5 === 0 ? 2300 : 0);
  return p + m * 3000 * 2 * 5;
}

// Plan de misticas de una partida: oleada → id (o 0). Prefiere las que faltan en la cuenta.
function czPlan(cap) {
  const plan = [];
  for (let w = 1; w <= CZ.olaMax; w++) {
    if (w < 3 || w % 5 === 0 || aleatorio() >= CZ.probMistica) { plan.push(0); continue; }
    const faltan = MIST.filter(k => !cap[k]);
    const lista = faltan.length && aleatorio() < 0.6 ? faltan : MIST;
    let s = 0; for (const k of lista) s += CZ_RAREZA[CZ_MISTICAS[k]][0];
    let x = aleatorio() * s, el = lista[lista.length - 1];
    for (const k of lista) { x -= CZ_RAREZA[CZ_MISTICAS[k]][0]; if (x <= 0) { el = k; break; } }
    plan.push(el);
  }
  return plan;
}

// ── Tienda de equipo (v454) ──
// Monedas de caza: solo salen de partidas confirmadas (czValidar) y se gastan aqui. No se compran con dinero,
// no se cambian por token ni por oro del MMO. Comprar pide cuenta de verdad: Telegram o correo confirmado.
// 4 conjuntos (de menos a mas: escarcha, sombra, volcan, solar), cada uno con su skin y 6 piezas.
// Los numeros de cada pieza los aplica el juego; el servidor solo dice que lleva puesto cada uno (czBonos).
export const CZ_TIENDA = {
  diaMax: 8000,   // monedas que se pueden ganar al dia (bots y granjas: el resto del dia ya no suma)
  sets: [
    { id: 'escarcha', t: 1, es: 'Escarcha', en: 'Frost', c: '#7dd3fc' },
    { id: 'sombra', t: 2, es: 'Sombra', en: 'Shadow', c: '#c084fc' },
    { id: 'volcan', t: 3, es: 'Volcán', en: 'Volcano', c: '#ff8a3d' },
    { id: 'solar', t: 4, es: 'Solar', en: 'Solar', c: '#ffd84a' },
    // No se vende: pieza a pieza en la pista Dorada del pase de temporada (v458).
    { id: 'inti', t: 4, es: 'Sol de los Andes', en: 'Andean Sun', c: '#f5b82e', pase: 1 },
    // Héroes (v496, arte y poderes del dueño): solo skin, sin piezas. Cambian los corazones, el daño de cada
    // golpe y traen un poder propio. hab: tajo (golpe a un monstruo al azar), ultima (+1 corazón si te queda 1),
    // escudo, lento (cámara lenta), prisa (más rápido), regalo (suelta un poder). crit: % de golpe de 3.
    { id: 'hierro', t: 1, es: 'Caballero de Hierro', en: 'Iron Knight', c: '#cbd5e1', solo: 1, h: { cor: 4, dano: 1, bloqueo: 12 } },
    { id: 'noel', t: 1, es: 'Duende Noel', en: 'Noel Goblin', c: '#ef4444', solo: 1, h: { cor: 3, dano: 1, hab: 'regalo', cada: 45 } },
    { id: 'dragon', t: 2, es: 'Dragón Escarlata', en: 'Scarlet Dragon', c: '#f87171', solo: 1, h: { cor: 2, dano: 1, crit: 15 } },
    { id: 'samurai', t: 2, es: 'Samurái Carmesí', en: 'Crimson Samurai', c: '#fb923c', solo: 1, h: { cor: 2, dano: 1, hab: 'tajo', cada: 60 } },
    { id: 'calavera', t: 3, es: 'Rey Calavera', en: 'Skull King', c: '#e7d7b0', solo: 1, h: { cor: 3, dano: 2, hab: 'prisa', cada: 70, dur: 8 } },
    { id: 'glaciar', t: 3, es: 'Guardián Glaciar', en: 'Glacier Guard', c: '#67e8f9', solo: 1, h: { cor: 3, dano: 2, hab: 'lento', cada: 60, dur: 6 } },
    { id: 'vacio', t: 3, es: 'Caballero del Vacío', en: 'Void Knight', c: '#a78bfa', solo: 1, h: { cor: 4, dano: 1, crit: 12, hab: 'ultima', cada: 50 } },
    { id: 'paladin', t: 4, es: 'Paladín del Sol', en: 'Sun Paladin', c: '#fcd34d', solo: 1, h: { cor: 5, dano: 2, hab: 'escudo', cada: 30 } },
  ],
  piezas: ['arma', 'escudo', 'casco', 'camisa', 'pantalon', 'botas'],
  precio: { pieza: [0, 3500, 7000, 12000, 20000], skin: [0, 15000, 28000, 45000, 75000] },
  // Por pieza y nivel del conjunto [-, t1, t2, t3, t4].
  stats: {
    arma: { doble: [0, 8, 12, 17, 24] },                     // % de golpe doble
    escudo: { bloqueo: [0, 6, 10, 14, 20] },                 // % de parar un golpe sin perder vida
    casco: { mareo: [0, 12, 20, 28, 40] },                   // % mas tiempo mareados (para capturarlos)
    camisa: { vida: [0, 1, 1, 1, 2], inv: [0, 0, 0.3, 0.6, 0.6] },   // vidas al empezar y segundos de invencibilidad tras un golpe
    pantalon: { vel: [0, 5, 8, 11, 15] },                    // % de velocidad
    botas: { salto: [0, 4, 7, 10, 13], dash: [0, 10, 16, 22, 30] },  // % de salto y % menos espera del dash
    skin: { monedas: [0, 10, 15, 20, 30] },                  // % mas monedas por partida
  },
  // Conjunto completo (skin + las 6 piezas del mismo): un poder propio.
  conjunto: { escarcha: { lento: 15 }, sombra: { esquiva: 60 }, volcan: { doble: 10 }, solar: { vida: 1, iman: 1 }, inti: { doble: 6, iman: 1 } },
};
const CZ_SETS = Object.fromEntries(CZ_TIENDA.sets.map(x => [x.id, x]));
const CZ_HUECOS = [...CZ_TIENDA.piezas, 'skin'];
export function czPrecio(item) {
  const [set, hueco] = String(item || '').split(':');
  const st = CZ_SETS[set];
  if (!st || st.pase || !CZ_HUECOS.includes(hueco) || (st.solo && hueco !== 'skin')) return 0;   // las del pase no se compran
  return CZ_TIENDA.precio[hueco === 'skin' ? 'skin' : 'pieza'][st.t];
}
// Suma de lo que lleva puesto: { doble, bloqueo, mareo, vida, inv, vel, salto, dash, monedas, lento, esquiva, iman, skin }.
export function czBonos(eq) {
  const b = { doble: 0, bloqueo: 0, mareo: 0, vida: 0, inv: 0, vel: 0, salto: 0, dash: 0, monedas: 0, lento: 0, esquiva: 0, iman: 0, skin: '', h: null };
  if (!eq) return b;
  for (const h of CZ_HUECOS) {
    const st = CZ_SETS[eq[h]]; if (!st || (st.solo && h !== 'skin')) continue;
    for (const [k, v] of Object.entries(CZ_TIENDA.stats[h])) b[k] += v[st.t];
  }
  if (CZ_SETS[eq.skin]) {
    b.skin = eq.skin;
    if (CZ_SETS[eq.skin].h) { b.h = CZ_SETS[eq.skin].h; b.bloqueo += b.h.bloqueo || 0; }
    if (CZ_HUECOS.every(h => eq[h] === eq.skin)) for (const [k, v] of Object.entries(CZ_TIENDA.conjunto[eq.skin])) b[k] += v;
  }
  b.inv = Math.round(b.inv * 10) / 10;
  return b;
}
// Monedas de una partida confirmada: unas 1500-1800 por hora jugando bien (una pieza de escarcha ~2 h, el conjunto solar ~100 h).
export function czMonedas(v, bonoPct) {
  const caps = Object.entries(v.cap).reduce((s, [k, n]) => s + (CZ_NORMALES[k] ? n : 0), 0), mis = Object.keys(v.cap).filter(k => CZ_MISTICAS[k]).reduce((s, k) => s + v.cap[k], 0);
  // Trébol de la suerte (v496): cada captura con el trébol puesto paga el doble (+2).
  const base = 6 * v.ola + 2 * caps + 2 * (v.tre || 0) + 10 * mis + Math.floor(v.puntos / 600);
  return Math.floor(base * (1 + (bonoPct || 0) / 100));
}

function nuevoRegistro() { return { cap: {}, mejor: 0, mejorOla: 0, mejorCombo: 0, partidas: 0, ins: {}, run: null, dia: { d: '', n: 0 }, mon: 0, mdia: { d: '', n: 0 }, inv: [], eq: {} }; }

export const Cazador = {
  async czHttp(request) {
    // Tope por IP: 60 peticiones por minuto (una partida usa dos).
    const ip = request.headers.get('CF-Connecting-IP') || '';
    const min = Math.floor(Date.now() / 60000);
    this._czIp = this._czIp && this._czIp.m === min ? this._czIp : { m: min, n: new Map() };
    const n = (this._czIp.n.get(ip) || 0) + 1; this._czIp.n.set(ip, n);
    if (n > 60) return json({ ok: false, m: 'Demasiadas peticiones: espera un momento.' }, 429);
    let b; try { const txt = await request.text(); if (txt.length > 6000) return json({ ok: false }, 413); b = JSON.parse(txt); } catch (e) { return json({ ok: false }, 400); }
    const id = await this.cwIdentidad(b && b.auth);
    if (!id) return json({ ok: false, auth: false, m: 'No se pudo verificar tu cuenta.' }, 401);
    const clave = 'cz:' + id.uid;
    const r = Object.assign(nuevoRegistro(), (await this.state.storage.get(clave)) || {});
    const guardar = () => this.state.storage.put(clave, r);
    const a = String(b.a || '');
    const base = o => json({ ok: true, cuenta: id.cuenta, ...o });

    if (a === 'cargar') {
      // Lo ganado como invitado en este aparato pasa a la cuenta al entrar con ella (una vez; el token del invitado
      // solo lo tiene ese navegador, asi que nadie puede reclamar el de otro).
      if (id.cuenta && /^[a-f0-9]{32}$/.test(b.inv || '')) {
        const claveInv = 'cz:inv:' + (await sha256hex('dq-mmo:' + b.inv)).slice(0, 24);
        if (claveInv !== clave) {
          const ri = await this.state.storage.get(claveInv);
          // v528: lo que pasa cuenta en el tope del dia de la cuenta (varios invitados no saltan las 8000 diarias);
          // lo que no cabe se queda en el invitado y pasa otro dia (no se pierde lo jugado legal en varios dias).
          if (r.mdia.d !== hoyPeru()) r.mdia = { d: hoyPeru(), n: 0 };
          const pasa = ri ? Math.max(0, Math.min(ri.mon || 0, CZ_TIENDA.diaMax - r.mdia.n)) : 0;
          if (pasa > 0) { r.mon = (r.mon || 0) + pasa; r.mdia.n += pasa; ri.mon -= pasa; ri.pasoA = id.uid; await this.state.storage.put({ [claveInv]: ri, [clave]: r }); }
        }
      }
      return base({ yo: await this.czYo(id, r) });
    }
    if (a === 'tienda') return base({ yo: await this.czYo(id, r), tienda: CZ_TIENDA });
    if (a === 'comprar') {
      const item = String(b.item || ''), precio = czPrecio(item);
      if (!precio) return json({ ok: false, m: 'Ese objeto no existe.' });
      if (!id.registrado) return json({ ok: false, registro: true, m: 'Para comprar necesitas una cuenta registrada (Telegram o correo confirmado).' });
      if (r.inv.includes(item)) return json({ ok: false, m: 'Ya lo tienes.' });
      if ((r.mon || 0) < precio) return json({ ok: false, m: 'Te faltan ' + (precio - (r.mon || 0)) + ' monedas.' });
      // Sin esperas entre leer y guardar: el Durable Object no atiende otra peticion en medio (no hay doble gasto).
      r.mon -= precio; r.inv.push(item);
      const [set, hueco] = item.split(':'); r.eq[hueco] = set;   // lo nuevo se pone solo
      (r.compras = r.compras || []).push({ i: item, p: precio, t: Date.now() }); if (r.compras.length > 60) r.compras.shift();
      await guardar();
      return base({ yo: await this.czYo(id, r), comprado: item });
    }
    if (a === 'equipar') {
      const hueco = String(b.hueco || ''), set = b.set == null ? '' : String(b.set);
      if (!CZ_HUECOS.includes(hueco)) return json({ ok: false, m: 'Hueco desconocido.' });
      if (set && !r.inv.includes(set + ':' + hueco)) return json({ ok: false, m: 'No lo tienes.' });
      if (set) r.eq[hueco] = set; else delete r.eq[hueco];
      await guardar();
      return base({ yo: await this.czYo(id, r) });
    }
    if (a === 'ranking') return base(await this.czRanking(id));
    if (a === 'pase') return base({ pase: await this.czPaseVer(id, r) });
    if (a === 'paseCobrar') {
      const out = await this.czPaseCobrar(id, b);
      if (!out.ok) return json(out);
      return base({ pase: await this.czPaseVer(id, (await this.state.storage.get(clave)) || r), m: out.m, yo: await this.czYo(id, (await this.state.storage.get(clave)) || r) });
    }
    if (a === 'empezar') {
      // Zona elegida (v461). Sin zona (juego viejo en cache): como antes, desde la oleada 1 y sin filtro.
      const z = b.z == null ? null : Math.floor(Number(b.z));
      if (z !== null && !(z >= 0 && z < CZ_ZONAS.length)) return json({ ok: false, m: 'Esa zona no existe.' });
      if (z !== null && !czZonaAbierta(r, z)) return json({ ok: false, m: 'Esa zona aún está cerrada: vence al jefe de la anterior.' });
      if (r.dia.d !== hoyPeru()) r.dia = { d: hoyPeru(), n: 0 };
      if (++r.dia.n > CZ.partidasDia) return json({ ok: false, m: 'Llegaste al máximo de partidas de hoy.' });
      const pid = [...crypto.getRandomValues(new Uint8Array(8))].map(x => x.toString(16).padStart(2, '0')).join('');
      r.run = { id: pid, t0: Date.now(), plan: czPlan(r.cap), z, z0: z === null ? 1 : 5 * z + 1 };
      await guardar();
      return base({ id: pid, plan: r.run.plan });
    }
    if (a === 'fin') {
      const run = r.run;
      if (!run || run.id !== b.id || Date.now() - run.t0 > CZ.partidaMax) return json({ ok: false, m: 'Esta partida ya no está abierta.' });
      r.run = null;   // una partida se cierra una sola vez
      const v = this.czValidar(run, b);
      if (!v.ok) { await guardar(); return json({ ok: false, m: v.m, motivo: v.motivo }); }
      const nuevasEsp = Object.keys(v.cap).filter(k => CZ_NORMALES[k] && !(r.cap[k] > 0));
      for (const k in v.cap) r.cap[k] = (r.cap[k] || 0) + v.cap[k];
      if (run.z != null) { r.zon = r.zon || {}; r.zon[run.z] = Math.max(r.zon[run.z] || 0, v.ola - run.z0 + 1); }
      // Monedas de caza, con el bono de la skin puesta y el tope del dia (hora de Lima).
      if (r.mdia.d !== hoyPeru()) r.mdia = { d: hoyPeru(), n: 0 };
      const monedas = Math.max(0, Math.min(czMonedas(v, czBonos(r.eq).monedas), CZ_TIENDA.diaMax - r.mdia.n));
      r.mon = (r.mon || 0) + monedas; r.mdia.n += monedas;
      const record = v.puntos > r.mejor;
      r.mejor = Math.max(r.mejor, v.puntos); r.mejorOla = Math.max(r.mejorOla, v.ola); r.mejorCombo = Math.max(r.mejorCombo, v.combo);
      r.partidas++;
      const nuevas = [];
      let bestMon = 0;
      for (const ins of CZ_INSIGNIAS) if (!r.ins[ins.id] && ins.ok(r)) { r.ins[ins.id] = Date.now(); nuevas.push(ins.id); if (ins.id.startsWith('best_')) bestMon += CZ_BESTIARIO_MON; }
      r.mon += bestMon;   // premio del bestiario: una vez por zona, fuera del tope diario
      let mmo = [];
      try { mmo = await this.czCriaturasMmo(id, nuevasEsp); } catch (e) { console.error('[CZ cri]', e); }
      let pase = null;
      try { pase = await this.czPase(id, v, r); } catch (e) { console.error('[CZ pase]', e); }
      await guardar();
      const puesto = await this.czAlRanking(id, v.puntos, v.ola);
      return base({ record, nuevas, puesto, monedas, bestMon, mmo, pase, yo: await this.czYo(id, r) });
    }
    return json({ ok: false, m: 'Acción desconocida.' });
  },

  // Revisa lo que cuenta el cliente al terminar. Devuelve lo aceptado o el motivo del rechazo.
  czValidar(run, b) {
    const no = (motivo, m) => ({ ok: false, motivo, m: m || 'La partida no se pudo confirmar.' });
    const ola = Math.floor(Number(b.ola));
    const puntos = Math.floor(Number(b.puntos));
    const combo = Math.max(0, Math.min(5, Math.floor(Number(b.combo)) || 0));
    const z0 = run.z0 || 1, zona = run.z != null ? CZ_ZONAS[run.z] : null;
    if (!(ola >= z0 && ola <= CZ.olaMax) || !(puntos >= 0)) return no('datos');
    // Tiempo: para estar en la oleada ol hubo que terminar las anteriores (desde la de inicio de la zona).
    let seg = 0; for (let w = z0; w < ola; w++) seg += czSegundosOla(w);
    if ((Date.now() - run.t0) / 1000 + 2 < seg) return no('tiempo');
    // Capturas normales: especies conocidas y ya disponibles en esa oleada; no mas que los monstruos que salieron.
    const cap = {}; let normales = 0;
    const lista = b.cap && typeof b.cap === 'object' ? b.cap : {};
    for (const k in lista) {
      const c = Math.floor(Number(lista[k]));
      if (!(c >= 1)) continue;
      if (CZ_NORMALES[k]) { if (CZ_NORMALES[k][0] > ola || (zona && !zona.t.includes(k))) return no('especie'); cap[k] = c; normales += c; }
      else if (!CZ_MISTICAS[k]) return no('especie');
    }
    let salieron = 0; for (let w = z0; w <= ola; w++) salieron += czMonstruosOla(w);
    if (normales > salieron) return no('capturas');
    // Misticas: solo las que el servidor puso en las oleadas que se jugaron, una por oleada.
    const ofrecidas = run.plan.slice(z0 - 1, ola).filter(Boolean);
    const mis = Array.isArray(b.mis) ? b.mis.slice(0, 40) : [];
    for (const k of mis) {
      const i = ofrecidas.indexOf(k);
      if (i < 0) return no('mistica');
      ofrecidas.splice(i, 1);
      cap[k] = (cap[k] || 0) + 1;
    }
    // Capturas con trébol: no más que las capturas, ni más de 16 por cada 3 oleadas jugadas (dura 30 s y cae poco).
    const tre = Math.max(0, Math.min(Math.floor(Number(b.tre)) || 0, normales + mis.length, 16 * Math.ceil((ola - z0 + 1) / 3)));
    if (puntos > czTopePuntos(ola, mis.length, z0, tre)) return no('puntos');
    if (combo > 1 && normales + mis.length < combo) return no('combo');
    return { ok: true, ola, puntos, combo, cap, tre };
  },

  async czNombre(id) {
    try { const { c } = await this.pjDe(id.uid); if (c && c.nombre) return String(c.nombre).slice(0, 16); } catch (e) {}
    return (id.nombre || (id.cuenta ? 'Cazador' : 'Invitado')).slice(0, 16) + (id.cuenta ? '' : ' ' + id.uid.slice(-3));
  },

  async czAlRanking(id, puntos, ola) {
    if (puntos <= 0) return 0;
    const rk = (await this.state.storage.get('czr')) || { s: '', sem: [], his: [] };
    if (rk.s !== lunesPeru()) { rk.s = lunesPeru(); rk.sem = []; }
    const n = await this.czNombre(id);
    const meter = l => {
      let e = l.find(x => x.uid === id.uid);
      if (e && e.p >= puntos) { e.n = n; return; }
      if (!e) { e = { uid: id.uid }; l.push(e); }
      Object.assign(e, { n, p: puntos, o: ola, t: Date.now() });
      l.sort((x, y) => y.p - x.p || x.t - y.t);
      if (l.length > 50) l.length = 50;
    };
    meter(rk.sem); meter(rk.his);
    await this.state.storage.put('czr', rk);
    const i = rk.sem.findIndex(x => x.uid === id.uid);
    return i >= 0 ? i + 1 : 0;
  },

  async czRanking(id) {
    const rk = (await this.state.storage.get('czr')) || { s: '', sem: [], his: [] };
    const sem = rk.s === lunesPeru() ? rk.sem : [];
    const fila = (x, k) => ({ p: k + 1, n: x.n, pts: x.p, o: x.o, yo: x.uid === id.uid });
    return { sem: sem.slice(0, 20).map(fila), his: rk.his.slice(0, 20).map(fila),
      mioSem: sem.findIndex(x => x.uid === id.uid) + 1, mioHis: rk.his.findIndex(x => x.uid === id.uid) + 1 };
  },

  // Lo que el juego necesita de la cuenta.
  // ── Pase de temporada desde el Cazador ──
  // Una partida confirmada suma al pase (tope diario PASE.czDia) y a los retos del Cazador. El pase vive en el
  // personaje (c:<uid>); quien aun no tiene duende lo junta en r.pp y se le pasa al crear su duende (czPaseUnir).
  async czPase(id, v, r) {
    const caps = Object.entries(v.cap).reduce((t, [k, n]) => t + (CZ_NORMALES[k] ? n : 0), 0);
    const mis = Object.entries(v.cap).reduce((t, [k, n]) => t + (CZ_MISTICAS[k] ? n : 0), 0);
    const aplicar = cc => {
      const pa = paseDeC(cc), hoy = hoyPeru();
      if (!pa.cz || pa.cz.d !== hoy) pa.cz = { d: hoy, n: 0 };
      const p = Math.max(0, Math.min(pasePuntosCaz(v.ola), PASE.czDia - pa.cz.n)); pa.cz.n += p;
      const [antes] = sumarPaseC(cc, p);
      const hechos = [...avanzarRetosC(cc, 'czpart', 1), ...avanzarRetosC(cc, 'czcap', caps), ...avanzarRetosC(cc, 'czmis', mis),
        ...avanzarRetosC(cc, 'czola', v.ola), ...avanzarRetosC(cc, 'czpts', v.puntos), ...avanzarRetosC(cc, 'czcombo', v.combo)];
      const nv = Math.min(PASE.niveles, Math.floor(cc.pase.p / PASE.porNivel));
      return { p, nv, sube: nv > antes, retos: hechos.map(x => x.titulo) };
    };
    const { s, c } = await this.pjDe(id.uid);
    if (s && s.c) {
      const o = aplicar(s.c);
      s.sucio = true;
      for (const t of o.retos) this.enviar(s, { t: 'toast', ok: true, m: `🏆 Reto cumplido en el Cazador: «${t}».` });
      if (o.retos.length) this.revisarLogros(s);
      this.enviar(s, { t: 'pase', pase: this.infoPase(s.c) });
      return o;
    }
    if (c) { const o = aplicar(c); await this.state.storage.put('c:' + id.uid, c); return o; }
    const sin = { pase: r.pp, retosTot: r.ppTot || 0 };
    const o = aplicar(sin);
    r.pp = sin.pase; r.ppTot = sin.retosTot;
    o.sinDuende = 1;
    return o;
  },
  // Al entrar al MMO: lo ganado en el Cazador antes de tener duende pasa a su pase (solo si es del mismo mes).
  async czPaseUnir(s) {
    const c = s.c, clave = 'cz:' + c.uid;
    const r = await this.state.storage.get(clave);
    if (!r || !r.pp) return;
    const pp = r.pp; r.pp = null;
    if (pp.mes === paseMes()) {
      const pa = paseDeC(c);
      pa.p = Math.min(PASE.niveles * PASE.porNivel, pa.p + (pp.p || 0));
      for (const [k, v] of Object.entries(pp.r || {})) pa.r[k] = Math.max(pa.r[k] || 0, v);
      for (const k of pp.ro || []) if (!pa.ro.includes(k)) { pa.ro.push(k); delete pa.r[k]; }
      c.retosTot = (c.retosTot || 0) + (r.ppTot || 0);
      s.sucio = true;
      this.enviar(s, { t: 'pase', pase: this.infoPase(c) });
    }
    r.ppTot = 0;
    await this.state.storage.put(clave, r);
  },
  async czPaseVer(id, r) {
    const { c } = await this.pjDe(id.uid);
    const sin = !c, cc = c || { pase: r.pp };
    const info = infoPaseC(cc), nivel = c ? c.nivel : 1;
    // Cada premio: texto, dibujo (ico) y si va al Cazador (cz) o trae un objeto de bolsa (it: se cobra dentro del MMO).
    const ico = pr => pr.czitem ? 'pz:' + pr.czitem : pr.tinte ? 'tinte' : pr.mascota ? 'mascota' : pr.titulo && !pr.item ? 'titulo' : pr.item ? 'item' + pr.item : pr.czmon ? 'monedas' : pr.pw ? 'pociones' : 'oro';
    const uno = pr => ({ t: pr.txt, ico: ico(pr), cz: pr.cz ? 1 : 0, it: pr.item ? 1 : 0 });
    const pz = n => [uno(premioPase(n, nivel)), uno(premioPaseD(n, nivel))];
    const premios = []; for (let n = 1; n <= PASE.niveles; n++) premios.push(pz(n));
    const retos = retosAbiertos().map(x => ({ id: x.id, modo: x.modo, titulo: x.titulo, desc: x.desc, n: x.n, sem: x.sem }));
    const pm = paseMes(), fin = Date.UTC(+pm.slice(0, 4), +pm.slice(5, 7), 1, 5);
    return { ...info, sin, nom: c ? c.nombre : '', niveles: PASE.niveles, porNivel: PASE.porNivel, oroNv: PASE.oroNv, oroRetos: PASE.oroRetos, czDia: PASE.czDia, reto: PASE.puntos.reto,
      premios, retos, semana: paseSemana(), fin, temp: { nombre: TEMPORADA.nombre, lema: TEMPORADA.lema } };
  },
  // Cobrar desde el Cazador: con el duende conectado, igual que dentro del juego; sin conectar, todo menos los objetos.
  async czPaseCobrar(id, b) {
    const { s, c } = await this.pjDe(id.uid);
    if (!c) return { ok: false, m: 'Entra una vez a Duende Quest (CLASSIC u ORIGINS) para crear tu duende y cobrar el pase.' };
    const m = b.todo ? { todo: 1 } : { n: b.n | 0, d: b.d ? 1 : 0 };
    if (s && s.c) { await this.cobrarPase(s, m); return { ok: true, m: 'Cobrado.' }; }
    const pa = paseDeC(c), nv = Math.min(PASE.niveles, Math.floor(pa.p / PASE.porNivel)), dor = paseDorado(pa);
    const lista = [];
    for (let i = 1; i <= nv; i++) {
      if (m.todo || (m.n === i && !m.d)) if (!pa.cob.includes(i)) lista.push([i, false]);
      if (m.todo || (m.n === i && m.d)) if (dor && !pa.cobD.includes(i)) lista.push([i, true]);
    }
    let saltados = 0;
    const ok = lista.filter(([n, d]) => { const pr = d ? premioPaseD(n, c.nivel) : premioPase(n, c.nivel); if (premioSinSesion(pr)) return true; saltados++; return false; });
    if (!ok.length) return { ok: false, m: saltados ? 'Ese premio trae un objeto para tu bolsa: cóbralo dentro de Duende Quest.' : (m.d && !dor ? 'La pista Dorada es de pago: pídela con el botón Comprar (WhatsApp).' : 'No hay nada que cobrar ahí.') };
    for (const [n, d] of ok) (d ? pa.cobD : pa.cob).push(n);
    for (const [n, d] of ok) {
      const pr = d ? premioPaseD(n, c.nivel) : premioPase(n, c.nivel);
      this.darPremioC(c, pr, null);
      if (d) c.paseDMax = Math.max(c.paseDMax || 0, n); else c.paseMax = Math.max(c.paseMax || 0, n);
      if (pr.cz) await this.czDarPremio(c.uid, pr);
    }
    await this.state.storage.put('c:' + id.uid, c);
    return { ok: true, m: `Cobraste ${ok.length} premio${ok.length > 1 ? 's' : ''}.` + (saltados ? ` ${saltados} con objetos esperan dentro de Duende Quest.` : '') };
  },

  // v461: cada especie NUEVA del Cazador llega a la coleccion de Criaturas del 2D (el monstruo del 2D con el mismo
  // arte; el sabueso no tiene pareja). Si el duende esta conectado, como una captura; si no, se guarda en su personaje.
  // Sin duende todavia, no se guarda nada (la coleccion del Cazador sigue en su cuenta).
  async czCriaturasMmo(id, nuevas) {
    const tipos = nuevas.map(k => CZ_A_MMO[k]).filter(Boolean);
    if (!tipos.length) return [];
    const { s, c } = await this.pjDe(id.uid);
    const cc = (s && s.c) || c;
    if (!cc) return [];
    const nv = k => Math.max(1, Math.min(cc.nivel || cc.nv || 1, MONSTRUOS[k].nivel || 1));
    const dadas = [];
    for (const k of tipos) {
      if (s && s.c) { if (this.darCriatura(s, k, nv(k))) dadas.push(k); continue; }
      const cri = this.criaturasDe(c);
      if (cri.l.length >= CRIATURA_MAX) break;
      const cr = { i: cri.sig++, k, nv: nv(k), xp: 0, a: '', t: Date.now() };
      cri.l.push(cr); if (cri.eq.length < CRIATURA_EQUIPO) cri.eq.push(cr.i);
      dadas.push(k);
    }
    if (!(s && s.c) && dadas.length) await this.state.storage.put('c:' + id.uid, c);
    if (s && s.c && dadas.length) this.enviar(s, { t: 'toast', ok: true, m: '🐾 Del Cazador a tus Criaturas: ' + dadas.map(k => MONSTRUOS[k].nombre).join(', ') + '.' });
    return dadas.map(k => MONSTRUOS[k].nombre);
  },

  async czYo(id, r) {
    return { cap: r.cap, mejor: r.mejor, mejorOla: r.mejorOla, mejorCombo: r.mejorCombo, partidas: r.partidas, ins: r.ins, nombre: await this.czNombre(id),
      mon: r.mon || 0, monHoy: r.mdia && r.mdia.d === hoyPeru() ? r.mdia.n : 0, monDia: CZ_TIENDA.diaMax, inv: r.inv || [], eq: r.eq || {}, bonos: czBonos(r.eq), reg: !!id.registrado,
      zon: r.zon || {}, abiertas: CZ_ZONAS.map((z, i) => czZonaAbierta(r, i)) };
  },
};
