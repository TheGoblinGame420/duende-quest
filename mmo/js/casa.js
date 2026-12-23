// ═══════════════════════════════════════════════════════
// DUENDE QUEST — LA CASA DEL DUENDE (v485, 15-dic-2026)
//
// Solo datos (sin imports): lo leen el servidor (functions/mmo/casa.js, que decide
// todo) y el cliente 2D (dibujo y ventana de construir).
// Cada duende tiene su casa en CLASSIC (mapa 'casa', clave 'casa#<uid>'):
//   c.casa = { nv, m: [{ i, id, x }], g: { id: n } (guardados), sig, lk (corazones), hd (día de la bendición) }
// Economía: los muebles cuestan ORO + MATERIALES que se recogen jugando (madera de ORIGINS,
// mineral, hierba, pescado, cristal…). Es un sumidero de oro y le da valor a recolectar.
// Nada de esto se compra con dinero real ni paga mTON / $DUENDE.
// ═══════════════════════════════════════════════════════

// Niveles de la casa: más espacio para muebles y otra fachada por dentro.
export const CASA_NIVELES = [
  null,
  { nombre: 'Choza del Duende',   huecos: 8,  oro: 0,      mat: {},                                         pared: ['#6b4a2b', '#4a3220'], piso: '#7a5530' },
  { nombre: 'Casa de Adobe',      huecos: 14, oro: 15000,  mat: { madera: 40, mineral: 30 },              pared: ['#b07a4a', '#8a5a33'], piso: '#8b5e34' },
  { nombre: 'Casona de Chancay',  huecos: 22, oro: 90000,  mat: { madera: 150, mineral: 120, cristal: 10 }, pared: ['#e8dcc4', '#c9b48e'], piso: '#9a6b3e' },
];
export const CASA_NV_MAX = CASA_NIVELES.length - 1;
// Medidas del mapa: la puerta a la izquierda; los muebles van entre MIN_X y MAX_X, sin pisarse.
export const CASA = { ancho: 1400, puerta: 90, trasera: 1345, minX: 190, maxX: 1270, sep: 6, venta: 0.4, maxPorTipo: 4, likesDia: 1 };

// Muebles. ancho en px; confort suma para la bendición; pared: se cuelga (no ocupa el suelo).
// bajo: va en el piso y los demás se ponen encima (solo choca con otras alfombras).
// nv: nivel de casa necesario. dib: cómo lo pinta el cliente (casaDibujo en client.js).
export const MUEBLES = {
  alfombra: { nombre: 'Alfombra andina',    oro: 400,   mat: { hierba: 6 },                 ancho: 120, confort: 2, desc: 'Tejida con los colores de la sierra.', bajo: 1 },
  silla:    { nombre: 'Banquito de madera', oro: 300,   mat: { madera: 4 },                 ancho: 34,  confort: 1, desc: 'Para descansar los pies después de cazar.' },
  mesa:     { nombre: 'Mesa del almuerzo',  oro: 700,   mat: { madera: 10 },                ancho: 90,  confort: 2, desc: 'Con su mantel y un plato de ceviche.' },
  cama:     { nombre: 'Cama de paja',       oro: 900,   mat: { madera: 8, hierba: 10 },     ancho: 110, confort: 4, desc: 'El mejor lugar del mundo después de una mazmorra.' },
  baul:     { nombre: 'Baúl del tesoro',    oro: 1200,  mat: { madera: 8, mineral: 6 },     ancho: 56,  confort: 2, desc: 'Ahí guarda el duende sus monedas más brillantes.' },
  planta:   { nombre: 'Maceta con flores',  oro: 350,   mat: { hierba: 8 },                 ancho: 30,  confort: 1, desc: 'Flores de Huaral, regadas cada mañana.' },
  farol:    { nombre: 'Farol de aceite',    oro: 600,   mat: { mineral: 5 },                ancho: 26,  confort: 1, desc: 'Da una luz cálida de noche.' },
  estante:  { nombre: 'Estante de libros',  oro: 1500,  mat: { madera: 14 },                ancho: 80,  confort: 3, desc: 'Cuentos de duendes, recetas y un mapa viejo.' },
  fogon:    { nombre: 'Fogón con olla',     oro: 1800,  mat: { mineral: 10, madera: 6, pescado: 4 }, ancho: 74, confort: 4, desc: 'Siempre hay chicha morada hirviendo.' },
  cantaro:  { nombre: 'Réplica del Cántaro', oro: 2500, mat: { mineral: 8, cristal: 2 },    ancho: 40,  confort: 3, desc: 'Una copia del Cántaro Eterno. Brilla un poquito.' },
  muneco:   { nombre: 'Muñeco de práctica', oro: 1000,  mat: { madera: 10, hierba: 4 },     ancho: 44,  confort: 1, desc: 'Para practicar combos. No se queja.' },
  yunque:   { nombre: 'Yunque del herrero', oro: 3000,  mat: { mineral: 25 },               ancho: 64,  confort: 2, desc: 'Para afilar la espada antes de salir.' },
  trofeos:  { nombre: 'Repisa de leyendas', oro: 4000,  mat: { madera: 12, cristal: 3 },    ancho: 120, confort: 4, desc: 'Muestra una estatuilla de cada leyenda que venciste.', nv: 2 },
  cuadro:   { nombre: 'Cuadro del puerto',  oro: 800,   mat: { madera: 3 },                 ancho: 70,  confort: 2, desc: 'El puerto de Chancay al atardecer.', pared: 1 },
  bandera:  { nombre: 'Bandera del Perú',   oro: 500,   mat: { hierba: 4 },                 ancho: 50,  confort: 2, desc: 'Roja y blanca, siempre en alto.', pared: 1 },
  ventana:  { nombre: 'Ventana al mar',     oro: 1400,  mat: { madera: 6, cristal: 1 },     ancho: 80,  confort: 3, desc: 'Se ve el mar y, de noche, la luna.', pared: 1, nv: 2 },
  chimenea: { nombre: 'Chimenea de piedra', oro: 6000,  mat: { mineral: 40, madera: 20 },   ancho: 110, confort: 6, desc: 'Calor de hogar en las noches frías de la sierra.', nv: 3 },
  arbolito: { nombre: 'Arbolito de Navidad', oro: 1200, mat: { madera: 6, hierba: 6 },      ancho: 60,  confort: 3, desc: 'Con estrella dorada y luces de colores.' },
  armario:  { nombre: 'Ropero tallado',     oro: 2200,  mat: { madera: 16, mineral: 2 },    ancho: 76,  confort: 3, desc: 'Ahí cuelga el duende su capa de los domingos.' },   // v528
};
export const MUEBLE_IDS = Object.keys(MUEBLES);

