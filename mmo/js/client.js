// ═══════════════════════════════════════════════════════
// DUENDE QUEST ONLINE — cliente
// Dibuja el mundo, mueve al propio duende (respuesta inmediata) y le habla al
// servidor (functions/mmo/world.js) por WebSocket. Todo lo que da o quita
// algo (daño, oro, experiencia, compras) lo decide el servidor.
// ═══════════════════════════════════════════════════════
import {
  VH, SUELO, FIS, HOJAS, MONSTRUOS, MAPAS, SKINS, precioOro, anotarMisSkins, ARMAS, PODERES, ATAQUE_CD_MS, ALCANCE_BASE, MISIONES, HISTORIA_N, JEFE_ALTO, DIARIA,
  statsMonstruo, sueloEn, zonaDe, premioDiaria, FORJA_MAX, costoForja, multForja,
  nombreMon, RANURAS, RAREZAS, RAREZAS_MASCOTA, MISTICAS, mascotaViaja, BOLSA_MAX, nombreItem, iconoItem, precioVenta, costoReforja, textoBonos, LOGROS, temporadaDe, TEMPORADAS, TEMP_DIAS, premioDiaFiesta, esNochebuena, diaFiesta, diasFiesta, TINTES, MASCOTAS, NOVEDADES, PASE, premioPase, ambulanteActivo, ambulanteOferta, semanaUTC, GESTOS, horaFelizTiempos, CHICHA, CONJUNTOS, piezasConjunto, textoConjunto, LOGIN_PREMIOS, multLogin, diaRacha, semanaRacha, multSemanaRacha, premioRacha, NIVEL_MAX, NIVEL_FIN, DESAFIO_MAX, multDesafio, AFIJOS, afijosSemana, DES_SEM_MIN, premioDesSem, BOVEDA_UMBRALES, opcionesBoveda,
  MTON_POR_TON, RETIRO_MIN_MTON, MTON_NIVEL_MIN, WALLET_ESPERA_MS,
  RETIRO_MAX_MTON, RETIRO_CADA_MS, TOPE_DIARIO_PCT, PAQUETES, estrellasDe, solesDeStars, paqueteParaFaltante, ENTREGA, textoPagoRecibido, atencionAhora, precioLocal, ordenTienda, grupoPaquete, GRUPOS_TIENDA, PAGO_LOCAL, pagoLocalActivo, textoSoles,
  CLASES, RECURSOS, HABS, habsDe, habPorId, costoHab, costoCambioClase, GCD_MS, VARA, HOGAR_MS, FJ, FM, AURAS, MAZMORRAS, HERM_COSTO, HERM_NIVEL,
  ESPECS, ESPEC_NIVEL, especDe, MONTURAS, velMontura, MATERIALES, RECETAS, PESCA, pesqueroDe, climaDe, CLIMA, ESPECIES, premioEspecie, TORRE, atajoTorre, MODS_TORRE, HERM_COLORES, premioTorreSem, zonaDeNivel, progresoLogro, proximoMundial, mundialDe, HORA_FELIZ, EXPEDICION, premioExpedicion,
  TALENTOS, TALENTO_MAX, TALENTO_NIVEL, puntosTalento, talentosLibres, costoReinicioTalentos, talento, talentosSugeridos, BESTIARIO_HITOS, premioBestiario,
  premioAmigo, BANDA_MAX, BANDA_MONTURA, RUNAS, RUNA_NIVEL, RUNA_MAX, RUNA_PCT, costoRuna,
  GESTA_UMBRALES, GESTA_NOMBRES, GESTA_PUNTOS, GESTA_MIN, premioGesta,
  statsJugador,
  PIEDRA_X, costoViaje, tienePiedra, VERSION, waChicha, mesChicha,
  CAPTURA, nodosDe, RONDA,
} from './data.js?v=568';
import { vasijasDe } from './vasijas2d.js?v=568';   // vasijas rompibles de las zonas (v438)
import { ARTES, arteDe, tiñeArte, miraArte, estiloArte, ritmo, cupoMalla, cuadroMalla, siluetaCuadro } from './figura2d.js?v=568';   // monstruos con el arte del duende y animacion por malla (v450)
import { rigListo, moverRig, tintarRig } from './rig2d.js?v=568';   // monstruos con esqueleto (v549)
import { iniciarRegalo } from './regalo.js?v=568';
import * as vivo from '/js/vivo.js?v=568';   // inventario y botones vivos: resorte, brillo por rareza, vibracion (solo presentacion)
import { vecinosDe, encargoVecino, pedidoDia } from './vecinos2d.js?v=568';   // vecinos y encargos de las zonas (mundo vivo)
import { iniciarAvisoTg, escribirTgPendiente } from './avisotg.js?v=568';
import { marioneta, dibujarMarioneta, tiempoMuerto } from './marioneta.js?v=568';
import { fondoCielo, fondoMundo, fondoTono, fondoEstanque, fondoSombra, fondoFrente } from './fondo2d.js?v=568';
import { avisoTalentos } from '/js/talentos.js?v=568';
import { formCuenta, recordarInvitado } from '/js/cuenta.js?v=568';
import { authAparato, guardarAparato, falloAparato, tieneAparato, ottListo, avisoOtt, abrirNavegador, cerrarSesionTotal, unirCuentaWeb, respuestaUnir, nombrarAparato } from '/js/llave.js?v=568';
import { franjaInstalar } from '/js/instalar.js?v=568';   // «Añadir a pantalla de inicio» dentro del juego   // tu cuenta de Telegram en Chrome   // formulario de cuenta comun a todos los juegos (correo + contraseña)

import { NOVATO_NV, SECRETOS, RUNA_ZONAS, RUNAS2D, CHANCAY2D, HUACA2D, CLASE_FIJA_NV, claseFija } from './data.js?v=568';
import { GASTOS_DUENDE, MASCOTA_NV_MAX, skinVisible, armaDe, armaPara, textoArma, RZ_ARMA, waPedido } from './data.js?v=568';
import { ambienteDe } from './calendario.js?v=568';
import { LORE_ZONAS, LORE_MISIONES, LORE_MISIONES_FIN, capituloDe } from '/mundo/js/lore.js?v=568';   // la leyenda del Cantaro tambien en CLASSIC (v446)
import { fiestaFondo, fiestaFrente, gorroNpc } from './fiesta2d.js?v=568';   // fiestas del Perú: nieve, banderas, luces, trajes
import { crearComercio } from '/js/comercio-ui.js?v=568';
import { crearPase } from '/js/pase-ui.js?v=568';
import { crearExplorador, tocarHuayno } from '/js/explorador-ui.js?v=568';   // v484: diario del explorador, leyendas, capítulo y meta (lo mismo en ORIGINS)
import { DORMIR_MS, LEYENDAS, LEYENDA_IDS } from './leyendas.js?v=568';
import { crearCasaUI } from '/js/casa-ui.js?v=568';
import { crearTaller, dibujarArmaPropia } from '/js/armapropia-ui.js?v=568';   // v486: arma propia
import { verArmaPropia } from './armapropia.js?v=568';   // v485: la casa del duende
import { CASA_NIVELES, MUEBLES, ESTRUCTURAS, ESTRUCTURA_IDS, PATIO } from './casa.js?v=568';
//   // pase de temporada: dos pistas y retos (lo mismo en ORIGINS)   // tratos, Bloques de la Suerte, facción e infusión (lo mismo en ORIGINS)   // gastos en $DUENDE (los pinta js/mascotas-ui.js)
import { htmlMisticas, clicMisticas, HUEVO_SVG } from '/js/mascotas-ui.js?v=568';   // ventana de mascotas místicas (la misma en ORIGINS)
// Sin un toque del jugador Chrome bloquea la vibracion y lo apunta como error en la consola: se espera al primer toque.
try { const v0 = navigator.vibrate && navigator.vibrate.bind(navigator), ua = navigator.userActivation; if (v0 && ua && !navigator.__dqVib) { navigator.__dqVib = 1; navigator.vibrate = p => ua.hasBeenActive ? v0(p) : false; } } catch (e) {}

// Durante un despliegue puede llegar este JS con un HTML de la version
// anterior (y al reves): si falta un elemento, se usa uno suelto en vez de
// reventar al cargar y dejar la pantalla de carga colgada.
const $ = id => document.getElementById(id) || (() => { const e = document.createElement(id === 'mini' ? 'canvas' : 'div'); e.id = id; return e; })();
const A = '/assets/';
// localStorage puede no existir o lanzar (Safari privado, WebView con datos bloqueados):
// sin este envoltorio el modulo moria al cargar y la pantalla de carga quedaba colgada.
const LS = {
  getItem(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  setItem(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  removeItem(k) { try { localStorage.removeItem(k); } catch (e) {} },
};
// El HUD se repinta cada fotograma: tocar el DOM aunque el valor no cambie
// obliga al navegador a recalcular estilos 60 veces por segundo. Estas dos
// solo escriben cuando hay un cambio real.
function ponTxt(el, v) { if (el._t !== v) { el._t = v; el.textContent = typeof v === 'string' ? sinEmojiC(v) : v; } }
function ponCss(el, prop, v) { const k = '_c' + prop; if (el[k] !== v) { el[k] = v; el.style[prop] = v; } }
// Solo dentro de Telegram de verdad (app: TelegramWebviewProxy; web y escritorio: iframe).
// Fuera, el SDK llena initData con un #tgWebAppData ajeno pegado en un enlace.
// El SDK se baja solo dentro de Telegram (index.html, window.__tgListo): se espera aqui, antes de leerlo.
if (window.__tgListo) await window.__tgListo;
// Enlace «Jugar en el navegador» (?ott=): se canjea ANTES de identificarse, para entrar ya con la cuenta de Telegram (js/llave.js).
const ottRes = await ottListo;
const enTg = !!(window.TelegramWebviewProxy || window.parent !== window || (window.external && 'notify' in window.external));
const TG = enTg && window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData ? window.Telegram.WebApp : null;
// Modo anuncio (js/origen.js pone <html class="anuncio">): quien llega de Meta no ve
// mTON, wallet ni pagos SOL/$DUENDE. Solo se OCULTAN; nada del token cambia.
const modoAnuncio = () => { try { return !!(window.dqAnuncio && window.dqAnuncio()); } catch (e) { return false; } };
// SOL y TON en mayusculas: 'el sol' o la 'Fiesta del Sol' no son cripto.
const SIN_CRIPTO_RE = /\bSOL\b|\$DUENDE|mTON|\bTON\b|[Ww]allet|[Ss]olana|[Pp]hantom|[Ss]olflare|\b[Rr]etiros?\b/;
// Embudo de la carga (/js/origen.js → /mmo/ev): un aviso por paso y sesion. Sin origen.js no hace nada.
const paso = e => { try { if (window.dqPaso) window.dqPaso(e, 'classic'); } catch (er) {} };
let golpe1Ok = false;   // embudo: el primer 'atk' mandado (paso 'golpe1') va una sola vez
paso('carga_ini');
// Navegador interno de Facebook/Instagram/Messenger: se anota en el hola (D1 comparado en /mmostats).
const esIAB = !TG && /FBAN|FBAV|FB_IAB|Instagram|Messenger|musical_ly|BytedanceWebview|TikTok|trill|WhatsApp/i.test(navigator.userAgent);
// #r=<codigo de rescate> (el aviso de ORIGINS para pasar a Chrome; o la salida a CLASSIC si el 3D
// no carga, que conserva el hash): se borra de la URL al instante y se adopta el duende.
if (!TG) {
  const mr = /(?:^#|&)r=([A-Za-z0-9-]{32,40})(?:&|$)/.exec(location.hash);
  if (mr) {
    const c = mr[1].replace(/[^a-f0-9]/gi, '').toLowerCase();
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    let antes = ''; try { antes = localStorage.getItem('dq_mmo_tok') || ''; } catch (e) {}
    if (/^[a-f0-9]{32}$/.test(c) && antes !== c && (!/^[a-f0-9]{32}$/.test(antes) || confirm('En este navegador ya hay otro duende de invitado. ¿Jugar con el duende que traes? (el otro no se pierde: su código queda guardado aquí)'))) {
      try { if (antes) localStorage.setItem('dq_mmo_tok_previo', antes); localStorage.setItem('dq_mmo_tok', c); localStorage.removeItem('dq_mmo_nombre'); } catch (e) {}
      setTimeout(function avisar() { if (typeof yo !== 'undefined' && yo) aviso('🧳 Tu duende viajó contigo. ¡Sigue la aventura!', 'ok'); else setTimeout(avisar, 1000); }, 1500);
    }
  }
}
// Enlace directo a la tienda: /mmo/#premium o la Mini App con start_param=premium.
let tiendaAlEntrar = /(^#|&)premium(&|$)/.test(location.hash) || !!(TG && TG.initDataUnsafe && TG.initDataUnsafe.start_param === 'premium');
// Desde ORIGINS (#cuenta&volver=mundo): al entrar se abre la ventana de cuenta una vez; se limpia el hash y se conserva el de Telegram.
function cuentaAlEntrar() {
  if (!/(^#|&)cuenta(&|$)/.test(location.hash)) return;
  const resto = location.hash.slice(1).split('&').filter(p => p && p !== 'cuenta' && p !== 'volver=mundo').join('&');
  try { history.replaceState(history.state, '', location.pathname + location.search + (resto ? '#' + resto : '')); } catch (e) {}
  setTimeout(abrirCuenta, 600);
}
let viaTienda = 'npc';   // de donde se abrio la tienda: va en el pedido (hud, oro, npc o bot), solo informativo para el dueño
if (TG) {
  try { TG.ready(); TG.expand(); TG.disableVerticalSwipes && TG.disableVerticalSwipes(); TG.setHeaderColor && TG.setHeaderColor('#070c0b'); } catch (e) {}
  // Dentro de Telegram, "volver" cierra primero la ventana abierta (tienda,
  // equipo...) y, si no hay ninguna, lleva al hub de la Mini App.
  let atrasT = 0;   // sin ventanas: el primer toque de Atrás solo avisa, el segundo sale al menú
  const volver = () => {
    if (document.querySelector('#dq-regalo.on')) { try { regalo2.cerrar(); } catch (e) {} return; }
    if (document.querySelector('#dq-avtg.on')) { try { avisoTg2.cerrarAtras(); } catch (e) {} return; }
    const abierta = document.querySelector('.modal.on:not(#m-inicio):not(#m-muerte):not(#m-error)');
    if (abierta && abierta.id === 'm-sol') { aviso('Cierra el pago con ✕ (tus datos no se pierden).'); return; }
    if (abierta && !(abierta.id === 'm-clase' && yo && !yo.clase)) { cerrarModales(); return; }
    const ah = Date.now(); if (ah - atrasT > 2500) { atrasT = ah; aviso('Toca Atrás otra vez para salir al menú'); if (!vibOff()) try { TG.HapticFeedback.impactOccurred('light'); } catch (e) {} return; }
    location.href = '/telegram/index.html' + (location.hash || '');
  };
  try { TG.BackButton.show(); TG.BackButton.onClick(volver); } catch (e) {}
  const casa = document.querySelector('#botones a[href="/inicio/"]');
  if (casa) casa.href = '/telegram/index.html' + (location.hash || '');
  // El mundo 3D tambien necesita la sesion de Telegram (va en el hash).
  document.querySelectorAll('a[href="/mundo/"]').forEach(x => { x.href = '/mundo/' + (location.hash || ''); });
  // Y los enlaces al 3D que se pintan despues: al tocarlos se les pone el hash.
  const hashTg = location.hash || '';
  if (hashTg) document.addEventListener('click', ev => { const a = ev.target && ev.target.closest && ev.target.closest('a[href^="/mundo/"]'); if (a && !a.getAttribute('href').includes('#')) a.setAttribute('href', a.getAttribute('href') + hashTg); }, true);
}

// Aviso del mundo 3D al entrar, hasta que se visite una vez (el 3D guarda
// dq_visto3d) o se cierre en esta sesion.
function mostrarNuevo3d() {
  const c = $('nuevo3d'); if (!c) return;
  // Quien eligio 2D o tiene un movil debil / red lenta no recibe el empujon al 3D.
  if (/[?&]j=2d\b/i.test(location.search)) return;
  try { if (!(HTMLScriptElement.supports && HTMLScriptElement.supports('importmap'))) return; } catch (e) { return; }
  const cxr = navigator.connection;
  if ((typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 3) || (cxr && (cxr.saveData || (cxr.effectiveType && cxr.effectiveType !== '4g')))) return;
  let visto = false, cerrado = false;
  try { visto = !!localStorage.getItem('dq_visto3d'); cerrado = !!sessionStorage.getItem('dq_cerro3d'); } catch (e) {}
  if (visto || cerrado) return;
  // v557: tapa media pantalla, asi que solo sale en el pueblo, sin ventanas y con la mision 2 entregada; se quita al salir a cazar.
  if (!yo || antesMis2() || mapaId !== 'pueblo' || document.querySelector('.modal.on, #dq-regalo.on, #dq-avtg.on')) { clearTimeout(mostrarNuevo3d.t); mostrarNuevo3d.t = setTimeout(mostrarNuevo3d, 4000); return; }
  if (c.style.display === 'block') return;
  clearInterval(mostrarNuevo3d.fuera);
  mostrarNuevo3d.fuera = setInterval(() => { if (mapaId === 'pueblo' && c.style.display === 'block') return; clearInterval(mostrarNuevo3d.fuera); if (c.style.display === 'block') $('nuevo3d-no').click(); }, 1000);
  $('nuevo3d-ir').href = '/mundo/' + (location.hash || '');
  c.style.display = 'block';
  const v = c.querySelector('video');
  if (v) v.poster = '/assets/video/promo3d-poster.jpg';   // aqui y no en el HTML: quien no ve este aviso no lo descarga
  const cx = navigator.connection, lento = !!(cx && (cx.saveData || /2g/.test(cx.effectiveType || '')));
  if (v && !lento) { v.preload = 'auto'; v.play().catch(() => {}); }   // con ahorro de datos, solo el poster
  $('nuevo3d-no').onclick = () => { c.style.display = 'none'; if (v) v.pause(); try { sessionStorage.setItem('dq_cerro3d', '1'); } catch (e) {} };
}

// Telegram: al llegar a Nv 3 se pide permiso para que el bot pueda escribir
// (sin el, quien abrio el juego por un enlace nunca recibe los avisos de
// vuelta) y a Nv 5 se ofrece ponerlo en la pantalla de inicio. Una vez por
// dispositivo y solo si la version de Telegram lo admite.
let escribirTgT = 0;
function permisosTg(nv) {
  if (!TG || !TG.isVersionAtLeast) return;
  const visto = k => { try { return !!localStorage.getItem(k); } catch (e) { return true; } };
  const marcar = k => { try { localStorage.setItem(k, '1'); } catch (e) {} };
  try {
    // Antes de la ventana de Telegram, una tarjeta propia (avisotg.js): solo «Sí, avísame» la abre
    // y solo si acepta se marca. «Ahora no» = otra vez en 7 dias. Nunca en pelea ni con otra ventana.
    if (nv >= 3 && escribirTgPendiente() && TG.isVersionAtLeast('6.9') && TG.requestWriteAccess) {
      if (!escribirTgT) {
        let intentos = 0;
        const intentar = () => {
          escribirTgT = 0;
          if (!escribirTgPendiente()) return;
          let ocu = true; try { ocu = !yo || P.muerto || enCombate() || !pausaTg2() || document.hidden || !!document.querySelector('.modal.on, #dq-regalo.on'); } catch (e) {}
          if ((ocu || !avisoTg2.pedirPermiso()) && ++intentos < 8) escribirTgT = setTimeout(intentar, 15000);
        };
        escribirTgT = setTimeout(intentar, 15000);
      }
      return;
    }
    if (nv >= 5 && !visto('dq_tg_inicio') && TG.isVersionAtLeast('8.0') && TG.addToHomeScreen) {
      if (TG.checkHomeScreenStatus) TG.checkHomeScreenStatus(st => { if (st === 'unknown') return; marcar('dq_tg_inicio'); if (st === 'missed') TG.addToHomeScreen(); });
      else { marcar('dq_tg_inicio'); TG.addToHomeScreen(); }
    }
  } catch (e) {}
}

// Vibracion de Telegram en los momentos buenos (subir de nivel, logro,
// ganar un duelo): en la mini app se nota en la mano, como un juego nativo.
// Ajustes de ORIGINS -> Vibracion: 'off' la apaga tambien aqui.
// 'suave' quita los golpes repetidos (remate de cada caza) y deja los momentos buenos.
function vibModo() { try { return localStorage.getItem('dq3_vib') || 'normal'; } catch (e) { return 'normal'; } }
function vibOff() { return vibModo() === 'off'; }
// El golpe es un toque ligero (impacto), no un "logro": fuera de Telegram,
// un pulso corto en celulares, como mucho uno cada 70 ms.
let vibGolpeT = 0;
function vibrar(tipo) {
  if (vibOff()) return;
  if (tipo === 'golpe') {
    if (vibModo() === 'suave') return;
    if (TG && TG.HapticFeedback) { try { TG.HapticFeedback.impactOccurred('light'); } catch (e) {} return; }
    try {
      const ahora = performance.now();
      if (navigator.vibrate && ahora - vibGolpeT >= 70 && matchMedia('(pointer: coarse)').matches) { vibGolpeT = ahora; navigator.vibrate(8); }
    } catch (e) {}
    return;
  }
  if (TG && TG.HapticFeedback) try { TG.HapticFeedback.notificationOccurred(tipo || 'success'); } catch (e) {}
}

const TACTIL = matchMedia('(pointer: coarse)').matches || ('ontouchstart' in window && navigator.maxTouchPoints > 0);
// Inventario y botones vivos (js/vivo.js). Con el modo ligero (pocos FPS) se queda sin animaciones.
vivo.iniciar({ juego: '2d', ligero: () => ligero, tg: () => TG });
if (TACTIL) document.body.classList.add('tactil');
let chichaNvVisto = -1, chichaVerHasta = 0;
const colaAvisoMovil = [];   // aviso() es izada y puede llamarse antes que su seccion: la cola va aqui arriba
if (TG) document.body.classList.add('tg');

// ── VISTA ──
// En vertical (movil) la vista es casi cuadrada: se ve menos mapa a los lados
// pero todo se dibuja mas grande. El alto logico no cambia (el mapa no tiene
// scroll vertical).
// En vertical, ademas, la vista crece hacia arriba (OY px de cielo extra)
// para llenar la pantalla del telefono en vez de dejar franjas vacias: el
// mundo sigue midiendo 450 de alto y se dibuja desplazado OY hacia abajo.
let VW = 800, OY = 0;
const cv = $('gc');
// Opaco: el fondo se pinta entero cada fotograma y asi el navegador no
// tiene que mezclar el lienzo con la pagina.
const g = cv.getContext('2d', { alpha: false });
if (TACTIL) {
  const f1 = $('t-fila1');
  f1.insertBefore($('interactuar'), f1.firstChild);
  f1.insertBefore($('consumibles'), f1.firstChild);
  $('t-fila0').appendChild($('acciones'));
} else {
  // En PC la barra de accion y la de lanzamiento van en una franja bajo el
  // mundo (asi no tapan los nombres que se dibujan en el suelo).
  $('pie').insertBefore($('lanzar'), $('pie').firstChild);
}
// La barra de lanzamiento: en PC su hueco queda reservado (visibility) para
// que el lienzo no cambie de tamaño cada vez que aparece.
function verLanzar(si) {
  if (TACTIL) ponCss($('lanzar'), 'display', si ? 'block' : 'none');
  else { ponCss($('lanzar'), 'display', 'block'); ponCss($('lanzar'), 'visibility', si ? 'visible' : 'hidden'); }
}
verLanzar(false);
function ajustarVista() {
  // Con el teclado abierto se mantiene la orientacion: no salta de 400 a 800 a mitad de frase.
  const vertical = document.body.classList.contains('escribiendo') ? VW === 400 : innerHeight > innerWidth * 1.1;
  VW = vertical ? 400 : 800;
  const esc = $('escena');
  const aw = esc.clientWidth, ah = esc.clientHeight;
  // v462: en horizontal tambien (antes quedaban franjas negras arriba y abajo en pantallas 4:3 o 16:10).
  OY = Math.max(0, Math.min(vertical ? 330 : 160, Math.floor(ah / (aw / VW)) - VH));
  cv.width = VW; cv.height = VH + OY;
  g.imageSmoothingEnabled = false;
  const k = Math.min(aw / VW, ah / (VH + OY));
  const w = Math.floor(VW * k), h = Math.floor((VH + OY) * k);
  cv.style.width = w + 'px'; cv.style.height = h + 'px';
  const hud = $('hud');
  hud.style.left = ((aw - w) / 2) + 'px'; hud.style.top = ((ah - h) / 2) + 'px';
  hud.style.width = w + 'px'; hud.style.height = h + 'px';
  hud.style.right = 'auto'; hud.style.bottom = 'auto';
  // Pantalla angosta (movil en vertical): el marco del objetivo baja bajo
  // el del jugador y el minimapa se achica.
  // Movil en horizontal: el mundo ocupa toda la pantalla (controles flotando, index.html) y el HUD
  // usa el diseño compacto del movil (botones en 2 filas, sin pisar el marco del jugador).
  hud.classList.toggle('estrecho', w < 600 || (TACTIL && matchMedia('(orientation:landscape) and (max-height:500px)').matches));
  hud.classList.toggle('muyestrecho', w < 380);   // movil en horizontal: el HUD mide ~360 px aunque la pantalla sea ancha (v325)
}
addEventListener('resize', ajustarVista);
// La barra de abajo (#pie) toma su alto final despues del primer ajuste: si
// #escena cambia de tamaño sin que cambie la ventana, se vuelve a encajar.
if (typeof ResizeObserver === 'function') new ResizeObserver(() => ajustarVista()).observe($('escena'));

// ── ASSETS ──
const IMG = {};
let porCargar = 0, cargadas = 0;
// La pantalla de carga espera solo lo critico (duende, moneda, golpes, fondo
// y monstruos del pueblo). Lo demas (skins, otras zonas, cofres) queda anotado
// en RUTAS y se baja en ratos libres o cuando hace falta (pedir): en 4G lenta
// el juego abre en segundos en vez de esperar ~5 MB. (v328)
const RUTAS = {};
// Quien entra por la version ligera, con poca memoria o con la red justa no baja
// lo diferido por adelantado: cada cosa se pide cuando va a dibujarse (pedir).
const DATOS_JUSTOS = /[?&]j=2d\b/i.test(location.search)
  || (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 3)
  || !!(navigator.connection && (navigator.connection.saveData || /2g|3g/.test(navigator.connection.effectiveType || '')));
// Modo trailer para grabar videos (mmo/js/trailer.js): ?trailer=1 y SOLO en el servidor local.
const TRAILER = /[?&]trailer=1(&|$)/.test(location.search) && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
function cargar(k, src, critico) {
  if (IMG[k]) return;
  if (critico === false) { RUTAS[k] = src; return; }
  porCargar++;
  const im = new Image();
  im.onload = im.onerror = () => { cargadas++; pintarCarga(); };
  im.src = src;
  IMG[k] = im;
}
// Baja ya un asset diferido (sin contar en la barra de carga).
function pedir(k) {
  if (IMG[k] || !RUTAS[k]) return;
  const im = new Image();
  im.decoding = 'async';
  // Sin cargarResto nadie prepara los tintes de esta hoja: se hace al llegar, para que el primer golpe no de tiron.
  if (DATOS_JUSTOS && k.startsWith('sh_')) im.addEventListener('load', precalentarTintes, { once: true });
  im.src = RUTAS[k];
  IMG[k] = im;
  delete RUTAS[k];
}
// Fondos y hojas de monstruos de una zona: se piden al entrar en ella.
function pedirZona(id) {
  const mp = MAPAS[id];
  if (!mp) return;
  pedir('lejos_' + mp.fondo); pedir('cerca_' + mp.fondo);
  if (mp.monstruos) for (const k of mp.monstruos) if (MONSTRUOS[k]) { pedir('sh_' + MONSTRUOS[k].hoja); const ar = arteDe(k, MONSTRUOS[k]); if (ar) { pedir('ar_' + ar); rigListo(ar, urlRig(ar)); } }
}
// El resto, de a 2 en los ratos libres del navegador; al terminar se
// preparan sus tintes (antes no se podia: la imagen no estaba).
function cargarResto() {
  if (DATOS_JUSTOS) return;
  const ocio = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 1500 }) : f => setTimeout(f, 200);
  let vivas = 0;
  const sig = () => {
    const ks = Object.keys(RUTAS);
    if (!ks.length) { if (!vivas) precalentarTintes(); return; }
    for (const k of ks.slice(0, 2)) {
      pedir(k); vivas++;
      const im = IMG[k];
      const fin = () => { vivas--; if (!Object.keys(RUTAS).length && !vivas) precalentarTintes(); };
      if (im.complete) fin(); else { im.addEventListener('load', fin, { once: true }); im.addEventListener('error', fin, { once: true }); }
    }
    ocio(sig);
  };
  ocio(sig);
}
function pintarCarga() {
  const p = porCargar ? cargadas / porCargar : 1;
  $('carga-i').style.width = Math.round(p * 100) + '%';
}
// Critico: lo del pueblo (donde se aparece). Lo demas se anota como diferido.
const HOJAS_PUEBLO = new Set(((MAPAS.pueblo && MAPAS.pueblo.monstruos) || []).filter(k => MONSTRUOS[k]).map(k => MONSTRUOS[k].hoja));
const FONDO_PUEBLO = MAPAS.pueblo ? MAPAS.pueblo.fondo : null;
Object.keys(HOJAS).forEach(k => cargar('sh_' + k, A + 'enemigos/sheets/' + k + '.png', HOJAS_PUEBLO.has(k)));
ARTES.forEach(a => cargar('ar_' + a, A + 'cazador/mon/' + a + '.webp', false));   // arte del duende: se pide por zona
['skin_hero', 'skin_tactico', 'skin_necromancer', 'skin_king', 'skin_berserker', 'skin_legendariafull', 'skin_bruja', 'skin_momia', 'skin_frankenstein', 'skin_vampiro', 'skin_esqueleto', 'skin_lobo', 'skin_pirata', ...Object.values(SKINS).filter(s => s.hoja).flatMap(s => [s.img, s.hoja])].forEach(k => cargar(k, A + 'skins/' + k + '.png', false));
cargar('anim', A + 'skins/duende_anim.png');
[...new Set(Object.values(MAPAS).map(m => m.fondo))].filter(f => f && f !== 'pueblo').forEach(f => { cargar('lejos_' + f, A + 'fondos/' + f + '_lejos.png', f === FONDO_PUEBLO); cargar('cerca_' + f, A + 'fondos/' + f + '_cerca.png', f === FONDO_PUEBLO); });   // 'pueblo' (casa y patio) no tiene imagen: dibujan su propio arte y pedirla daba dos 404 en cada carga
['item_skill', 'skill_fire'].forEach(k => cargar(k, A + 'items/' + k + '.png'));
cargar('katana_comun', A + 'armas/katana_comun_item.png');
cargar('katana_spark', A + 'armas/katana_spark_item.png');
cargar('coin', A + 'ui/coin.png');
const FX = { corte_h: [65, 40, 5, 2], corte_arriba: [52, 56, 5, 2], corte_giro: [52, 48, 6, 2], muerte: [64, 64, 8, 3], rayo: [128, 96, 9, 2] };
Object.keys(FX).forEach(k => cargar('fx_' + k, A + 'fx/' + k + '.png'));
let ANIM = null;
fetch(A + 'skins/duende_anim.json').then(r => r.json()).then(d => { ANIM = d; }).catch(() => {});
const ANIM_IDX = { reposo: [1, 2, 3], camina: [4, 5, 6, 7, 8, 9], ataca: [10, 11, 12, 13, 14], herido: [15, 16, 17], muere: [19, 20, 21] };

// Copias teñidas en cache (mismo truco que el arcade: tiñe sin perder volumen).
const _tinte = new Map();
function tenido(k, hex) {
  const key = k + hex;
  if (_tinte.has(key)) return _tinte.get(key);
  const src = IMG[k];
  if (!src || !src.naturalWidth) return src;
  const c = document.createElement('canvas');
  c.width = src.naturalWidth; c.height = src.naturalHeight;
  const x = c.getContext('2d');
  x.drawImage(src, 0, 0);
  x.globalCompositeOperation = 'source-atop'; x.globalAlpha = .45; x.fillStyle = hex; x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = 'destination-in'; x.globalAlpha = 1; x.drawImage(src, 0, 0);
  _tinte.set(key, c);
  return c;
}
function blanco(k) { return tenido(k, '#ffffff'); }
// Tinte para el arte del duende (v450): cambia el tono conservando las luces y
// sombras del dibujo (modo 'color'), en vez de cubrirlo de color plano.
function tenidoArte(k, hex) {
  const key = k + hex + '~';
  if (_tinte.has(key)) return _tinte.get(key);
  const src = IMG[k];
  if (!src || !src.naturalWidth) return src;
  const c = document.createElement('canvas');
  c.width = src.naturalWidth; c.height = src.naturalHeight;
  const x = c.getContext('2d');
  x.drawImage(src, 0, 0);
  x.globalCompositeOperation = 'color'; x.globalAlpha = .62; x.fillStyle = hex; x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = 'destination-in'; x.globalAlpha = 1; x.drawImage(src, 0, 0);
  _tinte.set(key, c);
  return c;
}
// Silueta maciza de un color (para el contorno de los monstruos).
const _silueta = new Map();
function silueta(k, hex) {
  const key = k + hex;
  if (_silueta.has(key)) return _silueta.get(key);
  const src = IMG[k];
  if (!src || !src.naturalWidth) return null;
  const c = document.createElement('canvas');
  c.width = src.naturalWidth; c.height = src.naturalHeight;
  const x = c.getContext('2d');
  x.drawImage(src, 0, 0);
  x.globalCompositeOperation = 'source-in'; x.fillStyle = hex; x.fillRect(0, 0, c.width, c.height);
  _silueta.set(key, c);
  return c;
}
// Crear una copia teñida es caro (un lienzo del tamaño de toda la hoja): si
// se hacia la primera vez que se golpeaba a cada monstruo, ese golpe daba un
// tiron. Se preparan todas mientras carga, de a poco para no congelar.
function precalentarTintes() {
  const tareas = [];
  for (const k in HOJAS) { tareas.push(['sh_' + k, '#ffffff'], ['sh_' + k, '#ff3344'], ['sh_' + k, CONTORNO, 1]); }
  for (const k in MONSTRUOS) if (MONSTRUOS[k].tinte) tareas.push(['sh_' + MONSTRUOS[k].hoja, MONSTRUOS[k].tinte]);
  for (const k in MONTURAS) if (MONTURAS[k].tinte) tareas.push(['sh_' + MONTURAS[k].hoja, MONTURAS[k].tinte]);
  for (const f in FX) for (const sk in SKINS) if (sk !== 'comun') tareas.push(['fx_' + f, SKINS[sk].color]);
  const paso = () => { const t0 = performance.now(); while (tareas.length && performance.now() - t0 < 8) { const [k, c, sil] = tareas.shift(); if (sil) silueta(k, c); else tenido(k, c); } if (tareas.length) setTimeout(paso, 16); };
  paso();
}

// ── SONIDO ──
let sonido = LS.getItem('dq_mmo_sonido') !== '0';
// v480, «Pantalla limpia»: sin letreros, misiones, tutorial ni avisos de relleno.
// Solo quedan los textos de pelea (estados, daño, duelos) y el del NPC o portal que tienes delante.
let limpia = LS.getItem('dq_mmo_limpia') === '1';
// Efectos con Web Audio: se decodifican una vez y cada golpe es un nodo
// barato. Con <audio> (currentTime = 0 + play() en cada golpe) el iPhone y
// varios Android congelaban el hilo principal un instante en cada impacto:
// ese era el "lag al pegar".
const SFX_NOMBRES = ['corte', 'corte2', 'golpe', 'muerte', 'moneda', 'salto', 'caida', 'boton', 'explosion'];
const AC = window.AudioContext || window.webkitAudioContext;
let actx = null;
const SFX = {};
const sfxUltimo = {};
function iniciarAudio() {
  if (actx || !AC) { if (actx && actx.state === 'suspended') actx.resume().catch(() => {}); return; }
  try { actx = new AC(); } catch (e) { return; }
  SFX_NOMBRES.forEach(k => {
    // mp3 y no ogg: Safari de iPhone no siempre decodifica Ogg Vorbis.
    fetch('/audio/sfx/' + k + '.mp3').then(r => r.arrayBuffer())
      .then(b => new Promise((ok, mal) => actx.decodeAudioData(b, ok, mal)))
      .then(buf => { SFX[k] = buf; }).catch(() => {});
  });
}
['touchstart', 'pointerdown', 'keydown'].forEach(ev => addEventListener(ev, iniciarAudio, { passive: true }));
function sfx(k, vol) {
  if (!sonido || !actx || !SFX[k] || actx.state !== 'running') return;
  // El mismo sonido mas de una vez cada 45 ms no se oye distinto y solo gasta.
  const ahora = performance.now();
  if (ahora - (sfxUltimo[k] || 0) < 45) return;
  sfxUltimo[k] = ahora;
  try {
    const src = actx.createBufferSource(); src.buffer = SFX[k];
    const gan = actx.createGain(); gan.gain.value = vol || .45;
    src.connect(gan); gan.connect(actx.destination); src.start();
  } catch (e) {}
}
// Tonos sintetizados para lo que no tiene archivo de sonido (lanzar,
// interrumpido, error, subir de nivel, portal, esquiva, montar, curar):
// osciladores de Web Audio, sin descargar nada.
const TONOS = {
  lanzar:  [['sine', 320, 620, .22, .10]],
  cortado: [['square', 420, 140, .16, .06]],
  error:   [['square', 190, 170, .07, .05], ['square', 160, 150, .08, .05, .1]],
  nivel:   [['triangle', 523, 523, .12, .12], ['triangle', 659, 659, .12, .12, .11], ['triangle', 784, 784, .12, .12, .22], ['triangle', 1047, 1047, .3, .12, .33]],
  portal:  [['sine', 200, 900, .4, .08], ['triangle', 300, 1200, .4, .04]],
  esquiva: [['sine', 900, 1500, .09, .06]],
  montar:  [['triangle', 330, 330, .08, .1], ['triangle', 440, 440, .1, .1, .1]],
  cura:    [['sine', 880, 880, .25, .07], ['sine', 1320, 1320, .3, .05, .05]],
  // Captura (Fase 4): el silbido de la red, la fanfarria si entra y el chasquido si se escapa.
  red:     [['sine', 900, 260, .2, .06], ['triangle', 500, 180, .16, .03, .04]],
  captura: [['triangle', 523, 523, .09, .1], ['triangle', 784, 784, .09, .1, .09], ['triangle', 1047, 1047, .09, .1, .18], ['sine', 1568, 1568, .35, .06, .27]],
  escapa:  [['square', 330, 110, .22, .05], ['sine', 220, 90, .2, .05, .06]],
  // Vasija que se rompe: el crujido del barro y un tintineo de pedazos.
  vasija:  [['square', 240, 70, .11, .07], ['triangle', 1400, 500, .09, .04, .03], ['triangle', 1100, 700, .07, .03, .08]],
  // Huevo Místico: el cascarón que cruje y la fanfarria de la mascota que nace.
  eclosion: [['square', 180, 90, .08, .05], ['sine', 440, 880, .22, .07, .08], ['triangle', 659, 659, .1, .1, .26], ['triangle', 880, 880, .1, .1, .36], ['triangle', 1319, 1319, .12, .1, .46], ['sine', 1760, 1760, .5, .06, .58]],
};
const tonoUltimo = {};
function tono(k) {
  if (!sonido || !actx || actx.state !== 'running' || !TONOS[k]) return;
  const ahora = performance.now();
  if (ahora - (tonoUltimo[k] || 0) < 120) return;
  tonoUltimo[k] = ahora;
  try {
    const t0 = actx.currentTime;
    for (const [tipo, f0, f1, dura, vol, ret] of TONOS[k]) {
      const o = actx.createOscillator(), gan = actx.createGain();
      const t = t0 + (ret || 0);
      o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dura);
      gan.gain.setValueAtTime(vol, t); gan.gain.exponentialRampToValueAtTime(0.001, t + dura);
      o.connect(gan); gan.connect(actx.destination); o.start(t); o.stop(t + dura + .02);
    }
  } catch (e) {}
}
// Musica: se pide al darle al sonido o al entrar (no al cargar la pagina:
// pesa ~600 KB) y en mp3 donde no hay Ogg (Safari de iPhone).
const musica = new Audio(); musica.preload = 'none'; musica.loop = true; musica.volume = .25;
function sonarMusica() {
  if (!musica.src) musica.src = musica.canPlayType('audio/ogg; codecs="vorbis"') ? '/audio/bg_music.ogg' : '/audio/bg_music.mp3';
  musica.play().catch(() => {});
}
// Altavoz de linea (con o sin ondas).
function pintarSonido() {
  $('b-sonido').innerHTML = '<img class="ico-bt" src="/assets/items/iconos/' + (sonido ? 'hud_sonido' : 'hud_mudo') + '.png" alt="">';
  $('b-sonido').setAttribute('aria-label', sonido ? 'Silenciar' : 'Activar sonido');
}
$('b-sonido').onclick = () => {
  sonido = !sonido; LS.setItem('dq_mmo_sonido', sonido ? '1' : '0'); pintarSonido();
  if (sonido) sonarMusica(); else musica.pause();
};
pintarSonido();
function ponerLimpia(si, avisar) {
  limpia = si; try { LS.setItem('dq_mmo_limpia', si ? '1' : '0'); } catch (e) {}
  document.body.classList.toggle('limpia', si);
  const b = $('b-limpia');
  if (b) { b.classList.toggle('on', si); b.title = si ? 'Mostrar textos (F4)' : 'Pantalla limpia: quitar textos (F4)'; b.setAttribute('aria-pressed', si ? 'true' : 'false'); b.setAttribute('aria-label', si ? 'Mostrar textos' : 'Pantalla limpia'); }
  if (si) { const cz = $('avisos'); if (cz) cz.innerHTML = ''; colaAvisoMovil.length = 0; }
  if (avisar) aviso(si ? 'Pantalla limpia: textos ocultos (vuelve con el ojo o F4)' : 'Textos visibles otra vez', 'ok', 2500);
}
$('b-limpia').onclick = () => ponerLimpia(!limpia, true);
ponerLimpia(limpia, false);

// Fuera de la app (Telegram minimizado, otra pestaña, pantalla apagada) la
// musica seguia sonando de fondo: se pausa y se retoma al volver. Si el
// navegador no la dejo arrancar sin un gesto (entrada automatica tras iniciar
// sesion), el primer toque la arranca (pointerup/touchend: en movil el
// pointerdown de un dedo no cuenta como gesto para play()).
function silencioFuera(fuera) {
  if (fuera) { musica.pause(); if (actx && actx.state === 'running') actx.suspend().catch(() => {}); return; }
  if (document.hidden) return;
  if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
  if (sonido && musica.src) sonarMusica();
}
document.addEventListener('visibilitychange', () => silencioFuera(document.hidden));
if (TG) try { TG.onEvent('deactivated', () => silencioFuera(true)); TG.onEvent('activated', () => silencioFuera(false)); } catch (e) {}
['pointerup', 'touchend', 'keydown'].forEach(ev => addEventListener(ev, () => { if (sonido && musica.src && musica.paused && !document.hidden) sonarMusica(); }, { passive: true }));

// ── ESTADO ──
let ws = null, miId = 0, yo = null, mapaId = 'pueblo', conectado = false, reintentos = 0, fatal = false, timerRec = 0, conectando = false;
let ultimoMsgT = 0;   // performance.now() del ultimo mensaje del servidor (vigilante de conexion)
// Si el servidor no logra verificar la cuenta (initData de Telegram viejo,
// sesion web caducada), se entra como invitado en vez de quedar bloqueado.
let forzarInvitado = false;
const otros = new Map();   // id -> jugador remoto
const mons = new Map();    // id -> monstruo
let ondas = [], meteoros = [];   // v465: ondas de choque de los ataques en area y meteoros que caen
let textos = [], parts = [], efectos = [], burbujas = new Map(), monedas = [], balas = [];
let jefeVivo = null;
const cdPoder = {};        // id -> ms fin
let frame = 0; // pasos de fisica (60 por segundo)
// Cuadros dibujados: lo que se hace «cada N cuadros» en el dibujo y en el HUD usa este y no frame.
// Con 2 o 3 pasos por cuadro (30 o 20 FPS), frame salta de 2 en 2 o de 3 en 3 y frame % N podia no caer nunca en un cuadro dibujado
// (minimapa, tutorial, avisos del jefe mundial y del evento congelados en celulares lentos).
let cuadro = 0;

// ── OBJETIVO, LANZAMIENTOS Y AURAS (estilo WoW) ──
let objetivo = null;            // { k: 'm' (monstruo) | 'p' (jugador), id }
let jugaronHoy = 0;             // jugadores distintos de hoy (servidor, cada 10 s)
let duelo = null;               // { con, ini, fin } (ini/fin en performance.now())
let castYo = null;              // { id, nombre, ini, fin } (tiempos de performance.now)
let castPend = 0;               // hasta cuando esperamos el 'cast' de un hechizo pedido (sin retroceso)
const castOtros = new Map();    // id de jugador -> { id, ini, fin }
const castMon = new Map();      // id de monstruo -> { nombre, ini, fin, int }
let gcdHasta = 0;
const aurasP = new Map();       // id de jugador -> { aura: fin }
const aurasM = new Map();       // id de monstruo -> { aura: fin }
let proyectiles = [];           // disparos de vara y hechizos en vuelo
let zonas = [];                 // zonas de peligro en el suelo (jefes de mazmorra)

// Jugador local
const P = {
  x: 950, y: SUELO, vx: 0, vy: 0, suelo: true, saltos: 0, f: 1,
  dash: 0, dashCd: 0, atk: 0, paso: 0, comboT: 0, atkCdHasta: 0, herido: 0, muerto: false,
  hp: 100, maxHp: 100, escudo: false, fuego: false, rec: 0, recMax: 0, combo: 0, fl: 0,
};
let camX = 0, camAdelanto = 0;

// ── RED ──
function urlWs() { return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/mmo/ws'; }
function mandar(o) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }
// v498: los fallos de JavaScript del 2D también llegan al Modo Dios (pestaña Fallos), 5 por sesión; antes de entrar se guardan.
const MI_VER2 = +(/[?&]v=(\d+)/.exec(import.meta.url) || [0, 0])[1], errCola = [];
let errEnv2 = 0;
function avisarFallo(msg, f, l) {
  const e = { t: 'errc', m: String(msg || '').slice(0, 200), f: String(f || '').split('/').pop().split('?')[0].slice(0, 80), l: l | 0, v: MI_VER2, tg: TG ? 1 : 0 };
  if (!e.m || /ResizeObserver|Script error/.test(e.m)) return;
  if (!yo || !ws || ws.readyState !== 1) { if (errCola.length < 5) errCola.push(e); return; }
  if (++errEnv2 > 5) return; try { mandar(e); } catch (x) {}
}
addEventListener('error', e => avisarFallo(e.message, e.filename, e.lineno));
addEventListener('unhandledrejection', e => avisarFallo('promesa: ' + ((e.reason && (e.reason.message || e.reason)) || ''), '', 0));

let soyInvitado = false, recInv = null, avTal = null;
async function autenticacion() {
  soyInvitado = false;
  try { localStorage.setItem('dq_ultimo_juego', '/mmo/'); } catch (e) {}   // /inicio/ lo ofrece como CONTINUAR
  // Si hubo partida de invitado en este dispositivo, su token viaja tambien:
  // la cuenta nueva puede heredar ese personaje, pero solo si el jugador lo
  // elige en el aviso (heredarResp); el servidor nunca lo pasa en silencio.
  const previo = LS.getItem('dq_mmo_tok');
  const inv0 = /^[a-f0-9]{32}$/.test(previo || '') ? previo : undefined;
  if (TG && !forzarInvitado) {
    // La sesion de Telegram (initData) caduca a las 24 h: a las 23 h se avisa de reabrir desde el bot.
    const ad = +((TG.initDataUnsafe && TG.initDataUnsafe.auth_date) || 0);
    if (ad && Date.now() / 1000 - ad > 23 * 3600 && !autenticacion.avisoTg) { autenticacion.avisoTg = 1; setTimeout(() => aviso('Tu sesión de Telegram caduca pronto. Cierra el juego y vuelve a abrirlo desde el bot para seguir con tu duende.'), 3000); }
    return { auth: { k: 'tg', d: TG.initData }, inv: inv0, heredar: heredarResp, vcod: vcodPend() };
  }
  // Cuenta de Telegram abierta en este navegador (enlace «Jugar en Chrome», js/llave.js).
  const ap = forzarInvitado ? null : authAparato();
  if (ap) return { auth: ap, inv: inv0, heredar: heredarResp, vcod: vcodPend() };
  const tok = forzarInvitado ? null : await tokenWeb();
  if (tok) return { auth: { k: 'web', tok }, inv: inv0, heredar: heredarResp, vcod: vcodPend() };
  let inv = LS.getItem('dq_mmo_tok');
  if (!/^[a-f0-9]{32}$/.test(inv || '')) {
    const b = new Uint8Array(16); crypto.getRandomValues(b);
    inv = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
    LS.setItem('dq_mmo_tok', inv);
  }
  let nombreTg = '';
  try { const u = TG && TG.initDataUnsafe && TG.initDataUnsafe.user; if (u) nombreTg = u.username || u.first_name || ''; } catch (e) {}
  soyInvitado = true;
  // El servidor pidio prueba de trabajo (muchas altas desde la misma red): se resuelve una vez.
  if (powCeros && powNonce == null) powNonce = await resolverPow(inv, powCeros);
  return { auth: { k: 'inv', tok: inv }, nombre: LS.getItem('dq_mmo_nombre') || nombreTg, pow: powNonce == null ? undefined : powNonce };
}
// Huella del dispositivo: con ella el servidor banea o silencia a un invitado sin
// tocar al resto de su IP (en Peru una IP de movil la comparten cientos).
function huellaDev() {
  let d = LS.getItem('dq_dev');
  if (!/^[a-f0-9]{32}$/.test(d || '')) {
    const b = new Uint8Array(16); crypto.getRandomValues(b);
    d = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
    LS.setItem('dq_dev', d);
  }
  return d;
}
// Prueba de trabajo ligera (~4000 hashes, unos 200 ms en un movil) que el servidor
// pide al crear muchos invitados desde la misma red. Igual que powValida de world.js.
// rxN: mensajes recibidos (comprobarAlVolver mira si llega alguno tras el ping).
let powCeros = 0, powNonce = null, retrasoRec = 0, rxN = 0;
async function resolverPow(tok, ceros) {
  if (!(window.crypto && crypto.subtle)) return null;
  const h = Math.floor(Date.now() / 3600000), enc = new TextEncoder();
  for (let n = 0; n < 500000; n++) {
    const b = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode('dq-pow:' + h + ':' + tok + ':' + n)));
    let ok = true;
    for (let i = 0; i < ceros && ok; i++) ok = ((i & 1) ? b[i >> 1] & 15 : b[i >> 1] >> 4) === 0;
    if (ok) return n;
  }
  return null;
}

let _sb = null;
// El enlace de "olvidé mi contraseña" vuelve con #...type=recovery: se mira
// antes de que supabase-js limpie la URL.
let recuperando = /type=recovery/.test(location.hash);
function sb() {
  if (_sb) return _sb;
  if (!window.supabase || !window.SUPABASE_URL) return null;
  _sb = window.__dqSb || (window.__dqSb = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY));   // uno por pagina, compartido con js/cuenta.js
  _sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') { recuperando = true; mostrarRecuperacion(); } });
  return _sb;
}
async function tokenWeb() {
  try {
    if (!sb()) return null;
    const { data } = await _sb.auth.getSession();
    return (data && data.session && data.session.access_token) || null;
  } catch (e) { return null; }
}

// Pasar el duende de invitado a la cuenta: lo decide el jugador con un boton (nunca en silencio).
// Mientras el aviso esta abierto no se reconecta.
let heredarResp, pausaHeredar = false;
function preguntarHeredar(m) {
  pausaHeredar = true;
  const cuenta = (m.k === 'tg' ? 'de Telegram ' : '') + (m.cuenta || 'nueva');
  const fondo = document.createElement('div');
  fondo.className = 'heredar-fondo';
  fondo.innerHTML = '<div class="heredar-caja" role="dialog" aria-modal="true"><h3>¿Pasar tu duende a esta cuenta?</h3><p class="heredar-txt"></p><button class="heredar-si"></button><button class="heredar-no">Empezar de cero</button></div>';
  fondo.querySelector('.heredar-txt').textContent = 'En este dispositivo jugaste como invitado con ' + (m.inv || 'un duende') + ' (Nv ' + m.nv + '). Has entrado con la cuenta ' + cuenta + ', que aún no tiene duende. Si esta cuenta no es tuya, elige empezar de cero.';
  fondo.querySelector('.heredar-si').textContent = 'Pasar mi duende (Nv ' + m.nv + ') a la cuenta ' + cuenta;
  const elegir = si => { heredarResp = si; pausaHeredar = false; fondo.remove(); reintentos = 0; conectar(); };
  fondo.querySelector('.heredar-si').onclick = () => elegir(true);
  fondo.querySelector('.heredar-no').onclick = () => { if (confirm('¿Empezar de cero en la cuenta ' + cuenta + '? Tu duende de invitado se queda en este dispositivo.')) elegir(false); };
  document.body.appendChild(fondo);
}
async function conectar() {
  // Un solo intento a la vez: en web autenticacion() espera a supabase y, mientras,
  // ws sigue en null. Un doble toque en «Jugar», 'online', volver a la pestaña o
  // el temporizador podian abrir dos sockets y el servidor echaba a uno con error.
  if (conectando || pausaHeredar || (ws && ws.readyState <= 1)) return;
  clearTimeout(timerRec);
  conectando = true;
  let hola;
  // Un fallo aqui (supabase, almacenamiento) ya no deja el juego sin reintentar.
  try { hola = await autenticacion(); }
  catch (e) { console.warn('[MMO] autenticacion', e); timerRec = setTimeout(conectar, 3000); return; }
  finally { conectando = false; }
  if (ws && ws.readyState <= 1) return;
  const s = new WebSocket(urlWs());
  ws = s;
  // reintentos se reinicia al recibir 'bienvenido', no al abrir: si el
  // servidor aceptaba el socket y lo cerraba enseguida, se reintentaba sin fin.
  // De donde llego (/js/origen.js): src = meta|tg|wa|ref|org; su invitacion guardada, si no hay otra.
  const og = window.dqOrigen ? window.dqOrigen() : { src: 'org', ref: '' };
  const ref = refInvitacion() || og.ref || undefined;
  // Cada manejador solo actua si su socket sigue siendo el actual.
  s.onopen = () => { if (ws !== s) return; conectado = true; ultimoMsgT = performance.now(); snapVisto = 0; ultimoEnviado = ''; mandar({ t: 'hola', ...hola, ref, src: og.src, camp: og.camp || undefined, ad: og.ad || undefined, med: og.med, fbc: og.fbc, iab: esIAB ? 1 : undefined, dev: huellaDev() }); };
  s.onmessage = ev => { if (ws !== s) return; ultimoMsgT = performance.now(); rxN++; let m; try { m = JSON.parse(ev.data); } catch (e) { return; } recibir(m); };
  s.onclose = ev => {
    if (ws !== s) return;
    conectado = false;
    castYo = null; verLanzar(false);   // sin conexion el castFin ya no llega
    if (fatal || pausado || pausaHeredar) return;
    reintentos++;
    // 1012: el servidor se esta reiniciando (version nueva): no es un fallo del jugador.
    if (ev && ev.code === 1012) aviso('Actualizando el mundo…');
    if (reintentos === 7) mostrarError('Sin conexión con el servidor. Seguimos intentándolo solos; también puedes pulsar «Reconectar».');
    // Con azar (0,5-1,5x mas 0-2 s): tras un despliegue no vuelven todos en el mismo
    // milisegundo. Si el servidor dijo cuando volver (reintentar), se respeta.
    const espera = retrasoRec ? retrasoRec + Math.random() * 1000 : Math.min(8000, 600 * reintentos) * (0.5 + Math.random()) + Math.random() * 2000;
    retrasoRec = 0;
    // Visible: se sigue intentando cada ~8 s (tunel, cambio de red, despliegue).
    // Oculta: se para a los 6 y se reintenta al volver o al recuperar la red.
    if (reintentos <= 6 || !document.hidden) timerRec = setTimeout(conectar, espera);
  };
}

// Señal (ping/pong): rtt suavizado y un punto junto a la vida (verde/amarillo/rojo).
let rttMs = null, puntoSenal = null;
function pintarSenal() {
  try {
    if (!puntoSenal) {
      const uf = document.getElementById('uf-yo');
      if (!uf) return;
      puntoSenal = document.createElement('span');
      puntoSenal.setAttribute('role', 'button');
      puntoSenal.style.cssText = 'position:absolute;top:-7px;right:-7px;width:9px;height:9px;padding:6px;box-sizing:content-box;background-clip:content-box;border-radius:50%;box-shadow:inset 0 0 0 6px transparent;background-color:#888;cursor:pointer;z-index:2;pointer-events:auto;';
      puntoSenal.onclick = ev => { ev.stopPropagation(); aviso(rttMs == null ? 'Midiendo tu señal…' : 'Tu señal: ' + Math.round(rttMs) + ' ms. Con mejor señal tus golpes llegan antes.'); };
      if (getComputedStyle(uf).position === 'static') uf.style.position = 'relative';
      uf.appendChild(puntoSenal);
    }
    if (rttMs == null) return;
    puntoSenal.style.backgroundColor = rttMs < 150 ? '#3ddc5a' : rttMs <= 350 ? '#f2c230' : '#ff4a4a';
    puntoSenal.title = 'Señal: ' + Math.round(rttMs) + ' ms';
  } catch (e) {}
}
function recibir(m) {
  switch (m.t) {
    case 'pong': {
      const d = Date.now() - (+m.ts || 0);
      if (m.ts && d >= 0 && d < 30000) { rttMs = rttMs == null ? d : 0.7 * rttMs + 0.3 * d; pintarSenal(); }
      return;
    }
    case 'bienvenido': setTimeout(() => { while (errCola.length) avisarFallo(errCola[0].m, errCola[0].f, errCola.shift().l); }, 3000);
      paso('bienvenido');
      if (location.hash === '#casa' && !window.__dqCasaHash) { window.__dqCasaHash = 1; setTimeout(() => mandar({ t: 'casa', a: 'ir' }), 1200); }   // v485: desde ORIGINS o el diario
      // Enlace de Telegram recién canjeado: su aviso, una vez. Y dentro de Telegram, la cuenta de correo abierta aquí se une a este duende (js/llave.js).
      if (!window.__dqOttAv) { window.__dqOttAv = 1; const txO = ottRes && !ottRes.ok ? ottRes.m : avisoOtt(); if (txO) setTimeout(() => aviso(txO, ottRes && !ottRes.ok ? undefined : 'ok', 6000), 1500); }
      unirCuentaWeb({ TG, mandar, tokenWeb, invitado: soyInvitado });
      if (!TG && !soyInvitado && m.yo) nombrarAparato(m.yo.nombre);   // la portada dirá «Continuar con <tu duende>»
      // App instalable: se ofrece una vez al día, sin tapar ventanas ni combates; quien llega con el enlace de Telegram la ve enseguida.
      if (!TG && !window.__dqInstT) {
        const ocupadoI = () => { try { return !yo || P.muerto || enCombate() || document.hidden || !!document.querySelector('.modal.on, #dq-regalo.on'); } catch (e) { return true; } };
        const vinoTg = !!(ottRes && ottRes.ok);
        window.__dqInstT = setTimeout(() => franjaInstalar({ ocupado: ocupadoI, invitado: soyInvitado, forzar: vinoTg, top: 96, texto: vinoTg ? 'Instala Duende Quest: queda en tu pantalla de inicio con tu cuenta de Telegram' : undefined }), vinoTg ? 6000 : 180000);
      }
      try { sessionStorage.removeItem('dq_vcod'); } catch (e) {}   // llevar mi duende: el codigo ya se uso (o no valia)
      // Sesion nueva en el servidor: lanzamientos, recargas e invitaciones de la
      // anterior ya no existen (su castFin no llegara nunca y bloquearia todo).
      castYo = null; castPend = 0; gcdHasta = 0;
      if (P.atkBuf) { clearTimeout(P.atkBuf); P.atkBuf = 0; }
      verLanzar(false); $('lanzar').classList.remove('mal');
      for (const k in cdPoder) delete cdPoder[k];
      clearTimeout(mostrarInvitacion.t); ponCss($('invitacion'), 'display', 'none');
      setTimeout(() => { if (yo) { revisarBoveda(); revisarNovedades(); } }, 1500);
      miId = m.id; yo = m.yo; anotarMisSkins(yo); online = m.on || 0; reintentos = 0; llenoN = 0; llenoHasta = 0; if (ws) ws._listo = true;
      versionServidor(+m.ver || 0);   // el servidor ya va por una version mayor: recarga segura (versionServidor)
      try { if (canalJuego) canalJuego.postMessage({ t: 'aqui', n: yo.nombre }); } catch (e) {}
      // Aviso de ORIGINS: al jugador nuevo no se le saca hacia el 3D antes de
      // acabar el tutorial (se le ofrece al terminarlo, en pintarTutorial).
      { let tH = false; try { tH = +(localStorage.getItem('dq_tuto_' + (yo.ck || yo.pid || '')) || 0) >= TUTORIAL.length; } catch (e) {}
        if (!m.nuevo && yo.clase && (yo.nivel > 6 || tH)) mostrarNuevo3d(); }
      $('m-error').classList.remove('on');
      $('m-inicio').classList.remove('on');
      pintarHud();
      // Desde v338 tras 'bienvenido' no llega 'yo': la cuenta (#cuenta) y la tienda (#premium) se abren desde aqui.
      if (yo && (yo.clase || !m.nuevo)) cuentaAlEntrar();
      if (tiendaAlEntrar && yo && yo.clase) setTimeout(() => { if (tiendaAlEntrar && yo && !document.querySelector('.modal.on')) { tiendaAlEntrar = false; abrirTiendaHud('bot', true); } }, 1500);
      if (m.nuevo) aviso('Bienvenido al Pueblo Duende, ' + yo.nombre + '. El Guardia Tito tiene tu primera misión.');
      // El servidor puede cambiar el nombre pedido (ya era de otro o imita al equipo).
      if (!avTal) avTal = avisoTalentos({ yo: () => yo, libres: y => talentosLibres(y.nivel, y.tal), repartir: () => mandar({ t: 'talento', auto: 1 }), ver: () => { abrirLibro(); const t = $('b-tal-auto'); if (t) t.scrollIntoView({ block: 'start' }); },
        ocupado: () => !yo || P.muerto || enCombate() || !!document.querySelector('.modal.on, #dq-regalo.on, #dq-avtg.on') || chatAbierto() });
      if (soyInvitado && !recInv) recInv = recordarInvitado({ esInvitado: () => soyInvitado, nivel: () => (yo && yo.nivel) || 1, abrir: abrirCuenta, ocupado: () => !yo || !(yo.mis && yo.mis.i >= 1) || P.muerto || enCombate() || !!document.querySelector('.modal.on, #dq-regalo.on, #dq-avtg.on') || chatAbierto() });   // franja «Juegas como invitado» (js/cuenta.js)
      if (soyInvitado) { try { if (localStorage.getItem('dq_mmo_nombre') !== yo.nombre) { if (m.nuevo && localStorage.getItem('dq_mmo_nombre')) aviso('Ese nombre ya estaba en uso o está reservado: te llamas ' + yo.nombre + '.'); localStorage.setItem('dq_mmo_nombre', yo.nombre); } } catch (e) {} }
      if (m.heredado) { aviso('☁️ Tu progreso de invitado pasó a tu cuenta.', 'ok'); try { localStorage.removeItem('dq_mmo_tok'); } catch (e) {} }
      if (m.regaladas && m.regaladas.length) aviso('🎁 Skins de tu cuenta desbloqueadas: ' + m.regaladas.map(k => SKINS[k].nombre).join(', '), 'ok');
      // Personaje sin clase (nuevo, o de antes de las clases): a elegir.
      // El nuevo entra ya como Guerrero (la recomendada): un paso menos antes de jugar.
      // El que vuelve sin clase (personaje antiguo) la elige como siempre.
      if (!yo.clase && m.nuevo) {
        mandar({ t: 'clase', id: 'guerrero', auto: 1 });
        setTimeout(() => aviso('⚔ Empiezas como Guerrero, la clase recomendada. Si quieres otra, toca «Elige tu clase» (gratis hasta el Nv 9).', 'ok'), 5000);
        setTimeout(() => { if (yo && !yo.clase) abrirClases(true); }, 4000);   // si el servidor no la pone, la ventana de siempre
      } else if (!yo.clase) setTimeout(() => abrirClases(true), 300);
      mandar({ t: 'contactos' });
      break;
    case 'mapa': entrarMapa(m); break;
    // Tras cada caza el servidor manda solo lo que cambia (oro, XP, nivel,
    // pociones, mision, diaria): se repinta solo lo barato.
    case 'yoC':
      if (yo && m.yo) {
        Object.assign(yo, m.yo);
        pintarHud();
        if ($('m-mision').classList.contains('on')) pintarMision();
        if ($('m-tienda').classList.contains('on')) pintarTienda();
        if ($('m-inv').classList.contains('on')) pintarInventario();
        if ($('m-mm').classList.contains('on')) pintarMisticas();
        // #premium con otra ventana abierta al entrar: se reintenta tras la caza (antes lo hacia el 'yo')
        if (tiendaAlEntrar && yo.clase) setTimeout(() => { if (tiendaAlEntrar && yo && !document.querySelector('.modal.on')) { tiendaAlEntrar = false; abrirTiendaHud('bot', true); } }, 1200);
      }
      break;
    case 'yo': {
      const antes = yo; yo = m.yo; anotarMisSkins(yo); puntoTienda(); COM.yo(yo); if (TAV) TAV.refrescar();
      if (antes && antes.skins && yo.skins && yo.skins.length > antes.skins.length) { const nueva = yo.skins.find(k => !antes.skins.includes(k)); if (nueva && SKINS[nueva]) setTimeout(() => ofrecerPresumir('✨ ¡Estrené la skin ' + SKINS[nueva].nombre + ' en Duende Quest!', 'look'), 1500); }
      if (tiendaAlEntrar && yo.clase) setTimeout(() => { if (tiendaAlEntrar && yo && !document.querySelector('.modal.on')) { tiendaAlEntrar = false; abrirTiendaHud('bot', true); } }, 1200);   // con otra ventana abierta, se reintenta con el siguiente 'yo'
      cuentaAlEntrar();
      if (yo.muerto && !(antes && antes.muerto)) morir();
      if (!yo.muerto) { $('m-muerte').classList.remove('on'); P.muerto = false; }
      ofrecerBienvenida(antes);
      confirmarFacturaWeb();
      if (!antes || antes.clase !== yo.clase || antes.nivel !== yo.nivel) $('acciones').innerHTML = '';
      if (antes && yo.nivel > antes.nivel) { vibrar(); setTimeout(() => permisosTg(yo.nivel), 2500); }
      // Mision de la cadena entregada: Tito cuenta lo que lograste y por que importa la siguiente (v446).
      if (antes && antes.mis && yo.mis && yo.mis.i === antes.mis.i + 1) {
        const finM = LORE_MISIONES_FIN[antes.mis.i], sig = LORE_MISIONES[yo.mis.i];
        if (finM) setTimeout(() => aviso('🛡 Tito: «' + finM + '»', 'ok', 8000), 1200);
        if (sig) setTimeout(() => aviso('🛡 Tito: «' + sig + '»', '', 8000), 6000);
      }
      // Una vez, a Nv 8: que existen las skins con poderes (informativo).
      if (antes && antes.nivel < 8 && yo.nivel >= 8 && (yo.skins || []).length <= 1) setTimeout(() => aviso('Las skins del Mercader dan bonificaciones (oro, ataque, defensa, experiencia). Pruébalas en la pestaña «Skins».', 'ok'), 6000);
      // Lo que se abre con el nivel: avisarlo justo al llegar.
      if (antes && yo.nivel > antes.nivel) {
        const abre = { 5: 'Desbloqueado: Expediciones. Tu mascota explora mientras no juegas (registro de misiones' + (TACTIL ? ').' : ', L).'),
          6: 'Desbloqueada: Madriguera Goblin, tu primera mazmorra. Portal de mazmorras del pueblo.',
          10: 'Desbloqueada: Torre del Duende. Pisos sin fin y un cofre cada 5. Portal de mazmorras del pueblo.' };
        for (const nv of Object.keys(abre)) if (antes.nivel < +nv && yo.nivel >= +nv) setTimeout(() => aviso(abre[nv], 'ok', 10000), 3500);
      }
      // Invitado: su personaje vive solo en este navegador. Se le recuerda
      // en algunos niveles como no perderlo (y recibir avisos y mTON).
      if (recInv && antes && yo.nivel > antes.nivel) recInv.subio(yo.nivel);
      if (!recInv && antes && yo.nivel > antes.nivel && soyInvitado && [3, 10, 15, 25].includes(yo.nivel)) setTimeout(() => aviso('Juegas como invitado: este personaje solo existe en este navegador y tus cazas no suman puntos de chicha. Si quieres guardarlo y que sumen, pulsa ' + ($('hud').classList.contains('estrecho') ? '⋯ → el botón de cuenta' : 'el botón de cuenta (arriba)') + ': es gratis con tu correo, y ahí también puedes pasarlo a Telegram.', 'ok'), 4000);
      if ($('m-libro').classList.contains('on')) pintarLibro();
      if ($('m-mm').classList.contains('on')) pintarMisticas();
      if (yo.clase && $('m-clase').classList.contains('on') && antes && !antes.clase) cerrarModales();
      if (yo.clase && loginPend) { const lp = loginPend; loginPend = null; setTimeout(() => mostrarLogin(lp), 900); }
      pintarHud(); if ($('m-tienda').classList.contains('on')) pintarTienda(); if ($('m-inv').classList.contains('on')) pintarInventario();
      if ($('m-mision').classList.contains('on')) pintarMision();
      if ($('m-wallet').classList.contains('on')) pintarWallet();
      if ($('m-arte').classList.contains('on')) abrirArtesana();
      if ($('m-boveda').classList.contains('on')) abrirBoveda();
      revisarBoveda();
      revisarNovedades();
      break;
    }
    case 's': snapshot(m); break;
    case 'pj': agregarOtro(m.p); break;
    case 'pl':
      otros.delete(m.id); castOtros.delete(m.id); aurasP.delete(m.id);
      if (objetivo && objetivo.k === 'p' && objetivo.id === m.id) objetivo = null;
      break;
    case 'ms': agregarMon(m.m); break;
    case 'capt': efectoCaptura(m); break;
    case 'eclosion': efectoEclosion(m); break;   // nacio una mascota mística (functions/mmo/mascotas.js)
    case 'v2': vec2 = m.l || {}; if ($('m-vec').classList.contains('on') && vecAbierto) pintarVecino(); break;
    case 'v2fin': efectoVecino(m); break;
    case 'cri': criaturas = m; if ($('m-cri').classList.contains('on')) pintarCriaturas(); break;
    case 'md': {
      const o = mons.get(m.id);
      if (m.fuera) { mons.delete(m.id); castMon.delete(m.id); aurasM.delete(m.id); if (objetivo && objetivo.k === 'm' && objetivo.id === m.id) objetivo = null; break; }
      // Tu golpe final se siente (sonido, pausa, sacudida, vibracion); las
      // muertes ajenas cercanas suenan bajito y las lejanas no suenan.
      const mio = (m.pr || []).some(p => p && p[0] === miId);
      const cerca = o && Math.abs(o.x - P.x) < VW * .75;
      if (o) {
        o.muereT = performance.now(); o.st = 2;
        if (cerca || mio) lanzarFX('muerte', o.x, o.y - o.alto * .45, o.alto / 60, false);
        if (mio) {
          sfx('muerte', .45);
          pausaGolpe = Math.max(pausaGolpe, performance.now() + 50);
          sacudir = Math.max(sacudir || 0, 3);
          if (TG && TG.HapticFeedback) vibrar('golpe'); else if (vibModo() === 'normal') try { navigator.vibrate && navigator.vibrate(12); } catch (e) {}
        } else if (cerca) sfx('muerte', .15);
      }
      if (o && MONSTRUOS[o.k] && MONSTRUOS[o.k].jefe) jefeVivo = null;
      castMon.delete(m.id); aurasM.delete(m.id);
      if (objetivo && objetivo.k === 'm' && objetivo.id === m.id) {
        // El objetivo pasa al monstruo vivo mas cercano (sin jefes): solo lo marca, no ataca solo.
        let sig = null, sd = 260;
        for (const x of mons.values()) {
          if (x.id === m.id || x.muereT || (MONSTRUOS[x.k] && MONSTRUOS[x.k].jefe)) continue;
          const d = distMon(x);
          if (d < sd) { sd = d; sig = x; }
        }
        objetivo = sig ? { k: 'm', id: sig.id } : null;
      }
      break;
    }
    case 'at': ataqueRemoto(m); break;
    case 'gana':
      if (m.coop) { flotante(m.x, m.y, '+' + m.xp + ' XP (grupo)', '#00eeff', 9); break; }
      for (let i = 0; i < Math.min(8, 2 + Math.floor(m.oro / 15)); i++) monedas.push({ x: m.x, y: m.y + 20, vx: (Math.random() - .5) * 5, vy: -4 - Math.random() * 3, t: 0 });
      flotante(m.x, m.y, '+' + m.xp + ' XP', '#c084fc', 10);
      if (m.chi) { flotante(m.x - 18, m.y - 44, '+' + m.chi + ' 🥤', '#c084fc', 9); if (yo && yo.chicha) { yo.chicha.p += m.chi; yo.chicha.hoy += m.chi; } }
      else if (m.chl) flotante(m.x - 18, m.y - 44, '🔒 🥤 desde Nv ' + CHICHA.nvPuntos + (TG || !soyInvitado ? '' : ' con cuenta'), '#a8a2b8', 8);   // candado de la chicha (primeras cazas con Nv < 10)
      if (m.cal) { const tp = TEMPORADAS.find(x => x.id === m.tp) || temporadaDe() || TEMPORADAS[0]; flotante(m.x + 18, m.y - 30, '+' + m.cal + ' ' + tp.emoji, tp.color, 10); if (yo) yo[tp.campo] = (yo[tp.campo] || 0) + m.cal; }
      if (m.oro > 0) flotante(m.x, m.y + 14, '+' + m.oro + ' oro', '#ffe600', 10);
      if (m.oro > 0 && P.pet && P.pet.mist) { P.pet.sal = performance.now() + 420; if (m.pd || m.item) P.pet.giro = performance.now() + 520; }   // la mística salta (y gira con oro doble o botín)
      if (m.pd) flotante(m.x, m.y - 14, '¡Oro doble!', '#f5c84c', 11);
      if (m.drops && m.drops.length) m.drops.forEach(d => { const pd = PODERES.find(p => p.id === d); if (pd) aviso('🎁 Encontraste: ' + pd.nombre, 'ok'); });
      if (m.item) {
        const rz = RAREZAS[m.item.r];
        flotante(m.x, m.y - 16, '★ ' + nombreItem(m.item), rz.color, m.item.r >= 2 ? 11 : 9);
        aviso('🎁 ' + rz.nombre + ': ' + nombreItem(m.item) + ' Nv' + m.item.nv + ' (' + textoBonos(m.item.b) + ')', m.item.r >= 2 ? 'jefe' : 'ok');
        if (m.item.r >= 2) { sfx('explosion', .3); for (let i = 0; i < 24; i++) particula(m.x, m.y, rz.color, 4); }
        if (m.item.r >= 2) ofrecerPresumir((m.item.r >= 3 ? '🌟 ¡Me cayó un objeto LEGENDARIO: ' : '✨ ¡Me cayó un objeto épico: ') + nombreItem(m.item) + '!', 'botin');
      }
      // Primera caza del personaje: botin garantizado (y nivel 2), con fiesta.
      if (m.primero) {
        paso('caza1');   // embudo: primera caza (ms desde el clic en entrar)
        flotante(m.x, m.y - 40, '¡PRIMER BOTÍN!', '#ffe600', 13);
        aviso('🎉 ¡Primer botín!' + (m.item ? ' ' + nombreItem(m.item) + (m.primero === 2 ? ' ya va equipado.' : m.item.vendido ? ' (bolsa llena: vendido).' : ' está en tu bolsa.') : ''), 'jefe');
        sfx('explosion', .3); sacudir = Math.max(sacudir, 6);
        for (let i = 0; i < 40; i++) particula(m.x, m.y, i % 2 ? '#ffe600' : '#c084fc', 5);
        if (vibOff()) {}
        else if (TG && TG.HapticFeedback) try { TG.HapticFeedback.notificationOccurred('success'); } catch (e) {}
        else if (navigator.vibrate) try { navigator.vibrate([60, 40, 120]); } catch (e) {}
      }
      sfx('moneda', .3);
      break;
    case 'ph': {
      const yoMismo = m.p === miId;
      const q = yoMismo ? P : otros.get(m.p);
      if (!q) break;
      if (m.esq) { flotante(q.x, q.y - 70, 'ESQUIVA', '#ffffff', 9); if (yoMismo) tono('esquiva'); break; }
      if (m.ab) flotante(q.x + 14, q.y - 84, '(' + m.ab + ' absorbido)', '#ffe9a8', 7);
      if (!m.d) break;
      if (yoMismo) {
        P.herido = 18; sfx('caida', .5); flotante(P.x, P.y - 70, '-' + m.d, '#ff3344', 11);
        // Retroceso: el golpe te aparta del monstruo (y corta el combo de pegado).
        const o = mons.get(m.from);
        if (o) o.atkT = performance.now();   // v481: zarpazo de la figura (dibujarFiguraMon)
        // Sin objetivo, el monstruo que te pega pasa a serlo (su marco dice quien es).
        if (o && !o.muereT && !objetivo) objetivo = { k: 'm', id: m.from };
        // Ni durante un lanzamiento ni mientras llega su confirmacion: el
        // retroceso movia al jugador y el servidor cancelaba el hechizo.
        if (o && !castYo && performance.now() > castPend) { P.vx = (P.x < o.x ? -1 : 1) * 7; if (P.suelo) { P.vy = -4; P.suelo = false; } }
        sacudir = Math.max(sacudir, 4);
        if (vibModo() === 'normal' && TG && TG.HapticFeedback) try { TG.HapticFeedback.impactOccurred('medium'); } catch (e) {}
      } else { q.herido = 18; flotante(q.x, q.y - 70, '-' + m.d, '#ff7777', 9); const o = mons.get(m.from); if (o) o.atkT = performance.now(); }
      break;
    }
    case 'cu': {
      // Curacion: numero verde sobre el curado (como en WoW).
      const q = m.p === miId ? P : otros.get(m.p);
      if (q) {
        flotante(q.x + (Math.random() - .5) * 14, q.y - 78, '+' + m.n + (m.c ? '!' : ''), '#4ade80', m.c ? 12 : 10);
        if (q === P || m.de === miId) tono('cura');
        for (let i = 0; i < 8; i++) particula(q.x + (Math.random() - .5) * 26, q.y - 10 - Math.random() * 40, '#4ade80', 1.5);
      }
      break;
    }
    case 'pm':
      if (m.p !== miId) { const o = otros.get(m.p); if (o) o.muerto = true; }
      castOtros.delete(m.p); aurasP.delete(m.p);
      if (m.p === miId) castYo = null;
      break;
    case 'res': {
      const q = m.p === miId ? P : otros.get(m.p);
      if (q) { for (let i = 0; i < 40; i++) particula(q.x, q.y - 30, i % 2 ? '#ffe600' : '#ffffff', 4); flotante(q.x, q.y - 90, '¡RESUCITADO!', '#ffe600', 12); }
      if (m.p === miId) { P.muerto = false; $('m-muerte').classList.remove('on'); aviso('✝ ' + (m.de || 'Un sacerdote') + ' te devolvió la vida.', 'ok'); sfx('explosion', .4); }
      else { const o = otros.get(m.p); if (o) o.muerto = false; }
      break;
    }
    case 'lv': {
      const quien = m.p === miId ? P : otros.get(m.p);
      if (quien) {
        for (let i = 0; i < 40; i++) particula(quien.x, quien.y - 30, ['#ffe600', '#00ff88', '#ff3cf0'][i % 3], 5);
        flotante(quien.x, quien.y - 95, '¡NIVEL ' + m.lv + '!', '#ffe600', 14);
      }
      if (m.p === miId) {
        // Lo que gano al subir: deltas de ATQ, DEF y vida (si algo falla, el aviso sale sin ellos).
        let extra = '';
        try {
          if (yo && m.lv > 1) {
            const a = statsJugador(m.lv - 1, yo.skin, yo.eq, yo.clase, yo.espec, yo.tal, yo.runas, yo.arma), b = statsJugador(m.lv, yo.skin, yo.eq, yo.clase, yo.espec, yo.tal, yo.runas, yo.arma);
            const da = (b.atk | 0) - (a.atk | 0), dd = (b.def | 0) - (a.def | 0), dv = (b.maxHp | 0) - (a.maxHp | 0);
            if (da > 0) extra += ' · ⚔ ATQ +' + da;
            if (dd > 0) extra += ' · 🛡 DEF +' + dd;
            if (dv > 0) extra += ' · ❤ Vida +' + dv;
          }
        } catch (e) { extra = ''; }
        aviso('Has alcanzado el nivel ' + m.lv + '.' + extra, 'ok'); tono('nivel'); if (m.lv === 60 || m.lv >= NIVEL_MAX) ofrecerPresumir('🏆 ¡Llegué al nivel ' + m.lv + (m.lv >= NIVEL_MAX ? ', el máximo,' : '') + ' en Duende Quest!', 'nv60'); else if (m.lv >= 10 && m.lv % 5 === 0) ofrecerPresumir('⭐ ¡Llegué al nivel ' + m.lv + ' en Duende Quest!', 'nivel'); }
      else if (quien) { quien.lv = m.lv; if (m.mx) quien.mx = m.mx; if (m.rmx) quien.rmx = m.rmx; }
      break;
    }
    case 'pa': { const o = otros.get(m.p); if (o) { o.fc = m.fc || ''; o.sk = m.sk; o.ar = m.ar; o.mx = m.mx; o.ti = m.ti || ''; o.cl = m.cl || ''; o.rmx = m.rmx || 0; o.hn = m.hn || ''; o.hc = m.hc | 0; o.mo = m.mo || ''; o.es = m.es || ''; o.tn = m.tn || ''; o.ma = m.ma || ''; o.gm = m.gm || 0; o.gi = m.gi || 0; o.cc = m.cc || null; o.ap = m.ap || null; } break; }
    case 'hb': habilidadRemota(m); break;
    case 'cast': {
      const h = m.id === 'hogar' ? { nombre: 'Piedra de Hogar' } : m.id === 'montar' ? { nombre: 'Invocar montura' } : m.id === 'recolectar' ? { nombre: 'Recogiendo' } : m.id === 'pescar' ? { nombre: '🎣 Pescando' } : habPorId(m.id);
      const c = { id: m.id, nombre: h ? h.nombre : '', ini: performance.now(), fin: performance.now() + m.ms, tg: m.tg };
      if (m.p === miId) { castYo = c; castPend = 0; verLanzar(true); $('lanzar').classList.remove('mal'); tono(m.id === 'montar' ? 'montar' : 'lanzar'); }
      else castOtros.set(m.p, c);
      break;
    }
    // Pesca: pico. Hay que tirar (E o el boton) antes de que acabe la ventana.
    // Torre del Duende: el piso en el que vais (y cuanto le queda).
    case 'torre':
      // Marca nueva de la semana cada 5 pisos: ofrecer presumirla (con tu enlace).
      if (m.mejor >= 5 && m.mejor % 5 === 0 && m.piso === m.mejor && m.mejor > ((torreInfo && torreInfo.mejor) || 0)) ofrecerPresumir(`🗼 ¡Llegué al piso ${m.mejor} de la Torre del Duende! ¿Me superas?`, 'torre');
      torreInfo = { mod: m.en ? (m.mod || '') : (torreInfo ? torreInfo.mod : ''), jefe: m.en ? !!m.jefe : (torreInfo ? torreInfo.jefe : false), piso: m.piso, fin: m.limpio ? 0 : m.en ? performance.now() + m.en : (torreInfo ? torreInfo.fin : 0), mejor: m.mejor !== undefined ? m.mejor : (torreInfo ? torreInfo.mejor : 0) };
      pintarSubMapa();
      break;
    case 'pica':
      castYo = { id: 'pica', nombre: '🐟 ¡PICA!', ini: performance.now(), fin: performance.now() + m.ms, tg: 0 };
      verLanzar(true); $('lanzar').classList.remove('mal');
      tono('nivel'); vibrar('warning');
      { const p = pesqueroDe(mapaId); if (p) for (let k = 0; k < 10; k++) particula(p.x, SUELO - 14, '#93c5fd', 2); }
      break;
    case 'pescado': {
      const p = pesqueroDe(mapaId);
      if (p) for (let k = 0; k < 18; k++) particula(p.x, SUELO - 8, m.dorado ? '#facc15' : '#93c5fd', 3);
      flotante(P.x, P.y - 80, m.dorado ? 'Pez Dorado' : '+' + m.cant + ' Pescado', m.dorado ? '#facc15' : '#93c5fd', 12);
      sfx('moneda', .4);
      break;
    }
    case 'castFin':
      if (m.p === miId) {
        if (castYo && !m.ok) { tono('cortado'); $('lanzar').classList.add('mal'); ponTxt($('lanzar-t'), 'Interrumpido'); setTimeout(() => { if (!castYo) verLanzar(false); }, 450); }
        else verLanzar(false);
        castYo = null;
      } else castOtros.delete(m.p);
      break;
    case 'mcast': castMon.set(m.id, { nombre: m.nombre, ini: performance.now(), fin: performance.now() + m.ms, int: !!m.int }); break;
    case 'mcastFin': {
      castMon.delete(m.id);
      const o = mons.get(m.id);
      if (o && m.int) { flotante(o.x, o.y - o.alto - 20, '¡INTERRUMPIDO!', '#ffae00', 10); sfx('golpe', .4); }
      break;
    }
    case 'mesq': flotante(P.x, P.y - FIS.jugH - 14, '¡Esquivado!', '#67e8f9', 12); break;   // el dash evitó un golpe (servidor)
    case 'au': {
      const mapaA = m.k === 'm' ? aurasM : aurasP;
      const id = m.k === 'p' && m.id === miId ? miId : m.id;
      let a = mapaA.get(id);
      if (!a) { a = {}; mapaA.set(id, a); }
      if (m.ms === 0) delete a[m.a];
      else a[m.a] = m.ms < 0 ? Infinity : performance.now() + m.ms;
      break;
    }
    case 'no': errorRojo(m.m); break;
    case 'mton':
      if (yo) yo.mton = m.total;
      if (modoAnuncio()) { pintarHud(); break; }   // modo anuncio: se guarda, pero sin aviso de mTON
      flotante(P.x, P.y - 110, '+' + m.n + ' mTON', '#00eeff', 12);
      aviso('💎 +' + m.n + ' mTON (tienes ' + tonTxt(m.total) + ' TON) — ' + ({ jefe: 'por el jefe', mundial: 'por el jefe mundial', diaria: 'por la caza del día' }[m.motivo] || ''), 'ok');
      sfx('moneda', .5);
      for (let i = 0; i < 20; i++) particula(P.x, P.y - 40, '#00eeff', 4);
      pintarHud();
      break;
    case 'factura': abrirFactura(m); if (window.dqMedir) window.dqMedir('InitiateCheckout', {}, m.codigo); break;   // pixel de Meta con permiso (js/medir.js); mismo eventID que el servidor
    case 'gastos': gastosInfo = m; if ($('m-mm').classList.contains('on')) pintarMisticas(); break;   // gastos en $DUENDE y quema (functions/mmo/gastos.js)
    case 'pedidoSol': mostrarPedidoSol(m); if (window.dqMedir) window.dqMedir('InitiateCheckout', {}, m.codigo); break;
    case 'pedidoYape': mostrarPedidoYape(m); if (window.dqMedir) window.dqMedir('InitiateCheckout', {}, m.codigo); break;
    case 'buzon': regalo2.alBuzon(m); break;
    case 'regalo': regalo2.alRegalo(m); break;
    case 'avisoTg': avisoTgPed2 = !!(m && m.pedido); peleaT2 = Date.now(); avisoTg2.alOferta(m); break;   // «Avísame por Telegram» (avisotg.js); llega justo tras cazar: cuenta como pelea
    case 'avisoTgOk': avisoTg2.alOk(m); break;
    case 'fondo': fondoInfo = m; if ($('m-wallet').classList.contains('on')) pintarWallet(); break;
    case 'login': mostrarLogin(m); if (m.vuelta) aviso(`🎉 ¡Bienvenido de vuelta! ${m.vuelta.dias} días fuera: +${m.vuelta.oro.toLocaleString('es', { useGrouping: 'always' })} oro, ${m.vuelta.pociones} pociones y ${m.vuelta.item}.`, 'ok', 8000); break;
    case 'logro':
      aviso('Logro desbloqueado: ' + m.titulo + (m.oro ? ' · +' + m.oro.toLocaleString('es', { useGrouping: 'always' }) + ' oro' : '') + '. Puedes llevar el título desde el inventario.', 'ok', 6000);
      vibrar();
      if (yo && (yo.nivel >= 5 || (yo.kills || 0) >= 30)) ofrecerPresumir('🏅 ¡Conseguí el logro «' + m.titulo + '»!', 'logro');
      sfx('explosion', .35);
      for (let i = 0; i < 30; i++) particula(P.x, P.y - 40, ['#ffe600', '#ff3cf0', '#00ff88'][i % 3], 5);
      break;
    case 'mundial': mundial = { vivo: m.vivo, en: m.en ? m.en - Date.now() + performance.now() : 0, k: m.k || '' }; break;
    case 'pw': efectoPoder(m.p, m.i); break;
    case 'cd': cdPoder[m.id] = performance.now() + m.hasta; break;
    case 'chat': mensajeChat(m); break;
    case 'grupo': grupo = m.g; pintarSocial(); break;
    case 'invitacion': mostrarInvitacion(m); break;
    // No tapa una invitacion de verdad (grupo, hermandad, duelo) sin contestar.
    case 'lfgAviso': if (!grupo && !($('invitacion').style.display === 'block' && $('invitacion').dataset.tipo !== 'lfg')) mostrarInvitacion({ ...m, lfg: 1, ms: 30000 }); break;
    case 'lfg': lfgLista = m.l || []; pintarLfg(); break;
    case 'herm': hermandad = m.h; pintarSocial(); break;
    case 'hermInv': mostrarInvitacion({ ...m, herm: 1 }); break;
    case 'reto': mostrarInvitacion({ ...m, duelo: 1 }); break;
    case 'duelo': empiezaDuelo(m); break;
    case 'dueloFin': finDuelo(m); break;
    case 'critDuelo': { const q = m.p === miId ? P : otros.get(m.p); if (q) flotante(q.x, q.y - 92, '¡CRÍTICO!', '#ffd34d', 10); break; }
    case 'buscador': abrirBuscador(); break;
    case 'diosPanel': pintarDios(m); break;
    case 'diosCopias': diosCopias = m; pintarDios(); break;
    case 'vincInfo': vincDatos = m; pintarVinc(); break;
    case 'vincCod': if (!m.inv) vincDatos = m; vincCod = { cod: m.cod, hasta: Date.now() + m.ms, inv: !!m.inv }; pintarVinc(); break;
    case 'vincConfirmar':
      if (confirm(`Esta cuenta ya tiene a ${m.nombre} (Nv ${m.nivel}). Si la vinculas, jugarás con ${m.destino} (Nv ${m.nivelDestino}) y ${m.nombre} quedará archivado (el equipo puede recuperarlo). ¿Seguir?`)) mandar({ t: 'vincUsar', cod: m.cod, forzar: true });
      break;
    case 'invTraer': try { sessionStorage.setItem('dq_vcod', m.cod); sessionStorage.setItem('dq_auto', '1'); } catch (e) {} aviso('📲 Trayendo a ' + (m.nombre || 'tu duende') + '…', 'ok', 4000); setTimeout(() => location.reload(), 900); break;
    case 'vincOk': aviso('🔗 ¡Cuentas vinculadas! Entrando con ' + m.nombre + '…', 'ok', 4000); setTimeout(() => location.reload(), 1500); break;
    case 'diosModo': if (yo) { yo.diosModo = m.modo; pintarDiosModos(); } break;
    case 'amigos': pintarAmigos(m); if (presumirPend && m.ref) { presumirPend = false; ofrecerPresumir(presumirTxt, undefined, true); aviso(document.querySelector('.modal.on, #dq-regalo.on, #dq-avtg.on') ? 'Enlace preparado. Al cerrar la ventana sale «Presumir».' : 'Enlace preparado. Pulsa «Presumir».'); } break;
    case 'muerte': resumenMuerte(m); break;
    case 'nodos': recibirNodos(m.l); break;
    case 'recogido': { const n = nodos.find(x => x.i === m.i); if (n) { n.listo = performance.now() + m.en; for (let k = 0; k < 14; k++) particula(n.x, SUELO - 14, m.tipo === 'hierba' ? '#4ade80' : '#cbd5e1', 3); } sfx('moneda', .3); break; }
    case 'tempFin': aviso(`🏆 Fin de la Temporada del Abismo ${m.mes}: ${m.liga ? 'liga ' + m.liga + ' · ' : ''}${m.gana ? '¡tu facción ganó! · ' : ''}+${m.oro.toLocaleString('es', { useGrouping: 'always' })} oro${m.items && m.items.length ? ' · ' + m.items.join(', ') : ''}.`, 'ok', 9000); vibrar(); break;
    case 'mae': if (yo) { yo.mae = m.n; aviso('⭐ ¡Maestría ' + m.n + '! Tu XP del nivel 60 ya no se pierde.', 'ok'); vibrar(); pintarHud(); } break;
    case 'tareas': if (yo) { yo.tareas = m; pintarHud(); if ($('m-mision').classList.contains('on')) pintarMision(); } break;
    case 'muros': muros = m.muros || []; if (instancia) instancia.hechos = m.hechos; pintarHud(); break;
    case 'mmx': { const o = mons.get(m.id); if (o) { o.mx = m.mx; o.hp = m.hp; } break; }
    case 'emote': emote(m.m); break;
    case 'vigia': { const o = mons.get(m.id); if (o) { flotante(o.x, o.y - (o.alto || 40) - 26, '!', '#ff3b3b', 18); if (m.p === undefined || m.p === miId) sfx('boton', .2); } break; }
    case 'secr': misSec = { s: new Set(m.s || []), r: m.r | 0 }; break;
    case 'secOk': secretoDescubierto(m); break;
    case 'diario': EX().recibir(m); break;
    case 'casa': casaInfo = m; CU().info(m); break;
    case 'patio': patioInfo = m; patioT = performance.now(); CU().patio(m); break;
    case 'apOk': for (let i = 0; i < 36; i++) particula(P.x + (Math.random() - .5) * 40, P.y - 20 - Math.random() * 50, i % 2 ? '#fdba74' : (verArmaPropia(m.ap) || {}).hoja || '#fff', 4); tono('captura'); sacudir = Math.max(sacudir, 6); break;
    case 'hogar': for (let i = 0; i < 30; i++) particula(P.x + (Math.random() - .5) * 50, P.y - 10 - Math.random() * 60, i % 2 ? '#ffd77a' : '#fb923c', 3.5); tono('captura'); break;
    case 'leyOk': EX().leyenda(m); tono('captura'); sacudir = Math.max(sacudir || 0, 6); for (let i = 0; i < 40; i++) particula(P.x + (Math.random() - .5) * 60, P.y - 20 - Math.random() * 60, i % 2 ? '#ffd54a' : '#ffffff', 4); break;
    case 'capFin': EX().capitulo(m); tono('captura'); break;
    case 'baile4': EX().baile(m); for (let i = 0; i < 60; i++) particula(P.x + (Math.random() - .5) * 300, P.y - 40 - Math.random() * 120, ['#f472b6', '#ffd54a', '#4ade80', '#38bdf8'][i % 4], 4); break;
    case 'chancay': chancayDice = { txt: m.m, hasta: performance.now() + 8000 }; break;
    case 'completada': completada(m); break;
    case 'ev': case 'cofres': case 'cofreA': recibirMundoAbierto(m); break;
    case 'vas': case 'vasR': case 'vasO': recibirVasijas(m); break;
    case 'lluvia': case 'estrA': recibirLluvia(m); break;   // v462
    case 'car': recibirCaravana(m); break;   // v464
    case 'quien': quienLista = m.r || []; pintarSocial(); break;
    case 'contactos': contactos = m.l || []; pintarSocial(); break;
    case 'inspeccion': pintarInspeccion(m); break;
    case 'tiendaTemp': ttemp = m.tp ? m : null; if ($('m-mision').classList.contains('on')) pintarMision(); break;   // tienda de la fiesta
    case 'pase': if (yo) { yo.pase = m.pase; if ($('m-mision').classList.contains('on')) pintarMision(); pintarPaseV(); } break;
    case 'gesto': if (m.id === 'huayno' && m.p === miId) tocarHuayno(); if (GESTOS[m.id]) { gestos.set(m.p, { id: m.id, t: performance.now() }); if (GESTOS[m.id].frase) burbujas.set(m.p, { txt: GESTOS[m.id].frase, hasta: performance.now() + 2600 }); if (m.p === miId) sfx('boton', .25); } break;
    case 'on': online = m.n; if (m.h) jugaronHoy = m.h; pintarSubMapa(); break;
    // Año Nuevo en vivo (hora de Lima): el saludo llega como 'toast'; aqui solo la vibracion de fiesta.
    case 'anoNuevo': vibrar('success'); break;
    case 'fuegos': break;
    case 'fiesta': recibirFiesta(m); break;
    case 'mec': recibirMec(m); break;
    case 'esp2': recibirEsp2(m); break;   // v491: especial avisado de un monstruo (especiales2d.js)
    case 'esp2f': finEsp2(m); break;
    case 'mfur': { const o = mons.get(m.id); if (o) { flotante(o.x, o.y - (o.alto || 40) - 22, '¡Furioso!', '#ff4d4d', 11); for (let i = 0; i < (ligero ? 6 : 14); i++) particula(o.x, o.y - (o.alto || 40) / 2, '#ef4444', 3); o.furT = performance.now(); } break; }
    case 'trato': case 'suerte': case 'frag': case 'infusion': COM.mensaje(m); break;
    // Cuenta regresiva de Año Nuevo («🎆 n…»): cada numero reemplaza al anterior (sin apilar 10 avisos).
    case 'chicha_rec': if (tabInv === 'chicha') pintarChicha(); break;   // ya reclamó: que vea su código y el botón de WhatsApp
    case 'toast': if (/^🎆 \d+…$/.test(m.m || '')) { document.querySelectorAll('.aviso').forEach(a => { if (/^\d+…$/.test(a.textContent)) a.remove(); }); aviso(m.m, 'ok', 1500); break; }
      if (!m.ok) vivo.fallo();   // «no se pudo»: sacudida corta del boton o tarjeta que se acaba de tocar (js/vivo.js)
      if (!(modoAnuncio() && SIN_CRIPTO_RE.test(m.m || ''))) aviso(m.m, m.ok ? 'ok' : '', m.imp ? 9000 : undefined); if (m.yapeOk && $('m-sol')) $('m-sol').classList.remove('on'); if (m.hab) { $('acciones').innerHTML = ''; pintarHud(); } break;
    case 'aviso': aviso(m.m, 'jefe'); lineaChat(null, sinEmoji(m.m)); sfx('explosion', .3); break;
    case 'snap':
      if (m.carga) {
        // Carga del guerrero: estela desde donde estaba hasta el objetivo.
        for (let i = 0; i < 18; i++) { const k = i / 18; particula(P.x + (m.x - P.x) * k, P.y - 30, '#c79c6e', 2); }
        sfx('corte2', .45); sacudir = Math.max(sacudir, 6);
      }
      P.x = m.x; P.y = m.y; P.vx = 0; P.vy = 0; if (m.f) P.f = m.f;
      // Reconciliacion: los 'mv' siguientes llevan este numero; hasta entonces el
      // servidor ignora las posiciones viejas que ya iban de camino (world.js, mover).
      if (m.n) { snapVisto = m.n; ultimoEnviado = ''; enviadoT = 0; }
      break;
    case 'ranking': pintarRanking(m.r, m.sem, m.finSem, m.des, m.dsem, m.af, m.duel, m.elo, m.torre, m.tmax, m.herm, m); break;
    case 'rankNv': recibirRankNv(m); break;
    case 'heredar': preguntarHeredar(m); break;
    case 'llave': abrirNavegador({ TG, mandar, pagina: '/mmo/' }); break;
    case 'vincProbar': { const tx = respuestaUnir(m); if (tx) aviso(tx, m.ok ? 'ok' : undefined, 7000); break; }
    case 'llaveOk': guardarAparato(m.tok); aviso('🔗 Entraste con tu cuenta de Telegram. Este navegador la recordará.', 'ok', 5000); break;
    case 'err':
      // En Telegram no se cae en silencio a un invitado nuevo de Nv 1 (la sesion de mas de 24 h caduca): se pide reabrir.
      // Enlace de Telegram usado o caducado: se olvida y se reconecta con lo que haya (correo o invitado).
      if (m.auth === 'llave' || m.auth === 'dt' || m.auth === 'ck') { aviso(falloAparato(m.auth)); reintentos = 0; break; }
      if (m.auth && m.auth !== 'inv' && TG) { fatal = true; mostrarError('Tu sesión de Telegram caducó. Cierra el juego y vuelve a abrirlo desde el bot: entrarás con tu duende.', { tg: true }); break; }
      // Duende abierto en otra pestaña o dispositivo: se ofrece 'Jugar aquí' o 'Cerrar'; nunca se reconecta solo.
      if (m.dup) { fatal = true; dormido = false; mostrarError(m.m || 'Tu duende se abrió en otro dispositivo o pestaña.', { dup: true }); break; }
      if (m.auth && m.auth !== 'inv' && !forzarInvitado) {
        // El servidor cierra el socket; onclose reconecta solo, ya como invitado.
        forzarInvitado = true; reintentos = 0;
        aviso('No pudimos verificar tu cuenta: entras como invitado (tu personaje de la cuenta no se toca). Cierra y vuelve a abrir el juego para entrar con ella.');
        break;
      }
      // Mundo lleno o demasiadas conexiones desde tu red: se dice por que, se reintenta
      // solo (cada vez un poco mas tarde, con azar) y se ofrece el arcade mientras.
      if (m.lleno) { avisoLleno(m); break; }
      // Rechazo suave (servidor ocupado, la cuenta ya estaba entrando, prueba de
      // trabajo): el servidor cierra y onclose vuelve solo pasado 'reintentar' ms.
      if (m.reintentar && !m.fatal) {
        retrasoRec = Math.min(30000, Math.max(300, +m.reintentar || 1500));
        if (m.pow) { powCeros = Math.max(1, Math.min(5, m.pow | 0)); powNonce = null; }
        else aviso(m.m);
        break;
      }
      if (m.fatal) { fatal = true; dormido = !!m.inactivo; mostrarError(m.m); }
      else aviso(m.m);
      break;
  }
}

// Cliente viejo en cache frente a un servidor nuevo (mapa o monstruo que no
// conoce): se recarga una sola vez cada 2 min. Si la pagina siguiera vieja
// (cache del WebView), se pide cerrar y abrir en vez de recargar en bucle.
// El servidor manda su VERSION (data.js) en 'bienvenido': si es mayor que la de este
// cliente, se recarga solo en el pueblo (o pasados 15 min fuera de mazmorras), sin
// pago abierto, sin ventanas abiertas y sin escribir en el chat. Sustituye a mirar
// la pagina cada pocos minutos: al publicar, el servidor se reinicia y todos reconectan.
let verServ = 0, verServT = 0;
function versionServidor(v) {
  if (!(v > VERSION) || verServ) return;
  let ya = 0; try { ya = +sessionStorage.getItem('dq_recargaVer') || 0; } catch (e) {}
  if (Date.now() - ya < 10 * 60000) return;   // la recarga anterior no la trajo (cache): sin bucle
  verServ = v; verServT = Date.now();
  aviso('✨ Hay una versión nueva del juego: se actualiza al volver al pueblo.', 'ok');
}
setInterval(() => {
  if (!verServ || !yo || document.hidden || P.muerto || fatal) return;
  if (mapaId !== 'pueblo' && (Date.now() - verServT < 15 * 60000 || instancia || (MAPAS[mapaId] && MAPAS[mapaId].instancia))) return;
  if (Date.now() - (window.dqPagoT || 0) < 10 * 60000 || document.querySelector('.modal.on') || chatAbierto() || ($('chat-in').value || '').trim()) return;
  try { sessionStorage.setItem('dq_recargaVer', String(Date.now())); } catch (e) {}
  location.reload();
}, 5000);

function versionNueva() {
  fatal = true;
  try { if (ws) ws.close(); } catch (e) {}
  let ya = 0;
  try { ya = +sessionStorage.getItem('dq_recargaVer') || 0; } catch (e) {}
  if (Date.now() - ya < 120000) { mostrarError('Hay una versión nueva del juego. Cierra y vuelve a abrir el juego para actualizarlo.'); return; }
  try { sessionStorage.setItem('dq_recargaVer', String(Date.now())); } catch (e) {}
  mostrarError('Hay una versión nueva del juego. Actualizando…');
  setTimeout(() => location.reload(), 1200);
}

let fundido = 0;
// Cruce de zona sin corte (por el borde, caminando): sin fundido a negro. Se
// guarda una foto de la escena y se funde con la zona nueva mientras la
// camara parte de donde estaba el duende en pantalla, asi el mundo "sigue".
let cruce = 0, cruceC = null;
function entrarMapa(m) {
  if (m.mapa !== 'casa' && casaInfo) { casaInfo = null; CU().salir(); }   // v485
  if (m.mapa !== 'patio' && patioInfo) { patioInfo = null; CU().salir(); }   // v487
  // Antes de tocar mapaId: un mapa desconocido reventaba aqui y dejaba la
  // pantalla de carga colgada (y el bucle de pintado fallando cada fotograma).
  if (!MAPAS[m.mapa]) { versionNueva(); return; }
  const sinCorte = !!(m.sc && mapaId && m.mapa !== mapaId && MAPAS[mapaId]);
  const enPantalla = P.x - camX, vx = P.vx;
  if (m.mapa !== mapaId) {
    if (sinCorte) {
      try { cruceC = cruceC || document.createElement('canvas'); cruceC.width = cv.width; cruceC.height = cv.height; cruceC.getContext('2d').drawImage(cv, 0, 0); cruce = 1; } catch (e) { cruce = 0; }
    } else { fundido = 1; if (mapaId) tono('portal'); }
  }
  mapaId = m.mapa;
  otros.clear(); mons.clear(); efectos = []; textos = []; balas = []; burbujas.clear(); jefeVivo = null;
  objetivo = null; duelo = null; castOtros.clear(); castMon.clear(); aurasM.clear(); proyectiles = []; zonas = [];
  muros = m.muros || []; instancia = m.inst || null; nodos = [];
  for (const id of [...aurasP.keys()]) if (id !== miId) aurasP.delete(id);
  P.x = m.x; P.y = SUELO; P.vx = sinCorte ? vx : 0; P.vy = 0; P.suelo = true; P.px = P.x; P.py = P.y;
  m.jugadores.forEach(agregarOtro);
  m.mons.forEach(agregarMon);
  const mp = MAPAS[mapaId];
  pedirZona(mapaId);   // fondos y monstruos de esta zona, antes que el resto diferido
  $('h-mapa').textContent = mp.nombre;
  // El nombre de la zona se ve unos segundos al entrar y luego se esconde (antes quedaba fijo bajo los botones).
  { const mn = $('mapa-nom'); if (mn) { mn.classList.add('ver'); clearTimeout(mn._t); mn._t = setTimeout(() => mn.classList.remove('ver'), 6000); } }
  pintarSubMapa();
  if (yo) pintarHud();   // la linea de mision/mazmorra cambia con el mapa
  camX = sinCorte ? P.x - enPantalla : Math.max(0, Math.min(mp.ancho - VW, P.x - VW / 2));
  $('carga').style.display = 'none';
  aviso('📍 ' + mp.nombre + (sinCorte && mp.nv ? ' · Nivel ' + mp.nv[0] + '-' + mp.nv[1] : ''));
  // La leyenda de la zona, una vez por sesion (la misma frase que en ORIGINS).
  const lz = LORE_ZONAS[mapaId];
  if (lz && !antesMis2() && !loreZonaVista.has(mapaId)) {   // v557: la leyenda espera a la mision 3
    const idL = mapaId; loreZonaVista.add(idL); setTimeout(() => { if (mapaId === idL) aviso('📜 ' + lz.intro, '', 9000); }, 1800); }
}
const loreZonaVista = new Set();

let online = 0;
let torreInfo = null;   // { piso, fin, mejor } dentro de la Torre
const textoMinutos = ms => Math.floor(ms / 60000) + ' min' + (ms % 60000 ? ' y ' + Math.round(ms % 60000 / 1000) + ' s' : '');
function pintarSubMapa() {
  const mp = MAPAS[mapaId];
  if (!mp.torre) torreInfo = null;
  const base = mp.torre ? (torreInfo && torreInfo.mejor ? 'Tu marca esta semana: piso ' + torreInfo.mejor : 'Torre') : mp.instancia ? (MAZMORRAS[mp.mazmorra] && MAZMORRAS[mp.mazmorra].banda ? 'Banda' : 'Mazmorra') + (instancia ? ' · Nv ' + instancia.nv + (instancia.k ? ' · ⚡+' + instancia.k : '') : '') : mp.zona && mp.nv ? 'Nivel ' + mp.nv[0] + '-' + mp.nv[1] : 'Zona segura';
  const cl = climaDe(mapaId);
  $('h-mapa-sub').textContent = base + (cl ? (cl === 'nieve' ? ' · Nieve' : ' · Lluvia') : '') + (online ? ' · ' + online + ' en línea' : '') + (jugaronHoy > online ? ' · ' + jugaronHoy + ' hoy' : '');
}

// Auras que llegan con el jugador/monstruo (las que ya tenia puestas).
function aurasDeServidor(au) {
  const r = {}, ahora = performance.now();
  for (const a in (au || {})) r[a] = au[a] < 0 ? Infinity : ahora + au[a];
  return r;
}

function agregarOtro(p) {
  if (p.id === miId) return;
  otros.set(p.id, { id: p.id, n: p.n, lv: p.lv, sk: p.sk, ar: p.ar, ti: p.ti || '', cl: p.cl || '', hn: p.hn || '', hc: p.hc | 0, mo: p.mo || '', es: p.es || '', tn: p.tn || '', ma: p.ma || '', cc: p.cc || null, ap: p.ap || null, fc: p.fc || '', gm: p.gm || 0, gi: p.gi || 0, rmx: p.rmx || 0, rec: 0, fl: 0, x: p.x, y: p.y, f: p.f, a: 0, hp: p.hp, mx: p.mx, muerto: p.muerto, buf: [{ t: performance.now(), x: p.x, y: p.y }], herido: 0, atk: 0, paso: 0 });
  aurasP.set(p.id, aurasDeServidor(p.au));
}

function agregarMon(d) {
  // Tipo nuevo que este JS no conoce: se ignora (el snapshot ya salta los ids
  // que no estan en mons) en vez de cortar la carga del mapa.
  if (!MONSTRUOS[d.k]) { if (!agregarMon.avisado) { agregarMon.avisado = true; aviso('Hay una versión nueva del juego: recarga para verlo todo.', 'ok', 8000); } return; }
  const st = statsMonstruo(d.k, d.nv);
  const o = { id: d.id, k: d.k, nv: d.nv || MONSTRUOS[d.k].nivel, x: d.x, y: d.y, f: d.f, hp: d.hp, mx: d.mx, st: d.st, fl: 0, alto: st.alto, w: st.w, h: st.h, buf: [{ t: performance.now(), x: d.x, y: d.y }], nace: performance.now(), muereT: 0, golpeT: 0 };
  if (d.an) o.an = 1;   // v567: ancestral (Nv 61-100): borde dorado
  if (d.ex) o.ex = d.ex;   // invasor, capitan o raro (ver MUNDO ABIERTO)
  mons.set(d.id, o);
  aurasM.set(d.id, aurasDeServidor(d.au));
  if (MONSTRUOS[d.k].jefe) jefeVivo = o;
}

// Hora de la ultima foto: quien lleva >1,5 s sin llegar en ella (fuera del tope de
// cercanos) no se dibuja ni sale en el minimapa (si no, quedaria congelado en pantalla).
let ultFotoT = 0;
const fueraDeFoto = q => !!q.snapT && ultFotoT - q.snapT > 1500;
// Reloj de las fotos (v453): cada foto trae la hora del servidor (k) en que se calcularon las posiciones.
// Se pasa a la hora local con el desfase minimo visto (la foto que llego mas rapido), asi las muestras quedan
// separadas 100 ms exactos aunque la red las entregue a saltos; antes se usaba la hora de llegada y cada
// retraso de red se veia como un tiron. relojJit mide cuanto llegan tarde de media para ajustar el retraso.
let relojOff = null, relojJit = 20;
function horaFoto(m, ahora) {
  if (typeof m.k !== 'number') return ahora;   // servidor viejo: como antes
  const d = ahora - m.k;
  if (relojOff === null || d < relojOff || d - relojOff > 1500) relojOff = d;   // >1,5 s: pestaña dormida o reloj cambiado
  else relojOff += 0.001 * (d - relojOff);   // deriva lenta de los relojes
  relojJit += 0.05 * (Math.min(300, d - relojOff) - relojJit);
  return m.k + relojOff;
}
// Las muestras siempre en orden de hora (la inicial lleva la hora local de llegada, que puede ser mayor).
function meterMuestra(b, s) { while (b.length && b[b.length - 1].t >= s.t) b.pop(); b.push(s); if (b.length > 6) b.shift(); }
// El retraso extra cambia despacio (como mucho 4 ms por cada 100 ms): si saltara de golpe, el tiempo de dibujo
// iria a tirones y se veria igual que la red mala que queremos tapar.
const retrasoSuave = { v: 0, t: 0 };
function retrasoFoto(base) {
  const ahora = performance.now();
  if (ahora !== retrasoSuave.t) {
    const obj = Math.min(160, Math.max(0, relojJit * 1.8 - 5)), paso = Math.min(100, ahora - retrasoSuave.t) * 0.04;
    retrasoSuave.v += Math.max(-paso, Math.min(paso, obj - retrasoSuave.v)); retrasoSuave.t = ahora;
  }
  return base + retrasoSuave.v;
}
function snapshot(m) {
  const ahoraL = performance.now();
  const t = horaFoto(m, ahoraL);
  ultFotoT = ahoraL;
  for (const r of m.p) {
    const [id, x, y, f, a, hp, mx, fl, rec, rmx, cp, edad] = r;
    if (id === miId) {
      P.hp = hp; P.maxHp = mx; P.fl = fl; P.escudo = !!(fl & FJ.escudo); P.fuego = !!(fl & FJ.fuego);
      P.rec = rec || 0; P.recMax = rmx || 0; P.combo = cp || 0;
      // El "yo" ya no llega tras cada golpe: se mantiene al dia aqui para que
      // pintarHud (que copia de yo) no vuelva un instante a la vida vieja.
      if (yo) { yo.hp = hp; yo.maxHp = mx; yo.rec = P.rec; yo.recMax = P.recMax; yo.combo = P.combo; }
      continue;
    }
    const o = otros.get(id);
    if (!o) continue;
    // Los jugadores mandan su posicion cada ~200 ms al correr: la foto repetida
    // no se guarda (si no, se veria anda-para-anda); quieto, se refresca a los 300 ms.
    // Con mucha gente el servidor solo manda a los cercanos: quien vuelve tras un rato aparece donde esta, sin deslizarse.
    if (o.snapT && ahoraL - o.snapT > 1000) o.buf.length = 0;
    o.snapT = ahoraL;
    const ub = o.buf[o.buf.length - 1];
    // Con la edad (v453) la muestra lleva la hora en que el servidor recibio esa posicion, no la del tick: sin el
    // error de hasta 100 ms que hacia ver al otro jugador avanzar a empujones.
    const tm = typeof edad === 'number' && typeof m.k === 'number' ? t - edad : t;
    if (!ub || ub.x !== x || ub.y !== y || ub.f !== f || ub.a !== a || (tm === t && t - ub.t > 300)) meterMuestra(o.buf, { t: tm, x, y, f, a });
    // v453: la orientacion (f) y la animacion (a) no se ponen aqui: van en la muestra y las aplica interpolar, al ritmo de la posicion.
    o.hp = hp; o.mx = mx; o.fl = fl; o.escudo = !!(fl & FJ.escudo); o.fuego = !!(fl & FJ.fuego); o.muerto = !!(fl & FJ.muerto);
    o.rec = rec || 0; o.rmx = rmx || 0;
  }
  // Monstruos que entran a la vista: el servidor solo manda los cercanos y los
  // nuevos para este cliente llegan completos en 'mn' (world.js, monstruosDe).
  if (m.mn) for (const d of m.mn) agregarMon(d);
  const vistos = new Set();
  for (const r of m.m) {
    const [id, x, y, f, st, hp, fl] = r;
    vistos.add(id);
    const o = mons.get(id);
    if (!o) continue;
    meterMuestra(o.buf, { t, x, y, f });
    if (hp < o.hp) o.golpeT = ahoraL; o.hp = hp; o.fl = fl || 0;
    if (st === 2 && !o.muereT) o.muereT = ahoraL;
    o.st = st;
  }
  for (const [id, o] of mons) if (!vistos.has(id) && (!o.muereT || ahoraL - o.muereT > 2000)) { mons.delete(id); aurasM.delete(id); }
  balas = (m.b || []).map(([id, x, y, vx, vy, jefe]) => ({ id, x, y, vx, vy, jefe, t: ahoraL }));
  zonas = (m.z || []).map(([id, x0, x1, act, color, j]) => ({ id, x0, x1, act, color, j }));
  if (jefeVivo && !mons.has(jefeVivo.id)) jefeVivo = null;
  if (objetivo && objetivo.k === 'm' && !mons.has(objetivo.id)) objetivo = null;
}

// Posicion interpolada ~110 ms en el pasado: los otros se ven suaves aunque
// el servidor solo mande 10 fotos por segundo. Los jugadores van a ~230 ms
// porque su posicion llega cada ~200 ms (ahorro de mensajes).
// v453: el retraso se adapta a la red (retrasoFoto) y, si la foto siguiente aun no llego, se sigue la
// marcha unos 90 ms con la ultima velocidad en vez de quedarse quieto y luego saltar. La orientacion
// tambien va con retraso (antes el monstruo se daba la vuelta antes de llegar al punto donde gira).
function interpolar(o, retraso = 110) {
  const ahora = performance.now(), t = ahora - retrasoFoto(retraso);
  const b = o.buf;
  if (!b.length) return;
  // Velocidad en pantalla suavizada (px/ms) de lo que se dibujo el cuadro anterior: la usa la animacion de andar.
  if (o._ix !== undefined && ahora > o._it) o.vxI = (o.vxI || 0) * .6 + .4 * (o.x - o._ix) / (ahora - o._it);
  const dtC = o._it ? Math.min(100, ahora - o._it) : 0;
  o._ix = o.x; o._it = ahora;
  const giro = s => { if (s.f !== undefined && !(o.atk > 0)) o.f = s.f; if (s.a !== undefined) o.a = s.a; };
  let nx, ny;
  const u = b[b.length - 1];
  if (b.length === 1 || t <= b[0].t) { nx = b[0].x; ny = b[0].y; giro(b[0]); }
  else if (t > u.t) {
    const a = b[b.length - 2], dt = Math.max(1, u.t - a.t);
    // Quieto (jugador en reposo) o mucho rato sin datos: no se inventa marcha.
    const ext = u.a === 0 || dt > 450 ? 0 : Math.min(t - u.t, retraso >= 200 ? 220 : 90);
    let vx = (u.x - a.x) / dt, vy = (u.y - a.y) / dt;
    if (Math.abs(vx) > 1.2) vx = 0;   // teletransporte o portal: sin extrapolar
    if (Math.abs(vy) > 1.2) vy = 0;
    nx = u.x + vx * ext; ny = u.y + vy * ext * 0.5;
    giro(u);
  } else {
    for (let i = b.length - 1; i > 0; i--) {
      if (t >= b[i - 1].t) {
        const a = b[i - 1], c = b[i];
        const k = Math.min(1, (t - a.t) / Math.max(1, c.t - a.t));
        nx = a.x + (c.x - a.x) * k; ny = a.y + (c.y - a.y) * k;
        giro(k < .5 ? a : c);
        break;
      }
    }
  }
  if (nx === undefined) return;
  // Los jugadores mandan su posicion a ritmo irregular: un muelle corto (~55 ms) limpia los quiebres de
  // velocidad que quedan. Un salto grande (portal, reaparecer) se aplica de una.
  if (retraso >= 200 && dtC && o._sx !== undefined && Math.abs(nx - o._sx) < 160 && Math.abs(ny - o._sy) < 160) {
    const k = 1 - Math.exp(-dtC / 55);
    nx = o._sx + (nx - o._sx) * k; ny = o._sy + (ny - o._sy) * k;
  }
  o.x = o._sx = nx; o.y = o._sy = ny;
}

// Colores de los numeros de daño: 0 normal, 1 critico, 2 rayo/chispa,
// 3 aura de skin, 4 habilidad, 5 daño en el tiempo (sombras).
const COLOR_GOLPE = ['#ffffff', '#ff9900', '#00eeff', '#ff3cf0', '#ffe600', '#c084fc'];
function ataqueRemoto(m) {
  const quien = m.p === miId ? P : otros.get(m.p);
  const ahora = performance.now();
  if (m.vara) {
    // Disparo de vara: un proyectil del color de la clase hasta el objetivo.
    const o = m.varaP ? blancoJug(m.varaP === miId ? P : otros.get(m.varaP)) : mons.get(m.vara);
    if (quien && o) {
      const cl = m.p === miId ? (yo && yo.clase) : quien.cl;
      proyectiles.push({ x0: quien.x + (m.f || 1) * 14, y0: quien.y - 36, o, ini: ahora, dur: 180, color: cl === 'sacerdote' ? '#ffe9a8' : '#a78bfa', r: 4 });
      if (m.p === miId) sfx('corte2', .2);
      if (quien !== P) { quien.atk = 10; quien.f = m.f; }
    }
  } else if (m.p !== miId && quien && m.s >= 0) {
    quien.atk = 14; quien.paso = m.s; quien.f = m.f;
    lanzarFX(['corte_h', 'corte_arriba', 'corte_giro'][m.s], quien.x + m.f * 42, quien.y - 32, 1.05, m.f < 0, false, colorCorte(quien.sk, quien.ap));
  }
  for (const [id, dmg, tipo] of m.h) {
    const o = mons.get(id);
    if (!o) continue;
    o.golpeT = ahora;
    if (m.p === miId && quien) {
      o.empuje = { t: ahora, d: o.x >= quien.x ? 1 : -1 };
      // Pausa de impacto en el critico: un instante quieto que se siente.
      if (tipo === 1) pausaGolpe = ahora + 70;
    }
    const col = COLOR_GOLPE[tipo] || '#ffffff';
    const retraso = m.vara ? 170 : 0;
    const pintar = () => {
      // Por encima del nombre del monstruo (antes lo tapaba), y el critico
      // con su palabra y su sonido: se tiene que notar.
      flotante(o.x + (Math.random() - .5) * 16, o.y - o.alto - 30, (tipo === 1 ? '¡' : '') + dmg + (tipo === 1 ? '!' : ''), col, tipo === 1 ? 14 : tipo === 5 ? 9 : 11);
      if (tipo === 1 && m.p === miId) { flotante(o.x, o.y - o.alto - 50, '¡CRÍTICO!', '#ffd34d', 8); sfx('explosion', .18); }
      for (let i = 0; i < 4; i++) particula(o.x, o.y - o.alto / 2, col, 3);
    };
    if (retraso) setTimeout(pintar, retraso); else pintar();
    if (tipo === 2 && m.s !== -1) lanzarFX('rayo', o.x, o.y - o.alto / 2, .5, false);
    // Sin objetivo elegido, el primero que golpeas pasa a serlo.
    // (Nunca un cadaver: el 'md' llega antes que el golpe que mata.)
    // v557: el recuadro pasa al que pegas, salvo que el marcado lo eligieras tu (mano) y siga cerca.
    if (m.p === miId && tipo !== 5 && !o.muereT) { const mo = monObjetivo(); if (!objetivo || (mo && mo !== o && (distMon(mo) > 200 || (!objetivo.mano && !m.h.some(x => x[0] === mo.id))))) objetivo = { k: 'm', id }; }
  }
  if (m.h.length && m.p === miId && !(performance.now() - (P.golpePredicho || 0) < 600)) sfx('golpe', .35);
}

function efectoPoder(pid, i) {
  const quien = pid === miId ? P : otros.get(pid);
  if (!quien) return;
  const colores = ['#00ff88', '#00eeff', '#00eeff', '#ff6400'];
  for (let k = 0; k < 24; k++) particula(quien.x, quien.y - 30, colores[i], 5);
  if (i === 2) { lanzarFX('rayo', quien.x, quien.y - 60, 2.2, false); onda(quien.x, quien.y, 450, '#00eeff', 34, true); sfx('explosion', .5); if (pid === miId) sacudir = 10; }
  if (i === 0 && pid === miId) flotante(P.x, P.y - 80, '+HP', '#00ff88', 11);
}

// ── JUGADOR LOCAL ──
const teclas = {};
let tIzq = false, tDer = false;
let enviadoT = 0, ultimoEnviado = '', ultimoUrg = '';
let snapVisto = 0;   // numero de la ultima correccion ('snap' n) aplicada: va en cada 'mv' (sq)
let sacudir = 0;
const MENOS_MOV_C = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();

function congelado() { return !!(P.fl & FJ.bloque); }
function fisica() {
  if (!yo || P.muerto) return;
  const mp = MAPAS[mapaId];
  const izq = !congelado() && (teclas.ArrowLeft || teclas.KeyA || tIzq);
  const der = !congelado() && (teclas.ArrowRight || teclas.KeyD || tDer);
  let obj = 0;
  const vel = FIS.vel * velMontura(yo.montado) * (1 + talento(yo, 'agilidad')) * (yo.mv || 1) * (auraMia('reposicion') ? 1.25 : 1) * (yo.dios && yo.diosModo && yo.diosModo.vel ? 3 : 1);
  if (izq) obj -= vel; if (der) obj += vel;
  if (acerca) obj = pasoAcerca() * vel;   // pasoAcerca se anula solo si el jugador se mueve
  if (obj) P.f = obj > 0 ? 1 : -1;
  // Moverse cancela el lanzamiento (el servidor tambien lo hace; aqui se
  // ve al instante).
  if (obj && castYo) { if (castYo.id === 'pescar' || castYo.id === 'pica') errorRojo('Te moviste: se cortó el sedal.'); castYo = null; mandar({ t: 'cancelar' }); verLanzar(false); }
  viajePorBorde(izq, der);
  if (P.dash > 0) { P.dash--; P.vx = P.f * FIS.dashVel; }
  else P.vx += (obj - P.vx) * .3;
  if (P.dashCd > 0) P.dashCd--;
  P.vy += FIS.grav; if (P.vy > 16) P.vy = 16;
  const antesY = P.y;
  P.x = Math.max(12, Math.min(mp.ancho - 12, Math.min(topeMuros(), P.x + P.vx)));
  P.y += P.vy;
  const piso = sueloEn(mp, P.x, antesY, P.vy >= 0);
  if (P.y >= piso && antesY <= piso + 1 && P.vy >= 0) {
    if (!P.suelo && P.vy > 4) P.aplasta = Math.min(.24, P.vy * .018);
    if (!P.suelo && P.vy > 6) { sfx('caida', .2); for (let i = 0; i < 8; i++) particula(P.x + (i - 3.5) * 4, piso - 2, 'rgba(220,210,190,.8)', 1.6); if (P.vy > 11) onda(P.x, piso, 34, '#d6cbb5', 14); }
    P.y = piso; P.vy = 0; P.suelo = true; P.saltos = 0; P.aire = 0;
    if (P.bufSalto > 0) { P.bufSalto = 0; saltar(); }
  } else if (P.y < piso) { P.suelo = false; P.aire = (P.aire || 0) + 1; }
  if (P.bufSalto > 0) P.bufSalto--;
  if (P.y > SUELO) { P.y = SUELO; P.vy = 0; P.suelo = true; P.saltos = 0; }
  pasoSaltoG();
  // Polvo bajo los pies al correr (y una estela al hacer dash).
  if (P.suelo && Math.abs(P.vx) > 2.5 && frame % 7 === 0 && !ligero) particula(P.x - P.f * 10, P.y - 2, 'rgba(220,210,190,.6)', .9);
  if (P.dash > 0 && frame % 2 === 0) particula(P.x - P.f * 14, P.y - 20 - Math.random() * 20, '#00eeff', 1.5);
  if (P.atk > 0) P.atk--;
  if (P.comboT > 0) P.comboT--;
  if (P.herido > 0) P.herido--;
  if (P.aplasta > 0) P.aplasta = Math.max(0, P.aplasta - .03);
  if (P.giro > 0) P.giro = P.suelo ? 0 : Math.max(0, P.giro - .06);   // v465: voltereta del doble salto

  enviarPos(false);
}
// Posicion al servidor por cambios: al girar, arrancar, parar o saltar se
// manda ya (con 50 ms de respiro); si solo avanza, cada 200 ms (100 en el
// aire, para que el arco del salto se vea); quieto no se manda nada. El golpe
// no cuenta como cambio: el 'atk' ya lo anuncia.
// forzar: antes de un 'atk', para que el servidor mida el alcance bien.
function enviarPos(forzar) {
  // Contrapresion: socket atascado, no se apilan 'mv' viejos (ultimoEnviado no cambia).
  if (ws && ws.bufferedAmount > 2048 && !forzar) return;
  const ahora = performance.now();
  const anda = Math.abs(P.vx) > .5 ? 1 : 0;
  // El golpe ya no va como estado 3: nadie lo leia y cada ataque costaba 2 'mv' (ida y vuelta).
  const est = !P.suelo ? 2 : anda;
  const clave = Math.round(P.x) + ',' + Math.round(P.y) + ',' + P.f + ',' + est;
  if (clave === ultimoEnviado) return;
  const urg = P.f + ',' + est;
  const espera = forzar ? 0 : urg !== ultimoUrg ? 50 : est === 2 ? 100 : 200;
  if (ahora - enviadoT < espera) return;
  mandar({ t: 'mv', x: Math.round(P.x), y: Math.round(P.y), f: P.f, a: est, sq: snapVisto });
  enviadoT = ahora; ultimoEnviado = clave; ultimoUrg = urg;
  if (est === 1 && yo) paso('mover');   // primera vez que camina (embudo)
}

// Salto con buen tacto de plataformas:
//  - "tiempo de gracia" (coyote): 6 fotogramas despues de caer de un borde
//    todavia vale el primer salto (antes se perdia y salia el doble salto);
//  - salto memorizado: si pulsas justo antes de aterrizar (8 fotogramas), salta
//    al tocar el suelo en vez de ignorar la pulsacion;
//  - salto corto: soltar la tecla pronto corta la subida (control fino para
//    plataformas bajas). El servidor solo limita la altura maxima.
const COYOTE = 6, BUFFER_SALTO = 8;
function saltar() {
  if (!yo || P.muerto || chatAbierto() || congelado()) return;
  if (castYo) { castYo = null; mandar({ t: 'cancelar' }); verLanzar(false); }
  if (P.suelo || (P.saltos === 0 && (P.aire || 0) <= COYOTE)) { P.vy = FIS.salto; P.suelo = false; P.saltos = 1; P.aire = COYOTE + 1; sfx('salto', .3); }
  else if (P.saltos < 2) { P.vy = FIS.dobleSalto; P.saltos = 2; P.giro = 1; sfx('salto', .25); for (let i = 0; i < 8; i++) particula(P.x, P.y, '#c084fc', 3); onda(P.x, P.y + 4, 30, '#c084fc', 14); }
  else P.bufSalto = BUFFER_SALTO;
}
function soltarSalto() {
  if (P.vy < -4 && !P.dash) P.vy *= .55;
}
function dash() {
  if (!yo || P.muerto || P.dashCd > 0 || congelado()) return;
  P.dash = FIS.dashT; P.dashCd = FIS.dashCd;
  mandar({ t: 'dash' });   // fotogramas de invulnerabilidad: los decide el servidor (DASH2D)
  for (let i = 0; i < 10; i++) particula(P.x - P.f * 10, P.y - 25, '#00eeff', 3);
}
// v557: jugador nuevo (Nv 1-4) y ayuda de acercarse. Un toque de ATACAR sin nadie delante lleva al duende
// hasta el monstruo cercano y da ESE golpe (uno por toque, no es AUTO). Moverse o saltar lo corta.
const esNovato = () => !!(yo && (yo.nivel || 1) < NOVATO_NV);
const antesMis2 = () => !!(yo && yo.mis && yo.mis.i < 2);
let acerca = null;   // { id, hasta }
// v560: los que vuelan sin pelear flotan a 90-170 px y la espada llega a 72: desde el suelo no se les daba nunca.
// Si no hay nadie mas a mano, el toque de ATACAR salta y da ESE golpe arriba (uno por toque).
let saltoG = null;   // { id, t }
function alVuelo(m) { const h = P.y - m.y; return !!(MONSTRUOS[m.k] || {}).vuela && h >= 72 && h <= 178; }
function pasoSaltoG() {
  if (!saltoG) return;
  const o = mons.get(saltoG.id), t = performance.now();
  if (!o || o.muereT || P.muerto || castYo || congelado() || t - saltoG.t > 900 || (P.suelo && t - saltoG.t > 90)) { saltoG = null; return; }
  if (P.y - o.y < 60 || P.vy >= 0) { saltoG = null; P.f = o.x >= P.x ? 1 : -1; atacar(); }
}
function presaCerca(lim) {
  const q = yo.mis && MISIONES[yo.mis.i], en = entrenoDe(q), tipo = en ? en.k : esNovato() && q && yo.mis.p < q.n ? q.tipo : '';
  let mejor = null, md = Infinity;
  for (const m of mons.values()) {
    if (m.an && yo.nivel <= NIVEL_FIN) continue;   // v567: un ancestral no es presa para quien no pasó del 60
    if (m.muereT || (Math.abs(m.y - P.y) > 40 && !alVuelo(m))) continue;   // a pie llano (no sube a plataformas) o volando a un salto
    if (en && (MONSTRUOS[m.k] || {}).jefe) continue;   // v559: el toque no lleva al jefe que aun te tumba
    const d = Math.abs(m.x - P.x); if (d > lim) continue;
    const k = d + (m.k === tipo ? 0 : 120);
    if (k < md) { md = k; mejor = m; }
  }
  return mejor;
}
// -1, 0 o 1: hacia donde camina el duende por el toque. Al llegar da el golpe.
function pasoAcerca() {
  if (!acerca) return 0;
  const o = mons.get(acerca.id), t = performance.now();
  if (!o || o.muereT || t > acerca.hasta || !P.suelo || tIzq || tDer || teclas.ArrowLeft || teclas.ArrowRight || teclas.KeyA || teclas.KeyD || castYo || congelado()) { acerca = null; return 0; }
  const dx = o.x - P.x;
  if (Math.abs(dx) - o.w / 2 <= 40) { acerca = null; P.f = dx >= 0 ? 1 : -1; atacar(); return 0; }
  return dx > 0 ? 1 : -1;
}
function atacar() {
  if (!yo || P.muerto || chatAbierto() || congelado()) return;
  const ahora = performance.now();
  const arma = armaDe(yo);
  if (ahora < P.atkCdHasta) {
    // Golpe memorizado: pulsar justo antes de que acabe la recarga (180 ms)
    // lo lanza en cuanto se puede, asi el combo no pierde pulsaciones.
    if (P.atkCdHasta - ahora < 180 && !P.atkBuf) P.atkBuf = setTimeout(() => { P.atkBuf = 0; atacar(); }, P.atkCdHasta - ahora + 5);
    return;
  }
  const cl = CLASES[yo.clase];
  if (cl && cl.basico === 'vara') {
    // Magos y sacerdotes: disparo de vara al objetivo (o al mas cercano).
    if (castYo) return;
    // Si el objetivo marcado quedo lejos, se suelta y se busca el mas cercano:
    // antes la vara "fallaba" con un goblin pegado por apuntar al de lejos.
    let o = enemigoParaUsar(VARA.rango);
    if (o && !esRival(o) && distMon(o) > VARA.rango) {
      const marcado = objetivo; objetivo = null; o = enemigoParaUsar(VARA.rango);
      if (!o) objetivo = marcado;   // sin nadie cerca, no se pierde el objetivo elegido
    }
    if (!o) {
      // Un solo aviso por pulsacion: mantener ATACAR no pita sin parar.
      if (!errVaraMostrado) { errVaraMostrado = true; errorRojo('No hay ningún enemigo al alcance de tu vara.'); }
      P.atkCdHasta = ahora + 400; return;
    }
    P.atkCdHasta = ahora + VARA.cdMs * arma.cd;
    P.atk = 10; P.f = o.x >= P.x ? 1 : -1;
    enviarPos(true);
    mandar({ t: 'atk', s: 0, tg: o.id, tk: esRival(o) ? 'p' : undefined });
    if (!golpe1Ok) { golpe1Ok = true; paso('golpe1'); }
    return;
  }
  if ((TACTIL || esNovato()) && P.suelo && !rivalDuelo()) {
    const al = ALCANCE_BASE[P.comboT > 0 ? (P.paso + 1) % 3 : 0] * arma.alcance;
    const pegado = o => !o.muereT && Math.abs(o.x - P.x) - o.w / 2 <= al && Math.abs(o.y - P.y) < 72;
    const rival = yo.faccion && [...otros.values()].some(q => esFaccEnemiga(q) && !fueraDeFoto(q) && Math.abs(q.x - P.x) < 260);
    const vasija = vasijasDe(mapaId, VASD).some(v => Math.abs(v.x - P.x) < al + 20 && !(vasRotas[v.i] > ahora));
    if (!rival && !vasija && ![...mons.values()].some(pegado)) {
      let av = null, ad = Infinity;
      for (const m of mons.values()) { const d = Math.abs(m.x - P.x); if (!m.muereT && alVuelo(m) && d - m.w / 2 <= Math.min(al, 45) && d < ad) { ad = d; av = m; } }
      const o = presaCerca(esNovato() ? 420 : 240);
      if (av && (!o || alVuelo(o) || Math.abs(o.x - P.x) > ad + 60)) { acerca = null; saltoG = { id: av.id, t: ahora }; saltar(); return; }
      if (o) { if (!acerca || acerca.id !== o.id) acerca = { id: o.id, hasta: ahora + 2200 }; return; }
    }
  }
  acerca = null;
  P.paso = P.comboT > 0 ? (P.paso + 1) % 3 : 0;
  P.comboT = 40;
  P.atk = 14;
  P.atkCdHasta = ahora + ATAQUE_CD_MS * arma.cd;
  const alcance = ALCANCE_BASE[P.paso] * arma.alcance;
  const alto = 72 * (yo.arma === 'odachi' ? 1.4 : 1);
  // Girar hacia el monstruo: si delante no hay nada pero detras si (o el
  // objetivo marcado esta pegado a tu espalda), el golpe sale hacia atras.
  const hayEnCaja = f => {
    const a = f > 0 ? P.x - 8 : P.x - 8 - alcance, b = f > 0 ? P.x + 8 + alcance : P.x + 8;
    for (const m of mons.values()) if (!m.muereT && m.x + m.w / 2 >= a && m.x - m.w / 2 <= b && m.y >= P.y - alto && m.y - m.h <= P.y + 8) return true;
    const riv = rivalDuelo();
    if (yo.faccion) for (const q of otros.values()) if (esFaccEnemiga(q) && !fueraDeFoto(q) && q.x >= a - 10 && q.x <= b + 10 && Math.abs(q.y - P.y) < alto) return true;
    return !!riv && riv.x >= a - 10 && riv.x <= b + 10 && Math.abs(riv.y - P.y) < alto;
  };
  const mo = monObjetivo();
  if (!hayEnCaja(P.f) && (hayEnCaja(-P.f) || (mo && !mo.muereT && (mo.x - P.x) * P.f < 0 && distMon(mo) < alcance + 16))) P.f = -P.f;
  enviarPos(true);   // la posicion va por cambios: que el servidor mida el golpe desde donde estas
  mandar({ t: 'atk', s: P.paso });
  if (!golpe1Ok) { golpe1Ok = true; paso('golpe1'); }
  const tipo = ['corte_h', 'corte_arriba', 'corte_giro'][P.paso];
  const esc = (arma.alcance || 1) * (P.paso === 2 ? 1.25 : 1.05);
  lanzarFX(tipo, P.x + P.f * 40 * arma.alcance, P.y - 32, esc, P.f < 0, true, colorCorte(yo.skin, apYo()));
  sfx(P.paso === 1 ? 'corte2' : 'corte', .35);
  // Respuesta inmediata: el destello y el sonido del impacto salen ya, con la
  // misma caja de golpe que usa el servidor; los numeros de daño llegan con
  // su respuesta. Antes todo esperaba el viaje de ida y vuelta (100-300 ms
  // en movil) y cada golpe se sentia con retraso.
  const x0 = P.f > 0 ? P.x - 8 : P.x - 8 - alcance, x1 = P.f > 0 ? P.x + 8 + alcance : P.x + 8;
  let acierta = false;
  for (const o of mons.values()) {
    if (o.muereT || o.x + o.w / 2 < x0 || o.x - o.w / 2 > x1 || o.y < P.y - alto || o.y - o.h > P.y + 8) continue;
    o.golpeT = ahora; acierta = true;
  }
  if (acierta) { sfx('golpe', .35); P.golpePredicho = ahora; }
}
function usarPoder(i) {
  if (!yo || P.muerto) return;
  mandar({ t: 'pw', i });
}
function colorCorte(skin, ap) { const A = verArmaPropia(ap); if (A) return A.aura || A.hoja; return (SKINS[skin] && skin !== 'comun') ? SKINS[skin].color : null; }
// v486: el arma propia que llevo, en el mismo formato que viaja a los demás ([n, f, h, g, m]).
const apYo = () => yo && yo.ap && yo.ap.on ? [yo.ap.n, yo.ap.f, yo.ap.h, yo.ap.g, yo.ap.m] : null;
let TAV = null;
const TA = () => TAV || (TAV = crearTaller({ mandar, yo: () => yo, sfx: () => sfx('boton', .3) }));

// ── OBJETIVO ──
// Misma medida que el servidor: del centro del duende al borde del monstruo.
function distMon(o) {
  const dx = Math.max(0, Math.abs(o.x - P.x) - o.w / 2);
  const dy = Math.max(0, Math.abs((o.y - o.h / 2) - (P.y - FIS.jugH / 2)) - o.h / 2);
  return Math.hypot(dx, dy);
}
function distJug(q) { return Math.hypot(q.x - P.x, (q.y - P.y) * 0.7); }
function monObjetivo() { return objetivo && objetivo.k === 'm' ? mons.get(objetivo.id) : null; }
function jugObjetivo() { return objetivo && objetivo.k === 'p' ? (objetivo.id === miId ? null : otros.get(objetivo.id)) : null; }
// Enemigo para una habilidad: el objetivo elegido (aunque este lejos: el
// servidor dira "fuera de alcance", como en WoW), o si no hay ninguno el mas
// cercano al alcance, que pasa a ser el objetivo.
function enemigoParaUsar(rango) {
  const riv = rivalDuelo();
  if (riv && (!objetivo || (objetivo.k === 'p' && objetivo.id === riv.id) || (distJug(riv) <= rango && !monObjetivo()))) { objetivo = { k: 'p', id: riv.id }; return riv; }
  const qf = jugObjetivo();
  if (esFaccEnemiga(qf)) return qf;   // solo si lo elegiste tú: nunca se apunta solo a un jugador
  const o = monObjetivo();
  if (o && !o.muereT) return o;
  let mejor = null, md = Infinity;
  for (const m of mons.values()) {
    if (m.muereT) continue;
    const d = distMon(m);
    if (d > rango) continue;
    const k = d + ((m.x - P.x) * P.f < 0 ? 150 : 0);
    if (k < md) { md = k; mejor = m; }
  }
  if (mejor) objetivo = { k: 'm', id: mejor.id };
  return mejor;
}
function cicloObjetivo() {
  const lista = [...mons.values()].filter(o => !o.muereT && Math.abs(o.x - P.x) < 650).sort((a, b) => distMon(a) - distMon(b));
  if (!lista.length) { objetivo = null; return; }
  const i = objetivo && objetivo.k === 'm' ? lista.findIndex(o => o.id === objetivo.id) : -1;
  objetivo = { k: 'm', id: lista[(i + 1) % lista.length].id, mano: 1 };
  sfx('boton', .2);
}
// Tocar o hacer clic en el lienzo elige lo que haya debajo.
function elegirEnPantalla(ev) {
  if (!yo) return;
  const r = cv.getBoundingClientRect();
  const lx = (ev.clientX - r.left) * cv.width / r.width;
  const ly = (ev.clientY - r.top) * cv.height / r.height - OY;
  const wx = lx + camX, wy = ly;
  let mejor = null, md = Infinity;
  for (const o of mons.values()) {
    if (o.muereT) continue;
    const dx = Math.abs(wx - o.x), arriba = o.y - Math.max(o.alto, o.h) - 12;
    if (dx < Math.max(o.w / 2, 22) + 10 && wy > arriba && wy < o.y + 14 && dx < md) { md = dx; mejor = { k: 'm', id: o.id }; }
  }
  for (const q of [...otros.values(), P]) {
    const dx = Math.abs(wx - q.x);
    if (dx < 26 && wy > q.y - 72 && wy < q.y + 20 && dx < md) { md = dx; mejor = { k: 'p', id: q === P ? miId : q.id }; }
  }
  if (mejor) { mejor.mano = 1; objetivo = mejor; sfx('boton', .2); }
}
cv.addEventListener('pointerdown', elegirEnPantalla);

// Portales / NPCs / aliados caidos cercanos
function cercano() {
  const mp = MAPAS[mapaId];
  // El sacerdote ve "Resucitar" junto a un aliado caido.
  if (yo && yo.clase === 'sacerdote' && yo.nivel >= habPorId('resurreccion').nv) {
    for (const q of otros.values()) if (q.muerto && distJug(q) < habPorId('resurreccion').rango) return { tipo: 'res', q };
  }
  for (let i = 0; i < mp.portales.length; i++) if (!mp.portales[i].oculto && Math.abs(P.x - mp.portales[i].x) < 70) return { tipo: 'portal', i, p: mp.portales[i] };
  for (const n of (mp.npcs || [])) if (Math.abs(P.x - n.x) < 90) return { tipo: 'npc', n };
  if (!instancia) for (const v of vecinosDe(mapaId)) if (Math.abs(P.x - v.x) < 90) return { tipo: 'vecino', v };
  if (tienePiedra(mapaId) && !instancia && Math.abs(P.x - PIEDRA_X) < 60) return { tipo: 'piedra' };
  if (mapaId === 'pueblo' && Math.abs(P.x - VITRINA_X) < 40) return { tipo: 'vitrina' };
  return nodoCercano() || pesqueroCercano() || cofreCercano() || (hogarUtil() ? { tipo: 'hogar' } : null);
}
// v561: con la misión cumplida y lejos del pueblo (hasta 3 mapas a pie), el botón ofrece la Piedra de Hogar.
// Es lo último de la lista: nunca tapa otra acción. Pasados 1500 px del portal o a más de un mapa, compensa.
function hogarUtil() {
  if (instancia || castYo || !misionLista() || mapaId === 'pueblo' || !(MAPAS[mapaId] || {}).zona || performance.now() < (cdPoder.hogar || 0)) return false;
  for (const o of mons.values()) if (!o.muereT && o.hp > 0 && Math.abs(o.x - P.x) < 160) return false;   // con uno encima, el golpe la corta: primero quítatelo
  const p = portalHacia('pueblo');
  return !!p && (p.a !== 'pueblo' || Math.abs(p.x - P.x) > 1500);
}
// ── PESCA ── (ver PESCA en data.js)
function pesqueroCercano() {
  const p = pesqueroDe(mapaId);
  return p && Math.abs(P.x - p.x) < PESCA.radio - 10 ? { tipo: 'pesca', p } : null;
}
function dibujarPesquero() {
  const p = pesqueroDe(mapaId);
  if (!p) return;
  const x = p.x - camX;
  if (x < -80 || x > VW + 80) return;
  if (FONDO2D) fondoEstanque(g, x, SUELO, frame);
  else {
    g.globalAlpha = .85;
    g.fillStyle = '#1e40af';
    g.beginPath(); g.ellipse(x, SUELO - 2, 48, 9, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#3b82f6';
    g.beginPath(); g.ellipse(x, SUELO - 3, 40, 6, 0, 0, Math.PI * 2); g.fill();
  }
  // Ondas
  const r = (frame % 90) / 90;
  g.globalAlpha = .5 * (1 - r);
  g.strokeStyle = '#bfdbfe'; g.lineWidth = 1;
  g.beginPath(); g.ellipse(x + 10, SUELO - 3, 6 + r * 22, 1.5 + r * 4, 0, 0, Math.PI * 2); g.stroke();
  g.globalAlpha = 1;
  const ip = IMG.ico_I_FishTail;
  if (ip && ip.naturalWidth) g.drawImage(ip, x - 70, SUELO - 24, 18, 18);
}
// Vitrina del pueblo, junto al Mercader: una skin con poderes que cambia
// cada 5 s (solo se ve; se compran en el Mercader, pestaña SKINS).
const VITRINA_X = 1065;
function dibujarVitrina() {
  if (mapaId !== 'pueblo') return;
  const x = VITRINA_X - camX;
  if (x < -60 || x > VW + 60) return;
  const ids = Object.keys(SKINS).filter(k => SKINS[k].usd);
  if (!ids.length) return;
  // Con los datos justos no rota: cada vuelta bajaria una skin que nadie pidio.
  const sk = SKINS[ids[DATOS_JUSTOS ? 0 : Math.floor(performance.now() / 5000) % ids.length]];
  pedir(sk.img);
  const img = IMG[sk.img];
  g.fillStyle = '#2a2238'; g.fillRect(x - 24, SUELO - 34, 48, 34);
  g.fillStyle = '#3b3050'; g.fillRect(x - 20, SUELO - 30, 40, 26);
  g.fillStyle = sk.color || '#ffd84a'; g.fillRect(x - 24, SUELO - 34, 48, 3);
  if (img && img.naturalWidth) {
    const e = Math.min(50 / img.naturalWidth, 50 / img.naturalHeight);
    g.globalAlpha = .9;
    g.drawImage(img, x - img.naturalWidth * e / 2, SUELO - 34 - img.naturalHeight * e + Math.sin(frame * .05) * 1.5, img.naturalWidth * e, img.naturalHeight * e);
    g.globalAlpha = 1;
  }
  etiqueta(x, SUELO - 128, sk.nombre, sk.color || '#ffd84a', 6);
}
// El sedal y el corcho de quien pesca (el corcho se hunde al picar).
function dibujarSedal(x, pies, f, pica) {
  const p = pesqueroDe(mapaId);
  if (!p) return;
  // El corcho cae delante, dentro del agua; la caña apunta hacia el.
  const cx = p.x - camX, d = Math.abs(x - cx) < 12 ? f : (cx > x ? 1 : -1);
  const bx = Math.max(cx - 38, Math.min(cx + 38, x + d * 55));
  const by = SUELO - 5 + (pica ? 3 + Math.sin(frame * .9) * 2 : Math.sin(frame * .08) * 1.2);
  const px = x + d * 22, py = pies - 52;
  g.strokeStyle = '#8b5a2b'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(x + d * 6, pies - 28); g.lineTo(px, py); g.stroke();
  g.strokeStyle = 'rgba(229,231,235,.8)'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo((px + bx) / 2, by - 10, bx, by); g.stroke();
  g.fillStyle = '#ef4444'; g.beginPath(); g.arc(bx, by - 2, 3, Math.PI, 0); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, by - 2, 3, 0, Math.PI); g.fill();
}
function interactuar() {
  if (!yo || P.muerto) return;
  const c = cercano();
  if (!c) return;
  sfx('boton', .3);
  if (c.tipo === 'res') { usarHabDef(habPorId('resurreccion'), c.q.id); return; }
  if (c.tipo === 'cofre') { abrirCofre(c.c); return; }
  if (c.tipo === 'hogar') { volverAlPueblo(); return; }
  if (c.tipo === 'piedra') { abrirViajes(); return; }
  if (c.tipo === 'vecino') { abrirVecino(c.v); return; }
  if (c.tipo === 'vitrina') { tabTienda = 'skin'; document.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x.dataset.tab === 'skin')); abrirTienda(); return; }
  if (c.tipo === 'nodo') { if (performance.now() < c.n.listo) errorRojo('Todavía no ha vuelto a crecer.'); else mandar({ t: 'recolectar', i: c.n.i }); return; }
  if (c.tipo === 'pesca') {
    // Tirar si esta pescando (antes de que pique, el servidor dice que se asusto).
    if (castYo && (castYo.id === 'pica' || castYo.id === 'pescar')) { mandar({ t: 'tirar' }); return; }
    P.f = c.p.x >= P.x ? 1 : -1;
    enviarPos(true); mandar({ t: 'pescar' });
    return;
  }
  if (c.tipo === 'portal' && c.p.buscador) { abrirBuscador(); return; }
  if (c.tipo === 'portal') {
    // Zona muy por encima de tu nivel: primer toque avisa, el segundo (en 4 s) entra igual.
    const dz = MAPAS[c.p && c.p.a];
    const qm0 = yo && yo.mis && MISIONES[yo.mis.i];
    if (dz && dz.nv && yo && yo.nivel < dz.nv[0] - 5 && !(qm0 && zonaDe(qm0.tipo) === c.p.a) && !(interactuar.ok === c.i && performance.now() - (interactuar.okT || 0) < 4000)) {
      interactuar.ok = c.i; interactuar.okT = performance.now();
      const qm = yo.mis && MISIONES[yo.mis.i], qz = qm && zonaDe(qm.tipo);
      errorRojo(dz.nombre + ': zona de nivel ' + dz.nv[0] + '-' + dz.nv[1] + '. Tu misión está en ' + (qz && MAPAS[qz] ? MAPAS[qz].nombre : 'el Bosque Nocturno') + '. Toca otra vez para entrar igual.');
      return;
    }
    enviarPos(true); mandar({ t: 'portal', i: c.i });
  }
  else if (c.n.tipo === 'tienda') abrirTienda();
  else if (c.n.tipo === 'ranking') abrirRanking();
  else if (c.n.tipo === 'artesania') abrirArtesana();
  else {
    // Tito con la mision cumplida: hablarle ya la entrega (antes habia que
    // abrir el registro y buscar el boton "Entregar" entre las demas cajas).
    // El candado evita un segundo envio por doble toque antes de la respuesta.
    if (c.n.tipo === 'guia' && misionLista() && performance.now() > misEntregaT) { misEntregaT = performance.now() + 1500; mandar({ t: 'mision' }); }
    abrirMision();
  }
}

// ── ENTRADA ──
function chatAbierto() { return document.activeElement === $('chat-in'); }
const TECLAS_PODER = { KeyQ: 0, KeyF: 1, KeyG: 2, KeyT: 3 };
addEventListener('keydown', e => {
  if (chatAbierto()) {
    if (e.key === 'Enter') { const v = $('chat-in').value.trim(); if (v) enviarChat(v); $('chat-in').value = ''; $('chat-in').blur(); $('chat-in').style.display = 'none'; }
    if (e.key === 'Escape') { $('chat-in').blur(); $('chat-in').style.display = 'none'; }
    return;
  }
  if (document.querySelector('.modal.on')) {
    if (e.key === 'Escape' && !($('m-clase').classList.contains('on') && yo && !yo.clase) && !$('m-sol').classList.contains('on')) cerrarModales();
    if (e.code === 'KeyP' && $('m-libro').classList.contains('on')) cerrarModales();
    if (e.code === 'KeyO' && $('m-social').classList.contains('on')) cerrarModales();
    if (e.code === 'KeyM' && $('m-mapa').classList.contains('on')) cerrarModales();
    if (e.code === 'KeyL' && $('m-mision').classList.contains('on')) cerrarModales();
    if (e.code === 'KeyI' && $('m-inv').classList.contains('on')) cerrarModales();
    if (e.code === 'KeyU' && $('m-cri').classList.contains('on')) cerrarModales();   // como P, O, M y L: la misma tecla abre y cierra
    if (e.code === 'KeyN' && $('m-mm').classList.contains('on')) cerrarModales();
    if (e.code === 'KeyB' && $('m-com').classList.contains('on')) cerrarModales();
    return;
  }
  if (e.code === 'Tab') { e.preventDefault(); if (!e.repeat) cicloObjetivo(); return; }
  if (e.code === 'F2' && yo && yo.dios) { e.preventDefault(); abrirDios(); return; }
  if (e.repeat && ['KeyZ', 'KeyJ'].indexOf(e.code) < 0) { teclas[e.code] = true; return; }
  teclas[e.code] = true;
  // ↑ / W solo saltan: antes, encima de un portal lo atravesaban, y quien
  // saltaba o avanzaba por el pueblo acababa metido en una mazmorra sin
  // querer. Para entrar se usa E (o el boton de interactuar).
  if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) { e.preventDefault(); saltar(); }
  if (e.code === 'KeyZ' || e.code === 'KeyJ') { if (!e.repeat) errVaraMostrado = false; atacar(); }
  if (e.code === 'KeyX' || e.code === 'KeyK' || e.code === 'ShiftLeft') dash();
  if (e.code === 'KeyE') interactuar();
  if (e.code === 'KeyI') abrirInventario();
  if (e.code === 'KeyP') abrirLibro();
  if (e.code === 'KeyO') abrirSocial();
  if (e.code === 'KeyM') abrirMapaMundo();
  if (e.code === 'KeyL') abrirMision();
  if (e.code === 'KeyY') montar();
  if (e.code === 'KeyH') $('t-auto').onclick();
  if (e.code === 'F4') { e.preventDefault(); ponerLimpia(!limpia, true); }
  if (e.code === 'KeyR') volverAlPueblo();
  if (e.code === 'KeyC') capturar();
  if (e.code === 'KeyU') abrirCriaturas();
  if (e.code === 'F7') { e.preventDefault(); EX().alternar(); }
  if (e.code === 'KeyN') abrirMisticas();
  if (e.code === 'KeyB') COM.ver();
  if (e.code === 'KeyV') COM.infusion();
  if (e.code === 'Escape') objetivo = null;
  if (e.code === 'Enter') { e.preventDefault(); abrirChat(); }
  if (/^Digit[1-9]$/.test(e.code)) usarHab(+e.code.slice(5) - 1);
  if (e.code in TECLAS_PODER) usarPoder(TECLAS_PODER[e.code]);
  if (e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', e => { teclas[e.code] = false; if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) soltarSalto(); });
addEventListener('blur', () => { for (const k in teclas) teclas[k] = false; tIzq = tDer = false; });

// Captura (Fase 3): el cliente solo elige a quien lanza la red (su objetivo, o el
// mas cercano ya debilitado) y lo dice; el servidor valida todo y tira el dado
// (functions/mmo/criaturas.js). El resultado llega a todo el mapa en 'capt'.
function capturar() {
  if (!yo || P.muerto) return;
  const debil = o => o && !o.muereT && o.mx > 0 && o.hp <= o.mx * CAPTURA.hpMax && !(MONSTRUOS[o.k] || {}).jefe;
  let o = objetivo && objetivo.k === 'm' ? mons.get(objetivo.id) : null;
  if (!debil(o) || Math.abs(o.x - P.x) > CAPTURA.rango) {
    o = null;
    let md = CAPTURA.rango;
    for (const x of mons.values()) if (debil(x) && Math.abs(x.x - P.x) <= md) { md = Math.abs(x.x - P.x); o = x; }
  }
  if (!o) return errorRojo('Debilita a un monstruo (menos del ' + Math.round(CAPTURA.hpMax * 100) + ' % de vida) y acércate para capturarlo.');
  if (performance.now() < redLista) return errorRojo('Tu red todavía no está lista.');
  redLista = performance.now() + CAPTURA.cdMs;   // el servidor lleva la espera de verdad; esto solo atenua el boton
  mandar({ t: 'capturar', id: o.id });
  tono('red');
}
let redLista = 0;
// Hay a quien lanzar la red (boton tactil): un monstruo debilitado, no jefe ni especial, al alcance.
function hayPresa() {
  for (const o of mons.values()) if (!o.muereT && o.mx > 0 && o.hp <= o.mx * CAPTURA.hpMax && !(MONSTRUOS[o.k] || {}).jefe && !o.ex && Math.abs(o.x - P.x) <= CAPTURA.rango) return true;
  return false;
}
function pintarRed() {
  const b = $('t-red'), ver = !!yo && !P.muerto && !!(MAPAS[mapaId] || {}).zona && hayPresa();
  ponCss(b, 'display', ver ? '' : 'none');
  if (ver) ponCss(b, 'opacity', performance.now() < redLista ? '.45' : '1');
}
// Juice: la red vuela del duende al monstruo (220 ms) y al llegar estalla en
// destellos dorados (exito) o en hilos grises (se escapa). Si es tuya, ademas una
// pausa corta, una sacudida, vibracion y el tono; la de otro jugador solo se ve.
function efectoCaptura(m) {
  const o = mons.get(m.id);
  if (!o) return;
  const quien = m.p === miId ? P : otros.get(m.p);
  const mia = m.p === miId, dur = 220;
  // Una copia quieta del monstruo: la red llega aunque el 'md' ya lo haya borrado.
  const fijo = { x: o.x, y: o.y, alto: o.alto };
  if (quien) proyectiles.push({ x0: quien.x + (quien.f || 1) * 12, y0: quien.y - 40, o: fijo, ini: performance.now(), dur, color: '#e5e7eb', r: 7 });
  setTimeout(() => {
    const y = fijo.y - (fijo.alto || 40) * .5;
    for (let i = 0; i < (m.ok ? 26 : 12); i++) particula(fijo.x, y, m.ok ? (i % 3 ? '#facc15' : '#ffffff') : '#94a3b8', m.ok ? 3.4 : 2);
    flotante(fijo.x, fijo.y - (fijo.alto || 40) - 10, m.ok ? '¡Capturado!' : '¡Se escapó!', m.ok ? '#facc15' : '#cbd5e1', mia ? 14 : 11);
    if (mia) {
      tono(m.ok ? 'captura' : 'escapa');
      if (m.ok) { pausaGolpe = Math.max(pausaGolpe, performance.now() + 70); sacudir = Math.max(sacudir || 0, 4); }
      if (TG && TG.HapticFeedback) vibrar('golpe'); else if (vibModo() === 'normal') try { navigator.vibrate && navigator.vibrate(m.ok ? [12, 40, 18] : 10); } catch (e) {}
    }
  }, dur);
}

// ── VENTANA DE CRIATURAS (Fase 4) ──
// Lista y equipo que manda el servidor ('cri'); cada boton es una intencion
// ({ t: 'cri', a: ... }) que el servidor valida (functions/mmo/criaturas.js).
let criaturas = null;
const _retMon = {};
// Retrato pequeño de un tipo de monstruo (su cuadro de andar) como data URL; '' mientras carga.
function retratoMon(k) {
  if (_retMon[k]) return _retMon[k];
  const def = MONSTRUOS[k], hoja = def && HOJAS[def.hoja];
  if (!hoja) return '';
  // Arte del duende (v450): retrato a 96 px, suavizado (no es pixel art de 32 px).
  const ar = arteDe(k, def);
  if (ar) {
    pedir('ar_' + ar);
    const ia = def.tinte && tiñeArte(k) ? tenidoArte('ar_' + ar, def.tinte) : IMG['ar_' + ar];
    if (ia && (ia.naturalWidth || ia.width)) {
      const iw = ia.naturalWidth || ia.width, ih = ia.naturalHeight || ia.height;
      const c = document.createElement('canvas'); c.width = c.height = 96;
      const x = c.getContext('2d'); x.imageSmoothingEnabled = true;
      const e = Math.min(88 / iw, 88 / ih), dw = iw * e, dh = ih * e;
      x.translate(48, 92); x.scale(miraArte(ar), 1);
      x.drawImage(ia, -dw / 2, -dh, dw, dh);
      return (_retMon[k] = c.toDataURL());
    }
    return '';
  }
  pedir('sh_' + def.hoja);
  const img = def.tinte ? tenido('sh_' + def.hoja, def.tinte) : IMG['sh_' + def.hoja];
  if (!img || !(img.naturalWidth || img.width)) return '';
  const c = document.createElement('canvas'); c.width = c.height = 48;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  const e = Math.min(40 / hoja.ideal, 60 / hoja.fw), dw = hoja.fw * e, dh = hoja.fh * e;
  x.translate(24, 46); if (hoja.izq) x.scale(-1, 1);
  x.drawImage(img, hoja.mov[1] * hoja.fw, hoja.mov[0] * hoja.fh, hoja.fw, hoja.fh, -dw / 2, -dh, dw, dh);
  return (_retMon[k] = c.toDataURL());
}
// ── VECINOS DE LAS ZONAS (mmo/js/vecinos2d.js; el servidor valida todo en functions/mmo/vecinos2d.js) ──
let vec2 = {}, vecAbierto = null;
// nuevo = tiene un encargo para ti · curso = lo estás haciendo · listo = vuelve a cobrar
// bloq = te falta nivel · fin = ya le ayudaste en todo
function estadoVecino(v) {
  const e = encargoVecino(v, vec2, yo ? yo.nivel : 1);
  if (!e) return 'fin';
  if (e.bloq) return 'bloq';
  const p = e.fresco ? undefined : vec2[e.q.id];
  return typeof p !== 'number' ? 'nuevo' : p >= e.q.n ? 'listo' : 'curso';
}
function abrirVecino(v) { if (!yo) return; vecAbierto = v; abrir('m-vec'); pintarVecino(); }
function pintarVecino() {
  const v = vecAbierto, L = $('vec-c');
  if (!v || !L) return;
  const e = encargoVecino(v, vec2, yo ? yo.nivel : 1), est = estadoVecino(v);
  const hechos = v.l.filter(q => vec2[q.id] === true).length;
  let h = `<div style="display:flex;gap:10px;align-items:center;margin-bottom:8px"><img alt="" src="${retratoHoja(v.hoja)}" style="width:56px;height:56px;image-rendering:pixelated;background:rgba(255,255,255,.06);border-radius:8px"><div><b style="font-size:15px">${esc(v.nombre)}</b><br><small style="color:var(--txt2)">${esc(v.oficio)} · encargos ${hechos}/${v.l.length}</small></div></div>`;
  if (est === 'fin') h += `<p class="vec-dice">«${esc(pedidoDia(v).fin)}»</p><p style="font-size:12px;color:var(--txt2)">Ya cumpliste su pedido de hoy. Vuelve mañana: cada día tiene uno nuevo.</p>`;
  else {
    const q = e.q, p = e.fresco ? 0 : vec2[q.id];
    if (est === 'bloq') h += `<p class="vec-dice">«${esc(v.saludo)}»</p><p style="font-size:12px;color:var(--txt2)">Tiene un encargo para ti a partir del nivel ${q.nv}.</p>`;
    else if (est === 'nuevo') h += `<p class="vec-dice">«${esc(q.inicio)}»</p><p style="font-size:13px"><b>Encargo:</b> ${esc(q.pide)}</p><button class="btn" id="vec-ok" style="width:100%;min-height:44px">Acepto</button>`;
    else if (est === 'curso') h += `<p class="vec-dice">«${esc(v.saludo)}»</p><p style="font-size:13px"><b>${esc(q.pide)}</b></p><div style="height:10px;background:rgba(255,255,255,.1);border-radius:5px;overflow:hidden"><div style="height:100%;width:${Math.round(100 * Math.min(1, p / q.n))}%;background:#facc15"></div></div><p style="font-size:12px;color:var(--txt2);margin-top:4px">${p} de ${q.n}. Caza en esta zona y vuelve.</p>`;
    else h += `<p class="vec-dice">«${esc(q.fin)}»</p><button class="btn" id="vec-ok" style="width:100%;min-height:44px">Cobrar la recompensa</button>`;
  }
  L.innerHTML = h;
  const b = $('vec-ok');
  if (b) b.onclick = () => { b.disabled = true; mandar({ t: 'v2', a: 'hablar', id: v.id }); setTimeout(() => { if (b.isConnected) b.disabled = false; }, 1200); };
}
const _retHoja = {};
function retratoHoja(k) {
  if (_retHoja[k]) return _retHoja[k];
  const hoja = HOJAS[k]; if (!hoja) return '';
  const img = IMG['sh_' + k]; if (!img || !img.naturalWidth) { pedir('sh_' + k); return ''; }
  const c = document.createElement('canvas'); c.width = c.height = 48;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  const e = Math.min(40 / hoja.ideal, 60 / hoja.fw), dw = hoja.fw * e, dh = hoja.fh * e;
  x.translate(24, 46); if (hoja.izq) x.scale(-1, 1);
  x.drawImage(img, hoja.mov[1] * hoja.fw, hoja.mov[0] * hoja.fh, hoja.fw, hoja.fh, -dw / 2, -dh, dw, dh);
  return (_retHoja[k] = c.toDataURL());
}
// Los vecinos se dibujan como los NPC del pueblo, con un icono de estado encima.
// ── v412: SECRETOS ── runa por zona (en una cornisa), el Duende de Chancay y la Huaca Olvidada.
// El cliente solo dibuja y avisa «estoy aquí»; el servidor comprueba la posición y da el secreto.
let misSec = { s: new Set(), r: 0 }, chancayDice = null, secPide = 0, huacaDesde = 0, chancayCharla = 0;
function secretoDescubierto(m) {
  const runa = m.id === 'runa';
  aviso((runa ? '✨ ¡Runa encontrada! ' : '🔮 ¡Secreto descubierto! ') + m.nom + ' (' + m.n + '/' + m.tot + ')', 'ok', 4500);
  for (let i = 0; i < 26; i++) particula(P.x + (Math.random() - .5) * 30, P.y - 30 - Math.random() * 30, i % 3 ? '#ffd54a' : '#c084fc', 3.5);
  flotante(P.x, P.y - 96, runa ? '¡RUNA!' : '¡SECRETO!', '#ffd54a', 13);
  tono('captura'); sacudir = Math.max(sacudir || 0, 4);
  if (!runa && m.n >= m.tot) setTimeout(() => aviso('🏆 ¡Encontraste los ' + m.tot + ' secretos del Duende!', 'ok', 5000), 1500);
}
function avisarSecreto(id, z) {
  const ahora = performance.now();
  if (ahora - secPide < 1200 || P.muerto) return;
  secPide = ahora;
  mandar(z ? { t: 'secreto', id, z } : { t: 'secreto', id });
}
function dibujarSecretos() {
  if (instancia) return;
  const ahora = performance.now();
  // Runa: piedra con un glifo que brilla más cuanto más cerca estás.
  const ru = RUNAS2D[mapaId], iz = RUNA_ZONAS.indexOf(mapaId);
  if (ru && iz >= 0 && !(misSec.r & (1 << iz))) {
    const x = ru.x - camX, d = Math.hypot(P.x - ru.x, P.y - ru.y);
    if (x > -60 && x < VW + 60) {
      const br = Math.max(.3, Math.min(1, 1.25 - d / 520)), fl = Math.sin(ahora / 260) * 2, y = ru.y - 16 + fl;
      g.save();
      const gr = g.createRadialGradient(x, y, 2, x, y, 30);
      gr.addColorStop(0, 'rgba(192,132,252,' + (.55 * br) + ')'); gr.addColorStop(1, 'rgba(192,132,252,0)');
      g.fillStyle = gr; g.fillRect(x - 30, y - 30, 60, 60);
      g.fillStyle = '#3b2a5c'; g.beginPath(); g.moveTo(x, y - 12); g.lineTo(x + 8, y); g.lineTo(x, y + 12); g.lineTo(x - 8, y); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(233,213,255,' + br + ')'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x, y + 7); g.moveTo(x - 4, y - 2); g.lineTo(x + 4, y + 3); g.stroke();
      g.restore();
      if (cuadro % 9 === 0 && br > .5) particula(ru.x + (Math.random() - .5) * 14, ru.y - 16, '#e9d5ff', .8);
    }
    if (Math.abs(P.x - ru.x) < 50 && Math.abs(P.y - ru.y) < 60) avisarSecreto('runa', mapaId);
  }
  // El Duende de Chancay, sentado en lo alto de los Acantilados mirando el puerto.
  if (mapaId === CHANCAY2D.mapa) {
    const x = CHANCAY2D.x - camX, y = CHANCAY2D.y;
    if (x > -80 && x < VW + 80 && ANIM && IMG.anim && IMG.anim.naturalWidth) {
      const [cw, ch] = ANIM.celda, alto = 50, ancho = alto * (cw / ch);
      sombra(x, y, 14);
      g.save(); g.translate(x, y + Math.sin(ahora / 500)); if (P.x < CHANCAY2D.x) g.scale(-1, 1);
      g.filter = 'hue-rotate(150deg) saturate(1.3)';
      g.drawImage(IMG.anim, ANIM_IDX.reposo[Math.floor(frame / 14) % 3] * cw, 0, cw, ch, -ancho / 2, -alto, ancho, alto);
      g.restore();
      const cerca = Math.abs(P.x - CHANCAY2D.x) < 60 && Math.abs(P.y - y) < 70;
      etiqueta(x, y - 62, 'Duende de Chancay', cerca ? '#ffe600' : '#fde68a', 7);
      if (!misSec.s.has('chancay')) emoji('❔', 14, x, y - 80 + Math.sin(ahora / 200) * 2);
      if (chancayDice && ahora < chancayDice.hasta) burbuja(x, y - 74, chancayDice.txt);
      else if (cerca && misSec.s.has('chancay')) burbuja(x, y - 74, '¡Ya kche ya, causa!');
    }
    if (Math.abs(P.x - CHANCAY2D.x) < 55 && Math.abs(P.y - CHANCAY2D.y) < 65 && (!misSec.s.has('chancay') || ahora - (chancayCharla || -1e9) > 12000)) { if (misSec.s.has('chancay')) chancayCharla = ahora; avisarSecreto('chancay'); }   // v484: ya amigos → charla (chistes y el gesto secreto)
  }
  // Grieta de las Cavernas: quieto encima 3 s y se abre el pasaje a la Huaca.
  if (mapaId === HUACA2D.mapa) {
    const x = HUACA2D.x - camX, i = MAPAS[mapaId].portales.findIndex(p => p.oculto);
    if (x > -60 && x < VW + 60) {
      g.save(); g.strokeStyle = 'rgba(253,224,71,' + (.35 + Math.sin(ahora / 400) * .2) + ')'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x - 18, SUELO - 1); g.lineTo(x - 6, SUELO - 5); g.lineTo(x + 2, SUELO - 1); g.lineTo(x + 10, SUELO - 6); g.lineTo(x + 20, SUELO - 1); g.stroke(); g.restore();
    }
    const encima = i >= 0 && Math.abs(P.x - HUACA2D.x) < 30 && P.suelo && Math.abs(P.vx || 0) < .5 && !P.muerto;
    if (!encima) huacaDesde = 0;
    else {
      if (!huacaDesde) huacaDesde = ahora;
      const k = (ahora - huacaDesde) / HUACA2D.quieto;
      g.save(); g.strokeStyle = '#fde047'; g.lineWidth = 3; g.beginPath(); g.arc(x, SUELO - 82, 9, -Math.PI / 2, -Math.PI / 2 + Math.min(1, k) * Math.PI * 2); g.stroke(); g.restore();
      if (cuadro % 4 === 0) particula(HUACA2D.x + (Math.random() - .5) * 30, SUELO - 4, '#fde047', 1.5);
      if (k >= 1) { huacaDesde = ahora + 4000; sacudir = Math.max(sacudir || 0, 8); tono('captura'); mandar({ t: 'portal', i }); }
    }
  }
  // Dentro de la Huaca: mural del Duende y el altar.
  if (mapaId === 'huaca') {
    const x = 500 - camX;
    g.save();
    g.fillStyle = '#5b3a1e'; g.fillRect(x - 70, 300, 140, 8);
    g.fillStyle = '#8a5a2b'; g.fillRect(x - 22, 300 - 30, 44, 30);
    const gr = g.createRadialGradient(x, 258, 2, x, 258, 34); gr.addColorStop(0, 'rgba(253,224,71,.7)'); gr.addColorStop(1, 'rgba(253,224,71,0)');
    g.fillStyle = gr; g.fillRect(x - 34, 224, 68, 68);
    g.fillStyle = '#fde047'; g.beginPath(); g.arc(x, 258 + Math.sin(ahora / 300) * 2, 6, 0, Math.PI * 2); g.fill();
    // Mural: el duende con los brazos abiertos, en ocre.
    const mx = 760 - camX; g.strokeStyle = 'rgba(234,179,8,.55)'; g.lineWidth = 3;
    g.strokeRect(mx - 60, 150, 120, 150);
    g.beginPath(); g.arc(mx, 195, 14, 0, Math.PI * 2); g.moveTo(mx, 209); g.lineTo(mx, 255); g.moveTo(mx - 34, 215); g.lineTo(mx + 34, 215); g.moveTo(mx, 255); g.lineTo(mx - 18, 285); g.moveTo(mx, 255); g.lineTo(mx + 18, 285); g.moveTo(mx - 10, 181); g.lineTo(mx, 166); g.lineTo(mx + 10, 181); g.stroke();
    g.restore();
    etiqueta(mx, 140, '«Ya kche ya» — el Duende', '#fde68a', 6);
    if (!misSec.s.has('huaca')) avisarSecreto('huaca');
  }
}
function dibujarVecinos() {
  if (instancia) return;
  const L = vecinosDe(mapaId);
  if (!L.length) return;
  const cerca = cercano();
  for (const v of L) {
    const x = v.x - camX;
    if (x < -80 || x > VW + 80) continue;
    const hoja = HOJAS[v.hoja];
    if (!hoja) continue;
    campamentoVecino(v, x);
    sombra(x, SUELO, 20);
    const col = hoja.mov[1] + (Math.floor((frame + v.x) / 16) % 2);
    dibujarHoja(v.hoja, hoja, hoja.mov[0], col, 58, x, SUELO + Math.sin(frame * .05 + v.x) * 1, P.x > v.x ? 1 : -1, 1, null, false);
    gorroNpc(g, fiestaA.npc, x, SUELO - 58 * CABEZA + Math.sin(frame * .05 + v.x), P.x > v.x ? 1 : -1, performance.now());
    const activo = cerca && cerca.tipo === 'vecino' && cerca.v === v;
    if (!TACTIL || activo || Math.abs(P.x - v.x) < 220) etiqueta(x, SUELO - 70, v.nombre, activo ? '#ffe600' : '#fde68a', 7);   // telefono: el nombre al acercarte
    const est = estadoVecino(v);
    if (est === 'nuevo') emoji('❗', 18, x, SUELO - 90 + Math.sin(frame * .2) * 3);
    else if (est === 'listo') emoji('⭐', 18, x, SUELO - 90 + Math.sin(frame * .25) * 3);
    else if (est === 'curso') emoji('❔', 13, x, SUELO - 88 + Math.sin(frame * .1) * 2);
  }
}
// Campamento del vecino (toldo de tela, petate y fogata): así se distingue de
// un monstruo aunque use la misma hoja. Pixel art con rectángulos, sin imágenes.
const TELAS = ['#b4532a', '#2563eb', '#a21caf', '#0f766e', '#ca8a04', '#be123c'];
function campamentoVecino(v, x) {
  let h = 0; for (let i = 0; i < v.id.length; i++) h = (h * 31 + v.id.charCodeAt(i)) >>> 0;
  const tela = TELAS[h % TELAS.length], Y = SUELO, x0 = Math.round(x);
  // Luz cálida de la fogata en el suelo.
  g.save();
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = .16 + .05 * Math.sin(frame * .3 + h);
  g.fillStyle = '#ffb45a'; g.beginPath(); g.ellipse(x0 + 34, Y - 4, 46, 12, 0, 0, Math.PI * 2); g.fill();
  g.restore();
  // Toldo: dos palos y una tela a franjas.
  g.fillStyle = '#5b3a1e'; g.fillRect(x0 - 30, Y - 62, 3, 62); g.fillRect(x0 + 27, Y - 62, 3, 62);
  for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#f6f2ea' : tela; g.fillRect(x0 - 32 + i * 10.5, Y - 66, 11, 9); }
  g.fillStyle = tela; for (let i = 0; i < 6; i++) g.fillRect(x0 - 30 + i * 10.5, Y - 57, 5, 3);
  // Petate (estera de totora).
  g.fillStyle = '#c8a46a'; g.fillRect(x0 - 26, Y - 2, 52, 3);
  g.fillStyle = '#a07f48'; for (let i = 0; i < 9; i++) g.fillRect(x0 - 25 + i * 6, Y - 2, 1, 3);
  // Fogata con olla.
  const fx = x0 + 34, fl = (frame >> 2) % 3;
  g.fillStyle = '#6b4423'; g.fillRect(fx - 7, Y - 3, 14, 3);
  g.fillStyle = '#f97316'; g.fillRect(fx - 3, Y - 8 - fl, 6, 5 + fl);
  g.fillStyle = '#fde047'; g.fillRect(fx - 1, Y - 6 - fl, 2, 3 + fl);
  g.fillStyle = '#374151'; g.fillRect(fx - 6, Y - 18, 12, 8); g.fillStyle = '#4b5563'; g.fillRect(fx - 7, Y - 19, 14, 2);
  if ((frame >> 3) % 2) { g.fillStyle = 'rgba(226,232,240,.35)'; g.fillRect(fx - 2 + Math.sin(frame * .05) * 2, Y - 26, 3, 3); }
}
function efectoVecino(m) {
  const v = vecinosDe(mapaId).find(x => x.id === m.id);
  const x = v ? v.x : P.x;
  for (let i = 0; i < 22; i++) particula(x, SUELO - 40, i % 3 ? '#facc15' : '#ffffff', 3);
  flotante(x, SUELO - 96, '¡Encargo cumplido!', '#facc15', 10);
  tono('captura');
  if (vecAbierto) pintarVecino();
}

function abrirCriaturas() {
  if (!yo) return;
  abrir('m-cri');
  if (!criaturas) mandar({ t: 'cri', a: 'ver' });
  pintarCriaturas();
}
function pintarCriaturas() {
  const L = $('cri-lista');
  if (!criaturas) { L.innerHTML = '<p class="centro">Cargando…</p>'; return; }
  const { l, eq, max, eqMax } = criaturas;
  if (!l.length) { L.innerHTML = '<p class="centro" style="margin:14px 0">Aún no tienes criaturas. ¡Sal a una zona y lanza tu red!</p>'; return; }
  let faltan = false;
  const fila = cr => {
    const def = MONSTRUOS[cr.k] || { nombre: cr.k };
    const src = retratoMon(cr.k); if (!src) faltan = true;
    const en = eq.includes(cr.i);
    const ico = src ? '<img src="' + src + '" alt="" style="width:40px;height:40px;image-rendering:pixelated">' : '🐾';
    const nombre = esc(cr.a || def.nombre);   // sin emoji: las ventanas los quitan (limpiarEmojis); el equipo va en su propia seccion
    const desc = (cr.a ? esc(def.nombre) + ' · ' : '') + 'Nv ' + (cr.nv | 0);
    const bts = '<button class="btn' + (en ? ' sec' : '') + '" data-cri-eq="' + (cr.i | 0) + '"' + (!en && eq.length >= eqMax ? ' disabled title="Equipo lleno"' : '') + '>' + (en ? 'Quitar' : 'Equipo') + '</button>'
      + '<button class="btn sec" data-cri-apodo="' + (cr.i | 0) + '">Apodo</button>'
      + '<button class="btn sec" data-cri-soltar="' + (cr.i | 0) + '" aria-label="Soltar">✕</button>';
    return tarjeta(ico, nombre, desc, '<div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end">' + bts + '</div>');
  };
  const enEq = eq.map(i => l.find(cr => cr.i === i)).filter(Boolean), resto = l.filter(cr => !eq.includes(cr.i));
  L.innerHTML = '<p style="margin:4px 0;font-weight:800">Equipo ' + enEq.length + '/' + eqMax + '</p>' + (enEq.length ? enEq.map(fila).join('') : '<p style="font-size:12px;color:var(--txt2)">Elige hasta ' + eqMax + ' para que te acompañen.</p>')
    + '<p style="margin:10px 0 4px;font-weight:800">Colección ' + l.length + '/' + max + '</p>' + (resto.length ? resto.map(fila).join('') : '<p style="font-size:12px;color:var(--txt2)">Todas están en tu equipo.</p>');
  // Los retratos que aun no cargaron se vuelven a pintar en un momento.
  if (faltan && !pintarCriaturas.t) pintarCriaturas.t = setTimeout(() => { pintarCriaturas.t = 0; if ($('m-cri').classList.contains('on')) pintarCriaturas(); }, 600);
}
$('cri-lista').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || !criaturas) return;
  sfx('boton', .3);
  if (b.dataset.criEq) {
    const i = +b.dataset.criEq, eq = criaturas.eq.slice();
    mandar({ t: 'cri', a: 'equipo', l: eq.includes(i) ? eq.filter(x => x !== i) : [...eq, i].slice(0, criaturas.eqMax) });
  } else if (b.dataset.criApodo) {
    const cr = criaturas.l.find(x => x.i === +b.dataset.criApodo);
    const n = prompt('Apodo (3 a 16 letras o números; vacío para quitarlo):', cr && cr.a || '');
    if (n !== null) mandar({ t: 'cri', a: 'apodo', i: +b.dataset.criApodo, n: n.slice(0, 40) });
  } else if (b.dataset.criSoltar) {
    const cr = criaturas.l.find(x => x.i === +b.dataset.criSoltar);
    if (cr && confirm('¿Soltar a ' + (cr.a || (MONSTRUOS[cr.k] || {}).nombre || 'esta criatura') + '? Vuelve a la naturaleza y no se puede deshacer.')) mandar({ t: 'cri', a: 'soltar', i: cr.i });
  }
});
$('b-cri').onclick = abrirCriaturas;
$('b-pase').onclick = abrirPase;
if ($('b-expl')) $('b-expl').onclick = () => EX().alternar();
if ($('b-casa')) $('b-casa').onclick = () => { if (casaInfo || CU().patioDatos()) CU().abrir(); else mandar({ t: 'casa', a: 'ir' }); };   // v494: antes solo con /casa o el diario
$('b-elige').onclick = () => abrirClases(false);

// ── MASCOTAS MÍSTICAS Y HUEVO MÍSTICO ──
// La ventana la pinta js/mascotas-ui.js (compartida con ORIGINS). Equipar usa el
// 'comprar' de las mascotas de siempre; el servidor decide (functions/mmo/mascotas.js).
let gastosInfo = null;   // { t: 'gastos' } del servidor: qué gastos en $DUENDE se pueden y la quema
function abrirMisticas() {
  if (!yo) return;
  abrir('m-mm');
  if (!soyInvitado && !modoAnuncio()) mandar({ t: 'gastos' });
  pintarMisticas();
}
function pintarMisticas() {
  $('mm-cuerpo').innerHTML = htmlMisticas({ yo, invitado: soyInvitado, MASCOTAS, MISTICAS, RAREZAS: RAREZAS_MASCOTA, GASTOS: GASTOS_DUENDE, NV_MAX: MASCOTA_NV_MAX, gastos: gastosInfo, sinCripto: modoAnuncio() });
}
$('mm-cuerpo').addEventListener('click', e => {
  if (clicMisticas(e, { equipar: id => mandar({ t: 'comprar', k: 'mascota', id }), cuenta: () => { cerrarModales(); abrirCuenta(); },
    gasto: id => mandar({ t: 'pedido', id, metodo: 'duende', via: 'hud' }), quema: firma => mandar({ t: 'gastos', a: 'quema', firma }) })) sfx('boton', .3);
});
$('b-mm').innerHTML = HUEVO_SVG;
$('b-mm').onclick = abrirMisticas;
// Nace una mascota (la mia o la de otro del mapa): chispas, destello, su nombre y la fanfarria.
function efectoEclosion(m) {
  const mia = m.id === miId, q = mia ? P : otros.get(m.id), ma = MASCOTAS[m.m];
  if (!q || !ma) return;
  const x = q.pet ? q.pet.x : q.x - (q.f || 1) * 36, y = (q.pet ? q.pet.y : q.y) - 16;
  for (let i = 0; i < (ligero ? 14 : 36); i++) particula(x, y, i % 3 === 0 ? '#f5c84c' : i % 3 === 1 ? '#6df5bd' : '#ffffff', 4.2);
  flotante(x, y - 34, '¡' + ma.nombre + '!', (RAREZAS_MASCOTA[ma.rareza] || {}).color || '#f5c84c', mia ? 13 : 10);
  q.petNace = performance.now();   // destello en dibujarMistica
  if (mia) {
    tono('eclosion');
    pausaGolpe = Math.max(pausaGolpe, performance.now() + 90); sacudir = Math.max(sacudir || 0, 5);
    if (TG && TG.HapticFeedback) vibrar('success'); else if (vibModo() !== 'off') try { navigator.vibrate && navigator.vibrate([20, 50, 20, 50, 60]); } catch (e) {}
  }
}

const FRASES = ['¡Hola!', '¿Hacemos grupo?', '¿Alguien para mazmorra?', 'Gracias', 'Bien jugado', 'Necesito ayuda aquí', 'Me voy, nos vemos'];
let altoChat = 0, tecladoVisto = false;
function abrirChat() {
  // Movil: mientras se escribe se ocultan los controles (body.escribiendo).
  if (TACTIL && !document.body.classList.contains('escribiendo')) { document.body.classList.add('escribiendo'); altoChat = innerHeight; tecladoVisto = false; }
  const i = $('chat-in'); i.style.display = 'block'; i.focus();
  // Con el chat abierto se ve el historial con barra para subir (v526: también en PC).
  const lg = $('chat-log'); lg.classList.add('abierto'); clearTimeout(lg._t); lg._t = 0; lg.scrollTop = lg.scrollHeight; requestAnimationFrame(() => { lg.scrollTop = lg.scrollHeight; });
  chatNoLeidos = 0; pintarNoLeidos();
  // En el movil, frases de un toque encima del teclado.
  if (TACTIL) {
    const f = $('frases');
    const rotulo = t => { const d = document.createElement('div'); d.className = 'rotulo'; d.textContent = t; return d; };
    if (!f.children.length) f.appendChild(rotulo('Gestos'));
    if (f.children.length === 1) for (const [k, gs] of Object.entries(GESTOS)) { const b = document.createElement('button'); b.className = 'bt'; b.textContent = gs.e; b.title = '/' + k; if (gs.sec) b.dataset.sec = gs.sec; b.onmousedown = b.ontouchstart = e => { e.preventDefault(); mandar({ t: 'gesto', id: k }); cerrarChat(); }; f.appendChild(b); }
    f.querySelectorAll('[data-sec]').forEach(b => { b.style.display = misSec.s.has(b.dataset.sec) ? '' : 'none'; });   // v484: gesto secreto aprendido
    if (f.children.length <= Object.keys(GESTOS).length + 1) { f.appendChild(rotulo('Chat general')); FRASES.forEach(t => { const b = document.createElement('button'); b.className = 'bt'; b.textContent = t; b.onmousedown = b.ontouchstart = e => { e.preventDefault(); mandar({ t: 'chat', canal: 'general', m: t }); cerrarChat(); }; f.appendChild(b); }); }
    ponCss(f, 'display', 'flex');
  }
}
// Movil: tocar el chat lo despliega 8 s.
$('chat-log').addEventListener('click', () => {
  if (!$('hud').classList.contains('estrecho')) return;
  const l = $('chat-log');
  l.classList.toggle('abierto');
  clearTimeout(l._t);
  l._t = l.classList.contains('abierto') ? setTimeout(() => { l._t = 0; l.classList.remove('abierto'); l.scrollTop = l.scrollHeight; }, 8000) : 0;
});
function cerrarChat() {
  $('chat-log').classList.remove('abierto'); $('chat-log').scrollTop = $('chat-log').scrollHeight; $('chat-in').value = ''; $('chat-in').blur(); $('chat-in').style.display = 'none'; ponCss($('frases'), 'display', 'none'); document.body.classList.remove('escribiendo'); }
$('chat-log').addEventListener('mousedown', e => { if (chatAbierto()) e.preventDefault(); });   // v526: subir por el historial no cierra el chat
new MutationObserver(() => { const lg = $('chat-log'); if ($('chat-in').style.display === 'none' && !lg._t && lg.classList.contains('abierto')) { lg.classList.remove('abierto'); lg.scrollTop = lg.scrollHeight; } }).observe($('chat-in'), { attributes: true, attributeFilter: ['style'] });   // al esconder la caja (Enter, Esc) se pliega el historial
$('chat-in').addEventListener('blur', () => setTimeout(() => { if (chatAbierto()) return; const lg = $('chat-log'); if (!lg._t) { lg.classList.remove('abierto'); lg.scrollTop = lg.scrollHeight; } ponCss($('frases'), 'display', 'none'); document.body.classList.remove('escribiendo'); }, 150));
// Android: cerrar el teclado con el boton atras no quita el foco y los controles
// seguirian ocultos; cuando el alto vuelve a ser el de antes se suelta el campo.
addEventListener('resize', () => {
  if (!document.body.classList.contains('escribiendo')) return;
  if (innerHeight < altoChat - 120) tecladoVisto = true;
  else if (tecladoVisto && innerHeight > altoChat - 60) $('chat-in').blur();
});
function botonTactil(id, abajo, arriba) {
  const b = $(id);
  const on = e => { e.preventDefault(); b.classList.add('on'); abajo && abajo(); };
  const off = e => { e.preventDefault(); b.classList.remove('on'); arriba && arriba(); };
  b.addEventListener('touchstart', on, { passive: false });
  b.addEventListener('touchend', off, { passive: false });
  b.addEventListener('touchcancel', off, { passive: false });
  b.addEventListener('mousedown', on); b.addEventListener('mouseup', off); b.addEventListener('mouseleave', e => { if (b.classList.contains('on')) off(e); });
}
// ── Joystick (v440) ──
// Sustituye a las flechas ◀ ▶: toda la zona izquierda (#t-izq) lo controla, asi el pulgar
// no tiene que acertar en el circulo. A los lados camina; hacia arriba salta (una vez por
// empuje: hay que bajar la perilla para volver a saltar, como en los juegos de consola).
(() => {
  const zona = $('t-izq'), joy = $('t-joy');
  if (!zona || !joy) return;
  const R = 30, MUERTA = 9, SALTO = -20;
  let id = null, raton = false, salto = false, cx = 0, cy = 0;
  zona.style.touchAction = 'none';
  const mover = (x, y) => {
    let dx = x - cx, dy = y - cy;
    const d = Math.hypot(dx, dy);
    if (d > R) { dx = dx * R / d; dy = dy * R / d; }
    joy.style.setProperty('--jx', dx.toFixed(1) + 'px'); joy.style.setProperty('--jy', dy.toFixed(1) + 'px');
    const izq = dx < -MUERTA, der = dx > MUERTA;
    if (izq !== tIzq || der !== tDer) { tIzq = izq; tDer = der; if ((izq || der) && navigator.vibrate) try { navigator.vibrate(6); } catch (e) {} }
    joy.classList.toggle('izq', izq); joy.classList.toggle('der', der);
    const arriba = dy < SALTO;
    if (arriba && !salto) { salto = true; saltar(); }
    else if (!arriba && salto && dy > SALTO / 2) { salto = false; soltarSalto(); }
    joy.classList.toggle('arr', arriba);
  };
  const empezar = (x, y) => { const r = joy.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; joy.classList.add('on'); mover(x, y); };
  const soltar = () => {
    id = null; raton = false; tIzq = tDer = false;
    if (salto) { salto = false; soltarSalto(); }
    joy.classList.remove('on', 'izq', 'der', 'arr'); joy.style.setProperty('--jx', '0px'); joy.style.setProperty('--jy', '0px');
  };
  zona.addEventListener('touchstart', e => { e.preventDefault(); if (id !== null) return; const t = e.changedTouches[0]; id = t.identifier; empezar(t.clientX, t.clientY); }, { passive: false });
  zona.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === id) mover(t.clientX, t.clientY); }, { passive: false });
  const fin = e => { for (const t of e.changedTouches) if (t.identifier === id) soltar(); };
  zona.addEventListener('touchend', fin); zona.addEventListener('touchcancel', fin);
  // Portatiles tactiles con raton: el raton sigue funcionando.
  zona.addEventListener('mousedown', e => { if (id !== null) return; e.preventDefault(); raton = true; empezar(e.clientX, e.clientY); });
  addEventListener('mousemove', e => { if (raton) mover(e.clientX, e.clientY); });
  addEventListener('mouseup', () => { if (raton) soltar(); });
  addEventListener('blur', () => { if (id !== null || raton) soltar(); });
})();
let atkRepetir = null;
// Con dos dedos sobre ATACAR llegaban dos touchstart: el primer intervalo quedaba
// huerfano (solo se borraba el ultimo) y el duende atacaba solo hasta recargar.
// Antes de crear uno se quita el anterior; al perder el foco o minimizar (Telegram) tambien se para.
let errVaraMostrado = false;   // aviso de vara sin blanco: uno por pulsacion
const pararAtkRepetir = () => { clearInterval(atkRepetir); atkRepetir = null; errVaraMostrado = false; };
botonTactil('t-atk', () => { pararAtkRepetir(); atacar(); atkRepetir = setInterval(atacar, 120); }, pararAtkRepetir);
const soltarAtk = () => { if (atkRepetir) { pararAtkRepetir(); $('t-atk').classList.remove('on'); } };
addEventListener('blur', soltarAtk);
document.addEventListener('visibilitychange', () => { if (document.hidden) soltarAtk(); });
botonTactil('t-jump', saltar, soltarSalto);
botonTactil('t-dash', dash);
botonTactil('t-chat', abrirChat);
botonTactil('t-red', capturar);
$('interactuar').onclick = interactuar;
function volverAlPueblo() {
  if (!yo || P.muerto) return;
  if (mapaId === 'pueblo') { aviso('Ya estás en el pueblo.'); return; }
  if (castYo) return;
  sfx('boton', .3); mandar({ t: 'regreso' });
}
$('b-regreso').onclick = volverAlPueblo;
$('b-inv').onclick = abrirInventario;
$('b-libro').onclick = () => abrirLibro();
$('b-rank').onclick = abrirRanking;
$('b-dios').onclick = abrirDios;
$('b-ayuda').onclick = () => abrir('m-ayuda');
{ const bn = $('b-novedades'); if (bn) bn.onclick = () => abrirNovedades(); }
// Vibracion (Normal / Suave / Apagada): la misma clave 'dq3_vib' que usa ORIGINS.
{
  const sv = $('sel-vib2');
  if (sv) {
    const leer = () => { const v0 = vibModo(); sv.value = ['normal', 'suave', 'off'].includes(v0) ? v0 : 'normal'; };
    leer();
    // Al abrir la Ayuda se relee: pudo cambiarse en ORIGINS (otra pestaña) mientras tanto.
    { const ba = $('b-ayuda'); if (ba) ba.addEventListener('click', leer); }
    sv.onchange = () => {
      const v = sv.value;
      try { localStorage.setItem('dq3_vib', v); } catch (e) {}
      if (v !== 'off') { if (TG && TG.HapticFeedback) vibrar('success'); else try { navigator.vibrate && navigator.vibrate(20); } catch (e) {} }
    };
  }
}
// Invitado 'DuendeNNNN': ponerle nombre a su duende (gratis, una vez; dios.js miNombre). Campo propio: prompt() falla en algunos WebView.
{
  const bnov = $('b-novedades');
  if (bnov) {
    const caja = document.createElement('div'); caja.style.cssText = 'display:none;margin-bottom:10px';
    const bn = document.createElement('button'); bn.className = 'btn sec'; bn.style.width = '100%'; bn.textContent = '✏️ Ponle nombre a tu duende (gratis, 1 vez)';
    const fila = document.createElement('div'); fila.style.cssText = 'display:none;gap:6px;margin-top:6px';
    const inN = document.createElement('input');
    inN.type = 'text'; inN.maxLength = 16; inN.placeholder = 'Nombre de tu duende (3-16 letras)'; inN.autocomplete = 'off';
    inN.style.cssText = 'flex:1;min-width:0;padding:10px;border-radius:8px;border:1px solid #556;background:#111;color:#fff;font-size:16px';
    const bok = document.createElement('button'); bok.className = 'btn'; bok.textContent = 'Listo';
    fila.append(inN, bok); caja.append(bn, fila);
    bnov.after(caja);
    bn.onclick = () => { fila.style.display = 'flex'; setTimeout(() => { try { inN.focus(); } catch (e) {} }, 50); };
    const enviarNombre = () => {
      const n = inN.value.replace(/\s+/g, ' ').trim().slice(0, 16);
      if (n.length < 3 || !/^[A-Za-z0-9À-ÖØ-öø-ÿ _]+$/.test(n)) { aviso('Usa de 3 a 16 letras o números (sin símbolos).'); return; }
      if (/^duende/i.test(n)) { aviso('Elige un nombre que no empiece por «Duende».'); return; }
      mandar({ t: 'miNombre', n });
      try { localStorage.setItem('dq_mmo_nombre', n); } catch (e) {}
      fila.style.display = 'none'; inN.value = '';
      cerrarModales();
    };
    bok.onclick = enviarNombre;
    inN.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') enviarNombre(); });
    inN.addEventListener('keyup', e => e.stopPropagation());
    $('b-ayuda').addEventListener('click', () => { caja.style.display = yo && /^Duende[0-9a-z]{3,6}$/i.test(yo.nombre || '') ? '' : 'none'; fila.style.display = 'none'; });
  }
}
$('b-wallet').onclick = abrirWallet;
$('h-mton-c').onclick = abrirWallet;
// Tienda siempre a la vista (v325): Nv 3+ abre las skins (oro y premium), antes directo a la oferta.
// Punto rojo mientras no se vio la oferta de bienvenida (sin compras) o hay una entrega sin ver.
// Mismas claves que ORIGINS (mundo.js).
function puntoTienda() {
  const bt = $('b-tienda'); if (!bt) return;
  const ps = (yo && yo.pedidos) || [], ent = ps.filter(x => x.estado === 'entregado').length;
  let vista = false, entVistas = 0;
  try { vista = localStorage.getItem('dq_tienda_vista') === '1'; entVistas = +localStorage.getItem('dq_tienda_ent') || 0; } catch (e) {}
  bt.classList.toggle('aviso', !!yo && ((!ps.length && !vista) || ent > entVistas));
}
// Pack de bienvenida (SOLO 1 VEZ): se ofrece una sola vez, entre CLASSIC y
// ORIGINS (mismas claves), al llegar a Nv 5 o al revivir tras la segunda
// muerte, cuando no hay otra ventana. Solo si el servidor dice que aun puedes.
// Una sola cadena de reintentos a la vez (llegan muchos 'yo' por segundo).
let bienvEnCurso = false;
function ofrecerBienvenida(antes) {
  if (!antes || !yo || !yo.puedeBienvenida) return;
  let ofrecida = false, muertes = 0, pend = '';
  try { ofrecida = localStorage.getItem('dq_bienv_ofrecida') === '1'; muertes = +localStorage.getItem('dq_bienv_muertes') || 0; pend = localStorage.getItem('dq_bienv_pend') || ''; } catch (e) {}
  if (ofrecida) return;
  if (yo.muerto && !antes.muerto) { muertes++; try { localStorage.setItem('dq_bienv_muertes', String(muertes)); } catch (e) {} }
  const cruce = (antes.nivel < 5 && yo.nivel >= 5) || (muertes >= 3 && antes.muerto && !yo.muerto);
  // Si en el cruce siempre hubo pelea o ventana, la oferta queda pendiente y se reintenta luego.
  if (cruce && pend !== '1') { pend = '1'; try { localStorage.setItem('dq_bienv_pend', '1'); } catch (e) {} }
  if (bienvEnCurso) return;
  const dispara = cruce || (pend === '1' && yo.nivel >= 5 && !yo.muerto && !ofrecida);
  // Igual que la tienda (htmlPremium): sin cuenta solo veria «Iniciar sesion». Al invitado no se le
  // gasta la oferta: se le avisa una vez y se le ofrece cuando ya tenga cuenta.
  const conCuenta = !!(yo.p2e && yo.p2e.cuenta);
  if (!conCuenta) {
    if (!dispara) return;
    let ya = '';
    try { ya = localStorage.getItem('dq_bienv_inv') || ''; } catch (e) {}
    if (!ya) { try { localStorage.setItem('dq_bienv_inv', '1'); } catch (e) {} aviso('🎁 Crea tu cuenta gratis para guardar tu duende. Con cuenta verás el Pack de bienvenida, una oferta de una sola vez.', 'ok'); }
    return;
  }
  let eraInv = false;
  if (yo.nivel >= 5) { try { eraInv = localStorage.getItem('dq_bienv_inv') === '1'; } catch (e) {} }
  if (eraInv) { try { localStorage.removeItem('dq_bienv_inv'); localStorage.setItem('dq_bienv_pend', '1'); } catch (e) {} }
  else if (!dispara) return;
  // Se marca como ofrecida solo cuando de verdad se abre: si 2 min hubo otra ventana o pelea,
  // queda pendiente (dq_bienv_pend) y se vuelve a intentar con el siguiente 'yo'.
  const intentar = n => {
    if (!yo || !yo.puedeBienvenida || yo.muerto) { if (yo && yo.muerto && n < 40) setTimeout(() => intentar(n + 1), 3000); else bienvEnCurso = false; return; }
    try { if (localStorage.getItem('dq_bienv_ofrecida') === '1') { localStorage.removeItem('dq_bienv_pend'); bienvEnCurso = false; return; } } catch (e) {}
    if (document.querySelector('.modal.on, #dq-avtg.on, #dq-regalo.on') || enCombate()) { if (n < 40) setTimeout(() => intentar(n + 1), 3000); else bienvEnCurso = false; return; }
    bienvEnCurso = false;
    abrirPremium('bienv'); premiumFoco = 'bienvenida'; pintarTienda();
    try { localStorage.setItem('dq_bienv_ofrecida', '1'); localStorage.removeItem('dq_bienv_pend'); } catch (e) {}
    aviso('🎁 Pack de bienvenida: solo para tu primera compra. El Duende te lo entrega a mano.', 'ok');
  };
  bienvEnCurso = true;
  setTimeout(() => intentar(0), 2500);
}
function abrirTiendaHud(via, soloPremium) {
  if (!yo) return;
  sfx('boton', .3);
  const ent = (yo.pedidos || []).filter(x => x.estado === 'entregado').length;
  try { localStorage.setItem('dq_tienda_vista', '1'); localStorage.setItem('dq_tienda_ent', String(ent)); } catch (e) {}
  if (!soloPremium && yo.nivel >= 3) { tabTienda = 'skin'; document.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x.dataset.tab === 'skin')); abrir('m-tienda'); pintarTienda(); viaTienda = via; }
  else if (!soloPremium && !(yo.p2e && yo.p2e.cuenta)) { tabTienda = 'pw'; document.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x.dataset.tab === 'pw')); abrir('m-tienda'); pintarTienda(); viaTienda = via; }
  else abrirPremium(via);
  puntoTienda();
}
$('b-tienda').onclick = () => abrirTiendaHud('hud');
$('monedero').addEventListener('click', e => { if (!e.target.closest('#h-mton-c')) abrirTiendaHud('hud', true); });   // el mTON sigue abriendo la wallet
$('uf-yo').addEventListener('click', () => { objetivo = { k: 'p', id: miId }; });

// ── BARRA DE ACCION ──
// 7 habilidades de la clase (teclas 1-7) y 4 consumibles (Q F G T). Cada
// boton muestra su enfriamiento, si falta recurso (azulado), si el objetivo
// esta lejos (tecla en rojo) y si un remate esta listo (brillo).
// En el movil el title no se ve: la primera vez que se toca cada boton se
// explica con un aviso (una sola vez por habilidad, sin frenar el golpe).
function avisoPrimeraVez(titulo) {
  let v = {};
  try { v = JSON.parse(localStorage.getItem('dq_habVistas') || '{}') || {}; } catch (e) {}
  if (v[titulo]) return;
  v[titulo] = 1;
  try { localStorage.setItem('dq_habVistas', JSON.stringify(v)); } catch (e) {}
  aviso(titulo, '', 5000);
}
function boton(icono, tecla, titulo, alUsar) {
  const d = document.createElement('div');
  d.className = 'pw';
  d.title = titulo;
  d.setAttribute('role', 'button');
  d.setAttribute('aria-label', titulo);
  d.innerHTML = `<span class="k">${tecla}</span><img src="${icono}" alt=""><span class="n"></span><div class="cd"></div><span class="cdt"></span>`;
  const usar = e => { e.preventDefault(); d.classList.add('on'); setTimeout(() => d.classList.remove('on'), 120); if (e.type === 'touchstart') avisoPrimeraVez(titulo); alUsar(); };
  d.addEventListener('touchstart', usar, { passive: false });
  d.addEventListener('mousedown', usar);
  return d;
}
function montar() {
  if (!yo || P.muerto || chatAbierto()) return;
  if (!yo.montado && !(yo.monturas || []).length) { errorRojo('No tienes montura: el Mercader las vende desde nivel 20.'); return; }
  if (castYo) return;
  mandar({ t: 'montar' });
}
function pintarPoderes() {
  const cont = $('consumibles');
  if (!cont.children.length) {
    PODERES.forEach((p, i) => cont.appendChild(boton(A + 'items/' + p.icono + '.png', p.tecla, p.nombre + ' (' + p.tecla + ') — ' + p.desc, () => usarPoder(i))));
    const bm = boton(A + 'items/iconos/pw_montar.png', 'Y', 'Montar / desmontar (Y)', montar);
    bm.id = 'b-montar';
    cont.appendChild(bm);
  }
  if (!yo) return;
  const bm = $('b-montar');
  ponCss(bm, 'display', (yo.monturas || []).length ? 'flex' : 'none');
  ponClase(bm, 'listo', !!yo.montado);
  PODERES.forEach((p, i) => {
    const d = cont.children[i];
    const n = yo.pw[p.id] || 0;
    ponTxt(d.querySelector('.n'), String(n));
    d.classList.toggle('vacio', n <= 0);
  });
}
function pintarAcciones() {
  const cont = $('acciones');
  if (!yo || !yo.clase) { if (cont.children.length) cont.innerHTML = ''; return; }
  const habs = habsDe(yo.clase);
  if (!cont.children.length) {
    habs.forEach((h, i) => {
      const d = boton(A + 'items/equipo/' + h.icono + '.png', i + 1, h.nombre + ' — ' + h.desc, () => usarHab(i));
      d.classList.add('ac');
      cont.appendChild(d);
    });
  }
  // Solo se ve la siguiente por desbloquear: siete casillas grises
  // ("Nv4…Nv36") llenaban la barra del novato.
  const prox = habs.findIndex(h => yo.nivel < h.nv);
  habs.forEach((h, i) => {
    const d = cont.children[i];
    const bloq = yo.nivel < h.nv;
    d.classList.toggle('vacio', bloq);
    ponCss(d, 'display', bloq && i !== prox ? 'none' : '');
    ponTxt(d.querySelector('.n'), bloq ? 'NV' + h.nv : '');
  });
}
function usarHab(i) {
  if (!yo || !yo.clase) { if (yo) abrirClases(true); return; }
  const h = habsDe(yo.clase)[i];
  if (h) usarHabDef(h);
}
function usarHabDef(h, tgForzado) {
  if (!yo || P.muerto || chatAbierto() || !h) return;
  const ahora = performance.now();
  if (yo.nivel < h.nv) { errorRojo('Aprendes ' + h.nombre + ' a nivel ' + h.nv + '.'); return; }
  if (congelado()) { errorRojo('Estás dentro del Ataúd de Escarcha: espera a que se rompa.'); return; }
  if (castYo) { errorRojo('Ya estás lanzando otro hechizo.'); return; }
  if (ahora < (cdPoder['h_' + h.id] || 0)) { errorRojo(h.nombre + ' todavía no está lista.'); return; }
  if (h.gcd !== false && ahora < gcdHasta) return;
  const costo = costoHab(h, P.recMax || 0, yo.espec, yo.arma);
  if (P.rec < costo) { errorRojo('No tienes suficiente ' + RECURSOS[CLASES[yo.clase].recurso].nombre.toLowerCase() + '.'); return; }
  let tg = 0, tk;
  if (h.obj === 'enemigo') {
    const o = enemigoParaUsar(h.rango);
    if (!o) { errorRojo('No hay ningún enemigo al alcance.'); return; }
    if ((esRival(o) ? distJug(o) : distMon(o)) > h.rango + 20) { errorRojo('Fuera de alcance.'); return; }
    tg = o.id;
    if (esRival(o)) tk = 'p';
    if (h.cast) P.f = o.x >= P.x ? 1 : -1;
  } else if (h.obj === 'aliado' || h.obj === 'muerto') {
    tg = tgForzado || (objetivo && objetivo.k === 'p' ? objetivo.id : 0);
    const q = tg && tg !== miId ? otros.get(tg) : null;
    if (q && distJug(q) > h.rango + 20) { errorRojo('Tu aliado está demasiado lejos.'); return; }
  }
  if (h.id === 'eviscerar' && !(P.combo > 0)) { errorRojo('Necesitas puntos de combo (usa Puñalada Rápida).'); return; }
  if (h.gcd !== false) gcdHasta = ahora + GCD_MS;
  tuto.usoHab = true;
  // La carga mueve al guerrero: el servidor lo pone junto al objetivo.
  if (h.cast) castPend = ahora + 600;
  enviarPos(true); mandar({ t: 'hab', id: h.id, tg, tk });
}
function pintarCooldowns() {
  const ahora = performance.now();
  const cont = $('acciones');
  if (yo && yo.clase && cont.children.length) {
    const habs = habsDe(yo.clase);
    const o = monObjetivo();
    habs.forEach((h, i) => {
      const d = cont.children[i];
      if (!d) return;
      const fin = cdPoder['h_' + h.id] || 0;
      const enCd = fin > ahora;
      const gcd = h.gcd !== false && gcdHasta > ahora && !enCd;
      const k = enCd ? (fin - ahora) / h.cd : gcd ? (gcdHasta - ahora) / GCD_MS : 0;
      d._cd = d._cd || d.querySelector('.cd'); ponCss(d._cd, 'transform', 'none');   // recarga radial (como en ORIGINS)
      ponCss(d._cd, 'background', 'conic-gradient(rgba(0,0,0,.65) ' + Math.round(k * 360) + 'deg,transparent 0)');
      ponTxt(d._cdt || (d._cdt = d.querySelector('.cdt')), enCd && fin - ahora > 1500 ? String(Math.ceil((fin - ahora) / 1000)) : '');
      const bloq = yo.nivel < h.nv;
      d.classList.toggle('sinrec', !bloq && P.rec < costoHab(h, P.recMax || 0, yo.espec, yo.arma));
      const lejos = h.obj === 'enemigo' && o && !o.muereT && distMon(o) > h.rango;
      (d._k || (d._k = d.querySelector('.k'))).classList.toggle('lejos', !!lejos);
      const listo = !bloq && ((h.id === 'eviscerar' && P.combo >= 5) || (h.bajo && o && !o.muereT && o.hp / o.mx <= h.bajo));
      d.classList.toggle('listo', !!listo);
    });
  }
  if (cuadro % 30 === 0) { pintarMundial(); pintarEvento(); }
  const pc = $('consumibles'); if (!pc.children.length) return;
  PODERES.forEach((p, i) => {
    const fin = cdPoder[p.id] || 0;
    const k = fin > ahora ? (fin - ahora) / p.cd : 0;
    const e = pc.children[i];
    e._cd = e._cd || e.querySelector('.cd'); ponCss(e._cd, 'transform', 'none');
    ponCss(e._cd, 'background', 'conic-gradient(rgba(0,0,0,.65) ' + Math.round(k * 360) + 'deg,transparent 0)');
  });
}

// Efectos de las habilidades (propias y de los demas).
function habilidadRemota(m) {
  const mio = m.p === miId;
  const quien = mio ? P : otros.get(m.p);
  const contraJug = m.tk === 'p' && (habPorId(m.id) || {}).obj === 'enemigo';
  const o = m.tk === 'm' || (!m.tk && m.tg) ? mons.get(m.tg) : contraJug ? blancoJug(m.tg === miId ? P : otros.get(m.tg)) : null;
  const aliado = m.tk === 'p' ? (m.tg === miId ? P : otros.get(m.tg)) : null;
  if (quien) {
    const col = colorCorte(mio ? yo.skin : quien.sk);
    if (!mio) { quien.atk = 14; quien.f = m.f; }
    else P.atk = 14;
    switch (m.id) {
      case 'golpe_heroico': if (o) lanzarFX('corte_h', o.x, o.y - o.alto / 2, 1.8, m.f < 0, false, '#ff9933'); sfx('corte2', .45); break;
      case 'ejecutar': if (o) { lanzarFX('corte_giro', o.x, o.y - o.alto / 2, 2.4, false, false, '#ff3344'); flotante(o.x, o.y - o.alto - 24, '¡EJECUTAR!', '#ff3344', 10); } sfx('explosion', .45); if (mio) sacudir = 8; break;
      case 'carga': if (o) lanzarFX('corte_h', o.x, o.y - o.alto / 2, 1.4, m.f < 0, false, '#c79c6e'); break;
      case 'provocar': if (o) { flotante(o.x, o.y - o.alto - 24, '¡PROVOCADO!', '#ff3344', 9); for (let k = 0; k < 16; k++) particula(o.x, o.y - o.alto, '#ff3344', 3); } flotante(quien.x, quien.y - 90, '¡AQUÍ!', '#c79c6e', 10); sfx('golpe', .4); break;
      case 'torbellino': lanzarFX('corte_giro', quien.x, quien.y - 34, 3, false, mio, col); lanzarFX('corte_giro', quien.x, quien.y - 34, 2.2, true, mio, col); onda(quien.x, quien.y, (habPorId('torbellino') || {}).radio || 150, col || '#e2e8f0', 22, true); sfx('corte2', .4); if (mio) sacudir = Math.max(sacudir, 5); break;
      case 'grito': for (let k = 0; k < 36; k++) particula(quien.x + Math.cos(k / 36 * 6.28) * 30, quien.y - 40 + Math.sin(k / 36 * 6.28) * 30, '#ff6633', 4); flotante(quien.x, quien.y - 95, '¡POR EL DUENDE!', '#ff9933', 10); sfx('explosion', .35); break;
      case 'muro': for (let k = 0; k < 20; k++) particula(quien.x, quien.y - 30, '#cbd5e1', 3); sfx('golpe', .4); break;
      case 'bola_fuego': if (o) proyectiles.push({ x0: quien.x + m.f * 16, y0: quien.y - 40, o, ini: performance.now(), dur: 260, color: '#ff7a1a', r: 8, fuego: 1 }); sfx('explosion', .3); break;
      case 'misiles': if (o) for (let k = 0; k < 3; k++) proyectiles.push({ x0: quien.x + m.f * 14, y0: quien.y - 40 - k * 8, o, ini: performance.now() + k * 110, dur: 200, color: '#c084fc', r: 5 }); sfx('corte2', .35); break;
      case 'nova': for (let k = 0; k < 48; k++) particula(quien.x + Math.cos(k / 48 * 6.28) * 22, quien.y - 20, '#9be7ff', 6); onda(quien.x, quien.y, (habPorId('nova') || {}).radio || 160, '#9be7ff', 30); sfx('explosion', .35); if (mio) sacudir = 5; break;
      case 'polimorfia': if (o) for (let k = 0; k < 24; k++) particula(o.x, o.y - o.alto / 2, '#ff9cf5', 4); sfx('boton', .5); break;
      case 'evocacion': for (let k = 0; k < 30; k++) particula(quien.x, quien.y - 30, '#60a5fa', 4); break;
      case 'bloque': for (let k = 0; k < 30; k++) particula(quien.x, quien.y - 30, '#9be7ff', 4); sfx('golpe', .4); break;
      case 'meteoros':
        for (let k = 0; k < (ligero ? 5 : 9); k++) meteoros.push({ x: quien.x + (k / ((ligero ? 5 : 9) - 1) - .5) * 2 * ((habPorId('meteoros') || {}).radio || 430) * .9 + (Math.random() - .5) * 40, y: SUELO, ini: performance.now() + k * 90 + Math.random() * 60, dur: 420, mio });
        onda(quien.x, quien.y, (habPorId('meteoros') || {}).radio || 430, '#ff8a1a', 40);
        sfx('explosion', .5); if (mio) sacudir = 12; break;
      case 'castigo': if (o) { for (let k = 0; k < 22; k++) particula(o.x + (Math.random() - .5) * 20, o.y - o.alto - 30 + k * 4, '#ffe9a8', 2); lanzarFX('rayo', o.x, o.y - o.alto / 2, .8, false, false, '#ffe9a8'); } sfx('explosion', .25); break;
      case 'sanar': case 'renovar': case 'escudo_poder': case 'supresion': {
        const q = aliado || quien;
        const c = m.id === 'escudo_poder' ? '#ffe9a8' : m.id === 'supresion' ? '#e0e7ff' : '#4ade80';
        for (let k = 0; k < 18; k++) particula(q.x + (Math.random() - .5) * 30, q.y - Math.random() * 50, c, 2.5);
        sfx('moneda', .25); break;
      }
      case 'rezo': for (let k = 0; k < 50; k++) particula(quien.x + (Math.random() - .5) * 300, quien.y - Math.random() * 60, '#4ade80', 2.5); sfx('moneda', .35); break;
      case 'dolor': if (o) for (let k = 0; k < 18; k++) particula(o.x, o.y - o.alto / 2, '#7c3aed', 3); break;
      case 'resurreccion': break;
      case 'siniestro': if (o) lanzarFX('corte_h', o.x, o.y - o.alto / 2, 1.2, m.f < 0, false, '#fff569'); sfx('corte', .4); break;
      case 'eviscerar': if (o) { lanzarFX('corte_giro', o.x, o.y - o.alto / 2, 1.2 + (m.cp || 0) * .25, false, false, '#ff3344'); if (m.cp >= 5) flotante(o.x, o.y - o.alto - 24, '¡5 COMBOS!', '#fff569', 10); } sfx('corte2', .45); break;
      case 'patada': case 'zurrar': if (o) lanzarFX('corte_arriba', o.x, o.y - o.alto / 2, 1, false, false, m.id === 'zurrar' ? '#c79c6e' : '#fff569'); sfx('golpe', .4); break;
      case 'contrahechizo': if (o) { for (let k = 0; k < 20; k++) particula(o.x, o.y - o.alto / 2, '#69ccf0', 4); flotante(o.x, o.y - o.alto - 30, '¡CONTRAHECHIZO!', '#69ccf0', 9); } sfx('boton', .5); break;
      case 'silencio': if (o) { for (let k = 0; k < 20; k++) particula(o.x, o.y - o.alto / 2, '#7c3aed', 4); flotante(o.x, o.y - o.alto - 30, '¡SILENCIO!', '#c084fc', 9); } sfx('boton', .5); break;
      case 'abanico': for (let k = 0; k < 24; k++) particula(quien.x, quien.y - 30, '#e5e7eb', 6); lanzarFX('corte_giro', quien.x, quien.y - 34, 2.4, false, mio, '#e5e7eb'); onda(quien.x, quien.y, (habPorId('abanico') || {}).radio || 150, '#fff569', 20); sfx('corte', .45); break;
      case 'estallido': {   // v465
        const r = (habPorId('estallido') || {}).radio || 150;
        onda(quien.x, quien.y, r, '#ffe27a', 26); onda(quien.x, quien.y, r * .6, '#ffffff', 18);
        for (let k = 0; k < (ligero ? 12 : 32); k++) { const a = k / 32 * 6.28; particula(quien.x + Math.cos(a) * 18, quien.y - 30 + Math.sin(a) * 18, k % 3 ? '#ffe27a' : '#ffffff', 5); }
        lanzarFX('rayo', quien.x, quien.y - 60, 1.4, false, mio, '#ffe9a8');
        sfx('explosion', .35); if (mio) sacudir = Math.max(sacudir, 4); break;
      }
      case 'evasion': case 'sigilo': case 'desvanecer': for (let k = 0; k < 20; k++) particula(quien.x, quien.y - 30, '#64748b', 3); sfx('salto', .3); break;
      // v490: los segundos golpes de área
      case 'terremoto': {
        const r = (habPorId('terremoto') || {}).radio || 170;
        onda(quien.x, quien.y, r, '#c79c6e', 30, true); onda(quien.x, quien.y, r * .55, '#fde68a', 18);
        for (let k = 0; k < (ligero ? 14 : 34); k++) particula(quien.x + (Math.random() - .5) * r * 2, quien.y - 4, k % 2 ? '#8b6b4a' : '#c79c6e', 5);
        flotante(quien.x, quien.y - 95, '¡PISOTÓN!', '#fde68a', 9);
        sfx('explosion', .45); if (mio) sacudir = Math.max(sacudir, 9); break;
      }
      case 'llamarada': {
        const r = (habPorId('llamarada') || {}).radio || 170;
        onda(quien.x, quien.y, r, '#ff7a1a', 28, true); onda(quien.x, quien.y, r * .7, '#ffd166', 20);
        for (let k = 0; k < (ligero ? 16 : 40); k++) { const a = k / 40 * 6.28; particula(quien.x + Math.cos(a) * 26, quien.y - 24 + Math.sin(a) * 14, k % 3 ? '#ff7a1a' : '#ffd166', 6); }
        sfx('explosion', .4); if (mio) sacudir = Math.max(sacudir, 5); break;
      }
      case 'nube_veneno': {
        const r = (habPorId('nube_veneno') || {}).radio || 160;
        onda(quien.x, quien.y, r, '#84cc16', 24, true);
        for (let k = 0; k < (ligero ? 14 : 36); k++) particula(quien.x + (Math.random() - .5) * r * 1.6, quien.y - 10 - Math.random() * 50, k % 2 ? '#65a30d' : '#bef264', 6);
        sfx('salto', .35); break;
      }
    }
  }
  // Los proyectiles marcan su daño al llegar; lo demas, en el acto.
  const viaja = m.id === 'bola_fuego' || m.id === 'misiles';
  if (viaja) setTimeout(() => ataqueRemoto({ p: m.p, s: -1, f: m.f, h: m.h }), 240);
  else ataqueRemoto({ p: m.p, s: -1, f: m.f, h: m.h });
}

// Error corto en rojo arriba al centro (como "No tienes suficiente maná").
function errorRojo(txt) {
  // Con una ventana abierta, #errores (dentro de #app) queda debajo: va como aviso rojo en la capa de encima.
  if (document.querySelector('.modal.on, #dq-regalo.on, #dq-avtg.on')) {
    // El mismo error repetido (tocar varias veces) no apila avisos.
    if (errorRojo.u === txt && performance.now() - (errorRojo.ut || 0) < 1500) return;
    errorRojo.u = txt; errorRojo.ut = performance.now();
    aviso(txt, 'error', Math.min(6000, Math.max(2500, String(txt).length * 55)));
    try { tono('error'); } catch (e) {}
    return;
  }
  const c = $('errores');
  for (const d of c.children) if (d.textContent === txt && performance.now() - (d._t || 0) < 1500) return;
  const d = document.createElement('div');
  d.textContent = txt; d._t = performance.now();
  // Los largos duran mas (hasta 6 s) para que se lean enteros; la animacion va al mismo ritmo.
  const dur = Math.min(6000, Math.max(1600, String(txt).length * 55));
  d.style.animationDuration = dur + 'ms';
  c.appendChild(d);
  tono('error');
  setTimeout(() => d.remove(), dur);
  while (c.children.length > 2) c.firstChild.remove();
}

// ── GRUPO, CHAT POR CANALES Y LISTA DE JUGADORES ──
let grupo = null;               // { id, lider (uid), m: [{ uid, on, id, n, lv, cl, hp, mx, rec, rmx, mapa, muerto }] }
let ultimoSusurro = '';
const COLOR_CANAL = { general: '#e9d5ff', decir: '#ffffff', grupo: '#7dd3fc', hermandad: '#4ade80', susurro: '#f9a8d4' };
const ETIQUETA_CANAL = { general: '', decir: '', grupo: '[Grupo] ', hermandad: '[Hermandad] ', susurro: '' };

function miUid() { return yo ? yo.pid : null; }
function soyLider() { return !!(grupo && grupo.lider === miUid()); }

// Lo que se escribe en el chat: /d decir (tu mapa), /g grupo, /h hermandad,
// /s Nombre susurro, /r responder al ultimo susurro. Sin barra: general.
function enviarChat(v) {
  const m = /^\/(\w+)\s*(.*)$/s.exec(v);
  if (!m) { mandar({ t: 'chat', canal: 'general', m: v }); return; }
  const cmd = m[1].toLowerCase(), resto = m[2].trim();
  if (Object.hasOwn(GESTOS, cmd)) return mandar({ t: 'gesto', id: cmd });
  if (['d', 'decir'].includes(cmd)) return resto && mandar({ t: 'chat', canal: 'decir', m: resto });
  if (['g', 'grupo', 'p'].includes(cmd)) return resto && mandar({ t: 'chat', canal: 'grupo', m: resto });
  if (['h', 'hermandad'].includes(cmd)) return resto && mandar({ t: 'chat', canal: 'hermandad', m: resto });
  if (['s', 'susurrar', 'w'].includes(cmd)) {
    const sp = resto.indexOf(' ');
    if (sp < 1) { errorRojo('Escribe: /s Nombre mensaje'); return; }
    return mandar({ t: 'chat', canal: 'susurro', a: resto.slice(0, sp), m: resto.slice(sp + 1) });
  }
  if (cmd === 'r') { if (!ultimoSusurro) { errorRojo('Nadie te ha susurrado todavía.'); return; } return resto && mandar({ t: 'chat', canal: 'susurro', a: ultimoSusurro, m: resto }); }
  if (cmd === 'invitar' || cmd === 'inv') { const q = [...otros.values()].find(x => x.n.toLowerCase() === resto.toLowerCase()); if (q) mandar({ t: 'invitar', p: q.id }); else errorRojo('Ese jugador no está en tu mapa. Invítalo desde Social → En línea.'); return; }
  if (cmd === 'salir') { mandar({ t: 'salirGrupo' }); return; }
  if (cmd === 'arma' || cmd === 'taller') return TA().abrir();   // v486: Taller del Herrero
  if (cmd === 'casa') return mandar(resto ? { t: 'casa', a: 'visitar', n: resto.split(/\s+/)[0] } : { t: 'casa', a: 'ir' });   // v485: /casa o /casa Nombre
  if (cmd === 'ignorar') { if (!resto) { errorRojo('Escribe: /ignorar Nombre'); return; } return mandar({ t: 'ignorar', n: resto.split(/\s+/)[0] }); }
  if (cmd === 'reportar') { const sp = resto.indexOf(' '); if (!resto) { errorRojo('Escribe: /reportar Nombre motivo'); return; } return mandar({ t: 'reportar', n: sp > 0 ? resto.slice(0, sp) : resto, motivo: sp > 0 ? resto.slice(sp + 1) : '' }); }
  errorRojo('Comandos: /d decir · /g grupo · /h hermandad · /s Nombre susurro · /r responder · /ignorar Nombre · /reportar Nombre motivo · /casa (tu casa) · /casa Nombre (visitar) · /arma (tu arma propia) · gestos: ' + Object.keys(GESTOS).map(k => '/' + k).join(' '));
}
function mensajeChat(m) {
  const canal = m.canal || 'general';
  if (m.sis) { lineaChat(null, sinEmoji(m.m), canal); return; }
  let quien = m.n;
  if (canal === 'susurro') {
    if (m.de) { quien = m.de + ' te susurra'; ultimoSusurro = m.de; sfx('boton', .4); }
    else quien = 'Susurras a ' + m.a;
  } else if (canal === 'general' && m.mapa && m.mapa !== mapaId && MAPAS[m.mapa]) quien = m.n + ' (' + MAPAS[m.mapa].nombre + ')';
  lineaChat(ETIQUETA_CANAL[canal] + (m.gm === 2 ? '👑 [DUEÑO] ' : m.gm ? '🛡 [MOD] ' : '') + quien, m.m, canal, m.gm ? '#ffd84a' : CLASES[m.cl] ? CLASES[m.cl].color : null);
  if (canal !== 'susurro' && (!m.mapa || m.mapa === mapaId)) burbujas.set(m.p, { txt: m.m, hasta: performance.now() + 5000 });
}

// Invitacion a un grupo: aviso arriba con Aceptar / Rechazar (se puede
// seguir jugando mientras tanto).
function mostrarInvitacion(m) {
  const cl = CLASES[m.cl];
  $('invitacion').dataset.tipo = m.lfg ? 'lfg' : m.duelo ? 'duelo' : m.herm ? 'herm' : 'grupo';
  $('invitacion').dataset.pid = m.pid || '';
  $('inv-si').textContent = m.lfg ? 'Unirme' : 'Aceptar';
  $('inv-no').textContent = m.lfg ? 'Ahora no' : 'Rechazar';
  $('inv-txt').innerHTML = m.lfg
    ? `📢 <b style="color:${cl ? cl.color : 'var(--txt)'}">${esc(m.n)}</b> (Nv ${m.nv}${cl ? ' ' + esc(cl.nombre) : ''}) busca grupo para <b style="color:var(--ok)">${esc((MAZMORRAS[m.id] || {}).nombre || 'una mazmorra')}</b> (${m.m}/${m.mx || 5})`
    : m.duelo
    ? `⚔️ <b style="color:${cl ? cl.color : 'var(--txt)'}">${esc(m.de)}</b> (Nv ${m.nv}${cl ? ' ' + esc(cl.nombre) : ''}) te reta a un <b style="color:var(--err)">duelo</b><br><small>Amistoso: nadie muere ni pierde objetos ni oro · sin pociones · nivel igualado</small>`
    : m.herm
    ? `<b>${esc(m.de)}</b> te invita a la hermandad <b style="color:var(--ok)">&lt;${esc(m.nombre)}&gt;</b>`
    : `<b style="color:${cl ? cl.color : 'var(--txt)'}">${esc(m.de)}</b> (Nv ${m.nv}${cl ? ' ' + esc(cl.nombre) : ''}) te invita a su grupo`;
  if ($('invitacion').parentElement !== document.body) document.body.appendChild($('invitacion'));   // encima de las ventanas (ver body>#invitacion)
  ponCss($('invitacion'), 'display', 'block');
  sfx('moneda', .4);
  clearTimeout(mostrarInvitacion.t);
  mostrarInvitacion.t = setTimeout(() => ponCss($('invitacion'), 'display', 'none'), m.ms || 60000);
}
const respInv = si => {
  const tipo = $('invitacion').dataset.tipo;
  if (tipo === 'lfg') { if (si) mandar({ t: 'lfgUnir', pid: $('invitacion').dataset.pid }); }
  else mandar({ t: { herm: 'hermResp', duelo: 'retoResp' }[tipo] || 'grupoResp', si });
  ponCss($('invitacion'), 'display', 'none'); if (si) sfx('boton', .3);
};
$('inv-si').onclick = () => respInv(true);
$('inv-no').onclick = () => respInv(false);

// Marcos del grupo (a la izquierda): vida y recurso de cada compañero.
function pintarGrupo() {
  const cont = $('grupo');
  const lista = grupo ? grupo.m.filter(x => x.id !== miId) : [];
  const clave = lista.map(x => x.uid + (x.on ? 1 : 0) + (x.cl || '')).join('|') + (grupo ? grupo.lider : '');
  if (cont._clave !== clave) {
    cont._clave = clave;
    cont.innerHTML = lista.map(x => {
      const cl = CLASES[x.cl];
      return `<div class="gm" data-uid="${esc(x.uid)}"><div class="nm"><span style="color:${cl ? cl.color : 'var(--txt2)'}">${grupo.lider === x.uid ? '👑 ' : ''}${esc(x.n || '?')}</span><small></small></div>
        <div class="barra hp"><i></i><span></span></div><div class="barra rc"><i style="background:${cl ? RECURSOS[cl.recurso].color : 'var(--borde)'}"></i></div></div>`;
    }).join('');
    cont.querySelectorAll('.gm').forEach(d => d.onclick = () => {
      const x = grupo && grupo.m.find(y => y.uid === d.dataset.uid);
      if (x && x.on && otros.has(x.id)) { objetivo = { k: 'p', id: x.id }; sfx('boton', .2); }
      else if (x && x.on) errorRojo((x.n || 'Tu compañero') + ' está en otro mapa.');
    });
  }
  ponCss(cont, 'display', lista.length ? 'block' : 'none');
  ponClase(cont, 'compacto', lista.length > 4);
  lista.forEach((x, i) => {
    const d = cont.children[i];
    if (!d) return;
    // En el mismo mapa la foto del servidor es mas fresca que el aviso del grupo.
    const q = x.on ? otros.get(x.id) : null;
    const hp = q ? q.hp : x.hp, mx = q ? q.mx : x.mx, rec = q ? q.rec : x.rec, rmx = q ? q.rmx : x.rmx, muerto = q ? q.muerto : x.muerto;
    const sub = !x.on ? 'Desconectado' : muerto ? 'Caído' : (!q && x.mapa && MAPAS[x.mapa] ? MAPAS[x.mapa].nombre : 'Nv ' + x.lv);
    ponTxt(d.querySelector('small'), sub);
    ponClase(d, 'lejos', !q);
    ponClase(d, 'caido', !x.on || !!muerto);
    pintarBarra(d.querySelector('.hp'), x.on && !muerto && mx ? hp / mx : 0, x.on && mx ? Math.max(0, Math.ceil(hp)) + '/' + mx : '');
    ponClase(d.querySelector('.hp'), 'bajo', mx && hp / mx < .3);
    pintarBarra(d.querySelector('.rc'), x.on && rmx ? rec / rmx : 0);
    ponClase(d, 'sel', !!(objetivo && objetivo.k === 'p' && objetivo.id === x.id));
  });
}

// Botones del marco del objetivo cuando es otro jugador.
function pintarAccionesObjetivo() {
  const q = jugObjetivo();
  const ver = !!(q && !q.muerto);
  ponCss($('o-acc'), 'display', ver ? 'flex' : 'none');
  if (!ver) return;
  const enMiGrupo = grupo && grupo.m.some(x => x.id === q.id);
  ponCss($('o-invitar'), 'display', !enMiGrupo && (!grupo || soyLider()) ? 'block' : 'none');
  const r = miRangoHerm();
  ponCss($('o-herm'), 'display', (r === 'lider' || r === 'oficial') && !q.hn ? 'block' : 'none');
  { const q = jugObjetivo(); const ya = q && contactos.some(x => x.on && x.id === q.id); ponTxt($('o-amigo'), ya ? 'Amigo ✓' : 'Amigo'); $('o-amigo').title = ya ? 'Quitar de tus amigos' : 'Añadir a tu lista de amigos'; }
  ponCss($('o-duelo'), 'display', !duelo && !instancia && !MAPAS[mapaId].instancia ? 'block' : 'none');
  ponCss($('o-trato'), 'display', !duelo && !instancia && !esFaccEnemiga(q) ? 'block' : 'none');
}
$('o-insp').onclick = () => { const q = jugObjetivo(); if (q) { mandar({ t: 'inspeccionar', p: q.id }); sfx('boton', .3); } };
$('o-amigo').onclick = () => {
  const q = jugObjetivo();
  if (!q) return;
  const ya = contactos.find(x => x.on && x.id === q.id);
  mandar(ya ? { t: 'contactoQuitar', uid: ya.uid } : { t: 'contactoAdd', p: q.id });
  if (ya) aviso('Quitaste a ' + q.n + ' de tus amigos.');
  sfx('boton', .3);
};
$('o-duelo').onclick = () => { const q = jugObjetivo(); if (q) { mandar({ t: 'retar', p: q.id }); sfx('boton', .3); } };

$('o-trato').onclick = () => { const q = jugObjetivo(); if (q) { mandar({ t: 'trato', a: 'pedir', p: q.id }); sfx('boton', .3); } };

// ── TRATOS, BLOQUES DE LA SUERTE, FACCIÓN E INFUSIÓN ── (js/comercio-ui.js)
const COM = crearComercio({ cuerpo: $('com-cuerpo'), yo: () => yo, mandar, abrir: () => abrir('m-com'), cerrar: cerrarModales, abierta: () => $('m-com').classList.contains('on'),
  sfx: (k, v) => { if (TONOS[k]) tono(k); else if (k === 'pocion') tono('cura'); else sfx(k, v); }, aviso: (t, ok, ms) => aviso(t, ok ? 'ok' : '', ms), teclaInf: 'V', lugarInf: { left: '14px', top: '46%' } });
$('b-com').onclick = () => COM.ver();

// ── FIESTAS DEL PERÚ ── qué hay lo manda el servidor (functions/mmo/calendario.js)
let fiestaA = ambienteDe([]), fiestaNoche = false;
// Lo de ambiente espera a entregar la mision 2 (v557).
function trasMision2(fn) { setTimeout(() => { if (yo && yo.clase && !antesMis2()) fn(); else trasMision2(fn); }, 2500); }
function recibirFiesta(m) {
  const antes = fiestaA.pri && fiestaA.pri.id;
  fiestaA = ambienteDe(m.ids); fiestaNoche = !!m.noche;
  const f = fiestaA.pri;
  if (f && f.id !== antes) trasMision2(() => aviso(f.emoji + ' ' + f.nombre + (fiestaA.tema ? ': busca enemigos de fiesta en las zonas, sueltan un título de recuerdo.' : ''), 'ok', 5000));
}
const paramFiesta = mp => ({ g, camX, VW, SUELO, ancho: mp.ancho, t: performance.now(), noche: fiestaNoche, ligero, pueblo: mapaId === 'pueblo' });
const hayFiesta = mp => fiestaA.lista.length && !instancia && !mp.instancia && !mp.coliseo && !mp.torre;

// ── MECÁNICAS DE LOS ENEMIGOS NUEVOS ── avisos visuales (functions/mmo/mecanicas.js)
const bombas = [];
// v491: especiales avisados de los monstruos comunes (como en ORIGINS): embestida, tajo en abanico y cántico.
const esp2 = new Map();   // id -> { k, ini, fin, f, px }
function recibirEsp2(m) {
  const o = mons.get(m.id); if (!o) return;
  const ahora = performance.now();
  esp2.set(m.id, { k: m.k, ini: ahora, fin: ahora + (m.ms || 900), f: m.f || 1, px: m.px || 140 });
  const T = { emb: ['¡Embestida!', '#ff6b5b'], barr: ['¡Tajo!', '#ff6b5b'], cura: ['¡Cántico!', '#4ade80'] }[m.k];
  if (T) flotante(o.x, o.y - (o.alto || 40) - 18, T[0], T[1], 10);
  if (Math.abs(o.x - P.x) < 500) sfx('boton', .25);
}
function finEsp2(m) {
  const e = esp2.get(m.id); esp2.delete(m.id);
  const o = mons.get(m.id); if (!o || !e) return;
  const al = o.alto || 40;
  if (m.no) { flotante(o.x, o.y - al - 18, '¡Cortado!', '#e5e7eb', 10); return; }
  if (e.k === 'barr') { lanzarFX('corte_giro', o.x + e.f * 50, o.y - al / 2, 1.6, e.f < 0, false, '#ff6b5b'); sfx('corte2', .35); }
  else if (e.k === 'emb') { for (let i = 0; i < (ligero ? 6 : 14); i++) particula(o.x, o.y - 10, '#c79c6e', 4); sfx('golpe', .35); }
  else for (let i = 0; i < (ligero ? 6 : 16); i++) particula(o.x, o.y - al / 2, '#4ade80', 3);
}
function dibujarEsp2() {
  const ahora = performance.now();
  for (const [id, e] of esp2) {
    const o = mons.get(id);
    if (!o || ahora > e.fin + 800) { esp2.delete(id); continue; }
    if (ahora > e.fin) continue;
    const q = Math.min(1, (ahora - e.ini) / (e.fin - e.ini)), x = o.x - camX, y = o.y, al = o.alto || 40;
    g.save();
    if (e.k === 'emb') {
      const w = e.px * e.f;
      g.globalAlpha = .18 + .2 * q; g.fillStyle = '#ff3b30'; g.fillRect(Math.min(x, x + w), y - 44, Math.abs(w), 42);
      g.globalAlpha = .9; g.fillStyle = '#ffd84a'; g.fillRect(Math.min(x, x + w * q), y - 4, Math.abs(w * q), 4);
      g.globalAlpha = .75; g.fillStyle = '#ff3b30'; g.beginPath(); g.moveTo(x + w, y - 23); g.lineTo(x + w - e.f * 18, y - 42); g.lineTo(x + w - e.f * 18, y - 4); g.closePath(); g.fill();
    } else if (e.k === 'barr') {
      const a0 = e.f > 0 ? -Math.PI / 2 : Math.PI, a1 = e.f > 0 ? 0 : Math.PI * 1.5, h = al + 34;
      g.globalAlpha = .16 + .2 * q; g.fillStyle = '#ff3b30';
      g.beginPath(); g.moveTo(x, y); g.ellipse(x, y, e.px, h, 0, a0, a1); g.closePath(); g.fill();
      g.globalAlpha = .9; g.strokeStyle = '#ffd84a'; g.lineWidth = 2;
      g.beginPath(); g.ellipse(x, y, e.px * q, h * q, 0, a0, a1); g.stroke();
    } else {
      g.globalAlpha = .14 + .12 * q; g.fillStyle = '#4ade80';
      g.beginPath(); g.ellipse(x, y, e.px, 14, 0, 0, 7); g.fill();
      g.globalAlpha = .9; g.strokeStyle = '#bbf7d0'; g.lineWidth = 2;
      g.beginPath(); g.ellipse(x, y, e.px * q, 14 * q + 2, 0, 0, 7); g.stroke();
      if (!ligero && Math.random() < .5) particula(o.x + (Math.random() - .5) * 30, o.y - al, '#4ade80', 1.5);
    }
    g.restore();
  }
}
function recibirMec(m) {
  const o = mons.get(m.id), ahora = performance.now();
  if (m.k === 'bomba') { bombas.push({ x: m.x, r: m.r || 95, ini: ahora, fin: ahora + (m.ms || 1000) }); sfx('boton', .3); return; }
  if (m.k === 'orbita') { const q = m.p === miId ? P : otros.get(m.p); if (q) { flotante(q.x, q.y - 80, '¡Bloqueado!', '#60a5fa', 10); for (let i = 0; i < 10; i++) particula(q.x, q.y - 35, '#60a5fa', 3); } return; }
  if (!o) return;
  const T = { escudo: ['¡Escudo!', '#93c5fd'], furia: ['¡Furia!', '#ff4d4d'], invoca: ['¡Refuerzos!', '#c084fc'], parpadeo: ['¡Detrás de ti!', '#c084fc'], cura: ['', '#4ade80'] }[m.k];
  if (!T) return;
  if (m.k === 'parpadeo') for (let i = 0; i < 12; i++) particula(m.x, o.y - 30, T[1], 3);
  const b = m.k === 'cura' ? mons.get(m.a) || o : o;
  if (T[0]) flotante(b.x, b.y - b.alto - 14, T[0], T[1], 11); else flotante(b.x, b.y - b.alto - 10, '+vida', T[1], 10);
  for (let i = 0; i < 10; i++) particula(b.x, b.y - b.alto / 2, T[1], 2.6);
}
function dibujarBombas() {
  const ahora = performance.now();
  for (let i = bombas.length - 1; i >= 0; i--) {
    const b = bombas[i], q = (ahora - b.ini) / (b.fin - b.ini), x = b.x - camX;
    if (q >= 1) { bombas.splice(i, 1); for (let k = 0; k < (ligero ? 10 : 26); k++) particula(b.x + (Math.random() - .5) * b.r, SUELO - 14, k % 2 ? '#ff9a3c' : '#ff4d4d', 4); sfx('explosion', .35); sacudir = Math.max(sacudir, 6); continue; }
    g.save(); g.globalAlpha = .25 + .25 * Math.abs(Math.sin(q * 16)); g.fillStyle = '#ff3b30';
    g.beginPath(); g.ellipse(x, SUELO, b.r, 12, 0, 0, 7); g.fill(); g.globalAlpha = .9; g.strokeStyle = '#ffd84a'; g.lineWidth = 2;
    g.beginPath(); g.ellipse(x, SUELO, b.r * q, 12 * q, 0, 0, 7); g.stroke(); g.restore();
  }
}

// ── DUELOS ──
// El rival, si el duelo ya empezo (tras la cuenta atras).
function rivalDuelo() {
  if (!duelo || performance.now() < duelo.ini) return null;
  return otros.get(duelo.con) || null;
}
// Jugador de la otra facción en zona abierta (el servidor lo comprueba todo otra vez: enemigoFaccion).
function esFaccEnemiga(q) {
  if (!q || !yo || !yo.faccion || !q.fc || q.fc === yo.faccion || duelo || instancia || q.muerto) return false;
  const mp = MAPAS[mapaId];
  return !!(mp && mp.zona && !mp.instancia && !mp.coliseo && !mp.torre) && !(grupo && grupo.m.some(x => x.id === q.id));
}
const esRival = q => !!q && (q === rivalDuelo() || esFaccEnemiga(q));
const auraMia = k => { const a = aurasP.get(miId); return !!(a && a[k] > performance.now()); };
// Los jugadores no tienen "alto" como los monstruos: para los efectos.
const blancoJug = q => q && { get x() { return q.x; }, get y() { return q.y; }, alto: 60, h: 60, w: 30 };
function empiezaDuelo(m) {
  const otro = m.a === miId ? m.b : m.b === miId ? m.a : 0;
  if (!otro) return;
  const ahora = performance.now();
  duelo = { con: otro, ini: ahora + m.en, fin: ahora + m.en + m.ms };
  objetivo = { k: 'p', id: otro };
  ponCss($('invitacion'), 'display', 'none');
  const n = (otros.get(otro) || {}).n || 'tu rival';
  aviso(`⚔️ Duelo contra ${n}: 90 s, gana quien deje al otro a 1 de vida.`, 'jefe');
  for (let i = 0; i < 3; i++) setTimeout(() => { if (duelo) { flotante(P.x, P.y - 110, String(3 - i), '#ffe600', 18); sfx('boton', .4); } }, i * 1000);
  setTimeout(() => { if (duelo) { flotante(P.x, P.y - 110, '¡A LUCHAR!', '#ff3344', 16); sfx('explosion', .3); } }, m.en);
}
// Marcador del duelo arriba: tiempo que queda y la vida de los dos.
function dibujarDuelo() {
  if (!duelo) return;
  const ahora = performance.now();
  const r = otros.get(duelo.con);
  const pct = q => q && q.mx ? Math.max(0, Math.round(q.hp / q.mx * 100)) : 0;
  const txt = ahora < duelo.ini ? '⚔️ El duelo empieza en ' + Math.ceil((duelo.ini - ahora) / 1000)
    : '⚔️ ' + Math.max(0, Math.ceil((duelo.fin - ahora) / 1000)) + ' s · Tú ' + Math.round(P.hp / (P.maxHp || 1) * 100) + '% · ' + ((r && r.n) || 'Rival') + ' ' + pct(r) + '%';
  etiqueta(VW / 2, 74, txt, '#ffd34d', 8, true);
}
function finDuelo(m) {
  if (m.a !== miId && m.b !== miId) return;
  duelo = null;
  aviso(m.m, m.g === miId ? 'ok' : '');
  vibrar(m.g === miId ? 'success' : 'warning');
  if (m.g === miId) { sfx('moneda', .5); for (let i = 0; i < 24; i++) particula(P.x, P.y - 40, '#ffe600', 4); setTimeout(() => ofrecerPresumir('⚔️ ¡Gané un duelo en Duende Quest! ¿Te atreves conmigo?', 'duelo'), 1200); }
}
$('o-invitar').onclick = () => { const q = jugObjetivo(); if (q) { mandar({ t: 'invitar', p: q.id }); sfx('boton', .3); } };
$('o-susurrar').onclick = () => { const q = jugObjetivo(); if (!q) return; abrirChat(); $('chat-in').value = '/s ' + q.n + ' '; };

// ── VENTANA SOCIAL (👥, tecla O) ──
let tabSocial = 'grupo', quienLista = [];
document.querySelectorAll('[data-stab]').forEach(b => b.onclick = () => { tabSocial = b.dataset.stab; document.querySelectorAll('[data-stab]').forEach(x => x.classList.toggle('on', x === b)); if (tabSocial === 'online') { mandar({ t: 'quien' }); mandar({ t: 'contactos' }); } pintarSocial(); });
function abrirSocial(tab) {
  if (!yo) return;
  if (tab) { tabSocial = tab; document.querySelectorAll('[data-stab]').forEach(x => x.classList.toggle('on', x.dataset.stab === tab)); }
  abrir('m-social');
  if (tabSocial === 'online') { mandar({ t: 'quien' }); mandar({ t: 'contactos' }); }
  if (tabSocial === 'hermandad') mandar({ t: 'herm' });
  pintarSocial();
}
// Probador de skins (solo se ve en tu pantalla, 10 s).
let probando = null;
// Lo que cambiaria en tus estadisticas con otra skin.
function difSkin(id) {
  if (!yo || !yo.clase) return '';
  const a = statsJugador(yo.nivel, yo.skin, yo.eq, yo.clase, yo.espec, yo.tal, yo.runas, yo.arma);
  const b = statsJugador(yo.nivel, id, yo.eq, yo.clase, yo.espec, yo.tal, yo.runas, yo.arma);
  const l = [];
  const v = (x, y, t) => `<span style="font-weight:700;color:${y > x ? 'var(--ok)' : 'var(--err)'}">${t}</span>`;
  if (b.atk !== a.atk) l.push(`Ataque ${a.atk} → ${v(a.atk, b.atk, b.atk)}`);
  if (b.maxHp !== a.maxHp) l.push(`Vida ${a.maxHp} → ${v(a.maxHp, b.maxHp, b.maxHp)}`);
  if (b.def !== a.def) l.push(`Defensa ${a.def} → ${v(a.def, b.def, b.def)}`);
  if (Math.abs(b.crit - a.crit) > 0.001) l.push(`Crítico ${Math.round(a.crit * 100)}% → ${v(a.crit, b.crit, Math.round(b.crit * 100) + '%')}`);
  return l.length ? '<br><span style="font-size:12px">' + l.map(x => '<span style="white-space:nowrap">' + x + '</span>').join(' · ') + '</span>' : '';
}
const gestos = new Map();   // id de jugador -> { id del gesto, t }
let contactos = [];   // tu lista de amigos [{ uid, n, on, id, lv, cl, mapa, g }]
function conectarListaSocial(L) {
  L.querySelectorAll('[data-inv]').forEach(b => b.onclick = () => { mandar({ t: 'invitar', p: +b.dataset.inv }); b.disabled = true; });
  L.querySelectorAll('[data-hinv]').forEach(b => b.onclick = () => { mandar({ t: 'hermInvitar', p: +b.dataset.hinv }); b.disabled = true; });
  L.querySelectorAll('[data-sus]').forEach(b => b.onclick = () => { cerrarModales(); abrirChat(); $('chat-in').value = '/s ' + b.dataset.sus + ' '; });
  L.querySelectorAll('[data-qamigo]').forEach(b => b.onclick = () => { mandar({ t: 'contactoQuitar', uid: b.dataset.qamigo }); });
}
function pintarSocial() {
  if (!$('m-social').classList.contains('on')) return;
  const L = $('social-lista');
  if (tabSocial === 'grupo') {
    if (!grupo) {
      L.innerHTML = '<p class="centro" style="margin:10px 0">No estás en un grupo.</p><p class="centro" style="font-size:12px;color:var(--txt2)">Elige a otro jugador y pulsa «Grupo» en su marco, o búscalo en la pestaña «En línea». En grupo comparten la experiencia y las misiones de cada presa (con un 10% extra por miembro) y pueden entrar juntos a las mazmorras.</p>';
      return;
    }
    const tope = grupo.banda ? BANDA_MAX : 5;
    let h = `<p style="font:600 13px var(--sans);color:var(--txt);margin:2px 0 6px">${grupo.banda ? '⚔️ Banda' : '👥 Grupo'} (${grupo.m.length}/${tope})</p>`;
    if (soyLider() && !grupo.banda) h += `<button class="btn sec" id="b-banda" style="width:100%;margin-bottom:8px">⚔️ Convertir en banda (hasta ${BANDA_MAX})</button>`;
    else if (soyLider() && grupo.m.length <= 5) h += '<button class="btn sec" id="b-banda" style="width:100%;margin-bottom:8px">👥 Volver a grupo (hasta 5)</button>';
    for (const x of grupo.m) {
      const cl = CLASES[x.cl];
      const yoEs = x.id === miId && x.on;
      const acc = !soyLider() || yoEs ? '' : `<button class="btn sec" data-lider="${esc(x.uid)}">Hacer líder</button><button class="btn sec" data-echar="${esc(x.uid)}" style="color:var(--err);border-color:var(--err)">Expulsar</button>`;
      // Ir con el: solo si esta en otra zona abierta (o el pueblo) del 2D y tu no estas en una mazmorra.
      const ir = x.on && !yoEs && !x.p3 && x.k === x.mapa && x.mapa !== mapaId && !instancia && mapaId !== 'coliseo' && (tienePiedra(x.mapa) || x.mapa === 'pueblo')
        ? `<button class="btn" data-ir="${esc(x.uid)}" title="Viaje gratis a su lado (fuera de combate, uno por minuto)">Ir a su zona</button>` : '';
      h += tarjeta(`<img src="${A}items/equipo/${cl ? cl.icono : 'S_Buff06'}.png">`,
        `<span style="color:${cl ? cl.color : 'var(--txt2)'}">${grupo.lider === x.uid ? '👑 ' : ''}${esc(x.n || '?')}${yoEs ? ' (tú)' : ''}</span>`,
        x.on ? `Nv ${x.lv} ${cl ? esc(cl.nombre) : ''} · ${esc(MAPAS[x.mapa] ? MAPAS[x.mapa].nombre : '')}` : 'Desconectado', ir + acc);
    }
    h += '<button class="btn sec" id="b-salir-grupo" style="width:100%;margin-top:8px">Salir del grupo</button>';
    // El servidor manda 'grupo' cada 500 ms: si nada cambio no se rehace (un clic a medias se perdia).
    if (L._grupoH === h && L.querySelector('#b-salir-grupo')) return;
    L._grupoH = h;
    L.innerHTML = h;
    L.querySelectorAll('[data-lider]').forEach(b => b.onclick = () => mandar({ t: 'liderGrupo', uid: b.dataset.lider }));
    L.querySelectorAll('[data-echar]').forEach(b => b.onclick = () => mandar({ t: 'expulsarGrupo', uid: b.dataset.echar }));
    L.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => { mandar({ t: 'irGrupo', uid: b.dataset.ir }); cerrarModales(); sfx('boton', .3); });
    $('b-salir-grupo').onclick = () => { mandar({ t: 'salirGrupo' }); };
    const bb = $('b-banda'); if (bb) bb.onclick = () => { mandar({ t: 'banda', si: !grupo.banda }); sfx('boton', .3); };
  } else if (tabSocial === 'online') {
    // Arriba, tus amigos (conectados o no); debajo, todos los conectados.
    let h = '<p style="font:600 13px var(--sans);color:var(--txt);margin:2px 0 6px">Amigos</p>';
    // Lider u oficial: boton para invitar a la hermandad sin tenerlo delante.
    const rH = miRangoHerm(), invH = rH === 'lider' || rH === 'oficial';
    const btH = x => invH && x.id && !x.h ? `<button class="btn sec" data-hinv="${x.id}" title="Invitar a tu hermandad">🛡 Hermandad</button>` : '';
    h += contactos.length ? contactos.map(x => {
      const cl = CLASES[x.cl];
      const puede = x.on && !x.g && (!grupo || soyLider());
      return tarjeta(`<img src="${A}items/equipo/${cl ? cl.icono : 'S_Buff06'}.png" style="${x.on ? '' : 'filter:grayscale(1);opacity:.5'}">`,
        `<span style="color:${x.on ? (cl ? cl.color : 'var(--txt)') : 'var(--txt3)'}">${esc(x.n)}</span>${x.on ? ' <span style="color:var(--txt2)">Nv ' + x.lv + '</span>' : ''}`,
        x.on ? esc((cl ? cl.nombre + ' · ' : '') + x.mapa + (x.g ? ' · en grupo' : '')) : 'Desconectado',
        (puede ? `<button class="btn" data-inv="${x.id}">Invitar</button>` : '') + (x.on ? btH(x) + `<button class="btn sec" data-sus="${esc(x.n)}">Susurrar</button>` : '') + `<button class="btn sec" data-qamigo="${esc(x.uid)}" title="Quitar de amigos">✕</button>`);
    }).join('') : '<p style="font-size:12px;color:var(--txt2);margin-bottom:8px">Elige a otro jugador y pulsa «Amigo» en su marco para ver cuándo se conecta.</p>';
    h += '<p style="font:600 13px var(--sans);color:var(--txt);margin:10px 0 6px">Conectados</p>';
    if (!quienLista.length) { L.innerHTML = h + '<p class="centro">No hay nadie más conectado ahora mismo.</p>'; conectarListaSocial(L); return; }
    L.innerHTML = h + quienLista.map(x => {
      const cl = CLASES[x.cl];
      const puede = !x.g && (!grupo || soyLider());
      return tarjeta(`<img src="${A}items/equipo/${cl ? cl.icono : 'S_Buff06'}.png">`, `<span style="color:${cl ? cl.color : 'var(--txt2)'}">${esc(x.n)}</span> <span style="color:var(--txt2)">Nv ${x.lv}</span>`,
        esc((cl ? cl.nombre + ' · ' : '') + x.mapa + (x.h ? ' · <' + x.h + '>' : '') + (x.g ? ' · en grupo' : '')),
        (puede ? `<button class="btn" data-inv="${x.id}">Invitar</button>` : '') + btH(x) + `<button class="btn sec" data-sus="${esc(x.n)}">Susurrar</button>`);
    }).join('');
    conectarListaSocial(L);
  } else if (tabSocial === 'amigos') {
    // Se pide una vez (pintarSocial se llama a menudo, p. ej. con el grupo).
    if (amigosInfo) pintarAmigos(amigosInfo); else L.innerHTML = '<p class="centro">Cargando…</p>';
    if (performance.now() - amigosPedidoT > 10000) { amigosPedidoT = performance.now(); mandar({ t: 'amigos' }); }
  }
  else if (pintarHermandad) pintarHermandad(L);
}
// Invita a un amigo: enlace propio (por el bot en Telegram, directo en la web).
let amigosInfo = null, amigosPedidoT = -1e9;
function pintarAmigos(m) {
  amigosInfo = m;
  if (!$('m-social').classList.contains('on') || tabSocial !== 'amigos') return;
  const L = $('social-lista');
  if (!m.ref) { L.innerHTML = '<p class="centro">No se pudo crear tu enlace ahora. Prueba en un momento.</p>'; return; }
  const enlTg = 'https://t.me/duendequest_bot?start=mmo_' + m.ref;
  const enlWeb = location.origin + '/mmo/?ref=' + m.ref;
  const texto = 'Oe, entra con mi link a Duende Quest (gratis en Telegram): recibes oro y pociones de bienvenida, y a nivel 10 ganamos +' + oroAmigo() + ' de oro los dos 👇';
  const btWa = `<button class="btn${TG ? ' sec' : ''}" id="b-comp-wa" style="width:100%;padding:12px;margin-bottom:8px;${TG ? '' : 'background:#25d366;border-color:#25d366;color:#fff'}">Invitar por WhatsApp</button>`;
  L.innerHTML = `<div class="mis-caja" style="margin-top:0"><b>Invita a tus amigos</b>
    <p style="font-size:12px">Cuando un amigo invitado llegue a nivel ${m.nivel}: él recibe ${premioAmigo(m.nivel).oro.toLocaleString('es', { useGrouping: 'always' })} de oro y tú, ${premioAmigo(yo ? yo.nivel : 1).oro.toLocaleString('es', { useGrouping: 'always' })} (aumenta con tu nivel)${m.max ? '. Hasta ' + m.max + ' amigos' : ''}. Con 5 amigos: montura Conejo Saltarín y un título.</p>
    <p style="font-size:12px;margin-top:6px">Amigos que ya llegaron: <b style="display:inline;color:var(--ok)">${m.amigos}</b></p></div>
    ${TG ? '' : btWa}<button class="btn${TG ? '' : ' sec'}" id="b-comp-tg" style="width:100%;padding:12px;margin-bottom:8px">Compartir por Telegram</button>${TG ? btWa : ''}
    <button class="btn sec" id="b-comp-copiar" style="width:100%;margin-bottom:6px">${TG ? 'Copiar enlace' : 'Copiar mensaje y enlace'}</button>
    <p style="font-size:11px;word-break:break-all;color:var(--txt2)">${esc(TG ? enlTg : enlWeb)}</p>${htmlInvitados(m)}`;
  conectarListaSocial(L);
  $('b-comp-tg').onclick = () => {
    const u = 'https://t.me/share/url?url=' + encodeURIComponent(enlTg) + '&text=' + encodeURIComponent(texto);
    if (TG && TG.openTelegramLink) TG.openTelegramLink(u); else window.open(u, '_blank');
  };
  $('b-comp-wa').onclick = () => abrirWa(TXT_WA, enlWa(m.ref));
  $('b-comp-copiar').onclick = () => { try { navigator.clipboard.writeText(TG ? enlTg : TXT_WA.replace('ganamos oro', 'ganamos +' + oroAmigo() + ' de oro') + ' ' + enlWa(m.ref)).then(() => aviso(TG ? '📋 Enlace copiado' : '📋 Mensaje y enlace copiados: pégalos en WhatsApp', 'ok'), () => aviso('No se pudo copiar: usa el botón de WhatsApp o Telegram.')); } catch (e) {} };
}
// «Mis invitados» (amigos.js infoAmigos): quien te invito y los que llegaron con
// tu enlace, con su barra hasta Nv 10 y los botones de grupo y susurro.
function htmlInvitados(m) {
  const meta = m.nivel || 10, barra = lv => `<div style="height:5px;background:rgba(255,255,255,.12);border-radius:3px;margin-top:3px;overflow:hidden"><div style="height:100%;width:${Math.min(100, Math.round((lv || 0) / meta * 100))}%;background:var(--ok)"></div></div>`;
  let s = '';
  if (m.por) s += `<div class="mis-caja"><b>🤝 ${esc(m.por.n)} te invitó</b><p style="font-size:12px">A nivel ${meta} ganan oro los dos. En grupo con ${esc(m.por.n)} ganas +${m.bono || 25}% de XP${m.por.bono ? ' <b style="display:inline;color:var(--ok)">(activo ahora)</b>' : ''}.</p>${barra(m.lvYo)}<p style="font-size:11px;color:var(--txt2);margin-top:3px">Tú: Nv ${m.lvYo || 1} de ${meta}</p>
    ${m.por.on && m.por.id ? `<button class="btn sec" data-sus="${esc(m.por.n)}" style="margin-top:6px">Susurrar</button>` : ''}</div>`;
  const L = m.invitados || [];
  s += `<div class="mis-caja"><b>Mis invitados (${L.length})</b>`;
  s += L.length ? L.map(x => `<div style="margin-top:8px"><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><span style="flex:1;min-width:110px">${x.on ? '🟢' : '⚪'} <b style="display:inline">${esc(x.n)}</b> <small style="color:var(--txt2)">${x.lv ? 'Nv ' + x.lv : ''}${x.ok ? ' · ✅ premio cobrado' : ''}</small></span>`
      + (x.on && x.id && !x.g ? `<button class="btn" data-inv="${x.id}">Invitar a grupo</button>` : '')
      + (x.on ? `<button class="btn sec" data-sus="${esc(x.n)}">Susurrar</button>` : '')
      + `</div>${x.ok ? '' : barra(x.lv)}</div>`).join('')
    : '<p style="font-size:12px">Aún nadie entró con tu enlace. Comparte tu enlace: quien llegue recibe un kit de bienvenida (oro y pociones).</p>';
  return s + '</div>';
}
// WhatsApp primero (es lo que mas se usa en Peru). El jugador decide enviar:
// solo se abre WhatsApp con el texto listo. El enlace va a /jugar/, que elige 2D o 3D.
const TXT_WA = 'Oe, juega conmigo Duende Quest, gratis en el celular. Entra con mi link y cuando llegues a nivel 10 los dos ganamos oro 👇';
const oroAmigo = () => premioAmigo((amigosInfo && amigosInfo.nivel) || 10).oro.toLocaleString('es', { useGrouping: 'always' });
const enlWa = cod => location.origin + '/jugar/?ref=' + cod + '&utm_source=whatsapp&s=wa&de=2d';
const waLink = (txt, url) => 'https://wa.me/?text=' + encodeURIComponent(txt + ' ' + url);
function abrirWa(txt, url) {
  const u = waLink(txt, url);
  try { if (TG && TG.openLink) return TG.openLink(u); } catch (e) {}
  // Si el navegador bloquea la ventana (el enlace llego tarde del servidor), se copia.
  if (!window.open(u, '_blank')) try { navigator.clipboard.writeText(txt + ' ' + url).then(() => aviso('Texto y enlace copiados: pégalos en WhatsApp.', 'ok'), () => {}); } catch (e) {}
}
// ── PRESUMIR ──
// Tras un logro, una mazmorra o un objeto legendario sale un boton unos
// segundos para compartirlo con tu enlace de invitacion (si el amigo llega a
// Nv 10, premio para los dos). Es la forma de que el mundo tenga mas gente.
let presumirTxt = '', presumirPend = false, presumirTipo = '', presumirUlt = 0, presumirFile = null;
// Momento -> imagen de la historia de Telegram (assets/promo/historia_N.jpg): 1 el duende, 2 la fortaleza, 3 el combate.
const IMG_PRESUMIR = { nivel: 1, look: 1, nv60: 2, mazmorra: 2, torre: 2, botin: 3, logro: 3, duelo: 3 };
// Tope: una oferta cada 3 min (si no, cansa). forzar: la pidio el jugador.
// Con una ventana abierta el boton quedaria tapado: se guarda y se reintenta
// cada 1,5 s (hasta 60 s); el tope de 3 min solo cuenta cuando se ve.
let presumirEspera = null;
function ofrecerPresumir(txt, tipo, forzar, intento) {
  if (!forzar && Date.now() - presumirUlt < 180000) return;
  if (document.querySelector('.modal.on, #dq-regalo.on, #dq-avtg.on')) {
    const n = (intento || 0) + 1;
    clearTimeout(ofrecerPresumir.r);
    if (n > 40) { presumirEspera = null; return; }
    presumirEspera = [txt, tipo, forzar];
    ofrecerPresumir.r = setTimeout(() => { const a = presumirEspera; if (a) ofrecerPresumir(a[0], a[1], a[2], n); }, 1500);
    return;
  }
  presumirEspera = null; clearTimeout(ofrecerPresumir.r);
  presumirUlt = Date.now();
  presumirTxt = txt; if (tipo !== undefined) presumirTipo = tipo || '';
  // El enlace se pide ya: al pulsar, compartir debe ser inmediato (el
  // navegador bloquea compartir si espera a una respuesta del servidor).
  if (!(amigosInfo && amigosInfo.ref) && performance.now() - amigosPedidoT > 10000) { amigosPedidoT = performance.now(); mandar({ t: 'amigos' }); }
  presumirFile = null;
  if (!TG && navigator.canShare) {
    fetch('/assets/promo/historia_' + (IMG_PRESUMIR[presumirTipo] || 1) + '.jpg').then(r => r.ok ? r.blob() : null).then(bl => {
      if (!bl) return;
      const f = new File([bl], 'duende-quest.jpg', { type: 'image/jpeg' });
      try { presumirFile = navigator.canShare({ files: [f] }) ? f : null; } catch (e) { presumirFile = null; }
    }).catch(() => {});
  }
  ponTxt($('presumir'), 'Presumir · ganan los dos +' + oroAmigo() + ' oro');
  ponCss($('presumir'), 'display', 'block');
  clearTimeout(ofrecerPresumir.t);
  ofrecerPresumir.t = setTimeout(() => ponCss($('presumir'), 'display', 'none'), 12000);
}
function compartirPresumir(info) {
  const enlTg = 'https://t.me/duendequest_bot?start=mmo_' + info.ref;
  const txt = (presumirTxt ? presumirTxt + ' ' : '') + 'Oe, entra con mi link a Duende Quest (gratis en Telegram): recibes oro y pociones de bienvenida, y a nivel 10 ganamos +' + oroAmigo() + ' de oro los dos 👇';
  // Historia de Telegram (Bot API 7.8) solo en movil y con Premium (el enlace va como widget);
  // en Desktop/web o sin Premium, el compartir de siempre: el enlace le llega a un amigo.
  try {
    const premium = !!(TG && TG.initDataUnsafe && TG.initDataUnsafe.user && TG.initDataUnsafe.user.is_premium);
    if (TG && TG.shareToStory && TG.isVersionAtLeast && TG.isVersionAtLeast('7.8') && (TG.platform === 'android' || TG.platform === 'ios') && premium) {
      const img = location.origin + '/assets/promo/historia_' + (IMG_PRESUMIR[presumirTipo] || 1 + Math.floor(Math.random() * 3)) + '.jpg';
      TG.shareToStory(img, premium ? { text: txt.slice(0, 2048), widget_link: { url: enlTg, name: 'Jugar gratis' } } : { text: (txt + ' ' + enlTg).slice(0, 200) });
      return;
    }
  } catch (e) {}
  if (TG && TG.openTelegramLink) return TG.openTelegramLink('https://t.me/share/url?url=' + encodeURIComponent(enlTg) + '&text=' + encodeURIComponent(txt));
  // Fuera de Telegram, WhatsApp primero, con el premio en el mensaje.
  const txtWa = (presumirTxt ? presumirTxt + ' ' : '') + TXT_WA.replace('ganamos oro', 'ganamos +' + oroAmigo() + ' de oro'), web = enlWa(info.ref);
  // Con la imagen precargada, la hoja de compartir del sistema (Estados, historias). Si falla (no si cancela), WhatsApp.
  try {
    if (presumirFile && navigator.canShare && navigator.canShare({ files: [presumirFile] })) {
      // Instagram, Facebook y WhatsApp en iPhone descartan el texto junto a la imagen:
      // el enlace se copia antes (dentro del gesto) y en iOS se comparte sin archivo.
      try { if (navigator.clipboard) navigator.clipboard.writeText(txtWa + ' ' + web).then(() => aviso('🔗 Enlace copiado: pégalo en tu historia o mensaje para que tu amigo entre contigo.', 'ok'), () => {}); } catch (e) {}
      const esIos = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
      const datos = esIos ? { text: txtWa, url: web } : { files: [presumirFile], text: txtWa + ' ' + web };
      navigator.share(datos).catch(e => { if (e && e.name !== 'AbortError') abrirWa(txtWa, web); });
      return;
    }
  } catch (e) {}
  abrirWa(txtWa, web);
}
$('presumir').onclick = () => {
  ponCss($('presumir'), 'display', 'none');
  if (amigosInfo && amigosInfo.ref) compartirPresumir(amigosInfo);
  else { presumirPend = true; mandar({ t: 'amigos' }); }
};
// Buzon "Mientras no estabas" y la compra entregada (regalo.js), despues del cofre diario.
const regalo2 = iniciarRegalo({
  mandar,
  ocupado: () => !!document.querySelector('.modal.on, #dq-avtg.on') || !yo || !yo.clase,
  presumir: txt => { presumirTxt = txt; presumirTipo = ''; if (amigosInfo && amigosInfo.ref) compartirPresumir(amigosInfo); else { presumirPend = true; mandar({ t: 'amigos' }); } },
  fanfarria: () => tono('nivel'),
  vibrar,
  filtro: t => modoAnuncio() && SIN_CRIPTO_RE.test(t || ''),
});
// «Avísame por Telegram» para jugadores web e invitados (avisotg.js): espera a que no haya otra ventana.
// En combate: zona con monstruos vivos cerca (no se abre ninguna ventana encima de la pelea).
function enCombate() { return !!(MAPAS[mapaId] && MAPAS[mapaId].zona && [...mons.values()].some(o => o.hp > 0 && !o.muereT && Math.abs(o.x - P.x) < 450)); }
// Ofrecida sola, solo en una pausa real: en el pueblo o tras 30 s sin monstruos cerca (si la pidio el jugador, basta con no estar peleando).
let avisoTgPed2 = false, peleaT2 = 0;
function pausaTg2() { const n = Date.now(); if (enCombate()) peleaT2 = n; return !(MAPAS[mapaId] && MAPAS[mapaId].zona) || n - peleaT2 >= 30000; }
const avisoTg2 = iniciarAvisoTg({ mandar, ocupado: () => (!avisoTgPed2 && !pausaTg2()) || !!document.querySelector('.modal.on, #dq-regalo.on') || !yo || P.muerto || enCombate(), aviso: (t, k) => aviso(t, k, 7000), tg: TG, alAbrir: () => { for (const k in teclas) teclas[k] = false; tIzq = tDer = false; soltarAtk(); } });

$('b-social').onclick = () => abrirSocial();
$('b-mapa').onclick = () => abrirMapaMundo();
// Movil: tocar el minimapa abre el mapa del mundo y tocar fuera cierra el menu ⋯.
if (TACTIL) {
  $('minimapa').onclick = () => abrirMapaMundo();
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#botones')) $('botones').classList.remove('abierto'); }, true);
}

// Hermandades: se completa en su seccion (justo debajo).
let pintarHermandad = L => { L.innerHTML = ''; };
// ── HERMANDAD ──
// Gesta semanal de la hermandad: barra con Bronce/Plata/Oro, tu aporte y
// quienes mas suman.
function htmlGesta(hm) {
  const G = hm.gesta;
  if (!G) return '';
  const tope = GESTA_UMBRALES[GESTA_UMBRALES.length - 1];
  const mio = G.c[yo.pid] || 0;
  const nombre = uid => { const x = hm.m.find(y => y.uid === uid); return x ? x.n : '?'; };
  const top = Object.entries(G.c).sort((a, b) => b[1] - a[1]).slice(0, 5);
  let h = '<div style="margin-top:8px;border-top:1px solid var(--borde);padding-top:8px"><b>🏆 Gesta semanal</b>';
  // Una barra por tramo (Bronce, Plata, Oro): cada etiqueta bajo el suyo.
  const cob = yo.gestaCob && yo.gestaCob.sem === G.sem ? yo.gestaCob.n : 0;
  h += '<div style="display:flex;gap:4px;margin:6px 0">' + GESTA_UMBRALES.map((u, i) => {
    const ant = i ? GESTA_UMBRALES[i - 1] : 0;
    const pc = Math.max(0, Math.min(100, (G.p - ant) / (u - ant) * 100));
    return `<div class="mis-barra" style="flex:1;margin:0"><i style="width:${pc}%"></i></div>`;
  }).join('') + '</div>';
  h += '<div style="display:flex;gap:4px;font-size:11px">' + GESTA_UMBRALES.map((u, i) =>
    `<span style="flex:1;color:${G.p >= u ? 'var(--ok)' : 'var(--txt2)'}">${GESTA_NOMBRES[i]} ${u.toLocaleString('es', { useGrouping: 'always' })}<br><span style="color:var(--txt3)">🪙 ${premioGesta(i, yo.nivel).oro.toLocaleString('es', { useGrouping: 'always' })}</span>${G.p >= u ? `<br><span style="color:${i < cob ? 'var(--ok)' : 'var(--warn)'}">${i < cob ? '✓ cobrado' : 'por cobrar'}</span>` : ''}</span>`).join('') + '</div>';
  h += `<p style="font-size:12px;margin-top:6px">${G.p.toLocaleString('es', { useGrouping: 'always' })} puntos · tu aporte: <b style="display:inline;color:${mio >= GESTA_MIN ? 'var(--ok)' : 'var(--warn)'}">${mio}</b>${mio < GESTA_MIN ? ` (cobras desde ${GESTA_MIN})` : ''}</p><p style="font-size:11px;color:var(--txt3)">Se cobra al aportar ${GESTA_MIN} puntos y llevar un día en la hermandad (si no, al volver a entrar o al seguir sumando).</p>`;
  if (top.length) h += '<p style="font-size:12px;color:var(--txt2)">Más aportan: ' + top.map(([u, p]) => `${esc(nombre(u))} ${p}`).join(' · ') + '</p>';
  h += `<p style="font-size:11px;color:var(--txt3);margin-top:4px">${GESTA_PUNTOS.caza} punto por monstruo de tu nivel (o hasta 10 por debajo), ${GESTA_PUNTOS.jefe} por jefe, ${GESTA_PUNTOS.mazmorra} por mazmorra completada y ${GESTA_PUNTOS.pesca} por pez. Se reinicia el lunes.</p></div>`;
  return h;
}
let hermandad = null;           // { id, nombre, motd, m: [{ uid, n, lv, cl, r, on }] }
const RANGO = { lider: 'Líder', oficial: 'Oficial', miembro: 'Miembro' };
function miRangoHerm() {
  if (!hermandad || !yo) return null;
  const yoM = hermandad.m.find(x => x.on && x.n === yo.nombre);
  return yoM ? yoM.r : null;
}
pintarHermandad = L => {
  if (!yo) return;
  if (!hermandad) {
    const puede = yo.nivel >= HERM_NIVEL;
    L.innerHTML = `<p class="centro" style="margin:8px 0">No estás en una hermandad.</p>
      <p class="centro" style="font-size:12px;color:var(--txt2)">Una hermandad es tu clan: chat propio (/h), su nombre bajo el tuyo y compañeros con quienes hacer mazmorras. Pide a un líder u oficial que te invite, o funda la tuya.</p>
      <input class="nombre" id="in-herm" maxlength="20" placeholder="Nombre de tu hermandad" ${puede ? '' : 'disabled'}>
      <button class="btn" id="b-herm-crear" style="width:100%;padding:12px" ${puede && yo.oro >= HERM_COSTO ? '' : 'disabled'}>Fundar (${HERM_COSTO.toLocaleString('es', { useGrouping: 'always' })} oro)</button>
      ${puede ? (yo.oro < HERM_COSTO ? `<div class="centro" style="margin-top:6px">${botonFalta(HERM_COSTO)}</div>` : '') : `<p class="centro" style="font-size:12px;color:var(--warn);margin-top:6px">Necesitas nivel ${HERM_NIVEL} para fundar una.</p>`}`;
    const i = $('in-herm');
    i.addEventListener('keydown', e => e.stopPropagation());
    $('b-herm-crear').onclick = () => { const n = i.value.trim(); if (n.length < 3) { i.focus(); return; } if (confirm('¿Fundar la hermandad "' + n + '" por ' + HERM_COSTO.toLocaleString('es', { useGrouping: 'always' }) + ' oro?')) mandar({ t: 'hermCrear', nombre: n }); };
    return;
  }
  const r = miRangoHerm();
  const manda = r === 'lider' || r === 'oficial';
  const on = hermandad.m.filter(x => x.on).length;
  let h = `<div class="mis-caja" style="margin-top:0"><b>&lt;${esc(hermandad.nombre)}&gt;</b><p style="font-size:12px">${hermandad.m.length} miembros · ${on} en línea · tu rango: ${esc(RANGO[r] || '—')}</p>`;
  h += `<p style="font-size:12px;margin-top:6px;color:var(--txt2)">📜 ${esc(hermandad.motd || 'Sin mensaje del día.')}</p>`;
  h += htmlGesta(hermandad);
  if (r === 'lider') h += `<div style="display:flex;gap:6px;margin-top:8px;align-items:center;flex-wrap:wrap"><span style="font-size:12px;color:var(--txt2)">Color:</span>${HERM_COLORES.map((col, i) => `<button class="bt" data-hcol="${i}" title="Color ${i + 1}" style="width:28px;height:28px;border-radius:50%;background:${col};border:2px solid ${(hermandad.color | 0) === i ? '#fff' : 'transparent'}"></button>`).join('')}</div>`;
  if (manda) h += `<div style="display:flex;gap:6px;margin-top:6px"><input class="nombre" id="in-motd" maxlength="140" placeholder="Nuevo mensaje del día" style="margin:0;font-size:9px;padding:8px"><button class="btn sec" id="b-motd">Guardar</button></div>`;
  h += '</div>';
  for (const x of hermandad.m) {
    const cl = CLASES[x.cl];
    const yoEs = x.on && x.n === yo.nombre;
    let acc = '';
    if (!yoEs && r === 'lider') acc += x.r === 'miembro' ? `<button class="btn sec" data-hr="${esc(x.uid)}" data-r="oficial">Ascender</button>` : x.r === 'oficial' ? `<button class="btn sec" data-hr="${esc(x.uid)}" data-r="miembro">Degradar</button><button class="btn sec" data-hr="${esc(x.uid)}" data-r="lider">Hacer líder</button>` : '';
    if (!yoEs && manda && x.r !== 'lider' && !(r === 'oficial' && x.r === 'oficial')) acc += `<button class="btn sec" data-hx="${esc(x.uid)}" style="color:var(--err);border-color:var(--err)">Expulsar</button>`;
    h += tarjeta(`<img src="${A}items/equipo/${cl ? cl.icono : 'S_Buff06'}.png" style="${x.on ? '' : 'filter:grayscale(1);opacity:.5'}">`,
      `<span style="color:${cl ? cl.color : 'var(--txt2)'}">${esc(x.n)}</span>${yoEs ? ' (tú)' : ''} <span style="color:var(--txt2)">Nv ${x.lv}</span>`,
      `${esc(RANGO[x.r] || '')}${cl ? ' · ' + esc(cl.nombre) : ''} · ${x.on ? '<span style="color:var(--ok)">en línea</span>' : 'desconectado'}`, acc);
  }
  h += `<button class="btn sec" id="b-herm-salir" style="width:100%;margin-top:8px">Dejar la hermandad</button>`;
  L.innerHTML = h;
  L.querySelectorAll('[data-hr]').forEach(b => b.onclick = () => { if (b.dataset.r !== 'lider' || confirm('¿Pasarle el liderazgo?')) mandar({ t: 'hermRango', uid: b.dataset.hr, r: b.dataset.r }); });
  L.querySelectorAll('[data-hx]').forEach(b => b.onclick = () => { if (confirm('¿Expulsar de la hermandad?')) mandar({ t: 'hermExpulsar', uid: b.dataset.hx }); });
  L.querySelectorAll('[data-hcol]').forEach(b => b.onclick = () => { sfx('boton', .3); mandar({ t: 'hermColor', i: +b.dataset.hcol }); });
  const bm = $('b-motd');
  if (bm) { $('in-motd').addEventListener('keydown', e => e.stopPropagation()); bm.onclick = () => mandar({ t: 'hermMotd', m: $('in-motd').value }); }
  $('b-herm-salir').onclick = () => { if (confirm('¿Dejar la hermandad?' + (r === 'lider' && hermandad.m.length > 1 ? ' El liderazgo pasará a otro miembro.' : r === 'lider' ? ' Eres el último: se disolverá.' : ''))) mandar({ t: 'hermSalir' }); };
};
$('o-herm').onclick = () => { const q = jugObjetivo(); if (q) { mandar({ t: 'hermInvitar', p: q.id }); sfx('boton', .3); } };


// ── MAZMORRAS ──
let muros = [];                 // barreras cerradas de la instancia (x)
let instancia = null;           // { id, nv, hechos }
function topeMuros() { return muros.length ? Math.min(...muros) - 22 : Infinity; }
// Inspeccionar a otro jugador: su equipo puesto, conjuntos y lo que ha hecho.
function pintarInspeccion(m) {
  const cl = CLASES[m.cl];
  let h = `<p style="font:600 15px var(--sans);color:${cl ? cl.color : 'var(--txt)'};margin-bottom:2px">${esc(m.n)} <span style="color:var(--txt2);font-weight:400">Nv ${m.lv}${cl ? ' · ' + esc(cl.nombre) : ''}</span></p>`;
  const extra = [m.ti ? '«' + m.ti + '»' : '', m.herm ? '<' + m.herm + '>' : ''].filter(Boolean).join(' · ');
  if (extra) h += `<p style="font-size:12px;color:var(--txt2);margin-bottom:8px">${esc(extra)}</p>`;
  for (const k in RANURAS) {
    const it = (m.eq || {})[k];
    if (!it || !RAREZAS[it.r]) { h += tarjeta('<span style="color:var(--txt3)">—</span>', `<span style="color:var(--txt3)">${RANURAS[k].nombre}</span>`, 'Vacío', ''); continue; }
    const rz = RAREZAS[it.r];
    h += tarjeta(htmlItem(it), `<span style="color:${rz.color}">${esc(nombreItem(it))}</span> <span style="color:var(--txt2)">Nv${it.nv}</span>`,
      `${rz.nombre} · ${RANURAS[k].nombre} · ${textoBonos(it.b)}${it.cj && CONJUNTOS[it.cj] ? '<br><span style="color:' + CONJUNTOS[it.cj].color + '">' + esc(CONJUNTOS[it.cj].nombre) + '</span>' : ''}`, '');
  }
  const pz = piezasConjunto(m.eq || {});
  for (const id in pz) if (pz[id] >= 2 && CONJUNTOS[id]) h += `<p style="font-size:12px;color:${CONJUNTOS[id].color};margin-top:4px">${esc(CONJUNTOS[id].nombre)}: ${pz[id]} piezas</p>`;
  h += `<p style="font-size:12px;color:var(--txt2);margin-top:8px">🏆 ${m.logros} logros · 🏰 ${m.mazmorras} mazmorras${m.desafioMax ? ' · ⚡ Desafío +' + m.desafioMax : ''}${m.duelos ? ' · ⚔️ ' + m.duelos + ' duelos ganados' : ''}${m.torreMax ? ' · 🗼 piso ' + m.torreMax + ' de la Torre' : ''}${m.peces ? ' · 🎣 ' + m.peces + ' peces' : ''}${(m.ayni | 0) > 0 ? ' · 🤝 Ayni ' + (m.ayni | 0) : ''}</p>`;
  const ru = m.runas || {};
  const txtRunas = Object.entries(RUNAS).filter(([k]) => ru[k]).map(([k, r]) => `${esc(r.nombre)} ${ru[k]}/${RUNA_MAX}`).join(' · ');
  if (txtRunas || m.titanes || m.pionero) h += `<p style="font-size:12px;color:var(--txt2);margin-top:4px">${txtRunas ? '✨ ' + txtRunas : ''}${m.titanes ? (txtRunas ? ' · ' : '') + '⚔️ Titán vencido ' + m.titanes + ' ' + (m.titanes === 1 ? 'vez' : 'veces') : ''}${m.pionero ? ' · 🌟 Pionero del Abismo' : ''}</p>`;
  $('insp-lista').innerHTML = h;
  abrir('m-inspeccion');
}
// Novedades: una vez por dispositivo y version de NOVEDADES, cuando no hay
// otra ventana abierta (la clase, la recompensa diaria...). Al personaje
// recien creado no: para el todo es nuevo.
// Ventanas que se abren solas (Bóveda, Novedades): una cada vez, con aire entre ellas.
let ventanaAutoT = -1e9;
let ultCastT = -1e9;
function revisarNovedades() {
  if (!yo || !yo.clase || revisarNovedades.hecho || !NOVEDADES.length) return;
  revisarNovedades.hecho = true;
  let visto = 0;
  try { visto = +localStorage.getItem('dq_mmo_nov') || 0; } catch (e) {}
  const ult = NOVEDADES[0].n;
  const guardar = () => { try { localStorage.setItem('dq_mmo_nov', String(ult)); } catch (e) {} };
  if (visto >= ult) return;
  if (yo.nivel < 3 && (yo.kills || 0) < 20) { guardar(); return; }
  if (!itemsNovClassic(NOVEDADES[0]).length) { guardar(); return; }   // parche solo de ORIGINS (3D): no abrir sola
  // v462: ya no se abre sola (al entrar salian ventanas en cadena). Punto rojo en «Menú» → «Novedades».
  const bn = $('b-nov'); if (bn) bn.classList.add('nuevo');
  novPendiente = guardar;
}
let novPendiente = null;
{ const bn = $('b-nov'); if (bn) bn.onclick = () => { bn.classList.remove('nuevo'); if (novPendiente) { novPendiente(); novPendiente = null; } abrirNovedades(); }; }
// Calendario: lo que pasa a su hora (en la hora local del jugador).
function htmlCalendario() {
  const ahora = Date.now();
  const hora = t => new Date(t).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
  const dia = t => new Date(t).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
  const l = [];
  const hf = horaFelizTiempos(ahora);
  const hfIni = Date.UTC(new Date(ahora).getUTCFullYear(), new Date(ahora).getUTCMonth(), new Date(ahora).getUTCDate(), HORA_FELIZ.ini);
  l.push(`⚡ <b>Hora Feliz</b> (+50% XP): ${hf.activa ? '<span style="color:var(--ok)">activa ahora</span>' : 'cada día de ' + hora(hfIni) + ' a ' + hora(hfIni + 3600000)}.`);
  let t = proximoMundial(ahora);
  const jefes = [];
  for (let i = 0; i < 3; i++, t += 1800000) jefes.push(`${hora(t)} ${esc((MONSTRUOS[mundialDe(t + 1000)] || {}).nombre || '')}`);
  l.push(`👹 <b>Jefes mundiales</b> en el Coliseo: ${jefes.join(' · ')}.`);
  l.push(`🧳 <b>Mercader ambulante</b>: ${ambulanteActivo() ? '<span style="color:var(--ok)">está aquí este fin de semana</span>' : 'de viernes a domingo'}.`);
  const lunes = Date.parse(semanaUTC() + 'T00:00:00Z') + 7 * 86400000 + 5 * 3600000;   // lunes 00:00 de Lima
  l.push(`🏆 <b>Cierre de rankings semanales</b>: ${dia(lunes)} a las ${hora(lunes)}.`);
  // Pronostico: donde llueve (Pez Dorado x2) o nieva, ahora o en las proximas horas.
  const pron = Object.keys(CLIMA).map(id => {
    for (let h = 0; h < 6; h++) { const t = Math.floor(ahora / 3600000) * 3600000 + h * 3600000; if (climaDe(id, t + 1000)) return h + '|' + `${esc(MAPAS[id].nombre)} (${climaDe(id, t + 1000) === 'nieve' ? 'nieve' : 'lluvia'}) ${h ? 'a las ' + hora(t) : '<b style="color:var(--ok)">ahora</b>'}`; }
    return '';
  }).filter(Boolean).sort((a, b) => parseInt(a) - parseInt(b)).map(x => x.slice(x.indexOf('|') + 1));
  if (pron.length) l.push(`☁️ <b>Clima</b> (con lluvia el Pez Dorado sale el doble): ${pron.join(' · ')}.`);
  const tp = TEMPORADAS.find(x => x.fin > ahora);
  if (tp) l.push(tp.ini <= ahora ? `${tp.emoji} <b>${esc(tp.nombre)}</b>: en marcha hasta el ${esc(tp.hasta)}.` : `${tp.emoji} <b>${esc(tp.nombre)}</b>: empieza el ${dia(tp.ini)} a las ${hora(tp.ini)}.`);
  return '<h3>Calendario</h3><ul>' + l.map(x => `<li>${x.replace(/^(\p{Extended_Pictographic}|\uFE0F|\s)+/u, '')}</li>`).join('') + '</ul><p class="creditos" style="margin-top:4px">Horario local.</p>';
}
// Textos sin el emoji del principio (avisos, notas del parche, objetivos):
// el tipo de mensaje ya lo dice su color. Declaracion de funcion para que
// sirva aunque se llame antes de llegar a esta linea al cargar.
// Con memoria: el HUD y las etiquetas del lienzo repiten los mismos textos cada fotograma.
// (var y no const: ponTxt se usa antes de llegar a esta linea al cargar.)
var memoSinEmoji;
function sinEmojiC(t) {
  const m = memoSinEmoji || (memoSinEmoji = new Map());
  let r = m.get(t);
  if (r === undefined) { r = sinEmoji(t); if (m.size > 3000) m.clear(); m.set(t, r); }
  return r;
}
function sinEmoji(t) { return limpiarRestos(String(t).replace(/(\p{Extended_Pictographic}|\uFE0F|\u200D)+/gu, '')).replace(/^[\s·:\-—]+/, '').trim(); }
// Lo que queda al quitar un emoji: "( tecla M)", "()", dobles espacios.
function limpiarRestos(t) { return t.replace(/\s*\(\s*\)/g, '').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').replace(/ {2,}/g, ' '); }
// Notas que CLASSIC muestra: sin lo que es solo de ORIGINS (3D), salvo que nombre a CLASSIC.
// En Telegram, sin lo que habla de SOL o wallets (sus reglas); en modo anuncio, sin nada cripto.
function itemsNovClassic(nv) {
  if (nv && nv.solo3d) return [];
  const solo3d = /ORIGINS|\b3D\b|Gran Invasión|Cueva de los Goblins|ESQUIVAR|pueblo es andino|gestos|golpe fuerte del combo|Hermandades abiertas|FASE 2|Furia|Corrientes de viento|corriente|tarjeta de botín|Libreta de pesca|Tirón perfecto|marca el camino|élite|Duende Ladr|📍|Pedir ayuda|cámara|faroles|Brillo de noche|respingo|retrato|Probar su|caja de misiones|TIRAR|ventanas automáticas|tiradores|Álbum|lbum de monstruos|Ayni|píldora|probar Mago|brillan en dorado|empieza con niebla|Prueba cualquier montura|💨|Debilidad|DÉBIL|medalla|revancha|capítulos|recetario|recetas ocultas|dedo fantasma|pasa algo con el Capitán|ranking semanal de la Cueva|bautiz|ATQ y DEF|destello|gritan|Remate|Invitar a mi grupo|Buen trabajo hoy|Listo por hoy|modo cine|Cada arma se siente|De noche ganas|nocturno|se abren con un toque|Desde Nv 7/i;
  return (nv.items || []).filter(x => !(solo3d.test(x) && !/CLASSIC/.test(x)))
    .filter(x => modoAnuncio() ? !SIN_CRIPTO_RE.test(x) : (!TG || !(/\bSOL\b/.test(x) || /wallet|solana|phantom|solflare/i.test(x))));
}
function abrirNovedades() {
  // Lo que no viste va primero y marcado NUEVO; lo anterior, plegado.
  let visto = 0;
  try { visto = +localStorage.getItem('dq_mmo_nov') || 0; } catch (e) {}
  let h = htmlCalendario() + '<h3>Notas del parche</h3>';
  let nuevos = '', viejos = '', primero = true;
  for (const nv of NOVEDADES.slice(0, 10)) {
    const its = itemsNovClassic(nv);
    if (!its.length) continue;
    const esNuevo = visto ? nv.n > visto : primero;
    primero = false;
    const bloque = `<p class="parche"><b>Parche 1.${nv.n}${esNuevo ? '<em style="color:var(--ok);font-style:normal;font-weight:700;margin-left:6px">NUEVO</em>' : ''}</b><span>${esc(nv.fecha)}</span></p><ul>`
      + its.map(x => `<li>${esc(sinEmoji(x))}</li>`).join('') + '</ul>';
    if (esNuevo) nuevos += bloque; else viejos += bloque;
  }
  h += nuevos;
  if (viejos) h += (nuevos ? '<details><summary>Parches anteriores</summary>' : '<details open><summary>Parches anteriores</summary>') + viejos + '</details>';
  h += '<p class="creditos" style="margin-top:4px">Más novedades en ORIGINS (3D)</p>';
  $('nov-lista').innerHTML = h;
  $('nov-lista').classList.add('guia');
  abrir('m-novedades');
  // Abrirla a mano tambien cuenta como vista: si no, NUEVO no se iria nunca.
  if (NOVEDADES.length) try { localStorage.setItem('dq_mmo_nov', String(NOVEDADES[0].n)); } catch (e) {}
}
// Boveda semanal: elegir UNO de los objetos que abrieron tus mazmorras de
// la semana pasada. Se ofrece sola una vez por sesion al entrar.
function revisarBoveda() {
  if (!yo || !yo.clase || !yo.bovedaOpc || !yo.bovedaOpc.length || revisarBoveda.hecho) return;
  revisarBoveda.hecho = true;
  // Espera a que se cierre lo que haya abierto (la recompensa diaria, la
  // clase...); si tarda mucho, queda el aviso.
  let n = 0;
  const t = setInterval(() => {
    if (!document.querySelector('.modal.on') && performance.now() - ventanaAutoT > 3000) { clearInterval(t); if (yo.bovedaOpc && yo.bovedaOpc.length) { ventanaAutoT = performance.now(); abrirBoveda(); } }
    else if (++n > 45) { clearInterval(t); aviso('🗝️ Tu Bóveda semanal te espera: ábrela en el portal de mazmorras del pueblo.', 'ok'); }
  }, 2000);
}
function htmlProgresoBoveda() {
  const b = yo.boveda || { n: 0 };
  const sig = BOVEDA_UMBRALES.find(u => b.n < u);
  return `🗝️ <span style="font-weight:700;color:var(--txt)">Bóveda semanal:</span> ${b.n} mazmorra${b.n === 1 ? '' : 's'} esta semana → ${opcionesBoveda(b.n)} de 3 objetos para elegir el lunes${sig ? ` (el siguiente con ${sig})` : ''}.${b.k ? ' Desafío +' + b.k + ': objetos de nivel ' + (NIVEL_MAX + b.k) + '.' : ''}`;
}
function abrirBoveda() {
  if (!yo) return;
  const opc = yo.bovedaOpc || [];
  let h = '';
  if (!opc.length) h += '<p class="centro" style="color:var(--txt2)">Ahora no hay nada que elegir.</p>';
  else {
    h += '<p class="centro" style="margin-bottom:8px;font-size:13px">Tus mazmorras de la semana pasada abrieron estos objetos. <b>Elige uno</b> (los demás se pierden).</p>';
    opc.forEach((it, i) => {
      const rz = RAREZAS[it.r];
      h += tarjeta(htmlItem(it), `<span style="color:${rz.color}">${esc(nombreItem(it))}</span> <span style="color:var(--txt2)">Nv${it.nv}</span>`,
        `${rz.nombre} · ${RANURAS[it.s].nombre} · ${textoBonos(it.b)}`, `<button class="btn" data-bov="${i}">Elegir</button>`);
    });
  }
  h += `<p style="font-size:12px;color:var(--txt2);margin-top:10px">${htmlProgresoBoveda()}</p>`;
  $('boveda-lista').innerHTML = h;
  $('boveda-lista').querySelectorAll('[data-bov]').forEach(b => b.onclick = () => { sfx('moneda', .4); mandar({ t: 'boveda', i: +b.dataset.bov }); cerrarModales(); });
  abrir('m-boveda');
}
// Buscar grupo: anunciarse para una mazmorra y la lista de quien busca.
let lfgLista = [];
function pintarLfg() {
  const L = $('maz-lfg');
  if (!L || !yo) return;
  const mio = lfgLista.find(x => x.yo);
  const abiertas = Object.keys(MAZMORRAS).filter(id => yo.nivel >= MAZMORRAS[id].nv[0]);
  let h = '<b>👥 Buscar grupo</b>';
  if (!abiertas.length) h += `<p style="color:var(--txt2)">Se abre con la primera mazmorra (Nv ${MAZMORRAS[Object.keys(MAZMORRAS)[0]].nv[0]}).</p>`;
  else if (mio) h += `<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><span style="flex:1;font-size:13px;color:var(--ok)">📢 Buscas grupo para ${esc(MAZMORRAS[mio.id].nombre)} (${mio.m}/${mio.mx || 5})</span><button class="btn sec" id="lfg-quitar">Dejar de buscar</button></div>`;
  else if (!grupo || grupo.lider === yo.pid) h += `<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><select id="lfg-maz" style="flex:1;min-width:120px">${abiertas.map(id => `<option value="${id}">${esc(MAZMORRAS[id].nombre)}</option>`).join('')}</select><button class="btn" id="lfg-anunciar">Buscar grupo</button></div><p style="font-size:12px;color:var(--txt2);margin-top:4px">Se avisa a los conectados con nivel; quien quiera se une a tu grupo con un toque.</p>`;
  const otros = lfgLista.filter(x => !x.yo);
  if (otros.length) h += otros.map(x => { const cl = CLASES[x.cl]; return `<div class="fila" style="align-items:center"><span><b style="color:${cl ? cl.color : 'var(--txt)'}">${esc(x.n)}</b> Nv ${x.nv} · ${esc(MAZMORRAS[x.id].nombre)} · ${x.m}/${x.mx || 5}</span>${grupo ? '' : `<button class="btn" data-lfg="${esc(x.pid)}">Unirme</button>`}</div>`; }).join('');
  else h += '<p style="font-size:12px;color:var(--txt2);margin-top:6px">Nadie más está buscando grupo ahora.</p>';
  L.innerHTML = h;
  const an = $('lfg-anunciar'); if (an) an.onclick = () => { mandar({ t: 'lfg', id: $('lfg-maz').value }); sfx('boton', .3); };
  const qu = $('lfg-quitar'); if (qu) qu.onclick = () => mandar({ t: 'lfgQuitar' });
  L.querySelectorAll('[data-lfg]').forEach(b => b.onclick = () => { mandar({ t: 'lfgUnir', pid: b.dataset.lfg }); sfx('boton', .3); });
}
function abrirBuscador() {
  if (!yo) return;
  const L = $('maz-lista');
  let h = `<p class="centro" style="margin-bottom:8px;font-size:12px">${grupo ? 'Entra el grupo que esté en el pueblo; el resto puede unirse después por el portal.' : 'En solitario la dificultad se ajusta a ti.'}</p>`;
  h += '<div class="mis-caja" id="maz-lfg"></div>';
  h += `<div class="mis-caja" style="font-size:13px;color:var(--txt2)">${htmlProgresoBoveda()}${yo.bovedaOpc && yo.bovedaOpc.length ? '<br><button class="btn" id="b-boveda" style="margin-top:8px">🗝️ Abrir la Bóveda</button>' : ''}</div>`;
  // Torre del Duende: pisos sin fin (functions/mmo/torre.js).
  let hTorreBloq = '';
  {
    const bloq = yo.nivel < TORRE.nv;
    const tj = tarjeta(`<img src="${A}items/iconos/maz_torre.png" style="${bloq ? 'filter:grayscale(1);opacity:.4' : ''}">`, `Torre del Duende <span style="color:${bloq ? 'var(--warn)' : 'var(--txt2)'}">Nv ${TORRE.nv}+</span>`,
      `Pisos sin fin: oleadas de monstruos de tu nivel cada vez más duras y un jefe cada ${TORRE.jefeCada}. Limpia cada piso en ${textoMinutos(TORRE.tiempo)}. Solo o con tu grupo.<br><span style="color:var(--txt2)">Esta semana: piso ${yo.torreSem || 0} · tu récord: ${yo.torreMax || 0}</span><br><span style="color:var(--ok)">Cada 5 pisos nuevos de la semana: cofre con oro y equipo (épico desde el 15).</span>`,
      bloq ? `<span class="precio" style="color:var(--txt3)">🔒 Nv ${TORRE.nv} (te faltan ${TORRE.nv - yo.nivel})</span>`
        : '<button class="btn" data-torre="0">Piso 1</button>' + (atajoTorre(yo.torreSem || 0) ? `<button class="btn sec" data-torre="${atajoTorre(yo.torreSem || 0)}" style="margin-top:4px" title="Empezar desde el piso ${atajoTorre(yo.torreSem || 0) + 1}">Piso ${atajoTorre(yo.torreSem || 0) + 1}</button>` : ''));
    // Bloqueada, al final (arriba quedaba antes que la mazmorra que si puedes hacer).
    if (bloq) hTorreBloq = tj.replace('<div class="item">', '<div class="item" style="opacity:.55">'); else h += tj;
  }
  let hBanda = '';
  const posBanda = h.length;
  for (const id in MAZMORRAS) {
    const mz = MAZMORRAS[id];
    const bloq = yo.nivel < mz.nv[0];
    if (mz.banda) { hBanda += htmlBanda(id, mz, bloq); continue; }
    const jefes = mz.jefes.map(j => MONSTRUOS[j.k].nombre).join(' · ');
    const hecha = yo.mazDia && yo.mazDia.d === new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10) && (yo.mazDia.hechas || []).includes(id);
    const estado = bloq ? `<span style="color:var(--warn)">🔒 Se abre a Nv ${mz.nv[0]} (te faltan ${mz.nv[0] - yo.nivel})</span>`
      : `<span style="color:${hecha ? 'var(--txt2)' : 'var(--ok)'}">${hecha ? '✓ Premio del día cobrado' : 'Premio del día disponible: XP, oro y un objeto épico'}</span>`;
    const tj = tarjeta(`<img src="${A}items/equipo/${mz.icono}.png" style="${bloq ? 'filter:grayscale(1);opacity:.4' : ''}">`,
      `${esc(mz.nombre)} <span style="color:${bloq ? 'var(--warn)' : 'var(--txt2)'}">Nv ${mz.nv[0]}-${mz.nv[1]}</span>`,
      `${esc(mz.desc)}<br><span style="color:var(--txt2)">👑 ${esc(jefes)}</span><br>${estado}`,
      bloq ? `<span class="precio" style="color:var(--txt3)">🔒 Nv ${mz.nv[0]}</span>` : `<button class="btn" data-maz="${id}">Entrar</button>`);
    h += bloq ? tj.replace('<div class="item">', '<div class="item" style="opacity:.55">') : tj;
    // Desafios a Nv 60: elegir el +k (hasta uno mas que el mejor vencido).
    if (yo.nivel >= NIVEL_FIN && !mz.sinDesafio) {
      const mejor = (yo.desafio || {})[id] || 0, tope = Math.min(DESAFIO_MAX, mejor + 1);
      let ops = '';
      for (let k = tope; k >= 1; k--) ops += `<option value="${k}">+${k} · vida ×${multDesafio(k).vida.toFixed(1)}</option>`;
      h += `<div class="mis-caja" style="margin:-4px 0 10px;display:flex;gap:6px;align-items:center;flex-wrap:wrap"><b style="color:var(--txt)">⚡ Desafío</b><span style="font-size:12px;color:var(--txt2)">${mejor ? 'Mejor: +' + mejor : 'Aún ninguno'}</span><select data-dk="${id}" style="flex:1;min-width:120px">${ops}</select><button class="btn sec" data-mazk="${id}">Entrar</button></div>`;
    }
  }
  if (yo.nivel >= NIVEL_FIN) {
    h += '<p style="font-size:12px;color:var(--txt2);margin-top:6px">⚡ Desafíos: la misma mazmorra a Nv 60 con monstruos más duros en cada paso. Vencer un nivel de Desafío abre el siguiente y da oro y un objeto de nivel superior a 60 (se equipa a Nv 60). Logros a +5, +10 y +20.</p>';
    h += htmlAfijos(afijosSemana());
  }
  // A Nv 60 la banda va arriba (abajo quedaba tras 5 mazmorras y los afijos).
  h += hTorreBloq;
  if (yo.nivel >= NIVEL_FIN) h = h.slice(0, posBanda) + hBanda + h.slice(posBanda); else h += hBanda;
  h += '<ul style="padding-left:18px;margin-top:10px;font-size:12px"><li>Aquí los monstruos atacan solos y en packs: tira de uno y vendrá todo su grupo.</li><li>Cada jefe guarda una barrera. Lee sus avisos: <b style="color:var(--warn)">sal de las zonas marcadas</b> en el suelo e <b>interrumpe</b> (Patada, Zurrar, Corta Conjuro o Silencio) los hechizos con barra naranja.</li><li>Si todo el grupo cae, reaparece junto a la última barrera abierta y el jefe se recupera.</li><li>Cada jefe da equipo a cada uno; el último, épico.</li><li>En la banda, las <b style="color:#facc15">zonas doradas</b> se aguantan <b>juntos</b>: el golpe se reparte entre los que estén dentro.</li></ul>';
  L.innerHTML = h;
  L.querySelectorAll('[data-maz]').forEach(b => b.onclick = () => { sfx('explosion', .3); mandar({ t: 'mazmorra', id: b.dataset.maz }); cerrarModales(); });
  L.querySelectorAll('[data-torre]').forEach(b => b.onclick = () => { sfx('explosion', .3); mandar({ t: 'torre', desde: +b.dataset.torre }); cerrarModales(); });
  pintarLfg();
  mandar({ t: 'lfgLista' });
  const bb = $('b-boveda'); if (bb) bb.onclick = abrirBoveda;
  L.querySelectorAll('[data-mazk]').forEach(b => b.onclick = () => { const sel = L.querySelector(`[data-dk="${b.dataset.mazk}"]`); sfx('explosion', .35); mandar({ t: 'mazmorra', id: b.dataset.mazk, k: +sel.value }); cerrarModales(); });
  abrir('m-mazmorras');
}
// La banda en el portal: sus jefes con el botin de la semana ya cobrado
// (✓), la montura del Titan y el boton para entrar.
function htmlBanda(id, mz, bloq) {
  const b = yo.banda || { j: [], t: 0 };
  const jefes = mz.jefes.map(j => `${b.j.includes(j.k) ? '✓' : '·'} ${esc(MONSTRUOS[j.k].nombre)}`).join(' ');
  const lleva = b.t >= BANDA_MONTURA || (yo.monturas || []).includes('abismo');
  const tj = tarjeta(`<img src="${A}items/equipo/${mz.icono}.png" style="${bloq ? 'filter:grayscale(1);opacity:.4' : ''}">`,
    `⚔️ ${esc(mz.nombre)} <span style="color:${bloq ? 'var(--warn)' : 'var(--txt2)'}">BANDA · Nv ${mz.nv[0]} · 1-${BANDA_MAX}</span>`,
    `${esc(mz.desc.replace(/^BANDA de 1 a 10 jugadores\. /, ''))}<br><span style="color:var(--txt2)">Botín de esta semana (✓ = cobrado): ${jefes}</span><br><span style="color:${lleva ? 'var(--ok)' : 'var(--txt2)'}">🦇 ${esc(MONTURAS.abismo.nombre)}: ${lleva ? 'conseguida' : 'Titán vencido ' + b.t + '/' + BANDA_MONTURA + ' semanas'}</span>`,
    bloq ? `<span class="precio" style="color:var(--txt3)">🔒 Nv ${mz.nv[0]}</span>` : `<button class="btn" data-maz="${id}">Entrar</button>`);
  return '<p style="font:600 13px var(--sans);color:var(--txt);margin:12px 0 6px">⚔️ Banda</p>' + (bloq ? tj.replace('<div class="item">', '<div class="item" style="opacity:.55">') : tj)
    + (grupo && !grupo.banda && soyLider() && !bloq ? '<p style="font-size:12px;color:var(--txt2);margin:-4px 0 10px">Para ser más de 5, convierte tu grupo en banda (👥 Social > Grupo) o anúnciate para la banda en el buscador.</p>' : '');
}
// Afijos de la semana de los Desafios (cambian cada lunes UTC).
function htmlAfijos(af) {
  return '<div class="mis-caja" style="margin-top:8px;font-size:12px"><b style="color:var(--txt)">Afijos de esta semana</b>'
    + af.map(a => `<div style="margin-top:4px">${AFIJOS[a].emoji} <b style="color:var(--txt)">${AFIJOS[a].nombre}</b> <span style="color:var(--txt3)">(desde +${AFIJOS[a].desde})</span><br><span style="color:var(--txt2)">${esc(AFIJOS[a].desc)}</span></div>`).join('')
    + `<div style="margin-top:6px;color:var(--txt2)">Tu mejor nivel de Desafío de la semana entra al ranking semanal (botón Ranking): el top 3 desde el +${DES_SEM_MIN} gana oro cada lunes.</div></div>`;
}
// Aviso grande en naranja (las mecanicas de los jefes), como los avisos de banda de WoW.
function emote(txt) {
  const c = $('emotes');
  const d = document.createElement('div');
  d.textContent = sinEmoji(txt);
  c.appendChild(d);
  setTimeout(() => d.remove(), 3200);
  while (c.children.length > 3) c.firstChild.remove();
  sfx('boton', .35);
}
function completada(m) {
  emote(m.txt);
  ofrecerPresumir('🏆 ' + (MAZMORRAS[m.id] ? 'Completé ' + MAZMORRAS[m.id].nombre + '.' : 'Completé una mazmorra.'), 'mazmorra');
  aviso(m.txt, 'ok');
  sfx('explosion', .5);
  for (let i = 0; i < 80; i++) particula(P.x + (Math.random() - .5) * 200, P.y - 40 - Math.random() * 60, ['#ffe600', '#ff3cf0', '#00ff88', '#00eeff'][i % 4], 6);
  sacudir = 10;
}
// Barreras magicas: cortinas de luz que se abren al caer su jefe.
function dibujarMuros() {
  for (const mx of muros) {
    const x = mx - camX;
    if (x < -40 || x > VW + 40) continue;
    g.save();
    g.globalCompositeOperation = aditivo();
    const gr = g.createLinearGradient(x - 18, 0, x + 18, 0);
    gr.addColorStop(0, 'rgba(192,132,252,0)'); gr.addColorStop(.5, 'rgba(192,132,252,.55)'); gr.addColorStop(1, 'rgba(192,132,252,0)');
    g.fillStyle = gr; g.fillRect(x - 18, -OY, 36, SUELO + OY);
    g.fillStyle = '#e9d5ff';
    for (let i = 0; i < 9; i++) { const y = (SUELO - ((frame * 1.6 + i * 47) % SUELO)); g.globalAlpha = .7; g.fillRect(x - 2 + Math.sin(frame * .1 + i) * 6, y, 3, 8); }
    g.restore();
  }
}

// ── MAPA DEL MUNDO (tecla M o 🗺️) ──
// Las zonas en orden de nivel, con su jefe; donde estas tu y tu grupo; y las
// mazmorras. Desde aqui se ve de un vistazo a donde ir.
function abrirMapaMundo() {
  if (!yo) return;
  const enGrupo = {};
  if (grupo) for (const x of grupo.m) if (x.on && x.id !== miId && x.mapa) (enGrupo[x.mapa] = enGrupo[x.mapa] || []).push(x.n);
  const zonas = Object.entries(MAPAS).filter(([, m]) => m.zona && !m.instancia && !m.coliseo).sort((a, b) => a[1].nv[0] - b[1].nv[0]);
  const fila = (id, mp, sub, extra) => {
    const aqui = mapaId === id;
    const grupoAqui = enGrupo[id] ? `<br><span style="color:var(--cian)">👥 ${esc(enGrupo[id].join(', '))}</span>` : '';
    const nivelOk = !mp.nv || (yo.nivel >= mp.nv[0] - 2 && yo.nivel <= mp.nv[1] + 4);
    return `<div class="zm ${aqui ? 'aqui' : ''}">
      <b style="color:${mp.paleta.linea}">${aqui ? '📍 ' : ''}${esc(mp.nombre)}</b><small>${sub}${grupoAqui}</small>${extra ? `<i style="color:${nivelOk ? 'var(--ok)' : 'var(--txt2)'}">${extra}</i>` : ''}</div>`;
  };
  let h = '<p class="centro" style="font-size:12px;margin-bottom:8px">Del pueblo salen portales a cada zona; cada zona lleva a la siguiente. En verde, las de tu nivel.</p><div class="mapa-mundo">';
  h += fila('pueblo', MAPAS.pueblo, 'Zona segura · Mercader, Guardia Tito, Sabio y portales', '');
  for (const [id, mp] of zonas) {
    const jefe = mp.jefe ? MONSTRUOS[mp.jefe] : null;
    h += fila(id, mp, jefe ? '👑 ' + esc(jefe.nombre) + ' (Nv ' + jefe.nivel + ')' : '', 'Nv ' + mp.nv[0] + '-' + mp.nv[1]);
  }
  h += '</div><p style="margin:12px 0 6px;font-size:12px;color:var(--txt);font-weight:600">Mazmorras (portal dorado del pueblo)</p><div class="mapa-mundo">';
  for (const id in MAZMORRAS) {
    const mz = MAZMORRAS[id];
    const mp = MAPAS[mz.mapa];
    h += fila(mz.mapa, mp, (mz.banda ? '⚔️ Banda (1-10) · ' : '') + mz.jefes.map(j => esc(MONSTRUOS[j.k].nombre)).join(' · '), mz.nv[0] === mz.nv[1] ? 'Nv ' + mz.nv[0] : 'Nv ' + mz.nv[0] + '-' + mz.nv[1]);
  }
  h += '</div>';
  h += fila('coliseo', MAPAS.coliseo, '👹 Jefe mundial a las :00 y :30 — todos los niveles', '').replace('class="zm', 'style="margin-top:8px" class="zm');
  $('mapa-lista').innerHTML = h;
  abrir('m-mapa');
}

// ── MUNDO ABIERTO: INVASIONES, ELITES RAROS Y COFRES ──
// El servidor (functions/mmo/eventos.js) decide todo: cuando empieza una
// invasion, quien cobra y que hay en cada cofre. Aqui solo se dibuja, se
// muestra el panel del evento y se pide abrir un cofre.
// Ganchos fuera de esta seccion: recibir (ev/cofres/cofreA), agregarMon
// (o.ex), dibujarMonstruo (tinte), dibujar (cofres y marcas), cercano /
// interactuar (cofre), dibujarMinimapa y pintarCooldowns (panel).
let evento = null;          // { on, mapa, nombre, fin, meta, hechos, fase } o { on: false, txt, hasta } al acabar
let cofres = [];            // { id, x, y, tipo, hasta } (hasta: abierto PARA TI hasta ese momento)
let cofresMapa = '';
const COFRE = {
  comun:      { img: 'cofre_comun',     nombre: 'Cofre común',      color: '#d0d0d0', luz: '220,220,220' },
  epico:      { img: 'cofre_epico',     nombre: 'Cofre épico',      color: '#c084fc', luz: '192,132,252' },
  legendario: { img: 'cofrelegendario', nombre: 'Cofre legendario', color: '#ffd84a', luz: '255,216,74' },
};
for (const k in COFRE) cargar(COFRE[k].img, A + 'cofres/' + COFRE[k].img + '.png', false);
const COFRE_ALTO = 30;      // alto en pantalla (los dibujos miden 120 px)

function recibirMundoAbierto(m) {
  const ahora = performance.now();
  if (m.t === 'ev') {
    if (m.on) evento = { on: true, mapa: m.mapa, nombre: m.nombre, fin: ahora + m.ms, meta: m.meta, hechos: m.hechos, fase: m.fase };
    else if (m.fin && evento && evento.on) {
      // Queda unos segundos el resultado en el panel.
      evento = { on: false, txt: m.fin === 'ganada' ? 'Invasión rechazada' : 'La invasión terminó sin premio', ok: m.fin === 'ganada', hasta: ahora + 8000 };
      if (m.mapa === mapaId) sacudir = Math.max(sacudir, m.fin === 'ganada' ? 8 : 0);
    } else if (!m.fin && evento && evento.on) evento = null;
    pintarEvento();
  } else if (m.t === 'cofres') {
    cofres = m.l.map(([id, x, y, tipo, ms]) => ({ id, x, y, tipo, hasta: ms ? ahora + ms : 0 }));
    if (cofresMapa !== m.mapa) { cofresMapa = m.mapa; precalentarZona(m.mapa); }
  } else if (m.t === 'cofreA') {
    const cf = cofres.find(c => c.id === m.id);
    if (!cf) return;
    cf.hasta = ahora + m.ms;
    const C = COFRE[m.tipo] || COFRE.comun;
    sfx('moneda', .5); sfx('explosion', .25);
    for (let i = 0; i < 26; i++) particula(cf.x, cf.y - 16, i % 2 ? C.color : '#ffe600', 4);
    for (let i = 0; i < Math.min(8, 3 + Math.floor(m.oro / 40)); i++) monedas.push({ x: cf.x, y: cf.y - 10, vx: (Math.random() - .5) * 5, vy: -4 - Math.random() * 3, t: 0 });
    flotante(cf.x, cf.y - 40, '+' + m.oro + ' oro', '#ffe600', 11);
    let txt = '🗝️ ' + C.nombre + ': +' + m.oro.toLocaleString('es', { useGrouping: 'always' }) + ' oro';
    if (m.pociones) { flotante(cf.x, cf.y - 54, '+' + m.pociones + ' poción', '#ff6b9d', 9); txt += ' · +' + m.pociones + ' poción' + (m.pociones > 1 ? 'es' : ''); }
    if (m.item) {
      const rz = RAREZAS[m.item.r];
      flotante(cf.x, cf.y - 68, '★ ' + nombreItem(m.item), rz.color, 10);
      txt += ' · ' + rz.nombre + ': ' + nombreItem(m.item);
    }
    aviso(txt, 'ok');
  }
}

// Las copias teñidas (raro dorado/plateado, capitan) se preparan al entrar a
// la zona y de a una: crearlas cuando aparece el raro daba un tiron.
function precalentarZona(id) {
  const mp = MAPAS[id];
  if (!mp || !mp.monstruos) return;
  const tareas = [];
  for (const k of mp.monstruos) for (const t of ['#ffd84a', '#e5e7eb', '#ff5a1f']) tareas.push(['sh_' + MONSTRUOS[k].hoja, t]);
  const paso = () => { const t = tareas.shift(); if (!t) return; tenido(t[0], t[1]); setTimeout(paso, 30); };
  setTimeout(paso, 200);
}

function cofreCercano() {
  const ahora = performance.now();
  for (const c of cofres) if (c.hasta <= ahora && Math.abs(P.x - c.x) < 60 && Math.abs(P.y - c.y) < 60) return { tipo: 'cofre', c };
  return null;
}
function abrirCofre(c) { enviarPos(true); mandar({ t: 'cofre', id: c.id }); }

function dibujarCofres() {
  const ahora = performance.now();
  for (const c of cofres) {
    const x = c.x - camX;
    if (x < -60 || x > VW + 60) continue;
    const C = COFRE[c.tipo] || COFRE.comun;
    if (!IMG[C.img]) pedir(C.img);
    const im = IMG[C.img];
    const abierto = c.hasta > ahora;
    const cerca = Math.abs(P.x - c.x) < 200;
    if (!abierto) {
      // Luz que late y alguna chispa: se ve de lejos que hay algo que abrir.
      g.save(); g.globalCompositeOperation = aditivo();
      const rg = g.createRadialGradient(x, c.y - 14, 2, x, c.y - 14, 42);
      rg.addColorStop(0, `rgba(${C.luz},${.32 + Math.sin(frame * .08) * .12})`); rg.addColorStop(1, `rgba(${C.luz},0)`);
      g.fillStyle = rg; g.fillRect(x - 44, c.y - 58, 88, 70); g.restore();
      if (cuadro % 20 === 0) particula(c.x + (Math.random() - .5) * 30, c.y - 20 - Math.random() * 12, C.color, 1.2);
    }
    if (im && im.naturalWidth) {
      const h = COFRE_ALTO, w = im.naturalWidth * h / im.naturalHeight;
      const flota = abierto ? 0 : Math.sin(frame * .06 + c.id) * 1.5;
      g.save(); g.globalAlpha = abierto ? .35 : 1;
      g.drawImage(im, x - w / 2, c.y - h + 2 + flota, w, h);
      g.restore();
    }
    if (cerca) {
      if (abierto) etiqueta(x, c.y - COFRE_ALTO - 8, '✓ ' + Math.ceil((c.hasta - ahora) / 60000) + ' min', 'rgba(255,255,255,.55)', 6);
      else etiqueta(x, c.y - COFRE_ALTO - 8, C.nombre, C.color, 6);
    }
  }
}

// Marcas sobre los monstruos especiales: el raro (★, con destellos de su
// color), el Capitan de la invasion y una llamita sobre cada invasor.
function dibujarMarcasEspeciales() {
  for (const o of mons.values()) {
    const ex = o.ex;
    if (!ex || o.muereT) continue;
    const x = o.x - camX;
    if (x < -150 || x > VW + 150) continue;
    const arriba = o.y - o.alto - 24;
    // El nombre no se sale por el borde (en movil la vista mide 400).
    const xe = Math.max(80, Math.min(VW - 80, x));
    if (ex.ley) {   // v484: leyenda del Perú (functions/mmo/leyendas.js)
      if (cuadro % 3 === 0) particula(o.x + (Math.random() - .5) * o.w * 1.3, o.y - Math.random() * o.alto * 1.2, ex.ti || '#ffd84a', 2);
      etiqueta(xe, arriba, 'Leyenda · ' + ex.nom, ex.ti || '#ffd84a', 7, true);
      barraMini(x, arriba + 4, 70, o.hp / o.mx, ex.ti || '#ffd84a');
    } else if (ex.raro) {
      if (cuadro % 6 === 0) particula(o.x + (Math.random() - .5) * o.w, o.y - Math.random() * o.alto, ex.ti || '#ffd84a', 1.4);
      etiqueta(xe, arriba, '★ Raro · ' + ex.nom, ex.ti || '#ffd84a', 6);
    } else if (ex.cap) {
      etiqueta(xe, arriba, '⚔ ' + ex.nom, '#ff7a3c', 7);
      barraMini(x, arriba + 4, 60, o.hp / o.mx, '#ff7a3c');
    } else if (ex.elite) {
      etiqueta(xe, arriba, 'Élite', '#facc15', 6);
    } else if (ex.ev) {
      emoji('🔥', 10, x, arriba - 2 + Math.sin(frame * .15 + o.id) * 2);
    }
  }
}

function dibujarMiniMundoAbierto(k, y) {
  const ahora = performance.now();
  for (const c of cofres) {
    mg.fillStyle = c.hasta > ahora ? 'rgba(255,255,255,.25)' : (COFRE[c.tipo] || COFRE.comun).color;
    mg.fillRect(4 + c.x * k - 2, y - 7, 4, 4);
  }
  for (const o of mons.values()) {
    if (!o.ex || o.muereT) continue;
    const mx = 4 + o.x * k;
    if (o.ex.raro || o.ex.cap) {
      // Rombo: el raro de su color, el Capitan en rojo.
      mg.fillStyle = o.ex.raro ? (o.ex.ti || '#ffd84a') : '#ff5a1f';
      mg.beginPath(); mg.moveTo(mx, y - 6); mg.lineTo(mx + 4, y); mg.lineTo(mx, y + 6); mg.lineTo(mx - 4, y); mg.fill();
    } else if (o.ex.ev) { mg.fillStyle = '#ff9a3c'; mg.fillRect(mx - 1, y + 3, 2, 3); }
  }
  // Invasion en esta zona: el borde del minimapa se enciende.
  if (evento && evento.on && evento.mapa === mapaId) {
    mg.strokeStyle = `rgba(255,122,60,${.5 + Math.sin(frame * .2) * .3})`; mg.lineWidth = 2;
    mg.strokeRect(1, 1, mini.width - 2, mini.height - 2);
  }
}

// Panel del evento en el seguimiento de la derecha (bajo la mision).
function pintarEvento() {
  const el = $('h-evento');
  const ahora = performance.now();
  if (evento && !evento.on && ahora > evento.hasta) evento = null;
  if (!evento) { ponCss(el, 'display', 'none'); return; }
  if (!el.firstChild) el.innerHTML = '<b></b><span></span><i><u></u></i>';
  ponCss(el, 'display', 'block');
  const [t1, t2, barra] = el.children;
  if (!evento.on) {
    ponTxt(t1, evento.txt); ponTxt(t2, '');
    ponCss(barra, 'display', 'none');
    ponClase(el, 'lista', !!evento.ok); ponClase(el, 'aqui', false);
    return;
  }
  const ms = Math.max(0, evento.fin - ahora);
  const reloj = Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0');
  const aqui = evento.mapa === mapaId;
  const zona = MAPAS[evento.mapa] ? MAPAS[evento.mapa].nombre : '';
  ponTxt(t1, '🔥 ' + evento.nombre + (aqui ? '' : ' · ' + zona));
  ponTxt(t2, '⏱ ' + reloj + ' · ' + (evento.fase === 'capitan' ? 'Derrota al Capitán' : 'Invasores ' + evento.hechos + '/' + evento.meta));
  ponCss(barra, 'display', 'block');
  ponCss(barra.firstChild, 'width', (evento.fase === 'capitan' ? 100 : Math.round(evento.hechos / evento.meta * 100)) + '%');
  ponClase(el, 'lista', evento.fase === 'capitan' || ms < 60000);
  ponClase(el, 'aqui', aqui);
}

// ── CLASES Y LIBRO DE HECHIZOS ──
function abrirClases(obligatorio) {
  if (!yo) return;
  const cont = $('clases');
  const fija = claseFija(yo, yo.dios), alNv = (yo.nivel || 1) >= CLASE_FIJA_NV;
  $('clase-cerrar').style.display = obligatorio ? 'none' : '';
  $('clase-txt').textContent = fija ? 'Tu clase es permanente desde el Nv ' + CLASE_FIJA_NV + '. Solo un moderador puede cambiarla.'
    : yo.dios && yo.clase ? 'Eres moderador: puedes cambiar de clase cuando quieras.'
    : yo.clase && !yo.claseOk ? 'Empezaste como ' + ((CLASES[yo.clase] || {}).nombre || yo.clase) + ' por defecto. Elige tu clase gratis' + (alNv ? ': desde ahora quedará para siempre.' : '; desde el Nv ' + CLASE_FIJA_NV + ' queda para siempre.')
    : yo.clase ? 'Cambiar de clase es gratis hasta el Nv ' + (CLASE_FIJA_NV - 1) + '. Desde el Nv ' + CLASE_FIJA_NV + ' tu clase queda para siempre.'
    : 'Cada clase juega distinto y cumple un papel en el grupo: el tanque aguanta, el sanador cura y los demás hacen daño. Puedes cambiarla gratis hasta el Nv ' + (CLASE_FIJA_NV - 1) + '; desde el Nv ' + CLASE_FIJA_NV + ' queda para siempre.';
  cont.innerHTML = Object.entries(CLASES).map(([id, cl]) => {
    const habs = habsDe(id).map(h => `<img src="${A}items/equipo/${h.icono}.png" title="${esc(h.nombre)} (Nv ${h.nv})">`).join('');
    return `<div class="clase ${yo.clase === id ? 'sel' : ''}" data-clase="${id}" style="--c:${cl.color}">
      <div class="cab"><img src="${A}items/equipo/${cl.icono}.png" alt=""><div><b>${esc(cl.nombre)}</b><small>${esc(cl.rol)} · ${esc(RECURSOS[cl.recurso].nombre)}</small></div></div>
      ${!yo.clase && id === 'guerrero' ? '<span class="reco">Recomendada para empezar</span>' : ''}<p>${esc(cl.desc)}</p><div class="habs">${habs}</div></div>`;
  }).join('');
  if (!yo.clase) cont.insertAdjacentHTML('afterbegin', '<p class="centro" style="grid-column:1/-1;font-size:13px;color:var(--txt2);margin:0">Toca una clase para elegirla.</p>');
  cont.querySelectorAll('[data-clase]').forEach(b => b.onclick = () => {
    const id = b.dataset.clase;
    if (id === yo.clase) { cerrarModales(); return; }
    if (fija) { aviso('Tu clase ya es permanente. Solo un moderador puede cambiarla.', 'error'); return; }
    if (alNv && !yo.dios && !confirm('Desde el Nv ' + CLASE_FIJA_NV + ' la clase es para siempre. ¿Elegir ' + CLASES[id].nombre + '?')) return;
    sfx('explosion', .35);
    mandar({ t: 'clase', id });
    cerrarModales();
  });
  abrir('m-clase');
}
function abrirLibro() {
  if (!yo) return;
  if (!yo.clase) { abrirClases(true); return; }
  abrir('m-libro');
  pintarLibro();
}
function pintarLibro() {
  const cl = CLASES[yo.clase];
  $('libro-t').innerHTML = `<span style="color:${cl.color}">${esc(cl.nombre.toUpperCase())}</span>`;
  // "PÍCARO": la fuente pixel no tiene letras con tilde.
  $('libro-t').classList.toggle('sans', /[^ -~]/.test(cl.nombre));
  const rec = RECURSOS[cl.recurso].nombre;
  let h = `<p class="centro" style="margin-bottom:6px">${esc(cl.rol)} · recurso: <b style="color:${RECURSOS[cl.recurso].color}">${esc(rec)}</b></p>`;
  // Especializaciones (desde Nv 10).
  h += `<p style="font-size:12px;margin:6px 0 4px;color:var(--txt);font-weight:600">Especialización ${yo.nivel < ESPEC_NIVEL ? '(desde nivel ' + ESPEC_NIVEL + ')' : '(cambio gratis fuera de combate)'}</p><div class="clases" style="margin-bottom:10px">`;
  for (const [id, e] of Object.entries(ESPECS[yo.clase])) {
    const sel = yo.espec === id && yo.nivel >= ESPEC_NIVEL;
    h += `<div class="clase ${sel ? 'sel' : ''}" data-espec="${id}" style="--c:${cl.color};${yo.nivel < ESPEC_NIVEL ? 'opacity:.5;cursor:default' : ''}">
      <div class="cab"><img src="${A}items/equipo/${e.icono}.png" alt=""><div><b>${esc(e.nombre)}${sel ? ' ✓' : ''}</b><small>${esc(e.rol)}</small></div></div><p style="display:block">${esc(e.desc)}</p></div>`;
  }
  h += '</div>';
  for (const hb of HABS.filter(x => x.clase === yo.clase)) {
    const bloq = yo.nivel < hb.nv;
    const costo = costoHab(hb, P.recMax || yo.recMax || 0, yo.espec, yo.arma);
    const datos = [hb.costo ? costo + ' ' + rec.toLowerCase() : 'sin costo', hb.cast ? (hb.cast / 1000).toLocaleString('es', { useGrouping: 'always' }) + ' s de lanzamiento' : 'instantánea', hb.cd ? 'recarga ' + Math.round(hb.cd / 1000) + ' s' : '', hb.rango ? 'alcance ' + hb.rango : ''].filter(Boolean).join(' · ');
    const ico = `<img src="${A}items/equipo/${hb.icono}.png" style="${bloq ? 'filter:grayscale(1);opacity:.4' : ''}">`;
    const tecla = hb.barra === false ? 'Botón de acción' : (TACTIL ? 'Barra ' : 'Tecla ') + (habsDe(yo.clase).indexOf(hb) + 1);
    h += tarjeta(ico, esc(hb.nombre) + ` <span style="white-space:nowrap;color:${bloq ? 'var(--warn)' : 'var(--txt2)'}">Nv ${hb.nv}</span>`, esc(hb.desc.replace(/\s*[\d,]+ s de lanzamiento\./, '')) + '<br><span style="color:var(--txt2)">' + esc(datos) + '</span>',
      `<span class="precio" style="color:${bloq ? 'var(--txt3)' : 'var(--txt)'}">${bloq ? 'Bloqueada' : esc(tecla)}</span>`);
  }
  // Talentos: un punto por nivel desde el 10.
  const tal = yo.tal || {};
  const libres = talentosLibres(yo.nivel, tal);
  h += `<p style="font-size:12px;margin:12px 0 4px;color:var(--txt);font-weight:600">Talentos ${yo.nivel < TALENTO_NIVEL ? '(desde nivel ' + TALENTO_NIVEL + ')' : '· puntos libres: <b>' + libres + '</b>'}</p>${libres ? '<button class="btn" id="b-tal-auto" style="width:100%;margin:4px 0 8px">Repartir por mí</button>' : ''}<div class="talentos">`;
  const sugTal = talentosSugeridos(yo.clase, yo.nivel >= ESPEC_NIVEL ? yo.espec : null);
  for (const t of TALENTOS) {
    const r = tal[t.id] || 0;
    h += `<div class="tal ${r ? 'on' : ''}"><img src="${A}items/equipo/${t.icono}.png" alt=""><div><b>${esc(t.nombre)} ${r}/${TALENTO_MAX}</b>${sugTal.includes(t.id) ? '<small style="color:var(--oro,#ffd84a);font-weight:700">⭐ Para tu rol</small>' : ''}<small>${esc(t.txt)} por rango</small></div><button class="btn sec" data-tal="${t.id}" ${libres > 0 && r < TALENTO_MAX ? '' : 'disabled'}>+</button></div>`;
  }
  h += '</div>';
  // Reinicio gratis (una vez) por el cambio del tope de 5 a 8 rangos (yo.talGratis8).
  if (Object.keys(tal).length) h += yo.talGratis8 ? '<button class="btn" id="b-tal-reset" style="width:100%;margin-top:6px">🌟 Reiniciar talentos GRATIS (cambio a 8 rangos)</button>'
    : `<button class="btn sec" id="b-tal-reset" style="width:100%;margin-top:6px" ${yo.oro < costoReinicioTalentos(yo.nivel) ? 'disabled' : ''}>Reiniciar talentos (${costoReinicioTalentos(yo.nivel).toLocaleString('es', { useGrouping: 'always' })} oro)</button>`;
  const fijaC = claseFija(yo, yo.dios);
  h += `<button class="btn sec" id="b-cambiar-clase" style="width:100%;margin-top:8px">${fijaC ? 'Clase permanente (desde Nv ' + CLASE_FIJA_NV + ')' : yo.dios ? 'Cambiar de clase (moderador)' : !yo.claseOk ? 'Elige tu clase (gratis)' : 'Cambiar de clase (gratis hasta Nv ' + (CLASE_FIJA_NV - 1) + ')'}</button>`;
  // v530: cada 'yo' (varias veces por segundo) llamaba aquí; repintar igual reiniciaba las imágenes que aún cargaban.
  if ($('libro-lista')._h === h) return;
  $('libro-lista')._h = h;
  $('libro-lista').innerHTML = h;
  $('b-cambiar-clase').onclick = () => abrirClases(false);
  $('libro-lista').querySelectorAll('[data-tal]').forEach(b => b.onclick = () => { sfx('boton', .3); mandar({ t: 'talento', id: b.dataset.tal }); });
  const ba = $('b-tal-auto'); if (ba) ba.onclick = () => { sfx('boton', .3); mandar({ t: 'talento', auto: 1 }); };
  const br = $('b-tal-reset'); if (br) br.onclick = () => { if (yo.talGratis8 || confirm('¿Reiniciar todos tus talentos por ' + costoReinicioTalentos(yo.nivel).toLocaleString('es', { useGrouping: 'always' }) + ' oro?')) mandar({ t: 'talentoReset' }); };
  $('libro-lista').querySelectorAll('[data-espec]').forEach(b => b.onclick = () => { if (yo.nivel >= ESPEC_NIVEL && yo.espec !== b.dataset.espec) { sfx('explosion', .3); mandar({ t: 'espec', id: b.dataset.espec }); } });
}

// ── GUIA: flecha hacia el objetivo y tutorial del jugador nuevo ──
// Lo que mas hacia abandonar en la primera partida era no saber adonde ir:
// la mision decia "Bosque Nocturno" pero nada señalaba el camino. La flecha
// amarilla apunta siempre al siguiente paso: el portal correcto (buscando
// la ruta entre zonas), la presa de la mision o el Guardia Tito.

// Primer portal del camino mas corto hasta otro mapa (por portales).
function portalHacia(destino) {
  if (mapaId === destino || !MAPAS[destino]) return null;
  const prev = { [mapaId]: null };
  const cola = [mapaId];
  while (cola.length) {
    const m = cola.shift();
    if (m === destino) break;
    MAPAS[m].portales.forEach((p, i) => {
      if (!p.a || p.fin || p.oculto || !MAPAS[p.a] || MAPAS[p.a].instancia || p.a in prev) return;
      prev[p.a] = { de: m, i };
      cola.push(p.a);
    });
  }
  if (!(destino in prev)) return null;
  let m = destino;
  while (prev[m] && prev[m].de !== mapaId) m = prev[m].de;
  return prev[m] ? MAPAS[mapaId].portales[prev[m].i] : null;
}
function objetivoGuia() {
  if (!yo || !yo.clase || P.muerto || instancia || !yo.mis) return null;
  const q = MISIONES[yo.mis.i];
  if (!q) return null;
  // v561: antes de irte del mapa, cobra al vecino que ya cumpliste; y si uno pide el mismo monstruo que tu misión, acéptalo primero.
  if (!entrenoDe(q)) for (const v of vecinosDe(mapaId)) {
    const e = encargoVecino(v, vec2, yo.nivel), est = estadoVecino(v);
    if (est === 'listo') return { x: v.x, txt: 'Cobrar: ' + v.nombre };
    if (est === 'nuevo' && yo.mis.p < q.n && e.q.k === q.tipo) return { x: v.x, txt: 'Encargo: ' + v.nombre };
  }
  if (yo.mis.p >= q.n) {
    const tito = MAPAS.pueblo.npcs.find(n => n.tipo === 'guia');
    if (mapaId === 'pueblo') return { x: tito.x, txt: 'Entregar: Guardia Tito' };
    const p = portalHacia('pueblo');
    return p ? { x: p.x, y: SUELO - 150, txt: 'Volver al pueblo' } : null;
  }
  const en = entrenoDe(q), tipo = en ? en.k : q.tipo, pre = en ? (en.est === 'curso' ? 'Encargo: ' : 'Entrena: ') : '';
  const zona = en ? en.z : zonaDe(q.tipo);
  if (zona && mapaId !== zona) {
    const p = portalHacia(zona);
    return p ? { x: p.x, y: SUELO - 150, txt: 'Ir a ' + MAPAS[zona].nombre } : null;
  }
  if (en && (en.est === 'listo' || en.est === 'nuevo')) return { x: en.ve.x, txt: (en.est === 'listo' ? 'Cobrar: ' : 'Encargo: ') + en.ve.nombre };
  const def = MONSTRUOS[tipo];
  let mejor = null, md = Infinity;
  for (const o of mons.values()) if (o.k === tipo && !o.muereT && !(o.an && yo.nivel <= NIVEL_FIN) && Math.abs(o.x - P.x) < md) { md = Math.abs(o.x - P.x); mejor = o; }
  if (mejor) return { x: mejor.x, y: mejor.y - mejor.alto - 18, txt: pre + def.nombre, mon: mejor };
  if (def.jefe && MAPAS[mapaId].jefe === tipo) return { x: MAPAS[mapaId].ancho * 0.62, txt: def.nombre + ' (reaparece pronto)' };
  // Ninguno a la vista: donde suelen salir (su tramo del mapa, como en el servidor).
  const lista = MAPAS[mapaId].monstruos || [];
  const i = lista.indexOf(tipo);
  if (i >= 0) { const tramo = (MAPAS[mapaId].ancho - 500) / lista.length; return { x: 250 + tramo * (i + 0.5), txt: pre + def.nombre + ' (reaparecen aquí)' }; }
  return null;
}
// La guia se recalcula 4 veces por segundo (busca rutas entre zonas); en
// cada fotograma solo se sigue al monstruo elegido.
let guiaCache = null, guiaT = 0;
function guiaActual() {
  const ahora = performance.now();
  if (ahora - guiaT > 250) { guiaT = ahora; guiaCache = objetivoGuia(); }
  const ob = guiaCache;
  if (ob && ob.mon) {
    if (ob.mon.muereT || !mons.has(ob.mon.id)) { guiaT = 0; return null; }
    ob.x = ob.mon.x; ob.y = ob.mon.y - ob.mon.alto - 18;
  }
  return ob;
}
function dibujarGuia() {
  if (MAPAS[mapaId].torre || MAPAS[mapaId].casa) return;   // en la Torre solo cuenta el piso (y en casa no hay misión)
  const ob = guiaActual();
  if (!ob) return;
  const x = ob.x - camX;
  const bote = Math.sin(frame * .12) * 4;
  g.save();
  g.fillStyle = '#ffe600'; g.strokeStyle = '#000'; g.lineWidth = 2;
  if (x > 24 && x < VW - 24) {
    // A la vista: flecha que rebota sobre el objetivo.
    const y = (ob.y || SUELO - 110) + bote;
    if (!ob.mon || Math.abs(ob.x - P.x) > 60) {
      g.beginPath(); g.moveTo(x - 9, y - 14); g.lineTo(x + 9, y - 14); g.lineTo(x, y); g.closePath(); g.fill(); g.stroke();
      if (!limpia) etiqueta(x, y - 20, ob.txt, '#ffe600', 6);
    }
  } else {
    // Fuera de la vista: flecha en el borde con la distancia.
    const der = x >= VW - 24;
    // Por encima de los iconos de los NPC (el ? de Tito caia encima).
    const ex = der ? VW - 14 + bote * .5 : 14 - bote * .5, y = SUELO - 150;
    g.beginPath();
    if (der) { g.moveTo(ex, y); g.lineTo(ex - 16, y - 11); g.lineTo(ex - 16, y + 11); }
    else { g.moveTo(ex, y); g.lineTo(ex + 16, y - 11); g.lineTo(ex + 16, y + 11); }
    g.closePath(); g.fill(); g.stroke();
    // De 5 en 5 m: cada metro distinto era otro texto que dibujar y guardar.
    const dist = Math.max(5, Math.round(Math.abs(ob.x - P.x) / 50) * 5);
    const t = (TACTIL ? ob.txt.replace(/^Ir a /, '') : ob.txt) + ' · ' + dist + ' m';   // en el telefono, mas corto
    const w = spriteTexto(t, TAM_MIN(6), '#ffe600', true, false).width - 8;   // misma cache que etiqueta()
    if (!limpia) etiqueta(der ? ex - 24 - w / 2 : ex + 24 + w / 2, y + 3, t, '#ffe600', 6);
  }
  g.restore();
}

// Tutorial de los primeros minutos: un consejo cada vez, que se cumple solo
// al hacerlo. Se guarda por personaje en este dispositivo.
const TUTORIAL = [
  { id: 'mover', txt: () => TACTIL ? 'Desliza el joystick de la izquierda para moverte (hacia arriba, saltas)' : 'Muévete con las flechas o A / D', hecho: t => Math.abs(P.x - t.x0) > 120 },
  { id: 'ir', txt: () => 'Sigue la flecha amarilla hasta tu misión', hecho: t => (yo.kills || 0) > t.k0 || (MAPAS[mapaId].zona && !instancia) },
  { id: 'atacar', txt: () => TACTIL ? 'Toca la espada (el botón que late): tu duende va al goblin y le pega' : 'Pulsa Z o J: tu duende va al goblin y le pega', hecho: t => (yo.kills || 0) > t.k0 },
  { id: 'habilidad', txt: () => (CLASES[yo.clase] && CLASES[yo.clase].recurso === 'ira') ? 'Pega unas veces a un enemigo para juntar Ira (barra roja) y ' + (TACTIL ? 'toca el botón que late: ' : 'pulsa la tecla 1: ') + ((habsDe(yo.clase)[0] || {}).nombre || 'Golpe del Puma') : ('Usa una habilidad: ' + (TACTIL ? 'el botón que late' : 'tecla 1')), hecho: t => t.usoHab },
  { id: 'mision', txt: () => (yo.mis && MISIONES[yo.mis.i] && yo.mis.p >= MISIONES[yo.mis.i].n ? 'Misión cumplida. Entrégala al Guardia Tito' : (q => q && q.n > yo.mis.p ? '¡Muy bien! ' + (q.n - yo.mis.p === 1 ? 'Falta 1' : 'Faltan ' + (q.n - yo.mis.p)) + ' para tu premio' : 'Completa la misión: la recompensa llega sola')(yo.mis && MISIONES[yo.mis.i])), hecho: () => (yo.mis && yo.mis.i >= 1) },
];
const tuto = { i: -1, x0: 0, k0: 0, usoHab: false, clave: '' };
function pintarTutorial() {
  const el = $('consejo');
  if (TACTIL && tuto.i >= 0) { const pa = TUTORIAL[tuto.i]; if (!pa || pa.id !== 'atacar') ponClase($('t-atk'), 'tuto-pulso', false); if ((!pa || pa.id !== 'mover') && $('t-joy')) ponClase($('t-joy'), 'tuto-pulso', false); }   // fuera del paso de atacar, sin latido
  { const pa = TUTORIAL[tuto.i], a0 = $('acciones') && $('acciones').firstElementChild; if (a0 && (!pa || pa.id !== 'habilidad')) ponClase(a0, 'tuto-pulso', false); }   // fuera del paso de habilidad, sin latido
  if (!yo || !yo.clase || yo.nivel > 6 || $('m-clase').classList.contains('on')) { ponCss(el, 'display', 'none'); ponClase($('hud'), 'tuto', false); return; }
  const clave = 'dq_tuto_' + (yo.ck || yo.pid || '');
  if (tuto.clave !== clave) {
    tuto.clave = clave;
    let i = 0; try { i = +(localStorage.getItem(clave) || 0); } catch (e) {}
    tuto.i = i; tuto.x0 = P.x; tuto.k0 = yo.kills || 0; tuto.usoHab = false;
  }
  const paso = TUTORIAL[tuto.i];
  if (!paso) { ponCss(el, 'display', 'none'); ponClase($('hud'), 'tuto', false); return; }
  if (paso.hecho(tuto)) {
    tuto.i++; tuto.x0 = P.x; tuto.k0 = yo.kills || 0;
    try { localStorage.setItem(clave, String(tuto.i)); } catch (e) {}
    // Embudo (una vez por sesion): aqui 'paso' es el consejo, asi que va directo a window.dqPaso.
    const pe = paso.id === 'habilidad' ? 't_hab' : tuto.i === TUTORIAL.length ? 't_fin' : '';
    if (pe) { try { if (window.dqPaso) window.dqPaso(pe, 'classic'); } catch (er) {} }
    // Recien entregada la primera mision: ahora si se ofrece ORIGINS (una vez).
    if (tuto.i === TUTORIAL.length) setTimeout(mostrarNuevo3d, 5000);
    sfx('moneda', .3);
    { const a0 = $('acciones') && $('acciones').firstElementChild; if (a0) ponClase(a0, 'tuto-pulso', false); }
    return;
  }
  ponCss(el, 'display', 'block'); ponClase($('hud'), 'tuto', true);
  // Movil: el boton de ataque late mientras toca aprender a atacar.
  if (TACTIL) ponClase($('t-atk'), 'tuto-pulso', paso.id === 'atacar');
  if (TACTIL && $('t-joy')) ponClase($('t-joy'), 'tuto-pulso', paso.id === 'mover');   // v440: el joystick late en el primer paso
  { const a0 = $('acciones') && $('acciones').firstElementChild; if (a0) ponClase(a0, 'tuto-pulso', paso.id === 'habilidad'); }
  ponTxt(el, sinEmoji(paso.txt()) + '  (' + (tuto.i + 1) + '/' + TUTORIAL.length + ')');
}

// Mundo abierto: caminar contra el borde de una zona pasa a la siguiente
// por su portal, sin tener que pararse a pulsar "entrar".
// Tras cada viaje hay que soltar la direccion: si no, al llegar junto al
// portal de vuelta (pueblo ↔ bosque) se rebotaba entre los dos mapas. En
// las mazmorras no: alejarse a la izquierda te sacaba sin querer.
let bordeT = 0, bordeSoltar = false;
function viajePorBorde(izq, der) {
  const mp = MAPAS[mapaId];
  if (!izq && !der) { bordeSoltar = false; return; }
  // Solo en zonas de caza: en el pueblo los bordes son portales a zonas de
  // nivel alto (Acantilados 55-60) y caminar hasta el final te metia ahi.
  if (bordeSoltar || instancia || mp.instancia || castYo || P.muerto || performance.now() - bordeT < 1200) return;
  const enBorde = (izq && P.x <= 16) || (der && P.x >= mp.ancho - 16);
  if (!enBorde) return;
  const i = mp.portales.findIndex(p => p.a && !p.buscador && !p.fin && !p.oculto && Math.abs(p.x - P.x) < 85);
  if (i < 0) return;
  bordeT = performance.now();
  const dest = MAPAS[mp.portales[i].a];
  if (dest && dest.nv && yo.nivel < dest.nv[0] - 5) { bordeSoltar = true; errorRojo(`${dest.nombre}: zona de nivel ${dest.nv[0]}-${dest.nv[1]}. Para entrar igual, usa su portal (E).`); return; }
  enviarPos(true); mandar({ t: 'portal', i, borde: 1 });
}

// Barra de XP: la parte de descanso se ve en azul por delante de la tuya.
function pintarDescanso() {
  const b = $('bxp');
  let d = b.querySelector('b');
  if (!d) { d = document.createElement('b'); d.className = 'desc'; b.appendChild(d); }
  if (!yo || !yo.xpSig) return;
  const ini = Math.min(100, yo.xp / yo.xpSig * 100);
  const w = Math.min(100 - ini, (yo.descanso || 0) / yo.xpSig * 100);
  ponCss(d, 'left', ini + '%');
  ponCss(d, 'width', Math.max(0, w) + '%');
  b.title = 'Experiencia: ' + yo.xp.toLocaleString('es', { useGrouping: 'always' }) + ' / ' + yo.xpSig.toLocaleString('es', { useGrouping: 'always' }) + ((yo.descanso || 0) > 0 ? ' · 😴 descanso: +' + yo.descanso.toLocaleString('es', { useGrouping: 'always' }) + ' XP (cazas al doble)' : '');
}

// ── RECOLECCION Y ARTESANIA ──
// Plantas y vetas de la zona (el servidor dice cuando vuelve a estar lista
// cada una para ti) y la ventana de la Artesana Lila.
let nodos = [];
[...new Set(['I_Leaf', 'I_Rock01', 'I_Crystal01', 'I_GoldCoin', 'Ac_Medal01', 'P_Green01', 'I_FishTail', ...Object.values(MATERIALES).map(m => m.icono)])].forEach(k => cargar('ico_' + k, A + 'items/equipo/' + k + '.png'));
function recibirNodos(l) { const t = performance.now(); nodos = (l || []).map(n => ({ ...n, listo: t + (n.en || 0) })); }
function nodoCercano() {
  for (const n of nodos) if (Math.abs(P.x - n.x) < 55) return { tipo: 'nodo', n };
  return null;
}
// ── VASIJAS ROMPIBLES (v438) ──
// Cántaros de barro en el suelo de las zonas: se rompen con el golpe de
// siempre. Todo lo decide el servidor (functions/mmo/vasijas.js); aquí solo
// se dibujan (posiciones de mmo/js/vasijas2d.js) y se festeja al romperlas.
const VASD = { MAPAS, SUELO, nodosDe, pesqueroDe, vecinosDe };
let vasRotas = {}, vasMapa = '';      // vasRotas: i -> momento (performance.now) en que vuelve entera
const VAS_COL = [['#b4532a', '#6e2d12', '#e9a56b'], ['#c58a2e', '#7a5214', '#f2cf7c'], ['#8f3b3b', '#552020', '#d98a7a']];
const vasSpr = [];
function spriteVasija(n) {
  if (vasSpr[n]) return vasSpr[n];
  const c = document.createElement('canvas'); c.width = 24; c.height = 28;
  const x = c.getContext('2d'), [b, o, l] = VAS_COL[n];
  x.fillStyle = o; x.beginPath(); x.ellipse(12, 18, 11, 9.5, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = b; x.beginPath(); x.ellipse(12, 17.5, 10, 8.5, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = o; x.fillRect(7, 4, 10, 7); x.fillStyle = b; x.fillRect(8, 5, 8, 6);
  x.fillStyle = o; x.fillRect(5, 1, 14, 4); x.fillStyle = l; x.fillRect(6, 1, 12, 2);
  x.fillStyle = 'rgba(0,0,0,.28)'; x.beginPath(); x.ellipse(13.5, 20, 8, 5.5, 0, 0, Math.PI); x.fill();
  x.fillStyle = '#f3e6cc'; for (let k = 0; k < 5; k++) x.fillRect(4 + k * 3.6, 14 + (k % 2) * 2, 2, 2);
  x.fillStyle = o; x.fillRect(3, 19, 18, 1);
  x.globalAlpha = .75; x.fillStyle = l; x.fillRect(5, 11, 2, 6); x.fillRect(9, 6, 1, 4);
  return (vasSpr[n] = c);
}
function recibirVasijas(m) {
  const ahora = performance.now();
  if (m.t === 'vas') {
    vasMapa = m.mapa; vasRotas = {};
    for (const [i, ms] of m.l) vasRotas[i] = ahora + ms;
  } else if (m.t === 'vasR') {
    const l = vasijasDe(mapaId, VASD);
    for (const i of m.l) {
      vasRotas[i] = ahora + m.ms;
      const v = l.find(q => q.i === i);
      if (!v) continue;
      const C = VAS_COL[i % 3];
      for (let k = 0; k < 12; k++) particula(v.x + (Math.random() - .5) * 14, v.y - 10 - Math.random() * 12, k % 3 ? C[0] : C[2], 3);
    }
    if (m.p === miId) sacudir = Math.max(sacudir, 2);
    tono('vasija');
  } else if (m.t === 'vasO') {
    if (m.oro) {
      for (let k = 0; k < Math.min(5, 1 + Math.floor(m.oro / 20)); k++) monedas.push({ x: m.x, y: m.y - 10, vx: (Math.random() - .5) * 4, vy: -3 - Math.random() * 2, t: 0 });
      flotante(m.x, m.y - 34, '+' + m.oro + ' oro', '#ffe600', 9);
      sfx('moneda', .3);
    }
    if (m.poc) flotante(m.x, m.y - 48, '+' + m.poc + ' poción', '#ff6b9d', 9);
    if (m.fin) aviso('🏺 Ya rompiste muchas vasijas hoy: se siguen rompiendo, pero el oro vuelve mañana.', 'ok');
  }
}
// ── MUNDO VIVO (v462) ──
// 1) Lluvia de estrellas: el servidor (functions/mmo/estrellas2d.js) decide donde caen y paga el oro. Aqui se
//    dibujan cayendo, brillan en el suelo y se piden solas al pasar cerca ({ t: 'estr', id }).
let lluvia = null;   // { mapa, fin, l: [{ i, x, y, t0, pide }], n, max }
function recibirLluvia(m) {
  const ahora = performance.now();
  if (m.t === 'lluvia') {
    if (!m.on) { lluvia = null; return; }
    const ya = lluvia && lluvia.mapa === m.mapa ? lluvia : null;
    lluvia = { mapa: m.mapa, fin: ahora + (m.ms || 0), n: ya ? ya.n : 0, max: ya ? ya.max : 0,
      l: (m.l || []).map(([i, x, y], k) => ({ i, x, y, t0: ya ? 0 : ahora + k * 140, pide: 0 })) };
    return;
  }
  if (!lluvia) return;
  const e = lluvia.l.find(x => x.i === m.id);
  if (e) {
    for (let k = 0; k < (ligero ? 5 : 12); k++) particula(e.x, e.y - 10, k % 2 ? '#ffe680' : '#ffffff', 2.4);
    flotante(e.x, e.y - 30, '+' + m.oro + ' oro', '#ffd84a', 11);
    lluvia.l = lluvia.l.filter(x => x !== e);
  }
  lluvia.n = m.n; lluvia.max = m.max;
  sfx('moneda', .35);
  if (m.n >= m.max) aviso('🌠 Recogiste todas las estrellas que podías de esta lluvia.', 'ok', 4000);
}
function dibujarLluvia() {
  if (!lluvia || lluvia.mapa !== mapaId) return;
  const ahora = performance.now();
  if (ahora > lluvia.fin) { lluvia = null; return; }
  for (const e of lluvia.l) {
    const x = e.x - camX;
    const k = Math.min(1, Math.max(0, (ahora - e.t0) / 900));   // 0 → 1 mientras cae
    if (k <= 0) continue;
    if (x > -30 && x < VW + 30) {
      const y = (k < 1 ? -OY - 40 + (e.y + OY + 40) * k * k : e.y - 12 + Math.sin(ahora / 300 + e.i) * 3);
      if (k < 1) { g.strokeStyle = 'rgba(255,230,128,.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 18 * (1 - k) - 10, y - 30); g.lineTo(x, y); g.stroke(); }
      const r = 7 + Math.sin(ahora / 200 + e.i) * 1.2;
      g.globalAlpha = .35; g.fillStyle = '#ffe680'; g.beginPath(); g.arc(x, y, r * 2.2, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
      g.fillStyle = '#fff3b0'; g.beginPath();
      for (let p = 0; p < 10; p++) { const a = -Math.PI / 2 + p * Math.PI / 5, rr = p % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
      g.closePath(); g.fill(); g.strokeStyle = '#e0a800'; g.lineWidth = 1; g.stroke();
    }
    // Al pasar cerca se pide sola (el servidor revisa la distancia).
    if (k >= 1 && !P.muerto && Math.abs(P.x - e.x) < 46 && Math.abs(P.y - e.y) < 80 && ahora - e.pide > 1500 && (!lluvia.max || lluvia.n < lluvia.max)) { e.pide = ahora; enviarPos(true); mandar({ t: 'estr', id: e.i }); }
  }
  // Rotulo arriba con el tiempo que queda
  const s = Math.ceil((lluvia.fin - ahora) / 1000);
  const txt = '🌠 Lluvia de estrellas · ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + (lluvia.max ? ' · ' + lluvia.n + '/' + lluvia.max : '');
  g.font = 'bold 11px system-ui, sans-serif'; g.textAlign = 'center';
  const w = g.measureText(txt).width + 18;
  g.fillStyle = 'rgba(20,16,40,.72)'; g.beginPath(); g.roundRect ? g.roundRect(VW / 2 - w / 2, -OY + 44, w, 20, 10) : g.rect(VW / 2 - w / 2, -OY + 44, w, 20); g.fill();
  g.fillStyle = '#ffe680'; g.fillText(txt, VW / 2, -OY + 58);
}
// 1b) Caravana del mercader (v464): el servidor (functions/mmo/caravana2d.js) la mueve, decide su vida y paga.
//     Aqui solo se dibuja (carreta, llama y mercader) suavizando entre estados.
let caravana = null;   // { mapa, x, xv, x1, hp, max, para, fin }
function recibirCaravana(m) {
  if (!m.on) {
    if (caravana && m.mapa === mapaId && caravana.mapa === mapaId) {
      for (let k = 0; k < (ligero ? 6 : 16); k++) particula(caravana.xv, SUELO - 30, m.fin === 'llego' ? (k % 2 ? '#ffd84a' : '#a3e635') : '#9ca3af', 3);
    }
    caravana = null; return;
  }
  const ya = caravana && caravana.mapa === m.mapa ? caravana : null;
  caravana = { mapa: m.mapa, x: m.x, xv: ya ? ya.xv : m.x, x0: m.x0 != null ? m.x0 : m.x, x1: m.x1, hp: m.hp, max: m.max, para: !!m.para, fin: performance.now() + (m.ms || 0), golpe: ya && m.hp < ya.hp ? performance.now() : (ya ? ya.golpe : 0) };
}
function dibujarCaravana() {
  const cv = caravana;
  if (!cv || cv.mapa !== mapaId) return;
  const ahora = performance.now();
  cv.xv += (cv.x - cv.xv) * 0.08;
  const x = cv.xv - camX, y = SUELO;
  if (x > -140 && x < VW + 140) {
    const rueda = cv.xv / 14, paso = cv.para ? 0 : Math.sin(ahora / 160);
    const sac = ahora - cv.golpe < 200 ? (Math.random() - .5) * 4 : 0;
    g.save(); g.translate(x + sac, y);
    // sombra
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(10, 2, 70, 6, 0, 0, Math.PI * 2); g.fill();
    // carreta: caja de madera con toldo a rayas andinas
    g.fillStyle = '#7c4a21'; g.fillRect(-44, -34, 70, 22);
    g.fillStyle = '#5b3416'; g.fillRect(-44, -16, 70, 4);
    const rayas = ['#b4532a', '#e3b25b', '#0f766e', '#b4532a', '#e3b25b'];
    for (let i = 0; i < 5; i++) { g.fillStyle = rayas[i]; g.beginPath(); g.moveTo(-46 + i * 14.8, -34); g.lineTo(-46 + (i + 1) * 14.8, -34); g.lineTo(-40 + (i + 1) * 13, -58 + Math.abs(i - 2) * 2); g.lineTo(-40 + i * 13, -58 + Math.abs(i - 2.5) * 2); g.closePath(); g.fill(); }
    // sacos y vasijas encima
    g.fillStyle = '#d6b27a'; g.beginPath(); g.ellipse(-30, -36, 7, 5, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#c2410c'; g.beginPath(); g.ellipse(14, -38, 5, 7, 0, 0, Math.PI * 2); g.fill();
    // ruedas que giran
    for (const rx of [-30, 14]) {
      g.save(); g.translate(rx, -8); g.rotate(rueda);
      g.strokeStyle = '#3b2410'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 9, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 2; for (let r = 0; r < 4; r++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(r * Math.PI / 2) * 9, Math.sin(r * Math.PI / 2) * 9); g.stroke(); }
      g.restore();
    }
    // vara hacia la llama
    g.strokeStyle = '#5b3416'; g.lineWidth = 3; g.beginPath(); g.moveTo(26, -20); g.lineTo(46, -24); g.stroke();
    // llama (cuerpo, cuello largo, orejas, patas que caminan)
    g.fillStyle = '#f5efe3';
    g.beginPath(); g.ellipse(58, -28, 15, 9, 0, 0, Math.PI * 2); g.fill();
    g.fillRect(66, -56, 7, 28);
    g.beginPath(); g.ellipse(73, -56, 8, 5, 0, 0, Math.PI * 2); g.fill();
    g.fillRect(66, -66, 2, 8); g.fillRect(70, -66, 2, 8);
    g.fillStyle = '#b4532a'; g.fillRect(48, -34, 18, 5);   // manta
    g.fillStyle = '#e3b25b'; g.fillRect(48, -30, 18, 2);
    g.fillStyle = '#222'; g.fillRect(75, -58, 2, 2);
    g.strokeStyle = '#e8e0cf'; g.lineWidth = 3;
    for (const [px, k] of [[48, 1], [52, -1], [64, -1], [68, 1]]) { g.beginPath(); g.moveTo(px, -21); g.lineTo(px + paso * 3 * k, 0); g.stroke(); }
    // mercader sentado (sombrero de ala ancha)
    g.fillStyle = '#1e3a8a'; g.fillRect(-4, -50, 10, 14);
    g.fillStyle = '#e0b48a'; g.beginPath(); g.arc(1, -55, 5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#3b2410'; g.fillRect(-7, -60, 16, 3); g.fillRect(-3, -66, 8, 6);
    g.restore();
    // vida y nombre
    const bw = 90, fr = Math.max(0, cv.hp / cv.max);
    g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x - bw / 2 + 10, y - 84, bw, 7);
    g.fillStyle = fr > .5 ? '#22c55e' : fr > .25 ? '#f59e0b' : '#ef4444'; g.fillRect(x - bw / 2 + 11, y - 83, (bw - 2) * fr, 5);
    g.font = 'bold 10px system-ui, sans-serif'; g.textAlign = 'center';
    g.fillStyle = '#fff3b0'; g.fillText(cv.para ? '¡La asaltan!' : 'Caravana del mercader', x + 10, y - 89);
  }
  // Rotulo arriba: avance, vida y flecha si esta fuera de pantalla
  const av = Math.round(Math.max(0, Math.min(1, (cv.x - cv.x0) / Math.max(1, cv.x1 - cv.x0))) * 100);
  const lejos = x < -140 ? ' ◀' : x > VW + 140 ? ' ▶' : '';
  const txt = '🦙 Protege la caravana · ' + av + '% del camino · vida ' + Math.round(cv.hp / cv.max * 100) + '%' + lejos;
  g.font = 'bold 11px system-ui, sans-serif'; g.textAlign = 'center';
  const w = g.measureText(txt).width + 18, ty = -OY + (lluvia && lluvia.mapa === mapaId ? 68 : 44);
  g.fillStyle = 'rgba(15,42,30,.78)'; g.beginPath(); g.roundRect ? g.roundRect(VW / 2 - w / 2, ty, w, 20, 10) : g.rect(VW / 2 - w / 2, ty, w, 20); g.fill();
  g.fillStyle = cv.para ? '#fca5a5' : '#bef264'; g.fillText(txt, VW / 2, ty + 14);
}
// 2) Aldea viva: aldeanos que pasean y conversan, y gallinas que picotean. Solo se dibujan (no son del servidor);
//    salen igual para todos porque dependen de la hora. Te saludan por tu nombre al pasar.
const ALDEANOS = [
  { hoja: 'goblin_peasant', x0: 300, r: 160, v: .13, f: ['¡Qué rica la chicha de hoy!', '¿Viste al jefe del Coliseo?', 'Dicen que hay un Cuy Dorado...', 'Mi abuela vio un dragón.'] },
  { hoja: 'goblin_normal', x0: 1300, r: 200, v: .1, f: ['¡A cazar se ha dicho!', 'Las cavernas dan miedo de noche.', 'Necesito más pociones.', '¿Vas a la Torre?'] },
  { hoja: 'goblin_mage', x0: 2050, r: 150, v: .09, f: ['Las runas brillan hoy.', 'Busco ingredientes raros.', '¡Cuidado con el Bosque Nocturno!'] },
  { hoja: 'goblin_peasant', x0: 2600, r: 220, v: .12, f: ['Vendí todo mi maíz.', '¡Hoy hay Hora Feliz!', 'Mi gallina se escapó otra vez.'] },
];
const GALLINAS = [430, 470, 1520, 1560, 2380];
const _saludo = new Map();
function dibujarAldea(mp) {
  if (mapaId !== 'pueblo' || ligero) return;
  const t = performance.now() / 1000, ancho = mp.ancho || 3000;
  ALDEANOS.forEach((a, i) => {
    const hoja = HOJAS[a.hoja]; if (!hoja) return;
    // Pasea con pausas: la fase lenta decide si anda o se queda charlando.
    const fase = t * a.v + i * 1.7, anda = Math.sin(fase * 2.3) > -.35;
    const px = Math.max(80, Math.min(ancho - 80, a.x0 + Math.sin(fase) * a.r)), dir = Math.cos(fase) >= 0 ? 1 : -1;
    const x = px - camX;
    if (x < -60 || x > VW + 60) return;
    sombra(x, SUELO, 16);
    const col = hoja.mov[1] + (anda ? Math.floor(frame / 8) % hoja.mov[2] : 0);
    const cerca = Math.abs(P.x - px) < 90;
    dibujarHoja(a.hoja, hoja, hoja.mov[0], col, 50, x, SUELO, anda ? dir : (P.x > px ? 1 : -1), 1, null, false);
    // Globo: te saluda al pasar (una vez cada 25 s) o comenta algo de vez en cuando.
    const ult = _saludo.get(i) || 0;
    if (cerca && yo && t - ult > 25) _saludo.set(i, t);
    let txt = null;
    if (t - (_saludo.get(i) || -99) < 3) txt = '¡Hola, ' + (yo ? yo.nombre : 'duende') + '!';
    else if (!anda && Math.floor(t / 4 + i) % 3 === 0) txt = a.f[Math.floor(t / 12 + i) % a.f.length];
    if (txt) burbuja(x, SUELO - 58, txt);
  });
  GALLINAS.forEach((gx, i) => {
    const px = gx + Math.sin(t * .4 + i * 2) * 30, x = px - camX;
    if (x < -20 || x > VW + 20) return;
    // Huye un poco si pasas corriendo al lado.
    const huye = Math.abs(P.x - px) < 40 ? Math.sign(px - P.x) * 14 : 0, cx = x + huye;
    const pica = Math.sin(t * 5 + i * 3) > .6, d = Math.cos(t * .4 + i * 2) >= 0 ? 1 : -1, y = SUELO;
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(cx, y, 7, 2, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#f4efe6'; g.beginPath(); g.ellipse(cx, y - 7, 7, 5.5, 0, 0, Math.PI * 2); g.fill();          // cuerpo
    g.beginPath(); g.ellipse(cx - d * 6, y - 9, 3, 4, 0, 0, Math.PI * 2); g.fill();                           // cola
    const hx = cx + d * (pica ? 7 : 5), hy = y - (pica ? 5 : 13);
    g.beginPath(); g.arc(hx, hy, 3.2, 0, Math.PI * 2); g.fill();                                              // cabeza
    g.fillStyle = '#e23b3b'; g.fillRect(hx - 1, hy - 5, 3, 2.5);                                              // cresta
    g.fillStyle = '#f2a93b'; g.fillRect(hx + d * 2.5 - (d < 0 ? 2 : 0), hy - .5, 2.5, 1.5);                   // pico
    g.fillStyle = '#111'; g.fillRect(hx + d * 1, hy - 1.5, 1, 1);
    g.fillStyle = '#f2a93b'; g.fillRect(cx - 2, y - 2, 1, 2); g.fillRect(cx + 2, y - 2, 1, 2);                // patas
  });
}

function dibujarVasijas() {
  if (vasMapa !== mapaId) return;
  const l = vasijasDe(mapaId, VASD);
  if (!l.length) return;
  const ahora = performance.now();
  for (const v of l) {
    const x = Math.round(v.x - camX);
    if (x < -30 || x > VW + 30) continue;
    const h = vasRotas[v.i] || 0;
    if (h > ahora) {   // pedazos en el suelo hasta que vuelva
      const C = VAS_COL[v.i % 3];
      g.fillStyle = C[1]; g.fillRect(x - 9, v.y - 3, 5, 3); g.fillRect(x + 4, v.y - 2, 6, 2);
      g.fillStyle = C[0]; g.fillRect(x - 2, v.y - 4, 4, 4);
      continue;
    }
    const sp = spriteVasija(v.i % 3), vuelta = ahora - h, e = h && vuelta < 300 ? .5 + .5 * vuelta / 300 : 1;
    g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x - 10, v.y - 2, 20, 3);
    g.drawImage(sp, x - 12 * e, v.y + 1 - 28 * e, 24 * e, 28 * e);
  }
}

// Plantas y vetas pintadas (Gemini, dic-2026): assets/items/nodos/nodo_<tipo>.png; sin la imagen, el icono flotante de siempre.
const SPR_NODO = {};
const sprNodo = t => SPR_NODO[t] || (SPR_NODO[t] = Object.assign(new Image(), { decoding: 'async', src: A + 'items/nodos/nodo_' + t + '.png' }));
function dibujarNodos() {
  const ahora = performance.now();
  // En zonas de Nv 30+ las plantas dan Flor de Luna y las vetas Mithril (profesiones.js): se ven distintas.
  const alta = ((MAPAS[mapaId] || {}).nv || [1])[0] >= 30;
  for (const n of nodos) {
    const x = n.x - camX;
    if (x < -30 || x > VW + 30) continue;
    const listo = ahora >= n.listo;
    const vis = alta ? (n.tipo === 'hierba' ? 'flor' : 'mithril') : n.tipo;
    const img = IMG['ico_' + MATERIALES[n.tipo].icono], spr = sprNodo(vis);
    // Sin 'lighter' (mezcla cara en el movil) ni save/restore por nodo.
    if (listo) {
      g.globalAlpha = .25 + Math.sin(frame * .08 + n.i) * .1;
      g.fillStyle = alta ? '#7dd3fc' : n.tipo === 'hierba' ? '#4ade80' : '#fdba74';
      g.beginPath(); g.ellipse(x, SUELO - 10, 18, 7, 0, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = listo ? 1 : .3;
    if (spr && spr.naturalWidth) { const h = n.tipo === 'hierba' ? 34 : 30, w = spr.naturalWidth * h / spr.naturalHeight; g.drawImage(spr, Math.round(x - w / 2), SUELO - h + 2, w, h); }
    else if (img && img.naturalWidth) g.drawImage(img, x - 12, SUELO - 26 + (listo ? Math.sin(frame * .05 + n.i) * 1.5 : 0), 24, 24);
  }
  g.globalAlpha = 1;
}
function abrirArtesana() {
  if (!yo) return;
  const mat = yo.mat || {};
  let h = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;margin-bottom:10px">' +
    Object.entries(MATERIALES).map(([k, m]) => `<span style="display:flex;align-items:center;gap:4px;font:12px/1.3 var(--sans);color:var(--txt2)"><img src="${A}items/equipo/${m.icono}.png" style="width:22px;height:22px;image-rendering:pixelated">${esc(m.nombre)}: ${mat[k] || 0}</span>`).join('') + '</div>';
  for (const r of RECETAS) {
    if (r.solo3d) continue;   // sus vasos se toman en ORIGINS
    const pide = Object.entries(r.pide).map(([k, n]) => `<span style="color:${(mat[k] || 0) >= n ? 'var(--ok)' : 'var(--err)'}">${n} ${esc(MATERIALES[k].nombre)}</span>`).join(' + ');
    const puede = Object.entries(r.pide).every(([k, n]) => (mat[k] || 0) >= n);
    h += tarjeta(`<img src="${A}${r.dir || 'items/equipo/'}${r.icono}.png">`, esc(r.nombre), esc(r.desc) + '<br>' + pide,
      `<button class="btn" data-receta="${r.id}" ${puede ? '' : 'disabled'}>Fabricar</button>`);
  }
  // Runas: mejoras permanentes de nivel alto (+2% por rango).
  h += `<p style="font:600 13px var(--sans);color:var(--txt);margin:12px 0 6px">Runas permanentes${yo.nivel < RUNA_NIVEL ? ` <span style="color:var(--warn)">(desde Nv ${RUNA_NIVEL})</span>` : ''}</p>`;
  for (const [id, ru] of Object.entries(RUNAS)) {
    const r = (yo.runas || {})[id] || 0;
    let det = r ? `Rango ${r}/${RUNA_MAX}: +${Math.round(r * RUNA_PCT * 100)}% de ${ru.desc}.` : `Sin grabar (hasta +${Math.round(RUNA_MAX * RUNA_PCT * 100)}% de ${ru.desc}).`;
    let acc = '<span class="precio" style="color:var(--ok)">✓ Máxima</span>';
    if (r < RUNA_MAX) {
      const cos = costoRuna(id, r + 1);
      const pide = Object.entries(cos.mat).map(([k, n]) => `<span style="color:${(mat[k] || 0) >= n ? 'var(--ok)' : 'var(--err)'}">${n} ${esc(MATERIALES[k].nombre)}</span>`).join(' + ')
        + ` + <span style="color:${yo.oro >= cos.oro ? 'var(--ok)' : 'var(--err)'}">🪙 ${cos.oro.toLocaleString('es', { useGrouping: 'always' })}</span>`;
      const puede = yo.nivel >= RUNA_NIVEL && yo.oro >= cos.oro && Object.entries(cos.mat).every(([k, n]) => (mat[k] || 0) >= n);
      det += `<br>Rango ${r + 1} (+${Math.round((r + 1) * RUNA_PCT * 100)}%): ${pide}`;
      acc = `<button class="btn" data-runa="${id}" ${puede ? '' : 'disabled'}>Grabar</button>`;
    }
    h += tarjeta(`<img src="${A}items/equipo/${ru.icono}.png">`, esc(ru.nombre), det, acc);
  }
  h += '<p style="margin-top:8px;font-size:12px;color:var(--txt2)">Plantas y vetas: en cada zona, reaparecen a los 5 min. Pescado: pesqueros del pueblo y de cada zona (80 capturas al día). Cristal Arcano: al recoger o refinando 8 minerales. Flor de Luna y Mithril: zonas Nv 30+. Esencia Abisal: jefes de mazmorra de Nv 40+ (el doble en la banda).</p>';
  const ven = $('arte-lista').closest('.ventana'), sc = ven ? ven.scrollTop : 0, scl = $('arte-lista').scrollTop;
  $('arte-lista').innerHTML = h;
  $('arte-lista').querySelectorAll('[data-receta]').forEach(b => b.onclick = () => { sfx('moneda', .4); mandar({ t: 'fabricar', id: b.dataset.receta }); });
  $('arte-lista').querySelectorAll('[data-runa]').forEach(b => b.onclick = () => { sfx('moneda', .5); mandar({ t: 'runa', id: b.dataset.runa }); });
  abrir('m-arte');
  // Al recibir "yo" se repinta: que no salte arriba (las runas van al final).
  if (ven) ven.scrollTop = sc;
  $('arte-lista').scrollTop = scl;
}

// ── BESTIARIO ──
// Premio fisico: un litro de chicha morada (functions/mmo/chicha.js).
// Cada reclamo con su código y, si sigue abierto, el botón de WhatsApp con el mensaje ya escrito.
function cajaReclamos(ch) {
  return (ch.rcl || []).map(r => {
    const que = r.meta === 'nv60' ? r.l + ' litros de nivel ' + CHICHA.nv60 : r.meta.toLocaleString('es', { useGrouping: 'always' }) + ' puntos';
    if (r.estado === 'enviado') return `<div class="mis-caja" style="text-align:center;font-size:12px"><b style="color:var(--ok)">Tu chicha ya va en camino</b> (#${esc(r.id)} · ${que})</div>`;
    if (r.estado === 'rechazado') return `<div class="mis-caja" style="text-align:center;font-size:12px">Tu reclamo #${esc(r.id)} (${que}) no se pudo completar${r.motivo ? ': ' + esc(r.motivo) : ''}.</div>`;
    return `<div class="mis-caja" style="text-align:center"><p style="font-size:12px;color:var(--txt2)">Tu código de reclamo (${que})</p><p style="font-size:22px;color:var(--oro);margin:4px 0">#${esc(r.id)}</p>${r.meta === 'nv60' && ch.q60 && ch.q60.id === r.id ? `<p style="font-size:12px;color:var(--txt2)">Puesto ${ch.q60.p} de ${ch.q60.n} en la revisión${r.cola && r.me ? ' · cupo lleno: envío estimado para ' + mesChicha(r.me) : r.me ? ' · cupo de ' + mesChicha(r.me) : ''}.</p>` : ''}${r.coord ? '<p style="font-size:12px;color:var(--ok)">Envío ya coordinado con el equipo.</p>' : ''}${r.cl ? `<details id="cl-${esc(r.id)}" style="margin:8px 0"><summary style="cursor:pointer;font-weight:700;padding:12px 0">Ver mi clave de entrega</summary><p style="font-size:20px;color:var(--oro);letter-spacing:2px;margin:4px 0;user-select:text;-webkit-user-select:text">${esc(r.cl)}</p><p style="font-size:12px;color:var(--txt2)">Te la pedimos por WhatsApp antes de tomar tu dirección. Es solo para el ${CHICHA.whatsappVer}: no se la des a nadie más, ni la muestres en capturas o en el chat. Si otro número te la pide, es una estafa.</p></details>` : ''}<a class="btn" data-wa href="${esc(waChicha(r.id, yo.nombre || 'duende', r.l))}" target="_blank" rel="noopener" style="display:block;margin:8px 0;text-decoration:none;background:#25d366;border-color:#25d366;color:#fff">Coordinar el envío por WhatsApp</a><p style="font-size:12px;color:var(--txt2)">Al ${CHICHA.whatsappVer}, con tu código y tu nombre de duende. El equipo revisa y aprueba cada reclamo a mano. Envío gratis: no hay nada que pagar.</p></div>`;
  }).join('');
}
// Lo que falta de tiempo para los litros de Nv 60: «3 días y 5 h» (vacío si ya lo cumple). Mismos requisitos que chicha.js.
function falta60(ch) {
  const fd = Math.max(0, CHICHA.dias60 - (ch.dj || 0)), fh = Math.max(0, Math.round(CHICHA.min60 / 60) - Math.floor((ch.mj || 0) / 60));
  return [fd ? fd + (fd === 1 ? ' día' : ' días') : '', fh ? fh + ' h' : ''].filter(Boolean).join(' y ');
}
// Texto del HUD: «¡Reclama!» solo cuando el servidor lo aceptaría.
function textoHudChicha() {
  const ch = yo.chicha || {}, est = ch.q60 && ch.q60.estado, L = CHICHA.litros60, N = CHICHA.nv60;
  if ((ch.rec || []).includes('nv60')) return est === 'rechazado' ? `🥤 Reclamo de ${L} L no aprobado` : est === 'enviado' ? `🥤 ${L} L de chicha en camino ✓` : `🥤 ${L} L de chicha reclamados ✓`;
  if (yo.nivel < N) return `🥤 Nv ${N} = ${L} L de chicha morada real (${yo.nivel}/${N})`;
  if (!TG && soyInvitado) return `🥤 Nv ${N} ✓ · para reclamar, crea tu cuenta`;
  const f = falta60(ch);
  return f ? `🥤 Nv ${N} ✓ · te falta jugar ${f}` : `🥤 ¡Reclama tus ${L} L de chicha!`;
}
function pintarChicha() {
  // Cada 'yo' o 'yoC' repinta la mochila: la clave que el jugador está leyendo sigue abierta.
  const claveAbierta = [...$('inv-lista').querySelectorAll('details[id^="cl-"][open]')].map(d => d.id);
  const ch = yo.chicha || { p: 0, hoy: 0, rec: [] };
  const cuenta = TG || !soyInvitado;
  // Rechazado por trampa: el premio sigue en rec (no se puede repetir), pero no se enseña como reclamado.
  const noAprobado = meta => (ch.rcl || []).some(r => r.estado === 'rechazado' && (r.meta === meta || r.meta === CHICHA.antes[CHICHA.niveles.indexOf(meta)]));
  const accHecho = meta => noAprobado(meta) ? '<span class="precio" style="color:var(--warn)">No aprobado</span>' : '<span class="precio" style="color:var(--ok)">✓ Reclamado</span>';
  const accFalta = t => `<span class="precio" style="display:block;white-space:normal;font-size:12px;line-height:1.3;max-width:96px;text-align:right">${t}</span>`;
  // Invitado: el aviso va arriba, con el boton para crear la cuenta aqui mismo (o seguir en Telegram).
  let h = cuenta ? '' : '<div class="seguridad centro" style="margin-top:0;color:var(--txt)">Juegas como invitado: tus cazas no suman puntos de chicha y los premios se reclaman con una cuenta. Si la creas gratis con tu correo, tu duende y tu nivel pasan contigo y desde ahí tus cazas suman.<button class="btn" id="chi-cuenta" style="display:block;width:100%;margin-top:10px">Crear cuenta gratis</button><p style="font-size:12px;color:var(--txt2);margin-top:8px">¿Prefieres Telegram? En «Crear cuenta gratis» pide tu código de «Pasar mi duende» y escríbelo allá: sin el código, allá empiezas otro duende.</p><a class="btn" href="https://t.me/duendequest_bot" target="_blank" rel="noopener" style="display:block;margin-top:8px;text-decoration:none;color:#fff">Abrir en Telegram</a></div>';
  h += `<div class="mis-caja" style="margin-top:0;text-align:center"><b style="color:var(--txt);font:600 16px/1.35 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;margin-bottom:0">Chicha morada de verdad, enviada a tu casa</b>
    <p style="font-size:12px;color:var(--txt2);margin-top:4px">Promoción gratuita y opcional: no hay que comprar nada.</p>
    <p style="font-size:12px;margin-top:6px">Cada monstruo que cazas suelta su chicha: <b style="display:inline">1 punto</b>, <b style="display:inline">3</b> si es de tu nivel o más, <b style="display:inline">25</b> un jefe. Desde nivel ${CHICHA.nvPuntos}, hasta ${CHICHA.porDia} puntos al día.</p>
    <p style="font-size:22px;color:var(--oro);margin:8px 0">${ch.p.toLocaleString('es', { useGrouping: 'always' })} puntos</p>
    <p style="font-size:12px;color:var(--txt2)">Hoy: ${ch.hoy}/${CHICHA.porDia}</p></div>`;
  h += cajaReclamos(ch);
  // Requisitos a la vista (los mismos que revisa el servidor en chicha.js).
  {
    const nv = yo.nivel || 1, dj = ch.dj || 0, hj = Math.floor((ch.mj || 0) / 60), si = b => b ? '✅' : '⬜';
    h += `<div class="mis-caja" style="font-size:12px;line-height:1.6"><b style="display:block;color:var(--txt);margin-bottom:2px">Requisitos</b>
      ${si(cuenta)} Cuenta real (no invitado)<br>
      ${si(nv >= CHICHA.nvPuntos)} Puntos desde nivel ${CHICHA.nvPuntos}<br>
      ${si(nv >= CHICHA.nvReclamo)} Reclamar desde nivel ${CHICHA.nvReclamo} y 2 días de personaje<br>
      ${si(nv >= CHICHA.nv60 && dj >= CHICHA.dias60 && hj * 60 >= CHICHA.min60)} ${CHICHA.litros60} litros: nivel ${CHICHA.nv60} + ${CHICHA.dias60} días jugados (${Math.min(dj, CHICHA.dias60)}/${CHICHA.dias60}) + ${Math.round(CHICHA.min60 / 60)} h de juego (${Math.min(hj, Math.round(CHICHA.min60 / 60))}/${Math.round(CHICHA.min60 / 60)})<br>
      📦 Envíos solo en Perú · se coordinan por WhatsApp · el equipo revisa y envía a mano</div>`;
  }
  // El gran premio: 2 litros por llegar a nivel 60 (siempre a la vista).
  {
    const nv = yo.nivel || 1, hecho = (ch.rec || []).includes('nv60'), pct = Math.min(100, Math.round(nv / CHICHA.nv60 * 100));
    const f60 = falta60(ch);
    const acc = hecho ? accHecho('nv60')
      : nv < CHICHA.nv60 ? `<span class="precio">Nv ${nv}/${CHICHA.nv60}</span>` : !cuenta ? accFalta('Falta tu cuenta') : f60 ? accFalta('Te falta jugar ' + f60) : '<button class="btn" data-chicha="nv60">Reclamar</button>';
    h += tarjeta(icoPack('../iconos/ic_chicha'), `Nivel ${CHICHA.nv60}: ${CHICHA.litros60} litros`, `Llega a nivel ${CHICHA.nv60} en este mundo y te llevas ${CHICHA.litros60} litros de chicha morada a tu casa.<div class="mis-barra"><i style="width:${pct}%"></i></div>`, acc);
  }
  for (const meta of CHICHA.niveles) {
    const hecho = (ch.rec || []).includes(meta);
    const pct = Math.min(100, Math.round(ch.p / meta * 100));
    const acc = hecho ? accHecho(meta)
      : ch.p < meta ? `<span class="precio">${pct}%</span>` : !cuenta ? accFalta('Falta tu cuenta') : (yo.nivel || 1) < CHICHA.nvReclamo ? accFalta('Desde Nv ' + CHICHA.nvReclamo) : `<button class="btn" data-chicha="${meta}">Reclamar</button>`;
    h += tarjeta(icoPack('../iconos/ic_chicha'), `${meta.toLocaleString('es', { useGrouping: 'always' })} puntos`, `Un litro de chicha morada peruana enviado a tu casa.<div class="mis-barra"><i style="width:${pct}%"></i></div>`, acc);
  }
  h += `<ul style="padding-left:18px;margin-top:8px;font-size:12px;line-height:1.45;color:var(--txt2)">
    <li>Promoción gratuita: no hay que comprar nada. Los puntos no se compran, no se venden y no se gastan al reclamar.</li>
    <li>Para reclamar: nivel ${CHICHA.nvReclamo}, personaje de 2 días y una cuenta (no invitado). Al reclamar verás tu código y un botón para coordinar el envío por WhatsApp (${CHICHA.whatsappVer}); nunca te pediremos pagos ni contraseñas.</li>
    <li>Envíos desde Perú, revisados uno a uno (las trampas o bots quedan fuera). Hay ${CHICHA.mesMax} litros por puntos al mes: si ya están reclamados, tus puntos te esperan al mes siguiente.</li>
    <li>¿Dudas sobre la chicha? WhatsApp <a href="https://wa.me/51916778731" target="_blank" rel="noopener" style="color:var(--cian)">+51 916 778 731</a>.</li></ul>`;
  h += '<p class="centro" style="font-size:12px;color:var(--txt2);margin-top:10px">🔒 Nunca te pediremos contraseñas<span class="solo-cripto">, frases semilla</span> ni pagos por mensaje privado.</p>';
  $('inv-lista').innerHTML = h;
  claveAbierta.forEach(id => { const d = $(id); if (d) d.open = true; });
  if ($('chi-cuenta')) $('chi-cuenta').onclick = abrirCuenta;
  $('inv-lista').querySelectorAll('[data-chicha]').forEach(b => b.onclick = () => { const es60 = b.dataset.chicha === 'nv60'; if (confirm(`¿Reclamar ${es60 ? `tus ${CHICHA.litros60} litros` : 'tu litro'} de chicha morada? Verás tu código para coordinar el envío por WhatsApp.`)) { mandar({ t: 'chicha', meta: es60 ? 'nv60' : +b.dataset.chicha }); b.disabled = true; } });
  $('inv-lista').querySelectorAll('[data-wa]').forEach(a => a.onclick = e => { try { if (TG && TG.openLink) { e.preventDefault(); TG.openLink(a.href); } } catch (er) {} });
}

function pintarBestiario() {
  const best = yo.best || {};
  const lista = Object.entries(MONSTRUOS).filter(([, m]) => !m.mundial && !m.asedio).sort((a, b) => a[1].nivel - b[1].nivel);
  const vistos = lista.filter(([k]) => best[k]).length;
  let h = `<p class="centro" style="margin-bottom:8px">${vistos} de ${lista.length} monstruos cazados · hitos de ${BESTIARIO_HITOS.join(', ')} con premio de oro</p>`;
  for (const [k, m] of lista) {
    const n = best[k] || 0;
    const sig = BESTIARIO_HITOS.find(x => x > n);
    const i = BESTIARIO_HITOS.indexOf(sig);
    const desc = n ? (sig ? `${n} / ${sig} · próximo premio: ${premioBestiario(m.nivel, i).toLocaleString('es', { useGrouping: 'always' })} oro` : `${n} · ✓ completo`) : (z => `??? · ${z ? 'vive en ' + esc(z[1].nombre || z[0]) : 'sin cazar'} · Nv ${m.nivel}${m.jefe ? ' · jefe' : ''}`)(Object.entries(MAPAS).find(([, mp]) => mp.monstruos && mp.monstruos.includes(k)));
    h += tarjeta(n ? `<canvas data-best="${k}" width="52" height="52"></canvas>` : '<span style="font:700 22px var(--sans);color:var(--txt3)">?</span>', n ? esc(m.nombre) + ` <span style="color:var(--txt2)">Nv ${m.nivel}</span>` : '<span style="color:var(--txt3)">???</span>', desc,
      `<span class="precio" style="font-size:15px;letter-spacing:1px;color:${!sig && n ? 'var(--ok)' : 'var(--oro)'}">${'★'.repeat(BESTIARIO_HITOS.filter(x => x <= n).length)}${'☆'.repeat(BESTIARIO_HITOS.filter(x => x > n).length)}</span>`);
  }
  // Especies de peces (una por pesquero).
  const esp = yo.especies || {};
  h += `<p style="font:600 13px var(--sans);color:var(--txt);margin:14px 0 6px">🐟 Especies de peces · ${Object.keys(esp).length} de ${Object.keys(ESPECIES).length}</p>`;
  for (const [z, nom] of Object.entries(ESPECIES)) {
    const n = esp[z] || 0, mp = MAPAS[z];
    h += tarjeta(icoPack('I_C_Fish', !n), n ? esc(nom) : '<span style="color:var(--txt3)">???</span>',
      n ? `${n} pescado${n === 1 ? '' : 's'} · ${esc(mp.nombre)}` : `Pesca en el pesquero de ${esc(mp.nombre)} (primera vez: +${premioEspecie(z === 'pueblo' ? 1 : mp.nv[0]).toLocaleString('es', { useGrouping: 'always' })} oro)`,
      `<span class="precio" style="color:${n ? 'var(--ok)' : 'var(--txt3)'}">${n ? '✓' : '—'}</span>`);
  }
  $('inv-lista').innerHTML = h;
  $('inv-lista').querySelectorAll('canvas[data-best]').forEach(c => {
    const m = MONSTRUOS[c.dataset.best], hoja = HOJAS[m.hoja];
    pedir('sh_' + m.hoja);
    const img = m.tinte ? tenido('sh_' + m.hoja, m.tinte) : IMG['sh_' + m.hoja];
    if (!img || !(img.naturalWidth || img.width)) return;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    const e = Math.min(46 / hoja.ideal, 70 / hoja.fw);
    x.save(); x.translate(26, 50); if (hoja.izq) x.scale(-1, 1);
    x.drawImage(img, hoja.mov[1] * hoja.fw, hoja.mov[0] * hoja.fh, hoja.fw, hoja.fh, -hoja.fw * e / 2, -hoja.fh * e, hoja.fw * e, hoja.fh * e);
    x.restore();
  });
}

// ── TITULOS / LOGROS ──
function tituloDe(id) { const L = LOGROS.find(x => x.id === id); return L ? L.titulo : ''; }
function pintarLogros() {
  const tienen = yo.logros || [];
  let h = `<p class="centro" style="margin-bottom:8px">${tienen.length} de ${LOGROS.length} logros · cada uno da oro y un título para lucir sobre tu nombre</p>`;
  if (yo.titulo) h += `<button class="btn sec" data-titulo="" style="width:100%;margin-bottom:8px">Quitar título</button>`;
  for (const L of LOGROS) {
    const ok = tienen.includes(L.id);
    const acc = !ok ? `<span class="precio" style="color:var(--txt3)">${L.oro ? '+' + L.oro.toLocaleString('es', { useGrouping: 'always' }) + ' oro' : 'Título'}</span>`
      : yo.titulo === L.id ? '<span class="precio" style="color:var(--ok)">✓ En uso</span>'
      : `<button class="btn sec" data-titulo="${L.id}">Usar título</button>`;
    // Los que se cuentan: barra de progreso mientras no se tienen.
    const pr = !ok && progresoLogro(L.id, { ...yo, amigos: yo.amigosN || 0 });
    const barra = pr && pr[0] > 0 ? `<div class="mis-barra"><i style="width:${Math.round(pr[0] / pr[1] * 100)}%"></i></div><small style="color:var(--txt2)">${pr[0].toLocaleString('es', { useGrouping: 'always' })} / ${pr[1].toLocaleString('es', { useGrouping: 'always' })}</small>` : '';
    h += tarjeta(icoPack('../iconos/ic_medalla', !ok), esc(L.titulo), esc(L.desc) + barra, acc);
  }
  $('inv-lista').innerHTML = h;
  $('inv-lista').querySelectorAll('[data-titulo]').forEach(b => b.onclick = () => { sfx('boton', .3); mandar({ t: 'titulo', id: b.dataset.titulo }); });
}

// ── EQUIPO ──
const puntaje = b => (b.atk || 0) * 3 + (b.def || 0) * 2 + (b.hp || 0) * 0.3 + (b.crit || 0) * 300;
function htmlItem(it) {
  const rz = RAREZAS[it.r];
  return `<img src="${A}items/equipo/${iconoItem(it)}.png" style="filter:drop-shadow(0 0 4px ${rz.color})">`;
}
// Se puede usar a tu nivel (lo de los Desafios, nivel 60+k, se usa a Nv 60).
const puedeUsar = it => it.nv <= yo.nivel || (!!it.des && yo.nivel >= NIVEL_FIN);
function pintarEquipo() {
  const eq = yo.eq || {}, bolsa = yo.bolsa || [];
  // Tus estadisticas de un vistazo (y lo que pone tu skin).
  const sk = SKINS[yo.skin];
  let h = `<div class="mis-caja" style="margin-top:0;font-size:13px;display:flex;flex-wrap:wrap;gap:4px 14px"><span>⚔️ Ataque <b>${yo.atk}</b></span><span>🛡️ Defensa <b>${yo.def}</b></span><span>❤️ Vida <b>${yo.maxHp}</b></span><span>🎯 Crítico <b>${Math.round((yo.crit || 0) * 100)}%</b></span>${sk && sk.buffs ? `<span style="flex-basis:100%;color:${sk.color}">Skin ${esc(sk.nombre)}: ${esc(sk.desc)}</span>` : ''}</div>`;
  h += '<div class="ranuras">';
  for (const k in RANURAS) {
    const it = eq[k];
    h += it
      ? `<div class="ranura" data-quitar="${k}" data-ran="${k}" title="Quitar" style="border-color:${RAREZAS[it.r].color};--rz:${RAREZAS[it.r].color}">${htmlItem(it)}<small>${RANURAS[k].nombre}</small></div>`
      : `<div class="ranura vacia" data-ran="${k}"><span>—</span><small>${RANURAS[k].nombre}</small></div>`;
  }
  h += '</div>';
  // Conjuntos que llevas puestos (aunque sea una pieza): cuantas y su bono.
  const pz = piezasConjunto(eq);
  for (const id in pz) {
    const cj = CONJUNTOS[id];
    h += `<p class="centro" style="margin:4px 0;font-size:12px;color:${cj.color}">◆ ${esc(cj.nombre)} ${pz[id]}/5 — ${pz[id] >= 4 ? 'bono completo' : pz[id] >= 2 ? 'bono de 2 activo' : 'sin bono aún'}<br><span style="color:var(--txt2)">${esc(textoConjunto(cj))}</span></p>`;
  }
  h += `<p class="centro" style="margin:6px 0">Bolsa ${bolsa.length}/${yo.bmax || BOLSA_MAX} · toca una pieza puesta para quitarla</p>`;
  const comunes = bolsa.filter(x => x.r === 0);
  // Lo mejor de la bolsa para cada ranura (que se pueda usar a tu nivel).
  const mejoras = Object.keys(RANURAS).map(k => {
    const puesto = eq[k];
    // No se rompe un conjunto activo (2+ piezas) por una pieza suelta.
    const protege = puesto && puesto.cj && piezasConjunto(eq)[puesto.cj] >= 2;
    const cand = bolsa.filter(x => x.s === k && puedeUsar(x) && (!protege || x.cj === puesto.cj)).sort((a, b) => puntaje(b.b) - puntaje(a.b))[0];
    return cand && (!puesto || puntaje(cand.b) > puntaje(puesto.b)) ? cand : null;
  }).filter(Boolean);
  if (mejoras.length) h += `<button class="btn" id="b-equipar-mejor" style="width:100%;margin-bottom:8px">▲ Equipar lo mejor (${mejoras.length})</button>`;
  if (comunes.length) h += `<button class="btn sec" id="b-vender-comunes" style="width:100%;margin-bottom:8px">Vender ${comunes.length} comunes (+${comunes.reduce((a, x) => a + precioVenta(x), 0).toLocaleString('es', { useGrouping: 'always' })} oro)</button>`;
  if (!bolsa.length) h += '<p class="centro" style="color:var(--txt2)">Los monstruos sueltan equipo al morir, y los jefes siempre.</p>';
  const orden = [...bolsa].sort((a, b) => b.r - a.r || b.nv - a.nv);
  for (const it of orden) {
    const rz = RAREZAS[it.r];
    const puesto = eq[it.s];
    const dif = puntaje(it.b) - (puesto ? puntaje(puesto.b) : 0);
    const rompe = puesto && puesto.cj && puesto.cj !== it.cj && piezasConjunto(eq)[puesto.cj] >= 2;
    const flecha = dif > 0 && !rompe ? '<span style="color:var(--ok)"> ▲ Mejor</span>' : dif > 0 ? '<span style="color:var(--warn)"> ⚠ rompe tu conjunto</span>' : '';
    const puede = puedeUsar(it);
    const acc = (puede ? `<button class="btn" data-eq="${it.id}">Equipar</button>` : `<span class="precio" style="color:var(--warn)">Nv ${it.nv}</span>`)
      + `<button class="btn sec" data-vender="${it.id}">Vender ${precioVenta(it)}</button>`
      + (it.r >= 1 && yo.nivel >= NIVEL_FIN ? `<button class="btn sec" data-reforjar="${it.id}" title="Vuelve a tirar su línea extra (junto a la Artesana)">Reforjar ${costoReforja(it)}</button>` : '');
    // data-rz / --rz / data-s: los usa js/vivo.js (brillo por rareza y vuelo de la pieza a su ranura).
    h += tarjeta(htmlItem(it), `<span style="color:${rz.color}">${esc(nombreItem(it))}</span> <span style="color:var(--txt2)">Nv${it.nv}</span>${flecha}`,
      `${rz.nombre} · ${RANURAS[it.s].nombre} · ${textoBonos(it.b)}${it.cj && CONJUNTOS[it.cj] ? '<br><span style="color:' + CONJUNTOS[it.cj].color + '">Conjunto: ' + esc(textoConjunto(CONJUNTOS[it.cj])) + '</span>' : ''}`, acc)
      .replace('<div class="item">', `<div class="item" data-rz="${it.r | 0}" data-s="${esc(it.s)}" style="--rz:${rz.color}">`);
  }
  $('inv-lista').innerHTML = h;
  const L = $('inv-lista');
  L.querySelectorAll('[data-eq]').forEach(b => b.onclick = () => { sfx('boton', .3); vivo.alEquipar(b); mandar({ t: 'item', a: 'equipar', id: b.dataset.eq }); });
  L.querySelectorAll('[data-vender]').forEach(b => b.onclick = () => { sfx('moneda', .3); const itV = bolsa.find(x => x.id === b.dataset.vender); vivo.alVender(b, itV ? precioVenta(itV) : 0, '#monedero'); mandar({ t: 'item', a: 'vender', id: b.dataset.vender }); });
  L.querySelectorAll('[data-reforjar]').forEach(b => b.onclick = () => {
    const it = bolsa.find(x => x.id === b.dataset.reforjar);
    if (it && confirm('¿Reforjar por ' + costoReforja(it).toLocaleString('es', { useGrouping: 'always' }) + ' oro? Su línea extra se vuelve a tirar al azar (puede salir peor). Hazlo junto a la Artesana Lila.')) { sfx('moneda', .3); mandar({ t: 'item', a: 'reforjar', id: it.id }); }
  });
  L.querySelectorAll('[data-quitar]').forEach(b => b.onclick = () => { sfx('boton', .3); mandar({ t: 'item', a: 'quitar', ranura: b.dataset.quitar }); });
  const bm = $('b-equipar-mejor');
  if (bm) bm.onclick = () => { sfx('boton', .4); vivo.vibrar('equipar'); mejoras.forEach(x => mandar({ t: 'item', a: 'equipar', id: x.id })); };
  const bv = $('b-vender-comunes');
  if (bv) bv.onclick = () => { sfx('moneda', .4); vivo.alVender(bv, comunes.reduce((a, x) => a + precioVenta(x), 0), '#monedero'); comunes.forEach(x => mandar({ t: 'item', a: 'vender', id: x.id })); };
  vivo.repintado();   // la ranura que acaba de recibir una pieza destella (js/vivo.js)
}

// ── RECOMPENSA DIARIA ──
// El premio diario de un personaje sin clase espera a que la elija: si no,
// la ventana de clase lo tapaba y el novato nunca veia el calendario.
let loginPend = null;
function mostrarLogin(m) {
  if (yo && m.racha) yo.login = { ...(yo.login || {}), racha: m.racha, amu: m.amu || 0 };   // para "Mañana" antes de que llegue el yo nuevo
  if (!yo || !yo.clase) { loginPend = m; return; }
  // Novato (dia 1 de racha, sin entregar la primera mision): aun no sabe caminar, asi que
  // nada de ventana con reglas. El servidor ya dio el premio: basta una linea. El calendario, desde el dia 2.
  if (yo.mis && yo.mis.i === 0 && m.racha === 1) {
    aviso('Regalo de hoy: ' + (m.oro ? '+' + m.oro.toLocaleString('es', { useGrouping: 'always' }) + ' oro' : m.txt) + '. Vuelve mañana por más.', 'ok', 6000);
    sfx('moneda', .5);
    return;
  }
  // La racha crece sin tope: se pinta la semana en curso (dia 1..7 de esa semana).
  const dHoy = diaRacha(m.racha), sem = semanaRacha(m.racha);
  let h = sem > 1 ? `<p class="centro" style="margin-bottom:6px;font-weight:700;color:var(--oro)">🔥 Semana ${sem} de tu racha · ${m.racha} días seguidos${sem >= 2 ? ' · oro x' + String(multSemanaRacha(m.racha)).replace('.', ',') : ''}</p>` : '';
  h += '<div class="dias">';
  LOGIN_PREMIOS.forEach((pr, i) => {
    const n = i + 1;
    const cls = n < dHoy ? 'hecho' : n === dHoy ? 'hoy' : '';
    h += `<div class="dia ${cls}"><b>Día ${n}</b><span>${icoPack(n === 7 ? '../iconos/ic_cofre' : pr.oro ? '../iconos/ic_oro' : pr.pw && pr.pw.fuego ? 'S_Fire03' : pr.pw && pr.pw.rayo ? 'S_Thunder03' : 'P_Red01').replace('width:36px;height:36px', 'width:24px;height:24px')}</span><small>${esc(pr.txt)}</small></div>`;
  });
  h += '</div>';
  let txt = 'Hoy recibes ' + m.txt + '.';
  if (m.oro) txt = 'Hoy recibes ' + m.oro.toLocaleString('es', { useGrouping: 'always' }) + ' oro' + (m.item ? ' y ' + RAREZAS[m.item.r].nombre.toLowerCase() + ': ' + nombreItem(m.item) : '') + '.';
  ponTxt($('login-ok'), m.oro ? 'Recoger ' + m.oro.toLocaleString('es', { useGrouping: 'always' }) + ' oro' : 'Recoger');
  $('login-cuerpo').innerHTML = h + `<p class="centro" style="margin-top:12px;color:var(--ok);font-weight:600">${esc(txt)}</p>${(m.hitos || []).map(x => `<p class="centro" style="margin-top:6px;color:var(--oro);font-weight:700">🏅 ¡Hito de racha! Ganaste ${esc(x)}.</p>`).join('')}<p class="centro" style="font-size:12px;color:var(--txt2)">${esc(textoManana())}.${m.pase ? ` Entrar sumó +${m.pase} al pase del mes.` : ''}</p>${m.amuUsado ? '<p class="centro" style="margin-top:6px;color:#7dd3fc;font-weight:700">🧿 Tu protector salvó tu racha</p>' : ''}${m.amuRegalo ? '<p class="centro" style="margin-top:6px;color:#7dd3fc;font-weight:700">🧿 Protector de regalo: si un día no puedes entrar, salva tu racha.</p>' : ''}<p class="centro" style="font-size:12px;color:var(--txt2);margin-top:6px">🧿 Protectores: ${m.amu || 0}</p><details style="font-size:12px;line-height:1.45;color:var(--txt2);margin-top:4px"><summary class="centro" style="cursor:pointer">Ver reglas</summary>Te regalamos un protector al empezar cada semana si no te queda ninguno, y otro con el bono semanal; máximo 2. Si faltas un día, un protector salva tu racha; sin protector retrocede un día (desde la semana 2, vuelve al inicio de su semana; si ya cumpliste la semana, no la pierdes); si faltas más, vuelves al inicio de tu semana: las semanas cumplidas no se pierden. El oro crece con tu nivel y con cada semana (hasta x1,5).</details>`;
  abrir('m-login');
  sfx('moneda', .5);
}

// ── JEFE MUNDIAL ──
let mundial = { vivo: false, en: 0 };
function pintarMundial() {
  const el = $('h-mundial');
  if (!yo) return;
  // En la Torre: el piso y el tiempo que le queda.
  if (MAPAS[mapaId].torre && torreInfo) {
    const ms = Math.max(0, torreInfo.fin - performance.now()), mm = Math.floor(ms / 60000), ss = Math.floor(ms / 1000) % 60;
    const M = torreInfo.mod && MODS_TORRE[torreInfo.mod];
    ponTxt(el, 'Torre · Piso ' + torreInfo.piso + (torreInfo.jefe ? ' · Jefe' : M ? ' · ' + M.nombre : '') + (torreInfo.piso && ms ? ' · ⏳ ' + mm + ':' + String(ss).padStart(2, '0') : ''));
    el.className = ms && ms < 30000 ? '' : 'lista';
    return;
  }
  // Hora Feliz: mientras dura, manda en esta linea (y 30 min antes, avisa).
  const hf = horaFelizTiempos(Date.now());
  const msM = mundial.en ? mundial.en - performance.now() : 0;
  // Con el jefe mundial en pie (o a menos de 5 min), primero el jefe.
  if ((hf.activa || hf.falta < 30 * 60000) && !mundial.vivo && !(msM > 0 && msM < 300000)) {
    const ms = hf.activa ? hf.acaba : hf.falta, mm = Math.floor(ms / 60000), ss = Math.floor(ms / 1000) % 60;
    ponTxt(el, hf.activa ? 'Hora Feliz +50% XP · ' + mm + ':' + String(ss).padStart(2, '0') : 'Hora Feliz en ' + mm + ':' + String(ss).padStart(2, '0'));
    el.className = hf.activa ? 'lista' : '';
    return;
  }
  const extraHf = hf.activa ? ' · Hora Feliz +50% XP' : '';
  // Al novato el contador del jefe mundial solo le distrae de su mision.
  if (yo.nivel < 10) { ponTxt(el, ''); el.className = ''; return; }
  const nomM = (MONSTRUOS[mundial.k] || {}).nombre || 'Jefe mundial';
  if (mundial.vivo) { ponTxt(el, nomM + ' en el Coliseo' + (TACTIL ? '' : ' (portal del pueblo)') + extraHf); el.className = 'lista'; return; }
  const ms = mundial.en - performance.now();
  if (mundial.en && ms > 0 && ms < 300000) {   // la cuenta atras solo en los ultimos 5 min: antes ocupaba una linea fija
    const mm = Math.floor(ms / 60000), ss = Math.floor(ms / 1000) % 60;
    ponTxt(el, nomM + ' en ' + mm + ':' + String(ss).padStart(2, '0') + extraHf);
    el.className = ms < 120000 ? 'lista' : '';
  } else { ponTxt(el, ''); el.className = ''; }
}

// ── mTON / WALLET TON / RETIROS ──
// La wallet se conecta con TON Connect (Tonkeeper, MyTonWallet, la wallet de
// Telegram...) tanto en Telegram como en la web; la libreria se carga solo
// al abrir esta ventana para no pesar en la carga del juego. El servidor
// guarda la direccion y decide todo lo demas (saldo, retiros).
let fondoInfo = null, tonUI = null;
// 6100 mTON -> "6,1" (con coma: "6.100 TON" se lee seis mil cien en español).
const tonTxt = mton => (mton / MTON_POR_TON).toLocaleString('es', { maximumFractionDigits: 3 });
function abrirWallet() { if (!yo) return; abrir('m-wallet'); mandar({ t: 'fondo' }); pintarWallet(); }
function cargarTonConnect() {
  if (window.TON_CONNECT_UI) return Promise.resolve();
  return new Promise((ok, mal) => {
    const sc = document.createElement('script');
    // Version fija con su huella (27-oct): con @2 el CDN servia la ultima 2.x publicada sin comprobarla.
    sc.src = 'https://cdn.jsdelivr.net/npm/@tonconnect/ui@2.4.4/dist/tonconnect-ui.min.js'; sc.integrity = 'sha384-sSX7t/8RIb6F0lgKBLCCytcRdsJv/+lBzIvFAnTlX7HymE9i9wCFIFOQ4iH7dJWO'; sc.crossOrigin = 'anonymous';
    sc.onload = ok; sc.onerror = () => mal(new Error('No se pudo cargar TON Connect'));
    document.head.appendChild(sc);
  });
}
async function conectarWallet() {
  try {
    await cargarTonConnect();
    if (!tonUI) {
      tonUI = new window.TON_CONNECT_UI.TonConnectUI({ manifestUrl: 'https://duendequest.com/tonconnect-manifest.json', uiPreferences: { theme: 'DARK', colorsSet: { DARK: { accent: '#22e39a', connectButton: { background: '#0a8457', foreground: '#ffffff' }, background: { primary: '#0d1614', secondary: '#13201c', segment: '#0d1614', tint: '#1a2b26', qr: '#ffffff' }, text: { primary: '#ecf7f1', secondary: '#a9bdb3' } } } } });
      // Dentro de Telegram, al aprobar en la wallet hay que volver al bot.
      if (TG) tonUI.uiOptions = { actionsConfiguration: { twaReturnUrl: 'https://t.me/duendequest_bot' } };
      tonUI.onStatusChange(w => { if (w && w.account && w.account.address) mandar({ t: 'wallet', a: w.account.address }); });
    }
    if (tonUI.wallet && tonUI.wallet.account) { mandar({ t: 'wallet', a: tonUI.wallet.account.address }); return; }
    await tonUI.openModal();
  } catch (e) { aviso('No se pudo abrir la conexión de wallet: ' + (e.message || e)); }
}
function pintarWallet() {
  if (!yo) return;
  const el = yo.p2e || {};
  const mton = yo.mton || 0;
  const pct = Math.min(100, Math.round(mton / RETIRO_MIN_MTON * 100));
  const w = yo.wallet;
  const lista = w && Date.now() - w.desde >= WALLET_ESPERA_MS;
  const fila = (ok, txt) => `<div class="req"><span>${txt}</span><span class="${ok ? 'si' : 'no'}">${ok ? '✓' : '✗'}</span></div>`;
  let h = '<p class="centro" style="font-size:12px;color:var(--txt2);margin-bottom:8px">Recompensa opcional: los mTON solo se ganan jugando (no se compran) y salen de un fondo diario limitado.</p>';
  h += `<div class="saldo"><b>${mton.toLocaleString('es', { useGrouping: 'always' })} mTON</b><small>= ${tonTxt(mton)} TON · 1.000 mTON = 1 TON</small></div>`;
  h += `<div class="mis-barra"><i style="width:${pct}%"></i></div><p class="centro" style="font-size:12px">${pct}% del retiro mínimo (${RETIRO_MIN_MTON / MTON_POR_TON} TON)</p>`;
  if (!el.cuenta) {
    h += '<p class="centro" style="margin:12px 0;font-size:13px;color:var(--warn)">Juegas como invitado. Para recibir mTON y retirar TON, entra desde el bot de Telegram (@duendequest_bot) o inicia sesión en el juego web.</p>';
  }
  h += '<div style="margin:10px 0">' +
    fila(el.cuenta, 'Cuenta de Telegram o web') +
    fila(el.nivel, 'Nivel ' + MTON_NIVEL_MIN + ' o más (tienes ' + yo.nivel + ')') +
    fila(el.edad, 'Personaje con 2 días de vida') +
    fila(!!w, 'Wallet TON conectada') +
    fila(lista, 'Wallet conectada hace 3 días (seguridad)') +
    fila(mton >= RETIRO_MIN_MTON, 'Saldo de ' + (RETIRO_MIN_MTON / MTON_POR_TON) + ' TON') + '</div>';
  if (w) h += `<p class="centro" style="font-size:12px;word-break:break-all;margin-bottom:8px">👛 ${esc(w.a)}</p>`;
  if (el.cuenta) h += `<button class="btn sec" id="b-conectar" style="width:100%;margin-bottom:8px">${w ? 'Cambiar wallet TON' : 'Conectar wallet TON'}</button>`;
  const puede = el.cuenta && el.nivel && lista && mton >= RETIRO_MIN_MTON;
  const aRetirar = Math.min(Math.floor(mton), RETIRO_MAX_MTON);
  h += `<button class="btn" id="b-retirar" style="width:100%;padding:12px" ${puede ? '' : 'disabled'}>Retirar ${tonTxt(aRetirar)} TON</button>`;
  h += '<button class="btn sec" id="b-premium" style="width:100%;margin-top:8px">💎 PAQUETES (oro, skins y alas)</button>';
  const tr = yo.transparencia;
  if (tr) h += `<div class="mis-caja" style="margin-top:12px"><b>Transparencia</b><p style="font-size:12px;color:var(--txt2)">${tr.pct ? 'El fondo de cada día es el <b style="display:inline;color:var(--txt)">' + tr.pct + '%</b> de lo que entró al juego la semana anterior, más lo que aporta El Duende.' : 'El fondo de cada día lo aporta El Duende, el creador: no sale de lo que pagan otros jugadores.'} Nunca se reparte más de lo que hay. Pagado a jugadores hasta hoy: <b style="display:inline;color:var(--txt)">${tonTxt(tr.tonPagados * MTON_POR_TON)} TON</b> en ${tr.retirosPagados} ${tr.retirosPagados === 1 ? 'retiro' : 'retiros'}.</p></div>`;
  if (fondoInfo) {
    const resta = Math.max(0, fondoInfo.total - fondoInfo.gastado);
    h += `<p class="centro" style="margin-top:10px;font-size:12px;color:var(--txt2)">Fondo de hoy para todos: ${tonTxt(resta)} de ${tonTxt(fondoInfo.total)} TON por repartir</p>`;
    // Claridad: con el fondo a cero no se gana mTON, y se dice sin rodeos.
    if (!fondoInfo.total) h += `<p class="centro" style="font-size:12px;color:var(--warn)">⚠️ Hoy el fondo está vacío: nadie gana mTON hasta que entren ingresos al juego. El oro, los objetos y todo lo demás siguen igual.</p>`;
  }
  const rs = yo.retiros || [];
  if (rs.length) {
    h += '<div style="margin-top:10px">' + rs.slice().reverse().map(x => `<div class="fila"><span>#${esc(x.id)} · ${x.ton} TON</span><span style="color:${x.estado === 'pagado' ? 'var(--ok)' : x.estado === 'rechazado' ? 'var(--err)' : 'var(--warn)'}">${esc(x.estado.charAt(0).toUpperCase() + x.estado.slice(1).replace(/_/g, ' '))}</span></div>`).join('') + '</div>';
  }
  h += '<ul style="padding-left:18px;margin-top:12px;font-size:12px;line-height:1.45;color:var(--txt2)">' +
    '<li>Ganas mTON derrotando <b>jefes</b> (si haces al menos el 10% del daño), en el <b>jefe mundial</b> y al cobrar la <b>caza del día</b>.</li>' +
    `<li>Cada día se reparte un fondo limitado entre todos y nadie se lleva más del ${Math.round(TOPE_DIARIO_PCT * 100)}%: cuando se acaba, vuelve mañana.</li>` +
    `<li>Un retiro por semana, de ${RETIRO_MIN_MTON / MTON_POR_TON} a ${RETIRO_MAX_MTON / MTON_POR_TON} TON (lo que pase de ${RETIRO_MAX_MTON / MTON_POR_TON} queda para el siguiente).</li>` +
    '<li>Los retiros los revisa el equipo y se pagan a tu wallet en 24-48 h. Usar bots o varias cuentas anula el retiro.</li></ul>';
  $('wallet-cuerpo').innerHTML = h;
  const bc = $('b-conectar'); if (bc) bc.onclick = () => { sfx('boton', .3); conectarWallet(); };
  const bp = $('b-premium'); if (bp) bp.onclick = () => abrirPremium('oro');
  const br = $('b-retirar');
  if (br) br.onclick = () => {
    if (!confirm('¿Retirar ' + tonTxt(aRetirar) + ' TON a ' + (w ? w.a : '') + '?')) return;
    sfx('moneda', .5); mandar({ t: 'retirar' });
  };
}

// ── TIENDA PREMIUM (Stars en Telegram, SOL en la web) ──
// Con dinero se compran cosas del juego, nunca mTON. Cada compra la revisa y
// entregan solas al confirmarse el pago exacto: aqui solo se pide y se paga.
let premiumFoco = '';
// Sin oro: «Te faltan N de oro» lleva a la tienda premium con el paquete de oro
// justo resaltado (el pago sigue siendo manual: lo revisa y entrega el dueño).
function botonFalta(precio) {
  const f = Math.max(1, precio - ((yo && yo.oro) || 0)), pq = paqueteParaFaltante(f);
  return `<button class="btn sec" data-falta="${pq ? pq.id : ''}">Te faltan ${f.toLocaleString('es', { useGrouping: 'always' })}</button>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-falta]');
  if (!b) return;
  sfx('boton', .3); premiumFoco = b.dataset.falta || ''; abrirPremium('falta');
});
// «Pagado hace 14 min · plazo hasta 16:40» (entrega manual, plazo de ENTREGA).
function textoPlazo(x) {
  if (!x.pagadoEn || (x.estado !== 'pagado' && x.estado !== 'por_verificar')) return '';
  const min = Math.max(0, Math.round((Date.now() - x.pagadoEn) / 60000));
  const hace = min < 60 ? min + ' min' : min < 1440 ? Math.floor(min / 60) + ' h' : Math.floor(min / 1440) + ' d';
  const fin = new Date(x.pagadoEn + ENTREGA.plazoMaxH * 3600000);
  if (Date.now() > fin.getTime()) return '<br><small style="color:#f87171">Fuera de plazo: pulsa «¿Problema?» y se marca urgente</small>';
  let hasta = fin.getHours() + ':' + String(fin.getMinutes()).padStart(2, '0');
  if (fin.toDateString() !== new Date().toDateString()) hasta = (fin > Date.now() ? 'mañana ' : fin.toLocaleDateString('es') + ' ') + hasta;
  return `<br><small style="color:var(--txt2)">Pagado hace ${hace} · plazo hasta ${hasta}</small>`;
}
function htmlPremium() {
  const cuentaTg = !!TG && !forzarInvitado;
  const cuenta = yo && yo.p2e && yo.p2e.cuenta;
  // Una linea clara y el detalle legal plegado (en movil no tapa los paquetes).
  const atiende = atencionAhora();
  let h = (atiende ? '<p style="font-size:12px;color:var(--txt2);margin:0 0 4px">' + esc(atiende) + '</p>' : '') + '<p style="font-size:13px;line-height:1.45;color:var(--txt2);margin-bottom:4px">Compras opcionales: <b>El Duende</b> revisa cada pago y lo entrega en tu personaje <b>a mano, de ' + ENTREGA.horario + ' (máx. ' + ENTREGA.plazoMaxH + ' h)</b> (CLASSIC y ORIGINS).</p>'
    + '<details style="font-size:12px;line-height:1.45;color:var(--txt2);margin-bottom:10px"><summary style="cursor:pointer">Cómo funciona</summary>' + esc(textoPagoRecibido()) + (cuentaTg ? ' Te avisamos aquí y por Telegram. ' : ' Te avisamos aquí en el juego al entregarlo. ') + (cuentaTg ? 'En Telegram se paga con Stars. Si no tienes Stars, Telegram te las vende y te muestra el precio final en tu moneda antes de pagar. Con dinero <b>no</b> se compran mTON: solo se ganan jugando.' : modoAnuncio() ? 'Se paga con Stars de Telegram (se compran con tarjeta dentro de Telegram): el botón abre Telegram, o en PC escaneas un QR con el celular.' : 'En la web se paga con Stars de Telegram (se compran con tarjeta dentro de Telegram), con Solana (SOL, una criptomoneda: no son soles) o con $DUENDE (10% de descuento). Con dinero <b>no</b> se compran mTON: solo se ganan jugando.') + (pagoLocalActivo() && !cuentaTg ? ' Con Yape / Plin pagas en soles el precio que ves; El Duende revisa tu yapeo y te lo entrega.' : ' Los soles (S/) son solo referencia aproximada.') + '</details>';
  // La skin elegida desde la pestaña Skins va primero; luego por grupos.
  // El Pack de bienvenida (SOLO 1 VEZ) sale solo mientras el servidor diga que aun puedes.
  const lista = ordenTienda(PAQUETES.filter(p => !p.unaVez || (yo && yo.puedeBienvenida)), premiumFoco);
  // En Telegram, los soles son los de las Stars (Telegram las vende a ~US$0,02 c/u).
  // En modo anuncio (web, solo Stars) tambien: Telegram cobra Stars, no dolares.
  const soloStars = !cuentaTg && modoAnuncio() && !pagoLocalActivo();
  const ref = usd => `<small style="display:block;font-size:11px;color:var(--txt2)">≈ ${cuentaTg || soloStars ? solesDeStars(estrellasDe(usd)) : precioLocal(usd)}</small>`;
  let grupo = '';
  for (const pq of lista) {
    const g = pq.id === premiumFoco ? '' : grupoPaquete(pq);
    if (g && g !== grupo) { grupo = g; h += `<p style="margin:12px 0 4px;font-size:12px;font-weight:bold;color:var(--oro, #ffd84a)">${esc((GRUPOS_TIENDA.find(x => x[0] === g) || [])[1] || '')}</p>`; }
    const sk = pq.skin && SKINS[pq.skin];
    let acc;
    if (pq.skin && yo && (yo.skins || []).includes(pq.skin)) acc = '<span class="precio" style="color:var(--ok)">✓ Ya la tienes</span>';
    else if (!cuenta) acc = `<span class="precio">${cuentaTg || soloStars ? estrellasDe(pq.usd) + ' ⭐' : 'US$' + pq.usd}${ref(pq.usd)}</span><button class="btn sec" data-cuenta="1">Iniciar sesión</button>`;
    else if (cuentaTg) acc = `<span class="precio">${estrellasDe(pq.usd)} ⭐${ref(pq.usd)}</span><button class="btn" data-premium="${pq.id}" data-metodo="stars">Pagar con Stars</button>`;
    // En la web tambien con Stars: el servidor crea la factura y se paga en Telegram (movil: abre el enlace; PC: QR).
    // Yape / Plin (solo con el numero del dueño en PAGO_LOCAL): en soles redondos, y lo demas plegado en «Otros métodos».
    else if (pagoLocalActivo()) acc = `<span class="precio">${textoSoles(pq.pen)}<small style="display:block;font-size:11px;color:var(--txt2)">≈ US$${pq.usd}</small></span><button class="btn" data-premium="${pq.id}" data-metodo="yape">Yape / Plin ${textoSoles(pq.pen)}</button>`
      + `<details style="font-size:12px;margin-top:4px"><summary style="cursor:pointer;color:var(--txt2)">Otros métodos</summary><button class="btn sec" data-premium="${pq.id}" data-metodo="stars">⭐ Stars (tarjeta en Telegram)</button>` + (modoAnuncio() ? '' : `<button class="btn sec" data-premium="${pq.id}" data-metodo="sol">Solana (cripto)</button><button class="btn sec" data-premium="${pq.id}" data-metodo="duende">$DUENDE −10%</button>`) + '</details>';
    else if (modoAnuncio()) acc = `<span class="precio">${estrellasDe(pq.usd)} ⭐${ref(pq.usd)}</span><button class="btn" data-premium="${pq.id}" data-metodo="stars">⭐ Pagar ${estrellasDe(pq.usd)} Stars (tarjeta en Telegram)</button>`;
    else acc = `<span class="precio">US$${pq.usd}${ref(pq.usd)}</span><button class="btn" data-premium="${pq.id}" data-metodo="sol">Pagar con Solana (cripto)</button><button class="btn sec" data-premium="${pq.id}" data-metodo="stars">⭐ Pagar con Stars (tarjeta en Telegram)</button><button class="btn sec" data-premium="${pq.id}" data-metodo="duende">$DUENDE −10%</button>`;
    const ico = sk ? `<img src="${retratoSkin(pq.skin)}" style="${sk.premium ? 'filter:drop-shadow(0 0 5px ' + sk.color + ')' : ''}">` : `<img src="${A}items/equipo/${pq.icono}.png">`;
    const nom = (sk && sk.premium ? `<span style="color:${sk.color}">${esc(pq.nombre)}</span>` : esc(pq.nombre))
      + (pq.etiqueta ? ` <span style="font-size:10px;padding:1px 5px;border-radius:6px;background:var(--ok);color:#000;white-space:nowrap">${esc(pq.etiqueta)}</span>` : '');
    const nota = sk ? '<br><span style="color:var(--txt2)">' + (sk.premium ? 'Skin exclusiva: solo se consigue aquí.' : 'Skin con poderes: también se consigue con oro.') + '</span>' : '';
    h += `<div ${pq.id === premiumFoco ? 'style="outline:2px solid var(--ok);border-radius:10px"' : ''}>` + tarjeta(ico, nom, esc(pq.desc) + nota, acc) + '</div>';
  }
  const ps = (yo && yo.pedidos) || [];
  if (ps.length) {
    const col = { pagado: 'var(--warn)', por_verificar: 'var(--warn)', entregado: 'var(--ok)', anulado: 'var(--err)', esperando_pago: 'var(--txt2)', comprobando: 'var(--txt2)' };
    const txt = { pagado: 'Por entregar', por_verificar: 'En revisión', entregado: 'Entregado', anulado: 'Anulado', esperando_pago: 'Sin pagar', comprobando: 'Comprobando…' };
    h += '<p style="margin:12px 0 4px;font-size:12px">Tus compras:</p>' + ps.slice().reverse().map(x => `<div class="fila"><span>#${esc(x.codigo)} · ${esc(x.nombre)}</span><span style="color:${col[x.estado] || 'var(--txt)'}">${txt[x.estado] || esc(x.estado)}${x.estado === 'esperando_pago' && (x.lamports || x.raw || x.yape) ? ` <button class="btn sec" data-retomar="${esc(x.codigo)}" style="padding:4px 8px">Pagar</button>` : ''}${textoPlazo(x)} ${x.reclamado ? '<small style="color:var(--txt2)">Avisado</small>' : `<button class="btn sec" data-reclamo="${esc(x.codigo)}" style="padding:4px 8px">¿Problema?</button>`}</span></div>`).join('')
      + '<p style="font-size:11px;color:var(--txt2);margin-top:6px">¿Algo salió mal con una compra? Pulsa «¿Problema?» y El Duende lo revisa. <a href="/reembolsos.html" target="_blank" rel="noopener" style="color:var(--txt2)">Entregas y reembolsos</a> · <a href="/reembolsos.html#libro" target="_blank" rel="noopener" style="color:var(--txt2)">Libro de Reclamaciones</a></p>';
  }
  h += '<p style="font-size:11px;color:var(--txt2);margin-top:6px">🆘 ¿Dudas con una compra? <a href="https://wa.me/51900877863" target="_blank" rel="noopener" style="color:inherit;font-weight:700">Habla con el creador del juego</a>: WhatsApp +51 900 877 863. Nunca te pediremos contraseñas.</p>';
  return h;
}
function conectarPremium(L) {
  // Retomar un pago con SOL que quedo a medias (p. ej. tras abrir el juego en Phantom).
  L.querySelectorAll('[data-retomar]').forEach(b => b.onclick = () => {
    const x = ((yo && yo.pedidos) || []).find(p => p.codigo === b.dataset.retomar);
    if (x && x.yape) mostrarPedidoYape(x.yape);
    else if (x && x.raw) mostrarPedidoSol({ metodo: 'duende', codigo: x.codigo, raw: x.raw, mint: x.mint, dec: x.dec, wallet: x.wallet, usd: x.usd, nombre: x.nombre });
    else if (x && x.lamports) mostrarPedidoSol({ codigo: x.codigo, lamports: x.lamports, wallet: x.wallet, usd: x.usd, nombre: x.nombre, ref: x.ref });
  });
  // «¿Problema?»: avisa al dueño de ese pedido (el servidor limita los avisos).
  L.querySelectorAll('[data-reclamo]').forEach(b => b.onclick = () => { sfx('boton', .3); b.disabled = true; b.textContent = 'Avisando…'; mandar({ t: 'reclamoPedido', codigo: b.dataset.reclamo }); setTimeout(() => { if (b.isConnected && b.disabled) { b.disabled = false; b.textContent = '¿Problema?'; } }, 5000); });
  // Candado contra doble toque: un pedido cada 2,5 s (el servidor ademas reutiliza la factura viva).
  L.querySelectorAll('[data-premium]').forEach(b => b.onclick = () => {
    if (Date.now() - (window.__ultPedido || 0) < 2500) return;
    window.__ultPedido = Date.now(); window.__ultPedidoId = b.dataset.premium;
    sfx('boton', .3); mandar({ t: 'pedido', id: b.dataset.premium, metodo: b.dataset.metodo, via: viaTienda });
  });
  L.querySelectorAll('[data-cuenta]').forEach(b => b.onclick = () => abrirCuenta());
}
function abrirPremium(via) {
  if (typeof via === 'string') viaTienda = via;
  if (via !== 'falta') premiumFoco = '';
  tabTienda = 'premium';
  document.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x.dataset.tab === 'premium'));
  abrir('m-tienda'); pintarTienda();
  $('tienda-lista').scrollTop = 0;
  const v = $('tienda-lista').closest('.ventana'); if (v) v.scrollTop = 0;
}
// Telegram abre su propia ventana de pago de Stars.
// Desde la web (sin Mini App): ventana con el enlace (movil: un toque abre
// Telegram, sin bloqueo de ventanas emergentes) y un QR en PC para pagar desde el celular.
function abrirFactura(m) {
  evCompra('fa');
  window.dqPagoT = Date.now();   // con un pago abierto no se recarga por version nueva (versionServidor)
  if (!TG || !TG.openInvoice) { mostrarFacturaWeb(m); return; }
  TG.openInvoice(m.link, st => {
    if (st === 'paid') aviso('Pago recibido. ' + textoPagoRecibido(), 'ok');
    else if (st === 'failed') { mandar({ t: 'pedidoCancelar', codigo: m.codigo }); aviso('El pago no se completó (no se te cobró). Puedes reintentar desde la tienda.'); }
    else if (st === 'cancelled') { mandar({ t: 'pedidoCancelar', codigo: m.codigo }); reintentarFactura(m); }
  });
}
// Cerro la factura sin pagar: un toque para volver a abrirla (el enlace sigue
// valiendo un rato). Sin ventana emergente de Telegram (versiones viejas), solo el aviso.
function reintentarFactura(m) {
  try {
    if (TG.showPopup && (!TG.isVersionAtLeast || TG.isVersionAtLeast('6.2'))) {
      TG.showPopup({ title: 'Pago sin terminar', message: 'Cerraste el pago antes de terminar. Tu pedido sigue abierto unos minutos.', buttons: [{ id: 'si', type: 'default', text: 'Reintentar' }, { type: 'cancel' }] }, id => { if (id === 'si') abrirFactura(m); });
      return;
    }
  } catch (e) {}
  aviso('Cerraste el pago sin terminar. Puedes volver a intentarlo desde la tienda.');
}
// Embudo de compra (/ventas del dueño): vio la tienda premium (tv) o abrio una
// factura (fa). Una vez por sesion; el servidor ademas lo cuenta una vez al dia.
function evCompra(k) {
  const ya = evCompra.ya || (evCompra.ya = new Set());
  if (ya.has(k) || !ws || ws.readyState !== 1) return;
  ya.add(k); mandar({ t: 'ev', k });
}
// Pedido de Stars abierto desde la web: al llegar pagado en 'yo' se cierra la ventana (evita pagar doble).
let facturaWebCod = '';
function confirmarFacturaWeb() {
  if (!facturaWebCod || !yo) return;
  if (!(yo.pedidos || []).some(x => String(x.codigo) === facturaWebCod && (x.estado === 'pagado' || x.estado === 'por_verificar' || x.estado === 'comprobando'))) return;
  if ($('m-sol').classList.contains('on') && $('sol-titulo').textContent === 'PAGAR CON STARS') $('m-sol').classList.remove('on');
  aviso('✅ Pago recibido. ' + textoPagoRecibido(), 'ok');
  facturaWebCod = '';
}
function mostrarFacturaWeb(m) {
  if (!/^https:\/\/t\.me\//.test(String(m.link || ''))) { aviso('No se pudo abrir el pago con Stars.'); return; }
  facturaWebCod = String(m.codigo || '');
  // Paquete y monto antes de ir a Telegram (el mensaje 'factura' no trae el paquete:
  // se toma el ultimo que se pidio, o el pedido con ese codigo si ya figura).
  const xPd = ((yo && yo.pedidos) || []).find(p => String(p.codigo) === String(m.codigo));
  const pqF = PAQUETES.find(p => p.id === (m.id || (xPd && xPd.paquete) || window.__ultPedidoId)) || (xPd && xPd.usd ? { nombre: xPd.nombre || '', usd: xPd.usd } : null);
  const montoF = pqF ? `<p class="centro" style="margin-bottom:6px"><b>${esc(pqF.nombre)}</b> · ${estrellasDe(pqF.usd)} ⭐ (≈ ${solesDeStars(estrellasDe(pqF.usd))})</p>` : '';
  $('sol-titulo').textContent = 'PAGAR CON STARS';
  $('sol-cuerpo').innerHTML =
    `<p class="centro" style="margin-bottom:8px">Pedido <b>#${esc(m.codigo)}</b> · se paga dentro de Telegram con Stars (puedes comprarlas con tarjeta allí mismo).</p>` + montoF +
    `<p style="font-size:12px;color:var(--txt2);margin-bottom:8px">Si no tienes Telegram, instálalo gratis: Telegram te vende las Stars con tarjeta y te muestra el total antes de pagar.</p>` +
    `<a class="btn" href="${esc(m.link)}" target="_blank" rel="noopener" style="display:block;text-align:center;text-decoration:none;padding:12px;margin-bottom:10px">⭐ Abrir Telegram y pagar</a>` +
    (TACTIL ? '' : `<p style="font-size:12px;margin:6px 0">O escanea con la cámara de tu celular:</p><div id="stars-qr" style="display:flex;justify-content:center;margin:6px 0;min-height:40px"></div>`) +
    `<p style="font-size:12px;color:var(--txt2);margin-top:8px">Tienes 3 horas para pagarlo (si necesitas instalar Telegram o comprar Stars, no hay apuro). ${esc(textoPagoRecibido())} Si cierras esta ventana, vuelve a pulsar el mismo paquete y te sale el mismo pedido.</p>`;
  abrir('m-sol');
  if (!TACTIL) cargarScript('https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js', 'sha384-mZT2gIty7ZDdOGkxfP6joZcYdMW1Jvj9dRlfpTmaJAKKXTqzygtB22k7FLe+KZC1').then(() => {
    if (!$('stars-qr') || !window.qrcode) return;
    const q = window.qrcode(0, 'M'); q.addData(m.link); q.make();
    $('stars-qr').innerHTML = q.createImgTag(4, 8);
    const img = $('stars-qr').querySelector('img'); if (img) { img.style.background = '#fff'; img.style.borderRadius = '8px'; img.alt = 'QR del pago con Stars'; }
  }).catch(() => { if ($('stars-qr')) $('stars-qr').textContent = ''; });
}
// Yape / Plin (PAGO_LOCAL): monto exacto en soles, #codigo en la nota y el
// numero de operacion. El Duende lo revisa en su app y lo entrega a mano.
function mostrarPedidoYape(m) {
  window.dqPagoT = Date.now();   // vuelve de su app de pago: sin recarga por version nueva (versionServidor)
  if (!m || !pagoLocalActivo()) { aviso('El pago con Yape / Plin aún no está disponible.'); return; }
  const vence = new Date(m.vence || Date.now() + 86400000);
  const hora = vence.getHours() + ':' + String(vence.getMinutes()).padStart(2, '0') + (vence.toDateString() !== new Date().toDateString() ? ' de mañana' : '');
  $('sol-titulo').textContent = 'PAGAR CON YAPE / PLIN';
  $('sol-cuerpo').innerHTML =
    `<p class="centro" style="margin-bottom:8px">${esc(m.nombre)} · pedido <b>#${esc(m.codigo)}</b></p>` +
    `<div class="saldo"><b>S/ ${esc(m.monto)}</b><small>Yapea este monto <b style="display:inline">exacto</b> (con sus céntimos): así sabemos que es tu pedido</small></div>` +
    (/^\/[\w/.-]+$/.test(m.qr || '') ? `<div style="display:flex;justify-content:center;margin:6px 0"><img src="${esc(m.qr)}" alt="QR de Yape de El Duende" style="width:180px;max-width:70%;background:#fff;border-radius:8px;padding:6px"></div>` : '') +
    (!m.numero ? `<p style="font-size:13px;margin:6px 0">1. Escribe a El Duende por WhatsApp: te da el número de Yape. Es el mismo trato que el pase de Chicha Wars.</p><a class="btn" href="${esc(waPedido(m.codigo, m.nombre, m.monto))}" target="_blank" rel="noopener" style="display:block;text-align:center;text-decoration:none;margin:6px 0;background:#128c4b">WhatsApp 900 877 863</a><div style="margin:6px 0"><button class="btn sec" id="b-y-monto" style="width:100%">Copiar monto</button></div>` :
    `<p style="font-size:13px;margin:6px 0">1. Yapea o plinea al número <b style="font-size:15px;white-space:nowrap">${esc(m.numero)}</b>${m.titular ? ` (${esc(m.titular)})` : ''}.</p>` +
    `<div style="display:flex;gap:6px;margin:6px 0"><button class="btn sec" id="b-y-num" style="flex:1">Copiar número</button><button class="btn sec" id="b-y-monto" style="flex:1">Copiar monto</button></div>`) +
    `<p style="font-size:13px;margin:6px 0">2. En la nota del yapeo escribe <b>#${esc(m.codigo)}</b>. <button class="btn sec" id="b-y-cod" style="padding:3px 8px">Copiar</button></p>` +
    `<p style="font-size:13px;margin:6px 0">3. Pega aquí el número de operación del comprobante:</p>` +
    `<input class="nombre" id="in-yape-op" inputmode="numeric" autocomplete="off" maxlength="16" placeholder="Nº de operación (solo cifras)" style="margin:6px 0">` +
    (atencionAhora() ? `<p style="font-size:12px;color:var(--txt2);margin:6px 0">${esc(atencionAhora())}</p>` : '') +
    `<button class="btn" id="b-yape-ok" style="width:100%;padding:12px">✅ Ya pagué: enviar operación</button>` +
    `<p style="font-size:12px;color:var(--txt2);margin-top:8px">Tienes hasta las ${esc(hora)}. Cada número de operación vale para un solo pedido. ${esc(textoPagoRecibido())} Si cierras esta ventana, en Tienda → 💎 PAQUETES → Tus compras pulsa «Pagar».</p>`;
  abrir('m-sol');
  const copiar = t => { try { navigator.clipboard.writeText(t).then(() => aviso('📋 Copiado', 'ok'), () => aviso('No se pudo copiar: cópialo a mano.')); } catch (e) { aviso('No se pudo copiar: cópialo a mano.'); } };
  if ($('b-y-num')) $('b-y-num').onclick = () => copiar(String(m.numero).replace(/\s/g, ''));
  $('b-y-monto').onclick = () => copiar(m.monto);
  $('b-y-cod').onclick = () => copiar('#' + m.codigo);
  const inp = $('in-yape-op');
  inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') $('b-yape-ok').click(); });
  $('b-yape-ok').onclick = () => {
    const op = inp.value.replace(/[\s-]/g, '');
    if (!/^\d{6,12}$/.test(op)) { aviso('El número de operación son solo cifras (de 6 a 12). Lo ves en el comprobante.'); return; }
    if (Date.now() - (window.__ultYape || 0) < 4000) return;
    window.__ultYape = Date.now();
    sfx('boton', .3); mandar({ t: 'pedidoYapeOk', codigo: m.codigo, operacion: op });
  };
}
// SOL: con Phantom (un toque) o desde cualquier wallet pegando la firma.
let pedidoSol = null;
function mostrarPedidoSol(m) {
  window.dqPagoT = Date.now();   // vuelve de Phantom: sin recarga por version nueva (versionServidor)
  pedidoSol = m;
  const esD = m.metodo === 'duende';
  const unidad = esD ? '$DUENDE' : 'SOL';
  // Monto exacto en texto (sin redondeos de coma flotante): sus ultimas
  // cifras identifican el pedido.
  const exacto = (raw, dec) => { const t = String(raw).padStart(dec + 1, '0'); return t.slice(0, -dec) + '.' + t.slice(-dec); };
  const sol = esD ? exacto(m.raw, m.dec) : (m.lamports / 1e9).toFixed(9);
  $('sol-titulo').textContent = esD ? 'PAGAR CON $DUENDE' : 'PAGAR CON SOL';
  $('sol-cuerpo').innerHTML =
    `<p class="centro" style="margin-bottom:8px">${esc(m.nombre)} · pedido <b>#${esc(m.codigo)}</b></p>` +
    `<div class="saldo"><b>${sol} ${unidad}</b><small>(~$${m.usd}) · paga el monto <b style="display:inline">exacto</b>: sus últimas cifras identifican tu pedido</small></div>` +
    `<button class="btn" id="b-phantom" style="width:100%;padding:12px;margin-bottom:10px">Pagar con Phantom${hayWalletSol() && !window.phantom ? ' / tu wallet' : ''}</button>` +
    (esD ? `<p style="font-size:11px;color:var(--txt2);margin:4px 0">Token: <span style="word-break:break-all">${esc(m.mint)}</span></p>` : '') +
    (!esD && TACTIL && !hayWalletSol() ? `<button class="btn sec" id="b-solflare" style="width:100%;padding:10px;margin-bottom:10px">Pagar con Solflare</button>` : '') +
    // Solana Pay: QR (escanéalo con Phantom/Solflare del móvil) con el monto exacto.
    (esD || TACTIL ? '' : `<p style="font-size:12px;margin:6px 0">O escanea con tu wallet del móvil (Solana Pay):</p><div id="sol-qr" style="display:flex;justify-content:center;margin:6px 0;min-height:40px"></div>`) +
    (!esD && TACTIL ? `<a class="btn sec" id="b-solpay" href="${esc(uriSolPay(m))}" style="display:block;text-align:center;text-decoration:none;margin-bottom:6px">Abrir en mi wallet</a>` : '') +
    (esD ? '' : `<button class="btn" id="b-buscar" style="width:100%;margin:4px 0 10px">✅ Ya pagué: comprobar</button>`) +
    `<p style="font-size:12px;margin:6px 0">¿Otra wallet? Envía <b>${sol} ${unidad}</b> a la wallet de El Duende:</p>` +
    `<p style="font-size:11px;word-break:break-all;background:var(--bg);border:1px solid var(--borde);padding:8px;border-radius:6px">${esc(m.wallet)}</p>` +
    `<div style="display:flex;gap:6px;margin:6px 0"><button class="btn sec" id="b-copia-w" style="flex:1">Copiar wallet</button><button class="btn sec" id="b-copia-m" style="flex:1">Copiar monto</button></div>` +
    `<p style="font-size:12px;margin-top:8px">Y pega aquí la firma (signature) de la transacción:</p>` +
    `<input class="nombre" id="in-firma" placeholder="Firma de la transacción" style="font-size:10px;margin:6px 0">` +
    `<button class="btn sec" id="b-firma" style="width:100%">Enviar comprobante</button>` +
    `<p style="font-size:12px;color:var(--txt2);margin-top:8px">Tienes 30 minutos. El pago va directo a la wallet de El Duende. ${esc((m.auto ? 'Se entrega solo en cuanto la red de Solana confirma el pago (suele tardar menos de un minuto).' : textoPagoRecibido()))} Esta ventana solo se cierra con ✕; si la cierras, en Tienda → 💎 PAQUETES → Tus compras pulsa «Pagar».</p>`;
  abrir('m-sol');
  const copiar = t => { try { navigator.clipboard.writeText(t); aviso('📋 Copiado', 'ok'); } catch (e) {} };
  $('b-copia-w').onclick = () => copiar(m.wallet);
  $('b-copia-m').onclick = () => copiar(sol);
  $('b-firma').onclick = () => { const f = $('in-firma').value.trim(); if (f) mandar({ t: 'pedidoFirma', codigo: m.codigo, firma: f }); };
  $('in-firma').addEventListener('keydown', e => e.stopPropagation());
  $('b-phantom').onclick = () => pagarConPhantom(m);
  if ($('b-buscar')) $('b-buscar').onclick = () => { sfx('boton', .3); aviso('🔎 Buscando tu pago en la red…', 'ok'); mandar({ t: 'pedidoBuscar', codigo: m.codigo }); };
  if (!TACTIL) cargarScript('https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js', 'sha384-mZT2gIty7ZDdOGkxfP6joZcYdMW1Jvj9dRlfpTmaJAKKXTqzygtB22k7FLe+KZC1').then(() => {
    if (!$('sol-qr') || pedidoSol !== m || !window.qrcode) return;
    const q = window.qrcode(0, 'M'); q.addData(uriSolPay(m)); q.make();
    $('sol-qr').innerHTML = q.createImgTag(4, 8);
    const img = $('sol-qr').querySelector('img'); if (img) { img.style.background = '#fff'; img.style.borderRadius = '8px'; img.alt = 'QR de pago Solana Pay'; }
  }).catch(() => { if ($('sol-qr')) $('sol-qr').textContent = ''; });
  const bsf = $('b-solflare');
  if (bsf) bsf.onclick = () => {
    aviso('Abriendo el juego dentro de Solflare: entra con tu cuenta y, en Tienda → 💎 PAQUETES → Tus compras, pulsa «Pagar» en el pedido #' + m.codigo + '.', 'ok');
    window.location.href = 'https://solflare.com/ul/v1/browse/' + encodeURIComponent(location.origin + location.pathname + location.search) + '?ref=' + encodeURIComponent(location.origin);
  };
}
// Enlace Solana Pay del pedido (monto exacto; las wallets lo leen del QR).
function uriSolPay(m) {
  return `solana:${m.wallet}?amount=${(m.lamports / 1e9).toFixed(9)}${m.ref ? '&reference=' + m.ref : ''}&label=${encodeURIComponent('DUENDE QUEST')}&message=${encodeURIComponent('Pedido #' + m.codigo)}`;
}
function cargarScript(src, sri) {
  return new Promise((ok, mal) => { const sc = document.createElement('script'); sc.src = src; if (sri) { sc.integrity = sri; sc.crossOrigin = 'anonymous'; } sc.onload = ok; sc.onerror = () => mal(new Error('No se pudo cargar ' + src)); document.head.appendChild(sc); });
}
// Wallet de Solana del navegador: Phantom, Solflare o la que inyecte
// window.solana (Backpack...). Todas aceptan connect y firmar.
function walletSol() {
  return (window.phantom && window.phantom.solana) || (window.solflare && window.solflare.isSolflare ? window.solflare : null) || window.solana || null;
}
function hayWalletSol() { return !!walletSol(); }
async function pagarConPhantom(m) {
  const prov = walletSol();
  if (!prov) {
    // En el movil el navegador no trae Phantom: se abre el juego dentro de
    // la app de Phantom (enlace universal), donde si se puede firmar; alli
    // se vuelve a pedir la compra (el pedido sin pagar caduca solo).
    if (TACTIL) {
      aviso('Abriendo el juego dentro de Phantom: entra con tu cuenta y, en Tienda → 💎 PAQUETES → Tus compras, pulsa «Pagar» en el pedido #' + m.codigo + '.', 'ok');
      window.location.href = 'https://phantom.app/ul/browse/' + encodeURIComponent(location.origin + location.pathname + location.search) + '?ref=' + encodeURIComponent(location.origin);
      return;
    }
    aviso('No encontramos Phantom en este navegador. Instálalo o paga desde otra wallet y pega la firma.'); window.open('https://phantom.app/', '_blank'); return;
  }
  try {
    // Version fija con SRI (en dic-2024 dos versiones 1.95.x de esta libreria venian con una puerta trasera).
    if (!window.solanaWeb3) await cargarScript('https://unpkg.com/@solana/web3.js@1.98.0/lib/index.iife.min.js', 'sha384-1/Ll6ABlJDlMx1URcif2stL9Fxod/1rg71YHzGqTl6Bwzi0Vq993Jt/oVLFXfUgQ');
    const { Connection, PublicKey, Transaction, SystemProgram, TransactionInstruction } = window.solanaWeb3;
    const r = await prov.connect();
    const publicKey = (r && r.publicKey) || prov.publicKey;
    if (!publicKey) throw new Error('la wallet no dio su dirección');
    const con = new Connection('https://api.mainnet-beta.solana.com', 'confirmed');
    let tx;
    if (m.metodo === 'duende') {
      // Transferencia SPL (TransferChecked) desde tu cuenta del token a la de
      // El Duende. Las cuentas y el programa del token se leen de la cadena.
      const mint = new PublicKey(m.mint), dest = new PublicKey(m.wallet);
      const [mias, suyas, infoMint] = await Promise.all([
        con.getParsedTokenAccountsByOwner(publicKey, { mint }), con.getParsedTokenAccountsByOwner(dest, { mint }), con.getAccountInfo(mint)]);
      const origen = mias.value.find(a => BigInt(a.account.data.parsed.info.tokenAmount.amount) >= BigInt(m.raw));
      if (!origen) { aviso('No tienes suficientes $DUENDE en esta wallet para este pedido.'); return; }
      if (!suyas.value.length || !infoMint) { aviso('No se pudo preparar el pago con la wallet: envía el monto a mano y pega la firma.'); return; }
      const datos = new Uint8Array(10); datos[0] = 12;   // TransferChecked
      let resto = BigInt(m.raw); for (let i = 1; i <= 8; i++) { datos[i] = Number(resto & 255n); resto >>= 8n; }
      datos[9] = m.dec;
      tx = new Transaction().add(new TransactionInstruction({ programId: infoMint.owner, data: datos, keys: [
        { pubkey: origen.pubkey, isSigner: false, isWritable: true }, { pubkey: mint, isSigner: false, isWritable: false },
        { pubkey: suyas.value[0].pubkey, isSigner: false, isWritable: true }, { pubkey: publicKey, isSigner: true, isWritable: false }] }));
    } else {
      const ix = SystemProgram.transfer({ fromPubkey: publicKey, toPubkey: new PublicKey(m.wallet), lamports: m.lamports });
      if (m.ref) ix.keys.push({ pubkey: new PublicKey(m.ref), isSigner: false, isWritable: false });
      tx = new Transaction().add(ix);
    }
    tx.feePayer = publicKey;
    tx.recentBlockhash = (await con.getLatestBlockhash()).blockhash;
    let signature;
    if (prov.signAndSendTransaction) { const res = await prov.signAndSendTransaction(tx); signature = typeof res === 'string' ? res : res && res.signature; }
    else signature = await con.sendRawTransaction((await prov.signTransaction(tx)).serialize());
    if (!signature) throw new Error('la wallet no devolvió la firma');
    aviso('Pago enviado. Comprobando…', 'ok');
    mandar({ t: 'pedidoFirma', codigo: m.codigo, firma: signature });
    cerrarModales();
  } catch (e) { aviso('No se completó el pago con tu wallet: ' + (e.message || e)); }
}

// ── SKINS PREMIUM ──
// Cada una tiene su hoja animada (los mismos cuadros que duende_anim.png).
// Hasta que baja se ve el duende de siempre.
const _halos = {};
function hojaPropia(skin) {
  const k = SKINS[skin].hoja;
  if (!IMG[k]) pedir(k);
  return IMG[k] && IMG[k].naturalWidth ? IMG[k] : IMG.anim;
}
function haloSkin(skin) {
  if (_halos[skin]) return _halos[skin];
  const c = document.createElement('canvas'); c.width = c.height = 120;
  const x = c.getContext('2d'), col = (SKINS[skin] && SKINS[skin].color) || '#ff3cf0';
  const rgb = [1, 3, 5].map(i => parseInt(col.slice(i, i + 2), 16)).join(',');
  const rg = x.createRadialGradient(60, 60, 4, 60, 60, 60);
  rg.addColorStop(0, `rgba(${rgb},.38)`); rg.addColorStop(.55, `rgba(${rgb},.14)`); rg.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = rg; x.fillRect(0, 0, 120, 120);
  return (_halos[skin] = c);
}
// Retrato para la tienda y el marco del jugador.
const retratoSkin = skin => A + 'skins/' + (SKINS[skin] ? SKINS[skin].img : 'skin_hero') + '.png';

// ── MODO DIOS (solo el dueño: el servidor decide quien lo es) ──
let diosDatos = null, diosTab = 'poderes', diosCopias = null;
function abrirDios() {
  if (!yo || !yo.dios) return;
  abrir('m-dios');
  mandar({ t: 'dios', a: 'estado' });
  pintarDios(diosDatos);
}
function dios(o) { sfx('boton', .3); mandar({ t: 'dios', ...o }); }
function pintarDiosModos() {
  document.querySelectorAll('[data-dmodo]').forEach(b => {
    const on = !!(yo && yo.diosModo && yo.diosModo[b.dataset.dmodo]);
    b.classList.toggle('sec', !on); b.textContent = b.dataset.txt + (on ? ' ✓' : '');
  });
}
function pintarDios(d) {
  if (d) diosDatos = d;
  if (!$('m-dios').classList.contains('on')) return;
  const D = diosDatos || { jugadores: [], pedidos: [], bans: [], log: [] };
  const C = $('dios-cuerpo');
  // Nivel que manda el servidor: el moderador no ve lo que mueve economia o copias (el servidor tambien lo rechaza).
  const dueno = (D.nivel || (yo && yo.diosNv)) !== 'mod';
  if (!dueno && (diosTab === 'pedidos' || diosTab === 'copias')) diosTab = 'poderes';
  let h = '<div class="tabs">' + [['poderes', '⚡ PODERES'], ['jugadores', '👥 JUGADORES'], ['pedidos', '🛒 PEDIDOS (' + D.pedidos.filter(x => x.estado !== 'esperando_pago').length + ')'], ['mod', '⛔ MODERACIÓN'], ['copias', '💾 COPIAS'], ['fallos', '🐞 FALLOS (' + (D.errc || []).length + ')']]
    .filter(([k]) => dueno || (k !== 'pedidos' && k !== 'copias'))
    .map(([k, t]) => `<button class="tab ${diosTab === k ? 'on' : ''}" data-dtab="${k}">${t}</button>`).join('') + '</div>';
  if (diosTab === 'fallos') {   // v498: errores de JavaScript de los jugadores (2D y 3D)
    const L = (D.errc || []).slice().reverse();
    h += '<p style="font-size:12px;color:var(--txt2);margin:6px 0">Fallos del juego en los equipos de los jugadores (desde el último reinicio). «×N» = a cuántos les pasó.</p>';
    h += L.length ? L.map(e => `<div style="margin:6px 0;padding:8px;border-radius:8px;background:rgba(0,0,0,.3);font-size:12px"><b>${esc(e.d || '')} v${e.v} · ${esc(e.f || '?')}:${e.l}</b> <span style="color:#fca5a5">×${e.n}</span>${e.tg ? ' · Telegram' : ''}<br>${esc(e.m)}<br><small style="opacity:.6">${new Date(e.t).toLocaleString('es-PE')}</small></div>`).join('') : '<p>Sin fallos. 👍</p>';
  } else if (diosTab === 'poderes') {
    h += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0">'
      + [['inv', '🛡️ Invencible'], ['golpe', '💥 Golpe divino'], ['vel', '⚡ Velocidad libre']].filter(([k]) => dueno || k !== 'golpe').map(([k, t]) => `<button class="btn" data-dmodo="${k}" data-txt="${t}">${t}</button>`).join('')
      + '<button class="btn sec" id="d-curar">✨ Curarme</button></div>'
      + '<p style="font-size:12px;color:var(--txt2)">Con cualquier poder encendido no ganas mTON ni subes en el ranking.</p>'
      + '<p style="margin:10px 0 4px;font-size:13px">🌀 Viajar a:</p><div style="display:flex;gap:6px;flex-wrap:wrap">'
      + Object.entries(MAPAS).filter(([, m]) => !m.instancia).map(([id, m]) => `<button class="btn sec" data-dtp="${id}" style="padding:6px 8px;font-size:11px">${esc(m.nombre)}</button>`).join('') + '</div>'
      + '<p style="margin:12px 0 4px;font-size:13px">📢 Anuncio a todo el servidor:</p><div style="display:flex;gap:6px"><input class="nombre" id="d-anuncio" maxlength="200" placeholder="Mensaje" style="margin:0;font-size:12px"><button class="btn" id="d-anunciar">Enviar</button></div>';
  } else if (diosTab === 'jugadores') {
    h += `<p style="font-size:12px;color:var(--txt2);margin:6px 0">${D.jugadores.length} conectados${dueno && D.fallosSupabase ? ` · ⚠️ ${D.fallosSupabase} fallos de Supabase desde el último reinicio` : ''}</p>`;
    // Un moderador no actua sobre otro admin; el dueño si puede expulsar o banear a un moderador.
    h += D.jugadores.map(j => { const libre = dueno || !j.gm || j.p === miId; return `<div class="mis-caja" style="margin:6px 0;padding:8px">
      <b>${j.dn ? '👑 ' : j.gm ? '🛡 ' : ''}${esc(j.n)}</b> <span style="color:var(--txt2);font-size:12px">Nv ${j.lv} · ${esc((MAPAS[j.mapa] || {}).nombre || j.mapa)}${j.inst ? ' (mazmorra)' : ''} · ${j.tipo === 'inv' ? 'invitado' : j.tipo === 'tg' ? 'Telegram' : 'web'} · ${(j.oro || 0).toLocaleString('es')} oro${j.mute ? ' · 🔇' : ''}</span>
      <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:6px">
        <button class="btn sec" data-dj="irA" data-p="${j.p}">Ir</button>${libre ? `<button class="btn sec" data-dj="traer" data-p="${j.p}">Traer</button>` : ''}
        ${dueno ? `<button class="btn sec" data-dj="oro" data-p="${j.p}">Oro</button><button class="btn sec" data-dj="skin" data-p="${j.p}">Skin</button><button class="btn sec" data-dj="paseDorado" data-p="${j.p}">${j.pd ? 'Quitar pase' : 'Pase Dorado'}</button>` : ''}
        ${libre ? `<button class="btn sec" data-dj="renombrar" data-p="${j.p}">Renombrar</button><button class="btn sec" data-dj="silenciar" data-p="${j.p}">${j.mute ? 'Quitar silencio' : 'Silenciar'}</button>
        <button class="btn sec" data-dj="expulsar" data-p="${j.p}">Expulsar</button>` : ''}${(dueno ? j.dn || j.p === miId : j.gm) ? '' : `<button class="btn" data-dj="banear" data-p="${j.p}" style="background:var(--err)">Banear</button>`}
      </div></div>`; }).join('');
  } else if (diosTab === 'pedidos') {
    const estado = { pagado: '💰 Pagado', por_verificar: '🔎 Por revisar', esperando_pago: '⏳ Esperando pago' };
    if (!D.pedidos.length) h += '<p class="centro" style="margin:16px 0;color:var(--txt2)">No hay compras pendientes.</p>';
    h += D.pedidos.slice().reverse().map(x => `<div class="mis-caja" style="margin:6px 0;padding:8px">
      <b>#${esc(x.codigo)} · ${esc(x.nombre)}</b> <span style="font-size:12px;color:var(--txt2)">($${x.usd}) · ${esc(x.jugador)}</span>
      <p style="font-size:12px;margin:4px 0">${estado[x.estado] || esc(x.estado)} · ${esc(x.monto)} · ${x.cadena ? (x.cadena.ok ? '<span style="color:var(--ok)">✅ visto en la cadena</span>' : '<span style="color:var(--err)">❌ ' + esc(x.cadena.motivo) + '</span>') : x.metodo === 'stars' ? '' : '⚠️ sin comprobar'}</p>
      ${x.firma ? `<a href="https://solscan.io/tx/${encodeURIComponent(x.firma)}" target="_blank" rel="noopener" style="font-size:11px;color:var(--cian)">Ver en Solscan ↗</a>` : ''}
      ${x.estado !== 'esperando_pago' ? `<div style="display:flex;gap:6px;margin-top:6px"><button class="btn" data-dped="entregar" data-c="${esc(x.codigo)}">🎁 Entregar</button><button class="btn sec" data-dped="anular" data-c="${esc(x.codigo)}">Anular</button></div>` : ''}
    </div>`).join('');
  } else if (diosTab === 'copias') {
    const K = diosCopias;
    h += `<p style="font-size:12px;color:var(--txt2);margin:6px 0">Una copia al día (04:00 UTC) de todo el progreso. Fuera de Cloudflare va a: <b>${!K ? '…' : K.destino === 'r2' ? 'R2 (bucket COPIAS)' : K.destino === 'telegram' ? 'tu chat de Telegram (archivo .json.gz)' : '⚠️ ningún sitio: falta el bot o ADMIN_TG_ID'}</b>. Dentro se guardan las 7 últimas.</p>`;
    h += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0"><button class="btn" id="d-copiaya">💾 Hacer copia ahora</button><button class="btn sec" id="d-subir">📤 Restaurar desde archivo…</button><input type="file" id="d-archivo" accept=".gz,application/gzip" style="display:none"></div>';
    h += !K ? '<p style="font-size:12px;color:var(--txt2)">Cargando…</p>' : !K.l.length ? '<p style="font-size:12px;color:var(--txt2)">Aún no hay copias.</p>' : K.l.map(e => `<div class="mis-caja" style="margin:6px 0;padding:8px">
      <b>${esc(e.id)} UTC</b> <span style="font-size:12px;color:var(--txt2)">· ${e.pj} personajes · ${(e.bytes / 1024).toFixed(0)} KB${e.bytes > 8 * 1024 * 1024 ? ' (⚠️ demasiado grande para subirla desde el panel)' : ''} · ${esc(e.motivo)} · ${e.fuera === 'telegram' ? '✅ en Telegram' : e.fuera === 'r2' ? '✅ en R2' : '⚠️ solo interna'}</span>
      <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:6px"><button class="btn sec" data-dcp="pj" data-id="${esc(e.id)}">♻️ Restaurar un jugador</button><button class="btn" data-dcp="mundo" data-id="${esc(e.id)}" style="background:var(--err)">Restaurar TODO</button></div></div>`).join('');
  } else {
    h += '<p style="margin:8px 0 4px;font-size:13px">⛔ Baneados</p>' + (D.bans.length ? D.bans.map(b => `<div class="fila"><span>${esc(b.n)} · ${b.hasta ? 'hasta ' + new Date(b.hasta).toLocaleString('es') : 'permanente'}${b.motivo ? ' · ' + esc(b.motivo) : ''}</span>${b.d && !dueno ? '' : `<button class="btn sec" data-dban="${b.t}">Quitar</button>`}</div>`).join('') : '<p style="font-size:12px;color:var(--txt2)">Nadie.</p>');
    h += '<p style="margin:12px 0 4px;font-size:13px">📜 Últimas acciones</p>' + (D.log.length ? D.log.slice().reverse().map(l => `<div style="font-size:12px;color:var(--txt2)">${new Date(l.t).toLocaleTimeString('es')} · ${esc(l.de)}: ${esc(l.txt)}</div>`).join('') : '<p style="font-size:12px;color:var(--txt2)">Sin acciones todavía.</p>');
  }
  C.innerHTML = h;
  pintarDiosModos();
  C.querySelectorAll('[data-dtab]').forEach(b => b.onclick = () => { diosTab = b.dataset.dtab; mandar({ t: 'dios', a: diosTab === 'copias' ? 'copias' : 'estado' }); pintarDios(); });
  const cy = $('d-copiaya'); if (cy) cy.onclick = () => { cy.disabled = true; cy.textContent = 'Copiando…'; dios({ a: 'copiaYa' }); };
  const su = $('d-subir'); if (su) {
    su.onclick = () => $('d-archivo').click();
    $('d-archivo').onchange = e => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      if (f.size > 8 * 1024 * 1024) return errorRojo('El archivo pasa de 8 MB: restáuralo desde una copia interna.');
      if (!confirm('¿Restaurar TODO el mundo desde «' + f.name + '»? Todos se desconectan y el progreso vuelve a esa copia (antes se guarda una copia de lo actual).')) return;
      const r = new FileReader();
      // En trozos: un mensaje WebSocket no pasa de 1 MiB (copias.js los junta)
      r.onload = () => {
        const b64 = String(r.result).split(',')[1] || '', T = 600 * 1024, n = Math.max(1, Math.ceil(b64.length / T));
        for (let i = 0; i < n; i++) mandar({ t: 'dios', a: 'subirCopia', i, n, b64: b64.slice(i * T, (i + 1) * T) });
      };
      r.readAsDataURL(f);
    };
  }
  C.querySelectorAll('[data-dcp]').forEach(b => b.onclick = () => {
    const id = b.dataset.id;
    if (b.dataset.dcp === 'pj') { const q = prompt('Nombre del jugador a restaurar desde la copia ' + id + ':', ''); if (q && confirm('¿Devolver a «' + q + '» a como estaba en ' + id + '? Pierde lo que ganó después.')) dios({ a: 'restaurarPj', id, quien: q }); }
    else if (confirm('¿Restaurar TODO el mundo a la copia ' + id + '? Todos se desconectan y se pierde lo jugado después (antes se guarda una copia de lo actual).') && confirm('¿Seguro? Esta acción afecta a todos los jugadores.')) dios({ a: 'restaurarMundo', id });
  });
  C.querySelectorAll('[data-dmodo]').forEach(b => b.onclick = () => dios({ a: 'modo', k: b.dataset.dmodo, v: !(yo.diosModo && yo.diosModo[b.dataset.dmodo]) }));
  C.querySelectorAll('[data-dtp]').forEach(b => b.onclick = () => { dios({ a: 'tp', mapa: b.dataset.dtp }); cerrarModales(); });
  const cu = $('d-curar'); if (cu) cu.onclick = () => dios({ a: 'curar' });
  const an = $('d-anunciar'); if (an) { $('d-anuncio').addEventListener('keydown', e => e.stopPropagation()); an.onclick = () => { const v = $('d-anuncio').value.trim(); if (v) { dios({ a: 'anuncio', m: v }); $('d-anuncio').value = ''; } }; }
  C.querySelectorAll('[data-dj]').forEach(b => b.onclick = () => {
    const a = b.dataset.dj, p = +b.dataset.p, j = D.jugadores.find(x => x.p === p);
    if (!j) return;
    if (a === 'irA' || a === 'traer') { dios({ a, p }); cerrarModales(); return; }
    if (a === 'oro') {
      const n = prompt('Oro para ' + j.n + ' (negativo para quitar):', '10000');
      if (!n) return;
      // '50.000' se leia como 50: se quitan puntos y espacios de miles y solo valen cifras.
      const v = n.replace(/[.\s]/g, '');
      if (!/^-?\d+$/.test(v)) { errorRojo('Escribe solo cifras enteras, sin comas.'); return; }
      if (confirm((+v < 0 ? '¿Quitar ' : '¿Dar ') + Math.abs(+v).toLocaleString('es') + ' oro a ' + j.n + '?')) dios({ a, p, n: +v });
    }
    else if (a === 'skin') {
      const ids = Object.keys(SKINS).filter(k => k !== 'comun');
      const id = prompt('Skin para ' + j.n + ' (antepón "-" para quitarla):\n' + ids.map(k => k + ' — ' + SKINS[k].nombre + (j.skins.includes(k) ? ' ✓' : '')).join('\n'), ids.find(k => !j.skins.includes(k)) || '');
      if (id) { const quitar = id.startsWith('-'), k = id.replace(/^-/, '').trim(); if (Object.hasOwn(SKINS, k)) dios({ a, p, id: k, quitar }); else errorRojo('No existe la skin «' + k + '».'); }
    }
    else if (a === 'paseDorado') { if (confirm((j.pd ? '¿Quitar' : '¿Activar') + ' el Pase Dorado de este mes a ' + j.n + '?' + (j.pd ? '' : ' Revisa antes que el pago llegó.'))) dios({ a, p, quitar: !!j.pd }); }
    else if (a === 'renombrar') { const n = prompt('Nuevo nombre para ' + j.n + ':', j.n); if (n) dios({ a, p, n }); }
    else if (a === 'silenciar') { const min = j.mute ? 0 : +prompt('¿Cuántos minutos silenciar a ' + j.n + '?', '30'); if (j.mute || min > 0) dios({ a, p, min }); }
    else if (a === 'expulsar') { if (confirm('¿Expulsar a ' + j.n + '?')) dios({ a, p, motivo: prompt('Motivo (opcional):', '') || '' }); }
    else if (a === 'banear') { const horas = prompt('¿Banear a ' + j.n + ' cuántas horas? (0 = para siempre)', '24'); if (horas !== null && confirm('¿Seguro que quieres banear a ' + j.n + '?')) dios({ a, p, horas: +horas, motivo: prompt('Motivo:', '') || '' }); }
    setTimeout(() => mandar({ t: 'dios', a: 'estado' }), 400);
  });
  C.querySelectorAll('[data-dped]').forEach(b => b.onclick = () => {
    const a = b.dataset.dped, codigo = b.dataset.c;
    if (a === 'entregar' && confirm('¿Entregar el pedido #' + codigo + '? Revisa antes que el pago llegó a tu wallet.')) dios({ a, codigo });
    if (a === 'anular') { const motivo = prompt('Motivo de la anulación (lo verá el jugador):', ''); if (motivo !== null) dios({ a, codigo, motivo }); }
  });
  C.querySelectorAll('[data-dban]').forEach(b => b.onclick = () => dios({ a: 'desbanear', t: +b.dataset.dban }));
}

// ── PIEDRA DE VIAJE (atajos) ──
// Un monolito con una runa que late; quien esta al lado ve su nombre.
function dibujarPiedra() {
  if (!tienePiedra(mapaId) || instancia) return;
  const x = PIEDRA_X - camX;
  if (x < -60 || x > VW + 60) return;
  const y = SUELO, lat = .55 + Math.sin(frame * .06) * .25, col = '#7dd3fc';
  sombra(x, y, 22);
  g.save();
  g.fillStyle = '#2b2440'; g.strokeStyle = '#0b0614'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(x - 15, y); g.lineTo(x - 11, y - 58); g.lineTo(x, y - 70); g.lineTo(x + 11, y - 58); g.lineTo(x + 15, y); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#3d3459'; g.fillRect(x - 9, y - 54, 4, 46);
  g.globalAlpha = lat; g.globalCompositeOperation = aditivo();
  g.strokeStyle = col; g.lineWidth = 2;
  g.beginPath(); g.moveTo(x, y - 52); g.lineTo(x - 6, y - 40); g.lineTo(x, y - 28); g.lineTo(x + 6, y - 40); g.closePath(); g.stroke();
  g.beginPath(); g.moveTo(x, y - 24); g.lineTo(x, y - 12); g.stroke();
  const halo = haloSkin('cosmico'); g.globalAlpha = lat * .6; g.drawImage(halo, x - 40, y - 80, 80, 80);
  g.restore();
  if (cuadro % 20 === 0 && !ligero) particula(PIEDRA_X + (Math.random() - .5) * 20, y - 40 - Math.random() * 20, col, .6);
  const cerca = Math.abs(P.x - PIEDRA_X) < 60;
  etiqueta(x, y - 82, 'Piedra de viaje', cerca ? '#ffe600' : '#7dd3fc', 6);
}
function abrirViajes() {
  if (!yo) return;
  const vis = yo.visitadas || [];
  let h = '<p style="font-size:13px;color:var(--txt2);margin-bottom:8px">Viaja al instante a cualquier zona que ya hayas pisado caminando. Fuera de combate; cuesta un poco de oro. Las zonas también se cruzan andando por sus bordes, sin pantalla de carga.</p>';
  for (const id in MAPAS) {
    if (!tienePiedra(id)) continue;
    const mp = MAPAS[id], costo = costoViaje(mp.nv[0]), aqui = id === mapaId, ya = vis.includes(id);
    const acc = aqui ? '<span class="precio" style="color:var(--ok)">Estás aquí</span>'
      : !ya ? '<span class="precio" style="color:var(--txt3)">Sin descubrir</span>'
      : `<span class="precio">🪙 ${costo.toLocaleString('es', { useGrouping: 'always' })}</span>${yo.oro < costo ? botonFalta(costo) : `<button class="btn" data-viaje="${id}">Viajar</button>`}`;
    h += tarjeta(`<div style="width:40px;height:40px;border-radius:8px;background:${mp.paleta.cielo[1]};border:2px solid ${mp.paleta.linea}"></div>`, esc(mp.nombre), 'Nivel ' + mp.nv[0] + '-' + mp.nv[1], acc);
  }
  $('viaje-cuerpo').innerHTML = h;
  $('viaje-cuerpo').querySelectorAll('[data-viaje]').forEach(b => b.onclick = () => { sfx('boton', .3); mandar({ t: 'viajar', mapa: b.dataset.viaje }); cerrarModales(); });
  abrir('m-viaje');
}

// ── EFECTOS ──
// Topes bajos a proposito: en un movil, 400 particulas y 80 textos a la vez
// (un combo contra un grupo) era lo que hacia caer los fotogramas.
function flotante(x, y, txt, color, tam) { textos.push({ x, y, txt, color, tam: tam || 10, t: 0 }); if (textos.length > 30) textos.shift(); }
function particula(x, y, color, vel) {
  if (parts.length >= (ligero ? 50 : 160)) return;
  parts.push({ x, y, vx: (Math.random() - .5) * vel * 2, vy: (Math.random() - .8) * vel * 1.6, color, vida: 24 + Math.random() * 16, t: 0 });
}
// Filtra en el sitio (sin crear un arreglo nuevo cada fotograma: menos
// recolector de basura, que en movil se nota como tirones).
function filtrar(arr, fn) { let j = 0; for (let i = 0; i < arr.length; i++) if (fn(arr[i])) arr[j++] = arr[i]; arr.length = j; return arr; }
// Onda de choque en el suelo (v465): enseña de verdad hasta donde llega un ataque en area.
// r: radio en px (el mismo del servidor), col: color, dur: fotogramas, grieta: rayas de suelo roto.
function onda(x, y, r, col, dur, grieta) {
  ondas.push({ x, y, r, col, dur: dur || 26, t: 0, grieta: !!grieta, ang: Math.random() * 6.28 });
  if (ondas.length > 12) ondas.shift();
}
function dibujarOndas() {
  filtrar(ondas, o => {
    o.t++;
    if (o.t > o.dur) return false;
    const k = o.t / o.dur, e = 1 - Math.pow(1 - k, 3);   // sale rapido y frena
    const x = o.x - camX, rr = Math.max(4, o.r * e), alto = rr * 0.28;
    if (x + rr < -10 || x - rr > VW + 10) return true;
    g.save();
    g.globalCompositeOperation = aditivo();
    g.globalAlpha = (1 - k) * .35; g.fillStyle = o.col;
    g.beginPath(); g.ellipse(x, o.y - 2, rr, alto, 0, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 1 - k; g.strokeStyle = o.col; g.lineWidth = 3 + 4 * (1 - k);
    g.beginPath(); g.ellipse(x, o.y - 2, rr, alto, 0, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 1.5; g.strokeStyle = '#ffffff'; g.globalAlpha = (1 - k) * .8;
    g.beginPath(); g.ellipse(x, o.y - 2, rr * .92, alto * .92, 0, 0, Math.PI * 2); g.stroke();
    // Pared de luz que sube del anillo (se ve aunque el suelo quede tapado).
    if (!ligero) {
      const gr = g.createLinearGradient(0, o.y - 2 - 46 * (1 - k), 0, o.y - 2);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, o.col);
      g.globalAlpha = (1 - k) * .45; g.fillStyle = gr;
      g.fillRect(x - rr, o.y - 2 - 46 * (1 - k), 6, 46 * (1 - k)); g.fillRect(x + rr - 6, o.y - 2 - 46 * (1 - k), 6, 46 * (1 - k));
    }
    g.globalCompositeOperation = 'source-over';
    if (o.grieta) {
      g.globalAlpha = Math.min(1, (1 - k) * 1.6); g.strokeStyle = 'rgba(40,28,18,.85)'; g.lineWidth = 2;
      for (let i = 0; i < 7; i++) {
        const a = o.ang + i * 0.9, l = Math.min(o.r * .7, 70) * Math.min(1, k * 3);
        g.beginPath(); g.moveTo(x, o.y - 1); g.lineTo(x + Math.cos(a) * l * .5, o.y - 1 + Math.sin(a) * l * .08); g.lineTo(x + Math.cos(a + .2) * l, o.y - 1 + Math.sin(a) * l * .14); g.stroke();
      }
    }
    g.restore();
    return true;
  });
  // Meteoros: caen en diagonal con estela y revientan en el suelo con su onda.
  const ahora = performance.now();
  filtrar(meteoros, m => {
    const k = (ahora - m.ini) / m.dur;
    if (k < 0) return true;
    if (k >= 1) {
      onda(m.x, m.y, 70, '#ff8a1a', 22, true);
      for (let i = 0; i < (ligero ? 6 : 14); i++) particula(m.x, m.y - 6, i % 2 ? '#ffb347' : '#ff4d1a', 4);
      if (m.mio && !m.son) { sacudir = Math.max(sacudir, 6); }
      return false;
    }
    const x = m.x - 120 * (1 - k) - camX, y = m.y - 420 * (1 - k);
    g.save(); g.globalCompositeOperation = aditivo();
    const gr = g.createLinearGradient(x - 60, y - 160, x, y);
    gr.addColorStop(0, 'rgba(255,120,30,0)'); gr.addColorStop(1, 'rgba(255,200,80,.9)');
    g.strokeStyle = gr; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - 36, y - 125); g.lineTo(x, y); g.stroke();
    g.fillStyle = '#fff1c1'; g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,120,30,.55)'; g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2); g.fill();
    g.restore();
    return true;
  });
}
function lanzarFX(tipo, x, y, escala, flip, sigue, tinte) {
  efectos.push({ tipo, x, y, escala, flip, sigue, tinte, t: 0, dx: sigue ? x - P.x : 0, dy: sigue ? y - P.y : 0 });
  if (efectos.length > 60) efectos.shift();
}

// ── DIBUJO ──
function dibujarCapa(img, desplaz, sobreSuelo, fundir) {
  if (!img || !img.naturalWidth) return;
  const e = VH / 320;
  const w = img.naturalWidth * e, h = img.naturalHeight * e;
  const y = SUELO - h + sobreSuelo * e;
  // Enteros y 1 px de solape: con coordenadas fraccionarias quedaba una
  // costura vertical visible entre mosaico y mosaico.
  let x = Math.floor(-((desplaz % w) + w) % w);
  const wi = Math.ceil(w), yi = Math.round(y), hi = Math.round(h);
  while (x < VW) { g.drawImage(img, x, yi, wi + 1, hi); x += wi; }
  // En PC el lienzo es mas alto que la imagen: su borde de arriba se
  // funde con el cielo en vez de cortar en seco (la "franja" de las mazmorras).
  if (fundir && yi > -OY) {
    const gr = g.createLinearGradient(0, yi, 0, yi + 70 * e);
    gr.addColorStop(0, fundir); gr.addColorStop(1, fundir + '00');
    g.fillStyle = gr; g.fillRect(0, yi - 1, VW, 70 * e + 1);
  }
}

/* Fondo «medieval místico» procedural (fondo2d.js). Con localStorage dq_fondo2d = '0' vuelve el fondo clásico. */
let FONDO2D = true; try { FONDO2D = localStorage.getItem('dq_fondo2d') !== '0'; } catch (e) {}
const VF = { g, mp: null, id: '', camX: 0, VW: 800, VH, OY: 0, SUELO, frame: 0, ligero: false };
function vistaFondo(mp) { VF.mp = mp; VF.id = mapaId; VF.camX = camX; VF.VW = VW; VF.OY = OY; VF.frame = frame; VF.ligero = ligero; return VF; }
function dibujarFondo(mp) {
  if (FONDO2D) { fondoCielo(vistaFondo(mp)); return; }
  const gr = g.createLinearGradient(0, -OY, 0, VH);
  gr.addColorStop(0, mp.paleta.cielo[0]); gr.addColorStop(1, mp.paleta.cielo[1]);
  g.fillStyle = gr; g.fillRect(0, -OY, VW, VH + OY);
  // Estrellas fijas (semilla por mapa).
  g.fillStyle = 'rgba(255,255,255,.5)';
  for (let i = 0; i < 40 + Math.round(OY / 8); i++) {
    const sx = ((i * 137 + mapaId.length * 53) % 997) / 997 * VW;
    const sy = ((i * 71) % 211) / 211 * (200 + OY) - OY;
    const par = .5 + .5 * Math.sin(frame * .03 + i);
    g.globalAlpha = .2 + .4 * par; g.fillRect((sx - camX * .05 + VW * 4) % VW, sy, 2, 2);
  }
  g.globalAlpha = 1;
  // El fundido solo en las mazmorras (era donde se veia la franja; en los
  // mapas abiertos pintaba una banda sobre la capa lejana).
  dibujarCapa(IMG['lejos_' + mp.fondo], camX * .25, 46, mp.instancia ? mp.paleta.cielo[1] : null);
  dibujarCapa(IMG['cerca_' + mp.fondo], camX * .5, 16, mp.instancia ? mp.paleta.cielo[1] : null);
}

function dibujarSuelo(mp) {
  if (FONDO2D) { fondoMundo(VF); return; }
  g.fillStyle = mp.paleta.suelo; g.fillRect(0, SUELO, VW, VH - SUELO);
  g.fillStyle = mp.paleta.linea; g.fillRect(0, SUELO, VW, 3);
  g.globalAlpha = .12;
  for (let x = -((camX * 1) % 40); x < VW; x += 40) g.fillRect(x, SUELO + 12, 20, 2);
  g.globalAlpha = 1;
  for (const [px, py, pw] of mp.plataformas) {
    const x = px - camX;
    if (x > VW || x + pw < 0) continue;
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x + 3, py + 4, pw, 14);
    g.fillStyle = mp.paleta.suelo; g.fillRect(x, py, pw, 14);
    g.fillStyle = mp.paleta.linea; g.fillRect(x, py, pw, 3);
    g.globalAlpha = .3; g.fillRect(x, py + 14, pw, 2); g.globalAlpha = 1;
  }
}

// ── AMBIENTE: el mundo reacciona ──
// Cada fondo tiene su "aire": luciernagas en el bosque y la selva, ceniza en
// el desierto, chispas en las tormentas, burbujas en el abismo y polvo de
// estrellas en el pueblo. Hierba en el suelo que se mece con el viento y se
// aparta al pasar el duende o un monstruo. Todo determinista (sin guardar
// estado por brizna) y sin degradados por fotograma.
const AIRE = {
  noche: { c: '#b7ff5a', n: 22, sube: -.15, brilla: 1 }, selva: { c: '#d9ff7a', n: 20, sube: -.12, brilla: 1 }, selva2: { c: '#d9ff7a', n: 20, sube: -.12, brilla: 1 },
  amanecer: { c: '#ffb36b', n: 14, sube: -.25 }, amanecer2: { c: '#ffe9a8', n: 18, sube: -.2, brilla: 1 },
  desierto: { c: '#f5d08a', n: 26, sube: .05, viento: 1.4 }, tormenta: { c: '#9be7ff', n: 16, sube: .4, viento: 1 }, tormenta2: { c: '#ff9a5a', n: 18, sube: -.35 },
  cumbres: { c: '#ffffff', n: 24, sube: .35, viento: .6 }, cavernas: { c: '#7dd3fc', n: 14, sube: -.1, brilla: 1 }, abismo: { c: '#a5f3fc', n: 20, sube: -.6 },
  acantilados: { c: '#f0abfc', n: 20, sube: -.18, brilla: 1 },
};
const HIERBA = { noche: 1, selva: 1, selva2: 1, amanecer: 1, amanecer2: 1, acantilados: 1, cumbres: .5 };
function dibujarAmbiente(mp) {
  const aire = AIRE[mp.fondo];
  const t = frame;
  if (aire && !ligero) {
    g.save(); g.globalCompositeOperation = aditivo(); g.fillStyle = aire.c;
    const n = aire.n;
    for (let i = 0; i < n; i++) {
      const sem = i * 7919 % 1000 / 1000, sem2 = i * 104729 % 997 / 997;
      const vel = .3 + sem2 * .5;
      let x = (sem * (VW + 200) + t * (aire.viento || .15) * vel * 2 - camX * (.6 + sem2 * .3)) % (VW + 200);
      if (x < 0) x += VW + 200;
      x -= 100;
      let y = (sem2 * (VH + OY) + t * aire.sube * vel) % (VH + OY);
      if (y < 0) y += VH + OY;
      y -= OY;
      x += Math.sin(t * .02 + i) * 14;
      const parpadeo = aire.brilla ? .35 + .65 * Math.max(0, Math.sin(t * .05 + i * 1.7)) : .55;
      g.globalAlpha = parpadeo * .8;
      const r = aire.brilla ? 2 : 1.5;
      g.fillRect(x - r / 2, y - r / 2, r, r);
      if (aire.brilla) { g.globalAlpha = parpadeo * .18; g.fillRect(x - 3, y - 3, 6, 6); }
    }
    g.restore();
  }
  const hz = HIERBA[mp.fondo];
  if (hz && !mp.instancia) {
    // Briznas cada ~26 px; se apartan de quien pase cerca.
    const pisan = [P.x];
    for (const q of otros.values()) if (Math.abs(q.x - P.x) < VW) pisan.push(q.x);
    for (const o of mons.values()) if (!o.muereT && !MONSTRUOS[o.k].vuela && Math.abs(o.x - P.x) < VW) pisan.push(o.x);
    g.save(); g.strokeStyle = FONDO2D ? fondoTono(mp) : mp.paleta.linea; g.lineWidth = 1.5; g.globalAlpha = (FONDO2D ? .8 : .55) * hz;
    g.beginPath();
    const x0 = Math.floor(camX / 26) * 26;
    for (let wx = x0; wx < camX + VW + 26; wx += 26) {
      const h = wx * 2654435761 % 97 / 97;
      if (h < .3) continue;
      const sx = wx - camX + h * 10;
      let incl = Math.sin(t * .04 + wx * .013) * 3;
      for (const px of pisan) { const d = wx - px; if (Math.abs(d) < 34) incl += Math.sign(d || 1) * (34 - Math.abs(d)) * .45; }
      const alto = 6 + h * 8;
      g.moveTo(sx, SUELO); g.quadraticCurveTo(sx + incl * .4, SUELO - alto * .6, sx + incl, SUELO - alto);
      g.moveTo(sx + 3, SUELO); g.quadraticCurveTo(sx + 3 + incl * .3, SUELO - alto * .4, sx + 3 + incl * .8, SUELO - alto * .7);
    }
    g.stroke(); g.restore();
  }
}

// La temporada activa: la que dice el servidor (si el reloj del movil va mal,
// igual se ve la correcta); sin dato, la del reloj local.
function temporadaYa() { return yo && yo.temp !== undefined ? TEMPORADAS.find(x => x.id === yo.temp) || null : temporadaDe(); }
// Temporada: su adorno (calabazas, arboles...) por el suelo de cada mapa.
// ── CLIMA ── (climaDe en data.js) Pocas lineas: ligero en el movil.
function dibujarClima() {
  const c = climaDe(mapaId);
  if (!c) return;
  const n = ligero ? 24 : 56, H = 450 + OY, W = VW + 40;
  if (c === 'lluvia') {
    g.globalAlpha = .35; g.strokeStyle = '#a5c8ff'; g.lineWidth = 1;
    g.beginPath();
    for (let i = 0; i < n; i++) { const x = (i * 97 + frame * 3) % W - 20, y = (i * 53 + frame * 9) % H - OY; g.moveTo(x, y); g.lineTo(x - 3, y + 12); }
    g.stroke();
  } else {
    g.globalAlpha = .8; g.fillStyle = '#f8fafc';
    for (let i = 0; i < n; i++) { const x = ((i * 97 + frame * .6 + Math.sin(frame * .02 + i) * 20) % W + W) % W - 20, y = (i * 53 + frame * 1.2) % H - OY; g.fillRect(x, y, 2, 2); }
  }
  g.globalAlpha = 1;
}
function dibujarTemporada(mp) {
  const tp = temporadaYa();
  if (!tp) return;
  const spr = spriteTexto(tp.deco, 28, '#fff', false, false);
  for (let x = 170; x < mp.ancho; x += 520) {
    const sx = x - camX;
    if (sx < -40 || sx > VW + 40) continue;
    g.globalAlpha = .25 + .1 * Math.sin(frame / 20 + x); g.fillStyle = tp.color;
    g.beginPath(); g.arc(sx, SUELO - 14, 30, 0, 7); g.fill(); g.globalAlpha = 1;
    g.drawImage(spr, sx - spr.width / 2, SUELO - spr.height + 2);
  }
}

function dibujarPortales(mp) {
  const cerca = cercano();
  mp.portales.forEach((p, i) => {
    if (p.oculto) return;
    const x = p.x - camX, y = SUELO - 48;
    if (x < -80 || x > VW + 80) return;
    g.save();
    g.translate(x, y);
    g.globalCompositeOperation = aditivo();
    for (let k = 0; k < 3; k++) {
      g.strokeStyle = (p.buscador ? ['#ffd84a', '#ff9900', '#ffe9a8'] : ['#c084fc', '#00eeff', '#ff3cf0'])[k];
      g.lineWidth = 3; g.globalAlpha = .55;
      g.beginPath();
      g.ellipse(0, 0, 24 - k * 5, 44 - k * 8, 0, frame * .05 * (k % 2 ? -1 : 1) + k, frame * .05 * (k % 2 ? -1 : 1) + k + Math.PI * 1.5);
      g.stroke();
    }
    const rg = g.createRadialGradient(0, 0, 2, 0, 0, 40);
    rg.addColorStop(0, 'rgba(192,132,252,.55)'); rg.addColorStop(1, 'rgba(192,132,252,0)');
    g.fillStyle = rg; g.globalAlpha = .8 + Math.sin(frame * .08) * .2;
    g.beginPath(); g.ellipse(0, 0, 30, 50, 0, 0, Math.PI * 2); g.fill();
    g.restore();
    const activo = cerca && cerca.tipo === 'portal' && cerca.i === i;
    // Dos lineas (nombre / nivel): en una sola, los portales vecinos del
    // pueblo se pisaban las etiquetas.
    const sube = mp.portales.some(q => q !== p && q.x < p.x && p.x - q.x < 200) ? 30 : 0;
    etiqueta(x, y - 73 - sube, p.etiqueta, activo ? '#ffe600' : '#c084fc', 7);
    if (p.nv) etiqueta(x, y - 58 - sube, /^\d/.test(p.nv) ? 'NV ' + p.nv : p.nv, activo ? '#ffe600' : 'rgba(255,255,255,.7)', 6);
  });
}

// Textos ya dibujados en un lienzo aparte: dibujar letras con fillText en
// cada fotograma era lo mas caro del juego en un movil lento (medido con
// la CPU 4x mas lenta). Una etiqueta se pinta una vez y luego solo se copia.
const _textos = new Map();
// En el movil la letra pixel de 6 px no se lee: minimo 7.
const TAM_MIN = t => Math.max(t, 8);   // 8 px: el tamano nativo de la letra pixel (nitida); con 6-7 salia borrosa en movil y en PC.
// La letra pixel solo trae el latin basico: flechas, emojis y otros simbolos
// salian como "_". Esos textos van con la letra del sistema.
const FUERA_PIXEL = /[^\x00-\xff]/;
function spriteTexto(txt, tam, color, fondo, sombra) {
  tam = TAM_MIN(tam);
  const k = tam + '|' + color + '|' + (fondo ? 1 : 0) + (sombra ? 1 : 0) + '|' + txt;
  let c = _textos.get(k);
  if (c) return c;
  c = document.createElement('canvas');
  const x = c.getContext('2d');
  const raro = FUERA_PIXEL.test(txt);
  const fs = raro ? tam + 3 : tam, baja = raro ? Math.ceil(fs * 0.25) : 0;   // la del sistema baja de la linea (g, p, emojis)
  const fu = raro ? 'bold ' + fs + 'px system-ui, sans-serif' : tam + 'px "Press Start 2P", monospace';
  x.font = fu;
  const w = Math.ceil(x.measureText(txt).width);
  c.width = w + (fondo ? 8 : 4); c.height = fs + baja + (fondo ? 7 : 4);
  x.font = fu; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  if (fondo) { x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(0, 0, c.width, c.height); }
  const bx = fondo ? 4 : 1, by = fondo ? fs + 3 : fs + 1;
  c._by = by;   // linea base: etiqueta() la alinea con la de la letra pixel
  if (sombra) { x.fillStyle = '#000'; for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1], [0, 2]]) x.fillText(txt, bx + dx, by + dy); }   // contorno: se lee sobre fondo claro y oscuro
  x.fillStyle = color; x.fillText(txt, bx, by);
  if (_textos.size > 600) _textos.delete(_textos.keys().next().value);
  _textos.set(k, c);
  return c;
}
// Las medidas tomadas antes de cargar la fuente pixel salen con la de
// respaldo: al cargarse, se tira la cache.
// La fuente se carga sin bloquear (media=print): puede llegar despues de ready, asi que la cache de textos
// tambien se vacia cada vez que termina de cargar una fuente.
if (document.fonts) {
  const limpiaTextos = () => _textos.clear();
  if (document.fonts.ready) document.fonts.ready.then(limpiaTextos).catch(() => {});
  if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', limpiaTextos);
}
// Arcoiris: 12 tonos que van rotando (pocos, para no llenar la cache de textos).
function colorTinte(tn) { return tn.color === 'arcoiris' ? 'hsl(' + (Math.floor(frame / 8) % 12) * 30 + ',90%,68%)' : tn.color; }
// Emoji ya dibujado en su lienzo (fillText de un emoji en cada fotograma es caro).
function emoji(txt, tam, x, y) {
  const c = spriteTexto(txt, tam - 3, '#fff', false, false);
  g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - tam));
}
function etiqueta(x, y, txt, color, tam, imp) {
  // Pantalla limpia: solo lo importante (imp) y lo que tienes delante (amarillo #ffe600).
  if (limpia && !imp && color !== '#ffe600') return;
  tam = TAM_MIN(tam || 7);
  txt = sinEmojiC(txt);
  const c = spriteTexto(txt, tam, color || '#fff', true, false);
  // Que no se salga por los bordes (en el movil, con 400 de ancho, los
  // nombres de los NPC del borde salian cortados).
  const m = c.width / 2 + 2;
  if (x > -c.width && x < VW + c.width) x = Math.max(m, Math.min(VW - m, x));
  // Misma linea base que una etiqueta en letra pixel (tam + 3 desde arriba).
  g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - (c._by || tam + 3)));
}

// extra (opcional): { sx, sy } estira/aplasta desde los pies; { borde } pinta
// un contorno de ese color (silueta desplazada 4 veces) que despega al
// monstruo del fondo, como en los juegos de pixel art modernos.
const CONTORNO = '#0b0614';
function dibujarHoja(k, hoja, fila, col, alto, x, y, f, alpha, tinte, blancoFlash, extra) {
  let img = IMG['sh_' + k];
  if (!img) pedir('sh_' + k);   // hoja diferida (monstruo de evento o montura ajena): se baja ya
  if (!img || !img.naturalWidth) return;
  if (blancoFlash) img = blanco('sh_' + k); else if (tinte) img = tenido('sh_' + k, tinte);
  const e = alto / hoja.ideal;
  const dw = hoja.fw * e, dh = hoja.fh * e;
  g.save();
  g.globalAlpha = alpha;
  g.translate(x, y);
  g.scale(((f > 0) !== !!hoja.izq ? 1 : -1) * (extra && extra.sx || 1), extra && extra.sy || 1);
  const sx = col * hoja.fw, sy = fila * hoja.fh;
  if (extra && extra.borde) {
    const sil = silueta('sh_' + k, extra.borde);
    if (sil) {
      const d = extra.grosor || Math.max(1, e * .9);
      g.globalAlpha = alpha * (extra.bordeA || .9);
      for (const [ox, oy] of [[-d, 0], [d, 0], [0, -d], [0, d * .6]]) g.drawImage(sil, sx, sy, hoja.fw, hoja.fh, -dw / 2 + ox, -dh + oy, dw, dh);
      g.globalAlpha = alpha;
    }
  }
  g.drawImage(img, sx, sy, hoja.fw, hoja.fh, -dw / 2, -dh, dw, dh);
  g.restore();
}

const CABEZA = .82;   // altura de la coronilla dentro del dibujo del vecino
// PNJ del pueblo pintados: assets/npc2d/<id>.png (sin la imagen, la hoja vieja).
const SPR_NPC = {}, NPC_PINTADOS = ['mercader', 'guia', 'sabio', 'artesana'];
const sprNpc = id => NPC_PINTADOS.includes(id) ? (SPR_NPC[id] || (SPR_NPC[id] = Object.assign(new Image(), { decoding: 'async', src: A + 'npc2d/' + id + '.png' }))) : null;
function dibujarNPCs(mp) {
  const cerca = cercano();
  for (const n of (mp.npcs || [])) {
    const x = n.x - camX;
    if (x < -80 || x > VW + 80) continue;
    const hoja = HOJAS[n.hoja];
    sombra(x, SUELO, 20);
    const col = hoja.mov[1] + (Math.floor(frame / 14) % 2);
    const pin = sprNpc(n.id), mira = P.x > n.x ? 1 : -1;
    if (pin && pin.naturalWidth) {   // retrato pintado (Gemini): respira y mira al jugador
      const h = 66, w = h * pin.naturalWidth / pin.naturalHeight, k = 1 + Math.sin(frame * .06 + n.x) * .015;
      g.save(); g.translate(Math.round(x), SUELO + 2); g.scale(mira, k); g.drawImage(pin, -w / 2, -h, w, h); g.restore();
    } else dibujarHoja(n.hoja, hoja, hoja.mov[0], col, 62, x, SUELO + Math.sin(frame * .05) * 1, mira, 1, null, false);
    gorroNpc(g, fiestaA.npc, x, SUELO - 62 * CABEZA + Math.sin(frame * .05), P.x > n.x ? 1 : -1, performance.now());
    const activo = cerca && cerca.tipo === 'npc' && cerca.n === n;
    if (x > -10 && x < VW + 10 && (activo || Math.abs(P.x - n.x) < 220)) etiqueta(x, SUELO - 72, n.nombre, activo ? '#ffe600' : '#00ff88', 7);   // telefono: el nombre al acercarte
    // Icono sobre el NPC (pack RPG): moneda la tienda, medalla el ranking, frasco la artesana.
    const icoNpc = { tienda: 'I_GoldCoin', ranking: 'Ac_Medal01', artesania: 'P_Green01' }[n.tipo];
    if (icoNpc) { const im = IMG['ico_' + icoNpc]; if (im && im.naturalWidth) g.drawImage(im, x - 9, SUELO - 104 + Math.sin(frame * .1) * 3, 18, 18); }
    if (n.tipo === 'guia') {
      // ❗ cuando hay una mision lista para entregar, como la bombilla de MapleStory.
      const q = yo && MISIONES[yo.mis.i];
      const dia = yo && yo.diaria;
      const lista = (q && yo.mis.p >= q.n) || (dia && !dia.ok && dia.p >= DIARIA.n);
      emoji(lista ? '❗' : '❔', lista ? 18 : 14, x, SUELO - 90 + Math.sin(frame * (lista ? .25 : .1)) * 3);
    }
  }
}

function sombra(x, pies, ancho) {
  const k = 1 - Math.min(1, (SUELO - pies) / 140);
  if (k <= .05) return;
  if (FONDO2D) { fondoSombra(g, x, sueloEn(MAPAS[mapaId], x + camX, pies, true) + 2, ancho, k); return; }
  g.save(); g.fillStyle = '#000'; g.globalAlpha = .35 * k;
  g.beginPath(); g.ellipse(x, sueloEn(MAPAS[mapaId], x + camX, pies, true) + 2, ancho * k, 5 * k, 0, 0, Math.PI * 2); g.fill(); g.restore();
}

// Color del nivel segun la diferencia con el tuyo (gris = no da casi nada,
// rojo = peligro), como en WoW.
function colorNivel(nv) {
  const dif = nv - (yo ? yo.nivel : 1);
  return dif >= 5 ? '#ff3344' : dif >= 2 ? '#ff9900' : dif <= -8 ? '#888' : dif <= -3 ? '#4ade80' : '#ffe600';
}
// Marca de peligro que no depende del color (daltonicos): ASCII porque la fuente pixel no tiene calavera.
function marcaNivel(nv) {
  const dif = nv - (yo ? yo.nivel : 1);
  return dif >= 5 ? '!! ' : dif >= 2 ? '! ' : '';
}
// Anillo de seleccion bajo los pies del objetivo (rojo enemigo, verde aliado).
function anilloSeleccion(x, pies, ancho, color) {
  g.save();
  g.strokeStyle = color; g.lineWidth = 2; g.globalAlpha = .65 + Math.sin(frame * .15) * .25;
  g.beginPath(); g.ellipse(x, pies + 2, ancho, ancho * .28, 0, 0, Math.PI * 2); g.stroke();
  g.globalAlpha = .18; g.fillStyle = color; g.fill();
  g.restore();
}
function barraMini(x, y, w, k, color) {
  g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(x - w / 2 - 1, y - 1, w + 2, 6);
  g.fillStyle = color; g.fillRect(x - w / 2, y, w * Math.max(0, Math.min(1, k)), 4);
}

// Monstruo con el arte del duende (figura2d.js): la imagen fija se dobla por
// malla (pasos ligados a lo que avanza, alas, colas, gelatina) y encima va el
// cuerpo vivo: sube en cada paso, se inclina hacia donde va, gira en vez de
// voltearse de golpe, se aplasta al recibir un golpe y cae al morir.
// Devuelve false si no hay arte (o no ha llegado): entonces se usa la hoja.
function urlRig(ar) { return A + 'cazador/rig/' + ar + '.webp?v=568'; }
function dibujarFiguraMon(o, def, x, alpha, nace, tinte, flash, extra, ahora) {
  const ar = arteDe(o.k, def);
  if (!ar) return false;
  const clave = 'ar_' + ar;
  const img0 = IMG[clave];
  if (!img0) { pedir(clave); return false; }
  if (!img0.naturalWidth) return false;
  // Velocidad real (de lo interpolado) y fase de la animacion.
  const dt = Math.min(.1, Math.max(0, (ahora - (o._ft || ahora)) / 1000));
  const vx = dt > 0 ? (o.x - (o._fx0 === undefined ? o.x : o._fx0)) / dt : 0;
  o._ft = ahora; o._fx0 = o.x;
  o._vx = (o._vx || 0) + (vx - (o._vx || 0)) * Math.min(1, dt * 10);
  const est = estiloArte(ar, def), quieto = (o.fl & FM.aturdido) || (o.fl & FM.raiz);
  let r = ritmo(est, Math.abs(o._vx), o.alto || 50);
  if (quieto || o.muereT) r *= est === 'alas' || est === 'cola' ? .25 : 0;
  o.fase = (o.fase || (o.id % 7) / 7) + r * dt;
  if (!r) { const f = o.fase % .5; if (f > .01) o.fase += Math.min(.5 - f, dt * 2); }   // termina el paso en vez de congelarse con una pata arriba
  const fObj = o.f > 0 ? 1 : -1;
  if (o.fgx === undefined) o.fgx = fObj;
  o.fgx += (fObj - o.fgx) * Math.min(1, dt * 14);   // gira en vez de voltearse de golpe
  // Imagen (con tinte) y cuadro de malla
  const usaTinte = tinte && (tiñeArte(o.k) || o.st === 3 || (o.ex && o.ex.ti));
  const img = flash ? blanco(clave) : usaTinte ? (o.st === 3 && !def.tinte && !(o.ex && o.ex.ti) ? tenido(clave, tinte) : tenidoArte(clave, tinte)) : img0;
  const marca = flash ? 'b' : usaTinte ? tinte : '';
  const mueve = Math.abs(o._vx) > 12;
  // v481: quieto respira (los que andan); andando, piernas y brazos articulados (figura2d.js).
  const anda = est === 'camina' || est === 'corre' || est === 'jefe';
  const respira = anda && !mueve && !quieto && !o.muereT && !ligero;
  // v549: si el arte tiene esqueleto (rig2d.js), camina, corre, respira y ataca con sus articulaciones.
  const rig = rigListo(ar, urlRig(ar));
  let cm = flash || rig ? null : respira ? cuadroMalla(img, clave + marca, 'respira', ahora / 2600 + (o.id % 5) / 5) : cuadroMalla(img, clave + marca, est, o.fase);
  // Cuerpo vivo
  const fa = o.fase * Math.PI * 2;
  let sx = (extra && extra.sx) || 1, sy = (extra && extra.sy) || 1, yOff = 0, rot = 0;
  if (!o.muereT && !quieto && !rig) {
    if (def.vuela) { yOff = est === 'alas' ? Math.sin(fa) * 3 - 4 : Math.sin(frame * .05 + o.id) * 4 - 4; rot = Math.max(-.22, Math.min(.22, o._vx / 600)); }
    else if (mueve && (est === 'camina' || est === 'corre' || est === 'jefe')) {
      yOff = -Math.abs(Math.sin(fa)) * (est === 'corre' ? 4 : est === 'jefe' ? 2 : 2.5);
      rot = Math.sin(fa) * .025 + Math.sign(o._vx) * Math.min(.09, Math.abs(o._vx) / 1400);
    } else if (est === 'gelatina') yOff = -Math.abs(Math.sin(fa)) * 3;
  }
  if (quieto) rot = Math.sin(frame * .35) * .08;
  // v481: zarpazo al pegar: se echa atrás, se lanza hacia delante estirándose y vuelve.
  let xAtk = 0;
  const dA = ahora - (o.atkT || -1e9);
  if (dA < 420 && !o.muereT && !quieto) {
    const k = dA < 90 ? -dA / 90 * .35 : dA < 180 ? -.35 + (dA - 90) / 90 * 1.35 : 1 - (dA - 180) / 240;
    const dir = o.f > 0 ? 1 : -1;
    xAtk = dir * k * Math.min(14, (o.w || 40) * .3);
    if (!rig) { rot += dir * k * .14; sx *= 1 + Math.max(0, k) * .1; sy *= 1 - Math.max(0, k) * .05; }
  }
  if (o.muereT) {
    const k = Math.min(1, (ahora - o.muereT) / 900);
    sy *= 1 - .45 * k; sx *= 1 + .15 * k; rot += (o.f > 0 ? -1 : 1) * .5 * k; alpha *= 1 - k;
  }
  // Medidas: el arte viene recortado al ras; la altura manda y el ancho no se pasa de la caja.
  const iw = img0.naturalWidth, ih = img0.naturalHeight;
  let dh = (o.alto || 50) * (def.jefe ? 1 : 1.08) * (0.4 + 0.6 * nace), dw = dh * iw / ih;
  const tope = (o.w || 40) * 2.6; if (dw > tope) { dh *= tope / dw; dw = tope; }
  if (rig) {
    dh = (o.alto || 50) * (def.jefe ? 1 : 1.08) * (0.4 + 0.6 * nace);
    cm = moverRig(o._rg || (o._rg = {}), ar, { vel: o._vx, alto: dh, dt, t: ahora / 1000, parado: quieto || o.muereT, atk: dA < 460 ? .2 + dA / 460 * .8 : -1, id: o.id || 0 });
    if (flash) cm = tintarRig(cm, '#ffffff', .45);
    else if (usaTinte) cm = o.st === 3 && !def.tinte && !(o.ex && o.ex.ti) ? tintarRig(cm, tinte, .45) : tintarRig(cm, tinte, .62, 'color');
  }
  const mira = (rig ? 1 : miraArte(ar)) * Math.sign(o.fgx || 1) * (.35 + .65 * Math.abs(o.fgx));
  g.save();
  g.globalAlpha = alpha * nace;
  g.translate(x + xAtk, o.y + yOff);
  g.rotate(rot);
  g.scale(mira * sx, sy);
  g.imageSmoothingEnabled = true;
  if (cm) {
    const k = rig ? dh / cm.mh : dw / cm.mw, X = rig ? -cm.ox * k : -dw / 2 - cm.px * k, Y = rig ? -cm.oy * k : -dh - cm.py * k, W = cm.width * k, H = cm.height * k;
    if (extra && extra.borde && extra.borde !== CONTORNO) {
      const sil = siluetaCuadro(cm, extra.borde), d = extra.grosor || 1.5;
      g.globalAlpha = alpha * nace * (extra.bordeA || .9);
      for (const [ox, oy] of [[-d, 0], [d, 0], [0, -d], [0, d * .6]]) g.drawImage(sil, X + ox, Y + oy, W, H);
      g.globalAlpha = alpha * nace;
    }
    g.drawImage(cm, X, Y, W, H);
  } else g.drawImage(img, -dw / 2, -dh, dw, dh);
  g.imageSmoothingEnabled = false;
  g.restore();
  return true;
}

function dibujarMonstruo(o) {
  interpolar(o);
  // Retroceso visual al recibir un golpe tuyo (se recupera en ~150 ms).
  let rx = 0;
  if (o.empuje) { const k = 1 - (performance.now() - o.empuje.t) / 150; if (k > 0) rx = o.empuje.d * 9 * k; else o.empuje = null; }
  const x = o.x - camX + rx;
  if (x < -150 || x > VW + 150) return;
  const def = MONSTRUOS[o.k];
  const hoja = HOJAS[def.hoja];
  const ahora = performance.now();
  // v462: rutina. Si lleva un rato quieto y no hay nadie cerca, se queda dormido (Zzz) hasta que alguien se acerque.
  if (o._qx === undefined || Math.abs(o.x - o._qx) > 3 || o.golpeT > o._qt) { o._qx = o.x; o._qt = ahora; }
  if (!o.muereT && !def.jefe && !o.ex && ahora - o._qt > 5000 && Math.abs(P.x - o.x) > 260) {
    g.font = 'bold 10px system-ui, sans-serif'; g.textAlign = 'center';
    for (let z = 0; z < 3; z++) { const k = ((ahora / 1400) + z / 3) % 1; g.globalAlpha = 1 - k; g.fillStyle = '#cfe3ff'; g.fillText('z', x + 8 + k * 12, o.y - (o.alto || 40) - 4 - k * 18); }
    g.globalAlpha = 1;
  }
  const elegido = objetivo && objetivo.k === 'm' && objetivo.id === o.id;
  let fila = hoja.mov[0], col = hoja.mov[1] + Math.floor(frame / 6) % hoja.mov[2], alpha = 1;
  const golpeado = ahora - o.golpeT < 260;
  const aturdido = o.fl & FM.aturdido, oveja = o.fl & FM.oveja, raiz = o.fl & FM.raiz;
  if (o.muereT) {
    // Al morir: estallido de chispas del color del monstruo y un alma que sube.
    if (!o.estallo) {
      o.estallo = 1;
      const col = (o.ex && o.ex.ti) || def.tinte || (def.jefe ? '#ff3cf0' : '#c084fc');
      for (let i = 0; i < (ligero ? 6 : def.jefe ? 30 : 14); i++) particula(o.x + (Math.random() - .5) * o.w * .6, o.y - o.alto * (.2 + Math.random() * .6), i % 3 ? col : '#ffffff', def.jefe ? 4 : 2.6);
      textos.push({ x: o.x, y: o.y - o.alto * .5, txt: '✦', color: col, tam: def.jefe ? 16 : 11, t: 0 });
    }
    const k = Math.min(1, (ahora - o.muereT) / 1500);
    fila = hoja.golpe[0]; col = hoja.muerte[0] + Math.min(hoja.muerte[1] - 1, Math.floor(k * hoja.muerte[1]));
    alpha = 1 - k;
  } else if (golpeado || o.st === 3) {
    fila = hoja.golpe[0]; col = hoja.golpe[1] + Math.floor((ahora - o.golpeT) / 130) % hoja.golpe[2];
  } else if (aturdido || raiz) col = hoja.mov[1];
  if (!def.vuela) sombra(x, o.y, o.w * .45);
  else sombra(x, o.y, o.w * .3);
  if (elegido && !o.muereT) anilloSeleccion(x, def.vuela ? sueloEn(MAPAS[mapaId], o.x, o.y, true) : o.y, Math.max(22, o.w * .6), '#ff3344');
  const nace = Math.min(1, (ahora - o.nace) / 400);
  const temblor = o.st === 3 ? (Math.random() - .5) * 5 : 0;
  if (def.jefe && !o.muereT) {
    // Aura de jefe
    g.save(); g.globalCompositeOperation = aditivo();
    const rg = g.createRadialGradient(x, o.y - o.alto / 2, 5, x, o.y - o.alto / 2, o.alto * .8);
    const c = o.st === 3 ? '255,60,60' : '255,60,240';
    rg.addColorStop(0, `rgba(${c},.28)`); rg.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = rg; g.fillRect(x - o.alto, o.y - o.alto * 1.4, o.alto * 2, o.alto * 1.6); g.restore();
  }
  if (oveja && !o.muereT) {
    // Hechizo de Llamita: una llamita que pasea (se rompe al pegarle).
    g.save();
    g.translate(x, o.y - 4 + Math.abs(Math.sin(frame * .2)) * -3); if (o.f < 0) g.scale(-1, 1);
    emoji('🦙', 30, 0, 0); g.restore();
  } else {
    // Vida propia: respiran en reposo, se aplastan al recibir un golpe y los
    // voladores aletean arriba y abajo. Contorno oscuro (dorado en elites,
    // magenta en jefes) para que no se pierdan sobre los fondos.
    const fase = frame * .09 + (o.id % 17);
    const dg = ahora - o.golpeT;
    let sx = 1, sy = 1;
    if (!o.muereT) {
      if (dg < 160) { const q = 1 - dg / 160; sx = 1 + .14 * q; sy = 1 - .12 * q; }
      else if (o.st !== 3) { sy = 1 + Math.sin(fase) * .025; sx = 1 - Math.sin(fase) * .015; }
    }
    const vuelo = def.vuela && !o.muereT ? Math.sin(fase * 1.4) * 5 : 0;
    const borde = ligero || o.muereT ? null : def.jefe && !o.an ? '#ff3cf0' : o.ex || o.an ? '#ffd84a' : CONTORNO;
    const extra = { sx, sy, borde, bordeA: def.jefe || o.ex || o.an ? .55 + Math.sin(frame * .12) * .25 : .9, grosor: def.jefe || o.ex || o.an ? 2.2 : 0 };
    const tinteM = (o.ex && o.ex.ti) || def.tinte || (o.st === 3 ? '#ff3344' : null);
    if (!dibujarFiguraMon(o, def, x + temblor, alpha, nace, tinteM, golpeado && !o.muereT && dg < 70, extra, ahora))
      dibujarHoja(def.hoja, hoja, fila, col, o.alto * (0.4 + 0.6 * nace), x + temblor, o.y + vuelo, o.f, alpha * nace, tinteM, golpeado && !o.muereT && dg < 70, extra);
  }
  if (o.muereT) return;
  if (raiz) {
    // Congelado: escarcha a los pies.
    g.save(); g.globalAlpha = .55; g.fillStyle = '#9be7ff';
    for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(x + i * 9 - 5, o.y + 2); g.lineTo(x + i * 9, o.y - 14 - (i & 1) * 6); g.lineTo(x + i * 9 + 5, o.y + 2); g.fill(); }
    g.globalAlpha = .25; g.fillRect(x - o.w / 2, o.y - o.h, o.w, o.h); g.restore();
  }
  if (aturdido) {
    // Aturdido: estrellitas girando sobre la cabeza.
    g.fillStyle = '#ffe600';
    for (let i = 0; i < 3; i++) { const a = frame * .12 + i * 2.1; g.fillRect(x + Math.cos(a) * 14 - 2, o.y - o.alto - 6 + Math.sin(a) * 4, 4, 4); }
  }
  if ((o.fl & FM.dolor) && cuadro % 9 === 0) particula(o.x + (Math.random() - .5) * o.w * .6, o.y - o.alto * Math.random(), '#7c3aed', 1);
  const cm = castMon.get(o.id);
  // Vida y nivel
  if (!def.jefe) {
    const w = 40, y = o.y - o.alto - 12;
    if (o.hp < o.mx || elegido) barraMini(x, y, w, o.hp / o.mx, '#ff3344');
    // Con el nombre solo cuando esta herido o elegido: todos a la vez llenaban la pantalla.
    // v440, telefono: el nivel solo del que peleas, el elegido o el peligroso (4+ niveles mas): menos texto en pantalla.
    if (limpia ? elegido : (o.hp < o.mx || elegido || (yo && o.nv >= yo.nivel + 4))) {   // v452: tambien en PC; v480: limpia, solo el elegido
      const tn = spriteTexto(marcaNivel(o.nv) + 'NV' + o.nv + (o.hp < o.mx || elegido ? ' ' + (o.an ? 'ANCESTRAL' : def.nombre) : ''), 6, colorNivel(o.nv), false, true);
      g.drawImage(tn, Math.round(x - tn.width / 2), Math.round(y - 4 - 10 - (o.etqNivel || 0) * 12));
    }
    if (cm) barraMini(x, y + 7, w, (ahora - cm.ini) / (cm.fin - cm.ini), cm.int ? '#ffae00' : '#aaa');
  } else {
    etiqueta(x, o.y - o.alto - 10, '👑 ' + def.nombre, '#ff3cf0', 7, true);
    if (cm) barraMini(x, o.y - o.alto - 4, 70, (ahora - cm.ini) / (cm.fin - cm.ini), cm.int ? '#ffae00' : '#aaa');
  }
}

// Monstruos amontonados: sus nombres se escalonan hacia arriba para que no
// se pisen ("Nv1 Gob1ab"). Se recalcula cada 6 fotogramas.
function escalonarEtiquetas() {
  const l = [];
  for (const o of mons.values()) if (!o.muereT && !MONSTRUOS[o.k].jefe && Math.abs(o.x - P.x) < VW) l.push(o);
  l.sort((a, b) => a.x - b.x);
  for (let i = 0; i < l.length; i++) {
    const o = l[i];
    let n = 0;
    for (let j = Math.max(0, i - 4); j < i; j++) {
      const p = l[j];
      if (o.x - p.x < 70 && Math.abs((p.y - p.alto) - (o.y - o.alto)) < 30) n = Math.max(n, (p.etqNivel || 0) + 1);
    }
    o.etqNivel = Math.min(n, 3);
  }
}
// Mascota: sigue al duende con retraso, a su espalda (las que vuelan, a la
// altura de la cabeza). El estado va en el propio duende (q.pet).
// Imagen de una mística (96 px, /assets/mascotas/<img>_s.webp): se pide una vez; null mientras carga.
const _imgMist = {};
function imgMistica(nombre) {
  let im = _imgMist[nombre];
  if (!im) { im = _imgMist[nombre] = new Image(); im.decoding = 'async'; im.src = '/assets/mascotas/' + nombre + '_s.webp'; }
  return im.complete && im.naturalWidth ? im : null;
}
// El Huevo Místico, dibujado (esmeralda con vetas de oro). prog 0..1: cuanto mas incubado, mas brilla y mas se mece.
function dibujarHuevo(alto, prog, t) {
  const w = alto * .76, h = alto;
  if (!ligero) {
    const r = alto * (.9 + prog * .7), a = .16 + prog * .3 + Math.sin(t * 3) * .05;
    const gr = g.createRadialGradient(0, -h * .5, 1, 0, -h * .5, r);
    gr.addColorStop(0, 'rgba(111,248,192,' + a.toFixed(3) + ')'); gr.addColorStop(1, 'rgba(111,248,192,0)');
    g.fillStyle = gr; g.fillRect(-r, -h * .5 - r, r * 2, r * 2);
  }
  g.beginPath(); g.moveTo(0, -h); g.bezierCurveTo(w * .62, -h, w * .6, 0, 0, 0); g.bezierCurveTo(-w * .6, 0, -w * .62, -h, 0, -h); g.closePath();
  const cu = g.createRadialGradient(-w * .16, -h * .68, 1, 0, -h * .45, h * .7);
  cu.addColorStop(0, '#b6ffe0'); cu.addColorStop(.35, '#22e39a'); cu.addColorStop(.8, '#0a8457'); cu.addColorStop(1, '#064e3b');
  g.fillStyle = cu; g.fill();
  g.lineWidth = 1.5; g.strokeStyle = '#03150d'; g.stroke();
  g.save(); g.clip();
  g.strokeStyle = '#f5c84c'; g.lineWidth = 1.3; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-w * .5, -h * .5); g.quadraticCurveTo(-w * .2, -h * .62, 0, -h * .5); g.quadraticCurveTo(w * .22, -h * .38, w * .5, -h * .5); g.stroke();
  g.beginPath(); g.moveTo(-w * .5, -h * .26); g.quadraticCurveTo(-w * .15, -h * .34, w * .05, -h * .24); g.quadraticCurveTo(w * .3, -h * .16, w * .5, -h * .26); g.stroke();
  g.fillStyle = '#ffe08a'; g.fillRect(-w * .18, -h * .8, 2, 2); g.fillRect(w * .16, -h * .7, 2, 2); g.fillRect(w * .02, -h * .4, 2, 2);
  // Casi a punto: grietas de luz.
  if (prog > .75) { g.strokeStyle = 'rgba(255,255,255,' + (.5 + Math.sin(t * 9) * .3).toFixed(2) + ')'; g.lineWidth = 1; g.beginPath(); g.moveTo(-w * .12, -h * .95); g.lineTo(w * .04, -h * .78); g.lineTo(-w * .06, -h * .66); g.lineTo(w * .1, -h * .52); g.stroke(); }
  g.restore();
}
// Mística o huevo: te sigue con retraso y a un lado (sin colisión), respira, se mueve a su manera
// (ma.anim) y deja una estela esmeralda y oro. El estado va en q.pet (mist = true).
function dibujarMistica(q, id, ma, f, pies, montado, esYo) {
  const ahora = performance.now(), t = ahora / 1000 + (q.id || 0) * .37;
  const an = ma.huevo ? 'huevo' : ma.anim;
  const lado = montado ? 66 : 38;
  let objX = q.x - f * lado, objY = pies;
  if (an === 'vuela') { objX = q.x - f * 12 + Math.cos(t * 1.7) * 22; objY = pies - 74 + Math.sin(t * 3.4) * 5; }   // círculos sobre el hombro
  else if (an === 'planea') objY = pies - 62 + Math.sin(t * 1.5) * 9;
  else if (an === 'flota') objY = (ma.vuela ? pies - 50 : pies - 7) + Math.sin(t * 2.3) * 4;
  const p = q.pet || (q.pet = { x: objX, y: objY, f, t: ahora });
  if (p.id !== id || Math.abs(p.x - objX) > 500) { p.id = id; p.x = objX; p.y = objY; p.sal = 0; p.giro = 0; }
  p.mist = true;
  const dx = objX - p.x, k = Math.min(3, (ahora - (p.t || ahora)) / 16.7);
  p.t = ahora;
  p.x += dx * (1 - Math.pow(.9, k)); p.y += (objY - p.y) * (1 - Math.pow(.84, k));
  if (an === 'vuela') p.f = -Math.sin(t * 1.7) > 0 ? 1 : -1;
  else if (Math.abs(dx) > 2) p.f = dx > 0 ? 1 : -1;
  else if (Math.abs(q.x - p.x) > 4) p.f = q.x > p.x ? 1 : -1;
  const anda = Math.abs(dx) > 3;
  const prog = ma.huevo ? (esYo && yo && yo.huevo ? Math.min(1, yo.huevo.p / Math.max(1, yo.huevo.meta)) : .3) : 0;
  // Respiración + el paso de cada una.
  const resp = Math.sin(t * 2.4);
  let oy = 0, sx = 1 - resp * .015, sy = 1 + resp * .03, rot = 0;
  if (an === 'salta') { const c = (t * (anda ? 2.6 : 1.05)) % 1, s = Math.sin(Math.min(1, c * 1.5) * Math.PI); oy = -s * (anda ? 15 : 5); if (c > .68) { sy *= .88; sx *= 1.1; } }
  else if (an === 'rebota') { const c = Math.abs(Math.sin(t * (anda ? 6 : 3.3))); oy = -c * (anda ? 10 : 5); sy *= .9 + c * .14; sx *= 1.07 - c * .09; }
  else if (an === 'corre' || an === 'trota' || an === 'camina') { if (anda) { const v = an === 'corre' ? 14 : an === 'trota' ? 10.5 : 7.5; oy = -Math.abs(Math.sin(t * v)) * (an === 'camina' ? 2 : 4.5); rot = Math.sin(t * v) * (an === 'camina' ? .04 : .07); } }
  else if (an === 'planea') rot = Math.sin(t * 1.5) * .08;
  else if (an === 'huevo') { rot = Math.sin(t * 2.2) * (.07 + prog * .16); oy = -Math.abs(Math.sin(t * 2.2)) * (1 + prog * 2); }
  // Alegría: salto al ganar oro; giro con oro doble o botín.
  if (p.sal > ahora) oy -= Math.sin((1 - (p.sal - ahora) / 420) * Math.PI) * 16;
  if (p.giro > ahora) sx *= Math.cos((1 - (p.giro - ahora) / 520) * Math.PI * 2);
  const x = Math.round(p.x - camX), y = Math.round(p.y + oy), alto = ma.huevo ? ma.alto : Math.round(ma.alto * 1.15);
  // Estela esmeralda y oro (ninguna en modo ligero).
  if (!ligero && (anda || ma.vuela || an === 'flota') && cuadro % (anda ? 7 : 16) === 0) particula(p.x + (Math.random() - .5) * alto * .5, p.y + oy - alto * (.2 + Math.random() * .5), cuadro % 14 === 0 ? 'rgba(245,200,76,.85)' : 'rgba(109,245,189,.8)', .5);
  // Sombra de las que van por el suelo.
  if (!ma.vuela && an !== 'flota') { g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(x, Math.round(p.y) + 1, alto * .3 * (1 + oy / 60), 2.5, 0, 0, Math.PI * 2); g.fill(); }
  g.save();
  g.translate(x, y); if (rot) g.rotate(rot);
  if (ma.huevo) { g.scale(sx, sy); dibujarHuevo(alto, prog, t); }
  else {
    const im = imgMistica(ma.img);
    // Aura suave (el arte ya trae su halo); se salta en modo ligero.
    if (!ligero) { const r = alto * .85, gr = g.createRadialGradient(0, -alto * .5, 1, 0, -alto * .5, r); gr.addColorStop(0, 'rgba(111,248,192,.20)'); gr.addColorStop(1, 'rgba(111,248,192,0)'); g.fillStyle = gr; g.fillRect(-r, -alto * .5 - r, r * 2, r * 2); }
    if (im) {
      g.scale(sx * p.f * (ma.mira || 1), sy);
      const sm = g.imageSmoothingEnabled;   // el lienzo es pixel art: se suaviza solo este dibujo
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(im, -alto / 2, -alto, alto, alto);
      g.imageSmoothingEnabled = sm;
    }
  }
  g.restore();
  // Recién nacida: un anillo de luz que se abre.
  if (q.petNace) {
    const c = (ahora - q.petNace) / 700;
    if (c >= 1) q.petNace = 0;
    else { g.strokeStyle = 'rgba(245,200,76,' + (1 - c).toFixed(2) + ')'; g.lineWidth = 2.5 * (1 - c) + .5; g.beginPath(); g.arc(x, y - alto * .5, 6 + c * 46, 0, Math.PI * 2); g.stroke(); }
  }
}
function dibujarMascota(q, id, f, pies, montado, esYo) {
  const ma = MASCOTAS[id];
  if (!ma) return;
  if (ma.img || ma.huevo) return dibujarMistica(q, id, ma, f, pies, montado, esYo);
  const hm = HOJAS[ma.hoja];
  if (!hm) return;
  const objX = q.x - f * (montado ? 64 : 34), objY = ma.vuela ? pies - 62 + Math.sin(frame * .07) * 6 : pies;
  const ahora = performance.now();
  const p = q.pet || (q.pet = { x: objX, y: objY, f, t: ahora });
  p.mist = false; p.id = id;
  if (Math.abs(p.x - objX) > 500) { p.x = objX; p.y = objY; }
  const dx = objX - p.x;
  // Mismo ritmo con 60 o con 20 FPS: el paso depende del tiempo pasado.
  const k = Math.min(1, (ahora - (p.t || ahora)) / 16.7);
  p.t = ahora;
  p.x += dx * (1 - Math.pow(.92, k)); p.y += (objY - p.y) * (1 - Math.pow(.85, k));
  if (Math.abs(dx) > 2) p.f = dx > 0 ? 1 : -1;
  const anda = Math.abs(dx) > 3 || ma.vuela;
  const col = hm.mov[1] + (anda ? Math.floor(frame / 6) % hm.mov[2] : 0);
  dibujarHoja(ma.hoja, hm, hm.mov[0], col, ma.alto, p.x - camX, p.y, p.f, 1, ma.tinte || null, false);
}
// ── CRIATURA COMPAÑERA (mundo vivo, Fase 4) ──
// La tuya sale de la lista de criaturas; la de los demás llega en la apariencia (cc = [tipo, apodo]).
function companeroPropio() {
  if (!criaturas || !criaturas.eq || !criaturas.eq.length) return null;
  const cr = criaturas.l.find(x => x.i === criaturas.eq[0]);
  return cr ? [cr.k, cr.a || ''] : null;
}
function dibujarCompanero(q, comp, f, pies, otroLado) {
  const def = MONSTRUOS[comp[0]], hm = def && HOJAS[def.hoja];
  if (!hm) return;
  const vuela = !!def.vuela;
  // Detrás del duende (o delante si ya va una mascota detrás), un poco más chica que en el campo.
  const lado = otroLado ? 1 : -1;
  const objX = q.x + lado * f * 46, objY = vuela ? pies - 54 + Math.sin(frame * .08) * 5 : pies;
  const ahora = performance.now();
  const p = q.comp || (q.comp = { x: objX, y: objY, f, t: ahora, k: comp[0] });
  if (p.k !== comp[0] || Math.abs(p.x - objX) > 500) { p.x = objX; p.y = objY; p.k = comp[0]; }
  const dx = objX - p.x, k = Math.min(1, (ahora - (p.t || ahora)) / 16.7);
  p.t = ahora;
  p.x += dx * (1 - Math.pow(.9, k)); p.y += (objY - p.y) * (1 - Math.pow(.85, k));
  if (Math.abs(dx) > 2) p.f = dx > 0 ? 1 : -1;
  else if (Math.abs(q.x - p.x) > 4) p.f = q.x > p.x ? 1 : -1;
  const anda = Math.abs(dx) > 3 || vuela;
  // Saltito de alegría de vez en cuando cuando está quieta.
  const brinco = !anda && ((frame + (q.id | 0) * 37) % 240) < 16 ? Math.sin(((frame + (q.id | 0) * 37) % 240) / 16 * Math.PI) * 7 : 0;
  const col = hm.mov[1] + (anda ? Math.floor(frame / 6) % hm.mov[2] : 0);
  const alto = Math.max(26, Math.min(44, (def.alto || 56) * .6));
  const sx = p.x - camX;
  if (sx < -60 || sx > VW + 60) return;
  sombra(sx, p.y, 12);
  // Con el arte del duende si lo tiene (misma animacion por malla que en el campo).
  const fig = p.fig || (p.fig = { id: (q.id | 0) + 7, fl: 0, st: 0 });
  Object.assign(fig, { k: comp[0], x: p.x, y: p.y - brinco, f: p.f, alto, w: alto });
  if (!dibujarFiguraMon(fig, def, sx, 1, 1, def.tinte || null, false, null, ahora))
    dibujarHoja(def.hoja, hm, hm.mov[0], col, alto, sx, p.y - brinco, p.f, 1, def.tinte || null, false);
  if (comp[1]) etiqueta(sx, p.y - alto - 10, comp[1], '#fde68a', 6);
}
function accesorioClase(clase, x, top, f) {
  if (clase !== 'mago' && clase !== 'sacerdote' && clase !== 'picaro') return;
  g.save();
  g.lineWidth = 1.5; g.strokeStyle = '#000';
  if (clase === 'mago') {
    // Sombrero puntiagudo con estrella.
    const b = top + 9;
    g.fillStyle = '#5b21b6';
    g.beginPath(); g.ellipse(x, b, 17, 4, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(x - 11, b - 1); g.lineTo(x + 11, b - 1); g.lineTo(x - f * 7, b - 27); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#fde047'; g.fillRect(x - f * 2 - 1.5, b - 13, 3, 3);
  } else if (clase === 'sacerdote') {
    // Aureola dorada que flota sobre la cabeza.
    const y = top - 3 + Math.sin(frame * .08) * 1.5;
    g.strokeStyle = '#fde68a'; g.lineWidth = 3; g.globalAlpha = .95;
    g.beginPath(); g.ellipse(x, y, 12, 4, 0, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(255,240,180,.35)'; g.lineWidth = 6;
    g.beginPath(); g.ellipse(x, y, 12, 4, 0, 0, Math.PI * 2); g.stroke();
  } else {
    // Capucha oscura con la cola al viento.
    const c = top + 13;
    g.fillStyle = '#1e293b';
    g.beginPath(); g.arc(x, c, 15, Math.PI, Math.PI * 2); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(x - f * 12, c - 6); g.lineTo(x - f * 30, c + 2 + Math.sin(frame * .2) * 3); g.lineTo(x - f * 12, c + 2); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#fff569'; g.fillRect(x - 14, c - 2, 28, 2);
  }
  g.restore();
}
// + estira (subiendo), - aplasta (al aterrizar). Pequeño a propósito: se nota sin deformar el pixel art.
// v412: el cuerpo acompaña al gesto (baila, salta con el puño, se menea, abre los brazos, firme).
function poseGesto(id) {
  const ge = gestos.get(id);
  if (!ge || MENOS_MOV_C) return;
  const k = (performance.now() - ge.t) / 2500;
  if (k < 0 || k >= 1) return;
  const fin = Math.min(1, (1 - k) * 6);   // vuelve suave a la postura normal
  if (ge.id === 'bailar') { g.translate(0, -Math.abs(Math.sin(k * 18)) * 6 * fin); g.rotate(Math.sin(k * 12) * .16 * fin); }
  else if (ge.id === 'victoria') { g.translate(0, -Math.abs(Math.sin(k * Math.PI * 3)) * 20 * fin); g.scale(1 - .05 * fin, 1 + .06 * fin); }
  else if (ge.id === 'pelas') { g.rotate(Math.sin(k * 34) * .13 * fin); g.translate(Math.sin(k * 34) * 2 * fin, 0); }
  else if (ge.id === 'yakche') { const a = Math.min(1, k * 5) * fin; g.scale(1 + .16 * a, 1 - .05 * a); }
  else if (ge.id === 'militar') { g.scale(1 - .03 * fin, 1 + .04 * fin); }
}
function estiramiento() {
  if (MENOS_MOV_C) return 0;
  if (P.aplasta > 0) return -P.aplasta;
  return P.suelo ? 0 : Math.max(-.06, Math.min(.1, -P.vy * .009));
}
// Estados que vuelven al duende translúcido o lo inmovilizan: siempre con un rótulo, para que no parezca un fallo.
function rotuloEstado(x, cabeza, fl) {
  const a = aurasP.get(miId) || {}, ahora = performance.now();
  const resta = k => a[k] > ahora && a[k] < Infinity ? Math.ceil((a[k] - ahora) / 1000) + ' s' : '';
  if (fl & FJ.bloque) etiqueta(x, cabeza - 16, 'CONGELADO ' + resta('bloque'), '#9be7ff', 7, true);
  else if (fl & FJ.sigilo) etiqueta(x, cabeza - 16, 'SIGILO · ataca para salir', '#c4b5fd', 6, true);
  else if (fl & FJ.aturdido) etiqueta(x, cabeza - 16, 'ATURDIDO ' + resta('aturdido'), '#fde68a', 7, true);
}
// v465: el cuerpo acompaña al movimiento. Se llama ya trasladado a los pies y girado hacia donde mira:
// x positivo = adelante. Se inclina al correr, avanza un poco al golpear y da una voltereta en el doble salto.
function posturaMovimiento(esYo, anda, atk, enAire) {
  if (atk > 0) { const k = 1 - atk / 14; g.translate(Math.sin(k * Math.PI) * 6, 0); g.rotate(Math.sin(k * Math.PI) * .08); }
  else if (anda) g.rotate(.07 + Math.sin(frame * .3) * .015);
  if (esYo && enAire && P.giro > 0 && !MENOS_MOV_C) { g.translate(0, -30); g.rotate((1 - P.giro) * Math.PI * 2); g.translate(0, 30); }
}
const SUENO = new Map();
function dibujarSueno(x, pies, dz, f, ahora) {
  // Hongos: hasta 3, cada uno sale a su tiempo y crece en 20 s.
  const H = [[-16, 0], [14, 25000], [-26, 60000]];
  for (const [dx, t0] of H) {
    const k = Math.min(1, Math.max(0, (dz - t0) / 20000));
    if (k <= 0) continue;
    const hx = x + dx, r = 6 * k;
    g.fillStyle = '#efe6d0'; g.fillRect(hx - 1.5 * k, pies - 8 * k, 3 * k, 8 * k);
    g.fillStyle = '#d63d2f'; g.beginPath(); g.arc(hx, pies - 8 * k, r, Math.PI, 0); g.fill();
    g.fillStyle = '#fff'; g.fillRect(hx - r * .5, pies - 8 * k - r * .55, 2 * k, 2 * k); g.fillRect(hx + r * .25, pies - 8 * k - r * .35, 2 * k, 2 * k);
  }
  // Zzz que suben y se apagan.
  g.save(); g.font = '900 13px var(--sans, sans-serif)'; g.textAlign = 'center';
  for (let i = 0; i < 3; i++) {
    const u = ((ahora / 2400) + i / 3) % 1;
    g.globalAlpha = Math.sin(u * Math.PI) * .9;
    g.fillStyle = '#dbeafe'; g.strokeStyle = '#1e293b'; g.lineWidth = 3;
    const zx = x + f * (10 + u * 14) + Math.sin(u * 6) * 3, zy = pies - 58 - u * 34, tz = 9 + u * 8;
    g.font = `900 ${tz.toFixed(0)}px sans-serif`; g.strokeText('Z', zx, zy); g.fillText('Z', zx, zy);
  }
  g.restore();
}
function dibujarDuende(q, esYo) {
  const x = q.x - camX;
  let pies = q.y;
  if (x < -120 || x > VW + 120) return;
  const skin = esYo ? (probando && performance.now() < probando.hasta ? probando.skin : yo.skin) : q.sk;
  const muerto = esYo ? P.muerto : q.muerto;
  const herido = (esYo ? P.herido : q.herido) > 0;
  const f = esYo ? P.f : q.f;
  const atk = esYo ? P.atk : q.atk;
  // Los demas: anda si de verdad se desliza en pantalla (velocidad interpolada), no solo por el estado que llego (v453: sin patinar).
  const anda = esYo ? Math.abs(P.vx) > .5 && P.suelo : q.a !== 2 && (q.vxI !== undefined ? Math.abs(q.vxI) > .03 : q.a === 1);
  const enAire = esYo ? !P.suelo : q.a === 2;
  const fl = esYo ? P.fl : (q.fl || 0);
  const id = esYo ? miId : q.id;
  const elegido = objetivo && objetivo.k === 'p' && objetivo.id === id;
  const clase = esYo ? yo.clase : q.cl;
  const mo = !muerto && MONTURAS[esYo ? yo.montado : q.mo];
  sombra(x, pies, mo ? 30 : 18);
  // v484: a los 5 min sin moverse se duerme: Zzz y hongos que crecen a sus pies (solo dibujo).
  { const ahS = performance.now(), su = SUENO.get(id) || {}, kq = Math.round(q.x) + ',' + Math.round(pies) + (anda || enAire || atk || muerto || mo ? 'm' + ahS : '');
    if (su.k !== kq) { su.k = kq; su.t = ahS; SUENO.set(id, su); }
    const dz = ahS - su.t - DORMIR_MS;
    if (dz > 0) dibujarSueno(x, pies, dz, f, ahS); }
  // v465: estela de velocidad en el dash (lineas que se quedan atras).
  if (esYo && P.dash > 0 && !muerto) {
    g.save(); g.globalCompositeOperation = aditivo();
    for (let i = 0; i < 4; i++) {
      const yy = pies - 12 - i * 13, l = 46 + ((frame + i * 7) % 5) * 8;
      const gr = g.createLinearGradient(x - f * (l + 10), 0, x - f * 6, 0);
      gr.addColorStop(0, 'rgba(0,238,255,0)'); gr.addColorStop(1, 'rgba(160,250,255,.75)');
      g.strokeStyle = gr; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - f * (l + 10), yy); g.lineTo(x - f * 6, yy); g.stroke();
    }
    g.restore();
  }
  if (elegido) anilloSeleccion(x, pies, mo ? 34 : 24, (duelo && duelo.con === id) || (!esYo && esFaccEnemiga(q)) ? '#ff3344' : '#00ff88');
  if (mo) {
    // La montura camina bajo el duende, que va subido encima.
    const hm = HOJAS[mo.hoja];
    const col = anda ? hm.mov[1] + Math.floor(frame / 5) % hm.mov[2] : hm.mov[1];
    dibujarHoja(mo.hoja, hm, hm.mov[0], col, mo.alto, x, pies, f, 1, mo.tinte || null, false);
  }
  const piesOrig = pies;
  const masc = esYo ? (yo.exped && mascotaViaja(yo.mascota) ? '' : yo.mascota) : q.ma;   // de expedicion no se ve (las místicas y el huevo no viajan)
  if (masc && !muerto && !(fl & FJ.sigilo)) dibujarMascota(q, masc, f, piesOrig, !!mo, esYo);
  // Criatura compañera (la primera del equipo): va al otro lado, con su apodo.
  const comp = esYo ? companeroPropio() : q.cc;
  if (comp && !muerto && !(fl & FJ.sigilo) && !instancia) dibujarCompanero(q, comp, f, piesOrig, !!masc || !!mo);
  pies = pies - (mo ? mo.dy : 0);
  g.save();
  if (muerto) g.globalAlpha = .35;
  else if (fl & FJ.sigilo) g.globalAlpha = esYo ? .62 : .2;
  else if (herido && Math.floor(frame / 3) % 2) g.globalAlpha = .78;
  const escudo = esYo ? P.escudo : q.escudo;
  const fuego = esYo ? P.fuego : q.fuego;
  const skd = SKINS[skin];
  if ((skin === 'legendaria' || (skd && skd.premium)) && !muerto) {
    // Aura del color de la skin: un halo cacheado que late, y chispas en las premium.
    const halo = haloSkin(skin);
    const lat = 1 + Math.sin(frame * .08) * .08;
    g.save(); g.globalCompositeOperation = aditivo();
    g.drawImage(halo, x - 60 * lat, pies - 90 * lat - (1 - lat) * 30, 120 * lat, 120 * lat);
    g.restore();
    if (skd.premium && cuadro % (ligero ? 14 : 6) === 0) particula(q.x + (Math.random() - .5) * 34, pies - 10 - Math.random() * 50, skd.color, .8);
  }
  // Skin de pago aun sin bajar: se pide y mientras tanto se ve el duende base.
  const kPago = skd && skd.anim || skin === 'comun' ? null : SKINS[skin] ? SKINS[skin].img : 'skin_hero';
  if (kPago && !IMG[kPago]) pedir(kPago);
  const hojaSkin = skd && skd.anim ? hojaPropia(skin) : (skin === 'comun' || !(IMG[kPago] && IMG[kPago].naturalWidth)) ? IMG.anim : null;
  if (hojaSkin && ANIM && IMG.anim.naturalWidth) {
    // Duende base: la hoja animada de verdad (reposo / caminar / atacar / herido).
    let lista = ANIM_IDX.reposo, vel = 14;
    if (atk > 0) lista = ANIM_IDX.ataca;
    else if (herido) { lista = ANIM_IDX.herido; vel = 6; }
    else if (anda || enAire) { lista = ANIM_IDX.camina; vel = 5; }
    let idx = atk > 0 ? lista[Math.min(lista.length - 1, Math.floor((1 - atk / 14) * lista.length))] : lista[Math.floor(frame / vel) % lista.length];
    // Al morir cae (tambalea, se desploma y queda tendido) en vez de quedarse de pie medio transparente.
    const tMuerto = tiempoMuerto(q, muerto, frame);
    if (muerto) { idx = ANIM_IDX.muere[Math.min(2, Math.floor(tMuerto / 7))]; g.globalAlpha = 1 - Math.min(1, tMuerto / 40) * .55; }
    const [cw, ch] = ANIM.celda;
    const alto = FIS.jugH / (ANIM.altoDePie || 1);
    const ancho = alto * (cw / ch);
    g.translate(x, pies);
    if (f < 0) g.scale(-1, 1);
    if (esYo && !mo && !muerto) { const e = estiramiento(); if (e) g.scale(1 - e * .55, 1 + e); }
    if (!mo && !muerto) posturaMovimiento(esYo, anda, atk, enAire);
    if (!muerto) poseGesto(esYo ? miId : q.id);
    g.drawImage(hojaSkin, idx * cw, 0, cw, ch, -ancho / 2, -alto, ancho, alto);
  } else {
    // Skins de pago: una sola imagen, animada por codigo (respira, rebota al
    // andar, se inclina al golpear) igual que en el arcade.
    const kImg = SKINS[skin] ? SKINS[skin].img : 'skin_hero';
    const img = IMG[kImg];
    // Marioneta articulada (marioneta.js): piezas recortadas del mismo PNG. Sin mapa o sin imagen, la figura fija de abajo.
    const mar = img && img.naturalWidth ? marioneta(kImg, img) : null;
    if (mar) {
      g.translate(x, pies);
      if (f < 0) g.scale(-1, 1);
      if (esYo && !mo && !muerto) { const e = estiramiento(); if (e) g.scale(1 - e * .55, 1 + e); }
    if (!mo && !muerto) posturaMovimiento(esYo, anda, atk, enAire);
      if (!muerto) poseGesto(esYo ? miId : q.id);
      dibujarMarioneta(g, mar, q, 66, frame, anda && !mo, enAire && !mo, atk > 0 ? Math.min(1, atk / 14) : 0, herido, muerto);
    } else if (img && img.naturalWidth) {
      const h = 66, w = Math.min(h * img.naturalWidth / img.naturalHeight, 110);
      const rebote = anda ? Math.abs(Math.sin(frame * .25)) * 4 : Math.sin(frame * .06) * 1.2;
      const incl = atk > 0 ? .18 : anda ? Math.sin(frame * .25) * .04 : 0;
      g.translate(x, pies - rebote);
      if (f < 0) g.scale(-1, 1);
      g.rotate(incl);
      if (!muerto) poseGesto(esYo ? miId : q.id);
      const sq = enAire ? .06 : 0;
      g.drawImage(img, -w / 2, -h * (1 + sq), w, h * (1 + sq));
    }
  }
  g.restore();
  // Todas las clases comparten el sprite del duende: un accesorio dibujado
  // las distingue de un vistazo (sombrero, aureola, capucha).
  if (!muerto && !(fl & FJ.sigilo && !esYo) && !(skd && skd.hoja)) accesorioClase(clase, x, pies - (hojaSkin ? FIS.jugH : 66), f);
  // Modo Dios invencible: anillo dorado.
  if (!muerto && (esYo ? yo.dios && yo.diosModo && yo.diosModo.inv : q.gi)) { g.save(); g.strokeStyle = '#ffd84a'; g.globalAlpha = .55 + Math.sin(frame * .15) * .25; g.lineWidth = 2.5; g.beginPath(); g.ellipse(x, pies - 32, 32, 44, 0, 0, Math.PI * 2); g.stroke(); g.restore(); }
  if (escudo) { g.save(); g.strokeStyle = '#00eeff'; g.globalAlpha = .6 + Math.sin(frame * .2) * .2; g.lineWidth = 2; g.beginPath(); g.ellipse(x, pies - 30, 30, 40, 0, 0, Math.PI * 2); g.stroke(); g.restore(); }
  if (fl & FJ.escudoPoder) { g.save(); g.strokeStyle = '#ffe9a8'; g.fillStyle = 'rgba(255,233,168,.12)'; g.globalAlpha = .7 + Math.sin(frame * .12) * .2; g.lineWidth = 2; g.beginPath(); g.ellipse(x, pies - 30, 27, 37, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.restore(); }
  if (fl & FJ.bloque) { g.save(); g.globalAlpha = .3; g.fillStyle = '#9be7ff'; g.fillRect(x - 22, pies - 66, 44, 68); g.globalAlpha = .9; g.strokeStyle = '#e0f7ff'; g.lineWidth = 2; g.strokeRect(x - 22, pies - 66, 44, 68); g.restore(); }
  if (esYo && !muerto) rotuloEstado(x, pies - (hojaSkin ? FIS.jugH : 66), fl);
  if (fl & FJ.muro) { g.save(); g.fillStyle = '#cbd5e1'; g.strokeStyle = '#475569'; g.globalAlpha = .85; const sx = x + f * 18; g.beginPath(); g.moveTo(sx - 9, pies - 46); g.lineTo(sx + 9, pies - 46); g.lineTo(sx + 9, pies - 26); g.lineTo(sx, pies - 16); g.lineTo(sx - 9, pies - 26); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  if ((fl & FJ.renovar) && cuadro % 8 === 0) particula(q.x + (Math.random() - .5) * 24, pies - Math.random() * 50, '#4ade80', 1);
  if ((fl & FJ.supresion) && cuadro % 6 === 0) particula(q.x + (Math.random() - .5) * 24, pies - Math.random() * 60, '#e0e7ff', 1);
  if ((fl & FJ.grito) && cuadro % 14 === 0) particula(q.x + (Math.random() - .5) * 20, pies - 4, '#ff6633', 1);
  if ((fl & FJ.evasion) && cuadro % 5 === 0) particula(q.x - f * 14, pies - 20 - Math.random() * 30, '#94a3b8', 1);
  if (fuego) { for (let i = 0; i < 2; i++) particula(q.x + (Math.random() - .5) * 20, pies - 20 - Math.random() * 30, Math.random() < .5 ? '#ff6400' : '#ffe600', 1.5); }
  // Lanzando: chispas en las manos (el color de la clase).
  const lanza = esYo ? castYo : castOtros.get(q.id);
  if (lanza && (lanza.id === 'pescar' || lanza.id === 'pica')) dibujarSedal(x, pies, f, lanza.id === 'pica');
  // v486: el arma propia se ve en el golpe: barre en arco delante del duende.
  { const apQ = esYo ? apYo() : q.ap; if (apQ && atk > 0 && !muerto && !mo) { const k = 1 - Math.min(1, atk / 14);
    g.save(); g.translate(x + f * 8, pies - 36); g.scale(f, 1); g.rotate(-1.5 + k * 2.6); dibujarArmaPropia(g, apQ, 0, 0, 0.42, performance.now() / 1000); g.restore(); } }
  if (lanza && cuadro % 3 === 0) particula(q.x + f * 12, pies - 34, CLASES[clase] ? CLASES[clase].color : '#fff', 1.2);
  // Nombre y nivel
  const nom = esYo ? yo.nombre : q.n, lv = esYo ? yo.nivel : q.lv;
  // Si otro duende esta pegado al propio, su nombre baja una linea: antes
  // se encimaban ("ClaudeTest · Nv1Duendecillo Bot").
  const baja = !esYo && Math.abs(q.x - P.x) < 110 && Math.abs(q.y - P.y) < 40 ? 15 : 0;
  const tn = TINTES[esYo ? yo.tinte : q.tn];
  const hostil = !esYo && esFaccEnemiga(q);
  const colNom = hostil ? '#ff4d4d' : tn ? colorTinte(tn) : esYo ? '#ffe600' : (CLASES[clase] ? CLASES[clase].color : (SKINS[skin] ? SKINS[skin].color : '#fff'));
  pies = piesOrig;
  const esGm = esYo ? (yo.dios ? (yo.diosNv === 'dueno' ? 2 : 1) : 0) : q.gm;
  // v440, telefono: tu propio nombre no (ya sabes quien eres) y de los demas solo el nombre, sin hermandad ni titulo.
  const sinNombre = TACTIL && esYo && !muerto;
  if (!sinNombre) etiqueta(x, pies + 16 + baja, (muerto ? '💀 ' : '') + (esGm === 2 ? 'DUEÑO ' : esGm ? 'MOD ' : '') + (hostil ? '⚔ ' : '') + nom + ' · NV' + lv, esGm ? '#ffd84a' : colNom, 6);
  // Hermandad y titulo debajo; si otro duende esta pegado al tuyo, solo su
  // nombre (en el suelo no caben dos pilas de etiquetas).
  const hn = TACTIL ? '' : esYo ? (hermandad ? hermandad.nombre : '') : (baja ? '' : q.hn);
  let linea = pies + 31 + baja;
  if (hn) { etiqueta(x, linea, '<' + hn + '>', HERM_COLORES[(esYo ? hermandad && hermandad.color : q.hc) | 0] || '#4ade80', 5); linea += 15; }
  const ti = TACTIL ? '' : esYo ? tituloDe(yo.titulo) : (baja ? '' : q.ti);
  if (ti) etiqueta(x, linea, '« ' + ti + ' »', '#c084fc', 5);
  if (!esYo && (q.hp < q.mx || elegido) && !muerto) barraMini(x, pies - 78, 36, q.hp / q.mx, '#4ade80');
  if (!esYo && lanza) barraMini(x, pies - 71, 36, (performance.now() - lanza.ini) / (lanza.fin - lanza.ini), '#ffe600');
  const ge = gestos.get(esYo ? miId : q.id);
  if (ge) {
    const k = (performance.now() - ge.t) / 2500;
    if (k >= 1) gestos.delete(esYo ? miId : q.id);
    else { const salto = ge.id === 'bailar' || ge.id === 'huayno' ? Math.abs(Math.sin(k * 18)) * 10 : Math.sin(k * 3.14) * 6; emoji(GESTOS[ge.id].e, 26, x + (ge.id === 'bailar' ? Math.sin(k * 24) * 6 : 0), pies - 92 - salto); }
  }
  const bb = burbujas.get(esYo ? miId : q.id);
  if (bb && performance.now() < bb.hasta) burbuja(x, pies - 84, bb.txt);
}

const _burbujas = new Map();   // texto -> { lineas, w } (medir cada fotograma costaba)
function burbuja(x, y, txt) {
  g.font = '11px system-ui, sans-serif';
  let m = _burbujas.get(txt);
  if (!m) {
    const lineas = [];
    let l = '';
    for (const p of txt.split(' ')) { if (g.measureText(l + ' ' + p).width > 150) { lineas.push(l); l = p; } else l = l ? l + ' ' + p : p; }
    if (l) lineas.push(l);
    m = { lineas, w: Math.min(160, Math.max(...lineas.map(s => g.measureText(s).width))) + 12 };
    if (_burbujas.size > 50) _burbujas.delete(_burbujas.keys().next().value);
    _burbujas.set(txt, m);
  }
  const { lineas, w } = m;
  const h = lineas.length * 13 + 8;
  g.fillStyle = 'rgba(255,255,255,.92)';
  g.beginPath(); g.roundRect ? g.roundRect(x - w / 2, y - h, w, h, 6) : g.rect(x - w / 2, y - h, w, h); g.fill();
  g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x + 5, y); g.lineTo(x, y + 6); g.fill();
  g.fillStyle = '#111'; g.textAlign = 'center';
  lineas.forEach((s, i) => g.fillText(s, x, y - h + 15 + i * 13));
}

// Bolas de fuego: la posicion se extrapola desde la ultima foto del
// servidor con su velocidad, asi se mueven fluidas a 60 fps.
// La bola se dibuja una vez en un lienzo aparte y luego solo se copia: crear
// un degradado radial por bala y por fotograma costaba caro en movil.
const _bola = {};
function spriteBola(jefe) {
  const k = jefe ? 1 : 0;
  if (_bola[k]) return _bola[k];
  const r = (jefe ? 9 : 7) * 2.6, c = document.createElement('canvas');
  c.width = c.height = Math.ceil(r * 2);
  const x = c.getContext('2d'), col = jefe ? '255,60,240' : '192,132,252';
  const rg = x.createRadialGradient(r, r, 1, r, r, r);
  rg.addColorStop(0, 'rgba(255,255,255,.95)'); rg.addColorStop(.35, `rgba(${col},.85)`); rg.addColorStop(1, `rgba(${col},0)`);
  x.fillStyle = rg; x.beginPath(); x.arc(r, r, r, 0, Math.PI * 2); x.fill();
  return (_bola[k] = c);
}
function dibujarBalas() {
  const ahora = performance.now();
  if (balas.length) g.globalCompositeOperation = aditivo();
  for (const b of balas) {
    const dt = Math.min(0.2, (ahora - b.t) / 1000);
    const x = b.x + b.vx * dt - camX, y = b.y + b.vy * dt;
    if (x < -20 || x > VW + 20) continue;
    const img = spriteBola(b.jefe);
    g.drawImage(img, x - img.width / 2, y - img.height / 2);
    if (cuadro % 3 === 0) particula(x + camX - Math.sign(b.vx) * 6, y, b.jefe ? '#ff3cf0' : '#c084fc', 1.2);
  }
  g.globalCompositeOperation = 'source-over';
}

function dibujarEfectos() {
  dibujarBalas();
  dibujarOndas();
  filtrar(efectos, f => {
    const [fw, fh, n, tpf] = FX[f.tipo];
    const img = f.tinte ? tenido('fx_' + f.tipo, f.tinte) : IMG['fx_' + f.tipo];
    const i = Math.floor(f.t / tpf);
    f.t++;
    if (i >= n) return false;
    if (!img || !img.width) return true;
    const x = (f.sigue ? P.x + f.dx : f.x) - camX, y = f.sigue ? P.y + f.dy : f.y;
    g.save(); g.globalCompositeOperation = aditivo(); g.translate(x, y); if (f.flip) g.scale(-1, 1);
    g.drawImage(img, i * fw, 0, fw, fh, -fw * f.escala / 2, -fh * f.escala / 2, fw * f.escala, fh * f.escala);
    g.restore();
    return true;
  });
  filtrar(parts, p => {
    p.t++; p.x += p.vx; p.y += p.vy; p.vy += .15; p.vx *= .97;
    if (p.t > p.vida) return false;
    g.globalAlpha = 1 - p.t / p.vida; g.fillStyle = p.color; g.fillRect(p.x - camX, p.y, 3, 3);
    return true;
  });
  g.globalAlpha = 1;
  // Monedas que saltan del monstruo y vuelan hacia el duende.
  filtrar(monedas, c => {
    c.t++;
    if (c.t > 22) { c.vx += (P.x - c.x) * .012; c.vy += ((P.y - 30) - c.y) * .012; c.vx *= .9; c.vy *= .9; }
    else { c.vy += .35; if (c.y > SUELO - 4) { c.y = SUELO - 4; c.vy *= -.45; } }
    c.x += c.vx; c.y += c.vy;
    if (c.t > 70 || (c.t > 22 && Math.hypot(P.x - c.x, P.y - 30 - c.y) < 14)) return false;
    const img = IMG.coin;
    if (img && img.naturalWidth) { const s = 11 * Math.abs(Math.cos(c.t * .25)) + 2; g.drawImage(img, c.x - camX - s / 2, c.y - 6, s, 12); }
    return true;
  });
  filtrar(textos, t => {
    t.t++; t.y -= .7;
    if (t.t > 60) return false;
    g.globalAlpha = Math.min(1, (60 - t.t) / 20);
    const c = t.spr || (t.spr = spriteTexto(t.txt, TACTIL ? Math.round(t.tam * 1.25) : t.tam, t.color, false, true));
    g.drawImage(c, Math.round(t.x - camX - c.width / 2), Math.round(t.y - t.tam));
    return true;
  });
  g.globalAlpha = 1;
}

// Proyectiles de vara y hechizos: viajan del lanzador al objetivo (aunque
// este se mueva) y estallan al llegar.
function dibujarProyectiles() {
  const ahora = performance.now();
  if (!proyectiles.length) return;
  g.save(); g.globalCompositeOperation = aditivo();
  filtrar(proyectiles, p => {
    const k = (ahora - p.ini) / p.dur;
    if (k < 0) return true;
    const tx = p.o.x, ty = p.o.y - (p.o.alto || 50) / 2;
    if (k >= 1) {
      for (let i = 0; i < (p.fuego ? 16 : 6); i++) particula(tx, ty, p.color, p.fuego ? 4 : 2.5);
      return false;
    }
    const x = p.x0 + (tx - p.x0) * k - camX, y = p.y0 + (ty - p.y0) * k - Math.sin(k * Math.PI) * 14;
    g.globalAlpha = .35; g.fillStyle = p.color; g.beginPath(); g.arc(x, y, p.r * 1.9, 0, 7); g.fill();
    g.globalAlpha = 1; g.beginPath(); g.arc(x, y, p.r, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, p.r * .45, 0, 7); g.fill();
    if (cuadro % 2 === 0) particula(x + camX, y, p.color, .8);
    return true;
  });
  g.restore();
}
// Zonas de peligro en el suelo (jefes de mazmorra): primero el aviso
// (borde rojo que parpadea), despues el golpe (relleno). Hay que salir.
function dibujarZonas() {
  for (const z of zonas) {
    const x0 = z.x0 - camX, x1 = z.x1 - camX;
    if (z.j && !z.act && (x1 < 0 || x0 > VW)) {
      // Zona dorada fuera de la pantalla: flecha en el borde.
      const der = x0 > VW, ax = der ? VW - 16 : 16, ay = SUELO - 70 + Math.sin(frame * .2) * 4;
      g.save(); g.fillStyle = '#facc15';
      g.beginPath(); g.moveTo(ax + (der ? 12 : -12), ay); g.lineTo(ax - (der ? 6 : -6), ay - 12); g.lineTo(ax - (der ? 6 : -6), ay + 12); g.fill();
      g.restore();
      etiqueta(der ? VW - 54 : 54, ay - 18, 'REÚNANSE', '#facc15', 7, true);
      continue;
    }
    if (x1 < -10 || x0 > VW + 10) continue;
    const col = z.color || '#ff3344';
    g.save();
    if (z.act) {
      g.globalAlpha = .35 + Math.random() * .15; g.fillStyle = col; g.fillRect(x0, SUELO - 130, x1 - x0, 132);
      g.globalAlpha = .9; g.fillRect(x0, SUELO - 4, x1 - x0, 6);
    } else if (z.j) {
      // Zona para aguantar JUNTOS (banda): columna dorada que llama a entrar.
      g.globalAlpha = .16 + Math.abs(Math.sin(frame * .12)) * .14; g.fillStyle = col; g.fillRect(x0, SUELO - 120, x1 - x0, 122);
      g.globalAlpha = .95; g.strokeStyle = col; g.lineWidth = 3; g.strokeRect(x0, SUELO - 120, x1 - x0, 122);
      g.globalAlpha = 1; etiqueta((x0 + x1) / 2, SUELO - 128 - Math.abs(Math.sin(frame * .15)) * 6, 'REÚNANSE AQUÍ', col, 8, true);
    } else {
      g.globalAlpha = .18 + Math.abs(Math.sin(frame * .2)) * .25; g.fillStyle = col; g.fillRect(x0, SUELO - 6, x1 - x0, 8);
      g.globalAlpha = .9; g.strokeStyle = col; g.lineWidth = 2; g.setLineDash([6, 4]); g.strokeRect(x0, SUELO - 120, x1 - x0, 122);
    }
    g.restore();
  }
}

function dibujar() {
  const mp = MAPAS[mapaId];
  // Anticipación (look-ahead): al correr, la cámara se adelanta un 12 % de la pantalla; quieto, vuelve poco a poco.
  const mira = Math.abs(P.vx) > 1 ? Math.sign(P.vx) * VW * .12 : P.f * VW * .04;
  camAdelanto += (mira - camAdelanto) * (MENOS_MOV_C ? 1 : .035);
  const objCam = Math.max(0, Math.min(mp.ancho - VW, P.x - VW / 2 + camAdelanto));
  camX += (objCam - camX) * .15;
  if (mp.ancho <= VW) camX = (mp.ancho - VW) / 2;
  g.save();
  g.translate(0, OY);
  if (sacudir > 0) { g.translate((Math.random() - .5) * sacudir * (MENOS_MOV_C ? 0.15 : 1), (Math.random() - .5) * sacudir * (MENOS_MOV_C ? 0.15 : 1)); sacudir *= .85; if (sacudir < .5) sacudir = 0; }
  dibujarFondo(mp);
  dibujarSuelo(mp);
  if (mapaId === 'casa') dibujarCasaFondo();   // v485: interior (tapa el paisaje)
  if (mapaId === 'patio') dibujarPatioFondo();   // v487
  dibujarAmbiente(mp);
  dibujarZonas();
  dibujarMuros();
  dibujarTemporada(mp);
  if (hayFiesta(mp) && mapaId !== 'casa') fiestaFondo(fiestaA, paramFiesta(mp));
  dibujarPortales(mp);
  dibujarPiedra();
  dibujarNPCs(mp);
  dibujarVecinos();
  dibujarSecretos();
  if (mapaId === 'casa') dibujarCasa();   // v485
  if (mapaId === 'patio') dibujarPatio();   // v487
  dibujarCofres();
  dibujarNodos();
  dibujarVasijas();
  dibujarAldea(mp);
  dibujarLluvia();
  dibujarCaravana();
  dibujarPesquero();
  dibujarVitrina();
  if (cuadro % 6 === 0) escalonarEtiquetas();
  if (esp2.size) dibujarEsp2();   // v491: debajo de los monstruos
  for (const o of mons.values()) dibujarMonstruo(o);
  dibujarMarcasEspeciales();
  for (const q of otros.values()) { if (fueraDeFoto(q)) continue; interpolar(q, 260); if (q.atk > 0) q.atk--; if (q.herido > 0) q.herido--; dibujarDuende(q, false); }
  if (yo) dibujarDuende(P, true);
  if (FONDO2D && mapaId !== 'casa') fondoFrente(VF);
  if (bombas.length) dibujarBombas();
  dibujarProyectiles();
  dibujarEfectos();
  dibujarClima();
  if (hayFiesta(mp) && mapaId !== 'casa' && climaDe(mapaId) !== 'lluvia') fiestaFrente(fiestaA, paramFiesta(mp));
  dibujarGuia();
  dibujarDuelo();
  g.restore();
  // Fundido al cruzar un portal.
  if (fundido > 0) { g.fillStyle = `rgba(7,3,15,${fundido})`; g.fillRect(0, 0, cv.width, cv.height); fundido = Math.max(0, fundido - .05); }
  if (cruce > 0 && cruceC) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = cruce; g.drawImage(cruceC, 0, 0); g.restore(); cruce = Math.max(0, cruce - .07); }
  // Barra del jefe
  // La barra de arriba es la del jefe mas cercano (en una mazmorra hay tres).
  let jc = null, dj = 1100;
  for (const o of mons.values()) if (MONSTRUOS[o.k].jefe && !o.muereT && Math.abs(o.x - P.x) < dj) { dj = Math.abs(o.x - P.x); jc = o; }
  jefeVivo = jc;
  if (jefeVivo && !jefeVivo.muereT && !duelo) {   // en duelo manda el marcador del duelo
    ponCss($('jefe-bar'), 'display', 'block');
    ponTxt($('jefe-n'), '👑 ' + nombreMon(jefeVivo.k, jefeVivo.an) + ' · Nv ' + jefeVivo.nv);
    rellenar($('jefe-bar').querySelector('i'), jefeVivo.hp / jefeVivo.mx);
    if (performance.now() > jefeBarT) { jefeBarT = performance.now() + 500; colocarJefeBar(); }
  } else { ponCss($('jefe-bar'), 'display', 'none'); ponCss($('jefe-bar'), 'top', ''); }
  // Boton contextual
  const c = cercano();
  const bi = $('interactuar');
  // visibility y no display: en la barra tactil ocupa su hueco siempre, asi
  // los botones de al lado no saltan de sitio cada vez que aparece.
  ponCss(bi, 'display', 'block');
  if (c && yo && !P.muerto) {
    ponCss(bi, 'visibility', 'visible');
    ponTxt(bi, c.tipo === 'res' ? 'RESUCITAR' : c.tipo === 'portal' ? (c.p.etiqueta === 'Salida' ? (TACTIL ? 'SALIR' : 'E · SALIR') : (TACTIL ? (c.p.a && MAPAS[c.p.a] && MAPAS[c.p.a].zona ? 'ENTRAR · ' + MAPAS[c.p.a].nombre.split(' ')[0] : 'ENTRAR') : 'E · ENTRAR')) : c.tipo === 'cofre' ? (TACTIL ? 'ABRIR' : 'E · ABRIR') : c.tipo === 'vitrina' ? (TACTIL ? 'VER SKINS' : 'E · VER SKINS') : c.tipo === 'hogar' ? (TACTIL ? 'AL PUEBLO' : 'E · AL PUEBLO') : c.tipo === 'piedra' ? (TACTIL ? 'VIAJAR' : 'E · VIAJAR') : c.tipo === 'vecino' ? (estadoVecino(c.v) === 'listo' ? (TACTIL ? 'COBRAR' : 'E · COBRAR') : (TACTIL ? 'HABLAR' : 'E · HABLAR')) : c.tipo === 'nodo' ? (TACTIL ? 'RECOGER' : 'E · RECOGER') : c.tipo === 'pesca' ? (castYo && castYo.id === 'pica' ? (TACTIL ? 'TIRAR' : 'E · TIRAR') : castYo && castYo.id === 'pescar' ? 'Espera…' : (TACTIL ? 'PESCAR' : 'E · PESCAR')) : (c.n.tipo === 'guia' && misionLista() ? (TACTIL ? 'ENTREGAR' : 'E · ENTREGAR') : (TACTIL ? 'HABLAR' : 'E · HABLAR')));
  } else ponCss(bi, 'visibility', 'hidden');
}

// ── HUD ──
function pintarHud() {
  { const be = $('b-elige'); if (be) be.style.display = yo && yo.clase && (yo.dios || (!yo.claseOk && (yo.nivel || 1) < CLASE_FIJA_NV)) ? '' : 'none'; if (yo && yo.dios && be.textContent !== 'Clase (GM)') be.textContent = 'Clase (GM)'; }   // v414: el admin la cambia siempre
  if (!yo) return;
  P.maxHp = yo.maxHp; P.hp = yo.hp; P.muerto = yo.muerto;
  if (yo.recMax !== undefined) { P.recMax = yo.recMax; P.rec = yo.rec; P.combo = yo.combo || 0; }
  ponTxt($('h-nombre'), yo.nombre);
  ponTxt($('h-nivel'), String(yo.nivel) + (yo.mae ? '★' + yo.mae : ''));
  const cl = CLASES[yo.clase];
  const sp = cl && yo.nivel >= ESPEC_NIVEL ? especDe(yo.clase, yo.espec) : null;
  ponTxt($('h-clase'), cl ? (sp ? sp.nombre : cl.nombre) : 'Sin clase');
  ponCss($('h-clase'), 'color', cl ? cl.color : 'var(--txt2)');
  const imgSkin = retratoSkin(yo.skin);
  ponCss($('b-dios'), 'display', yo.dios ? '' : 'none');
  $('b-cuenta').classList.toggle('invitado', soyInvitado);
  if ($('ret-yo')._src !== imgSkin) { $('ret-yo')._src = imgSkin; $('ret-yo').src = imgSkin; }
  ponCss($('brec'), 'display', cl ? 'block' : 'none');
  if (cl) ponCss($('brec').querySelector('i'), 'background', RECURSOS[cl.recurso].color);
  ponTxt($('h-oro'), yo.oro.toLocaleString('es', { useGrouping: 'always' }));
  ponTxt($('h-mton'), (yo.mton || 0).toLocaleString('es', { useGrouping: 'always' }) + ' mTON');
  // Bajo el nivel del mTON (y sin mTON guardado) el HUD no lo muestra todavia.
  document.body.classList.toggle('mton-bajo', (yo.nivel || 1) < MTON_NIVEL_MIN && !(yo.mton > 0));
  const pxp = yo.xpSig ? Math.floor(yo.xp / yo.xpSig * 100) : 100;
  rellenar($('bxp').querySelector('i'), pxp / 100);
  $('bxp').title = 'Experiencia: ' + yo.xp.toLocaleString('es', { useGrouping: 'always' }) + ' / ' + (yo.xpSig || 0).toLocaleString('es', { useGrouping: 'always' }) + ' (' + pxp + '%)';
  {
    // La meta de la chicha se ve un rato al entrar y al subir de nivel, y siempre cuando ya hay algo que hacer
    // (reclamar); el resto del tiempo vive en el inventario (pestaña Chicha), no fija en pantalla.
    const tc = textoHudChicha();
    if (yo.nivel !== chichaNvVisto) { chichaNvVisto = yo.nivel; chichaVerHasta = performance.now() + 9000; setTimeout(() => yo && pintarHud(), 9100); }
    ponTxt($('h-chicha'), tc);
    ponCss($('h-chicha'), 'display', yo.nivel >= CHICHA.nv60 || performance.now() < chichaVerHasta ? '' : 'none');
  }
  const q = MISIONES[yo.mis ? yo.mis.i : 0];
  const hm = $('h-mision');
  if (instancia && MAZMORRAS[instancia.id]) {
    const mz = MAZMORRAS[instancia.id];
    hm.textContent = mz.nombre + ' (Nv ' + instancia.nv + ') · Jefes ' + (instancia.hechos || 0) + '/' + mz.jefes.length;
    hm.className = '';
  } else if (!q) {
    const d = yo.diaria || { p: 0, ok: false };
    hm.textContent = d.ok ? 'Caza del día ✓ — vuelve mañana' : DIARIA.nombre + ' ' + Math.min(d.p, DIARIA.n) + '/' + DIARIA.n;
    hm.className = !d.ok && d.p >= DIARIA.n ? 'lista' : '';
  }
  else {
    const lista = yo.mis.p >= q.n;
    // Tambien que hay que cazar: "Huesos inquietos 2/10" no decia que eran
    // esqueletos (la flecha solo lo nombra con uno a la vista). Si el nombre
    // de la mision ya lo dice ("El Rey Goblin") no se repite.
    let presa = MONSTRUOS[q.tipo] ? MONSTRUOS[q.tipo].nombre : '';
    if (presa && q.nombre.indexOf(presa) >= 0) presa = '';
    const en = entrenoDe(q);
    const quien = en && en.ve ? en.ve.nombre : '';
    hm.textContent = en ? (en.est === 'listo' ? 'Cobra con ' + quien : en.est === 'nuevo' ? 'Habla con ' + quien : en.est === 'curso' ? en.q.pide + ' ' + (vec2[en.q.id] || 0) + '/' + en.q.n : 'Caza ' + MONSTRUOS[en.k].nombre) + ' · Ronda ' + (yo.ent || 0) + '/' + RONDA.n + ' · Sube a Nv ' + en.nv + ' para «' + q.nombre + '»' : lista ? q.nombre + ' ✓ — vuelve con Tito' : q.nombre + (presa ? ' · ' + presa : '') + ' ' + yo.mis.p + '/' + q.n;
    hm.className = lista ? 'lista' : '';
  }
  const T = yo.tareas;
  if (T) {
    const hd = T.dia.l.filter(t => t.ok).length, hs = T.sem.l.filter(t => t.ok).length;
    const sig = T.dia.l.find(t => !t.ok);
    // En pantalla, una sola linea corta; el detalle completo va en el titulo y en la ventana de misiones (toque).
    const largo = 'Diarias ' + hd + '/' + T.dia.l.length + ' · Semana ' + hs + '/' + T.sem.l.length + ' · Cofre semanal ' + Math.min((T.sem && T.sem.pts) || 0, 12) + '/12' + ((yo.secaEp || 0) > 10 ? ' · Épico asegurado en ' + Math.max(1, 26 - yo.secaEp) + ' objetos' : '') + (sig ? ' — ' + sig.txt + ' ' + sig.p + '/' + sig.n : '') + (temporadaYa() ? ' · ' + temporadaYa().cosas.charAt(0).toUpperCase() + temporadaYa().cosas.slice(1) + ' ' + (yo[temporadaYa().campo] || 0) : '');
    ponTxt($('h-tareas'), 'Diarias ' + hd + '/' + T.dia.l.length + ' · Semana ' + hs + '/' + T.sem.l.length);
    if ($('h-tareas').title !== largo) $('h-tareas').title = largo;
  }
  pendientesHud();
  pintarPoderes();
  pintarAcciones();
  pintarDescanso();
}
// Premios ya ganados que esperan en el registro de misiones (pase y
// expedicion): una pildora "🎁 Cobrar (N)" en el seguimiento, que se ve en el movil.
// "Mañana: <premio>" de la racha (yo.login = lo ultimo cobrado).
function textoManana() {
  const L = yo && yo.login;
  if (!L || !L.racha) return '';
  const sig = L.racha + 1, pr = premioRacha(sig), d = diaRacha(sig);
  const oro = pr.oro ? Math.round(pr.oro * multLogin(yo.nivel) * multSemanaRacha(sig)) : 0;
  const premio = oro ? oro.toLocaleString('es', { useGrouping: 'always' }) + ' oro' + (pr.item !== undefined ? ' + objeto ÉPICO' : '') : pr.txt;
  return (d === 7 ? '¡Mañana el cofre ÉPICO! ' : 'Mañana: ') + premio + ' (semana ' + semanaRacha(sig) + ', día ' + d + ')';
}
function pendientesHud() {
  const el = $('h-cobrar');
  if (!el || !yo) return;
  let n = 0;
  const pa = yo.pase;
  if (pa) { const k = paseUI().listos(yo); n += k; const b = $('b-pase'), t = k ? String(k) : ''; if (b && b.dataset.n !== t) b.dataset.n = t; }
  if (yo.exped && Date.now() >= yo.exped.fin) n++;
  const txt = n ? `🎁 Cobrar (${n})` : '';
  if (el.textContent !== txt) el.textContent = txt;
  if (el.classList.contains('on') !== !!n) el.classList.toggle('on', !!n);
}

// ── MISIONES ──
function abrirMision() { if (!yo) return; abrir('m-mision'); if (temporadaYa()) mandar({ t: 'tiendaTemp' }); pintarMision(); }   // saldo de la tienda de la fiesta
// Tocar la mision o las tareas del seguimiento (derecha) abre el registro.
$('seguimiento').addEventListener('click', e => { if (e.target.closest('#h-mision,#h-tareas,#h-cobrar')) { if (e.target.closest('#h-cobrar')) sfx('boton', .4); abrirMision(); } });
// v462: el cuadro de misiones se pliega (solo queda la mision y «Cobrar»). Se recuerda en este navegador.
{ const sg = $('seguimiento'), b = document.createElement('span'); b.className = 'plegar'; b.setAttribute('role', 'button');
  const poner = si => { sg.classList.toggle('plegado', si); b.textContent = si ? '▸ más' : '▾ menos'; try { localStorage.setItem('dq_mmo_pleg', si ? '1' : '0'); } catch (e) {} };
  let ini = false; try { ini = localStorage.getItem('dq_mmo_pleg') === '1'; } catch (e) {}
  b.onclick = e => { e.stopPropagation(); poner(!sg.classList.contains('plegado')); };
  sg.appendChild(b); poner(ini); }
// Tienda de la fiesta (data TEMPORADAS[].tienda): se paga SOLO con el objeto
// del evento; el servidor valida (world.js tiendaTemp). Plegada tras su boton.
let ttemp = null, ttAbierta = false, ttPend = null;
// Calendario de la fiesta (data TEMP_DIAS; servidor: tareas.js progresoFiesta): lista simple
// por dia: ✓ hecho, • abierto (hoy o pasado: puesta al dia), 🔒 futuro.
function calendarioFiesta(tp, est) {
  const av = f => f && f.id === tp.id ? (f.ok || []).length * 1e4 + Object.values(f.p || {}).reduce((a, b) => a + b, 0) : -1;
  const fA = est && est.fiestaDias, fB = yo && yo.fiestaDias, fd = (av(fA) >= av(fB) ? fA : fB) || {};
  const total = diasFiesta(tp), hoy = Math.max(0, Math.min(diaFiesta(tp), total - 1)), ok = fd.ok || [], p = fd.p || {};
  let h = '<p style="margin-top:6px"><b style="display:inline">📅 Una tarea por día</b> (hoy +' + premioDiaFiesta(tp, hoy) + ' ' + esc(tp.cosas) + ', sube cada semana' + (/^navidad/.test(tp.id) ? '; ⭐ Nochebuena, doble' : '') + '; los días pasados siguen abiertos):</p><div style="font-size:12px;line-height:1.5">';
  for (let d = 0; d < total; d++) {
    const def = TEMP_DIAS[d % TEMP_DIAS.length], hecho = ok.includes(d), fut = d > hoy, nb = esNochebuena(tp, d);
    h += '<div style="' + (d === hoy ? 'color:#ffd24a;font-weight:700' : fut && !nb ? 'opacity:.55' : '') + '">' + (hecho ? '✓' : nb ? '⭐' : fut ? '🔒' : '•') + ' Día ' + (d + 1) + (nb ? ' · Nochebuena (+' + premioDiaFiesta(tp, d) + ')' : '') + (d === hoy ? ' (hoy)' : '') + ': ' +
      (fut ? '…' : esc(def.txt) + (hecho ? '' : ' · ' + (p[d] || 0) + '/' + def.n)) + '</div>';
  }
  const ms = Math.max(0, tp.ini + (hoy + 1) * 86400000 - Date.now()), hm = Math.floor(ms / 3600000) + ' h ' + Math.floor(ms % 3600000 / 60000) + ' min';
  return h + '<div style="margin-top:3px">' + (hoy + 1 < total ? 'Mañana: ' + esc(TEMP_DIAS[(hoy + 1) % TEMP_DIAS.length].txt) + ' · abre en ' + hm + ' (a medianoche, hora de Perú)' : 'Último día: la fiesta termina en ' + hm) + '</div></div>';
}
function cajaTiendaTemp() {
  const tp = temporadaYa();
  if (!tp || !tp.tienda) return '';
  const est = ttemp && ttemp.tp === tp.id ? ttemp : null, saldo = est ? est.saldo : null, comprado = est ? est.comprado || [] : [];
  let h = '<div class="mis-caja" style="border-color:' + tp.color + '"><b>' + tp.emoji + ' Tienda de la fiesta</b>' +
    '<p>Canjea tus ' + esc(tp.cosas) + ' (tienes <b style="display:inline;color:' + tp.color + '">' + (saldo === null ? '…' : saldo) + '</b>). Solo hasta el ' + esc(tp.hasta) + (tp.fin - Date.now() < 86400000 && saldo > 0 ? ' · <b style="display:inline;color:#ff5a5a">⏰ lo que no canjees se pierde</b>' : '') + '.' + (() => {
      // Puente: en los ultimos 3 dias, la fiesta que viene despues.
      const lu = tp.fin - Date.now() < 3 * 86400000 ? TEMPORADAS.filter(x => x.ini >= tp.fin - 3600000 && x.id !== tp.id).sort((a, b) => a.ini - b.ini)[0] : null;
      let f = ''; if (lu) try { f = new Date(lu.ini).toLocaleDateString('es-PE', { day: 'numeric', month: 'long', timeZone: 'UTC' }); } catch (e) { f = new Date(lu.ini).toLocaleDateString(); }
      return lu ? ' <span style="color:' + lu.color + '">Luego: ' + lu.emoji + ' ' + esc(lu.nombre) + ' desde el ' + esc(f) + '</span>' : '';
    })() + '</p>' +
    calendarioFiesta(tp, est) +
    '<button class="btn sec" data-ttabrir="1" style="width:100%;padding:9px;margin-top:4px">' + (ttAbierta ? 'Ocultar la tienda' : '🛒 Ver la tienda de la fiesta') + '</button>';
  if (ttAbierta) for (const a of tp.tienda) {
    const ya = a.una && comprado.includes(a.id), seguro = ttPend && ttPend.id === a.id && Date.now() - ttPend.t < 4000;
    const q = a.dia && est ? ((est.quedan || {})[a.id] ?? (a.id === 'saco' ? est.sacoHoy : null)) : null;
    const ico = a.ico ? '<img src="/assets/items/iconos/' + a.ico + '.png" alt="" style="width:32px;height:32px;image-rendering:pixelated;vertical-align:middle;filter:drop-shadow(0 0 4px ' + tp.color + ')" onerror="this.replaceWith(document.createTextNode(\'' + a.emoji + '\'))">' : a.emoji;
    h += '<div style="display:flex;align-items:center;gap:8px;margin-top:8px"><span style="flex:1;font-size:13px">' + ico + ' ' + esc(a.nombre) + (a.premio.oroNivel ? ' <small style="color:var(--oro)">(' + (a.premio.oroNivel * yo.nivel).toLocaleString('es', { useGrouping: 'always' }) + ')</small>' : '') + (a.dia ? ' <small style="opacity:.8">' + (q === null || q === undefined ? 'hasta ' + a.dia + '/día' : q ? 'quedan ' + q + ' hoy' : 'mañana') + '</small>' : '') + '</span>' +
      (ya ? '<span style="color:var(--ok);font-size:12px">✓ Ya es tuyo</span>' : '<b style="color:' + tp.color + '">' + tp.emoji + ' ' + a.costo + '</b><button class="btn" data-ttemp="' + esc(a.id) + '"' + (saldo === null || saldo < a.costo || q === 0 ? ' disabled' : '') + '>' + (seguro ? '¿Seguro?' : 'Canjear') + '</button>') + '</div>';
  }
  return h + '</div>';
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-ttabrir],[data-ttemp]');
  if (!b || !$('m-mision') || !$('m-mision').contains(b) || b.disabled) return;
  if (b.dataset.ttabrir) { ttAbierta = !ttAbierta; sfx('boton', .3); if (ttAbierta) mandar({ t: 'tiendaTemp' }); pintarMision(); return; }
  const tp = temporadaYa(), a = tp && (tp.tienda || []).find(x => x.id === b.dataset.ttemp);
  if (!a) return;
  // Titulo y color: doble toque (no se devuelven).
  if (a.una && !(ttPend && ttPend.id === a.id && Date.now() - ttPend.t < 4000)) { ttPend = { id: a.id, t: Date.now() }; pintarMision(); return; }
  ttPend = null; sfx('moneda', .4); mandar({ t: 'tiendaTemp', id: a.id });
});
function cajaDiaria() {
  const d = yo.diaria || { p: 0, ok: false };
  const pr = premioDiaria(yo.nivel);
  const lista = d.p >= DIARIA.n && !d.ok;
  return '<div class="mis-caja"><b>' + esc(DIARIA.nombre) + '</b>' +
    '<p>Derrota ' + DIARIA.n + ' monstruos de tu nivel (o hasta 5 por debajo). Se renueva cada día.</p>' +
    '<div class="mis-barra"><i style="width:' + Math.round(Math.min(1, d.p / DIARIA.n) * 100) + '%;background:var(--ok)"></i></div>' +
    '<p>' + Math.min(d.p, DIARIA.n) + ' / ' + DIARIA.n + (d.ok ? ' · ✓ cobrada hoy' : '') + '</p>' +
    '<p style="color:var(--oro)">Recompensa: +' + pr.xp + ' XP · +' + pr.oro + ' oro · +' + pr.pocion + ' pociones</p>' +
    (lista ? '<button class="btn" id="b-diaria" style="width:100%;padding:10px;margin-top:6px">Cobrar caza del día</button>' : '') + '</div>';
}
// Cambio gratis de una diaria al dia (🔄).
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-cambiar]'); if (b && $('m-mision') && $('m-mision').contains(b)) mandar({ t: 'cambiarTarea', i: +b.dataset.cambiar }); });
// Diarias y semanales: se cobran solas, aqui solo se ven.
function cajaTareas() {
  const T = yo.tareas;
  if (!T) return '';
  const fila = (t, i, dia) => `<div class="fila" style="${t.ok ? 'color:var(--ok)' : ''}"><span>${t.ok ? '✓' : '•'} ${esc(t.txt)}</span><span>${t.p}/${t.n}${dia && !t.ok && !T.dia.cambio ? ` <button class="bt" data-cambiar="${i}" title="Cambiar esta misión (1 gratis al día)" style="padding:1px 5px">🔄</button>` : ''}</span></div>`;
  return '<div class="mis-caja"><b>Misiones del día</b>' + T.dia.l.map((t, i) => fila(t, i, true)).join('') +
    `<p style="font-size:12px;margin-top:6px">Cada una: +${T.premio.xp.toLocaleString('es', { useGrouping: 'always' })} XP y +${T.premio.oro.toLocaleString('es', { useGrouping: 'always' })} oro. Bono al completar 2 de 3: ${T.dia.bono ? '✓ bono cobrado' : 'objeto raro + pociones y escudos'}. Se renuevan cada día.</p></div>` +
    '<div class="mis-caja"><b>Misiones de la semana</b>' + T.sem.l.map(t => fila(t)).join('') +
    `<p style="font-size:12px;margin-top:6px">Cada una: +${T.premioSem.xp.toLocaleString('es', { useGrouping: 'always' })} XP y +${T.premioSem.oro.toLocaleString('es', { useGrouping: 'always' })} oro. Las 2: ${T.sem.bono ? '✓ bono cobrado' : 'objeto épico + 🧿 protector de racha'}. Se renuevan los lunes.</p>` +
    `<p style="font-size:12px;margin-top:6px"><b>📦 Semana: ${Math.min(T.sem.pts || 0, 12)}/12</b> · ${[4, 8, 12].map((u, i) => ((T.sem.cof || 0) > i ? '✅' : (T.sem.pts || 0) >= u ? '🎁' : '🔒') + ' ' + u).join(' · ')}<br>+1 por cada misión del día y +1 por su bono (hasta 4 al día): cofre con objeto, pociones y escudos.</p>` +
    ((yo.secaEp || 0) > 10 ? `<p style="font-size:12px;margin-top:6px;color:var(--ok)">🍀 Suerte del duende: Épico asegurado en ${Math.max(1, 26 - yo.secaEp)} objetos de monstruos</p>` : '') + '</div>';
}
// Final de juego: lo que queda por hacer esta semana (y hoy), de un vistazo.
function cajaSemana() {
  if (!yo || yo.nivel < RUNA_NIVEL) return '';
  const fila = (ok, txt, dcha) => `<div class="fila" style="${ok ? 'color:var(--ok)' : ''}"><span>${ok ? '✓' : '•'} ${txt}</span><span>${dcha}</span></div>`;
  const hoy = new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10);   // dia de juego (Lima)
  let h = '<div class="mis-caja"><b>Tu semana</b>';
  const md = yo.mazDia && yo.mazDia.d === hoy ? (yo.mazDia.hechas || []).length : 0;
  h += fila(md > 0, 'Premio del día de mazmorra (uno por mazmorra)', md + ' hoy');
  const b = yo.boveda || { n: 0 };
  h += fila(b.n >= BOVEDA_UMBRALES[BOVEDA_UMBRALES.length - 1], 'Bóveda: mazmorras de la semana', `${b.n}/${BOVEDA_UMBRALES[BOVEDA_UMBRALES.length - 1]} → ${opcionesBoveda(b.n)} de 3`);
  if (yo.nivel >= NIVEL_FIN) {
    const ba = yo.banda || { j: [], t: 0 };
    const nj = MAZMORRAS.santuario ? MAZMORRAS.santuario.jefes.length : 4;
    h += fila(ba.j.length >= nj, 'Botín de la banda', `${ba.j.length}/${nj}`);
    if (!(yo.monturas || []).includes('abismo')) h += fila(false, 'Titán para el Murciélago del Abismo', `${ba.t}/${BANDA_MONTURA}`);
  }
  if (hermandad && hermandad.gesta) {
    const G = hermandad.gesta, n = GESTA_UMBRALES.filter(u => G.p >= u).length;
    h += fila(n === GESTA_UMBRALES.length, 'Gesta de tu hermandad', n ? GESTA_NOMBRES[n - 1] : G.p + '/' + GESTA_UMBRALES[0]);
  }
  const ru = yo.runas || {}, tot = Object.keys(RUNAS).reduce((a, k) => a + (ru[k] || 0), 0), max = Object.keys(RUNAS).length * RUNA_MAX;
  h += fila(tot >= max, 'Runas de la Artesana', tot + '/' + max);
  return h + '<p style="font-size:12px;margin-top:6px">La Bóveda, la banda, los afijos y la gesta se renuevan cada lunes.</p></div>';
}
// Pase de temporada: progreso y los 20 niveles con su premio (se cobran a mano).
// "Que hacer ahora": las 3 cosas que mas te convienen con tu nivel y lo que
// tienes pendiente (hay muchos sistemas y el novato no sabe por donde ir).
function sugerencias() {
  const l = [];
  const qm = yo.mis && MISIONES[yo.mis.i];
  if (qm && yo.mis.p >= qm.n) l.push('✅ Tu misión está cumplida: entrégasela al Guardia Tito en el pueblo.');
  const ex = yo.exped;
  if (ex && Date.now() >= ex.fin) l.push('🧭 Tu expedición volvió: recógela aquí abajo.');
  const pa = yo.pase;
  if (pa) { const sin = paseUI().listos(yo); if (sin > 0) l.push(`🎟️ Cobra ${sin} premio${sin > 1 ? 's' : ''} del pase (botón del pase, en la barra).`); }
  if (yo.bovedaOpc && yo.bovedaOpc.length) l.push('🗝️ Elige tu objeto de la Bóveda semanal (portal de mazmorras).');
  const msM = mundial.en ? mundial.en - performance.now() : 0;
  if (yo.nivel >= 5 && mundial.vivo) l.push('El jefe mundial está en el Coliseo. Todos los niveles reciben premio.');
  else if (yo.nivel >= 5 && msM > 0 && msM < 600000) l.push(`👹 Jefe mundial en ${Math.ceil(msM / 60000)} min: ve al Coliseo (portal del pueblo).`);
  if (horaFelizTiempos(Date.now()).activa) l.push('⚡ Es la Hora Feliz: caza ahora, +50% de experiencia.');
  const t = yo.tareas, pend = t && t.dia ? t.dia.l.filter(x => !x.ok) : [];
  if (pend.length) l.push(`📅 Te ${pend.length > 1 ? 'quedan ' + pend.length + ' diarias' : 'queda 1 diaria'}: ${esc(pend[0].txt)} (${pend[0].p}/${pend[0].n}).`);
  if (yo.nivel >= Math.min(...Object.values(MAZMORRAS).map(m => m.nv[0]))) {
    const hoy = new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10), hechas = yo.mazDia && yo.mazDia.d === hoy ? yo.mazDia.hechas || [] : [];
    const mz = Object.entries(MAZMORRAS).filter(([id, m]) => !m.banda && yo.nivel >= m.nv[0] && !hechas.includes(id)).sort((a, b) => b[1].nv[0] - a[1].nv[0])[0];
    if (mz) l.push(`🏰 ${esc(mz[1].nombre)}: premio del día sin cobrar (XP, oro y un épico).`);
    if (!yo.torreSem && yo.nivel >= TORRE.nv) l.push('🗼 Sube la Torre del Duende: cada 5 pisos nuevos de la semana, un cofre.');
  }
  const z = zonaDeNivel(yo.nivel);
  if (MAPAS[z] && mapaId !== z && !(qm && yo.mis.p < qm.n && !misionAlta(qm))) l.push(`🗺️ Tu zona ahora: ${esc(MAPAS[z].nombre)} (Nv ${MAPAS[z].nv[0]}-${MAPAS[z].nv[1]}).`);
  if (!ex && yo.nivel >= EXPEDICION.nv) l.push('🧭 Antes de irte, manda una expedición (aquí abajo).');
  l.push('🎣 Para descansar: pesca en el estanque del pueblo y cocina con la Artesana.');
  return l.slice(0, 4);
}
function cajaManana() { const mn = textoManana(); return mn ? `<div class="mis-caja" style="padding:6px 10px"><b>🎁 ${esc(mn)}</b></div>` : ''; }
function cajaSugerencias() {
  if (!yo || !yo.clase) return '';
  const mn = textoManana();
  return (mn ? `<div class="mis-caja" style="padding:6px 10px"><b>🎁 ${esc(mn)}</b></div>` : '') + '<div class="mis-caja"><b>Objetivos</b><ul style="padding-left:18px;margin-top:4px;font-size:13px;line-height:1.45">' + sugerencias().map(x => `<li>${sinEmoji(x)}</li>`).join('') + '</ul></div>';
}
function cajaExpedicion() {
  if (!yo || yo.nivel < EXPEDICION.nv) return '';
  const ex = yo.exped;
  const quien = mascotaViaja(yo.mascota) ? MASCOTAS[yo.mascota].nombre : 'Un duendecillo explorador';
  let h = '<div class="mis-caja"><b>Expedición</b>';
  if (!ex) {
    let dest = 'bosque'; try { dest = localStorage.getItem('dq_exped') || 'bosque'; } catch (e) {}
    if (!EXPEDICION.destinos[dest]) dest = 'bosque';
    h += `<p style="font-size:12px;color:var(--txt2)">${esc(quien)} explora mientras no juegas y vuelve con oro, experiencia y el doble de materiales de su destino${mascotaViaja(yo.mascota) ? '; con tu mascota, +15% de oro' : '. Con una mascota (Mercader), +15% de oro'}.</p>`;
    h += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">' + Object.entries(EXPEDICION.destinos).map(([id, d]) => `<button class="btn ${id === dest ? '' : 'sec'}" data-exdest="${id}" style="flex:1;min-width:80px;padding:6px;white-space:normal;line-height:1.25"><img src="${A}items/equipo/${MATERIALES[d.mat].icono}.png" alt="" style="width:16px;height:16px;image-rendering:pixelated;vertical-align:-3px;margin-right:4px">${esc(d.nombre)}<br><small>×${d.mat === 'pescado' ? 3 : 2} ${esc(MATERIALES[d.mat].nombre)}</small></button>`).join('') + '</div>';
    h += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">';
    // La de 15 min (EXPEDICION.primera) solo hasta recoger la primera; la de 12 h es la de noche.
    const horasEx = (yo.expediciones ? [] : [EXPEDICION.primera]).concat(EXPEDICION.horas);
    for (const hh of horasEx) {
      const pr = premioExpedicion(hh, yo.nivel, dest); if (mascotaViaja(yo.mascota)) pr.oro = Math.round(pr.oro * 1.15);
      const etiqueta = hh < 1 ? Math.round(hh * 60) + ' min' : hh >= 12 ? '🌙 Noche · ' + hh + ' h' : hh + ' h';
      let vuelta = ''; try { vuelta = new Date(Date.now() + hh * 3600000).toLocaleTimeString('es-PE', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Lima' }); } catch (e) {}
      h += `<button class="btn sec" data-exped="${hh}" data-d="${dest}" style="flex:1;min-width:90px;white-space:normal;line-height:1.25">${etiqueta}<br><small>🪙 ${pr.oro.toLocaleString('es', { useGrouping: 'always' })}${hh >= 8 ? ' · 💎1' : ''}${vuelta ? '<br>vuelve ' + esc(vuelta) : ''}</small></button>`;
    }
    h += '</div>';
    if (!yo.expediciones) h += '<p style="font-size:12px;color:var(--ok)">✨ Primera vez: prueba la de 15 min y recógela en esta misma partida.</p>';
  } else {
    const ms = ex.fin - Date.now();
    if (ms <= 0) h += `<p>${esc(quien)} ya volvió.</p><button class="btn" id="b-exped" style="width:100%;margin-top:6px">Recoger</button>`;
    else {
      const tot = Math.ceil(ms / 60000), hh = Math.floor(tot / 60), mm = tot % 60;
      h += `<p style="font-size:12px;color:var(--txt2)">${esc(quien)} está ${esc(((EXPEDICION.destinos[ex.d] || EXPEDICION.destinos.bosque).a).replace(/^al /, 'en el ').replace(/^a la /, 'en la '))}: vuelve en ${hh ? hh + ' h' : ''}${hh && mm ? ' ' : ''}${mm || !hh ? mm + ' min' : ''}.</p><div class="mis-barra"><i style="width:${Math.round((1 - ms / (ex.fin - ex.ini)) * 100)}%"></i></div>`;
    }
  }
  return h + '</div>';
}
// ── LA CASA DEL DUENDE (v485; servidor functions/mmo/casa.js, datos mmo/js/casa.js, ventana js/casa-ui.js) ──
let casaInfo = null, CUV = null;
const CU = () => CUV || (CUV = crearCasaUI({ mandar, yo: () => yo, sfx: () => sfx('boton', .3), dibujo: casaPrevia }));
// Dibuja un mueble con los pies en (x, y) sobre el contexto c. t: tiempo en s (para lo que se mueve).
// v488: arte pintado de la casa y la base (assets/casa/, hecho con Gemini con el estilo del duende).
// Mientras la imagen carga (o si falla) se usa el dibujo de siempre.
const ARTE_CASA = {};
function arteCasa(n) {
  let im = ARTE_CASA[n];
  if (!im) { im = ARTE_CASA[n] = new Image(); im.decoding = 'async'; im.src = '/assets/casa/' + n + '.webp?v=' + VERSION; }
  return im.complete && im.naturalWidth ? im : null;
}
// Ancho dibujado = ancho del mueble × esto. La repisa de leyendas sigue con su dibujo: muestra solo las que venciste.
const ESC_MUEBLE = { alfombra: 1.05, yunque: .95, estante: .95, farol: 1.1, cama: 1.15, chimenea: 1.15, planta: 1.3, cantaro: 1.15, bandera: 1.1, silla: 1.2, muneco: 1.2, arbolito: 1.1 };
function tamMueble(id) {
  if (id === 'trofeos') return null;
  const im = arteCasa('m/' + id); if (!im) return null;
  const w = MUEBLES[id].ancho * (ESC_MUEBLE[id] || 1.12);
  return { im, w, h: w * im.naturalHeight / im.naturalWidth };
}
// Estructuras de la base: alto en px por nivel (el ancho sale de la imagen).
const ALTO_ESTR = [0, 92, 120, 140];
function tamEstructura(id, nv) {
  const im = nv && arteCasa(id + '_' + nv); if (!im) return null;
  const h = Math.min(ALTO_ESTR[nv], im.naturalHeight * .7), w = h * im.naturalWidth / im.naturalHeight;
  return { im, w: Math.min(w, 250), h: Math.min(w, 250) * im.naturalHeight / im.naturalWidth };
}
function casaMueble(c, id, x, y, t, ley) {
  const A = tamMueble(id);
  if (A) {
    const pared = MUEBLES[id].pared;
    c.drawImage(A.im, x - A.w / 2, pared ? y - A.h / 2 : y - A.h + 2, A.w, A.h);
    if ((id === 'farol' || id === 'chimenea' || id === 'fogon') && nocheAhoraCasa()) {   // luz cálida de noche
      const r = c.createRadialGradient(x, y - A.h * .7, 4, x, y - A.h * .7, 90); r.addColorStop(0, 'rgba(255,190,90,.35)'); r.addColorStop(1, 'rgba(255,190,90,0)');
      c.fillStyle = r; c.fillRect(x - 90, y - A.h * .7 - 90, 180, 180);
    }
    return;
  }
  const R = (col, a, b, w, h) => { c.fillStyle = col; c.fillRect(x + a, y + b, w, h); };
  const O = (col, a, b, r, i0 = 0, i1 = Math.PI * 2) => { c.fillStyle = col; c.beginPath(); c.arc(x + a, y + b, r, i0, i1); c.fill(); };
  switch (id) {
    case 'alfombra': R('#7f1d1d', -60, -5, 120, 6); for (let i = 0; i < 6; i++) R(['#fbbf24', '#16a34a', '#2563eb'][i % 3], -56 + i * 19, -4, 10, 4); R('#fde68a', -60, -6, 120, 1); break;
    case 'silla': R('#6b3f1d', -15, -22, 30, 5); R('#4a2a12', -13, -17, 4, 17); R('#4a2a12', 9, -17, 4, 17); R('#6b3f1d', 10, -40, 5, 20); break;
    case 'mesa': R('#7c4a21', -45, -36, 90, 7); R('#f5f0e1', -40, -38, 80, 3); R('#5a3214', -40, -29, 6, 29); R('#5a3214', 34, -29, 6, 29); O('#e5e7eb', -8, -40, 9, Math.PI, 0); O('#fb923c', -8, -42, 4); O('#86efac', -4, -43, 2); R('#7c3aed', 18, -50, 8, 12); break;
    case 'cama': R('#5a3214', -55, -30, 110, 8); R('#5a3214', -55, -48, 8, 48); R('#5a3214', 47, -38, 8, 38); R('#e8dcc4', -47, -36, 94, 8); R('#b91c1c', -20, -38, 67, 10); for (let i = 0; i < 4; i++) R('#fbbf24', -16 + i * 16, -36, 6, 3); R('#f8fafc', -46, -44, 24, 8); break;
    case 'baul': R('#7c4a21', -28, -30, 56, 30); R('#9a6b3e', -28, -38, 56, 10); R('#facc15', -28, -31, 56, 3); R('#facc15', -4, -34, 8, 10); R('#facc15', -26, -38, 4, 38); R('#facc15', 22, -38, 4, 38); if (Math.sin(t * 2) > .7) O('rgba(255,236,150,.8)', 14, -40, 2); break;
    case 'planta': R('#b45309', -11, -18, 22, 18); R('#92400e', -13, -20, 26, 4); R('#16a34a', -2, -38, 3, 18); O('#22c55e', -6, -32, 6); O('#22c55e', 6, -30, 6); O('#f472b6', 0, -42, 5); O('#fde047', 0, -42, 2); O('#f472b6', -9, -36, 4); break;
    case 'farol': { R('#374151', -2, -70, 4, 70); R('#1f2937', -10, -8, 20, 8); R('#374151', -9, -92, 18, 4); const k = .75 + Math.sin(t * 6) * .08; R(`rgba(253,186,72,${k})`, -7, -88, 14, 18); const gr = c.createRadialGradient(x, y - 80, 2, x, y - 80, 60); gr.addColorStop(0, 'rgba(253,186,72,.28)'); gr.addColorStop(1, 'rgba(253,186,72,0)'); c.fillStyle = gr; c.fillRect(x - 60, y - 140, 120, 120); break; }
    case 'estante': R('#5a3214', -40, -110, 80, 110); R('#3b200c', -36, -106, 72, 102); for (let f = 0; f < 3; f++) { R('#7c4a21', -36, -76 + f * 34, 72, 4); for (let i = 0; i < 7; i++) R(['#b91c1c', '#1d4ed8', '#15803d', '#a16207', '#7c3aed'][(i + f) % 5], -33 + i * 10, -100 + f * 34, 8, 22 + (i % 3) * 2); } break;
    case 'fogon': { R('#57534e', -37, -36, 74, 36); R('#44403c', -37, -40, 74, 6); R('#1c1917', -18, -28, 36, 22); const k = Math.sin(t * 9); O('#f97316', -6, -12, 7 + k); O('#fde047', 4, -12, 5 - k); O('#ef4444', 0, -15, 4); R('#292524', -22, -56, 44, 16); O('#6d28d9', 0, -56, 20, Math.PI, 0); for (let i = 0; i < 3; i++) { const u = (t * .5 + i / 3) % 1; O(`rgba(226,232,240,${.5 * (1 - u)})`, Math.sin(u * 8 + i) * 6, -62 - u * 40, 4 + u * 6); } break; }
    case 'cantaro': { O('#9a3412', 0, -22, 18); R('#9a3412', -9, -46, 18, 10); R('#c2410c', -12, -48, 24, 4); R('#fbbf24', -18, -26, 36, 3); const gr = c.createRadialGradient(x, y - 24, 2, x, y - 24, 40); gr.addColorStop(0, `rgba(253,224,71,${.25 + Math.sin(t * 2) * .1})`); gr.addColorStop(1, 'rgba(253,224,71,0)'); c.fillStyle = gr; c.fillRect(x - 40, y - 64, 80, 80); break; }
    case 'muneco': R('#78350f', -3, -60, 6, 60); R('#d6b47a', -16, -58, 32, 34); O('#e7c98f', 0, -68, 11); R('#78350f', -26, -50, 52, 5); R('#b91c1c', -4, -48, 8, 8); R('#1c1917', -5, -71, 3, 3); R('#1c1917', 3, -71, 3, 3); break;
    case 'armario': R('#4a2a10', -38, -118, 76, 118); R('#7c4a21', -34, -110, 33, 104); R('#7c4a21', 1, -110, 33, 104); R('#5a3214', -36, -124, 72, 8); R('#3b200c', -1, -110, 2, 104);
      for (const dx of [-30, 5]) { R('#93592a', dx, -102, 25, 40); R('#93592a', dx, -54, 25, 40); } R('#f2c14e', -6, -64, 3, 10); R('#f2c14e', 3, -64, 3, 10); R('#2a1606', -36, -6, 8, 6); R('#2a1606', 28, -6, 8, 6); break;   // v528
    case 'yunque': R('#44403c', -12, -16, 24, 16); R('#57534e', -30, -34, 54, 18); R('#57534e', 24, -30, 12, 8); R('#78716c', -30, -34, 54, 3); R('#a8a29e', -18, -46, 4, 12); R('#78350f', -20, -48, 26, 4); break;
    case 'trofeos': { R('#5a3214', -60, -64, 120, 6); R('#3b200c', -56, -58, 4, 58); R('#3b200c', 52, -58, 4, 58); R('#5a3214', -60, -10, 120, 6);
      LEYENDA_IDS.forEach((lid, i) => { const ya = (ley | 0) & (1 << i), cx = -46 + i * 23, L = LEYENDAS[lid], sube = Math.sin(t * 2 + i) * 1.5; R('#292524', cx - 7, -70, 14, 6); if (ya) { c.fillStyle = L.ti; c.beginPath(); c.moveTo(x + cx - 7, y - 70); c.lineTo(x + cx, y - 96 - sube); c.lineTo(x + cx + 7, y - 70); c.fill(); O('#fff', cx, -88 - sube, 1.5); } else { c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x + cx - 5, y - 88, 10, 18); } }); break; }
    case 'cuadro': R('#a16207', -35, -28, 70, 56); R('#fb923c', -31, -24, 62, 24); R('#1e3a8a', -31, 0, 62, 24); O('#fde047', 8, 0, 8, Math.PI, 0); R('#1f2937', -24, -2, 20, 6); R('#f8fafc', -16, -14, 2, 12); break;
    case 'bandera': { R('#78350f', -26, -34, 3, 70); const o = Math.sin(t * 3) * 2; for (let i = 0; i < 3; i++) { c.fillStyle = i === 1 ? '#f8fafc' : '#dc2626'; c.beginPath(); c.moveTo(x - 23 + i * 15, y - 32 + o * (i / 3)); c.lineTo(x - 8 + i * 15, y - 32 + o * ((i + 1) / 3)); c.lineTo(x - 8 + i * 15, y - 2 + o * ((i + 1) / 3)); c.lineTo(x - 23 + i * 15, y - 2 + o * (i / 3)); c.fill(); } break; }
    case 'ventana': { R('#5a3214', -40, -34, 80, 68); const n = nocheAhoraCasa(); R(n ? '#0f172a' : '#7dd3fc', -35, -29, 70, 40); R(n ? '#1e3a8a' : '#0ea5e9', -35, 5, 70, 24); if (n) { O('#f8fafc', 16, -14, 7); O('#0f172a', 19, -16, 6); } else O('#fde047', 16, -14, 7); R('#5a3214', -2, -29, 4, 58); R('#5a3214', -35, -1, 70, 3); R('#7c4a21', -44, 32, 88, 5); break; }
    case 'chimenea': { R('#78716c', -55, -120, 110, 120); for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) R('#57534e', -53 + i * 27 + (f % 2) * 13, -118 + f * 20, 24, 2); R('#1c1917', -30, -55, 60, 55); R('#44403c', -60, -64, 120, 9); const k = Math.sin(t * 10); O('#f97316', -8, -12, 12 + k); O('#fde047', 6, -10, 8 - k); O('#ef4444', 0, -18, 7); const gr = c.createRadialGradient(x, y - 20, 4, x, y - 20, 90); gr.addColorStop(0, 'rgba(251,146,60,.3)'); gr.addColorStop(1, 'rgba(251,146,60,0)'); c.fillStyle = gr; c.fillRect(x - 90, y - 110, 180, 120); break; }
    case 'arbolito': { R('#78350f', -4, -14, 8, 14); for (let i = 0; i < 3; i++) { c.fillStyle = '#15803d'; c.beginPath(); c.moveTo(x - 28 + i * 6, y - 12 - i * 20); c.lineTo(x, y - 46 - i * 20); c.lineTo(x + 28 - i * 6, y - 12 - i * 20); c.fill(); } for (let i = 0; i < 9; i++) O(['#ef4444', '#fde047', '#38bdf8', '#f472b6'][(i + Math.floor(t * 2)) % 4], Math.sin(i * 2.3) * (16 - i), -18 - i * 6, 2.5); O('#facc15', 0, -88, 5); break; }
  }
}
// La previa de la ventana de construir (canvas de 112×96).
function casaPrevia(cv, id, est, nv) {
  const c = cv.getContext('2d'), M = MUEBLES[id];
  c.clearRect(0, 0, cv.width, cv.height);
  if (est) {
    const A = tamEstructura(id, nv || 1);
    if (A) { const k = Math.min((cv.width - 6) / A.w, (cv.height - 6) / A.h); c.drawImage(A.im, (cv.width - A.w * k) / 2, cv.height - 3 - A.h * k, A.w * k, A.h * k); return; }
    c.save(); c.translate(56, 90); c.scale(.5, .5); patioEstructura(c, id, nv || 1, 0, 0, performance.now() / 1000); c.restore(); return;
  }
  const T = tamMueble(id);
  if (T) { const k = Math.min((cv.width - 8) / T.w, (cv.height - 8) / T.h, 1.6); c.drawImage(T.im, (cv.width - T.w * k) / 2, (cv.height - T.h * k) / 2, T.w * k, T.h * k); return; }
  const alto = { armario: 124, estante: 112, chimenea: 122, farol: 96, arbolito: 94, trofeos: 100, cama: 50, fogon: 104, cantaro: 66, muneco: 82, yunque: 50 }[id] || 60;
  const k = Math.min(100 / M.ancho, 88 / alto, 1.4);
  c.save(); c.translate(56, M.pared ? 48 : 92); c.scale(k, k);
  casaMueble(c, id, 0, 0, performance.now() / 1000, casaInfo ? casaInfo.ley : 0);
  c.restore();
}
function nocheAhoraCasa() { const h = new Date(Date.now() - 5 * 3600e3).getUTCHours(); return h >= 19 || h < 6; }
const CASA_PARED_Y = SUELO - 150;
function dibujarCasaFondo() {
  const N = CASA_NIVELES[(casaInfo && casaInfo.nv) || 1], ancho = MAPAS.casa.ancho, x0 = -camX;
  g.fillStyle = '#120b05'; g.fillRect(0, -OY, VW, SUELO + OY);
  // Paredes con vigas, zócalo y piso de tablas.
  const gr = g.createLinearGradient(0, 40, 0, SUELO); gr.addColorStop(0, N.pared[1]); gr.addColorStop(1, N.pared[0]);
  const pared = arteCasa('pared');
  if (pared) {   // v488: pared de adobe con vigas, tejido andino y zócalo de piedra inca (en mosaico); el tono cambia con el nivel
    const lado = SUELO - 40, ini = Math.max(x0, x0 + Math.floor(-x0 / lado) * lado);
    for (let x = ini; x < Math.min(VW, x0 + ancho); x += lado) { const w = Math.min(lado, x0 + ancho - x); g.drawImage(pared, 0, 0, pared.naturalWidth * w / lado, pared.naturalHeight, x, 40, w, lado); }
    g.save(); g.globalAlpha = .28; g.globalCompositeOperation = 'multiply'; g.fillStyle = N.pared[1]; g.fillRect(x0, 40, ancho, lado); g.restore();
  } else {
  g.fillStyle = gr; g.fillRect(x0, 40 - OY, ancho, SUELO - 40 + OY);
  g.fillStyle = 'rgba(0,0,0,.14)'; for (let x = x0; x < x0 + ancho; x += 46) g.fillRect(x, 40 - OY, 2, SUELO - 40 + OY);
  g.fillStyle = '#3b200c'; g.fillRect(x0, SUELO - 46, ancho, 46); g.fillStyle = '#5a3214'; g.fillRect(x0, SUELO - 48, ancho, 4);
  g.fillStyle = '#3b200c'; for (let x = x0 + 60; x < x0 + ancho; x += 220) g.fillRect(x, 40 - OY, 14, SUELO - 40 + OY);
  }
  g.fillStyle = '#2a1608'; g.fillRect(x0, 30 - OY, ancho, 22 + OY);
  g.fillStyle = N.piso; g.fillRect(0, SUELO, VW, VH - SUELO);
  g.fillStyle = 'rgba(0,0,0,.22)'; for (let x = -(camX % 60); x < VW; x += 60) g.fillRect(x, SUELO, 2, VH - SUELO);
  g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, SUELO, VW, 3);
  // Puerta de salida y lo que queda fuera de la casa.
  const px = 90 - camX; g.fillStyle = '#2a1608'; g.fillRect(px - 34, SUELO - 112, 68, 112); g.fillStyle = '#7c4a21'; g.fillRect(px - 28, SUELO - 106, 56, 106); g.fillStyle = '#facc15'; g.fillRect(px + 16, SUELO - 56, 5, 5);
  g.fillStyle = '#0b0603'; if (x0 > 0) g.fillRect(0, -OY, x0, VH + OY); if (x0 + ancho < VW) g.fillRect(x0 + ancho, -OY, VW - x0 - ancho, VH + OY);
}
function dibujarCasa() {
  if (!casaInfo) return;
  const t = performance.now() / 1000, orden = p => (MUEBLES[p.id].pared ? 0 : p.id === 'alfombra' ? 1 : 2);
  const l = casaInfo.m.slice().sort((a, b) => orden(a) - orden(b));
  for (const p of l) {
    const M = MUEBLES[p.id], x = p.x - camX;
    if (x < -M.ancho || x > VW + M.ancho) continue;
    g.save();
    casaMueble(g, p.id, x, M.pared ? CASA_PARED_Y : SUELO, t, casaInfo.ley);
    g.restore();
    if (casaInfo.mia && Math.abs(P.x - p.x) < M.ancho / 2 + 10) { const T = tamMueble(p.id); etiqueta(x, (M.pared ? CASA_PARED_Y - Math.max(46, T ? T.h / 2 + 12 : 0) : SUELO - Math.max(124, T ? T.h + 14 : 0)), M.nombre, '#fde68a', 6); }
  }
  if (casaInfo.mia && !casaInfo.m.length) etiqueta(VW / 2, 150, 'Tu casa está vacía: toca «Construir» arriba', '#ffd77a', 8, true);
}
// ── EL PATIO (v487; servidor en functions/mmo/casa.js, datos en mmo/js/casa.js) ──
let patioInfo = null, patioT = 0;
function patioEstructura(c, id, nv, x, y, t) {
  const A = tamEstructura(id, nv);
  if (A) {
    c.drawImage(A.im, x - A.w / 2, y - A.h + 3, A.w, A.h);
    if (id === 'herreria' && Math.sin(t * 7) > .6) { c.fillStyle = 'rgba(251,146,60,.8)'; c.fillRect(x - 10 + Math.sin(t * 13) * 14, y - A.h * .45 - (t * 40 % 30), 3, 3); }   // chispas
    return;
  }
  const R = (col, a, b, w, h) => { c.fillStyle = col; c.fillRect(x + a, y + b, w, h); };
  const O = (col, a, b, r) => { c.fillStyle = col; c.beginPath(); c.arc(x + a, y + b, r, 0, Math.PI * 2); c.fill(); };
  const E = (col, a, b, rx, ry) => { c.fillStyle = col; c.beginPath(); c.ellipse(x + a, y + b, rx, ry, 0, 0, Math.PI * 2); c.fill(); };
  if (!nv) {   // terreno vacío: estacas y cuerda
    c.save(); c.strokeStyle = 'rgba(255,255,255,.45)'; c.setLineDash([6, 5]); c.lineWidth = 2; c.strokeRect(x - 70, y - 50, 140, 50); c.restore();
    R('#7c4a21', -72, -60, 5, 60); R('#7c4a21', 67, -60, 5, 60); R('#9a6b3e', -30, -86, 60, 28); R('#7c4a21', -3, -58, 6, 58);
    return;
  }
  switch (id) {
    case 'huerto': {
      for (let i = 0; i < 2 + nv; i++) { const px = -70 + i * (140 / (1 + nv)); R('#5b3a1e', px, -8, 34, 8); for (let j = 0; j < 3; j++) { const sw = Math.sin(t * 2 + i + j) * 1.5; R('#16a34a', px + 5 + j * 10 + sw, -24, 3, 16); O(j % 2 ? '#22c55e' : '#4ade80', px + 6 + j * 10 + sw, -26, 5); if (nv >= 2 && j === 1) O('#f472b6', px + 6 + j * 10 + sw, -30, 3); } }
      R('#a16207', -82, -30, 4, 30); R('#a16207', 80, -30, 4, 30); R('#ca8a04', -82, -26, 166, 3);
      if (nv >= 3) { R('#78350f', 66, -62, 4, 62); R('#e7c98f', 54, -58, 28, 20); O('#e7c98f', 68, -66, 7); R('#78350f', 50, -54, 36, 3); }
      break;
    }
    case 'lenera': {
      R('#5a3214', -70, -80, 8, 80); R('#5a3214', 62, -80, 8, 80); c.fillStyle = '#7c2d12'; c.beginPath(); c.moveTo(x - 82, y - 78); c.lineTo(x, y - 104); c.lineTo(x + 82, y - 78); c.fill();
      for (let f = 0; f < nv + 1; f++) for (let i = 0; i < 5 - f % 2; i++) { O('#92400e', -48 + i * 22 + (f % 2) * 11, -10 - f * 18, 10); O('#fbbf24', -48 + i * 22 + (f % 2) * 11, -10 - f * 18, 5); }
      R('#78350f', 84, -14, 22, 14); R('#9ca3af', 92, -34, 10, 8); R('#5a3214', 95, -30, 3, 18);
      break;
    }
    case 'herreria': {
      R('#57534e', -50, -60, 70, 60); R('#78716c', -50, -64, 70, 6); R('#1c1917', -36, -44, 40, 30);
      const k = Math.sin(t * 8); O('#f97316', -16, -24, 10 + k); O('#fde047', -12, -22, 6 - k);
      R('#44403c', -10, -110, 22, 50); for (let i = 0; i < 4; i++) { const u = (t * .4 + i / 4) % 1; O(`rgba(203,213,225,${.5 * (1 - u)})`, 1 + Math.sin(u * 6 + i) * 6, -114 - u * 60, 6 + u * 10); }
      R('#44403c', 42, -16, 20, 16); R('#57534e', 30, -30, 44, 14); R('#78716c', 30, -30, 44, 3);
      if (nv >= 2) { R('#7c2d12', -62, -84, 136, 8); R('#5a3214', 68, -84, 6, 84); }
      if (nv >= 3) { O('#9ca3af', 52, -42, 8); R('#5a3214', 51, -50, 2, 10); }
      break;
    }
    case 'estanque': {
      const rx = 60 + nv * 14;
      E('#3f6212', 0, -2, rx + 10, 16); E('#0369a1', 0, -2, rx, 12); E('rgba(186,230,253,.5)', -rx * .3, -6, rx * .4, 3);
      for (let i = 0; i < nv + 1; i++) { const u = (t * .5 + i * .37) % 1; if (u < .25) { const k = u / .25, px = -rx * .6 + i * rx * .5; c.save(); c.fillStyle = '#fb923c'; c.translate(x + px + k * 20, y - 6 - Math.sin(k * Math.PI) * 24); c.rotate(-1 + k * 2); c.fillRect(-6, -3, 12, 6); c.restore(); } }
      for (let i = 0; i < 4; i++) { R('#4d7c0f', rx - 4 + i * 4, -26 - i % 2 * 6, 2, 24); R('#78350f', rx - 4 + i * 4, -30 - i % 2 * 6, 3, 7); }
      if (nv >= 3) { O('#16a34a', -rx * .4, -4, 8); O('#f9a8d4', -rx * .4, -6, 3); }
      break;
    }
    case 'corral': {
      R('#7c4a21', -90, -30, 180, 4); R('#7c4a21', -90, -16, 180, 4); for (let i = 0; i <= 6; i++) R('#5a3214', -90 + i * 30, -38, 5, 38);
      R('#ca8a04', -60, -22, 34, 22); R('#eab308', -60, -24, 34, 4);
      for (let i = 0; i < nv; i++) { const b = Math.abs(Math.sin(t * 3 + i * 2)) * 6, px = 10 + i * 26; E('#a78bfa', px, -10 - b, 10, 8); O('#1e1b4b', px + 4, -13 - b, 1.5); }
      R('#5a3214', 70, -66, 4, 36); R('#9a6b3e', 52, -80, 40, 16);
      break;
    }
  }
}
// La pared trasera de la casa (con su puerta) a la izquierda.
function dibujarPatioCasa(x0) {
  const im = arteCasa('casa_atras');
  if (im) { const h = 250, w = h * im.naturalWidth / im.naturalHeight; g.drawImage(im, x0 + 90 - w / 2, SUELO - h + 4, w, h); return; }
  g.fillStyle = '#7c4a21'; g.fillRect(x0 - 40, 140, 80, SUELO - 140); g.fillStyle = '#5a3214'; for (let y = 150; y < SUELO; y += 22) g.fillRect(x0 - 40, y, 80, 3);
  g.fillStyle = '#7c2d12'; g.beginPath(); g.moveTo(x0 - 60, 150); g.lineTo(x0 + 60, 120); g.lineTo(x0 + 60, 150); g.fill();
  g.fillStyle = '#3b200c'; g.fillRect(x0 + 60, SUELO - 100, 60, 100); g.fillStyle = '#9a6b3e'; g.fillRect(x0 + 66, SUELO - 94, 48, 94);
}
function dibujarPatioFondo() {
  const x0 = -camX;
  // Cerco del fondo.
  const ancho = MAPAS.patio.ancho;
  const fondo = arteCasa('patio_fondo');
  if (fondo) {   // v488: sierra con andenes, queñuas y cerco de piedra inca (en mosaico, con un poco de paralaje)
    const h = SUELO + OY + 8, w = h * fondo.naturalWidth / fondo.naturalHeight, d = (camX * .85) % w;
    g.save(); g.beginPath(); g.rect(x0, -OY, ancho, h); g.clip();
    for (let x = -d - w; x < VW + w; x += w) g.drawImage(fondo, Math.round(x), -OY, Math.ceil(w) + 1, h);
    if (nocheAhoraCasa()) { g.fillStyle = 'rgba(10,18,48,.5)'; g.fillRect(0, -OY, VW, h); }
    g.restore();
    dibujarPatioCasa(x0);
    return;
  }
  g.fillStyle = 'rgba(120,53,15,.75)';
  for (let x = 160; x < ancho; x += 46) { const sx = x - camX; if (sx < -20 || sx > VW + 20) continue; g.fillRect(sx, SUELO - 58, 8, 58); g.fillRect(sx - 2, SUELO - 62, 12, 6); }
  g.fillRect(160 - camX, SUELO - 46, ancho - 160, 5); g.fillRect(160 - camX, SUELO - 24, ancho - 160, 5);
  dibujarPatioCasa(x0);
}
function dibujarPatio() {
  if (!patioInfo) return;
  const t = performance.now() / 1000, horas = (performance.now() - patioT) / 3600e3;
  for (const id of ESTRUCTURA_IDS) {
    const E = ESTRUCTURAS[id], x = E.x - camX, e = patioInfo.e[id], nv = e ? e.nv : 0;
    if (x < -160 || x > VW + 160) continue;
    g.save(); patioEstructura(g, id, nv, x, SUELO, t); g.restore();
    const cerca = Math.abs(P.x - E.x) < 120;
    if (!nv) { if (cerca || !limpia) etiqueta(x, SUELO - 96, E.nombre, 'rgba(255,255,255,.75)', 6); continue; }
    const alto = Math.max(110, (tamEstructura(id, nv) || { h: 0 }).h);
    if (cerca) etiqueta(x, SUELO - alto - 26, E.nombre + ' · Nv ' + nv, '#fde68a', 6);
    if (patioInfo.mia && E.prod) { const r = E.prod[nv], d = Math.min(Math.floor(r * PATIO.horasTope), Math.floor(e.d + horas * r)); if (d > 0) etiqueta(x, SUELO - alto - 10 + Math.sin(t * 3) * 2, 'Recoger ' + d, '#bbf7d0', 7); }
    if (patioInfo.mia && E.entrena && !patioInfo.ent) etiqueta(x, SUELO - alto - 10 + Math.sin(t * 3) * 2, '¡A entrenar!', '#ddd6fe', 7);
  }
}
// ── DIARIO DEL EXPLORADOR (v484, js/explorador-ui.js): F7 o el botón del libro ──
let EXV = null;
const EX = () => EXV || (EXV = crearExplorador({ mandar, sfx: () => sfx('boton', .3), irCasa: () => mandar({ t: 'casa', a: 'ir' }), irTaller: () => TA().abrir() }));
// ── PASE DE TEMPORADA (ventana m-pase, js/pase-ui.js) ──
let PA = null;
const paseUI = () => PA || (PA = crearPase({ mandar, sfx: () => sfx('moneda', .4), vib: () => { try { navigator.vibrate && navigator.vibrate(20); } catch (e) {} },
  verSkin: id => { $('m-pase').classList.remove('on'); premiumFoco = 'skin_' + id; abrirPremium('falta'); viaTienda = 'pase'; } }));
function abrirPase() { if (!yo) return; abrir('m-pase'); pintarPaseV(); }
function pintarPaseV() {
  const b = $('b-pase');
  if (b && yo) { const k = paseUI().listos(yo); const t = k ? String(k) : ''; if (b.dataset.n !== t) b.dataset.n = t; }
  if (yo && $('m-pase').classList.contains('on')) paseUI().pintar($('pase-v'), yo);
}
// En el registro de misiones, solo el resumen: la pista completa va en su ventana.
function cajaPase() {
  if (!yo || !yo.pase) return '';
  const pa = yo.pase, nv = Math.min(PASE.niveles, Math.floor(pa.p / PASE.porNivel)), k = paseUI().listos(yo);
  return `<div class="mis-caja"><b>Pase de temporada: nivel ${nv} de ${PASE.niveles}</b><p style="font-size:12px;color:var(--txt2)">Dos pistas gratis, retos semanales del MMO y del Duende Cazador. ${k ? `<b style="color:var(--oro)">Tienes ${k} premio${k > 1 ? 's' : ''} por cobrar.</b>` : ''}</p><button class="btn" data-abrepase style="margin-top:4px">Abrir el pase</button></div>`;
}
// Mision muy por encima de tu nivel (4+; v559: medido con el Sabueso Nv 8, a
// Nv 4 pierden las cuatro clases y a Nv 5 casi todas ganan): que diga donde subir antes, si no el jugador se queda pegado a
// un monstruo que lo tumba sin saber que hacer.
function misionAlta(q) { const m = q && MONSTRUOS[q.tipo]; const d = m ? m.nivel - yo.nivel : 0; return m && d >= (m.jefe && m.nivel >= JEFE_ALTO ? 3 : 4) ? d : 0; }
// v559: donde y a quien cazar mientras tanto: { k, z, nv } (nv = nivel al que ya conviene ir), o null si la mision esta a tu alcance.
function entrenoDe(q) {
  if (!q || yo.mis.p >= q.n || !misionAlta(q)) return null;
  const z = zonaDeNivel(yo.nivel), l = ((MAPAS[z] || {}).monstruos || []).filter(k => MONSTRUOS[k] && !MONSTRUOS[k].jefe);
  if (!l.length) return null;
  const pts = k => { const m = MONSTRUOS[k]; return m.nivel > yo.nivel ? -m.nivel : m.nivel - (m.vuela || m.dispara ? 1.5 : 0); };   // a tu altura; mejor si no vuela ni dispara
  const r = { k: l.reduce((a, b) => pts(b) > pts(a) ? b : a), z, nv: MONSTRUOS[q.tipo].nivel - (MONSTRUOS[q.tipo].jefe && MONSTRUOS[q.tipo].nivel >= JEFE_ALTO ? 2 : 3) };
  // v560: mientras tanto, los encargos de los vecinos de esa zona: cobrar, seguir el que ya tienes o pedir uno nuevo.
  let nuevo = null, curso = null;
  for (const v of vecinosDe(z)) {
    const e = encargoVecino(v, vec2, yo.nivel), est = estadoVecino(v);
    if (est === 'listo') { r.ve = v; r.est = est; r.q = e.q; return r; }
    if (!e || e.q.tipo !== 'caza' || (e.q.k && MONSTRUOS[e.q.k].nivel > yo.nivel + 2)) continue;
    if (est === 'curso') curso = curso || { v, q: e.q };
    if (est === 'nuevo') nuevo = nuevo || { v, q: e.q };
  }
  const s = curso || nuevo;
  if (s) { r.ve = s.v; r.q = s.q; r.est = curso ? 'curso' : 'nuevo'; if (curso && s.q.k) r.k = s.q.k; }
  return r;
}
function avisoMisionAlta(q, lista) {
  const d = lista ? 0 : misionAlta(q);
  if (!d) return '';
  const z = MAPAS[zonaDeNivel(yo.nivel)];
  return '<p style="color:var(--warn)">Es ' + d + ' niveles más fuerte que tú. Sube antes en ' + esc(z ? z.nombre : 'tu zona') + ' (la caza del día y las diarias ayudan) o pide ayuda en el chat: en grupo cuenta para todos.</p>';
}
// Mision principal cumplida y sin entregar todavia.
let misEntregaT = 0;
function misionLista() { const q = yo && yo.mis && MISIONES[yo.mis.i]; return !!q && yo.mis.p >= q.n; }
function cercaDeTito() { const t = MAPAS.pueblo.npcs.find(n => n.tipo === 'guia'); return mapaId === 'pueblo' && t && Math.abs(P.x - t.x) < 190; }
function pintarMision() {
  const i = yo.mis ? yo.mis.i : 0, q = MISIONES[i];
  const cuerpo = $('mision-cuerpo');
  const conectarDiaria = () => { const b = $('b-diaria'); if (b) b.onclick = () => { sfx('boton', .3); mandar({ t: 'mision', diaria: true }); }; };
  const conectarPase = () => {
    cuerpo.querySelectorAll('[data-abrepase]').forEach(b => b.onclick = () => { sfx('boton', .4); abrirPase(); });
    cuerpo.querySelectorAll('[data-exped]').forEach(b => b.onclick = () => { sfx('boton', .4); mandar({ t: 'exped', h: +b.dataset.exped, d: b.dataset.d }); });
    cuerpo.querySelectorAll('[data-exdest]').forEach(b => b.onclick = () => { sfx('boton', .3); try { localStorage.setItem('dq_exped', b.dataset.exdest); } catch (e) {} pintarMision(); });
    const be = $('b-exped'); if (be) be.onclick = () => { sfx('moneda', .5); mandar({ t: 'exped', recoger: 1 }); };
  };
  if (!q) { cuerpo.innerHTML = '<p class="centro">Completaste las ' + MISIONES.length + ' misiones. Eres una leyenda del Pueblo Duende. 👑</p>' + cajaSugerencias() + cajaExpedicion() + cajaPase() + cajaTiendaTemp() + cajaSemana() + cajaDiaria() + cajaTareas(); conectarDiaria(); conectarPase(); return; }
  const def = MONSTRUOS[q.tipo];
  const zona = MAPAS[zonaDe(q.tipo)];
  const lista = yo.mis.p >= q.n;
  const extra = q.pw ? ' · ' + Object.entries(q.pw).map(([k, v]) => { const p = PODERES.find(p => p.id === k); return v + ' ' + (v === 1 ? p.nombre : p.plural); }).join(', ') : '';
  const pide = def.jefe ? 'Participa en la caída de <b style="display:inline;color:var(--txt)">' + esc(def.nombre) + '</b>' : 'Derrota a ' + q.n + ' <b style="display:inline;color:var(--txt)">' + esc(def.nombre) + '</b>';
  cuerpo.innerHTML =
    (i >= HISTORIA_N ? '<p style="color:var(--oro);font-size:12px;letter-spacing:.04em">Cacería de leyenda ' + (i - HISTORIA_N + 1) + ' de ' + (MISIONES.length - HISTORIA_N) + ' · al terminar la última, empiezan de nuevo</p>' :
    '<p>Misión ' + (i + 1) + ' de ' + HISTORIA_N + '</p>' +
    '<p style="color:var(--oro);font-size:12px;letter-spacing:.04em">Capítulo ' + capituloDe(i).n + ' · ' + esc(capituloDe(i).titulo) + '</p>') +
    '<div class="mis-caja"><b>' + esc(q.nombre) + '</b>' + (LORE_MISIONES[i] ? '<p style="font-style:italic;color:#e9d5ff">«' + esc(LORE_MISIONES[i]) + '»</p>' : '') +
    '<p>' + pide + ' en ' + esc(zona ? zona.nombre : '?') + ' (<span style="color:' + colorNivel(def.nivel) + '">' + marcaNivel(def.nivel) + 'Nv ' + def.nivel + '</span>).</p>' + avisoMisionAlta(q, lista) +
    '<div class="mis-barra"><i style="width:' + Math.round(yo.mis.p / q.n * 100) + '%"></i></div>' +
    '<p>' + yo.mis.p + ' / ' + q.n + '</p>' +
    '<p style="color:var(--oro)">Recompensa: +' + q.xp + ' XP · +' + q.oro + ' oro' + esc(extra) + '</p></div>' +
    (lista && cercaDeTito() ? '<button class="btn" id="b-entregar" style="width:100%;padding:12px">Entregar misión</button>'
      : lista ? '<p class="centro" style="color:var(--ok)">Cumplida. Entrégasela al Guardia Tito en el pueblo (sigue la flecha amarilla o usa la Piedra de Hogar).</p>'
      : '<p class="centro">Vuelve cuando la termines.</p>') +
    (i < 3 ? cajaManana()   // v557: en las 3 primeras, solo la mision y lo de mañana
      : cajaSugerencias() + cajaExpedicion() + cajaPase() + cajaTiendaTemp() + cajaSemana() + cajaDiaria() + cajaTareas());
  conectarPase();
  const b = $('b-entregar');
  if (b) b.onclick = () => { sfx('boton', .3); mandar({ t: 'mision' }); };
  conectarDiaria();
}

// ── MINIMAPA ──
const mini = $('mini'), mg = mini.getContext('2d');
function dibujarMinimapa() {
  const mp = MAPAS[mapaId];
  const W = mini.width, H = mini.height, k = (W - 8) / mp.ancho, y = H / 2;
  mg.clearRect(0, 0, W, H);
  mg.fillStyle = 'rgba(255,255,255,.12)'; mg.fillRect(4, y - 1, W - 8, 2);
  mg.strokeStyle = 'rgba(255,255,255,.3)'; mg.lineWidth = 1; mg.strokeRect(4 + camX * k + .5, 2.5, Math.min(W - 8, VW * k), H - 5);
  for (const p of mp.portales) { if (p.oculto) continue; mg.fillStyle = '#c084fc'; mg.fillRect(4 + p.x * k - 2, y - 5, 4, 10); }
  for (const mx of muros) { mg.fillStyle = '#e9d5ff'; mg.fillRect(4 + mx * k - 1, 2, 2, H - 4); }
  for (const n of (mp.npcs || [])) { mg.fillStyle = '#00ff88'; mg.fillRect(4 + n.x * k - 1.5, y - 2, 3, 4); }
  if (!instancia) for (const v of vecinosDe(mapaId)) { const e = estadoVecino(v); mg.fillStyle = e === 'listo' ? '#facc15' : e === 'nuevo' ? '#fde68a' : '#00ff88'; mg.fillRect(4 + v.x * k - 1.5, y - 3, 3, 6); }
  for (const o of mons.values()) if (MONSTRUOS[o.k].jefe && !o.muereT) { mg.fillStyle = '#ff3cf0'; mg.beginPath(); mg.arc(4 + o.x * k, y, 4, 0, 7); mg.fill(); }
  for (const q of otros.values()) { if (fueraDeFoto(q)) continue;   // lejos: el servidor ya no lo manda
    mg.fillStyle = '#00eeff'; mg.fillRect(4 + q.x * k - 1.5, y - 3, 3, 6); }
  dibujarMiniMundoAbierto(k, y);
  mg.fillStyle = '#ffe600'; mg.fillRect(4 + P.x * k - 2, y - 4, 4, 8);
}
// ── MARCOS DE UNIDAD (cada fotograma; solo tocan el DOM si algo cambia) ──
function ponClase(el, c, on) { const k = '_cl' + c; if (el[k] !== on) { el[k] = on; el.classList.toggle(c, on); } }
// Relleno de una barra (0..1) con transform: sin recalcular el diseño.
function rellenar(i, k) { if (i) ponCss(i, 'transform', 'scaleX(' + Math.max(0, Math.min(100, Math.round(k * 100))) / 100 + ')'); }
function pintarBarra(el, k, txt) {
  rellenar(el._i || (el._i = el.querySelector('i')), k);
  if (txt !== undefined) ponTxt(el._s || (el._s = el.querySelector('span')), txt);
}
// Iconos de auras con los segundos que les quedan (verde = buena, rojo = mala).
function pintarAuras(el, au, extra) {
  const ahora = performance.now();
  const lista = [];
  for (const a of (extra || [])) lista.push([a, Infinity]);
  for (const a in (au || {})) if (au[a] > ahora && AURAS[a]) lista.push([a, au[a]]);
  const clave = lista.map(x => x[0]).join(',');
  if (el._clave !== clave) {
    el._clave = clave;
    el.innerHTML = lista.map(([a]) => { const d = AURAS[a]; return `<div class="au ${d.mala ? 'mala' : ''}" title="${esc(d.nombre)}"><img src="${A}${d.dir || 'items/equipo/'}${d.icono}.png" alt=""><span></span></div>`; }).join('');
  }
  if (cuadro % 10 === 0) lista.forEach(([, fin], i) => {
    const sp = el.children[i] && el.children[i].querySelector('span');
    if (sp) ponTxt(sp, fin === Infinity ? '' : String(Math.max(0, Math.ceil((fin - ahora) / 1000))));
  });
}
function pintarVida() {
  const k = P.maxHp ? P.hp / P.maxHp : 1;
  pintarBarra($('bhp'), k, Math.max(0, Math.ceil(P.hp)) + '/' + P.maxHp);
  ponClase($('bhp'), 'bajo', k < .3);
  if (P.recMax) pintarBarra($('brec'), P.rec / P.recMax, Math.floor(P.rec) + '/' + P.recMax);
  const cps = $('h-combo');
  if (yo && yo.clase === 'picaro') {
    if (cps.children.length !== 5) cps.innerHTML = '<i></i>'.repeat(5);
    for (let i = 0; i < 5; i++) ponClase(cps.children[i], 'on', i < P.combo);
  } else if (cps.children.length) cps.innerHTML = '';
  pintarAuras($('au-yo'), aurasP.get(miId), [P.escudo ? 'escudo' : '', P.fuego ? 'fuego' : ''].filter(Boolean));
  pintarObjetivo();
  pintarAccionesObjetivo();
  pintarGrupo();
  pintarLanzar();
  if (cuadro % 10 === 0) pintarTutorial();
}
let retratoDe = '';
function pintarObjetivo() {
  const uf = $('uf-obj');
  const o = monObjetivo();
  const q = !o && objetivo && objetivo.k === 'p' ? (objetivo.id === miId ? P : otros.get(objetivo.id)) : null;
  if ((!o || o.muereT) && !q) { ponCss(uf, 'display', 'none'); return; }
  ponCss(uf, 'display', 'flex');
  ponClase(uf, 'hostil', !!o); ponClase(uf, 'amigo', !o);
  const clave = o ? 'm' + o.id : 'p' + objetivo.id + (q === P ? yo.skin : q.sk);
  if (retratoDe !== clave) { retratoDe = clave; dibujarRetrato(o, q); }
  if (o) {
    const def = MONSTRUOS[o.k];
    ponTxt($('o-nombre'), nombreMon(o.k, o.an));
    ponCss($('o-nombre'), 'color', colorNivel(o.nv));
    ponTxt($('o-nivel'), def.jefe ? '☠' : String(o.nv));
    ponTxt($('o-tipo'), def.jefe ? 'Jefe' : marcaNivel(o.nv) + 'Nv ' + o.nv);
    pintarBarra($('ohp'), o.hp / o.mx, Math.max(0, o.hp).toLocaleString('es', { useGrouping: 'always' }) + '/' + o.mx.toLocaleString('es', { useGrouping: 'always' }));
    ponCss($('orec'), 'display', 'none');
    const cm = castMon.get(o.id);
    ponCss($('ocast'), 'display', cm ? 'block' : 'none');
    if (cm) {
      ponClase($('ocast'), 'noint', !cm.int);
      pintarBarra($('ocast'), (performance.now() - cm.ini) / (cm.fin - cm.ini), cm.nombre);
    }
    pintarAuras($('au-obj'), aurasM.get(o.id));
  } else {
    const yoMismo = q === P;
    const cl = CLASES[yoMismo ? yo.clase : q.cl];
    ponTxt($('o-nombre'), yoMismo ? yo.nombre : q.n);
    ponCss($('o-nombre'), 'color', cl ? cl.color : '#fff');
    ponTxt($('o-nivel'), String(yoMismo ? yo.nivel : q.lv));
    ponTxt($('o-tipo'), cl ? cl.nombre : 'Jugador');
    const hp = yoMismo ? P.hp : q.hp, mx = yoMismo ? P.maxHp : q.mx;
    pintarBarra($('ohp'), (q.muerto ? 0 : hp) / mx, q.muerto ? 'Caído' : Math.max(0, Math.ceil(hp)) + '/' + mx);
    const rec = yoMismo ? P.rec : q.rec, rmx = yoMismo ? P.recMax : q.rmx;
    ponCss($('orec'), 'display', cl && rmx ? 'block' : 'none');
    if (cl && rmx) { ponCss($('orec').querySelector('i'), 'background', RECURSOS[cl.recurso].color); pintarBarra($('orec'), rec / rmx, Math.floor(rec) + '/' + rmx); }
    ponCss($('ocast'), 'display', 'none');
    pintarAuras($('au-obj'), aurasP.get(objetivo.id));
  }
}
// Retrato del objetivo: el primer cuadro de su hoja (o la skin del jugador).
function dibujarRetrato(o, q) {
  const c = $('ret-obj'), x = c.getContext('2d');
  x.clearRect(0, 0, 64, 64);
  x.imageSmoothingEnabled = false;
  if (o) {
    const def = MONSTRUOS[o.k], hoja = HOJAS[def.hoja];
    pedir('sh_' + def.hoja);
    const img = def.tinte ? tenido('sh_' + def.hoja, def.tinte) : IMG['sh_' + def.hoja];
    if (!img || !(img.naturalWidth || img.width)) return;
    const e = Math.min(52 / hoja.ideal, 80 / hoja.fw);
    const dw = hoja.fw * e, dh = hoja.fh * e;
    x.save(); x.translate(32, 60); if ((o.f > 0) === !!hoja.izq) x.scale(-1, 1);
    x.drawImage(img, hoja.mov[1] * hoja.fw, hoja.mov[0] * hoja.fh, hoja.fw, hoja.fh, -dw / 2, -dh, dw, dh);
    x.restore();
  } else {
    const skin = q === P ? yo.skin : q.sk;
    pedir(SKINS[skin] ? SKINS[skin].img : 'skin_hero');
    const img = IMG[SKINS[skin] ? SKINS[skin].img : 'skin_hero'];
    if (!img || !img.naturalWidth) return;
    const e = Math.min(60 / img.naturalWidth, 60 / img.naturalHeight);
    x.drawImage(img, 32 - img.naturalWidth * e / 2, 62 - img.naturalHeight * e, img.naturalWidth * e, img.naturalHeight * e);
  }
}
function pintarLanzar() {
  if (!castYo) return;
  const ahora = performance.now();
  const k = Math.min(1, (ahora - castYo.ini) / (castYo.fin - castYo.ini));
  if (castYo.id === 'pescar') { rellenar($('lanzar').querySelector('i'), .5 + Math.sin(ahora / 300) * .1); ponTxt($('lanzar-t'), '🎣 Espera a que pique…'); return; }
  if (castYo.id === 'pica') { rellenar($('lanzar').querySelector('i'), 1 - k); ponTxt($('lanzar-t'), 'Pica: pulsa ' + (TACTIL ? 'TIRAR' : 'E')); return; }
  rellenar($('lanzar').querySelector('i'), k);
  ponTxt($('lanzar-t'), castYo.nombre + '  ' + Math.max(0, (castYo.fin - ahora) / 1000).toFixed(1) + ' s');
}

// ms: lo que dura (los importantes, mas). Los importantes no los echa el
// botin que llega detras.
// Telefono: dos avisos a la vez, los demas en cola y en orden; la franja va bajo lo que haya arriba en su columna.
function colocarAvisoMovil() {
  const az = $('avisos'); if (!az) return;
  const hud = $('hud'), vh = innerHeight;
  if (!hud || !hud.classList.contains('estrecho')) { az.style.top = ''; return; }
  const a = az.getBoundingClientRect(); let y = 0;
  for (const id of ['uf-yo', 'uf-obj', 'botones', 'minimapa', 'seguimiento', 'jefe-bar', 'consejo', 'presumir']) {
    const el = $(id); if (!el) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || getComputedStyle(el).display === 'none') continue;
    if (r.top < vh * 0.4 && r.bottom < vh * 0.6 && (!a.width || (r.left < a.right && r.right > a.left))) y = Math.max(y, r.bottom);
  }
  az.style.top = Math.round(Math.min(y ? y + 6 : 8, vh * 0.42) - hud.getBoundingClientRect().top) + 'px';   // top se cuenta desde #hud, que puede no empezar en y=0
}
setInterval(() => { const cz = $('avisos'); if (cz && cz.children.length) colocarAvisoMovil(); }, 800);
// Telefono: si el seguimiento de la derecha (misiones, eventos) crece hasta la barra del jefe, la barra baja
// bajo el (antes el nombre del jefe se montaba sobre «Invasion del desierto»). Se mide cada 500 ms, no por cuadro.
var jefeBarT = 0;   // var: el bucle de dibujo puede leerla antes de llegar aqui
function colocarJefeBar() {
  const jb = $('jefe-bar'), hud = $('hud'), sg = $('seguimiento');
  if (!jb || !sg || !hud || !hud.classList.contains('estrecho')) return;
  const b = jb.getBoundingClientRect(), s = sg.getBoundingClientRect();
  if (b.height < 2 || s.height < 2 || s.left >= b.right || s.right <= b.left) return;
  const sube = s.bottom + 6 - b.top;
  if (sube > 0) ponCss(jb, 'top', Math.round(Math.min(parseFloat(getComputedStyle(jb).top) + sube, innerHeight * 0.45)) + 'px');
}
function aviso(txt, tipo, ms) {
  if (limpia && tipo !== 'error' && tipo !== 'jefe' && !/Pantalla limpia|Textos visibles/.test(txt)) return;   // v480
  const hudA = $('hud');
  // Pocos avisos a la vez (1 en el telefono, 2 en PC) y el resto en cola: antes se apilaban hasta 4 cajas en medio
  // de la pantalla y tapaban la pelea.
  const maxAv = hudA && hudA.classList.contains('estrecho') ? 1 : 2;
  if (!document.querySelector('.modal.on, #dq-regalo.on, #dq-avtg.on, .heredar-fondo')) {
    const cz = $('avisos');
    if (cz && [...cz.children].some(x => x.textContent === sinEmoji(txt))) return;   // el mismo texto dos veces no aporta
    if (cz && cz.children.length >= maxAv) {
      if (ms) { const v = [...cz.children].find(x => !x.dataset.imp); if (v) v.remove(); }
      if (cz.children.length >= maxAv) {
        if (colaAvisoMovil.some(a => a.txt === txt)) return;
        if (ms) { let i = 0; while (i < colaAvisoMovil.length && colaAvisoMovil[i].ms) i++; colaAvisoMovil.splice(i, 0, { txt, tipo, ms }); }
        else { if (colaAvisoMovil.length >= 4) { const i = colaAvisoMovil.findIndex(a => !a.ms); if (i < 0) return; colaAvisoMovil.splice(i, 1); } colaAvisoMovil.push({ txt, tipo, ms }); }
        return;
      }
    }
    colocarAvisoMovil();
  }
  const d = document.createElement('div');
  d.className = 'aviso';
  if (ms) d.dataset.imp = '1';
  // Sin emoji delante: el tipo lo dice el color de la barra lateral.
  if (tipo === 'ok') d.style.borderLeftColor = 'var(--ok)';
  else if (tipo === 'jefe') d.style.borderLeftColor = 'var(--warn)';
  else if (tipo === 'error') d.style.borderLeftColor = 'var(--err)';
  d.textContent = sinEmoji(txt);
  // Con una ventana abierta, en una capa propia por encima (si no, la tapaba).
  let capa = $('avisos');
  if (document.querySelector('.modal.on, #dq-regalo.on, #dq-avtg.on, .heredar-fondo')) {
    capa = $('avisos-modal');
    if (!capa) { capa = document.createElement('div'); capa.id = 'avisos-modal'; capa.setAttribute('role', 'status'); capa.setAttribute('aria-live', 'polite'); document.body.appendChild(capa); }
  }
  // Duracion segun lo largo del texto (antes la animacion de 3,6 s cortaba los largos).
  const dur = ms || Math.min(6500, Math.max(2800, String(txt).length * 50));
  d.style.animationDuration = dur + 'ms';
  capa.appendChild(d);
  setTimeout(() => {
    d.remove();
    if (colaAvisoMovil.length) setTimeout(() => { const cz = $('avisos'); if (colaAvisoMovil.length && cz && cz.children.length < (hudA && hudA.classList.contains('estrecho') ? 1 : 2)) { const s = colaAvisoMovil.shift(); aviso(s.txt, s.tipo, s.ms); } }, 250);
  }, dur);
  while (capa.children.length > (capa.id === 'avisos' ? maxAv : 3)) { const v = [...capa.children].find(x => !x.dataset.imp) || capa.firstChild; v.remove(); }
}

// v526: mensajes del chat que llegaron sin mirarlo: numerito rojo en el botón táctil del chat.
let chatNoLeidos = 0;
function pintarNoLeidos() {
  const b = $('t-chat'); if (!b) return;
  let s = b.querySelector('.nl');
  if (!chatNoLeidos) { if (s) s.remove(); return; }
  if (!s) { s = document.createElement('span'); s.className = 'nl'; b.appendChild(s); }
  s.textContent = chatNoLeidos > 9 ? '9+' : String(chatNoLeidos);
}
function lineaChat(nombre, txt, canal, colorNombre) {
  const d = document.createElement('div');
  if (nombre) {
    const b = document.createElement('b'); b.textContent = nombre + ': ';
    if (colorNombre) b.style.color = colorNombre;
    d.appendChild(b); d.appendChild(document.createTextNode(txt));
    if (canal && COLOR_CANAL[canal]) d.style.color = COLOR_CANAL[canal];
  }
  else { d.className = 'sis'; d.textContent = txt; if (canal && COLOR_CANAL[canal]) d.style.color = COLOR_CANAL[canal]; }
  const log = $('chat-log'), abajo = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
  log.appendChild(d);
  while (log.children.length > 80) log.firstChild.remove();   // v526: guarda el historial (antes 8); cerrado solo se ven las últimas líneas
  if (log.classList.contains('abierto')) { if (abajo) log.scrollTop = log.scrollHeight; }
  else if (nombre && !chatAbierto()) { chatNoLeidos++; pintarNoLeidos(); }
  setTimeout(() => d.classList.add('viejo'), 12000);   // en el telefono se apaga (CSS) y deja ver el mundo
}

// ── VENTANAS ──
function abrir(id) { document.querySelectorAll('.modal.on').forEach(m => { if (m.id !== 'm-muerte') m.classList.remove('on'); }); $(id).classList.add('on'); vivo.abrir($(id)); const vn = $(id).querySelector('.ventana'); if (vn) vn.scrollTop = 0; for (const k in teclas) teclas[k] = false; tIzq = tDer = false; pedirSincroAtras(); }
function cerrarModales() { document.querySelectorAll('.modal.on').forEach(m => { if (m.id !== 'm-muerte' && m.id !== 'm-inicio' && m.id !== 'm-error' && !(m.id === 'm-clase' && yo && !yo.clase)) m.classList.remove('on'); }); pedirSincroAtras(); }
// Atras del navegador o del movil fuera de Telegram (v327): la ventana abierta deja una entrada en el
// historial y el Atras la cierra en vez de sacar del juego. En Telegram lo lleva su BackButton (arriba).
let histV = false, ignorarPop = 0;
function ventanaAtras() { const m = document.querySelector('.modal.on:not(#m-inicio):not(#m-muerte):not(#m-error)'); return (m && !(m.id === 'm-clase' && yo && !yo.clase) ? m : null) || document.querySelector('#dq-regalo.on, #dq-avtg.on'); }   // la tarjeta de compra/avisos tambien deja entrada: el Atras la cierra
function sincroAtras() {
  if (TG) return;
  const hay = !!ventanaAtras();
  if (hay && !histV && !ignorarPop) { try { history.pushState({ dqv: 1 }, ''); histV = true; } catch (e) {} }
  else if (!hay && histV) {
    // Cerrada con su ✕: se retira la entrada para que el Atras no "gaste" un toque en vacio.
    histV = false;
    if (history.state && history.state.dqv) { ignorarPop++; setTimeout(() => { ignorarPop = 0; }, 800); try { history.back(); } catch (e) { ignorarPop = 0; } }
  }
}
function pedirSincroAtras() { clearTimeout(pedirSincroAtras.t); pedirSincroAtras.t = setTimeout(sincroAtras, 60); }   // con retraso: cerrar una y abrir otra no toca el historial
if (!TG) {
  addEventListener('popstate', () => {
    if (ignorarPop > 0) { ignorarPop--; return; }   // el retroceso lo pidio sincroAtras: no es del jugador
    if (!histV) return;
    histV = false;   // antes de cerrar: si no, se pediria otro history.back (doble retroceso)
    if (document.querySelector('#dq-regalo.on')) { try { regalo2.cerrar(); } catch (e) {} pedirSincroAtras(); return; }
    if (document.querySelector('#dq-avtg.on')) { try { avisoTg2.cerrarAtras(); } catch (e) {} pedirSincroAtras(); return; }
    const m = ventanaAtras();
    if (m && m.id === 'm-sol') aviso('Cierra el pago con ✕ (tus datos no se pierden).');
    else if (m) cerrarModales();
    pedirSincroAtras();   // si queda una ventana (la de pago), vuelve a dejar su entrada
  });
  setInterval(sincroAtras, 400);   // ventanas que se abren o cierran sin pasar por abrir()
}
document.querySelectorAll('[data-cerrar]').forEach(b => b.onclick = cerrarModales);
document.querySelectorAll('.modal').forEach(m => m.addEventListener('click', e => { if (e.target === m && m.id !== 'm-sol') cerrarModales(); }));   // la de pago solo con su ✕

// Estilo de las ventanas: el texto se pinta sin emojis (la moneda pasa a ser
// el icono de oro del pack). Se respetan los iconos de las tarjetas (.ico),
// los campos de texto y lo marcado con data-emoji. Asi no hay que cuidar
// cada texto a mano en las decenas de sitios que pintan con innerHTML.
const EMOJI_RX = /(\p{Extended_Pictographic}|\uFE0F|\u200D)+/gu;
function limpiarEmojis(raiz) {
  if (!raiz) return;
  if (raiz.nodeType === 3) { limpiarTexto(raiz); return; }
  if (raiz.nodeType !== 1 || raiz.closest('.ico, [data-emoji], input, textarea, canvas')) return;
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  const nodos = [];
  for (let n = w.nextNode(); n; n = w.nextNode()) nodos.push(n);
  nodos.forEach(limpiarTexto);
}
function limpiarTexto(n) {
  const t = n.nodeValue;
  if (!t || !/[\u2190-\u2BFF\u{1F000}-\u{1FAFF}]/u.test(t)) return;
  const pa = n.parentElement;
  if (!pa || pa.closest('.ico, [data-emoji], input, textarea')) return;
  if (t.includes('\u{1FA99}')) {
    // La moneda: icono de oro.
    const partes = t.split('\u{1FA99}');
    const frag = document.createDocumentFragment();
    partes.forEach((x, i) => {
      if (i) { const im = document.createElement('img'); im.src = A + 'items/equipo/I_GoldCoin.png'; im.alt = 'oro'; im.className = 'moneda'; frag.appendChild(im); }
      frag.appendChild(document.createTextNode(limpiarRestos(x.replace(EMOJI_RX, ''))));
    });
    pa.replaceChild(frag, n);
    return;
  }
  const limpio = limpiarRestos(t.replace(EMOJI_RX, ''));
  if (limpio !== t) n.nodeValue = /^\s/.test(t) ? limpio : limpio.replace(/^\s+/, '');
}
const obsVentanas = new MutationObserver(ms => { for (const m of ms) m.addedNodes.forEach(limpiarEmojis); });
document.querySelectorAll('.modal').forEach(m => { limpiarEmojis(m); obsVentanas.observe(m, { childList: true, subtree: true }); });

let tabTienda = 'pw';
document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tabTienda = b.dataset.tab; document.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === b)); pintarTienda(); });
function abrirTienda() { viaTienda = 'npc'; abrir('m-tienda'); pintarTienda(); }
// Icono del pack para las tarjetas (gris si esta bloqueado).
const icoPack = (n, gris) => `<img src="${A}items/equipo/${n}.png" alt="" style="width:36px;height:36px;image-rendering:pixelated${gris ? ';filter:grayscale(1);opacity:.45' : ''}">`;
// Skin de oro que aun no alcanzas: barra de cuanto llevas y de donde sale el oro jugando.
function barraGanala(pr) {
  const f = n => (Number(n) || 0).toLocaleString('es', { useGrouping: 'always' });
  const pc = Math.max(0, Math.min(100, Math.round((yo.oro || 0) / Math.max(1, pr) * 100)));
  const dia = yo.diaria && yo.diaria.ok ? 0 : ((premioDiaria(yo.nivel || 1) || {}).oro || 0);
  const mis = (MISIONES[yo.mis && yo.mis.i] || {}).oro || 0;
  const partes = [];
  if (dia) partes.push('caza del día +' + f(dia) + ' oro');
  if (mis) partes.push('misión actual +' + f(mis) + ' oro');
  partes.push('monstruos');
  return `<span style="display:block;margin-top:5px"><span style="display:block;background:#333;height:5px;border-radius:3px;overflow:hidden"><span style="display:block;background:#fbbf24;height:100%;width:${pc}%"></span></span><span style="display:block;font-size:11px;opacity:.85;margin-top:3px;line-height:1.3">Llevas ${pc}% · Gánala jugando: ${partes.join(' · ')}</span></span>`;
}
function tarjeta(ico, nombre, desc, derecha) {
  return `<div class="item"><div class="ico">${ico}</div><div class="txt"><b>${nombre}</b><small>${desc}</small></div><div class="acc">${derecha}</div></div>`;
}
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function pintarTienda() {
  if (!yo) return;
  $('m-tienda').classList.toggle('tab-premium', tabTienda === 'premium');
  $('t-oro').textContent = yo.oro.toLocaleString('es', { useGrouping: 'always' });
  const L = $('tienda-lista');
  if (tabTienda === 'premium') { evCompra('tv'); L.innerHTML = htmlPremium(); conectarPremium(L); return; }
  let h = '';
  const nvF = id => (yo.forja || {})[id] || 0;
  if (tabTienda === 'forja') {
    h += tarjeta('<span style="font-size:26px">⚒</span>', 'Taller del Herrero: tu arma propia', 'Diseña el aspecto de tu arma: nombre, forma, colores y material. El daño no cambia.' + (yo.ap && yo.ap.n ? ' Ahora: «' + esc(yo.ap.n) + '».' : ''), '<button class="btn" id="b-taller">Abrir taller</button>');
    for (const id of yo.armas) {
      const d = ARMAS[id], n = nvF(id);
      const ico = `<img src="${imgArma(d)}" style="${id !== 'katana' ? 'filter:drop-shadow(0 0 4px ' + d.color + ')' : ''}">`;
      const desc = 'Daño ×' + multForja(n).toLocaleString('es', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + (n < FORJA_MAX ? ' → ×' + multForja(n + 1).toLocaleString('es', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ' · máximo');
      const acc = n >= FORJA_MAX ? '<span class="precio" style="color:var(--ok)">✓ +' + FORJA_MAX + '</span>'
        : `<span class="precio">🪙 ${costoForja(n).toLocaleString('es', { useGrouping: 'always' })}</span>${yo.oro < costoForja(n) ? botonFalta(costoForja(n)) : `<button class="btn" data-comprar="forja" data-id="${id}">Mejorar a +${n + 1}</button>`}`;
      h += tarjeta(ico, d.nombre + ' +' + n, desc, acc);
    }
    h += '<p style="margin-top:8px;font-size:12px;color:var(--txt2)">Cada mejora sale siempre bien: +7% de daño por nivel, hasta +' + FORJA_MAX + '. Compra más armas en la pestaña «Armas» para forjarlas también.</p>';
  } else if (tabTienda === 'tinte') {
    for (const [id, tn] of Object.entries(TINTES)) {
      const tiene = (yo.tintes || []).includes(id);
      if ((tn.amb || tn.racha || tn.temp || tn.pase) && !tiene) continue;   // los del ambulante, en su pestaña; el de racha no se vende; los de fiesta, en su tienda
      const muestra = tn.color === 'arcoiris' ? 'background:linear-gradient(90deg,#f43f5e,#facc15,#34d399,#38bdf8,#c084fc)' : 'background:' + tn.color;
      const ico = `<div style="width:40px;height:40px;border-radius:8px;${muestra}"></div>`;
      const acc = tiene ? (yo.tinte === id ? '<span class="precio" style="color:var(--ok)">✓ En uso</span>' : `<button class="btn sec" data-comprar="tinte" data-id="${id}">Usar</button>`)
        : yo.nivel < tn.nv ? `<span class="precio" style="color:var(--warn)">Nv ${tn.nv}</span><span class="precio">🪙 ${tn.precio.toLocaleString('es', { useGrouping: 'always' })}</span>`
        : `<span class="precio">🪙 ${tn.precio.toLocaleString('es', { useGrouping: 'always' })}</span>${yo.oro < tn.precio ? botonFalta(tn.precio) : `<button class="btn" data-comprar="tinte" data-id="${id}">Comprar</button>`}`;
      h += tarjeta(ico, `<span style="color:${tn.color === 'arcoiris' ? '#facc15' : tn.color}">${esc(tn.nombre)}</span>`, 'Color de tu nombre sobre tu duende: lo ven todos. Solo estética.', acc);
    }
    if (yo.tinte) h += `<button class="btn sec" data-comprar="tinte" data-id="" style="width:100%;margin-top:6px">Volver al color de mi clase</button>`;
  } else if (tabTienda === 'mascota') {
    for (const [id, ma] of Object.entries(MASCOTAS)) {
      if (ma.mistica || ma.huevo) continue;   // las místicas nacen de un huevo: tienen su ventana (N)
      const tiene = (yo.mascotas || []).includes(id);
      if ((ma.amb || ma.pase || ma.pesca) && !tiene) continue;   // las del ambulante, en su pestaña; la del pase no se vende
      const ico = `<canvas data-hoja="${ma.hoja}" data-tinte="${ma.tinte || ''}" width="52" height="52"></canvas>`;
      const acc = tiene ? (yo.mascota === id ? '<span class="precio" style="color:var(--ok)">✓ Te acompaña</span>' : `<button class="btn sec" data-comprar="mascota" data-id="${id}">Llevar</button>`)
        : yo.nivel < ma.nv ? `<span class="precio" style="color:var(--warn)">Nv ${ma.nv}</span><span class="precio">🪙 ${ma.precio.toLocaleString('es', { useGrouping: 'always' })}</span>`
        : `<span class="precio">🪙 ${ma.precio.toLocaleString('es', { useGrouping: 'always' })}</span>${yo.oro < ma.precio ? botonFalta(ma.precio) : `<button class="btn" data-comprar="mascota" data-id="${id}">Comprar</button>`}`;
      h += tarjeta(ico, esc(ma.nombre), 'Te sigue a todas partes y la ven todos. Solo estética: no da nada.', acc);
    }
    if (yo.mascota) h += `<button class="btn sec" data-comprar="mascota" data-id="" style="width:100%;margin-top:6px">Guardar a mi mascota</button>`;
  } else if (tabTienda === 'ambulante') {
    // Mercader ambulante: la oferta de esta semana; se compra de viernes a domingo (UTC).
    const activo = ambulanteActivo(), of = ambulanteOferta();
    h += `<p style="font-size:13px;color:var(--txt2);margin-bottom:8px">${activo ? '🧳 <b style="color:var(--ok)">El ambulante está aquí este fin de semana.</b>' : '🧳 El ambulante llega el <b>viernes</b> y se va el domingo (hora de Perú).'} Cada semana trae otra cosa (solo estética). Su oferta de esta semana:</p>`;
    const fila = (k, id, d, ico, extra) => {
      const tiene = ((k === 'tinte' ? yo.tintes : yo.mascotas) || []).includes(id);
      const acc = tiene ? '<span class="precio" style="color:var(--ok)">✓ Ya es tuyo</span>'
        : yo.nivel < d.nv ? `<span class="precio" style="color:var(--warn)">Nv ${d.nv}</span><span class="precio">🪙 ${d.precio.toLocaleString('es', { useGrouping: 'always' })}</span>`
        : `<span class="precio">🪙 ${d.precio.toLocaleString('es', { useGrouping: 'always' })}</span>${activo && yo.oro < d.precio ? botonFalta(d.precio) : `<button class="btn" data-comprar="${k}" data-id="${id}" ${!activo ? 'disabled' : ''}>${activo ? 'Comprar' : 'El viernes'}</button>`}`;
      h += tarjeta(ico, extra, k === 'tinte' ? 'Color de nombre exclusivo del ambulante.' : 'Mascota exclusiva del ambulante.', acc);
    };
    for (const id of of.tintes) { const tn = TINTES[id]; fila('tinte', id, tn, `<div style="width:40px;height:40px;border-radius:8px;background:${tn.color}"></div>`, `<span style="color:${tn.color}">${esc(tn.nombre)}</span>`); }
    for (const id of of.mascotas) { const ma = MASCOTAS[id]; fila('mascota', id, ma, `<canvas data-hoja="${ma.hoja}" data-tinte="${ma.tinte || ''}" width="52" height="52"></canvas>`, esc(ma.nombre)); }
  } else if (tabTienda === 'montura') {
    for (const [id, mo] of Object.entries(MONTURAS)) {
      const tiene = (yo.monturas || []).includes(id);
      const ico = `<canvas data-montura="${id}" width="52" height="52"></canvas>`;
      const acc = tiene ? (yo.montura === id ? '<span class="precio" style="color:var(--ok)">✓ En uso</span>' : `<button class="btn sec" data-comprar="montura" data-id="${id}">Usar</button>`)
        : mo.banda ? `<span class="precio" style="color:var(--txt2)">⚔️ Banda ${(yo.banda || {}).t || 0}/${BANDA_MONTURA}</span>`
        : mo.torre ? `<span class="precio" style="color:var(--txt2)">🗼 Piso ${yo.torreMax || 0}/${TORRE.montura}</span>`
        : yo.nivel < mo.nv ? `<span class="precio" style="color:var(--warn)">Nv ${mo.nv}</span><span class="precio">🪙 ${mo.precio.toLocaleString('es', { useGrouping: 'always' })}</span>`
        : `<span class="precio">🪙 ${mo.precio.toLocaleString('es', { useGrouping: 'always' })}</span>${yo.oro < mo.precio ? botonFalta(mo.precio) : `<button class="btn" data-comprar="montura" data-id="${id}">Comprar</button>`}`;
      h += tarjeta(ico, esc(mo.nombre), `+${Math.round((mo.vel - 1) * 100)}% de velocidad · ` + (mo.banda ? `no se vende: vence al Titán de la banda en ${BANDA_MONTURA} semanas distintas` : mo.torre ? `no se vende: supera el piso ${TORRE.montura} de la Torre del Duende` : `desde Nv ${mo.nv}`), acc);
    }
    h += '<p style="margin-top:8px;font-size:12px;color:var(--txt2)">Monta con la tecla Y o el botón de montura (1,5 s, fuera de combate). No se puede montar en mazmorras ni en el Coliseo.</p>';
  } else if (tabTienda === 'pw') {
    PODERES.forEach(p => {
      h += tarjeta(`<img src="${A}items/${p.icono}.png">`, p.nombre + ` <span style="color:var(--txt2)">(tienes ${yo.pw[p.id] || 0})</span>`, p.desc,
        `<span class="precio">🪙 ${p.precio}</span>${yo.oro < p.precio ? botonFalta(p.precio) : `<button class="btn" data-comprar="pw" data-id="${p.id}" data-n="1">Comprar</button>`}<button class="btn sec" data-comprar="pw" data-id="${p.id}" data-n="5" ${yo.oro < p.precio * 5 ? 'disabled' : ''}>×5</button>`);
    });
  } else {
    const tabla = tabTienda === 'arma' ? ARMAS : SKINS;
    const tiene = tabTienda === 'arma' ? yo.armas : yo.skins;
    const puesto = tabTienda === 'arma' ? yo.arma : yo.skin;
    for (const id of tabTienda === 'arma' ? Object.keys(tabla).sort((a, b) => (tabla[b].clase === yo.clase) - (tabla[a].clase === yo.clase)) : Object.keys(tabla)) {   // las de tu clase, primero
      const d = tabla[id];
      if (tabTienda === 'skin' && !skinVisible(id, tiene)) continue;
      if (tabTienda === 'arma' && !armaSeVe(id)) continue;
      const ico = tabTienda === 'arma' ? `<img src="${imgArma(d)}" style="${d.color && id !== 'katana' ? 'filter:drop-shadow(0 0 4px ' + d.color + ')' : ''}">` : `<img src="${retratoSkin(id)}" style="${d.premium ? 'filter:drop-shadow(0 0 5px ' + d.color + ')' : ''}">`;
      let acc;
      if (tiene.includes(id)) acc = puesto === id ? '<span class="precio" style="color:var(--ok)">✓ Equipado</span>' : tabTienda === 'arma' && !armaPara(id, yo.clase) ? '<span class="precio" style="color:var(--txt3)">Otra clase</span>' : `<button class="btn sec" data-equipar="${tabTienda}" data-id="${id}">Equipar</button>`;
      else if (typeof d.precio !== 'number') {
        // Exclusiva: solo con dinero (no se vende por oro).
        acc = `<span class="precio" style="color:${d.color}">Exclusiva · $${d.usd}</span>`;
        const pY = !(TG && !forzarInvitado) && pagoLocalActivo() && (PAQUETES.find(p => p.id === 'skin_' + id) || {}).pen;
        if (pY && yo.p2e && yo.p2e.cuenta) acc += `<button class="btn" data-premium="skin_${id}" data-metodo="yape">Yape / Plin ${textoSoles(pY)}</button>`;
        if (yo.p2e && yo.p2e.cuenta) acc += (TG && !forzarInvitado)
          ? `<button class="btn" data-premium="skin_${id}" data-metodo="stars">${estrellasDe(d.usd)} Stars</button>`
          : modoAnuncio() ? `<button class="btn" data-premium="skin_${id}" data-metodo="stars">⭐ ${estrellasDe(d.usd)} Stars</button>` : `<button class="btn" data-premium="skin_${id}" data-metodo="sol">SOL</button><button class="btn sec" data-premium="skin_${id}" data-metodo="stars">⭐ Stars</button><button class="btn sec" data-premium="skin_${id}" data-metodo="duende">$DUENDE −10%</button>`;
        else acc += '<button class="btn sec" data-cuenta="1">Iniciar sesión</button>';
      }
      else {
        const pr = precioOro(tabTienda, id);
        acc = `<span class="precio">🪙 ${pr !== d.precio ? '<s style="opacity:.55">' + d.precio.toLocaleString('es', { useGrouping: 'always' }) + '</s> 🎃 ' : ''}${pr.toLocaleString('es', { useGrouping: 'always' })}</span>${d.nv && yo.nivel < d.nv ? `<span class="precio" style="color:var(--warn)">Desde Nv ${d.nv}</span>` : yo.oro < pr ? botonFalta(pr) : `<button class="btn" data-comprar="${tabTienda}" data-id="${id}">Comprar</button>`}`;
        // Skins: tambien con dinero; confirmado el pago exacto, la entrega el dueño (manual).
        if (tabTienda === 'skin' && d.usd && yo.p2e && yo.p2e.cuenta) acc += (TG && !forzarInvitado)
          ? `<button class="btn sec" data-premium="skin_${id}" data-metodo="stars">${estrellasDe(d.usd)} Stars</button>`
          : modoAnuncio() ? `<button class="btn sec" data-premium="skin_${id}" data-metodo="stars">⭐ ${estrellasDe(d.usd)} Stars</button>` : `<button class="btn sec" data-premium="skin_${id}" data-metodo="sol">~$${d.usd} en SOL</button><button class="btn sec" data-premium="skin_${id}" data-metodo="duende">$DUENDE −10%</button>`;
      }
      if (tabTienda === 'skin' && !tiene.includes(id)) acc += `<button class="btn sec" data-probar="${id}">Probar</button>`;
      const ganala = tabTienda === 'skin' && !tiene.includes(id) && typeof d.precio === 'number' && (yo.oro || 0) < precioOro(tabTienda, id) ? barraGanala(precioOro(tabTienda, id)) : '';
      h += tarjeta(ico, d.premium ? `<span style="color:${d.color}">${esc(d.nombre)}</span>` : d.nombre, (tabTienda === 'arma' ? fichaArma(d) : d.desc) + (tabTienda === 'skin' && puesto !== id ? difSkin(id) : '') + ganala, acc);
    }
    if (tabTienda === 'skin') h += '<p style="margin-top:8px;font-size:12px;color:#fde68a"><b>Una skin, dos juegos:</b> la que compres la llevas también en ORIGINS (3D), con los mismos poderes. En PvP (duelos y Abismo) sus ventajas de combate no cuentan: ahí todos pelean igual.</p><p style="margin-top:6px;font-size:12px;color:var(--txt2)">Cada skin da sus poderes mientras la llevas. Se compran con oro o, con tu cuenta, con dinero: ' + ((TG && !forzarInvitado) || modoAnuncio() ? 'Telegram Stars' : 'SOL o $DUENDE (10% de descuento) a la wallet de El Duende') + '; El Duende revisa el pago y la activa en tu personaje. Las cuatro exclusivas (Esmeralda, Sombrío, Solar y Cósmico) solo se consiguen así; sus ventajas suben con el precio sin superar a las de oro de final de juego' + (modoAnuncio() ? '' : ', y ninguna cambia lo que se gana en mTON') + '.</p><p style="margin-top:6px;font-size:11px;color:var(--txt2)">🆘 ¿Dudas con una compra? <a href="https://wa.me/51900877863" target="_blank" rel="noopener" style="color:inherit;font-weight:700">Habla con el creador del juego</a>: WhatsApp +51 900 877 863.</p>';
  }
  L.innerHTML = h;
  // Retratos de las monturas (primer cuadro de su hoja).
  L.querySelectorAll('canvas[data-montura], canvas[data-hoja]').forEach(c => {
    const hoja = c.dataset.hoja || MONTURAS[c.dataset.montura].hoja;
    pedir('sh_' + hoja);   // hoja diferida: se pide ya (sale en la proxima vez que se abra)
    const hm = HOJAS[hoja], img = c.dataset.tinte ? tenido('sh_' + hoja, c.dataset.tinte) : IMG['sh_' + hoja];
    if (!img || !(img.naturalWidth || img.width)) return;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    const e = Math.min(48 / hm.fw, 48 / hm.fh);
    x.save(); x.translate(26, 50); if (hm.izq) x.scale(-1, 1);
    x.drawImage(img, hm.mov[1] * hm.fw, hm.mov[0] * hm.fh, hm.fw, hm.fh, -hm.fw * e / 2, -hm.fh * e, hm.fw * e, hm.fh * e);
    x.restore();
  });
  { const bt = L.querySelector('#b-taller'); if (bt) bt.onclick = () => { sfx('boton', .3); TA().abrir(); }; }   // v486
  L.querySelectorAll('[data-comprar]').forEach(b => b.onclick = () => {
    if (Date.now() - (window.__ultCompra || 0) < 600) return;   // doble toque = una compra
    window.__ultCompra = Date.now();
    sfx('boton', .3); mandar({ t: 'comprar', k: b.dataset.comprar, id: b.dataset.id, n: +b.dataset.n || 1 });
  });
  conectarPremium(L);   // skins: el boton de pagar con dinero
  L.querySelectorAll('[data-probar]').forEach(b => b.onclick = () => {
    probando = { skin: b.dataset.probar, hasta: performance.now() + 10000 };
    cerrarModales(); sfx('boton', .3);
    aviso('👀 Probando ' + SKINS[b.dataset.probar].nombre + ' durante 10 s (solo lo ves tú).', 'ok');
  });
  L.querySelectorAll('[data-equipar]').forEach(b => b.onclick = () => { sfx('boton', .3); mandar({ t: 'equipar', k: b.dataset.equipar, id: b.dataset.id }); });
  L.querySelectorAll('[data-cuenta]').forEach(b => b.onclick = () => abrirCuenta());
}

// Arsenal de clase (data.js ARMAS): icono, ficha corta y si se enseña (las de tu clase, las de siempre y las que ya tienes).
const imgArma = d => d.img || `${A}armas/${d.icono}_item.png`;
const fichaArma = d => d.st ? `<span style="color:${RZ_ARMA[d.rz].color};font-weight:700">${RZ_ARMA[d.rz].nombre}</span> · ${esc(d.tipo)} · ${textoArma(d)}<br>${esc(d.desc)}${d.clase !== (yo && yo.clase) ? '<br><span style="color:var(--err)">Solo ' + esc(CLASES[d.clase].nombre) + '</span>' : ''}` : esc(d.desc);
const armaSeVe = id => armaPara(id, yo && yo.clase) || ((yo && yo.armas) || []).includes(id);
let tabInv = 'skin';
document.querySelectorAll('[data-itab]').forEach(b => b.onclick = () => { const cambia = tabInv !== b.dataset.itab; tabInv = b.dataset.itab; document.querySelectorAll('[data-itab]').forEach(x => x.classList.toggle('on', x === b)); if (cambia && $('m-inv').classList.contains('on')) vivo.abrir($('m-inv')); pintarInventario(); });
function abrirInventario() { if (!yo) return; abrir('m-inv'); pintarInventario(); }
$('h-chicha').onclick = () => { if (!yo) return; const b = document.querySelector('[data-itab="chicha"]'); if (b) b.onclick(); abrirInventario(); };
function pintarInventario() {
  if (!yo) return;
  if (tabInv === 'equipo' || tabInv === 'logros' || tabInv === 'bestiario' || tabInv === 'chicha') $('inv-stats').innerHTML = '';
  else $('inv-stats').innerHTML =
    `<div class="fila"><span>Nivel</span><span>${yo.nivel}</span></div>` +
    `<div class="fila"><span>Vida</span><span>${yo.maxHp}</span></div>` +
    `<div class="fila"><span>Ataque</span><span>${yo.atk}</span></div>` +
    `<div class="fila"><span>Defensa</span><span>${yo.def}</span></div>` +
    `<div class="fila"><span>Crítico</span><span>${Math.round((yo.crit || .12) * 100)}%</span></div>` +
    `<div class="fila"><span>Arma</span><span>${esc(ARMAS[yo.arma].nombre)} +${(yo.forja || {})[yo.arma] || 0}</span></div>` +
    `<div class="fila"><span>Monstruos / jefes</span><span>${yo.kills} / ${yo.jefes}</span></div>`;
  if (tabInv === 'equipo') return pintarEquipo();
  if (tabInv === 'logros') return pintarLogros();
  if (tabInv === 'bestiario') return pintarBestiario();
  if (tabInv === 'chicha') return pintarChicha();
  const tabla = tabInv === 'arma' ? ARMAS : SKINS;
  const tiene = tabInv === 'arma' ? yo.armas : yo.skins;
  const puesto = tabInv === 'arma' ? yo.arma : yo.skin;
  let h = '';
  for (const id in tabla) {
    const d = tabla[id];
    if (tabInv === 'arma' && !armaSeVe(id)) continue;
    const ico = tabInv === 'arma' ? `<img src="${imgArma(d)}">` : `<img src="${A}skins/${d.img}.png">`;
    const acc = !tiene.includes(id) ? '<span class="precio" style="color:var(--txt3)">🔒 Mercader</span>'
      : puesto === id ? '<span class="precio" style="color:var(--ok)">✓ Equipado</span>'
      : tabInv === 'arma' && !armaPara(id, yo.clase) ? '<span class="precio" style="color:var(--txt3)">Otra clase</span>'
      : `<button class="btn sec" data-equipar="${tabInv}" data-id="${id}">Equipar</button>`;
    const mas = tabInv === 'arma' && tiene.includes(id) ? ' +' + ((yo.forja || {})[id] || 0) : '';
    h += tarjeta(ico, d.nombre + mas, tabInv === 'arma' ? fichaArma(d) : d.desc, acc);
  }
  $('inv-lista').innerHTML = h;
  $('inv-lista').querySelectorAll('[data-equipar]').forEach(b => b.onclick = () => { vivo.vibrar('equipar'); mandar({ t: 'equipar', k: b.dataset.equipar, id: b.dataset.id }); });
}

function abrirRanking() { abrir('m-rank'); $('rank-lista').innerHTML = '<p class="centro">Cargando…</p>'; mandar({ t: 'ranking' }); }
// Dos rankings: el de la semana (experiencia ganada; premia al top 3 cada
// lunes, asi un jugador nuevo tambien puede ganar) y el de siempre (nivel).
// Tu fila del ranking semanal: puesto, a quien pasas y tu liga (premio por tramos).
function textoMioSem(m) {
  const f = n => (n || 0).toLocaleString('es', { useGrouping: 'always' });
  if (!m.pos) return `Tú: aún sin XP esta semana · caza y entra al ranking (con ${f(m.min)} XP ya tienes premio de liga)`;
  let t = `Tú: #${f(m.pos)} de ${f(m.total)}` + (m.arriba ? ` · te faltan ${f(m.arriba.xp - m.xp + 1)} XP para pasar a ${m.arriba.n}` : ' · ¡Vas primero!');
  if (m.liga >= 0) t += ` · Liga ${['Oro', 'Plata', 'Bronce'][m.liga]} 🏅`;
  else if (m.pos > 3 && m.xp < m.min) t += ` · ${f(m.min - m.xp)} XP más para entrar a una liga con premio`;
  return t;
}
function pintarRanking(r, sem, finSem, des, dsem, af, duel, elo, torre, tmax, herm, m) {
  m = m || {};
  const med = ['#1', '#2', '#3'];
  let h = '<p style="font-size:12px;color:var(--txt);font-weight:600;margin-bottom:4px">Esta semana (experiencia ganada)</p>';
  if (finSem) { const ms = finSem - Date.now(); const d = Math.floor(ms / 86400000), hh = Math.floor(ms / 3600000) % 24; h += `<p style="font-size:12px;color:var(--txt2);margin-bottom:6px">Termina en ${d} d ${hh} h. Premios: 1.º, 400 × tu nivel en oro, objeto épico y título · 2.º, ×200 · 3.º, ×100.</p>`; }
  h += (sem && sem.length) ? sem.map((x, i) => `<div class="fila ${x.yo ? 'yo' : ''}"><span>${med[i] || '#' + (i + 1)} ${esc(x.n)}</span><span>${x.xp.toLocaleString('es', { useGrouping: 'always' })} XP · Nv ${x.lv}</span></div>`).join('') : '<p class="centro">Nadie ha cazado aún esta semana.</p>';
  if (m.mio) h += `<div class="fila yo" style="display:block;margin-top:4px;line-height:1.35;border:1px solid rgba(250,204,21,.55);border-radius:6px;padding:6px 8px">${esc(textoMioSem(m.mio))}</div><p style="font-size:11px;color:var(--txt2);margin-top:3px">Desde ${(m.mio.min || 2000).toLocaleString('es', { useGrouping: 'always' })} XP todos cobran su liga al entrar el lunes: Oro (top 10 %), Plata (30 %) o Bronce.</p>`;
  h += '<p style="font-size:12px;color:var(--txt);font-weight:600;margin:12px 0 4px">Los más fuertes (nivel)</p><p style="font-size:11px;color:var(--txt2);margin-bottom:4px">' + NOTA_RANK_UNICO + '</p>';
  // Todos los personajes (invitados incluidos) por paginas de 50, con buscador y tu puesto: lo llena pintarRankNv.
  rkNv.top = r || []; rkNv.rtot = m.rtot | 0; rkNv.rpos = m.rpos | 0;
  h += `<div class="rk-busca"><input id="rk-q" type="search" maxlength="16" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="Buscar por nombre" aria-label="Buscar un duende por nombre" value="${esc(rkNv.q)}"><button class="bt" id="rk-x" title="Borrar la búsqueda" aria-label="Borrar la búsqueda">✕</button></div><p id="rk-cuenta" style="font-size:11px;color:var(--txt2);margin:2px 0 4px"></p><div id="rk-l"></div><button class="btn sec" id="rk-mas" style="display:none;width:100%;margin-top:6px;min-height:44px">Ver más</button><div class="fila yo" id="rk-mio" style="display:none;margin-top:4px;line-height:1.35;border:1px solid rgba(250,204,21,.55);border-radius:6px;padding:6px 8px"></div>`;
  // Desafios de la semana (con sus afijos) y de siempre: el mejor +k de cada uno.
  h += '<p style="font-size:12px;color:var(--txt);font-weight:600;margin:12px 0 4px">⚡ Desafíos de esta semana</p>';
  if (af && af.length) h += `<p style="font-size:12px;color:var(--txt2);margin-bottom:6px">Afijos: ${af.map(a => AFIJOS[a] ? AFIJOS[a].emoji + ' ' + AFIJOS[a].nombre : '').join(' · ')}. Premios desde el +${DES_SEM_MIN}: 1.º ${premioDesSem(0).toLocaleString('es', { useGrouping: 'always' })} oro y título · 2.º ${premioDesSem(1).toLocaleString('es', { useGrouping: 'always' })} · 3.º ${premioDesSem(2).toLocaleString('es', { useGrouping: 'always' })}.</p>`;
  h += (dsem && dsem.length) ? dsem.map((x, i) => `<div class="fila ${x.yo ? 'yo' : ''}"><span>${med[i] || '#' + (i + 1)} ${esc(x.n)}</span><span>⚡ +${x.k}</span></div>`).join('') : '<p class="centro" style="font-size:12px">Nadie ha vencido un Desafío esta semana.</p>';
  h += '<p style="font-size:12px;color:var(--txt);font-weight:600;margin:12px 0 4px">⚡ Desafíos de mazmorra (mejor +k de siempre)</p>';
  h += (des && des.length) ? des.map((x, i) => `<div class="fila ${x.yo ? 'yo' : ''}"><span>${med[i] || '#' + (i + 1)} ${esc(x.n)}</span><span>⚡ +${x.k}</span></div>`).join('') : '<p class="centro" style="font-size:12px">Nadie ha vencido aún un Desafío. Se abren a nivel 60 en el portal de mazmorras.</p>';
  // Torre del Duende: mejor piso de la semana.
  h += '<p style="font-size:12px;color:var(--txt);font-weight:600;margin:12px 0 4px">Torre del Duende (esta semana)' + (tmax ? ' · tu marca: piso ' + tmax : '') + (m.tpos ? ' · tú: #' + m.tpos + ' de ' + m.ttot : '') + '</p>';
  h += `<p style="font-size:12px;color:var(--txt2);margin-bottom:4px">Premios el lunes (desde el piso ${TORRE.semMin}): 1.º ${premioTorreSem(0).toLocaleString('es', { useGrouping: 'always' })} oro y título Rey de la Torre · 2.º ${premioTorreSem(1).toLocaleString('es', { useGrouping: 'always' })} · 3.º ${premioTorreSem(2).toLocaleString('es', { useGrouping: 'always' })}.</p>`;
  h += (torre && torre.length) ? torre.map((x, i) => `<div class="fila ${x.yo ? 'yo' : ''}"><span>${med[i] || '#' + (i + 1)} ${esc(x.n)}</span><span>piso ${x.p}</span></div>`).join('') : '<p class="centro" style="font-size:12px">Nadie ha subido aún esta semana. Entra por el portal de mazmorras del pueblo (Nv 10+).</p>';
  // Hermandades: puntos de la gesta de esta semana.
  h += '<p style="font-size:12px;color:var(--txt);font-weight:600;margin:12px 0 4px">Hermandades (gesta de esta semana)</p>';
  h += (herm && herm.length) ? herm.map((x, i) => `<div class="fila ${x.yo ? 'yo' : ''}"><span>${med[i] || '#' + (i + 1)} ${esc(x.n)}</span><span>${x.p.toLocaleString('es', { useGrouping: 'always' })} pts · ${x.m} miembro${x.m === 1 ? '' : 's'}</span></div>`).join('') : '<p class="centro" style="font-size:12px">Ninguna hermandad ha sumado aún esta semana. Fúndala desde Social (Nv 10).</p>';
  // Duelos (Elo): se cuenta con cuenta y desde Nv 10; 3 al dia por pareja.
  h += '<p style="font-size:12px;color:var(--txt);font-weight:600;margin:12px 0 4px">Duelistas (Elo)' + (elo ? ' · tu Elo: ' + elo : '') + '</p>';
  h += (duel && duel.length) ? duel.map((x, i) => `<div class="fila ${x.yo ? 'yo' : ''}"><span>${med[i] || '#' + (i + 1)} ${esc(x.n)}</span><span>${x.e} · ${x.g} victorias</span></div>`).join('') : '<p class="centro" style="font-size:12px">Nadie ha ganado aún un duelo que cuente. Reta a alguien desde su marco (⚔️): con cuenta y desde Nv 10.</p>';
  $('rank-lista').innerHTML = h;
  prepararRankNv();
}
// Ranking unico de CLASSIC y ORIGINS: donde juega cada duende y si esta en linea ahora.
const MODO_TXT = ['', '2D', '3D', '2D y 3D'];
const marcaModo = x => (x.on ? ` <span title="En línea ahora en ${x.on === 2 ? 'ORIGINS 3D' : 'CLASSIC 2D'}" style="color:#4ade80;font-size:11px;white-space:nowrap">● ${x.on === 2 ? '3D' : '2D'}</span>` : '')
  + (x.m && !(x.on && x.m === x.on) ? ` <small title="Juega en ${MODO_TXT[x.m]}" style="color:#94a3b8;font-size:10px;border:1px solid rgba(148,163,184,.4);border-radius:4px;padding:0 3px;white-space:nowrap">${MODO_TXT[x.m]}</small>` : '');
const NOTA_RANK_UNICO = 'Un solo ranking para CLASSIC (2D) y ORIGINS (3D): es el mismo duende y suma en los dos.';
// Ranking de niveles completo: el servidor manda cada pagina con { t:'rankNv' } (50 filas, busqueda y tu puesto).
// Mientras no llega la primera (o con un servidor viejo) se ve el top 20 del mensaje «ranking».
const rkNv = { q: '', filas: [], tot: 0, n: 0, mas: false, mio: null, esp: false, listo: false, tm: 0, td: 0, top: [], rtot: 0, rpos: 0 };
const rkClave = t => { const k = String(t || '').slice(0, 16).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[\s_]+/g, ''); return k.length >= 2 ? k : ''; };
function pedirRankNv(d) {
  rkNv.esp = true;
  const o = { t: 'rankNv', d: d | 0 };
  if (rkClave(rkNv.q)) o.q = rkNv.q;
  mandar(o);
  clearTimeout(rkNv.tm);
  // El servidor atiende un pedido cada 200 ms: si este se perdio, se repite una vez.
  rkNv.tm = setTimeout(() => { if (rkNv.esp && $('m-rank').classList.contains('on')) mandar(o); rkNv.esp = false; pintarRankNv(); }, 1500);
}
function recibirRankNv(m) {
  if (!m || !Array.isArray(m.r) || (m.q || '') !== rkClave(rkNv.q)) return;
  if (!m.d) rkNv.filas = m.r.slice();
  else if (m.d === rkNv.filas.length) rkNv.filas = rkNv.filas.concat(m.r);
  else return;
  rkNv.tot = m.tot | 0; rkNv.n = m.n | 0; rkNv.mas = !!m.mas; rkNv.mio = m.mio || null;
  rkNv.esp = false; rkNv.listo = true; clearTimeout(rkNv.tm);
  pintarRankNv();
}
function pintarRankNv() {
  const l = $('rk-l');
  if (!l) return;
  const f = n => (n || 0).toLocaleString('es', { useGrouping: 'always' });
  const busca = !!rkClave(rkNv.q);
  const L = rkNv.listo ? rkNv.filas : rkNv.top.map((x, i) => ({ ...x, p: i + 1 }));
  l.innerHTML = L.length ? L.map(x => `<div class="fila ${x.yo ? 'yo' : ''}"><span>#${x.p} ${esc(x.n)}${x.inv ? ' <small class="rk-inv" data-emoji title="Juega como invitado">👤 Invitado</small>' : ''}${marcaModo(x)}</span><span>Nv ${x.lv} · ${x.k} caz.</span></div>`).join('') : `<p class="centro">${busca && rkNv.listo ? 'Nadie se llama así. Prueba con otra parte del nombre.' : 'Todavía no hay nadie.'}</p>`;
  const tot = rkNv.listo ? rkNv.tot : rkNv.rtot;
  $('rk-cuenta').textContent = !tot ? '' : busca && rkNv.listo ? `${f(rkNv.n)} ${rkNv.n === 1 ? 'resultado' : 'resultados'} entre ${f(tot)} duendes` : `${f(tot)} duendes en total · mostrando ${f(L.length)}`;
  const b = $('rk-mas');
  b.style.display = rkNv.listo && rkNv.mas ? '' : 'none';
  b.disabled = rkNv.esp; b.textContent = rkNv.esp ? 'Cargando…' : 'Ver más';
  const mio = rkNv.listo ? rkNv.mio : rkNv.rpos ? { p: rkNv.rpos, lv: yo && yo.nivel } : null;
  const mi = $('rk-mio');
  mi.style.display = mio ? 'block' : 'none';
  if (mio) mi.textContent = mio.p ? `Tu puesto: #${f(mio.p)} de ${f(tot)}${mio.lv ? ' · Nv ' + mio.lv : ''}${mio.inv ? ' · juegas como invitado' : ''}` : 'Tu puesto: aún no apareces. Sube un nivel y entras.';
}
function prepararRankNv() {
  const q = $('rk-q'), x = $('rk-x');
  if (!q) return;
  const buscar = ya => {
    x.style.visibility = q.value ? 'visible' : 'hidden';
    clearTimeout(rkNv.td);
    rkNv.td = setTimeout(() => { if (rkClave(q.value) === rkClave(rkNv.q) && rkNv.listo) { rkNv.q = q.value; return; } rkNv.q = q.value; pedirRankNv(0); }, ya ? 0 : 450);
  };
  x.style.visibility = q.value ? 'visible' : 'hidden';
  q.oninput = () => buscar(false);
  q.onkeydown = e => { if (e.key !== 'Escape') e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); buscar(true); q.blur(); } };
  x.onclick = () => { q.value = ''; buscar(true); };
  $('rk-mas').onclick = () => { if (!rkNv.esp) { pedirRankNv(rkNv.filas.length); pintarRankNv(); } };
  pintarRankNv();
  // Cada vez que se abre el ranking se pide la primera pagina (con la busqueda que hubiera).
  pedirRankNv(0);
}

// Resumen de la muerte: quien te mato, los ultimos golpes y un consejo.
// Morir sin entender por que es de lo que mas hace abandonar.
function resumenMuerte(m) {
  const g = m.golpes || [];
  const ult = g[g.length - 1];
  let h = '';
  if (ult) h += `<p>Te venció: <b style="color:var(--err)">${esc(ult.n)}${ult.nv ? ' (Nv ' + ult.nv + ')' : ''}</b></p>`;
  if (g.length) h += '<p style="font-size:12px;color:var(--txt2)">Últimos golpes: ' + g.map(x => esc(x.n) + ' −' + x.d).join(' · ') + '</p>';
  if (m.vi && m.vn) h += `<p style="font-size:12px;color:var(--txt2)">El ${esc(m.vn)} aún tenía un ${m.vi | 0} % de vida.</p>`;
  // Primera caida o tres seguidas: el servidor revive sin perder XP y con la Bendicion del Duende.
  if (m.primera) h += '<p style="margin-top:6px;color:var(--ok)">✨ Todos caen la primera vez: revives con la Bendición del Duende (−25 % de daño, 3 min).</p>';
  else if (m.espiral) h += '<p style="margin-top:6px;color:var(--ok)">✨ Tres caídas seguidas: esta vez no pierdes XP y revives con la Bendición del Duende (−25 % de daño, 3 min).</p>';
  let consejo = '';
  if (ult && ult.nv && yo && ult.nv >= yo.nivel + 3) consejo = 'Ese enemigo te supera en nivel: sube un par de niveles en una zona de tu nivel' + (TACTIL ? ' (botón Mapa).' : ' (mapa: tecla M).');
  else if (m.pw > 0) consejo = 'Tenías ' + m.pw + ' pociones: úsalas (' + (TACTIL ? 'el primer consumible de la barra' : 'tecla Q') + ') cuando tu vida baje de la mitad.';
  else if (!m.pw) consejo = 'Sin pociones: cómpralas en el Mercader o fabrícalas en la Artesana.';
  if (m.inst) consejo = 'En las mazmorras, sal de las zonas marcadas en el suelo e interrumpe los hechizos con barra naranja. Revives junto a la última barrera abierta.';
  if (consejo) h += `<p style="margin-top:8px;color:var(--txt)">💡 ${esc(consejo)}</p>`;
  $('muerte-info').innerHTML = h;
  // Hasta Nv 10 se revive en la entrada de la misma zona (y sin perder XP).
  const novato = yo && yo.nivel < 10 && MAPAS[mapaId] && MAPAS[mapaId].zona && mapaId !== 'coliseo';
  $('b-revivir').textContent = m.inst ? '↺ Revivir junto a la última barrera' : novato ? '↺ Revivir aquí (entrada de la zona)' : '↺ Revivir en el pueblo';
  if (novato && !m.inst) h += '<p style="margin-top:6px;font-size:12px;color:var(--ok)">Hasta nivel 10 morir no te quita experiencia.</p>';
  ponCss($('muerte-xp'), 'display', (novato && !m.inst) || (m.espiral && !(m.rep > 0)) ? 'none' : 'block');
  // En el nivel maximo no se pierde XP: se paga la reparacion (m.rep, del servidor).
  $('muerte-xp').textContent = m.rep > 0 ? `En el nivel máximo no pierdes experiencia: reparar tu equipo cuesta ${m.rep} oro.` : 'Pierdes un 5% de la experiencia de tu nivel.';
  $('muerte-info').innerHTML = h;
}
function morir() {
  P.muerto = true;
  sfx('explosion', .4);
  setTimeout(() => $('m-muerte').classList.add('on'), 900);
}
$('b-revivir').onclick = () => { if (!ws || ws.readyState !== 1) return aviso('Sin conexión: reconectando… vuelve a intentarlo en un momento.'); $('m-muerte').classList.remove('on'); mandar({ t: 'revivir' }); };

// op.dup: 'Jugar aquí' + 'Cerrar'; op.tg: sesion de Telegram caducada (reconectar no sirve, se cierra).
function mostrarError(txt, op) {
  $('error-txt').textContent = txt;
  const b = $('b-reconectar');
  b.textContent = op && op.dup ? 'Jugar aquí' : op && op.tg ? 'Cerrar el juego' : 'Reconectar';
  b.onclick = op && op.tg ? cerrarJuego : reconectarYa;
  let bc = document.getElementById('b-cerrar-err');
  if (!bc && b.parentNode) { bc = document.createElement('button'); bc.id = 'b-cerrar-err'; bc.className = 'btn'; bc.textContent = 'Cerrar'; bc.style.cssText = 'margin-top:8px;width:100%;min-height:46px;opacity:.85'; bc.onclick = cerrarJuego; b.after(bc); }
  if (bc) { const arc = !!(op && op.lleno && !modoAnuncio()); bc.textContent = arc ? 'Jugar el arcade mientras' : 'Cerrar'; bc.onclick = arc ? () => { location.href = '/game.html'; } : cerrarJuego; }
  if (bc) bc.style.display = op && (op.dup || op.lleno) ? '' : 'none';
  $('m-error').classList.add('on');
  $('carga').style.display = 'none';
}
function cerrarJuego() { if (TG) { try { TG.close(); } catch (e) {} } else location.href = '/inicio/'; }
function reconectarYa() { fatal = false; dormido = false; reintentos = 0; llenoHasta = 0; $('m-error').classList.remove('on'); conectar(); }
// Servidor lleno (lleno: 'lleno'), muchas conexiones desde la misma red ('ip') o
// sin plaza para invitados ('inv', fatal): texto claro con cuenta atras y el arcade.
let llenoN = 0, llenoHasta = 0;
function avisoLleno(m) {
  const base = m.lleno === 'inv' ? (m.m || 'El servidor está lleno de invitados. Entra con tu correo o Telegram.')
    : m.lleno === 'ip' ? 'Muchos jugadores conectados desde tu red (wifi o datos compartidos).'
    : 'Servidor lleno (' + (m.on || m.max || 300) + '/' + (m.max || 300) + ').';
  if (m.fatal || m.lleno === 'inv') { fatal = true; llenoHasta = 0; mostrarError(base, { lleno: true }); return; }
  // Backoff: 1x, 1,5x, 2x... del plazo del servidor (tope 90 s), mas azar propio.
  llenoN++; reintentos = 0;
  retrasoRec = Math.min(90000, Math.max(5000, +m.reintentar || 30000) * (1 + 0.5 * Math.min(4, llenoN - 1)));
  llenoHasta = Date.now() + retrasoRec;
  const pintar = () => {
    if (!llenoHasta || !$('m-error').classList.contains('on')) return;
    const s = Math.max(0, Math.ceil((llenoHasta - Date.now()) / 1000));
    $('error-txt').textContent = base + (s > 0 ? ' Reintento en ' + s + ' s.' : ' Reintentando…');
    if (s > 0) setTimeout(pintar, 1000);
  };
  mostrarError(base, { lleno: true });
  $('b-reconectar').textContent = 'Reintentar ahora';
  pintar();
}
$('b-reconectar').onclick = reconectarYa;
// Una sola pestaña jugando: la que entra avisa a las demas del mismo navegador y estas se pausan
// (sin esto, dos pestañas se echaban una a otra sin fin al reconectar).
let canalJuego = null;
try { canalJuego = new BroadcastChannel('dq_juego'); } catch (e) {}
if (canalJuego) canalJuego.onmessage = ev => {
  const d = ev.data || {};
  if (d.t !== 'aqui' || !yo || fatal || d.n !== yo.nombre) return;
  fatal = true; dormido = false;
  const viejo = ws; ws = null; conectado = false;
  try { if (viejo) viejo.close(4000, 'otra'); } catch (e) {}
  mostrarError('Tu duende se abrió en otra pestaña. Juega allí o pulsa «Jugar aquí».', { dup: true });
};
// Desconectado por inactividad: cualquier toque o tecla vuelve a conectar
// (antes habia que encontrar y pulsar RECONECTAR).
let dormido = false;
const despertar = () => { if (dormido && $('m-error').classList.contains('on')) $('b-reconectar').onclick(); };
addEventListener('pointerdown', despertar, true);
addEventListener('keydown', despertar, true);
// Vuelve la red o la pestaña con el aviso de «Sin conexión» abierto: reintento inmediato.
const reintentarYa = () => { if (!fatal && !pausado && !(ws && ws.readyState <= 1) && $('m-error').classList.contains('on')) $('b-reconectar').onclick(); };
addEventListener('online', reintentarYa);

// ── CUENTA (Supabase Auth: correo y contraseña) ──
// La sesion la guarda supabase-js en este navegador (localStorage), asi que
// se entra directo la proxima vez. Si juegas como invitado y creas cuenta (o
// entras con una que aun no tiene personaje), el servidor pasa tu personaje
// de invitado a la cuenta: no se pierde nada.
const ERR_AUTH = [
  [/invalid login/i, 'Correo o contraseña incorrectos.'],
  [/not confirmed/i, 'Confirma tu correo: abre el enlace que te enviamos (revisa también spam).'],
  [/already registered|already exists/i, 'Ese correo ya tiene cuenta: entra con él (o recupera la contraseña).'],
  [/password should be|weak/i, 'La contraseña es muy débil: usa al menos 8 caracteres.'],
  [/rate limit|only request this after|too many/i, 'Demasiados intentos: espera un minuto y vuelve a probar.'],
  [/database error/i, 'Ese nombre de usuario no está disponible: prueba con otro.'],
  [/signups not allowed|signup is disabled/i, 'El registro está cerrado por ahora.'],
  // "Secure password change" de Supabase: con una sesion de mas de 24 h pide
  // volver a identificarse; el enlace de recuperacion abre una sesion nueva.
  [/reauthenticat/i, 'Por seguridad, para cambiarla usa «¿Olvidaste tu contraseña?»: te llega un enlace al correo.'],
];
const errAuth = m => (ERR_AUTH.find(([r]) => r.test(m || '')) || [0, 'No se pudo completar: ' + (m || 'error de red')])[1];
// Si vino de ORIGINS a crear su cuenta (dq_volver), el enlace del correo lo devuelve al 3D.
const URL_VUELTA = () => { let v = ''; try { v = sessionStorage.getItem('dq_volver') || localStorage.getItem('dq_volver') || ''; } catch (e) {} return location.origin + (v.startsWith('/mundo/') ? '/mundo/' : '/mmo/'); };
// Codigo de quien te invito (?ref=): se guarda 14 dias en este navegador y va
// en cada hola (si entras como invitado y te registras despues, igual cuenta).
function refInvitacion() {
  let r = (/[?&]ref=([a-z0-9]{6})/.exec(location.search) || [])[1];
  // Mini App abierta con t.me/duendequest_bot?startapp=r_xxxxxx: el mismo codigo de amigo ('premium' sigue aparte).
  if (!r) r = (/^r_([a-z0-9]{6})$/.exec((TG && TG.initDataUnsafe && TG.initDataUnsafe.start_param) || '') || [])[1];
  try {
    if (r) localStorage.setItem('dq_ref', JSON.stringify({ r, t: Date.now() }));
    else { const x = JSON.parse(localStorage.getItem('dq_ref') || 'null'); if (x && /^[a-z0-9]{6}$/.test(x.r) && Date.now() - x.t < 14 * 86400000) r = x.r; }
  } catch (e) {}
  return r;
}
// ── VINCULAR CUENTAS (Telegram + correo = un duende; functions/mmo/vincular.js) ──
let vincDatos = null, vincCod = null;
// Llevar mi duende: la cuenta vuelve a entrar con este codigo (hola.vcod) y hereda al invitado.
function vcodPend() { try { const c = sessionStorage.getItem('dq_vcod') || ''; return /^[A-Z0-9]{6}$/.test(c) ? c : undefined; } catch (e) { return undefined; } }
function pintarVinc() {
  const C = $('vinc-cuerpo');
  if (!C) return;
  if (!yo || !conectado) { C.innerHTML = ''; return; }
  if (soyInvitado) {
    // Invitado: codigo de 6 letras para pasar su duende a Telegram o a una cuenta en otro celular.
    let h = '<hr style="border-color:var(--borde);margin:14px 0 10px"><p style="font-size:14px;margin:0 0 4px"><b>📲 Pasar mi duende a Telegram u otro celular</b></p>'
      + '<p class="nota" style="margin:0 0 8px">Pide un código y escríbelo en Duende Quest dentro de Telegram o en tu cuenta de correo, en cualquier navegador (CLASSIC: 👤 → «Vincular»; ORIGINS: ❓ Ayuda → «📲 Llevar mi duende»). La cuenta debe ser nueva o casi (hasta Nv 5, sin compras).</p>';
    if (vincCod && vincCod.inv && vincCod.hasta > Date.now()) h += `<p style="text-align:center;margin:10px 0 2px;font:700 26px monospace;letter-spacing:4px;color:#ffd84a">${esc(vincCod.cod)}</p><p class="nota" style="margin:0 0 8px;text-align:center">Úsalo antes de 10 minutos y no se lo pases a nadie.</p>`;
    else h += '<button class="btn" data-v="cod" style="width:100%;margin:8px 0">📲 Pedir mi código</button>';
    C.innerHTML = h;
    const bc = C.querySelector('[data-v="cod"]'); if (bc) bc.onclick = () => mandar({ t: 'vincCodigo' });
    return;
  }
  const L = (vincDatos && vincDatos.l) || {}, prin = vincDatos && vincDatos.principal;
  const fila = (k, n) => `<div class="fila" style="font-size:13px"><span>${n}: ${L[k] ? '✅ vinculada' : '— sin vincular'}${prin === k ? ' (principal)' : ''}</span>${L[k] && prin !== k && vincDatos.por !== k ? `<a data-vq="${k}" style="font-size:11px;cursor:pointer">Desvincular</a>` : ''}</div>`;
  let h = '<hr style="border-color:var(--borde);margin:14px 0 10px"><p style="font-size:14px;margin:0 0 4px"><b>🔗 Un duende, dos formas de entrar</b></p>'
    + '<p class="nota" style="margin:0 0 8px">Vincula tu cuenta de Telegram y la de correo: entres por donde entres, juegas con este mismo duende en CLASSIC y ORIGINS.</p>'
    + fila('tg', 'Telegram') + fila('web', 'Correo');
  if (vincCod && vincCod.hasta > Date.now()) h += `<p style="text-align:center;margin:10px 0 2px;font:700 26px monospace;letter-spacing:4px;color:#ffd84a">${esc(vincCod.cod)}</p><p class="nota" style="margin:0 0 8px;text-align:center">Escríbelo en tu otra cuenta (👤 → «Vincular») antes de 10 minutos.</p>`;
  else h += '<button class="btn" data-v="cod" style="width:100%;margin:8px 0">Generar código para vincular</button>';
  h += '<div style="display:flex;gap:6px"><input class="nombre" id="vinc-in" maxlength="8" placeholder="¿Tienes un código?" title="Código de otra cuenta o de tu duende invitado" style="margin:0;text-transform:uppercase"><button class="btn" data-v="usar">Vincular</button></div>';
  C.innerHTML = h;
  const vi = $('vinc-in'); vi.addEventListener('keydown', e => e.stopPropagation());
  C.querySelector('[data-v="usar"]').onclick = () => { const cod = vi.value.trim(); if (cod) mandar({ t: 'vincUsar', cod }); };
  const bc = C.querySelector('[data-v="cod"]'); if (bc) bc.onclick = () => mandar({ t: 'vincCodigo' });
  C.querySelectorAll('[data-vq]').forEach(a => a.onclick = () => { if (confirm('¿Desvincular esa cuenta? Si entras con ella empezarás un duende nuevo.')) mandar({ t: 'vincQuitar', k: a.dataset.vq }); });
}
// «Jugar en Chrome o PC» (en Telegram) o «Cerrar sesión de Telegram aquí» (en el navegador): js/llave.js.
function botonLlave() {
  let b = $('b-llave');
  const enTg = !!TG && !forzarInvitado && !soyInvitado, aqui = !TG && tieneAparato();
  if (!enTg && !aqui) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'b-llave'; b.style.cssText = 'margin:0 0 12px'; $('cuenta-cuerpo').before(b); }
  b.innerHTML = enTg
    ? '<button class="btn btn-grande" style="width:100%">💻 Jugar en el navegador o instalar la app</button><p class="nota" style="margin:6px 0 0">Te damos un enlace de un solo uso: en Chrome o Safari entras con tu misma cuenta de Telegram y puedes añadir el juego a tu pantalla de inicio.</p>'
    : '<p class="nota" style="margin:0 0 6px">Entraste con tu <b>cuenta de Telegram</b> en este navegador.</p><button class="btn sec" style="width:100%">Cerrar sesión en este navegador</button>';
  b.querySelector('button').onclick = () => { if (enTg) abrirNavegador({ TG, mandar, pagina: '/mmo/' }); else cerrarSesionTotal({ sb: () => _sb }); };
}
function abrirCuenta() {
  abrir('m-cuenta');
  botonLlave();
  if (!soyInvitado && yo) mandar({ t: 'vincInfo' });
  pintarVinc();
  tokenWeb().then(t => pintarCuenta($('cuenta-cuerpo'), t ? 'cambiar' : (soyInvitado ? 'crear' : 'entrar'), true));
}
$('b-cuenta').onclick = abrirCuenta;
function mostrarRecuperacion() {
  const c = $('inicio-auth');
  if (!c) return;
  $('m-inicio').classList.add('on');
  $('inicio-invitado').style.display = 'block'; $('inicio-cuenta').style.display = 'none';
  $('b-abrir-cuenta').style.display = 'none'; c.style.display = 'block';
  pintarCuenta(c, 'nueva', false);
}
// Tras iniciar sesion: en la pantalla de entrada se entra al mundo; en
// partida (invitado) se recarga para reconectar con la cuenta y heredar.
function sesionLista(enJuego) {
  // Vino de la tienda de ORIGINS: vuelve al 3D con la tienda abierta (alli hereda al invitado).
  let v = ''; try { v = sessionStorage.getItem('dq_volver') || localStorage.getItem('dq_volver') || ''; sessionStorage.removeItem('dq_volver'); localStorage.removeItem('dq_volver'); } catch (e) {}
  if (v.startsWith('/mundo/')) { location.href = TG && location.hash.length > 1 ? '/mundo/' + location.hash + (/premium/.test(v) ? '&premium' + ((v.match(/&f=[\w-]+/) || [''])[0]) : '') : v; return; }   // en Telegram se conserva su hash (initData) y el paquete (&f=)
  if (enJuego || conectado) { try { sessionStorage.setItem('dq_auto', '1'); } catch (e) {} location.reload(); return; }
  $('carga').style.display = 'flex'; $('carga-s').textContent = 'Entrando al mundo…';
  if (sonido) sonarMusica();
  conectar();
}
function pintarCuenta(cont, modo, enJuego) {
  // Entrar, crear, olvido y enlace: el formulario comun (js/cuenta.js), el mismo de ORIGINS y Chicha Wars.
  // Aqui quedan solo la contraseña nueva (enlace de recuperacion) y cambiarla con la sesion iniciada.
  if (['entrar', 'crear', 'olvido', 'enlace'].includes(modo)) {
    formCuenta(cont, { modo, sb, alListo: () => sesionLista(enJuego), nota: soyInvitado && enJuego ? 'Solo correo y contraseña. Al entrar te preguntamos si le pasas este duende de invitado: no pierdes nada.' : undefined });
    return;
  }
  const tabs = modo === 'entrar' || modo === 'crear'
    ? `<div class="tabs"><button class="tab ${modo === 'entrar' ? 'on' : ''}" data-m="entrar">ENTRAR</button><button class="tab ${modo === 'crear' ? 'on' : ''}" data-m="crear">CREAR CUENTA</button></div>` : '';
  const campo = (id, tipo, ph, ac) => `<input class="nombre" id="${id}" type="${tipo}" placeholder="${ph}" aria-label="${ph}" autocomplete="${ac}">`;
  let h = tabs;
  if (modo === 'entrar') h += campo('cu-email', 'email', 'Correo', 'email') + campo('cu-pass', 'password', 'Contraseña', 'current-password')
    + '<button class="btn btn-grande" data-acc="entrar">Entrar</button>'
    + '<p class="ligas"><a data-m="olvido">¿Olvidaste tu contraseña?</a> · <a data-m="enlace">Entrar con un enlace al correo</a></p>';
  else if (modo === 'crear') h += (soyInvitado && enJuego ? '<p class="nota" style="margin:0 0 8px">Al entrar con tu cuenta nueva te preguntamos si le pasas este duende de invitado: no pierdes nada.</p>' : '')
    + campo('cu-user', 'text', 'Usuario (3-20 letras o números)', 'username') + campo('cu-email', 'email', 'Correo', 'email')
    + campo('cu-pass', 'password', 'Contraseña (mínimo 8)', 'new-password') + campo('cu-pass2', 'password', 'Repite la contraseña', 'new-password')
    + '<button class="btn btn-grande" data-acc="crear">Crear cuenta gratis</button>';
  else if (modo === 'olvido') h += '<p class="nota" style="margin:0 0 8px">Te enviamos un enlace para poner una contraseña nueva. Ábrelo en este mismo navegador.</p>'
    + campo('cu-email', 'email', 'Correo de tu cuenta', 'email') + '<button class="btn btn-grande" data-acc="olvido">Enviarme el enlace</button><p class="ligas"><a data-m="entrar">Volver</a></p>';
  else if (modo === 'enlace') h += '<p class="nota" style="margin:0 0 8px">Te enviamos un enlace que te deja dentro sin contraseña. Ábrelo en este mismo navegador.</p>'
    + campo('cu-email', 'email', 'Correo de tu cuenta', 'email') + '<button class="btn btn-grande" data-acc="enlace">Enviarme el enlace</button><p class="ligas"><a data-m="entrar">Volver</a></p>';
  else if (modo === 'nueva' || modo === 'cambiar') h += `<p class="nota" style="margin:0 0 8px">${modo === 'nueva' ? 'Escribe tu contraseña nueva.' : 'Tu sesión está iniciada en este navegador. Puedes cambiar tu contraseña:'}</p>`
    + campo('cu-pass', 'password', 'Contraseña nueva (mínimo 8)', 'new-password') + campo('cu-pass2', 'password', 'Repite la contraseña', 'new-password')
    + `<button class="btn btn-grande" data-acc="${modo}">Guardar contraseña</button>` + (modo === 'cambiar' && enJuego ? '<p class="ligas"><a data-acc="salir">Cerrar sesión</a></p>' : '');
  h += '<p class="msg"></p>';
  cont.innerHTML = h;
  const msg = (t, ok) => { const p = cont.querySelector('.msg'); p.textContent = t; p.className = 'msg ' + (ok ? 'ok' : 'err'); };
  const v = id => { const e = cont.querySelector('#' + id); return e ? e.value.trim() : ''; };
  cont.querySelectorAll('input').forEach(i => i.addEventListener('keydown', e => { if (e.key !== 'Escape') e.stopPropagation(); if (e.key === 'Enter') { const b = cont.querySelector('[data-acc]'); if (b) b.click(); } }));
  cont.querySelectorAll('[data-m]').forEach(a => a.onclick = () => pintarCuenta(cont, a.dataset.m, enJuego));
  cont.querySelectorAll('[data-acc]').forEach(b => b.onclick = async () => {
    const acc = b.dataset.acc, cli = sb();
    if (!cli) return msg('No se pudo cargar el inicio de sesión. Recarga la página.');
    const email = v('cu-email'), pass = (cont.querySelector('#cu-pass') || {}).value || '', pass2 = (cont.querySelector('#cu-pass2') || {}).value || '';
    if (['entrar', 'crear', 'olvido', 'enlace'].includes(acc) && !/^\S+@\S+\.\S+$/.test(email)) return msg('Escribe un correo válido.');
    if (['crear', 'nueva', 'cambiar'].includes(acc)) {
      if (pass.length < 8) return msg('La contraseña debe tener al menos 8 caracteres.');
      if (pass !== pass2) return msg('Las dos contraseñas no coinciden.');
    }
    b.disabled = true;
    try {
      if (acc === 'entrar') {
        if (!pass) return msg('Escribe tu contraseña.');
        const { error } = await cli.auth.signInWithPassword({ email, password: pass });
        if (error) return msg(errAuth(error.message));
        msg('Sesión iniciada.', true); sesionLista(enJuego);
      } else if (acc === 'crear') {
        const user = v('cu-user');
        if (!/^[a-zA-Z0-9_]{3,20}$/.test(user)) return msg('Nombre de usuario: 3-20 letras, números o _ (sin espacios).');
        // dq_inv: el token del invitado va en la cuenta (solo lo ve su dueño): confirmar el correo en otro navegador tambien ofrece heredar.
        const meta = refInvitacion() ? { username: user, ref: refInvitacion() } : { username: user };
        const tInv = soyInvitado ? LS.getItem('dq_mmo_tok') : '';
        if (/^[a-f0-9]{32}$/.test(tInv || '')) meta.dq_inv = tInv;
        const { data, error } = await cli.auth.signUp({ email, password: pass, options: { data: meta, emailRedirectTo: URL_VUELTA() } });
        if (error) return msg(errAuth(error.message));
        if (data && data.session) { msg('¡Cuenta creada!', true); sesionLista(enJuego); }
        else msg('¡Listo! Te enviamos un correo para confirmar la cuenta. Ábrelo en cualquier navegador: al entrar te ofrecemos pasarle tu duende (revisa también spam).', true);
      } else if (acc === 'olvido') {
        const { error } = await cli.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/mmo/' });   // la contraseña nueva se pone en CLASSIC (ORIGINS no tiene esa pantalla)
        if (error) return msg(errAuth(error.message));
        msg('Si ese correo tiene cuenta, te llegó un enlace para cambiar la contraseña (revisa también spam).', true);
      } else if (acc === 'enlace') {
        const { error } = await cli.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: URL_VUELTA() } });
        if (error) return msg(errAuth(error.message));
        msg('Si ese correo tiene cuenta, te llegó un enlace para entrar (revisa también spam).', true);
      } else if (acc === 'nueva' || acc === 'cambiar') {
        const { error } = await cli.auth.updateUser({ password: pass });
        if (error) return msg(errAuth(error.message));
        msg('Contraseña guardada.', true);
        if (acc === 'nueva') { recuperando = false; history.replaceState(null, '', location.pathname); setTimeout(() => sesionLista(false), 700); }
      } else if (acc === 'salir') {
        await cerrarSesionTotal({ sb: cli });
      }
    } catch (e) { msg('Sin conexión. Vuelve a intentarlo.'); }
    finally { b.disabled = false; }
  });
  const primero = cont.querySelector('input'); if (primero && !TACTIL) setTimeout(() => primero.focus(), 50);
}

// ── INICIO ──
async function inicio() {
  ajustarVista();
  pintarPoderes();
  const esperar = () => new Promise(r => { const chk = () => (cargadas >= porCargar ? r() : setTimeout(chk, 100)); chk(); });
  // Solo lo critico; tope 4 s (antes 12): lo que falte se dibuja al llegar.
  await Promise.race([esperar(), new Promise(r => setTimeout(r, 4000))]);
  precalentarTintes();
  cargarResto();
  paso('arte_ok');
  $('carga-s').textContent = 'Conectando…';
  // Cuenta de Telegram abierta en este navegador (js/llave.js) o sesion de correo.
  const tgAqui = !TG && !!authAparato();
  const tokWeb = TG || tgAqui ? null : await tokenWeb();
  $('carga').style.display = 'none';
  if (TG || tgAqui || tokWeb) {
    $('inicio-invitado').style.display = 'none';
    $('inicio-cuenta').style.display = 'block';
    $('inicio-quien').textContent = TG || tgAqui ? 'Entrarás con tu cuenta de Telegram.' : 'Entrarás con tu cuenta de DUENDE QUEST.';
  } else {
    $('in-nombre').value = LS.getItem('dq_mmo_nombre') || '';
  }
  // Visitante nuevo (sin cuenta, sin duende ni nombre en este navegador): entrada en un
  // toque, sin pedir nombre (el servidor le pone 'DuendeNNNN'; se cambia luego).
  // Desde el anuncio con ?j=2d (la landing /jugar/ ya eligio CLASSIC) entra solo.
  const nuevoVisitante = !TG && !tgAqui && !tokWeb && !LS.getItem('dq_mmo_tok') && !LS.getItem('dq_mmo_nombre');
  if (nuevoVisitante) { $('in-nombre').style.display = 'none'; $('b-jugar').textContent = '▶ JUGAR GRATIS'; }
  $('m-inicio').classList.add('on');
  paso('form_visto');
  const entrar = () => {
    const n = $('in-nombre').value.trim();
    if (!TG && !tokWeb) {
      // Vacio vale: el servidor le pone 'DuendeNNNN'. Corto no: se dice por que.
      if (n && n.length < 3) { $('in-nombre').focus(); $('in-nombre').style.borderColor = 'var(--err)'; aviso('El nombre necesita al menos 3 letras, o déjalo vacío.', 'error'); return; }
      try { if (n) localStorage.setItem('dq_mmo_nombre', n); else localStorage.removeItem('dq_mmo_nombre'); } catch (e) {}
    }
    paso('clic_entrar');
    $('carga').style.display = 'flex'; $('carga-s').textContent = 'Entrando al mundo…';
    if (sonido) sonarMusica();
    conectar();
  };
  $('b-jugar').onclick = entrar; $('b-jugar2').onclick = entrar;
  $('in-nombre').addEventListener('keydown', e => { if (e.key === 'Enter') entrar(); e.stopPropagation(); });
  // Cuenta (correo y contraseña) sin salir del MMO: se abre aqui mismo.
  $('b-abrir-cuenta').onclick = () => { $('b-abrir-cuenta').style.display = 'none'; $('inicio-auth').style.display = 'block'; pintarCuenta($('inicio-auth'), 'crear', false); try { $('inicio-auth').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {} };
  $('b-cambiar-pass').onclick = e => { e.preventDefault(); $('inicio-auth2').style.display = 'block'; pintarCuenta($('inicio-auth2'), 'cambiar', false); };
  // Vuelve de "olvide mi contraseña" o de entrar desde la partida: directo.
  if (recuperando) mostrarRecuperacion();
  else { let auto = null; try { auto = sessionStorage.getItem('dq_auto'); if (auto) sessionStorage.removeItem('dq_auto'); } catch (e) {} if (auto || /(^#|&)cuenta(&|$)/.test(location.hash) || (nuevoVisitante && /[?&]j=2d\b/i.test(location.search)) || TRAILER) entrar(); }   // #cuenta (desde ORIGINS): directo a la partida y alli se abre la cuenta
  $('b-salir-cuenta').onclick = async e => {
    e.preventDefault();
    await cerrarSesionTotal({ sb: () => _sb });
  };
}

// Vigilante de conexion: el servidor manda un 's' 10 veces por segundo, asi que
// 12 s sin nada con la pestaña visible es un socket medio abierto (cambio de
// wifi a 4G, ascensor, vuelta de segundo plano en iOS) que nunca dispara onclose.
let pingN = 0, vigT = performance.now();
setInterval(() => {
  const ahora = performance.now();
  // Si el vigilante estuvo parado (app suspendida, confirm() abierto), se da margen.
  if (ahora - vigT > 9000) ultimoMsgT = ahora;
  vigT = ahora;
  if (!ws || ws.readyState !== 1 || document.hidden) return;
  // Antes de 'bienvenido' el servidor puede tardar hasta 30 s en verificar (no manda 's'): margen mayor.
  // Sin '&& yo': un socket mudo antes de 'bienvenido' tambien se cambia (antes quedaba colgado en la carga).
  if (conectado && ahora - ultimoMsgT > (ws._listo ? 12000 : 35000)) {
    const s = ws; ws = null; conectado = false;
    s.onopen = s.onmessage = s.onclose = null;
    try { s.close(4001, 'mudo'); } catch (e) {}
    if (!fatal && !pausado) { reintentos = 0; aviso('Conexión perdida: reconectando…'); conectar(); }
    return;
  }
  if (++pingN % 4 === 0) mandar({ t: 'ping', ts: Date.now() });
}, 5000);
// Banda de reconexion (como en ORIGINS): sin ella el juego parecia congelado
// 15-25 s sin aviso. Sin internet se dice claro; al volver, un aviso una vez.
const bandaRed = document.createElement('div');
bandaRed.setAttribute('role', 'status');
bandaRed.style.cssText = 'position:fixed;top:calc(4px + env(safe-area-inset-top, 0px));left:50%;transform:translateX(-50%);z-index:50;pointer-events:none;background:#b91c1c;color:#fff;font:12px sans-serif;padding:4px 10px;border-radius:8px;display:none;max-width:calc(100vw - 32px);text-align:center';
document.body.appendChild(bandaRed);
let bandaRedVista = false, bandaRedT = performance.now();
setInterval(() => {
  // Si este reloj estuvo parado (app en segundo plano, iOS suspendida), se da margen: sin falso «Reconectando» ni «recuperada».
  const ahoraB = performance.now();
  if (ahoraB - bandaRedT > 4000) ultimoMsgT = Math.max(ultimoMsgT, ahoraB);
  bandaRedT = ahoraB;
  const caida = !!yo && !pausado && !pausaHeredar && !fatal && !document.hidden && !$('m-error').classList.contains('on') && (!ws || ws.readyState !== 1 || performance.now() - ultimoMsgT > 4000);
  if (caida) {
    const txt = navigator.onLine === false ? '📶 Sin internet: tu duende te espera, volvemos solos al recuperar la señal' : 'Reconectando…';
    if (bandaRed.textContent !== txt) bandaRed.textContent = txt;
    if (!bandaRedVista) { bandaRed.style.display = 'block'; bandaRedVista = true; }
  } else if (bandaRedVista) {
    bandaRed.style.display = 'none'; bandaRedVista = false;
    if (ws && ws.readyState === 1 && !document.hidden) aviso('✅ Conexión recuperada', 'ok');
  }
}, 1500);

// Pestaña oculta mas de 3 minutos (otra app, pantalla apagada): se suelta la
// conexion para no tener el servidor encendido por nadie, y al volver se
// reconecta sola.
let pausado = false, timerOculta = null;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    // En una mazmorra se espera mas (8 min): en Telegram se cambia de chat a
    // menudo y perder la mazmorra por eso echaba a la gente.
    timerOculta = setTimeout(() => { if (ws && ws.readyState === 1) { pausado = true; ws.close(4100, 'oculta'); } }, instancia ? 480000 : 180000);
  } else {
    clearTimeout(timerOculta);
    ultimoMsgT = performance.now();
    if (pausado) { pausado = false; reintentos = 0; aviso('Reconectando…'); conectar(); }
    else reintentarYa();
  }
});
// Vuelta de segundo plano (otra app, pantalla apagada, bfcache del navegador):
// un ping y, si en 2,5 s no llega nada, el socket esta medio muerto y se cambia
// (antes el vigilante tardaba 12 s). Si ya estaba cerrado, se reconecta al momento.
let timerVuelta = 0;
function comprobarAlVolver() {
  // !yo: aun en la pantalla de entrada (se conecta al pulsar «Jugar», no al enfocar).
  if (document.hidden || fatal || pausado || pausaHeredar || timerVuelta || !yo) return;
  if (!ws || ws.readyState > 1) { if (!conectando) { reintentos = 0; clearTimeout(timerRec); conectar(); } return; }
  if (ws.readyState !== 1 || !ws._listo) return;
  const s = ws, n0 = rxN;
  mandar({ t: 'ping', ts: Date.now() });
  timerVuelta = setTimeout(() => {
    timerVuelta = 0;
    if (ws !== s || rxN !== n0 || fatal || pausado || document.hidden) return;
    ws = null; conectado = false;
    s.onopen = s.onmessage = s.onclose = null;
    try { s.close(4001, 'mudo'); } catch (e) {}
    reintentos = 0; aviso('Reconectando…'); conectar();
  }, 2500);
}
document.addEventListener('visibilitychange', comprobarAlVolver);
addEventListener('pageshow', comprobarAlVolver);
addEventListener('focus', comprobarAlVolver);

// Paso fijo de 60 Hz: la fisica iba por fotograma, asi que en una pantalla
// de 120/144 Hz el duende corria y saltaba al doble, y en una pestaña lenta
// iba a camara lenta. Ahora se acumula el tiempo real y se simula en pasos
// de 1/60 s; se dibuja solo cuando hubo al menos un paso.
const PASO = 1000 / 60;
let ultimoT = performance.now(), acum = 0;
// Modo ligero: si en dos tandas seguidas de 5 s la media no llega a ~36 FPS
// se dibujan menos particulas y sin mezcla aditiva; se apaga tras dos tandas
// a mas de ~50 FPS. Por tandas (y no al instante) para que un cambio de mapa
// o el recolector de basura no lo enciendan para siempre.
let ligero = false, tandaT = 0, tandaN = 0, tandaMs = 0, tandasMal = 0, tandasBien = 0;
function aditivo() { return ligero ? 'source-over' : 'lighter'; }
function medirLigero(dt) {
  if (document.hidden || dt <= 0 || dt > 250) return;
  tandaN++; tandaMs += dt;
  if ((tandaT += dt) < 5000) return;
  const media = tandaMs / tandaN;
  tandaT = tandaN = tandaMs = 0;
  if (media > 28) { tandasMal++; tandasBien = 0; } else if (media < 20) { tandasBien++; tandasMal = 0; } else { tandasMal = tandasBien = 0; }
  if (!ligero && tandasMal >= 2) ligero = true;
  else if (ligero && tandasBien >= 2) ligero = false;
}
let pausaGolpe = 0;
function bucle(t) {
  requestAnimationFrame(bucle);
  if (t < pausaGolpe) { ultimoT = t; return; }
  medirLigero(t - ultimoT);
  acum += Math.min(200, Math.max(0, t - ultimoT));
  ultimoT = t;
  let pasos = 0;
  while (acum >= PASO) { P.px = P.x; P.py = P.y; frame++; fisica(); acum -= PASO; pasos++; }
  // Un dibujo por paso: camara, particulas y textos avanzan dentro de
  // dibujar(), y redibujar sin paso los aceleraba en pantallas de 120 Hz.
  if (!pasos) return;
  cupoMalla(ligero ? 1 : 3);   // cuadros de malla nuevos que se hornean en este fotograma (figura2d.js)
  // Interpolacion: se dibuja al duende entre su posicion anterior y la
  // actual segun el tiempo que sobra del paso (con fotogramas irregulares a
  // veces avanzaba dos pasos de golpe y se notaba un tirón).
  const rx = P.x, ry = P.y;
  if (P.px !== undefined && Math.abs(P.x - P.px) < 60) { const k = acum / PASO; P.x = P.px + (rx - P.px) * k; P.y = P.py + (ry - P.py) * k; }
  /* Medidor opcional (solo si alguien crea window.dq2dPerf = { n: 0, ms: 0 }): tiempo de dibujar() por cuadro. */
  const med2d = window.dq2dPerf, t2d = med2d ? performance.now() : 0;
  cuadro++;
  try { dibujar(); } finally { P.x = rx; P.y = ry; }
  if (med2d) { med2d.n++; med2d.ms += performance.now() - t2d; }
  if (cuadro % 3 === 0) dibujarMinimapa();
  pintarVida();
  pintarCooldowns();
  // Por tiempo y no por frame % N: con 2 o 3 pasos de fisica por cuadro (30 o 20 FPS) el multiplo podia no caer nunca en un cuadro dibujado.
  if (t - pintarRed.t > 100 || !(pintarRed.t <= t)) { pintarRed.t = t; pintarRed(); }
}
// Sin AUTO desde v344: se ataca a mano (cada golpe se ve) en PC y movil; mantener
// pulsado ATACAR (o Z/J) sigue pegando. El boton viejo queda oculto y H solo lo explica.
try { localStorage.removeItem('dq_auto'); } catch (e) {}
$('t-auto').style.display = 'none';
$('t-auto').onclick = () => {
  aviso('⚔ Ataca tú mismo: ' + (TACTIL ? 'toca ATACAR' : 'pulsa Z o J') + ' en cada golpe y mantenlo pulsado para seguir.');
};
inicio();
requestAnimationFrame(bucle);
// Solo en el servidor local de pruebas (tools/mmo_local.mjs): acceso al
// estado para los scripts que prueban el juego.
if (location.hostname === 'localhost') window.__dq = { get guia() { return guiaActual(); }, mandar, P, mons, otros, get yo() { return yo; }, get objetivo() { return objetivo; }, set objetivo(v) { objetivo = v; }, usarHab, usarHabDef, atacar, capturar, pintarRed, abrirCriaturas, abrirBuscador, recibirFiesta, recibirLluvia, recibirCaravana, get mapaId() { return mapaId; } };
if (TRAILER) import('./trailer.js?v=568').then(m => m.iniciarTrailer({ P, mons, cv, ajustarVista, cerrarModales, esJefe: o => !!(MONSTRUOS[o.k] || {}).jefe, cargado: () => cargadas >= porCargar,
  get yo() { return yo; }, get camX() { return camX; }, get VW() { return VW; }, get OY() { return OY; }, get objetivo() { return objetivo; }, set objetivo(v) { objetivo = v; } })).catch(e => console.error('[trailer]', e));
