// ═══════════════════════════════════════════════════════
// Fuzzer del servidor de DUENDE QUEST (v527): manda miles de mensajes rotos o maliciosos a world.js REAL
// (2D y 3D) y comprueba que ni revienta ni deja al personaje con números imposibles
// (oro negativo o NaN, vida infinita, posición NaN, inventario roto...).
//
//   node tools/fuzz_mmo.mjs            (semilla fija: siempre los mismos mensajes)
//   SEMILLA=7 N=4000 node tools/fuzz_mmo.mjs
//
// tools/ no se publica (.assetsignore).
// ═══════════════════════════════════════════════════════
import { readFileSync, readdirSync } from 'node:fs';
import { MmoWorld } from '../functions/mmo/world.js';

let reloj = 1_800_000_000_000 + 7 * 60 * 1000;
const dateNowReal = Date.now;
Date.now = () => reloj;

const almacen = new Map();
const state = {
  storage: {
    get: async k => (almacen.has(k) ? structuredClone(almacen.get(k)) : undefined),
    put: async (k, v) => { for (const [q, w] of k && typeof k === 'object' ? Object.entries(k) : [[k, v]]) almacen.set(q, structuredClone(w)); },
    delete: async k => almacen.delete(k),
    list: async (o = {}) => new Map([...almacen].filter(([k]) => (!o.prefix || k.startsWith(o.prefix))).slice(0, o.limit || 1e9)),
  },
  blockConcurrencyWhile: f => f(),
};
const mundo = new MmoWorld(state, {});
mundo.asedioAuto = false;

class WsFalso {
  constructor() { this.l = {}; this.rec = []; }
  accept() {}
  addEventListener(t, f) { (this.l[t] = this.l[t] || []).push(f); }
  send(txt) { if (this.rec.length > 200) this.rec.length = 0; this.rec.push(txt); }
  close() { this.cerrado = true; }
  emitir(t, ev) { for (const f of this.l[t] || []) f(ev); }
}
async function entrar(nombre, n, m3) {
  const ws = new WsFalso();
  mundo.abrir(ws);
  const s = [...mundo.sesiones.values()].pop();
  const tok = String(n).repeat(32).slice(0, 32).replace(/[^a-f0-9]/g, 'a');
  ws.emitir('message', { data: JSON.stringify({ t: 'hola', auth: { k: 'inv', tok }, nombre, modo: m3 ? '3d' : undefined }) });
  for (let i = 0; i < 300 && !s.c; i++) await new Promise(r => setTimeout(r, 10));
  if (mundo.bucle) { clearInterval(mundo.bucle); mundo.bucle = 1; }
  return s;
}

// ── Vocabulario: todos los tipos de mensaje y todas las acciones que aparecen en el servidor ──
const fuentes = readdirSync(new URL('../functions/mmo/', import.meta.url)).filter(f => f.endsWith('.js')).map(f => readFileSync(new URL('../functions/mmo/' + f, import.meta.url), 'utf8')).join('\n');
const PALABRAS = [...new Set([...fuentes.matchAll(/case '([a-zA-Z0-9_]{1,24})'/g)].map(m => m[1]))];
const CAMPOS = ['a', 'id', 'i', 'n', 'k', 'x', 'y', 'z', 'f', 'm', 'nv', 'cant', 'ry', 'dx', 'dz', 'r', 'tipo', 'slot', 'ranura', 'objetivo', 'canal', 'para', 'de', 'cod', 'tok', 'v', 'q', 'p', 'h', 'mapa', 'zona', 'w', 'sq', 'seg', 'lado', 'clase', 'nombre', 'precio', 'oro'];
let semilla = Number(process.env.SEMILLA || 1) >>> 0;
const azar = () => { semilla = (semilla * 1664525 + 1013904223) >>> 0; return semilla / 4294967296; };
const de = a => a[Math.floor(azar() * a.length)];
const RAROS = [() => NaN, () => Infinity, () => -Infinity, () => -1, () => 0, () => 1e308, () => -1e9, () => 2 ** 53 + 7, () => 0.5, () => '__proto__', () => 'constructor',
  () => 'x'.repeat(900), () => '<img src=x onerror=alert(1)>', () => null, () => true, () => [], () => [1, 'a', null], () => ({}), () => ({ __proto__: { oro: 1e9 } }),
  () => de(PALABRAS), () => String(Math.floor(azar() * 40)), () => Math.floor(azar() * 40) - 5, () => azar() * 3000 - 500, () => '-1', () => 'NaN', () => '1e9'];
function basura() {
  const m = { t: de(PALABRAS) };
  const n = 1 + Math.floor(azar() * 5);
  for (let i = 0; i < n; i++) m[de(CAMPOS)] = azar() < 0.35 ? de(PALABRAS) : de(RAROS)();
  return m;
}

