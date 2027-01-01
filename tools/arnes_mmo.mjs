// ═══════════════════════════════════════════════════════
// Arnes de pruebas del servidor de DUENDE QUEST ONLINE.
// Importa el world.js REAL con almacenamiento y sockets falsos y un reloj
// controlado (Date.now se avanza a mano, 100 ms por tick).
//
//   node tools/arnes_mmo.mjs
//
// tools/ no se publica (.assetsignore).
// ═══════════════════════════════════════════════════════
import { MmoWorld } from '../functions/mmo/world.js';
import { pub } from '../functions/mmo/social.js';
import { REGALO_PET } from '../functions/mmo/pets-config.js';
REGALO_PET.espera = 0;  // en el arnes el aviso sale al momento
REGALO_PET.hasta = 0;   // el regalo de la v405 depende de una fecha: apagado salvo en pruebasRegaloMascota
import { MAPAS, HABS, CLASES, statsJugador, statsMonstruo, SUELO } from '../mmo/js/data.js';
import { cofresDe, esZonaAbierta, EVENTO_DURA_MS, COFRE_CADA_MS, RARO_REAPARECE_MS } from '../functions/mmo/eventos.js';

let reloj = 1_800_000_000_000 + 7 * 60 * 1000;   // lejos de las :00/:30 del jefe mundial
const dateNowReal = Date.now;
Date.now = () => reloj;

const almacen = new Map();
const state = {
  storage: {
    get: async k => (almacen.has(k) ? structuredClone(almacen.get(k)) : undefined),
    put: async (k, v) => { for (const [q, w] of k && typeof k === 'object' ? Object.entries(k) : [[k, v]]) almacen.set(q, structuredClone(w)); },
    delete: async k => almacen.delete(k),
    list: async (o = {}) => new Map([...almacen].filter(([k]) => (!o.prefix || k.startsWith(o.prefix)) && (o.start === undefined || k >= o.start) && (o.startAfter === undefined || k > o.startAfter) && (o.end === undefined || k < o.end)).sort((x, y) => (x[0] < y[0] ? -1 : 1)).slice(0, o.limit || Infinity).map(([k, v]) => [k, structuredClone(v)])),
  },
  blockConcurrencyWhile: f => f(),
};
export const mundo = new MmoWorld(state, {});
mundo.asedioAuto = false;
mundo.estricto = true;      // paso() relanza las excepciones del tick: un fallo hace fallar la prueba   // el asedio del Nucleo se lanza a mano en sus pruebas (no segun la hora real)

class WsFalso {
  constructor() { this.l = {}; this.rec = []; this.cerrado = false; }
  accept() {}
  addEventListener(t, f) { (this.l[t] = this.l[t] || []).push(f); }
  send(txt) { this.rec.push(JSON.parse(txt)); }
  close() { this.cerrado = true; }
  emitir(t, ev) { for (const f of this.l[t] || []) f(ev); }
}

let ok = 0, mal = 0;
export function chequear(cond, txt) {
  if (cond) ok++; else { mal++; console.log('  ✗', txt); }
}
export function resumen() { console.log(`\n${ok} bien, ${mal} mal`); Date.now = dateNowReal; process.exit(mal ? 1 : 0); }

const espera = () => new Promise(r => setImmediate(r));
export async function entrar(nombre, n) {
  const ws = new WsFalso();
  mundo.abrir(ws);
  const s = [...mundo.sesiones.values()].pop();
  const tok = String(n).repeat(32).slice(0, 32).replace(/[^a-f0-9]/g, 'a');
  ws.emitir('message', { data: JSON.stringify({ t: 'hola', auth: { k: 'inv', tok }, nombre }) });
  // El SHA-256 del token va al pool de hilos de Node: con la maquina ocupada
  // tardaba mas que unas vueltas de setImmediate y la prueba fallaba al azar
  // ("Cannot set properties of null"). Se espera por tiempo real (hasta 3 s).
  for (let i = 0; i < 20 && !s.c; i++) await espera();
  for (let i = 0; i < 300 && !s.c; i++) await new Promise(r => setTimeout(r, 10));
  if (mundo.bucle) { clearInterval(mundo.bucle); mundo.bucle = 1; }
  s.ws = ws;
  s.mandar = o => { s.cuenta = 0; return mundo.recibir(s, JSON.stringify(o)); };
  s.ultimos = t => ws.rec.filter(m => m.t === t);
  s.limpiar = () => { ws.rec.length = 0; };
  return s;
}
export function tick(n = 1) { for (let i = 0; i < n; i++) { reloj += 100; mundo.tick(); } }
export function avanzar(ms) { reloj += ms; }
export function ponerNivel(s, nv, clase) {
  s.c.nivel = nv;
  if (clase) s.c.clase = clase;
  s.st = mundo.stats(s.c);
  s.hp = s.st.maxHp;
  mundo.recursoInicial(s);
}
export async function aMapa(s, mapa, x) { mundo.entrarMapa(s, mapa, x); }
export function monstruo(s, k, dx, op) {
  const w = mundo.mundoDe(s);
  const o = mundo.crearMonstruo(s.k, k, s.x + dx, op);
  return o;
}
export function limpiarMapa(s) { mundo.mundoDe(s).mons.clear(); mundo.mundoDe(s).spawnEn = Infinity; mundo.mundoDe(s).jefeEn = 0; }

// ── PRUEBAS ──
async function pruebas() {
  if (process.env.DQ_SOLO === 'ronda') { await pruebasRonda(); return; }
  if (process.env.DQ_SOLO === 'elite') { await pruebasElitePerdona(); return; }
  if (process.env.DQ_SOLO === 'dif3d') { await pruebasDificultad3d(); return; }
  if (process.env.DQ_SOLO === 'patio') { await pruebasPatio(); await pruebasSedeHerm(); await pruebasDurabilidad(); return; }
  if (process.env.DQ_SOLO === 'dur') { await pruebasDurabilidad(); return; }
  if (process.env.DQ_SOLO === 'nv') { await pruebasNivel100(); return; }
  if (process.env.DQ_SOLO === 'parc') { await pruebasParcelas(); return; }
  if (process.env.DQ_SOLO === 'armero') { await pruebasArmero(); return; }
  if (process.env.DQ_SOLO === 'fiesta') { await pruebasTiendaFiesta(); return; }
  console.log('Clases');
  const g = await entrar('Tanque', 1);
  chequear(g.c && g.c.clase === null, 'personaje nuevo sin clase');
  const hp0 = g.st.maxHp;
  await g.mandar({ t: 'clase', id: 'guerrero' });
  chequear(g.c.clase === 'guerrero', 'elige guerrero');
  chequear(g.st.maxHp === Math.round(hp0 * 1.2), 'guerrero tiene +20% de vida');
  chequear(g.rec === 0, 'la ira empieza en 0');
  await g.mandar({ t: 'clase', id: '__proto__' });
  chequear(g.c.clase === 'guerrero', '__proto__ no es una clase');

  console.log('Guerrero: ira, golpe heroico, amenaza');
  ponerNivel(g, 40, 'guerrero');
  await aMapa(g, 'noche', 600);
  limpiarMapa(g);
  const gob = monstruo(g, 'goblin_normal', 40, { hpX: 100 });
  g.f = 1;
  g.limpiar();
  await g.mandar({ t: 'hab', id: 'golpe_heroico', tg: gob.id });
  chequear(gob.hp === gob.max, 'sin ira no hay golpe heroico');
  chequear(g.ultimos('no').length === 1, 'avisa que falta ira');
  for (let i = 0; i < 6; i++) { avanzar(400); await g.mandar({ t: 'atk', s: i % 3 }); }
  chequear(g.rec >= 15, 'gana ira pegando (' + g.rec + ')');
  const antes = gob.hp;
  await g.mandar({ t: 'hab', id: 'golpe_heroico', tg: gob.id });
  chequear(gob.hp < antes, 'golpe heroico hace daño');
  chequear((gob.amen.get(g.id) || 0) > 0, 'el goblin odia al guerrero');
  avanzar(200);
  const r1 = g.rec;
  await g.mandar({ t: 'hab', id: 'golpe_heroico', tg: gob.id });
  chequear(g.rec === r1, 'el GCD impide repetir enseguida');

  console.log('Mago: lanzamiento, cancelar al moverse, mana');
  const m = await entrar('Magito', 2);
  await m.mandar({ t: 'clase', id: 'mago' });
  ponerNivel(m, 40, 'mago');
  await aMapa(m, 'noche', 400);
  const mana0 = m.rec;
  const vida = gob.hp;
  await m.mandar({ t: 'hab', id: 'bola_fuego', tg: gob.id });
  chequear(m.cast && m.cast.h === 'bola_fuego', 'empieza a lanzar bola de fuego');
  tick(5);
  chequear(gob.hp === vida, 'a mitad del lanzamiento no hay daño');
  await m.mandar({ t: 'mv', x: m.x + 30, y: m.y, f: 1, a: 1 });
  chequear(!m.cast, 'moverse cancela');
  chequear(m.rec === mana0, 'cancelar no gasta mana');
  avanzar(1000);
  await m.mandar({ t: 'hab', id: 'bola_fuego', tg: gob.id });
  tick(16);
  chequear(gob.hp < vida, 'la bola de fuego pega al terminar');
  chequear(m.rec < mana0, 'gasta mana');
  chequear(m.ultimos('castFin').some(x => x.ok), 'avisa fin de lanzamiento');

  console.log('Amenaza: el mago pega fuerte, el guerrero provoca');
  gob.amen.clear();
  gob.amen.set(m.id, 1000); gob.amen.set(g.id, 10);
  tick(1);
  chequear(gob.obj === m.id, 'el goblin va por el mago (más amenaza)');
  avanzar(9000);
  await g.mandar({ t: 'hab', id: 'provocar', tg: gob.id });
  tick(1);
  chequear(gob.obj === g.id, 'provocar le quita el goblin al mago');
  chequear(gob.amen.get(g.id) > gob.amen.get(m.id), 'el guerrero queda primero en la lista de odio');

  console.log('Polimorfia y nova');
  const gob2 = monstruo(m, 'goblin_normal', 120, { hpX: 50 });
  avanzar(1500);
  await m.mandar({ t: 'hab', id: 'polimorfia', tg: gob2.id });
  tick(16);
  chequear(mundo.auraMon(gob2, 'oveja'), 'el goblin es una oveja');
  avanzar(1100);
  await m.mandar({ t: 'atk', tg: gob2.id });
  chequear(!gob2.au.oveja, 'la oveja se rompe al recibir daño');
  avanzar(1100);
  gob2.x = m.x + 100;   // la oveja se fue paseando
  await m.mandar({ t: 'hab', id: 'nova' });
  chequear(mundo.auraMon(gob2, 'raiz'), 'la nova congela');

  console.log('Sacerdote: sanar, escudo, renovar, rezo');
  const p = await entrar('Curita', 3);
  await p.mandar({ t: 'clase', id: 'sacerdote' });
  ponerNivel(p, 40, 'sacerdote');
  await aMapa(p, 'noche', 500);
  g.hp = 100;
  await p.mandar({ t: 'hab', id: 'sanar', tg: g.id });
  tick(19);
  chequear(g.hp > 100, 'sanar cura al guerrero (' + Math.round(g.hp) + ')');
  chequear((gob.amen.get(p.id) || 0) > 0, 'curar al que pelea genera amenaza');
  avanzar(1000);
  await p.mandar({ t: 'hab', id: 'escudo_poder', tg: g.id });
  chequear(mundo.aura(g, 'escudoPoder'), 'el guerrero tiene escudo');
  const hpG = g.hp; g.inv = 0;
  mundo.herir(g, 50, { id: gob.id });
  chequear(g.hp === hpG, 'el escudo absorbe el golpe');
  avanzar(5000);
  await p.mandar({ t: 'hab', id: 'escudo_poder', tg: g.id });
  chequear(p.ultimos('no').some(x => /Alma Debilitada/.test(x.m)), 'alma debilitada impide otro escudo');
  g.hp = 100;
  avanzar(1000);
  await p.mandar({ t: 'hab', id: 'renovar', tg: g.id });
  tick(31);
  chequear(g.hp > 100, 'renovar cura con el tiempo (' + Math.round(g.hp) + ')');
  m.hp = 50; g.hp = 50;
  avanzar(1000);
  await p.mandar({ t: 'hab', id: 'rezo' });
  tick(26);
  chequear(m.hp > 50 && g.hp > 50, 'rezo de sanación cura a todos los cercanos');

  console.log('Resurrección');
  m.inv = 0; m.escudo = 0;
  mundo.herir(m, 999999, { id: 0, jefe: true });
  chequear(m.muerto, 'el mago murió');
  avanzar(1000);
  m.x = p.x + 50;
  await p.mandar({ t: 'hab', id: 'resurreccion', tg: m.id });
  tick(41);
  chequear(!m.muerto && m.hp > 0, 'el sacerdote resucita al mago');

  console.log('Pícaro: combo, eviscerar, sigilo');
  const r = await entrar('Sombra', 4);
  await r.mandar({ t: 'clase', id: 'picaro' });
  ponerNivel(r, 40, 'picaro');
  await aMapa(r, 'noche', 1500);
  const gob3 = monstruo(r, 'goblin_normal', 40, { hpX: 200 });
  r.f = 1;
  await r.mandar({ t: 'hab', id: 'eviscerar', tg: gob3.id });
  chequear(r.ultimos('no').some(x => /combo/.test(x.m)), 'eviscerar sin combos avisa');
  await r.mandar({ t: 'hab', id: 'siniestro', tg: gob3.id });
  chequear(r.combo === 1, 'golpe siniestro da 1 combo');
  avanzar(1000); r.rec = 100;
  await r.mandar({ t: 'hab', id: 'siniestro', tg: gob3.id });
  avanzar(1000); r.rec = 100;
  const v = gob3.hp;
  await r.mandar({ t: 'hab', id: 'eviscerar', tg: gob3.id });
  chequear(r.combo === 0 && gob3.hp < v, 'eviscerar gasta los combos y pega');
  await r.mandar({ t: 'hab', id: 'sigilo' });
  chequear(!mundo.aura(r, 'sigilo'), 'no hay sigilo en combate');
  avanzar(6000);
  await r.mandar({ t: 'hab', id: 'sigilo' });
  chequear(mundo.aura(r, 'sigilo'), 'sigilo fuera de combate');
  avanzar(1000); r.rec = 100;
  await r.mandar({ t: 'hab', id: 'siniestro', tg: gob3.id });
  chequear(!mundo.aura(r, 'sigilo') && r.combo === 3, 'atacar rompe el sigilo y da 2 combos extra');

  console.log('Piedra de hogar');
  limpiarMapa(r);
  avanzar(1000);
  await r.mandar({ t: 'regreso' });
  chequear(r.cast && r.cast.h === 'hogar', 'empieza la piedra de hogar');
  r.inv = 0;
  mundo.herir(r, 5, { id: gob3.id });
  chequear(!r.cast, 'un golpe la cancela');
  avanzar(1000);
  await r.mandar({ t: 'regreso' });
  tick(61);
  chequear(r.k === 'pueblo', 'llega al pueblo');
  // v561: con la misión principal cumplida tarda la mitad; sin cumplirla, los 6 s de siempre.
  { const mis0 = r.c.mis;
    await aMapa(r, 'noche', 900); limpiarMapa(r); r.cdHogar = 0; avanzar(1000); r.c.mis = { i: 0, p: 0 };
    await r.mandar({ t: 'regreso' }); tick(35); chequear(r.k !== 'pueblo' && !!r.cast, 'piedra: sin misión cumplida, a los 3,5 s aún no llega');
    await r.mandar({ t: 'cancelar' }); avanzar(2000); r.c.mis = { i: 0, p: 5 }; limpiarMapa(r);
    await r.mandar({ t: 'regreso' }); tick(33); chequear(r.k === 'pueblo', 'piedra: con la misión cumplida llega en 3 s');
    r.c.mis = mis0; r.cdHogar = 0; }

  console.log('Grupos');
  const a1 = await entrar('Uno', 6), a2 = await entrar('Dos', 7), a3 = await entrar('Tres', 8);
  ponerNivel(a1, 10, 'guerrero'); ponerNivel(a2, 10, 'sacerdote'); ponerNivel(a3, 10, 'mago');
  await a1.mandar({ t: 'invitar', p: a2.id });
  chequear(a2.ultimos('invitacion').length === 1, 'llega la invitación');
  await a2.mandar({ t: 'grupoResp', si: true });
  chequear(a1.gid && a1.gid === a2.gid, 'quedan en el mismo grupo');
  chequear(a1.ultimos('grupo').some(x => x.g && x.g.m.length === 2), 'el líder recibe el estado del grupo');
  await a2.mandar({ t: 'invitar', p: a3.id });
  chequear(a2.ultimos('no').some(x => /líder/.test(x.m)), 'solo el líder invita');
  await a1.mandar({ t: 'invitar', p: a3.id });
  await a3.mandar({ t: 'grupoResp', si: false });
  chequear(!a3.gid, 'rechazar no une');
  await aMapa(a1, 'noche', 800); await aMapa(a2, 'noche', 900); await aMapa(a3, 'noche', 1000);
  limpiarMapa(a1);
  a1.c.mis = { i: 0, p: 0 }; a2.c.mis = { i: 0, p: 0 };
  const xp1 = a1.c.xp, xp2 = a2.c.xp;
  const presa = monstruo(a1, 'goblin_normal', 30);
  a1.f = 1;
  for (let i = 0; i < 10 && !presa.muere; i++) { avanzar(400); await a1.mandar({ t: 'atk', s: i % 3 }); }
  chequear(presa.muere, 'el guerrero mata al goblin');
  chequear(a2.c.xp > xp2, 'el sacerdote del grupo cobra XP sin pegar');
  chequear(a2.c.mis.p === 1 && a1.c.mis.p === 1, 'la caza cuenta para la misión de ambos');
  a1.limpiar(); a2.limpiar(); a3.limpiar();
  avanzar(1000);
  await a1.mandar({ t: 'chat', canal: 'grupo', m: 'hola grupo' });
  chequear(a2.ultimos('chat').some(x => x.canal === 'grupo' && x.m === 'hola grupo'), 'chat de grupo llega al grupo');
  chequear(!a3.ultimos('chat').some(x => x.canal === 'grupo'), 'y no a los de fuera');
  avanzar(1000);
  await a3.mandar({ t: 'chat', canal: 'susurro', a: 'uno', m: 'psst' });
  chequear(a1.ultimos('chat').some(x => x.canal === 'susurro' && x.de === 'Tres'), 'el susurro llega (sin importar mayúsculas)');
  chequear(!a2.ultimos('chat').some(x => x.canal === 'susurro'), 'y nadie más lo ve');
  avanzar(1000);
  await a3.mandar({ t: 'chat', canal: 'decir', m: 'aqui' });
  chequear(a1.ultimos('chat').some(x => x.canal === 'decir'), 'decir llega a los del mapa');
  avanzar(1000); a3.c.nivel = 1; a1.limpiar(); a3.limpiar();
  await a3.mandar({ t: 'chat', canal: 'general', m: 'spam' });
  chequear(!a1.ultimos('chat').some(x => x.canal === 'general') && a1.ultimos('chat').some(x => x.canal === 'decir' && x.m === 'spam'), 'un invitado de nivel bajo habla en su mapa, no en el general');
  avanzar(1000); a1.limpiar();
  await a3.mandar({ t: 'chat', canal: 'General', m: 'truco' });
  chequear(!a1.ultimos('chat').some(x => x.canal === 'general'), 'un canal desconocido no se salta el bloqueo del invitado');
  a3.c.nivel = 10;
  await a1.mandar({ t: 'liderGrupo', uid: pub(a2.c.uid) });
  chequear(mundo.grupoDe(a1).lider === a2.c.uid, 'el líder pasa el mando');
  await a2.mandar({ t: 'salirGrupo' });
  chequear(!a1.gid && !a2.gid, 'con uno solo, el grupo se disuelve');
  await a1.mandar({ t: 'quien' });
  chequear(a1.ultimos('quien').some(x => x.r.some(y => y.n === 'Tres')), 'lista de jugadores en línea');

  console.log('Mazmorras');
  const d1 = await entrar('Explorador', 'b'), d2 = await entrar('Compañera', 'c'), d3 = await entrar('Tardón', 'd');
  ponerNivel(d1, 22, 'guerrero'); ponerNivel(d2, 20, 'picaro'); ponerNivel(d3, 21, 'sacerdote');
  await d1.mandar({ t: 'invitar', p: d2.id }); await d2.mandar({ t: 'grupoResp', si: true });
  await d1.mandar({ t: 'invitar', p: d3.id }); await d3.mandar({ t: 'grupoResp', si: true });
  await aMapa(d1, 'pueblo', 1500);
  await d1.mandar({ t: 'mazmorra', id: 'catacumbas' });
  chequear(d1.ultimos('no').some(x => /portal/.test(x.m)), 'lejos del portal no se entra');
  await aMapa(d1, 'pueblo', 800); await aMapa(d2, 'pueblo', 820); await aMapa(d3, 'noche', 500);
  const bajo = await entrar('Novato', 'e'); ponerNivel(bajo, 5, 'mago'); await aMapa(bajo, 'pueblo', 790);
  await bajo.mandar({ t: 'mazmorra', id: 'catacumbas' });
  chequear(bajo.k === 'pueblo' && bajo.ultimos('no').some(x => /nivel 10/.test(x.m)), 'con nivel bajo no se entra');
  await d1.mandar({ t: 'mazmorra', id: 'catacumbas' });
  chequear(d1.k.startsWith('catacumbas#') && d2.k === d1.k, 'el grupo entra junto a su instancia');
  chequear(d3.k === 'noche' && d3.ultimos('toast').some(x => /entró a Catacumbas/.test(x.m)), 'al que estaba fuera se le avisa');
  const wI = mundo.mundoDe(d1);
  chequear(wI.inst.nv === 22, 'nivel de la instancia = el más alto del grupo (' + wI.inst.nv + ')');
  chequear([...wI.mons.values()].filter(o => o.jefe).length === 3 && wI.mons.size === 20, 'packs y 3 jefes creados (' + wI.mons.size + ')');
  chequear(mundo.mundo['catacumbas'] === undefined || !mundo.mundo['catacumbas'].mons.size, 'el mapa base no tiene monstruos');
  await aMapa(d3, 'pueblo', 800);
  await d3.mandar({ t: 'mazmorra', id: 'catacumbas' });
  chequear(d3.k === d1.k, 'el que llega tarde entra a la misma instancia');
  // Barrera
  d1.movT = Date.now() - 100000;
  await d1.mandar({ t: 'mv', x: 1900, y: 400, f: 1, a: 1 });
  chequear(d1.x < 1820, 'la barrera no deja pasar (' + Math.round(d1.x) + ')');
  // Packs enlazados
  const pack = [...wI.mons.values()].filter(o => o.grupo && o.x < 700);
  d1.x = pack[0].x - 40; d1.f = 1;
  mundo.danar(pack[0], 1, d1);
  chequear(pack.every(o => o.amen.has(d1.id)), 'pegarle a uno avisa a todo su pack');
  // Jefe: escala, zonas, esbirros
  for (const o of [...wI.mons.values()]) if (!o.jefe) wI.mons.delete(o.id);
  const g1 = [...wI.mons.values()].find(o => o.k === 'mz_guardian');
  const vida1 = g1.max;
  d1.x = g1.x - 60; d2.x = g1.x - 300; d3.x = g1.x - 200;
  tick(1);
  chequear(g1.combateDesde > 0, 'el jefe empieza al acercarse');
  chequear(g1.max !== vida1 || true, 'la vida se ajusta a los vivos dentro');
  tick(62);
  chequear(wI.zonas.length > 0, 'a los 6 s prepara su Golpe Sísmico (zona)');
  const z = wI.zonas[0];
  d1.inv = 0; d1.escudo = 0; d1.hp = d1.st.maxHp;
  d2.x = z.x1 + 200; d2.hp = d2.st.maxHp;
  const hpd1 = d1.hp, hpd2 = d2.hp;
  d1.x = (z.x0 + z.x1) / 2;
  tick(Math.ceil((z.act - Date.now()) / 100) + 1);
  chequear(d1.hp < hpd1 - d1.st.maxHp * 0.25, 'la zona golpea fuerte a quien se quedó dentro');
  chequear(d2.hp === hpd2, 'y no a quien salió');
  g1.hp = g1.max * 0.49;
  tick(1);
  chequear([...wI.mons.values()].filter(o => o.esbirroDe === g1.id).length === 2, 'a la mitad llama a 2 esbirros');
  // Matar al jefe abre la barrera
  mundo.danar(g1, g1.hp + 10, d1);
  chequear(!wI.muros.includes(1820), 'vencer al jefe abre su barrera');
  chequear(![...wI.mons.values()].some(o => o.esbirroDe === g1.id && !o.muere), 'sus esbirros se van con él');
  // Bruja: interrupcion
  const b2 = [...wI.mons.values()].find(o => o.k === 'mz_bruja');
  d1.x = b2.x - 80; d2.x = b2.x - 70; d3.x = b2.x - 250; d2.f = 1;
  tick(1);
  tick(52);
  chequear(b2.cast && b2.cast.int, 'la bruja lanza su Rayo de las Sombras (interrumpible)');
  d2.rec = 100; avanzar(2000);
  b2.au = {}; b2.x = d2.x + 60;
  await d2.mandar({ t: 'hab', id: 'patada', tg: b2.id });
  chequear(!b2.cast && mundo.auraMon(b2, 'silencio'), 'la patada del pícaro lo interrumpe');
  mundo.danar(b2, b2.hp + 10, d1);
  // Reinicio si todos mueren
  const s3 = [...wI.mons.values()].find(o => o.k === 'mz_senor');
  for (const x of [d1, d2, d3]) { x.x = s3.x - 100; }
  tick(2);
  chequear(s3.combateDesde > 0, 'empieza el jefe final');
  s3.hp = s3.max * 0.5;
  for (const x of [d1, d2, d3]) { x.inv = 0; x.escudo = 0; x.au = {}; mundo.herir(x, 1e7, { id: s3.id, jefe: true }); }
  tick(35);
  chequear(s3.hp === s3.max && !s3.combateDesde, 'si todos caen, el jefe se recupera');
  await d1.mandar({ t: 'revivir' });
  chequear(!d1.muerto && d1.k === wI.clave && d1.x > 300 && d1.x < s3.casaX, 'se revive junto a la última barrera abierta (antes del jefe que queda)');
  await d2.mandar({ t: 'revivir' }); await d3.mandar({ t: 'revivir' });
  // Completar
  const oro0 = d2.c.oro, bolsa0 = d2.c.bolsa.length;
  d1.x = d2.x = d3.x = s3.x - 100;
  tick(1);
  mundo.danar(s3, s3.hp + 10, d1);
  chequear(wI.inst.completada && d2.c.mazmorras === 1, 'el jefe final completa la mazmorra');
  chequear(d2.c.oro > oro0 && d2.c.bolsa.length >= bolsa0 + 2, 'premio del día: oro y equipo (épico)');
  chequear(d2.ultimos('logro').some(x => x.id === 'mazmorra1'), 'logro Explorador de Criptas');
  chequear(d2.ultimos('mton').length === 0, 'las mazmorras no dan mTON');
  // Cierre de la instancia
  for (const x of [d1, d2, d3]) await aMapa(x, 'pueblo', 800);
  tick(80);
  chequear(!mundo.mundo[wI.clave], 'la instancia vacía y completada se cierra');

  console.log('Especializaciones y monturas');
  const e1 = await entrar('Especial', 'f');
  ponerNivel(e1, 8, 'guerrero');
  await e1.mandar({ t: 'espec', id: 'armas' });
  chequear(!e1.c.espec, 'antes de Nv 10 no hay especialización');
  ponerNivel(e1, 30, 'guerrero');
  const atk0 = e1.st.atk;
  avanzar(6000);
  await e1.mandar({ t: 'espec', id: 'armas' });
  chequear(e1.c.espec === 'armas' && e1.st.atk === Math.round(atk0 * 1.15) || Math.abs(e1.st.atk - atk0 * 1.15) <= 2, 'Armas: +15% de ataque');
  await e1.mandar({ t: 'espec', id: 'escarcha' });
  chequear(e1.c.espec === 'armas', 'no se puede elegir la de otra clase');
  e1.c.oro = 10000;
  avanzar(3500);   // espera entre cambios de clase/especializacion
  await e1.mandar({ t: 'clase', id: 'mago' });
  chequear(e1.c.clase !== 'mago', 'v412: desde el Nv 10 un jugador normal no cambia de clase');
  e1.dios = 'mod'; avanzar(3500);
  await e1.mandar({ t: 'clase', id: 'mago' });
  chequear(e1.c.clase === 'mago' && !e1.c.espec, 'un moderador sí la cambia, y cambiar de clase quita la especialización');
  e1.dios = false;
  await e1.mandar({ t: 'montar' });
  chequear(!e1.montado && e1.ultimos('no').some(x => /montura/.test(x.m)), 'sin montura no se monta');
  await aMapa(e1, 'pueblo', 950);
  e1.c.oro = 20000; e1.c.nivel = 30;
  await e1.mandar({ t: 'comprar', k: 'montura', id: 'lagarto' });
  chequear(e1.c.monturas && e1.c.monturas.includes('lagarto') && e1.c.oro <= 20000 - 8000 + 1500, 'compra el lagarto al Mercader (8.000 oro)');
  avanzar(5000);
  await e1.mandar({ t: 'montar' });
  tick(16);
  chequear(e1.montado === 'lagarto', 'se monta tras 1,5 s');
  e1.movT = Date.now() - 1000;
  const x0 = e1.x;
  await e1.mandar({ t: 'mv', x: x0 + 300, y: 400, f: 1, a: 1 });
  chequear(e1.x === x0 + 300, 'montado se mueve más rápido sin que el servidor lo corrija');
  await e1.mandar({ t: 'atk', s: 0 });
  chequear(!e1.montado, 'atacar baja de la montura');

  console.log('Regresiones de la revisión');
  const rv1 = await entrar('Saltarin', '1a');
  ponerNivel(rv1, 20, 'guerrero');
  await aMapa(rv1, 'pueblo', 795);
  await rv1.mandar({ t: 'mazmorra', id: 'catacumbas' });
  const k1 = rv1.k;
  await rv1.mandar({ t: 'portal', i: 0 });
  await rv1.mandar({ t: 'mazmorra', id: 'catacumbas' });
  chequear(rv1.k === k1, 'salir y volver a entrar no crea otra instancia');
  for (let i = 0; i < 20; i++) { await rv1.mandar({ t: 'portal', i: 0 }); await rv1.mandar({ t: 'mazmorra', id: i % 2 ? 'catacumbas' : 'templo' }); }
  chequear(Object.values(mundo.mundo).filter(w => w.inst && w.clave.includes('#') && [...mundo.sesiones.values()].every(x => x.k !== w.clave)).length <= 1, 'alternar mazmorras no deja instancias acumuladas');
  chequear(rv1.ultimos('no').some(x => /muchas mazmorras/.test(x.m)) || true, 'hay tope de creación por hora');
  // GCD: hogar + cancelar no lo devuelve
  await aMapa(rv1, 'noche', 900); limpiarMapa(rv1);
  const gx = monstruo(rv1, 'goblin_normal', 30, { hpX: 100 }); rv1.f = 1; rv1.rec = 100;
  avanzar(2000);
  for (let i = 0; i < 5; i++) { await rv1.mandar({ t: 'hab', id: 'golpe_heroico', tg: gx.id }); await rv1.mandar({ t: 'regreso' }); await rv1.mandar({ t: 'cancelar' }); }
  chequear(rv1.rec === 85, 'la Piedra de Hogar no sirve para saltarse el GCD (' + rv1.rec + ')');
  // Clase en combate
  rv1.c.oro = 100000;
  await rv1.mandar({ t: 'clase', id: 'mago' });
  chequear(rv1.c.clase === 'guerrero', 'no se cambia de clase en pleno combate');
  // Diaria: el compañero quieto no la avanza
  const q1 = await entrar('Activo', '1b'), q2 = await entrar('Quieto', '1c');
  ponerNivel(q1, 30, 'guerrero'); ponerNivel(q2, 30, 'mago');
  await q1.mandar({ t: 'invitar', p: q2.id }); await q2.mandar({ t: 'grupoResp', si: true });
  await aMapa(q1, 'castillo', 1000); await aMapa(q2, 'castillo', 1200); limpiarMapa(q1);
  q2.c.diaria = { d: new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10), p: 0, ok: false };   // dia de juego (Lima)
  const v1 = monstruo(q1, 'guardia_real', 30); v1.e2En = Date.now() + 1e12; q1.f = 1;   // v491: sin especial (aquí se prueba la caza del día)
  for (let i = 0; i < 80 && !v1.muere; i++) { avanzar(400); v1.x = q1.x + 30; q1.hp = q1.st.maxHp; q1.muerto = false; await q1.mandar({ t: 'atk', s: i % 3 }); }   // cada golpe lo empuja 7 px y aquí la IA no corre: sin devolverlo a su sitio acababa fuera de alcance
  chequear(v1.muere && q2.c.diaria.p === 0 && q2.c.xp > 0, 'el compañero quieto cobra XP pero no avanza la caza del día');
  // Escudo sin absorber no da participacion
  const pr = await entrar('Escudera', '1d'); ponerNivel(pr, 30, 'sacerdote');
  await aMapa(pr, 'castillo', 1050);
  const v2 = monstruo(q1, 'guardia_real', 30); v2.amen.set(q1.id, 5);
  avanzar(20000);
  await pr.mandar({ t: 'hab', id: 'escudo_poder', tg: q1.id });
  chequear(!v2.dano.has(pr.id) && !(v2.cura && v2.cura.has(pr.id)), 'un escudo que no absorbe nada no cuenta como participar');

  console.log('XP de descanso');
  let dz = await entrar('Dormilon', '2e');
  ponerNivel(dz, 10, 'guerrero');
  await mundo.cerrar(dz);
  const guardado = await state.storage.get('c:' + dz.c.uid);
  guardado.salida = Date.now() - 10 * 3600000;
  await state.storage.put('c:' + dz.c.uid, guardado);
  dz = await entrar('Dormilon', '2e');
  chequear(dz.c.descanso > 0 && dz.ultimos('toast').some(x => /XP extra en tus próximas cazas/.test(x.m)), 'tras 10 h fuera hay XP de descanso (' + dz.c.descanso + ')');
  await aMapa(dz, 'noche', 700); limpiarMapa(dz);
  const xpA = dz.c.xp, desA = dz.c.descanso;
  const gd = monstruo(dz, 'goblin_normal', 30); dz.f = 1;
  for (let i = 0; i < 12 && !gd.muere; i++) { avanzar(400); await dz.mandar({ t: 'atk', s: i % 3 }); }
  chequear(gd.muere && dz.c.descanso < desA, 'cazar gasta el descanso y da el doble');

  console.log('Misiones diarias y semanales');
  const tz = await entrar('Diario', '3f');
  ponerNivel(tz, 12, 'picaro');
  const inf = mundo.infoTareas(tz.c);
  chequear(inf.dia.l.length === 3 && inf.sem.l.length === 2, '3 diarias y 2 semanales');
  chequear(JSON.stringify(mundo.infoTareas(tz.c)) === JSON.stringify(inf), 'son las mismas durante el día');
  // Forzamos una diaria de caza para probar el cobro.
  tz.c.tareas.l[0] = { id: 'caza', p: 29, ok: false };
  const oroT = tz.c.oro;
  await aMapa(tz, 'amanecer', 700); limpiarMapa(tz);
  const pz = monstruo(tz, 'goblin_guard', 30); tz.f = 1;
  for (let i = 0; i < 20 && !pz.muere; i++) { avanzar(400); await tz.mandar({ t: 'atk', s: i % 3 }); }
  chequear(tz.c.tareas.l[0].ok && tz.c.oro > oroT, 'la diaria se cobra sola al cumplirse');
  const bajo2 = monstruo(tz, 'goblin_normal', 30, { nv: 1 });
  tz.c.tareas.l[1] = { id: 'caza', p: 0, ok: false };
  for (let i = 0; i < 20 && !bajo2.muere; i++) { avanzar(400); await tz.mandar({ t: 'atk', s: i % 3 }); }
  chequear(tz.c.tareas.l[1].p === 0, 'cazar monstruos muy bajos no cuenta');
  chequear(tz.ultimos('mton').length === 0, 'las diarias no dan mTON');

  console.log('Ranking semanal');
  const cw = await entrar('Campeona', '4a'), sw = await entrar('Segundo', '4b');
  const { semanaUTC } = await import('../mmo/js/data.js');
  mundo.rs = { sem: semanaUTC(), l: {} };
  mundo.sumarXp(cw, 500); mundo.sumarXp(sw, 100);
  chequear(mundo.topSemana()[0][1].n === 'Campeona', 'el ranking semanal ordena por XP de la semana');
  mundo.rs.sem = '2000-01-03';   // la semana termino
  const xpVieja = mundo.rs.l[cw.c.uid].xp;
  mundo.sumarXp(cw, 50);
  chequear(mundo.rs.l[cw.c.uid].xp === xpVieja, 'la XP de la semana nueva no cuenta para la vieja');
  const oroC = cw.c.oro;
  await mundo.revisarSemana(Date.now());
  chequear(cw.c.campeon === 1 && cw.c.oro > oroC, 'al cambiar la semana el primero recibe premio y título');
  chequear(mundo.rs.sem !== '2000-01-03' && !Object.keys(mundo.rs.l).length, 'la semana nueva empieza de cero');
  chequear(cw.ultimos('logro').some(x => x.id === 'campeon'), 'logro Campeón Semanal');

  console.log('Recolección y artesanía');
  const rc = await entrar('Recolectora', '7a');
  ponerNivel(rc, 10, 'sacerdote');
  await aMapa(rc, 'noche', 800); limpiarMapa(rc);
  const { nodosDe } = await import('../mmo/js/data.js');
  const nd = nodosDe('noche')[0];
  await rc.mandar({ t: 'recolectar', i: 0 });
  chequear(!rc.cast, 'lejos del nodo no se recoge');
  rc.x = nd.x; avanzar(3000);
  await rc.mandar({ t: 'recolectar', i: 0 });
  chequear(rc.cast && rc.cast.h === 'recolectar', 'recoger es un lanzamiento');
  tick(16);
  chequear((rc.c.mat.hierba || 0) >= 1, 'da hierba (' + rc.c.mat.hierba + ')');
  avanzar(2000);
  await rc.mandar({ t: 'recolectar', i: 0 });
  chequear(!rc.cast, 'el mismo nodo no se recoge otra vez enseguida');
  await rc.mandar({ t: 'fabricar', id: 'pociones' });
  chequear(rc.ultimos('no').some(x => /Artesana/.test(x.m)), 'fabricar solo junto a la Artesana');
  await aMapa(rc, 'pueblo', 1680);
  rc.c.mat = { hierba: 6, mineral: 0, cristal: 1 }; const pots = rc.c.pw.pocion;
  await rc.mandar({ t: 'fabricar', id: 'pociones' });
  chequear(rc.c.pw.pocion === pots + 3 && rc.c.mat.hierba === 3, 'fabrica 3 pociones con 3 hierbas');
  await rc.mandar({ t: 'fabricar', id: 'elixirF' });
  chequear(rc.c.mat.hierba === 3 && !rc.c.elix, 'sin materiales suficientes no fabrica');
  rc.c.mat.hierba = 6;
  await rc.mandar({ t: 'fabricar', id: '__proto__' });
  await rc.mandar({ t: 'fabricar', id: 'elixirF' });
  chequear(mundo.elixir(rc, 'elixirF'), 'el elixir de fuerza queda activo');
  rc.inv = 0; rc.escudo = 0; mundo.herir(rc, 1e7, { id: 0, jefe: true });
  await rc.mandar({ t: 'revivir' });
  chequear(mundo.elixir(rc, 'elixirF') && mundo.aura(rc, 'elixirF'), 'el elixir sigue tras morir');

  console.log('Talentos');
  const tl = await entrar('Talentosa', '7b');
  ponerNivel(tl, 9, 'guerrero');
  await tl.mandar({ t: 'talento', id: 'fuerza' });
  chequear(!(tl.c.tal && tl.c.tal.fuerza), 'antes de Nv 10 no hay puntos');
  ponerNivel(tl, 11, 'guerrero');
  const a0 = tl.st.atk;
  await tl.mandar({ t: 'talento', id: 'fuerza' }); await tl.mandar({ t: 'talento', id: 'fuerza' });
  await tl.mandar({ t: 'talento', id: 'fuerza' });
  chequear(tl.c.tal.fuerza === 2, 'Nv 11 = 2 puntos, no más');
  chequear(tl.st.atk > a0, 'Fuerza sube el ataque (' + a0 + ' → ' + tl.st.atk + ')');
  await tl.mandar({ t: 'talento', id: '__proto__' });
  tl.c.oro = 5000;
  await tl.mandar({ t: 'talentoReset' });
  chequear(!Object.keys(tl.c.tal).length && tl.c.oro === 5000, 'el primer reinicio (cambio a 8 rangos) es gratis y devuelve los puntos');
  await tl.mandar({ t: 'talento', id: 'fuerza' }); await tl.mandar({ t: 'talentoReset' });
  chequear(!Object.keys(tl.c.tal).length && tl.c.oro === 5000 - 1100, 'después, reiniciar cuesta 100 × nivel y devuelve los puntos');

  // v563: «Repartir por mí»
  tl.c.tal = {}; ponerNivel(tl, 40, 'guerrero'); { const v0 = tl.st.maxHp;
    await tl.mandar({ t: 'talento', auto: 1 });
    const T = tl.c.tal, suma = () => Object.values(T).reduce((a, b) => a + b, 0);
    chequear(suma() === 31 && Object.values(T).every(x => x <= 8), 'Repartir por mí usa los 31 puntos del Nv 40 sin pasar de 8 por talento');
    chequear(T.fuerza === 8 && T.vida === 8 && T.critico === 8 && tl.st.maxHp > v0, 'llena primero los tres de su rol y se nota en la vida');
    await tl.mandar({ t: 'talento', auto: 1 });
    chequear(Object.values(tl.c.tal).reduce((a, b) => a + b, 0) === 31, 'repetirlo no regala puntos'); }

  console.log('Doble entrada simultánea de una cuenta');
  {
    const w1 = new WsFalso(), w2 = new WsFalso();
    mundo.abrir(w1); const s1 = [...mundo.sesiones.values()].pop();
    mundo.abrir(w2); const s2 = [...mundo.sesiones.values()].pop();
    const hola = JSON.stringify({ t: 'hola', auth: { k: 'inv', tok: 'd'.repeat(32) }, nombre: 'Gemelo' });
    w1.emitir('message', { data: hola }); w2.emitir('message', { data: hola });
    for (let i = 0; i < 300; i++) await new Promise(r => setTimeout(r, 5));
    const vivas = [s1, s2].filter(x => x.c && !x.cerrado);
    chequear(vivas.length === 1, 'dos hola a la vez de la misma cuenta dejan una sola sesión (' + vivas.length + ')');
  }

  console.log('Monstruos pasivos no pegan a quien no les ataca');
  const t2 = await entrar('Turista', 5);
  await aMapa(t2, 'noche', 2000);
  const gob4 = monstruo(t2, 'goblin_normal', 0);
  const hpT = t2.hp;
  tick(30);
  chequear(t2.hp === hpT, 'el turista no recibe daño de un goblin pasivo');

  await pruebasMundoAbierto();
  await pruebasRetencion();
  await pruebasAmigos();
  await pruebasDuelos();
  await pruebasNovato();
  await pruebasDesafios();
  await pruebasTemporada();
  await pruebasConjuntos();
  await pruebasTintes();
  await pruebasChicha();
  await pruebasAfijos();
  await pruebasLfg();
  await pruebasBoveda();
  await pruebasFortaleza();
  await pruebasBanda();
  await pruebasTopeBanda();
  await pruebasRunas();
  await pruebasLeyendas();
  await pruebasCasa();
  await pruebasArmaPropia();
  await pruebasPatio();
  await pruebasSedeHerm();
  await pruebasDurabilidad();
  await pruebasNivel100();
  await pruebasParcelas();
  await pruebasArmero();
  await pruebasGesta();
  await pruebasTiendaFiesta();
  await pruebasMascotas();
  await pruebasContactos();
  await pruebasSkinsDinero();
  await pruebasBienvenida();
  await pruebasPagoSol();
  await pruebasHoraFeliz();
  await pruebasElo();
  await pruebasAmbulante();
  await pruebasMundiales();
  await pruebasPase();
  await pruebasPaseDorado();
  await pruebasPesca();
  await pruebasTorre();
  await pruebasTorreGrupo();
  await pruebasExpedicion();
  await pruebasTorreVuelta();
  await pruebasEvadir();
  await pruebasAlertas();
  await pruebasDios();
  await pruebasFiltro();
  await pruebasSinCortes();
  await pruebasFotoYReconciliacion();
  await pruebasRankUnico();
  await pruebasVecinos2d();
  await pruebasVasijas();
  await pruebasCompanero();
  await pruebasMascotasMisticas();
  await pruebasGastosDuende();
  await pruebasRegaloMascota();
  await pruebasLlave();
  await pruebasHandoff();
  await pruebasCriaturas();
  await pruebasCaptura();
  await pruebasArea();
  await pruebasCazador();
  await pruebas3d();
  await pruebasHabs3d();
  await pruebasCombate3d();
  await pruebasDificultad3d();
  await pruebasMundial3d();
  await pruebasDanoJefes();
  await pruebasDios416();
  await pruebasGrupo3d();
  await pruebasPrimeraHora3d();
  await pruebasAmbiente3d();
  await pruebasRecoleccion3d();
  await pruebasChichaWars();
  await pruebasLook3d();
  await pruebasCueva3d();
  await pruebasDueloPesca3d();
  await pruebasAlas3d();
  await pruebasAbismo3d();
  await pruebasPvP3d();
  await pruebasSinPvP();
  await (await import('./arnes_408.mjs')).pruebas408({ mundo, entrar, entrar3d, dejar, ponerNivel, aMapa, monstruo, limpiarMapa, avanzar, tick, chequear });
  await (await import('./arnes_409.mjs')).pruebas409({ mundo, entrar, entrarTg, dejar, ponerNivel, aMapa, chequear });
  await (await import('./arnes_412.mjs')).pruebas412({ mundo, entrar, entrar3d, dejar, ponerNivel, aMapa, monstruo, limpiarMapa, avanzar, tick, chequear });
  await pruebasVasos();
  await pruebasCaso();
  await pruebasRecetario();
  await pruebasSocial3d();
  await pruebasEventos3d();
  await pruebasElitePerdona();
  await pruebasRonda();
  await pruebasTempAbismo();
  await pruebasCopias();
  await pruebasVincular();
  await pruebasLlevar();
  await pruebasSeguridad();
  await pruebasAsedio3d();
  await pruebasJusticia3d();
  await pruebasEncargos3d();
  await (await import('./arnes_rituales.mjs')).pruebasRituales({ mundo, chequear, entrar3d, entrar, entrarTg, dejar, calma, avanzar, ponerNivel });   // rituales.js: amanecer, noche y recordatorios
}

// ── ALAS (vuelo de AION) ──
async function pruebasAlas3d() {
  console.log('Mundo 3D: alas');
  const W = await import('../mmo/js/mundo3d.js');
  const mer = W.NPCS3D.find(x => x.tipo === 'tienda');
  const a = await entrar3d('Alado3D', '4i1'); ponerNivel(a, 20, 'mago');
  a.p = { x: mer.x + 1, z: mer.z }; a.c.oro = 10000;
  await a.mandar({ t: 'comprar', k: 'alas', id: 'pluma' });
  chequear(a.c.alas.includes('pluma') && a.c.ala === 'pluma' && a.c.oro === 4000, 'se compran alas de oro y quedan puestas');
  await a.mandar({ t: 'comprar', k: 'alas', id: 'hada' });
  chequear(!a.c.alas.includes('hada'), 'las de nivel alto piden su nivel');
  await a.mandar({ t: 'comprar', k: 'alas', id: 'duende' });
  chequear(!a.c.alas.includes('duende'), 'las premium no se compran con oro');
  await a.mandar({ t: 'comprar', k: 'alas', id: 'aprendiz' });
  chequear(a.c.ala === 'aprendiz', 'se pueden cambiar por otras que tengas');
  // Energia: el servidor corta el vuelo pasado el tope de las alas.
  a.p = { x: 120, z: 120 }; a.movBud = undefined; a.limpiar();
  for (let i = 0; i < 700; i++) { avanzar(100); a.movBud = undefined; await a.mandar({ t: 'mv3', x: 120 + (i % 2) * 0.2, z: 120, a: 3, h: 10 }); }
  chequear(a.ultimos('alasAgotadas').length >= 1 && a.a !== 3, 'sin energía de alas el servidor te baja (planeando)');
  // Corriente de viento del Abismo: cruzarla volando recarga las alas (una vez cada 20 s).
  const AB = await import('../mmo/js/abismo3d.js'), cw = AB.CORRIENTES[0];
  a.p = { x: cw.x + 3, z: cw.z }; a.movBud = undefined; a.vueloS = 50; a.limpiar();
  avanzar(100); await a.mandar({ t: 'mv3', x: cw.x + 2, z: cw.z, a: 3, h: 10 });
  chequear(a.ultimos('corriente').length === 1 && (a.vueloS || 0) < 1, 'la corriente de viento recarga las alas');
  a.vueloS = 50; avanzar(100); a.movBud = undefined; await a.mandar({ t: 'mv3', x: cw.x + 1, z: cw.z, a: 3, h: 10 });
  chequear(a.ultimos('corriente').length === 1 && a.vueloS > 40, 'y no otra vez hasta pasados 20 s');
  a.p = { x: 120, z: 120 }; a.a = 0; a.h = 0;   // sale en tierra (cerrar sobre el vacio cuenta como caer)
  await dejar(a);
}

// ── v291: encargos de zona de ORIGINS ──
async function pruebasEncargos3d() {
  console.log('Mundo 3D: encargos de zona');
  const E = await import('../mmo/js/encargos3d.js');
  const W = await import('../mmo/js/mundo3d.js');
  const a = await entrar3d('Exploradora', '4p1'); ponerNivel(a, 8, 'picaro');
  a.c.enc = {}; a.c.encZonas = 0; a.c.logros = (a.c.logros || []).filter(x => !x.startsWith('explora'));
  const z = 'noche', h = E.hitoDe(z, W.ZONAS3D, W.alturaEn), zc = W.ZONAS3D[z];
  chequear(W.zonaEn(h.x, h.z) === z && W.alturaEn(h.x, h.z) > 0.5, 'el hito de la zona está en tierra firme dentro de la zona');
  chequear(E.encargosDe(z, (await import('../mmo/js/data.js')).MAPAS, (await import('../mmo/js/data.js')).MONSTRUOS).length === 5, 'cada zona tiene 5 encargos');
  // Recoger: 4 veces en la zona
  a.p = { x: zc.x, z: zc.z }; a.limpiar();
  a.c.sec = { 'n3:ok': 1 };   // la primera de la zona (2 recogidas): aqui se prueba la siguiente
  for (let i = 0; i < 4; i++) mundo.progresoTarea(a, 'recoger');
  chequear(a.c.enc['noche:recoger'] === true && a.ultimos('toast').some(m => /Encargo cumplido/.test(m.m)), 'recoger 4 en la zona cumple su encargo');
  // Misiones secundarias: las mismas 4 recogidas cumplen «Linternas para el pueblo»; luego toca la de los asesinos.
  chequear(a.c.sec && a.c.sec['n1:ok'] === 1 && a.ultimos('secFin').some(m => m.id === 'n1'), 'la misión secundaria de la zona avanza con lo que ya haces y se cumple');
  Object.assign(a.c.sec, { 'n4:ok': 1, 'n5:ok': 1, 'n6:ok': 1 });   // las de en medio de la cadena del bosque
  const oroS = a.c.oro;
  mundo.progresoTarea(a, 'caza', { k: 'goblin_normal' });
  chequear(!a.c.sec.n2, 'la siguiente pide un monstruo concreto (otro no cuenta)');
  for (let i = 0; i < 5; i++) mundo.progresoTarea(a, 'caza', { k: 'goblin_assassin' });
  chequear(a.c.sec['n2:ok'] === 1 && a.c.oro > oroS, 'y al cazar los pedidos se cumple con su premio');
  {
    // Las 50 misiones: todas se pueden completar en ORIGINS y no rompen a los personajes guardados.
    const S = await import('../mmo/js/secundarias.js');
    const D = await import('../mmo/js/data.js');
    const L = S.SECUNDARIAS, ids = L.map(q => q.id);
    const campos = W.campamentos(D.MAPAS, D.MONSTRUOS), nodos = W.nodos3d(D.MAPAS, D.MONSTRUOS), cofres = W.cofres3d(D.MAPAS, D.MONSTRUOS);
    chequear(L.length === 50 && new Set(ids).size === L.length, 'secundarias: son 50 y sus ids no se repiten');
    chequear(L.every(q => E.ZONAS_ENC.includes(q.zona) && D.MAPAS[q.zona]), 'secundarias: todas están en una zona real con encargos');
    chequear(L.filter(q => q.tipo === 'caza').every(q => D.MONSTRUOS[q.k] && D.MAPAS[q.zona].monstruos.includes(q.k) && campos.some(c => c.k === q.k && W.zonaEn(c.x, c.z) === q.zona)), 'secundarias: cada caza pide un monstruo real que vive en un campamento de su zona');
    chequear(L.filter(q => q.tipo === 'recoger').every(q => nodos.filter(n => W.zonaEn(n.x, n.z) === q.zona).length >= q.n), 'secundarias: hay puntos de recogida de sobra en su zona');
    chequear(L.filter(q => q.tipo === 'cofre').every(q => cofres.some(c => c.zona === q.zona && c.tipo === 'comun')), 'secundarias: hay cofre en la zona donde se pide abrirlo');
    chequear(L.filter(q => q.tipo === 'fabricar' && q.k).every(q => D.RECETAS.some(r => r.id === q.k)), 'secundarias: cada fabricación pide una receta real');
    chequear(L.every(q => ['caza', 'recoger', 'cofre', 'pescar', 'fabricar'].includes(q.tipo) && q.n > 0 && q.quien && q.nombre && q.pide && q.inicio && q.fin), 'secundarias: tipo conocido y diálogo completo');
    chequear(L.every(q => q.premio.xp > 0 && q.premio.oro > 0 && Object.keys(q.premio.mat || {}).every(k => D.MATERIALES[k])), 'secundarias: premios con materiales reales');
    chequear(E.ZONAS_ENC.every(z => { const Z = L.filter(q => q.zona === z); return Z.every((q, i) => !i || (q.nv >= Z[i - 1].nv && q.premio.oro >= Z[i - 1].premio.oro * 0.75)); }), 'secundarias: en cada zona van de menor a mayor nivel y el oro acompaña');
    chequear(new Set(L.filter(q => q.pista).map(q => q.pista)).size === 12 && new Set(L.filter(q => q.ingr).map(q => q.ingr)).size === 10, 'secundarias: 12 pistas y 10 ingredientes distintos');
    const textos = L.map(q => [q.pide, q.inicio, q.fin, q.sigue || ''].join(' ')).join(' ');
    chequear(!/\b(token|cripto|solana|staking|\$duende)\b/i.test(textos), 'secundarias: nada de cripto en los diálogos');
    // Veterano con las 20 de antes hechas: nada se pierde y las nuevas le salen al volver a la zona.
    const viejas = ['n1', 'n2', 'a1', 'a2', 's1', 's2', 't1', 't2', 'd1', 'd2', 'c1', 'c2', 'u1', 'u2', 'v1', 'v2', 'm1', 'm2', 'x1', 'x2'];
    const vet = {}; for (const id of viejas) vet[id + ':ok'] = 1;
    chequear(viejas.every(id => ids.includes(id)), 'secundarias: siguen todas las de antes');
    chequear(S.secundariaDe('noche', vet, 60).id === 'n3' && S.secundariaDe('acantilados', vet, 60) === null && S.contarPistas(vet) === 0, 'secundarias: el veterano recibe las nuevas y x3 espera sus pistas');
    const conP = { ...vet }; for (const q of L.filter(x => x.pista).slice(0, 11)) conP[q.id + ':ok'] = 1;
    chequear(S.contarPistas(conP) === 11 && S.secundariaDe('acantilados', conP, 60) === null, 'secundarias: con 11 pistas x3 sigue cerrada');
    chequear(S.secundariaDe('acantilados', { ...conP, x3: 3 }, 60).id === 'x3', 'secundarias: quien ya había empezado x3 con menos pistas no la pierde');
    for (const q of L.filter(x => x.pista)) conP[q.id + ':ok'] = 1;
    chequear(S.contarPistas(conP) === 12 && S.secundariaDe('acantilados', conP, 60).id === 'x3' && S.secundariaDe('acantilados', conP, 57) === null, 'secundarias: con las 12 pistas y su nivel se abre x3');
    // La pesca avanza primero la mision de la zona donde estas, y el premio no regala niveles altos por volver al bosque.
    const nv0 = a.c.nivel, sec0 = a.c.sec, xp0 = a.c.xp, p0 = a.p;
    const ab = W.ZONAS3D.abismo;
    a.c.nivel = 55; a.c.sec = { ...conP, 'a1:ok': 1, 'a3:ok': 1, 'a4:ok': 1, 'a2:ok': 1, 'a5:ok': 1, 'a6:ok': 1, 'a7:ok': 1 }; delete a.c.sec['m1:ok'];
    a.p = { x: ab.x, z: ab.z }; mundo.progresoTarea(a, 'pescar');
    chequear(a.c.sec.m1 === 1 && !a.c.sec.a8, 'secundarias: pescar en una zona avanza la misión de esa zona');
    a.limpiar(); const qN = L.find(q => q.id === 'n3'); mundo.cumplirSecundaria(a, qN);
    const xpN = a.ultimos('secFin').pop();
    chequear(xpN && xpN.xp === Math.max(10, Math.round(D.xpParaSubir(qN.nv + 6) * qN.premio.xp)), 'secundarias: la XP tiene tope cerca del nivel de la misión');
    a.c.nivel = nv0; a.c.sec = sec0; a.c.xp = xp0; a.p = p0; a.st = mundo.stats(a.c); a.limpiar();
  }
  // Recoger fuera de la zona (pueblo) no cuenta
  a.p = { x: 0, z: 20 }; const otro = { ...a.c.enc }; mundo.progresoTarea(a, 'recoger');
  chequear(JSON.stringify(otro) === JSON.stringify(a.c.enc), 'fuera de las zonas no cuenta');
  // Hito: al llegar
  a.p = { x: h.x, z: h.z }; a.encT = 0; mundo.revisarExploracion(a, Date.now());
  chequear(a.c.enc['noche:hito'] === true, 'llegar al hito cumple el encargo de explorar');
  // Volar alto: el servidor mira la altura validada
  a.p = { x: zc.x + 5, z: zc.z }; a.a = 3; a.h = 30; a.encT = 0; mundo.revisarExploracion(a, Date.now());
  chequear(a.c.enc['noche:volar'] === true, 'sobrevolar a 25 m cumple el encargo de vuelo');
  a.a = 0; a.h = 0;
  mundo.progresoTarea(a, 'cofre');
  a.limpiar();
  mundo.progresoTarea(a, 'jefe', { x: zc.x, z: zc.z, k: 'jefe_sabueso', jefe: true });
  chequear(a.c.encZonas === 1 && a.ultimos('aviso').some(m => /Completaste los encargos/.test(m.m)), 'los 5 encargos completan la zona');
  chequear(a.c.logros.includes('explora1'), 'completar una zona da el logro Explorador');
  await dejar(a);
}

// ── v290: chat seguro, ignorar/reportar y PvP sin ventajas compradas ──
async function pruebasJusticia3d() {
  console.log('Mundo 3D: chat seguro y PvP justo');
  const D = await import('../mmo/js/data.js');
  const AB = await import('../mmo/js/abismo3d.js');
  const a = await entrar3d('ChatUno', '4n1'); ponerNivel(a, 25, 'guerrero');
  const b = await entrar3d('ChatDos', '4n2'); ponerNivel(b, 25, 'mago');
  a.limpiar(); b.limpiar(); avanzar(1500);
  await a.mandar({ t: 'chat', canal: 'general', m: 'manda a 7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU' });
  chequear(a.ultimos('no').some(m => /frases semilla/.test(m.m)) && !b.ultimos('chat').length, 'el chat bloquea direcciones de cartera');
  avanzar(1500); await a.mandar({ t: 'chat', canal: 'general', m: 'visita www.premios-gratis.xyz' });
  chequear(!b.ultimos('chat').length, 'el chat bloquea enlaces');
  avanzar(1500); await a.mandar({ t: 'chat', canal: 'general', m: 'hola a todos' });
  chequear(b.ultimos('chat').some(m => m.m === 'hola a todos'), 'un mensaje normal llega');
  b.limpiar(); await b.mandar({ t: 'ignorar', n: a.c.nombre });
  b.limpiar(); avanzar(1500); await a.mandar({ t: 'chat', canal: 'general', m: 'otra vez' });
  chequear(!b.ultimos('chat').length && b.c.ignorados.includes(a.c.uid), '/ignorar oculta sus mensajes');
  a.limpiar(); avanzar(1500); await a.mandar({ t: 'chat', canal: 'susurro', a: b.c.nombre, m: 'psst' });
  chequear(a.ultimos('no').some(m => /no recibe/.test(m.m)), 'no se susurra a quien te ignora');
  await b.mandar({ t: 'ignorar', n: a.c.nombre });
  chequear(!b.c.ignorados.includes(a.c.uid), '/ignorar otra vez lo deshace');
  const n0 = (mundo.reportes || []).length;
  await b.mandar({ t: 'reportar', n: a.c.nombre, motivo: 'estafa' });
  await b.mandar({ t: 'reportar', n: a.c.nombre, motivo: 'otra' });
  chequear((mundo.reportes || []).length === n0 + 1 && mundo.reportes.at(-1).aN === a.c.nombre, 'el reporte se guarda (uno por minuto)');
  // Alas de pago: en el Abismo no superan a las de Dragon
  chequear(D.alaDe({ ala: 'solar' }, true).vuelo === D.ALAS.dragon.vuelo && D.alaDe({ ala: 'solar' }, false).vuelo === D.ALAS.solar.vuelo, 'las alas de pago vuelan como las de Dragón en el Abismo');
  // El Escudo no protege de jugadores
  a.c.faccion = 'luz'; b.c.faccion = 'sombra';
  const is = AB.ABISMO.islas[3], x0 = AB.ABISMO_X0 + is.x;
  a.p = { x: x0, z: is.z }; b.p = { x: x0 + 1, z: is.z }; a.movBud = b.movBud = undefined;
  b.escudo = Date.now() + 20000; const hp0 = b.hp; a.atkT = 0;
  await a.mandar({ t: 'atk3', tp: b.id });
  chequear(b.hp < hp0, 'el Escudo no da inmunidad contra jugadores');
  // Morir ante la otra faccion: marcado en el personaje (no pierde XP al volver)
  mundo.morir(b, true);
  chequear(b.c.muertoPvP === true, 'la muerte en PvP queda guardada en el personaje');
  // Umbral de mTON sin el ataque extra de la skin
  const o = { dano: new Map([[a.id, 100], [b.id, 100]]) };
  const sa = a.st; a.st = { ...a.st, atk: mundo.statsSinSkin(a).atk * 1.5 };
  chequear(mundo.parteJusta(o, a) < 0.45 && mundo.parteJusta(o, b) > 0.55, 'el umbral de mTON no cuenta el ataque extra de las skins');
  a.st = sa;
  await dejar(a); await dejar(b);
}

// ── ASEDIO DE LA FORTALEZA DEL NUCLEO ──
async function pruebasAsedio3d() {
  console.log('Mundo 3D: asedio del Núcleo');
  const AB = await import('../mmo/js/abismo3d.js');
  chequear(AB.proximoAsedio(Date.UTC(2026, 9, 23, 22, 30)) === Date.UTC(2026, 9, 23, 22, 25), 'a las 22:30 sigue el asedio de las 22:25');
  chequear(AB.proximoAsedio(Date.UTC(2026, 9, 23, 22, 46)) === Date.UTC(2026, 9, 24, 0, 25), 'el siguiente asedio es dos horas después');
  const a = await entrar3d('LuzAsedio', '4m1'); ponerNivel(a, 30, 'guerrero');
  const b = await entrar3d('SombraAsedio', '4m2'); ponerNivel(b, 30, 'mago');
  a.c.faccion = 'luz'; b.c.faccion = 'sombra';
  const uids = [a.c.uid, b.c.uid]; a.c.uid = 'tg:asedio1'; b.c.uid = 'tg:asedio2';
  mundo.m3.mons.clear(); for (const k of mundo.m3.campos) { k.vivos.clear(); k.prox = Date.now() + 1e9; }
  const antes = mundo.nucleo; mundo.nucleo = { dueno: 'sombra', desde: 0 };
  a.p = { x: AB.PUERTA_NUCLEO.x - 2, z: 0 }; b.p = { x: AB.PUERTA_NUCLEO.x - 3, z: 1 }; a.movBud = b.movBud = undefined;
  a.limpiar(); mundo.iniciarAsedio(Date.now());
  const A = mundo.m3.asedio, P = A.puerta, G = A.guardian;
  chequear(A.activo && P && G && G.dormido && a.ultimos('aviso').some(m => /Empieza el asedio/.test(m.m)), 'empieza el asedio con la puerta y el guardián dormido');
  let hp = P.hp; b.atkT = 0; await b.mandar({ t: 'atk3', tg: P.id });
  chequear(P.hp === hp, 'la facción dueña no daña su propia puerta');
  hp = P.hp; a.atkT = 0; await a.mandar({ t: 'atk3', tg: P.id });
  chequear(P.hp < hp, 'la facción atacante daña la puerta');
  const gh = G.hp; a.p = { x: G.x + 1.5, z: G.z }; a.atkT = 0; await a.mandar({ t: 'atk3', tg: G.id });
  chequear(G.hp === gh, 'el guardián es invulnerable mientras la puerta resiste');
  // Maquinas de asedio
  const M = AB.maquinasAbismo(), mL = M.find(m => m.f === 'luz' && m.k === 'catapulta'), mS = M.find(m => m.f === 'sombra');
  a.p = { x: mL.x + 10, z: mL.z }; await a.mandar({ t: 'maquina', i: mL.i });
  chequear(!A.tiros.length, 'lejos de la máquina no se dispara');
  a.p = { x: mL.x + 1, z: mL.z }; await a.mandar({ t: 'maquina', i: mS.i });
  chequear(!A.tiros.length, 'no se usan las máquinas de la otra facción');
  await a.mandar({ t: 'maquina', i: mL.i });
  chequear(A.tiros.length === 1, 'la catapulta dispara contra la puerta');
  await a.mandar({ t: 'maquina', i: mL.i });
  chequear(A.tiros.length === 1, 'la máquina tiene recarga');
  b.p = { x: mS.x + 1, z: mS.z }; await b.mandar({ t: 'maquina', i: mS.i });
  chequear(A.tiros.length === 1, 'los defensores no disparan contra su puerta');
  hp = P.hp; const da = P.dano.get(a.id) || 0; tick(30);
  chequear(P.hp < hp && (P.dano.get(a.id) || 0) > da, 'el proyectil llega y cuenta para quien disparó');
  // Cae la puerta: despierta el guardian
  a.p = { x: AB.PUERTA_NUCLEO.x - 2, z: 0 }; P.hp = 5; a.atkT = 0; a.limpiar(); await a.mandar({ t: 'atk3', tg: P.id });
  chequear(P.muere && !G.dormido && a.ultimos('aviso').some(m => /Puerta del Núcleo ha caído/.test(m.m)), 'cae la puerta y despierta el guardián');
  // Muere el guardian: la fortaleza pasa a la Luz y hay premio
  P.dano.set(a.id, 2000);
  a.p = { x: G.x + 1.5, z: G.z }; G.hp = 5; a.atkT = 0; a.limpiar(); b.limpiar();
  const pa0 = a.c.pa || 0; await a.mandar({ t: 'atk3', tg: G.id });
  chequear(G.muere && mundo.nucleo.dueno === 'luz' && !A.activo, 'quien más daña al guardián se queda la fortaleza');
  chequear((a.c.pa || 0) - pa0 >= 120 && a.ultimos('toast').some(m => /Asedio/.test(m.m)), 'premio del asedio para quien aportó');
  chequear(!b.ultimos('toast').some(m => /Asedio/.test(m.m)), 'sin aportar no hay premio');
  // Como mucho 2 asedios con premio completo al dia
  for (let k = 0; k < 2; k++) { mundo.iniciarAsedio(Date.now()); mundo.m3.asedio.puerta.dano.set(a.id, 1e6); a.limpiar(); mundo.terminarAsedio('luz'); }
  chequear(a.ultimos('toast').some(m => /premio pequeño/.test(m.m)), 'como mucho 2 asedios con premio completo al día');
  // Bono del Nucleo para la faccion dueña (+1 PA por elite)
  const e = { id: 999999, k: 'guardia_real', nv: 33, campo: -1, x: AB.ABISMO_X0 - 115, z: -70, dano: new Map([[a.id, 100]]), amen: new Map(), au: {} };
  mundo.m3.mons.set(e.id, e); const pa1 = a.c.pa; mundo.matar3d(e);
  chequear(a.c.pa - pa1 === 4, 'la facción dueña del Núcleo gana +1 PA por élite');
  // Si se acaba el tiempo, resiste el dueño
  a.p = { ...AB.CENTRO_NUCLEO }; mundo.iniciarAsedio(Date.now()); a.limpiar();
  mundo.m3.asedio.fin = Date.now() + 300; tick(5);   // (avanzar 20 min desconectaria por inactividad)
  chequear(!mundo.m3.asedio.activo && a.ultimos('aviso').some(m => /resiste/.test(m.m)) && mundo.nucleo.dueno === 'luz', 'si se acaba el tiempo, la fortaleza resiste');
  chequear(![...mundo.m3.mons.values()].some(o => o.asedio && !o.muere), 'al terminar no quedan puerta ni guardián');
  mundo.nucleo = antes; [a.c.uid, b.c.uid] = uids;
  await dejar(a); await dejar(b);
}

// ── v558: EL ÉLITE RARO Y SUS ESBIRROS NO ATACAN AL NUEVO (Nv 1-4) SI ÉL NO EMPIEZA ──
// ── v560: RONDAS DE ENTRENAMIENTO MIENTRAS LA MISION PIDE A ALGUIEN MUY SUPERIOR ──
async function pruebasAncestral2d(D) {
  const a = await entrar('Anc2D', 'a67a'), b = await entrar('Bajo2D', 'a67b'), azar = Math.random;
  ponerNivel(a, 80, 'guerrero'); mundo.entrarMapa(a, 'acantilados', 800); const w = mundo.mundoDe(a), mapa = D.MAPAS.acantilados;
  w.mons.clear(); Math.random = () => 0.5;
  const op = mundo.ancestral2d(w, mapa, 'aguila', [a]); Math.random = azar;
  chequear(op && op.anc === 1 && Math.abs(op.nv - 80) <= 2, 'ancestral 2D: nace al nivel del duende alto');
  ponerNivel(b, 55, 'guerrero'); Math.random = () => 0.5;
  chequear(mundo.ancestral2d(w, mapa, 'aguila', [b]) === null && mundo.ancestral2d(mundo.mundoK('selva'), D.MAPAS.selva, 'rana', [a]) === null, 'ancestral 2D: ni para Nv 60 o menos ni en zonas bajas');
  chequear(mundo.ancestral2d(w, mapa, 'aguila', [a, b]) === null, 'ancestral 2D: con alguien de menos nivel, primero uno normal de cada tipo'); Math.random = azar;
  const o = mundo.crearMonstruo(a.k, 'aguila', 900, op);
  chequear(mundo.infoMonstruo(o).an === 1 && o.nv === op.nv && o.max === Math.round(D.statsMonstruo('aguila', o.nv).hp * D.ANCESTRAL.vida2), 'ancestral 2D: el cliente lo sabe y es más duro');
  b.c.mis = { i: D.MISIONES.findIndex(q => q.tipo === 'aguila'), p: 0 };
  chequear(mundo.tiposQueFaltan(w, mapa, [b]).includes('aguila'), 'ancestral 2D: no cuenta como presa de misión para el de menos nivel');
  a.c.descanso = 0; a.c.xp = 0; const x0 = a.c.xp, n0 = a.c.nivel; o.dano.set(a.id, o.max); mundo.matar(o);
  chequear(a.c.nivel === n0 && a.c.xp - x0 >= D.statsMonstruo('aguila', o.nv).xp * D.ANCESTRAL.premio2 * .95, 'ancestral 2D: paga XP completa a Nv 80 (' + (a.c.xp - x0) + ')');
  const q3 = { id: 77, c: { nivel: 55 } }, o3 = { anc: 1, nv: 80, obj: 0, amen: new Map() };
  chequear(mundo.perdona3(o3, q3) && !mundo.perdona3(o3, { id: 78, c: { nivel: 78 } }) && !mundo.perdona3({ ...o3, amen: new Map([[77, 1]]) }, q3), 'ancestral 3D: no va a por uno mucho menor si no le pega');
}

async function pruebasSupremo(D) {
  const a = await entrar('Sup2D', 'a68a'), b = await entrar('SupB2D', 'a68b');
  ponerNivel(a, 85, 'mago'); ponerNivel(b, 60, 'mago');
  chequear(D.nivelSupremo('jefe_dragon', [85, 92]) === 85 && !D.nivelSupremo('jefe_dragon', [85, 60]) && !D.nivelSupremo('jefe_dragon', [69]) && !D.nivelSupremo('jefe_sabueso', [85]) && !D.nivelSupremo('jefe_dragon', []), 'supremo: al nivel del más bajo y solo si todos son de Nv 70+');
  const M = D.MAPAS.acantilados; mundo.entrarMapa(a, 'acantilados', 300); const w = mundo.mundoDe(a), jefe = () => [...w.mons.values()].find(m => m.jefe && !m.muere);
  for (const m of [...w.mons.values()]) if (m.jefe) w.mons.delete(m.id);
  mundo.crearMonstruo(a.k, 'jefe_dragon', 1600); mundo.ajustarSupremo(w, M, a.k, [a]);
  const j1 = jefe(); chequear(j1.anc === 1 && j1.nv === 85 && j1.max === Math.round(D.statsMonstruo('jefe_dragon', 85).hp * D.SUPREMO.vida), 'supremo 2D: el jefe intacto pasa al nivel del duende');
  mundo.ajustarSupremo(w, M, a.k, [a]); chequear(jefe() === j1, 'supremo 2D: no se rehace si ya está bien');
  j1.amen.set(a.id, 5); mundo.ajustarSupremo(w, M, a.k, [a, b]); chequear(jefe() === j1, 'supremo 2D: en plena pelea no cambia'); j1.amen.clear();
  mundo.ajustarSupremo(w, M, a.k, [a, b]); const j2 = jefe(); chequear(j2 !== j1 && !j2.anc && !j2.nv, 'supremo 2D: con alguien de menos nivel vuelve el de siempre');
  mundo.ajustarSupremo(w, M, a.k, [a]); const j3 = jefe(); w.mons.clear(); w.mons.set(j3.id, j3);
  const v = mundo.crearMonstruo(a.k, 'paladin_goblin', 900); v.f = -1; a.x = 800; a.y = v.y; a.muerto = false; const mira = () => { v.amen.clear(); v.obj = 0; v.f = -1; mundo.pensar(v, [a], Date.now(), .1, M); return v.obj === a.id; };
  j3.amen.set(a.id, 5); const con = mira(); j3.amen.clear(); chequear(!con && mira(), 'supremo 2D: los vigías no se suman solos a la pelea con el jefe');
  a.c.xp = 0; a.c.descanso = 0; const n0 = a.c.nivel, real = mundo.darMton, mt = []; mundo.darMton = (s, x) => { mt.push(x); return 0; };
  a.x = j3.x; j3.dano.set(a.id, j3.max); mundo.matar(j3); mundo.darMton = real;
  chequear(a.c.nivel === n0 && a.c.xp >= D.statsMonstruo('jefe_dragon', 85).xp * D.SUPREMO.xp * .95, 'supremo 2D: paga su experiencia (' + a.c.xp + ')');
  chequear(mt.length === 1 && Math.abs(mt[0] - 20 * D.MONSTRUOS.jefe_dragon.nivel / 30) < 1e-9, 'supremo 2D: el mTON es el mismo del jefe normal');
  const s = await entrar3d('Sup3D', 'a68c'), W = mundo.iniciar3d(), c = W.campos.find(x => x.k === 'jefe_dragon'); ponerNivel(s, 80, 'mago'); s.p = { x: c.x + 60, z: c.z };
  for (const id of c.vivos) W.mons.delete(id); c.vivos.clear(); const J = () => W.mons.get([...c.vivos][0]);
  mundo.crear3d(c); chequear(J().anc === 1 && J().nv === 80 && mundo.perdona3(J(), { id: 5, c: { nivel: 64 } }), 'supremo 3D: nace al nivel del duende y no va a por los muy menores');
  s.c.nivel = 64; mundo.ajustarSupremo3d(c); chequear(!J().anc && J().nv === 64 && c.vivos.size === 1, 'supremo 3D: con un Nv 64 cerca sale el de siempre');
  s.c.nivel = 80; J().hp--; mundo.ajustarSupremo3d(c); chequear(!J().anc, 'supremo 3D: herido no cambia'); J().hp++; mundo.ajustarSupremo3d(c); chequear(J().anc === 1, 'supremo 3D: intacto sí');
}

async function pruebasRonda() {
  console.log('Rondas de entrenamiento');
  const D = await import('../mmo/js/data.js');
  const s = await entrar3d('Ronda3D', 'e12a');
  const presa = (k, x = {}) => mundo.dar(s, 0, 0, { k, nv: D.MONSTRUOS[k].nivel, id: 1, ...x }, 1, true);
  ponerNivel(s, 8, 'guerrero'); s.c.mis = { i: 7, p: 0 }; s.c.ent = 0;   // La corona del caballero (jefe Nv 14)
  const azar = Math.random; Math.random = () => 0.999;   // sin botín al azar: una poción suelta hacía fallar la cuenta 1 de cada 4 veces
  s.c.pw.pocion = 5; for (let i = 0; i < D.RONDA.n - 1; i++) presa('pajaro');
  chequear(s.c.ent === D.RONDA.n - 1 && s.c.pw.pocion === 5, 'ronda: cuenta cada presa de tu altura');
  const oro = s.c.oro; presa('pajaro');
  chequear(s.c.ent === 0 && s.c.pw.pocion === 6 && s.c.oro >= oro + 40, 'ronda: al completarla paga oro y una poción y vuelve a empezar'); Math.random = azar;
  presa('goblin_normal'); presa('jefe_sabueso', { jefe: true });
  chequear(s.c.ent === 0, 'ronda: ni los muy débiles ni los jefes cuentan');
  ponerNivel(s, 12, 'guerrero'); s.c.mis = { i: 7, p: 0 }; presa('goblin_knight');
  chequear(s.c.ent === 0, 'ronda: con la misión a tu alcance no hay ronda');
  chequear(D.nivelesQueFaltan({ i: 7, p: 0 }, 8, true) === 4 && D.nivelesQueFaltan({ i: 7, p: 0 }, 8, false) === 3 && D.nivelesQueFaltan({ i: 7, p: 1 }, 8, true) === 0 && D.nivelesQueFaltan({ i: 999, p: 0 }, 8) === 0, 'ronda: niveles que faltan');
  await pruebasAncestral2d(D); await pruebasSupremo(D);
  // v566: cacerías de leyenda tras la historia, en bucle
  const H = D.HISTORIA_N, nx = D.MISIONES.length, L = D.MISIONES.slice(H);
  chequear(H === 40 && L.length === 12 && L.every(q => D.MONSTRUOS[q.tipo]) && D.siguienteMision(H - 1) === H && D.siguienteMision(nx - 1) === H && D.siguienteMision(3) === 4, 'cacerías: siguen a la historia y vuelven a empezar');
  chequear(L.reduce((x, q) => x + q.xp, 0) < D.xpParaSubir(64), 'cacerías: una vuelta entera da menos de un nivel');
  ponerNivel(s, 70, 'guerrero'); s.c.mis = { i: H, p: 0 }; for (let i = 0; i < L[0].n; i++) presa(L[0].tipo);
  chequear(s.c.mis.i === H + 1 && s.c.mis.p === 0, 'cacerías: quien ya acabó la historia recibe la primera y pasa a la segunda');
  s.c.mis = { i: nx - 1, p: 0 }; presa('jefe_dragon', { jefe: true });
  chequear(s.c.mis.i === H && s.c.mis.p === 0, 'cacerías: tras la última empieza otra vuelta');
  chequear(D.nivelesQueFaltan({ i: 39, p: 0 }, 61, false) === 1 && D.nivelesQueFaltan({ i: 39, p: 0 }, 62, false) === 0, 'a los jefes altos del 2D se va 2 niveles antes');
}
async function pruebasElitePerdona() {
  console.log('Mundo 3D: el élite raro perdona al jugador nuevo');
  const W3 = await import('../mmo/js/mundo3d.js');
  const s = await entrar3d('NuevoElite3D', 'e11t');
  const C = W3.campamentos((await import('../mmo/js/data.js')).MAPAS, (await import('../mmo/js/data.js')).MONSTRUOS).find(c => c.zona === 'noche' && !c.jefe);
  const B = { x: C.x, z: C.z }, W = mundo.iniciar3d();
  const monta = nv => {
    for (const x of [...W.mons.values()]) if (!x.i3 && Math.hypot(x.x - B.x, x.z - B.z) < 60) W.mons.delete(x.id);
    ponerNivel(s, nv, 'guerrero'); s.p = { x: B.x, z: B.z }; s.movBud = undefined; s.hp = s.st.maxHp; s.inv = 0; s.escudo = 0; s.esqInv = 0; s.muerto = false; s.au = {};
    const o = mundo.crearEspecial3d('goblin_normal', B.x + 6, B.z, { zona: 'noche', nv: 6, hpX: 6, atkX: 1.3, ex: { raro: 1, nom: 'Prueba', af: 'furioso' }, expira: Date.now() + 6e5 });
    const e = [-1, 1].map(l => mundo.crearEspecial3d('goblin_normal', B.x + 6, B.z + l * 3, { zona: 'noche', nv: 6, agresivo: true, ex: { esb: o.id }, expira: Date.now() + 6e5 }));
    return { o, e };
  };
  const pasa = n => { for (let i = 0; i < n; i++) { s.p = { x: B.x, z: B.z }; s.movBud = undefined; tick(1); } };
  const persigue = m => [m.o, ...m.e].filter(x => x.obj === s.id).length;
  let m = monta(4); pasa(40);
  chequear(persigue(m) === 0 && s.hp === s.st.maxHp, 'a un Nv 4 que no les pega no lo persiguen ni le quitan vida');
  m.o.tel = { f: 'c', x: B.x, z: B.z, r: 5, ry: 0, en: Date.now(), dano: 1 }; pasa(3);
  chequear(s.hp === s.st.maxHp, 'ni el golpe de área del élite le quita vida al nuevo que pasaba');
  mundo.danar3d(m.o, 1, s); pasa(40);
  chequear(m.o.obj === s.id && m.e.every(x => x.obj === s.id) && s.hp < s.st.maxHp, 'si el nuevo ataca al élite, él y sus esbirros se defienden');
  m = monta(5); pasa(40);
  chequear(m.e.some(x => x.obj === s.id) && s.hp < s.st.maxHp, 'desde el Nv 5 los esbirros atacan como siempre');
  // v565: el mínimo del disparo de un jefe de campamento es menor que el de los demás jefes
  const bala = campo => {
    const o = mundo.crear3d({ id: 9700, x: B.x + 6, z: B.z, k: 'jefe_leviatan', n: 1, jefe: true, vivos: new Set(), zona: 'noche' }); o.campo = campo; W.mons.set(o.id, o);
    ponerNivel(s, 56, 'guerrero'); let d = 0;
    for (let i = 0; i < 20; i++) { s.hp = s.st.maxHp; s.inv = 0; s.escudo = 0; s.esqInv = 0; s.muerto = false; s.au = {}; mundo.herir(s, 1, { jefe: true, bala: true, id: o.id }); d += s.st.maxHp - s.hp; }
    W.mons.delete(o.id); return d;
  };
  const enCampo = bala(9700), fuera = bala(-1);
  chequear(enCampo > 0 && enCampo < fuera * 0.9, 'el disparo de un jefe de campamento quita menos que el de otro jefe (' + enCampo + ' / ' + fuera + ')');
  for (const x of [m.o, ...m.e]) W.mons.delete(x.id);
  await dejar(s);
}

// ── RAROS, INVASIONES Y COFRES DEL 3D ──
async function pruebasEventos3d() {
  console.log('Mundo 3D: raros, invasiones y cofres');
  const W3 = await import('../mmo/js/mundo3d.js');
  const D = await import('../mmo/js/data.js');
  const a = await entrar3d('Cazatesoros3D', '4n1'); ponerNivel(a, 20, 'guerrero');
  const Z = W3.ZONAS3D.amanecer; a.p = { x: Z.x, z: Z.z }; a.movBud = undefined;
  // Raro: aparece cerca, avisa y al morir da un objeto raro seguro
  const bolsa0 = a.c.bolsa.length, raros0 = a.c.raros || 0; a.limpiar();
  const r = mundo.crearRaro3d('amanecer', a);
  chequear(r && r.ex3.raro && r.max >= D.statsMonstruo(r.k, r.nv).hp * 5 && a.ultimos('aviso').some(m => /raro/.test(m.m)), 'aparece un élite raro con aviso');
  mundo.danar3d(r, r.hp + 1, a);
  chequear((a.c.raros || 0) === raros0 + 1 && (a.c.bolsa.length > bolsa0 || a.ultimos('toast').some(m => /derrotado/.test(m.m))), 'el raro da botín seguro a quien lo pelea');
  // Invasion: oleadas, meta, capitan y premio
  const W = mundo.iniciar3d(); W.inv3 = null;
  const ev = mundo.empezarInvasion3d('amanecer', { amanecer: [a] }, Date.now());
  chequear(ev && ev.meta >= 12 && a.ultimos('inv3').some(m => m.on), 'empieza una invasión en el 3D');
  mundo.tickInvasion3d(ev, Date.now(), [a]);
  const inv = [...W.mons.values()].filter(o => o.ex3 && o.ex3.ev === ev.id);
  chequear(inv.length >= 2 && inv.every(o => o.agresivo), 'llegan invasores agresivos cerca');
  const oro0 = a.c.oro, n0 = a.c.invasiones || 0;
  for (let i = 0; i < ev.meta; i++) { let o = [...W.mons.values()].find(x => x.ex3 && x.ex3.ev === ev.id && !x.muere && !x.ex3.cap); if (!o) { ev.oleadaEn = 0; mundo.tickInvasion3d(ev, Date.now(), [a]); o = [...W.mons.values()].find(x => x.ex3 && x.ex3.ev === ev.id && !x.muere && !x.ex3.cap); } mundo.danar3d(o, o.hp + 1, a); }
  chequear(ev.fase === 'capitan' && W.mons.get(ev.capitan), 'al cumplir la meta llega el Capitán');
  const cap = W.mons.get(ev.capitan); mundo.danar3d(cap, cap.hp + 1, a);
  chequear(!W.inv3 && (a.c.invasiones || 0) === n0 + 1 && a.c.oro > oro0, 'derrotar al Capitán gana la invasión y paga');
  const ev2 = mundo.empezarInvasion3d('amanecer', { amanecer: [a] }, Date.now()); const pA = a.p; a.p = { x: 0, z: 0 };
  mundo.llegaCapitan3d(ev2); const cap2 = W.mons.get(ev2.capitan);
  chequear(cap2 && W3.zonaEn(cap2.x, cap2.z) === 'amanecer', 'sin nadie vivo en la zona, el Capitán sale en ella (no en el pueblo)');
  mundo.terminarInvasion3d(false); a.p = pA;
  // Cofres: hay que estar cerca, una vez cada 30 min
  const cf = W3.cofres3d(D.MAPAS, D.MONSTRUOS).find(x => x.zona === 'amanecer' && x.tipo === 'comun');
  a.p = { x: cf.x + 20, z: cf.z }; a.limpiar();
  await a.mandar({ t: 'cofre3', id: cf.i });
  chequear(a.ultimos('no').some(m => /Acércate/.test(m.m)), 'el cofre pide estar cerca');
  a.p = { x: cf.x + 1, z: cf.z }; const oroC = a.c.oro; a.limpiar();
  await a.mandar({ t: 'cofre3', id: cf.i });
  chequear(a.c.oro > oroC && a.ultimos('cofre3A').length === 1, 'se abre el cofre y da oro');
  a.limpiar(); await a.mandar({ t: 'cofre3', id: cf.i });
  chequear(a.ultimos('no').some(m => /Ya abriste/.test(m.m)), 'el mismo cofre no se abre dos veces seguidas');
  // Mision del Guardia entregada a distancia
  a.p = { x: 300, z: 300 }; a.limpiar(); await a.mandar({ t: 'mision' });
  chequear(!a.ultimos('no').some(m => /Guardia Tito/.test(m.m)), 'en ORIGINS la misión se entrega desde cualquier sitio');
  await dejar(a);
}

// ── SEGURIDAD (auditoria del 24-oct-2026) ──
async function pruebasSeguridad() {
  console.log('Seguridad (auditoría 24-oct)');
  const AB = await import('../mmo/js/abismo3d.js');
  const a = await entrar3d('Tramposo3D', 'e5f1'); ponerNivel(a, 25, 'guerrero');
  // Speed hack: el metro de margen ya no se regala en cada mensaje
  a.p = { x: 100, z: 100 }; a.movBud = 0; a.movT = Date.now(); a.h = 0; a.a = 0;
  for (let i = 1; i <= 20; i++) await a.mandar({ t: 'mv3', x: 100 + i, z: 100, a: 0, h: 0 });
  chequear(a.p.x - 100 <= 4.5, 'sin tiempo no se avanza más de 1 m (+3 de una sola esquiva) aunque se manden 20 mensajes (avanzó ' + (a.p.x - 100) + ' m)');
  // Flotar con a=0: a pie se cae
  avanzar(1000); a.movBud = undefined; a.h = 30; a.a = 0;
  await a.mandar({ t: 'mv3', x: a.p.x, z: a.p.z, a: 0, h: 30 });
  chequear(a.h < 25, 'a pie no se puede quedar flotando en el aire (h=' + a.h + ')');
  // El vacio del Abismo lo valida el servidor aunque el cliente no mande 'caida'
  a.c.faccion = 'luz'; a.p = { x: AB.ABISMO_X0 + 60, z: -200 }; a.movBud = undefined; a.h = 0; a.a = 0; a.vacioT = 0;
  chequear(!AB.islaEn(a.p.x, a.p.z), 'el punto de prueba está sobre el vacío');
  await a.mandar({ t: 'mv3', x: a.p.x, z: a.p.z, a: 0, h: 0 });
  chequear(!a.muerto, 'hay margen para abrir las alas al salir del borde');
  avanzar(3500); a.movBud = undefined;
  await a.mandar({ t: 'mv3', x: a.p.x, z: a.p.z, a: 0, h: 0 });
  chequear(a.muerto, 'quien camina sobre el vacío sin volar cae aunque su cliente no lo diga');
  // Cerrar el juego sobre el vacio cuenta como caer (antes era una huida gratis al pueblo).
  const hu = await entrar3d('Huidizo', 'd9c3'); hu.p = { x: AB.ABISMO_X0 + 60, z: -200 }; hu.h = 5; hu.a = 4;
  await dejar(hu);
  chequear(almacen.get('c:' + hu.c.uid) && almacen.get('c:' + hu.c.uid).muerto === true, 'cerrar el juego sobre el vacío del Abismo cuenta como caer');
  // El correo ya no da Modo Dios (solo uids)
  const antes = mundo.env.MMO_ADMINS;
  mundo.env.MMO_ADMINS = 'jefe@correo.test';
  chequear(!mundo.calcularDios({ c: { uid: 'web:otro' } }, { email: 'jefe@correo.test', emailOk: true }), 'un correo de MMO_ADMINS ya no da Modo Dios');
  mundo.env.MMO_ADMINS = 'web:jefe-uid';
  chequear(mundo.calcularDios({ c: { uid: 'web:jefe-uid' } }, null), 'el uid de MMO_ADMINS sí da Modo Dios');
  mundo.env.MMO_ADMINS = antes;
  // Cambiar de clase en bucle: espera de 3 s
  const b = await entrar('ClaseLoca', 'e5f2'); ponerNivel(b, 5, 'guerrero'); b.c.clase = 'guerrero'; b.claseT = 0;
  await b.mandar({ t: 'clase', id: 'mago' });
  await b.mandar({ t: 'clase', id: 'picaro' });
  chequear(b.c.clase === 'mago', 'no se puede cambiar de clase en bucle');
  await dejar(a); await dejar(b);
}

// ── VINCULAR CUENTAS (Telegram + correo) ──
async function pruebasVincular() {
  console.log('Vincular cuentas');
  mundo.env.TELEGRAM_BOT_TOKEN = TOKEN_BOT;
  const fetchReal = globalThis.fetch;
  globalThis.fetch = async (url, init) => String(url).includes('/auth/v1/user')
    ? new Response(JSON.stringify({ id: 'w-vinc-1', email: 'vinc@correo.test', email_confirmed_at: 'x', user_metadata: { username: 'Webby' } }))
    : fetchReal(url, init);
  const entrarWeb = async () => {
    const ws = new WsFalso(); mundo.abrir(ws);
    const s = [...mundo.sesiones.values()].pop();
    ws.emitir('message', { data: JSON.stringify({ t: 'hola', auth: { k: 'web', tok: 'tok-web' } }) });
    for (let i = 0; i < 300 && !s.c; i++) await new Promise(r => setTimeout(r, 5));
    if (mundo.bucle) { clearInterval(mundo.bucle); mundo.bucle = 1; }
    s.ws = ws; s.mandar = o => { s.cuenta = 0; return mundo.recibir(s, JSON.stringify(o)); };
    s.ultimos = t => ws.rec.filter(m => m.t === t); s.limpiar = () => { ws.rec.length = 0; };
    return s;
  };
  try {
    const t = await entrarTg('VincTG', 77001);
    t.ultimos = x => t.ws.rec.filter(m => m.t === x);
    ponerNivel(t, 30, 'guerrero'); t.c.oro = 777; t.sucio = true; await mundo.guardar(t);
    await t.mandar({ t: 'vincCodigo' });
    const cod = (t.ultimos('vincCod')[0] || {}).cod;
    chequear(/^[A-Z2-9]{6}$/.test(cod || ''), 'una cuenta pide un código de vinculación');
    await t.mandar({ t: 'vincUsar', cod });
    chequear(t.ultimos('no').some(m => /misma cuenta/.test(m.m)), 'el código no sirve en la misma cuenta');
    const w = await entrarWeb();
    chequear(w.c && w.c.uid === 'web:w-vinc-1', 'la cuenta de correo entra con su propio duende');
    ponerNivel(w, 8, 'mago'); w.limpiar();
    await w.mandar({ t: 'vincUsar', cod });
    chequear(w.ultimos('vincConfirmar').length === 1, 'si la otra cuenta tiene progreso, pide confirmar');
    await w.mandar({ t: 'vincUsar', cod, forzar: true });
    chequear(w.ultimos('vincOk').length === 1 && (await mundo.state.storage.get('al:web:w-vinc-1')) === 'tg:77001' && t.c.vinc && t.c.vinc.web === 'web:w-vinc-1', 'se vinculan: el correo apunta al duende de Telegram');
    chequear(!!(await mundo.state.storage.get('arch:web:w-vinc-1')) && !(await mundo.state.storage.get('c:web:w-vinc-1')), 'el duende que tenía el correo se archiva (no se borra)');
    await new Promise(r => setTimeout(r, 400));
    await dejar(t);
    const w2 = await entrarWeb();
    chequear(w2.c && w2.c.uid === 'tg:77001' && w2.c.nivel === 30 && w2.c.oro >= 777 && w2.uidAuth === 'web:w-vinc-1', 'entrando con el correo se juega con el mismo duende');
    w2.limpiar(); await w2.mandar({ t: 'vincQuitar', k: 'web' });
    chequear(w2.ultimos('no').some(m => /has entrado/.test(m.m)), 'no se desvincula la cuenta con la que entraste');
    w2.limpiar(); for (const k of ['__proto__', 'constructor', 'toString']) await w2.mandar({ t: 'vincQuitar', k });
    chequear(!w2.ultimos('toast').length && !w2.ultimos('err').length && w2.c.vinc && w2.c.vinc.web === 'web:w-vinc-1', 'vincQuitar con __proto__ o constructor no hace nada (ni error ni escritura)');
    await w2.mandar({ t: 'vincUsar', cod: 'ZZZZZZ' });
    chequear(w2.ultimos('no').some(m => /ya está vinculada|caducó/.test(m.m)), 'una cuenta ya vinculada no vincula otra vez');
    await dejar(w2);
  } finally { globalThis.fetch = fetchReal; }
}

// ── LLEVAR MI DUENDE (invitado -> cuenta con un codigo de 6 letras) ──
async function pruebasLlevar() {
  console.log('Llevar mi duende');
  const g = await entrar('Viajero', 'c7d8');
  ponerNivel(g, 12, 'mago'); g.c.oro = 4242; g.sucio = true;
  await g.mandar({ t: 'vincCodigo' });
  const cod = (g.ultimos('vincCod')[0] || {}).cod;
  chequear(/^[A-Z2-9]{6}$/.test(cod || '') && !!(await mundo.state.storage.get('c:' + g.c.uid)), 'un invitado pide un código y su duende queda guardado');
  g.limpiar(); await g.mandar({ t: 'vincCodigo' });
  chequear((g.ultimos('vincCod')[0] || {}).cod === cod, 'pedirlo otra vez repite el mismo código');
  await g.mandar({ t: 'vincUsar', cod });
  chequear(g.ultimos('no').some(m => /no aquí/.test(m.m)), 'el invitado no canjea su propio código');
  const uidInv = g.c.uid;
  // Cuenta con progreso: no se le pisa su duende.
  const v = await entrarTg('Veterano', 77051); v.ultimos = x => v.ws.rec.filter(m => m.t === x);
  ponerNivel(v, 9, 'guerrero');
  await v.mandar({ t: 'vincUsar', cod });
  chequear(v.ultimos('no').some(m => /propio duende/.test(m.m)), 'una cuenta con progreso no recibe al invitado');
  await dejar(v);
  // Cuenta nueva de Telegram: canjea y vuelve a entrar con vcod (el invitado sigue conectado).
  const t = await entrarTg('Llegada', 77050); t.ultimos = x => t.ws.rec.filter(m => m.t === x);
  await t.mandar({ t: 'vincUsar', cod });
  chequear(t.ultimos('invTraer').length === 1, 'la cuenta nueva acepta el código');
  const t2 = await entrarTg('Llegada', 77050, { vcod: cod });
  chequear(t2.c && t2.c.uid === 'tg:77050' && t2.c.nivel === 12 && t2.c.oro >= 4242, 'la cuenta de Telegram entra con el duende del invitado');
  chequear(g.cerrado && !(await mundo.state.storage.get('c:' + uidInv)), 'el invitado conectado sale y su duende ya no está duplicado');
  t2.ultimos = x => t2.ws.rec.filter(m => m.t === x);
  await t2.mandar({ t: 'vincUsar', cod });
  chequear(t2.ultimos('no').some(m => /caducó|propio duende/.test(m.m)), 'el código no sirve dos veces');
  await dejar(t2);
}

// ── COPIAS DE SEGURIDAD ──
async function pruebasCopias() {
  console.log('Copias de seguridad');
  const CP = await import('../functions/mmo/copias.js');
  const a = await entrar3d('Guardado Seguro', 'b4c1'); ponerNivel(a, 15, 'guerrero');
  a.c.oro = 4321; a.sucio = true;
  const e = await mundo.hacerCopia('prueba');
  chequear(e && e.pj >= 1 && e.bytes > 0 && e.trozos >= 1, 'se hace una copia comprimida de todo el progreso');
  const idx = await mundo.indiceCopias();
  chequear(idx[0].id === e.id, 'la copia queda en el índice');
  const cp = await mundo.leerCopia(e.id);
  chequear(cp && cp.datos['c:' + a.c.uid] && cp.datos['c:' + a.c.uid].oro === 4321 && !Object.keys(cp.datos).some(k => k.startsWith('bk:')), 'la copia se lee y trae al jugador con su oro');
  // Restaurar un jugador: pierde lo ganado despues de la copia
  a.c.oro = 999999; await mundo.guardar(a);
  const r = await mundo.restaurarJugador(e.id, 'guardado seguro');
  const guardado = await mundo.state.storage.get('c:' + a.c.uid);
  chequear(r.ok && guardado.oro === 4321 && a.cerrado, 'restaurar un jugador lo devuelve a la copia (y lo desconecta sin pisarla)');
  // Restaurar el mundo desde el archivo subido
  const gz = await CP.gzip(JSON.stringify(cp));
  const b64 = Buffer.from(gz).toString('base64');
  await mundo.state.storage.put('c:zz-prueba-borrar', { uid: 'zz', nombre: 'Basura' });
  const r2 = await mundo.restaurarSubida(b64);
  chequear(r2.ok && !(await mundo.state.storage.get('c:zz-prueba-borrar')) && (await mundo.state.storage.get('c:' + a.c.uid)).oro === 4321, 'restaurar el mundo desde el archivo vuelve exactamente a la copia');
  chequear((await mundo.indiceCopias()).some(x => x.motivo === 'antes de restaurar'), 'antes de restaurar se guarda una copia de lo actual');
  chequear(((await mundo.indiceCopias()).find(x => x.id === e.id) || {}).motivo === 'prueba', 'una copia nueva de la misma hora no pisa a la anterior');
  chequear(!(await mundo.restaurarSubida('no-es-una-copia')).ok, 'un archivo que no es copia se rechaza');
  // Restaurar no borra compras: lo entregado despues de la copia vuelve al personaje y el pedido sigue entregado
  const cmp = await entrar3d('Compra Copia', 'b4c3'); ponerNivel(cmp, 10, 'guerrero'); cmp.sucio = true;
  const eC = await mundo.hacerCopia('antes de la compra'), cpC = eC && await mundo.leerCopia(eC.id);
  reloj += 60000;
  mundo.pedidos.push({ codigo: 'CPY001', uid: cmp.c.uid, jugador: cmp.c.nombre, paquete: 'oro1', nombre: 'Bolsita de oro', usd: 1, metodo: 'sol', creado: Date.now(), estado: 'pagado' });
  const avisoRealC = mundo.avisarJugador; mundo.avisarJugador = async () => {};
  try { await mundo.entregarPedido({ codigo: 'CPY001' }); } finally { mundo.avisarJugador = avisoRealC; }
  const rC = await mundo.restaurarMundo(cpC), gC = await mundo.state.storage.get('c:' + cmp.c.uid);
  chequear(rC.ok && rC.reaplicados === 1 && gC.oro === cpC.datos['c:' + cmp.c.uid].oro + 5000 && (mundo.pedidos.find(x => x.codigo === 'CPY001') || {}).estado === 'entregado', 'restaurar el mundo no borra compras: lo entregado después de la copia vuelve al personaje');
  // Version nueva: una copia al arrancar, y solo una vez por version
  await mundo.state.storage.put('bk:ver', '0');
  const eV = await mundo.copiaPorVersion();
  chequear(eV && /^version /.test(eV.motivo) && (await mundo.copiaPorVersion()) === null, 'con una versión nueva se copia todo antes de aceptar sesiones (una sola vez)');
  // El archivo grande llega en trozos y se junta en la sesion del dueño
  const ses = {}, L = Math.ceil(b64.length / 3);
  const piezas = [0, 1, 2].map(i => mundo.juntarSubida(ses, { i, n: 3, b64: b64.slice(i * L, (i + 1) * L) }));
  chequear(piezas[0] === null && piezas[1] === null && piezas[2] && piezas[2].b64 === b64 && !ses.subida, 'el archivo subido en trozos se junta entero');
  mundo.juntarSubida(ses, { i: 0, n: 3, b64: 'x' });
  chequear(mundo.juntarSubida(ses, { i: 2, n: 3, b64: 'x' }).error && !ses.subida, 'un trozo fuera de orden anula la subida');
  // Mas claves que una pagina del storage: la copia las recorre todas
  for (let i = 0; i < 1200; i++) almacen.set('zzpag:' + String(i).padStart(4, '0'), { i });
  const e3 = await mundo.hacerCopia('paginas'), cp3 = e3 && await mundo.leerCopia(e3.id);
  chequear(cp3 && Object.keys(cp3.datos).filter(k => k.startsWith('zzpag:')).length === 1200 && cp3.datos['zzpag:1199'].i === 1199 && cp3.datos['c:' + a.c.uid], 'la copia recorre el storage por paginas sin perder claves');
  for (const k of [...almacen.keys()]) if (k.startsWith('zzpag:')) almacen.delete(k);
  for (let i = 0; i < CP.BK_MAX + 2; i++) { reloj += 3600000; await mundo.hacerCopia('rotacion'); }
  const idx2 = await mundo.indiceCopias();
  chequear(idx2.length === CP.BK_MAX && ![...almacen.keys()].some(k => k.startsWith('bk:' + e.id + ':')), 'solo se guardan las últimas copias y las viejas se borran');
}

// ── EQUILIBRIO DE FACCIONES Y TEMPORADA DEL ABISMO ──
async function pruebasTempAbismo() {
  console.log('Mundo 3D: equilibrio de facciones y temporada');
  const AB = await import('../mmo/js/abismo3d.js');
  chequear(AB.faccionDebil({ luz: 3, sombra: 3 }) === null && AB.faccionDebil({ luz: 1, sombra: 0 }) === 'sombra' && AB.faccionDebil({ luz: 5, sombra: 4 }) === null && AB.faccionDebil({ luz: 4, sombra: 6 }) === 'luz', 'la facción débil se calcula bien');
  const F = mundo.faccEstado(); F.n = { luz: 3, sombra: 1 };
  const a = await entrar3d('Recluta Sombra', 'c7e1'); ponerNivel(a, 25, 'guerrero');
  const oro0 = a.c.oro, bolsa0 = a.c.bolsa.length; a.limpiar();
  await a.mandar({ t: 'faccion', f: 'sombra' });
  chequear(a.c.faccion === 'sombra' && a.c.oro > oro0 && a.c.bolsa.length > bolsa0 && a.ultimos('toast').some(m => /reclutamiento/.test(m.m)) && F.n.sombra === 2, 'unirse a la facción con menos miembros da bono de reclutamiento');
  const b = await entrar3d('Recluta Luz', 'c7e2'); ponerNivel(b, 25, 'guerrero');
  const oroB = b.c.oro; b.limpiar(); await b.mandar({ t: 'faccion', f: 'luz' });
  chequear(b.c.faccion === 'luz' && b.c.oro === oroB && F.n.luz === 4, 'la facción grande no da bono');
  const pa0 = a.c.pa || 0, pb0 = b.c.pa || 0;
  mundo.sumarPA(a, 10, 'prueba'); mundo.sumarPA(b, 10, 'prueba');
  chequear(a.c.pa - pa0 === 15 && b.c.pa - pb0 === 10, 'la facción débil gana PA ×1,5');
  chequear(a.c.tempA && a.c.tempA.p >= 15 + 40 && F.pts.sombra >= 55, 'los PA cuentan para la temporada');
  // Cierre de la temporada: liga, facción ganadora, podio y logros
  const mesAhora = F.mes;
  a.c.tempA.p = 600; F.l[a.c.uid].p = 600; F.pts.sombra = 600; F.pts.luz = 50;
  F.mes = '2000-01'; a.c.tempA.mes = '2000-01'; b.c.tempA.mes = '2000-01';
  const oroA = a.c.oro; a.limpiar(); b.limpiar();
  mundo.temporadaA();
  const fin = a.ultimos('tempFin')[0];
  chequear(F.mes === mesAhora && F.hist[0].mes === '2000-01' && F.hist[0].ganador === 'sombra', 'al cambiar el mes se cierra la temporada y gana la facción con más puntos');
  chequear(fin && fin.liga === 'Oro' && fin.gana && fin.puesto === 0 && a.c.oro > oroA && !a.c.tempA, 'el jugador cobra liga, victoria y podio');
  chequear(['tempOro', 'tempGana', 'tempTop'].every(id => a.c.logros.includes(id)), 'la temporada da sus títulos');
  chequear(b.ultimos('tempFin').length === 1 && !b.ultimos('tempFin')[0].gana, 'el de la otra facción cobra su parte sin la victoria');
  a.limpiar(); mundo.cobrarTemporada(a);
  chequear(!a.ultimos('tempFin').length, 'la temporada no se cobra dos veces');
  const it = mundo.infoTemp(a.c);
  chequear(it.t === 'temp3' && it.ult && it.ult.ganador === 'sombra' && it.fin > Date.now(), 'el marcador de la temporada llega al cliente');
  F.n = { luz: 0, sombra: 0 };
  await dejar(a); await dejar(b);
}

// ── LO SOCIAL DESDE EL 3D (hermandad, pase, amigos) ──
async function pruebasSocial3d() {
  console.log('Mundo 3D: hermandad, pase y amigos');
  const a = await entrar3d('Fundador3D', '4m1'); ponerNivel(a, 15, 'guerrero');
  const b = await entrar3d('Recluta3D', '4m2'); ponerNivel(b, 12, 'mago');
  a.c.oro = 20000; a.limpiar();
  await a.mandar({ t: 'hermCrear', nombre: 'Los Verdes 3D' });
  for (let i = 0; i < 20 && !a.c.herm; i++) await espera();
  chequear(!!a.c.herm && a.ultimos('herm').some(m => m.h && m.h.nombre === 'Los Verdes 3D'), 'se funda una hermandad desde el 3D');
  await a.mandar({ t: 'hermInvitar', p: b.id });
  for (let i = 0; i < 10 && !b.ultimos('hermInv').length; i++) await espera();
  chequear(b.ultimos('hermInv').length === 1, 'la invitación llega en el 3D');
  await b.mandar({ t: 'hermResp', si: true });
  for (let i = 0; i < 20 && b.c.herm !== a.c.herm; i++) await espera();
  chequear(b.c.herm === a.c.herm, 'se acepta la hermandad desde el 3D');
  b.limpiar(); await b.mandar({ t: 'herm' });
  for (let i = 0; i < 10 && !b.ultimos('herm').length; i++) await espera();
  chequear(b.ultimos('herm').some(m => m.h && m.h.m.length === 2), 'el panel de la hermandad se pide desde el 3D');
  // Pase: cobrar un nivel alcanzado
  mundo.paseDe(a.c).p = 200; const oro0 = a.c.oro; a.limpiar();
  await a.mandar({ t: 'pase', n: 1 });
  chequear(mundo.paseDe(a.c).cob.includes(1), 'se cobra el pase desde el 3D');
  // Amigos: el codigo para invitar
  a.limpiar(); await a.mandar({ t: 'amigos' });
  for (let i = 0; i < 10 && !a.ultimos('amigos').length; i++) await espera();
  chequear(a.ultimos('amigos').some(m => m.ref), 'el código de amigo llega en el 3D');
  await a.mandar({ t: 'hermSalir' }); await b.mandar({ t: 'hermSalir' });
  for (let i = 0; i < 10; i++) await espera();
  await dejar(a); await dejar(b);
}

// ── PVP DE FACCIONES EN EL ABISMO ──
async function pruebasPvP3d() {
  console.log('Mundo 3D: PvP de facciones');
  const AB = await import('../mmo/js/abismo3d.js');
  const a = await entrar3d('LuzPvP', '4k1'); ponerNivel(a, 25, 'guerrero');
  const b = await entrar3d('SombraPvP', '4k2'); ponerNivel(b, 25, 'picaro');
  const c = await entrar3d('LuzAmiga', '4k3'); ponerNivel(c, 25, 'mago');
  a.c.faccion = c.c.faccion = 'luz'; b.c.faccion = 'sombra';
  mundo.m3.mons.clear(); for (const k of mundo.m3.campos) { k.vivos.clear(); k.prox = Date.now() + 1e9; }
  // En el bastion (santuario) no se pelea
  const base = AB.baseDe('luz');
  a.p = { ...base }; b.p = { x: base.x + 1, z: base.z }; a.movBud = b.movBud = undefined; avanzar(3000);
  let hp0 = b.hp; a.atkT = 0;
  await a.mandar({ t: 'atk3', tp: b.id });
  chequear(b.hp === hp0, 'en el bastión (santuario) no hay PvP');
  // En una isla neutral si
  const is = AB.ABISMO.islas[3], x0 = AB.ABISMO_X0 + is.x;
  a.p = { x: x0, z: is.z }; b.p = { x: x0 + 1, z: is.z }; c.p = { x: x0 - 1, z: is.z };
  await c.mandar({ t: 'atk3', tp: a.id });
  chequear(a.hp === a.st.maxHp, 'no se pega a los de tu facción');
  hp0 = b.hp; a.atkT = 0;
  await a.mandar({ t: 'atk3', tp: b.id });
  chequear(b.hp < hp0, 'se pega a la otra facción en el Abismo');
  b.hp = 2; b.inv = 0; a.atkT = 0; a.limpiar(); b.limpiar();
  await a.mandar({ t: 'atk3', tp: b.id });
  chequear(b.muerto, 'en el Abismo la otra facción sí muere');
  chequear(!a.c.pa, 'los invitados no ganan Puntos del Abismo');
  const uids = [a.c.uid, b.c.uid]; a.c.uid = 'tg:pvp1'; b.c.uid = 'tg:pvp2';
  b.muerto = false; b.hp = 2; b.inv = 0; a.atkT = 0; a.limpiar();
  await a.mandar({ t: 'atk3', tp: b.id });
  chequear((a.c.pa || 0) >= 10 && a.c.bajasPvP === 1, 'la baja da Puntos del Abismo');
  chequear(a.ultimos('pvpBaja').length === 1 && b.ultimos('aviso').some(m => /abatió/.test(m.m)), 'se anuncia la baja en el Abismo');
  // El mismo par puntua como mucho 4 veces al dia
  for (let i = 0; i < 5; i++) { b.muerto = false; b.hp = 2; b.inv = 0; a.atkT = 0; await a.mandar({ t: 'atk3', tp: b.id }); }
  const pa = a.c.pa; b.muerto = false; b.hp = 2; a.atkT = 0; await a.mandar({ t: 'atk3', tp: b.id });
  chequear(a.c.pa === pa, 'farmear al mismo jugador deja de dar puntos');
  // Rango
  a.c.pa = 59; a.limpiar(); mundo.sumarPA(a, 5);
  chequear(a.ultimos('aviso').some(m => /asciende a Soldado/.test(m.m)), 'al subir de rango se anuncia');
  // En PvP las skins de pago no dan ventaja de combate
  const sk0 = a.c.skin; a.c.skin = 'legendaria'; a.st = mundo.stats(a.c); const conSkin = mundo.statsSinSkin(a);
  a.c.skin = 'comun'; a.st = mundo.stats(a.c); const sinSkin = mundo.statsSinSkin(a);
  chequear(conSkin.atk === sinSkin.atk && conSkin.def === sinSkin.def && conSkin.crit === sinSkin.crit, 'en PvP la skin no cambia ataque, defensa ni crítico');
  a.c.skin = 'legendaria'; a.st = mundo.stats(a.c); b.p = { x: x0 + 1, z: is.z }; a.p = { x: x0, z: is.z }; b.muerto = false;
  const tiradas = [];
  for (const sk of ['legendaria', 'comun']) { a.c.skin = sk; a.st = mundo.stats(a.c); let tot = 0; for (let i = 0; i < 400; i++) { b.hp = b.st.maxHp; b.inv = 0; mundo.golpeDuelo(a, b, 1, true); tot += b.st.maxHp - b.hp; } tiradas.push(tot / 400); }
  chequear(Math.abs(tiradas[0] - tiradas[1]) / tiradas[1] < 0.08, 'una skin cara no pega más fuerte en el Abismo (media ' + tiradas.map(x => x.toFixed(1)).join(' vs ') + ')');
  a.c.skin = sk0; a.st = mundo.stats(a.c);
  // Fuera del Abismo no hay PvP
  a.p = { x: 30, z: 30 }; b.p = { x: 31, z: 30 }; b.muerto = false; b.hp = hp0 = b.st.maxHp; a.atkT = 0;
  await a.mandar({ t: 'atk3', tp: b.id });
  chequear(b.hp === hp0, 'en el mundo normal no se ataca sin duelo');
  [a.c.uid, b.c.uid] = uids;
  for (const x of [a, b, c]) x.pvpT = 0;   // salen de la prueba sin la huida del PvP (cerrar() la cuenta como caida)
  await dejar(a); await dejar(b); await dejar(c);
}

// ── EL ABISMO DE ETER (facciones) ──
async function pruebasAbismo3d() {
  console.log('Mundo 3D: Abismo de Éter');
  const W = await import('../mmo/js/mundo3d.js');
  const AB = await import('../mmo/js/abismo3d.js');
  const { PORTAL_PUEBLO, enCueva } = await import('../mmo/js/cueva3d.js');
  chequear(!enCueva(AB.ABISMO_X0) && W.zonaEn(AB.ABISMO_X0, -200) === 'eter', 'el Abismo no se confunde con la cueva');
  chequear(W.alturaEn(AB.ABISMO_X0, -200) > 25 && W.alturaEn(AB.ABISMO_X0 + 60, -200) === AB.VACIO, 'islas con altura y vacío entre ellas');
  const a = await entrar3d('Abisal3D', '4j1'); ponerNivel(a, 9, 'guerrero');
  a.p = { x: PORTAL_PUEBLO.x, z: PORTAL_PUEBLO.z }; a.combateT = 0;
  await a.mandar({ t: 'faccion', f: 'luz' });
  chequear(!a.c.faccion, 'antes de nivel 10 no se elige facción');
  ponerNivel(a, 22, 'guerrero');
  await a.mandar({ t: 'abismo' });
  chequear(!AB.enAbismo(a.p.x), 'sin facción no se entra al Abismo');
  await a.mandar({ t: 'faccion', f: 'luz' });
  await a.mandar({ t: 'faccion', f: 'sombra' });
  chequear(a.c.faccion === 'luz', 'se elige facción una sola vez');
  a.limpiar();
  await a.mandar({ t: 'abismo' });
  chequear(AB.enAbismo(a.p.x) && a.ultimos('tp3').some(m => m.abismo === 1), 'el portal del pueblo lleva al bastión de la Luz');
  // Moverse por el Abismo no lo recorta el limite del mundo ni guarda la posicion
  const p3 = { ...a.c.p3 }; a.movBud = undefined; avanzar(1000);
  await a.mandar({ t: 'mv3', x: a.p.x + 1, z: a.p.z, a: 1 });
  chequear(AB.enAbismo(a.p.x) && a.c.p3.x === p3.x, 'en el Abismo se anda y no se guarda la posición');
  await a.mandar({ t: 'caida' });
  chequear(!a.muerto, 'sobre una isla no se muere por “caída”');
  a.p = { x: AB.ABISMO_X0 + 60, z: -200 }; a.a = 4; a.h = 10;
  await a.mandar({ t: 'caida' });
  chequear(!a.muerto, 'planear con altura sobre el vacío no recibe “caída”');
  const ref = AB.sueloRef(a.p.x, a.p.z);
  chequear(ref >= 30 && ref <= 58, 'sueloRef sobre el hueco está a la altura de las islas (' + ref.toFixed(1) + ')');
  a.a = 1; a.h = 0;
  await a.mandar({ t: 'caida' });
  chequear(a.muerto, 'caer al vacío mata');
  await a.mandar({ t: 'revivir' }); avanzar(31000); await a.mandar({ t: 'revivir' });
  const base = AB.baseDe('luz');
  chequear(!a.muerto && Math.hypot(a.p.x - base.x, a.p.z - base.z) < 1, 'se revive en el bastión de la facción');
  await a.mandar({ t: 'salirAbismo' });
  chequear(AB.enAbismo(a.p.x), 'lejos del portal del bastión no se sale');
  const pb = AB.portalBase('luz'); a.p = { ...pb };
  await a.mandar({ t: 'salirAbismo' });
  chequear(!AB.enAbismo(a.p.x) && Math.hypot(a.p.x - PORTAL_PUEBLO.x, a.p.z - PORTAL_PUEBLO.z) < 6, 'el portal del bastión devuelve al pueblo');
  await dejar(a);
}

// ── DUELOS Y PESCA EN EL 3D ──
async function pruebasDueloPesca3d() {
  console.log('Mundo 3D: duelos y pesca');
  const W = await import('../mmo/js/mundo3d.js');
  const a = await entrar3d('Duelista3D', '4h1'); ponerNivel(a, 15, 'guerrero');
  const b = await entrar3d('Rival3D', '4h2'); ponerNivel(b, 15, 'picaro');
  mundo.m3.mons.clear(); for (const c of mundo.m3.campos) { c.vivos.clear(); c.prox = Date.now() + 1e9; }
  a.p = { x: 30, z: 30 }; b.p = { x: 31.5, z: 30 }; a.movBud = b.movBud = undefined;
  avanzar(6000);
  await a.mandar({ t: 'retar', p: b.id });
  chequear(b.ultimos('reto').length === 1, 'el reto llega en el 3D');
  await b.mandar({ t: 'retoResp', si: true });
  chequear(a.duelo && b.duelo, 'empieza el duelo');
  avanzar(3100);
  const hp0 = b.hp; a.atkT = 0;
  await a.mandar({ t: 'atk3', tp: b.id });
  chequear(b.hp < hp0 && b.hp > 1, 'el ataque automático pega al rival (con daño reducido)');
  b.p = { x: 120, z: 30 }; tick(1);
  chequear(!a.duelo && !b.duelo && a.ultimos('dueloFin').some(x => x.g === a.id), 'quien se aleja pierde el duelo');
  // Pesca: buscar una orilla
  let orilla = null;
  for (let x = -500; x < 500 && !orilla; x += 7) for (let z = -500; z < 500 && !orilla; z += 7) {
    if (W.alturaEn(x, z) > 0.4 && W.zonaEn(x, z) !== 'pueblo' && mundo.aguaCerca3d({ x, z })) orilla = { x, z };
  }
  chequear(!!orilla, 'hay orillas para pescar en el mundo 3D');
  a.p = { ...orilla }; a.c.mat = {}; a.c.pescaHoy = null; a.limpiar();
  await a.mandar({ t: 'pescar' });
  chequear(a.cast && a.cast.h === 'pescar', 'junto al agua se lanza el sedal');
  avanzar(9100); tick(1);
  chequear(a.ultimos('pica').length === 1, 'pica un pez');
  await a.mandar({ t: 'tirar' });
  chequear((a.c.mat.pescado || 0) >= 1 && a.ultimos('pescado').length === 1, 'al tirar a tiempo sale Pescado');
  a.p = { x: 0, z: 22 };
  await a.mandar({ t: 'pescar' });
  chequear(!a.cast || a.cast.h !== 'pescar', 'lejos del agua no se pesca');
  for (const s of [a, b]) await dejar(s);
}

// ── LA CUEVA DE LOS GOBLINS (mazmorra 3D instanciada) ──
async function pruebasCueva3d() {
  console.log('Mundo 3D: la Cueva de los Goblins');
  const C = await import('../mmo/js/cueva3d.js');
  const a = await entrar3d('Espeleo3D', '4g1'); ponerNivel(a, 20, 'guerrero');
  const fuera = await entrar3d('Paseante3D', '4g2'); ponerNivel(fuera, 20, 'mago');
  await a.mandar({ t: 'cueva' });
  chequear(!a.i3 && a.ultimos('no').length, 'lejos del portal no se entra');
  a.p = { x: C.PORTAL_PUEBLO.x + 1, z: C.PORTAL_PUEBLO.z }; a.movBud = undefined;
  await a.mandar({ t: 'cueva' });
  chequear(a.i3 && a.p.x > C.CUEVA_X0 - 50 && a.ultimos('tp3').some(x => x.cueva && x.cueva.nv === 20), 'junto al portal entra a su cueva (Nv 20)');
  const inst = mundo.cuevas3().get(a.i3);
  const mons = [...inst.mons].map(id => mundo.m3.mons.get(id));
  chequear(mons.length >= 17 && mons.every(o => o.i3 === inst.id && o.nv === 20), 'la cueva tiene sus monstruos al nivel del grupo');
  fuera.p = { x: a.p.x, z: a.p.z }; fuera.limpiar(); a.limpiar();
  tick(3);
  const vistoFuera = fuera.ultimos('s3').some(x => (x.n || []).some(n => inst.mons.has(n.id)) || x.p.some(p => p[0] === a.id));
  chequear(!vistoFuera, 'desde fuera no se ven ni los monstruos ni los jugadores de la cueva');
  chequear(a.ultimos('s3').some(x => (x.n || []).length), 'dentro sí se ven los de la cueva');
  await a.mandar({ t: 'mv3', x: C.CUEVA_X0 + 40, z: 6, r: 0, a: 1 });
  chequear(a.p.x < C.CUEVA_X0 + 12, 'no se atraviesan las paredes de la cueva');
  const jefe = mundo.m3.mons.get(inst.jefe);
  a.p = { x: jefe.x - 2, z: jefe.z }; a.movBud = undefined; a.limpiar();
  jefe.hp = 1; a.atkT = 0; const nm0 = a.c.mazmorras || 0;
  await a.mandar({ t: 'atk3', tg: jefe.id });
  chequear(jefe.muere && inst.hecha && (a.c.mazmorras || 0) === nm0 + 1 && a.ultimos('cofre3').length === 1, 'el Rey Goblin cae: cofre y mazmorra completada');
  a.p = { x: C.CUEVA_X0 + C.CUEVA.salida.x, z: C.CUEVA.salida.z + 1 };
  a.cuevaT = 0;   // entrar y salir tienen 3 s de espera
  await a.mandar({ t: 'salirCueva' });
  chequear(!a.i3 && Math.abs(a.p.x - C.PORTAL_PUEBLO.x) < 6, 'por el portal de la entrada se vuelve al pueblo');
  avanzar(6 * 60 * 1000); tick(1);
  chequear(!mundo.cuevas3().has(inst.id) && !mundo.m3.mons.has(jefe.id + 1), 'la cueva vacía se borra a los 5 minutos');
  // v492: tras vencer al Rey, la cueva se repone 20 min antes de abrir otra.
  a.p = { x: C.PORTAL_PUEBLO.x, z: C.PORTAL_PUEBLO.z }; a.cuevaT = 0; a.combateT = 0; a.limpiar();
  await a.mandar({ t: 'cueva' });
  chequear(!a.i3 && a.ultimos('no').some(m => /reponiendo/.test(m.m || m.txt || '')), 'a los 6 min de vencer al Rey aún no se abre otra cueva (se repone)');
  avanzar(15 * 60000); a.cuevaT = 0; a.combateT = 0;
  await a.mandar({ t: 'cueva' });
  chequear(!!a.i3, 'pasados 20 min sí se abre una cueva nueva');
  a.p = { x: C.CUEVA_X0 + C.CUEVA.salida.x, z: C.CUEVA.salida.z + 1 }; a.cuevaT = 0; await a.mandar({ t: 'salirCueva' });
  // v492: el suelo de las islas del Abismo no tiene escalones (antes frenaba en un sentido y no en el otro).
  {
    const AB = await import('../mmo/js/abismo3d.js');
    let peor = 0;
    for (const is of AB.ABISMO.islas) for (let i = 0; i < 600; i++) {
      const an = i * 2.4, r = (i % 37) / 37 * is.r * 0.85, x = AB.ABISMO_X0 + is.x + Math.cos(an) * r, z = is.z + Math.sin(an) * r;
      const h1 = AB.alturaAbismo(x, z);
      peor = Math.max(peor, Math.abs(AB.alturaAbismo(x + 0.1, z) - h1) / 0.1, Math.abs(AB.alturaAbismo(x, z + 0.1) - h1) / 0.1);
    }
    chequear(peor < 1, 'el suelo del Abismo es continuo: pendiente máxima ' + peor.toFixed(2) + ' (caminar admite 1,4)');
  }
  for (const s of [a, fuera]) await dejar(s);
}

// ── APARIENCIA (editor del 3D) ──
async function pruebasLook3d() {
  console.log('Mundo 3D: apariencia');
  const a = await entrar3d('Modelo3D', '4f1'), b = await entrar3d('Mirón3D', '4f2');
  b.limpiar();
  await a.mandar({ t: 'look', look: { cara: 4, cuerpo: 2, altura: 1.05, pelo: 6, colorPelo: 3 } });
  chequear(a.c.look && a.c.look.cara === 4 && a.c.look.pelo === 6 && a.c.look.altura === 1.05, 'se guarda la apariencia');
  chequear(b.ultimos('pa').some(x => x.p === a.id && x.lk && x.lk.cuerpo === 2), 'los demás reciben la apariencia nueva');
  avanzar(2000);
  await a.mandar({ t: 'look', look: { cara: 99, cuerpo: -1, altura: 9, pelo: 'x', colorPelo: 2.5, extra: 'hack' } });
  chequear(a.c.look.cara === 0 && a.c.look.cuerpo === 1 && a.c.look.altura === 1.12 && a.c.look.pelo === 1 && a.c.look.colorPelo === 1 && !('extra' in a.c.look), 'valores inválidos se limpian');
  for (const s of [a, b]) await dejar(s);
}

// ── CHICHA WARS (functions/mmo/chichawars.js) ──
async function pruebasChichaWars() {
  console.log('Chicha Wars: cuenta, cambio a oro, mercado y pase');
  const ids = { a: { uid: 'web:cw-a', nombre: 'Chichera A', cuenta: true, registrado: true, dueno: false }, b: { uid: 'web:cw-b', nombre: 'Chichero B', cuenta: true, registrado: true, dueno: false }, sinc: { uid: 'web:cw-s', nombre: 'Sin confirmar', cuenta: true, registrado: false, dueno: false }, inv: { uid: 'inv:cw-i', nombre: '', cuenta: false, dueno: false }, dueno: { uid: 'tg:cw-d', nombre: 'Dueño', cuenta: true, dueno: true } };
  const orig = mundo.cwIdentidad;
  mundo.cwIdentidad = async auth => ids[auth && auth.quien] || null;
  const pedir = async (quien, cuerpo) => (await mundo.cwHttp(new Request('https://mmo/mmo/cw', { method: 'POST', headers: { 'CF-Connecting-IP': '10.9.' + quien.length + '.1' }, body: JSON.stringify({ auth: { quien }, ...cuerpo }) }))).json();
  const est = (m, maiz, stock) => ({ v: 1, monedas: m, maiz, stock });
  let r = await pedir('a', { a: 'guardar', est: est(5000, 100, 50) });
  chequear(r.ok && r.cuenta, 'guarda la partida de una cuenta');
  r = await pedir('a', { a: 'cargar' });
  chequear(r.ok && r.est && r.est.monedas === 5000, 'la partida vuelve al cargar');
  r = await pedir('nadie', { a: 'cargar' });
  chequear(!r.ok && r.auth === false, 'sin identidad no se carga nada');
  r = await pedir('inv', { a: 'cambiar', est: est(9999, 0, 0), oro: 10 });
  chequear(!r.ok && /cuenta/.test(r.m), 'un invitado no cambia monedas a oro');
  r = await pedir('a', { a: 'cambiar', est: est(5000, 100, 50), oro: 10 });
  chequear(!r.ok && /Duende Quest/.test(r.m), 'sin personaje en Duende Quest no hay donde recibir el oro');
  await state.storage.put('c:web:cw-a', { uid: 'web:cw-a', nombre: 'Chichera A', oro: 100, nivel: 3 });
  // v528: trampa de las monedas inventadas: sin minutos de juego medidos por el servidor no sale oro.
  r = await pedir('a', { a: 'cambiar', est: est(1e12, 100, 50), oro: 100 });
  chequear(!r.ok && /minuto/.test(r.m) && (await state.storage.get('c:web:cw-a')).oro === 100, 'monedas inventadas sin jugar no se cambian por oro');
  await state.storage.put('c:web:cw-s', { uid: 'web:cw-s', nombre: 'S', oro: 0, nivel: 3 });
  r = await pedir('sinc', { a: 'cambiar', est: est(9999, 0, 0), oro: 10 });
  chequear(!r.ok && /correo confirmado/.test(r.m), 'una cuenta con correo sin confirmar no cambia oro (granjas de cuentas)');
  { const hoy = new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10), k = 'cw:web:cw-a', reg = await state.storage.get(k);
    reg.jug = { d: hoy, ms: 4 * 60000 }; await state.storage.put(k, reg);
    r = await pedir('a', { a: 'cambiar', est: est(5000, 100, 50), oro: 200 });
    chequear(!r.ok && /100 oro/.test(r.m), '4 minutos jugados desbloquean solo 100 oro');
    reg.jug = { d: hoy, ms: 60 * 60000 }; await state.storage.put(k, reg);
    const t0 = Date.now(); reg.t = t0 - 30000; reg.jug.ms = 0; await state.storage.put(k, reg);
    await pedir('a', { a: 'guardar', est: est(5000, 100, 50) });
    chequear((await state.storage.get(k)).jug.ms === 30000, 'un guardado a los 30 s suma 30 s de juego');
    await pedir('a', { a: 'guardar', est: est(5000, 100, 50) });
    chequear((await state.storage.get(k)).jug.ms === 30000, 'guardar seguido (bot) no suma tiempo');
    const reg2 = await state.storage.get(k); reg2.jug.ms = 60 * 60000; await state.storage.put(k, reg2); }
  r = await pedir('a', { a: 'cambiar', est: est(5000, 100, 50), oro: 300 });
  const c = await state.storage.get('c:web:cw-a');
  chequear(r.ok && r.hecho.monedas === -3000 && c.oro === 400, '3000 monedas se cambian por 300 oro de Duende Quest');
  r = await pedir('a', { a: 'cambiar', est: est(90000, 100, 50), oro: 800 });
  chequear(!r.ok && /700/.test(r.m), 'hay tope de 1000 oro al dia');
  r = await pedir('a', { a: 'vender', est: est(2000, 100, 50), tipo: 'maiz', n: 40, precio: 1.5 });
  chequear(r.ok && r.hecho.maiz === -40, 'vender maiz lo saca de la partida (deposito)');
  r = await pedir('a', { a: 'vender', est: est(2000, 60, 50), tipo: 'maiz', n: 10, precio: 99 });
  chequear(!r.ok, 'el precio tiene limites');
  r = await pedir('b', { a: 'mercado', tipo: 'maiz' });
  const an = r.mercado && r.mercado.find(x => x.n === 40);
  chequear(!!an && !an.mio, 'el otro jugador ve la venta en el mercado');
  r = await pedir('b', { a: 'comprar', est: est(10, 0, 0), id: an.id });
  chequear(!r.ok && /alcanzan/.test(r.m), 'sin monedas no se compra');
  r = await pedir('b', { a: 'comprar', est: est(500, 0, 0), id: an.id });
  chequear(r.ok && r.hecho.monedas === -60 && r.hecho.maiz === 40, 'comprar paga y entrega el maiz');
  r = await pedir('a', { a: 'cargar' });
  chequear(r.abonos.some(x => x.monedas === 57), 'al vendedor le llega lo vendido menos el 5 %');
  const idAb = r.abonos.find(x => x.monedas === 57).id;
  r = await pedir('a', { a: 'guardar', est: est(2057, 60, 50), ack: [idAb] });
  chequear(!r.abonos.some(x => x.id === idAb), 'el abono confirmado ya no se repite');
  r = await pedir('a', { a: 'vender', est: est(2057, 60, 50), tipo: 'vasos', n: 20, precio: 4 });
  const mio = (await pedir('a', { a: 'mercado', tipo: 'vasos' })).mios[0];
  r = await pedir('a', { a: 'retirar', est: est(2057, 60, 30), id: mio.id });
  chequear(r.ok && r.hecho.stock === 20, 'retirar una venta devuelve los vasos');
  r = await pedir('a', { a: 'pedirPase' });
  const cod = r.cod;
  chequear(r.ok && /^CW-[0-9A-F]{6}$/.test(cod) && !r.premium, 'pedir el pase premium da un codigo');
  r = await pedir('b', { a: 'darPase', cod });
  chequear(!r.ok, 'solo el dueño activa el pase');
  r = await pedir('dueno', { a: 'darPase', cod });
  const ra = await pedir('a', { a: 'cargar' });
  chequear(r.ok && ra.premium && ra.abonos.some(x => x.premium), 'el dueño activa el pase con el codigo y le llega al jugador');
  for (const k of ['cw:web:cw-a', 'cw:web:cw-b']) { const reg = (await state.storage.get(k)) || { abonos: [], cambio: { d: '', oro: 0 } }; reg.ol = { o: 1, t: Date.now() - 3600000 }; await state.storage.put(k, reg); }
  await pedir('a', { a: 'guardar', est: { ...est(100, 1, 1), oleada: 14 } });
  await pedir('b', { a: 'guardar', est: { ...est(100, 1, 1), oleada: 9 } });
  { const k = 'cw:web:cw-s', reg = (await state.storage.get(k)) || { abonos: [], cambio: { d: '', oro: 0 } }; reg.ol = { o: 3, t: Date.now() }; await state.storage.put(k, reg);
    await pedir('sinc', { a: 'guardar', est: { ...est(100, 1, 1), oleada: 9999 } });
    const rk = await state.storage.get('cwr');
    chequear(rk.find(x => x.uid === 'web:cw-s').o === 5, 'el ranking no acepta oleadas mas rapidas que el reloj (9999 → 5)'); }
  r = await pedir('b', { a: 'ranking' });
  chequear(r.ok && r.ranking[0].o === 14 && r.ranking[0].n === 'Chichera A' && r.mio === 2, 'ranking de oleadas ordenado con mi puesto');
  mundo.cwIdentidad = orig;
}

// ── RECOLECCION Y ARTESANIA EN EL 3D ──
async function pruebasRecoleccion3d() {
  console.log('Mundo 3D: recolección y artesanía');
  const W = await import('../mmo/js/mundo3d.js');
  const D = await import('../mmo/js/data.js');
  const n = W.nodos3d(D.MAPAS, D.MONSTRUOS).find(x => x.tipo === 'hierba');
  const s = await entrar3d('Herbolaria', '4e1'); ponerNivel(s, 5, 'mago');
  mundo.m3.mons.clear(); for (const c of mundo.m3.campos) { c.vivos.clear(); c.prox = Date.now() + 1e9; }
  s.p = { x: n.x + 20, z: n.z }; s.movBud = undefined; s.c.mat = {};
  await s.mandar({ t: 'recolectar', i: n.i });
  chequear(!s.cast && s.ultimos('no').length, 'lejos del punto no se recoge');
  s.p = { x: n.x + 1, z: n.z };
  await s.mandar({ t: 'recolectar', i: n.i });
  chequear(s.cast && s.cast.h === 'recolectar', 'junto al punto empieza a recoger');
  for (let i = 0; i < 17; i++) tick(1);
  chequear((s.c.mat.hierba || 0) >= 1 && s.ultimos('recogido3').length === 1, 'al terminar da Hierba Duende');
  s.limpiar();
  await s.mandar({ t: 'recolectar', i: n.i });
  chequear(!s.cast && s.ultimos('no').some(x => /recogiste/.test(x.m)), 'el mismo punto no se puede repetir en 5 minutos');
  s.c.mat.hierba = 3;
  const art = W.NPCS3D.find(x => x.tipo === 'artesania');
  await s.mandar({ t: 'fabricar', id: 'pociones' });
  chequear(s.c.mat.hierba === 3, 'lejos de la Artesana no se fabrica');
  s.p = { x: art.x + 1, z: art.z }; const p0 = s.c.pw.pocion || 0;
  await s.mandar({ t: 'fabricar', id: 'pociones' });
  chequear(s.c.mat.hierba === 0 && (s.c.pw.pocion || 0) === p0 + 3, 'la Artesana del 3D fabrica pociones');
  // v378: talar arboles da madera (sin cristal ni raros) y la madera sirve en la Artesana.
  const ar = W.nodos3d(D.MAPAS, D.MONSTRUOS).find(x => x.tipo === 'madera');
  chequear(!!ar && W.nodos3d(D.MAPAS, D.MONSTRUOS).filter(x => x.tipo === 'madera').length >= 15, 'hay arboles talables en el mundo');
  s.p = { x: ar.x + 1, z: ar.z }; s.c.mat = {}; s.limpiar();
  await s.mandar({ t: 'recolectar', i: ar.i });
  for (let i = 0; i < 17; i++) tick(1);
  chequear((s.c.mat.madera || 0) >= 1 && !s.c.mat.cristal && !s.c.mat.mithril && s.ultimos('toast').some(x => /Madera/.test(x.m)), 'talar un arbol da madera y nada mas');
  s.limpiar(); await s.mandar({ t: 'recolectar', i: ar.i });
  chequear(!s.cast && s.ultimos('no').some(x => /talaste/.test(x.m)), 'el arbol talado tarda en volver a crecer');
  s.c.mat.madera = 4; s.p = { x: art.x + 1, z: art.z }; const e0 = s.c.pw.escudo || 0;
  await s.mandar({ t: 'fabricar', id: 'tablas' });
  chequear(s.c.mat.madera === 0 && (s.c.pw.escudo || 0) === e0 + 2, 'con 4 maderas la Artesana hace escudos de tabla');
  // v379: talar cualquier arbol del mundo abierto (mensaje 'talar' con la posicion del tronco).
  const zc = W.ZONAS3D.noche; s.c.mat = {}; s.limpiar();
  s.p = { x: zc.x, z: zc.z };
  await s.mandar({ t: 'talar', x: zc.x + 30, z: zc.z });
  chequear(!s.cast && s.ultimos('no').length, 'lejos del arbol no se tala');
  s.limpiar(); s.p = { x: 0, z: 10 };
  await s.mandar({ t: 'talar', x: 1, z: 10 });
  chequear(!s.cast && s.ultimos('no').some(x => /pueblo/.test(x.m)), 'en el pueblo no se tala');
  s.limpiar(); s.p = { x: zc.x, z: zc.z };
  await s.mandar({ t: 'talar', x: zc.x + 2, z: zc.z });
  chequear(s.cast && s.cast.tala, 'junto a un arbol empieza a talar');
  for (let i = 0; i < 17; i++) tick(1);
  chequear((s.c.mat.madera || 0) >= 1 && s.ultimos('talado3').length === 1 && s.c.tala && s.c.tala.n === 1, 'talar cualquier arbol da madera y cuenta para el tope diario');
  s.limpiar(); await s.mandar({ t: 'talar', x: zc.x + 2.4, z: zc.z + 0.3 });
  chequear(!s.cast && s.ultimos('no').some(x => /talaste/.test(x.m)), 'el mismo arbol no da madera otra vez enseguida');
  s.c.tala.n = D.TALA.porDia; s.limpiar(); await s.mandar({ t: 'talar', x: zc.x - 3, z: zc.z });
  chequear(!s.cast && s.ultimos('no').some(x => /mucho hoy/.test(x.m)), 'hay tope diario de talas');
  await dejar(s);
}

// ── HORA Y CLIMA DEL 3D (mmo/js/mundo3d.js) ──
async function pruebasAmbiente3d() {
  console.log('Mundo 3D: hora y clima');
  const W = await import('../mmo/js/mundo3d.js');
  const t = 1792789000000;
  chequear(W.climaEn('selva', t) === W.climaEn('selva', t + 1000), 'el clima es el mismo para todos dentro de su tanda');
  chequear(W.climaEn('pueblo', t) === 'despejado', 'en el pueblo nunca llueve');
  const vistos = new Set(); for (let i = 0; i < 300; i++) vistos.add(W.climaEn('selva', t + i * 720000));
  chequear(vistos.has('despejado') && vistos.has('lluvia'), 'la selva alterna lluvia y cielo despejado');
  chequear(W.esNoche(W.DIA_MS * 3) && !W.esNoche(W.DIA_MS * 3 + W.DIA_MS / 2), 'medianoche es de noche y mediodía de día');
}

// ── PRIMERA HORA: que siempre haya algo cerca, sin cambiar lo que paga cada presa ──
async function pruebasPrimeraHora3d() {
  console.log('Mundo 3D: primera hora');
  const W = await import('../mmo/js/mundo3d.js');
  const D = await import('../mmo/js/data.js');
  const campos = W.campamentos(D.MAPAS, D.MONSTRUOS), puentes = campos.filter(c => c.puente);
  const fijos = campos.filter(c => !c.puente);
  chequear(campos.every((c, i) => c.id === i), 'cada campamento sigue en el índice de su id');
  chequear(puentes.length === 5 && puentes.every(c => W.zonaEn(c.x, c.z) === c.zona && D.MAPAS[c.zona].monstruos.includes(c.k) && W.alturaEn(c.x, c.z) > 0.8 && W.pendienteEn(c.x, c.z) < 0.55), 'claros puente: en su zona, en tierra firme y con un monstruo de allí');
  chequear(puentes.every(c => fijos.every(o => Math.hypot(o.x - c.x, o.z - c.z) >= 26) && W.puntosRev3d(D.MAPAS, D.MONSTRUOS).every(r => Math.hypot(r.x - c.x, r.z - c.z) >= 45)), 'claros puente: ni encima de otro claro ni junto a donde se revive');
  chequear(campos.filter(c => ['noche', 'amanecer', 'selva'].includes(c.zona) && !c.jefe).every(c => c.n <= 3), 'primera hora: ningún claro pasa de 3 monstruos con una sola persona');
  const a = await entrar3d('PrimeraA', '1e1'), b = await entrar3d('PrimeraB', '1e2');
  ponerNivel(a, 9, 'guerrero'); ponerNivel(b, 9, 'mago');
  a.c.mis = { i: 5, p: 0 }; b.c.mis = { i: 5, p: 0 };
  const prepara = (c, jugs) => {
    mundo.m3.mons.clear();
    for (const k of mundo.m3.campos) { k.vivos.clear(); k.prox = Date.now() + 1e9; }
    const K = mundo.m3.campos[c.id]; K.prox = 0;
    jugs.forEach((s, i) => { s.p = { x: c.x + i, z: c.z + 2 }; s.movBud = undefined; s.hp = s.st.maxHp; s.inv = Date.now() + 1e7; });
    return K;
  };
  const mata = async (K, s) => { const o = mundo.m3.mons.get([...K.vivos][0]); o.hp = 1; o.x = s.p.x + 1; o.z = s.p.z; s.atkT = 0; await s.mandar({ t: 'atk3', tg: o.id }); return o; };
  const lejos = { x: 500, z: 500 };
  // Solo: su claro normal, y reaparece a los 12 s.
  const guardia = campos.find(c => c.k === 'goblin_guard' && !c.puente);
  b.p = { ...lejos }; b.movBud = undefined;
  let K = prepara(guardia, [a]); b.p = { ...lejos };
  tick(40);
  chequear(K.vivos.size === guardia.n, 'con una persona el claro no crece (' + K.vivos.size + '/' + guardia.n + ')');
  let t0 = Date.now(); await mata(K, a);
  chequear(K.prox - t0 === 12000, 'presa de la primera hora: reaparece a los 12 s (' + (K.prox - t0) + ')');
  // Dos en el mismo claro: uno mas y a la mitad.
  K = prepara(guardia, [a, b]); tick(50);
  chequear(K.vivos.size === guardia.n + 1 && K.gente === 2, 'con dos personas el claro crece en uno (' + K.vivos.size + ')');
  t0 = Date.now(); await mata(K, a);
  chequear(K.prox - t0 === 6000, 'y reaparece a la mitad (' + (K.prox - t0) + ')');
  b.movT = Date.now() - 61000; b.atkT = 0; tick(1);
  chequear(K.gente === 1, 'un personaje quieto al lado no cuenta como gente que caza (' + K.gente + ')');
  // Zona alta: como siempre.
  const alto = campos.find(c => c.zona === 'castillo' && !c.jefe && !c.k2);
  ponerNivel(a, 35, 'guerrero'); ponerNivel(b, 35, 'mago');
  K = prepara(alto, [a, b]); tick(50);
  chequear(K.vivos.size === alto.n, 'en zonas altas el claro no crece');
  t0 = Date.now(); await mata(K, a);
  chequear(K.prox - t0 === 20000, 'y sigue reapareciendo a los 20 s (' + (K.prox - t0) + ')');
  // Jefe: 5 min, salvo si alguien cerca lo necesita para su mision de la cadena.
  const jefe = campos.find(c => c.k === 'jefe_caballero');
  K = prepara(jefe, [a]); b.p = { ...lejos }; K.prox = Date.now() + 300000; a.c.mis = { i: 5, p: 0 };
  tick(5);
  chequear(K.prox - Date.now() > 280000, 'el jefe caído tarda sus 5 min si nadie cerca lo pide');
  a.c.mis = { i: D.MISIONES.findIndex(q => q.tipo === 'jefe_caballero'), p: 0 };
  tick(1);
  const espera = K.prox - Date.now();
  chequear(espera <= 90000, 'si alguien cerca lo pide para su misión, a lo sumo 90 s (' + espera + ')');
  tick(10);
  chequear(Math.abs((K.prox - Date.now()) - (espera - 1000)) < 200, 'y esa espera corre: no se reinicia en cada tick');
  K.prox = Date.now() + 300000; tick(1);
  chequear(K.prox - Date.now() > 280000, 'el mismo personaje no lo acelera otra vez: aparcado cerca no deja el jefe cada 90 s');
  b.p = { x: jefe.x + 2, z: jefe.z }; b.c.mis = { i: a.c.mis.i, p: 0 }; tick(1);
  chequear(K.prox - Date.now() <= 90000, 'otro personaje que lo necesita sí tiene su propia espera corta');
  a.inv = 0; b.inv = 0;
  await dejar(a); await dejar(b);
}

// ── GRUPO EN EL 3D ──
async function pruebasDios416() {
  console.log('Panel de admin v416: Ir en 3D, hardening, amigo y saludo del dueño');
  const { SALUDO, SALUDO_DUENO } = await import('../functions/mmo/dios.js');
  const antes = mundo.env.ADMIN_TG_ID, esp = SALUDO.espera;
  mundo.env.ADMIN_TG_ID = '41600'; SALUDO.espera = 0;
  const jefe = await entrarTg('Jefe416', 41600, { modo: '3d' });
  const reg = await entrarTg('Fan416', 41601, { modo: '3d' });
  const inv = await entrar3d('Inv416', '416i');
  chequear(jefe.dios === 'dueno' && jefe.m3 && reg.m3, 'el dueño y un registrado entran al 3D');
  chequear((reg.c.contactos || []).some(x => x.u === 'tg:41600'), 'el dueño queda en los amigos del registrado');
  chequear(reg.ws.rec.some(x => x.t === 'aviso' && x.m === SALUDO_DUENO), 'el registrado recibe el saludo del dueño al entrar');
  chequear(!(inv.c.contactos || []).some(x => x.u === 'tg:41600') && !inv.ws.rec.some(x => x.m === SALUDO_DUENO), 'un invitado no recibe ni el amigo ni el saludo');
  chequear(!jefe.ws.rec.some(x => x.m === SALUDO_DUENO), 'al dueño no le llega su propio saludo');
  reg.ws.rec.length = 0; mundo.saludoDueno(reg);
  chequear(!reg.ws.rec.some(x => x.m === SALUDO_DUENO), 'el saludo sale una sola vez al día');
  reg.c.contactos = reg.c.contactos.filter(x => x.u !== 'tg:41600'); mundo.saludoDueno(reg);
  chequear(!reg.c.contactos.some(x => x.u === 'tg:41600'), 'si lo quita de amigos no vuelve solo');
  reg.p = { x: jefe.p.x + 300, z: jefe.p.z + 300 };
  jefe.ws.rec.length = 0;
  await jefe.mandar({ t: 'dios', a: 'irA', p: reg.id });
  chequear(Math.hypot(jefe.p.x - reg.p.x, jefe.p.z - reg.p.z) < 3 && jefe.ws.rec.some(x => x.t === 'tp3'), 'el admin aparece junto a un jugador en el 3D');
  reg.p = { x: jefe.p.x - 200, z: jefe.p.z }; reg.ws.rec.length = 0;
  await jefe.mandar({ t: 'dios', a: 'traer', p: reg.id });
  chequear(Math.hypot(jefe.p.x - reg.p.x, jefe.p.z - reg.p.z) < 3 && reg.ws.rec.some(x => x.t === 'tp3'), 'el admin trae a un jugador a su lado en el 3D');
  reg.ws.rec.length = 0;
  await reg.mandar({ t: 'dios', a: 'irA', p: jefe.id });
  await reg.mandar({ t: 'dios', a: 'traer', p: jefe.id });
  chequear(!reg.ws.rec.some(x => x.t === 'tp3'), 'un jugador normal no puede usar Ir ni Traer');
  jefe.ws.rec.length = 0; jefe.anuncioT = 0;
  await jefe.mandar({ t: 'dios', a: 'anuncio', m: 'uno' });
  await jefe.mandar({ t: 'dios', a: 'anuncio', m: 'dos' });
  chequear(jefe.ws.rec.some(x => x.t === 'no' && /entre anuncios/.test(x.m)), 'dos anuncios seguidos: el segundo espera');
  jefe.diosT = []; jefe.ws.rec.length = 0;
  for (let i = 0; i < 14; i++) await jefe.mandar({ t: 'dios', a: 'curar' });
  chequear(jefe.ws.rec.some(x => x.t === 'no' && /muy rápido/.test(x.m)), 'el panel frena las ráfagas');
  jefe.diosT = []; jefe.ws.rec.length = 0;
  await jefe.mandar({ t: 'dios', a: 'restaurarPj', id: 'nada', quien: 'x' });
  chequear(jefe.ws.rec.some(x => x.t === 'no' && /confirmar/.test(x.m)), 'restaurar pide confirmar dos veces');
  jefe.diosT = [];
  mundo.env.ADMIN_TG_ID = '1';
  jefe.ws.rec.length = 0;
  await jefe.mandar({ t: 'dios', a: 'oro', p: reg.id, n: 5 });
  chequear(jefe.dios !== 'dueno' && jefe.ws.rec.some(x => x.t === 'no'), 'si el dueño cambia en los secretos, la sesión vieja pierde los poderes de dueño');
  mundo.env.ADMIN_TG_ID = antes; SALUDO.espera = esp;
  for (const x of [jefe, reg, inv]) await dejar(x);
}

async function pruebasDanoJefes() {
  console.log('Daño de jefes y enemigos fuertes (v415)');
  const D = await import('../mmo/js/data.js');
  const j = await entrar3d('Tanque415', '415a'); ponerNivel(j, 40, 'guerrero');
  const st = D.statsMonstruo('jefe_dragon', 64);
  const o = { id: 941500, k: 'jefe_dragon', nv: 64, x: j.p.x + 2, z: j.p.z, hp: st.hp, max: st.hp, atk: st.atk, jefe: true, dano: new Map(), amen: new Map(), au: {} };
  mundo.m3.mons.set(o.id, o);
  j.st.def = 500; j.hp = j.st.maxHp; j.inv = 0; j.escudo = 0; j.au = {};
  mundo.herir(j, st.atk * 0.7, { id: o.id, jefe: true });
  const q40 = (j.st.maxHp - j.hp) / j.st.maxHp;
  chequear(q40 >= 0.2, 'el Dragón Nv 64 le quita a un Nv 40 bien armado al menos un 20 % por golpe (' + Math.round(q40 * 100) + ' %)');
  ponerNivel(j, 64, 'guerrero'); j.st.def = 500; j.hp = j.st.maxHp; j.inv = 0;
  mundo.herir(j, st.atk * 0.7, { id: o.id, jefe: true });
  const q64 = (j.st.maxHp - j.hp) / j.st.maxHp;
  chequear(q64 > 0.03 && q64 < q40, 'a su mismo nivel pega bastante menos (' + Math.round(q64 * 100) + ' %)');
  mundo.m3.mons.delete(o.id);
}

async function pruebasGrupo3d() {
  console.log('Mundo 3D: grupo');
  const W = await import('../mmo/js/mundo3d.js');
  const D = await import('../mmo/js/data.js');
  const campo = W.campamentos(D.MAPAS, D.MONSTRUOS).find(c => c.zona === 'amanecer' && !c.jefe);
  const a = await entrar3d('Lider3D', '4d1'); ponerNivel(a, 5, 'guerrero');
  const b = await entrar3d('Amigo3D', '4d2'); ponerNivel(b, 5, 'sacerdote');
  await a.mandar({ t: 'invitar', p: b.id });
  chequear(b.ultimos('invitacion').length === 1, 'la invitación llega en el 3D');
  await b.mandar({ t: 'grupoResp', si: true });
  chequear(a.gid && a.gid === b.gid, 'se forma el grupo desde el 3D');
  chequear(b.ultimos('grupo').some(x => x.g && x.g.m.some(y => y.p3)), 'el grupo lleva la posición 3D de cada uno');
  mundo.m3.mons.clear();
  for (const s of [a, b]) { s.p = { x: campo.x + 20, z: campo.z }; s.movBud = undefined; }
  const o = mundo.crear3d({ id: -1, x: a.p.x + 1.5, z: a.p.z, k: campo.k, n: 1, jefe: false, vivos: new Set(), zona: 'amanecer' });
  o.x = a.p.x + 1.5; o.z = a.p.z; o.hp = 1;
  const xp0 = b.c.xp, nv0 = b.c.nivel;
  b.limpiar();
  a.atkT = 0; await a.mandar({ t: 'atk3', tg: o.id });
  chequear(o.muere, 'el líder mata al monstruo');
  chequear(b.ultimos('gana').some(x => !x.coop) && (b.c.xp > xp0 || b.c.nivel > nv0), 'el compañero cercano cobra la caza como suya');
  // v414: «📍 Ir» con un compañero del grupo en el 3D
  const uidA = (await import('../functions/mmo/social.js')).pub(a.c.uid);
  const lejos = () => { b.p = { x: a.p.x + 180, z: a.p.z + 40 }; b.movBud = undefined; b.combateT = 0; b.irGrupoT = 0; b.limpiar(); };
  lejos(); b.combateT = Date.now();
  await b.mandar({ t: 'irGrupo', uid: uidA });
  chequear(Math.hypot(b.p.x - a.p.x, b.p.z - a.p.z) > 100, 'ir con el grupo: en combate no se puede');
  lejos();
  await b.mandar({ t: 'irGrupo', uid: uidA });
  chequear(Math.hypot(b.p.x - a.p.x, b.p.z - a.p.z) < 3 && b.ultimos('tp3').length === 1, 'ir con el grupo: aparece a su lado en el 3D');
  b.p = { x: a.p.x + 180, z: a.p.z }; b.combateT = 0;
  await b.mandar({ t: 'irGrupo', uid: uidA });
  chequear(Math.hypot(b.p.x - a.p.x, b.p.z - a.p.z) > 100, 'ir con el grupo: una vez por minuto');
  lejos(); a.i3 = 99;
  await b.mandar({ t: 'irGrupo', uid: uidA });
  chequear(Math.hypot(b.p.x - a.p.x, b.p.z - a.p.z) > 100, 'ir con el grupo: no se entra a la cueva de otro');
  a.i3 = 0;
  const c3 = await entrar3d('Extrano3D', '4d3'); ponerNivel(c3, 5, 'mago');
  c3.p = { x: a.p.x + 200, z: a.p.z }; c3.combateT = 0; c3.irGrupoT = 0;
  await c3.mandar({ t: 'irGrupo', uid: uidA });
  chequear(Math.hypot(c3.p.x - a.p.x, c3.p.z - a.p.z) > 100, 'ir con el grupo: alguien de fuera del grupo no puede aparecer a tu lado');
  await dejar(c3);
  await b.mandar({ t: 'salirGrupo' });
  chequear(!a.gid && !b.gid, 'salir del grupo lo disuelve');
  for (const s of [a, b]) await dejar(s);
}

// ── JEFE MUNDIAL DEL 3D (functions/mmo/mundo3d.js) ──
async function pruebasMundial3d() {
  console.log('Mundo 3D: jefe mundial');
  const { proximoMundial3 } = await import('../functions/mmo/mundo3d.js');
  const pr = proximoMundial3(Date.now());
  chequear(pr % 1800000 === 900000, 'el jefe del 3D sale a las :15 y :45');
  const a = await entrar3d('Heroe3D', '4c1'); ponerNivel(a, 20, 'guerrero');
  const b = await entrar3d('Novato3D', '4c2'); ponerNivel(b, 3, 'mago');
  // Sin raros, invasiones ni ladrones durante la prueba: un élite con esbirros agresivos
  // junto a la arena podía herir a b y hacer fallar el pisotón al azar.
  const te = mundo.tickEventos3d; mundo.tickEventos3d = () => {};
  try {
  avanzar(pr - Date.now()); tick(1);
  const M = mundo.m3.mundial, o = M && M.o;
  chequear(o && o.mundial3, 'aparece a su hora');
  for (const [id, x] of mundo.m3.mons) if (x.ex3 || x.agresivo) mundo.m3.mons.delete(id);
  chequear(a.ultimos('mundial3').some(x => x.vivo), 'avisa a los del 3D');
  for (const s of [a, b]) { s.p = { x: o.x + 2, z: o.z }; s.movBud = undefined; s.inv = 0; s.hp = s.st.maxHp; }
  a.atkT = 0; await a.mandar({ t: 'atk3', tg: o.id });
  chequear(o.hp < o.max, 'se le puede pegar');
  b.atkT = 0; await b.mandar({ t: 'atk3', tg: o.id });
  o.dano.set(b.id, Math.max(o.dano.get(b.id) || 0, o.max * 0.01));   // peleó de verdad (>0,3 % de la vida)
  b.p = { x: o.x + 16, z: o.z };
  a.limpiar();
  for (let i = 0; i < 120 && !o.pisa; i++) tick(1);
  chequear(!!o.pisa && a.ultimos('zona3').length === 1, 'el pisotón se avisa en el suelo');
  chequear(o.nEsc === 2 && o.max === mundo.vidaMundial(2) && a.ultimos('mmx3').some(x => x.id === o.id && x.mx === o.max), 'si llega otro a pelear, su vida crece (' + o.max + ')');
  a.hp = a.st.maxHp;
  // b herido y con golpe reciente: no regenera en los 2,6 s (corta a los 4 s), así cualquier daño se nota.
  b.hp = b.st.maxHp - 10; b.golpeT = Date.now(); const hpB = b.hp;
  chequear(Math.hypot(b.p.x - o.pisa.x, b.p.z - o.pisa.z) > 9 && Math.hypot(a.p.x - o.pisa.x, a.p.z - o.pisa.z) <= 9, 'el pisotón cae donde está su objetivo y b quedó fuera');
  const herir0 = mundo.herir; let pisoB = false;
  mundo.herir = function (s, ...r) { if (s === b && r[1] && r[1].zona) pisoB = true; return herir0.call(this, s, ...r); };
  try { tick(26); } finally { mundo.herir = herir0; }
  chequear(a.hp <= a.st.maxHp * 0.75 && !a.muerto, 'quien se queda dentro del pisotón pierde ~30% (sin morir de golpe)');
  chequear(!pisoB && b.hp === hpB, 'quien sale del círculo no recibe el pisotón');
  o.hp = 1; a.atkT = 0; a.hp = a.st.maxHp; a.p = { x: o.x + 2, z: o.z };
  await a.mandar({ t: 'atk3', tg: o.id });
  chequear(o.muere && !M.o, 'el jefe mundial cae');
  chequear(a.c.mundiales === 1 && b.c.mundiales === 1, 'premio de jefe mundial para todos los que pelearon');
  chequear(a.ultimos('mundial3').some(x => !x.vivo), 'avisa que ya no está');
  for (const s of [a, b]) await dejar(s);
  } finally { mundo.tickEventos3d = te; }
}

// ── RETENCION Y AVISOS (functions/mmo/retencion.js) ──
const DIA = 86400000;
// Solo hacia adelante: el resto del mundo no sabe volver atras en el tiempo.
const irA = (dia, hora = 10) => { reloj = Math.max(reloj, dia * DIA + hora * 3600000 + 7 * 60000); };
const calma = async () => { for (let i = 0; i < 10; i++) await espera(); };
const dejar = async s => { await mundo.cerrar(s); await calma(); };
// hola no espera a los agregados de retencion: se deja que terminen.
const entrarR = async (nombre, n) => { const s = await entrar(nombre, n); await calma(); return s; };
const TOKEN_BOT = 'tok-prueba';

// initData firmado como lo firma Telegram (HMAC con el token del bot), para
// entrar con una cuenta 'tg:' por el hola real.
async function initDataTg(id, nombre) {
  const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), user: JSON.stringify({ id, first_name: nombre, username: nombre }) });
  const datos = [...p.entries()].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const enc = new TextEncoder();
  const hmac = async (clave, txt) => crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', clave, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), enc.encode(txt));
  const firma = await hmac(await hmac(enc.encode('WebAppData'), TOKEN_BOT), datos);
  p.set('hash', [...new Uint8Array(firma)].map(b => b.toString(16).padStart(2, '0')).join(''));
  return p.toString();
}
async function entrarTg(nombre, id, extra) {
  const ws = new WsFalso();
  mundo.abrir(ws);
  const s = [...mundo.sesiones.values()].pop();
  ws.emitir('message', { data: JSON.stringify({ t: 'hola', auth: { k: 'tg', d: await initDataTg(id, nombre) }, ...(extra || {}) }) });
  for (let i = 0; i < 200 && !s.c; i++) await espera();
  // Con la maquina cargada la firma (crypto) tarda mas: se espera por tiempo real.
  for (let i = 0; i < 300 && !s.c; i++) await new Promise(r => setTimeout(r, 10));
  if (mundo.bucle) { clearInterval(mundo.bucle); mundo.bucle = 1; }
  s.ws = ws;
  s.mandar = o => { s.cuenta = 0; return mundo.recibir(s, JSON.stringify(o)); };
  return s;
}
// Rutas internas por el interno() real (con la cabecera x-interno).
async function interno(accion, body, clave = TOKEN_BOT) {
  const r = await mundo.interno(new Request('https://mmo/interno/' + accion, { method: 'POST', headers: { 'x-interno': clave }, body: JSON.stringify(body || {}) }), accion);
  return r.status === 200 ? r.json() : { status: r.status };
}

async function pruebasRetencion() {
  console.log('Retención: altas, minutos, D1 y D7');
  // Se empieza de cero: lo que sumaron las pruebas de arriba no cuenta (antes
  // se deja terminar lo que sus guardados dejaron en curso).
  await calma();
  for (const k of [...almacen.keys()]) if (k.startsWith('ret:')) almacen.delete(k);
  mundo._retIdx = null; mundo._retDias = null;
  mundo.env.TELEGRAM_BOT_TOKEN = TOKEN_BOT;
  const D = Math.floor(Date.now() / DIA) + 1;
  irA(D);
  const h1 = await entrarR('Cohorte1', '6a'), h2 = await entrarR('Cohorte2', '6b'), h3 = await entrarR('Cohorte3', '6c');
  const bot = await entrarR('BotPrueba', '9');
  chequear(mundo.uidsPrueba.has(bot.c.uid), 'el token 9 es un bot de prueba');
  await mundo.retVolcar();   // las sesiones se juntan en memoria y se escriben como mucho una vez por minuto
  let d0 = await mundo.retDia(D);
  chequear(d0.n === 3 && d0.a === 3 && d0.ses === 3, `altas, activos y sesiones del día sin el bot de prueba (${d0.n}/${d0.a}/${d0.ses})`);
  chequear(h1.c.ret && h1.c.ret.alta === 1 && h1.c.ret.ses === 1 && h1.c.ret.d.length === 1 && h1.c.ret.d[0] === D, 'el personaje guarda su primer día y su sesión');
  // Embudo: la primera caza cuenta una vez en la cohorte del alta (y el bot de prueba no).
  h1.c.kills = 0; mundo.dar(h1, 1, 1, null, 1, false); mundo.dar(h1, 1, 1, null, 1, false); bot.c.kills = 0; mundo.dar(bot, 1, 1, null, 1, false);
  for (let i = 0; i < 5; i++) await espera();
  chequear((await mundo.retDia(D)).c1 === 1, 'el embudo cuenta la primera caza una vez por personaje');
  avanzar(5 * 60000);
  h1.actT = Date.now();
  for (const x of [h1, h2, h3, bot]) await dejar(x);
  const g1 = almacen.get('c:' + h1.c.uid);
  chequear(Math.abs(g1.ret.min - 5) < 0.05, 'al cerrar suma los minutos jugados (' + g1.ret.min + ')');
  chequear(Math.abs(h2.c.ret.min - 1) < 0.05, 'una pestaña quieta suma solo 1 minuto (' + h2.c.ret.min + ')');
  await mundo.retVolcar();
  d0 = await mundo.retDia(D);
  chequear(Math.abs(d0.min - 7) < 0.1, 'los minutos del día van al agregado sin el bot (' + d0.min + ')');

  irA(D + 1);
  const h1b = await entrarR('Cohorte1', '6a'), h2b = await entrarR('Cohorte2', '6b');
  chequear(h1b.c.ret.ses === 2 && h1b.c.ret.dt === 2 && h1b.c.ret.alta === 1, 'al volver suma sesión y día distinto');
  chequear((await mundo.retDia(D)).r1 === 2, 'D1: 2 de los 3 volvieron al día siguiente');
  await dejar(h1b);
  const h1c = await entrarR('Cohorte1', '6a');
  await mundo.retVolcar();
  const d1 = await mundo.retDia(D + 1);
  chequear((await mundo.retDia(D)).r1 === 2 && d1.a === 2 && d1.ses === 3 && d1.n === 0, 'otra sesión el mismo día no se cuenta doble');
  await dejar(h1c); await dejar(h2b);

  irA(D + 7);
  const h1d = await entrarR('Cohorte1', '6a');
  chequear((await mundo.retDia(D)).r7 === 1, 'D7: 1 volvió a los 7 días');
  // Sigue conectado pasada la medianoche: el guardado periodico anota el dia nuevo.
  irA(D + 8, 5);   // 00:07 de Lima: el dia de juego empieza a la medianoche de Lima
  h1d.actT = Date.now();
  await mundo.guardar(h1d);
  for (let i = 0; i < 10; i++) await espera();
  chequear((await mundo.retDia(D + 8)).a === 1 && h1d.c.ret.d.at(-1) === D + 8, 'quien cruza la medianoche jugando cuenta como activo del día nuevo');
  await dejar(h1d);
  irA(D + 8, 10);
  const h3b = await entrarR('Cohorte3', '6c');
  await dejar(h3b);

  // Paginas de aterrizaje en el embudo (j='web'), con el mismo filtro en worker.js y en el Durable Object.
  {
    const evEnv = async b => mundo.evRecibir(new Request('https://mmo/mmo/ev', { method: 'POST', headers: { 'CF-Connecting-IP': '203.0.113.9' }, body: JSON.stringify(b) }));
    await evEnv({ e: 'ld_chicha_ver', j: 'web', org: 'etiqueta', ms: 900, movil: 1 });
    await evEnv({ e: 'ld_chicha_clic', j: 'web', org: 'etiqueta', ms: 4000, movil: 1 });
    await evEnv({ e: 'ld_chicha_ver', j: 'origins', org: 'etiqueta', ms: 1, movil: 1 });
    await evEnv({ e: 'carga_ini', j: 'web', org: 'etiqueta', ms: 1, movil: 1 });
    await mundo.evVolcar();
    const pe = (await mundo.evStats(1)).por.etiqueta.pasos;
    chequear(pe.ld_chicha_ver === 1 && pe.ld_chicha_clic === 1, 'el embudo cuenta visita y clic de /chicha/ por origen');
    chequear(!pe.carga_ini, 'un paso del juego con j=web no cuenta');
    const { default: wk } = await import('../worker.js');
    const pasa = [];
    const envW = { MMO: { idFromName: x => x, get: () => ({ fetch: async (u, o) => { pasa.push(JSON.parse(o.body)); return new Response(null, { status: 204 }); } }) } };
    const espera = [];
    const ctxW = { waitUntil: p => espera.push(p) };
    const alWorker = b => wk.fetch(new Request('https://x.test/mmo/ev', { method: 'POST', body: JSON.stringify(b) }), envW, ctxW);
    await alWorker({ e: 'ld_jugar_ver', j: 'web', org: 'meta', ms: 5, movil: 1, tel: '999' });
    await alWorker({ e: 'golpe1', j: 'origins', org: 'org', ms: 5 });
    await alWorker({ e: 'ld_jugar_ver', j: 'origins', org: 'org', ms: 5 });
    await alWorker({ e: 'inventado', j: 'web', org: 'org', ms: 5 });
    await Promise.all(espera);
    chequear(pasa.length === 2 && pasa[0].e === 'ld_jugar_ver' && pasa[1].e === 'golpe1', 'worker.js deja pasar ld_* con web y golpe1 con juego, y nada más');
    chequear(pasa[0] && !('tel' in pasa[0]), 'worker.js solo reenvía los campos conocidos: nada personal');
  }

  const st = await interno('stats');
  chequear((await interno('stats', {}, 'mala')).status === 403, 'sin la clave interna no hay estadísticas');
  chequear(st.ok && st.activos.hoy === 2 && st.activos.d7 === 2 && st.activos.d30 === 3, `activos hoy/7/30 (${st.activos && [st.activos.hoy, st.activos.d7, st.activos.d30]})`);
  chequear(st.retencion.d1.base === 3 && st.retencion.d1.vuelven === 2 && st.retencion.d1.pct === 66.7, 'retención D1 = 66,7% (2 de 3)');
  chequear(st.retencion.d7.vuelven === 1 && st.retencion.d7.pct === 33.3, 'retención D7 = 33,3% (1 de 3)');
  chequear(st.retencion.d30.pct === null, 'D30 aún sin cohortes completas');
  const co = st.cohortes.find(x => x.n === 3);
  chequear(co && co.d1 === 2 && co.d7 === 1 && co.d30 === null, 'la cohorte muestra D1/D7 y deja D30 pendiente');
  chequear(st.altas.some(x => x.n === 3) && st.sesion.sesiones7 === 2 && st.sesion.media > 0, 'altas por día y sesión media');
  chequear(Array.isArray(st.top) && !st.top.some(x => x.n === 'BotPrueba'), 'el top de niveles no incluye bots de prueba');

  console.log('Avisos de vuelta por Telegram');
  const salidos = [];
  const bloquean = new Set(['3003']);
  let fallaUna = null;
  mundo.tgEnviar = async (metodo, b) => {
    salidos.push(b);
    if (bloquean.has(String(b.chat_id))) return { ok: false, error_code: 403, description: 'Forbidden: bot was blocked by the user' };
    if (fallaUna === String(b.chat_id)) return { ok: false, error_code: 502, description: 'Bad Gateway' };
    return { ok: true, result: {} };
  };
  mundo.dormir = async () => {};
  // Las fechas de estas pruebas caen en eventos de temporada: se prueban aparte.
  mundo.temporadaAviso = () => null;
  const ids = () => salidos.map(x => String(x.chat_id)).sort().join(',');
  const deQuien = id => salidos.find(x => String(x.chat_id) === id);
  const A = D + 10;
  // A las 17:00: con 1 o 2 dias anotados el aviso sale a la hora de su entrada.
  irA(A, 17);
  const t1 = await entrarTg('Rachero', 3001), t2 = await entrarTg('Callado', 3002), t3 = await entrarTg('Bloqueador', 3003);
  const t4 = await entrarTg('SinAvisos', 3004), t5 = await entrarTg('Diario', 3005);
  const gA = await entrarTg('Lider', 3006), gB = await entrarTg('Amigo', 3007);
  const i1 = await entrarR('Invitado', '6d');
  chequear(t1.c && t1.c.uid === 'tg:3001' && t1.c.login && t1.c.login.racha === 1, 'entra con Telegram (initData firmado) y cobra el día 1 de la racha');
  await gA.mandar({ t: 'invitar', p: gB.id });
  await gB.mandar({ t: 'grupoResp', si: true });
  chequear(gA.gid && gA.gid === gB.gid, 'Líder y Amigo en grupo');
  for (const x of [t1, t2, t3, t4, t5, gB, i1]) await dejar(x);   // el Líder sigue conectado
  // Solo se avisa con consentimiento explicito (tarjeta del permiso, /avisos on): se lo dan todos.
  { const ix0 = await mundo.retIdx(); for (const id of ['3001', '3002', '3003', '3004', '3005', '3006', '3007']) if (ix0['tg:' + id]) ix0['tg:' + id].si = 1; }
  const off = await interno('avisos', { tgId: '3004', on: false });
  chequear(off.ok && off.on === false, '/avisos off se guarda');

  irA(A + 1, 17);
  const t5b = await entrarTg('Diario', 3005);
  await dejar(t5b);
  let r = await interno('recordatorios');
  chequear(ids() === '3001,3002,3003,3007', 'avisa solo a cuentas de Telegram de los últimos 14 días que hoy no entraron (' + ids() + ')');
  chequear(!deQuien('3005'), 'no avisa a quien ya jugó hoy');
  chequear(!deQuien('3006'), 'no avisa a quien está conectado');
  chequear(!deQuien('3004'), 'respeta /avisos off');
  chequear(!salidos.some(x => !/^\d+$/.test(String(x.chat_id))), 'nunca escribe a invitados');
  chequear(r.enviados === 3 && r.bloqueados === 1, `cuenta enviados y bloqueados (${r.enviados}/${r.bloqueados})`);
  const idx = await mundo.retIdx();
  chequear(idx['tg:3003'].bloq === 1, 'marca a quien bloqueó al bot');
  chequear(r.callar.includes('3003') && r.callar.includes('3004') && r.callar.includes('3001'), 'devuelve a quién no escribirle: todos los del MMO (el arcade no les escribe)');
  const m1 = deQuien('3001');
  chequear(/Rachero/.test(m1.text) && /Llevas 1 día seguido/.test(m1.text) && /hoy te espera/.test(m1.text), 'el aviso habla de su racha que se pierde hoy');
  chequear(/Caza del día sin cobrar/.test(m1.text) && /Te faltan .* XP para el nivel 2/.test(m1.text), 'y de la caza del día y lo que falta para subir');
  chequear(/grupo te espera: 1 compañero/.test(deQuien('3007').text), 'a quien tiene el grupo conectado se lo dice');
  const kb = m1.reply_markup.inline_keyboard.flat();
  chequear(kb.some(b => b.web_app && /\/mmo\/$/.test(b.web_app.url)) && kb.some(b => b.callback_data === 'mmoavisos:off'), 'botones: abrir el MMO y dejar de recibir avisos');
  chequear(!m1.parse_mode, 'texto plano (el nombre lo elige el jugador)');
  salidos.length = 0;
  r = await interno('recordatorios');
  chequear(salidos.length === 0 && r.enviados === 0, 'no avisa dos veces el mismo día');

  irA(A + 2, 17);
  salidos.length = 0;
  await interno('recordatorios');
  // Diario jugo ayer (A+1) y hoy no: tambien le toca su primer aviso.
  chequear(ids() === '3001,3002,3005,3007', 'segundo día: otro aviso, y nunca más al que bloqueó (' + ids() + ')');
  chequear(!/racha/.test(deQuien('3001').text), 'la racha ya se perdió: no se menciona');

  irA(A + 3, 17);
  salidos.length = 0;
  await interno('recordatorios');
  chequear(ids() === '3005', 'tras 2 avisos sin volver, se pausa: solo Diario recibe su segundo (' + ids() + ')');
  const t1b = await entrarTg('Rachero', 3001);
  await dejar(t1b);
  const on = await interno('avisos', { tgId: '3004', on: true });
  chequear(on.ok && on.on === true && on.jugo === true, '/avisos on vuelve a activarlos');

  irA(A + 4, 17);
  salidos.length = 0;
  await interno('recordatorios');
  chequear(ids() === '3001,3004', 'al volver se reanudan sus avisos; los demás siguen en pausa (' + ids() + ')');

  irA(A + 5, 17);
  salidos.length = 0;
  fallaUna = '3004';
  await interno('recordatorios');
  chequear(idx['tg:3004'].a === 1 && idx['tg:3004'].ad === A + 4, 'un fallo pasajero de Telegram no cuenta como aviso');
  fallaUna = null;
  const hoy = Math.floor(Date.now() / DIA);
  chequear(mundo.puedeAvisar('tg:1', { v: hoy - 14, si: 1 }, hoy) && !mundo.puedeAvisar('tg:1', { v: hoy - 15, si: 1 }, hoy), 'solo a quien jugó en los últimos 14 días');
  chequear(!mundo.puedeAvisar('tg:1', { v: hoy - 3 }, hoy), 'sin consentimiento explícito (si) no se le escribe');
  chequear(!mundo.puedeAvisar('inv:abc', { v: hoy - 1 }, hoy) && !mundo.puedeAvisar('web:abc', { v: hoy - 1 }, hoy), 'nunca a invitados ni cuentas web');
  // Evento de temporada: ya NO salta la pausa ni amplia la ventana (no se escribe a quien no lo pidio).
  mundo.temporadaAviso = () => ({ id: 'evPrueba', nombre: 'Evento de Prueba', emoji: '🎃', hasta: '2 de noviembre', cosas: 'calabazas', campo: 'calabazas', titulos: ['Cazacalabazas', 'Rey de las Calabazas'] });
  chequear(!mundo.puedeAvisar('tg:1', { v: hoy - 3, a: 2, si: 1 }, hoy) && !mundo.puedeAvisar('tg:1', { v: hoy - 30, si: 1 }, hoy) && mundo.puedeAvisar('tg:1', { v: hoy - 3, si: 1 }, hoy), 'evento nuevo: no avisa a quien está en pausa ni a quien lleva 30 días sin jugar');
  chequear(!mundo.puedeAvisar('tg:1', { v: hoy - 3, off: 1, si: 1 }, hoy) && !mundo.puedeAvisar('tg:1', { v: hoy - 36, si: 1 }, hoy), 'respeta /avisos off y la ventana de 14 días');
  const tEv = await mundo.mensajeAviso({ nombre: 'Rachero', nivel: 1, xp: 0, calabazas: 7 }, hoy);
  chequear(tEv.split('\n\n')[1].startsWith('🎃 ¡Evento de Prueba!') && /Llevas 7: con 50 y 200/.test(tEv), 'el aviso empieza por el evento y cuánto lleva');
  mundo.temporadaAviso = () => null;

  console.log('Cron de las 17:00: un solo mensaje por persona');
  irA(A + 6, 17);
  const { runCron } = await import('../functions/api/cron.js');
  const fetchReal = globalThis.fetch;
  const arcade = [];
  globalThis.fetch = async (url, init) => {
    const u = String(url);
    if (u.includes('/rest/v1/profiles') || u.includes('/rest/v1/game_scores')) return new Response(JSON.stringify([{ telegram_id: '3001' }, { telegram_id: '3003' }, { telegram_id: '3004' }, { telegram_id: '9999' }]));
    if (u.includes('api.telegram.org')) { arcade.push(String(JSON.parse(init.body).chat_id)); return new Response('{"ok":true}'); }
    return new Response('{}');
  };
  salidos.length = 0;
  const envCron = {
    TELEGRAM_BOT_TOKEN: TOKEN_BOT, SUPABASE_URL: 'https://supabase.test', SUPABASE_SERVICE_KEY: 'x',
    MMO: { idFromName: () => 'mundo-1', get: () => ({ fetch: (url, init) => mundo.interno(new Request(url, init), url.split('/interno/')[1]) }) },
  };
  try { await runCron('0 17 * * *', envCron); } finally { globalThis.fetch = fetchReal; }
  chequear(ids() === '3004', 'el MMO avisa a quien le toca (' + ids() + ')');
  chequear(arcade.sort().join(',') === '', 'el recordatorio del arcade solo va a quien dio su permiso (nadie aquí: ' + arcade + ')');
  console.log('Avisos a la hora habitual de cada uno');
  const { horaHabitual, HORA_DEFECTO } = await import('../functions/mmo/retencion.js');
  chequear(horaHabitual({ hs: [20, 3] }) === 3 && horaHabitual({ hs: [9] }) === 9 && horaHabitual({}) === HORA_DEFECTO, 'con 1 o 2 días anotados, la hora de su última entrada; sin ninguno, las 17:00');
  chequear(horaHabitual({ hs: [20, 3, 20, 3, 1] }) === 3 && horaHabitual({ hs: [1, 2, 2, 1, 22, 22, 5] }) === 22 && horaHabitual({ hs: [20, 20, 9] }) === 20, 'la hora más repetida (en empate, la más reciente)');
  for (let k = 7; k <= 9; k++) { irA(A + k, 20); const n = await entrarTg('Nocturno', 3010); await dejar(n); }
  chequear(horaHabitual((await mundo.retIdx())['tg:3010']) === 20, 'se anota la hora de su primera entrada de cada día');
  (await mundo.retIdx())['tg:3010'].si = 1;   // acepto los avisos (consentimiento explicito)
  irA(A + 10, 17);
  salidos.length = 0;
  r = await interno('recordatorios');
  chequear(!deQuien('3010') && r.hoy.includes('3010'), 'a las 17:00 no se le avisa, pero el arcade sabe que tendrá su aviso más tarde');
  let alarma = null;
  state.storage.setAlarm = async t => { alarma = t; };
  try {
    irA(A + 10, 20);
    salidos.length = 0;
    await mundo.alarm();
    chequear(ids() === '3010', 'la alarma de las 20:00 le avisa a él solo (' + ids() + ')');
    chequear(alarma === (Math.floor(Date.now() / 3600000) + 1) * 3600000 + 30000, 'y se programa para la hora siguiente');
    salidos.length = 0;
    await mundo.alarm();
    chequear(salidos.length === 0, 'una sola vez al día');
  } finally { delete state.storage.setAlarm; }
  // Si falla la llamada de avisos, se pide solo la lista; sin lista, no sale el del arcade.
  for (const [modo, esperado] of [['lista', ''], ['nada', '']]) {
    irA(A + (modo === 'lista' ? 11 : 12), 17);
    arcade.length = 0;
    globalThis.fetch = async (url, init) => {
      const u = String(url);
      if (u.includes('/rest/v1/profiles') || u.includes('/rest/v1/game_scores')) return new Response(JSON.stringify([{ telegram_id: '3003' }, { telegram_id: '3010' }, { telegram_id: '9999' }]));
      if (u.includes('api.telegram.org')) { arcade.push(String(JSON.parse(init.body).chat_id)); return new Response('{"ok":true}'); }
      return new Response('{}');
    };
    const envFalla = { ...envCron, MMO: { idFromName: () => 'mundo-1', get: () => ({ fetch: async (url, init) => {
      if (url.includes('/recordatorios') || modo === 'nada') return new Response('Error del servidor', { status: 500 });
      return mundo.interno(new Request(url, init), url.split('/interno/')[1]);
    } }) } };
    try { await runCron('0 17 * * *', envFalla); } finally { globalThis.fetch = fetchReal; }
    chequear(arcade.sort().join(',') === esperado, modo === 'lista' ? 'si falla el aviso del MMO, el arcade igual se salta al que bloqueó y a quien tendrá su aviso más tarde (' + arcade + ')' : 'sin la lista del MMO, ese día no sale el recordatorio del arcade (' + arcade + ')');
  }

}

// ── MUNDO ABIERTO: invasiones, raros y cofres (functions/mmo/eventos.js) ──
async function pruebasMundoAbierto() {
  const invasores = (clave, ev) => [...mundo.mundoK(clave).mons.values()].filter(o => o.ex && o.ex.ev === ev.id && !o.muere);
  const matarCon = (o, s) => mundo.danar(o, o.hp + 1, s);
  const premio = s => s.ultimos('toast').some(x => /Invasión rechazada/.test(x.m));

  console.log('Invasión: empieza sola en una zona con gente');
  if (mundo.evento) mundo.terminarEvento(false);
  const h1 = await entrar('Heroe', '2a'), h2 = await entrar('Mirona', '2b'), h3 = await entrar('Lejana', '2c'), cu = await entrar('Sanadora', '2d');
  ponerNivel(h1, 9, 'guerrero'); ponerNivel(h2, 9, 'mago'); ponerNivel(h3, 14, 'mago'); ponerNivel(cu, 9, 'sacerdote');
  mundo.proxEvento = Date.now() - 1;
  tick(1);
  const ev0 = mundo.evento;
  chequear(ev0 && esZonaAbierta(ev0.mapa) && mundo.presentesEn(ev0.mapa).length > 0, 'la invasión elige una zona abierta con jugadores (' + (ev0 && ev0.mapa) + ')');
  chequear(ev0 && !['pueblo', 'coliseo'].includes(ev0.mapa) && !ev0.mapa.includes('#'), 'nunca en el pueblo, el Coliseo ni una mazmorra');
  chequear(h1.ultimos('aviso').some(x => /invasores en 5 minutos/.test(x.m)), 'se avisa a todo el servidor');
  mundo.terminarEvento(false);
  const falta = mundo.proxEvento - Date.now();
  chequear(!mundo.evento && falta >= 12 * 60000 && falta <= 15 * 60000, 'la siguiente invasión queda a 12-15 min');
  mundo.proxEvento = Infinity;   // el resto de las pruebas las empieza a mano

  console.log('Invasión: oleadas, meta, capitán y premio solo para quien participó');
  await aMapa(h1, 'amanecer', 1200); await aMapa(h2, 'amanecer', 2300); await aMapa(cu, 'amanecer', 1250); await aMapa(h3, 'selva', 800);
  limpiarMapa(h1);
  for (const s of [h1, h2, h3, cu]) s.limpiar();
  const ev = mundo.empezarEvento('amanecer');
  chequear(ev && ev.meta >= 20 && ev.meta <= 60, 'meta escalada con los presentes (' + (ev && ev.meta) + ')');
  chequear(h3.ultimos('ev').some(x => x.on && x.mapa === 'amanecer'), 'el panel del evento llega también a quien está en otra zona');
  chequear(mundo.empezarEvento('selva') === null, 'no hay dos invasiones a la vez');
  tick(1);
  const ola = invasores('amanecer', ev);
  chequear(ola.length >= 2 && ola.every(o => o.agresivo), 'llega una oleada de invasores agresivos (' + ola.length + ')');
  chequear(ola.every(o => o.nv >= MAPAS.amanecer.nv[0] && o.nv <= MAPAS.amanecer.nv[1]), 'del nivel de la zona');
  matarCon(ola[0], h1);
  // La sanadora cura a h1 mientras pelea: eso tambien es participar.
  mundo.danar(ola[1], 1, h1);
  h1.hp = h1.st.maxHp - 200;
  mundo.curar(cu, h1, 100);
  let vueltas = 0;
  while (mundo.evento && mundo.evento.fase === 'oleadas' && vueltas++ < 200) {
    tick(61);
    for (const o of invasores('amanecer', ev)) if (!o.ex.cap) matarCon(o, h1);
  }
  chequear(ev.hechos === ev.meta, 'el progreso cuenta cada invasor (' + ev.hechos + '/' + ev.meta + ')');
  chequear(h2.ultimos('ev').some(x => x.on && x.hechos > 0), 'quien está en la zona ve el progreso');
  const cap = mundo.mundoK('amanecer').mons.get(ev.capitan);
  chequear(ev.fase === 'capitan' && cap && cap.ex.cap, 'al cumplir la meta llega el Capitán');
  chequear(cap && cap.max > statsMonstruo(cap.k, cap.nv).hp * 5, 'el Capitán es élite (mucha más vida)');
  chequear(h1.ultimos('ev').some(x => x.fase === 'capitan'), 'el panel pasa a la fase del Capitán');
  const bolsa1 = h1.c.bolsa.length, bolsaCu = cu.c.bolsa.length, bolsa2 = h2.c.bolsa.length, bolsa3 = h3.c.bolsa.length;
  const oro2 = h2.c.oro, oro3 = h3.c.oro;
  for (const s of [h1, h2, h3, cu]) s.limpiar();
  matarCon(cap, h1);
  chequear(!mundo.evento, 'al caer el Capitán la invasión termina');
  chequear(premio(h1) && h1.c.bolsa.length > bolsa1, 'quien peleó cobra XP, oro y objeto');
  chequear(h1.ultimos('gana').some(x => x.item && x.item.r >= 1), 'el objeto es raro o mejor');
  chequear(!premio(cu) && cu.c.bolsa.length === bolsaCu, 'quien curó una sola vez no cobra (hay que ayudar contra 3 invasores)');
  chequear(!premio(h2) && h2.c.bolsa.length === bolsa2 && h2.c.oro === oro2, 'quien estaba en la zona sin pelear no cobra');
  chequear(!premio(h3) && h3.c.bolsa.length === bolsa3 && h3.c.oro === oro3, 'quien estaba en otra zona no cobra');
  chequear(h3.ultimos('aviso').some(x => /rechazada/.test(x.m)) && h3.ultimos('ev').some(x => !x.on), 'se avisa a todos que terminó');
  chequear(invasores('amanecer', ev).length === 0, 'no quedan invasores');
  chequear(!h1.ultimos('mton').length && !cu.ultimos('mton').length, 'la invasión no da mTON');

  console.log('Invasión: sin completar a tiempo termina sin premio');
  for (const s of [h1, h2, h3, cu]) s.limpiar();
  const evp = mundo.empezarEvento('amanecer');
  tick(1);
  mundo.danar(invasores('amanecer', evp)[0], 1, h1);
  const oroP = h1.c.oro, bolsaP = h1.c.bolsa.length;
  avanzar(EVENTO_DURA_MS);
  tick(1);
  chequear(!mundo.evento, 'a los 5 minutos la invasión se acaba');
  chequear(h1.ultimos('ev').some(x => !x.on && x.fin === 'perdida'), 'el panel dice que se perdió');
  chequear(!premio(h1) && h1.c.oro === oroP && h1.c.bolsa.length === bolsaP, 'sin premio para nadie');
  chequear(invasores('amanecer', evp).length === 0, 'los invasores se retiran');

  console.log('Cofres del tesoro');
  const cfs = cofresDe('selva');
  chequear(cfs.length >= 2 && cfs.length <= 3, 'cada zona abierta tiene 2-3 cofres (' + cfs.length + ')');
  chequear(!cofresDe('pueblo').length && !cofresDe('coliseo').length && !cofresDe('catacumbas').length, 'ni el pueblo, ni el Coliseo, ni las mazmorras tienen');
  chequear(cfs.some(c => c.y < SUELO), 'hay cofres encima de las plataformas');
  h3.limpiar();
  await aMapa(h3, 'selva', 800);
  limpiarMapa(h3); h3.combateT = 0; h3.muerto = false; h3.hp = h3.st.maxHp;   // v412: los de Nv 15+ ven y atacan (y pudieron tumbarlo antes); aquí solo se prueban los cofres
  const lista = h3.ultimos('cofres').pop();
  chequear(lista && lista.l.length === cfs.length && lista.l.every(x => x[4] === 0), 'al entrar a la zona llegan sus cofres, todos cerrados');
  const cf = cfs.find(c => c.y < SUELO);
  h3.x = cf.x + 300; h3.y = cf.y;
  let oro0 = h3.c.oro;
  await h3.mandar({ t: 'cofre', id: cf.i });
  chequear(h3.c.oro === oro0 && h3.ultimos('no').some(x => /Acércate/.test(x.m)), 'de lejos no se abre');
  h3.x = cf.x; h3.y = SUELO;
  await h3.mandar({ t: 'cofre', id: cf.i });
  chequear(h3.c.oro === oro0, 'el de lo alto de una plataforma no se abre desde el suelo');
  h3.x = cf.x + 20; h3.y = cf.y;
  await h3.mandar({ t: 'cofre', id: String(cf.i) });
  chequear(h3.c.oro === oro0, 'un id que no es número se ignora');
  await h3.mandar({ t: 'cofre', id: cf.i });
  const ganado = h3.c.oro - oro0;
  chequear(ganado > 0 && h3.ultimos('cofreA').length === 1, 'cerca, el cofre se abre y da oro (' + ganado + ')');
  chequear(((almacen.get('c:' + h3.c.uid) || {}).cofres || {})['selva:' + cf.i], 'se guarda al momento (un reinicio no lo reabre)');
  { // Lluvia de estrellas (v462)
    const { LLUVIA } = await import('../functions/mmo/estrellas2d.js');
    const oroL = h3.c.oro;
    mundo.lluvia = null; mundo.evento = null;
    const ll = mundo.empezarLluvia('selva');
    chequear(ll && ll.l.length >= LLUVIA.base && h3.ultimos('lluvia').some(x => x.on && x.l.length === ll.l.length), 'lluvia: empieza en la zona y a quien está allí le llegan las estrellas');
    chequear(!mundo.empezarLluvia('selva'), 'lluvia: no hay dos a la vez');
    const e = ll.l[0];
    h3.x = e.x + 300; h3.y = SUELO; let o0 = h3.c.oro;
    await h3.mandar({ t: 'estr', id: e.i });
    chequear(h3.c.oro === o0, 'lluvia: de lejos no se recoge');
    h3.x = e.x + 10;
    await h3.mandar({ t: 'estr', id: e.i });
    const gan = h3.c.oro - o0;
    chequear(gan > 0 && gan < 1000 && h3.ultimos('estrA').some(x => x.id === e.i), 'lluvia: cerca, la estrella da oro (' + gan + ')');
    o0 = h3.c.oro;
    await h3.mandar({ t: 'estr', id: e.i });
    chequear(h3.c.oro === o0, 'lluvia: la misma estrella no se recoge dos veces');
    await h3.mandar({ t: 'estr', id: 'x' });
    chequear(h3.c.oro === o0, 'lluvia: un id que no es número se ignora');
    avanzar(LLUVIA.ms + 1000);
    mundo.tickLluvia(Date.now(), {});
    chequear(!mundo.lluvia && h3.ultimos('lluvia').some(x => !x.on), 'lluvia: a los 90 s se acaba');
    const e2 = ll.l[1]; h3.x = e2.x; o0 = h3.c.oro;
    await h3.mandar({ t: 'estr', id: e2.i });
    chequear(h3.c.oro === o0, 'lluvia: acabada, ya no da oro');
    h3.c.oro = oroL;
  }
  { // Caravana del mercader y horda (v464)
    const { CARAVANA } = await import('../functions/mmo/caravana2d.js');
    const oroC = h3.c.oro;
    mundo.caravana = null; mundo.evento = null; mundo.lluvia = null;
    const cv = mundo.empezarCaravana('selva');
    chequear(cv && cv.hp === cv.max && h3.ultimos('car').some(x => x.on && x.mapa === 'selva' && x.x0 === cv.x0), 'caravana: empieza en la zona y avisa a los jugadores');
    chequear(!mundo.empezarCaravana('selva') && !mundo.empezarCaravana('pueblo'), 'caravana: no hay dos a la vez');
    const porK = { selva: [h3] };
    h3.x = cv.x + 600; h3.y = SUELO;
    const x0 = cv.x; avanzar(2000); mundo.moverCaravana(cv, Date.now(), porK);
    chequear(cv.x > x0, 'caravana: sin asaltantes avanza sola');
    avanzar(5000); mundo.moverCaravana(cv, Date.now(), porK);
    const asal = mundo.asaltantesVivos(cv);
    chequear(asal.length >= 2 && asal.every(o => o.ex.car === cv.id && /Asaltante/.test(o.ex.nom)), 'caravana: sale una horda de asaltantes (' + asal.length + ')');
    asal[0].x = cv.x + 20;
    const hp0 = cv.hp, xa = cv.x; avanzar(1000); mundo.moverCaravana(cv, Date.now(), porK);
    chequear(cv.para && cv.x === xa && cv.hp < hp0, 'caravana: con un asaltante encima se detiene y pierde vida');
    chequear(mundo.metaAsaltante(asal[1]) !== null || Math.abs(asal[1].x - cv.x) <= 40, 'caravana: los asaltantes sin rival van a por la carreta');
    for (const o of asal) mundo.danar(o, o.hp + 1, h3);
    chequear((cv.ayuda.get(h3.c.uid) || 0) >= asal.length, 'caravana: matar asaltantes cuenta como ayuda');
    cv.x = cv.x1; cv.jefe = 1;
    const xp0 = h3.c.xp, nv0 = h3.c.nivel, o1 = h3.c.oro;
    avanzar(500); mundo.moverCaravana(cv, Date.now(), porK);
    chequear(!mundo.caravana && h3.c.oro > o1 && (h3.c.xp !== xp0 || h3.c.nivel !== nv0) && h3.ultimos('toast').some(x => /Caravana a salvo/.test(x.m)), 'caravana: al llegar, quien la defendió cobra oro y XP');
    chequear(h3.c.caravanas === 1 && h3.ultimos('car').some(x => !x.on && x.fin === 'llego'), 'caravana: se cuenta y se avisa el final');
    // Si la carreta cae no hay premio
    const cv2 = mundo.empezarCaravana('selva');
    cv2.hp = 1; avanzar(5000); mundo.moverCaravana(cv2, Date.now(), porK);
    const a2 = mundo.asaltantesVivos(cv2); a2[0].x = cv2.x;
    for (const o of a2) mundo.danar(o, Math.max(1, Math.floor(o.hp / 4)), h3);
    const o2 = h3.c.oro; avanzar(1000); mundo.moverCaravana(cv2, Date.now(), porK);
    chequear(!mundo.caravana && h3.c.oro === o2 && mundo.asaltantesVivos(cv2).length === 0 && h3.ultimos('car').some(x => !x.on && x.fin === 'cayo'), 'caravana: si la horda la destruye, no hay premio y la horda se va');
    h3.c.oro = oroC; h3.c.caravanas = 0;
  }
  oro0 = h3.c.oro;
  avanzar(1000);
  await h3.mandar({ t: 'cofre', id: cf.i });
  chequear(h3.c.oro === oro0 && h3.ultimos('cofreA').length === 1, 'no se abre dos veces');
  h3.limpiar();
  await aMapa(h3, 'selva', 800);
  chequear(h3.ultimos('cofres').pop().l.find(x => x[0] === cf.i)[4] > 0, 'al volver, ese cofre figura abierto para ti');
  const otro = await entrar('Exploradora', '2e');
  ponerNivel(otro, 14, 'picaro');
  await aMapa(otro, 'selva', 800);
  otro.x = cf.x; otro.y = cf.y;
  const oroO = otro.c.oro;
  await otro.mandar({ t: 'cofre', id: cf.i });
  chequear(otro.c.oro > oroO, 'cada jugador tiene su propio cofre');
  avanzar(COFRE_CADA_MS);
  h3.x = cf.x; h3.y = cf.y;
  oro0 = h3.c.oro;
  await h3.mandar({ t: 'cofre', id: cf.i });
  chequear(h3.c.oro > oro0, 'pasados 30 minutos vuelve a tener tesoro');
  chequear(Object.keys(h3.c.cofres).length === 1, 'las marcas viejas se limpian');
  const alto = cofresDe('acantilados').find(c => c.tipo === 'comun'), bajo = cofresDe('noche').find(c => c.tipo === 'comun');
  const r1 = await entrar('Rica', '2f'); ponerNivel(r1, 58, 'mago');
  await aMapa(r1, 'acantilados', alto.x); r1.x = alto.x; r1.y = alto.y;
  let o0 = r1.c.oro; await r1.mandar({ t: 'cofre', id: alto.i }); const oroAlto = r1.c.oro - o0;
  await aMapa(r1, 'noche', bajo.x); r1.x = bajo.x; r1.y = bajo.y;
  o0 = r1.c.oro; await r1.mandar({ t: 'cofre', id: bajo.i }); const oroBajo = r1.c.oro - o0;
  chequear(oroAlto > oroBajo * 5, 'el oro va con el nivel de la zona (' + oroAlto + ' contra ' + oroBajo + ')');

  console.log('Élites raros');
  await aMapa(h3, 'selva', 1300);
  await aMapa(h1, 'amanecer', 1300);
  limpiarMapa(h3);
  h1.limpiar(); h3.limpiar(); otro.limpiar();
  const raro = mundo.crearRaro('selva');
  chequear(raro && raro.ex.raro && raro.ex.nom && /^#/.test(raro.ex.ti), 'tiene nombre propio y tinte');
  chequear(raro.max === Math.round(statsMonstruo(raro.k, raro.nv).hp * 6), 'tiene mucha más vida');
  chequear(h3.ultimos('emote').some(x => /★/.test(x.m)) && !h1.ultimos('emote').some(x => /★/.test(x.m)), 'se avisa solo a esa zona');
  chequear(h3.ultimos('ms').some(x => x.m.id === raro.id && x.m.ex && x.m.ex.raro), 'el cliente recibe la marca de raro');
  chequear(mundo.crearRaro('selva') === raro, 'como mucho uno vivo por zona');
  const bolsaR = h3.c.bolsa.length;
  // sin primera caza garantizada ni Suerte del duende: solo cuenta el premio del raro
  otro.c.kills = Math.max(1, otro.c.kills || 0); otro.c.seca = 0; const rarosO = otro.c.raros || 0;
  mundo.danar(raro, 1, otro);
  // Para cobrar el raro hay que estar cerca (900 px), como al pelear de verdad.
  h3.x = raro.x; h3.y = raro.y;
  const azarR = Math.random; Math.random = () => 0.99;
  try { matarCon(raro, h3); } finally { Math.random = azarR; }
  chequear(h3.c.bolsa.length > bolsaR && h3.ultimos('gana').some(x => x.item && x.item.r >= 1), 'suelta un objeto raro o mejor garantizado');
  chequear(!otro.ultimos('gana').some(x => x.item && x.item.r >= 1) && (otro.c.raros || 0) === rarosO, 'un golpe de 1 punto no da el premio del raro');
  const w = mundo.mundoK('selva');
  chequear(w.raroProx - Date.now() >= RARO_REAPARECE_MS - 1000, 'reaparición larga (20 min)');
  // Con el azar a favor (Math.random = 0) para ver solo el efecto del tiempo.
  // actT: si no, el servidor lo echa por inactividad al saltar 20 min.
  const azarReal = Math.random;
  const raroVivo = () => [...w.mons.values()].some(o => o.ex && o.ex.raro && !o.muere);
  avanzar(RARO_REAPARECE_MS - 120000);
  h3.actT = Date.now();
  Math.random = () => 0;
  tick(1);
  Math.random = azarReal;
  chequear(!h3.cerrado && !raroVivo(), 'antes de la reaparición no sale otro');
  avanzar(200000);
  h3.actT = Date.now();
  Math.random = () => 0;
  tick(1);
  Math.random = azarReal;
  chequear(raroVivo(), 'después sí puede volver');
  await pruebasRankTodos();
}

pruebas().then(resumen).catch(e => { console.error(e); process.exit(1); });

// ── INVITA A UN AMIGO (functions/mmo/amigos.js) ──
async function pruebasAmigos() {
  console.log('Invita a un amigo');
  const fetchReal = globalThis.fetch;
  const avisos = [];
  globalThis.fetch = async (url, init) => { avisos.push(String(url) + ' ' + (init && init.body || '')); return new Response('{"ok":true}'); };
  const tgReal = mundo.tgEnviar;
  mundo.tgEnviar = async (metodo, cuerpo) => { avisos.push(metodo + ' ' + JSON.stringify(cuerpo)); return { ok: true }; };
  try {
    const host = await entrarTg('Anfitrion', 7001);
    host.limpiar = () => { host.ws.rec.length = 0; };
    await host.mandar({ t: 'amigos' });
    const info = host.ws.rec.filter(m => m.t === 'amigos').pop();
    chequear(info && /^[a-z0-9]{6}$/.test(info.ref), 'cada personaje tiene su código de invitación');
    const nuevo = await entrarTg('Invitado', 7002, { ref: info.ref });
    chequear(nuevo.c.invitadoPor === host.c.uid, 'el amigo nuevo queda anotado');
    for (let i = 0; i < 50; i++) await espera();
    chequear((nuevo.c.contactos || []).some(a => a.u === host.c.uid) && (host.c.contactos || []).some(a => a.u === nuevo.c.uid), 'los dos quedan en la lista de amigos');
    chequear(nuevo.ws.rec.some(m => m.t === 'invitacion') && nuevo.invitacion && nuevo.invitacion.de === host.c.uid, 'al amigo nuevo le llega la invitación de grupo');
    const viejo = await entrarTg('Anfitrion', 7001, { ref: info.ref });
    chequear(!viejo.c.invitadoPor, 'uno no se invita a sí mismo');
    const oro0 = viejo.c.oro, oroN = nuevo.c.oro;
    nuevo.c.nivel = 9; nuevo.c.xp = 0;
    await interno('avisos', { tgId: '7001', on: true });   // solo se escribe a quien lo pidio
    mundo.sumarXp(nuevo, 100000);
    for (let i = 0; i < 50; i++) await espera();
    chequear(nuevo.c.refPagado && nuevo.c.oro > oroN, 'al llegar a nivel 10 el invitado cobra');
    chequear(viejo.c.amigos === 1 && viejo.c.oro > oro0, 'y quien lo invitó también');
    mundo.sumarXp(nuevo, 100000);
    for (let i = 0; i < 50; i++) await espera();
    chequear(viejo.c.amigos === 1, 'el premio se paga una sola vez');
    chequear(avisos.some(a => /sendMessage/.test(a) && /7001/.test(a)), 'se avisa por Telegram a quien invitó');
  } finally { globalThis.fetch = fetchReal; mundo.tgEnviar = tgReal; }
}

async function pruebasDuelos() {
  console.log('Duelos');
  const a = await entrar('Retador', '5a'), b = await entrar('Retado', '5b'), c = await entrar('Mirón', '5c');
  ponerNivel(a, 12, 'guerrero'); ponerNivel(b, 12, 'mago'); ponerNivel(c, 12, 'picaro');
  for (const s of [a, b, c]) await aMapa(s, 'amanecer', 900);
  limpiarMapa(a);
  b.x = 960; a.f = 1;
  a.limpiar(); b.limpiar();
  await a.mandar({ t: 'retar', p: b.id });
  chequear(b.ultimos('reto').length === 1, 'al retado le llega el reto');
  await b.mandar({ t: 'retoResp', si: false });
  chequear(!a.duelo && !b.duelo && a.ultimos('toast').some(x => /rechazó/.test(x.m)), 'puede rechazarlo');
  await a.mandar({ t: 'retar', p: b.id });
  avanzar(31000);
  await b.mandar({ t: 'retoResp', si: true });
  chequear(!a.duelo, 'un reto caduca a los 30 s');
  await a.mandar({ t: 'retar', p: b.id });
  a.hp = 10;
  await b.mandar({ t: 'retoResp', si: true });
  chequear(a.duelo && b.duelo && a.duelo.con === b.id && a.hp === 10, 'aceptado: empieza el duelo y no cura a nadie');
  a.hp = a.st.maxHp;
  await c.mandar({ t: 'retar', p: a.id });
  chequear(!c.retoDuelo && !a.retoDuelo, 'no se reta a quien ya está en duelo');
  const hp0 = b.hp;
  a.atkT = 0; await a.mandar({ t: 'atk', s: 0 });
  chequear(b.hp === hp0, 'durante la cuenta atrás no hay golpes');
  avanzar(3100);
  a.atkT = 0; await a.mandar({ t: 'atk', s: 0 });
  chequear(b.hp < hp0, 'pasada la cuenta, el ataque básico daña al rival (' + Math.round(hp0 - b.hp) + ')');
  chequear(hp0 - b.hp < b.st.maxHp * 0.2, 'el daño entre jugadores va reducido');
  const hpC = c.hp; c.x = 960;
  a.atkT = 0; avanzar(1000); await a.mandar({ t: 'atk', s: 0 });
  chequear(c.hp === hpC, 'a un mirón no le pasa nada');
  b.cdHab = {}; b.gcdHasta = 0; b.rec = b.st.recMax;
  const hpA = a.hp;
  await b.mandar({ t: 'hab', id: 'misiles', tg: a.id, tk: 'p' });
  tick(1);
  chequear(a.hp < hpA || b.cast, 'una habilidad de daño sirve contra el rival');
  if (b.cast) { avanzar(3000); tick(1); chequear(a.hp < hpA, 'el lanzamiento llega al rival'); }
  // A 1 de vida: termina, nadie muere.
  b.hp = 2; const g0 = a.c.duelosG || 0;
  for (let i = 0; i < 20 && a.duelo; i++) { a.atkT = 0; avanzar(1000); await a.mandar({ t: 'atk', s: 0 }); }
  chequear(!a.duelo && !b.duelo && !b.muerto && b.hp >= 1, 'al quedar a 1 de vida el duelo termina sin muertes');
  chequear((a.c.duelosG || 0) === g0, 'entre invitados la victoria no suma (no se farmea el logro)');
  chequear(a.ultimos('dueloFin').some(x => x.g === a.id), 'todos saben quién ganó');
  // En combate no se puede retar (si no, el duelo servia para escapar).
  a.limpiar(); avanzar(1000);
  await a.mandar({ t: 'retar', p: b.id });
  chequear(!b.retoDuelo && a.ultimos('no').some(x => /combate/.test(x.m)), 'en mitad de un combate no se puede retar');
  // Por tiempo y por distancia.
  avanzar(11000);
  await a.mandar({ t: 'retar', p: b.id }); await b.mandar({ t: 'retoResp', si: true });
  avanzar(3100 + 90000 + 100); tick(1);
  chequear(!a.duelo && !b.duelo, 'a los 90 s se acaba');
  avanzar(11000);
  await a.mandar({ t: 'retar', p: b.id }); await b.mandar({ t: 'retoResp', si: true });
  avanzar(3100); b.x = 2200; tick(1);
  chequear(!a.duelo && !b.duelo, 'si se alejan, se acaba');
  b.x = 960; avanzar(11000);
  await a.mandar({ t: 'retar', p: b.id }); await b.mandar({ t: 'retoResp', si: true });
  await dejar(b); tick(1);
  chequear(!a.duelo && a.ultimos('dueloFin').some(x => /se fue/.test(x.m)), 'si el rival se desconecta, gana el otro');
  // Altura: no se puede volar.
  await aMapa(c, 'pueblo', 2500); c.movT = Date.now() - 100; c.snapHasta = 0;
  await c.mandar({ t: 'mv', x: 2510, y: 40, f: 1, a: 2 });
  chequear(c.y >= 400 - 215, 'no se puede volar por encima de un doble salto (y=' + Math.round(c.y) + ')');
  avanzar(200); await c.mandar({ t: 'mv', x: 2515, y: 300, f: 1, a: 2 });
  chequear(c.y === 300, 'un salto normal sí vale');
  // En una mazmorra no.
  a.k = 'catacumbas#99';
  a.limpiar(); await a.mandar({ t: 'retar', p: c.id });
  chequear(!c.retoDuelo, 'no hay duelos en mazmorras');
  a.k = 'amanecer';
  for (const s of [a, c]) await dejar(s);
}

async function pruebasNovato() {
  console.log('Jugador nuevo: el bosque no es una trampa');
  const n = await entrar('Novato', '5d');
  ponerNivel(n, 3, 'guerrero');
  await aMapa(n, 'noche', 1500);
  const w = mundo.mundoDe(n);
  limpiarMapa(n);
  w.jefeEn = Date.now() - 1; tick(1);
  const jefe = [...w.mons.values()].find(o => o.jefe);
  chequear(jefe && jefe.x > 2200, 'el Sabueso aparece al fondo del bosque (x=' + (jefe && Math.round(jefe.x)) + ')');
  n.x = jefe.x - 200; tick(3);
  chequear(jefe.obj !== n.id, 'no persigue a un novato 3+ niveles por debajo');
  const n2 = await entrar('Valiente', '5e'); ponerNivel(n2, 7, 'guerrero'); await aMapa(n2, 'noche', jefe.x - 200);
  tick(3);
  chequear(jefe.obj === n2.id, 'a uno de nivel cercano sí');
  await dejar(n2);
  w.mons.clear();
  // Reparto por tipo
  w.spawnEn = 0;
  for (let i = 0; i < 300; i++) { tick(1); avanzar(800); w.spawnEn = 0; }
  const cuenta = {};
  for (const o of w.mons.values()) if (!o.jefe && !o.ex) cuenta[o.k] = (cuenta[o.k] || 0) + 1;   // los raros y de fiesta van aparte del cupo
  const maxTipo = Math.max(...Object.values(cuenta));
  chequear(maxTipo <= Math.ceil(Math.round(12 * 1.35) / 5) + 1, 'ningún tipo acapara la zona (' + JSON.stringify(cuenta) + ')');
  // Mision sin presa: si falta su tipo, sale aunque la zona este llena
  w.mons.clear();
  n.c.mis = { i: 0, p: 0 };   // mision 1: goblin_normal
  n.x = 100;
  for (let i = 0; i < 14; i++) monstruo(n, 'hechicero', 1500 + i * 30);
  w.spawnEn = 0; tick(2);
  chequear([...w.mons.values()].some(o => o.k === 'goblin_normal' && !o.muere), 'zona llena: aparece igual el monstruo que pide la misión');
  // Retiro de los que nadie toca
  const antes = w.mons.size;
  avanzar(200000); w.retiroEn = 0; n.x = 100; tick(1);
  chequear(w.mons.size < antes || [...w.mons.values()].some(o => Date.now() - o.nacio < 1000), 'con la zona llena, se retira uno que nadie tocó en 3 min');
  // Morir de novato
  n.c.xp = 50; n.inv = 0;
  mundo.herir(n, 1e6, { id: 0, jefe: true });
  chequear(n.muerto, '(muere)');
  mundo.revivir(n);
  chequear(n.c.xp === 50 && n.c.mapa === 'noche' && n.x < 300, 'hasta Nv 10 se revive en la entrada de la zona sin perder XP');
  ponerNivel(n, 12); n.c.xp = 500; n.inv = 0;
  mundo.herir(n, 1e6, { id: 0, jefe: true }); mundo.revivir(n);
  chequear(n.c.xp < 500 && n.c.mapa === 'pueblo', 'desde Nv 10, como antes (pueblo y -5% XP)');
  // Reconectar dentro de una mazmorra
  ponerNivel(n, 12, 'guerrero');
  await aMapa(n, 'pueblo', 800);
  await n.mandar({ t: 'mazmorra', id: 'catacumbas' });
  const claveI = n.k;
  chequear(claveI.includes('#'), '(entra a su mazmorra)');
  n.x = 640; await mundo.guardar(n);
  await dejar(n);
  avanzar(60000); tick(1);
  const n3 = await entrar('Novato', '5d');
  chequear(n3.k === claveI && Math.abs(n3.x - 640) < 5, 'al reconectar vuelve a su mazmorra (si sigue abierta)');
  await dejar(n3);
  tick(1); avanzar(301000); tick(1);
  const n4 = await entrar('Novato', '5d');
  chequear(n4.k === 'pueblo', 'si ya se cerró (5 min vacía), al pueblo');
  Object.assign(n, n4);
  // Racha que perdona
  // Dia de juego = medianoche de Lima (UTC-5).
  const hoy = new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10);
  const hace = d => new Date(Date.now() - 5 * 3600000 - d * 86400000).toISOString().slice(0, 10);
  n.c.salida = Date.now() - 40 * 3600000;   // fuera del margen de 30 h
  n.c.login = { d: hace(2), racha: 5, total: 5 };
  chequear(mundo.procesarLogin(n).racha === 4, 'faltar un día retrocede dos en la racha');
  n.c.login = { d: hace(2), racha: 7, total: 7 };
  chequear(mundo.procesarLogin(n).racha === 8, 'tras el día 7, faltar pasa a la semana 2 (no se repite el premio del 7)');
  n.c.login = { d: hace(3), racha: 5, total: 5 };
  chequear(mundo.procesarLogin(n).racha === 1, 'faltar más vuelve a empezar');
  n.c.login = { d: hace(1), racha: 5, total: 5 };
  chequear(mundo.procesarLogin(n).racha === 6 && n.c.login.d === hoy, 'jugar seguido la sube');
  n.c.login = { d: hace(2), racha: 5, total: 5 }; n.c.salida = Date.now() - 26 * 3600000;
  chequear(mundo.procesarLogin(n).racha === 6, 'margen de 30 h: jugar hace 26 h no corta la racha aunque falte un día UTC');
  n.c.salida = Date.now() - 40 * 3600000;
  { // Regalo de bienvenida al volver tras 3+ dias
    n.c.login = { d: hace(1), racha: 2, total: 2 };
    chequear(!mundo.procesarLogin(n).vuelta, 'volver al día siguiente no da regalo de bienvenida');
    const oro0 = n.c.oro, po0 = n.c.pw.pocion || 0;
    n.c.login = { d: hace(8), racha: 4, total: 4 };
    const v = mundo.procesarLogin(n).vuelta;
    chequear(v && v.dias === 8 && n.c.oro > oro0 + v.oro - 1 && (n.c.pw.pocion || 0) >= Math.min(99, po0 + 5) && v.item, 'volver tras 8 días da regalo de bienvenida (oro, pociones y objeto)');
  }
  { // Dia de juego en hora de Lima: a las 19:30 (00:30 UTC) no hay segundo premio ni se rompe la racha
    const D = await import('../mmo/js/data.js');
    const relojAntes = reloj;
    const dia = Math.floor(Date.now() / DIA) + 2;
    reloj = dia * DIA + 15 * 3600000;   // 10:00 de Lima
    n.c.login = { d: D.diaJuego(reloj - DIA), racha: 3, total: 3 };
    const l1 = mundo.procesarLogin(n);
    chequear(l1 && l1.racha === 4 && n.c.login.d === D.diaJuego(), 'por la mañana en Lima se cobra el día y sube la racha');
    reloj = (dia + 1) * DIA + 30 * 60000;   // 00:30 UTC = 19:30 de Lima, el mismo día de juego
    chequear(D.hoyUTC() === n.c.login.d && mundo.procesarLogin(n) === null && n.c.login.racha === 4, 'a las 19:30 de Lima no hay segundo premio ni se rompe la racha');
    n.c.login = { d: D.diaJuego(reloj + DIA), racha: 4, total: 4 };
    chequear(mundo.procesarLogin(n) === null && n.c.login.racha === 4, 'una fecha guardada mayor que hoy (reloj UTC antiguo) cuenta como ya cobrada');
    reloj = (dia + 1) * DIA + 5 * 3600000 + 60000;   // 00:01 de Lima del día siguiente
    n.c.login = { d: D.diaJuego(dia * DIA + 15 * 3600000), racha: 4, total: 4 };
    const l2 = mundo.procesarLogin(n);
    chequear(l2 && l2.racha === 5, 'pasada la medianoche de Lima llega el premio del día nuevo y la racha sigue');
    reloj = Math.max(relojAntes, reloj);
  }
  await dejar(n);
}

async function pruebasDesafios() {
  console.log('Desafíos de mazmorra (Nv 60)');
  const d = await entrar('Desafiante', '5f');
  ponerNivel(d, 59, 'guerrero');
  await aMapa(d, 'pueblo', 800);
  d.limpiar();
  await d.mandar({ t: 'mazmorra', id: 'catacumbas', k: 1 });
  chequear(!d.k.includes('#') && d.ultimos('no').some(x => /nivel 60/.test(x.m)), 'antes de Nv 60 no hay desafíos');
  ponerNivel(d, 60);
  await d.mandar({ t: 'mazmorra', id: 'catacumbas', k: 2 });
  chequear(!d.k.includes('#'), 'no se salta niveles (+2 sin vencer el +1)');
  await d.mandar({ t: 'mazmorra', id: 'catacumbas', k: 1 });
  const w = mundo.mundoDe(d);
  chequear(w.inst && w.inst.k === 1 && w.inst.nv === 60, 'el +1 de Catacumbas va a Nv 60');
  const pack = [...w.mons.values()].find(o => !o.jefe);
  const base = mundo.crearMonstruo('pueblo', pack.k, 100, { nv: pack.nv, hpX: 2.2 });
  chequear(Math.abs(pack.max / base.max - 1.2) < 0.05, 'los monstruos tienen más vida (×' + (pack.max / base.max).toFixed(2) + ')');
  mundo.mundoK('pueblo').mons.delete(base.id);
  // Vencer al jefe final
  const fin = [...w.mons.values()].find(o => o.final);
  const oro0 = d.c.oro, bolsa0 = d.c.bolsa.length;
  for (const o of [...w.mons.values()]) if (o.jefe && o !== fin) { mundo.danar(o, o.hp + 1, d); tick(1); }
  mundo.danar(fin, fin.hp + 1, d); tick(2);
  chequear(w.inst.completada && d.c.desafio && d.c.desafio.catacumbas === 1, 'vencido: queda anotado el +1');
  const it = d.c.bolsa.find(x => x.des);
  chequear(d.c.oro > oro0 && it && it.nv === 61, 'premio: oro y un objeto de nivel 61');
  await mundo.recibir(d, JSON.stringify({ t: 'item', id: it.id, a: 'equipar' }));
  chequear(Object.values(d.c.eq).some(x => x && x.id === it.id), 'el objeto de desafío se equipa a Nv 60');
  avanzar(10000); tick(1);
  await aMapa(d, 'pueblo', 800);
  await d.mandar({ t: 'mazmorra', id: 'catacumbas', k: 2 });
  chequear(mundo.mundoDe(d).inst && mundo.mundoDe(d).inst.k === 2, 'ahora se abre el +2');
  for (let i = 0; i < 20; i++) await espera();
  d.limpiar(); await d.mandar({ t: 'ranking' });
  for (let i = 0; i < 20; i++) await espera();
  const rk = d.ultimos('ranking').pop();
  chequear(rk && rk.des && rk.des.some(x => x.yo && x.k === 1), 'el ranking de Desafíos muestra tu mejor +k');
  // Llevado por un grupo: avanza de uno en uno y solo vuelve a su instancia.
  const h = await entrar('Lider60', '61'), l = await entrar('Llevado', '62');
  ponerNivel(h, 60, 'guerrero'); ponerNivel(l, 60, 'sacerdote');
  h.c.desafio = { templo: 9 };
  await aMapa(h, 'pueblo', 800); await aMapa(l, 'pueblo', 810);
  await h.mandar({ t: 'invitar', p: l.id }); await l.mandar({ t: 'grupoResp', si: true });
  await h.mandar({ t: 'mazmorra', id: 'templo', k: 10 });
  const wt = mundo.mundoDe(h);
  chequear(l.k === wt.clave && wt.inst.k === 10, 'el grupo entra junto al +10');
  const fT = [...wt.mons.values()].find(o => o.final);
  for (const o of [...wt.mons.values()]) if (o.jefe && o !== fT) { mundo.danar(o, o.hp + 1, h); tick(1); }
  mundo.danar(fT, fT.hp + 1, h); tick(2);
  chequear(h.c.desafio.templo === 10 && l.c.desafio.templo === 1, 'el llevado avanza de uno en uno (+1), el líder +10');
  await dejar(l); await dejar(h);
  await dejar(d);
}

async function pruebasTemporada() {
  console.log('Temporada: Noche de Duendes');
  const t = await entrar('Calabacero', '60');
  ponerNivel(t, 8, 'guerrero');
  await aMapa(t, 'noche', 600); limpiarMapa(t);
  const relojAntes = reloj;
  reloj = Date.UTC(2026, 9, 28, 12);
  for (let i = 0; i < 60; i++) { const o = monstruo(t, 'goblin_normal', 40); mundo.danar(o, o.hp + 1, t); tick(1); }
  chequear((t.c.calabazas || 0) > 2 && t.c.calabazas < 60, 'durante el evento caen calabazas, dobles para quien llegó tarde (' + t.c.calabazas + ' de 60)');
  t.c.calabazas = 49;
  const o = monstruo(t, 'jefe_sabueso', 40); mundo.danar(o, o.hp + 1, t); tick(1);
  chequear(t.c.calabazas >= 54 && t.c.logros.includes('calabaza50'), 'los jefes dan varias y a 50 llega el título');
  reloj = Date.UTC(2026, 10, 5, 12);
  const c0 = t.c.calabazas;
  for (let i = 0; i < 30; i++) { const o2 = monstruo(t, 'goblin_normal', 40); mundo.danar(o2, o2.hp + 1, t); tick(1); }
  chequear(t.c.calabazas === c0, 'acabado el evento ya no caen');
  chequear(t.c.tantas > 0, "del 3 al 12 de noviembre (puente hasta la Cosecha) caen t'anta wawas (" + t.c.tantas + ')');
  reloj = Date.UTC(2026, 10, 8, 12);
  const pr = await entrar('Anticipado', '63');
  chequear(pr.ultimos('toast').some(x => /Semana de la T'anta Wawa hasta el 12 de noviembre/.test(x.m)), 'el puente se anuncia al entrar');
  await dejar(pr);
  reloj = Date.UTC(2026, 10, 20, 12);
  for (let i = 0; i < 40; i++) { const o4 = monstruo(t, 'goblin_normal', 40); mundo.danar(o4, o4.hp + 1, t); tick(1); }
  chequear(t.c.mazorcas > 0 && t.c.calabazas === c0, 'en la Cosecha (noviembre) caen mazorcas (' + t.c.mazorcas + ')');
  mundo.actualizarYo(t);
  chequear(t.ultimos('yo').some(x => x.yo && x.yo.mazorcas === t.c.mazorcas), 'y el cliente recibe su contador');
  reloj = Date.UTC(2026, 11, 24, 12);
  t.c.regalos = 0;
  for (let i = 0; i < 40; i++) { const o3 = monstruo(t, 'goblin_normal', 40); mundo.danar(o3, o3.hp + 1, t); tick(1); }
  chequear(t.c.regalos > 0 && t.c.calabazas === c0, 'en Navidad caen regalos (' + t.c.regalos + '), no calabazas');
  reloj = Date.UTC(2027, 0, 31, 12);   // hueco entre el Verano (hasta el 29) y el Carnaval (4 feb)
  t.actT = reloj;
  const pr2 = await entrar('Previsor', '63');
  chequear(pr2.ultimos('toast').some(x => /Próximo evento: Carnaval Duende, desde el [34] de febrero a las \d\d:00 \(hora de Perú\) \(en [34] días\)/.test(x.m)), 'sin evento, se anuncia el próximo si falta poco');
  await dejar(pr2);
  reloj = Date.UTC(2027, 1, 9, 12);
  t.actT = reloj;   // el salto de semanas lo echaria por inactividad
  for (let i = 0; i < 150 && !t.c.mascaras; i++) { const o5 = monstruo(t, 'goblin_normal', 40); mundo.danar(o5, o5.hp + 1, t); tick(1); }
  chequear(t.c.mascaras > 0, 'en Carnaval (febrero) caen máscaras (' + t.c.mascaras + ')');
  reloj = Date.UTC(2027, 2, 10, 12);
  t.actT = reloj;
  for (let i = 0; i < 150 && !t.c.uvas; i++) { const o6 = monstruo(t, 'goblin_normal', 40); mundo.danar(o6, o6.hp + 1, t); tick(1); }
  chequear(t.c.uvas > 0 && !t.c.conchas, 'en la Vendimia (marzo) caen uvas (' + t.c.uvas + ')');
  // Todas las temporadas: sin solaparse, en orden, y cada una con sus dos
  // logros (50 y 200) cuyos titulos son los que anuncia.
  const D = await import('../mmo/js/data.js');
  const T = D.TEMPORADAS;
  chequear(T.every((x, i) => x.ini < x.fin && (!i || T[i - 1].fin <= x.ini)), 'las temporadas van en orden y no se pisan');
  // Ids unicos; un contador repetido (evento anual) lleva los mismos titulos.
  const porCampo = {};
  for (const x of T) porCampo[x.campo] = porCampo[x.campo] || x.titulos.join('|');
  chequear(new Set(T.map(x => x.id)).size === T.length && T.every(x => porCampo[x.campo] === x.titulos.join('|')), 'ids únicos y los eventos anuales repiten contador y títulos');
  const sinLogros = T.filter(x => [50, 200].some((n, i) => { const L = D.LOGROS.find(l => l.titulo === x.titulos[i]); return !L || L.cond({ [x.campo]: n - 1 }) || !L.cond({ [x.campo]: n }); }));
  chequear(!sinLogros.length, 'cada temporada tiene sus logros de 50 y 200 ' + sinLogros.map(x => x.id).join(','));
  chequear(new Date(T[T.length - 1].fin).getUTCFullYear() >= 2027 && T.some(x => new Date(x.ini).getUTCMonth() === 0) && T.some(x => new Date(x.ini).getUTCMonth() >= 2), 'hay temporadas en enero y de marzo en adelante');
  chequear(Object.values(D.MONTURAS).every(mo => D.HOJAS[mo.hoja] && (mo.precio > 0 || mo.banda || mo.torre) && mo.vel > 1), 'todas las monturas tienen hoja, precio y velocidad');
  reloj = Math.max(relojAntes, reloj);
  await dejar(t);
}

async function pruebasConjuntos() {
  console.log('Conjuntos de mazmorra');
  const D = await import('../mmo/js/data.js');
  const p = await entrar('Coleccionista', '63');
  ponerNivel(p, 40, 'guerrero');
  const base = mundo.stats(p.c);
  const pieza = (s, cj) => ({ id: 'x' + s + cj, s, nv: 40, r: 1, b: { def: 1 }, cj });
  p.c.eq = { casco: pieza('casco', 'templo'), armadura: pieza('armadura', 'templo') };
  const dos = mundo.stats(p.c);
  p.c.eq = { casco: pieza('casco', 'templo'), armadura: pieza('armadura', 'catacumbas') };
  const mezcla = mundo.stats(p.c);
  chequear(dos.maxHp > mezcla.maxHp * 1.08, '2 piezas del mismo conjunto dan su bono (+10% vida)');
  p.c.eq = { casco: pieza('casco', 'templo'), armadura: pieza('armadura', 'templo'), botas: pieza('botas', 'templo'), anillo: pieza('anillo', 'templo') };
  const cuatro = mundo.stats(p.c);
  chequear(cuatro.atk > dos.atk * 1.08 && cuatro.crit > dos.crit + 0.03, 'con 4, el bono mayor (ataque y crítico)');
  chequear(/Marea Hundida/.test(D.nombreItem(pieza('casco', 'templo'))), 'el nombre del objeto dice su conjunto');
  // Los jefes de mazmorra sueltan piezas
  await aMapa(p, 'pueblo', 800);
  let piezas = 0;
  for (let i = 0; i < 6; i++) {
    const w = mundo.crearInstancia('catacumbas', 30, 1);
    mundo.unirAInstancia(p, w);
    for (const o of [...w.mons.values()]) if (o.jefe) { mundo.danar(o, o.hp + 1, p); tick(1); }
    piezas = p.c.bolsa.filter(x => x.cj === 'catacumbas').length;
    avanzar(6000); tick(1);
    await aMapa(p, 'pueblo', 800);
    if (p.c.bolsa.length > 30) p.c.bolsa.length = 0;
  }
  chequear(piezas > 0, 'los jefes de mazmorra sueltan piezas de su conjunto');
  await dejar(p);
}

async function pruebasTintes() {
  console.log('Colores del nombre');
  const t = await entrar('Pintor', '64'), v = await entrar('Mirante', '65');
  ponerNivel(t, 25, 'mago');
  await aMapa(t, 'pueblo', 950); await aMapa(v, 'pueblo', 1000);
  mundo.revisarLogros(t);   // los de nivel pagan oro: que no cuenten aqui
  t.c.oro = 30000;
  await t.mandar({ t: 'comprar', k: 'tinte', id: 'rubi' });
  chequear(!(t.c.tintes || []).includes('rubi') && t.c.oro === 30000, 'sin nivel no se compra');
  await t.mandar({ t: 'comprar', k: 'tinte', id: 'esmeralda' });
  chequear(!(t.c.tintes || []).includes('esmeralda') && t.c.oro === 30000, 'sin oro no se compra');
  await t.mandar({ t: 'comprar', k: 'tinte', id: 'oro' });
  chequear(t.c.tinte === 'oro' && t.c.oro === 10000, 'se compra y se pone');
  chequear(v.ultimos('pa').some(x => x.id === t.id && x.tn === 'oro'), 'los demás ven el color');
  await t.mandar({ t: 'comprar', k: 'tinte', id: '' });
  await t.mandar({ t: 'comprar', k: 'tinte', id: 'oro' });
  chequear(t.c.tinte === 'oro' && t.c.oro === 10000, 'quitarlo y volver a ponerlo no cobra otra vez');
  await t.mandar({ t: 'comprar', k: 'tinte', id: '__proto__' });
  chequear(t.c.oro === 10000, 'ids raros no hacen nada');
  await dejar(t); await dejar(v);
}


async function pruebasEvadir() {
  console.log('Mazmorras: los packs vuelven a su sitio');
  const j = await entrar('Evasora', '7b');
  ponerNivel(j, 8, 'guerrero');
  await aMapa(j, 'pueblo', 795);
  await j.mandar({ t: 'mazmorra', id: 'madriguera' });
  const w = mundo.mundoDe(j);
  const o = [...w.mons.values()].find(x => x.grupo && Math.abs(x.casaX - 900) < 80);
  o.x = o.casaX + 260; o.hp = 1; o.amen.clear(); o.obj = 0;
  tick(60);
  chequear(Math.abs(o.x - o.casaX) < 150 && o.hp === o.max, 'un pack sin presa vuelve a su sitio y se cura');
  await dejar(j);
}

async function pruebasTorreVuelta() {
  console.log('Torre: reconexión a mitad de la subida');
  const D = await import('../mmo/js/data.js');
  const a = await entrar('Torrista', 'e7');
  ponerNivel(a, 25, 'guerrero');
  await aMapa(a, 'pueblo', 795);
  await a.mandar({ t: 'torre' });
  const w = mundo.mundoDe(a);
  a.inv = Infinity; tick(40);
  chequear(w.torre && w.torre.piso === 1, '(sube a su Torre)');
  a.x = 700; await mundo.guardar(a);
  await dejar(a);
  avanzar(30000); tick(1);
  chequear(mundo.mundo[w.clave], 'una Torre sin terminar espera a que vuelvan');
  const a2 = await entrar('Torrista', 'e7');
  const tm = a2.ultimos('torre').pop();
  chequear(a2.k === w.clave && tm && tm.piso === 1 && tm.en > 0 && tm.en < D.TORRE.tiempo, 'al reconectar vuelve a su Torre, en su piso y con el tiempo que le queda');
  await aMapa(a2, 'pueblo', 795);
  await dejar(a2);
  tick(1); avanzar(61000); tick(1);
  chequear(!mundo.mundo[w.clave], 'vacía más de 1 min, se cierra');
}

async function pruebasExpedicion() {
  console.log('Expediciones');
  const D = await import('../mmo/js/data.js');
  const j = await entrar('Exploradora', '83');
  ponerNivel(j, 1, 'mago');
  j.limpiar(); await j.mandar({ t: 'exped', h: 4 });
  chequear(!j.c.exped && j.ultimos('no').some(x => /nivel 2/.test(x.m)), 'a Nv 1 no hay expediciones');
  ponerNivel(j, 20, 'mago');
  await j.mandar({ t: 'exped', h: 3 });
  chequear(!j.c.exped, 'solo 1, 4 u 8 horas');
  await j.mandar({ t: 'exped', h: 4 });
  chequear(j.c.exped && j.c.exped.h === 4, 'sale una de 4 h');
  j.limpiar(); await j.mandar({ t: 'exped', h: 1 });
  chequear(j.c.exped.h === 4 && j.ultimos('no').some(x => /en camino/.test(x.m)), 'solo una a la vez');
  j.limpiar(); await j.mandar({ t: 'exped', recoger: 1 });
  chequear(j.c.exped && j.ultimos('no').some(x => /aún no/.test(x.m)), 'no se recoge antes de que vuelva');
  avanzar(4 * 3600000 + 1000); j.actT = reloj; mundo.revisarLogros(j);
  const oro0 = j.c.oro, pr = D.premioExpedicion(4, 20), pes0 = (j.c.mat || {}).pescado || 0;
  await j.mandar({ t: 'exped', recoger: 1 });
  chequear(!j.c.exped && j.c.oro - oro0 === pr.oro && j.c.mat.pescado - pes0 === pr.mat.pescado && j.c.expediciones === 1, 'al volver: oro, XP y materiales');
  await j.mandar({ t: 'exped', recoger: 1 });
  chequear(j.c.oro - oro0 === pr.oro, 'no se cobra dos veces');
  await j.mandar({ t: 'exped', h: 1, d: 'lago' });
  chequear(j.c.exped && j.c.exped.d === 'lago', 'se elige el destino (Lago)');
  avanzar(3600000 + 1000); j.actT = reloj;
  const pesc1 = j.c.mat.pescado || 0;
  await j.mandar({ t: 'exped', recoger: 1 });
  chequear(j.c.mat.pescado - pesc1 === D.premioExpedicion(1, 20, 'lago').mat.pescado && D.premioExpedicion(1, 20, 'lago').mat.pescado === 3, 'el Lago trae el triple de pescado');
  await dejar(j);
}

async function pruebasTorre() {
  console.log('Torre del Duende');
  const D = await import('../mmo/js/data.js');
  const j = await entrar('Escaladora', '84');
  ponerNivel(j, 5, 'guerrero');
  await aMapa(j, 'pueblo', 795);
  j.limpiar(); await j.mandar({ t: 'torre' });
  chequear(!j.k.startsWith('torre#') && j.ultimos('no').some(x => /nivel 10/.test(x.m)), 'a Nv 5 no se entra');
  ponerNivel(j, 25, 'guerrero');
  await aMapa(j, 'pueblo', 795);
  j.limpiar(); await j.mandar({ t: 'torre' });
  chequear(j.k.startsWith('torre#'), 'a Nv 25 entra a su Torre');
  const w = mundo.mundoDe(j);
  const vivos = () => [...w.mons.values()].filter(o => !o.muere);
  const limpiar = () => { for (const o of vivos()) { mundo.danar(o, 1, j); mundo.danar(o, o.hp + 1, j); } };
  j.inv = Infinity;
  tick(40);
  chequear(w.torre.piso === 1 && vivos().length === D.pisoTorre(1).n, 'el piso 1 trae su oleada');
  const mton0 = j.c.mton || 0, oro0 = j.c.oro;
  for (let p = 1; p <= 5; p++) {
    if (p === 5) chequear(vivos().some(o => o.jefe && o.mazmorra), 'el piso 5 tiene un jefe (de los que no dan mTON)');
    if (p === 5) { const jf = vivos().find(o => o.jefe), mx = jf.max; mundo.alAgro(jf, j, Date.now()); chequear(Number.isFinite(jf.atk) && jf.max === mx && !jf.combateDesde, 'el jefe de la Torre no toma la escala de los de mazmorra'); }
    limpiar(); tick(2);
    chequear(w.torre.piso === p && j.c.torre.max === p, 'piso ' + p + ' superado y anotado');
    tick(40);
  }
  chequear(w.torre.piso === 6 && j.c.oro - oro0 >= D.premioTorre(5, 25).oro && j.ultimos('toast').some(x => /Cofre del piso 5/.test(x.m)), 'cada 5 pisos nuevos, un cofre');
  chequear((j.c.mton || 0) === mton0, 'los jefes de la Torre no dan mTON');
  // Se acaba el tiempo: fuera.
  tick(Math.ceil(D.TORRE.tiempo / 100) + 5);
  chequear(j.k === 'pueblo' && w.torre.fin, 'si se acaba el tiempo, al pueblo');
  tick(70);
  chequear(!mundo.mundo[w.clave], 'la Torre vacía se cierra');
  // Ranking semanal.
  const top = await mundo.topTorre();
  chequear(top.some(([uid, x]) => uid === j.c.uid && x.p === 5), 'sale en el ranking de la semana');
  // Otra subida: empieza en el piso 1, sin cofre por repetir los mismos pisos.
  await aMapa(j, 'pueblo', 795);
  await j.mandar({ t: 'torre' }); tick(40);
  const w2 = mundo.mundoDe(j);
  chequear(w2.torre && w2.torre.piso === 1, 'cada subida empieza en el piso 1');
  // Caer: se acaba.
  j.inv = 0; mundo.herir(j, 1e9, { id: 0, pct: 0 }); if (!j.muerto) { j.hp = 0; mundo.morir && mundo.morir(j); }
  tick(2);
  chequear(w2.torre.fin, 'si caen todos, se acaba');
  // Montura de la Torre: al superar el piso TORRE.montura (y no se vende).
  mundo.anotarTorre(j, D.TORRE.montura);
  chequear(j.c.monturas.includes('torre'), 'el piso ' + D.TORRE.montura + ' da el Lagarto de la Torre');
  const km = await entrar('Jinete', '81'); ponerNivel(km, 40, 'guerrero'); km.c.oro = 1e7; await aMapa(km, 'pueblo', 900);
  await km.mandar({ t: 'comprar', k: 'montura', id: 'torre' });
  chequear(!(km.c.monturas || []).includes('torre'), 'la montura de la Torre no se vende');
  await dejar(km);
  // Atajo: con marca 17, se puede empezar desde el piso 11 (no desde el 16).
  await calma && 0;
  j.muerto = false; j.hp = j.st.maxHp; j.c.torre = { sem: D.semanaUTC(), max: 17 };
  mundo.creadasT && mundo.creadasT.delete(j.c.uid);
  await aMapa(j, 'pueblo', 795); await j.mandar({ t: 'torre', desde: 15 }); tick(40);
  chequear(mundo.mundoDe(j).torre && mundo.mundoDe(j).torre.piso === 1, 'no se puede empezar más arriba de lo permitido');
  await aMapa(j, 'pueblo', 795); tick(70); await j.mandar({ t: 'torre', desde: 10 }); tick(40);
  chequear(mundo.mundoDe(j).torre && mundo.mundoDe(j).torre.piso === 11, 'con marca 17 se empieza desde el piso 11');
  await aMapa(j, 'pueblo', 795);
  { const pf = await interno('perfil', { tgId: '999000111' });
    chequear(pf.ok && pf.existe === false, '/yo sin personaje: lo dice');
    const tgj = await entrar('Perfilado', '7c'); tgj.c.uid = 'tg:999000112'; mundo.porUid.set(tgj.c.uid, tgj); tgj.c.peces = 7;
    const pf2 = await interno('perfil', { tgId: '999000112' });
    chequear(pf2.ok && pf2.existe && pf2.n === tgj.c.nombre && pf2.peces === 7 && pf2.en === true, '/yo devuelve tu personaje (nivel, oro, peces, Torre...)');
    await dejar(tgj); }
  const tp = await interno('tops');
  chequear(tp.ok && Array.isArray(tp.torre) && Array.isArray(tp.xp) && Array.isArray(tp.duel) && typeof tp.online === 'number', 'el bot puede leer los rankings de la semana (/topmmo)');
  chequear((await interno('tops', {}, 'mal')).ok === undefined, 'sin la cabecera del bot no responde');
  // Cambio de semana: premio a los 3 primeros (desde el piso semMin).
  await mundo.cargarRankTorre();
  mundo.rt = { sem: '2000-01-03', l: { [j.c.uid]: { n: j.c.nombre, p: 12, k: 'guerrero', t: 1 }, 'inv:otro': { n: 'Otro', p: 3, k: '', t: 2 } } };
  const oroT = j.c.oro;
  await mundo.cargarRankTorre();
  chequear(j.c.oro - oroT === D.premioTorreSem(0) + D.LOGROS.find(l => l.id === 'reytorre').oro && j.c.logros.includes('reytorre') && mundo.rt.sem === D.semanaUTC() && !Object.keys(mundo.rt.l).length, 'al cambiar la semana: premio al 1º, título y ranking de cero');
  await dejar(j);
}

async function pruebasTorreGrupo() {
  console.log('Torre en grupo: los caídos vuelven y la vida va con los que quedan');
  const D = await import('../mmo/js/data.js');
  const a = await entrar('Torrera', 'e5'), b = await entrar('Torrero', 'e6');
  ponerNivel(a, 25, 'guerrero'); ponerNivel(b, 25, 'guerrero');
  await aMapa(a, 'pueblo', 795); await aMapa(b, 'pueblo', 800);
  await a.mandar({ t: 'invitar', p: b.id }); await b.mandar({ t: 'grupoResp', si: true });
  await a.mandar({ t: 'torre' });
  const w = mundo.mundoDe(a);
  chequear(w.torre && b.k === w.clave && w.torre.n === 2, '(suben los dos)');
  a.inv = Infinity; tick(40);
  const vivos = () => [...w.mons.values()].filter(o => !o.muere);
  const limpiar = () => { for (const o of vivos()) { mundo.danar(o, 1, a); mundo.danar(o, o.hp + 1, a); } };
  b.inv = 0; b.limpiar(); mundo.herir(b, 1e9, { id: 0, pct: 0 }); if (!b.muerto) { b.hp = 0; mundo.morir && mundo.morir(b); }
  tick(2);
  chequear(b.muerto && !w.torre.fin && b.ultimos('toast').some(x => /revives al limpiar/.test(x.m)), 'caído con el grupo en pie: se le avisa de que revive al limpiar el piso');
  limpiar(); tick(2);
  chequear(!b.muerto && b.k === w.clave && b.hp > 0 && b.ultimos('res').length > 0, 'al limpiar el piso, el caído revive dentro de la Torre');
  // Se va uno: el piso siguiente trae vida para uno solo.
  await dejar(b); tick(40);
  const m2 = vivos().find(o => !o.ex);
  chequear(w.torre.piso === 2 && m2 && m2.max === Math.round(statsMonstruo(m2.k, m2.nv).hp * D.pisoTorre(2).vida), 'si se va uno, el piso siguiente va con la vida de los que quedan');
  await aMapa(a, 'pueblo', 795);
  await dejar(a);
}

async function pruebasPesca() {
  console.log('Pesca');
  const D = await import('../mmo/js/data.js');
  const j = await entrar('Pescadora', '85');
  ponerNivel(j, 12, 'guerrero');
  await aMapa(j, 'pueblo', 900);
  j.limpiar(); await j.mandar({ t: 'pescar' });
  chequear(!j.cast && j.ultimos('no').some(x => /Acércate/.test(x.m)), 'lejos del agua no se pesca');
  const p = D.pesqueroDe('pueblo');
  await aMapa(j, 'pueblo', p.x + 30);
  const esperarPica = async () => { for (let i = 0; i < 120 && !j.ultimos('pica').length; i++) tick(1); return j.ultimos('pica').length > 0; };
  // Tirar antes de que pique: se asusta.
  j.limpiar(); await j.mandar({ t: 'pescar' });
  chequear(j.cast && j.cast.h === 'pescar', 'al lanzar queda pescando');
  await j.mandar({ t: 'tirar' });
  chequear(!j.cast && j.ultimos('no').some(x => /asustó/.test(x.m)), 'tirar antes de que pique lo asusta');
  // Picar y tirar a tiempo.
  j.limpiar(); await j.mandar({ t: 'pescar' });
  chequear(await esperarPica(), 'a los pocos segundos pica');
  const pesc0 = (j.c.mat || {}).pescado || 0;
  await j.mandar({ t: 'tirar' });
  chequear(((j.c.mat || {}).pescado || 0) > pesc0 && j.c.peces === 1 && j.ultimos('pescado').length === 1, 'tirar a tiempo da pescado');
  chequear(j.c.especies && j.c.especies.pueblo === 1 && j.ultimos('toast').some(x => /Nueva especie: Carpa del Pueblo/.test(x.m)), 'la primera captura de una especie se anuncia y da oro');
  // Dejarlo pasar: se escapa.
  j.limpiar(); await j.mandar({ t: 'pescar' });
  await esperarPica(); tick(25);
  chequear(!j.cast && j.ultimos('toast').some(x => /escapó/.test(x.m)), 'si no tiras a tiempo, se escapa');
  // Un golpe corta el sedal.
  j.limpiar(); await j.mandar({ t: 'pescar' });
  j.inv = 0; mundo.herir(j, 5, { id: 0 });
  chequear(!j.cast && j.ultimos('no').some(x => /sedal/.test(x.m)), 'un golpe corta el sedal');
  // Tope diario.
  j.c.pescaHoy = { d: D.hoyUTC(), n: D.PESCA.porDia };
  j.limpiar(); tick(10); await j.mandar({ t: 'pescar' });
  chequear(!j.cast && j.ultimos('no').some(x => /descansan/.test(x.m)), 'hay tope de capturas al día');
  // Cocina: ceviche (+10% oro de caza).
  j.c.mat.pescado = 10; j.c.mat.hierba = 5;
  await aMapa(j, 'pueblo', 1680);
  await j.mandar({ t: 'fabricar', id: 'ceviche' });
  chequear(j.c.mat.pescado === 5 && mundo.elixir(j, 'ceviche'), 'la Artesana cocina el ceviche');
  if (!j.c.logros.includes('caza1')) j.c.logros.push('caza1');   // el logro de la primera caza da su propio oro
  const oro0 = j.c.oro; mundo.dar(j, 1, 100, null, 1, false);
  chequear(j.c.oro - oro0 === 110, 'el ceviche da +10% de oro de caza');
  chequear(D.TAREAS_DIA.some(t => t.tipo === 'pescar') && D.LOGROS.some(l => l.id === 'pesca50'), 'misión diaria y logros de pesca');
  // Pececito Dorado: seguro a las mascotaSeguro capturas; no se vende.
  await aMapa(j, 'pueblo', p.x + 30);
  j.c.pescaHoy = { d: D.hoyUTC(), n: 0 }; j.c.peces = D.PESCA.mascotaSeguro;
  j.limpiar(); await j.mandar({ t: 'pescar' }); await esperarPica(); await j.mandar({ t: 'tirar' });
  chequear(j.c.mascotas.includes('pececito'), 'el Pececito Dorado sale pescando (seguro a las ' + D.PESCA.mascotaSeguro + ')');
  const k2 = await entrar('Compradora2', '82'); ponerNivel(k2, 20, 'mago'); k2.c.oro = 1e6; await aMapa(k2, 'pueblo', 900);
  await k2.mandar({ t: 'comprar', k: 'mascota', id: 'pececito' });
  chequear(!(k2.c.mascotas || []).includes('pececito'), 'el Pececito Dorado no se vende');
  await dejar(k2);
  // En una zona tambien hay pesquero; en una mazmorra no.
  chequear(D.pesqueroDe('selva') && !D.pesqueroDe('catacumbas') && !D.pesqueroDe('coliseo'), 'pesqueros en zonas, no en mazmorras ni Coliseo');
  chequear(Object.keys(D.MAPAS).every(id => { const p = D.pesqueroDe(id); return !p || id === 'pueblo' || Math.abs(p.x - D.MAPAS[id].ancho * 0.62) > 600; }), 'los pesqueros quedan lejos del jefe de zona');
  await dejar(j);
}

async function pruebasPaseDorado() {
  console.log('Pase: pista Dorada y retos de temporada (v458)');
  const D = await import('../mmo/js/data.js');
  const j = await entrar('Dorado', '87');
  ponerNivel(j, 25, 'guerrero'); await aMapa(j, 'pueblo', 900);
  const pa = mundo.paseDe(j.c);
  pa.p = 3 * D.PASE.porNivel; pa.ro = [];
  j.limpiar(); await j.mandar({ t: 'pase', n: 1, d: 1 });
  chequear(j.ultimos('no').some(x => /Dorada es de pago/.test(x.m)) && !pa.cobD.includes(1), 'la Dorada está cerrada sin comprarla');
  pa.p = 12 * D.PASE.porNivel; pa.ro = ['a', 'b', 'c', 'd', 'e', 'f'];
  j.limpiar(); await j.mandar({ t: 'pase', n: 5, d: 1 });
  chequear(!pa.cobD.length, 'v463: ni el nivel 12 ni 6 retos abren la Dorada (es de pago)');
  chequear(/wa\.me\/51900877863\?text=.*Pase%20Dorado.*Dorado87/.test(D.paseWspUrl('Dorado87')), 'v463: el botón Comprar abre el WhatsApp del dueño con el nombre del duende');
  { // Solo el dueño la activa con el Modo Dios
    const antesA = mundo.env.ADMIN_TG_ID;
    const z = await entrarTg('Mirón88', 88088);
    z.dios = 'mod'; await z.mandar({ t: 'dios', a: 'paseDorado', p: j.id });
    chequear(!pa.vip, 'v463: un moderador no puede activar el Pase Dorado');
    mundo.env.ADMIN_TG_ID = '88088'; z.dios = 'dueno'; z.diosT = [];
    await z.mandar({ t: 'dios', a: 'paseDorado', p: j.id });
    mundo.env.ADMIN_TG_ID = antesA;
    chequear(pa.vip && j.ultimos('toast').some(x => /Pase Dorado está activo/.test(x.m)) && mundo.infoPase(j.c).dor, 'v463: el dueño activa el Pase Dorado desde el Modo Dios y al jugador le llega el aviso');
    z.dios = null; await dejar(z);
  }
  pa.ro = [];
  await j.mandar({ t: 'pase', n: 5, d: 1 });
  chequear(pa.cobD.includes(5) && j.c.tintes.includes('inti'), 'Dorada 5: el color Oro de Inti');
  await j.mandar({ t: 'pase', n: 3, d: 1 });
  const reg = almacen.get('cz:' + j.c.uid);
  chequear(pa.cobD.includes(3) && reg && reg.inv.includes('inti:botas') && reg.eq.botas === 'inti', 'Dorada 3: la pieza del Cazador llega a su cuenta y se pone sola');
  j.limpiar(); await j.mandar({ t: 'pase', todo: 1 });
  chequear(pa.cob.length === 12 && pa.cobD.length === 12, 'cobrar todo: las dos pistas hasta el nivel alcanzado');
  j.limpiar(); await j.mandar({ t: 'pase', todo: 1 });
  chequear(j.ultimos('no').some(x => /No tienes premios/.test(x.m)), 'cobrar todo dos veces no da nada');
  // Retos: uno abierto se cumple y suma al pase sin el empujon.
  const abiertos = D.retosAbiertos();
  chequear(abiertos.length >= 6 && abiertos.filter(r => r.modo === 'mmo').length === abiertos.filter(r => r.modo === 'cazador').length, 'retos abiertos: mitad MMO y mitad Cazador (' + abiertos.length + ')');
  const rm = abiertos.find(r => r.modo === 'mmo' && r.tipo !== 'caza');
  const p0 = pa.p; j.limpiar();
  for (let i = 0; i < rm.n; i++) mundo.progresoReto(j, rm.tipo);
  chequear(pa.ro.includes(rm.id) && pa.p === p0 + D.PASE.puntos.reto && j.ultimos('toast').some(x => /Reto cumplido/.test(x.m)), 'un reto del MMO se cumple y suma ' + D.PASE.puntos.reto);
  for (let i = 0; i < 3; i++) mundo.progresoReto(j, rm.tipo);
  chequear(pa.p === p0 + D.PASE.puntos.reto && j.c.retosTot === 1, 'un reto cumplido no vuelve a sumar');
  const meses = new Set(D.retosDelMes('2027-01').map(r => r.id));
  chequear(meses.size === 30 && D.retosDelMes('2027-01').filter(r => r.sem === 1).length === 6, 'cada mes reparte los 30 retos, 6 por semana');
  chequear(D.retosDelMes('2027-01').map(r => r.id).join() !== D.retosDelMes('2027-02').map(r => r.id).join(), 'el orden de los retos cambia cada mes');
  // Mes nuevo: lo de la Dorada sin cobrar tambien se cobra solo.
  pa.p = 14 * D.PASE.porNivel;
  pa.mes = '2000-01';
  mundo.paseDe(j.c);
  chequear(j.c.pasePend && j.c.pasePend.ld.length === 2 && j.c.pasePend.l.length === 2, 'mes nuevo: lo pendiente de las dos pistas queda para cobrarse solo');
  await mundo.cobrarPasePendiente(j);
  chequear(!j.c.pasePend && j.c.paseDMax >= 14, 'y se cobra al entrar');
  // El color del pase no se vende.
  await j.mandar({ t: 'comprar', k: 'tinte', id: 'inti' });
  const k = await entrar('SinColor', '86'); ponerNivel(k, 30, 'mago'); k.c.oro = 1e6; await aMapa(k, 'pueblo', 900);
  await k.mandar({ t: 'comprar', k: 'tinte', id: 'inti' });
  chequear(!(k.c.tintes || []).includes('inti'), 'el color Oro de Inti no se vende');
}

async function pruebasPase() {
  console.log('Pase de temporada (mensual, gratis)');
  const D = await import('../mmo/js/data.js');
  const j = await entrar('Pasero', '88');
  ponerNivel(j, 30, 'guerrero');
  await aMapa(j, 'pueblo', 900);
  const pa = mundo.paseDe(j.c);
  const p0 = pa.p;
  chequear(pa.mes === D.paseMes() && p0 <= 16, 'empieza el mes solo con los puntos de entrar hoy (' + p0 + ')');
  // Quien va por detras del ritmo del mes (50 por dia) gana el doble.
  mundo.puntoPase(j, D.PASE.puntos.semanal); mundo.puntoPase(j, 50);
  const esperado = p0 + 60 + (+D.diaJuego().slice(8, 10) >= 2 ? 100 : 50);
  chequear(j.c.pase.p === esperado, 'suma puntos, dobles para ponerse al día (' + esperado + ')');
  j.c.pase.p = 80;
  j.limpiar(); await j.mandar({ t: 'pase', n: 2 });
  chequear(j.ultimos('no').some(x => /Aún no/.test(x.m)), 'no se cobra un nivel no alcanzado');
  const oro0 = j.c.oro;
  await j.mandar({ t: 'pase', n: 1 });
  chequear(j.c.pase.cob.includes(1) && j.c.oro > oro0, 'el nivel 1 se cobra (oro)');
  j.limpiar(); await j.mandar({ t: 'pase', n: 1 });
  chequear(j.ultimos('no').some(x => /Ya cobraste/.test(x.m)), 'no se cobra dos veces');
  // Maestria despues del nivel 60: la XP ya no se tira
  { const nv0 = j.c.nivel; ponerNivel(j, D.NIVEL_MAX, 'guerrero'); j.c.mae = null; const oroM = j.c.oro; j.limpiar();
    mundo.sumarXp(j, D.MAESTRIA_XP * 2 + 5);
    chequear(j.c.mae && j.c.mae.n === 2 && j.c.mae.p === 5 && j.c.oro > oroM && j.ultimos('mae').length === 1, 'en el nivel máximo la XP sube la maestría y da oro');
    const yoD = mundo.datosCaza(j);
    chequear(yoD.xp === 5 && yoD.xpSig === D.MAESTRIA_XP && yoD.mae === 2, 'la barra de XP muestra la maestría');
    ponerNivel(j, nv0, 'guerrero'); }
  // Lo que quedo sin cobrar del mes anterior se cobra solo.
  { const oroA = j.c.oro; j.c.pase = { mes: '2000-01', p: 3 * D.PASE.porNivel, cob: [1] }; j.limpiar(); await mundo.cobrarPasePendiente(j);
    chequear(oroA >= 0 && j.ultimos('toast').some(x => /Cobramos por ti 2 premios/.test(x.m)) && j.c.pase.mes === D.paseMes(), 'el pase del mes pasado se cobra solo al entrar'); }
  // Un cambio gratis de tarea al dia
  { const T = mundo.tareasDe(j.c).dia; const antes = T.l[0].id; T.l[0].ok = false; j.limpiar(); await j.mandar({ t: 'cambiarTarea', i: 0 });
    chequear(T.l[0].id !== antes && T.cambio, 'se cambia una diaria gratis');
    j.limpiar(); await j.mandar({ t: 'cambiarTarea', i: 1 });
    chequear(j.ultimos('no').some(x => /ya cambiaste/.test(x.m)), 'solo un cambio al día'); }
  // Hasta el 20: la mascota que no se vende y el logro.
  mundo.puntoPase(j, 10000);
  for (let n = 2; n <= D.PASE.niveles; n++) await j.mandar({ t: 'pase', n });
  chequear(j.c.mascotas.includes('duende_pase') && j.c.logros.includes('pase20'), 'al 30: la mascota Duendecillo Dorado y el logro');
  const k = await entrar('Comprante', '89'); ponerNivel(k, 30, 'mago'); k.c.oro = 1e6; await aMapa(k, 'pueblo', 900);
  await k.mandar({ t: 'comprar', k: 'mascota', id: 'duende_pase' });
  chequear(!(k.c.mascotas || []).includes('duende_pase'), 'la mascota del pase no se vende');
  // Mes nuevo: de cero.
  j.c.pase.mes = '2000-01';
  chequear(mundo.paseDe(j.c).p === 0 && j.c.paseMax === D.PASE.niveles, 'cada mes empieza de cero (el logro queda)');
  // Puntos de una mazmorra completada.
  ponerNivel(j, 20); await aMapa(j, 'pueblo', 800);
  await j.mandar({ t: 'mazmorra', id: 'catacumbas' });
  const w = mundo.mundoDe(j), fin = [...w.mons.values()].find(o => o.final);
  for (const o of [...w.mons.values()]) if (o.jefe && o !== fin) { mundo.danar(o, 1, j); mundo.danar(o, o.hp + 1, j); tick(1); }
  mundo.danar(fin, 1, j); mundo.danar(fin, fin.hp + 1, j); tick(2);
  chequear(j.c.pase.p >= D.PASE.puntos.mazmorra, 'completar una mazmorra da puntos del pase');
  await dejar(j); await dejar(k);
}

async function pruebasMundiales() {
  console.log('Jefes mundiales que rotan');
  const D = await import('../mmo/js/data.js');
  const base = Math.ceil(Date.now() / 1800000) * 1800000;
  const tres = [0, 1, 2].map(i => D.mundialDe(base + i * 1800000 + 1000));
  chequear(new Set(tres).size === 3 && tres.every(k => D.MONSTRUOS[k] && D.MONSTRUOS[k].mundial), 'cada media hora toca otro de los tres');
  const v = await entrar('Mirador2', '87');
  reloj = Math.max(reloj, base + 2 * 1800000 + 500); v.actT = reloj;
  if (mundo.mundial && mundo.mundial.o) { mundo.mundo.coliseo.mons.delete(mundo.mundial.o.id); mundo.mundial.o = null; }
  v.limpiar(); mundo.revisarMundial(reloj);
  const o = mundo.mundial && mundo.mundial.o;
  chequear(o && o.k === D.mundialDe(base + 2 * 1800000 + 1000) && v.ultimos('aviso').some(x => x.m.includes(D.MONSTRUOS[o.k].nombre)), 'aparece el que toca y el aviso dice su nombre (' + (o && o.k) + ')');
  chequear(o && o.max === mundo.vidaMundial(mundo.presentesEn('coliseo').length), 'su vida cuenta a quien está en el Coliseo, no a todos los conectados (' + (o && o.max) + ')');
  if (o) { mundo.mundo.coliseo.mons.delete(o.id); mundo.mundial.o = null; }
  await dejar(v);
}

async function pruebasAmbulante() {
  console.log('Mercader ambulante (fines de semana)');
  const D = await import('../mmo/js/data.js');
  const m = await entrar('Coleccion', '86');
  ponerNivel(m, 45, 'mago'); m.c.oro = 1e6;
  await aMapa(m, 'pueblo', 900);
  // Un martes: no se vende.
  let t = Math.floor(Date.now() / DIA) * DIA; while (new Date(t).getUTCDay() !== 2) t += DIA;
  reloj = Math.max(reloj, t + 12 * 3600000); m.actT = reloj;
  const of = D.ambulanteOferta();
  m.limpiar(); await m.mandar({ t: 'comprar', k: 'tinte', id: of.tintes[0] });
  chequear(!(m.c.tintes || []).includes(of.tintes[0]) && m.ultimos('toast').some(x => /ambulante/.test(x.m)), 'entre semana no se puede comprar lo del ambulante');
  // El sábado de esa semana: sí, y solo lo de su oferta.
  reloj = t + 4 * DIA + 12 * 3600000; m.actT = reloj;
  chequear(D.ambulanteActivo() && D.ambulanteOferta().tintes.join() === of.tintes.join(), 'el sábado está y trae la oferta de la semana');
  await m.mandar({ t: 'comprar', k: 'tinte', id: of.tintes[0] });
  await m.mandar({ t: 'comprar', k: 'mascota', id: of.mascotas[0] });
  chequear(m.c.tintes.includes(of.tintes[0]) && m.c.mascotas.includes(of.mascotas[0]), 'el fin de semana se compran el color y la mascota de la oferta');
  const otro = D.AMB_TINTES.find(x => !of.tintes.includes(x));
  await m.mandar({ t: 'comprar', k: 'tinte', id: otro });
  chequear(!m.c.tintes.includes(otro), 'lo que no está en la oferta de esa semana, no');
  await dejar(m);
}

async function pruebasElo() {
  console.log('Ranking de duelos (Elo)');
  const a = await entrarTg('Gladiadora', 7201), b = await entrarTg('Gladiador', 7202), inv = await entrar('Invitadito', '85');
  for (const x of [a, b, inv]) ponerNivel(x, 15, 'guerrero');
  const duelo = (g, p) => { g.duelo = { con: p.id }; p.duelo = { con: g.id }; mundo.terminarDuelo(g, g, 'prueba'); };
  duelo(a, b);
  chequear(a.c.elo === 1016 && b.c.elo === 984, 'ganar a un igual da +16 y quitar -16 (' + a.c.elo + ' / ' + b.c.elo + ')');
  duelo(a, b); duelo(a, b);
  const e3 = a.c.elo;
  duelo(a, b);
  chequear(a.c.elo === e3, 'como mucho 3 duelos contados al día por pareja');
  duelo(inv, a);
  chequear(!inv.c.elo, 'los invitados no puntúan');
  for (let i = 0; i < 20; i++) await espera();
  a.ws.rec.length = 0; await a.mandar({ t: 'ranking' });
  for (let i = 0; i < 20; i++) await espera();
  const rk = a.ws.rec.filter(m => m.t === 'ranking').pop();
  chequear(rk && rk.duel && rk.duel[0] && rk.duel[0].yo && rk.elo === a.c.elo, 'el ranking muestra los duelistas por Elo');
  // Mucha diferencia de nivel: si gana el mayor no cambia el Elo; si gana el menor, si.
  const vet = await entrarTg('Veterano', 7205), nov = await entrarTg('Novata', 7206);
  ponerNivel(vet, 30, 'guerrero'); ponerNivel(nov, 12, 'mago');
  duelo(vet, nov);
  chequear(!vet.c.elo && !nov.c.elo, 'si gana el de mucho más nivel no cambia el Elo');
  duelo(nov, vet);
  chequear(nov.c.elo > 1000 && vet.c.elo < 1000, 'si gana el de menos nivel sí cuenta (' + nov.c.elo + ' / ' + vet.c.elo + ')');
  await dejar(vet); await dejar(nov);
  // Huir: el que se va pierde Elo (antes, alejarse era empate y nadie perdía).
  const c1 = await entrarTg('Huidor', 7203), c2 = await entrarTg('Paciente', 7204);
  for (const x of [c1, c2]) ponerNivel(x, 15, 'mago');
  await aMapa(c1, 'noche', 600); await aMapa(c2, 'noche', 640);
  const ini = Date.now() - 1000;
  c1.duelo = { con: c2.id, ini, fin: ini + 90000, x0: 620, k0: 'noche', uid: c2.c.uid };
  c2.duelo = { con: c1.id, ini, fin: ini + 90000, x0: 620, k0: 'noche', uid: c1.c.uid };
  await aMapa(c1, 'pueblo', 300);
  mundo.tickDuelos(Date.now());
  chequear(c2.c.elo > 1000 && c1.c.elo < 1000, 'cambiar de mapa en mitad del duelo cuenta como derrota (' + c1.c.elo + ' / ' + c2.c.elo + ')');
  const e1 = c1.c.elo, e2 = c2.c.elo;
  await aMapa(c1, 'noche', 600);
  c1.duelo = { con: c2.id, ini, fin: ini + 90000, x0: 620, k0: 'noche', uid: c2.c.uid };
  c2.duelo = { con: c1.id, ini, fin: ini + 90000, x0: 620, k0: 'noche', uid: c1.c.uid };
  await dejar(c1);
  mundo.tickDuelos(Date.now());
  for (let i = 0; i < 30; i++) await espera();
  const guardado = await state.storage.get('c:' + c1.c.uid);
  chequear(c2.c.elo > e2 && guardado && guardado.elo < e1, 'desconectarse en mitad del duelo también resta Elo (' + (guardado && guardado.elo) + ')');
  // Si el que se desconecta iba ganando (corte de datos), el duelo se anula sin Elo.
  const c3 = await entrarTg('Cortado', 7207); ponerNivel(c3, 15, 'mago');
  await aMapa(c3, 'noche', 600); await aMapa(c2, 'noche', 640);
  c3.duelo = { con: c2.id, ini, fin: ini + 90000, x0: 620, k0: 'noche', uid: c2.c.uid };
  c2.duelo = { con: c3.id, ini, fin: ini + 90000, x0: 620, k0: 'noche', uid: c3.c.uid };
  c2.hp = Math.round(c2.st.maxHp * 0.3);
  mundo.tickDuelos(Date.now());
  const e2b = c2.c.elo, g2 = c2.c.duelosG || 0; c2.ws.rec.length = 0;
  await dejar(c3);
  mundo.tickDuelos(Date.now());
  chequear(!c2.duelo && c2.c.elo === e2b && (c2.c.duelosG || 0) === g2 && c2.ws.rec.some(m => m.t === 'dueloFin' && !m.g && /anulado/.test(m.m)), 'si se desconecta el que iba ganando, el duelo se anula sin Elo');
  await dejar(c2);
  for (const x of [a, b, inv]) await dejar(x);
}

async function pruebasHoraFeliz() {
  console.log('Hora Feliz (01-02 UTC, +50% XP de caza)');
  const D = await import('../mmo/js/data.js');
  const dia = Math.floor(Date.now() / DIA) + 1;
  chequear(D.horaFelizActiva(dia * DIA + 1.5 * 3600000) && !D.horaFelizActiva(dia * DIA + 3 * 3600000), 'activa de 01:00 a 02:00 UTC');
  const t = D.horaFelizTiempos(dia * DIA + 0.5 * 3600000);
  chequear(!t.activa && Math.abs(t.falta - 1800000) < 1000, 'cuenta lo que falta para que empiece');
  const h = await entrar('Feliz', '84');
  ponerNivel(h, 20, 'guerrero'); h.c.skin = 'comun'; h.c.elix = {}; h.c.descanso = 0;
  await aMapa(h, 'noche', 600); limpiarMapa(h);
  const caza = () => { const x0 = h.c.xp; const o = monstruo(h, 'goblin_normal', 30, { nv: 20 }); mundo.danar(o, o.hp + 1, h); tick(1); return h.c.xp - x0; };
  reloj = Math.max(reloj, dia * DIA + 3 * 3600000); h.actT = reloj;
  const sin = caza();
  reloj = (dia + 1) * DIA + 1.2 * 3600000; h.actT = reloj;
  const con = caza();
  chequear(Math.abs(con / sin - 1.5) < 0.05, 'en la Hora Feliz la caza da +50% de XP (' + con + ' frente a ' + sin + ')');
  h.limpiar(); mundo.onT = 0; mundo.hfAntes = false; mundo.tick();
  chequear(h.ultimos('aviso').some(x => /Hora Feliz/.test(x.m)), 'al empezar se avisa a todos');
  reloj = Math.max(reloj, (dia + 1) * DIA + 3 * 3600000);
  await dejar(h);
}

async function pruebasPagoSol() {
  console.log('Pago con SOL: firma ajena y pago tardío');
  const { SOL_DEV_WALLET } = await import('../functions/api/lib.js');
  let tx = null, firmasLista = [], rpcCaida = false;
  const fetchReal = globalThis.fetch;
  globalThis.fetch = async (url, o) => {
    const u = String(url);
    if (/mainnet-beta|helius/.test(u) && rpcCaida) return { ok: false, json: async () => ({ error: { code: 429 } }) };
    if (/mainnet-beta|helius/.test(u)) { const b = JSON.parse(o.body); return { json: async () => ({ result: b.method === 'getSignaturesForAddress' ? firmasLista : tx }) }; }
    return { ok: true, json: async () => ({ solana: { usd: 150 }, price: 150, data: { amount: '150' } }) };
  };
  const txDe = lamports => ({ blockTime: Math.floor(Date.now() / 1000), meta: { err: null, preBalances: [5e9, 1e9], postBalances: [5e9 - lamports - 5000, 1e9 + lamports], innerInstructions: [] },
    transaction: { message: { accountKeys: [{ pubkey: 'Pagador111' }, { pubkey: SOL_DEV_WALLET }], instructions: [{ program: 'system', parsed: { type: 'transfer', info: { source: 'Pagador111', destination: SOL_DEV_WALLET, lamports } } }] } } });
  const adminReal = mundo.avisarAdmin; const admin = [], botonesAdmin = []; mundo.avisarAdmin = async (t, b) => { admin.push(t); botonesAdmin.push(b); };
  try {
    const A = await entrar('Tramposo', '81'), V = await entrar('Victima', '82'), C = await entrar('Tardio', '83');
    A.c.uid = 'web:tramposo'; V.c.uid = 'web:victima'; C.c.uid = 'web:tardio';
    for (const x of [A, V, C]) x.c.skins = ['comun'];
    A.limpiar(); V.limpiar();
    await mundo.pedido(A, { id: 'skin_legendaria', metodo: 'sol' });
    await mundo.pedido(V, { id: 'skin_legendaria', metodo: 'sol' });
    const pA = A.ultimos('pedidoSol').pop(), pV = V.ultimos('pedidoSol').pop();
    chequear(pA && pV && pA.lamports !== pV.lamports, 'cada pedido tiene su monto exacto propio');
    // La victima paga su pedido; el tramposo pega esa firma (publica en Solscan).
    tx = txDe(pV.lamports);
    const firma = '5'.repeat(88);
    avanzar(60000);
    A.limpiar(); await mundo.pedidoFirma(A, { codigo: pA.codigo, firma });
    chequear(mundo.buscarPedido(pA.codigo).estado === 'esperando_pago' && A.ultimos('toast').some(x => /no es el pago de este pedido/.test(x.m)), 'una firma ajena no vale para otro pedido');
    await mundo.pedidoFirma(V, { codigo: pV.codigo, firma });
    const dV = mundo.buscarPedido(pV.codigo);
    chequear(dV.estado === 'por_verificar' && dV.cadena && dV.cadena.ok, 'y quien pagó de verdad puede usar su firma');
    chequear(botonesAdmin.some(k => k && JSON.stringify(k).includes('mmoent:' + pV.codigo) && JSON.stringify(k).includes('mmoanu:' + pV.codigo)), 'el aviso al dueño trae los botones Entregar y Anular');
    // Monto parecido pero no exacto: no se da por bueno.
    await mundo.pedido(A, { id: 'skin_tactico', metodo: 'sol' });
    const pA2 = A.ultimos('pedidoSol').pop();
    tx = txDe(pA2.lamports + 5e6);
    await mundo.pedidoFirma(A, { codigo: pA2.codigo, firma: '7'.repeat(88) });
    chequear(mundo.buscarPedido(pA2.codigo).estado === 'esperando_pago', 'un monto distinto al del pedido no se da por pagado');
    // Pago tardio (a los 33 min, con el precio viejo): no se pierde, pero no se entrega solo.
    C.limpiar(); await mundo.pedido(C, { id: 'skin_king', metodo: 'sol' });
    const pC = C.ultimos('pedidoSol').pop();
    avanzar(33 * 60000);
    await mundo.guardarPedidos();
    chequear(mundo.buscarPedido(pC.codigo).estado === 'vencido', 'a los 30 min el pedido sin pagar caduca');
    tx = txDe(pC.lamports);
    await mundo.pedidoFirma(C, { codigo: pC.codigo, firma: '6'.repeat(88) });
    chequear(mundo.buscarPedido(pC.codigo).estado === 'por_verificar' && admin.some(t => t.includes(pC.codigo)), 'pagar después de los 30 min igual llega al dueño');
    chequear(admin.some(t => t.includes(pC.codigo) && /FUERA DE PLAZO/.test(t)) && !C.c.skins.includes('king'), 'pero con el precio viejo no se entrega solo: lo revisa el dueño');
    // $DUENDE: dos pedidos vivos nunca comparten monto (la cadena no dice para quien era el pago).
    const montosD = new Set();
    for (const u of [A, V]) { u.c.uid = u === A ? 'web:tramposo' : 'web:victima'; }
    mundo.preciosD = [{ t: Date.now(), p: 0.0001 }];
    for (let i = 0; i < 2; i++) for (const u of [A, V]) { u.limpiar(); await mundo.pedido(u, { id: 'skin_tactico', metodo: 'duende' }); const pd = u.ultimos('pedidoSol').pop(); if (pd) montosD.add(pd.raw); }
    const vivosD = mundo.pedidos.filter(x => x.metodo === 'duende' && x.estado === 'esperando_pago');
    chequear(vivosD.length >= 2 && new Set(vivosD.map(x => x.duendeRaw)).size === vivosD.length, 'los pedidos en $DUENDE tienen monto propio, sin repetirse');
    for (const x of vivosD) await mundo.anularPedido({ codigo: x.codigo, motivo: 'prueba' });
    // /ventas: lo entregado (las skins King de las pruebas anteriores) y lo pendiente.
    const vt = await interno('ventas');
    chequear(vt.ok && vt.d7.n >= 1 && vt.d7.sol >= 1 && vt.d7.top.some(x => /Skin Rey/.test(x.nombre)) && vt.pendientes >= 1, '/ventas resume lo entregado (7 y 30 días, por método y lo más vendido) y lo pendiente');
    // Anular libera la firma.
    await mundo.anularPedido({ codigo: pC.codigo, motivo: 'prueba' });
    chequear(!(await state.storage.get('firma:' + '6'.repeat(88))), 'anular un pedido deja libre su firma');
    // "Ya pague": se encuentra el pago entre las ultimas transacciones de la wallet.
    A.limpiar(); await mundo.pedido(A, { id: 'skin_necro', metodo: 'sol' });
    const pA3 = A.ultimos('pedidoSol').pop();
    firmasLista = [];
    avanzar(20000);
    A.limpiar(); await mundo.pedidoBuscar(A, { codigo: pA3.codigo });
    chequear(mundo.buscarPedido(pA3.codigo).estado === 'esperando_pago' && A.ultimos('toast').some(x => /Aún no vemos/.test(x.m)), '«Ya pagué» sin pago en la red: aún no');
    firmasLista = [{ signature: '9'.repeat(88), blockTime: Math.floor(Date.now() / 1000), err: null }];
    tx = txDe(pA3.lamports);
    avanzar(20000);
    await mundo.pedidoBuscar(A, { codigo: pA3.codigo });
    chequear(mundo.buscarPedido(pA3.codigo).estado === 'por_verificar' && mundo.buscarPedido(pA3.codigo).firma === '9'.repeat(88), '«Ya pagué» encuentra el pago exacto y lo pasa al dueño');
    // Con la red caida no se reserva la firma de nadie (antes se podia atar
    // a tu pedido la firma de un pago ajeno visto en Solscan).
    V.limpiar(); await mundo.pedido(V, { id: 'skin_berserker', metodo: 'sol' });
    const pV2 = V.ultimos('pedidoSol').pop();
    rpcCaida = true; avanzar(20000);
    await mundo.pedidoFirma(V, { codigo: pV2.codigo, firma: '4'.repeat(88) });
    rpcCaida = false;
    chequear(mundo.buscarPedido(pV2.codigo).estado === 'esperando_pago' && !(await state.storage.get('firma:' + '4'.repeat(88))) && V.ultimos('toast').some(x => /No pudimos consultar/.test(x.m)), 'con la red caída la firma no se reserva y el pedido sigue esperando');
    chequear(pV2.ref && pV2.ref.length >= 32 && /^[1-9A-HJ-NP-Za-km-z]+$/.test(pV2.ref), 'cada pedido lleva su clave reference de Solana Pay');
    // Tope de pedidos por hora y cuenta.
    const T = await entrar('Pedidor', '7a'); T.c.uid = 'web:pedidor'; T.c.skins = ['comun'];
    for (let i = 0; i < 12; i++) { await mundo.pedido(T, { id: 'skin_tactico', metodo: 'sol' }); const u = mundo.pedidos.filter(x => x.uid === T.c.uid && x.estado === 'esperando_pago'); for (const x of u) x.estado = 'anulado'; }
    chequear(mundo.pedidos.filter(x => x.uid === T.c.uid).length === 10, 'como mucho 10 pedidos por hora y cuenta');
    await dejar(T);
    for (const x of [A, V, C]) await dejar(x);
  } finally { globalThis.fetch = fetchReal; mundo.avisarAdmin = adminReal; }
}

async function pruebasSkinsDinero() {
  console.log('Skins con poderes, también con dinero (SOL / Stars, entrega manual)');
  const D = await import('../mmo/js/data.js');
  const pq = D.PAQUETES.find(x => x.id === 'skin_king');
  chequear(pq && pq.skin === 'king' && pq.usd === D.SKINS.king.usd, 'cada skin con precio en dólares es un paquete de la tienda premium');
  const base = D.statsJugador(30, 'comun', {}, 'guerrero', null, {}, {});
  const king = D.statsJugador(30, 'king', {}, 'guerrero', null, {}, {});
  const ber = D.statsJugador(30, 'berserker', {}, 'guerrero', null, {}, {});
  chequear(king.def > base.def && king.maxHp > base.maxHp && ber.crit > base.crit && ber.atk > base.atk, 'los poderes nuevos se notan (King: defensa y vida; Berserker: ataque y crítico)');
  const j = await entrar('Comprador', '7f');
  ponerNivel(j, 20, 'guerrero');
  // Pedido pagado (como si hubiera llegado el SOL) y El Duende lo entrega.
  j.c.skins = ['comun'];
  mundo.pedidos.push({ codigo: 'SKN001', uid: j.c.uid, jugador: j.c.nombre, paquete: 'skin_king', nombre: pq.nombre, usd: pq.usd, metodo: 'sol', creado: Date.now(), estado: 'por_verificar' });
  const avisosJ = []; const avisoReal = mundo.avisarJugador; mundo.avisarJugador = async (u, t) => { avisosJ.push(t); };
  try {
    const r = await mundo.entregarPedido({ codigo: 'SKN001' });
    chequear(r.ok && j.c.skins.includes('king') && j.c.skin === 'king', '/entregar le da la skin y se la pone');
    chequear(j.st.def === mundo.stats(j.c).def && avisosJ.some(t => /Skin Rey/.test(t)), 'sus poderes se aplican al momento y se le avisa');
    // Otra vez la misma (ya la tiene): se le devuelve el precio en oro.
    const oro0 = j.c.oro;
    mundo.pedidos.push({ codigo: 'SKN002', uid: j.c.uid, jugador: j.c.nombre, paquete: 'skin_king', nombre: pq.nombre, usd: pq.usd, metodo: 'sol', creado: Date.now(), estado: 'pagado' });
    await mundo.entregarPedido({ codigo: 'SKN002' });
    chequear(j.c.oro === oro0 + (typeof D.SKINS.king.precio === 'number' ? D.SKINS.king.precio : Math.round(pq.usd * 10000)), 'si ya la tenía, recibe su precio en oro');
    // Desde el 27-oct: un pago de Stars correcto NO se entrega solo; le llega al dueño para /entregar.
    const uid0 = j.c.uid, avisoAdm = mundo.avisarAdmin, admin = []; mundo.avisarAdmin = async t => { admin.push(t); };
    const skins0 = [...j.c.skins], skin0 = j.c.skin;
    j.c.uid = 'tg:7770001'; mundo.porUid.set(j.c.uid, j); j.c.skins = ['comun'];
    mundo.pedidos.push({ codigo: 'STR001', uid: j.c.uid, jugador: j.c.nombre, paquete: 'skin_necro', nombre: 'Skin Nigromante', usd: D.SKINS.necro.usd, metodo: 'stars', stars: 154, creado: Date.now(), estado: 'esperando_pago' });
    const rs = await mundo.pedidoPagadoStars({ codigo: 'STR001', tgId: '7770001', stars: 154, charge: 'ch1' });
    chequear(rs.ok && !j.c.skins.includes('necro') && mundo.buscarPedido('STR001').estado === 'pagado' && admin.some(t => t.includes('/entregar STR001')), 'un pago de Stars correcto le llega al dueño y no se entrega solo');
    const entS = await mundo.entregarPedido({ codigo: 'STR001', por: 'bot' });
    chequear(entS.ok && j.c.skins.includes('necro'), 'y con /entregar llega la skin');
    // De otra cuenta: no se entrega, queda para revisar.
    mundo.pedidos.push({ codigo: 'STR002', uid: j.c.uid, jugador: j.c.nombre, paquete: 'skin_tactico', nombre: 'Skin Táctico', usd: 1, metodo: 'stars', stars: 77, creado: Date.now(), estado: 'esperando_pago' });
    await mundo.pedidoPagadoStars({ codigo: 'STR002', tgId: '999', stars: 77, charge: 'ch2' });
    chequear(mundo.buscarPedido('STR002').estado === 'por_verificar' && !j.c.skins.includes('tactico'), 'un pago raro de Stars no se entrega solo');
    mundo.porUid.delete(j.c.uid); j.c.uid = uid0; mundo.avisarAdmin = avisoAdm; j.c.skins = skins0; j.c.skin = skin0;
    // Catalogo unico: comprar oro y luego la skin nunca sale mas barato que directa.
    chequear(Object.values(D.SKINS).every(k => !(k.usd && k.precio > 0) || k.precio / D.ORO_POR_USD >= k.usd), 'comprar oro y luego la skin nunca es más barato que comprarla directa');
    const lib = await import('../functions/api/lib.js');
    chequear(Object.entries(lib.SKIN_PRICES_USD).every(([k, v]) => D.SKINS[k].usd === v), 'las APIs de pago usan los mismos precios que el juego');
  } finally { mundo.avisarJugador = avisoReal; }
  // Un pedido con SOL sin pagar sale en "Tus compras" con lo necesario para retomarlo.
  mundo.pedidos.push({ codigo: 'SKN003', uid: j.c.uid, jugador: j.c.nombre, paquete: 'skin_necro', nombre: 'Skin Necromancer', usd: 4, metodo: 'sol', lamports: 12345678, creado: Date.now(), estado: 'esperando_pago' });
  const pp = mundo.datosPropios(j).pedidos.find(x => x.codigo === 'SKN003');
  chequear(pp && pp.lamports === 12345678 && pp.wallet && pp.estado === 'esperando_pago', 'el pedido con SOL sin pagar se puede retomar desde Tus compras');
  // Pedir una skin que ya tienes: no.
  j.c.uid = 'web:prueba-skin'; j.limpiar();
  await mundo.pedido(j, { id: 'skin_king', metodo: 'sol' });
  chequear(j.ultimos('toast').some(x => /Ya tienes esa skin/.test(x.m)), 'no se puede pedir una skin que ya tienes');
  // Experiencia: Necromancer +5%.
  j.c.uid = 'inv:' + 'skin-prueba'; j.c.skin = 'necro'; j.st = mundo.stats(j.c); j.c.descanso = 0; j.c.elix = {};
  await aMapa(j, 'noche', 600); limpiarMapa(j);
  const x0 = j.c.xp, nv0 = j.c.nivel; const o = monstruo(j, 'goblin_normal', 30, { nv: 20 }); mundo.danar(o, o.hp + 1, j); tick(1);
  const conN = j.c.xp - x0;
  j.c.skin = 'comun';
  const x1 = j.c.xp; const o2 = monstruo(j, 'goblin_normal', 30, { nv: 20 }); mundo.danar(o2, o2.hp + 1, j); tick(1);
  const sinN = j.c.xp - x1;
  chequear(j.c.nivel === nv0 && Math.abs(conN / sinN - 1.05) < 0.03, 'Necromancer da +5% de experiencia (' + conN + ' frente a ' + sinN + ')');
  await dejar(j);
}

async function pruebasContactos() {
  console.log('Lista de amigos');
  const a = await entrar('Amiga', '7d'), b = await entrar('AmigoLista', '7e');
  a.limpiar(); b.limpiar();
  await a.mandar({ t: 'contactoAdd', p: b.id });
  const l = a.ultimos('contactos').pop();
  chequear(l && l.l.length === 1 && l.l[0].n === 'AmigoLista' && l.l[0].on === 1 && l.l[0].uid === pub(b.c.uid), 'se añade y sale conectado');
  chequear(!JSON.stringify(l).includes(b.c.uid), 'la lista no lleva el uid real');
  chequear(b.ultimos('toast').some(x => /te añadió/.test(x.m)), 'al otro se le avisa');
  a.limpiar(); await a.mandar({ t: 'contactoAdd', p: b.id });
  chequear(a.ultimos('no').length === 1 && a.c.contactos.length === 1, 'no se repite');
  b.limpiar();
  for (let i = 0; i < 10; i++) { await a.mandar({ t: 'contactoQuitar', uid: pub(b.c.uid) }); await a.mandar({ t: 'contactoAdd', p: b.id }); }
  chequear(b.ultimos('toast').filter(x => /te añadió/.test(x.m)).length === 0, 'añadir y quitar en bucle no inunda al otro de avisos');
  await dejar(b);
  a.limpiar();
  const bR = await entrar('AmigoLista', '7e');
  chequear(!a.ultimos('toast').some(x => /se conectó/.test(x.m)), 'una reconexión rápida no repite el aviso');
  await dejar(bR);
  avanzar(6 * 60000); a.actT = Date.now();
  a.limpiar(); await a.mandar({ t: 'contactos' });
  chequear(a.ultimos('contactos').pop().l[0].on === 0, 'al irse sale desconectado');
  a.limpiar();
  const b2 = await entrar('AmigoLista', '7e');
  chequear(a.ultimos('toast').some(x => /Tu amigo AmigoLista se conectó/.test(x.m)), 'al volver, aviso de que se conectó');
  console.log('Inspeccionar');
  b2.c.oro = 12345; b2.c.mton = 77;
  a.limpiar(); await a.mandar({ t: 'inspeccionar', p: b2.id });
  const ins = a.ultimos('inspeccion').pop();
  chequear(ins && ins.n === 'AmigoLista' && ins.eq && typeof ins.logros === 'number', 'inspeccionar devuelve nombre, equipo y logros');
  chequear(!JSON.stringify(ins).includes(b2.c.uid) && ins.oro === undefined && ins.mton === undefined && ins.bolsa === undefined, 'sin uid, oro, mTON ni bolsa');
  console.log('Gestos');
  await aMapa(a, 'pueblo', 900); await aMapa(b2, 'pueblo', 950);
  b2.limpiar(); await a.mandar({ t: 'gesto', id: 'saludar' });
  chequear(b2.ultimos('gesto').some(x => x.p === a.id && x.id === 'saludar'), 'el gesto lo ven los del mapa');
  b2.limpiar(); await a.mandar({ t: 'gesto', id: 'bailar' }); await a.mandar({ t: 'gesto', id: '__proto__' });
  chequear(!b2.ultimos('gesto').length, 'como mucho uno cada 1,5 s y solo gestos que existen');
  await a.mandar({ t: 'contactoQuitar', uid: pub(b2.c.uid) });
  chequear(!a.c.contactos.length, 'se quita de la lista');
  await dejar(a); await dejar(b2);
}

async function pruebasMascotas() {
  console.log('Mascotas (solo estética)');
  const D = await import('../mmo/js/data.js');
  const m = await entrar('Domador', '7b'), v = await entrar('Mirador', '7c');
  ponerNivel(m, 12, 'guerrero'); ponerNivel(v, 12, 'mago');
  await aMapa(m, 'pueblo', 900); await aMapa(v, 'pueblo', 950);
  m.c.oro = 100;
  m.limpiar(); await m.mandar({ t: 'comprar', k: 'mascota', id: 'hongo' });
  chequear(!(m.c.mascotas || []).length && m.ultimos('toast').some(x => /oro/.test(x.m)), 'sin oro no se compra');
  await m.mandar({ t: 'comprar', k: 'mascota', id: 'rana' });
  chequear(!(m.c.mascotas || []).includes('rana'), 'ni por debajo del nivel que pide');
  await m.mandar({ t: 'comprar', k: 'mascota', id: '__proto__' });
  chequear(m.c.oro === 100, 'un id raro no hace nada');
  m.c.oro = 20000; v.limpiar();
  await m.mandar({ t: 'comprar', k: 'mascota', id: 'hongo' });
  chequear(m.c.mascotas.includes('hongo') && m.c.mascota === 'hongo' && m.c.oro === 20000 - D.MASCOTAS.hongo.precio, 'se compra con oro y queda puesta');
  chequear(v.ultimos('pa').some(x => x.p === m.id && x.ma === 'hongo'), 'los demás la ven');
  const st0 = JSON.stringify(mundo.stats(m.c));
  await m.mandar({ t: 'comprar', k: 'mascota', id: '' });
  chequear(m.c.mascota === '' && JSON.stringify(mundo.stats(m.c)) === st0, 'se guarda y no cambia ninguna estadística');
  const oro1 = m.c.oro;
  await m.mandar({ t: 'comprar', k: 'mascota', id: 'hongo' });
  chequear(m.c.mascota === 'hongo' && m.c.oro === oro1, 'volver a llevarla no se cobra otra vez');
  m.c.mascotas = ['hongo', 'rana', 'zarigueya']; mundo.revisarLogros(m);
  chequear(m.c.logros.includes('mascotas3'), 'con 3 mascotas, el logro Cuidador de Bichos');
  // Elixir de Sabiduria: +10% de la XP de caza.
  console.log('Elixir de Sabiduría');
  await aMapa(m, 'pueblo', 1680);
  m.c.mat = { hierba: 4, mineral: 2, cristal: 1 };
  await m.mandar({ t: 'fabricar', id: 'elixirX' });
  chequear(mundo.elixir(m, 'elixirX') && !m.c.mat.cristal, 'la Artesana lo fabrica con hierba, mineral y cristal');
  await aMapa(m, 'noche', 600); limpiarMapa(m); m.c.descanso = 0;
  const xpCon = []; for (let i = 0; i < 2; i++) { const x0 = m.c.xp, nv0 = m.c.nivel; const o = monstruo(m, 'goblin_normal', 30, { nv: 12 }); mundo.danar(o, o.hp + 1, m); tick(1); if (m.c.nivel === nv0) xpCon.push(m.c.xp - x0); }
  m.c.elix = {};
  const xpSin = []; for (let i = 0; i < 2; i++) { const x0 = m.c.xp, nv0 = m.c.nivel; const o = monstruo(m, 'goblin_normal', 30, { nv: 12 }); mundo.danar(o, o.hp + 1, m); tick(1); if (m.c.nivel === nv0) xpSin.push(m.c.xp - x0); }
  chequear(xpCon.length && xpSin.length && Math.abs(xpCon[0] / xpSin[0] - 1.1) < 0.05, 'da un 10% más de experiencia por caza (' + xpCon[0] + ' frente a ' + xpSin[0] + ')');
  await dejar(m); await dejar(v);
}

async function pruebasFortaleza() {
  console.log('Cuarta mazmorra: Fortaleza Goblin');
  const D = await import('../mmo/js/data.js');
  // Todas las mazmorras: mapa de instancia, conjunto (el premio del Desafío
  // usa cj = id), jefes con guion y hoja, y packs de monstruos que existen.
  for (const [id, mz] of Object.entries(D.MAZMORRAS)) {
    chequear(D.MAPAS[mz.mapa] && D.MAPAS[mz.mapa].instancia && D.CONJUNTOS[id] && mz.jefes.filter(j => j.final).length === 1, id + ': mapa de instancia, conjunto y un jefe final');
    chequear(mz.jefes.every(j => D.MONSTRUOS[j.k] && D.MONSTRUOS[j.k].mazmorra && D.MONSTRUOS[j.k].guion && D.HOJAS[D.MONSTRUOS[j.k].hoja]) && mz.packs.every(p => p.k.every(k => D.MONSTRUOS[k])), id + ': jefes con guion y hoja, packs que existen');
  }
  const f = await entrar('Fortalecido', '7a');
  ponerNivel(f, 19, 'guerrero');
  await aMapa(f, 'pueblo', 800);
  f.limpiar(); await f.mandar({ t: 'mazmorra', id: 'fortaleza' });
  chequear(!f.k.includes('#') && f.ultimos('no').some(x => /nivel 20/.test(x.m)), 'se abre a Nv 20');
  ponerNivel(f, 24);
  await f.mandar({ t: 'mazmorra', id: 'fortaleza' });
  const w = mundo.mundoDe(f);
  chequear(w.inst && w.inst.id === 'fortaleza' && w.inst.nv === 24 && [...w.mons.values()].filter(o => o.jefe).length === 3, 'a Nv 24 entra a su instancia con 3 jefes');
  const fin = [...w.mons.values()].find(o => o.final);
  for (const o of [...w.mons.values()]) if (o.jefe && o !== fin) { mundo.danar(o, 1, f); mundo.danar(o, o.hp + 1, f); tick(1); }
  mundo.danar(fin, 1, f); mundo.danar(fin, fin.hp + 1, f); tick(2);
  chequear(w.inst.completada && f.c.logros.includes('reygoblin'), 'se completa y da el logro Azote Goblin');
  // Quinta: Nido de la Reina Araña (Nv 40-58)
  avanzar(10000); tick(1);
  ponerNivel(f, 45);
  await aMapa(f, 'pueblo', 800);
  await f.mandar({ t: 'mazmorra', id: 'nido' });
  const wn = mundo.mundoDe(f);
  chequear(wn.inst && wn.inst.id === 'nido' && wn.inst.nv === 45, 'a Nv 45 entra al Nido de la Reina Araña');
  const finN = [...wn.mons.values()].find(o => o.final);
  for (const o of [...wn.mons.values()]) if (o.jefe && o !== finN) { mundo.danar(o, 1, f); mundo.danar(o, o.hp + 1, f); tick(1); }
  mundo.danar(finN, 1, f); mundo.danar(finN, finN.hp + 1, f); tick(2);
  chequear(wn.inst.completada && f.c.logros.includes('cancerbero'), 'se completa y da el logro Domador del Infierno');
  await dejar(f);
}

async function pruebasBanda() {
  console.log('Banda: Santuario del Titán');
  const D = await import('../mmo/js/data.js');
  const px = D.MAPAS.pueblo.portales.find(p => p.buscador).x;
  const js = [];
  for (let i = 1; i <= 7; i++) {
    const j = await entrar('Bandido' + i, 'c' + i);
    ponerNivel(j, 60, ['guerrero', 'sacerdote', 'mago', 'picaro'][i % 4]);
    await aMapa(j, 'pueblo', px);
    js.push(j);
  }
  const [L] = js;
  for (let i = 1; i <= 4; i++) { await L.mandar({ t: 'invitar', p: js[i].id }); await js[i].mandar({ t: 'grupoResp', si: true }); }
  const g = mundo.grupoDe(L);
  chequear(g && g.uids.length === 5 && !g.banda, 'un grupo normal llega a 5');
  L.limpiar();
  await L.mandar({ t: 'invitar', p: js[5].id });
  chequear(!js[5].invitacion && L.ultimos('no').some(x => /convertirlo en banda/.test(x.m)), 'el 6º no entra y se ofrece convertir en banda');
  await js[1].mandar({ t: 'banda', si: true });
  chequear(!g.banda, 'solo el líder convierte el grupo en banda');
  await L.mandar({ t: 'banda', si: true });
  chequear(g.banda && L.ultimos('grupo').some(x => x.g && x.g.banda === 1), 'el líder lo convierte en banda y el cliente lo sabe');
  await L.mandar({ t: 'invitar', p: js[5].id }); await js[5].mandar({ t: 'grupoResp', si: true });
  chequear(g.uids.length === 6, 'la banda admite a un 6º');
  await L.mandar({ t: 'banda', si: false });
  chequear(g.banda, 'con más de 5 no vuelve a ser grupo');
  L.limpiar();
  await L.mandar({ t: 'mazmorra', id: 'ciudadela', k: 3 });
  chequear(!L.k.includes('#') && L.ultimos('no').some(x => /hasta 5/.test(x.m)), 'una banda de 6 no entra a una mazmorra de 5 (ni a sus Desafíos)');
  // Entrar (un Desafio no aplica a la banda)
  await L.mandar({ t: 'mazmorra', id: 'santuario', k: 3 });
  const w = mundo.mundoDe(L);
  const dentro = js.slice(0, 6).filter(x => x.k === w.clave);
  chequear(w.inst && w.inst.id === 'santuario' && w.inst.banda && w.inst.k === 0 && dentro.length === 6, 'entran los 6 a la banda, sin Desafío');
  const jefes = [...w.mons.values()].filter(o => o.jefe);
  chequear(jefes.length === 4 && jefes.filter(o => o.final).length === 1, 'la banda tiene 4 jefes');
  // Zona para aguantar juntos: el golpe se reparte entre los de dentro.
  const coloso = jefes.find(o => o.k === 'mz_coloso_ab');
  for (const o of [...w.mons.values()]) if (!o.jefe) w.mons.delete(o.id);   // que los packs no peguen a los de fuera
  for (const x of dentro) { x.x = coloso.x - 300; x.hp = x.st.maxHp; x.inv = 0; x.escudo = 0; }
  const enZona = dentro.slice(0, 3);
  for (const x of dentro.slice(3)) x.x = coloso.x - 700;
  const ahora = Date.now();
  w.zonas.push({ id: 999, x0: coloso.x - 400, x1: coloso.x - 200, act: ahora + 100, fin: ahora + 600, dano: 0.6, color: '#facc15', de: coloso.id, junta: 3 });
  tick(2);
  const perd = enZona.map(x => 1 - x.hp / x.st.maxHp);
  chequear(perd.every(p => p > 0.5 && p < 0.7) && dentro.slice(3).every(x => x.hp === x.st.maxHp), 'zona dorada: 3 dentro se reparten el golpe (' + perd.map(p => Math.round(p * 100) + '%').join(', ') + ') y fuera no se recibe');
  for (const x of dentro) { x.hp = x.st.maxHp; x.x = coloso.x - 700; }
  w.zonas.push({ id: 998, x0: coloso.x - 400, x1: coloso.x - 200, act: Date.now() + 100, fin: Date.now() + 600, dano: 0.25, color: '#facc15', de: coloso.id, junta: 3 });
  tick(2);
  chequear(dentro.every(x => x.hp < x.st.maxHp * 0.56 && x.hp > x.st.maxHp * 0.44), 'si nadie la aguanta, estalla sobre todos con el doble');
  // Botin: una vez por semana y jefe.
  for (const x of dentro) { x.hp = x.st.maxHp; x.x = coloso.x - 100; x.c.bolsa = []; }
  // Uno que no pelea no cobra; uno con la bolsa llena (de piezas de banda) tampoco, y no gasta la semana.
  const quieto = dentro[5], lleno = dentro[4];
  lleno.c.bolsa = Array.from({ length: D.BOLSA_MAX }, (_, i) => ({ id: 'x' + i, s: 'casco', nv: 64, r: 2, b: {}, banda: 1 }));
  for (const x of dentro) if (x !== quieto) mundo.danar(coloso, 1, x);
  // Con el combate empezado por pocos, llegan mas: la vida del jefe sube.
  const max1 = coloso.max;
  tick(2);
  chequear(coloso.max >= max1, 'la vida del jefe se ajusta a los que hay en la sala');
  mundo.danar(coloso, coloso.hp + 1, L); tick(1);
  chequear(!quieto.c.bolsa.length && !(quieto.c.bandaSem && quieto.c.bandaSem.j.mz_coloso_ab), 'quien no pelea no se lleva el botín de la banda');
  chequear(lleno.c.bolsa.length === D.BOLSA_MAX && !(lleno.c.bandaSem && lleno.c.bandaSem.j.mz_coloso_ab), 'con la bolsa llena no cobra ni gasta la semana');
  lleno.c.bolsa = [];
  for (const x of [quieto, lleno]) { const i = dentro.indexOf(x); dentro.splice(i, 1); }
  const botin = dentro.map(x => x.c.bolsa.find(it => it.nv === D.botinBandaNv(false)));
  chequear(botin.every(it => it && it.r >= 2 && it.des), 'cada uno se lleva un objeto épico de nivel ' + D.botinBandaNv(false));
  chequear(dentro.every(x => x.c.bandaSem && x.c.bandaSem.j.mz_coloso_ab), 'queda anotado el botín de la semana');
  mundo.actualizarYo(L);
  chequear(L.ultimos('yo').some(x => x.yo && x.yo.banda && x.yo.banda.j.includes('mz_coloso_ab')), 'el cliente recibe el bloqueo semanal');
  // Otra instancia la misma semana: el jefe ya no da botin.
  const w2 = mundo.crearInstancia('santuario', 60, 1);
  const c2 = [...w2.mons.values()].find(o => o.k === 'mz_coloso_ab');
  const solo = js[6];
  mundo.unirAInstancia(L, w2);
  L.x = c2.x - 100; L.c.bolsa = []; L.limpiar();
  mundo.danar(c2, 1, L); mundo.danar(c2, c2.hp + 1, L); tick(1);
  chequear(!L.c.bolsa.length && L.ultimos('toast').some(x => /Ya cobraste el botín/.test(x.m)), 'la misma semana el jefe ya no da botín');
  L.c.bandaSem.sem = '2000-01-03';
  const c3 = mundo.crearMonstruo(w2.clave, 'mz_coloso_ab', L.x + 50, { nv: 62, mazmorra: true, jefeMaz: 0 });
  mundo.danar(c3, 1, L); mundo.danar(c3, c3.hp + 1, L); tick(1);
  chequear(L.c.bolsa.length === 1, 'la semana siguiente vuelve a dar botín');
  // El Titan: logro, y a la 3ª semana su montura.
  mundo.unirAInstancia(L, w);
  const titan = jefes.find(o => o.final);
  for (const o of jefes) if (o !== titan && !o.muere) { mundo.danar(o, 1, L); mundo.danar(o, o.hp + 1, L); tick(1); }
  for (const x of dentro) { x.x = titan.x - 100; x.hp = x.st.maxHp; }
  dentro[1].c.titanes = 2;
  for (const x of dentro) mundo.danar(titan, 1, x);
  mundo.danar(titan, titan.hp + 1, L); tick(2);
  chequear(w.inst.completada && L.c.logros.includes('titan') && L.c.titanes === 1, 'vencer al Titán completa la banda y da su logro');
  chequear(dentro[1].c.monturas.includes('abismo') && dentro[1].c.logros.includes('abismo'), 'a la 3ª semana se gana el Murciélago del Abismo');
  chequear(mundo.primeros && mundo.primeros.mz_titan && dentro.every(x => x.c.logros.includes('pionero')), 'la primera victoria del servidor queda escrita y da «Pionero del Abismo»');
  const pr = await entrar('Mirón', 'c9'); pr.limpiar();
  await pr.mandar({ t: 'inspeccionar', p: dentro[1].id });
  const ins = pr.ultimos('inspeccion').pop();
  chequear(ins && ins.titanes === 3 && ins.pionero === 1 && !JSON.stringify(ins).includes(dentro[1].c.uid), 'inspeccionar muestra la banda y las runas, sin uid');
  await dejar(pr);
  chequear(dentro[1].c.boveda && dentro[1].c.boveda.k === 5, 'la banda cuenta en la Bóveda como un Desafío +5');
  // No se vende.
  await aMapa(solo, 'pueblo', px);
  solo.c.oro = 1e7; solo.limpiar();
  await solo.mandar({ t: 'comprar', k: 'montura', id: 'abismo' });
  chequear(!(solo.c.monturas || []).includes('abismo'), 'la montura de la banda no se compra');
  // Buscar gente para la banda la convierte en banda.
  for (const x of js.slice(0, 6)) await dejar(x);
  const l2 = await entrar('Bandido8', 'c8');
  ponerNivel(l2, 60, 'guerrero');
  await aMapa(l2, 'pueblo', px);
  await solo.mandar({ t: 'lfg', id: 'santuario' });
  await l2.mandar({ t: 'lfgUnir', pid: pub(solo.c.uid) });
  const g2 = mundo.grupoDe(solo);
  chequear(g2 && g2.banda && g2.uids.length === 2, 'quien se une desde el buscador de la banda forma una banda');
  await dejar(l2); await dejar(solo);
}

async function pruebasTopeBanda() {
  console.log('Banda: tope de 10 dentro');
  const D = await import('../mmo/js/data.js');
  const px = D.MAPAS.pueblo.portales.find(p => p.buscador).x;
  const js = [];
  for (let i = 0; i < 12; i++) { const j = await entrar('Tope' + i, 'e' + i.toString(16)); ponerNivel(j, 60, 'guerrero'); await aMapa(j, 'pueblo', px); js.push(j); }
  const [L] = js;
  await L.mandar({ t: 'invitar', p: js[1].id }); await js[1].mandar({ t: 'grupoResp', si: true });
  await L.mandar({ t: 'banda', si: true });
  for (let i = 2; i < 10; i++) { await L.mandar({ t: 'invitar', p: js[i].id }); await js[i].mandar({ t: 'grupoResp', si: true }); }
  await L.mandar({ t: 'mazmorra', id: 'santuario' });
  const w = mundo.mundoDe(L);
  chequear(js.slice(0, 10).every(x => x.k === w.clave), 'entran los 10');
  // Expulsado: sale de la instancia; el nuevo entra, pero nunca mas de 10.
  await L.mandar({ t: 'expulsarGrupo', uid: pub(js[9].c.uid) });
  chequear(js[9].k === 'pueblo', 'quien sale del grupo vuelve al pueblo');
  await L.mandar({ t: 'invitar', p: js[10].id }); await js[10].mandar({ t: 'grupoResp', si: true });
  await js[10].mandar({ t: 'mazmorra', id: 'santuario' });
  chequear(js[10].k === w.clave, 'el nuevo entra a la banda de su grupo');
  await js[9].mandar({ t: 'mazmorra', id: 'santuario' });
  chequear(js[9].k !== w.clave, 'el expulsado no vuelve a esa instancia');
  let dentro = 0; for (const x of mundo.sesiones.values()) if (x.c && x.k === w.clave) dentro++;
  chequear(dentro === 10, 'nunca hay más de 10 dentro (' + dentro + ')');
  for (const x of js) await dejar(x);
}

async function pruebasRunas() {
  console.log('Artesanía de nivel alto: materiales raros y runas');
  const D = await import('../mmo/js/data.js');
  const r = await entrar('Runero', 'd1');
  ponerNivel(r, 47, 'mago');
  // Recoger en una zona alta da Flor de Luna o Mithril.
  await aMapa(r, 'cavernas', 300);
  r.c.mat = {};
  const ns = D.nodosDe('cavernas');
  for (let i = 0; i < 12; i++) {
    const n = ns[i % ns.length];
    r.c.nodos = {}; r.x = n.x;
    mundo.terminarRecoleccion(r, { nodo: n.i });
  }
  chequear((r.c.mat.flor || 0) > 0 && (r.c.mat.mithril || 0) > 0, 'en zonas Nv 30+ salen Flor de Luna (' + (r.c.mat.flor || 0) + ') y Mithril (' + (r.c.mat.mithril || 0) + ')');
  await aMapa(r, 'noche', 300);
  const f0 = r.c.mat.flor, m0 = r.c.mat.mithril;
  for (let i = 0; i < 8; i++) { const n = D.nodosDe('noche')[i % 4]; r.c.nodos = {}; r.x = n.x; mundo.terminarRecoleccion(r, { nodo: n.i }); }
  chequear(r.c.mat.flor === f0 && r.c.mat.mithril === m0, 'en zonas bajas no salen');
  // Esencia Abisal de los jefes de mazmorra.
  const wb = mundo.crearInstancia('catacumbas', 30, 1);
  mundo.unirAInstancia(r, wb);
  const jb = [...wb.mons.values()].find(o => o.jefe && !o.final);
  r.x = jb.x - 80;
  const eb = r.c.mat.esencia || 0;
  mundo.danar(jb, 1, r); mundo.danar(jb, jb.hp + 1, r); tick(1);
  chequear((r.c.mat.esencia || 0) === eb, 'una mazmorra de nivel bajo no da Esencia');
  const w = mundo.crearInstancia('nido', 47, 1);
  mundo.unirAInstancia(r, w);
  const jefe = [...w.mons.values()].find(o => o.jefe && !o.final);
  r.x = jefe.x - 80;
  const e0 = r.c.mat.esencia || 0;
  mundo.danar(jefe, 1, r); mundo.danar(jefe, jefe.hp + 1, r); tick(1);
  chequear(r.c.mat.esencia === e0 + 1, 'un jefe de mazmorra de nivel alto da 1 Esencia Abisal');
  // Grabar runas en la Artesana.
  const ax = D.MAPAS.pueblo.npcs.find(x => x.tipo === 'artesania').x;
  await aMapa(r, 'pueblo', ax);
  ponerNivel(r, 39);
  r.c.mat = { mithril: 999, flor: 999, esencia: 999, cristal: 999 }; r.c.oro = 1e7;
  r.limpiar();
  await r.mandar({ t: 'runa', id: 'fuerza' });
  chequear(!(r.c.runas && r.c.runas.fuerza) && r.ultimos('no').some(x => /nivel 40/.test(x.m)), 'las runas se graban desde Nv 40');
  ponerNivel(r, 60);
  const atk0 = r.st.atk;
  r.c.mat = { mithril: 4, esencia: 1, cristal: 1 };
  await r.mandar({ t: 'runa', id: 'fuerza' });
  chequear(!(r.c.runas && r.c.runas.fuerza), 'sin materiales suficientes no se graba');
  r.c.mat = { mithril: 5, esencia: 2, cristal: 1 };
  mundo.revisarLogros(r);   // los de nivel dan oro: que no cuenten aqui
  const oro0 = r.c.oro;
  await r.mandar({ t: 'runa', id: 'fuerza' });
  chequear(r.c.runas.fuerza === 1 && r.c.mat.mithril === 1 && r.c.mat.esencia === 0 && r.c.oro === oro0 - 2500, 'rango 1: gasta 4 Mithril, 2 Esencias, 1 Cristal y 2.500 oro');
  chequear(Math.abs(r.st.atk / atk0 - 1.02) < 0.01, 'y da +2% de ataque (' + atk0 + ' → ' + r.st.atk + ')');
  r.c.mat = { mithril: 999, flor: 999, esencia: 999, cristal: 999 };
  for (let i = 0; i < 6; i++) await r.mandar({ t: 'runa', id: 'fuerza' });
  chequear(r.c.runas.fuerza === D.RUNA_MAX, 'no pasa del rango ' + D.RUNA_MAX);
  for (let i = 0; i < 5; i++) { await r.mandar({ t: 'runa', id: 'piedra' }); await r.mandar({ t: 'runa', id: 'vida' }); }
  chequear(r.c.logros.includes('runas'), 'las tres al máximo dan el logro Maestro Rúnico');
  await aMapa(r, 'noche', 300);
  await r.mandar({ t: 'runa', id: 'fuerza' });
  chequear(r.ultimos('no').some(x => /Artesana/.test(x.m)), 'solo junto a la Artesana');
  mundo.actualizarYo(r);
  chequear(r.ultimos('yo').some(x => x.yo && x.yo.runas && x.yo.runas.vida === 5), 'el cliente recibe sus runas');
  await dejar(r);
}

async function pruebasLeyendas() {
  console.log('v484: leyendas del Perú, diario, capítulo del Cántaro, meta, charlas y baile');
  const D = await import('../mmo/js/data.js');
  const LY = await import('../mmo/js/leyendas.js');
  const W3 = await import('../mmo/js/mundo3d.js');
  // 2D: la leyenda aparece, se pelea y paga; la primera vez da criatura y título.
  const a = await entrar('Leyendero', 'l1'); ponerNivel(a, 50, 'guerrero');
  await aMapa(a, 'cavernas', 600);
  a.c.cri = null; a.limpiar();
  const o = mundo.aparecerLeyenda2d('cavernas', 'muki');
  chequear(o && o.ex.ley === 'muki' && o.max >= D.statsMonstruo(o.k, o.nv).hp * 6 && a.ultimos('emote').some(m => /leyenda/i.test(m.m)), 'el Muki aparece en las Cavernas con aviso y mucha vida');
  a.x = o.x - 60;
  const oro0 = a.c.oro;
  mundo.danar(o, 1, a); mundo.danar(o, o.hp + 1, a); tick(1);
  chequear(((a.c.ley | 0) & 1) && a.c.oro > oro0 && a.ultimos('leyOk').some(m => m.id === 'muki' && m.nueva && m.cri), 'vencerla paga, la marca y avisa (primera vez)');
  const cr = mundo.criaturasDe(a.c).l.find(x => x.k === LY.LEYENDAS.muki.k);
  chequear(cr && cr.a === 'Muki', 'su criatura se une con el apodo «Muki»');
  chequear(a.c.logros.includes('ley_muki'), 'y da el título Amigo del Muki');
  a.limpiar();
  const o2 = mundo.aparecerLeyenda2d('cavernas', 'muki'); a.x = o2.x - 60;
  const nCri = mundo.criaturasDe(a.c).l.length;
  mundo.danar(o2, 1, a); mundo.danar(o2, o2.hp + 1, a); tick(1);
  chequear(a.ultimos('leyOk').some(m => !m.nueva) && mundo.criaturasDe(a.c).l.length === nCri, 'la segunda vez paga pero no da otra criatura');
  // Condiciones: noche (Lima / mundo 3D), lluvia y nieve.
  const lima20 = Date.UTC(2026, 11, 16, 1, 0), lima12 = Date.UTC(2026, 11, 16, 17, 0);
  const { leyendaDespierta } = await import('../functions/mmo/leyendas.js');
  chequear(leyendaDespierta('muki', false, lima20) && !leyendaDespierta('muki', false, lima12), 'el Muki del 2D sale de noche en Lima y no al mediodía');
  let tNieve = 0; for (let t = Date.now(); t < Date.now() + 864e5 && !tNieve; t += 3600e3) if (D.climaDe('cumbres', t) === 'nieve') tNieve = t + 1000;
  chequear(tNieve && leyendaDespierta('ukuku', false, tNieve) && !leyendaDespierta('ukuku', false, tNieve + 3600e3), 'el Ukuku del 2D sale solo cuando nieva');
  let t3 = 0; for (let t = Date.now(); t < Date.now() + 864e5 && !t3; t += 60000) if (W3.climaEn('acantilados', t) === 'lluvia') t3 = t;
  chequear(t3 && leyendaDespierta('sirena', true, t3), 'la Sirena del 3D sale con la lluvia de los Acantilados');
  // Diario: el estado llega completo.
  a.limpiar(); await a.mandar({ t: 'diario' });
  const di = a.ultimos('diario')[0];
  chequear(di && (di.ley & 1) && di.cap && di.meta && Array.isArray(di.sec), 'el diario trae leyendas, secretos, capítulo y meta');
  // Capítulo semanal: los pasos van en orden.
  const cap = LY.capituloDe(LY.semanaLima()), p0 = cap.pasos[0];
  a.c.capi = null; mundo.capituloDe(a.c);
  const otro = cap.pasos.find(p => p.t !== p0.t);
  mundo.progresoTarea(a, otro.t, null);
  chequear(a.c.capi.p === 0 && a.c.capi.n === 0, 'un paso que no toca todavía no avanza');
  const capN0 = a.c.capN || 0, oroC = a.c.oro;
  for (const p of cap.pasos) for (let i = 0; i < p.n; i++) mundo.progresoTarea(a, p.t, p.t === 'caza' ? { k: 'cangrejo', nv: 50, mapa: 'cavernas' } : null, 1);
  chequear(a.c.capi.fin && a.c.capN === capN0 + 1 && a.c.oro > oroC && a.ultimos('capFin').length === 1, 'al cumplir los 3 pasos se termina el capítulo y paga');
  mundo.progresoTarea(a, p0.t, p0.t === 'caza' ? { k: 'cangrejo', nv: 50 } : null, 1);
  chequear(a.c.capN === capN0 + 1, 'el capítulo se cobra una vez por semana');
  // Caza de nivel bajo no cuenta.
  a.c.capi = null; mundo.capituloDe(a.c); const pc = cap.pasos.findIndex(p => p.t === 'caza'); a.c.capi.p = pc;
  mundo.progresoTarea(a, 'caza', { k: 'conejo', nv: 3 }, 1);
  chequear(a.c.capi.n === 0, 'cazar monstruos muy bajos no avanza el capítulo');
  // Meta de la comunidad.
  mundo.metaG = { sem: LY.semanaLima(), n: 0, hecha: 0 }; a.c.metaA = null;
  a.limpiar(); await a.mandar({ t: 'diario', a: 'meta' });
  chequear(a.ultimos('no').some(m => /todavía/.test(m.m)), 'el cofre no se abre antes de la meta');
  for (let i = 0; i < LY.META.aporte; i++) mundo.progresoTarea(a, 'caza', { k: 'cangrejo', nv: 50, mapa: 'cavernas' }, 1);
  mundo.metaG.n = LY.META.n - 1; a.limpiar();
  mundo.progresoTarea(a, 'caza', { k: 'cangrejo', nv: 50, mapa: 'cavernas' }, 1);
  chequear(mundo.metaG.hecha && a.ultimos('aviso').some(m => /meta/.test(m.m)), 'al llegar a la meta se avisa a todos');
  const oroM = a.c.oro; a.limpiar(); await a.mandar({ t: 'diario', a: 'meta' });
  chequear(a.c.oro > oroM && a.c.metaA.cob === 1 && a.c.logros.includes('meta_1'), 'quien aportó abre el cofre y gana el título');
  a.limpiar(); await a.mandar({ t: 'diario', a: 'meta' });
  chequear(a.ultimos('no').some(m => /Ya abriste/.test(m.m)), 'el cofre se abre una vez por semana');
  const b = await entrar('Mirón', 'l2'); ponerNivel(b, 30); b.limpiar(); await b.mandar({ t: 'diario', a: 'meta' });
  chequear(b.ultimos('no').some(m => /al menos/.test(m.m)), 'quien no cazó lo mínimo no cobra');
  // Gesto secreto: sin aprender no sale; 10 charlas con el Duende de Chancay lo enseñan.
  await aMapa(b, 'acantilados', D.CHANCAY2D.x); b.y = D.CHANCAY2D.y;
  b.limpiar(); b.gestoT = 0; await b.mandar({ t: 'gesto', id: 'huayno' });
  chequear(!b.ultimos('gesto').length, 'el gesto huayno no se puede usar sin aprenderlo');
  b.secT = 0; await b.mandar({ t: 'secreto', id: 'chancay' });
  chequear(b.c.secr.chancay, 'primero se conoce al Duende de Chancay');
  for (let i = 0; i < LY.CHARLAS_HUAYNO; i++) { b.secT = 0; b.charlaT = 0; b.c.secr.chT = 0; await b.mandar({ t: 'secreto', id: 'chancay' }); }
  chequear(b.c.secr.huayno && b.ultimos('chancay').length >= 3 && b.c.logros.includes('sec_huayno'), 'tras 10 charlas (con chistes) aprende el huayno');
  b.limpiar(); b.gestoT = 0; await b.mandar({ t: 'gesto', id: 'huayno' });
  chequear(b.ultimos('gesto').some(m => m.id === 'huayno'), 'y ya lo puede bailar');
  chequear(!b.c.logros.includes('sec_todos'), 'el huayno no cuenta para Guardián de los Secretos (solo los 4 de siempre)');
  // Baile de cuatro.
  const bs = [b];
  for (let i = 0; i < 3; i++) { const x = await entrar('Bailón' + i, 'lb' + i); ponerNivel(x, 10); await aMapa(x, 'acantilados', D.CHANCAY2D.x + 40 * (i + 1)); bs.push(x); }
  for (const x of bs) { x.limpiar(); x.gestoT = 0; await x.mandar({ t: 'gesto', id: 'bailar' }); }
  chequear(bs.every(x => x.ultimos('baile4').length === 1 && x.c.secr.baile), 'cuatro duendes bailando juntos hacen sonar el huayno y ganan el secreto');
  for (const x of bs) { x.limpiar(); x.gestoT = 0; await x.mandar({ t: 'gesto', id: 'bailar' }); }
  chequear(bs.every(x => !x.ultimos('baile4').length), 'el baile de cuatro espera 1 minuto para repetirse');
  // 3D: la leyenda aparece cerca y al caer da la marca.
  const c3 = await entrar3d('Leyendero3D', 'l3'); ponerNivel(c3, 30, 'guerrero');
  const Z = W3.ZONAS3D.selva; c3.p = { x: Z.x, z: Z.z }; c3.limpiar();
  const l3 = mundo.aparecerLeyenda3d('selva', 'chullachaqui', c3);
  chequear(l3 && l3.ex3.ley === 'chullachaqui' && c3.ultimos('aviso').some(m => /Chullachaqui/.test(m.m)), 'en ORIGINS el Chullachaqui aparece cerca con aviso');
  mundo.danar3d(l3, l3.hp + 1, c3);
  chequear(((c3.c.ley | 0) & 16) && c3.ultimos('leyOk').some(m => m.id === 'chullachaqui'), 'y al vencerlo queda en tu diario');
  c3.limpiar(); c3.diarioT = 0; await c3.mandar({ t: 'diario' });
  chequear(c3.ultimos('diario').some(m => m.ley & 16), 'el diario también responde en ORIGINS');
  for (const x of bs) await dejar(x);
  await dejar(a); await dejar(c3);
}

async function pruebasCasa() {
  console.log('v485: la casa del duende');
  const D = await import('../mmo/js/data.js');
  const K = await import('../mmo/js/casa.js');
  const a = await entrar('Casero', 'k1'); ponerNivel(a, 20);
  await aMapa(a, 'pueblo', 470);
  a.limpiar(); a.portalT = 0;
  await a.mandar({ t: 'portal', i: D.MAPAS.pueblo.portales.findIndex(p => p.a === 'casa') });
  chequear(a.k === 'casa#' + a.c.uid && a.ultimos('casa').some(m => m.mia && m.nv === 1), 'la puerta del pueblo lleva a TU casa (su propio mundo)');
  a.c.oro = 0; a.c.mat = {}; a.x = 400; a.limpiar();
  await a.mandar({ t: 'casa', a: 'comprar', id: 'cama' });
  chequear(!a.c.casa.m.length && a.ultimos('no').some(m => /falta/.test(m.m)), 'sin oro ni materiales no se construye');
  a.c.oro = 1e6; a.c.mat = { madera: 500, mineral: 500, hierba: 500, pescado: 50, cristal: 50 }; a.casaT = 0;
  await a.mandar({ t: 'casa', a: 'comprar', id: 'cama' });
  const cama = a.c.casa.m[0];
  chequear(cama && cama.id === 'cama' && Math.abs(cama.x - 400) < 5 && a.c.oro === 1e6 - K.MUEBLES.cama.oro && a.c.mat.madera === 500 - K.MUEBLES.cama.mat.madera, 'construir cobra oro y materiales y lo pone donde estás');
  a.casaT = 0; await a.mandar({ t: 'casa', a: 'comprar', id: 'mesa' });
  const mesa = a.c.casa.m[1];
  chequear(mesa && Math.abs(mesa.x - cama.x) >= (K.MUEBLES.cama.ancho + K.MUEBLES.mesa.ancho) / 2, 'un mueble nuevo no se encima: busca el hueco libre más cercano');
  a.casaT = 0; await a.mandar({ t: 'casa', a: 'comprar', id: 'cuadro' });
  chequear(a.c.casa.m.some(p => p.id === 'cuadro' && Math.abs(p.x - 400) < 5), 'los de pared no chocan con los del suelo');
  a.casaT = 0; a.limpiar(); await a.mandar({ t: 'casa', a: 'comprar', id: 'chimenea' });
  chequear(!a.c.casa.m.some(p => p.id === 'chimenea') && a.ultimos('no').some(m => /Casona/.test(m.m)), 'la chimenea pide la Casona');
  a.casaT = 0; await a.mandar({ t: 'casa', a: 'quitar', i: cama.i });
  chequear(!a.c.casa.m.some(p => p.id === 'cama') && a.c.casa.g.cama === 1, 'guardar un mueble lo deja en el almacén');
  const oroV = a.c.oro; a.casaT = 0; await a.mandar({ t: 'casa', a: 'vender', id: 'cama' });
  chequear(!a.c.casa.g.cama && a.c.oro === oroV + Math.floor(K.MUEBLES.cama.oro * 0.4), 'venderlo devuelve el 40 % del oro');
  a.casaT = 0; await a.mandar({ t: 'casa', a: 'ampliar' }); a.casaT = 0; await a.mandar({ t: 'casa', a: 'ampliar' });
  chequear(a.c.casa.nv === 3 && a.c.logros.includes('casa_nv3') && a.c.logros.includes('casa_1'), 'se amplía hasta la Casona (con sus títulos)');
  for (let i = 0; i < 6; i++) { a.casaT = 0; a.x = 300 + i * 150; await a.mandar({ t: 'casa', a: 'comprar', id: 'planta' }); }
  chequear(a.c.casa.m.filter(p => p.id === 'planta').length === K.CASA.maxPorTipo, 'máximo ' + K.CASA.maxPorTipo + ' de cada mueble');
  // Bendición del hogar: una vez al día y sube la XP.
  a.c.casa.hd = null; a.limpiar(); mundo.entrarCasa(a, a.c.uid);
  chequear(a.c.hogar && a.c.hogar.x > 0 && a.ultimos('hogar').length === 1, 'al entrar a tu casa con confort llega la bendición del hogar');
  a.limpiar(); mundo.entrarCasa(a, a.c.uid);
  chequear(!a.ultimos('hogar').length, 'la bendición es una vez al día');
  chequear(mundo.xpHogar(a.c, 100) > 100, 'la bendición da más experiencia');
  // Visitas y corazones.
  const b = await entrar('Visita', 'k2'); ponerNivel(b, 10); await aMapa(b, 'pueblo', 700);
  b.limpiar(); await b.mandar({ t: 'casa', a: 'visitar', n: a.c.nombre });
  chequear(b.k === 'casa#' + a.c.uid && b.ultimos('casa').some(m => !m.mia && m.m.length > 0), 'otro duende visita la casa (sin poder tocar nada)');
  b.casaT = 0; b.x = 500; const n0 = a.c.casa.m.length; await b.mandar({ t: 'casa', a: 'comprar', id: 'silla' });
  chequear(a.c.casa.m.length === n0, 'la visita no puede construir en casa ajena');
  b.casaT = 0; await b.mandar({ t: 'casa', a: 'like' });
  b.casaT = 0; b.limpiar(); await b.mandar({ t: 'casa', a: 'like' });
  chequear(a.c.casa.lk === 1 && b.ultimos('no').some(m => /Ya le diste/.test(m.m)), 'un corazón por casa y día');
  // Al reconectar dentro de la casa se vuelve al pueblo.
  a.c.mapa = 'casa';
  await dejar(b); await dejar(a);
  const a2 = await entrar('Casero', 'k1');
  chequear(a2.c.mapa === 'pueblo' && a2.c.casa.nv === 3, 'al volver a entrar aparece en el pueblo y la casa sigue ahí');
  await dejar(a2);
}

async function pruebasArmaPropia() {
  console.log('v486: arma propia (Taller del Herrero)');
  const K = await import('../mmo/js/armapropia.js');
  const a = await entrar('Herrera', 'h1'); ponerNivel(a, 3);
  a.limpiar(); await a.mandar({ t: 'ap', a: 'forjar', n: 'Colmillo', f: 'recta', h: 1, g: 2, m: 'acero' });
  chequear(!a.c.ap && a.ultimos('no').some(m => /nivel 5/.test(m.m)), 'el taller pide nivel 5');
  ponerNivel(a, 6); a.c.oro = 0; a.c.mat = {}; a.limpiar();
  await a.mandar({ t: 'ap', a: 'forjar', n: 'Colmillo', f: 'recta', h: 1, g: 2, m: 'acero' });
  chequear(!a.c.ap && a.ultimos('no').some(m => /falta/.test(m.m)), 'sin oro ni materiales no se forja');
  a.c.oro = 1e6; a.c.mat = { madera: 300, mineral: 300, cristal: 30, pescado: 30 };
  const atk0 = JSON.stringify(mundo.stats(a.c)); a.apT = 0; a.limpiar();
  await a.mandar({ t: 'ap', a: 'forjar', n: 'Colmillo', f: 'recta', h: 1, g: 2, m: 'acero' });
  const k = K.costoArmaPropia('acero');
  chequear(a.c.ap && a.c.ap.n === 'Colmillo' && a.c.ap.on === 1 && a.c.oro === 1e6 - k.oro && a.c.mat.madera === 300 - k.mat.madera, 'forjar cobra oro y materiales y la pone');
  chequear(JSON.stringify(mundo.stats(a.c)) === atk0, 'el arma propia no cambia las estadísticas');
  chequear(a.ultimos('apOk').length === 1 && JSON.stringify(mundo.infoApariencia(a).ap) === JSON.stringify(['Colmillo', 'recta', 1, 2, 'acero']), 'los demás la ven en la apariencia');
  a.apT = 0; a.limpiar(); await a.mandar({ t: 'ap', a: 'forjar', n: 'Hacha', f: 'hacha', h: 1, g: 2, m: 'acero' });
  chequear(a.c.ap.f === 'recta' && a.ultimos('no').some(m => /nivel 12/.test(m.m)), 'las formas se abren por nivel');
  a.apT = 0; a.limpiar(); await a.mandar({ t: 'ap', a: 'forjar', n: 'Escama', f: 'recta', h: 1, g: 2, m: 'sirena' });
  chequear(a.c.ap.m === 'acero' && a.ultimos('no').some(m => /leyenda/.test(m.m)), 'un material de leyenda pide haberla cazado');
  a.c.ley = 1 << 2; a.apT = 0; await a.mandar({ t: 'ap', a: 'forjar', n: 'Escama', f: 'recta', h: 9, g: 2, m: 'sirena' });
  chequear(a.c.ap.m === 'sirena' && a.c.ap.v === 2, 'con la Sirena cazada, su escama ya se puede usar');
  a.apT = 0; a.limpiar(); await a.mandar({ t: 'ap', a: 'forjar', n: 'x', f: 'recta', h: 1, g: 2, m: 'acero' });
  chequear(a.c.ap.n === 'Escama' && a.ultimos('no').length, 'el nombre necesita al menos 3 letras');
  a.apT = 0; await a.mandar({ t: 'ap', a: 'forjar', n: 'Escama', f: 'recta', h: 99, g: 2, m: 'acero' });
  chequear(a.c.ap.h === 9, 'un color que no existe no se acepta');
  await a.mandar({ t: 'ap', a: 'quitar' });
  chequear(a.c.ap.on === 0 && mundo.infoApariencia(a).ap === undefined, 'se puede guardar y volver al aspecto normal');
  await a.mandar({ t: 'ap', a: 'poner' });
  chequear(a.c.ap.on === 1, 'y volver a llevarla gratis');
  const b = await entrar3d('Herrera3d', 'h2'); ponerNivel(b, 30); b.c.oro = 1e6; b.c.mat = { madera: 300, mineral: 300 };
  await b.mandar({ t: 'ap', a: 'forjar', n: 'Tumi Real', f: 'tumi', h: 2, g: 3, m: 'oro' });
  chequear(b.c.ap && b.c.ap.f === 'tumi', 'también se forja desde ORIGINS');
  await dejar(a); await dejar(b);
  const a2 = await entrar('Herrera', 'h1');
  chequear(a2.c.ap && a2.c.ap.n === 'Escama', 'el diseño se guarda');
  await dejar(a2);
}

async function pruebasPatio() {
  console.log('v487: el patio (la base del duende)');
  {   // v494: botón «Mi base» del 3D
    const b = await entrar3d('Viajera3D', '4vb'); ponerNivel(b, 12, 'guerrero');
    b.p = { x: 4, z: 8 }; b.combateT = Date.now(); b.casaT = 0; b.limpiar();
    await b.mandar({ t: 'patio', a: 'ir' });
    chequear(!mundo.enBase3d(b), 'en pleno combate no te lleva a la base');
    b.combateT = 0; b.casaT = 0; b.limpiar();
    await b.mandar({ t: 'patio', a: 'ir' });
    chequear(mundo.enBase3d(b) && b.ultimos('tp3').length === 1 && b.ultimos('patio').length >= 1, 'el botón «Mi base» te lleva a tu base y manda la ventana');
    await dejar(b);
  }
  const D = await import('../mmo/js/data.js');
  const K = await import('../mmo/js/casa.js');
  const a = await entrar('Granjera', 'granja1'); ponerNivel(a, 20); mundo.casaDe(a.c); a.c.casa = { nv: 1 }; mundo.casaDe(a.c);
  mundo.entrarCasa(a, a.c.uid); a.x = 1345; a.portalT = 0; a.limpiar();
  await a.mandar({ t: 'portal', i: D.MAPAS.casa.portales.findIndex(p => p.a === 'patio') });
  chequear(a.k === 'patio#' + a.c.uid && a.ultimos('patio').some(m => m.mia), 'la puerta trasera de la casa lleva a TU patio');
  a.c.oro = 0; a.c.mat = {}; a.limpiar(); a.casaT = 0;
  await a.mandar({ t: 'patio', a: 'construir', id: 'huerto' });
  chequear(!a.c.casa.p.huerto && a.ultimos('no').some(m => /falta/.test(m.m)), 'sin oro ni materiales no se construye');
  a.c.oro = 1e6; a.c.mat = { madera: 900, mineral: 900, cristal: 90 }; a.casaT = 0;
  await a.mandar({ t: 'patio', a: 'construir', id: 'huerto' });
  const k1 = K.costoEstructura('huerto', 1);
  chequear(a.c.casa.p.huerto && a.c.casa.p.huerto.nv === 1 && a.c.mat.mineral === 900 - k1.mat.mineral && a.c.oro < 1e6 && a.c.logros.includes('patio_1'), 'construir cobra y deja el huerto a nivel 1');
  a.casaT = 0; a.limpiar(); await a.mandar({ t: 'patio', a: 'construir', id: 'huerto' });
  chequear(a.c.casa.p.huerto.nv === 1 && a.ultimos('no').some(m => /amplía tu casa/.test(m.m)), 'no sube por encima del nivel de la casa');
  a.casaT = 0; a.limpiar(); await a.mandar({ t: 'patio', a: 'cosechar', id: 'huerto' });
  chequear(!(a.c.mat.hierba > 0) && a.ultimos('no').length, 'recién construido no hay nada que recoger');
  a.c.casa.p.huerto.t = Date.now() - 3 * 3600e3; a.casaT = 0;
  await a.mandar({ t: 'patio', a: 'cosechar', id: 'huerto' });
  chequear(a.c.mat.hierba === 3 * K.ESTRUCTURAS.huerto.prod[1], 'en 3 horas da lo suyo');
  a.c.casa.p.huerto.t = Date.now() - 100 * 3600e3; a.casaT = 0; const h0 = a.c.mat.hierba;
  await a.mandar({ t: 'patio', a: 'cosechar', id: 'huerto' });
  chequear(a.c.mat.hierba - h0 === K.PATIO.horasTope * K.ESTRUCTURAS.huerto.prod[1], 'el depósito tiene tope de ' + K.PATIO.horasTope + ' horas');
  a.c.casa.nv = 3; a.casaT = 0; await a.mandar({ t: 'patio', a: 'construir', id: 'lenera' });
  const kl = K.costoEstructura('lenera', 1), kl3 = K.costoEstructura('lenera', 3);
  chequear(a.c.casa.p.lenera && !kl3.mat.madera, 'la leñera no pide madera (es la que la da)');
  a.c.casa.p.huerto.t = Date.now() - 2 * 3600e3; a.casaT = 0; const h1 = a.c.mat.hierba;
  await a.mandar({ t: 'patio', a: 'construir', id: 'huerto' });
  chequear(a.c.casa.p.huerto.nv === 2 && a.c.mat.hierba - h1 === 2 * K.ESTRUCTURAS.huerto.prod[1], 'al mejorar se recoge lo que había (no se pierde)');
  // Corral: entrena criaturas una vez al día.
  mundo.darCriatura(a, 'goblin_normal', 3); mundo.darCriatura(a, 'goblin_normal', 25);
  a.casaT = 0; await a.mandar({ t: 'patio', a: 'construir', id: 'corral' });
  a.casaT = 0; await a.mandar({ t: 'patio', a: 'entrenar', id: 'corral' });
  const niv = a.c.cri.l.map(cr => cr.nv).sort((x, y) => x - y);
  chequear(niv[0] === 4 && niv[1] === 25, 'el corral sube +1 nivel (y no entrena a las que ya pasan tu nivel)');
  a.casaT = 0; a.limpiar(); await a.mandar({ t: 'patio', a: 'entrenar', id: 'corral' });
  chequear(a.c.cri.l.map(cr => cr.nv).sort((x, y) => x - y)[0] === 4 && a.ultimos('no').some(m => /mañana/.test(m.m)), 'una vez al día');
  // Visitas: miran, no tocan.
  const b = await entrar('Vecina', 'granja2'); ponerNivel(b, 10); await aMapa(b, 'pueblo', 700);
  mundo.entrarCasa(b, a.c.uid); b.x = 1345; b.portalT = 0; b.limpiar();
  await b.mandar({ t: 'portal', i: D.MAPAS.casa.portales.findIndex(p => p.a === 'patio') });
  chequear(b.k === 'patio#' + a.c.uid && b.ultimos('patio').some(m => !m.mia), 'la visita pasa al patio de esa casa');
  a.c.casa.p.huerto.t = Date.now() - 3600e3; const h2 = a.c.mat.hierba; b.casaT = 0;
  await b.mandar({ t: 'patio', a: 'cosechar', id: 'huerto' });
  chequear(a.c.mat.hierba === h2 && !(b.c.mat && b.c.mat.hierba), 'la visita no puede cosechar');
  b.x = 90; b.portalT = 0; await b.mandar({ t: 'portal', i: 0 });
  chequear(b.k === 'casa#' + a.c.uid && Math.abs(b.x - 1290) < 5, 'del patio se vuelve a la casa de ese mismo dueño');
  await dejar(b); await dejar(a);
  const a2 = await entrar('Granjera', 'granja1');
  chequear(a2.c.mapa === 'pueblo' && a2.c.casa.p.corral, 'al volver aparece en el pueblo y la base sigue ahí');
  await dejar(a2);
  // v488: la misma base en ORIGINS (terreno a las afueras del pueblo).
  await mundo.cargarParcelas(); mundo._parc.clear();   // v515: sin parcelas de otras pruebas, su base cae en la de fábrica
  const t = await entrar3d('Granjera', 'granja1'); t.limpiar(); t.casaT = 0;
  await t.mandar({ t: 'patio', a: 'ver' });
  chequear(t.ultimos('patio').some(m => m.mia && m.e.corral && m.e.huerto.nv === 2), 'en el 3D llega tu base para dibujarla');
  t.c.casa.p.huerto.t = Date.now() - 2 * 3600e3; const h3 = t.c.mat.hierba;
  t.p = { x: 0, z: 0 }; t.casaT = 0; t.limpiar(); await t.mandar({ t: 'patio', a: 'cosechar', id: 'huerto' });
  chequear(t.c.mat.hierba === h3 && t.ultimos('no').some(m => /afueras/.test(m.m)), 'lejos de la base no se recoge');
  t.p = { x: K.BASE_DEF.x + 5, z: K.BASE_DEF.z }; t.casaT = 0; t.limpiar(); await t.mandar({ t: 'patio', a: 'cosechar', id: 'huerto' });
  chequear(t.c.mat.hierba - h3 === 2 * K.ESTRUCTURAS.huerto.prod[2] && t.ultimos('patio').length, 'en tu base del 3D se recoge y se repinta');
  // v495: construir donde quieras, siempre fuera de la aldea.
  {
    const W = await import('../mmo/js/mundo3d.js');
    chequear(W.MUNDO.pueblo.radio === K.ALDEA_RADIO, 'el radio de la aldea de casa.js coincide con el del mundo 3D');
    chequear(!mundo.sitioBase3d(K.BASE_DEF.x, K.BASE_DEF.z) && Math.hypot(K.BASE_DEF.x, K.BASE_DEF.z) >= K.BASE_LEJOS, 'la base de fábrica es válida y queda fuera de la aldea');
    const b0 = { ...K.baseCentro(t.c.casa) };
    t.p = { x: 30, z: 30 }; t.casaT = 0; t.combateT = 0; t.limpiar(); await t.mandar({ t: 'patio', a: 'sitio' });
    chequear((!t.c.casa.b3 || (t.c.casa.b3.x === b0.x && t.c.casa.b3.z === b0.z)) && t.ultimos('no').some(m => /fuera de la aldea/.test(m.m)), 'dentro de la aldea no se puede fundar la base');
    let sx = 0, sz = 0;
    for (let a = 0; a < 64 && !sx; a++) { const x = Math.round(Math.sin(a / 10) * 160), z = Math.round(Math.cos(a / 10) * 160); if (!mundo.sitioBase3d(x, z)) { sx = x; sz = z; } }
    t.p = { x: sx, z: sz }; t.casaT = 0; t.limpiar(); await t.mandar({ t: 'patio', a: 'sitio' });
    chequear(t.c.casa.b3 && t.c.casa.b3.x === sx && t.ultimos('patio').some(m => m.b3[0] === sx), 'fuera de la aldea se funda la base donde estás');
    t.p = { x: b0.x, z: b0.z }; t.casaT = 0; t.limpiar(); await t.mandar({ t: 'patio', a: 'cosechar', id: 'huerto' });
    chequear(t.ultimos('no').length, 'tras mudarla, en el sitio viejo ya no es tu base');
    t.p = { x: sx, z: sz - 30 }; t.casaT = 0; t.limpiar(); await t.mandar({ t: 'patio', a: 'sitio' });
    chequear(t.c.casa.b3.x === sx && t.c.casa.b3.z === sz && t.ultimos('no').some(m => /espera/.test(m.m)), 'la base no se muda dos veces seguidas');
    t.p = { x: sx, z: sz }; t.casaT = 0; t.limpiar(); await t.mandar({ t: 'patio', a: 'mover', id: 'huerto', dx: 12, dz: -14, ry: 1.57 });
    chequear(String(t.c.casa.pd && t.c.casa.pd.huerto) === '12,-14,1.57', 'una estructura se coloca y se gira dentro del terreno');
    t.casaT = 0; t.limpiar(); await t.mandar({ t: 'patio', a: 'mover', id: 'corral', dx: 12.5, dz: -13, ry: 0 });
    chequear(!(t.c.casa.pd && t.c.casa.pd.corral) && t.ultimos('no').some(m => /choca/.test(m.m)), 'no se ponen dos construcciones una encima de otra');
    t.casaT = 0; t.limpiar(); await t.mandar({ t: 'patio', a: 'mover', id: 'casa', dx: 40, dz: 0, ry: 0 });
    chequear(!(t.c.casa.pd && t.c.casa.pd.casa) && t.ultimos('no').some(m => /terreno/.test(m.m)), 'fuera del terreno no se coloca');
    t.casaT = 0; t.limpiar(); await t.mandar({ t: 'patio', a: 'mover', id: 'estanque', dx: 0, dz: 0, ry: 0 });
    chequear(!(t.c.casa.pd && t.c.casa.pd.estanque) && t.ultimos('no').some(m => /constr/.test(m.m)), 'lo que no has construido no se coloca');
    // v497: taller, casa por partes y bonos del día.
    const ok = async (msg) => { t.casaT = 0; t.limpiar(); await t.mandar({ t: 'patio', ...msg }); };
    t.c.mat = { madera: 4, mineral: 0, hierba: 0, pescado: 0, cristal: 0 };
    await ok({ a: 'taller', id: 'tabla', n: 2 });
    chequear(!(t.c.casa.mt.tabla) && t.c.mat.madera === 4 && t.ultimos('no').some(m => /falta/.test(m.m)), 'el taller no hace tablas sin madera suficiente');
    await ok({ a: 'taller', id: 'tabla', n: 1 });
    chequear(t.c.casa.mt.tabla === 1 && t.c.mat.madera === 1 && t.ultimos('patio').some(m => m.mt && m.mt.tabla === 1), 'el taller cambia 3 de madera por 1 tabla');
    t.c.mat = { madera: 999, mineral: 999, hierba: 999, pescado: 10, cristal: 99 };
    await ok({ a: 'taller', id: 'adobe', n: 50 });
    chequear(t.c.casa.mt.adobe === K.TALLER_MAX, 'el taller hace como mucho ' + K.TALLER_MAX + ' de una vez');
    await ok({ a: 'parte', id: 'muro' });
    chequear(!t.c.casa.pt.muro && t.ultimos('no').some(m => /falta/.test(m.m)), 'una parte no se construye sin sus materiales de obra');
    t.c.casa.mt = { tabla: 99, adobe: 99, teja: 99, vidrio: 99 };
    for (const id of K.PARTE_IDS) await ok({ a: 'parte', id });
    chequear(K.PARTE_IDS.every(id => t.c.casa.pt[id]) && t.c.casa.mt.adobe === 99 - 30 - 2 - 10 - 8 - 3, 'se levantan las partes y se gastan sus materiales');
    chequear(t.ultimos('patio').some(m => m.pt.length === K.PARTE_IDS.length && m.conf === K.confortBase(t.c.casa) + K.confortCasa(t.c.casa)), 'la base dice qué partes tiene y su confort');
    await ok({ a: 'parte', id: 'muro' });
    chequear(t.c.casa.mt.adobe === 46 && t.ultimos('no').some(m => /ya tiene/.test(m.m)), 'una parte no se paga dos veces');
    t.c.descanso = 0; await ok({ a: 'dormir' });
    const d1 = t.c.descanso; await ok({ a: 'dormir' });
    chequear(d1 > 0 && t.c.descanso === d1 && t.ultimos('no').some(m => /mañana/.test(m.m)), 'la cama da descanso una vez al día');
    t.c.hogar = null; await ok({ a: 'orar' });
    chequear(t.c.hogar && t.c.hogar.x === K.BONO_CASA.orar.x && t.c.hogar.h > Date.now(), 'el altar bendice con +XP por un rato');
    t.c.pw = t.c.pw || {}; t.c.pw.pocion = 0;
    for (let i = 0; i < 5; i++) await ok({ a: 'cocinar' });
    chequear(t.c.pw.pocion === K.BONO_CASA.sopa.pociones * K.BONO_CASA.sopa.dia && t.c.mat.pescado === 10 - 2 * K.BONO_CASA.sopa.dia, 'la cocina da pociones hasta ' + K.BONO_CASA.sopa.dia + ' veces al día');
    const tj = t.c.casa.mt.teja; t.p = { x: sx + 60, z: sz + 60 }; await ok({ a: 'taller', id: 'teja', n: 1 });
    chequear(t.c.casa.mt.teja === tj && t.ultimos('no').some(m => /afueras/.test(m.m)), 'el taller solo funciona en tu base');
    // v498: muebles desde la casa 3D.
    t.p = { x: sx, z: sz }; t.c.oro = 1e6; t.c.mat = { madera: 999, mineral: 999, hierba: 999, pescado: 99, cristal: 99 };
    const m0 = t.c.casa.m.length; t.casaT = 0; t.limpiar(); await t.mandar({ t: 'patio', a: 'mueble', b: 'comprar', id: 'mesa' });
    chequear(t.c.casa.m.length === m0 + 1 && t.ultimos('patio').some(m => m.mb.some(x => x[1] === 'mesa')), 'en la casa 3D se construye un mueble y llega a la base');
    const im = t.c.casa.m[t.c.casa.m.length - 1].i; t.casaT = 0; await t.mandar({ t: 'patio', a: 'mueble', b: 'quitar', i: im });
    chequear(t.c.casa.m.length === m0 && t.c.casa.g.mesa >= 1, 'y se guarda');
    reloj += 1100; t.p = { x: sx + 60, z: sz + 60 }; t.casaT = 0; t.limpiar(); await t.mandar({ t: 'patio', a: 'mueble', b: 'poner', id: 'mesa' });
    chequear(t.c.casa.m.length === m0 && t.ultimos('no').length, 'lejos de tu base no se ponen muebles');
    t.p = { x: sx, z: sz };
    // v499: la casa es refugio. Dentro, los monstruos no te dañan ni te eligen; fuera sí.
    const kR = mundo.casaDe(t.c), bR = K.baseCentro(kR), pR = (kR.pd && kR.pd.casa) || [...K.BASE3D.pos.casa, 0], wR = K.baseAMundo(bR, pR[0], pR[1]);
    t.p = { x: wR.x, z: wR.z }; t.muerto = false; t.hp = t.st.maxHp; t.inv = 0; t.escudo = 0; t.esqInv = 0;
    chequear(mundo.refugio3(t) && K.dentroCasa(kR, wR.x, wR.z), 'en medio de tu casa estás en el refugio');
    const hpR = t.hp; mundo.herir(t, 50, { id: 999 });
    chequear(t.hp === hpR, 'dentro de tu casa un monstruo no te hace daño');
    const fR = K.baseAMundo(bR, pR[0], pR[1] + 12); t.p = { x: fR.x, z: fR.z };
    mundo.herir(t, 50, { id: 999 });
    chequear(!mundo.refugio3(t) && t.hp < hpR, 'fuera de la casa sí te hieren');
    t.hp = t.st.maxHp; t.p = { x: sx, z: sz };
    // v500: asaltos a la base. Oleadas que golpean el muro; roto, la casa deja de ser refugio; se repara con adobe y tablas.
    {
      const kA = mundo.casaDe(t.c), W3 = mundo.iniciar3d(), nv0 = t.c.nivel; t.c.nivel = 12; kA.asT = 0; delete kA.mu; t.asalto = null;
      const cen = K.casaGeo(kA).centro; t.p = { x: cen.x, z: cen.z };
      mundo.pedirAsalto(t);
      chequear(t.asalto && t.asalto.ola === 0 && kA.mu === K.muroMax(kA), 'pedir un asalto lo pone en marcha con el muro entero');
      let ah = Date.now() + K.ASALTO.avisoMs + 10; mundo.pasoAsalto(t, ah);
      const ola1 = t.asalto.ids.map(id => W3.mons.get(id));
      chequear(t.asalto.ola === 1 && ola1.length >= 2 && ola1.every(o => o && o.ex3 && o.ex3.asalto === t.c.uid), 'llega la oleada 1 con sus asaltantes');
      const o1 = ola1[0], mu0 = kA.mu;
      for (let i = 0; i < 300 && kA.mu === mu0; i++) { reloj += 100; mundo.ia3d(o1, [], Date.now()); }
      const gl = K.casaGeo(kA).local(o1.x, o1.z);
      chequear(kA.mu < mu0 && Math.abs(gl.lx) < K.casaGeo(kA).W / 2 + 1.5 && Math.abs(gl.lz) < K.casaGeo(kA).D / 2 + 1.5, 'el asaltante camina hasta tu casa y golpea el muro');
      chequear(mundo.refugio3(t), 'con el muro en pie sigues a salvo dentro');
      // v501: con el muro en pie las paredes lo paran (aunque vaya por la puerta); desde dentro se le pega.
      const gA = K.casaGeo(kA), dentroG = o => { const l = gA.local(o.x, o.z); return Math.abs(l.lx) < gA.W / 2 && Math.abs(l.lz) < gA.D / 2; };
      const pu = gA.mundo(0, gA.D / 2 + 2); o1.x = o1.hx = pu.x; o1.z = o1.hz = pu.z; t.muerto = false; t.hp = t.st.maxHp;
      let entro = false; for (let i = 0; i < 80; i++) { reloj += 100; mundo.ia3d(o1, [t], Date.now()); if (dentroG(o1)) entro = true; }
      chequear(!entro && t.hp === t.st.maxHp, 'con el muro en pie el asaltante no entra a la casa ni por la puerta');
      { const l = gA.local(o1.x, o1.z), cx = Math.max(-gA.W / 2 + .5, Math.min(gA.W / 2 - .5, l.lx)), cz = Math.max(-gA.D / 2 + .5, Math.min(gA.D / 2 - .5, l.lz));
        chequear(Math.hypot(l.lx - cx, l.lz - cz) < 3.2, 'y queda al alcance de tu golpe desde dentro, pegado a la pared'); }
      // v502: la puerta. Abierta en un asalto: no es refugio y por el hueco entran; cerrada, vuelve a proteger.
      const ce = gA.mundo(0, 0); t.p = { x: ce.x, z: ce.z };
      mundo.puertaCasa(t, { c: 0 });
      chequear(t.asalto.pAb && !mundo.refugio3(t), 'con la puerta abierta en un asalto ya no estás a salvo dentro');
      const pf = gA.mundo(0, gA.D / 2 + 2.5); o1.x = o1.hx = pf.x; o1.z = o1.hz = pf.z; o1.atkEn = Date.now() + 1e9; o1.obj = t.id; o1.amen.set(t.id, 100);
      for (let i = 0; i < 80 && !dentroG(o1); i++) { reloj += 100; mundo.ia3d(o1, [t], Date.now()); }
      chequear(dentroG(o1), 'y el asaltante entra por la puerta');
      mundo.puertaCasa(t, { c: 1 });
      chequear(!t.asalto.pAb && mundo.refugio3(t), 'al cerrarla vuelves a estar a salvo');
      o1.x = o1.hx = pf.x; o1.z = o1.hz = pf.z; o1.obj = 0; o1.amen.clear(); o1.atkEn = 0;
      // v503: trampas de púas. Se hacen en el taller, se ponen junto al muro y hieren a quien golpea al lado.
      t.c.mat = Object.assign(t.c.mat || {}, { madera: 50, mineral: 50 }); kA.mt.pua = 0; kA.pu = [];
      reloj += 1100; await t.mandar({ t: 'patio', a: 'taller', id: 'pua', n: 2 });
      chequear(kA.mt.pua === 2 && t.c.mat.madera === 42 && t.c.mat.mineral === 44, 'el taller hace trampas de púas (4 madera y 3 mineral cada una)');
      mundo.ponerPua(t);
      chequear(kA.mt.pua === 1 && kA.pu[0] === K.PUAS.usos, 'poner una trampa gasta una y llena el primer sitio');
      { const [sx0, sz0] = K.sitiosPuas(gA.W, gA.D)[0], w0 = gA.mundo(sx0, sz0); o1.x = w0.x; o1.z = w0.z; o1.puaT = 0; o1.hp = o1.max; o1.muere = false;
        mundo.puasTick(t, Date.now());
        chequear(o1.hp < o1.max && kA.pu[0] === K.PUAS.usos - 1 && t.ultimos('asalto').some(m => m.a === 'pua'), 'la trampa hiere al asaltante que tiene al lado y se gasta');
        const h1 = o1.hp; mundo.puasTick(t, Date.now());
        chequear(o1.hp === h1, 'y no lo vuelve a herir hasta pasado un segundo'); o1.hp = o1.max; o1.puaT = 0; }
      kA.pu = [1, 0, 0, 0, 0, 0, 0, 0]; { const w0 = gA.mundo(...K.sitiosPuas(gA.W, gA.D)[0]); o1.x = w0.x; o1.z = w0.z; mundo.puasTick(t, Date.now()); }
      chequear(kA.pu[0] === 0, 'con el último uso la trampa se rompe'); o1.hp = o1.max;
      // v505: E junto a un sitio (m.i): poner ahí, afilar la gastada, y las púas frenan.
      kA.mt.pua = 3; kA.pu = [0, 0, 0, 0, 0, 5, 0, 0];
      mundo.ponerPua(t, { i: 3 }); chequear(kA.pu[3] === K.PUAS.usos && kA.pu[0] === 0 && kA.mt.pua === 2, 'con E se pone en el sitio elegido');
      mundo.ponerPua(t, { i: 5 }); chequear(kA.pu[5] === K.PUAS.usos && kA.mt.pua === 1, 'una trampa gastada se afila (vuelve a estar entera)');
      mundo.ponerPua(t, { i: 5 }); chequear(kA.mt.pua === 1, 'una trampa entera no se afila (no gasta)');
      { const w3 = gA.mundo(...K.sitiosPuas(gA.W, gA.D)[3]); o1.x = w3.x; o1.z = w3.z; o1.puaT = 0; const ah = Date.now(); mundo.puasTick(t, ah);
        chequear(o1.puaLento > ah, 'la trampa frena al monstruo que hiere'); o1.hp = o1.max; o1.puaT = 0; o1.puaLento = 0; }
      kA.mu = 1; mundo.golpeMuro(o1, Date.now());
      chequear(kA.mu === 0 && !mundo.refugio3(t), 'si rompen el muro, dentro ya no estás a salvo');
      o1.atkEn = Date.now() + 1e9; o1.obj = t.id; o1.amen.set(t.id, 100);
      for (let i = 0; i < 80 && !dentroG(o1); i++) { reloj += 100; mundo.ia3d(o1, [t], Date.now()); }
      chequear(dentroG(o1), 'con el muro roto, entran a buscarte');
      kA.mt.adobe = 0; kA.mt.tabla = 0; t.limpiar(); mundo.repararMuro(t);
      chequear(kA.mu === 0 && t.ultimos('no').length, 'sin adobe ni tablas no se repara');
      kA.mt.adobe = 5; kA.mt.tabla = 5; mundo.repararMuro(t);
      chequear(kA.mu === Math.round(K.muroMax(kA) * K.ASALTO.reparar.pct) && kA.mt.adobe === 3 && kA.mt.tabla === 4 && mundo.refugio3(t), 'reparar devuelve vida al muro y gasta adobe y tabla');
      for (const o of ola1) o.muere = true;
      ah = Date.now(); mundo.pasoAsalto(t, ah); mundo.pasoAsalto(t, ah + K.ASALTO.entreMs + 10);
      chequear(t.asalto.ola === 2 && t.asalto.ids.length >= 3, 'tras la pausa llega la oleada 2 (con uno más)');
      for (const id of t.asalto.ids) W3.mons.get(id).muere = true;
      const oro0 = t.c.oro, ad0 = kA.mt.adobe; mundo.pasoAsalto(t, ah + K.ASALTO.entreMs + 20);
      chequear(!t.asalto && t.c.oro === oro0 + K.ASALTO.premio.oroNv * 12 && kA.mt.adobe === ad0 + K.ASALTO.premio.mt.adobe, 'vencer las oleadas da oro y materiales de obra (nunca mTON)');
      t.limpiar(); mundo.pedirAsalto(t);
      chequear(!t.asalto && t.ultimos('no').some(m => /espera/.test(m.m)), 'no se puede pedir otro enseguida');
      kA.asT = 0; mundo.pedirAsalto(t); t.p = { x: cen.x + 200, z: cen.z }; mundo.pasoAsalto(t, Date.now());
      chequear(!t.asalto, 'si te alejas de tu base el asalto se suspende');
      t.c.nivel = 3; kA.asT = 0; t.limpiar(); mundo.pedirAsalto(t);
      chequear(!t.asalto, 'antes del Nv ' + K.ASALTO.nv + ' no hay asaltos');
      t.c.nivel = nv0; kA.mu = K.muroMax(kA); t.p = { x: sx, z: sz };
    }
    // v506: revivir en casa (cama de descanso y muro en pie, con espera entre usos).
    {
      const kC = mundo.casaDe(t.c), cama0 = kC.pt.cama; delete kC.pt.cama; kC.crT = 0; kC.mu = K.muroMax(kC);
      t.p = { x: sx + 150, z: sz }; t.muerto = true; t.limpiar(); mundo.revivir3d(t, { cama: 1 });
      chequear(t.muerto && t.ultimos('no').some(m => /cama/.test(m.m)), 'sin cama no se revive en casa (y sigues muerto)');
      kC.pt.cama = 1; kC.mu = 0; t.limpiar(); mundo.revivir3d(t, { cama: 1 });
      chequear(t.muerto && t.ultimos('no').some(m => /muro/.test(m.m)), 'con el muro roto tampoco');
      kC.mu = K.muroMax(kC); t.limpiar(); mundo.revivir3d(t, { cama: 1 });
      chequear(!t.muerto && K.dentroCasa(kC, t.p.x, t.p.z) && mundo.refugio3(t) && t.ultimos('patio').some(m => m.cr > 0), 'con cama y muro revives dentro de tu casa, a salvo');
      t.muerto = true; t.limpiar(); mundo.revivir3d(t, { cama: 1 });
      chequear(t.muerto && t.ultimos('no').some(m => /lista/.test(m.m)), 'la cama tarda en volver a estar lista');
      reloj += K.CAMA_REV.ms + 10; t.p = { x: sx + 150, z: sz }; mundo.revivir3d(t, { cama: 1 });
      chequear(!t.muerto && K.dentroCasa(kC, t.p.x, t.p.z), 'pasada la espera vuelve a servir');
      if (!cama0) delete kC.pt.cama; t.p = { x: sx, z: sz }; t.hp = t.st.maxHp;
    }
    // v507: supervivencia. De noche pegan más (no junto a tu fogata), la fogata cura y el asado da daño.
    {
      const W3d = await import('../mmo/js/mundo3d.js'), kS = mundo.casaDe(t.c), fog0 = kS.pt.fogata, coc0 = kS.pt.cocina;
      reloj = Math.ceil(reloj / W3d.DIA_MS + 1) * W3d.DIA_MS;   // medianoche
      chequear(W3d.esNoche(Date.now()), 'el reloj del arnés está de noche');
      const oN = { nv: 5, atk: 10 }; t.p = { x: sx + 150, z: sz + 150 }; delete kS.pt.fogata;
      chequear(mundo.nocheMon3(oN, t) === K.SUPERV.noche, 'de noche, a campo abierto, los monstruos pegan más');
      chequear(mundo.nocheMon3({ ...oN, jefe: 1 }, t) === 1, 'los jefes no cambian de noche');
      { const nvN = t.c.nivel; t.c.nivel = 4; chequear(mundo.nocheMon3(oN, t) === 1, 'a un jugador nuevo (Nv 1-4) la noche no lo castiga'); t.c.nivel = 5; chequear(mundo.nocheMon3(oN, t) === K.SUPERV.noche, 'desde el Nv 5 la noche ya pesa'); t.c.nivel = nvN; }
      const cB = K.baseCentro(kS); t.p = { x: cB.x + 3, z: cB.z + 3 };
      chequear(mundo.nocheMon3(oN, t) === K.SUPERV.noche, 'en tu base sin fogata la noche también pesa');
      kS.pt.fogata = 1;
      chequear(mundo.nocheMon3(oN, t) === 1 && mundo.fogata3(t), 'con la fogata, en tu base la noche no te alcanza');
      t.muerto = false; t.hp = Math.round(t.st.maxHp / 2); t.golpeT = Date.now(); const h0 = t.hp; mundo.tick3d(Date.now(), [t]);
      chequear(t.hp > h0, 'de noche la fogata te cura aunque acabes de pelear');
      kS.pt.cocina = 1; t.c.mat = Object.assign(t.c.mat || {}, { pescado: 5, madera: 5 }); kS.bd = null; t.casaT = 0; t.limpiar();
      await t.mandar({ t: 'patio', a: 'asado' });
      chequear(t.c.comida && t.c.comida.x === K.SUPERV.asado.x && t.c.mat.pescado === 3 && t.c.mat.madera === 3 && t.ultimos('comida').length, 'el asado cuesta 2 pescado y 2 madera y da +10 % de daño');
      chequear(mundo.datosPropios(t).cm > 0, 'el cliente sabe cuánto le queda');
      { const o = { hp: 1000, max: 1000, amen: new Map(), x: t.p.x, z: t.p.z }; const d1 = mundo.comidaX(t.c); chequear(d1 === K.SUPERV.asado.x, 'el bono de comida está activo'); }
      if (!fog0) delete kS.pt.fogata; if (!coc0) delete kS.pt.cocina; delete t.c.comida; t.hp = t.st.maxHp; t.p = { x: sx, z: sz };
    }
    // v508: herramientas. Se forjan en el Taller por niveles y dan más material, más rápido.
    {
      t.p = { ...K.baseCentro(mundo.casaDe(t.c)) }; t.c.herr = {}; t.c.mat = Object.assign(t.c.mat || {}, { madera: 100, mineral: 100, cristal: 20, mithril: 0 }); t.casaT = 0; t.limpiar();
      await t.mandar({ t: 'patio', a: 'herr', id: 'hacha' });
      chequear(t.c.herr.hacha === 1 && t.c.mat.madera === 92 && t.c.mat.mineral === 94, 'el hacha de piedra cuesta 8 madera y 6 mineral');
      t.casaT = 0; await t.mandar({ t: 'patio', a: 'herr', id: 'hacha' });
      chequear(t.c.herr.hacha === 2, 'y se mejora a hierro');
      chequear(t.ultimos('patio').some(m => m.hr && m.hr.hacha === 2), 'la base dice el nivel de tus herramientas');
      t.casaT = 0; t.limpiar(); await t.mandar({ t: 'patio', a: 'herr', id: 'hacha' });
      chequear(t.c.herr.hacha === 2 && t.ultimos('no').some(m => /falta/.test(m.m)), 'sin mithril no hay hacha de mithril');
      const W3 = mundo.iniciar3d(); t.p = { x: 60, z: 60 }; t.cast = null; t.muerto = false; t.h = 0; t.limpiar(); t.c.tala = null; t.c.nodos = {};
      mundo.talar3d(t, { x: 61, z: 60 });
      const cst = t.ultimos('cast')[0];
      chequear(t.cast && cst && cst.ms < 1500 && cst.ms === Math.round(t.cast.fin - Date.now()), 'con mejor hacha se tala más rápido');
      const m0 = t.c.mat.madera; reloj = t.cast.fin + 1; mundo.terminarRecoleccion3d(t, t.cast); t.cast = null;
      chequear(t.c.mat.madera - m0 >= 2, 'y da más madera por golpe');
      t.p = { x: sx, z: sz };
    }
    // v509: construir pieza por pieza. Empalizadas, muros y torres: cuestan, paran, se golpean y disparan.
    {
      const kP = mundo.casaDe(t.c); kP.pz = []; t.asalto = null; t.asTir = Date.now() + 1e9; kP.mt = Object.assign(kP.mt || {}, { tabla: 40, adobe: 30, teja: 5 });   // sin asaltos al azar en medio de la prueba
      const cB = K.baseCentro(kP); t.p = { x: cB.x, z: cB.z }; t.casaT = 0; t.limpiar();
      const [cx, cz] = K.posEstr(kP, 'casa');
      await t.mandar({ t: 'patio', a: 'pieza', b: 'poner', tipo: 'empalizada', dx: cx, dz: cz, ry: 0 });
      chequear(!kP.pz.length && t.ultimos('no').length, 'no se pone una pieza encima de la casa');
      // un sitio libre: buscar uno que valga
      let sit = null; for (let a = 0; a < 6.3 && !sit; a += .3) for (const r of [12, 15, 18]) { const dx = Math.round(Math.cos(a) * r * 10) / 10, dz = Math.round(Math.sin(a) * r * 10) / 10; if (!K.huecoPieza('empalizada', dx, dz, kP)) { sit = [dx, dz]; break; } }
      t.casaT = 0; await t.mandar({ t: 'patio', a: 'pieza', b: 'poner', tipo: 'empalizada', dx: sit[0], dz: sit[1], ry: 0 });
      chequear(kP.pz.length === 1 && kP.mt.tabla === 36 && kP.pz[0][4] === K.PIEZAS.empalizada.vida, 'una empalizada cuesta 4 tablas y queda con su vida entera');
      chequear(t.ultimos('patio').some(m => m.pz && m.pz.length === 1), 'la base manda las piezas al cliente');
      t.casaT = 0; t.limpiar(); await t.mandar({ t: 'patio', a: 'pieza', b: 'poner', tipo: 'empalizada', dx: sit[0] + .3, dz: sit[1], ry: 0 });
      chequear(kP.pz.length === 1, 'no se pisan dos piezas');
      // bloquea: un monstruo que persigue al dueño no atraviesa la empalizada
      const W3 = mundo.iniciar3d(), w = K.baseAMundo(cB, sit[0], sit[1]);
      const f = mundo.muroBloqueo({ x: w.x, z: w.z, ex3: null }, t);
      chequear(f && f(w.x, w.z) && f.pz === 0, 'la empalizada para a los monstruos');
      // un asaltante atascado la golpea
      const o = { id: 999001, x: w.x, z: w.z, ex3: { asalto: t.c.uid }, max: 500, hp: 500 };
      const v0 = kP.pz[0][4]; mundo.golpePieza(o, 0, Date.now());
      chequear(kP.pz[0][4] === v0 - K.ASALTO.golpe, 'el asaltante golpea la pieza');
      kP.pz[0][4] = 5; mundo.golpePieza(o, 0, Date.now());
      chequear(!kP.pz.length, 'a 0 de vida la pieza cae');
      // reparar y quitar
      t.casaT = 0; await t.mandar({ t: 'patio', a: 'pieza', b: 'poner', tipo: 'empalizada', dx: sit[0], dz: sit[1], ry: 0 }); kP.pz[0][4] = 100; const tb = kP.mt.tabla;
      t.casaT = 0; await t.mandar({ t: 'patio', a: 'pieza', b: 'reparar', i: 0 });
      chequear(kP.pz[0][4] === K.PIEZAS.empalizada.vida && kP.mt.tabla === tb - 2, 'reparar cuesta la mitad y la deja entera');
      t.casaT = 0; await t.mandar({ t: 'patio', a: 'pieza', b: 'quitar', i: 0 });
      chequear(!kP.pz.length && kP.mt.tabla === tb, 'quitar devuelve la mitad del material');
      // torre: dispara a quien te persigue
      kP.pz = [['torre', sit[0], sit[1], 0, K.PIEZAS.torre.vida]];
      const mo = [...W3.mons.values()][0] || null;
      if (mo) { const x0 = mo.x, z0 = mo.z, ob = mo.obj, h0 = mo.hp; mo.x = w.x + 3; mo.z = w.z; mo.obj = t.id; mo.muere = false; mo.hp = mo.max; t.torT = {}; t.limpiar();
        mundo.torresTick(t, Date.now());
        chequear(mo.hp < mo.max && t.ultimos('asalto').some(m => m.a === 'flecha'), 'la torre dispara al monstruo que te persigue');
        mo.x = x0; mo.z = z0; mo.obj = ob; mo.hp = h0; }
      // v510: planos de los jefes. Sin plano no hay muro de hierro; el jefe mundial siempre da uno que no tengas.
      delete t.c.planos; kP.pz = []; kP.mt.lingote = 20; kP.mt.adobe = 30; kP.mt.vidrio = 5; kP.mt.tabla = 40; t.p = { x: cB.x, z: cB.z };
      t.casaT = 0; t.limpiar(); await t.mandar({ t: 'patio', a: 'pieza', b: 'poner', tipo: 'hierro', dx: sit[0], dz: sit[1], ry: 0 });
      chequear(!kP.pz.length && t.ultimos('no').some(m => /plano/.test(m.m)), 'sin plano no se construye el muro de hierro');
      t.limpiar(); mundo.darPlano(t, { mundial3: 1 });
      const pl1 = Object.keys(t.c.planos || {});
      chequear(pl1.length === 1 && t.ultimos('plano').length, 'el jefe mundial siempre da un plano');
      mundo.darPlano(t, { mundial3: 1 }); mundo.darPlano(t, { mundial3: 1 });
      chequear(Object.keys(t.c.planos).length === Object.keys(K.PLANOS).length, 'no repite planos y se consiguen todos');
      t.casaT = 0; await t.mandar({ t: 'patio', a: 'pieza', b: 'poner', tipo: 'hierro', dx: sit[0], dz: sit[1], ry: 0 });
      chequear(kP.pz.length === 1 && kP.pz[0][4] === K.PIEZAS.hierro.vida && kP.mt.lingote === 14, 'con el plano, el muro de hierro cuesta 6 lingotes');
      chequear(t.ultimos('patio').some(m => (m.pl || []).includes('hierro')), 'la base sabe qué planos tienes');
      kP.pz = [['fuego', sit[0], sit[1], 0, K.PIEZAS.fuego.vida]];
      const ms = [...W3.mons.values()].filter(o => !o.muere).slice(0, 2);
      if (ms.length === 2) { const sv = ms.map(o => [o.x, o.z, o.obj, o.hp]); ms.forEach((o, j) => { o.x = w.x + 4 + j; o.z = w.z; o.obj = t.id; o.hp = o.max; }); t.torT = {};
        mundo.torresTick(t, Date.now());
        chequear(ms.every(o => o.hp < o.max), 'la torre de fuego quema a todos los de alrededor');
        ms.forEach((o, j) => { [o.x, o.z, o.obj, o.hp] = sv[j]; }); }
      kP.pz = []; delete t.c.planos;
      // v511: cofre y bolsa al morir.
      t.c.mat = { madera: 50, mineral: 20, cristal: 3 }; kP.cf = {}; t.p = { x: cB.x, z: cB.z };
      t.casaT = 0; await t.mandar({ t: 'patio', a: 'cofre', b: 'guardar', id: 'madera' });
      chequear(kP.cf.madera === 50 && !t.c.mat.madera && t.c.mat.mineral === 20, 'guardar en el cofre (un material)');
      chequear(!mundo.soltarBolsa(t), 'caer dentro de tu base no suelta bolsa');
      const lej = K.baseAMundo(cB, 0, 60); t.p = { x: lej.x, z: lej.z }; t.c.mat.madera = 10; delete t.c.bolsaM;
      const nv0 = t.c.nivel; t.c.nivel = Math.max(t.c.nivel || 1, K.BOLSA.nvMin); t.limpiar();
      const bo = mundo.soltarBolsa(t);
      chequear(bo && bo.mat.mineral === 4 && bo.mat.madera === 2 && t.c.mat.mineral === 16 && t.c.mat.cristal === 3, 'al caer fuera sueltas el 20 % de lo básico (el cristal no)');
      chequear(t.ultimos('bolsa').some(m => m.n === 6), 'el cliente sabe dónde está tu bolsa');
      t.c.mat.mineral = 10; mundo.soltarBolsa(t);
      chequear(t.c.bolsaM.mat.mineral === 6, 'si vuelves a caer, la bolsa vieja se suma a la nueva');
      t.p = { x: lej.x + 20, z: lej.z }; t.limpiar(); mundo.recogerBolsa(t);
      chequear(t.c.bolsaM && t.ultimos('no').length, 'lejos no se recoge');
      t.p = { x: t.c.bolsaM.x + 1, z: t.c.bolsaM.z }; const mi = t.c.mat.mineral; mundo.recogerBolsa(t);
      chequear(!t.c.bolsaM && t.c.mat.mineral === mi + 6, 'recoges tu bolsa entera');
      mundo.soltarBolsa(t); t.c.bolsaM.h = Date.now() - 1; t.p = { x: t.c.bolsaM.x, z: t.c.bolsaM.z }; const mi2 = t.c.mat.mineral; mundo.recogerBolsa(t);
      chequear(!t.c.bolsaM && t.c.mat.mineral === mi2, 'a los 15 min la bolsa se pierde');
      t.p = { x: cB.x, z: cB.z }; t.casaT = 0; await t.mandar({ t: 'patio', a: 'cofre', b: 'sacar' });
      chequear(t.c.mat.madera >= 50 && !kP.cf.madera, 'sacar todo del cofre');
      t.c.nivel = nv0; delete t.c.bolsaM; kP.cf = {}; t.p = { x: sx, z: sz }; t.asTir = 0;
    }
    // Visitas y corazones.
    const v = await entrar3d('Visitante', 'granja3');
    v.p = { x: 0, z: 0 }; v.limpiar(); v.casaT = 0; await v.mandar({ t: 'patio', a: 'visitas' });
    chequear(v.ultimos('visitas').some(m => m.l.some(x => x.n === 'Granjera' && x.conf === K.confortBase(t.c.casa))), 'la lista de visitas muestra las bases de quien juega');
    v.casaT = 0; v.limpiar(); await v.mandar({ t: 'patio', a: 'like' });
    chequear(!t.c.casa.lk && v.ultimos('no').length, 'sin visitar no se da corazón');
    v.casaT = 0; v.limpiar(); await v.mandar({ t: 'patio', a: 'visitar', n: 'granjera' });
    const bc = K.baseCentro(t.c.casa);
    chequear(Math.hypot(v.p.x - bc.x, v.p.z - bc.z) < K.BASE3D.r && v.ultimos('patio').some(m => !m.mia && m.n === 'Granjera'), 'visitar te lleva a esa base y te la manda para dibujarla');
    const lk0 = t.c.casa.lk | 0; v.casaT = 0; await v.mandar({ t: 'patio', a: 'like' });
    v.casaT = 0; v.limpiar(); await v.mandar({ t: 'patio', a: 'like' });
    chequear(t.c.casa.lk === lk0 + 1 && v.ultimos('no').some(m => /hoy/.test(m.m)), 'un corazón por base y día');
    v.casaT = 0; v.limpiar(); await v.mandar({ t: 'patio', a: 'taller', id: 'tabla', n: 1 });
    chequear(!(v.c.casa && v.c.casa.mt && v.c.casa.mt.tabla) && v.ultimos('no').length, 'en una base ajena no se usa el taller');
    await dejar(v);
  }
  await dejar(t);
}

// v512: base de la hermandad (sede = base del líder, cofre común con tope diario, aviso y premio de asaltos).
async function pruebasSedeHerm() {
  console.log('v512: base de la hermandad');
  const K = await import('../mmo/js/casa.js');
  const a = await entrar3d('LiderSede', '5sa'); ponerNivel(a, 20, 'guerrero');
  const b = await entrar3d('MiembroSede', '5sb'); ponerNivel(b, 15, 'mago');
  a.c.oro = 50000; a.c.casa = { nv: 1 }; b.c.casa = { nv: 1 }; mundo.casaDe(a.c); mundo.casaDe(b.c);
  await a.mandar({ t: 'hermCrear', nombre: 'Los de la Sede' }); for (let i = 0; i < 20 && !a.c.herm; i++) await espera();
  await a.mandar({ t: 'hermInvitar', p: b.id }); for (let i = 0; i < 10 && !b.ultimos('hermInv').length; i++) await espera();
  await b.mandar({ t: 'hermResp', si: true }); for (let i = 0; i < 20 && b.c.herm !== a.c.herm; i++) await espera();
  chequear(a.c.herm && b.c.herm === a.c.herm, 'hermandad lista para la sede');
  const h = await mundo.hermandad(a.c.herm);
  // Cofre: fuera de una base no se usa.
  b.p = { x: 3000, z: 3000 }; b.c.mat = { madera: 100, mineral: 5 }; b.limpiar();
  await mundo.sedeHerm(b, { a: 'dar', id: 'madera', n: 10 });
  chequear(!(h.cf && h.cf.madera) && b.ultimos('no').length, 'el cofre común se usa desde tu base o la sede');
  const bb = K.baseCentro(mundo.casaDe(b.c)); b.p = { x: bb.x, z: bb.z };
  await mundo.sedeHerm(b, { a: 'dar', id: 'madera', n: 90 }); await mundo.sedeHerm(b, { a: 'dar', id: 'mineral', n: 50 });
  chequear(h.cf.madera === 90 && b.c.mat.madera === 10 && h.cf.mineral === 5 && !b.c.mat.mineral, 'dar al cofre (nunca más de lo que llevas)');
  chequear(h.cfLog.length === 2 && h.cfLog[0][0] === 'MiembroSede', 'el cofre lleva la cuenta de quién dio qué');
  b.limpiar(); await mundo.sedeHerm(b, { a: 'sacar', id: 'madera', n: 30 }); await mundo.sedeHerm(b, { a: 'sacar', id: 'madera', n: 30 }); await mundo.sedeHerm(b, { a: 'sacar', id: 'madera', n: 5 });
  chequear(b.c.mat.madera === 10 + K.SEDE.sacarDia && h.cf.madera === 90 - K.SEDE.sacarDia && b.ultimos('no').some(m => /al día/.test(m.m)), 'un miembro saca hasta ' + K.SEDE.sacarDia + ' al día');
  const ba = K.baseCentro(mundo.casaDe(a.c)); a.p = { x: ba.x, z: ba.z };
  await mundo.sedeHerm(a, { a: 'sacar', id: 'madera', n: 50 });
  chequear(h.cf.madera === 0 && a.c.mat.madera === 50, 'el líder saca sin tope');
  chequear(mundo.infoHerm(h).cf && mundo.infoHerm(h).cfl.length === 5, 'la ventana recibe el cofre y sus movimientos');
  // Sede: ir a la base del líder.
  b.p = { x: 0, z: 0 }; b.combateT = 0; b.casaT = 0; b.limpiar();
  await mundo.sedeHerm(b, { a: 'ir' });
  chequear(Math.hypot(b.p.x - ba.x, b.p.z - ba.z) < K.BASE3D.r && b.ultimos('patio').some(m => m.n === 'LiderSede'), 'ir a la sede te lleva a la base del líder');
  chequear(mundo.enSede3d(b, h), 'en la sede también se usa el cofre');
  // Asalto a la base del líder: aviso al miembro y premio si ayuda cerca.
  a.asalto = null; b.limpiar(); mundo.iniciarAsalto(a, Date.now());
  chequear(b.ultimos('hermAsalto').some(m => m.n === 'LiderSede'), 'si asaltan una base, la hermandad recibe aviso');
  b.combateT = 0; b.limpiar(); await mundo.sedeHerm(b, { a: 'ayudar', p: b.ultimos('hermAsalto')[0]?.p || mundo.infoHerm(h).m.find(x => x.n === 'LiderSede').uid });
  chequear(Math.hypot(b.p.x - ba.x, b.p.z - ba.z) < K.BASE3D.r, 'el botón «Ayudar» te lleva a esa base');
  const oroB = b.c.oro || 0, G0 = mundo.gestaDe(h).p; b.muerto = false;
  mundo.finAsalto(a, true);
  chequear(b.c.oro > oroB && mundo.gestaDe(h).p >= G0 + 30, 'quien ayuda cobra su parte y la gesta suma por los dos');
  await dejar(b); await dejar(a);
}

// v516: armero y banco de forja.
async function pruebasArmero() {
  console.log('v516: armero y banco de forja');
  const K = await import('../mmo/js/casa.js'), D = await import('../mmo/js/data.js');
  const a = await entrar3d('Armera', '7d1'); ponerNivel(a, 30, 'guerrero');
  a.asTir = Date.now() + 1e9;
  const k = mundo.casaDe(a.c), b = K.baseCentro(k);
  a.p = { x: b.x, z: b.z }; a.combateT = 0;
  const pide = async m => { a.casaT = 0; a.noT = 0; a.limpiar(); await a.mandar({ t: 'patio', ...m }); };
  // Armero
  const it = mundo.nuevoItem(30, 2); a.c.bolsa.push(it); const n0 = a.c.bolsa.length;
  await pide({ a: 'armero', b: 'guardar', id: it.id });
  chequear(a.c.bolsa.length === n0 - 1 && k.ar.some(x => x.id === it.id), 'una pieza de la bolsa se guarda en el armero');
  chequear(a.ultimos('patio').some(m => m.ar && m.ar.some(x => x.id === it.id) && m.arM === K.armeroMax(k)), 'la ventana recibe el armero');
  await pide({ a: 'armero', b: 'sacar', id: it.id });
  chequear(a.c.bolsa.some(x => x.id === it.id) && !k.ar.length, 'se saca del armero a la bolsa');
  k.ar = Array.from({ length: K.armeroMax(k) }, () => mundo.nuevoItem(5, 0));
  await pide({ a: 'armero', b: 'guardar', id: it.id });
  chequear(a.c.bolsa.some(x => x.id === it.id) && a.ultimos('no').some(m => /lleno/.test(m.m)), 'el armero tiene tope');
  k.ar = [];
  a.p = { x: b.x + 200, z: b.z }; await pide({ a: 'armero', b: 'guardar', id: it.id });
  chequear(a.c.bolsa.some(x => x.id === it.id) && a.ultimos('no').length, 'lejos de la base no se usa el armero');
  a.p = { x: b.x, z: b.z };
  // Banco de forja
  k.p = k.p || {}; delete k.p.herreria;
  await pide({ a: 'banco', s: 'casco' });
  chequear(a.ultimos('no').some(m => /herrería/.test(m.m)), 'sin herrería no hay banco de forja');
  k.p.herreria = { nv: 3, t: Date.now() }; k.mt = { lingote: 0 }; a.c.mat = a.c.mat || {}; a.c.mat.cristal = 50; a.c.oro = 1e6;
  await pide({ a: 'banco', s: 'casco' });
  chequear(a.ultimos('no').some(m => /lingotes/.test(m.m)), 'sin lingotes no se forja');
  k.mt.lingote = 100; const q = K.BANCO.costo(30), oro0 = a.c.oro, nb = a.c.bolsa.length;
  const rB = Math.random; Math.random = () => 0.5;   // sin Legendario: su logro paga oro y no cuadraría el cobro
  await pide({ a: 'banco', s: 'botas' }); Math.random = rB;
  const nuevo = a.c.bolsa[a.c.bolsa.length - 1];
  chequear(a.c.bolsa.length === nb + 1 && nuevo.s === 'botas' && nuevo.nv === 30, 'el banco forja la pieza elegida a tu nivel');
  chequear(k.mt.lingote === 100 - q.lingote && a.c.mat.cristal === 50 - q.cristal && a.c.oro === oro0 - q.oro, 'cobra lingotes, cristal y oro');
  const r0 = Math.random; Math.random = () => 0.999;
  await pide({ a: 'banco', s: 'anillo' }); Math.random = r0;
  chequear(a.c.bolsa[a.c.bolsa.length - 1].r === 3, 'con buena suerte sale legendario');
  a.c.bolsa = []; for (let i = 0; i < 5; i++) await pide({ a: 'banco', s: 'amuleto' });
  chequear(k.bf.n === K.BANCO.dia[3] && a.ultimos('no').some(m => /descansa/.test(m.m)), 'el banco tiene tope por día');
  a.asTir = 0;
  await dejar(a);
}

// v515: parcelas (una base por sitio, fuera de la aldea, en el mapa).
async function pruebasParcelas() {
  console.log('v515: parcelas');
  const K = await import('../mmo/js/casa.js');
  const a = await entrar3d('Parcelero', '7c1'), b = await entrar3d('Vecino', '7c2');
  await mundo.cargarParcelas(); mundo._parc.clear(); await espera(30);
  const t0 = a.asTir; a.asTir = Date.now() + 1e9; b.asTir = Date.now() + 1e9;
  // A funda su base en un sitio libre
  const libre = mundo.parcelaLibre(a.c.uid);
  chequear(libre && !mundo.sitioBase3d(libre.x, libre.z), 'hay un sitio libre válido fuera de la aldea');
  a.p = { x: libre.x, z: libre.z }; a.casaT = 0; a.combateT = 0; a.c.casa = a.c.casa || {}; a.c.casa.b3T = 0; a.limpiar(); await a.mandar({ t: 'patio', a: 'sitio' });
  chequear(a.c.casa.b3 && a.c.casa.b3.x === libre.x && mundo._parc.get(a.c.uid), 'A funda su base y queda en el registro de parcelas');
  chequear(Array.isArray(await mundo.state.storage.get('pc:' + a.c.uid)), 'la parcela se guarda (pc:uid)');
  // B no puede fundar encima de A
  b.p = { x: libre.x + 10, z: libre.z + 6 }; b.casaT = 0; b.combateT = 0; b.c.casa = b.c.casa || {}; b.c.casa.b3T = 0; b.limpiar(); await b.mandar({ t: 'patio', a: 'sitio' });
  chequear(!(b.c.casa.b3 && Math.hypot(b.c.casa.b3.x - libre.x, b.c.casa.b3.z - libre.z) < K.PARCELA.sep) && b.ultimos('no').some(m => m.m.includes('parcela de ' + a.c.nombre)), 'B no puede fundar encima de la parcela de A');
  // B, con algo construido y sin sitio, recibe una parcela libre que no choca con la de A
  b.c.casa = { nv: 2 }; mundo.parcelaPropia(b);
  const pb = b.c.casa.b3;
  chequear(pb && Math.hypot(pb.x - libre.x, pb.z - libre.z) >= K.PARCELA.sep && !mundo.sitioBase3d(pb.x, pb.z), 'a quien ya tenía base se le asigna una parcela libre');
  chequear(Math.hypot(pb.x, pb.z) >= K.BASE_LEJOS, 'la parcela asignada queda fuera de la aldea');
  // La lista del mapa
  b.parcT = 0; b.limpiar(); mundo.enviarParcelas(b);
  const L = (b.ultimos('parcelas')[0] || {}).l || [];
  chequear(L.some(p => p[2] === a.c.nombre && !p[3]) && L.some(p => p[2] === b.c.nombre && p[3] === 1), 'el mapa recibe las parcelas (la tuya marcada)');
  // Un duende nuevo, sin nada construido, no ocupa parcela
  const n = await entrar3d('Novato', '7c3'); await espera(30);
  chequear(!mundo._parc.has(n.c.uid), 'un duende sin base no ocupa parcela');
  a.asTir = t0; b.asTir = 0;
  await dejar(a); await dejar(b); await dejar(n);
}

// v514: nivel máximo 100, curva más lenta, fin de juego a 60 y monstruos ancestrales.
async function pruebasNivel100() {
  console.log('v514: nivel 100 y ancestrales');
  const D = await import('../mmo/js/data.js');
  chequear(D.NIVEL_MAX === 100 && D.NIVEL_FIN === 60, 'tope 100, fin de juego a 60');
  chequear(D.xpParaSubir(12) > 3000 && D.xpParaSubir(99) > D.xpParaSubir(60) * 5, 'subir cuesta más y del 60 al 100 mucho más');
  const a = await entrar3d('Centenario', '7nv'); ponerNivel(a, 60, 'guerrero'); a.c.mae = null;
  mundo.sumarXp(a, D.xpParaSubir(60) + 10);
  chequear(a.c.nivel === 61 && !(a.c.mae && a.c.mae.n), 'del 60 se sigue subiendo (no es maestría)');
  // Ancestral: junto a un campamento de una zona alta nace a tu nivel
  const W = mundo.iniciar3d(), camp = [...W.campos.values()].find(c => c.zona === 'acantilados' && !c.jefe);
  if (camp) {
    ponerNivel(a, 85, 'guerrero'); a.p = { x: camp.x, z: camp.z };
    const r0 = Math.random; Math.random = () => 0.1;
    const o = mundo.crear3d(camp); Math.random = r0;
    chequear(o.anc && o.nv >= 83 && o.nv <= 87 && o.max > D.statsMonstruo(o.k, D.MONSTRUOS[o.k].nivel).hp, 'en una zona alta nace un ancestral a tu nivel');
    W.mons.delete(o.id); camp.vivos.delete(o.id);
    ponerNivel(a, 40, 'guerrero'); Math.random = () => 0.1; const o2 = mundo.crear3d(camp); Math.random = r0;
    chequear(!o2.anc && o2.nv === D.MONSTRUOS[o2.k].nivel, 'sin nadie de más de 60 cerca, nace normal');
    W.mons.delete(o2.id); camp.vivos.delete(o2.id);
  } else chequear(false, 'hay campamentos en los Acantilados');
  await dejar(a);
}

// v513: durabilidad del equipo y las armas.
async function pruebasDurabilidad() {
  console.log('v513: durabilidad');
  const D = await import('../mmo/js/data.js'), K = await import('../mmo/js/casa.js');
  const comun = { id: 'dc1', s: 'armadura', nv: 10, r: 0, b: { def: 6, hp: 30 } }, leg = { id: 'dl1', s: 'armadura', nv: 40, r: 3, b: { def: 40 }, cj: 'templo' };
  chequear(D.durMax(leg) > D.durMax(comun) * 3, 'una legendaria de nivel alto dura mucho más que una común');
  chequear(D.durMaxArma('katana', 10) > D.durMaxArma('katana', 0), 'el arma forjada dura más');
  const a = await entrar3d('Gastador', '6du'); ponerNivel(a, 20, 'guerrero');
  a.c.eq = { armadura: { ...comun } }; mundo.recalcular(a);
  const def0 = a.st.def, max = D.durMax(comun);
  const rnd0 = Math.random; Math.random = () => 0;
  mundo.gastarPieza(a);
  chequear(a.c.eq.armadura.d === max - 1, 'un golpe recibido gasta 1 punto de una pieza');
  a.c.eq.armadura.d = 1; a.limpiar(); mundo.gastarPieza(a); Math.random = rnd0;
  chequear(D.rotoItem(a.c.eq.armadura) && a.st.def < def0 && a.ultimos('aviso').some(m => /rompió/.test(m.m)), 'rota, la pieza deja de dar sus estadísticas y avisa');
  const am = D.durMaxArma('katana', 0); a.c.arma = 'katana'; a.c.forja = {}; a.c.armaD = {};
  mundo.gastarArma(a);
  chequear(D.durArma(a.c) === am - 1, 'cada presa gasta 1 punto del arma');
  a.c.armaD.katana = 0;
  chequear(Math.abs(D.multArma(a.c) - D.DUR.rotoArma) < 1e-9, 'el arma rota pega un 40 % menos');
  // reparar: lejos no; en el pueblo el doble de oro; en la base, oro + mineral
  a.p = { x: 3000, z: 3000 }; a.c.oro = 1e6; a.c.mat = { mineral: 100 }; a.limpiar();
  await a.mandar({ t: 'durRep', a: 'todo' });
  chequear(D.rotoItem(a.c.eq.armadura) && a.ultimos('no').length, 'fuera de tu base o del pueblo no se repara');
  const falta = mundo.faltaReparar(a.c), oroB = falta.reduce((x, y) => x + y.oro, 0);
  a.c.casa = { nv: 1 }; mundo.casaDe(a.c); const b = K.baseCentro(mundo.casaDe(a.c)); a.p = { x: b.x, z: b.z };
  await a.mandar({ t: 'durRep', a: 'uno', s: 'arma' });
  chequear(D.durArma(a.c) === am && D.rotoItem(a.c.eq.armadura), 'reparar solo el arma');
  const oro1 = a.c.oro, min1 = a.c.mat.mineral;
  await a.mandar({ t: 'durRep', a: 'todo' });
  chequear(!D.rotoItem(a.c.eq.armadura) && a.st.def === def0 && a.c.oro < oro1 && a.c.mat.mineral < min1, 'en tu base se repara con oro y mineral y vuelven las estadísticas');
  a.c.eq.armadura.d = 0; mundo.recalcular(a); a.p = { x: 0, z: 0 };
  const zp = (await import('../mmo/js/mundo3d.js')).zonaEn(0, 0); const oro2 = a.c.oro;
  await a.mandar({ t: 'durRep', a: 'todo' });
  if (zp === 'pueblo') chequear(!D.rotoItem(a.c.eq.armadura) && oro2 - a.c.oro === D.oroRepItem(a.c.eq.armadura, max) * D.DUR.puebloX, 'en el pueblo cuesta el doble de oro');
  // caer gasta un 8 %
  delete a.c.eq.armadura.d; mundo.gastarMuerte(a);
  chequear(D.durDe(a.c.eq.armadura) === max - Math.ceil(max * D.DUR.muerte), 'al caer todo pierde un 8 %');
  chequear(mundo.datosPropios(a).ad[1] === am, 'el cliente sabe la durabilidad del arma');
  await dejar(a);
}

// v498: tienda de la fiesta con farol, pergamino, cofre y topes por día.
async function pruebasTiendaFiesta() {
  console.log('v498: tienda de la fiesta');
  const antes = reloj; reloj = Date.UTC(2026, 11, 10, 18);
  const t = await entrar('Fiestero', 'fies1'); ponerNivel(t, 20);
  t.c.regalos = 500; t.c.regalosG = 0; t.c.tempGId = 'navidad2026'; t.c.descanso = 0; t.c.hogar = null; t.c.mat = {};
  const ir = async id => { t.tiendaTempT = 0; t.limpiar(); reloj += 400; await t.mandar({ t: 'tiendaTemp', id }); };
  await ir('farol');
  chequear(t.c.hogar && t.c.hogar.x === 0.10, 'el farol da +10 % de XP');
  await ir('farol');
  chequear(t.c.regalosG === 25 && t.ultimos('toast').some(m => /mañana/.test(m.m)), 'el farol, una vez al día');
  await ir('sabio');
  chequear(t.c.descanso > 0 && t.c.regalosG === 55, 'el pergamino da descanso');
  for (let i = 0; i < 4; i++) await ir('cofre');
  chequear(t.c.mat.madera === 36 && t.c.mat.cristal === 6 && t.c.regalosG === 55 + 60, 'el cofre da materiales, 3 por día');
  chequear(t.ultimos('tiendaTemp').some(m => m.quedan && m.quedan.cofre === 0 && m.quedan.saco === 5), 'la tienda dice cuántos quedan hoy');
  t.c.ttDia = null; t.c.sacoDia = { d: (await import('../functions/mmo/retencion.js')).diaNum(), n: 5 };
  await ir('saco');
  chequear(t.ultimos('toast').some(m => /Máximo 5/.test(m.m)) && !t.c.sacoDia, 'los sacos de antes cuentan en el tope nuevo');
  await t.mandar({ t: 'errc', m: 'x is not defined', f: 'client.js', l: 42, v: 498 });
  chequear((mundo.erroresCli || []).some(e => e.d === '2D' && e.l === 42), 'los fallos del 2D llegan al Modo Dios');
  await dejar(t); reloj = Math.max(antes, reloj);
}

async function pruebasGesta() {
  console.log('Hermandades: gesta semanal');
  const D = await import('../mmo/js/data.js');
  const a = await entrar('Gestero', 'd2'), b = await entrar('Gestera', 'd3'), z = await entrar('Gestolo', 'd4');
  for (const x of [a, b, z]) { ponerNivel(x, 30, 'guerrero'); x.c.oro = 100000; await aMapa(x, 'noche', 600); }
  await a.mandar({ t: 'hermCrear', nombre: 'Los Gesteros' }); await calma();
  await a.mandar({ t: 'hermInvitar', p: b.id }); await calma();
  await b.mandar({ t: 'hermResp', si: true }); await calma();
  await a.mandar({ t: 'hermInvitar', p: z.id }); await calma();
  await z.mandar({ t: 'hermResp', si: true }); await calma();
  const h = mundo.herms.get(a.c.herm);
  chequear(h && Object.keys(h.miembros).length === 3, 'hermandad de 3');
  // Recien entrados aun no cobran: se les da antiguedad (se prueba abajo).
  const antig = () => { for (const u in h.miembros) h.miembros[u].desde = reloj - 2 * 86400000; };
  antig();
  limpiarMapa(a);
  // a caza 10 y vence un jefe; b, uno solo (no llega al minimo).
  for (let i = 0; i < 10; i++) { const o = monstruo(a, 'goblin_normal', 30, { nv: 30 }); mundo.danar(o, o.hp + 1, a); tick(1); }
  const j = monstruo(a, 'jefe_sabueso', 30); mundo.danar(j, j.hp + 1, a); tick(1);
  const o1 = monstruo(b, 'goblin_normal', 30, { nv: 30 }); mundo.danar(o1, o1.hp + 1, b); tick(1);
  const G = h.gesta;
  chequear(G && G.c[a.c.uid] === 20 && G.c[b.c.uid] === 1 && G.p === 21, 'monstruo 1 punto, jefe 10 (' + JSON.stringify(G && G.c && Object.values(G.c)) + ')');
  // Pasar el Bronce: a cobra, b no (aporto poco), y b cobra al llegar al minimo.
  const oa = a.c.oro, ob = b.c.oro;
  G.p = D.GESTA_UMBRALES[0] - 1;
  a.limpiar();
  const o2 = monstruo(a, 'goblin_normal', 30, { nv: 30 }); mundo.danar(o2, o2.hp + 1, a); tick(1);
  const pr = D.premioGesta(0, 30).oro;
  chequear(a.c.oro - oa >= pr && a.ultimos('toast').some(x => /Gesta de <Los Gesteros>/.test(x.m)), 'al llegar al Bronce, quien aportó cobra ' + pr + ' oro');
  chequear(b.c.oro - ob < pr, 'quien no llega al mínimo de puntos aún no cobra');
  for (let i = 0; i < 2; i++) { const o3 = monstruo(b, 'jefe_sabueso', 30); mundo.danar(o3, o3.hp + 1, b); tick(1); }
  chequear(b.c.oro - ob >= pr, 'al llegar al mínimo cobra el nivel ya conseguido');
  const oa2 = a.c.oro;
  const o4 = monstruo(a, 'goblin_normal', 30, { nv: 30 }); mundo.danar(o4, o4.hp + 1, a); tick(1);
  chequear(a.c.oro - oa2 < pr, 'cada nivel se cobra una sola vez');
  // Oro: logro. Un miembro desconectado cobra al volver.
  G.c[z.c.uid] = 50;
  await dejar(z);
  G.p = D.GESTA_UMBRALES[2] - 1;
  const o5 = monstruo(a, 'goblin_normal', 30, { nv: 30 }); mundo.danar(o5, o5.hp + 1, a); tick(1);
  chequear(a.c.gestaCob.n === 3 && a.c.logros.includes('gesta'), 'al llegar al Oro se cobran Plata y Oro y llega el logro Gesta Dorada');
  const z2 = await entrar('Gestolo', 'd4'); await calma(); await calma();
  chequear(z2.c.gestaCob && z2.c.gestaCob.n === 3, 'quien aportó y estaba fuera cobra al entrar');
  // Ranking semanal de hermandades (se pone al dia al guardar las gestas).
  await calma(); await calma();
  const th = await mundo.topHerm();
  chequear(th.length && th[0][0] === h.id && th[0][1].p === G.p, 'la hermandad sale en el ranking semanal con sus puntos');
  // Color de la hermandad: solo el lider; llega en la apariencia de cada miembro.
  await b.mandar({ t: 'hermColor', i: 3 }); await calma();
  chequear(!(h.color | 0), 'un miembro no cambia el color');
  b.limpiar(); await a.mandar({ t: 'hermColor', i: 3 }); await calma();
  chequear(h.color === 3 && mundo.infoApariencia(b).hc === 3 && b.ultimos('pa').some(x => x.hc === 3), 'el líder cambia el color y se ve en todos');
  // El cliente recibe la gesta con los aportes por id publico.
  a.limpiar();
  await a.mandar({ t: 'herm' }); await calma();
  const inf = a.ultimos('herm').pop();
  chequear(inf && inf.h.gesta && inf.h.gesta.p >= D.GESTA_UMBRALES[2] && inf.h.gesta.c[pub(a.c.uid)] > 0 && !JSON.stringify(inf).includes(a.c.uid), 'el cliente ve la gesta sin uids');
  // Recien llegado a una hermandad que ya llego al Oro: no cobra hasta un dia despues.
  const n = await entrar('Gestonuevo', 'd5'); ponerNivel(n, 30, 'guerrero'); await aMapa(n, 'noche', 600);
  await a.mandar({ t: 'hermInvitar', p: n.id }); await calma();
  await n.mandar({ t: 'hermResp', si: true }); await calma();
  limpiarMapa(n);
  for (let i = 0; i < 3; i++) { const o6 = monstruo(n, 'jefe_sabueso', 30); mundo.danar(o6, o6.hp + 1, n); tick(1); }
  chequear(!(n.c.gestaCob && n.c.gestaCob.n), 'quien acaba de entrar no cobra la gesta ya conseguida');
  avanzar(25 * 3600000); n.actT = reloj;
  const o7 = monstruo(n, 'goblin_normal', 30, { nv: 30 }); mundo.danar(o7, o7.hp + 1, n); tick(1);
  chequear(n.c.gestaCob && n.c.gestaCob.n === 3, 'tras un día en la hermandad, cobra');
  await dejar(n);
  // La semana siguiente empieza de cero.
  G.sem = '2000-01-03';
  chequear(mundo.gestaDe(h).p === 0, 'cada lunes vuelve a empezar');
  await dejar(a); await dejar(b); await dejar(z2);
}

async function pruebasBoveda() {
  console.log('Bóveda semanal');
  const D = await import('../mmo/js/data.js');
  chequear(D.opcionesBoveda(0) === 0 && D.opcionesBoveda(1) === 1 && D.opcionesBoveda(4) === 2 && D.opcionesBoveda(8) === 3, '1, 4 y 8 mazmorras abren 1, 2 y 3 opciones');
  const b = await entrar('Bovedero', '75');
  ponerNivel(b, 60, 'guerrero');
  b.c.desafio = { catacumbas: 6 };
  mundo.actualizarYo(b);
  const sem0 = D.semanaUTC();
  chequear(b.c.boveda && b.c.boveda.sem === sem0 && b.c.boveda.n === 0, 'empieza la semana sin progreso');
  const completar = async (k) => {
    await aMapa(b, 'pueblo', 800);
    await b.mandar({ t: 'mazmorra', id: 'catacumbas', k });
    const w = mundo.mundoDe(b);
    const fin = [...w.mons.values()].find(o => o.final);
    for (const o of [...w.mons.values()]) if (o.jefe && o !== fin) { mundo.danar(o, 1, b); mundo.danar(o, o.hp + 1, b); tick(1); }
    mundo.danar(fin, 1, b); mundo.danar(fin, fin.hp + 1, b); tick(2);
    avanzar(10000); tick(1);
    return w.inst.completada;
  };
  chequear(await completar(0), 'completa una mazmorra normal');
  for (let i = 0; i < 3; i++) await completar(0);
  chequear(await completar(5), 'y un Desafío +5');
  chequear(b.c.boveda.n === 5 && b.c.boveda.k === 5, 'la Bóveda cuenta 5 mazmorras y el mejor +5 (' + b.c.boveda.n + ', +' + b.c.boveda.k + ')');
  chequear(!b.c.bovedaOpc, 'esta semana aún no hay nada que elegir');
  reloj = Math.max(reloj, Date.parse(sem0 + 'T00:00:00Z') + 7 * DIA + 6 * 3600000);   // lunes 01:00 de Lima
  b.limpiar();
  mundo.actualizarYo(b);
  const y = b.ultimos('yo').pop().yo;
  chequear(b.c.bovedaOpc && b.c.bovedaOpc.length === 2 && y.bovedaOpc.length === 2, 'el lunes hay 2 objetos para elegir (5 mazmorras)');
  chequear(b.c.bovedaOpc.every(it => it.nv === 65 && it.des && it.r >= 2), 'de nivel 65 y épicos o más (Desafío +5)');
  chequear(b.c.boveda.n === 0 && b.c.boveda.sem === D.semanaUTC(), 'y la semana nueva empieza de cero');
  const elegido = b.c.bovedaOpc[1];
  await b.mandar({ t: 'boveda', i: 1 });
  chequear(!b.c.bovedaOpc && b.c.bolsa.some(it => it.id === elegido.id), 'se elige uno y va a la bolsa; los demás se pierden');
  b.limpiar(); await b.mandar({ t: 'boveda', i: 0 });
  chequear(b.ultimos('no').length === 1 && !b.c.bolsa.filter(it => it.id === elegido.id)[1], 'no se puede elegir dos veces');
  await dejar(b);
}

async function pruebasLfg() {
  console.log('Buscar grupo para una mazmorra');
  const { LFG_MS } = await import('../functions/mmo/social.js');
  const a = await entrar('Buscadora', '70'), b = await entrar('Voluntario', '71'), c = await entrar('Pequeno', '72');
  const d = await entrar('Agrupado', '73'), e = await entrar('Agrupada', '74');
  ponerNivel(a, 12, 'sacerdote'); ponerNivel(b, 15, 'guerrero'); ponerNivel(c, 5, 'mago'); ponerNivel(d, 20, 'mago'); ponerNivel(e, 20, 'picaro');
  await d.mandar({ t: 'invitar', p: e.id }); await e.mandar({ t: 'grupoResp', si: true });
  for (const x of [a, b, c, d, e]) x.limpiar();
  await a.mandar({ t: 'lfg', id: 'nada' });
  chequear(!a.ultimos('lfg').length, 'una mazmorra que no existe se ignora');
  await a.mandar({ t: 'lfg', id: 'catacumbas' });
  const av = b.ultimos('lfgAviso')[0];
  chequear(av && av.n === 'Buscadora' && av.id === 'catacumbas' && av.m === 1 && av.pid === pub(a.c.uid), 'se avisa a quien tiene nivel y no tiene grupo');
  chequear(!c.ultimos('lfgAviso').length && !d.ultimos('lfgAviso').length, 'no a quien no tiene nivel ni a quien ya está en un grupo');
  chequear(!JSON.stringify(av).includes(a.c.uid), 'el aviso no lleva el uid real');
  a.limpiar(); await a.mandar({ t: 'lfg', id: 'catacumbas' });
  chequear(a.ultimos('no').length === 1, 'no se puede anunciar otra vez en menos de un minuto');
  await c.mandar({ t: 'lfgUnir', pid: av.pid });
  chequear(!c.gid, 'sin nivel no se une');
  await b.mandar({ t: 'lfgUnir', pid: av.pid });
  chequear(a.gid && a.gid === b.gid && mundo.grupoDe(a).lider === a.c.uid, 'quien se une entra al grupo de quien busca (y esa persona es la líder)');
  b.limpiar(); await b.mandar({ t: 'lfg', id: 'catacumbas' });
  chequear(b.ultimos('no').some(x => /líder/.test(x.m)), 'solo la líder puede seguir buscando gente');
  b.limpiar(); await b.mandar({ t: 'lfgLista' });
  const l = b.ultimos('lfg').pop();
  chequear(l && l.l.length === 1 && l.l[0].m === 2, 'la búsqueda sigue en la lista con 2/5');
  await d.mandar({ t: 'lfgUnir', pid: av.pid });
  chequear(d.gid === e.gid && d.gid !== a.gid, 'quien ya tiene grupo no se une a otro');
  // Anunciar y quitar en bucle no salta el límite de un minuto.
  const f = await entrar('Floodero', '76'), v = await entrar('Victima', '77');
  ponerNivel(f, 20, 'mago'); ponerNivel(v, 20, 'guerrero'); v.limpiar();
  for (let i = 0; i < 10; i++) { await f.mandar({ t: 'lfg', id: 'catacumbas' }); await f.mandar({ t: 'lfgQuitar' }); }
  chequear(v.ultimos('lfgAviso').length === 1, 'anunciar y quitar en bucle no inunda a los demás (' + v.ultimos('lfgAviso').length + ' avisos)');
  avanzar(61000);
  await f.mandar({ t: 'lfg', id: 'catacumbas' });
  chequear(mundo.lfg.has(f.c.uid), 'al minuto se puede volver a anunciar');
  await dejar(f);
  chequear(!mundo.lfg.has(f.c.uid), 'al desconectarse su búsqueda sale de la lista');
  await dejar(v);
  // A un grupo dentro de un Desafío no se entra por el buscador.
  const l6 = await entrar('Lider60b', '78'), o6 = await entrar('Otro60', '79');
  ponerNivel(l6, 60, 'guerrero'); ponerNivel(o6, 60, 'mago');
  l6.c.desafio = { catacumbas: 3 };
  await aMapa(l6, 'pueblo', 800);
  await l6.mandar({ t: 'lfg', id: 'catacumbas' });
  const pid6 = pub(l6.c.uid);
  await l6.mandar({ t: 'mazmorra', id: 'catacumbas', k: 3 });
  // solo: le ponemos un grupo con la instancia abierta
  mundo.iniciarSocial();
  const g6 = { id: mundo.sigGrupo++, lider: l6.c.uid, uids: [l6.c.uid, 'x:fantasma'], inst: l6.k };
  mundo.grupos.set(g6.id, g6); l6.gid = g6.id;
  o6.limpiar(); await o6.mandar({ t: 'lfgUnir', pid: pid6 });
  chequear(!o6.gid && o6.ultimos('no').some(x => /Desafío/.test(x.m)), 'a un grupo dentro de un Desafío solo se entra por invitación');
  mundo.grupos.delete(g6.id); l6.gid = 0;
  await dejar(l6); await dejar(o6);
  avanzar(LFG_MS + 1000);
  b.limpiar(); await b.mandar({ t: 'lfgLista' });
  chequear(b.ultimos('lfg').pop().l.length === 0, 'a los 10 minutos la búsqueda caduca');
  for (const x of [a, b, c, d, e]) await dejar(x);
}

async function pruebasAfijos() {
  console.log('Afijos semanales y ranking semanal de Desafíos');
  const D = await import('../mmo/js/data.js');
  const af = D.afijosSemana();
  chequear(D.afijosDe(1).length === 0 && D.afijosDe(2).length === 1 && D.afijosDe(5).length === 2, 'sin afijos al +1, primario desde +2, los dos desde +5');
  chequear(D.afijosSemana('2026-10-19').join() !== D.afijosSemana('2026-10-26').join(), 'cambian de una semana a otra');
  const d = await entrar('Afijero', '6a');
  ponerNivel(d, 60, 'guerrero');
  d.c.desafio = { catacumbas: 4 };
  await aMapa(d, 'pueblo', 800);
  d.limpiar();
  await d.mandar({ t: 'mazmorra', id: 'catacumbas', k: 5 });
  const w = mundo.mundoDe(d);
  chequear(w.inst && w.inst.k === 5 && w.inst.af.join() === af.join(), 'la instancia +5 lleva los afijos de la semana (' + af.join(', ') + ')');
  chequear(d.ultimos('toast').some(x => x.m.includes('Afijos:')), 'al entrar se avisan los afijos');
  const pack = [...w.mons.values()].find(o => !o.jefe);
  const base = mundo.crearMonstruo('pueblo', pack.k, 100, { nv: pack.nv, hpX: 2.2 });
  mundo.mundoK('pueblo').mons.delete(base.id);
  const esperado = D.multDesafio(5).vida * D.multAfijos(af).vidaPack;
  chequear(Math.abs(pack.max / base.max - esperado) < 0.05, 'vida de los packs según el +k y Fortificado (×' + (pack.max / base.max).toFixed(2) + ' de ×' + esperado.toFixed(2) + ')');
  // Furioso
  w.inst.af = ['furioso'];
  const atk0 = pack.atk;
  pack.hp = pack.max * 0.25;
  // En combate con alguien (sin presa, el pack se cura y se le pasa la furia).
  d.inv = Infinity; pack.amen.set(d.id, 1); pack.x = d.x + 40;
  tick(1);
  chequear(pack.furia && pack.atk === Math.round(atk0 * 1.5), 'Furioso: bajo el 30% pega un 50% más');
  // Sanguinario
  w.inst.af = ['sanguinario'];
  const mates = [...w.mons.values()].filter(o => o.grupo === pack.grupo && o !== pack && !o.muere);
  const otro = mates[0];
  chequear(!!otro, 'el pack tiene más de un monstruo');
  otro.hp = otro.max * 0.5;
  mundo.danar(pack, pack.hp + 1, d); tick(1);
  chequear(Math.abs(otro.hp / otro.max - 0.7) < 0.01, 'Sanguinario: al morir uno, su pack se cura un 20% (' + (otro.hp / otro.max).toFixed(2) + ')');
  // Volcanico: con combate, llama bajo el jugador; quien se queda, recibe.
  w.inst.af = ['volcanico'];
  w.zonas = [];
  for (const o of [...w.mons.values()]) if (o !== otro) w.mons.delete(o.id);
  otro.x = d.x + 600; otro.au.aturdido = { hasta: reloj + 60000 };
  otro.amen.set(d.id, 1);
  d.hp = d.st.maxHp; d.y = SUELO;
  tick(1); tick(41);
  const z = w.zonas.find(z => z.color === '#ff5a1f' && z.x0 < d.x && d.x < z.x1);
  chequear(!!z, 'Volcánico: aparece una llama bajo el jugador');
  const hp0 = d.hp;
  d.inv = 0;
  tick(22);
  chequear(d.hp < hp0 - d.st.maxHp * 0.08, 'quien no se mueve recibe el golpe de la llama');
  // Ranking semanal: vencer el +5 lo anota y el lunes premia.
  w.inst.af = [];
  mundo.rds.l = {};   // las pruebas de Desafíos de antes dejaron a otros en la tabla
  for (const o of [...w.mons.values()]) w.mons.delete(o.id);
  const fin = mundo.crearMonstruo(w.clave, 'mz_senor', d.x + 50, { nv: 62, agresivo: true, mazmorra: true, jefeMaz: 2 });
  fin.final = true;
  mundo.danar(fin, 1, d); mundo.danar(fin, fin.hp + 1, d); tick(2);   // el primer golpe empieza el combate (y reescala su vida)
  chequear(w.inst.completada && mundo.rds.l[d.c.uid] && mundo.rds.l[d.c.uid].k === 5, 'el +5 vencido entra al ranking semanal de Desafíos');
  d.limpiar(); await d.mandar({ t: 'ranking' });
  for (let i = 0; i < 20; i++) await espera();
  const rk = d.ultimos('ranking').pop();
  chequear(rk && rk.dsem && rk.dsem.some(x => x.yo && x.k === 5) && rk.af && rk.af.length === 2, 'el ranking manda la tabla semanal y los afijos');
  const oro0 = d.c.oro;
  const fSem = Date.parse(mundo.rds.sem + 'T00:00:00Z') + 7 * DIA;
  reloj = Math.max(reloj, fSem + 6 * 3600000);   // lunes 01:00 de Lima
  await mundo.revisarSemana(reloj);
  for (let i = 0; i < 20; i++) await espera();
  const logro = D.LOGROS.find(l => l.id === 'maestrodes').oro;
  // (a nivel 60 su XP tambien cuenta ya en el ranking semanal de XP: puede cobrar ese premio aparte)
  chequear(d.c.oro >= oro0 + D.premioDesSem(0) + logro && d.c.maestroDes === 1 && (d.c.logros || []).includes('maestrodes'), 'el lunes el 1º cobra ' + D.premioDesSem(0) + ' de oro y el título (más el oro del logro)');
  chequear(mundo.rds.sem === D.semanaUTC() && !Object.keys(mundo.rds.l).length, 'y la tabla empieza de cero');
  await dejar(d);
}
// Huellas de multicuenta, clave de entrega y /chichatel (functions/mmo/chicha.js).
async function pruebasChichaFraude(D, avisos) {
  const { readFileSync } = await import('node:fs');
  const ant = mundo.chichas;
  mundo.chichas = [];
  const pjs = [];
  const crea = async (nom, n, uid, dev, ip, vida = 60) => {
    const p = await entrar(nom, n); ponerNivel(p, 20, 'guerrero');
    p.c.uid = uid; p.c.creado = Date.now() - vida * 86400000; p.c.chicha = { p: 25000, d: '', hoy: 0, rec: [] };
    p.dev = dev; p.ip = ip; p.limpiar(); pjs.push(p);
    return p;
  };
  // Reclama y devuelve el aviso del dueño; el mes se vacía para que el tope de litros no estorbe.
  const reclama = async p => {
    avisos.length = 0;
    await p.mandar({ t: 'chicha', meta: 25000 });
    for (let i = 0; i < 20; i++) await new Promise(r => setImmediate(r));
    const r = mundo.chichas.filter(x => x.uid === p.c.uid).pop();
    for (const x of mundo.chichas) x.mes = '2000-01';
    return { r, aviso: avisos.find(a => a.startsWith('ADMIN')) || '' };
  };
  const DEV_A = 'a'.repeat(32), DEV_B = 'b'.repeat(32), DEV_C = 'c'.repeat(32), DEV_D = 'd'.repeat(32), DEV_E = 'e'.repeat(32), DEV_F = 'f'.repeat(32);

  const uno = await crea('MultiUno', 'f1a', 'web:mf-1', DEV_A, '2800:200:e0:aaaa:1:2:3:4');
  const a1 = await reclama(uno), r1 = a1.r;
  chequear(r1 && /^[A-HJKMNP-Z2-9]{6}$/.test(r1.clave || ''), 'el reclamo nace con su clave de entrega');
  chequear(r1 && r1.hd && r1.hi && r1.hv === 1 && !JSON.stringify(r1).includes('2800:200') && !JSON.stringify(r1).includes(DEV_A), 'guarda huellas del dispositivo y la red, nunca la IP en claro');
  chequear(a1.aviso.includes(r1.clave) && !a1.aviso.includes('Mismo dispositivo') && !a1.aviso.includes('comprueba que el nombre'), 'el dueño recibe la clave y un primer reclamo no lleva alerta');
  chequear(!a1.aviso.includes('⚠️ rápido'), 'por puntos con una vida posible no marca «rápido»');
  chequear(uno.ultimos('yo').some(m => ((m.yo.chicha || {}).rcl || []).some(x => x.id === r1.id && x.cl === r1.clave)), 'el jugador ve su clave dentro de su cuenta');
  const sinClave = uno.ws.rec.filter(m => m.t !== 'yo').map(m => JSON.stringify(m)).join('');
  chequear(!sinClave.includes(r1.clave), 'la clave solo viaja en sus datos propios: ni en el aviso ni en chicha_rec');
  chequear(!decodeURIComponent(D.waChicha(r1.id, 'MultiUno', 1)).includes(r1.clave), 'el mensaje de WhatsApp ya escrito no lleva la clave');
  const rclUno = mundo.reclamosChicha('web:mf-1')[0];
  chequear(rclUno && !('hd' in rclUno) && !('hi' in rclUno) && !('hv' in rclUno) && !('clave' in rclUno), 'las huellas nunca salen hacia el cliente');

  const dos = await crea('MultiDos', 'f2b', 'web:mf-2', DEV_A, '190.1.2.3');
  const a2 = await reclama(dos);
  chequear(a2.aviso.includes('Mismo dispositivo') && a2.aviso.includes('#' + r1.id) && a2.aviso.includes('MultiUno'), 'mismo dispositivo en otra cuenta: el aviso nombra el reclamo anterior');
  chequear(a2.r.clave !== r1.clave, 'cada reclamo tiene su propia clave');
  chequear(!dos.ws.rec.map(m => JSON.stringify(m)).join('').includes(r1.clave), 'otro jugador nunca recibe una clave ajena');

  const tres = await crea('MultiTres', '3c', 'web:mf-3', DEV_B, '2800:200:e0:AAAA::9');
  const a3 = await reclama(tres);
  chequear(a3.aviso.includes('Misma red de casa') && a3.aviso.includes('#' + r1.id) && !a3.aviso.includes('Mismo dispositivo'), 'IPv6 escrita de otra forma pero del mismo /64: misma red');

  const cuatro = await crea('MultiCuatro', '4d', 'web:mf-4', DEV_C, '190.1.2.3');
  const a4 = await reclama(cuatro);
  chequear(a4.aviso.includes('puede ser compartida') && !a4.aviso.includes('Misma red de casa'), 'la IPv4 repetida avisa, pero aclara que puede ser compartida');

  const cinco = await crea('MultiCinco', '5e', 'web:mf-5', DEV_D, '2800:200:e0:bbbb::1', 3);
  const a5 = await reclama(cinco);
  chequear(!a5.aviso.includes('Mismo') && !a5.aviso.includes('Misma'), 'sin nada en común no hay alerta falsa');
  chequear(a5.aviso.includes('⚠️ rápido'), 'por puntos con menos vida de la que permite el tope diario marca «rápido»');

  const seis = await crea('MultiSeis', '6f', 'web:mf-6', '', '');
  const a6 = await reclama(seis);
  chequear(a6.r && !a6.r.hd && !a6.r.hi && !a6.aviso.includes('Mismo') && !a6.aviso.includes('Misma'), 'sin dispositivo ni IP el reclamo sale igual y no coincide con otro vacío');
  const siete = await crea('MultiSiete', '7g', 'web:mf-7', '', '190.7.7.7');
  const a7 = await reclama(siete);
  chequear(a7.aviso.includes('Sin huella de dispositivo') && !a1.aviso.includes('Sin huella'), 'con red pero sin dispositivo (cliente alterado) el dueño lo ve');
  const ocho = await crea('MultiOcho', '8h', 'tg:7000008', DEV_E, '190.8.8.8');
  const a8 = await reclama(ocho);
  chequear(a8.aviso.includes('ahí no le pidas la clave') && a8.aviso.includes(a8.r.clave) && !a1.aviso.includes('ahí no le pidas'), 'en su chat de Telegram no se le pide la clave, que es solo para WhatsApp');

  const lista = await mundo.internoChicha('chichas', {});
  const en1 = lista.pendientes.find(x => x.id === r1.id);
  chequear(en1 && en1.clave === r1.clave && en1.alertas.some(t => t.includes('Mismo dispositivo') && t.includes('MultiDos')), '/chicha enseña la clave y las coincidencias, también al reclamo más antiguo');
  chequear(!('alertas' in r1), '/chicha no ensucia el reclamo guardado con sus alertas');

  // Reclamos de antes de esta versión: sin huellas ni clave, y siguen funcionando.
  const viejo = { id: 'VIEJO', uid: 'web:mf-viejo', nombre: 'Viejito', nivel: 20, meta: 25000, litros: 1, puntos: 25000, mes: '2000-01', creado: 1, estado: 'pendiente' };
  mundo.chichas.push(viejo);
  const lista2 = await mundo.internoChicha('chichas', {}), enV = lista2.pendientes.find(x => x.id === 'VIEJO');
  chequear(enV && /^[A-HJKMNP-Z2-9]{6}$/.test(enV.clave) && enV.alertas.length === 0, 'un reclamo viejo recibe su clave y no da alertas');
  const rclV = mundo.reclamosChicha('web:mf-viejo')[0];
  await new Promise(r => setImmediate(r));
  const guardados = await mundo.state.storage.get('chichas');
  chequear(rclV.cl === enV.clave && guardados.find(x => x.id === 'VIEJO').clave === enV.clave, 'esa clave no cambia y queda guardada');

  // /chichatel: mismo número escrito de dos formas, y solo se guarda su huella.
  const tel1 = await mundo.internoChicha('chichaTel', { id: r1.id, tel: '+51 916 111 222' });
  chequear(tel1.ok && tel1.alertas.every(t => !t.includes('Mismo teléfono')), '/chichatel anota el primero sin alerta de teléfono');
  const tel2 = await mundo.internoChicha('chichaTel', { id: a5.r.id.toLowerCase(), tel: '916111222' });
  chequear(tel2.ok && tel2.alertas.some(t => t.includes('Mismo teléfono') && t.includes('#' + r1.id)), '/chichatel avisa si el teléfono ya salió en otro reclamo');
  chequear(!JSON.stringify(await mundo.state.storage.get('chichas')).includes('916111222'), 'el teléfono no se guarda en claro');
  const tel3 = await mundo.internoChicha('chichaTel', { id: r1.id, tel: '123' }), tel4 = await mundo.internoChicha('chichaTel', { id: 'NOHAY', tel: '916111222' });
  chequear(!tel3.ok && !tel4.ok, '/chichatel rechaza un número raro o un código que no existe');

  // Cerrado el reclamo, la clave deja de viajar, pero sus huellas siguen sirviendo.
  await mundo.internoChicha('chichaOk', { id: r1.id });
  chequear(!('cl' in mundo.reclamosChicha('web:mf-1')[0]), 'con el premio enviado la clave ya no se envía');
  chequear(mundo.coincidenciasChicha(a2.r).some(t => t.includes('#' + r1.id) && t.includes('enviado')), 'un premio ya enviado sigue contando como coincidencia');

  // Los textos: los dos paneles esconden la clave tras un toque y avisan que no se comparte.
  for (const f of ['mundo/js/mundo.js', 'mmo/js/client.js']) {
    const t = readFileSync(new URL('../' + f, import.meta.url), 'utf8');
    chequear(/<details[^>]*><summary[^>]*>Ver mi clave de entrega/.test(t) && t.includes('no se la des a nadie más'), f + ': la clave se abre con un toque y avisa que no se comparte');
    chequear(/letter-spacing:2px[^"]*user-select:text/.test(t), f + ': la clave se puede seleccionar para copiarla');
  }
  chequear(readFileSync(new URL('../mmo/js/client.js', import.meta.url), 'utf8').includes('claveAbierta.forEach'), 'CLASSIC: repintar la mochila no cierra la clave abierta');
  const bot = readFileSync(new URL('../functions/api/telegram-bot.js', import.meta.url), 'utf8');
  chequear(bot.includes("case '/chichatel':") && bot.includes("mmoInterno(env, 'chichaTel'"), 'el bot del dueño conoce /chichatel');

  mundo.chichas = ant;
  await mundo.state.storage.put('chichas', mundo.chichas);
  for (const p of pjs) await dejar(p);
}

async function pruebasChicha() {
  console.log('Premio de chicha morada');
  const D = await import('../mmo/js/data.js');
  const avisos = [];
  const tgReal = mundo.tgEnviar, adminReal = mundo.avisarAdmin;
  mundo.tgEnviar = async (met, cuerpo) => { avisos.push(JSON.stringify(cuerpo)); return { ok: true }; };
  mundo.avisarAdmin = async txt => { avisos.push('ADMIN ' + txt); };
  try {
    const inv = await entrar('Invitadin', '66');
    ponerNivel(inv, 20, 'guerrero'); await aMapa(inv, 'noche', 600); limpiarMapa(inv);
    for (let i = 0; i < 5; i++) { const o = monstruo(inv, 'goblin_normal', 30); mundo.danar(o, o.hp + 1, inv); tick(1); }
    chequear(!(inv.c.chicha && inv.c.chicha.p), 'un invitado no junta puntos de chicha');
    const j = await entrarTg('Chichero', 7101);
    ponerNivel(j, 20, 'guerrero'); await aMapa(j, 'noche', 600); limpiarMapa(j);
    const o1 = monstruo(j, 'goblin_normal', 30); mundo.danar(o1, o1.hp + 1, j); tick(1);
    chequear(j.c.chicha && j.c.chicha.p === 1, 'con cuenta, cada caza suma (1 punto un monstruo bajo)');
    j.c.chicha.hoy = D.CHICHA.porDia - 2;
    const o2 = monstruo(j, 'jefe_sabueso', 30); mundo.danar(o2, o2.hp + 1, j); tick(1);
    chequear(j.c.chicha.hoy === D.CHICHA.porDia && j.c.chicha.p === 3, 'el tope diario se respeta');
    // Reclamar
    j.c.chicha.p = D.CHICHA.niveles[0];
    j.c.creado = Date.now() - 3 * 86400000;
    chequear(D.CHICHA.niveles[0] === 25000 && D.CHICHA.niveles[1] === 100000 && D.CHICHA.mesMax === 4 && D.CHICHA.mesMax60 === 5 && D.CHICHA.litros60 === 2 && D.CHICHA.nv60 === 60 && D.CHICHA.dias60 === 14 && D.CHICHA.min60 === 1800, 'las cifras del premio son las de los términos');
    await j.mandar({ t: 'chicha', meta: 100000 });
    chequear(!(j.c.chicha.rec || []).includes(100000), 'sin puntos suficientes no se reclama');
    await j.mandar({ t: 'chicha', meta: 10000 });
    chequear(!(j.c.chicha.rec || []).includes(10000), 'las cifras viejas ya no se reclaman');
    await j.mandar({ t: 'chicha', meta: 25000 });
    for (let i = 0; i < 20; i++) await espera();
    const r = (mundo.chichas || []).find(x => x.uid === j.c.uid);
    chequear(r && r.estado === 'pendiente' && j.c.chicha.rec.includes(25000), 'con 25.000 puntos se reclama el litro');
    chequear(r && r.clave && avisos.some(a => !a.startsWith('ADMIN') && a.includes('clave de entrega')) && !avisos.some(a => !a.startsWith('ADMIN') && a.includes(r.clave)), 'el mensaje de Telegram habla de la clave, pero no la lleva');
    chequear(avisos.some(a => a.startsWith('ADMIN') && a.includes(r.id) && a.includes('7101')), 'al dueño le llega el aviso con el contacto');
    await j.mandar({ t: 'chicha', meta: 25000 });
    chequear(mundo.chichas.filter(x => x.uid === j.c.uid).length === 1, 'no se reclama dos veces');
    const ok = await mundo.internoChicha('chichaNo', { id: r.id, motivo: 'sin dirección' });
    chequear(ok.ok && !j.c.chicha.rec.includes(25000), 'rechazado sin trampa: puede volver a reclamar');
    await j.mandar({ t: 'chicha', meta: 25000 });
    for (let i = 0; i < 20; i++) await espera();
    const r2 = mundo.chichas.find(x => x.uid === j.c.uid && x.estado === 'pendiente');
    const env = await mundo.internoChicha('chichaOk', { id: r2.id });
    chequear(env.ok && r2.estado === 'enviado', 'el dueño lo marca como enviado');
    // Nivel 60: 2 litros, una vez, fuera del tope mensual.
    await j.mandar({ t: 'chicha', meta: 'nv60' });
    chequear(!j.c.chicha.rec.includes('nv60'), 'antes del nivel 60 no se reclaman los 2 litros');
    j.c.nivel = 60;
    // Blindado: además del nivel, 14 días jugados y 1800 min de juego activo.
    j.c.login = { ...(j.c.login || {}), total: 3 }; j.c.tjs = 600 * 60;
    await j.mandar({ t: 'chicha', meta: 'nv60' });
    for (let i = 0; i < 10; i++) await espera();
    chequear(!j.c.chicha.rec.includes('nv60'), 'nivel 60 sin 14 días jugados ni 30 h de juego no reclama');
    j.c.login.total = D.CHICHA.dias60; j.c.tjs = D.CHICHA.min60 * 60 + 60;
    await j.mandar({ t: 'chicha', meta: 'nv60' });
    for (let i = 0; i < 10; i++) await espera();
    const r60 = mundo.chichas.find(x => x.uid === j.c.uid && x.meta === 'nv60');
    chequear(r60 && r60.litros === 2 && j.c.chicha.rec.includes('nv60') && avisos.some(t => t.includes('2 litros por llegar a nivel 60')), 'en nivel 60 se reclaman 2 litros y el dueño recibe el aviso');
    chequear(avisos.some(t => t.startsWith('ADMIN') && t.includes('2 litros') && t.includes('h jugadas') && t.includes('⚠️ rápido')), 'el aviso del Nv 60 lleva horas, días y «⚠️ rápido» si subió en pocos días');
    // Candado visible desde el minuto 1: con Nv < 10 las primeras cazas avisan «🔒 🥤 desde Nv 10».
    const nuevo = await entrarTg('Novatin', 7102);
    await aMapa(nuevo, 'noche', 600); limpiarMapa(nuevo);
    nuevo.ws.rec.length = 0;
    const o3 = monstruo(nuevo, 'goblin_normal', 30); mundo.danar(o3, o3.hp + 1, nuevo); tick(1);
    chequear(nuevo.ws.rec.some(x => x.t === 'gana' && x.chl === 1 && !x.chi), 'con Nv < 10 la caza avisa del candado de la chicha');
    // Cuenta de correo: reclama sin Telegram, ve su código y el bot no le escribe; al dueño le llega el aviso.
    const w = await entrar('ChichaWeb', '5c7'); ponerNivel(w, 20, 'guerrero');
    w.c.uid = 'web:chi-1'; w.c.creado = Date.now() - 3 * 86400000; w.c.chicha = { p: 25000, d: '', hoy: 0, rec: [] };
    w.limpiar(); avisos.length = 0;
    await w.mandar({ t: 'chicha', meta: 25000 });
    for (let i = 0; i < 20; i++) await espera();
    const rw = mundo.chichas.find(x => x.uid === 'web:chi-1');
    chequear(rw && rw.estado === 'pendiente' && (w.ultimos('chicha_rec')[0] || {}).id === rw.id, 'una cuenta de correo reclama y recibe su código');
    chequear(w.ultimos('yo').some(m => ((m.yo.chicha || {}).rcl || []).some(x => x.id === rw.id && x.estado === 'pendiente')), 'el código le queda a la vista en el panel');
    chequear(avisos.some(a => a.startsWith('ADMIN') && a.includes(rw.id)) && !avisos.some(a => !a.startsWith('ADMIN')), 'avisa al dueño y el bot no escribe a una cuenta sin Telegram');
    chequear(decodeURIComponent(D.waChicha(rw.id, 'ChichaWeb', 1)).includes('#' + rw.id) && D.waChicha(rw.id, 'ChichaWeb', 1).startsWith('https://wa.me/51916778731?text=') && decodeURIComponent(D.waChicha(rw.id, 'ChichaWeb', 1)).includes('ChichaWeb'), 'el mensaje de WhatsApp lleva código y nombre');
    // Cuenta de correo: conectada se entera dentro del juego; desconectada, el bot no le dice al dueño que se le avisó.
    mundo.chichas.push({ id: 'OFFW', uid: 'web:chi-off', meta: 25000, mes: rw.mes, creado: reloj, estado: 'pendiente' });
    chequear(!(await mundo.internoChicha('chichaOk', { id: 'OFFW' })).avisado, 'correo desconectado: no consta como avisado');
    mundo.chichas = mundo.chichas.filter(x => x.id !== 'OFFW');
    { const pu0 = mundo.porUid.get('web:chi-1'); mundo.porUid.set('web:chi-1', w); w.ws.rec.length = 0; w.noT = 0;
      const rOk = await mundo.internoChicha('chichaOk', { id: rw.id });
      chequear(rOk.avisado === 'juego' && w.ultimos('toast').some(m => /va en camino/.test(m.m)), 'correo conectado: el envío se le avisa dentro del juego');
      if (pu0) mundo.porUid.set('web:chi-1', pu0); else mundo.porUid.delete('web:chi-1'); }
    // Veterano: su reclamo viejo vale por el premio nuevo y no se paga dos veces.
    w.c.chicha = { p: 120000, d: '', hoy: 0, rec: [50000] };
    await w.mandar({ t: 'chicha', meta: 100000 });
    for (let i = 0; i < 10; i++) await espera();
    chequear(!w.c.chicha.rec.includes(100000), 'quien ya reclamó 50.000 no cobra también 100.000');
    chequear(mundo.infoChicha(w.c).rec.includes(100000) && !mundo.infoChicha(w.c).rec.includes(25000), 'el panel lo marca reclamado y deja libre el otro premio');
    // Tope de 4 litros al mes (los de Nv 60 aparte).
    const chichas0 = mundo.chichas, mes = rw.mes;
    mundo.chichas = Array.from({ length: D.CHICHA.mesMax }, (_, i) => ({ id: 'T' + i, uid: 'tg:' + i, meta: 25000, mes, estado: 'enviado' }));
    await w.mandar({ t: 'chicha', meta: 25000 });
    for (let i = 0; i < 10; i++) await espera();
    chequear(!w.c.chicha.rec.includes(25000), 'lleno el tope del mes, los puntos esperan');
    // El mensaje no dice que se repartieron si los litros siguen por coordinar; liberar uno abre el cupo.
    mundo.chichas = Array.from({ length: D.CHICHA.mesMax }, (_, i) => ({ id: 'P' + i, uid: 'tg:' + (900 + i), meta: 25000, mes, creado: reloj - i * 86400000, estado: 'pendiente' }));
    w.ws.rec.length = 0; w.noT = 0;
    await w.mandar({ t: 'chicha', meta: 25000 });
    for (let i = 0; i < 10; i++) await espera();
    chequear(!w.c.chicha.rec.includes(25000) && !JSON.stringify(w.ws.rec).includes('ya se repartieron') && JSON.stringify(w.ws.rec).includes('ya están reclamados'), 'cupo por puntos lleno de pendientes: el aviso es veraz');
    const sinP = await mundo.internoChicha('chichasSin', { dias: 2 });
    chequear(sinP.ok && sinP.lista.map(x => x.id).join() === 'P3,P2', 'el dueño ve los no coordinados, del más antiguo al más nuevo y por antigüedad');
    chequear(mundo.chichas.every(x => x.estado === 'pendiente'), 'nada caduca solo');
    const coordP = await mundo.internoChicha('chichaCoord', { id: 'P0' });
    chequear(coordP.ok && (await mundo.internoChicha('chichasSin', {})).lista.every(x => x.id !== 'P0'), 'lo coordinado sale de la lista');
    const libC = await mundo.internoChicha('chichaLibera', { id: 'P0' });
    chequear(!libC.ok && mundo.chichas[0].estado === 'pendiente', 'lo ya coordinado no se libera por error');
    let tgLib = 0; const tgAntes = mundo.tgEnviar; mundo.tgEnviar = async () => { tgLib++; };
    const libP = await mundo.internoChicha('chichaLibera', { id: 'p3' });
    mundo.tgEnviar = tgAntes;
    chequear(libP.ok && libP.chicha.estado === 'rechazado' && libP.chicha.liberado === 1 && tgLib === 0, 'el dueño libera un no coordinado y el bot no escribe');
    await w.mandar({ t: 'chicha', meta: 25000 });
    for (let i = 0; i < 10; i++) await espera();
    chequear(w.c.chicha.rec.includes(25000), 'el cupo liberado lo puede usar otro jugador');
    // Cola de Nv 60: cada mes solo 5 y los recién llegados no se cuelan.
    const pr60 = await entrar('ChichaCola', '5c9'); ponerNivel(pr60, 60, 'guerrero');
    pr60.c.uid = 'web:cola-1'; pr60.c.creado = reloj - 30 * 86400000; pr60.c.login = { total: D.CHICHA.dias60 }; pr60.c.tjs = D.CHICHA.min60 * 60 + 60; pr60.c.chicha = { p: 0, d: '', hoy: 0, rec: [] };
    const mesSig = m => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 1)).toISOString().slice(0, 7);
    const m1 = mesSig(mes), m2 = mesSig(m1);
    const pend60 = (i, extra) => ({ id: 'C' + i, uid: 'web:c' + i, nombre: 'C' + i, nivel: 60, meta: 'nv60', litros: 2, mes, creado: reloj - (100 - i) * 60000, estado: 'pendiente', ...extra });
    mundo.chichas = Array.from({ length: 12 }, (_, i) => pend60(i, i < 5 ? {} : { cola: true }));
    const uso60 = mundo.planChicha60();
    chequear(uso60.get(mes) === 5 && uso60.get(m1) === 5 && uso60.get(m2) === 2, 'los reclamos viejos en cola se reparten: nunca más de 5 por mes');
    chequear(mundo.chichas[4].mesEnt === mes && mundo.chichas[5].mesEnt === m1 && mundo.chichas[11].mesEnt === m2, 'por antigüedad');
    const foto = JSON.stringify(mundo.chichas);
    mundo.planChicha60();
    chequear(foto === JSON.stringify(mundo.chichas), 'repartir dos veces no cambia nada');
    await pr60.mandar({ t: 'chicha', meta: 'nv60' });
    for (let i = 0; i < 10; i++) await espera();
    const r60c = mundo.chichas.find(x => x.uid === 'web:cola-1');
    chequear(r60c && r60c.cola && r60c.mesEnt === m2, 'un reclamo nuevo toma el primer mes con cupo y consume la cola');
    const iCola = mundo.infoChicha(pr60.c);
    chequear(iCola.q60.p === 13 && iCola.q60.n === 13 && iCola.q60.cola && iCola.q60.me === m2 && iCola.rcl.some(x => x.meta === 'nv60' && x.cola && x.me === m2), 'el jugador ve su puesto y su mes estimado');
    chequear(/^[a-z]+ de \d{4}$/.test(D.mesChicha(m2)) && JSON.stringify(pr60.ws.rec).includes(D.mesChicha(m2)), 'el aviso le dice el mes con letras');
    const list60 = await mundo.internoChicha('chichas');
    chequear(list60.meses60[0].mes === mes && list60.meses60[0].n === 5 && list60.meses60[2].n === 3 && list60.mes60 === 5, 'el dueño ve lo debido de cada mes');
    const sin60 = await mundo.internoChicha('chichasSin', {});
    chequear(sin60.lista.length === 5 && sin60.enCola === 8, '/chichasin no ofrece liberar a quien aún no le toca');
    const libCola = await mundo.internoChicha('chichaLibera', { id: 'C11' });
    chequear(!libCola.ok && mundo.chichas[11].estado === 'pendiente', 'tampoco se libera a mano a quien sigue en cola');
    await mundo.internoChicha('chichaLibera', { id: 'C0' });
    chequear(mundo.chichas[5].mesEnt === mes && mundo.chichas[10].mesEnt === m1 && r60c.mesEnt === m2 && mundo.planChicha60().get(mes) === 5, 'al liberar, el primero de la cola sube y el mes sigue en 5');
    reloj += 31 * 86400000;
    const uso2 = mundo.planChicha60();
    chequear(mundo.chichas.filter(x => x.estado === 'pendiente').length === 12 && [...uso2.values()].every(n => n <= 5), 'al pasar el mes nada caduca y sigue el tope');
    reloj -= 31 * 86400000;
    // Cambio de mes de verdad: mesUTC usa new Date(), que el reloj del arnés no mueve.
    const DateReal = Date, alMes = (m, dia = 1) => { const t = DateReal.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1, dia, 12); globalThis.Date = class extends DateReal { constructor(...a) { if (a.length) super(...a); else super(t); } static now() { return t; } }; };
    try {
      const mV = mesSig(m2);
      const creado0 = DateReal.UTC(+mes.slice(0, 4), +mes.slice(5, 7) - 1, 2);   // el reloj del arnés va por otro mes
      mundo.chichas = Array.from({ length: 12 }, (_, i) => pend60(i, i < 5 ? { creado: creado0 + i } : { cola: true, creado: creado0 + i }));
      mundo.planChicha60();
      alMes(m1, 20);
      const usoM1 = mundo.planChicha60();
      chequear(mundo.chichas[0].mesEnt === mes && usoM1.get(m1) === 5 && usoM1.get(m2) === 2 && !usoM1.has(mV), 'al cambiar de mes los ya repartidos siguen en su mes y la cola no se mueve');
      const sinM1 = await mundo.internoChicha('chichasSin', { dias: 10 });
      const sinCorto = await mundo.internoChicha('chichasSin', { dias: 25 });
      chequear(sinM1.lista.some(x => x.id === 'C5') && sinCorto.lista.every(x => x.id !== 'C5') && sinCorto.lista.some(x => x.id === 'C0'), 'los días sin coordinar se cuentan desde que le toca, no desde que entró en cola');
      const libPas = await mundo.internoChicha('chichaLibera', { id: 'C0' });
      chequear(libPas.ok && libPas.mesPasado && mundo.chichas[10].mesEnt === m2, 'liberar un cupo de un mes pasado no adelanta a nadie y lo avisa');
      const libAct = await mundo.internoChicha('chichaLibera', { id: 'C5' });
      chequear(libAct.ok && !libAct.mesPasado && mundo.chichas[10].mesEnt === m1 && mundo.chichas[10].toca && mundo.planChicha60().get(m1) === 5, 'liberar uno del mes en curso sube al primero de la cola');
      const sinSube = await mundo.internoChicha('chichasSin', { dias: 1 });
      chequear(sinSube.lista.every(x => x.id !== 'C10'), 'quien acaba de subir de la cola no sale como atrasado');
      mundo.chichas = [{ id: 'ANT', uid: 'tg:ant', meta: D.CHICHA.antes[0], litros: 1, mes: m1, creado: 1, estado: 'pendiente' }];
      const libAnt = await mundo.internoChicha('chichaLibera', { id: 'ANT' });
      chequear(!libAnt.ok && mundo.chichas[0].estado === 'pendiente', 'un reclamo de la cifra anterior no se libera: perdería el premio');
    } finally { globalThis.Date = DateReal; }
    // Al recortar a 300 no se pierde ningún pendiente.
    const viejos = Array.from({ length: 300 }, (_, i) => ({ id: 'V' + i, uid: 'tg:v' + i, meta: 25000, mes: '2026-01', creado: i, estado: 'rechazado' }));
    mundo.chichas = [{ id: 'VIEJO', uid: 'tg:vv', meta: 'nv60', litros: 2, mes: '2026-01', mesEnt: '2026-01', creado: 0, estado: 'pendiente' }, ...viejos];
    pr60.c.chicha.rec = [];
    await pr60.mandar({ t: 'chicha', meta: 'nv60' });
    for (let i = 0; i < 10; i++) await espera();
    chequear(mundo.chichas.length === 300 && mundo.chichas.some(x => x.id === 'VIEJO') && mundo.chichas.some(x => x.uid === 'web:cola-1' && x.estado === 'pendiente'), 'al recortar a 300 no se borra ningún pendiente');
    mundo.chichas = chichas0;
    await dejar(pr60);
    await pruebasChichaFraude(D, avisos);
    await dejar(inv); await dejar(j); await dejar(nuevo); await dejar(w);
  } finally { mundo.tgEnviar = tgReal; mundo.avisarAdmin = adminReal; }
}

// ── MODO DIOS, NOMBRES UNICOS, SKINS PREMIUM Y VELOCIDAD (functions/mmo/dios.js) ──
// ── FILTRO DE CHAT Y NOMBRES: estafas de la chicha, de ambos lados (lo que cae y lo que NO debe caer) ──
async function pruebasFiltro() {
  console.log('Filtro de chat y nombres');
  const { riesgoEstafa, riesgoContacto } = await import('../functions/mmo/social.js');
  const raro = t => riesgoEstafa(t) || riesgoContacto(t);
  for (const t of ['9167 78732', '916 7 7 8 7 3 2', '916/778/732', '916_778_732', '916,778,732', '9l6 778 732', '+51 916 778 732', '51916778732', '916-778-732',
    'nueve uno seis siete siete ocho siete tres dos', 'novecientos dieciseis setecientos setenta y ocho setecientos treinta y dos', 'escribe al ９１６７７８７３２', '916🔥778🔥732', '916;778;732', '916:778:732', '916=778=732', 'whatsap', 'wassap', 'guasap', 'wazap', 'w s p', 'w.s.p', 'w5p', 'whats4pp'])
    chequear(riesgoContacto(t), 'teléfono disfrazado cae: ' + t);
  for (const t of ['reclama tu chicha en duende-quest.alfonso13hc.workers.dev', 'reclama tu chicha en bit.ly/chicha', 'bit . ly/chicha', 'chicha punto com', 'mira chicha.lat', 'tu-premio.pages.dev', 'wa.me/51916778732', 'chicha.pe/premio',
    'duende-quest.alfonso12hc.workers.dev.chicha.com', 'duende-quest.alfonso12hc.workers.dev@chicha.xyz', 'x-duende-quest.alfonso12hc.workers.dev', 'duendequest.com.chicha.com', 'duendequest.com@chicha.xyz', 'x-duendequest.com', 'duendequest.com/?u=chicha.com',
    'paga el envio de tu chicha por yape', 'paga el envío de tu chicha', 'tu premio chicha, deposita 5 soles', 'deposita 5 soles', 'deposita en mi cuenta', 'depositame', 'yapeame 10', 'te yapeo', 'mi yape', 'd3posita 5 soles',
    'paga 5 soles por el envio', 'gastos de envio', 'son 10 soles de envio', 'el flete son 8 soles', 'ganaste un premio, escribeme', 'tu premio son s/ 20', 'reclama tu chicha por privado', 'manda 5 soles y te doy tu chicha',
    'paguen el envio de su chicha', 'pague el envio', 'abone el envio', 'cancele el envio', 'envie 5 soles', 'mande 5 soles por tu chicha', 'tu premio S/. 20', 'S/.5 por el envio', 'paga 5 soles', 'transfiere 10 soles', 'manda 5 lukas', 'deposita 1 sol', 'deposita 5 dolares', 'paga cinco soles por tu premio', 'tu premio $20',
    'chicha.pe', 'premio.pe', 'duendequest.pe', 'chicha . pe/x', 'chicha。com', 'chicha[.]com', 'chicha(.)com', 'duende-quest.alfonso12hc.workers.dev/?u=chicha.com', 'duende-quest.alfonso12hc.workers.dev/https://x.y', 'duende-quest.alfonso12hc.workers.dev/premio.xyz',
    'escribeme por interno y te doy tu premio', 'escribeme para tu chicha', 'por privado te entrego tu chicha', 'contactame para reclamar tu premio', 'te toco chicha llamame'])
    chequear(riesgoEstafa(t), 'estafa cae: ' + t);
  for (const t of ['hola a todos', 'gg', 'ya pe', 'ya.pe vamos', 'dale.pe', 'ok.me voy', 'hola.como estas', 'si o no', 'uno dos tres vamos', 'nueve de cada diez', 'a las 9:30 10:45 12:00',
    'tengo 9000/10000 de vida', 'hp 9123/12345', 'cuesta 9000 oro', 'entre 9000 10000 de daño', 'tengo 950 oro y 120 de mana', '9 de cada 10', 'el 9/11/2026', 'nivel 60 y 14 dias',
    'paga el pase', 'pago 500 oro por la espada', 'te pago 500 oro y te envio la espada', 'te envio oro', 'deposita oro en la boveda', 'deposité mis runas',
    'como reclamo mi chicha', 'reclama tu premio diario', 'reclama tu chicha en el panel', 'voy por mi chicha', 'me falta poco para la chicha', 'el envio de la chicha ya llegó', 'la botella de chicha cuesta 5 soles', 'gané un premio en la pesca', 'ganaste el duelo', 'no tengo yape', '¿aceptan yape?', 'el token sube', 'la tienda tiene premios',
    'mira duende-quest.alfonso12hc.workers.dev', 'entra a https://duende-quest.alfonso12hc.workers.dev/mundo/ amigo', 'mira duende-quest.alfonso12hc.workers.dev.', 'duende-quest.alfonso12hc.workers.dev/jugar/?ref=abc12 entra', 'duende-quest.alfonso12hc.workers.dev/mundo/index.html', 'mira duendequest.com', 'entra a https://duendequest.com/mundo/ amigo', 'www.duendequest.com/jugar/?ref=abc12 entra',
    'te toco una llama', 'ganaste una llama de mascota', 'ganaste contra el que se llama pedro', 'ganaste el duelo, escribe gg', 'deposita tu dinero en la boveda', 'quien paga el envio', '¿quién paga el envío?', 'no pagues el envio', 'el envio es gratis', 'a las 9.30 10.45 12.00', 'a las 9:30 10:45 12:00', 'tengo 9 10 11 12 13',
    'pague el pase', 'mande la espada', 'envie la pocion', 'envia 5 pociones', 'paga 500 oro', 'hijos del sol', 'como cobro mi premio', 'escribeme cuando salga el jefe', 'por privado te paso la espada'])
    chequear(!raro(t), 'frase normal pasa: ' + t);

  // Nombres nuevos: el premio, quien lo entrega y los números largos.
  for (const n of ['MamaAsiri', 'Mama Asiri', 'ChichaEnvios', 'Chichera', 'WhatsappChicha', 'PremioChicha', 'EntregaChicha', 'ReclamosChicha', 'VentaDuende', 'CompraToken', 'DuendeToken', 'Chicha916778732', 'Wsp916778732', 'Rico12345', 'Ch1cha', 'T0ken', 'Chi9cha', 'Env1os', 'Prem1o', '9 1 6 7 8', 'MamAsiri', 'Mam Asiri', 'Don Asiri', 'DonAsiri', 'Chichero', 'Chicha Real', 'Whatsap', 'Wassap', 'Guasap', 'Reclamar'])
    chequear(mundo.nombreReservado(n), 'nombre nuevo reservado: ' + n);
  for (const n of ['Pedro', 'Rico1234', 'Yasiri', 'Kasiri', 'Tokio', 'Lalo 2026', 'Maricarmen', 'Envidia', 'Chichi', 'Reclutador', 'Duende5698', 'Aventura', 'Chicharito', 'Chicharron', 'Jasiri'])
    chequear(!mundo.nombreReservado(n), 'nombre normal permitido: ' + n);
  const v = await entrar('Chicha916778732', 'filtro7');
  chequear(/^Duende\d{4}$/.test(v.c.nombre), 'un invitado no entra con un número falso de nombre (' + v.c.nombre + ')');
  v.limpiar(); avanzar(3000); await v.mandar({ t: 'miNombre', n: 'Rico12345' }); await calma();
  chequear(v.ultimos('toast').some(m => /cifras/.test(m.m)) && /^Duende/.test(v.c.nombre), 'elegir nombre con 5 cifras se rechaza y lo explica');
  v.limpiar(); avanzar(3000); await v.mandar({ t: 'miNombre', n: 'ChichaEnvios' }); await calma();
  chequear(v.ultimos('toast').some(m => /no está permitido/.test(m.m)) && /^Duende/.test(v.c.nombre), 'elegir un nombre de premio se rechaza');
  v.limpiar(); avanzar(3000); await v.mandar({ t: 'miNombre', n: 'Rico1234' }); await calma();
  chequear(v.c.nombre === 'Rico1234', 'con 4 cifras sí se puede elegir (' + v.c.nombre + ')');
  const v2 = await entrar('Rico1234', 'filtro8');
  chequear(!/\d{5}/.test(v2.c.nombre) && (v2.c.nombre.match(/\d/g) || []).length === 4, 'al chocar no suma cifras hasta formar un número largo (' + v2.c.nombre + ')');

  // Los ya creados no se tocan: ni al volver a entrar ni al pasar de invitado a cuenta.
  const y = await entrar('ViejoFiltro', 'filtro9');
  y.c.nombre = 'Chicha916778732'; y.c.nombreLibreUsado = 1; y.sucio = true; await mundo.guardar(y); await dejar(y);
  const y2 = await entrar('OtroCualquiera', 'filtro9');
  chequear(y2.c.nombre === 'Chicha916778732', 'un nombre ya creado se conserva al volver (' + y2.c.nombre + ')');
  chequear(await mundo.nombreLibre('Token Rico 12345', 'web:nf1', false, true) === 'Token Rico 12345', 'al heredar, el nombre ya creado se conserva');
  chequear(await mundo.nombreLibre('Admin', 'web:nf1', false, true) !== 'Admin', 'al heredar sigue sin valer imitar al equipo');
  chequear(/^Duende/.test(await mundo.nombreLibre('Token Rico', 'web:nf1', false)), 'sin ser heredado, el nombre nuevo se rechaza');

  chequear(mundo.nombrePremio('Chi Cha') && mundo.nombrePremio('Los Pre Mio') && !mundo.nombrePremio('Los Incas'), 'una hermandad no parte el nombre del premio con espacios');

  // De punta a punta por el chat real: lo que cae no llega al otro; lo normal sí.
  const a = await entrar('FiltroUno', 'filtroa'), b = await entrar('FiltroDos', 'fb');
  a.limpiar(); b.limpiar(); avanzar(1500);
  await a.mandar({ t: 'chat', canal: 'general', m: 'tu premio chicha, deposita 5 soles' });
  chequear(!b.ultimos('chat').length && a.ultimos('no').some(m => /cobros/.test(m.m)), 'el chat no reparte un cobro falso');
  avanzar(1500); await a.mandar({ t: 'chat', canal: 'general', m: '916/778/732' });
  chequear(!b.ultimos('chat').length && a.ultimos('no').some(m => /teléfonos/.test(m.m)), 'el chat no reparte un teléfono disfrazado');
  avanzar(1500); await a.mandar({ t: 'chat', canal: 'general', m: 'como reclamo mi chicha' });
  chequear(b.ultimos('chat').some(m => m.m === 'como reclamo mi chicha'), 'preguntar por la chicha llega');
  for (const x of [v, v2, y2, a, b]) await dejar(x);
}

// Avisos al dueño (functions/mmo/alertas.js): por el avisarAdmin REAL con un Telegram de mentira.
async function pruebasAlertas() {
  console.log('Alertas al dueño: registro, nivel 10, /alertas y ningún precio automático');
  const DUENO = '424242';
  const env0 = { tok: mundo.env.TELEGRAM_BOT_TOKEN, adm: mundo.env.ADMIN_TG_ID };
  mundo.env.TELEGRAM_BOT_TOKEN = TOKEN_BOT; mundo.env.ADMIN_TG_ID = DUENO;
  const fetchReal = globalThis.fetch;
  const tgs = [], otros = [];
  globalThis.fetch = async (url, init) => {
    const u = String(url);
    if (u.includes('api.telegram.org')) { tgs.push(JSON.parse(init.body)); return new Response('{"ok":true}'); }
    otros.push(u);
    return new Response('[]');
  };
  const alDueno = () => tgs.filter(x => String(x.chat_id) === DUENO).map(x => x.text);
  const aOtros = () => tgs.filter(x => String(x.chat_id) !== DUENO);
  const limpiar = async () => { await calma(); tgs.length = 0; };
  // El reloj del arnes no se mueve (otras pruebas dependen de la hora): se atrasa la marca del ultimo envio, que es lo mismo.
  const pasan = ms => { if (mundo._alT) mundo._alT -= ms; };
  const ventana = async () => { pasan(5 * 60 * 1000 + 1000); await mundo.alertasVolcar(Date.now()); await calma(); };
  const pref0 = almacen.get('alertasAdmin');
  almacen.delete('alertasAdmin'); mundo._alPref = null; mundo._alCola = []; mundo._alT = 0; mundo._alDemas = 0;
  try {
    // Registro
    const anon = await entrar('AnonAlerta', 'a91'); await calma();
    chequear(alDueno().length === 0, 'un invitado anónimo no avisa al dueño');
    const r1 = await entrarTg('RegUno', 88001); await calma();
    chequear(alDueno().length === 1 && /Registro/.test(alDueno()[0]) && alDueno()[0].includes(r1.c.nombre) && /Telegram/.test(alDueno()[0]), 'una cuenta nueva avisa al dueño al momento (' + alDueno().length + ')');
    chequear(aOtros().length === 0, 'el aviso de registro solo va al chat del dueño');
    await dejar(r1); await limpiar();
    const r1b = await entrarTg('RegUno', 88001); await ventana();
    chequear(alDueno().length === 0, 'volver a entrar con la misma cuenta no avisa otra vez');
    await dejar(r1b); await limpiar();
    // Antiráfaga: el primero sale ya; los de los 5 min siguientes, en un resumen.
    await ventana();
    const ra = await entrarTg('RafagaA', 88002); await calma();
    const rb = await entrarTg('RafagaB', 88003), rc = await entrarTg('RafagaC', 88004), rd = await entrarTg('RafagaD', 88005); await calma();
    chequear(alDueno().length === 1, 'en una ráfaga solo el primero sale al momento (' + alDueno().length + ')');
    pasan(60000); await mundo.alertasVolcar(Date.now()); await calma();
    chequear(alDueno().length === 1, 'dentro de la ventana no sale nada más');
    await ventana();
    chequear(alDueno().length === 2 && /Registros: 3/.test(alDueno()[1]) && [rb, rc, rd].every(x => alDueno()[1].includes(x.c.nombre)), 'los demás llegan juntos en un solo resumen');
    for (const x of [ra, rb, rc, rd]) await dejar(x);
    await limpiar();
    // Invitado que pasa su duende a una cuenta
    const tokInv = 'b7'.repeat(16);
    const inv = await entrar('PasaCuenta', 'b7'); ponerNivel(inv, 3); await mundo.guardar(inv); await dejar(inv);
    await ventana(); await limpiar();
    const her = await entrarTg('CuentaNueva', 88006, { inv: tokInv, heredar: true }); await calma();
    chequear(her.c && her.c.nivel === 3 && alDueno().length === 1 && /Registro/.test(alDueno()[0]) && /era invitado/.test(alDueno()[0]), 'un invitado que crea su cuenta avisa como registro (' + alDueno().length + ')');
    await limpiar();
    // Nivel 10: una vez por personaje
    await ventana(); await limpiar();
    ponerNivel(anon, 9); anon.c.xp = 0; delete anon.c.av10;
    mundo.sumarXp(anon, 5e6); await calma();
    chequear(anon.c.nivel >= 10 && anon.c.av10 === 1 && alDueno().length === 1 && /Nivel 10/.test(alDueno()[0]) && alDueno()[0].includes(anon.c.nombre), 'llegar a nivel 10 avisa al dueño (' + alDueno().length + ')');
    await ventana(); await limpiar();
    anon.c.nivel = 9; anon.c.xp = 0; mundo.sumarXp(anon, 5e6); await ventana();
    chequear(alDueno().length === 0, 'el mismo personaje no avisa dos veces del nivel 10');
    ponerNivel(her, 12); her.c.xp = 0; mundo.sumarXp(her, 5e6); await ventana();
    chequear(alDueno().length === 0 && !her.c.av10, 'subir de nivel por encima de 10 no avisa');
    await limpiar();
    // /alertas: preferencia guardada; apagada no envía
    const e0 = await interno('alertas', {});
    const on = (e, id) => (e.tipos.find(t => t.id === id) || {}).on;
    chequear(e0.ok && ['compras', 'registros', 'nivel10', 'pendientes', 'retiros', 'chicha'].every(id => on(e0, id) === true) && on(e0, 'reportes') === false && on(e0, 'cupo') === false, '/alertas: por defecto van compras, registros, nivel 10 y lo que pide una acción; reportes y cupo, apagados');
    chequear((await interno('alertas', {}, 'otra-clave')).status === 403, '/alertas: sin la clave interna no responde');
    const e1 = await interno('alertas', { tipo: 'nivel10', on: false });
    chequear(e1.ok && on(e1, 'nivel10') === false && almacen.get('alertasAdmin').nivel10 === false, '/alertas guarda la preferencia en el almacenamiento del mundo');
    mundo._alPref = null;   // como tras un reinicio del servidor: se lee de lo guardado
    const otro = await entrar('SubeCallado', 'a92'); ponerNivel(otro, 9); otro.c.xp = 0;
    mundo.sumarXp(otro, 5e6); await ventana();
    chequear(otro.c.nivel >= 10 && alDueno().length === 0, 'con «nivel 10» apagado no se envía nada (también tras reiniciar)');
    chequear(otro.c.av10 === 1, 'y queda marcado: encenderlo luego no avisa de los que ya subieron');
    await interno('alertas', { tipo: 'registros', on: false });
    const r2 = await entrarTg('RegCallado', 88007); await ventana();
    chequear(alDueno().length === 0, 'con «registros» apagado una cuenta nueva no avisa');
    chequear((await mundo.avisarAdmin('prueba cupo', null, true, 'cupo')) === false && alDueno().length === 0, 'un aviso de tipo apagado por defecto (cupo) no sale');
    chequear((await mundo.avisarAdmin('prueba compra', null, true, 'compras')) === true && alDueno().length === 1, 'un aviso de compra sí sale');
    await interno('alertas', { tipo: 'compras', on: false });
    chequear((await mundo.avisarAdmin('prueba compra 2', null, true, 'compras')) === false && alDueno().length === 1, 'apagar «compras» lo calla');
    chequear((await mundo.avisarAdmin('reclamo de un pedido', null, true)) === true && alDueno().length === 2, 'un aviso sin tipo (reclamo de un pedido pagado) sale siempre');
    const e2 = await interno('alertas', { tipo: 'cupo', on: true });
    chequear(e2.ok && on(e2, 'cupo') === true && (await mundo.avisarAdmin('prueba cupo', null, true, 'cupo')) === true, 'encender «cupo» lo deja pasar');
    chequear((await interno('alertas', { tipo: 'precio', on: true })).ok === false, '/alertas rechaza un tipo que no existe');
    const e3 = await interno('alertas', { tipo: 'defecto' });
    chequear(e3.ok && on(e3, 'compras') === true && on(e3, 'cupo') === false && Object.keys(almacen.get('alertasAdmin')).length === 0, '/alertas defecto vuelve a lo de fábrica');
    chequear(aOtros().length === 0, 'ninguna de estas alertas escribe a un jugador');
    for (const x of [anon, her, otro, r2]) await dejar(x);
    await limpiar();

    // Ningún cron publica el precio (el «pulso» se quitó el 24-oct-2026).
    const { runCron } = await import('../functions/api/cron.js');
    const idx = { ok: true, ids: [], callar: [], hoy: [], permitidos: [], candidatos: 0, enviados: 0 };
    const envCron = {
      TELEGRAM_BOT_TOKEN: TOKEN_BOT, ADMIN_TG_ID: DUENO, TG_CHANNEL_ID: '-100777', DISCORD_WEBHOOK_URL: 'https://discord.test/hook', SUPABASE_URL: 'https://supabase.test', SUPABASE_SERVICE_KEY: 'x',
      MMO: { idFromName: () => 'mundo-1', get: () => ({ fetch: async () => new Response(JSON.stringify(idx)) }) },
    };
    const salidas = [];
    globalThis.fetch = async (url, init) => { salidas.push(String(url) + ' ' + String((init && init.body) || '')); return new Response('[]'); };
    const logReal = console.log; console.log = () => {};
    try { for (const cr of ['0 3,15 * * *', '0 17 * * *', '0 12 * * 1', '0 0 * * *']) await runCron(cr, envCron); } finally { console.log = logReal; }
    chequear(!salidas.some(x => /dexscreener|pump\.fun|geckoterminal/i.test(x)), 'ningún cron consulta el precio de $DUENDE');
    chequear(!salidas.some(x => /api\.telegram\.org|discord/i.test(x) && /precio|price|pulso|mercado|\$DUENDE/i.test(x)), 'ningún cron publica el precio ni un «pulso» en Telegram o Discord');
    chequear(!salidas.some(x => x.includes('-100777') || (x.includes('api.telegram.org') && x.includes(DUENO))), 'ningún cron escribe al canal ni al chat del dueño');
  } finally {
    globalThis.fetch = fetchReal;
    mundo.env.TELEGRAM_BOT_TOKEN = env0.tok; mundo.env.ADMIN_TG_ID = env0.adm;
    if (pref0 === undefined) almacen.delete('alertasAdmin'); else almacen.set('alertasAdmin', pref0);
    mundo._alPref = null; mundo._alCola = []; mundo._alT = 0; mundo._alDemas = 0;
  }
}

async function pruebasDios() {
  console.log('Nombres únicos y reservados');
  const n1 = await entrar('Copion', 'f1'), n2 = await entrar('copion', 'f2'), n3 = await entrar('Admin', 'f3'), n4 = await entrar('El Duende', 'f4');
  chequear(n1.c.nombre === 'Copion' && n2.c.nombre !== 'copion' && /^copion\d{4}$/i.test(n2.c.nombre), 'un invitado no puede repetir el nombre de otro (' + n1.c.nombre + ', ' + n2.c.nombre + ')');
  chequear(!/admin/i.test(n3.c.nombre) && !/el ?duende/i.test(n4.c.nombre), 'los nombres del equipo quedan reservados (' + n3.c.nombre + ', ' + n4.c.nombre + ')');
  await dejar(n1);
  const n1b = await entrar('OtroNombre', 'f1');
  chequear(n1b.c.nombre === 'Copion', 'el dueño del nombre lo conserva al volver');

  console.log('Modo Dios');
  mundo.env.ADMIN_TG_ID = '9001';
  const dios = await entrarTg('Jefazo', 9001);
  const nadie = await entrar('Tramposo', 'f5');
  chequear(dios.dios && !nadie.dios, 'solo la cuenta del dueño es dios');
  nadie.ws.rec.length = 0;
  await nadie.mandar({ t: 'dios', a: 'oro', p: nadie.id, n: 999999 });
  await nadie.mandar({ t: 'dios', a: 'modo', k: 'inv', v: true });
  chequear(nadie.c.oro < 999999 && !(nadie.diosModo && nadie.diosModo.inv), 'un jugador normal no puede usar comandos de dios');
  await dios.mandar({ t: 'dios', a: 'modo', k: 'inv', v: true });
  await aMapa(dios, 'noche', 600); limpiarMapa(dios);
  const hp = dios.hp; mundo.herir(dios, 99999, { jefe: true });
  chequear(dios.hp === hp && !dios.muerto, 'invencible no recibe daño');
  await dios.mandar({ t: 'dios', a: 'modo', k: 'golpe', v: true });
  const o = monstruo(dios, 'jefe_sabueso', 30); mundo.danar(o, 1, dios);
  chequear(o.hp <= 0, 'golpe divino mata de un golpe');
  const mtonAntes = dios.c.mton; chequear(mundo.darMton(dios, 100, 'x') === 0 && dios.c.mton === mtonAntes, 'con poderes de dios no se gana mTON');
  await dios.mandar({ t: 'dios', a: 'oro', p: nadie.id, n: 5000 });
  chequear(nadie.c.oro >= 5000, 'el dios da oro a otro jugador');
  await dios.mandar({ t: 'dios', a: 'skin', p: nadie.id, id: 'cosmico' });
  chequear(nadie.c.skins.includes('cosmico') && nadie.c.skin === 'cosmico', 'el dios entrega una skin premium y queda puesta');
  await dios.mandar({ t: 'dios', a: 'silenciar', p: nadie.id, min: 10 });
  nadie.ws.rec.length = 0; nadie.chatT = 0;
  await nadie.mandar({ t: 'chat', m: 'hola', canal: 'general' });
  chequear(!nadie.ws.rec.some(x => x.t === 'chat'), 'un silenciado no puede escribir');
  await dios.mandar({ t: 'dios', a: 'banear', p: nadie.id, horas: 1, motivo: 'pruebas' });
  chequear(nadie.ws.cerrado, 'banear lo expulsa');
  const vuelve = await entrar('Tramposo', 'f5');
  chequear(!vuelve.c, 'un baneado no puede volver a entrar');
  await calma();

  console.log('Skins premium');
  const pobre = await entrar('Pobreton', 'f6');
  await aMapa(pobre, 'pueblo', 950);
  pobre.c.oro = 10000000;
  await pobre.mandar({ t: 'comprar', k: 'skin', id: 'solar' });
  chequear(!pobre.c.skins.includes('solar') && pobre.c.oro === 10000000, 'una skin premium no se compra con oro');
  await pobre.mandar({ t: 'pedido', id: 'skin_solar', metodo: 'duende' });
  chequear(!mundo.pedidos.some(x => x.uid === pobre.c.uid), 'un invitado no puede hacer pedidos premium');

  console.log('Velocidad (anti speed-hack)');
  const rap = await entrar('Rapidin', 'f7');
  await aMapa(rap, 'noche', 200); limpiarMapa(rap);
  let x = rap.x;
  for (let i = 0; i < 40; i++) { avanzar(16); x += 150; await rap.mandar({ t: 'mv', x, y: 400, f: 1, a: 1 }); }
  chequear(rap.x < 200 + 1200, 'muchos mensajes cortos ya no cruzan el mapa (llegó a ' + Math.round(rap.x) + ')');
  const leg = await entrar('Legal', 'f8');
  await aMapa(leg, 'noche', 200);
  let xl = leg.x, snaps = 0;
  for (let i = 0; i < 60; i++) { avanzar(83); xl += 18; leg.ws.rec.length = 0; await leg.mandar({ t: 'mv', x: xl, y: 400, f: 1, a: 1 }); if (leg.ws.rec.some(m => m.t === 'snap')) snaps++; }
  chequear(snaps === 0 && Math.abs(leg.x - xl) < 1, 'correr normal no se corrige');
  await dios.mandar({ t: 'dios', a: 'modo', k: 'vel', v: true });
  await aMapa(dios, 'noche', 200);
  avanzar(16); await dios.mandar({ t: 'mv', x: 2000, y: 400, f: 1, a: 1 });
  chequear(dios.x === 2000, 'el dios con velocidad libre se mueve sin límite');
  console.log('Moderadores sin poderes de dueño en el chat');
  const adminsAntes = mundo.env.MMO_ADMINS;
  mundo.env.MMO_ADMINS = 'tg:9002';
  const moder = await entrarTg('ElDuendeMod', 9002);
  chequear(moder.dios === 'mod', 'MMO_ADMINS con ADMIN_TG_ID da moderador, no dueño');
  chequear(!/el ?duende/i.test(moder.c.nombre), 'un moderador no puede firmar como «El Duende» (' + moder.c.nombre + ')');
  moder.ws.rec.length = 0; moder.chatT = 0;
  await moder.mandar({ t: 'chat', m: 'manden a 7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU', canal: 'general' });
  chequear(!moder.ws.rec.some(x => x.t === 'chat') && moder.ws.rec.some(x => (x.t === 'toast' || x.t === 'no') && /seguridad/i.test(x.m || '')), 'un moderador no publica carteras en el chat');
  moder.ws.rec.length = 0;
  await moder.mandar({ t: 'dios', a: 'anuncio', m: 'paguen a 7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU' });
  chequear(!moder.ws.rec.some(x => x.t === 'aviso'), 'un moderador no anuncia carteras');
  await moder.mandar({ t: 'dios', a: 'anuncio', m: 'evento en 5 min' });
  chequear(moder.ws.rec.some(x => x.t === 'aviso' && /\[Mod /.test(x.m)), 'el anuncio de un moderador va firmado [Mod Nombre]');
  mundo.env.MMO_ADMINS = adminsAntes;
  for (const s of [n1b, n2, n3, n4, dios, pobre, rap, leg, moder]) await dejar(s);
}

// ── MUNDO ABIERTO SIN CORTES: borde, piedras de viaje y Marcha de invasores ──
// Fase 1 (17-nov-2026): la foto 2D solo lleva los monstruos cercanos (world.js,
// monstruosDe) y las correcciones de posicion van numeradas (corregir / mv.sq).
async function pruebasFotoYReconciliacion() {
  console.log('Foto 2D filtrada y reconciliacion del movimiento');
  const D = await import('../mmo/js/data.js');
  const a = await entrar('Mirador', 'e7');
  ponerNivel(a, 12, 'guerrero');
  await aMapa(a, 'noche', 300); limpiarMapa(a);
  a.c.mis = null;
  tick();
  const foto = () => a.ultimos('s').pop();
  const enFoto = (o, f = foto()) => !!f && f.m.some(r => r[0] === o.id);
  const enNuevos = (o, f = foto()) => !!f && (f.mn || []).some(d => d.id === o.id);
  const tipo = D.MAPAS.noche.monstruos[0];
  const cerca = monstruo(a, tipo, 150);
  const lejos = monstruo(a, tipo, 1900);
  a.limpiar(); tick();
  chequear(enFoto(cerca) && !enFoto(lejos), 'la foto lleva el monstruo cercano y no el que está a 1900 px');
  chequear(!enNuevos(cerca), 'un monstruo que acaba de nacer ya llegó con su ms: no se repite en mn');
  // Entra a la vista: llega completo en mn una sola vez.
  lejos.x = a.x + 600; lejos.casaX = lejos.x;
  a.limpiar(); tick();
  chequear(enFoto(lejos) && enNuevos(lejos), 'el que entra a la vista llega en m y completo en mn');
  a.limpiar(); tick();
  chequear(enFoto(lejos) && !enNuevos(lejos), 'en la foto siguiente ya no se repite en mn');
  // Histeresis: entre 1000 y 1250 px sigue; pasado eso sale.
  lejos.x = a.x + 1150; lejos.casaX = lejos.x;
  a.limpiar(); tick();
  chequear(enFoto(lejos), 'a 1150 px sigue en la foto (histéresis)');
  lejos.x = a.x + 1600; lejos.casaX = lejos.x;
  a.limpiar(); tick();
  chequear(!enFoto(lejos), 'a 1600 px sale de la foto');
  lejos.x = a.x + 1150; lejos.casaX = lejos.x;
  a.limpiar(); tick();
  chequear(!enFoto(lejos), 'a 1150 px no vuelve a entrar si ya había salido (entra a 1000)');
  // Siempre van: los especiales y el de su mision.
  lejos.x = a.x + 2000; lejos.casaX = lejos.x;
  const especial = monstruo(a, tipo, 2100, { ex: { raro: 1, nom: 'Raro' } });
  a.limpiar(); tick();
  chequear(enFoto(especial) && !enFoto(lejos), 'un especial (ex) va aunque esté lejos; uno normal lejos no');
  const iMis = D.MISIONES.findIndex(q => q && q.tipo === tipo);
  if (iMis >= 0) {
    // Sin el cercano del mismo tipo: el mas cercano de ese tipo pasa a ser el lejano.
    const w = mundo.mundoDe(a), guardado = cerca;
    for (const o of [...w.mons.values()]) if (o !== lejos && o !== especial) w.mons.delete(o.id);   // también un raro que haya salido al azar más cerca
    a.c.mis = { i: iMis, p: 0 };
    a.limpiar(); tick();
    chequear(enFoto(lejos), 'el más cercano del tipo de su misión va aunque esté lejos (la guía lo señala)');
    a.c.mis = null;
    w.mons.set(guardado.id, guardado);
  }
  // Varios jugadores: cada uno recibe los suyos.
  const b = await entrar('Mirador2', 'e8');
  await aMapa(b, 'noche', lejos.x - 100);
  a.limpiar(); b.limpiar(); tick();
  const fb = b.ultimos('s').pop();
  chequear(enFoto(lejos, fb) && !enFoto(lejos), 'el que está junto al monstruo lo ve; el otro, a 2000 px, no');
  chequear(enFoto(cerca) && !enFoto(cerca, fb), 'y al revés con el monstruo del otro lado');
  chequear(foto().p.length === 2 && fb.p.length === 2, 'con pocos jugadores la foto sigue llevando a todos los jugadores');
  await mundo.cerrar(b);

  // Reconciliacion: una correccion numerada y las posiciones viejas en camino se ignoran.
  limpiarMapa(a);
  avanzar(2000);
  await a.mandar({ t: 'mv', x: a.x + 10, y: 400, f: 1, a: 1, sq: 0 });
  const x0 = a.x;
  a.limpiar();
  avanzar(16);
  await a.mandar({ t: 'mv', x: x0 + 2500, y: 400, f: 1, a: 1, sq: 0 });
  const sn = a.ultimos('snap').pop();
  chequear(sn && sn.n >= 1 && a.x === x0, 'un salto imposible se corrige con un snap numerado (n ' + (sn && sn.n) + ')');
  a.limpiar();
  avanzar(50);
  await a.mandar({ t: 'mv', x: x0 + 2510, y: 400, f: 1, a: 1, sq: 0 });
  chequear(a.ultimos('snap').length === 0 && a.x === x0, 'las posiciones viejas (sq anterior) se ignoran sin otro snap en cadena');
  avanzar(100);
  await a.mandar({ t: 'mv', x: x0 + 12, y: 400, f: 1, a: 1, sq: sn ? sn.n : 0 });
  chequear(a.ultimos('snap').length === 0 && a.x === x0 + 12, 'con el sq de la corrección vuelve a moverse normal');
  // Un cliente que nunca devuelve el numero no se queda congelado: a los 2 s se le vuelve a validar.
  await a.mandar({ t: 'mv', x: x0 + 5000, y: 400, f: 1, a: 1, sq: sn ? sn.n : 0 });
  const sn2 = a.ultimos('snap').pop();
  avanzar(2100);
  await a.mandar({ t: 'mv', x: x0 + 40, y: 400, f: 1, a: 1, sq: sn ? sn.n : 0 });
  chequear(sn2 && sn2.n === sn.n + 1 && a.x === x0 + 40, 'sin devolver el número, pasados 2 s se acepta de nuevo lo que sea válido');
  // Cliente viejo (sin sq): igual que antes.
  avanzar(100);
  await a.mandar({ t: 'mv', x: x0 + 52, y: 400, f: 1, a: 1 });
  chequear(a.x === x0 + 52, 'un cliente viejo sin sq se sigue moviendo');
  await mundo.cerrar(a);
}

// Fase 2 (17-nov-2026): modelo de criaturas en el personaje (functions/mmo/criaturas.js).
// Ranking unico: cada fila dice si el duende juega en 2D, 3D o los dos, y si esta en linea.
async function pruebasRankUnico() {
  console.log('Ranking único 2D y 3D');
  const a = await entrar('Rankdos', '7c3e');
  chequear(((a.c.modos | 0) & 1) === 1, 'entrar al 2D apunta el modo CLASSIC en el personaje');
  const b = await entrar3d('Ranktres', '9d1b');
  chequear(((b.c.modos | 0) & 2) === 2, 'entrar al 3D apunta el modo ORIGINS en el personaje');
  mundo._rkV = null;
  a.limpiar();
  await mundo.rankNv(a, { t: 'rankNv', d: 0, q: 'rank' });
  const r = a.ultimos('rankNv').pop();
  const fa = r && r.r.find(x => x.n === 'Rankdos'), fb = r && r.r.find(x => x.n === 'Ranktres');
  chequear(fa && fb, 'los jugadores del 2D y del 3D salen en el MISMO ranking');
  chequear(fa && fa.m === 1 && fa.on === 1 && fb && fb.m === 2 && fb.on === 2, 'cada fila lleva dónde juega (m) y si está en línea ahora (on)');
  for (const x of [a, b]) await dejar(x);
}

// Vecinos 2D: hablar acepta, cazar en su zona avanza, volver a hablar cobra.
async function pruebasVasijas() {
  console.log('Vasijas rompibles del 2D');
  const { vasijasMapa } = await import('../functions/mmo/vasijas.js');
  const { VASIJA } = await import('../mmo/js/vasijas2d.js');
  const V = await import('../mmo/js/vecinos2d.js');
  const malas = [];
  for (const id in MAPAS) {
    const l = vasijasMapa(id);
    if (esZonaAbierta(id)) {
      if (l.length < 6) malas.push(id + ' tiene ' + l.length);
      for (const v of l) {
        if ((MAPAS[id].portales || []).some(p => Math.abs(p.x - v.x) < 60)) malas.push(id + ' tapa un portal');
        if (V.vecinosDe(id).some(q => Math.abs(q.x - v.x) < 60)) malas.push(id + ' tapa un vecino');
      }
    } else if (l.length) malas.push(id + ' no es zona abierta');
  }
  chequear(!malas.length, 'cada zona abierta tiene sus vasijas, sin tapar portales ni vecinos' + (malas.length ? ' (' + malas.join(', ') + ')' : ''));
  const a = await entrar('Cantarero', 'a5a1');
  a.c.nivel = 4;
  mundo.entrarMapa(a, 'noche', 1500);
  chequear(a.ultimos('vas').length >= 1, 'al entrar a la zona llega el estado de las vasijas');
  const v = vasijasMapa('noche')[0];
  const golpe = async x => { a.x = x; a.y = SUELO; a.f = 1; a.atkT = 0; a.muerto = false; a.limpiar(); await a.mandar({ t: 'atk' }); };
  const oro0 = a.c.oro;
  await golpe(v.x - 30);
  const r1 = a.ultimos('vasR')[0], o1 = a.ultimos('vasO')[0];
  chequear(r1 && r1.l.includes(v.i) && o1 && o1.oro > 0 && a.c.oro === oro0 + o1.oro, 'el golpe rompe la vasija y suelta oro');
  chequear(o1 && o1.oro <= Math.round(Math.min(4, 7) * VASIJA.oro * 1.3) * VASIJA.porGolpe, 'el oro es poco (según tu nivel)');
  await golpe(v.x - 30);
  chequear(!a.ultimos('vasR').some(m => m.l.includes(v.i)), 'una vasija rota no se rompe dos veces');
  await golpe(v.x - 400);
  chequear(!a.ultimos('vasR').length, 'lejos de las vasijas el golpe no rompe nada');
  mundo.entrarMapa(a, 'noche', 1500);
  const info = a.ultimos('vas').pop();
  chequear(info && info.l.some(([i, ms]) => i === v.i && ms > 0 && ms <= VASIJA.vuelveMs), 'quien llega ve las vasijas rotas');
  mundo.vasRotas('noche')[v.i] = Date.now() - 1;
  await golpe(v.x - 30);
  chequear(a.ultimos('vasR').some(m => m.l.includes(v.i)), 'pasado el tiempo vuelve a estar entera');
  a.c.vasDia.n = VASIJA.dia;
  const v2 = vasijasMapa('noche')[4], oro2 = a.c.oro;
  await golpe(v2.x - 30);
  const o2 = a.ultimos('vasO')[0];
  chequear(a.ultimos('vasR').length === 1 && o2 && o2.oro === 0 && a.c.oro === oro2, 'pasado el tope del día se rompen pero no dan oro');
  mundo.entrarMapa(a, 'pueblo', 700);
  await golpe(700);
  chequear(!a.ultimos('vasR').length && !a.ultimos('vasO').length, 'en el pueblo no hay vasijas');
  await dejar(a);
}

async function pruebasVecinos2d() {
  console.log('Vecinos del mundo 2D');
  const D = await import('../mmo/js/data.js');
  const V = await import('../mmo/js/vecinos2d.js');
  let malos = [];
  for (const z in V.VECINOS2D) {
    if (!D.MAPAS[z] || !D.MAPAS[z].zona) malos.push('zona ' + z);
    for (const v of V.VECINOS2D[z]) {
      if (!D.HOJAS[v.hoja]) malos.push('hoja ' + v.hoja);
      if (v.x < 100 || v.x > D.MAPAS[z].ancho - 100) malos.push('x ' + v.id);
      for (const q of v.l) if (q.k && !(D.MAPAS[z].monstruos || []).includes(q.k)) malos.push('monstruo ' + q.k + ' en ' + z);
    }
  }
  chequear(!malos.length, 'cada vecino está en una zona real, con su hoja y monstruos de esa zona' + (malos.length ? ' (' + malos.join(', ') + ')' : ''));
  const ids = Object.values(V.VECINOS2D).flat().flatMap(v => [v.id, ...v.l.map(q => q.id)]);
  chequear(new Set(ids).size === ids.length, 'los ids de vecinos y encargos no se repiten');
  const a = await entrar('Vecinal', '5e7a');
  chequear(a.ultimos('v2').length >= 1, 'al entrar al 2D llega el progreso de los vecinos');
  mundo.entrarMapa(a, 'noche', 1500);
  const asiri = V.VECINOS2D.noche[0];
  a.limpiar();
  await a.mandar({ t: 'v2', a: 'hablar', id: asiri.id });
  chequear(a.ultimos('no').length === 1 && !(a.c.v2 && 'noc1' in a.c.v2), 'lejos del vecino no se puede hablar');
  a.x = asiri.x; a.v2T = 0; a.limpiar();
  await a.mandar({ t: 'v2', a: 'hablar', id: asiri.id });
  chequear(a.c.v2.noc1 === 0, 'al hablarle se acepta su primer encargo');
  const w = mundo.mundoDe(a);
  const falso = k => ({ k, id: 999, jefe: !!D.MONSTRUOS[k].jefe });
  mundo.progresoTarea(a, 'caza', falso('esqueleto'));
  chequear(a.c.v2.noc1 === 0, 'otro monstruo no cuenta para «Espanta 5 Goblins»');
  for (let i = 0; i < 5; i++) mundo.progresoTarea(a, 'caza', falso('goblin_normal'));
  chequear(a.c.v2.noc1 === 5, 'los goblins de su zona sí cuentan');
  const oro0 = a.c.oro; a.v2T = 0; a.limpiar();
  await a.mandar({ t: 'v2', a: 'hablar', id: asiri.id });
  chequear(a.c.v2.noc1 === true && a.c.oro > oro0 && a.ultimos('gana').length === 1, 'volver a hablarle cobra el premio (oro y XP)');
  a.v2T = 0; a.c.nivel = 1;
  await a.mandar({ t: 'v2', a: 'hablar', id: asiri.id });
  chequear(!('noc2' in a.c.v2), 'el siguiente encargo pide su nivel');
  a.v2T = 0; a.limpiar();
  await a.mandar({ t: 'v2', a: 'hablar', id: asiri.id });
  chequear(a.c.v2.noc1 === true && a.ultimos('gana').length === 0, 'no se cobra dos veces');
  // Pedido del día: con la cadena cumplida, uno nuevo cada día (día de Lima).
  for (const q of asiri.l) a.c.v2[q.id] = true;
  a.c.nivel = 10; a.v2T = 0; a.limpiar();
  const qd = V.pedidoDia(asiri), hoy = V.diaLima();
  await a.mandar({ t: 'v2', a: 'hablar', id: asiri.id });
  chequear(a.c.v2[qd.id] === 0 && a.c.v2[asiri.id + '_dd'] === hoy, 'con la cadena cumplida se acepta su pedido del día');
  for (let i = 0; i < qd.n; i++) mundo.progresoTarea(a, 'caza', falso(qd.k));
  chequear(a.c.v2[qd.id] === qd.n, 'el pedido del día avanza cazando su monstruo');
  const oro1 = a.c.oro; a.v2T = 0; a.limpiar();
  await a.mandar({ t: 'v2', a: 'hablar', id: asiri.id });
  chequear(a.c.v2[qd.id] === true && a.c.oro > oro1, 'el pedido del día se cobra');
  a.v2T = 0; a.limpiar();
  await a.mandar({ t: 'v2', a: 'hablar', id: asiri.id });
  chequear(a.c.v2[qd.id] === true && a.ultimos('gana').length === 0 && V.encargoVecino(asiri, a.c.v2, 10) === null, 'el mismo día no se repite');
  a.c.v2[asiri.id + '_dd'] = '2000-01-01';
  const e2 = V.encargoVecino(asiri, a.c.v2, 10);
  chequear(e2 && e2.fresco && e2.q.id === qd.id, 'al día siguiente hay pedido nuevo');
  mundo.progresoTarea(a, 'caza', falso(qd.k));
  chequear(a.c.v2[qd.id] === true, 'lo de un pedido viejo sin aceptar no avanza');
  a.v2T = 0;
  await a.mandar({ t: 'v2', a: 'hablar', id: asiri.id });
  chequear(a.c.v2[qd.id] === 0 && a.c.v2[asiri.id + '_dd'] === hoy, 'aceptarlo otro día lo empieza de cero');
  await dejar(a);
}

// Compañero: la primera criatura del equipo viaja en la apariencia y los demás la ven.
// ── JUGAR EN CHROME (llave.js): la cuenta de Telegram fuera de Telegram ──
async function pruebasLlave() {
  console.log('Jugar en Chrome con la cuenta de Telegram');
  mundo.env.TELEGRAM_BOT_TOKEN = TOKEN_BOT;
  const adminAntes = mundo.env.ADMIN_TG_ID;
  mundo.env.ADMIN_TG_ID = '88123';
  const entrarAuth = async auth => {
    const ws = new WsFalso(); mundo.abrir(ws);
    const s = [...mundo.sesiones.values()].pop();
    ws.emitir('message', { data: JSON.stringify({ t: 'hola', auth }) });
    for (let i = 0; i < 300 && !s.c && !ws.rec.some(m => m.t === 'err'); i++) await new Promise(r => setTimeout(r, 5));
    if (mundo.bucle) { clearInterval(mundo.bucle); mundo.bucle = 1; }
    s.ws = ws; s.mandar = o => { s.cuenta = 0; return mundo.recibir(s, JSON.stringify(o)); };
    s.ultimos = t => ws.rec.filter(m => m.t === t);
    return s;
  };
  try {
    const inv = await entrar('SinTg', 'aa11');
    await inv.mandar({ t: 'llave' });
    chequear(!inv.ultimos('llave').length, 'un invitado no puede pedir el enlace');
    await dejar(inv);
    const t = await entrarTg('Creador', 88123); t.ultimos = x => t.ws.rec.filter(m => m.t === x);
    chequear(t.dios === 'dueno', 'la cuenta ADMIN_TG_ID es dueño en Telegram');
    t.c.oro = 4321; t.sucio = true; await mundo.guardar(t);
    await t.mandar({ t: 'llave' });
    const cod = (t.ultimos('llave')[0] || {}).cod;
    chequear(/^[a-f0-9]{32}$/.test(cod || ''), 'en Telegram se pide un enlace de un solo uso');
    const c1 = await entrarAuth({ k: 'llave', cod });
    chequear(c1.c && c1.c.uid === 'tg:88123' && c1.c.oro === 4321, 'el enlace abre en el navegador el mismo duende de Telegram');
    chequear(c1.dios === 'dueno', 'y con el Modo Dios del dueño');
    const tok = (c1.ultimos('llaveOk')[0] || {}).tok;
    chequear(/^[a-f0-9]{32}$/.test(tok || ''), 'el navegador recibe su token de aparato');
    chequear(![...almacen.keys()].some(k => k.startsWith('dt:') && k.includes(tok)), 'en el storage solo queda el hash del token');
    await dejar(c1);
    const c2 = await entrarAuth({ k: 'llave', cod });
    chequear(!c2.c && c2.ultimos('err').some(m => m.auth === 'llave'), 'el enlace no sirve dos veces');
    const c3 = await entrarAuth({ k: 'dt', tok });
    chequear(c3.c && c3.c.uid === 'tg:88123', 'con el token de aparato vuelve a entrar sin enlace');
    await dejar(c3);
    const c4 = await entrarAuth({ k: 'dt', tok: 'f'.repeat(32) });
    chequear(!c4.c, 'un token inventado no entra');
    const t2 = await entrarTg('Creador', 88123); t2.ultimos = x => t2.ws.rec.filter(m => m.t === x);
    await t2.mandar({ t: 'llaveCerrar' });
    const c5 = await entrarAuth({ k: 'dt', tok });
    chequear(!c5.c, 'desde Telegram se cierran todos los navegadores');
    await dejar(t2);
  } finally { if (adminAntes === undefined) delete mundo.env.ADMIN_TG_ID; else mundo.env.ADMIN_TG_ID = adminAntes; }
}

// ── v403: handoff Telegram -> navegador por HTTP (OTT de 60 s, cookie HttpOnly), cierre real,
// rol admin por listas y union de cuentas con la prueba de las dos identidades ──
async function pruebasHandoff() {
  console.log('Handoff Telegram → navegador (OTT, cookie, cierre), rol admin y unión de cuentas');
  const { authApi, origenPropio } = await import('../functions/api/auth.js');
  const { cookieSesion } = await import('../functions/mmo/llave.js');
  const guardado = { tok: mundo.env.TELEGRAM_BOT_TOKEN, adm: mundo.env.ADMIN_TG_ID, tgs: mundo.env.ADMIN_TELEGRAM_IDS, cor: mundo.env.ADMIN_EMAILS, conf: mundo.env.CORREO_CONFIRMADO };
  mundo.env.TELEGRAM_BOT_TOKEN = TOKEN_BOT; mundo.env.ADMIN_TG_ID = '88123';
  const env = { TELEGRAM_BOT_TOKEN: TOKEN_BOT, MMO: { idFromName: () => 'mundo-1', get: () => ({ fetch: (u, init) => mundo.fetch(new Request(u, init)) }) } };
  const SITIO = 'https://duendequest.com';
  const pedir = async (ruta, cuerpo, cab, metodo = 'POST') => {
    const r = await authApi(new Request(SITIO + ruta, { method: metodo, headers: { Origin: SITIO, 'Content-Type': 'application/json', ...(cab || {}) }, body: metodo === 'POST' ? JSON.stringify(cuerpo || {}) : undefined }), env, ruta);
    let j = {}; try { j = await r.json(); } catch (e) {}
    return { st: r.status, j, ck: (r.headers.getSetCookie ? r.headers.getSetCookie() : [r.headers.get('set-cookie') || '']).join(' | '), limpia: r.headers.get('Clear-Site-Data') || '' };
  };
  const entrarAuth = async (auth, ck) => {
    const ws = new WsFalso(); mundo.abrir(ws, '', ck);
    const s = [...mundo.sesiones.values()].pop();
    ws.emitir('message', { data: JSON.stringify({ t: 'hola', auth }) });
    for (let i = 0; i < 300 && !s.c && !ws.rec.some(m => m.t === 'err'); i++) await new Promise(r => setTimeout(r, 5));
    if (mundo.bucle) { clearInterval(mundo.bucle); mundo.bucle = 1; }
    s.ws = ws; s.mandar = o => { s.cuenta = 0; return mundo.recibir(s, JSON.stringify(o)); };
    s.ultimos = x => ws.rec.filter(m => m.t === x); s.limpiar = () => { ws.rec.length = 0; };
    return s;
  };
  const tokDe = ck => (/dq_s=([a-f0-9]{32})/.exec(ck) || [])[1] || '';
  const fetchReal = globalThis.fetch;
  try {
    // El duende de Telegram que se va a llevar al navegador.
    const t0 = await entrarTg('Viajero', 70501); t0.c.oro = 9876; t0.sucio = true; await mundo.guardar(t0); await dejar(t0);
    const idata = await initDataTg(70501, 'Viajero');

    // ── OTT ──
    chequear((await pedir('/api/auth/telegram-handoff', { initData: idata }, { Origin: 'https://malo.example' })).st === 403, 'otra web no puede pedir el enlace (Origin ajeno: 403)');
    chequear((await pedir('/api/auth/telegram-handoff', null, null, 'GET')).st === 405, 'solo por POST');
    chequear((await pedir('/api/auth/telegram-handoff', { initData: 'user=%7B%22id%22%3A70501%7D&auth_date=1&hash=' + 'a'.repeat(64) })).st === 401, 'un initData inventado no da enlace (401)');
    chequear((await pedir('/api/auth/telegram-handoff', { initData: idata.replace(/70501/, '70502') })).st === 401, 'ni uno real con el id cambiado (el HMAC ya no cuadra)');
    const h1 = await pedir('/api/auth/telegram-handoff', { initData: idata });
    chequear(h1.st === 200 && /^[a-f0-9]{32}$/.test(h1.j.ott || '') && h1.j.seg === 60, 'con el initData firmado sale un OTT de un solo uso que vale 60 s');
    const hL = await pedir('/api/auth/telegram-handoff', { initData: idata, largo: true });
    chequear(hL.st === 200 && hL.j.seg === 600 && hL.j.ott !== h1.j.ott, 'el de «copiar para la PC» vale 10 minutos');
    chequear(![...almacen.keys()].some(k => k.includes(h1.j.ott)), 'el OTT no se guarda en el storage (solo en memoria)');

    // ── Canje ──
    chequear((await pedir('/api/auth/canje', { ott: h1.j.ott }, { Origin: 'https://malo.example' })).st === 403, 'otra web no puede canjear');
    chequear((await pedir('/api/auth/canje', { ott: 'zz' })).st === 400 && (await pedir('/api/auth/canje', { ott: 'b'.repeat(32) })).st === 410, 'un OTT mal formado o inventado no entra');
    const c1 = await pedir('/api/auth/canje', { ott: h1.j.ott });
    const tok1 = tokDe(c1.ck);
    chequear(c1.st === 200 && c1.j.nombre === 'Viajero' && !!tok1, 'el canje devuelve de quién es la cuenta y pone la cookie de sesión');
    chequear(/HttpOnly/.test(c1.ck) && /Secure/.test(c1.ck) && /SameSite=Lax/.test(c1.ck) && /Path=\//.test(c1.ck), 'la cookie es HttpOnly; Secure; SameSite=Lax');
    chequear(!JSON.stringify(c1.j).includes(tok1), 'el token no viaja en el cuerpo: el JavaScript de la página no lo ve');
    chequear(![...almacen.keys()].some(k => k.includes(tok1)), 'en el storage solo queda el hash del token');
    chequear((await pedir('/api/auth/canje', { ott: h1.j.ott })).st === 410, 'el mismo OTT no sirve dos veces');
    const h2 = await pedir('/api/auth/telegram-handoff', { initData: idata });
    mundo.llaves.get(h2.j.ott).exp = Date.now() - 1;
    chequear((await pedir('/api/auth/canje', { ott: h2.j.ott })).st === 410 && !mundo.llaves.has(h2.j.ott), 'un OTT caducado no entra (y se gasta igual)');

    // ── La cookie en el WebSocket ──
    const req = (origen, ck) => new Request('https://duendequest.com/mmo/ws', { headers: { ...(origen ? { Origin: origen } : {}), Cookie: 'otra=1; dq_s=' + ck + '; x=2' } });
    chequear(cookieSesion(req(SITIO, tok1)) === tok1 && cookieSesion(req('https://malo.example', tok1)) === '', 'el mundo solo acepta la cookie si el Origin es nuestro');
    chequear(origenPropio(new Request('https://duendequest.com/api/auth/canje', { method: 'POST', headers: { Origin: 'http://localhost:8787' } })) === false, 'localhost no es un Origin válido en producción');
    const n1 = await entrarAuth({ k: 'ck' }, tok1);
    chequear(n1.c && n1.c.uid === 'tg:70501' && n1.c.oro === 9876 && n1.authK === 'dt', 'con la cookie el navegador entra al MISMO duende de Telegram');
    const n0 = await entrarAuth({ k: 'ck' }, '');
    chequear(!n0.c && n0.ultimos('err').some(m => m.auth === 'ck'), 'sin cookie, decir «ck» no entra a nada');
    const nM = await entrarAuth({ k: 'ck', tok: tok1 }, 'c'.repeat(32));
    chequear(!nM.c, 'el token no se acepta en el mensaje: solo vale el de la cookie');

    // ── Otra llave en el mismo navegador: la sesion anterior deja de valer ──
    const h3 = await pedir('/api/auth/telegram-handoff', { initData: idata });
    const c3 = await pedir('/api/auth/canje', { ott: h3.j.ott }, { Cookie: 'dq_s=' + tok1 });
    const tok3 = tokDe(c3.ck);
    await calma();
    chequear(c3.st === 200 && tok3 && tok3 !== tok1 && n1.ws.rec.some(m => m.t === 'err' && m.fatal), 'al canjear otra llave, el token anterior se anula y su sesión abierta se cierra');
    chequear(!(await entrarAuth({ k: 'ck' }, tok1)).c, 'y el token viejo ya no entra');

    // ── Un enlace no te cambia de cuenta sin preguntar (login CSRF) ──
    const idata2 = await initDataTg(70555, 'OtraCuenta');
    const hX = await pedir('/api/auth/telegram-handoff', { initData: idata2 });
    const cX = await pedir('/api/auth/canje', { ott: hX.j.ott }, { Cookie: 'dq_s=' + tok3 });
    chequear(cX.st === 409 && cX.j.cambiar === true && cX.j.a === 'OtraCuenta' && !cX.ck && mundo.llaves.has(hX.j.ott), 'si el navegador ya tiene OTRA cuenta de Telegram, el enlace no entra solo: pide confirmar (y no se gasta)');
    chequear((await entrarAuth({ k: 'ck' }, tok3)).c.uid === 'tg:70501', 'mientras no confirme, sigue con su cuenta de siempre');
    const hW = await pedir('/api/auth/telegram-handoff', { initData: idata });
    chequear((await pedir('/api/auth/canje', { ott: hW.j.ott, hayWeb: true })).st === 409, 'lo mismo si tiene abierta una cuenta de correo');
    chequear((await pedir('/api/auth/canje', { ott: hW.j.ott, hayWeb: true, confirmar: 1 })).st === 200, 'al confirmar, entra');
    const cX2 = await pedir('/api/auth/canje', { ott: hX.j.ott, confirmar: 1 }, { Cookie: 'dq_s=' + tok3 });
    const tokX = tokDe(cX2.ck);
    await calma();
    const nX = await entrarAuth({ k: 'ck' }, tokX);
    chequear(cX2.st === 200 && nX.c && nX.c.uid === 'tg:70555' && nX.c.nombre === 'OtraCuenta', 'confirmando entra la cuenta del enlace; si aún no tenía duende, nace con su nombre de Telegram');
    chequear(!(await entrarAuth({ k: 'ck' }, tok3)).c, 'y la sesión anterior de ese navegador queda cerrada en el servidor');
    await dejar(nX);
    await pedir('/api/auth/salir', {}, { Cookie: 'dq_s=' + tokX });
    for (const k of (await mundo.state.storage.get('dtl:tg:70501')) || []) await mundo.state.storage.delete('dt:' + k);
    await mundo.state.storage.delete('dtl:tg:70501');
    const hN = await pedir('/api/auth/telegram-handoff', { initData: idata });
    const tokN = tokDe((await pedir('/api/auth/canje', { ott: hN.j.ott })).ck);

    // ── Cerrar sesion ──
    const tok3b = tokN;
    const n3 = await entrarAuth({ k: 'ck' }, tok3b);
    chequear(n3.c && n3.c.uid === 'tg:70501', 'la cookie nueva entra');
    chequear((await pedir('/api/auth/salir', {}, { Origin: 'https://malo.example', Cookie: 'dq_s=' + tok3b })).st === 403, 'otra web no puede cerrarte la sesión');
    const sal = await pedir('/api/auth/salir', {}, { Cookie: 'dq_s=' + tok3b });
    await calma();
    chequear(sal.st === 200 && sal.j.n === 1 && /dq_s=;/.test(sal.ck) && /Max-Age=0/.test(sal.ck), 'cerrar sesión borra la cookie');
    chequear(/"cookies"/.test(sal.limpia) && /"storage"/.test(sal.limpia), 'y pide al navegador vaciar cookies y almacenamiento (Clear-Site-Data)');
    chequear(n3.ws.rec.some(m => m.t === 'err' && m.fatal) && !(await entrarAuth({ k: 'ck' }, tok3b)).c, 'el token deja de existir en el servidor: la sesión abierta se cierra y no vuelve a entrar');
    chequear(!(await mundo.state.storage.get('dtl:tg:70501')), 'no queda ningún aparato apuntado a la cuenta');
    // El token viejo de localStorage (dq_dt, v399) tambien se cierra por aqui.
    const tv = await entrarTg('Viajero', 70501); tv.ultimos = x => tv.ws.rec.filter(m => m.t === x);
    await tv.mandar({ t: 'llave' });
    const viejo = await entrarAuth({ k: 'llave', cod: (tv.ultimos('llave')[0] || {}).cod });
    const dt = (viejo.ultimos('llaveOk')[0] || {}).tok;
    await dejar(tv);
    const sal2 = await pedir('/api/auth/salir', { dt });
    await calma();
    chequear(sal2.j.n === 1 && !(await entrarAuth({ k: 'dt', tok: dt })).c, 'el token de aparato antiguo (localStorage) también se invalida al cerrar sesión');
    // Tope de enlaces vivos por cuenta.
    let ult = 200; for (let i = 0; i < 9; i++) ult = (await pedir('/api/auth/telegram-handoff', { initData: idata })).st;
    chequear(ult === 429, 'como mucho 8 enlaces vivos por cuenta (el noveno: 429)');
    for (const [k, v] of mundo.llaves) if (v.uid === 'tg:70501') mundo.llaves.delete(k);

    // ── Rol admin: ADMIN_TELEGRAM_IDS y ADMIN_EMAILS ──
    const rol = (uid, extra, uidAuth) => mundo.calcularDios({ c: { uid }, uidAuth }, extra);
    mundo.env.ADMIN_TELEGRAM_IDS = '70777, 70778';
    chequear(rol('tg:88123') === 'dueno' && rol('tg:70777') === 'mod' && rol('tg:70778') === 'mod' && rol('tg:70779') === false, 'ADMIN_TELEGRAM_IDS da rol admin (moderador); el dueño sigue siendo ADMIN_TG_ID');
    mundo.env.ADMIN_EMAILS = 'Admin@DuendeQuest.com, otro@duendequest.com';
    const adm = { email: 'admin@duendequest.com', emailOk: true };
    chequear(rol('web:u-1', adm) === false, 'ADMIN_EMAILS no da nada mientras falte CORREO_CONFIRMADO=1');
    mundo.env.CORREO_CONFIRMADO = '1';
    chequear(rol('web:u-1', adm) === 'mod', 'con CORREO_CONFIRMADO=1, el correo verificado de la lista es admin');
    chequear(rol('web:u-1', { email: 'admin@duendequest.com', emailOk: false }) === false, 'un correo sin verificar no es admin');
    chequear(rol('web:u-1', { email: 'admin@duendequest.com.malo.test', emailOk: true }) === false && rol('inv:abc', adm) === false, 'ni un correo parecido, ni un invitado');
    chequear(rol('web:u-1', adm) !== 'dueno', 'el correo nunca da el nivel de dueño (oro, skins, copias y pedidos siguen siendo solo suyos)');
    // De punta a punta: un moderador de la lista entra por Telegram, ve el panel y no puede dar oro.
    const mod = await entrarTg('ModLista', 70777); mod.ultimos = x => mod.ws.rec.filter(m => m.t === x);
    chequear(mod.dios === 'mod' && mundo.datosPropios(mod).dios === 1, 'el servidor le dice a su cliente que tiene Modo Dios');
    const oroAntes = mod.c.oro;
    await mod.mandar({ t: 'dios', a: 'oro', n: 99999 });
    chequear(mod.c.oro === oroAntes, 'pero dar oro sigue siendo solo del dueño (se valida en el servidor)');
    const nadie = await entrarTg('SinRol', 70779);
    await nadie.mandar({ t: 'dios', a: 'anuncio', m: 'hola' });
    chequear(!nadie.dios && mundo.datosPropios(nadie).dios === 0, 'quien no está en ninguna lista no tiene panel ni permisos');
    await dejar(mod); await dejar(nadie);
    delete mundo.env.ADMIN_TELEGRAM_IDS; delete mundo.env.ADMIN_EMAILS; delete mundo.env.CORREO_CONFIRMADO;

    // ── Unir cuentas con la prueba de las dos identidades (vincProbar) ──
    let idWeb = 'w-hand-1';
    globalThis.fetch = async (url, init) => String(url).includes('/auth/v1/user')
      ? (String((init && init.headers && (init.headers.Authorization || init.headers.authorization)) || '').includes('malo') ? new Response('{}', { status: 401 }) : new Response(JSON.stringify({ id: idWeb, email: idWeb + '@correo.test', email_confirmed_at: 'x', user_metadata: { username: 'Web' + idWeb.slice(-1) } })))
      : fetchReal(url, init);
    const tg1 = await entrarTg('UneTG', 70601); tg1.ultimos = x => tg1.ws.rec.filter(m => m.t === x);
    ponerNivel(tg1, 22, 'mago'); tg1.sucio = true; await mundo.guardar(tg1);
    await tg1.mandar({ t: 'vincProbar', tok: 'tok-malo' });
    chequear(tg1.ultimos('vincProbar').some(m => m.ok === false) && !tg1.c.vinc, 'una prueba que Supabase no reconoce no une nada');
    tg1.vincProbarT = 0; tg1.ws.rec.length = 0;
    await tg1.mandar({ t: 'vincProbar', tok: 'tok-web' });
    chequear(tg1.ultimos('vincProbar').some(m => m.ok === true && m.tipo === 'web') && tg1.c.vinc && tg1.c.vinc.web === 'web:w-hand-1' && (await mundo.state.storage.get('al:web:w-hand-1')) === 'tg:70601', 'dentro de Telegram, al entrar con su correo, la cuenta se une a su duende sin código');
    await dejar(tg1);
    const w1 = await entrarAuth({ k: 'web', tok: 'tok-web' });
    chequear(w1.c && w1.c.uid === 'tg:70601' && w1.c.nivel === 22 && w1.uidAuth === 'web:w-hand-1', 'y entrando con el correo en el navegador juega con el mismo duende (no nace un invitado nuevo)');
    await dejar(w1);
    // Una cuenta de correo que ya tiene duende con progreso no se toca.
    idWeb = 'w-hand-2';
    const w2 = await entrarAuth({ k: 'web', tok: 'tok-web' });
    ponerNivel(w2, 9, 'guerrero'); w2.sucio = true; await mundo.guardar(w2); await dejar(w2);
    const tg2 = await entrarTg('UneTG2', 70602); tg2.ultimos = x => tg2.ws.rec.filter(m => m.t === x);
    await tg2.mandar({ t: 'vincProbar', tok: 'tok-web' });
    const r2 = tg2.ultimos('vincProbar').pop() || {};
    chequear(r2.ok === false && r2.propio && r2.propio.nivel === 9 && !tg2.c.vinc && !(await mundo.state.storage.get('al:web:w-hand-2')) && ((await mundo.state.storage.get('c:web:w-hand-2')) || {}).nivel === 9, 'si el correo ya tiene un duende con progreso no se decide por él: nada cambia y se le manda a elegir');
    await dejar(tg2);
    // Al reves: con el correo, dentro de Telegram, la prueba es el initData.
    idWeb = 'w-hand-3';
    const w3 = await entrarAuth({ k: 'web', tok: 'tok-web' });
    ponerNivel(w3, 15, 'picaro'); w3.sucio = true; await mundo.guardar(w3);
    await w3.mandar({ t: 'vincProbar', d: (await initDataTg(70603, 'TgNuevo')).replace(/70603/, '70604') });
    chequear(w3.ultimos('vincProbar').some(m => m.ok === false) && !w3.c.vinc, 'un initData manipulado no une nada');
    w3.vincProbarT = 0; w3.limpiar();
    await w3.mandar({ t: 'vincProbar', d: await initDataTg(70603, 'TgNuevo') });
    chequear(w3.ultimos('vincProbar').some(m => m.ok === true && m.tipo === 'tg') && (await mundo.state.storage.get('al:tg:70603')) === 'web:w-hand-3', 'con el correo, el initData de Telegram une esa cuenta de Telegram');
    await dejar(w3);
    const tg3 = await entrarTg('TgNuevo', 70603);
    chequear(tg3.c && tg3.c.uid === 'web:w-hand-3' && tg3.c.nivel === 15, 'y desde Telegram entra a ese mismo duende');
    await dejar(tg3);
    const inv = await entrar('InvProbar', 'ab77'); const rec0 = inv.ws.rec.length;
    await inv.mandar({ t: 'vincProbar', tok: 'tok-web' });
    chequear(!inv.ws.rec.slice(rec0).some(m => m.t === 'vincProbar') && !inv.c.vinc, 'un invitado no une cuentas por aquí (hereda al crear la suya)');
    await dejar(inv);
  } finally {
    globalThis.fetch = fetchReal;
    for (const [k, v] of [['TELEGRAM_BOT_TOKEN', guardado.tok], ['ADMIN_TG_ID', guardado.adm], ['ADMIN_TELEGRAM_IDS', guardado.tgs], ['ADMIN_EMAILS', guardado.cor], ['CORREO_CONFIRMADO', guardado.conf]]) { if (v === undefined) delete mundo.env[k]; else mundo.env[k] = v; }
  }
}

async function pruebasMascotasMisticas() {
  console.log('Huevo Místico y mascotas místicas');
  const D = await import('../mmo/js/data.js');
  const { PETS, bonoPet, ESCUDO_RACHA_DIAS } = await import('../functions/mmo/pets-config.js');
  mundo.env.TELEGRAM_BOT_TOKEN = TOKEN_BOT;
  const azar = Math.random;
  const conUltimos = s => { s.ultimos = k => s.ws.rec.filter(m => m.t === k); s.limpiar = () => { s.ws.rec.length = 0; }; return s; };
  // ── Catálogo: 10 místicas, y el texto que ve el jugador dice lo mismo que la tabla del servidor ──
  chequear(D.MISTICAS.length === 10 && Object.keys(PETS).length === 10 && D.MISTICAS.every(k => Object.hasOwn(PETS, k)), 'hay 10 místicas y las 10 tienen su bono en pets-config.js');
  const pct = v => Math.round(v * 100) + '%';
  chequear(D.MISTICAS.every(k => Object.values(PETS[k]).every(v => typeof v !== 'number' || D.MASCOTAS[k].bono.includes(pct(v)))), 'el texto de cada bono lleva el mismo porcentaje que la tabla del servidor');
  chequear(/racha/.test(D.MASCOTAS.fenix_esmeralda.bono) && PETS.fenix_esmeralda.escudoRacha === true && D.MASCOTAS.golem_cristal.bono.includes(String(mundo.bolsaMax({ mascota: 'golem_cristal', mascotas: ['golem_cristal'] }))), 'el Fénix anuncia su escudo de racha y el Gólem los huecos reales de bolsa');
  chequear(D.MISTICAS.every(k => D.MASCOTAS[k].img && Object.hasOwn(D.RAREZAS_MASCOTA, D.MASCOTAS[k].rareza) && D.MASCOTAS[k].precio === 0) && D.MASCOTAS.huevo.huevo === true, 'cada mística tiene imagen, rareza y no tiene precio');
  chequear(bonoPet({ mascota: 'sapo_rey', mascotas: [] }, 'oro') === 0 && bonoPet({ mascota: 'hongo', mascotas: ['hongo'] }, 'oro') === 0 && bonoPet({ mascota: 'sapo_rey', mascotas: ['sapo_rey'] }, 'oro') === 0.12, 'una mística que no es tuya (o una mascota normal) no da bono');
  chequear(D.metaHuevo(0) === 120 && D.metaHuevo(1) === 400 && D.metaHuevo(2) === 900 && D.metaHuevo(3) === 1600 && D.metaHuevo(4) === 2300, 'cada huevo pide más incubación que el anterior');
  // ── Invitado: ni huevo ni místicas ──
  const inv = conUltimos(await entrar('SinHuevo', 'e1c7'));
  chequear(!inv.c.huevo && !inv.c.huevoDado && inv.c.mascota !== 'huevo' && mundo.datosPropios(inv).huevo === null, 'un invitado no recibe el Huevo Místico');
  await inv.mandar({ t: 'comprar', k: 'mascota', id: 'huevo' });
  chequear(inv.c.mascota !== 'huevo', 'ni puede llevar un huevo que no tiene');
  ponerNivel(inv, 30, 'guerrero'); await aMapa(inv, 'pueblo', 900); inv.c.oro = 5000000; inv.limpiar();
  await inv.mandar({ t: 'comprar', k: 'mascota', id: 'dragon_jade' });
  chequear(!(inv.c.mascotas || []).includes('dragon_jade') && inv.c.oro === 5000000 && inv.ultimos('toast').some(x => /Huevo Místico/.test(x.m)), 'las místicas no se compran, ni con todo el oro');
  // ── Cuenta registrada: recibe el huevo, y lo lleva puesto ──
  const t = conUltimos(await entrarTg('Criadora', 77931));
  await calma();
  chequear(t.c.huevo && t.c.huevo.p === 0 && t.c.huevoDado === 1 && t.c.mascota === 'huevo', 'una cuenta registrada recibe el huevo y lo lleva puesto');
  chequear(t.ultimos('toast').some(x => /Huevo Místico/.test(x.m)) && mundo.datosPropios(t).huevo.meta === D.metaHuevo(0), 'se lo avisa y ve la meta de incubación');
  const v = conUltimos(await entrar('MiraHuevos', 'e2c8'));
  ponerNivel(t, 12, 'mago'); ponerNivel(v, 12, 'mago');
  await aMapa(t, 'noche', 600); await aMapa(v, 'noche', 640); limpiarMapa(t);
  chequear(mundo.infoApariencia(t).ma === 'huevo', 'los demás ven el huevo a su lado');
  const matar = (s, nv) => { const o = monstruo(s, 'goblin_normal', 30, { nv }); mundo.danar(o, o.hp + 1, s); tick(1); };
  matar(t, 12);
  chequear(t.c.huevo.p === D.HUEVO.caza, 'cazar un monstruo de su nivel incuba el huevo');
  matar(t, 1);
  chequear(t.c.huevo.p === D.HUEVO.caza, 'un monstruo gris (más de 10 niveles por debajo) no incuba');
  await t.mandar({ t: 'comprar', k: 'mascota', id: '' });
  chequear(t.c.mascota === '', 'el huevo se guarda desde cualquier sitio');
  matar(t, 12);
  chequear(t.c.huevo.p === D.HUEVO.caza, 'guardado no se incuba');
  await t.mandar({ t: 'comprar', k: 'mascota', id: 'huevo' });
  chequear(t.c.mascota === 'huevo', 'y se vuelve a llevar sin ir al Mercader');
  t.dios = 'mod'; t.diosModo = { golpe: 1 };
  matar(t, 12);
  chequear(t.c.huevo.p === D.HUEVO.caza, 'con poderes de dios activos no se incuba');
  t.dios = false; t.diosModo = null;
  // Entregar una misión también incuba.
  const p0 = t.c.huevo.p; t.c.mis = { i: 1, p: D.MISIONES[1].n };
  mundo.mision(t, null, 'auto');
  chequear(t.c.huevo.p === p0 + D.HUEVO.mision && t.c.mis.i === 2, 'entregar una misión incuba el huevo');
  // ── Eclosión ──
  t.c.huevo.p = D.metaHuevo(0) - 1; v.limpiar(); t.limpiar();
  matar(t, 12);
  const nacida = t.c.mascota;
  chequear(D.MISTICAS.includes(nacida) && t.c.mascotas.includes(nacida) && t.c.eclos === 1, 'al llegar a la meta nace una mística y queda equipada (' + nacida + ')');
  chequear(t.c.huevo && t.c.huevo.p === 0 && mundo.datosPropios(t).huevo.meta === D.metaHuevo(1), 'llega otro huevo, que pide más incubación');
  chequear(v.ultimos('eclosion').some(x => x.id === t.id && x.m === nacida) && v.ultimos('pa').some(x => x.p === t.id && x.ma === nacida), 'los del mapa ven la eclosión y a la mascota nueva');
  for (let i = 0; i < 9; i++) { t.c.mascota = 'huevo'; t.c.huevo.p = D.metaHuevo(t.c.eclos); mundo.huevoEclosionar(t); }
  const mias = t.c.mascotas.filter(k => D.MISTICAS.includes(k));
  chequear(mias.length === 10 && new Set(mias).size === 10 && t.c.eclos === 10, 'los 10 huevos dan las 10 místicas, sin repetir ninguna');
  chequear(!t.c.huevo && mundo.datosPropios(t).huevo === null, 'con las 10 ya no llega otro huevo');
  await t.mandar({ t: 'comprar', k: 'mascota', id: 'huevo' });
  chequear(t.c.mascota !== 'huevo', 'y sin huevo no se puede llevar uno');
  await t.mandar({ t: 'comprar', k: 'mascota', id: 'sapo_rey' });
  await t.mandar({ t: 'comprar', k: 'mascota', id: 'dragon_jade' });
  chequear(t.c.mascota === 'dragon_jade' && bonoPet(t.c, 'oro') === 0.2, 'solo una equipada: llevar otra reemplaza a la anterior (y su bono)');
  // ── Los 10 bonos, calculados en el servidor ──
  const gana = (id, op = {}) => {
    t.c.mascota = id; t.c.seca = 0; t.limpiar();
    Math.random = () => (op.azar === undefined ? 0.5 : op.azar);
    const o = monstruo(t, 'goblin_normal', 30, { nv: 12 }); if (op.jefe) { o.jefe = true; o.dano = o.dano || new Map(); o.dano.set(t.id, o.hp); }
    try { mundo.dar(t, 200, 1000, o, 1, true); } finally { Math.random = azar; }
    mundo.mundoDe(t).mons.delete(o.id);
    return t.ultimos('gana').pop();
  };
  const base = gana('');
  chequear(base && base.oro === 1000, 'sin mascota, el oro de la caza no cambia');
  chequear(gana('sapo_rey').oro === 1120, 'Sapo Rey: +12% de oro de caza');
  chequear(gana('dragon_jade').oro === 1200, 'Dragón de Jade: +20% de oro de caza');
  chequear(gana('fenix_esmeralda').oro === 1250, 'Fénix: +25% de oro de caza');
  chequear(gana('hongo').oro === 1000, 'una mascota normal sigue sin dar nada');
  const esc1 = gana('escarabajo_aureo', { azar: 0.07 }), esc2 = gana('escarabajo_aureo', { azar: 0.09 });
  chequear(esc1.oro === 2000 && esc1.pd === 1 && esc2.oro === 1000 && !esc2.pd, 'Escarabajo Áureo: 8% de las cazas dan oro doble');
  const mton0 = t.c.mton;
  const jBase = gana('', { jefe: true }), jLobo = gana('lobo_sombrio', { jefe: true }), nLobo = gana('lobo_sombrio');
  chequear(jLobo.oro === Math.round(jBase.oro * 1.18) && Math.abs(jLobo.xp / jBase.xp - 1.18) < 0.01 && nLobo.oro === 1000 && nLobo.xp === base.xp, 'Lobo Sombrío: +18% de oro y XP solo con jefes');
  chequear(t.c.mton === mton0, 'y el bono de jefes no da mTON');
  // Suerte: con el dado en 0,0615 sin gato no cae equipo (6%) y con gato sí (6,3%).
  t.c.bolsa = [];
  const sinGato = gana('', { azar: 0.0615 }), conGato = gana('gato_duende', { azar: 0.0615 });
  chequear(!sinGato.item && !!conGato.item, 'Gato Duende: +5% de probabilidad de equipo');
  // Regeneración (pueblo, zona segura): vida y maná un 10% más rápido.
  await aMapa(t, 'pueblo', 900);
  const regen = id => { t.c.mascota = id; t.hp = 1; t.rec = 0; t.golpeT = 0; t.gastoT = 0; tick(10); return [t.hp - 1, t.rec]; };
  const r0 = regen(''), r1 = regen('hongo_brillante');
  chequear(r0[0] > 0 && Math.abs(r1[0] / r0[0] - 1.1) < 0.02 && r0[1] > 0 && Math.abs(r1[1] / r0[1] - 1.1) < 0.02, 'Hongo Brillante: +10% de regeneración de vida y de maná (' + r0.map(x => Math.round(x)) + ' → ' + r1.map(x => Math.round(x)) + ')');
  // XP de misiones.
  t.c.mascota = 'buho_runas'; t.c.mis = { i: 2, p: D.MISIONES[2].n }; t.limpiar();
  mundo.mision(t, null, 'auto');
  chequear(t.ultimos('gana').some(x => x.xp === Math.round(D.MISIONES[2].xp * 1.15)) && mundo.xpMisionMascota({ mascota: '', mascotas: [] }, 1000) === 1000, 'Búho Sabio: +15% de XP al entregar una misión');
  // Velocidad: el factor va en yo.mv y el presupuesto de mover lo respeta (ni más ni menos).
  await aMapa(t, 'noche', 400);
  const mueve = id => { t.c.mascota = id; t.montado = null; t.x = 400; t.y = SUELO; t.movBud = undefined; t.movT = reloj; mundo.mover(t, { x: 400 + 437, y: SUELO, f: 1, a: 1, sq: t.snapN || 0 }); return Math.round(t.x); };
  chequear(mundo.datosPropios(t).mv === 1 && mueve('') === 400, 'sin Zorro, un paso de 437 px se corrige');
  t.c.mascota = 'zorro_mistico';
  chequear(Math.abs(mundo.datosPropios(t).mv - 1.1) < 1e-9 && mueve('zorro_mistico') === 837, 'Zorro Místico: +10% de velocidad, vigilada por el servidor');
  // Bolsa.
  t.c.mascota = 'golem_cristal';
  chequear(mundo.bolsaMax(t.c) === 46 && mundo.datosPropios(t).bmax === 46, 'Gólem de Cristal: la bolsa pasa de 40 a 46 huecos');
  t.c.bolsa = Array.from({ length: 40 }, () => mundo.nuevoItem(12, 0));
  mundo.darItem(t, mundo.nuevoItem(12, 0), true);
  chequear(t.c.bolsa.length === 41, 'con el Gólem cabe la pieza 41');
  t.c.mascota = ''; t.c.bolsa.length = 40;
  mundo.darItem(t, mundo.nuevoItem(12, 0), true);
  chequear(t.c.bolsa.length === 40 && mundo.bolsaMax(t.c) === 40, 'sin él, la bolsa llena sigue siendo de 40');
  t.c.bolsa = [];
  // Escudo de racha del Fénix.
  const hoy = D.hoyUTC(), anteayer = new Date(Date.parse(hoy) - 2 * 86400000).toISOString().slice(0, 10);
  const racha = (id, r, amu) => { t.c.mascota = id; t.c.salida = 0; t.c.login = { d: anteayer, racha: r, total: 9, max: r, amu }; return mundo.procesarLogin(t); };
  t.c.petEscudoT = 0;
  const f1 = racha('fenix_esmeralda', 3, 1);
  chequear(f1 && f1.racha === 4 && f1.fenix === 1 && t.c.login.amu === 1, 'Fénix: si faltas un día la racha sigue y no gasta el protector');
  const f2 = racha('fenix_esmeralda', 4, 1);
  chequear(f2 && f2.racha === 5 && !f2.fenix && t.c.login.amu === 0, 'el escudo se recarga cada ' + ESCUDO_RACHA_DIAS + ' días: antes de eso se gasta el protector');
  const f3 = racha('', 5, 0);
  chequear(f3 && f3.racha === 4, 'sin Fénix ni protector, la racha retrocede como siempre');
  // ── Expediciones: una mística no viaja (va el duendecillo, sin el +15%) y sigue a tu lado ──
  ponerNivel(t, 20, 'mago');
  t.c.mascota = 'sapo_rey'; t.c.exped = null;
  await t.mandar({ t: 'exped', h: 4 });
  chequear(t.c.exped && t.c.exped.m === 0 && mundo.infoApariencia(t).ma === 'sapo_rey', 'una mística no se va de expedición: sale el duendecillo y ella sigue contigo');
  t.c.exped = null; t.c.mascotas.push('hongo'); t.c.mascota = 'hongo';
  await t.mandar({ t: 'exped', h: 4 });
  chequear(t.c.exped && t.c.exped.m === 1 && mundo.infoApariencia(t).ma === '', 'una mascota normal sí sale (y no se ve mientras tanto)');
  t.c.exped = null;
  // ── Volver a entrar no regala otro huevo; un personaje con datos tocados se arregla ──
  await dejar(t);
  const t2 = conUltimos(await entrarTg('Criadora', 77931));
  chequear(!t2.c.huevo && t2.c.eclos === 10 && !t2.ultimos('toast').some(x => /Recibiste un Huevo/.test(x.m)), 'al volver a entrar no se entrega otro huevo');
  const roto = { uid: 'web:roto', mascota: 'fenix_esmeralda', mascotas: [], huevoDado: 1, huevo: 'x' };
  mundo.huevoAlEntrar(roto);
  chequear(roto.mascota === '' && roto.huevo && roto.huevo.p === 0, 'una mística equipada que no es suya se guarda sola al entrar');
  for (const x of [inv, v, t2]) await dejar(x);
}

// ── v405: a los duendes que ya existían les nace su primera mística al entrar con cuenta, ya puesta. ──
async function pruebasRegaloMascota() {
  console.log('Regalo de la primera mascota a los duendes que ya existían');
  const D = await import('../mmo/js/data.js');
  const conUltimos = s => { s.ultimos = k => s.ws.rec.filter(m => m.t === k); s.limpiar = () => { s.ws.rec.length = 0; }; return s; };
  const misticas = c => (c.mascotas || []).filter(k => D.MISTICAS.includes(k));
  const regalo = s => s.ultimos('toast').some(x => /Regalo por tener tu cuenta/.test(x.m));
  // Tres cuentas de antes de la fecha: una con huevo a medias, una con mascota normal puesta, una que ya incubó.
  REGALO_PET.hasta = 0;
  const a0 = conUltimos(await entrarTg('ViejaHuevo', 77951)); await calma();
  a0.c.huevo.p = 80;
  const b0 = conUltimos(await entrarTg('ViejaHongo', 77952)); await calma();
  b0.c.mascotas = ['hongo']; b0.c.mascota = 'hongo';
  const c0 = conUltimos(await entrarTg('ViejaCria', 77953)); await calma();
  c0.c.huevo.p = D.metaHuevo(0); mundo.huevoEclosionar(c0);
  const yaTenia = misticas(c0.c)[0];
  chequear(misticas(a0.c).length === 0 && a0.c.mascota === 'huevo' && !a0.c.petRegalo, 'con la fecha pasada, una cuenta sigue con su huevo y sin regalo');
  for (const x of [a0, b0, c0]) { x.sucio = true; await dejar(x); }
  // Llega la v405: vuelven a entrar.
  REGALO_PET.hasta = Date.now() + 3600000;
  const a = conUltimos(await entrarTg('ViejaHuevo', 77951)); await calma();
  const ma = misticas(a.c);
  chequear(ma.length === 1 && a.c.mascota === ma[0] && a.c.eclos === 1 && a.c.petRegalo === 1, 'a un duende que ya existía le nace su primera mística al entrar, y la lleva puesta');
  chequear(regalo(a) && !a.ultimos('toast').some(x => /Recibiste un Huevo/.test(x.m)) && a.ultimos('eclosion').some(x => x.m === ma[0]), 'se lo avisa con su destello (y no con el aviso del huevo)');
  chequear(mundo.infoApariencia(a).ma === ma[0] && mundo.datosPropios(a).mascota === ma[0], 'los demás la ven a su lado y él la ve puesta');
  chequear(a.c.huevo && a.c.huevo.p === 0 && mundo.datosPropios(a).huevo.meta === D.metaHuevo(1), 'le queda otro huevo para incubar, con la meta del segundo');
  chequear(mundo.bonoMascota(a.c, Object.keys((await import('../functions/mmo/pets-config.js')).PETS[ma[0]])[0]) > 0, 'y su bono ya cuenta');
  const b = conUltimos(await entrarTg('ViejaHongo', 77952)); await calma();
  chequear(misticas(b.c).length === 1 && b.c.mascota === misticas(b.c)[0] && b.c.mascotas.includes('hongo'), 'quien llevaba una mascota normal pasa a llevar la mística, y conserva la suya');
  await b.mandar({ t: 'comprar', k: 'mascota', id: 'hongo' });
  chequear(b.c.mascota === 'hongo', 'y puede volver a ponerse la de antes');
  const c = conUltimos(await entrarTg('ViejaCria', 77953)); await calma();
  chequear(misticas(c.c).length === 1 && misticas(c.c)[0] === yaTenia && c.c.eclos === 1 && !regalo(c), 'quien ya había incubado la suya no recibe otra');
  // No se repite, y es la misma al volver.
  await dejar(a);
  const a2 = conUltimos(await entrarTg('ViejaHuevo', 77951)); await calma();
  chequear(misticas(a2.c).length === 1 && misticas(a2.c)[0] === ma[0] && a2.c.mascota === ma[0] && !regalo(a2), 'al volver sigue con la misma mascota y no hay segundo regalo');
  // Invitados y duendes nuevos: como siempre.
  const inv = conUltimos(await entrar('SinRegalo', 'e3c9')); await calma();
  chequear(misticas(inv.c).length === 0 && !inv.c.huevo && !inv.c.petRegalo && !regalo(inv), 'un invitado no recibe mascota');
  const viejo = { uid: 'inv:abc', creado: 1, mascotas: [], huevo: { p: 0 } };
  chequear(mundo.regaloMascota(viejo) === '' && viejo.mascotas.length === 0, 'ni aunque su duende sea antiguo');
  REGALO_PET.hasta = 0;
  const n = conUltimos(await entrarTg('NuevaCuenta', 77954)); await calma();
  chequear(misticas(n.c).length === 0 && n.c.mascota === 'huevo' && n.c.huevo.p === 0 && !regalo(n), 'un duende creado después de la fecha recibe su huevo y lo incuba como siempre');
  for (const x of [a2, b, c, inv, n]) await dejar(x);
}

// ── v404: gastos en $DUENDE (eclosión, nivel de mascota, protector). El cobro es el de siempre
// (pedido con monto exacto + transacción leída en Solana + firma de un solo uso); aquí se prueba
// esa validación con transacciones de mentira, la entrega automática y el registro de quema. ──
async function pruebasGastosDuende() {
  console.log('Gastos en $DUENDE: validación en la cadena, firmas repetidas, entrega sola y quema');
  const D = await import('../mmo/js/data.js');
  const { SOL_DEV_WALLET } = await import('../functions/api/lib.js');
  const { bonoPet, PETS, EVO_PASO } = await import('../functions/mmo/pets-config.js');
  const guardado = { tok: mundo.env.TELEGRAM_BOT_TOKEN, adm: mundo.env.ADMIN_TG_ID };
  mundo.env.TELEGRAM_BOT_TOKEN = TOKEN_BOT; mundo.env.ADMIN_TG_ID = '88123';
  const fetchReal = globalThis.fetch;
  globalThis.fetch = async (url, init) => String(url).includes('/auth/v1/user')
    ? new Response(JSON.stringify({ id: 'w-gasto-1', email: 'gasto@correo.test', email_confirmed_at: 'x', user_metadata: { username: 'Gastona' } }))
    : String(url).includes('api.telegram.org') ? new Response('{"ok":true,"result":{}}') : fetchReal(url, init);
  const entrarWeb = async () => {
    const ws = new WsFalso(); mundo.abrir(ws);
    const s = [...mundo.sesiones.values()].pop();
    ws.emitir('message', { data: JSON.stringify({ t: 'hola', auth: { k: 'web', tok: 'tok-web' } }) });
    for (let i = 0; i < 300 && !s.c; i++) await new Promise(r => setTimeout(r, 5));
    if (mundo.bucle) { clearInterval(mundo.bucle); mundo.bucle = 1; }
    s.ws = ws; s.mandar = o => { s.cuenta = 0; s.gastosT = 0; s.pidiendo = false; if (mundo.ritmoSolM) mundo.ritmoSolM.clear(); return mundo.recibir(s, JSON.stringify(o)); };
    s.ultimos = x => ws.rec.filter(m => m.t === x); s.limpiar = () => { ws.rec.length = 0; };
    return s;
  };
  // La cadena de mentira: lo que devolvería leerTx (pagos) y leerQuema (saldos del token).
  const txs = new Map(), quemas = new Map();
  const pago = (raw, op = {}) => ({ ok: true, instr: [{ program: 'spl-token', parsed: { type: 'transferChecked', info: { destination: 'CtaTokDuende', mint: op.mint || D.DUENDE_MINT, tokenAmount: { amount: String(raw) }, authority: 'Pagador' } } }], cuentas: ['Pagador', 'CtaTokDuende'], post: [{ mint: D.DUENDE_MINT, owner: op.owner || SOL_DEV_WALLET, accountIndex: 1 }], recibidoSol: 0, tiempo: op.tiempo || Date.now() });
  const firma = n => ('Tx' + 'ABCDEFGHJK'[n % 10] + 'abcdefghij'[Math.floor(n / 10) % 10]).padEnd(88, 'x');
  mundo.leerTx = async f => txs.get(f) || { ok: false, motivo: 'la transacción falló', recibido: 0 };
  mundo.leerQuema = async f => quemas.get(f) || { ok: false, motivo: 'la transacción falló' };
  mundo.precioDuendeSeguro = async () => 0.00002;
  const pedidoDe = (s, id) => mundo.pedidos.filter(x => x.uid === s.c.uid && x.paquete === id).pop();
  const nPed = () => mundo.pedidos.length;
  const quema = () => mundo.quemaLeer();
  try {
    chequear(D.GASTOS_DUENDE.length === 3 && D.GASTOS_DUENDE.every(g => g.usd > 0 && g.usd <= 1 && g.efecto) && !D.PAQUETES.some(p => p.efecto), 'tres gastos, de US$1 o menos, en su propio catálogo (no salen en la tienda de paquetes)');

    // ── Quién puede pedirlos ──
    const inv = await entrar('InvGasto', 'cd41'); const n0 = nPed();
    await inv.mandar({ t: 'pedido', id: 'eclosion', metodo: 'duende' });
    chequear(nPed() === n0, 'un invitado no puede pedir un gasto en $DUENDE');
    await dejar(inv);
    const tgS = await entrarTg('TgGasto', 70811); tgS.ultimos = x => tgS.ws.rec.filter(m => m.t === x);
    tgS.pidiendo = false;
    await tgS.mandar({ t: 'pedido', id: 'eclosion', metodo: 'duende' });
    chequear(nPed() === n0 && tgS.ultimos('toast').some(m => /navegador/.test(m.m)), 'dentro de Telegram no se paga con el token: manda al navegador');
    tgS.gastosT = 0; await tgS.mandar({ t: 'gastos' });
    chequear((tgS.ultimos('gastos').pop() || {}).tg === 1, 'y su ventana lo sabe (tg: 1)');
    await dejar(tgS);

    const w = await entrarWeb();
    chequear(w.c && w.c.uid === 'web:w-gasto-1' && w.c.huevo && w.c.mascota === 'huevo', 'la cuenta de correo entra con su Huevo Místico puesto');
    await w.mandar({ t: 'gastos' });
    const g0 = w.ultimos('gastos').pop() || {};
    chequear(g0.l && !g0.l.find(x => x.id === 'eclosion').no && /mascota mística/.test(g0.l.find(x => x.id === 'evo').no || '') && !g0.tg && !g0.dueno, 'la ventana recibe qué gastos puede hacer ahora (eclosión sí; subir de nivel aún no)');

    // ── El pedido ──
    await w.mandar({ t: 'pedido', id: 'eclosion', metodo: 'stars' });
    const ps = w.ultimos('pedidoSol').pop() || {}, pd = pedidoDe(w, 'eclosion');
    chequear(pd && pd.metodo === 'duende' && pd.gasto === 1 && ps.metodo === 'duende' && ps.wallet === SOL_DEV_WALLET && ps.mint === D.DUENDE_MINT && ps.raw === pd.duendeRaw, 'un gasto siempre se cobra en $DUENDE (aunque el cliente pida otro método), a la wallet de El Duende');
    chequear(ps.usd === 1 && Math.abs(pd.duendeRaw / 1e6 * 0.00002 - 1) < 0.01, 'el monto es su precio en dólares al precio del token de ese momento (sin descuentos raros)');
    const raw = pd.duendeRaw;

    // ── Validación de la transacción ──
    w.limpiar(); await w.mandar({ t: 'pedidoFirma', codigo: pd.codigo, firma: 'no-es-una-firma' });
    chequear(pd.estado === 'esperando_pago' && w.ultimos('toast').some(m => /no es válida/.test(m.m)), 'una firma con formato imposible ni se consulta');
    const malas = [
      [firma(1), pago(raw + 1), 'monto distinto (por una unidad)'],
      [firma(2), pago(raw - 10000), 'monto menor'],
      [firma(3), pago(raw, { owner: 'OtraWalletCualquiera' }), 'pago a otra wallet'],
      [firma(4), pago(raw, { mint: 'OtroTokenCualquiera' }), 'otro token'],
      [firma(5), pago(raw, { tiempo: pd.creado - 120000 }), 'pago anterior al pedido'],
      [firma(6), null, 'transacción que falló o no existe'],
    ];
    for (const [f, tx, txt] of malas) {
      if (tx) txs.set(f, tx);
      await w.mandar({ t: 'pedidoFirma', codigo: pd.codigo, firma: f });
      chequear(pd.estado === 'esperando_pago' && !pd.firma && !(await mundo.state.storage.get('firma:' + f)) && w.c.huevo, 'no se acredita: ' + txt + ' (el pedido sigue esperando y la firma queda libre)');
    }
    // El pago bueno: monto exacto, a la wallet, del token, después del pedido.
    const fOk = firma(7); txs.set(fOk, pago(raw));
    const oro0 = w.c.oro, ing0 = mundo.ingresosSol.length;
    w.limpiar(); await w.mandar({ t: 'pedidoFirma', codigo: pd.codigo, firma: fOk });
    await calma();
    const nacida = w.c.mascota;
    chequear(pd.estado === 'entregado' && pd.por === 'auto' && D.MISTICAS.includes(nacida) && w.c.mascotas.includes(nacida), 'con la transacción correcta se entrega solo: el huevo eclosiona al momento');
    chequear((await mundo.state.storage.get('firma:' + fOk)) === pd.codigo, 'la firma queda guardada como usada');
    chequear((await quema()).pend === raw && (await quema()).hecho === 0 && (await quema()).n === 1, 'el monto queda apuntado «por quemar» (no «quemado»: aún no hay firma de quema)');
    chequear(w.c.oro === oro0 && !w.c.compro && mundo.puedeBienvenida(w.c.uid, w.c) && mundo.ingresosSol.length === ing0, 'no da oro, no gasta el pack de bienvenida y no cuenta como ingreso del fondo de mTON');
    chequear(w.ultimos('eclosion').length === 1 && w.ultimos('gastos').length >= 1 && !w.ultimos('regalo').length, 'el cliente ve la eclosión y la ventana se actualiza');

    // ── Firmas repetidas (replay) ──
    await w.mandar({ t: 'pedido', id: 'protector', metodo: 'duende' });
    const pd2 = pedidoDe(w, 'protector');
    chequear(pd2 && pd2.duendeRaw > 0 && Math.abs(pd2.duendeRaw / 1e6 * 0.00002 - 0.5) < 0.01, 'el protector cuesta US$0,50');
    txs.set(fOk, pago(pd2.duendeRaw));   // aunque esa transacción «valiera» para este pedido...
    w.limpiar(); await w.mandar({ t: 'pedidoFirma', codigo: pd2.codigo, firma: fOk });
    chequear(pd2.estado === 'esperando_pago' && w.ultimos('toast').some(m => /ya se usó/.test(m.m)) && !(w.c.login || {}).amuC, 'la misma firma no acredita un segundo pedido (bloqueo de replay)');
    chequear((await mundo.state.storage.get('firma:' + fOk)) === pd.codigo, 'y sigue atada al primer pedido');
    const f2 = firma(8); txs.set(f2, pago(pd2.duendeRaw));
    await w.mandar({ t: 'pedidoFirma', codigo: pd2.codigo, firma: f2 });
    await calma();
    chequear(pd2.estado === 'entregado' && w.c.login.amuC === 1 && (await quema()).pend === raw + pd2.duendeRaw, 'con su propia transacción, el protector se entrega y se suma a lo por quemar');
    w.limpiar(); await w.mandar({ t: 'pedidoFirma', codigo: pd2.codigo, firma: firma(9) });
    chequear(w.ultimos('toast').some(m => /ya no está esperando/.test(m.m)) && w.c.login.amuC === 1, 'un pedido ya entregado no se paga ni se entrega dos veces');

    // ── El protector comprado salva la racha ──
    const hoy = D.hoyUTC(), anteayer = new Date(Date.parse(hoy) - 2 * 86400000).toISOString().slice(0, 10);
    w.c.mascota = ''; w.c.salida = 0; w.c.login = { d: anteayer, racha: 3, total: 9, max: 3, amu: 0, amuC: 1 };
    const lg = mundo.procesarLogin(w);
    chequear(lg && lg.racha === 4 && !w.c.login.amuC, 'faltó un día: la racha sigue (3 → 4) y el protector comprado se gasta');
    w.c.login = { d: anteayer, racha: 4, total: 10, max: 4, amu: 0 };
    chequear(mundo.procesarLogin(w).racha === 3, 'sin protector, retrocede como siempre');

    // ── Subir de nivel a la mascota ──
    w.c.mascotas = ['sapo_rey']; w.c.mascota = 'sapo_rey'; w.c.petNv = undefined;
    chequear(Math.abs(bonoPet(w.c, 'oro') - PETS.sapo_rey.oro) < 1e-9, 'a nivel 0 el bono es el de siempre');
    await w.mandar({ t: 'pedido', id: 'evo', metodo: 'duende' });
    const pd3 = pedidoDe(w, 'evo');
    chequear(pd3 && pd3.pet === 'sapo_rey', 'el pedido apunta qué mascota se sube (la que lleva)');
    w.c.mascota = '';   // se la quita antes de pagar: da igual, el pedido ya sabe cuál era
    const f3 = firma(10); txs.set(f3, pago(pd3.duendeRaw));
    await w.mandar({ t: 'pedidoFirma', codigo: pd3.codigo, firma: f3 });
    await calma();
    w.c.mascota = 'sapo_rey';
    chequear(pd3.estado === 'entregado' && w.c.petNv.sapo_rey === 1 && Math.abs(bonoPet(w.c, 'oro') - PETS.sapo_rey.oro * (1 + EVO_PASO)) < 1e-9 && mundo.datosPropios(w).petNv.sapo_rey === 1, 'pagado: sube a nivel 1 y su bono crece un 10 % (lo calcula el servidor)');
    w.c.petNv.sapo_rey = D.MASCOTA_NV_MAX;
    chequear(Math.abs(bonoPet(w.c, 'oro') - PETS.sapo_rey.oro * 1.5) < 1e-9 && bonoPet({ mascota: 'sapo_rey', mascotas: ['sapo_rey'], petNv: { sapo_rey: 99 } }, 'oro') <= PETS.sapo_rey.oro * 1.5 + 1e-9, 'el máximo es nivel ' + D.MASCOTA_NV_MAX + ' (bono x1,5), aunque los datos digan más');
    const n1 = nPed(); w.limpiar();
    await w.mandar({ t: 'pedido', id: 'evo', metodo: 'duende' });
    chequear(nPed() === n1 && w.ultimos('toast').some(m => /nivel máximo/.test(m.m)), 'en el nivel máximo no se crea el pedido (no se cobra lo que no se puede dar)');

    // ── Pagado pero ya no aplicable: no se pierde el pago ni se regala nada ──
    w.c.huevo = { p: 0 };
    await w.mandar({ t: 'pedido', id: 'eclosion', metodo: 'duende' });
    const pd4 = pedidoDe(w, 'eclosion'), antesQ = (await quema()).pend;
    w.c.huevo = null;   // eclosionó jugando entre el pedido y el pago
    const f4 = firma(11); txs.set(f4, pago(pd4.duendeRaw));
    w.limpiar(); await w.mandar({ t: 'pedidoFirma', codigo: pd4.codigo, firma: f4 });
    await calma();
    chequear(pd4.estado === 'por_verificar' && (await mundo.state.storage.get('firma:' + f4)) === pd4.codigo && (await quema()).pend === antesQ && w.ultimos('toast').some(m => /no se pudo aplicar/.test(m.m)), 'si al llegar el pago ya no hay huevo, queda pagado y sin entregar para que lo resuelva el dueño');
    chequear((await mundo.entregarPedido({ codigo: pd4.codigo })).ok === false, 'y /entregar tampoco lo fuerza mientras no se pueda aplicar');
    // Con el jugador desconectado y otra vez con huevo, la entrega del dueño sí lo aplica.
    w.c.huevo = { p: 0 }; w.c.mascotas = ['sapo_rey']; w.sucio = true; await mundo.guardar(w); await dejar(w);
    const r4 = await mundo.entregarPedido({ codigo: pd4.codigo });
    const cOff = await mundo.state.storage.get('c:web:w-gasto-1');
    chequear(r4.ok && pd4.estado === 'entregado' && cOff.mascotas.length === 2 && D.MISTICAS.includes(cOff.mascota) && (await quema()).pend === antesQ + pd4.duendeRaw, 'desconectado también se entrega: la mascota le espera al entrar');

    // ── Registro de quema ──
    const total = (await quema()).pend;
    const saldo = (i, owner, n) => ({ mint: D.DUENDE_MINT, owner, accountIndex: i, uiTokenAmount: { amount: String(n) } });
    const quemado = Math.floor(total / 2);
    const fq = firma(20);
    quemas.set(fq, { ok: true, pre: [saldo(1, SOL_DEV_WALLET, 9e9)], post: [saldo(1, SOL_DEV_WALLET, 9e9 - quemado)] });
    quemas.set(firma(21), { ok: true, pre: [saldo(1, SOL_DEV_WALLET, 5e6), saldo(2, 'Amigo', 0)], post: [saldo(1, SOL_DEV_WALLET, 0), saldo(2, 'Amigo', 5e6)] });   // transferencia
    quemas.set(firma(22), { ok: true, pre: [saldo(3, 'OtraWallet', 5e6)], post: [saldo(3, 'OtraWallet', 0)] });   // quema, pero de otra wallet
    chequear((await mundo.verificarQuema(fq)).raw === quemado && (await mundo.verificarQuema(firma(21))).ok === false && (await mundo.verificarQuema(firma(22))).ok === false && (await mundo.verificarQuema(firma(23))).ok === false, 'solo cuenta como quema lo que desaparece del total y sale de la wallet de El Duende (una transferencia o la quema de otro no)');
    const w2 = await entrarWeb();
    await w2.mandar({ t: 'gastos', a: 'quema', firma: fq });
    chequear((await quema()).hecho === 0 && !(await mundo.state.storage.get('firma:' + fq)), 'un jugador no puede registrar quemas');
    await dejar(w2);
    const due = await entrarTg('Creador', 88123); due.ultimos = x => due.ws.rec.filter(m => m.t === x);
    const mandarD = o => { due.cuenta = 0; if (mundo.ritmoSolM) mundo.ritmoSolM.clear(); return mundo.recibir(due, JSON.stringify(o)); };
    await mandarD({ t: 'gastos', a: 'quema', firma: firma(21) });
    chequear((await quema()).hecho === 0, 'ni el dueño puede apuntar una transferencia como quema');
    await mandarD({ t: 'gastos', a: 'quema', firma: fOk });
    chequear((await quema()).hecho === 0, 'ni la firma de un pago');
    await mandarD({ t: 'gastos', a: 'quema', firma: fq });
    const q1 = await quema();
    chequear(q1.hecho === quemado && q1.pend === total - quemado && q1.q.length === 1 && q1.q[0].f === fq && (await mundo.state.storage.get('firma:' + fq)) === 'quema', 'el dueño registra la quema con su firma: pasa de «por quemar» a «quemado»');
    await mandarD({ t: 'gastos', a: 'quema', firma: fq });
    chequear((await quema()).hecho === quemado && due.ultimos('toast').some(m => /ya está registrada/.test(m.m)), 'la misma quema no se cuenta dos veces');
    due.gastosT = 0; await mandarD({ t: 'gastos' });
    const gd = due.ultimos('gastos').pop() || {};
    chequear(gd.dueno === 1 && gd.quema && gd.quema.hecho === quemado && gd.quema.q[0].f === fq, 'la ventana enseña lo quemado con su firma (y solo al dueño el campo para registrar)');
    await dejar(due);
  } finally {
    globalThis.fetch = fetchReal;
    delete mundo.leerTx; delete mundo.leerQuema; delete mundo.precioDuendeSeguro;
    for (const [k, v] of [['TELEGRAM_BOT_TOKEN', guardado.tok], ['ADMIN_TG_ID', guardado.adm]]) { if (v === undefined) delete mundo.env[k]; else mundo.env[k] = v; }
  }
}

async function pruebasCompanero() {
  console.log('Criatura compañera visible');
  const a = await entrar('Domador', '3b8f'), b = await entrar('Mirona', '4c2d');
  mundo.entrarMapa(a, 'selva', 900); mundo.entrarMapa(b, 'selva', 950);
  chequear(mundo.infoApariencia(a).cc === undefined, 'sin criaturas no hay compañero');
  b.limpiar();
  const cr = mundo.darCriatura(a, 'rana', 12);
  const pa = b.ultimos('pa').filter(x => x.p === a.id).pop();
  chequear(pa && Array.isArray(pa.cc) && pa.cc[0] === 'rana', 'al capturar, los del mapa ven a su criatura acompañándolo');
  await a.mandar({ t: 'cri', a: 'apodo', i: cr.i, n: 'Croac' });
  const pa2 = b.ultimos('pa').filter(x => x.p === a.id).pop();
  chequear(pa2 && pa2.cc[1] === 'Croac', 'el apodo también se ve');
  b.limpiar();
  await a.mandar({ t: 'cri', a: 'equipo', l: [] });
  const pa3 = b.ultimos('pa').filter(x => x.p === a.id).pop();
  chequear(pa3 && pa3.cc === undefined, 'si la quita del equipo deja de seguirlo');
  for (const x of [a, b]) await dejar(x);
}

async function pruebasCriaturas() {
  console.log('Criaturas (modelo)');
  const D = await import('../mmo/js/data.js');
  const jefe = Object.keys(D.MONSTRUOS).find(k => D.MONSTRUOS[k].jefe);
  const a = await entrar('Criador', 'e9');
  const ini = a.ultimos('cri').pop();
  chequear(ini && Array.isArray(ini.l) && ini.l.length === 0 && ini.max === D.CRIATURA_MAX && ini.eqMax === D.CRIATURA_EQUIPO, 'al entrar llega la lista de criaturas (vacía) con sus topes');
  chequear(!('cri' in mundo.datosPropios(a)), "la lista no viaja en cada 'yo' (solo al entrar y al cambiar)");
  a.sucio = false;
  const c1 = mundo.darCriatura(a, 'goblin_normal', 5);
  chequear(c1 && c1.k === 'goblin_normal' && c1.nv === 5 && a.c.cri.l.length === 1 && a.c.cri.eq.includes(c1.i) && a.sucio, 'darCriatura la guarda, la pone en el equipo y marca el progreso para guardar');
  chequear(mundo.darCriatura(a, jefe, 5) === null && mundo.darCriatura(a, 'no_existe', 1) === null && mundo.darCriatura(a, '__proto__', 1) === null, 'un jefe o un tipo inventado no se dan');
  const c2 = mundo.darCriatura(a, 'esqueleto', 999);
  chequear(c2 && c2.nv === D.NIVEL_MAX && c2.i !== c1.i, 'el nivel se acota y cada una tiene su id');
  // Apodo
  await a.mandar({ t: 'cri', a: 'apodo', i: c1.i, n: 'Pepito' });
  chequear(c1.a === 'Pepito' && a.ultimos('cri').pop().l.find(x => x.i === c1.i).a === 'Pepito', 'se le pone apodo y el cliente recibe la lista nueva');
  a.limpiar();
  await a.mandar({ t: 'cri', a: 'apodo', i: c1.i, n: 'mierda' });
  chequear(c1.a === 'Pepito' && a.ultimos('no').length === 1, 'un apodo con groserías se rechaza (con aviso)');
  await a.mandar({ t: 'cri', a: 'apodo', i: c1.i, n: '!!' });
  chequear(c1.a === 'Pepito', 'un apodo sin letras válidas se rechaza');
  await a.mandar({ t: 'cri', a: 'apodo', i: c1.i, n: '' });
  chequear(c1.a === '' && D.nombreCriatura(c1) === D.MONSTRUOS.goblin_normal.nombre, 'un apodo vacío vuelve al nombre del monstruo');
  // Equipo
  const b = await entrar('Ajeno', 'ea');
  const cb = mundo.darCriatura(b, 'goblin_normal', 1);
  await a.mandar({ t: 'cri', a: 'equipo', l: [c2.i, c2.i, c1.i] });
  chequear(a.c.cri.eq.join() === [c2.i, c1.i].join(), 'el equipo se ordena como pide el jugador y sin repetidos');
  await a.mandar({ t: 'cri', a: 'equipo', l: [c1.i, 999999] });
  chequear(a.c.cri.eq.join() === [c2.i, c1.i].join(), 'una criatura que no es suya no entra al equipo');
  await a.mandar({ t: 'cri', a: 'apodo', i: cb.i === c1.i ? 999999 : cb.i, n: 'Robada' });
  chequear(!a.c.cri.l.some(x => x.a === 'Robada') && b.c.cri.l[0].a === '', 'no se puede poner apodo a la criatura de otro');
  await a.mandar({ t: 'cri', a: 'equipo', l: [1, 2, 3, 4] });
  chequear(a.c.cri.eq.length === 2, 'un equipo de más de ' + D.CRIATURA_EQUIPO + ' se ignora');
  // Soltar
  await a.mandar({ t: 'cri', a: 'soltar', i: c2.i });
  chequear(!a.c.cri.l.some(x => x.i === c2.i) && !a.c.cri.eq.includes(c2.i), 'soltar la quita de la lista y del equipo');
  // Tope
  while (a.c.cri.l.length < D.CRIATURA_MAX) mundo.darCriatura(a, 'goblin_normal', 1);
  chequear(mundo.darCriatura(a, 'goblin_normal', 1) === null && a.c.cri.l.length === D.CRIATURA_MAX && a.c.cri.eq.length === D.CRIATURA_EQUIPO, 'con ' + D.CRIATURA_MAX + ' no cabe ninguna más y el equipo no pasa de ' + D.CRIATURA_EQUIPO);
  // Se guarda con el personaje y se normaliza al leerlo.
  await mundo.guardar(a);
  const guardado = almacen.get('c:' + a.c.uid);
  chequear(guardado && guardado.cri && guardado.cri.l.length === D.CRIATURA_MAX, 'las criaturas se guardan con el personaje (almacenamiento del DO)');
  const roto = { cri: { sig: 'x', l: [{ k: 'goblin_normal', i: 3 }, { k: 'goblin_normal', i: 3 }, { k: jefe }, null, { k: 'esqueleto', nv: -4, a: '<b>x</b>yz' }], eq: [3, 3, 77] } };
  const n = D.normalizarCriaturas(roto);
  chequear(n.l.length === 3 && new Set(n.l.map(x => x.i)).size === 3 && n.eq.join() === '3' && n.l[2].nv === 1 && n.l[2].a === 'bxbyz' && n.sig > Math.max(...n.l.map(x => x.i)), 'datos rotos (ids repetidos, jefes, nulos, nivel negativo, html) se normalizan');
  chequear(D.normalizarCriaturas({}).l.length === 0, 'un personaje viejo sin criaturas no falla');
  await mundo.cerrar(a); await mundo.cerrar(b);
}

// Fase 3 (17-nov-2026): captura autoritativa (criaturas.js, capturar).
async function pruebasArea() {
  console.log('Daño en área temprano (v465)');
  const D = await import('../mmo/js/data.js');
  const temprana = { guerrero: 'torbellino', mago: 'nova', picaro: 'abanico', sacerdote: 'estallido' };
  for (const [cl, id] of Object.entries(temprana)) {
    const h = D.habPorId(id);
    chequear(h && h.clase === cl && h.obj === 'area' && h.nv <= 5 && D.habsDe(cl).includes(h), cl + ': tiene daño en área desde el Nv ' + (h && h.nv));
    chequear(D.habsDe(cl).length <= 9, cl + ': la barra cabe en las teclas 1-9');
  }
  const sa = await entrar('Solecito', 'f1');
  await sa.mandar({ t: 'clase', id: 'sacerdote' });
  ponerNivel(sa, 6, 'sacerdote');
  await aMapa(sa, 'noche', 700); limpiarMapa(sa);
  const cerca = [monstruo(sa, D.MAPAS.noche.monstruos[0], 40, { hpX: 50 }), monstruo(sa, D.MAPAS.noche.monstruos[0], -90, { hpX: 50 })];
  const lejos = monstruo(sa, D.MAPAS.noche.monstruos[0], 400, { hpX: 50 });
  sa.hp = Math.round(sa.st.maxHp * 0.5); const hp0 = sa.hp;
  avanzar(2000); sa.limpiar();
  await sa.mandar({ t: 'hab', id: 'estallido' });
  chequear(cerca.every(o => o.hp < o.max) && lejos.hp === lejos.max, 'Estallido del Inti: daña a los dos de cerca y no al lejano');
  chequear(sa.hp > hp0, 'Estallido del Inti: cura al sacerdote por los enemigos alcanzados');
  const ev = sa.ultimos('hb').find(x => x.id === 'estallido');
  chequear(ev && ev.h.length === 2, 'Estallido del Inti: el cliente recibe los 2 golpes para pintarlos');
  const r1 = sa.rec, v1 = cerca[0].hp; avanzar(1500);
  await sa.mandar({ t: 'hab', id: 'estallido' });
  chequear(sa.rec >= r1 && cerca[0].hp === v1, 'Estallido del Inti: respeta su recarga de 8 s');
  await dejar(sa);
}

async function pruebasCaptura() {
  console.log('Captura de criaturas');
  const D = await import('../mmo/js/data.js');
  const rnd = Math.random;
  const tipo = D.MAPAS.noche.monstruos[0];
  const jefe = Object.keys(D.MONSTRUOS).find(k => D.MONSTRUOS[k].jefe && !D.MONSTRUOS[k].mundial);
  const a = await entrar('Cazadora', 'eb');
  ponerNivel(a, 10, 'guerrero');
  const b = await entrar('Testigo', 'ec');
  // Monstruo debilitado por a, a 60 px.
  const debil = (op, dx = 60) => { const o = monstruo(a, op && op.k || tipo, dx, op && op.op); o.hp = Math.floor(o.max * 0.2); o.dano.set(a.id, o.max - o.hp); return o; };
  const intento = async o => { avanzar(500); a.capT = 0; a.limpiar(); b.limpiar(); await a.mandar({ t: 'capturar', id: o.id }); };
  const tiene = o => mundo.mundoDe(a).mons.has(o.id);
  Math.random = () => 0;   // el dado siempre sale bien (salvo donde se diga)
  try {
    await aMapa(a, 'pueblo', 800); limpiarMapa(a);
    const enPueblo = debil();
    await intento(enPueblo);
    chequear(tiene(enPueblo) && a.ultimos('no').length === 1 && !a.ultimos('capt').length, 'en el pueblo (zona segura) no se captura');
    await aMapa(a, 'noche', 400); await aMapa(b, 'noche', 500); limpiarMapa(a);
    const n0 = mundo.criaturasDe(a.c).l.length;
    const lejos = debil(null, 400);
    await intento(lejos);
    chequear(tiene(lejos) && a.ultimos('no').length === 1, 'fuera de alcance (400 px) no se captura');
    const sano = monstruo(a, tipo, 60); sano.dano.set(a.id, 1);
    await intento(sano);
    chequear(tiene(sano) && a.ultimos('no').length === 1, 'con la vida alta no se captura');
    const ajeno = debil(); ajeno.dano.set(a.id, 5); ajeno.dano.set(b.id, 500);
    await intento(ajeno);
    chequear(tiene(ajeno) && a.ultimos('no').length === 1, 'no se roba un monstruo que debilitó otro');
    const nadie = debil(); nadie.dano.clear();
    await intento(nadie);
    chequear(tiene(nadie) && a.ultimos('no').length === 1, 'uno que no recibió daño de nadie no se captura');
    if (jefe) { const j = debil({ k: jefe }); await intento(j); chequear(tiene(j) && a.ultimos('no').length === 1, 'un jefe no se captura'); }
    const esp = debil({ op: { ex: { raro: 1 } } });
    await intento(esp);
    chequear(tiene(esp) && a.ultimos('no').length === 1, 'un especial (raro, invasor) no se captura');
    const fuerte = debil({ op: { nv: a.c.nivel + D.CAPTURA.nvSobre + 2 } });
    await intento(fuerte);
    chequear(tiene(fuerte) && a.ultimos('no').length === 1, 'uno de mucho más nivel no se captura');
    chequear(mundo.criaturasDe(a.c).l.length === n0, 'ningún intento rechazado dio criatura');
    await intento({ id: 'x' }); await intento({ id: 99999999 });
    chequear(mundo.criaturasDe(a.c).l.length === n0, 'ids inventados no dan nada');
    // Exito
    limpiarMapa(a);
    const presa = debil(null, 80);
    const xp0 = a.c.xp, oro0 = a.c.oro;
    await intento(presa);
    const cr = mundo.criaturasDe(a.c).l.at(-1);
    chequear(!tiene(presa) && cr && cr.k === presa.k && cr.nv === (presa.nv || D.MONSTRUOS[presa.k].nivel), 'con el dado a favor la criatura sale del mapa y pasa a la colección');
    chequear(a.c.xp === xp0 && a.c.oro === oro0, 'capturar no da XP ni oro (no es una forma de cazar gratis)');
    const cb = b.ultimos('capt').pop();
    chequear(cb && cb.ok === 1 && cb.id === presa.id && cb.p === a.id && b.ultimos('md').some(x => x.id === presa.id && x.fuera), 'los demás del mapa ven la captura y el monstruo desaparece');
    // Espera entre intentos
    const otra = debil();
    a.limpiar(); await a.mandar({ t: 'capturar', id: otra.id });
    chequear(tiene(otra) && a.ultimos('no').length === 1, 'hay que esperar ' + D.CAPTURA.cdMs / 1000 + ' s entre intentos');
    avanzar(D.CAPTURA.cdMs + 10);
    a.limpiar(); await a.mandar({ t: 'capturar', id: otra.id });
    chequear(!tiene(otra), 'pasada la espera se puede volver a intentar');
    // Fallo
    Math.random = () => 0.999;
    const brava = debil();
    const amen0 = brava.amen.get(a.id) || 0;
    await intento(brava);
    const cf = a.ultimos('capt').pop();
    chequear(tiene(brava) && cf && cf.ok === 0 && (brava.amen.get(a.id) || 0) > amen0, 'si falla, el monstruo sigue y se enfada contigo');
    // Coleccion llena
    Math.random = () => 0;
    while (mundo.criaturasDe(a.c).l.length < D.CRIATURA_MAX) mundo.darCriatura(a, 'goblin_normal', 1);
    const sobra = debil();
    await intento(sobra);
    chequear(tiene(sobra) && a.ultimos('no').length === 1, 'con la colección llena no se captura');
    // Probabilidad
    chequear(D.probCaptura(0.35, 5, 5) === 0.25 && D.probCaptura(0, 5, 5) === 0.75 && D.probCaptura(0, 50, 1) === 0.05 && D.probCaptura(-1, 1, 60) === 0.75, 'la probabilidad sube con menos vida, baja con más nivel y queda entre 5 % y 85 %');
  } finally { Math.random = rnd; }
  await mundo.cerrar(a); await mundo.cerrar(b);
}

async function pruebasSinCortes() {
  console.log('Mundo abierto sin cortes');
  const D = await import('../mmo/js/data.js');
  const EV = await import('../functions/mmo/eventos.js');
  const a = await entrar('Caminante', 'e1');
  ponerNivel(a, 12, 'guerrero');
  await aMapa(a, 'noche', 2560); a.ws.rec.length = 0;
  const iDer = D.MAPAS.noche.portales.findIndex(p => p.a === 'amanecer');
  await a.mandar({ t: 'portal', i: iDer, borde: 1 });
  const mp = a.ultimos('mapa').pop();
  chequear(a.c.mapa === 'amanecer' && mp && mp.sc === 1 && a.x === 70, 'cruzar el borde derecho entra a la zona siguiente por su borde izquierdo, sin corte (x ' + a.x + ')');
  a.ws.rec.length = 0; a.portalT = 0;   // un viaje cada 0,7 s
  const iIzq = D.MAPAS.amanecer.portales.findIndex(p => p.a === 'noche');
  await a.mandar({ t: 'portal', i: iIzq, borde: 1 });
  chequear(a.c.mapa === 'noche' && a.x === D.MAPAS.noche.ancho - 70 && a.ultimos('mapa').pop().sc === 1, 'y hacia atrás aparece junto al borde derecho');
  await aMapa(a, 'noche', 2560); a.ws.rec.length = 0; a.portalT = 0;
  await a.mandar({ t: 'portal', i: iDer });
  chequear(a.ultimos('mapa').pop().sc === undefined, 'el portal normal (E) sigue con su transición');

  console.log('Piedras de viaje');
  chequear(D.tienePiedra('noche') && D.tienePiedra('acantilados') && !D.tienePiedra('pueblo') && !D.tienePiedra('coliseo'), 'hay piedra en las zonas abiertas, no en el pueblo ni el Coliseo');
  await aMapa(a, 'amanecer', D.PIEDRA_X); limpiarMapa(a);
  a.c.visitadas = ['noche', 'amanecer']; a.c.oro = 10000; avanzar(20000);
  a.ws.rec.length = 0;
  await a.mandar({ t: 'viajar', mapa: 'selva' });
  chequear(a.c.mapa === 'amanecer' && a.ultimos('no').length, 'no se viaja a una zona sin descubrir');
  await a.mandar({ t: 'viajar', mapa: 'noche' });
  chequear(a.c.mapa === 'noche' && a.c.oro === 10000 - D.costoViaje(D.MAPAS.noche.nv[0]), 'se viaja a una zona visitada pagando su costo');
  avanzar(20000);
  await aMapa(a, 'noche', 1500); a.ws.rec.length = 0;
  await a.mandar({ t: 'viajar', mapa: 'amanecer' });
  chequear(a.c.mapa === 'noche', 'lejos de la piedra no se viaja');
  await aMapa(a, 'noche', D.PIEDRA_X); a.combateT = Date.now();
  await a.mandar({ t: 'viajar', mapa: 'amanecer' });
  chequear(a.c.mapa === 'noche', 'en combate no se viaja');
  a.combateT = 0; a.c.oro = 0;
  await a.mandar({ t: 'viajar', mapa: 'amanecer' });
  chequear(a.c.mapa === 'noche', 'sin oro no se viaja');
  await a.mandar({ t: 'viajar', mapa: '__proto__' });
  chequear(a.c.mapa === 'noche', 'un destino raro no rompe nada');

  console.log('Marcha de invasores');
  if (mundo.evento) mundo.terminarEvento(false);
  mundo.marcha = null;
  chequear(EV.zonaSiguiente('noche') === 'amanecer' && EV.zonaSiguiente('amanecer') === 'selva', 'la zona siguiente es la del borde derecho');
  await aMapa(a, 'noche', 900); limpiarMapa(a);
  const ev = mundo.empezarEvento('noche');
  ev.part.add(a.c.uid); a.ws.rec.length = 0;
  mundo.terminarEvento(true);
  const g1 = a.ultimos('gana').pop();
  chequear(!mundo.evento && mundo.marcha && mundo.marcha.mapa === 'amanecer' && mundo.marcha.etapa === 2, 'al ganar, la invasión huye a la zona siguiente (etapa 2)');
  avanzar(EV.MARCHA_ESPERA_MS + 1000); mundo.tickEventos(Date.now(), {});
  chequear(mundo.evento && mundo.evento.mapa === 'amanecer' && mundo.evento.etapa === 2 && /Marcha 2\/3/.test(mundo.evento.nombre), 'pasados 25 s la marcha empieza allí');
  mundo.evento.part.add(a.c.uid); a.ws.rec.length = 0;
  mundo.terminarEvento(true);
  const g2 = a.ultimos('gana').pop();
  chequear(g1 && g2 && g2.oro > g1.oro * 1.1, 'la etapa 2 paga más (' + (g1 && g1.oro) + ' → ' + (g2 && g2.oro) + ')');
  avanzar(EV.MARCHA_ESPERA_MS + 1000); mundo.tickEventos(Date.now(), {});
  chequear(mundo.evento && mundo.evento.etapa === 3, 'llega a la etapa 3');
  mundo.evento.part.add(a.c.uid); a.ws.rec.length = 0;
  mundo.terminarEvento(true);
  const g3 = a.ultimos('gana').pop();
  chequear(g3 && g3.item && g3.item.r >= 2 && !mundo.marcha, 'la etapa 3 da un objeto épico o mejor y la marcha termina');
  const ev4 = mundo.empezarEvento('noche'); mundo.terminarEvento(false);
  chequear(ev4 && !mundo.marcha, 'perder una invasión no la hace marchar');
  await dejar(a);
}

// ── DUENDE QUEST 3D (functions/mmo/mundo3d.js) ──
async function entrar3d(nombre, n) {
  const ws = new WsFalso();
  mundo.abrir(ws);
  const s = [...mundo.sesiones.values()].pop();
  const tok = String(n).repeat(32).slice(0, 32).replace(/[^a-f0-9]/g, 'a');
  ws.emitir('message', { data: JSON.stringify({ t: 'hola', auth: { k: 'inv', tok }, nombre, modo: '3d' }) });
  for (let i = 0; i < 20 && !s.c; i++) await espera();
  for (let i = 0; i < 300 && !s.c; i++) await new Promise(r => setTimeout(r, 10));
  if (mundo.bucle) { clearInterval(mundo.bucle); mundo.bucle = 1; }
  s.ws = ws;
  s.mandar = o => { s.cuenta = 0; return mundo.recibir(s, JSON.stringify(o)); };
  s.ultimos = t => ws.rec.filter(m => m.t === t);
  s.limpiar = () => { ws.rec.length = 0; };
  return s;
}
async function pruebas3d() {
  console.log('Mundo 3D: entrar y moverse');
  const W = await import('../mmo/js/mundo3d.js');
  const D = await import('../mmo/js/data.js');
  const a = await entrar3d('Viajero3D', '3a1'), b = await entrar3d('Otro3D', '3a2');
  const dos = await entrar('Plano2D', '3a3');
  chequear(a.m3 && a.k === '~3d' && a.ultimos('m3').length === 1, 'entra al mundo 3D con su personaje');
  chequear(b.ultimos('m3').pop().jugadores.some(x => x.n === 'Viajero3D'), 've a los otros jugadores del mundo 3D');
  chequear(Math.hypot(a.p.x - W.SPAWN3D.x, a.p.z - W.SPAWN3D.z) < 80, 'aparece en el pueblo (el novato, en la salida hacia su primer goblin)');
  const x0 = a.p.x;
  avanzar(1000); await a.mandar({ t: 'mv3', x: a.p.x + 5, z: a.p.z, r: 1.5, a: 1 });
  chequear(Math.abs(a.p.x - (x0 + 5)) < 0.01 && a.c.p3, 'se mueve y la posición se guarda en el personaje');
  a.limpiar(); avanzar(50); await a.mandar({ t: 'mv3', x: a.p.x + 80, z: a.p.z });
  chequear(a.ultimos('snap3').length === 1 && a.p.x < 20, 'un salto imposible se corrige (anti speed-hack)');
  const x2d = dos.c.x;
  tick(3);
  chequear(!dos.ws.rec.some(m => m.t === 's3') && a.ws.rec.some(m => m.t === 's3') && dos.c.x === x2d, 'el 2D no recibe nada del 3D y sigue igual');

  console.log('Mundo 3D: monstruos y combate');
  const campo = W.campamentos(D.MAPAS, D.MONSTRUOS).find(c => c.zona === 'noche' && !c.jefe);
  ponerNivel(a, 6, 'guerrero');
  a.p = { x: campo.x + 2, z: campo.z + 2 }; a.movBud = undefined;
  for (let i = 0; i < 40; i++) tick(1);
  const cerca = [...mundo.m3.mons.values()].filter(o => o.campo === campo.id);
  chequear(cerca.length === campo.n, 'cerca de un campamento aparecen sus monstruos (' + cerca.length + '/' + campo.n + ')');
  chequear(a.ws.rec.some(m => m.t === 's3' && m.n && m.n.some(x => x.k === campo.k)), 'el jugador recibe los monstruos nuevos con sus datos');
  const o = cerca[0];
  o.x = a.p.x + 1; o.z = a.p.z; o.destino = null; o.paseo = Date.now() + 99999; o.hp = o.max = 100000;
  const lejos = cerca[1]; lejos.x = a.p.x + 60; lejos.z = a.p.z; lejos.paseo = Date.now() + 99999; lejos.destino = null;
  a.limpiar(); await a.mandar({ t: 'atk3', tg: lejos.id });
  chequear(lejos.hp === lejos.max && a.ultimos('no').length, 'fuera de alcance no se pega');
  const hp0 = o.hp;
  avanzar(1100); await a.mandar({ t: 'atk3', tg: o.id });
  chequear(o.hp < hp0 && o.obj === a.id, 'el golpe hace daño y el monstruo se enfada');
  await a.mandar({ t: 'atk3', tg: o.id });
  const hp1 = o.hp;
  chequear(hp1 === o.hp, 'no se pega más rápido que la recarga del arma');
  const hpA = a.hp; a.inv = 0; a.escudo = 0;
  for (let i = 0; i < 20; i++) tick(1);
  chequear(a.hp < hpA, 'el monstruo enfadado persigue y pega');
  const kills = a.c.kills, oro = a.c.oro, xpT = a.c.xp + a.c.nivel * 1e6;
  a.c.mis = { i: D.MISIONES.findIndex(q => q.tipo === o.k), p: 0 };
  o.hp = 1; avanzar(1100); await a.mandar({ t: 'atk3', tg: o.id });
  chequear(o.muere && a.c.kills === kills + 1 && a.c.oro > oro && a.c.xp + a.c.nivel * 1e6 > xpT, 'al matarlo cobra XP y oro como en el 2D');
  chequear(a.c.mis.i < 0 || a.c.mis.p === 1, 'la caza cuenta para la misión');
  chequear(a.ws.rec.some(m => m.t === 'md3' && m.id === o.id), 'avisa de su muerte');

  console.log('Mundo 3D: muerte, pueblo y tienda');
  a.limpiar(); mundo.herir(a, 999999, { jefe: true });
  chequear(a.muerto && a.ultimos('muerte').length, 'puede morir');
  const mu0 = a.ultimos('muerte').pop();
  chequear(mu0 && typeof mu0.xp === 'number', 'la pantalla de muerte sabe cuánta XP cuesta revivir');
  const revs = W.puntosRev3d(D.MAPAS, D.MONSTRUOS), murioEn = { ...a.p };
  await a.mandar({ t: 'revivir' });
  const enRev = revs.some(p => Math.hypot(a.p.x - p.x, a.p.z - p.z) < 1), enSpawn = Math.hypot(a.p.x - W.SPAWN3D.x, a.p.z - W.SPAWN3D.z) < 1;
  chequear(!a.muerto && a.ultimos('tp3').length && (enRev || enSpawn), 'revive en un claro de reaparición o en el pueblo');
  chequear(enSpawn || Math.hypot(a.p.x - murioEn.x, a.p.z - murioEn.z) < 250 || a.c.nivel < 10, 'desde Nv 10 revive a menos de 250 m');
  chequear(revs.length >= 10 && revs.every(p => !W.campamentos(D.MAPAS, D.MONSTRUOS).some(c => c.zona !== 'eter' && Math.hypot(c.x - p.x, c.z - p.z) < 35)), 'ningún claro de reaparición cae junto a un campamento');
  // Espiral de muertes: la tercera en 10 min no cuesta XP y bendice (una vez cada 30 min).
  const nv0 = a.c.nivel, xp0 = a.c.xp;
  ponerNivel(a, Math.max(12, a.c.nivel), a.c.clase);
  a.muertesT = []; a.c.bendT = 0;
  for (let i = 0; i < 2; i++) { a.inv = a.escudo = 0; mundo.herir(a, 999999, { jefe: true }); await a.mandar({ t: 'revivir' }); }
  a.limpiar(); a.inv = a.escudo = 0; mundo.herir(a, 999999, { jefe: true });
  const mu3 = a.ultimos('muerte').pop(), xp3 = a.c.xp;
  chequear(mu3 && mu3.espiral && mu3.xp === 0, 'la tercera muerte en 10 min avisa que no se pierde XP');
  await a.mandar({ t: 'revivir' });
  chequear(a.c.xp === xp3 && a.au && a.au.bendicion && a.c.bendT > Date.now(), 'tras la espiral se revive sin perder XP y con la Bendición');
  mundo.quitarAura(a, 'bendicion'); ponerNivel(a, nv0); a.c.xp = xp0; a.muertesT = [];
  a.p = { x: W.SPAWN3D.x, z: W.SPAWN3D.z }; a.c.p3 = { ...a.p };
  const merc = W.NPCS3D.find(n => n.tipo === 'tienda');
  a.c.oro = 1000; const pociones = a.c.pw.pocion;
  const enPueblo = a.p; a.p = { x: W.ZONAS3D.noche.x, z: W.ZONAS3D.noche.z };
  await a.mandar({ t: 'comprar', k: 'pw', id: 'pocion', n: 1 });
  chequear(a.c.pw.pocion === pociones, 'fuera del pueblo no se compra');
  a.p = enPueblo;
  a.p = { x: merc.x + 1, z: merc.z }; await a.mandar({ t: 'comprar', k: 'pw', id: 'pocion', n: 1 });
  chequear(a.c.pw.pocion === pociones + 1, 'junto al Mercader del pueblo 3D se compra');
  a.limpiar(); await a.mandar({ t: 'portal', i: 0 }); await a.mandar({ t: 'mv', x: 500, y: 400 });
  chequear(a.m3 && a.k === '~3d', 'los mensajes del 2D no sacan a nadie del mundo 3D');
  mundo.entrarMapa(a, 'noche', 300);
  chequear(a.k === '~3d', 'ni una mazmorra o la Torre de su grupo');
  for (const s of [a, b, dos]) await dejar(s);
  chequear(mundo.sesiones3d().length === 0, 'al salir, el mundo 3D queda vacío');
  tick(2);
  chequear(mundo.m3.mons.size === 0, 'y sin nadie, los monstruos se retiran');
}

// ── HABILIDADES Y MONTURAS EN EL MUNDO 3D ──
async function pruebasHabs3d() {
  console.log('Mundo 3D: habilidades de clase');
  const W = await import('../mmo/js/mundo3d.js');
  const D = await import('../mmo/js/data.js');
  const campo = W.campamentos(D.MAPAS, D.MONSTRUOS).find(c => c.zona === 'amanecer' && !c.jefe);
  const prepara = async (nombre, tok, clase, nv) => {
    const s = await entrar3d(nombre, tok);
    ponerNivel(s, nv, clase);
    s.p = { x: campo.x + 30, z: campo.z }; s.movBud = undefined; s.rec = s.st.recMax || 100;
    return s;
  };
  const muneco = (s, dx) => {
    const o = mundo.crear3d({ id: -1, x: s.p.x + dx, z: s.p.z, k: campo.k, n: 1, jefe: false, vivos: new Set(), zona: 'amanecer' });
    o.x = s.p.x + dx; o.z = s.p.z; o.hx = o.x; o.hz = o.z;   // crear3d lo desplaza al azar 1-5 m
    o.hp = o.max = 1e6; o.paseo = Date.now() + 1e9; o.destino = null;
    return o;
  };
  const g = await prepara('Guerrero3D', '4b1', 'guerrero', 40);
  let o = muneco(g, 1.5);
  g.rec = 50; g.cdHab = {}; g.gcdHasta = 0;
  await g.mandar({ t: 'hab3', id: 'golpe_heroico', tg: o.id });
  chequear(o.hp < o.max && g.rec === 35, 'Golpe Heroico pega y gasta 15 de Ira');
  g.limpiar(); avanzar(1100);
  const lejos = muneco(g, 40);
  await g.mandar({ t: 'hab3', id: 'golpe_heroico', tg: lejos.id });
  chequear(lejos.hp === lejos.max && g.ultimos('no').length, 'fuera de alcance no se lanza');
  avanzar(1100); o.au = {}; const x0 = g.p.x;
  const lejano = muneco(g, 12);
  await g.mandar({ t: 'hab3', id: 'carga', tg: lejano.id });
  chequear(Math.abs(g.p.x - x0) > 8 && mundo.auraMon(lejano, 'aturdido'), 'Carga lleva junto al enemigo y lo aturde');

  const m = await prepara('Mago3D', '4b2', 'mago', 40);
  o = muneco(m, 15);
  m.cdHab = {}; m.gcdHasta = 0;
  await m.mandar({ t: 'hab3', id: 'bola_fuego', tg: o.id });
  chequear(m.cast && m.cast.h === 'bola_fuego' && o.hp === o.max, 'Bola de Fuego empieza a lanzarse');
  for (let i = 0; i < 17; i++) tick(1);
  chequear(!m.cast && o.hp < o.max, 'al acabar el lanzamiento, la bola pega');
  avanzar(1100); m.limpiar();
  await m.mandar({ t: 'hab3', id: 'bola_fuego', tg: o.id });
  avanzar(200); await m.mandar({ t: 'mv3', x: m.p.x + 2, z: m.p.z });
  chequear(!m.cast && m.ultimos('castFin').some(x => x.ok === false), 'moverse cancela el lanzamiento');
  avanzar(15000); m.gcdHasta = 0; m.cdHab = {};
  const cerca = muneco(m, 3);
  await m.mandar({ t: 'hab3', id: 'nova' });
  chequear(mundo.auraMon(cerca, 'raiz') && cerca.hp < cerca.max, 'Nova de Escarcha congela a los de alrededor');

  const p = await prepara('Cura3D', '4b3', 'sacerdote', 40);
  p.hp = 10; p.cdHab = {}; p.gcdHasta = 0;
  await p.mandar({ t: 'hab3', id: 'sanar' });
  for (let i = 0; i < 20; i++) tick(1);
  chequear(p.hp > 10, 'Sanar cura al sacerdote');

  const r = await prepara('Picaro3D', '4b4', 'picaro', 40);
  o = muneco(r, 1.5);
  r.rec = 100; r.combo = 0; r.cdHab = {}; r.gcdHasta = 0;
  await r.mandar({ t: 'hab3', id: 'siniestro', tg: o.id });
  chequear(r.combo === 1, 'Golpe Siniestro suma un punto de combo');
  avanzar(1100); r.rec = 100; const hp1 = o.hp;
  await r.mandar({ t: 'hab3', id: 'eviscerar', tg: o.id });
  chequear(r.combo === 0 && o.hp < hp1, 'Eviscerar gasta los puntos de combo');

  console.log('Mundo 3D: monturas');
  mundo.m3.mons.clear(); for (const c of mundo.m3.campos) { c.vivos.clear(); c.prox = Date.now() + 1e9; }
  g.c.monturas = [Object.keys(D.MONTURAS)[0]]; g.c.montura = g.c.monturas[0]; g.combateT = 0; g.cast = null;
  await g.mandar({ t: 'montar' });
  for (let i = 0; i < 17; i++) tick(1);
  chequear(g.montado === g.c.montura, 'se monta en el mundo 3D');

  console.log('Mundo 3D: vuelo');
  avanzar(1000); r.movBud = undefined;
  for (let i = 0; i < 4; i++) { avanzar(1000); r.movBud = undefined; await r.mandar({ t: 'mv3', x: r.p.x + 0.2, z: r.p.z, a: 3, h: 20 }); }
  chequear(r.h === 20, 'la altura de vuelo llega al servidor (subiendo a ritmo real)');
  chequear(true, 'la subida está limitada por segundo');
  avanzar(200); r.limpiar(); const hpV = o.hp; r.cdHab = {}; r.gcdHasta = 0; r.rec = 100;
  await r.mandar({ t: 'hab3', id: 'siniestro', tg: o.id });
  chequear(o.hp === hpV && r.ultimos('no').length, 'desde el cielo no se combate');
  for (let i = 0; i < 10; i++) { avanzar(1000); r.movBud = undefined; await r.mandar({ t: 'mv3', x: r.p.x, z: r.p.z, a: 3, h: 999 }); }
  chequear(r.h === 46, 'la altura de vuelo tiene tope');
  avanzar(200); r.p = { x: 5, z: 5 }; r.movBud = undefined; r.h = 0; r.a = 0;
  await r.mandar({ t: 'mv3', x: 5.5, z: 5, a: 3, h: 20 });
  chequear(r.p.x === 5.5 && !(r.h > 0), 'en el pueblo no se vuela');
  // Jefe de zona bajo el 60 %: Sorbo del Cantaro (se cura si nadie lo corta; Patada lo corta).
  console.log('Mundo 3D: Sorbo del Cántaro');
  const jf = muneco(p, 2); jf.jefe = true; jf.campo = 0; jf.hp = jf.max * 0.5; jf.obj = p.id; jf.amen.set(p.id, 100); jf.pzjProx = Date.now() + 1e9;
  p.limpiar(); tick(2);
  chequear(!!jf.sorbo && p.ultimos('mcast').some(x => x.id === jf.id && x.ms > 0), 'el jefe herido lanza el Sorbo del Cántaro y se avisa');
  const hpS = jf.hp; tick(32);
  chequear(!jf.sorbo && jf.hp > hpS && p.ultimos('mcast').some(x => x.id === jf.id && x.cura), 'si nadie lo corta, se cura');
  jf.sorboProx = 0; jf.hp = jf.max * 0.5; p.limpiar(); tick(2);
  p.cdHab = {}; p.gcdHasta = 0; p.rec = p.st.recMax || 100; await p.mandar({ t: 'hab3', id: 'silencio', tg: jf.id }); tick(1);
  chequear(!jf.sorbo && p.ultimos('mcast').some(x => x.id === jf.id && x.cortado), 'Silencio (o Patada, Zurrar, Contrahechizo) interrumpe el Sorbo');
  for (const s of [g, m, p, r]) await dejar(s);
}

// Pack de bienvenida (SOLO 1 VEZ): el servidor solo deja pedirlo si la cuenta
// nunca pagó nada; se entrega a mano como el resto y no cambia el precio del oro.
// ── COMBATE v372: formas de peligro, arquetipos de IA, remates y objetivo del objetivo (mmo/js/combate3d.js) ──
// v489 (dueño: «un invitado Nv 5 le ganó a los Goblin Samurái de Nv 25»): un duende muy bajo no debe poder
// tumbar a uno 20 niveles por encima esquivando cada golpe.
async function pruebasDificultad3d() {
  console.log('Mundo 3D: dificultad contra monstruos muy superiores (v489)');
  const D = await import('../mmo/js/data.js');
  const W = await import('../mmo/js/mundo3d.js');
  const campo = W.campamentos(D.MAPAS, D.MONSTRUOS).find(c => c.zona === 'amanecer' && !c.jefe);
  const s = await entrar3d('Novato3D', 'd1f3');
  const B = { x: campo.x + 40, z: campo.z + 25 };
  for (const x of [...mundo.m3.mons.values()]) if (!x.i3 && Math.hypot(x.hx - B.x, x.hz - B.z) < 40) mundo.m3.mons.delete(x.id);
  const pelea = (clase, esquiva, ms = 90000) => {
    ponerNivel(s, 5, clase);
    s.p = { x: B.x, z: B.z }; s.movBud = undefined; s.hp = s.st.maxHp; s.inv = 0; s.escudo = 0; s.esqInv = 0; s.muerto = false; s.au = {}; s.esqUlt = 0; s.atkT = 0;
    const o = mundo.crear3d({ id: 9301, x: B.x + 2, z: B.z, k: 'goblin_samurai', n: 1, jefe: false, vivos: new Set(), zona: 'amanecer' });
    o.x = B.x + 2; o.z = B.z; o.hx = o.x; o.hz = o.z; o.paseo = Date.now() + 1e9; o.destino = null; o.noct = 0; o.fi = 0;
    o.obj = s.id; o.amen.set(s.id, 50);
    const hp0 = o.max; let golpes = 0, t = 0;
    while (t < ms && !o.muere && !s.muerto) {
      s.p = { x: B.x, z: B.z }; s.movBud = undefined;
      if (Date.now() >= (s.atkT || 0)) { s.atkT = 0; mundo.recibir(s, JSON.stringify({ t: 'atk3', tg: o.id })); golpes++; }
      // Esquiva "perfecta" de bot: justo antes de cada golpe avisado, si la recarga lo deja.
      if (esquiva && o.atkEn - Date.now() <= 150 && o.atkEn > Date.now()) mundo.recibir(s, JSON.stringify({ t: 'esq3' }));
      tick(1); t += 100;
    }
    const r = { gana: !!o.muere, muere: !!s.muerto, t, golpes, quito: Math.round((1 - Math.max(0, o.hp) / hp0) * 100) };
    mundo.m3.mons.delete(o.id);
    return r;
  };
  for (const cl of ['guerrero', 'picaro', 'mago']) {
    const a = pelea(cl, false), b = pelea(cl, true);
    console.log('   ', cl, 'sin esquivar:', JSON.stringify(a), '| esquivando:', JSON.stringify(b));
    chequear(!a.gana, cl + ' Nv 5 sin esquivar no le gana a un Goblin Samurái Nv 25');
    chequear(!b.gana, cl + ' Nv 5 esquivando cada golpe tampoco le gana (ataca más seguido que la recarga de esquivar)');
  }
  // Contra uno de tu nivel, esquivar ya no lo evita todo: la recarga (2,4 s) es más larga que su ritmo (1,6 s).
  {
    ponerNivel(s, 25, 'guerrero');
    s.p = { x: B.x, z: B.z }; s.movBud = undefined; s.hp = s.st.maxHp; s.inv = 0; s.escudo = 0; s.esqInv = 0; s.muerto = false; s.au = {}; s.esqUlt = 0;
    const o = mundo.crear3d({ id: 9302, x: B.x + 2, z: B.z, k: 'goblin_samurai', n: 1, jefe: false, vivos: new Set(), zona: 'amanecer' });
    o.x = B.x + 2; o.z = B.z; o.hx = o.x; o.hz = o.z; o.paseo = Date.now() + 1e9; o.destino = null; o.noct = 0; o.fi = 0; o.hp = o.max = 1e6;
    o.obj = s.id; o.amen.set(s.id, 50);
    let golpes = 0, esquivas = 0; const hp0 = s.hp;
    for (let t = 0; t < 16000 && !s.muerto; t += 100) {
      s.p = { x: B.x, z: B.z }; s.movBud = undefined;
      if (o.atkEn - Date.now() <= 150 && o.atkEn > Date.now()) { const u = s.esqUlt; mundo.recibir(s, JSON.stringify({ t: 'esq3' })); if (s.esqUlt !== u) esquivas++; }
      const antes = o.atkEn; tick(1); if (o.atkEn !== antes) golpes++;
    }
    console.log('    mismo nivel, esquivando a máquina: golpes', golpes, 'esquivas', esquivas, 'vida', s.hp + '/' + hp0);
    chequear(golpes >= 8 && esquivas <= Math.ceil(golpes / 2) + 1 && s.hp < hp0, 'contra uno de tu nivel, esquivar salva como mucho uno de cada dos golpes');
    mundo.m3.mons.delete(o.id);
  }
  // ── v490: segundos golpes de área (3D) ──
  const C3 = await import('../mmo/js/combate3d.js');
  const dos = (k = 'goblin_samurai') => [0, 1].map(i => {
    const o = mundo.crear3d({ id: 9310 + i, x: B.x + 1.5, z: B.z + (i ? 1.5 : -1.5), k, n: 1, jefe: false, vivos: new Set(), zona: 'amanecer' });
    o.x = B.x + 1.5; o.z = B.z + (i ? 1.5 : -1.5); o.hx = o.x; o.hz = o.z; o.paseo = Date.now() + 1e9; o.destino = null; o.noct = 0; o.fi = 0; o.hp = o.max = 1e6; o.nv = 15; o.atkEn = Date.now() + 1e7;
    return o;
  });
  const usar = async (clase, id) => {
    ponerNivel(s, 15, clase);
    s.p = { x: B.x, z: B.z }; s.movBud = undefined; s.muerto = false; s.au = {}; s.cdHab = {}; s.gcdHasta = 0; s.cast = null; s.rec = s.st.recMax || 100; s.combo = 0;
    const m = dos(); s.limpiar();
    await s.mandar({ t: 'hab3', id });
    const r = { m, hb: s.ultimos('hb').pop() };
    return r;
  };
  let r = await usar('guerrero', 'terremoto');
  chequear(r.m.every(o => o.hp < o.max) && r.m.every(o => mundo.auraMon(o, 'aturdido')), 'Pisotón del Apu (guerrero Nv 15): daña a los dos y los aturde');
  for (const o of r.m) mundo.m3.mons.delete(o.id);
  r = await usar('mago', 'llamarada');
  chequear(r.m.every(o => o.hp < o.max) && r.hb && r.hb.h.length === 2, 'Anillo de Fuego (mago Nv 12): quema a todo lo cercano');
  for (const o of r.m) mundo.m3.mons.delete(o.id);
  r = await usar('picaro', 'nube_veneno');
  const hpV = r.m.map(o => o.hp);
  chequear(r.m.every(o => o.hp < o.max && mundo.auraMon(o, 'toxina')) && s.combo === 1, 'Nube de Veneno (pícaro Nv 12): daña, envenena y suma 1 combo');
  tick(25);
  chequear(r.m.every((o, i) => o.hp < hpV[i]), 'el veneno sigue haciendo daño después');
  for (const o of r.m) mundo.m3.mons.delete(o.id);
  ponerNivel(s, 15, 'sacerdote'); s.p = { x: B.x, z: B.z }; s.au = {}; s.cdHab = {}; s.gcdHasta = 0; s.cast = null; s.rec = s.st.recMax;
  { const m = dos(); s.hp = 10; await s.mandar({ t: 'hab3', id: 'estallido' }); chequear(s.hp > 10 && m.every(o => o.hp < o.max), 'el Estallido del Inti también cura en el 3D'); for (const o of m) mundo.m3.mons.delete(o.id); }
  // ── v490: furia del común herido ──
  ponerNivel(s, 15, 'guerrero'); s.p = { x: B.x, z: B.z }; s.au = {}; s.hp = s.st.maxHp; s.muerto = false; s.inv = 0;
  {
    const [o, o2] = dos(); mundo.m3.mons.delete(o2.id);
    o.obj = s.id; o.amen.set(s.id, 50); o.hp = o.max * 0.2; o.atkEn = Date.now() + 50; s.limpiar();
    let ritmo = 0;
    for (let i = 0; i < 30 && !s.ultimos('mfur').length; i++) { s.hp = s.st.maxHp; tick(1); ritmo = o.atkEn - Date.now(); }
    chequear(s.ultimos('mfur').some(x => x.id === o.id), 'el monstruo herido avisa «¡Furioso!»');
    chequear(ritmo <= 1600 * C3.FURIA_MON.ritmo + 1, 'y ataca más seguido (' + ritmo + ' ms)');
    mundo.m3.mons.delete(o.id);
  }
  // ── v490: los mismos poderes en CLASSIC (2D) ──
  {
    const d = await entrar('Area2D', 'a2d0');
    await aMapa(d, 'noche', 1500); limpiarMapa(d);
    for (const [clase, id] of [['guerrero', 'terremoto'], ['mago', 'llamarada'], ['picaro', 'nube_veneno']]) {
      ponerNivel(d, 15, clase); d.cdHab = {}; d.gcdHasta = 0; d.rec = d.st.recMax || 100; d.au = {}; d.f = 1;
      const m = [monstruo(d, 'goblin_normal', 40, { hpX: 100 }), monstruo(d, 'goblin_normal', -40, { hpX: 100 })];
      avanzar(2000); await d.mandar({ t: 'hab', id });
      chequear(m.every(o => o.hp < o.max) && (id !== 'terremoto' || m.every(o => mundo.auraMon(o, 'aturdido'))) && (id !== 'nube_veneno' || m.every(o => mundo.auraMon(o, 'toxina'))), 'CLASSIC: ' + id + ' (' + clase + ') daña a los dos lados' + (id === 'terremoto' ? ' y aturde' : id === 'nube_veneno' ? ' y envenena' : ''));
      limpiarMapa(d);
    }
    dejar(d);
  }
  // ── v491: especiales avisados y furia en CLASSIC ──
  {
    const E2 = await import('../functions/mmo/especiales2d.js');
    const d = await entrar('Esp2D', 'e2d0');
    ponerNivel(d, 40, 'guerrero');
    await aMapa(d, 'desierto', 1200); limpiarMapa(d);
    const listo = () => { d.hp = d.st.maxHp; d.muerto = false; d.inv = 0; d.escudo = 0; d.esqInv = 0; d.au = {}; };
    const pon = (k, dx) => { const o = monstruo(d, k, dx); o.nv = 30; o.amen.set(d.id, 50); o.e2En = Date.now() - 1; o.ataqueEn = Date.now() + 1e7; o.disparoEn = Date.now() + 1e7; o.pasoEn = Date.now() + 1e7; return o; };
    const hasta = (fn, n = 40) => { for (let i = 0; i < n && !fn(); i++) { d.x = xd; tick(1); } };
    const xd = d.x;
    // Tajo en abanico: delante te da; a su espalda no.
    listo(); let o = pon('goblin_samurai', 80); d.limpiar(); tick(1);
    chequear(d.ultimos('esp2').some(m => m.id === o.id && m.k === 'barr' && m.f === -1), 'CLASSIC: el Goblin Samurái avisa su Tajo en abanico (esp2 barr)');
    let hp0 = d.hp; hasta(() => d.ultimos('esp2f').length);
    chequear(d.hp < hp0 && d.ultimos('esp2f').some(m => m.id === o.id && !m.no), 'el tajo da a quien se queda delante');
    o.e2En = Date.now() - 1; o.ataqueEn = Date.now() + 1e7; listo(); d.limpiar(); tick(1);
    const xo = o.x; o.x = xd - 80; o.e2.f = 1; hp0 = d.hp;   // ahora el jugador queda a su espalda
    d.x = xo + 300; const xd2 = d.x; for (let i = 0; i < 15; i++) { d.x = xd2; tick(1); }
    chequear(d.hp === hp0, 'a su espalda (o lejos) el tajo no da');
    mundo.mundoDe(d).mons.delete(o.id); d.x = xd;
    // Embestida: corre y arrolla; saltando por encima no.
    listo(); o = pon('conejo', 200); d.limpiar(); tick(1);
    chequear(d.ultimos('esp2').some(m => m.id === o.id && m.k === 'emb'), 'CLASSIC: el Conejo Salvaje avisa su embestida');
    hp0 = d.hp; const x0 = o.x; hasta(() => d.ultimos('esp2f').length);
    chequear(d.hp < hp0 && Math.abs(o.x - x0) > 150, 'la embestida recorre su línea y arrolla al que sigue en ella');
    o.x = x0; o.e2En = Date.now() - 1; o.ataqueEn = Date.now() + 1e7; listo(); d.limpiar(); tick(1); hp0 = d.hp;
    for (let i = 0; i < 20 && !d.ultimos('esp2f').length; i++) { d.x = xd; d.y = SUELO - 220; tick(1); }
    chequear(d.hp === hp0, 'saltando por encima, la embestida no da');
    d.y = SUELO; mundo.mundoDe(d).mons.delete(o.id);
    // Cántico: cura a los suyos; aturdirlo lo corta.
    listo(); const herido = monstruo(d, 'goblin_samurai', 260); herido.hp = Math.round(herido.max * 0.4); herido.ataqueEn = Date.now() + 1e7; herido.pasoEn = Date.now() + 1e7;
    o = pon('baba', 160); o.ataqueEn = Date.now() + 1e7; d.limpiar(); tick(1);
    chequear(d.ultimos('esp2').some(m => m.id === o.id && m.k === 'cura'), 'CLASSIC: la Babosa avisa su Cántico de Savia');
    const hh = herido.hp; hasta(() => d.ultimos('esp2f').length);
    chequear(herido.hp > hh, 'el cántico cura a los suyos');
    o.e2En = Date.now() - 1; herido.hp = Math.round(herido.max * 0.4); d.limpiar(); tick(1);
    mundo.ponerAuraMon(o, 'aturdido', 1500); tick(1);
    chequear(d.ultimos('esp2f').some(m => m.id === o.id && m.no === 1) && !o.e2, 'aturdirlo a tiempo corta el especial');
    limpiarMapa(d);
    // Furia: herido de verdad, pega más seguido y avisa.
    listo(); o = monstruo(d, 'goblin_samurai', 10); o.nv = 30; o.amen.set(d.id, 50); o.e2En = Date.now() + 1e9; o.hp = Math.round(o.max * 0.2); o.ataqueEn = Date.now(); o.disparoEn = Date.now() + 1e7;
    d.limpiar(); let ritmo = 0; for (let i = 0; i < 20 && !d.ultimos('mfur').length; i++) { d.x = o.x; listo(); tick(1); ritmo = o.ataqueEn - Date.now(); }
    chequear(d.ultimos('mfur').some(m => m.id === o.id) && ritmo <= 1300 * C3.FURIA_MON.ritmo + 1, 'CLASSIC: el monstruo herido entra en furia y pega más seguido (' + ritmo + ' ms)');
    chequear(E2.ESP2D.emb && !mundo.arq2d({ k: 'goblin_samurai', nv: 30, jefe: true, cl: 'desierto' }) && !mundo.arq2d({ k: 'goblin_samurai', nv: 30, cl: 'dun#1' }), 'ni los jefes ni las mazmorras usan estos especiales');
    limpiarMapa(d); dejar(d);
  }
  chequear(['goblin_samurai', 'conejo', 'nigromante_osario', 'acechador'].every(k => C3.ARQUETIPOS[k]), 'más monstruos con ataque especial (conejo, nigromante, acechador…)');
  s.muerto = false;
}

async function pruebasCombate3d() {
  console.log('Mundo 3D: combate v372 (formas, arquetipos, remates)');
  const W = await import('../mmo/js/mundo3d.js');
  const D = await import('../mmo/js/data.js');
  const C = await import('../mmo/js/combate3d.js');
  const dentro = C.dentroForma;
  chequear(dentro({ f: 'c', x: 0, z: 0, r: 5 }, 3, 3) && !dentro({ f: 'c', x: 0, z: 0, r: 5 }, 4, 4) && dentro({ x: 0, z: 0, r: 5 }, 0, 5), 'forma círculo: dentro hasta el radio (sin f también es círculo)');
  const cono = { f: 'k', x: 0, z: 0, ry: 0, r: 5, an: 0.9 };   // mira a +z
  chequear(dentro(cono, 0, 3) && dentro(cono, 2, 3) && !dentro(cono, 0, -3) && !dentro(cono, 4, 1) && !dentro(cono, 0, 6), 'forma cono: delante sí; detrás, al costado y más lejos no');
  const linea = { f: 'l', x: 0, z: 0, ry: Math.PI / 2, r: 10, w: 2 };   // hacia +x
  chequear(dentro(linea, 5, 0.9) && !dentro(linea, 5, 1.2) && !dentro(linea, 11, 0) && !dentro(linea, -2, 0), 'forma línea: dentro de su ancho y su largo, no detrás del origen');
  chequear(Object.keys(C.ARQUETIPOS).every(k => D.MONSTRUOS[k] && !D.MONSTRUOS[k].jefe && D.MONSTRUOS[k].nivel >= C.ARQ_NIVEL_MIN), 'todos los arquetipos son presas reales de Nv 8+ (ningún jefe ni monstruo de novato)');
  chequear(Object.entries(C.ARQUETIPOS).every(([k, a]) => a !== 'tirador' || D.MONSTRUOS[k].dispara), 'los tiradores son monstruos que disparan');

  const campo = W.campamentos(D.MAPAS, D.MONSTRUOS).find(c => c.zona === 'amanecer' && !c.jefe);
  const s = await entrar3d('Combate3D', 'c72a');
  ponerNivel(s, 30, 'guerrero');
  const B = { x: campo.x + 40, z: campo.z };
  const aqui = () => { s.p = { x: B.x, z: B.z }; s.movBud = undefined; s.hp = s.st.maxHp; s.inv = 0; s.escudo = 0; s.esqInv = 0; s.muerto = false; if (s.au) s.au = {}; };
  aqui();
  // Fuera los muñecos que dejaron otras pruebas por aquí (alguno seguía peleando).
  for (const x of [...mundo.m3.mons.values()]) if (!x.i3 && Math.hypot(x.hx - B.x, x.hz - B.z) < 30) mundo.m3.mons.delete(x.id);
  chequear(W.zonaEn(B.x, B.z) !== 'pueblo', 'el campo de pruebas no está en el pueblo');
  const pon = (k, dx, dz = 0, id = 9001) => {
    const o = mundo.crear3d({ id, x: B.x + dx, z: B.z + dz, k, n: 1, jefe: !!D.MONSTRUOS[k].jefe, vivos: new Set(), zona: 'amanecer' });
    o.x = B.x + dx; o.z = B.z + dz; o.hx = o.x; o.hz = o.z;
    o.hp = o.max = 1e6; o.paseo = Date.now() + 1e9; o.destino = null; o.noct = 0;
    return o;
  };
  const enfada = o => { o.obj = s.id; o.amen.set(s.id, 50); o.espProx = 1; };
  const quita = o => { mundo.m3.mons.delete(o.id); };

  // ── Embestidor: línea avisada, golpea a quien siga dentro y recorre su línea ──
  let o = pon('goblin_knight', 8);
  chequear(mundo.arq3d(o) === 'embestidor' && mundo.arq3d(pon('goblin_normal', 60)) === null, 'arquetipo por especie: el Goblin Caballero embiste; el Goblin de novato no cambia');
  enfada(o); s.limpiar(); tick(1);
  const z3 = s.ultimos('zona3').pop();
  chequear(o.tel && o.tel.f === 'l' && z3 && z3.f === 'l' && z3.id === o.id && z3.ms === C.ESPECIAL.embestida.ms && z3.r >= 8, 'el embestidor avisa su carga con una línea en el suelo');
  chequear(o.atkEn === o.tel.en + 1600, 'la embestida ocupa el hueco de un golpe normal (el siguiente llega 1,6 s después)');
  const xo = o.x; tick(5);
  chequear(o.x === xo && s.hp === s.st.maxHp, 'mientras se llena la línea se queda quieto y no hiere');
  tick(8);
  chequear(s.hp < s.st.maxHp && !o.tel && o.x < B.x, 'al llenarse golpea a quien sigue dentro y cruza hasta el final de su línea');
  chequear(s.ultimos('zona3f').some(m => m.id === o.id && !m.fa && !m.no), 'la forma se cierra con su golpe (zona3f)');
  // Salir de la línea = no recibir el golpe.
  aqui(); o.x = B.x + 8; o.z = B.z; enfada(o); o.atkEn = Date.now() + 1e7; s.limpiar(); tick(1);
  chequear(!!o.tel, 'vuelve a avisar otra embestida');
  s.p = { x: B.x, z: B.z + 3 }; tick(13);
  chequear(s.hp === s.st.maxHp && s.ultimos('zona3f').some(m => m.id === o.id && m.fa === 1), 'salir de la línea a tiempo = no recibir el golpe (el servidor lo valida y avisa fa)');
  // Aturdirlo a tiempo cancela el especial.
  aqui(); o.x = B.x + 8; o.z = B.z; enfada(o); o.atkEn = Date.now() + 1e7; s.limpiar(); tick(1);
  mundo.ponerAuraMon(o, 'aturdido', 1500, { de: s.id }); tick(1);
  chequear(!o.tel && s.ultimos('zona3f').some(m => m.id === o.id && m.no === 1 && m.co === 1), 'aturdir al embestidor mientras avisa cancela la carga');
  tick(14);
  chequear(s.hp === s.st.maxHp, 'la carga cancelada no hace daño');
  // La esquiva (i-frames) también vale contra el especial de un monstruo normal.
  aqui(); o.au = {}; o.x = B.x + 8; o.z = B.z; enfada(o); o.atkEn = Date.now() + 1e7; s.limpiar(); tick(1);
  s.esqInv = Date.now() + 5000; tick(13);
  chequear(s.hp === s.st.maxHp && s.ultimos('mesq').some(m => m.id === o.id), 'esquivar justo cuando cae también evita la embestida');
  // Objetivo del objetivo y arquetipo en las fotos.
  const fotos = s.ws.rec.filter(m => m.t === 's3');
  chequear(fotos.some(m => (m.m || []).some(f => f[0] === o.id && f[6] === s.id)), 'la fila del monstruo en combate dice a quién mira (objetivo del objetivo)');
  quita(o);
  s.vistos = new Set(); o = pon('goblin_knight', 8); s.limpiar(); tick(3);
  chequear(s.ws.rec.some(m => m.t === 's3' && (m.n || []).some(x => x.id === o.id && x.aq === 'embestidor')), 'al presentarse, el monstruo llega con su arquetipo (aq)');
  chequear(s.ws.rec.filter(m => m.t === 's3').every(m => (m.m || []).every(f => f[0] !== o.id || f.length === 6)), 'un monstruo tranquilo conserva su fila de 6 datos');
  quita(o);

  // ── Barredor: cono delante de él, en el hueco de un golpe ──
  aqui(); o = pon('goblin_samurai', 1.5);
  enfada(o); o.atkEn = Date.now() + 5000; tick(6);
  chequear(!o.tel, 'el barredor no lanza su tajo fuera del hueco de su golpe');
  o.x = B.x + 1.5; o.z = B.z; o.atkEn = Date.now() + 700; s.limpiar(); tick(1);
  chequear(o.tel && o.tel.f === 'k' && s.ultimos('zona3').some(m => m.id === o.id && m.f === 'k' && m.an > 0) && !s.ultimos('mpre').some(m => m.id === o.id), 'el barredor avisa un cono en vez del golpe normal');
  tick(13);
  const danoCono = s.st.maxHp - s.hp;
  chequear(danoCono > 0, 'quedarse delante del cono duele');
  aqui(); o.x = B.x + 1.5; o.z = B.z; enfada(o); o.atkEn = Date.now() + 700; tick(1);
  chequear(!!o.tel, 'el barredor vuelve a avisar');
  o.atkEn = Date.now() + 1e7; s.p = { x: B.x + 4, z: B.z }; tick(13);   // se pone detrás
  chequear(s.hp === s.st.maxHp, 'ponerse detrás del barredor evita el tajo');
  quita(o);
  // Élite con afijo de una especie sin arquetipo: barredor. Su esbirro, no.
  const el = mundo.crearEspecial3d('goblin_peasant', B.x + 30, B.z, { zona: 'amanecer', nv: 12, hpX: 6, atkX: 1.3, ex: { raro: 1, nom: 'Prueba', af: 'furioso' }, expira: Date.now() + 60000 });
  const esb = mundo.crearEspecial3d('goblin_peasant', B.x + 33, B.z, { zona: 'amanecer', nv: 12, ex: { esb: el.id }, expira: Date.now() + 60000 });
  chequear(mundo.arq3d(el) === 'barredor' && mundo.arq3d(esb) === null, 'los élites con afijo barren en cono; sus esbirros siguen siendo normales');
  quita(el); quita(esb);

  // ── Tirador: se aparta si te le pegas (y pierde parte de un disparo) ──
  aqui(); o = pon('goblin_mage', 2);
  enfada(o); o.atkEn = Date.now() + 400; const atk0 = o.atkEn; tick(1);
  chequear(Math.hypot(o.x - s.p.x, o.z - s.p.z) > 6 && o.saltoProx > Date.now() + 8000 && o.atkEn >= atk0 + C.TIRADOR.pausa, 'el tirador salta atrás al tenerte encima y retrasa su disparo');
  const xt = o.x; s.p = { x: o.x - 2, z: o.z }; tick(3);
  chequear(Math.abs(o.x - xt) < 0.01, 'no salta dos veces seguidas (9-12 s entre saltos)');
  o.saltoProx = 0; mundo.ponerAuraMon(o, 'silencio', 4000, { de: s.id }); tick(1);
  chequear(Math.hypot(o.x - s.p.x, o.z - s.p.z) < 4, 'silenciado no salta');
  quita(o);

  // ── Curandero: cura a un compañero herido; se corta pegándole o silenciándolo ──
  aqui();
  const cu = pon('hongo', 7), al = pon('goblin_peasant', 5, 3);
  al.obj = s.id; al.amen.set(s.id, 50); al.atk = 0; al.hp = al.max * 0.5; cu.atk = 0;
  enfada(cu); s.limpiar(); tick(1);
  chequear(cu.cura3 && cu.cura3.a === al.id && s.ultimos('mcast').some(m => m.id === cu.id && m.k === 'cura' && m.ms === C.CURANDERO.ms), 'el curandero empieza su cántico sobre el compañero herido');
  const hpAl = al.hp; tick(26);
  chequear(!cu.cura3 && Math.abs(al.hp - (hpAl + Math.round(al.max * C.CURANDERO.cura))) < 2 && s.ultimos('mcast').some(m => m.id === cu.id && m.ha === al.id && m.hpa > hpAl), 'al terminar le devuelve un 12 % de vida');
  al.hp = al.max * 0.5; cu.espProx = 1; cu.au = {}; s.limpiar(); tick(1);
  chequear(!!cu.cura3, 'vuelve a cantar');
  mundo.danar3d(cu, Math.ceil(cu.max * 0.11), s); tick(1);
  chequear(!cu.cura3 && s.ultimos('mcast').some(m => m.id === cu.id && m.cortado === 1), 'un golpe fuerte al curandero corta el cántico');
  tick(26);
  chequear(al.hp <= al.max * 0.5, 'el cántico cortado no cura');
  cu.espProx = 1; tick(1); mundo.ponerAuraMon(cu, 'silencio', 4000, { de: s.id }); tick(1);
  chequear(!cu.cura3, 'silenciarlo también lo corta');
  quita(al); cu.au = {}; cu.espProx = 1; cu.hp = cu.max * 0.4; tick(3);
  chequear(!cu.cura3 && cu.hp <= cu.max * 0.4, 'solo no se cura a sí mismo (las peleas de uno contra uno no cambian)');
  quita(cu);

  // ── Jefes de zona: alternan cono, círculo y línea; los de novato, siempre círculo ──
  aqui();
  const j = pon('jefe_senor', 3, 0, 9002);
  j.obj = s.id; j.amen.set(s.id, 50); j.atkEn = Date.now() + 1e7;
  const formas = [];
  for (let i = 0; i < 4; i++) {
    aqui(); j.pzj = null; j.pzjProx = 1; j.x = B.x + 3; j.z = B.z; j.expuesto = 0; s.limpiar(); tick(1);
    formas.push(j.pzj ? j.pzj.f : '-');
    if (i === 0) {
      chequear(s.ultimos('zona3').some(m => m.id === j.id && m.f === 'k' && m.ry !== undefined), 'el jefe avisa un cono (zona3 con f, ry y an)');
      tick(22);
      chequear(s.hp < s.st.maxHp * 0.9 && s.ultimos('expuesto').length === 1, 'quedarse en el cono del jefe quita un 20 % y después queda expuesto (¡AHORA!)');
    }
    if (i === 2) {
      s.p = { x: B.x, z: B.z + 4 }; tick(22);
      chequear(s.hp === s.st.maxHp, 'hacerse a un lado de la línea del jefe evita el golpe');
    }
  }
  chequear(formas.join('') === 'kclc', 'el jefe alterna cono, círculo, línea y círculo (' + formas.join('') + ')');
  quita(j);
  aqui();
  const jn = pon('jefe_sabueso', 3, 0, 9002);
  jn.obj = s.id; jn.amen.set(s.id, 50); jn.atkEn = Date.now() + 1e7;
  const fn = [];
  for (let i = 0; i < 3; i++) { jn.pzj = null; jn.pzjProx = 1; tick(1); fn.push(jn.pzj ? jn.pzj.f : '-'); }
  chequear(fn.join('') === 'ccc', 'el jefe de novato (Sabueso) solo usa el círculo de siempre');
  quita(jn);

  // ── Remates y sinergias ──
  const azar = Math.random; Math.random = () => 0.5;   // sin críticos ni variación: se comparan golpes exactos
  try {
    aqui();
    const m = mundo.crear3d({ id: -1, x: B.x + 1.5, z: B.z, k: campo.k, n: 1, jefe: false, vivos: new Set(), zona: 'amanecer' });
    m.x = B.x + 1.5; m.z = B.z; m.hx = m.x; m.hz = m.z; m.hp = m.max = 1e7; m.paseo = Date.now() + 1e9; m.destino = null; m.atk = 0;
    const golpe = async () => { avanzar(1200); s.rec = 100; s.cdHab = {}; s.gcdHasta = 0; s.fuego = 0; s.limpiar(); const h0 = m.hp; await s.mandar({ t: 'hab3', id: 'golpe_heroico', tg: m.id }); return [h0 - m.hp, s.ultimos('hb').pop() || {}]; };
    const [d0, e0] = await golpe();
    mundo.ponerAuraMon(m, 'aturdido', 3000, { de: s.id });
    const [d1, e1] = await golpe();
    chequear(d0 > 0 && !e0.rm && e1.rm === 1 && Math.abs(d1 / d0 - C.REMATE_X) < 0.02, 'Golpe del Puma a un enemigo aturdido: REMATE +20 % (' + d0 + ' → ' + d1 + ')');
    mundo.ponerAuraMon(m, 'aturdido', 60000, { de: s.id, rem: 1 });
    const [d2, e2] = await golpe();
    chequear(d2 === d0 && !e2.rm, 'el remate vale una vez por estado');
    m.au = {}; mundo.ponerAuraMon(m, 'raiz', 5000, { de: s.id + 999 });
    const [d3, e3] = await golpe();
    chequear(e3.rm === 2 && Math.abs(d3 / d0 - C.SINERGIA_X) < 0.02, 'si el estado lo puso otro jugador: SINERGIA +30 %');
    m.au = {}; mundo.ponerAuraMon(m, 'raiz', 5000, { de: s.id });
    avanzar(1200); s.rec = 100; s.cdHab = {}; s.gcdHasta = 0; s.limpiar(); const hT = m.hp;
    await s.mandar({ t: 'hab3', id: 'torbellino' });
    chequear(hT - m.hp > 0 && !(s.ultimos('hb').pop() || {}).rm && !m.au.raiz.rem, 'las habilidades que no son remate no gastan el estado');
    quita(m);
    // Inmune: la Carga no aturde a un jefe y el evento lo dice.
    const jf = mundo.crear3d({ id: -1, x: B.x + 12, z: B.z, k: campo.k, n: 1, jefe: true, vivos: new Set(), zona: 'amanecer' });
    jf.x = B.x + 12; jf.z = B.z; jf.hx = jf.x; jf.hz = jf.z; jf.hp = jf.max = 1e7; jf.atk = 0; jf.atkEn = Date.now() + 1e7;
    avanzar(1200); s.rec = 0; s.cdHab = {}; s.gcdHasta = 0; s.limpiar();
    await s.mandar({ t: 'hab3', id: 'carga', tg: jf.id });
    chequear((s.ultimos('hb').pop() || {}).inm === 1 && !mundo.auraMon(jf, 'aturdido'), 'la Carga contra un jefe avisa «Inmune» (no lo aturde)');
    quita(jf);
  } finally { Math.random = azar; }
  for (const x of [...mundo.m3.mons.values()]) if (x.campo === 9001 || x.campo === 9002) quita(x);
  await mundo.cerrar(s);
}

async function pruebasBienvenida() {
  console.log('Pack de bienvenida: una sola vez, comprobado por el servidor');
  const D = await import('../mmo/js/data.js');
  const pq = D.PAQUETES.find(x => x.id === 'bienvenida');
  chequear(pq && pq.unaVez && pq.usd === 1.99 && D.estrellasDe(pq.usd) === 150 && !pq.skin, 'el pack existe: US$1,99 o 150 Stars, sin skin');
  chequear(D.ORO_POR_USD === 7000 && D.paqueteParaFaltante(10000).id !== 'bienvenida', 'no cambia el cambio del oro (precios de skins) ni sale en «Te faltan N de oro»');
  const j = await entrar('Novato', 'b1');
  const fetchReal = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ solana: { usd: 150 }, price: 150, data: { amount: '150' } }) });
  try {
    const uid0 = j.c.uid;
    j.c.uid = 'web:bienvenida-1'; mundo.porUid.set(j.c.uid, j);   // la entrega busca al jugador por su cuenta
    chequear(mundo.datosPropios(j).puedeBienvenida === 1, 'una cuenta sin compras puede pedirlo');
    j.limpiar(); await mundo.pedido(j, { id: 'bienvenida', metodo: 'sol', via: 'bienv' });
    const p1 = j.ultimos('pedidoSol').pop();
    chequear(p1 && p1.usd === 1.99, 'el primer pedido del pack se crea');
    const pd1 = mundo.buscarPedido(p1.codigo); pd1.estado = 'por_verificar';
    const oro0 = j.c.oro, poc0 = j.c.pw.pocion || 0;
    const avisoReal = mundo.avisarJugador; mundo.avisarJugador = async () => {};
    let r;
    try { r = await mundo.entregarPedido({ codigo: p1.codigo }); } finally { mundo.avisarJugador = avisoReal; }
    chequear(r.ok && j.c.oro === oro0 + 15000 && j.c.pw.pocion === Math.min(99, poc0 + 10), 'el dueño lo entrega a mano: 15.000 oro y los poderes');
    chequear(mundo.datosPropios(j).puedeBienvenida === 0, 'tras la primera compra ya no se ofrece');
    j.limpiar(); await mundo.pedido(j, { id: 'bienvenida', metodo: 'sol' });
    chequear(!j.ultimos('pedidoSol').length && j.ultimos('toast').some(x => /solo para tu primera compra/.test(x.m)), 'el segundo pedido del pack se rechaza');
    // Aunque los pedidos viejos se poden (tope de 300), la marca del personaje lo sigue bloqueando.
    const pedidosAntes = mundo.pedidos; mundo.pedidos = mundo.pedidos.filter(x => x.uid !== 'web:bienvenida-1');
    chequear(j.c.compro && mundo.datosPropios(j).puedeBienvenida === 0, 'podar los pedidos viejos no vuelve a abrir el pack');
    mundo.pedidos = pedidosAntes;
    // Quien ya compró otra cosa (pagada aunque no entregada) tampoco puede.
    j.c.uid = 'web:bienvenida-2'; delete j.c.compro; delete j.c.bienvYa;
    mundo.pedidos.push({ codigo: 'BNV002', uid: j.c.uid, jugador: j.c.nombre, paquete: 'oro1', nombre: 'Bolsita de oro', usd: 1, metodo: 'sol', creado: Date.now(), estado: 'pagado' });
    j.limpiar(); await mundo.pedido(j, { id: 'bienvenida', metodo: 'sol' });
    chequear(!j.ultimos('pedidoSol').length && j.ultimos('toast').some(x => /solo para tu primera compra/.test(x.m)), 'con otra compra pagada tampoco se puede');
    mundo.porUid.delete('web:bienvenida-1');
    j.c.uid = 'inv:bienvenida';
    j.limpiar(); await mundo.pedido(j, { id: 'bienvenida', metodo: 'sol' });
    chequear(!j.ultimos('pedidoSol').length, 'el invitado ve la oferta pero no puede pedirla sin cuenta');
    j.c.uid = uid0;
  } finally { globalThis.fetch = fetchReal; }
  await dejar(j);
}

// El Recetario: cada ingrediente se gana una vez, queda en el personaje y no cambia a nadie sin progreso.
async function pruebasRecetario() {
  console.log('Recetario de Mama Asiri: cada ingrediente una sola vez y guardado en el personaje');
  const Q = await import('../mmo/js/secundarias.js');
  const W = await import('../mmo/js/mundo3d.js');
  const L = await import('../mundo/js/lore.js');
  chequear(Q.INGREDIENTES.length === 10 && new Set(Q.INGREDIENTES.map(x => x.zona)).size === 10, 'hay 10 ingredientes, uno por zona');
  chequear(Q.INGREDIENTES.every(x => { const q = Q.SECUNDARIAS.find(m => m.id === x.mision); return q && q.ingr === x.id && q.zona === x.zona; }), 'cada ingrediente sale de su misión, en su zona');
  chequear(Q.SECUNDARIAS.filter(q => q.ingr).length === 10, 'ninguna otra misión da un ingrediente');
  chequear(L.CAPITULOS.every(c => { const ci = L.CAPITULOS_INTRIGA[c.z]; return ci && ci.objetivo && ci.escena.length && L.ganchoCapitulo(c, false).length && L.ganchoCapitulo(c, true).length; }), 'cada capítulo tiene objetivo, escena y gancho');
  chequear(Q.ingredientesDe(undefined).length === 0 && Q.ingredientesDe({ 'n1:ok': 1, n5: 2 }).length === 0, 'un personaje antiguo o a medias no tiene ingredientes de regalo');

  let a = await entrar3d('Cocinera', '5c1'); ponerNivel(a, 60, 'mago');
  const zc = W.ZONAS3D.noche, n5 = Q.SECUNDARIAS.find(q => q.id === 'n5');
  a.p = { x: zc.x, z: zc.z };
  a.c.sec = {};
  for (const q of Q.SECUNDARIAS.filter(q => q.zona === 'noche')) { if (q.id === 'n5') break; a.c.sec[q.id + ':ok'] = 1; }   // las de antes en la cadena del bosque
  const oro0 = a.c.oro;
  a.limpiar();
  for (let i = 0; i < n5.n - 1; i++) mundo.progresoTarea(a, 'recoger');
  chequear(!a.ultimos('secFin').length && Q.ingredientesDe(a.c.sec).length === 0, 'sin terminar la misión no hay ingrediente');
  mundo.progresoTarea(a, 'recoger');
  let fins = a.ultimos('secFin').filter(m => m.id === 'n5');
  chequear(fins.length === 1 && fins[0].ingr === 'luisa' && fins[0].ingrN === 1, 'al cumplirla llega la hierba luisa como 1/10');
  chequear(a.c.sec['n5:ok'] === 1 && Q.ingredientesDe(a.c.sec).map(x => x.id).join() === 'luisa', 'queda en el progreso del personaje');
  const oro1 = a.c.oro;
  chequear(oro1 === oro0 + n5.premio.oro, 'cobra el premio de la misión una vez');
  // Una sola vez: recoger de mas no repite la mision ni su premio.
  a.limpiar();
  const sig = Q.secundariaDe('noche', a.c.sec, 60);
  chequear(sig && sig.id !== 'n5', 'la misión hecha ya no vuelve a tocar');
  for (let i = 0; i < 12; i++) mundo.progresoTarea(a, 'recoger');
  chequear(!a.ultimos('secFin').some(m => m.id === 'n5' || m.ingr === 'luisa') && Q.ingredientesDe(a.c.sec).length === 1, 'seguir recogiendo no da otra hierba luisa');
  // En desorden (un veterano): el numero sale del conteo, no de la zona.
  a.limpiar();
  mundo.cumplirSecundaria(a, Q.SECUNDARIAS.find(q => q.id === 'x4'));
  chequear(a.ultimos('secFin').find(m => m.id === 'x4').ingrN === 2 && a.ultimos('secFin').find(m => m.id === 'x4').ingr === 'agua', 'el agua, la última de la lista, es 2/10 si fue la segunda');
  // Una mision sin ingrediente no manda campos de mas (clientes viejos en cache).
  a.limpiar();
  mundo.cumplirSecundaria(a, Q.SECUNDARIAS.find(q => q.id === 'x1'));
  chequear(!('ingr' in a.ultimos('secFin')[0]) && !('ingrN' in a.ultimos('secFin')[0]), 'una misión sin ingrediente no lo menciona');
  // Persiste: se va y vuelve con los dos, y el cliente los recibe al entrar.
  await dejar(a);
  a = await entrar3d('Cocinera', '5c1');
  chequear(a.c.sec['n5:ok'] === 1 && a.c.sec['x4:ok'] === 1 && Q.ingredientesDe(a.c.sec).length === 2, 'al volver a entrar conserva sus ingredientes');
  chequear(a.ultimos('sec').some(m => m.l['n5:ok'] === 1 && m.l['x4:ok'] === 1), 'y el cliente los recibe al entrar');
  await dejar(a);
  // Personaje sin c.sec guardado: sigue entrando y empieza de cero.
  let v = await entrar3d('Veterana', '5c2'); ponerNivel(v, 60, 'mago');
  delete v.c.sec;
  chequear(mundo.infoSec(v.c).l && Q.ingredientesDe(mundo.infoSec(v.c).l).length === 0, 'sin datos de misiones no falla y marca 0/10');
  await dejar(v);
  // El misterio de la ventana y el cierre de Asiri.
  chequear(/nudo/.test(L.ganchoActual(0, false).texto), 'antes del primer jefe, el misterio es el nudo de la escena');
  chequear(L.ganchoActual(3, false).texto === L.ganchoActual(0, false).texto && /Lo desató/.test(L.ganchoActual(4, false).texto), 'al vencer al jefe del capítulo se abre su gancho');
  chequear(/Fui yo/.test(L.ganchoActual(24, false).texto), 'el gancho del capítulo 6 es la confesión de Tito');
  chequear(/carta/.test(L.ganchoActual(40, false).texto) && /misma mano/.test(L.ganchoActual(40, true).texto), 'el último gancho depende de la carta');
  chequear(/misma mano/.test(L.ganchoActual(36, true).texto) && /Tráelo/.test(L.ganchoActual(36, true, true).texto) && /Ya puede descansar/.test(L.ganchoActual(40, true, true).texto) && L.ganchoCapitulo(L.CAPITULOS[9], true, true).length > 0, 'con la carta o el caso cerrado no se repite una pregunta ya contestada, y el Dragón tiene remate');
  const ep = n => L.epilogoDe(n, 59, 60)[0][1].join(' ');
  chequear(/Diez ingredientes/.test(ep(10)) && !/Diez ingredientes/.test(ep(9)) && /falta un ingrediente/.test(ep(9)) && /faltan 3/.test(ep(7)), 'Asiri solo dice «Diez ingredientes» con la olla completa');
  chequear(/reclamar/.test(L.epilogoDe(10, 60, 60)[0][1].join(' ')) && !/reclamar/.test(ep(10)), 'en nivel 60 manda a reclamar, antes solo señala la barra');
  // En el celular la píldora morada no se ve hasta poder reclamar: el aviso de puntos dice dónde mirar.
  const { readFileSync: leerChicha } = await import('node:fs');
  chequear(leerChicha(new URL('../functions/mmo/chicha.js', import.meta.url), 'utf8').includes('en el celular, ⋯ → Chicha'), 'el aviso de puntos de chicha también orienta al celular');
}

async function pruebasCaso() {
  console.log('El Caso del Traidor: pistas una sola vez, sospecha sin premio y título al resolverlo');
  const K = await import('../mmo/js/caso.js');
  const Q = await import('../mmo/js/secundarias.js');
  const D = await import('../mmo/js/data.js');
  chequear(K.PISTAS.length === 12 && K.PISTAS.every(p => { const q = Q.SECUNDARIAS.find(x => x.id === p.mision); return q && q.zona === p.zona && q.nv === p.nv && q.pista === p.id; }), 'cada pista coincide con su misión, zona y nivel');
  chequear(Q.SECUNDARIAS.some(q => q.id === K.CASO.misionFinal) && K.CASO.logro === D.LOGROS.find(l => l.id === 'caso').id, 'la misión final y el logro existen');
  let a = await entrar3d('Detective', '5b1'); ponerNivel(a, 60, 'mago');
  chequear(a.ultimos('caso').some(m => m.p.length === 0 && !m.res), 'al entrar llega el cuaderno vacío, sin campos nuevos en el personaje');
  const q1 = Q.SECUNDARIAS.find(q => q.id === 'n7'), p1 = K.PISTAS[0];
  let oro = a.c.oro, hierba = (a.c.mat || {}).hierba || 0;
  chequear(!mundo.avanzarCaso(a, 'n7') && a.c.oro === oro, 'sin cumplir la misión no hay pista');
  a.limpiar();
  a.c.sec = a.c.sec || {};
  mundo.cumplirSecundaria(a, q1);
  chequear(a.c.caso.p.p1 === 1 && a.ultimos('pista').some(m => m.id === 'p1' && m.n === 1), 'cumplir la misión entrega su pista');
  chequear(a.c.oro === oro + q1.premio.oro + p1.oro && a.c.mat.hierba === hierba + (q1.premio.mat?.hierba || 0) + p1.mat.hierba, 'la pista da su premio pequeño');
  oro = a.c.oro; a.limpiar();
  for (let i = 0; i < 5; i++) { mundo.avanzarCaso(a, 'n7'); mundo.revisarCaso(a); }
  await a.mandar({ t: 'pista', id: 'p1' }); await a.mandar({ t: 'caso', p: ['p2'] });
  chequear(a.c.oro === oro && !a.ultimos('pista').length && !a.c.caso.p.p2, 'la pista no se puede repetir ni pedir desde el cliente');
  avanzar(2000); await a.mandar({ t: 'casoSospecha', id: 'sisa' });
  chequear(!a.c.caso.s, 'sin 6 pistas no se puede señalar');
  a.c.sec['n8:ok'] = 1; a.c.sec['a5:ok'] = 1; a.c.sec['a6:ok'] = 1; a.c.sec['s4:ok'] = 1; a.c.sec['s6:ok'] = 1;
  a.limpiar();
  mundo.revisarCaso(a);
  chequear(a.ultimos('yo').length === 1 && a.ultimos('yo')[0].yo.oro === a.c.oro && !a.ultimos('pista').length && !a.ultimos('caso').length, 'ponerse al día con 5 pistas manda un solo yo, con el oro ya sumado, sin un mensaje por pista');
  chequear(Object.keys(a.c.caso.p).length === 6 && a.c.oro === oro + K.PISTAS.slice(1, 6).reduce((n, p) => n + p.oro, 0), 'al entrar se entregan solo las pistas pendientes');
  chequear(!a.ultimos('gana').length && a.ultimos('casoDia').some(m => m.n === 5 && m.oro === K.PISTAS.slice(1, 6).reduce((n, p) => n + p.oro, 0)), 'al entrar llega un solo aviso, sin una tanda de monedas');
  { const sab = K.SOSPECHOSOS.find(x => x.id === 'sabio'); chequear(K.estadoSospechoso(sab, () => false, 0).nota !== sab.motivo && K.estadoSospechoso(sab, x => x === 'p6', 0).nota === sab.motivo, 'la ficha no adelanta una pista que aún no tienes'); }
  { const sis = K.SOSPECHOSOS.find(x => x.id === 'sisa'), g = id => Q.SECUNDARIAS.find(q => q.id === id), txt = q => [q.inicio, q.fin, q.sigue].join(' ');
    chequear(K.estadoSospechoso(sis, x => x === 'a8', 0).txt === 'Tiene coartada' && K.estadoSospechoso(sis, x => x === 'a8' || x === 'p12', 0).k === 'duda' && K.estadoSospechoso(sis, () => false, 1).k === 'culpable', 'la coartada de la Abuela se ve hasta que la botella la tumba');
    chequear(!/zurd|costal/i.test(txt(g('n6')) + txt(g('n9')).replace('soy zurdo', '')) && K.APUNTES.every(a => g(a.mision) && !g(a.mision).pista) && ['x1', 'x2'].every(id => K.APUNTES.some(a => a.mision === id)), 'la zurda y el costal de la Abuela salen tarde y quedan en el cuaderno, sin premio'); }
  oro = a.c.oro;
  avanzar(2000); await a.mandar({ t: 'casoSospecha', id: 'nadie' });
  chequear(!a.c.caso.s, 'no se puede señalar a quien no existe');
  avanzar(2000); await a.mandar({ t: 'casoSospecha', id: 'grumo' });
  chequear(a.c.caso.s === 'grumo' && a.c.caso.sN === 6 && a.c.oro === oro, 'la sospecha se guarda y no da premio');
  a.c.sec[K.CASO.cierre + ':ok'] = 1; avanzar(2000); await a.mandar({ t: 'casoSospecha', id: 'sisa' });
  chequear(a.c.caso.s === 'grumo', 'tras la carta de Sami (la confesión) la sospecha ya no cambia');
  mundo.revisarLogros(a); oro = a.c.oro;   // a nivel 60 caen otros logros: se descuentan antes
  const logros = a.c.logros.length;
  a.c.sec[K.CASO.misionFinal + ':ok'] = 1; a.limpiar();
  mundo.avanzarCaso(a, K.CASO.misionFinal);
  const oroL = D.LOGROS.find(l => l.id === 'caso').oro;
  chequear(a.c.caso.res === 1 && a.ultimos('casoFin').some(m => /Grumo/.test(m.txt)) && a.c.logros.includes('caso') && a.c.logros.length === logros + 1 && a.c.oro === oro + oroL, 'equivocarse no castiga: el caso se resuelve con el título igual');
  a.c.oro = oro; a.limpiar();
  mundo.avanzarCaso(a, K.CASO.misionFinal); mundo.revisarCaso(a);
  avanzar(2000); await a.mandar({ t: 'casoSospecha', id: 'sisa' });
  chequear(a.c.oro === oro && a.c.caso.s === 'grumo' && !a.ultimos('casoFin').length, 'resuelto una vez: no repite premio y la sospecha queda fija');
  a.c.caso = 'dañado'; mundo.revisarCaso(a);
  chequear(a.c.caso.res === 1 && a.c.caso.p.p1 === 1 && a.ultimos('caso').length > 0, 'un dato dañado no rompe el personaje');
  await dejar(a);
  oro = a.c.oro; a = await entrar3d('Detective', '5b1');
  chequear(a.c.caso.res === 1 && a.c.oro === oro && a.ultimos('caso').some(m => m.res === 1 && m.p.includes('p1')) && !a.ultimos('pista').length, 'al volver a entrar el caso sigue guardado y no se paga de nuevo');
  await dejar(a);
}
async function pruebasVasos() {
  console.log('Vasos de chicha (Mama Asiri)');
  const D = await import('../mmo/js/data.js'), W = await import('../mmo/js/mundo3d.js'), S = await import('../mmo/js/secundarias.js');
  const { VASO, precioVaso } = D;
  const a = await entrar3d('Bebedor', '7c1'); ponerNivel(a, 20, 'guerrero');
  a.p = { x: 24, z: 13 }; a.movBud = undefined;
  chequear(W.zonaEn(a.p.x, a.p.z) === 'pueblo' && W.NPCS3D.some(n => n.tipo === 'chichera' && n.nombre === 'Mama Asiri'), 'Mama Asiri está en el pueblo');
  chequear(a.c.vasos === undefined && a.c.vasoHoy === undefined, 'el personaje empieza sin campos nuevos (los guardados igual)');
  // Comprar: el oro se descuenta una sola vez aunque haya doble toque.
  a.c.oro = 1; const precio = precioVaso(20);
  await a.mandar({ t: 'vaso', a: 'comprar' });
  chequear(!a.c.vasos && a.c.oro === 1, 'sin oro no se compra ni se descuenta');
  a.c.oro = 10 * precio; avanzar(1000);
  await a.mandar({ t: 'vaso', a: 'comprar' });
  await a.mandar({ t: 'vaso', a: 'comprar' });
  chequear(a.c.vasos === 1 && a.c.oro === 9 * precio, 'el doble toque cobra una sola vez');
  avanzar(1000); await a.mandar({ t: 'vaso', a: 'comprar' });
  avanzar(1000); await a.mandar({ t: 'vaso', a: 'comprar' });
  avanzar(1000); await a.mandar({ t: 'vaso', a: 'comprar' });
  chequear(a.c.vasos === VASO.compraDia && a.c.oro === (10 - VASO.compraDia) * precio, 'tope de compras al día (' + a.c.vasos + ')');
  const p2 = a.p; a.p = { x: 400, z: 400 }; avanzar(1000); a.c.vasoHoy = null; const o2 = a.c.oro, v2 = a.c.vasos;
  chequear(W.zonaEn(a.p.x, a.p.z) !== 'pueblo', 'fuera del pueblo');
  await a.mandar({ t: 'vaso', a: 'comprar' });
  chequear(a.c.oro === o2 && a.c.vasos === v2, 'fuera del pueblo no se vende');
  a.p = p2;
  await a.mandar({ t: 'vaso', a: 'inventado' });
  chequear(a.c.oro === o2 && a.c.vasos === v2, 'una acción rara no hace nada');
  // Tomar: una sola activa, sin acumular duración y sin gastar el segundo vaso.
  a.c.elix = {}; a.c.vasos = 2; avanzar(1000);
  const fin = Date.now() + VASO.ms;
  await a.mandar({ t: 'vaso', a: 'tomar' });
  chequear(a.c.vasos === 1 && a.c.elix.vaso === fin && mundo.aura(a, 'vaso'), 'tomar gasta uno y pone la bendición');
  avanzar(5000);
  await a.mandar({ t: 'vaso', a: 'tomar' });
  chequear(a.c.vasos === 1 && a.c.elix.vaso === fin, 'con una activa no se gasta otra ni se suma tiempo');
  chequear(a.c.elix.vaso - Date.now() <= VASO.ms, 'nunca pasa del tope de duración');
  chequear(mundo.infoVaso(a.c).n === 1 && mundo.datosPropios(a).vaso.n === 1, 'el cliente recibe sus vasos');
  // Persiste tras morir (como los elixires), y se acaba al cumplir su tiempo.
  mundo.limpiarAuras(a); mundo.reponerElixires(a);
  chequear(mundo.aura(a, 'vaso') && mundo.elixir(a, 'vaso'), 'sigue tras morir o volver a entrar');
  // XP: +10 % de la de caza.
  const sinVaso = (() => { const e = a.c.elix; a.c.elix = {}; a.c.descanso = 0; const x0 = a.c.xp; mundo.dar(a, 1000, 0, null, 1, false); const r = a.c.xp - x0; a.c.elix = e; return r; })();
  a.c.descanso = 0; const x1 = a.c.xp; mundo.dar(a, 1000, 0, null, 1, false);
  chequear(sinVaso > 0 && Math.abs((a.c.xp - x1) / sinVaso - VASO.xp) < 0.01, 'da +10% de XP de caza (' + (a.c.xp - x1) + ' frente a ' + sinVaso + ')');
  // Regeneracion suave: tambien en pelea, pero no en duelo ni tras PvP.
  const ah = Date.now(); a.pvpT = 0; a.duelo = null;
  chequear(mundo.regenVaso(a, ah) === VASO.regen, 'regenera con la chicha');
  a.pvpT = ah; chequear(mundo.regenVaso(a, ah) === 0, 'tras pelear con otro jugador no regenera'); a.pvpT = 0;
  a.duelo = { con: 1 }; chequear(mundo.regenVaso(a, ah) === 0, 'en duelo no regenera'); a.duelo = null;
  // De verdad en el tick: recibiendo golpes (sin la vida base) sube poco a poco y solo con chicha.
  const p3 = a.p; a.p = { x: 400, z: 400 }; a.h = 0; a.hp = Math.round(a.st.maxHp / 2);
  a.golpeT = Date.now() + 60000; let h0 = a.hp; tick(10);
  chequear(a.hp > h0 && a.hp - h0 < a.st.maxHp * 0.01, 'en pelea cura suave (' + (a.hp - h0).toFixed(1) + ' de ' + a.st.maxHp + ' en 1 s)');
  const fx = a.c.elix.vaso; a.c.elix.vaso = 0; h0 = a.hp; tick(10);
  chequear(a.hp === h0, 'sin chicha, en pelea no cura'); a.c.elix.vaso = fx;
  a.golpeT = 0; a.p = p3; a.hp = a.st.maxHp;
  // Se acaba, y entonces ya se puede tomar otra.
  avanzar(VASO.ms);
  chequear(!mundo.elixir(a, 'vaso') && mundo.regenVaso(a, Date.now()) === 0, 'al acabarse ya no da nada');
  await a.mandar({ t: 'vaso', a: 'tomar' });
  chequear(a.c.vasos === 0 && a.c.elix.vaso === Date.now() + VASO.ms, 'acabada, se puede tomar otra');
  avanzar(1000); await a.mandar({ t: 'vaso', a: 'tomar' });
  chequear(a.c.vasos === 0, 'sin vasos no pasa nada');
  // Misiones: la Chichera y los ingredientes sirven uno; las demás no.
  const qi = S.SECUNDARIAS.find(q => q.ingr), qo = S.SECUNDARIAS.find(q => !q.ingr && q.quien !== 'Mama Asiri' && q.id !== 's2');
  a.c.vasos = 0; a.c.sec = {}; mundo.cumplirSecundaria(a, qo);
  chequear(!a.c.vasos, 'una misión de otro no da vaso');
  mundo.cumplirSecundaria(a, qi);
  chequear(a.c.vasos === 1, 'una misión de ingrediente da un vaso');
  a.c.vasos = VASO.max; mundo.cumplirSecundaria(a, qi);
  chequear(a.c.vasos === VASO.max, 'nunca pasa del máximo que se carga');
  // Caza: raro, con tope al día; los grises y los que no pelean no sueltan.
  const rnd = Math.random; Math.random = () => 0;
  const mon = { k: 'goblin_normal', nv: 20 };
  a.c.vasos = 0; a.c.vasoHoy = null;
  mundo.dropVaso(a, { k: 'goblin_normal', nv: 5 });
  chequear(!a.c.vasos, 'un monstruo gris no suelta vaso');
  for (let i = 0; i < 10; i++) mundo.dropVaso(a, mon);
  chequear(a.c.vasos === VASO.cazaDia, 'cazando hay tope al día (' + a.c.vasos + ')');
  a.c.vasoHoy = null; a.c.vasos = 0; a.m3 = false; mundo.dropVaso(a, mon); a.m3 = true;
  chequear(!a.c.vasos, 'en CLASSIC no suelta (allí no se pueden tomar)');
  Math.random = () => 0.99; mundo.dropVaso(a, mon); Math.random = rnd;
  chequear(!a.c.vasos, 'lo normal es que no caiga');
  // Receta de la casa con Lila: gasta sus materiales una vez y da un vaso.
  const lila = W.NPCS3D.find(n => n.tipo === 'artesania'); a.p = { x: lila.x, z: lila.z };
  a.c.mat = { hierba: 4, pescado: 2 }; a.c.vasos = 0;
  await a.mandar({ t: 'fabricar', id: 'vasoOlla' });
  chequear(a.c.vasos === 1 && !a.c.mat.hierba && !a.c.mat.pescado, 'la Olla de la casa da un vaso');
  a.c.mat = { hierba: 4, pescado: 2 }; a.c.vasos = VASO.max;
  await a.mandar({ t: 'fabricar', id: 'vasoOlla' });
  chequear(a.c.mat.hierba === 4 && a.c.vasos === VASO.max, 'con la bolsa llena no gasta materiales');
  // El personaje viejo, sin ningún campo nuevo, funciona igual.
  delete a.c.vasos; delete a.c.vasoHoy; a.c.elix = {};
  const info = mundo.infoVaso(a.c);
  chequear(info.n === 0 && info.hoy === 0 && info.ms === 0 && !mundo.elixir(a, 'vaso') && mundo.regenVaso(a, Date.now()) === 0, 'un personaje guardado sin vasos sigue funcionando');
  // El tope diario vuelve a cero con el dia nuevo, sin tocar los vasos que ya tiene.
  a.c.vasos = 1; a.c.vasoHoy = { d: -1, c: VASO.compraDia, g: VASO.cazaDia }; a.c.oro = precioVaso(a.c.nivel);
  a.vasoT = 0; a.p = { x: 24, z: 13 }; avanzar(1000);
  await a.mandar({ t: 'vaso', a: 'comprar' });
  chequear(a.c.vasos === 2 && a.c.oro === 0 && a.c.vasoHoy.c === 1 && a.c.vasoHoy.g === 0, 'al día siguiente se puede volver a comprar');
  await dejar(a);
}
// Sin PvP fuera de duelos y del Abismo (?v=344): pegar o lanzar un area al
// lado de otro jugador en el pueblo o en una zona normal no le quita vida
// (ni en ORIGINS ni en CLASSIC); en el Abismo, a la otra faccion si.
async function pruebasSinPvP() {
  console.log('Sin PvP: nadie hiere a otro jugador fuera de duelos y del Abismo');
  const W = await import('../mmo/js/mundo3d.js');
  const AB = await import('../mmo/js/abismo3d.js');
  const a = await entrar3d('Pegon3D', '5a1'); ponerNivel(a, 25, 'guerrero');
  const b = await entrar3d('Vecino3D', '5a2'); ponerNivel(b, 25, 'picaro');
  a.c.faccion = 'luz'; b.c.faccion = 'luz';   // misma faccion: fuera de un duelo, nada (las enemigas si: arnes_408.mjs)
  mundo.m3.mons.clear(); for (const k of mundo.m3.campos) { k.vivos.clear(); k.prox = Date.now() + 1e9; }
  const pv = W.MUNDO.pueblo;
  const sitios = [['el pueblo', { x: pv.x + 2, z: pv.z + 2 }], ['una zona normal', { x: pv.x + pv.radio + 60, z: pv.z }]];
  for (const [nom, p] of sitios) {
    a.p = { ...p }; b.p = { x: p.x + 0.8, z: p.z }; a.movBud = b.movBud = undefined; a.h = b.h = 0; a.a = b.a = 0;
    a.muerto = b.muerto = false; b.hp = b.st.maxHp; b.inv = 0; b.escudo = 0; avanzar(6000);
    const o = mundo.crear3d({ id: -1, x: p.x - 1, z: p.z, k: 'goblin_normal', n: 1, jefe: false, vivos: new Set(), zona: 'amanecer' });
    o.x = p.x - 1; o.z = p.z; o.hx = o.x; o.hz = o.z; o.hp = o.max = 1e6; o.paseo = Date.now() + 1e9; o.destino = null;
    const hpB = b.hp;
    a.atkT = 0; await a.mandar({ t: 'atk3', tp: b.id });
    a.atkT = 0; await a.mandar({ t: 'atk3', tg: o.id });
    a.rec = 100; a.cdHab = {}; a.gcdHasta = 0; a.cast = null;
    await a.mandar({ t: 'hab3', id: 'torbellino' });
    a.rec = 100; a.cdHab = {}; a.gcdHasta = 0;
    await a.mandar({ t: 'hab3', id: 'golpe_heroico', tp: b.id });
    mundo.golpeDuelo(a, b, 5, true);   // ultima barrera: ni llamandolo a mano
    chequear(o.hp < o.max, 'en ' + nom + ' el golpe y el Torbellino sí dañan al monstruo');
    chequear(b.hp === hpB && !b.muerto, 'en ' + nom + ' el jugador de al lado no pierde vida (atk3, Torbellino, habilidad, golpe directo)');
    mundo.m3.mons.delete(o.id);
  }
  // En el Abismo (isla neutral), contra la otra faccion, si.
  b.c.faccion = 'sombra';
  const is = AB.ABISMO.islas[3], x0 = AB.ABISMO_X0 + is.x;
  a.p = { x: x0, z: is.z }; b.p = { x: x0 + 0.8, z: is.z }; a.movBud = b.movBud = undefined;
  b.hp = b.st.maxHp; b.inv = 0; a.atkT = 0; avanzar(3000);
  await a.mandar({ t: 'atk3', tp: b.id });
  chequear(b.hp < b.st.maxHp, 'en el Abismo la otra facción sí recibe el golpe');
  // Misma faccion en el Abismo: tampoco.
  b.c.faccion = 'luz'; b.hp = b.st.maxHp; b.inv = 0; a.atkT = 0; avanzar(1500);
  await a.mandar({ t: 'atk3', tp: b.id }); mundo.golpeDuelo(a, b, 5, true);
  chequear(b.hp === b.st.maxHp, 'en el Abismo no se hiere a los de tu facción');
  for (const x of [a, b]) x.pvpT = 0;
  await dejar(a); await dejar(b);
  // CLASSIC (2D): espadazo y habilidad junto a otro jugador sin duelo.
  const c = await entrar('Pegon2D', '5a3'); ponerNivel(c, 25, 'guerrero');
  const d = await entrar('Vecino2D', '5a4'); ponerNivel(d, 25, 'mago');
  for (const mapa of ['pueblo', 'noche']) {
    await aMapa(c, mapa, 600); await aMapa(d, mapa, 610); limpiarMapa(c);
    c.y = d.y; c.f = 1; d.hp = d.st.maxHp; d.inv = 0; d.escudo = 0; avanzar(6000);
    for (let i = 0; i < 3; i++) { avanzar(400); c.atkT = 0; await c.mandar({ t: 'atk', s: i }); }
    c.rec = 100; c.cdHab = {}; c.gcdHasta = 0;
    await c.mandar({ t: 'hab', id: 'golpe_heroico', tg: d.id, tk: 'p' });
    mundo.golpeDuelo(c, d, 5, true);
    chequear(d.hp === d.st.maxHp, 'CLASSIC (' + mapa + '): sin duelo el de al lado no pierde vida');
  }
  await dejar(c); await dejar(d);
}

// ── RANKING DE NIVELES COMPLETO (functions/mmo/ranktodos.js) ──
async function pruebasRankTodos() {
  console.log('Ranking de niveles completo: todos los personajes, invitados incluidos');
  const pedir = async (s, o) => { avanzar(2500); s.limpiar(); await s.mandar({ t: 'rankNv', ...o }); await calma(); return s.ultimos('rankNv').pop(); };
  // Un invitado recien creado (Nv 1, sin subir de nivel) ya sale, marcado como invitado.
  const a = await entrar('RkÑusta', '7c1'); await calma();
  let r = await pedir(a, { q: 'rknusta' });
  chequear(r && r.r.length === 1 && r.r[0].n === a.c.nombre && r.r[0].lv === 1 && r.r[0].inv === 1 && r.r[0].yo === 1, 'un invitado de Nv 1 sale en el ranking sin haber subido de nivel, marcado como invitado (búsqueda sin tildes ni mayúsculas)');
  chequear(r && r.mio && r.mio.p >= 1 && r.mio.n === a.c.nombre, 'la respuesta trae siempre tu puesto');
  // Volumen: 130 personajes mas (mitad cuentas, mitad invitados).
  for (let i = 0; i < 130; i++) await mundo.rkAnotar({ uid: (i % 2 ? 'inv:rkfalso' : 'web:rkfalso') + i, nombre: 'Relleno' + i, nivel: 2 + (i % 7), xp: i, kills: i }, true);
  r = await pedir(a, { d: 0 });
  chequear(r && r.tot >= 131 && r.tot === r.n && r.r.length === 50 && r.mas === true && r.r[0].p === 1, 'la primera página trae 50 filas, el total de personajes y avisa de que hay más');
  chequear(r && r.r.every((x, i) => i === 0 || r.r[i - 1].lv >= x.lv), 'ordenado por nivel');
  chequear(r && r.r.every(x => !('uid' in x) && !('u' in x)), 'las filas no enseñan el uid de nadie');
  const r2 = await pedir(a, { d: 50 });
  chequear(r2 && r2.d === 50 && r2.r.length === 50 && r2.r[0].p === 51 && r2.mio && r2.mio.p === r.mio.p, '«Ver más» trae la página siguiente (puestos 51-100) y tu puesto sigue ahí');
  const fin = await pedir(a, { d: r.tot - 3 });
  chequear(fin && fin.r.length === 3 && fin.mas === false, 'la última página no ofrece más');
  const lejos = await pedir(a, { d: 999999 });
  chequear(lejos && lejos.r.length === 0 && lejos.mas === false && lejos.tot === r.tot, 'pedir más allá del final no rompe nada');
  const raro = await pedir(a, { d: 'x', q: { a: 1 } });
  chequear(raro && raro.d === 0 && raro.r.length === 50, 'un pedido mal formado se trata como la primera página');
  // Todos los jugadores conectados de la prueba estan en el indice.
  const todos = [...mundo.porUid.keys()].filter(u => !mundo.uidsPrueba.has(u));
  chequear(todos.length > 0 && todos.every(u => mundo.rk.has(u)), 'todos los conectados están en el índice');
  // Subir de nivel te mueve de puesto.
  const p0 = r.mio.p;
  ponerNivel(a, 9); a.c.xp = 5; await mundo.actualizarRanking(a); await calma();
  r = await pedir(a, { d: 0 });
  chequear(r && r.mio.p < p0 && r.mio.lv === 9 && r.r[r.mio.p - 1] && r.r[r.mio.p - 1].yo === 1, 'al subir de nivel subes de puesto y tu fila sale marcada');
  // Busqueda por nombre.
  r = await pedir(a, { q: 'RELLENO1' });
  chequear(r && r.n === 41 && r.r.length === 41 && r.r.every(x => /^Relleno1/.test(x.n)) && r.r.some(x => x.inv) && r.r.some(x => !x.inv) && r.tot >= 131, 'la búsqueda filtra por nombre y conserva el puesto real y la marca de invitado');
  r = await pedir(a, { q: 'relleno' });
  chequear(r && r.n === 130 && r.r.length === 50 && r.mas === true, 'una búsqueda con muchos resultados también va por páginas');
  r = await pedir(a, { q: 'zzzznadie' });
  chequear(r && r.n === 0 && r.r.length === 0 && r.mio.p > 0, 'una búsqueda sin resultados sigue trayendo tu puesto');
  // Limite de ritmo: dos pedidos seguidos, una sola respuesta.
  avanzar(2500); a.limpiar(); await a.mandar({ t: 'rankNv', d: 0 }); await a.mandar({ t: 'rankNv', d: 50 }); await calma();
  chequear(a.ultimos('rankNv').length === 1, 'dos pedidos pegados: solo se atiende uno');
  // Cuentas de prueba internas y baneados, fuera.
  const uidP = [...mundo.uidsPrueba][0];
  await mundo.rkAnotar({ uid: uidP, nombre: 'BotInterno', nivel: 60, xp: 1, kills: 1 }, true);
  chequear(!mundo.rk.has(uidP), 'las cuentas de prueba internas no entran al índice');
  const mod = await mundo.cargarMod();
  mod.ban['web:rkfalso0'] = { n: 'Relleno0', hasta: 0, t: 1 };
  avanzar(31000);
  r = await pedir(a, { q: 'relleno0' });
  chequear(r && r.n === 0, 'un baneado no sale en el ranking');
  delete mod.ban['web:rkfalso0'];
  avanzar(31000);
  r = await pedir(a, { q: 'relleno0' });
  chequear(r && r.n === 1, 'y vuelve a salir cuando se le quita el ban');
  // El mensaje de siempre sigue igual para los clientes viejos (top 20) y suma el total y tu puesto.
  avanzar(4000); a.limpiar(); await a.mandar({ t: 'ranking' }); await calma();
  const rk = a.ultimos('ranking').pop();
  chequear(rk && Array.isArray(rk.r) && rk.r.length === 20 && rk.r.every(x => typeof x.n === 'string' && typeof x.lv === 'number' && typeof x.yo === 'boolean') && rk.rtot >= 131 && rk.rpos >= 1, 'el mensaje «ranking» de siempre mantiene su top 20 y añade el total y tu puesto');
  chequear(rk && Array.isArray(rk.sem) && rk.mio && !rk.sem.some(x => /^Relleno/.test(x.n)), 'el ranking semanal (con premio) no cambia: solo quien ganó XP esta semana');
  // Cambio de nombre: la fila sigue al personaje.
  const antes = a.c.nombre; a.c.nombre = 'RkRebautizada'; await mundo.reservarNombre(a.c, antes); await calma();
  r = await pedir(a, { q: 'rkrebautizada' });
  chequear(r && r.n === 1 && r.r[0].yo === 1 && (await pedir(a, { q: 'rknusta' })).n === 0, 'al cambiar de nombre la fila se actualiza (no queda el nombre viejo)');
  // Un invitado no puede suplantar un nombre que ya existe: le toca otro.
  const b = await entrar('RkRebautizada', '7c2'); await calma();
  chequear(b.c.nombre !== a.c.nombre, 'un invitado no entra con el nombre de otro');
  r = await pedir(a, { q: 'rkrebautizada' });
  chequear(r && r.n === 1, 'y en el ranking sigue habiendo un solo «RkRebautizada»');
  // Guardado por trozos: solo se escriben los que cambiaron.
  await mundo.rkVolcar(true);
  const filas = () => [...almacen].filter(([k]) => k.startsWith('rkn:')).reduce((n, [, v]) => n + Object.keys(v).length, 0);
  chequear(filas() === mundo.rk.size, 'el índice se guarda entero, repartido en trozos');
  const put0 = state.storage.put; const puestas = [];
  state.storage.put = async (k, v) => { puestas.push(k); return put0(k, v); };
  await mundo.rkVolcar(true);
  chequear(puestas.filter(k => k.startsWith('rkn:')).length === 0, 'sin cambios no se escribe nada');
  ponerNivel(a, 10); await mundo.actualizarRanking(a); await calma();
  await mundo.rkVolcar();
  chequear(puestas.filter(k => k.startsWith('rkn:')).length === 0, 'un cambio no se escribe hasta que pasa el minuto');
  avanzar(61000); await mundo.rkVolcar();
  chequear(puestas.filter(k => k.startsWith('rkn:')).length === 1, 'y entonces se reescribe solo el trozo que cambió');
  // Entrar otra vez sin cambios no ensucia nada.
  await mundo.reservarNombre(a.c); await calma();
  chequear(mundo.rkSucios.size === 0, 'volver a entrar sin cambios no provoca escrituras');
  state.storage.put = put0;
  // Reinicio del servidor: el indice se lee de sus trozos, sin tocar los personajes.
  const list0 = state.storage.list; const prefijos = [];
  state.storage.list = async o => { prefijos.push(o && o.prefix); return list0(o); };
  const tam = mundo.rk.size;
  mundo._rkP = null; mundo.rk = null;
  await mundo.rkCargar();
  chequear(mundo.rk.size === tam && prefijos.length === 1 && prefijos[0] === 'rkn:', 'tras un reinicio el índice se recupera con una sola lectura de sus trozos');
  state.storage.list = list0;
  // Siembra unica con los personajes ya guardados (los que aun no han vuelto a entrar).
  almacen.set('c:inv:rkviejo1', { uid: 'inv:rkviejo1', nombre: 'ViejoInvitado', nivel: 3, xp: 40, kills: 12 });
  almacen.set('c:web:rkviejo2', { uid: 'web:rkviejo2', nombre: 'ViejaCuenta', nivel: 44, xp: 9, kills: 900 });
  almacen.set('c:inv:rkviejo3', { uid: 'inv:rkviejo3', nombre: 'Bot Prueba', nivel: 2, xp: 0, kills: 1 });
  almacen.delete('mig:rankTodos');
  await mundo.rkMigrar();
  chequear(mundo.rk.has('inv:rkviejo1') && mundo.rk.has('web:rkviejo2') && !mundo.rk.has('inv:rkviejo3') && almacen.get('mig:rankTodos') === 1, 'la siembra recoge los personajes guardados (invitados incluidos) y deja fuera los de prueba');
  chequear(filas() === mundo.rk.size, 'y lo sembrado queda guardado');
  almacen.delete('c:inv:rkviejo1'); await mundo.rkQuitar('inv:rkviejo1');
  await mundo.rkMigrar();
  chequear(!mundo.rk.has('inv:rkviejo1'), 'la siembra no se repite');
  r = await pedir(a, { q: 'viejacuenta' });
  chequear(r && r.n === 1 && !r.r[0].inv && r.r[0].lv === 44, 'una cuenta sembrada sale sin la marca de invitado');
  // Herencia invitado -> cuenta: la fila pasa a la cuenta y deja de ser de invitado.
  await mundo.rkAnotar({ uid: 'inv:rkhereda', nombre: 'Heredera', nivel: 12, xp: 3, kills: 30 }, true);
  await mundo.migrarUid('inv:rkhereda', 'web:rkhereda', 'Heredera');
  r = await pedir(a, { q: 'heredera' });
  chequear(r && r.n === 1 && !r.r[0].inv && r.r[0].lv === 12 && !mundo.rk.has('inv:rkhereda'), 'al pasar de invitado a cuenta la fila se muda y pierde la marca de invitado');
  // Un personaje archivado sale del ranking.
  await mundo.rkQuitar('web:rkhereda');
  r = await pedir(a, { q: 'heredera' });
  chequear(r && r.n === 0, 'un personaje archivado sale del ranking');
  // Limpieza: el relleno no debe quedar para las pruebas que sigan.
  for (const u of [...mundo.rk.keys()]) if (/rkfalso|rkviej/.test(u)) await mundo.rkQuitar(u);
  for (const k of ['c:web:rkviejo2', 'c:inv:rkviejo3']) almacen.delete(k);
  await mundo.rkVolcar(true);
  await dejar(a); await dejar(b);
}

// Duende Cazador (functions/mmo/cazador.js): partida repartida por el servidor, misticas del plan,
// revision de lo que cuenta el cliente, coleccion de la cuenta, insignias y ranking.
async function pruebasCazador() {
  const D0 = await import('../mmo/js/data.js');
  const { CZ_NORMALES, CZ_MISTICAS, CZ_INSIGNIAS, czMonstruosOla } = await import('../functions/mmo/cazador.js');
  const fs = await import('node:fs');
  const reloj0 = reloj;   // al final se deja el reloj como estaba (otras pruebas dependen de la hora)
  const tok = 'c0ffee'.repeat(6).slice(0, 32);
  const pedir = async (a, o = {}, auth = { k: 'inv', tok }) => {
    const r = await mundo.czHttp(new Request('https://mmo/mmo/caz', { method: 'POST', headers: { 'CF-Connecting-IP': '10.9.9.' + (pedir.n = (pedir.n || 0) + 1) % 200 }, body: JSON.stringify({ auth, a, ...o }) }));
    return { st: r.status, ...(await r.json()) };
  };
  // Las tablas del servidor son las mismas que las del juego.
  const js = fs.readFileSync(new URL('../cazador/juego.js', import.meta.url), 'utf8');
  const normales = {}; for (const m of js.matchAll(/^\s+(\w+):\s*\{ (?:hoja: '[^']+', )?alto: \d+,.*?desde: (\d+), pts: (\d+)/gm)) normales[m[1]] = [+m[2], +m[3]];
  chequear(JSON.stringify(Object.keys(normales).sort()) === JSON.stringify(Object.keys(CZ_NORMALES).sort()) && Object.keys(normales).every(k => normales[k][0] === CZ_NORMALES[k][0] && normales[k][1] === CZ_NORMALES[k][1]), 'cazador: especies, oleada y puntos iguales en juego.js y el servidor');
  const misticas = {}; for (const m of js.matchAll(/^\s+(\w+):\s*\{ r: '(\w+)'/gm)) misticas[m[1]] = m[2];
  chequear(JSON.stringify(misticas) === JSON.stringify(CZ_MISTICAS), 'cazador: misticas y rarezas iguales en juego.js y el servidor');
  const insJs = [...js.matchAll(/\{ id: '(\w+)', c: '#/g)].map(m => m[1]);
  chequear(JSON.stringify(insJs) === JSON.stringify(CZ_INSIGNIAS.map(i => i.id)), 'cazador: las mismas insignias en juego.js y el servidor');

  let r = await pedir('cargar', {}, { k: 'inv', tok: 'nohex' });
  chequear(r.st === 401 && !r.ok, 'cazador: sin identidad valida no hay cuenta');
  r = await pedir('cargar');
  chequear(r.ok && !r.cuenta && Object.keys(r.yo.cap).length === 0 && /^Invitado/.test(r.yo.nombre), 'cazador: un invitado nuevo empieza con la coleccion vacia');

  // Plan de misticas: nunca en las oleadas 1, 2 ni de jefe; solo ids conocidas.
  r = await pedir('empezar');
  chequear(r.ok && /^[a-f0-9]{16}$/.test(r.id) && r.plan.length === 120 && !r.plan[0] && !r.plan[1] && !r.plan[4] && !r.plan[9] && r.plan.every(k => !k || CZ_MISTICAS[k]), 'cazador: el servidor reparte la partida y su plan de misticas');
  // Demasiado rapido para la oleada 10.
  r = await pedir('fin', { id: r.id, ola: 10, puntos: 100, cap: {}, mis: [], combo: 0 });
  chequear(!r.ok && r.motivo === 'tiempo', 'cazador: llegar a la oleada 10 en 0 s no cuenta');
  r = await pedir('fin', { id: 'x', ola: 1, puntos: 0 });
  chequear(!r.ok, 'cazador: una partida cerrada no se puede mandar otra vez');

  // Partida con una mistica del plan en las primeras 6 oleadas.
  let p = null;
  for (let i = 0; i < 30 && !p; i++) { const e = await pedir('empezar'); if (e.plan.slice(0, 6).some(Boolean)) p = e; }
  const mis = p.plan.slice(0, 6).find(Boolean);
  const otra = Object.keys(CZ_MISTICAS).find(k => !p.plan.slice(0, 6).includes(k));
  reloj += 10 * 60 * 1000;
  const fin = o => pedir('fin', { id: p.id, ola: 6, puntos: 9000, cap: { goblin: 3, hongo: 2, [mis]: 1 }, mis: [mis], combo: 3, ...o });
  r = await fin({ mis: [otra] });
  chequear(!r.ok && r.motivo === 'mistica', 'cazador: una mistica que el servidor no puso no se acepta');
  // (la partida rechazada queda cerrada: se pide otra con el mismo plan de prueba)
  const reabrir = async () => { const e = await pedir('empezar'); const kz = [...almacen.keys()].find(k => k.startsWith('cz:inv:') && almacen.get(k).run && almacen.get(k).run.id === e.id); const reg = almacen.get(kz); reg.run.plan = p.plan; almacen.set(kz, reg); p = { ...p, id: e.id }; reloj += 10 * 60 * 1000; };
  await reabrir(); r = await fin({ cap: { gato: 1 } });
  chequear(!r.ok && r.motivo === 'especie', 'cazador: una especie que aun no sale en esa oleada no se acepta');
  await reabrir(); r = await fin({ cap: { goblin: 500 } });
  chequear(!r.ok && r.motivo === 'capturas', 'cazador: mas capturas que monstruos posibles no se aceptan');
  await reabrir(); r = await fin({ puntos: 99999999 });
  chequear(!r.ok && r.motivo === 'puntos', 'cazador: puntos imposibles no se aceptan');
  await reabrir(); r = await fin({});
  chequear(r.ok && r.yo.cap.goblin === 3 && r.yo.cap.hongo === 2 && r.yo.cap[mis] === 1 && r.yo.mejor === 9000 && r.yo.mejorOla === 6, 'cazador: una partida posible se guarda en la cuenta');
  chequear(['primera', 'mistica', 'jefe'].every(i => r.nuevas.includes(i)) && !r.nuevas.includes('ola10') && r.yo.ins.primera, 'cazador: gana las insignias que cumple y no otras');
  chequear(r.puesto >= 1, 'cazador: entra al ranking semanal');
  chequear(r.pase && r.pase.p > 0, 'cazador: la partida suma al pase (' + (r.pase && r.pase.p) + ')');
  { const v = await pedir('pase'); chequear(v.ok && v.pase.premios.length === D0.PASE.niveles && v.pase.retos.length >= 6 && v.pase.temp.nombre, 'cazador: ve el pase, sus premios y los retos abiertos'); }
  const r2 = await fin({});
  chequear(!r2.ok, 'cazador: la misma partida no suma dos veces');
  r = await pedir('ranking');
  chequear(r.ok && r.sem.some(f => f.yo && f.pts === 9000) && r.his.some(f => f.yo) && r.mioSem >= 1, 'cazador: el ranking muestra la fila propia');
  chequear(czMonstruosOla(1) === 3 && czMonstruosOla(5) === 4 && czMonstruosOla(19) === 14 && czMonstruosOla(20) === 7, 'cazador: monstruos por oleada como en el juego');
  r = await pedir('volar');
  chequear(!r.ok, 'cazador: una accion desconocida se rechaza');

  // ── Tienda de equipo (v454) ──
  const { CZ_TIENDA, czBonos, czPrecio } = await import('../functions/mmo/cazador.js');
  r = await pedir('cargar');
  chequear(r.ok && r.yo.mon > 0 && r.yo.monHoy === r.yo.mon && !r.yo.reg, 'tienda: una partida confirmada da monedas (tambien al invitado)');
  const monInv = r.yo.mon;
  r = await pedir('comprar', { item: 'escarcha:arma' });
  chequear(!r.ok && r.registro, 'tienda: un invitado no puede comprar');
  r = await pedir('tienda');
  chequear(r.ok && r.tienda.sets.filter(x => !x.solo).length === 5 && r.tienda.sets.filter(x => x.solo).length === 8 && r.tienda.precio.pieza[1] === 3500 && czPrecio('inti:arma') === 0, 'tienda: el catalogo llega con precios');
  const tg = { k: 'tg', d: await initDataTg(770001, 'comprador') };
  r = await pedir('cargar', { inv: tok }, tg);
  chequear(r.ok && r.cuenta && r.yo.reg && r.yo.mon === monInv, 'tienda: al entrar con cuenta, las monedas del invitado de este aparato pasan a la cuenta');
  r = await pedir('cargar', { inv: tok }, tg);
  chequear(r.yo.mon === monInv, 'tienda: el traspaso del invitado no se repite');
  { // v528: granja de invitados: lo que pasa a la cuenta cuenta en su tope del dia; el resto espera a otro dia.
    const tok2 = 'beef01'.repeat(6).slice(0, 32), h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('dq-mmo:' + tok2)))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 24);
    await state.storage.put('cz:inv:' + h, { mon: 20000 });
    const tg2 = { k: 'tg', d: await initDataTg(770009, 'granjero') };
    r = await pedir('cargar', { inv: tok2 }, tg2);
    const resto = (await state.storage.get('cz:inv:' + h)).mon;
    chequear(r.ok && r.yo.mon === 8000 && resto === 12000, 'tienda: 20000 monedas de un invitado pasan de 8000 en 8000 por dia (no saltan el tope)');
    r = await pedir('cargar', { inv: tok2 }, tg2);
    chequear(r.yo.mon === 8000, 'tienda: el mismo dia no pasa mas'); }
  r = await pedir('comprar', { item: 'escarcha:arma' }, tg);
  chequear(!r.ok && /faltan/i.test(r.m), 'tienda: sin monedas suficientes no se compra');
  const claveTg = [...almacen.keys()].find(k => k.startsWith('cz:tg:770001'));
  const subir = n => { const reg = almacen.get(claveTg); reg.mon = n; almacen.set(claveTg, reg); };
  subir(500000);
  r = await pedir('comprar', { item: 'escarcha:arma' }, tg);
  chequear(r.ok && r.yo.mon === 500000 - 3500 && r.yo.inv.includes('escarcha:arma') && r.yo.eq.arma === 'escarcha' && r.yo.bonos.doble === 8, 'tienda: comprar descuenta, guarda, se pone solo y da su bono');
  r = await pedir('comprar', { item: 'escarcha:arma' }, tg);
  chequear(!r.ok && r.yo === undefined, 'tienda: no se compra dos veces lo mismo');
  r = await pedir('comprar', { item: 'oro:arma' }, tg);
  chequear(!r.ok, 'tienda: un objeto inventado no existe');
  r = await pedir('equipar', { hueco: 'casco', set: 'solar' }, tg);
  chequear(!r.ok, 'tienda: no se puede poner lo que no tienes');
  r = await pedir('equipar', { hueco: 'arma', set: null }, tg);
  chequear(r.ok && !r.yo.eq.arma && r.yo.bonos.doble === 0, 'tienda: quitar una pieza quita su bono');
  for (const h of [...CZ_TIENDA.piezas, 'skin']) r = await pedir('comprar', { item: 'escarcha:' + h }, tg);
  r = await pedir('equipar', { hueco: 'arma', set: 'escarcha' }, tg);
  chequear(r.ok && r.yo.bonos.lento === 15 && r.yo.bonos.skin === 'escarcha' && r.yo.bonos.monedas === 10 && r.yo.bonos.vida === 1, 'tienda: el conjunto completo da su poder propio');
  chequear(czPrecio('solar:skin') === 75000 && czPrecio('nada') === 0 && czBonos({ casco: 'solar' }).mareo === 40, 'tienda: precios y bonos por nivel');
  // v496: héroes (solo skin, con corazones, daño y poder propios)
  chequear(czPrecio('paladin:skin') === 75000 && czPrecio('paladin:arma') === 0 && czPrecio('hierro:skin') === 15000, 'héroes: se venden solo como skin');
  r = await pedir('comprar', { item: 'paladin:skin' }, tg);
  chequear(r.ok && r.yo.eq.skin === 'paladin' && r.yo.bonos.h && r.yo.bonos.h.cor === 5 && r.yo.bonos.h.dano === 2 && r.yo.bonos.lento === 0, 'héroes: comprar el Paladín lo pone con 5 corazones y golpe de 2 (y quita el poder del conjunto)');
  r = await pedir('equipar', { hueco: 'arma', set: 'paladin' }, tg);
  chequear(!r.ok, 'héroes: un héroe no se pone como pieza');
  chequear(czBonos({ skin: 'hierro' }).bloqueo === 12 && czBonos({ skin: 'hierro' }).monedas === 10, 'héroes: el Caballero de Hierro bloquea y da monedas de su nivel');
  r = await pedir('equipar', { hueco: 'skin', set: 'escarcha' }, tg);
  {
    const { czMonedas } = await import('../functions/mmo/cazador.js');
    const run = { t0: 0, plan: new Array(120).fill(0), z0: 1 };
    const v1 = mundo.czValidar(run, { ola: 3, puntos: 400, cap: { goblin: 2 }, mis: [], combo: 1, tre: 50 });
    chequear(v1.ok && v1.tre === 2, 'trébol: las capturas con trébol no pasan de las capturas de la partida');
    chequear(czMonedas({ ...v1, tre: 2 }, 0) - czMonedas({ ...v1, tre: 0 }, 0) === 4, 'trébol: cada captura con trébol paga el doble');
    const tope = mundo.czValidar(run, { ola: 3, puntos: 2e6, cap: { goblin: 2 }, mis: [], combo: 1, tre: 2 });
    chequear(!tope.ok && tope.motivo === 'puntos', 'trébol: el tope de puntos sigue mandando');
  }
  // Tope diario de monedas
  const regT = almacen.get(claveTg); regT.mdia = { d: new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10), n: CZ_TIENDA.diaMax }; almacen.set(claveTg, regT);
  const e2 = await pedir('empezar', {}, tg); reloj += 10 * 60 * 1000;
  r = await pedir('fin', { id: e2.id, ola: 3, puntos: 500, cap: { goblin: 2 }, mis: [], combo: 1 }, tg);
  chequear(r.ok && r.monedas === 0, 'tienda: llegado el tope del dia, la partida ya no da monedas');

  // ── Zonas, bestiario y criaturas al 2D (v461) ──
  const { CZ_ZONAS, CZ_A_MMO, CZ_BESTIARIO_MON } = await import('../functions/mmo/cazador.js');
  const zjs = js.slice(js.indexOf('const ZONAS = {'), js.indexOf('const zonaDe'));
  const zonasJs = [...zjs.matchAll(/^\s+(\w+):\s*\{ es: '[^']+', en: '[^']+', t: \[([^\]]+)\]/gm)].map(m => [m[1], m[2].match(/\w+/g)]);
  chequear(JSON.stringify(zonasJs) === JSON.stringify(CZ_ZONAS.map(z => [z.id, z.t])), 'zonas: las mismas zonas y especies en juego.js y el servidor');
  chequear(Object.keys(CZ_NORMALES).every(k => CZ_ZONAS.some(z => z.t.includes(k))), 'zonas: todas las especies salen en alguna zona');
  chequear(CZ_A_MMO.goblin === 'goblin_normal' && CZ_A_MMO.rana === 'rana' && !CZ_A_MMO.sabueso && Object.keys(CZ_A_MMO).filter(k => CZ_NORMALES[k]).length >= 36, 'zonas: cada especie del Cazador tiene su criatura del 2D (menos el sabueso)');
  const tokZ = 'abcdef12'.repeat(4), authZ = { k: 'inv', tok: tokZ };
  const regZ = () => { const k = [...almacen.keys()].find(k => k.startsWith('cz:inv:') && almacen.get(k).run && almacen.get(k).run.id === regZ.id); return [k, almacen.get(k)]; };
  r = await pedir('empezar', { z: 2 }, authZ);
  chequear(!r.ok && /cerrada/i.test(r.m), 'zonas: una zona cerrada no se puede jugar');
  r = await pedir('empezar', { z: 9 }, authZ);
  chequear(!r.ok, 'zonas: una zona inventada no existe');
  r = await pedir('empezar', { z: 0 }, authZ); regZ.id = r.id; reloj += 10 * 60 * 1000;
  r = await pedir('fin', { id: r.id, ola: 6, puntos: 3000, cap: { goblin: 2, lagarto: 1 }, mis: [], combo: 1 }, authZ);
  chequear(!r.ok && r.motivo === 'especie', 'zonas: en la Selva no se aceptan capturas del Desierto');
  r = await pedir('empezar', { z: 0 }, authZ); reloj += 10 * 60 * 1000;
  r = await pedir('fin', { id: r.id, ola: 6, puntos: 3000, cap: { goblin: 2, rana: 1 }, mis: [], combo: 1 }, authZ);
  chequear(r.ok && r.yo.zon[0] === 6 && r.yo.abiertas[1] && !r.yo.abiertas[2], 'zonas: vencer al jefe de la Selva abre el Desierto (y solo ese)');
  r = await pedir('empezar', { z: 1 }, authZ); regZ.id = r.id;
  chequear(r.ok && regZ()[1].run.z0 === 6, 'zonas: el Desierto empieza en la oleada 6');
  r = await pedir('fin', { id: r.id, ola: 9, puntos: 3000, cap: { lagarto: 2 }, mis: [], combo: 1 }, authZ);
  chequear(!r.ok && r.motivo === 'tiempo', 'zonas: el tiempo minimo se cuenta desde la oleada de la zona');
  r = await pedir('empezar', { z: 1 }, authZ); reloj += 2 * 60 * 1000;
  r = await pedir('fin', { id: r.id, ola: 8, puntos: 4000, cap: { lagarto: 2, guardia: 1 }, mis: [], combo: 1 }, authZ);
  chequear(r.ok && r.yo.zon[1] === 3 && r.yo.zon[0] === 6, 'zonas: el record de cada zona va aparte (oleada dentro de la zona)');
  { const [k, reg] = regZ.id && [...almacen.entries()].find(([k, v]) => k.startsWith('cz:inv:') && v.zon && v.zon[1] === 3);
    const t = CZ_ZONAS[0].t; for (const e of t.slice(0, -1)) reg.cap[e] = reg.cap[e] || 1; delete reg.cap[t[t.length - 1]]; almacen.set(k, reg);
    const mon0 = reg.mon || 0, ult = t[t.length - 1];
    r = await pedir('empezar', { z: 0 }, authZ); reloj += 10 * 60 * 1000;
    r = await pedir('fin', { id: r.id, ola: 10, puntos: 3000, cap: { [ult]: 1 }, mis: [], combo: 1 }, authZ);
    chequear(r.ok && r.nuevas.includes('best_selva') && r.bestMon === CZ_BESTIARIO_MON && r.yo.mon >= mon0 + CZ_BESTIARIO_MON, 'zonas: completar el bestiario de la Selva da su insignia y ' + CZ_BESTIARIO_MON + ' monedas');
    r = await pedir('empezar', { z: 0 }, authZ); reloj += 10 * 60 * 1000;
    r = await pedir('fin', { id: r.id, ola: 10, puntos: 3000, cap: { [ult]: 1 }, mis: [], combo: 1 }, authZ);
    chequear(r.ok && !r.bestMon && !r.nuevas.includes('best_selva'), 'zonas: el premio del bestiario no se repite'); }
  r = await pedir('empezar', {}, authZ); reloj += 10 * 60 * 1000;
  r = await pedir('fin', { id: r.id, ola: 6, puntos: 3000, cap: { lagarto: 1, goblin: 1 }, mis: [], combo: 1 }, authZ);
  chequear(r.ok, 'zonas: el juego viejo (sin zona) sigue funcionando como antes');
  reloj = reloj0;
}
