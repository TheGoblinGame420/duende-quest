// Mide la fluidez del Duende Cazador con la CPU frenada (como un celular). Con mmo_local en marcha:
//   node tools/perf_cazador.mjs [freno=4] [segundos=25] [base]
// Juega solo (corre, salta, golpea, lanza red) y saca: cuadros, picos > 33 ms y las funciones que más tiempo gastan.
import { abrirNavegador } from './cdp.mjs';
const FRENO = +(process.argv[2] || 4), SEG = +(process.argv[3] || 25), BASE = (process.argv[4] || 'http://localhost:8787').replace(/\/$/, '');
const esperar = ms => new Promise(r => setTimeout(r, ms));
const nav = await abrirNavegador({ ancho: 405, alto: 720, args: ['--enable-gpu-rasterization'] });
await nav.cmd('Emulation.setDeviceMetricsOverride', { width: 405, height: 720, deviceScaleFactor: 2, mobile: true });
await nav.cmd('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('dq_caz_son','0');
  window.__fr = []; (function m(t) { window.__fr.push(t); requestAnimationFrame(m); })(performance.now());` });
await nav.ir(BASE + '/cazador/?lang=es');
await nav.esperarA('window.__caz && window.__caz.pantalla === "titulo"', 45000);
await nav.js(`(() => { const c = window.__caz; c.saltarTuto(); c.empezar();
  let k = 0; window.__bot = setInterval(() => { k++; const d = Math.floor(k / 25) % 2; c.tecla('arrowright', !d); c.tecla('arrowleft', !!d);
    if (k % 7 === 0) c.saltar(); if (k % 3 === 0) c.atacar(); if (k % 11 === 0) c.lanzarRed(); if (k % 17 === 0) c.dash();
    if (c.pantalla === 'fin') { c.empezar(); } if (c.P && c.P.vida <= 1) c.P.vida = 3; }, 80); return 1; })()`);
await esperar(3000);
await nav.cmd('Emulation.setCPUThrottlingRate', { rate: FRENO });
await nav.cmd('Profiler.enable'); await nav.cmd('Profiler.setSamplingInterval', { interval: 200 }); await nav.cmd('Profiler.start');
await nav.js('window.__fr = []; 1');
await esperar(SEG * 1000);
const { profile } = await nav.cmd('Profiler.stop');
const fr = JSON.parse(await nav.js('JSON.stringify(window.__fr)'));
const ligero = await nav.js('window.__caz.ligero');
const dts = fr.slice(1).map((t, i) => t - fr[i]);
const ord = [...dts].sort((a, b) => a - b), p = q => ord[Math.floor(q * (ord.length - 1))].toFixed(1);
console.log(`freno x${FRENO}: ${dts.length} cuadros en ${SEG}s = ${(dts.length / SEG).toFixed(1)} FPS | mediana ${p(.5)} ms, p95 ${p(.95)}, p99 ${p(.99)}, max ${ord[ord.length - 1].toFixed(0)} | picos>33ms: ${dts.filter(d => d > 33).length}, >50ms: ${dts.filter(d => d > 50).length} | ligero: ${ligero}`);
// Tiempo propio por funcion
const porId = new Map(profile.nodes.map(n => [n.id, n])), self = new Map();
const dtS = profile.timeDeltas; let tot = 0;
profile.samples.forEach((id, i) => { const n = porId.get(id), f = n.callFrame, k = (f.functionName || '(anon)') + ' ' + (f.url.split('/').pop() || '') + ':' + (f.lineNumber + 1); self.set(k, (self.get(k) || 0) + (dtS[i] || 0)); tot += dtS[i] || 0; });
console.log('Funciones (tiempo propio):'); [...self].sort((a, b) => b[1] - a[1]).slice(0, 22).forEach(([k, v]) => console.log(((v / tot) * 100).toFixed(1).padStart(5) + '%  ' + k));
// Picos: tramos seguidos sin "(idle)" de mas de 33 ms (cuadros largos). Que funciones estaban en la pila.
const padre = new Map(); for (const n of profile.nodes) for (const c of n.children || []) padre.set(c, n.id);
const pila = id => { const l = []; for (let x = id; x != null; x = padre.get(x)) { const f = porId.get(x).callFrame; if (f.functionName) l.push(f.functionName + ':' + (f.lineNumber + 1)); } return l; };
let ini = -1, acc = 0, tramo = [], incl = new Map(), nPicos = 0, durs = [];
const cerrar = () => { if (acc > 33000) { nPicos++; durs.push(Math.round(acc / 1000)); const vistos = new Set(); for (const [id, d] of tramo) for (const k of new Set(pila(id))) { incl.set(k, (incl.get(k) || 0) + d); } } tramo = []; acc = 0; };
profile.samples.forEach((id, i) => { const n = porId.get(id), d = dtS[i] || 0; if (n.callFrame.functionName === '(idle)') cerrar(); else { tramo.push([id, d]); acc += d; } }); cerrar();
console.log('Tramos largos: ' + nPicos + ' (ms: ' + durs.slice(0, 30).join(' ') + ')');
const totP = durs.reduce((a, b) => a + b, 0) * 1000;
[...incl].sort((a, b) => b[1] - a[1]).slice(0, 30).forEach(([k, v]) => console.log(((v / totP) * 100).toFixed(0).padStart(4) + '%  ' + k));
await nav.cerrar();
