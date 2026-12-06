// Fotos de Duende Cazador (portada web, miniaturas para YouTube y escenas para revisar).
// Con un servidor en marcha:  node tools/fotos_cazador.mjs <carpeta> [base=http://localhost:8787] [todas]
// Sin «todas» saca solo las 4 de siempre; con «todas», tambien cada escena, el tutorial,
// la captura, el jefe y el fin de partida en horizontal (960x540) y vertical (405x720).
import fs from 'node:fs';
import path from 'node:path';
import { abrirNavegador } from './cdp.mjs';
const SALIDA = path.resolve(process.argv[2] || 'fotos-cazador');
const BASE = (process.argv[3] || 'http://localhost:8787').replace(/\/$/, '');
const TODAS = process.argv[4] === 'todas';
fs.mkdirSync(SALIDA, { recursive: true });
const esperar = ms => new Promise(r => setTimeout(r, ms));
// Arranca una partida en la oleada n (sin tutorial) y la deja correr unos cuadros.
const partida = (n, cuadros) => `const c = window.__caz; localStorage.setItem('dq_mmo_sonido','0'); c.saltarTuto(); c.empezar(); c.ponerOleada(${n}); c.vaciarCola(); c.ponerMons([]);
  c.siguienteOleada(); for (let i = 0; i < ${cuadros}; i++) c.paso(1);`;
// Una partida armada: oleada 4, un monstruo mareado, la red en el aire, estrellas, un potenciador y el escudo puesto.
const ESCENA = `(() => { ${partida(3, 420)}
  const ms = c.mons.filter(m => !m.vuela); const m = ms[0]; if (m) { m.mareo = 3; m.mareoMax = 4.5; m.hp = 1; c.P.x = m.x - 70; c.P.y = m.y; c.P.vy = 0; c.P.f = 1; c.P.redCd = 0; c.lanzarRed(); }
  c.soltarEstrellas(c.P.x + 30, c.P.y - 40, 6); c.soltarPoder(c.W * 0.7, c.AH * 0.3, 'iman'); c.ponerPoder('escudo');
  c.paso(9); return c.mons.length; })()`;
const EXTRA = {
  desierto: `(() => { ${partida(6, 240)} return 1; })()`,
  cavernas: `(() => { ${partida(10, 240)} return 1; })()`,
  noche: `(() => { ${partida(15, 300)} return 1; })()`,
  cumbres: `(() => { ${partida(20, 300)} return 1; })()`,
  jefe: `(() => { ${partida(4, 60)} return 1; })()`,
  tutorial: `(() => { const c = window.__caz; localStorage.setItem('dq_mmo_sonido','0'); c.ponerTuto(1); c.empezar(); c.ponerTuto(1); for (let i = 0; i < 200; i++) c.paso(1); return 1; })()`,
  captura: `(() => { ${partida(0, 200)} const m = c.mons[0]; if (!m) return 0; m.mareo = 3; m.mareoMax = 4.5; c.P.x = m.x - 40; c.P.y = m.y; c.P.f = 1; c.lanzarRed();
    for (let i = 0; i < 40 && !m.capt; i++) c.paso(1); c.paso(12); return 1; })()`,
  fin: `(() => { ${partida(0, 600)} c.terminar(); c.paso(90); return 1; })()`,
};
const tomas = [['web-640x360', 640, 360, 'es', ESCENA], ['yt-titulo-en', 960, 540, 'en', ''], ['yt-juego-en', 960, 540, 'en', ESCENA], ['yt-vertical-en', 405, 720, 'en', ESCENA]];
if (TODAS) for (const [k, js] of Object.entries(EXTRA)) for (const [sufijo, an, al] of [['h', 960, 540], ['v', 405, 720]]) tomas.push([k + '-' + sufijo, an, al, k === 'tutorial' || k === 'fin' ? 'es' : 'en', js]);
for (const [nombre, ancho, alto, idioma, escena] of tomas) {
  const nav = await abrirNavegador({ ancho, alto });
  await nav.ir(BASE + '/cazador/?lang=' + idioma);
  await nav.esperarA('window.__caz && window.__caz.pantalla === "titulo"', 15000);
  if (escena) await nav.js(escena);
  // El fundido entre pantallas dura 0,35 s (la captura se fotografia al momento).
  await esperar(nombre.startsWith('captura') ? 20 : 500);
  await nav.foto(path.join(SALIDA, nombre + '.png'));
  const errores = nav.consola.filter(l => /EXCEPCION|error/i.test(l));
  await nav.cerrar();
  console.log('foto', nombre, errores.length ? errores : '');
}