// Confort: cada tipo cuenta entero la primera vez y la mitad las siguientes (decorar variado rinde más).
export function confortCasa(casa) {
  if (!casa || !Array.isArray(casa.m)) return 0;
  const vistos = {}; let c = 0;
  for (const p of casa.m) { const M = MUEBLES[p.id]; if (!M) continue; c += vistos[p.id] ? M.confort / 2 : M.confort; vistos[p.id] = 1; }
  return Math.floor(c);
}
// Bendición del hogar: una vez al día (Lima), al entrar a TU casa: +XP durante 60 min según el confort.
export const BENDICION = { ms: 60 * 60000, porConfort: 0.004, max: 0.15 };
export const bendicionDe = confort => Math.min(BENDICION.max, Math.round(confort * BENDICION.porConfort * 1000) / 1000);
// Títulos de la casa (corazones de las visitas).
export const CASA_LIKES_TITULOS = [10, 50];

// ── EL PATIO (v487): la base del duende ──
// Puerta trasera de la casa (x CASA.trasera) → mapa 'patio', clave 'patio#<uid>'. Cinco estructuras en sitios
// fijos; cada una sube hasta el nivel de la casa. Las de producción llenan un depósito con el tiempo
// (prod por hora, tope = 12 h) y se cosechan a mano. El corral entrena criaturas una vez al día.
// Todo se paga con oro y materiales del juego: nada de dinero real, mTON ni $DUENDE.
export const PATIO = { ancho: 1700, puerta: 90, horasTope: 12 };
// La base en ORIGINS (v488): un terreno a las afueras del pueblo del 3D con las mismas estructuras (cada uno ve
// la suya). r: a menos de r metros se puede construir, recoger y entrenar. ry: hacia dónde mira (al pueblo).
// pos: sitio de cada estructura en metros, relativo al centro (z+ = frente, hacia el pueblo).
export const BASE3D = { x: -20, z: 62, r: 24, ry: 2.83,
  pos: { casa: [0, -8], huerto: [-14, -3], lenera: [-12, 7], herreria: [13, -3], estanque: [5, 10], corral: [14, 8] }, cartel: [-4, 13] };
