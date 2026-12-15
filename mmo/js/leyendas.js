// ═══════════════════════════════════════════════════════
// DUENDE QUEST — LEYENDAS DEL PERÚ, DIARIO DEL EXPLORADOR,
// CAPÍTULOS DEL CÁNTARO Y META DE LA COMUNIDAD (v484, 15-dic-2026)
//
// Solo datos (sin imports): lo leen el servidor (functions/mmo/leyendas.js,
// que decide todo) y la ventana del diario (js/explorador-ui.js).
// Nada de esto paga mTON ni $DUENDE: oro, XP, objetos, títulos y criaturas.
// ═══════════════════════════════════════════════════════

// Leyendas: aparecen pocas veces, en su zona y solo cuando se cumple su condición
// (2D: noche = hora de Lima; lluvia/nieve = climaDe. 3D: esNoche y climaEn).
// k: el monstruo que hace de cuerpo (con su arte en 2D y 3D); ti: su color.
export const LEYENDAS = {
  muki: {
    nombre: 'El Muki', apodo: 'Muki', zona: 'cavernas', k: 'goblin_assassin', ti: '#f5c542', cuando: 'noche',
    verso: 'Donde la piedra canta y el cristal da luz,\nde noche silba un minero sin cruz.',
    cuento: 'El duende minero de los Andes. Silba en los socavones y esconde vetas de oro a quien no lo respeta.',
  },
  pishtaco: {
    nombre: 'El Pishtaco', apodo: 'Pishtaco', zona: 'castillo', k: 'caballero_negro', ti: '#dc2626', cuando: 'noche',
    verso: 'Entre muros de reyes, cuando no hay sol,\nun jinete sin rostro busca a quien pasó.',
    cuento: 'El forastero de la sierra que asusta a los viajeros de noche. Los abuelos dicen: «no camines solo por el castillo».',
  },
  sirena: {
    nombre: 'La Sirena de Chancay', apodo: 'Sirena', zona: 'acantilados', k: 'fantasma_halo', ti: '#38bdf8', cuando: 'lluvia',
    verso: 'Cuando llora el cielo sobre el acantilado,\nuna voz del mar canta a tu lado.',
    cuento: 'Los pescadores de Chancay la oyen cantar en las noches de lluvia. Quien la escucha, vuelve a casa con la red llena… o no vuelve.',
  },
  ukuku: {
    nombre: 'El Ukuku', apodo: 'Ukuku', zona: 'cumbres', k: 'hellgato', ti: '#e5e7eb', cuando: 'nieve',
    verso: 'Cuando cae la nieve en la cima helada,\nel guardián del hielo baja a la quebrada.',
    cuento: 'Mitad oso, mitad hombre: el guardián del Qoyllur Rit\'i. Protege los nevados y pone a prueba a quien sube.',
  },
  chullachaqui: {
    nombre: 'El Chullachaqui', apodo: 'Chullachaqui', zona: 'selva', k: 'goblin_battlelord', ti: '#4ade80', cuando: 'lluvia',
    verso: 'Con la lluvia en la selva, sigue al amigo…\nmírale los pies antes de ir contigo.',
    cuento: 'El duende de la selva que toma la forma de un conocido para perderte. Se le reconoce porque tiene un pie distinto al otro.',
  },
};
export const LEYENDA_IDS = Object.keys(LEYENDAS);
export const CUANDO_TXT = { noche: 'de noche', lluvia: 'cuando llueve', nieve: 'cuando nieva' };
// Reglas: una tirada por zona y minuto mientras se cumple la condición; 22 min de espera
// por zona tras aparecer; se va a los 4 min si nadie la pelea.
export const LEYENDA = { prob: 0.06, enfriaMs: 22 * 60000, vidaMs: 4 * 60000, hpX: 7, atkX: 1.2, xpX: 5, oroX: 6 };

