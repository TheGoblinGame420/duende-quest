// QA de la v408 en Chrome real contra el servidor local (node tools/mmo_local.mjs): tratos entre dos
// jugadores, Bloques de la Suerte, tienda de armas, facción/PvP, infusión y fiestas, en 2D y 3D.
// Uso: node tools/qa_408.mjs <carpeta de fotos> [2d|3d] [base]
import fs from 'node:fs';
import path from 'node:path';
import { abrirNavegador } from './cdp.mjs';

const SALIDA = path.resolve(process.argv[2] || 'fotos-408'), MODO = process.argv[3] || '', BASE = (process.argv[4] || 'http://localhost:8787').replace(/\/$/, '');
fs.mkdirSync(SALIDA, { recursive: true });
const SILENCIO = `try { localStorage.setItem('dq_mmo_sonido', '0'); localStorage.setItem('dq_mudo', '1'); localStorage.setItem('dq3_mudo', '1'); } catch (e) {}`;
const dev = async js => { const r = await (await fetch(BASE + '/__dev?js=' + encodeURIComponent(js))).json(); if (!r.ok) throw new Error('__dev: ' + r.e); return r.v; };
let mal = 0;
const ok = (c, t) => { console.log((c ? '  bien ' : '  MAL  ') + t); if (!c) mal++; };
const J = JSON.stringify;
const preparar = (n, clase, arma, fac, mapa) => dev(`(() => { const s = jug(${J(n)}), c = s.c;
  c.clase = ${J(clase)}; c.nivel = 25; c.oro = 500000; c.frag = 200; c.faccion = ${J(fac || null)};
  for (const a of ['dagas', ${J(arma)}]) if (!c.armas.includes(a)) c.armas.push(a); c.arma = ${J(arma)};
  s.st = mundo.stats(c); s.hp = s.st.maxHp; mundo.recursoInicial(s);
  if (!c.bolsa.length) { mundo.darItem(s, mundo.generarItem(20, 2)); mundo.darItem(s, mundo.generarItem(20, 1)); }
  mundo.actualizarYo(s); mundo.aClave(s.k, { t: 'pa', ...mundo.infoApariencia(s) }); return 1; })()`);
const cerrarTodo = nav => nav.js(`document.querySelectorAll('button').forEach(b => { if (b.textContent.trim() === 'Luego' && b.offsetParent) b.click(); }); document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); 1`);
const texto = (nav, sel) => nav.js(`(document.querySelector(${J(sel)}) || {}).innerText || ''`);

async function entrar(modo) {
  const nav = await abrirNavegador({ ancho: +process.env.ANCHO || 900, alto: +process.env.ALTO || 620 });
  await nav.cmd('Page.addScriptToEvaluateOnNewDocument', { source: SILENCIO });
  await nav.ir(BASE + (modo === '2d' ? '/mmo/' : '/mundo/'));
  if (modo === '2d') {
    await nav.esperar(3500);
    await nav.js(`document.querySelector('#b-jugar').click(); 1`);
    await nav.esperarA('!!(window.__dq && window.__dq.yo)', 30000);
    nav.nombre = await nav.js('window.__dq.yo.nombre');
  } else {
    for (let i = 0; i < 200; i++) {
      if (await nav.js('!!(window.dqMenu && window.__dq3 && window.__dq3.yo)').catch(() => false)) break;
      await nav.js(`(() => { const m = document.getElementById('v-inicio'), b = document.getElementById('b-entrar'); if (m && m.classList.contains('on') && b && typeof b.onclick === 'function' && !window.__qaEntro) { window.__qaEntro = 1; b.click(); } return 1; })()`).catch(() => {});
      await nav.esperar(300);
    }
    nav.nombre = await nav.js('window.__dq3.yo.nombre');
  }
  return nav;
}