// v495 (dueño: «construir donde quiera», «se debe construir fuera de la aldea duende siempre»): cada jugador elige
// el sitio de su base (b3) en el mundo abierto, siempre FUERA de la aldea (radio 70 de MUNDO.pueblo en
// mmo/js/mundo3d.js: el arnés comprueba que coincide), y dentro coloca y gira cada estructura (pd).
// La base de antes caía DENTRO de la aldea (a 65 m): la de fábrica sale por el mismo lado, ya fuera.
export const ALDEA_RADIO = 70;
export const BASE_LEJOS = ALDEA_RADIO + BASE3D.r + 4;        // centro de la base a ≥ 98 m del centro de la aldea
export const BASE_DEF = { x: -48, z: 90 };   // llano, a 102 m de la aldea y a 85 m del campamento más cercano
// v515: PARCELAS. Cada base es una parcela propia del mapa (fuera de la aldea): nadie funda la suya a menos de
// PARCELA.sep metros del centro de otra. Las parcelas se ven en el mapa grande y, de cerca, con estacas y cartel.
export const PARCELA = { sep: 2 * 24 + 6, lado: 2 * 24, lista: 400, cerca: 110, buscaMax: 260 };
// ¿Choca (x, z) con la parcela de otro? Devuelve el nombre del dueño o ''. l: Map uid → [x, z, nombre].
export function parcelaChoca(x, z, l, uid) {
  if (!l) return '';
  for (const [u, p] of l) if (u !== uid && Math.hypot(p[0] - x, p[1] - z) < PARCELA.sep) return p[2] || 'otro duende';
  return '';
}
// v516: ARMERO (estante de tu casa) — guarda armaduras y armas de la bolsa; ahí no se gastan ni se pierden.
// Caben más con una casa más grande (índice = nivel de la casa).
export const ARMERO = { max: [0, 12, 24, 40] };
// v516: BANCO DE FORJA (en tu herrería de la base). Eliges qué pieza forjar; sale a tu nivel con mejor suerte que el botín
// y mejora con el nivel de la herrería. Cuesta lingotes del taller, cristal y oro; tiene un tope por día.
export const BANCO = {
  pesos: [null, [52, 34, 12, 2], [40, 40, 16, 4], [30, 42, 22, 6]],   // Común, Raro, Épico, Legendario por nivel de herrería
  dia: [0, 3, 4, 5],
  costo(nv) { const t = Math.max(0, Math.min(4, Math.floor((nv - 1) / 12))); return { lingote: 2 + t, cristal: t, oro: 120 * Math.max(1, nv) }; },
};
export const armeroMax = k => ARMERO.max[Math.max(1, Math.min(3, (k && k.nv) | 0 || 1))];
export const BASE_MOVER_MS = 10 * 60000;                     // cambiar de sitio la base: cada 10 min
export const ESTR_RMAX = BASE3D.r - 4, ESTR_SEP = 5, ESTR_SEP_CASA = 9.5;   // v498: la casa ya se puede recorrer por dentro (hasta 11 x 8 m)         // estructuras: dentro del terreno y sin pisarse
export const BASE_IDS = ['casa', 'huerto', 'lenera', 'herreria', 'estanque', 'corral'];
export function baseCentro(k) { const b = k && k.b3; return b && Number.isFinite(b.x) && Number.isFinite(b.z) ? b : BASE_DEF; }
export function baseRy(b) { return Math.atan2(-b.x, -b.z); }   // mira hacia la aldea
// Sitio de cada pieza, relativo al centro y girado con la base: [dx, dz, ry].
export function posEstr(k, id) { const p = k && k.pd && k.pd[id]; return Array.isArray(p) && p.length === 3 && p.every(Number.isFinite) ? p : [...BASE3D.pos[id], 0]; }
// Pasa de coordenadas de la base al mundo.
export function baseAMundo(b, dx, dz) { const ry = baseRy(b), c = Math.cos(ry), s = Math.sin(ry); return { x: b.x + dx * c + dz * s, z: b.z - dx * s + dz * c }; }
// v499: la casa de la base 3D se recorre por dentro y es un REFUGIO (como la base de los juegos de supervivencia):
// dentro, los monstruos no te hacen daño ni te persiguen. Tamaño por nivel de la casa: ancho (x) y fondo (z), en metros.
export const CASA_TAM = { 1: [7, 6], 2: [9, 7], 3: [11, 8] };
// v500: geometría de la casa (centro y giro en el mundo) para los asaltos: el punto del muro más cercano a un monstruo.
export function casaGeo(k) {
  const b = baseCentro(k), nv = Math.max(1, Math.min(3, (k && k.nv) | 0 || 1)), [W, D] = CASA_TAM[nv];
  const p = (k && k.pd && k.pd.casa) || [...BASE3D.pos.casa, 0], c = Math.cos(p[2]), s = Math.sin(p[2]);
  const local = (x, z) => { const l = mundoABase(b, x, z), X = l.dx - p[0], Z = l.dz - p[1]; return { lx: X * c - Z * s, lz: X * s + Z * c }; };
  const mundo = (lx, lz) => baseAMundo(b, p[0] + lx * c + lz * s, p[1] - lx * s + lz * c);
  return { W, D, local, mundo, centro: mundo(0, 0) };
}
// v500: ASALTOS a la base (como en los juegos de supervivencia). Llegan oleadas de monstruos que golpean el muro de tu casa;
// mientras el muro tenga vida, dentro estás a salvo. Si lo rompen, ya no: hay que repararlo con adobe y tablas del taller.
// Nunca pagan mTON ni se compran con dinero: el premio es oro y materiales de obra.
export const ASALTO = {
  nv: 5,                       // nivel mínimo del jugador
  cadaMs: 25 * 60e3,           // entre un asalto y el siguiente (por jugador)
  pedirMs: 5 * 60e3,           // pedido a mano («¡Que vengan!»): 5 min después del último
  tiradaMs: 60e3, prob: 0.3,   // estando en tu base, cada minuto hay un 30 % de que llegue uno (pasado el descanso)
  avisoMs: 15e3,               // aviso antes de la primera oleada
  entreMs: 10e3,               // pausa entre oleadas
  oleadas: 2,
  duraMs: 4 * 60e3,            // si no los vences en ese tiempo, se retiran (sin premio)
  lejos: 45,                   // si te alejas más de esto del centro de la base, el asalto se suspende
  muro: { 1: 600, 2: 1000, 3: 1500 }, muroParte: 1.5,   // vida del muro por nivel de casa (x1,5 con la parte «muro»)
  puertaAncho: 2.1,            // hueco de la puerta (PUERTA en base3.js)
  golpe: 12, golpeMs: 2000,    // cada asaltante quita 12 de muro cada 2 s, sea del nivel que sea (3 asaltantes tumban la casa chica en ~35 s)
  reparar: { adobe: 2, tabla: 1, pct: 0.25 },
  premio: { oroNv: 25, mt: { adobe: 3, tabla: 3, teja: 2 } },
};
// v503: TRAMPAS DE PÚAS alrededor del muro (se hacen en el Taller: OBRA_MAT.pua). Hay 8 sitios (v505: 2 delante, 2 detrás, 2 por lado)
// y el medio de cada pared, por fuera, donde los asaltantes se paran a golpear. Cada trampa hiere a los que tiene cerca
// (un 8 % de su vida, mínimo 20, cada segundo) y se gasta con el uso. Se guardan en c.casa.pu (usos que le quedan a cada sitio).
export const PUAS = { sitios: 8, usos: 12, pct: 0.08, min: 20, cadaMs: 1000, radio: 2.1, fuera: 1.4, lento: 0.45, lentoMs: 1400, dist: 2.6 };   // v505: frenan (lento × velocidad durante lentoMs); dist = cerca para poner con E
export function sitiosPuas(W, D) {
  const x = W / 2 + PUAS.fuera, z = D / 2 + PUAS.fuera;
  const a = W / 2 - .9, b = D / 4;   // v505: 2 delante (a los lados de la puerta), 2 detrás y 2 por lado; todas dentro del muro de adobe redondo
  return [[-a, z], [a, z], [a, -z], [-a, -z], [x, b], [x, -b], [-x, -b], [-x, b]];
}
// v506: REVIVIR EN CASA (como la cama de los juegos de supervivencia): si tu casa tiene la cama de descanso (PARTES.cama)
// y el muro sigue en pie, al caer puedes elegir revivir dentro de tu casa. La cama tarda en volver a estar lista.
export const CAMA_REV = { ms: 120e3 };
export function camaRevivir(k) { if (!k || !k.pt || !k.pt.cama) return 'Construye la cama de descanso en tu casa (Mi base → Taller) para revivir allí.'; if (muroVida(k) <= 0) return 'Tu casa está destrozada: repara el muro para volver a revivir en ella.'; return ''; }
export const asaltantesPorOla = nv => Math.min(5, 2 + Math.floor((nv | 0) / 12));
export function muroMax(k) { const nv = Math.max(1, Math.min(3, (k && k.nv) | 0 || 1)); return Math.round(ASALTO.muro[nv] * (k && k.pt && k.pt.muro ? ASALTO.muroParte : 1)); }
export function muroVida(k) { const mx = muroMax(k); return k && Number.isFinite(k.mu) ? Math.max(0, Math.min(mx, k.mu)) : mx; }
export function dentroCasa(k, x, z, margen) {
  const b = baseCentro(k), nv = Math.max(1, Math.min(3, (k && k.nv) | 0 || 1)), [W, D] = CASA_TAM[nv];
  const p = (k && k.pd && k.pd.casa) || [...BASE3D.pos.casa, 0], l = mundoABase(b, x, z), X = l.dx - p[0], Z = l.dz - p[1], c = Math.cos(p[2]), s = Math.sin(p[2]);
  const lx = X * c - Z * s, lz = X * s + Z * c, m = margen || 0;
  return Math.abs(lx) < W / 2 + m && Math.abs(lz) < D / 2 + m;
}
export function mundoABase(b, x, z) { const ry = baseRy(b), c = Math.cos(ry), s = Math.sin(ry), X = x - b.x, Z = z - b.z; return { dx: X * c - Z * s, dz: X * s + Z * c }; }
// ¿Se puede poner aquí la pieza id? ('' = sí; si no, el motivo). otros: [[id, dx, dz]].
export function huecoEstr(id, dx, dz, k) {
  if (!BASE_IDS.includes(id)) return 'Eso no se construye aquí.';
  if (!(Math.hypot(dx, dz) <= ESTR_RMAX)) return 'Tiene que quedar dentro de tu terreno.';
  for (const o of BASE_IDS) {
    if (o === id || (o !== 'casa' && !(k && k.p && k.p[o]))) continue;
    const [ox, oz] = posEstr(k, o);
    if (Math.hypot(dx - ox, dz - oz) < (o === 'casa' || id === 'casa' ? ESTR_SEP_CASA : ESTR_SEP)) return 'Ahí choca con otra construcción.';
  }
  if (Math.hypot(dx - BASE3D.cartel[0], dz - BASE3D.cartel[1]) < 3) return 'Ahí está la entrada.';
  return '';
}
// ¿Se puede fundar aquí la base? ('' = sí). W = { MUNDO, alturaEn, pendienteEn, zonaEn } de mmo/js/mundo3d.js
// (se pasa para que el 2D no cargue el 3D). Lo usan el servidor y la vista previa del cliente.
export function sitioBase(x, z, W) {
  const { MUNDO, alturaEn, pendienteEn, zonaEn } = W;
  if (!Number.isFinite(x) || !Number.isFinite(z)) return 'Sitio no válido.';
  if (Math.hypot(x - MUNDO.pueblo.x, z - MUNDO.pueblo.z) < BASE_LEJOS) return 'Las bases se construyen fuera de la aldea: aléjate un poco más (' + Math.ceil(BASE_LEJOS - Math.hypot(x, z)) + ' m).';
  const zn = zonaEn(x, z);
  if (zn === 'eter' || zn === 'cueva' || zn === 'pueblo') return 'Aquí no se puede construir.';
  if (Math.abs(x) > MUNDO.limite - BASE3D.r - 8 || Math.abs(z) > MUNDO.limite - BASE3D.r - 8) return 'Demasiado cerca del borde del mundo.';
  let agua = 0, pend = 0;
  for (let i = 0; i < 16; i++) for (const r of [0, 9, 17]) {
    const a = i / 16 * 6.283, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r;
    if (alturaEn(X, Z) < MUNDO.agua + 0.4) agua++;
    if (pendienteEn(X, Z) > 0.75) pend++;
  }
  if (agua > 4) return 'Ahí hay demasiada agua: busca tierra firme.';
  if (pend > 8) return 'El terreno es muy empinado: busca un llano.';
  return '';
}
export const PATIO_COSTOS = [null,
  { oro: 8000,   mat: { mineral: 20 } },
  { oro: 30000,  mat: { madera: 60, mineral: 60 } },
  { oro: 100000, mat: { madera: 160, mineral: 150, cristal: 12 } },
];
export const ESTRUCTURAS = {
  huerto:  { nombre: 'Huerto de hierbas', x: 330,  mat: 'hierba',  prod: [0, 2, 4, 6],   desc: 'Da Hierba Duende para las pociones.' },
  lenera:  { nombre: 'Leñera',            x: 600,  mat: 'madera',  prod: [0, 1, 2, 3],   desc: 'Da madera sin ir a talar a ORIGINS.', costoSinMadera: true },
  herreria:{ nombre: 'Herrería',          x: 870,  mat: 'mineral', prod: [0, 1, 2, 3],   desc: 'Funde Mineral de Hierro para tu forja y tu arma propia.' },
  estanque:{ nombre: 'Estanque',          x: 1140, mat: 'pescado', prod: [0, 1, 1.5, 2], desc: 'Los peces se crían solos.' },
  corral:  { nombre: 'Corral de criaturas', x: 1430, entrena: [0, 1, 2, 3],            desc: 'Cada día entrena a tus criaturas: +1 nivel (hasta tu nivel).' },
};
export const ESTRUCTURA_IDS = Object.keys(ESTRUCTURAS);
// Lo que lleva acumulado una estructura de producción (entero, con tope).
export function depositoDe(id, e, ahora = Date.now()) {
  const E = ESTRUCTURAS[id], r = E && E.prod ? E.prod[e && e.nv | 0] || 0 : 0;
  if (!r || !e) return 0;
  return Math.floor(Math.min(r * PATIO.horasTope, Math.max(0, ahora - (e.t || ahora)) / 3600e3 * r));
}
// Costo de llevarla al nivel nv (la leñera no pide madera: es la que la da).
export function costoEstructura(id, nv) {
  const k = PATIO_COSTOS[nv]; if (!k) return null;
  const mat = { ...k.mat };
  if (ESTRUCTURAS[id] && ESTRUCTURAS[id].costoSinMadera && mat.madera) { mat.mineral = (mat.mineral || 0) + mat.madera; delete mat.madera; }
  return { oro: k.oro, mat };
}

