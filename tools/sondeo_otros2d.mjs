// ¿Se ve el cuerpo de los OTROS jugadores en CLASSIC (2D)? Dos Chrome contra mmo_local: B mira a A.
// Uso: node tools/sondeo_otros2d.mjs [carpeta de fotos]   (MOVIL=1 para el celular)
import fs from 'node:fs';
import path from 'node:path';
import { abrirNavegador } from './cdp.mjs';

const BASE = 'http://localhost:8787', SALIDA = path.resolve(process.argv[2] || 'fotos-sondeo');
fs.mkdirSync(SALIDA, { recursive: true });
const J = JSON.stringify;
const dev = async js => { const r = await (await fetch(BASE + '/__dev?js=' + encodeURIComponent(js))).json(); if (!r.ok) throw new Error('__dev: ' + r.e); return r.v; };
const ESPIA = `try { localStorage.setItem('dq_mmo_sonido', '0'); } catch (e) {}
window.__esp = [];
const _di = CanvasRenderingContext2D.prototype.drawImage;
CanvasRenderingContext2D.prototype.drawImage = function (img, ...r) {
  if (window.__espOn && img && /duende_anim|anim_|skins\\//.test(img.src || '')) { const m = this.getTransform(); window.__esp.push([(img.src || '').split('/').pop().split('?')[0], +this.globalAlpha.toFixed(2), Math.round(m.e)]); }
  return _di.call(this, img, ...r);
};`;
const MOVIL = !!process.env.MOVIL;
async function entrar() {
  const nav = await abrirNavegador(MOVIL ? { ancho: 390, alto: 780, movil: true } : { ancho: 900, alto: 620 });
  await nav.cmd('Page.addScriptToEvaluateOnNewDocument', { source: ESPIA });
  await nav.ir(BASE + '/mmo/'); await nav.esperar(3500);
  await nav.js(`document.querySelector('#b-jugar').click(); 1`);
  await nav.esperarA('!!(window.__dq && window.__dq.yo)', 30000);
  nav.nombre = await nav.js('window.__dq.yo.nombre');
  return nav;
}
const A = await entrar(), B = await entrar();
await A.esperar(3000);
for (const n of [A, B]) await n.js(`document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); 1`);
// A se pone junto a B.
const pos = await B.js('JSON.stringify([window.__dq.P.x, window.__dq.P.y])');
for (const [sk, et] of [['comun', 'base'], ['esmeralda', 'esmeralda'], ['tactico', 'tactico']]) {
  await dev(`(() => { const s = jug(${J(A.nombre)}); if (!s.c.skins.includes(${J(sk)})) s.c.skins.push(${J(sk)}); s.c.skin = ${J(sk)}; mundo.actualizarYo(s); mundo.aClave(s.k, { t: 'pa', ...mundo.infoApariencia(s) }); return 1; })()`);
  await A.esperar(1500);
  const q = await B.js(`JSON.stringify([...window.__dq.otros.values()].map(q => ({ n: q.n || q.nombre, x: Math.round(q.x), y: Math.round(q.y), sk: q.sk, muerto: q.muerto, a: q.a, fl: q.fl, ult: q.t ? Math.round(performance.now() - q.t) : null })))`);
  await B.js(`window.__esp = []; window.__espOn = 1; 1`); await B.esperar(600);
  const l = JSON.parse(await B.js(`window.__espOn = 0; JSON.stringify(window.__esp)`));
  const yoX = await B.js('Math.round(window.__dq.P.x)');
  console.log(`  ${et}: otros en B = ${q}`);
  console.log(`    dibujos de duende en B: ${J([...new Set(l.map(e => e[0] + '@' + e[1] + ' x' + e[2]))].slice(0, 12))} (B en x=${yoX})`);
  await B.foto(path.join(SALIDA, `otros-${et}.png`));
}
await A.cerrar(); await B.cerrar();
