// Mide lo suave que se ven moverse los monstruos de CLASSIC con una red con saltos (simulada en el navegador).
// Necesita: node tools/mmo_local.mjs. Uso: JIT=60 node tools/medir_fluidez.mjs [zona] [base]
// Salida: tirones = cuadros donde la velocidad en pantalla cambia de golpe (frenar en seco y luego saltar).
import { abrirNavegador } from './cdp.mjs';
const ZONA = process.argv[2] || 'amanecer';
const BASE = (process.argv[3] || 'http://localhost:8787').replace(/\/$/, '');
const JIT = +(process.env.JIT ?? 60);
const J = JSON.stringify;
const dev = async js => { const r = await (await fetch(BASE + '/__dev?js=' + encodeURIComponent(js))).json(); if (!r.ok) throw new Error('__dev: ' + r.e); return r.v; };
const nav = await abrirNavegador({ ancho: 1100, alto: 640 });
await nav.cmd('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('dq_mmo_sonido', '0'); } catch (e) {}
window.__errs = []; addEventListener('error', e => __errs.push(e.message));
(() => { const JIT = ${JIT}; if (!JIT) return; const WS = WebSocket;
  window.WebSocket = function (u, p) { const ws = new WS(u, p); let ult = 0, cb = null;
    ws.addEventListener('message', ev => { const ahora = performance.now(); ult = Math.max(ult, ahora + Math.random() * JIT); const d = ev.data; setTimeout(() => cb && cb.call(ws, { data: d }), ult - ahora); });
    Object.defineProperty(ws, 'onmessage', { set(f) { cb = f; }, get() { return cb; } }); return ws; };
  window.WebSocket.prototype = WS.prototype; Object.assign(window.WebSocket, { OPEN: 1, CLOSED: 3, CONNECTING: 0, CLOSING: 2 }); })();` });
await nav.ir(BASE + '/mmo/');
await nav.esperar(3000);
await nav.js(`document.querySelector('#b-jugar').click(); 1`);
await nav.esperarA('!!(window.__dq && window.__dq.yo)', 30000);
const nombre = await nav.js('window.__dq.yo.nombre');
await dev(`(() => { const s = jug(${J(nombre)}); s.c.nivel = 60; s.st = mundo.stats(s.c); s.st.maxHp = 1e9; s.hp = 1e9; mundo.actualizarYo(s); mundo.entrarMapa(s, ${J(ZONA)}, 900); return 1; })()`);
await nav.esperar(4000);
const r = await nav.js(`new Promise(ok => { const pist = new Map(); let n = 0; const t0 = performance.now();
  const paso = () => { const t = performance.now();
    for (const o of window.__dq.mons.values()) { if (o.muereT) continue; let p = pist.get(o.id); if (!p) pist.set(o.id, p = []); p.push([t, o.x]); }
    if (t - t0 < 8000) requestAnimationFrame(paso); else {
      let cuadros = 0, tirones = 0, paradas = 0;
      for (const p of pist.values()) { for (let i = 2; i < p.length; i++) {
        const v1 = (p[i-1][1] - p[i-2][1]) / (p[i-1][0] - p[i-2][0]), v2 = (p[i][1] - p[i-1][1]) / (p[i][0] - p[i-1][0]);
        if (Math.abs(v1) < .005 && Math.abs(v2) < .005) continue; cuadros++;
        if (Math.abs(v2 - v1) > .06) tirones++;
        if ((Math.abs(v1) > .03) !== (Math.abs(v2) > .03)) paradas++; } }
      ok({ monstruos: pist.size, cuadros, tirones, paradas, pctTirones: +(100 * tirones / Math.max(1, cuadros)).toFixed(1) }); } };
  requestAnimationFrame(paso); })`);
console.log('JIT', JIT, J(r), 'errores', J(await nav.js('window.__errs')));
await nav.cerrar();