// ── TALLER Y CASA POR PARTES (v497, ORIGINS) ──
// Dueño: «hazlo todo» (mesa de crafteo con recetas, casa por partes, bonos, cartel y votos). En tu base del 3D:
//   el TALLER convierte materiales del juego en materiales de obra (k.mt = { tabla, adobe, teja, vidrio }),
//   con ellos se levantan las PARTES de tu casa (k.pt = { id: 1 }): se ven por fuera y suman confort;
//   la cama, el altar y la cocina dan un BONO una vez al día. Nada de esto se compra con dinero real.
export const OBRA_MAT = {
  tabla:  { nombre: 'Tablas',  pide: { madera: 3 },             desc: 'Madera cepillada para puertas y muebles.' },
  adobe:  { nombre: 'Adobes',  pide: { mineral: 2, hierba: 1 }, desc: 'Barro con paja secado al sol.' },
  teja:   { nombre: 'Tejas',   pide: { mineral: 3 },            desc: 'Arcilla cocida, roja como la de Chancay.' },
  vidrio: { nombre: 'Vidrio',  pide: { cristal: 1, mineral: 2 }, desc: 'Cristal fundido, claro como el agua.' },
  pua:    { nombre: 'Trampas de púas', pide: { madera: 4, mineral: 3 }, desc: 'Estacas afiladas con punta de hierro. Ponlas alrededor del muro de tu casa.' },   // v503
  lingote: { nombre: 'Lingotes de hierro', pide: { mineral: 5, madera: 1 }, desc: 'Hierro fundido en barras, para las piezas de los planos.' },   // v510
};
export const OBRA_IDS = Object.keys(OBRA_MAT);
export const TALLER_MAX = 10;   // de una vez
export const PARTES = {
  puerta:   { nombre: 'Puerta tallada',     pide: { tabla: 10 },           conf: 3, desc: 'Madera tallada con un sol inca y aldaba de bronce.' },
  ventanas: { nombre: 'Ventanas de vidrio', pide: { vidrio: 6, tabla: 4 }, conf: 3, desc: 'Entra la luz y de noche brillan desde fuera.' },
  techo:    { nombre: 'Techo de tejas',     pide: { teja: 24 },            conf: 4, desc: 'Cambia el ichu por tejas rojas que no gotean.' },
  muro:     { nombre: 'Muro de adobe',      pide: { adobe: 30 },           conf: 4, desc: 'Un muro bajo alrededor de tu casa, con entrada al frente.' },
  cama:     { nombre: 'Cama de descanso',   pide: { tabla: 8, adobe: 2 },  conf: 3, bono: 'dormir', desc: 'Dormir una vez al día: experiencia de descanso para tus próximas cazas.' },
  altar:    { nombre: 'Altar del Cántaro',  pide: { adobe: 10, vidrio: 4 }, conf: 4, bono: 'orar', desc: 'Orar una vez al día: +8 % de experiencia durante 60 min.' },
  cocina:   { nombre: 'Cocina de barro',    pide: { adobe: 8, tabla: 6 },  conf: 3, bono: 'cocinar', desc: 'Sopa del duende (2 pescado + 2 hierba): 2 pociones. Asado del duende: +10 % de daño 30 min. Cada uno hasta 3 veces al día.' },
  fogata:   { nombre: 'Fogata de piedra',   pide: { tabla: 4, adobe: 3 },  conf: 2, desc: 'De noche, dentro de tu base, los monstruos no se crecen y recuperas vida más rápido.' },   // v507
};
export const PARTE_IDS = Object.keys(PARTES);
export const BONO_CASA = {
  dormir: 0.25,                                  // de la XP para subir de nivel, a tu descanso (con su tope)
  orar: { x: 0.08, ms: 60 * 60000 },
  sopa: { pide: { pescado: 2, hierba: 2 }, pociones: 2, dia: 3 },
};
// v507: SUPERVIVENCIA. De noche los monstruos comunes del mundo abierto pegan más (menos en el pueblo y junto a tu fogata);
// la fogata de tu base cura de noche, y el asado de la cocina da daño extra un rato. Nada se compra con dinero.
export const SUPERV = {
  noche: 1.15,                                   // daño de los monstruos comunes de noche, a campo abierto
  fogataRegen: 0.03,                             // vida por segundo (fracción de la máxima) en tu base de noche con fogata
  asado: { pide: { pescado: 2, madera: 2 }, x: 0.10, ms: 30 * 60e3, dia: 3 },
};
// v508: HERRAMIENTAS (como en Minecraft). Hacha (madera), pico (mineral y cristal) y hoz (hierba). Se mejoran en el Taller
// de tu base: piedra → hierro → mithril. Cada nivel da más material por golpe, recoge más rápido y (hierro y mithril) más raros.
export const HERR = {
  hacha: { nombre: 'Hacha', mat: 'madera', ico: '🪓' },
  pico:  { nombre: 'Pico',  mat: 'mineral', ico: '⛏' },
  hoz:   { nombre: 'Hoz',   mat: 'hierba', ico: '🌾' },
};
export const HERR_IDS = Object.keys(HERR);
export const HERR_NV = [
  { nombre: 'a mano',      extra: 0, ritmo: 1,    raro: 1 },
  { nombre: 'de piedra',   extra: 1, ritmo: .85,  raro: 1,   pide: { madera: 8, mineral: 6 } },
  { nombre: 'de hierro',   extra: 1, ritmo: .7,   raro: 1.5, pide: { madera: 12, mineral: 25, cristal: 2 } },
  { nombre: 'de mithril',  extra: 2, ritmo: .55,  raro: 2,   pide: { madera: 15, mithril: 8, cristal: 6 } },
];
export const herrNv = (c, id) => Math.max(0, Math.min(HERR_NV.length - 1, ((c && c.herr) || {})[id] | 0));
export const herrPara = mat => mat === 'cristal' ? 'pico' : HERR_IDS.find(id => HERR[id].mat === mat) || null;
// v509: CONSTRUIR PIEZA POR PIEZA (Minecraft + Rust). Empalizadas, muros de piedra y torres de flechas que pones donde
// quieras dentro de tu terreno (k.pz = [[tipo, dx, dz, ry, vida], ...] en coordenadas de la base). Paran a los monstruos:
// los asaltantes las golpean para pasar y, a 0 de vida, caen. La torre dispara a los asaltantes y a quien te persiga.
export const PIEZAS = {
  empalizada: { nombre: 'Empalizada',       pide: { tabla: 4 },            vida: 400, w: 3, d: .7, desc: 'Troncos afilados: frena a los monstruos y se hace rápido.' },
  piedra:     { nombre: 'Muro de piedra',   pide: { adobe: 6, teja: 1 },   vida: 1000, w: 3, d: .9, desc: 'Aguanta más del doble que la empalizada.' },
  torre:      { nombre: 'Torre de flechas', pide: { tabla: 10, adobe: 4 }, vida: 600, w: 2, d: 2, tiro: { r: 14, cadaMs: 1500, pct: .05, min: 16 }, desc: 'Dispara flechas a los asaltantes y a quien te persiga cerca de tu casa.' },
  // v510: piezas de PLANO (las sueltan los jefes del 3D): hay que tener su plano para construirlas.
  hierro:     { nombre: 'Muro de hierro',   pide: { lingote: 6, adobe: 2 }, vida: 2200, w: 3, d: .8, plano: 1, desc: 'Placas de hierro remachadas: el muro más duro.' },
  fuego:      { nombre: 'Torre de fuego',   pide: { tabla: 12, lingote: 4, vidrio: 2 }, vida: 900, w: 2, d: 2, plano: 1, tiro: { r: 16, cadaMs: 1300, pct: .07, min: 22, area: 3.5 }, desc: 'Lanza bolas de fuego que queman a todos los de alrededor.' },
};
// v510: PLANOS (como en Rust). Al vencer a un jefe del 3D (con al menos el 10 % del daño) hay una probabilidad de llevarte un plano
// que aún no tienes. Se guardan en c.planos. Nunca se compran.
export const PLANOS = { hierro: 'Muro de hierro', fuego: 'Torre de fuego' };
export const PLANO_PROB = { comun: .3, cueva: .5, mundial: 1 };
export const PIEZA_IDS = Object.keys(PIEZAS);
export const PIEZAS_MAX = 16, PIEZA_SEP = 1.4;
export function piezasDe(k) { return Array.isArray(k && k.pz) ? k.pz.filter(p => Array.isArray(p) && PIEZAS[p[0]] && [p[1], p[2], p[3], p[4]].every(Number.isFinite)) : []; }
// ¿Cabe la pieza aquí? ('' = sí). Dentro del terreno, fuera de la casa y su entrada, sin pisar otra pieza ni una estructura.
export function huecoPieza(tipo, dx, dz, k, salvo) {
  if (!PIEZAS[tipo]) return 'Eso no se construye.';
  if (!(Math.hypot(dx, dz) <= BASE3D.r - 2)) return 'Tiene que quedar dentro de tu terreno.';
  const [cx, cz, cry] = posEstr(k, 'casa'), nv = Math.max(1, Math.min(3, (k && k.nv) | 0 || 1)), [W, D] = CASA_TAM[nv];
  const X = dx - cx, Z = dz - cz, c = Math.cos(cry), s = Math.sin(cry), lx = X * c - Z * s, lz = X * s + Z * c;
  if (Math.abs(lx) < W / 2 + 2.2 && Math.abs(lz) < D / 2 + 2.2) return 'Muy pegado a tu casa (deja sitio a las trampas).';
  if (Math.abs(lx) < 2 && lz > 0 && lz < D / 2 + 7) return 'Ahí tapa la puerta de tu casa.';
  if (Math.hypot(dx - BASE3D.cartel[0], dz - BASE3D.cartel[1]) < 3) return 'Ahí está la entrada.';
  for (const o of BASE_IDS) { if (o === 'casa' || !(k && k.p && k.p[o])) continue; const [ox, oz] = posEstr(k, o); if (Math.hypot(dx - ox, dz - oz) < 3.2) return 'Ahí choca con otra construcción.'; }
  const pz = piezasDe(k);
  for (let i = 0; i < pz.length; i++) if (i !== salvo && Math.hypot(dx - pz[i][1], dz - pz[i][2]) < PIEZA_SEP) return 'Ahí ya hay otra pieza.';
  return '';
}
// ¿El punto (bx, bz) de la base choca con la pieza p? (caja girada, con margen m)
export function dentroPieza(p, bx, bz, m) { const P = PIEZAS[p[0]], X = bx - p[1], Z = bz - p[2], c = Math.cos(p[3]), s = Math.sin(p[3]), lx = X * c - Z * s, lz = X * s + Z * c; return Math.abs(lx) < P.w / 2 + (m || 0) && Math.abs(lz) < P.d / 2 + (m || 0); }
// v511: BOLSA AL MORIR y COFRE (Rust, versión suave). Al caer en el mundo abierto del 3D (no ante otra facción, ni en la cueva,
// el Abismo o tu base) sueltas el 20 % de los materiales básicos que llevas encima en una bolsa que solo tú puedes recoger
// durante 15 min (si vuelves a caer antes, la bolsa vieja se suma a la nueva). Lo guardado en el cofre de tu casa nunca se pierde.
export const BOLSA = { pct: .2, mats: ['madera', 'mineral', 'hierba', 'pescado'], ms: 15 * 60e3, dist: 3, nvMin: 5 };
export const COFRE_MATS = ['madera', 'mineral', 'hierba', 'pescado', 'cristal', 'flor', 'mithril'];
// v512: BASE DE LA HERMANDAD. La sede es la base del líder (se visita cuando está en línea); el cofre común lo llena
// cualquiera y los miembros sacan hasta sacarDia materiales al día (líder y oficiales, sin tope). Si asaltan la base de
// un compañero, los demás reciben aviso; quien defiende cerca cobra ayuda × el oro del dueño.
export const SEDE = { sacarDia: 40, ayuda: .5, log: 15, paso: 10 };
export const confortBase = k => PARTE_IDS.reduce((s, id) => s + (k && k.pt && k.pt[id] ? PARTES[id].conf : 0), 0);
export const VISITA_LISTA = 12;   // bases que se ven en «Visitar»
