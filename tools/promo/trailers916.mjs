// ═══════════════════════════════════════════════════════
// Dos tráileres verticales (9:16, 1080x1920) SIN voz, con gameplay REAL:
//   promo/trailer_2d_9x16.mp4  (CLASSIC)   y   promo/trailer_3d_9x16.mp4  (ORIGINS)
//
//   node tools/promo/trailers916.mjs                (graba las tomas y monta los dos)
//   node tools/promo/trailers916.mjs 2d             (solo las tomas del 2D)
//   node tools/promo/trailers916.mjs 3d_jefe,2d_mov (solo esas tomas)
//   python tools/promo/montar_t916.py               (solo montar, con las tomas ya grabadas)
//
// Guion, tiempos y efectos de sonido: promo-trailers-9x16.md (raíz del repo, no se publica).
// Levanta SU servidor local (tools/mmo_local.mjs, puerto 8830, mundo nuevo): no toca :8787 ni
// producción. Prepara cada escena con /__dev (nivel, skin, monstruos, jefe) y juega con las
// MISMAS teclas que un jugador; el servidor sigue decidiendo daño, botín y todo lo demás.
// Solo en este servidor el daño que reciben los jugadores baja al 20 % (nadie muere a mitad de toma).
// Requisitos: Node 22+, Chrome o Edge, ffmpeg en el PATH; para montar, Python con Pillow y numpy.
// ═══════════════════════════════════════════════════════
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { abrirNavegador } from '../cdp.mjs';
import { navegador, cerebro, grabar, limpiar, esperar, PROMO, RAIZ } from './lib.mjs';

const TOMAS = path.join(PROMO, '_t916', 'tomas');
fs.mkdirSync(TOMAS, { recursive: true });
const FILTRO = (process.argv[2] || '').split(',').filter(Boolean);
const vale = id => !FILTRO.length || FILTRO.some(f => id.startsWith(f));
const log = (...a) => console.log('[t916]', ...a);
const S = n => `jug(${JSON.stringify(n)})`;
if (spawnSync('ffmpeg', ['-version']).status !== 0) { console.error('Falta ffmpeg en el PATH.'); process.exit(1); }

// ── Servidor local propio ──
const PUERTO = 8830, BASE = 'http://localhost:' + PUERTO, datos = path.join(PROMO, '_t916', 'mundo.json');
fs.rmSync(datos, { force: true });
const srv = spawn(process.execPath, ['--no-warnings', path.join(RAIZ, 'tools', 'mmo_local.mjs')], { env: { ...process.env, PUERTO: String(PUERTO), DATOS: datos }, stdio: 'ignore' });
let arriba = false;
for (let i = 0; i < 120 && !arriba; i++) { await esperar(150); try { arriba = (await fetch(BASE + '/mmo/')).ok; } catch (e) {} }
if (!arriba) { console.error('El servidor local no arrancó'); srv.kill(); process.exit(1); }
const dev = async js => { const r = await (await fetch(BASE + '/__dev?js=' + encodeURIComponent(js))).json(); if (!r.ok) throw new Error('__dev: ' + r.e); return r.v; };
await dev(`(()=>{if(mundo.__t916)return 1;mundo.__t916=1;const h=mundo.herir;mundo.herir=function(s,d,f){return h.call(this,s,Math.max(1,Math.round(d*0.2)),f)};setInterval(()=>{for(const s of mundo.sesiones.values())s.actT=Date.now()},5000);return 1})()`);

// ── Ayudas comunes ──
const aClip = (dir, id) => {
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'lista.txt'),
    '-vf', 'scale=1080:1920:flags=lanczos,fps=30,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-an', path.join(TOMAS, id + '.mp4')], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('ffmpeg falló en ' + id);
  fs.rmSync(dir, { recursive: true, force: true });
};
async function toma(id, nav, ms, op = {}) {
  if (!vale(id)) return;
  const dir = path.join(PROMO, '_t916', 'f_' + id);
  for (let i = 1; i <= 3; i++) {
    await grabar(nav, dir + '_c', 1500); fs.rmSync(dir + '_c', { recursive: true, force: true });   // calentamiento
    if (op.prep) await op.prep();
    const r = await grabar(nav, dir, ms, { antes: op.antes });
    log(id, r.fotos + ' fotos', r.fps.toFixed(1) + ' fps', i > 1 ? '(intento ' + i + ')' : '');
    if (r.fps >= 24 || i === 3) break;
  }
  aClip(dir, id);
}
// Cambia la skin en el servidor (la ven todos, como al equiparla) y la difunde.
const ponSkin = (n, sk) => dev(`(()=>{const s=${S(n)};if(!s.c.skins.includes('${sk}'))s.c.skins.push('${sk}');s.c.skin='${sk}';mundo.actualizarYo(s);mundo.aClave(s.k,{t:'pa',...mundo.infoApariencia(s)});return 1})()`);
const SKINS_DESFILE = ['esmeralda', 'rubi', 'solar', 'sombra', 'cosmico', 'legendaria', 'berserker', 'king'];
const desfile = (n, ms) => { let i = 0; const t = setInterval(() => ponSkin(n, SKINS_DESFILE[i++ % SKINS_DESFILE.length]).catch(() => {}), ms); return () => clearInterval(t); };

