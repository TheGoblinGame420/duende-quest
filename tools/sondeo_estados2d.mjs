// Fotos del duende propio en CLASSIC (2D) con los estados que lo vuelven translúcido o lo inmovilizan
// (sigilo, Ataúd de Escarcha, aturdido) y comprobación de que llevan rótulo. Chrome real + mmo_local.
// Uso: node tools/sondeo_estados2d.mjs [carpeta de fotos]
import fs from 'node:fs';
import path from 'node:path';
import { abrirNavegador } from './cdp.mjs';

const BASE = 'http://localhost:8787', SALIDA = path.resolve(process.argv[2] || 'fotos-estados');
fs.mkdirSync(SALIDA, { recursive: true });
const J = JSON.stringify;
const dev = async js => { const r = await (await fetch(BASE + '/__dev?js=' + encodeURIComponent(js))).json(); if (!r.ok) throw new Error('__dev: ' + r.e); return r.v; };
let mal = 0;
const ok = (c, t) => { console.log((c ? '  bien ' : '  MAL  ') + t); if (!c) mal++; };
const nav = await abrirNavegador({ ancho: 900, alto: 620 });
await nav.cmd('Page.addScriptToEvaluateOnNewDocument', { source: `try{localStorage.setItem('dq_mmo_sonido','0')}catch(e){}
window.__txt=[];const _f=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t,...r){if(window.__txtOn)window.__txt.push(String(t));return _f.call(this,t,...r)};` });
await nav.ir(BASE + '/mmo/'); await nav.esperar(3500);
await nav.js(`document.querySelector('#b-jugar').click(); 1`);
await nav.esperarA('!!(window.__dq && window.__dq.yo)', 30000);
const N = await nav.js('window.__dq.yo.nombre');
await nav.esperar(2500);
await nav.js(`document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); 1`);
// Los rótulos se pintan como sprite de texto (spriteTexto): se miran con el espía de fillText sobre lienzos auxiliares.
const textos = async () => { await nav.esperar(600); return nav.js(`window.__txtOn=0;[...new Set(window.__txt)].join(' | ')`); };
for (const [aura, ms, clase, espera] of [['sigilo', 0, 'picaro', /SIGILO/], ['bloque', 6000, 'mago', /CONGELADO \d s/], ['aturdido', 3000, 'guerrero', /ATURDIDO \d s/]]) {
  await nav.js(`window.__txt=[];window.__txtOn=1;1`);
  await dev(`(()=>{const s=jug(${J(N)});s.c.clase=${J(clase)};mundo.recalcular(s);mundo.actualizarYo(s);mundo.ponerAura(s,${J(aura)},${ms});return 1})()`);
  await nav.esperar(500);
  const t = await textos();
  ok(espera.test(t), `${aura}: el duende lleva rótulo (${(t.match(espera) || ['-'])[0]})`);
  await nav.foto(path.join(SALIDA, aura + '.png'));
  await dev(`(()=>{const s=jug(${J(N)});mundo.quitarAura(s,${J(aura)});return 1})()`);
  await nav.esperar(300);
}
// Salto: se estira al subir y vuelve a su tamaño en el suelo.
await nav.tecla('Space', 120); await nav.esperar(120);
await nav.foto(path.join(SALIDA, 'salto.png'));
await nav.esperar(1200);
const x0 = await nav.js('__dq.P.x'); await nav.tecla('KeyD', 900);
ok(await nav.js('__dq.P.x') - x0 > 60, 'sigue respondiendo al teclado');
await nav.cerrar();
console.log(mal ? mal + ' MAL' : 'Todo bien');
process.exit(mal ? 1 : 0);
