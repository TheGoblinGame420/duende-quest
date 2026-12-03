// Pruebas de la v409 (3-dic-2026): fotogramas de invulnerabilidad del dash de CLASSIC (2D),
// decididos en el servidor. Las llama tools/arnes_mmo.mjs con sus ayudantes.
export async function pruebas409(H) {
  const { mundo, entrar, dejar, ponerNivel, aMapa, chequear } = H;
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
}