// ── Lo que nunca puede pasar ──
const finito = v => typeof v === 'number' && Number.isFinite(v);
function problemas(s) {
  const c = s.c, mal = [];
  if (!c) return ['sin personaje'];
  if (!finito(c.oro) || c.oro < 0) mal.push('oro=' + c.oro);
  if (!Number.isInteger(c.nivel) || c.nivel < 1 || c.nivel > 100) mal.push('nivel=' + c.nivel);
  if (!finito(c.xp) || c.xp < 0) mal.push('xp=' + c.xp);
  if (s.hp !== undefined && !finito(s.hp)) mal.push('hp=' + s.hp);
  for (const k of ['x', 'y', 'z']) if (s[k] !== undefined && s[k] !== null && !finito(s[k])) mal.push(k + '=' + s[k]);
  if (s.p) for (const k of ['x', 'y', 'z']) if (s.p[k] !== undefined && !finito(s.p[k])) mal.push('p.' + k + '=' + s.p[k]);
  if (c.bolsa && !Array.isArray(c.bolsa)) mal.push('bolsa no es lista');
  if (Array.isArray(c.bolsa) && c.bolsa.some(it => it === null || typeof it !== 'object')) mal.push('bolsa con hueco roto');
  if (c.mat) for (const [k, v] of Object.entries(c.mat)) if (!finito(v) || v < 0) mal.push('mat.' + k + '=' + v);
  if (c.casa && c.casa.mt) for (const [k, v] of Object.entries(c.casa.mt)) if (!finito(v) || v < 0) mal.push('casa.mt.' + k + '=' + v);
  if (Object.prototype.hasOwnProperty.call(Object.prototype, 'oro') || ({}).oro !== undefined) mal.push('prototipo contaminado');
  let txt = '';
  try { txt = JSON.stringify(c); } catch (e) { mal.push('no se puede guardar: ' + e.message); }
  if (txt.length > 400_000) mal.push('personaje enorme: ' + txt.length + ' bytes');
  return mal;
}

const errores = new Map();
const errorReal = console.error;
console.error = (...a) => { if (String(a[0]).includes('MODULE_TYPELESS')) return; const k = String(a.map(x => (x && x.stack) ? x.stack.split('\n').slice(0, 2).join(' | ') : x).join(' ')).slice(0, 240); errores.set(k, (errores.get(k) || 0) + 1); };
console.log = () => {};
const log = (...a) => process.stdout.write(a.join(' ') + '\n');

const N = Number(process.env.N || 3000);
const s2 = await entrar('Fuzz2D', 'b', false);
const s3 = await entrar('Fuzz3D', 'c', true);
for (const s of [s2, s3]) {   // personaje rico y alto: llega a más caminos del código
  s.c.oro = 50000; s.c.nivel = Number(process.env.NV || 60); s.st = mundo.stats(s.c); s.hp = s.st.maxHp;
  s.c.casa = s.c.casa || {}; s.c.casa.mt = { tabla: 50, piedra: 50, hierro: 30, cuerda: 30, pua: 5 };
  s.c.mat = Object.assign(s.c.mat || {}, { madera: 50, piedra: 50, hierro: 50, cristal: 20 });
}
const malos = new Map();
let enviados = 0;
for (let i = 0; i < N; i++) {
  for (const s of [s2, s3]) {
    const m = basura();
    s.cuenta = 0; s.ventana = 0;
    try { await mundo.recibir(s, JSON.stringify(m)); } catch (e) { const k = 'LANZA ' + m.t + ': ' + String(e && e.message).slice(0, 120); errores.set(k, (errores.get(k) || 0) + 1); }
    enviados++;
    for (const p of problemas(s)) if (!malos.has(p.split('=')[0])) malos.set(p.split('=')[0], { p, m: JSON.stringify(m).slice(0, 300) });
    if (!s.c) break;
  }
  if (i % 10 === 0) { reloj += 100; try { mundo.tick(); } catch (e) { const k = 'TICK: ' + String(e && e.stack).split('\n').slice(0, 2).join(' | '); errores.set(k, (errores.get(k) || 0) + 1); } }
  if (i % 50 === 0) { reloj += 700; }
}
Date.now = dateNowReal;
log(`Fuzz: ${enviados} mensajes con ${PALABRAS.length} tipos/acciones (semilla ${process.env.SEMILLA || 1}).`);
log(`Errores de servidor distintos: ${errores.size}`);
for (const [k, n] of [...errores].sort((a, b) => b[1] - a[1]).slice(0, 25)) log(`  ×${n}  ${k}`);
log(`Estados imposibles: ${malos.size}`);
for (const [, v] of malos) log(`  ✗ ${v.p}   ← tras ${v.m}`);
process.exit(errores.size || malos.size ? 1 : 0);
