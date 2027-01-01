// ═══════════════════════════════════════════════════════
// DUENDE QUEST 3D — el mundo abierto en el servidor
//
// Se mezcla en MmoWorld (Object.assign sobre su prototipo).
//
// Es el MISMO servidor y el MISMO personaje que el juego 2D: nivel, clase,
// oro, skins, equipo, misiones, diarias, bestiario, chicha y pase avanzan
// igual (las cazas pasan por dar()). Solo cambia el mundo: un mapa continuo
// (mmo/js/mundo3d.js) donde la posicion es (x, z) en metros.
//
// Quien entra con { t: 'hola', modo: '3d' } queda con s.m3 = true y s.k =
// '~3d': sus mensajes van a recibir3d() y el bucle 2D no lo toca (tick()
// lo aparta en tick3d()). La posicion 3D vive en s.p y se guarda en c.p3; la
// del 2D (c.mapa, c.x) no se toca.
//
// Monstruos: viven en campamentos fijos y solo existen cerca de jugadores
// (se crean al acercarse alguien y se retiran si nadie esta cerca), asi un
// mundo grande no gasta CPU. Pasivos como en el 2D salvo los jefes.
// ═══════════════════════════════════════════════════════
import { PUAS, SUPERV, HERR_NV, herrNv, herrPara } from '../../mmo/js/casa.js';
import {
  armaDe, PASIVAS, FACCION_NV, VIGIA, PVP_PROTEGE_MS, MAPAS, MONSTRUOS, SKINS, ARMAS, CLASES, PODERES, VARA, statsMonstruo, multForja, multArma, talento, velMontura, xpParaSubir, costoReparacion,
  MATERIALES, NODO_CADA_MS, RECOLECTAR_MS, TALA, RARO_ZONA, raroDe, PESCA, hoyUTC, alaDe, MISIONES,
  habPorId, costoHab, GCD_MS, RECURSOS, MELEE, limpiarLook, MUNDIAL_CADA_MS, MUNDIAL_DURA_MS, proximoMundial, mundialDe, TIPO_HAB, DEBIL_EMO, premioBestiario,
  NIVEL_MAX, NIVEL_FIN, ANCESTRAL, SUPREMO, nivelSupremo, nombreMon, NOVATO_NV } from '../../mmo/js/data.js';
import { MUNDO, NPCS3D, NPC_DIST, SPAWN3D, ARENA3D, CASAS, campamentos, revivirEn3d, zonaEn, esNoche, nodos3d, RECOGER_DIST, alturaEn, corrienteEnMundo } from '../../mmo/js/mundo3d.js';
import { CUEVA, CUEVA_X0, caminable, enCueva, vistaCueva, pasoCueva, PORTAL_PUEBLO } from '../../mmo/js/cueva3d.js';
import { ARQUETIPOS, ARQ_NIVEL_MIN, ESPECIAL, TIRADOR, CURANDERO, JEFE_FORMAS, JEFE_CONO, JEFE_LINEA, dentroForma, FURIA_MON, REMATES, ESTADOS_REMATE, REMATE_X, SINERGIA_X } from '../../mmo/js/combate3d.js';
import { CORRIENTES, CORRIENTE_CD, corrienteEn } from '../../mmo/js/abismo3d.js';
import { ABISMO, ABISMO_X0, FACCIONES, enAbismo, islaEn, baseDe, portalBase, VACIO, rangoDe, santuario, ASEDIO, proximoAsedio, CENTRO_NUCLEO, PUERTA_NUCLEO, MAQUINA, MAQUINA_DIST, maquinasAbismo } from '../../mmo/js/abismo3d.js';
const MAQUINAS = maquinasAbismo();
const ONDA_CADA = 10000, ONDA_AVISO = 2500, ONDA_R = 8;   // la onda del Guardian
const ASEDIO_DIA = 2;            // asedios con premio completo al dia
const PVP_PAR_DIA = 4;          // victorias que puntuan al dia contra el mismo jugador
const fueraDeIsla = (x, z) => { const is = islaEn(x, z); return !is || Math.hypot(x - ABISMO_X0 - is.x, z - is.z) > is.r - 0.6; };   // casi hasta el borde: nadie farmea a salvo desde la orilla
// Misma instancia (0 = mundo abierto; si no, la cueva de un grupo).
const mismo = (a, b) => (a.i3 || 0) === (b.i3 || 0);

export const K3 = '~3d';
const VISTA_MON = 120;          // m: monstruos que ve cada jugador
const ACTIVO = 170;             // m: un campamento se puebla si hay alguien a esta distancia
const RETIRAR = 240;            // m: y se vacia si nadie queda a esta
const REAPARECE_MS = 20000;
const REAPARECE_NOVATO_MS = 7000;   // campamentos de Nv 1-2: el primer minuto sin esperar presas
const REAPARECE_JEFE_MS = 5 * 60 * 1000;
// Primera hora (presas de hasta Nv 17): casi todo es acercarse, asi que se acorta la espera, no el premio de cada presa.
const REAPARECE_PRIMERA_MS = 12000, NV_PRIMERA_HORA = 17;
// Si dos o mas cazan el mismo claro (GENTE_R), reaparece a la mitad y crece: 2 personas +1, 4 o mas +2.
const GENTE_R = 40, GENTE_ACTIVO_MS = 60000;
// Jefe que alguien cerca necesita para su mision de la cadena: lo espera 90 s como mucho (solo ese jefe y solo entonces).
const JEFE_PEDIDO_MS = 90000;
const CORREA = 50;             // m: un monstruo no se aleja mas de su campamento
const MELEE3D = 3.2;              // m: alcance del golpe cuerpo a cuerpo (x arma.alcance)
const RANGO_VARA = 24;          // m: disparo de vara de magos y sacerdotes
const MON_MELEE = 2.4, MON_DISPARO = 15;
// v562: el disparo de un jefe de campamento no se esquiva caminando (el golpe de cerca, sí), y a su nivel -2, que es
// cuando la misión te manda, casi nadie ganaba al Ángel. Pega 0,6 en vez de 0,9; sus ataques avisados, igual.
const TIRO_JEFE3 = 0.6;
// Aviso del golpe cuerpo a cuerpo: 550-650 ms antes (segun el tick) se manda 'mpre'
// a su presa (los jefes, a todos los de cerca; los tiradores no avisan); el cliente lo muestra agachado y en rojo para que
// pueda retroceder. No cambia el ritmo ni el daño.
const AVISO_MON_MS = 650;       // 650: con 400 llegaba tarde en 4G
// Presas de campamento en ORIGINS: el basico (x3,6) las mataba en 2 golpes y con equipo el suelo del 25 % las dejaba sin dientes.
// Hasta Nv 5 (vida) y Nv 10 (daño) todo sigue igual: ahi se aprende. Desde Nv 20, unos 5 golpes y de verdad duelen.
// premio compensa XP y oro por presa: el ciclo de caza dura ~1,5 veces mas y el camino al 60 no se alarga. Solo campamentos: jefes, 2D, Cueva y eventos, igual.
const durezaPresa3d = nv => {
  const a = Math.min(1, Math.max(0, (nv - 5) / 15)), b = Math.min(1, Math.max(0, (nv - 10) / 10));
  return { vida: 1 + 3 * a, dano: 1 + 0.2 * b, suelo: 0.25 + 0.35 * b, premio: 1 + 0.5 * a };
};
// ESQUIVAR (mensaje 'esq3'): 180 ms sin recibir golpes de monstruo; dentro de los ultimos 200 ms del aviso rojo es
// esquiva perfecta: +15 % de recurso y critico asegurado en el siguiente golpe (hay 4 s para darlo).
// v489 (dueño: «es muy fácil esquivar los golpes de cualquier enemigo»): recarga 1,2 s → 2,4 s. Un monstruo pega cada
// 1,6 s: antes se esquivaba cada golpe; ahora, como mucho uno de cada dos.
const ESQ_INV_MS = 180, ESQ_PERFECTA_MS = 200, ESQ_CD_MS = 2400, ESQ_CRIT_MS = 4000;
// v489 (dueño: «un invitado de nivel bajo mató a varios de nivel 25»): el monstruo atacaba cada 1,6 s y esquivar
// se recarga en 1,2 s, así que uno muy superior se podía esquivar entero (y cada perfecta daba crítico seguro).
// Ahora, desde 3 niveles por encima de ti, ataca más seguido (hasta el 62 % del tiempo: ~1 s, menos que la recarga
// de esquivar) y la esquiva perfecta contra uno que te saca 5+ niveles salva el golpe pero no da crítico ni recurso.
const nvMon3 = o => o.nv || (MONSTRUOS[o.k] || {}).nivel || 1;
const ritmoMon3 = (o, s) => Math.max(0.62, 1 - 0.04 * Math.max(0, nvMon3(o) - ((s && s.c && s.c.nivel) || 1) - 2));
const SUPERIOR_ESQ = 5;
const FOTO_CADA = 2;            // ticks entre fotos (200 ms)
// Margen para el jitter de la red: un golpe o una habilidad que llega hasta
// 150 ms antes de su recarga cuenta (la cadencia se mide desde el golpe
// anterior, asi que no se gana dano).
const JITTER_MS = 150;
const VISTA_PJ = 160, SALE_PJ = 190;   // m: a que distancia se ve (y se deja de ver) a otro jugador
// Con cientos de jugadores juntos: rejilla de vecinos, tope de jugadores por
// foto (grupo, duelo y PvP reciente siempre entran) y los lejanos, una foto si y otra no.
const CELDA_PJ = 40, TOPE_PJ = 28, LEJOS_PJ = 60, CRUCE_MS = 15000;
// Jefe mundial del 3D: a las :15 y :45 (el del Coliseo 2D sale a las :00 y :30).
const DESFASE_MUNDIAL3 = 15 * 60 * 1000;
const PISOTON_CADA = 12000, PISOTON_AVISO = 2500, PISOTON_R = 9;
// Jefes de zona bajo el 60 %: el «Sorbo del Cantaro» (se cura si nadie lo interrumpe).
const SORBO_MS = 3000, SORBO_CURA = 0.12;
const BENDICION_MS = 3 * 60000;   // la Bendicion del Duende tras la espiral de muertes (-25% de daño)
const PISOTON_JEFE_R = 5.5;     // m: el pisoton de los jefes de zona (mas chico que el del mundial)
export const proximoMundial3 = ahora => proximoMundial(ahora - DESFASE_MUNDIAL3) + DESFASE_MUNDIAL3;

const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const num = v => (typeof v === 'number' && Number.isFinite(v)) ? v : null;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const r1 = v => Math.round(v * 10) / 10;
// Spawn del pueblo repartido en un anillo de 4-13 m: 300 recien llegados no aparecen uno encima de otro.
const spawnPueblo = () => { const a = Math.random() * Math.PI * 2, r = rnd(4, 13); return { x: r1(SPAWN3D.x + Math.cos(a) * r), z: r1(SPAWN3D.z + Math.sin(a) * r) }; };
// Revancha (Nv < 10): el monstruo que te derriba casi muerto queda herido 90 s.
// Tambien los jefes de novato (Nv <= 10, como el Sabueso Nv 8) bajo el 50 %, con margen de nivel extra.
function puedeRevancha(o, s) {
  if (!o || !s || !s.c || o.cueva || o.persiste || o.revanchaUsada || !(o.max > 0) || !(o.hp > 0)) return false;
  if ((s.c.nivel || 1) >= 10) return false;
  const nvJ = (MONSTRUOS[o.k] || {}).nivel || 99;
  if (o.jefe && nvJ > 10) return false;
  const tope = o.jefe ? 0.5 : 0.4;
  return o.hp / o.max <= tope && (o.nv || nvJ || 1) <= (s.c.nivel || 1) + 4 + (o.jefe ? 4 : 0);
}
// Jefes de novato: sus anuncios solo para quien esta cerca (no llenan el chat de todo ORIGINS).
const jefeNovato = o => o.k === 'jefe_sabueso' || ((MONSTRUOS[o.k] || {}).nivel || 99) <= 10;