for (const modo of ['2d', '3d']) {
  if (MODO && MODO !== modo) continue;
  console.log('── ' + modo);
  const A = await entrar(modo), B = await entrar(modo);
  const foto = (nav, et) => nav.foto(path.join(SALIDA, `${modo}-${et}.png`));
  const ven = modo === '2d' ? 'm-com' : 'v-com';
  try {
    await preparar(A.nombre, 'guerrero', 'w102', 'luz'); await preparar(B.nombre, 'sacerdote', 'w404', 'sombra');
    // Los tratos piden cuenta: en la prueba se cambian los uid «inv:» por otros (solo en memoria).
    await dev(`(() => { for (const n of ${J([A.nombre, B.nombre])}) { const s = jug(n); mundo.porUid && mundo.porUid.delete && mundo.porUid.delete(s.c.uid); s.c.uid = s.c.uid.replace('inv:', 'web:qa'); mundo.porUid && mundo.porUid.set && mundo.porUid.set(s.c.uid, s); } return 1; })()`);
    await A.esperar(2500); await cerrarTodo(A); await cerrarTodo(B);
    await foto(A, 'pueblo'); for (let i = 0; i < 6; i++) { await B.esperar(700); await cerrarTodo(B); } await B.esperar(400); await foto(B, 'infusion');
    ok(await B.js(`getComputedStyle(document.getElementById('dqc-inf')).display === 'grid'`), 'botón de infusión a la vista con el Frasco');
    // Bloques
    await A.js(`document.getElementById('b-com').click(); 1`); await A.esperar(700);
    ok(/Fragmentos/.test(await texto(A, '#com-cuerpo')), 'ventana de Bloques abierta');
    await A.js(`document.querySelector('[data-bloque="barro"]').click(); 1`); await A.esperar(2200);
    ok(/1 \/ 10/.test(await texto(A, '#com-cuerpo')) && !!(await texto(A, '.dqc-premio')), 'bloque abierto: ' + await texto(A, '.dqc-premio'));
    await foto(A, 'bloques');
    await A.js(`document.querySelector('[data-tab-c="faccion"]').click(); 1`); await A.esperar(300); await foto(A, 'faccion'); await cerrarTodo(A);
    // Trato
    const idB = await dev(`jug(${J(B.nombre)}).id`);
    await dev(`(() => { const a = jug(${J(A.nombre)}), b = jug(${J(B.nombre)}); if (a.m3) { b.p.x = a.p.x + 2; b.p.z = a.p.z; } else { b.x = a.x + 40; } return 1; })()`);
    await dev(`(() => { mundo.trato(jug(${J(A.nombre)}), { a: 'pedir', p: ${idB} }); return 1; })()`); await B.esperar(800);
    ok(await B.js(`getComputedStyle(document.getElementById('dqc-pide')).display === 'block'`), 'cartel de petición de trato'); await foto(B, 'trato-pide');
    await B.js(`document.querySelector('#dqc-pide [data-r="1"]').click(); 1`); await A.esperar(800);
    ok(await A.js(`document.getElementById('${ven}').classList.contains('on') && !!document.querySelector('.dqc-tr')`), 'ventana de trato en los dos');
    await A.js(`(() => { const i = document.getElementById('dqc-oro'); i.value = '1000'; i.dispatchEvent(new Event('change')); return 1; })()`); await A.esperar(500);
    await B.js(`document.querySelector('.dqc-bolsa [data-it]').click(); 1`); await B.esperar(4200);
    await foto(A, 'trato');
    const oroA = await dev(`jug(${J(A.nombre)}).c.oro`), bolsaB = await dev(`jug(${J(B.nombre)}).c.bolsa.length`);
    for (const n of [A, B]) { await n.js(`document.querySelector('[data-tr="ok"]').click(); 1`); await n.esperar(400); }
    for (const n of [A, B]) { await n.js(`document.querySelector('[data-tr="conf"]').click(); 1`); await n.esperar(500); }
    ok(await dev(`jug(${J(A.nombre)}).c.oro`) === oroA - 1000 && await dev(`jug(${J(B.nombre)}).c.bolsa.length`) === bolsaB - 1, 'trato hecho: oro y objeto cambiaron de dueño');
    // Tienda de armas
    await cerrarTodo(A); await cerrarTodo(B);
    if (modo === '2d') {
      await A.js(`document.querySelector('[data-tab="arma"]').click(); window.__dq.abrirTienda && window.__dq.abrirTienda(); document.getElementById('m-tienda').classList.add('on'); 1`); await A.esperar(700);
      ok(/Espadón/.test(await texto(A, '#tienda-lista')) && !/Orbe/.test(await texto(A, '#tienda-lista')), 'tienda: solo armas de mi clase'); await foto(A, 'armas');
      await A.js(`document.querySelector('[data-tab="skin"]').click(); 1`); await A.esperar(500); await A.js(`(() => { const l = document.querySelector('[data-premium="skin_rubi"]'); if (l) l.scrollIntoView({ block: 'center' }); return 1; })()`); await foto(A, 'skins');
      ok(/Exclusiva · \$15/.test(await texto(A, '#tienda-lista')), 'duendes a $15');
    }
    await cerrarTodo(A);
    // PvP en zona abierta
    if (modo === '2d') {
      await dev(`(() => { for (const [n, x] of ${J([[A.nombre, 400], [B.nombre, 440]])}) { const s = jug(n); mundo.entrarMapa(s, 'amanecer', x); s.pvpProt = 0; } return 1; })()`).catch(async e => console.log('   ' + e.message.slice(0, 200)));
      await A.esperar(2500); await cerrarTodo(A); await cerrarTodo(B);
      await dev(`(() => { const a = jug(${J(A.nombre)}), b = jug(${J(B.nombre)}); a.f = 1; a.pvpProt = b.pvpProt = 0; mundo.corregir(a, 700, 400, { f: 1 }); mundo.corregir(b, 740, 400); return 1; })()`);
      await A.esperar(900); const h0 = await dev(`jug(${J(B.nombre)}).hp`);
      await A.js(`window.__dq.atacar(); 1`); await A.esperar(700);
      const h1 = await dev(`jug(${J(B.nombre)}).hp`); ok(h1 < h0 && h1 >= h0 * 0.69, `golpe PvP en zona abierta: ${h0} → ${h1} (máx. 30 %)`);
      await cerrarTodo(A); await A.esperar(200); await foto(A, 'zona-pvp');
    }
    if (modo === '3d') {
      const foto3 = async (et, x, z, yaw) => { await dev(`(() => { const s = jug(${J(A.nombre)}); s.p.x = ${x}; s.p.z = ${z}; return 1; })()`); await A.js(`(() => { const q = window.__dq3; q.P.x = ${x}; q.P.z = ${z}; q.camara(${yaw}, 0.28); return 1; })()`); await A.esperar(1500); await cerrarTodo(A); await A.esperar(300); await foto(A, et); };
      await foto3('navidad-a', 0, 26, 0); await foto3('navidad-b', 10, 3, 1.6); await foto3('navidad-c', -10, 2, 1.6);
      A.foto3 = foto3;
      const lista = [['guerrero', ['w101', 'w102', 'w103', 'w104']], ['mago', ['w201', 'w202', 'w203', 'w204']], ['picaro', ['w301', 'w302', 'w303', 'w304']], ['sacerdote', ['w401', 'w402', 'w403', 'w404']]];
      for (const [cl, l] of lista) for (const a of l) { await preparar(A.nombre, cl, a, 'luz'); await A.esperar(1300); await cerrarTodo(A); await A.js(`window.__dq3.camara(Math.PI, 0.15); 1`); await A.esperar(400); await foto(A, 'arma-' + a); }
      await foto3('x', 0, 26, 0);
    }
    // Otras fiestas
    for (const f of ['patrias', 'inti', 'carnaval', 'halloween', 'semanasanta', 'criolla']) {
      await A.js(`(() => { const m = { t: 'fiesta', ids: ['${f}'], noche: 1 }; window.__dq ? window.__dq.recibirFiesta(m) : window.__dq3.recibir(m); return 1; })()`); await A.esperar(modo === '3d' ? 1800 : 1300); await cerrarTodo(A); await A.esperar(150); await foto(A, 'fiesta-' + f);
    }
  } catch (e) { mal++; console.log('  MAL  ' + e.message); await foto(A, 'error-a').catch(() => {}); await foto(B, 'error-b').catch(() => {}); }
  for (const n of [A, B]) { const ex = (n.consola || []).filter(l => l.startsWith('EXCEPCION')); ok(!ex.length, 'sin excepciones' + (ex.length ? ': ' + ex.slice(0, 2).join(' | ').slice(0, 500) : '')); await n.cerrar(); }
}
console.log(mal ? mal + ' mal' : 'Todo bien'); process.exit(mal ? 1 : 0);
