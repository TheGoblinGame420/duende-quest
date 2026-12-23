// Fotos de los iconos pintados con Gemini (v530): libro de talentos y logros en CLASSIC, tienda de alas en ORIGINS.
// Necesita: node tools/mmo_local.mjs.  Uso: node tools/fotos_iconos.mjs <carpeta> [base=http://localhost:8787]
import fs from 'node:fs';
import path from 'node:path';
import { abrirNavegador } from './cdp.mjs';
const SALIDA = path.resolve(process.argv[2] || 'fotos-iconos');
const BASE = (process.argv[3] || 'http://localhost:8787').replace(/\/$/, '');
fs.mkdirSync(SALIDA, { recursive: true });
const dev = async js => { const r = await (await fetch(BASE + '/__dev?js=' + encodeURIComponent(js))).json(); if (!r.ok) throw new Error('__dev: ' + r.e); return r.v; };
const subir = nombre => dev(`(() => { const s = jug(${JSON.stringify(nombre)}), c = s.c; if (!c.clase) c.clase = 'guerrero'; c.nivel = 30; c.clase = c.clase || 'guerrero';
  s.st = mundo.stats(c); s.hp = s.st.maxHp; mundo.actualizarYo(s); return c.nivel; })()`);
const rotas = nav => nav.js(`[...document.images].filter(i => i.complete && i.src.includes('/iconos/') && !i.naturalWidth).map(i => i.src.split('/').pop()).join(',')`);
const SIL = `localStorage.setItem('dq_mmo_sonido','0'); localStorage.setItem('dq3_mudo','1')`;
let nav = await abrirNavegador({ ancho: 900, alto: 900 });
try {
  await nav.cmd('Page.addScriptToEvaluateOnNewDocument', { source: SIL });
  await nav.ir(BASE + '/mmo/'); await nav.esperar(3500);
  await nav.js(`document.querySelector('#b-jugar').click(); 1`);
  await nav.esperarA('!!(window.__dq && window.__dq.yo)', 20000);
  await subir(await nav.js('window.__dq.yo.nombre')); await nav.esperar(1500);
  await nav.js(`document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); document.getElementById('b-libro').click(); 1`);
  await nav.esperar(1200);
  await nav.js(`(document.querySelector('#m-libro .tal') || document.body).scrollIntoView({ block: 'center' }); 1`); await nav.esperar(3500);
  await nav.foto(path.join(SALIDA, '2d-talentos.png'));
  await nav.js(`document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); window.__dq.abrirBuscador(); 1`); await nav.esperar(1500);
  await nav.foto(path.join(SALIDA, '2d-mazmorras.png'));
  await nav.js(`document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); document.getElementById('b-inv').click(); document.querySelector('[data-itab=logros]').click(); 1`);
  await nav.esperar(1500); await nav.foto(path.join(SALIDA, '2d-logros.png'));
  console.log('2D iconos rotos:', (await rotas(nav)) || 'ninguno');
} finally { await nav.cerrar(); }
nav = await abrirNavegador({ ancho: 900, alto: 900 });
try {
  await nav.cmd('Page.addScriptToEvaluateOnNewDocument', { source: SIL });
  await nav.ir(BASE + '/mundo/');
  for (let i = 0; i < 150; i++) {
    if (await nav.js('!!(window.dqMenu && window.__dq3 && window.__dq3.yo)').catch(() => false)) break;
    await nav.js(`(() => { const m = document.getElementById('v-inicio'), b = document.getElementById('b-entrar'); if (m && m.classList.contains('on') && b && typeof b.onclick === 'function' && !window.__qaEntro) { window.__qaEntro = 1; b.click(); } return 1; })()`).catch(() => {});
    await nav.esperar(300);
  }
  await nav.esperar(2000);
  await nav.js(`document.getElementById('b-premium').click(); 1`); await nav.esperar(1200);
  await nav.js(`([...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'ALAS') || {}).click?.(); 1`); await nav.esperar(1500);
  await nav.foto(path.join(SALIDA, '3d-alas.png'));
  console.log('3D iconos rotos:', (await rotas(nav)) || 'ninguno');
} finally { await nav.cerrar(); }
