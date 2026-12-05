// Fotos de Duende Cazador (portada web y miniaturas para YouTube).
// Con mmo_local en marcha:  node tools/fotos_cazador.mjs <carpeta> [base=http://localhost:8787]
import fs from 'node:fs';
import path from 'node:path';
import { abrirNavegador } from './cdp.mjs';
const SALIDA = path.resolve(process.argv[2] || 'fotos-cazador');
const BASE = (process.argv[3] || 'http://localhost:8787').replace(/\/$/, '');
fs.mkdirSync(SALIDA, { recursive: true });
const esperar = ms => new Promise(r => setTimeout(r, ms));
// Una partida armada: oleada 4, un monstruo mareado y la red en el aire.
const ESCENA = `(() => { const c = window.__caz; localStorage.setItem('dq_mmo_sonido','0'); c.empezar(); c.ponerOleada(3); c.vaciarCola(); c.ponerMons([]);
  c.siguienteOleada(); for (let i = 0; i < 420; i++) c.paso(1);
  const ms = c.mons.filter(m => !m.vuela); const m = ms[0]; if (m) { m.mareo = 3; m.hp = 1; c.P.x = m.x - 70; c.P.y = m.y; c.P.vy = 0; c.P.f = 1; c.P.redCd = 0; c.lanzarRed(); }
  c.paso(9); return c.mons.length; })()`;
for (const [nombre, ancho, alto, idioma, escena] of [['web-640x360', 640, 360, 'es', 1], ['yt-titulo-en', 960, 540, 'en', 0], ['yt-juego-en', 960, 540, 'en', 1], ['yt-vertical-en', 405, 720, 'en', 1]]) {
  const nav = await abrirNavegador({ ancho, alto });
  await nav.ir(BASE + '/cazador/?lang=' + idioma);
  await esperar(2500);
  if (escena) await nav.js(ESCENA);
  await esperar(300);
  await nav.foto(path.join(SALIDA, nombre + '.png'));
  await nav.cerrar();
  console.log('foto', nombre);
}
