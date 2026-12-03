// Pruebas de la v409 (3-dic-2026): fotogramas de invulnerabilidad del dash de CLASSIC (2D),
// decididos en el servidor. Las llama tools/arnes_mmo.mjs con sus ayudantes.
export async function pruebas409(H) {
  const { mundo, entrar, entrarTg, dejar, ponerNivel, aMapa, chequear } = H;
  const D = await import('../mmo/js/data.js');
  console.log('v409: dash con invulnerabilidad');
  const a = await entrar('Dash409', '4091'); ponerNivel(a, 20, 'guerrero');
  await aMapa(a, 'acantilados', 900);
  const hp0 = a.hp;
  await a.mandar({ t: 'dash' });
  mundo.herir(a, 30, { id: 999 });
  chequear(a.hp === hp0, 'un golpe de monstruo durante el dash no hace daño');
  a.inv = 0; mundo.herir(a, 30, { id: 0, zona: 1 });
  chequear(a.hp < hp0, 'las zonas (pisotones, charcos) sí dañan: el dash no es un escudo total');
  const hp1 = a.hp;
  a.esqInv = 0; a.inv = 0; a.dashT = Date.now();   // recién usado: el segundo dash no cuenta hasta la recarga
  await a.mandar({ t: 'dash' });
  mundo.herir(a, 30, { id: 999 });
  chequear(a.hp < hp1, 'no se encadena invulnerabilidad: la recarga la cuenta el servidor');
  a.dashT = Date.now() - D.DASH2D.cd; a.esqInv = 0; a.inv = 0; mundo.ponerAura(a, 'aturdido', 2000);
  const hp2 = a.hp; await a.mandar({ t: 'dash' }); mundo.herir(a, 30, { id: 999 });
  chequear(a.hp < hp2, 'aturdido no se puede esquivar');
  dejar(a);

  console.log('v409: regalo al moderador, de punta a punta (cuenta de Telegram que entra por el 3D)');
  const espera = ms => new Promise(r => setTimeout(r, ms));
  let j = await entrarTg('Josemiguel', '7770409', { modo: '3d' });
  j.c.nombre = 'Josemiguel ACHE'; ponerNivel(j, 37, 'guerrero'); await mundo.rkAnotar(j.c);
  await dejar(j);
  mundo.modUid = undefined; await mundo.state.storage.delete('regalo:mod408');
  j = await entrarTg('Josemiguel', '7770409', { modo: '3d' }); await espera(300);
  chequear(['esmeralda', 'rubi', 'sombra', 'solar', 'cosmico'].every(x => j.c.skins.includes(x)), 'entra por el 3D y recibe los cinco duendes');
  chequear(j.dios === 'mod' && !mundo.esDueno(j), 'y queda como moderador (no dueño)');
  chequear(j.ws.rec.some(m => m.t === 'yo' && m.yo && m.yo.dios === 1) || mundo.datosPropios(j).dios === 1, 'su cliente sabe que tiene el Modo Dios');
  chequear(mundo.calcularDios(j, j.extraAuth) === 'mod', 'si se recalcula el rol, lo conserva');
  await dejar(j);
  const otro = await entrarTg('Otro', '7770410', { modo: '3d' }); otro.c.nombre = 'Josemiguel ACHE'; ponerNivel(otro, 40, 'mago'); await mundo.rkAnotar(otro.c);
  await mundo.regaloMod(otro);
  chequear(!otro.dios && !otro.c.skins.includes('rubi'), 'otra cuenta con el mismo nombre no le quita el regalo ni el rol');
  await dejar(otro);
  const bajo = await entrarTg('Bajo', '7770411', { modo: '3d' }); mundo.modUid = undefined; await mundo.state.storage.delete('regalo:mod408');
  bajo.c.nombre = 'Josemiguel ACHE'; ponerNivel(bajo, 36, 'mago'); await mundo.regaloMod(bajo);
  chequear(!bajo.dios && mundo.modUid !== bajo.c.uid, 'con Nv 36 no se concede');
  await dejar(bajo); mundo.modUid = undefined; await mundo.state.storage.delete('regalo:mod408');
}
