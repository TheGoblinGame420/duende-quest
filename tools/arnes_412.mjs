// Pruebas de la v412 (3-dic-2026): secretos y runas, Cuy Dorado, monstruos vigías (Nv 15+),
// más monstruos, clase fija desde el Nv 10 (salvo moderadores) y gestos nuevos.
export async function pruebas412(H) {
  const { mundo, entrar, entrar3d, dejar, ponerNivel, aMapa, monstruo, limpiarMapa, avanzar, tick, chequear } = H;
  const D = await import('../mmo/js/data.js');
  const W = await import('../mmo/js/mundo3d.js');

  console.log('v412: runas y secretos (2D)');
  const a = await entrar('Explora412', '4121'); ponerNivel(a, 50, 'guerrero');
  await aMapa(a, 'noche', 300); limpiarMapa(a);
  const R = D.RUNAS2D.noche;
  a.x = R.x + 400; a.y = R.y; avanzar(1100);
  await a.mandar({ t: 'secreto', id: 'runa', z: 'noche' });
  chequear(!a.c.nRunas, 'de lejos la runa no cuenta');
  a.x = R.x; a.y = R.y; avanzar(1100);
  await a.mandar({ t: 'secreto', id: 'runa', z: 'noche' });
  chequear(a.c.nRunas === 1 && (a.c.secr.r & 1), 'encima de la runa, sí (y queda en c.secr, no en c.sec de las misiones)');
  avanzar(1100); await a.mandar({ t: 'secreto', id: 'runa', z: 'selva' });
  chequear(a.c.nRunas === 1, 'la runa de otra zona no se cobra desde aquí');
  a.c.secr.r = (1 << 10) - 1; a.c.nRunas = 10; mundo.revisarLogros(a);
  chequear(a.c.logros.includes('sec_runas'), 'las 10 runas dan el título «Explorador del Duende»');
  await aMapa(a, 'acantilados', D.CHANCAY2D.x); limpiarMapa(a); a.y = D.CHANCAY2D.y; avanzar(1100);
  await a.mandar({ t: 'secreto', id: 'chancay' });
  chequear(a.c.secr.chancay === 1 && a.ws.rec.some(m => m.t === 'chancay'), 'el Duende de Chancay habla y da su secreto');
  avanzar(1100); await a.mandar({ t: 'secreto', id: 'huaca' });
  chequear(!a.c.secr.huaca, 'la Huaca no se cobra fuera de la Huaca');
  await aMapa(a, 'cavernas', D.HUACA2D.x); limpiarMapa(a); a.y = D.SUELO;
  const ip = D.MAPAS.cavernas.portales.findIndex(p => p.oculto);
  avanzar(1000); await a.mandar({ t: 'portal', i: ip });
  chequear(a.c.mapa === 'huaca', 'el pasaje oculto de las Cavernas lleva a la Huaca');
  avanzar(1100); await a.mandar({ t: 'secreto', id: 'huaca' });
  chequear(a.c.secr.huaca === 1, 'dentro de la Huaca se descubre');
  avanzar(1100); await a.mandar({ t: 'secreto', id: 'mirador' });
  chequear(!a.c.secr.mirador, 'el Mirador solo existe en ORIGINS');

  console.log('v412: Cuy Dorado (2D)');
  await aMapa(a, 'desierto', 900); limpiarMapa(a);
  const P0 = D.CUY.prob; D.CUY.prob = 1;
  const w = mundo.mundoDe(a); w.cuyTir = 0; w.cuyEnfria = 0;
  mundo.tickCuy2d('desierto', Date.now());
  const cuy = w.mons.get(w.cuyId);
  chequear(cuy && cuy.ex.cuy && cuy.atk === 0, 'aparece un Cuy Dorado que no pega');
  cuy.x = a.x + 100; const x0 = cuy.x; tick(3);
  chequear(cuy.x > x0, 'huye del jugador');
  let golpes = 0;
  while (!cuy.muere && w.mons.has(cuy.id) && golpes < 20) { mundo.danar(cuy, mundo.mitigar(a, cuy, 1e6), a); golpes++; }
  chequear(golpes >= 6, 'nadie lo tumba de un golpe (' + golpes + ' golpes)');
  chequear(a.c.secr.cuy === 1, 'quien lo atrapa se lleva el secreto');
  D.CUY.prob = P0;
  chequear(a.c.nSec === 3, 'cuenta 3 secretos (cuy, chancay y huaca)');

  console.log('v412: monstruos vigías');
  await aMapa(a, 'tormenta', 1200); limpiarMapa(a); a.muerto = false; a.hp = a.st.maxHp;
  const v = monstruo(a, 'goblin_mage', 200); v.f = -1; v.y = a.y; tick(1);
  chequear(v.obj === a.id && a.ws.rec.some(m => m.t === 'vigia' && m.id === v.id), 'uno de Nv 15+ que te mira te ataca (y avisa ❗)');
  limpiarMapa(a);
  const e = monstruo(a, 'goblin_mage', 200); e.f = 1; e.y = a.y; tick(1);
  chequear(!e.obj, 'de espaldas no te ve');
  await aMapa(a, 'noche', 900); limpiarMapa(a);
  const n = monstruo(a, 'goblin_normal', 100); n.f = -1; n.y = a.y; tick(1);
  chequear(!n.obj, 'los de menos de Nv 15 siguen tranquilos');
  chequear(Math.round(12 * D.DENSIDAD_2D) === 16, 'cada zona 2D admite 16 monstruos (antes 12)');
  await dejar(a);

  console.log('v412: clase fija y gestos');
  const b = await entrar('Clase412', '4122'); ponerNivel(b, 5, 'guerrero'); b.c.claseOk = undefined;
  chequear(!D.claseElegida(b.c), 'Nv 5 sin elegir: puede elegir (botón «Elige tu clase»)');
  avanzar(6000); await b.mandar({ t: 'clase', id: 'mago' });
  chequear(b.c.clase === 'mago' && b.c.claseOk === 1, 'eligió mago y queda marcado');
  ponerNivel(b, 12); avanzar(6000); await b.mandar({ t: 'clase', id: 'picaro' });
  chequear(b.c.clase === 'mago', 'a Nv 12 ya no la cambia');
  const c3 = await entrar('Auto412', '4123'); c3.c.clase = null; c3.c.claseOk = undefined; avanzar(6000);
  await c3.mandar({ t: 'clase', id: 'guerrero', auto: 1 });
  chequear(c3.c.clase === 'guerrero' && c3.c.claseOk === 0, 'el Guerrero automático del 3D no cuenta como elección');
  for (const g of ['militar', 'victoria', 'pelas', 'yakche']) { avanzar(1600); b.limpiar && b.limpiar(); b.ws.rec.length = 0; await b.mandar({ t: 'gesto', id: g }); chequear(b.ws.rec.some(m => m.t === 'gesto' && m.id === g), 'gesto /' + g); }
  await dejar(b); await dejar(c3);

  console.log('v412: secretos en ORIGINS');
  const S3 = W.secretos3d();
  chequear(D.RUNA_ZONAS.every(z => S3.runas[z] && W.zonaEn(S3.runas[z].x, S3.runas[z].z) === z), 'cada zona 3D tiene su runa dentro de la zona');
  const t = await entrar3d('Vigia412', '4124'); ponerNivel(t, 50, 'mago');
  t.p = { x: S3.runas.selva.x, z: S3.runas.selva.z }; avanzar(1100);
  await t.mandar({ t: 'secreto', id: 'runa', z: 'selva' });
  chequear(t.c.nRunas === 1, 'la runa 3D se cobra encima');
  t.p = { x: S3.mirador.x, z: S3.mirador.z }; avanzar(1100);
  const noche = W.esNoche(Date.now());
  await t.mandar({ t: 'secreto', id: 'mirador' });
  chequear(!!t.c.secr.mirador === noche, 'el Mirador solo de noche (ahora ' + (noche ? 'es' : 'no es') + ' de noche)');
  await dejar(t);
}
