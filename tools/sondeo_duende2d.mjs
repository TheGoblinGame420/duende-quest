// Sondeo del duende propio en CLASSIC (2D) con Chrome real contra mmo_local: con qué transparencia y
// mezcla se dibuja (cada skin y cada estado), cuadros por segundo y si responde a teclado y salto.
// Uso: node tools/sondeo_duende2d.mjs [carpeta de fotos]
import fs from 'node:fs';
import path from 'node:path';
import { abrirNavegador } from './cdp.mjs';

const BASE = 'http://localhost:8787', SALIDA = path.resolve(process.argv[2] || 'fotos-sondeo');
fs.mkdirSync(SALIDA, { recursive: true });
const J = JSON.stringify;
const dev = async js => { const r = await (await fetch(BASE + '/__dev?js=' + encodeURIComponent(js))).json(); if (!r.ok) throw new Error('__dev: ' + r.e); return r.v; };
// Antes de cargar: silencio y un espía de drawImage que apunta alfa y mezcla al dibujar hojas del duende.
const ESPIA = `try { localStorage.setItem('dq_mmo_sonido', '0'); } catch (e) {}
window.__esp = [];
const _di = CanvasRenderingContext2D.prototype.drawImage;
CanvasRenderingContext2D.prototype.drawImage = function (img, ...r) {
  const s = img && img.src || '';
  if (window.__espOn && /skins\\/|duende_anim|anim_/.test(s)) window.__esp.push([s.split('/').pop().split('?')[0], +this.globalAlpha.toFixed(2), this.globalCompositeOperation, this.canvas.id || this.canvas.width]);
  return _di.call(this, img, ...r);
};`;
let mal = 0;
const ok = (c, t) => { console.log((c ? '  bien ' : '  MAL  ') + t); if (!c) mal++; };

const MOVIL = !!process.env.MOVIL, nav = await abrirNavegador(MOVIL ? { ancho: 390, alto: 780, movil: true } : { ancho: 900, alto: 620 });
await nav.cmd('Page.addScriptToEvaluateOnNewDocument', { source: ESPIA });
await nav.ir(BASE + '/mmo/');
await nav.esperar(3500);
await nav.js(`document.querySelector('#b-jugar').click(); 1`);
await nav.esperarA('!!(window.__dq && window.__dq.yo)', 30000);
const nombre = await nav.js('window.__dq.yo.nombre');
await nav.esperar(2500);
await nav.js(`document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); 1`);

const medir = async (et, ms = 700) => {
  await nav.js(`window.__esp = []; window.__espOn = 1; 1`); await nav.esperar(ms);
  const l = await nav.js(`window.__espOn = 0; window.__esp.filter(e => e[3] !== 48 && e[3] !== 120)`);   // fuera retratos y halos
  const yoH = l.filter(e => !/^skin_/.test(e[0])), alfas = [...new Set(yoH.map(e => e[1]))], modos = [...new Set(yoH.map(e => e[2]))], hojas = [...new Set(l.map(e => e[0] + '@' + e[1]))];
  console.log(`  · ${et}: ${l.length} dibujos, hojas ${hojas.join(',') || '-'}, alfa ${alfas.join('/') || '-'}, mezcla ${modos.join('/') || '-'}`);
  return { n: yoH.length, alfas, modos };
};
const fps = () => nav.js(`new Promise(r => { let n = 0; const t = performance.now(); const f = () => { n++; performance.now() - t < 1000 ? requestAnimationFrame(f) : r(n); }; requestAnimationFrame(f); })`);
console.log('  FPS:', await fps());

// 1. Cada skin, quieta y andando.
const todas = ['comun', 'tactico', 'necro', 'king', 'berserker', 'legendaria', 'bruja', 'esmeralda', 'rubi', 'sombra', 'solar', 'cosmico'];
for (const sk of todas) {
  await dev(`(() => { const s = jug(${J(nombre)}); if (!s.c.skins.includes(${J(sk)})) s.c.skins.push(${J(sk)}); s.c.skin = ${J(sk)}; mundo.actualizarYo(s); mundo.aClave(s.k, { t: 'pa', ...mundo.infoApariencia(s) }); return 1; })()`);
  await nav.esperar(900);
  const r = await medir('skin ' + sk);
  // Las skins de una sola imagen van por la marioneta (piezas en lienzos propios): el espía no las ve; se mira la foto.
  const marioneta = !['comun', 'esmeralda', 'rubi', 'sombra', 'solar', 'cosmico'].includes(sk);
  if (marioneta && !r.n) { await nav.foto(path.join(SALIDA, 'marioneta-' + sk + '.png')); console.log('  (marioneta: ver foto marioneta-' + sk + '.png)'); continue; }
  ok(r.n > 0 && r.alfas.every(a => a === 1) && r.modos.every(m => m === 'source-over'), `skin ${sk}: opaco y sin mezcla rara`);
}
await nav.foto(path.join(SALIDA, 'skin-final.png'));
// 2. Control: mantener D y saltar.
const x0 = await nav.js('window.__dq.P.x');
await nav.tecla('KeyD', 900);
const x1 = await nav.js('window.__dq.P.x');
ok(x1 - x0 > 60, `D mantenida mueve al duende (${Math.round(x1 - x0)} px en 0,9 s)`);
const y0 = await nav.js('window.__dq.P.y');
await nav.tecla('Space', 120); await nav.esperar(150);
const y1 = await nav.js('window.__dq.P.y');
ok(y1 < y0 - 20, `Espacio salta (${Math.round(y0 - y1)} px)`);
await nav.esperar(1200);
// 3. Herido.
await dev(`(() => { const s = jug(${J(nombre)}); mundo.herir(s, 5, { id: 0 }); return 1; })()`);
await nav.esperar(200); await medir('herido', 400);
await nav.esperar(2500);
const r3 = await medir('después de herido');
ok(r3.alfas.every(a => a === 1), 'vuelve a opaco tras el daño');
ok(await nav.js('window.__dq.P.herido') <= 0, 'herido se apaga');
// 4. Muerte y revivir.
await dev(`(() => { const s = jug(${J(nombre)}); mundo.herir(s, 99999, { id: 0 }); return 1; })()`);
await nav.esperar(2500);
await nav.js(`document.getElementById('b-revivir').click(); 1`);
await nav.esperar(3500);
await nav.js(`document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); 1`);
const est = await nav.js(`JSON.stringify({ m: window.__dq.P.muerto, ym: window.__dq.yo.muerto, h: window.__dq.P.herido, fl: window.__dq.P.fl })`);
console.log('  estado tras revivir:', est);
const r4 = await medir('tras revivir');
ok(r4.alfas.every(a => a === 1), 'tras revivir se ve opaco');
const x2 = await nav.js('window.__dq.P.x'); await nav.tecla('KeyA', 700);
ok(Math.abs(await nav.js('window.__dq.P.x') - x2) > 40, 'tras revivir responde al teclado');
await nav.foto(path.join(SALIDA, 'revivido.png'));
console.log('  errores de consola:', (nav.consola || []).filter(l => /^error/.test(l)).slice(0, 5));
await nav.cerrar();
console.log(mal ? `${mal} MAL` : 'Todo bien');
process.exit(mal ? 1 : 0);