try {
  // ═════════ CLASSIC (2D): Chrome vertical 540x960 a 2x ═════════
  if (['2d_gancho', '2d_skins', '2d_mov', '2d_enemigos', '2d_mundo1', '2d_mundo2', '2d_mundo3', '2d_jefe', '2d_premio'].some(vale)) {
    const nav = await navegador();
    // «Jugar gratis» entra ya con un duende guerrero (el inicio con nombre y clase de lib.mjs es de antes).
    await nav.cmd('Page.addScriptToEvaluateOnNewDocument', { source: `try{localStorage.setItem('dq_mmo_sonido','0')}catch(e){}` });
    await nav.ir(BASE + '/mmo/?trailer=1&quieto=1');
    await nav.esperarA(`!!document.querySelector('#b-jugar')`, 30000); await esperar(2500);
    await nav.js(`document.querySelector('#b-jugar').click(); 1`);
    await nav.esperarA('!!(window.__dq && window.__dq.yo && window.__dq.yo.clase)', 30000);
    const N = await nav.js('window.__dq.yo.nombre');
    await esperar(2500); await limpiar(nav);
    await nav.js(`document.querySelectorAll('button').forEach(b => { if (b.textContent.trim() === 'Luego' && b.offsetParent) b.click(); }); 1`);
    const nivel = nv => dev(`(()=>{const s=${S(N)};s.c.nivel=${nv};s.c.xp=0;s.c.oro=Math.max(s.c.oro,5000);mundo.recalcular(s);s.hp=s.st.maxHp;s.rec=s.st.recMax;mundo.actualizarYo(s);return 1})()`);
    const aMapa = (m, x) => dev(`(()=>{const s=${S(N)};mundo.entrarMapa(s,'${m}',${x});return 1})()`);
    const vaciar = () => dev(`(()=>{const s=${S(N)};const w=mundo.mundoK(s.k);for(const o of [...w.mons.values()]){w.mons.delete(o.id);mundo.aClave(s.k,{t:'md',id:o.id,pr:[]});}return 1})()`);
    const curar = () => dev(`(()=>{const s=${S(N)};if(s.muerto)mundo.revivir(s);s.hp=s.st.maxHp;s.rec=s.st.recMax;mundo.actualizarYo(s);return 1})()`);
    const mons = (tipos, n, dx, paso, nv, extra = '') => dev(`(()=>{const s=${S(N)};const t=${JSON.stringify(tipos)};for(let i=0;i<${n};i++)mundo.crearMonstruo(s.k,t[i%t.length],Math.round(s.x+${dx}+i*${paso}),{nv:${nv},agresivo:true,radioAgro:420${extra}});return 1})()`);
    const escena = async (mapa, x, nv) => { await nivel(nv); await aMapa(mapa, x); await esperar(1800); await limpiar(nav); await vaciar(); await curar(); };
    await ponSkin(N, 'esmeralda');
    // Precarga del arte de todas las skins del desfile (si no, la primera vuelta sale con el duende base).
    for (const sk of SKINS_DESFILE) { await ponSkin(N, sk); await esperar(500); }
    await ponSkin(N, 'rubi');

    // Gancho: jefe enorme en el desierto, golpes, críticos y habilidades.
    if (vale('2d_gancho')) {
      await escena('desierto', 1300, 45);
      await dev(`(()=>{const s=${S(N)};mundo.crearMonstruo(s.k,'jefe_rey',Math.round(s.x+150),{nv:44,hpX:60,agresivo:true,radioAgro:500});return 1})()`);
      await cerebro(nav, { modo: 'cazar', habs: [0, 1, 2, 3], ritmo: 420 });
      await toma('2d_gancho', nav, 5000);
      await cerebro(nav, { modo: 'nada' });
    }
    // Skins: camina por el bosque nocturno y cambia de traje al ritmo.
    if (vale('2d_skins')) {
      await escena('noche', 600, 30);
      await cerebro(nav, { modo: 'andar', dir: 1, saltar: 1700 });
      let corta = null;
      await toma('2d_skins', nav, 5200, { antes: async () => { corta = desfile(N, 400); } });
      if (corta) corta();
      await cerebro(nav, { modo: 'nada' });
    }
    // Mecánicas: correr, salto, doble salto y dash entre cornisas.
    if (vale('2d_mov')) {
      await escena('amanecer', 500, 30); await ponSkin(N, 'solar');
      await nav.js(`(()=>{const k=(c,on)=>dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:c,key:c,bubbles:true}));const p=(c,ms)=>{k(c,1);setTimeout(()=>k(c,0),ms)};
        k('ArrowRight',1);let i=0;window.__parkour=setInterval(()=>{const f=i++%6;if(f===0)p('Space',260);if(f===1)p('Space',200);if(f===3)p('KeyX',60);if(f===5&&Math.random()<.5){k('ArrowRight',0);k('ArrowLeft',1);setTimeout(()=>{k('ArrowLeft',0);k('ArrowRight',1)},500)}},330);return 1})()`);
      await toma('2d_mov', nav, 5000);
      await nav.js(`clearInterval(window.__parkour);dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowRight',key:'ArrowRight',bubbles:true}));1`);
    }
    // Enemigos con mecánicas: escudero, chamán que cura, goblin bomba y berserker.
    if (vale('2d_enemigos')) {
      await escena('tormenta', 900, 40); await ponSkin(N, 'sombra');
      await mons(['escudero', 'chaman_goblin', 'goblin_bomba', 'berserker_goblin', 'acechador'], 5, 120, 70, 22);
      await cerebro(nav, { modo: 'cazar', habs: [0, 1, 2, 3], ritmo: 520 });
      await toma('2d_enemigos', nav, 5600);
      await cerebro(nav, { modo: 'nada' });
    }
    // Mundos: tres biomas, caminando y saltando.
    const MUNDOS = [['2d_mundo1', 'selva', 700, 'esmeralda'], ['2d_mundo2', 'cavernas', 700, 'cosmico'], ['2d_mundo3', 'acantilados', 700, 'legendaria']];
    for (const [id, mapa, x, sk] of MUNDOS) {
      if (!vale(id)) continue;
      await escena(mapa, x, 55); await ponSkin(N, sk);
      await cerebro(nav, { modo: 'andar', dir: 1, saltar: 1300 });
      await toma(id, nav, 3000);
      await cerebro(nav, { modo: 'nada' });
    }
    // Jefe y recompensa: el jefe cae, botín y subida de nivel.
    if (vale('2d_jefe') || vale('2d_premio')) {
      await escena('castillo', 1300, 40); await ponSkin(N, 'rubi');
      await dev(`(()=>{const s=${S(N)};mundo.crearMonstruo(s.k,'jefe_rey',Math.round(s.x+150),{nv:40,hpX:3,agresivo:true,radioAgro:500});return 1})()`).catch(() => {});
      await cerebro(nav, { modo: 'cazar', habs: [0, 1, 2, 3], ritmo: 380 });
      await toma('2d_jefe', nav, 6500);
      await cerebro(nav, { modo: 'nada' });
    }
    await nav.cerrar();
  }

  // ═════════ ORIGINS (3D): Chrome con GPU, 405x720 a 2,67x = 1080x1920 ═════════
  if (['3d_gancho', '3d_skins', '3d_vuelo', '3d_enemigos', '3d_jefe'].some(vale)) {
    const nav = await abrirNavegador({ ancho: 405, alto: 720, movil: true, args: ['--use-angle=d3d11', '--use-gl=angle', '--enable-webgl', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--force-device-scale-factor=' + (1080 / 405)] });
    await nav.cmd('Emulation.setDeviceMetricsOverride', { width: 405, height: 720, deviceScaleFactor: 1080 / 405, mobile: true });
    await nav.cmd('Page.addScriptToEvaluateOnNewDocument', { source: `try{localStorage.setItem('dq_mmo_sonido','0');localStorage.setItem('dq3_mudo','1')}catch(e){}` });
    await nav.ir(BASE + '/mundo/?trailer=1&quieto=1&hora=17&clima=despejado');
    await nav.esperarA('window.__TRAILER_READY__ === true', 180000);
    const N = await nav.js('__dq3.yo.nombre');
    await dev(`(()=>{const s=${S(N)};s.c.nivel=45;s.c.alas=s.c.alas||'fenix';s.st=mundo.stats(s.c);s.st.maxHp=5e6;s.hp=5e6;mundo.actualizarYo(s);return 1})()`);
    for (const sk of SKINS_DESFILE) { await ponSkin(N, sk); await esperar(700); }   // precarga de los modelos
    await ponSkin(N, 'rubi');
    const tp = async (x, z, yaw, pitch) => {
      await dev(`(()=>{const s=${S(N)};s.p.x=${x};s.p.z=${z};s.movT=Date.now();s.hp=s.st.maxHp;return 1})()`);
      await nav.js(`__dq3.recibir({t:'snap3',x:${x},z:${z}}); __dq3.camara(${yaw},${pitch}); 1`);
      await esperar(2200);
    };
    const rodear = n => dev(`(()=>{const s=${S(N)};const W=mundo.iniciar3d();const ls=[...W.mons.values()].filter(o=>!o.jefe&&!o.i3&&o.hp>0).sort((a,b)=>Math.hypot(a.x-s.p.x,a.z-s.p.z)-Math.hypot(b.x-s.p.x,b.z-s.p.z)).slice(0,${n});ls.forEach((o,i)=>{const a=i/ls.length*6.283;o.x=s.p.x+Math.cos(a)*2.8;o.z=s.p.z+Math.sin(a)*2.8;o.hx=o.x;o.hz=o.z;o.hp=o.max=Math.max(o.max||1,1)*6;o.amen.set(s.id,1e6);o.obj=s.id;});s.hp=s.st.maxHp;return ls.length})()`);
    const escena = async (id, nombre, ms, op = {}) => {
      if (!vale(id)) return;
      nav.js(`__TRAILER__.escena('${nombre}', ${ms + 2500}); 1`);
      await esperar(op.espera || 900);
      if (op.lejos) await nav.js(`(()=>{const l=document.getElementById('lienzo');for(let i=0;i<${op.lejos};i++)l.dispatchEvent(new WheelEvent('wheel',{deltaY:100,deltaMode:1,bubbles:true,cancelable:true}));return 1})()`);   // aleja la cámara como la rueda
      if (op.camara) await nav.js(`__TRAILER__.orbita(${ms + 3000}, ${op.camara.join(', ')}); 1`);   // cámara propia (sustituye a la de la escena)
      await toma(id, nav, ms, op);
      await nav.js('__TRAILER__.parar(); 1');
      if (op.lejos) await nav.js(`(()=>{const l=document.getElementById('lienzo');for(let i=0;i<${op.lejos};i++)l.dispatchEvent(new WheelEvent('wheel',{deltaY:-100,deltaMode:1,bubbles:true,cancelable:true}));return 1})()`);
    };
    if (vale('3d_gancho') || vale('3d_enemigos')) {
      await tp(75, 108, 0.6, 0.42); await rodear(6); await esperar(1200);
      await escena('3d_gancho', 'pvp', 4500);
      await rodear(6); await ponSkin(N, 'sombra');
      await escena('3d_enemigos', 'pvp', 5000);
    }
    if (vale('3d_skins')) {
      await tp(0, 6, 0, 0.18);
      let corta = null;
      await escena('3d_skins', 'plaza', 5200, { antes: async () => { corta = desfile(N, 500); } });
      if (corta) corta();
    }
    if (vale('3d_jefe')) {
      await ponSkin(N, 'legendaria');
      const j = JSON.parse(await dev(`(()=>{const W=mundo.iniciar3d();if(!(W.mundial&&W.mundial.o&&!W.mundial.o.muere))mundo.aparecerMundial3('jefe_mundial',1);const o=W.mundial&&W.mundial.o;return JSON.stringify(o?{x:o.x,z:o.z}:null)})()`).catch(() => 'null'));
      if (j) {
        await tp(j.x + 16, j.z + 16, Math.atan2(16, 16), 0.9);   // mira al jefe (yaw = atan2(dx, dz) desde el jefe)
        await dev(`(()=>{const s=${S(N)};const o=mundo.iniciar3d().mundial.o;o.amen.set(s.id,1e6);o.obj=s.id;return 1})()`).catch(() => {});
        const y = Math.atan2(16, 16);
        await escena('3d_jefe', 'pvp', 6500, { camara: [y - 0.35, y + 0.35, 0.75, 0.6], lejos: 12 });   // alta: el jefe es enorme
      } else log('3d_jefe: no apareció el jefe mundial');
    }
    if (vale('3d_vuelo')) {
      await ponSkin(N, 'solar');
      await tp(40, 95, Math.atan2(40 - 124, 95 - 196), 0.3);
      await escena('3d_vuelo', 'fly', 6000, { espera: 2600 });
    }
    await nav.cerrar();
  }
} finally {
  srv.kill();
}
if (!FILTRO.length || process.argv.includes('--montar')) {
  const r = spawnSync(process.platform === 'win32' ? 'python' : 'python3', [path.join(RAIZ, 'tools', 'promo', 'montar_t916.py')], { stdio: 'inherit' });
  process.exit(r.status || 0);
}