export const Mundo3D = {
  iniciar3d() {
    if (this.m3) return this.m3;
    const campos = campamentos(MAPAS, MONSTRUOS).map(c => ({ ...c, vivos: new Set(), prox: 0 }));
    return (this.m3 = { mons: new Map(), campos, sig: 1, foto: 0 });
  },
  // Envio solo a los del 3D cerca de c ({x, z, i3}) y en su misma instancia.
  aCerca3d(c, obj, r = VISTA_MON + 40) {
    const txt = JSON.stringify(obj);
    for (const s of this.sesiones.values()) if (s.c && s.m3 && !s.cerrado && mismo(s, c) && s.p && dist(s.p, c) <= r) this.enviar(s, txt);
  },
  // Un jugador se va o muere: los monstruos del 3D lo olvidan.
  olvidar3d(s) {
    const W = this.m3; if (!W) return;
    for (const o of W.mons.values()) {
      o.amen.delete(s.id);
      if (o.obj === s.id) o.obj = 0;
      if (o.au.provoca && o.au.provoca.sid === s.id) delete o.au.provoca;
    }
    if (s.i3 && W.cuevas) { const inst = W.cuevas.get(s.i3); if (inst) inst.dentro.delete(s.id); }
  },
  sesiones3d() { const l = []; for (const s of this.sesiones.values()) if (s.c && s.m3 && !s.cerrado) l.push(s); return l; },
  a3d(obj) { const t = JSON.stringify(obj); for (const s of this.sesiones3d()) this.enviar(s, t); },

  // ── ENTRAR ──
  entrar3d(s) {
    const W0 = this.iniciar3d();
    const c = s.c;
    s.m3 = true;
    s.k = K3;
    // Novato recien llegado: aparece en el borde del pueblo que mira a su campamento goblin (el goblin guia queda a ~20 m)
    const novato = !c.p3 && c.mis && c.mis.i === 0 && !(c.kills > 0) && (c.nivel || 1) <= 1;
    const p = c.p3 && num(c.p3.x) !== null && num(c.p3.z) !== null && !enCueva(c.p3.x) && !enAbismo(c.p3.x) ? c.p3 : novato ? this.spawnNovato3d(W0) : spawnPueblo();
    s.p = { x: clamp(p.x, -MUNDO.limite, MUNDO.limite), z: clamp(p.z, -MUNDO.limite, MUNDO.limite) };
    s.i3 = 0;
    s.vistosP = new Set();
    s.ry = 0; s.a = 0; s.h = 0; s.movT = Date.now(); s.movBud = undefined; s.vistos = new Set(); s.atkT = 0;
    const jugadores = this.sesiones3d().filter(x => x !== s).map(x => this.info3d(x));
    this.enviar(s, { t: 'm3', id: s.id, x: r1(s.p.x), z: r1(s.p.z), jugadores });
    this.enviar(s, this.estadoMundial3());
    this.enviar(s, { t: 'cofres3', l: this.infoCofres3d(c) });
    if (this.parcelaPropia) this.cargarParcelas().then(() => { if (s.cerrado) return; if (this.conBase(c)) this.parcelaPropia(s); s.parcT = 0; this.enviarParcelas(s); });   // v515: parcelas en el mapa
    this.enviar(s, this.estadoInvasion3d());
    if (c.faccion || c.nivel >= ABISMO.nvMin) this.enviar(s, this.infoTemp(c));
    this.enviar(s, this.estadoAsedio());
    if (this.infoEncargos) this.enviar(s, this.infoEncargos(c));
    if (this.infoSec) this.enviar(s, this.infoSec(c));
    if (this.infoCaso) { this.revisarCaso(s); this.enviar(s, this.infoCaso(c)); }
    this.nodos3AlEntrar(s);
    this.aClave(K3, { t: 'pj3', p: this.info3d(s) }, s);
  },
  // Errores de JavaScript del cliente (window.onerror): 5 por sesion, a los registros
  // del servidor (Cloudflare) y los 100 ultimos en memoria para /interno.
  errorCliente(s, m) {
    if ((s.errc = (s.errc || 0) + 1) > 5) return;
    const e = { t: Date.now(), u: String(s.c.uid).slice(0, 12), d: s.m3 ? '3D' : '2D', v: m.v | 0, m: String(m.m || '').slice(0, 200), f: String(m.f || '').slice(0, 120), l: m.l | 0, tg: m.tg ? 1 : 0, n: 1 };
    const L = this.erroresCli || (this.erroresCli = []);
    // El mismo fallo (version|archivo|linea) de muchos jugadores se agrupa: n cuenta las veces.
    const k = e.d + e.v + '|' + e.f + '|' + e.l + (e.l ? '' : '|' + e.m.slice(0, 40));
    const ya = L.find(x => ((x.d || '') + x.v + '|' + x.f + '|' + x.l + (x.l ? '' : '|' + x.m.slice(0, 40))) === k);
    if (ya) { ya.n = (ya.n || 1) + 1; ya.t = e.t; ya.u = e.u; if (ya.n % 20 !== 1) return; }
    else { L.push(e); if (L.length > 100) L.shift(); }
    console.log('[errc]', JSON.stringify(ya || e));
  },
  info3d(s) {
    return { ...this.infoApariencia(s), n: s.c.nombre, lv: s.c.nivel, x: r1(s.p.x), z: r1(s.p.z), r: s.ry || 0, hp: Math.ceil(s.hp), muerto: !!s.muerto };
  },
  cerca3d(s, tipo) {
    const n = NPCS3D.find(x => x.tipo === tipo);
    return !!(s.m3 && n && !s.muerto && Math.hypot(s.p.x - n.x, s.p.z - n.z) <= NPC_DIST + 2);
  },

  // ── MENSAJES ──
  recibir3d(s, m) {
    switch (m.t) {
      case 'mv3': return this.mover3d(s, m);
      case 'esq3': return this.esquivar3d(s);
      // Lo social y lo de cuenta funciona igual que en el 2D (mismo personaje).
      case 'pase': return this.cobrarPase(s, m);
      case 'exped': return this.expedicion(s, m);   // expediciones.js: la mascota sale aunque no juegues
      case 'rit': return this.ritual(s, m);   // rituales.js: amanecer y ritual de la noche
      case 'cambiarTarea': return this.cambiarTarea(s, m);
      case 'amigos': return this.infoAmigos(s);
      case 'herm': return this.verHerm(s);
      case 'hermCrear': return this.crearHermandad(s, m);
      case 'hermSede': return this.sedeHerm(s, m);   // v512: base de la hermandad
      case 'durRep': return this.durRep(s, m);   // v513: reparar
      case 'hermInvitar': return this.invitarHerm(s, m);
      case 'hermResp': return this.respuestaHerm(s, m);
      case 'hermSalir': return this.salirHerm(s);
      case 'hermExpulsar': return this.expulsarHerm(s, m);
      case 'hermRango': return this.rangoHerm(s, m);
      case 'hermMotd': return this.motdHerm(s, m);
      case 'hermColor': return this.colorHerm(s, m);
      case 'hermAbierta': return this.hermAbierta(s, m);
      case 'hermUnirse': return this.hermUnirse(s, m);
      case 'hermAbiertas': return this.hermAbiertas(s);
      case 'contactoAdd': return this.agregarContacto(s, m);
      case 'contactoQuitar': return this.quitarContacto(s, m);
      case 'inspeccionar': return this.inspeccionar(s, m);
      case 'boveda': return this.elegirBoveda(s, m);
      case 'chicha': return this.reclamarChicha(s, m);
      case 'errc': return this.errorCliente(s, m);
      case 'wallet': return this.ponerWallet(s, m);
      case 'atk3': return this.atacar3d(s, m);
      case 'pw': return this.poder3d(s, m);
      case 'hab3': return this.hab3d(s, m);
      case 'cancelar': return this.cancelarCast(s);
      case 'montar': return this.montar(s);   // mismo lanzamiento de 1,5 s que el 2D
      case 'revivir': return this.revivir3d(s, m);
      // En ORIGINS las misiones se entregan desde cualquier sitio (el mundo es grande).
      case 'mision': return this.mision(s, m, true);
      case 'cofre3': return this.abrirCofre3d(s, m);
      case 'temp3': return this.enviar(s, this.infoTemp(s.c));
      case 'vincInfo': case 'vincCodigo': case 'vincUsar': case 'vincQuitar': case 'vincProbar': return this.vincular(s, m);
      case 'llave': case 'llaveCerrar': return this.llave(s, m);   // llave.js
      case 'avisoTgCod': return this.ofrecerAvisoTg(s, true);   // «Avísame por Telegram» (retencion.js)
      // Telegram: acepto que el bot le escriba (requestWriteAccess); quita un bloqueo viejo por 403. Sin mensaje.
      case 'tgEscribir': if (s.c && String(s.c.uid || '').startsWith('tg:')) this.permisoEscribirTg(s.c.uid, s).catch(() => {}); return;
      case 'tgEscribirNo': if (s.c && String(s.c.uid || '').startsWith('tg:')) this.tarjetaTgNo(s.c.uid).catch(() => {}); return;   // «Ahora no» en la tarjeta de Telegram (retencion.js)
      case 'comprar': return this.comprar(s, m);   // cercaDelMercader() sabe del 3D
      case 'ignorar': return this.ignorar(s, m);
      case 'reportar': return this.reportar(s, m);
      case 'secreto': return this.secretoAvisar(s, m);   // secretos.js
      case 'diario': return this.diario(s, m);   // leyendas.js (v484)
      case 'ap': return this.armaPropia(s, m);   // armapropia.js (v486)
      case 'patio': return this.patio(s, m);   // casa.js (v488): la base a las afueras del pueblo
      case 'gesto': return this.gesto(s, m);   // social.js: tu grupo y los que están a menos de 60 m (espera 1,5 s)
      case 'marca': return this.marca(s, m);   // social.js: 📍 pilar de luz para tu grupo y los cercanos (espera 3 s)
      case 'chat':
        // Moderadores: /jefe invoca al jefe mundial del 3D.
        if (String(m.m || '').trim() === '/jefe' && this.esDios(s)) return this.dios(s, { a: 'mundial3' });
        if (String(m.m || '').trim() === '/asedio' && this.esDueno(s)) { this.iniciarAsedio(Date.now()); return; }
        return this.chat(s, m);
      case 'clase': return this.elegirClase(s, m);
      case 'espec': return this.elegirEspec(s, m);
      case 'talento': return this.subirTalento(s, m);
      case 'talentoReset': return this.reiniciarTalentos(s);
      case 'equipar': return this.equipar(s, m);
      case 'item': return this.item(s, m);
      case 'titulo': return this.ponerTitulo(s, m);
      case 'casoSospecha': return this.marcarSospecha(s, m);
      case 'miNombre': return this.miNombre(s, m);   // dios.js: el invitado elige su nombre (1 vez)
      case 'faccion': return this.elegirFaccion(s, m);
      case 'trato': return this.trato(s, m);   // tratos.js
      case 'suerte': return this.suerte(s, m);   // suerte.js
      case 'infusion': return this.infusion(s);   // armas.js
      case 'maquina': return this.dispararMaquina(s, m);
      case 'abismo': return this.entrarAbismo(s);
      case 'salirAbismo': return this.salirAbismo(s);
      case 'caida': return this.caidaAbismo(s);
      case 'cueva': return this.entrarCueva(s);
      case 'salirCueva':
        if (s.i3 && !s.muerto && Date.now() - (s.cuevaT || 0) >= 3000 && Math.hypot(s.p.x - CUEVA_X0 - CUEVA.salida.x, s.p.z - CUEVA.salida.z) < 6) { s.cuevaT = Date.now(); return this.salirCueva(s); }
        return;
      case 'retar': return this.retarDuelo(s, m);
      case 'retoResp': return this.respuestaDuelo(s, m);
      case 'look': return this.cambiarLook(s, m);
      case 'recolectar': return this.recolectar3d(s, m);
      case 'talar': return this.talar3d(s, m);
      case 'bolsa': return this.recogerBolsa && this.recogerBolsa(s);   // v511: recoger tu bolsa
      case 'pescar': return this.pescar3d(s);
      case 'tirar': return this.tirar(s, m);
      case 'fabricar': return this.fabricar(s, m);   // cercaDeArtesana() sabe del 3D
      case 'vaso': return this.mensajeVaso(s, m);   // vasos.js: comprar y tomar chicha
      case 'invitar': return this.invitar(s, m);
      case 'unirmeRef': return this.unirmeRef(s, m);   // social.js: enlace «Invitar a mi grupo» (#g= / startapp=g_)
      case 'grupoLink': {
        // El dueño armo el enlace: vale 2 h y 6 usos. Por cuenta (no por sesion): en el movil, al irse a
        // WhatsApp a compartir, el socket se corta y vuelve con otra sesion; el enlace debe seguir valiendo.
        if (!this._grupoLinkU) this._grupoLinkU = new Map();
        const ahoraGL = Date.now();
        this._grupoLinkU.set(s.c.uid, { hasta: ahoraGL + 2 * 3600000, n: 0 });
        // Tambien en storage: un despliegue vacia el Map y rompia los enlaces ya pegados en WhatsApp.
        try { this.state.storage.put('glink:' + s.c.uid, { hasta: ahoraGL + 2 * 3600000, n: 0 }); } catch (e) {}
        if (this._grupoLinkU.size > 5000) { for (const [k, v] of this._grupoLinkU) if (!(v.hasta > ahoraGL)) this._grupoLinkU.delete(k); }
        return;
      }
      case 'grupoResp': return this.respuestaGrupo(s, m);
      case 'salirGrupo': return this.salirGrupo(s);
      case 'irGrupo': return this.irConGrupo3d(s, m);   // viajes.js (v414)
      case 'expulsarGrupo': return this.expulsarGrupo(s, m);
      case 'liderGrupo': return this.liderGrupo(s, m);
      case 'banda': return this.bandaGrupo(s, m);
      // Buscar grupo para la Cueva de los Goblins (social.js: en 3D solo acepta id 'cueva').
      case 'buscarGrupo': case 'lfg': return this.buscarGrupo(s, m);
      case 'lfgUnir': return this.unirseLfg(s, m);
      case 'lfgQuitar': return this.quitarLfg(s);
      case 'pedido': return this.pedido(s, m);
      case 'gastos': return this.gastos(s, m);   // gastos.js
      case 'pedidoCancelar': return this.pedidoCancelar(s, m);   // world.js
      case 'pedidoFirma': return this.pedidoFirma(s, m);
      case 'pedidoBuscar': return this.pedidoBuscar(s, m);
      case 'pedidoYapeOk': return this.pedidoYapeOk(s, m);   // world.js (Yape / Plin, revisión manual)
      case 'reclamoPedido': return this.reclamoPedido(s, m);   // world.js
      case 'ev': return this.evCompra(s, m);   // retencion.js
      case 'ranking': return this.enviarRanking(s);
      case 'rankNv': return this.rankNv(s, m);   // ranktodos.js
      case 'tiendaTemp': return this.tiendaTemp(s, m);   // world.js: tienda de la fiesta (puesto de la Abuela)
      case 'contactos': return this.enviarContactos(s);
      case 'quien': return this.quien(s);
      case 'ping':
        if (typeof m.rtt === 'number' && isFinite(m.rtt)) s.rtt = Math.min(2000, Math.max(0, m.rtt | 0));   // señal del cliente (solo se guarda)
        return this.enviar(s, { t: 'pong', ts: m.ts });
      case 'visto': return this.buzonVisto(s, m);   // buzon "Mientras no estabas" (world.js)
      case 'dios':
        // En el 3D no hay viajes de mapa 2D; ir junto a un jugador o traerlo si (v416, dios.js irA3d).
        if (m.a === 'tp') return this.no(s, 'En el mundo 3D usa el mapa para moverte.');
        return this.dios(s, m);
    }
  },

  // ── ESQUIVA ──
  // El boton del cliente avisa aqui: la recarga la cuenta el servidor (con margen de red) para que no sea explotable.
  // La invulnerabilidad solo cubre golpes de monstruo (herir); los pisotones se evitan saliendo del circulo.
  esquivar3d(s) {
    if (s.muerto || s.cast || s.h > 4 || this.aura(s, 'aturdido') || this.aura(s, 'bloque')) return;
    const ahora = Date.now();
    if (ahora - (s.esqUlt || 0) < ESQ_CD_MS - JITTER_MS) return;
    s.esqUlt = ahora; s.esqInv = ahora + ESQ_INV_MS;
    // Perfecta: un aviso rojo de un monstruo que aun no golpeo (atkEn sigue igual), a un paso y en sus ultimos 200 ms.
    const avisos = (s.esqAv || []).filter(e => e.en > ahora - 250);
    const mons = this.iniciar3d().mons;
    const i = avisos.findIndex(e => {
      const o = mons.get(e.id);
      return o && !o.muere && o.atkEn === e.en && o.avisoA === s.id && ahora >= e.en - ESQ_PERFECTA_MS && dist(o, s.p) <= MON_MELEE + (o.jefe ? 1 : 0) + 1.5;
    });
    if (i >= 0) {
      const [e] = avisos.splice(i, 1);   // un premio por golpe
      s.esqInv = Math.max(s.esqInv, e.en + 150);   // el golpe cae en el primer tick tras atkEn: la perfecta siempre lo evita
      const om = mons.get(e.id), muySup = om && !om.jefe && nvMon3(om) - (s.c.nivel || 1) >= SUPERIOR_ESQ;
      if (!muySup) {   // v489: contra uno muy superior solo te salva del golpe
        s.esqCrit = ahora + ESQ_CRIT_MS;
        if (s.st.recMax > 0) s.rec = Math.min(s.st.recMax, (s.rec || 0) + s.st.recMax * 0.15);   // 15 de Ira (sobre 100); en mana, a escala
      }
      this.enviar(s, { t: 'esqp', id: e.id });
    }
    s.esqAv = avisos;
  },

  // ── MOVIMIENTO ──
  // Presupuesto de distancia que se recarga con el tiempo (igual que el 2D):
  // correr, la montura y un margen por latencia.
  mover3d(s, m) {
    if (s.muerto) return;
    const x = num(m.x), z = num(m.z);
    if (x === null || z === null) return;
    // Aturdido u oveja o en Bloque de Hielo: no se mueve (como en el 2D).
    if (this.aura(s, 'aturdido') || this.aura(s, 'bloque')) {
      if (Math.hypot(x - s.p.x, z - s.p.z) > 0.3) this.enviar(s, { t: 'snap3', x: r1(s.p.x), z: r1(s.p.z) });
      return;
    }
    const ahora = Date.now();
    const dt = clamp(ahora - s.movT, 0, 1000);
    s.movT = ahora;
    const libre = s.i3 || enAbismo(s.p.x);
    const nx = libre ? x : clamp(x, -MUNDO.limite, MUNDO.limite), nz = libre ? z : clamp(z, -MUNDO.limite, MUNDO.limite);
    // En la cueva solo se camina por salas y pasillos (si ya estas en roca, se
    // acepta el paso que te saca).
    if (s.i3 && !caminable(nx, nz, 0.2) && caminable(s.p.x, s.p.z, 0.2)) { this.enviar(s, { t: 'snap3', x: r1(s.p.x), z: r1(s.p.z) }); return; }
    // Modo de vuelo VALIDADO (no el que diga el cliente): a = 3 vuela, a = 4 planea.
    const dtS = dt / 1000, ala = alaDe(s.c, enAbismo(s.p.x));
    const aire = !s.i3 && zonaEn(nx, nz) !== 'pueblo';
    const prevA = s.a;
    let a = clamp(m.a | 0, 0, 4);
    if (a === 3 && (!aire || (s.vueloS || 0) >= ala.vuelo + 2)) a = (s.h || 0) > 1.2 && !s.i3 ? 4 : 0;
    if (a === 4 && s.i3) a = 0;
    // Altura simulada: subir como mucho 6,5 m/s, planear siempre baja, a pie no se sube.
    const hq = clamp(num(m.h) || 0, 0, 46), h0 = s.h || 0;
    let h;
    // Solo se sube lo que se volo desde el mensaje anterior (alternar a=4 y a=3
    // daba ~7 m de subida gratis sin gastar las alas).
    if (a === 3) h = clamp(hq, h0 - 7.5 * dtS - 0.5, h0 + (prevA === 3 ? 6.5 * dtS : 0) + 0.5);
    else if (a === 4) { h = Math.min(hq, Math.max(0, h0 - 1.0 * dtS)); if (h <= 0.3) { h = 0; if (!(enAbismo(nx) && !islaEn(nx, nz))) a = 0; } }
    // A pie no se flota: se cae. Sobre el vacio del Abismo ni los 2 m de
    // escalon (con a=0/a=4 alternos se caminaba sobre el vacio sin alas).
    else h = hq <= 2 && h0 <= 2.5 && !(enAbismo(nx) && !s.i3 && !islaEn(nx, nz)) ? hq : Math.min(hq, Math.max(0, h0 - 9 * dtS - 0.5));
    // El margen largo del planeo sobre el vacio solo vale si el planeo empezo en el aire
    // (antes, a=4 desde el suelo daba 45 s para cruzar el vacio sin alas).
    s.planeoAlto = a === 4 && (h > 0.3 || (prevA === 4 && !!s.planeoAlto));
    // El planeo solo acelera si empezo volando o por encima del escalon de 2 m
    // (alternar a=0 h=2 con a=4 daba 1,4x a pie, tambien en el pueblo).
    s.planeoVel = a === 4 && (prevA === 4 ? !!s.planeoVel : prevA === 3 || h0 > 2.5);
    // Energia de las alas: se cuenta con el modo que se mantuvo hasta este mensaje.
    if (prevA === 3 || a === 3) s.vueloS = (s.vueloS || 0) + dtS;
    else if (prevA !== 4 && h0 <= 1.2 && !(enAbismo(nx) && !s.i3 && !islaEn(nx, nz))) s.vueloS = Math.max(0, (s.vueloS || 0) - dtS * 3);
    if ((s.vueloS || 0) > ala.vuelo + 2 && !s.alasAvisadas) { s.alasAvisadas = true; this.enviar(s, { t: 'alasAgotadas' }); }
    if (s.alasAvisadas && (s.vueloS || 0) < ala.vuelo * 0.5) s.alasAvisadas = false;
    const d = Math.hypot(nx - s.p.x, nz - s.p.z);
    if (d > 0.05) s.quietoT = ahora;   // Concentracion (armas.js)
    if (!(s.dios && s.diosModo && s.diosModo.vel)) {
      const modo = a === 3 ? ala.vel + 0.05 : a === 4 && h0 > 0.3 && s.planeoVel ? 1.4 : velMontura(s.montado);   // planear desde el suelo no acelera
      const vel = MUNDO.velocidad * modo * (1 + talento(s.c, 'agilidad')) * (1 + this.bonoMascota(s.c, 'vel')) * this.velArma(s, ahora);   // Zorro Místico (el cliente usa yo.mv)
      const tope = vel + 3;   // ~1 s de margen por huecos de red
      // La esquiva es un PRESTAMO: los +3 m se devuelven de la recarga siguiente (no sirve de speed hack).
      const rec = vel * 1.15 * dt / 1000, pago = Math.min(s.esqDeuda || 0, rec);
      s.esqDeuda = (s.esqDeuda || 0) - pago;
      s.movBud = Math.min(tope, (s.movBud === undefined ? tope : s.movBud) + rec - pago);
      // ESQUIVAR (boton del cliente, 3 m en 180 ms): +3 m de margen a pie, 0,9 s entre esquivas (aguanta dos paquetes juntos por 4G). Aqui solo mueve: la invulnerabilidad va por 'esq3' (esquivar3d).
      if (d > s.movBud + 1 && d <= s.movBud + 4 && a <= 1 && ahora - (s.esqT || 0) > 900) { s.esqT = ahora; s.movBud += 3; s.esqDeuda = (s.esqDeuda || 0) + 3; }
      if (d > s.movBud + 1) { this.enviar(s, { t: 'snap3', x: r1(s.p.x), z: r1(s.p.z) }); return; }
      s.movBud -= d;   // el margen de +1 m es un prestamo unico: puede quedar en -1 y la recarga lo repone
      // Las casas tampoco se atraviesan en el servidor (salvo volando por encima).
      if (!s.i3 && !(a === 3 && h > 3)) for (const c of CASAS) {
        const dx = nx - c.x, dz = nz - c.z;
        if (Math.abs(dx) > 12 || Math.abs(dz) > 12) continue;
        const co = Math.cos(c.r), si = Math.sin(c.r), lx = dx * co - dz * si, lz = dx * si + dz * co;
        if (Math.abs(lx) < c.w / 2 - 0.3 && Math.abs(lz) < c.d / 2 - 0.3) { this.enviar(s, { t: 'snap3', x: r1(s.p.x), z: r1(s.p.z) }); return; }
      }
    }
    // Un lanzamiento se corta si te alejas mas de 0,8 m de donde empezo.
    if (s.cast) {
      const c0 = s.cast.p0 || (s.cast.p0 = { x: s.p.x, z: s.p.z });
      if (Math.hypot(nx - c0.x, nz - c0.z) > 0.8) this.cancelarCast(s, s.cast.h === 'montar' ? '' : 'Te moviste: el lanzamiento se canceló.');
    }
    s.p.x = nx; s.p.z = nz;
    // Corriente de viento (Abismo o mundo abierto, nunca en el pueblo): volando o
    // planeando, recarga las alas. Cada corriente, como mucho cada 20 s. Va DESPUES
    // de validar el paso (presupuesto, casas, snap): solo cuenta donde de verdad estas.
    if ((a === 3 || a === 4) && !s.i3 && (enAbismo(s.p.x) || aire)) {
      const ci = enAbismo(s.p.x) ? corrienteEn(s.p.x, s.p.z) : corrienteEnMundo(s.p.x, s.p.z, MAPAS, MONSTRUOS);
      if (ci >= 0 && Date.now() - ((s.corrT || (s.corrT = {}))[ci] || 0) > CORRIENTE_CD) { s.corrT[ci] = Date.now(); s.vueloS = 0; s.alasAvisadas = false; this.enviar(s, { t: 'corriente', i: ci }); }
    }
    s.ry = num(m.r) || 0;
    s.a = a; s.h = Math.max(0, h);
    if (this.vacio3d(s, ahora)) return;   // el vacio del Abismo lo valida el servidor
    if (!s.i3 && !enAbismo(nx)) s.c.p3 = { x: Math.round(nx * 10) / 10, z: Math.round(nz * 10) / 10 };
    if (this.revisarExploracion) this.revisarExploracion(s, Date.now());   // encargos: hito y vuelo alto
    s.sucioPos = true;   // solo la posicion: se guarda al cerrar o cada 5 min (world.js tick)
  },

  // ── COMBATE ──
  // Ataque automatico al objetivo: cuerpo a cuerpo un golpe por segundo (el
  // mismo daño por segundo que el combo del 2D) y la vara a su ritmo.
  atacar3d(s, m) {
    if (s.muerto || this.aura(s, 'aturdido') || this.aura(s, 'bloque')) return;
    if (this.vacio3d(s, Date.now())) return;
    if (s.cast && habPorId(s.cast.h)) return;   // no se pega mientras se lanza
    // Para combatir hay que estar en el suelo (o casi).
    if (s.h > 4) return this.no(s, 'Aterriza para combatir.');
    if (m.tp) return this.atacarDuelo3d(s, m);
    const W = this.iniciar3d();
    const o = W.mons.get(m.tg | 0);
    if (!o || o.muere || !mismo(o, s)) return;
    const ahora = Date.now();
    if (ahora < (s.atkT || 0) - JITTER_MS) { this.enviar(s, { t: 'atkNo', ms: Math.min(600, Math.round(s.atkT - ahora)) }); return; }
    const arma = armaDe(s.c);
    const vara = !!(CLASES[s.c.clase] && CLASES[s.c.clase].basico === 'vara');
    const rango = vara ? RANGO_VARA : MELEE3D * (arma.alcance || 1) + (o.jefe ? 1.2 : 0.4);
    // Fuera de alcance: el cliente reintenta en 150 ms (no pierde el golpe).
    if (dist(s.p, o) > rango + 0.3) { this.enviar(s, { t: 'atkNo' }); return this.no(s, 'Fuera de alcance.'); }
    // En la cueva no se pega a traves de la roca (como las habilidades).
    if (s.i3 && !vistaCueva(s.p.x, s.p.z, o.x, o.z)) { this.enviar(s, { t: 'atkNo' }); return; }
    const cdMs = vara ? VARA.cdMs * arma.cd : 1000 * arma.cd;
    s.atkT = Math.max(ahora, s.atkT || 0) + cdMs;
    if (s.montado) this.desmontar(s);
    // Combo de 3 golpes (como el cliente): seguidos y al mismo blanco avanza
    // 0-1-2; el 3.º pega fuerte. Media de [0.92, 1, 1.3] ≈ 1.07 (DPS casi igual).
    s.paso3 = (ahora - (s.atkPrev3 || 0) < cdMs + 450 && s.pasoTg3 === o.id) ? ((s.paso3 || 0) + 1) % 3 : 0;
    s.atkPrev3 = ahora; s.pasoTg3 = o.id;
    const multPaso = [0.92, 1, 1.3][s.paso3];
    const exp = !!(o.jefe && o.expuesto > Date.now());   // ¡CONTRA!: el cliente lo muestra (danar3d ya suma el +25 %)
    // pegar3d: critico, forja, fuego, Grito, elixires y el x2 del Sigilo.
    // La vara tambien escala con el arma (antes las dagas doblaban su DPS y la odachi lo bajaba).
    const r = this.pegar3d(s, o, (vara ? VARA.mult : 3.6) * (arma.dano || 1) * multPaso, 1, vara ? null : TIPO_HAB[s.c.arma], true);
    if (!r) return;
    this.trasDisparo(s);
    if (this.golpeDoble(s) && !o.muere) { const r2 = this.pegar3d(s, o, 3.6 * (arma.dano || 1) * multPaso, 1, null, true); if (r2) this.aCerca3d(o, { t: 'at3', p: s.id, tg: o.id, d: r2[1], c: r2[2] === 1 ? 1 : 0 }); }
    const reb = vara ? this.rebote(s, o) : null;
    if (reb) { const r2 = this.pegar3d(s, reb, VARA.mult * (arma.dano || 1) * PASIVAS.trazado.k, 1, null, true); if (r2) this.aCerca3d(reb, { t: 'at3', p: s.id, tg: reb.id, d: r2[1], c: r2[2] === 1 ? 1 : 0, v: 1 }); }
    if (s.paso3 === 2 && s.c.clase === 'picaro' && this.sumarCombo) this.sumarCombo(s, 1);
    const real = r[1], crit = r[2] === 1;
    // Ira al pegar (en CLASSIC +3 por golpe del combo; aqui un golpe por segundo).
    if (real > 0 && CLASES[s.c.clase] && CLASES[s.c.clase].recurso === 'ira') s.rec = Math.min(100, (s.rec || 0) + 9 + (crit ? 4 : 0));
    this.aCerca3d(o, { t: 'at3', p: s.id, tg: o.id, d: real, c: crit ? 1 : 0, v: vara ? 1 : 0, f: s.paso3 === 2 ? 1 : 0, ...(r[3] ? { w: 1 } : {}), ...(exp ? { x: 1 } : {}) });
    const robo = ((SKINS[s.c.skin] || {}).buffs || {}).robo || 0;
    if (robo) s.hp = Math.min(s.st.maxHp, s.hp + real * robo);
  },

  // Duelo: el ataque automatico contra el rival (mismo ritmo que contra
  // monstruos; golpeDuelo escala el daño entre jugadores).
  atacarDuelo3d(s, m) {
    if (this.aura(s, 'aturdido') || this.aura(s, 'bloque') || (s.cast && habPorId(s.cast.h))) return;
    const t = this.rival3d(s, m.tp | 0);
    if (!t) return;
    const ahora = Date.now();
    if (ahora < (s.atkT || 0) - JITTER_MS) { this.enviar(s, { t: 'atkNo', ms: Math.min(600, Math.round(s.atkT - ahora)) }); return; }
    const arma = armaDe(s.c);
    const vara = !!(CLASES[s.c.clase] && CLASES[s.c.clase].basico === 'vara');
    if (dist(s.p, t.p) > (vara ? RANGO_VARA : MELEE3D * (arma.alcance || 1) + 0.6) + 0.3) { this.enviar(s, { t: 'atkNo' }); return this.no(s, 'Fuera de alcance.'); }
    s.atkT = Math.max(ahora, s.atkT || 0) + (vara ? VARA.cdMs * arma.cd : 1000 * arma.cd);
    if (s.montado) this.desmontar(s);
    this.aCerca3d({ x: s.p.x, z: s.p.z, i3: s.i3 }, { t: 'atp3', p: s.id, tg: t.id, v: vara ? 1 : 0 });
    this.trasDisparo(s);
    for (let i = this.golpeDoble(s) ? 2 : 1; i > 0; i--) this.golpeDuelo(s, t, (vara ? VARA.mult : 3.6) * (arma.dano || 1), true);
    if (CLASES[s.c.clase] && CLASES[s.c.clase].recurso === 'ira') s.rec = Math.min(100, (s.rec || 0) + 9);
  },

  danar3d(o, dmg, s, forzar) {
    if (o.muere) return 0;
    const cap = this.auraMon(o, 'caparazon');   // Goblin Escudero
    if (cap) dmg = Math.max(1, Math.round(dmg * (1 - (cap.reduce || 0.9))));
    if (o.vuelve && !o.persiste) return 0;
    if (o.asedio && !forzar && (o.dormido || !s || !this.puedeAsediar(s))) return 0;
    if (o.expuesto && Date.now() < o.expuesto) {
      dmg = Math.round(dmg * 1.25);
      // Castigarlo mientras esta expuesto le baja la Furia (jefes de zona).
      if (o.furia > 0) o.furia--;
    }
    if (o.ex3 && o.ex3.ladron) dmg = Math.min(dmg, Math.ceil(o.max / 12));   // el Duende Ladron aguanta 12+ golpes: un veterano no lo borra de uno
    if (s && s.c && this.comidaX) { const cx = this.comidaX(s.c); if (cx) dmg = Math.round(dmg * (1 + cx)); }   // v507: asado del duende
    if (s && s.dios && s.diosModo && s.diosModo.golpe) dmg = Math.ceil(o.hp);
    dmg = Math.min(dmg, Math.ceil(o.hp));
    o.hp -= dmg;
    o.golpeT = Date.now();
    if (s && !o.iniCombate) o.iniCombate = o.golpeT;   // inicio de la pelea (resumen del jefe)
    if (o.au.oveja) this.quitarAuraMon(o, 'oveja');
    if (s) {
      o.dano.set(s.id, (o.dano.get(s.id) || 0) + dmg);
      if (o.ex3 && o.ex3.ladron && dmg > 0 && this.golpeLadron3d) this.golpeLadron3d(o, s);   // Duende Ladron: cada golpe suelta oro (eventos3d.js)
      const cl = CLASES[s.c.clase];
      o.amen.set(s.id, (o.amen.get(s.id) || 0) + dmg * (cl ? cl.amenaza : 1));
      s.combateT = Date.now();
      if (!o.obj) o.obj = s.id;
    }
    if (o.hp <= 0) this.matar3d(o);
    return dmg;
  },

  matar3d(o) {
    const W = this.iniciar3d();
    o.muere = true; o.hp = 0; o.borrarEn = Date.now() + 1600;
    if (o.tel) { o.tel = null; this.aCerca3d(o, { t: 'zona3f', id: o.id, no: 1 }); }   // muere a medio ataque especial: se borra su forma del suelo
    if (o.asedio) return this.caeAsedio(o);
    if (o.ex3 && o.ex3.ley) { this.premioLeyenda(o, true); this.aClave(K3, { t: 'md3', id: o.id }); return; }   // leyendas.js (v484)
    if (o.ex3 && o.ex3.raro) {
      this.premioRaro3d(o); this.aClave(K3, { t: 'md3', id: o.id });
      // Sus esbirros huyen con el (el tick de eventos los borra con huye:1).
      for (const e of W.mons.values()) if (e.ex3 && e.ex3.esb === o.id && !e.muere) e.expira = Date.now();
      return;
    }
    if (o.mundial3) {
      this.premiosMundial(o, K3);
      this.aClave(K3, { t: 'md3', id: o.id });
      W.mundial.o = null;
      this.aClave(K3, this.estadoMundial3());
      return;
    }
    this.mecMuere(o);
    const base = statsMonstruo(o.k, o.nv);
    if (o.premioX) { base.xp = Math.round(base.xp * o.premioX); base.oro = Math.round(base.oro * (o.oroX || o.premioX)); }
    const total = [...o.dano.values()].reduce((a, b) => a + b, 0) || 1;
    const cobraron = new Set();
    // Resumen personal del jefe: puesto por daño (se ordena una sola vez).
    const puestos = o.jefe ? new Map([...o.dano].sort((a, b) => b[1] - a[1]).map(([id], i) => [id, i + 1])) : null;
    const msJefe = o.jefe ? Date.now() - (o.iniCombate || Date.now()) : 0;
    for (const [sid, d] of o.dano) {
      const s = this.sesiones.get(sid);
      // Quien cae peleando contra un jefe (15 % del daño o mas) tambien cobra: si no, perdia la mision de jefe.
      if (!s || !s.c || !s.m3 || (s.muerto && !(o.jefe && d / total >= 0.15))) continue;
      const parte = d / total;
      // En grupo, quien pega cobra al menos el 70%: siempre mas que el 60% del
      // compañero que solo mira (antes pegar poco daba menos que no pegar).
      const gr = this.grupoDe ? this.grupoDe(s) : null;
      // Solo si el grupo hizo la mayor parte del daño (si no, un golpe a la presa de otro daba el 70%).
      const parteG = gr ? this.sesionesGrupo(gr).reduce((a, x) => a + (o.dano.get(x.id) || 0), 0) / total : 0;
      // El minimo de 1/3 del jefe solo para quien hizo al menos el 10 % (un golpe suelto cobraba un tercio).
      const k = Math.max(o.jefe && parte >= 0.1 ? Math.max(parte, 1 / 3) : parte, parteG >= 0.5 ? 0.7 : 0);
      const mult = (((SKINS[s.c.skin] || {}).buffs || {}).oroMult || 1) * (1 + talento(s.c, 'fortuna'));
      // De noche los monstruos dan un 10% mas de experiencia. La Hora Feliz (+50%) ya la aplica dar() en world.js: no repetirla aqui.
      const xp = Math.max(1, Math.round(base.xp * k * (1 + talento(s.c, 'erudicion')) * (esNoche(Date.now()) ? 1.1 : 1) * (this.zonaBendita3d && this.zonaBendita3d(zonaEn(s.p.x, s.p.z)) ? 1.1 : 1)));
      // Nocturno valido: sigue siendo de noche (al amanecer pierde el premio) y no es una presa
      // mas de 10 niveles por debajo (el logro noct10 / noct50 no se farmea en la zona inicial).
      const noctV = o.noct && esNoche(Date.now()) && (o.nv || 1) >= (s.c.nivel || 1) - 10;
      const oro = Math.max(1, Math.round(base.oro * k * rnd(0.8, 1.2) * mult * (noctV ? 1.25 : 1)));
      if (noctV) s.c.noctN = (s.c.noctN || 0) + 1;   // logros noct10 / noct50
      // dar(): misiones, diarias, bestiario, chicha, pase, botin... lo mismo que el 2D.
      const nG = gr ? Math.max(1, this.sesionesGrupo(gr).filter(x => x.m3 && !x.muerto && o.dano.has(x.id)).length) : 1;
      this.dar(s, xp, oro, o, nG, true);
      cobraron.add(sid);
      if (o.jefe && parte >= 0.1 && this.darPlano) this.darPlano(s, o);   // v510: planos de los jefes
      if (puestos) this.enviar(s, { t: 'resJefe', k: o.k, n: (MONSTRUOS[o.k] || {}).nombre || '', parte: Math.round(parte * 100), puesto: puestos.get(sid) || 0, de: o.dano.size, ms: msJefe });
      // Las islas Nv 20-30 (Ghoul, Samurai) no dan PA a quien les saca mas de 10 niveles: no son granja de PA para los altos.
      const nvE = (MONSTRUOS[o.k] || {}).nivel || 0;
      if (enAbismo(o.x) && parte >= 0.1 && (nvE >= 30 || (s.c.nivel || 1) <= nvE + 10)) this.sumarPA(s, (o.jefe ? 10 : 3) + (s.c.faccion && s.c.faccion === this.duenoNucleo() ? (o.jefe ? 2 : 1) : 0), 'élite');
      if (o.jefe && !o.cueva && this.parteJusta(o, s) >= 0.1) this.darMton(s, 20 * Math.max(0.3, MONSTRUOS[o.k].nivel / 30), 'jefe');
    }
    // Grupo: los compañeros cerca (60 m) cuentan la caza como suya (misiones,
    // diarias, bestiario) y se llevan el 60% de la experiencia. El botin cuenta
    // como en grupo (n=2): sin pegar no sacan mas equipo que los que pegan.
    for (const sid of [...cobraron]) {
      const g = this.grupoDe(this.sesiones.get(sid));
      if (!g) continue;
      for (const x of this.sesionesGrupo(g)) {
        if (cobraron.has(x.id) || !x.m3 || x.muerto || !mismo(x, o) || dist(x.p, o) > 60) continue;
        this.dar(x, Math.max(1, Math.round(base.xp * 0.6 * (1 + talento(x.c, 'erudicion')))), Math.max(1, Math.round(base.oro * 0.5)), o, 2, 'grupo');   // 'grupo': sin chicha ni objeto de evento (no pego)
        cobraron.add(x.id);
      }
    }
    // Caza cooperativa: quien este cerca se lleva el 25% de la experiencia.
    const juntos = [];
    for (const s of this.sesiones3d()) {
      if (cobraron.has(s.id) || s.muerto || !mismo(s, o) || dist(s.p, o) > 40) continue;
      const xp = Math.max(1, Math.round(base.xp * 0.25));
      const subio = this.sumarXp(s, xp);
      s.sucio = true;
      this.enviar(s, { t: 'gana', xp, oro: 0, drops: [], coop: true });
      this.yoLuego(s, subio);
      juntos.push(s);
    }
    // «Jugaste con» y oferta de grupo a quien caza junto (social.js cazaJuntos).
    if (this.cazaJuntos) this.cazaJuntos([...cobraron].map(id => this.sesiones.get(id)).concat(juntos), o);
    const campo = W.campos[o.campo];
    if (campo) { const nvO = o.nv || (MONSTRUOS[o.k] || {}).nivel || 99; campo.vivos.delete(o.id); campo.prox = Date.now() + (o.k === 'jefe_sabueso' ? 60000 + Math.random() * 30000 : o.jefe ? REAPARECE_JEFE_MS : nvO <= 2 ? REAPARECE_NOVATO_MS : nvO <= NV_PRIMERA_HORA ? REAPARECE_PRIMERA_MS / (campo.gente >= 2 ? 2 : 1) : REAPARECE_MS); }
    // Moral de manada: si cae un compañero comun, los cobardes de su campamento
    // (a menos de 8 m) pueden huir 1,8 s. Nunca jefes, cueva, eventos, élites ni en el pueblo.
    if (campo && !o.jefe && !o.cueva && !o.i3 && !o.ex3 && !o.persiste && !o.asedio && zonaEn(o.x, o.z) !== 'pueblo') {
      const ahoraP = Date.now();
      for (const x of W.mons.values()) {
        if (x === o || x.muere || x.hp <= 0 || x.campo !== o.campo || x.jefe || x.cueva || x.i3 || x.ex3 || x.persiste || x.asedio) continue;
        if (!/^(goblin_peasant|goblin_normal|conejo|zarig|rata|murci)/.test(x.k || '') || dist(x, o) >= 8 || (x.panico || 0) > ahoraP || Math.random() >= 0.5) continue;
        x.panico = ahoraP + 1800;
        this.aCerca3d(x, { t: 'mpan', id: x.id });
      }
    }
    // Jefes e invasores los anuncia todo el 3D; el resto solo a quien esta cerca.
    if (o.jefe || (o.ex3 && o.ex3.ev)) this.aClave(K3, { t: 'md3', id: o.id }); else this.aCerca3d(o, { t: 'md3', id: o.id });
    if (o.ex3 && o.ex3.ev) this.muereInvasor3d(o);
    // Esbirro de un élite Sanguinario: al caer, su jefe (si sigue vivo) se cura el 10 % de su vida.
    if (o.ex3 && o.ex3.esb) {
      const el = W.mons.get(o.ex3.esb);
      if (el && !el.muere && el.ex3 && el.ex3.af === 'sanguinario') { el.hp = Math.min(el.max, el.hp + Math.round(el.max * 0.1)); this.aCerca3d(el, { t: 'mcast', id: el.id, ms: 0, cura: 1, sg: 1, hp: Math.ceil(el.hp) }); }
    }
    if (o.cueva && o.jefe) this.premiosCueva(o);
    else if (o.ex3 && o.ex3.cap) { /* el aviso lo da la invasion */ }
    else if (o.jefe) {
      const quien = [...cobraron].map(id => this.sesiones.get(id)?.c?.nombre).filter(Boolean).slice(0, 4).join(', ');
      const avD = { t: 'aviso', m: `${nombreMon(o.k, o.anc)} fue derrotado en ORIGINS${quien ? ' por ' + quien : ''}.` };
      if (jefeNovato(o)) this.aCerca3d(o, avD, 120); else this.a3d(avD);
    }
  },

  // Consumibles: los mismos efectos; el Rayo golpea todo lo que esta cerca.
  poder3d(s, m) {
    // En Bloque de Hielo tampoco (como en el 2D).
    if (s.muerto || this.aura(s, 'aturdido') || this.aura(s, 'bloque')) return;
    if (s.h > 4) return this.no(s, 'Aterriza primero.');
    const def = PODERES[m.i | 0];
    if (!def) return;
    const ahora = Date.now();
    if ((s.c.pw[def.id] || 0) <= 0) return this.enviar(s, { t: 'toast', m: `No te quedan ${def.nombre}s. Cómpralos al Mercader del pueblo.` });
    if (ahora < (s.cdPw[def.id] || 0)) return;
    // En duelo (ya empezado) no hay pociones: las pociones se compran y el duelo no.
    if (def.id === 'pocion' && s.duelo && ahora >= (s.duelo.ini || 0)) return this.no(s, 'En un duelo no se usan pociones: gana el más hábil.');
    s.c.pw[def.id]--;
    s.cdPw[def.id] = ahora + def.cd;
    if (def.id === 'pocion') {
      s.hp = Math.min(s.st.maxHp, s.hp + s.st.maxHp * 0.5);
      if (CLASES[s.c.clase] && CLASES[s.c.clase].recurso === 'mana') s.rec = Math.min(s.st.recMax, s.rec + s.st.recMax * 0.3);
    }
    if (def.id === 'escudo') s.escudo = ahora + 5000;
    if (def.id === 'fuego') s.fuego = ahora + 8000;
    if (def.id === 'rayo') {
      for (const o of this.iniciar3d().mons.values()) {
        if (o.muere || !mismo(o, s) || dist(o, s.p) > 14) continue;
        // En la cueva el Rayo no atraviesa la roca.
        if (s.i3 && !vistaCueva(s.p.x, s.p.z, o.x, o.z)) continue;
        const d = this.danar3d(o, this.mitigar(s, o, Math.round(s.st.atk * (o.jefe ? 2 : 4))), s);
        this.aCerca3d(o, { t: 'at3', p: s.id, tg: o.id, d, c: 0, rayo: 1 });
      }
    }
    s.sucio = true;
    this.aCerca3d({ x: s.p.x, z: s.p.z, i3: s.i3 }, { t: 'pw', p: s.id, i: m.i | 0 });
    this.enviar(s, { t: 'cd', id: def.id, hasta: def.cd });
    this.yoLuego(s);
  },

  // Revivir cerca (mismo castigo que el 2D): hasta Nv 10 en la entrada de la zona
  // donde se cayo; desde Nv 10 en el claro de reaparicion mas cercano (a menos de
  // 250 m); si no hay ninguno, en el pueblo. Los claros nunca estan junto a un campamento.
  puntoRevivir3d(s) {
    const p = revivirEn3d(s.p.x, s.p.z, s.c.nivel, MAPAS, MONSTRUOS);
    return p ? { x: p.x, z: p.z } : spawnPueblo();
  },
  revivir3d(s, m) {
    if (!s.muerto) return;
    // v506: revivir en tu casa (cama de descanso, muro en pie, espera de CAMA_REV entre usos). Si no se puede, avisa y sigue muerto.
    const enCama = !!(m && m.cama);
    if (enCama) { const no = this.camaRev3d ? this.camaRev3d(s) : 'No tienes casa.'; if (no) return this.no(s, no); }
    const estabaCueva = !!s.i3;
    if (s.i3) { const inst = this.cuevas3().get(s.i3); if (inst) inst.dentro.delete(s.id); s.i3 = 0; }
    s.a = 0; s.h = 0; s.vueloS = 0; s.alasAvisadas = false; s.cast = null;
    const c = s.c;
    // Caer ante la otra faccion ya cuesta Puntos del Abismo: ahi no se pierde XP.
    // Tras 3 muertes en 10 min (s.espiral, ver morir) tampoco, y se revive bendecido.
    const espiral = !!s.espiral; s.espiral = false; delete c.espiralP;
    if (espiral) { c.bendT = Date.now() + 30 * 60000; s.muertesT = []; }
    if (c.nivel >= 10 && !s.muertoPvP && !c.muertoPvP && !espiral) c.xp = Math.max(0, c.xp - Math.round(xpParaSubir(c.nivel) * 0.05));
    s.muertoPvP = false; delete c.muertoPvP;
    // En el nivel maximo (sin XP que perder) se paga la reparacion del equipo.
    const rep = Math.min(c.oro, costoReparacion(c.nivel));
    if (rep > 0) { c.oro -= rep; this.enviar(s, { t: 'toast', m: `🔧 Reparaste tu equipo: -${rep.toLocaleString('es', { useGrouping: 'always' })} oro.` }); }
    s.muerto = false;
    s.hp = s.st.maxHp;
    this.recursoInicial(s);
    s.inv = Date.now() + 2000;
    s.pvpProt = Date.now() + PVP_PROTEGE_MS;
    const enAb = !enCama && enAbismo(s.p.x) && c.faccion;
    s.p = enCama ? this.puntoCama3d(s) : enAb ? baseDe(c.faccion) : estabaCueva || enAbismo(s.p.x) || (m && m.pueblo) ? spawnPueblo() : this.puntoRevivir3d(s);   // pueblo: "revivir y comprar pociones"
    if (!enAb) c.p3 = { ...s.p };
    s.movBud = undefined;
    this.enviar(s, { t: 'tp3', x: s.p.x, z: s.p.z, ...(estabaCueva ? { cueva: null } : {}) });
    this.aClave(K3, { t: 'pj3', p: this.info3d(s) }, s);
    if (this.reponerElixires) this.reponerElixires(s);
    if (enCama) { this.enviar(s, this.infoPatio(c, s)); this.enviar(s, { t: 'toast', m: '🛏 Despiertas en tu casa. A salvo tras tu muro.' }); }
    if (espiral) { this.ponerAura(s, 'bendicion', BENDICION_MS); this.enviar(s, { t: 'toast', m: '✨ Bendición del Duende: 3 min recibiendo un 25% menos de daño.' + ((c.nivel || 1) >= 10 ? ' Esta vez no perdiste XP.' : '') }); }
    this.actualizarYo(s);
    this.guardar(s);
  },

  // ── CADA TICK ──
  tick3d(ahora, jugadores) {
    const W = this.iniciar3d();
    if (!jugadores.length) {
      if (W.mons.size) W.mons.clear();
      for (const c of W.campos) c.vivos.clear();   // si no, los campamentos quedan "llenos" de ids fantasma
      if (W.mundial) W.mundial.o = null;            // el jefe mundial ya no existe
      if (W.asedio && W.asedio.activo) this.terminarAsedio(null, true);
      if (W.cuevas) W.cuevas.clear();   // sus monstruos ya no existen
      if (W.inv3 || W.inv3pre) { W.inv3 = null; W.inv3pre = null; W.inv3prox = 0; }   // sin nadie, la invasion (o su aviso) se va
      W.raros = {};
      return;
    }
    const dt = 0.1;
    // Un jugador o monstruo raro no corta el tick de todos: se registra (como mucho
    // una vez cada 30 s por tipo, igual que paso() en world.js) y se sigue.
    const fallo = (n, e) => {
      if (this.estricto) throw e;
      const t = Date.now();
      this.errT = this.errT || {};
      if (t - (this.errT[n] || 0) > 30000) { this.errT[n] = t; console.error('[MMO tick ' + n + ']', e); }
    };
    // Vida y recurso (rapida en el pueblo y tras 4 s sin golpes en el campo).
    for (const s of jugadores) try {
      const seguro = zonaEn(s.p.x, s.p.z) === 'pueblo';
      if (s.cast && habPorId(s.cast.h) && ahora >= s.cast.fin) this.finCast3d(s);
      if (s.yoPend) this.vaciarYo(s, ahora);
      if ((s.a === 3 || s.a === 4) && ahora - (s.movT || 0) > 400) {
        const ala = alaDe(s.c, enAbismo(s.p.x));
        if (s.a === 3) { s.vueloS = (s.vueloS || 0) + dt; if (s.vueloS > ala.vuelo + 2) { s.a = 4; if (!s.alasAvisadas) { s.alasAvisadas = true; this.enviar(s, { t: 'alasAgotadas' }); } } }
        else { s.h = Math.max(0, (s.h || 0) - 2 * dt); if (!s.h && !(enAbismo(s.p.x) && !s.i3 && !islaEn(s.p.x, s.p.z))) s.a = 0; }
      } else if ((!s.a || s.a === 1) && (s.h || 0) > 2 && ahora - (s.movT || 0) > 400) s.h = Math.max(0, s.h - 9 * dt);   // quieto en el aire a pie: cae
      // Quieto en el suelo las alas tambien descansan (el cliente no manda posicion si no se mueve).
      if ((!s.a || s.a === 1) && (s.h || 0) <= 1.2 && ahora - (s.movT || 0) > 400 && s.vueloS && !(enAbismo(s.p.x) && !s.i3 && !islaEn(s.p.x, s.p.z))) s.vueloS = Math.max(0, s.vueloS - dt * 3);
      if (this.vacio3d(s, ahora)) continue;
      this.tickJugador(s, ahora, dt, seguro);
      if (s.muerto || s.hp >= s.st.maxHp) continue;
      const k = (seguro ? 0.12 : (ahora - (s.golpeT || 0) > 4000 ? 0.04 : 0)) * (1 + this.bonoMascota(s.c, 'regen')) + this.regenVaso(s, ahora);   // Hongo Brillante
      const kf = !s.muerto && this.fogata3 && esNoche(ahora) && this.fogata3(s) ? SUPERV.fogataRegen : 0;   // v507: el calor de tu fogata
      if (k || kf) s.hp = Math.min(s.st.maxHp, s.hp + s.st.maxHp * (k + kf) * dt);
    } catch (e) { fallo('3d-jug', e); }
    const vivos = jugadores.filter(s => !s.muerto);
    this.paso('3d-eventos', () => this.tickEventos3d(ahora, jugadores));
    this.paso('3d-asaltos', () => this.tickAsaltos3d(ahora, jugadores));   // v500: asaltos a la base (asaltos.js)
    if (!this.tempT || ahora - this.tempT > 60000) { this.tempT = ahora; this.paso('3d-temporada', () => this.temporadaA()); }   // cierre del mes
    // Campamentos: se pueblan cerca de alguien.
    for (const c of W.campos) {
      let cerca = Infinity, gente = 0;
      for (const s of jugadores) {
        const d = dist(s.p, c);
        if (d < cerca) cerca = d;
        // Solo cuenta quien caza de verdad: un personaje quieto al lado no acelera el claro.
        if (d < GENTE_R && !s.muerto && ahora - Math.max(s.movT || 0, s.atkT || 0) < GENTE_ACTIVO_MS) gente++;
        // Una sola vez por personaje y jefe: si no, otro personaje aparcado cerca con la mision sin cumplir lo dejaba cada 90 s para siempre.
        if (c.jefe && ahora + JEFE_PEDIDO_MS < c.prox && d < ACTIVO && !c.vivos.size) {
          const q = MISIONES[s.c.mis && s.c.mis.i];
          if (q && q.tipo === c.k && s.c.mis.p < q.n && !(c.pedidos && c.pedidos.has(s.c.nombre))) {
            (c.pedidos = c.pedidos || new Set()).add(s.c.nombre);
            c.prox = ahora + JEFE_PEDIDO_MS;
          }
        }
      }
      c.gente = gente;
      if (c.jefe && cerca < SUPREMO.r3 && ahora >= (c.supEn || 0)) { c.supEn = ahora + 2000; this.ajustarSupremo3d(c); }
      const extra = gente >= 2 && !c.jefe && !c.k2 && ((MONSTRUOS[c.k] || {}).nivel || 99) <= NV_PRIMERA_HORA ? Math.min(2, gente >> 1) : 0;
      if (cerca < ACTIVO && c.vivos.size < c.n + (c.k2 ? c.n2 || 1 : 0) + extra && ahora >= c.prox) {
        this.crear3d(c);
        c.prox = ahora + 1500;
      }
    }
    // Primer combate guiado: al novato (mision 1, sin cazas) le sale un goblin cerca (uno por sesion).
    for (const s of vivos) if (!s.gobGuia && !s.i3 && s.c && s.c.mis && s.c.mis.i === 0 && !(s.c.kills > 0) && (s.c.nivel || 1) <= 2) this.paso('3d-guia', () => this.gobGuia3d(W, s));
    this.paso('3d-mundial',() => this.revisarMundial3(ahora, jugadores));
    this.paso('3d-asedio', () => this.revisarAsedio(ahora, jugadores));
    this.paso('3d-cuevas', () => this.tickCuevas(ahora));
    const porI3 = new Map();
    for (const s of vivos) { const k = s.i3 || 0; if (!porI3.has(k)) porI3.set(k, []); porI3.get(k).push(s); }
    // Monstruos.
    for (const o of [...W.mons.values()]) {
      if (o.muere) { if (ahora >= o.borrarEn) W.mons.delete(o.id); continue; }
      // Nadie cerca: se retira (vuelve a aparecer cuando alguien se acerque).
      if (o.puerta) continue;   // la puerta no se mueve ni ataca
      if (!o.obj && !o.persiste && !o.i3 && !vivos.some(s => !s.i3 && dist(s.p, o) < RETIRAR)) {
        W.mons.delete(o.id);
        const c = W.campos[o.campo]; if (c) c.vivos.delete(o.id);
        continue;
      }
      if (o.i3 && !porI3.has(o.i3)) continue;   // cueva sin nadie dentro
      try { this.ia3d(o, porI3.get(o.i3 || 0) || [], ahora); }
      catch (e) {
        fallo('3d-mon', e);
        // Monstruo roto: fuera, para que no falle en cada tick (su campamento repone otro).
        // Los jefes (mundial, asedio, cueva) los gobierna su evento: se quedan.
        // (o.obj es a quien persigue, no marca de evento: no sirve para filtrar.)
        if (!o.persiste && !o.jefe) {
          W.mons.delete(o.id);
          const c = W.campos[o.campo]; if (c) c.vivos.delete(o.id);
        }
      }
    }
    // Fotos del mundo (cada 200 ms).
    if (++W.foto % FOTO_CADA === 0) this.paso('3d-fotos', () => this.fotos3d(W, jugadores, ahora));
  },

  nvSupremo3d(c) { return nivelSupremo(c.k, this.sesiones3d().filter(s => !s.muerto && !s.i3 && dist(s.p, c) < SUPREMO.r3).map(s => s.c.nivel | 0)); },
  // Cambia el jefe de normal a supremo, o al revés, solo si nadie lo ha tocado.
  ajustarSupremo3d(c) {
    if (!c.jefe || !SUPREMO.jefes.includes(c.k) || !c.vivos.size) return;
    const W = this.iniciar3d(), o = W.mons.get([...c.vivos][0]);
    if (!o || !o.jefe || o.muere || o.obj || o.hp < o.max || o.amen.size || o.dano.size) return;
    if (!this.sesiones3d().some(s => !s.muerto && !s.i3 && dist(s.p, c) < SUPREMO.r3)) return;
    const nv = this.nvSupremo3d(c);
    if (nv ? o.anc && o.nv <= nv && nv - o.nv <= 2 : !o.anc) return;
    W.mons.delete(o.id); c.vivos.delete(o.id); this.crear3d(c, true);
  },

  crear3d(c, callado) {
    const W = this.iniciar3d();
    // Campamento mixto: primero los de cuerpo a cuerpo; con ellos completos sale
    // el tirador (k2), 4 m detras del claro mirando desde el pueblo. Al morir,
    // su hueco se repone igual: lo que falte de cada tipo.
    let tipo = c.k, cx = c.x, cz = c.z;
    if (c.k2 && MONSTRUOS[c.k2]) {
      let base = 0;
      for (const id of c.vivos) { const m = W.mons.get(id); if (m && m.k === c.k) base++; }
      if (base >= c.n) {
        tipo = c.k2;
        const dc = Math.hypot(c.x, c.z) || 1;
        cx = c.x + c.x / dc * 4; cz = c.z + c.z / dc * 4;
      }
    }
    const def = MONSTRUOS[tipo];
    const st = statsMonstruo(tipo, def.nivel);
    const ang = Math.random() * Math.PI * 2, r = c.jefe ? 0 : tipo !== c.k ? rnd(0, 1) : rnd(1, 5);
    const o = {
      id: W.sig++, k: tipo, nv: def.nivel, campo: c.id, mapa: c.zona, jefe: !!c.jefe || !!def.jefe, dispara: !!def.dispara,
      x: cx + Math.cos(ang) * r, z: cz + Math.sin(ang) * r, hx: cx, hz: cz, ry: 0,
      hp: st.hp, max: st.hp, atk: st.atk, vel: st.vel, y: 0, h: 0,
      dano: new Map(), amen: new Map(), au: {}, cl: K3, obj: 0, atkEn: 0, golpeT: 0, st: 0, paseo: 0, destino: null,
    };
    if (!o.jefe) {
      const dz = durezaPresa3d(def.nivel);
      o.hp = o.max = Math.round(st.hp * dz.vida); o.atk = Math.round(st.atk * dz.dano); o.suelo = dz.suelo; o.premioX = dz.premio;
    }
    // v514: ANCESTRAL. En las zonas altas, con un duende de más de NIVEL_FIN cerca, nace a su nivel (hasta NIVEL_MAX).
    if (!o.jefe && ANCESTRAL.zonas.includes(c.zona) && Math.random() < ANCESTRAL.prob) {
      let alto = 0;
      for (const s of this.sesiones3d()) if (!s.muerto && !s.i3 && (s.c.nivel | 0) > alto && Math.hypot(s.p.x - cx, s.p.z - cz) < ANCESTRAL.radio) alto = s.c.nivel | 0;
      if (alto > NIVEL_FIN) {
        const nv = Math.max(NIVEL_FIN + 1, Math.min(NIVEL_MAX, alto + Math.round(rnd(-2, 2)))), s2 = statsMonstruo(tipo, nv), d2 = durezaPresa3d(nv);
        o.nv = nv; o.hp = o.max = Math.round(s2.hp * d2.vida * ANCESTRAL.vida); o.atk = Math.round(s2.atk * d2.dano); o.suelo = d2.suelo; o.premioX = d2.premio * ANCESTRAL.premio; o.anc = 1;
      }
    }
    // v568: JEFE SUPREMO si todos los que están cerca son de Nv 70 o más (SUPREMO en data.js).
    if (o.jefe) {
      const nv = this.nvSupremo3d(c);
      if (nv) { const s2 = statsMonstruo(tipo, nv); o.nv = nv; o.hp = o.max = Math.round(s2.hp * SUPREMO.vida3); o.atk = s2.atk; o.premioX = SUPREMO.xp; o.oroX = SUPREMO.oro; o.anc = 1; }
    }
    // Monstruo nocturno: de noche, 1 de cada 10 comunes del mundo abierto sale morado (+25 % de oro).
    o.noct = !o.anc && !o.jefe && !o.i3 && !o.ex3 && !enCueva(o.x) && !enAbismo(o.x) && esNoche(Date.now()) && Math.random() < 0.1 ? 1 : 0;
    const fi = !o.noct && !o.jefe && !o.i3 && !enCueva(o.x) && !enAbismo(o.x) && this.fiestaEnemigo();   // enemigo de fiesta (calendario.js)
    if (fi) { o.fi = fi.id; o.hp = o.max = Math.round(o.max * 1.4); }
    W.mons.set(o.id, o);
    c.vivos.add(o.id);
    if (o.jefe && !callado) { const avA = { t: 'aviso', m: `${nombreMon(tipo, o.anc)} ha aparecido en ORIGINS (${MAPAS[c.zona].nombre}).` }; if (jefeNovato(o)) this.aCerca3d(o, avA, 120); else this.a3d(avA); }
    return o;
  },

  // Punto de aparicion del novato: dentro del pueblo (radio - 10) en direccion al campamento goblin mas cercano al centro
  spawnNovato3d(W) {
    try {
      const P0 = MUNDO.pueblo;
      let cp = null, cd = Infinity;
      for (const c of (W && W.campos) || []) if (c.k === 'goblin_normal') { const d = Math.hypot(c.x - P0.x, c.z - P0.z); if (d < cd) { cd = d; cp = c; } }
      if (!cp || !(cd > 0)) return spawnPueblo();
      const r = Math.max(4, P0.radio - 10), x = r1(P0.x + (cp.x - P0.x) / cd * r), z = r1(P0.z + (cp.z - P0.z) / cd * r);
      return zonaEn(x, z) === 'pueblo' ? { x, z } : spawnPueblo();
    } catch { return spawnPueblo(); }
  },

  // Goblin guia del novato: justo fuera del pueblo, camino a su campamento (a ~19 m si aparecio
  // con spawnNovato3d), o 12 m delante si ya salio. Sin campamento (campo -1): se retira solo si nadie queda cerca.
  // El cliente (pintarMisiones) apunta la luz amarilla al goblin vivo mas cercano durante el tutorial.
  gobGuia3d(W, s) {
    s.gobGuia = true;
    if (!s.p || enCueva(s.p.x) || enAbismo(s.p.x)) return;
    let cp = null, cd = Infinity;
    for (const c of W.campos) if (c.k === 'goblin_normal') { const d = dist(s.p, c); if (d < cd) { cd = d; cp = c; } }
    if (!cp || cd < 30) return;   // ya esta junto a su campamento: no hace falta
    const P0 = MUNDO.pueblo, dentro = Math.hypot(s.p.x - P0.x, s.p.z - P0.z) < P0.radio;
    const ox = dentro ? P0.x : s.p.x, oz = dentro ? P0.z : s.p.z, L = Math.hypot(cp.x - ox, cp.z - oz) || 1;
    const r = dentro ? P0.radio + 9 : Math.min(12, L - 5);   // +9: al pasear (±7) no entra al pueblo
    const x = r1(ox + (cp.x - ox) / L * r), z = r1(oz + (cp.z - oz) / L * r);
    if (zonaEn(x, z) === 'pueblo') return;
    const def = MONSTRUOS.goblin_normal, st = statsMonstruo('goblin_normal', def.nivel);
    const o = { id: W.sig++, k: 'goblin_normal', nv: def.nivel, campo: -1, mapa: cp.zona, jefe: false, dispara: !!def.dispara, x, z, hx: x, hz: z, ry: 0,
      hp: st.hp, max: st.hp, atk: st.atk, vel: st.vel, y: 0, h: 0,
      dano: new Map(), amen: new Map(), au: {}, cl: K3, obj: 0, atkEn: 0, golpeT: 0, st: 0, paseo: 0, destino: null };
    W.mons.set(o.id, o);
  },

  // Inteligencia: pasea por su campamento; si le pegan (o es un jefe y te
  // acercas) persigue y ataca; si se aleja demasiado de casa, vuelve y se cura.
  // ── APARIENCIA ──
  // Cara, cuerpo, altura y pelo: gratis, validado con limpiarLook.
  cambiarLook(s, m) {
    const ahora = Date.now();
    if (ahora - (s.lookT || 0) < 1500) return;
    s.lookT = ahora;
    // Si no cambia nada no se difunde; el guardado lo hace el autoguardado (sucio)
    const nl = limpiarLook(m.look);
    if (JSON.stringify(nl) === JSON.stringify(s.c.look)) return;
    s.c.look = nl;
    s.sucio = true;
    this.aClave(K3, { t: 'pa', ...this.infoApariencia(s) });
    this.actualizarYo(s);
  },

  // ── EL ABISMO DE ETER (facciones) ──
  // A quien puede pegar s en el 3D: su rival de duelo o, en el Abismo, un
  // jugador de la otra faccion (fuera de los bastiones, que son santuario).
  rival3d(s, id) {
    const d = this.rivalDuelo(s);
    if (d && d.id === id) { if (d.m3) this.cruceP(s, d); return d.m3 ? d : null; }
    const t = this.sesiones.get(id);
    const r = t && t.c && t.m3 && !t.muerto && !s.muerto && !s.i3 && !t.i3 && this.enemigoFaccion(s, t) ? t : null;
    if (r) this.cruceP(s, r);
    return r;
  },
  // Quien cruzo golpes con quien hace poco: fotos3d los manda siempre, aunque haya tope de vecinos.
  cruceP(a, b) {
    const ahora = Date.now();
    (a.cruceP || (a.cruceP = new Map())).set(b.id, ahora);
    (b.cruceP || (b.cruceP = new Map())).set(a.id, ahora);
  },
  // PvP de facciones (2D y 3D, 2-dic-2026): Luz contra Sombra en el Abismo y en las zonas abiertas. Nunca en
  // el pueblo, la cueva, mazmorras, Torre ni Coliseo; ni con quien esta en un duelo, en tu grupo o protegido
  // (recien revivido o recien llegado). Los de la misma faccion y los que no tienen, solo con duelo aceptado.
  zonaPvp(s) {
    if (!s.m3) { const mp = MAPAS[s.c.mapa]; return !!(mp && mp.zona && !mp.instancia && !mp.coliseo && !mp.torre && !String(s.k).includes('#')); }
    if (s.i3 || !s.p || enCueva(s.p.x)) return false;
    return enAbismo(s.p.x) ? !santuario(s.p.x, s.p.z) : zonaEn(s.p.x, s.p.z) !== 'pueblo';
  },
  enemigoFaccion(s, t) {
    if (!s.c.faccion || !t.c.faccion || s.c.faccion === t.c.faccion || s === t || !!s.m3 !== !!t.m3) return false;
    if (s.m3 ? enAbismo(s.p.x) !== enAbismo(t.p.x) : s.k !== t.k) return false;
    if (s.duelo || t.duelo || (s.gid && s.gid === t.gid) || Date.now() < (t.pvpProt || 0)) return false;
    return this.zonaPvp(s) && this.zonaPvp(t);
  },
  aAbismo(obj) { for (const x of this.sesiones3d()) if (enAbismo(x.p.x)) this.enviar(x, obj); },
  // Puntos del Abismo: suben el rango (aviso a todos al ascender).
  sumarPA(s, n, por) {
    if (!s || !s.c || !n) return;
    const r0 = rangoDe(s.c.pa);
    // Equilibrio de facciones (temporada.js): la faccion con menos miembros o en inferioridad gana mas.
    const mx = n > 0 ? this.multPA(s) : { x: 1 };
    if (mx.x > 1) n = Math.round(n * mx.x);
    s.c.pa = Math.max(0, (s.c.pa || 0) + n);
    s.sucio = true;
    if (n > 0) { this.anotarTemp(s, n); this.enviar(s, { t: 'toast', m: `🌌 +${n} Puntos del Abismo${por ? ' (' + por + ')' : ''}${mx.por ? ` · ×${String(mx.x).replace('.', ',')} ${mx.por}` : ''}` }); }
    const r1 = rangoDe(s.c.pa);
    if (r1.i !== r0.i) {
      if (r1.i > r0.i) this.a3d({ t: 'aviso', m: `🎖 ${s.c.nombre} asciende a ${r1.n} del Abismo.` });
      this.aClave(K3, { t: 'pa', ...this.infoApariencia(s) });
    }
    this.yoLuego(s);
  },
  // k abatio a v en el Abismo.
  muertePvP(k, v) {
    if (!k || !k.c || !v || !v.c || !k.c.faccion || !v.c.faccion) return;
    const abierto = !k.m3 || !enAbismo(k.p.x);
    if (abierto) {   // mundo abierto: se avisa a los de la zona y puntua un tercio, con el mismo tope por pareja
      const av = { t: 'aviso', m: `⚔️ ${k.c.nombre} (${FACCIONES[k.c.faccion].nombre}) abatió a ${v.c.nombre} (${FACCIONES[v.c.faccion].nombre}).` };
      if (k.m3) this.aCerca3d({ x: k.p.x, z: k.p.z, i3: 0 }, av, 120); else this.aClave(k.k, av);
    } else
    this.aAbismo({ t: 'aviso', m: `⚔️ ${k.c.nombre} (${FACCIONES[k.c.faccion].nombre}) abatió a ${v.c.nombre} (${FACCIONES[v.c.faccion].nombre}).` });
    this.enviar(k, { t: 'pvpBaja', n: v.c.nombre });
    // Invitados y cuentas de prueba no puntuan; tampoco la misma victima mas de 4 veces al dia.
    if (k.c.uid.startsWith('inv:') || v.c.uid.startsWith('inv:')) return;
    const hoy = hoyUTC(), par = k.c.uid + '>' + v.c.uid;
    if (!this.pvpPares || this.pvpPares.d !== hoy) this.pvpPares = { d: hoy, l: {} };
    const n = this.pvpPares.l[par] = (this.pvpPares.l[par] || 0) + 1;
    if (n > PVP_PAR_DIA) return this.enviar(k, { t: 'toast', m: 'Hoy ya no ganas Puntos del Abismo por ese jugador.' });
    // Vale mas cuanto mas rango y nivel tiene la victima.
    const rv = rangoDe(v.c.pa).i;
    let pts = 10 + rv * 5;
    if (v.c.nivel < k.c.nivel - 8) pts = Math.ceil(pts * 0.3);
    if (abierto) { k.c.bajasPvP = (k.c.bajasPvP || 0) + 1; return this.sumarPA(k, Math.max(1, Math.round(pts / 3)), 'baja'); }
    // Se reparte con el grupo cercano de la misma faccion.
    const g = this.grupoDe ? this.grupoDe(k) : null;
    const quien = (g ? this.sesionesGrupo(g) : [k]).filter(x => x.c && x.m3 && x.c.faccion === k.c.faccion && enAbismo(x.p.x) && dist(x.p, k.p) < 45);
    if (!quien.includes(k)) quien.push(k);
    const parte = Math.max(2, Math.ceil(pts * (quien.length > 1 ? 1.2 : 1) / quien.length));
    for (const x of quien) { x.c.bajasPvP = (x.c.bajasPvP || 0) + (x === k ? 1 : 0); this.sumarPA(x, parte, x === k ? 'baja' : 'asistencia'); }
    // Novato del Abismo (rango bajo o menos de 10 bajas): no pierde Puntos; el veterano sí arriesga.
    if (rv <= 1 || (v.c.bajasPvP || 0) < 10) return this.enviar(v, { t: 'toast', m: '🛡 Novato del Abismo: no pierdes Puntos' });
    const pierde = Math.min(v.c.pa || 0, Math.ceil(pts / 2));
    if (pierde) { this.sumarPA(v, -pierde); this.enviar(v, { t: 'toast', m: `🌌 −${pierde} Puntos del Abismo` }); }
  },

  elegirFaccion(s, m) {
    const c = s.c;
    if (c.faccion) return this.no(s, `Ya perteneces a la ${FACCIONES[c.faccion].nombre}.`);
    if (!Object.hasOwn(FACCIONES, m.f)) return;
    if (c.nivel < FACCION_NV) return this.no(s, `Podrás elegir facción a nivel ${FACCION_NV}.`);
    c.faccion = m.f;
    s.sucio = true;
    s.pvpProt = Date.now() + PVP_PROTEGE_MS;
    this.unirseFaccion(s, m.f);
    this.aClave(s.k, { t: 'pa', ...this.infoApariencia(s) });
    this.a3d({ t: 'aviso', m: `⚔️ ${c.nombre} se une a los ${FACCIONES[m.f].titulo}.` });
    this.enviar(s, this.infoTemp(c));
    this.actualizarYo(s);
    this.guardar(s);
  },
  entrarAbismo(s) {
    const c = s.c;
    if (s.muerto || s.i3 || enAbismo(s.p.x)) return;
    if (Math.hypot(s.p.x - PORTAL_PUEBLO.x, s.p.z - PORTAL_PUEBLO.z) > 9) return this.no(s, 'Ve al portal del pueblo.');
    if (c.nivel < ABISMO.nvMin) return this.no(s, `El Abismo se abre a nivel ${ABISMO.nvMin}.`);
    if (!c.faccion) return this.no(s, 'Antes elige tu facción en el portal.');
    if (Date.now() - (s.combateT || 0) < 5000) return this.no(s, 'No puedes cruzar en pleno combate.');
    this.desmontar(s);
    s.p = baseDe(c.faccion); s.h = 0; s.a = 0; s.movBud = undefined; s.cast = null;
    this.enviar(s, { t: 'tp3', x: r1(s.p.x), z: r1(s.p.z), abismo: 1 });
    this.enviar(s, { t: 'toast', m: `🌌 ${ABISMO.nombre}: entre las islas solo se pasa volando. ¡Cuidado con el vacío! Las islas pequeñas junto a tu bastión son para Nv 20-30.` });
    this.aClave(K3, { t: 'pj3', p: this.info3d(s) }, s);
  },
  salirAbismo(s) {
    if (s.muerto || !enAbismo(s.p.x) || !s.c.faccion) return;
    const pb = portalBase(s.c.faccion);
    if (Math.hypot(s.p.x - pb.x, s.p.z - pb.z) > 7) return this.no(s, 'Vuelve al portal de tu bastión.');
    s.p = { x: PORTAL_PUEBLO.x + 3, z: PORTAL_PUEBLO.z + 3 }; s.h = 0; s.a = 0; s.movBud = undefined;
    s.c.p3 = { x: r1(s.p.x), z: r1(s.p.z) };
    this.enviar(s, { t: 'tp3', x: r1(s.p.x), z: r1(s.p.z), abismo: 0 });
    this.aClave(K3, { t: 'pj3', p: this.info3d(s) }, s);
  },
  // El cliente avisa de que cayo al vacio: si de verdad no hay isla debajo y no vuela, muere.
  // El vacio del Abismo lo valida el servidor: fuera de una isla y sin volar (a=3)
  // ni planear (a=4) se cae. El margen de 3 s es lo que tarda en caer un cliente
  // legitimo y le da tiempo a abrir las alas o planear tras salir del borde.
  vacio3d(s, ahora) {
    if (s.muerto || s.i3 || !enAbismo(s.p.x) || islaEn(s.p.x, s.p.z) || s.a === 3 || (s.a === 4 && s.h > 0.3) || (s.dios && s.diosModo && s.diosModo.vel)) { s.vacioT = 0; return false; }
    if (!s.vacioT) { s.vacioT = ahora; return false; }
    if (ahora - s.vacioT < (s.a === 4 && s.planeoAlto ? 45000 : 3000)) return false;   // planeando (a=4) sobre el vacio: lo que tarda en bajar el cliente
    s.vacioT = 0; this.caidaAbismo(s); return true;
  },
  caidaAbismo(s) {
    // Planeando con altura (a=4, h>0,3) tampoco se cae: lo mismo que perdona vacio3d.
    if (s.muerto || !enAbismo(s.p.x) || islaEn(s.p.x, s.p.z) || s.a === 3 || (s.a === 4 && s.h > 0.3)) return;
    s.hp = 0; this.morir(s); this.actualizarYo(s);   // el vacio no perdona (ni escudos ni hielo)
    this.a3d({ t: 'aviso', m: `🌌 ${s.c.nombre} cayó al vacío del Abismo.` });
  },

  // ── ASEDIO DE LA FORTALEZA DEL NUCLEO ──
  duenoNucleo() { return (this.nucleo && this.nucleo.dueno) || null; },
  // Atacante: tiene faccion, no es la dueña y esta en el Abismo.
  puedeAsediar(s) { return !!(s && s.c && s.c.faccion && s.c.faccion !== this.duenoNucleo() && enAbismo(s.p.x)); },
  estadoAsedio() {
    const A = this.iniciar3d().asedio;
    const activo = !!(A && A.activo), ahora = Date.now();
    return { t: 'asedio', activo, ini: activo ? A.ini : proximoAsedio(ahora), fin: activo ? A.fin : 0, dueno: this.duenoNucleo(),
      puerta: activo && A.puerta && !A.puerta.muere ? A.puerta.id : 0, guardian: activo && A.guardian && !A.guardian.muere ? A.guardian.id : 0,
      dormido: !!(activo && A.guardian && A.guardian.dormido) };
  },
  revisarAsedio(ahora, jugadores) {
    const W = this.iniciar3d();
    const A = W.asedio || (W.asedio = { ini: 0, avisado: 0, activo: false, puerta: null, guardian: null, hpT: 0, cd: {}, tiros: [] });
    const ini = proximoAsedio(ahora), dentro = ahora >= ini && ahora < ini + ASEDIO.dura;
    if (!A.activo) {
      if (!dentro && ini - ahora <= ASEDIO.aviso && ini - ahora > 5000 && A.avisado !== ini) {
        A.avisado = ini;
        this.a3d({ t: 'aviso', m: `⚔️ El asedio de la Fortaleza del Núcleo (Abismo de Éter) empieza en 2 minutos.` });
      }
      // (asedioAuto = false: el arnes de pruebas lo lanza a mano)
      if (dentro && A.ini !== ini && jugadores.length && this.asedioAuto !== false) this.iniciarAsedio(ini);
      return;
    }
    // Disparos de las maquinas que llegan a la puerta.
    if (A.tiros.length) A.tiros = A.tiros.filter(t => {
      if (ahora < t.en) return true;
      const o = A.puerta;
      if (o && !o.muere) {
        const s = this.sesiones.get(t.sid), quien = s && s.c && s.m3 ? s : null;
        const d = this.danar3d(o, t.dmg, quien, true);
        // Se apunta aparte: para el premio el daño de maquina cuenta al 25 %
        if (quien && d && A.maq) A.maq.set(quien.id, (A.maq.get(quien.id) || 0) + d);
        this.aCerca3d(o, { t: 'at3', p: quien ? quien.id : 0, tg: o.id, d, c: 1, maq: 1 }, 260);
      }
      return false;
    });
    if (!A.activo) return;   // la puerta pudo caer con el disparo y acabar todo
    if (ahora >= A.fin) return this.terminarAsedio(null);
    // Vida de puerta y guardian para todos los del Abismo (cada 2 s).
    if (ahora - A.hpT > 2000) {
      A.hpT = ahora;
      const pc = o => o && !o.muere ? Math.round(o.hp / o.max * 1000) / 10 : 0;
      this.aAbismo({ t: 'asedioHp', p: pc(A.puerta), g: pc(A.guardian), d: A.guardian && A.guardian.dormido ? 1 : 0 });
    }
    // El Guardian despierto: onda avisada en el suelo y, al 50 %, refuerzos.
    const g = A.guardian;
    if (!g || g.muere || g.dormido) return;
    if (g.onda && ahora >= g.onda.en) {
      for (const s of jugadores) {
        if (s.muerto || s.h > 4 || Math.hypot(s.p.x - g.onda.x, s.p.z - g.onda.z) > ONDA_R) continue;
        this.herir(s, 1, { zona: true, pct: g.enfurecido ? 0.45 : 0.3, id: g.id });
      }
      this.aCerca3d(g, { t: 'zona3f', id: g.id }, 200);
      g.onda = null;
    }
    if (!g.onda && ahora >= g.ondaProx && g.obj) {
      const s = this.sesiones.get(g.obj);
      if (s && s.m3) {
        g.onda = { x: s.p.x, z: s.p.z, en: ahora + ONDA_AVISO };
        g.ondaProx = ahora + ONDA_CADA * (g.enfurecido ? 0.65 : 1);
        this.aCerca3d(g, { t: 'zona3', id: g.id, x: r1(s.p.x), z: r1(s.p.z), r: ONDA_R, ms: ONDA_AVISO }, 200);
      }
    }
    if (!g.llamo && g.hp < g.max * 0.5) {
      g.llamo = true;
      for (let k = 0; k < 3; k++) {
        const a = k / 3 * Math.PI * 2, def = MONSTRUOS.guardia_real, st = statsMonstruo('guardia_real', def.nivel);
        const x = g.hx + Math.cos(a) * 6, z = g.hz + Math.sin(a) * 6;
        const o = { id: W.sig++, k: 'guardia_real', nv: def.nivel, campo: -1, jefe: false, x, z, hx: x, hz: z, ry: 0, hp: st.hp * 2, max: st.hp * 2, atk: st.atk, vel: st.vel, y: 0, h: 0,
          dano: new Map(), amen: new Map(), au: {}, cl: K3, obj: g.obj, atkEn: 0, golpeT: 0, st: 0, paseo: 0, destino: null };
        W.mons.set(o.id, o);
      }
      this.aAbismo({ t: 'aviso', m: '🛡 ¡El Guardián del Núcleo llama a su guardia real!' });
    }
    if (!g.enfurecido && g.hp < g.max * 0.3) {
      g.enfurecido = true;
      this.aAbismo({ t: 'aviso', m: '¡El Guardián del Núcleo se enfurece! Sus ondas llegan más rápido.' });
    }
  },
  iniciarAsedio(ini) {
    const W = this.iniciar3d();
    const A = W.asedio || (W.asedio = { ini: 0, avisado: 0, activo: false, puerta: null, guardian: null, hpT: 0, cd: {}, tiros: [] });
    if (A.activo) return;
    const n = Math.max(1, this.sesiones3d().filter(s => enAbismo(s.p.x)).length);
    const nuevo = (k, x, z, hp, extra) => {
      const def = MONSTRUOS[k], st = statsMonstruo(k, def.nivel);
      const o = { id: W.sig++, k, nv: def.nivel, campo: -1, jefe: true, asedio: true, persiste: true, dispara: false,
        x, z, hx: x, hz: z, ry: 0, hp, max: hp, atk: st.atk, vel: st.vel, y: 0, h: 0,
        dano: new Map(), amen: new Map(), au: {}, cl: K3, obj: 0, atkEn: 0, golpeT: 0, st: 0, paseo: 0, destino: null, ...extra };
      W.mons.set(o.id, o);
      return o;
    };
    A.ini = ini; A.fin = ini + ASEDIO.dura; A.activo = true; A.cd = {}; A.tiros = []; A.maq = new Map(); A.hpT = 0;
    A.puerta = nuevo('puerta_nucleo', PUERTA_NUCLEO.x, PUERTA_NUCLEO.z, 40000 + 8000 * n, { puerta: true });
    A.guardian = nuevo('guardian_nucleo', CENTRO_NUCLEO.x - 8, CENTRO_NUCLEO.z, 30000 + 10000 * n, { guardian: true, dormido: true, onda: null, ondaProx: 0, enfurecido: false, llamo: false });
    const d = this.duenoNucleo();
    this.a3d({ t: 'aviso', m: `⚔️ ¡Empieza el asedio de la Fortaleza del Núcleo! ${d ? 'Los ' + FACCIONES[d].titulo + ' la defienden' : 'Nadie la tiene todavía'}: rompe la puerta y vence al Guardián (20 minutos).` });
    this.aClave(K3, this.estadoAsedio());
  },
  // La puerta o el guardian han caido.
  caeAsedio(o) {
    const A = this.iniciar3d().asedio;
    this.aClave(K3, { t: 'md3', id: o.id });
    if (!A || !A.activo) return;
    if (o.puerta) {
      const g = A.guardian;
      if (g && !g.muere) { g.dormido = false; g.ondaProx = Date.now() + 6000; }
      this.a3d({ t: 'aviso', m: '🏰 ¡La Puerta del Núcleo ha caído! El Guardián del Núcleo despierta.' });
      this.aClave(K3, this.estadoAsedio());
      return;
    }
    // Guardian: se queda la fortaleza la faccion que mas daño le hizo.
    const porF = {};
    for (const [sid, d] of o.dano) { const s = this.sesiones.get(sid); const f = s && s.c && s.c.faccion; if (f) porF[f] = (porF[f] || 0) + d; }
    const ganador = Object.keys(porF).sort((a, b) => porF[b] - porF[a])[0] || null;
    this.terminarAsedio(ganador);
  },
  terminarAsedio(ganador, silencioso) {
    const W = this.iniciar3d(), A = W.asedio;
    if (!A || !A.activo) return;
    A.activo = false;
    const p = A.puerta, g = A.guardian, total = (p ? p.max : 0) + (g ? g.max : 0);
    for (const o of [p, g]) if (o) {
      if (o.onda) { this.aCerca3d(o, { t: 'zona3f', id: o.id }, 200); o.onda = null; }
      if (!o.muere) { W.mons.delete(o.id); this.aClave(K3, { t: 'md3', id: o.id, huye: 1 }); }
    }
    A.tiros = [];
    const antes = this.duenoNucleo();
    if (!silencioso) {
      if (ganador) {
        this.nucleo = { dueno: ganador, desde: Date.now() };
        this.anotarAsedioTemp(ganador);
        if (this.state && this.state.storage) this.state.storage.put('nucleo', this.nucleo).catch(() => {});
        this.a3d({ t: 'aviso', m: `🏰 Los ${FACCIONES[ganador].titulo} ${antes === ganador ? 'defienden' : 'conquistan'} la Fortaleza del Núcleo.` });
      } else this.a3d({ t: 'aviso', m: antes ? `🏰 La Fortaleza del Núcleo resiste: sigue en manos de los ${FACCIONES[antes].titulo}.` : '🏰 Se acabó el tiempo: la Fortaleza del Núcleo sigue sin dueño.' });
      // Premios: quien aporto al menos un 0,3 % (puerta + guardian; los tiros de
      // maquina, desde el santuario del bastion, solo al 25 %); si resistio,
      // los defensores que estaban en la isla del Nucleo.
      const hoy = hoyUTC();
      for (const s of this.sesiones3d()) {
        const c = s.c;
        if (!c.faccion || !enAbismo(s.p.x)) continue;
        const aporte = (p ? p.dano.get(s.id) || 0 : 0) + (g ? g.dano.get(s.id) || 0 : 0) - 0.75 * (A.maq ? A.maq.get(s.id) || 0 : 0);
        const defensor = !ganador && antes && c.faccion === antes && dist(s.p, CENTRO_NUCLEO) < 60;
        if (aporte < total * 0.003 && !defensor) continue;
        const gana = (ganador && c.faccion === ganador) || defensor;
        if (!c.asedioDia || c.asedioDia.d !== hoy) c.asedioDia = { d: hoy, n: 0 };
        const lleno = c.asedioDia.n++ < ASEDIO_DIA;
        const pa = lleno ? (gana ? (defensor ? 80 : 120) : 40) : 5;
        const oro = Math.round((200 + 15 * c.nivel) * (gana ? 1 : 0.5) * (lleno ? 1 : 0.2));
        c.oro += oro; c.asedios = (c.asedios || 0) + 1; s.sucio = true;
        this.sumarPA(s, pa, 'asedio');
        this.enviar(s, { t: 'gana', xp: 0, oro, drops: [] });
        this.enviar(s, { t: 'toast', m: `🏰 Asedio: +${pa} PA · +${oro} oro` + (lleno ? '' : ` (premio pequeño: hoy ya cobraste ${ASEDIO_DIA} asedios)`), ok: true });
        this.actualizarYo(s);
      }
    }
    this.aClave(K3, this.estadoAsedio());
  },
  // Disparar una maquina de asedio de tu bastion contra la puerta.
  dispararMaquina(s, m) {
    const A = this.iniciar3d().asedio, mq = MAQUINAS[m.i | 0];
    if (!mq || s.muerto || !s.c.faccion) return;
    if (mq.f !== s.c.faccion) return this.no(s, 'Esa máquina es de la otra facción.');
    if (dist(s.p, mq) > MAQUINA_DIST) return this.no(s, 'Acércate a la máquina.');
    if (!A || !A.activo || !A.puerta || A.puerta.muere) return this.no(s, 'Las máquinas solo disparan durante el asedio, contra la Puerta del Núcleo.');
    if (!this.puedeAsediar(s)) return this.no(s, 'Tu facción defiende la fortaleza: protege la puerta.');
    const def = MAQUINA[mq.k], ahora = Date.now();
    if (ahora < (A.cd[mq.i] || 0)) return this.no(s, `${def.nombre} recargando (${Math.ceil((A.cd[mq.i] - ahora) / 1000)} s).`);
    A.cd[mq.i] = ahora + def.cd;
    A.tiros.push({ en: ahora + def.vuelo * 1000, sid: s.id, dmg: Math.round(A.puerta.max * def.pct) });
    s.combateT = ahora;
    this.aAbismo({ t: 'asedioTiro', i: mq.i, x: r1(A.puerta.x), z: r1(A.puerta.z), ms: def.vuelo * 1000 });
    this.enviar(s, { t: 'toast', m: `🎯 ${def.nombre}: ¡disparo! (recarga ${def.cd / 1000} s)` });
  },

  // ── RECOLECCION ──
  // Las mismas reglas que el 2D (1,5 s quieto, cada punto cada 5 min por
  // jugador, materiales raros en zonas altas); la marca va en c.nodos con la
  // clave '3d:<i>'.
  nodos3AlEntrar(s) {
    const marcas = s.c.nodos || {}, ahora = Date.now(), l = [];
    for (const k in marcas) if (k.startsWith('3d:') && marcas[k] > ahora) l.push([+k.slice(3), marcas[k] - ahora]);
    this.enviar(s, { t: 'nodos3', l });
  },
  recolectar3d(s, m) {
    if (s.muerto || s.cast || this.aura(s, 'aturdido')) return;
    if (s.h > 4) return this.no(s, 'Aterriza primero.');
    const n = nodos3d(MAPAS, MONSTRUOS)[m.i | 0];
    if (!n) return;
    if (dist(s.p, n) > RECOGER_DIST + 1) return this.no(s, 'Acércate más para recoger.');
    if (Date.now() < ((s.c.nodos || {})['3d:' + n.i] || 0)) return this.no(s, n.tipo === 'madera' ? 'Ya talaste ese árbol: vuelve a crecer en unos minutos.' : 'Ya lo recogiste: vuelve a crecer en unos minutos.');
    this.desmontar(s);
    const ms = Math.round(RECOLECTAR_MS * HERR_NV[herrNv(s.c, herrPara(n.tipo))].ritmo);   // v508: con mejor herramienta, más rápido
    s.cast = { h: 'recolectar', fin: Date.now() + ms, tg: 0, nodo: n.i };
    this.aDe(s, { t: 'cast', p: s.id, id: 'recolectar', ms });   // solo a quien lo ve
  },
  // v379: talar cualquier arbol del mundo abierto. Los arboles los pone el cliente (flora determinista), asi
  // que el servidor valida lo que puede: fuera del pueblo, la cueva y el Abismo, a TALA.dist m de donde
  // esta el duende, en tierra firme, una vez por celda de 4 m cada 5 min y TALA.porDia talas al dia.
  talar3d(s, m) {
    if (s.muerto || s.cast || this.aura(s, 'aturdido')) return;
    if (s.h > 4) return this.no(s, 'Aterriza primero.');
    const x = +m.x, z = +m.z;
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    const zona = zonaEn(x, z);
    if (zona === 'pueblo' || zona === 'cueva' || zona === 'eter') return this.no(s, 'Aquí no se tala: busca un árbol fuera del pueblo.');
    if (dist(s.p, { x, z }) > TALA.dist + 1 || alturaEn(x, z) < MUNDO.agua + 0.3) return this.no(s, 'Acércate más al árbol.');
    const c = s.c, ahora = Date.now(), hoy = hoyUTC();
    if (!c.tala || c.tala.d !== hoy) c.tala = { d: hoy, n: 0 };
    if (c.tala.n >= TALA.porDia) return this.no(s, 'Ya talaste mucho hoy: los árboles necesitan descansar hasta mañana.');
    const clave = 't:' + Math.round(x / TALA.celda) + ',' + Math.round(z / TALA.celda);
    if (ahora < ((c.nodos || {})[clave] || 0)) return this.no(s, 'Ya talaste ese árbol: vuelve a dar madera en unos minutos.');
    this.desmontar(s);
    const ms = Math.round(RECOLECTAR_MS * HERR_NV[herrNv(c, 'hacha')].ritmo);
    s.cast = { h: 'recolectar', fin: ahora + ms, tg: 0, tala: { x, z, clave } };
    this.aDe(s, { t: 'cast', p: s.id, id: 'recolectar', ms });
  },
  terminarTala3d(s, ca) {
    const c = s.c, tl = ca.tala, ahora = Date.now();
    if (!tl || dist(s.p, tl) > TALA.dist + 2) return;
    c.nodos = c.nodos || {};
    if (ahora < (c.nodos[tl.clave] || 0)) return;
    for (const k in c.nodos) if (c.nodos[k] < ahora) delete c.nodos[k];
    c.nodos[tl.clave] = ahora + NODO_CADA_MS;
    if (!c.tala || c.tala.d !== hoyUTC()) c.tala = { d: hoyUTC(), n: 0 };
    c.tala.n++;
    c.mat = c.mat || {};
    const cant = 1 + (Math.random() < 0.5 ? 1 : 0) + HERR_NV[herrNv(c, 'hacha')].extra;   // v508: hacha
    c.mat.madera = Math.min(999, (c.mat.madera || 0) + cant);
    s.sucio = true;
    this.enviar(s, { t: 'talado3', x: tl.x, z: tl.z, en: NODO_CADA_MS, cant });
    this.enviar(s, { t: 'toast', m: `🪓 +${cant} ${MATERIALES.madera.nombre}`, ok: true });
    this.progresoTarea && this.progresoTarea(s, 'recoger');
    this.actualizarYo(s);
  },
  terminarRecoleccion3d(s, ca) {
    if (ca.tala) return this.terminarTala3d(s, ca);
    const c = s.c;
    const n = nodos3d(MAPAS, MONSTRUOS)[ca.nodo];
    if (!n || dist(s.p, n) > RECOGER_DIST + 2) return;
    const clave = '3d:' + n.i, ahora = Date.now();
    c.nodos = c.nodos || {};
    if (ahora < (c.nodos[clave] || 0)) return;
    for (const k in c.nodos) if (c.nodos[k] < ahora) delete c.nodos[k];
    c.nodos[clave] = ahora + NODO_CADA_MS;
    c.mat = c.mat || {};
    const nv = ((MAPAS[n.zona] || {}).nv || [1])[0];
    const HN = HERR_NV[herrNv(c, herrPara(n.tipo))], cant = 1 + (Math.random() < 0.5 ? 1 : 0) + (nv >= 30 ? 1 : 0) + HN.extra;   // v508: herramienta
    c.mat[n.tipo] = Math.min(999, (c.mat[n.tipo] || 0) + cant);
    let extra = '';
    if (n.tipo === 'madera') {   // v378: el arbol da solo madera (sin cristal ni raros de veta o planta)
      s.sucio = true;
      this.enviar(s, { t: 'recogido3', i: n.i, en: NODO_CADA_MS, tipo: n.tipo, cant });
      this.enviar(s, { t: 'toast', m: `🪓 +${cant} ${MATERIALES.madera.nombre}`, ok: true });
      this.progresoTarea && this.progresoTarea(s, 'recoger');
      return this.actualizarYo(s);
    }
    if (Math.random() < 0.06 + nv / 800) { c.mat.cristal = Math.min(999, (c.mat.cristal || 0) + 1); extra = ' y 1 Cristal Arcano'; }
    let raros = 0;
    for (const [nvMin, p] of RARO_ZONA) if (nv >= nvMin && Math.random() < p * HN.raro) raros++;
    if (raros) { const r = raroDe(n.tipo); c.mat[r] = Math.min(999, (c.mat[r] || 0) + raros); extra += ` y +${raros} ${MATERIALES[r].nombre}`; }
    s.sucio = true;
    this.enviar(s, { t: 'recogido3', i: n.i, en: NODO_CADA_MS, tipo: n.tipo, cant });
    this.enviar(s, { t: 'toast', m: `${n.tipo === 'hierba' ? '🌿' : '⛏'} +${cant} ${MATERIALES[n.tipo].nombre}${extra}`, ok: true });
    this.progresoTarea && this.progresoTarea(s, 'recoger');
    this.actualizarYo(s);
  },

  // ── PESCA ──
  // En cualquier orilla: hace falta agua a menos de 6 m. La zona decide el
  // nivel y la especie (las mismas reglas y premios que el 2D: tirar()).
  aguaCerca3d(p) {
    if (enAbismo(p.x)) return false;   // bajo las islas hay vacio, no agua
    for (let r = 2; r <= 6; r += 2) for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
      if (alturaEn(x, z) < MUNDO.agua - 0.6) return true;
    }
    return false;
  },
  pescar3d(s) {
    const c = s.c;
    if (s.muerto || s.cast || this.aura(s, 'aturdido')) return;
    if (s.i3) return this.no(s, 'En la cueva no hay dónde pescar.');
    if (s.h > 4) return this.no(s, 'Aterriza primero.');
    if (!this.aguaCerca3d(s.p)) return this.no(s, 'Acércate a la orilla para pescar.');
    const hoy = hoyUTC();
    if (c.pescaHoy && c.pescaHoy.d === hoy && c.pescaHoy.n >= PESCA.porDia) return this.no(s, `Hoy ya pescaste ${PESCA.porDia} veces: los peces descansan hasta mañana.`);
    this.desmontar(s);
    const ahora = Date.now();
    s.pesca3 = zonaEn(s.p.x, s.p.z);
    s.cast = { h: 'pescar', fin: ahora + PESCA.min + Math.random() * (PESCA.max - PESCA.min), tg: 0 };
    this.aDe(s, { t: 'cast', p: s.id, id: 'pescar', ms: PESCA.max + PESCA.ventana });
  },

  // ── JEFE MUNDIAL DEL 3D ──
  // Mismo calendario que el del Coliseo pero desfasado 15 min; vida segun
  // los jugadores del 3D; cada golpe quita un % de la vida (todos los niveles
  // pelean juntos) y cada 12 s un pisoton que se ve venir en el suelo.
  estadoMundial3() {
    const M = this.iniciar3d().mundial;
    const vivo = !!(M && M.o && !M.o.muere);
    const en = proximoMundial3(Date.now());
    return { t: 'mundial3', vivo, en: vivo ? 0 : en, k: vivo ? M.o.k : mundialDe(en - DESFASE_MUNDIAL3 + 1000), x: ARENA3D.x, z: ARENA3D.z, hasta: vivo ? M.hasta : 0 };
  },
  revisarMundial3(ahora, jugadores) {
    const W = this.iniciar3d();
    const M = W.mundial || (W.mundial = { avisado: 0, ultimo: 0, o: null, hasta: 0 });
    if (M.o) {
      const o = M.o;
      if (o.muere) { if (o.pisa) { this.aCerca3d(o, { t: 'zona3f', id: o.id }); o.pisa = null; } return; }
      if (ahora > M.hasta) {
        if (o.pisa) { this.aCerca3d(o, { t: 'zona3f', id: o.id }); o.pisa = null; }
        W.mons.delete(o.id);
        this.aClave(K3, { t: 'md3', id: o.id, huye: 1 });
        M.o = null;
        this.aClave(K3, { t: 'aviso', m: `${MONSTRUOS[o.k].nombre} se marchó del ${ARENA3D.nombre}… vuelve en 30 minutos.` });
        this.aClave(K3, this.estadoMundial3());
        return;
      }
      // Pisoton: aviso en el suelo y, 2,5 s despues, daño a quien siga dentro.
      if (o.pisa && ahora >= o.pisa.en) {
        for (const s of jugadores) {
          if (s.muerto || s.h > 4 || Math.hypot(s.p.x - o.pisa.x, s.p.z - o.pisa.z) > PISOTON_R) continue;
          this.herir(s, 1, { zona: true, pct: o.enfurecido ? 0.45 : 0.3, id: o.id });
        }
        this.aClave(K3, { t: 'zona3f', id: o.id });
        o.pisa = null;
        // Tras el pisoton queda expuesto 2 s: +25 % de daño recibido (premio por esquivar y contraatacar).
        o.expuesto = ahora + 2000;
        this.aCerca3d(o, { t: 'expuesto', id: o.id, ms: 2000 });
      }
      if (!o.pisa && ahora >= o.pisaProx && o.obj) {
        const s = this.sesiones.get(o.obj);
        if (s && s.m3) {
          o.pisa = { x: s.p.x, z: s.p.z, en: ahora + PISOTON_AVISO };
          o.pisaProx = ahora + PISOTON_CADA * (o.enfurecido ? 0.6 : 1);
          this.aClave(K3, { t: 'zona3', id: o.id, x: r1(s.p.x), z: r1(s.p.z), r: PISOTON_R, ms: PISOTON_AVISO });
        }
      }
      // Llegan mas a pelear: mas vida, con el mismo %.
      if (this.escalarMundial(o, x => x.m3 && !x.i3)) this.aClave(K3, { t: 'mmx3', id: o.id, mx: o.max, hp: Math.ceil(o.hp) });
      if (!o.enfurecido && o.hp < o.max * 0.3) {
        o.enfurecido = true;
        this.aClave(K3, { t: 'aviso', m: `¡${MONSTRUOS[o.k].nombre} se enfurece! Sus pisotones son más rápidos.` });
      }
      return;
    }
    const prox = proximoMundial3(ahora);
    if (prox - ahora <= 120000 && prox - ahora > 5000 && M.avisado !== prox) {
      M.avisado = prox;
      this.aClave(K3, { t: 'aviso', m: `${MONSTRUOS[mundialDe(prox - DESFASE_MUNDIAL3 + 1000)].nombre} llega al ${ARENA3D.nombre} en 2 minutos (marcado en el mapa).` });
    }
    const ult = prox - (prox - ahora > 1000 ? MUNDIAL_CADA_MS : 0);
    if (ahora >= ult && ahora - ult < 5000 && M.ultimo !== ult && jugadores.length) {
      M.ultimo = ult;
      // Vida segun quien ya espera en el claro (no todo el 3D); crece si llegan mas.
      const enClaro = jugadores.filter(s => !s.i3 && Math.hypot(s.p.x - ARENA3D.x, s.p.z - ARENA3D.z) < ARENA3D.r + 40).length;
      this.aparecerMundial3(mundialDe(ult - DESFASE_MUNDIAL3 + 1000), enClaro);
    }
  },
  aparecerMundial3(k, n) {
    const W = this.iniciar3d();
    const M = W.mundial || (W.mundial = { avisado: 0, ultimo: 0, o: null, hasta: 0 });
    const def = MONSTRUOS[k];
    const st = statsMonstruo(k, def.nivel);
    const o = {
      id: W.sig++, k, nv: def.nivel, campo: -1, jefe: true, mundial3: true, persiste: true, dispara: !!def.dispara,
      x: ARENA3D.x, z: ARENA3D.z, hx: ARENA3D.x, hz: ARENA3D.z, ry: 0,
      hp: this.vidaMundial(n), max: 0, nEsc: Math.max(1, n), atk: st.atk, vel: st.vel, y: 0, h: 0,
      dano: new Map(), amen: new Map(), au: {}, cl: K3, obj: 0, atkEn: 0, golpeT: 0, st: 0, paseo: 0, destino: null,
      pisa: null, pisaProx: Date.now() + 8000, enfurecido: false,
    };
    o.max = o.hp;
    W.mons.set(o.id, o);
    M.o = o; M.hasta = Date.now() + MUNDIAL_DURA_MS;
    this.aClave(K3, { t: 'aviso', m: `${def.nombre} ha aparecido en el ${ARENA3D.nombre}. Tienes 10 minutos: ¡todos los niveles reciben premio!` });
    this.aClave(K3, this.estadoMundial3());
    return o;
  },

  // v558: el elite raro (en fiestas, el Krampus) y sus esbirros dejan en paz al jugador nuevo (Nv 1-4)
  // mientras el no les pegue a ellos: ni lo persiguen ni le alcanzan sus golpes de area.
  perdona3(o, x) {
    // v567: un ancestral (nacido para un duende de más de 60) no va a por quien está 6 niveles o más por debajo, salvo que le pegue.
    if (o.anc && ((x.c && x.c.nivel) || 1) <= o.nv - 6 && o.obj !== x.id && !o.amen.has(x.id)) return true;
    const e = o.ex3;
    if (!e || !(e.raro || e.esb) || ((x.c && x.c.nivel) || 1) >= NOVATO_NV || o.obj === x.id || o.amen.has(x.id)) return false;
    const jefe = e.esb && this.iniciar3d().mons.get(e.esb);
    return !(jefe && jefe.amen.has(x.id));   // si ataca al elite, sus esbirros lo defienden
  },
  ia3d(o, vivos, ahora) {
    const dt = 0.1;
    const casa = { x: o.hx, z: o.hz };
    // Palabra de Dolor: daño cada 3 s (no mientras vuelve a casa).
    const dol = o.au.dolor;
    if (dol && !o.vuelve && ahora >= dol.prox && ahora <= dol.hasta + 150) {
      dol.prox += 3000;
      const de = this.sesiones.get(dol.de);
      const d = this.danar3d(o, de && de.c && de.m3 ? this.mitigar(de, o, dol.tick) : dol.tick, de && de.m3 ? de : null);
      this.aCerca3d(o, { t: 'at3', p: dol.de, tg: o.id, d, c: 0, dot: 1, ...(dol.w ? { w: 1 } : {}) });
      if (o.muere) return;
    }
    if (this.armaTickMon(o, ahora) || this.mecMon(o, ahora)) return;
    for (const a in o.au) if (o.au[a].hasta < ahora) delete o.au[a];
    // Pisoton de jefe de zona: cae al llenarse el circulo aunque lo aturdan (el
    // aviso ya se vio); a quien siga dentro y en el suelo, un 20 % de su vida.
    if (o.pzj && ahora >= o.pzj.en) {
      // Furia: cada jugador que se come el pisoton la sube (+6 % de golpe por punto, max 5).
      const furia0 = o.furia || 0;
      for (const x of vivos) if (!(x.h > 4) && dentroForma(o.pzj, x.p.x, x.p.z) && (enAbismo(o.x) || zonaEn(x.p.x, x.p.z) !== 'pueblo')) {
        const vivoAntes = !x.muerto; this.herir(x, 1, { zona: true, jefe: true, pct: 0.2, id: o.id });
        if (vivoAntes && x.muerto && !x.muertoPvP && puedeRevancha(o, x)) {
          o.revancha = { pid: x.id, hasta: ahora + 90000 }; o.revanchaUsada = true;
          this.enviar(x, { t: 'revancha3', id: o.id, x: Math.round(casa.x * 10) / 10, z: Math.round(casa.z * 10) / 10 });
        }
        if (vivoAntes && o.campo >= 0) o.furia = Math.min(5, (o.furia || 0) + 1);
      }
      if ((o.furia || 0) > furia0) this.aCerca3d(o, { t: 'aviso', m: `😡 ${MONSTRUOS[o.k].nombre} se enfurece (Furia x${o.furia}: pega +${6 * o.furia}%). Sal del círculo rojo y pégale cuando diga ¡AHORA! para calmarlo.` });
      this.aCerca3d(o, { t: 'zona3f', id: o.id });
      o.pzj = null;
      // ¡AHORA! es una apertura real: no muerde mientras esta expuesto (novatos 2,5 s).
      const msExp = ((MONSTRUOS[o.k] || {}).nivel || 99) <= 10 ? 2500 : 2000;
      o.expuesto = ahora + msExp;
      if (o.campo >= 0 && !o.cueva && !(o.avisoAtk === o.atkEn && ahora < o.atkEn)) o.atkEn = Math.max(o.atkEn || 0, o.expuesto + 300);
      this.aCerca3d(o, { t: 'expuesto', id: o.id, ms: msExp });
    }
    // Fase 2 de los jefes de zona: bajo el 50 % se le cae el pisoton pendiente,
    // queda expuesto 2 s (se anuncia) y desde ahi pisotea un 30 % mas seguido.
    if (o.jefe && o.campo >= 0 && !o.cueva && !o.fase && !o.vuelve && o.hp < o.max * 0.5) {
      o.fase = 2;
      if (o.pzj) { o.pzj = null; this.aCerca3d(o, { t: 'zona3f', id: o.id, no: 1 }); }
      const msExp2 = ((MONSTRUOS[o.k] || {}).nivel || 99) <= 10 ? 2500 : 2000;
      o.expuesto = ahora + msExp2;
      if (!(o.avisoAtk === o.atkEn && ahora < o.atkEn)) o.atkEn = Math.max(o.atkEn || 0, o.expuesto + 300);   // ya filtrado: campo >= 0 y sin cueva
      o.pzjProx = Math.max(o.pzjProx || 0, o.expuesto + 1500);   // sin circulo rojo nuevo encima del ¡AHORA!
      this.aCerca3d(o, { t: 'expuesto', id: o.id, ms: msExp2 });
      this.aCerca3d(o, { t: 'aviso', m: `¡FASE 2! ${nombreMon(o.k, o.anc)} pisotea más seguido: ¡sal del rojo y pégale cuando esté expuesto!` });
    }
    if (o.dormido) { if (!(o.ex3 && o.ex3.ladron)) o.st = 0; return; }   // el Guardian espera a que caiga la puerta (el Ladron se mueve en huirLadron3d)
    // Sorbo del Cantaro: lo cortan Patada, Zurrar, Contrahechizo, Silencio o un aturdimiento.
    if (o.sorbo) {
      // Pegarle fuerte (6 % de su vida mientras bebe) tambien le tira el cantaro: asi se corta a Nv 6-9.
      const golpeFuerte = o.sorbo.hp0 != null && o.sorbo.hp0 - o.hp >= o.max * 0.06;
      if (golpeFuerte || this.auraMon(o, 'silencio') || this.auraMon(o, 'aturdido') || this.auraMon(o, 'oveja')) { o.sorbo = null; if (o.furia > 0) o.furia--; this.aCerca3d(o, { t: 'mcast', id: o.id, ms: 0, cortado: 1 }); }
      else if (ahora >= o.sorbo.fin) { o.sorbo = null; o.hp = Math.min(o.max, o.hp + Math.round(o.max * SORBO_CURA)); this.aCerca3d(o, { t: 'mcast', id: o.id, ms: 0, cura: 1, hp: Math.ceil(o.hp) }); }
    }
    // Cantico del curandero: lo corta un golpe fuerte (10 % de su vida), Silencio/Patada o un aturdimiento.
    if (o.cura3) {
      const cu = o.cura3;
      if (cu.hp0 - o.hp >= o.max * CURANDERO.corte || this.auraMon(o, 'silencio') || this.auraMon(o, 'aturdido') || this.auraMon(o, 'oveja') || o.vuelve) { o.cura3 = null; this.aCerca3d(o, { t: 'mcast', id: o.id, ms: 0, cortado: 1, k: 'cura' }); }
      else if (ahora >= cu.fin) {
        o.cura3 = null;
        const al = this.iniciar3d().mons.get(cu.a);
        if (al && !al.muere && !al.vuelve) { al.hp = Math.min(al.max, al.hp + Math.round(al.max * CURANDERO.cura)); this.aCerca3d(o, { t: 'mcast', id: o.id, ms: 0, k: 'cura', ha: al.id, hpa: Math.ceil(al.hp) }); }
        else this.aCerca3d(o, { t: 'mcast', id: o.id, ms: 0, k: 'cura' });
      }
    }
    // Ataque especial avisado (embestida, tajo en abanico): aturdirlo a tiempo lo cancela.
    if (o.tel && (this.auraMon(o, 'aturdido') || this.auraMon(o, 'oveja') || o.vuelve)) { o.tel = null; this.aCerca3d(o, { t: 'zona3f', id: o.id, no: 1, co: 1 }); }
    if (this.auraMon(o, 'aturdido') || this.auraMon(o, 'oveja')) { o.st = 0; return; }
    const enC = !!o.cueva;
    const ve = (bx, bz) => !enC || vistaCueva(o.x, o.z, bx, bz);
    // En el Abismo solo cuenta quien pisa su misma isla: planeando sobre el
    // vacio o desde otra isla el no puede llegar (se quedaba en el borde y se
    // le mataba a salvo); asi se reinicia y se cura como al romper la correa.
    const isla = !enC && enAbismo(o.hx) ? islaEn(o.hx, o.hz) : null;
    const enSuIsla = x => !isla || islaEn(x.p.x, x.p.z) === isla;
    // Los del asedio (puerta, Guardian, guardia) no van contra la faccion duena: ella no les puede pegar.
    const duenaN = o.asedio ? this.duenoNucleo() : null;
    const valido = x => x && x.m3 && !x.muerto && !x.cerrado && !this.refugio3(x) && mismo(x, o) && !(x.h > 8) && dist(x.p, casa) < CORREA + 20 && (o.cueva || enAbismo(o.x) || zonaEn(x.p.x, x.p.z) !== 'pueblo') && enSuIsla(x) && !(duenaN && x.c && x.c.faccion === duenaN);
    // Objetivo: Provocar manda; si no, la tabla de amenaza (para quitarle el
    // foco hay que superar el 110 % cuerpo a cuerpo o el 130 % a distancia).
    const teniaObj = !!o.obj || o.amen.size > 0;
    const obj0 = o.obj;
    // Ayuda de la manada: si a uno de un campamento le pegan, acuden los de su
    // mismo claro (a menos de 10 m). Nunca en el pueblo ni contra nadie alli.
    const manada = sid => { if (o.campo >= 0 && !o.jefe && !o.i3 && zonaEn(o.x, o.z) !== 'pueblo' && ((MONSTRUOS[o.k] || {}).nivel || 0) >= 8) for (const x of this.iniciar3d().mons.values()) if (x !== o && x.campo === o.campo && !x.i3 && !x.obj && !x.muere && !x.jefe && dist(x, o) < 10) x.obj = sid; };
    const prov = this.auraMon(o, 'provoca');
    if (prov) o.obj = prov.sid;
    else if (o.amen.size) {
      const act = this.sesiones.get(o.obj);
      let quien = valido(act) ? o.obj : 0, mejor = quien ? (o.amen.get(quien) || 0) : 0;
      for (const [sid, a] of o.amen) {
        if (sid === quien) continue;
        const x = this.sesiones.get(sid);
        if (!valido(x)) { o.amen.delete(sid); continue; }
        const k = quien ? (dist(x.p, o) <= MON_MELEE + 1 ? 1.1 : 1.3) : 1;
        if (a > mejor * k) { mejor = a; quien = sid; }
      }
      o.obj = quien;
    }
    let s = o.obj ? this.sesiones.get(o.obj) : null;
    if (s && !valido(s)) { s = null; o.obj = 0; }
    if (s && !obj0) manada(s.id);
    // Solo se reinicia cuando ya no queda nadie en su lista.
    if (!s && teniaObj && !o.amen.size && !o.vuelve) o.vuelve = true;
    // v412: desde el Nv 15 los del mundo abierto vigilan: te atacan si te ven (cono de su mirada) o si pasas pegado.
    const vigia = !o.jefe && !o.cueva && !o.agresivo && !o.ex3 && !o.i3 && (o.nv || 0) >= VIGIA.nv;
    const meVe = x => { const dx = x.p.x - o.x, dz = x.p.z - o.z, d = Math.hypot(dx, dz) || 1; return d < VIGIA.cerca3 || (dx * Math.sin(o.ry || 0) + dz * Math.cos(o.ry || 0)) / d > VIGIA.cono; };
    if (!s && (o.jefe || o.cueva || o.agresivo || vigia) && !o.vuelve) {
      const cerca = vivos.find(x => !this.refugio3(x) && !this.perdona3(o, x) && dist(x.p, o) < (o.agresivo ? 20 : o.jefe ? 16 : vigia ? VIGIA.m3 : 11) && (!vigia || meVe(x)) && !this.aura(x, 'sigilo') && !(x.h > 8) && ve(x.p.x, x.p.z) && enSuIsla(x) && (o.cueva || enAbismo(o.x) || zonaEn(x.p.x, x.p.z) !== 'pueblo'));
      if (cerca) {
        o.obj = cerca.id; s = cerca;
        // En la cueva acude el grupo entero de esa sala.
        if (o.cueva) { for (const x of this.iniciar3d().mons.values()) if (x.i3 === o.i3 && !x.obj && !x.muere && dist(x, o) < 10) x.obj = cerca.id; }
        else manada(cerca.id);
        if (vigia) this.enviar(cerca, { t: 'vigia', id: o.id });   // ❗ sobre el monstruo
      }
    }
    const velC = 4.2 * (o.vel || 1);
    const enA = enAbismo(o.x);   // en el Abismo no se sale de su isla
    // Paso hacia (tx, tz): en la cueva por las puertas y resbalando por la roca.
    // v501: las paredes de la casa de la base paran al monstruo (la del asaltado o la de su presa) mientras el muro aguante.
    const muroG = this.muroBloqueo(o, s);
    const mover = (tx, tz, v) => {
      if (enC) [tx, tz] = pasoCueva(o.x, o.z, tx, tz);
      const dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz);
      if (d < 0.05) return 0;
      const paso = Math.min(d, v * dt * (o.puaLento > ahora ? PUAS.lento : 1));   // v505: las púas frenan
      let nx = o.x + dx / d * paso, nz = o.z + dz / d * paso;
      const bloquea = (x, z) => enC ? !caminable(x, z, 0.5) : enA ? fueraDeIsla(x, z) : (muroG && muroG(x, z)) || CASAS.some(c => { const ddx = x - c.x, ddz = z - c.z; if (Math.abs(ddx) > 12 || Math.abs(ddz) > 12) return false;
        const co = Math.cos(c.r), si = Math.sin(c.r); return Math.abs(ddx * co - ddz * si) < c.w / 2 + 0.3 && Math.abs(ddx * si + ddz * co) < c.d / 2 + 0.3; });
      if (bloquea(nx, nz)) { if (!bloquea(nx, o.z)) nz = o.z; else if (!bloquea(o.x, nz)) nx = o.x; else return d; }
      o.ry = Math.atan2(nx - o.x, nz - o.z); o.x = nx; o.z = nz;
      return d - paso;
    };
    // Especial en curso: quieto y mirando a donde apunto; al llenarse la forma, golpea a quien siga dentro.
    if (o.tel) {
      if (ahora < o.tel.en) { o.st = 2; o.ry = o.tel.ry; return; }
      const T = o.tel; o.tel = null;
      let dio = 0;
      const furioso = o.ex3 && o.ex3.af === 'furioso' && o.hp < o.max * 0.3 ? 1.5 : 1;
      for (const x of vivos) {
        if (x.muerto || x.h > 4 || this.perdona3(o, x) || !dentroForma(T, x.p.x, x.p.z) || !(enA || zonaEn(x.p.x, x.p.z) !== 'pueblo') || !enSuIsla(x)) continue;
        const hp0 = x.hp;
        this.herir(x, o.atk * T.dano * furioso, { id: o.id, suelo: o.suelo, tel: 1 });
        if (x.hp < hp0 || x.muerto) dio++;
      }
      // fa: nadie lo recibio (el cliente dice «¡Esquivado!» a quien estaba dentro al marcarse).
      this.aCerca3d(o, { t: 'zona3f', id: o.id, ...(dio ? {} : { fa: 1 }) });
      // Embestida: recorre su linea (sin salir de la correa, de su isla ni meterse en el pueblo o en una casa).
      if (T.f === 'l' && !this.auraMon(o, 'raiz')) {
        let lar = T.r - 1;
        const sx = Math.sin(T.ry), sz = Math.cos(T.ry);
        while (lar > 1 && (Math.hypot(T.x + sx * lar - casa.x, T.z + sz * lar - casa.z) > CORREA - 2 || (!enA && zonaEn(T.x + sx * lar, T.z + sz * lar) === 'pueblo'))) lar -= 1;
        const ex = T.x + sx * lar, ez = T.z + sz * lar;
        for (let i = 0, antes = Infinity; i < 10; i++) { const q = mover(ex, ez, 30); if (q < 0.3 || q >= antes - 0.01) break; antes = q; }
        o.ry = T.ry + Math.PI;   // queda mirando de vuelta a su presa
      }
      o.st = 2;
      return;
    }
    // Panico (murio un compañero cerca): 1,8 s sin pegar, sin avisar golpe ni curarse;
    // se aleja de su objetivo mas lento que el jugador y sin romper la correa ni pisar el pueblo.
    if (o.panico) {
      if (o.panico > ahora && !enC && !o.jefe) {
        o.st = 1;
        if (s && !this.auraMon(o, 'raiz')) {
          const dx = o.x - s.p.x, dz = o.z - s.p.z, dd = Math.hypot(dx, dz) || 1;
          let tx = o.x + dx / dd * 3, tz = o.z + dz / dd * 3;
          const dc = Math.hypot(tx - casa.x, tz - casa.z), lim = CORREA - 2;
          if (dc > lim) { tx = casa.x + (tx - casa.x) / dc * lim; tz = casa.z + (tz - casa.z) / dc * lim; }
          if (enA || zonaEn(tx, tz) !== 'pueblo') mover(tx, tz, velC * 0.8);
        }
        return;
      }
      o.panico = 0;
    }
    if (s) {
      o.vuelve = false;
      const silencio = this.auraMon(o, 'silencio');
      const alcance = o.dispara && !silencio ? MON_DISPARO : MON_MELEE + (o.jefe ? 1 : 0);
      const d = dist(o, s.p);
      const veo = ve(s.p.x, s.p.z);
      // ── Arquetipos (mmo/js/combate3d.js): el especial OCUPA el hueco de un golpe normal, no se suma. ──
      const arq = this.arq3d(o);
      if (arq) {
        if (!o.espProx) o.espProx = ahora + rnd(2500, 5000);   // el primero, unos segundos despues del tiron
        // Curandero a medio cantico: quieto (el corte y el final se resuelven arriba).
        if (o.cura3) { o.st = 0; o.ry = Math.atan2(s.p.x - o.x, s.p.z - o.z); return; }
        const libre = !(o.avisoAtk === o.atkEn && ahora < o.atkEn);   // no hay un golpe ya avisado en rojo
        if (arq === 'curandero' && libre && !silencio && ahora >= o.espProx) {
          // Al compañero mas herido de su grupo que este peleando cerca (nunca a si mismo: solo, no se cura).
          let al = null;
          for (const x of this.iniciar3d().mons.values()) if (x !== o && !x.muere && !x.vuelve && !x.jefe && x.obj && x.campo === o.campo && (x.i3 || 0) === (o.i3 || 0) && x.hp < x.max * CURANDERO.bajo && dist(x, o) < CURANDERO.radio && (!al || x.hp / x.max < al.hp / al.max)) al = x;
          if (!al) o.espProx = ahora + 2000;
          else {
            o.cura3 = { fin: ahora + CURANDERO.ms, a: al.id, hp0: o.hp };
            o.espProx = ahora + rnd(CURANDERO.cada[0], CURANDERO.cada[1]);
            o.atkEn = Math.max(o.atkEn || 0, o.cura3.fin + 600);
            this.aCerca3d(o, { t: 'mcast', id: o.id, ms: CURANDERO.ms, n: CURANDERO.nombre, k: 'cura', ha: al.id });
            o.st = 0; return;
          }
        }
        if (arq === 'embestidor' && libre && veo && d >= 1 && d <= 14 && ahora >= o.espProx && !this.auraMon(o, 'raiz')) {
          const E = ESPECIAL.embestida, ry = Math.round(Math.atan2(s.p.x - o.x, s.p.z - o.z) * 100) / 100;
          o.tel = { f: 'l', x: r1(o.x), z: r1(o.z), ry, r: r1(Math.max(E.min, Math.min(E.max, d + 4))), w: E.w, en: ahora + E.ms, dano: E.dano, a: s.id };
          o.espProx = ahora + rnd(E.cada[0], E.cada[1]);
          o.atkEn = o.tel.en + 1600;
          this.aCerca3d(o, { t: 'zona3', id: o.id, f: 'l', x: o.tel.x, z: o.tel.z, ry, r: o.tel.r, w: E.w, ms: E.ms, n: E.nombre });
          o.st = 2; o.ry = ry; return;
        }
        if (arq === 'barredor' && libre && veo && d <= MON_MELEE + 0.6 && ahora >= o.espProx && ahora >= (o.atkEn || 0) - AVISO_MON_MS - 100) {
          const E = ESPECIAL.barrido, ry = Math.round(Math.atan2(s.p.x - o.x, s.p.z - o.z) * 100) / 100;
          o.tel = { f: 'k', x: r1(o.x), z: r1(o.z), ry, r: E.r, an: E.an, en: ahora + E.ms, dano: E.dano, a: s.id };
          o.espProx = ahora + rnd(E.cada[0], E.cada[1]);
          o.atkEn = o.tel.en + 1600;
          this.aCerca3d(o, { t: 'zona3', id: o.id, f: 'k', x: o.tel.x, z: o.tel.z, ry, r: E.r, an: E.an, ms: E.ms, n: E.nombre });
          o.st = 2; o.ry = ry; return;
        }
        // Tirador: si te le pegas, se aparta de un salto (y pierde parte de un disparo). Silenciado o enraizado, no.
        if (arq === 'tirador' && o.dispara && !silencio && veo && !enC && d < TIRADOR.cerca && ahora >= (o.saltoProx || 0) && !this.auraMon(o, 'raiz')) {
          const dx = o.x - s.p.x, dz = o.z - s.p.z, dd = Math.hypot(dx, dz) || 1;
          let tx = o.x + dx / dd * TIRADOR.salto, tz = o.z + dz / dd * TIRADOR.salto;
          const dc = Math.hypot(tx - casa.x, tz - casa.z), lim = CORREA - 2;
          if (dc > lim) { tx = casa.x + (tx - casa.x) / dc * lim; tz = casa.z + (tz - casa.z) / dc * lim; }
          const x0 = o.x, z0 = o.z;
          if (enA || zonaEn(tx, tz) !== 'pueblo') for (let i = 0, antes = Infinity; i < 4; i++) { const q = mover(tx, tz, 30); if (q < 0.3 || q >= antes - 0.01) break; antes = q; }
          if (Math.hypot(o.x - x0, o.z - z0) > 2) {
            o.saltoProx = ahora + rnd(TIRADOR.cada[0], TIRADOR.cada[1]);
            if (!(o.avisoAtk === o.atkEn && ahora < o.atkEn)) o.atkEn = Math.max(o.atkEn || 0, ahora) + TIRADOR.pausa;
            o.ry = Math.atan2(s.p.x - o.x, s.p.z - o.z); o.st = 1;
            return;
          }
          o.saltoProx = ahora + 3000;   // acorralado: no lo reintenta cada tick
        }
      }
      // Jefes de zona: cada 10-14 s un pisoton avisado (circulo rojo donde esta
      // su objetivo, 2,5 s para salir). Antes solo pegaban y daba igual moverse.
      if (o.jefe && o.campo >= 0 && !enC && !o.pzj && d < 12 && ahora >= (o.pzjProx || 0)) {
        if (!o.pzjProx) o.pzjProx = ahora + rnd(4000, 7000);   // el primero, unos segundos despues del tiron
        else {
          // Jefes de novato (Nv <= 10, p. ej. el Sabueso): aviso 40% mas largo para aprender a esquivar.
          const avisoPz = ((MONSTRUOS[o.k] || {}).nivel || 99) <= 10 ? Math.round(PISOTON_AVISO * 1.4) : PISOTON_AVISO;
          // Forma del golpe: los jefes de novato, siempre el circulo; el resto alterna circulo, cono y linea
          // (mismo daño y cadencia; cono y linea avisan menos porque se sale antes). Ver mmo/js/combate3d.js.
          const fz = ((MONSTRUOS[o.k] || {}).nivel || 99) <= 10 ? 'c' : JEFE_FORMAS[(o.pzjN = (o.pzjN || 0) + 1) % JEFE_FORMAS.length];
          const ryz = Math.round(Math.atan2(s.p.x - o.x, s.p.z - o.z) * 100) / 100;
          if (fz === 'k') o.pzj = { f: 'k', x: r1(o.x), z: r1(o.z), ry: ryz, r: r1(Math.max(JEFE_CONO.r, d + 3)), an: JEFE_CONO.an, en: ahora + Math.round(avisoPz * JEFE_CONO.k) };
          else if (fz === 'l') o.pzj = { f: 'l', x: r1(o.x), z: r1(o.z), ry: ryz, r: JEFE_LINEA.r, w: JEFE_LINEA.w, en: ahora + Math.round(avisoPz * JEFE_LINEA.k) };
          else o.pzj = { f: 'c', x: s.p.x, z: s.p.z, r: PISOTON_JEFE_R, en: ahora + avisoPz };
          o.pzjProx = ahora + Math.round(rnd(10000, 14000) * (o.fase === 2 ? 0.7 : 1));
          this.aCerca3d(o, { t: 'zona3', id: o.id, x: r1(o.pzj.x), z: r1(o.pzj.z), r: o.pzj.r, ms: o.pzj.en - ahora, ...(fz !== 'c' ? { f: fz, ry: ryz, an: o.pzj.an, w: o.pzj.w } : {}) });
        }
      }
      if (o.jefe && o.campo >= 0 && !enC && !o.sorbo && o.hp < o.max * 0.6 && d < 20 && ahora >= (o.sorboProx || 0)) {
        o.sorbo = { fin: ahora + SORBO_MS, hp0: o.hp }; o.sorboProx = ahora + rnd(16000, 22000);
        this.aCerca3d(o, { t: 'mcast', id: o.id, ms: SORBO_MS, n: 'Sorbo del Cántaro' });
      }
      if (d > alcance || !veo) {
        // Te avisó en rojo y saliste de su alcance a tiempo: "¡Esquivado!" (solo a la presa).
        if (o.avisoAtk === o.atkEn && o.avisoA === s.id && ahora < o.atkEn + 200 && !o.dispara) { o.avisoAtk = -1; this.enviar(s, { t: 'mesq', id: o.id }); }
        // Se acerca por su lado (rodean al jugador en vez de apilarse).
        if (!this.auraMon(o, 'raiz')) {
          const k = d > 0.01 && veo ? (alcance * 0.8) / d : 0;
          let ox = (o.x - s.p.x) * k, oz = (o.z - s.p.z) * k;
          // Ya cerca, cada uno elige su lado (segun su id) y lo mantiene: los de
          // un mismo campamento llegaban por el mismo camino y quedaban uno
          // dentro de otro.
          if (k && !o.dispara && !o.jefe && !enC && d < 8) {
            if (o.lado == null || o.ladoDe !== s.id) { o.lado = Math.atan2(o.z - s.p.z, o.x - s.p.x) + ((o.id % 5) - 2) * 0.6; o.ladoDe = s.id; }
            ox = Math.cos(o.lado) * alcance * 0.8; oz = Math.sin(o.lado) * alcance * 0.8;
            // En el Abismo, si su lado cae fuera de la isla (jugador en la orilla), va derecho como antes.
            if (enA && fueraDeIsla(s.p.x + ox, s.p.z + oz)) { ox = (o.x - s.p.x) * k; oz = (o.z - s.p.z) * k; }
          } else o.lado = null;
          mover(s.p.x + ox, s.p.z + oz, velC);
        }
        o.st = 1;
      } else {
        // Al entrar en combate se prepara un instante (se ve el brazo arriba).
        if (o.st !== 2) o.atkEn = Math.max(o.atkEn, ahora + AVISO_MON_MS);
        o.st = 2;
        o.ry = Math.atan2(s.p.x - o.x, s.p.z - o.z);
        // Telegrafia el golpe (una vez por golpe; si sales y vuelves, atkEn cambia y avisa de nuevo).
        // Los tiradores no avisan (15 m: alejarse no sirve); los jefes avisan a todos los de cerca.
        if (!o.dispara && o.avisoAtk !== o.atkEn && ahora < o.atkEn && ahora >= o.atkEn - AVISO_MON_MS) {
          o.avisoAtk = o.atkEn; o.avisoA = s.id;   // el "¡Esquivado!" solo va a quien vio el aviso
          s.esqAv = (s.esqAv || []).slice(-5); s.esqAv.push({ id: o.id, en: o.atkEn });   // para reconocer la esquiva perfecta
          const pre = { t: 'mpre', id: o.id, ms: Math.round(o.atkEn - ahora), a: s.id };
          if (o.jefe) this.aCerca3d(o, pre, 40); else this.enviar(s, pre);
        }
        if (ahora >= o.atkEn) {
          // v490: furia del común herido (Nv 8+, < 30 % de vida): ataca más seguido y lo avisa una vez.
          const furiaM = !o.jefe && !o.mundial3 && !o.guardian && !(o.ex && o.ex.cuy) && nvMon3(o) >= FURIA_MON.nivel && o.hp < o.max * FURIA_MON.bajo;
          if (furiaM && !o.furiaM) { o.furiaM = 1; this.aCerca3d(o, { t: 'mfur', id: o.id }, 60); } else if (!furiaM && o.hp > o.max * 0.6) o.furiaM = 0;
          o.atkEn = ahora + (o.jefe ? 1250 : 1600) * ritmoMon3(o, s) * (furiaM ? FURIA_MON.ritmo : 1);   // v489: el que te saca niveles ataca más seguido
          if (o.jefe && o.campo >= 0 && !o.cueva && o.expuesto > ahora) o.atkEn = Math.max(o.atkEn, o.expuesto + 300);   // la apertura ¡AHORA! empieza tras la mordida avisada
          const golpe = o.atk * (o.jefe ? 0.7 : 1) * (o.dispara ? o.jefe && o.campo >= 0 ? TIRO_JEFE3 : 0.9 : 1) * (1 + 0.06 * (o.furia || 0)) * (o.ex3 && o.ex3.af === 'furioso' && o.hp < o.max * 0.3 ? 1.5 : 1);   // élite Furioso: +50 % bajo el 30 % de vida
          if (o.dispara) this.aCerca3d(o, { t: 'b3', de: o.id, a: s.id });
          this.herir(s, golpe * (this.nocheMon3 ? this.nocheMon3(o, s) : 1), { jefe: o.jefe, bala: o.dispara, mundial: o.mundial3 || o.guardian, id: o.id, suelo: o.suelo });   // v507: de noche pegan más
          // Revancha (Nv < 10): si te derriba casi muerto, queda herido 90 s y no se cura al volver.
          if (s.muerto && !s.muertoPvP && puedeRevancha(o, s)) {
            // Una sola revancha por monstruo (no se renueva con cada muerte), nunca en la Cueva ni contra uno muy superior.
            o.revancha = { pid: s.id, hasta: ahora + 90000 }; o.revanchaUsada = true;
            this.enviar(s, { t: 'revancha3', id: o.id, x: Math.round(casa.x * 10) / 10, z: Math.round(casa.z * 10) / 10 });   // vuelve a su casa a esperar herido: ahi va la marca
          }
        }
      }
      if (dist(o, casa) > CORREA) {
        // Se rompe la correa: vuelve a casa y olvida el combate.
        o.obj = 0; o.vuelve = true; o.amen.clear();
        if (!o.persiste) { const mioR = o.revancha ? o.dano.get(o.revancha.pid) : 0; o.dano.clear(); if (mioR) o.dano.set(o.revancha.pid, mioR); o.iniCombate = 0; }
        delete o.au.dolor; delete o.au.provoca;
      }
      return;
    }
    // v500: asaltante de una base (asaltos.js): sin nadie a quien morder fuera, va al muro de la casa y lo golpea.
    if (o.ex3 && o.ex3.asalto) {
      o.vuelve = false;
      const m = this.metaAsalto(o);
      if (!m) { o.st = 0; return; }
      const x0 = o.x, z0 = o.z;
      if (mover(m.x, m.z, velC) > 0.6) {
        // v509: atascado contra una pieza (empalizada, muro o torre): la golpea hasta tirarla.
        if (muroG && muroG.pz >= 0 && Math.hypot(o.x - x0, o.z - z0) < 0.05) {
          if (o.st !== 2) o.atkEn = Math.max(o.atkEn || 0, ahora + AVISO_MON_MS);
          o.st = 2; if (ahora >= o.atkEn) { o.atkEn = ahora + 2000; this.golpePieza(o, muroG.pz, ahora); }
          return;
        }
        o.st = 1; return;
      }
      const g = this.metaAsaltoCentro(o); if (g) o.ry = Math.atan2(g.x - o.x, g.z - o.z);
      if (o.st !== 2) o.atkEn = Math.max(o.atkEn || 0, ahora + AVISO_MON_MS);
      o.st = 2;
      if (ahora >= o.atkEn) { o.atkEn = ahora + 2000; this.golpeMuro(o, ahora); }   // ASALTO.golpeMs
      return;
    }
    // Acabo la revancha sin que nadie lo rematara: vuelve a casa y se cura como siempre.
    if (o.revancha && ahora >= o.revancha.hasta) { o.revancha = null; if (!o.vuelve && !o.persiste && o.hp > 0 && o.hp < o.max) o.vuelve = true; }
    if (o.vuelve) {
      o.st = 1;
      o.pzjProx = 0;   // la proxima pelea empieza otra vez sin pisoton inmediato
      o.espProx = 0; o.saltoProx = 0;
      const herido = o.revancha && ahora < o.revancha.hasta;   // revancha: sigue herido 90 s
      if (!herido) o.fase = 0; o.furia = 0;   // con revancha conserva la Fase 2: no la reanuncia en casa
      if (!o.persiste && !herido) o.hp = Math.min(o.max, o.hp + o.max * 0.15 * dt);   // se cura visiblemente al irse
      if (mover(casa.x, casa.z, velC * 1.3) < 0.5) {
        o.vuelve = false; o.st = 0;
        // El jefe mundial conserva el daño (y su credito para el premio).
        // Revancha: se guarda el daño del novato; si otro lo remata, igual cobra su parte.
        if (!o.persiste) { if (!herido) o.hp = o.max; const mioR = o.revancha ? o.dano.get(o.revancha.pid) : 0; o.dano.clear(); if (mioR) o.dano.set(o.revancha.pid, mioR); o.amen.clear(); o.iniCombate = 0; }
        if (o.cueva && o.jefe) this.reiniciarJefeCueva(o);
      }
      return;
    }
    // En la cueva son centinelas: no pasean (asi no se meten en la roca).
    if (enC) { o.st = 0; return; }
    // Paseo tranquilo por el campamento.
    if (!o.destino || ahora >= o.paseo) {
      if (Math.random() < 0.5) o.destino = { x: o.hx + rnd(-7, 7), z: o.hz + rnd(-7, 7) };
      o.paseo = ahora + rnd(3000, 7000);
    }
    if (o.destino) { o.st = mover(o.destino.x, o.destino.z, 1.4) > 0.1 ? 1 : 0; if (!o.st) o.destino = null; }
    else o.st = 0;
  },


  // ── HABILIDADES DE CLASE ──
  // Las mismas de HABS (data.js) con sus costes, recargas, GCD, lanzamientos
  // y efectos; solo cambian las distancias: el 2D media en pixeles en una
  // linea y aqui son metros en el plano (rango / 17; el cuerpo a cuerpo usa
  // el alcance del arma).
  // Arquetipo de IA (mmo/js/combate3d.js): presas de campamento de Nv 8+ y élites con afijo. Ni jefes, ni cueva, ni asedio.
  arq3d(o) {
    if (o.arq !== undefined) return o.arq;
    const elite = !!(o.ex3 && o.ex3.af);
    o.arq = o.jefe || o.cueva || o.i3 || o.asedio || o.guardian || o.mundial3 || (o.nv || 0) < ARQ_NIVEL_MIN || !(o.campo >= 0 || elite) ? null : (ARQUETIPOS[o.k] || (elite ? 'barredor' : null));
    return o.arq;
  },
  // Remate: ciertas habilidades pegan mas a un enemigo aturdido, enraizado o silenciado
  // (una vez por estado; mas si el estado lo puso otro jugador). Marca el evento con rm.
  remate3d(s, h, o, ev) {
    if (!REMATES[h.id] || !o || o.muere) return 1;
    for (const a of ESTADOS_REMATE) {
      const au = this.auraMon(o, a);
      if (!au || au.rem) continue;
      au.rem = 1;
      const ajeno = !!(au.de && au.de !== s.id);
      ev.rm = ajeno ? 2 : 1;
      return ajeno ? SINERGIA_X : REMATE_X;
    }
    return 1;
  },
  metros(px, s) {
    if (px === MELEE) { const arma = armaDe(s.c); return MELEE / 33 * Math.min(2, arma.lejos ? 1 : arma.alcance || 1) + 0.6; }
    return px / 17;
  },
  enemigo3d(s, tg, rango, min) {
    const W = this.iniciar3d();
    const ok = o => o && !o.muere && !o.vuelve && dist(o, s.p) <= rango + (o.jefe ? 1.2 : 0.4) && (!min || dist(o, s.p) >= min) && (!s.i3 || vistaCueva(s.p.x, s.p.z, o.x, o.z));
    if (typeof tg === 'number' && tg > 0) { const o = W.mons.get(tg); return ok(o) && mismo(o, s) ? o : null; }
    let mejor = null, md = Infinity;
    for (const o of W.mons.values()) { if (!ok(o) || !mismo(o, s)) continue; const d = dist(o, s.p); if (d < md) { md = d; mejor = o; } }
    return mejor;
  },
  // Curas, escudos y resurreccion: nunca al rival del duelo ni a la otra faccion en el Abismo.
  hostil3d(s, a) {
    const d = this.rivalDuelo && this.rivalDuelo(s);
    if (d && d.id === a.id) return true;
    // Tampoco a quien esta en duelo con otro: un tercero no ayuda a un duelista.
    if (a !== s && this.rivalDuelo) { const da = this.rivalDuelo(a); if (da && da.id !== s.id) return true; }
    return !!(a.c && a !== s && (this.enemigoFaccion(s, a) || (s.c.faccion && a.c.faccion && s.c.faccion !== a.c.faccion && enAbismo(s.p.x) && enAbismo(a.p.x))));
  },
  aliado3d(s, tg, rango, muerto) {
    if (typeof tg !== 'number' || tg <= 0 || tg === s.id) {
      if (!muerto) return s;
      return this.sesiones3d().find(a => a !== s && a.muerto && mismo(a, s) && !this.hostil3d(s, a) && dist(a.p, s.p) <= rango) || null;
    }
    const a = this.sesiones.get(tg);
    if (!a || !a.c || !a.m3 || !!a.muerto !== !!muerto) return null;
    if (this.hostil3d(s, a)) return muerto ? null : s;   // sobre un enemigo, la cura vuelve a uno mismo
    return mismo(a, s) && dist(a.p, s.p) <= rango ? a : null;
  },
  aliadosCerca3d(s, radio) { return this.sesiones3d().filter(a => !a.muerto && mismo(a, s) && !this.hostil3d(s, a) && dist(a.p, s.p) <= radio); },

  hab3d(s, m) {
    const c = s.c;
    const h = habPorId(m.id);
    if (!h || h.clase !== c.clase || s.muerto) return;
    if (s.h > 4) return this.no(s, 'Aterriza para combatir.');
    if (c.nivel < h.nv) return this.no(s, `Aprendes ${h.nombre} a nivel ${h.nv}.`);
    if (this.aura(s, 'bloque')) return;
    if (this.aura(s, 'aturdido')) return this.no(s, 'Estás aturdido.');
    const ahora = Date.now();
    if (s.cast) return this.no(s, 'Ya estás lanzando otro hechizo.');
    if (ahora < (s.cdHab[h.id] || 0)) return this.no(s, `${h.nombre} todavía no está lista.`);
    if (h.gcd !== false && ahora < (s.gcdHasta || 0) - JITTER_MS) return this.enviar(s, { t: 'habNo', id: h.id });
    const costo = costoHab(h, s.st.recMax, s.c.espec, s.c.arma);
    if (s.rec < costo) return this.no(s, `No tienes suficiente ${RECURSOS[CLASES[c.clase].recurso].nombre.toLowerCase()}.`);
    let obj = null;
    const tg = m.tg | 0;
    if (h.obj === 'enemigo' && m.tp) {
      // Contra el rival de un duelo (solo habilidades de un objetivo).
      const t = this.rival3d(s, m.tp | 0);
      if (!t) return this.no(s, 'No puedes atacar a ese jugador.');
      if (h.radio || h.area) return this.no(s, 'Contra jugadores solo valen las habilidades de un objetivo.');
      if (dist(s.p, t.p) > this.metros(h.rango, s) + 0.5) return this.no(s, 'Tu rival está fuera de alcance.');
      if (h.min && dist(s.p, t.p) < h.min / 17) return this.no(s, 'Estás demasiado cerca.');
      if (h.id === 'eviscerar' && !(s.combo > 0)) return this.no(s, 'Necesitas puntos de combo (usa Puñalada Rápida).');
      if (h.bajo && t.hp / t.st.maxHp > h.bajo) return this.no(s, 'Solo funciona con enemigos casi muertos.');
      this.desmontar(s);
      if (h.gcd !== false) s.gcdHasta = Math.max(ahora, s.gcdHasta || 0) + GCD_MS;
      if (h.cast) {
        s.cast = { h: h.id, fin: ahora + h.cast, tg: t.id, tk: 'd' };
        this.aCerca3d({ x: s.p.x, z: s.p.z, i3: s.i3 }, { t: 'cast', p: s.id, id: h.id, ms: h.cast, tg: t.id });
        return;
      }
      return this.habDuelo(s, h, t);
    }
    if (h.obj === 'enemigo') {
      obj = this.enemigo3d(s, tg, this.metros(h.rango, s), h.min ? h.min / 17 : 0);
      if (!obj) {
        const cerca = h.min && this.enemigo3d(s, tg, h.min / 17);
        return this.no(s, cerca ? 'Estás demasiado cerca.' : 'No hay ningún enemigo al alcance.');
      }
      if (h.bajo && obj.hp / obj.max > h.bajo) return this.no(s, 'Solo funciona con enemigos casi muertos.');
      if (h.id === 'polimorfia' && obj.jefe) return this.no(s, 'Los jefes no se pueden convertir en llamita.');
    } else if (h.obj === 'aliado') {
      obj = this.aliado3d(s, m.tp | 0, this.metros(h.rango, s), false);
      if (!obj) return this.no(s, 'Tu aliado está demasiado lejos.');
      if (h.id === 'escudo_poder' && this.aura(obj, 'almaDebil')) return this.no(s, 'Ese aliado no puede recibir otro escudo todavía (Alma Debilitada).');
    } else if (h.obj === 'muerto') {
      obj = this.aliado3d(s, m.tp | 0, this.metros(h.rango, s) + 2, true);
      if (!obj) return this.no(s, 'Acércate a un aliado caído para resucitarlo.');
    }
    if (h.id === 'eviscerar' && !(s.combo > 0)) return this.no(s, 'Necesitas puntos de combo (usa Puñalada Rápida).');
    if (h.id === 'sigilo') {
      if (this.aura(s, 'sigilo')) { this.quitarAura(s, 'sigilo'); return; }
      if (ahora - (s.combateT || 0) < 5000) return this.no(s, 'No puedes entrar en sigilo en pleno combate.');
    }
    this.desmontar(s);
    if (h.gcd !== false) s.gcdHasta = Math.max(ahora, s.gcdHasta || 0) + GCD_MS;
    if (h.cast) {
      s.cast = { h: h.id, fin: ahora + h.cast, tg: obj ? obj.id : 0, tk: h.obj === 'enemigo' ? 'm' : 'p' };
      this.aCerca3d({ x: s.p.x, z: s.p.z, i3: s.i3 }, { t: 'cast', p: s.id, id: h.id, ms: h.cast, tg: obj ? obj.id : 0 });
      return;
    }
    this.aplicar3d(s, h, obj);
  },

  // Al terminar el lanzamiento se vuelve a comprobar objetivo y recurso.
  finCast3d(s) {
    const ca = s.cast;
    s.cast = null;
    const h = habPorId(ca.h);
    if (ca.tk === 'd') {
      // Lanzamiento contra el rival de un duelo.
      const riv = this.rival3d(s, ca.tg);
      const ok = riv && !s.muerto && dist(s.p, riv.p) <= this.metros(h.rango, s) + 3.5 && s.rec >= costoHab(h, s.st.recMax, s.c.espec, s.c.arma);
      this.aCerca3d({ x: s.p.x, z: s.p.z, i3: s.i3 }, { t: 'castFin', p: s.id, ok: !!ok });
      if (ok) this.habDuelo(s, h, riv); else if (!s.muerto) this.no(s, 'Tu rival ya no está al alcance.');
      return;
    }
    let obj = null;
    if (h.obj === 'enemigo') {
      const o = this.iniciar3d().mons.get(ca.tg);
      obj = o && !o.muere && dist(o, s.p) <= this.metros(h.rango, s) + 3.5 ? o : null;
    } else if (h.obj === 'aliado' || h.obj === 'muerto') {
      const a = ca.tg === s.id ? s : this.sesiones.get(ca.tg);
      // Se vuelve a mirar si es hostil (pudo empezar un duelo durante el lanzamiento).
      obj = a && a.c && a.m3 && !!a.muerto === (h.obj === 'muerto') && (a === s || (mismo(a, s) && !this.hostil3d(s, a) && dist(a.p, s.p) <= this.metros(h.rango, s) + 3.5)) ? a : null;
    }
    const necesita = h.obj === 'enemigo' || h.obj === 'aliado' || h.obj === 'muerto';
    if (s.muerto || (necesita && !obj) || s.rec < costoHab(h, s.st.recMax, s.c.espec, s.c.arma)) {
      this.aCerca3d({ x: s.p.x, z: s.p.z, i3: s.i3 }, { t: 'castFin', p: s.id, ok: false });
      if (!s.muerto) this.no(s, necesita && !obj ? 'El objetivo ya no está al alcance.' : 'No tienes suficiente recurso.');
      return;
    }
    this.aCerca3d({ x: s.p.x, z: s.p.z, i3: s.i3 }, { t: 'castFin', p: s.id, ok: true });
    this.aplicar3d(s, h, obj);
  },

  // Daño de jugador a monstruo con todos los modificadores del 2D.
  // Debilidad por tipo de daño (solo monstruos): ×1,3 y, la primera vez por
  // especie, se descubre en el bestiario con un poco de oro.
  debil3d(s, o, tipo) {
    const M = o && MONSTRUOS[o.k];
    if (!tipo || !M || !M.debil || M.debil !== tipo || !s || !s.c) return false;
    const c = s.c;
    c.bestD = c.bestD || {};
    if (!c.bestD[o.k]) {
      c.bestD[o.k] = 1;
      const oro = Math.max(10, Math.round(premioBestiario(M.nivel || 1, 0) * 0.5));
      c.oro += oro;
      s.sucio = true;
      this.enviar(s, { t: 'toast', m: `🔎 Descubriste: ${M.nombre} es débil a ${tipo} ${DEBIL_EMO[tipo] || ''} (+${oro.toLocaleString('es', { useGrouping: 'always' })} oro)`, ok: true });
      this.yoLuego(s, true);
    }
    return true;
  },

  pegar3d(s, o, mult, amen, tipo, basico) {
    if (!o || o.muere) return null;
    const ahora = Date.now();
    let k = this.armaMult(s, o, basico);
    const w = this.debil3d(s, o, tipo);
    if (this.aura(s, 'sigilo')) { k *= 2; this.quitarAura(s, 'sigilo'); if (s.c.clase === 'picaro') this.sumarCombo(s, 2); }
    if (w) k *= 1.3;
    const critEsq = ahora < (s.esqCrit || 0);   // esquiva perfecta: el siguiente golpe es critico seguro
    if (critEsq) s.esqCrit = 0;
    const crit = critEsq || Math.random() < s.st.crit;
    const forja = multArma(s.c);
    const dmg = Math.max(1, Math.round(s.st.atk * mult * forja * rnd(0.9, 1.1) * (crit ? 1.8 : 1)
      * (ahora < s.fuego ? 1.5 : 1) * (this.aura(s, 'grito') ? 1.1 : 1) * (this.elixir(s, 'elixirF') ? 1.1 : 1) * (this.elixir(s, 'sudado') ? 1.05 : 1) * k));
    const real = this.danar3d(o, this.mitigar(s, o, dmg), s);
    this.armaTras(s, o, real, basico); this.mecEspinas(s, o, real);
    if (amen && amen !== 1) o.amen.set(s.id, (o.amen.get(s.id) || 0) + real * (amen - 1));
    return w ? [o.id, real, crit ? 1 : 4, 1] : [o.id, real, crit ? 1 : 4];
  },

  aplicar3d(s, h, obj) {
    const ahora = Date.now();
    const c = s.c, cl = CLASES[c.clase];
    s.rec = Math.max(0, s.rec - costoHab(h, s.st.recMax, s.c.espec, s.c.arma));
    if (cl.recurso === 'mana' && h.costo) s.gastoT = ahora;
    const cdReal = h.cd ? Math.round(h.cd * (1 - talento(c, 'celeridad'))) : 0;
    if (cdReal) s.cdHab[h.id] = ahora + cdReal;
    const W = this.iniciar3d();
    const golpes = [];
    const ev = { t: 'hb', p: s.id, id: h.id, h: golpes };
    if (obj) { ev.tg = obj.id; ev.tk = h.obj === 'enemigo' ? 'm' : 'p'; }
    const vivos = () => [...W.mons.values()].filter(o => !o.muere && mismo(o, s));
    const g = x => { if (x) golpes.push(x); return x; };
    const sp = this.especDe(s);
    const mh = (sp && sp.hab && sp.hab[h.id]) || 1;
    const pegar = (o, mult, amen) => this.pegar3d(s, o, mult * mh * this.remate3d(s, h, o, ev), amen, TIPO_HAB[h.id]);
    const radio = h.radio ? h.radio / 17 : 0;
    switch (h.id) {
      // Golpe del Puma: cuesta Ira, asi que pega mas que el basico (3.6 x arma): 3 x 1.6 x arma.
      case 'golpe_heroico': g(pegar(obj, h.mult * 1.6 * (armaDe(c).dano || 1), h.amenaza)); break;
      case 'ejecutar': case 'castigo': case 'bola_fuego':
        g(pegar(obj, h.mult, h.amenaza)); break;
      case 'carga': {
        // Aparece junto al objetivo (embestida).
        const dx = obj.x - s.p.x, dz = obj.z - s.p.z, d = Math.hypot(dx, dz) || 1;
        let cx = obj.x - dx / d * 1.6, cz = obj.z - dz / d * 1.6;
        // En el Abismo, nunca sobre el vacio: el punto mas cercano al monstruo que este en su isla.
        if (!s.i3 && enAbismo(cx) && !islaEn(cx, cz)) {
          let ok = false;
          for (let k = 1.3; k >= 0.1; k -= 0.3) { const px = obj.x - dx / d * k, pz = obj.z - dz / d * k; if (islaEn(px, pz)) { cx = px; cz = pz; ok = true; break; } }
          if (!ok) { cx = obj.x; cz = obj.z; }
        }
        if (s.i3 && !caminable(cx, cz, 0.4)) {
          let ok = false;
          for (let k = 1.6; k <= d; k += 0.5) { const px = obj.x - dx / d * k, pz = obj.z - dz / d * k; if (caminable(px, pz, 0.4)) { cx = px; cz = pz; ok = true; break; } }
          if (!ok) { cx = s.p.x; cz = s.p.z; }
        }
        s.p = { x: cx, z: cz }; s.movBud = undefined;
        this.enviar(s, { t: 'tp3', x: r1(s.p.x), z: r1(s.p.z), carga: 1 });
        s.rec = Math.min(100, s.rec + h.genera);
        g(pegar(obj, 0.6, 2));
        if (!obj.muere && !obj.jefe) this.ponerAuraMon(obj, 'aturdido', h.aturde, { de: s.id });
        else if (!obj.muere) ev.inm = 1;   // los jefes no se aturden: el cliente lo dice («Inmune»)
        break;
      }
      case 'provocar': {
        const max = Math.max(0, ...obj.amen.values());
        obj.amen.set(s.id, max * 1.1 + 30);
        obj.obj = s.id;
        this.ponerAuraMon(obj, 'provoca', 3000, { sid: s.id });
        break;
      }
      case 'torbellino': case 'abanico': case 'estallido': case 'llamarada':
        for (const o of vivos()) if (dist(o, s.p) <= radio + 0.6) g(pegar(o, h.mult, h.amenaza));
        if (h.combo && golpes.length) this.sumarCombo(s, h.combo);
        if (h.curaPor && golpes.length) this.curar(s, s, s.st.atk * h.curaPor * Math.min(golpes.length, h.curaMax));   // v490: el Estallido también cura en el 3D
        break;
      case 'terremoto':
        for (const o of vivos()) if (dist(o, s.p) <= radio + 0.6 && g(pegar(o, h.mult, h.amenaza)) && !o.muere && !o.jefe) this.ponerAuraMon(o, 'aturdido', h.aturde, { de: s.id });
        break;
      case 'nube_veneno':
        for (const o of vivos()) if (dist(o, s.p) <= radio + 0.6 && g(pegar(o, h.mult)) && !o.muere) this.envenenarHab(s, o, h, mh);
        if (golpes.length) this.sumarCombo(s, h.combo);
        break;
      case 'grito': for (const a of this.aliadosCerca3d(s, radio)) this.ponerAura(a, 'grito', h.dura); break;
      case 'muro': this.ponerAura(s, 'muro', h.dura); break;
      case 'misiles': for (let i = 0; i < h.golpes; i++) g(pegar(obj, h.mult / h.golpes)); break;
      case 'nova':
        for (const o of vivos()) {
          if (dist(o, s.p) > radio + 0.6) continue;
          g(pegar(o, h.mult));
          if (!o.muere) this.ponerAuraMon(o, 'raiz', (o.jefe ? h.raiz * 0.4 : h.raiz) * ((sp && sp.raiz) || 1), { de: s.id });
        }
        break;
      case 'polimorfia': this.ponerAuraMon(obj, 'oveja', h.dura); break;
      case 'evocacion': s.rec = Math.min(s.st.recMax, s.rec + s.st.recMax * 0.6); break;
      case 'bloque': this.ponerAura(s, 'bloque', h.dura); break;
      case 'meteoros': for (const o of vivos()) if (dist(o, s.p) <= radio) g(pegar(o, o.jefe ? h.multJefe : h.mult)); break;
      case 'sanar': this.curar(s, obj, s.st.atk * h.cura); break;
      case 'escudo_poder': {
        const abs = Math.round(s.st.atk * h.absorbe * ((sp && sp.cura) || 1) * (1 + talento(c, 'sanacion')));
        this.ponerAura(obj, 'escudoPoder', h.dura, { abs, de: s.id });
        this.ponerAura(obj, 'almaDebil', 12000);
        break;
      }
      case 'dolor': {
        const wD = this.debil3d(s, obj, TIPO_HAB.dolor);   // sombra: ×1,3 a quien le teme
        const tick = Math.max(1, Math.round(s.st.atk * h.mult * mh / 5 * multArma(c) * (wD ? 1.3 : 1)));
        // Relanzarlo renueva la duracion pero no atrasa el siguiente tick (antes, repetido, nunca hacia daño).
        const prevD = obj.au && obj.au.dolor && obj.au.dolor.hasta > ahora ? obj.au.dolor.prox : 0;
        this.ponerAuraMon(obj, 'dolor', h.dura, { de: s.id, tick, prox: prevD || ahora + 3000, w: wD ? 1 : 0 });
        obj.amen.set(s.id, (obj.amen.get(s.id) || 0) + tick);
        obj.dano.set(s.id, (obj.dano.get(s.id) || 0) + 1);
        if (!obj.obj) obj.obj = s.id;
        s.combateT = ahora;
        break;
      }
      case 'renovar': { const prevR = obj.au && obj.au.renovar && obj.au.renovar.hasta > ahora ? obj.au.renovar.prox : 0; this.ponerAura(obj, 'renovar', h.dura, { de: s.id, cura: Math.round(s.st.atk * h.cura / 4), prox: prevR || ahora + 3000 }); break; }
      case 'rezo': for (const a of this.aliadosCerca3d(s, radio)) this.curar(s, a, s.st.atk * h.cura); break;
      case 'supresion': this.ponerAura(obj, 'supresion', h.dura); break;
      case 'resurreccion': this.resucitar(obj, s); break;
      // En 3D el golpe basico vale 3,6 por segundo: el Siniestro (40 de energia) pega mas que el.
      case 'siniestro': if (g(pegar(obj, h.mult * 1.6, h.amenaza))) this.sumarCombo(s, h.combo); break;
      case 'eviscerar': { const cp = s.combo || 0; s.combo = 0; g(pegar(obj, h.mult + h.porCombo * cp)); s.combo = 0; ev.cp = cp; break; }   // desde Sigilo no deja combos gratis
      case 'sigilo': this.ponerAura(s, 'sigilo', 0); break;
      case 'patada': case 'zurrar': case 'contrahechizo': case 'silencio':
        g(pegar(obj, h.mult));
        if (!obj.muere) this.ponerAuraMon(obj, 'silencio', h.interrumpe, { de: s.id });
        break;
      case 'evasion': this.ponerAura(s, 'evasion', h.dura); break;
      case 'desvanecer':
        for (const o of W.mons.values()) { o.amen.delete(s.id); if (o.obj === s.id) { o.obj = 0; o.vuelve = true; } if (o.au.provoca && o.au.provoca.sid === s.id) delete o.au.provoca; }
        s.combateT = 0;
        this.ponerAura(s, 'sigilo', 0);
        break;
    }
    const robo = ((SKINS[c.skin] || {}).buffs || {}).robo || 0;
    if (robo) s.hp = Math.min(s.st.maxHp, s.hp + golpes.reduce((a, x) => a + x[1], 0) * robo);
    if (ahora - (s.combateT || 0) < 5000) this.progresoTarea(s, 'hab');
    s.sucio = true;
    this.aCerca3d({ x: s.p.x, z: s.p.z, i3: s.i3 }, ev);
    if (cdReal) this.enviar(s, { t: 'cd', id: 'h_' + h.id, hasta: cdReal });
  },

  // Cada jugador recibe a los demas jugadores y los monstruos que tiene cerca.
  // Los monstruos nuevos llegan con sus datos completos (n); los que salen
  // de la vista, en q.
  fotos3d(W, jugadores, ahora = Date.now()) {
    // Cada uno ve a los de su misma instancia y a menos de VISTA_PJ (los de su
    // grupo, siempre); al entrar en vista se presentan con pj3.
    // Cada fila se serializa una sola vez; los vecinos salen de una rejilla
    // de CELDA_PJ m (antes, todos contra todos: picos de 200 ms con 300).
    const fila = new Map(), rejilla = new Map(), porId = new Map();
    // Clave numerica de celda (instancia, columna, fila): sin crear textos en el bucle.
    const clave = (i3, cx, cz) => (i3 || 0) * 1e8 + (cx + 5000) * 1e4 + (cz + 5000);
    const celda = (i3, x, z) => clave(i3, Math.floor(x / CELDA_PJ), Math.floor(z / CELDA_PJ));
    for (const s of jugadores) {
      fila.set(s.id, JSON.stringify([s.id, r1(s.p.x), r1(s.p.z), Math.round((s.ry || 0) * 100) / 100, s.a | 0, Math.ceil(s.hp), s.st.maxHp, s.muerto ? 1 : 0, s.h ? r1(s.h) : 0]));
      porId.set(s.id, s);
      const k = celda(s.i3, s.p.x, s.p.z), l = rejilla.get(k);
      if (l) l.push(s); else rejilla.set(k, [s]);
    }
    const R = Math.ceil(SALE_PJ / CELDA_PJ), par = Math.floor(W.foto / FOTO_CADA) & 1;
    // Los monstruos, en la misma rejilla y con su fila serializada una vez.
    const rejM = new Map(), filaM = new Map(), RM = Math.ceil(VISTA_MON / CELDA_PJ);
    for (const o of W.mons.values()) {
      const k = celda(o.i3, o.x, o.z), l = rejM.get(k);
      if (l) l.push(o); else rejM.set(k, [o]);
    }
    for (const s of jugadores) {
      const antes = s.vistosP || new Set(), veoP = new Set(), pj = [];
      // Fijos (siempre, a cualquier distancia en su instancia): el grupo, el
      // rival de duelo y con quien cruzo golpes de PvP en los ultimos 15 s.
      const fijos = new Set();
      const g = this.grupoDe(s);
      if (g) for (const x of this.sesionesGrupo(g)) if (porId.has(x.id) && mismo(x, s)) fijos.add(x.id);
      const d = this.rivalDuelo && this.rivalDuelo(s);
      if (d && porId.has(d.id) && mismo(d, s)) fijos.add(d.id);
      if (s.cruceP) for (const [id, t] of s.cruceP) {
        if (ahora - t > CRUCE_MS) s.cruceP.delete(id);
        else if (porId.has(id) && mismo(porId.get(id), s)) fijos.add(id);
      }
      fijos.delete(s.id);
      // Vecinos por cercania; los que ya se veian tienen preferencia (sin parpadeo en el tope).
      const cand = [];
      const cx = Math.floor(s.p.x / CELDA_PJ), cz = Math.floor(s.p.z / CELDA_PJ);
      for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) {
        const l = rejilla.get(clave(s.i3, cx + i, cz + j));
        if (l) for (const x of l) {
          if (x === s || fijos.has(x.id)) continue;
          const ya = antes.has(x.id), dx = dist(x.p, s.p);
          if (dx > (ya ? SALE_PJ : VISTA_PJ)) continue;
          cand.push([x, dx, ya, ya ? dx - 30 : dx]);
        }
      }
      const cupo = Math.max(0, TOPE_PJ - fijos.size);
      if (cand.length > cupo) { cand.sort((a, b) => a[3] - b[3]); cand.length = cupo; }
      const ver = (x, ya, lejos) => {
        veoP.add(x.id);
        if (!ya) this.enviar(s, { t: 'pj3', p: this.info3d(x) });
        // Los lejanos ya presentados llegan una foto si y otra no (repartidos por id).
        if (!ya || !lejos || ((x.id + par) & 1)) pj.push(fila.get(x.id));
      };
      veoP.add(s.id); pj.push(fila.get(s.id));
      for (const id of fijos) ver(porId.get(id), antes.has(id), false);
      for (const [x, dx, ya] of cand) ver(x, ya, dx > LEJOS_PJ);
      s.vistosP = veoP;
      const ms = [], n = [], q = [];
      const ve = new Set();
      for (let i = -RM; i <= RM; i++) for (let j = -RM; j <= RM; j++) {
        const l = rejM.get(clave(s.i3, cx + i, cz + j));
        if (l) for (const o of l) {
          const dm = dist(o, s.p);
          if (dm > VISTA_MON) continue;
          ve.add(o.id);
          if (!s.vistos.has(o.id)) n.push({ id: o.id, k: o.k, nv: o.nv, x: r1(o.x), z: r1(o.z), hp: Math.ceil(o.hp), mx: o.max, j: o.jefe ? 1 : 0, mu: o.mundial3 || o.guardian ? 1 : undefined, ra: o.ex3 && o.ex3.nom ? o.ex3.nom : undefined, ti: o.ex3 && o.ex3.ti ? o.ex3.ti : undefined, af: o.ex3 && o.ex3.af ? o.ex3.af : undefined, fi: o.fi || (o.ex3 && o.ex3.fi) || undefined, iv: o.ex3 && o.ex3.ev ? 1 : undefined, la: o.ex3 && o.ex3.ladron ? 1 : undefined, aq: this.arq3d(o) || undefined, noct: o.noct && esNoche(ahora) ? 1 : undefined, an: o.anc ? 1 : undefined });
          else {
            // Lejanos tranquilos ya presentados: una foto si y otra no (repartidos por id).
            if (dm > 50 && o.obj !== s.id && !o.jefe && !o.muere && o.st !== 3 && ((o.id + par) & 1)) continue;
            let fm = filaM.get(o.id);
            if (!fm) filaM.set(o.id, fm = JSON.stringify(o.obj && !o.muere ? [o.id, r1(o.x), r1(o.z), Math.round(o.ry * 100) / 100, Math.ceil(o.hp), o.st, o.obj] : [o.id, r1(o.x), r1(o.z), Math.round(o.ry * 100) / 100, Math.ceil(o.hp), o.muere ? 3 : o.st]));
            ms.push(fm);
          }
        }
      }
      for (const id of s.vistos) if (!ve.has(id)) q.push(id);
      s.vistos = ve;
      // Las filas de jugadores van ya serializadas: se pegan sin volver a pasar por JSON.
      const resto = JSON.stringify({ n: n.length ? n : undefined, q: q.length ? q : undefined, hp: Math.ceil(s.hp), rec: Math.round(s.rec || 0), cb: s.combo || 0 });
      this.enviar(s, '{"t":"s3","ts":' + ahora + ',"p":[' + pj.join(',') + '],"m":[' + ms.join(',') + '],' + resto.slice(1));
    }
  },
};
