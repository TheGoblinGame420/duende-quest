// ═══════════════════════════════════════════════════════
// Tomas NUEVAS para los cortos 9:16 (dic-2026): recorre el mapa entero jugando.
//   node tools/promo/cortos.mjs              (todas)
//   node tools/promo/cortos.mjs c2_selva,c3  (solo esas; prefijos)
// Salida: promo/_cortos/tomas/<id>.mp4 (1080x1920, sin audio). Montaje: python tools/promo/montar_cortos.py
//
// Igual que trailers916.mjs: SU servidor local (puerto 8831, mundo nuevo), escenas preparadas con /__dev
// y el duende jugando con las mismas teclas que un jugador. Solo en este servidor: el daño a jugadores
// baja al 20 % y la red de captura acierta (para no grabar 10 intentos fallidos).
// ═══════════════════════════════════════════════════════
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { abrirNavegador } from '../cdp.mjs';
import { navegador, cerebro, grabar, limpiar, esperar, PROMO, RAIZ } from './lib.mjs';
import { MAPAS } from '../../mmo/js/data.js';
import { ZONAS3D } from '../../mmo/js/mundo3d.js';

const TOMAS = path.join(PROMO, '_cortos', 'tomas');
fs.mkdirSync(TOMAS, { recursive: true });
const FILTRO = (process.argv[2] || '').split(',').filter(Boolean);
const vale = id => !FILTRO.length || FILTRO.some(f => id.startsWith(f));
const log = (...a) => console.log('[cortos]', ...a);
const S = n => `jug(${JSON.stringify(n)})`;

const PUERTO = 8831, BASE = 'http://localhost:' + PUERTO, datos = path.join(os.tmpdir(), 'dq_cortos_mundo.json');
fs.rmSync(datos, { force: true });
const srv = spawn(process.execPath, ['--no-warnings', path.join(RAIZ, 'tools', 'mmo_local.mjs')], { env: { ...process.env, PUERTO: String(PUERTO), DATOS: datos }, stdio: ['ignore', fs.openSync(path.join(os.tmpdir(), 'dq_cortos_srv.log'), 'w'), fs.openSync(path.join(os.tmpdir(), 'dq_cortos_srv.log'), 'a')] });
let arriba = false;
for (let i = 0; i < 120 && !arriba; i++) { await esperar(150); try { arriba = (await fetch(BASE + '/mmo/')).ok; } catch (e) {} }
if (!arriba) { console.error('El servidor local no arrancó'); srv.kill(); process.exit(1); }
const dev = async js => { const r = await (await fetch(BASE + '/__dev?js=' + encodeURIComponent(js))).json(); if (!r.ok) throw new Error('__dev: ' + r.e); return r.v; };
await dev(`(()=>{if(mundo.__cortos)return 1;mundo.__cortos=1;const h=mundo.herir;mundo.herir=function(s,d,f){return h.call(this,s,Math.max(1,Math.round(d*0.2)),f)};setInterval(()=>{for(const s of mundo.sesiones.values())s.actT=Date.now()},5000);return 1})()`);

const aClip = (dir, id) => {
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'lista.txt'),
    '-vf', 'scale=1080:1920:flags=lanczos,fps=30,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-an', path.join(TOMAS, id + '.mp4')], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('ffmpeg falló en ' + id);
  fs.rmSync(dir, { recursive: true, force: true });
};
async function toma(id, nav, ms, op = {}) {
  // Hasta 3 intentos; se queda el de más fps (con el equipo cargado, el primero no siempre es el mejor).
  const base = path.join(os.tmpdir(), 'dq_cortos', 'f_' + id);
  let mejor = null;
  for (let i = 1; i <= 3; i++) {
    const dir = base + '_' + i;
    await grabar(nav, dir + 'c', 1200); fs.rmSync(dir + 'c', { recursive: true, force: true });
    if (op.prep) await op.prep();
    const r = await grabar(nav, dir, ms, { antes: op.antes });
    log(id, r.fotos + ' fotos', r.fps.toFixed(1) + ' fps', i > 1 ? '(intento ' + i + ')' : '');
    if (!mejor || r.fps > mejor.fps) { if (mejor) fs.rmSync(mejor.dir, { recursive: true, force: true }); mejor = { dir, fps: r.fps }; }
    else fs.rmSync(dir, { recursive: true, force: true });
    if (r.fps >= 26) break;
  }
  log(id, '→ se usa', mejor.fps.toFixed(1), 'fps');
  aClip(mejor.dir, id);
}
const ponSkin = (n, sk) => dev(`(()=>{const s=${S(n)};if(!s.c.skins.includes('${sk}'))s.c.skins.push('${sk}');s.c.skin='${sk}';mundo.actualizarYo(s);mundo.aClave(s.k,{t:'pa',...mundo.infoApariencia(s)});return 1})()`);
const SKINS = ['esmeralda', 'rubi', 'solar', 'sombra', 'cosmico', 'legendaria', 'berserker', 'king'];

