// Fotos de lo que ve un jugador nuevo, sin cerrar nada: para medir cuánto tapan los textos y avisos.
// Necesita: node tools/mmo_local.mjs. Uso: node tools/fotos_pantalla.mjs <carpeta> [base]. MOVIL=1 para celular.
import fs from 'node:fs';
import path from 'node:path';
import { abrirNavegador } from './cdp.mjs';

const SALIDA = path.resolve(process.argv[2] || 'fotos-pantalla');
const BASE = (process.argv[3] || 'http://localhost:8787').replace(/\/$/, '');
fs.mkdirSync(SALIDA, { recursive: true });
const J = JSON.stringify;
const dev = async js => { const r = await (await fetch(BASE + '/__dev?js=' + encodeURIComponent(js))).json(); if (!r.ok) throw new Error('__dev: ' + r.e); return r.v; };
const movil = !!process.env.MOVIL;
const nav = await abrirNavegador({ ancho: movil ? 390 : 1100, alto: movil ? 800 : 640, movil });
await nav.cmd('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('dq_mmo_sonido', '0'); } catch (e) {} window.__errs = []; addEventListener('error', e => __errs.push(e.message));` });
await nav.ir(BASE + '/mmo/');
await nav.esperar(3500);
await nav.foto(path.join(SALIDA, '0-inicio.png'));
await nav.js(`document.querySelector('#b-jugar').click(); 1`);
await nav.esperarA('!!(window.__dq && window.__dq.yo)', 30000);
const nombre = await nav.js('window.__dq.yo.nombre');
for (const t of [2, 8, 20]) { await nav.esperar(t === 2 ? 2000 : 6000); await nav.foto(path.join(SALIDA, `1-pueblo-${t}s.png`)); }
await dev(`(() => { const s = jug(${J(nombre)}); s.c.nivel = 12; s.st = mundo.stats(s.c); s.st.maxHp = 1e9; s.hp = 1e9; mundo.actualizarYo(s); mundo.entrarMapa(s, 'amanecer', 600); return 1; })()`);
await nav.esperar(3000); await nav.foto(path.join(SALIDA, '2-campo.png'));
await nav.esperar(6000); await nav.foto(path.join(SALIDA, '3-campo-luego.png'));
// Texto visible en el DOM encima del lienzo
console.log(await nav.js(`(() => { const r = []; document.querySelectorAll('body *').forEach(e => { if (!e.offsetParent || e.children.length) return; const t = e.textContent.trim(); if (!t) return; const b = e.getBoundingClientRect(); if (b.width * b.height < 50) return; const cs = getComputedStyle(e); r.push(Math.round(b.x)+','+Math.round(b.y)+' '+Math.round(b.width)+'x'+Math.round(b.height)+' '+t.slice(0,40)); }); return r.join(' | '); })()`));
console.log('errores:', J(await nav.js('window.__errs')));
await nav.cerrar();
