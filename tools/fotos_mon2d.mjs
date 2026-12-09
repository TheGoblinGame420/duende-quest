// Fotos de los monstruos de CLASSIC con el arte del duende (v450), zona por zona.
// Necesita el servidor local: node tools/mmo_local.mjs
// JEFE=1: va al jefe de cada zona en vez del monstruo más cercano.
// Uso: node tools/fotos_mon2d.mjs <carpeta> [zonas=noche,amanecer,...] [base=http://localhost:8787]
import fs from 'node:fs';
import path from 'node:path';
import { abrirNavegador } from './cdp.mjs';

const SALIDA = path.resolve(process.argv[2] || 'fotos-mon2d');
const ZONAS = (process.argv[3] || 'noche,amanecer,selva,tormenta,desierto,castillo,cumbres,cavernas,abismo,acantilados').split(',');
const BASE = (process.argv[4] || 'http://localhost:8787').replace(/\/$/, '');
fs.mkdirSync(SALIDA, { recursive: true });
const J = JSON.stringify;
const dev = async js => { const r = await (await fetch(BASE + '/__dev?js=' + encodeURIComponent(js))).json(); if (!r.ok) throw new Error('__dev: ' + r.e); return r.v; };

const nav = await abrirNavegador({ ancho: +process.env.ANCHO || 1100, alto: +process.env.ALTO || 640, movil: !!process.env.MOVIL });
const errores = [];
nav.alError && nav.alError(e => errores.push(e));
await nav.cmd('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('dq_mmo_sonido', '0'); localStorage.setItem('dq_mudo', '1'); } catch (e) {} window.__errs = []; addEventListener('error', e => __errs.push(e.message));` });
await nav.ir(BASE + '/mmo/');
await nav.esperar(3500);
await nav.js(`document.querySelector('#b-jugar').click(); 1`);
await nav.esperarA('!!(window.__dq && window.__dq.yo)', 30000);
const nombre = await nav.js('window.__dq.yo.nombre');
const cerrar = () => nav.js(`document.querySelectorAll('button').forEach(b => { if (b.textContent.trim() === 'Luego' && b.offsetParent) b.click(); }); document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); 1`);
await dev(`(() => { const s = jug(${J(nombre)}); s.c.nivel = 60; s.st = mundo.stats(s.c); s.st.maxHp = 1e9; s.hp = 1e9; mundo.actualizarYo(s); return 1; })()`);
for (const z of ZONAS) {
  try {
    await dev(`(() => { const s = jug(${J(nombre)}); mundo.entrarMapa(s, ${J(z)}, 700); s.hp = 1e9; return 1; })()`);
    await nav.esperar(2500); await cerrar();
    // Al monstruo vivo más cercano (que no sea jefe), un poco a su izquierda.
    const mx = await nav.js(`(() => { const l = [...window.__dq.mons.values()].filter(o => !o.muereT && (!${process.env.JEFE ? 1 : 0} || o.k.startsWith('jefe_'))); l.sort((a, b) => Math.abs(a.x - 900) - Math.abs(b.x - 900)); return l.length ? Math.round(l[0].x) : 0; })()`);
    if (mx) { await dev(`(() => { const s = jug(${J(nombre)}); mundo.entrarMapa(s, ${J(z)}, ${Math.max(150, mx - 160)}); s.hp = 1e9; return 1; })()`); await nav.esperar(2200); await cerrar(); }
    for (const i of [1, 2]) { await nav.foto(path.join(SALIDA, `${z}-${i}.png`)); await nav.esperar(180); }
    console.log('  ' + z + ': ' + (await nav.js(`[...window.__dq.mons.values()].map(o => o.k).join(',')`)));
  } catch (e) { console.log('  ' + z + ': ' + e.message); }
}
console.log('errores:', J(await nav.js('window.__errs')));
await nav.cerrar();
