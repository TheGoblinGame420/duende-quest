// Fotos del arma propia (v486) en ORIGINS (3D), de frente, una por forma.
// Necesita el servidor local:  node tools/mmo_local.mjs
// Uso: node tools/fotos_armapropia.mjs <carpeta de salida> [base=http://localhost:8787]
import fs from 'node:fs';
import path from 'node:path';
import { abrirNavegador } from './cdp.mjs';

const SALIDA = path.resolve(process.argv[2] || 'fotos-armapropia');
const BASE = (process.argv[3] || 'http://localhost:8787').replace(/\/$/, '');
fs.mkdirSync(SALIDA, { recursive: true });
const SILENCIO = `try { localStorage.setItem('dq_mmo_sonido', '0'); localStorage.setItem('dq_mudo', '1'); localStorage.setItem('dq3_mudo', '1'); } catch (e) {}`;
const dev = async js => { const r = await (await fetch(BASE + '/__dev?js=' + encodeURIComponent(js))).json(); if (!r.ok) throw new Error('__dev: ' + r.e); return r.v; };
const PRUEBAS = process.argv[4] ? [process.argv[4].split(',')].map(([f, h, g, m]) => [f, +h, +g, m]) : [['recta', 0, 3, 'acero'], ['curva', 8, 2, 'cristal'], ['ancha', 9, 3, 'ukuku'], ['sierra', 4, 13, 'obsidiana'], ['hacha', 1, 14, 'bronce'], ['maza', 6, 3, 'pishtaco'], ['lanza', 10, 15, 'chulla'], ['baston', 2, 6, 'oro'], ['tumi', 2, 14, 'oro']];
const nav = await abrirNavegador({ ancho: 700, alto: 600 });
try {
  await nav.cmd('Page.addScriptToEvaluateOnNewDocument', { source: SILENCIO });
  await nav.ir(BASE + '/mundo/');
  for (let i = 0; i < 150; i++) {
    if (await nav.js('!!(window.dqMenu && window.__dq3 && window.__dq3.yo)').catch(() => false)) break;
        await nav.js(`(() => { const m = document.getElementById('v-inicio'), b = document.getElementById('b-entrar'); if (m && m.classList.contains('on') && b && typeof b.onclick === 'function' && !window.__qaEntro) { window.__qaEntro = 1; b.click(); } return 1; })()`).catch(() => {});
    await nav.esperar(300);
  }
  const nombre = await nav.js('window.__dq3.yo.nombre');
  await dev(`(() => { const s = jug(${JSON.stringify(nombre)}), c = s.c; if (!c.clase) { c.clase = 'guerrero'; s.st = mundo.stats(c); } c.nivel = 30; return 1; })()`);
  for (const [f, h, g, m] of PRUEBAS) {
    await dev(`(() => { const s = jug(${JSON.stringify(nombre)}); s.c.ap = { n: 'Prueba', f: '${f}', h: ${h}, g: ${g}, m: '${m}', on: 1 }; mundo.actualizarYo(s); return 1; })()`);
    await nav.esperar(2200);
    await nav.js(`document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); (() => { const d = window.__dq3; d.camara(d.P.ry, 0.05); d.camDist = 3; return 1; })()`);
    await nav.esperar(500);
    await nav.foto(path.join(SALIDA, f + '.png'));
  }
} catch (e) { console.log('error: ' + e.message); await nav.foto(path.join(SALIDA, 'error.png')).catch(() => {}); }
finally {
  const ex = (nav.consola || []).filter(l => l.startsWith('EXCEPCION'));
  console.log(ex.length ? ex.slice(0, 3).join(' | ').slice(0, 500) : 'sin excepciones');
  await nav.cerrar();
}
