// Fotos de las cinco armaduras (v407) puestas en CLASSIC (2D) y ORIGINS (3D).
// Necesita el servidor local:  node tools/mmo_local.mjs   (usa su /__dev para dar las skins)
// Uso: node tools/fotos_armaduras.mjs <carpeta de salida> [base=http://localhost:8787]
import fs from 'node:fs';
import path from 'node:path';
import { abrirNavegador } from './cdp.mjs';

const SALIDA = path.resolve(process.argv[2] || 'fotos-armaduras');
const BASE = (process.argv[3] || 'http://localhost:8787').replace(/\/$/, '');
fs.mkdirSync(SALIDA, { recursive: true });
const SILENCIO = `try { localStorage.setItem('dq_mmo_sonido', '0'); localStorage.setItem('dq_mudo', '1'); localStorage.setItem('dq3_mudo', '1'); } catch (e) {}`;
const dev = async js => { const r = await (await fetch(BASE + '/__dev?js=' + encodeURIComponent(js))).json(); if (!r.ok) throw new Error('__dev: ' + r.e); return r.v; };
const IDS = ['esmeralda', 'rubi', 'sombra', 'solar', 'cosmico'];
const poner = (nombre, id) => dev(`(() => { const s = jug(${JSON.stringify(nombre)}), c = s.c;
  if (!c.clase) { c.clase = 'guerrero'; c.nivel = 12; s.st = mundo.stats(c); s.hp = s.st.maxHp; mundo.recursoInicial(s); }
  if (!c.skins.includes('${id}')) c.skins.push('${id}'); c.skin = '${id}';
  mundo.actualizarYo(s); mundo.aClave(s.k, { t: 'pa', ...mundo.infoApariencia(s) }); return c.skin; })()`);
const cerrarTodo = nav => nav.js(`document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); 1`);

for (const [modo, ruta] of [['2d', '/mmo/'], ['3d', '/mundo/']]) {
  const nav = await abrirNavegador({ ancho: 900, alto: 600 });
  const foto = et => nav.foto(path.join(SALIDA, `${modo}-${et}.png`));
  try {
    await nav.cmd('Page.addScriptToEvaluateOnNewDocument', { source: SILENCIO });
    await nav.ir(BASE + ruta);
    let nombre;
    if (modo === '2d') {
      await nav.esperar(3500);
      await nav.js(`document.querySelector('#b-jugar').click(); 1`);
      await nav.esperarA('!!(window.__dq && window.__dq.yo)', 20000);
      nombre = await nav.js('window.__dq.yo.nombre');
    } else {
      for (let i = 0; i < 150; i++) {
        if (await nav.js('!!(window.dqMenu && window.__dq3 && window.__dq3.yo)').catch(() => false)) break;
        await nav.js(`(() => { const m = document.getElementById('v-inicio'), b = document.getElementById('b-entrar'); if (m && m.classList.contains('on') && b && typeof b.onclick === 'function' && !window.__qaEntro) { window.__qaEntro = 1; b.click(); } return 1; })()`).catch(() => {});
        await nav.esperar(300);
      }
      nombre = await nav.js('window.__dq3.yo.nombre');
    }
    for (const id of IDS) {
      await poner(nombre, id);
      await nav.esperar(modo === '3d' ? 2500 : 1500); await cerrarTodo(nav); await nav.esperar(250);
      await foto(id + '-1');
      if (modo === '2d') {
        await nav.tecla('ArrowRight', 500); await nav.js('window.__dq.atacar(); 1'); await nav.esperar(90); await foto(id + '-2');
      }
    }
  } catch (e) { console.log(`  ${modo}: ${e.message}`); await foto('error').catch(() => {}); }
  finally {
    const ex = (nav.consola || []).filter(l => l.startsWith('EXCEPCION'));
    console.log(`${modo}: ${ex.length ? ex.slice(0, 3).join(' | ').slice(0, 500) : 'sin excepciones'}`);
    await nav.cerrar();
  }
}
