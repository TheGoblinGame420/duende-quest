// Compara el rendimiento de ORIGINS (3D) con y sin el acabado de personajes (v467: textura pintada y
// contorno de tinta). Con mmo_local en marcha:
//   node tools/perf_mundo.mjs [segundos=12] [carpeta de fotos] [base]
// Para cada variante abre /mundo/ (con ?sinAcabado o sin nada), espera al jugador, lo lleva junto a
// monstruos, mide con window.dqPerf y saca una foto. Chrome sin ventana dibuja con la CPU: vale para
// comparar las dos variantes entre si, no como FPS de un celular real.
import fs from 'node:fs';
import path from 'node:path';
import { abrirNavegador } from './cdp.mjs';

const SEG = +(process.argv[2] || 12);
const FOTOS = process.argv[3] ? path.resolve(process.argv[3]) : null;
const BASE = (process.argv[4] || 'http://localhost:8787').replace(/\/$/, '');
const esperar = ms => new Promise(r => setTimeout(r, ms));
if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });

async function medir(nombre, q) {
  const nav = await abrirNavegador({ ancho: 1100, alto: 700, args: ['--enable-unsafe-swiftshader'] });
  await nav.cmd('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('dq_mmo_sonido', '0'); } catch (e) {} window.__errs = []; addEventListener('error', e => __errs.push(e.message));` });
  await nav.ir(BASE + '/mundo/' + q);
  await nav.esperarA('!!(window.__dq3 && window.__dq3.yo && window.dqPerf)', 60000);
  await esperar(6000);
  await nav.js('window.dqPerf.reiniciar(); 1');
  await esperar(SEG * 1000);
  const r = await nav.js('JSON.stringify(window.dqPerf.muestra())');
  if (FOTOS) await nav.foto(path.join(FOTOS, nombre + '.png'));
  const errs = await nav.js('JSON.stringify(window.__errs)');
  await nav.cerrar();
  return { r: JSON.parse(r), errs };
}

const VAR = [['sin-acabado', '?sinAcabado'], ['solo-textura', '?sinContorno'], ['con-acabado', '']];
if (process.env.AL_REVES) VAR.reverse();
for (const [nombre, q] of VAR) {
  const { r, errs } = await medir(nombre, q);
  console.log(nombre + ':', JSON.stringify(r));
  if (errs !== '[]') console.log('  errores:', errs);
}
