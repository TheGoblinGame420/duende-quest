// Tomas 9:16 del Cazador y Chicha Wars para los videos de registro (dic-2026).
//   node tools/promo/tomas_web.mjs [prefijo,...]     (necesita mmo_local en :8787)
// Salida: promo/_web/tomas/<id>.mp4 (1080x1920, sin audio).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { navegador, grabar, esperar, PROMO } from './lib.mjs';

const BASE = process.env.BASE || 'http://localhost:8787';
const DIR = path.join(PROMO, '_web'), TOMAS = path.join(DIR, 'tomas');
fs.mkdirSync(TOMAS, { recursive: true });
const FILTRO = (process.argv[2] || '').split(',').filter(Boolean);
const vale = id => !FILTRO.length || FILTRO.some(f => id.startsWith(f));
const MUDO = `localStorage.setItem('cw_sonido','0');localStorage.setItem('dq_mmo_sonido','0');localStorage.setItem('caz_sonido','0');`;

async function toma(id, url, prep, ms, mientras) {
  if (!vale(id)) return;
  const nav = await navegador();
  await nav.cmd('Page.addScriptToEvaluateOnNewDocument', { source: MUDO });
  await nav.ir(BASE + url); await esperar(3500);
  if (prep) await prep(nav);
  let corre = true; const bucle = mientras ? (async () => { while (corre) { await mientras(nav).catch(() => {}); await esperar(120); } })() : null;
  const crudo = path.join(DIR, '_crudo', id);
  const r = await grabar(nav, crudo, ms);
  corre = false; if (bucle) await bucle;
  await nav.cerrar();
  const sal = path.join(TOMAS, id + '.mp4');
  spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(crudo, 'lista.txt'), '-vf', 'scale=1080:1920:flags=lanczos,fps=30,format=yuv420p', '-c:v', 'libx264', '-crf', '17', '-preset', 'fast', sal], { stdio: 'inherit' });
  fs.rmSync(crudo, { recursive: true, force: true });
  console.log('[tomas]', id, r.fotos, 'fotos', r.segundos.toFixed(1), 's');
}

// ── Cazador: juega solo (va hacia el monstruo más cercano, pega y lanza la red al debilitado)
const cazJuega = nav => nav.js(`(() => { const c = window.__caz; if (!c || c.pantalla !== 'juego') return 0;
  const P = c.P, m = c.mons.filter(o => !o.muere).sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x))[0];
  if (!m) { c.tecla('ArrowLeft', 0); c.tecla('ArrowRight', 0); return 1; }
  const d = m.x - P.x; c.tecla('ArrowRight', d > 60); c.tecla('ArrowLeft', d < -60);
  if (Math.abs(d) < 140) { if (m.hp && m.hpMax && m.hp / m.hpMax < .35 && !m.jefe) c.lanzarRed(); else c.atacar(); }
  if (Math.random() < .04) c.saltar(); if (Math.random() < .03) c.dash(); return 2; })()`);
const cazEmpieza = async nav => { await nav.js(`(() => { const c = window.__caz; c.saltarTuto && c.saltarTuto(); c.empezar(); return c.pantalla; })()`); await esperar(1500); await nav.js(`window.__caz.saltarTuto && window.__caz.saltarTuto(); window.__caz.vaciarCola && window.__caz.vaciarCola(); 1`); };

await toma('caz_titulo', '/cazador/?lang=es', null, 4500);
await toma('caz_pelea', '/cazador/?lang=es', cazEmpieza, 9000, cazJuega);
await toma('caz_jefe', '/cazador/?lang=es', async nav => { await cazEmpieza(nav); await nav.js(`(() => { const c = window.__caz; c.ponerOleada(4); c.siguienteOleada(); return c.oleada; })()`); await esperar(2500); }, 9000, cazJuega);
await toma('caz_zonas', '/cazador/?lang=es', async nav => { await nav.js(`window.__caz.ir('zonas'); 1`); await esperar(800); }, 4000);
await toma('caz_coleccion', '/cazador/?lang=es', async nav => { await nav.js(`window.__caz.ir('coleccion'); 1`); await esperar(800); }, 4000);
await toma('caz_tienda', '/cazador/?lang=es', async nav => { await nav.js(`window.__caz.abrirTienda(); 1`); await esperar(1500); }, 4000);

// ── Chicha Wars
const cwJuega = nav => nav.js(`(() => { const w = window.__cw; if (!w) return 0; w.tocar(); w.recoger(); const m = document.querySelector('.modal.on, #modal.on'); if (m) { const b = m.querySelector('.elige button, button'); b && b.click(); } return 1; })()`);
const cwEmpieza = async nav => { await nav.js(`window.__cw.jugar(); 1`); await esperar(1500); await nav.js(`[...document.querySelectorAll('button')].find(b => /A cocinar/.test(b.textContent))?.click(); 1`); await esperar(1500); await nav.js(`document.querySelectorAll('.aviso,#avisos > *').forEach(e => e.remove()); 1`); await nav.js(`(() => { const w = window.__cw; w.ing(40); w.oleadaYa(); document.querySelectorAll('.tuto,.guia,#tuto').forEach(e => e.remove()); return 1; })()`); await esperar(800); };
await toma('cw_portada', '/chicha-wars/', null, 4500);
await toma('cw_juego', '/chicha-wars/', cwEmpieza, 9000, cwJuega);
await toma('cw_oleada', '/chicha-wars/', async nav => { await cwEmpieza(nav); await nav.js(`window.__cw.oleadaYa(); 1`); await esperar(1200); }, 8000, async nav => { await nav.js(`window.__cw.avanzar(.1); 1`); if (Math.random() < .5) await cwJuega(nav); });
await toma('cw_chacra', '/chicha-wars/', async nav => { await cwEmpieza(nav); await nav.js(`window.__cw.granja(true); window.__cw.chacra(300); 1`); await esperar(1200); }, 5000);
console.log('[tomas] listo');

// ── Tomas extra (otras zonas y hojas)
for (const [z, ol] of [['desierto', 6], ['cavernas', 11]])
  await toma('caz_' + z, '/cazador/?lang=es', async nav => { await cazEmpieza(nav); await nav.js(`(() => { const c = window.__caz; c.ponerZona('${z}'); c.ponerOleada(${ol - 1}); c.siguienteOleada(); return c.oleada; })()`); await esperar(2500); }, 8000, cazJuega);
for (const t of ['skins', 'mejoras', 'taller', 'cocina'])
  await toma('cw_' + t, '/chicha-wars/', async nav => { await cwEmpieza(nav); await nav.js(`window.__cw.abrir('${t}'); 1`); await esperar(1200); }, 4000, async nav => nav.js(`(() => { const h = document.querySelector('#hoja .cuerpo, #hoja'); if (h) h.scrollTop += 6; return 1; })()`));
