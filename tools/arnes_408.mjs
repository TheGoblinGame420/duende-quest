// Pruebas de la v408 (2-dic-2026): arsenal de clase, defensa de los monstruos, enemigos con
// mecanica, PvP de facciones en zona abierta, tratos entre jugadores, Bloques de la Suerte,
// fiestas del Peru y el regalo al moderador. Las llama tools/arnes_mmo.mjs con sus ayudantes.
export async function pruebas408(H) {
  const { mundo, entrar, entrar3d, dejar, ponerNivel, aMapa, monstruo, limpiarMapa, avanzar, tick, chequear } = H;
  const D = await import('../mmo/js/data.js');
  const C = await import('../mmo/js/calendario.js');

  console.log('v408: arsenal de clase');
  const ids = Object.keys(D.ARMAS).filter(id => /^w\d/.test(id));
  chequear(ids.length === 16 && ids.every(id => D.PASIVAS[D.ARMAS[id].pas] && D.CLASES[D.ARMAS[id].clase]), 'hay 16 armas con clase y pasiva');
  const g = await entrar('Armado408', '4081'); ponerNivel(g, 40, 'guerrero');
  await aMapa(g, 'pueblo', 800); g.c.oro = 1e6;
  const lista = () => g.c.armas.join();
  let antes = lista();
  await g.mandar({ t: 'comprar', k: 'arma', id: 'w201' });
  chequear(lista() === antes, 'un guerrero no compra un báculo de mago');
  g.c.armas.push('w201'); await g.mandar({ t: 'equipar', k: 'arma', id: 'w201' });
  chequear(g.c.arma !== 'w201', 'ni lo equipa aunque lo tenga');
  g.c.arma = 'w201'; chequear(D.armaDe(g.c) === D.ARMAS.katana, 'si lo llevara por trampa, cuenta como katana');
  g.c.arma = 'katana'; g.c.armas = g.c.armas.filter(x => x !== 'w201');
  g.c.armas.push('w101'); const def0 = g.st.def; await g.mandar({ t: 'equipar', k: 'arma', id: 'w101' });
  chequear(g.c.arma === 'w101' && g.st.def > def0, 'equipar el hacha suma su defensa');
  await aMapa(g, 'acantilados', 900); limpiarMapa(g);
  const o = monstruo(g, 'paladin_goblin', 30); const dif = mundo.mitigar(g, o, 1e7);
  chequear(dif <= Math.ceil(o.max * 0.2), 'un Nv 40 nunca quita más del 20% a uno de Nv 59 de un golpe');
  chequear(D.mitigaMon(52, 33) < 0.3 && D.mitigaMon(5, 5) === 1, 'la diferencia de nivel recorta el daño; los novatos siguen igual');
  chequear(D.xpPorNivel(60, 20) < 0.5 && D.xpPorNivel(20, 20) === 1 && D.xpPorNivel(5, 40) < 0.5, 'la XP no premia que te paseen por zonas altas');
  // Punzar: por la espalda (el servidor mira posicion y orientacion)
  const p = await entrar('Estilete408', '4082'); ponerNivel(p, 40, 'picaro'); p.c.arma = 'w301'; p.st = mundo.stats(p.c);
  await aMapa(p, 'acantilados', 900); const q = monstruo(p, 'aguila', 0); q.x = p.x + 40; q.y = p.y;
  q.f = 1; const esp = mundo.armaMult(p, q, true); q.f = -1; const fren = mundo.armaMult(p, q, true);
  chequear(esp > fren * 1.3, 'el Estilete pega +35% solo por la espalda');
  p.c.arma = 'w304'; p.nGolpe = 0; chequear([1, 2, 3].map(() => mundo.golpeDoble(p)).join() === 'false,false,true', 'Dagas Cruzadas: el 3.er golpe es doble y lo cuenta el servidor');
  chequear(D.costoHab({ costo: 100, mana: 100 }, 100, '', 'w202') <= D.costoHab({ costo: 100, mana: 100 }, 100, '', 'katana'), 'el Grimorio abarata los hechizos');
  // Infusion: 3 cargas
  const sa = await entrar('Frasco408', '4083'); ponerNivel(sa, 40, 'sacerdote'); sa.c.arma = 'w404'; sa.c.inf = null; sa.st = mundo.stats(sa.c); sa.hp = 1;
  for (let i = 0; i < 6; i++) { avanzar(1100); await sa.mandar({ t: 'infusion' }); }
  chequear(sa.c.inf.n === 0 && sa.hp > 1 && sa.hp < sa.st.maxHp * 0.3, 'el Frasco cura 3 veces y se agota (' + Math.round(sa.hp / sa.st.maxHp * 100) + '%)');

  console.log('v408: enemigos con mecánica');
  await aMapa(g, 'selva', 900); limpiarMapa(g);
  const es = monstruo(g, 'escudero', 40, { hpX: 50 }); es.obj = g.id; es.mecEn = Date.now() - 1; g.hp = g.st.maxHp;
  mundo.mecMon(es, Date.now());
  const h0 = es.hp; mundo.danar(es, 1000, g, 1);
  chequear(mundo.auraMon(es, 'caparazon') && h0 - es.hp <= 310, 'el Escudero levanta el escudo y solo entra el 30% (' + (h0 - es.hp) + ')');
  chequear(mundo.armaMult(g, es, true) > 1.15, 'y el hacha Partir pega más a los que llevan escudo');
  const be = monstruo(g, 'berserker_goblin', 40); be.obj = g.id; be.hp = be.max * 0.2; const at0 = be.atk; mundo.mecMon(be, Date.now());
  chequear(be.atk > at0, 'el Frenético se enfurece con poca vida');
  const ni = monstruo(g, 'nigromante_osario', 40); ni.obj = g.id; ni.amen.set(g.id, 1); ni.hp = ni.max * 0.5;
  const n0 = mundo.mundoDe(g).mons.size; mundo.mecMon(ni, Date.now()); mundo.mecMon(ni, Date.now());
  chequear(mundo.mundoDe(g).mons.size === n0 + 2, 'el Nigromante invoca dos esbirros una sola vez');
  const bo = monstruo(g, 'goblin_bomba', 20); g.hp = g.st.maxHp; g.inv = 0; g.escudo = 0; bo.obj = g.id; bo.amen.set(g.id, 1); bo.dano.set(g.id, 1);
  mundo.matar(bo, g); limpiarMapa(g); const hb = g.hp; avanzar(1200); mundo.mecTick(Date.now());
  chequear(g.hp < hb && !g.muerto, 'el Goblin Bomba explota al morir');

  console.log('v408: PvP de facciones');
  const a = await entrar('Luz408', '4084'), b = await entrar('Sombra408', '4085');
  ponerNivel(a, 33, 'guerrero'); ponerNivel(b, 52, 'mago');
  const junto = async mapa => { await aMapa(a, mapa, 900); await aMapa(b, mapa, 915); limpiarMapa(a); avanzar(15000); a.y = b.y; a.f = 1; b.hp = b.st.maxHp; b.inv = b.escudo = 0; a.atkT = 0; };
  await junto('noche'); await a.mandar({ t: 'atk', s: 0 });
  chequear(b.hp === b.st.maxHp, 'sin facción no hay PvP');
  await a.mandar({ t: 'faccion', f: 'luz' }); await b.mandar({ t: 'faccion', f: 'sombra' });
  chequear(a.c.faccion === 'luz' && b.c.faccion === 'sombra', 'desde CLASSIC también se elige facción');
  await a.mandar({ t: 'atk', s: 0 });
  chequear(b.hp === b.st.maxHp, 'recién elegida, hay unos segundos de protección');
  await junto('noche'); await a.mandar({ t: 'atk', s: 0 });
  chequear(b.hp < b.st.maxHp, 'en zona abierta las facciones enemigas sí se hieren');
  b.hp = b.st.maxHp; b.inv = 0; mundo.golpeDuelo(a, b, 9999, true);
  chequear(!b.muerto && b.hp >= Math.floor(b.st.maxHp * 0.69), 'un Nv 33 no mata de un golpe a un Nv 52 (máximo 30%)');
  await junto('pueblo'); await a.mandar({ t: 'atk', s: 0 }); mundo.golpeDuelo(a, b, 5, true);
  chequear(b.hp === b.st.maxHp, 'en la aldea, jamás');
  await junto('noche'); b.c.faccion = 'luz'; await a.mandar({ t: 'atk', s: 0 }); mundo.golpeDuelo(a, b, 5, true);
  chequear(b.hp === b.st.maxHp, 'los de la misma facción, solo con duelo aceptado');
  b.c.faccion = 'sombra'; const xp0 = b.c.xp = 500; b.hp = 1; b.inv = 0; mundo.golpeDuelo(a, b, 5, true);
  chequear(b.muerto, 'se puede morir'); await b.mandar({ t: 'revivir' });
  chequear(b.c.xp === xp0 && b.pvpProt > Date.now() && !mundo.puedeHerirJugador(a, b), 'caer en PvP no quita XP y se revive protegido');

  console.log('v408: tratos entre jugadores');
  await aMapa(a, 'pueblo', 800); await aMapa(b, 'pueblo', 820); avanzar(20000); a.combateT = b.combateT = a.pvpT = b.pvpT = 0;
  const ua = a.c.uid, ub = b.c.uid;
  await a.mandar({ t: 'trato', a: 'pedir', p: b.id });
  chequear(!b.tratoDe, 'los invitados no hacen tratos');
  a.c.uid = 'web:t408a'; b.c.uid = 'web:t408b';
  const abrir = async () => { avanzar(6000); await a.mandar({ t: 'trato', a: 'pedir', p: b.id }); await b.mandar({ t: 'trato', a: 'resp', si: 1 }); };
  const est = s => s.ultimos('trato').filter(m => m.e === 'est').pop();
  const it = mundo.generarItem(20, 2); a.c.bolsa = [it]; b.c.bolsa = []; a.c.oro = 1000; b.c.oro = 5000;
  await abrir();
  chequear(a.trato && a.trato === b.trato, 'el trato se abre cuando el otro acepta');
  await a.mandar({ t: 'trato', a: 'of', oro: 2000, it: [], ar: [] });
  await a.mandar({ t: 'trato', a: 'of', oro: -5, it: [], ar: [] });
  await a.mandar({ t: 'trato', a: 'of', oro: 0, it: ['no-es-mio'], ar: [] });
  chequear(a.trato.v === 1, 'no se ofrece oro que no hay, ni negativo, ni objetos ajenos');
  await a.mandar({ t: 'trato', a: 'of', oro: 100, it: [it.id, it.id], ar: [] });
  await b.mandar({ t: 'trato', a: 'of', oro: 3000, it: [], ar: [] });
  let v = est(a).v;
  await a.mandar({ t: 'trato', a: 'ok', v }); chequear(!a.trato.ok[a.id], 'tras un cambio hay que esperar 3 s');
  avanzar(3100); await a.mandar({ t: 'trato', a: 'ok', v }); await a.mandar({ t: 'trato', a: 'conf', v });
  chequear(!a.trato.conf[a.id], 'no se confirma hasta que los dos aceptan');
  await b.mandar({ t: 'trato', a: 'of', oro: 1, it: [], ar: [] });
  chequear(!a.trato.ok[a.id], 'si el otro cambia su oferta, tu aceptación se borra');
  await a.mandar({ t: 'trato', a: 'ok', v }); chequear(!a.trato.ok[a.id], 'y aceptar la versión vieja no vale');
  await b.mandar({ t: 'trato', a: 'of', oro: 3000, it: [], ar: [] }); avanzar(3100); v = est(a).v;
  for (const s of [a, b]) await s.mandar({ t: 'trato', a: 'ok', v });
  await a.mandar({ t: 'trato', a: 'conf', v }); await b.mandar({ t: 'trato', a: 'conf', v });
  chequear(a.c.oro === 3900 && b.c.oro === 2100 && !a.c.bolsa.length && b.c.bolsa.length === 1 && b.c.bolsa[0].id === it.id, 'el trato mueve todo una sola vez');
  const ga = await mundo.state.storage.get('c:web:t408a'), gb = await mundo.state.storage.get('c:web:t408b');
  chequear(ga && gb && ga.oro + gb.oro === 6000 && ga.bolsa.length + gb.bolsa.length === 1, 'los dos personajes quedan escritos juntos: ni se crea ni se pierde nada');
  await b.mandar({ t: 'trato', a: 'conf', v }); chequear(b.c.oro === 2100, 'repetir la confirmación no hace nada');
  // vender el objeto a mitad del trato lo anula
  await abrir(); await b.mandar({ t: 'trato', a: 'of', oro: 0, it: [it.id], ar: [] }); avanzar(3100); v = est(a).v;
  for (const s of [a, b]) await s.mandar({ t: 'trato', a: 'ok', v });
  b.c.bolsa = []; await a.mandar({ t: 'trato', a: 'conf', v }); await b.mandar({ t: 'trato', a: 'conf', v });
  chequear(!a.trato && !a.c.bolsa.length && a.c.oro === 3900, 'si el objeto ya no está, se cancela sin mover nada');
  await abrir(); a.x += 2000; avanzar(1100); mundo.tickTratos(Date.now()); chequear(!a.trato && !b.trato, 'alejarse cancela el trato');
  a.c.uid = ua; b.c.uid = ub;

  console.log('v408: Bloques de la Suerte');
  const S = await import('../functions/mmo/suerte.js');
  for (const [id, B] of Object.entries(D.BLOQUES)) {
    chequear(B.tabla.reduce((n, f) => n + f[0], 0) === 10000, id + ': las probabilidades suman 100%');
    const vuelve = B.tabla.reduce((n, [pr, x]) => n + pr / 10000 * (x.oro || 0), 0);
    chequear(vuelve < B.oro * 0.8, id + ': de media devuelve menos oro del que cuesta (' + Math.round(vuelve / B.oro * 100) + '%)');
  }
  let mn = 1e9, mx = -1; for (let i = 0; i < 5000; i++) { const r = S.azarSeguro(10); mn = Math.min(mn, r); mx = Math.max(mx, r); }
  chequear(mn === 0 && mx === 9, 'el azar seguro cubre todo el rango');
  a.c.frag = 4; a.c.oro = 1e6; await a.mandar({ t: 'suerte', a: 'abrir', b: 'barro' }); chequear(a.c.oro === 1e6, 'sin fragmentos no se abre');
  a.c.frag = 1000; for (let i = 0; i < 14; i++) { avanzar(1300); await a.mandar({ t: 'suerte', a: 'abrir', b: 'barro' }); }
  chequear(a.c.frag === 1000 - 5 * D.BLOQUES_DIA, 'tope de ' + D.BLOQUES_DIA + ' al día (' + a.c.frag + ')');
  await a.mandar({ t: 'suerte', a: 'abrir', b: '__proto__' }); chequear(a.c.frag === 1000 - 5 * D.BLOQUES_DIA, '__proto__ no es un bloque');

  console.log('v408: fiestas del Perú');
  const en = (y, m, d, h = 12) => C.fiestasEn(Date.UTC(y, m - 1, d, h + 5)).map(f => f.id);
  chequear(en(2026, 12, 2).includes('navidad') && en(2027, 1, 6).includes('navidad') && !en(2027, 1, 7).length, 'Navidad: del 1 de diciembre al 6 de enero');
  chequear(en(2026, 11, 30, 23).length === 0 && en(2026, 12, 1, 0).includes('navidad'), 'cambia a las 00:00 de Lima, no de UTC');
  chequear(en(2027, 7, 28).includes('patrias') && en(2027, 6, 24).includes('inti') && en(2027, 2, 10).includes('carnaval'), 'Fiestas Patrias, Inti Raymi y Carnavales');
  chequear(en(2026, 10, 31)[0] === 'criolla' && en(2026, 10, 31).includes('halloween'), 'el 31 de octubre: Canción Criolla y Noche de Duendes a la vez');
  chequear(en(2027, 3, 28).includes('semanasanta') && en(2028, 4, 16).includes('semanasanta') && !en(2027, 3, 29).length, 'Semana Santa se calcula sola cada año');
  const nav = C.ambienteDe(['ayacucho', 'navidad']); chequear(nav.amb.nieve && nav.amb.banderas && nav.npc === 'papanoel' && nav.tema.id === 'navidad', 'dos fiestas el mismo día suman ambiente');
  g.limpiar(); mundo.fiestaEst = { ids: ['navidad'], noche: 0 }; mundo.fiestaProx = 0; mundo.fiestaCalc = function () { return (this.fiestaEst = { ids: ['patrias'], noche: 1 }); };
  mundo.tickFiesta(Date.now());
  chequear(g.ultimos('fiesta').some(m => m.ids[0] === 'patrias' && m.noche === 1), 'al cambiar la fiesta se avisa a todos en vivo');
  const of = { k: 'aguila', nv: 60, ex: { fi: 'patrias' } }; g.c.recu = null;
  let n = 0; for (let i = 0; i < 4000 && !(g.c.recu && g.c.recu.patrias); i++) { n++; mundo.dropFiesta(g, of, true); }
  chequear(g.c.recu && g.c.recu.patrias && n > 1, 'el recuerdo cae con probabilidad baja (al intento ' + n + ')');
  chequear(!mundo.dropFiesta(g, { k: 'aguila', nv: 60, ex: { fi: 'navidad' } }, true), 'fuera de su fiesta no cae');
  delete mundo.fiestaCalc; mundo.fiestaEst = null;

  console.log('v408: regalo al moderador');
  const L = 'duendes'; mundo.modUid = undefined;
  g.c.nombre = 'Josemiguel ACHE'; await mundo.regaloMod(g);
  chequear(!g.c.skins.includes('rubi'), 'llamarse igual no da las skins');
  mundo.modUid = g.c.uid; await mundo.regaloMod(g);
  chequear(['esmeralda', 'rubi', 'sombra', 'solar', 'cosmico'].every(x => g.c.skins.includes(x)), 'su cuenta recibe los cinco ' + L);
  mundo.modUid = undefined;
  chequear(['esmeralda', 'rubi', 'sombra', 'solar', 'cosmico'].every(x => D.SKINS[x].usd === 15) && D.SKINS.legendaria.usd === 100 && !D.SKINS.legendaria.precio, 'duendes a $15; Legendaria a $100 y sin precio en oro');
  for (const s of [g, p, sa, a, b]) { s.pvpT = 0; await dejar(s); }
  // ORIGINS: otra faccion en zona abierta, si; en la aldea, no.
  const W = await import('../mmo/js/mundo3d.js');
  const x = await entrar3d('Luz3D408', '4086'), y = await entrar3d('Som3D408', '4087'); ponerNivel(x, 30, 'guerrero'); ponerNivel(y, 30, 'picaro');
  x.c.faccion = 'luz'; y.c.faccion = 'sombra';
  const P = W.MUNDO.pueblo, golpe = async (px, pz) => { x.p = { x: px, z: pz }; y.p = { x: px + 0.8, z: pz }; x.h = y.h = 0; x.pvpProt = y.pvpProt = 0; y.hp = y.st.maxHp; y.inv = y.escudo = 0; x.atkT = 0; avanzar(6000); await x.mandar({ t: 'atk3', tp: y.id }); return y.hp < y.st.maxHp; };
  chequear(await golpe(P.x + P.radio + 60, P.z) && !(await golpe(P.x + 2, P.z + 2)), 'ORIGINS: PvP en zona abierta y nunca en la aldea');
  for (const s of [x, y]) { s.pvpT = 0; await dejar(s); }
}