try {
  // ═════════ 2D ═════════
  if (FILTRO.length === 0 || FILTRO.some(f => 'c2_'.startsWith(f) || f.startsWith('c2'))) {
    const nav = await navegador();
    await nav.cmd('Page.addScriptToEvaluateOnNewDocument', { source: `try{localStorage.setItem('dq_mmo_sonido','0')}catch(e){}` });
    await nav.ir(BASE + '/mmo/?trailer=1&quieto=1');
    await nav.esperarA(`!!document.querySelector('#b-jugar')`, 30000); await esperar(2500);
    await nav.js(`document.querySelector('#b-jugar').click(); 1`);
    await nav.esperarA('!!(window.__dq && window.__dq.yo && window.__dq.yo.clase)', 30000);
    const N = await nav.js('window.__dq.yo.nombre');
    await esperar(2500); await limpiar(nav);
    await nav.js(`document.querySelectorAll('button').forEach(b => { if (b.textContent.trim() === 'Luego' && b.offsetParent) b.click(); }); 1`);
    const nivel = nv => dev(`(()=>{const s=${S(N)};s.c.nivel=${nv};s.c.xp=0;s.c.oro=Math.max(s.c.oro,5000);mundo.recalcular(s);s.hp=s.st.maxHp;s.rec=s.st.recMax;mundo.actualizarYo(s);return 1})()`);
    const clase = cl => dev(`(()=>{const s=${S(N)};s.c.clase='${cl}';s.c.claseOk=1;mundo.recalcular(s);s.hp=s.st.maxHp;s.rec=s.st.recMax;mundo.actualizarYo(s);mundo.aClave(s.k,{t:'pa',...mundo.infoApariencia(s)});return 1})()`).catch(e => log('clase', cl, e.message));
    const aMapa = (m, x, clave) => dev(`(()=>{const s=${S(N)};mundo.entrarMapa(s,'${m}',${x}${clave ? `,false,'${clave}'` : ''});return 1})()`);
    const vaciar = () => dev(`(()=>{const s=${S(N)};const w=mundo.mundoK(s.k);for(const o of [...w.mons.values()]){w.mons.delete(o.id);mundo.aClave(s.k,{t:'md',id:o.id,pr:[]});}return 1})()`);
    const curar = () => dev(`(()=>{const s=${S(N)};if(s.muerto)mundo.revivir(s);s.hp=s.st.maxHp;s.rec=s.st.recMax;mundo.actualizarYo(s);return 1})()`);
    const mons = (tipos, n, dx, paso, nv) => dev(`(()=>{const s=${S(N)};const t=${JSON.stringify(tipos)};const ids=[];for(let i=0;i<${n};i++){const o=mundo.crearMonstruo(s.k,t[i%t.length],Math.round(s.x+${dx}+i*${paso}),{nv:${nv},agresivo:true,radioAgro:420});if(o)ids.push(o.id)}return ids})()`);
    const escena = async (mapa, x, nv, op = {}) => { await nivel(nv); await aMapa(mapa, x, op.clave); await esperar(1800); await limpiar(nav); if (!op.dejar) await vaciar(); await curar(); };
    for (const sk of SKINS) { await ponSkin(N, sk); await esperar(450); }   // precarga del arte

    // Las 10 zonas abiertas, cada una con SUS monstruos, otra clase y otro traje.
    const ZONAS = [
      ['noche', 'mago', 'sombra', 18], ['amanecer', 'guerrero', 'esmeralda', 12], ['selva', 'picaro', 'solar', 22],
      ['tormenta', 'sacerdote', 'cosmico', 30], ['desierto', 'guerrero', 'king', 34], ['castillo', 'mago', 'rubi', 40],
      ['cumbres', 'picaro', 'berserker', 44], ['cavernas', 'sacerdote', 'legendaria', 48], ['abismo', 'mago', 'cosmico', 52],
      ['acantilados', 'guerrero', 'solar', 56],
    ];
    for (const [z, cl, sk, nv] of ZONAS) {
      const id = 'c2_' + z;
      if (!vale(id)) continue;
      await escena(z, 900, nv); await clase(cl); await ponSkin(N, sk); await esperar(600);
      await mons(MAPAS[z].monstruos, 4, 160, 90, Math.max(1, nv - 3));
      await cerebro(nav, { modo: 'cazar', habs: [0, 1, 2, 3], ritmo: 480, dist: 230 });
      await toma(id, nav, 5600);
      await cerebro(nav, { modo: 'nada' });
    }
    await clase('guerrero');
    // Pueblo: entre los mercaderes y la gente.
    if (vale('c2_pueblo')) {
      await escena('pueblo', 500, 20); await ponSkin(N, 'esmeralda');
      await cerebro(nav, { modo: 'andar', dir: 1, saltar: 2200 });
      await toma('c2_pueblo', nav, 5200);
      await cerebro(nav, { modo: 'nada' });
    }
    // Vecinos: pasa por el campamento de Don Justo (Colinas Rojas).
    if (vale('c2_vecino')) {
      // Arranca quieto 330 px antes y echa a andar al empezar cada intento: pasa por el campamento en plena toma.
      await escena('amanecer', 1390, 14); await ponSkin(N, 'rubi');
      await cerebro(nav, { modo: 'nada' });
      await toma('c2_vecino', nav, 4400, { prep: async () => { await aMapa('amanecer', 1390); await esperar(900); await cerebro(nav, { modo: 'andar', dir: 1, saltar: 2600 }); } });
      await cerebro(nav, { modo: 'nada' });
    }
    // Captura: la debilita (le pega él) y lanza la red con la tecla C.
    if (vale('c2_captura') || vale('c2_companero')) {
      await escena('selva', 900, 24); await clase('picaro'); await ponSkin(N, 'esmeralda'); await esperar(600);
      // Cada intento de grabación crea su rana (ya debilitada por él al 60 %), le pega y lanza la red.
      let M = 'null';
      const prep = async () => {
        await vaciar();
        const [mid] = await mons(['rana'], 1, 95, 0, 20);
        M = JSON.stringify(mid);
        await dev(`(()=>{const s=${S(N)};const o=mundo.mundoK(s.k).mons.get(${M});o.agresivo=false;o.radioAgro=0;o.vel=0;o.hp=Math.round(o.max*0.6);o.dano.set(s.id,o.max);return 1})()`);
        await nav.js(`(()=>{const q=window.__dq;q.objetivo={k:'m',id:${M}};q.P.f=1;return 1})()`);
        await esperar(1200);
      };
      if (vale('c2_captura')) await toma('c2_captura', nav, 5600, {
        prep,
        antes: async () => {
          await nav.js(`window.__dq.objetivo={k:'m',id:${M}};window.__dq.atacar();1`); await esperar(500);
          await dev(`(()=>{const s=${S(N)};const o=mundo.mundoK(s.k).mons.get(${M});if(o){o.hp=Math.max(1,Math.round(o.max*0.25));o.dano.set(s.id,o.max*2)}s.capT=0;const r=Math.random;Math.random=()=>0.001;setTimeout(()=>{Math.random=r},1500);return o?o.hp+'/'+o.max:'muerta'})()`).then(v => log('rana', v));
          await esperar(700);
          await nav.js(`window.__dq.objetivo={k:'m',id:${M}};window.__dq.capturar();1`);
        },
      });
      log('criaturas:', await dev(`(()=>{const s=${S(N)};return mundo.criaturasDe(s.c).l.length})()`).catch(e => e.message));
      // Compañero: la criatura te sigue por el mapa (la ven todos).
      if (vale('c2_companero')) {
        await dev(`(()=>{const s=${S(N)};if(!mundo.criaturasDe(s.c).eq.length)mundo.darCriatura(s,'rana',20);mundo.darCriatura(s,'aguila',30);mundo.refrescarCompanero(s);return 1})()`).catch(e => log('compañero', e.message));
        await escena('acantilados', 600, 40); await ponSkin(N, 'legendaria');
        await cerebro(nav, { modo: 'andar', dir: 1, saltar: 1500 });
        await toma('c2_companero', nav, 5200);
        await cerebro(nav, { modo: 'nada' });
      }
    }
    // Mazmorra: el Nido de la Reina Araña, con un grupo de arañas y su jefa.
    if (vale('c2_mazmorra') || vale('c2_jefa')) {
      await clase('mago'); await nivel(50);
      const clave = await dev(`(()=>{const s=${S(N)};const w=mundo.crearInstancia('nido',50,1);mundo.unirAInstancia(s,w);return w.clave})()`);
      await esperar(2200); await limpiar(nav); await curar(); await ponSkin(N, 'cosmico');
      if (vale('c2_mazmorra')) {
        await cerebro(nav, { modo: 'cazar', habs: [0, 1, 2, 3], ritmo: 450, dist: 240 });
        await toma('c2_mazmorra', nav, 5600);
        await cerebro(nav, { modo: 'nada' });
      }
      if (vale('c2_jefa')) {
        const jx = await dev(`(()=>{const s=${S(N)};const w=mundo.mundoK(s.k);const j=[...w.mons.values()].find(o=>o.jefe||o.esJefe);return j?Math.round(j.x):0})()`);
        if (jx) {
          await dev(`(()=>{const s=${S(N)};mundo.entrarMapa(s,'nido',${Math.max(150, jx - 260)},false,${JSON.stringify(clave)});return 1})()`);
          await esperar(2000); await limpiar(nav); await curar();
          await cerebro(nav, { modo: 'cazar', habs: [0, 1, 2, 3], ritmo: 400, dist: 240 });
          await toma('c2_jefa', nav, 6000);
          await cerebro(nav, { modo: 'nada' });
        } else log('c2_jefa: no encontré a la jefa');
      }
    }
    await nav.cerrar();
  }

  // ═════════ 3D ═════════
  if (FILTRO.length === 0 || FILTRO.some(f => f.startsWith('c3'))) {
    const nav = await abrirNavegador({ ancho: 405, alto: 720, movil: true, args: ['--use-angle=d3d11', '--use-gl=angle', '--enable-webgl', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--force-device-scale-factor=' + (1080 / 405)] });
    await nav.cmd('Emulation.setDeviceMetricsOverride', { width: 405, height: 720, deviceScaleFactor: 1080 / 405, mobile: true });
    await nav.cmd('Page.addScriptToEvaluateOnNewDocument', { source: `try{localStorage.setItem('dq_mmo_sonido','0');localStorage.setItem('dq3_mudo','1')}catch(e){}` });
    await nav.ir(BASE + '/mundo/?trailer=1&quieto=1&hora=16&clima=despejado');
    await nav.esperarA('window.__TRAILER_READY__ === true', 180000);
    const N = await nav.js('__dq3.yo.nombre');
    await dev(`(()=>{const s=${S(N)};s.c.nivel=50;s.c.alas=s.c.alas||'fenix';s.st=mundo.stats(s.c);s.st.maxHp=5e6;s.hp=5e6;mundo.actualizarYo(s);return 1})()`);
    for (const sk of SKINS) { await ponSkin(N, sk); await esperar(700); }
    const tp = async (x, z, yaw, pitch) => {
      await dev(`(()=>{const s=${S(N)};s.p.x=${x};s.p.z=${z};s.movT=Date.now();s.hp=s.st.maxHp;return 1})()`);
      await nav.js(`__dq3.recibir({t:'snap3',x:${x},z:${z}}); __dq3.camara(${yaw},${pitch}); 1`);
      await esperar(2600);
    };
    const rodear = n => dev(`(()=>{const s=${S(N)};const W=mundo.iniciar3d();const ls=[...W.mons.values()].filter(o=>!o.jefe&&!o.i3&&o.hp>0).sort((a,b)=>Math.hypot(a.x-s.p.x,a.z-s.p.z)-Math.hypot(b.x-s.p.x,b.z-s.p.z)).slice(0,${n});ls.forEach((o,i)=>{const a=i/ls.length*6.283;o.x=s.p.x+Math.cos(a)*3.2;o.z=s.p.z+Math.sin(a)*3.2;o.hx=o.x;o.hz=o.z;o.hp=o.max=Math.max(o.max||1,1)*6;o.amen.set(s.id,1e6);o.obj=s.id;});s.hp=s.st.maxHp;return ls.length})()`);
    const escena = async (id, nombre, ms, op = {}) => {
      nav.js(`__TRAILER__.escena('${nombre}', ${ms + 2500}); 1`);
      await esperar(op.espera || 900);
      if (op.lejos) await nav.js(`(()=>{const l=document.getElementById('lienzo');for(let i=0;i<${op.lejos};i++)l.dispatchEvent(new WheelEvent('wheel',{deltaY:100,deltaMode:1,bubbles:true,cancelable:true}));return 1})()`);
      if (op.camara) await nav.js(`__TRAILER__.orbita(${ms + 3000}, ${op.camara.join(', ')}); 1`);
      await toma(id, nav, ms, op);
      await nav.js('__TRAILER__.parar(); 1');
      if (op.lejos) await nav.js(`(()=>{const l=document.getElementById('lienzo');for(let i=0;i<${op.lejos};i++)l.dispatchEvent(new WheelEvent('wheel',{deltaY:-100,deltaMode:1,bubbles:true,cancelable:true}));return 1})()`);
      await esperar(1500);
    };
    // Vuelos: cada uno sobre otra zona, mirando hacia su centro.
    const VUELOS = [['desierto', 'solar'], ['cumbres', 'sombra'], ['abismo', 'cosmico'], ['acantilados', 'legendaria'], ['selva', 'esmeralda']];
    for (const [z, sk] of VUELOS) {
      const id = 'c3_vuelo_' + z;
      if (!vale(id)) continue;
      const c = ZONAS3D[z], x = c.x * 0.8, zz = c.z * 0.8;   // entra a la zona desde el lado del pueblo
      await ponSkin(N, sk);
      await tp(x, zz, Math.atan2(c.x - x, c.z - zz), 0.3);
      await escena(id, 'fly', 6000, { espera: 2600 });
    }
    // Peleas: rodeado en tres zonas distintas.
    const PELEAS = [['tormenta', 'rubi'], ['castillo', 'king'], ['cavernas', 'berserker']];
    for (const [z, sk] of PELEAS) {
      const id = 'c3_pelea_' + z;
      if (!vale(id)) continue;
      const c = ZONAS3D[z];
      await ponSkin(N, sk);
      await tp(c.x, c.z, 0.4, 0.45); await rodear(6); await esperar(1200);
      await escena(id, 'pvp', 5600);
    }
    // Jefe mundial, visto desde abajo y de cerca (el tráiler viejo lo ve desde arriba).
    if (vale('c3_jefe')) {
      await ponSkin(N, 'esmeralda');
      const j = JSON.parse(await dev(`(()=>{const W=mundo.iniciar3d();if(!(W.mundial&&W.mundial.o&&!W.mundial.o.muere))mundo.aparecerMundial3('jefe_mundial',1);const o=W.mundial&&W.mundial.o;return JSON.stringify(o?{x:o.x,z:o.z}:null)})()`).catch(() => 'null'));
      if (j) {
        await tp(j.x - 14, j.z + 10, Math.atan2(-14, 10), 0.35);
        await dev(`(()=>{const s=${S(N)};const o=mundo.iniciar3d().mundial.o;o.amen.set(s.id,1e6);o.obj=s.id;return 1})()`).catch(() => {});
        const y = Math.atan2(-14, 10);
        await escena('c3_jefe', 'pvp', 6000, { camara: [y + 0.5, y - 0.3, 0.3, 0.42], lejos: 6 });
      } else log('c3_jefe: no apareció el jefe mundial');
    }
    // Pueblo: órbita por la plaza desde la torre.
    if (vale('c3_pueblo')) {
      await ponSkin(N, 'king');
      await tp(-14, -18, 2.4, 0.2);
      await escena('c3_pueblo', 'plaza', 5600);
    }
    await nav.cerrar();
  }
} finally {
  srv.kill();
}
log('listo:', fs.readdirSync(TOMAS).join(', '));