// Capítulos del Cántaro: uno por semana (la misma para todos, de lunes a domingo, hora de Lima).
// Pasos en orden; t es el tipo de progresoTarea (caza = monstruos de tu nivel o hasta 5 por debajo).
export const CAPITULOS = [
  { titulo: 'El pedazo del río', intro: 'El Cántaro Eterno se rompió y un pedazo cayó al río. Los goblins lo usan de plato.',
    pasos: [{ t: 'caza', n: 30, txt: 'Caza 30 monstruos de tu nivel' }, { t: 'cofre', n: 2, txt: 'Abre 2 cofres del mundo' }, { t: 'jefe', n: 1, txt: 'Vence a un jefe de zona' }],
    fin: 'Le quitaste el plato al jefe. Era el pedazo del río: todavía huele a chicha.' },
  { titulo: 'La canción del pedazo', intro: 'Mama Asiri oyó que un pedazo del Cántaro canta de noche. Hay que seguir la voz.',
    pasos: [{ t: 'caza', n: 40, txt: 'Caza 40 monstruos de tu nivel' }, { t: 'mazmorra', n: 1, txt: 'Termina una mazmorra (o la Cueva en ORIGINS)' }, { t: 'jefe', n: 1, txt: 'Vence a un jefe de zona' }],
    fin: 'El pedazo cantaba un huayno. Ahora calla, contento, en tu mochila.' },
  { titulo: 'El ladrón de pedazos', intro: 'Alguien está robando los pedazos antes que tú. Dejó huellas de botas goblin.',
    pasos: [{ t: 'cofre', n: 3, txt: 'Abre 3 cofres del mundo' }, { t: 'caza', n: 35, txt: 'Caza 35 monstruos de tu nivel' }, { t: 'jefe', n: 2, txt: 'Vence a 2 jefes de zona' }],
    fin: 'El ladrón era un goblin coleccionista. Te devolvió el pedazo… y te pidió un autógrafo.' },
  { titulo: 'La invasión del barro', intro: 'Los goblins quieren pegar los pedazos con barro para hacer un Cántaro falso.',
    pasos: [{ t: 'caza', n: 30, txt: 'Caza 30 monstruos de tu nivel' }, { t: 'invasion', n: 1, txt: 'Ayuda a frenar una invasión' }, { t: 'jefe', n: 1, txt: 'Vence a un jefe de zona' }],
    fin: 'El Cántaro de barro se deshizo con la primera lluvia. El pedazo de verdad brilla en tu mano.' },
  { titulo: 'El pedazo dormido', intro: 'Un pedazo se quedó dormido en el fondo de una mazmorra. Hay que despertarlo con ruido.',
    pasos: [{ t: 'mazmorra', n: 1, txt: 'Termina una mazmorra (o la Cueva en ORIGINS)' }, { t: 'caza', n: 45, txt: 'Caza 45 monstruos de tu nivel' }, { t: 'cofre', n: 2, txt: 'Abre 2 cofres del mundo' }],
    fin: 'Despertó de mal humor, pero ya está a salvo. Los pedazos también tienen sueño.' },
  { titulo: 'El mapa de las abuelas', intro: 'Las abuelas de Chancay dibujaron un mapa con chicha en una servilleta. Hay que seguirlo.',
    pasos: [{ t: 'cofre', n: 2, txt: 'Abre 2 cofres del mundo' }, { t: 'jefe', n: 1, txt: 'Vence a un jefe de zona' }, { t: 'caza', n: 40, txt: 'Caza 40 monstruos de tu nivel' }],
    fin: 'La X del mapa era una mancha de chicha… pero justo debajo estaba el pedazo.' },
  { titulo: 'La fiesta de los goblins', intro: 'Los goblins hacen una fiesta y el premio del concurso de baile es un pedazo del Cántaro.',
    pasos: [{ t: 'caza', n: 35, txt: 'Caza 35 monstruos de tu nivel' }, { t: 'invasion', n: 1, txt: 'Ayuda a frenar una invasión' }, { t: 'cofre', n: 2, txt: 'Abre 2 cofres del mundo' }],
    fin: 'No ganaste el concurso de baile, pero el jurado se distrajo y el pedazo «se cayó» en tu bolsa.' },
  { titulo: 'El último pedazo de la luna', intro: 'Dicen que un pedazo del Cántaro se quedó pegado a la luna. Los jefes saben cómo bajarlo.',
    pasos: [{ t: 'jefe', n: 2, txt: 'Vence a 2 jefes de zona' }, { t: 'mazmorra', n: 1, txt: 'Termina una mazmorra (o la Cueva en ORIGINS)' }, { t: 'caza', n: 30, txt: 'Caza 30 monstruos de tu nivel' }],
    fin: 'El pedazo bajó solo, rodando por un rayo de luna. Ya falta menos para el Cántaro entero.' },
];
// Semana de Lima (lunes 00:00 a domingo 23:59, UTC-5) → 'AAAA-MM-DD' del lunes.
export function semanaLima(t = Date.now()) {
  const d = new Date(t - 5 * 3600e3), dia = (d.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dia)).toISOString().slice(0, 10);
}
export const capituloDe = sem => { const n = Math.floor(Date.parse(sem) / 604800000); return { i: ((n % CAPITULOS.length) + CAPITULOS.length) % CAPITULOS.length, ...CAPITULOS[((n % CAPITULOS.length) + CAPITULOS.length) % CAPITULOS.length] }; };
export const finSemanaLima = (t = Date.now()) => Date.parse(semanaLima(t)) + 7 * 86400000 + 5 * 3600e3;
// Premio del capítulo (oro por nivel y XP como una tarea semanal): lo calcula el servidor.
export const CAPITULO_PREMIO = { oroNv: 250, xpSemana: 1 };

// Meta de la comunidad: todos los jugadores (2D y 3D) cazan juntos durante la semana.
// Al llegar: despierta un jefe mundial en ORIGINS y quien aportó «aporte» cacerías cobra el cofre.
export const META = { n: 2500, aporte: 25, oroNv: 200 };

// Dormir: a los 5 min sin moverse el duende se duerme (Zzz) y le crecen hongos (solo dibujo).
export const DORMIR_MS = 5 * 60000;
// Baile en grupo: 4 duendes bailando juntos (en 6 s) hacen sonar el huayno secreto.
export const BAILE = { n: 4, ventanaMs: 6000, enfriaMs: 60000 };
// Charlas con el Duende de Chancay para aprender el gesto secreto.
export const CHARLAS_HUAYNO = 10;
