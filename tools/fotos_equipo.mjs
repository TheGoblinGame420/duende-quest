// Foto de los iconos de equipo (v529, pintados con Gemini) en el inventario de CLASSIC y ORIGINS.
// Necesita: node tools/mmo_local.mjs.  Uso: node tools/fotos_equipo.mjs <carpeta> [base=http://localhost:8787]
import fs from 'node:fs';
import path from 'node:path';
import { abrirNavegador } from './cdp.mjs';
const SALIDA = path.resolve(process.argv[2] || 'fotos-equipo');
const BASE = (process.argv[3] || 'http://localhost:8787').replace(/\/$/, '');
fs.mkdirSync(SALIDA, { recursive: true });
const dev = async js => { const r = await (await fetch(BASE + '/__dev?js=' + encodeURIComponent(js))).json(); if (!r.ok) throw new Error('__dev: ' + r.e); return r.v; };
const vestir = nombre => dev(`(() => { const s = jug(${JSON.stringify(nombre)}), c = s.c; c.nivel = 50; c.bolsa = []; let n = 0;
  for (const r of ['casco','armadura','botas','anillo','amuleto']) for (const nv of [1,13,25,37,49]) c.bolsa.push({ id: 'f' + (n++), s: r, nv, r: n % 4, b: { hp: 5 } });
  c.eq = { casco: c.bolsa[4], armadura: c.bolsa[9], botas: c.bolsa[14], anillo: c.bolsa[19], amuleto: c.bolsa[24] };
  s.st = mundo.stats(c); mundo.actualizarYo(s); return n; })()`);
const nav = await abrirNavegador({ ancho: 900, alto: 900 });
try {
  await nav.cmd('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('dq_mmo_sonido','0')` });
  await nav.ir(BASE + '/mmo/');
  await nav.esperar(3500);
  await nav.js(`document.querySelector('#b-jugar').click(); 1`);
  await nav.esperarA('!!(window.__dq && window.__dq.yo)', 20000);
  await vestir(await nav.js('window.__dq.yo.nombre'));
  await nav.esperar(1500);
  await nav.js(`document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); document.getElementById('b-inv').click(); document.querySelector('[data-itab=equipo]').click(); 1`);
  await nav.esperar(1500);
  const r = await nav.js(`(() => { const im = [...document.querySelectorAll('img[src*="/equipo/eq_"]')]; return im.length + ' ' + im.filter(i => i.naturalWidth === 64).length; })()`);
  console.log('iconos en pantalla / cargados:', r);
  await nav.foto(path.join(SALIDA, '2d-equipo.png'));
  await nav.js(`(document.querySelector('#inv-lista .item:nth-of-type(6)') || document.body).scrollIntoView(); 1`);
  await nav.esperar(500);
  await nav.foto(path.join(SALIDA, '2d-bolsa.png'));
} finally { await nav.cerrar(); }
