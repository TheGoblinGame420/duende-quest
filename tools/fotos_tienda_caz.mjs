// Fotos de la tienda y las skins del Duende Cazador (v454). Con mmo_local en marcha:
//   node tools/fotos_tienda_caz.mjs <carpeta> [base=http://localhost:8787]
import fs from 'node:fs';
import path from 'node:path';
import { abrirNavegador } from './cdp.mjs';
const SALIDA = path.resolve(process.argv[2] || 'fotos-tienda-caz');
const BASE = (process.argv[3] || 'http://localhost:8787').replace(/\/$/, '');
fs.mkdirSync(SALIDA, { recursive: true });
const esperar = ms => new Promise(r => setTimeout(r, ms));
const errores = [];
for (const [nom, an, al] of [['h', 640, 360], ['v', 405, 720]]) {
  const nav = await abrirNavegador({ ancho: an, alto: al });
  await nav.cmd('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('dq_caz_son','0'); window.__errs = []; addEventListener('error', e => __errs.push(e.message));` });
  await nav.ir(BASE + '/cazador/?lang=es');
  await nav.esperarA('window.__caz && window.__caz.pantalla === "titulo" && window.__caz.cuenta', 45000);
  await esperar(600); await nav.foto(path.join(SALIDA, nom + '-0-titulo.png'));
  await nav.js('window.__caz.abrirTienda(); 1');
  await nav.esperarA('window.__caz.tienda && window.__caz.tienda.sets', 10000);
  await esperar(1200); await nav.foto(path.join(SALIDA, nom + '-1-tienda-invitado.png'));
  // Como si fuera una cuenta registrada con monedas y parte del conjunto solar.
  await nav.js(`window.__caz.ponerCuenta({ reg: true, mon: 61250, monHoy: 2140, inv: ['solar:skin','solar:arma','solar:casco','escarcha:escudo'], eq: { skin: 'solar', arma: 'solar', casco: 'solar', escudo: 'escarcha' } }); window.__caz.elegir(3, 'botas'); 1`);
  await esperar(800); await nav.foto(path.join(SALIDA, nom + '-2-tienda-cuenta.png'));
  await nav.js(`window.__caz.elegir(1, 'skin'); 1`); await esperar(500); await nav.foto(path.join(SALIDA, nom + '-3-tienda-sombra.png'));
  // En partida con la skin solar puesta
  await nav.js(`window.__caz.ponerCuenta({ bonos: { doble: 24, bloqueo: 6, mareo: 40, vida: 0, inv: 0, vel: 0, salto: 0, dash: 0, monedas: 30, lento: 0, esquiva: 0, iman: 0, skin: 'solar' } }); window.__caz.irTitulo(); 1`);
  await esperar(700); await nav.foto(path.join(SALIDA, nom + '-4-titulo-skin.png'));
  await nav.js(`(() => { const c = window.__caz; c.saltarTuto(); c.empezar(); c.ponerOleada(2); c.vaciarCola(); c.ponerMons([]); c.siguienteOleada(); c.paso(200); c.tecla('arrowright', true); c.paso(20); c.tecla('arrowright', false); c.atacar(); c.paso(4); return 1; })()`);
  await esperar(300); await nav.foto(path.join(SALIDA, nom + '-5-juego-skin.png'));
  errores.push(nom + ': ' + JSON.stringify(await nav.js('window.__errs')));
  await nav.cerrar();
}
console.log(errores.join('\n'));
